// YT Assistant v9.0 — Cross-Site Floating Selection Mini-AI Capsule (Shadow DOM Isolated)
// Appears cleanly near highlighted text on any webpage, dispatching 1-click AI actions to the Side Panel.
// Zero innerHTML (100% Trusted-Types safe). Re-injecting toggles enabled state cleanly.
(() => {
  "use strict";

  const HOST_ID = "yta-sel-ai-host";
  if (window.__ytaSelectionAi) {
    window.__ytaSelectionAi.toggle();
    return;
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let enabled = true;
  let visible = false;
  let currentText = "";
  let hideTimer = 0;

  const host = document.createElement("div");
  host.id = HOST_ID;
  host.style.cssText =
    "position:fixed;top:0;left:0;z-index:2147483646;pointer-events:none;font-size:13px;";
  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent =
    ":host{all:initial}" +
    ".cap{position:fixed;display:none;align-items:center;gap:4px;padding:4px 6px;border-radius:999px;" +
    "background:rgba(13,17,28,.92);color:#f1f5f9;border:1px solid rgba(148,163,184,.28);" +
    "box-shadow:0 12px 32px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.18);" +
    "backdrop-filter:blur(16px) saturate(160%);-webkit-backdrop-filter:blur(16px) saturate(160%);" +
    "font:600 12px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;" +
    "pointer-events:auto;user-select:none;transform:translate(-50%,-100%);transition:opacity 140ms ease,transform 140ms ease}" +
    ".cap.below{transform:translate(-50%,0)}" +
    ".cap.show{display:inline-flex;opacity:1}" +
    ".tag{display:inline-flex;align-items:center;padding:0 5px;color:#38bdf8;font-size:11px;font-weight:800;letter-spacing:.03em}" +
    ".sep{width:1px;height:14px;background:rgba(255,255,255,.14);margin:0 2px}" +
    "button{border:0;border-radius:999px;padding:5px 9px;background:transparent;color:#e2e8f0;font:inherit;cursor:pointer;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease}" +
    "button:hover{background:rgba(56,189,248,.22);color:#ffffff}" +
    "button.cls{padding:5px 7px;color:#94a3b8}button.cls:hover{background:rgba(248,113,113,.22);color:#fca5a5}" +
    "@media(prefers-color-scheme:light){" +
    ".cap{background:rgba(255,255,255,.94);color:#0f172a;border-color:rgba(15,23,42,.16);box-shadow:0 10px 28px rgba(15,23,42,.18)}" +
    ".tag{color:#0284c7}.sep{background:rgba(15,23,42,.12)}button{color:#1e293b}button:hover{background:rgba(2,132,199,.14);color:#0f172a}}";

  const cap = document.createElement("div");
  cap.className = "cap";
  cap.setAttribute("role", "toolbar");
  cap.setAttribute("aria-label", "YT Assistant Selection AI");

  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = "AI";
  const sep = document.createElement("span");
  sep.className = "sep";
  cap.append(tag, sep);

  const LABELS = {
    uz: { translate: "Tarjima", explain: "Tushuntir", factcheck: "Fakt-chek", summarize: "Xulosa", close: "Yopish" },
    ru: { translate: "Перевести", explain: "Объяснить", factcheck: "Фактчек", summarize: "Резюме", close: "Закрыть" },
    en: { translate: "Translate", explain: "Explain", factcheck: "Fact-check", summarize: "Summarize", close: "Close" },
  };
  const ACTIONS = ["translate", "explain", "factcheck", "summarize"];
  const actionBtns = new Map();

  function hide() {
    visible = false;
    cap.classList.remove("show", "below");
  }

  function dispatchAction(actionId) {
    const text = currentText.trim().slice(0, 6000);
    hide();
    if (!text) return;
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.sendMessage === "function") {
        const res = chrome.runtime.sendMessage({
          v: 2,
          op: "supervisor.selectionAction",
          payload: {
            action: actionId,
            selectionText: text,
            pageUrl: location.href,
            pageTitle: document.title || "",
          },
        });
        if (res && typeof res.catch === "function") res.catch(() => {});
      }
    } catch (_) {}
  }

  ACTIONS.forEach((actId) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.act = actId;
    b.textContent = LABELS.uz[actId];
    b.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      dispatchAction(actId);
    });
    actionBtns.set(actId, b);
    cap.append(b);
  });

  const clsBtn = document.createElement("button");
  clsBtn.type = "button";
  clsBtn.className = "cls";
  clsBtn.textContent = "×";
  clsBtn.title = LABELS.uz.close;
  clsBtn.addEventListener("mousedown", (e) => e.preventDefault());
  clsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    hide();
  });
  cap.append(clsBtn);

  try {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(["uiLang"]).then((s) => {
        const dict = LABELS[s && s.uiLang] || LABELS.uz;
        actionBtns.forEach((b, id) => { if (dict[id]) b.textContent = dict[id]; });
        clsBtn.title = dict.close;
      }).catch(() => {});
    }
  } catch (_) {}

  shadow.append(style, cap);
  document.documentElement.append(host);

  function isEditableTarget(node) {
    const ae = document.activeElement;
    if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable)) return true;
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return false;
    if (el.isContentEditable) return true;
    if (!el.closest) return false;
    return !!el.closest("input, textarea, [role='textbox'], [contenteditable='true'], [contenteditable='plaintext-only'], [contenteditable='']");
  }

  function showAt(x, y, text, bottomY) {
    currentText = text;
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 720;
    const pad = Math.min(155, Math.max(24, Math.floor(vw / 2) - 8));
    const px = clamp(x, pad, Math.max(pad, vw - pad));
    const flipBelow = y < 56 && typeof bottomY === "number" && bottomY + 46 < vh;
    const py = flipBelow ? clamp(bottomY + 10, 12, Math.max(16, vh - 46)) : clamp(y - 10, 48, Math.max(52, vh - 16));
    cap.classList.toggle("below", flipBelow);
    cap.style.left = `${Math.round(px)}px`;
    cap.style.top = `${Math.round(py)}px`;
    cap.classList.add("show");
    visible = true;
  }

  function evaluateSelection() {
    if (!enabled) {
      hide();
      return;
    }
    const sel = window.getSelection ? window.getSelection() : null;
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      hide();
      return;
    }
    if (isEditableTarget(sel.anchorNode) || isEditableTarget(sel.focusNode)) {
      hide();
      return;
    }
    const text = String(sel.toString() || "").replace(/\s+/g, " ").trim();
    if (text.length < 3 || text.length > 6000) {
      hide();
      return;
    }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      hide();
      return;
    }
    showAt(rect.left + rect.width / 2, rect.top, text, rect.bottom);
  }

  const onMouseUp = (e) => {
    if (e && host.contains(e.target)) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(evaluateSelection, 25);
  };
  const onKeyUp = (e) => {
    if (e && (e.key === "Escape" || e.key === "Esc")) {
      hide();
      return;
    }
    if (e && e.shiftKey) {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(evaluateSelection, 40);
    }
  };
  const onMouseDown = (e) => {
    if (e && (e.target === host || host.contains(e.target))) return;
    hide();
  };
  const onScroll = () => {
    if (visible) hide();
  };

  document.addEventListener("mouseup", onMouseUp, true);
  document.addEventListener("keyup", onKeyUp, true);
  document.addEventListener("mousedown", onMouseDown, true);
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });

  window.__ytaSelectionAi = {
    toggle(force) {
      enabled = typeof force === "boolean" ? force : !enabled;
      if (!enabled) hide();
      return enabled;
    },
    isEnabled: () => enabled,
    isVisible: () => visible,
    showForText: (text, x = 300, y = 200, bottomY) => {
      if (!enabled) return false;
      showAt(x, y, String(text || ""), bottomY);
      return true;
    },
    getState: () => ({ enabled, visible, text: currentText }),
    destroy() {
      hide();
      document.removeEventListener("mouseup", onMouseUp, true);
      document.removeEventListener("keyup", onKeyUp, true);
      document.removeEventListener("mousedown", onMouseDown, true);
      document.removeEventListener("scroll", onScroll, { capture: true });
      host.remove();
      delete window.__ytaSelectionAi;
    },
  };
})();
