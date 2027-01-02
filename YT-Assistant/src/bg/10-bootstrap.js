// YT Assistant Backend Kernel — 10-bootstrap.js
// Wires all v2 RPC ops + v1 legacy routes, attaches MV3 listeners synchronously, and boots the kernel.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const {
    ERR,
    KernelError,
    friendlyError,
    getCurVersion,
    kernel,
    storage,
    policy,
    scheduler,
    tabs,
    ai,
    router,
    youtubeModule,
    updater,
    supervisor,
    cloudsync,
  } = BG;

  let bootstrapped = false;

  function registerAllRoutes() {
    // =========================================================================
    // 1. v2 STRUCTURED RPC OPS (Browser-Wide Supervisor & Future Upgrades)
    // =========================================================================

    // Core & Diagnostics
    router.registerOp("core.health", {
      capability: "core:read",
      description: "Backend kernel and service health report",
      handler: () => kernel.getHealth(),
    });
    router.registerOp("core.diagnostics", {
      capability: "core:write",
      description: "Full secret-scrubbed diagnostics snapshot",
      handler: () => updater.buildDiagnostics(),
    });
    router.registerOp("core.logs", {
      capability: "core:write",
      description: "Read recent secret-scrubbed kernel logs",
      handler: (p) => ({ entries: kernel.logger.getEntries(p || {}), stats: kernel.logger.stats() }),
    });
    router.registerOp("core.routes", {
      capability: "core:read",
      description: "List registered v2 ops and v1 legacy routes",
      handler: () => router.listRoutes(),
    });
    router.registerOp("core.capabilities", {
      capability: "core:read",
      description: "Inspect granted browser permissions and supervisor capabilities",
      handler: () => policy.getPermissions(),
    });

    // Security & Policy Engine
    router.registerOp("policy.get", {
      capability: "core:read",
      description: "Get active domain policy and mode",
      handler: () => policy.getPolicy(),
    });
    router.registerOp("policy.checkUrl", {
      capability: "core:read",
      description: "Evaluate whether a capability is permitted on a target URL",
      handler: (p) => policy.evaluateUrl(p.url || "", p.capability || "site:read"),
    });
    router.registerOp("policy.setGlobalMode", {
      capability: "core:write",
      description: "Set global policy mode (standard | strict | permissive)",
      handler: (p) => policy.setGlobalMode(p.mode),
    });
    router.registerOp("policy.setProtectSensitive", {
      capability: "core:write",
      description: "Toggle default protection on auth/banking/vault origins",
      handler: (p) => policy.setProtectSensitiveSites(p.enabled),
    });
    router.registerOp("policy.setRule", {
      capability: "core:write",
      description: "Set or delete a per-host domain rule (allow | readonly | deny | null)",
      handler: (p) => policy.setDomainRule(p.host, p.access, p.note),
    });

    // Storage & Backup
    router.registerOp("storage.stats", {
      capability: "core:read",
      description: "Inspect local/session storage footprint by bucket",
      handler: () => storage.getStats(),
    });
    router.registerOp("storage.clearCache", {
      capability: "core:write",
      description: "Clear content AI/subtitle/LRCLIB/SponsorBlock caches",
      handler: () => storage.clearContentCache(),
    });
    router.registerOp("storage.export", {
      capability: "core:write",
      description: "Export non-secret settings as JSON",
      handler: () => storage.exportConfig(),
    });
    router.registerOp("storage.import", {
      capability: "core:write",
      description: "Import validated non-secret settings & backup JSON",
      handler: (p) => storage.importConfig(p && p.data !== undefined ? p.data : p, { mode: p && p.mode }),
    });

    // Browser-Wide Tab & Site Supervisor
    router.registerOp("tabs.register", {
      capability: "site:read",
      description: "Register or heartbeat a content-script tab snapshot",
      handler: (p, ctx) => {
        const rec = tabs.registerContentTab(ctx.sender, p);
        return rec ? tabs.getTab(rec.tabId) : null;
      },
    });
    router.registerOp("tabs.updateState", {
      capability: "site:read",
      description: "Update active tab context metadata",
      handler: (p, ctx) => {
        const rec = tabs.registerContentTab(ctx.sender, p);
        return rec ? tabs.getTab(rec.tabId) : null;
      },
    });
    router.registerOp("tabs.list", {
      capability: "tab:observe",
      description: "List tracked tabs across the browser",
      handler: (p) => tabs.listTabs(p || {}),
    });
    router.registerOp("tabs.adapters", {
      capability: "core:read",
      description: "List registered site adapters",
      handler: () => ({ adapters: tabs.listAdapters() }),
    });
    router.registerOp("tabs.context", {
      capability: "tab:observe",
      description: "Get aggregated cross-tab context snapshot",
      handler: (p) => ({ tabs: tabs.getCrossTabContext(p || {}) }),
    });
    router.registerOp("tabs.broadcast", {
      capability: "tab:control",
      description: "Broadcast a message to matching tabs (policy-filtered)",
      handler: (p, ctx) =>
        tabs.broadcast(p.message, {
          siteType: p.siteType,
          excludeTabId: p.excludeSelf ? ctx.senderInfo.tabId : p.excludeTabId ?? null,
          onlyWithContentScript: !!p.onlyWithContentScript,
        }),
    });
    router.registerOp("tabs.control", {
      capability: "tab:control",
      description: "Policy-guarded browser tab control (focus/mute/pin/reload/close/open)",
      handler: (p) => tabs.controlTab(p.action, p),
    });
    router.registerOp("tabs.executeAdapter", {
      capability: "page:script",
      description: "Inject an extension adapter script into a policy-allowed tab",
      handler: (p) => tabs.executeAdapterFiles(p.tabId, p.files),
    });

    // Multi-Provider AI Gateway
    router.registerOp("ai.ask", {
      capability: "ai:invoke",
      rateLimit: { capacity: 25, refillPerSec: 0.6 },
      description: "Invoke configured AI provider with fallback chain",
      handler: (p, ctx) => ai.ask(p, ctx.senderInfo.tabId),
    });
    router.registerOp("ai.providers", {
      capability: "core:read",
      description: "List registered AI providers and capabilities",
      handler: () => ({ providers: ai.listProviders() }),
    });
    router.registerOp("ai.keyStatus", {
      capability: "core:read",
      description: "Check whether Gemini or Alt AI provider is configured",
      handler: async () => {
        const s = await ai.getConnState();
        return { ok: !!(s.conn || s.alt), mode: s.conn ? "key" : s.alt ? "alt" : null };
      },
    });
    router.registerOp("ai.validateKey", {
      capability: "ai:invoke",
      rateLimit: { capacity: 10, refillPerSec: 0.2 },
      description: "Validate and persist a Gemini API key",
      handler: (p) => ai.validateKey(p.key),
    });
    router.registerOp("ai.listModels", {
      capability: "ai:invoke",
      rateLimit: { capacity: 10, refillPerSec: 0.2 },
      description: "List available Gemini chat models for the configured API key",
      handler: () => ai.listModels(),
    });
    router.registerOp("ai.listAltModels", {
      capability: "core:write",
      rateLimit: { capacity: 10, refillPerSec: 0.2 },
      description: "List available models from an OpenAI-compatible or local Ollama endpoint",
      handler: (p) => ai.listAltModels(p || {}),
    });
    router.registerOp("ai.quickModels", {
      capability: "core:read",
      description: "Get quick-switcher models, blocked models, and daily usage stats",
      handler: () => ai.getQuickModelInfo(),
    });
    router.registerOp("ai.setQuickModel", {
      capability: "ai:invoke",
      description: "Switch preferred quick model",
      handler: async (p) => {
        await storage.set({ quickModel: String(p.value || "") }, "local");
        return ai.getQuickModelInfo();
      },
    });
    router.registerOp("ai.resetCooldowns", {
      capability: "ai:invoke",
      description: "Clear temporary model quota cooldowns",
      handler: () => ai.resetCooldowns(),
    });

    // YouTube Domain Module
    router.registerOp("yt.sponsorblock", {
      capability: "site:read",
      rateLimit: { capacity: 40, refillPerSec: 2 },
      description: "Fetch SponsorBlock segments for a YouTube video",
      handler: (p) => youtubeModule.fetchSponsorBlock(p.vid, p.categories),
    });
    router.registerOp("yt.lrclib", {
      capability: "site:read",
      rateLimit: { capacity: 30, refillPerSec: 1 },
      description: "Search synced lyrics via LRCLIB",
      handler: (p) => youtubeModule.fetchLrclibLyrics(p),
    });

    // Updater
    router.registerOp("updater.check", {
      capability: "system:update",
      rateLimit: { capacity: 10, refillPerSec: 0.2 },
      description: "Check GitHub for latest YT Assistant release",
      handler: (p) => updater.checkUpdate(!!(p && p.force)),
    });

    // Browser-Wide Supervisor (Side Panel, Context Menus, Cross-Site Extraction, Duplicate Cleaner, Universal Video Speed)
    if (supervisor) {
      router.registerOp("supervisor.extractPage", {
        capability: "core:write",
        description: "Extract readable DOM snapshot from the active or specified tab",
        handler: (p) => supervisor.extractPage(p || {}),
      });
      router.registerOp("supervisor.extractMultiTab", {
        capability: "core:write",
        description: "Extract readable snapshots from 2-6 tabs in parallel for multi-tab AI comparison",
        handler: (p) => supervisor.extractMultiTab(p || {}),
      });
      router.registerOp("supervisor.findDuplicates", {
        capability: "tab:observe",
        description: "Find duplicate open tabs by normalized URL",
        handler: () => supervisor.findDuplicates(),
      });
      router.registerOp("supervisor.closeDuplicates", {
        capability: "tab:control",
        description: "Close duplicate tabs while keeping active/pinned instances",
        handler: () => supervisor.closeDuplicates(),
      });
      router.registerOp("supervisor.toggleUniversalSpeed", {
        capability: "core:write",
        description: "Inject or toggle the universal HTML5 video speed controller on any non-YouTube tab",
        handler: (p) => supervisor.toggleUniversalSpeed(p || {}),
      });
      router.registerOp("supervisor.toggleSelectionAi", {
        capability: "core:write",
        description: "Inject or toggle the cross-site floating Selection AI capsule on the active tab",
        handler: (p) => supervisor.toggleSelectionAi(p || {}),
      });
      router.registerOp("supervisor.selectionAction", {
        capability: "site:read",
        description: "Receive a 1-click Selection AI capsule action from any page and route to Side Panel",
        handler: (p, ctx) => supervisor.handleSelectionAction(p || {}, ctx.sender),
      });
      router.registerOp("supervisor.consumePendingAction", {
        capability: "core:write",
        description: "Read and clear any pending Context Menu action for the Side Panel",
        handler: () => supervisor.consumePendingAction(),
      });
      router.registerOp("supervisor.openOptions", {
        capability: "core:write",
        description: "Open the full Options & Policy configuration page",
        handler: () => {
          try {
            chrome && chrome.runtime && chrome.runtime.openOptionsPage && chrome.runtime.openOptionsPage();
          } catch (_) {}
          return { ok: true };
        },
      });
    }

    // Cloud Sync (Private GitHub Gist Backup v2 + chrome.storage.sync lightweight prefs)
    if (cloudsync) {
      router.registerOp("cloud.status", {
        capability: "core:read",
        description: "Check private GitHub Gist & chrome.storage.sync configuration status (never returns token)",
        handler: () => cloudsync.getStatus(),
      });
      router.registerOp("cloud.configure", {
        capability: "core:write",
        description: "Configure GitHub Gist token, gistId, or auto-sync preference",
        handler: (p) => cloudsync.configure(p || {}),
      });
      router.registerOp("cloud.push", {
        capability: "core:write",
        rateLimit: { capacity: 12, refillPerSec: 0.2 },
        description: "Push secret-free Backup v2 payload to user's private GitHub Gist",
        handler: () => cloudsync.pushToGist(),
      });
      router.registerOp("cloud.pull", {
        capability: "core:write",
        rateLimit: { capacity: 12, refillPerSec: 0.2 },
        description: "Pull and merge Backup v2 payload from user's GitHub Gist",
        handler: (p) => cloudsync.pullFromGist(p || {}),
      });
      router.registerOp("cloud.syncPrefs", {
        capability: "core:write",
        description: "Push or pull lightweight preferences via chrome.storage.sync",
        handler: (p) => cloudsync.syncChromePrefs(p && p.direction === "pull" ? "pull" : "push"),
      });
    }

    // =========================================================================
    // 2. LEGACY v1 COMPATIBILITY ROUTES (100% identical contract for content.js & options.js)
    // =========================================================================
    router.registerLegacy("ask", {
      capability: "ai:invoke",
      rateLimit: { capacity: 25, refillPerSec: 0.6 },
      handler: (msg, ctx) => ai.ask(msg, ctx.senderInfo.tabId),
    });
    router.registerLegacy("key-status", {
      capability: "core:read",
      handler: async () => {
        try {
          const s = await ai.getConnState();
          return { ok: !!(s.conn || s.alt), mode: s.conn ? "key" : s.alt ? "alt" : null };
        } catch (_) {
          return { ok: false, mode: null };
        }
      },
    });
    router.registerLegacy("validate-key", {
      capability: "ai:invoke",
      rateLimit: { capacity: 10, refillPerSec: 0.2 },
      handler: async (msg) => {
        try {
          return await ai.validateKey(msg.key);
        } catch (_) {
          return { ok: false, kind: "network" };
        }
      },
    });
    router.registerLegacy("list-models", {
      capability: "ai:invoke",
      rateLimit: { capacity: 10, refillPerSec: 0.2 },
      handler: (msg) => ai.listModels(msg),
    });
    router.registerLegacy("check-update", {
      capability: "system:update",
      rateLimit: { capacity: 10, refillPerSec: 0.2 },
      handler: async (msg) => {
        try {
          return await updater.checkUpdate(!!msg.force);
        } catch (e) {
          return { ok: false, current: getCurVersion(), error: friendlyError(e) };
        }
      },
    });
    router.registerLegacy("model-quick-list", {
      capability: "core:read",
      handler: () => ai.getQuickModelInfo(),
    });
    router.registerLegacy("set-quick-model", {
      capability: "ai:invoke",
      handler: async (msg) => {
        await storage.set({ quickModel: String(msg.value || "") }, "local");
        return ai.getQuickModelInfo();
      },
    });
    router.registerLegacy("sponsorblock", {
      capability: "site:read",
      rateLimit: { capacity: 40, refillPerSec: 2 },
      handler: async (msg) => {
        try {
          return await youtubeModule.fetchSponsorBlock(msg.vid, msg.categories);
        } catch (_) {
          return { segments: [] };
        }
      },
    });
    router.registerLegacy("lrclib", {
      capability: "site:read",
      rateLimit: { capacity: 30, refillPerSec: 1 },
      handler: async (msg) => {
        try {
          return await youtubeModule.fetchLrclibLyrics(msg);
        } catch (e) {
          return { ok: false, error: friendlyError(e) };
        }
      },
    });
    router.registerLegacy("open-options", {
      capability: "core:read",
      handler: () => {
        try {
          chrome && chrome.runtime && chrome.runtime.openOptionsPage && chrome.runtime.openOptionsPage();
        } catch (_) {}
        return { ok: true };
      },
    });
  }

  function attachChromeListeners() {
    if (typeof chrome === "undefined" || !chrome) return;

    // 1. Toolbar action opens Side Panel when supported (with popup/tab Side Panel fallback for Yandex & forks)
    const hookActionFallback = () => {
      if (chrome.action && chrome.action.onClicked && typeof chrome.action.onClicked.addListener === "function") {
        chrome.action.onClicked.addListener((tab) => {
          const tabId = tab && typeof tab.id === "number" ? tab.id : null;
          if (supervisor && typeof supervisor.openSidePanelOrFallback === "function") {
            supervisor.openSidePanelOrFallback(tabId, { allowPopupFallback: true }).catch(() => {});
          } else {
            try { chrome.runtime.openOptionsPage(); } catch (_) {}
          }
        });
      }
    };
    if (supervisor && typeof supervisor.configureSidePanelBehavior === "function") {
      const okSync = supervisor.configureSidePanelBehavior(() => hookActionFallback());
      if (!okSync) hookActionFallback();
    } else {
      hookActionFallback();
    }

    // 2. Runtime message & port handlers (MUST be registered synchronously in MV3 SW!)
    if (chrome.runtime && chrome.runtime.onMessage && typeof chrome.runtime.onMessage.addListener === "function") {
      chrome.runtime.onMessage.addListener((msg, sender, sendResponse) =>
        router.handleRuntimeMessage(msg, sender, sendResponse)
      );
    }
    if (chrome.runtime && chrome.runtime.onConnect && typeof chrome.runtime.onConnect.addListener === "function") {
      chrome.runtime.onConnect.addListener((port) => router.handleRuntimeConnect(port));
    }

    // 3. Synchronously hook MV3 alarms, tabs, commands & contextMenus listeners if APIs are present
    scheduler.hookAlarmListener();
    tabs.hookChromeTabListeners();
    if (supervisor) supervisor.hookContextMenuListener();

    if (chrome.commands && chrome.commands.onCommand && typeof chrome.commands.onCommand.addListener === "function") {
      chrome.commands.onCommand.addListener((command, tab) => {
        const tabId = tab && typeof tab.id === "number" ? tab.id : null;
        if (command === "open-sidepanel") {
          const openFor = (id) => {
            if (supervisor && typeof supervisor.openSidePanelOrFallback === "function") {
              supervisor.openSidePanelOrFallback(id, { allowPopupFallback: true }).catch(() => {});
            } else if (chrome.sidePanel && typeof chrome.sidePanel.open === "function" && id != null) {
              chrome.sidePanel.open({ tabId: id }).catch(() => {});
            }
          };
          if (tabId != null) openFor(tabId);
          else if (chrome.tabs && typeof chrome.tabs.query === "function") {
            chrome.tabs.query({ active: true, currentWindow: true }).then((arr) => openFor(arr && arr[0] ? arr[0].id : null)).catch(() => openFor(null));
          } else {
            openFor(null);
          }
          return;
        }
        if (command === "toggle-universal-speed" && supervisor) {
          kernel.boot().then(() => supervisor.toggleUniversalSpeed({ tabId })).catch(() => {});
          return;
        }
        if (command === "toggle-selection-ai" && supervisor) {
          kernel.boot().then(() => supervisor.toggleSelectionAi({ tabId })).catch(() => {});
        }
      });
    }

    // 4. Dynamically react when user grants/revokes optional browser-wide permissions
    if (chrome.permissions) {
      if (chrome.permissions.onAdded && typeof chrome.permissions.onAdded.addListener === "function") {
        chrome.permissions.onAdded.addListener((perms) => {
          kernel.logger.info("policy", "Optional permissions granted", perms);
          tabs.refreshActiveMode().catch(() => {});
          kernel.bus.emit("policy.permissionsChanged", { added: perms });
        });
      }
      if (chrome.permissions.onRemoved && typeof chrome.permissions.onRemoved.addListener === "function") {
        chrome.permissions.onRemoved.addListener((perms) => {
          kernel.logger.info("policy", "Optional permissions removed", perms);
          kernel.bus.emit("policy.permissionsChanged", { removed: perms });
        });
      }
    }

    // 5. Keep in-memory policy & localized context menus synchronized across storage edits
    if (chrome.storage && chrome.storage.onChanged && typeof chrome.storage.onChanged.addListener === "function") {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes && changes.corePolicy) {
          policy.loadPolicy().catch(() => {});
        }
        if (area === "local" && changes && changes.uiLang && supervisor && typeof supervisor.setupContextMenus === "function") {
          supervisor.setupContextMenus(true);
        }
      });
    }

    // 6. Lifecycle hooks (install / update)
    if (chrome.runtime && chrome.runtime.onInstalled && typeof chrome.runtime.onInstalled.addListener === "function") {
      chrome.runtime.onInstalled.addListener((details) => {
        kernel.logger.info("kernel", "Extension installed/updated", details);
        if (supervisor && typeof supervisor.setupContextMenus === "function") {
          supervisor.setupContextMenus(true);
        }
        // Auto-recover ALL non-secret user settings, visual styles, audio profiles & hotkeys from chrome.storage.sync if local storage was wiped
        if (chrome.storage && chrome.storage.sync && typeof chrome.storage.sync.get === "function") {
          Promise.all([
            storage.get(null, "local"),
            chrome.storage.sync.get(["ytaPrefsV1", "ytaHotkeysV1"]).catch(() => ({})),
          ]).then(([loc, syn]) => {
            const cur = loc && typeof loc === "object" ? loc : {};
            const merged = {};
            const prefs = syn && syn.ytaPrefsV1 && typeof syn.ytaPrefsV1 === "object" ? syn.ytaPrefsV1 : null;
            const hk = syn && syn.ytaHotkeysV1 && typeof syn.ytaHotkeysV1 === "object" ? syn.ytaHotkeysV1 : null;
            const applyMissing = (src) => {
              if (!src) return;
              for (const k of Object.keys(src)) {
                if (k === "updatedAt" || k.startsWith("_")) continue;
                if (k === "apiKey" || k === "altKey" || k === "altProviders" || k === "cloudSyncToken") continue;
                if (cur[k] === undefined && src[k] !== undefined) merged[k] = src[k];
              }
            };
            applyMissing(prefs);
            applyMissing(hk);
            if (Object.keys(merged).length) storage.set(merged, "local").catch(() => {});
          }).catch(() => {});
        }
        kernel.boot().catch(() => {});
      });
    }
  }

  function bootstrap() {
    if (bootstrapped) return kernel.boot();
    bootstrapped = true;
    registerAllRoutes();
    attachChromeListeners();
    return kernel.boot();
  }

  BG.bootstrap = bootstrap;
  BG.registerAllRoutes = registerAllRoutes;
})();
