// YT Assistant Backend Kernel — 01-storage.js
// Atomic per-key transaction engine, local + session storage, schema migrations, LRU cache, and backup/restore.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, ERR, KernelError, kernel } = BG;

  const CACHE_PREFIX = /^(sum|an|an2|tr|chat|aisub):/;
  const SECRET_KEYS = new Set([
    "apiKey",
    "altKey",
    "altProviders",
    "cloudSyncToken",
    "blocked",
    "_cacheIdx",
    "cachedModels",
    "usageStats",
    "updateInfo",
    "updateCheckedAt",
    "_bgSchemaVersion",
    "_bgMeta",
  ]);
  const SESSION_CACHE_PREFIX = "_sc:";

  function hasChromeArea(area) {
    try {
      return !!(
        typeof chrome !== "undefined" &&
        chrome.storage &&
        chrome.storage[area] &&
        typeof chrome.storage[area].get === "function"
      );
    } catch (_) {
      return false;
    }
  }

  function createMemoryArea() {
    const store = new Map();
    return {
      async get(keys) {
        const out = {};
        if (keys == null) {
          for (const [k, v] of store.entries()) out[k] = v;
          return out;
        }
        const list = Array.isArray(keys) ? keys : typeof keys === "string" ? [keys] : Object.keys(keys);
        for (const k of list) {
          if (store.has(k)) out[k] = store.get(k);
          else if (keys && typeof keys === "object" && !Array.isArray(keys) && k in keys) out[k] = keys[k];
        }
        return out;
      },
      async set(obj) {
        Object.keys(obj || {}).forEach((k) => store.set(k, obj[k]));
      },
      async remove(keys) {
        const list = Array.isArray(keys) ? keys : [keys];
        list.forEach((k) => store.delete(k));
      },
      async clear() {
        store.clear();
      },
    };
  }

  function createStorageEngine() {
    const memSession = createMemoryArea();
    const memLocalFallback = createMemoryArea();
    const l1Cache = new Map(); // fast L1 mirror for hot session cache
    const locks = new Map(); // per-key async mutex chains
    let migratedVersion = 0;

    const getArea = (area) => {
      if (area === "session") {
        return hasChromeArea("session") ? chrome.storage.session : memSession;
      }
      return hasChromeArea("local") ? chrome.storage.local : memLocalFallback;
    };

    // Per-key FIFO async mutex: serializes read-modify-write transactions cleanly
    function withLock(lockKey, fn) {
      const k = String(lockKey || "__global");
      const prev = locks.get(k) || Promise.resolve();
      const next = prev.catch(() => {}).then(fn);
      const cleanup = next.finally(() => {
        if (locks.get(k) === cleanup) locks.delete(k);
      });
      locks.set(k, cleanup);
      return next;
    }

    async function get(keys, area = "local") {
      return getArea(area).get(keys);
    }

    async function getOne(key, defaultValue = undefined, area = "local") {
      const res = await getArea(area).get(key);
      return res && key in res ? res[key] : defaultValue;
    }

    async function set(obj, area = "local") {
      if (!obj || typeof obj !== "object") return;
      await getArea(area).set(obj);
    }

    async function remove(keys, area = "local") {
      if (!keys || (Array.isArray(keys) && !keys.length)) return;
      await getArea(area).remove(keys);
    }

    // Atomic read-modify-write for a single key (eliminates usageStats/blocked/policy races!)
    function transaction(key, mutator, opts = {}) {
      const area = opts.area || "local";
      const lockKey = `${area}:${key}`;
      return withLock(lockKey, async () => {
        const res = await getArea(area).get(key);
        const cur = res && key in res ? res[key] : opts.defaultValue;
        const next = await mutator(cur);
        if (next === undefined) {
          await getArea(area).remove(key);
        } else {
          await getArea(area).set({ [key]: next });
        }
        return next;
      });
    }

    // Namespaced store factory for future browser-wide modules
    function namespace(prefix, area = "local") {
      const pfx = `ns:${String(prefix).replace(/[^a-zA-Z0-9_-]/g, "_")}:`;
      return {
        prefix: pfx,
        async get(key, def = undefined) {
          return getOne(pfx + key, def, area);
        },
        async set(key, val) {
          return set({ [pfx + key]: val }, area);
        },
        async remove(key) {
          return remove(pfx + key, area);
        },
        transaction(key, mutator, def = undefined) {
          return transaction(pfx + key, mutator, { area, defaultValue: def });
        },
        async list() {
          const all = await get(null, area);
          const out = {};
          for (const k of Object.keys(all || {})) {
            if (k.startsWith(pfx)) out[k.slice(pfx.length)] = all[k];
          }
          return out;
        },
        async clear() {
          const all = await get(null, area);
          const ks = Object.keys(all || {}).filter((k) => k.startsWith(pfx));
          if (ks.length) await remove(ks, area);
          return ks.length;
        },
      };
    }

    // ---- Hot Session Cache (survives MV3 Service Worker sleep; bounded LRU + TTL) ----
    const MAX_L1 = 200;

    async function cacheGet(bucket, key) {
      const fullKey = `${SESSION_CACHE_PREFIX}${bucket}:${key}`;
      const now = Date.now();
      if (l1Cache.has(fullKey)) {
        const hit = l1Cache.get(fullKey);
        if (!hit.exp || hit.exp > now) {
          // refresh LRU order
          l1Cache.delete(fullKey);
          l1Cache.set(fullKey, hit);
          return { hit: true, value: hit.v };
        }
        l1Cache.delete(fullKey);
      }
      try {
        const stored = await getOne(fullKey, null, "session");
        if (stored && typeof stored === "object" && (!stored.exp || stored.exp > now)) {
          l1Cache.set(fullKey, stored);
          if (l1Cache.size > MAX_L1) l1Cache.delete(l1Cache.keys().next().value);
          return { hit: true, value: stored.v };
        }
        if (stored) remove(fullKey, "session").catch(() => {});
      } catch (_) {}
      return { hit: false, value: undefined };
    }

    async function cacheSet(bucket, key, value, ttlMs = 30 * 60 * 1000) {
      const fullKey = `${SESSION_CACHE_PREFIX}${bucket}:${key}`;
      const entry = { v: value, exp: ttlMs > 0 ? Date.now() + ttlMs : 0, t: Date.now() };
      l1Cache.delete(fullKey);
      l1Cache.set(fullKey, entry);
      if (l1Cache.size > MAX_L1) l1Cache.delete(l1Cache.keys().next().value);
      try {
        await set({ [fullKey]: entry }, "session");
      } catch (_) {
        // Session quota full: prune oldest entries and retry once
        await cachePrune(true).catch(() => {});
        try {
          await set({ [fullKey]: entry }, "session");
        } catch (__) {}
      }
    }

    async function cacheDelete(bucket, key) {
      const fullKey = `${SESSION_CACHE_PREFIX}${bucket}:${key}`;
      l1Cache.delete(fullKey);
      await remove(fullKey, "session").catch(() => {});
    }

    async function cachePrune(aggressive = false) {
      const now = Date.now();
      let removed = 0;
      for (const [k, v] of l1Cache.entries()) {
        if (v.exp && v.exp <= now) {
          l1Cache.delete(k);
          removed++;
        }
      }
      try {
        const all = await get(null, "session");
        const cacheEntries = [];
        const expired = [];
        for (const k of Object.keys(all || {})) {
          if (!k.startsWith(SESSION_CACHE_PREFIX)) continue;
          const item = all[k];
          if (!item || (item.exp && item.exp <= now)) expired.push(k);
          else cacheEntries.push({ k, t: item.t || 0 });
        }
        if (expired.length) {
          await remove(expired, "session");
          removed += expired.length;
        }
        const maxStored = aggressive ? 60 : 180;
        if (cacheEntries.length > maxStored) {
          cacheEntries.sort((a, b) => a.t - b.t);
          const drop = cacheEntries.slice(0, cacheEntries.length - maxStored).map((x) => x.k);
          drop.forEach((k) => l1Cache.delete(k));
          await remove(drop, "session");
          removed += drop.length;
        }
      } catch (_) {}
      return removed;
    }

    // ---- Ordered Idempotent Schema Migrations (preserves 100% of v7 keys) ----
    const MIGRATIONS = [
      {
        to: 1,
        name: "init-v1-kernel-metadata-and-prune-expired-blocks",
        async up() {
          const all = await get(["_bgMeta", "blocked", "corePolicy"], "local");
          const patch = {};
          const now = Date.now();
          if (all.blocked && typeof all.blocked === "object") {
            const cleanBlocked = {};
            let changed = false;
            for (const [m, until] of Object.entries(all.blocked)) {
              if (typeof until === "number" && until > now) cleanBlocked[m] = until;
              else changed = true;
            }
            if (changed) patch.blocked = cleanBlocked;
          }
          if (!all.corePolicy || typeof all.corePolicy !== "object") {
            patch.corePolicy = {
              schemaVersion: 1,
              globalMode: "standard",
              protectSensitiveSites: true,
              rules: {},
            };
          }
          const prevMeta = all._bgMeta && typeof all._bgMeta === "object" ? all._bgMeta : {};
          patch._bgMeta = {
            installedAt: prevMeta.installedAt || now,
            migratedAt: now,
            kernelVersion: CONSTANTS.KERNEL_VERSION,
          };
          patch._bgSchemaVersion = 1;
          await set(patch, "local");
        },
      },
      {
        to: 2,
        name: "upgrade-v2-multi-bucket-fallback-pool-and-reset-stale-blocks",
        async up() {
          const all = await get(["fallbacks", "blocked"], "local");
          const patch = { _bgSchemaVersion: 2, blocked: {} };
          // Only upgrade untouched legacy default fallbacks; preserve user custom fallbacks
          const fb = typeof all.fallbacks === "string" ? all.fallbacks.trim() : null;
          if (fb === null || fb === "" || fb === CONSTANTS.LEGACY_SINGLE_FALLBACK) {
            patch.fallbacks = CONSTANTS.DEFAULT_FALLBACKS;
          }
          await set(patch, "local");
        },
      },
      {
        to: 3,
        name: "upgrade-v3-gemini4-hydrogen-and-free-pool",
        async up() {
          const all = await get(["model", "fallbacks", "blocked"], "local");
          const patch = { _bgSchemaVersion: 3, blocked: {} };
          const curModel = typeof all.model === "string" ? all.model.trim() : "";
          // Upgrade untouched legacy default model to Gemini 4 Hydrogen (free tier + 1M context)
          if (!curModel || curModel === CONSTANTS.LEGACY_DEFAULT_MODEL) {
            patch.model = CONSTANTS.DEFAULT_MODEL;
          }
          const fb = typeof all.fallbacks === "string" ? all.fallbacks.trim() : "";
          if (!fb || fb === CONSTANTS.LEGACY_SINGLE_FALLBACK || fb === CONSTANTS.LEGACY_V2_FALLBACKS) {
            patch.fallbacks = CONSTANTS.DEFAULT_FALLBACKS;
          }
          await set(patch, "local");
        },
      },
    ];

    async function migrate() {
      return withLock("local:_bgSchemaVersion", async () => {
        const cur = Number(await getOne("_bgSchemaVersion", 0, "local")) || 0;
        migratedVersion = cur;
        if (cur >= CONSTANTS.SCHEMA_VERSION) return { from: cur, to: cur, ran: [] };
        const ran = [];
        for (const m of MIGRATIONS) {
          if (m.to > migratedVersion) {
            await m.up();
            migratedVersion = m.to;
            ran.push(m.name);
            kernel.logger.info("storage", `Migration applied -> v${m.to}: ${m.name}`);
          }
        }
        return { from: cur, to: migratedVersion, ran };
      });
    }

    // ---- Stats, Cache Clear, Safe Config Export/Import ----
    async function getStats() {
      const all = (await get(null, "local")) || {};
      const stats = {
        schemaVersion: migratedVersion || Number(all._bgSchemaVersion) || 0,
        sessionBackedByChrome: hasChromeArea("session"),
        totalKeys: 0,
        totalBytes: 0,
        buckets: {
          contentCache: { keys: 0, bytes: 0 },
          library: { keys: 0, bytes: 0 },
          core: { keys: 0, bytes: 0 },
          settings: { keys: 0, bytes: 0 },
        },
      };
      for (const k of Object.keys(all)) {
        const sz = k.length + JSON.stringify(all[k] === undefined ? "" : all[k]).length;
        stats.totalKeys++;
        stats.totalBytes += sz;
        if (CACHE_PREFIX.test(k) || k === "_cacheIdx") {
          stats.buckets.contentCache.keys++;
          stats.buckets.contentCache.bytes += sz;
        } else if (k === "bookmarks" || k === "videoIndex" || k === "pinnedVideos") {
          stats.buckets.library.keys++;
          stats.buckets.library.bytes += sz;
        } else if (k.startsWith("_bg") || k.startsWith("ns:") || k === "corePolicy") {
          stats.buckets.core.keys++;
          stats.buckets.core.bytes += sz;
        } else {
          stats.buckets.settings.keys++;
          stats.buckets.settings.bytes += sz;
        }
      }
      return stats;
    }

    async function clearContentCache() {
      const all = (await get(null, "local")) || {};
      const cacheKeys = Object.keys(all).filter((k) => CACHE_PREFIX.test(k) || k === "_cacheIdx");
      if (cacheKeys.length) await remove(cacheKeys, "local");
      const prunedSession = await cachePrune(true);
      return { removedLocal: cacheKeys.length, removedSession: prunedSession };
    }

    async function exportConfig() {
      const all = (await get(null, "local")) || {};
      const settings = {};
      for (const k of Object.keys(all)) {
        if (CACHE_PREFIX.test(k) || SECRET_KEYS.has(k) || k.startsWith("_")) continue;
        if (k === "savedLoops" || k === "bookmarks" || k === "videoIndex" || k === "pinnedVideos" || k === "vocab" || k === "studyStats") continue;
        if (k === "altBase" && typeof all[k] === "string" && all[k].trim()) {
          try {
            const u = new URL(all[k].trim());
            u.username = "";
            u.password = "";
            u.search = "";
            u.hash = "";
            settings[k] = u.href.replace(/\/+$/, "");
          } catch (_) {
            settings[k] = all[k];
          }
          continue;
        }
        settings[k] = all[k];
      }
      const savedLoops = all.savedLoops && typeof all.savedLoops === "object" && !Array.isArray(all.savedLoops) ? all.savedLoops : {};
      const bookmarks = all.bookmarks && typeof all.bookmarks === "object" && !Array.isArray(all.bookmarks) ? all.bookmarks : {};
      const videoIndex = all.videoIndex && typeof all.videoIndex === "object" && !Array.isArray(all.videoIndex) ? all.videoIndex : {};
      const pinnedVideos = Array.isArray(all.pinnedVideos) ? all.pinnedVideos.slice(0, 3) : [];
      const vocab = Array.isArray(all.vocab) ? all.vocab.slice(0, 600) : [];
      const studyStats = all.studyStats && typeof all.studyStats === "object" && !Array.isArray(all.studyStats) ? all.studyStats : { days: {}, scoreSum: 0, scoreCount: 0 };
      let loopsCount = 0;
      Object.values(savedLoops).forEach((arr) => { if (Array.isArray(arr)) loopsCount += arr.length; });
      let bookmarksCount = 0;
      Object.values(bookmarks).forEach((arr) => { if (Array.isArray(arr)) bookmarksCount += arr.length; });
      return {
        _yta: "backup",
        formatVersion: 2,
        version: BG.getCurVersion(),
        schemaVersion: CONSTANTS.SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        summary: {
          settingsCount: Object.keys(settings).length,
          loopsCount,
          bookmarksCount,
          videosCount: Object.keys(videoIndex).length,
          vocabCount: vocab.length,
        },
        settings,
        savedLoops,
        library: { bookmarks, videoIndex, pinnedVideos, vocab, studyStats },
      };
    }

    async function importConfig(parsed, opts = {}) {
      const mode = opts && opts.mode === "replace" ? "replace" : "merge";
      const data = parsed && typeof parsed.settings === "object" && !Array.isArray(parsed.settings) ? parsed.settings : parsed;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new KernelError(ERR.VALIDATION, "Noto'g'ri sozlamalar JSON formati.");
      }
      const BLOCKED_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);
      const stripProtoKeys = (obj) => {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
        const out = {};
        for (const key of Object.keys(obj)) {
          if (BLOCKED_PROTO_KEYS.has(key)) continue;
          out[key] = obj[key];
        }
        return out;
      };
      const normalizePinEntry = (item) => {
        if (typeof item === "string" && item.trim()) return item.trim();
        if (item && typeof item === "object" && typeof item.vid === "string" && item.vid.trim()) {
          return {
            vid: item.vid.trim().slice(0, 32),
            title: String(item.title || "").slice(0, 240),
            channel: String(item.channel || "").slice(0, 120),
            summary: String(item.summary || "").slice(0, 4000),
            savedAt: Number(item.savedAt) || Date.now(),
          };
        }
        return null;
      };
      const pinKeyOf = (item) => (typeof item === "string" ? item : item && item.vid ? item.vid : "");

      const clean = {};
      for (const k of Object.keys(data)) {
        if (BLOCKED_PROTO_KEYS.has(k)) continue;
        if (!CACHE_PREFIX.test(k) && !SECRET_KEYS.has(k) && !k.startsWith("_") && k !== "library") {
          clean[k] = data[k] && typeof data[k] === "object" && !Array.isArray(data[k]) ? stripProtoKeys(data[k]) : data[k];
        }
      }
      const rawLoops = parsed && parsed.savedLoops && typeof parsed.savedLoops === "object" && !Array.isArray(parsed.savedLoops) ? parsed.savedLoops : null;
      const lib = parsed && parsed.library && typeof parsed.library === "object" && !Array.isArray(parsed.library) ? parsed.library : {};
      const rawBms = lib.bookmarks && typeof lib.bookmarks === "object" && !Array.isArray(lib.bookmarks) ? lib.bookmarks : null;
      const rawVidx = lib.videoIndex && typeof lib.videoIndex === "object" && !Array.isArray(lib.videoIndex) ? lib.videoIndex : null;
      const rawPins = Array.isArray(lib.pinnedVideos) ? lib.pinnedVideos : null;
      const rawVocab = Array.isArray(lib.vocab) ? lib.vocab : Array.isArray(parsed && parsed.vocab) ? parsed.vocab : null;
      const rawStudy = lib.studyStats && typeof lib.studyStats === "object" && !Array.isArray(lib.studyStats) ? lib.studyStats : null;

      if (mode === "merge") {
        const cur = (await get(["savedLoops", "bookmarks", "videoIndex", "pinnedVideos", "vocab", "studyStats", "customPrompts", "chSpeeds", "audioChModes", "corePolicy"], "local")) || {};
        if (clean.customPrompts && Array.isArray(clean.customPrompts) && Array.isArray(cur.customPrompts)) {
          const map = new Map();
          for (const p of [...cur.customPrompts, ...clean.customPrompts]) {
            if (!p || typeof p !== "object") continue;
            const k = String(p.id || p.title || p.label || "").trim().toLowerCase();
            if (k) map.set(k, p);
          }
          clean.customPrompts = [...map.values()].slice(0, 40);
        }
        if (clean.chSpeeds && typeof clean.chSpeeds === "object" && !Array.isArray(clean.chSpeeds)) {
          const mergedSpeeds = { ...(cur.chSpeeds && typeof cur.chSpeeds === "object" ? cur.chSpeeds : {}), ...clean.chSpeeds };
          const entries = Object.entries(mergedSpeeds).slice(-100);
          clean.chSpeeds = Object.fromEntries(entries);
        }
        if (clean.audioChModes && typeof clean.audioChModes === "object" && !Array.isArray(clean.audioChModes)) {
          const mergedChAudio = { ...(cur.audioChModes && typeof cur.audioChModes === "object" ? cur.audioChModes : {}), ...clean.audioChModes };
          const entries = Object.entries(mergedChAudio).slice(-80);
          clean.audioChModes = Object.fromEntries(entries);
        }
        if (clean.corePolicy && typeof clean.corePolicy === "object" && cur.corePolicy && typeof cur.corePolicy === "object") {
          // Never allow an imported backup in merge mode to silently weaken local security protections
          const rank = { strict: 2, standard: 1, permissive: 0 };
          const curMode = cur.corePolicy.globalMode || "standard";
          const incMode = clean.corePolicy.globalMode || curMode;
          clean.corePolicy = {
            schemaVersion: 1,
            globalMode: (rank[curMode] ?? 1) >= (rank[incMode] ?? 1) ? curMode : incMode,
            protectSensitiveSites: cur.corePolicy.protectSensitiveSites !== false || clean.corePolicy.protectSensitiveSites !== false,
            rules: {
              ...stripProtoKeys(clean.corePolicy.rules || {}),
              ...stripProtoKeys(cur.corePolicy.rules || {}),
            },
          };
        }
        if (rawLoops) {
          const mergedLoops = { ...(cur.savedLoops && typeof cur.savedLoops === "object" ? cur.savedLoops : {}) };
          for (const [vid, list] of Object.entries(rawLoops)) {
            if (BLOCKED_PROTO_KEYS.has(vid) || !Array.isArray(list)) continue;
            const base = Array.isArray(mergedLoops[vid]) ? mergedLoops[vid].slice() : [];
            for (const it of list) {
              if (!it || typeof it !== "object" || !isFinite(Number(it.a)) || !isFinite(Number(it.b))) continue;
              const dup = base.findIndex((x) => Math.abs(x.a - it.a) < 0.5 && Math.abs(x.b - it.b) < 0.5);
              if (dup >= 0) {
                const prevTs = Number(base[dup].createdAt) || 0;
                const incTs = Number(it.createdAt) || 0;
                if (incTs >= prevTs) base[dup] = { ...base[dup], ...it };
              } else base.push(it);
            }
            mergedLoops[vid] = base.slice(0, 20);
          }
          clean.savedLoops = mergedLoops;
        }
        if (rawBms) {
          const mergedBms = { ...(cur.bookmarks && typeof cur.bookmarks === "object" ? cur.bookmarks : {}) };
          for (const [vid, list] of Object.entries(rawBms)) {
            if (BLOCKED_PROTO_KEYS.has(vid) || !Array.isArray(list)) continue;
            const base = Array.isArray(mergedBms[vid]) ? mergedBms[vid].slice() : [];
            for (const bm of list) {
              if (!bm || typeof bm !== "object") continue;
              const dup = base.some((x) => Math.abs(Number(x.t) - Number(bm.t)) < 0.5 && (x.note || "") === (bm.note || ""));
              if (!dup) base.push(bm);
            }
            mergedBms[vid] = base.slice(0, 100);
          }
          clean.bookmarks = mergedBms;
        }
        if (rawVidx) {
          clean.videoIndex = { ...(cur.videoIndex && typeof cur.videoIndex === "object" ? cur.videoIndex : {}), ...stripProtoKeys(rawVidx) };
        }
        if (rawPins) {
          const pinMap = new Map();
          for (const item of [...(Array.isArray(cur.pinnedVideos) ? cur.pinnedVideos : []), ...rawPins]) {
            const norm = normalizePinEntry(item);
            if (!norm) continue;
            const pk = pinKeyOf(norm);
            if (!pk) continue;
            if (!pinMap.has(pk) || typeof pinMap.get(pk) === "string") pinMap.set(pk, norm);
          }
          clean.pinnedVideos = [...pinMap.values()].slice(0, 3);
        }
        if (rawVocab) {
          const map = new Map();
          const curArr = Array.isArray(cur.vocab) ? cur.vocab : [];
          for (const c of [...curArr, ...rawVocab]) {
            if (!c || typeof c !== "object" || typeof c.word !== "string" || !c.word.trim()) continue;
            const k = (c.key || c.word).toLowerCase().trim();
            const prev = map.get(k);
            if (!prev || (Number(c.lastReviewedAt) || 0) >= (Number(prev.lastReviewedAt) || 0)) map.set(k, { ...prev, ...c, key: k });
          }
          clean.vocab = [...map.values()].slice(0, 600);
        }
        if (rawStudy) {
          const baseDays = (cur.studyStats && cur.studyStats.days && typeof cur.studyStats.days === "object") ? { ...cur.studyStats.days } : {};
          const incDays = (rawStudy.days && typeof rawStudy.days === "object") ? rawStudy.days : {};
          for (const [dk, row] of Object.entries(incDays)) {
            if (BLOCKED_PROTO_KEYS.has(dk) || !row || typeof row !== "object") continue;
            if (!baseDays[dk]) baseDays[dk] = { ...row };
            else {
              baseDays[dk] = {
                phrases: Math.max(Number(baseDays[dk].phrases) || 0, Number(row.phrases) || 0),
                reviews: Math.max(Number(baseDays[dk].reviews) || 0, Number(row.reviews) || 0),
                savedWords: Math.max(Number(baseDays[dk].savedWords) || 0, Number(row.savedWords) || 0),
              };
            }
          }
          const curCount = Number(cur.studyStats && cur.studyStats.scoreCount) || 0;
          const incCount = Number(rawStudy.scoreCount) || 0;
          const curSum = Number(cur.studyStats && cur.studyStats.scoreSum) || 0;
          const incSum = Number(rawStudy.scoreSum) || 0;
          // Keep consistent (scoreSum, scoreCount) pair so avgScore = scoreSum / scoreCount stays valid
          const useInc = incCount > curCount || (incCount === curCount && incSum > curSum);
          clean.studyStats = {
            days: baseDays,
            scoreSum: useInc ? incSum : curSum,
            scoreCount: useInc ? incCount : curCount,
          };
        }
      } else {
        if (rawLoops) clean.savedLoops = stripProtoKeys(rawLoops);
        if (rawBms) clean.bookmarks = stripProtoKeys(rawBms);
        if (rawVidx) clean.videoIndex = stripProtoKeys(rawVidx);
        if (rawPins) clean.pinnedVideos = rawPins.map(normalizePinEntry).filter(Boolean).slice(0, 3);
        if (rawVocab) clean.vocab = rawVocab.slice(0, 600);
        if (rawStudy) clean.studyStats = rawStudy;
      }

      const count = Object.keys(clean).length;
      if (!count) throw new KernelError(ERR.VALIDATION, "Import qilinadigan sozlamalar topilmadi.");
      await set(clean, "local");
      return { importedKeys: count, mode, keys: Object.keys(clean) };
    }

    return {
      CACHE_PREFIX,
      SECRET_KEYS,
      get,
      getOne,
      set,
      remove,
      withLock,
      transaction,
      namespace,
      cacheGet,
      cacheSet,
      cacheDelete,
      cachePrune,
      migrate,
      getStats,
      clearContentCache,
      exportConfig,
      importConfig,
      async init() {
        await migrate();
      },
      async health() {
        const s = await getStats();
        return {
          ok: true,
          schemaVersion: s.schemaVersion,
          sessionBacked: s.sessionBackedByChrome,
          totalKeys: s.totalKeys,
          totalKB: Number((s.totalBytes / 1024).toFixed(1)),
          l1Entries: l1Cache.size,
        };
      },
    };
  }

  const storage = createStorageEngine();
  kernel.registerService("storage", storage);
  BG.storage = storage;
  BG.createStorageEngine = createStorageEngine;
})();
