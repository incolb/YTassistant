// YT Assistant — Chapter 1 Pointer-Tracking Specular Lighting Engine
// rAF-throttled per-element --mouse-x / --mouse-y (px) tracker with zero-leak teardown.
// Computes ONLY when active theme uses dynamic lighting (D01, D08, D09, D10, D15).
(() => {
  "use strict";

  const LIGHTING_THEMES = new Set([
    "d01", "glassmorphism",
    "d08", "linear",
    "d09", "fluent-2",
    "d10", "spatial-glass",
    "d15", "aurora-gradient",
  ]);

  const SURFACE_SELECTOR = [
    ".yta-hero",
    ".yta-chipq",
    ".yta-acard",
    ".yta-compbox",
    ".yta-gcard",
    ".yta-grp",
    ".yta-herobtn",
    ".yta-primary",
    ".yta-tabs button",
    ".yta-cppill",
    ".yta-bubble",
    ".yta-studio",
    ".yta-ao-hero",
    ".yta-ao-setcard",
    ".yta-ao-pcard",
    ".yta-ao-procard",
    ".theme-card",
    ".settings-card",
    ".btn",
  ].join(", ");

  function attachThemePointerTracker(panelEl) {
    if (!panelEl) return { destroy() {} };

    // Clean up any previous attachment on the same root to prevent leaks
    if (typeof panelEl.__ytaPointerDestroy === "function") {
      panelEl.__ytaPointerDestroy();
    }

    let rafId = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastTarget = null;
    let activeCard = null;

    const isLightingActive = () => {
      if (panelEl.dataset.effects === "reduced" || panelEl.dataset.motion === "reduced") return false;
      const styleId = (panelEl.dataset.style || "").toLowerCase();
      const themeCode = (panelEl.dataset.themeCode || "").toLowerCase();
      return LIGHTING_THEMES.has(styleId) || LIGHTING_THEMES.has(themeCode);
    };

    const clearActiveCard = () => {
      if (activeCard) {
        activeCard.classList.remove("yta-lit");
        activeCard = null;
      }
      lastTarget = null;
    };

    const flush = () => {
      rafId = 0;
      const target = lastTarget;
      lastTarget = null;
      if (!isLightingActive()) {
        clearActiveCard();
        return;
      }
      // Batch ALL geometric reads BEFORE any style writes to prevent forced synchronous layout thrash!
      const pr = panelEl.getBoundingClientRect();
      if (!pr.width || !pr.height) return;
      const surface = target && target.closest ? target.closest(SURFACE_SELECTOR) : null;
      const validSurface = !!(surface && panelEl.contains(surface));
      const sr = validSurface ? surface.getBoundingClientRect() : null;

      // Now perform DOM writes cleanly in one phase
      const px = lastClientX - pr.left;
      const py = lastClientY - pr.top;
      panelEl.style.setProperty("--mouse-x", px.toFixed(1) + "px");
      panelEl.style.setProperty("--mouse-y", py.toFixed(1) + "px");

      if (validSurface && sr) {
        if (activeCard && activeCard !== surface) {
          activeCard.classList.remove("yta-lit");
        }
        activeCard = surface;
        surface.style.setProperty("--mouse-x", (lastClientX - sr.left).toFixed(1) + "px");
        surface.style.setProperty("--mouse-y", (lastClientY - sr.top).toFixed(1) + "px");
        surface.classList.add("yta-lit");
      } else {
        clearActiveCard();
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType === "touch") return;
      if (!isLightingActive()) {
        clearActiveCard();
        return;
      }
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      lastTarget = e.target;
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    const onPointerLeave = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      clearActiveCard();
    };

    panelEl.addEventListener("pointermove", onPointerMove, { passive: true });
    panelEl.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const destroy = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      panelEl.removeEventListener("pointermove", onPointerMove);
      panelEl.removeEventListener("pointerleave", onPointerLeave);
      clearActiveCard();
      delete panelEl.__ytaPointerDestroy;
    };

    panelEl.__ytaPointerDestroy = destroy;
    return { destroy, isLightingActive };
  }

  window.__YTA_POINTER_TRACKER = {
    LIGHTING_THEMES,
    attachThemePointerTracker,
  };
})();
