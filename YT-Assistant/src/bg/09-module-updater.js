// YT Assistant Backend Kernel — 09-module-updater.js
// Self-Updater (GitHub version.json + releases fallback) & Scrubbed Kernel Diagnostics Module.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, getCurVersion, scrubSecrets, kernel, storage, policy, tabs, ai, router, http } = BG;

  function compareVersions(a, b) {
    const pa = String(a || "0")
      .replace(/^v/i, "")
      .split(".")
      .map((n) => parseInt(n, 10) || 0);
    const pb = String(b || "0")
      .replace(/^v/i, "")
      .split(".")
      .map((n) => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length, 3);
    for (let i = 0; i < len; i++) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da > db) return 1;
      if (da < db) return -1;
    }
    return 0;
  }

  async function checkUpdate(force = false) {
    const current = getCurVersion();
    const cached = await storage.get(["updateInfo", "updateCheckedAt"], "local");
    if (
      !force &&
      cached.updateInfo &&
      cached.updateInfo.ok &&
      cached.updateInfo.current === current &&
      Date.now() - (cached.updateCheckedAt || 0) < CONSTANTS.UPDATE_CHECK_TTL
    ) {
      return cached.updateInfo;
    }

    return http.dedupe("updater:check", async () => {
      let saw404 = false;
      let remote = null;
      const bust = `?_t=${Date.now()}`;
      try {
        const h = await http.request(
          CONSTANTS.UPDATE_RAW + "version.json" + bust,
          { cache: "no-store" },
          { timeoutMs: 12000, circuitBreaker: false }
        );
        try {
          if (h.res.ok) {
            const d = await h.res.json();
            if (d && d.version) {
              remote = {
                version: String(d.version).replace(/^v/i, ""),
                notes: String(d.notes || "").trim(),
                userscriptUrl: String(d.userscriptUrl || CONSTANTS.UPDATE_USERSCRIPT_URL),
                zipUrl: String(d.zipUrl || CONSTANTS.UPDATE_ZIP_URL),
                pageUrl: String(d.releaseUrl || CONSTANTS.UPDATE_PAGE_URL),
              };
            }
          } else if (h.res.status === 404) {
            saw404 = true;
          }
        } finally {
          h.cleanup();
        }
      } catch (_) {}

      if (!remote) {
        try {
          const h = await http.request(
            `https://api.github.com/repos/${CONSTANTS.UPDATE_REPO}/releases/latest`,
            { cache: "no-store", headers: { Accept: "application/vnd.github+json" } },
            { timeoutMs: 12000, circuitBreaker: false }
          );
          try {
            if (h.res.ok) {
              const d = await h.res.json();
              if (d && d.tag_name) {
                const assets = Array.isArray(d.assets) ? d.assets : [];
                const usAsset = assets.find((a) => /\.user\.js$/i.test(a.name || ""));
                const zipAsset = assets.find((a) => /\.zip$/i.test(a.name || ""));
                remote = {
                  version: String(d.tag_name).replace(/^v/i, ""),
                  notes: String(d.body || "").trim(),
                  userscriptUrl: (usAsset && usAsset.browser_download_url) || CONSTANTS.UPDATE_USERSCRIPT_URL,
                  zipUrl: (zipAsset && zipAsset.browser_download_url) || CONSTANTS.UPDATE_ZIP_URL,
                  pageUrl: String(d.html_url || CONSTANTS.UPDATE_PAGE_URL),
                };
              }
            } else if (h.res.status === 404) {
              saw404 = true;
            }
          } finally {
            h.cleanup();
          }
        } catch (_) {}
      }

      if (!remote) {
        return { ok: false, current, error: saw404 ? "repo_private" : "network", pageUrl: CONSTANTS.UPDATE_PAGE_URL };
      }
      const info = {
        ok: true,
        current,
        latest: remote.version,
        hasUpdate: compareVersions(remote.version, current) > 0,
        notes: remote.notes,
        userscriptUrl: remote.userscriptUrl,
        zipUrl: remote.zipUrl,
        pageUrl: remote.pageUrl,
        checkedAt: Date.now(),
      };
      await storage.set({ updateInfo: info, updateCheckedAt: info.checkedAt }, "local");
      return info;
    });
  }

  async function buildDiagnostics() {
    const [health, perms, stStats, tabList] = await Promise.all([
      kernel.getHealth(),
      policy.getPermissions(),
      storage.getStats(),
      tabs.listTabs({ includeRestricted: false }),
    ]);
    return scrubSecrets({
      generatedAt: new Date().toISOString(),
      health,
      permissions: perms,
      policy: policy.getPolicy(),
      storage: stStats,
      providers: ai.listProviders(),
      adapters: tabs.listAdapters(),
      routes: router.listRoutes(),
      tabsSummary: { total: tabList.length, bySite: tabList.reduce((m, t) => ((m[t.siteType] = (m[t.siteType] || 0) + 1), m), {}) },
      recentLogs: kernel.logger.getEntries({ limit: 50 }),
    });
  }

  const updater = {
    compareVersions,
    checkUpdate,
    buildDiagnostics,
    async health() {
      const cached = await storage.get(["updateInfo", "updateCheckedAt"], "local");
      return {
        ok: true,
        current: getCurVersion(),
        lastCheckedAt: cached.updateCheckedAt || 0,
        hasUpdate: !!(cached.updateInfo && cached.updateInfo.hasUpdate),
      };
    },
  };

  kernel.registerService("updater", updater);
  BG.updater = updater;
})();
