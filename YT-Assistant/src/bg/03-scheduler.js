// YT Assistant Backend Kernel — 03-scheduler.js
// MV3 Service Worker KeepAlive ref-counter & chrome.alarms-backed Job Scheduler (with Userscript timer fallback).
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, kernel, storage } = BG;

  const ALARM_PREFIX = "yta_job:";

  function hasChromeAlarms() {
    try {
      return !!(
        typeof chrome !== "undefined" &&
        chrome.alarms &&
        typeof chrome.alarms.create === "function" &&
        chrome.alarms.onAlarm &&
        typeof chrome.alarms.onAlarm.addListener === "function"
      );
    } catch (_) {
      return false;
    }
  }

  function createScheduler() {
    let kaCount = 0;
    let kaTimer = null;
    const jobs = new Map(); // name -> { name, periodInMinutes, run, running, timerId, lastRunAt, lastStatus, runCount }
    let alarmHooked = false;

    // Keeps MV3 Service Worker alive during long AI streams / quota waits
    function keepAlive(on) {
      kaCount = Math.max(0, kaCount + (on ? 1 : -1));
      if (kaCount > 0 && !kaTimer) {
        kaTimer = setInterval(() => {
          try {
            if (chrome && chrome.runtime && typeof chrome.runtime.getPlatformInfo === "function") {
              chrome.runtime.getPlatformInfo(() => void (chrome.runtime && chrome.runtime.lastError));
            }
          } catch (_) {}
        }, CONSTANTS.KEEPALIVE_MS);
      } else if (kaCount === 0 && kaTimer) {
        clearInterval(kaTimer);
        kaTimer = null;
      }
      return kaCount;
    }

    async function executeJob(name, trigger = "alarm") {
      const job = jobs.get(name);
      if (!job || job.running) return { ok: false, skipped: true };
      job.running = true;
      const t0 = Date.now();
      try {
        await job.run({ trigger, kernel });
        job.lastRunAt = Date.now();
        job.lastMs = job.lastRunAt - t0;
        job.lastStatus = "ok";
        job.runCount++;
        return { ok: true, ms: job.lastMs };
      } catch (e) {
        job.lastRunAt = Date.now();
        job.lastMs = job.lastRunAt - t0;
        job.lastStatus = "error";
        kernel.logger.error("scheduler", `Job failed: ${name}`, e);
        return { ok: false, error: String(e && e.message ? e.message : e) };
      } finally {
        job.running = false;
      }
    }

    function hookAlarmListener() {
      if (alarmHooked || !hasChromeAlarms()) return;
      alarmHooked = true;
      chrome.alarms.onAlarm.addListener((alarm) => {
        if (!alarm || typeof alarm.name !== "string" || !alarm.name.startsWith(ALARM_PREFIX)) return;
        const jobName = alarm.name.slice(ALARM_PREFIX.length);
        kernel.boot().then(() => executeJob(jobName, "alarm")).catch(() => {});
      });
    }

    function registerJob(name, { periodInMinutes, delayInMinutes, run }) {
      if (!name || typeof run !== "function") return;
      const existing = jobs.get(name);
      if (existing && existing.timerId) clearInterval(existing.timerId);
      const entry = {
        name,
        periodInMinutes: Number(periodInMinutes) || 0,
        delayInMinutes: Number(delayInMinutes) || 0,
        run,
        running: false,
        timerId: null,
        lastRunAt: existing ? existing.lastRunAt : 0,
        lastMs: existing ? existing.lastMs : 0,
        lastStatus: existing ? existing.lastStatus : "idle",
        runCount: existing ? existing.runCount : 0,
      };
      jobs.set(name, entry);
      scheduleJob(entry);
    }

    function scheduleJob(entry) {
      if (!entry.periodInMinutes && !entry.delayInMinutes) return;
      if (hasChromeAlarms()) {
        hookAlarmListener();
        const alarmName = ALARM_PREFIX + entry.name;
        const info = {};
        if (entry.periodInMinutes > 0) info.periodInMinutes = Math.max(1, entry.periodInMinutes);
        if (entry.delayInMinutes > 0) info.delayInMinutes = Math.max(0.5, entry.delayInMinutes);
        const createSafe = () => {
          try {
            chrome.alarms.create(alarmName, info);
          } catch (e) {
            kernel.logger.warn("scheduler", `Failed to schedule alarm ${entry.name}`, e);
          }
        };
        // Never reset an active periodic MV3 alarm timer on every Service Worker wake-up
        if (typeof chrome.alarms.get === "function") {
          try {
            Promise.resolve(chrome.alarms.get(alarmName))
              .then((existing) => {
                if (!existing || (info.periodInMinutes && existing.periodInMinutes !== info.periodInMinutes)) {
                  createSafe();
                }
              })
              .catch(createSafe);
          } catch (_) {
            createSafe();
          }
        } else {
          createSafe();
        }
      } else if (entry.periodInMinutes > 0) {
        // Userscript fallback: bounded interval
        const ms = Math.max(60000, entry.periodInMinutes * 60000);
        entry.timerId = setInterval(() => {
          executeJob(entry.name, "timer").catch(() => {});
        }, ms);
      }
    }

    function unregisterJob(name) {
      const entry = jobs.get(name);
      if (!entry) return;
      if (entry.timerId) clearInterval(entry.timerId);
      if (hasChromeAlarms()) {
        try {
          chrome.alarms.clear(ALARM_PREFIX + name);
        } catch (_) {}
      }
      jobs.delete(name);
    }

    function listJobs() {
      return [...jobs.values()].map((j) => ({
        name: j.name,
        periodInMinutes: j.periodInMinutes,
        running: j.running,
        lastRunAt: j.lastRunAt,
        lastMs: j.lastMs,
        lastStatus: j.lastStatus,
        runCount: j.runCount,
      }));
    }

    return {
      keepAlive,
      hookAlarmListener,
      registerJob,
      unregisterJob,
      executeJob,
      listJobs,
      async init() {
        hookAlarmListener();
        // Built-in periodic maintenance: prune expired model blocks & session caches
        registerJob("core.maintenance", {
          periodInMinutes: 30,
          run: async () => {
            await storage.cachePrune(false);
            await storage.transaction(
              "blocked",
              (cur) => {
                if (!cur || typeof cur !== "object") return cur;
                const now = Date.now();
                const out = {};
                let dropped = 0;
                for (const [m, until] of Object.entries(cur)) {
                  if (typeof until === "number" && until > now) out[m] = until;
                  else dropped++;
                }
                return dropped ? out : cur;
              },
              { defaultValue: {} }
            );
            const tabsSvc = kernel.getService("tabs");
            if (tabsSvc && typeof tabsSvc.pruneStale === "function") {
              await tabsSvc.pruneStale();
            }
          },
        });
      },
      async health() {
        return {
          ok: true,
          chromeAlarms: hasChromeAlarms(),
          activeKeepAlives: kaCount,
          jobs: listJobs(),
        };
      },
    };
  }

  const scheduler = createScheduler();
  kernel.registerService("scheduler", scheduler);
  BG.scheduler = scheduler;
  BG.createScheduler = createScheduler;
})();
