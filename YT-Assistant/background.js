// YT Assistant — Modular MV3 Background Service Worker Entry Point
// Loads the Browser-Wide Supervisor Backend Kernel in strict dependency order.
// Works natively in Chromium MV3 Service Worker (`importScripts`) AND Tampermonkey bundle (`build.py`).
(() => {
  "use strict";

  const BG_MODULES = [
    "src/bg/00-kernel.js",
    "src/bg/01-storage.js",
    "src/bg/02-policy.js",
    "src/bg/03-scheduler.js",
    "src/bg/04-tabs.js",
    "src/bg/05-http.js",
    "src/bg/06-providers.js",
    "src/bg/07-router.js",
    "src/bg/08-module-youtube.js",
    "src/bg/09-module-updater.js",
    "src/bg/11-module-supervisor.js",
    "src/bg/12-module-cloudsync.js",
    "src/bg/10-bootstrap.js",
  ];

  if (typeof importScripts === "function" && typeof __YTA_BG_BUNDLED === "undefined") {
    importScripts(...BG_MODULES);
  }

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : globalThis.__YTA_BG;

  if (BG && typeof BG.bootstrap === "function") {
    BG.bootstrap();
  }
})();
