// YT Assistant Backend Kernel — 11-module-supervisor.js
// Browser-Wide Supervisor Module: Context Menus, Side Panel bridge, Cross-Site Page Reader,
// Multi-Tab Extraction, Duplicate Tab Cleaner, and Universal HTML5 Video Speed HUD injector.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { ERR, KernelError, kernel, storage, policy, tabs } = BG;

  const PENDING_ACTION_KEY = "_bgPendingSupervisorAction";
  const MENU_IDS = Object.freeze({
    ROOT: "yta_root",
    EXPLAIN: "yta_explain",
    TRANSLATE: "yta_translate",
    SUMMARIZE: "yta_summarize",
    FACTCHECK: "yta_factcheck",
    OPEN_PANEL: "yta_open_panel",
    TOGGLE_SPEED: "yta_toggle_speed",
  });

  // Injected into target webpage via chrome.scripting.executeScript (must be 100% self-contained!)
  function domExtractReadablePage(maxChars) {
    const cap = Math.max(2000, Math.min(80000, Number(maxChars) || 24000));
    const sel = (() => {
      try {
        return String(window.getSelection ? window.getSelection().toString() : "").trim().slice(0, 8000);
      } catch (_) {
        return "";
      }
    })();
    const metaDesc =
      (document.querySelector('meta[name="description"], meta[property="og:description"]') || {}).content || "";
    const headings = [...document.querySelectorAll("h1, h2, h3")]
      .map((h) => (h.innerText || h.textContent || "").replace(/\s+/g, " ").trim())
      .filter((t) => t.length >= 2 && t.length <= 160)
      .slice(0, 24);

    // Prefer semantic article/main container when substantial
    const candidates = [
      document.querySelector("article"),
      document.querySelector("main"),
      document.querySelector('[role="main"]'),
      document.body,
    ].filter(Boolean);

    let bestText = "";
    for (const root of candidates) {
      const clone = root.cloneNode(true);
      clone
        .querySelectorAll("script, style, noscript, svg, template, iframe, nav, footer, aside, [hidden], [aria-hidden='true']")
        .forEach((n) => n.remove());
      const raw = (clone.innerText || clone.textContent || "")
        .replace(/\r/g, "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      if (raw.length >= 350 || root === document.body) {
        bestText = raw;
        break;
      }
    }

    const videos = [...document.querySelectorAll("video")];
    const isYouTube = /(^|\.)youtube\.com$/i.test(location.hostname);
    return {
      url: location.href,
      host: location.hostname,
      title: document.title || location.hostname,
      lang: document.documentElement.lang || "",
      description: String(metaDesc).trim().slice(0, 600),
      selection: sel,
      headings,
      text: bestText.slice(0, cap),
      textTruncated: bestText.length > cap,
      totalChars: bestText.length,
      videoCount: videos.length,
      isYouTube,
    };
  }

  function hasContextMenusApi() {
    try {
      return !!(
        typeof chrome !== "undefined" &&
        chrome.contextMenus &&
        typeof chrome.contextMenus.create === "function" &&
        chrome.contextMenus.onClicked
      );
    } catch (_) {
      return false;
    }
  }

  function hasSidePanelApi() {
    try {
      return !!(typeof chrome !== "undefined" && chrome.sidePanel && typeof chrome.sidePanel.open === "function");
    } catch (_) {
      return false;
    }
  }

  function hasScriptingApi() {
    try {
      return !!(typeof chrome !== "undefined" && chrome.scripting && typeof chrome.scripting.executeScript === "function");
    } catch (_) {
      return false;
    }
  }

  function normalizeUrlForDup(rawUrl) {
    try {
      const u = new URL(String(rawUrl || ""));
      u.hash = "";
      return u.href.replace(/\/$/, "");
    } catch (_) {
      return String(rawUrl || "").trim();
    }
  }

  function createSupervisorModule() {
    let menuListenerHooked = false;
    let menusBuilt = false;

    async function setPendingAction(act) {
      const payload = { ...act, id: BG.uid("act"), createdAt: Date.now() };
      await storage.set({ [PENDING_ACTION_KEY]: payload }, "session");
      kernel.bus.emit("supervisor.action", payload);
      return payload;
    }

    async function consumePendingAction() {
      const cur = await storage.getOne(PENDING_ACTION_KEY, null, "session");
      if (cur) await storage.remove(PENDING_ACTION_KEY, "session");
      // Drop stale actions older than 2 minutes
      if (cur && Date.now() - (cur.createdAt || 0) > 120000) return null;
      return cur;
    }

    async function resolveTargetTab(tabId) {
      if (typeof tabId === "number" && tabId >= 0) {
        if (chrome && chrome.tabs && typeof chrome.tabs.get === "function") {
          try {
            const t = await chrome.tabs.get(tabId);
            if (t) return t;
          } catch (_) {}
        }
        const rec = tabs.getTab(tabId);
        if (rec) return { id: rec.tabId, url: rec.url, title: rec.title };
        return { id: tabId, url: "", title: "" };
      }
      if (chrome && chrome.tabs && typeof chrome.tabs.query === "function") {
        try {
          const active = await chrome.tabs.query({ active: true, currentWindow: true });
          if (active && active[0]) return active[0];
        } catch (_) {}
      }
      const list = await tabs.listTabs({ activeOnly: true });
      if (list && list[0]) return { id: list[0].tabId, url: list[0].url, title: list[0].title };
      return null;
    }

    async function extractPage({ tabId = null, maxChars = 24000 } = {}) {
      const target = await resolveTargetTab(tabId);
      if (!target || typeof target.id !== "number") {
        throw new KernelError(ERR.NOT_FOUND, "Faol tab topilmadi.");
      }
      const url = target.url || "";
      if (url) {
        const verdict = policy.evaluateUrl(url, "site:read");
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Bu sahifani o'qish taqiqlangan (${verdict.reason}).`, {
            reason: verdict.reason,
            host: verdict.info.host,
          });
        }
        if (verdict.info.category === "restricted") {
          throw new KernelError(ERR.POLICY_DENIED, "Brauzerning ichki sahifasini (chrome://) o'qib bo'lmaydi.", {
            reason: "restricted_origin",
          });
        }
      }
      if (!hasScriptingApi()) {
        throw new KernelError(ERR.PERMISSION_MISSING, "Sahifani o'qish uchun 'scripting' API mavjud emas.", {
          missingPermissions: ["scripting"],
        });
      }
      try {
        const res = await chrome.scripting.executeScript({
          target: { tabId: target.id },
          func: domExtractReadablePage,
          args: [maxChars],
        });
        const snap = res && res[0] && res[0].result;
        if (!snap) throw new KernelError(ERR.INTERNAL, "Sahifa matnini o'qib bo'lmadi.");
        tabs.upsertTab(
          target.id,
          {
            url: snap.url,
            title: snap.title,
            context: { extractedAt: Date.now(), videoCount: snap.videoCount, chars: snap.totalChars },
          },
          "chrome"
        );
        return { tabId: target.id, ...snap };
      } catch (e) {
        const msg = String((e && e.message) || e);
        if (/Cannot access|permission|host|extensions gallery/i.test(msg)) {
          const info = policy.classifyUrl(url);
          throw new KernelError(
            ERR.PERMISSION_MISSING,
            "Bu saytni o'qish uchun brauzer ruxsati kerak (Yon paneldagi 'Ruxsat berish' tugmasini bosing).",
            {
              missingOrigins: info.origin ? [info.origin + "/*"] : ["https://*/*"],
              raw: msg,
            }
          );
        }
        throw e instanceof KernelError ? e : new KernelError(ERR.INTERNAL, msg);
      }
    }

    async function extractMultiTab({ tabIds = [], maxCharsPerTab = 8500 } = {}) {
      if (!Array.isArray(tabIds) || !tabIds.length) {
        throw new KernelError(ERR.VALIDATION, "Kamida 1 ta tab tanlang.");
      }
      const uniqueIds = [...new Set(tabIds.map(Number).filter((n) => Number.isFinite(n) && n >= 0))].slice(0, 6);
      const settled = await Promise.all(
        uniqueIds.map(async (id) => {
          try {
            const page = await extractPage({ tabId: id, maxChars: maxCharsPerTab });
            return { ok: true, tabId: id, page };
          } catch (e) {
            return {
              ok: false,
              tabId: id,
              error: e instanceof KernelError ? e.toJSON() : { code: ERR.INTERNAL, message: String(e && e.message ? e.message : e) },
            };
          }
        })
      );
      return {
        requested: uniqueIds.length,
        succeeded: settled.filter((x) => x.ok).length,
        items: settled,
      };
    }

    async function findDuplicates() {
      const list = await tabs.listTabs({ includeRestricted: false, refresh: true });
      const byUrl = new Map();
      for (const t of list) {
        if (!t.url) continue;
        const norm = normalizeUrlForDup(t.url);
        if (!byUrl.has(norm)) byUrl.set(norm, []);
        byUrl.get(norm).push(t);
      }
      const groups = [];
      let extraCount = 0;
      for (const [normUrl, arr] of byUrl.entries()) {
        if (arr.length < 2) continue;
        // Keep active or pinned tab first, otherwise lowest tabId
        arr.sort((a, b) => Number(b.active) - Number(a.active) || Number(b.pinned) - Number(a.pinned) || a.tabId - b.tabId);
        const keep = arr[0];
        const dupes = arr.slice(1);
        extraCount += dupes.length;
        groups.push({ url: normUrl, title: keep.title, keepTabId: keep.tabId, duplicateTabIds: dupes.map((d) => d.tabId) });
      }
      return { duplicateGroups: groups.length, extraCount, groups };
    }

    async function closeDuplicates() {
      const check = await policy.hasPermissions(["tabs"]);
      if (!check.ok || !chrome || !chrome.tabs || typeof chrome.tabs.remove !== "function") {
        throw new KernelError(ERR.PERMISSION_MISSING, "Dublikat tablar tozalash uchun 'tabs' ruxsati kerak.", {
          missingPermissions: ["tabs"],
        });
      }
      const found = await findDuplicates();
      const toClose = [];
      for (const g of found.groups) {
        for (const id of g.duplicateTabIds) toClose.push(id);
      }
      if (toClose.length) await chrome.tabs.remove(toClose);
      return { closed: toClose.length, closedTabIds: toClose };
    }

    async function toggleUniversalSpeed({ tabId = null } = {}) {
      const target = await resolveTargetTab(tabId);
      if (!target || typeof target.id !== "number") {
        throw new KernelError(ERR.NOT_FOUND, "Faol tab topilmadi.");
      }
      const url = target.url || "";
      const cls = tabs.classifySite(url);
      if (cls.siteType === "youtube") {
        return { ok: true, tabId: target.id, alreadyNative: true, siteType: "youtube" };
      }
      if (url) {
        const verdict = policy.evaluateUrl(url, "page:script");
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Bu sahifada video tezlik pultini ishga tushirish cheklangan (${verdict.reason}).`, {
            reason: verdict.reason,
          });
        }
      }
      if (!hasScriptingApi()) {
        throw new KernelError(ERR.PERMISSION_MISSING, "'scripting' ruxsati kerak.", { missingPermissions: ["scripting"] });
      }
      try {
        await chrome.scripting.executeScript({
          target: { tabId: target.id },
          files: ["src/adapters/universal-speed.js"],
        });
        return { ok: true, tabId: target.id, injected: true, siteType: cls.siteType };
      } catch (e) {
        const msg = String((e && e.message) || e);
        const info = policy.classifyUrl(url);
        throw new KernelError(ERR.PERMISSION_MISSING, "Video pultini ulash uchun ushbu saytga ruxsat kerak.", {
          missingOrigins: info.origin ? [info.origin + "/*"] : ["https://*/*"],
          raw: msg,
        });
      }
    }

    async function toggleSelectionAi({ tabId = null } = {}) {
      const target = await resolveTargetTab(tabId);
      if (!target || typeof target.id !== "number") {
        throw new KernelError(ERR.NOT_FOUND, "Faol tab topilmadi.");
      }
      const url = target.url || "";
      const cls = tabs.classifySite(url);
      if (url) {
        const verdict = policy.evaluateUrl(url, "page:script");
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Bu sahifada Selection AI kapsulasini ishga tushirish cheklangan (${verdict.reason}).`, {
            reason: verdict.reason,
          });
        }
      }
      if (!hasScriptingApi()) {
        throw new KernelError(ERR.PERMISSION_MISSING, "'scripting' ruxsati kerak.", { missingPermissions: ["scripting"] });
      }
      try {
        await chrome.scripting.executeScript({
          target: { tabId: target.id },
          files: ["src/adapters/selection-ai.js"],
        });
        return { ok: true, tabId: target.id, injected: true, siteType: cls.siteType };
      } catch (e) {
        const msg = String((e && e.message) || e);
        const info = policy.classifyUrl(url);
        throw new KernelError(ERR.PERMISSION_MISSING, "Selection AI kapsulasi uchun ushbu saytga ruxsat kerak.", {
          missingOrigins: info.origin ? [info.origin + "/*"] : ["https://*/*"],
          raw: msg,
        });
      }
    }

    async function handleSelectionAction(payload = {}, sender = null) {
      const tabId = (sender && sender.tab && typeof sender.tab.id === "number" ? sender.tab.id : null) ?? payload.tabId ?? null;
      const action = String(payload.action || "explain");
      const selectionText = String(payload.selectionText || "").trim().slice(0, 6000);
      if (!selectionText) {
        throw new KernelError(ERR.VALIDATION, "Belgilangan matn bo'sh.");
      }
      if (hasSidePanelApi() && tabId != null) {
        try {
          chrome.sidePanel.open({ tabId }).catch(() => {});
        } catch (_) {}
      }
      const saved = await setPendingAction({
        action,
        selectionText,
        pageUrl: payload.pageUrl || (sender && sender.tab && sender.tab.url) || "",
        pageTitle: payload.pageTitle || (sender && sender.tab && sender.tab.title) || "",
        tabId,
        source: "selection-capsule",
      });
      return { ok: true, actionId: saved.id };
    }

    // ---- Context Menus (Synchronous Click Hook + Idempotent Registration) ----
    function hookContextMenuListener() {
      if (menuListenerHooked || !hasContextMenusApi()) return;
      menuListenerHooked = true;
      chrome.contextMenus.onClicked.addListener((info, tab) => {
        if (!info || !info.menuItemId) return;
        const id = String(info.menuItemId);
        const tabId = tab && typeof tab.id === "number" ? tab.id : null;
        if (id === MENU_IDS.TOGGLE_SPEED) {
          kernel.boot().then(() => toggleUniversalSpeed({ tabId })).catch((e) => kernel.logger.warn("supervisor", "toggleUniversalSpeed failed", e));
          return;
        }
        const map = {
          [MENU_IDS.EXPLAIN]: "explain",
          [MENU_IDS.TRANSLATE]: "translate",
          [MENU_IDS.SUMMARIZE]: "summarize",
          [MENU_IDS.FACTCHECK]: "factcheck",
          [MENU_IDS.OPEN_PANEL]: "open",
        };
        const action = map[id];
        if (!action) return;
        // Open Chrome Side Panel synchronously inside user-gesture context!
        if (hasSidePanelApi() && tabId != null) {
          try {
            chrome.sidePanel.open({ tabId }).catch(() => {});
          } catch (_) {}
        }
        kernel
          .boot()
          .then(() =>
            setPendingAction({
              action,
              selectionText: String(info.selectionText || "").trim().slice(0, 6000),
              pageUrl: (tab && tab.url) || info.pageUrl || "",
              pageTitle: (tab && tab.title) || "",
              tabId,
            })
          )
          .catch(() => {});
      });
    }

    function setupContextMenus() {
      if (!hasContextMenusApi()) return false;
      hookContextMenuListener();
      try {
        chrome.contextMenus.removeAll(() => {
          void (chrome.runtime && chrome.runtime.lastError);
          const safeCreate = (opts) => {
            try {
              chrome.contextMenus.create(opts, () => void (chrome.runtime && chrome.runtime.lastError));
            } catch (_) {}
          };
          safeCreate({ id: MENU_IDS.ROOT, title: "YT Assistant AI", contexts: ["page", "selection", "video"] });
          safeCreate({ id: MENU_IDS.EXPLAIN, parentId: MENU_IDS.ROOT, title: "Tushuntir (Explain)", contexts: ["selection"] });
          safeCreate({ id: MENU_IDS.TRANSLATE, parentId: MENU_IDS.ROOT, title: "O'zbekchaga tarjima qil", contexts: ["selection"] });
          safeCreate({ id: MENU_IDS.SUMMARIZE, parentId: MENU_IDS.ROOT, title: "Sahifani xulosa qil", contexts: ["page", "selection"] });
          safeCreate({ id: MENU_IDS.FACTCHECK, parentId: MENU_IDS.ROOT, title: "Fakt-chek / Tahlil", contexts: ["page", "selection"] });
          safeCreate({ id: MENU_IDS.TOGGLE_SPEED, parentId: MENU_IDS.ROOT, title: "Video tezlik pultini yoqish", contexts: ["page", "video"] });
          safeCreate({ id: MENU_IDS.OPEN_PANEL, parentId: MENU_IDS.ROOT, title: "Brauzer Yon Panelini ochish", contexts: ["page", "selection", "video"] });
          menusBuilt = true;
        });
        return true;
      } catch (e) {
        kernel.logger.warn("supervisor", "Context menu setup failed", e);
        return false;
      }
    }

    function configureSidePanelBehavior() {
      if (!hasSidePanelApi() || typeof chrome.sidePanel.setPanelBehavior !== "function") return false;
      try {
        chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
        return true;
      } catch (_) {
        return false;
      }
    }

    return {
      MENU_IDS,
      domExtractReadablePage,
      hookContextMenuListener,
      setupContextMenus,
      configureSidePanelBehavior,
      setPendingAction,
      consumePendingAction,
      extractPage,
      extractMultiTab,
      findDuplicates,
      closeDuplicates,
      toggleUniversalSpeed,
      toggleSelectionAi,
      handleSelectionAction,
      async init() {
        configureSidePanelBehavior();
        setupContextMenus();
      },
      async health() {
        return {
          ok: true,
          sidePanel: hasSidePanelApi(),
          contextMenus: hasContextMenusApi() && menusBuilt,
          scripting: hasScriptingApi(),
        };
      },
    };
  }

  const supervisor = createSupervisorModule();
  kernel.registerService("supervisor", supervisor);
  BG.supervisor = supervisor;
  BG.createSupervisorModule = createSupervisorModule;
})();
