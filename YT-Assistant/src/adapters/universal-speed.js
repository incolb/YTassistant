// YT Assistant v10.2 — Universal HTML5 Video/Audio Speed & Loop Controller (Shadow-DOM Isolated)
// Works on ANY non-YouTube site (and embedded player iframes / open Shadow DOMs) with HTML5 <video>/<audio>.
// Re-injecting toggles visibility cleanly. 100% Trusted-Types safe (zero innerHTML).
(() => {
  "use strict";

  // Skip YouTube where content.js owns the full native YouTube Speed HUD
  if (/(^|\.)youtube\.com$/i.test(location.hostname)) return;

  if (window.__ytaUniversalSpeed) {
    window.__ytaUniversalSpeed.toggle();
    return;
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round2 = (v) => Math.round(v * 100) / 100;
  const fmtRate = (r) => String(+round2(r).toFixed(2)) + "×";
  const fmtTime = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    const m = Math.floor(s / 60);
    const sec = String(s % 60).padStart(2, "0");
    return `${m}:${sec}`;
  };

  function collectMedia(root, out = [], depth = 0) {
    if (!root || depth > 5) return out;
    try {
      root.querySelectorAll("video, audio").forEach((m) => out.push(m));
      const all = root.querySelectorAll("*");
      for (let i = 0; i < all.length && i < 2500; i++) {
        if (all[i].shadowRoot && all[i].id !== "yta-uni-speed-host") {
          collectMedia(all[i].shadowRoot, out, depth + 1);
        }
      }
    } catch (_) {}
    return out;
  }

  function isVisible(n) {
    if (!n || !n.isConnected) return false;
    if (n.tagName === "AUDIO") return true;
    const r = n.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false;
    try {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
    } catch (_) {}
    return true;
  }

  function findBestVideo() {
    const all = collectMedia(document);
    if (!all.length) return null;
    const fs = document.fullscreenElement || null;
    let best = null;
    let bestScore = -1e9;
    for (const v of all) {
      let sc = v.tagName === "VIDEO" ? 200 : 0;
      const vis = isVisible(v);
      const r = v.tagName === "VIDEO" ? v.getBoundingClientRect() : { width: 0, height: 0 };
      sc += vis ? 1000 : -1000;
      if (fs && fs.contains(v)) sc += 500;
      if (!v.paused && !v.ended && v.readyState >= 2) sc += 350;
      else if (v.readyState >= 1 || v.currentSrc || v.src) sc += 120;
      if (vis && v.tagName === "VIDEO") sc += Math.min(100, (r.width * r.height) / 12000);
      if (sc > bestScore) {
        bestScore = sc;
        best = v;
      }
    }
    return best;
  }

  // When injected with allFrames:true, skip child iframes that contain no media
  if (window !== window.top && !findBestVideo()) return;

  const NON_TEXT_INPUTS = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image", "hidden"]);
  function isTypingTarget(e) {
    let t0 = (e.composedPath && e.composedPath()[0]) || e.target;
    if (t0 && t0.nodeType === 3) t0 = t0.parentElement;
    if (!t0 || t0.nodeType !== 1) return false;
    if (t0.isContentEditable) return true;
    const tag = (t0.tagName || "").toUpperCase();
    if (tag === "TEXTAREA" || tag === "SELECT") return true;
    if (tag === "INPUT") return !NON_TEXT_INPUTS.has(String(t0.type || "text").toLowerCase());
    if (t0.closest && t0.closest("[role='textbox'], [contenteditable='true'], [contenteditable='plaintext-only'], .monaco-editor, .CodeMirror, .xterm-helper-textarea")) return true;
    return false;
  }

  // ---- State ----
  let visible = true;
  let step = 0.1;
  let preset = 2;
  let skipBack = 5;
  let skipFwd = 5;
  let baseRate = 1;
  let desiredRate = null;
  let applyingRate = false;
  let loopFull = false;
  let loopA = null;
  let loopB = null;
  let pos = { right: 18, top: 18 };
  let uiLang = "uz";

  const TIPS = {
    uz: { drag: "Sudrash", normal: "1× ga qaytarish (=)", down: "Sekinlatish ([)", up: "Tezlatish (])", preset: "Tez rejim (\\)", back: "Orqaga (;)", fwd: "Oldinga (')", fullLoop: "To'liq video takrorlash", loop: "Qism takrorlash (A–B)", close: "Yopish" },
    ru: { drag: "Перетащить", normal: "Сброс 1× (=)", down: "Медленнее ([)", up: "Быстрее (])", preset: "Быстрый режим (\\)", back: "Назад (;)", fwd: "Вперёд (')", fullLoop: "Повтор всего видео", loop: "Повтор отрезка (A–B)", close: "Закрыть" },
    en: { drag: "Drag", normal: "Reset to 1× (=)", down: "Slower ([)", up: "Faster (])", preset: "Preset speed (\\)", back: "Back (;)", fwd: "Forward (')", fullLoop: "Loop full media", loop: "A–B segment loop", close: "Close" },
  };

  // ---- Shadow DOM Isolated UI (zero CSS conflicts!) ----
  const host = document.createElement("div");
  host.id = "yta-uni-speed-host";
  host.style.cssText = "position:fixed;top:18px;right:18px;z-index:2147483600;pointer-events:auto;";
  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .box {
      display: flex; align-items: center; gap: 4px; padding: 6px 9px;
      border-radius: 14px; background: rgba(13, 16, 25, .9); color: #f4f7fc;
      border: 1px solid rgba(255, 255, 255, .18);
      box-shadow: 0 16px 40px rgba(0, 0, 0, .52), inset 0 1px 0 rgba(255, 255, 255, .24);
      backdrop-filter: blur(18px) saturate(165%); -webkit-backdrop-filter: blur(18px) saturate(165%);
      font: 600 12px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      user-select: none;
    }
    .drag { cursor: grab; padding: 0 4px; color: rgba(255,255,255,.5); font-size: 13px; }
    .drag:active { cursor: grabbing; }
    .rate {
      min-width: 46px; text-align: center; font: 700 13px/1 ui-monospace, Consolas, monospace;
      font-variant-numeric: tabular-nums;
      color: #a5b4fc; background: rgba(255,255,255,.09); border: 1px solid rgba(165, 180, 252, .22);
      border-radius: 8px; padding: 6px 7px; cursor: pointer;
      transition: background-color 140ms cubic-bezier(.23,1,.32,1), color 140ms ease, transform 100ms ease;
    }
    .rate:hover { background: rgba(255,255,255,.18); color: #fff; }
    .rate:active { transform: scale(.95); }
    button.b {
      border: 1px solid transparent; border-radius: 8px; padding: 6px 8px; cursor: pointer;
      background: rgba(255,255,255,.08); color: #e5e7eb; font: 600 11.5px/1 inherit;
      transition: background-color 140ms cubic-bezier(.23,1,.32,1), color 140ms ease, transform 100ms ease, box-shadow 140ms ease;
    }
    button.b:hover { background: rgba(255,255,255,.19); color: #fff; }
    button.b:active { transform: scale(.94); }
    button.b.on {
      background: linear-gradient(135deg, #6366f1, #38bdf8); color: #fff;
      box-shadow: 0 2px 10px rgba(99, 102, 241, .42);
    }
    .badge {
      font: 700 10.5px/1 ui-monospace, Consolas, monospace; font-variant-numeric: tabular-nums;
      color: #6ee7b7; background: rgba(16, 185, 129, .18);
      border: 1px solid rgba(52, 211, 153, .36); border-radius: 999px;
      padding: 4px 7px; display: none;
    }
    .badge.show { display: inline-flex; align-items: center; }
    @media (prefers-reduced-motion: reduce) {
      .rate, button.b { transition-duration: 0.01ms !important; }
    }
  `;

  const mk = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  const mkBtn = (txt, title, fn) => {
    const b = mk("button", "b", txt);
    b.type = "button";
    b.title = title;
    b.onclick = (e) => { e.stopPropagation(); fn(); };
    return b;
  };

  const box = mk("div", "box");
  const drag = mk("span", "drag", "⋮⋮");
  drag.title = "Sudrash";
  const rateBtn = mk("button", "rate", "1×");
  rateBtn.type = "button";
  rateBtn.title = "1× ga qaytarish (=)";
  const loopBadge = mk("span", "badge", "");

  function syncUi() {
    const v = findBestVideo();
    const r = v ? v.playbackRate : 1;
    rateBtn.textContent = fmtRate(r);
    btnPreset.classList.toggle("on", Math.abs(r - preset) < 0.01);
    btnFullLoop.classList.toggle("on", loopFull);
    btnLoop.classList.toggle("on", loopA !== null);
    if (loopFull) {
      loopBadge.textContent = "∞";
      loopBadge.classList.add("show");
    } else if (loopA !== null) {
      loopBadge.textContent = loopB !== null ? `${fmtTime(loopA)}–${fmtTime(loopB)}` : `A:${fmtTime(loopA)}`;
      loopBadge.classList.add("show");
    } else {
      loopBadge.classList.remove("show");
    }
    const parent = document.fullscreenElement || document.documentElement;
    if (host.parentElement !== parent) parent.append(host);
    host.style.display = visible ? "" : "none";
  }

  function setRate(r, isPreset = false) {
    const v = findBestVideo();
    if (!v) return;
    const nr = clamp(round2(r), 0.1, 16);
    desiredRate = nr;
    applyingRate = true;
    try { v.defaultPlaybackRate = nr; } catch (_) {}
    try { v.playbackRate = nr; } catch (_) {}
    applyingRate = false;
    if (!isPreset) baseRate = nr;
    syncUi();
  }

  function skipBy(sec) {
    const v = findBestVideo();
    if (!v) return;
    const cur = isFinite(v.currentTime) ? v.currentTime : 0;
    const maxT = isFinite(v.duration) ? v.duration : Infinity;
    try { v.currentTime = clamp(cur + sec, 0, maxT); } catch (_) {}
  }

  function toggleFullLoop() {
    const v = findBestVideo();
    if (!v) return;
    loopFull = !loopFull;
    if (loopFull) { loopA = loopB = null; }
    try { v.loop = loopFull; } catch (_) {}
    syncUi();
  }

  function toggleLoop() {
    const v = findBestVideo();
    if (!v) return;
    loopFull = false;
    try { v.loop = false; } catch (_) {}
    if (loopA === null) loopA = v.currentTime;
    else if (loopB === null) {
      let a = loopA, b = v.currentTime;
      if (Math.abs(b - a) < 0.4) { loopA = loopB = null; }
      else {
        if (b < a) [a, b] = [b, a];
        loopA = a; loopB = b;
        v.currentTime = loopA;
      }
    } else {
      loopA = loopB = null;
    }
    syncUi();
  }

  const actions = {
    down: () => { const v = findBestVideo(); if (v) setRate(v.playbackRate - step); },
    up: () => { const v = findBestVideo(); if (v) setRate(v.playbackRate + step); },
    normal: () => setRate(1),
    preset: () => {
      const v = findBestVideo();
      if (!v) return;
      if (Math.abs(v.playbackRate - preset) < 0.01) setRate(Math.abs(baseRate - preset) < 0.01 ? 1 : baseRate);
      else { baseRate = v.playbackRate; setRate(preset, true); }
    },
    back: () => skipBy(-skipBack),
    fwd: () => skipBy(skipFwd),
    fullLoop: () => toggleFullLoop(),
    loop: () => toggleLoop(),
  };

  rateBtn.onclick = (e) => { e.stopPropagation(); actions.normal(); };
  const btnDown = mkBtn("−", "Sekinlatish ([)", actions.down);
  const btnUp = mkBtn("+", "Tezlatish (])", actions.up);
  const btnPreset = mkBtn(`${preset}×`, "Tez rejim (\\)", actions.preset);
  const btnBack = mkBtn(`−${skipBack}s`, "Orqaga (;)", actions.back);
  const btnFwd = mkBtn(`+${skipFwd}s`, "Oldinga (')", actions.fwd);
  const btnFullLoop = mkBtn("∞", "To'liq video takrorlash", actions.fullLoop);
  const btnLoop = mkBtn("A–B", "Qism takrorlash (A–B)", actions.loop);
  const btnClose = mkBtn("×", "Yopish", () => { visible = false; syncUi(); });

  function applyTips() {
    const tp = TIPS[uiLang] || TIPS.uz;
    drag.title = tp.drag;
    rateBtn.title = tp.normal;
    btnDown.title = tp.down;
    btnUp.title = tp.up;
    btnPreset.title = tp.preset;
    btnPreset.textContent = fmtRate(preset);
    btnBack.title = tp.back;
    btnBack.textContent = `−${skipBack}s`;
    btnFwd.title = tp.fwd;
    btnFwd.textContent = `+${skipFwd}s`;
    btnFullLoop.title = tp.fullLoop;
    btnLoop.title = tp.loop;
    btnClose.title = tp.close;
  }

  try {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(["spdStep", "spdPreset", "skipBack", "skipFwd", "uiLang"]).then((s) => {
        if (!s) return;
        if (typeof s.spdStep === "number" && s.spdStep >= 0.05 && s.spdStep <= 1) step = s.spdStep;
        if (typeof s.spdPreset === "number" && s.spdPreset >= 0.5 && s.spdPreset <= 8) preset = s.spdPreset;
        if (typeof s.skipBack === "number" && s.skipBack >= 1 && s.skipBack <= 120) skipBack = Math.round(s.skipBack);
        if (typeof s.skipFwd === "number" && s.skipFwd >= 1 && s.skipFwd <= 120) skipFwd = Math.round(s.skipFwd);
        if (s.uiLang && TIPS[s.uiLang]) uiLang = s.uiLang;
        applyTips();
        syncUi();
      }).catch(() => {});
    }
  } catch (_) {}

  box.append(drag, btnDown, rateBtn, btnUp, btnPreset, btnBack, btnFwd, btnFullLoop, btnLoop, loopBadge, btnClose);
  shadow.append(style, box);
  (document.fullscreenElement || document.documentElement).append(host);

  function clampPos() {
    const br = box.getBoundingClientRect();
    const w = Math.max(120, Math.round(br.width || 300));
    const h = Math.max(40, Math.round(br.height || 44));
    pos.right = clamp(pos.right, 6, Math.max(6, innerWidth - w - 6));
    pos.top = clamp(pos.top, 6, Math.max(6, innerHeight - h - 6));
    host.style.right = pos.right + "px";
    host.style.top = pos.top + "px";
  }

  // Draggable HUD
  drag.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX, startY = e.clientY;
    const r0 = pos.right, t0 = pos.top;
    const onMove = (ev) => {
      pos.right = r0 - (ev.clientX - startX);
      pos.top = t0 + (ev.clientY - startY);
      clampPos();
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
    };
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onUp, true);
  });

  // Keyboard shortcuts (capture phase, safe against range/checkbox focus)
  const CODE_MAP = {
    BracketRight: "up",
    BracketLeft: "down",
    Backslash: "preset",
    Equal: "normal",
    Quote: "fwd",
    Semicolon: "back",
  };
  const onKeyDown = (e) => {
    if (!visible || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    if (isTypingTarget(e)) return;
    const act = CODE_MAP[e.code];
    if (!act || !findBestVideo()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    actions[act]();
  };
  const onTimeUpdate = (e) => {
    if (!visible && !loopFull && loopA === null) return;
    const v = e.target;
    if (!(v instanceof HTMLMediaElement) || v !== findBestVideo()) return;
    if (loopA !== null && loopB !== null && v.currentTime >= loopB) v.currentTime = loopA;
    else if (loopFull && isFinite(v.duration) && v.duration > 1 && v.currentTime >= v.duration - 0.3) v.currentTime = 0;
  };
  const onEnded = (e) => {
    const v = e.target;
    if (!(v instanceof HTMLMediaElement) || v !== findBestVideo()) return;
    if (loopFull) { try { v.currentTime = 0; v.play().catch(() => {}); } catch (_) {} }
    else if (loopA !== null && loopB !== null) { try { v.currentTime = loopA; v.play().catch(() => {}); } catch (_) {} }
  };
  const onPlaying = (e) => {
    const v = e.target;
    if (!(v instanceof HTMLMediaElement) || v !== findBestVideo()) return;
    if (desiredRate != null && Math.abs(v.playbackRate - desiredRate) > 0.01) {
      applyingRate = true;
      try { v.defaultPlaybackRate = desiredRate; v.playbackRate = desiredRate; } catch (_) {}
      applyingRate = false;
    }
    if (visible) syncUi();
  };
  const onRateChange = (e) => {
    if (applyingRate) return;
    const v = e.target;
    if (!(v instanceof HTMLMediaElement) || v !== findBestVideo()) return;
    if (desiredRate != null && Math.abs(v.playbackRate - desiredRate) > 0.01) {
      applyingRate = true;
      try { v.playbackRate = desiredRate; } catch (_) {}
      applyingRate = false;
    }
    if (visible) syncUi();
  };
  const onResize = () => { if (visible) clampPos(); };

  window.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("timeupdate", onTimeUpdate, true);
  document.addEventListener("ended", onEnded, true);
  document.addEventListener("playing", onPlaying, true);
  document.addEventListener("ratechange", onRateChange, true);
  document.addEventListener("fullscreenchange", syncUi);
  window.addEventListener("resize", onResize, { passive: true });
  const syncTimer = setInterval(() => { if (!document.hidden && visible) syncUi(); }, 1500);

  syncUi();

  window.__ytaUniversalSpeed = {
    toggle() { visible = !visible; syncUi(); return visible; },
    setRate,
    toggleFullLoop,
    toggleLoop,
    findBestVideo,
    isVisible: () => visible,
    getState: () => ({ visible, loopFull, loopA, loopB }),
    destroy() {
      clearInterval(syncTimer);
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("timeupdate", onTimeUpdate, true);
      document.removeEventListener("ended", onEnded, true);
      document.removeEventListener("playing", onPlaying, true);
      document.removeEventListener("ratechange", onRateChange, true);
      document.removeEventListener("fullscreenchange", syncUi);
      window.removeEventListener("resize", onResize);
      host.remove();
      delete window.__ytaUniversalSpeed;
    },
  };
})();
