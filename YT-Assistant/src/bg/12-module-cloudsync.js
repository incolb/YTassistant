// YT Assistant Backend Kernel — 12-module-cloudsync.js
// Private GitHub Gist Cloud Sync (Backup v2, 100% secret-free) + lightweight chrome.storage.sync preference mirror.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { ERR, KernelError, kernel, storage, http, scheduler } = BG;

  const GIST_API = "https://api.github.com/gists";
  const GIST_FILENAME = "yt-assistant-backup-v2.json";
  const TOKEN_KEY = "cloudSyncToken";
  const META_KEY = "_bgCloudSyncMeta";
  const HOTKEY_SYNC_KEYS = new Set(["keys", "spdStep", "spdPreset", "skipFwd", "skipBack"]);
  const SYNC_PREF_KEYS = [
    "uiLang", "theme", "placement", "iconOpacity",
    "useSearch", "useVision", "useComments",
    "capMode", "capLastMode", "capLang", "capPillOn", "capStyle",
    "capFs", "capFont", "capBold", "capColor", "capBgOp", "capBottom", "capMaxW", "capMaxLines", "capLookup",
    "sbOn", "sbAuto", "sbCats",
    "chSpeedOn", "chSpeeds", "userStyle", "customPrompts",
    "accent", "uiStyle", "appearance", "effectsMode", "motionMode",
    "fontSize", "perf", "answerMode", "fontFamily",
    "iconSize", "iconColor", "anim", "animLevel",
    "glowOn", "glowMode", "glowColor", "glowStyle", "glowLevel",
    "panelW", "panelH", "panelPos", "panelScreen",
    "loopPopW", "loopPopH", "loopPopPos", "loopGapSec",
    "shadowRepeats", "shadowPause", "shadowAutoNext",
    "spdStep", "spdPreset", "skipFwd", "skipBack",
    "hudOn", "hudMode", "hudScale", "hudFs", "hudStyle", "hudFont", "hudXSign", "hudDec", "hudColor", "hudPos",
    "keys",
    "audioPermMode", "audioPermRecipe", "audioKeepPerm", "audioPerChannel", "audioChModes",
  ];

  function utf8Bytes(str) {
    try {
      return new TextEncoder().encode(String(str || "")).length;
    } catch (_) {
      return String(str || "").length * 2;
    }
  }

  function hasChromeSync() {
    try {
      return !!(
        typeof chrome !== "undefined" &&
        chrome.storage &&
        chrome.storage.sync &&
        typeof chrome.storage.sync.get === "function"
      );
    } catch (_) {
      return false;
    }
  }

  function createCloudSyncModule() {
    async function loadMeta() {
      const raw = await storage.getOne(META_KEY, {}, "local");
      return raw && typeof raw === "object" ? raw : {};
    }

    async function saveMeta(patch) {
      return storage.transaction(
        META_KEY,
        (cur) => ({ ...(cur && typeof cur === "object" ? cur : {}), ...patch }),
        { area: "local", defaultValue: {} }
      );
    }

    async function getStatus() {
      const [token, meta] = await Promise.all([
        storage.getOne(TOKEN_KEY, "", "local"),
        loadMeta(),
      ]);
      const hasToken = typeof token === "string" && token.trim().length > 0;
      return {
        configured: hasToken,
        hasToken,
        gistId: meta.gistId || "",
        gistUrl: meta.gistId ? `https://gist.github.com/${meta.gistId}` : "",
        autoSync: !!meta.autoSync,
        lastPushAt: meta.lastPushAt || 0,
        lastPullAt: meta.lastPullAt || 0,
        lastSyncSummary: meta.lastSyncSummary || null,
        chromeSyncAvailable: hasChromeSync(),
      };
    }

    async function configure({ token, gistId, autoSync } = {}) {
      if (token !== undefined) {
        const cleanTok = String(token || "").trim();
        if (cleanTok) await storage.set({ [TOKEN_KEY]: cleanTok }, "local");
        else await storage.remove(TOKEN_KEY, "local");
      }
      const patch = {};
      if (gistId !== undefined) {
        const cleanId = String(gistId || "").trim().replace(/^.*\/([0-9a-f]{8,64}).*$/i, "$1");
        if (cleanId && !/^[0-9a-fA-F]{6,64}$/.test(cleanId)) {
          throw new KernelError(ERR.VALIDATION, "Noto'g'ri GitHub Gist ID formati.");
        }
        patch.gistId = cleanId;
      }
      if (typeof autoSync === "boolean") {
        patch.autoSync = autoSync;
        if (scheduler && typeof scheduler.registerJob === "function") {
          if (autoSync) {
            scheduler.registerJob("cloud.autoSync", {
              periodInMinutes: 60,
              run: async () => {
                const st = await getStatus();
                if (st.configured && st.autoSync) {
                  await pushToGist().catch((e) => kernel.logger.warn("cloudsync", "Auto-sync push failed", e));
                }
              },
            });
          } else if (typeof scheduler.unregisterJob === "function") {
            scheduler.unregisterJob("cloud.autoSync");
          }
        }
      }
      if (Object.keys(patch).length) await saveMeta(patch);
      return getStatus();
    }

    async function pushToGist() {
      const token = String((await storage.getOne(TOKEN_KEY, "", "local")) || "").trim();
      if (!token) {
        throw new KernelError(ERR.VALIDATION, "Avval GitHub Personal Access Token (gist ruxsati bilan) kiriting.");
      }
      const meta = await loadMeta();
      const backup = await storage.exportConfig();
      // Defense-in-depth: guarantee zero secret keys ever leave the browser
      if (backup && backup.settings) {
        delete backup.settings.apiKey;
        delete backup.settings.altKey;
        delete backup.settings.altProviders;
        delete backup.settings.cloudSyncToken;
      }
      const content = JSON.stringify(backup, null, 2);
      const bodyObj = {
        description: "YT Assistant — Private Cloud Backup v2 (secret-free)",
        public: false,
        files: {
          [GIST_FILENAME]: { content },
        },
      };

      const isUpdate = !!(meta.gistId && /^[0-9a-fA-F]{6,64}$/.test(meta.gistId));
      const url = isUpdate ? `${GIST_API}/${meta.gistId}` : GIST_API;
      const method = isUpdate ? "PATCH" : "POST";

      const req = await http.request(
        url,
        {
          method,
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "X-GitHub-Api-Version": "2022-11-28",
          },
          body: JSON.stringify(bodyObj),
        },
        { timeoutMs: 20000 }
      );
      let data;
      try {
        const res = req.res;
        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          if (res.status === 401 || res.status === 403) {
            throw new KernelError(ERR.UNAUTHORIZED, "GitHub token yaroqsiz yoki 'gist' ruxsati yo'q.");
          }
          if (res.status === 404 && isUpdate) {
            throw new KernelError(ERR.NOT_FOUND, "Ko'rsatilgan Gist ID topilmadi. ID ni tozalab yangi Gist yarating.");
          }
          throw new KernelError(ERR.PROVIDER_ERROR, `GitHub Gist xatosi (${res.status}): ${txt.slice(0, 140)}`);
        }
        data = await res.json();
      } finally {
        req.cleanup();
      }
      const newId = String((data && data.id) || meta.gistId || "");
      const now = Date.now();
      await saveMeta({
        gistId: newId,
        lastPushAt: now,
        lastSyncSummary: backup.summary || null,
      });
      kernel.logger.info("cloudsync", "Pushed secret-free backup to private Gist", { gistId: newId });
      return {
        ok: true,
        gistId: newId,
        htmlUrl: (data && data.html_url) || (newId ? `https://gist.github.com/${newId}` : ""),
        pushedAt: now,
        summary: backup.summary || null,
      };
    }

    async function pullFromGist({ mode = "merge", gistId } = {}) {
      const token = String((await storage.getOne(TOKEN_KEY, "", "local")) || "").trim();
      const meta = await loadMeta();
      const targetId = String(gistId || meta.gistId || "").trim();
      if (!targetId || !/^[0-9a-fA-F]{6,64}$/.test(targetId)) {
        throw new KernelError(ERR.VALIDATION, "Gist ID ko'rsatilmagan — avval Gist yarating yoki ID kiriting.");
      }
      const headers = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const req = await http.request(`${GIST_API}/${targetId}`, { method: "GET", headers }, { timeoutMs: 20000 });
      let data;
      try {
        const res = req.res;
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            throw new KernelError(ERR.UNAUTHORIZED, "Yopiq Gist'ni o'qish uchun to'g'ri GitHub token kerak.");
          }
          if (res.status === 404) {
            throw new KernelError(ERR.NOT_FOUND, "GitHub Gist topilmadi.");
          }
          throw new KernelError(ERR.PROVIDER_ERROR, `GitHub Gist yuklash xatosi (${res.status}).`);
        }
        data = await res.json();
      } finally {
        req.cleanup();
      }
      const files = (data && data.files) || {};
      const fileObj = files[GIST_FILENAME] || Object.values(files).find((f) => f && f.filename && f.filename.endsWith(".json"));
      if (!fileObj || (typeof fileObj.content !== "string" && !fileObj.raw_url)) {
        throw new KernelError(ERR.NOT_FOUND, `Gist ichida ${GIST_FILENAME} topilmadi.`);
      }
      let rawText = typeof fileObj.content === "string" ? fileObj.content : "";
      // GitHub Gist API truncates files larger than ~1 MB; fetch complete file from raw_url when truncated
      if (fileObj.truncated && typeof fileObj.raw_url === "string" && /^https:\/\/gist\.githubusercontent\.com\//i.test(fileObj.raw_url)) {
        const rawReq = await http.request(fileObj.raw_url, { method: "GET" }, { timeoutMs: 25000 });
        try {
          if (!rawReq.res.ok) throw new KernelError(ERR.PROVIDER_ERROR, `Gist raw yuklash xatosi (${rawReq.res.status}).`);
          rawText = await rawReq.res.text();
        } finally {
          rawReq.cleanup();
        }
      }
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch (_) {
        throw new KernelError(ERR.VALIDATION, "Gist fayli yaroqli JSON emas.");
      }

      const imported = await storage.importConfig(parsed, { mode: mode === "replace" ? "replace" : "merge" });
      const now = Date.now();
      await saveMeta({ gistId: targetId, lastPullAt: now });
      kernel.logger.info("cloudsync", "Pulled and merged backup from Gist", { gistId: targetId, keys: imported.importedKeys });
      return {
        ok: true,
        gistId: targetId,
        pulledAt: now,
        importedKeys: imported.importedKeys,
        mode: imported.mode,
      };
    }

    async function syncChromePrefs(direction = "push") {
      if (!hasChromeSync()) {
        throw new KernelError(ERR.PERMISSION_MISSING, "chrome.storage.sync bu muhitda mavjud emas.");
      }
      if (direction === "pull") {
        const synced = (await chrome.storage.sync.get(["ytaPrefsV1", "ytaHotkeysV1"])) || {};
        const prefs = synced.ytaPrefsV1 && typeof synced.ytaPrefsV1 === "object" ? synced.ytaPrefsV1 : {};
        const hk = synced.ytaHotkeysV1 && typeof synced.ytaHotkeysV1 === "object" ? synced.ytaHotkeysV1 : {};
        const merged = { ...prefs, ...hk };
        const clean = {};
        for (const k of SYNC_PREF_KEYS) {
          if (k in merged && merged[k] !== undefined) clean[k] = merged[k];
        }
        if (Object.keys(clean).length) await storage.set(clean, "local");
        return { ok: true, direction: "pull", count: Object.keys(clean).length };
      }
      const cur = (await storage.get(SYNC_PREF_KEYS, "local")) || {};
      const now = Date.now();
      const hk = { updatedAt: now };
      const prefs = { updatedAt: now };
      for (const k of SYNC_PREF_KEYS) {
        if (cur[k] === undefined) continue;
        if (HOTKEY_SYNC_KEYS.has(k)) hk[k] = cur[k];
        prefs[k] = cur[k];
      }
      // Enforce Chrome's 8,192 UTF-8 byte per-item sync quota cleanly (progressive trim of heavy maps only when needed)
      const MAX_ITEM_BYTES = 7800;
      const trimOrder = ["audioChModes", "chSpeeds", "customPrompts", "userStyle", "audioPermRecipe"];
      for (const field of trimOrder) {
        if (utf8Bytes("ytaPrefsV1" + JSON.stringify(prefs)) <= MAX_ITEM_BYTES) break;
        delete prefs[field];
      }
      const payload = {};
      if (utf8Bytes("ytaHotkeysV1" + JSON.stringify(hk)) <= MAX_ITEM_BYTES) payload.ytaHotkeysV1 = hk;
      if (utf8Bytes("ytaPrefsV1" + JSON.stringify(prefs)) <= MAX_ITEM_BYTES) {
        payload.ytaPrefsV1 = prefs;
        payload.ytaPrefsAt = now;
      }
      if (Object.keys(payload).length) await chrome.storage.sync.set(payload);
      return { ok: true, direction: "push", count: Math.max(0, Object.keys(prefs).length - 1) };
    }

    return {
      GIST_FILENAME,
      SYNC_PREF_KEYS,
      getStatus,
      configure,
      pushToGist,
      pullFromGist,
      syncChromePrefs,
      async init() {
        const st = await getStatus();
        if (st.configured && st.autoSync && scheduler && typeof scheduler.registerJob === "function") {
          scheduler.registerJob("cloud.autoSync", {
            periodInMinutes: 60,
            run: async () => {
              const cur = await getStatus();
              if (cur.configured && cur.autoSync) {
                await pushToGist().catch((e) => kernel.logger.warn("cloudsync", "Auto-sync push failed", e));
              }
            },
          });
        }
      },
      async health() {
        const st = await getStatus();
        return { ok: true, configured: st.configured, hasGist: !!st.gistId, autoSync: !!st.autoSync, chromeSync: st.chromeSyncAvailable };
      },
    };
  }

  const cloudsync = createCloudSyncModule();
  kernel.registerService("cloudsync", cloudsync);
  BG.cloudsync = cloudsync;
  BG.createCloudSyncModule = createCloudSyncModule;
})();
