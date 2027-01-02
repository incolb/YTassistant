// YT Assistant Backend Kernel — 04-tabs.js
// Browser-wide Tab & Site Supervisor: active Chrome tabs tracking + passive content heartbeats + adapter registry + cross-tab orchestration.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, ERR, KernelError, kernel, storage, policy } = BG;

  const SESSION_TABS_KEY = "_bgTabsSnapshot";

  function hasChromeTabsApi() {
    try {
      return !!(
        typeof chrome !== "undefined" &&
        chrome.tabs &&
        typeof chrome.tabs.query === "function" &&
        chrome.tabs.onUpdated &&
        typeof chrome.tabs.onUpdated.addListener === "function"
      );
    } catch (_) {
      return false;
    }
  }

  function hasChromeScriptingApi() {
    try {
      return !!(typeof chrome !== "undefined" && chrome.scripting && typeof chrome.scripting.executeScript === "function");
    } catch (_) {
      return false;
    }
  }

  function createTabSupervisor() {
    const tabs = new Map(); // tabId -> TabRecord
    const adapters = new Map(); // id -> { id, priority, match, capabilities, label }
    let activeTabId = null;
    let activeWindowId = null;
    let chromeListenersHooked = false;
    let persistTimer = null;

    // ---- Pluggable Site Adapter Registry ----
    function registerAdapter(id, spec) {
      if (!id || !spec || typeof spec.match !== "function") {
        throw new KernelError(ERR.VALIDATION, "Invalid site adapter registration");
      }
      adapters.set(id, {
        id,
        label: spec.label || id,
        priority: Number(spec.priority) || 50,
        match: spec.match,
        capabilities: Array.isArray(spec.capabilities) ? [...spec.capabilities] : ["read"],
      });
    }

    function listAdapters() {
      return [...adapters.values()]
        .sort((a, b) => b.priority - a.priority)
        .map((a) => ({ id: a.id, label: a.label, priority: a.priority, capabilities: a.capabilities }));
    }

    function classifySite(rawUrl) {
      const info = policy.classifyUrl(rawUrl);
      if (info.category === "restricted" || !info.valid) {
        return { siteType: "restricted", adapterId: null, info };
      }
      const ordered = [...adapters.values()].sort((a, b) => b.priority - a.priority);
      for (const ad of ordered) {
        try {
          if (ad.match(info)) return { siteType: ad.id, adapterId: ad.id, info };
        } catch (_) {}
      }
      return { siteType: "generic", adapterId: "generic", info };
    }

    // Built-in Site Adapters (future upgrades can register dedicated domain adapters without editing core)
    registerAdapter("youtube", {
      label: "YouTube",
      priority: 100,
      capabilities: ["transcript", "video-ai", "lyrics", "sponsorblock", "speed-hud", "overlay"],
      match: (info) => /(^|\.)youtube\.com$/i.test(info.host) || info.host === "youtu.be",
    });
    registerAdapter("github", {
      label: "GitHub",
      priority: 80,
      capabilities: ["page-read", "code-context"],
      match: (info) => /(^|\.)github\.com$/i.test(info.host),
    });
    registerAdapter("docs", {
      label: "Docs & Knowledge",
      priority: 70,
      capabilities: ["page-read", "article-summary"],
      match: (info) =>
        /(^|\.)(docs\.google\.com|notion\.so|developer\.mozilla\.org|wikipedia\.org|medium\.com|substack\.com)$/i.test(
          info.host
        ),
    });
    registerAdapter("media", {
      label: "Streaming Media",
      priority: 65,
      capabilities: ["media-control", "page-read"],
      match: (info) =>
        /(^|\.)(vimeo\.com|twitch\.tv|netflix\.com|spotify\.com|soundcloud\.com|coursera\.org|udemy\.com)$/i.test(
          info.host
        ),
    });
    registerAdapter("generic", {
      label: "Universal Web",
      priority: 1,
      capabilities: ["page-read"],
      match: (info) => info.category === "web" || info.category === "local",
    });

    // ---- Session Persistence (survives MV3 Service Worker restart) ----
    function schedulePersist() {
      if (persistTimer) return;
      persistTimer = setTimeout(async () => {
        persistTimer = null;
        try {
          const arr = [...tabs.values()].slice(-CONSTANTS.MAX_TABS_TRACKED);
          await storage.set({ [SESSION_TABS_KEY]: { activeTabId, activeWindowId, tabs: arr, savedAt: Date.now() } }, "session");
        } catch (_) {}
      }, 350);
    }

    async function restoreFromSession() {
      try {
        const snap = await storage.getOne(SESSION_TABS_KEY, null, "session");
        if (snap && Array.isArray(snap.tabs)) {
          for (const rec of snap.tabs) {
            if (!rec || typeof rec.tabId !== "number") continue;
            const live = tabs.get(rec.tabId);
            // Never overwrite fresher tab events received during SW wake-up
            if (!live || (Number(rec.updatedAt) || 0) > (Number(live.updatedAt) || 0)) {
              tabs.set(rec.tabId, rec);
            }
          }
          if (activeTabId == null && typeof snap.activeTabId === "number") activeTabId = snap.activeTabId;
          if (activeWindowId == null && typeof snap.activeWindowId === "number") activeWindowId = snap.activeWindowId;
        }
      } catch (_) {}
    }

    // ---- Tab Record Upsert & Queries ----
    function upsertTab(tabId, patch, source = "passive") {
      if (typeof tabId !== "number" || tabId < 0) return null;
      const now = Date.now();
      const prev = tabs.get(tabId) || {
        tabId,
        windowId: null,
        url: "",
        origin: "",
        host: "",
        title: "",
        siteType: "generic",
        adapterId: null,
        active: false,
        audible: false,
        pinned: false,
        muted: false,
        status: "complete",
        hasContentScript: false,
        context: {},
        source,
        createdAt: now,
        updatedAt: now,
      };
      const url = patch.url !== undefined ? String(patch.url || "") : prev.url;
      const cls = url ? classifySite(url) : { siteType: prev.siteType, adapterId: prev.adapterId, info: { origin: prev.origin, host: prev.host } };
      const next = {
        ...prev,
        windowId: patch.windowId !== undefined ? patch.windowId : prev.windowId,
        url,
        origin: cls.info.origin || prev.origin,
        host: cls.info.host || prev.host,
        title: patch.title !== undefined ? String(patch.title || "").slice(0, 300) : prev.title,
        siteType: patch.siteType || cls.siteType,
        adapterId: cls.adapterId,
        active: patch.active !== undefined ? !!patch.active : prev.active,
        audible: patch.audible !== undefined ? !!patch.audible : prev.audible,
        pinned: patch.pinned !== undefined ? !!patch.pinned : prev.pinned,
        muted: patch.muted !== undefined ? !!patch.muted : prev.muted,
        status: patch.status !== undefined ? String(patch.status) : prev.status,
        hasContentScript: patch.hasContentScript !== undefined ? !!patch.hasContentScript : prev.hasContentScript,
        context: patch.context ? { ...prev.context, ...patch.context } : prev.context,
        source: source === "chrome" ? "chrome" : prev.source || source,
        updatedAt: now,
      };
      tabs.set(tabId, next);
      if (tabs.size > CONSTANTS.MAX_TABS_TRACKED) {
        const oldestKey = tabs.keys().next().value;
        if (oldestKey !== tabId) tabs.delete(oldestKey);
      }
      if (next.active) {
        activeTabId = tabId;
        if (next.windowId != null) activeWindowId = next.windowId;
      }
      schedulePersist();
      kernel.bus.emit("tabs.updated", { tabId, tab: summarizeTab(next) });
      return next;
    }

    function removeTab(tabId) {
      if (!tabs.has(tabId)) return;
      tabs.delete(tabId);
      if (activeTabId === tabId) activeTabId = null;
      schedulePersist();
      kernel.bus.emit("tabs.removed", { tabId });
    }

    function summarizeTab(rec) {
      const verdict = policy.evaluateUrl(rec.url, "page:script");
      return {
        tabId: rec.tabId,
        windowId: rec.windowId,
        url: rec.url,
        host: rec.host,
        title: rec.title,
        siteType: rec.siteType,
        adapterId: rec.adapterId,
        active: rec.active,
        audible: rec.audible,
        pinned: rec.pinned,
        muted: rec.muted,
        status: rec.status,
        hasContentScript: rec.hasContentScript,
        policyAccess: verdict.access,
        contextKeys: Object.keys(rec.context || {}),
        updatedAt: rec.updatedAt,
      };
    }

    // ---- Active Chrome Tabs Sync (auto-activates when `tabs` permission is granted) ----
    async function syncFromChromeTabs() {
      const perms = await policy.getPermissions();
      if (!perms.capabilities.tabs || !hasChromeTabsApi()) return false;
      try {
        const list = await chrome.tabs.query({});
        const liveIds = new Set();
        for (const t of list || []) {
          if (typeof t.id !== "number") continue;
          liveIds.add(t.id);
          upsertTab(
            t.id,
            {
              windowId: t.windowId,
              url: t.url || t.pendingUrl || "",
              title: t.title || "",
              active: !!t.active,
              audible: !!t.audible,
              pinned: !!t.pinned,
              muted: !!(t.mutedInfo && t.mutedInfo.muted),
              status: t.status || "complete",
            },
            "chrome"
          );
        }
        // Drop closed tabs that are no longer open in Chrome
        for (const id of [...tabs.keys()]) {
          if (!liveIds.has(id)) tabs.delete(id);
        }
        schedulePersist();
        return true;
      } catch (e) {
        kernel.logger.warn("tabs", "chrome.tabs.query failed", e);
        return false;
      }
    }

    function hookChromeTabListeners() {
      if (chromeListenersHooked || !hasChromeTabsApi()) return false;
      chromeListenersHooked = true;
      chrome.tabs.onCreated.addListener((t) => {
        if (t && typeof t.id === "number") {
          upsertTab(
            t.id,
            {
              windowId: t.windowId,
              url: t.url || t.pendingUrl || "",
              title: t.title || "",
              active: !!t.active,
              pinned: !!t.pinned,
              status: t.status || "loading",
            },
            "chrome"
          );
        }
      });
      chrome.tabs.onUpdated.addListener((tabId, changeInfo, t) => {
        if (typeof tabId !== "number") return;
        const patch = {};
        if (changeInfo.url !== undefined) patch.url = changeInfo.url;
        else if (t && t.url) patch.url = t.url;
        if (changeInfo.title !== undefined) patch.title = changeInfo.title;
        else if (t && t.title) patch.title = t.title;
        if (changeInfo.audible !== undefined) patch.audible = changeInfo.audible;
        if (changeInfo.pinned !== undefined) patch.pinned = changeInfo.pinned;
        if (changeInfo.mutedInfo !== undefined) patch.muted = !!changeInfo.mutedInfo.muted;
        if (changeInfo.status !== undefined) patch.status = changeInfo.status;
        if (t && t.windowId != null) patch.windowId = t.windowId;
        if (t && t.active !== undefined) patch.active = !!t.active;
        upsertTab(tabId, patch, "chrome");
      });
      chrome.tabs.onRemoved.addListener((tabId) => removeTab(tabId));
      chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
        for (const rec of tabs.values()) {
          if (rec.windowId === windowId && rec.active && rec.tabId !== tabId) rec.active = false;
        }
        activeTabId = tabId;
        activeWindowId = windowId;
        const existing = tabs.get(tabId);
        if (existing) {
          existing.active = true;
          existing.windowId = windowId;
          existing.updatedAt = Date.now();
          schedulePersist();
        }
        kernel.bus.emit("tabs.activated", { tabId, windowId });
      });
      if (chrome.tabs.onReplaced && typeof chrome.tabs.onReplaced.addListener === "function") {
        chrome.tabs.onReplaced.addListener((addedTabId, removedTabId) => {
          const old = tabs.get(removedTabId);
          removeTab(removedTabId);
          if (old) upsertTab(addedTabId, old, "chrome");
        });
      }
      return true;
    }

    async function refreshActiveMode() {
      const perms = await policy.getPermissions();
      if (perms.capabilities.tabs && hasChromeTabsApi()) {
        hookChromeTabListeners();
        await syncFromChromeTabs();
        return true;
      }
      return false;
    }

    // ---- Passive Content Registration & Cross-Tab Context ----
    function registerContentTab(sender, payload = {}) {
      const tabId = sender && sender.tab && typeof sender.tab.id === "number" ? sender.tab.id : 0;
      const url = payload.url || (sender && sender.tab && sender.tab.url) || (sender && sender.url) || "";
      return upsertTab(
        tabId,
        {
          windowId: sender && sender.tab ? sender.tab.windowId : null,
          url,
          title: payload.title,
          siteType: payload.siteType,
          hasContentScript: true,
          context: payload.context && typeof payload.context === "object" ? payload.context : undefined,
        },
        "passive"
      );
    }

    async function listTabs({ siteType, activeOnly = false, includeRestricted = true, refresh = false } = {}) {
      if (refresh) await syncFromChromeTabs();
      let arr = [...tabs.values()];
      if (siteType) arr = arr.filter((r) => r.siteType === siteType);
      if (activeOnly) arr = arr.filter((r) => r.active || r.tabId === activeTabId);
      if (!includeRestricted) arr = arr.filter((r) => r.siteType !== "restricted");
      arr.sort((a, b) => Number(b.active) - Number(a.active) || b.updatedAt - a.updatedAt);
      return arr.map(summarizeTab);
    }

    function getTab(tabId) {
      const rec = tabs.get(tabId);
      return rec ? { ...summarizeTab(rec), context: { ...rec.context } } : null;
    }

    function getCrossTabContext({ tabIds, siteType, maxTabs = 12 } = {}) {
      let arr = [...tabs.values()].filter((r) => r.siteType !== "restricted");
      if (Array.isArray(tabIds) && tabIds.length) {
        const set = new Set(tabIds);
        arr = arr.filter((r) => set.has(r.tabId));
      }
      if (siteType) arr = arr.filter((r) => r.siteType === siteType);
      arr.sort((a, b) => Number(b.active) - Number(a.active) || b.updatedAt - a.updatedAt);
      return arr.slice(0, Math.max(1, Math.min(30, Number(maxTabs) || 12))).map((r) => ({
        tabId: r.tabId,
        url: r.url,
        host: r.host,
        title: r.title,
        siteType: r.siteType,
        active: r.active,
        audible: r.audible,
        context: r.context || {},
      }));
    }

    // ---- Tab Messaging & Broadcast ----
    async function sendToTab(tabId, message) {
      if (tabId == null || !chrome || !chrome.tabs || typeof chrome.tabs.sendMessage !== "function") {
        return { ok: false, error: "tabs.sendMessage unavailable" };
      }
      try {
        const reply = await chrome.tabs.sendMessage(tabId, message);
        return { ok: true, reply };
      } catch (e) {
        return { ok: false, error: String(e && e.message ? e.message : e) };
      }
    }

    async function broadcast(message, { siteType, excludeTabId = null, onlyWithContentScript = false } = {}) {
      const targets = [...tabs.values()].filter((r) => {
        if (excludeTabId !== null && r.tabId === excludeTabId) return false;
        if (r.siteType === "restricted") return false;
        if (siteType && r.siteType !== siteType) return false;
        if (onlyWithContentScript && !r.hasContentScript) return false;
        return policy.evaluateUrl(r.url, "site:read").allowed;
      });
      const results = await Promise.all(
        targets.map(async (r) => ({ tabId: r.tabId, ...(await sendToTab(r.tabId, message)) }))
      );
      return {
        targeted: targets.length,
        delivered: results.filter((x) => x.ok).length,
        results,
      };
    }

    // ---- Policy-Guarded Browser Tab Controls (Foundation for Browser-Wide Controller) ----
    async function controlTab(action, params = {}) {
      const check = await policy.hasPermissions(["tabs"]);
      if (!check.ok || !hasChromeTabsApi()) {
        throw new KernelError(ERR.PERMISSION_MISSING, "Tablarni boshqarish uchun 'tabs' ruxsati kerak.", {
          missingPermissions: ["tabs"],
        });
      }
      const tabId = params.tabId != null ? Number(params.tabId) : activeTabId;
      let targetRec = tabId != null ? tabs.get(tabId) : null;
      let targetUrl = (targetRec && targetRec.url) || "";
      if (!targetUrl && tabId != null && chrome && chrome.tabs && typeof chrome.tabs.get === "function") {
        try {
          const liveTab = await chrome.tabs.get(tabId);
          if (liveTab && (liveTab.url || liveTab.pendingUrl)) {
            targetUrl = liveTab.url || liveTab.pendingUrl || "";
            targetRec = upsertTab(tabId, { url: targetUrl, title: liveTab.title || "", windowId: liveTab.windowId }, "chrome");
          }
        } catch (_) {}
      }
      if (targetUrl) {
        const verdict = policy.evaluateUrl(targetUrl, "tab:control");
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Bu sahifada tab boshqaruvi cheklangan (${verdict.reason}).`, {
            reason: verdict.reason,
            host: (targetRec && targetRec.host) || verdict.info.host,
          });
        }
      }

      switch (action) {
        case "focus": {
          if (tabId == null) throw new KernelError(ERR.VALIDATION, "tabId kerak.");
          const updated = await chrome.tabs.update(tabId, { active: true });
          if (updated && updated.windowId != null && chrome.windows && typeof chrome.windows.update === "function") {
            await chrome.windows.update(updated.windowId, { focused: true }).catch(() => {});
          }
          return { action, tabId, ok: true };
        }
        case "mute":
        case "unmute": {
          if (tabId == null) throw new KernelError(ERR.VALIDATION, "tabId kerak.");
          await chrome.tabs.update(tabId, { muted: action === "mute" });
          return { action, tabId, muted: action === "mute" };
        }
        case "pin":
        case "unpin": {
          if (tabId == null) throw new KernelError(ERR.VALIDATION, "tabId kerak.");
          await chrome.tabs.update(tabId, { pinned: action === "pin" });
          return { action, tabId, pinned: action === "pin" };
        }
        case "reload": {
          if (tabId == null) throw new KernelError(ERR.VALIDATION, "tabId kerak.");
          await chrome.tabs.reload(tabId, { bypassCache: !!params.bypassCache });
          return { action, tabId, reloaded: true };
        }
        case "close": {
          if (tabId == null) throw new KernelError(ERR.VALIDATION, "tabId kerak.");
          await chrome.tabs.remove(tabId);
          return { action, tabId, closed: true };
        }
        case "open": {
          const url = String(params.url || "").trim();
          const info = policy.classifyUrl(url);
          if (!info.valid || info.category === "restricted") {
            throw new KernelError(ERR.POLICY_DENIED, "Faqat xavfsiz http/https manzil ochish mumkin.");
          }
          const created = await chrome.tabs.create({ url: info.url, active: params.active !== false });
          return { action, tabId: created && created.id, url: info.url };
        }
        default:
          throw new KernelError(ERR.VALIDATION, `Noma'lum tab amali: ${action}`);
      }
    }

    // ---- Policy-Guarded Cross-Site Adapter Script Execution ----
    async function executeAdapterFiles(tabId, files = []) {
      if (typeof tabId !== "number" || !Array.isArray(files) || !files.length) {
        throw new KernelError(ERR.VALIDATION, "tabId va files[] kerak.");
      }
      // Prevent arbitrary external script paths; only relative extension scripts allowed
      const safeFiles = files.filter((f) => typeof f === "string" && /^[a-zA-Z0-9_./-]+\.js$/.test(f) && !f.includes(".."));
      if (safeFiles.length !== files.length) {
        throw new KernelError(ERR.VALIDATION, "Noto'g'ri skript fayl yo'li.");
      }
      const rec = tabs.get(tabId);
      let url = (rec && rec.url) || "";
      if (!url && chrome && chrome.tabs && typeof chrome.tabs.get === "function") {
        try {
          const liveTab = await chrome.tabs.get(tabId);
          if (liveTab && (liveTab.url || liveTab.pendingUrl)) url = liveTab.url || liveTab.pendingUrl || "";
        } catch (_) {}
      }
      if (url) {
        const verdict = policy.evaluateUrl(url, "page:script");
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Sahifaga skript kiritish cheklangan (${verdict.reason}).`, {
            reason: verdict.reason,
          });
        }
      } else if (policy.getPolicy().globalMode === "strict") {
        throw new KernelError(ERR.POLICY_DENIED, "Strict rejimda noma'lum sahifaga skript kiritish taqiqlangan.", {
          reason: "strict_mode_unknown_url",
        });
      }
      const permCheck = await policy.hasPermissions(["scripting"], url ? [policy.classifyUrl(url).origin + "/*"] : []);
      if (!permCheck.ok || !hasChromeScriptingApi()) {
        throw new KernelError(ERR.PERMISSION_MISSING, "Skript ishga tushirish uchun ruxsat kerak.", permCheck);
      }
      const res = await chrome.scripting.executeScript({ target: { tabId }, files: safeFiles });
      upsertTab(tabId, { hasContentScript: true }, "chrome");
      return { tabId, files: safeFiles, frames: Array.isArray(res) ? res.length : 0 };
    }

    async function pruneStale() {
      const perms = await policy.getPermissions();
      if (perms.capabilities.tabs && hasChromeTabsApi()) {
        await syncFromChromeTabs();
        return 0;
      }
      const cutoff = Date.now() - CONSTANTS.TAB_STALE_MS;
      let removed = 0;
      for (const [id, rec] of tabs.entries()) {
        if (rec.source === "passive" && rec.updatedAt < cutoff) {
          tabs.delete(id);
          removed++;
        }
      }
      if (removed) schedulePersist();
      return removed;
    }

    return {
      registerAdapter,
      listAdapters,
      classifySite,
      upsertTab,
      removeTab,
      registerContentTab,
      hookChromeTabListeners,
      refreshActiveMode,
      syncFromChromeTabs,
      listTabs,
      getTab,
      getCrossTabContext,
      sendToTab,
      broadcast,
      controlTab,
      executeAdapterFiles,
      pruneStale,
      async init() {
        await restoreFromSession();
        await refreshActiveMode();
      },
      async health() {
        const perms = await policy.getPermissions();
        return {
          ok: true,
          mode: perms.capabilities.tabs && chromeListenersHooked ? "active-browser-wide" : "passive-tab-registry",
          trackedTabs: tabs.size,
          activeTabId,
          adapters: adapters.size,
        };
      },
    };
  }

  const tabs = createTabSupervisor();
  kernel.registerService("tabs", tabs);
  BG.tabs = tabs;
  BG.createTabSupervisor = createTabSupervisor;
})();
