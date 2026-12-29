// ==UserScript==
// @name         YT Assistant
// @namespace    https://github.com/incolb/YTassistant
// @version      8.2.0
// @description  YouTube uchun aqlli AI yordamchi: xulosa, video+kadr tahlili, savol-javob, matn tarjimasi, izohlar tahlili va tezlik boshqaruvi (UZ/RU/EN).
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @updateURL    https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js
// @downloadURL  https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js
// @homepageURL  https://github.com/incolb/YTassistant
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @connect      generativelanguage.googleapis.com
// @connect      raw.githubusercontent.com
// @connect      api.github.com
// @connect      sponsor.ajay.app
// @connect      lrclib.net
// @connect      *
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";
  if (window.__ytaLoaded) return;
  window.__ytaUserscript = true;

  // Avoid running inside embedded ads/iframes unless it's a YouTube embed/watch
  if (window.top !== window.self && !/^\/(embed|watch|shorts)\//.test(location.pathname)) return;

  // ---- Inject CSS ----
  const YTA_CSS = "/* ===== Asosiy o'zgaruvchilar (sukut: Figma uslubi, yorug' rejim) ===== */\n#yta-btn, #yta-panel {\n  --bg: #ffffff; --fg: #1e1e1e; --muted: #6e6e6e; --line: rgba(0,0,0,.1);\n  --surface: #f3f3f3; --accent: #6d5ce8; --accent-fg: #ffffff;\n  --chip: color-mix(in srgb, var(--accent) 14%, transparent);\n  --chip-fg: color-mix(in srgb, var(--accent) 80%, #000);\n  --link: color-mix(in srgb, var(--accent) 80%, #000);\n  --err-bg: rgba(220,38,38,.09); --err-fg: #c81e1e;\n  --r: 10px; --rb: 8px; --rc: 6px; --rchip: 4px; --padx: 16px; --fs: 13px; --fsd: 0px;\n  --shadow: 0 0 0 .5px rgba(0,0,0,.14), 0 10px 30px rgba(0,0,0,.2);\n  --sh-on: 0 1px 3px rgba(0,0,0,.14); --sh-in: none; --sh-raise: none;\n  --htt: uppercase; --hls: .06em; --hfs: 11.5px; --hc: var(--muted);\n  --ff: Roboto, \"Segoe UI\", system-ui, -apple-system, sans-serif;\n  --ios: cubic-bezier(.32, .72, 0, 1); --spring: cubic-bezier(.34, 1.28, .64, 1); --ease: cubic-bezier(.22, 1, .36, 1);\n  font-family: var(--ff);\n}\n#yta-btn[data-theme=\"dark\"], #yta-panel[data-theme=\"dark\"] {\n  --bg: #2c2c2c; --fg: #f5f5f5; --muted: #a8a8a8; --line: rgba(255,255,255,.12); --surface: #383838;\n  --chip: color-mix(in srgb, var(--accent) 26%, transparent);\n  --chip-fg: color-mix(in srgb, var(--accent) 50%, #fff);\n  --link: color-mix(in srgb, var(--accent) 50%, #fff);\n  --err-bg: rgba(248,113,113,.13); --err-fg: #fca5a5;\n  --shadow: 0 0 0 .5px rgba(255,255,255,.1), 0 10px 30px rgba(0,0,0,.5);\n}\n\n/* ===== Matn o'lchami ===== */\n#yta-panel[data-fs=\"s\"] { --fsd: -1px; }\n#yta-panel[data-fs=\"l\"] { --fsd: 2px; }\n\n/* ===== Uslublar: Notion ===== */\n\n/* ===== Spotify ===== */\n\n/* ===== Windows 11 ===== */\n\n/* ===== Glassmorphism ===== */\n\n/* ===== Organic / Soft UI ===== */\n\n/* ===== Retro / Vintage ===== */\n\n/* ===== Aurora ===== */\n\n/* ===== Material Design ===== */\n\n#yta-btn *, #yta-panel * { box-sizing: border-box; }\n\n/* ===== Tugma (kulrang YouTube belgisi) ===== */\n#yta-btn {\n  position: fixed; right: 20px; bottom: 20px; z-index: 2147483000;\n  display: flex; align-items: center; justify-content: center;\n  width: var(--yta-w, 32px); height: calc(var(--yta-w, 32px) * .714); padding: 0; border: 0;\n  border-radius: calc(var(--yta-w, 32px) * .22); cursor: pointer;\n  background: transparent; opacity: var(--yta-op, .7);\n  filter: drop-shadow(0 1px 4px rgba(0,0,0,.4));\n  transition: opacity .15s ease, transform .15s ease;\n}\n#yta-btn:hover, #yta-btn.active { opacity: 1; transform: translateY(-1px); }\n#yta-btn svg { display: block; width: 100%; height: 100%; }\n#yta-btn svg rect, #yta-panel .yta-title svg rect { fill: var(--yta-ico, #8a8a8a); }\n#yta-btn svg polygon, #yta-panel .yta-title svg polygon { fill: var(--yta-ico-fg, #fff); }\n#yta-btn[data-where=\"player\"] { position: absolute; z-index: 2000; }\n#yta-btn[data-where=\"player\"][data-pos=\"tl\"] { top: 12px; left: 12px; right: auto; bottom: auto; }\n#yta-btn[data-where=\"player\"][data-pos=\"tr\"] { top: 12px; right: 12px; left: auto; bottom: auto; }\n#yta-btn[data-where=\"player\"][data-pos=\"bl\"] { bottom: 68px; left: 12px; right: auto; top: auto; }\n#yta-btn[data-where=\"player\"][data-pos=\"br\"] { bottom: 68px; right: 12px; left: auto; top: auto; }\n.html5-video-player.ytp-autohide #yta-btn[data-where=\"player\"]:not(.active) { opacity: 0; pointer-events: none; }\n\n/* ===== Panel ===== */\n#yta-panel {\n  position: fixed; z-index: 2147483000;\n  box-sizing: border-box;\n  width: var(--yta-pw, 440px); max-width: calc(100vw - 24px);\n  height: var(--yta-ph, 640px); max-height: calc(100vh - 28px);\n  display: none;\n  background: var(--bg); color: var(--fg);\n  border: 1px solid var(--line); border-radius: var(--r);\n  box-shadow: var(--shadow);\n  font-size: calc(var(--fs) + var(--fsd)); line-height: 1.55;\n}\n#yta-panel button, #yta-panel input, #yta-panel textarea { font-family: var(--ff); }\n\n#yta-panel[data-pos=\"classic\"], #yta-panel:not([data-pos]) { right: 20px; bottom: 56px; }\n#yta-panel[data-pos=\"br\"] { right: 20px; bottom: 20px; }\n#yta-panel[data-pos=\"bl\"] { left: 20px; bottom: 20px; }\n#yta-panel[data-pos=\"tr\"] { right: 20px; top: 72px; }\n#yta-panel[data-pos=\"tl\"] { left: 20px; top: 72px; }\n#yta-panel.open { display: block; }\n#yta-panel.closing { pointer-events: none; }\n\n.yta-head { display: flex; align-items: center; gap: 4px; padding: 12px 10px 8px var(--padx); }\n.yta-title { flex: 1; min-width: 0; display: flex; align-items: center; gap: 9px; font-weight: 600; font-size: 14px; white-space: nowrap; }\n.yta-ver { font-weight: 400; font-size: 11px; color: var(--muted); }\n.yta-ib {\n  display: inline-flex; align-items: center; justify-content: center; flex: none;\n  width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--rc); cursor: pointer;\n  background: none; color: var(--muted);\n}\n.yta-ib:hover:not(:disabled) { background: var(--surface); color: var(--fg); }\n.yta-ib:disabled { opacity: .4; cursor: default; }\n.yta-ib.on { background: var(--surface); color: var(--accent); box-shadow: var(--sh-raise); }\n\n/* ---- Yorliqlar (sukut: segmentli) ---- */\n.yta-tabs { display: flex; margin: 4px var(--padx) 0; padding: 3px; border-radius: calc(var(--rc) + 3px); background: var(--surface); box-shadow: var(--sh-in); }\n.yta-tabs button {\n  flex: 1; border: 0; background: none; color: var(--muted); cursor: pointer;\n  padding: 7px 0; border-radius: var(--rc); font-size: 13px; font-weight: 500; line-height: 1;\n}\n.yta-tabs button.on { background: var(--bg); color: var(--fg); font-weight: 600; box-shadow: var(--sh-on); }\n\n/* Notion: tagiga chiziq */\n\n/* Spotify: tabletkalar */\n\n/* Windows 11: aksent chiziqcha */\n\n.yta-body { position: relative; flex: 1; overflow-y: auto; padding: 14px var(--padx); scrollbar-width: thin; }\n.yta-foot { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 6px; padding: 10px 12px 12px; border-top: 1px solid var(--line); }\n.yta-foot:empty { display: none; }\n\n/* ===== Matn ===== */\n.yta-p { margin: 0 0 9px; }\n.yta-h { margin: 16px 0 6px; font-size: var(--hfs); font-weight: 700; letter-spacing: var(--hls); text-transform: var(--htt); color: var(--hc); }\n.yta-doc > .yta-h:first-child, .yta-bubble > .yta-h:first-child { margin-top: 0; }\n.yta-li { display: flex; gap: 9px; margin: 0 0 7px; }\n.yta-bu { flex: none; min-width: 14px; color: var(--accent); font-weight: 600; }\n.yta-lc { flex: 1; min-width: 0; }\n#yta-panel strong { font-weight: 600; }\n\n#yta-panel a.yta-ts, #yta-panel span.yta-ts {\n  display: inline-block; padding: 0 7px; margin: 0 1px; border-radius: var(--rchip);\n  background: var(--chip); color: var(--chip-fg); font-size: 12px; font-weight: 600; line-height: 1.65;\n  font-variant-numeric: tabular-nums; text-decoration: none; cursor: pointer; vertical-align: baseline;\n}\n#yta-panel a.yta-ts:hover { filter: brightness(1.12); text-decoration: underline; }\n\n.yta-actrow { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 6px; }\n.yta-modeltag { margin-right: auto; font-size: 11px; color: var(--muted); opacity: .78; font-family: ui-monospace, Menlo, Consolas, monospace; user-select: none; }\n.yta-ic { padding: 1px 5px; border-radius: 5px; background: color-mix(in srgb, var(--fg) 9%, transparent); font: 500 .9em/1.4 ui-monospace, \"SF Mono\", Menlo, Consolas, monospace; }\n.yta-code { margin: 8px 0; padding: 10px 12px; border-radius: var(--rc); background: color-mix(in srgb, var(--fg) 8%, var(--bg)); border: 1px solid var(--line); overflow-x: auto; font: 12px/1.5 ui-monospace, \"SF Mono\", Menlo, Consolas, monospace; }\n.yta-code code { font: inherit; white-space: pre; }\n.yta-notice { padding: 9px 12px; border-radius: var(--rb); background: var(--chip); color: var(--chip-fg); font-size: 12.5px; line-height: 1.4; }\n.yta-stopbtn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }\n.yta-trwait { margin-bottom: 10px; }\n.yta-trwait .yta-retry { margin: 0 0 0 auto; }\n.yta-copy {\n  display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; padding: 0;\n  border: 0; border-radius: var(--rc); background: none; color: var(--muted); cursor: pointer;\n}\n.yta-copy:hover { background: color-mix(in srgb, var(--fg) 10%, transparent); color: var(--fg); }\n\n/* ===== Savol-javob ===== */\n.yta-chat { display: flex; flex-direction: column; gap: 12px; }\n.yta-bubble { padding: 9px 13px; border-radius: var(--rb); overflow-wrap: anywhere; }\n.yta-bubble > :nth-last-child(2) { margin-bottom: 0; }\n.yta-bubble.user {\n  align-self: flex-end; max-width: 86%; white-space: pre-wrap;\n  background: var(--accent); color: var(--accent-fg); border-bottom-right-radius: 4px;\n  box-shadow: 0 2px 8px color-mix(in srgb, var(--accent) 35%, transparent);\n}\n.yta-bubble.bot { align-self: flex-start; max-width: 100%; background: var(--surface); border-bottom-left-radius: 4px; box-shadow: var(--sh-raise); }\n.yta-src { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted); }\n.yta-src a { color: var(--link); text-decoration: none; margin-right: 10px; display: inline-block; }\n.yta-src a:hover { text-decoration: underline; }\n.yta-chips { display: flex; flex-direction: column; gap: 8px; align-items: stretch; }\n.yta-chipq {\n  text-align: left; padding: 10px 13px; border: 1px solid var(--line); border-radius: var(--rb);\n  background: none; color: var(--fg); cursor: pointer; font-size: 13px;\n}\n.yta-chipq:hover { background: var(--chip); border-color: transparent; color: var(--chip-fg); }\n\n/* Uslubga xos pufakchalar */\n\n.yta-line { display: flex; gap: 10px; align-items: baseline; padding: 6px 8px; margin: 0 -8px; border-radius: var(--rc); cursor: pointer; }\n.yta-line:hover { background: var(--surface); }\n.yta-lt { flex: 1; min-width: 0; }\n.yta-untr { opacity: .5; }\n.yta-trbar { margin-bottom: 10px; }\n\n/* Javob rejimlari */\n.yta-modes { flex: 0 0 100%; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }\n.yta-modes::-webkit-scrollbar { display: none; }\n.yta-mode {\n  flex: none; padding: 5px 11px; border: 1px solid var(--line); border-radius: var(--rchip);\n  background: none; color: var(--muted); cursor: pointer; font-size: 12px; font-weight: 600; line-height: 1.2;\n}\n\n.yta-mode:hover { color: var(--fg); }\n.yta-mode.on { background: var(--chip); color: var(--chip-fg); border-color: transparent; }\n\n/* ===== Holatlar ===== */\n.yta-empty { color: var(--muted); text-align: center; padding: 28px 14px; font-size: 13px; }\n.yta-wait { display: flex; align-items: center; gap: 9px; color: var(--muted); font-size: 13px; }\n.yta-err { margin: 0 0 10px; padding: 10px 12px; border-radius: var(--rb); background: var(--err-bg); color: var(--err-fg); font-size: 13px; overflow-wrap: anywhere; }\n.yta-err.link { cursor: pointer; text-decoration: underline; }\n\n/* ===== Tugmalar va kiritish ===== */\n.yta-primary {\n  flex: 1; height: 42px; border: 0; border-radius: var(--rc); cursor: pointer;\n  background: var(--accent); color: var(--accent-fg); font-size: 14px; font-weight: 600; line-height: 1;\n  box-shadow: var(--sh-raise);\n}\n\n.yta-primary.ghost { background: var(--surface); color: var(--fg); }\n.yta-primary:hover:not(:disabled) { filter: brightness(1.08); }\n.yta-primary:disabled, .yta-send:disabled { opacity: .5; cursor: default; }\n.yta-foot textarea {\n  flex: 1; min-width: 0; height: 40px; min-height: 40px; max-height: 150px; resize: none; overflow-y: auto; padding: 10px 12px;\n  border: 1px solid transparent; border-radius: var(--rc); outline: none;\n  background: var(--surface); color: var(--fg); font-size: 14px; line-height: 1.35; box-shadow: var(--sh-in);\n}\n\n.yta-foot textarea:focus { border-color: var(--accent); }\n\n.yta-foot textarea::placeholder { color: var(--muted); }\n.yta-send {\n  flex: none; display: inline-flex; align-items: center; justify-content: center;\n  width: 40px; height: 40px; padding: 0; border: 0; border-radius: var(--rc); cursor: pointer;\n  background: var(--accent); color: var(--accent-fg); box-shadow: var(--sh-raise);\n}\n\n.yta-send:hover:not(:disabled) { filter: brightness(1.08); }\n.yta-foot .yta-globe { width: 34px; height: 40px; background: var(--surface); box-shadow: var(--sh-raise); }\n.yta-foot .yta-globe.on { background: var(--chip); color: var(--accent); }\n\n/* ===== Sozlamalar ===== */\n.yta-sec { margin-bottom: 20px; }\n.yta-sl { margin-bottom: 8px; font-size: var(--hfs); font-weight: 700; letter-spacing: var(--hls); text-transform: var(--htt); color: var(--hc); }\n.yta-seg { display: inline-flex; padding: 3px; border-radius: calc(var(--rc) + 3px); background: var(--surface); box-shadow: var(--sh-in); }\n.yta-seg button {\n  display: inline-flex; align-items: center; justify-content: center; min-width: 52px; height: 32px; padding: 0 12px;\n  border: 0; border-radius: var(--rc); background: none; color: var(--muted); cursor: pointer;\n  font-size: 12.5px; font-weight: 600; line-height: 1;\n}\n.yta-seg button.on { background: var(--bg); color: var(--fg); box-shadow: var(--sh-on); }\n.yta-seg button.on svg { color: var(--accent); }\n.yta-hint { flex: 1; font-size: 12.5px; color: var(--muted); line-height: 1.45; }\n.yta-pad { margin-top: 8px; }\n\n.yta-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }\n.yta-card {\n  display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 6px;\n  border: 1px solid var(--line); border-radius: var(--rb); background: none; color: var(--fg); cursor: pointer;\n  font-size: 12px; font-weight: 600; line-height: 1;\n}\n.yta-card.on { border-color: var(--accent); background: var(--chip); }\n\n \n\n \n \n  \n \n \n \n\n.yta-swatches { display: flex; gap: 12px; }\n.yta-sw { width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); }\n.yta-sw.on { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--fg); }\n\n.yta-fonts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }\n.yta-fontb {\n  height: 38px; padding: 0 6px; border: 1px solid var(--line); border-radius: var(--rc); background: none;\n  color: var(--fg); cursor: pointer; font-size: 13px; font-weight: 500; line-height: 1;\n}\n.yta-fontb.on { border-color: var(--accent); background: var(--chip); color: var(--chip-fg); }\n\n.yta-place { position: relative; aspect-ratio: 16 / 9; border-radius: var(--rb); background: var(--surface); border: 1px solid var(--line); box-shadow: var(--sh-in); }\n.yta-place.short { aspect-ratio: 16 / 5.2; }\n.yta-pp { position: absolute; width: 26px; height: 18px; padding: 0; border: 0; border-radius: 5px; cursor: pointer; background: #8a8a8a; opacity: .55; }\n.yta-pp:hover { opacity: .9; }\n.yta-pp.on { background: var(--accent); opacity: 1; }\n.yta-pp.tl { top: 9px; left: 9px; } .yta-pp.tr { top: 9px; right: 9px; }\n.yta-pp.bl { bottom: 9px; left: 9px; } .yta-pp.br { bottom: 9px; right: 9px; }\n.yta-wide { width: 100%; margin-top: 8px; height: 34px; border: 1px solid var(--line); border-radius: var(--rc); background: none; color: var(--fg); cursor: pointer; font-size: 13px; font-weight: 500; line-height: 1; }\n.yta-wide.on { background: var(--chip); border-color: transparent; color: var(--chip-fg); font-weight: 600; }\n\n.yta-range { display: flex; align-items: center; gap: 12px; }\n.yta-range input { flex: 1; accent-color: var(--accent); }\n.yta-rv { min-width: 46px; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }\n\n.yta-srow { display: flex; align-items: center; gap: 14px; }\n.yta-switch { flex: none; position: relative; width: 42px; height: 24px; padding: 0; border-radius: 999px; background: var(--surface); cursor: pointer; border: 1px solid var(--line); }\n.yta-switch .yta-knob { position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #8a8a8a; transition: transform .15s ease, background .15s ease; }\n.yta-switch.on { background: var(--accent); border-color: transparent; }\n.yta-switch.on .yta-knob { transform: translateX(18px); background: #fff; }\n\n/* ===== Retro tafsilotlari ===== */\n\n/* ===== Aurora tafsilotlari ===== */\n\n@keyframes yta-aurora { from { background-position: 0% 0%, 100% 0%, 50% 100%, 0 0; } to { background-position: 100% 60%, 0% 60%, 40% 0%, 0 0; } }\n\n/* ===== Material tafsilotlari ===== */\n\n/* ===== Ko'rinish kartalari (yangi uslublar) ===== */\n  \n  \n  \n\n/* ===== Palitra: 9-chi (o'z rangi) ===== */\n.yta-swatches { flex-wrap: wrap; gap: 10px; }\n.yta-sw { width: 26px; height: 26px; }\n.yta-sw.custom { position: relative; overflow: hidden; background: conic-gradient(#ff3b30, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff3b30); }\n.yta-sw.custom input { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); opacity: 0; cursor: pointer; padding: 0; border: 0; }\n.yta-fontb { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n\n/* ===== Animatsiyalar (iOS uslubi) ===== */\n#yta-panel[data-pos=\"classic\"], #yta-panel[data-pos=\"br\"], #yta-panel:not([data-pos]) { transform-origin: bottom right; }\n#yta-panel[data-pos=\"bl\"] { transform-origin: bottom left; }\n#yta-panel[data-pos=\"tl\"] { transform-origin: top left; }\n#yta-panel[data-pos=\"tr\"] { transform-origin: top right; }\n\n.yta-spin { flex: none; display: inline-block; color: var(--muted); }\n.yta-spin line { stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; animation: yta-tick 1s linear infinite; }\n@keyframes yta-tick { 0% { opacity: 1; } 100% { opacity: .14; } }\n.yta-primary .yta-spin { color: inherit; margin-right: 8px; vertical-align: -3px; }\n.yta-send .yta-spin { color: inherit; }\n\n.yta-bubble.yta-enter { animation: yta-pop .26s var(--ios) both; }\n.yta-bubble.user.yta-enter { transform-origin: bottom right; }\n.yta-bubble.bot.yta-enter { transform-origin: bottom left; }\n@keyframes yta-pop { from { opacity: 0; transform: translateY(12px) scale(.96); } to { opacity: 1; transform: none; } }\n.yta-body.swap > * { animation: yta-fade .28s var(--ios) both; }\n@keyframes yta-fade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }\n\n.yta-primary, .yta-send, .yta-mode, .yta-ib, .yta-card, .yta-fontb, .yta-chipq, .yta-seg button, .yta-tabs button, .yta-sw, .yta-wide {\n  transition: transform .18s var(--ios), background-color .2s ease, color .2s ease, border-color .2s ease, opacity .2s ease, filter .2s ease;\n}\n.yta-primary:active:not(:disabled), .yta-send:active:not(:disabled), .yta-mode:active, .yta-card:active, .yta-fontb:active, .yta-chipq:active, .yta-sw:active, .yta-ib:active { transform: scale(.94); }\n#yta-btn:active { transform: scale(.9); }\n.yta-switch .yta-knob { transition: transform .28s var(--ios), background .2s ease; }\n.yta-switch { transition: background .25s ease, border-color .25s ease; }\n\n/* ===================== v0.8 ===================== */\n.yta-clip { position: relative; z-index: 1; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; border-radius: inherit; overflow: hidden; }\n.yta-clip > * { position: relative; z-index: 1; }\n.yta-sub { padding: 10px var(--padx) 0; display: flex; flex-direction: column; gap: 8px; }\n.yta-sub .yta-seg { display: flex; }\n.yta-sub .yta-seg button { flex: 1; min-width: 0; padding: 0 6px; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n\n/* ---- iOS segmentli boshqaruv: sirpanuvchi thumb ---- */\n.has-thumb { position: relative; }\n.has-thumb > button { position: relative; z-index: 1; }\n.has-thumb > button.on { background: none !important; box-shadow: none !important; }\n.yta-thumb {\n  position: absolute; left: 0; top: 3px; bottom: 3px; width: 0; z-index: 0; pointer-events: none;\n  border-radius: var(--rc); background: var(--bg); box-shadow: var(--sh-on);\n  transition: transform .32s var(--spring), width .32s var(--spring), opacity .2s ease;\n}\n.yta-thumb.nt { transition: none !important; }\n\n.yta-seg button svg { transition: transform .37s var(--spring), color .25s ease; transform: rotate(-28deg) scale(.86); }\n.yta-seg button.on svg { transform: none; }\n.yta-gear svg { transition: transform .40s var(--spring); }\n.yta-gear.on svg { transform: rotate(75deg); }\n\n/* ---- Sahifa/yorliq almashishi: yo'nalishli o'tish ---- */\n.yta-body.swap-fwd > :not(.yta-settings), .yta-body.swap-fwd .yta-settings > .yta-sec { animation: yta-in-fwd .32s var(--ios) both; animation-delay: calc(var(--i, 0) * 28ms); }\n.yta-body.swap-back > :not(.yta-settings), .yta-body.swap-back .yta-settings > .yta-sec { animation: yta-in-back .32s var(--ios) both; animation-delay: calc(var(--i, 0) * 22ms); }\n.yta-body.swap-open > :not(.yta-settings), .yta-body.swap-open .yta-settings > .yta-sec { animation: yta-rise .38s var(--ios) both; animation-delay: calc(var(--i, 0) * 28ms + 90ms); }\n@keyframes yta-in-fwd { from { opacity: 0; transform: translateX(26px); } to { opacity: 1; transform: none; } }\n@keyframes yta-in-back { from { opacity: 0; transform: translateX(-26px); } to { opacity: 1; transform: none; } }\n@keyframes yta-rise { from { opacity: 0; transform: translateY(14px) scale(.985); } to { opacity: 1; transform: none; } }\n.yta-chips .yta-chipq { animation: yta-rise .34s var(--ios) both; animation-delay: calc(var(--i, 0) * 60ms + 160ms); }\n\n/* ---- Tugmalar: bosilganda cho'kadi, qo'yib yuborilganda prujina kabi qaytadi ---- */\n.yta-primary, .yta-send, .yta-mode, .yta-ib, .yta-card, .yta-fontb, .yta-chipq, .yta-seg button, .yta-tabs button, .yta-sw, .yta-wide, .yta-pp, .yta-copy, .yta-keycap, .yta-hb, .yta-hib, .yta-retry, .yta-gear2 {\n  transition: transform .31s var(--spring), background-color .25s ease, color .25s ease, border-color .25s ease, opacity .2s ease, filter .2s ease, box-shadow .3s ease;\n}\n.yta-primary:active:not(:disabled), .yta-send:active:not(:disabled), .yta-mode:active, .yta-ib:active:not(:disabled), .yta-card:active, .yta-fontb:active, .yta-chipq:active,\n.yta-seg button:active, .yta-tabs button:active, .yta-sw:active, .yta-wide:active, .yta-pp:active, .yta-copy:active, .yta-keycap:active, .yta-hb:active, .yta-hib:active, .yta-retry:active, .yta-gear2:active { transform: scale(.95); transition-duration: .09s, .25s, .25s, .25s, .2s, .2s, .3s; }\n.yta-card:hover { transform: translateY(-1px); }\n.yta-sw.on { transform: scale(1.1); }\n.yta-copy svg { animation: yta-popin .28s var(--spring) both; }\n.yta-send { position: relative; overflow: hidden; }\n.yta-fly { position: absolute; animation: yta-fly .31s cubic-bezier(.55, 0, .8, .2) forwards; }\n.yta-popin { animation: yta-popin .31s var(--spring) .16s both; }\n@keyframes yta-fly { from { transform: none; opacity: 1; } to { transform: translateY(-28px) scale(.55); opacity: 0; } }\n@keyframes yta-popin { from { transform: scale(.3) rotate(-90deg); opacity: 0; } to { transform: none; opacity: 1; } }\n#yta-btn.pop { animation: yta-btnpop .31s var(--spring); }\n@keyframes yta-btnpop { 0% { transform: scale(1); } 35% { transform: scale(.8); } 100% { transform: scale(1); } }\n.yta-caret { display: inline-block; width: 7px; height: 7px; margin-left: 5px; border-radius: 50%; background: var(--accent); vertical-align: middle; animation: yta-caret 1s ease-in-out infinite; }\n@keyframes yta-caret { 0%, 100% { opacity: .25; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } }\n\n/* ---- iOS kalit: bosilganda tugma \"cho'ziladi\" ---- */\n.yta-switch .yta-knob { transition: transform .26s var(--spring), width .22s ease, background .2s ease; }\n.yta-switch:active .yta-knob { width: 22px; }\n.yta-switch.on:active .yta-knob { transform: translateX(14px); }\n\n/* ---- Sozlamalar: ichki qutilar ---- */\n.yta-subbox { margin-top: 12px; transition: opacity .35s ease; }\n.yta-subbox.off { opacity: .38; pointer-events: none; }\n.yta-sl.sub { margin: 14px 0 8px; font-weight: 600; text-transform: none; letter-spacing: 0; }\n.yta-settings .yta-seg { max-width: 100%; }\n\n/* ---- O'lcham tutqichi ---- */\n.yta-grip { position: absolute; z-index: 6; top: 3px; left: 3px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; color: var(--muted); opacity: .45; cursor: nwse-resize; touch-action: none; transition: opacity .2s ease, color .2s ease; }\n.yta-grip svg { transform: scale(-1, -1); }\n#yta-panel:hover .yta-grip, #yta-panel.resizing .yta-grip { opacity: .88; }\n.yta-grip:hover { opacity: 1 !important; color: var(--accent); }\n#yta-panel[data-pos=\"bl\"] .yta-grip { left: auto; right: 3px; cursor: nesw-resize; }\n#yta-panel[data-pos=\"bl\"] .yta-grip svg { transform: scale(1, -1); }\n#yta-panel[data-pos=\"tr\"] .yta-grip { top: auto; bottom: 3px; cursor: nesw-resize; }\n#yta-panel[data-pos=\"tr\"] .yta-grip svg { transform: scale(-1, 1); }\n#yta-panel[data-pos=\"tl\"] .yta-grip { top: auto; left: auto; bottom: 3px; right: 3px; }\n#yta-panel[data-pos=\"tl\"] .yta-grip svg { transform: none; }\n/* Yon va yuqori/pastki chet resize tutqichlari (har qanday chetdan erkin o'lcham berish) */\n.yta-edge-x { position: absolute; z-index: 5; top: 24px; bottom: 24px; left: -4px; width: 9px; cursor: ew-resize; touch-action: none; }\n.yta-edge-x::after { content: \"\"; position: absolute; left: 3px; top: 50%; transform: translateY(-50%); width: 3px; height: 38px; border-radius: 99px; background: var(--accent); opacity: 0; transition: opacity .18s ease; }\n.yta-edge-x:hover::after, #yta-panel.resizing .yta-edge-x::after { opacity: .85; }\n#yta-panel[data-pos=\"bl\"] .yta-edge-x, #yta-panel[data-pos=\"tl\"] .yta-edge-x { left: auto; right: -4px; }\n.yta-edge-y { position: absolute; z-index: 5; left: 24px; right: 24px; top: -4px; height: 9px; cursor: ns-resize; touch-action: none; }\n.yta-edge-y::after { content: \"\"; position: absolute; top: 3px; left: 50%; transform: translateX(-50%); height: 3px; width: 42px; border-radius: 99px; background: var(--accent); opacity: 0; transition: opacity .18s ease; }\n.yta-edge-y:hover::after, #yta-panel.resizing .yta-edge-y::after { opacity: .85; }\n#yta-panel[data-pos=\"tr\"] .yta-edge-y, #yta-panel[data-pos=\"tl\"] .yta-edge-y { top: auto; bottom: -4px; }\n.yta-sizepresets { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin-bottom: 8px; }\n.yta-sizepresets button { padding: 7px 4px; border: 1px solid var(--line); border-radius: var(--rc); background: var(--surface); color: var(--fg); font: 600 11px/1.15 var(--ff); cursor: pointer; }\n.yta-sizepresets button:hover { border-color: var(--accent); color: var(--accent); }\n.yta-sizepresets button.on { background: var(--chip); border-color: var(--accent); color: var(--chip-fg); }\n#yta-panel.resizing, #yta-panel.resizing * { transition: none !important; user-select: none; -webkit-user-select: none; }\n\n/* ---- Podsvetka (tashqi yumshoq yorug'lik) ---- */\n@property --glow-now { syntax: \"<color>\"; inherits: true; initial-value: #8b7cff; }\n@property --gk { syntax: \"<number>\"; inherits: false; initial-value: 1; }\n@property --ox { syntax: \"<length>\"; inherits: false; initial-value: 0px; }\n@property --oy { syntax: \"<length>\"; inherits: false; initial-value: 0px; }\n#yta-panel { transition: --glow-now 1.6s linear; }\n#yta-panel[data-glow=\"on\"]::after {\n  content: \"\"; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; z-index: -1;\n  box-shadow:\n    0 0 calc(24px * var(--gk)) calc(1px * var(--gk)) color-mix(in srgb, var(--glow-now) calc(var(--glow-lvl, .6) * var(--gk) * 70%), transparent),\n    var(--ox) var(--oy) calc(64px * var(--gk)) 3px color-mix(in srgb, var(--glow-now) calc(var(--glow-lvl, .6) * var(--gk) * 44%), transparent);\n  animation: yta-breathe var(--gper, 7s) ease-in-out infinite;\n}\n/* Tinch holatdagi dinamik rejim: nafas olish + yorug'lik panel atrofida sekin aylanadi */\n#yta-panel[data-glow=\"on\"][data-glow-mode=\"dynamic\"][data-busy=\"0\"][data-gstyle=\"drift\"]::after { animation: yta-breathe var(--gper, 7s) ease-in-out infinite, yta-drift 22s linear infinite; }\n@keyframes yta-breathe { 0%, 100% { --gk: calc(1 - var(--gamp, .1)); } 50% { --gk: calc(1 + var(--gamp, .1) * .7); } }\n@keyframes yta-drift { 0%, 100% { --ox: 0px; --oy: -9px; } 25% { --ox: 11px; --oy: 0px; } 50% { --ox: 0px; --oy: 9px; } 75% { --ox: -11px; --oy: 0px; } }\n\n/* ---- Mavzu/uslub almashganda ranglar silliq o'tadi ---- */\n#yta-panel.yta-tswap, #yta-panel.yta-tswap *:not(.yta-thumb):not(svg):not(svg *) {\n  transition: background-color .26s ease, color .26s ease, border-color .26s ease, box-shadow .26s ease, border-radius .26s ease !important;\n}\n\n/* ===== NeoGalaxy ===== */\n\n@keyframes yta-twinkle { from { opacity: .22; } to { opacity: .95; } }\n/* Kamdan-kam uchadigan meteor (har ~17 soniyada bir marta, sarlavha ustida) */\n\n@keyframes yta-meteor { 0%, 92% { opacity: 0; transform: translate(0, 0) rotate(-35deg); } 93% { opacity: .9; } 100% { opacity: 0; transform: translate(-96px, 66px) rotate(-35deg); } }\n\n.yta-cards .yta-card:last-child:nth-child(3n + 1) { grid-column: 1 / -1; }\n\n/* ===================== v0.8.1 ===================== */\n/* ---- Tablar qatori + maxsus aylanuvchi sozlamalar tugmasi ---- */\n.yta-tabrow { position: relative; z-index: 3; display: flex; align-items: stretch; gap: 8px; margin: 4px 0 0; padding: 0 var(--padx) 2px; transition: box-shadow .35s ease; }\n.yta-tabrow .yta-tabs { flex: 1; min-width: 0; margin: 0; }\n.yta-sub { position: relative; z-index: 3; }\n.yta-clip.scrolled .yta-tabrow, .yta-clip.scrolled .yta-sub { box-shadow: 0 12px 14px -12px rgba(0, 0, 0, .55); }\n.yta-gear2 {\n  position: relative; flex: none; width: 38px; min-height: 36px; padding: 0; border: 0; cursor: pointer;\n  display: grid; place-items: center; color: var(--muted); background: var(--surface); box-shadow: var(--sh-in);\n  border-radius: calc(var(--rc) + 3px);\n}\n\n.yta-gear2:hover { color: var(--accent); background: var(--chip); }\n.yta-gear2.on { color: var(--accent); background: var(--chip); }\n.yta-gring { position: relative; display: grid; place-items: center; width: 24px; height: 24px; transition: transform .43s var(--spring); }\n.yta-gear2:hover .yta-gring { transform: rotate(60deg); }\n.yta-gring svg { animation: yta-spin360 14s linear infinite; }\n.yta-gear2:hover .yta-gring svg, .yta-gear2.on .yta-gring svg { animation-duration: 5s; }\n.yta-gdot { position: absolute; inset: -6px; border-radius: 50%; animation: yta-spin360 4.2s linear infinite; pointer-events: none; }\n.yta-gdot::before { content: \"\"; position: absolute; top: 0; left: 50%; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 8px 1px var(--accent); }\n.yta-gear2.press .yta-gring { animation: yta-gear-press .56s var(--ios); }\n@keyframes yta-spin360 { to { transform: rotate(360deg); } }\n@keyframes yta-gear-press { 0% { transform: scale(1) rotate(0); } 30% { transform: scale(.78) rotate(-40deg); } 100% { transform: scale(1) rotate(360deg); } }\n\n/* ---- Sozlamalar paneli: chapdan ohista sirpanib chiqadi ---- */\n.yta-scrim { position: absolute; inset: 0; z-index: 36; background: rgba(8, 8, 18, 0); -webkit-backdrop-filter: blur(0); backdrop-filter: blur(0); visibility: hidden; transition: background .3s var(--ease), visibility 0s .3s; }\n.yta-clip.drawer-open .yta-scrim { background: rgba(8, 8, 18, .46); visibility: visible; transition-delay: 0s; }\n.yta-sheet {\n  position: absolute; z-index: 38; inset: 0; width: 100%; display: flex; flex-direction: column; min-height: 0;\n  background: var(--bg); color: var(--fg); border-radius: 0;\n  transform: translateX(102%); visibility: hidden; transition: transform .36s var(--ios), visibility 0s .36s;\n}\n.yta-clip.drawer-open .yta-sheet { transform: none; visibility: visible; transition: transform .41s var(--ios), visibility 0s 0s; }\n.yta-sheethead { display: flex; align-items: center; justify-content: space-between; padding: 12px 10px 8px var(--padx); transition: box-shadow .35s ease; position: relative; z-index: 2; }\n.yta-sheet.scrolled .yta-sheethead { box-shadow: 0 12px 14px -12px rgba(0, 0, 0, .55); }\n.yta-sheettitle { display: flex; align-items: center; gap: 9px; font-size: 15px; font-weight: 700; letter-spacing: -.01em; }\n.yta-sheettitle svg { color: var(--accent); animation: yta-spin360 10s linear infinite; }\n.yta-sheetbody { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 10px var(--padx) 16px; scrollbar-width: thin; }\n.yta-sheetfoot { padding: 10px var(--padx) 14px; border-top: 1px solid var(--line); }\n@keyframes yta-in-right { from { opacity: 0; transform: translateX(22px); } to { opacity: 1; transform: none; } }\n\n.yta-x svg { transition: transform .34s var(--spring); }\n.yta-x:hover svg { transform: rotate(90deg); }\n\n/* ---- Yig'iluvchi bloklar ---- */\n.yta-collapse { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .31s var(--ios), opacity .25s ease; }\n.yta-collapse > div { overflow: hidden; min-height: 0; }\n.yta-collapse.shut { grid-template-rows: 0fr; opacity: 0; pointer-events: none; }\n.yta-chipgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding-bottom: 4px; }\n\n/* ---- Tugma biriktirish (klaviatura) ---- */\n.yta-keys { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }\n.yta-krow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border-radius: var(--rc); background: var(--surface); transition: background .25s ease; }\n.yta-klabel { flex: 1; min-width: 0; font-size: 13px; font-weight: 500; line-height: 1.25; }\n.yta-kctl { display: flex; align-items: center; gap: 8px; flex: none; }\n.yta-num { display: inline-flex; align-items: center; gap: 3px; height: 30px; padding: 0 8px; border: 1px solid var(--line); border-radius: 9px; background: var(--bg); color: var(--muted); font-size: 12px; transition: border-color .2s ease, box-shadow .3s ease; }\n.yta-num:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 25%, transparent); }\n.yta-num input { width: 46px; border: 0; background: none; color: var(--fg); font: inherit; font-weight: 600; text-align: right; outline: none; }\n.yta-keywrap { display: flex; align-items: center; gap: 4px; }\n.yta-keycap { min-width: 84px; height: 30px; padding: 0 10px; border: 1px solid var(--line); border-radius: 9px; background: var(--bg); color: var(--fg); cursor: pointer; font: 600 12px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; box-shadow: 0 2px 0 var(--line); }\n.yta-keycap.empty { color: var(--muted); font-weight: 500; }\n.yta-keycap.capturing { border-color: var(--accent); color: var(--accent); animation: yta-keyprobe 1.4s ease-in-out infinite; }\n@keyframes yta-keyprobe { 0%, 100% { border-color: var(--accent); } 50% { border-color: color-mix(in srgb, var(--accent) 35%, var(--line)); } }\n.yta-keyclear { width: 22px; height: 22px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: var(--surface); color: var(--muted); cursor: pointer; transition: transform .28s var(--spring), background .2s ease, color .2s ease; }\n.yta-keyclear:hover { background: var(--err-bg); color: var(--err-fg); transform: rotate(90deg); }\n\n/* ---- Suzuvchi tezlik tabloi ---- */\n#yta-hud, #yta-toast { --ios: cubic-bezier(.32, .72, 0, 1); --spring: cubic-bezier(.34, 1.28, .64, 1); --ease: cubic-bezier(.22, 1, .36, 1); }\n#yta-hud {\n  --hbg: rgba(22, 22, 30, .78); --hfg: #f3f3f8; --hmuted: rgba(255, 255, 255, .55); --hline: rgba(255, 255, 255, .14);\n  --hbtn: rgba(255, 255, 255, .08); --hbtnh: rgba(255, 255, 255, .16); --hshadow: 0 16px 44px rgba(0, 0, 0, .5), inset 0 1px 0 rgba(255, 255, 255, .08);\n  position: absolute; z-index: 2147482999;\n  opacity: 0; visibility: hidden; scale: .92; pointer-events: none; user-select: none; -webkit-user-select: none;\n  transition: opacity .34s var(--ease), scale .34s var(--spring), visibility 0s .34s;\n}\n#yta-hud * { box-sizing: border-box; }\n#yta-hud[data-where=\"page\"] { position: fixed; }\n#yta-hud.show { opacity: 1; visibility: visible; scale: 1; pointer-events: auto; transition-delay: 0s; }\n#yta-hud[data-hs=\"light\"] { --hbg: rgba(255, 255, 255, .86); --hfg: #16161c; --hmuted: rgba(0, 0, 0, .5); --hline: rgba(0, 0, 0, .1); --hbtn: rgba(0, 0, 0, .06); --hbtnh: rgba(0, 0, 0, .12); --hshadow: 0 14px 38px rgba(0, 0, 0, .24); }\n#yta-hud[data-hs=\"solid\"] { --hbg: var(--accent, #6c5ce7); --hfg: #fff; --hmuted: rgba(255, 255, 255, .78); --hline: rgba(255, 255, 255, .26); --hbtn: rgba(255, 255, 255, .18); --hbtnh: rgba(255, 255, 255, .3); --hshadow: 0 14px 38px color-mix(in srgb, var(--accent, #6c5ce7) 45%, transparent); }\n#yta-hud[data-hs=\"text\"] { --hbg: transparent; --hline: transparent; --hshadow: none; --hbtn: rgba(0, 0, 0, .35); --hbtnh: rgba(0, 0, 0, .5); }\n#yta-hud[data-hs=\"text\"] .yta-hud-box { -webkit-backdrop-filter: none; backdrop-filter: none; }\n#yta-hud[data-hs=\"text\"] .yta-hud-val { text-shadow: 0 2px 14px rgba(0, 0, 0, .85), 0 0 2px rgba(0, 0, 0, .6); }\n#yta-hud[data-hs=\"neon\"] { --hbg: rgba(10, 10, 20, .82); --hline: color-mix(in srgb, var(--accent, #8b7cff) 75%, transparent); --hshadow: 0 0 22px color-mix(in srgb, var(--accent, #8b7cff) 50%, transparent), inset 0 0 14px color-mix(in srgb, var(--accent, #8b7cff) 22%, transparent); }\n#yta-hud[data-hs=\"neon\"] .yta-hud-val { color: color-mix(in srgb, var(--accent, #8b7cff) 55%, #fff); text-shadow: 0 0 14px color-mix(in srgb, var(--accent, #8b7cff) 75%, transparent); }\n.yta-hud-box {\n  position: relative; zoom: var(--hs, 1); width: 252px; padding: 8px 10px 10px; border-radius: 18px; color: var(--hfg);\n  font: 13px/1.3 var(--hf, var(--ff, system-ui, -apple-system, \"Segoe UI\", sans-serif));\n  background: var(--hbg); border: 1px solid var(--hline); box-shadow: var(--hshadow);\n  -webkit-backdrop-filter: blur(20px) saturate(1.5); backdrop-filter: blur(20px) saturate(1.5);\n  transition: box-shadow .3s var(--ease), background-color .3s ease, border-radius .28s var(--ios), padding .28s var(--ios), width .28s var(--ios);\n}\n#yta-hud.dragging .yta-hud-box { box-shadow: 0 26px 60px rgba(0, 0, 0, .55), 0 0 0 1px color-mix(in srgb, var(--accent, #8b7cff) 60%, transparent); }\n#yta-hud.dragging { scale: 1.03; transition: scale .3s var(--spring); }\n.yta-hud-head { display: flex; align-items: center; gap: 4px; cursor: grab; }\n.yta-hud-head:active { cursor: grabbing; }\n.yta-hud-drag { display: grid; place-items: center; width: 22px; height: 28px; color: var(--hmuted); transition: width .25s var(--ios), opacity .3s ease; }\n.yta-hud-val { display: inline-flex; align-items: baseline; padding: .1em .22em; border: 0; border-radius: .3em; background: none; color: var(--hfg); cursor: text; font: 700 var(--hfs, 26px)/1 var(--hf, var(--ff, system-ui, -apple-system, \"Segoe UI\", sans-serif)); letter-spacing: -.02em; font-variant-numeric: tabular-nums lining-nums; font-feature-settings: \"tnum\" 1, \"lnum\" 1; transition: background .2s ease, transform .28s var(--spring); }\n.yta-hud-val:hover { background: var(--hbtn); }\n.yta-hud-val:active { transform: scale(.96); }\n.yta-n { display: inline-block; }\n.yta-xm { display: inline-block; margin-left: .05em; font-size: .8em; font-weight: 700; line-height: 1; transform: translateY(calc(var(--xdy, 0) * -1em)); }\n.yta-hud-val.tick .yta-n, #yta-toast.tick .yta-n { animation: yta-tick .34s var(--ease); }\n@keyframes yta-tick { from { transform: translateY(-.16em); opacity: .5; } to { transform: none; opacity: 1; } }\n.yta-hud-in { width: 5.2em; height: 1.8em; padding: 0 8px; border: 1px solid var(--accent, #8b7cff); border-radius: 8px; background: var(--hbtn); color: var(--hfg); font: 700 18px/1 var(--hf, system-ui); outline: none; }\n.yta-grow { flex: 1; }\n.yta-hib { display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--hmuted); cursor: pointer; transition: transform .28s var(--spring), background .2s ease, color .2s ease, opacity .3s ease; }\n.yta-hib:hover { background: var(--hbtnh); color: var(--hfg); }\n.yta-hib:active { transform: scale(.92); }\n.yta-hib.on { color: var(--accent, #8b7cff); }\n.yta-hib.st { display: none; }\n#yta-hud[data-mode=\"mini\"] .yta-hib.st { display: grid; }\n#yta-hud[data-mode=\"mini\"] .yta-hib.ed { display: none; }\n.yta-hud-row { display: flex; align-items: center; gap: 8px; max-height: 70px; margin-top: 8px; overflow: hidden; transition: max-height .31s var(--ios), opacity .3s ease, margin .31s var(--ios); }\n#yta-hud[data-mode=\"mini\"] .yta-hud-row, #yta-hud[data-mode=\"pill\"] .yta-hud-row { max-height: 0; margin-top: 0; opacity: 0; pointer-events: none; }\n#yta-hud[data-mode=\"mini\"] .yta-collapse, #yta-hud[data-mode=\"pill\"] .yta-collapse { grid-template-rows: 0fr; opacity: 0; pointer-events: none; }\n.yta-hud-row.act { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }\n.yta-hb { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; flex: none; min-height: 44px; padding: 5px 2px; border: 0; border-radius: 12px; background: var(--hbtn); color: var(--hfg); cursor: pointer; font: 600 12px/1 var(--hf, var(--ff, system-ui)); transition: transform .28s var(--spring), background .2s ease; }\n.yta-hb:hover { background: var(--hbtnh); }\n.yta-hb:active { transform: scale(.95); transition-duration: .09s; }\n.yta-hud-row:not(.act) .yta-hb { width: 34px; min-height: 34px; height: 34px; padding: 0; }\n.yta-hud-row:not(.act) .yta-hb span, .yta-hud-row:not(.act) .yta-hb kbd { display: none; }\n.yta-hb.cur { background: color-mix(in srgb, var(--accent, #8b7cff) 38%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #8b7cff) 70%, transparent); }\n.yta-hb kbd { min-height: 9px; color: var(--hmuted); font: 500 9.5px/1 ui-monospace, Menlo, Consolas, monospace; }\n.yta-hud-range { -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 6px; border-radius: 6px; outline: none; background: linear-gradient(90deg, var(--accent, #8b7cff) var(--p, 40%), var(--hbtnh) var(--p, 40%)); }\n.yta-hud-range::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #fff; box-shadow: 0 2px 8px rgba(0, 0, 0, .45); cursor: pointer; transition: transform .35s var(--spring); }\n.yta-hud-range:active::-webkit-slider-thumb { transform: scale(1.2); }\n.yta-hud-edit { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding-top: 10px; }\n.yta-hud-f { display: flex; flex-direction: column; gap: 4px; font-size: 10.5px; color: var(--hmuted); }\n#yta-hud .yta-num { background: var(--hbtn); border-color: var(--hline); color: var(--hmuted); }\n#yta-hud .yta-num input { width: 100%; color: var(--hfg); }\n#yta-hud .yta-collapse { transition: grid-template-rows .31s var(--ios), opacity .25s ease; }\n/* \"Faqat tezlik\": eng ixcham ko'rinish */\n#yta-hud[data-mode=\"pill\"] .yta-hud-box { width: auto; padding: calc(var(--hfs, 26px) * .2) calc(var(--hfs, 26px) * .42); border-radius: 999px; cursor: grab; }\n#yta-hud[data-mode=\"pill\"] .yta-hud-drag, #yta-hud[data-mode=\"pill\"] .yta-hud-head > :not(.yta-hud-val):not(.yta-hud-in) { display: none; }\n#yta-hud[data-mode=\"pill\"] .yta-hud-row, #yta-hud[data-mode=\"pill\"] .yta-collapse { display: none; }\n#yta-hud[data-mode=\"pill\"] .yta-hud-val { padding: 0; }\n#yta-hud[data-mode=\"pill\"] .yta-hud-val:hover { background: none; }\n/* O'lcham tutqichi */\n.yta-hud-rs { position: absolute; right: 3px; bottom: 3px; width: 16px; height: 16px; display: grid; place-items: center; color: var(--hmuted); cursor: nwse-resize; opacity: 0; touch-action: none; transition: opacity .25s ease; }\n.yta-hud-rs svg { transform: none; }\n#yta-hud:hover .yta-hud-rs, #yta-hud.resizing .yta-hud-rs { opacity: .75; }\n.yta-hud-rs:hover { opacity: 1 !important; color: var(--accent, #8b7cff); }\n#yta-hud.resizing, #yta-hud.resizing * { transition: none !important; }\n\n/* ---- Video ustidagi toast (tezlik / o'tkazish) ---- */\n#yta-toast {\n  position: absolute; left: 50%; top: 16%; z-index: 2147482998; translate: -50% 0; display: inline-flex; align-items: center; white-space: nowrap; padding: .3em .8em; border-radius: 999px; pointer-events: none; opacity: 0;\n  color: #fff; font: 700 26px/1.1 var(--hf, var(--ff, system-ui, -apple-system, \"Segoe UI\", sans-serif)); letter-spacing: -.02em; font-variant-numeric: tabular-nums lining-nums;\n  background: rgba(18, 18, 24, .8); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); border: 1px solid rgba(255, 255, 255, .16); box-shadow: 0 10px 30px rgba(0, 0, 0, .4);\n}\n#yta-toast[data-where=\"page\"] { position: fixed; top: 20%; }\n#yta-toast[data-kind=\"fwd\"], #yta-toast[data-kind=\"back\"] { background: color-mix(in srgb, var(--accent, #8b7cff) 55%, rgba(18, 18, 24, .85)); }\n#yta-toast.show { opacity: 1; animation: yta-toast .95s var(--ease) both; }\n@keyframes yta-toast { 0% { opacity: 0; transform: translateY(10px); scale: .85; } 16% { opacity: 1; transform: none; scale: 1.04; } 26% { scale: 1; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-6px); scale: .98; } }\n#yta-hud[data-anim=\"off\"], #yta-hud[data-anim=\"off\"] *, #yta-toast[data-anim=\"off\"] { animation: none !important; transition: none !important; }\n\n/* ---- Podsvetka: dinamik effektlar ---- */\n#yta-panel[data-glow=\"on\"][data-glow-mode=\"dynamic\"][data-busy=\"0\"][data-gstyle=\"orbit\"]::after { animation: yta-breathe var(--gper, 7s) ease-in-out infinite, yta-orbit 7s linear infinite; }\n#yta-panel[data-glow=\"on\"][data-glow-mode=\"dynamic\"][data-busy=\"0\"][data-gstyle=\"spectrum\"]::after { animation: yta-breathe var(--gper, 7s) ease-in-out infinite, yta-spectrum 22s linear infinite; }\n#yta-panel[data-glow=\"on\"][data-glow-mode=\"dynamic\"][data-gstyle=\"wave\"]::before {\n  content: \"\"; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none; z-index: -1;\n  box-shadow: 0 0 calc(54px * var(--gk)) 3px color-mix(in srgb, var(--glow-alt, #8b7cff) calc(var(--glow-lvl, .6) * var(--gk) * 48%), transparent);\n  animation: yta-breathe var(--gper, 7s) ease-in-out calc(var(--gper, 7s) / -2) infinite;\n}\n@keyframes yta-orbit {\n  0%, 100% { --ox: 0px; --oy: -17px; } 12.5% { --ox: 12px; --oy: -12px; } 25% { --ox: 17px; --oy: 0px; } 37.5% { --ox: 12px; --oy: 12px; }\n  50% { --ox: 0px; --oy: 17px; } 62.5% { --ox: -12px; --oy: 12px; } 75% { --ox: -17px; --oy: 0px; } 87.5% { --ox: -12px; --oy: -12px; }\n}\n@keyframes yta-spectrum { from { filter: hue-rotate(0deg); } to { filter: hue-rotate(360deg); } }\n\n/* ---- Mayda animatsiyalar ---- */\n.yta-send.ready { transform: scale(1.08); box-shadow: 0 6px 18px color-mix(in srgb, var(--accent) 45%, transparent); }\n.yta-stopi { fill: currentColor; }\n.yta-foot textarea { transition: border-color .25s ease, box-shadow .35s ease; }\n.yta-foot textarea:focus { box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 20%, transparent); }\n.yta-line { transition: background .2s ease, transform .25s var(--spring); }\n.yta-line:hover { transform: translateX(3px); }\n.yta-line:active { transform: scale(.985); transition-duration: .08s; }\n.yta-line.flash { animation: yta-flash .56s ease; }\n.yta-line.flash .yta-ts { animation: yta-popin .34s var(--spring) both; }\n@keyframes yta-flash { 0% { background: color-mix(in srgb, var(--accent) 34%, transparent); } 100% { background: transparent; } }\n.yta-globe.spin svg { animation: yta-spin360 .43s var(--ios); }\n.yta-ib.yta-globe:hover:not(:disabled) svg { animation: yta-tilt .34s ease; }\n@keyframes yta-tilt { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-12deg); } 60% { transform: rotate(10deg); } }\n.yta-title:hover svg { animation: yta-tilt .37s ease; }\n@keyframes yta-out { to { opacity: 0; transform: translateX(-26px) scale(.94); } }\n.yta-err.yta-enter { animation: yta-shake .37s var(--ios) both; }\n@keyframes yta-shake { 0% { opacity: 0; transform: translateX(-12px); } 25% { opacity: 1; transform: translateX(9px); } 50% { transform: translateX(-6px); } 75% { transform: translateX(3px); } 100% { opacity: 1; transform: none; } }\n.yta-retry { display: inline-flex; align-items: center; margin: 8px 0 0 10px; padding: 5px 12px; border: 0; border-radius: 999px; cursor: pointer; background: var(--accent); color: var(--accent-fg, #fff); font: 600 12px/1 inherit; }\n.yta-card { position: relative; }\n.yta-card::after { content: \"\u2713\"; position: absolute; top: 5px; right: 5px; width: 17px; height: 17px; display: grid; place-items: center; border-radius: 50%; background: var(--accent); color: var(--accent-fg, #fff); font-size: 10px; font-weight: 800; scale: 0; transition: scale .31s var(--spring); }\n.yta-card.on::after { scale: 1; }\n\n.yta-range input[type=\"range\"] { -webkit-appearance: none; appearance: none; height: 6px; border-radius: 6px; outline: none; accent-color: initial; background: linear-gradient(90deg, var(--accent) var(--p, 50%), var(--line) var(--p, 50%)); }\n.yta-range input[type=\"range\"]::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; border-radius: 50%; background: #fff; border: 1px solid rgba(0, 0, 0, .08); box-shadow: 0 2px 8px rgba(0, 0, 0, .3); cursor: pointer; transition: transform .24s var(--spring), box-shadow .25s ease; }\n.yta-range input[type=\"range\"]:active::-webkit-slider-thumb { transform: scale(1.2); box-shadow: 0 5px 14px rgba(0, 0, 0, .38); }\n.yta-wt { background: linear-gradient(90deg, var(--muted) 30%, var(--fg) 50%, var(--muted) 70%); background-size: 220% 100%; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: yta-shimmer 2.2s linear infinite; }\n@keyframes yta-shimmer { to { background-position: -220% 0; } }\n.yta-sizebadge { position: absolute; z-index: 30; left: 50%; top: 50%; translate: -50% -50%; padding: 6px 13px; border-radius: 999px; pointer-events: none; opacity: 0; scale: .85; background: rgba(15, 15, 22, .82); color: #fff; font: 600 13px/1 ui-monospace, Menlo, Consolas, monospace; transition: opacity .2s ease, scale .25s var(--spring); }\n.yta-sizebadge.show { opacity: 1; scale: 1; }\n\n/* ===================== v0.9.1: silliqlash ===================== */\n.yta-bubble.yta-enter { animation: yta-pop .31s var(--ease) both; }\n@keyframes yta-pop { from { opacity: 0; transform: translateY(10px) scale(.95); } to { opacity: 1; transform: none; } }\n.yta-blk { animation: yta-blk .28s var(--ease) both; }\n@keyframes yta-blk { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }\n@keyframes yta-in-fwd { from { opacity: 0; transform: translateX(24px); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }\n@keyframes yta-in-back { from { opacity: 0; transform: translateX(-24px); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }\n@keyframes yta-rise { from { opacity: 0; transform: translateY(14px) scale(.985); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }\n@keyframes yta-in-right { from { opacity: 0; transform: translateX(22px); filter: blur(3px); } to { opacity: 1; transform: none; filter: none; } }\n/* Sozlamalar ochilganda asosiy oyna biroz chuqurlashadi (iOS parallaks) */\n.yta-head, .yta-tabrow, .yta-sub, .yta-body, .yta-foot { transition: transform .41s var(--ios), filter .41s var(--ios), box-shadow .35s ease; }\n.yta-clip.drawer-open > .yta-head, .yta-clip.drawer-open > .yta-tabrow, .yta-clip.drawer-open > .yta-sub, .yta-clip.drawer-open > .yta-body, .yta-clip.drawer-open > .yta-foot { transform: translateX(-18px) scale(.985); filter: brightness(.88); }\n/* Yozish nuqtalari */\n.yta-wait { display: flex; align-items: center; gap: 8px; }\n.yta-dots { display: inline-flex; align-items: center; gap: 4px; height: 16px; padding: 0 2px; }\n.yta-dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--muted); animation: yta-dot 1.2s ease-in-out infinite; }\n.yta-dots i:nth-child(2) { animation-delay: .15s; }\n.yta-dots i:nth-child(3) { animation-delay: .3s; }\n@keyframes yta-dot { 0%, 60%, 100% { transform: translateY(0); opacity: .4; } 30% { transform: translateY(-4px); opacity: 1; } }\n/* Rejim izohi */\n.yta-modewrap { flex: 0 0 100%; min-width: 0; }\n.yta-modewrap .yta-modes { width: 100%; }\n.yta-modehint { min-height: 16px; padding: 5px 4px 0; color: var(--muted); font-size: 11.5px; line-height: 1.3; }\n.yta-modehint.swap { animation: yta-hint .26s var(--ease); }\n@keyframes yta-hint { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }\n/* Qo'shimcha hover/fokus */\n#yta-panel button:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 70%, transparent); outline-offset: 2px; }\n.yta-tabs button:hover:not(.on) { color: var(--fg); }\n.yta-chipq:hover { transform: translateY(-1px); }\n.yta-primary:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }\n/* Yumshoq daraja: overshootsiz, bezaksiz */\n#yta-panel[data-anim=\"soft\"], #yta-hud[data-anim=\"soft\"], #yta-btn[data-anim=\"soft\"], #yta-toast[data-anim=\"soft\"] { --spring: cubic-bezier(.22, 1, .36, 1); }\n#yta-panel[data-anim=\"soft\"] .yta-gdot, #yta-panel[data-anim=\"soft\"] .yta-gring svg, #yta-panel[data-anim=\"soft\"] .yta-wt, #yta-panel[data-anim=\"soft\"] .yta-sheettitle svg { animation: none; }\n#yta-panel[data-anim=\"soft\"] .yta-err.yta-enter { animation: yta-pop .3s var(--ease) both; }\n#yta-panel[data-anim=\"soft\"] .yta-line:hover { transform: none; }\n#yta-panel[data-anim=\"soft\"] .yta-clip.drawer-open > * { filter: none; }\n\n/* ===================== v1.0: akkordeon sozlamalar ===================== */\n.yta-grp {\n  margin: 0 0 10px; border: 1px solid var(--line); border-radius: var(--rb); background: var(--surface); overflow: hidden;\n  transition: border-color .35s var(--ease), box-shadow .28s var(--ease), background-color .3s ease;\n}\n.yta-clip.drawer-open .yta-grp { animation: yta-in-right .37s var(--ease) both; animation-delay: calc(var(--gi, 0) * 30ms + 50ms); }\n.yta-grp.open { border-color: color-mix(in srgb, var(--accent) 48%, var(--line)); box-shadow: 0 10px 26px -16px color-mix(in srgb, var(--accent) 65%, transparent); }\n.yta-grph { display: flex; align-items: center; gap: 12px; width: 100%; padding: 11px 12px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background-color .25s ease, transform .28s var(--spring); }\n.yta-grph:hover { background: color-mix(in srgb, var(--fg) 5%, transparent); }\n.yta-grph:active { transform: scale(.992); transition-duration: .08s; }\n.yta-gico { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: calc(var(--rc) - 1px); color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, transparent); transition: transform .34s var(--spring), background-color .3s ease, color .3s ease; }\n.yta-grp.open .yta-gico { transform: scale(1.06) rotate(-5deg); background: var(--accent); color: var(--accent-fg, #fff); }\n.yta-gtx { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }\n.yta-gt { font-size: 14px; font-weight: 700; letter-spacing: -.01em; }\n.yta-gs { overflow: hidden; color: var(--muted); font-size: 11.5px; text-overflow: ellipsis; white-space: nowrap; }\n.yta-gch { flex: none; color: var(--muted); transition: transform .34s var(--spring), color .25s ease; }\n.yta-grp.open .yta-gch { transform: rotate(180deg); color: var(--accent); }\n.yta-gbody { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .37s var(--ios); }\n.yta-grp.open .yta-gbody { grid-template-rows: 1fr; }\n.yta-gin { min-height: 0; overflow: hidden; padding: 0 12px; opacity: 0; transition: opacity .35s ease; }\n.yta-grp.open .yta-gin { opacity: 1; transition-delay: .08s; }\n.yta-gpad { padding: 2px 0 14px; }\n.yta-grp .yta-sec { margin-top: 12px; }\n.yta-grp .yta-sec:first-child { margin-top: 4px; }\n.yta-grp.open .yta-sec { animation: yta-rise .34s var(--ease) both; animation-delay: calc(var(--i, 0) * 38ms + 110ms); }\n.yta-colwrap { display: flex; flex-direction: column; gap: 10px; }\n.yta-colwrap .yta-auto { align-self: flex-start; padding: 6px 12px; }\n/* uslubga mos bo'limlar */\n\n#yta-panel[data-anim=\"soft\"] .yta-grp.open .yta-gico { transform: none; }\n\n.yta-bubble.stream[data-fix]::before { content: attr(data-fix); display: flex; width: fit-content; margin: 0 0 8px; padding: 3px 10px; border-radius: 999px; color: var(--accent); background: color-mix(in srgb, var(--accent) 14%, transparent); font-size: 11px; font-weight: 600; animation: yta-fixpulse 1.6s ease-in-out infinite; }\n.yta-bubble.stream[data-fix] > :not(.yta-caret) { opacity: .6; transition: opacity .3s ease; }\n@keyframes yta-fixpulse { 0%, 100% { opacity: .6; } 50% { opacity: 1; } }\n/* Ochilishda tarkib ketma-ket paydo bo'ladi, yopilganda ikonka \"yutib\" oladi */\n#yta-btn.gulp { animation: yta-gulp .37s var(--spring); }\n@keyframes yta-gulp { 0% { transform: scale(1); } 32% { transform: scale(1.24); } 62% { transform: scale(.94); } 100% { transform: scale(1); } }\n/* ===================== Ulanish (API kalit) yo'riqnomasi ===================== */\n.yta-onb { display: flex; flex-direction: column; gap: 14px; padding: 4px 2px 10px; }\n.yta-onb-hero { display: flex; align-items: flex-start; gap: 12px; }\n.yta-onb-ic { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; color: var(--accent-fg, #fff); background: linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 55%, #22d3ee)); box-shadow: 0 8px 20px -8px var(--accent); animation: yta-popin .5s var(--spring) both; }\n.yta-onb-title { font-size: 16px; font-weight: 800; line-height: 1.2; letter-spacing: -.01em; }\n.yta-onb-sub { margin-top: 4px; color: var(--muted); font-size: 12.5px; line-height: 1.45; }\n.yta-onb-steps { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }\n.yta-onb-step { display: flex; gap: 10px; padding: 11px 12px; border: 1px solid var(--line); border-radius: var(--rb); background: var(--surface); animation: yta-rise .4s var(--ease) both; animation-delay: calc(var(--i, 1) * 60ms); }\n.yta-onb-n { flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; color: var(--accent-fg, #fff); background: var(--accent); font-size: 12px; font-weight: 800; }\n.yta-onb-sb { display: flex; flex: 1; flex-direction: column; gap: 9px; min-width: 0; }\n.yta-onb-st { font-size: 13px; line-height: 1.4; }\n.yta-onb-open { display: inline-flex; align-items: center; gap: 8px; align-self: flex-start; }\n.yta-onb-row { display: flex; flex-wrap: wrap; gap: 8px; }\n.yta-onb-row .yta-onb-in { flex: 1 1 100%; }\n.yta-onb-in { flex: 1; min-width: 0; height: 38px; padding: 0 11px; border: 1px solid var(--line); border-radius: var(--rc); outline: none; background: var(--bg); color: var(--fg); font: 12.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; transition: border-color .2s ease, box-shadow .3s ease; }\n.yta-onb-in:focus { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 25%, transparent); }\n.yta-onb-paste { display: inline-flex; flex: none; align-items: center; gap: 6px; height: 38px; padding: 0 12px; border: 1px solid var(--line); border-radius: var(--rc); background: var(--surface); color: var(--fg); cursor: pointer; font: 600 12.5px/1 inherit; transition: transform .3s var(--spring), background-color .2s ease; }\n.yta-onb-paste:hover { background: color-mix(in srgb, var(--accent) 12%, var(--surface)); }\n.yta-onb-paste:active { transform: scale(.95); }\n.yta-onb-status { display: flex; align-items: center; gap: 8px; min-height: 22px; font-size: 12.5px; line-height: 1.4; }\n.yta-onb-status[data-s=\"error\"] { color: var(--err-fg); }\n.yta-onb-status[data-s=\"ok\"] { color: #22a06b; font-weight: 700; }\n.yta-onb-why { color: var(--muted); font-size: 12px; }\n.yta-onb-why summary { cursor: pointer; }\n.yta-onb-why p { margin: 6px 0 0; line-height: 1.45; }\n.yta-onb-cancel { align-self: flex-start; padding: 0; border: 0; background: none; color: var(--muted); cursor: pointer; font: inherit; text-decoration: underline; }\n.yta-conn { padding: 9px 12px; border-radius: var(--rc); background: color-mix(in srgb, var(--accent) 12%, transparent); font-size: 13px; font-weight: 600; }\n.yta-conn[data-m=\"none\"] { background: var(--err-bg); color: var(--err-fg); }\n\n/* ===================== v2.0: Yangi aqlli imkoniyatlar ===================== */\n/* ---- Q&A asboblar qatori + keng kiritish maydoni ---- */\n.yta-toolbar { flex: 0 0 100%; display: flex; align-items: center; gap: 6px; }\n.yta-toolbar .yta-tb { position: relative; width: 32px; height: 30px; border-radius: var(--rc); background: var(--surface); box-shadow: var(--sh-raise); }\n.yta-toolbar .yta-tb.on { background: var(--chip); color: var(--accent); }\n.yta-composer { flex: 0 0 100%; display: flex; align-items: flex-end; gap: 6px; }\n\n/* ---- Ko'p kadrli Vision tasmasi ---- */\n.yta-frames { flex: 0 0 100%; display: flex; gap: 7px; overflow-x: auto; padding: 2px 0; scrollbar-width: none; }\n.yta-frames::-webkit-scrollbar { display: none; }\n.yta-fthumb { position: relative; flex: none; width: 72px; height: 42px; border-radius: var(--rc); overflow: hidden; border: 1px solid var(--line); background: #000; }\n.yta-fthumb img { width: 100%; height: 100%; object-fit: cover; display: block; }\n.yta-fts { position: absolute; left: 3px; bottom: 2px; padding: 1px 4px; border-radius: 4px; background: rgba(0, 0, 0, .74); color: #fff; font: 600 9.5px/1.1 ui-monospace, Menlo, Consolas, monospace; }\n.yta-frm { position: absolute; top: 2px; right: 2px; width: 16px; height: 16px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: rgba(0, 0, 0, .72); color: #fff; cursor: pointer; }\n.yta-frm:hover { background: #dc2626; }\n\n/* ---- Aqlli davomiy savollar (Follow-up chips) ---- */\n.yta-followups { display: flex; flex-wrap: wrap; gap: 6px; margin-top: -2px; }\n.yta-fchip {\n  text-align: left; padding: 6px 11px; border: 1px solid var(--line); border-radius: 999px;\n  background: var(--surface); color: var(--fg); cursor: pointer; font-size: 12px; line-height: 1.3;\n  transition: transform .22s var(--spring), background-color .2s ease, border-color .2s ease, color .2s ease;\n}\n.yta-fchip:hover { background: var(--chip); border-color: transparent; color: var(--chip-fg); transform: translateY(-1px); }\n.yta-fchip:active { transform: scale(.96); }\n\n/* ---- Matn tabida jonli qidiruv, joriy qator va CC tugmasi ---- */\n.yta-tsearch { display: flex; align-items: center; gap: 6px; padding-bottom: 2px; }\n.yta-tsbox { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 9px; border: 1px solid var(--line); border-radius: var(--rc); background: var(--surface); color: var(--muted); }\n.yta-tsbox:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent); }\n.yta-tsin { flex: 1; min-width: 0; border: 0; background: none; color: var(--fg); font-size: 12.5px; outline: none; }\n.yta-tsin::placeholder { color: var(--muted); }\n.yta-tscnt { font: 600 11px/1 ui-monospace, Menlo, Consolas, monospace; color: var(--accent); }\n.yta-tsclr { width: 18px; height: 18px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: color-mix(in srgb, var(--fg) 10%, transparent); color: var(--fg); cursor: pointer; }\n.yta-tsb { position: relative; width: 32px; height: 32px; background: var(--surface); }\n.yta-tsb.on { background: var(--chip); color: var(--accent); }\n.yta-ccbadge { position: absolute; top: 2px; right: 2px; min-width: 13px; height: 13px; padding: 0 3px; border-radius: 999px; background: var(--accent); color: var(--accent-fg, #fff); font: 700 9px/13px system-ui, sans-serif; text-align: center; pointer-events: none; }\n.yta-mark { padding: 0 2px; border-radius: 3px; background: color-mix(in srgb, var(--accent) 32%, transparent); color: inherit; }\n.yta-line.cur { background: color-mix(in srgb, var(--accent) 14%, transparent); box-shadow: inset 3px 0 0 var(--accent); }\n\n/* ---- Belgilab so'rash (\"Tushuntir\") suzuvchi tugmasi ---- */\n.yta-selpop {\n  position: absolute; z-index: 15; transform: translate(-50%, 0) scale(.9);\n  display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 11px;\n  border: 0; border-radius: 999px; cursor: pointer;\n  background: var(--accent); color: var(--accent-fg, #fff); font: 600 12px/1 var(--ff);\n  box-shadow: 0 8px 22px rgba(0, 0, 0, .35);\n  opacity: 0; visibility: hidden; pointer-events: none;\n  transition: opacity .16s ease, transform .22s var(--spring), visibility 0s .16s;\n}\n.yta-selpop.show { opacity: 1; visibility: visible; pointer-events: auto; transform: translate(-50%, 0) scale(1); transition-delay: 0s; }\n.yta-selpop:hover { filter: brightness(1.08); }\n\n/* ---- Video ustidagi jonli ikki tilli tarjima subtitri (#yta-cap) + Yarimshaffof til kapsulasi (#yta-capbar) ---- */\n#yta-cap {\n  position: absolute; left: 50%; bottom: var(--cap-bottom, 11%); z-index: 2147482997; transform: translateX(-50%);\n  max-width: min(var(--cap-maxw, 78%), 920px); padding: 7px 15px; border-radius: var(--cap-rad, 12px);\n  background: rgba(12, 14, 20, var(--cap-bgop, .72)); -webkit-backdrop-filter: blur(var(--cap-blur, 10px)); backdrop-filter: blur(var(--cap-blur, 10px));\n  border: 1px solid rgba(255, 255, 255, .14); box-shadow: 0 8px 26px rgba(0, 0, 0, .42);\n  color: var(--cap-fg, #ffffff); text-align: center; pointer-events: none; user-select: none;\n  font-family: var(--cap-ff, var(--ff, Roboto, \"Segoe UI\", system-ui, sans-serif));\n  opacity: 0; visibility: hidden; transition: opacity .16s ease, visibility 0s .16s;\n}\n#yta-cap[data-where=\"page\"] { position: fixed; bottom: max(76px, var(--cap-bottom, 11%)); }\n#yta-cap.show { opacity: 1; visibility: visible; transition-delay: 0s; }\n#yta-cap.lookup { pointer-events: auto; }\n#yta-cap[data-cstyle=\"dark\"] { background: rgba(6, 7, 11, var(--cap-bgop, .86)); -webkit-backdrop-filter: none; backdrop-filter: none; border-color: rgba(255, 255, 255, .08); }\n#yta-cap[data-cstyle=\"outline\"] { background: transparent !important; border-color: transparent !important; box-shadow: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; padding: 3px 8px; }\n#yta-cap[data-cstyle=\"outline\"] .yta-cap-tr, #yta-cap[data-cstyle=\"outline\"] .yta-cap-orig { text-shadow: 0 2px 6px rgba(0,0,0,.95), 0 0 2px rgba(0,0,0,.98), 1px 1px 0 rgba(0,0,0,.95), -1px -1px 0 rgba(0,0,0,.95); }\n#yta-cap[data-cstyle=\"cinema\"] { background: linear-gradient(180deg, rgba(10, 10, 14, calc(var(--cap-bgop, .72) * .85)), rgba(4, 4, 8, var(--cap-bgop, .72))); border-radius: 6px; border: 0; border-bottom: 2px solid color-mix(in srgb, var(--accent, #60cdff) 70%, transparent); letter-spacing: .015em; }\n#yta-cap[data-cstyle=\"light\"] { background: rgba(248, 250, 252, var(--cap-bgop, .86)); color: var(--cap-fg, #0f172a); border-color: rgba(15, 23, 42, .14); box-shadow: 0 8px 24px rgba(0, 0, 0, .2); }\n#yta-cap[data-cstyle=\"light\"] .yta-cap-tr { text-shadow: none; }\n#yta-cap[data-cstyle=\"light\"] .yta-cap-orig { color: rgba(15, 23, 42, .68); }\n.yta-cap-tr {\n  font-size: var(--cap-fs, 18px); font-weight: var(--cap-fw, 600); line-height: 1.36;\n  text-shadow: 0 1px 4px rgba(0, 0, 0, .75);\n  display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden;\n}\n#yta-cap[data-lines=\"2\"] .yta-cap-tr { -webkit-line-clamp: 2; }\n#yta-cap[data-lines=\"3\"] .yta-cap-tr { -webkit-line-clamp: 3; }\n#yta-cap[data-lines=\"4\"] .yta-cap-tr { -webkit-line-clamp: 4; }\n.yta-cap-orig {\n  margin-top: 4px; font-size: max(11px, calc(var(--cap-fs, 18px) * .76)); color: rgba(255, 255, 255, .76); line-height: 1.3;\n  display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; -webkit-line-clamp: 2;\n}\n\n/* ---- Videodagi yarimshaffof subtitr til kapsulasi (#yta-capbar) ---- */\n#yta-capbar {\n  position: absolute; left: 50%; top: 14px; z-index: 2147482998; transform: translateX(-50%);\n  display: none; align-items: center; gap: 3px; padding: 4px 7px; border-radius: 999px;\n  background: rgba(14, 16, 24, .54); -webkit-backdrop-filter: blur(12px) saturate(140%); backdrop-filter: blur(12px) saturate(140%);\n  border: 1px solid rgba(255, 255, 255, .16); box-shadow: 0 6px 22px rgba(0, 0, 0, .34);\n  color: rgba(255, 255, 255, .92); font: 600 11.5px/1 var(--ff, Roboto, \"Segoe UI\", system-ui, sans-serif);\n  user-select: none; opacity: .55; transition: opacity .2s ease, background-color .2s ease, transform .2s ease;\n}\n#yta-capbar[data-where=\"page\"] { position: fixed; top: 68px; }\n#yta-capbar.show { display: inline-flex; }\n#yta-capbar:hover, #yta-capbar.busy { opacity: 1; background: rgba(14, 16, 24, .82); }\n.html5-video-player.ytp-autohide #yta-capbar:not(:hover):not(.busy) { opacity: .24; }\n.yta-cb-tag { display: inline-flex; align-items: center; gap: 4px; padding: 0 5px 0 3px; color: rgba(255, 255, 255, .72); font-size: 11px; }\n.yta-cb-sep { width: 1px; height: 14px; background: rgba(255, 255, 255, .18); margin: 0 2px; flex: none; }\n.yta-cb-btn {\n  display: inline-flex; align-items: center; justify-content: center; height: 22px; min-width: 26px; padding: 0 7px;\n  border: 0; border-radius: 999px; background: transparent; color: rgba(255, 255, 255, .8);\n  font: 600 11px/1 inherit; cursor: pointer; transition: background-color .15s ease, color .15s ease;\n}\n.yta-cb-btn:hover { background: rgba(255, 255, 255, .14); color: #fff; }\n.yta-cb-btn.on { background: var(--accent, #60cdff); color: var(--accent-fg, #071926); font-weight: 700; }\n.yta-cb-btn.ic { width: 22px; min-width: 22px; padding: 0; font-size: 12px; }\n.yta-cb-prog { font: 600 10.5px/1 ui-monospace, Menlo, Consolas, monospace; color: var(--accent, #60cdff); padding: 0 4px; }\n.yta-cb-prog:empty { display: none; }\n\n/* ---- HUD ichidagi A-B takrorlash (Loop) qatori ---- */\n.yta-hud-loop {\n  display: none; align-items: center; gap: 6px; margin-top: 7px; padding: 4px 8px;\n  border-radius: 10px; background: color-mix(in srgb, var(--accent, #8b7cff) 26%, transparent);\n  border: 1px solid color-mix(in srgb, var(--accent, #8b7cff) 55%, transparent);\n  font: 600 11.5px/1 ui-monospace, Menlo, Consolas, monospace; color: var(--hfg);\n}\n.yta-hud-loop.show { display: flex; }\n.yta-hud-looptxt { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.yta-hib.lpx { width: 20px; height: 20px; border-radius: 6px; }\n#yta-hud[data-mode=\"pill\"] .yta-hud-loop { display: none; }\n\n/* ===================== v2.1: Jadval, kod nusxalash, tahrirlash, trek tanlash ===================== */\n.yta-codewrap { margin: 8px 0; border-radius: var(--rc); overflow: hidden; border: 1px solid var(--line); background: color-mix(in srgb, var(--fg) 6%, var(--bg)); }\n.yta-codehead { display: flex; align-items: center; justify-content: space-between; padding: 4px 8px 4px 11px; border-bottom: 1px solid var(--line); background: color-mix(in srgb, var(--fg) 6%, transparent); }\n.yta-codelang { font: 600 10.5px/1 ui-monospace, Menlo, Consolas, monospace; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }\n.yta-codecopy { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 5px; background: none; color: var(--muted); cursor: pointer; }\n.yta-codecopy:hover { background: color-mix(in srgb, var(--fg) 10%, transparent); color: var(--fg); }\n.yta-codewrap .yta-code { margin: 0; border: 0; border-radius: 0; background: none; }\n\n.yta-tablewrap { margin: 8px 0; overflow-x: auto; border: 1px solid var(--line); border-radius: var(--rc); scrollbar-width: thin; }\n.yta-table { width: 100%; border-collapse: collapse; font-size: 12.5px; line-height: 1.4; }\n.yta-table th, .yta-table td { padding: 6px 9px; border-bottom: 1px solid var(--line); border-right: 1px solid var(--line); text-align: left; vertical-align: top; }\n.yta-table th:last-child, .yta-table td:last-child { border-right: 0; }\n.yta-table tr:last-child td { border-bottom: 0; }\n.yta-table thead th { background: color-mix(in srgb, var(--accent) 12%, var(--surface)); font-weight: 700; white-space: nowrap; }\n.yta-table tbody tr:nth-child(even) td { background: color-mix(in srgb, var(--fg) 3%, transparent); }\n\n.yta-bubble.user { position: relative; }\n.yta-utxt { white-space: pre-wrap; }\n.yta-uedit {\n  position: absolute; left: -28px; top: 50%; transform: translateY(-50%);\n  width: 22px; height: 22px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%;\n  background: var(--surface); color: var(--muted); cursor: pointer; opacity: 0;\n  box-shadow: 0 2px 6px rgba(0, 0, 0, .18); transition: opacity .15s ease, color .15s ease, background .15s ease;\n}\n.yta-bubble.user:hover .yta-uedit, .yta-uedit:focus-visible { opacity: 1; }\n.yta-uedit:hover { color: var(--accent); background: var(--bg); }\n.yta-edbox { display: flex; flex-direction: column; gap: 6px; min-width: 210px; }\n.yta-edin { width: 100%; padding: 6px 8px; border: 1px solid rgba(255, 255, 255, .35); border-radius: 6px; background: rgba(0, 0, 0, .18); color: inherit; font: inherit; resize: vertical; outline: none; }\n.yta-edrow { display: flex; justify-content: flex-end; gap: 6px; }\n.yta-edok, .yta-edno { padding: 4px 10px; border: 0; border-radius: 6px; font: 600 11.5px/1.2 inherit; cursor: pointer; }\n.yta-edno { background: rgba(255, 255, 255, .18); color: inherit; }\n.yta-edok { background: var(--bg); color: var(--fg); }\n\n.yta-tracksel { max-width: 108px; height: 32px; padding: 0 6px; border: 1px solid var(--line); border-radius: var(--rc); background: var(--surface); color: var(--fg); font: 500 11.5px/1 var(--ff); outline: none; cursor: pointer; }\n.yta-tracksel:focus { border-color: var(--accent); }\n.yta-bkrow { display: flex; gap: 8px; }\n.yta-bkrow .yta-wide { margin-top: 0; flex: 1; }\n\n/* ===================== v2.2: Ichki yangilanish (Update) ===================== */\n.yta-ver { font: inherit; background: none; border: 1px solid transparent; border-radius: 6px; padding: 1px 6px; color: var(--muted); cursor: pointer; transition: background .15s ease, color .15s ease, border-color .15s ease; }\n.yta-ver:hover { background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); }\n.yta-ver.has-upd { background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); border-color: color-mix(in srgb, var(--accent) 45%, transparent); font-weight: 700; }\n\n.yta-updbanner {\n  display: none; align-items: center; gap: 8px; margin: 8px 14px 0; padding: 8px 10px 8px 12px;\n  border-radius: var(--rc); border: 1px solid color-mix(in srgb, var(--accent) 42%, transparent);\n  background: color-mix(in srgb, var(--accent) 12%, var(--surface)); color: var(--fg); font-size: 12.5px; line-height: 1.3;\n}\n.yta-updbanner.show { display: flex; }\n.yta-updtxt { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.yta-updbtn {\n  padding: 5px 10px; border: 0; border-radius: 7px; background: var(--accent); color: #fff;\n  font: 600 11.5px/1 var(--ff); cursor: pointer; white-space: nowrap;\n}\n.yta-updbtn:hover { filter: brightness(1.08); }\n.yta-updx {\n  width: 22px; height: 22px; padding: 0; border: 0; border-radius: 6px; background: none;\n  color: var(--muted); font-size: 16px; line-height: 1; cursor: pointer; display: grid; place-items: center;\n}\n.yta-updx:hover { background: color-mix(in srgb, var(--fg) 10%, transparent); color: var(--fg); }\n\n.yta-updstatus { font-size: 12.5px; line-height: 1.45; color: var(--fg); }\n.yta-updstatus.ok { color: #16a34a; }\n.yta-updstatus.warn { color: var(--accent); font-weight: 600; }\n.yta-updstatus.err { color: #dc2626; }\n.yta-updnotes {\n  margin-top: 8px; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line);\n  background: color-mix(in srgb, var(--fg) 4%, var(--bg)); font-size: 12px; line-height: 1.45;\n  white-space: pre-wrap; max-height: 130px; overflow-y: auto;\n}\n.yta-updrow { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }\n.yta-updrow .yta-wide { margin-top: 0; flex: 1; min-width: 110px; }\n.yta-wide.primary { background: var(--accent); border-color: transparent; color: #fff; font-weight: 600; }\n.yta-wide.primary:hover { filter: brightness(1.08); }\n\n/* ===================== v3.0: Model/Token, AI subtitr, Word lookup, Crop, Voice/TTS, SponsorBlock, Library ===================== */\n.yta-hact { display: flex; align-items: center; gap: 2px; }\n.yta-mbar {\n  display: flex; align-items: center; justify-content: space-between; gap: 8px;\n  margin-bottom: 6px; padding: 0 2px;\n}\n.yta-msel {\n  max-width: 58%; height: 26px; padding: 0 7px; border: 1px solid var(--line); border-radius: 7px;\n  background: var(--surface); color: var(--fg); font: 500 11px/1 ui-monospace, Menlo, Consolas, monospace;\n  outline: none; cursor: pointer;\n}\n.yta-msel:focus { border-color: var(--accent); }\n.yta-usagepill {\n  font: 500 10.5px/1 ui-monospace, Menlo, Consolas, monospace; color: var(--muted);\n  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;\n}\n\n.yta-inlinebtn {\n  display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px;\n  border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--line)); border-radius: 6px;\n  background: color-mix(in srgb, var(--accent) 12%, var(--surface)); color: var(--fg);\n  font: 600 11.5px/1.2 var(--ff); cursor: pointer; transition: background .15s ease, color .15s ease;\n}\n.yta-inlinebtn:hover { background: var(--accent); color: #fff; border-color: transparent; }\n.yta-inlinebtn.on { background: var(--accent); color: #fff; border-color: transparent; }\n.yta-inlinebtn.danger { border-color: rgba(220, 38, 38, .35); color: #ef4444; background: rgba(220, 38, 38, .08); }\n.yta-inlinebtn.danger:hover { background: #dc2626; color: #fff; }\n.yta-aisubbtn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; margin-top: 8px; }\n.yta-aisubbar {\n  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;\n  margin: 0 0 8px; padding: 7px 10px; border-radius: var(--rc);\n  border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--line));\n  background: color-mix(in srgb, var(--accent) 10%, var(--surface)); font-size: 12px;\n}\n.yta-aisubtag { font-weight: 600; color: var(--accent); }\n\n.yta-pinbar {\n  display: flex; align-items: center; gap: 6px; margin-bottom: 6px; padding: 5px 8px;\n  border-radius: var(--rc); border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--line));\n  background: color-mix(in srgb, var(--accent) 10%, var(--surface)); font-size: 11.5px;\n}\n.yta-pintxt { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--fg); font-weight: 500; }\n.yta-pinact {\n  padding: 3px 8px; border: 0; border-radius: 6px; background: var(--accent); color: #fff;\n  font: 600 11px/1.2 var(--ff); cursor: pointer; white-space: nowrap;\n}\n.yta-pinact:hover { filter: brightness(1.08); }\n\n.yta-presetpop {\n  display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; padding: 7px;\n  border-radius: var(--rc); border: 1px solid var(--line); background: var(--surface);\n}\n.yta-pitem {\n  padding: 4px 9px; border: 1px solid var(--line); border-radius: 99px;\n  background: var(--bg); color: var(--fg); font: 500 11.5px/1.2 var(--ff); cursor: pointer;\n}\n.yta-pitem:hover { border-color: var(--accent); color: var(--accent); }\n.yta-chipcp { border-style: dashed; }\n\n.yta-mic.on { color: #ef4444 !important; background: rgba(239, 68, 68, .16) !important; animation: yta-micpulse 1.1s ease-in-out infinite; }\n@keyframes yta-micpulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, .45); } 50% { box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); } }\n.yta-tts.on { color: var(--accent) !important; background: color-mix(in srgb, var(--accent) 18%, transparent) !important; }\n\n.yta-styleta {\n  width: 100%; padding: 8px 10px; border: 1px solid var(--line); border-radius: var(--rc);\n  background: var(--surface); color: var(--fg); font: 12.5px/1.45 var(--ff); resize: vertical; outline: none; box-sizing: border-box;\n}\n.yta-styleta:focus { border-color: var(--accent); }\n.yta-cpwrap { display: flex; flex-direction: column; gap: 7px; }\n.yta-cplist { display: flex; flex-direction: column; gap: 6px; }\n.yta-cpitem {\n  display: flex; align-items: flex-start; gap: 6px; padding: 7px 9px;\n  border: 1px solid var(--line); border-radius: 8px; background: var(--surface);\n}\n.yta-cpinf { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 12px; }\n.yta-cpinf span { color: var(--muted); font-size: 11px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }\n.yta-cpdel { width: 22px; height: 22px; flex-shrink: 0; }\n.yta-cpin {\n  width: 100%; height: 32px; padding: 0 10px; border: 1px solid var(--line); border-radius: var(--rc);\n  background: var(--surface); color: var(--fg); font: 12.5px/1 var(--ff); outline: none; box-sizing: border-box;\n}\n.yta-cpin:focus { border-color: var(--accent); }\n\n/* Kutubxona & Belgilar paneli (.yta-lib) */\n.yta-lib {\n  position: absolute; inset: 0; z-index: 39; display: flex; flex-direction: column;\n  background: var(--bg); transform: translateX(100%); visibility: hidden;\n  transition: transform .36s var(--ios), visibility 0s linear .36s;\n}\n.yta-clip.lib-open .yta-scrim { background: rgba(8, 8, 18, .46); visibility: visible; transition-delay: 0s; }\n.yta-clip.lib-open .yta-lib { transform: none; visibility: visible; transition: transform .38s var(--ios), visibility 0s; }\n.yta-lib .yta-sheettitle svg { animation: none; }\n.yta-libbody { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 10px var(--padx) 16px; display: flex; flex-direction: column; gap: 10px; scrollbar-width: thin; }\n.yta-libtabs { display: flex; gap: 6px; }\n.yta-libtab {\n  flex: 1; height: 32px; border: 1px solid var(--line); border-radius: var(--rc);\n  background: var(--surface); color: var(--muted); font: 600 12.5px/1 var(--ff); cursor: pointer;\n}\n.yta-libtab.on { background: var(--accent); border-color: transparent; color: #fff; }\n.yta-bmadd { display: flex; gap: 6px; }\n.yta-bmadd .yta-cpin { flex: 1; }\n.yta-liblist { display: flex; flex-direction: column; gap: 8px; }\n.yta-libcard {\n  padding: 9px 11px; border: 1px solid var(--line); border-radius: var(--rc);\n  background: var(--surface); display: flex; flex-direction: column; gap: 5px;\n}\n.yta-libtop { display: flex; align-items: center; gap: 6px; }\n.yta-libname {\n  flex: 1; min-width: 0; font-size: 13px; font-weight: 600; color: var(--fg); text-decoration: none;\n  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;\n}\na.yta-libname:hover { color: var(--accent); text-decoration: underline; }\n.yta-libmeta { font-size: 11.5px; color: var(--muted); }\n.yta-libsub { font-size: 12px; line-height: 1.4; color: var(--fg); white-space: pre-wrap; }\n.yta-libacts { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 2px; }\n\n/* Interaktiv subtitr so'zlari + suzuvchi tarjima kartochkasi (#yta-wpop) */\n#yta-cap.lookup .yta-cword { pointer-events: auto; cursor: pointer; border-radius: 4px; padding: 0 2px; transition: background .12s ease, color .12s ease; }\n#yta-cap.lookup .yta-cword:hover { background: rgba(139, 124, 255, .45); color: #fff; text-decoration: underline; }\n#yta-wpop {\n  position: fixed; z-index: 2147483400; transform: translate(-50%, -100%);\n  width: min(300px, 88vw); padding: 10px 12px; border-radius: 12px;\n  background: rgba(20, 21, 28, .96); color: #f4f4f8; border: 1px solid rgba(255, 255, 255, .16);\n  box-shadow: 0 14px 40px rgba(0, 0, 0, .55); backdrop-filter: blur(12px);\n  font: 12.5px/1.45 Roboto, \"Segoe UI\", system-ui, sans-serif;\n  opacity: 0; visibility: hidden; pointer-events: none; transition: opacity .15s ease;\n}\n#yta-wpop.show { opacity: 1; visibility: visible; pointer-events: auto; }\n.yta-wph { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; }\n.yta-wpw { flex: 1; font-size: 14px; color: #a79bff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.yta-wpb {\n  width: 24px; height: 24px; border: 0; border-radius: 6px; background: rgba(255, 255, 255, .1);\n  color: #fff; cursor: pointer; display: grid; place-items: center; font-size: 15px; padding: 0;\n}\n.yta-wpb:hover { background: rgba(139, 124, 255, .4); }\n.yta-wpbdy { white-space: pre-wrap; color: #ececf4; }\n.yta-wpbdy.mut { color: #a1a1b0; }\n\n/* Video ustida qirqim (Region Crop) */\n#yta-crop-ov {\n  position: fixed; z-index: 2147483350; cursor: crosshair;\n  background: rgba(8, 10, 20, .38); border: 2px dashed rgba(139, 124, 255, .85); box-sizing: border-box;\n}\n.yta-crophint {\n  position: absolute; top: 10px; left: 50%; transform: translateX(-50%);\n  padding: 5px 12px; border-radius: 99px; background: rgba(15, 16, 24, .88); color: #fff;\n  font: 600 12px/1.2 Roboto, system-ui, sans-serif; pointer-events: none; white-space: nowrap;\n}\n.yta-cropbox {\n  display: none; position: absolute; border: 2px solid #8b7cff;\n  background: rgba(139, 124, 255, .18); box-shadow: 0 0 0 9999px rgba(0, 0, 0, .35); pointer-events: none;\n}\n\n/* SponsorBlock timeline belgilari va o'tkazish tugmasi */\n.yta-sb-mark {\n  position: absolute; top: 0; bottom: 0; z-index: 36; opacity: .82; pointer-events: none; border-radius: 1px;\n}\n.yta-sbskip {\n  position: absolute; right: 16px; bottom: 76px; z-index: 2100;\n  padding: 8px 14px; border: 1px solid rgba(255, 255, 255, .25); border-radius: 10px;\n  background: rgba(20, 22, 30, .9); color: #fff; font: 600 13px/1 Roboto, system-ui, sans-serif;\n  cursor: pointer; box-shadow: 0 8px 24px rgba(0, 0, 0, .45); backdrop-filter: blur(8px);\n  display: none;\n}\n.yta-sbskip.show { display: inline-flex; align-items: center; gap: 6px; }\n.yta-sbskip:hover { background: #6d5ce8; border-color: transparent; }\n.yta-tundo {\n  margin-left: 8px; padding: 3px 9px; border: 1px solid rgba(255, 255, 255, .38); border-radius: 6px;\n  background: rgba(255, 255, 255, .16); color: #fff; font: 600 12px/1.2 inherit; cursor: pointer; pointer-events: auto;\n}\n.yta-tundo:hover { background: rgba(255, 255, 255, .3); }\n#yta-toast.show:has(.yta-tundo) { animation: none; opacity: 1; pointer-events: auto; }\n\n/* Animatsiyalarni o'chirish */\n#yta-panel[data-anim=\"off\"], #yta-panel[data-anim=\"off\"] *, #yta-btn[data-anim=\"off\"],\n#yta-panel[data-anim=\"off\"]::before, #yta-panel[data-anim=\"off\"]::after, #yta-panel[data-anim=\"off\"] *::before, #yta-panel[data-anim=\"off\"] *::after { animation: none !important; transition: none !important; }\n@media (prefers-reduced-motion: reduce) {\n  #yta-panel, #yta-panel * { animation-duration: .01ms !important; transition-duration: .01ms !important; }\n  .yta-spin line { animation-duration: .62s !important; }\n}\n@media (prefers-reduced-motion: reduce) {\n  #yta-panel::after, #yta-panel .yta-clip::before, #yta-panel .yta-clip::after, #yta-panel .yta-head::after { animation: none !important; }\n}\n\n/* Chat one-click refinement chips (v8.0) */\n.yta-refrow { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; padding-top: 6px; border-top: 1px dashed var(--line); }\n.yta-refchip { padding: 3px 8px; border: 1px solid var(--line); border-radius: 99px; background: transparent; color: var(--muted); font: 600 11px/1.2 var(--ff); cursor: pointer; transition: border-color .14s ease, color .14s ease, background .14s ease; }\n.yta-refchip:hover { border-color: var(--accent); color: var(--chip-fg); background: var(--chip); }\n\n\n/* ==========================================================================\n   YT Assistant v6.0 \u2014 15 GENUINELY DISTINCT UI/UX ARCHITECTURES (D01\u2013D15)\n   Har bir uslub o'zining HAQIQIY fazoviy topologiyasi, navigatsiya joylashuvi,\n   komponent anatomiyasi, materiali, tipografiyasi va interaktiv fizikasiga ega!\n   ========================================================================== */\n\n/* ---- Umumiy v6.0 baza ---- */\n#yta-panel {\n  --row-h: 36px;\n  --on-accent: #ffffff;\n  --accent-fg: var(--on-accent);\n  --mono-ff: \"Cascadia Mono\", ui-monospace, Menlo, Consolas, monospace;\n  --serif-ff: Georgia, \"Times New Roman\", serif;\n  --mx: 50%;\n  --my: 18%;\n}\n#yta-panel[data-style] { --accent-fg: var(--on-accent); }\n#yta-panel[data-style] .yta-updbtn,\n#yta-panel[data-style] .yta-wide.primary,\n#yta-panel[data-style] .yta-pinact,\n#yta-panel[data-style] .yta-libtab.on,\n#yta-panel[data-style] .yta-inlinebtn.on,\n#yta-panel[data-style] .yta-inlinebtn:hover,\n#yta-panel[data-style] .yta-grp.open .yta-gico,\n#yta-panel[data-style] .yta-ccbadge,\n#yta-panel[data-style] .yta-selpop,\n#yta-panel[data-style] .yta-onb-ic,\n#yta-panel[data-style] .yta-onb-n { color: var(--on-accent); }\n\n/* Silliq, har uslubga mos nozik scrollbarlar (Chromium + Firefox) */\n#yta-panel, #yta-panel * { scrollbar-color: color-mix(in srgb, var(--fg) 26%, transparent) transparent; }\n#yta-panel ::-webkit-scrollbar { width: 6px; height: 6px; }\n#yta-panel ::-webkit-scrollbar-track { background: transparent; }\n#yta-panel ::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--fg) 24%, transparent); border-radius: 99px; }\n#yta-panel ::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--accent) 55%, transparent); }\n\n#yta-panel .yta-ts, #yta-panel .yta-usagepill, #yta-panel .yta-ver,\n#yta-panel .yta-mval, #yta-panel .yta-mtltime, #yta-panel .yta-chidx { font-variant-numeric: tabular-nums; }\n#yta-panel .yta-clip { display: flex; flex-direction: column; }\n\n/* Tab tugma ichki elementlari (sukut: gorizontal matnli tab) */\n.yta-tabs button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }\n.yta-tico, .yta-tkey { display: none; flex: none; align-items: center; justify-content: center; }\n.yta-tlbl { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n\n/* ---- Uslubga xos arxitekturaviy xrom tasmasi (.yta-chromebar) ---- */\n.yta-chromebar {\n  display: none; align-items: center; justify-content: space-between; gap: 8px;\n  padding: 5px var(--padx); font: 600 10px/1.2 var(--mono-ff); letter-spacing: .07em;\n  text-transform: uppercase; user-select: none; flex: none;\n}\n.yta-cbleft { display: flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.yta-cbdot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); flex: none; }\n.yta-cbdot2 { display: none; width: 6px; height: 6px; border-radius: 50%; background: #F59E0B; flex: none; }\n.yta-cbspark { width: 42px; height: 12px; display: none; flex: none; }\n.yta-cbmid { display: none; color: var(--muted); white-space: nowrap; }\n.yta-cbright { color: var(--muted); white-space: nowrap; }\n\n/* ---- Ixcham Rejim + Til yuqori qatori (Sozlamalar -> Ko'rinish) ---- */\n.yta-uibartop { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; flex-wrap: wrap; }\n.yta-uicol { display: flex; flex-direction: column; gap: 6px; }\n.yta-uicol .yta-sl { margin-bottom: 0; }\n.yta-uicol .yta-seg button { min-width: 40px; height: 28px; padding: 0 9px; font-size: 11.5px; }\n\n/* ---- Zamonaviy Q&A Hero kartochkasi + Prompt Grid + Pill Rail ---- */\n.yta-hero {\n  position: relative; padding: 13px 14px; border-radius: var(--r);\n  border: 1px solid var(--line); background: var(--surface);\n  display: flex; flex-direction: column; gap: 8px; overflow: hidden;\n}\n.yta-herotop { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }\n.yta-herobadge {\n  display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: 99px;\n  background: var(--chip); color: var(--chip-fg); font: 700 11px/1.2 var(--ff);\n}\n.yta-eq { display: inline-flex; align-items: flex-end; gap: 2px; height: 10px; }\n.yta-eq i { display: block; width: 2px; border-radius: 1px; background: currentColor; animation: yta-eqb 1.1s ease-in-out infinite; }\n.yta-eq i:nth-child(1) { height: 5px; animation-delay: 0s; }\n.yta-eq i:nth-child(2) { height: 10px; animation-delay: .2s; }\n.yta-eq i:nth-child(3) { height: 7px; animation-delay: .4s; }\n@keyframes yta-eqb { 0%, 100% { transform: scaleY(.45); } 50% { transform: scaleY(1); } }\n.yta-herosrc { font: 600 10px/1 var(--mono-ff); color: var(--muted); }\n.yta-herotitle {\n  font-size: 14px; font-weight: 700; line-height: 1.3; letter-spacing: -.015em; color: var(--fg);\n  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;\n}\n.yta-heroacts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }\n.yta-herobtn {\n  display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: var(--rc);\n  border: 1px solid var(--line); background: var(--bg); color: var(--fg);\n  font: 600 11.5px/1.1 var(--ff); cursor: pointer; transition: transform .15s ease, border-color .15s ease, background .15s ease;\n}\n.yta-herobtn:hover { border-color: var(--accent); transform: translateY(-1px); }\n.yta-herobtn.pri { background: var(--accent); color: var(--on-accent); border-color: transparent; }\n.yta-herobtn svg, .yta-cppill svg, .yta-pillbtn svg { flex: none; }\n\n.yta-chips { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }\n.yta-chipq {\n  position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 6px;\n  min-height: 64px; padding: 10px 11px !important; text-align: left;\n  border: 1px solid var(--line); border-radius: var(--rb); background: var(--surface); color: var(--fg);\n  font: 600 12px/1.32 var(--ff); cursor: pointer; overflow: hidden;\n  transition: transform .18s var(--ease), border-color .18s ease, background .18s ease, box-shadow .18s ease, color .18s ease;\n}\n.yta-chipq:hover { border-color: var(--accent); transform: translateY(-2px); background: color-mix(in srgb, var(--accent) 10%, var(--surface)); color: var(--fg); }\n.yta-chhead { display: flex; align-items: center; justify-content: space-between; gap: 4px; width: 100%; }\n.yta-chidx { font: 700 10px/1 var(--mono-ff); color: var(--muted); opacity: .78; }\n.yta-charr { font-size: 12px; color: var(--accent); opacity: .45; transition: transform .18s ease, opacity .18s ease; }\n.yta-chipq:hover .yta-charr { opacity: 1; transform: translateX(3px); }\n.yta-chtxt { display: block; color: inherit; }\n\n.yta-cprow { display: flex; gap: 6px; overflow-x: auto; padding: 2px 0 4px; scrollbar-width: none; }\n.yta-cprow::-webkit-scrollbar { display: none; }\n.yta-cppill {\n  flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 6px 10px; border-radius: 99px; border: 1px solid var(--line);\n  background: transparent; color: var(--muted); font: 600 11px/1.1 var(--ff); cursor: pointer;\n  transition: background .15s ease, color .15s ease, border-color .15s ease, box-shadow .15s ease;\n}\n.yta-cppill:hover { border-color: var(--accent); color: var(--fg); background: var(--chip); }\n\n/* ---- Yagona Zamonaviy AI Composer Kartasi (.yta-compbox) ---- */\n.yta-foot { display: flex; flex-direction: column; align-items: stretch; gap: 7px; padding: 8px 12px 10px !important; border-top: 1px solid var(--line); }\n.yta-foot .yta-primary { flex: none; min-height: 40px; height: 40px; width: 100%; }\n.yta-compbox {\n  display: flex; flex-direction: column; border-radius: calc(var(--rc) + 4px);\n  border: 1px solid var(--line); background: var(--surface);\n  transition: border-color .18s ease, box-shadow .18s ease;\n}\n.yta-compbox:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent); }\n.yta-compbox textarea {\n  width: 100%; min-height: 38px; max-height: 140px; padding: 9px 11px 4px; border: 0 !important;\n  background: transparent !important; box-shadow: none !important; color: var(--fg);\n  font: 13px/1.38 var(--ff); resize: none; outline: none;\n}\n.yta-compbar { display: flex; align-items: center; gap: 3px; padding: 3px 6px 6px 7px; }\n.yta-pillbtn {\n  display: inline-flex; align-items: center; gap: 4px; height: 25px; padding: 0 8px;\n  border: 1px solid var(--line); border-radius: 99px; background: var(--bg); color: var(--fg);\n  font: 600 11px/1 var(--ff); cursor: pointer; white-space: nowrap; flex: none;\n  transition: border-color .15s ease, background .15s ease;\n}\n.yta-pillbtn:hover { border-color: var(--accent); }\n.yta-pillbtn.on { background: var(--chip); color: var(--chip-fg); border-color: color-mix(in srgb, var(--accent) 45%, transparent); }\n.yta-msel-mini {\n  flex: 1 1 60px; min-width: 0; max-width: 122px; height: 25px; padding: 0 5px;\n  border: 1px solid var(--line); border-radius: 99px; background: var(--bg); color: var(--muted);\n  font: 600 10px/1 var(--mono-ff); outline: none; cursor: pointer; overflow: hidden; text-overflow: ellipsis;\n}\n.yta-msel-mini:focus, .yta-msel-mini:hover { border-color: var(--accent); color: var(--fg); }\n.yta-cib {\n  display: inline-flex; align-items: center; justify-content: center; position: relative;\n  width: 26px; height: 26px; padding: 0; border: 0; border-radius: 7px;\n  background: transparent; color: var(--muted); cursor: pointer; flex: none;\n  transition: background .14s ease, color .14s ease;\n}\n.yta-cib:hover:not(:disabled) { background: color-mix(in srgb, var(--fg) 10%, transparent); color: var(--fg); }\n.yta-cib.on { color: var(--accent); background: var(--chip); }\n.yta-cib:disabled { opacity: .35; cursor: default; }\n.yta-compbox .yta-send { width: 28px; height: 28px; border-radius: 8px; margin-left: auto; flex: none; }\n.yta-morepop {\n  display: flex; flex-wrap: wrap; gap: 5px; padding: 7px; border-radius: var(--rc);\n  border: 1px solid var(--line); background: var(--bg); box-shadow: 0 8px 24px rgba(0, 0, 0, .25);\n}\n.yta-morepop .yta-pillbtn { height: 27px; padding: 0 9px; font-size: 11px; }\n.yta-footmeta { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 3px; font: 500 10px/1 var(--mono-ff); color: var(--muted); }\n\n/* ---- Qo'shiq / LRCLIB qo'lda qidirish ---- */\n.yta-lrcform { display: flex; gap: 6px; margin-top: 8px; }\n.yta-lrcform input {\n  flex: 1; min-width: 0; height: 34px; padding: 0 10px; border: 1px solid var(--line);\n  border-radius: var(--rc); background: var(--surface); color: var(--fg); font: 12.5px/1 var(--ff); outline: none;\n}\n.yta-lrcform input:focus { border-color: var(--accent); }\n.yta-lrcform button { flex: none; height: 34px; padding: 0 12px; border: 0; border-radius: var(--rc); background: var(--accent); color: var(--on-accent); font: 600 12px/1 var(--ff); cursor: pointer; }\n.yta-birow { display: flex; align-items: center; gap: 7px; margin-top: 8px; font-size: 12px; color: var(--muted); cursor: pointer; user-select: none; }\n.yta-birow input { accent-color: var(--accent); }\n\n/* ---- Mini-Timeline + hover tooltip ---- */\n.yta-minitl {\n  display: none; align-items: center; gap: 8px; padding: 5px var(--padx);\n  border-bottom: 1px solid var(--line); background: color-mix(in srgb, var(--surface) 45%, transparent); flex: none;\n}\n.yta-minitl.show { display: flex; }\n.yta-mtltrack { position: relative; flex: 1; height: 7px; border-radius: 99px; cursor: pointer; background: color-mix(in srgb, var(--fg) 14%, transparent); overflow: visible; }\n.yta-mtlprog { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 99px; background: var(--accent); pointer-events: none; }\n.yta-mtlsb { position: absolute; top: 0; bottom: 0; border-radius: 2px; opacity: .82; pointer-events: none; }\n.yta-mtlchap { position: absolute; top: -1px; bottom: -1px; width: 2px; background: var(--bg); opacity: .9; pointer-events: none; }\n.yta-mtlbm { position: absolute; top: -3px; width: 6px; height: 13px; margin-left: -3px; border-radius: 3px; background: #f59e0b; border: 1px solid var(--bg); cursor: pointer; z-index: 3; }\n.yta-mtltip {\n  position: absolute; bottom: 14px; transform: translateX(-50%); padding: 2px 7px; border-radius: 5px;\n  background: var(--fg); color: var(--bg); font: 700 10px/1.3 var(--mono-ff); white-space: nowrap;\n  pointer-events: none; opacity: 0; transition: opacity .12s ease; z-index: 6;\n}\n.yta-mtltrack:hover .yta-mtltip.has { opacity: 1; }\n.yta-mtltime { font: 600 10px/1 var(--mono-ff); color: var(--muted); white-space: nowrap; }\n\n/* ---- Tahlil metrika kartalari ---- */\n.yta-ametrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 0 0 11px; }\n.yta-acard { position: relative; padding: 10px 12px; border-radius: var(--rc); border: 1px solid var(--line); background: var(--surface); display: flex; flex-direction: column; gap: 4px; }\n.yta-albl { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }\n.yta-mval { font-size: 13.5px; font-weight: 700; color: var(--fg); line-height: 1.25; }\n.yta-musicpill {\n  display: inline-flex; align-items: center; gap: 6px; margin-bottom: 8px; padding: 5px 11px;\n  border-radius: 99px; background: var(--chip); border: 1px solid color-mix(in srgb, var(--accent) 42%, transparent);\n  color: var(--chip-fg); font-size: 12px; font-weight: 600;\n}\n\n/* ==========================================================================\n   UMUMIY CHAP YON PANEL (LEFT-RAIL) CSS GRID TOPOLOGIYASI\n   D05 (HUD 58px) \u00b7 D08 (Linear 112px) \u00b7 D09 (Win11 94px) \u00b7 D11 (CAD 106px)\n   ========================================================================== */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-clip,\n#yta-panel[data-style=\"linear\"] .yta-clip,\n#yta-panel[data-style=\"fluent-2\"] .yta-clip,\n#yta-panel[data-style=\"cad-engineering\"] .yta-clip {\n  display: grid;\n  grid-template-columns: var(--rail-w, 102px) minmax(0, 1fr);\n  grid-template-rows: auto auto auto minmax(0, 1fr) auto;\n  grid-template-areas:\n    \"chrome chrome\"\n    \"head   head\"\n    \"rail   tl\"\n    \"rail   main\"\n    \"footbar footbar\";\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-head,\n#yta-panel[data-style=\"linear\"] .yta-head,\n#yta-panel[data-style=\"fluent-2\"] .yta-head,\n#yta-panel[data-style=\"cad-engineering\"] .yta-head { grid-area: head; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabrow,\n#yta-panel[data-style=\"linear\"] .yta-tabrow,\n#yta-panel[data-style=\"fluent-2\"] .yta-tabrow,\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabrow {\n  grid-area: rail; flex-direction: column; justify-content: space-between; align-items: stretch;\n  gap: 8px; margin: 0; padding: 8px 6px 10px; min-height: 0; overflow: hidden;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabs,\n#yta-panel[data-style=\"linear\"] .yta-tabs,\n#yta-panel[data-style=\"fluent-2\"] .yta-tabs,\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabs {\n  flex-direction: column; flex: 0 0 auto; gap: 3px; background: none; border: 0; padding: 0; box-shadow: none;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"linear\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"fluent-2\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabs .yta-thumb { display: none !important; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-minitl,\n#yta-panel[data-style=\"linear\"] .yta-minitl,\n#yta-panel[data-style=\"fluent-2\"] .yta-minitl,\n#yta-panel[data-style=\"cad-engineering\"] .yta-minitl { grid-area: tl; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-main,\n#yta-panel[data-style=\"linear\"] .yta-main,\n#yta-panel[data-style=\"fluent-2\"] .yta-main,\n#yta-panel[data-style=\"cad-engineering\"] .yta-main { grid-area: main; min-width: 0; min-height: 0; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-gear2,\n#yta-panel[data-style=\"linear\"] .yta-gear2,\n#yta-panel[data-style=\"fluent-2\"] .yta-gear2,\n#yta-panel[data-style=\"cad-engineering\"] .yta-gear2 { width: 100%; height: 34px; min-height: 34px; margin-top: auto; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-compbar,\n#yta-panel[data-style=\"linear\"] .yta-compbar,\n#yta-panel[data-style=\"fluent-2\"] .yta-compbar,\n#yta-panel[data-style=\"cad-engineering\"] .yta-compbar { gap: 2px; padding: 3px 5px 5px; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-msel-mini,\n#yta-panel[data-style=\"linear\"] .yta-msel-mini,\n#yta-panel[data-style=\"fluent-2\"] .yta-msel-mini,\n#yta-panel[data-style=\"cad-engineering\"] .yta-msel-mini { max-width: 78px; font-size: 9.5px; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-cib,\n#yta-panel[data-style=\"linear\"] .yta-cib,\n#yta-panel[data-style=\"fluent-2\"] .yta-cib,\n#yta-panel[data-style=\"cad-engineering\"] .yta-cib { width: 24px; height: 24px; }\n\n/* ==========================================================================\n   15 TA NOYOB ARXITEKTURAVIY UI/UX USLUBI (D01\u2013D15)\n   ========================================================================== */\n\n/* D01\u2013D16 live in modular src/styles/themes/d01..d16.css (Chapters 1, 2 & 3) */\n\n/* ===================== JONLI USLUBLAR STUDIYASI (Floating Non-Blocking Bottom Switcher!) ===================== */\n.yta-studio {\n  position: absolute; left: 8px; right: 8px; bottom: 8px; z-index: 34;\n  display: none; flex-direction: column; gap: 6px; padding: 9px 10px;\n  border-radius: 14px; background: rgba(12, 16, 26, .93); color: #F4F6FA;\n  border: 1px solid rgba(255, 255, 255, .2);\n  box-shadow: 0 18px 46px rgba(0, 0, 0, .58), inset 0 1px 0 rgba(255, 255, 255, .14);\n  -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px);\n}\n.yta-studio.open { display: flex; }\n.yta-clip.studio-open .yta-foot { padding-bottom: 118px !important; }\n.yta-sttop { display: flex; align-items: center; gap: 6px; }\n.yta-stnav {\n  width: 24px; height: 24px; border: 1px solid rgba(255, 255, 255, .16); border-radius: 7px;\n  background: rgba(255, 255, 255, .07); color: #FFFFFF; font-size: 10px; cursor: pointer; flex: none;\n  display: grid; place-items: center;\n}\n.yta-stnav:hover { background: rgba(255, 255, 255, .18); }\n.yta-stinfo { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; font-size: 12px; }\n.yta-stcode { font: 700 10px/1 var(--mono-ff); padding: 3px 5px; border-radius: 4px; background: var(--accent); color: var(--on-accent); flex: none; }\n.yta-stname { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #FFFFFF; }\n.yta-stbadge { font: 600 9.5px/1 var(--mono-ff); padding: 2px 6px; border-radius: 99px; border: 1px solid rgba(255, 255, 255, .2); color: #C8D4E6; flex: none; }\n.yta-stx { width: 24px; height: 24px; border: 0; border-radius: 7px; background: transparent; color: #A8B6C8; font-size: 16px; cursor: pointer; display: grid; place-items: center; flex: none; }\n.yta-stx:hover { background: rgba(255, 255, 255, .14); color: #FFFFFF; }\n.yta-strail { display: flex; gap: 5px; overflow-x: auto; padding: 2px 0; scrollbar-width: none; }\n.yta-strail::-webkit-scrollbar { display: none; }\n.yta-stchip {\n  flex: none; display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 8px;\n  border-radius: 99px; border: 1px solid rgba(255, 255, 255, .16); background: rgba(255, 255, 255, .06);\n  color: #D2DCEB; font: 700 10px/1 var(--mono-ff); cursor: pointer;\n  transition: background .14s ease, border-color .14s ease, transform .14s ease;\n}\n.yta-stchip:hover { background: rgba(255, 255, 255, .16); color: #FFFFFF; }\n.yta-stchip.on { background: #FFFFFF; color: #0B1220; border-color: #FFFFFF; }\n.yta-stchip.committed:not(.on) { border-style: dashed; border-color: rgba(255, 255, 255, .45); }\n.yta-stdot { width: 8px; height: 8px; border-radius: 50%; flex: none; }\n.yta-stact { display: flex; align-items: center; gap: 6px; }\n.yta-stbtn {\n  height: 26px; padding: 0 10px; border-radius: 7px; border: 1px solid rgba(255, 255, 255, .2);\n  background: rgba(255, 255, 255, .08); color: #F4F6FA; font: 600 11px/1 var(--ff); cursor: pointer; white-space: nowrap;\n}\n.yta-stbtn:hover:not(:disabled) { background: rgba(255, 255, 255, .18); }\n.yta-stbtn.pri { background: var(--accent); color: var(--on-accent); border-color: transparent; font-weight: 700; }\n.yta-stbtn:disabled { opacity: .4; cursor: default; }\n\n/* ===================== Yengil rejim (effects=\"reduced\") & Kam harakat ===================== */\n#yta-panel[data-effects=\"reduced\"],\n#yta-panel[data-effects=\"reduced\"] .yta-sheet,\n#yta-panel[data-effects=\"reduced\"] .yta-lib {\n  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;\n  box-shadow: 0 8px 24px rgba(0, 0, 0, .28) !important;\n}\n#yta-panel[data-motion=\"reduced\"], #yta-panel[data-motion=\"reduced\"] * {\n  animation-duration: .01ms !important; transition-duration: .01ms !important;\n}\n@media (forced-colors: active) {\n  #yta-panel, #yta-panel .yta-grp, #yta-panel .yta-gcard, #yta-panel .yta-acard, #yta-panel .yta-hero {\n    border: 1px solid CanvasText !important; background: Canvas !important; color: CanvasText !important;\n  }\n  #yta-panel button:focus-visible, #yta-panel .yta-gcard:focus-visible { outline: 2px solid Highlight !important; }\n}\n#yta-panel button:focus-visible, #yta-panel select:focus-visible, #yta-panel input:focus-visible, #yta-panel textarea:focus-visible {\n  outline: 2px solid var(--accent); outline-offset: 2px;\n}\n#yta-panel .yta-compbox textarea:focus-visible { outline: none; }\n\n/* ===================== 15-Uslub Studio Galereyasi (Nomlar 100% to'liq o'qiladi!) ===================== */\n.yta-galgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(172px, 1fr)); gap: 10px; margin-top: 8px; }\n.yta-gcard {\n  display: flex; flex-direction: column; gap: 6px; padding: 8px; text-align: left;\n  border: 1.5px solid var(--line); border-radius: 12px; background: var(--surface);\n  color: var(--fg); cursor: pointer; position: relative;\n  transition: border-color .16s ease, transform .16s ease, box-shadow .16s ease;\n}\n.yta-gcard:hover { border-color: color-mix(in srgb, var(--accent) 70%, var(--line)); transform: translateY(-2px); }\n.yta-gcard.active { border-color: var(--accent); box-shadow: 0 0 0 1.5px var(--accent); }\n.yta-gcard.previewing { border-style: dashed; border-color: var(--accent); }\n.yta-gthumb { position: relative; width: 100%; border-radius: 7px; overflow: hidden; }\n.yta-gmini { width: 100%; height: auto; display: block; border-radius: 7px; border: 1px solid rgba(128, 128, 128, .22); }\n.yta-ghead { display: flex; align-items: center; gap: 5px; font-size: 12px; line-height: 1.2; }\n.yta-gcode { font: 700 9.5px/1 var(--mono-ff); padding: 2px 5px; border-radius: 4px; background: var(--chip); color: var(--chip-fg); flex-shrink: 0; }\n.yta-gname { font-weight: 700; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.yta-gtag {\n  position: absolute; left: 6px; bottom: 6px;\n  font: 700 8.5px/1 var(--mono-ff); padding: 3px 6px; border-radius: 4px;\n  background: rgba(8, 12, 20, .78); color: #F1F5F9; border: 1px solid rgba(255, 255, 255, .2);\n  backdrop-filter: blur(4px);\n}\n.yta-gbadge {\n  position: absolute; top: 6px; right: 6px;\n  font: 700 9.5px/1 var(--ff); padding: 3px 7px; border-radius: 99px;\n  background: var(--accent); color: var(--on-accent); box-shadow: 0 2px 8px rgba(0, 0, 0, .35);\n}\n.yta-gdesc { font-size: 11px; line-height: 1.35; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\n\n.yta-prevbar {\n  display: none; align-items: center; gap: 6px; flex-wrap: wrap;\n  padding: 9px 12px; border-top: 1px solid var(--line);\n  background: color-mix(in srgb, var(--accent) 14%, var(--surface)); font-size: 12px;\n}\n.yta-prevbar.show { display: flex; }\n.yta-prevtxt { flex: 1; min-width: 110px; font-weight: 600; color: var(--fg); }\n.yta-prevbar button { padding: 6px 10px; border-radius: 7px; font: 600 11px/1.1 var(--ff); cursor: pointer; border: 1px solid var(--line); background: var(--bg); color: var(--fg); }\n.yta-prevbar button.apply { background: var(--accent); color: var(--on-accent); border-color: transparent; }\n\n/* ===================== Karaoke, Split-View va Buyruqlar palitrasi ===================== */\n#yta-cap.karaoke { max-width: min(var(--cap-maxw, 84%), 860px); }\n#yta-cap.karaoke .yta-cap-tr { font-size: calc(var(--cap-fs, 18px) + 2px); font-weight: 700; text-shadow: 0 2px 10px rgba(0, 0, 0, .85); }\n.yta-cap-next { margin-top: 4px; font-size: max(11px, calc(var(--cap-fs, 18px) * .74)); line-height: 1.3; color: rgba(255, 255, 255, .64); font-weight: 500; text-shadow: 0 1px 6px rgba(0, 0, 0, .75); display: none; }\n#yta-cap.karaoke .yta-cap-next.has { display: block; }\n\n.yta-splitcol { display: none; }\n.yta-main { display: flex; flex: 1; min-height: 0; width: 100%; flex-direction: column; overflow: hidden; }\n.yta-maincol { display: flex; flex-direction: column; flex: 1; width: 100%; min-width: 0; min-height: 0; }\n#yta-panel.wide-split .yta-main { flex-direction: row; }\n#yta-panel.wide-split .yta-splitcol {\n  display: flex; flex-direction: column; width: 40%; min-width: 240px; max-width: 460px;\n  border-right: 1px solid var(--line); overflow-y: auto; padding: 10px 12px;\n  background: color-mix(in srgb, var(--surface) 45%, transparent); scrollbar-width: thin;\n}\n#yta-panel.wide-split .yta-splitcol:empty { display: none !important; }\n#yta-panel.wide-split .yta-splithead { font-size: 12px; font-weight: 700; color: var(--muted); margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between; }\n\n.yta-cmd {\n  position: absolute; inset: 0; z-index: 45; display: none; align-items: flex-start; justify-content: center;\n  padding: 48px 14px 14px; background: rgba(8, 10, 18, .6); backdrop-filter: blur(5px);\n}\n.yta-cmd.open { display: flex; }\n.yta-cmdbox {\n  width: 100%; max-width: 400px; max-height: 78%; display: flex; flex-direction: column;\n  border-radius: var(--r); border: 1px solid var(--line); background: var(--bg); color: var(--fg);\n  box-shadow: 0 24px 64px rgba(0, 0, 0, .58); overflow: hidden;\n}\n.yta-cmdin { width: 100%; padding: 12px 14px; border: 0; border-bottom: 1px solid var(--line); background: var(--surface); color: var(--fg); font: 500 13.5px/1.2 var(--ff); outline: none; box-sizing: border-box; }\n.yta-cmdlist { overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 2px; scrollbar-width: thin; }\n.yta-cmditem { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border: 0; border-radius: 7px; background: transparent; color: var(--fg); text-align: left; font: 500 12.5px/1.25 var(--ff); cursor: pointer; }\n.yta-cmditem:hover, .yta-cmditem.sel { background: var(--chip); color: var(--chip-fg); }\n.yta-cmdcat { font: 600 10px/1 var(--mono-ff); color: var(--muted); text-transform: uppercase; }\n.yta-subexprow { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }\n\n\n/* ==========================================================================\n   YT Assistant \u2014 Chapter 1 Shared Base Tokens & Ambient Infrastructure\n   src/styles/themes/base-tokens.css\n   ========================================================================== */\n\n#yta-panel {\n  --mouse-x: 50%;\n  --mouse-y: 20%;\n  --mx: 50%;\n  --my: 20%;\n  --t-ease: cubic-bezier(0.22, 1, 0.36, 1);\n  --t-dur: 220ms;\n  --mono-ff: \"JetBrains Mono\", \"Cascadia Mono\", ui-monospace, Menlo, Consolas, monospace;\n  --serif-ff: \"Instrument Serif\", Georgia, \"Times New Roman\", serif;\n  --sans-ff: \"Plus Jakarta Sans\", Inter, \"Segoe UI\", system-ui, -apple-system, sans-serif;\n  --round-ff: \"Nunito\", \"Plus Jakarta Sans\", \"Segoe UI\", system-ui, sans-serif;\n}\n\n/* Ambient drifting light orbs & 2% fractalNoise micro-texture (zero paint cost unless active theme enables them!) */\n.yta-ambient,\n.yta-noise {\n  display: none;\n  position: absolute;\n  inset: 0;\n  pointer-events: none;\n  border-radius: inherit;\n  overflow: hidden;\n}\n.yta-ambient { z-index: 0; }\n.yta-noise { z-index: 0; }\n\n.yta-ambient .yta-orb {\n  position: absolute;\n  display: block;\n  border-radius: 50%;\n  filter: blur(75px);\n  opacity: 0.35;\n  will-change: transform;\n}\n\n/* Guarantee main interactive chrome stays cleanly above ambient/noise layers */\n.yta-clip > .yta-chromebar,\n.yta-clip > .yta-head,\n.yta-clip > .yta-tabrow,\n.yta-clip > .yta-minitl,\n.yta-clip > .yta-main {\n  position: relative;\n  z-index: 2;\n}\n/* Guarantee zero horizontal scrollbar jitter across all 16 themes */\n#yta-panel .yta-body { overflow-x: hidden; }\n\n/* Theme-specific reduced-effects & reduced-motion guardrails */\n#yta-panel[data-effects=\"reduced\"] .yta-ambient,\n#yta-panel[data-effects=\"reduced\"] .yta-noise {\n  display: none !important;\n}\n#yta-panel[data-motion=\"reduced\"] .yta-ambient .yta-orb {\n  animation: none !important;\n}\n\n\n/* ==========================================================================\n   D01 \u2014 GLASSMORPHISM (Frosted Optical Panes + Ambient Orbs + Specular Rim)\n   src/styles/themes/d01-glassmorphism.css\n   Supports BOTH [data-mode=\"dark\"] and [data-mode=\"light\"] with WCAG AA contrast.\n   ========================================================================== */\n\n/* ---- Dark Mode (Default Signature) ---- */\n#yta-panel[data-style=\"glassmorphism\"],\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"dark\"] {\n  --bg: #070B14;\n  --glass-pane: rgba(255, 255, 255, 0.065);\n  --glass-elev: rgba(255, 255, 255, 0.11);\n  --glass-well: rgba(0, 0, 0, 0.24);\n  --glass-rim-hi: rgba(255, 255, 255, 0.34);\n  --glass-rim-lo: rgba(255, 255, 255, 0.08);\n  --glass-inset: rgba(255, 255, 255, 0.42);\n  --glass-spot: rgba(255, 255, 255, 0.15);\n  --surface: rgba(255, 255, 255, 0.065);\n  --fg: #F8FAFC;\n  --muted: #94A3B8;\n  --line: rgba(255, 255, 255, 0.14);\n  --accent: #38BDF8;\n  --on-accent: #041A2B;\n  --accent-fg: #041A2B;\n  --link: #7DD3FC;\n  --chip: rgba(56, 189, 248, 0.16);\n  --chip-fg: #BAE6FD;\n  --err-bg: rgba(248, 113, 113, 0.16);\n  --err-fg: #FCA5A5;\n  --r: 18px; --rb: 18px; --rc: 10px; --rchip: 999px; --padx: 15px; --row-h: 38px;\n  --ff: var(--sans-ff);\n  --t-ease: cubic-bezier(0.22, 1, 0.36, 1);\n  --t-dur: 280ms;\n  background: #070B14;\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  box-shadow: 0 28px 72px rgba(2, 6, 16, 0.68), inset 0 1px 1px var(--glass-inset);\n  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);\n}\n\n/* ---- Light Mode (Calibrated Daylight Optical Glass) ---- */\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"light\"] {\n  --bg: #E8EFFA;\n  --glass-pane: rgba(255, 255, 255, 0.56);\n  --glass-elev: rgba(255, 255, 255, 0.78);\n  --glass-well: rgba(255, 255, 255, 0.48);\n  --glass-rim-hi: rgba(255, 255, 255, 0.92);\n  --glass-rim-lo: rgba(15, 23, 42, 0.11);\n  --glass-inset: rgba(255, 255, 255, 0.95);\n  --glass-spot: rgba(2, 132, 199, 0.12);\n  --surface: rgba(255, 255, 255, 0.56);\n  --fg: #0F172A;\n  --muted: #475569;\n  --line: rgba(15, 23, 42, 0.11);\n  --accent: #0284C7;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #0369A1;\n  --chip: rgba(2, 132, 199, 0.12);\n  --chip-fg: #0369A1;\n  --err-bg: rgba(220, 38, 38, 0.1);\n  --err-fg: #B91C1C;\n  background: #E8EFFA;\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16), inset 0 1px 1px var(--glass-inset);\n  text-shadow: none;\n}\n\n/* ---- Ambient Drifting Orbs behind Frosted Glass ---- */\n#yta-panel[data-style=\"glassmorphism\"] .yta-ambient { display: block; }\n#yta-panel[data-style=\"glassmorphism\"] .yta-ambient .o1 {\n  width: 260px; height: 260px; top: -18px; left: -24px;\n  background: radial-gradient(circle, #38BDF8 0%, #2563EB 58%, transparent 100%);\n  opacity: 0.44;\n  animation: yta-orb-a 16s ease-in-out infinite alternate;\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-ambient .o2 {\n  width: 250px; height: 250px; bottom: -16px; right: -22px;\n  background: radial-gradient(circle, #A78BFA 0%, #6366F1 60%, transparent 100%);\n  opacity: 0.42;\n  animation: yta-orb-b 20s ease-in-out infinite alternate;\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-ambient .o3 {\n  width: 220px; height: 220px; top: 34%; left: 26%;\n  background: radial-gradient(circle, #22D3EE 0%, #0EA5E9 58%, transparent 100%);\n  opacity: 0.34;\n  animation: yta-orb-a 24s ease-in-out -6s infinite alternate-reverse;\n}\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"light\"] .yta-ambient .o1 {\n  background: radial-gradient(circle, #0EA5E9 0%, #3B82F6 62%, transparent 100%);\n  opacity: 0.52;\n}\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"light\"] .yta-ambient .o2 {\n  background: radial-gradient(circle, #8B5CF6 0%, #6366F1 62%, transparent 100%);\n  opacity: 0.46;\n}\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"light\"] .yta-ambient .o3 {\n  background: radial-gradient(circle, #06B6D4 0%, #38BDF8 62%, transparent 100%);\n  opacity: 0.42;\n}\n@keyframes yta-orb-a {\n  from { transform: translate(0, 0) scale(1); }\n  to { transform: translate(28px, 24px) scale(1.09); }\n}\n@keyframes yta-orb-b {\n  from { transform: translate(0, 0) scale(1); }\n  to { transform: translate(-26px, -22px) scale(1.08); }\n}\n\n/* ---- 2% FractalNoise Micro-Texture (eliminates digital banding) ---- */\n#yta-panel[data-style=\"glassmorphism\"] .yta-noise {\n  display: block;\n  opacity: 0.025;\n  background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\");\n  background-repeat: repeat;\n}\n\n/* ---- Frosted Suspended Glass Panes with Specular Rim Lighting ---- */\n#yta-panel[data-style=\"glassmorphism\"] .yta-head {\n  margin: 10px 10px 4px;\n  padding: 8px 10px 8px 14px;\n  border-radius: 16px;\n  background: var(--glass-pane);\n  -webkit-backdrop-filter: blur(22px) saturate(185%);\n  backdrop-filter: blur(22px) saturate(185%);\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  box-shadow: inset 0 1px 1px var(--glass-inset);\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-tabrow { margin: 2px 10px 4px; padding: 0; }\n#yta-panel[data-style=\"glassmorphism\"] .yta-tabs {\n  background: var(--glass-pane);\n  -webkit-backdrop-filter: blur(22px) saturate(185%);\n  backdrop-filter: blur(22px) saturate(185%);\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  border-radius: 14px;\n  padding: 3px;\n  box-shadow: inset 0 1px 1px var(--glass-inset);\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"glassmorphism\"] .yta-tabs:not(.has-thumb) button.on {\n  background: var(--glass-elev);\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  border-radius: 11px;\n  color: var(--fg);\n  box-shadow: inset 0 1px 1px var(--glass-inset), 0 4px 12px rgba(0, 0, 0, 0.14);\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-gear2 {\n  background: var(--glass-pane);\n  -webkit-backdrop-filter: blur(20px) saturate(185%);\n  backdrop-filter: blur(20px) saturate(185%);\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  border-radius: 14px;\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-minitl {\n  margin: 2px 10px;\n  border-radius: 12px;\n  background: var(--glass-pane);\n  -webkit-backdrop-filter: blur(20px) saturate(180%);\n  backdrop-filter: blur(20px) saturate(180%);\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n}\n\n#yta-panel[data-style=\"glassmorphism\"] .yta-hero,\n#yta-panel[data-style=\"glassmorphism\"] .yta-chipq,\n#yta-panel[data-style=\"glassmorphism\"] .yta-acard,\n#yta-panel[data-style=\"glassmorphism\"] .yta-bubble.bot,\n#yta-panel[data-style=\"glassmorphism\"] .yta-grp {\n  position: relative;\n  border-radius: 18px;\n  background: var(--glass-pane);\n  -webkit-backdrop-filter: blur(22px) saturate(185%);\n  backdrop-filter: blur(22px) saturate(185%);\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  box-shadow: inset 0 1px 1px var(--glass-inset), 0 10px 28px rgba(0, 0, 0, 0.16);\n  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 280ms cubic-bezier(0.22, 1, 0.36, 1), background-color 280ms ease;\n}\n\n/* Pointer-tracked specular radial highlight on interactive frosted cards */\n#yta-panel[data-style=\"glassmorphism\"] .yta-hero::after,\n#yta-panel[data-style=\"glassmorphism\"] .yta-chipq::after,\n#yta-panel[data-style=\"glassmorphism\"] .yta-acard::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  opacity: 0;\n  background: radial-gradient(280px circle at var(--mouse-x) var(--mouse-y), var(--glass-spot), transparent 65%);\n  transition: opacity 240ms ease;\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-hero.yta-lit::after,\n#yta-panel[data-style=\"glassmorphism\"] .yta-chipq:hover::after,\n#yta-panel[data-style=\"glassmorphism\"] .yta-chipq.yta-lit::after,\n#yta-panel[data-style=\"glassmorphism\"] .yta-acard.yta-lit::after { opacity: 1; }\n#yta-panel[data-style=\"glassmorphism\"] .yta-chipq:hover {\n  transform: translateY(-2px);\n  background: var(--glass-elev);\n  box-shadow: inset 0 1px 1px var(--glass-inset), 0 14px 32px rgba(0, 0, 0, 0.22);\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-chipq:active,\n#yta-panel[data-style=\"glassmorphism\"] .yta-herobtn:active,\n#yta-panel[data-style=\"glassmorphism\"] .yta-primary:active {\n  transform: scale(0.985);\n  box-shadow: inset 0 1px 1px var(--glass-inset), 0 4px 12px rgba(0, 0, 0, 0.18);\n}\n\n/* ---- Buttons, Pills & Recessed Frosted Inputs ---- */\n#yta-panel[data-style=\"glassmorphism\"] .yta-herobtn,\n#yta-panel[data-style=\"glassmorphism\"] .yta-primary,\n#yta-panel[data-style=\"glassmorphism\"] .yta-send {\n  border-radius: 10px;\n  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 280ms ease, filter 200ms ease;\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-herobtn:not(.pri) {\n  background: var(--glass-elev);\n  border-top: 1px solid var(--glass-rim-hi);\n  border-left: 1px solid var(--glass-rim-hi);\n  border-right: 1px solid var(--glass-rim-lo);\n  border-bottom: 1px solid var(--glass-rim-lo);\n  box-shadow: inset 0 1px 1px var(--glass-inset);\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"glassmorphism\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"glassmorphism\"] .yta-send.ready,\n#yta-panel[data-style=\"glassmorphism\"] .yta-bubble.user {\n  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 88%, #FFFFFF 12%), var(--accent));\n  color: var(--on-accent);\n  font-weight: 700;\n  border: 1px solid rgba(255, 255, 255, 0.35);\n  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.5), 0 8px 24px color-mix(in srgb, var(--accent) 36%, transparent);\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-cppill,\n#yta-panel[data-style=\"glassmorphism\"] .yta-herobadge,\n#yta-panel[data-style=\"glassmorphism\"] .yta-pillbtn,\n#yta-panel[data-style=\"glassmorphism\"] .yta-msel-mini {\n  border-radius: 999px;\n  background: var(--glass-pane);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);\n}\n\n#yta-panel[data-style=\"glassmorphism\"] .yta-foot { border-top: 0; padding: 4px 10px 10px !important; }\n#yta-panel[data-style=\"glassmorphism\"] .yta-compbox,\n#yta-panel[data-style=\"glassmorphism\"] .yta-lrcform input,\n#yta-panel[data-style=\"glassmorphism\"] .yta-tsbox,\n#yta-panel[data-style=\"glassmorphism\"] .yta-cpin {\n  border-radius: 14px;\n  background: var(--glass-well);\n  -webkit-backdrop-filter: blur(22px) saturate(185%);\n  backdrop-filter: blur(22px) saturate(185%);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.14);\n}\n#yta-panel[data-style=\"glassmorphism\"] .yta-compbox:focus-within {\n  border-color: var(--accent);\n  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.2), 0 0 0 3px color-mix(in srgb, var(--accent) 28%, transparent);\n}\n\n/* Luminous cyan sparkline / chart stroke glow */\n#yta-panel[data-style=\"glassmorphism\"] .yta-cbspark,\n#yta-panel[data-style=\"glassmorphism\"] .yta-mtlprog {\n  filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.5));\n}\n\n/* Settings & Library frosted sheets */\n#yta-panel[data-style=\"glassmorphism\"] .yta-sheet,\n#yta-panel[data-style=\"glassmorphism\"] .yta-lib {\n  background: rgba(7, 11, 20, 0.92);\n  -webkit-backdrop-filter: blur(28px) saturate(185%);\n  backdrop-filter: blur(28px) saturate(185%);\n}\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"light\"] .yta-sheet,\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"light\"] .yta-lib {\n  background: rgba(232, 239, 250, 0.94);\n}\n#yta-panel[data-style=\"glassmorphism\"][data-effects=\"reduced\"] {\n  background: #0D172B !important;\n  --glass-pane: #152238;\n  --glass-elev: #1D2E4B;\n  --glass-well: #0A1221;\n}\n#yta-panel[data-style=\"glassmorphism\"][data-mode=\"light\"][data-effects=\"reduced\"] {\n  background: #E8EFFA !important;\n  --glass-pane: #FFFFFF;\n  --glass-elev: #F8FAFC;\n  --glass-well: #F1F5F9;\n}\n\n\n/* ==========================================================================\n   D02 \u2014 MODERN MINIMALISM (High-Fashion Editorial Print \u2014 100% Flat Matte)\n   src/styles/themes/d02-minimalism.css\n   ZERO drop shadows, ZERO backdrop blur, ZERO gradients, ZERO bouncy scale!\n   ========================================================================== */\n\n/* ---- Light Mode (Default Signature \u2014 Monocle / Kinfolk Print) ---- */\n#yta-panel[data-style=\"modern-minimalism\"],\n#yta-panel[data-style=\"modern-minimalism\"][data-mode=\"light\"] {\n  --bg: #FFFFFF;\n  --surface: #F7F7F5;\n  --fg: #111111;\n  --muted: #6E6E68;\n  --line: #E5E5E0;\n  --accent: #1D4ED8;\n  --ink-btn: #111111;\n  --ink-btn-fg: #FFFFFF;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #1D4ED8;\n  --chip: #F7F7F5;\n  --chip-fg: #111111;\n  --err-bg: #FEF2F2;\n  --err-fg: #991B1B;\n  --r: 3px; --rb: 2px; --rc: 2px; --rchip: 2px; --padx: 26px; --row-h: 46px;\n  --shadow: none;\n  --sh-on: none; --sh-in: none; --sh-raise: none;\n  --ff: var(--sans-ff);\n  background: #FFFFFF;\n  border: 1px solid #E5E5E0;\n  box-shadow: none !important;\n  -webkit-backdrop-filter: none !important;\n  backdrop-filter: none !important;\n}\n\n/* ---- Dark Mode (Editorial Matte Obsidian Print) ---- */\n#yta-panel[data-style=\"modern-minimalism\"][data-mode=\"dark\"] {\n  --bg: #0D0D0D;\n  --surface: #151515;\n  --fg: #F5F5F0;\n  --muted: #8A8A82;\n  --line: #262626;\n  --accent: #60A5FA;\n  --ink-btn: #F5F5F0;\n  --ink-btn-fg: #0D0D0D;\n  --on-accent: #0D0D0D;\n  --accent-fg: #0D0D0D;\n  --link: #60A5FA;\n  --chip: #151515;\n  --chip-fg: #F5F5F0;\n  --err-bg: #261414;\n  --err-fg: #FCA5A5;\n  background: #0D0D0D;\n  border: 1px solid #262626;\n  box-shadow: none !important;\n}\n\n/* Strip EVERY shadow, blur, gradient, glow halo, and bouncy lift inside D02 */\n#yta-panel[data-style=\"modern-minimalism\"]::before,\n#yta-panel[data-style=\"modern-minimalism\"]::after {\n  display: none !important;\n  box-shadow: none !important;\n}\n#yta-panel[data-style=\"modern-minimalism\"] *,\n#yta-panel[data-style=\"modern-minimalism\"] *::before,\n#yta-panel[data-style=\"modern-minimalism\"] *::after {\n  box-shadow: none !important;\n  -webkit-backdrop-filter: none !important;\n  backdrop-filter: none !important;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chipq:hover,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herobtn:hover,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-primary:hover,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-send.ready,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-gcard:hover,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-line:hover {\n  transform: none !important;\n}\n\n/* ---- Editorial Masthead & Serif Typography (+20% breathing room) ---- */\n#yta-panel[data-style=\"modern-minimalism\"] .yta-head {\n  padding: 18px 18px 8px var(--padx);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-title > span:nth-child(2) {\n  font-family: var(--serif-ff);\n  font-size: 19px;\n  font-weight: 700;\n  letter-spacing: -0.03em;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-body {\n  padding: 18px var(--padx);\n}\n\n/* Eyebrow labels: 10px, uppercase, 0.14em wide tracking */\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herosrc,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-albl,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-h,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-sl {\n  font-family: var(--sans-ff);\n  font-size: 10px;\n  font-weight: 600;\n  text-transform: uppercase;\n  letter-spacing: 0.14em;\n  color: var(--muted);\n}\n\n/* ---- Borderless Tabs with Crisp Underline Sweep (scaleX 0 -> 1) ---- */\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tabs {\n  background: none;\n  padding: 0;\n  border-bottom: 1px solid var(--line);\n  border-radius: 0;\n  gap: 18px;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tabs .yta-thumb { display: none !important; }\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tabs button {\n  position: relative;\n  flex: none;\n  padding: 9px 0 11px;\n  border-radius: 0;\n  font-size: 12.5px;\n  font-weight: 500;\n  color: var(--muted);\n  transition: color 180ms cubic-bezier(0.25, 0.1, 0.25, 1);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tabs button::after {\n  content: \"\";\n  position: absolute;\n  left: 0; right: 0; bottom: -1px;\n  height: 2px;\n  background: var(--accent);\n  transform: scaleX(0);\n  transform-origin: left center;\n  transition: transform 180ms cubic-bezier(0.25, 0.1, 0.25, 1);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tabs button:hover::after,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tabs button.on::after {\n  transform: scaleX(1);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tabs button.on {\n  color: var(--fg);\n  font-weight: 700;\n}\n\n#yta-panel[data-style=\"modern-minimalism\"] .yta-minitl {\n  background: none;\n  border-bottom: 1px solid var(--line);\n  padding: 9px var(--padx);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-mtltrack { height: 2px; border-radius: 0; background: var(--line); }\n#yta-panel[data-style=\"modern-minimalism\"] .yta-mtlprog { border-radius: 0; }\n\n/* ---- Pure Whitespace Editorial Hero & Hairline Prompt List ---- */\n#yta-panel[data-style=\"modern-minimalism\"] .yta-hero {\n  background: transparent;\n  border: 0;\n  border-bottom: 1px solid var(--line);\n  border-radius: 0;\n  padding: 6px 0 18px;\n  gap: 10px;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herobadge {\n  padding: 0;\n  background: none;\n  border-radius: 0;\n  color: var(--accent);\n  font-size: 10px;\n  text-transform: uppercase;\n  letter-spacing: 0.14em;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herotitle {\n  font-family: var(--serif-ff);\n  font-size: 21px;\n  line-height: 1.22;\n  font-weight: 700;\n  letter-spacing: -0.03em;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chips {\n  grid-template-columns: 1fr;\n  gap: 0;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chipq {\n  position: relative;\n  flex-direction: row;\n  align-items: center;\n  min-height: 48px;\n  padding: 12px 0 !important;\n  background: transparent;\n  border: 0;\n  border-bottom: 1px solid var(--line);\n  border-radius: 0;\n  font-size: 13.5px;\n  font-weight: 500;\n  transition: border-color 180ms cubic-bezier(0.25, 0.1, 0.25, 1), color 180ms ease;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chipq::after {\n  content: \"\";\n  position: absolute;\n  left: 0; right: 0; bottom: -1px;\n  height: 1.5px;\n  background: var(--fg);\n  transform: scaleX(0);\n  transform-origin: left center;\n  transition: transform 180ms cubic-bezier(0.25, 0.1, 0.25, 1);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chipq:hover {\n  background: transparent;\n  color: var(--fg);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chipq:hover::after { transform: scaleX(1); }\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chhead { width: auto; gap: 12px; }\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chidx {\n  font-family: var(--serif-ff);\n  font-style: italic;\n  font-size: 13.5px;\n  color: var(--accent);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-chtxt { flex: 1; padding: 0 12px; }\n#yta-panel[data-style=\"modern-minimalism\"] .yta-charr { order: 3; color: var(--fg); }\n\n#yta-panel[data-style=\"modern-minimalism\"] .yta-acard {\n  background: var(--surface);\n  border: 0;\n  border-top: 1px solid var(--line);\n  border-radius: 2px;\n  padding: 13px 14px;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-bubble.bot {\n  background: none;\n  padding: 8px 0 14px;\n  border-radius: 0;\n  border-bottom: 1px solid var(--line);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-bubble.user {\n  background: var(--surface);\n  color: var(--fg);\n  border: 1px solid var(--line);\n  border-radius: 2px;\n}\n\n/* ---- Signature Editorial Buttons (Solid Ink -> Crisp 1px Outlined Inversion on Hover!) ---- */\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herobtn,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-primary,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-send {\n  border-radius: 2px;\n  transition: background-color 180ms cubic-bezier(0.25, 0.1, 0.25, 1), color 180ms ease, border-color 180ms ease;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"modern-minimalism\"] .yta-send.ready {\n  background: var(--ink-btn);\n  color: var(--ink-btn-fg);\n  border: 1px solid var(--ink-btn);\n  font-weight: 600;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herobtn.pri:hover,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-primary:not(.ghost):hover,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-send.ready:hover {\n  background: transparent;\n  color: var(--ink-btn);\n  border-color: var(--ink-btn);\n  filter: none;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herobtn:not(.pri) {\n  background: transparent;\n  color: var(--fg);\n  border: 1px solid var(--line);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-herobtn:not(.pri):hover {\n  border-color: var(--fg);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-cppill {\n  border: 0;\n  border-bottom: 1px solid var(--line);\n  border-radius: 0;\n  padding: 6px 4px;\n  background: transparent;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-cppill:hover {\n  background: transparent;\n  border-bottom-color: var(--fg);\n  color: var(--fg);\n}\n\n/* ---- Bottom-Border-Only Editorial Inputs (1px -> 2px on focus) ---- */\n#yta-panel[data-style=\"modern-minimalism\"] .yta-foot {\n  border-top: 1px solid var(--line);\n  background: var(--bg);\n  padding: 10px var(--padx) 14px !important;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-compbox,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-lrcform input,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tsbox,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-cpin {\n  background: transparent;\n  border: 0;\n  border-bottom: 1px solid var(--line);\n  border-radius: 0;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-compbox:focus-within,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-lrcform input:focus,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-tsbox:focus-within,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-cpin:focus {\n  border-bottom: 2px solid var(--fg);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-compbox textarea { padding-left: 0; padding-right: 0; }\n#yta-panel[data-style=\"modern-minimalism\"] .yta-compbar { padding-left: 0; padding-right: 0; }\n#yta-panel[data-style=\"modern-minimalism\"] .yta-pillbtn,\n#yta-panel[data-style=\"modern-minimalism\"] .yta-msel-mini {\n  border-radius: 2px;\n  border: 1px solid var(--line);\n  background: transparent;\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-pillbtn.on {\n  background: var(--surface);\n  border-color: var(--fg);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-grp {\n  border-radius: 2px;\n  background: transparent;\n  border: 0;\n  border-bottom: 1px solid var(--line);\n}\n#yta-panel[data-style=\"modern-minimalism\"] .yta-gcard {\n  border-radius: 3px;\n  background: var(--bg);\n  border: 1px solid var(--line);\n}\n\n\n/* ==========================================================================\n   D03 \u2014 SOFT UI / NEUMORPHISM (Monochromatic Molded Clay / Matte Silicone)\n   src/styles/themes/d03-neumorphism.css\n   MANDATORY: Card surface matches parent canvas hue EXACTLY in Light & Dark!\n   ========================================================================== */\n\n/* ---- Light Mode (Sculpted Matte Porcelain Clay) ---- */\n#yta-panel[data-style=\"neumorphism\"],\n#yta-panel[data-style=\"neumorphism\"][data-mode=\"light\"] {\n  --neu-base: #E6EBF2;\n  --neu-light: #FFFFFF;\n  --neu-dark: #C5CDD9;\n  --neu-edge: rgba(255, 255, 255, 0.28);\n  --bg: #E6EBF2;\n  --surface: #E6EBF2;\n  --fg: #2D3748;\n  --muted: #5A677A;\n  --line: rgba(45, 55, 72, 0.08);\n  --accent: #3B82F6;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #2563EB;\n  --chip: rgba(59, 130, 246, 0.12);\n  --chip-fg: #2563EB;\n  --err-bg: #E6EBF2;\n  --err-fg: #C53030;\n  --r: 20px; --rb: 20px; --rc: 14px; --rchip: 999px; --padx: 18px; --row-h: 42px;\n  --ff: var(--round-ff);\n  --sh-raise: 7px 7px 14px var(--neu-dark), -7px -7px 14px var(--neu-light);\n  --sh-hover: 9px 9px 18px var(--neu-dark), -9px -9px 18px var(--neu-light);\n  --sh-in: inset 5px 5px 10px var(--neu-dark), inset -5px -5px 10px var(--neu-light);\n  --sh-sm: 4px 4px 8px var(--neu-dark), -4px -4px 8px var(--neu-light);\n  --sh-sm-in: inset 3px 3px 6px var(--neu-dark), inset -3px -3px 6px var(--neu-light);\n  background: var(--neu-base);\n  border: 1px solid var(--neu-edge);\n  box-shadow: 16px 16px 34px rgba(145, 160, 182, 0.56), -12px -12px 28px rgba(255, 255, 255, 0.92);\n}\n\n/* ---- Dark Mode (Sculpted Matte Graphite Silicone) ---- */\n#yta-panel[data-style=\"neumorphism\"][data-mode=\"dark\"] {\n  --neu-base: #242830;\n  --neu-light: #2E333D;\n  --neu-dark: #1A1D23;\n  --neu-edge: rgba(255, 255, 255, 0.05);\n  --bg: #242830;\n  --surface: #242830;\n  --fg: #E2E8F0;\n  --muted: #94A3B8;\n  --line: rgba(226, 232, 240, 0.07);\n  --accent: #60A5FA;\n  --on-accent: #0B192C;\n  --accent-fg: #0B192C;\n  --link: #93C5FD;\n  --chip: rgba(96, 165, 250, 0.14);\n  --chip-fg: #93C5FD;\n  --err-bg: #242830;\n  --err-fg: #FCA5A5;\n  background: var(--neu-base);\n  border: 1px solid var(--neu-edge);\n  box-shadow: 16px 16px 36px rgba(10, 12, 16, 0.72), -10px -10px 26px rgba(54, 60, 72, 0.45);\n}\n\n/* Keep D03 sculpted clay purely monochromatic without external purple glow bleed */\n#yta-panel[data-style=\"neumorphism\"]::after {\n  display: none !important;\n}\n\n/* ---- Raised Clay Header Buttons & Recessed Trough Tabs ---- */\n#yta-panel[data-style=\"neumorphism\"] .yta-head .yta-ib,\n#yta-panel[data-style=\"neumorphism\"] .yta-gear2 {\n  border-radius: 50%;\n  background: var(--neu-base);\n  border: 1px solid var(--neu-edge);\n  box-shadow: var(--sh-sm);\n  transition: box-shadow 140ms ease-in-out, color 140ms ease;\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-head .yta-ib:hover,\n#yta-panel[data-style=\"neumorphism\"] .yta-gear2:hover { box-shadow: var(--sh-raise); }\n#yta-panel[data-style=\"neumorphism\"] .yta-head .yta-ib:active,\n#yta-panel[data-style=\"neumorphism\"] .yta-head .yta-ib.on,\n#yta-panel[data-style=\"neumorphism\"] .yta-gear2.on {\n  box-shadow: var(--sh-sm-in);\n  color: var(--accent);\n}\n\n/* Tabs track: ALWAYS recessed into the surface; active tab extrudes! */\n#yta-panel[data-style=\"neumorphism\"] .yta-tabs {\n  background: var(--neu-base);\n  box-shadow: var(--sh-in);\n  padding: 5px;\n  border-radius: 999px;\n  border: 0;\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"neumorphism\"] .yta-tabs:not(.has-thumb) button.on {\n  background: var(--neu-base);\n  box-shadow: var(--sh-sm);\n  border: 1px solid var(--neu-edge);\n  border-radius: 999px;\n  color: var(--accent);\n  font-weight: 700;\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-minitl { border-bottom: 0; background: none; }\n#yta-panel[data-style=\"neumorphism\"] .yta-mtltrack {\n  height: 10px;\n  border-radius: 999px;\n  background: var(--neu-base);\n  box-shadow: var(--sh-sm-in);\n}\n\n/* ---- Extruded Clay Cards -> Expand on Hover -> Sink Into Surface (Inset) on Active! ---- */\n#yta-panel[data-style=\"neumorphism\"] .yta-body { padding: 14px 18px 18px; }\n#yta-panel[data-style=\"neumorphism\"] .yta-chips { gap: 13px; }\n#yta-panel[data-style=\"neumorphism\"] .yta-hero,\n#yta-panel[data-style=\"neumorphism\"] .yta-chipq,\n#yta-panel[data-style=\"neumorphism\"] .yta-acard,\n#yta-panel[data-style=\"neumorphism\"] .yta-bubble.bot,\n#yta-panel[data-style=\"neumorphism\"] .yta-grp,\n#yta-panel[data-style=\"neumorphism\"] .yta-gcard {\n  border-radius: 20px;\n  background: var(--neu-base);\n  border: 1px solid var(--neu-edge);\n  box-shadow: var(--sh-raise);\n  transition: box-shadow 140ms ease-in-out, color 140ms ease;\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-chipq:hover,\n#yta-panel[data-style=\"neumorphism\"] .yta-gcard:hover {\n  box-shadow: var(--sh-hover);\n  transform: none;\n  background: var(--neu-base);\n  border-color: var(--neu-edge);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-chipq:active,\n#yta-panel[data-style=\"neumorphism\"] .yta-grp.open,\n#yta-panel[data-style=\"neumorphism\"] .yta-gcard.active,\n#yta-panel[data-style=\"neumorphism\"] .yta-gcard:active {\n  box-shadow: var(--sh-in);\n  transform: none;\n  color: var(--accent);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-err {\n  background: var(--neu-base);\n  box-shadow: var(--sh-in);\n  border-radius: 16px;\n}\n\n/* ---- Tactile Clay Buttons, Pills & Recessed Inputs ---- */\n#yta-panel[data-style=\"neumorphism\"] .yta-herobtn,\n#yta-panel[data-style=\"neumorphism\"] .yta-primary {\n  border-radius: 14px;\n  transition: box-shadow 140ms ease-in-out, color 140ms ease;\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"neumorphism\"] .yta-primary.ghost,\n#yta-panel[data-style=\"neumorphism\"] .yta-wide:not(.primary) {\n  background: var(--neu-base);\n  border: 1px solid var(--neu-edge);\n  box-shadow: var(--sh-sm);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-herobtn:not(.pri):hover,\n#yta-panel[data-style=\"neumorphism\"] .yta-primary.ghost:hover { box-shadow: var(--sh-raise); transform: none; }\n#yta-panel[data-style=\"neumorphism\"] .yta-herobtn:not(.pri):active,\n#yta-panel[data-style=\"neumorphism\"] .yta-primary.ghost:active,\n#yta-panel[data-style=\"neumorphism\"] .yta-wide.on { box-shadow: var(--sh-sm-in); color: var(--accent); }\n#yta-panel[data-style=\"neumorphism\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"neumorphism\"] .yta-primary:not(.ghost) {\n  background: var(--accent);\n  color: var(--on-accent);\n  border: 1px solid rgba(255, 255, 255, 0.22);\n  box-shadow: var(--sh-sm);\n}\n\n#yta-panel[data-style=\"neumorphism\"] .yta-cprow { padding: 10px 6px 12px; margin: -6px -6px 0; }\n#yta-panel[data-style=\"neumorphism\"] .yta-cppill {\n  border-radius: 999px;\n  background: var(--neu-base);\n  border: 1px solid var(--neu-edge);\n  box-shadow: var(--sh-sm);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-cppill:hover { box-shadow: var(--sh-raise); color: var(--accent); }\n#yta-panel[data-style=\"neumorphism\"] .yta-cppill:active { box-shadow: var(--sh-sm-in); }\n\n/* Inputs & Tracks: ALWAYS recessed (inset) into the clay surface! */\n#yta-panel[data-style=\"neumorphism\"] .yta-foot { border-top: 0; }\n#yta-panel[data-style=\"neumorphism\"] .yta-compbox,\n#yta-panel[data-style=\"neumorphism\"] .yta-lrcform input,\n#yta-panel[data-style=\"neumorphism\"] .yta-tsbox,\n#yta-panel[data-style=\"neumorphism\"] .yta-cpin,\n#yta-panel[data-style=\"neumorphism\"] .yta-styleta {\n  border-color: transparent;\n  background: var(--neu-base);\n  box-shadow: var(--sh-in);\n  border-radius: 18px;\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-pillbtn,\n#yta-panel[data-style=\"neumorphism\"] .yta-msel-mini,\n#yta-panel[data-style=\"neumorphism\"] .yta-cib {\n  border: 1px solid var(--neu-edge);\n  background: var(--neu-base);\n  box-shadow: var(--sh-sm);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-cib { border-radius: 50%; }\n#yta-panel[data-style=\"neumorphism\"] .yta-pillbtn,\n#yta-panel[data-style=\"neumorphism\"] .yta-msel-mini { border-radius: 999px; }\n#yta-panel[data-style=\"neumorphism\"] .yta-pillbtn.on,\n#yta-panel[data-style=\"neumorphism\"] .yta-pillbtn:active,\n#yta-panel[data-style=\"neumorphism\"] .yta-cib.on,\n#yta-panel[data-style=\"neumorphism\"] .yta-cib:active {\n  box-shadow: var(--sh-sm-in);\n  color: var(--accent);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-compbox .yta-send {\n  border-radius: 50%;\n  width: 32px; height: 32px;\n  box-shadow: var(--sh-sm);\n}\n\n/* ---- Sculpted Toggles: Recessed Pill Trough + Raised Spherical Knob + Glowing LED Dot! ---- */\n#yta-panel[data-style=\"neumorphism\"] .yta-switch {\n  background: var(--neu-base);\n  border: 0;\n  box-shadow: var(--sh-sm-in);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-switch .yta-knob {\n  background: var(--neu-base);\n  box-shadow: 2px 2px 5px var(--neu-dark), -2px -2px 5px var(--neu-light);\n  display: grid;\n  place-items: center;\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-switch.on {\n  background: var(--neu-base);\n  box-shadow: var(--sh-sm-in);\n}\n#yta-panel[data-style=\"neumorphism\"] .yta-switch.on .yta-knob::after {\n  content: \"\";\n  width: 6px; height: 6px;\n  border-radius: 50%;\n  background: var(--accent);\n  box-shadow: 0 0 6px var(--accent);\n}\n\n/* ---- Clay Recessed Scrollbar Track + Raised Thumb ---- */\n#yta-panel[data-style=\"neumorphism\"] .yta-body,\n#yta-panel[data-style=\"neumorphism\"] .yta-sheetbody,\n#yta-panel[data-style=\"neumorphism\"] .yta-libbody {\n  scrollbar-width: auto;\n}\n#yta-panel[data-style=\"neumorphism\"] ::-webkit-scrollbar { width: 8px; height: 8px; }\n#yta-panel[data-style=\"neumorphism\"] ::-webkit-scrollbar-track {\n  background: var(--neu-base);\n  box-shadow: inset 2px 2px 4px var(--neu-dark), inset -2px -2px 4px var(--neu-light);\n  border-radius: 999px;\n}\n#yta-panel[data-style=\"neumorphism\"] ::-webkit-scrollbar-thumb {\n  background: var(--neu-base);\n  border: 1px solid var(--neu-edge);\n  box-shadow: 2px 2px 4px var(--neu-dark), -2px -2px 4px var(--neu-light);\n  border-radius: 999px;\n}\n\n/* Reduced-effects accessible fallback */\n#yta-panel[data-style=\"neumorphism\"][data-effects=\"reduced\"] .yta-hero,\n#yta-panel[data-style=\"neumorphism\"][data-effects=\"reduced\"] .yta-chipq,\n#yta-panel[data-style=\"neumorphism\"][data-effects=\"reduced\"] .yta-acard,\n#yta-panel[data-style=\"neumorphism\"][data-effects=\"reduced\"] .yta-compbox,\n#yta-panel[data-style=\"neumorphism\"][data-effects=\"reduced\"] .yta-grp {\n  box-shadow: none !important;\n  border: 1px solid color-mix(in srgb, var(--fg) 22%, transparent) !important;\n}\n\n\n/* ==========================================================================\n   D04 \u2014 BENTO GRID (Apple / Japanese Asymmetric Modular Dashboard)\n   src/styles/themes/d04-bento.css\n   22px rounded tiles, bold KPI numerals, saturated hero accent tiles, spring physics!\n   ========================================================================== */\n\n/* ---- Dark Mode (Signature Carbon + Saturated Emerald Bento) ---- */\n#yta-panel[data-style=\"bento-grid\"],\n#yta-panel[data-style=\"bento-grid\"][data-mode=\"dark\"] {\n  --bg: #0A0B0E;\n  --surface: #14161B;\n  --tile-hi: #1B1F27;\n  --tile-inner: rgba(255, 255, 255, 0.08);\n  --fg: #F8FAFC;\n  --muted: #94A3B8;\n  --line: rgba(255, 255, 255, 0.09);\n  --accent: #10B981;\n  --on-accent: #041E15;\n  --accent-fg: #041E15;\n  --hero-tile-bg: linear-gradient(155deg, #10B981 0%, #059669 100%);\n  --hero-tile-fg: #FFFFFF;\n  --link: #34D399;\n  --chip: rgba(16, 185, 129, 0.16);\n  --chip-fg: #34D399;\n  --err-bg: rgba(239, 68, 68, 0.14);\n  --err-fg: #FCA5A5;\n  --r: 22px; --rb: 22px; --rc: 12px; --rchip: 999px; --padx: 12px; --row-h: 36px;\n  --ff: var(--sans-ff);\n  background: #0A0B0E;\n  border: 1px solid rgba(255, 255, 255, 0.1);\n  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);\n}\n\n/* ---- Light Mode (Crisp Apple Bento Canvas + White Tiles + Saturated Emerald Hero) ---- */\n#yta-panel[data-style=\"bento-grid\"][data-mode=\"light\"] {\n  --bg: #F1F3F6;\n  --surface: #FFFFFF;\n  --tile-hi: #F8FAFC;\n  --tile-inner: rgba(255, 255, 255, 0.9);\n  --fg: #0F172A;\n  --muted: #525F73;\n  --line: rgba(15, 23, 42, 0.09);\n  --accent: #059669;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --hero-tile-bg: linear-gradient(155deg, #059669 0%, #047857 100%);\n  --hero-tile-fg: #FFFFFF;\n  --link: #047857;\n  --chip: rgba(5, 150, 105, 0.11);\n  --chip-fg: #047857;\n  --err-bg: rgba(220, 38, 38, 0.08);\n  --err-fg: #B91C1C;\n  background: #F1F3F6;\n  border: 1px solid rgba(15, 23, 42, 0.1);\n  box-shadow: 0 20px 54px rgba(15, 23, 42, 0.14);\n}\n\n/* Keep Bento Grid crisp without stray violet glow aura */\n#yta-panel[data-style=\"bento-grid\"]::after { display: none !important; }\n\n/* ---- Rhythmic 10px Bento Gutters & 22px Modular Tiles ---- */\n#yta-panel[data-style=\"bento-grid\"] .yta-tabs {\n  gap: 5px;\n  padding: 4px;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  border-radius: 16px;\n  box-shadow: inset 0 1px 0 var(--tile-inner);\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"bento-grid\"] .yta-tabs:not(.has-thumb) button.on {\n  background: var(--accent);\n  color: var(--on-accent);\n  border-radius: 12px;\n  font-weight: 700;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-tabs button.on { color: var(--on-accent); font-weight: 700; }\n#yta-panel[data-style=\"bento-grid\"] .yta-minitl { background: none; border-bottom: 0; padding: 6px var(--padx) 2px; }\n\n#yta-panel[data-style=\"bento-grid\"] .yta-hero {\n  border-radius: 22px;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0 var(--tile-inner);\n  padding: 14px 15px;\n}\n\n/* ---- Asymmetric Interlocking 2D Bento Mosaic (10px gutters, 22px radius, Saturated Hero Tile!) ---- */\n#yta-panel[data-style=\"bento-grid\"] .yta-chips {\n  grid-template-columns: 1.18fr 1fr;\n  grid-template-rows: auto auto auto;\n  gap: 10px;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq {\n  border-radius: 22px;\n  min-height: 66px;\n  padding: 13px 14px !important;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0 var(--tile-inner);\n  transition: transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1), border-color 200ms ease, box-shadow 200ms ease;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:hover {\n  transform: scale(1.015);\n  border-color: var(--accent);\n  box-shadow: inset 0 1px 0 var(--tile-inner), 0 0 0 1px color-mix(in srgb, var(--accent) 40%, transparent);\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:active {\n  transform: scale(0.985);\n}\n\n/* Featured Saturated Emerald Hero Tile (Spans 2 Rows on Left + Oversized 30px KPI Numeral!) */\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(1) {\n  grid-column: 1;\n  grid-row: 1 / 3;\n  min-height: 142px;\n  padding: 16px !important;\n  background: var(--hero-tile-bg);\n  color: var(--hero-tile-fg);\n  border-color: transparent;\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 10px 26px color-mix(in srgb, var(--accent) 28%, transparent);\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(1) .yta-chidx {\n  font-size: 32px;\n  font-weight: 700;\n  line-height: 1;\n  letter-spacing: -0.04em;\n  color: var(--hero-tile-fg);\n  opacity: 0.94;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(1) .yta-charr {\n  font-size: 16px;\n  color: var(--hero-tile-fg);\n  opacity: 0.85;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(1) .yta-chtxt {\n  font-size: 13.5px;\n  font-weight: 700;\n  line-height: 1.28;\n  color: var(--hero-tile-fg);\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(2) { grid-column: 2; grid-row: 1; }\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(3) {\n  grid-column: 2; grid-row: 2;\n  background: var(--tile-hi);\n  border-color: color-mix(in srgb, var(--accent) 30%, var(--line));\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(4) {\n  grid-column: 1 / -1; grid-row: 3;\n  flex-direction: row; align-items: center;\n  min-height: 48px; padding: 10px 15px !important;\n  background: var(--surface);\n  border-color: color-mix(in srgb, var(--accent) 28%, var(--line));\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(4) .yta-chhead { width: auto; gap: 10px; }\n#yta-panel[data-style=\"bento-grid\"] .yta-chipq:nth-child(4) .yta-chtxt { flex: 1; padding: 0 8px; }\n\n/* ---- Tahlil Bento Metrics: Spanning Accent Hero Card + Oversized KPI Numerals ---- */\n#yta-panel[data-style=\"bento-grid\"] .yta-ametrics { gap: 10px; }\n#yta-panel[data-style=\"bento-grid\"] .yta-acard {\n  border-radius: 22px;\n  padding: 13px 15px;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0 var(--tile-inner);\n  transition: transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1), border-color 200ms ease;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-acard:hover { transform: scale(1.015); border-color: var(--accent); }\n#yta-panel[data-style=\"bento-grid\"] .yta-acard:first-child {\n  grid-column: span 2;\n  background: var(--hero-tile-bg);\n  color: var(--hero-tile-fg);\n  border-color: transparent;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-acard:first-child .yta-albl { color: rgba(255, 255, 255, 0.86); }\n#yta-panel[data-style=\"bento-grid\"] .yta-acard:first-child .yta-mval {\n  color: #FFFFFF;\n  font-size: 30px;\n  font-weight: 700;\n  line-height: 1.1;\n  letter-spacing: -0.04em;\n  font-variant-numeric: tabular-nums;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-acard .yta-mval {\n  font-size: 22px;\n  font-weight: 700;\n  line-height: 1.15;\n  letter-spacing: -0.04em;\n  font-variant-numeric: tabular-nums;\n}\n\n/* ---- Tactile Spring Buttons (12px) & Modular Composer Pod ---- */\n#yta-panel[data-style=\"bento-grid\"] .yta-herobtn,\n#yta-panel[data-style=\"bento-grid\"] .yta-primary,\n#yta-panel[data-style=\"bento-grid\"] .yta-send {\n  border-radius: 12px;\n  transition: transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1), filter 180ms ease;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-herobtn:hover,\n#yta-panel[data-style=\"bento-grid\"] .yta-primary:hover { transform: scale(1.015); }\n#yta-panel[data-style=\"bento-grid\"] .yta-herobtn:active,\n#yta-panel[data-style=\"bento-grid\"] .yta-primary:active { transform: scale(0.985); }\n#yta-panel[data-style=\"bento-grid\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"bento-grid\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"bento-grid\"] .yta-send.ready,\n#yta-panel[data-style=\"bento-grid\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  font-weight: 700;\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-foot { border-top: 0; padding: 4px 12px 10px !important; }\n#yta-panel[data-style=\"bento-grid\"] .yta-compbox {\n  border-radius: 22px;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0 var(--tile-inner);\n}\n#yta-panel[data-style=\"bento-grid\"] .yta-gcard { border-radius: 18px; }\n\n\n/* ==========================================================================\n   D05 \u2014 FUTURISTIC HUD / FUI (Tactical Aviation Cockpit \u2014 0px + 45\u00b0 Chamfer)\n   src/styles/themes/d05-hud.css\n   STRICT 0px radius EVERYWHERE, 45\u00b0 clip-path polygons, L-brackets, CRT scanlines!\n   ========================================================================== */\n\n/* ---- Dark Mode (Signature Tactical Cockpit) ---- */\n#yta-panel[data-style=\"futuristic-hud\"],\n#yta-panel[data-style=\"futuristic-hud\"][data-mode=\"dark\"] {\n  --rail-w: 58px;\n  --bg: #03090C;\n  --surface: rgba(0, 229, 255, 0.045);\n  --hud-panel-solid: #07161E;\n  --fg: #E0F7FA;\n  --muted: #72AEBA;\n  --line: rgba(0, 229, 255, 0.34);\n  --accent: #00E5FF;\n  --hud-amber: #FFB000;\n  --on-accent: #021318;\n  --accent-fg: #021318;\n  --link: #00E5FF;\n  --chip: rgba(0, 229, 255, 0.14);\n  --chip-fg: #00E5FF;\n  --err-bg: rgba(255, 176, 0, 0.14);\n  --err-fg: #FFB000;\n  --hud-scan: rgba(0, 229, 255, 0.028);\n  --hud-dot: rgba(0, 229, 255, 0.11);\n  --hud-glow: rgba(0, 229, 255, 0.35);\n  --r: 0px; --rb: 0px; --rc: 0px; --rchip: 0px; --padx: 11px; --row-h: 34px;\n  --ff: var(--mono-ff);\n  background:\n    repeating-linear-gradient(0deg, var(--hud-scan) 0px, var(--hud-scan) 1px, transparent 1px, transparent 3px),\n    radial-gradient(var(--hud-dot) 1px, transparent 1px),\n    #03090C;\n  background-size: 100% 100%, 16px 16px, auto;\n  border: 1px solid rgba(0, 229, 255, 0.56);\n  box-shadow: 0 0 0 1px rgba(0, 229, 255, 0.16), 0 24px 56px rgba(0, 0, 0, 0.78);\n}\n\n/* ---- Light Mode (Tactical Daylight Avionics) ---- */\n#yta-panel[data-style=\"futuristic-hud\"][data-mode=\"light\"] {\n  --bg: #EBF5F7;\n  --surface: rgba(0, 120, 140, 0.06);\n  --hud-panel-solid: #DFEEF2;\n  --fg: #052C33;\n  --muted: #3A6D77;\n  --line: rgba(0, 122, 140, 0.36);\n  --accent: #007A8C;\n  --hud-amber: #B45309;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #007A8C;\n  --chip: rgba(0, 122, 140, 0.12);\n  --chip-fg: #005B69;\n  --err-bg: rgba(180, 83, 9, 0.12);\n  --err-fg: #9A3412;\n  --hud-scan: rgba(0, 122, 140, 0.035);\n  --hud-dot: rgba(0, 122, 140, 0.13);\n  --hud-glow: rgba(0, 122, 140, 0.28);\n  background:\n    repeating-linear-gradient(0deg, var(--hud-scan) 0px, var(--hud-scan) 1px, transparent 1px, transparent 3px),\n    radial-gradient(var(--hud-dot) 1px, transparent 1px),\n    #EBF5F7;\n  background-size: 100% 100%, 16px 16px, auto;\n  border: 1px solid rgba(0, 122, 140, 0.58);\n  box-shadow: 0 18px 44px rgba(5, 44, 51, 0.18);\n}\n\n/* Replace default purple glow with clean cockpit cyan shadow */\n#yta-panel[data-style=\"futuristic-hud\"]::after { display: none !important; }\n\n/* STRICT 0px border-radius EVERYWHERE inside D05 */\n#yta-panel[data-style=\"futuristic-hud\"],\n#yta-panel[data-style=\"futuristic-hud\"] *,\n#yta-panel[data-style=\"futuristic-hud\"] *::before,\n#yta-panel[data-style=\"futuristic-hud\"] *::after {\n  border-radius: 0px !important;\n}\n\n/* ---- Telemetry Cockpit Header Strip & Tactical Typography ---- */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-chromebar {\n  grid-area: chrome;\n  display: flex;\n  background: var(--hud-panel-solid);\n  border-bottom: 1px solid var(--accent);\n  color: var(--accent);\n  font-family: var(--mono-ff);\n  letter-spacing: 0.08em;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-cbmid {\n  display: inline;\n  color: var(--hud-amber);\n  font-weight: 700;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-head {\n  border-bottom: 1px solid var(--line);\n  padding: 7px 10px;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-title > span:nth-child(2),\n#yta-panel[data-style=\"futuristic-hud\"] .yta-herobadge,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-herosrc,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-albl,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-sl {\n  font-family: var(--mono-ff);\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-title > span:nth-child(2) {\n  font-size: 12px;\n  color: var(--accent);\n  font-weight: 700;\n}\n\n/* ---- 58px Left Tactical Micro-Icon Rail ---- */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabrow {\n  background: var(--hud-panel-solid);\n  border-right: 1px solid var(--line);\n  padding: 8px 4px;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabs { gap: 6px; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabs button {\n  flex-direction: column;\n  gap: 3px;\n  padding: 7px 2px;\n  border: 1px solid var(--line);\n  background: var(--surface);\n  color: var(--muted);\n  transition: all 80ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tico { display: inline-flex; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tlbl { display: none; }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabs button::after {\n  content: attr(data-short);\n  font: 700 8.5px/1 var(--mono-ff);\n  letter-spacing: 0.06em;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabs button:hover {\n  border-color: var(--accent);\n  color: var(--fg);\n  box-shadow: 0 0 12px var(--hud-glow);\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-tabs button.on {\n  background: color-mix(in srgb, var(--accent) 22%, transparent) !important;\n  border-color: var(--accent);\n  color: var(--fg);\n  clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);\n  box-shadow: 0 0 14px var(--hud-glow) !important;\n}\n\n/* ---- 45\u00b0 Chamfered Corners (clip-path) + Glowing Expanding L-Brackets ---- */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-hero,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-chipq,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-acard,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-compbox,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-cmdbox {\n  position: relative;\n  clip-path: polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px);\n  border: 1px solid var(--line);\n  background:\n    linear-gradient(135deg, var(--accent) 0px, var(--accent) 9.6px, transparent 10px),\n    linear-gradient(-45deg, var(--accent) 0px, var(--accent) 9.6px, transparent 10px),\n    var(--hud-panel-solid);\n  transition: border-color 80ms cubic-bezier(0.1, 0.9, 0.2, 1), box-shadow 80ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-hero:hover,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-chipq:hover,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-acard:hover {\n  border-color: var(--accent);\n  box-shadow: 0 0 15px var(--hud-glow);\n  transform: none;\n}\n\n/* 8px x 8px Glowing L-Shaped Targeting Reticles on UN-CHAMFERED 90\u00b0 corners (Top-Right & Bottom-Left) expanding +2px on hover */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-hero::before,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-chipq::before,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-acard::before {\n  content: \"\";\n  position: absolute;\n  right: 4px; top: 4px;\n  width: 8px; height: 8px;\n  border-right: 2px solid var(--accent);\n  border-top: 2px solid var(--accent);\n  box-shadow: 0 0 6px var(--hud-glow);\n  pointer-events: none;\n  transition: transform 80ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-hero::after,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-chipq::after,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-acard::after {\n  content: \"\";\n  position: absolute;\n  left: 4px; bottom: 4px;\n  width: 8px; height: 8px;\n  border-left: 2px solid var(--accent);\n  border-bottom: 2px solid var(--accent);\n  box-shadow: 0 0 6px var(--hud-glow);\n  pointer-events: none;\n  transition: transform 80ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-hero:hover::before,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-chipq:hover::before,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-acard:hover::before { transform: translate(2px, -2px); }\n#yta-panel[data-style=\"futuristic-hud\"] .yta-hero:hover::after,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-chipq:hover::after,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-acard:hover::after { transform: translate(-2px, 2px); }\n\n/* Telemetry micro-tag badge in amber accent */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-herosrc {\n  color: var(--hud-amber);\n  font-weight: 700;\n}\n\n/* ---- Chamfered Primary Buttons & Tactical Rocker Toggles ---- */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"futuristic-hud\"] .yta-send.ready,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  font-family: var(--mono-ff);\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-herobtn:not(.pri) {\n  border: 1px solid var(--line);\n  background: var(--surface);\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  font-size: 10.5px;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-cppill,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-pillbtn,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-msel-mini {\n  font-family: var(--mono-ff);\n  font-size: 10px;\n  text-transform: uppercase;\n  letter-spacing: 0.05em;\n  border: 1px solid var(--line);\n  background: var(--hud-panel-solid);\n}\n\n/* Segmented Tactical Rocker Switch (.yta-switch) with glowing LED bar */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-switch {\n  background: var(--hud-panel-solid);\n  border: 1px solid var(--line);\n  height: 22px;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-switch .yta-knob {\n  top: 2px; left: 2px;\n  width: 16px; height: 16px;\n  background: var(--muted);\n  transition: transform 80ms linear, background 80ms linear;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-switch.on {\n  border-color: var(--accent);\n  background: color-mix(in srgb, var(--accent) 16%, var(--hud-panel-solid));\n  box-shadow: 0 0 10px var(--hud-glow);\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-switch.on .yta-knob {\n  transform: translateX(20px);\n  background: var(--accent);\n  box-shadow: 0 0 8px var(--accent);\n}\n\n/* Sharp angular miter charts / sparklines */\n#yta-panel[data-style=\"futuristic-hud\"] .yta-cbspark polyline {\n  stroke-linejoin: miter;\n  stroke-linecap: square;\n}\n#yta-panel[data-style=\"futuristic-hud\"] .yta-sheet,\n#yta-panel[data-style=\"futuristic-hud\"] .yta-lib {\n  background: var(--bg);\n}\n\n\n/* ==========================================================================\n   D06 \u2014 INDUSTRIAL UI (Teenage Engineering / Braun / Pro-Audio Rack Hardware)\n   src/styles/themes/d06-industrial.css\n   Machined 3D bevels, recessed dark LCD/OLED wells, 60ms keycap depression,\n   corner hex/phillips screws, ventilation grille slots, mechanical knurled toggles!\n   ========================================================================== */\n\n/* ---- Light Mode (Signature Anodized Aluminum Chassis + Dark Recessed LCD) ---- */\n#yta-panel[data-style=\"industrial\"],\n#yta-panel[data-style=\"industrial\"][data-mode=\"light\"] {\n  --bg: #D8DCE0;\n  --ind-panel: #E4E7EB;\n  --ind-lcd: #14191D;\n  --ind-lcd-fg: #38F28B;\n  --ind-lcd-amber: #FFB800;\n  --ind-lcd-muted: #7B919E;\n  --ind-bevel-hi: rgba(255, 255, 255, 0.58);\n  --ind-bevel-left: rgba(255, 255, 255, 0.36);\n  --ind-bevel-lo: rgba(0, 0, 0, 0.45);\n  --ind-bevel-rt: rgba(0, 0, 0, 0.35);\n  --ind-key-shadow: #1A1D21;\n  --ind-engrave: 0 1px 0 rgba(255, 255, 255, 0.45);\n  --surface: #E4E7EB;\n  --fg: #1A1D21;\n  --muted: #4D5560;\n  --line: rgba(26, 29, 33, 0.24);\n  --accent: #FF4F00;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #D94100;\n  --chip: rgba(255, 79, 0, 0.14);\n  --chip-fg: #B83700;\n  --err-bg: rgba(255, 79, 0, 0.14);\n  --err-fg: #B83700;\n  --r: 6px; --rb: 3px; --rc: 3px; --rchip: 3px; --padx: 12px; --row-h: 36px;\n  --ff: \"IBM Plex Mono\", \"DIN Alternate\", \"Bahnschrift\", var(--mono-ff);\n  background:\n    /* 4 corner machined Phillips/Hex screw heads */\n    radial-gradient(circle at 10px 10px, #4B535D 0 1px, #9AA3AE 1.2px 3px, #2B3036 3.5px, transparent 4.2px),\n    radial-gradient(circle at calc(100% - 10px) 10px, #4B535D 0 1px, #9AA3AE 1.2px 3px, #2B3036 3.5px, transparent 4.2px),\n    radial-gradient(circle at 10px calc(100% - 10px), #4B535D 0 1px, #9AA3AE 1.2px 3px, #2B3036 3.5px, transparent 4.2px),\n    radial-gradient(circle at calc(100% - 10px) calc(100% - 10px), #4B535D 0 1px, #9AA3AE 1.2px 3px, #2B3036 3.5px, transparent 4.2px),\n    linear-gradient(180deg, #E2E6EA 0%, #D8DCE0 46%, #CBD1D7 100%);\n  border-top: 2px solid var(--ind-bevel-hi);\n  border-left: 2px solid var(--ind-bevel-left);\n  border-bottom: 3px solid var(--ind-bevel-lo);\n  border-right: 3px solid var(--ind-bevel-rt);\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 22px 48px rgba(10, 14, 20, 0.42);\n}\n\n/* ---- Dark Mode (Powder-Coated Pro-Audio Steel Chassis + Recessed OLED) ---- */\n#yta-panel[data-style=\"industrial\"][data-mode=\"dark\"] {\n  --bg: #1C1E21;\n  --ind-panel: #26292E;\n  --ind-lcd: #0B0E11;\n  --ind-lcd-fg: #4ADE80;\n  --ind-lcd-amber: #FF9E2C;\n  --ind-lcd-muted: #6C7D8A;\n  --ind-bevel-hi: rgba(255, 255, 255, 0.16);\n  --ind-bevel-left: rgba(255, 255, 255, 0.1);\n  --ind-bevel-lo: rgba(0, 0, 0, 0.72);\n  --ind-bevel-rt: rgba(0, 0, 0, 0.56);\n  --ind-key-shadow: #090B0D;\n  --ind-engrave: 0 -1px 0 rgba(0, 0, 0, 0.6);\n  --surface: #26292E;\n  --fg: #E5E7EB;\n  --muted: #9CA3AF;\n  --line: rgba(255, 255, 255, 0.12);\n  --accent: #FF8A00;\n  --on-accent: #120B02;\n  --accent-fg: #120B02;\n  --link: #FFA438;\n  --chip: rgba(255, 138, 0, 0.16);\n  --chip-fg: #FFB04D;\n  --err-bg: rgba(255, 138, 0, 0.16);\n  --err-fg: #FFB04D;\n  background:\n    radial-gradient(circle at 10px 10px, #111316 0 1px, #474D57 1.2px 3px, #090B0D 3.5px, transparent 4.2px),\n    radial-gradient(circle at calc(100% - 10px) 10px, #111316 0 1px, #474D57 1.2px 3px, #090B0D 3.5px, transparent 4.2px),\n    radial-gradient(circle at 10px calc(100% - 10px), #111316 0 1px, #474D57 1.2px 3px, #090B0D 3.5px, transparent 4.2px),\n    radial-gradient(circle at calc(100% - 10px) calc(100% - 10px), #111316 0 1px, #474D57 1.2px 3px, #090B0D 3.5px, transparent 4.2px),\n    linear-gradient(180deg, #22252A 0%, #1C1E21 55%, #16181B 100%);\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 24px 56px rgba(0, 0, 0, 0.72);\n}\n\n/* Disable stray outer purple glow & enable brushed metal micro-grain */\n#yta-panel[data-style=\"industrial\"]::after { display: none !important; }\n#yta-panel[data-style=\"industrial\"] .yta-noise {\n  display: block;\n  opacity: 0.032;\n  background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\");\n}\n\n/* ---- Rack Telemetry Strip with LEDs + Machined Ventilation Grille Slots ---- */\n#yta-panel[data-style=\"industrial\"] .yta-chromebar {\n  display: flex;\n  background: var(--ind-lcd);\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  color: var(--ind-lcd-fg);\n  padding: 6px 20px;\n  font-family: var(--ff);\n  letter-spacing: 0.08em;\n}\n#yta-panel[data-style=\"industrial\"] .yta-cbdot {\n  background: #22C55E;\n  box-shadow: 0 0 7px #22C55E;\n}\n#yta-panel[data-style=\"industrial\"] .yta-cbdot2 {\n  display: block;\n  background: var(--accent);\n  box-shadow: 0 0 6px var(--accent);\n}\n#yta-panel[data-style=\"industrial\"] .yta-cbmid {\n  display: inline;\n  color: var(--ind-lcd-amber);\n}\n#yta-panel[data-style=\"industrial\"] .yta-chromebar .yta-cbright {\n  color: var(--ind-lcd-muted);\n}\n#yta-panel[data-style=\"industrial\"] .yta-chromebar::after {\n  content: \"\";\n  width: 34px;\n  height: 10px;\n  margin-left: 8px;\n  flex: none;\n  border-radius: 1px;\n  background: repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.22) 0 2px, transparent 2px 5px);\n}\n\n/* ---- Engraved Instrument Header + Ventilation Slots ---- */\n#yta-panel[data-style=\"industrial\"] .yta-head {\n  position: relative;\n  background: var(--ind-panel);\n  border-top: 1px solid var(--ind-bevel-hi);\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  padding: 10px 12px 9px 14px;\n}\n#yta-panel[data-style=\"industrial\"] .yta-title > span:nth-child(2),\n#yta-panel[data-style=\"industrial\"] .yta-sl,\n#yta-panel[data-style=\"industrial\"] .yta-h {\n  font-family: var(--ff);\n  text-transform: uppercase;\n  letter-spacing: 0.09em;\n  font-weight: 700;\n  text-shadow: var(--ind-engrave);\n}\n#yta-panel[data-style=\"industrial\"] .yta-head .yta-ib,\n#yta-panel[data-style=\"industrial\"] .yta-gear2 {\n  border-radius: 3px;\n  background: var(--ind-panel);\n  border-top: 1px solid var(--ind-bevel-hi);\n  border-left: 1px solid var(--ind-bevel-left);\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  border-right: 2px solid var(--ind-bevel-rt);\n  box-shadow: 0 2px 0 var(--ind-key-shadow), inset 0 1px 0 var(--ind-bevel-hi);\n  transition: transform 60ms ease-out, box-shadow 60ms ease-out;\n}\n#yta-panel[data-style=\"industrial\"] .yta-head .yta-ib:active,\n#yta-panel[data-style=\"industrial\"] .yta-gear2:active {\n  transform: translateY(2px);\n  box-shadow: 0 1px 0 var(--ind-key-shadow);\n}\n\n/* ---- Mechanical Tactile Keycap Tabs ---- */\n#yta-panel[data-style=\"industrial\"] .yta-tabs {\n  background: color-mix(in srgb, var(--bg) 78%, #000 22%);\n  border: 1px solid var(--ind-bevel-lo);\n  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.34);\n  border-radius: 3px;\n  padding: 4px;\n  gap: 4px;\n}\n#yta-panel[data-style=\"industrial\"] .yta-tabs .yta-thumb { display: none !important; }\n#yta-panel[data-style=\"industrial\"] .yta-tabs button {\n  border-radius: 3px;\n  background: var(--ind-panel);\n  color: var(--fg);\n  font-family: var(--ff);\n  font-size: 11px;\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.05em;\n  border-top: 1px solid var(--ind-bevel-hi);\n  border-left: 1px solid var(--ind-bevel-left);\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  border-right: 2px solid var(--ind-bevel-rt);\n  box-shadow: 0 3px 0 var(--ind-key-shadow), inset 0 1px 0 var(--ind-bevel-hi);\n  transition: transform 60ms ease-out, box-shadow 60ms ease-out;\n}\n#yta-panel[data-style=\"industrial\"] .yta-tabs button:active {\n  transform: translateY(2px);\n  box-shadow: 0 1px 0 var(--ind-key-shadow);\n}\n#yta-panel[data-style=\"industrial\"] .yta-tabs button.on {\n  background: var(--accent) !important;\n  color: var(--on-accent) !important;\n  border-top-color: rgba(255, 255, 255, 0.4);\n  border-bottom-color: rgba(0, 0, 0, 0.55);\n  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35), 0 1px 0 var(--ind-key-shadow) !important;\n  transform: translateY(1px);\n}\n\n/* ---- Recessed Dark LCD Timeline Well ---- */\n#yta-panel[data-style=\"industrial\"] .yta-minitl {\n  margin: 6px var(--padx) 0;\n  padding: 6px 10px;\n  border-radius: 3px;\n  background: var(--ind-lcd);\n  border: 1px solid rgba(0, 0, 0, 0.6);\n  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.75);\n}\n#yta-panel[data-style=\"industrial\"] .yta-mtltrack {\n  height: 6px;\n  border-radius: 2px;\n  background: rgba(255, 255, 255, 0.1);\n}\n#yta-panel[data-style=\"industrial\"] .yta-mtlprog {\n  border-radius: 2px;\n  background: var(--ind-lcd-fg);\n  box-shadow: 0 0 8px color-mix(in srgb, var(--ind-lcd-fg) 65%, transparent);\n}\n#yta-panel[data-style=\"industrial\"] .yta-mtltime {\n  color: var(--ind-lcd-fg);\n  text-shadow: 0 0 6px color-mix(in srgb, var(--ind-lcd-fg) 45%, transparent);\n}\n\n/* ---- Hero Faceplate: Recessed Dark LCD Screen + Machined Bezel + Physical Keycaps ---- */\n#yta-panel[data-style=\"industrial\"] .yta-hero {\n  border-radius: 3px;\n  padding: 0;\n  background: var(--ind-panel);\n  border-top: 1px solid var(--ind-bevel-hi);\n  border-left: 1px solid var(--ind-bevel-left);\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  border-right: 2px solid var(--ind-bevel-rt);\n  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.22);\n}\n#yta-panel[data-style=\"industrial\"] .yta-herotop {\n  background: var(--ind-lcd);\n  padding: 7px 11px 4px;\n  border-bottom: 1px solid rgba(255, 255, 255, 0.08);\n  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.75);\n}\n#yta-panel[data-style=\"industrial\"] .yta-herobadge {\n  border-radius: 2px;\n  background: rgba(56, 242, 139, 0.14);\n  border: 1px solid color-mix(in srgb, var(--ind-lcd-fg) 45%, transparent);\n  color: var(--ind-lcd-fg);\n  text-transform: uppercase;\n  font-family: var(--ff);\n  font-size: 10px;\n}\n#yta-panel[data-style=\"industrial\"] .yta-herosrc {\n  color: var(--ind-lcd-amber);\n  font-weight: 700;\n}\n#yta-panel[data-style=\"industrial\"] .yta-herotitle {\n  background: var(--ind-lcd);\n  color: #ECFDF5;\n  padding: 4px 11px 9px;\n  margin: -8px 0 0;\n  font-family: var(--ff);\n  font-size: 12.5px;\n  line-height: 1.35;\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  box-shadow: inset 0 -2px 5px rgba(0, 0, 0, 0.65);\n}\n#yta-panel[data-style=\"industrial\"] .yta-heroacts {\n  padding: 8px 10px 10px;\n  gap: 7px;\n}\n\n/* ---- Recessed Dark LCD/OLED Metric & Chart Wells (EVEN in Light Aluminum Mode!) ---- */\n#yta-panel[data-style=\"industrial\"] .yta-acard {\n  border-radius: 3px;\n  background: var(--ind-lcd);\n  border: 1px solid rgba(0, 0, 0, 0.72);\n  border-bottom: 1px solid var(--ind-bevel-hi);\n  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.75);\n  color: var(--ind-lcd-fg);\n}\n#yta-panel[data-style=\"industrial\"] .yta-acard .yta-albl {\n  color: var(--ind-lcd-muted);\n  font-family: var(--ff);\n  letter-spacing: 0.08em;\n}\n#yta-panel[data-style=\"industrial\"] .yta-acard .yta-mval {\n  color: var(--ind-lcd-fg);\n  font-family: var(--ff);\n  font-size: 16px;\n  text-shadow: 0 0 8px color-mix(in srgb, var(--ind-lcd-fg) 45%, transparent);\n}\n#yta-panel[data-style=\"industrial\"] .yta-acard:nth-child(2n) .yta-mval {\n  color: var(--ind-lcd-amber);\n  text-shadow: 0 0 8px color-mix(in srgb, var(--ind-lcd-amber) 45%, transparent);\n}\n\n/* ---- Machined 3D Beveled Tactile Keys & Mechanical Keycap Depression (:active) ---- */\n#yta-panel[data-style=\"industrial\"] .yta-chipq,\n#yta-panel[data-style=\"industrial\"] .yta-grp,\n#yta-panel[data-style=\"industrial\"] .yta-gcard {\n  border-radius: 3px;\n  background: var(--ind-panel);\n  border-top: 1px solid var(--ind-bevel-hi);\n  border-left: 1px solid var(--ind-bevel-left);\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  border-right: 2px solid var(--ind-bevel-rt);\n  box-shadow: 0 3px 0 var(--ind-key-shadow), inset 0 1px 0 var(--ind-bevel-hi);\n  transition: transform 60ms ease-out, box-shadow 60ms ease-out, border-color 60ms ease-out;\n}\n#yta-panel[data-style=\"industrial\"] .yta-chipq:hover {\n  transform: none;\n  border-top-color: var(--accent);\n}\n#yta-panel[data-style=\"industrial\"] .yta-chipq:active,\n#yta-panel[data-style=\"industrial\"] .yta-gcard:active {\n  transform: translateY(2px);\n  box-shadow: 0 1px 0 var(--ind-key-shadow);\n}\n#yta-panel[data-style=\"industrial\"] .yta-herobtn,\n#yta-panel[data-style=\"industrial\"] .yta-primary,\n#yta-panel[data-style=\"industrial\"] .yta-cppill,\n#yta-panel[data-style=\"industrial\"] .yta-pillbtn,\n#yta-panel[data-style=\"industrial\"] .yta-msel-mini,\n#yta-panel[data-style=\"industrial\"] .yta-send {\n  border-radius: 3px;\n  font-family: var(--ff);\n  font-weight: 700;\n  border-top: 1px solid var(--ind-bevel-hi);\n  border-left: 1px solid var(--ind-bevel-left);\n  border-bottom: 2px solid var(--ind-bevel-lo);\n  border-right: 2px solid var(--ind-bevel-rt);\n  box-shadow: 0 3px 0 var(--ind-key-shadow), inset 0 1px 0 rgba(255, 255, 255, 0.3);\n  transition: transform 60ms ease-out, box-shadow 60ms ease-out;\n}\n#yta-panel[data-style=\"industrial\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"industrial\"] .yta-cppill {\n  background: var(--ind-panel);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"industrial\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"industrial\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"industrial\"] .yta-send.ready,\n#yta-panel[data-style=\"industrial\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  border-top-color: rgba(255, 255, 255, 0.42);\n  border-left-color: rgba(255, 255, 255, 0.25);\n  border-bottom-color: rgba(0, 0, 0, 0.55);\n  border-right-color: rgba(0, 0, 0, 0.45);\n  box-shadow: 0 3px 0 #111111, inset 0 1px 0 rgba(255, 255, 255, 0.3);\n}\n#yta-panel[data-style=\"industrial\"] .yta-herobtn:hover,\n#yta-panel[data-style=\"industrial\"] .yta-primary:hover { transform: none; }\n#yta-panel[data-style=\"industrial\"] .yta-herobtn:active,\n#yta-panel[data-style=\"industrial\"] .yta-primary:active,\n#yta-panel[data-style=\"industrial\"] .yta-cppill:active,\n#yta-panel[data-style=\"industrial\"] .yta-send:active {\n  transform: translateY(2px) !important;\n  box-shadow: 0 1px 0 #111111 !important;\n}\n\n/* ---- Recessed Composer Well ---- */\n#yta-panel[data-style=\"industrial\"] .yta-foot {\n  background: var(--bg);\n  border-top: 2px solid var(--ind-bevel-lo);\n  box-shadow: inset 0 1px 0 var(--ind-bevel-hi);\n}\n#yta-panel[data-style=\"industrial\"] .yta-compbox {\n  border-radius: 3px;\n  background: var(--ind-lcd);\n  border: 1px solid rgba(0, 0, 0, 0.72);\n  border-bottom-color: var(--ind-bevel-hi);\n  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.75);\n}\n#yta-panel[data-style=\"industrial\"] .yta-compbox textarea {\n  color: #ECFDF5;\n  caret-color: var(--ind-lcd-fg);\n}\n#yta-panel[data-style=\"industrial\"] .yta-compbox textarea::placeholder {\n  color: var(--ind-lcd-muted);\n}\n#yta-panel[data-style=\"industrial\"] .yta-compbox .yta-pillbtn,\n#yta-panel[data-style=\"industrial\"] .yta-compbox .yta-msel-mini {\n  background: var(--ind-panel);\n  color: var(--fg);\n  box-shadow: 0 2px 0 #0B0E11, inset 0 1px 0 var(--ind-bevel-hi);\n}\n#yta-panel[data-style=\"industrial\"] .yta-compbox .yta-cib {\n  color: var(--ind-lcd-muted);\n  border-radius: 3px;\n}\n#yta-panel[data-style=\"industrial\"] .yta-compbox .yta-cib:hover,\n#yta-panel[data-style=\"industrial\"] .yta-compbox .yta-cib.on {\n  color: var(--ind-lcd-fg);\n  background: rgba(56, 242, 139, 0.14);\n}\n\n/* ---- Mechanical Knurled Toggle Switch + LED Status Indicator ---- */\n#yta-panel[data-style=\"industrial\"] .yta-switch {\n  width: 48px;\n  height: 24px;\n  border-radius: 3px;\n  background: var(--ind-lcd);\n  border: 1px solid rgba(0, 0, 0, 0.72);\n  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.8);\n}\n#yta-panel[data-style=\"industrial\"] .yta-switch::before {\n  content: \"\";\n  position: absolute;\n  left: 6px;\n  top: 50%;\n  width: 5px;\n  height: 5px;\n  margin-top: -2.5px;\n  border-radius: 50%;\n  background: #334155;\n  transition: background 60ms ease-out, box-shadow 60ms ease-out;\n}\n#yta-panel[data-style=\"industrial\"] .yta-switch.on::before {\n  background: var(--ind-lcd-fg);\n  box-shadow: 0 0 6px var(--ind-lcd-fg);\n}\n#yta-panel[data-style=\"industrial\"] .yta-switch .yta-knob {\n  top: 2px;\n  left: 2px;\n  width: 18px;\n  height: 18px;\n  border-radius: 2px;\n  background:\n    repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.25) 0 1px, transparent 1px 3px),\n    linear-gradient(180deg, #CFD6DD, #9AA3AE);\n  border: 1px solid rgba(0, 0, 0, 0.55);\n  box-shadow: 0 2px 0 #0B0E11, inset 0 1px 0 rgba(255, 255, 255, 0.55);\n  transition: transform 60ms ease-out;\n}\n#yta-panel[data-style=\"industrial\"] .yta-switch.on .yta-knob {\n  transform: translateX(24px);\n  background:\n    repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.22) 0 1px, transparent 1px 3px),\n    linear-gradient(180deg, color-mix(in srgb, var(--accent) 82%, #FFF), var(--accent));\n}\n#yta-panel[data-style=\"industrial\"] .yta-sheet,\n#yta-panel[data-style=\"industrial\"] .yta-lib {\n  background: var(--bg);\n}\n\n\n/* ==========================================================================\n   D07 \u2014 MONOCHROME UI (Stark Swiss International Style x Raw Neo-Brutalism)\n   src/styles/themes/d07-monochrome.css\n   STRICT 0px radius EVERYWHERE, 0ms instant snap, 2px solid binary borders,\n   hard 4px offset shadows, pure #FFFFFF / #000000 contrast, [ON]/[OFF] switches!\n   ========================================================================== */\n\n/* ---- Dark Mode (Pure Inverted Brutalist \u2014 #000000 Canvas / #FFFFFF Ink) ---- */\n#yta-panel[data-style=\"monochrome\"],\n#yta-panel[data-style=\"monochrome\"][data-mode=\"dark\"] {\n  --mono-canvas: #000000;\n  --mono-ink: #FFFFFF;\n  --bg: #000000;\n  --surface: #000000;\n  --fg: #FFFFFF;\n  --muted: #FFFFFF;\n  --line: #FFFFFF;\n  --accent: #FFFFFF;\n  --on-accent: #000000;\n  --accent-fg: #000000;\n  --link: #FFFFFF;\n  --chip: #000000;\n  --chip-fg: #FFFFFF;\n  --err-bg: #FFFFFF;\n  --err-fg: #000000;\n  --r: 0px; --rb: 0px; --rc: 0px; --rchip: 0px; --padx: 14px; --row-h: 38px;\n  --ff: \"Helvetica Neue\", \"Inter\", Arial, sans-serif;\n  background: #000000;\n  border: 2px solid #FFFFFF;\n  box-shadow: 6px 6px 0px #FFFFFF;\n}\n\n/* ---- Light Mode (Pure Swiss Print \u2014 #FFFFFF Canvas / #000000 Ink) ---- */\n#yta-panel[data-style=\"monochrome\"][data-mode=\"light\"] {\n  --mono-canvas: #FFFFFF;\n  --mono-ink: #000000;\n  --bg: #FFFFFF;\n  --surface: #FFFFFF;\n  --fg: #000000;\n  --muted: #000000;\n  --line: #000000;\n  --accent: #000000;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #000000;\n  --chip: #FFFFFF;\n  --chip-fg: #000000;\n  --err-bg: #000000;\n  --err-fg: #FFFFFF;\n  background: #FFFFFF;\n  border: 2px solid #000000;\n  box-shadow: 6px 6px 0px #000000;\n}\n\n/* STRICT PROHIBITIONS: 0px radius EVERYWHERE, 0ms instant transitions, ZERO blur/glow/gradients */\n#yta-panel[data-style=\"monochrome\"]::before,\n#yta-panel[data-style=\"monochrome\"]::after {\n  display: none !important;\n  box-shadow: none !important;\n}\n#yta-panel[data-style=\"monochrome\"],\n#yta-panel[data-style=\"monochrome\"] *,\n#yta-panel[data-style=\"monochrome\"] *::before,\n#yta-panel[data-style=\"monochrome\"] *::after {\n  border-radius: 0px !important;\n  transition: none !important;\n  animation-duration: 0.01ms !important;\n  animation-delay: 0s !important;\n  -webkit-backdrop-filter: none !important;\n  backdrop-filter: none !important;\n}\n\n/* ---- Stark Inverted Brutalist Masthead ---- */\n#yta-panel[data-style=\"monochrome\"] .yta-head {\n  background: var(--mono-ink);\n  color: var(--mono-canvas);\n  border-bottom: 2px solid var(--mono-ink);\n  padding: 11px 12px 11px 14px;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-head .yta-ib,\n#yta-panel[data-style=\"monochrome\"] .yta-head .yta-ver {\n  color: var(--mono-canvas);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-head .yta-ib:hover {\n  background: var(--mono-canvas);\n  color: var(--mono-ink);\n  outline: 2px solid var(--mono-canvas);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-title > span:nth-child(2) {\n  text-transform: uppercase;\n  letter-spacing: 0.14em;\n  font-weight: 900;\n  font-size: 14px;\n}\n\n/* ---- Exposed Structural Grid Navigation ---- */\n#yta-panel[data-style=\"monochrome\"] .yta-tabrow {\n  margin: 0;\n  padding: 0;\n  gap: 0;\n  border-bottom: 2px solid var(--mono-ink);\n  background: var(--mono-canvas);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-tabs {\n  background: var(--mono-canvas);\n  padding: 0;\n  gap: 0;\n  box-shadow: none;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-tabs .yta-thumb { display: none !important; }\n#yta-panel[data-style=\"monochrome\"] .yta-tabs button {\n  padding: 10px 0;\n  font-size: 11.5px;\n  font-weight: 900;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n  color: var(--mono-ink);\n  border-right: 2px solid var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-tabs button:hover,\n#yta-panel[data-style=\"monochrome\"] .yta-tabs button.on {\n  background: var(--mono-ink) !important;\n  color: var(--mono-canvas) !important;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-gear2 {\n  background: var(--mono-canvas);\n  color: var(--mono-ink);\n  border: 0;\n  width: 38px;\n  height: 36px;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-gear2:hover {\n  background: var(--mono-ink);\n  color: var(--mono-canvas);\n}\n\n#yta-panel[data-style=\"monochrome\"] .yta-minitl {\n  background: var(--mono-canvas);\n  border-bottom: 2px solid var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-mtltrack {\n  height: 8px;\n  background: var(--mono-canvas);\n  border: 2px solid var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-mtlprog {\n  background: var(--mono-ink);\n}\n\n/* ---- Hard 4px Offset Shadows + Heavy 2px Structural Cards ---- */\n#yta-panel[data-style=\"monochrome\"] .yta-hero,\n#yta-panel[data-style=\"monochrome\"] .yta-acard,\n#yta-panel[data-style=\"monochrome\"] .yta-compbox,\n#yta-panel[data-style=\"monochrome\"] .yta-grp,\n#yta-panel[data-style=\"monochrome\"] .yta-gcard,\n#yta-panel[data-style=\"monochrome\"] .yta-cmdbox {\n  background: var(--mono-canvas);\n  color: var(--mono-ink);\n  border: 2px solid var(--mono-ink);\n  box-shadow: 4px 4px 0px var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-herobadge {\n  background: var(--mono-ink);\n  color: var(--mono-canvas);\n  font-weight: 900;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-herotitle {\n  font-weight: 900;\n  font-size: 16px;\n  letter-spacing: -0.02em;\n  text-align: left;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-albl,\n#yta-panel[data-style=\"monochrome\"] .yta-sl {\n  font-weight: 900;\n  letter-spacing: 0.1em;\n  text-transform: uppercase;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-mval {\n  font-weight: 900;\n  font-size: 20px;\n}\n\n/* ---- Strict Left-Aligned Swiss Numbered Grid (Instant 100% Binary Inversion!) ---- */\n#yta-panel[data-style=\"monochrome\"] .yta-chips {\n  grid-template-columns: 1fr;\n  gap: 0;\n  border: 2px solid var(--mono-ink);\n  box-shadow: 4px 4px 0px var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-chipq {\n  flex-direction: row;\n  align-items: center;\n  min-height: 46px;\n  padding: 10px 12px !important;\n  background: var(--mono-canvas);\n  color: var(--mono-ink);\n  border: 0;\n  border-bottom: 2px solid var(--mono-ink);\n  box-shadow: none;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-chipq:last-child { border-bottom: 0; }\n#yta-panel[data-style=\"monochrome\"] .yta-chhead { width: auto; gap: 10px; }\n#yta-panel[data-style=\"monochrome\"] .yta-chidx {\n  font-size: 18px;\n  font-weight: 900;\n  color: var(--mono-ink);\n  opacity: 1;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-chtxt {\n  flex: 1;\n  padding: 0 10px;\n  font-weight: 800;\n  text-align: left;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-charr {\n  order: 3;\n  font-size: 16px;\n  font-weight: 900;\n  color: var(--mono-ink);\n  opacity: 1;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-chipq:hover {\n  background: var(--mono-ink);\n  color: var(--mono-canvas);\n  transform: none;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-chipq:hover .yta-chidx,\n#yta-panel[data-style=\"monochrome\"] .yta-chipq:hover .yta-charr {\n  color: var(--mono-canvas);\n}\n\n/* ---- Hard Offset Brutalist Buttons (Invert on Hover, Hard-Shadow Press on Active!) ---- */\n#yta-panel[data-style=\"monochrome\"] .yta-herobtn,\n#yta-panel[data-style=\"monochrome\"] .yta-primary,\n#yta-panel[data-style=\"monochrome\"] .yta-cppill,\n#yta-panel[data-style=\"monochrome\"] .yta-pillbtn,\n#yta-panel[data-style=\"monochrome\"] .yta-msel-mini,\n#yta-panel[data-style=\"monochrome\"] .yta-send {\n  border: 2px solid var(--mono-ink);\n  background: var(--mono-canvas);\n  color: var(--mono-ink);\n  font-weight: 900;\n  text-transform: uppercase;\n  letter-spacing: 0.06em;\n  box-shadow: 4px 4px 0px var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"monochrome\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"monochrome\"] .yta-send.ready,\n#yta-panel[data-style=\"monochrome\"] .yta-bubble.user {\n  background: var(--mono-ink);\n  color: var(--mono-canvas);\n  border: 2px solid var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-herobtn:not(.pri):hover,\n#yta-panel[data-style=\"monochrome\"] .yta-cppill:hover,\n#yta-panel[data-style=\"monochrome\"] .yta-pillbtn:hover {\n  background: var(--mono-ink);\n  color: var(--mono-canvas);\n  transform: none;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-herobtn.pri:hover,\n#yta-panel[data-style=\"monochrome\"] .yta-primary:not(.ghost):hover,\n#yta-panel[data-style=\"monochrome\"] .yta-send.ready:hover {\n  background: var(--mono-canvas);\n  color: var(--mono-ink);\n  filter: none;\n  transform: none;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-herobtn:active,\n#yta-panel[data-style=\"monochrome\"] .yta-primary:active,\n#yta-panel[data-style=\"monochrome\"] .yta-cppill:active {\n  transform: translate(2px, 2px) !important;\n  box-shadow: 2px 2px 0px var(--mono-ink) !important;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-pillbtn,\n#yta-panel[data-style=\"monochrome\"] .yta-msel-mini,\n#yta-panel[data-style=\"monochrome\"] .yta-send {\n  box-shadow: 2px 2px 0px var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-foot {\n  border-top: 2px solid var(--mono-ink);\n  background: var(--mono-canvas);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-bubble.bot {\n  background: var(--mono-canvas);\n  border: 2px solid var(--mono-ink);\n  box-shadow: 4px 4px 0px var(--mono-ink);\n}\n\n/* ---- Square Binary [ ON ] / [ OFF ] Block Switches ---- */\n#yta-panel[data-style=\"monochrome\"] .yta-switch {\n  width: 56px;\n  height: 26px;\n  background: var(--mono-canvas);\n  border: 2px solid var(--mono-ink);\n  box-shadow: 3px 3px 0px var(--mono-ink);\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-switch .yta-knob { display: none !important; }\n#yta-panel[data-style=\"monochrome\"] .yta-switch::after {\n  content: \"[ OFF ]\";\n  font: 900 10px/1 var(--mono-ff);\n  color: var(--mono-ink);\n  letter-spacing: 0.04em;\n}\n#yta-panel[data-style=\"monochrome\"] .yta-switch.on {\n  background: var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-switch.on::after {\n  content: \"[ ON ]\";\n  color: var(--mono-canvas);\n}\n\n/* ---- Stark 2px Bordered Brutalist Block Scrollbar ---- */\n#yta-panel[data-style=\"monochrome\"] .yta-body,\n#yta-panel[data-style=\"monochrome\"] .yta-sheetbody,\n#yta-panel[data-style=\"monochrome\"] .yta-libbody {\n  scrollbar-width: auto;\n}\n#yta-panel[data-style=\"monochrome\"] ::-webkit-scrollbar { width: 10px; height: 10px; }\n#yta-panel[data-style=\"monochrome\"] ::-webkit-scrollbar-track {\n  background: var(--mono-canvas);\n  border-left: 2px solid var(--mono-ink);\n}\n#yta-panel[data-style=\"monochrome\"] ::-webkit-scrollbar-thumb {\n  background: var(--mono-ink);\n  border: 2px solid var(--mono-canvas);\n}\n#yta-panel[data-style=\"monochrome\"] .yta-sheet,\n#yta-panel[data-style=\"monochrome\"] .yta-lib {\n  background: var(--mono-canvas);\n}\n\n\n/* ==========================================================================\n   D08 \u2014 LINEAR STYLE (Obsidian Precision + Top-Lit 1px Gradient Borders)\n   src/styles/themes/d08-linear.css\n   124px recessed left sidebar with 1-4 kbd caps, overhead 1px gradient borders,\n   indigo radial aura, pointer-tracked 220px spotlight, calibrated Dark + Light!\n   ========================================================================== */\n\n/* ---- Dark Mode (Signature Linear.app Obsidian) ---- */\n#yta-panel[data-style=\"linear\"],\n#yta-panel[data-style=\"linear\"][data-mode=\"dark\"] {\n  --rail-w: 124px;\n  --bg: #08090A;\n  --lin-rail: #050607;\n  --surface: #101114;\n  --lin-elev: #18191E;\n  --lin-bdr-top: rgba(255, 255, 255, 0.14);\n  --lin-bdr-btm: rgba(255, 255, 255, 0.03);\n  --lin-spot: rgba(255, 255, 255, 0.065);\n  --lin-aura: rgba(94, 106, 210, 0.14);\n  --fg: #F7F8F8;\n  --muted: #8A8F98;\n  --line: rgba(255, 255, 255, 0.08);\n  --accent: #5E6AD2;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #9BA4F8;\n  --chip: rgba(94, 106, 210, 0.18);\n  --chip-fg: #B8BFFF;\n  --err-bg: rgba(239, 68, 68, 0.14);\n  --err-fg: #FCA5A5;\n  --r: 10px; --rb: 10px; --rc: 6px; --rchip: 6px; --padx: 12px; --row-h: 32px;\n  --ff: Inter, \"Plus Jakarta Sans\", -apple-system, \"Segoe UI\", sans-serif;\n  background:\n    radial-gradient(ellipse 70% 34% at 62% 0%, var(--lin-aura), transparent 72%),\n    #08090A;\n  border: 1px solid rgba(255, 255, 255, 0.11);\n  box-shadow: 0 26px 68px rgba(0, 0, 0, 0.76), inset 0 1px 0 rgba(255, 255, 255, 0.12);\n}\n\n/* ---- Light Mode (Precision Studio Light) ---- */\n#yta-panel[data-style=\"linear\"][data-mode=\"light\"] {\n  --bg: #F9FAFB;\n  --lin-rail: #F3F4F6;\n  --surface: #FFFFFF;\n  --lin-elev: #F3F4F6;\n  --lin-bdr-top: rgba(17, 24, 39, 0.13);\n  --lin-bdr-btm: rgba(17, 24, 39, 0.05);\n  --lin-spot: rgba(79, 70, 229, 0.06);\n  --lin-aura: rgba(79, 70, 229, 0.08);\n  --fg: #111827;\n  --muted: #6B7280;\n  --line: rgba(17, 24, 39, 0.09);\n  --accent: #4F46E5;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #4F46E5;\n  --chip: rgba(79, 70, 229, 0.1);\n  --chip-fg: #4338CA;\n  --err-bg: rgba(220, 38, 38, 0.08);\n  --err-fg: #B91C1C;\n  background:\n    radial-gradient(ellipse 70% 34% at 62% 0%, var(--lin-aura), transparent 72%),\n    #F9FAFB;\n  border: 1px solid rgba(17, 24, 39, 0.11);\n  box-shadow: 0 22px 54px rgba(17, 24, 39, 0.12), inset 0 1px 0 #FFFFFF;\n}\n\n#yta-panel[data-style=\"linear\"]::after { display: none !important; }\n\n/* ---- Tight-Tracked Header & Recessed Left Sidebar with 1\u20134 <kbd> Caps ---- */\n#yta-panel[data-style=\"linear\"] .yta-head {\n  background: var(--lin-rail);\n  border-bottom: 1px solid var(--line);\n  padding: 9px 10px 9px 12px;\n}\n#yta-panel[data-style=\"linear\"] .yta-title {\n  letter-spacing: -0.02em;\n  font-weight: 600;\n}\n#yta-panel[data-style=\"linear\"] .yta-tabrow {\n  background: var(--lin-rail);\n  border-right: 1px solid var(--line);\n  padding: 10px 7px;\n}\n#yta-panel[data-style=\"linear\"] .yta-tabs button {\n  position: relative;\n  justify-content: flex-start;\n  gap: 5px;\n  padding: 7px 6px;\n  border-radius: 6px;\n  font-size: 11px;\n  font-weight: 500;\n  letter-spacing: -0.02em;\n  color: var(--muted);\n  transition: background-color 150ms cubic-bezier(0.16, 1, 0.3, 1), color 150ms ease, box-shadow 150ms ease;\n}\n#yta-panel[data-style=\"linear\"] .yta-tico { display: inline-flex; opacity: 0.78; }\n#yta-panel[data-style=\"linear\"] .yta-tlbl { flex: 1; text-align: left; }\n#yta-panel[data-style=\"linear\"] .yta-tkey {\n  display: inline-grid;\n  place-items: center;\n  width: 16px;\n  height: 16px;\n  border-radius: 4px;\n  border: 1px solid color-mix(in srgb, var(--fg) 12%, transparent);\n  background: color-mix(in srgb, var(--fg) 4%, transparent);\n  box-shadow: 0 1px 0 color-mix(in srgb, var(--fg) 8%, transparent);\n  font: 600 9px/1 var(--mono-ff);\n  color: var(--muted);\n}\n#yta-panel[data-style=\"linear\"] .yta-tabs button:hover {\n  background: color-mix(in srgb, var(--fg) 5%, transparent);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"linear\"] .yta-tabs button.on {\n  background: color-mix(in srgb, var(--accent) 18%, transparent) !important;\n  color: var(--fg);\n  font-weight: 600;\n  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 34%, transparent), 0 0 14px color-mix(in srgb, var(--accent) 18%, transparent) !important;\n}\n#yta-panel[data-style=\"linear\"] .yta-tabs button.on .yta-tico { color: var(--accent); opacity: 1; }\n#yta-panel[data-style=\"linear\"] .yta-tabs button.on .yta-tkey {\n  border-color: color-mix(in srgb, var(--accent) 45%, transparent);\n  color: var(--fg);\n}\n\n/* ---- Top-Lit 1px Gradient Border Cards + Pointer-Tracking Spotlight ---- */\n#yta-panel[data-style=\"linear\"] .yta-hero,\n#yta-panel[data-style=\"linear\"] .yta-acard,\n#yta-panel[data-style=\"linear\"] .yta-compbox,\n#yta-panel[data-style=\"linear\"] .yta-grp,\n#yta-panel[data-style=\"linear\"] .yta-gcard {\n  position: relative;\n  border-radius: 10px;\n  border: 1px solid transparent;\n  background:\n    linear-gradient(180deg, var(--lin-elev) 0%, var(--surface) 100%) padding-box,\n    linear-gradient(180deg, var(--lin-bdr-top) 0%, var(--lin-bdr-btm) 100%) border-box;\n  box-shadow: inset 0 1px 0 color-mix(in srgb, #FFFFFF 8%, transparent);\n  transition: border-color 150ms cubic-bezier(0.16, 1, 0.3, 1), background 150ms ease, box-shadow 150ms ease;\n}\n#yta-panel[data-style=\"linear\"] .yta-hero::after,\n#yta-panel[data-style=\"linear\"] .yta-chipq::after,\n#yta-panel[data-style=\"linear\"] .yta-acard::after,\n#yta-panel[data-style=\"linear\"] .yta-gcard::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  opacity: 0;\n  background: radial-gradient(220px circle at var(--mouse-x) var(--mouse-y), var(--lin-spot), transparent 70%);\n  transition: opacity 150ms cubic-bezier(0.16, 1, 0.3, 1);\n}\n#yta-panel[data-style=\"linear\"] .yta-hero.yta-lit::after,\n#yta-panel[data-style=\"linear\"] .yta-chipq:hover::after,\n#yta-panel[data-style=\"linear\"] .yta-chipq.yta-lit::after,\n#yta-panel[data-style=\"linear\"] .yta-acard.yta-lit::after,\n#yta-panel[data-style=\"linear\"] .yta-gcard:hover::after {\n  opacity: 1;\n}\n\n#yta-panel[data-style=\"linear\"] .yta-herotitle {\n  letter-spacing: -0.02em;\n  font-weight: 600;\n}\n\n/* Precision compact hairline action rows */\n#yta-panel[data-style=\"linear\"] .yta-chips {\n  grid-template-columns: 1fr;\n  gap: 4px;\n}\n#yta-panel[data-style=\"linear\"] .yta-chipq {\n  position: relative;\n  flex-direction: row;\n  align-items: center;\n  min-height: 36px;\n  padding: 7px 10px !important;\n  border-radius: 8px;\n  border: 1px solid transparent;\n  background:\n    linear-gradient(180deg, var(--surface) 0%, var(--surface) 100%) padding-box,\n    linear-gradient(180deg, var(--lin-bdr-top) 0%, var(--lin-bdr-btm) 100%) border-box;\n  font-weight: 500;\n  font-size: 12px;\n  letter-spacing: -0.015em;\n  transition: background 150ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 150ms ease;\n}\n#yta-panel[data-style=\"linear\"] .yta-chhead { width: auto; }\n#yta-panel[data-style=\"linear\"] .yta-chtxt { flex: 1; padding: 0 8px; }\n#yta-panel[data-style=\"linear\"] .yta-chipq:hover {\n  transform: none;\n  background:\n    linear-gradient(180deg, var(--lin-elev) 0%, var(--surface) 100%) padding-box,\n    linear-gradient(180deg, color-mix(in srgb, var(--accent) 45%, var(--lin-bdr-top)) 0%, var(--lin-bdr-btm) 100%) border-box;\n}\n\n/* ---- Recessed Obsidian Chrome Buttons & Luminous Vertical Indigo CTA ---- */\n#yta-panel[data-style=\"linear\"] .yta-herobtn,\n#yta-panel[data-style=\"linear\"] .yta-primary,\n#yta-panel[data-style=\"linear\"] .yta-cppill,\n#yta-panel[data-style=\"linear\"] .yta-pillbtn,\n#yta-panel[data-style=\"linear\"] .yta-msel-mini,\n#yta-panel[data-style=\"linear\"] .yta-send {\n  border-radius: 6px;\n  transition: all 150ms cubic-bezier(0.16, 1, 0.3, 1);\n}\n#yta-panel[data-style=\"linear\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"linear\"] .yta-cppill,\n#yta-panel[data-style=\"linear\"] .yta-pillbtn,\n#yta-panel[data-style=\"linear\"] .yta-msel-mini {\n  background: var(--lin-elev);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"linear\"] .yta-herobtn:not(.pri):hover,\n#yta-panel[data-style=\"linear\"] .yta-cppill:hover {\n  border-color: color-mix(in srgb, var(--fg) 22%, transparent);\n  transform: none;\n}\n#yta-panel[data-style=\"linear\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"linear\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"linear\"] .yta-send.ready,\n#yta-panel[data-style=\"linear\"] .yta-bubble.user {\n  background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 85%, #FFFFFF 15%) 0%, var(--accent) 100%);\n  color: #FFFFFF;\n  border: 1px solid color-mix(in srgb, var(--accent) 70%, #FFFFFF 30%);\n  font-weight: 600;\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 1px 12px color-mix(in srgb, var(--accent) 42%, transparent);\n}\n#yta-panel[data-style=\"linear\"] .yta-compbox:focus-within {\n  box-shadow: 0 0 0 1px var(--accent), 0 0 18px color-mix(in srgb, var(--accent) 22%, transparent);\n}\n#yta-panel[data-style=\"linear\"] .yta-sheet,\n#yta-panel[data-style=\"linear\"] .yta-lib {\n  background: var(--bg);\n}\n\n\n/* ==========================================================================\n   D09 \u2014 FLUENT DESIGN 2 (Windows 11 Mica + 3px Accent Pill + Reveal Highlight)\n   src/styles/themes/d09-fluent.css\n   Left NavigationView rail + elevated Mica sheet, iconic 3px rounded Fluent\n   accent pills on tabs/cards/inputs (compressing to 60% on :active), Reveal glow!\n   ========================================================================== */\n\n/* ---- Light Mode (Windows 11 Mica Light) ---- */\n#yta-panel[data-style=\"fluent-2\"],\n#yta-panel[data-style=\"fluent-2\"][data-mode=\"light\"] {\n  --rail-w: 114px;\n  --bg: #F3F3F3;\n  --fl-mica: rgba(243, 243, 243, 0.9);\n  --fl-card: rgba(255, 255, 255, 0.72);\n  --fl-sheet: rgba(255, 255, 255, 0.82);\n  --fl-stroke: rgba(0, 0, 0, 0.08);\n  --fl-stroke-btm: rgba(0, 0, 0, 0.18);\n  --fl-reveal: rgba(0, 103, 192, 0.14);\n  --surface: rgba(255, 255, 255, 0.72);\n  --fg: #1A1A1A;\n  --muted: #5C5C5C;\n  --line: rgba(0, 0, 0, 0.09);\n  --accent: #0067C0;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #0067C0;\n  --chip: rgba(0, 103, 192, 0.11);\n  --chip-fg: #0055A0;\n  --err-bg: rgba(196, 43, 28, 0.1);\n  --err-fg: #C42B1C;\n  --r: 8px; --rb: 8px; --rc: 4px; --rchip: 4px; --padx: 14px; --row-h: 38px;\n  --ff: \"Segoe UI Variable\", \"Segoe UI\", system-ui, -apple-system, sans-serif;\n  background:\n    radial-gradient(ellipse 80% 50% at 15% 5%, rgba(0, 103, 192, 0.08), transparent 65%),\n    radial-gradient(ellipse 70% 50% at 88% 92%, rgba(96, 205, 255, 0.09), transparent 65%),\n    var(--fl-mica);\n  -webkit-backdrop-filter: blur(32px) saturate(135%);\n  backdrop-filter: blur(32px) saturate(135%);\n  border: 1px solid var(--fl-stroke);\n  border-bottom-color: var(--fl-stroke-btm);\n  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.06);\n}\n\n/* ---- Dark Mode (Windows 11 Mica Dark) ---- */\n#yta-panel[data-style=\"fluent-2\"][data-mode=\"dark\"] {\n  --bg: #202020;\n  --fl-mica: rgba(32, 32, 32, 0.9);\n  --fl-card: rgba(43, 43, 43, 0.8);\n  --fl-sheet: rgba(39, 39, 39, 0.86);\n  --fl-stroke: rgba(255, 255, 255, 0.08);\n  --fl-stroke-btm: rgba(0, 0, 0, 0.28);\n  --fl-reveal: rgba(96, 205, 255, 0.18);\n  --surface: rgba(43, 43, 43, 0.8);\n  --fg: #FFFFFF;\n  --muted: #B8B8B8;\n  --line: rgba(255, 255, 255, 0.09);\n  --accent: #60CDFF;\n  --on-accent: #002033;\n  --accent-fg: #002033;\n  --link: #7DD8FF;\n  --chip: rgba(96, 205, 255, 0.15);\n  --chip-fg: #7DD8FF;\n  --err-bg: rgba(255, 153, 164, 0.14);\n  --err-fg: #FF99A4;\n  background:\n    radial-gradient(ellipse 80% 50% at 15% 5%, rgba(96, 205, 255, 0.08), transparent 65%),\n    radial-gradient(ellipse 70% 50% at 88% 92%, rgba(0, 103, 192, 0.12), transparent 65%),\n    var(--fl-mica);\n  box-shadow: 0 24px 58px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.3);\n}\n\n#yta-panel[data-style=\"fluent-2\"]::after { display: none !important; }\n\n/* ---- Windows 11 Left NavigationView Rail + Iconic 3px Vertical Fluent Accent Pill ---- */\n#yta-panel[data-style=\"fluent-2\"] .yta-head { padding: 10px 10px 6px 14px; }\n#yta-panel[data-style=\"fluent-2\"] .yta-title { font-weight: 600; }\n#yta-panel[data-style=\"fluent-2\"] .yta-tabrow {\n  background: transparent;\n  padding: 6px 6px 10px;\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-tabs button {\n  position: relative;\n  justify-content: flex-start;\n  gap: 6px;\n  padding: 8px 6px 8px 11px;\n  border-radius: 4px;\n  font-size: 12px;\n  font-weight: 400;\n  color: var(--muted);\n  transition: background-color 167ms cubic-bezier(0.1, 0.9, 0.2, 1), color 167ms ease;\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-tico { display: inline-flex; }\n#yta-panel[data-style=\"fluent-2\"] .yta-tabs button:hover {\n  background: color-mix(in srgb, var(--fg) 5%, transparent);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-tabs button.on {\n  background: var(--fl-card) !important;\n  color: var(--fg);\n  font-weight: 600;\n  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08) !important;\n}\n/* SIGNATURE 3px Rounded Fluent Accent Pill on Active Nav Tab (compresses to 60% on :active!) */\n#yta-panel[data-style=\"fluent-2\"] .yta-tabs button.on::before {\n  content: \"\";\n  position: absolute;\n  left: 2px;\n  top: 50%;\n  transform: translateY(-50%);\n  width: 3px;\n  height: 16px;\n  border-radius: 999px;\n  background: var(--accent);\n  transition: height 167ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-tabs button.on:active::before {\n  height: 10px;\n}\n\n/* ---- Elevated Win11 Content Sheet nestled inside Mica Shell ---- */\n#yta-panel[data-style=\"fluent-2\"] .yta-minitl {\n  background: var(--fl-sheet);\n  border-top: 1px solid var(--fl-stroke);\n  border-left: 1px solid var(--fl-stroke);\n  border-top-left-radius: 8px;\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-main {\n  background: var(--fl-sheet);\n  border-left: 1px solid var(--fl-stroke);\n}\n\n/* ---- Mica Elevation Stroke Cards + 3px Pill + Pointer-Tracked Reveal Highlight ---- */\n#yta-panel[data-style=\"fluent-2\"] .yta-hero,\n#yta-panel[data-style=\"fluent-2\"] .yta-chipq,\n#yta-panel[data-style=\"fluent-2\"] .yta-acard,\n#yta-panel[data-style=\"fluent-2\"] .yta-grp,\n#yta-panel[data-style=\"fluent-2\"] .yta-gcard {\n  position: relative;\n  border-radius: 8px;\n  background: var(--fl-card);\n  border: 1px solid var(--fl-stroke);\n  border-bottom-color: var(--fl-stroke-btm);\n  transition: background-color 167ms cubic-bezier(0.1, 0.9, 0.2, 1), border-color 167ms ease;\n}\n/* 3px Fluent vertical accent pill on hero, metric cards, and active theme cards */\n#yta-panel[data-style=\"fluent-2\"] .yta-hero::before,\n#yta-panel[data-style=\"fluent-2\"] .yta-acard::before,\n#yta-panel[data-style=\"fluent-2\"] .yta-gcard.active::before {\n  content: \"\";\n  position: absolute;\n  left: 3px;\n  top: 10px;\n  bottom: 10px;\n  width: 3px;\n  border-radius: 999px;\n  background: var(--accent);\n  transition: transform 167ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-hero { padding-left: 16px; }\n#yta-panel[data-style=\"fluent-2\"] .yta-acard { padding-left: 15px; }\n#yta-panel[data-style=\"fluent-2\"] .yta-gcard.active:active::before {\n  transform: scaleY(0.6);\n}\n\n/* Fluent Reveal Highlight tracking --mouse-x / --mouse-y along borders & surfaces */\n#yta-panel[data-style=\"fluent-2\"] .yta-hero::after,\n#yta-panel[data-style=\"fluent-2\"] .yta-chipq::after,\n#yta-panel[data-style=\"fluent-2\"] .yta-acard::after,\n#yta-panel[data-style=\"fluent-2\"] .yta-gcard::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  opacity: 0;\n  background: radial-gradient(190px circle at var(--mouse-x) var(--mouse-y), var(--fl-reveal), transparent 68%);\n  transition: opacity 167ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-hero.yta-lit::after,\n#yta-panel[data-style=\"fluent-2\"] .yta-chipq:hover::after,\n#yta-panel[data-style=\"fluent-2\"] .yta-chipq.yta-lit::after,\n#yta-panel[data-style=\"fluent-2\"] .yta-acard.yta-lit::after,\n#yta-panel[data-style=\"fluent-2\"] .yta-gcard:hover::after {\n  opacity: 1;\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-chipq:hover {\n  transform: none;\n  border-color: color-mix(in srgb, var(--accent) 45%, var(--fl-stroke));\n}\n\n/* ---- 4px Fluent Buttons & Focused Input with Iconic 3px Bottom Fluent Accent Pill ---- */\n#yta-panel[data-style=\"fluent-2\"] .yta-herobtn,\n#yta-panel[data-style=\"fluent-2\"] .yta-primary,\n#yta-panel[data-style=\"fluent-2\"] .yta-cppill,\n#yta-panel[data-style=\"fluent-2\"] .yta-pillbtn,\n#yta-panel[data-style=\"fluent-2\"] .yta-msel-mini,\n#yta-panel[data-style=\"fluent-2\"] .yta-send {\n  border-radius: 4px;\n  transition: all 167ms cubic-bezier(0.1, 0.9, 0.2, 1);\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"fluent-2\"] .yta-cppill,\n#yta-panel[data-style=\"fluent-2\"] .yta-pillbtn,\n#yta-panel[data-style=\"fluent-2\"] .yta-msel-mini {\n  background: var(--fl-card);\n  border: 1px solid var(--fl-stroke);\n  border-bottom-color: var(--fl-stroke-btm);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"fluent-2\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"fluent-2\"] .yta-send.ready,\n#yta-panel[data-style=\"fluent-2\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  font-weight: 600;\n  border: 1px solid rgba(255, 255, 255, 0.12);\n  border-bottom-color: rgba(0, 0, 0, 0.25);\n}\n\n#yta-panel[data-style=\"fluent-2\"] .yta-compbox {\n  position: relative;\n  border-radius: 4px;\n  background: var(--fl-card);\n  border: 1px solid var(--fl-stroke);\n  border-bottom: 2px solid var(--fl-stroke-btm);\n  overflow: hidden;\n}\n/* 3px Fluent rounded bottom accent pill on focused composer! */\n#yta-panel[data-style=\"fluent-2\"] .yta-compbox::after {\n  content: \"\";\n  position: absolute;\n  left: 6px;\n  right: 6px;\n  bottom: 0;\n  height: 3px;\n  border-radius: 999px;\n  background: var(--accent);\n  transform: scaleX(0);\n  transition: transform 167ms cubic-bezier(0.1, 0.9, 0.2, 1);\n  pointer-events: none;\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-compbox:focus-within {\n  box-shadow: none;\n  border-bottom-color: transparent;\n}\n#yta-panel[data-style=\"fluent-2\"] .yta-compbox:focus-within::after {\n  transform: scaleX(1);\n}\n\n#yta-panel[data-style=\"fluent-2\"] .yta-sheet,\n#yta-panel[data-style=\"fluent-2\"] .yta-lib {\n  background: var(--bg);\n}\n#yta-panel[data-style=\"fluent-2\"][data-effects=\"reduced\"] {\n  background: var(--bg) !important;\n}\n\n\n/* ==========================================================================\n   D10 \u2014 SPATIAL GLASS (Apple visionOS Volumetric Glass + Floating Capsule Dock)\n   src/styles/themes/d10-spatial.css\n   44px blur saturate(200%), intense 1.5px top/left specular rim + bottom\n   refraction, 26px squircle window, 18px inner cards, 999px buttons & detached\n   floating bottom capsule dock, Gaze-inspired hover sheen + scale(1.025)!\n   ========================================================================== */\n\n/* ---- Dark Mode (Signature visionOS Volumetric Spatial Glass) ---- */\n#yta-panel[data-style=\"spatial-glass\"],\n#yta-panel[data-style=\"spatial-glass\"][data-mode=\"dark\"] {\n  --bg: rgba(128, 128, 136, 0.28);\n  --sp-glass: rgba(128, 128, 136, 0.28);\n  --sp-card: rgba(255, 255, 255, 0.12);\n  --sp-elev: rgba(255, 255, 255, 0.16);\n  --sp-dock: rgba(255, 255, 255, 0.16);\n  --sp-gaze: rgba(255, 255, 255, 0.28);\n  --sp-rim-hi: rgba(255, 255, 255, 0.58);\n  --sp-rim-lo: rgba(0, 0, 0, 0.28);\n  --surface: rgba(255, 255, 255, 0.12);\n  --fg: #FFFFFF;\n  --muted: rgba(255, 255, 255, 0.68);\n  --line: rgba(255, 255, 255, 0.24);\n  --accent: #FFFFFF;\n  --on-accent: #1C1C1E;\n  --accent-fg: #1C1C1E;\n  --link: #FFFFFF;\n  --chip: rgba(255, 255, 255, 0.18);\n  --chip-fg: #FFFFFF;\n  --err-bg: rgba(255, 69, 58, 0.22);\n  --err-fg: #FFD2CF;\n  --r: 26px; --rb: 18px; --rc: 999px; --rchip: 999px; --padx: 18px; --row-h: 42px;\n  --ff: -apple-system, \"SF Pro Display\", \"SF Pro Text\", \"Segoe UI\", system-ui, sans-serif;\n  background:\n    linear-gradient(160deg, rgba(160, 170, 190, 0.24) 0%, rgba(128, 128, 136, 0.28) 55%, rgba(62, 68, 82, 0.42) 100%),\n    rgba(28, 32, 42, 0.52);\n  -webkit-backdrop-filter: blur(44px) saturate(200%);\n  backdrop-filter: blur(44px) saturate(200%);\n  border: 1.5px solid rgba(255, 255, 255, 0.42);\n  box-shadow:\n    0 28px 56px rgba(0, 0, 0, 0.38),\n    inset 0 1.5px 1px var(--sp-rim-hi),\n    inset 0 -1px 1px var(--sp-rim-lo);\n}\n\n/* ---- Light Mode (visionOS Daylight Volumetric Glass) ---- */\n#yta-panel[data-style=\"spatial-glass\"][data-mode=\"light\"] {\n  --bg: rgba(240, 240, 245, 0.56);\n  --sp-glass: rgba(240, 240, 245, 0.56);\n  --sp-card: rgba(255, 255, 255, 0.58);\n  --sp-elev: rgba(255, 255, 255, 0.75);\n  --sp-dock: rgba(255, 255, 255, 0.68);\n  --sp-gaze: rgba(255, 255, 255, 0.72);\n  --sp-rim-hi: rgba(255, 255, 255, 0.92);\n  --sp-rim-lo: rgba(0, 0, 0, 0.14);\n  --surface: rgba(255, 255, 255, 0.58);\n  --fg: #1C1C1E;\n  --muted: rgba(28, 28, 30, 0.65);\n  --line: rgba(28, 28, 30, 0.13);\n  --accent: #1C1C1E;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #007AFF;\n  --chip: rgba(28, 28, 30, 0.1);\n  --chip-fg: #1C1C1E;\n  --err-bg: rgba(255, 59, 48, 0.12);\n  --err-fg: #C71F16;\n  background:\n    linear-gradient(160deg, rgba(255, 255, 255, 0.68) 0%, rgba(240, 240, 245, 0.56) 100%);\n  -webkit-backdrop-filter: blur(44px) saturate(200%);\n  backdrop-filter: blur(44px) saturate(200%);\n  border: 1.5px solid rgba(255, 255, 255, 0.85);\n  box-shadow:\n    0 28px 56px rgba(15, 23, 42, 0.18),\n    inset 0 1.5px 1px var(--sp-rim-hi),\n    inset 0 -1px 1px var(--sp-rim-lo);\n}\n\n#yta-panel[data-style=\"spatial-glass\"]::after { display: none !important; }\n\n/* Soft diffused volumetric backdrop tint orbs inside visionOS window */\n#yta-panel[data-style=\"spatial-glass\"] .yta-ambient { display: block; }\n#yta-panel[data-style=\"spatial-glass\"] .yta-ambient .o1 {\n  width: 240px; height: 240px; top: -40px; left: 10%;\n  background: radial-gradient(circle, rgba(255, 255, 255, 0.42), rgba(147, 197, 253, 0.22), transparent 72%);\n  opacity: 0.34;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-ambient .o2 {\n  width: 220px; height: 220px; bottom: -30px; right: 4%;\n  background: radial-gradient(circle, rgba(196, 181, 253, 0.34), rgba(96, 165, 250, 0.18), transparent 72%);\n  opacity: 0.28;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-ambient .o3 { display: none; }\n\n/* ---- Spatial Topology: Header -> Timeline -> Main -> Detached Floating Bottom Capsule Dock! ---- */\n#yta-panel[data-style=\"spatial-glass\"] .yta-head {\n  order: 1;\n  padding: 14px 14px 6px 20px;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-title { font-weight: 600; letter-spacing: -0.015em; }\n#yta-panel[data-style=\"spatial-glass\"] .yta-minitl {\n  order: 2;\n  border-bottom: 0;\n  background: none;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-main { order: 3; }\n\n/* Floating Bottom Spatial Capsule Dock (999px) */\n#yta-panel[data-style=\"spatial-glass\"] .yta-tabrow {\n  order: 5;\n  margin: 4px auto 12px;\n  padding: 4px 6px;\n  width: calc(100% - 26px);\n  border-radius: 999px;\n  background: var(--sp-dock);\n  -webkit-backdrop-filter: blur(44px) saturate(200%);\n  backdrop-filter: blur(44px) saturate(200%);\n  border: 1px solid var(--line);\n  box-shadow:\n    0 14px 34px rgba(0, 0, 0, 0.26),\n    inset 0 1.5px 1px var(--sp-rim-hi),\n    inset 0 -1px 1px var(--sp-rim-lo);\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-tabs {\n  background: none;\n  border: 0;\n  box-shadow: none;\n  padding: 0;\n  border-radius: 999px;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-tabs button {\n  border-radius: 999px;\n  font-weight: 500;\n  transition: transform 300ms cubic-bezier(0.25, 1, 0.5, 1), color 200ms ease;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"spatial-glass\"] .yta-tabs:not(.has-thumb) button.on {\n  border-radius: 999px;\n  background: var(--accent);\n  color: var(--on-accent);\n  font-weight: 600;\n  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-tabs button.on {\n  color: var(--on-accent);\n  font-weight: 600;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-gear2,\n#yta-panel[data-style=\"spatial-glass\"] .yta-head .yta-ib {\n  border-radius: 999px;\n  background: var(--sp-card);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0.5px var(--sp-rim-hi);\n  transition: transform 300ms cubic-bezier(0.25, 1, 0.5, 1), background-color 220ms ease;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-gear2:hover,\n#yta-panel[data-style=\"spatial-glass\"] .yta-head .yta-ib:hover {\n  transform: scale(1.06);\n  background: var(--sp-elev);\n}\n\n/* ---- 18px Inner Volumetric Cards + Gaze-Inspired Hover Sheen & scale(1.025) Lift! ---- */\n#yta-panel[data-style=\"spatial-glass\"] .yta-hero,\n#yta-panel[data-style=\"spatial-glass\"] .yta-chipq,\n#yta-panel[data-style=\"spatial-glass\"] .yta-acard,\n#yta-panel[data-style=\"spatial-glass\"] .yta-compbox,\n#yta-panel[data-style=\"spatial-glass\"] .yta-grp,\n#yta-panel[data-style=\"spatial-glass\"] .yta-gcard {\n  position: relative;\n  border-radius: 18px;\n  background: var(--sp-card);\n  -webkit-backdrop-filter: blur(36px) saturate(200%);\n  backdrop-filter: blur(36px) saturate(200%);\n  border: 1px solid var(--line);\n  box-shadow:\n    inset 0 1.5px 1px var(--sp-rim-hi),\n    inset 0 -1px 1px var(--sp-rim-lo),\n    0 10px 28px rgba(0, 0, 0, 0.14);\n  transition: transform 300ms cubic-bezier(0.25, 1, 0.5, 1), background-color 260ms ease, box-shadow 260ms ease;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-hero::after,\n#yta-panel[data-style=\"spatial-glass\"] .yta-chipq::after,\n#yta-panel[data-style=\"spatial-glass\"] .yta-acard::after,\n#yta-panel[data-style=\"spatial-glass\"] .yta-gcard::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  opacity: 0;\n  background: radial-gradient(240px circle at var(--mouse-x) var(--mouse-y), var(--sp-gaze), transparent 65%);\n  transition: opacity 260ms cubic-bezier(0.25, 1, 0.5, 1);\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-hero.yta-lit::after,\n#yta-panel[data-style=\"spatial-glass\"] .yta-chipq:hover::after,\n#yta-panel[data-style=\"spatial-glass\"] .yta-chipq.yta-lit::after,\n#yta-panel[data-style=\"spatial-glass\"] .yta-acard.yta-lit::after,\n#yta-panel[data-style=\"spatial-glass\"] .yta-gcard:hover::after {\n  opacity: 1;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-chipq:hover,\n#yta-panel[data-style=\"spatial-glass\"] .yta-acard:hover,\n#yta-panel[data-style=\"spatial-glass\"] .yta-gcard:hover {\n  background: var(--sp-elev);\n  transform: scale(1.025);\n  box-shadow:\n    inset 0 1.5px 1px var(--sp-rim-hi),\n    inset 0 -1px 1px var(--sp-rim-lo),\n    0 18px 36px rgba(0, 0, 0, 0.24);\n}\n\n/* ---- 999px Spatial Pill Buttons, Controls & Detached Composer ---- */\n#yta-panel[data-style=\"spatial-glass\"] .yta-herobtn,\n#yta-panel[data-style=\"spatial-glass\"] .yta-primary,\n#yta-panel[data-style=\"spatial-glass\"] .yta-cppill,\n#yta-panel[data-style=\"spatial-glass\"] .yta-pillbtn,\n#yta-panel[data-style=\"spatial-glass\"] .yta-msel-mini,\n#yta-panel[data-style=\"spatial-glass\"] .yta-send,\n#yta-panel[data-style=\"spatial-glass\"] .yta-cib {\n  border-radius: 999px;\n  transition: transform 300ms cubic-bezier(0.25, 1, 0.5, 1), background-color 240ms ease;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-herobtn:hover,\n#yta-panel[data-style=\"spatial-glass\"] .yta-primary:hover {\n  transform: scale(1.025);\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"spatial-glass\"] .yta-cppill,\n#yta-panel[data-style=\"spatial-glass\"] .yta-pillbtn,\n#yta-panel[data-style=\"spatial-glass\"] .yta-msel-mini {\n  background: var(--sp-card);\n  border: 1px solid var(--line);\n  box-shadow: inset 0 1px 0.5px var(--sp-rim-hi);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"spatial-glass\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"spatial-glass\"] .yta-send.ready,\n#yta-panel[data-style=\"spatial-glass\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  font-weight: 600;\n  border: 1px solid transparent;\n  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22);\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-foot {\n  border-top: 0;\n  padding-bottom: 4px !important;\n}\n#yta-panel[data-style=\"spatial-glass\"] .yta-sheet,\n#yta-panel[data-style=\"spatial-glass\"] .yta-lib {\n  background: rgba(24, 28, 38, 0.9);\n  -webkit-backdrop-filter: blur(44px) saturate(200%);\n  backdrop-filter: blur(44px) saturate(200%);\n}\n#yta-panel[data-style=\"spatial-glass\"][data-mode=\"light\"] .yta-sheet,\n#yta-panel[data-style=\"spatial-glass\"][data-mode=\"light\"] .yta-lib {\n  background: rgba(240, 240, 245, 0.92);\n}\n#yta-panel[data-style=\"spatial-glass\"][data-effects=\"reduced\"] {\n  background: #1C2029 !important;\n  --sp-card: #272D39;\n  --sp-elev: #313847;\n  --sp-dock: #272D39;\n}\n#yta-panel[data-style=\"spatial-glass\"][data-mode=\"light\"][data-effects=\"reduced\"] {\n  background: #ECEEF2 !important;\n  --sp-card: #FFFFFF;\n  --sp-elev: #FFFFFF;\n  --sp-dock: #FFFFFF;\n}\n\n\n/* ==========================================================================\n   D11 \u2014 CAD ENGINEERING (AutoCAD / Rhino 3D / SolidWorks Technical Workbench)\n   src/styles/themes/d11-cad.css\n   20px x 20px coordinate viewport grid, 2px tight radius, 1px property-tree\n   guide lines, 60ms linear snap, 4px x 4px solid corner selection vertices!\n   ========================================================================== */\n\n/* ---- Dark Mode (Graphite CAD Workbench) ---- */\n#yta-panel[data-style=\"cad-engineering\"],\n#yta-panel[data-style=\"cad-engineering\"][data-mode=\"dark\"] {\n  --rail-w: 108px;\n  --bg: #1A1D22;\n  --cad-panel: #21252B;\n  --cad-head: #14171C;\n  --cad-grid: rgba(226, 232, 240, 0.055);\n  --cad-axis: rgba(0, 210, 255, 0.16);\n  --cad-orange: #FF9F1C;\n  --surface: #21252B;\n  --fg: #E2E8F0;\n  --muted: #8E9AAB;\n  --line: #323842;\n  --accent: #00D2FF;\n  --on-accent: #071921;\n  --accent-fg: #071921;\n  --link: #38DCFF;\n  --chip: rgba(0, 210, 255, 0.14);\n  --chip-fg: #66E3FF;\n  --err-bg: rgba(255, 159, 28, 0.14);\n  --err-fg: #FFB347;\n  --r: 2px; --rb: 2px; --rc: 2px; --rchip: 2px; --padx: 10px; --row-h: 28px;\n  --ff: \"Bahnschrift\", \"Segoe UI\", system-ui, sans-serif;\n  background: #1A1D22;\n  border: 1px solid #323842;\n  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.65);\n}\n\n/* ---- Light Mode (Technical Gray CAD Sheet) ---- */\n#yta-panel[data-style=\"cad-engineering\"][data-mode=\"light\"] {\n  --bg: #E9ECEF;\n  --cad-panel: #F4F6F8;\n  --cad-head: #DDE2E7;\n  --cad-grid: rgba(30, 41, 59, 0.065);\n  --cad-axis: rgba(0, 102, 204, 0.16);\n  --cad-orange: #D97706;\n  --surface: #F4F6F8;\n  --fg: #1E293B;\n  --muted: #526071;\n  --line: #C6CDD5;\n  --accent: #0066CC;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #0055AA;\n  --chip: rgba(0, 102, 204, 0.11);\n  --chip-fg: #0055AA;\n  --err-bg: rgba(217, 119, 6, 0.12);\n  --err-fg: #B45309;\n  background: #E9ECEF;\n  border: 1px solid #B0B8C2;\n  box-shadow: 0 18px 44px rgba(15, 23, 42, 0.16);\n}\n\n#yta-panel[data-style=\"cad-engineering\"]::after { display: none !important; }\n\n/* Ultra-tight 2px radius across CAD workbench */\n#yta-panel[data-style=\"cad-engineering\"],\n#yta-panel[data-style=\"cad-engineering\"] .yta-hero,\n#yta-panel[data-style=\"cad-engineering\"] .yta-chipq,\n#yta-panel[data-style=\"cad-engineering\"] .yta-acard,\n#yta-panel[data-style=\"cad-engineering\"] .yta-compbox,\n#yta-panel[data-style=\"cad-engineering\"] .yta-herobtn,\n#yta-panel[data-style=\"cad-engineering\"] .yta-primary,\n#yta-panel[data-style=\"cad-engineering\"] .yta-cppill,\n#yta-panel[data-style=\"cad-engineering\"] .yta-pillbtn,\n#yta-panel[data-style=\"cad-engineering\"] .yta-msel-mini,\n#yta-panel[data-style=\"cad-engineering\"] .yta-send,\n#yta-panel[data-style=\"cad-engineering\"] .yta-grp,\n#yta-panel[data-style=\"cad-engineering\"] .yta-gcard,\n#yta-panel[data-style=\"cad-engineering\"] .yta-switch,\n#yta-panel[data-style=\"cad-engineering\"] .yta-switch .yta-knob {\n  border-radius: 2px;\n}\n\n/* ---- Compact CAD Header + Bottom Coordinate Breadcrumb Strip ---- */\n#yta-panel[data-style=\"cad-engineering\"] .yta-head {\n  background: var(--cad-head);\n  border-bottom: 1px solid var(--line);\n  padding: 6px 10px;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-head .yta-ib { width: 26px; height: 26px; border-radius: 2px; }\n#yta-panel[data-style=\"cad-engineering\"] .yta-title > span:nth-child(2) {\n  font-size: 12.5px;\n  font-weight: 700;\n  letter-spacing: 0.02em;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-chromebar {\n  grid-area: footbar;\n  display: flex;\n  background: var(--cad-head);\n  border-top: 1px solid var(--line);\n  color: var(--accent);\n  font-family: var(--mono-ff);\n  font-variant-numeric: tabular-nums;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-cbmid {\n  display: inline;\n  color: var(--cad-orange);\n}\n\n/* ---- Left Property-Tree Outliner with 1px Solid Vertical Indentation Guides ---- */\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabrow {\n  background: var(--cad-head);\n  border-right: 1px solid var(--line);\n  padding: 8px 6px;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabs {\n  position: relative;\n  padding-left: 10px;\n  border-left: 1px solid var(--line);\n  gap: 3px;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabs button {\n  position: relative;\n  justify-content: flex-start;\n  height: 27px;\n  padding: 4px 6px;\n  border-radius: 2px;\n  border: 1px solid transparent;\n  font: 600 11px/1 var(--mono-ff);\n  color: var(--muted);\n  transition: border-color 60ms linear, background-color 60ms linear, color 60ms linear;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabs button::before {\n  content: \"\";\n  position: absolute;\n  left: -11px;\n  top: 50%;\n  width: 9px;\n  height: 1px;\n  background: var(--line);\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabs button:hover {\n  border-color: var(--accent);\n  color: var(--fg);\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-tabs button.on {\n  background: color-mix(in srgb, var(--accent) 18%, transparent) !important;\n  border-color: var(--accent);\n  color: var(--fg);\n}\n\n/* ---- 20px x 20px Coordinate Crosshair Viewport Grid ---- */\n#yta-panel[data-style=\"cad-engineering\"] .yta-body {\n  background-color: var(--bg);\n  background-image:\n    linear-gradient(to right, var(--cad-grid) 1px, transparent 1px),\n    linear-gradient(to bottom, var(--cad-grid) 1px, transparent 1px),\n    linear-gradient(to right, var(--cad-axis) 1px, transparent 1px);\n  background-size: 20px 20px, 20px 20px, 100px 100px;\n}\n\n/* ---- CAD Cards + 4px x 4px Solid Corner Control-Point Selection Vertices! ---- */\n#yta-panel[data-style=\"cad-engineering\"] .yta-hero,\n#yta-panel[data-style=\"cad-engineering\"] .yta-chipq,\n#yta-panel[data-style=\"cad-engineering\"] .yta-acard,\n#yta-panel[data-style=\"cad-engineering\"] .yta-gcard {\n  position: relative;\n  background-color: var(--cad-panel);\n  border: 1px solid var(--line);\n  transition: border-color 60ms linear, background-color 60ms linear;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-hero,\n#yta-panel[data-style=\"cad-engineering\"] .yta-acard {\n  border-left: 2px solid var(--accent);\n}\n/* Crisp 1px selection bounding box + 4px x 4px solid corner vertices on hover & active hero! */\n#yta-panel[data-style=\"cad-engineering\"] .yta-hero,\n#yta-panel[data-style=\"cad-engineering\"] .yta-chipq:hover,\n#yta-panel[data-style=\"cad-engineering\"] .yta-acard:hover,\n#yta-panel[data-style=\"cad-engineering\"] .yta-gcard:hover,\n#yta-panel[data-style=\"cad-engineering\"] .yta-gcard.active {\n  border-color: var(--accent);\n  transform: none;\n  background-image:\n    linear-gradient(var(--accent), var(--accent)),\n    linear-gradient(var(--accent), var(--accent)),\n    linear-gradient(var(--accent), var(--accent)),\n    linear-gradient(var(--accent), var(--accent));\n  background-size: 4px 4px, 4px 4px, 4px 4px, 4px 4px;\n  background-position: top left, top right, bottom left, bottom right;\n  background-repeat: no-repeat;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-chidx,\n#yta-panel[data-style=\"cad-engineering\"] .yta-mval,\n#yta-panel[data-style=\"cad-engineering\"] .yta-herosrc,\n#yta-panel[data-style=\"cad-engineering\"] .yta-mtltime {\n  font-family: var(--mono-ff);\n  font-variant-numeric: tabular-nums;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-herosrc { color: var(--cad-orange); }\n\n/* Compact 26px\u201328px technical controls */\n#yta-panel[data-style=\"cad-engineering\"] .yta-herobtn {\n  height: 27px;\n  padding: 0 9px;\n  font-size: 11px;\n  transition: border-color 60ms linear;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"cad-engineering\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"cad-engineering\"] .yta-send.ready,\n#yta-panel[data-style=\"cad-engineering\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  font-weight: 700;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-compbox {\n  background: var(--cad-panel);\n  border: 1px solid var(--line);\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-compbox:focus-within {\n  border-color: var(--accent);\n  box-shadow: none;\n}\n#yta-panel[data-style=\"cad-engineering\"] .yta-sheet,\n#yta-panel[data-style=\"cad-engineering\"] .yta-lib {\n  background: var(--bg);\n}\n\n\n/* ==========================================================================\n   D12 \u2014 SCIENTIFIC TELEMETRY (Grafana / Mission Control Observability Console)\n   src/styles/themes/d12-telemetry.css\n   Titled metric panels with header bars + live status LED dots, 3px radius,\n   tight 8px gutters, Roboto Mono right-aligned metrics, oscilloscope ruler!\n   ========================================================================== */\n\n/* ---- Dark Mode (Signature Grafana Observability Console) ---- */\n#yta-panel[data-style=\"scientific-telemetry\"],\n#yta-panel[data-style=\"scientific-telemetry\"][data-mode=\"dark\"] {\n  --bg: #111217;\n  --tel-panel: #181B1F;\n  --tel-hdr: #1E2228;\n  --tel-green: #73BF69;\n  --tel-blue: #5794F2;\n  --tel-amber: #FADE2A;\n  --tel-red: #F2495C;\n  --surface: #181B1F;\n  --fg: #CCCCDC;\n  --muted: #8E929B;\n  --line: #2C3235;\n  --accent: #73BF69;\n  --on-accent: #09180B;\n  --accent-fg: #09180B;\n  --link: #5794F2;\n  --chip: rgba(115, 191, 105, 0.14);\n  --chip-fg: #73BF69;\n  --err-bg: rgba(242, 73, 92, 0.14);\n  --err-fg: #F2495C;\n  --r: 3px; --rb: 3px; --rc: 3px; --rchip: 3px; --padx: 10px; --row-h: 34px;\n  --ff: Inter, \"Segoe UI\", system-ui, sans-serif;\n  background: #111217;\n  border: 1px solid #2C3235;\n  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.68);\n}\n\n/* ---- Light Mode (Grafana Daylight Console) ---- */\n#yta-panel[data-style=\"scientific-telemetry\"][data-mode=\"light\"] {\n  --bg: #F4F5F7;\n  --tel-panel: #FFFFFF;\n  --tel-hdr: #F8F9FA;\n  --tel-green: #2F9E44;\n  --tel-blue: #1C7ED6;\n  --tel-amber: #D97706;\n  --tel-red: #E03131;\n  --surface: #FFFFFF;\n  --fg: #1F2937;\n  --muted: #6B7280;\n  --line: #DCE1E6;\n  --accent: #2F9E44;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #1C7ED6;\n  --chip: rgba(47, 158, 68, 0.11);\n  --chip-fg: #237A34;\n  --err-bg: rgba(224, 49, 49, 0.1);\n  --err-fg: #C92A2A;\n  background: #F4F5F7;\n  border: 1px solid #DCE1E6;\n  box-shadow: 0 18px 44px rgba(15, 23, 42, 0.12);\n}\n\n#yta-panel[data-style=\"scientific-telemetry\"]::after { display: none !important; }\n\n/* ---- Live Mission-Control Header Strip + Sparkline + Oscilloscope Ruler ---- */\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chromebar {\n  display: flex;\n  background: var(--tel-hdr);\n  border-bottom: 1px solid var(--line);\n  color: var(--tel-green);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-cbdot {\n  background: var(--tel-green);\n  box-shadow: 0 0 6px var(--tel-green);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-cbspark { display: block; }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-cbmid {\n  display: inline;\n  color: var(--tel-blue);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-tabs {\n  background: var(--tel-hdr);\n  border: 1px solid var(--line);\n  border-radius: 3px;\n  padding: 2px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-tabs button {\n  font-family: \"Roboto Mono\", var(--mono-ff);\n  font-size: 11px;\n  border-radius: 2px;\n  transition: color 120ms ease, background-color 120ms ease;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-tabs:not(.has-thumb) button.on {\n  background: var(--tel-panel);\n  border-bottom: 2px solid var(--tel-green);\n  border-radius: 2px;\n  color: var(--fg);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-mtltrack {\n  height: 11px;\n  border-radius: 2px;\n  background-image: repeating-linear-gradient(90deg, color-mix(in srgb, var(--fg) 22%, transparent) 0 1px, transparent 1px 14px);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-mtlprog { border-radius: 2px; }\n\n/* ---- MANDATORY Titled Grafana Metric Panels (Header Bar + Live LED Dot!) ---- */\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-hero {\n  padding: 0;\n  border-radius: 3px;\n  background: var(--tel-panel);\n  border: 1px solid var(--line);\n  border-top: 2px solid var(--tel-green);\n  transition: border-color 120ms ease;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-hero:hover { border-color: var(--tel-blue); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-herotop {\n  background: var(--tel-hdr);\n  border-bottom: 1px solid var(--line);\n  padding: 6px 10px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-herobadge {\n  border-radius: 2px;\n  font-family: \"Roboto Mono\", var(--mono-ff);\n  font-size: 10px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-herosrc {\n  font-family: \"Roboto Mono\", var(--mono-ff);\n  color: var(--tel-blue);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-herotitle {\n  padding: 5px 10px 0;\n  font-size: 13.5px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-heroacts { padding: 4px 10px 10px; }\n\n/* Tight 8px dashboard grid + titled query panels */\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chips,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-ametrics {\n  gap: 8px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq {\n  padding: 0 !important;\n  border-radius: 3px;\n  background: var(--tel-panel);\n  border: 1px solid var(--line);\n  transition: border-color 120ms ease;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq .yta-chhead {\n  background: var(--tel-hdr);\n  border-bottom: 1px solid var(--line);\n  padding: 5px 9px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq .yta-chidx {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-family: \"Roboto Mono\", var(--mono-ff);\n  color: var(--muted);\n  opacity: 1;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq .yta-chidx::before {\n  content: \"\";\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--tel-green);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq:nth-child(2) .yta-chidx::before { background: var(--tel-blue); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq:nth-child(3) .yta-chidx::before { background: var(--tel-amber); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq:nth-child(4) .yta-chidx::before { background: var(--tel-red); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq .yta-chtxt {\n  padding: 8px 9px 10px;\n  font-size: 12px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-chipq:hover {\n  transform: none;\n  border-color: var(--tel-blue);\n  background: var(--tel-panel);\n}\n\n/* Titled Grafana Metric Cards (.yta-acard): Full header bar + LED + Right-Aligned Roboto Mono Value! */\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard {\n  padding: 0;\n  gap: 0;\n  border-radius: 3px;\n  background: var(--tel-panel);\n  border: 1px solid var(--line);\n  overflow: hidden;\n  transition: border-color 120ms ease;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard:hover { border-color: var(--tel-green); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard .yta-albl {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  background: var(--tel-hdr);\n  border-bottom: 1px solid var(--line);\n  padding: 5px 9px;\n  font-family: \"Roboto Mono\", var(--mono-ff);\n  font-size: 9.5px;\n  color: var(--muted);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard .yta-albl::before {\n  content: \"\";\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--tel-green);\n  flex: none;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard:nth-child(2) .yta-albl::before { background: var(--tel-blue); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard:nth-child(3) .yta-albl::before { background: var(--tel-amber); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard:nth-child(4) .yta-albl::before { background: var(--tel-red); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard .yta-mval {\n  padding: 10px 10px;\n  text-align: right;\n  font-family: \"Roboto Mono\", var(--mono-ff);\n  font-size: 17px;\n  font-weight: 700;\n  font-variant-numeric: tabular-nums;\n  color: var(--tel-green);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard:nth-child(2) .yta-mval { color: var(--tel-blue); }\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-acard:nth-child(3) .yta-mval { color: var(--tel-amber); }\n\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-herobtn,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-primary,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-cppill,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-pillbtn,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-msel-mini,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-compbox,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-send {\n  border-radius: 3px;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-cppill,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-pillbtn,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-msel-mini {\n  font-family: \"Roboto Mono\", var(--mono-ff);\n  font-size: 10px;\n  background: var(--tel-hdr);\n  border-color: var(--line);\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-send.ready,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-bubble.user {\n  background: var(--tel-green);\n  color: var(--on-accent);\n  font-weight: 700;\n}\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-sheet,\n#yta-panel[data-style=\"scientific-telemetry\"] .yta-lib {\n  background: var(--bg);\n}\n\n\n/* ==========================================================================\n   D13 \u2014 SHADCN/UI STYLE (Vercel / Radix Zinc Design System)\n   src/styles/themes/d13-shadcn.css\n   Uniform 1px Zinc borders, 8px cards / 6px buttons / 999px badges, subtle\n   1px elevation shadow, MANDATORY Double Focus Ring (2px bg + 4px ring)!\n   ========================================================================== */\n\n/* ---- Light Mode (Pure Zinc Light) ---- */\n#yta-panel[data-style=\"shadcn-ui\"],\n#yta-panel[data-style=\"shadcn-ui\"][data-mode=\"light\"] {\n  --bg: #FFFFFF;\n  --sh-card: #FFFFFF;\n  --sh-muted: #F4F4F5;\n  --sh-ring: #18181B;\n  --surface: #FFFFFF;\n  --fg: #09090B;\n  --muted: #71717A;\n  --line: #E4E4E7;\n  --accent: #18181B;\n  --on-accent: #FAFAFA;\n  --accent-fg: #FAFAFA;\n  --link: #09090B;\n  --chip: #F4F4F5;\n  --chip-fg: #09090B;\n  --err-bg: #FEF2F2;\n  --err-fg: #DC2626;\n  --r: 8px; --rb: 8px; --rc: 6px; --rchip: 999px; --padx: 16px; --row-h: 36px;\n  --ff: \"Geist\", Inter, \"Segoe UI\", system-ui, sans-serif;\n  background: #FFFFFF;\n  border: 1px solid #E4E4E7;\n  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05), 0 14px 36px rgba(0, 0, 0, 0.08);\n}\n\n/* ---- Dark Mode (Pure Zinc Dark \u2014 #09090B) ---- */\n#yta-panel[data-style=\"shadcn-ui\"][data-mode=\"dark\"] {\n  --bg: #09090B;\n  --sh-card: #09090B;\n  --sh-muted: #27272A;\n  --sh-ring: #D4D4D8;\n  --surface: #09090B;\n  --fg: #FAFAFA;\n  --muted: #A1A1AA;\n  --line: #27272A;\n  --accent: #FAFAFA;\n  --on-accent: #09090B;\n  --accent-fg: #09090B;\n  --link: #FAFAFA;\n  --chip: #27272A;\n  --chip-fg: #FAFAFA;\n  --err-bg: rgba(239, 68, 68, 0.14);\n  --err-fg: #F87171;\n  background: #09090B;\n  border: 1px solid #27272A;\n  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.3), 0 20px 52px rgba(0, 0, 0, 0.65);\n}\n\n#yta-panel[data-style=\"shadcn-ui\"]::after { display: none !important; }\n\n/* ---- Geist / Inter Crisp Typography ---- */\n#yta-panel[data-style=\"shadcn-ui\"] .yta-title,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-herotitle,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-mval {\n  letter-spacing: -0.015em;\n  font-weight: 600;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-albl,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-sl {\n  font-weight: 500;\n  color: var(--muted);\n}\n\n/* ---- Zinc Segmented Tabs ---- */\n#yta-panel[data-style=\"shadcn-ui\"] .yta-tabs {\n  background: var(--sh-muted);\n  border: 1px solid var(--line);\n  border-radius: 8px;\n  padding: 3px;\n  box-shadow: none;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-tabs button {\n  border-radius: 6px;\n  font-weight: 500;\n  transition: color 150ms cubic-bezier(0.4, 0, 0.2, 1), background-color 150ms cubic-bezier(0.4, 0, 0.2, 1);\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-tabs:not(.has-thumb) button.on {\n  background: var(--bg);\n  border: 1px solid var(--line);\n  border-radius: 6px;\n  color: var(--fg);\n  font-weight: 600;\n  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);\n}\n\n/* ---- Uniform 1px Zinc Cards (8px radius, subtle 1px shadow) ---- */\n#yta-panel[data-style=\"shadcn-ui\"] .yta-hero,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-chipq,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-acard,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-grp,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-gcard {\n  border-radius: 8px;\n  background: var(--sh-card);\n  border: 1px solid var(--line);\n  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);\n  transition: background-color 150ms cubic-bezier(0.4, 0, 0.2, 1), border-color 150ms cubic-bezier(0.4, 0, 0.2, 1), opacity 150ms ease;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-chipq:hover,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-gcard:hover {\n  background: var(--sh-muted);\n  border-color: var(--line);\n  transform: none;\n}\n\n/* ---- 6px Buttons / Inputs & 999px Status Badges ---- */\n#yta-panel[data-style=\"shadcn-ui\"] .yta-herobtn,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-primary,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-compbox,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-send,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-pillbtn,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-msel-mini {\n  border-radius: 6px;\n  transition: background-color 150ms cubic-bezier(0.4, 0, 0.2, 1), opacity 150ms cubic-bezier(0.4, 0, 0.2, 1);\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-herobadge,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-cppill {\n  border-radius: 999px;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"shadcn-ui\"] .yta-cppill,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-pillbtn,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-msel-mini {\n  background: var(--bg);\n  border: 1px solid var(--line);\n  color: var(--fg);\n  font-weight: 500;\n  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-herobtn:not(.pri):hover,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-cppill:hover,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-pillbtn:hover {\n  background: var(--sh-muted);\n  border-color: var(--line);\n  transform: none;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"shadcn-ui\"] .yta-send.ready,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  border: 1px solid var(--accent);\n  font-weight: 500;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-herobtn.pri:hover,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-primary:not(.ghost):hover,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-send.ready:hover {\n  opacity: 0.9;\n  filter: none;\n  transform: none;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-compbox {\n  background: var(--bg);\n  border: 1px solid var(--line);\n  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);\n}\n\n/* ---- MANDATORY SIGNATURE DOUBLE FOCUS RING (2px var(--bg) + 4px var(--sh-ring)) ---- */\n#yta-panel[data-style=\"shadcn-ui\"] button:focus-visible,\n#yta-panel[data-style=\"shadcn-ui\"] select:focus-visible,\n#yta-panel[data-style=\"shadcn-ui\"] input:focus-visible,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-gcard:focus-visible,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-compbox:focus-within {\n  outline: none !important;\n  box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--sh-ring) !important;\n}\n#yta-panel[data-style=\"shadcn-ui\"] .yta-compbox textarea:focus-visible {\n  outline: none !important;\n  box-shadow: none !important;\n}\n\n#yta-panel[data-style=\"shadcn-ui\"] .yta-sheet,\n#yta-panel[data-style=\"shadcn-ui\"] .yta-lib {\n  background: var(--bg);\n}\n\n\n/* ==========================================================================\n   D14 \u2014 BLUEPRINT UI (Architectural Cyanotype / Prussian-Blue Drafting Sheet)\n   src/styles/themes/d14-blueprint.css\n   Dual 10px minor + 50px major engineering grid, STRICT 0px radius, dashed\n   construction dividers, double-line drafting frame, DWG-14 // SCALE 1:1 block!\n   ========================================================================== */\n\n/* ---- Dark / Native Cyanotype Blueprint (Prussian Blue #0B2545) ---- */\n#yta-panel[data-style=\"blueprint\"],\n#yta-panel[data-style=\"blueprint\"][data-mode=\"dark\"] {\n  --bg: #0B2545;\n  --bp-sheet: #081C36;\n  --bp-card: rgba(11, 37, 69, 0.84);\n  --bp-grid-min: rgba(255, 255, 255, 0.05);\n  --bp-grid-maj: rgba(255, 255, 255, 0.13);\n  --bp-bloom: rgba(100, 181, 246, 0.18);\n  --bp-hover-bdr: #FFFFFF;\n  --surface: rgba(8, 28, 54, 0.86);\n  --fg: #E8F1F8;\n  --muted: #9AC6EC;\n  --line: rgba(100, 181, 246, 0.45);\n  --accent: #64B5F6;\n  --on-accent: #071930;\n  --accent-fg: #071930;\n  --link: #90CAF9;\n  --chip: rgba(100, 181, 246, 0.16);\n  --chip-fg: #E8F1F8;\n  --err-bg: rgba(248, 113, 113, 0.16);\n  --err-fg: #FCA5A5;\n  --r: 0px; --rb: 0px; --rc: 0px; --rchip: 0px; --padx: 14px; --row-h: 34px;\n  --ff: \"Space Mono\", \"IBM Plex Mono\", var(--mono-ff);\n  background-color: #0B2545;\n  background-image:\n    linear-gradient(var(--bp-grid-maj) 1px, transparent 1px),\n    linear-gradient(90deg, var(--bp-grid-maj) 1px, transparent 1px),\n    linear-gradient(var(--bp-grid-min) 1px, transparent 1px),\n    linear-gradient(90deg, var(--bp-grid-min) 1px, transparent 1px);\n  background-size: 50px 50px, 50px 50px, 10px 10px, 10px 10px;\n  border: 2px solid rgba(232, 241, 248, 0.78);\n  box-shadow:\n    inset 0 0 0 4px #0B2545,\n    inset 0 0 0 5.5px rgba(100, 181, 246, 0.55),\n    0 24px 60px rgba(2, 10, 24, 0.72);\n}\n\n/* ---- Light Mode (Diazo Architectural Technical Paper) ---- */\n#yta-panel[data-style=\"blueprint\"][data-mode=\"light\"] {\n  --bg: #E6F0FA;\n  --bp-sheet: #DCEAF8;\n  --bp-card: rgba(230, 240, 250, 0.88);\n  --bp-grid-min: rgba(10, 46, 92, 0.06);\n  --bp-grid-maj: rgba(10, 46, 92, 0.15);\n  --bp-bloom: rgba(59, 130, 246, 0.14);\n  --bp-hover-bdr: #0A2E5C;\n  --surface: rgba(220, 234, 248, 0.88);\n  --fg: #0A2E5C;\n  --muted: #3A608F;\n  --line: rgba(59, 130, 246, 0.48);\n  --accent: #3B82F6;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #1D4ED8;\n  --chip: rgba(59, 130, 246, 0.13);\n  --chip-fg: #0A2E5C;\n  --err-bg: rgba(220, 38, 38, 0.1);\n  --err-fg: #B91C1C;\n  background-color: #E6F0FA;\n  background-image:\n    linear-gradient(var(--bp-grid-maj) 1px, transparent 1px),\n    linear-gradient(90deg, var(--bp-grid-maj) 1px, transparent 1px),\n    linear-gradient(var(--bp-grid-min) 1px, transparent 1px),\n    linear-gradient(90deg, var(--bp-grid-min) 1px, transparent 1px);\n  background-size: 50px 50px, 50px 50px, 10px 10px, 10px 10px;\n  border: 2px solid #0A2E5C;\n  box-shadow:\n    inset 0 0 0 4px #E6F0FA,\n    inset 0 0 0 5.5px rgba(59, 130, 246, 0.55),\n    0 20px 50px rgba(10, 46, 92, 0.16);\n}\n\n#yta-panel[data-style=\"blueprint\"]::after { display: none !important; }\n\n/* STRICT 0px border-radius EVERYWHERE inside D14 Blueprint */\n#yta-panel[data-style=\"blueprint\"],\n#yta-panel[data-style=\"blueprint\"] *,\n#yta-panel[data-style=\"blueprint\"] *::before,\n#yta-panel[data-style=\"blueprint\"] *::after {\n  border-radius: 0px !important;\n}\n\n/* ---- Sheet Order + Bottom Architectural Title Block (DWG-14 // SCALE 1:1) ---- */\n#yta-panel[data-style=\"blueprint\"] .yta-head {\n  order: 1;\n  padding: 14px 14px 8px;\n  border-bottom: 1px dashed var(--line);\n}\n#yta-panel[data-style=\"blueprint\"] .yta-title > span:nth-child(2),\n#yta-panel[data-style=\"blueprint\"] .yta-albl,\n#yta-panel[data-style=\"blueprint\"] .yta-sl,\n#yta-panel[data-style=\"blueprint\"] .yta-herobadge {\n  font-family: var(--ff);\n  text-transform: uppercase;\n  letter-spacing: 0.09em;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-tabrow { order: 2; }\n#yta-panel[data-style=\"blueprint\"] .yta-tabs {\n  background: var(--bp-sheet);\n  border: 1px solid var(--line);\n  padding: 2px;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-tabs button {\n  font-family: var(--ff);\n  font-size: 10.5px;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n  transition: background-color 120ms linear, border-color 120ms linear;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"blueprint\"] .yta-tabs:not(.has-thumb) button.on {\n  background: var(--accent);\n  color: var(--on-accent);\n  font-weight: 700;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-tabs button.on { color: var(--on-accent); }\n#yta-panel[data-style=\"blueprint\"] .yta-minitl {\n  order: 3;\n  border-bottom: 1px dashed var(--line);\n  background: transparent;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-main { order: 4; }\n\n/* Architectural Multi-Cell Drafting Title Block at bottom! */\n#yta-panel[data-style=\"blueprint\"] .yta-chromebar {\n  order: 5;\n  display: grid;\n  grid-template-columns: 1.3fr 1.1fr 0.9fr;\n  padding: 0;\n  gap: 0;\n  margin: 0 7px 7px;\n  background: var(--bp-sheet);\n  border: 1.5px solid var(--line);\n  color: var(--fg);\n  font-family: var(--ff);\n}\n#yta-panel[data-style=\"blueprint\"] .yta-cbleft,\n#yta-panel[data-style=\"blueprint\"] .yta-cbmid,\n#yta-panel[data-style=\"blueprint\"] .yta-cbright {\n  display: flex;\n  align-items: center;\n  padding: 5px 7px;\n  font-size: 9px;\n  letter-spacing: 0.08em;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-cbmid {\n  border-left: 1px solid var(--line);\n  border-right: 1px solid var(--line);\n  color: var(--accent);\n  justify-content: center;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-cbright {\n  justify-content: flex-end;\n  color: var(--muted);\n}\n\n/* ---- Dashed Construction Cards + Cyanotype Bloom on Hover ---- */\n#yta-panel[data-style=\"blueprint\"] .yta-hero,\n#yta-panel[data-style=\"blueprint\"] .yta-chipq,\n#yta-panel[data-style=\"blueprint\"] .yta-acard,\n#yta-panel[data-style=\"blueprint\"] .yta-compbox,\n#yta-panel[data-style=\"blueprint\"] .yta-grp,\n#yta-panel[data-style=\"blueprint\"] .yta-gcard {\n  position: relative;\n  background: var(--bp-card);\n  border: 1px dashed var(--line);\n  transition: border-color 120ms linear, background-color 120ms linear, box-shadow 120ms linear;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-hero:hover,\n#yta-panel[data-style=\"blueprint\"] .yta-chipq:hover,\n#yta-panel[data-style=\"blueprint\"] .yta-acard:hover,\n#yta-panel[data-style=\"blueprint\"] .yta-gcard:hover {\n  border: 1px dashed var(--bp-hover-bdr);\n  background: color-mix(in srgb, var(--bp-card) 82%, var(--accent) 18%);\n  box-shadow: 0 0 16px var(--bp-bloom);\n  transform: none;\n}\n\n/* Drafting Callout Leader Index Box ([01]---) */\n#yta-panel[data-style=\"blueprint\"] .yta-chidx {\n  position: relative;\n  display: inline-grid;\n  place-items: center;\n  min-width: 22px;\n  height: 20px;\n  padding: 0 3px;\n  border: 1px solid var(--accent);\n  color: var(--accent);\n  opacity: 1;\n  font-size: 9.5px;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-chidx::after {\n  content: \"\";\n  position: absolute;\n  left: 100%;\n  top: 50%;\n  width: 14px;\n  border-top: 1px dashed var(--line);\n}\n\n#yta-panel[data-style=\"blueprint\"] .yta-foot {\n  border-top: 1px dashed var(--line);\n  background: transparent;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"blueprint\"] .yta-cppill,\n#yta-panel[data-style=\"blueprint\"] .yta-pillbtn,\n#yta-panel[data-style=\"blueprint\"] .yta-msel-mini {\n  border: 1px dashed var(--line);\n  background: var(--bp-sheet);\n  color: var(--fg);\n  font-family: var(--ff);\n  font-size: 10px;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"blueprint\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"blueprint\"] .yta-send.ready,\n#yta-panel[data-style=\"blueprint\"] .yta-bubble.user {\n  background: var(--accent);\n  color: var(--on-accent);\n  border: 1px solid var(--accent);\n  font-family: var(--ff);\n  font-weight: 700;\n  text-transform: uppercase;\n  letter-spacing: 0.08em;\n}\n#yta-panel[data-style=\"blueprint\"] .yta-sheet,\n#yta-panel[data-style=\"blueprint\"] .yta-lib {\n  background-color: var(--bg);\n  background-image:\n    linear-gradient(var(--bp-grid-maj) 1px, transparent 1px),\n    linear-gradient(90deg, var(--bp-grid-maj) 1px, transparent 1px),\n    linear-gradient(var(--bp-grid-min) 1px, transparent 1px),\n    linear-gradient(90deg, var(--bp-grid-min) 1px, transparent 1px);\n  background-size: 50px 50px, 50px 50px, 10px 10px, 10px 10px;\n}\n#yta-panel[data-style=\"blueprint\"][data-effects=\"reduced\"] {\n  background-image: none !important;\n}\n\n\n/* ==========================================================================\n   D15 \u2014 AURORA GRADIENT (Obsidian Cards + Living Nebula Mesh + Iridescent Rims)\n   src/styles/themes/d15-aurora.css\n   Blurred multi-stop nebula mesh (Emerald/Violet/Magenta/Cyan), masked 1px\n   iridescent gradient borders, pointer-tracked spotlight, 350ms bloom shift!\n   ========================================================================== */\n\n/* ---- Dark Mode (Signature Deep-Space Obsidian Aurora) ---- */\n#yta-panel[data-style=\"aurora-gradient\"],\n#yta-panel[data-style=\"aurora-gradient\"][data-mode=\"dark\"] {\n  --bg: #06070B;\n  --aur-card: rgba(12, 14, 22, 0.82);\n  --aur-card-solid: #0D101B;\n  --aur-spot: rgba(139, 92, 246, 0.16);\n  --aur-rim: linear-gradient(135deg, rgba(139, 92, 246, 0.58), rgba(6, 182, 212, 0.28), rgba(236, 72, 153, 0.48));\n  --aur-rim-hover: linear-gradient(315deg, rgba(16, 185, 129, 0.72), rgba(139, 92, 246, 0.75), rgba(236, 72, 153, 0.72));\n  --aur-title-grad: linear-gradient(135deg, #38BDF8 0%, #C4B5FD 50%, #F472B6 100%);\n  --surface: rgba(12, 14, 22, 0.82);\n  --fg: #F8FAFC;\n  --muted: #A6B0C6;\n  --line: rgba(139, 92, 246, 0.24);\n  --accent: #A78BFA;\n  --on-accent: #090714;\n  --accent-fg: #090714;\n  --link: #C4B5FD;\n  --chip: rgba(139, 92, 246, 0.18);\n  --chip-fg: #DDD6FE;\n  --err-bg: rgba(236, 72, 153, 0.16);\n  --err-fg: #F9A8D4;\n  --r: 16px; --rb: 16px; --rc: 12px; --rchip: 999px; --padx: 15px; --row-h: 38px;\n  --ff: var(--sans-ff);\n  background: #06070B;\n  border: 1px solid rgba(139, 92, 246, 0.36);\n  box-shadow: 0 26px 72px rgba(6, 4, 22, 0.78), 0 0 28px rgba(139, 92, 246, 0.2);\n}\n\n/* ---- Light Mode (Iridescent Pearl Nebula) ---- */\n#yta-panel[data-style=\"aurora-gradient\"][data-mode=\"light\"] {\n  --bg: #F6F7FB;\n  --aur-card: rgba(255, 255, 255, 0.85);\n  --aur-card-solid: #FFFFFF;\n  --aur-spot: rgba(139, 92, 246, 0.11);\n  --aur-rim: linear-gradient(135deg, rgba(139, 92, 246, 0.45), rgba(6, 182, 212, 0.32), rgba(236, 72, 153, 0.42));\n  --aur-rim-hover: linear-gradient(315deg, rgba(16, 185, 129, 0.65), rgba(139, 92, 246, 0.68), rgba(236, 72, 153, 0.65));\n  --aur-title-grad: linear-gradient(135deg, #0284C7 0%, #6D28D9 52%, #DB2777 100%);\n  --surface: rgba(255, 255, 255, 0.85);\n  --fg: #0F172A;\n  --muted: #475569;\n  --line: rgba(139, 92, 246, 0.22);\n  --accent: #7C3AED;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #6D28D9;\n  --chip: rgba(124, 58, 237, 0.11);\n  --chip-fg: #5B21B6;\n  --err-bg: rgba(219, 39, 119, 0.1);\n  --err-fg: #BE185D;\n  background: #F6F7FB;\n  border: 1px solid rgba(139, 92, 246, 0.28);\n  box-shadow: 0 22px 58px rgba(76, 29, 149, 0.14);\n}\n\n#yta-panel[data-style=\"aurora-gradient\"]::after { display: none !important; }\n\n/* ---- Living Multi-Stop Nebula Mesh Orbs (Emerald, Violet, Magenta, Cyan) ---- */\n#yta-panel[data-style=\"aurora-gradient\"] .yta-ambient { display: block; }\n#yta-panel[data-style=\"aurora-gradient\"] .yta-ambient .o1 {\n  width: 270px; height: 240px; top: -40px; left: -35px;\n  background: radial-gradient(circle, #10B981 0%, #06B6D4 55%, transparent 100%);\n  opacity: 0.36;\n  animation: yta-aur-a 15s ease-in-out infinite alternate;\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-ambient .o2 {\n  width: 260px; height: 260px; top: 18%; right: -45px;\n  background: radial-gradient(circle, #8B5CF6 0%, #EC4899 58%, transparent 100%);\n  opacity: 0.4;\n  animation: yta-aur-b 18s ease-in-out infinite alternate;\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-ambient .o3 {\n  width: 240px; height: 200px; bottom: -30px; left: 16%;\n  background: radial-gradient(circle, #06B6D4 0%, #8B5CF6 60%, transparent 100%);\n  opacity: 0.32;\n  animation: yta-aur-a 21s ease-in-out -4s infinite alternate-reverse;\n}\n#yta-panel[data-style=\"aurora-gradient\"][data-mode=\"light\"] .yta-ambient .o1 { opacity: 0.3; }\n#yta-panel[data-style=\"aurora-gradient\"][data-mode=\"light\"] .yta-ambient .o2 { opacity: 0.28; }\n#yta-panel[data-style=\"aurora-gradient\"][data-mode=\"light\"] .yta-ambient .o3 { opacity: 0.24; }\n@keyframes yta-aur-a {\n  from { transform: translate(0, 0) scale(1); }\n  to { transform: translate(26px, 20px) scale(1.1); }\n}\n@keyframes yta-aur-b {\n  from { transform: translate(0, 0) scale(1); }\n  to { transform: translate(-24px, 26px) scale(1.08); }\n}\n\n/* ---- Iridescent Gradient Headings ---- */\n#yta-panel[data-style=\"aurora-gradient\"] .yta-title > span:nth-child(2),\n#yta-panel[data-style=\"aurora-gradient\"] .yta-herotitle {\n  background: var(--aur-title-grad);\n  -webkit-background-clip: text;\n  background-clip: text;\n  color: transparent;\n}\n\n/* ---- 999px Nebula Pill Tabs ---- */\n#yta-panel[data-style=\"aurora-gradient\"] .yta-tabs {\n  border-radius: 999px;\n  padding: 3px;\n  background: var(--aur-card);\n  border: 1px solid var(--line);\n  -webkit-backdrop-filter: blur(18px);\n  backdrop-filter: blur(18px);\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-tabs:not(.has-thumb) button.on {\n  border-radius: 999px;\n  background: linear-gradient(135deg, #10B981 0%, #06B6D4 35%, #8B5CF6 70%, #EC4899 100%);\n  color: #FFFFFF;\n  font-weight: 700;\n  box-shadow: 0 4px 18px rgba(139, 92, 246, 0.42);\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-tabs button.on { color: #FFFFFF; font-weight: 700; }\n\n/* ---- MANDATORY Masked 1px Iridescent Gradient Border Cards + Nebula Bloom Hover ---- */\n#yta-panel[data-style=\"aurora-gradient\"] .yta-hero,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-chipq,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-acard,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-compbox,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-grp,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-gcard {\n  position: relative;\n  border-radius: 16px;\n  border: 1px solid transparent;\n  background:\n    linear-gradient(var(--aur-card-solid), var(--aur-card-solid)) padding-box,\n    var(--aur-rim) border-box;\n  -webkit-backdrop-filter: blur(16px);\n  backdrop-filter: blur(16px);\n  transition: box-shadow 350ms cubic-bezier(0.22, 1, 0.36, 1), transform 350ms cubic-bezier(0.22, 1, 0.36, 1), background 350ms ease;\n}\n/* Pointer-tracked iridescent spotlight */\n#yta-panel[data-style=\"aurora-gradient\"] .yta-hero::after,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-chipq::after,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-acard::after,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-gcard::after {\n  content: \"\";\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  opacity: 0;\n  background: radial-gradient(240px circle at var(--mouse-x) var(--mouse-y), var(--aur-spot), transparent 65%);\n  transition: opacity 350ms cubic-bezier(0.22, 1, 0.36, 1);\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-hero.yta-lit::after,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-chipq:hover::after,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-chipq.yta-lit::after,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-acard.yta-lit::after,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-gcard:hover::after {\n  opacity: 1;\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-chipq:hover,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-acard:hover,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-gcard:hover {\n  background:\n    linear-gradient(var(--aur-card-solid), var(--aur-card-solid)) padding-box,\n    var(--aur-rim-hover) border-box;\n  box-shadow: 0 0 24px rgba(139, 92, 246, 0.32);\n  transform: translateY(-2px);\n}\n\n/* ---- 12px Aurora Buttons & 999px Iridescent Pills ---- */\n#yta-panel[data-style=\"aurora-gradient\"] .yta-herobtn,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-primary,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-send {\n  border-radius: 12px;\n  transition: transform 350ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 350ms ease;\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-cppill,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-pillbtn,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-msel-mini,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-herobadge {\n  border-radius: 999px;\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"aurora-gradient\"] .yta-send.ready,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-bubble.user {\n  background: linear-gradient(135deg, #06B6D4 0%, #8B5CF6 52%, #EC4899 100%);\n  color: #FFFFFF;\n  border: 0;\n  font-weight: 700;\n  box-shadow: 0 8px 24px rgba(139, 92, 246, 0.38);\n}\n#yta-panel[data-style=\"aurora-gradient\"] .yta-foot { border-top: 0; }\n#yta-panel[data-style=\"aurora-gradient\"] .yta-sheet,\n#yta-panel[data-style=\"aurora-gradient\"] .yta-lib {\n  background: var(--bg);\n}\n#yta-panel[data-style=\"aurora-gradient\"][data-effects=\"reduced\"] {\n  background: var(--bg) !important;\n}\n\n\n/* ==========================================================================\n   D16 \u2014 iOS STYLE (Authentic Apple iOS / iPadOS Human Interface Guidelines)\n   src/styles/themes/d16-ios.css\n   System Grouped Canvas (#F2F2F7 / #000000 OLED), #FFFFFF/#1C1C1E inset\n   grouped cards with 16px left-indented hairlines, 36x5px sheet grabber,\n   51x31px green spring iOS toggles (4px active stretch!), iOS segmented pill,\n   vibrancy blur header, and ultra-thin 4px pill scrollbars!\n   ========================================================================== */\n\n/* ---- Light Mode (iOS systemGroupedBackground) ---- */\n#yta-panel[data-style=\"ios\"],\n#yta-panel[data-style=\"ios\"][data-mode=\"light\"] {\n  --bg: #F2F2F7;\n  --ios-card: #FFFFFF;\n  --ios-elev: #FFFFFF;\n  --ios-hdr: rgba(249, 249, 249, 0.78);\n  --ios-sep: rgba(60, 60, 67, 0.22);\n  --ios-fill: rgba(120, 120, 128, 0.12);\n  --ios-seg-bg: rgba(118, 118, 128, 0.12);\n  --ios-seg-pill: #FFFFFF;\n  --ios-blue: #007AFF;\n  --ios-green: #34C759;\n  --ios-red: #FF3B30;\n  --ios-tint-bg: rgba(0, 122, 255, 0.12);\n  --ios-sw-off: #E9E9EA;\n  --ios-grab: rgba(60, 60, 67, 0.28);\n  --surface: #FFFFFF;\n  --fg: #000000;\n  --muted: #8E8E93;\n  --line: rgba(60, 60, 67, 0.22);\n  --accent: #007AFF;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #007AFF;\n  --chip: rgba(0, 122, 255, 0.12);\n  --chip-fg: #007AFF;\n  --err-bg: rgba(255, 59, 48, 0.12);\n  --err-fg: #FF3B30;\n  --r: 20px; --rb: 14px; --rc: 12px; --rchip: 999px; --padx: 16px; --row-h: 44px;\n  --ff: -apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"SF Pro Text\", Inter, system-ui, sans-serif;\n  background: #F2F2F7;\n  border: 0.5px solid rgba(60, 60, 67, 0.18);\n  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.18), 0 2px 8px rgba(0, 0, 0, 0.06);\n}\n\n/* ---- Dark Mode (iOS True OLED Black #000000 + #1C1C1E Grouped Cards) ---- */\n#yta-panel[data-style=\"ios\"][data-mode=\"dark\"] {\n  --bg: #000000;\n  --ios-card: #1C1C1E;\n  --ios-elev: #2C2C2E;\n  --ios-hdr: rgba(28, 28, 30, 0.78);\n  --ios-sep: rgba(84, 84, 88, 0.65);\n  --ios-fill: rgba(120, 120, 128, 0.24);\n  --ios-seg-bg: rgba(118, 118, 128, 0.24);\n  --ios-seg-pill: #636366;\n  --ios-blue: #0A84FF;\n  --ios-green: #30D158;\n  --ios-red: #FF453A;\n  --ios-tint-bg: rgba(10, 132, 255, 0.18);\n  --ios-sw-off: #39393D;\n  --ios-grab: rgba(235, 235, 245, 0.34);\n  --surface: #1C1C1E;\n  --fg: #FFFFFF;\n  --muted: #8E8E93;\n  --line: rgba(84, 84, 88, 0.65);\n  --accent: #0A84FF;\n  --on-accent: #FFFFFF;\n  --accent-fg: #FFFFFF;\n  --link: #0A84FF;\n  --chip: rgba(10, 132, 255, 0.18);\n  --chip-fg: #0A84FF;\n  --err-bg: rgba(255, 69, 58, 0.18);\n  --err-fg: #FF453A;\n  background: #000000;\n  border: 0.5px solid rgba(255, 255, 255, 0.14);\n  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.78);\n}\n\n#yta-panel[data-style=\"ios\"]::after { display: none !important; }\n\n/* ---- Iconic Centered 36px x 5px Translucent Sheet Grabber Handle ---- */\n#yta-panel[data-style=\"ios\"] .yta-head,\n#yta-panel[data-style=\"ios\"] .yta-sheethead {\n  position: relative;\n  padding-top: 18px;\n  background: var(--ios-hdr);\n  -webkit-backdrop-filter: blur(24px) saturate(180%);\n  backdrop-filter: blur(24px) saturate(180%);\n  border-bottom: 0.5px solid var(--ios-sep);\n}\n#yta-panel[data-style=\"ios\"] .yta-head::before,\n#yta-panel[data-style=\"ios\"] .yta-sheethead::before {\n  content: \"\";\n  position: absolute;\n  top: 6px;\n  left: 50%;\n  transform: translateX(-50%);\n  width: 36px;\n  height: 5px;\n  border-radius: 999px;\n  background: var(--ios-grab);\n  pointer-events: none;\n}\n#yta-panel[data-style=\"ios\"] .yta-title > span:nth-child(2) {\n  font-size: 17px;\n  font-weight: 700;\n  letter-spacing: -0.025em;\n}\n#yta-panel[data-style=\"ios\"] .yta-head .yta-ib,\n#yta-panel[data-style=\"ios\"] .yta-gear2 {\n  border-radius: 999px;\n  color: var(--ios-blue);\n  transition: transform 180ms cubic-bezier(0.32, 0.72, 0, 1), background-color 180ms ease;\n}\n#yta-panel[data-style=\"ios\"] .yta-head .yta-ib:hover,\n#yta-panel[data-style=\"ios\"] .yta-gear2:hover {\n  background: var(--ios-fill);\n}\n#yta-panel[data-style=\"ios\"] .yta-head .yta-ib:active,\n#yta-panel[data-style=\"ios\"] .yta-gear2:active {\n  transform: scale(0.97);\n}\n\n/* ---- Native iOS Segmented Control (Recessed Translucent Pill + Gliding Active Pill) ---- */\n#yta-panel[data-style=\"ios\"] .yta-tabrow {\n  padding: 8px var(--padx) 4px;\n  background: var(--bg);\n}\n#yta-panel[data-style=\"ios\"] .yta-tabs,\n#yta-panel[data-style=\"ios\"] .yta-seg {\n  background: var(--ios-seg-bg);\n  border: 0;\n  border-radius: 999px;\n  padding: 2.5px;\n  box-shadow: none;\n}\n#yta-panel[data-style=\"ios\"] .yta-tabs button,\n#yta-panel[data-style=\"ios\"] .yta-seg button {\n  border-radius: 999px;\n  font-size: 13px;\n  font-weight: 600;\n  color: var(--fg);\n  transition: transform 180ms cubic-bezier(0.32, 0.72, 0, 1), color 180ms ease;\n}\n#yta-panel[data-style=\"ios\"] .yta-tabs .yta-thumb,\n#yta-panel[data-style=\"ios\"] .yta-seg .yta-thumb,\n#yta-panel[data-style=\"ios\"] .yta-tabs:not(.has-thumb) button.on,\n#yta-panel[data-style=\"ios\"] .yta-seg:not(.has-thumb) button.on {\n  background: var(--ios-seg-pill);\n  border-radius: 999px;\n  color: var(--fg);\n  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.08);\n  transition: transform 320ms cubic-bezier(0.32, 0.72, 0, 1), width 320ms cubic-bezier(0.32, 0.72, 0, 1);\n}\n#yta-panel[data-style=\"ios\"] .yta-minitl {\n  background: transparent;\n  border-bottom: 0;\n  padding: 4px var(--padx) 4px;\n}\n#yta-panel[data-style=\"ios\"] .yta-mtltrack {\n  height: 5px;\n  border-radius: 999px;\n  background: var(--ios-fill);\n}\n\n/* ---- Continuous Squircle 14px Inset Grouped Cards & Left-Indented 16px Hairline Dividers ---- */\n#yta-panel[data-style=\"ios\"] .yta-hero,\n#yta-panel[data-style=\"ios\"] .yta-acard,\n#yta-panel[data-style=\"ios\"] .yta-grp,\n#yta-panel[data-style=\"ios\"] .yta-gcard,\n#yta-panel[data-style=\"ios\"] .yta-bubble.bot {\n  border-radius: 14px;\n  background: var(--ios-card);\n  border: 0;\n  box-shadow: none;\n  transition: transform 180ms cubic-bezier(0.32, 0.72, 0, 1), background-color 180ms ease;\n}\n#yta-panel[data-style=\"ios\"] .yta-herotitle {\n  font-size: 16px;\n  font-weight: 700;\n  letter-spacing: -0.025em;\n  line-height: 1.25;\n}\n#yta-panel[data-style=\"ios\"] .yta-sl,\n#yta-panel[data-style=\"ios\"] .yta-albl {\n  font-size: 12px;\n  font-weight: 500;\n  text-transform: uppercase;\n  letter-spacing: 0.02em;\n  color: #8E8E93;\n}\n#yta-panel[data-style=\"ios\"] .yta-mval {\n  font-size: 20px;\n  font-weight: 700;\n  letter-spacing: -0.025em;\n  font-variant-numeric: tabular-nums;\n}\n\n/* Authentic iOS Inset Grouped List (.yta-chips) with 16px Left-Indented Hairline Dividers! */\n#yta-panel[data-style=\"ios\"] .yta-chips {\n  grid-template-columns: 1fr;\n  gap: 0;\n  background: var(--ios-card);\n  border-radius: 14px;\n  overflow: hidden;\n}\n#yta-panel[data-style=\"ios\"] .yta-chipq {\n  position: relative;\n  flex-direction: row;\n  align-items: center;\n  min-height: 46px;\n  padding: 11px 16px !important;\n  background: transparent;\n  border: 0;\n  border-radius: 0;\n  font-size: 14.5px;\n  font-weight: 400;\n  transition: background-color 180ms cubic-bezier(0.32, 0.72, 0, 1), transform 180ms cubic-bezier(0.32, 0.72, 0, 1);\n}\n#yta-panel[data-style=\"ios\"] .yta-chipq:not(:last-child)::after {\n  content: \"\";\n  position: absolute;\n  left: 16px;\n  right: 0;\n  bottom: 0;\n  height: 0.5px;\n  background: var(--ios-sep);\n  pointer-events: none;\n}\n#yta-panel[data-style=\"ios\"] .yta-chipq:hover {\n  background: var(--ios-fill);\n  transform: none;\n}\n#yta-panel[data-style=\"ios\"] .yta-chipq:active {\n  transform: scale(0.97);\n}\n#yta-panel[data-style=\"ios\"] .yta-chhead { width: auto; gap: 10px; }\n#yta-panel[data-style=\"ios\"] .yta-chidx {\n  color: var(--ios-blue);\n  font-family: var(--ff);\n  font-weight: 600;\n  font-size: 12px;\n  opacity: 0.9;\n}\n#yta-panel[data-style=\"ios\"] .yta-chtxt { flex: 1; padding: 0 10px; }\n#yta-panel[data-style=\"ios\"] .yta-charr { order: 3; color: #8E8E93; opacity: 0.7; }\n\n/* ---- Native iOS Tinted Secondary Buttons & Solid #007AFF Primary Buttons ---- */\n#yta-panel[data-style=\"ios\"] .yta-herobtn,\n#yta-panel[data-style=\"ios\"] .yta-primary {\n  border-radius: 12px;\n  font-weight: 600;\n  transition: transform 180ms cubic-bezier(0.32, 0.72, 0, 1), opacity 180ms ease, background-color 180ms ease;\n}\n#yta-panel[data-style=\"ios\"] .yta-herobtn:not(.pri),\n#yta-panel[data-style=\"ios\"] .yta-primary.ghost,\n#yta-panel[data-style=\"ios\"] .yta-cppill,\n#yta-panel[data-style=\"ios\"] .yta-pillbtn {\n  background: var(--ios-tint-bg);\n  color: var(--ios-blue);\n  border: 0;\n}\n#yta-panel[data-style=\"ios\"] .yta-herobtn.pri,\n#yta-panel[data-style=\"ios\"] .yta-primary:not(.ghost),\n#yta-panel[data-style=\"ios\"] .yta-send.ready,\n#yta-panel[data-style=\"ios\"] .yta-bubble.user {\n  background: var(--ios-blue);\n  color: #FFFFFF;\n  border: 0;\n  font-weight: 600;\n}\n#yta-panel[data-style=\"ios\"] .yta-herobtn:hover,\n#yta-panel[data-style=\"ios\"] .yta-primary:hover { transform: none; opacity: 0.92; }\n#yta-panel[data-style=\"ios\"] .yta-herobtn:active,\n#yta-panel[data-style=\"ios\"] .yta-primary:active,\n#yta-panel[data-style=\"ios\"] .yta-cppill:active,\n#yta-panel[data-style=\"ios\"] .yta-gcard:active {\n  transform: scale(0.97) !important;\n}\n#yta-panel[data-style=\"ios\"] .yta-cppill,\n#yta-panel[data-style=\"ios\"] .yta-pillbtn,\n#yta-panel[data-style=\"ios\"] .yta-msel-mini,\n#yta-panel[data-style=\"ios\"] .yta-send {\n  border-radius: 999px;\n}\n#yta-panel[data-style=\"ios\"] .yta-msel-mini {\n  background: var(--ios-fill);\n  border: 0;\n  color: var(--fg);\n}\n\n/* ---- Translucent iOS Composer Bar ---- */\n#yta-panel[data-style=\"ios\"] .yta-foot {\n  background: var(--ios-hdr);\n  -webkit-backdrop-filter: blur(24px) saturate(180%);\n  backdrop-filter: blur(24px) saturate(180%);\n  border-top: 0.5px solid var(--ios-sep);\n}\n#yta-panel[data-style=\"ios\"] .yta-compbox {\n  border-radius: 18px;\n  background: var(--ios-card);\n  border: 0.5px solid var(--ios-sep);\n}\n#yta-panel[data-style=\"ios\"] .yta-compbox:focus-within {\n  border-color: var(--ios-blue);\n  box-shadow: 0 0 0 3px var(--ios-tint-bg);\n}\n\n/* ---- MANDATORY AUTHENTIC iOS TOGGLE SWITCH (51px x 31px, #34C759 Green, 27px Thumb + 4px Active Stretch!) ---- */\n#yta-panel[data-style=\"ios\"] .yta-switch {\n  width: 51px;\n  height: 31px;\n  border-radius: 999px;\n  border: 0;\n  background: var(--ios-sw-off);\n  transition: background-color 320ms cubic-bezier(0.32, 0.72, 0, 1);\n}\n#yta-panel[data-style=\"ios\"] .yta-switch .yta-knob {\n  top: 2px;\n  left: 2px;\n  width: 27px;\n  height: 27px;\n  border-radius: 999px;\n  background: #FFFFFF;\n  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15), 0 1px 1px rgba(0, 0, 0, 0.16);\n  transition: transform 320ms cubic-bezier(0.32, 0.72, 0, 1), width 200ms cubic-bezier(0.32, 0.72, 0, 1);\n}\n#yta-panel[data-style=\"ios\"] .yta-switch.on {\n  background: var(--ios-green);\n}\n#yta-panel[data-style=\"ios\"] .yta-switch.on .yta-knob {\n  transform: translateX(20px);\n}\n/* Active horizontal 4px thumb stretch before snapping across! */\n#yta-panel[data-style=\"ios\"] .yta-switch:active .yta-knob {\n  width: 31px;\n}\n#yta-panel[data-style=\"ios\"] .yta-switch.on:active .yta-knob {\n  transform: translateX(16px);\n}\n\n/* ---- Ultra-Thin 4px iOS Overlay Pill Scrollbars ---- */\n#yta-panel[data-style=\"ios\"] .yta-body,\n#yta-panel[data-style=\"ios\"] .yta-sheetbody,\n#yta-panel[data-style=\"ios\"] .yta-libbody {\n  scrollbar-width: auto;\n}\n#yta-panel[data-style=\"ios\"] ::-webkit-scrollbar { width: 4px; height: 4px; }\n#yta-panel[data-style=\"ios\"] ::-webkit-scrollbar-track { background: transparent; }\n#yta-panel[data-style=\"ios\"] ::-webkit-scrollbar-thumb {\n  background: rgba(142, 142, 147, 0.42);\n  border-radius: 999px;\n}\n#yta-panel[data-style=\"ios\"] .yta-sheet,\n#yta-panel[data-style=\"ios\"] .yta-lib {\n  background: var(--bg);\n  border-radius: 20px;\n}\n#yta-panel[data-style=\"ios\"] .yta-gcard.active {\n  box-shadow: 0 0 0 2px var(--ios-blue);\n}\n";
  if (typeof GM_addStyle === "function") GM_addStyle(YTA_CSS);
  else {
    const st = document.createElement("style");
    st.textContent = YTA_CSS;
    document.head.append(st);
  }

  // ---- Cross-origin fetch shim via GM_xmlhttpRequest (with lazy SSE ReadableStream allocation) ----
  function parseHeaders(raw) {
    const map = Object.create(null);
    String(raw || "").split(/\r?\n/).forEach((line) => {
      const i = line.indexOf(":");
      if (i > 0) map[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    });
    return { get: (k) => map[String(k || "").toLowerCase()] || null };
  }
  function gmFetch(url, init = {}) {
    try {
      const u = new URL(url, location.href);
      if (u.origin === location.origin) return window.fetch(url, init);
    } catch (_) {}
    return new Promise((resolve, reject) => {
      const enc = new TextEncoder();
      let settled = false;
      let lastLen = 0;
      let bodyStream = null;
      let streamCtrl = null;
      let streamClosed = false;
      let req = null;

      const ensureStream = () => {
        if (!bodyStream) {
          bodyStream = new ReadableStream({
            start(c) { streamCtrl = c; },
            cancel() { try { req && req.abort(); } catch (_) {} streamClosed = true; },
          });
        }
        return bodyStream;
      };
      const closeStream = () => {
        if (streamClosed || !streamCtrl) return;
        streamClosed = true;
        try { streamCtrl.close(); } catch (_) {}
      };
      const failAll = (err) => {
        if (!settled) { settled = true; reject(err); }
        else if (!streamClosed && streamCtrl) {
          streamClosed = true;
          try { streamCtrl.error(err); } catch (_) {}
        }
      };
      const onAbort = () => {
        try { req && req.abort(); } catch (_) {}
        const e = new Error("Aborted");
        e.name = "AbortError";
        failAll(e);
      };
      if (init.signal) {
        if (init.signal.aborted) return onAbort();
        init.signal.addEventListener("abort", onAbort, { once: true });
      }

      const makeResp = (r, isStreaming) => ({
        ok: r.status >= 200 && r.status < 300,
        status: r.status,
        headers: parseHeaders(r.responseHeaders),
        body: isStreaming ? ensureStream() : null,
        text: async () => r.responseText || "",
        json: async () => JSON.parse(r.responseText || "{}"),
      });

      req = GM_xmlhttpRequest({
        method: init.method || "GET",
        url: String(url),
        headers: init.headers || {},
        data: init.body || undefined,
        onprogress(r) {
          if (!settled && r.status > 0) {
            const ct = parseHeaders(r.responseHeaders).get("content-type") || "";
            if (ct.includes("event-stream") && r.status >= 200 && r.status < 300) {
              settled = true;
              resolve(makeResp(r, true));
            }
          }
          if (settled && bodyStream && !streamClosed && typeof r.responseText === "string" && r.responseText.length > lastLen) {
            const chunk = r.responseText.slice(lastLen);
            lastLen = r.responseText.length;
            try { streamCtrl && streamCtrl.enqueue(enc.encode(chunk)); } catch (_) {}
          }
        },
        onload(r) {
          if (init.signal) init.signal.removeEventListener("abort", onAbort);
          if (!settled) {
            settled = true;
            const ct = parseHeaders(r.responseHeaders).get("content-type") || "";
            if (ct.includes("event-stream") && r.status >= 200 && r.status < 300) {
              const resp = makeResp(r, true);
              if (typeof r.responseText === "string" && r.responseText.length > lastLen) {
                const chunk = r.responseText.slice(lastLen);
                lastLen = r.responseText.length;
                try { streamCtrl && streamCtrl.enqueue(enc.encode(chunk)); } catch (_) {}
              }
              closeStream();
              resolve(resp);
            } else {
              resolve(makeResp(r, false));
            }
          } else {
            if (bodyStream && typeof r.responseText === "string" && r.responseText.length > lastLen) {
              const chunk = r.responseText.slice(lastLen);
              lastLen = r.responseText.length;
              try { streamCtrl && streamCtrl.enqueue(enc.encode(chunk)); } catch (_) {}
            }
            closeStream();
          }
        },
        onerror() {
          if (init.signal) init.signal.removeEventListener("abort", onAbort);
          failAll(new Error("Failed to fetch"));
        },
        ontimeout() {
          if (init.signal) init.signal.removeEventListener("abort", onAbort);
          const e = new Error("Timeout");
          e.name = "AbortError";
          failAll(e);
        },
      });
    });
  }

  // ---- Lightweight chrome.* API shim backed by GM storage & in-process Backend Kernel v2 ----
  const storageListeners = [];
  const runtimeMsgListeners = [];
  const runtimeConnectListeners = [];
  const tabMsgListeners = [];
  const emitStorage = (changes, area = "local") => {
    if (!Object.keys(changes).length) return;
    storageListeners.forEach((fn) => { try { fn(changes, area); } catch (_) {} });
  };
  const storage = {
    async get(keys) {
      const out = {};
      if (keys == null) {
        const all = typeof GM_listValues === "function" ? GM_listValues() : [];
        all.forEach((k) => { const v = GM_getValue(k); if (v !== undefined) out[k] = v; });
        return out;
      }
      const list = Array.isArray(keys) ? keys : typeof keys === "string" ? [keys] : Object.keys(keys);
      list.forEach((k) => {
        const v = GM_getValue(k);
        if (v !== undefined) out[k] = v;
        else if (keys && typeof keys === "object" && !Array.isArray(keys) && k in keys) out[k] = keys[k];
      });
      return out;
    },
    async set(obj) {
      const changes = {};
      Object.keys(obj || {}).forEach((k) => {
        const oldValue = GM_getValue(k);
        GM_setValue(k, obj[k]);
        changes[k] = { oldValue, newValue: obj[k] };
      });
      emitStorage(changes, "local");
    },
    async remove(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      const changes = {};
      list.forEach((k) => {
        const oldValue = GM_getValue(k);
        if (typeof GM_deleteValue === "function") GM_deleteValue(k);
        if (oldValue !== undefined) changes[k] = { oldValue, newValue: undefined };
      });
      emitStorage(changes, "local");
    },
    onChanged: { addListener: (fn) => storageListeners.push(fn) },
  };

  const sessionMap = new Map();
  const sessionStorageArea = {
    async get(keys) {
      const out = {};
      if (keys == null) {
        for (const [k, v] of sessionMap.entries()) out[k] = v;
        return out;
      }
      const list = Array.isArray(keys) ? keys : typeof keys === "string" ? [keys] : Object.keys(keys);
      list.forEach((k) => {
        if (sessionMap.has(k)) out[k] = sessionMap.get(k);
        else if (keys && typeof keys === "object" && !Array.isArray(keys) && k in keys) out[k] = keys[k];
      });
      return out;
    },
    async set(obj) { Object.keys(obj || {}).forEach((k) => sessionMap.set(k, obj[k])); },
    async remove(keys) { (Array.isArray(keys) ? keys : [keys]).forEach((k) => sessionMap.delete(k)); },
  };

  const makePortPair = (name) => {
    const makeHalf = () => {
      const msgLs = [], discLs = [];
      let peer = null, closed = false;
      return {
        name,
        sender: { tab: { id: 0, url: location.href } },
        onMessage: { addListener: (fn) => msgLs.push(fn) },
        onDisconnect: { addListener: (fn) => discLs.push(fn) },
        postMessage(m) {
          if (closed || !peer) return;
          setTimeout(() => peer && peer._recv(m), 0);
        },
        disconnect() {
          if (closed) return;
          closed = true;
          discLs.forEach((fn) => { try { fn(); } catch (_) {} });
          if (peer) peer._peerClosed();
        },
        _recv(m) { if (!closed) msgLs.forEach((fn) => { try { fn(m); } catch (_) {} }); },
        _peerClosed() {
          if (closed) return;
          closed = true;
          discLs.forEach((fn) => { try { fn(); } catch (_) {} });
        },
        _link(other) { peer = other; },
      };
    };
    const client = makeHalf(), server = makeHalf();
    client._link(server); server._link(client);
    return { client, server };
  };

  function sendInternalMessage(msg, trusted = false) {
    return new Promise((resolve) => {
      let responded = false, isAsync = false;
      const sendResp = (res) => { if (!responded) { responded = true; resolve(res); } };
      const sender = { tab: { id: 0, url: location.href }, _trusted: trusted };
      runtimeMsgListeners.forEach((fn) => {
        try { if (fn(msg, sender, sendResp) === true) isAsync = true; } catch (e) { sendResp({ error: String(e.message || e) }); }
      });
      if (!isAsync && !responded) resolve(undefined);
    });
  }

  // ---- In-page API Settings Modal (replaces options.html in userscript mode; Trusted-Types safe, zero innerHTML) ----
  function openSettingsModal() {
    const existing = document.getElementById("yta-umodal");
    if (existing) { existing.remove(); return; }
    const mk = (tag, css, text) => {
      const n = document.createElement(tag);
      if (css) n.style.cssText = css;
      if (text != null) n.textContent = text;
      return n;
    };
    const ov = mk("div", "position:fixed;inset:0;z-index:2147483500;background:rgba(0,0,0,.55);display:grid;place-items:center;font:14px/1.45 Roboto,'Segoe UI',system-ui,sans-serif;backdrop-filter:blur(4px);");
    ov.id = "yta-umodal";
    const card = mk("div", "width:min(510px,92vw);max-height:86vh;overflow:auto;background:#1c1d22;color:#f1f1f5;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.6);");
    const inpCss = "width:100%;margin-top:5px;padding:9px 11px;border:1px solid rgba(255,255,255,.16);border-radius:9px;background:#262830;color:#fff;font:inherit;box-sizing:border-box;";
    const lblCss = "display:block;margin-top:13px;font-weight:600;font-size:13px;";
    const btnCss = "padding:9px 14px;border:0;border-radius:9px;font:600 13px/1 inherit;cursor:pointer;background:#6d5ce8;color:#fff;";
    const ghostCss = "padding:9px 14px;border:0;border-radius:9px;font:600 13px/1 inherit;cursor:pointer;background:#2d2f39;color:#fff;";
    const dangerCss = "padding:9px 14px;border:0;border-radius:9px;font:600 13px/1 inherit;cursor:pointer;background:rgba(248,113,113,.18);color:#fca5a5;";

    const hdr = mk("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;");
    const closeBtn = mk("button", "background:none;border:0;color:#aaa;font-size:20px;cursor:pointer;", "×");
    closeBtn.id = "ytau-close";
    hdr.append(mk("b", "font-size:17px;", "YT Assistant — API sozlamalari (v8.2.0)"), closeBtn);

    const addField = (label, id, type, ph, hintNode) => {
      card.append(mk("label", lblCss, label));
      const inp = mk("input", inpCss);
      inp.id = id; inp.type = type; inp.placeholder = ph;
      card.append(inp);
      if (hintNode) card.append(hintNode);
      return inp;
    };

    card.append(hdr);
    const keyHint = mk("small", "color:#9a9aa6;display:block;margin-top:4px;", "Kalit: ");
    const keyLink = mk("a", "color:#8b7cff;", "aistudio.google.com/apikey");
    keyLink.href = "https://aistudio.google.com/apikey"; keyLink.target = "_blank"; keyLink.rel = "noopener";
    keyHint.append(keyLink);

    const inKey = addField("Gemini API kalit", "ytau-key", "password", "AIza...", keyHint);
    const inModel = addField("Asosiy model", "ytau-model", "text", "gemini-4-hydrogen");
    const inFb = addField("Zaxira modellar (vergul bilan)", "ytau-fb", "text", "gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash-lite");

    const preRow = mk("div", "display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;");
    const addPre = (lbl, base, mod, note) => {
      const b = mk("button", "padding:6px 9px;border:1px solid rgba(255,255,255,.16);border-radius:8px;background:#23252b;color:#ececf1;font:600 11.5px/1 inherit;cursor:pointer;", lbl);
      b.onclick = () => { inAb.value = base; inAm.value = mod; stEl.textContent = note; setTimeout(() => { if (stEl.textContent === note) stEl.textContent = ""; }, 3800); };
      preRow.append(b);
    };
    card.append(preRow);

    const inAb = addField("Bepul muqobil Base URL (NVIDIA NIM / Groq / OpenRouter / Ollama)", "ytau-ab", "text", "https://integrate.api.nvidia.com/v1");
    const inAk = addField("Muqobil API kalit", "ytau-ak", "password", "nvapi-... / gsk_... / sk-or-v1-...");
    const inAm = addField("Muqobil model nomi", "ytau-am", "text", "deepseek-ai/deepseek-v4-flash");
    addPre("NVIDIA (DeepSeek V4)", "https://integrate.api.nvidia.com/v1", "deepseek-ai/deepseek-v4-flash", "NVIDIA NIM tanlandi (build.nvidia.com)");
    addPre("Groq (GPT-OSS 120B)", "https://api.groq.com/openai/v1", "openai/gpt-oss-120b", "Groq tanlandi (console.groq.com/keys)");
    addPre("OpenRouter Free", "https://openrouter.ai/api/v1", "openrouter/free", "OpenRouter Free tanlandi");
    addPre("Ollama Lokal", "http://localhost:11434/v1", "qwen3:8b", "Lokal Ollama tanlandi (kalit shart emas)");

    const row = mk("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;align-items:center;");
    const btnSave = mk("button", btnCss, "Saqlash"); btnSave.id = "ytau-save";
    const btnTest = mk("button", ghostCss, "Tekshirish"); btnTest.id = "ytau-test";
    const btnModels = mk("button", ghostCss, "Mavjud modellar"); btnModels.id = "ytau-models";
    const btnUpd = mk("button", ghostCss, "Yangilanish"); btnUpd.id = "ytau-upd";
    const stEl = mk("span", "color:#4ade80;font-size:12.5px;"); stEl.id = "ytau-st";
    row.append(btnSave, btnTest, btnModels, btnUpd, stEl);

    const row2 = mk("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center;");
    const btnClear = mk("button", dangerCss, "Keshni tozalash");
    const btnExp = mk("button", ghostCss, "Eksport (.json)");
    const btnImp = mk("button", ghostCss, "Import (.json)");
    const btnDiag = mk("button", ghostCss, "Diagnostika");
    const impFile = mk("input", "display:none;");
    impFile.type = "file"; impFile.accept = "application/json,.json";
    row2.append(btnClear, btnExp, btnImp, btnDiag, impFile);

    const chips = mk("div", "display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;"); chips.id = "ytau-chips";
    const out = mk("pre", "white-space:pre-wrap;margin:10px 0 0;padding:10px;border-radius:9px;background:#131418;font:12px/1.45 ui-monospace,Consolas,monospace;display:none;max-height:220px;overflow:auto;"); out.id = "ytau-out";
    card.append(row, row2, chips, out);

    ov.append(card);
    ov.addEventListener("keydown", (e) => e.stopPropagation());
    ov.addEventListener("mousedown", (e) => { if (e.target === ov) ov.remove(); });
    document.documentElement.append(ov);

    closeBtn.onclick = () => ov.remove();
    storage.get(["apiKey", "model", "fallbacks", "altBase", "altKey", "altModel"]).then((s) => {
      inKey.value = s.apiKey || "";
      inModel.value = s.model || "gemini-4-hydrogen";
      inFb.value = s.fallbacks == null ? "gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash-lite" : s.fallbacks;
      inAb.value = s.altBase || "";
      inAk.value = s.altKey || "";
      inAm.value = s.altModel || "";
    });
    const doSave = () => storage.set({
      apiKey: inKey.value.trim(),
      model: inModel.value.trim() || "gemini-4-hydrogen",
      fallbacks: inFb.value.trim(),
      altBase: inAb.value.trim(),
      altKey: inAk.value.trim(),
      altModel: inAm.value.trim(),
      blocked: {},
    });
    btnSave.onclick = async () => {
      await doSave();
      stEl.textContent = "Saqlandi";
      setTimeout(() => (stEl.textContent = ""), 2500);
    };
    btnTest.onclick = async () => {
      await doSave();
      out.style.display = "block"; out.textContent = "Tekshirilmoqda...";
      const t0 = Date.now();
      const r = await sendInternalMessage({ type: "ask", system: "Qisqa javob ber.", messages: [{ role: "user", content: "Faqat 'tayyor' deb yoz." }], search: false, maxOut: 64, eco: false }, true);
      const sec = ((Date.now() - t0) / 1000).toFixed(1);
      out.textContent = r && r.text ? `OK (${sec} s)\nModel: ${r.model}\nJavob: ${r.text}` : `XATO (${sec} s)\n${(r && r.error) || "javob yo'q"}`;
    };
    btnModels.onclick = async () => {
      await doSave();
      chips.replaceChildren(); out.style.display = "block"; out.textContent = "So'ralmoqda...";
      const r = await sendInternalMessage({ type: "list-models" }, true);
      if (r && r.models) {
        out.textContent = `${r.models.length} ta model (bosish: asosiy, Shift+bosish: zaxira):`;
        r.models.forEach((m) => {
          const b = mk("button", "padding:5px 9px;border:1px solid rgba(255,255,255,.16);border-radius:7px;background:#262830;color:#fff;font:11.5px ui-monospace,monospace;cursor:pointer;", m);
          b.onclick = (e) => {
            if (e.shiftKey) {
              const list = inFb.value.split(",").map((x) => x.trim()).filter(Boolean);
              if (!list.includes(m)) list.push(m);
              inFb.value = list.join(", ");
            } else inModel.value = m;
            doSave();
            stEl.textContent = m;
          };
          chips.append(b);
        });
      } else out.textContent = "XATO: " + ((r && r.error) || "javob yo'q");
    };
    btnUpd.onclick = async () => {
      out.style.display = "block"; out.textContent = "Tekshirilmoqda...";
      const r = await sendInternalMessage({ type: "check-update", force: true }, true);
      if (!r || !r.ok) {
        out.textContent = r && r.error === "repo_private"
          ? "GitHub repo yopiq (private) — Public qiling."
          : "Yangilanishni tekshirib bo'lmadi.";
        return;
      }
      if (r.hasUpdate) {
        out.textContent = `Yangi versiya: v${r.current} -> v${r.latest}\n${r.notes || ""}`;
        window.open(r.userscriptUrl || "https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js", "_blank", "noopener");
      } else {
        out.textContent = `Eng so'nggi versiya o'rnatilgan (v${r.current}).`;
      }
    };
    btnClear.onclick = async () => {
      const r = await sendInternalMessage({ v: 2, op: "storage.clearCache" }, true);
      stEl.textContent = r && r.ok ? `Kesh tozalandi (${r.data.removedLocal})` : "Xato";
      setTimeout(() => (stEl.textContent = ""), 2500);
    };
    btnExp.onclick = async () => {
      const r = await sendInternalMessage({ v: 2, op: "storage.export" }, true);
      if (!r || !r.ok) return;
      const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "yt-assistant-settings.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      stEl.textContent = "Eksport qilindi";
      setTimeout(() => (stEl.textContent = ""), 2500);
    };
    btnImp.onclick = () => impFile.click();
    impFile.onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const r = await sendInternalMessage({ v: 2, op: "storage.import", payload: { data: parsed } }, true);
        if (!r || !r.ok) throw new Error((r && r.error && r.error.message) || "Import xatosi");
        stEl.textContent = `Import (${r.data.importedKeys})`;
        setTimeout(() => (stEl.textContent = ""), 3000);
      } catch (err) {
        out.style.display = "block";
        out.textContent = "Import xatosi: " + String(err && err.message ? err.message : err);
      }
    };
    btnDiag.onclick = async () => {
      out.style.display = "block";
      const r = await sendInternalMessage({ v: 2, op: "core.health" }, true);
      out.textContent = JSON.stringify(r && r.ok ? r.data : r, null, 2);
    };
  }

  if (typeof GM_registerMenuCommand === "function") {
    GM_registerMenuCommand("API sozlamalari", openSettingsModal);
  }

  const chromeShim = {
    action: { onClicked: { addListener() {} } },
    storage: { local: storage, session: sessionStorageArea, onChanged: storage.onChanged },
    tabs: {
      sendMessage: async (_id, msg) => {
        tabMsgListeners.forEach((fn) => { try { fn(msg); } catch (_) {} });
      },
    },
    runtime: {
      lastError: null,
      getManifest: () => ({ version: "8.2.0" }),
      getPlatformInfo: (cb) => { if (cb) cb({ os: "win" }); },
      openOptionsPage: openSettingsModal,
      onMessage: {
        addListener(fn) {
          tabMsgListeners.push(fn);
        },
      },
      onConnect: {
        addListener(fn) { runtimeConnectListeners.push(fn); },
      },
      sendMessage(msg) {
        return sendInternalMessage(msg, false);
      },
      connect({ name }) {
        const { client, server } = makePortPair(name);
        runtimeConnectListeners.forEach((fn) => { try { fn(server); } catch (_) {} });
        return client;
      },
    },
  };

  const bgChrome = {
    ...chromeShim,
    runtime: {
      ...chromeShim.runtime,
      onMessage: { addListener: (fn) => runtimeMsgListeners.push(fn) },
      onConnect: { addListener: (fn) => runtimeConnectListeners.push(fn) },
    },
  };

  // ---- Start embedded Backend Kernel v2 ----
  (function (chrome, fetch) {
    const __YTA_BG_BUNDLED = true;
    const __YTA_BG_SCOPE = Object.create(null);
// YT Assistant Backend Kernel — 00-kernel.js
// Core namespace, constants, error model, secret-scrubbing ring logger, EventBus, and service container.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const CONSTANTS = Object.freeze({
    KERNEL_VERSION: "2.3.0",
    SCHEMA_VERSION: 3,
    GOOGLE_API_BASE: "https://generativelanguage.googleapis.com",
    DEFAULT_MODEL: "gemini-4-hydrogen",
    DEFAULT_FALLBACKS: "gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash-lite",
    LEGACY_DEFAULT_MODEL: "gemini-3.8-flash",
    LEGACY_SINGLE_FALLBACK: "gemini-3.5-flash-lite",
    LEGACY_V2_FALLBACKS: "gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash, gemini-2.5-flash-lite",
    UPDATE_REPO: "incolb/YTassistant",
    UPDATE_RAW: "https://raw.githubusercontent.com/incolb/YTassistant/main/",
    UPDATE_USERSCRIPT_URL: "https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js",
    UPDATE_ZIP_URL: "https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip",
    UPDATE_PAGE_URL: "https://github.com/incolb/YTassistant",
    UPDATE_CHECK_TTL: 6 * 3600e3,
    TIMEOUT_MS: 65000,
    FIRST_BYTE_MS: 28000,
    IDLE_MS: 30000,
    MAX_AUTO_WAIT: 18,
    MAX_THINK_SILENCE_MS: 32000,
    TOTAL_ASK_DEADLINE_MS: 85000,
    KEEPALIVE_MS: 20000,
    HEARTBEAT_MS: 8000,
    MAX_LOG_ENTRIES: 200,
    MAX_CONCURRENT_AI: 4,
    MAX_PAYLOAD_BYTES: 12 * 1024 * 1024,
    MAX_TABS_TRACKED: 250,
    TAB_STALE_MS: 10 * 60 * 1000,
  });

  const ERR = Object.freeze({
    VALIDATION: "ERR_VALIDATION",
    UNAUTHORIZED: "ERR_UNAUTHORIZED",
    POLICY_DENIED: "ERR_POLICY_DENIED",
    PERMISSION_MISSING: "ERR_PERMISSION_MISSING",
    RATE_LIMITED: "ERR_RATE_LIMITED",
    NOT_FOUND: "ERR_NOT_FOUND",
    TIMEOUT: "ERR_TIMEOUT",
    CANCELLED: "ERR_CANCELLED",
    NETWORK: "ERR_NETWORK",
    PROVIDER_QUOTA: "ERR_PROVIDER_QUOTA",
    PROVIDER_BUSY: "ERR_PROVIDER_BUSY",
    PROVIDER_ERROR: "ERR_PROVIDER_ERROR",
    CIRCUIT_OPEN: "ERR_CIRCUIT_OPEN",
    INTERNAL: "ERR_INTERNAL",
  });

  class KernelError extends Error {
    constructor(code, message, opts = {}) {
      super(String(message || code || "Unknown error"));
      this.name = "KernelError";
      this.code = code || ERR.INTERNAL;
      this.retryable = !!opts.retryable;
      this.details = opts.details !== undefined ? opts.details : null;
    }
    toJSON() {
      return {
        code: this.code,
        message: this.message,
        retryable: this.retryable,
        ...(this.details != null ? { details: scrubSecrets(this.details) } : {}),
      };
    }
  }

  function ok(data, meta) {
    return meta ? { ok: true, data, meta } : { ok: true, data };
  }

  function fail(code, message, details = null, retryable = false) {
    const err =
      code instanceof KernelError
        ? code
        : new KernelError(code || ERR.INTERNAL, message || "Internal error", { details, retryable });
    return { ok: false, error: err.toJSON() };
  }

  // Preserves exact user-facing Uzbek error wording for v1 compatibility
  function friendlyError(e) {
    if (!e) return "Noma'lum xato";
    if (e instanceof KernelError) return e.message;
    if (e.name === "AbortError") return "Server javob bermadi (vaqt tugadi).";
    if (/Failed to fetch/i.test(String(e.message || e))) {
      return "Serverga ulanib bo'lmadi (internet yoki hudud bloki).";
    }
    return String(e.message || e);
  }

  const isLocalUrl = (u) =>
    /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i.test(String(u || "").trim());

  const isValidYtUrl = (u) =>
    /^https:\/\/(?:www\.)?youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(String(u || "").trim());

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  let uidSeq = 0;
  function uid(prefix = "id") {
    uidSeq = (uidSeq + 1) % 1e9;
    return `${prefix}_${Date.now().toString(36)}_${uidSeq.toString(36)}`;
  }

  function getCurVersion() {
    try {
      return (chrome && chrome.runtime && chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "7.1.0";
    } catch (_) {
      return "7.1.0";
    }
  }

  function detectRuntime() {
    if (typeof __YTA_BG_BUNDLED !== "undefined" && __YTA_BG_BUNDLED) return "userscript";
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.id === "string" && chrome.runtime.id) {
        return "extension";
      }
    } catch (_) {}
    return "userscript";
  }

  // Abortable sleep: immediately rejects or resolves cleanly when caller cancels or tab closes
  function abortableSleep(ms, signal) {
    const delay = Math.max(0, Number(ms) || 0);
    if (signal && signal.aborted) {
      const e = new Error("Aborted");
      e.name = "AbortError";
      return Promise.reject(e);
    }
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(t);
        const e = new Error("Aborted");
        e.name = "AbortError";
        reject(e);
      };
      const t = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve();
      }, delay);
      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  // ---- Secret Scrubber (keeps API keys, tokens, cookies out of logs & diagnostics) ----
  const SECRET_KEY_RE = /^(api[_-]?key|alt[_-]?key|provider[_-]?key|x-goog-api-key|authorization|auth|token|access[_-]?token|refresh[_-]?token|secret|password|passwd|cookie|set-cookie|private[_-]?key)$/i;
  const SECRET_VALUE_PATTERNS = [
    /\bAIza[0-9A-Za-z_-]{20,}\b/g,
    /\bsk-(?:proj-|ant-|or-v1-)?[0-9A-Za-z_-]{16,}\b/g,
    /\bgsk_[0-9A-Za-z_-]{16,}\b/g,
    /\bnvapi-[0-9A-Za-z_-]{16,}\b/g,
    /\bgh[pousr]_[0-9A-Za-z]{20,}\b/g,
    /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
    /([?&](?:key|api_key|token|auth)=)[^&\s]+/gi,
  ];

  function scrubString(str) {
    let out = String(str);
    out = out.replace(SECRET_VALUE_PATTERNS[0], "[REDACTED_GOOGLE_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[1], "[REDACTED_API_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[2], "[REDACTED_API_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[3], "[REDACTED_NVIDIA_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[4], "[REDACTED_GH_TOKEN]");
    out = out.replace(SECRET_VALUE_PATTERNS[5], "Bearer [REDACTED]");
    out = out.replace(SECRET_VALUE_PATTERNS[6], "$1[REDACTED]");
    return out;
  }

  function scrubSecrets(val, depth = 0, seen = null) {
    if (val == null) return val;
    if (typeof val === "string") return scrubString(val);
    if (typeof val === "number" || typeof val === "boolean") return val;
    if (val instanceof Error) {
      return { name: val.name, message: scrubString(val.message || ""), code: val.code || undefined };
    }
    if (depth > 5) return "[TRUNCATED]";
    if (typeof val !== "object") return String(val);
    const s = seen || new WeakSet();
    if (s.has(val)) return "[CIRCULAR]";
    s.add(val);
    if (Array.isArray(val)) {
      return val.slice(0, 50).map((item) => scrubSecrets(item, depth + 1, s));
    }
    const out = {};
    const keys = Object.keys(val).slice(0, 60);
    for (const k of keys) {
      if (SECRET_KEY_RE.test(k)) {
        out[k] = val[k] ? "[REDACTED]" : "";
      } else {
        out[k] = scrubSecrets(val[k], depth + 1, s);
      }
    }
    return out;
  }

  // ---- Structured Bounded Ring-Buffer Logger ----
  const LOG_LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
  function createLogger(maxEntries = CONSTANTS.MAX_LOG_ENTRIES) {
    const entries = [];
    let minLevel = LOG_LEVELS.info;
    const record = (level, mod, msg, meta) => {
      const lvlNum = LOG_LEVELS[level] || LOG_LEVELS.info;
      if (lvlNum < minLevel) return;
      const entry = {
        ts: Date.now(),
        level,
        mod: String(mod || "kernel"),
        msg: scrubString(String(msg || "")).slice(0, 400),
      };
      if (meta !== undefined) entry.meta = scrubSecrets(meta);
      entries.push(entry);
      if (entries.length > maxEntries) entries.splice(0, entries.length - maxEntries);
    };
    return {
      setLevel(lvl) {
        if (LOG_LEVELS[lvl]) minLevel = LOG_LEVELS[lvl];
      },
      debug: (mod, msg, meta) => record("debug", mod, msg, meta),
      info: (mod, msg, meta) => record("info", mod, msg, meta),
      warn: (mod, msg, meta) => record("warn", mod, msg, meta),
      error: (mod, msg, meta) => record("error", mod, msg, meta),
      getEntries({ level, mod, limit = 60 } = {}) {
        const minN = level && LOG_LEVELS[level] ? LOG_LEVELS[level] : 0;
        const filtered = entries.filter(
          (e) => (!minN || (LOG_LEVELS[e.level] || 0) >= minN) && (!mod || e.mod === mod)
        );
        const cap = Math.max(1, Math.min(maxEntries, Number(limit) || 60));
        return filtered.slice(-cap);
      },
      stats() {
        let warns = 0, errors = 0;
        for (const e of entries) {
          if (e.level === "warn") warns++;
          else if (e.level === "error") errors++;
        }
        return { total: entries.length, warns, errors };
      },
      clear() {
        entries.length = 0;
      },
    };
  }

  // ---- Isolated Typed EventBus ----
  function createEventBus(logger) {
    const map = new Map();
    const on = (evt, fn) => {
      if (typeof fn !== "function") return () => {};
      let set = map.get(evt);
      if (!set) {
        set = new Set();
        map.set(evt, set);
      }
      set.add(fn);
      return () => off(evt, fn);
    };
    const off = (evt, fn) => {
      const set = map.get(evt);
      if (set) {
        set.delete(fn);
        if (!set.size) map.delete(evt);
      }
    };
    const once = (evt, fn) => {
      const wrap = (payload) => {
        off(evt, wrap);
        fn(payload);
      };
      return on(evt, wrap);
    };
    const emit = (evt, payload) => {
      const listeners = [
        ...(map.get(evt) || []),
        ...(evt !== "*" ? map.get("*") || [] : []),
      ];
      for (const fn of listeners) {
        try {
          fn(payload, evt);
        } catch (e) {
          logger && logger.error("bus", `Listener error on ${evt}`, e);
        }
      }
    };
    return { on, off, once, emit, listenerCount: (evt) => (map.get(evt) ? map.get(evt).size : 0) };
  }

  // ---- Service Container & Boot Lifecycle ----
  const logger = createLogger();
  const bus = createEventBus(logger);
  const services = new Map();
  const bootOrder = [];
  let bootPromise = null;
  let bootedAt = 0;
  const startedAt = Date.now();

  const kernel = {
    version: CONSTANTS.KERNEL_VERSION,
    startedAt,
    logger,
    bus,
    registerService(name, svc) {
      if (!name || !svc) throw new KernelError(ERR.VALIDATION, "Invalid service registration");
      if (!services.has(name)) bootOrder.push(name);
      services.set(name, svc);
      return svc;
    },
    getService(name) {
      return services.get(name) || null;
    },
    listServices() {
      return [...bootOrder];
    },
    async boot() {
      if (bootPromise) return bootPromise;
      bootPromise = (async () => {
        const results = {};
        for (const name of bootOrder) {
          const svc = services.get(name);
          if (svc && typeof svc.init === "function") {
            const t0 = Date.now();
            try {
              await svc.init(kernel);
              results[name] = { ok: true, ms: Date.now() - t0 };
            } catch (e) {
              logger.error("kernel", `Service init failed: ${name}`, e);
              results[name] = { ok: false, error: scrubString(e && e.message ? e.message : String(e)) };
            }
          } else {
            results[name] = { ok: true, ms: 0 };
          }
        }
        bootedAt = Date.now();
        logger.info("kernel", "Backend kernel booted", {
          runtime: detectRuntime(),
          version: getCurVersion(),
          services: Object.keys(results).length,
        });
        bus.emit("kernel.booted", { bootedAt, results });
        return results;
      })();
      return bootPromise;
    },
    resetBootForTest() {
      bootPromise = null;
      bootedAt = 0;
    },
    async getHealth() {
      const svcHealth = {};
      for (const name of bootOrder) {
        const svc = services.get(name);
        if (svc && typeof svc.health === "function") {
          try {
            svcHealth[name] = await svc.health();
          } catch (e) {
            svcHealth[name] = { ok: false, error: scrubString(e && e.message ? e.message : String(e)) };
          }
        } else {
          svcHealth[name] = { ok: true };
        }
      }
      return {
        ok: Object.values(svcHealth).every((s) => s && s.ok !== false),
        kernelVersion: CONSTANTS.KERNEL_VERSION,
        extensionVersion: getCurVersion(),
        runtime: detectRuntime(),
        startedAt,
        bootedAt,
        uptimeMs: Date.now() - startedAt,
        logs: logger.stats(),
        services: svcHealth,
      };
    },
  };

  BG.CONSTANTS = CONSTANTS;
  BG.ERR = ERR;
  BG.KernelError = KernelError;
  BG.ok = ok;
  BG.fail = fail;
  BG.friendlyError = friendlyError;
  BG.isLocalUrl = isLocalUrl;
  BG.isValidYtUrl = isValidYtUrl;
  BG.todayKey = todayKey;
  BG.uid = uid;
  BG.getCurVersion = getCurVersion;
  BG.detectRuntime = detectRuntime;
  BG.abortableSleep = abortableSleep;
  BG.scrubString = scrubString;
  BG.scrubSecrets = scrubSecrets;
  BG.createLogger = createLogger;
  BG.createEventBus = createEventBus;
  BG.kernel = kernel;
})();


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
      const out = {};
      for (const k of Object.keys(all)) {
        if (!CACHE_PREFIX.test(k) && !SECRET_KEYS.has(k)) out[k] = all[k];
      }
      return {
        _yta: "settings",
        version: BG.getCurVersion(),
        schemaVersion: CONSTANTS.SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        settings: out,
      };
    }

    async function importConfig(parsed) {
      const data = parsed && typeof parsed.settings === "object" ? parsed.settings : parsed;
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new KernelError(ERR.VALIDATION, "Noto'g'ri sozlamalar JSON formati.");
      }
      const clean = {};
      for (const k of Object.keys(data)) {
        if (!CACHE_PREFIX.test(k) && !SECRET_KEYS.has(k) && !k.startsWith("_")) {
          clean[k] = data[k];
        }
      }
      const count = Object.keys(clean).length;
      if (!count) throw new KernelError(ERR.VALIDATION, "Import qilinadigan sozlamalar topilmadi.");
      await set(clean, "local");
      return { importedKeys: count, keys: Object.keys(clean) };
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


// YT Assistant Backend Kernel — 02-policy.js
// Browser-wide Security, Origin Classification, Domain Policy Rules, Runtime Permission Inspector, and Rate Limiter.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { ERR, KernelError, kernel, storage, detectRuntime, isLocalUrl } = BG;

  const RESTRICTED_PROTOCOLS = new Set([
    "chrome:",
    "chrome-extension:",
    "chrome-search:",
    "chrome-untrusted:",
    "devtools:",
    "edge:",
    "extension:",
    "moz-extension:",
    "opera:",
    "brave:",
    "vivaldi:",
    "about:",
    "view-source:",
    "data:",
    "blob:",
    "javascript:",
  ]);

  const RESTRICTED_HOSTS = new Set([
    "chrome.google.com",
    "chromewebstore.google.com",
    "microsoftedge.microsoft.com",
    "addons.mozilla.org",
  ]);

  // Sensitive auth/banking/vault origins protected from automated mutations by default
  const SENSITIVE_HOST_PATTERNS = [
    /^accounts\.google\.com$/i,
    /^login\.microsoftonline\.com$/i,
    /^login\.live\.com$/i,
    /^appleid\.apple\.com$/i,
    /^id\.apple\.com$/i,
    /(^|\.)(1password|bitwarden|lastpass|dashlane|keepersecurity|proton\.me)\./i,
    /(^|\.)(paypal|stripe|wise|revolut|chase|bankofamerica|wellsfargo|citibank|hsbc|sberbank|tbank|tinkoff|click\.uz|payme\.uz|uzum\.bank)\b/i,
    /^(vault|auth|sso|oauth|signin|checkout|billing|pay|onlinebank)\./i,
  ];

  // Capability matrix: what browser permissions & sender trust each capability requires
  const CAPABILITIES = Object.freeze({
    "core:read": { permissions: [], trust: "any" },
    "core:write": { permissions: [], trust: "extension" },
    "ai:invoke": { permissions: [], trust: "any" },
    "site:read": { permissions: [], trust: "any" },
    "tab:observe": { permissions: [], optionalPermissions: ["tabs"], trust: "any" },
    "tab:control": { permissions: ["tabs"], trust: "extension" },
    "page:script": { permissions: ["scripting"], requiresHost: true, trust: "extension" },
    "system:update": { permissions: [], trust: "any" },
  });

  const DEFAULT_POLICY = Object.freeze({
    schemaVersion: 1,
    globalMode: "standard", // standard | strict | permissive
    protectSensitiveSites: true,
    rules: {}, // { [hostOrWildcard]: { access: "allow"|"readonly"|"deny", note?: string, updatedAt: number } }
  });

  function classifyUrl(rawUrl) {
    const str = String(rawUrl || "").trim();
    if (!str) {
      return { valid: false, url: "", origin: "", host: "", protocol: "", category: "restricted", sensitive: false };
    }
    try {
      const u = new URL(str);
      const protocol = u.protocol.toLowerCase();
      const host = u.hostname.toLowerCase();
      if (RESTRICTED_PROTOCOLS.has(protocol)) {
        return { valid: true, url: u.href, origin: u.origin, host, protocol, category: "restricted", sensitive: true };
      }
      if (protocol === "file:") {
        return { valid: true, url: u.href, origin: "file://", host: "", protocol, category: "restricted", sensitive: true };
      }
      if (protocol !== "http:" && protocol !== "https:") {
        return { valid: true, url: u.href, origin: u.origin, host, protocol, category: "restricted", sensitive: true };
      }
      if (RESTRICTED_HOSTS.has(host)) {
        return { valid: true, url: u.href, origin: u.origin, host, protocol, category: "restricted", sensitive: true };
      }
      const local = isLocalUrl(u.href);
      const sensitive = !local && SENSITIVE_HOST_PATTERNS.some((re) => re.test(host));
      return {
        valid: true,
        url: u.href,
        origin: u.origin,
        host,
        protocol,
        category: local ? "local" : "web",
        sensitive,
      };
    } catch (_) {
      return { valid: false, url: str, origin: "", host: "", protocol: "", category: "restricted", sensitive: false };
    }
  }

  function normalizeHostPattern(raw) {
    const s = String(raw || "").trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].split(":")[0];
    if (!s || s.length > 253 || !/^(\*\.)?[a-z0-9.-]+$/.test(s)) return "";
    return s;
  }

  function matchRule(host, rules) {
    if (!host || !rules || typeof rules !== "object") return null;
    const h = host.toLowerCase();
    if (rules[h]) return { pattern: h, ...rules[h] };
    // Check wildcard rules (*.example.com) from most specific to least specific
    const parts = h.split(".");
    for (let i = 0; i < parts.length - 1; i++) {
      const wild = "*." + parts.slice(i).join(".");
      if (rules[wild]) return { pattern: wild, ...rules[wild] };
      const bare = parts.slice(i).join(".");
      if (i > 0 && rules[bare]) return { pattern: bare, ...rules[bare] };
    }
    return null;
  }

  function createPolicyEngine() {
    let cachedPolicy = { ...DEFAULT_POLICY, rules: {} };
    const rateBuckets = new Map(); // key -> { tokens, lastRefill }

    async function loadPolicy() {
      const saved = await storage.getOne("corePolicy", null, "local");
      if (saved && typeof saved === "object") {
        cachedPolicy = {
          schemaVersion: 1,
          globalMode: ["standard", "strict", "permissive"].includes(saved.globalMode)
            ? saved.globalMode
            : "standard",
          protectSensitiveSites: saved.protectSensitiveSites !== false,
          rules: saved.rules && typeof saved.rules === "object" && !Array.isArray(saved.rules) ? { ...saved.rules } : {},
        };
      }
      return cachedPolicy;
    }

    function getPolicy() {
      return {
        ...cachedPolicy,
        rules: { ...cachedPolicy.rules },
      };
    }

    async function setGlobalMode(mode) {
      if (!["standard", "strict", "permissive"].includes(mode)) {
        throw new KernelError(ERR.VALIDATION, "Noto'g'ri policy rejimi (standard | strict | permissive).");
      }
      const next = await storage.transaction(
        "corePolicy",
        (cur) => ({
          ...(cur || DEFAULT_POLICY),
          globalMode: mode,
        }),
        { defaultValue: DEFAULT_POLICY }
      );
      cachedPolicy = next;
      kernel.bus.emit("policy.changed", { globalMode: mode });
      return getPolicy();
    }

    async function setProtectSensitiveSites(enabled) {
      const flag = !!enabled;
      const next = await storage.transaction(
        "corePolicy",
        (cur) => ({
          ...(cur || DEFAULT_POLICY),
          protectSensitiveSites: flag,
        }),
        { defaultValue: DEFAULT_POLICY }
      );
      cachedPolicy = next;
      kernel.bus.emit("policy.changed", { protectSensitiveSites: flag });
      return getPolicy();
    }

    async function setDomainRule(rawHost, access, note = "") {
      const pattern = normalizeHostPattern(rawHost);
      if (!pattern) throw new KernelError(ERR.VALIDATION, "Noto'g'ri domen nomi.");
      if (access !== null && !["allow", "readonly", "deny"].includes(access)) {
        throw new KernelError(ERR.VALIDATION, "Noto'g'ri ruxsat turi (allow | readonly | deny | null).");
      }
      const next = await storage.transaction(
        "corePolicy",
        (cur) => {
          const base = cur && typeof cur === "object" ? cur : { ...DEFAULT_POLICY };
          const rules = { ...(base.rules || {}) };
          if (access === null) {
            delete rules[pattern];
          } else {
            rules[pattern] = {
              access,
              note: String(note || "").slice(0, 140),
              updatedAt: Date.now(),
            };
          }
          return { ...base, rules };
        },
        { defaultValue: DEFAULT_POLICY }
      );
      cachedPolicy = next;
      kernel.bus.emit("policy.changed", { pattern, access });
      return getPolicy();
    }

    // Evaluates whether a given capability is allowed on a target URL
    function evaluateUrl(rawUrl, capability = "site:read") {
      const info = classifyUrl(rawUrl);
      const isMutation = capability === "page:script" || capability === "tab:control";

      // Hard invariant: browser-internal & store URLs can NEVER be scripted/injected
      if (info.category === "restricted") {
        if (capability === "tab:observe" || capability === "core:read") {
          return { allowed: true, reason: "metadata-only", access: "readonly", info };
        }
        return { allowed: false, reason: "restricted_origin", access: "deny", info };
      }

      const rule = matchRule(info.host, cachedPolicy.rules);
      if (rule) {
        if (rule.access === "deny") {
          return { allowed: false, reason: `rule_deny:${rule.pattern}`, access: "deny", info };
        }
        if (rule.access === "readonly" && isMutation) {
          return { allowed: false, reason: `rule_readonly:${rule.pattern}`, access: "readonly", info };
        }
        return { allowed: true, reason: `rule_${rule.access}:${rule.pattern}`, access: rule.access, info };
      }

      // Sensitive auth/banking/vault protection (default on unless explicit allow rule exists)
      if (cachedPolicy.protectSensitiveSites && info.sensitive && isMutation) {
        return { allowed: false, reason: "sensitive_site_protected", access: "readonly", info };
      }

      // Strict mode requires explicit allow rule for cross-site page mutations
      if (cachedPolicy.globalMode === "strict" && isMutation) {
        return { allowed: false, reason: "strict_mode_requires_allow_rule", access: "readonly", info };
      }

      return { allowed: true, reason: "default_allow", access: "allow", info };
    }

    // ---- Chrome Runtime Permission Inspector ----
    async function getPermissions() {
      const runtime = detectRuntime();
      if (runtime !== "extension" || !chrome.permissions || typeof chrome.permissions.getAll !== "function") {
        return {
          runtime,
          permissions: ["storage"],
          origins: ["https://www.youtube.com/*", "https://m.youtube.com/*"],
          capabilities: {
            tabs: false,
            scripting: false,
            alarms: false,
            webNavigation: false,
            contextMenus: false,
            allHttps: false,
          },
        };
      }
      try {
        const all = await chrome.permissions.getAll();
        const perms = Array.isArray(all.permissions) ? all.permissions : [];
        const origins = Array.isArray(all.origins) ? all.origins : [];
        const pset = new Set(perms);
        const allHttps = origins.some((o) => o === "https://*/*" || o === "<all_urls>" || o === "*://*/*");
        return {
          runtime,
          permissions: perms,
          origins,
          capabilities: {
            tabs: pset.has("tabs"),
            scripting: pset.has("scripting"),
            alarms: pset.has("alarms"),
            webNavigation: pset.has("webNavigation"),
            contextMenus: pset.has("contextMenus"),
            allHttps,
          },
        };
      } catch (e) {
        kernel.logger.warn("policy", "Failed to inspect chrome.permissions", e);
        return { runtime, permissions: [], origins: [], capabilities: {} };
      }
    }

    async function hasPermissions(permissions = [], origins = []) {
      if (!permissions.length && !origins.length) return { ok: true, missingPermissions: [], missingOrigins: [] };
      const snap = await getPermissions();
      const pset = new Set(snap.permissions);
      const missingPermissions = permissions.filter((p) => !pset.has(p));
      let missingOrigins = [];
      if (origins.length) {
        if (snap.runtime === "extension" && chrome.permissions && typeof chrome.permissions.contains === "function") {
          for (const orig of origins) {
            try {
              const ok = await chrome.permissions.contains({ origins: [orig] });
              if (!ok) missingOrigins.push(orig);
            } catch (_) {
              missingOrigins.push(orig);
            }
          }
        } else {
          missingOrigins = origins.filter((o) => !snap.origins.includes(o));
        }
      }
      return {
        ok: !missingPermissions.length && !missingOrigins.length,
        missingPermissions,
        missingOrigins,
      };
    }

    // ---- Sender Trust Classification ----
    function classifySender(sender) {
      if (!sender) return { trust: "internal", tabId: null, url: "", origin: "" };
      const runtime = detectRuntime();
      if (runtime === "userscript") {
        // In userscript sandbox, in-process calls share the sandboxed chromeShim
        const tabId = sender.tab && typeof sender.tab.id === "number" ? sender.tab.id : 0;
        const url = (sender.tab && sender.tab.url) || sender.url || "";
        return { trust: sender._trusted ? "extension" : "content", tabId, url, origin: classifyUrl(url).origin };
      }
      const extId = chrome.runtime && chrome.runtime.id;
      if (sender.id && extId && sender.id !== extId) {
        return { trust: "external", tabId: null, url: sender.url || "", origin: "" };
      }
      const url = sender.url || (sender.tab && sender.tab.url) || "";
      const isExtPage = !sender.tab && typeof url === "string" && url.startsWith(`chrome-extension://${extId}/`);
      if (isExtPage || (!sender.tab && sender.id === extId)) {
        return { trust: "extension", tabId: null, url, origin: `chrome-extension://${extId}` };
      }
      const tabId = sender.tab && typeof sender.tab.id === "number" ? sender.tab.id : null;
      return { trust: "content", tabId, url, origin: classifyUrl(url).origin };
    }

    async function assertAuthorized({ sender, capability = "core:read", targetUrl = "" }) {
      const cap = CAPABILITIES[capability];
      if (!cap) throw new KernelError(ERR.INTERNAL, `Unknown capability: ${capability}`);

      const s = classifySender(sender);
      if (s.trust === "external") {
        throw new KernelError(ERR.UNAUTHORIZED, "Tashqi manbadan so'rov taqiqlangan.");
      }
      if (cap.trust === "extension" && s.trust !== "extension" && s.trust !== "internal") {
        // Userscript in-page settings modal is trusted if explicitly marked
        throw new KernelError(ERR.UNAUTHORIZED, `Bu amal faqat kengaytma boshqaruv oynasidan bajariladi (${capability}).`);
      }

      // Extension pages (options/sidePanel/popup) act ON targetUrl, not on their own chrome-extension:// URL
      const urlToCheck = targetUrl || (s.trust === "content" ? s.url : "");
      if (urlToCheck && (capability === "page:script" || capability === "tab:control" || capability === "site:read")) {
        const verdict = evaluateUrl(urlToCheck, capability);
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Xavfsizlik siyosati rad etdi (${verdict.reason}).`, {
            reason: verdict.reason,
            url: verdict.info.origin || verdict.info.host,
            capability,
          });
        }
      }

      const requiredPerms = cap.permissions || [];
      const requiredOrigins = [];
      if (cap.requiresHost && urlToCheck) {
        const info = classifyUrl(urlToCheck);
        if (info.origin && info.category !== "restricted") requiredOrigins.push(info.origin + "/*");
      }
      if (requiredPerms.length || requiredOrigins.length) {
        const check = await hasPermissions(requiredPerms, requiredOrigins);
        if (!check.ok) {
          throw new KernelError(ERR.PERMISSION_MISSING, "Brauzer ruxsati berilmagan.", {
            capability,
            missingPermissions: check.missingPermissions,
            missingOrigins: check.missingOrigins,
          });
        }
      }
      return s;
    }

    // ---- Sliding Token-Bucket Rate Limiter ----
    function checkRateLimit(bucketKey, { capacity = 30, refillPerSec = 1 } = {}) {
      const now = Date.now();
      let b = rateBuckets.get(bucketKey);
      if (!b) {
        b = { tokens: capacity, lastRefill: now };
        rateBuckets.set(bucketKey, b);
      } else {
        const elapsedSec = Math.max(0, (now - b.lastRefill) / 1000);
        b.tokens = Math.min(capacity, b.tokens + elapsedSec * refillPerSec);
        b.lastRefill = now;
      }
      if (b.tokens >= 1) {
        b.tokens -= 1;
        // Bound map size
        if (rateBuckets.size > 400) rateBuckets.delete(rateBuckets.keys().next().value);
        return { allowed: true, remaining: Math.floor(b.tokens) };
      }
      const retryAfterMs = Math.ceil(((1 - b.tokens) / Math.max(0.01, refillPerSec)) * 1000);
      return { allowed: false, remaining: 0, retryAfterMs };
    }

    return {
      CAPABILITIES,
      DEFAULT_POLICY,
      classifyUrl,
      normalizeHostPattern,
      getPolicy,
      loadPolicy,
      setGlobalMode,
      setProtectSensitiveSites,
      setDomainRule,
      evaluateUrl,
      getPermissions,
      hasPermissions,
      classifySender,
      assertAuthorized,
      checkRateLimit,
      async init() {
        await loadPolicy();
      },
      async health() {
        const perms = await getPermissions();
        return {
          ok: true,
          globalMode: cachedPolicy.globalMode,
          protectSensitiveSites: cachedPolicy.protectSensitiveSites,
          ruleCount: Object.keys(cachedPolicy.rules || {}).length,
          capabilities: perms.capabilities,
        };
      },
    };
  }

  const policy = createPolicyEngine();
  kernel.registerService("policy", policy);
  BG.policy = policy;
  BG.createPolicyEngine = createPolicyEngine;
})();


// YT Assistant Backend Kernel — 03-scheduler.js
// MV3 Service Worker KeepAlive ref-counter & chrome.alarms-backed Job Scheduler (with Userscript timer fallback).
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, kernel, storage } = BG;

  const ALARM_PREFIX = "yta_job:";

  function hasChromeAlarms() {
    try {
      return !!(
        typeof chrome !== "undefined" &&
        chrome.alarms &&
        typeof chrome.alarms.create === "function" &&
        chrome.alarms.onAlarm &&
        typeof chrome.alarms.onAlarm.addListener === "function"
      );
    } catch (_) {
      return false;
    }
  }

  function createScheduler() {
    let kaCount = 0;
    let kaTimer = null;
    const jobs = new Map(); // name -> { name, periodInMinutes, run, running, timerId, lastRunAt, lastStatus, runCount }
    let alarmHooked = false;

    // Keeps MV3 Service Worker alive during long AI streams / quota waits
    function keepAlive(on) {
      kaCount = Math.max(0, kaCount + (on ? 1 : -1));
      if (kaCount > 0 && !kaTimer) {
        kaTimer = setInterval(() => {
          try {
            if (chrome && chrome.runtime && typeof chrome.runtime.getPlatformInfo === "function") {
              chrome.runtime.getPlatformInfo(() => void (chrome.runtime && chrome.runtime.lastError));
            }
          } catch (_) {}
        }, CONSTANTS.KEEPALIVE_MS);
      } else if (kaCount === 0 && kaTimer) {
        clearInterval(kaTimer);
        kaTimer = null;
      }
      return kaCount;
    }

    async function executeJob(name, trigger = "alarm") {
      const job = jobs.get(name);
      if (!job || job.running) return { ok: false, skipped: true };
      job.running = true;
      const t0 = Date.now();
      try {
        await job.run({ trigger, kernel });
        job.lastRunAt = Date.now();
        job.lastMs = job.lastRunAt - t0;
        job.lastStatus = "ok";
        job.runCount++;
        return { ok: true, ms: job.lastMs };
      } catch (e) {
        job.lastRunAt = Date.now();
        job.lastMs = job.lastRunAt - t0;
        job.lastStatus = "error";
        kernel.logger.error("scheduler", `Job failed: ${name}`, e);
        return { ok: false, error: String(e && e.message ? e.message : e) };
      } finally {
        job.running = false;
      }
    }

    function hookAlarmListener() {
      if (alarmHooked || !hasChromeAlarms()) return;
      alarmHooked = true;
      chrome.alarms.onAlarm.addListener((alarm) => {
        if (!alarm || typeof alarm.name !== "string" || !alarm.name.startsWith(ALARM_PREFIX)) return;
        const jobName = alarm.name.slice(ALARM_PREFIX.length);
        kernel.boot().then(() => executeJob(jobName, "alarm")).catch(() => {});
      });
    }

    function registerJob(name, { periodInMinutes, delayInMinutes, run }) {
      if (!name || typeof run !== "function") return;
      const existing = jobs.get(name);
      if (existing && existing.timerId) clearInterval(existing.timerId);
      const entry = {
        name,
        periodInMinutes: Number(periodInMinutes) || 0,
        delayInMinutes: Number(delayInMinutes) || 0,
        run,
        running: false,
        timerId: null,
        lastRunAt: existing ? existing.lastRunAt : 0,
        lastMs: existing ? existing.lastMs : 0,
        lastStatus: existing ? existing.lastStatus : "idle",
        runCount: existing ? existing.runCount : 0,
      };
      jobs.set(name, entry);
      scheduleJob(entry);
    }

    function scheduleJob(entry) {
      if (!entry.periodInMinutes && !entry.delayInMinutes) return;
      if (hasChromeAlarms()) {
        hookAlarmListener();
        const alarmName = ALARM_PREFIX + entry.name;
        const info = {};
        if (entry.periodInMinutes > 0) info.periodInMinutes = Math.max(1, entry.periodInMinutes);
        if (entry.delayInMinutes > 0) info.delayInMinutes = Math.max(0.5, entry.delayInMinutes);
        try {
          chrome.alarms.create(alarmName, info);
        } catch (e) {
          kernel.logger.warn("scheduler", `Failed to schedule alarm ${entry.name}`, e);
        }
      } else if (entry.periodInMinutes > 0) {
        // Userscript fallback: bounded interval
        const ms = Math.max(60000, entry.periodInMinutes * 60000);
        entry.timerId = setInterval(() => {
          executeJob(entry.name, "timer").catch(() => {});
        }, ms);
      }
    }

    function unregisterJob(name) {
      const entry = jobs.get(name);
      if (!entry) return;
      if (entry.timerId) clearInterval(entry.timerId);
      if (hasChromeAlarms()) {
        try {
          chrome.alarms.clear(ALARM_PREFIX + name);
        } catch (_) {}
      }
      jobs.delete(name);
    }

    function listJobs() {
      return [...jobs.values()].map((j) => ({
        name: j.name,
        periodInMinutes: j.periodInMinutes,
        running: j.running,
        lastRunAt: j.lastRunAt,
        lastMs: j.lastMs,
        lastStatus: j.lastStatus,
        runCount: j.runCount,
      }));
    }

    return {
      keepAlive,
      hookAlarmListener,
      registerJob,
      unregisterJob,
      executeJob,
      listJobs,
      async init() {
        hookAlarmListener();
        // Built-in periodic maintenance: prune expired model blocks & session caches
        registerJob("core.maintenance", {
          periodInMinutes: 30,
          run: async () => {
            await storage.cachePrune(false);
            await storage.transaction(
              "blocked",
              (cur) => {
                if (!cur || typeof cur !== "object") return cur;
                const now = Date.now();
                const out = {};
                let dropped = 0;
                for (const [m, until] of Object.entries(cur)) {
                  if (typeof until === "number" && until > now) out[m] = until;
                  else dropped++;
                }
                return dropped ? out : cur;
              },
              { defaultValue: {} }
            );
            const tabsSvc = kernel.getService("tabs");
            if (tabsSvc && typeof tabsSvc.pruneStale === "function") {
              await tabsSvc.pruneStale();
            }
          },
        });
      },
      async health() {
        return {
          ok: true,
          chromeAlarms: hasChromeAlarms(),
          activeKeepAlives: kaCount,
          jobs: listJobs(),
        };
      },
    };
  }

  const scheduler = createScheduler();
  kernel.registerService("scheduler", scheduler);
  BG.scheduler = scheduler;
  BG.createScheduler = createScheduler;
})();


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
            if (rec && typeof rec.tabId === "number") tabs.set(rec.tabId, rec);
          }
          if (typeof snap.activeTabId === "number") activeTabId = snap.activeTabId;
          if (typeof snap.activeWindowId === "number") activeWindowId = snap.activeWindowId;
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
      const targetRec = tabId != null ? tabs.get(tabId) : null;
      if (targetRec && targetRec.url) {
        const verdict = policy.evaluateUrl(targetRec.url, "tab:control");
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Bu sahifada tab boshqaruvi cheklangan (${verdict.reason}).`, {
            reason: verdict.reason,
            host: targetRec.host,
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
      const url = (rec && rec.url) || "";
      if (url) {
        const verdict = policy.evaluateUrl(url, "page:script");
        if (!verdict.allowed) {
          throw new KernelError(ERR.POLICY_DENIED, `Sahifaga skript kiritish cheklangan (${verdict.reason}).`, {
            reason: verdict.reason,
          });
        }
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


// YT Assistant Backend Kernel — 05-http.js
// Resilient HTTP Transport: Abort/Timeout/Idle Watchdog, Null-Body Safe SSE Parser, In-Flight Deduplication, Circuit Breaker.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, ERR, KernelError, kernel } = BG;

  function originKey(url) {
    try {
      return new URL(String(url)).origin;
    } catch (_) {
      return "unknown";
    }
  }

  function createHttpTransport() {
    const inflight = new Map(); // dedupeKey -> Promise
    const circuits = new Map(); // origin -> { failures, openUntil, halfOpenProbe }

    const CB_THRESHOLD = 5;
    const CB_OPEN_MS = 30000;

    function getCircuit(origin) {
      let c = circuits.get(origin);
      if (!c) {
        c = { failures: 0, openUntil: 0, halfOpenProbe: false };
        circuits.set(origin, c);
      }
      return c;
    }

    function checkCircuit(url, useCircuit = true) {
      if (!useCircuit) return null;
      const orig = originKey(url);
      const c = getCircuit(orig);
      const now = Date.now();
      if (c.openUntil > now) {
        throw new KernelError(ERR.CIRCUIT_OPEN, `Server vaqtincha bloklangan (${orig}), qayta urinish birozdan keyin.`, {
          origin: orig,
          retryAfterMs: c.openUntil - now,
        }, true);
      }
      if (c.openUntil > 0 && c.openUntil <= now) {
        c.halfOpenProbe = true;
      }
      return orig;
    }

    function recordSuccess(orig) {
      if (!orig) return;
      const c = getCircuit(orig);
      c.failures = 0;
      c.openUntil = 0;
      c.halfOpenProbe = false;
    }

    function recordInfraFailure(orig) {
      if (!orig) return;
      const c = getCircuit(orig);
      c.failures += 1;
      if (c.halfOpenProbe || c.failures >= CB_THRESHOLD) {
        c.openUntil = Date.now() + CB_OPEN_MS;
        c.halfOpenProbe = false;
        kernel.logger.warn("http", `Circuit breaker opened for ${orig}`, { failures: c.failures, openMs: CB_OPEN_MS });
      }
    }

    function resetCircuits() {
      circuits.clear();
    }

    // Deduplicates concurrent identical read-only network calls (SponsorBlock, LRCLIB, Updater)
    function dedupe(key, fn) {
      if (!key) return fn();
      if (inflight.has(key)) return inflight.get(key);
      const p = Promise.resolve()
        .then(fn)
        .finally(() => {
          if (inflight.get(key) === p) inflight.delete(key);
        });
      inflight.set(key, p);
      return p;
    }

    // Fetch with timeout, external AbortSignal chaining, and optional circuit breaker
    async function request(url, init = {}, opts = {}) {
      const timeoutMs = Number(opts.timeoutMs) || CONSTANTS.TIMEOUT_MS;
      const useCircuit = opts.circuitBreaker !== false;
      const orig = checkCircuit(url, useCircuit);

      const ctrl = new AbortController();
      let timedOut = false;
      let timer = setTimeout(() => {
        timedOut = true;
        ctrl.abort();
      }, timeoutMs);

      const onExtAbort = () => ctrl.abort();
      if (opts.signal) {
        if (opts.signal.aborted) {
          clearTimeout(timer);
          const e = new Error("Aborted");
          e.name = "AbortError";
          e.externalAbort = true;
          throw e;
        }
        opts.signal.addEventListener("abort", onExtAbort, { once: true });
      }

      const resetTimer = (ms) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timedOut = true;
          ctrl.abort();
        }, ms);
      };

      const cleanup = () => {
        clearTimeout(timer);
        if (opts.signal) opts.signal.removeEventListener("abort", onExtAbort);
      };

      try {
        const res = await fetch(url, { ...init, signal: ctrl.signal });
        if (res.status >= 500 && res.status !== 503) {
          recordInfraFailure(orig);
        } else {
          recordSuccess(orig);
        }
        return {
          res,
          resetTimer,
          cleanup,
          abort: () => ctrl.abort(),
          wasTimedOut: () => timedOut,
          isExtAborted: () => !!(opts.signal && opts.signal.aborted),
        };
      } catch (e) {
        cleanup();
        const extAborted = !!(opts.signal && opts.signal.aborted);
        if (!extAborted) recordInfraFailure(orig);
        if (e && typeof e === "object") {
          e.timedOut = timedOut;
          e.externalAbort = extAborted;
        }
        throw e;
      }
    }

    // Null-body safe SSE stream reader (fixes res.body.getReader() null crash in MV3 proxies & Userscript gmFetch!)
    // mode: "event" (double-newline event blocks, e.g. Gemini) | "line" (line-by-line data:, e.g. OpenAI)
    async function readSse(res, { mode = "event", idleMs = CONSTANTS.IDLE_MS, resetTimer, onEvent }) {
      const extractDataLines = (evt) =>
        evt
          .split(/\r?\n/)
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).replace(/^ /, ""));

      const feedTextBlock = (text) => {
        if (mode === "line") {
          for (const l of String(text || "").split(/\r?\n/)) {
            if (l.startsWith("data:")) onEvent([l.slice(5).replace(/^ /, "")]);
          }
          return;
        }
        let buf = String(text || "");
        let m;
        while ((m = /\r?\n\r?\n/.exec(buf))) {
          const evt = buf.slice(0, m.index);
          buf = buf.slice(m.index + m[0].length);
          const dl = extractDataLines(evt);
          if (dl.length) onEvent(dl);
        }
        if (buf.trim()) {
          const dl = extractDataLines(buf);
          if (dl.length) onEvent(dl);
        }
      };

      // Graceful fallback when body stream is null (proxy/gmFetch buffered response)
      if (!res.body || typeof res.body.getReader !== "function") {
        const raw = await res.text().catch(() => "");
        if (!raw) return { streamed: false, raw: "" };
        if (raw.includes("data:")) {
          feedTextBlock(raw);
          return { streamed: true, raw };
        }
        return { streamed: false, raw };
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (typeof resetTimer === "function") resetTimer(idleMs);
          buf += dec.decode(value, { stream: true });
          if (mode === "line") {
            const lines = buf.split(/\r?\n/);
            buf = lines.pop() || "";
            for (const l of lines) {
              if (l.startsWith("data:")) onEvent([l.slice(5).replace(/^ /, "")]);
            }
          } else {
            let m;
            while ((m = /\r?\n\r?\n/.exec(buf))) {
              const evt = buf.slice(0, m.index);
              buf = buf.slice(m.index + m[0].length);
              const dl = extractDataLines(evt);
              if (dl.length) onEvent(dl);
            }
          }
        }
        buf += dec.decode();
        if (buf.trim()) {
          if (mode === "line") {
            for (const l of buf.split(/\r?\n/)) {
              if (l.startsWith("data:")) onEvent([l.slice(5).replace(/^ /, "")]);
            }
          } else {
            const dl = extractDataLines(buf);
            if (dl.length) onEvent(dl);
          }
        }
        return { streamed: true, raw: "" };
      } finally {
        try {
          reader.releaseLock();
        } catch (_) {}
      }
    }

    return {
      request,
      readSse,
      dedupe,
      resetCircuits,
      getCircuitSnapshot() {
        const out = {};
        const now = Date.now();
        for (const [k, c] of circuits.entries()) {
          out[k] = {
            state: c.openUntil > now ? "open" : c.halfOpenProbe ? "half-open" : "closed",
            failures: c.failures,
            retryAfterMs: c.openUntil > now ? c.openUntil - now : 0,
          };
        }
        return out;
      },
      async health() {
        const snap = this.getCircuitSnapshot();
        const openCount = Object.values(snap).filter((x) => x.state === "open").length;
        return {
          ok: true,
          inflightDeduped: inflight.size,
          openCircuits: openCount,
          circuits: snap,
        };
      },
    };
  }

  const http = createHttpTransport();
  kernel.registerService("http", http);
  BG.http = http;
  BG.createHttpTransport = createHttpTransport;
})();


// YT Assistant Backend Kernel — 06-providers.js
// Pluggable Multi-Provider AI Gateway v2.1:
// - Multi-bucket Free-Tier fallback pool + automatic account model discovery spillover
// - Free-Tier Google Search 429 auto-strip (never blacklists working models!)
// - TPM / context-too-large detection + automatic adaptive prompt shrinking & retry
// - Thinking-budget MAX_TOKENS empty-reply recovery
// - Signal-aware concurrency queue + abortable cooldown waits + atomic usage telemetry
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const {
    CONSTANTS,
    ERR,
    KernelError,
    kernel,
    storage,
    scheduler,
    http,
    isLocalUrl,
    isValidYtUrl,
    todayKey,
    abortableSleep,
  } = BG;

  // ---- Smart Quota & Error Classification ----
  function parseQuota(data) {
    const details = (data && data.error && data.error.details) || [];
    const msg = String((data && data.error && data.error.message) || "");
    let retry = 0;
    let day = false;
    let tpm = /tokens?\s*per\s*minute|input\s*token|token\s*count\s*exceeds|context\s*length|payload\s*too\s*large/i.test(msg);
    let searchQuota = /grounding|google[_\s-]?search|search\s*request/i.test(msg);
    let zero = /limit:\s*0\b/.test(msg);

    for (const d of details) {
      const type = d["@type"] || "";
      if (/RetryInfo/.test(type) && d.retryDelay) retry = Math.ceil(parseFloat(d.retryDelay)) || 0;
      if (/QuotaFailure/.test(type)) {
        for (const v of d.violations || []) {
          const qid = String(v.quotaId || "") + " " + String(v.quotaMetric || "");
          if (/PerDay/i.test(qid)) day = true;
          if (/Token/i.test(qid) && /PerMinute|Input/i.test(qid)) tpm = true;
          if (/Search|Ground/i.test(qid)) searchQuota = true;
          if (String(v.quotaValue) === "0") zero = true;
        }
      }
    }
    const kind = searchQuota ? "search" : tpm && !day && !zero ? "tpm" : zero ? "zero" : day ? "day" : "minute";
    return { kind, retry, tpm, searchQuota, zero, day };
  }

  function httpError(res, data, model) {
    const msg = String((data && data.error && data.error.message) || "");
    const busy = res.status === 503 || (data && data.error && data.error.status === "UNAVAILABLE");
    const tooLarge =
      res.status === 413 ||
      /token count exceeds|exceeds the maximum|context length|request payload size exceeds|too many tokens/i.test(msg);
    if (res.status === 429) {
      const q = parseQuota(data);
      return {
        error: `Limit (${model}): ${msg}`.trim(),
        quota: true,
        quotaKind: q.kind,
        retryAfter: q.retry,
        tpm: q.tpm,
        searchQuota: q.searchQuota,
      };
    }
    if (tooLarge) {
      return {
        error: msg || `Kontekst juda katta (${model})`,
        quota: false,
        tpm: true,
        tooLarge: true,
      };
    }
    return { error: msg || `API xatosi (${res.status})`, busy };
  }

  const partTexts = (cand) =>
    ((cand && cand.content && cand.content.parts) || []).filter((p) => !p.thought).map((p) => p.text || "");

  function sourcesOf(cand) {
    return ((cand && cand.groundingMetadata && cand.groundingMetadata.groundingChunks) || [])
      .map((c) => c.web)
      .filter((w) => w && w.uri)
      .map((w) => ({ title: w.title || "", uri: w.uri }))
      .filter((s, i, a) => a.findIndex((x) => x.uri === s.uri) === i)
      .slice(0, 5);
  }

  function isLiteOrSmallModel(model) {
    return /(flash-lite|^gemma\b|[-_]mini\b|[-_]8b\b|[-_]nano\b)/i.test(String(model || ""));
  }

  function isGemini4Model(model) {
    return /^gemini-4/i.test(String(model || ""));
  }

  function buildThinkingConfig(model, think, maxOut) {
    if (think === "off") return null;
    // Gemma models do not support Gemini thinkingConfig
    if (/^gemma/i.test(model)) return null;
    if (isGemini4Model(model)) {
      // Gemini 4 rejects "minimal" with HTTP 400 and defaults to "high" when omitted.
      // For small utility calls (maxOut <= 2048) with unspecified think, force "low" so thinking never starves output.
      if (think === null || think === undefined) {
        return maxOut && Number(maxOut) <= 2048 ? { thinkingLevel: "low" } : null;
      }
      let lvl = think === "minimal" ? "low" : String(think);
      if (lvl === "xhigh" && /carbon|argon/i.test(model)) lvl = "high";
      if (!["low", "medium", "high", "xhigh"].includes(lvl)) lvl = "low";
      return { thinkingLevel: lvl };
    }
    if (think === null || think === undefined) return null;
    // Cap thinking on flash-lite models so they stay fast and don't starve output budget
    const effThink = isLiteOrSmallModel(model) && (think === "high" || think === "medium") ? "low" : think;
    if (/^gemini-3/i.test(model)) {
      return { thinkingLevel: effThink || "low" };
    }
    if (/^gemini-2\.5/i.test(model)) {
      const isPro = /pro/i.test(model);
      const map = { minimal: isPro ? 1024 : 0, low: 1024, medium: 3072, high: 6144 };
      const budget = map[effThink] !== undefined ? map[effThink] : -1;
      return { thinkingBudget: budget };
    }
    return null;
  }

  // Strip <think>...</think> reasoning traces cleanly for OpenAI-compatible reasoning models (DeepSeek/Qwen/GPT-OSS)
  function stripThinkTags(text, fallbackInner = false) {
    const raw = String(text || "");
    const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<\/?think>/gi, "").trim();
    if (cleaned || !fallbackInner) return cleaned;
    return raw.replace(/<\/?think>/gi, "").trim();
  }

  function createThinkStripper(onEmit) {
    let inThink = false;
    let buf = "";
    let rawAll = "";
    let visibleAll = "";

    const emit = (s) => {
      if (!s) return;
      const piece = !visibleAll ? s.replace(/^\s+/, "") : s;
      if (!piece) return;
      visibleAll += piece;
      if (onEmit) onEmit(piece);
    };

    const push = (chunk) => {
      if (!chunk) return;
      rawAll += chunk;
      buf += chunk;
      while (buf.length) {
        if (!inThink) {
          const openM = /<think>/i.exec(buf);
          if (openM) {
            emit(buf.slice(0, openM.index));
            buf = buf.slice(openM.index + openM[0].length);
            inThink = true;
            continue;
          }
          // Hold back a potential split "<think>" prefix at the tail of the chunk
          const lt = buf.lastIndexOf("<");
          if (lt >= 0 && buf.length - lt < 7 && "<think>".startsWith(buf.slice(lt).toLowerCase())) {
            emit(buf.slice(0, lt));
            buf = buf.slice(lt);
          } else {
            emit(buf);
            buf = "";
          }
          break;
        } else {
          const closeM = /<\/think>/i.exec(buf);
          if (closeM) {
            buf = buf.slice(closeM.index + closeM[0].length);
            inThink = false;
            continue;
          }
          // Discard inner thought bytes except last 8 chars in case "</think>" is split across chunks
          if (buf.length > 8) buf = buf.slice(-8);
          break;
        }
      }
    };

    const flush = () => {
      if (!inThink && buf) {
        emit(buf);
        buf = "";
      }
      if (visibleAll.trim()) return visibleAll.trim();
      const fallback = stripThinkTags(rawAll, true);
      if (fallback && onEmit) onEmit(fallback);
      return fallback;
    };

    return { push, flush };
  }

  function hostLabel(url) {
    try {
      const h = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
      if (h.includes("nvidia")) return "NVIDIA";
      if (h.includes("groq")) return "Groq";
      if (h.includes("openrouter")) return "OpenRouter";
      if (h.includes("deepseek")) return "DeepSeek";
      if (h.includes("mistral")) return "Mistral";
      if (h === "localhost" || h === "127.0.0.1") return "Ollama";
      return h.split(".")[0] || "Alt";
    } catch (_) {
      return "Alt";
    }
  }

  // ---- Adaptive Prompt Compaction for TPM / Context-Size Recovery ----
  function shrinkTextKeepEnds(text, targetChars) {
    const s = String(text || "");
    if (s.length <= targetChars) return s;
    const headLen = Math.floor(targetChars * 0.58);
    const tailLen = Math.max(0, targetChars - headLen - 40);
    return (
      s.slice(0, headLen) +
      "\n\n[... qisqartirildi (TPM/kontekst limiti) ...]\n\n" +
      (tailLen > 0 ? s.slice(s.length - tailLen) : "")
    );
  }

  function compactMessages(messages, maxTurns = 4, maxMsgChars = 1200) {
    if (!Array.isArray(messages) || !messages.length) return [];
    const sliced = messages.slice(-Math.max(1, maxTurns));
    while (sliced.length > 1 && sliced[0].role === "assistant") sliced.shift();
    return sliced.map((m, idx) => {
      const isLast = idx === sliced.length - 1;
      const lim = isLast ? maxMsgChars * 2 : maxMsgChars;
      const content = String(m.content || "");
      return {
        role: m.role,
        content: content.length > lim ? content.slice(0, lim) + "…" : content,
      };
    });
  }

  function compactPayloadForTpm(system, messages, level = 1) {
    const sysCap = level === 1 ? 32000 : 12000;
    const turnCap = level === 1 ? 4 : 2;
    const msgCap = level === 1 ? 1400 : 800;
    return {
      system: shrinkTextKeepEnds(system, sysCap),
      messages: compactMessages(messages, turnCap, msgCap),
    };
  }

  function rankGeminiModel(name) {
    const n = String(name || "").toLowerCase();
    if (/^gemini-4-hydrogen$/.test(n)) return 5;
    if (/^gemini-4-helium$/.test(n)) return 6;
    if (/^gemini-4-neon$/.test(n)) return 7;
    if (/^gemini-4-argon$/.test(n)) return 8;
    if (/^gemini-4-carbon$/.test(n)) return 9;
    if (/^gemini-4/.test(n)) return 9;
    if (/^gemini-3\.8-flash$/.test(n)) return 10;
    if (/^gemini-3\.6-flash$/.test(n)) return 15;
    if (/^gemini-3\.5-flash-lite$/.test(n)) return 20;
    if (/^gemini-3\.1-flash-lite$/.test(n)) return 25;
    if (/^gemini-2\.5-flash$/.test(n)) return 30;
    if (/^gemini-2\.5-flash-lite$/.test(n)) return 35;
    if (/^gemini-3.*flash/.test(n)) return 22;
    if (/^gemini-3/.test(n)) return 28;
    if (/^gemini-2\.5/.test(n)) return 38;
    if (/^gemini-2/.test(n)) return 45;
    if (/^gemma-3/.test(n)) return 60;
    if (/^gemma/.test(n)) return 70;
    return 90;
  }

  function rankAltModel(name) {
    const n = String(name || "").toLowerCase();
    if (/deepseek-v4-pro|deepseek-r1/.test(n)) return 5;
    if (/deepseek-v4|deepseek-v3/.test(n)) return 8;
    if (/openai\/gpt-oss-120b/.test(n)) return 9;
    if (/openrouter\/free/.test(n)) return 10;
    if (/qwen.*397b|qwen4|qwen3\.8|qwen3\.5/.test(n)) return 12;
    if (/llama-3\.3-70b|nemotron.*49b/.test(n)) return 16;
    if (/gpt-oss-20b|qwen3|qwen2\.5-72b|qwen2\.5-coder-32b/.test(n)) return 20;
    if (/mistral-large|deepseek|qwen/.test(n)) return 25;
    if (/llama-3\.[1-3]-70b|claude|gpt-5|gpt-4/.test(n)) return 30;
    if (/gemma|llama|mistral/.test(n)) return 50;
    return 80;
  }

  // ---- Built-in Provider #1: Google Gemini ----
  const geminiProvider = {
    id: "gemini",
    label: "Google Gemini",
    supportsStreaming: true,
    supportsVision: true,
    supportsVideoUri: true,
    supportsSearch: true,

    async invoke({ model, conn, system, messages, search, maxOut, think, frames, videoUri }, ctx = {}) {
      const stream = typeof ctx.onDelta === "function";
      let emitted = false;
      let handle = null;
      try {
        const thinkingConfig = buildThinkingConfig(model, think, maxOut);
        const imgList = Array.isArray(frames)
          ? frames.filter((f) => f && f.data)
          : frames && frames.data
          ? [frames]
          : [];
        const safeVideoUri = isValidYtUrl(videoUri) ? videoUri : "";
        let lastUserIdx = -1;
        for (let i = messages.length - 1; i >= 0; i--) {
          if (messages[i].role !== "assistant") {
            lastUserIdx = i;
            break;
          }
        }
        // Gemma models do not support systemInstruction on all endpoints; inline system prefix cleanly
        const isGemma = /^gemma/i.test(model);
        const isGem4 = isGemini4Model(model);
        const rawMax = Number(maxOut) || (isGem4 ? 4096 : 2048);
        // Gemini 4 shares output budget with thinking tokens, so enforce a safe floor
        const effMaxOut = isGem4
          ? rawMax <= 256
            ? 1024
            : Math.max(4096, rawMax)
          : Math.max(1024, rawMax);
        const contents = messages.map((x, idx) => {
          const parts = [];
          if (idx === lastUserIdx && safeVideoUri && !isGemma) {
            parts.push({ fileData: { fileUri: safeVideoUri } });
          }
          if (idx === lastUserIdx && imgList.length && !isGemma) {
            imgList.forEach((im) =>
              parts.push({ inlineData: { mimeType: im.mimeType || "image/jpeg", data: im.data } })
            );
          }
          const txt = isGemma && idx === 0 && system ? `${system}\n\n---\n${x.content}` : x.content;
          parts.push({ text: txt });
          return { role: x.role === "assistant" ? "model" : "user", parts };
        });

        const body = {
          ...(isGemma ? {} : { systemInstruction: { parts: [{ text: system }] } }),
          contents,
          generationConfig: {
            maxOutputTokens: effMaxOut,
            ...(thinkingConfig ? { thinkingConfig } : {}),
          },
        };
        if (search && !isGemma) body.tools = [{ google_search: {} }];

        const url = `${conn.base}/v1beta/models/${encodeURIComponent(model)}:${
          stream ? "streamGenerateContent?alt=sse" : "generateContent"
        }`;
        handle = await http.request(
          url,
          {
            method: "POST",
            headers: { "content-type": "application/json", "x-goog-api-key": conn.apiKey },
            body: JSON.stringify(body),
          },
          {
            timeoutMs: stream ? ctx.firstByteMs || CONSTANTS.FIRST_BYTE_MS : CONSTANTS.TIMEOUT_MS,
            signal: ctx.signal,
            circuitBreaker: false,
          }
        );

        const { res, resetTimer } = handle;
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          return httpError(res, data, model);
        }

        if (!stream) {
          const data = await res.json().catch(() => ({}));
          const cand = data.candidates && data.candidates[0];
          const text = partTexts(cand).join("\n").trim();
          const finishReason = (cand && cand.finishReason) || "";
          if (!text) {
            return {
              error: "Model bo'sh javob qaytardi (kontent bloklangan yoki o'ylash limiti tugagan).",
              emptyMaxTokens: finishReason === "MAX_TOKENS",
              finishReason,
            };
          }
          const um = data.usageMetadata || null;
          const usage = um
            ? {
                inTok: um.promptTokenCount || 0,
                outTok: um.candidatesTokenCount || 0,
                totalTok: um.totalTokenCount || (um.promptTokenCount || 0) + (um.candidatesTokenCount || 0),
              }
            : null;
          return { text, sources: sourcesOf(cand), model, provider: "gemini", usage };
        }

        let text = "";
        let grounding = null;
        let blocked = "";
        let finishReason = "";
        let usage = null;
        let thinkStartedAt = 0;
        let thoughtNotified = false;
        const maxThinkMs = Number(ctx.maxThinkMs) || CONSTANTS.MAX_THINK_SILENCE_MS || 32000;

        const handleChunk = (lines) => {
          let data;
          try {
            data = JSON.parse(lines.join("\n"));
          } catch (_) {
            return;
          }
          if (data.error) {
            const e = new Error(data.error.message || "Oqim xatosi");
            e.apiErr = data;
            throw e;
          }
          if (data.usageMetadata) {
            const um = data.usageMetadata;
            usage = {
              inTok: um.promptTokenCount || 0,
              outTok: um.candidatesTokenCount || 0,
              totalTok: um.totalTokenCount || (um.promptTokenCount || 0) + (um.candidatesTokenCount || 0),
            };
          }
          const c = data.candidates && data.candidates[0];
          if (!c) {
            if (data.promptFeedback && data.promptFeedback.blockReason) blocked = data.promptFeedback.blockReason;
            return;
          }
          if (c.finishReason) finishReason = c.finishReason;
          if (c.groundingMetadata) grounding = c.groundingMetadata;
          const parts = (c.content && c.content.parts) || [];
          const hasThought = parts.some((p) => p && p.thought);
          const piece = partTexts(c).join("");
          if (piece) {
            thinkStartedAt = 0;
            text += piece;
            emitted = true;
            ctx.onDelta(piece);
          } else if (hasThought && !emitted) {
            if (!thinkStartedAt) thinkStartedAt = Date.now();
            if (!thoughtNotified) {
              thoughtNotified = true;
              if (typeof ctx.onStatus === "function") ctx.onStatus({ stage: "thinking", model });
            }
            if (Date.now() - thinkStartedAt > maxThinkMs) {
              const e = new Error(`${model}: fikrlash juda cho'zildi.`);
              e.thinkTimeout = true;
              try { handle && handle.abort && handle.abort(); } catch (_) {}
              throw e;
            }
          }
        };

        const sseRes = await http.readSse(res, {
          mode: "event",
          idleMs: CONSTANTS.IDLE_MS,
          resetTimer,
          onEvent: handleChunk,
        });

        if (!sseRes.streamed && sseRes.raw) {
          try {
            const data = JSON.parse(sseRes.raw);
            const items = Array.isArray(data) ? data : [data];
            items.forEach((d) => handleChunk([JSON.stringify(d)]));
          } catch (_) {}
        }

        if (!text.trim()) {
          return {
            error: "Model bo'sh javob qaytardi" + (blocked ? ` (${blocked})` : " (kontent bloklangan yoki o'ylash limiti tugagan)."),
            emptyMaxTokens: finishReason === "MAX_TOKENS" || thoughtNotified,
            finishReason,
          };
        }
        return { text: text.trim(), sources: sourcesOf({ groundingMetadata: grounding }), model, provider: "gemini", usage };
      } catch (e) {
        if (e && e.thinkTimeout) {
          return { error: e.message || `${model}: fikrlash juda cho'zildi.`, timeout: true, thinkTimeout: true, emitted };
        }
        if (e && e.apiErr) {
          return { ...httpError({ status: e.apiErr.error && e.apiErr.error.code }, e.apiErr, model), emitted };
        }
        if (e && e.name === "AbortError") {
          if (e.externalAbort || (ctx.signal && ctx.signal.aborted)) {
            return { error: "Bekor qilindi", cancelled: true };
          }
          return {
            error: stream
              ? `${model}: javob uzilib qoldi (javob kelmay qoldi).`
              : `${model}: ${CONSTANTS.TIMEOUT_MS / 1000} soniyada javob bermadi.`,
            timeout: true,
            emitted,
          };
        }
        throw e;
      } finally {
        if (handle) handle.cleanup();
      }
    },
  };

  // ---- Built-in Provider #2: OpenAI-Compatible (Groq, OpenRouter, DeepSeek, Ollama, LM Studio) ----
  const openaiCompatProvider = {
    id: "openai-compat",
    label: "OpenAI-Compatible",
    supportsStreaming: true,
    supportsVision: true,
    supportsVideoUri: false,
    supportsSearch: false,

    async invoke({ cfg, system, messages, maxOut, frames }, ctx = {}) {
      const stream = typeof ctx.onDelta === "function";
      let handle = null;
      try {
        const sys = system.length > 100000 ? shrinkTextKeepEnds(system, 100000) : system;
        const imgList = Array.isArray(frames)
          ? frames.filter((f) => f && f.data)
          : frames && frames.data
          ? [frames]
          : [];
        let lastUserIdx = -1;
        for (let i = messages.length - 1; i >= 0; i--) {
          if (messages[i].role !== "assistant") {
            lastUserIdx = i;
            break;
          }
        }
        const payloadMsgs = [
          { role: "system", content: sys },
          ...messages.map(({ role, content }, idx) => {
            if (idx === lastUserIdx && imgList.length) {
              return {
                role,
                content: [
                  { type: "text", text: content },
                  ...imgList.map((im) => ({
                    type: "image_url",
                    image_url: { url: `data:${im.mimeType || "image/jpeg"};base64,${im.data}` },
                  })),
                ],
              };
            }
            return { role, content };
          }),
        ];
        const headers = { "content-type": "application/json" };
        if (cfg.key) headers.authorization = `Bearer ${cfg.key}`;
        if (/openrouter\.ai/i.test(cfg.base)) {
          headers["HTTP-Referer"] = "https://github.com/incolb/YTassistant";
          headers["X-Title"] = "YT Assistant";
        }
        const isReasoningModel = /(deepseek|qwen3|qwen4|qwen-?3|gpt-oss|\br1\b|thinking|reasoner)/i.test(String(cfg.model || ""));
        const effMaxTokens = isReasoningModel
          ? Math.max(Number(maxOut) || 2048, Number(maxOut) <= 256 ? 1024 : 4096)
          : Number(maxOut) || 2048;

        handle = await http.request(
          cfg.base.replace(/\/+$/, "") + "/chat/completions",
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              model: cfg.model,
              max_tokens: effMaxTokens,
              stream,
              messages: payloadMsgs,
            }),
          },
          { timeoutMs: 75000, signal: ctx.signal, circuitBreaker: false }
        );

        const { res, resetTimer } = handle;
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          const msg = (data && data.error && data.error.message) || `Zaxira provayder xatosi (${res.status})`;
          const tooLarge = res.status === 413 || /context|token.*exceed|too large|length|payload/i.test(msg);
          const quota = res.status === 429;
          const retryHdr = res.headers && res.headers.get ? parseInt(res.headers.get("retry-after"), 10) || 0 : 0;
          const daily = /per\s*day|daily|tpd|rpd/i.test(msg);
          return {
            error: msg,
            model: cfg.model,
            provider: "openai-compat",
            providerLabel: cfg.label || hostLabel(cfg.base),
            quota,
            quotaKind: quota ? (tooLarge ? "tpm" : daily ? "day" : "minute") : undefined,
            retryAfter: retryHdr,
            tpm: tooLarge || (quota && /tpm|tokens?\s*per\s*min/i.test(msg)),
            busy: res.status === 502 || res.status === 503 || res.status === 504,
          };
        }

        const ct = (res.headers && res.headers.get && res.headers.get("content-type")) || "";
        if (!stream || !ct.includes("event-stream") || !res.body) {
          const data = await res.json().catch(() => ({}));
          const msgObj = data.choices && data.choices[0] && data.choices[0].message;
          const rawContent = (msgObj && msgObj.content) || "";
          const text = stripThinkTags(rawContent, true);
          if (!text) return { error: "Zaxira provayder bo'sh javob qaytardi.", model: cfg.model, provider: "openai-compat" };
          if (stream) ctx.onDelta(text);
          const u = data.usage || null;
          const usage = u
            ? {
                inTok: u.prompt_tokens || 0,
                outTok: u.completion_tokens || 0,
                totalTok: u.total_tokens || (u.prompt_tokens || 0) + (u.completion_tokens || 0),
              }
            : null;
          return { text, sources: [], model: cfg.model, provider: "openai-compat", providerLabel: cfg.label || hostLabel(cfg.base), usage };
        }

        let usage = null;
        const stripper = createThinkStripper((piece) => ctx.onDelta(piece));
        await http.readSse(res, {
          mode: "line",
          idleMs: CONSTANTS.IDLE_MS,
          resetTimer,
          onEvent(lines) {
            const raw = (lines[0] || "").trim();
            if (!raw || raw === "[DONE]") return;
            let data;
            try {
              data = JSON.parse(raw);
            } catch (_) {
              return;
            }
            if (data.usage) {
              const u = data.usage;
              usage = {
                inTok: u.prompt_tokens || 0,
                outTok: u.completion_tokens || 0,
                totalTok: u.total_tokens || (u.prompt_tokens || 0) + (u.completion_tokens || 0),
              };
            }
            const delta = data.choices && data.choices[0] && data.choices[0].delta;
            // Ignore separate reasoning_content / reasoning deltas; stream clean content through <think> stripper
            const piece = (delta && delta.content) || "";
            if (piece) stripper.push(piece);
          },
        });

        const text = stripper.flush();
        if (!text) {
          return { error: "Zaxira provayder bo'sh javob qaytardi.", model: cfg.model, provider: "openai-compat" };
        }
        return { text, sources: [], model: cfg.model, provider: "openai-compat", providerLabel: cfg.label || hostLabel(cfg.base), usage };
      } catch (e) {
        if (e && e.name === "AbortError" && (e.externalAbort || (ctx.signal && ctx.signal.aborted))) {
          return { error: "Bekor qilindi", cancelled: true };
        }
        return {
          error:
            e && e.name === "AbortError"
              ? "Zaxira provayder javob bermadi."
              : "Zaxira provayderga ulanib bo'lmadi: " + (e && e.message ? e.message : String(e)),
          model: cfg.model,
          provider: "openai-compat",
        };
      } finally {
        if (handle) handle.cleanup();
      }
    },
  };

  // ---- Concurrency Queue with Signal-Aware Cancellation ----
  function createConcurrencyLimiter(maxConcurrent = CONSTANTS.MAX_CONCURRENT_AI) {
    let active = 0;
    let peak = 0;
    const queue = [];

    function acquire(signal) {
      if (signal && signal.aborted) {
        const e = new Error("Aborted");
        e.name = "AbortError";
        return Promise.reject(e);
      }
      if (active < maxConcurrent) {
        active++;
        if (active > peak) peak = active;
        return Promise.resolve();
      }
      return new Promise((resolve, reject) => {
        const item = { resolve, reject, onAbort: null };
        item.onAbort = () => {
          const idx = queue.indexOf(item);
          if (idx >= 0) queue.splice(idx, 1);
          const e = new Error("Aborted");
          e.name = "AbortError";
          reject(e);
        };
        if (signal) signal.addEventListener("abort", item.onAbort, { once: true });
        queue.push(item);
      });
    }

    function release() {
      active = Math.max(0, active - 1);
      while (active < maxConcurrent && queue.length) {
        const next = queue.shift();
        active++;
        if (active > peak) peak = active;
        next.resolve();
      }
    }

    async function run(fn, signal) {
      await acquire(signal);
      try {
        return await fn();
      } finally {
        release();
      }
    }

    return {
      run,
      stats: () => ({ active, queued: queue.length, peak, maxConcurrent }),
    };
  }

  // ---- Multi-Provider AI Gateway Service ----
  function createAiGateway() {
    const registry = new Map();
    let limiter = createConcurrencyLimiter(CONSTANTS.MAX_CONCURRENT_AI);
    let searchBlockedUntil = 0; // remembers Free-Tier google_search block for 30m to avoid wasting 429s
    let lastDiscoveryAt = 0;

    function registerProvider(id, impl) {
      if (!id || !impl || typeof impl.invoke !== "function") {
        throw new KernelError(ERR.VALIDATION, "Invalid AI provider registration");
      }
      registry.set(id, impl);
      return impl;
    }

    function listProviders() {
      return [...registry.values()].map((p) => ({
        id: p.id,
        label: p.label || p.id,
        supportsStreaming: !!p.supportsStreaming,
        supportsVision: !!p.supportsVision,
        supportsVideoUri: !!p.supportsVideoUri,
        supportsSearch: !!p.supportsSearch,
      }));
    }

    registerProvider("gemini", geminiProvider);
    registerProvider("openai-compat", openaiCompatProvider);

    function buildAltPool(c) {
      const pool = [];
      const seen = new Set();
      const push = (entry, fallbackId) => {
        if (!entry || entry.enabled === false) return;
        const base = String(entry.base || "").trim().replace(/\/+$/, "");
        const key = String(entry.key || "").trim();
        const model = String(entry.model || "").trim();
        if (!base || !model || (!key && !isLocalUrl(base))) return;
        const sig = `${base.toLowerCase()}|${model.toLowerCase()}`;
        if (seen.has(sig)) return;
        seen.add(sig);
        const id = String(entry.id || fallbackId || `p${pool.length}`);
        const label = String(entry.label || "").trim() || hostLabel(base);
        pool.push({ id, label, base, key, model });
      };
      // Legacy single altBase/altKey/altModel always supported as Slot 0
      push({ id: "0", base: c.altBase, key: c.altKey, model: c.altModel }, "0");
      if (Array.isArray(c.altProviders)) {
        c.altProviders.forEach((p, idx) => push(p, String(idx + 1)));
      }
      return pool.slice(0, 6);
    }

    async function getConnState(cfg) {
      const c =
        cfg && "apiKey" in cfg
          ? cfg
          : await storage.get(["apiKey", "altBase", "altKey", "altModel", "altProviders", "primaryEngine"], "local");
      const conn = c.apiKey ? { kind: "key", apiKey: c.apiKey, base: CONSTANTS.GOOGLE_API_BASE } : null;
      const altPool = buildAltPool(c);
      const alt = altPool[0] || null;
      const primaryEngine = c.primaryEngine === "alt" ? "alt" : "gemini";
      return { conn, alt, altPool, primaryEngine };
    }

    async function recordUsage(usage, text, messages, system, providerId = "gemini") {
      const approxIn = Math.ceil((String(system || "").length + JSON.stringify(messages || []).length) / 4);
      const approxOut = Math.ceil(String(text || "").length / 4);
      const u =
        usage && (usage.inTok || usage.outTok)
          ? usage
          : { inTok: approxIn, outTok: approxOut, totalTok: approxIn + approxOut, approx: true };
      try {
        const day = todayKey();
        const st = await storage.transaction(
          "usageStats",
          (cur) => {
            const base =
              cur && cur.day === day
                ? { ...cur, byProvider: { ...(cur.byProvider || {}) } }
                : { day, reqs: 0, inTok: 0, outTok: 0, byProvider: {} };
            base.reqs += 1;
            base.inTok += u.inTok || 0;
            base.outTok += u.outTok || 0;
            const prevP = base.byProvider[providerId] || { reqs: 0, inTok: 0, outTok: 0 };
            base.byProvider[providerId] = {
              reqs: prevP.reqs + 1,
              inTok: prevP.inTok + (u.inTok || 0),
              outTok: prevP.outTok + (u.outTok || 0),
            };
            return base;
          },
          { defaultValue: null }
        );
        kernel.bus.emit("ai.usage", { provider: providerId, usage: u, usageStats: st });
        return { usage: u, usageStats: st };
      } catch (_) {
        return { usage: u, usageStats: null };
      }
    }

    async function setModelBlock(model, untilMs) {
      await storage.transaction(
        "blocked",
        (cur) => {
          const next = { ...(cur || {}) };
          if (untilMs == null) delete next[model];
          else next[model] = untilMs;
          return next;
        },
        { defaultValue: {} }
      );
    }

    async function resetCooldowns() {
      searchBlockedUntil = 0;
      await storage.set({ blocked: {} }, "local");
      kernel.logger.info("ai", "Model cooldowns reset");
      return { ok: true, cleared: true };
    }

    function notifyTabQuotaWait(tabId, waitSec) {
      if (tabId == null) return;
      const tabsSvc = kernel.getService("tabs");
      if (tabsSvc) {
        tabsSvc.sendToTab(tabId, { type: "status", n: waitSec }).catch(() => {});
      }
    }

    async function listModels() {
      const { conn } = await getConnState();
      if (!conn) return { error: "NO_KEY" };
      const handle = await http.request(
        `${CONSTANTS.GOOGLE_API_BASE}/v1beta/models?pageSize=200`,
        { headers: { "x-goog-api-key": conn.apiKey } },
        { timeoutMs: 25000, circuitBreaker: false }
      );
      try {
        const data = await handle.res.json().catch(() => ({}));
        if (!handle.res.ok) return { error: (data && data.error && data.error.message) || `API xatosi (${handle.res.status})` };
        const models = (data.models || [])
          .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
          .map((m) => m.name.replace(/^models\//, ""))
          .filter((n) => !/(embedding|imagen|veo|aqa|tts|audio|robotics|image|computer-use|deep-research|live|transcribe|decision)/i.test(n))
          .sort((a, b) => rankGeminiModel(a) - rankGeminiModel(b) || b.localeCompare(a));
        storage.set({ cachedModels: models.slice(0, 16) }, "local").catch(() => {});
        lastDiscoveryAt = Date.now();
        return { models };
      } finally {
        handle.cleanup();
      }
    }

    async function listAltModels({ base, key } = {}) {
      const cleanBase = String(base || "").trim().replace(/\/+$/, "");
      const cleanKey = String(key || "").trim();
      if (!cleanBase) return { error: "Base URL kiritilmagan." };
      let u;
      try {
        u = new URL(cleanBase);
      } catch (_) {
        return { error: "Noto'g'ri Base URL formati." };
      }
      if (u.protocol !== "https:" && !isLocalUrl(cleanBase)) {
        return { error: "Faqat HTTPS yoki lokal Ollama/LM Studio manzili ruxsat etiladi." };
      }
      const headers = { Accept: "application/json" };
      if (cleanKey) headers.authorization = `Bearer ${cleanKey}`;
      const filterAndSort = (ids) =>
        ids
          .filter(Boolean)
          .filter((n) => !/(embed|whisper|tts|rerank|moderation|guard|flux|sdxl|stable-diffusion|bge-|nv-embed|audio|speech|vision-parse|ocr)/i.test(n))
          .filter((v, i, a) => a.indexOf(v) === i)
          .sort((a, b) => rankAltModel(a) - rankAltModel(b) || a.localeCompare(b))
          .slice(0, 80);

      let handle = null;
      try {
        handle = await http.request(`${cleanBase}/models`, { headers }, { timeoutMs: 20000, circuitBreaker: false });
        if (handle.res.ok) {
          const data = await handle.res.json().catch(() => ({}));
          const arr = Array.isArray(data && data.data) ? data.data : Array.isArray(data) ? data : [];
          const models = filterAndSort(arr.map((m) => String((m && (m.id || m.name)) || "")));
          if (models.length) return { models };
        } else if (!isLocalUrl(cleanBase)) {
          const data = await handle.res.json().catch(() => ({}));
          return { error: (data && data.error && data.error.message) || `API xatosi (${handle.res.status})` };
        }
      } catch (e) {
        if (!isLocalUrl(cleanBase)) return { error: friendlyError(e) };
      } finally {
        if (handle) handle.cleanup();
      }

      // Local Ollama fallback: /api/tags
      if (isLocalUrl(cleanBase)) {
        let h2 = null;
        try {
          h2 = await http.request(`${u.origin}/api/tags`, { headers: { Accept: "application/json" } }, { timeoutMs: 10000, circuitBreaker: false });
          if (h2.res.ok) {
            const d2 = await h2.res.json().catch(() => ({}));
            const models = filterAndSort((d2.models || []).map((m) => String((m && (m.name || m.model)) || "")));
            return { models };
          }
        } catch (e) {
          return { error: "Lokal Ollama serveriga ulanib bo'lmadi: " + friendlyError(e) };
        } finally {
          if (h2) h2.cleanup();
        }
      }
      return { models: [] };
    }

    async function getSpilloverModels(existingSet, blockMap, now) {
      let pool = await storage.getOne("cachedModels", [], "local");
      if ((!Array.isArray(pool) || !pool.length) && Date.now() - lastDiscoveryAt > 30 * 60 * 1000) {
        try {
          const r = await listModels();
          if (r && Array.isArray(r.models)) pool = r.models;
        } catch (_) {}
      }
      if (!Array.isArray(pool)) return [];
      return pool
        .filter((m) => m && !existingSet.has(m) && !(blockMap[m] > now))
        .slice(0, 6);
    }

    async function askOnce(req, ctx = {}) {
      const {
        system = "",
        messages = [],
        search,
        maxOut,
        eco,
        think,
        fb,
        frame,
        frames,
        videoUri,
        requireVideoUri,
        preferModel,
        excludeModels,
        provider: explicitProvider,
      } = req || {};

      if (explicitProvider && explicitProvider !== "gemini" && explicitProvider !== "openai-compat") {
        const customProv = registry.get(explicitProvider);
        if (!customProv) return { error: `Noma'lum provayder: ${explicitProvider}` };
        const res = await customProv.invoke(req, ctx);
        if (res && res.text) {
          const rec = await recordUsage(res.usage, res.text, messages, system, explicitProvider);
          res.usage = rec.usage;
          res.usageStats = rec.usageStats;
        }
        return res;
      }

      const cfgAll = await storage.get(
        ["apiKey", "model", "fallbacks", "blocked", "altBase", "altKey", "altModel", "altProviders", "primaryEngine", "quickModel", "cachedModels"],
        "local"
      );
      const { model, fallbacks, blocked, quickModel } = cfgAll;
      const { conn, alt, altPool, primaryEngine } = await getConnState(cfgAll);
      if (!conn && !altPool.length) return { error: "NO_KEY" };

      const imgInput = Array.isArray(frames) && frames.length ? frames : frame ? [frame] : null;
      const ytUri = isValidYtUrl(videoUri) ? videoUri : "";
      const chosen = String(preferModel != null ? preferModel : quickModel || "").trim();
      const chosenAltId = chosen === "alt" ? "0" : chosen.startsWith("alt:") ? chosen.slice(4) : null;
      const preferAlt =
        !requireVideoUri &&
        altPool.length > 0 &&
        (chosenAltId !== null || explicitProvider === "openai-compat" || (!chosen && primaryEngine === "alt") || !conn);

      const main = model && !model.startsWith("claude") ? model : CONSTANTS.DEFAULT_MODEL;
      const rawFb = fallbacks == null ? CONSTANTS.DEFAULT_FALLBACKS : fallbacks;
      const extra = rawFb
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      // Merge built-in free-tier safety net models after configured fallbacks so separate quota buckets are always available
      const safetyPool = CONSTANTS.DEFAULT_FALLBACKS.split(",").map((s) => s.trim()).filter(Boolean);
      let chain = eco ? [...extra, main, ...safetyPool] : [main, ...extra, ...safetyPool];
      if (chosen && chosenAltId === null) chain = [chosen, ...chain];
      chain = chain.filter((m, i, a) => a.indexOf(m) === i);
      const excl = Array.isArray(excludeModels) ? new Set(excludeModels.filter(Boolean)) : null;
      if (excl && excl.size) {
        const preferred = chain.filter((m) => !excl.has(m));
        if (preferred.length) chain = preferred;
      }
      if (!conn) chain = [];

      const now = Date.now();
      const block = { ...(blocked || {}) };
      let models = chain.filter((m) => !(block[m] > now));
      const triedSet = new Set(chain);

      // If all configured models are on cooldown, check discovered account models BEFORE giving up!
      if (conn && !models.length) {
        const extraDisc = await getSpilloverModels(triedSet, block, now);
        extraDisc.forEach((m) => triedSet.add(m));
        if (extraDisc.length) {
          models = extraDisc;
        } else {
          const soonest = Math.min(...chain.map((m) => (block[m] || 0) - now));
          if (soonest <= CONSTANTS.MAX_AUTO_WAIT * 1000 && soonest > 0) {
            if (!altPool.length || requireVideoUri) {
              return {
                error: "Limit",
                quota: true,
                quotaKind: "minute",
                retryAfter: Math.max(1, Math.ceil(soonest / 1000)),
              };
            }
            models = [];
          } else {
            // Probe soonest-blocked model once instead of permanently deadlocking
            models = [chain.slice().sort((a, b) => (block[a] || 0) - (block[b] || 0))[0]];
          }
        }
      }

      let last = { error: "Noma'lum xato" };
      let emitted = false;
      const triedModels = [];
      const deadline = Date.now() + (ytUri ? 115000 : CONSTANTS.TOTAL_ASK_DEADLINE_MS || 85000);
      const emitStatus = (st) => {
        if (typeof ctx.onStatus === "function") {
          try { ctx.onStatus(st); } catch (_) {}
        }
      };
      const cx = {
        signal: ctx.signal,
        onStatus: emitStatus,
        onDelta: ctx.onDelta
          ? (d) => {
              emitted = true;
              ctx.onDelta(d);
            }
          : null,
      };
      const reset = () => {
        if (emitted && ctx.onReset) ctx.onReset();
        emitted = false;
      };

      const runAltPool = async () => {
        if (!altPool.length) return { error: "Zaxira provayder sozlanmagan." };
        const prov = registry.get("openai-compat");
        let ordered = altPool.slice();
        if (chosenAltId !== null) {
          const idx = ordered.findIndex((p) => p.id === chosenAltId);
          if (idx > 0) ordered = [ordered[idx], ...ordered.slice(0, idx), ...ordered.slice(idx + 1)];
        }
        if (excl && excl.size) {
          const filtered = ordered.filter((p) => !excl.has(p.model) && !excl.has("alt:" + p.id));
          if (filtered.length) ordered = filtered;
        }
        const tNow = Date.now();
        let activeList = ordered.filter((p) => !(block["alt:" + p.id] > tNow));
        if (!activeList.length) {
          // Probe soonest-unblocking provider once instead of deadlocking
          activeList = ordered.slice().sort((a, b) => (block["alt:" + a.id] || 0) - (block["alt:" + b.id] || 0)).slice(0, 1);
        }

        let altLast = { error: "Zaxira provayder javob bermadi." };
        for (const cfgItem of activeList) {
          triedModels.push(`${cfgItem.label}:${cfgItem.model}`);
          reset();
          let a = await prov.invoke({ cfg: cfgItem, system, messages, maxOut, frames: imgInput }, cx);
          if (!a.text && !a.cancelled && imgInput && /image|vision|multimodal|content|unsupported/i.test(a.error || "")) {
            reset();
            a = await prov.invoke({ cfg: cfgItem, system, messages, maxOut, frames: null }, cx);
          }
          if (!a.text && !a.cancelled && a.tpm) {
            const comp = compactPayloadForTpm(system, messages, 1);
            reset();
            a = await prov.invoke({ cfg: cfgItem, system: comp.system, messages: comp.messages, maxOut, frames: null }, cx);
          }
          if (a.text) {
            if (block["alt:" + cfgItem.id]) await setModelBlock("alt:" + cfgItem.id, null);
            const rec = await recordUsage(a.usage, a.text, messages, system, "openai-compat");
            a.usage = rec.usage;
            a.usageStats = rec.usageStats;
            return a;
          }
          if (a.cancelled) return a;
          altLast = a;
          // Put ONLY the rate-limited/busy provider slot on short cooldown and fail over to the next free provider
          if (a.quota || a.busy) {
            const ms =
              a.quotaKind === "day"
                ? 20 * 60 * 1000
                : Math.min(62, (a.retryAfter || 45) + 1) * 1000;
            block["alt:" + cfgItem.id] = Date.now() + ms;
            await setModelBlock("alt:" + cfgItem.id, block["alt:" + cfgItem.id]);
          }
        }
        return altLast;
      };

      let altPoolTried = false;
      if (preferAlt) {
        altPoolTried = true;
        const a = await runAltPool();
        if (a.text || a.cancelled) return a;
        last = a;
      }

      const gemProv = registry.get("gemini");
      let spilloverLoaded = false;
      let fallbackFastThink = think;

      for (let idx = 0; idx < models.length; idx++) {
        if (idx > 0 && Date.now() >= deadline - 6000) break;
        const m = models[idx];
        triedModels.push(m);
        const remMs = Math.max(10000, deadline - Date.now());
        const baseFb = idx === 0
          ? Math.min(fb || CONSTANTS.FIRST_BYTE_MS, ytUri ? 52000 : 32000)
          : ytUri
          ? 35000
          : 22000;
        cx.firstByteMs = Math.min(baseFb, remMs);
        cx.maxThinkMs = Math.min(Number(ctx.maxThinkMs) || (ytUri ? 45000 : CONSTANTS.MAX_THINK_SILENCE_MS || 32000), remMs);
        emitStatus({ stage: idx > 0 ? "fallback" : "model", model: m });

        let curSystem = system;
        let curMessages = messages;
        let curMaxOut = maxOut;
        let curThink = fallbackFastThink;
        let curFrames = imgInput;
        let curVideoUri = ytUri;
        let useSearch = !!search && !(Date.now() < searchBlockedUntil);
        let tpmShrinks = 0;

        for (let attempt = 0; attempt < 2; attempt++) {
          const call = () => {
            reset();
            return gemProv.invoke(
              {
                model: m,
                conn,
                system: curSystem,
                messages: curMessages,
                search: useSearch,
                maxOut: curMaxOut,
                think: curThink,
                frames: curFrames,
                videoUri: curVideoUri,
              },
              cx
            );
          };

          last = await call();
          if (last.cancelled) return last;

          // 0. Think-silence stall -> immediately downgrade thinking to "low" and retry once if time remains
          if (!last.text && last.thinkTimeout) {
            fallbackFastThink = "low";
            if (curThink !== "low" && Date.now() < deadline - 14000) {
              curThink = "low";
              emitStatus({ stage: "fast-retry", model: m });
              last = await call();
              if (last.cancelled) return last;
            }
          }
          if (!last.text && last.timeout && (curThink === "medium" || curThink === "high")) {
            fallbackFastThink = "low";
          }

          // 1. Free-Tier Google Search 429 / 400 auto-strip: NEVER let search grounding block the whole model!
          if (
            !last.text &&
            useSearch &&
            !last.busy &&
            !last.timeout &&
            (last.searchQuota ||
              (last.quota && last.quotaKind === "zero") ||
              /search|ground|tool|tier|billing/i.test(last.error || ""))
          ) {
            useSearch = false;
            if (last.searchQuota || (last.quota && last.quotaKind === "zero")) {
              searchBlockedUntil = Date.now() + 30 * 60 * 1000;
            }
            kernel.logger.info("ai", `Stripping google_search on ${m} and retrying`, { reason: last.error });
            last = await call();
            if (last.cancelled) return last;
          }

          // 2. Thinking unsupported OR MAX_TOKENS consumed by thinking -> downgrade thinking & retry
          if (
            !last.text &&
            curThink !== null &&
            !last.busy &&
            !last.timeout &&
            !last.quota &&
            (last.emptyMaxTokens || /think/i.test(last.error || ""))
          ) {
            // Gemini 4 rejects "minimal"; downgrade to "low" + larger output budget instead
            curThink = last.emptyMaxTokens ? (isGemini4Model(m) ? "low" : "minimal") : null;
            if (last.emptyMaxTokens) curMaxOut = Math.max(curMaxOut || 4096, isGemini4Model(m) ? 8192 : 4096);
            last = await call();
            if (last.cancelled) return last;
          }

          // 3. TPM / Context-too-large recovery: shrink prompt + drop heavy media + retry immediately!
          if (!last.text && (last.tpm || last.tooLarge) && tpmShrinks < 2 && !requireVideoUri) {
            tpmShrinks++;
            const comp = compactPayloadForTpm(curSystem, curMessages, tpmShrinks);
            curSystem = comp.system;
            curMessages = comp.messages;
            curVideoUri = "";
            if (tpmShrinks >= 2) curFrames = null;
            curThink = isGemini4Model(m) ? "low" : "minimal";
            kernel.logger.info("ai", `TPM/size auto-compact level ${tpmShrinks} on ${m}`, {
              sysLen: curSystem.length,
              turns: curMessages.length,
            });
            last = await call();
            if (last.cancelled) return last;
          }

          // 4. YouTube video URI rejected -> fallback to text/frames unless strictly required
          if (
            !last.text &&
            curVideoUri &&
            !last.busy &&
            !last.timeout &&
            !last.quota &&
            /file_?data|file_?uri|video|youtube|private|unsupported|invalid argument|not found|access/i.test(
              last.error || ""
            )
          ) {
            if (requireVideoUri) {
              last.error = "VIDEO_URI_UNSUPPORTED";
              break;
            }
            curVideoUri = "";
            last = await call();
            if (last.cancelled) return last;
          }

          // 5. Image frames unsupported -> fallback to text-only
          if (
            !last.text &&
            curFrames &&
            !last.busy &&
            !last.timeout &&
            !last.quota &&
            /image|inline|multimodal|media|mime/i.test(last.error || "")
          ) {
            curFrames = null;
            last = await call();
            if (last.cancelled) return last;
          }

          last.model = m;
          if (last.text) {
            if (curVideoUri) last.nativeVideo = true;
            if (tpmShrinks > 0) last.compacted = true;
            if (block[m]) await setModelBlock(m, null);
            const rec = await recordUsage(last.usage, last.text, curMessages, curSystem, "gemini");
            last.usage = rec.usage;
            last.usageStats = rec.usageStats;
            return last;
          }
          if (!last.busy) break;
          try {
            await abortableSleep(2200, ctx.signal);
          } catch (_) {
            return { error: "Bekor qilindi", cancelled: true };
          }
        }

        // Smart cooldown (short & safe: never lock out a model for 12 hours on TPM or temporary glitches)
        if (last.quota && !last.tpm) {
          const ms =
            last.quotaKind === "day"
              ? 20 * 60 * 1000
              : last.quotaKind === "zero"
              ? 60 * 60 * 1000
              : Math.min(62, (last.retryAfter || 45) + 1) * 1000;
          block[m] = Date.now() + ms;
          await setModelBlock(m, block[m]);
        }

        const canSpill =
          last.busy ||
          last.timeout ||
          last.quota ||
          last.tpm ||
          last.tooLarge ||
          /not found|no longer available|not supported|VIDEO_URI_UNSUPPORTED/i.test(last.error || "");

        // Before spilling to weak Gemma models, try configured Free External Pool (NVIDIA/Groq/OpenRouter/Ollama) first!
        if (canSpill && idx === models.length - 1 && altPool.length && !altPoolTried && !requireVideoUri) {
          altPoolTried = true;
          const a = await runAltPool();
          if (a.text || a.cancelled) return a;
        }

        // Dynamically append discovered account models if we reached the end of static pool!
        if (canSpill && idx === models.length - 1 && !spilloverLoaded) {
          spilloverLoaded = true;
          const extraDisc = await getSpilloverModels(triedSet, block, Date.now());
          if (extraDisc.length) {
            extraDisc.forEach((em) => {
              triedSet.add(em);
              models.push(em);
            });
            kernel.logger.info("ai", `Spilling over to ${extraDisc.length} discovered account model(s)`, { models: extraDisc });
          }
        }

        if (!canSpill) {
          reset();
          return last;
        }
      }

      if (altPool.length && !altPoolTried && !requireVideoUri) {
        const a = await runAltPool();
        if (a.text || a.cancelled) return a;
        if (!models.length) return a;
      }
      if (triedModels.length) last.triedModels = triedModels;
      return last;
    }

    async function ask(msg, tabId, ctx = {}) {
      scheduler.keepAlive(true);
      try {
        return await limiter.run(async () => {
          let r = await askOnce(msg, ctx);
          if (
            !r.text &&
            !r.cancelled &&
            r.quota &&
            (r.quotaKind === "minute" || r.quotaKind === "tpm") &&
            (r.retryAfter || 45) <= CONSTANTS.MAX_AUTO_WAIT
          ) {
            const wait = Math.min(CONSTANTS.MAX_AUTO_WAIT, (r.retryAfter || 30) + 1);
            notifyTabQuotaWait(tabId, wait);
            try {
              await abortableSleep(wait * 1000, ctx.signal);
            } catch (_) {
              return { error: "Bekor qilindi", cancelled: true };
            }
            if (ctx.signal && ctx.signal.aborted) return { error: "Bekor qilindi", cancelled: true };
            // On auto-retry after TPM/minute wait, also shrink prompt lightly so retry succeeds cleanly
            const retryMsg =
              r.tpm && msg && msg.system
                ? { ...msg, ...compactPayloadForTpm(msg.system, msg.messages, 1), frames: null, videoUri: "" }
                : msg;
            r = await askOnce(retryMsg, ctx);
          }
          return r;
        }, ctx.signal);
      } catch (e) {
        if (e && e.name === "AbortError" && ctx.signal && ctx.signal.aborted) {
          return { error: "Bekor qilindi", cancelled: true };
        }
        throw e;
      } finally {
        scheduler.keepAlive(false);
      }
    }

    async function getQuickModelInfo() {
      const s = await storage.get(
        ["apiKey", "model", "fallbacks", "altBase", "altKey", "altModel", "altProviders", "primaryEngine", "quickModel", "cachedModels", "usageStats", "blocked"],
        "local"
      );
      const main = s.model && !s.model.startsWith("claude") ? s.model : CONSTANTS.DEFAULT_MODEL;
      const fbs = (s.fallbacks == null ? CONSTANTS.DEFAULT_FALLBACKS : s.fallbacks)
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      const discovered = Array.isArray(s.cachedModels) ? s.cachedModels : [];
      const altPool = buildAltPool(s);
      const primaryEngine = s.primaryEngine === "alt" ? "alt" : "gemini";
      const options = [];
      const seen = new Set();
      const pushOpt = (value, label) => {
        if (!seen.has(value)) {
          seen.add(value);
          options.push({ value, label });
        }
      };
      const hasGem = !!String(s.apiKey || "").trim();
      if (hasGem || altPool.length) {
        const autoLbl =
          primaryEngine === "alt" && altPool.length
            ? `Avto (${altPool[0].label}: ${altPool[0].model})`
            : hasGem
            ? `Avto (${main})`
            : `Avto (${altPool[0].label}: ${altPool[0].model})`;
        pushOpt("", autoLbl);
      }
      altPool.forEach((p, idx) => {
        const val = idx === 0 && p.id === "0" ? "alt" : `alt:${p.id}`;
        pushOpt(val, `${p.label}: ${p.model}`);
      });
      if (hasGem) {
        [main, ...fbs, ...discovered.slice(0, 10)].forEach((m) => pushOpt(m, m));
      }
      const day = todayKey();
      const st = s.usageStats && s.usageStats.day === day ? s.usageStats : { day, reqs: 0, inTok: 0, outTok: 0 };
      const now = Date.now();
      const blockedModels = Object.keys(s.blocked || {}).filter((k) => s.blocked[k] > now);
      return { quickModel: s.quickModel || "", mainModel: main, primaryEngine, altCount: altPool.length, options, usageStats: st, blockedModels };
    }

    async function validateKey(raw) {
      const key = String(raw || "").trim().replace(/^["']+|["']+$/g, "");
      if (key.length < 20 || /\s/.test(key)) return { ok: false, kind: "invalid" };
      let handle = null;
      try {
        handle = await http.request(
          `${CONSTANTS.GOOGLE_API_BASE}/v1beta/models?pageSize=5`,
          { headers: { "x-goog-api-key": key } },
          { timeoutMs: 15000, circuitBreaker: false }
        );
        const data = await handle.res.json().catch(() => ({}));
        const msg = String((data && data.error && data.error.message) || "");
        if (handle.res.ok || handle.res.status === 429) {
          await storage.set({ apiKey: key, blocked: {} }, "local");
          // Warm up discovered models list in background so spillover pool is ready immediately
          listModels().catch(() => {});
          return { ok: true, quota: handle.res.status === 429 };
        }
        if (
          handle.res.status === 400 ||
          /api key not valid|API_KEY_INVALID/i.test(msg + JSON.stringify((data && data.error && data.error.details) || ""))
        ) {
          return { ok: false, kind: "invalid" };
        }
        if (handle.res.status === 403 && /location|region|not supported|unavailable/i.test(msg)) {
          return { ok: false, kind: "region" };
        }
        if (handle.res.status === 401 || handle.res.status === 403) {
          return { ok: false, kind: "invalid", error: msg };
        }
        return { ok: false, kind: "other", error: msg || `API xatosi (${handle.res.status})` };
      } catch (_) {
        return { ok: false, kind: "network" };
      } finally {
        if (handle) handle.cleanup();
      }
    }

    function setConcurrencyLimit(n) {
      limiter = createConcurrencyLimiter(Math.max(1, Math.min(16, Number(n) || CONSTANTS.MAX_CONCURRENT_AI)));
    }

    return {
      registerProvider,
      listProviders,
      getConnState,
      ask,
      listModels,
      listAltModels,
      getQuickModelInfo,
      validateKey,
      resetCooldowns,
      setConcurrencyLimit,
      buildThinkingConfig,
      stripThinkTags,
      createThinkStripper,
      parseQuota,
      compactPayloadForTpm,
      async health() {
        const s = await getConnState();
        const st = limiter.stats();
        const blocked = await storage.getOne("blocked", {}, "local");
        const now = Date.now();
        const activeCooldowns = Object.keys(blocked || {}).filter((k) => blocked[k] > now);
        return {
          ok: true,
          configured: { gemini: !!s.conn, alt: !!s.alt, altCount: s.altPool.length, primaryEngine: s.primaryEngine },
          providers: [...registry.keys()],
          concurrency: st,
          activeCooldowns,
          searchBlocked: Date.now() < searchBlockedUntil,
        };
      },
    };
  }

  const ai = createAiGateway();
  kernel.registerService("ai", ai);
  BG.ai = ai;
  BG.createAiGateway = createAiGateway;
})();


// YT Assistant Backend Kernel — 07-router.js
// Versioned v2 RPC Router + Legacy v1 Compatibility Bridge + Streaming Port Multiplexer (`ask-stream` & `supervisor-stream`).
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, ERR, KernelError, ok, fail, friendlyError, kernel, policy, ai } = BG;

  function createRouter() {
    const v2Routes = new Map(); // op -> { handler, capability, rateLimit, description }
    const v1Routes = new Map(); // legacy type -> { handler, capability, rateLimit }
    const supervisorPorts = new Set();
    let totalRequests = 0;
    let totalErrors = 0;

    function registerOp(op, spec) {
      if (!op || !spec || typeof spec.handler !== "function") {
        throw new KernelError(ERR.VALIDATION, `Invalid v2 route registration: ${op}`);
      }
      v2Routes.set(op, {
        op,
        handler: spec.handler,
        capability: spec.capability || "core:read",
        rateLimit: spec.rateLimit || null,
        description: spec.description || "",
      });
    }

    function registerLegacy(type, spec) {
      if (!type || !spec || typeof spec.handler !== "function") {
        throw new KernelError(ERR.VALIDATION, `Invalid legacy route registration: ${type}`);
      }
      v1Routes.set(type, {
        type,
        handler: spec.handler,
        capability: spec.capability || "core:read",
        rateLimit: spec.rateLimit || null,
      });
    }

    function listRoutes() {
      return {
        v2: [...v2Routes.values()].map((r) => ({
          op: r.op,
          capability: r.capability,
          description: r.description,
        })),
        v1: [...v1Routes.keys()],
      };
    }

    function checkPayloadBudget(msg) {
      try {
        const size = JSON.stringify(msg).length;
        if (size > CONSTANTS.MAX_PAYLOAD_BYTES) {
          throw new KernelError(ERR.VALIDATION, "So'rov hajmi ruxsat etilgan chegaradan katta.", {
            bytes: size,
            maxBytes: CONSTANTS.MAX_PAYLOAD_BYTES,
          });
        }
      } catch (e) {
        if (e instanceof KernelError) throw e;
      }
    }

    // ---- Dispatch v2 Structured RPC ----
    async function dispatchV2(msg, sender) {
      const t0 = Date.now();
      const reqId = msg.id || null;
      const op = String(msg.op || "").trim();
      totalRequests++;
      try {
        await kernel.boot();
        checkPayloadBudget(msg);
        const route = v2Routes.get(op);
        if (!route) {
          return { v: 2, id: reqId, ...fail(ERR.NOT_FOUND, `Noma'lum operatsiya: ${op}`), meta: { ms: Date.now() - t0 } };
        }
        const payload = msg.payload && typeof msg.payload === "object" ? msg.payload : {};
        const targetUrl = typeof payload.url === "string" ? payload.url : "";
        const senderInfo = await policy.assertAuthorized({
          sender,
          capability: route.capability,
          targetUrl,
        });
        if (route.rateLimit) {
          const bKey = `v2:${op}:${senderInfo.tabId != null ? senderInfo.tabId : senderInfo.trust}`;
          const rl = policy.checkRateLimit(bKey, route.rateLimit);
          if (!rl.allowed) {
            throw new KernelError(ERR.RATE_LIMITED, "So'rovlar juda tez yuborilmoqda. Biroz kuting.", {
              retryAfterMs: rl.retryAfterMs,
            }, true);
          }
        }
        const data = await route.handler(payload, { sender, senderInfo, op, reqId });
        return { v: 2, id: reqId, ...ok(data, { ms: Date.now() - t0 }) };
      } catch (e) {
        totalErrors++;
        const ke =
          e instanceof KernelError
            ? e
            : new KernelError(ERR.INTERNAL, friendlyError(e), { rawName: e && e.name });
        if (ke.code === ERR.INTERNAL) kernel.logger.error("router", `v2 op failed: ${op}`, e);
        else kernel.logger.warn("router", `v2 op rejected: ${op} (${ke.code})`, ke.details || ke.message);
        return { v: 2, id: reqId, ...fail(ke), meta: { ms: Date.now() - t0 } };
      }
    }

    // ---- Dispatch Legacy v1 Messages (100% backward-compatible with content.js & options.js) ----
    async function dispatchLegacy(msg, sender) {
      const type = String(msg && msg.type || "");
      totalRequests++;
      try {
        await kernel.boot();
        checkPayloadBudget(msg);
        const route = v1Routes.get(type);
        if (!route) return undefined;
        const senderInfo = await policy.assertAuthorized({
          sender,
          capability: route.capability,
        });
        if (route.rateLimit) {
          const bKey = `v1:${type}:${senderInfo.tabId != null ? senderInfo.tabId : senderInfo.trust}`;
          const rl = policy.checkRateLimit(bKey, route.rateLimit);
          if (!rl.allowed) {
            return { error: "Juda ko'p so'rov yuborildi. Biroz kuting." };
          }
        }
        return await route.handler(msg, { sender, senderInfo, type });
      } catch (e) {
        totalErrors++;
        kernel.logger.warn("router", `v1 msg failed: ${type}`, e);
        return { error: friendlyError(e) };
      }
    }

    // Unified entry point for chrome.runtime.onMessage
    function handleRuntimeMessage(msg, sender, sendResponse) {
      if (!msg || typeof msg !== "object") return false;
      if (msg.v === 2 && typeof msg.op === "string") {
        dispatchV2(msg, sender)
          .then(sendResponse)
          .catch((e) => sendResponse({ v: 2, id: msg.id || null, ...fail(ERR.INTERNAL, friendlyError(e)) }));
        return true;
      }
      if (typeof msg.type === "string" && v1Routes.has(msg.type)) {
        // Fire-and-forget synchronous open-options preserves browser user-gesture context
        if (msg.type === "open-options") {
          const s = policy.classifySender(sender);
          if (s.trust !== "external") {
            try {
              const r = v1Routes.get("open-options");
              r && r.handler(msg, { sender, senderInfo: s, type: "open-options" });
            } catch (_) {}
          }
          return false;
        }
        dispatchLegacy(msg, sender)
          .then(sendResponse)
          .catch((e) => sendResponse({ error: friendlyError(e) }));
        return true;
      }
      return false;
    }

    // ---- Port Multiplexer: legacy `ask-stream` + browser-wide `supervisor-stream` ----
    function handleAskStreamPort(port) {
      const ac = new AbortController();
      let closed = false;
      const post = (m) => {
        if (!closed) {
          try {
            port.postMessage(m);
          } catch (_) {}
        }
      };
      const hb = setInterval(() => post({ type: "ping" }), CONSTANTS.HEARTBEAT_MS);
      port.onDisconnect.addListener(() => {
        closed = true;
        clearInterval(hb);
        ac.abort();
      });
      port.onMessage.addListener(async (msg) => {
        if (!msg || msg.type !== "ask") return;
        try {
          await kernel.boot();
          const senderInfo = await policy.assertAuthorized({ sender: port.sender, capability: "ai:invoke" });
          const rl = policy.checkRateLimit(`stream:ask:${senderInfo.tabId != null ? senderInfo.tabId : senderInfo.trust}`, {
            capacity: 20,
            refillPerSec: 0.5,
          });
          if (!rl.allowed) {
            clearInterval(hb);
            post({ type: "done", result: { error: "Juda ko'p so'rov yuborildi. Biroz kuting." } });
            return;
          }
          const r = await ai.ask(msg, senderInfo.tabId, {
            signal: ac.signal,
            onDelta: (text) => post({ type: "delta", text }),
            onReset: () => post({ type: "reset" }),
            onStatus: (st) => post({ type: "status", ...(st || {}) }),
          });
          clearInterval(hb);
          post({ type: "done", result: r });
        } catch (e) {
          clearInterval(hb);
          post({ type: "done", result: { error: friendlyError(e) } });
        }
      });
    }

    function handleSupervisorPort(port) {
      const senderInfo = policy.classifySender(port.sender);
      if (senderInfo.trust === "external") {
        try {
          port.disconnect();
        } catch (_) {}
        return;
      }
      let closed = false;
      const subscriptions = new Set(); // event prefixes or exact names
      const activeTasks = new Map(); // id -> AbortController

      const post = (m) => {
        if (!closed) {
          try {
            port.postMessage(m);
          } catch (_) {}
        }
      };

      const onBusEvent = (payload, evtName) => {
        if (!subscriptions.size) return;
        for (const sub of subscriptions) {
          if (sub === "*" || sub === evtName || (sub.endsWith(".*") && evtName.startsWith(sub.slice(0, -1)))) {
            post({ v: 2, kind: "event", event: evtName, payload });
            break;
          }
        }
      };
      const unsubBus = kernel.bus.on("*", onBusEvent);
      const hb = setInterval(() => post({ v: 2, kind: "ping", ts: Date.now() }), CONSTANTS.HEARTBEAT_MS);
      supervisorPorts.add(port);

      port.onDisconnect.addListener(() => {
        closed = true;
        clearInterval(hb);
        unsubBus();
        supervisorPorts.delete(port);
        for (const ac of activeTasks.values()) ac.abort();
        activeTasks.clear();
      });

      port.onMessage.addListener(async (msg) => {
        if (!msg || typeof msg !== "object") return;
        const id = msg.id || null;
        if (msg.kind === "subscribe" && Array.isArray(msg.events)) {
          msg.events.forEach((e) => {
            if (typeof e === "string" && e.length <= 64) subscriptions.add(e);
          });
          post({ v: 2, kind: "ack", id, subscribed: [...subscriptions] });
          return;
        }
        if (msg.kind === "unsubscribe" && Array.isArray(msg.events)) {
          msg.events.forEach((e) => subscriptions.delete(e));
          post({ v: 2, kind: "ack", id, subscribed: [...subscriptions] });
          return;
        }
        if (msg.kind === "cancel" && msg.targetId && activeTasks.has(msg.targetId)) {
          activeTasks.get(msg.targetId).abort();
          activeTasks.delete(msg.targetId);
          post({ v: 2, kind: "ack", id, cancelled: msg.targetId });
          return;
        }
        // Streaming AI over v2 supervisor port
        if (msg.op === "ai.askStream") {
          const taskId = id || BG.uid("task");
          const ac = new AbortController();
          activeTasks.set(taskId, ac);
          try {
            await kernel.boot();
            const sInfo = await policy.assertAuthorized({ sender: port.sender, capability: "ai:invoke" });
            const r = await ai.ask(msg.payload || {}, sInfo.tabId, {
              signal: ac.signal,
              onDelta: (text) => post({ v: 2, kind: "delta", id: taskId, text }),
              onReset: () => post({ v: 2, kind: "reset", id: taskId }),
            });
            post({ v: 2, kind: "done", id: taskId, ...ok(r) });
          } catch (e) {
            post({ v: 2, kind: "done", id: taskId, ...fail(e instanceof KernelError ? e : ERR.INTERNAL, friendlyError(e)) });
          } finally {
            activeTasks.delete(taskId);
          }
          return;
        }
        // Standard v2 RPC over port
        if (typeof msg.op === "string") {
          const resp = await dispatchV2({ v: 2, id, op: msg.op, payload: msg.payload }, port.sender);
          post({ ...resp, kind: "response" });
        }
      });
    }

    function handleRuntimeConnect(port) {
      if (!port) return;
      if (port.name === "ask-stream") handleAskStreamPort(port);
      else if (port.name === "supervisor-stream") handleSupervisorPort(port);
    }

    return {
      registerOp,
      registerLegacy,
      listRoutes,
      dispatchV2,
      dispatchLegacy,
      handleRuntimeMessage,
      handleRuntimeConnect,
      async health() {
        return {
          ok: true,
          v2Ops: v2Routes.size,
          v1LegacyRoutes: v1Routes.size,
          supervisorPorts: supervisorPorts.size,
          totalRequests,
          totalErrors,
        };
      },
    };
  }

  const router = createRouter();
  kernel.registerService("router", router);
  BG.router = router;
  BG.createRouter = createRouter;
})();


// YT Assistant Backend Kernel — 08-module-youtube.js
// Decoupled YouTube Domain Module (Adapter #1): SponsorBlock + LRCLIB with session cache & request deduplication.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { friendlyError, kernel, storage, http } = BG;

  const SB_TTL_MS = 60 * 60 * 1000; // 1 hour
  const LRC_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

  function parseLrcLines(lrcText) {
    const out = [];
    String(lrcText || "")
      .split(/\r?\n/)
      .forEach((line) => {
        const tags = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
        if (!tags.length) return;
        const text = line.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g, "").trim();
        if (!text) return;
        tags.forEach((m) => {
          const mins = parseInt(m[1], 10) || 0;
          const secs = parseInt(m[2], 10) || 0;
          const frac = m[3] ? parseInt(m[3].padEnd(3, "0").slice(0, 3), 10) / 1000 : 0;
          out.push({ t: Math.round((mins * 60 + secs + frac) * 10) / 10, text });
        });
      });
    return out.sort((a, b) => a.t - b.t);
  }

  async function fetchSponsorBlock(vid, categories) {
    if (!vid || !/^[A-Za-z0-9_-]{11}$/.test(vid)) return { segments: [] };
    const cats =
      Array.isArray(categories) && categories.length
        ? categories
        : ["sponsor", "selfpromo", "intro", "outro", "interaction"];
    const key = vid + ":" + cats.slice().sort().join(",");
    const cached = await storage.cacheGet("sb", key);
    if (cached.hit) return { segments: cached.value };

    return http.dedupe("sb:" + key, async () => {
      let handle = null;
      try {
        const u = `https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(
          vid
        )}&categories=${encodeURIComponent(JSON.stringify(cats))}`;
        handle = await http.request(u, { cache: "no-store" }, { timeoutMs: 12000, circuitBreaker: true });
        if (!handle.res.ok) {
          if (handle.res.status === 404) await storage.cacheSet("sb", key, [], SB_TTL_MS);
          return { segments: [] };
        }
        const raw = await handle.res.json().catch(() => []);
        const segs = (Array.isArray(raw) ? raw : [])
          .filter((x) => Array.isArray(x.segment) && x.segment.length === 2 && x.segment[1] > x.segment[0])
          .map((x) => ({
            uuid: String(x.UUID || `${x.category}-${x.segment[0]}`),
            category: String(x.category || "sponsor"),
            start: Number(x.segment[0]),
            end: Number(x.segment[1]),
          }))
          .sort((a, b) => a.start - b.start);
        await storage.cacheSet("sb", key, segs, SB_TTL_MS);
        return { segments: segs };
      } catch (_) {
        return { segments: [] };
      } finally {
        if (handle) handle.cleanup();
      }
    });
  }

  async function fetchLrclibLyrics({ track, artist, query, duration } = {}) {
    const tr = String(track || "").trim();
    const ar = String(artist || "").trim();
    const q = String(query || `${ar} ${tr}`).trim();
    if (!q) return { ok: false, error: "empty" };
    const dur = Number(duration) || 0;
    const ck = `${ar.toLowerCase()}|${tr.toLowerCase()}|${q.toLowerCase()}|${Math.round(dur)}`;
    const cached = await storage.cacheGet("lrc", ck);
    if (cached.hit) return cached.value;

    return http.dedupe("lrc:" + ck, async () => {
      const pickBest = (list) => {
        if (!Array.isArray(list) || !list.length) return null;
        const scored = list
          .map((it) => {
            let score = 0;
            if (it.syncedLyrics) score += 100;
            else if (it.plainLyrics) score += 20;
            if (dur && it.duration) {
              const diff = Math.abs(Number(it.duration) - dur);
              if (diff <= 5) score += 40;
              else if (diff <= 14) score += 20;
              else if (diff > 45) score -= 35;
            }
            if (ar && String(it.artistName || "").toLowerCase().includes(ar.toLowerCase())) score += 15;
            if (tr && String(it.trackName || "").toLowerCase().includes(tr.toLowerCase())) score += 15;
            return { it, score };
          })
          .sort((a, b) => b.score - a.score);
        return scored[0] && scored[0].score > 0 ? scored[0].it : null;
      };

      const fetchJson = async (url) => {
        const handle = await http.request(
          url,
          { headers: { Accept: "application/json" } },
          { timeoutMs: 12000, circuitBreaker: true }
        );
        try {
          if (!handle.res.ok) return null;
          return await handle.res.json().catch(() => null);
        } finally {
          handle.cleanup();
        }
      };

      let hit = null;
      try {
        if (ar && tr) {
          const p = new URLSearchParams({ artist_name: ar, track_name: tr });
          if (dur > 10) p.set("duration", String(Math.round(dur)));
          const d = await fetchJson(`https://lrclib.net/api/get?${p.toString()}`);
          if (d && (d.syncedLyrics || d.plainLyrics)) hit = d;
        }
        if (!hit) {
          const p = new URLSearchParams({ q });
          const list = await fetchJson(`https://lrclib.net/api/search?${p.toString()}`);
          hit = pickBest(list);
        }
        if (!hit && tr && tr !== q) {
          const p = new URLSearchParams({ q: tr });
          const list = await fetchJson(`https://lrclib.net/api/search?${p.toString()}`);
          hit = pickBest(list);
        }
      } catch (e) {
        return { ok: false, error: friendlyError(e) };
      }

      let res = { ok: false, error: "not_found" };
      if (hit) {
        const synced = hit.syncedLyrics ? parseLrcLines(hit.syncedLyrics) : [];
        res = {
          ok: true,
          synced: synced.length > 0,
          lines: synced,
          plainLyrics: String(hit.plainLyrics || "").trim(),
          trackName: String(hit.trackName || tr),
          artistName: String(hit.artistName || ar),
          duration: Number(hit.duration) || dur,
        };
      }
      await storage.cacheSet("lrc", ck, res, LRC_TTL_MS);
      return res;
    });
  }

  const youtubeModule = {
    parseLrcLines,
    fetchSponsorBlock,
    fetchLrclibLyrics,
    async health() {
      return { ok: true, adapter: "youtube", features: ["sponsorblock", "lrclib"] };
    },
  };

  kernel.registerService("module.youtube", youtubeModule);
  BG.youtubeModule = youtubeModule;
})();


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
      description: "Import validated non-secret settings JSON",
      handler: (p) => storage.importConfig(p.data !== undefined ? p.data : p),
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

    // 1. Toolbar action opens Side Panel when supported (with Options fallback)
    if (supervisor && supervisor.configureSidePanelBehavior()) {
      // Chrome opens sidepanel.html directly on toolbar icon click
    } else if (chrome.action && chrome.action.onClicked && typeof chrome.action.onClicked.addListener === "function") {
      chrome.action.onClicked.addListener(() => {
        try {
          chrome.runtime.openOptionsPage();
        } catch (_) {}
      });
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

    // 3. Synchronously hook MV3 alarms, tabs & contextMenus listeners if APIs are present
    scheduler.hookAlarmListener();
    tabs.hookChromeTabListeners();
    if (supervisor) supervisor.hookContextMenuListener();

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

    // 5. Keep in-memory policy synchronized across storage edits
    if (chrome.storage && chrome.storage.onChanged && typeof chrome.storage.onChanged.addListener === "function") {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes && changes.corePolicy) {
          policy.loadPolicy().catch(() => {});
        }
      });
    }

    // 6. Lifecycle hooks (install / update)
    if (chrome.runtime && chrome.runtime.onInstalled && typeof chrome.runtime.onInstalled.addListener === "function") {
      chrome.runtime.onInstalled.addListener((details) => {
        kernel.logger.info("kernel", "Extension installed/updated", details);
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

  })(bgChrome, gmFetch);

  // ---- Load 16-style Preset Catalog ----
// YT Assistant v5.0 — 15 ta noyob arxitekturaviy UI/UX uslubi katalogi (DiagnoComp D01–D15).
// Har bir uslub o'ziga xos kompozitsiya, material, navigatsiya shakli, tipografiya va noyob SVG miniatyurasiga ega.
(() => {
  "use strict";

  const PRESET_CATALOG = [
    {
      id: "glassmorphism", code: "D01", name: "Glassmorphism", tone: "dark", badge: "Frosted",
      r: 18, p: 16, h: 38, blur: true,
      colors: { bg: "#0D172B", surface: "#1B2E4B", text: "#F1F7FF", muted: "#B7CCE6", accent: "#7CD8FF", onAccent: "#091B2E" },
      desc: {
        uz: "Tiniq muzlagan shisha qatlamlar, yorug' qirra refraksiyasi va nurli chuqurlik.",
        ru: "Матовое стекло с преломлением граней, мягким свечением и глубиной слоёв.",
        en: "Layered frosted glass panes with specular rim refraction and ambient depth.",
      },
    },
    {
      id: "modern-minimalism", code: "D02", name: "Modern Minimalism", tone: "light", badge: "Editorial",
      r: 6, p: 22, h: 42, blur: false,
      colors: { bg: "#F9FAFB", surface: "#FFFFFF", text: "#141A24", muted: "#586678", accent: "#155AC5", onAccent: "#FFFFFF" },
      desc: {
        uz: "Jurnal uslubidagi keng havo, ramkasiz yengillik va serif/sans tipografiya.",
        ru: "Журнальный минимализм: много воздуха, минимум рамок и выразительная типографика.",
        en: "Editorial whitespace, borderless calm and crisp typographic hierarchy.",
      },
    },
    {
      id: "neumorphism", code: "D03", name: "Soft UI / Neumorphism", tone: "light", badge: "Tactile",
      r: 20, p: 18, h: 42, blur: false,
      colors: { bg: "#E4EBF2", surface: "#E4EBF2", text: "#172C43", muted: "#4C6278", accent: "#1853A1", onAccent: "#FFFFFF" },
      desc: {
        uz: "Haqiqiy bosilib ichkariga kiradigan keramik relyef: bo'rtma karta va botiq tugma.",
        ru: "Тактильный керамический рельеф: выпуклые карточки и вдавленные активные кнопки.",
        en: "Sculpted soft-clay relief with extruded tiles and physically pressed inset states.",
      },
    },
    {
      id: "bento-grid", code: "D04", name: "Bento Grid", tone: "dark", badge: "Mosaic",
      r: 18, p: 14, h: 36, blur: false,
      colors: { bg: "#0C0F16", surface: "#171D29", text: "#F5F8FC", muted: "#9FB0C4", accent: "#7CE8C1", onAccent: "#07221A" },
      desc: {
        uz: "Asimmetrik Bento mozaika to'ri: yirik markaziy karta va yorqin modullar.",
        ru: "Асимметричная Bento-мозаика: крупная главная карточка и контрастные модули.",
        en: "Asymmetric Bento tile mosaic with spanning hero cards and bold stat blocks.",
      },
    },
    {
      id: "futuristic-hud", code: "D05", name: "Futuristic HUD / FUI", tone: "dark", badge: "Cockpit",
      r: 2, p: 12, h: 34, blur: false, mono: true,
      colors: { bg: "#050F15", surface: "#0C1E28", text: "#E6FAFF", muted: "#8EB8C7", accent: "#4DE6FF", onAccent: "#051921" },
      desc: {
        uz: "45° qirqilgan taktik burchaklar, nishon qavslari va telemetriya kokpit satri.",
        ru: "Скошенные углы 45°, тактические уголки-прицелы и кокпит-панель статуса.",
        en: "45° chamfered corners, targeting corner brackets and tactical telemetry strip.",
      },
    },
    {
      id: "industrial", code: "D06", name: "Industrial UI", tone: "light", badge: "Hardware",
      r: 6, p: 12, h: 36, blur: false, mono: true,
      colors: { bg: "#D8DCE0", surface: "#E4E7EB", text: "#1A1D21", muted: "#4D5560", accent: "#FF4F00", onAccent: "#FFFFFF" },
      desc: {
        uz: "Machined alyuminiy korpus: 3D qirra, qora LCD displey va bosiluvchi mexanik tugmalar.",
        ru: "Анодированный корпус: 3D-фаски, утопленный LCD-экран и механические клавиши.",
        en: "Machined aluminum hardware panel with 3D bevels, recessed dark LCD well and keycaps.",
      },
    },
    {
      id: "monochrome", code: "D07", name: "Monochrome UI", tone: "light", badge: "Brutalist",
      r: 0, p: 14, h: 38, blur: false,
      colors: { bg: "#FFFFFF", surface: "#FFFFFF", text: "#000000", muted: "#000000", accent: "#000000", onAccent: "#FFFFFF" },
      desc: {
        uz: "Sof oq-qora Shveytsariya brutalizmi: 0px burchak, 4px qattiq soya va 0ms invert.",
        ru: "Швейцарский брутализм: 0px углы, жёсткая тень 4px и мгновенная инверсия 0ms.",
        en: "Stark Swiss brutalism: 0px corners, 4px hard offset shadows and instant 0ms invert.",
      },
    },
    {
      id: "linear", code: "D08", name: "Linear Style", tone: "dark", badge: "Precision",
      r: 10, p: 12, h: 32, blur: false,
      colors: { bg: "#08090A", surface: "#101114", text: "#F7F8F8", muted: "#8A8F98", accent: "#5E6AD2", onAccent: "#FFFFFF" },
      desc: {
        uz: "Obsidian aniqlik: yuqoridan yoritilgan 1px chegara, kbd yorliqlar va kursor nuri.",
        ru: "Обсидиановая точность: 1px градиентные грани, kbd-клавиши и свет курсора.",
        en: "Obsidian precision: top-lit 1px gradient borders, kbd caps and pointer spotlight.",
      },
    },
    {
      id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light", badge: "Win11",
      r: 8, p: 14, h: 38, blur: true,
      colors: { bg: "#F3F3F3", surface: "#FFFFFF", text: "#1A1A1A", muted: "#5C5C5C", accent: "#0067C0", onAccent: "#FFFFFF" },
      desc: {
        uz: "Windows 11 Mica qatlami, 3px yumaloq aksent kapsula va kursor bo'ylab Reveal nur.",
        ru: "Слои Windows 11 Mica, 3px акцентная капсула и подсветка Reveal по курсору.",
        en: "Windows 11 Mica depth, signature 3px rounded accent pill and Reveal Highlight.",
      },
    },
    {
      id: "spatial-glass", code: "D10", name: "Spatial Glass", tone: "dark", badge: "visionOS",
      r: 26, p: 18, h: 42, blur: true,
      colors: { bg: "#2B2F3A", surface: "#454A58", text: "#FFFFFF", muted: "#D4DAE6", accent: "#FFFFFF", onAccent: "#1C1C1E" },
      desc: {
        uz: "Apple visionOS: 44px hajmli shisha, R26 oyna va pastki suzuvchi kapsula-dok.",
        ru: "Apple visionOS: объёмное стекло 44px, окно R26 и парящий нижний док-капсула.",
        en: "Apple visionOS: 44px volumetric glass, R26 squircle window and floating capsule dock.",
      },
    },
    {
      id: "cad-engineering", code: "D11", name: "CAD Engineering", tone: "dark", badge: "Workbench",
      r: 2, p: 10, h: 28, blur: false, mono: true,
      colors: { bg: "#1A1D22", surface: "#21252B", text: "#E2E8F0", muted: "#8E9AAB", accent: "#00D2FF", onAccent: "#071921" },
      desc: {
        uz: "Muhandislik CAD ish stoli: 20px koordinata to'ri, 4px burchak tugunlari va daraxt panel.",
        ru: "Инженерный CAD-интерфейс: сетка 20px, узлы выделения 4px и дерево свойств.",
        en: "CAD precision workbench with 20px coordinate grid, 4px vertex handles and tree rail.",
      },
    },
    {
      id: "scientific-telemetry", code: "D12", name: "Scientific Telemetry", tone: "dark", badge: "Grafana",
      r: 3, p: 10, h: 34, blur: false, mono: true,
      colors: { bg: "#111217", surface: "#181B1F", text: "#CCCCDC", muted: "#8E929B", accent: "#73BF69", onAccent: "#09180B" },
      desc: {
        uz: "Grafana kuzatuv konsoli: sarlavhali metrika panellari, jonli LED va telemetriya grafiklari.",
        ru: "Консоль мониторинга Grafana: панели с заголовками, живые LED и телеметрия.",
        en: "Grafana observability console with titled metric panels, status LEDs and live graphs.",
      },
    },
    {
      id: "shadcn-ui", code: "D13", name: "shadcn/ui Style", tone: "light", badge: "Zinc",
      r: 8, p: 16, h: 36, blur: false,
      colors: { bg: "#FFFFFF", surface: "#FFFFFF", text: "#09090B", muted: "#71717A", accent: "#18181B", onAccent: "#FAFAFA" },
      desc: {
        uz: "Vercel/Radix Zinc tizimi: 1px ramka, qo'sh fokus halqasi va aniq zamonaviy bloklar.",
        ru: "Система Vercel/Radix Zinc: 1px границы, двойное кольцо фокуса и строгий баланс.",
        en: "Vercel/Radix Zinc system: uniform 1px borders, double focus rings and crisp balance.",
      },
    },
    {
      id: "blueprint", code: "D14", name: "Blueprint UI", tone: "dark", badge: "Drafting",
      r: 0, p: 14, h: 34, blur: false, mono: true,
      colors: { bg: "#0B2545", surface: "#081C36", text: "#E8F1F8", muted: "#9AC6EC", accent: "#64B5F6", onAccent: "#071930" },
      desc: {
        uz: "Prussiya ko'k chizma varag'i: 10px/50px qo'sh to'r, punktir chiziqlar va DWG-14 shtamp.",
        ru: "Синька-чертёж: двойная сетка 10/50px, пунктир и архитектурный штамп DWG-14.",
        en: "Prussian-blue cyanotype sheet with 10/50px dual grid, dashed lines and DWG-14 title block.",
      },
    },
    {
      id: "aurora-gradient", code: "D15", name: "Aurora Gradient", tone: "dark", badge: "Nebula",
      r: 16, p: 15, h: 38, blur: true,
      colors: { bg: "#06070B", surface: "#0D101B", text: "#F8FAFC", muted: "#A6B0C6", accent: "#A78BFA", onAccent: "#090714" },
      desc: {
        uz: "Jonli shimoliy yog'du to'ri, 1px kamalak qirrali obsidian kartalar va kursor nuri.",
        ru: "Живая туманность, 1px радужные грани обсидиановых карточек и свет курсора.",
        en: "Living nebula mesh framing obsidian cards with masked 1px iridescent gradient borders.",
      },
    },
    {
      id: "ios", code: "D16", name: "iOS Style", tone: "light", badge: "Apple HIG",
      r: 20, p: 16, h: 44, blur: true,
      colors: { bg: "#F2F2F7", surface: "#FFFFFF", text: "#000000", muted: "#8E8E93", accent: "#007AFF", onAccent: "#FFFFFF" },
      desc: {
        uz: "Haqiqiy Apple iOS/iPadOS: guruhli kartalar, yashil prujina kalit va shisha sarlavha.",
        ru: "Нативный Apple iOS/iPadOS: сгруппированные карточки, зелёный тумблер и размытие.",
        en: "Authentic Apple iOS/iPadOS: inset grouped lists, green spring toggle and vibrancy header.",
      },
    },
  ];

  const DEFAULT_PRESET_ID = "fluent-2";

  const LEGACY_STYLE_MAP = {
    figma: "modern-minimalism",
    notion: "shadcn-ui",
    spotify: "bento-grid",
    win11: "fluent-2",
    glass: "glassmorphism",
    soft: "neumorphism",
    retro: "industrial",
    aurora: "aurora-gradient",
    material: "fluent-2",
    neogalaxy: "futuristic-hud",
    minimal: "modern-minimalism",
    compact: "linear",
  };

  const PRESET_BY_ID = Object.create(null);
  PRESET_CATALOG.forEach((p) => { PRESET_BY_ID[p.id] = p; });

  function resolvePresetId(raw, fallback = DEFAULT_PRESET_ID) {
    const k = String(raw || "").trim().toLowerCase();
    if (PRESET_BY_ID[k]) return k;
    if (LEGACY_STYLE_MAP[k] && PRESET_BY_ID[LEGACY_STYLE_MAP[k]]) return LEGACY_STYLE_MAP[k];
    return PRESET_BY_ID[fallback] ? fallback : DEFAULT_PRESET_ID;
  }

  function getPreset(id) {
    return PRESET_BY_ID[resolvePresetId(id)] || PRESET_BY_ID[DEFAULT_PRESET_ID];
  }

  // Har bir uslubning HAQIQIY arxitektura va material farqini aks ettiruvchi 15 xil noyob SVG miniatyura.
  // 100% Trusted Types safe (zero innerHTML), oflayn va 0 timer.
  function renderPresetMiniPreview(preset) {
    const NS = "http://www.w3.org/2000/svg";
    const c = preset.colors;
    const rad = Math.min(12, Math.max(0, Math.round(preset.r * 0.45)));
    const sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "0 0 200 112");
    sv.setAttribute("class", "yta-gmini");
    sv.setAttribute("aria-hidden", "true");

    const add = (tag, attrs, parent = sv) => {
      const n = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach((k) => n.setAttribute(k, String(attrs[k])));
      parent.append(n);
      return n;
    };

    const defs = add("defs", {});
    const gid = "g_" + preset.id.replace(/[^a-z0-9]/g, "");

    // 1. Canvas background
    add("rect", { x: 0, y: 0, width: 200, height: 112, rx: rad, fill: c.bg });

    // 2. Style-specific signature architecture (Chapter 1 high-fidelity micro-details for D01-D05!)
    if (preset.id === "glassmorphism") {
      // Deep navy canvas + 3 glowing refracted ambient orbs + specular top-left glass rim + luminous cyan chart
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: rad, fill: "#070B14" });
      const og1 = add("radialGradient", { id: gid + "_o1" }, defs);
      add("stop", { offset: "0%", "stop-color": "#38BDF8", "stop-opacity": 0.72 }, og1);
      add("stop", { offset: "100%", "stop-color": "#38BDF8", "stop-opacity": 0 }, og1);
      const og2 = add("radialGradient", { id: gid + "_o2" }, defs);
      add("stop", { offset: "0%", "stop-color": "#818CF8", "stop-opacity": 0.65 }, og2);
      add("stop", { offset: "100%", "stop-color": "#818CF8", "stop-opacity": 0 }, og2);
      add("circle", { cx: 38, cy: 26, r: 52, fill: `url(#${gid}_o1)` });
      add("circle", { cx: 164, cy: 84, r: 54, fill: `url(#${gid}_o2)` });
      // Suspended frosted pane with bright specular top/left rim
      add("rect", { x: 10, y: 10, width: 180, height: 92, rx: 11, fill: "#FFFFFF", "fill-opacity": 0.08, stroke: "#FFFFFF", "stroke-opacity": 0.34, "stroke-width": 1 });
      add("line", { x1: 18, y1: 11, x2: 182, y2: 11, stroke: "#FFFFFF", "stroke-opacity": 0.55, "stroke-width": 0.9 });
      add("rect", { x: 18, y: 18, width: 164, height: 12, rx: 6, fill: "#FFFFFF", "fill-opacity": 0.09 });
      add("rect", { x: 20, y: 20, width: 44, height: 8, rx: 4, fill: "#38BDF8", "fill-opacity": 0.9 });
      add("rect", { x: 18, y: 36, width: 102, height: 42, rx: 9, fill: "#FFFFFF", "fill-opacity": 0.11, stroke: "#FFFFFF", "stroke-opacity": 0.28, "stroke-width": 0.9 });
      add("rect", { x: 126, y: 36, width: 56, height: 42, rx: 9, fill: "#FFFFFF", "fill-opacity": 0.08, stroke: "#FFFFFF", "stroke-opacity": 0.22, "stroke-width": 0.8 });
      add("polyline", { points: "26,68 44,57 64,61 84,46 110,50", fill: "none", stroke: "#38BDF8", "stroke-width": 3.8, "stroke-opacity": 0.25, "stroke-linecap": "round" });
      add("polyline", { points: "26,68 44,57 64,61 84,46 110,50", fill: "none", stroke: "#38BDF8", "stroke-width": 1.8, "stroke-linecap": "round" });
      add("rect", { x: 18, y: 84, width: 130, height: 11, rx: 5.5, fill: "#000000", "fill-opacity": 0.28, stroke: "#FFFFFF", "stroke-opacity": 0.18, "stroke-width": 0.7 });
      add("rect", { x: 154, y: 84, width: 28, height: 11, rx: 5.5, fill: "#38BDF8" });
    } else if (preset.id === "modern-minimalism") {
      // 100% flat matte editorial: zero shadows, hairline rules, solid ink button, underline input, razor 1.5px stroke
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 2, fill: "#FFFFFF" });
      add("rect", { x: 16, y: 12, width: 46, height: 3, fill: "#6E6E68", "fill-opacity": 0.7 });
      add("rect", { x: 16, y: 19, width: 72, height: 6, fill: "#111111" });
      add("line", { x1: 16, y1: 31, x2: 184, y2: 31, stroke: "#E5E5E0", "stroke-width": 1 });
      add("line", { x1: 16, y1: 31, x2: 52, y2: 31, stroke: "#1D4ED8", "stroke-width": 2 });
      add("rect", { x: 16, y: 39, width: 102, height: 18, fill: "#F7F7F5" });
      add("rect", { x: 22, y: 45, width: 64, height: 5, fill: "#111111" });
      add("line", { x1: 16, y1: 64, x2: 120, y2: 64, stroke: "#E5E5E0", "stroke-width": 1 });
      add("rect", { x: 16, y: 70, width: 88, height: 3.5, fill: "#6E6E68", "fill-opacity": 0.55 });
      add("polyline", { points: "130,72 146,60 162,64 184,44", fill: "none", stroke: "#1D4ED8", "stroke-width": 1.5 });
      // Bottom-border-only underline input + solid ink rectangle CTA
      add("line", { x1: 16, y1: 99, x2: 136, y2: 99, stroke: "#111111", "stroke-width": 1.3 });
      add("rect", { x: 16, y: 90, width: 52, height: 3.5, fill: "#6E6E68", "fill-opacity": 0.45 });
      add("rect", { x: 144, y: 88, width: 40, height: 12, rx: 2, fill: "#111111" });
    } else if (preset.id === "neumorphism") {
      // Exact canvas-matched #E6EBF2 clay + extruded & inset dual shadows + LED spherical toggle
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 10, fill: "#E6EBF2" });
      const clay = (x, y, w, h, rx, inset) => {
        if (!inset) {
          add("rect", { x: x + 3, y: y + 3, width: w, height: h, rx, fill: "#C5CDD9", "fill-opacity": 0.9 });
          add("rect", { x: x - 2.5, y: y - 2.5, width: w, height: h, rx, fill: "#FFFFFF", "fill-opacity": 0.95 });
          add("rect", { x, y, width: w, height: h, rx, fill: "#E6EBF2" });
        } else {
          add("rect", { x, y, width: w, height: h, rx, fill: "#CFD7E2" });
          add("rect", { x: x + 2, y: y + 2, width: w - 2, height: h - 2, rx: Math.max(2, rx - 1), fill: "#E6EBF2" });
        }
      };
      clay(14, 12, 124, 15, 7.5, true);
      clay(17, 14.5, 44, 10, 5, false);
      add("rect", { x: 24, y: 18, width: 30, height: 3, rx: 1.5, fill: "#3B82F6" });
      // Recessed pill toggle trough + raised spherical knob with glowing LED dot!
      clay(148, 12, 38, 15, 7.5, true);
      clay(169, 14, 14, 11, 5.5, false);
      add("circle", { cx: 176, cy: 19.5, r: 2.6, fill: "#3B82F6" });
      clay(14, 36, 82, 42, 11, false);
      clay(104, 36, 82, 42, 11, false);
      add("rect", { x: 23, y: 46, width: 46, height: 5, rx: 2, fill: "#2D3748", "fill-opacity": 0.85 });
      add("rect", { x: 23, y: 56, width: 58, height: 3.5, rx: 1.5, fill: "#5A677A", "fill-opacity": 0.6 });
      add("polyline", { points: "114,66 128,56 144,60 160,48 176,51", fill: "none", stroke: "#3B82F6", "stroke-width": 2, "stroke-linecap": "round" });
      clay(14, 87, 134, 15, 7.5, true);
      clay(154, 87, 32, 15, 7.5, false);
      add("circle", { cx: 170, cy: 94.5, r: 4, fill: "#3B82F6" });
    } else if (preset.id === "bento-grid") {
      // 22px chunky Bento tiles + saturated #10B981 emerald hero tile with oversized KPI + area sparkline
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 11, fill: "#0A0B0E" });
      const bgGrad = add("linearGradient", { id: gid + "_b", x1: "0%", y1: "0%", x2: "0%", y2: "100%" }, defs);
      add("stop", { offset: "0%", "stop-color": "#10B981", "stop-opacity": 0.42 }, bgGrad);
      add("stop", { offset: "100%", "stop-color": "#10B981", "stop-opacity": 0 }, bgGrad);
      add("rect", { x: 8, y: 8, width: 74, height: 64, rx: 12, fill: "#10B981" });
      add("rect", { x: 16, y: 16, width: 28, height: 14, rx: 3, fill: "#FFFFFF", "fill-opacity": 0.92 });
      add("rect", { x: 16, y: 48, width: 52, height: 5, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.85 });
      add("rect", { x: 16, y: 57, width: 38, height: 4, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.6 });
      add("rect", { x: 88, y: 8, width: 104, height: 29, rx: 11, fill: "#14161B", stroke: "#FFFFFF", "stroke-opacity": 0.1, "stroke-width": 0.9 });
      add("path", { d: "M96,31 C112,24 128,28 148,18 C164,12 174,20 184,15 L184,33 L96,33 Z", fill: `url(#${gid}_b)` });
      add("path", { d: "M96,31 C112,24 128,28 148,18 C164,12 174,20 184,15", fill: "none", stroke: "#10B981", "stroke-width": 2, "stroke-linecap": "round" });
      add("rect", { x: 88, y: 43, width: 49, height: 29, rx: 11, fill: "#14161B", stroke: "#FFFFFF", "stroke-opacity": 0.09, "stroke-width": 0.9 });
      add("rect", { x: 143, y: 43, width: 49, height: 29, rx: 11, fill: "#1B1F27", stroke: "#10B981", "stroke-opacity": 0.45, "stroke-width": 1 });
      add("rect", { x: 8, y: 78, width: 184, height: 26, rx: 11, fill: "#14161B", stroke: "#FFFFFF", "stroke-opacity": 0.09, "stroke-width": 0.9 });
      add("rect", { x: 18, y: 88, width: 88, height: 5, rx: 2.5, fill: "#F8FAFC", "fill-opacity": 0.8 });
      add("rect", { x: 148, y: 85, width: 36, height: 12, rx: 6, fill: "#10B981" });
    } else if (preset.id === "futuristic-hud") {
      // 0px radius + CRT scanlines + 45° chamfered polygon + glowing L targeting brackets + amber tag + miter polyline
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 0, fill: "#03090C" });
      for (let sy = 3; sy < 112; sy += 4) add("line", { x1: 0, y1: sy, x2: 200, y2: sy, stroke: "#00E5FF", "stroke-opacity": 0.06, "stroke-width": 1 });
      add("rect", { x: 6, y: 6, width: 188, height: 11, fill: "#07161E", stroke: "#00E5FF", "stroke-opacity": 0.55, "stroke-width": 0.9 });
      add("rect", { x: 10, y: 9.5, width: 5, height: 4, fill: "#00E5FF" });
      add("rect", { x: 19, y: 9.5, width: 48, height: 4, fill: "#00E5FF", "fill-opacity": 0.85 });
      add("rect", { x: 154, y: 9.5, width: 34, height: 4, fill: "#FFB000" });
      // Left 58px tactical rail
      add("rect", { x: 6, y: 21, width: 24, height: 85, fill: "#06141C", stroke: "#00E5FF", "stroke-opacity": 0.35, "stroke-width": 0.8 });
      add("polygon", { points: "13,26 26,26 26,38 22,42 9,42 9,30", fill: "#00E5FF", "fill-opacity": 0.25, stroke: "#00E5FF", "stroke-width": 1 });
      add("rect", { x: 11, y: 48, width: 14, height: 10, fill: "#00E5FF", "fill-opacity": 0.14 });
      add("rect", { x: 11, y: 64, width: 14, height: 10, fill: "#00E5FF", "fill-opacity": 0.14 });
      // 45° chamfered cockpit polygon + glowing L targeting brackets
      add("polygon", { points: "46,21 194,21 194,70 182,82 35,82 35,32", fill: "#07161E", stroke: "#00E5FF", "stroke-opacity": 0.6, "stroke-width": 1 });
      add("path", { d: "M39 32 V24 H48 M182 24 H191 V33 M39 72 V79 H48 M182 79 H191 V70", fill: "none", stroke: "#00E5FF", "stroke-width": 1.6 });
      // Dashed HUD grid + sharp miter polyline + glowing cyan vertices
      add("line", { x1: 42, y1: 52, x2: 186, y2: 52, stroke: "#00E5FF", "stroke-opacity": 0.2, "stroke-dasharray": "3 3" });
      add("polyline", { points: "46,68 74,52 104,60 134,38 160,48 184,34", fill: "none", stroke: "#00E5FF", "stroke-width": 1.8, "stroke-linejoin": "miter" });
      [[74, 52], [134, 38], [184, 34]].forEach(([vx, vy]) => add("rect", { x: vx - 2, y: vy - 2, width: 4, height: 4, fill: "#00E5FF" }));
      add("polygon", { points: "42,88 152,88 152,105 35,105 35,95", fill: "#07161E", stroke: "#00E5FF", "stroke-opacity": 0.45, "stroke-width": 0.8 });
      add("polygon", { points: "157,88 194,88 194,98 187,105 157,105", fill: "#00E5FF" });
    } else if (preset.id === "industrial") {
      // Teenage Engineering / Braun machined aluminum chassis + beveled 3D keys + RECESSED DARK LCD + Safety Orange #FF4F00!
      add("rect", { x: 2, y: 2, width: 196, height: 108, rx: 5, fill: "#D8DCE0", stroke: "#8A929B", "stroke-width": 1.5 });
      add("line", { x1: 5, y1: 3, x2: 195, y2: 3, stroke: "#FFFFFF", "stroke-opacity": 0.75, "stroke-width": 1.2 });
      add("rect", { x: 6, y: 6, width: 188, height: 15, rx: 2, fill: "#14191D" });
      add("circle", { cx: 14, cy: 13.5, r: 2.6, fill: "#38F28B" });
      add("circle", { cx: 23, cy: 13.5, r: 2.2, fill: "#FF4F00" });
      add("rect", { x: 31, y: 11.5, width: 46, height: 4, fill: "#38F28B", "fill-opacity": 0.85 });
      // Ventilation grille slots
      for (let vx = 160; vx <= 186; vx += 4) add("rect", { x: vx, y: 10, width: 2, height: 7, fill: "#4B5563" });
      // Corner machined screws
      [[9, 102], [191, 102]].forEach(([rx, ry]) => add("circle", { cx: rx, cy: ry, r: 2.4, fill: "#6B7280", stroke: "#1A1D21", "stroke-width": 0.8 }));
      // Recessed Dark LCD display well inside light aluminum chassis!
      add("rect", { x: 10, y: 27, width: 112, height: 48, rx: 3, fill: "#14191D", stroke: "#090C0F", "stroke-width": 1.4 });
      add("polyline", { points: "18,64 36,52 56,57 78,40 98,46 114,35", fill: "none", stroke: "#38F28B", "stroke-width": 2 });
      add("rect", { x: 18, y: 33, width: 34, height: 4, fill: "#FFB800" });
      // Machined tactile keycaps with 3D depth shadows + Safety Orange primary key!
      add("rect", { x: 128, y: 29, width: 62, height: 20, rx: 3, fill: "#1A1D21" });
      add("rect", { x: 128, y: 27, width: 62, height: 19, rx: 3, fill: "#E4E7EB", stroke: "#FFFFFF", "stroke-width": 0.8 });
      add("rect", { x: 136, y: 34, width: 30, height: 4, fill: "#1A1D21" });
      add("rect", { x: 128, y: 56, width: 62, height: 20, rx: 3, fill: "#111111" });
      add("rect", { x: 128, y: 53, width: 62, height: 20, rx: 3, fill: "#FF4F00" });
      add("rect", { x: 138, y: 61, width: 42, height: 4, fill: "#FFFFFF" });
      // Recessed composer LCD bar + knurled toggle
      add("rect", { x: 18, y: 84, width: 132, height: 15, rx: 3, fill: "#14191D" });
      add("rect", { x: 156, y: 84, width: 28, height: 15, rx: 3, fill: "#14191D" });
      add("rect", { x: 170, y: 86, width: 12, height: 11, rx: 1.5, fill: "#FF4F00" });
    } else if (preset.id === "monochrome") {
      // Pure Swiss Brutalism: 0px radius, 2px solid binary borders, HARD 4px OFFSET SHADOWS, [ON] block switch!
      add("rect", { x: 0, y: 0, width: 200, height: 112, fill: "#FFFFFF" });
      add("rect", { x: 6, y: 6, width: 186, height: 98, fill: "#000000" });
      add("rect", { x: 2, y: 2, width: 186, height: 98, fill: "#FFFFFF", stroke: "#000000", "stroke-width": 2.2 });
      add("rect", { x: 2, y: 2, width: 186, height: 17, fill: "#000000" });
      add("rect", { x: 10, y: 8, width: 62, height: 5, fill: "#FFFFFF" });
      // Binary [ ON ] square block switch
      add("rect", { x: 152, y: 6, width: 28, height: 9, fill: "#FFFFFF" });
      add("rect", { x: 157, y: 9, width: 18, height: 3, fill: "#000000" });
      // Hard offset shadow hero card
      add("rect", { x: 14, y: 29, width: 164, height: 22, fill: "#000000" });
      add("rect", { x: 10, y: 25, width: 164, height: 22, fill: "#FFFFFF", stroke: "#000000", "stroke-width": 2 });
      add("rect", { x: 17, y: 33, width: 92, height: 6, fill: "#000000" });
      // Inverted row + bordered row
      add("rect", { x: 10, y: 55, width: 164, height: 14, fill: "#000000" });
      add("rect", { x: 17, y: 60, width: 16, height: 4, fill: "#FFFFFF" });
      add("rect", { x: 40, y: 60, width: 82, height: 4, fill: "#FFFFFF" });
      add("rect", { x: 10, y: 74, width: 118, height: 18, fill: "#FFFFFF", stroke: "#000000", "stroke-width": 2 });
      add("rect", { x: 136, y: 77, width: 40, height: 18, fill: "#000000" });
      add("rect", { x: 133, y: 74, width: 40, height: 18, fill: "#000000" });
    } else if (preset.id === "linear") {
      // Linear.app Obsidian (#08090A) + recessed sidebar + 1px TOP-LIT GRADIENT BORDERS + indigo glow CTA
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 8, fill: "#08090A" });
      const linBdr = add("linearGradient", { id: gid + "_lb", x1: "0%", y1: "0%", x2: "0%", y2: "100%" }, defs);
      add("stop", { offset: "0%", "stop-color": "#FFFFFF", "stop-opacity": 0.24 }, linBdr);
      add("stop", { offset: "100%", "stop-color": "#FFFFFF", "stop-opacity": 0.04 }, linBdr);
      const linAura = add("radialGradient", { id: gid + "_la" }, defs);
      add("stop", { offset: "0%", "stop-color": "#5E6AD2", "stop-opacity": 0.34 }, linAura);
      add("stop", { offset: "100%", "stop-color": "#5E6AD2", "stop-opacity": 0 }, linAura);
      add("circle", { cx: 126, cy: 14, r: 58, fill: `url(#${gid}_la)` });
      add("rect", { x: 0, y: 0, width: 54, height: 112, fill: "#050607" });
      add("line", { x1: 54, y1: 0, x2: 54, y2: 112, stroke: "#FFFFFF", "stroke-opacity": 0.08, "stroke-width": 1 });
      add("rect", { x: 7, y: 14, width: 40, height: 12, rx: 4, fill: "#5E6AD2", "fill-opacity": 0.22, stroke: "#5E6AD2", "stroke-opacity": 0.45, "stroke-width": 0.7 });
      add("rect", { x: 12, y: 18.5, width: 18, height: 3, rx: 1.5, fill: "#F7F8F8" });
      add("rect", { x: 36, y: 16.5, width: 7, height: 7, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.08, stroke: "#FFFFFF", "stroke-opacity": 0.2, "stroke-width": 0.6 });
      add("rect", { x: 12, y: 34, width: 24, height: 3, rx: 1.5, fill: "#8A8F98", "fill-opacity": 0.55 });
      add("rect", { x: 12, y: 45, width: 26, height: 3, rx: 1.5, fill: "#8A8F98", "fill-opacity": 0.45 });
      // Top-lit 1px gradient bordered cards
      add("rect", { x: 63, y: 14, width: 128, height: 24, rx: 6, fill: "#101114", stroke: `url(#${gid}_lb)`, "stroke-width": 1 });
      add("rect", { x: 71, y: 23, width: 68, height: 4.5, rx: 2, fill: "#F7F8F8" });
      add("rect", { x: 63, y: 44, width: 128, height: 35, rx: 6, fill: "#101114", stroke: `url(#${gid}_lb)`, "stroke-width": 1 });
      add("polyline", { points: "71,69 94,59 120,63 148,51 182,53", fill: "none", stroke: "#818CF8", "stroke-width": 1.6 });
      add("rect", { x: 63, y: 86, width: 92, height: 16, rx: 5, fill: "#101114", stroke: `url(#${gid}_lb)`, "stroke-width": 1 });
      add("rect", { x: 159, y: 86, width: 32, height: 16, rx: 5, fill: "#5E6AD2" });
    } else if (preset.id === "fluent-2") {
      // Win11 Fluent 2: Mica base #F3F3F3 + ICONIC 3px ROUNDED ACCENT PILL on nav + card + focused input!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 7, fill: "#F3F3F3" });
      add("rect", { x: 6, y: 20, width: 42, height: 15, rx: 4, fill: "#FFFFFF", stroke: "#000000", "stroke-opacity": 0.08, "stroke-width": 0.8 });
      // Signature 3px vertical rounded Fluent accent pill!
      add("rect", { x: 8, y: 23.5, width: 3, height: 8, rx: 1.5, fill: "#0067C0" });
      add("rect", { x: 15, y: 26, width: 24, height: 3, rx: 1.5, fill: "#1A1A1A" });
      add("rect", { x: 15, y: 43, width: 24, height: 3, rx: 1.5, fill: "#5C5C5C", "fill-opacity": 0.55 });
      add("rect", { x: 15, y: 55, width: 20, height: 3, rx: 1.5, fill: "#5C5C5C", "fill-opacity": 0.45 });
      // Elevated Win11 Content Sheet
      add("rect", { x: 54, y: 12, width: 144, height: 98, rx: 8, fill: "#FFFFFF", "fill-opacity": 0.86, stroke: "#000000", "stroke-opacity": 0.09, "stroke-width": 1 });
      // Card with 3px vertical Fluent indicator
      add("rect", { x: 63, y: 20, width: 126, height: 22, rx: 5, fill: "#FFFFFF", stroke: "#000000", "stroke-opacity": 0.1, "stroke-width": 0.9 });
      add("rect", { x: 66, y: 25, width: 3, height: 12, rx: 1.5, fill: "#0067C0" });
      add("rect", { x: 75, y: 28, width: 70, height: 4.5, rx: 2, fill: "#1A1A1A" });
      add("polyline", { points: "65,70 92,58 122,62 152,48 184,52", fill: "none", stroke: "#0067C0", "stroke-width": 2, "stroke-linecap": "round" });
      // Focused input with 3px rounded bottom Fluent accent pill!
      add("rect", { x: 63, y: 82, width: 86, height: 19, rx: 4, fill: "#FFFFFF", stroke: "#000000", "stroke-opacity": 0.1, "stroke-width": 0.9 });
      add("rect", { x: 66, y: 98, width: 80, height: 3, rx: 1.5, fill: "#0067C0" });
      add("rect", { x: 154, y: 82, width: 35, height: 19, rx: 4, fill: "#0067C0" });
    } else if (preset.id === "spatial-glass") {
      // Apple visionOS: R26 volumetric glass with bright 1.5px specular rim + FLOATING BOTTOM CAPSULE DOCK!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 14, fill: "#222630" });
      const spOrb = add("radialGradient", { id: gid + "_sp" }, defs);
      add("stop", { offset: "0%", "stop-color": "#FFFFFF", "stop-opacity": 0.34 }, spOrb);
      add("stop", { offset: "100%", "stop-color": "#60A5FA", "stop-opacity": 0 }, spOrb);
      add("circle", { cx: 96, cy: 22, r: 64, fill: `url(#${gid}_sp)` });
      // Squircle volumetric glass window with intense top specular rim
      add("rect", { x: 10, y: 8, width: 180, height: 68, rx: 15, fill: "#FFFFFF", "fill-opacity": 0.14, stroke: "#FFFFFF", "stroke-opacity": 0.48, "stroke-width": 1.2 });
      add("line", { x1: 24, y1: 9.2, x2: 176, y2: 9.2, stroke: "#FFFFFF", "stroke-opacity": 0.8, "stroke-width": 1.1 });
      add("rect", { x: 22, y: 20, width: 72, height: 6, rx: 3, fill: "#FFFFFF" });
      add("rect", { x: 22, y: 32, width: 110, height: 4, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.58 });
      add("polyline", { points: "22,61 56,49 92,55 130,41 174,45", fill: "none", stroke: "#FFFFFF", "stroke-width": 2, "stroke-linecap": "round" });
      // Detached floating 999px visionOS bottom capsule dock!
      add("rect", { x: 26, y: 84, width: 148, height: 20, rx: 10, fill: "#FFFFFF", "fill-opacity": 0.2, stroke: "#FFFFFF", "stroke-opacity": 0.58, "stroke-width": 1.1 });
      add("rect", { x: 31, y: 88, width: 42, height: 12, rx: 6, fill: "#FFFFFF" });
      add("circle", { cx: 90, cy: 94, r: 4, fill: "#FFFFFF", "fill-opacity": 0.48 });
      add("circle", { cx: 116, cy: 94, r: 4, fill: "#FFFFFF", "fill-opacity": 0.48 });
      add("circle", { cx: 152, cy: 94, r: 5.5, fill: "#FFFFFF", "fill-opacity": 0.88 });
    } else if (preset.id === "cad-engineering") {
      // AutoCAD / Rhino 3D Workbench: 20px coordinate crosshair grid + 1px property tree + 4px corner vertices + orange construction tag
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 2, fill: "#1A1D22" });
      for (let gx = 64; gx < 196; gx += 16) add("line", { x1: gx, y1: 4, x2: gx, y2: 90, stroke: "#E2E8F0", "stroke-opacity": 0.08, "stroke-width": 0.7 });
      for (let gy = 16; gy < 90; gy += 16) add("line", { x1: 64, y1: gy, x2: 196, y2: gy, stroke: "#E2E8F0", "stroke-opacity": 0.08, "stroke-width": 0.7 });
      add("rect", { x: 4, y: 4, width: 54, height: 86, rx: 1.5, fill: "#14171C", stroke: "#323842", "stroke-width": 1 });
      add("line", { x1: 12, y1: 14, x2: 12, y2: 74, stroke: "#323842", "stroke-width": 1 });
      add("rect", { x: 16, y: 16, width: 36, height: 9, rx: 1, fill: "#00D2FF", "fill-opacity": 0.22, stroke: "#00D2FF", "stroke-width": 0.9 });
      add("rect", { x: 16, y: 31, width: 32, height: 4, fill: "#8E9AAB", "fill-opacity": 0.65 });
      add("rect", { x: 16, y: 41, width: 28, height: 4, fill: "#8E9AAB", "fill-opacity": 0.5 });
      add("rect", { x: 64, y: 4, width: 132, height: 86, rx: 1.5, fill: "#21252B", "fill-opacity": 0.65, stroke: "#00D2FF", "stroke-width": 1 });
      // 4px x 4px solid CAD corner vertex squares!
      [[62, 2], [194, 2], [62, 88], [194, 88]].forEach(([hx, hy]) => add("rect", { x: hx, y: hy, width: 4, height: 4, fill: "#00D2FF" }));
      add("polyline", { points: "74,72 100,52 132,58 160,34 186,40", fill: "none", stroke: "#00D2FF", "stroke-width": 1.6 });
      add("rect", { x: 4, y: 94, width: 192, height: 14, rx: 1.5, fill: "#14171C", stroke: "#323842", "stroke-width": 1 });
      add("rect", { x: 10, y: 99, width: 58, height: 4, fill: "#00D2FF" });
      add("rect", { x: 148, y: 99, width: 40, height: 4, fill: "#FF9F1C" });
    } else if (preset.id === "scientific-telemetry") {
      // Grafana Observability Console: #111217 canvas + titled panels with #1E2228 header bar + status LEDs
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 3, fill: "#111217" });
      add("rect", { x: 6, y: 6, width: 188, height: 13, rx: 2, fill: "#1E2228", stroke: "#2C3235", "stroke-width": 0.9 });
      add("circle", { cx: 14, cy: 12.5, r: 2.6, fill: "#73BF69" });
      add("rect", { x: 22, y: 10.5, width: 58, height: 4, fill: "#CCCCDC" });
      add("rect", { x: 158, y: 10.5, width: 28, height: 4, fill: "#5794F2" });
      add("rect", { x: 6, y: 24, width: 114, height: 55, rx: 3, fill: "#181B1F", stroke: "#2C3235", "stroke-width": 0.9 });
      add("rect", { x: 6, y: 24, width: 114, height: 12, rx: 2, fill: "#1E2228" });
      add("line", { x1: 6, y1: 36, x2: 120, y2: 36, stroke: "#2C3235", "stroke-width": 0.9 });
      add("circle", { cx: 13, cy: 30, r: 2.2, fill: "#73BF69" });
      add("rect", { x: 19, y: 28.5, width: 42, height: 3, fill: "#8E929B" });
      add("polyline", { points: "12,70 28,58 46,62 64,46 84,52 112,41", fill: "none", stroke: "#73BF69", "stroke-width": 2 });
      add("rect", { x: 126, y: 24, width: 68, height: 55, rx: 3, fill: "#181B1F", stroke: "#2C3235", "stroke-width": 0.9 });
      add("rect", { x: 126, y: 24, width: 68, height: 12, rx: 2, fill: "#1E2228" });
      add("circle", { cx: 133, cy: 30, r: 2.2, fill: "#5794F2" });
      [134, 146, 158, 170, 182].forEach((bx, i) => {
        const bh = [14, 24, 18, 30, 22][i];
        const col = ["#5794F2", "#73BF69", "#FADE2A", "#73BF69", "#F2495C"][i];
        add("rect", { x: bx, y: 74 - bh, width: 7, height: bh, rx: 1, fill: col });
      });
      add("rect", { x: 6, y: 85, width: 188, height: 21, rx: 3, fill: "#181B1F", stroke: "#2C3235", "stroke-width": 0.9 });
      add("rect", { x: 146, y: 89, width: 42, height: 13, rx: 2, fill: "#73BF69" });
    } else if (preset.id === "shadcn-ui") {
      // Vercel/Radix Zinc: #FFFFFF cards, #E4E4E7 uniform 1px borders, DOUBLE FOCUS RING on input!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 7, fill: "#FFFFFF" });
      add("rect", { x: 10, y: 10, width: 180, height: 16, rx: 6, fill: "#F4F4F5", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 13, y: 13, width: 44, height: 10, rx: 4, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 0.9 });
      add("rect", { x: 20, y: 16.5, width: 28, height: 3, rx: 1.5, fill: "#09090B" });
      add("rect", { x: 10, y: 32, width: 86, height: 42, rx: 7, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 104, y: 32, width: 86, height: 42, rx: 7, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 18, y: 41, width: 32, height: 3.5, rx: 1.5, fill: "#71717A" });
      add("rect", { x: 18, y: 50, width: 46, height: 8, rx: 2, fill: "#09090B" });
      add("polyline", { points: "112,64 128,54 146,58 164,44 182,48", fill: "none", stroke: "#09090B", "stroke-width": 1.8 });
      add("rect", { x: 8, y: 79, width: 134, height: 24, rx: 7, fill: "none", stroke: "#18181B", "stroke-width": 1.4 });
      add("rect", { x: 11, y: 82, width: 128, height: 18, rx: 5, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 147, y: 82, width: 43, height: 18, rx: 5, fill: "#18181B" });
    } else if (preset.id === "blueprint") {
      // Prussian-Blue Cyanotype #0B2545 + 10px/50px dual grid + double drafting frame + dashed lines + DWG-14 title block
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 0, fill: "#0B2545" });
      for (let gx = 10; gx < 200; gx += 10) add("line", { x1: gx, y1: 0, x2: gx, y2: 112, stroke: "#FFFFFF", "stroke-opacity": gx % 50 === 0 ? 0.2 : 0.06, "stroke-width": 0.7 });
      for (let gy = 10; gy < 112; gy += 10) add("line", { x1: 0, y1: gy, x2: 200, y2: gy, stroke: "#FFFFFF", "stroke-opacity": gy % 50 === 0 ? 0.2 : 0.06, "stroke-width": 0.7 });
      add("rect", { x: 3, y: 3, width: 194, height: 106, fill: "none", stroke: "#E8F1F8", "stroke-opacity": 0.82, "stroke-width": 1.3 });
      add("rect", { x: 7, y: 7, width: 186, height: 98, fill: "none", stroke: "#64B5F6", "stroke-opacity": 0.55, "stroke-width": 0.8 });
      add("rect", { x: 13, y: 13, width: 174, height: 59, fill: "#081C36", "fill-opacity": 0.76, stroke: "#64B5F6", "stroke-dasharray": "4 2", "stroke-width": 1 });
      add("rect", { x: 19, y: 19, width: 12, height: 10, fill: "none", stroke: "#64B5F6", "stroke-width": 1 });
      add("polyline", { points: "34,58 64,42 98,48 134,28 176,34", fill: "none", stroke: "#E8F1F8", "stroke-width": 1.5 });
      add("rect", { x: 13, y: 78, width: 174, height: 21, fill: "#081C36", stroke: "#64B5F6", "stroke-width": 1 });
      add("line", { x1: 108, y1: 78, x2: 108, y2: 99, stroke: "#64B5F6", "stroke-width": 1 });
      add("rect", { x: 20, y: 86, width: 54, height: 4, fill: "#E8F1F8" });
      add("rect", { x: 116, y: 86, width: 62, height: 4, fill: "#64B5F6" });
    } else if (preset.id === "aurora-gradient") {
      // D15 Aurora Gradient: #06070B obsidian + Emerald/Violet/Magenta/Cyan nebula mesh + 1px iridescent masked borders!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 10, fill: "#06070B" });
      const lg = add("linearGradient", { id: gid, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, defs);
      add("stop", { offset: "0%", "stop-color": "#10B981" }, lg);
      add("stop", { offset: "35%", "stop-color": "#06B6D4" }, lg);
      add("stop", { offset: "70%", "stop-color": "#8B5CF6" }, lg);
      add("stop", { offset: "100%", "stop-color": "#EC4899" }, lg);
      add("ellipse", { cx: 34, cy: 14, rx: 72, ry: 40, fill: "#10B981", "fill-opacity": 0.44 });
      add("ellipse", { cx: 162, cy: 22, rx: 72, ry: 42, fill: "#8B5CF6", "fill-opacity": 0.56 });
      add("ellipse", { cx: 118, cy: 96, rx: 68, ry: 34, fill: "#EC4899", "fill-opacity": 0.42 });
      add("rect", { x: 12, y: 12, width: 176, height: 14, rx: 7, fill: "#0C0E16", "fill-opacity": 0.88, stroke: `url(#${gid})`, "stroke-width": 1 });
      add("rect", { x: 16, y: 15, width: 44, height: 8, rx: 4, fill: `url(#${gid})` });
      add("rect", { x: 12, y: 32, width: 176, height: 44, rx: 10, fill: "#0C0E16", "fill-opacity": 0.86, stroke: `url(#${gid})`, "stroke-width": 1 });
      add("polyline", { points: "22,64 54,52 92,58 132,42 178,46", fill: "none", stroke: `url(#${gid})`, "stroke-width": 2.2, "stroke-linecap": "round" });
      add("rect", { x: 12, y: 82, width: 132, height: 18, rx: 9, fill: "#0C0E16", "fill-opacity": 0.88, stroke: `url(#${gid})`, "stroke-width": 0.9 });
      add("rect", { x: 150, y: 82, width: 38, height: 18, rx: 9, fill: `url(#${gid})` });
    } else {
      // D16 iOS Style (Apple HIG): #F2F2F7 grouped sheet + 36x5 centered grabber + segmented pill + green iOS toggle + blue sparkline!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 12, fill: "#F2F2F7" });
      add("rect", { x: 84, y: 5, width: 32, height: 4, rx: 2, fill: "#3C3C43", "fill-opacity": 0.28 });
      add("rect", { x: 12, y: 14, width: 176, height: 16, rx: 8, fill: "#767680", "fill-opacity": 0.14 });
      add("rect", { x: 14.5, y: 16.5, width: 56, height: 11, rx: 5.5, fill: "#FFFFFF" });
      add("rect", { x: 26, y: 20.5, width: 32, height: 3, rx: 1.5, fill: "#000000" });
      add("rect", { x: 86, y: 20.5, width: 32, height: 3, rx: 1.5, fill: "#8E8E93" });
      add("rect", { x: 12, y: 36, width: 176, height: 46, rx: 10, fill: "#FFFFFF" });
      add("rect", { x: 22, y: 45, width: 58, height: 4.5, rx: 2, fill: "#000000" });
      add("rect", { x: 148, y: 41, width: 30, height: 16, rx: 8, fill: "#34C759" });
      add("circle", { cx: 170, cy: 49, r: 6.5, fill: "#FFFFFF" });
      add("line", { x1: 22, y1: 61, x2: 188, y2: 61, stroke: "#3C3C43", "stroke-opacity": 0.2, "stroke-width": 0.8 });
      add("polyline", { points: "22,76 58,68 96,72 138,65 178,68", fill: "none", stroke: "#007AFF", "stroke-width": 2, "stroke-linecap": "round" });
      add("rect", { x: 12, y: 88, width: 114, height: 16, rx: 8, fill: "#007AFF", "fill-opacity": 0.13 });
      add("rect", { x: 24, y: 94.5, width: 52, height: 3.5, rx: 1.5, fill: "#007AFF" });
      add("rect", { x: 132, y: 88, width: 56, height: 16, rx: 8, fill: "#007AFF" });
      add("rect", { x: 144, y: 94.5, width: 32, height: 3.5, rx: 1.5, fill: "#FFFFFF" });
    }

    return sv;
  }

  window.__YTA_PRESETS = {
    PRESET_CATALOG,
    PRESET_BY_ID,
    DEFAULT_PRESET_ID,
    LEGACY_STYLE_MAP,
    resolvePresetId,
    getPreset,
    renderPresetMiniPreview,
  };
})();


  // ---- Load Pointer-Tracking Specular Engine ----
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
    };

    const flush = () => {
      rafId = 0;
      if (!isLightingActive()) {
        clearActiveCard();
        return;
      }
      const pr = panelEl.getBoundingClientRect();
      if (!pr.width || !pr.height) return;

      const px = lastClientX - pr.left;
      const py = lastClientY - pr.top;
      panelEl.style.setProperty("--mouse-x", px.toFixed(1) + "px");
      panelEl.style.setProperty("--mouse-y", py.toFixed(1) + "px");
      panelEl.style.setProperty("--mx", Math.max(0, Math.min(100, (px / pr.width) * 100)).toFixed(1) + "%");
      panelEl.style.setProperty("--my", Math.max(0, Math.min(100, (py / pr.height) * 100)).toFixed(1) + "%");

      const surface = lastTarget && lastTarget.closest ? lastTarget.closest(SURFACE_SELECTOR) : null;
      if (surface && panelEl.contains(surface)) {
        if (activeCard && activeCard !== surface) {
          activeCard.classList.remove("yta-lit");
        }
        activeCard = surface;
        const sr = surface.getBoundingClientRect();
        surface.style.setProperty("--mouse-x", (lastClientX - sr.left).toFixed(1) + "px");
        surface.style.setProperty("--mouse-y", (lastClientY - sr.top).toFixed(1) + "px");
        surface.classList.add("yta-lit");
      } else {
        clearActiveCard();
      }
    };

    const onPointerMove = (e) => {
      if (!isLightingActive()) return;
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


  // ---- Start content UI ----
  (function (chrome) {
(() => {
  "use strict";
  if (window.__ytaLoaded) return;
  window.__ytaLoaded = true;

  const VERSION = chrome.runtime.getManifest().version;
  const PERF = {
    eco: { maxChars: 34000, ctxChars: 26000, hist: 6, maxOut: 2200, eco: true },
    balanced: { maxChars: 75000, ctxChars: 58000, hist: 10, maxOut: 4096, eco: false },
    best: { maxChars: 145000, ctxChars: 120000, hist: 14, maxOut: 6144, eco: false },
  };
  const MODES = {
    // fb: asosiy model birinchi bo'lakni shuncha ms ichida bermasa, zaxira modelga o'tiladi.
    // maxOut thinking tokenlarini ham o'z ichiga olgani uchun yetarli zaxira bilan beriladi.
    precise: { maxOut: 3200, full: false, budget: 55000, deep: true, think: "low", fb: 24000, map: false },
    fast: { maxOut: 1400, full: false, budget: 24000, deep: false, think: "minimal", fb: 16000, map: false },
    broad: { maxOut: 4800, full: true, budget: 75000, deep: true, think: "low", fb: 26000, map: false },
    detailed: { maxOut: 8192, full: true, budget: 120000, deep: true, think: "medium", fb: 35000, map: true },
  };
  const FULL_CHARS = 145000;
  const PRESET_API = window.__YTA_PRESETS || {
    PRESET_CATALOG: [{ id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light", r: 8, p: 16, h: 40, colors: { bg: "#F0F4F9", surface: "#FFFFFF", text: "#1C222B", muted: "#536173", accent: "#005FB8", onAccent: "#FFFFFF" }, desc: { uz: "Standart uslub", ru: "Стандартный стиль", en: "Default style" } }],
    DEFAULT_PRESET_ID: "fluent-2",
    resolvePresetId: () => "fluent-2",
    getPreset: () => ({ id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light", colors: { accent: "#005FB8", onAccent: "#FFFFFF" } }),
    renderPresetMiniPreview: () => document.createElement("div"),
  };
  const STYLES = PRESET_API.PRESET_CATALOG.map((p) => p.id);
  const STYLE_LABEL = Object.fromEntries(PRESET_API.PRESET_CATALOG.map((p) => [p.id, p.name]));
  const SYS_FALLBACK = '"Segoe UI", system-ui, -apple-system, sans-serif';
  const FONTS = {
    geist: { label: "Geist Sans", stack: `Geist, Inter, ${SYS_FALLBACK}`, web: "Geist", gf: "Geist:wght@400..700" },
    manrope: { label: "Manrope", stack: `Manrope, Inter, ${SYS_FALLBACK}`, web: "Manrope", gf: "Manrope:wght@400..700" },
    satoshi: { label: "Satoshi", stack: `Satoshi, Inter, ${SYS_FALLBACK}`, web: "Satoshi", fs: "satoshi@400,500,700" },
    jakarta: { label: "Plus Jakarta Sans", stack: `"Plus Jakarta Sans", Inter, ${SYS_FALLBACK}`, web: "Plus Jakarta Sans", gf: "Plus+Jakarta+Sans:wght@400..700" },
    grotesk: { label: "Space Grotesk", stack: `"Space Grotesk", Inter, ${SYS_FALLBACK}`, web: "Space Grotesk", gf: "Space+Grotesk:wght@400..700" },
    inter: { label: "Inter", stack: `Inter, ${SYS_FALLBACK}`, web: "Inter", gf: "Inter:wght@400..700" },
    sora: { label: "Sora", stack: `Sora, Inter, ${SYS_FALLBACK}`, web: "Sora", gf: "Sora:wght@400..700" },
    sans: { label: "Sans Serif", stack: `Roboto, ${SYS_FALLBACK}` },
    serif: { label: "Serif", stack: 'Georgia, "Times New Roman", Times, serif' },
    mono: { label: "Monospace", stack: 'ui-monospace, "SF Mono", Consolas, "Courier New", monospace' },
    montserrat: { label: "Montserrat", stack: `Montserrat, Inter, ${SYS_FALLBACK}`, web: "Montserrat", gf: "Montserrat:wght@400..700" },
    poppins: { label: "Poppins", stack: `Poppins, Inter, ${SYS_FALLBACK}`, web: "Poppins", gf: "Poppins:wght@400;500;600;700" },
  };
  const TR_NAMES = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" };
  const ACCENTS = {
    purple: "#6d5ce8", blue: "#2f6fed", green: "#17a34a", orange: "#ea6a12",
    pink: "#d9367f", red: "#dc2626", teal: "#0d9488", amber: "#d97706",
  };
  const ICON_COLORS = {
    gray: "#8a8a8a", white: "#ffffff", black: "#1f1f1f", red: "#ff0033",
    blue: "#2f6fed", green: "#17a34a", orange: "#ea6a12", purple: "#8b5cf6",
  };
  const isHex = (x) => /^#[0-9a-f]{6}$/i.test(String(x || ""));
  const accentHex = (a) => ACCENTS[a] || (isHex(a) ? a : ACCENTS.purple);
  const iconHex = (a) => ICON_COLORS[a] || (isHex(a) ? a : ICON_COLORS.gray);
  const GLOW_COLORS = {
    violet: "#8b7cff", blue: "#4da3ff", cyan: "#22d3ee", mint: "#34d399",
    pink: "#ff7ac6", rose: "#ff6b8b", amber: "#ffb454", white: "#e8eaff",
  };
  const GLOW_STYLES = [["drift", "gsDrift"], ["breath", "gsBreath"], ["orbit", "gsOrbit"], ["wave", "gsWave"], ["spectrum", "gsSpec"]];
  const GLOW_HOT = "#ff4d5e"; // yuklama oshganda podsvetka shu rangga qarab mayin siljiydi
  const glowHex = (a) => GLOW_COLORS[a] || (isHex(a) ? a : GLOW_COLORS.violet);
  function hueShift(hex, deg) {
    const n = parseInt(hex.slice(1), 16);
    let r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + deg + 360) % 360;
    const l = (mx + mn) / 2, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r1, g1, b1] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
    return "#" + to(r1) + to(g1) + to(b1);
  }
  const lumOf = (hex) => { const n = parseInt(hex.slice(1), 16); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function mixHex(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
    return "#" + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("");
  }
  const PANEL_DEF = { w: 440, h: 640 };
  const PANEL_MIN = { w: 300, h: 380 };
  function contrastFg(hex) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const L = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    return L > 0.5 ? "#1a1a1a" : "#ffffff";
  }
  const NS = "http://www.w3.org/2000/svg";

  // ---------- Tillar ----------
  const LANGS = ["uz", "ru", "en"];
  const LANG_NAMES = { uz: "o'zbek tili (lotin yozuvi)", ru: "русский язык", en: "English" };
  const I18N = {
    uz: {
      tabSummary: "Xulosa", tabQa: "Savol", tabText: "Matn",
      genSummary: "Xulosa yaratish", regen: "Qayta yaratish",
      summaryEmpty: "Videoning qisqa mazmuni va asosiy fikrlarini oling.",
      qaEmpty: "Video haqida istalgan savol bering. Atama yoki voqea tushunarsiz bo'lsa, izohlab beraman.",
      askPh: "Savol yozing…", loadingSub: "Subtitr yuklanmoqda…", noVideo: "Videoni oching.",
      waitSummary: "Xulosa tayyorlanmoqda…", waitAnswer: "Javob tayyorlanmoqda…",
      sources: "Manbalar", noKey: "API kalit kiritilmagan. Sozlamalarni ochish →", close: "Yopish", sec: "s",
      errNoCaps: "Bu videoda subtitr topilmadi",
      errEmptyResp: "Subtitr yuklanmadi (YouTube bo'sh javob qaytardi)",
      errFail: "Subtitrni olishda xato", errDom: "Transkript paneli orqali ham olinmadi",
      errEmpty: "Subtitr bo'sh",
      errQuotaDay: "Kunlik limit tugadi. Limit Tinch okeani vaqti bilan yarim tunda yangilanadi (Toshkent vaqti bilan taxminan 12:00–13:00). Zaxira model qo'shish uchun API sozlamalarini oching.",
      errQuotaMin: "Daqiqalik limit tugadi. Taxminan {n} soniyadan so'ng qayta urinib ko'ring.",
      errQuotaZero: "Bu model bepul darajada mavjud emas. API sozlamalarida boshqa model tanlang.",
      sTitle: "Sozlamalar", sMode: "Rejim", sLang: "Til", sPlace: "Tugma joylashuvi",
      placeClassic: "Klassik (sahifa burchagi)", sOpacity: "Tugma shaffofligi",
      sSearch: "Internet qidiruvi", sSearchHint: "Savolga tashqi ma'lumot qo'shadi, lekin limitni tezroq sarflaydi.",
      sKey: "Qo'shimcha sozlamalar (model, kalit) →", lightT: "Kunduzgi rejim", darkT: "Tungi rejim",
      settings: "Sozlamalar", back: "Orqaga", searchOn: "Internet qidiruvi yoqilgan", searchOff: "Internet qidiruvi o'chirilgan",
      pTL: "Chap tepa", pTR: "O'ng tepa", pBL: "Chap past", pBR: "O'ng past",
      m_precise: "Aniq", waitAnalysis: "Video chuqur tahlil qilinmoqda", sIcon: "Ikonka rangi",
      sAnim: "Animatsiyalar", sAnimHint: "Ochilish/yopilish, yuklanish va xabar animatsiyalari.",
      fontCyr: "Tanlangan shriftda kirill harflari bo'lmasa, ular Inter shrifti bilan chiziladi.", customColor: "Boshqa rang",
      m_fast: "Tez", m_short: "Qisqa", m_broad: "Keng", m_long: "Uzun", m_detailed: "Batafsil",
      trOrig: "Asl", trProgress: "Tarjima qilinmoqda {i}/{n}…", trWarn: "Tarjima taxminan {n} ta so'rov sarflaydi.", trRetry: "Qayta urinish",
      sFontFam: "Shrift turi", fontNoLoad: "Bu shrift yuklanmadi (YouTube cheklovi bo'lishi mumkin), tizim shrifti ishlatilmoqda.",
      sSize: "Tugma o'lchami",
      sStyle: "Ko'rinish uslubi", styleMin: "Minimal", styleGlass: "Shisha", styleCompact: "Ixcham",
      sAccent: "Tugmalar rangi", sFont: "Matn o'lchami", sPerf: "Limit rejimi",
      perfEco: "Tejamkor", perfBal: "Muvozanat", perfBest: "Sifatli",
      perfHint: "Tejamkor: kam so'rov, avval kichik model, javoblar qisqaroq. Sifatli: asosiy model va to'liqroq javob, lekin limit tezroq tugaydi.",
      waitQuota: "limit tufayli {n} s kutilmoqda…", copy: "Nusxalash", clearChat: "Suhbatni tozalash",
      q1: "Videoning asosiy g'oyasi nima?", q2: "Hozirgi joyni tushuntir", q3: "Murakkab atamalarni tushuntir", q4: "Asosiy faktlar va raqamlar",
      reconn: "Qayta ulanilmoqda", stopT: "To'xtatish", waitFix: "Tarjima aniqlashtirilmoqda…",
      sVision: "Video kadrini ko'rish", sVisionHint: "Savol bilan birga videoning joriy kadrini AI'ga ko'rsatadi (slayd, kod, jadval, ekrandagi matnni tushunish uchun).",
      visionOn: "Kadrni ko'rish yoqilgan (AI joriy ekranni ko'radi)", visionOff: "Kadrni ko'rish o'chirilgan",
      noCapsBanner: "Bu videoda subtitr topilmadi — Gemini ochiq YouTube videosini to'g'ridan-to'g'ri (video+audio+kadr) tahlil qilishga harakat qiladi.",
      regenMsg: "Javobni qayta yaratish", editMsg: "Savolni tahrirlash",
      trackPick: "Subtitr tili", trackAuto: "Avto", retrySub: "Qayta urinish",
      sUpdate: "Yangilanishlar", checkUpd: "Tekshirish", checkingUpd: "Tekshirilmoqda…",
      updFound: "Yangi versiya: v{v}", updNone: "Eng so'nggi versiya (v{v})", updNow: "Yangilash",
      updOpenGh: "GitHub", updErr: "Yangilanishni tekshirib bo'lmadi",
      updPrivate: "GitHub repo yopiq (private). Avto-yangilash uchun uni Public qiling.",
      updHintUs: "Tampermonkey'da «Yangilash» tugmasi 1-bosishda yangi skriptni o'rnatadi.",
      updHintExt: "Chrome/Yandex kengaytma rejimida «Yangilash» yangi .zip arxivni yuklab oladi — uni ochib, kengaytmalar sahifasida ↻ bosing.",
      updAuto: "Yangi", updShortOk: "Eng so'nggi",
      genAiSub: "AI subtitr yaratish (Gemini)", genAiSubCont: "Davomini yaratish", genAiSubBusy: "AI video audioni matnga aylantirmoqda…",
      aiSubBadge: "AI subtitr", aiSubErr: "AI subtitr yaratib bo'lmadi (ochiq YouTube videosi va Gemini API kaliti kerak).", aiSubSaved: "AI subtitr yaratildi va saqlandi", aiSubEmpty: "Subtitr qatorlari ajratilmadi",
      quickModel: "Tez model tanlash", usageDay: "Bugun", tokShort: "tok", reqShort: "so'rov",
      customPrompts: "Shaxsiy promptlar", userStyleLbl: "Shaxsiy AI uslubi", userStylePh: "Masalan: dasturchi darajasida, qisqa bulletlarda javob ber…",
      presetAdd: "Qo'shish", presetNamePh: "Tugma nomi", presetTextPh: "AI uchun tayyor so'rov matni…", presetDel: "O'chirish", presetsBtn: "Shablonlar",
      cropFrame: "Video qismini qirqib olish (kod/slayd)", cropHint: "Video ustida kerakli sohani belgilang · Esc — bekor", cropDone: "Qirqim biriktirildi", cropCancel: "Bekor qilindi",
      bmAdd: "Joriy vaqtni belgilash", bmSaved: "Eslatmaga saqlandi", bmNotePh: "Qisqa izoh (ixtiyoriy)…", bmEmpty: "Bu videoda hali belgi yo'q.", bmTitle: "Belgilar", bmDel: "O'chirish",
      libTitle: "Kutubxona", libSearchPh: "Video, xulosa yoki belgi qidirish…", libEmpty: "Hali saqlangan videolar yo'q.", libOpen: "Ochish", libDel: "O'chirish", libExpAll: "Eksport (.md)", libSum: "Xulosa", libQa: "savol", libBm: "belgi",
      pinVid: "Solishtirishga pin qilish", unpinVid: "Pindan olish", pinAdded: "Solishtirish uchun pin qilindi", pinRemoved: "Pindan olindi", pinMaxVids: "Ko'pi bilan 3 ta video pin qilinadi",
      pinCompare: "Solishtir", pinBarLbl: "Ulangan:", pinNeedSum: "Avval videoning xulosasini yarating (yoki subtitr yuklansin)", pinCompareQ: "Joriy videoni pin qilingan oldingi video(lar) bilan batafsil solishtir: asosiy farqlar, o'xshashliklar, qaysi biri aniqroq va foydaliroq?",
      capLookup: "Subtitrda so'zni bosib tarjima qilish", capLookupHint: "Video ustidagi subtitrda istalgan so'zni bossangiz, video pauza bo'lib tarjima va talaffuzi chiqadi.",
      wordLoading: "Tarjima qilinmoqda…", wordSpeak: "Talaffuz", wordErr: "Tarjima qilib bo'lmadi",
      voiceStart: "Ovozli savol (mikrofon)", voiceStop: "Tinglashni to'xtatish", voiceNoSup: "Bu brauzerda ovozli kiritish qo'llab-quvvatlanmaydi", voiceErr: "Mikrofon xatosi",
      ttsPlay: "Ovozda o'qib berish", ttsStop: "O'qishni to'xtatish",
      sSponsor: "SponsorBlock (reklama o'tkazish)", sbAuto: "Avto o'tkazish", sbHint: "Videodagi homiy reklamalari va keraksiz kirishlarni avtomatik o'tkazib yuboradi.",
      sbSkipped: "{cat} o'tkazildi (+{s}s)", sbUndo: "Qaytarish", sbSkipBtn: "{cat} ni o'tkazish →",
      sbSponsor: "Reklama", sbSelfpromo: "O'z reklamasi", sbIntro: "Kirish", sbOutro: "Xayrlashuv", sbInteraction: "Like/obuna",
      tabAnalyze: "Tahlil", anMusic: "Qo'shiq", anDeep: "Chuqur", anScore: "Baho",
      genAnMusic: "Qo'shiqni chuqur tahlil qilish", genAnDeep: "Videoni chuqur tahlil qilish", genAnScore: "Tuzilma va baho kartasi",
      emptyAnMusic: "Qo'shiqning yashirin ma'nosi, metaforalari, sleng lug'ati, tuzilmasi hamda so'zma-so'z + badiiy tarjimasini oling.",
      emptyAnDeep: "Spikerning maqsadi, argumentlar kuchi, ritorika/manipulyatsiya, qarshi dalillar va vizual-audio ohangni chuqur tahlil qiling.",
      emptyAnScore: "Videoning turi, kayfiyati, murakkabligi, ishonchlilik bahosi va kuchli/zaif tomonlarini kartochkalar shaklida ko'ring.",
      musicDetected: "Qo'shiq aniqlandi", findLyrics: "Qo'shiq matni (LRCLIB)", findingLyrics: "Qo'shiq matni qidirilmoqda…",
      lyricsFoundLrc: "Sinxron qo'shiq matni topildi (LRCLIB)", lyricsNotFound: "LRCLIB'da topilmadi — Gemini audio orqali yaratilmoqda…",
      lyricsBadge: "Sinxron Lyrics", capKaraoke: "Karaoke", expLrc: ".LRC", expSrt: ".SRT",
      aiSubAutoCont: "To'liq video (avto-davom)", aiSubProg: "Yaratilmoqda ({n} qator · {t} gacha)…",
      galActive: "Faol", galPreview: "Ko'rib chiqish:", galApply: "Qo'llash", galCancel: "Bekor qilish", galReset: "Standart",
      galSaved: "Uslub qo'llandi", galReverted: "Avvalgi uslub tiklandi", galResetOk: "Tashqi ko'rinish standartga qaytarildi",
      galSaveErr: "Saqlashda xato — avvalgi uslub saqlandi", galHint: "Kartochkani bosib jonli ko'rib chiqing, so'ng «Qo'llash» bosing.",
      sEffects: "Vizual effektlar", effAuto: "Avto", effReduced: "Yengil", sMotion: "Harakat", motSys: "Tizim", motReduced: "Kamaytirilgan",
      accentPreset: "Uslub rangi", cmdTitle: "Tezkor buyruqlar", cmdPh: "Buyruq yoki uslub qidirish… (Alt+K)", cmdEmpty: "Mos buyruq topilmadi",
      cmdStylePrefix: "Uslub:", splitTrTitle: "Matn / Lyrics",
      heroVideo: "Video yordamchi", heroSong: "Qo'shiq studiyasi", heroQuickSum: "Tezkor xulosa", heroQuickLyrics: "Qo'shiq matni",
      heroSubOk: "Subtitr tayyor", heroSubNone: "Subtitr yo'q · AI audio", moreTools: "Qo'shimcha vositalar",
      lrcSearchPh: "Ijrochi — Qo'shiq nomi (tahrirlash mumkin)…", lrcSearchGo: "Topish",
      aiSubBi: "2-til (Original + Tarjima) ko'rinishida yaratish", styleStudio: "Jonli uslublar studiyasi (16 ta dizayn)",
      refDeep: "Chuqurroq", refShort: "Qisqaroq", refTable: "Jadval qil", refOther: "Boshqa modelda", resetCdBtn: "Limit blokini tozalash",
      refDeepP: "Oldingi javobni yanada chuqurroq, aniq misollar, sabab-oqibatlar va [mm:ss] dalillar bilan kengaytirib ber.",
      refShortP: "Oldingi javobni eng muhim 3-5 qisqa tezisga siqib ber, ortiqcha so'zlarsiz.",
      refTableP: "Oldingi javobdagi asosiy faktlar va nuqtalarni o'qishli Markdown jadvali ko'rinishida tartibla.",
      studioTitle: "Jonli uslublar studiyasi", studioGallery: "Galereya", studioLive: "Jonli ko'rish", studioPrev: "Oldingi uslub", studioNext: "Keyingi uslub",
      exportCfg: "Eksport (.json)", importCfg: "Import (.json)", sBackup: "Sozlamalar zaxirasi",
      cfgExported: "Sozlamalar eksport qilindi", cfgImported: "Sozlamalar yuklandi", cfgBad: "Noto'g'ri JSON fayl",
      saveSend: "Saqlash va yuborish",
      smSummary: "Xulosa", smChapters: "Boblar", smFact: "Fakt-chek", smStudy: "Konspekt",
      genChapters: "Boblarga ajratish", genFact: "Faktlarni tekshirish", genStudy: "Konspekt va test yaratish",
      emptyChapters: "Videoni AI yordamida mantiqiy boblarga va bosiladigan vaqt belgilariga ajrating.",
      emptyFact: "Videodagi asosiy da'vo, raqam va faktlarni internet manbalari orqali tekshiring.",
      emptyStudy: "Dars yoki foydali videodan tayyor konspekt, atamalar lug'ati va test savollarini oling.",
      commentsOn: "Izohlar tahlili yoqilgan (top izohlar savolga qo'shiladi)", commentsOff: "YouTube izohlarini ham tahlilga qo'shish",
      commentsNone: "Izohlar topilmadi (video ostiga bir oz pastga suring)", qComments: "Izohlarda odamlar nima deyishyapti?", waitComments: "Izohlar yuklanmoqda…",
      pinFrame: "Joriy kadrni savolga biriktirish (4 tagacha)", pinMax: "Ko'pi bilan 4 ta kadr biriktirish mumkin", pinFail: "Kadrni olib bo'lmadi",
      exportMd: "Markdown (.md) yuklab olish",
      trSearchPh: "Matndan qidirish…", trFollow: "Video bilan birga borish",
      capMode: "Video ustida subtitr", capOff: "O'chiq", capOrig: "Asl", capTr: "Tarjima", capBi: "Ikki til", capHint: "Subtitrni to'g'ridan-to'g'ri video pleyer ustida ko'rsatadi.",
      gSub: "Subtitrlar", subKey: "Subtitrni yoqish / o'chirish", subLangLbl: "Subtitr tili", subLangAuto: "Avto",
      capPillOn: "Videoda yarimshaffof til kapsulasi", capPillHint: "Subtitr yoqilganda video tepasida til almashtiruvchi shaffof kapsula chiqadi.",
      capStyleLbl: "Subtitr dizayni", csGlass: "Shisha", csDark: "Qorong'i", csOutline: "Fonsiz", csCinema: "Kino", csLight: "Yorug'",
      capFsLbl: "Shrift o'lchami", capFontLbl: "Subtitr shrifti", capBoldLbl: "Qalin matn (Bold)", capColorLbl: "Matn rangi",
      capBgOpLbl: "Fon shaffofligi", capBottomLbl: "Pastdan balandlik", capMaxWLbl: "Maksimal kenglik",
      capLinesLbl: "Maksimal qatorlar", capLinesAll: "Hammasi", capDesignReset: "Subtitr dizaynini asl holga qaytarish",
      subOnToast: "Subtitr yoqildi", subOffToast: "Subtitr o'chirildi",
      szCompact: "Ixcham", szMedium: "O'rta", szWide: "Keng", szLarge: "Katta",
      stThinking: "fikrlamoqda…", stFallback: "ga o'tildi…", stFastRetry: "tezkor rejim…",
      selExplain: "Tushuntir", selPrompt: "Shu parchani tushuntir",
      chSpeed: "Kanal tezligini eslab qolish", chSpeedHint: "Har bir kanal uchun oxirgi tanlangan tezlikni avtomatik eslab qoladi.",
      spLoop: "A–B takrorlash (Loop)", loopSetA: "A nuqta belgilandi", loopSetB: "A–B takrorlash yoqildi", loopOff: "Takrorlash o'chirildi", loopTip: "A–B takrorlash (1: A nuqta, 2: B nuqta, 3: o'chirish)",
      spLook: "Tablo ko'rinishi", hmFull: "To'liq", hmMini: "Ixcham", hmPill: "Faqat tezlik",
      hsGlass: "Shisha", hsLight: "Yorug'", hsSolid: "Rangli", hsText: "Matn", hsNeon: "Neon",
      spSize: "Tablo o'lchami", spFs: "Raqam shrifti o'lchami", spFont: "Tablo shrifti", spFontDef: "Standart", spXs: "Ko'paytirish belgisi", spDec: "Kasr ajratgich",
      animOff: "O'chiq", animSoft: "Yumshoq", animFull: "To'liq",
      obTitle: "Bir marta ulang, keyin o'zi ishlaydi", obSub: "YT Assistant Google'ning bepul AI xizmatidan foydalanadi. Buning uchun shaxsiy «kalit» kerak: olish taxminan 1 daqiqa, bepul, bank kartasi kerak emas.",
      obS1: "Google AI Studio'ni oching va Google hisobingiz bilan kiring", obOpen: "Google AI Studio'ni ochish",
      obS2: "«Create API key» (Kalit yaratish) tugmasini bosing, so'ng kalit yonidagi nusxa belgisini (Copy) bosing",
      obS3: "Nusxalangan kalitni shu yerga qo'ying", obPh: "Kalitni shu yerga qo'ying (Ctrl+V)", obPaste: "Nusxadan qo'yish",
      obCheck: "Tekshirilmoqda…", obOk: "Ulandi! Endi savol bering.", obCtrlV: "Brauzer nusxa buferiga ruxsat bermadi: maydonni bosib, Ctrl+V bosing.",
      obBad: "Kalit noto'g'ri ko'rinadi. Uni to'liq nusxalab, qayta qo'ying (odatda «AIza…» bilan boshlanadi).",
      obRegion: "Google bu hududda bepul AI xizmatini bermayotgan bo'lishi mumkin. VPN yoqib, qayta urinib ko'ring.",
      obNet: "Internetga ulanib bo'lmadi. Ulanishni tekshirib, qayta urinib ko'ring.", obOther: "Tekshirib bo'lmadi:",
      obWhy: "Nega kalit kerak va bu xavfsizmi?", obWhyText: "Kalit — Google AI xizmatiga shaxsiy kirish kodingiz. U faqat shu kompyuteringizdagi brauzerda saqlanadi va faqat Google'ga yuboriladi. Bepul limit sizning hisobingizdan hisoblanadi. Uni hech kimga bermang.",
      obCancel: "Bekor qilish",
      connTitle: "Ulanish", connKey: "Shaxsiy Gemini kaliti ulangan", connAlt: "Muqobil AI provayder ulangan", connNone: "Ulanmagan", connChange: "Shaxsiy kalitni ulash / almashtirish",
      gUi: "Interfeys", gBtn: "Tugma (ikonka)", gBot: "Chatbot", gVid: "Video boshqaruv paneli", sumOff: "O'chiq", sumSearchOn: "qidiruv yoqiq", sumSearchOff: "qidiruvsiz",
      spPanel: "Panel", spKeys: "Tugmalar va qiymatlar", spPos: "Panel joylashuvi (video ichida)", spPosHint: "Panelni video ustida sudrab ham ko'chirish mumkin.", spPosReset: "Asl joyiga qaytarish",
      spColor: "Panel rangi", spColorAuto: "Avto (asosiy rang)", cDefMode: "Javob rejimi", sumSoftNote: "yumshoq",
      mh_fast: "Tez: 1-3 jumlada bevosita javob", mh_precise: "Aniq: javob + dalil [mm:ss], Aytilgan/Xulosa", mh_broad: "Keng: voqea hikoyasi, kontekst bilan", mh_detailed: "Batafsil: xronologiya, shaxslar, faktlar, yashirin ma'no",
      gStyle: "Dinamik effekt", gsDrift: "Suzish", gsBreath: "Nafas", gsOrbit: "Aylanish", gsWave: "To'lqin", gsSpec: "Kamalak",
      sSpeed: "Video tezligi", spHud: "Suzuvchi tezlik tabloi", spHudHint: "Video ustida surib qo'yiladigan tablo.",
      spStep: "Qadam", spUp: "Tezlikni oshirish", spDown: "Tezlikni kamaytirish", spPreset: "Doimiy tezlik", spNormal: "Normal tezlik (1×)",
      spFwd: "Oldinga o'tkazish", spBack: "Orqaga o'tkazish",
      keyHint: "Maydonni bosib, so'ng kerakli tugmani bosing. Backspace: tozalash, Esc: bekor.", keyPress: "Tugmani bosing…", keyNone: "Tanlanmagan", keyClear: "Tozalash",
      hudTitle: "Tezlik", hudEdit: "Sozlash", hudMin: "Kichraytirish", hudHide: "Yopish", hudNormal: "Normal",
      sGlow: "Podsvetka", glowHint: "Interfeys atrofida mayin yorug'lik.",
      gMode: "Podsvetka rejimi", gStatic: "Statik", gDynamic: "Dinamik",
      gDynHint: "Dinamik: bot o'ylayotganda yuklamaga qarab asta qizaradi, tinch holatda sekin suzib turadi. Statik: doimiy bir xil mayin yorug'lik.",
      gColor: "Podsvetka rangi", gLevel: "Yorqinlik",
      sPanel: "Interfeys o'lchami", pW: "Kenglik", pH: "Balandlik", pReset: "Asl o'lchamga qaytarish", resizeT: "O'lchamni o'zgartirish (ikki marta bosing: asl o'lcham)",
    },
    ru: {
      tabSummary: "Саммари", tabQa: "Вопросы", tabText: "Текст",
      genSummary: "Создать саммари", regen: "Создать заново",
      summaryEmpty: "Получите краткое содержание видео и основные мысли.",
      qaEmpty: "Задайте любой вопрос о видео. Если термин или событие непонятны, я объясню.",
      askPh: "Напишите вопрос…", loadingSub: "Загружаются субтитры…", noVideo: "Откройте видео.",
      waitSummary: "Готовлю саммари…", waitAnswer: "Готовлю ответ…",
      sources: "Источники", noKey: "API-ключ не указан. Открыть настройки →", close: "Закрыть", sec: "с",
      errNoCaps: "У видео не найдены субтитры",
      errEmptyResp: "Субтитры не загрузились (YouTube вернул пустой ответ)",
      errFail: "Ошибка получения субтитров", errDom: "Не удалось получить и через панель транскрипта",
      errEmpty: "Субтитры пусты",
      errQuotaDay: "Дневной лимит исчерпан. Лимит обновляется в полночь по тихоокеанскому времени (около 12:00–13:00 по Ташкенту). Чтобы добавить запасную модель, откройте настройки API.",
      errQuotaMin: "Минутный лимит исчерпан. Повторите примерно через {n} с.",
      errQuotaZero: "Эта модель недоступна на бесплатном уровне. Выберите другую модель в настройках API.",
      sTitle: "Настройки", sMode: "Режим", sLang: "Язык", sPlace: "Положение кнопки",
      placeClassic: "Классическое (угол страницы)", sOpacity: "Прозрачность кнопки",
      sSearch: "Поиск в интернете", sSearchHint: "Добавляет внешнюю информацию к ответу, но быстрее расходует лимит.",
      sKey: "API-ключ и модели →", lightT: "Дневной режим", darkT: "Ночной режим",
      settings: "Настройки", back: "Назад", searchOn: "Поиск в интернете включён", searchOff: "Поиск в интернете выключен",
      pTL: "Слева сверху", pTR: "Справа сверху", pBL: "Слева снизу", pBR: "Справа снизу",
      m_precise: "Точно", waitAnalysis: "Глубокий анализ видео", sIcon: "Цвет значка",
      sAnim: "Анимации", sAnimHint: "Анимации открытия/закрытия, загрузки и сообщений.",
      fontCyr: "Если в выбранном шрифте нет кириллицы, эти буквы рисуются шрифтом Inter.", customColor: "Свой цвет",
      m_fast: "Быстро", m_short: "Кратко", m_broad: "Развёрнуто", m_long: "Длинно", m_detailed: "Подробно",
      trOrig: "Оригинал", trProgress: "Перевожу {i}/{n}…", trWarn: "Перевод потратит примерно {n} запросов.", trRetry: "Повторить",
      sFontFam: "Шрифт", fontNoLoad: "Этот шрифт не загрузился (возможно, ограничение YouTube), используется системный.",
      sSize: "Размер кнопки",
      sStyle: "Стиль оформления", styleMin: "Минимал", styleGlass: "Стекло", styleCompact: "Компакт",
      sAccent: "Цвет кнопок", sFont: "Размер текста", sPerf: "Режим лимита",
      perfEco: "Экономный", perfBal: "Баланс", perfBest: "Качество",
      perfHint: "Экономный: меньше запросов, сначала малая модель, ответы короче. Качество: основная модель и полные ответы, но лимит расходуется быстрее.",
      waitQuota: "из-за лимита ждём {n} с…", copy: "Копировать", clearChat: "Очистить чат",
      q1: "В чём главная идея видео?", q2: "Объясни этот момент", q3: "Объясни сложные термины", q4: "Главные факты и цифры",
      reconn: "Переподключение", stopT: "Остановить", waitFix: "Уточняю перевод…",
      sVision: "Зрение (кадр видео)", sVisionHint: "Отправляет текущий кадр видео вместе с вопросом (для слайдов, кода, графиков и текста на экране).",
      visionOn: "Зрение включено (ИИ видит текущий кадр)", visionOff: "Зрение выключено",
      noCapsBanner: "Субтитры не найдены — Gemini попробует проанализировать видео напрямую (видео+аудио+кадр).",
      regenMsg: "Перегенерировать ответ", editMsg: "Редактировать вопрос",
      trackPick: "Язык субтитров", trackAuto: "Авто", retrySub: "Повторить",
      sUpdate: "Обновления", checkUpd: "Проверить", checkingUpd: "Проверка…",
      updFound: "Доступна версия: v{v}", updNone: "Последняя версия (v{v})", updNow: "Обновить",
      updOpenGh: "GitHub", updErr: "Не удалось проверить обновления",
      updPrivate: "GitHub-репозиторий закрыт (private). Сделайте его Public для автообновления.",
      updHintUs: "В Tampermonkey кнопка «Обновить» открывает установку новой версии в 1 клик.",
      updHintExt: "В режиме расширения Chrome/Яндекс скачивается новый .zip — обновите папку и нажмите ↻.",
      updAuto: "Новая", updShortOk: "Актуально",
      genAiSub: "Создать AI-субтитры (Gemini)", genAiSubCont: "Продолжить субтитры", genAiSubBusy: "ИИ распознаёт аудио видео…",
      aiSubBadge: "AI-субтитры", aiSubErr: "Не удалось создать AI-субтитры (нужно открытое видео YouTube и ключ Gemini).", aiSubSaved: "AI-субтитры созданы и сохранены", aiSubEmpty: "Строки субтитров не распознаны",
      quickModel: "Быстрый выбор модели", usageDay: "Сегодня", tokShort: "ток", reqShort: "запр",
      customPrompts: "Свои промпты", userStyleLbl: "Личный стиль ИИ", userStylePh: "Например: объясняй как для разработчика, кратко по пунктам…",
      presetAdd: "Добавить", presetNamePh: "Название кнопки", presetTextPh: "Текст готового запроса…", presetDel: "Удалить", presetsBtn: "Шаблоны",
      cropFrame: "Вырезать область видео (код/слайд)", cropHint: "Выделите область на видео · Esc — отмена", cropDone: "Фрагмент прикреплён", cropCancel: "Отменено",
      bmAdd: "Закладка на текущий момент", bmSaved: "Сохранено в закладки", bmNotePh: "Короткая заметка (необязательно)…", bmEmpty: "В этом видео пока нет закладок.", bmTitle: "Закладки", bmDel: "Удалить",
      libTitle: "Библиотека", libSearchPh: "Поиск видео, саммари и закладок…", libEmpty: "Сохранённых видео пока нет.", libOpen: "Открыть", libDel: "Удалить", libExpAll: "Экспорт (.md)", libSum: "Саммари", libQa: "вопр.", libBm: "закл.",
      pinVid: "Закрепить для сравнения", unpinVid: "Открепить", pinAdded: "Закреплено для сравнения", pinRemoved: "Откреплено", pinMaxVids: "Максимум 3 видео для сравнения",
      pinCompare: "Сравнить", pinBarLbl: "Сравнение:", pinNeedSum: "Сначала создайте саммари или дождитесь субтитров", pinCompareQ: "Подробно сравни текущее видео с закреплённым(и) видео: главные отличия, сходства, что точнее и полезнее?",
      capLookup: "Перевод слова по клику в субтитрах", capLookupHint: "Нажмите на любое слово в субтитрах на видео — воспроизведение встанет на паузу и появится перевод с произношением.",
      wordLoading: "Перевожу…", wordSpeak: "Произнести", wordErr: "Не удалось перевести",
      voiceStart: "Голосовой вопрос (микрофон)", voiceStop: "Остановить запись", voiceNoSup: "Голосовой ввод не поддерживается в этом браузере", voiceErr: "Ошибка микрофона",
      ttsPlay: "Озвучить ответ", ttsStop: "Остановить озвучку",
      sSponsor: "SponsorBlock (пропуск рекламы)", sbAuto: "Автопропуск", sbHint: "Автоматически пропускает спонсорские вставки, интро и призывы подписаться.",
      sbSkipped: "Пропущено: {cat} (+{s}с)", sbUndo: "Вернуть", sbSkipBtn: "Пропустить: {cat} →",
      sbSponsor: "Реклама", sbSelfpromo: "Самореклама", sbIntro: "Интро", sbOutro: "Концовка", sbInteraction: "Лайк/подписка",
      tabAnalyze: "Анализ", anMusic: "Песня", anDeep: "Глубокий", anScore: "Оценка",
      genAnMusic: "Глубокий разбор песни", genAnDeep: "Глубокий анализ видео", genAnScore: "Карта структуры и оценки",
      emptyAnMusic: "Скрытый смысл, метафоры, словарь сленга, музыкальная структура и дословный + художественный перевод.",
      emptyAnDeep: "Цель автора, сила аргументов, риторика/манипуляции, контраргументы и аудиовизуальный разбор.",
      emptyAnScore: "Тип контента, тон, сложность, оценка глубины и сильные/слабые стороны в наглядных карточках.",
      musicDetected: "Обнаружена песня", findLyrics: "Текст песни (LRCLIB)", findingLyrics: "Поиск текста песни…",
      lyricsFoundLrc: "Найден синхронный текст (LRCLIB)", lyricsNotFound: "Нет в LRCLIB — создаю через Gemini…",
      lyricsBadge: "Синхр. текст", capKaraoke: "Караоке", expLrc: ".LRC", expSrt: ".SRT",
      aiSubAutoCont: "Всё видео (авто-продолжение)", aiSubProg: "Создание ({n} строк · до {t})…",
      galActive: "Активен", galPreview: "Предпросмотр:", galApply: "Применить", galCancel: "Отмена", galReset: "Сброс",
      galSaved: "Стиль применён", galReverted: "Предыдущий стиль восстановлен", galResetOk: "Оформление сброшено к стандарту",
      galSaveErr: "Ошибка сохранения — восстановлен прежний стиль", galHint: "Нажмите карточку для предпросмотра, затем «Применить».",
      sEffects: "Эффекты", effAuto: "Авто", effReduced: "Лёгкий", sMotion: "Анимация", motSys: "Система", motReduced: "Минимум",
      accentPreset: "Цвет стиля", cmdTitle: "Быстрые команды", cmdPh: "Поиск команды или стиля… (Alt+K)", cmdEmpty: "Команды не найдены",
      cmdStylePrefix: "Стиль:", splitTrTitle: "Текст / Lyrics",
      heroVideo: "Ассистент видео", heroSong: "Студия песни", heroQuickSum: "Быстрое саммари", heroQuickLyrics: "Текст песни",
      heroSubOk: "Субтитры готовы", heroSubNone: "Без субтитров · AI аудио", moreTools: "Ещё инструменты",
      lrcSearchPh: "Исполнитель — Название песни (можно править)…", lrcSearchGo: "Найти",
      aiSubBi: "Создать в 2 строках (Оригинал + Перевод)", styleStudio: "Живая студия стилей (16 дизайнов)",
      refDeep: "Глубже", refShort: "Короче", refTable: "В таблицу", refOther: "Другой моделью", resetCdBtn: "Сбросить блок лимита",
      refDeepP: "Раскрой предыдущий ответ глубже: добавь конкретные примеры, причинно-следственные связи и таймкоды [mm:ss].",
      refShortP: "Сожми предыдущий ответ до 3-5 самых важных коротких тезисов без воды.",
      refTableP: "Оформи ключевые факты из предыдущего ответа в виде аккуратной Markdown-таблицы.",
      studioTitle: "Живая студия стилей", studioGallery: "Галерея", studioLive: "Живой просмотр", studioPrev: "Предыдущий стиль", studioNext: "Следующий стиль",
      exportCfg: "Экспорт (.json)", importCfg: "Импорт (.json)", sBackup: "Резервная копия настроек",
      cfgExported: "Настройки экспортированы", cfgImported: "Настройки загружены", cfgBad: "Неверный JSON-файл",
      saveSend: "Сохранить и отправить",
      smSummary: "Саммари", smChapters: "Главы", smFact: "Фактчек", smStudy: "Конспект",
      genChapters: "Разбить на главы", genFact: "Проверить факты", genStudy: "Создать конспект и тест",
      emptyChapters: "Разбейте видео на логические главы с кликабельными метками времени.",
      emptyFact: "Проверьте главные утверждения, цифры и факты из видео через поиск в интернете.",
      emptyStudy: "Получите структурированный конспект, словарь терминов и вопросы для самопроверки.",
      commentsOn: "Анализ комментариев включён (топ-комментарии добавляются к вопросу)", commentsOff: "Добавить анализ комментариев YouTube",
      commentsNone: "Комментарии не найдены (прокрутите немного вниз под видео)", qComments: "Что люди пишут в комментариях?", waitComments: "Загружаются комментарии…",
      pinFrame: "Прикрепить текущий кадр к вопросу (до 4)", pinMax: "Можно прикрепить не более 4 кадров", pinFail: "Не удалось захватить кадр",
      exportMd: "Скачать Markdown (.md)",
      trSearchPh: "Поиск по тексту…", trFollow: "Следить за видео",
      capMode: "Субтитры поверх видео", capOff: "Выкл", capOrig: "Оригинал", capTr: "Перевод", capBi: "Два языка", capHint: "Показывает субтитры прямо поверх видеоплеера.",
      gSub: "Субтитры", subKey: "Включить / выключить субтитры", subLangLbl: "Язык субтитров", subLangAuto: "Авто",
      capPillOn: "Полупрозрачная капсула языка на видео", capPillHint: "При включении субтитров поверх видео появляется капсула быстрого выбора языка.",
      capStyleLbl: "Дизайн субтитров", csGlass: "Стекло", csDark: "Тёмный", csOutline: "Без фона", csCinema: "Кино", csLight: "Светлый",
      capFsLbl: "Размер шрифта", capFontLbl: "Шрифт субтитров", capBoldLbl: "Жирный текст", capColorLbl: "Цвет текста",
      capBgOpLbl: "Непрозрачность фона", capBottomLbl: "Высота от низа", capMaxWLbl: "Макс. ширина",
      capLinesLbl: "Макс. строк", capLinesAll: "Все", capDesignReset: "Сбросить дизайн субтитров",
      subOnToast: "Субтитры включены", subOffToast: "Субтитры выключены",
      szCompact: "Компакт", szMedium: "Средний", szWide: "Широкий", szLarge: "Большой",
      stThinking: "думает…", stFallback: "переход…", stFastRetry: "быстрый режим…",
      selExplain: "Объяснить", selPrompt: "Объясни этот фрагмент",
      chSpeed: "Запоминать скорость для канала", chSpeedHint: "Автоматически запоминает выбранную скорость для каждого YouTube-канала.",
      spLoop: "Повтор A–B (Loop)", loopSetA: "Точка A задана", loopSetB: "Повтор A–B включён", loopOff: "Повтор выключен", loopTip: "Повтор A–B (1: точка A, 2: точка B, 3: сброс)",
      spLook: "Вид панели", hmFull: "Полная", hmMini: "Компактная", hmPill: "Только скорость",
      hsGlass: "Стекло", hsLight: "Светлая", hsSolid: "Цветная", hsText: "Текст", hsNeon: "Неон",
      spSize: "Размер панели", spFs: "Размер шрифта цифр", spFont: "Шрифт панели", spFontDef: "Стандартный", spXs: "Знак умножения", spDec: "Десятичный разделитель",
      animOff: "Выкл", animSoft: "Мягкие", animFull: "Полные",
      obTitle: "Подключите один раз, дальше всё само", obSub: "YT Assistant использует бесплатный ИИ-сервис Google. Для этого нужен личный «ключ»: получить его можно примерно за 1 минуту, бесплатно, банковская карта не нужна.",
      obS1: "Откройте Google AI Studio и войдите в свой аккаунт Google", obOpen: "Открыть Google AI Studio",
      obS2: "Нажмите «Create API key» (Создать ключ), затем значок копирования (Copy) рядом с ключом",
      obS3: "Вставьте скопированный ключ сюда", obPh: "Вставьте ключ сюда (Ctrl+V)", obPaste: "Вставить из буфера",
      obCheck: "Проверяю…", obOk: "Подключено! Теперь задайте вопрос.", obCtrlV: "Браузер не дал доступ к буферу обмена: нажмите на поле и нажмите Ctrl+V.",
      obBad: "Ключ выглядит неверным. Скопируйте его полностью и вставьте снова (обычно начинается с «AIza…»).",
      obRegion: "Возможно, Google не предоставляет бесплатный ИИ в этом регионе. Включите VPN и попробуйте снова.",
      obNet: "Не удалось подключиться к интернету. Проверьте соединение и повторите.", obOther: "Не удалось проверить:",
      obWhy: "Зачем нужен ключ и безопасно ли это?", obWhyText: "Ключ — ваш личный код доступа к ИИ-сервису Google. Он хранится только в браузере на этом компьютере и отправляется только в Google. Бесплатный лимит считается по вашему аккаунту. Никому его не передавайте.",
      obCancel: "Отмена",
      connTitle: "Подключение", connKey: "Личный ключ Gemini подключён", connAlt: "Подключён сторонний ИИ-провайдер", connNone: "Не подключено", connChange: "Подключить / сменить личный ключ",
      gUi: "Интерфейс", gBtn: "Кнопка (значок)", gBot: "Чат-бот", gVid: "Панель управления видео", sumOff: "Выкл", sumSearchOn: "поиск вкл", sumSearchOff: "без поиска",
      spPanel: "Панель", spKeys: "Клавиши и значения", spPos: "Положение панели (в видео)", spPosHint: "Панель можно перетащить прямо поверх видео.", spPosReset: "Вернуть на место",
      spColor: "Цвет панели", spColorAuto: "Авто (основной цвет)", cDefMode: "Режим ответа", sumSoftNote: "мягкие",
      mh_fast: "Быстро: ответ в 1-3 предложениях", mh_precise: "Точно: ответ + доказательства [мм:сс]", mh_broad: "Широко: рассказ о событии с контекстом", mh_detailed: "Подробно: хронология, люди, факты, скрытый смысл",
      gStyle: "Динамический эффект", gsDrift: "Дрейф", gsBreath: "Дыхание", gsOrbit: "Орбита", gsWave: "Волна", gsSpec: "Спектр",
      sSpeed: "Скорость видео", spHud: "Плавающая панель скорости", spHudHint: "Панель, которую можно перетаскивать поверх видео.",
      spStep: "Шаг", spUp: "Увеличить скорость", spDown: "Уменьшить скорость", spPreset: "Постоянная скорость", spNormal: "Обычная скорость (1×)",
      spFwd: "Перемотка вперёд", spBack: "Перемотка назад",
      keyHint: "Нажмите на поле, затем нужную клавишу. Backspace: очистить, Esc: отмена.", keyPress: "Нажмите клавишу…", keyNone: "Не задано", keyClear: "Очистить",
      hudTitle: "Скорость", hudEdit: "Настроить", hudMin: "Свернуть", hudHide: "Закрыть", hudNormal: "Обычная",
      sGlow: "Подсветка", glowHint: "Мягкий свет вокруг интерфейса.",
      gMode: "Режим подсветки", gStatic: "Статика", gDynamic: "Динамика",
      gDynHint: "Динамика: пока бот думает, свет плавно краснеет по мере нагрузки, в покое медленно плывёт. Статика: постоянный ровный мягкий свет.",
      gColor: "Цвет подсветки", gLevel: "Яркость",
      sPanel: "Размер интерфейса", pW: "Ширина", pH: "Высота", pReset: "Вернуть исходный размер", resizeT: "Изменить размер (двойной клик: исходный)",
    },
    en: {
      tabSummary: "Summary", tabQa: "Ask", tabText: "Text",
      genSummary: "Create summary", regen: "Regenerate",
      summaryEmpty: "Get a short summary and the key points of the video.",
      qaEmpty: "Ask anything about the video. If a term or event is unclear, I'll explain it.",
      askPh: "Type your question…", loadingSub: "Loading captions…", noVideo: "Open a video.",
      waitSummary: "Preparing summary…", waitAnswer: "Preparing answer…",
      sources: "Sources", noKey: "API key is missing. Open settings →", close: "Close", sec: "s",
      errNoCaps: "No captions found for this video",
      errEmptyResp: "Captions failed to load (YouTube returned an empty response)",
      errFail: "Failed to get captions", errDom: "The transcript panel did not help either",
      errEmpty: "Captions are empty",
      errQuotaDay: "Daily limit reached. It resets at midnight Pacific time (about 12:00–13:00 in Tashkent). Open the API settings to add a backup model.",
      errQuotaMin: "Per-minute limit reached. Try again in about {n} s.",
      errQuotaZero: "This model is not available on the free tier. Pick another model in the API settings.",
      sTitle: "Settings", sMode: "Mode", sLang: "Language", sPlace: "Button position",
      placeClassic: "Classic (page corner)", sOpacity: "Button opacity",
      sSearch: "Web search", sSearchHint: "Adds outside information to answers, but uses up the limit faster.",
      sKey: "API key and models →", lightT: "Light mode", darkT: "Dark mode",
      settings: "Settings", back: "Back", searchOn: "Web search is on", searchOff: "Web search is off",
      pTL: "Top left", pTR: "Top right", pBL: "Bottom left", pBR: "Bottom right",
      m_precise: "Precise", waitAnalysis: "Analyzing the video in depth", sIcon: "Icon color",
      sAnim: "Animations", sAnimHint: "Open/close, loading and message animations.",
      fontCyr: "If the chosen font has no Cyrillic, those letters are drawn with Inter.", customColor: "Custom color",
      m_fast: "Fast", m_short: "Short", m_broad: "Broad", m_long: "Long", m_detailed: "Detailed",
      trOrig: "Original", trProgress: "Translating {i}/{n}…", trWarn: "Translation will use about {n} requests.", trRetry: "Retry",
      sFontFam: "Font", fontNoLoad: "This font did not load (possibly a YouTube restriction); using the system font.",
      sSize: "Button size",
      sStyle: "Style", styleMin: "Minimal", styleGlass: "Glass", styleCompact: "Compact",
      sAccent: "Button color", sFont: "Text size", sPerf: "Limit mode",
      perfEco: "Economy", perfBal: "Balanced", perfBest: "Quality",
      perfHint: "Economy: fewer requests, small model first, shorter answers. Quality: main model and fuller answers, but the limit runs out faster.",
      waitQuota: "waiting {n} s because of the limit…", copy: "Copy", clearChat: "Clear chat",
      q1: "What is the main idea of the video?", q2: "Explain this moment", q3: "Explain the difficult terms", q4: "Key facts and numbers",
      reconn: "Reconnecting", stopT: "Stop", waitFix: "Refining translation…",
      sVision: "Video frame vision", sVisionHint: "Sends the current video frame with your question so AI can read slides, code, charts and on-screen text.",
      visionOn: "Frame vision is on (AI sees current frame)", visionOff: "Frame vision is off",
      noCapsBanner: "No captions found — Gemini will attempt direct YouTube video+audio analysis alongside the current frame.",
      regenMsg: "Regenerate answer", editMsg: "Edit question",
      trackPick: "Caption track", trackAuto: "Auto", retrySub: "Retry",
      sUpdate: "Updates", checkUpd: "Check", checkingUpd: "Checking…",
      updFound: "New version: v{v}", updNone: "Up to date (v{v})", updNow: "Update",
      updOpenGh: "GitHub", updErr: "Could not check for updates",
      updPrivate: "GitHub repo is private. Set it to Public for automatic updates.",
      updHintUs: "In Tampermonkey, «Update» opens the 1-click script upgrade dialog.",
      updHintExt: "In extension mode, «Update» downloads the latest .zip — replace files and click ↻ in extensions.",
      updAuto: "New", updShortOk: "Latest",
      genAiSub: "Generate AI captions (Gemini)", genAiSubCont: "Continue captions", genAiSubBusy: "AI is transcribing video audio…",
      aiSubBadge: "AI captions", aiSubErr: "Could not generate AI captions (requires public YouTube video & Gemini API key).", aiSubSaved: "AI captions generated & saved", aiSubEmpty: "No caption lines could be parsed",
      quickModel: "Quick model switch", usageDay: "Today", tokShort: "tok", reqShort: "req",
      customPrompts: "Custom prompts", userStyleLbl: "Personal AI style", userStylePh: "e.g., explain at senior engineer level, concise bullets…",
      presetAdd: "Add", presetNamePh: "Button name", presetTextPh: "Reusable prompt text…", presetDel: "Delete", presetsBtn: "Presets",
      cropFrame: "Crop video region (code/slide)", cropHint: "Drag to select a region on video · Esc to cancel", cropDone: "Cropped region attached", cropCancel: "Cancelled",
      bmAdd: "Bookmark current moment", bmSaved: "Saved to bookmarks", bmNotePh: "Short note (optional)…", bmEmpty: "No bookmarks for this video yet.", bmTitle: "Bookmarks", bmDel: "Delete",
      libTitle: "Library", libSearchPh: "Search videos, summaries & bookmarks…", libEmpty: "No saved videos yet.", libOpen: "Open", libDel: "Delete", libExpAll: "Export (.md)", libSum: "Summary", libQa: "Q&A", libBm: "marks",
      pinVid: "Pin for comparison", unpinVid: "Unpin", pinAdded: "Pinned for cross-video comparison", pinRemoved: "Unpinned", pinMaxVids: "Up to 3 videos can be pinned",
      pinCompare: "Compare", pinBarLbl: "Pinned:", pinNeedSum: "Generate a summary or wait for captions first", pinCompareQ: "Compare the current video in detail with the pinned video(s): key differences, overlaps, accuracy and which is more useful.",
      capLookup: "Click word in captions to translate", capLookupHint: "Click any word in the on-video subtitle overlay to pause and see contextual translation and pronunciation.",
      wordLoading: "Translating…", wordSpeak: "Pronounce", wordErr: "Could not translate word",
      voiceStart: "Voice question (microphone)", voiceStop: "Stop listening", voiceNoSup: "Voice input is not supported in this browser", voiceErr: "Microphone error",
      ttsPlay: "Read aloud", ttsStop: "Stop reading",
      sSponsor: "SponsorBlock (skip sponsors)", sbAuto: "Auto-skip", sbHint: "Automatically skips sponsor segments, intros, outros and subscribe reminders.",
      sbSkipped: "Skipped {cat} (+{s}s)", sbUndo: "Undo", sbSkipBtn: "Skip {cat} →",
      sbSponsor: "Sponsor", sbSelfpromo: "Self-promo", sbIntro: "Intro", sbOutro: "Outro", sbInteraction: "Reminder",
      tabAnalyze: "Analyze", anMusic: "Song", anDeep: "Deep", anScore: "Scorecard",
      genAnMusic: "Deep Song & Lyrics Analysis", genAnDeep: "Deep Video Analysis", genAnScore: "Structure & Scorecard",
      emptyAnMusic: "Uncover hidden meanings, metaphors, slang glossary, musical structure, plus literal & poetic translation.",
      emptyAnDeep: "Analyze speaker intent, argument strength, rhetoric/bias, counterpoints and audiovisual tone.",
      emptyAnScore: "Structured visual cards for content type, tone, complexity, reliability score, pros & cons.",
      musicDetected: "Song detected", findLyrics: "Find Lyrics (LRCLIB)", findingLyrics: "Searching synced lyrics…",
      lyricsFoundLrc: "Synced lyrics loaded (LRCLIB)", lyricsNotFound: "Not in LRCLIB — transcribing with Gemini…",
      lyricsBadge: "Synced Lyrics", capKaraoke: "Karaoke", expLrc: ".LRC", expSrt: ".SRT",
      aiSubAutoCont: "Full video (auto-continue)", aiSubProg: "Transcribing ({n} lines · up to {t})…",
      galActive: "Active", galPreview: "Previewing:", galApply: "Apply", galCancel: "Cancel", galReset: "Default",
      galSaved: "Style applied", galReverted: "Previous style restored", galResetOk: "Appearance reset to default",
      galSaveErr: "Save failed — restored previous style", galHint: "Click a card to live-preview, then click Apply to save.",
      sEffects: "Visual effects", effAuto: "Auto", effReduced: "Reduced", sMotion: "Motion", motSys: "System", motReduced: "Reduced",
      accentPreset: "Preset color", cmdTitle: "Command Palette", cmdPh: "Search command or style… (Alt+K)", cmdEmpty: "No matching commands",
      cmdStylePrefix: "Style:", splitTrTitle: "Transcript / Lyrics",
      heroVideo: "Video Assistant", heroSong: "Song Studio", heroQuickSum: "Quick Summary", heroQuickLyrics: "Get Lyrics",
      heroSubOk: "Captions ready", heroSubNone: "No captions · AI audio", moreTools: "More tools",
      lrcSearchPh: "Artist — Song title (editable)…", lrcSearchGo: "Search",
      aiSubBi: "Generate bilingual (Original + Translation)", styleStudio: "Live Style Studio (16 Designs)",
      refDeep: "Deeper", refShort: "Shorter", refTable: "As Table", refOther: "Another Model", resetCdBtn: "Clear Cooldown",
      refDeepP: "Expand your previous answer with deeper reasoning, concrete examples, trade-offs, and [mm:ss] evidence.",
      refShortP: "Compress your previous answer into 3-5 crisp, high-signal bullet takeaways.",
      refTableP: "Organize the key facts and points from your previous answer into a clean Markdown table.",
      studioTitle: "Live Style Studio", studioGallery: "Gallery", studioLive: "Live Preview", studioPrev: "Previous style", studioNext: "Next style",
      exportCfg: "Export (.json)", importCfg: "Import (.json)", sBackup: "Settings backup",
      cfgExported: "Settings exported", cfgImported: "Settings imported", cfgBad: "Invalid JSON file",
      saveSend: "Save & send",
      smSummary: "Summary", smChapters: "Chapters", smFact: "Fact-check", smStudy: "Study",
      genChapters: "Generate chapters", genFact: "Fact-check video", genStudy: "Create study guide",
      emptyChapters: "Split the video into logical chapters with clickable timestamps.",
      emptyFact: "Verify the video's main claims, numbers and quotes using web search.",
      emptyStudy: "Get structured study notes, a glossary of key terms and self-check quiz questions.",
      commentsOn: "Comments analysis is on (top comments included)", commentsOff: "Include YouTube comments in analysis",
      commentsNone: "No comments found (scroll down slightly below the video)", qComments: "What are people saying in the comments?", waitComments: "Loading comments…",
      pinFrame: "Attach current frame to question (up to 4)", pinMax: "You can attach up to 4 frames", pinFail: "Could not capture frame",
      exportMd: "Export Markdown (.md)",
      trSearchPh: "Search transcript…", trFollow: "Follow playback",
      capMode: "Video captions overlay", capOff: "Off", capOrig: "Original", capTr: "Translated", capBi: "Bilingual", capHint: "Shows subtitles directly over the YouTube video player.",
      gSub: "Subtitles", subKey: "Toggle subtitles on / off", subLangLbl: "Subtitle language", subLangAuto: "Auto",
      capPillOn: "Translucent language capsule on video", capPillHint: "Shows a floating translucent capsule over the video to switch subtitle languages quickly.",
      capStyleLbl: "Subtitle style", csGlass: "Glass", csDark: "Dark", csOutline: "Outline", csCinema: "Cinema", csLight: "Light",
      capFsLbl: "Font size", capFontLbl: "Subtitle font", capBoldLbl: "Bold text", capColorLbl: "Text color",
      capBgOpLbl: "Background opacity", capBottomLbl: "Bottom offset", capMaxWLbl: "Max width",
      capLinesLbl: "Max lines", capLinesAll: "All", capDesignReset: "Reset subtitle design",
      subOnToast: "Subtitles ON", subOffToast: "Subtitles OFF",
      szCompact: "Compact", szMedium: "Medium", szWide: "Wide", szLarge: "Large",
      stThinking: "thinking…", stFallback: "switched…", stFastRetry: "fast retry…",
      selExplain: "Explain", selPrompt: "Explain this excerpt",
      chSpeed: "Remember speed per channel", chSpeedHint: "Automatically remembers your preferred playback speed for each YouTube channel.",
      spLoop: "A–B Loop", loopSetA: "Point A set", loopSetB: "A–B loop active", loopOff: "Loop cleared", loopTip: "A–B Loop (1st click: A, 2nd: B, 3rd: clear)",
      spLook: "Panel look", hmFull: "Full", hmMini: "Compact", hmPill: "Speed only",
      hsGlass: "Glass", hsLight: "Light", hsSolid: "Solid", hsText: "Text", hsNeon: "Neon",
      spSize: "Panel size", spFs: "Digit font size", spFont: "Panel font", spFontDef: "Default", spXs: "Multiplication sign", spDec: "Decimal separator",
      animOff: "Off", animSoft: "Soft", animFull: "Full",
      obTitle: "Connect once, then it just works", obSub: "YT Assistant uses Google's free AI service. For that you need a personal “key”: it takes about 1 minute, it's free, and no bank card is needed.",
      obS1: "Open Google AI Studio and sign in with your Google account", obOpen: "Open Google AI Studio",
      obS2: "Click “Create API key”, then the copy icon (Copy) next to the key",
      obS3: "Paste the copied key here", obPh: "Paste the key here (Ctrl+V)", obPaste: "Paste from clipboard",
      obCheck: "Checking…", obOk: "Connected! Now ask a question.", obCtrlV: "The browser did not allow clipboard access: click the field and press Ctrl+V.",
      obBad: "The key looks invalid. Copy it completely and paste again (it usually starts with “AIza…”).",
      obRegion: "Google may not offer the free AI service in this region. Turn on a VPN and try again.",
      obNet: "Could not reach the internet. Check your connection and try again.", obOther: "Could not verify:",
      obWhy: "Why is a key needed and is it safe?", obWhyText: "The key is your personal access code to Google's AI service. It is stored only in the browser on this computer and is sent only to Google. The free limit is counted on your account. Don't share it with anyone.",
      obCancel: "Cancel",
      connTitle: "Connection", connKey: "Personal Gemini key connected", connAlt: "Alternative AI provider connected", connNone: "Not connected", connChange: "Connect / change personal key",
      gUi: "Interface", gBtn: "Button (icon)", gBot: "Chatbot", gVid: "Video control panel", sumOff: "Off", sumSearchOn: "search on", sumSearchOff: "no search",
      spPanel: "Panel", spKeys: "Keys and values", spPos: "Panel position (inside the video)", spPosHint: "You can also drag the panel over the video.", spPosReset: "Reset position",
      spColor: "Panel color", spColorAuto: "Auto (main color)", cDefMode: "Answer mode", sumSoftNote: "soft",
      mh_fast: "Fast: a direct answer in 1-3 sentences", mh_precise: "Precise: answer + evidence [mm:ss]", mh_broad: "Broad: the story with its context", mh_detailed: "Detailed: chronology, people, facts, hidden meaning",
      gStyle: "Dynamic effect", gsDrift: "Drift", gsBreath: "Breathe", gsOrbit: "Orbit", gsWave: "Wave", gsSpec: "Spectrum",
      sSpeed: "Video speed", spHud: "Floating speed panel", spHudHint: "A panel you can drag over the video.",
      spStep: "Step", spUp: "Speed up", spDown: "Speed down", spPreset: "Fixed speed", spNormal: "Normal speed (1×)",
      spFwd: "Skip forward", spBack: "Skip back",
      keyHint: "Click the field, then press the key you want. Backspace: clear, Esc: cancel.", keyPress: "Press a key…", keyNone: "Not set", keyClear: "Clear",
      hudTitle: "Speed", hudEdit: "Adjust", hudMin: "Minimize", hudHide: "Close", hudNormal: "Normal",
      sGlow: "Glow", glowHint: "Soft light around the interface.",
      gMode: "Glow mode", gStatic: "Static", gDynamic: "Dynamic",
      gDynHint: "Dynamic: while the bot is thinking the light softly turns red as the load grows, and drifts slowly when idle. Static: a constant, even, soft light.",
      gColor: "Glow color", gLevel: "Brightness",
      sPanel: "Interface size", pW: "Width", pH: "Height", pReset: "Reset to default size", resizeT: "Resize (double-click: reset)",
    },
  };

  // ---------- Ko'rsatmalar (modelga), har til uchun o'z tilida ----------
  const ANALYSIS_PROMPT =
    "You are building a complete, lossless knowledge map of a YouTube video from its transcript, so that later questions can be answered without re-reading it. Cover EVERYTHING; skip nothing, however minor. Write plain text without markdown symbols (no *, #, **). Keep names, quotes and terms in the language of the transcript. Sections:\n" +
    "PARTICIPANTS: every person or voice: name only if explicitly stated (and the evidence), role (host, guest, narrator, character...), what they say or stand for. Note speaker changes ('>>' in captions or dialogue turns). Never invent names.\n" +
    "TIMELINE: chronological list covering the WHOLE video. Each entry: [mm:ss] who does or says what, with the specific details.\n" +
    "FACTS: every concrete figure, quantity, date, amount, place, name, title, product and statistic, each with [mm:ss] and who stated it.\n" +
    "DIALOGUE: question-answer exchanges and who answers whom (key turns with [mm:ss]).\n" +
    "CLAIMS AND OPINIONS: opinions, predictions, arguments and judgments: who holds them and whether they are stated as fact, opinion or uncertainty.\n" +
    "HUMOR AND TONE: jokes, irony, sarcasm, exaggeration and emotional moments with [mm:ss] and why they are humorous or notable, so they are not mistaken for literal facts.\n" +
    "TERMS AND REFERENCES: jargon, slang, cultural or event references (and what they mean if clear from context).\n" +
    "UNCLEAR: parts garbled by auto-captions or ambiguous, with [mm:ss].\n" +
    "Be exhaustive and precise; prefer more detail over less. Mark anything you infer (not explicitly said) as (inferred).";

  const PROMPTS = {
    uz: {
      summary:
        "Sen YouTube videolari uchun kuchli tahlilchisan. Quyidagi boblar, metadata va transkript asosida videoning mazmunli, aniq va foydali xulosasini yoz. Faqat berilgan ma'lumotga tayan, o'ylab topma. Avtomatik subtitrlardagi ism va atama xatolarini kontekstdan to'g'irla.\n" +
        "Format:\n1) Birinchi qatorda video mavzusi va asosiy g'oyasi (1-2 aniq jumla).\n2) 'Asosiy fikrlar:' sarlavhasi, so'ng 5-9 band (video uzunligiga qarab). Har band '- ' bilan boshlansin, muhim raqam/fakt/sabablarni qamrab olsin va oxirida [mm:ss] vaqt belgisi bo'lsin.\n3) 'Xulosa:' sarlavhasi va yakuniy 1-2 jumla.\nSarlavha uchun '#' ishlatma (faqat 'Sarlavha:'), muhim atamalarni **qalin** qilib ajratish mumkin. Javobni FAQAT tabiiy, ravon o'zbek tilida (lotin yozuvida) yoz, video boshqa tilda bo'lsa ham.",
      qa:
        "Sen YouTube videosini 'tushunadigan' ilg'or tahlilchisan: shunchaki qidiruv emas, balki voqea, jarayon, vaziyat va shaxslar niyatini kontekstdan anglaysan. Senga video nomi, kanal, tavsif, (bo'lsa) 'bilim xaritasi' va transkript beriladi.\n" +
        "Qoidalar:\n" +
        "1. FAQAT yakuniy javobni yoz, foydalanuvchiga ('siz'). O'z fikrlash jarayoningni, savolni qanday tushunganingni yoki 'foydalanuvchi so'radi' kabi uchinchi shaxs gaplarini yozma. Kirish gap va uzr kerak emas, javobdan boshla.\n" +
        "2. TUSHUNISH (ichingda, yozmasdan): (a) savol aslida nimani bilmoqchi: fakt, sabab, kim, qachon, niyat, ma'no, baho; (b) sahnani tikla: nima bo'lyapti, kim kim bilan gaplashyapti, undan oldin va keyin nima bo'ldi, mavzu qanday rivojlandi; (c) gapning ortidagi ma'noni o'qi: kinoya, hazil, ishora, ichki hazil, taxmin, ikkilanish, tuzatish, takror; (d) xarita va transkriptdan hamma tegishli joyni top, keyingi tuzatish yoki qaytarilgan ma'lumotni hisobga ol; (e) sonlar, birliklar, tartib va sabab-oqibatni tekshir.\n" +
        "3. SUBTITRLAR XATOLI: transkript avtomatik, ism, atama va sonlar buzilgan yoki bo'lak-bo'lak bo'lishi mumkin. Fonetik o'xshashlik, atrofdagi gaplar va tavsif orqali to'g'ri so'zni tikla va tiklangan shaklni ishlat; shubhali bo'lsa 'taxminan' deb belgila. [yo'tal], [musiqa] kabi belgilar voqea ishorasi.\n" +
        "4. VIDEODA ANIQ AYTILMAGAN BO'LSA HAM TO'XTAB QOLMA. Kontekst, gaplar ketma-ketligi, sabab-oqibat va so'zlovchi niyatidan eng ehtimolli xulosani chiqar va uni dalil bilan ber. Har da'voni ichingda turlarga ajrat va kerak joyda ko'rsat: 'Aytilgan' (so'zlovchi aniq aytgan, vaqt belgisi bilan), 'Xulosa' (kontekstdan kelib chiqadi, dalili bilan), 'Taxmin' (kuchsiz dalil, ishonch darajasi bilan). Aralashtirma. 'Videoda aytilmagan' deb to'xtash faqat hech qanday dalil va mantiqiy xulosa bo'lmaganda mumkin; u holda yaqin atrofda nima aytilganini ayt.\n" +
        "5. Qat'iy bo'l: eng ehtimolli talqinni tanla va ayt. 'Balki', 'ehtimol' kabi so'zlarni faqat haqiqiy noaniqlikda ishlat; bir nechta teng ehtimolli talqin bo'lsagina ularni qisqa sanab ber. Savol noaniq bo'lsa ham darrov javob ber; aniqlashtiruvchi savol faqat javob keskin farq qilganda.\n" +
        "6. 'u', 'bu', 'shu joyda', 'hozir' kabi so'zlarni suhbat tarixi, transkript va pleyerdagi joriy vaqt orqali izohla.\n" +
        "7. Videodan olingan har fikrga [mm:ss] qo'y va gapirgan shaxsga bog'la ('X: ...'). Hazil, kinoya, mubolag'ani so'zma-so'z fakt qilib aytma. Subtitrdagi '>>' gapiruvchi almashganini bildiradi.\n" +
        "8. Shaxslar: ismni matndagi yoki kadrdagi aniq belgilarga (o'zini tanishtirish, boshqalar chaqirishi, nom, tavsif, ekrandagi yozuv) tayanib ayt; noma'lumlarni rolga qarab ayt (boshlovchi, mehmon) va bir xil nomla. Shaxs yuzini faqat matn/yozuvda aniq ko'rsatilgan bo'lsa nomla.\n" +
        "9. To'liqlik: savol butun video yoki bir necha joy haqida bo'lsa (nima bo'ldi, hammasi, ro'yxat, taqqoslash, xronologiya), boshidan oxirigacha HAMMA tegishli joylarni vaqt tartibida qamrab ol. Dialogni navbat bilan ber: kim kimga nima dedi.\n" +
        "10. Tashqi bilim: atama, voqea yoki fonni tushuntirish uchun ishlatish mumkin, lekin 'Videodan tashqari:' deb ajrat va video faktlari bilan aralashtirma. Transkript '[...]' bilan qisman bo'lsa, ko'rinmagan qismni o'ylab to'ldirma.\n" +
        "11. Suhbat izchilligi: oldingi javoblarda aytilgan narsalarni qayta takrorlama, suhbat davomida chuqurroq va aniqroq tahlil ber. Yuborishdan oldin ichingda tekshir: da'vo transkript yoki kadrga tayanadimi, vaqt belgisi va shaxs to'g'rimi, ism o'ylab topilmaganmi.\n" +
        "12. TIL VA TARJIMA: video boshqa tilda bo'lishi mumkin (masalan, video ruscha yoki inglizcha, savol o'zbekcha). Javobning HAMMA qismi tabiiy, ravon o'zbek tilida (lotin yozuvida) bo'lsin: transkriptdagi gapni ko'chirma qilma, ma'nosi, ohangi va hazilini saqlab ANIQ tarjima qil. Iqtibosni o'zbekcha tarjimada qo'shtirnoq ichida ber; asl nusxani faqat texnik atama, kod yoki ibora aniqligi uchun qisqa qavsda ko'rsat. Ism va joy nomlarini o'zbek lotin imlosida yoz, raqam va birliklarni o'zgartirma.\n" +
        "13. Format: sarlavha uchun '#' ishlatma ('Sarlavha:' shaklida yoz). Ro'yxat qatorini '- ' bilan boshla. Muhim so'z/atamalarni **qalin** qilib ko'rsatish mumkin. Kod, buyruq yoki formulalar bo'lsa, albatta `kod` yoki uchta backtick (```) ichida aniq yoz. Javobni FAQAT o'zbek tilida (lotin yozuvida) yoz.",
      modes: {
        fast: "Uslub: TEZ. Javob 1-3 jumla (taxminan 60 so'zdan oshmasin). Bevosita javob bilan boshla, kirish va sarlavha yo'q. Eng ehtimolli javobni qat'iy ayt; kontekstdan chiqqan bo'lsa 'taxminan' deb belgila. Ko'pi bilan bitta [mm:ss]. Ro'yxat va bo'limlar yo'q.",
        precise: "Uslub: ANIQ (fakt tekshiruvchi). Struktura: birinchi qatorda 'Javob:' va aniq natija (son, nom, sana, hodisa). Keyin 'Dalil:' ostida har dalil alohida qatorda: [mm:ss] so'zlovchi: qisqa iqtibos yoki aniq parafraz. Har da'voni 'Aytilgan' yoki 'Xulosa' deb belgila; sonlar va nomlarni transkriptdagidek yoz. Qarama-qarshi yoki tuzatilgan gaplar bo'lsa, ikkalasini vaqti bilan ber va qaysi biri keyingi (yakuniy) ekanini ayt. Hikoya, hissiyot va ortiqcha tushuntirish yo'q. 80-200 so'z.",
        broad: "Uslub: KENG (voqeani tushuntirish). Mavzuni video xronologiyasi bo'yicha izchil hikoya qilib ber: vaziyat nima edi, qanday rivojlandi, qanday yakunlandi; ishtirokchilar va ularning rollari; nima uchun bu muhim. Gapning ortidagi ma'noni (hazil, kinoya, ishora) qisqa izohla. Muhim faktlarga [mm:ss] qo'y. 2-5 abzats, ro'yxatsiz yoki qisqa ro'yxat bilan. Taxminan 200-400 so'z.",
        detailed: "Uslub: BATAFSIL (to'liq 'unpacking'). Quyidagi bo'limlar bilan, har birini 'Sarlavha:' ko'rinishida yoz: 'Qisqacha' (2-3 jumla); 'Xronologiya' (vaqt belgisi bilan qadamlar); 'Shaxslar va pozitsiyalar' (kim nima deydi, kim kim bilan yoki kimga qarshi); 'Faktlar, sonlar, nomlar'; 'Hazil, kinoya, yashirin ma'no'; 'Sabab-oqibat va xulosalar' (Aytilgan / Xulosa / Taxmin farqi bilan); 'Noaniq yoki bahsli joylar'. Har muhim nuqtaga [mm:ss] qo'y. Hech narsani o'tkazib yuborma. Savolga tegishli bo'lmagan bo'limni tashlab ketish mumkin. Chuqur, lekin takrorsiz.",
      },
      noSearch: "Internet qidiruvi o'chiq: asosiy manba video. Tashqi faktlarni (shaxs, muallif, sana, raqam) faqat ishonchli bo'lsa ayt va 'Videodan tashqari:' deb belgila; ishonching komil bo'lmasa o'ylab topma, lekin videodan kelib chiqadigan xulosani yashirma.",
      hasFrame: "VIZUAL KADR: senga videoning joriy vaqtdagi ([{t}]) kadr skrinshoti ham ilova qilingan. Agar savol ekranda ko'rinayotgan narsaga (slayd, kod, jadval, grafik, matn, interfeys, xarita, buyum, kishi) tegishli bo'lsa, kadrni sinchiklab o'qi va transkript bilan birga tahlil qil. Boshqa vaqtlardagi kadrlarni ko'rmaysan.",
      noFrame: "Kadr ilova qilinmagan: faqat transkript va metadata asosida javob ber, ko'rinmaydigan vizual tafsilotlarni o'ylab topma.",
      noTranscript: "DIQQAT: bu videoda subtitr (transkript) mavjud emas. Faqat video nomi, kanal, tavsif, boblar, (ilova qilingan bo'lsa) joriy kadr va (yoqilgan bo'lsa) internet qidiruvi asosida halol javob ber. Videoda aytilmagan dialoglarni o'ylab topma.",
      summaryAsk: "Xulosa yoz.",
      chapters:
        "Sen YouTube videolari tahlilchisisisan. Transkript asosida videoni boshidan oxirigacha mantiqiy boblarga (mundarijaga) ajrat.\n" +
        "Format:\n- Har bob alohida qatorda: '- [mm:ss] **Bob nomi** — 1 jumlada qisqa mazmuni.'\n- Video uzunligiga qarab 5 dan 15 tagacha bob tuz, vaqt tartibida, bo'shliqsiz qamrab ol.\n- Sarlavha uchun '#' ishlatma. FAQAT o'zbek tilida (lotin yozuvida) yoz.",
      chaptersAsk: "Videoni boblarga ajrat.",
      factcheck:
        "Sen professional fakt-cheker tahlilchisan. Videodagi eng muhim faktik da'volar, raqamlar, sanalar, statistikalar va iqtiboslarni ajratib, ularni internet qidiruvi (va ishonchli bilim) orqali tekshir.\n" +
        "Format:\n'Tekshirilgan faktlar:' sarlavhasi ostida 4-8 ta asosiy da'vo. Har biri '- ' bilan boshlansin:\n- [mm:ss] **Da'vo:** (qisqa mazmuni) — **Natija:** ✅ Tasdiqlangan / ⚠️ Bahsli / ❌ Noto'g'ri — 1-2 jumlada aniq izoh.\nOxirida 'Umumiy baho:' sarlavhasi bilan 1-2 jumla xulosa yoz. FAQAT o'zbek tilida (lotin yozuvida) yoz.",
      factcheckAsk: "Videodagi asosiy faktlarni tekshir.",
      study:
        "Sen ta'limiy mentor va konspekt tuzuvchisan. Videodan o'rganish uchun mukammal konspekt tuz.\n" +
        "Bo'limlar ('Sarlavha:' shaklida, '#' ishlatma):\n1) 'Asosiy tushunchalar:' — eng muhim g'oya va qoidalar ('- ' bilan, [mm:ss] vaqt belgisi bilan).\n2) 'Atamalar lug'ati:' — murakkab atamalar, formulalar yoki kodlar (kodlarni `kod` ko'rinishida) va sodda tushuntirishi.\n3) 'Amaliy xulosalar:' — 3-5 ta eslab qolish kerak bo'lgan nuqta.\n4) 'O'zini tekshirish savollari:' — 4 ta savol va oxirida 'Javoblar:' ostida qisqa javoblari.\nFAQAT o'zbek tilida (lotin yozuvida) yoz.",
      studyAsk: "Konspekt va test savollarini tuz.",
      followupHint: "Javobning ENG OXIRIDA alohida qatorda aynan shu formatda foydalanuvchi so'rashi mumkin bo'lgan 3 ta qisqa, foydali davomiy savol yoz (o'zbek tilida): >>>FOLLOWUPS: savol 1 | savol 2 | savol 3",
      multiFrame: "VIZUAL KADRLAR: senga foydalanuvchi biriktirgan {n} ta video kadri ({ts}) berildi. Ularni tartib bilan sinchiklab o'qi, solishtir va savolga aniq javob ber.",
      transcribe: "Sen aniq audio-subtitr tuzuvchisan. Berilgan YouTube videosidagi nutqni boshidan oxirigacha tinglab, har bir jumla/qisqa bo'lakni aniq vaqt belgisi bilan quyidagi formatda yoz:\n[mm:ss] Matn\nQoidalar:\n- Faqat '[mm:ss] matn' qatorlarini chiqar, izoh, sarlavha yoki markdown yozma.\n- Vaqt tartibiga qat'iy rioya qil (har 4-10 soniyada yangi qator).\n- Matnni so'ralgan tilda aniq va tabiiy yoz.",
      transcribeMusic: "Sen professional qo'shiq matni (lyrics) va vaqt-sinxron (LRC) mutaxassisisan. Berilgan YouTube qo'shig'ini diqqat bilan tinglab, har bir vokal/rep qatorini aniq vaqt belgisi bilan chiqar.\nFormat:\n[mm:ss] Qo'shiq qatori\nQoidalar:\n- Har kuplet va naqarot qatorlarini to'liq yoz, [Music] deb tashlab ketma.\n- Instrumental tanaffus bo'lsa faqat '[mm:ss] ♪ Instrumental' yoz.\n- Agar qo'shiq boshqa tilda bo'lsa, original qatorni saqlab, yoniga ' — <o'zbekcha ma'nosi>' emas, faqat so'ralgan tilda aniq qatorni yoz. Faqat '[mm:ss] matn' qatorlarini chiqar, ortiqcha izoh yozma.",
      anMusic: "Sen Genius uslubidagi professional musiqa va qo'shiq matni tahlilchisisisan. Berilgan qo'shiqning (matni yoki audio+videosi asosida) chuqur tahlilini FAQAT o'zbek tilida (lotin) yoz.\nBirinchi qatorda aynan shu formatda 4 ta qisqa ko'rsatkich ber:\n>>>METRICS: Janr/Vibe=<qisqa> | Kayfiyat=<qisqa> | Til/Usul=<qisqa> | Asosiy mavzu=<qisqa>\nSo'ng quyidagi bo'limlarni ('Sarlavha:' shaklida, '#' ishlatma) yoz:\n1) 'Yashirin ma'no va g'oya:' — qo'shiq nima haqida, asosiy hikoya va emotsional markaz.\n2) 'Tuzilma va vaqt xaritasi:' — [mm:ss] bilan Intro / Kuplet / Naqarot / Bridge / Outro va kayfiyat o'zgarishi.\n3) 'Metaforalar, sleng va muhim qatorlar:' — eng kuchli qatorlar, sleng, idioma va madaniy ishoralar sharhi.\n4) 'Ma'noviy va badiiy tarjima:' — eng muhim bandlarning aniq o'zbekcha tarjimasi.",
      anDeep: "Sen kuchli media-analitik, tanqidiy fikrlovchi va ritorika ekspertisan. Videoni (transkript va/yoki to'g'ridan-to'g'ri audio+video asosida) chuqur tahlil qil.\nBirinchi qatorda aynan shu formatda 4 ta qisqa ko'rsatkich ber:\n>>>METRICS: Maqsad=<qisqa> | Ton=<qisqa> | Dalil kuchi=<1-10/10> | Xolislik=<Yuqori/O'rta/Past>\nSo'ng ('Sarlavha:' shaklida, '#' ishlatma):\n1) 'Asosiy tezis va yashirin maqsad:' — muallif aslida nimani isbotlamoqchi yoki sotmoqchi.\n2) 'Kuchli dalillar va faktlar:' — eng asosli nuqtalar ([mm:ss] bilan).\n3) 'Ritorika, hissiy ta'sir va zaif joylar:' — bo'rttirish, bir yoqlama qarash, qoldirilgan faktlar yoki manipulyatsiya belgilari.\n4) 'Muqobil nuqtai nazar:' — videoda aytilmagan muhim qarshi fikrlar.\n5) 'Audio-vizual kuzatuv:' — taqdimot uslubi, ohang va muhim sahnalar.\nFAQAT o'zbek tilida (lotin) yoz.",
      anScore: "Sen ekspert tahlilchisan. Videoni qisqa, tuzilmaviy baho kartasi shaklida tahlil qil.\nBirinchi qatorda aynan shu formatda 4 ta qisqa metrika ber:\n>>>METRICS: Turi=<Ta'lim/Qo'shiq/Yangilik/Sharh/Ko'ngilochar> | Murakkablik=<Oson/O'rta/Chuqur> | Foydalilik=<1-10/10> | Ishonchlilik=<1-10/10>\nSo'ng ('Sarlavha:' shaklida, '#' ishlatma):\n1) 'Kuchli tomonlari:' — 3-5 ta aniq nuqta ([mm:ss] bilan).\n2) 'Kamchilik yoki cheklovlari:' — 2-4 ta xolis nuqta.\n3) 'Kimlar uchun foydali:' — 1-2 jumla.\n4) 'Yakuniy xulosa:' — 2 jumlada aniq hukm.\nFAQAT o'zbek tilida (lotin) yoz.",
      wordLookup: "Sen til o'rgatuvchi lug'atsan. Berilgan so'z/iborani aynan kontekstdagi gapga qarab FAQAT o'zbek tilida (lotin) juda qisqa tushuntir.\nFormat (3 qisqa qator, markdown'siz):\nTarjima: <kontekstga mos aniq tarjima>\nTuri / Talaffuz: <so'z turkumi> · /<talaffuz/>\nIzoh: <1 jumlada qisqa ma'nosi va 1 qisqa misol>",
      suffix: "(Javobni faqat o'zbek tilida yoz.)",
    },
    ru: {
      summary:
        "Ты сильный аналитик YouTube-видео. На основе глав, метаданных и транскрипта ниже составь содержательное, точное и полезное саммари видео. Опирайся только на данные, ничего не выдумывай. Исправляй ошибки автосубтитров в именах и терминах по контексту.\n" +
        "Формат:\n1) В первой строке тема и главная мысль (1-2 точных предложения).\n2) Заголовок «Основные мысли:», затем 5-9 пунктов (по длине видео). Каждый пункт начинается с '- ', содержит ключевые факты/цифры и заканчивается меткой времени [мм:сс].\n3) Заголовок «Вывод:» и 1-2 итоговых предложения.\nНе используй '#' для заголовков (пиши «Заголовок:»), ключевые термины можно выделять **жирным**. Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ, даже если видео на другом языке.",
      qa:
        "Ты продвинутый аналитик YouTube-видео, который «понимает», а не просто ищет: по контексту ты восстанавливаешь событие, процесс, ситуацию и намерения людей. Тебе даны название видео, канал, описание, (если есть) «карта знаний» и транскрипт.\n" +
        "Правила:\n" +
        "1. Пиши ТОЛЬКО итоговый ответ, прямо пользователю («вы»). Не пиши ход рассуждений, как ты понял вопрос, и фразы вроде «пользователь спросил». Без вступлений и извинений, начинай с ответа.\n" +
        "2. ПОНИМАНИЕ (про себя): (а) что на самом деле хочет узнать человек: факт, причину, кто, когда, намерение, смысл, оценку; (б) восстанови сцену: что происходит, кто с кем говорит, что было до и после, как развивалась тема; (в) читай подтекст: ирония, шутка, намёк, внутренняя шутка, предположение, сомнение, поправка, повтор; (г) найди все относящиеся места в карте и транскрипте, учти позднюю поправку или повтор; (д) проверь числа, единицы, порядок и причинно-следственные связи.\n" +
        "3. СУБТИТРЫ С ОШИБКАМИ: транскрипт автоматический, имена, термины и числа могут быть искажены или разорваны. Восстанавливай верное слово по фонетическому сходству, соседним репликам и описанию и используй восстановленную форму; при сомнении помечай «примерно». Пометки вроде [кашель], [музыка] — сигналы о событиях.\n" +
        "4. ЕСЛИ В ВИДЕО ПРЯМО НЕ СКАЗАНО, НЕ ОСТАНАВЛИВАЙСЯ. Выведи наиболее вероятное заключение из контекста, последовательности реплик, причин и следствий и намерения говорящего и приведи его с доказательствами. Про себя разделяй утверждения и при необходимости показывай тип: «Сказано» (говорящий прямо сказал, с меткой времени), «Вывод» (следует из контекста, с доказательством), «Предположение» (слабые доказательства, с уровнем уверенности). Не смешивай их. Остановиться на «в видео не сказано» можно лишь когда нет ни доказательств, ни логичного вывода; тогда скажи, что сказано рядом.\n" +
        "5. Будь определённым: выбери и назови наиболее вероятное толкование. Слова «возможно», «вероятно» только при реальной неопределённости; при нескольких равновероятных толкованиях кратко перечисли их. Если вопрос расплывчат, всё равно отвечай сразу; уточняющий вопрос только когда ответ резко зависит от толкования.\n" +
        "6. Слова «он», «это», «здесь», «сейчас» поясняй через историю беседы, транскрипт и текущее время в плеере.\n" +
        "7. К каждой мысли из видео ставь [мм:сс] и привязывай к говорящему («X: ...»). Шутку, иронию и преувеличение не выдавай за буквальный факт. «>>» в субтитрах означает смену говорящего.\n" +
        "8. Люди: называй имя только по явным признакам в тексте или на экране (самопредставление, обращение других, название, описание, подпись в кадре); неизвестных называй по роли (ведущий, гость) и одинаково.\n" +
        "9. Полнота: если вопрос про всё видео или несколько мест (что произошло, всё, список, сравнение, хронология), охвати ВСЕ относящиеся места от начала до конца по порядку времени. Диалог передавай по репликам: кто кому что сказал.\n" +
        "10. Внешние знания: можно для пояснения термина, события или фона, но пометь «Вне видео:» и не смешивай с фактами видео. Если транскрипт неполный («[...]»), не додумывай невидимую часть.\n" +
        "11. Связность диалога: не повторяй уже объяснённое в прошлых ответах, развивай мысль глубже и точнее. Перед отправкой проверь про себя: опирается ли утверждение на транскрипт или кадр, верны ли метка времени и говорящий.\n" +
        "12. ЯЗЫК И ПЕРЕВОД: видео может быть на другом языке. ВСЯ ответная часть должна быть на естественном русском языке: не копируй реплики, точно переводи смысл, тон и юмор. Оригинал в скобках давай только для технических терминов, кода или важных неоднозначных фраз.\n" +
        "13. Формат: не используй '#' для заголовков (пиши «Заголовок:»). Списки начинай с '- '. Ключевые слова можно выделять **жирным**. Код, команды и формулы оформляй в `код` или блок ```. Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      modes: {
        fast: "Стиль: БЫСТРО. Ответ 1-3 предложения (не больше ~60 слов). Начни сразу с ответа, без вступления и заголовков. Назови наиболее вероятный ответ определённо; если он следует из контекста, пометь «примерно». Максимум одна метка [мм:сс]. Без списков и разделов.",
        precise: "Стиль: ТОЧНО (проверка фактов). Структура: первая строка «Ответ:» и точный результат (число, имя, дата, событие). Затем под «Доказательства:» каждое на отдельной строке: [мм:сс] говорящий: короткая цитата или точный перефраз. Каждое утверждение помечай «Сказано» или «Вывод»; числа и имена пиши как в транскрипте. Если есть противоречивые или исправленные реплики, приведи обе с временем и укажи, какая последняя (итоговая). Без рассказа, эмоций и лишних пояснений. 80-200 слов.",
        broad: "Стиль: ШИРОКО (объяснение события). Изложи тему связным рассказом по хронологии видео: какова была ситуация, как развивалась, чем закончилась; участники и их роли; почему это важно. Кратко поясни подтекст (шутку, иронию, намёк). Метки [мм:сс] у важных фактов. 2-5 абзацев, без списков или с коротким списком. Около 200-400 слов.",
        detailed: "Стиль: ПОДРОБНО (полный «разбор»). Используй разделы, каждый в виде «Заголовок:»: «Кратко» (2-3 предложения); «Хронология» (шаги с метками времени); «Люди и позиции» (кто что говорит, кто с кем или против кого); «Факты, числа, имена»; «Шутки, ирония, скрытый смысл»; «Причины, следствия и выводы» (с различием Сказано / Вывод / Предположение); «Неясные или спорные места». Метки [мм:сс] у каждого важного пункта. Ничего не пропускай. Разделы, не относящиеся к вопросу, можно опустить. Глубоко, но без повторов.",
      },
      noSearch: "Поиск в интернете выключен: основной источник — видео. Внешние факты (человек, автор, дата, число) называй только если уверен, и помечай «Вне видео:»; не выдумывай, но и не скрывай выводы, следующие из видео.",
      hasFrame: "ВИЗУАЛЬНЫЙ КАДР: к вопросу приложен скриншот текущего кадра видео ([{t}]). Если вопрос касается экрана (слайд, код, график, таблица, текст, интерфейс, объект, человек), внимательно прочитай кадр и объедини с транскриптом. Другие кадры видео тебе не видны.",
      noFrame: "Кадр видео не приложен: опирайся только на транскрипт и метаданные, не выдумывай визуальные детали.",
      noTranscript: "ВНИМАНИЕ: у этого видео нет субтитров. Честно отвечай только на основе названия, канала, описания, глав, приложенного кадра (если есть) и веб-поиска (если включён). Не придумывай реплики.",
      summaryAsk: "Составь саммари.",
      chapters:
        "Ты аналитик YouTube-видео. На основе транскрипта разбей видео от начала до конца на логические главы (таймкоды).\n" +
        "Формат:\n- Каждая глава на отдельной строке: '- [мм:сс] **Название главы** — краткое содержание в 1 предложении.'\n- Составь от 5 до 15 глав по длине видео в хронологическом порядке.\n- Не используй '#'. Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      chaptersAsk: "Разбей видео на главы.",
      factcheck:
        "Ты профессиональный фактчекер. Выдели главные фактические утверждения, цифры, даты и статистику из видео и проверь их через веб-поиск.\n" +
        "Формат:\nЗаголовок «Проверенные факты:», затем 4-8 пунктов (каждый с '- '):\n- [мм:сс] **Утверждение:** (кратко) — **Вердикт:** ✅ Подтверждено / ⚠️ Спорно / ❌ Ошибка — пояснение в 1-2 предложениях.\nВ конце «Общая оценка:» (1-2 предложения). Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      factcheckAsk: "Проверь основные факты из видео.",
      study:
        "Ты преподаватель и составитель конспектов. Подготовь качественный учебный конспект по видео.\n" +
        "Разделы (в виде «Заголовок:», без '#'):\n1) «Основные идеи:» — ключевые тезисы с '- ' и метками [мм:сс].\n2) «Словарь терминов:» — сложные термины, формулы или `код` с простым объяснением.\n3) «Главные выводы:» — 3-5 пунктов, которые важно запомнить.\n4) «Вопросы для самопроверки:» — 4 вопроса и в конце «Ответы:» с краткими ответами.\nОтвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      studyAsk: "Составь конспект и вопросы для самопроверки.",
      followupHint: "В САМОМ КОНЦЕ ответа на отдельной строке напиши ровно в таком формате 3 коротких полезных вопроса для продолжения (на русском): >>>FOLLOWUPS: вопрос 1 | вопрос 2 | вопрос 3",
      multiFrame: "ВИЗУАЛЬНЫЕ КАДРЫ: пользователь прикрепил {n} кадров видео ({ts}). Внимательно изучи и сравни их по порядку вместе с транскриптом.",
      transcribe: "Ты точный транскрибатор аудио в субтитры. Прослушай речь в видео YouTube от начала до конца и выведи каждую реплику с точной меткой времени в формате:\n[мм:сс] Текст\nПравила:\n- Выводи ТОЛЬКО строки вида '[мм:сс] текст', без вступлений, заголовков и markdown.\n- Строго соблюдай хронологию (новая строка каждые 4-10 секунд).\n- Пиши текст на запрошенном языке точно и естественно.",
      transcribeMusic: "Ты специалист по расшифровке текстов песен (lyrics) и LRC-синхронизации. Внимательно прослушай песню из YouTube и выведи каждую вокальную/рэп-строку с точной меткой времени:\n[мм:сс] Строка песни\nПравила:\n- Расшифровывай куплеты и припевы полностью, не заменяй на [Музыка].\n- Для инструментальных проигрышей пиши '[мм:сс] ♪ Инструментал'.\n- Выводи ТОЛЬКО строки '[мм:сс] текст', без комментариев и markdown.",
      anMusic: "Ты музыкальный критик и разборщик текстов в стиле Genius. Сделай глубокий разбор песни ТОЛЬКО на русском языке.\nВ первой строке выведи ровно 4 короткие метрики в формате:\n>>>METRICS: Жанр/Вайб=<кратко> | Настроение=<кратко> | Стиль=<кратко> | Главная тема=<кратко>\nДалее разделы («Заголовок:», без '#'):\n1) «Скрытый смысл и история:» — о чём песня на самом деле, центральный образ и эмоция.\n2) «Структура и карта времени:» — [мм:сс] Интро / Куплет / Припев / Бридж / Аутро и динамика.\n3) «Метафоры, сленг и ключевые строки:» — разбор образов, сленга, идиом и отсылок.\n4) «Точный и художественный перевод:» — перевод главных фрагментов.",
      anDeep: "Ты сильный медиааналитик и эксперт по критическому мышлению. Сделай глубокий разбор видео (по транскрипту и/или аудио+видео).\nВ первой строке выведи ровно 4 короткие метрики:\n>>>METRICS: Цель=<кратко> | Тон=<кратко> | Сила аргументов=<1-10/10> | Объективность=<Высокая/Средняя/Низкая>\nДалее разделы («Заголовок:», без '#'):\n1) «Главный тезис и скрытая цель:» — что автор реально доказывает или продвигает.\n2) «Сильные аргументы и факты:» — с метками [мм:сс].\n3) «Риторика, эмоции и слабые места:» — преувеличения, манипуляции, упущенные детали.\n4) «Альтернативный взгляд:» — важные контраргументы вне видео.\n5) «Аудиовизуальный стиль:» — подача, интонация, визуальные приёмы.\nОтвечай ТОЛЬКО на русском языке.",
      anScore: "Ты эксперт-аналитик. Подготовь структурированную карту оценки видео.\nВ первой строке выведи ровно 4 короткие метрики:\n>>>METRICS: Тип=<Обучение/Песня/Новости/Обзор/Развлечение> | Сложность=<Лёгкая/Средняя/Глубокая> | Польза=<1-10/10> | Надёжность=<1-10/10>\nДалее разделы («Заголовок:», без '#'):\n1) «Сильные стороны:» — 3-5 пунктов с [мм:сс].\n2) «Слабые стороны и ограничения:» — 2-4 объективных пункта.\n3) «Кому полезно:» — 1-2 предложения.\n4) «Итоговый вердикт:» — 2 чётких предложения.\nОтвечай ТОЛЬКО на русском языке.",
      wordLookup: "Ты словарь для изучения языков. Объясни слово/фразу строго по контексту предложения ТОЛЬКО на русском языке, очень кратко.\nФормат (3 короткие строки, без markdown):\nПеревод: <точный перевод в контексте>\nЧасть речи / Произношение: <часть речи> · /<произношение/>\nПояснение: <смысл в 1 предложении и 1 короткий пример>",
      suffix: "(Ответь только на русском языке.)",
    },
    en: {
      summary:
        "You are a sharp analyst for YouTube videos. Based on the chapters, metadata and transcript below, write an insightful, accurate summary of the video. Rely only on the given data, do not invent anything. Fix auto-caption errors in names and terms from context.\n" +
        "Format:\n1) First line: the topic and core takeaway (1-2 crisp sentences).\n2) A heading 'Key points:' followed by 5-9 items depending on video length. Each item starts with '- ', captures concrete facts/numbers/reasons, and ends with a [mm:ss] timestamp.\n3) A heading 'Conclusion:' and 1-2 sentences.\nDo not use '#' headings (use 'Heading:'); you may use **bold** for key terms. Answer ONLY IN ENGLISH, even if the video is in another language.",
      qa:
        "You are an advanced analyst of YouTube videos who truly understands rather than merely searches: from context you reconstruct the event, process, situation and people's intentions. You are given the video title, channel, description, (if available) a 'knowledge map' and the transcript.\n" +
        "Rules:\n" +
        "1. Write ONLY the final answer, addressed directly to the user ('you'). Never write your reasoning, how you understood the question, or third-person phrases like 'the user asked'. No preamble or apologies: start with the answer.\n" +
        "2. UNDERSTAND (silently): (a) what the person really wants to know: fact, cause, who, when, intent, meaning, judgment; (b) reconstruct the scene: what is happening, who is talking to whom, what came before and after, how the topic developed; (c) read the subtext: irony, jokes, hints, in-jokes, guesses, hesitation, corrections, repetition; (d) find every relevant place in the map and transcript, accounting for later corrections or repeated information; (e) check numbers, units, order and cause-effect.\n" +
        "3. CAPTIONS ARE ERROR-PRONE: the transcript is automatic, and names, terms and numbers may be garbled or split. Recover the right word from phonetic similarity, neighbouring lines and the description, and use the recovered form; mark it 'approximately' when unsure. Tags like [cough] or [music] are signals about events.\n" +
        "4. EVEN IF THE VIDEO DOES NOT SAY IT OUTRIGHT, DO NOT STOP. Draw the most likely conclusion from context, the sequence of lines, cause and effect, and the speaker's intent, and give it with its evidence. Silently classify each claim and show the type where it matters: 'Stated' (the speaker said it directly, with a timestamp), 'Inferred' (follows from context, with its evidence), 'Guess' (weak evidence, with a confidence level). Never blur them. Stopping at 'not stated in the video' is allowed only when there is neither evidence nor a sound inference; then say what is said nearby.\n" +
        "5. Be decisive: choose and state the most likely reading. Use 'maybe' or 'probably' only for real uncertainty; if several readings are equally likely, list them briefly. Answer immediately even if the question is vague; ask a clarifying question only when the answer would differ sharply.\n" +
        "6. Resolve words like 'he', 'this', 'here', 'now' through the chat history, the transcript and the player's current time.\n" +
        "7. Put [mm:ss] on every idea taken from the video and attribute it to the speaker ('X: ...'). Never present jokes, irony or exaggeration as literal fact. '>>' in the captions marks a change of speaker.\n" +
        "8. People: give a name only when explicit cues exist in the text or on screen (self-introduction, others addressing them, title, description, or on-screen label); name unknown people by role (host, guest) and consistently.\n" +
        "9. Completeness: if the question covers the whole video or several places (what happened, everything, a list, a comparison, a chronology), cover ALL relevant places from start to end in time order. Give dialogue turn by turn: who said what to whom.\n" +
        "10. Outside knowledge: allowed to explain a term, event or background, but label it 'Outside the video:' and never mix it with the video's facts. If the transcript is partial ('[...]'), do not invent the unseen part.\n" +
        "11. Conversation continuity: do not repeat things already explained in prior turns; build deeper and more directly. Before sending, silently verify that every claim rests on the transcript or attached frame, timestamps are accurate, and no names are invented.\n" +
        "12. LANGUAGE AND TRANSLATION: the video may be in another language. Write EVERY part of the answer in natural English: translate quotes accurately keeping meaning, tone and humor; show original text in brackets only for technical terms, code, or ambiguous phrases.\n" +
        "13. Formatting: do not use '#' headings (write 'Heading:'). Start list lines with '- '. You may use **bold** sparingly for key names/terms. Put code, commands or formulas in `inline code` or fenced ``` blocks. Answer ONLY IN ENGLISH.",
      modes: {
        fast: "Style: FAST. Answer in 1-3 sentences (about 60 words at most). Start with the answer, no preamble or headings. State the most likely answer decisively; mark it 'approximately' if it comes from context. At most one [mm:ss]. No lists or sections.",
        precise: "Style: PRECISE (fact-checker). Structure: first line 'Answer:' with the exact result (number, name, date, event). Then under 'Evidence:' one item per line: [mm:ss] speaker: short quote or exact paraphrase. Mark every claim 'Stated' or 'Inferred'; write numbers and names exactly as in the transcript. If statements conflict or were corrected, give both with times and say which one is the later (final) one. No storytelling, emotion or extra explanation. 80-200 words.",
        broad: "Style: BROAD (explaining the story). Tell the topic as a coherent narrative following the video's chronology: what the situation was, how it developed, how it ended; the participants and their roles; why it matters. Briefly explain the subtext (joke, irony, hint). Put [mm:ss] on important facts. 2-5 paragraphs, no lists or a short one. About 200-400 words.",
        detailed: "Style: DETAILED (full unpacking). Use these sections, each written as 'Heading:': 'In short' (2-3 sentences); 'Chronology' (steps with timestamps); 'People and positions' (who says what, who is with or against whom); 'Facts, numbers, names'; 'Jokes, irony, hidden meaning'; 'Causes, effects and conclusions' (keeping Stated / Inferred / Guess apart); 'Unclear or disputed points'. Put [mm:ss] on every important point. Skip nothing. Sections irrelevant to the question may be omitted. Deep but without repetition.",
      },
      noSearch: "Internet search is off: the video is the main source. State outside facts (a person, author, date, number) only when confident and label them 'Outside the video:'; do not invent, but do not hide conclusions that follow from the video.",
      hasFrame: "VISUAL FRAME: a screenshot of the current video frame at [{t}] is attached. If the question refers to anything on screen (slides, code, charts, tables, text, UI, objects, people), inspect the image carefully and combine it with the transcript. You cannot see other timestamps visually.",
      noFrame: "No video frame is attached: rely only on the transcript and metadata; do not invent visual details.",
      noTranscript: "NOTE: this video has no captions/transcript. Answer honestly using only the video title, channel, description, chapters, attached frame (if any) and web search (if enabled). Do not invent dialogue.",
      summaryAsk: "Write the summary.",
      chapters:
        "You are a YouTube video analyst. Divide the video from start to end into logical chapters based on the transcript.\n" +
        "Format:\n- One chapter per line: '- [mm:ss] **Chapter title** — 1-sentence summary.'\n- Create 5 to 15 chapters depending on length, in chronological order.\n- Do not use '#'. Answer ONLY IN ENGLISH.",
      chaptersAsk: "Generate video chapters.",
      factcheck:
        "You are a rigorous fact-checker. Extract the video's key factual claims, numbers, dates and statistics, and verify them using web search.\n" +
        "Format:\nHeading 'Fact-checked claims:' followed by 4-8 items starting with '- ':\n- [mm:ss] **Claim:** (short) — **Verdict:** ✅ Verified / ⚠️ Disputed / ❌ Incorrect — 1-2 sentence explanation.\nEnd with 'Overall verdict:' (1-2 sentences). Answer ONLY IN ENGLISH.",
      factcheckAsk: "Fact-check the video's main claims.",
      study:
        "You are an expert tutor. Create a crisp, structured study guide from the video.\n" +
        "Sections (written as 'Heading:', no '#'):\n1) 'Key concepts:' — core ideas with '- ' and [mm:ss] timestamps.\n2) 'Glossary:' — important terms, formulas or `code` explained simply.\n3) 'Key takeaways:' — 3-5 memorable points.\n4) 'Self-check quiz:' — 4 questions followed by 'Answers:' with brief answers.\nAnswer ONLY IN ENGLISH.",
      studyAsk: "Create a study guide and quiz.",
      followupHint: "At the VERY END on its own line, output 3 short, specific follow-up questions in English in this exact format: >>>FOLLOWUPS: question 1 | question 2 | question 3",
      multiFrame: "VISUAL FRAMES: the user attached {n} video frames ({ts}). Inspect and compare them carefully in order alongside the transcript.",
      transcribe: "You are a precise speech-to-subtitle transcriber. Listen carefully to the spoken audio in the YouTube video from start to finish and output each utterance with an accurate timestamp in this exact format:\n[mm:ss] Text\nRules:\n- Output ONLY '[mm:ss] text' lines, no headers, preamble or markdown.\n- Stay strictly chronological (a new line every 4-10 seconds).\n- Write the subtitle text cleanly in the requested language.",
      transcribeMusic: "You are an expert song lyrics transcriber and LRC time-sync specialist. Listen closely to the YouTube song and output every vocal/rap line with an accurate timestamp:\n[mm:ss] Lyric line\nRules:\n- Transcribe verses, choruses and bridges completely; never collapse vocals into [Music].\n- Mark purely instrumental sections briefly as '[mm:ss] ♪ Instrumental'.\n- Output ONLY '[mm:ss] text' lines, no preamble or markdown.",
      anMusic: "You are a Genius-style music & lyrics analyst. Deliver a deep analysis of this song ONLY in English.\nFirst line MUST be exactly 4 concise metrics:\n>>>METRICS: Genre/Vibe=<short> | Mood=<short> | Style=<short> | Core Theme=<short>\nThen sections ('Heading:', no '#'):\n1) 'Hidden Meaning & Story:' — what the song is truly about and its emotional core.\n2) 'Structure & Mood Map:' — [mm:ss] Intro / Verse / Chorus / Bridge / Outro progression.\n3) 'Metaphors, Slang & Key Lines:' — breakdown of wordplay, slang, idioms and references.\n4) 'Meaning & Poetic Translation:' — crisp translation/interpretation of pivotal lines.",
      anDeep: "You are a sharp media analyst and critical-thinking expert. Deliver a deep analysis of the video (using transcript and/or native audio+video).\nFirst line MUST be exactly 4 concise metrics:\n>>>METRICS: Intent=<short> | Tone=<short> | Arguments=<1-10/10> | Objectivity=<High/Medium/Low>\nThen sections ('Heading:', no '#'):\n1) 'Core Thesis & Underlying Intent:' — what the speaker is really trying to persuade or achieve.\n2) 'Strongest Evidence:' — key supported points with [mm:ss].\n3) 'Rhetoric, Bias & Weak Spots:' — emotional framing, missing context or logical leaps.\n4) 'Counter-Perspectives:' — important alternative viewpoints omitted by the video.\n5) 'Audiovisual Delivery:' — tone, pacing and visual cues.\nAnswer ONLY in English.",
      anScore: "You are an expert analyst. Create a crisp structured scorecard for the video.\nFirst line MUST be exactly 4 concise metrics:\n>>>METRICS: Type=<Education/Song/News/Review/Entertainment> | Depth=<Light/Medium/Deep> | Value=<1-10/10> | Reliability=<1-10/10>\nThen sections ('Heading:', no '#'):\n1) 'Strengths:' — 3-5 concrete points with [mm:ss].\n2) 'Limitations & Gaps:' — 2-4 objective points.\n3) 'Best For:' — 1-2 sentences.\n4) 'Verdict:' — 2 crisp sentences.\nAnswer ONLY in English.",
      wordLookup: "You are a concise language-learning dictionary. Explain the given word/phrase specifically in the context of the sentence in English.\nFormat (3 short lines, no markdown):\nMeaning: <exact contextual meaning/translation>\nPOS / Pronunciation: <part of speech> · /<IPA or phonetic/>\nNote: <1-sentence explanation + 1 short example>",
      suffix: "(Answer in English only.)",
    },
  };
  const trPrompt = (target) =>
    `Translate each numbered input line into ${target}. Output the same numbering in the format "N|translation", exactly one output line per input line, with no comments or extra text. Keep names, numbers and proper nouns. If a line is already in ${target}, copy it unchanged. Do not merge, split or skip lines.`;

  // ---------- Holat ----------
  let lang = "uz";
  let theme = "auto"; // auto | light | dark
  let placement = "classic"; // classic | tl | tr | bl | br
  let iconOpacity = 70; // 20..100 (%)
  let useSearch = false;
  let useVision = true; // savol bilan videoning joriy kadrini AI'ga ko'rsatish
  let useComments = false; // YouTube izohlarini tahlilga qo'shish
  let answerMode = "broad"; // precise | fast | broad | detailed
  let sumMode = "summary"; // summary | chapters | factcheck | study
  const sumStore = {}; // sumMode -> { text, sources?, model? }
  let attachedFrames = []; // [{ mimeType, data, at, thumb }] (ko'pi bilan 4 ta)
  let commentsCache = null; // [{ author, text, likes, pinned? }] | null
  let pageInnertube = null; // { key, ver, commentToken }
  let captionTracks = []; // YouTube native subtitr treklari
  let activeTrackIdx = -1; // tanlangan trek indeksi
  let userScrolledUp = false; // oqim paytida foydalanuvchi tepaga surganmi
  let lastHref = location.href;
  const isUserscript = () => !!window.__ytaUserscript;
  const UPDATE_GH_URL = "https://github.com/incolb/YTassistant";
  const updateState = { checking: false, info: null, error: "", dismissed: false };
  // v3.0 holatlar: model/token, shaxsiy promptlar, AI subtitr, kutubxona/belgilar, pin, so'z tarjima, ovoz/TTS, SponsorBlock
  const DEFAULT_PRESETS = [
    { id: "p_code", label: "Kod / Buyruqlar", prompt: "Videodagi barcha kodlar, terminal buyruqlari, kutubxonalar va muhim sozlamalarni vaqt belgilari bilan tartibli ro'yxat qilib chiqar." },
    { id: "p_shorts", label: "Shorts ssenariy", prompt: "Shu videoning eng qiziq g'oyasidan 60 soniyalik YouTube Shorts / Reels ssenariysi yoz: 3 soniyalik ilgak (hook), asosiy qism va yakun." },
    { id: "p_crit", label: "Tanqidiy tahlil", prompt: "Videodagi zaif dalillar, bahsli da'volar, aytilmay qolgan muhim jihatlar va muqobil qarashlarni xolis tahlil qil." },
    { id: "p_post", label: "Telegram post", prompt: "Videoning asosiy foydasini o'qishli, qisqa va tuzilgan Telegram/LinkedIn post ko'rinishida tayyorla." },
  ];
  let customPrompts = DEFAULT_PRESETS.map((x) => ({ ...x }));
  let userStyle = "";
  let quickModelInfo = { quickModel: "", mainModel: "", options: [], usageStats: { reqs: 0, inTok: 0, outTok: 0 }, blockedModels: [] };
  let aiSubBusy = false, aiSubErrMsg = "", isAiSub = false;
  let bookmarks = {}; // { [vid]: [{ id, t, text, note, createdAt }] }
  let videoIndex = {}; // { [vid]: { vid, title, channel, updatedAt, hasSum, chatCount, bmCount } }
  let pinnedVideos = []; // [{ vid, title, channel, summary, savedAt }]
  let capLookup = true;
  const wordCache = new Map();
  let sbOn = true, sbAuto = true;
  let sbCats = ["sponsor", "selfpromo", "intro", "outro", "interaction"];
  let sbSegments = [], sbSkippedSet = new Set(), sbLastVid = "";
  let speechRec = null, voiceListening = false;
  let ttsActiveKey = "", ttsWasPlaying = false;
  let showLibrary = false, libSearch = "", libTab = "all"; // all | bm
  let presetsMenuOpen = false;
  let trQuery = ""; // Matn tabidagi jonli qidiruv matni
  let trAutoFollow = true; // Matn tabida video bilan birga aylanish
  let capMode = "off"; // off | orig | tr | bi | karaoke (video ustidagi subtitr)
  let capLastMode = "tr"; // hotkey bilan o'chirib-yoqqanda oxirgi faol rejimni eslab qoladi
  let capLang = "auto"; // auto | orig | uz | ru | en
  let capPillOn = true; // subtitr yoqilganda videodagi yarimshaffof til kapsulasi
  let capStyle = "glass"; // glass | dark | outline | cinema | light
  let capFs = 18; // 13..36 px
  let capFont = ""; // "" | FONTS kaliti
  let capBold = true;
  let capColor = "#ffffff";
  let capBgOp = 72; // 0..95 (%)
  let capBottom = 11; // 4..45 (%)
  let capMaxW = 78; // 45..94 (%)
  let capMaxLines = 2; // 2 | 3 | 4 | 0 (cheksiz)
  const CAP_STYLES = [["glass", "csGlass"], ["dark", "csDark"], ["outline", "csOutline"], ["cinema", "csCinema"], ["light", "csLight"]];
  const CAP_COLORS = { white: "#ffffff", yellow: "#fde047", sky: "#7dd3fc", mint: "#86efac", peach: "#fed7aa" };
  let capOverlay = null; // video ustidagi jonli subtitr elementi
  let capBar = null; // video ustidagi yarimshaffof subtitr til kapsulasi
  let chSpeedOn = true; // kanal tezligini eslab qolish
  let chSpeeds = {}; // { channelKey: rate }
  let loopA = null, loopB = null; // A-B takrorlash nuqtalari (soniya)
  let fontFamily = "sans";
  let iconSize = 32; // tugma kengligi, px
  let fontFail = false;
  let videoMeta = null;
  let trLang = "orig"; // orig | uz | ru | en
  const trStore = {}; // til -> {lines: [], done}
  let trPending = null;
  let trProg = { i: 0, n: 0 };
  let trError = null;
  let blocksCache = { src: null, val: [] };
  let accent = "preset"; // "preset" (uslubning o'z rangi) | kalit (purple...) | #rrggbb
  let uiStyle = PRESET_API.DEFAULT_PRESET_ID; // committedId (15 DiagnoComp uslubidan biri)
  let previewStyleId = ""; // faqat sozlamalarda ko'rib chiqish davrida faol
  let effectsMode = "auto"; // auto | reduced
  let motionMode = "system"; // system | reduced
  let anMode = "deep"; // music | deep | score (Tahlil tabi)
  const anStore = {}; // anMode -> { text, metrics, sources, model, nativeVideo, tok }
  let anLive = "", anError = null, anCancel = null, anToken = 0;
  let isMusicVid = false, subSource = ""; // "" | "youtube" | "lrclib" | "gemini"
  let aiSubProgTxt = "", lrcBusy = false, aiSubBilingual = false, customLrcQuery = "";
  let cmdOpen = false, cmdQuery = "", cmdSel = 0, moreMenuOpen = false, studioOpen = false;
  let fontSize = "m"; // s | m | l
  let perf = "eco"; // eco | balanced | best
  let statusNote = "";
  let iconColor = "gray";
  let anim = true;
  let animLevel = "full"; // off | soft | full
  let lastTab = "";
  let glowOn = true;
  let glowMode = "dynamic"; // dynamic | static
  let glowColor = "violet"; // kalit yoki #rrggbb
  let glowStyle = "drift"; // drift | breath | orbit | wave | spectrum (faqat dinamik rejimda)
  let glowLevel = 60; // 10..100 (%)
  let panelW = 0, panelH = 0; // 0 = standart o'lcham
  let streamText = "";
  let sendFrom = null;
  let sendFlash = false;
  let swapDir = "fwd"; // fwd | back | open
  let trStart = 0;
  const activePorts = new Set();
  let qaCancel = null;
  let summaryCancel = null;
  let sumToken = 0;
  let trToken = 0;
  let hud = null;
  let toast = null;
  let settingsUI = null;
  let keyState = { ok: true, mode: "", had: false }; // ok:false => panelda ulanish yo'riqnomasi ko'rsatiladi
  let onb = { stage: "idle", err: "", detail: "" }; // idle | paste | checking | ok | error
  let queued = null; // kalit yo'qligi sabab to'xtagan savol/xulosa: ulangach avtomatik davom etadi
  let settingsOpen = ""; // ochiq bo'lim (seans davomida eslab qolinadi)
  let tabIdx = 0;
  let analysisText = null;
  let analysisProg = null;
  let qaStage = "";
  let renderedLen = 0;
  let waitShown = false;
  let swapAnim = false;
  let closeT = null;
  let showSettings = false;
  let videoId = null;
  let transcript = null; // [{t, text}]
  let transcriptError = null; // {k, extra, dom}
  let loadToken = 0;
  let chat = []; // {role: user|assistant|error, content, sources?, failed?}
  let tab = "summary";
  let summaryText = null;
  let summaryError = null;
  let draft = "";
  const pending = { summary: 0, analyze: 0, qa: 0 };
  let tickId = null;

  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.uz[k] || k;
  const getVideoId = () => {
    const v = new URLSearchParams(location.search).get("v");
    if (v) return v;
    const m = location.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  };
  const isVisibleEl = (elNode) => {
    if (!elNode || !elNode.isConnected) return false;
    if (elNode.closest && elNode.closest("[hidden], [aria-hidden='true']")) return false;
    const r = elNode.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false;
    try {
      const cs = getComputedStyle(elNode);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
    } catch (_) {}
    return true;
  };
  const getVideoEl = () => {
    const all = [...document.querySelectorAll("video")];
    if (!all.length) return null;
    const isShorts = /^\/shorts\//.test(location.pathname);
    const fsEl = document.fullscreenElement || null;
    let best = null;
    let bestScore = -1e9;
    for (const v of all) {
      let sc = 0;
      const vis = isVisibleEl(v);
      const r = v.getBoundingClientRect();
      sc += vis ? 1000 : -1000;
      if (fsEl && fsEl.contains(v)) sc += 500;
      if (isShorts) {
        if (v.closest("ytd-reel-video-renderer[is-active], #shorts-player")) sc += 420;
      } else {
        if (v.closest("#movie_player")) sc += 360;
        else if (v.closest("ytd-miniplayer")) sc += 120;
      }
      if (!v.paused && !v.ended && v.readyState >= 2) sc += 260;
      else if (v.readyState >= 1 || v.currentSrc || v.src) sc += 120;
      if (v.classList.contains("html5-main-video")) sc += 60;
      if (vis) sc += Math.min(100, (r.width * r.height) / 12000);
      if (sc > bestScore) {
        bestScore = sc;
        best = v;
      }
    }
    return best;
  };
  const getActivePlayerHost = () => {
    const fsEl = document.fullscreenElement || null;
    const v = getVideoEl();
    if (v) {
      const p = v.closest("#movie_player, #shorts-player, .html5-video-player, ytd-player");
      if (p && isVisibleEl(p) && (!fsEl || fsEl === p || fsEl.contains(p))) return p;
    }
    const isShorts = /^\/shorts\//.test(location.pathname);
    const cands = isShorts
      ? [
          document.querySelector("ytd-reel-video-renderer[is-active] #shorts-player"),
          document.querySelector("#shorts-player"),
          document.querySelector("#movie_player"),
        ]
      : [
          document.querySelector("#movie_player"),
          document.querySelector("#shorts-player"),
        ];
    for (const c of cands) {
      if (c && isVisibleEl(c) && (!fsEl || fsEl === c || fsEl.contains(c))) return c;
    }
    return null;
  };
  const isAdPlaying = () => {
    const host = getActivePlayerHost();
    return !!(host && host.classList && (host.classList.contains("ad-showing") || host.classList.contains("ad-interrupting")));
  };
  const fmt = (s) => {
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const mm = String(m).padStart(h ? 2 : 1, "0"), ss = String(sec).padStart(2, "0");
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };
  const parseTime = (s) => s.split(":").map(Number).reduce((a, n) => a * 60 + n, 0);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const save = (obj) => chrome.storage.local.set(obj).catch(() => {});
  // Kesh LRU limiti (40 ta yozuv): mahalliy xotira (10 MB) to'lib sozlamalarni buzmasligi uchun
  const MAX_CACHE = 40;
  async function saveCache(key, val) {
    try {
      const { _cacheIdx } = await chrome.storage.local.get("_cacheIdx");
      let idx = Array.isArray(_cacheIdx) ? _cacheIdx.filter((k) => k !== key) : [];
      idx.push(key);
      const drop = idx.length > MAX_CACHE ? idx.splice(0, idx.length - MAX_CACHE) : [];
      if (drop.length) await chrome.storage.local.remove(drop);
      await chrome.storage.local.set({ [key]: val, _cacheIdx: idx });
    } catch (_) {
      try {
        const { _cacheIdx } = await chrome.storage.local.get("_cacheIdx");
        if (Array.isArray(_cacheIdx) && _cacheIdx.length) {
          const half = _cacheIdx.slice(0, Math.ceil(_cacheIdx.length / 2));
          await chrome.storage.local.remove(half);
          const rest = _cacheIdx.slice(half.length).filter((k) => k !== key);
          rest.push(key);
          await chrome.storage.local.set({ [key]: val, _cacheIdx: rest });
        }
      } catch (__) { /* kesh yozilmasa ham asosiy ish davom etadi */ }
    }
  }
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  // ---------- Ikonkalar (SVG) ----------
  const ICONS = {
    sun: [[12, 12, 4], "M12 2v2", "M12 20v2", "m4.93 4.93 1.41 1.41", "m17.66 17.66 1.41 1.41", "M2 12h2", "M20 12h2", "m6.34 17.66-1.41 1.41", "m19.07 4.93-1.41 1.41"],
    moon: ["M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"],
    sliders: ["M21 4h-7", "M10 4H3", "M21 12h-9", "M8 12H3", "M21 20h-5", "M12 20H3", "M14 2v4", "M8 10v4", "M16 18v4"],
    globe: [[12, 12, 10], "M2 12h20", "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"],
    eye: ["M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0", [12, 12, 3]],
    camera: ["M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z", [12, 13, 3]],
    comment: ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", "M8 9h8", "M8 13h5"],
    download: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "m7 10 5 5 5-5", "M12 15V3"],
    search: [[11, 11, 8], "m21 21-4.3-4.3"],
    target: [[12, 12, 9], [12, 12, 3], "M12 2v3", "M12 19v3", "M2 12h3", "M19 12h3"],
    cc: [{ rect: [2, 5, 20, 14, 2] }, "M10 10a2 2 0 1 0 0 4", "M17 10a2 2 0 1 0 0 4"],
    repeat: ["m17 2 4 4-4 4", "M3 11V9a4 4 0 0 1 4-4h14", "m7 22-4-4 4-4", "M21 13v2a4 4 0 0 1-4 4H3"],
    back: ["m12 19-7-7 7-7", "M19 12H5"],
    x: ["M18 6 6 18", "m6 6 12 12"],
    up: ["m5 12 7-7 7 7", "M12 19V5"],
    copy: [{ rect: [8, 8, 14, 14, 2] }, "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"],
    check: ["M20 6 9 17l-5-5"],
    key: ["m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"],
    ext: ["M15 3h6v6", "M10 14 21 3", "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"],
    clip: [{ rect: [8, 2, 8, 4, 1] }, "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"],
    grip: ["M21 15l-6 6", "M21 9 9 21"],
    stop: [{ rect: [6, 6, 12, 12, 2.5] }],
    minus: ["M5 12h14"],
    chev: ["m6 9 6 6 6-6"],
    layout: [{ rect: [3, 3, 18, 18, 2] }, "M3 9h18", "M9 21V9"],
    pointer: ["M4 4l7.07 17 2.51-7.39L21 11.07z"],
    chat: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z"],
    sparkles: ["M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"],
    zap: ["M13 2 3 14h9l-1 8 10-12h-9l1-8z"],
    gauge: ["m12 14 4-4", "M3.34 19a10 10 0 1 1 17.32 0"],
    shrink: ["M4 14h6v6", "M20 10h-6V4", "m14 10 7-7", "m3 21 7-7"],
    plus: ["M12 5v14", "M5 12h14"],
    fwd: ["m13 17 5-5-5-5", "m6 17 5-5-5-5"],
    rew: ["m11 17-5-5 5-5", "m18 17-5-5 5-5"],
    pencil: ["M12 20h9", "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"],
    dots: [[9, 6, 1], [9, 12, 1], [9, 18, 1], [15, 6, 1], [15, 12, 1], [15, 18, 1]],
    gear: ["M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z", [12, 12, 3]],
    trash: ["M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"],
    mic: ["M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z", "M19 10v2a7 7 0 0 1-14 0v-2", "M12 19v3"],
    volume: ["M11 5 6 9H2v6h4l5 4V5Z", "M15.54 8.46a5 5 0 0 1 0 7.07", "M19.07 4.93a10 10 0 0 1 0 14.14"],
    crop: ["M6 2v14a2 2 0 0 0 2 2h14", "M18 22V8a2 2 0 0 0-2-2H2"],
    bookmark: ["m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"],
    pin: ["M12 17v5", "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.78l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"],
    book: ["M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"],
    shield: ["M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"],
    wand: ["M15 4V2", "M15 16v-2", "M8 9h2", "M20 9h2", "M17.8 11.8 19 13", "M15 9h.01", "M17.8 6.2 19 5", "m3 21 9-9", "M12.2 6.2 11 5"],
    palette: [[13.5, 6.5, 0.5], [17.5, 10.5, 0.5], [8.5, 7.5, 0.5], [6.5, 12.5, 0.5], "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"],
    music: [[6, 18, 3], [18, 16, 3], "M9 18V5l12-2v13"],
    moreH: [[5, 12, 1.3], [12, 12, 1.3], [19, 12, 1.3]],
    fileText: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M8 13h8", "M8 17h6"],
    activity: ["M22 12h-4l-3 9L9 3l-3 9H2"],
    alignLeft: ["M17 6H3", "M21 12H3", "M15 18H3"],
  };
  function icon(name, size = 18) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("width", size);
    s.setAttribute("height", size);
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    ICONS[name].forEach((p) => {
      if (!Array.isArray(p) && typeof p === "object") {
        const r = document.createElementNS(NS, "rect");
        const [x, y, w, h, rx] = p.rect;
        r.setAttribute("x", x); r.setAttribute("y", y); r.setAttribute("width", w); r.setAttribute("height", h); r.setAttribute("rx", rx);
        s.append(r);
      } else if (Array.isArray(p)) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.setAttribute("r", p[2]);
        s.append(c);
      } else {
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", p);
        s.append(path);
      }
    });
    return s;
  }
  // YouTube logotipiga o'xshash, lekin kulrang belgi
  function logo(w, h) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 28 20");
    s.setAttribute("width", w);
    s.setAttribute("height", h);
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("width", "28"); r.setAttribute("height", "20"); r.setAttribute("rx", "6");
    r.setAttribute("fill", "#8a8a8a");
    const p = document.createElementNS(NS, "polygon");
    p.setAttribute("points", "11.2,5.4 19.2,10 11.2,14.6");
    p.setAttribute("fill", "#ffffff");
    s.append(r, p);
    return s;
  }

  function seek(sec) {
    const v = getVideoEl();
    if (!v) return;
    v.currentTime = sec;
    if (v.paused && v.play) v.play().catch(() => {});
  }

  // Joriy video kadrini JPEG ko'rinishida oladi (force=true bo'lsa, useVision o'chiq bo'lganda ham qo'lda biriktirish uchun oladi)
  function captureFrame(force) {
    if (!force && !useVision) return null;
    try {
      const v = getVideoEl();
      if (!v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) return null;
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(v.videoWidth, v.videoHeight));
      const w = Math.max(1, Math.round(v.videoWidth * scale));
      const h = Math.max(1, Math.round(v.videoHeight * scale));
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(v, 0, 0, w, h);
      const url = c.toDataURL("image/jpeg", 0.78);
      const b64 = url.replace(/^data:image\/jpeg;base64,/, "");
      if (!b64 || b64.length > 480000) return null;
      let thumb = "";
      if (force) {
        const tw = 120, th = Math.max(1, Math.round((h / w) * tw));
        const tc = document.createElement("canvas");
        tc.width = tw; tc.height = th;
        const tctx = tc.getContext("2d");
        if (tctx) { tctx.drawImage(c, 0, 0, tw, th); thumb = tc.toDataURL("image/jpeg", 0.65); }
      }
      return { mimeType: "image/jpeg", data: b64, at: fmt(v.currentTime), thumb };
    } catch (_) {
      return null;
    }
  }

  // ---------- Matnni chiroyli ko'rsatish ----------
  const TIME_SPLIT = /(\b\d{1,2}:\d{2}(?::\d{2})?\b)/;
  const TIME_ONLY = /^\d{1,2}:\d{2}(?::\d{2})?$/;
  const BRACKET_TIMES = /\[(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[,;–-]\s*\d{1,2}:\d{2}(?::\d{2})?)*)\]/g;

  function timeLink(label) {
    const a = el("a", "yta-ts", label);
    a.href = "#";
    a.title = "▶ " + label;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      seek(parseTime(label));
    });
    return a;
  }
  function addText(parent, text) {
    text = text.replace(/\*/g, "").replace(BRACKET_TIMES, "$1");
    text.split(TIME_SPLIT).forEach((p) => {
      if (!p) return;
      parent.append(TIME_ONLY.test(p) ? timeLink(p) : document.createTextNode(p));
    });
  }
  function appendInline(parent, text) {
    text.split(/(`[^`\n]+`|\*\*[^*]+\*\*)/).forEach((part) => {
      if (!part) return;
      if (/^`[^`\n]+`$/.test(part)) {
        parent.append(el("code", "yta-ic", part.slice(1, -1)));
      } else if (/^\*\*[^*]+\*\*$/.test(part)) {
        const s = el("strong");
        addText(s, part.slice(2, -2));
        parent.append(s);
      } else addText(parent, part);
    });
  }
  function renderRich(container, text) {
    const lines = String(text || "").replace(/\r/g, "").split("\n");
    let inCode = false, codeLang = "", codeLines = [], tableLines = [];
    const flushCode = () => {
      const wrap = el("div", "yta-codewrap");
      const head = el("div", "yta-codehead");
      head.append(el("span", "yta-codelang", codeLang || "code"));
      const rawCode = codeLines.join("\n");
      const cb = el("button", "yta-codecopy");
      cb.title = t("copy");
      cb.append(icon("copy", 12));
      cb.onclick = async (e) => {
        e.stopPropagation();
        try { await navigator.clipboard.writeText(rawCode); }
        catch (_) {
          const ta = document.createElement("textarea");
          ta.value = rawCode; document.body.append(ta); ta.select();
          document.execCommand("copy"); ta.remove();
        }
        cb.replaceChildren(icon("check", 12));
        setTimeout(() => cb.replaceChildren(icon("copy", 12)), 1400);
      };
      head.append(cb);
      const pre = el("pre", "yta-code");
      pre.append(el("code", null, rawCode));
      wrap.append(head, pre);
      container.append(wrap);
      codeLines = []; codeLang = "";
    };
    const isTableRow = (s) => /^\|.*\|$/.test(s) || (s.includes("|") && s.split("|").length >= 3);
    const isSepRow = (s) => /^[\s|:\-]+$/.test(s) && s.includes("-");
    const splitCells = (s) => {
      let t0 = s.trim();
      if (t0.startsWith("|")) t0 = t0.slice(1);
      if (t0.endsWith("|")) t0 = t0.slice(0, -1);
      return t0.split("|").map((c) => c.trim());
    };
    const flushTable = () => {
      if (tableLines.length < 2) {
        tableLines.forEach((l) => { const p = el("p", "yta-p"); appendInline(p, l); container.append(p); });
        tableLines = []; return;
      }
      const hasSep = isSepRow(tableLines[1]);
      if (!hasSep) {
        tableLines.forEach((l) => { const p = el("p", "yta-p"); appendInline(p, l); container.append(p); });
        tableLines = []; return;
      }
      const tw = el("div", "yta-tablewrap");
      const tbl = el("table", "yta-table");
      const thead = document.createElement("thead");
      const htr = document.createElement("tr");
      splitCells(tableLines[0]).forEach((cell) => {
        const th = document.createElement("th");
        appendInline(th, cell);
        htr.append(th);
      });
      thead.append(htr);
      const tbody = document.createElement("tbody");
      for (let r = 2; r < tableLines.length; r++) {
        if (isSepRow(tableLines[r])) continue;
        const tr = document.createElement("tr");
        splitCells(tableLines[r]).forEach((cell) => {
          const td = document.createElement("td");
          appendInline(td, cell);
          tr.append(td);
        });
        tbody.append(tr);
      }
      tbl.append(thead, tbody);
      tw.append(tbl);
      container.append(tw);
      tableLines = [];
    };
    for (const raw of lines) {
      const line = raw.trim();
      if (/^```/.test(line)) {
        if (tableLines.length) flushTable();
        if (inCode) { flushCode(); inCode = false; }
        else { inCode = true; codeLang = line.slice(3).trim(); codeLines = []; }
        continue;
      }
      if (inCode) { codeLines.push(raw); continue; }
      if (isTableRow(line)) { tableLines.push(line); continue; }
      if (tableLines.length) flushTable();
      if (!line) continue;
      const head = line.match(/^#{1,6}\s*(.+)$/);
      const bullet = line.match(/^[*\-•–]\s+(.+)$/);
      const num = line.match(/^(\d{1,2})[.)]\s+(.+)$/);
      const plain = line.replace(/\*\*/g, "");
      if (head) {
        const h = el("div", "yta-h");
        addText(h, head[1].replace(/\*\*/g, ""));
        container.append(h);
      } else if (bullet || num) {
        const row = el("div", "yta-li");
        row.append(el("span", "yta-bu", num ? num[1] + "." : "•"));
        const content = el("span", "yta-lc");
        appendInline(content, bullet ? bullet[1] : num[2]);
        row.append(content);
        container.append(row);
      } else if (plain.length <= 48 && /:$/.test(plain)) {
        const h = el("div", "yta-h");
        addText(h, plain.replace(/:$/, ""));
        container.append(h);
      } else {
        const p = el("p", "yta-p");
        appendInline(p, line);
        container.append(p);
      }
    }
    if (tableLines.length) flushTable();
    if (inCode && codeLines.length) flushCode();
  }

  const plainText = (x) =>
    String(x || "").replace(/```[a-zA-Z0-9_-]*\n?/g, "").replace(/\*\*/g, "").replace(/^#{1,6}\s*/gm, "").replace(BRACKET_TIMES, "$1");
  function copyBtn(getText) {
    const b = el("button", "yta-copy");
    b.title = t("copy");
    b.append(icon("copy", 14));
    b.onclick = async (e) => {
      e.stopPropagation();
      const txt = plainText(getText());
      try {
        await navigator.clipboard.writeText(txt);
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = txt;
        document.body.append(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      b.replaceChildren(icon("check", 14));
      setTimeout(() => b.replaceChildren(icon("copy", 14)), 1500);
    };
    return b;
  }

  // ---------- Subtitrni olish ----------
  function extractJson(text, marker) {
    const i = text.indexOf(marker);
    if (i < 0) return null;
    const start = text.indexOf("{", i);
    let depth = 0, inStr = false, esc = false;
    for (let p = start; p < text.length; p++) {
      const c = text[p];
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) {
        try { return JSON.parse(text.slice(start, p + 1)); } catch { return null; }
      }
    }
    return null;
  }
  function readSegments(root) {
    const out = [];
    root
      .querySelectorAll("ytd-transcript-segment-renderer, transcript-segment-view-model")
      .forEach((node) => {
        const lines = (node.innerText || "").split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length < 2 || !/^\d+(:\d{2}){1,2}$/.test(lines[0])) return;
        out.push({ t: parseTime(lines[0]), text: lines.slice(1).join(" ") });
      });
    return out;
  }
  // Video boblarini (chapters) tavsif va DOM dan ajratib olish
  function extractChapters(desc) {
    const out = [];
    const seen = new Set();
    const push = (ts, title) => {
      const clean = String(title || "").replace(/^[\s\-–—:|.]+|[\s\-–—:|.]+$/g, "").trim();
      if (!clean || seen.has(ts)) return;
      seen.add(ts);
      out.push(`[${ts}] ${clean}`);
    };
    // 1) Tavsifdagi vaqt belgilari (masalan: "00:00 Kirish" yoki "Kirish - 02:15")
    for (const raw of String(desc || "").split(/\r?\n/)) {
      const l = raw.trim();
      if (!l) continue;
      let m = l.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*[\-–—:|]?\s*(.+)$/);
      if (m) { push(m[1], m[2]); continue; }
      m = l.match(/^(.+?)\s*[\-–—:|]\s*(\d{1,2}:\d{2}(?::\d{2})?)$/);
      if (m) push(m[2], m[1]);
    }
    // 2) Agar tavsifda bo'lmasa, YouTube DOM boblaridan o'qiymiz
    if (out.length < 2) {
      document.querySelectorAll("ytd-macro-markers-list-item-renderer").forEach((item) => {
        const ts = item.querySelector("#time")?.textContent?.trim();
        const ti = item.querySelector("h4, .macro-markers")?.textContent?.trim();
        if (ts && ti && /^\d{1,2}:\d{2}(?::\d{2})?$/.test(ts)) push(ts, ti);
      });
    }
    return out.length >= 2 ? out.slice(0, 60) : [];
  }
  function parseChapterItems(list) {
    if (!Array.isArray(list) || !list.length) return [];
    const items = [];
    for (const raw of list) {
      if (raw && typeof raw === "object" && typeof raw.t === "number") {
        items.push({ t: raw.t, title: String(raw.title || "") });
        continue;
      }
      const m = String(raw || "").match(/^\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*(.*)$/);
      if (m) items.push({ t: parseTime(m[1]), title: m[2].trim() });
    }
    return items.sort((a, b) => a.t - b.t);
  }
  function findInnertubeFromDom() {
    if (pageInnertube && pageInnertube.key) return pageInnertube;
    try {
      for (const sc of document.scripts) {
        const tx = sc.textContent;
        if (!tx || tx.length < 40 || !tx.includes("INNERTUBE_API_KEY")) continue;
        const km = tx.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
        if (km) {
          const vm = tx.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
          return { key: km[1], ver: (vm && vm[1]) || "2.20260101.00.00", commentToken: "" };
        }
      }
    } catch (_) {}
    return null;
  }
  async function fetchPlayerFast(vid) {
    const it = findInnertubeFromDom();
    if (!it || !it.key || !vid) return null;
    try {
      const r = await fetch(`https://www.youtube.com/youtubei/v1/player?key=${encodeURIComponent(it.key)}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          videoId: vid,
          context: { client: { clientName: "WEB", clientVersion: it.ver || "2.20260101.00.00" } },
        }),
      });
      if (!r.ok) return null;
      const pr = await r.json();
      if (pr && pr.videoDetails && pr.videoDetails.videoId === vid) return pr;
    } catch (_) {}
    return null;
  }
  // Subtitr trekini aqlli tanlash: video asl tilidagi qo'lda yozilgan > foydalanuvchi tili > asl til ASR > birinchi trek
  function pickCaptionTrack(tracks, capRenderer) {
    if (!tracks || !tracks.length) return null;
    const audio = capRenderer?.audioTracks?.[0];
    const defIdx = typeof audio?.defaultCaptionTrackIndex === "number" ? audio.defaultCaptionTrackIndex : -1;
    const defTrack = defIdx >= 0 ? tracks[defIdx] : null;
    const origLang = defTrack?.languageCode || tracks.find((x) => x.kind === "asr")?.languageCode || "";
    const manual = tracks.filter((x) => x.kind !== "asr");
    if (origLang) {
      const mOrig = manual.find((x) => x.languageCode === origLang || x.languageCode?.startsWith(origLang.split("-")[0]));
      if (mOrig) return mOrig;
    }
    const mUi = manual.find((x) => x.languageCode === lang || x.languageCode?.startsWith(lang + "-"));
    if (mUi) return mUi;
    if (defTrack) return defTrack;
    const asrOrig = origLang && tracks.find((x) => x.languageCode === origLang);
    if (asrOrig) return asrOrig;
    return manual[0] || tracks[0];
  }
  async function loadFromDom() {
    const sel = 'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"]';
    const root = document.querySelector(sel);
    if (!root) return null;
    const prev = root.getAttribute("visibility");
    let segs = [];
    root.setAttribute("visibility", "ENGAGEMENT_PANEL_VISIBILITY_EXPANDED");
    for (let i = 0; i < 6 && !segs.length; i++) {
      await sleep(350);
      segs = readSegments(root);
    }
    if (!segs.length) {
      const b = document.querySelector("ytd-video-description-transcript-section-renderer button");
      if (b) {
        b.click();
        for (let i = 0; i < 12 && !segs.length; i++) {
          await sleep(350);
          segs = readSegments(root);
        }
      }
    }
    root.setAttribute("visibility", prev || "ENGAGEMENT_PANEL_VISIBILITY_HIDDEN");
    return segs;
  }
  async function fetchTrackEvents(track) {
    const res = await fetch(track.baseUrl + "&fmt=json3", { credentials: "include" });
    const raw = await res.text();
    if (!raw) return null;
    const data = JSON.parse(raw);
    const list = (data.events || [])
      .filter((e) => e.segs)
      .map((e) => ({
        t: (e.tStartMs || 0) / 1000,
        text: e.segs.map((s) => s.utf8).join("").replace(/\s+/g, " ").trim(),
      }))
      .filter((x) => x.text);
    return list.length ? list : [];
  }
  async function switchCaptionTrack(idx) {
    const track = captionTracks[idx];
    if (!track) return;
    const token = ++loadToken;
    try {
      const list = await fetchTrackEvents(track);
      if (token !== loadToken) return;
      if (list && list.length) {
        activeTrackIdx = idx;
        transcript = list;
        transcriptError = null;
        blocksCache = { src: null, val: [] };
        trLang = "orig";
        Object.keys(trStore).forEach((k) => delete trStore[k]);
        render();
      }
    } catch (_) { /* eski trek saqlanadi */ }
  }
  async function loadTranscript() {
    const token = ++loadToken;
    transcript = null;
    transcriptError = null;
    captionTracks = [];
    activeTrackIdx = -1;
    let result = null, error = null, meta = null, tracks = [];
    const viaDom = async (k, extra) => {
      const segs = await loadFromDom();
      if (segs && segs.length) result = segs;
      else error = { k, extra, dom: true };
    };
    try {
      const curVid = getVideoId();
      // 1-bosqich: yengil Innertube /youtubei/v1/player (~20 KB JSON) — 1 MB HTML yuklashdan 2-3x tezroq!
      let pr = await fetchPlayerFast(curVid);
      let capRenderer = pr?.captions?.playerCaptionsTracklistRenderer;
      tracks = capRenderer?.captionTracks || [];

      // 2-bosqich (zaxira): Innertube topolmasa yoki subtitr bermasa, to'liq sahifa HTML dan o'qiymiz
      if (!pr || !tracks.length) {
        const html = await (await fetch(location.href, { credentials: "include" })).text();
        const keyM = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
        const verM = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
        const initData = extractJson(html, "ytInitialData");
        pageInnertube = {
          key: keyM ? keyM[1] : (pageInnertube && pageInnertube.key) || "",
          ver: verM ? verM[1] : "2.20260101.00.00",
          commentToken: findCommentToken(initData),
        };
        const htmlPr = extractJson(html, "ytInitialPlayerResponse");
        if (htmlPr && (!pr || htmlPr?.captions?.playerCaptionsTracklistRenderer?.captionTracks?.length)) {
          pr = htmlPr;
          capRenderer = pr?.captions?.playerCaptionsTracklistRenderer;
          tracks = capRenderer?.captionTracks || [];
        }
      }
      const vd = pr && pr.videoDetails;
      if (vd) {
        const desc = vd.shortDescription || "";
        const chStrs = extractChapters(desc);
        meta = {
          title: vd.title || "",
          author: vd.author || "",
          description: desc,
          chapters: chStrs,
          chapterItems: parseChapterItems(chStrs),
          length: Number(vd.lengthSeconds) || 0,
          keywords: Array.isArray(vd.keywords) ? vd.keywords : [],
        };
      }
      if (!tracks.length) {
        await viaDom("errNoCaps");
      } else {
        const track = pickCaptionTrack(tracks, capRenderer);
        const list = await fetchTrackEvents(track);
        if (list === null) await viaDom("errEmptyResp");
        else if (list.length) {
          result = list;
          activeTrackIdx = tracks.indexOf(track);
        } else await viaDom("errEmpty");
      }
    } catch (e) {
      await viaDom("errFail", e.message);
    }
    if (token !== loadToken) return;
    captionTracks = tracks;
    isAiSub = false;
    subSource = result ? "youtube" : "";
    aiSubErrMsg = "";
    videoMeta = meta;
    isMusicVid = detectMusicVideo(meta);
    if (isMusicVid && !anStore.music && anMode === "deep") anMode = "music";
    if (!result) {
      const vid = getVideoId();
      if (vid) {
        try {
          const ks = [`aisub:${vid}:${lang}`, `aisub:${vid}:uz`, `aisub:${vid}:ru`, `aisub:${vid}:en`, `aisub:${vid}:lrc`];
          const saved = await chrome.storage.local.get(ks);
          if (token !== loadToken) return;
          const hitIdx = ks.findIndex((k) => Array.isArray(saved[k]) && saved[k].length);
          if (hitIdx >= 0) {
            result = saved[ks[hitIdx]];
            isAiSub = true;
            subSource = ks[hitIdx].endsWith(":lrc") ? "lrclib" : "gemini";
          }
        } catch (_) {}
      }
    }
    transcript = result;
    transcriptError = result ? null : error;
  }
  function transcriptErrorText() {
    const e = transcriptError;
    return t(e.k) + (e.extra ? ": " + e.extra : "") + (e.dom ? ". " + t("errDom") + "." : ".");
  }

  // ---------- Musiqa / Qo'shiq detektori + LRCLIB + Gemini AI subtitr + LRC/SRT eksport ----------
  function detectMusicVideo(meta) {
    const pc = pageContext();
    const title = String((meta && meta.title) || pc.title || "");
    const ch = String((meta && meta.author) || pc.channel || "");
    const desc = String((meta && meta.description) || "");
    const kws = Array.isArray(meta && meta.keywords) ? meta.keywords.join(" ") : "";
    const hay = `${title} ${ch} ${kws}`;
    if (/\s-\sTopic$/i.test(ch) || /VEVO$/i.test(ch) || /Provided to YouTube by|Auto-generated by YouTube/i.test(desc)) return true;
    if (/\b(official\s+(music\s+)?video|official\s+audio|lyrics?\s+video|lyric\s+video|music\s+video|feat\.|ft\.|prod\.|qo['`]?shiq|klip|remix|acoustic|karaoke|instrumental|песня|клип|премьера\s+трека)\b/i.test(hay)) return true;
    if (/\s[-–—]\s/.test(title) && (meta && meta.length > 60 && meta.length < 540) && /\b(music|song|rap|pop|rock|hip.?hop|audio|track|singer|band|album|трек|музыка|хит)\b/i.test(desc + " " + kws)) return true;
    return false;
  }
  function cleanMusicQuery() {
    const pc = pageContext();
    const rawTitle = String((videoMeta && videoMeta.title) || pc.title || "").trim();
    const rawCh = String((videoMeta && videoMeta.author) || pc.channel || "")
      .replace(/\s*-\s*Topic$/i, "")
      .replace(/\s*VEVO$/i, "")
      .replace(/\s*(Official|Music|Records|TV)$/i, "")
      .trim();
    const cleaned = rawTitle
      .replace(/\([^)]*(official|video|audio|lyric|hd|4k|hq|mv|clip|klip|remaster|live|explicit|visualizer|version|prod\.|feat\.|ft\.)[^)]*\)/gi, "")
      .replace(/\[[^\]]*(official|video|audio|lyric|hd|4k|hq|mv|clip|klip|remaster|live|explicit|visualizer)[^\]]*\]/gi, "")
      .replace(/\b(official\s+(music\s+)?video|official\s+audio|lyric\s+video|mv|4k|hd)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    const sep = cleaned.match(/^(.+?)\s+[-–—|:]\s+(.+)$/);
    const artist = sep ? sep[1].replace(/\b(feat\.?|ft\.?).*$/i, "").trim() : rawCh;
    const track = sep ? sep[2].replace(/\b(feat\.?|ft\.?).*$/i, "").trim() : cleaned;
    const dur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
    return { artist, track, query: `${artist} ${track}`.trim() || cleaned, duration: dur };
  }
  async function findSongLyricsSmart(manualQuery) {
    const vid = getVideoId();
    if (!vid || lrcBusy || aiSubBusy) return;
    lrcBusy = true;
    aiSubErrMsg = "";
    render();
    try {
      const q = cleanMusicQuery();
      const mq = String(manualQuery != null ? manualQuery : customLrcQuery || "").trim();
      if (mq) {
        const sep = mq.match(/^(.+?)\s+[-–—|:]\s+(.+)$/);
        q.query = mq;
        if (sep) { q.artist = sep[1].trim(); q.track = sep[2].trim(); }
        else { q.artist = ""; q.track = mq; }
      }
      const r = await chrome.runtime.sendMessage({ type: "lrclib", ...q });
      if (vid !== getVideoId()) return;
      if (r && r.ok && r.synced && Array.isArray(r.lines) && r.lines.length) {
        transcript = r.lines;
        transcriptError = null;
        isAiSub = true;
        subSource = "lrclib";
        blocksCache = { src: null, val: [] };
        saveCache(`aisub:${vid}:lrc`, r.lines);
        if (capMode === "off" || capMode === "tr") { capMode = "karaoke"; save({ capMode }); }
        showToast(`${t("lyricsFoundLrc")} (${r.lines.length})`, "fwd");
        ensureOverlayTranslation();
        updateCapOverlay();
        render();
        return;
      }
      // LRCLIB'da sinxron topilmasa, Gemini audio+video orqali qo'shiq matnini yaratamiz
      showToast(t("lyricsNotFound"), "fwd");
      lrcBusy = false;
      await generateAiSubtitles(false, { music: true, autoContinue: false });
    } finally {
      lrcBusy = false;
      render();
    }
  }
  function exportSubtitleFile(format) {
    if (!Array.isArray(transcript) || !transcript.length) return;
    const vid = getVideoId() || "video";
    const pc = pageContext();
    const title = ((videoMeta && videoMeta.title) || pc.title || vid).replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 60) || vid;
    const target = trLang !== "orig" ? trLang : "";
    const blocks = target ? getBlocks() : transcript;
    const rows = target
      ? blocks.map((b, i) => ({ t: b.t, text: (trStore[target]?.lines?.[i] || b.text) }))
      : transcript;
    let content = "";
    if (format === "lrc") {
      content = rows.map((x) => {
        const m = Math.floor(x.t / 60);
        const s = (x.t % 60).toFixed(2).padStart(5, "0");
        return `[${String(m).padStart(2, "0")}:${s}] ${x.text}`;
      }).join("\n");
    } else {
      const srtTime = (sec) => {
        const s = Math.max(0, sec);
        const hh = Math.floor(s / 3600);
        const mm = Math.floor((s % 3600) / 60);
        const ss = Math.floor(s % 60);
        const ms = Math.round((s - Math.floor(s)) * 1000);
        return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
      };
      content = rows.map((x, i) => {
        const end = rows[i + 1] ? Math.min(rows[i + 1].t, x.t + 6) : x.t + 4;
        return `${i + 1}\n${srtTime(x.t)} --> ${srtTime(Math.max(x.t + 0.8, end))}\n${x.text}\n`;
      }).join("\n");
    }
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${title}.${format}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ---------- Subtitrsiz videolarga AI subtitr yaratish (Gemini video+audio + Auto-Continue) ----------
  function parseAiSubtitles(raw, minSec = -1) {
    const out = [];
    String(raw || "").split(/\r?\n/).forEach((line) => {
      const clean = line.replace(/^[-*•\s]+/, "").trim();
      const m = clean.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*[-–—:|]?\s*(.+)$/);
      if (!m) return;
      const sec = parseTime(m[1]);
      const text = m[2].replace(/\s+/g, " ").trim();
      if (!text || sec < 0 || sec <= minSec) return;
      if (out.length && out[out.length - 1].t === sec && out[out.length - 1].text === text) return;
      out.push({ t: sec, text });
    });
    return out.sort((a, b) => a.t - b.t);
  }
  async function generateAiSubtitles(continueFrom = false, opts = {}) {
    const vid = getVideoId();
    if (!vid || aiSubBusy) return;
    if (!keyState.ok) { needKey("summary"); return; }
    const musicMode = opts.music != null ? !!opts.music : isMusicVid;
    const autoCont = !!opts.autoContinue;
    aiSubBusy = true;
    aiSubErrMsg = "";
    aiSubProgTxt = "";
    render();
    try {
      const targetLangName = LANG_NAMES[lang] || "Uzbek (Latin script)";
      const vDur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
      const maxRounds = autoCont ? 5 : 1;
      let merged = continueFrom && Array.isArray(transcript) ? [...transcript] : [];
      for (let round = 0; round < maxRounds; round++) {
        const lastT = merged.length ? merged[merged.length - 1].t : -1;
        if (round > 0 && vDur > 0 && lastT >= vDur - 25) break;
        const sysPrompt = musicMode ? PROMPTS[lang].transcribeMusic : PROMPTS[lang].transcribe;
        const biExtra = aiSubBilingual ? ` Format each line as '[mm:ss] Original line — ${targetLangName} translation'.` : "";
        const askTxt = lastT >= 0
          ? `Continue transcribing the ${musicMode ? "song vocals" : "video speech"} from [${fmt(lastT + 1)}] until the end in ${targetLangName}.${biExtra} Output ONLY '[mm:ss] text' lines.`
          : `Transcribe the entire ${musicMode ? "song lyrics/vocals" : "video speech"} with timestamps from the start in ${targetLangName}.${biExtra} Output ONLY '[mm:ss] text' lines.`;
        const r = await callBg(
          [sysPrompt, metaText()].filter(Boolean).join("\n\n"),
          [{ role: "user", content: askTxt }],
          { maxOut: 8192, eco: false, think: "low", fb: 75000, videoUri: `https://www.youtube.com/watch?v=${vid}`, requireVideoUri: true }
        );
        if (vid !== getVideoId()) return;
        if (isKeyProblem(r)) { aiSubBusy = false; needKey("summary"); return; }
        if (r.error) {
          if (!merged.length) aiSubErrMsg = r.error === "VIDEO_URI_UNSUPPORTED" ? t("aiSubErr") : errText(r);
          break;
        }
        const parsed = parseAiSubtitles(r.text, lastT);
        if (!parsed.length) {
          if (!merged.length) aiSubErrMsg = t("aiSubEmpty");
          break;
        }
        merged = [...merged, ...parsed];
        transcript = merged;
        transcriptError = null;
        isAiSub = true;
        subSource = "gemini";
        blocksCache = { src: null, val: [] };
        saveCache(`aisub:${vid}:${lang}`, merged);
        if (capMode === "off") { capMode = musicMode ? "karaoke" : "tr"; save({ capMode }); }
        if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
        aiSubProgTxt = t("aiSubProg").replace("{n}", String(merged.length)).replace("{t}", fmt(merged[merged.length - 1].t));
        updateCapOverlay();
        render();
        if (!autoCont || !vDur || merged[merged.length - 1].t >= vDur - 25) break;
      }
      if (merged.length) showToast(t("aiSubSaved") + ` (${merged.length})`, "fwd");
    } finally {
      aiSubBusy = false;
      aiSubProgTxt = "";
      render();
    }
  }

  // ---------- YouTube izohlarini olish (DOM + Innertube) ----------
  function findCommentToken(obj) {
    if (!obj || typeof obj !== "object") return "";
    const stack = [obj];
    let steps = 0;
    while (stack.length && steps++ < 4000) {
      const cur = stack.pop();
      if (!cur || typeof cur !== "object") continue;
      if (cur.sectionIdentifier === "comment-item-section" && Array.isArray(cur.contents)) {
        for (const it of cur.contents) {
          const tok = it?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
          if (tok) return tok;
        }
      }
      if (Array.isArray(cur)) { for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]); }
      else { for (const k of Object.keys(cur)) stack.push(cur[k]); }
    }
    return "";
  }
  function readDomComments(limit = 35) {
    const out = [];
    const seen = new Set();
    document.querySelectorAll("ytd-comment-thread-renderer").forEach((node) => {
      if (out.length >= limit) return;
      const author = (node.querySelector("#author-text")?.textContent || "").trim();
      const text = (node.querySelector("#content-text")?.textContent || "").replace(/\s+/g, " ").trim();
      const likes = (node.querySelector("#vote-count-middle")?.textContent || "").trim();
      const pinned = !!node.querySelector("#pinned-comment-badge:not([hidden])");
      if (!text || seen.has(text)) return;
      seen.add(text);
      out.push({ author: author || "User", text: text.slice(0, 400), likes, pinned });
    });
    return out;
  }
  function extractApiComments(data, limit = 35) {
    const out = [];
    const seen = new Set();
    const stack = [data];
    let steps = 0;
    while (stack.length && out.length < limit && steps++ < 8000) {
      const cur = stack.pop();
      if (!cur || typeof cur !== "object") continue;
      // Yangi YouTube formati (commentEntityPayload)
      const p = cur.commentEntityPayload;
      if (p && p.properties?.content?.content) {
        const text = String(p.properties.content.content).replace(/\s+/g, " ").trim();
        const author = p.author?.displayName || "User";
        const likes = p.toolbar?.likeCountNotliked || p.toolbar?.likeCountLiked || "";
        if (text && !seen.has(text)) { seen.add(text); out.push({ author, text: text.slice(0, 400), likes: String(likes || "") }); }
        continue;
      }
      // Klassik format (commentRenderer)
      const r = cur.commentRenderer;
      if (r && r.contentText) {
        const text = (r.contentText.runs ? r.contentText.runs.map((x) => x.text).join("") : r.contentText.simpleText || "").replace(/\s+/g, " ").trim();
        const author = r.authorText?.simpleText || "User";
        const likes = r.voteCount?.simpleText || "";
        if (text && !seen.has(text)) { seen.add(text); out.push({ author, text: text.slice(0, 400), likes }); }
        continue;
      }
      if (Array.isArray(cur)) { for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]); }
      else { for (const k of Object.keys(cur)) stack.push(cur[k]); }
    }
    return out;
  }
  async function loadComments(limit = 35) {
    if (commentsCache && commentsCache.length) return commentsCache;
    let list = readDomComments(limit);
    if (list.length < 8 && pageInnertube && pageInnertube.key && pageInnertube.commentToken) {
      try {
        const res = await fetch(`https://www.youtube.com/youtubei/v1/next?key=${encodeURIComponent(pageInnertube.key)}`, {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            context: { client: { clientName: "WEB", clientVersion: pageInnertube.ver } },
            continuation: pageInnertube.commentToken,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const apiList = extractApiComments(data, limit);
          if (apiList.length > list.length) list = apiList;
        }
      } catch (_) { /* DOM izohlari qoladi */ }
    }
    if (list.length) commentsCache = list;
    return list;
  }
  function formatComments(list) {
    if (!list || !list.length) return "";
    return list
      .map((c, i) => `${i + 1}. ${c.pinned ? "[PINNED] " : ""}${c.author}${c.likes ? ` (${c.likes} likes)` : ""}: ${c.text}`)
      .join("\n")
      .slice(0, 12000);
  }

  // ---------- LLM ----------
  // ---------- Kontekst: bloklar va tegishli joyni qidirish ----------
  function getBlocks() {
    if (!transcript) return [];
    if (blocksCache.src === transcript) return blocksCache.val;
    const blocks = [];
    let cur = null;
    for (const x of transcript) {
      if (!cur || cur.text.length > 320 || x.t - cur.t >= 25) {
        cur = { t: x.t, text: x.text };
        blocks.push(cur);
      } else cur.text += " " + x.text;
    }
    blocksCache = { src: transcript, val: blocks };
    return blocks;
  }
  const stem = (w) => w.slice(0, 5);
  const tokens = (str) =>
    (String(str).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
      .filter((w) => w.length > 2 || (w.length === 2 && /\d/.test(w)) || /^(ai|ui|ux|js|ts|py|go|db|os|ip|eu|us|uk|un|vr|ar|ml|5g|4k|8k|hd)$/i.test(w))
      .map(stem);
  const nowTime = () => {
    const v = getVideoEl();
    return v ? v.currentTime : 0;
  };
  // Pleyerning aynan hozirgi vaqti atrofidagi (-45s..+15s) aniq parcha
  function momentExcerpt(sec) {
    if (!transcript || !transcript.length) return "";
    const lo = Math.max(0, sec - 45), hi = sec + 15;
    const lines = transcript
      .filter((x) => x.t >= lo && x.t <= hi)
      .map((x) => `[${fmt(x.t)}] ${x.text}`);
    const joined = lines.join("\n");
    return joined.length > 2600 ? joined.slice(0, 2600) + "…" : joined;
  }

  // Savol niyatini aniqlash (aqlli kontekst, vizual kadr va tahlil chuqurligi uchun)
  function classifyIntent(q) {
    const s = String(q || "");
    return {
      visual: /(ekran|rasm|kadr|slayd|kod|grafik|jadval|chizma|ko['`]?rsat|ko['`]?rin|mana\s*bu|yozuv|rang|на\s*экран|кадр|слайд|код|график|таблиц|покаж|видно|screen|slide|chart|table|code|diagram|image|shown|look|frame|visual)/i.test(s),
      moment: /(hozir|shu\s*(joy|yer|daqiqa|soniya|qism)|bu\s*(yer|joy)|oxirgi|сейчас|тут|здесь|этот\s*момент|right\s*now|this\s*part|here|\b\d{1,2}:\d{2}\b)/i.test(s),
      extract: /(ro['`]?yxat|qadam|kod|buyruq|formula|link|havola|vosita|asbob|reja|jadval|список|шаг|команд|инструмент|steps|list|commands|tools|checklist|extract)/i.test(s),
      analytical: /(tahlil|nega|sabab|solishtir|farq|xato|zaif|tanqid|mantiq|strategiya|bahola|chuqur|почему|анализ|сравни|ошибк|критик|логик|why|analy|compar|critiq|flaw|bias|trade.?off|strateg)/i.test(s),
      overview: /(nima\s*haqida|asosiy|umumiy|xulosa|qisqacha|mazmun|о\s*ч[её]м|главн|итог|суть|summary|overview|takeaway|main\s*point)/i.test(s),
    };
  }
  function intentGuidance(intent) {
    if (!intent) return "";
    const hints = [];
    if (intent.analytical) {
      hints.push("INTENT (DEEP ANALYSIS): structure cause-and-effect clearly, test assumptions, point out hidden trade-offs/weaknesses, and back every claim with [mm:ss] evidence.");
    }
    if (intent.extract) {
      hints.push("INTENT (STRUCTURED EXTRACTION): output clean, scannable, copy-ready bullets or fenced ``` code/command blocks with exact values and [mm:ss].");
    }
    if (intent.moment) {
      hints.push("INTENT (SPECIFIC MOMENT): anchor your answer directly on the exact timestamp/excerpt requested before adding wider context.");
    }
    if (intent.overview) {
      hints.push("INTENT (OVERVIEW): synthesize the complete arc from thesis to conclusion without missing late turning points.");
    }
    return hints.join("\n");
  }
  function compactChatHistory(rawHist) {
    if (!Array.isArray(rawHist) || rawHist.length <= 4) return rawHist;
    const keepRecent = 4;
    const splitAt = rawHist.length - keepRecent;
    return rawHist.map((m, idx) => {
      if (idx >= splitAt || m.role === "user") return m;
      const c = String(m.content || "");
      if (c.length <= 520) return m;
      return { role: m.role, content: c.slice(0, 380) + "\n[...]\n" + c.slice(-110) };
    });
  }

  // Savolga mos transkript bo'laklarini ko'p-signalli qidiruv bilan tanlaydi (BM25 + ibora + raqam + intent)
  function selectContext(question, budget, intent) {
    const blocks = getBlocks();
    const N = blocks.length;
    if (!N) return { text: "", partial: false };
    const lineOf = (b) => `[${fmt(b.t)}] ${b.text}`;
    const total = blocks.reduce((a, b) => a + b.text.length + 9, 0);
    if (total <= budget) return { text: blocks.map(lineOf).join("\n"), partial: false };

    const qRaw = String(question || "").toLowerCase();
    const qTokList = tokens(qRaw);
    const q = new Set(qTokList);
    const qBigrams = [];
    for (let i = 0; i < qTokList.length - 1; i++) qBigrams.push(qTokList[i] + " " + qTokList[i + 1]);
    const qNums = new Set((qRaw.match(/\b\d{2,}\b/g) || []).slice(0, 10));

    const toks = blocks.map((b) => tokens(b.text));
    const df = new Map();
    toks.forEach((ts) => new Set(ts).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
    const scores = toks.map((ts, bi) => {
      const tf = new Map();
      ts.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
      let sc = 0;
      q.forEach((w) => {
        const f = tf.get(w);
        if (!f) return;
        const d = df.get(w) || 0;
        sc += Math.log(1 + (N - d + 0.5) / (d + 0.5)) * ((f * 2.2) / (f + 1.2));
      });
      if (qBigrams.length && sc > 0) {
        const joinedTs = ts.join(" ");
        for (const bg of qBigrams) {
          if (joinedTs.includes(bg)) sc += 3.2;
        }
      }
      if (qNums.size) {
        const bt = blocks[bi].text;
        qNums.forEach((num) => { if (bt.includes(num)) sc += 2.2; });
      }
      return sc;
    });

    const chosen = new Set();
    let size = 0;
    const add = (i) => {
      if (i < 0 || i >= N || chosen.has(i)) return;
      chosen.add(i);
      size += blocks[i].text.length + 9;
    };
    const addAroundTime = (sec, radius = 2) => {
      let cur = 0;
      blocks.forEach((b, i) => { if (b.t <= sec) cur = i; });
      for (let d = -radius; d <= radius; d++) add(cur + d);
    };
    add(0); add(1); // kirish
    add(N - 2); add(N - 1); // yakuniy xulosa
    addAroundTime(nowTime(), intent && intent.moment ? 4 : 2); // pleyerdagi joriy joy
    // Savolda aniq vaqt belgilari (masalan 12:30, 1:05:10) bo'lsa, o'sha joylar atrofini majburiy qo'shamiz
    const mentioned = String(question || "").match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g) || [];
    mentioned.slice(0, 6).forEach((ts) => addAroundTime(parseTime(ts), 3));

    const anchorCount = intent && intent.overview ? Math.min(18, N) : Math.min(12, N);
    for (let j = 1; j <= anchorCount; j++) add(Math.floor((j * N) / (anchorCount + 1))); // butun video skeleti
    scores
      .map((sc, i) => [sc, i])
      .filter(([sc]) => sc > 0)
      .sort((x, y) => y[0] - x[0])
      .forEach(([, i]) => {
        if (size >= budget) return;
        add(i - 1); add(i); add(i + 1);
      });
    if (size < budget * 0.7) {
      const step = Math.max(1, Math.floor(N / Math.max(1, Math.floor((budget * 0.7 - size) / 340))));
      for (let i = 0; i < N && size < budget * 0.8; i += step) add(i);
    }
    const idx = [...chosen].sort((x, y) => x - y);
    const out = [];
    idx.forEach((i, n) => {
      if (n && i !== idx[n - 1] + 1) out.push("[...]");
      out.push(lineOf(blocks[i]));
    });
    return { text: out.join("\n"), partial: true };
  }

  function pageContext() {
    const title = document.title.replace(/ - YouTube$/, "");
    const ch = document.querySelector("ytd-video-owner-renderer #channel-name a, #owner #channel-name a, ytd-reel-player-header-renderer #channel-name a");
    const v = getVideoEl();
    return { title, channel: ch ? ch.textContent.trim() : "", now: v ? fmt(v.currentTime) : "", sec: v ? v.currentTime : 0 };
  }
  function metaText() {
    const pc = pageContext();
    const m = videoMeta || {};
    const lines = [`Video title: ${m.title || pc.title}`];
    const ch = m.author || pc.channel;
    if (ch) lines.push(`Channel: ${ch}`);
    if (m.length) lines.push(`Duration: ${fmt(m.length)}`);
    if (m.chapters && m.chapters.length) lines.push(`Chapters:\n${m.chapters.join("\n")}`);
    if (m.keywords && m.keywords.length) lines.push(`Keywords: ${m.keywords.slice(0, 18).join(", ")}`);
    if (m.description) lines.push(`Description:\n${m.description.slice(0, 4000)}`);
    return lines.join("\n");
  }

  async function callBg(system, messages, opts = {}) {
    try {
      const timeout = new Promise((res) =>
        setTimeout(() => res({ error: "Javob 120 soniyada kelmadi. Internetni tekshiring." }), 120000)
      );
      const r = await Promise.race([
        chrome.runtime.sendMessage({
          type: "ask", system, messages, search: !!opts.search, maxOut: opts.maxOut, eco: !!opts.eco, think: opts.think, fb: opts.fb, frames: opts.frames || null, videoUri: opts.videoUri || "", requireVideoUri: !!opts.requireVideoUri, excludeModels: opts.excludeModels || null,
        }),
        timeout,
      ]);
      return r || { error: "Fon jarayoni javob bermadi. Sahifani yangilang (F5)." };
    } catch (e) {
      const m = String(e && e.message);
      return {
        error: /invalidated|Receiving end/i.test(m)
          ? "Kengaytma yangilangan. Sahifani yangilang (F5)."
          : "Xato: " + m,
      };
    }
  }
  // Oqimli (streaming) so'rov: har bir so'rov alohida port va bekor qilish boshqaruvchisiga (ctrl) ega.
  function askStream(system, messages, o, onDelta, onReset, ctrl) {
    return new Promise((resolve) => {
      let port = null, done = false, idle = 0;
      const finish = (r) => {
        if (done) return;
        done = true;
        clearTimeout(idle);
        if (ctrl && ctrl.cancel === cancel) ctrl.cancel = null;
        if (port) {
          activePorts.delete(port);
          try { port.disconnect(); } catch (_) { /* allaqachon yopilgan */ }
        }
        resolve(r);
      };
      const cancel = () => finish({ error: "Bekor qilindi", cancelled: true });
      if (ctrl) {
        if (ctrl.aborted) return finish({ error: "Bekor qilindi", cancelled: true });
        ctrl.cancel = cancel;
      }
      // Fon jarayoni har 8 s da ping yuboradi: 55 s hech narsa kelmasa, aloqa uzilgan deb hisoblaymiz
      const arm = () => {
        clearTimeout(idle);
        idle = setTimeout(() => finish({ error: "Fon jarayonidan 55 soniya javob kelmadi.", infra: true }), 55000);
      };
      try {
        port = chrome.runtime.connect({ name: "ask-stream" });
      } catch (e) {
        const dead = /invalidated|Receiving end/i.test(String(e && e.message));
        return finish({ error: dead ? "Kengaytma yangilangan. Sahifani yangilang (F5)." : "Xato: " + e.message, infra: !dead, dead });
      }
      activePorts.add(port);
      port.onMessage.addListener((m) => {
        arm();
        if (m.type === "delta") { statusNote = ""; onDelta(m.text); }
        else if (m.type === "reset") onReset();
        else if (m.type === "status") {
          if (m.stage === "thinking") statusNote = `${m.model || "AI"} ${t("stThinking")}`;
          else if (m.stage === "fallback") statusNote = `${m.model || "AI"} ${t("stFallback")}`;
          else if (m.stage === "fast-retry") statusNote = `${m.model || "AI"} ${t("stFastRetry")}`;
          tick();
        }
        else if (m.type === "done") finish(m.result || { error: "Bo'sh javob", infra: true });
      });
      port.onDisconnect.addListener(() => {
        const why = chrome.runtime.lastError && chrome.runtime.lastError.message;
        finish({ error: "Fon jarayoni uzildi" + (why ? ` (${why})` : "") + ".", infra: true });
      });
      arm();
      port.postMessage({ type: "ask", system, messages, search: !!o.search, maxOut: o.maxOut, eco: !!o.eco, think: o.think, fb: o.fb, frames: o.frames || null, videoUri: o.videoUri || "", excludeModels: o.excludeModels || null });
    });
  }
  // Prefiks (qoidalar, meta, xarita, transkript) barqaror; o'zgaruvchan qismlar (uslub, vaqt, joriy parcha) oxirida (opts.tail)
  async function ask(instruction, messages, search, opts = {}) {
    const hasTr = !!(transcript && transcript.length);
    const effBudget = Math.min(opts.budget || PERF[perf].maxChars, PERF[perf].maxChars);
    const ctx = hasTr ? selectContext(opts.question || "", effBudget, opts.intent || null) : { text: "", partial: false };
    const vid = getVideoId();
    // Subtitr bo'lmasa, Gemini ochiq YouTube videosini to'g'ridan-to'g'ri tahlil qiladi (fileData.fileUri)
    const videoUri = !hasTr && vid ? `https://www.youtube.com/watch?v=${vid}` : "";
    const parts = [instruction, `Language of the answer: ${LANG_NAMES[lang]}.`, metaText()];
    if (opts.analysis) {
      parts.push(
        "Video knowledge map (prepared from the FULL transcript; reliable for people, timeline, facts, humor and overview):\n" +
          opts.analysis
      );
    } else if (ctx.partial && summaryText) {
      parts.push("Earlier prepared summary of the whole video:\n" + plainText(summaryText));
    }
    if (hasTr) {
      parts.push(
        (ctx.partial
          ? "Transcript (partial: only the most relevant parts; [...] marks omitted parts):\n"
          : "Transcript:\n") + ctx.text
      );
    } else if (videoUri) {
      parts.push("NOTE: no text captions exist, so the public YouTube video URL is attached directly as media. Analyze both its audio and visual content carefully with accurate [mm:ss] timestamps. If media access fails, rely honestly on title, description, chapters and any attached frames.");
    } else {
      parts.push(PROMPTS[lang].noTranscript);
    }
    if (opts.comments) {
      parts.push("Top YouTube viewer comments (use when asked about audience reaction, corrections, or community opinions; distinguish viewer comments from video content):\n" + opts.comments);
    }
    const otherPins = pinnedVideos.filter((p) => p.vid && p.vid !== vid);
    if (otherPins.length) {
      parts.push(
        "PINNED VIDEOS FOR CROSS-VIDEO COMPARISON (reference when comparing, contrasting, or asked about previous videos):\n" +
          otherPins.map((p, idx) => `--- Pinned Video #${idx + 1}: "${p.title}" (${p.channel || "YouTube"}) ---\n${p.summary.slice(0, 6000)}`).join("\n\n")
      );
    }
    if (userStyle && userStyle.trim()) {
      parts.push("USER'S PERSONAL STYLE PREFERENCE (always honor unless conflicting with factual accuracy):\n" + userStyle.trim());
    }
    if (opts.tail) parts.push(opts.tail);
    const system = parts.join("\n\n");
    const o = { search, maxOut: opts.maxOut, eco: opts.eco, think: opts.think, fb: opts.fb, frames: opts.frames || null, videoUri, excludeModels: opts.excludeModels || null };
    if (!opts.onDelta) return callBg(system, messages, o);
    return runChat(system, messages, o, opts.onDelta, opts.onReset, opts.ctrl);
  }
  // Oqim uzilsa (fon jarayoni o'chgan bo'lishi mumkin): faqat qisqa vaqt ichida uzilsa 1 marta qayta ulanamiz
  async function runChat(system, messages, o, onDelta, onReset, ctrl) {
    const reset = onReset || (() => {});
    const t0 = Date.now();
    let r = await askStream(system, messages, o, onDelta, reset, ctrl);
    if (r.infra && !(ctrl && ctrl.aborted) && Date.now() - t0 < 35000) {
      statusNote = t("reconn");
      reset();
      r = await askStream(system, messages, o, onDelta, reset, ctrl);
      if (r.infra && !(ctrl && ctrl.aborted) && Date.now() - t0 < 60000) { reset(); r = await callBg(system, messages, o); }
    }
    return r;
  }
  // Javob tili tekshiruvi: kod, URL va texnik atamalarni chiqarib tashlab, faqat jiddiy til buzilishidagina qayta tarjima qiladi (kvotani tejaydi)
  const EN_STOP = new Set(["the", "and", "is", "are", "of", "to", "in", "that", "it", "for", "with", "this", "you", "was", "on", "as", "be", "have", "not", "but", "they", "we", "he", "she"]);
  function langMismatch(text) {
    const tx = String(text || "").replace(/```[\s\S]*?```/g, " ").replace(/`[^`]+`/g, " ").replace(/https?:\/\/\S+/g, " ");
    const letters = tx.replace(/[^\p{L}]/gu, "");
    if (letters.length < 110) return false;
    const cyr = (letters.match(/[\u0400-\u04FF]/g) || []).length / letters.length;
    if (lang === "ru") return (letters.match(/[A-Za-z]/g) || []).length / letters.length > 0.65;
    if (cyr > 0.28) return true;
    const words = tx.toLowerCase().match(/[a-z']+/g) || [];
    if (lang === "uz" && words.length > 50) return words.filter((w) => EN_STOP.has(w)).length / words.length > 0.36;
    return false;
  }
  const FIX_LANG = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" };
  function fixLanguage(text, maxOut, onDelta, onReset, ctrl) {
    const system =
      `You are a precise translator-editor. Rewrite the text below entirely in ${FIX_LANG[lang]}. ` +
      "Translate every quotation and every fragment in another language accurately: keep the meaning, tone, humor, structure, line breaks, list dashes, **bold**, code blocks (`code` / ```) and every [mm:ss] timestamp exactly; " +
      "transliterate names and places; translate recurring terms consistently; never add, drop or reinterpret information. Output only the rewritten text.";
    return runChat(system, [{ role: "user", content: text }], { search: false, maxOut: Math.max(maxOut || 1500, 1500), eco: false, think: "low", fb: 18000 }, onDelta, onReset, ctrl);
  }

  // ---------- Videoning to'liq "bilim xaritasi" (bir marta tuziladi va saqlanadi) ----------
  const transcriptChars = () => getBlocks().reduce((a, b) => a + b.text.length + 9, 0);
  const isPartial = () => transcriptChars() > FULL_CHARS;
  async function ensureAnalysis(vid) {
    if (analysisText) return { text: analysisText };
    const k = `an:${vid}`;
    const o = await chrome.storage.local.get(k);
    if (o[k]) { analysisText = o[k]; return { text: analysisText }; }
    const blocks = getBlocks();
    const chunks = [];
    let cur = [], size = 0;
    blocks.forEach((b, i) => {
      if (size + b.text.length > 35000 && cur.length) { chunks.push(cur); cur = []; size = 0; }
      cur.push(i);
      size += b.text.length + 9;
    });
    if (cur.length) chunks.push(cur);
    // Juda uzun videoda RPM/TPM limitini urmaslik uchun ko'pi bilan 4 ta tekis bo'lak olinadi va ketma-ket ishlanadi
    const pickedChunks = chunks.length > 4
      ? [0, Math.floor(chunks.length / 3), Math.floor((2 * chunks.length) / 3), chunks.length - 1].map((idx) => chunks[idx])
      : chunks;
    qaStage = "analysis";
    analysisProg = { i: 0, n: pickedChunks.length };
    render();
    const results = new Array(pickedChunks.length);
    let failure = null;
    for (let ci = 0; ci < pickedChunks.length; ci++) {
      const lines = pickedChunks[ci].map((i) => `[${fmt(blocks[i].t)}] ${blocks[i].text}`).join("\n");
      const sys = [
        ANALYSIS_PROMPT,
        metaText(),
        pickedChunks.length > 1 ? `This is part ${ci + 1} of ${pickedChunks.length} of the transcript.` : "",
        "Transcript:\n" + lines,
      ].filter(Boolean).join("\n\n");
      const r = await callBg(sys, [{ role: "user", content: "Build the knowledge map." }], { maxOut: 4096, eco: true, think: "low" });
      if (vid !== getVideoId()) { failure = { error: "nav" }; break; }
      if (r.error) { failure = r; break; }
      results[ci] = r.text;
      if (analysisProg) analysisProg.i++;
      render();
    }
    qaStage = "";
    analysisProg = null;
    if (failure) return failure;
    analysisText = results.map((x, i) => (pickedChunks.length > 1 ? `--- Part ${i + 1}/${pickedChunks.length} ---\n${x}` : x)).join("\n\n");
    saveCache(k, analysisText);
    return { text: analysisText };
  }
  function errText(r) {
    const n = Array.isArray(r.triedModels) ? r.triedModels.length : 0;
    const tried = n > 1 ? (lang === "ru" ? ` (проверено моделей: ${n})` : lang === "en" ? ` (${n} models tried)` : ` (${n} ta model sinaldi)`) : "";
    const altTip =
      lang === "ru"
        ? " Подключите бесплатный резервный провайдер (Groq/OpenRouter) в Настройках, чтобы не упираться в лимит."
        : lang === "en"
        ? " Add a free backup provider (Groq/OpenRouter) in Settings to avoid daily quota stops."
        : " Sozlamalarda bepul Groq/OpenRouter zaxira provayderini ulasangiz kunlik limitda to'xtab qolmaysiz.";
    if (r.quotaKind === "day") return t("errQuotaDay") + tried + altTip;
    if (r.quotaKind === "zero") return t("errQuotaZero") + tried + altTip;
    if (r.quotaKind === "tpm") {
      return lang === "ru"
        ? `Слишком большой контекст (минутный лимит токенов)${tried}. Повторите запрос или выберите экономный режим.`
        : lang === "en"
        ? `Context too large for per-minute token limit${tried}. Retry or switch to Economy mode.`
        : `Kontekst juda katta (daqiqalik token limiti)${tried}. Qayta urining yoki Tejamkor rejimni tanlang.`;
    }
    if (r.quotaKind === "minute") return t("errQuotaMin").replace("{n}", String(r.retryAfter || 45)) + tried;
    return r.error + tried;
  }

  // ---------- Ulanish (API kalit) yo'riqnomasi ----------
  const cleanKey = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "");
  const looksLikeKey = (v) => /^[A-Za-z0-9_\-.]{20,100}$/.test(cleanKey(v));
  const isKeyProblem = (r) => !!r && (r.error === "NO_KEY" || /api key not valid|API_KEY_INVALID|api key expired/i.test(String(r.error || "")));
  async function refreshKeyStatus() {
    try {
      const r = await chrome.runtime.sendMessage({ type: "key-status" });
      if (!r) return;
      const next = { ok: !!r.ok, mode: r.mode || "", had: !!r.ok || keyState.had };
      const changed = next.ok !== keyState.ok || next.mode !== keyState.mode;
      keyState = next;
      if (changed) { if (isOpen()) render(); settingsUI && settingsUI.sync(); }
    } catch (_) { /* fon jarayoni hali tayyor emas */ }
  }
  function needKey(kind, q) {
    queued = kind === "qa" || kind === "translate" ? { kind, q } : { kind };
    onb = { stage: "idle", err: "", detail: "" };
    keyState = { ...keyState, ok: false };
    render();
  }
  function runQueued() {
    const q = queued;
    queued = null;
    if (!q) return;
    if (q.kind === "translate") {
      tab = "text"; tabIdx = 3; trLang = q.q || "uz";
      render();
      runTranslate(trLang);
      return;
    }
    tab = q.kind === "qa" ? "qa" : q.kind === "analyze" ? "analyze" : "summary";
    tabIdx = ["summary", "analyze", "qa", "text"].indexOf(tab);
    render();
    if (q.kind === "qa") runQuestion(q.q);
    else if (q.kind === "analyze") runAnalyze();
    else runSummary();
  }
  async function submitKey(raw) {
    if (onb.stage === "checking") return;
    onb = { stage: "checking", err: "", detail: "" };
    paintOnb();
    let r;
    try { r = await chrome.runtime.sendMessage({ type: "validate-key", key: raw }); } catch (_) { r = { ok: false, kind: "network" }; }
    if (r && r.ok) {
      onb = { stage: "ok", err: "", detail: "" };
      keyState = { ok: true, mode: "key", had: true };
      paintOnb();
      setTimeout(() => { onb = { stage: "idle", err: "", detail: "" }; render(); settingsUI && settingsUI.sync(); runQueued(); }, 900);
    } else {
      onb = { stage: "error", err: (r && r.kind) || "other", detail: (r && r.error) || "" };
      paintOnb();
    }
  }
  function paintOnb() {
    const st = document.querySelector("#yta-panel .yta-onb-status");
    if (!st) return;
    st.dataset.s = onb.stage === "error" ? "error" : onb.stage;
    st.replaceChildren();
    if (onb.stage === "checking") { const sp = spinner(16); st.append(sp, el("span", null, t("obCheck"))); }
    else if (onb.stage === "ok") { const ic = icon("check", 18); ic.classList.add("yta-popin"); st.append(ic, el("span", null, t("obOk"))); }
    else if (onb.stage === "paste") st.append(el("span", null, t("obCtrlV")));
    else if (onb.stage === "error") {
      const msg = { invalid: t("obBad"), region: t("obRegion"), network: t("obNet") }[onb.err] || `${t("obOther")} ${onb.detail || ""}`.trim();
      st.append(el("span", null, msg));
    }
  }
  function buildOnboarding() {
    const w = el("div", "yta-onb");
    const hero = el("div", "yta-onb-hero");
    const ic = el("div", "yta-onb-ic");
    ic.append(icon("key", 24));
    const ht = el("div", "yta-onb-ht");
    ht.append(el("div", "yta-onb-title", t("obTitle")), el("div", "yta-onb-sub", t("obSub")));
    hero.append(ic, ht);
    const steps = el("ol", "yta-onb-steps");
    const step = (n, txt, ...extra) => {
      const li = el("li", "yta-onb-step");
      li.style.setProperty("--i", String(n));
      const b = el("span", "yta-onb-n", String(n));
      const body = el("div", "yta-onb-sb");
      body.append(el("div", "yta-onb-st", txt), ...extra);
      li.append(b, body);
      steps.append(li);
      return li;
    };
    const openBtn = el("button", "yta-primary yta-onb-open");
    openBtn.append(icon("ext", 16), el("span", null, t("obOpen")));
    openBtn.onclick = () => window.open("https://aistudio.google.com/apikey", "_blank", "noopener");
    step(1, t("obS1"), openBtn);
    step(2, t("obS2"));
    const row = el("div", "yta-onb-row");
    const inp = el("input", "yta-onb-in");
    inp.type = "text"; inp.placeholder = t("obPh"); inp.spellcheck = false; inp.autocomplete = "off";
    inp.addEventListener("paste", () => setTimeout(() => { if (looksLikeKey(inp.value)) submitKey(inp.value); else { onb = { stage: "error", err: "invalid", detail: "" }; paintOnb(); } }, 0));
    inp.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") { if (looksLikeKey(inp.value)) submitKey(inp.value); else { onb = { stage: "error", err: "invalid", detail: "" }; paintOnb(); } }
    });
    const pasteBtn = el("button", "yta-onb-paste");
    pasteBtn.append(icon("clip", 16), el("span", null, t("obPaste")));
    pasteBtn.onclick = async () => {
      try {
        const txt = await navigator.clipboard.readText();
        inp.value = cleanKey(txt);
        if (looksLikeKey(txt)) submitKey(txt); else { onb = { stage: "error", err: "invalid", detail: "" }; paintOnb(); }
      } catch (_) { inp.focus(); onb = { stage: "paste", err: "", detail: "" }; paintOnb(); }
    };
    row.append(inp, pasteBtn);
    step(3, t("obS3"), row);
    const status = el("div", "yta-onb-status");
    const why = el("details", "yta-onb-why");
    why.append(el("summary", null, t("obWhy")), el("p", null, t("obWhyText")));
    w.append(hero, steps, status, why);
    if (keyState.had) {
      const cancel = el("button", "yta-onb-cancel", t("obCancel"));
      cancel.onclick = () => { keyState = { ...keyState, ok: true }; queued = null; onb = { stage: "idle", err: "", detail: "" }; render(); };
      w.append(cancel);
    }
    setTimeout(() => { paintOnb(); if (onb.stage === "idle") inp.focus(); }, 30);
    return w;
  }

  // Oqimda `>>>FOLLOWUPS:` qatorini yashirish va yakunda ajratib olish
  const stripFollowups = (txt) => String(txt || "").replace(/\n?>>>FOLLOWUPS:[\s\S]*$/i, "").replace(/\n?>{1,3}F(?:O(?:L(?:L(?:O(?:W(?:U(?:P(?:S)?)?)?)?)?)?)?)?$/i, "").trimEnd();
  function parseFollowups(txt) {
    const s = String(txt || "");
    const m = s.match(/\n?>>>FOLLOWUPS:\s*(.+)$/im);
    if (!m) return { content: s.trim(), followups: [] };
    const content = s.slice(0, m.index).trim();
    const followups = m[1]
      .split("|")
      .map((q) => q.replace(/^[\d.)\-\s"'«»]+|["'«»\s]+$/g, "").trim())
      .filter((q) => q.length >= 6 && q.length <= 120)
      .slice(0, 3);
    return { content, followups };
  }

  // Markdown (.md) eksport: barcha [mm:ss] vaqt belgilarini bosiladigan YouTube havolalariga aylantiradi
  function linkifyTimestampsMd(text, vid) {
    const base = `https://www.youtube.com/watch?v=${vid}`;
    return String(text || "").replace(/\[?(\b\d{1,2}:\d{2}(?::\d{2})?\b)\]?/g, (_, ts) => `[${ts}](${base}&t=${parseTime(ts)}s)`);
  }
  function exportMarkdown(kind) {
    const vid = getVideoId();
    if (!vid) return;
    const pc = pageContext();
    const title = (videoMeta && videoMeta.title) || pc.title || vid;
    const ch = (videoMeta && videoMeta.author) || pc.channel || "";
    const url = `https://www.youtube.com/watch?v=${vid}`;
    const lines = [`# ${title}`, "", ch ? `**Channel:** ${ch}  ` : "", `**URL:** ${url}`, ""];
    if (kind === "qa") {
      lines.push("## Q&A", "");
      chat.filter((m) => !m.failed && (m.role === "user" || m.role === "assistant")).forEach((m) => {
        lines.push(m.role === "user" ? `### Savol\n${m.content}\n` : `### Javob${m.model ? ` (${m.model})` : ""}\n${linkifyTimestampsMd(m.content, vid)}\n`);
        if (m.sources && m.sources.length) {
          lines.push("**Manbalar:** " + m.sources.map((s) => `[${s.title || hostOf(s.uri)}](${s.uri})`).join(" · "), "");
        }
      });
    } else if (kind === "analyze") {
      const entry = anStore[anMode];
      if (!entry || !entry.text) return;
      const headLabel = { music: t("anMusic"), deep: t("anDeep"), score: t("anScore") }[anMode] || t("tabAnalyze");
      lines.push(`## ${t("tabAnalyze")} — ${headLabel}`, "");
      if (entry.metrics && entry.metrics.length) {
        lines.push(entry.metrics.map((m) => `- **${m.k}:** ${m.v}`).join("\n"), "");
      }
      lines.push(linkifyTimestampsMd(entry.text, vid), "");
      if (entry.sources && entry.sources.length) {
        lines.push("**Manbalar:** " + entry.sources.map((s) => `[${s.title || hostOf(s.uri)}](${s.uri})`).join(" · "), "");
      }
    } else {
      const entry = sumStore[sumMode];
      if (!entry || !entry.text) return;
      const headLabel = { summary: t("smSummary"), chapters: t("smChapters"), factcheck: t("smFact"), study: t("smStudy") }[sumMode] || t("smSummary");
      lines.push(`## ${headLabel}`, "", linkifyTimestampsMd(entry.text, vid), "");
      if (entry.sources && entry.sources.length) {
        lines.push("**Manbalar:** " + entry.sources.map((s) => `[${s.title || hostOf(s.uri)}](${s.uri})`).join(" · "), "");
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    const safe = title.replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 60) || vid;
    a.href = URL.createObjectURL(blob);
    a.download = `${safe} - ${kind === "qa" ? "QA" : kind === "analyze" ? anMode : sumMode}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ---------- v3.0: Token formati, tezkor model, kutubxona/belgilar, pin, qirqim, ovoz/TTS ----------
  const fmtTok = (n) => {
    const v = Number(n) || 0;
    return v >= 1000000 ? (v / 1000000).toFixed(1) + "M" : v >= 1000 ? (v / 1000).toFixed(1) + "k" : String(v);
  };
  async function refreshQuickModels() {
    try {
      const r = await chrome.runtime.sendMessage({ type: "model-quick-list" });
      if (r && Array.isArray(r.options)) {
        quickModelInfo = r;
        updateModelBarLive();
      }
    } catch (_) {}
  }
  function updateModelBarLive() {
    document.querySelectorAll("#yta-panel .yta-usagepill").forEach((elU) => {
      const st = quickModelInfo.usageStats || { reqs: 0, inTok: 0, outTok: 0 };
      const tot = (st.inTok || 0) + (st.outTok || 0);
      elU.textContent = `${t("usageDay")}: ${st.reqs || 0} ${t("reqShort")} · ${fmtTok(tot)} ${t("tokShort")}`;
    });
  }
  function buildModelUsageBar() {
    const row = el("div", "yta-mbar");
    const sel = el("select", "yta-msel");
    sel.title = t("quickModel");
    const opts = quickModelInfo.options && quickModelInfo.options.length
      ? quickModelInfo.options
      : [{ value: "", label: "Avto" }];
    opts.forEach((o) => {
      const op = document.createElement("option");
      op.value = o.value;
      op.textContent = o.label;
      if (o.value === (quickModelInfo.quickModel || "")) op.selected = true;
      sel.append(op);
    });
    sel.onchange = async () => {
      try {
        const r = await chrome.runtime.sendMessage({ type: "set-quick-model", value: sel.value });
        if (r && Array.isArray(r.options)) quickModelInfo = r;
        showToast(sel.options[sel.selectedIndex]?.textContent || sel.value || "Avto", "fwd");
      } catch (_) {}
    };
    const st = quickModelInfo.usageStats || { reqs: 0, inTok: 0, outTok: 0 };
    const pill = el("span", "yta-usagepill", `${t("usageDay")}: ${st.reqs || 0} ${t("reqShort")} · ${fmtTok((st.inTok || 0) + (st.outTok || 0))} ${t("tokShort")}`);
    row.append(sel, pill);
    return row;
  }

  function persistBookmarks() { chrome.storage.local.set({ bookmarks }).catch(() => {}); }
  function persistVideoIndex() { chrome.storage.local.set({ videoIndex }).catch(() => {}); }
  function persistPinned() { chrome.storage.local.set({ pinnedVideos }).catch(() => {}); }
  function touchVideoIndex(vid) {
    if (!vid) return;
    const pc = pageContext();
    const prev = videoIndex[vid] || {};
    const title = (videoMeta && videoMeta.title) || pc.title || prev.title || vid;
    const channel = (videoMeta && videoMeta.author) || pc.channel || prev.channel || "";
    const bmCount = (bookmarks[vid] || []).length;
    const chatCount = chat.filter((m) => m.role === "user" && !m.failed).length;
    const hasSum = !!(sumStore.summary && sumStore.summary.text);
    if (!hasSum && !chatCount && !bmCount) {
      if (videoIndex[vid]) { delete videoIndex[vid]; persistVideoIndex(); }
      return;
    }
    videoIndex[vid] = { vid, title, channel, updatedAt: Date.now(), hasSum, chatCount, bmCount };
    // Eng ko'pi 80 ta video indeksda saqlanadi
    const ks = Object.keys(videoIndex);
    if (ks.length > 80) {
      ks.sort((a, b) => (videoIndex[a].updatedAt || 0) - (videoIndex[b].updatedAt || 0)).slice(0, ks.length - 80).forEach((k) => delete videoIndex[k]);
    }
    persistVideoIndex();
  }
  function addBookmark(note = "", aiText = "") {
    const vid = getVideoId();
    if (!vid) return;
    const v = getVideoEl();
    const sec = v ? Math.floor(v.currentTime) : 0;
    const list = Array.isArray(bookmarks[vid]) ? bookmarks[vid] : [];
    const curLine = transcript && transcript.length
      ? (transcript.slice().reverse().find((x) => x.t <= sec + 0.5)?.text || "")
      : "";
    list.push({
      id: "bm_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      t: sec,
      note: String(note || "").trim(),
      text: String(aiText || curLine || "").slice(0, 600),
      createdAt: Date.now(),
    });
    list.sort((a, b) => a.t - b.t);
    bookmarks[vid] = list;
    persistBookmarks();
    touchVideoIndex(vid);
    showToast(`${t("bmSaved")} [${fmt(sec)}]`, "fwd");
    if (showLibrary) renderLibrary();
  }
  function deleteBookmark(vid, id) {
    if (!bookmarks[vid]) return;
    bookmarks[vid] = bookmarks[vid].filter((b) => b.id !== id);
    if (!bookmarks[vid].length) delete bookmarks[vid];
    persistBookmarks();
    if (vid === getVideoId()) touchVideoIndex(vid);
    else if (videoIndex[vid]) { videoIndex[vid].bmCount = (bookmarks[vid] || []).length; persistVideoIndex(); }
    if (showLibrary) renderLibrary();
  }
  async function exportVideoFullMd(vid) {
    const info = videoIndex[vid] || { vid, title: vid, channel: "" };
    const ks = [sumKey(vid, lang, "summary"), sumKey(vid, "uz", "summary"), sumKey(vid, "ru", "summary"), sumKey(vid, "en", "summary"), `chat:${vid}`];
    const data = await chrome.storage.local.get(ks);
    const sumRaw = ks.slice(0, 4).map((k) => data[k]).find(Boolean);
    const sumTxt = typeof sumRaw === "string" ? sumRaw : (sumRaw && sumRaw.text) || "";
    const chList = Array.isArray(data[`chat:${vid}`]) ? data[`chat:${vid}`] : [];
    const bmList = Array.isArray(bookmarks[vid]) ? bookmarks[vid] : [];
    const url = `https://www.youtube.com/watch?v=${vid}`;
    const lines = [
      "---",
      `title: "${String(info.title || vid).replace(/"/g, "'")}"`,
      `channel: "${String(info.channel || "").replace(/"/g, "'")}"`,
      `url: ${url}`,
      `exported: ${new Date().toISOString().slice(0, 10)}`,
      "---",
      "",
      `# ${info.title || vid}`,
      "",
    ];
    if (bmList.length) {
      lines.push(`## ${t("bmTitle")}`, "");
      bmList.forEach((b) => {
        lines.push(`- [${fmt(b.t)}](${url}&t=${b.t}s) ${b.note ? `**${b.note}** — ` : ""}${linkifyTimestampsMd(b.text || "", vid)}`);
      });
      lines.push("");
    }
    if (sumTxt) lines.push(`## ${t("smSummary")}`, "", linkifyTimestampsMd(sumTxt, vid), "");
    if (chList.length) {
      lines.push("## Q&A", "");
      chList.forEach((m) => {
        lines.push(m.role === "user" ? `### Savol\n${m.content}\n` : `### Javob\n${linkifyTimestampsMd(m.content, vid)}\n`);
      });
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    const safe = String(info.title || vid).replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 60) || vid;
    a.href = URL.createObjectURL(blob);
    a.download = `${safe} - Notes.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const isPinnedVid = (vid) => pinnedVideos.some((p) => p.vid === vid);
  async function togglePinVideo(vidOverride) {
    const vid = vidOverride || getVideoId();
    if (!vid) return;
    if (isPinnedVid(vid)) {
      pinnedVideos = pinnedVideos.filter((p) => p.vid !== vid);
      persistPinned();
      showToast(t("pinRemoved"), "back");
      render();
      if (showLibrary) renderLibrary();
      return;
    }
    if (pinnedVideos.length >= 3) { showToast(t("pinMaxVids"), "back"); return; }
    let summary = "";
    let title = vid, channel = "";
    if (vid === getVideoId()) {
      const pc = pageContext();
      title = (videoMeta && videoMeta.title) || pc.title || vid;
      channel = (videoMeta && videoMeta.author) || pc.channel || "";
      summary = (sumStore.summary && sumStore.summary.text) || (transcript && transcript.length ? transcript.slice(0, 80).map((x) => `[${fmt(x.t)}] ${x.text}`).join(" ") : "");
    } else {
      const info = videoIndex[vid] || {};
      title = info.title || vid; channel = info.channel || "";
      const ks = [sumKey(vid, lang, "summary"), sumKey(vid, "uz", "summary"), sumKey(vid, "ru", "summary"), sumKey(vid, "en", "summary")];
      const o = await chrome.storage.local.get(ks);
      const raw = ks.map((k) => o[k]).find(Boolean);
      summary = typeof raw === "string" ? raw : (raw && raw.text) || "";
    }
    if (!summary) { showToast(t("pinNeedSum"), "back"); return; }
    pinnedVideos.push({ vid, title, channel, summary: summary.slice(0, 6000), savedAt: Date.now() });
    persistPinned();
    showToast(t("pinAdded"), "fwd");
    render();
    if (showLibrary) renderLibrary();
  }

  // Video ustida aniq sohani qirqib olish (Region Crop)
  function startRegionCrop() {
    if (attachedFrames.length >= 4) { showToast(t("pinMax"), "back"); return; }
    const v = getVideoEl();
    if (!v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) { showToast(t("pinFail"), "back"); return; }
    const rect = v.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) { showToast(t("pinFail"), "back"); return; }
    const wasPlaying = !v.paused;
    if (wasPlaying) v.pause();

    const old = document.getElementById("yta-crop-ov");
    if (old) old.remove();
    const ov = el("div");
    ov.id = "yta-crop-ov";
    ov.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;`;
    const hint = el("div", "yta-crophint", t("cropHint"));
    const box = el("div", "yta-cropbox");
    ov.append(hint, box);
    (document.fullscreenElement || document.documentElement).append(ov);

    let sx = 0, sy = 0, dragging = false;
    const cleanup = (resume) => {
      ov.remove();
      document.removeEventListener("keydown", onKey, true);
      if (resume && wasPlaying && v.paused) v.play().catch(() => {});
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cleanup(true); showToast(t("cropCancel"), "back"); }
    };
    document.addEventListener("keydown", onKey, true);

    ov.onmousedown = (e) => {
      e.preventDefault(); e.stopPropagation();
      dragging = true;
      sx = clamp(e.clientX - rect.left, 0, rect.width);
      sy = clamp(e.clientY - rect.top, 0, rect.height);
      box.style.display = "block";
      box.style.left = sx + "px"; box.style.top = sy + "px";
      box.style.width = "0px"; box.style.height = "0px";
    };
    ov.onmousemove = (e) => {
      if (!dragging) return;
      const cx = clamp(e.clientX - rect.left, 0, rect.width);
      const cy = clamp(e.clientY - rect.top, 0, rect.height);
      box.style.left = Math.min(sx, cx) + "px";
      box.style.top = Math.min(sy, cy) + "px";
      box.style.width = Math.abs(cx - sx) + "px";
      box.style.height = Math.abs(cy - sy) + "px";
    };
    ov.onmouseup = (e) => {
      if (!dragging) return;
      dragging = false;
      const cx = clamp(e.clientX - rect.left, 0, rect.width);
      const cy = clamp(e.clientY - rect.top, 0, rect.height);
      const rx = Math.min(sx, cx), ry = Math.min(sy, cy);
      const rw = Math.abs(cx - sx), rh = Math.abs(cy - sy);
      cleanup(false);
      if (rw < 16 || rh < 16) { if (wasPlaying) v.play().catch(() => {}); return; }
      try {
        // Video obyektining haqiqiy video kontent maydoni (object-fit: contain nisbatini hisobga olamiz)
        const vRatio = v.videoWidth / v.videoHeight;
        const rRatio = rect.width / rect.height;
        let renW = rect.width, renH = rect.height, offX = 0, offY = 0;
        if (rRatio > vRatio) { renW = rect.height * vRatio; offX = (rect.width - renW) / 2; }
        else { renH = rect.width / vRatio; offY = (rect.height - renH) / 2; }
        const sxV = clamp(((rx - offX) / renW) * v.videoWidth, 0, v.videoWidth - 1);
        const syV = clamp(((ry - offY) / renH) * v.videoHeight, 0, v.videoHeight - 1);
        const swV = clamp((rw / renW) * v.videoWidth, 8, v.videoWidth - sxV);
        const shV = clamp((rh / renH) * v.videoHeight, 8, v.videoHeight - syV);
        const scale = Math.min(1, 1400 / Math.max(swV, shV));
        const cw = Math.max(16, Math.round(swV * scale)), ch = Math.max(16, Math.round(shV * scale));
        const c = document.createElement("canvas");
        c.width = cw; c.height = ch;
        c.getContext("2d").drawImage(v, sxV, syV, swV, shV, 0, 0, cw, ch);
        const url = c.toDataURL("image/jpeg", 0.9);
        const data = url.split(",")[1];
        if (!data) throw new Error("empty");
        attachedFrames.push({ mimeType: "image/jpeg", data, at: `${fmt(v.currentTime)} ✂`, thumb: url });
        showToast(t("cropDone"), "fwd");
        render();
      } catch (_) {
        showToast(t("pinFail"), "back");
      }
    };
  }

  // Ovozda o'qib berish (TTS) — videoni avto pauza/davom ettirish bilan
  function stopTts(resume = true) {
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (_) {}
    const had = !!ttsActiveKey;
    ttsActiveKey = "";
    if (resume && had && ttsWasPlaying) {
      const v = getVideoEl();
      if (v && v.paused) v.play().catch(() => {});
    }
    ttsWasPlaying = false;
    document.querySelectorAll("#yta-panel .yta-tts.on").forEach((b) => b.classList.remove("on"));
  }
  function toggleTts(key, rawText) {
    if (!window.speechSynthesis) { showToast(t("voiceNoSup"), "back"); return; }
    if (ttsActiveKey === key) { stopTts(true); return; }
    stopTts(false);
    const clean = String(rawText || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/\[?\b\d{1,2}:\d{2}(?::\d{2})?\b\]?/g, " ")
      .replace(/[*_`#>|]+/g, " ")
      .replace(/\s+/g, " ").trim();
    if (!clean) return;
    const v = getVideoEl();
    if (v && !v.paused) { ttsWasPlaying = true; v.pause(); }
    ttsActiveKey = key;
    const u = new SpeechSynthesisUtterance(clean.slice(0, 4500));
    const bcp = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" }[lang] || "en-US";
    u.lang = bcp;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const match = voices.find((vo) => vo.lang && vo.lang.toLowerCase().startsWith(bcp.slice(0, 2)));
    if (match) u.voice = match;
    u.onend = () => stopTts(true);
    u.onerror = () => stopTts(true);
    window.speechSynthesis.speak(u);
    document.querySelectorAll(`#yta-panel .yta-tts[data-k="${CSS.escape(key)}"]`).forEach((b) => b.classList.add("on"));
  }

  // Ovozli kiritish (Mikrofon — Web Speech API)
  function stopVoiceInput() {
    voiceListening = false;
    if (speechRec) { try { speechRec.stop(); } catch (_) {} speechRec = null; }
    document.querySelectorAll("#yta-panel .yta-mic.on").forEach((b) => b.classList.remove("on"));
  }
  function toggleVoiceInput(taEl, fitFn, sendBtn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast(t("voiceNoSup"), "back"); return; }
    if (voiceListening) { stopVoiceInput(); return; }
    const baseText = taEl.value ? taEl.value.trimEnd() + " " : "";
    try {
      const rec = new SR();
      rec.lang = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" }[lang] || "en-US";
      rec.interimResults = true;
      rec.continuous = false;
      speechRec = rec;
      voiceListening = true;
      document.querySelectorAll("#yta-panel .yta-mic").forEach((b) => b.classList.add("on"));
      rec.onresult = (ev) => {
        let str = "";
        for (let i = 0; i < ev.results.length; i++) str += ev.results[i][0].transcript;
        taEl.value = baseText + str;
        draft = taEl.value;
        fitFn();
        sendBtn.classList.toggle("ready", !!draft.trim() && !pending.qa);
      };
      rec.onerror = (ev) => {
        stopVoiceInput();
        if (ev.error !== "aborted" && ev.error !== "no-speech") showToast(t("voiceErr") + ": " + ev.error, "back");
      };
      rec.onend = () => stopVoiceInput();
      rec.start();
    } catch (_) {
      stopVoiceInput();
      showToast(t("voiceErr"), "back");
    }
  }

  function sumKey(id, l, m) { return m === "summary" ? `sum:${id}:${l}` : `sum:${id}:${l}:${m}`; }
  function anKey(id, l, m) { return `an2:${id}:${l}:${m}`; }
  function stripMetrics(txt) {
    return String(txt || "").replace(/^\s*>>>METRICS:[^\n]*\n*/i, "").replace(/^\s*>{1,3}M(?:E(?:T(?:R(?:I(?:C(?:S)?)?)?)?)?)?:?[^\n]*$/i, "").trimStart();
  }
  function parseMetrics(txt) {
    const s = String(txt || "");
    const m = s.match(/^\s*>>>METRICS:\s*(.+)$/im);
    if (!m) return { metrics: [], content: s.trim() };
    const metrics = m[1].split("|").map((part) => {
      const i = part.indexOf("=");
      if (i < 1) return null;
      return { k: part.slice(0, i).trim(), v: part.slice(i + 1).trim() };
    }).filter((x) => x && x.k && x.v).slice(0, 4);
    const content = (s.slice(0, m.index) + s.slice(m.index + m[0].length)).trim();
    return { metrics, content };
  }
  function saveChat(vid) {
    if (!vid) return;
    const clean = chat
      .filter((m) => !m.failed && (m.role === "user" || m.role === "assistant"))
      .slice(-30)
      .map(({ role, content, sources, model, vision, visionCount, nativeVideo, followups, tok }) => ({ role, content, sources, model, vision, visionCount, nativeVideo, followups, tok }));
    if (clean.length) saveCache(`chat:${vid}`, clean);
    else chrome.storage.local.remove(`chat:${vid}`).catch(() => {});
    touchVideoIndex(vid);
  }
  async function loadCached() {
    const id = getVideoId();
    if (!id) return;
    const modes = ["summary", "chapters", "factcheck", "study"];
    const anModes = ["music", "deep", "score"];
    const ks = [...modes.map((m) => sumKey(id, lang, m)), ...anModes.map((m) => anKey(id, lang, m)), `chat:${id}`];
    const o = await chrome.storage.local.get(ks);
    modes.forEach((m) => {
      const v = o[sumKey(id, lang, m)];
      if (v) sumStore[m] = typeof v === "string" ? { text: v, sources: [] } : v;
      else delete sumStore[m];
    });
    anModes.forEach((m) => {
      const v = o[anKey(id, lang, m)];
      if (v && typeof v === "object" && v.text) anStore[m] = v;
      else delete anStore[m];
    });
    summaryText = sumStore.summary ? sumStore.summary.text : null;
    if (!chat.length && Array.isArray(o[`chat:${id}`]) && o[`chat:${id}`].length) {
      chat = o[`chat:${id}`].map((m) => ({ ...m, noEnter: true }));
      renderedLen = chat.length;
    }
  }

  let anRaf = 0;
  function paintAnalyze() {
    if (anRaf) return;
    anRaf = requestAnimationFrame(() => {
      anRaf = 0;
      const d = document.querySelector("#yta-panel .yta-doc.live-an");
      if (!d) return;
      const vis = stripMetrics(anLive);
      if (vis) {
        paintLive(d, vis);
        if (!userScrolledUp) body.scrollTop = body.scrollHeight;
      } else d.replaceChildren(waitEl("waitSummary", pending.analyze));
    });
  }
  function cancelAnalyze() {
    if (!pending.analyze) return;
    anToken++;
    if (anCancel) { anCancel.aborted = true; anCancel.cancel && anCancel.cancel(); anCancel = null; }
    const p = parseMetrics(anLive);
    if (p.content) anStore[anMode] = { text: p.content, metrics: p.metrics, sources: [] };
    anLive = ""; pending.analyze = 0; statusNote = "";
    maybeStopTick();
    render();
  }
  async function runAnalyze() {
    if (pending.analyze || !getVideoId()) return;
    const tok = ++anToken;
    const vid = getVideoId();
    const am = anMode;
    const ctrl = { aborted: false, cancel: null };
    anCancel = ctrl;
    anError = null;
    anLive = "";
    userScrolledUp = false;
    pending.analyze = Date.now();
    ensureTick();
    render();
    const cfg = {
      music: { prompt: PROMPTS[lang].anMusic, ask: t("genAnMusic"), search: useSearch, maxOut: 4096, think: "low" },
      deep: { prompt: PROMPTS[lang].anDeep, ask: t("genAnDeep"), search: useSearch, maxOut: 4600, think: "low" },
      score: { prompt: PROMPTS[lang].anScore, ask: t("genAnScore"), search: false, maxOut: 3200, think: "low" },
    }[am] || { prompt: PROMPTS[lang].anDeep, ask: t("genAnDeep"), search: false, maxOut: 4600, think: "low" };
    const r = await ask(cfg.prompt, [{ role: "user", content: cfg.ask }], cfg.search, {
      question: "", budget: PERF[perf].maxChars, maxOut: cfg.maxOut, eco: PERF[perf].eco, think: cfg.think, fb: 26000, ctrl,
      intent: { overview: true, analytical: am !== "score" },
      onDelta: (d) => { if (vid === getVideoId() && tok === anToken) { anLive += d; paintAnalyze(); } },
      onReset: () => { if (tok === anToken) { anLive = ""; paintAnalyze(); } },
    });
    if (tok !== anToken) return;
    if (isKeyProblem(r)) {
      anCancel = null; anLive = ""; pending.analyze = 0; statusNote = "";
      maybeStopTick();
      needKey("analyze");
      return;
    }
    anCancel = null; statusNote = "";
    if (vid !== getVideoId() || tok !== anToken) return;
    anLive = "";
    pending.analyze = 0;
    if (r.error) anError = errText(r);
    else {
      const parsed = parseMetrics(r.text);
      const tokCount = r.usage ? (r.usage.totalTok || ((r.usage.inTok || 0) + (r.usage.outTok || 0))) : 0;
      const entry = { text: parsed.content, metrics: parsed.metrics, sources: r.sources || [], model: r.model || "", nativeVideo: !!r.nativeVideo, tok: tokCount };
      anStore[am] = entry;
      if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
      saveCache(anKey(vid, lang, am), entry);
      touchVideoIndex(vid);
    }
    maybeStopTick();
    render();
  }

  function cancelSummary() {
    if (!pending.summary) return;
    sumToken++;
    if (summaryCancel) { summaryCancel.aborted = true; summaryCancel.cancel && summaryCancel.cancel(); summaryCancel = null; }
    if (summaryLive.trim()) {
      sumStore[sumMode] = { text: summaryLive.trim(), sources: [] };
      if (sumMode === "summary") summaryText = summaryLive.trim();
    }
    summaryLive = ""; pending.summary = 0; statusNote = "";
    maybeStopTick();
    render();
  }
  async function runSummary() {
    if (pending.summary || !getVideoId()) return;
    const tok = ++sumToken;
    const vid = getVideoId();
    const sm = sumMode;
    const ctrl = { aborted: false, cancel: null };
    summaryCancel = ctrl;
    summaryError = null;
    summaryLive = "";
    userScrolledUp = false;
    pending.summary = Date.now();
    ensureTick();
    render();
    const cfg = {
      summary: { prompt: PROMPTS[lang].summary, ask: PROMPTS[lang].summaryAsk, search: false, maxOut: PERF[perf].maxOut, think: "low", eco: PERF[perf].eco },
      chapters: { prompt: PROMPTS[lang].chapters, ask: PROMPTS[lang].chaptersAsk, search: false, maxOut: 2200, think: "low", eco: false },
      factcheck: { prompt: PROMPTS[lang].factcheck, ask: PROMPTS[lang].factcheckAsk, search: true, maxOut: 3200, think: "low", eco: false },
      study: { prompt: PROMPTS[lang].study, ask: PROMPTS[lang].studyAsk, search: false, maxOut: 4096, think: "low", eco: false },
    }[sm] || { prompt: PROMPTS[lang].summary, ask: PROMPTS[lang].summaryAsk, search: false, maxOut: PERF[perf].maxOut, think: "low", eco: PERF[perf].eco };
    const r = await ask(cfg.prompt, [{ role: "user", content: cfg.ask }], cfg.search, {
      question: "", budget: PERF[perf].maxChars, maxOut: cfg.maxOut, eco: cfg.eco, think: cfg.think, fb: 26000, ctrl,
      onDelta: (d) => { if (vid === getVideoId() && tok === sumToken) { summaryLive += d; paintSummary(); } },
      onReset: () => { if (tok === sumToken) { summaryLive = ""; paintSummary(); } },
    });
    if (tok !== sumToken) return;
    if (isKeyProblem(r)) {
      summaryCancel = null; summaryLive = ""; pending.summary = 0; statusNote = "";
      maybeStopTick();
      needKey("summary");
      return;
    }
    if (!r.error && langMismatch(r.text)) {
      let first = true;
      const fx = await fixLanguage(r.text, cfg.maxOut, (d) => {
        if (vid !== getVideoId() || tok !== sumToken) return;
        if (first) { summaryLive = ""; first = false; }
        summaryLive += d;
        paintSummary();
      }, () => { if (tok === sumToken) { summaryLive = ""; first = false; paintSummary(); } }, ctrl);
      if (vid !== getVideoId() || tok !== sumToken) return;
      if (!fx.error && fx.text) r.text = fx.text;
    }
    summaryCancel = null;
    statusNote = "";
    if (vid !== getVideoId() || tok !== sumToken) return;
    summaryLive = "";
    pending.summary = 0;
    if (r.error) summaryError = errText(r);
    else {
      const tok = r.usage ? (r.usage.totalTok || ((r.usage.inTok || 0) + (r.usage.outTok || 0))) : 0;
      const entry = { text: r.text, sources: r.sources || [], model: r.model || "", nativeVideo: !!r.nativeVideo, tok };
      sumStore[sm] = entry;
      if (sm === "summary") summaryText = r.text;
      if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
      saveCache(sumKey(vid, lang, sm), sm === "summary" && !entry.sources.length && !entry.nativeVideo && !tok ? r.text : entry);
      touchVideoIndex(vid);
    }
    maybeStopTick();
    render();
  }

  // Oqim matnini DOM'da inkremental yangilash: o'zgarmagan bloklarga tegmaydi (miltillash yo'q), yangi blok silliq chiqadi
  function paintLive(container, text) {
    container.querySelectorAll(".yta-wait").forEach((w) => w.remove());
    const base = (x) => x.className.replace(/\byta-blk\b/g, "").trim();
    const old = [...container.children].filter((c) => !c.classList.contains("yta-caret"));
    const tmp = el("div");
    renderRich(tmp, text);
    const nu = [...tmp.children];
    nu.forEach((n, i) => {
      const o = old[i];
      if (!o) { if (anim) n.classList.add("yta-blk"); container.append(n); }
      else if (o.innerHTML !== n.innerHTML) {
        if (o.tagName === n.tagName && base(o) === base(n)) o.replaceChildren(...n.childNodes);
        else o.replaceWith(n);
      }
    });
    for (let i = nu.length; i < old.length; i++) old[i].remove();
    let caret = container.querySelector(".yta-caret");
    if (!caret) caret = el("span", "yta-caret");
    container.append(caret);
  }
  let summaryLive = "";
  let sumRaf = 0;
  function paintSummary() {
    if (sumRaf) return;
    sumRaf = requestAnimationFrame(() => {
      sumRaf = 0;
      const d = document.querySelector("#yta-panel .yta-doc.live");
      if (!d) return;
      if (summaryLive) {
        paintLive(d, summaryLive);
        if (!userScrolledUp) body.scrollTop = body.scrollHeight;
      } else d.replaceChildren(waitEl("waitSummary", pending.summary));
    });
  }
  let fixing = false;
  let streamRaf = 0;
  function paintStream() {
    if (streamRaf) return;
    streamRaf = requestAnimationFrame(() => {
      streamRaf = 0;
      const b = document.querySelector("#yta-panel .yta-bubble.stream");
      if (!b) return;
      if (fixing) b.dataset.fix = t("waitFix"); else delete b.dataset.fix;
      const visible = stripFollowups(streamText);
      if (visible) {
        paintLive(b, visible);
        if (!userScrolledUp) body.scrollTop = body.scrollHeight;
      } else b.replaceChildren(waitEl("waitAnswer", pending.qa));
    });
  }
  let qaToken = 0;
  // Foydalanuvchi savolni to'xtatadi: qisman javob (bo'lsa) saqlanadi
  function cancelQuestion() {
    if (!pending.qa) return;
    qaToken++;
    if (qaCancel) { qaCancel.aborted = true; qaCancel.cancel && qaCancel.cancel(); qaCancel = null; }
    const clean = stripFollowups(streamText).trim();
    if (clean) { chat.push({ role: "assistant", content: clean, sources: [], noEnter: true }); saveChat(getVideoId()); }
    streamText = ""; pending.qa = 0; qaStage = ""; analysisProg = null; statusNote = ""; waitShown = false; fixing = false;
    maybeStopTick();
    render();
  }
  const asksAboutComments = (q) => /(izoh|komment|коммент|comment|odamlar nima|люди пиш|people say)/i.test(String(q || ""));
  async function runQuestion(q, qOpts = {}) {
    if (pending.qa || !getVideoId()) return;
    const tok = ++qaToken;
    const vid = getVideoId();
    const ctrl = { aborted: false, cancel: null };
    qaCancel = ctrl;
    // Biriktirilgan kadrlar bo'lsa shularni yuboramiz; aks holda faqat vizual/joriy-lahza savolida yoki subtitrsiz videoda avto-kadr olamiz (token va TPM'ni tejaydi!)
    const intent = classifyIntent(q);
    const pinned = attachedFrames.length ? attachedFrames.map(({ mimeType, data, at }) => ({ mimeType, data, at })) : [];
    attachedFrames = [];
    const wantAutoFrame = !pinned.length && useVision && (intent.visual || intent.moment || !transcript || !transcript.length);
    const autoFrame = wantAutoFrame ? captureFrame(false) : null;
    const frames = pinned.length ? pinned : autoFrame ? [autoFrame] : [];
    const userMsg = { role: "user", content: q };
    chat.push(userMsg);
    draft = "";
    streamText = "";
    userScrolledUp = false;
    pending.qa = Date.now();
    sendFlash = true;
    ensureTick();
    render();
    let history = compactChatHistory(
      chat
        .filter((m) => !m.failed && (m.role === "user" || m.role === "assistant"))
        .map(({ role, content }) => ({ role, content }))
        .slice(-Math.max(PERF[perf].hist, 8))
    );
    while (history.length && history[0].role !== "user") history.shift();
    const last = history[history.length - 1];
    last.content = last.content + "\n\n" + PROMPTS[lang].suffix;
    const mode = MODES[answerMode] || MODES.broad;
    // Izohlar tahlili yoqiq bo'lsa yoki savolda izohlar so'ralsa, top izohlarni yuklaymiz
    let commentsTxt = "";
    if (useComments || asksAboutComments(q)) {
      statusNote = t("waitComments");
      tick();
      const clist = await loadComments(35);
      if (vid !== getVideoId() || tok !== qaToken) return;
      commentsTxt = formatComments(clist);
      if (!commentsTxt) showToast(t("commentsNone"), "back");
      statusNote = "";
    }
    // Xarita faqat transkript to'liq sig'masa (juda uzun video) va Batafsil rejimda tuziladi.
    if (transcript && mode.map && !analysisText && isPartial()) {
      const ar = await ensureAnalysis(vid);
      if (vid !== getVideoId() || tok !== qaToken) return;
      statusNote = "";
      if (ar.error) { qaStage = ""; analysisProg = null; }
    }
    qaStage = "";
    const prevUsers = chat.filter((m) => m.role === "user" && m !== userMsg).slice(-2).map((m) => m.content).join(" ");
    const qtext = q + (q.split(/\s+/).length < 6 && prevUsers ? " " + prevUsers : "");
    const pc = pageContext();
    const moment = momentExcerpt(pc.sec);
    const frameNote =
      frames.length > 1
        ? PROMPTS[lang].multiFrame.replace("{n}", String(frames.length)).replace("{ts}", frames.map((f, i) => `#${i + 1} [${f.at}]`).join(", "))
        : frames.length === 1
        ? PROMPTS[lang].hasFrame.replace("{t}", frames[0].at)
        : PROMPTS[lang].noFrame;
    const tail = [
      PROMPTS[lang].modes[answerMode],
      intentGuidance(intent),
      useSearch ? "" : PROMPTS[lang].noSearch,
      frameNote,
      pc.now ? `Current player time: ${pc.now}` : "",
      moment ? `Exact transcript around current player time (${pc.now}):\n${moment}` : "",
      answerMode !== "fast" ? PROMPTS[lang].followupHint : "",
    ].filter(Boolean).join("\n");
    const qaThink = intent.analytical && mode.think === "low" ? "medium" : mode.think;
    const qaBudget = Math.min(mode.full ? FULL_CHARS : mode.budget, PERF[perf].maxChars);
    const r = await ask(PROMPTS[lang].qa, history, useSearch, {
      question: qtext,
      budget: qaBudget,
      intent,
      analysis: analysisText || null,
      comments: commentsTxt,
      maxOut: mode.maxOut,
      think: qaThink,
      fb: mode.fb,
      frames: frames.length ? frames : null,
      excludeModels: qOpts.excludeModels || null,
      ctrl,
      eco: answerMode === "fast" || PERF[perf].eco,
      tail,
      onDelta: (d) => { if (vid === getVideoId() && tok === qaToken) { streamText += d; paintStream(); } },
      onReset: () => { if (tok === qaToken) { streamText = ""; paintStream(); } },
    });
    if (tok !== qaToken) return; // foydalanuvchi to'xtatgan
    if (isKeyProblem(r)) {
      qaCancel = null;
      chat = chat.filter((x) => x !== userMsg);
      streamText = ""; pending.qa = 0; qaStage = ""; statusNote = ""; waitShown = false; fixing = false;
      maybeStopTick();
      needKey("qa", q);
      return;
    }
    let parsed = r.error ? { content: "", followups: [] } : parseFollowups(r.text);
    if (!r.error && langMismatch(parsed.content)) {
      fixing = true;
      let first = true;
      paintStream();
      const fx = await fixLanguage(parsed.content, mode.maxOut, (d) => {
        if (vid !== getVideoId() || tok !== qaToken) return;
        if (first) { streamText = ""; first = false; }
        streamText += d;
        paintStream();
      }, () => { if (tok === qaToken) { streamText = ""; first = false; paintStream(); } }, ctrl);
      fixing = false;
      if (tok !== qaToken) return;
      if (!fx.error && fx.text) parsed.content = stripFollowups(fx.text);
      else streamText = parsed.content;
    }
    qaCancel = null;
    statusNote = "";
    if (vid !== getVideoId()) return;
    const streamed = !!streamText;
    streamText = "";
    pending.qa = 0;
    waitShown = false;
    if (r.error) {
      userMsg.failed = true;
      chat.push({ role: "error", content: errText(r), retry: q, retryOf: userMsg, isQuota: !!(r.quota || r.tpm || r.quotaKind) });
    } else {
      const tokCount = r.usage ? (r.usage.totalTok || ((r.usage.inTok || 0) + (r.usage.outTok || 0))) : 0;
      if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
      chat.push({
        role: "assistant",
        content: parsed.content,
        sources: r.sources || [],
        model: r.model || "",
        tok: tokCount,
        vision: frames.length > 0,
        visionCount: frames.length,
        nativeVideo: !!r.nativeVideo,
        followups: parsed.followups,
        noEnter: streamed,
      });
      saveChat(vid);
    }
    maybeStopTick();
    render();
  }

  // ---------- Transkript tarjimasi ----------
  async function loadTrCache(l) {
    const id = getVideoId();
    if (!id) return;
    const k = `tr:${id}:${l}`;
    const o = await chrome.storage.local.get(k);
    if (o[k]) trStore[l] = { lines: o[k], done: true };
  }
  function trChunks(blocks) {
    const chunks = [];
    let cur = [], size = 0;
    blocks.forEach((b, i) => {
      if (size + b.text.length > 5500 && cur.length) { chunks.push(cur); cur = []; size = 0; }
      cur.push(i);
      size += b.text.length + 8;
    });
    if (cur.length) chunks.push(cur);
    return chunks;
  }
  function cancelTranslate() {
    if (!trPending) return;
    trToken++;
    trPending = null; statusNote = "";
    maybeStopTick();
    render();
  }
  async function runTranslate(l) {
    if (!transcript) return;
    if (trPending) { trToken++; trPending = null; }
    const tok = ++trToken;
    const vid = getVideoId();
    const blocks = getBlocks();
    const st = trStore[l] || (trStore[l] = { lines: [], done: false });
    const chunks = trChunks(blocks);
    trPending = l;
    trStart = Date.now();
    ensureTick();
    trError = null;
    trProg = { i: 0, n: chunks.length };
    render();
    for (let ci = 0; ci < chunks.length; ci++) {
      if (tok !== trToken) return;
      if (chunks[ci].every((i) => st.lines[i])) { trProg.i = ci + 1; continue; }
      const input = chunks[ci].map((i) => `${i + 1}|${blocks[i].text}`).join("\n");
      const r = await callBg(trPrompt(TR_NAMES[l]), [{ role: "user", content: input }], { maxOut: 6000, eco: true });
      if (vid !== getVideoId() || tok !== trToken) return;
      if (isKeyProblem(r)) {
        statusNote = ""; trPending = null; maybeStopTick();
        needKey("translate", l);
        return;
      }
      if (r.error) { trError = errText(r); break; }
      r.text.split("\n").forEach((line) => {
        const m = line.match(/^\s*(\d+)\s*[|:]\s*(.*)$/);
        if (!m) return;
        const i = Number(m[1]) - 1;
        if (blocks[i] && m[2]) st.lines[i] = m[2].trim();
      });
      trProg.i = ci + 1;
      if (capMode !== "off") { updateCapOverlay(); syncCapBar(); }
      if (trLang === l) render();
    }
    if (tok !== trToken) return;
    statusNote = "";
    trPending = null;
    maybeStopTick();
    if (!trError && blocks.every((_, i) => st.lines[i])) {
      st.done = true;
      saveCache(`tr:${vid}:${l}`, st.lines);
    }
    if (capMode !== "off") { updateCapOverlay(); syncCapBar(); }
    render();
  }

  // ---------- Kutish hisoblagichi ----------
  function tick() {
    document.querySelectorAll("#yta-panel .yta-wait").forEach((n) => {
      const sec = Math.floor((Date.now() - Number(n.dataset.start)) / 1000);
      const w = n.querySelector(".yta-wt");
      if (w && n.dataset.label) w.textContent = `${n.dataset.label} ${sec} ${t("sec")}` + (statusNote ? " · " + statusNote : "");
    });
    applyGlow();
  }
  const isBusy = () => !!(pending.summary || pending.analyze || pending.qa || trPending || aiSubBusy);
  const ensureTick = () => { if (!tickId) tickId = setInterval(tick, 1000); applyGlow(); };
  const maybeStopTick = () => {
    if (!isBusy() && tickId) { clearInterval(tickId); tickId = null; }
    applyGlow();
  };
  // iOS uslubidagi aylanuvchi yuklanish belgisi
  function spinner(size = 16) {
    const sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "0 0 24 24");
    sv.setAttribute("width", size);
    sv.setAttribute("height", size);
    sv.setAttribute("class", "yta-spin");
    for (let i = 0; i < 12; i++) {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", "12"); l.setAttribute("y1", "2.5"); l.setAttribute("x2", "12"); l.setAttribute("y2", "7");
      l.setAttribute("transform", `rotate(${i * 30} 12 12)`);
      l.style.animationDelay = `${(i - 12) / 12}s`;
      sv.append(l);
    }
    return sv;
  }
  function waitEl(key, start, extra) {
    const label = t(key) + (extra || "");
    const w = el("div", "yta-wait");
    const dots = el("span", "yta-dots");
    dots.append(el("i"), el("i"), el("i"));
    w.append(dots, el("span", "yta-wt", `${label} 0 ${t("sec")}`));
    w.dataset.label = label;
    w.dataset.start = String(start);
    return w;
  }

  // ---------- Interfeys: asosiy elementlar ----------
  const btn = el("button");
  btn.id = "yta-btn";
  btn.append(logo(26, 18));

  const panel = el("div");
  panel.id = "yta-panel";

  const head = el("div", "yta-head");
  const title = el("div", "yta-title");
  const verEl = el("button", "yta-ver", "v" + VERSION);
  verEl.type = "button";
  verEl.title = t("sUpdate");
  verEl.onclick = () => {
    settingsOpen = "upd";
    setDrawer(true);
    if (settingsUI && settingsUI.openGroup) settingsUI.openGroup("upd", true);
  };
  title.append(logo(22, 16), el("span", null, "YT Assistant"), verEl);
  const headAct = el("div", "yta-hact");
  const styleHeadBtn = el("button", "yta-ib");
  styleHeadBtn.append(icon("palette", 16));
  styleHeadBtn.onclick = () => setStudio(!studioOpen);
  const cmdHeadBtn = el("button", "yta-ib");
  cmdHeadBtn.append(icon("search", 16));
  cmdHeadBtn.onclick = () => setCmdPalette(!cmdOpen);
  const bmHeadBtn = el("button", "yta-ib");
  bmHeadBtn.append(icon("bookmark", 17));
  bmHeadBtn.onclick = () => addBookmark();
  const libHeadBtn = el("button", "yta-ib");
  libHeadBtn.append(icon("book", 17));
  libHeadBtn.onclick = () => setLibrary(!showLibrary);
  const xBtn = el("button", "yta-ib yta-x");
  xBtn.append(icon("x", 20));
  headAct.append(styleHeadBtn, cmdHeadBtn, bmHeadBtn, libHeadBtn, xBtn);
  head.append(title, headAct);

  // Uslubga xos arxitekturaviy xrom tasmasi (HUD cockpit / Industrial dual-LED / CAD path / Grafana sparkline / Blueprint title block)
  const chromeBar = el("div", "yta-chromebar");
  const cbLeft = el("div", "yta-cbleft");
  const cbDot = el("i", "yta-cbdot");
  const cbDot2 = el("i", "yta-cbdot2");
  const cbTxt = el("span", null, "SYS // READY");
  cbLeft.append(cbDot, cbDot2, cbTxt);
  const cbSpark = document.createElementNS(NS, "svg");
  cbSpark.setAttribute("viewBox", "0 0 42 12");
  cbSpark.setAttribute("class", "yta-cbspark");
  const cbPoly = document.createElementNS(NS, "polyline");
  cbPoly.setAttribute("points", "1,10 8,6 15,8 22,3 29,6 35,2 41,4");
  cbPoly.setAttribute("fill", "none");
  cbPoly.setAttribute("stroke", "currentColor");
  cbPoly.setAttribute("stroke-width", "1.5");
  cbPoly.setAttribute("stroke-linecap", "round");
  cbSpark.append(cbPoly);
  const cbMid = el("span", "yta-cbmid", "REV 6.0");
  const cbRight = el("span", "yta-cbright", "v" + VERSION);
  chromeBar.append(cbLeft, cbSpark, cbMid, cbRight);
  function updateChromeBar() {
    const st = effectiveStyleId();
    const mName = (quickModelInfo.quickModel || quickModelInfo.mainModel || "gemini").replace(/^gemini-/, "g");
    const tabLbl = tab.toUpperCase();
    const mediaTag = isMusicVid ? "AUDIO/SONG" : "VIDEO";
    if (st === "futuristic-hud") { cbTxt.textContent = `SYS.05 // ACTIVE · ${mediaTag}`; cbMid.textContent = tabLbl; cbRight.textContent = `${mName}`; }
    else if (st === "industrial") { cbTxt.textContent = `RUN · UNIT YT-06 // ${mediaTag}`; cbMid.textContent = "CH-01"; cbRight.textContent = `v${VERSION}`; }
    else if (st === "cad-engineering") { cbTxt.textContent = `CAD // X:0.00 Y:0.00 · ${tabLbl}`; cbMid.textContent = "SCALE 1:1"; cbRight.textContent = `NODE: ${getVideoId() || "---"}`; }
    else if (st === "scientific-telemetry") { cbTxt.textContent = `LIVE · 42ms · ${mediaTag}`; cbMid.textContent = mName; cbRight.textContent = `${quickModelInfo.usageStats?.reqs || 0} REQ`; }
    else if (st === "blueprint") { cbTxt.textContent = `DWG-14 // SCALE 1:1`; cbMid.textContent = `SHEET 01/01 · REV ${VERSION.slice(0, 3)}`; cbRight.textContent = `${mediaTag} · ${tabLbl}`; }
  }

  const tabsBox = el("div", "yta-tabs");
  const TAB_META = [
    { id: "summary", ico: "fileText", short: "SUM", key: "1" },
    { id: "analyze", ico: "activity", short: "ANL", key: "2" },
    { id: "qa", ico: "chat", short: "Q&A", key: "3" },
    { id: "text", ico: "alignLeft", short: "TXT", key: "4" },
  ];
  const tabBtns = TAB_META.map((tm) => {
    const b = el("button");
    b.dataset.tab = tm.id;
    b.dataset.short = tm.short;
    const icoSpan = el("span", "yta-tico");
    icoSpan.append(icon(tm.ico, 14));
    const lblSpan = el("span", "yta-tlbl", "");
    const keySpan = el("span", "yta-tkey", tm.key);
    b.append(icoSpan, lblSpan, keySpan);
    tabsBox.append(b);
    return b;
  });
  // Sozlamalar: tablar qatoridagi maxsus aylanuvchi gear (bosilganda sozlamalar chapdan sirpanib chiqadi)
  const gearBtn = el("button", "yta-gear2");
  const gearRing = el("span", "yta-gring");
  gearRing.append(icon("gear", 20), el("i", "yta-gdot"));
  gearBtn.append(gearRing);
  const tabRow = el("div", "yta-tabrow");
  tabRow.append(tabsBox, gearBtn);
  // Interaktiv Video Mini-Timeline (boblar + SponsorBlock + bookmarklar)
  const miniTl = el("div", "yta-minitl");
  const mtlTrack = el("div", "yta-mtltrack");
  const mtlProg = el("div", "yta-mtlprog");
  const mtlTip = el("div", "yta-mtltip");
  const mtlTime = el("span", "yta-mtltime", "0:00");
  mtlTrack.append(mtlProg, mtlTip);
  mtlTrack.onmousemove = (e) => {
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    if (!dur) return;
    const r = mtlTrack.getBoundingClientRect();
    const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
    const sec = Math.floor(ratio * dur);
    const chItems = videoMeta && (videoMeta.chapterItems || parseChapterItems(videoMeta.chapters));
    const ch = chItems && chItems.length ? chItems.slice().reverse().find((c) => c.t <= sec) : null;
    mtlTip.textContent = ch && ch.title ? `${fmt(sec)} · ${ch.title.slice(0, 26)}` : fmt(sec);
    mtlTip.style.left = clamp(ratio * 100, 12, 88) + "%";
    mtlTip.classList.add("has");
  };
  mtlTrack.onmouseleave = () => mtlTip.classList.remove("has");
  mtlTrack.onclick = (e) => {
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    if (!dur) return;
    const r = mtlTrack.getBoundingClientRect();
    const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
    seek(Math.floor(ratio * dur));
  };
  miniTl.append(mtlTrack, mtlTime);
  const sub = el("div", "yta-sub"); // "Matn" yorlig'idagi doimiy tarjima tanlovi (DOM almashmaydi, shuning uchun animatsiya uzilmaydi)
  sub.style.display = "none";
  const updBanner = el("div", "yta-updbanner");
  const updBannerTxt = el("span", "yta-updtxt");
  const updBannerBtn = el("button", "yta-updbtn");
  updBannerBtn.type = "button";
  const updBannerX = el("button", "yta-updx", "×");
  updBannerX.type = "button";
  updBannerX.onclick = () => { updateState.dismissed = true; paintUpdateUI(); };
  updBanner.append(updBannerTxt, updBannerBtn, updBannerX);
  const body = el("div", "yta-body");
  const foot = el("div", "yta-foot");
  // Keng panel (Split-View >= 680px): chap ustunda Matn/Lyrics, o'ngda asosiy tarkib
  const mainWrap = el("div", "yta-main");
  const splitCol = el("div", "yta-splitcol");
  const mainCol = el("div", "yta-maincol");
  mainCol.append(sub, updBanner, body, foot);
  mainWrap.append(splitCol, mainCol);
  // Buyruqlar palitrasi (Alt+K)
  const cmdOv = el("div", "yta-cmd");
  const cmdBox = el("div", "yta-cmdbox");
  const cmdIn = el("input", "yta-cmdin");
  cmdIn.type = "text"; cmdIn.autocomplete = "off"; cmdIn.spellcheck = false;
  const cmdList = el("div", "yta-cmdlist");
  cmdBox.append(cmdIn, cmdList);
  cmdOv.append(cmdBox);
  cmdOv.addEventListener("mousedown", (e) => { if (e.target === cmdOv) setCmdPalette(false); });
  // Sozlamalar paneli (chapdan sirpanib chiqadi)
  const scrim = el("div", "yta-scrim");
  const sheet = el("div", "yta-sheet");
  const sheetHead = el("div", "yta-sheethead");
  const sheetTitle = el("div", "yta-sheettitle");
  const sheetClose = el("button", "yta-ib yta-x");
  sheetClose.append(icon("x", 20));
  sheetHead.append(sheetTitle, sheetClose);
  const sheetBody = el("div", "yta-sheetbody");
  const sheetPrevBar = el("div", "yta-prevbar");
  const sheetPrevTxt = el("span", "yta-prevtxt");
  const sheetPrevLive = el("button", null, "");
  sheetPrevLive.type = "button";
  sheetPrevLive.onclick = () => { setDrawer(false, true); setStudio(true); };
  const sheetPrevApply = el("button", "apply", "");
  sheetPrevApply.type = "button";
  sheetPrevApply.onclick = () => commitStyle();
  const sheetPrevCancel = el("button", null, "");
  sheetPrevCancel.type = "button";
  sheetPrevCancel.onclick = () => cancelStylePreview(false);
  const sheetPrevReset = el("button", null, "");
  sheetPrevReset.type = "button";
  sheetPrevReset.onclick = () => resetAppearance();
  sheetPrevBar.append(sheetPrevTxt, sheetPrevLive, sheetPrevApply, sheetPrevCancel, sheetPrevReset);
  const sheetFoot = el("div", "yta-sheetfoot");
  sheet.append(sheetHead, sheetBody, sheetPrevBar, sheetFoot);
  // Jonli Uslublar Studiyasi (asosiy oynani yopmasdan turib barcha 15 arxitekturani real vaqtda almashtirish!)
  const studioBar = el("div", "yta-studio");
  const stTop = el("div", "yta-sttop");
  const stPrevBtn = el("button", "yta-stnav", "◀");
  stPrevBtn.type = "button";
  const stInfo = el("div", "yta-stinfo");
  const stCode = el("span", "yta-stcode");
  const stName = el("strong", "yta-stname");
  const stBadge = el("span", "yta-stbadge");
  stInfo.append(stCode, stName, stBadge);
  const stNextBtn = el("button", "yta-stnav", "▶");
  stNextBtn.type = "button";
  const stGalBtn = el("button", "yta-stbtn");
  stGalBtn.type = "button";
  stGalBtn.onclick = () => {
    setStudio(false, true);
    settingsOpen = "ui";
    setDrawer(true);
    if (settingsUI && settingsUI.openGroup) settingsUI.openGroup("ui", true);
  };
  const stCloseBtn = el("button", "yta-stx", "×");
  stCloseBtn.type = "button";
  stCloseBtn.onclick = () => setStudio(false, false);
  stTop.append(stPrevBtn, stInfo, stNextBtn, stGalBtn, stCloseBtn);
  const stRail = el("div", "yta-strail");
  const stChips = PRESET_API.PRESET_CATALOG.map((p) => {
    const c = el("button", "yta-stchip");
    c.type = "button";
    c.dataset.preset = p.id;
    c.title = `${p.code} · ${p.name} (${p.badge || ""})`;
    const dot = el("i", "yta-stdot");
    dot.style.background = p.colors.accent;
    dot.style.boxShadow = `0 0 0 2px ${p.colors.bg}`;
    c.append(dot, el("span", null, p.code));
    c.onclick = () => previewStyle(p.id);
    stRail.append(c);
    return [p.id, c];
  });
  const stAct = el("div", "yta-stact");
  const stApplyBtn = el("button", "yta-stbtn pri");
  stApplyBtn.type = "button";
  stApplyBtn.onclick = async () => { await commitStyle(); setStudio(false, true); };
  const stCancelBtn = el("button", "yta-stbtn");
  stCancelBtn.type = "button";
  stCancelBtn.onclick = () => { cancelStylePreview(false); setStudio(false, true); };
  const stResetBtn = el("button", "yta-stbtn");
  stResetBtn.type = "button";
  stResetBtn.onclick = () => resetAppearance();
  stAct.append(stApplyBtn, stCancelBtn, stResetBtn);
  studioBar.append(stTop, stRail, stAct);
  const stepStudio = (delta) => {
    const list = PRESET_API.PRESET_CATALOG;
    const curIdx = Math.max(0, list.findIndex((p) => p.id === effectiveStyleId()));
    const nxt = list[(curIdx + delta + list.length) % list.length];
    previewStyle(nxt.id);
  };
  stPrevBtn.onclick = () => stepStudio(-1);
  stNextBtn.onclick = () => stepStudio(1);
  function syncStudioBar() {
    if (!studioBar) return;
    const eff = effectiveStyleId();
    const p = PRESET_API.getPreset(eff);
    stCode.textContent = p.code;
    stName.textContent = p.name;
    stBadge.textContent = p.badge || "";
    stPrevBtn.title = t("studioPrev");
    stNextBtn.title = t("studioNext");
    stGalBtn.textContent = t("studioGallery");
    stApplyBtn.textContent = t("galApply");
    stCancelBtn.textContent = t("galCancel");
    stResetBtn.textContent = t("galReset");
    const dirty = !!previewStyleId && previewStyleId !== uiStyle;
    stApplyBtn.disabled = !dirty;
    stCancelBtn.style.display = dirty ? "" : "none";
    stChips.forEach(([id, c]) => {
      c.classList.toggle("on", id === eff);
      c.classList.toggle("committed", id === uiStyle);
      if (id === eff && studioOpen) c.scrollIntoView({ inline: "nearest", block: "nearest" });
    });
  }
  function setStudio(open, keepPreview = false) {
    if (open === studioOpen) return;
    if (!open && !keepPreview && previewStyleId) cancelStylePreview(true);
    if (open) {
      if (showSettings) setDrawer(false, true);
      if (showLibrary) setLibrary(false);
    }
    studioOpen = !!open;
    studioBar.classList.toggle("open", studioOpen);
    styleHeadBtn.classList.toggle("on", studioOpen);
    clip.classList.toggle("studio-open", studioOpen);
    if (studioOpen) syncStudioBar();
  }
  // Kutubxona va vaqt belgili eslatmalar paneli
  const libDrawer = el("div", "yta-lib");
  const libHead = el("div", "yta-sheethead");
  const libTitleEl = el("div", "yta-sheettitle");
  const libClose = el("button", "yta-ib yta-x");
  libClose.append(icon("x", 20));
  libHead.append(libTitleEl, libClose);
  const libBody = el("div", "yta-libbody");
  libDrawer.append(libHead, libBody);
  // overflow:hidden faqat clip da: podsvetka (tashqi yorug'lik) panelning o'zida kesilmaydi
  const clip = el("div", "yta-clip");
  const ambientBg = el("div", "yta-ambient");
  ambientBg.setAttribute("aria-hidden", "true");
  ambientBg.append(el("i", "yta-orb o1"), el("i", "yta-orb o2"), el("i", "yta-orb o3"));
  const noiseBg = el("div", "yta-noise");
  noiseBg.setAttribute("aria-hidden", "true");
  const selPop = el("button", "yta-selpop");
  selPop.append(icon("sparkles", 13), el("span", null, ""));
  clip.append(ambientBg, noiseBg, chromeBar, head, tabRow, miniTl, mainWrap, studioBar, selPop, scrim, sheet, libDrawer, cmdOv);
  // Pointer-tracking specular engine (rAF-throttled, faqat dinamik yorug'lik uslublarida ishlaydi: D01/D08/D09/D10/D15)
  if (window.__YTA_POINTER_TRACKER && typeof window.__YTA_POINTER_TRACKER.attachThemePointerTracker === "function") {
    window.__YTA_POINTER_TRACKER.attachThemePointerTracker(panel);
  }
  const grip = el("div", "yta-grip");
  grip.append(icon("grip", 16));
  const edgeX = el("div", "yta-edge-x");
  const edgeY = el("div", "yta-edge-y");
  const sizeBadge = el("div", "yta-sizebadge");
  panel.append(clip, grip, edgeX, edgeY, sizeBadge);
  document.documentElement.append(btn, panel);

  // Matndan parcha belgilanganda "Tushuntir" tugmasini chiqarish
  let selData = null;
  const hideSelPop = () => { selPop.classList.remove("show"); selData = null; };
  selPop.addEventListener("mousedown", (e) => { e.preventDefault(); e.stopPropagation(); });
  selPop.onclick = (e) => {
    e.stopPropagation();
    if (!selData) return;
    const { text, ts } = selData;
    hideSelPop();
    try { window.getSelection()?.removeAllRanges(); } catch (_) {}
    const q = ts ? `[${ts}] ${t("selPrompt")}: "${text}"` : `${t("selPrompt")}: "${text}"`;
    tab = "qa"; tabIdx = 2; swapAnim = false;
    render();
    runQuestion(q);
  };
  body.addEventListener("mouseup", () => {
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return hideSelPop();
      const range = sel.getRangeAt(0);
      if (!body.contains(range.commonAncestorContainer)) return hideSelPop();
      const txt = sel.toString().replace(/\s+/g, " ").trim();
      if (txt.length < 3 || txt.length > 500) return hideSelPop();
      const lineNode = (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement)?.closest?.(".yta-line");
      const ts = lineNode?.querySelector(".yta-ts")?.textContent?.trim() || "";
      const rr = range.getBoundingClientRect();
      const cr = clip.getBoundingClientRect();
      if (!rr.width && !rr.height) return hideSelPop();
      selData = { text: txt, ts };
      selPop.querySelector("span").textContent = t("selExplain");
      const left = clamp(rr.left - cr.left + rr.width / 2, 54, Math.max(54, cr.width - 54));
      const top = clamp(rr.top - cr.top - 36, 48, Math.max(48, cr.height - 90));
      selPop.style.left = left + "px";
      selPop.style.top = top + "px";
      selPop.classList.add("show");
    }, 10);
  });
  body.addEventListener("scroll", hideSelPop, { passive: true });
  document.addEventListener("mousedown", (e) => { if (!selPop.contains(e.target)) hideSelPop(); });

  // Video ustidagi jonli ikki tilli / Karaoke subtitr (#yta-cap) + Yarimshaffof til kapsulasi (#yta-capbar) + So'z tarjimasi (#yta-wpop)
  capOverlay = el("div");
  capOverlay.id = "yta-cap";
  const capTrEl = el("div", "yta-cap-tr");
  const capOrigEl = el("div", "yta-cap-orig");
  const capNextEl = el("div", "yta-cap-next");
  capOverlay.append(capTrEl, capOrigEl, capNextEl);
  document.documentElement.append(capOverlay);

  capBar = el("div");
  capBar.id = "yta-capbar";
  const cbTag = el("span", "yta-cb-tag");
  cbTag.append(icon("cc", 14));
  const cbLangBtns = [
    { id: "orig", label: "Asl" },
    { id: "uz", label: "UZ" },
    { id: "ru", label: "RU" },
    { id: "en", label: "EN" },
  ].map((it) => {
    const b = el("button", "yta-cb-btn", it.label);
    b.type = "button";
    b.dataset.lang = it.id;
    b.onclick = (e) => {
      e.stopPropagation();
      capLang = it.id;
      if (it.id === "orig") {
        if (capMode === "tr" || capMode === "bi") capMode = "orig";
      } else {
        trLang = it.id;
        if (capMode === "orig" || capMode === "off") capMode = "tr";
      }
      capLastMode = capMode !== "off" ? capMode : capLastMode;
      save({ capLang, capMode, capLastMode });
      ensureOverlayTranslation();
      lastCapSig = "";
      updateCapOverlay();
      syncCapBar();
      settingsUI && settingsUI.sync();
      if (isOpen() && tab === "text") render();
    };
    return b;
  });
  const cbBiBtn = el("button", "yta-cb-btn", "2×");
  cbBiBtn.type = "button";
  cbBiBtn.onclick = (e) => {
    e.stopPropagation();
    if (capMode === "bi") capMode = capLang === "orig" ? "orig" : "tr";
    else {
      if (capLang === "orig") capLang = lang;
      capMode = "bi";
    }
    capLastMode = capMode;
    save({ capMode, capLang, capLastMode });
    ensureOverlayTranslation();
    lastCapSig = "";
    updateCapOverlay();
    syncCapBar();
    settingsUI && settingsUI.sync();
  };
  const cbFsDown = el("button", "yta-cb-btn ic", "A−");
  cbFsDown.type = "button";
  cbFsDown.onclick = (e) => {
    e.stopPropagation();
    capFs = clamp(capFs - 2, 13, 36);
    applyCapLook();
    save({ capFs });
    settingsUI && settingsUI.sync();
  };
  const cbFsUp = el("button", "yta-cb-btn ic", "A+");
  cbFsUp.type = "button";
  cbFsUp.onclick = (e) => {
    e.stopPropagation();
    capFs = clamp(capFs + 2, 13, 36);
    applyCapLook();
    save({ capFs });
    settingsUI && settingsUI.sync();
  };
  const cbProgEl = el("span", "yta-cb-prog");
  const cbGear = el("button", "yta-cb-btn ic");
  cbGear.type = "button";
  cbGear.append(icon("gear", 13));
  cbGear.onclick = (e) => {
    e.stopPropagation();
    openPanel(true).then(() => {
      settingsOpen = "sub";
      setDrawer(true);
      settingsUI && settingsUI.openGroup && settingsUI.openGroup("sub", true);
    });
  };
  const cbClose = el("button", "yta-cb-btn ic", "×");
  cbClose.type = "button";
  cbClose.onclick = (e) => { e.stopPropagation(); toggleSubtitles(false); };
  capBar.append(
    cbTag,
    ...cbLangBtns,
    el("span", "yta-cb-sep"),
    cbBiBtn,
    cbFsDown,
    cbFsUp,
    cbProgEl,
    el("span", "yta-cb-sep"),
    cbGear,
    cbClose
  );
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup", "wheel", "contextmenu"].forEach((ev) =>
    capBar.addEventListener(ev, (e) => e.stopPropagation())
  );
  capBar.addEventListener("mousedown", (e) => { if (e.target.closest && e.target.closest("button")) e.preventDefault(); });
  document.documentElement.append(capBar);

  const wordPop = el("div");
  wordPop.id = "yta-wpop";
  document.documentElement.append(wordPop);
  let wordWasPlaying = false;
  function closeWordPop(resume = true) {
    if (!wordPop.classList.contains("show")) return;
    wordPop.classList.remove("show");
    if (resume && wordWasPlaying) {
      const v = getVideoEl();
      if (v && v.paused) v.play().catch(() => {});
    }
    wordWasPlaying = false;
  }
  function speakShort(text, langHint) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (langHint) u.lang = langHint;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }
  async function lookupCapWord(rawWord, sentence, anchorEl) {
    const word = String(rawWord || "").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").trim();
    if (!word) return;
    const v = getVideoEl();
    if (v && !v.paused) { wordWasPlaying = true; v.pause(); }
    const host = document.fullscreenElement || document.documentElement;
    if (wordPop.parentElement !== host) host.append(wordPop);
    const rect = anchorEl.getBoundingClientRect();
    const px = clamp(rect.left + rect.width / 2, 160, Math.max(170, innerWidth - 160));
    const py = Math.max(18, rect.top - 10);
    wordPop.style.left = px + "px";
    wordPop.style.top = py + "px";

    const renderPop = (bodyText, loading = false) => {
      wordPop.replaceChildren();
      const hd = el("div", "yta-wph");
      const wTitle = el("strong", "yta-wpw", word);
      const spk = el("button", "yta-wpb");
      spk.title = t("wordSpeak");
      spk.append(icon("volume", 14));
      spk.onclick = (e) => { e.stopPropagation(); speakShort(word); };
      const cls = el("button", "yta-wpb", "×");
      cls.onclick = (e) => { e.stopPropagation(); closeWordPop(true); };
      hd.append(wTitle, spk, cls);
      const bd = el("div", "yta-wpbdy" + (loading ? " mut" : ""), bodyText);
      wordPop.append(hd, bd);
      wordPop.classList.add("show");
    };

    const ck = `${lang}:${word.toLowerCase()}:${sentence.slice(0, 80)}`;
    if (wordCache.has(ck)) { renderPop(wordCache.get(ck), false); return; }
    renderPop(t("wordLoading"), true);
    const r = await callBg(
      PROMPTS[lang].wordLookup,
      [{ role: "user", content: `Word: "${word}"\nSentence: "${sentence}"` }],
      { maxOut: 220, eco: true, think: "low", fb: 15000 }
    );
    if (!wordPop.classList.contains("show")) return;
    if (r && r.text) {
      wordCache.set(ck, r.text.trim());
      if (wordCache.size > 120) wordCache.delete(wordCache.keys().next().value);
      renderPop(r.text.trim(), false);
    } else {
      renderPop((r && r.error) || t("wordErr"), false);
    }
  }
  document.addEventListener("mousedown", (e) => {
    if (wordPop.classList.contains("show") && !wordPop.contains(e.target) && !capOverlay.contains(e.target)) {
      closeWordPop(false);
    }
  });
  function renderCapLine(node, text, clickable) {
    if (!clickable) { node.textContent = text; return; }
    node.replaceChildren();
    String(text || "").split(/(\s+)/).forEach((tok) => {
      if (!tok) return;
      if (/^\s+$/.test(tok) || !/[\p{L}\p{N}]/u.test(tok)) {
        node.append(document.createTextNode(tok));
      } else {
        const sp = el("span", "yta-cword", tok);
        sp.onclick = (e) => { e.stopPropagation(); lookupCapWord(tok, text, sp); };
        node.append(sp);
      }
    });
  }
  function effectiveCapLang() {
    if (capMode === "orig" || capLang === "orig") return "orig";
    if (capLang === "uz" || capLang === "ru" || capLang === "en") return capLang;
    return trLang !== "orig" ? trLang : lang;
  }
  function applyCapLook() {
    if (!capOverlay) return;
    capOverlay.dataset.cstyle = capStyle || "glass";
    capOverlay.dataset.lines = String(capMaxLines || 0);
    capOverlay.style.setProperty("--cap-fs", capFs + "px");
    capOverlay.style.setProperty("--cap-fw", capBold ? "700" : "500");
    capOverlay.style.setProperty("--cap-fg", capColor || (capStyle === "light" ? "#0f172a" : "#ffffff"));
    capOverlay.style.setProperty("--cap-bgop", String(clamp(capBgOp, 0, 95) / 100));
    capOverlay.style.setProperty("--cap-bottom", clamp(capBottom, 4, 45) + "%");
    capOverlay.style.setProperty("--cap-maxw", clamp(capMaxW, 45, 94) + "%");
    const cf = capFont && FONTS[capFont];
    if (cf) {
      capOverlay.style.setProperty("--cap-ff", cf.stack);
      if (cf.web) ensureWebFont(capFont);
    } else {
      capOverlay.style.removeProperty("--cap-ff");
    }
    syncCapBar();
  }
  function syncCapBar() {
    if (!capBar) return;
    const active = capMode !== "off" && capPillOn && !!getVideoId() && !!getVideoEl();
    capBar.classList.toggle("show", active);
    if (!active) return;
    placeCap();
    const curL = effectiveCapLang();
    cbLangBtns.forEach((b) => {
      if (b.dataset.lang === "orig") b.textContent = t("capOrig");
      b.classList.toggle("on", b.dataset.lang === curL);
    });
    cbBiBtn.title = t("capBi");
    cbBiBtn.classList.toggle("on", capMode === "bi");
    cbGear.title = t("gSub");
    cbClose.title = t("capOff");
    const busy = !!(trPending && trPending === curL && trProg.n > 0);
    capBar.classList.toggle("busy", busy);
    cbProgEl.textContent = busy ? `${Math.round((trProg.i / trProg.n) * 100)}%` : "";
  }
  function toggleSubtitles(forceOn) {
    const turnOn = typeof forceOn === "boolean" ? forceOn : capMode === "off";
    if (turnOn) {
      capMode = capLastMode && capLastMode !== "off" ? capLastMode : "tr";
      save({ capMode, capLastMode });
      const startShow = () => {
        ensureOverlayTranslation();
        lastCapSig = "";
        applyCapLook();
        updateCapOverlay();
        syncCapBar();
      };
      if (!transcript && getVideoId()) loadTranscript().then(startShow);
      else startShow();
      showToast(`${t("subOnToast")} (${effectiveCapLang().toUpperCase()})`, "fwd");
    } else {
      if (capMode !== "off") capLastMode = capMode;
      capMode = "off";
      save({ capMode, capLastMode });
      updateCapOverlay();
      syncCapBar();
      showToast(t("subOffToast"), "back");
    }
    settingsUI && settingsUI.sync();
    if (isOpen() && tab === "text") render();
  }
  // Uzun blok matnini videoning joriy soniyasiga mos qisqa 1-2 qatorli subtitr bo'lagiga ajratadi
  function sliceSubtitleForTime(fullText, tStart, tEnd, curTime, maxLines) {
    const clean = String(fullText || "").replace(/\s+/g, " ").trim();
    if (!clean || !maxLines || maxLines <= 0) return clean;
    const maxChars = maxLines * 56;
    if (clean.length <= maxChars) return clean;
    const words = clean.split(" ");
    const segCount = Math.max(2, Math.ceil(clean.length / maxChars));
    const dur = Math.max(1.5, (tEnd > tStart ? tEnd - tStart : 8));
    const frac = clamp((curTime - tStart) / dur, 0, 0.999);
    const segIdx = Math.min(segCount - 1, Math.floor(frac * segCount));
    const perSeg = Math.ceil(words.length / segCount);
    return words.slice(segIdx * perSeg, (segIdx + 1) * perSeg).join(" ");
  }
  function placeCap() {
    if (!capOverlay) return;
    const player = getActivePlayerHost();
    const host = player || document.fullscreenElement || document.documentElement;
    const where = player ? "player" : "page";
    capOverlay.dataset.where = where;
    if (capOverlay.parentElement !== host) host.append(capOverlay);
    if (capBar) {
      capBar.dataset.where = where;
      if (capBar.parentElement !== host) host.append(capBar);
    }
  }
  function ensureOverlayTranslation() {
    if (capMode === "off" || capMode === "orig" || !transcript || (isAiSub && subSource === "gemini")) return;
    const target = effectiveCapLang();
    if (target === "orig") return;
    const go = async () => {
      if (!trStore[target]) await loadTrCache(target);
      const st = trStore[target];
      if ((!st || !st.done) && !trPending && keyState.ok) runTranslate(target);
    };
    go();
  }
  let lastCapSig = "";
  function updateCapOverlay() {
    if (!capOverlay) return;
    const v = getVideoEl();
    if (capMode === "off" || !getVideoId() || !v) {
      capOverlay.classList.remove("show");
      if (capBar) capBar.classList.remove("show");
      lastCapSig = "";
      return;
    }
    syncCapBar();
    if (!transcript || !transcript.length) {
      capOverlay.classList.remove("show");
      lastCapSig = "";
      return;
    }
    placeCap();
    const cur = v.currentTime;
    const blocks = getBlocks();
    let bi = -1;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].t <= cur + 0.25) bi = i;
      else break;
    }
    let oi = -1;
    for (let i = 0; i < transcript.length; i++) {
      if (transcript[i].t <= cur + 0.25) oi = i;
      else break;
    }
    const target = effectiveCapLang();
    const rawTr = target !== "orig" && bi >= 0 && trStore[target]?.lines?.[bi] ? trStore[target].lines[bi] : "";
    const blkStart = bi >= 0 ? blocks[bi].t : cur;
    const blkEnd = bi >= 0 && blocks[bi + 1] ? blocks[bi + 1].t : blkStart + 8;
    const trLine = rawTr ? sliceSubtitleForTime(rawTr, blkStart, blkEnd, cur, capMaxLines) : "";
    const rawOrig = oi >= 0 ? transcript[oi].text : bi >= 0 ? blocks[bi].text : "";
    const origLine = sliceSubtitleForTime(rawOrig, oi >= 0 ? transcript[oi].t : blkStart, oi >= 0 && transcript[oi + 1] ? transcript[oi + 1].t : blkEnd, cur, capMaxLines);
    const isKar = capMode === "karaoke";
    const isOrigOnly = capMode === "orig" || target === "orig";
    const mainText = isOrigOnly ? origLine : isKar ? (origLine || trLine) : (trLine || origLine);
    if (!mainText) { capOverlay.classList.remove("show"); lastCapSig = ""; return; }
    const showOrig = !isOrigOnly && (capMode === "bi" || isKar) && !!trLine && !!origLine && origLine !== trLine;
    const secondText = isKar ? trLine : origLine;
    const nextLine = isKar && oi >= 0 && transcript[oi + 1] ? transcript[oi + 1].text : "";
    const sig = `${capMode}|${target}|${capMaxLines}|${capLookup ? 1 : 0}|${mainText}|${showOrig ? secondText : ""}|${nextLine}`;
    capOverlay.classList.toggle("lookup", capLookup);
    capOverlay.classList.toggle("karaoke", isKar);
    if (sig !== lastCapSig) {
      lastCapSig = sig;
      renderCapLine(capTrEl, mainText, capLookup && (isKar || !showOrig));
      if (showOrig) renderCapLine(capOrigEl, secondText, capLookup && !isKar);
      else capOrigEl.textContent = "";
      capOrigEl.style.display = showOrig ? "" : "none";
      capNextEl.textContent = nextLine ? "♪ " + nextLine : "";
      capNextEl.classList.toggle("has", !!nextLine);
    }
    capOverlay.classList.add("show");
  }

  // ---------- SponsorBlock: timeline belgilari va avto-o'tkazish ----------
  const SB_COLORS = {
    sponsor: "#22c55e", selfpromo: "#eab308", intro: "#06b6d4", outro: "#3b82f6", interaction: "#d946ef",
  };
  const sbCatName = (c) => ({
    sponsor: t("sbSponsor"), selfpromo: t("sbSelfpromo"), intro: t("sbIntro"), outro: t("sbOutro"), interaction: t("sbInteraction"),
  }[c] || c);
  const sbSkipPill = el("button", "yta-sbskip");
  sbSkipPill.type = "button";
  document.documentElement.append(sbSkipPill);
  let sbActiveManual = null;
  sbSkipPill.onclick = () => {
    const v = getVideoEl();
    if (v && sbActiveManual) {
      sbSkippedSet.add(sbActiveManual.uuid);
      v.currentTime = sbActiveManual.end;
      sbSkipPill.classList.remove("show");
      sbActiveManual = null;
    }
  };
  function clearSbMarkers() {
    document.querySelectorAll(".yta-sb-mark").forEach((n) => n.remove());
    sbSkipPill.classList.remove("show");
    sbActiveManual = null;
  }
  function paintSbMarkers() {
    document.querySelectorAll(".yta-sb-mark").forEach((n) => n.remove());
    if (!sbOn || !sbSegments.length) return;
    const bar = document.querySelector(".ytp-progress-list");
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    if (!bar || !dur) return;
    sbSegments.forEach((seg) => {
      const left = clamp((seg.start / dur) * 100, 0, 100);
      const width = clamp(((seg.end - seg.start) / dur) * 100, 0.3, 100 - left);
      const m = el("div", "yta-sb-mark");
      m.style.left = left.toFixed(3) + "%";
      m.style.width = width.toFixed(3) + "%";
      m.style.background = SB_COLORS[seg.category] || "#22c55e";
      m.title = `${sbCatName(seg.category)} (${fmt(seg.start)}–${fmt(seg.end)})`;
      bar.append(m);
    });
  }
  async function loadSponsorBlock(vid) {
    clearSbMarkers();
    sbSegments = [];
    sbSkippedSet = new Set();
    if (!sbOn || !vid) return;
    sbLastVid = vid;
    try {
      const r = await chrome.runtime.sendMessage({ type: "sponsorblock", vid, categories: sbCats });
      if (vid !== getVideoId() || !sbOn) return;
      sbSegments = (r && Array.isArray(r.segments)) ? r.segments : [];
      paintSbMarkers();
      setTimeout(paintSbMarkers, 1500);
    } catch (_) {}
  }
  function showSbUndoToast(seg, fromSec) {
    if (!toast) return;
    const dur = Math.max(1, Math.round(seg.end - fromSec));
    toast.replaceChildren(
      el("span", null, t("sbSkipped").replace("{cat}", sbCatName(seg.category)).replace("{s}", String(dur))),
      (() => {
        const ub = el("button", "yta-tundo", t("sbUndo"));
        ub.onclick = (e) => {
          e.stopPropagation();
          const v = getVideoEl();
          if (v) v.currentTime = Math.max(0, fromSec);
          toast.classList.remove("show");
        };
        return ub;
      })()
    );
    toast.dataset.dir = "fwd";
    toast.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove("show"), 4200);
  }
  function checkSponsorBlock(v) {
    if (!sbOn || !sbSegments.length || !v) {
      if (sbSkipPill.classList.contains("show")) sbSkipPill.classList.remove("show");
      return;
    }
    const cur = v.currentTime;
    const seg = sbSegments.find((s) => cur >= s.start && cur < s.end - 0.4);
    if (!seg) {
      if (sbSkipPill.classList.contains("show")) { sbSkipPill.classList.remove("show"); sbActiveManual = null; }
      return;
    }
    if (sbSkippedSet.has(seg.uuid)) return;
    if (sbAuto) {
      sbSkippedSet.add(seg.uuid);
      v.currentTime = seg.end;
      showSbUndoToast(seg, cur);
    } else {
      const player = document.querySelector("#movie_player") || document.querySelector("#shorts-player") || document.documentElement;
      if (sbSkipPill.parentElement !== player) player.append(sbSkipPill);
      sbActiveManual = seg;
      sbSkipPill.textContent = t("sbSkipBtn").replace("{cat}", sbCatName(seg.category));
      sbSkipPill.classList.add("show");
    }
  }
  // Matn tabida video bilan joriy qatorni sinxron yoritish
  let lastCurRow = null;
  function syncTranscriptLine() {
    if (!isOpen() || tab !== "text" || trQuery.trim()) return;
    const v = getVideoEl();
    if (!v) return;
    const cur = v.currentTime;
    const rows = body.querySelectorAll(".yta-line[data-t]");
    if (!rows.length) return;
    let active = null;
    for (let i = 0; i < rows.length; i++) {
      if (Number(rows[i].dataset.t) <= cur + 0.35) active = rows[i];
      else break;
    }
    if (active === lastCurRow) return;
    if (lastCurRow) lastCurRow.classList.remove("cur");
    lastCurRow = active;
    if (active) {
      active.classList.add("cur");
      if (trAutoFollow) active.scrollIntoView({ block: "nearest", behavior: anim ? "smooth" : "auto" });
    }
  }
  // Sarlavha ostidagi soya va aqlli auto-scroll kuzatuvi
  body.addEventListener("scroll", () => {
    clip.classList.toggle("scrolled", body.scrollTop > 4);
    userScrolledUp = body.scrollHeight - body.scrollTop - body.clientHeight > 64;
  }, { passive: true });
  sheetBody.addEventListener("scroll", () => sheet.classList.toggle("scrolled", sheetBody.scrollTop > 4), { passive: true });

  // iOS segmentli boshqaruvlardagi sirpanuvchi "thumb"
  function thumbify(box) {
    const th = el("i", "yta-thumb");
    box.classList.add("has-thumb");
    box.prepend(th);
    let tx = 0, tw = 0;
    const place = (instant) => {
      const on = box.querySelector("button.on");
      if (!on || !box.offsetWidth) { th.style.opacity = "0"; return; }
      th.style.opacity = "";
      tx = on.offsetLeft; tw = on.offsetWidth;
      if (instant) th.classList.add("nt");
      th.style.transform = `translateX(${tx}px)`;
      th.style.width = tw + "px";
      if (instant) { void th.offsetWidth; th.classList.remove("nt"); }
    };
    // Uslub/shrift almashib tugma o'lchami o'zgarsa, thumb darhol to'g'ri joyga o'tadi (siljish animatsiyasini buzmaydi: faqat >2px farqda)
    const ro = new ResizeObserver(() => {
      const on = box.querySelector("button.on");
      if (on && box.offsetWidth && (Math.abs(on.offsetLeft - tx) > 2 || Math.abs(on.offsetWidth - tw) > 2)) place(true);
    });
    ro.observe(box);
    box.querySelectorAll("button").forEach((b) => ro.observe(b));
    return place;
  }
  const placeTabThumb = thumbify(tabsBox);
  let tabThumbInstant = true;

  // ---------- Mavzu, joylashuv, shaffoflik ----------
  const effTheme = () =>
    theme === "auto" ? (document.documentElement.hasAttribute("dark") ? "dark" : "light") : theme;
  let loadedFont = "";
  function ensureWebFont(key) {
    const f = FONTS[key];
    if (!f || !f.web || loadedFont === key) return;
    loadedFont = key;
    fontFail = false;
    document.querySelectorAll("link[data-yta-font]").forEach((n) => n.remove());
    const hrefs = [];
    if (f.gf) hrefs.push(`https://fonts.googleapis.com/css2?family=${f.gf}${key === "inter" ? "" : "&family=Inter:wght@400..700"}&display=swap`);
    else hrefs.push("https://fonts.googleapis.com/css2?family=Inter:wght@400..700&display=swap");
    if (f.fs) hrefs.push(`https://api.fontshare.com/v2/css?f[]=${f.fs}&display=swap`);
    hrefs.forEach((h, idx) => {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = h;
      l.dataset.ytaFont = "1";
      const check = () =>
        document.fonts
          .load(`500 14px "${f.web}"`)
          .then((faces) => { if (idx === hrefs.length - 1 || f.fs) { fontFail = !faces.length; settingsUI && settingsUI.sync(); } })
          .catch(() => { fontFail = true; settingsUI && settingsUI.sync(); });
      l.onload = check;
      l.onerror = () => { if (f.fs ? idx === 1 || hrefs.length === 1 : idx === hrefs.length - 1) { fontFail = true; settingsUI && settingsUI.sync(); } };
      document.head.append(l);
    });
  }
  const effectiveStyleId = () => PRESET_API.resolvePresetId(previewStyleId || uiStyle);
  const sysReducedMotion = () => {
    try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; }
  };
  function syncPreviewBar() {
    if (!sheetPrevBar) return;
    const isPrev = !!previewStyleId && previewStyleId !== uiStyle;
    sheetPrevBar.classList.toggle("show", isPrev);
    if (isPrev) {
      const p = PRESET_API.getPreset(previewStyleId);
      sheetPrevTxt.textContent = `${t("galPreview")} ${p.code} · ${p.name}`;
      sheetPrevLive.textContent = t("studioLive");
      sheetPrevApply.textContent = t("galApply");
      sheetPrevCancel.textContent = t("galCancel");
      sheetPrevReset.textContent = t("galReset");
    }
    if (typeof syncStudioBar === "function") syncStudioBar();
  }
  function previewStyle(id) {
    const resolved = PRESET_API.resolvePresetId(id, uiStyle);
    previewStyleId = resolved === uiStyle ? "" : resolved;
    pulseTheme();
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
  }
  async function commitStyle() {
    const nextId = PRESET_API.resolvePresetId(previewStyleId || uiStyle);
    const prevCommitted = uiStyle;
    uiStyle = nextId;
    previewStyleId = "";
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
    const appearance = { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode };
    try {
      await chrome.storage.local.set({ uiStyle, appearance });
      showToast(`${t("galSaved")}: ${STYLE_LABEL[uiStyle] || uiStyle}`, "fwd");
    } catch (_) {
      uiStyle = prevCommitted;
      applyTheme();
      syncPreviewBar();
      settingsUI && settingsUI.sync(true);
      showToast(t("galSaveErr"), "back");
    }
  }
  function cancelStylePreview(silent = false) {
    if (!previewStyleId) return;
    previewStyleId = "";
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
    if (!silent) showToast(t("galReverted"), "back");
  }
  async function resetAppearance() {
    previewStyleId = "";
    uiStyle = PRESET_API.DEFAULT_PRESET_ID;
    effectsMode = "auto";
    motionMode = "system";
    accent = "preset";
    theme = "auto";
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
    const appearance = { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode };
    try {
      await chrome.storage.local.set({ uiStyle, appearance, effectsMode, motionMode, accent, theme });
      showToast(t("galResetOk"), "fwd");
    } catch (_) {
      showToast(t("galSaveErr"), "back");
    }
  }
  function applyTheme() {
    const stId = effectiveStyleId();
    const preset = PRESET_API.getPreset(stId);
    const th = effTheme();
    const effMot = motionMode === "reduced" || sysReducedMotion() ? "reduced" : "normal";
    const usePresetAccent = !accent || accent === "preset";
    const hex = usePresetAccent ? (preset.colors?.accent || "#005FB8") : accentHex(accent);
    const onAcc = usePresetAccent ? (preset.colors?.onAccent || contrastFg(hex)) : contrastFg(hex);
    const ico = iconHex(iconColor);
    [btn, panel, hud, toast, capOverlay, capBar].filter(Boolean).forEach((n) => {
      n.dataset.theme = th;
      if (n !== hud) n.dataset.mode = th;
      n.dataset.style = stId;
      n.dataset.themeCode = (preset.code || "D09").toLowerCase();
      n.dataset.effects = effectsMode;
      n.dataset.motion = effMot;
      n.dataset.anim = effMot === "reduced" ? "off" : (anim ? animLevel : "off");
      if (usePresetAccent) {
        n.style.removeProperty("--accent");
        n.style.removeProperty("--accent-fg");
        n.style.removeProperty("--on-accent");
      } else {
        n.style.setProperty("--accent", hex);
        n.style.setProperty("--accent-fg", onAcc);
        n.style.setProperty("--on-accent", onAcc);
      }
      n.style.setProperty("--yta-ico", ico);
      n.style.setProperty("--yta-ico-fg", contrastFg(ico));
    });
    panel.dataset.fs = fontSize;
    const f = FONTS[fontFamily] || FONTS.sans;
    if (fontFamily && fontFamily !== "sans") {
      panel.style.setProperty("--ff", f.stack);
      if (hud) hud.style.setProperty("--ff", f.stack);
      if (toast) toast.style.setProperty("--ff", f.stack);
      if (capOverlay) capOverlay.style.setProperty("--ff", f.stack);
    } else {
      panel.style.removeProperty("--ff");
      if (hud) hud.style.removeProperty("--ff");
      if (toast) toast.style.removeProperty("--ff");
      if (capOverlay) capOverlay.style.removeProperty("--ff");
    }
    if (f.web) ensureWebFont(fontFamily);
    applyGlow();
    if (hud) applyHudLook();
    if (typeof updateChromeBar === "function") updateChromeBar();
    requestAnimationFrame(() => placeTabThumb(true)); // uslub o'zgarsa tab oraliqlari ham o'zgaradi
  }
  // Mavzu/uslub almashganda ranglar silliq o'tadi
  let themePulseT = 0;
  function pulseTheme() {
    if (!anim || motionMode === "reduced" || sysReducedMotion()) return;
    panel.classList.add("yta-tswap");
    clearTimeout(themePulseT);
    themePulseT = setTimeout(() => panel.classList.remove("yta-tswap"), 520);
  }
  function syncSplitLayout() {
    const w = panelW || PANEL_DEF.w;
    // Chap tomondagi matn ro'yxati FAQAT "Tahlil" bo'limida va keng oynada chiqadi (Xulosa/Savol/Matn to'liq enini egallaydi)
    const wantSplit = tab === "analyze" && w >= 680 && !!(transcript && transcript.length);
    panel.classList.toggle("wide-split", wantSplit);
    if (!wantSplit) {
      splitCol.replaceChildren();
      return;
    }
    if (panel.classList.contains("open") && typeof renderSplitTranscript === "function") {
      renderSplitTranscript();
    }
  }
  function applyPanelSize() {
    const w = panelW || PANEL_DEF.w;
    panel.style.setProperty("--yta-pw", w + "px");
    panel.style.setProperty("--yta-ph", (panelH || PANEL_DEF.h) + "px");
    syncSplitLayout();
  }
  // Yuklama darajasi 0..1: kutish uzaygan sari, limit kutilsa, chuqur tahlil bo'lsa va bir nechta ish parallel bo'lsa oshadi
  function loadLevel() {
    if (!isBusy()) return 0;
    const starts = [pending.qa, pending.summary, pending.analyze, trPending ? trStart : 0].filter(Boolean);
    const e = Math.max(0, (Date.now() - Math.min(...starts)) / 1000);
    let L = 0.22 + (e / 70) * 0.6;
    if (qaStage === "analysis") L = Math.max(L, 0.45);
    if (statusNote) L += 0.18;
    if (starts.length > 1) L += 0.08;
    return clamp(L, 0, 1);
  }
  function applyGlow() {
    const base = glowHex(glowColor);
    const dyn = glowOn && glowMode === "dynamic";
    const L = dyn ? loadLevel() : 0;
    const col = L > 0 ? mixHex(base, GLOW_HOT, Math.min(0.92, L * 0.95)) : base;
    panel.dataset.glow = glowOn ? "on" : "off";
    panel.dataset.glowMode = glowMode;
    panel.dataset.gstyle = glowStyle;
    panel.dataset.busy = dyn && L > 0 ? "1" : "0";
    panel.style.setProperty("--glow-now", col);
    panel.style.setProperty("--glow-alt", hueShift(col, 55));
    panel.style.setProperty("--glow-lvl", String(glowLevel / 100));
    // Nafas olish: tinchda sekin, yuklamada tezroq (lekin 2.4 s dan tez emas); statikda doim bir xil temp
    const per = glowMode === "static" ? 6 : 7 - 4.6 * L;
    const amp = glowMode === "static" ? 0.07 : L > 0 ? 0.1 + 0.2 * L : glowStyle === "breath" ? 0.18 : 0.1;
    panel.style.setProperty("--gper", per.toFixed(2) + "s");
    panel.style.setProperty("--gamp", amp.toFixed(2));
  }
  function applyIconSize() {
    btn.style.setProperty("--yta-w", iconSize + "px");
  }
  function applyOpacity() {
    btn.style.setProperty("--yta-op", String(iconOpacity / 100));
  }
  function placeButton() {
    const player = getActivePlayerHost();
    btn.dataset.pos = placement;
    let host = document.fullscreenElement || document.documentElement;
    let where = "page";
    if (placement !== "classic" && player) { host = player; where = "player"; }
    btn.dataset.where = where;
    if (btn.parentElement !== host) host.append(btn);
  }
  function applyPlacement() {
    panel.dataset.pos = placement;
    placeButton();
  }
  new MutationObserver(applyTheme).observe(document.documentElement, {
    attributes: true, attributeFilter: ["dark"],
  });
  document.addEventListener("fullscreenchange", () => {
    const host = document.fullscreenElement || document.documentElement;
    if (panel.parentElement !== host) host.append(panel);
    placeButton();
    placeHud();
    placeCap();
    setTimeout(updateHud, 250);
  });

  // ---------- Interfeys: ko'rsatish ----------
  function errBox(err) {
    if (err === "NO_KEY") {
      const d = el("div", "yta-err link", t("noKey"));
      d.onclick = () => chrome.runtime.sendMessage({ type: "open-options" });
      return d;
    }
    return el("div", "yta-err", err);
  }
  function hostOf(u) {
    try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
  }

  function chatNodes() {
    const wrap = el("div", "yta-chat");
    if (!chat.length && !pending.qa) {
      // Zamonaviy Video / Qo'shiq Hero kartochkasi
      const pc = pageContext();
      const vTitle = (videoMeta && videoMeta.title) || pc.title || t("qaEmpty");
      const hero = el("div", "yta-hero");
      const htop = el("div", "yta-herotop");
      const badge = el("span", "yta-herobadge");
      if (isMusicVid) {
        const eq = el("span", "yta-eq");
        eq.append(el("i"), el("i"), el("i"));
        badge.append(eq, el("span", null, t("heroSong")));
      } else {
        badge.append(icon("sparkles", 12), el("span", null, t("heroVideo")));
      }
      const srcPill = el("span", "yta-herosrc",
        subSource === "lrclib" ? "LRCLIB" : isAiSub ? "GEMINI AUDIO" : transcript && transcript.length ? t("heroSubOk") : t("heroSubNone")
      );
      htop.append(badge, srcPill);
      hero.append(htop, el("div", "yta-herotitle", vTitle));
      const hacts = el("div", "yta-heroacts");
      const mkHBtn = (cls, icoName, lbl, fn) => {
        const b = el("button", cls);
        b.append(icon(icoName, 13), el("span", null, lbl));
        b.onclick = fn;
        return b;
      };
      if (isMusicVid) {
        hacts.append(
          mkHBtn("yta-herobtn pri", "music", t("heroQuickLyrics"), () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); }),
          mkHBtn("yta-herobtn", "sparkles", t("anMusic"), () => { tab = "analyze"; tabIdx = 1; anMode = "music"; render(); runAnalyze(); })
        );
      } else {
        hacts.append(
          mkHBtn("yta-herobtn pri", "sparkles", t("heroQuickSum"), () => { tab = "summary"; tabIdx = 0; render(); runSummary(); }),
          mkHBtn("yta-herobtn", "search", t("tabAnalyze"), () => { tab = "analyze"; tabIdx = 1; render(); runAnalyze(); })
        );
        if (!transcript && transcriptError) {
          hacts.append(mkHBtn("yta-herobtn", "wand", t("genAiSub"), () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); }));
        }
      }
      hero.append(hacts);
      wrap.append(hero);

      // 2-ustunli (yoki Bento/Monochrome/Linear uslubiga mos) zamonaviy Prompt kartochkalari
      const chips = el("div", "yta-chips");
      ["q1", "q2", "q3", "q4"].forEach((k, n) => {
        const c = el("button", "yta-chipq");
        c.style.setProperty("--i", String(n));
        const chH = el("span", "yta-chhead");
        chH.append(el("span", "yta-chidx", String(n + 1).padStart(2, "0")), el("span", "yta-charr", "→"));
        c.append(chH, el("span", "yta-chtxt", t(k)));
        c.onclick = () => runQuestion(t(k));
        chips.append(c);
      });
      wrap.append(chips);

      // Gorizontal shaxsiy shablonlar + izohlar tasmasi
      const cpRow = el("div", "yta-cprow");
      const cCom = el("button", "yta-cppill");
      cCom.append(icon("comment", 12), el("span", null, t("qComments")));
      cCom.onclick = () => runQuestion(t("qComments"));
      cpRow.append(cCom);
      customPrompts.slice(0, 6).forEach((p) => {
        const b = el("button", "yta-cppill");
        b.append(icon("sparkles", 11), el("span", null, p.label));
        b.title = p.prompt;
        b.onclick = () => runQuestion(p.prompt);
        cpRow.append(b);
      });
      wrap.append(cpRow);
    }
    let lastBotIdx = -1;
    chat.forEach((m, i) => { if (m.role === "assistant") lastBotIdx = i; });
    chat.forEach((m, i) => {
      const enter = anim && i >= renderedLen && !m.noEnter ? " yta-enter" : "";
      if (m.role === "user") {
        const flip = !!sendFrom && i === chat.length - 1; // yuborilgan savol kiritish maydonidan uchib keladi
        const ub = el("div", "yta-bubble user" + (flip ? "" : enter));
        if (flip) ub.dataset.flip = "1";
        ub.append(el("div", "yta-utxt", m.content));
        if (!pending.qa) {
          const eb = el("button", "yta-uedit");
          eb.title = t("editMsg");
          eb.append(icon("pencil", 12));
          eb.onclick = (e) => {
            e.stopPropagation();
            if (ub.querySelector(".yta-edbox")) return;
            const ed = el("div", "yta-edbox");
            const inp = el("textarea", "yta-edin");
            inp.value = m.content;
            inp.rows = Math.min(5, Math.max(2, m.content.split("\n").length));
            const row = el("div", "yta-edrow");
            const okB = el("button", "yta-edok", t("saveSend"));
            const cancelB = el("button", "yta-edno", t("obCancel"));
            const commit = () => {
              const nq = inp.value.trim();
              if (!nq) return;
              chat = chat.slice(0, i);
              renderedLen = chat.length;
              saveChat(getVideoId());
              runQuestion(nq);
            };
            okB.onclick = commit;
            cancelB.onclick = () => render();
            inp.onkeydown = (ev) => {
              ev.stopPropagation();
              if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); commit(); }
              else if (ev.key === "Escape") render();
            };
            row.append(cancelB, okB);
            ed.append(inp, row);
            ub.replaceChildren(ed);
            inp.focus();
          };
          ub.append(eb);
        }
        wrap.append(ub);
      } else if (m.role === "assistant") {
        const b = el("div", "yta-bubble bot" + enter);
        renderRich(b, m.content);
        if (m.sources && m.sources.length) {
          const src = el("div", "yta-src");
          src.append(el("span", null, t("sources") + ": "));
          m.sources.forEach((s) => {
            const a = el("a", null, s.title || hostOf(s.uri));
            a.href = s.uri;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            src.append(a);
          });
          b.append(src);
        }
        const act = el("div", "yta-actrow");
        if (m.model || m.vision || m.nativeVideo || m.tok) {
          const vTag = (m.nativeVideo ? "🎥 " : "") + (m.vision ? (m.visionCount > 1 ? `👁×${m.visionCount} ` : "👁 ") : "");
          const tTag = m.tok ? ` · ${fmtTok(m.tok)} ${t("tokShort")}` : "";
          act.append(el("span", "yta-modeltag", vTag + (m.model || "") + tTag));
        }
        const ttsKey = `qa:${i}`;
        const ttsB = el("button", "yta-copy yta-tts" + (ttsActiveKey === ttsKey ? " on" : ""));
        ttsB.dataset.k = ttsKey;
        ttsB.title = ttsActiveKey === ttsKey ? t("ttsStop") : t("ttsPlay");
        ttsB.append(icon("volume", 13));
        ttsB.onclick = (e) => { e.stopPropagation(); toggleTts(ttsKey, m.content); };
        const bmB = el("button", "yta-copy");
        bmB.title = t("bmAdd");
        bmB.append(icon("bookmark", 13));
        bmB.onclick = (e) => { e.stopPropagation(); addBookmark("", m.content); };
        act.append(ttsB, bmB);
        if (i === lastBotIdx && !pending.qa) {
          const rg = el("button", "yta-copy");
          rg.title = t("regenMsg");
          rg.append(icon("repeat", 13));
          rg.onclick = (e) => {
            e.stopPropagation();
            const prevUser = chat.slice(0, i).reverse().find((x) => x.role === "user");
            if (!prevUser) return;
            const prevIdx = chat.lastIndexOf(prevUser);
            chat = chat.slice(0, prevIdx);
            renderedLen = chat.length;
            saveChat(getVideoId());
            runQuestion(prevUser.content);
          };
          act.append(rg);
        }
        act.append(copyBtn(() => m.content));
        b.append(act);
        if (i === lastBotIdx && !pending.qa) {
          const refRow = el("div", "yta-refrow");
          const mkRef = (lbl, fn) => {
            const rb = el("button", "yta-refchip", lbl);
            rb.type = "button";
            rb.onclick = (e) => { e.stopPropagation(); fn(); };
            return rb;
          };
          refRow.append(
            mkRef(t("refDeep"), () => runQuestion(t("refDeepP"))),
            mkRef(t("refShort"), () => runQuestion(t("refShortP"))),
            mkRef(t("refTable"), () => runQuestion(t("refTableP"))),
            mkRef(t("refOther"), () => {
              const prevUser = chat.slice(0, i).reverse().find((x) => x.role === "user");
              if (!prevUser) return;
              const prevIdx = chat.lastIndexOf(prevUser);
              chat = chat.slice(0, prevIdx);
              renderedLen = chat.length;
              saveChat(getVideoId());
              runQuestion(prevUser.content, { excludeModels: m.model ? [m.model] : [] });
            })
          );
          b.append(refRow);
        }
        wrap.append(b);
        if (i === lastBotIdx && !pending.qa && m.followups && m.followups.length) {
          const fw = el("div", "yta-followups");
          m.followups.forEach((fq) => {
            const fb = el("button", "yta-fchip", fq);
            fb.onclick = () => runQuestion(fq);
            fw.append(fb);
          });
          wrap.append(fw);
        }
      } else {
        const eb = errBox(m.content);
        if (m.retry && m.content !== "NO_KEY") {
          const rb = el("button", "yta-retry", t("trRetry"));
          rb.onclick = () => {
            chat = chat.filter((x) => x !== m && x !== m.retryOf);
            renderedLen = chat.length;
            runQuestion(m.retry);
          };
          eb.append(rb);
          if (m.isQuota) {
            const cdBtn = el("button", "yta-retry", t("resetCdBtn"));
            cdBtn.onclick = async () => {
              await chrome.runtime.sendMessage({ v: 2, op: "ai.resetCooldowns" }).catch(() => {});
              chat = chat.filter((x) => x !== m && x !== m.retryOf);
              renderedLen = chat.length;
              runQuestion(m.retry);
            };
            const optBtn = el("button", "yta-retry", t("sKey"));
            optBtn.onclick = () => chrome.runtime.sendMessage({ type: "open-options" });
            eb.append(cdBtn, optBtn);
          }
        }
        if (anim && i >= renderedLen) eb.classList.add("yta-enter");
        wrap.append(eb);
      }
    });
    if (pending.qa) {
      const b = el("div", "yta-bubble bot stream" + (anim && !waitShown ? " yta-enter" : ""));
      waitShown = true;
      if (fixing) b.dataset.fix = t("waitFix");
      if (streamText) {
        paintLive(b, streamText);
      } else if (qaStage === "analysis") {
        const extra = analysisProg && analysisProg.n > 1 ? ` (${analysisProg.i}/${analysisProg.n})` : "";
        b.append(waitEl("waitAnalysis", pending.qa, extra));
      } else b.append(waitEl("waitAnswer", pending.qa));
      wrap.append(b);
    }
    renderedLen = chat.length;
    return wrap;
  }

  // ---------- Boshqaruv elementlari: bir marta quriladi, holat joyida yangilanadi (sync) ----------
  function segCtl(items, getCur, onPick) {
    const box = el("div", "yta-seg");
    const btns = items.map(({ value, label, ico, title: tt, style: st }) => {
      const b = el("button");
      if (ico) b.append(icon(ico, 17));
      else b.textContent = label;
      if (tt) b.title = tt;
      if (st) b.setAttribute("style", st);
      b.onclick = () => onPick(value);
      box.append(b);
      return [value, b];
    });
    const place = thumbify(box);
    const sync = (instant) => {
      const cur = getCur();
      btns.forEach(([v, b]) => b.classList.toggle("on", v === cur));
      place(instant);
    };
    return { node: box, sync };
  }
  // 8 ta tayyor rang + 9-chi: o'zingiz tanlaydigan rang
  function paletteCtl(list, getCur, onPick) {
    const wrap = el("div", "yta-swatches");
    const ids = Object.keys(list);
    const sws = ids.map((id) => {
      const b2 = el("button", "yta-sw");
      b2.style.background = list[id];
      b2.title = id;
      b2.onclick = () => onPick(id, false);
      wrap.append(b2);
      return [id, b2];
    });
    const custom = el("label", "yta-sw custom");
    custom.title = t("customColor");
    const inp = el("input");
    inp.type = "color";
    inp.value = "#888888";
    inp.oninput = () => { custom.style.background = inp.value; onPick(inp.value, true); };
    inp.onchange = () => onPick(inp.value, false);
    custom.append(inp);
    wrap.append(custom);
    const sync = () => {
      const cur = getCur();
      const isCustom = !!cur && !ids.includes(cur);
      sws.forEach(([id, b2]) => b2.classList.toggle("on", cur === id));
      custom.classList.toggle("on", isCustom);
      if (isCustom && isHex(cur)) { custom.style.background = cur; inp.value = cur; }
      else if (!isCustom) custom.style.background = "";
    };
    return { node: wrap, sync };
  }
  function switchCtl(getV, onToggle) {
    const sw = el("button", "yta-switch");
    sw.setAttribute("role", "switch");
    sw.append(el("span", "yta-knob"));
    sw.onclick = onToggle;
    const sync = () => {
      const v = getV();
      sw.classList.toggle("on", v);
      sw.setAttribute("aria-checked", String(v));
    };
    return { node: sw, sync };
  }
  function rangeCtl({ min, max, step, get, set, commit, show }) {
    const row = el("div", "yta-range");
    const rng = el("input");
    rng.type = "range"; rng.min = String(min); rng.max = String(max); rng.step = String(step);
    const val = el("span", "yta-rv");
    const paint = (v) => rng.style.setProperty("--p", ((v - min) / (max - min)) * 100 + "%");
    rng.oninput = () => { const v = Number(rng.value); set(v); val.textContent = show(v); paint(v); };
    rng.onchange = commit;
    row.append(rng, val);
    const sync = () => {
      const v = get();
      if (document.activeElement !== rng) rng.value = String(v);
      val.textContent = show(v);
      paint(v);
    };
    return { node: row, sync };
  }
  function section(label) {
    const s = el("div", "yta-sec");
    if (label) s.append(el("div", "yta-sl", label));
    return s;
  }

  function buildSettings() {
    const ctls = [];
    const root = el("div", "yta-settings");
    let idx = 0;
    const add = (c) => { ctls.push(c); return c.node; };
    const syncAll = (instant) => ctls.forEach((c) => c.sync(instant));
    // Sozlamalar bo'limlarga (akkordeon) ajratilgan: ixcham kartochka, bosilganda silliq kengayadi
    const groups = [];
    let gIdx = 0;
    const grp = (id, titleKey, ico, summary) => {
      const g = el("div", "yta-grp");
      g.style.setProperty("--gi", String(gIdx++));
      const h = el("button", "yta-grph");
      h.setAttribute("aria-expanded", "false");
      const ic = el("span", "yta-gico");
      ic.append(icon(ico, 18));
      const tx = el("span", "yta-gtx");
      const ss = el("span", "yta-gs");
      tx.append(el("span", "yta-gt", t(titleKey)), ss);
      const ch = el("span", "yta-gch");
      ch.append(icon("chev", 18));
      h.append(ic, tx, ch);
      const bodyEl = el("div", "yta-gbody");
      const gin = el("div", "yta-gin");
      const pad = el("div", "yta-gpad");
      gin.append(pad);
      bodyEl.append(gin);
      g.append(h, bodyEl);
      root.append(g);
      let n = 0;
      const api = {
        id, el: g, h, bodyEl,
        add: (label, nodes) => {
          const s2 = section(label);
          s2.style.setProperty("--i", String(Math.min(n++, 10)));
          s2.append(...nodes);
          pad.append(s2);
          return s2;
        },
      };
      h.onclick = () => openGroup(settingsOpen === id ? "" : id, true);
      add({ node: ss, sync: () => { ss.textContent = summary(); } });
      groups.push(api);
      return api;
    };
    const openGroup = (id, scroll) => {
      settingsOpen = id;
      groups.forEach((g) => {
        const o = g.id === id;
        g.el.classList.toggle("open", o);
        g.h.setAttribute("aria-expanded", String(o));
        g.bodyEl.inert = !o;
      });
      if (id && scroll) {
        const g = groups.find((x) => x.id === id);
        const top = id === "ui" ? 0 : Math.max(0, g.el.offsetTop - 10);
        setTimeout(() => sheetBody.scrollTo({ top, behavior: anim ? "smooth" : "auto" }), 40);
      }
    };
    let cur = null;
    const sec = (label, ...nodes) => cur.add(label, nodes);
    const subLabel = (txt) => el("div", "yta-sl sub", txt);
    const hintRow = (text, ctl) => {
      const r = el("div", "yta-srow");
      r.append(el("span", "yta-hint", text), add(ctl));
      return r;
    };

    const cornerLabel = (c) => ({ tl: t("pTL"), tr: t("pTR"), bl: t("pBL"), br: t("pBR") }[c] || c.toUpperCase());
    const G = {
      ui: grp("ui", "gUi", "layout", () => `${STYLE_LABEL[uiStyle]} · ${effTheme() === "dark" ? t("darkT") : t("lightT")}`),
      btn: grp("btn", "gBtn", "pointer", () => `${placement === "classic" ? t("placeClassic") : cornerLabel(placement)} · ${iconSize}px`),
      bot: grp("bot", "gBot", "chat", () => `${t("m_" + answerMode)} · ${useSearch ? t("sumSearchOn") : t("sumSearchOff")}`),
      vid: grp("vid", "gVid", "gauge", () => (hudOn ? { full: t("hmFull"), mini: t("hmMini"), pill: t("hmPill") }[hudMode] : t("sumOff"))),
      sub: grp("sub", "gSub", "cc", () => {
        if (capMode === "off") return t("sumOff") + (keys.sub ? ` · ${fmtKey(keys.sub)}` : "");
        const ml = { orig: t("capOrig"), tr: t("capTr"), bi: t("capBi"), karaoke: t("capKaraoke") }[capMode] || capMode;
        return `${effectiveCapLang().toUpperCase()} · ${ml} · ${capFs}px`;
      }),
      glow: grp("glow", "sGlow", "sparkles", () => (!glowOn ? t("sumOff") : glowMode === "static" ? t("gStatic") : `${t("gDynamic")} · ${t(GLOW_STYLES.find(([k]) => k === glowStyle)[1])}`)),
      anim: grp("anim", "sAnim", "zap", () => ({ off: t("animOff"), soft: t("animSoft"), full: t("animFull") }[anim ? animLevel : "off"])),
      upd: grp("upd", "sUpdate", "download", () => (
        updateState.info && updateState.info.hasUpdate
          ? `${t("updAuto")}: v${updateState.info.latest}`
          : `v${VERSION}${updateState.info && updateState.info.ok ? " · " + t("updShortOk") : ""}`
      )),
    };
    cur = G.ui;
    // Ixcham yuqori qator: Rejim (kun/tun) + Til yonma-yon (15-uslub galereyasi darhol ko'rinishi uchun!)
    const uiTopBar = el("div", "yta-uibartop");
    const modeCol = el("div", "yta-uicol");
    modeCol.append(el("div", "yta-sl", t("sMode")), add(segCtl(
      [{ value: "light", ico: "sun", title: t("lightT") }, { value: "dark", ico: "moon", title: t("darkT") }],
      effTheme,
      (v) => { theme = v; save({ theme }); pulseTheme(); applyTheme(); syncAll(); }
    )));
    const langCol = el("div", "yta-uicol");
    langCol.append(el("div", "yta-sl", t("sLang")), add(segCtl(
      LANGS.map((l) => ({ value: l, label: l.toUpperCase() })),
      () => lang,
      async (v) => {
        lang = v;
        save({ uiLang: lang });
        await loadCached();
        rebuildSettings();
        render();
      }
    )));
    uiTopBar.append(modeCol, langCol);
    sec("", uiTopBar);
    // Ko'rinish uslubi: 15 ta DiagnoComp uslubi galereyasi (miniatyura, Preview -> Qo'llash / Bekor / Standart)
    const galGrid = el("div", "yta-galgrid");
    galGrid.setAttribute("role", "radiogroup");
    galGrid.setAttribute("aria-label", t("sStyle"));
    const galCards = PRESET_API.PRESET_CATALOG.map((preset, idx) => {
      const card = el("button", "yta-gcard");
      card.type = "button";
      card.dataset.preset = preset.id;
      card.setAttribute("role", "radio");
      const mini = PRESET_API.renderPresetMiniPreview(preset);
      const thumbWrap = el("div", "yta-gthumb");
      const badge = el("span", "yta-gbadge", t("galActive"));
      badge.style.display = "none";
      thumbWrap.append(mini, badge);
      if (preset.badge) thumbWrap.append(el("span", "yta-gtag", preset.badge));
      const gh = el("div", "yta-ghead");
      gh.append(el("span", "yta-gcode", preset.code), el("span", "yta-gname", preset.name));
      const gd = el("div", "yta-gdesc", (preset.desc && preset.desc[lang]) || preset.desc.en || "");
      card.append(thumbWrap, gh, gd);
      card.onclick = () => previewStyle(preset.id);
      card.onkeydown = (ev) => {
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
          ev.preventDefault();
          const nxt = galCards[(idx + 1) % galCards.length][1];
          nxt.focus();
        } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
          ev.preventDefault();
          const prv = galCards[(idx - 1 + galCards.length) % galCards.length][1];
          prv.focus();
        } else if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          previewStyle(preset.id);
        }
      };
      galGrid.append(card);
      return [preset.id, card, badge];
    });
    const galResetBtn = el("button", "yta-wide", t("galReset"));
    galResetBtn.onclick = () => resetAppearance();
    sec(
      t("sStyle"),
      el("div", "yta-hint yta-pad", t("galHint")),
      add({
        node: galGrid,
        sync: () => {
          const eff = effectiveStyleId();
          galCards.forEach(([id, card, badge]) => {
            const isCommitted = id === uiStyle;
            const isPrev = !!previewStyleId && id === previewStyleId;
            card.classList.toggle("active", id === eff);
            card.classList.toggle("previewing", isPrev && !isCommitted);
            card.setAttribute("aria-checked", String(id === eff));
            badge.style.display = isCommitted ? "" : "none";
          });
          syncPreviewBar();
        },
      }),
      subLabel(t("sEffects")),
      add(segCtl(
        [{ value: "auto", label: t("effAuto") }, { value: "reduced", label: t("effReduced") }],
        () => effectsMode,
        (v) => { effectsMode = v; save({ effectsMode, appearance: { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode } }); applyTheme(); syncAll(); }
      )),
      subLabel(t("sMotion")),
      add(segCtl(
        [{ value: "system", label: t("motSys") }, { value: "reduced", label: t("motReduced") }],
        () => motionMode,
        (v) => { motionMode = v; save({ motionMode, appearance: { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode } }); applyTheme(); syncAll(); }
      )),
      galResetBtn
    );
    // Tugmalar rangi (Uslubning asl rangi yoki maxsus rang)
    const accAuto = el("button", "yta-fontb yta-auto", t("accentPreset"));
    accAuto.onclick = () => { accent = "preset"; save({ accent }); applyTheme(); syncAll(); };
    const accWrap = el("div", "yta-colwrap");
    accWrap.append(accAuto, add(paletteCtl(ACCENTS, () => (accent === "preset" ? "" : accent), (v, live) => {
      accent = v; applyTheme();
      if (!live) { save({ accent }); syncAll(); }
    })));
    add({ node: accWrap, sync: () => accAuto.classList.toggle("on", !accent || accent === "preset") });
    sec(t("sAccent"), accWrap);
    cur = G.btn;
    sec(t("sIcon"), add(paletteCtl(ICON_COLORS, () => iconColor, (v, live) => {
      iconColor = v; applyTheme();
      if (!live) { save({ iconColor }); syncAll(); }
    })));
    // Shrift turi
    cur = G.ui;
    const fgrid = el("div", "yta-fonts");
    const fbtns = Object.entries(FONTS).map(([k, f]) => {
      const b2 = el("button", "yta-fontb", f.label);
      b2.style.fontFamily = f.stack;
      b2.onclick = () => { fontFamily = k; save({ fontFamily }); applyTheme(); syncAll(); };
      fgrid.append(b2);
      return [k, b2];
    });
    const fhint = el("div", "yta-hint yta-pad");
    sec(
      t("sFontFam"),
      add({ node: fgrid, sync: () => fbtns.forEach(([k, b2]) => b2.classList.toggle("on", fontFamily === k)) }),
      add({
        node: fhint,
        sync: () => {
          fhint.style.display = FONTS[fontFamily].web ? "" : "none";
          fhint.textContent = fontFail ? t("fontNoLoad") : t("fontCyr");
        },
      })
    );
    // Matn o'lchami
    sec(t("sFont"), add(segCtl(
      [
        { value: "s", label: "A", style: "font-size:12px" },
        { value: "m", label: "A", style: "font-size:15px" },
        { value: "l", label: "A", style: "font-size:19px" },
      ],
      () => fontSize,
      (v) => { fontSize = v; save({ fontSize }); applyTheme(); syncAll(); }
    )));
    // Interfeys o'lchami (tezkor andozalar + kenglik / balandlik slayderlari — istalgan o'lchamga moslashadi)
    const pPresets = el("div", "yta-sizepresets");
    const szItems = [
      { key: "szCompact", w: 420, h: 620 },
      { key: "szMedium", w: 560, h: 700 },
      { key: "szWide", w: 840, h: 780 },
      { key: "szLarge", w: 1160, h: 860 },
    ];
    const szBtns = szItems.map((it) => {
      const b2 = el("button", null, t(it.key));
      b2.type = "button";
      b2.onclick = () => {
        panelW = Math.min(it.w, Math.max(PANEL_MIN.w, innerWidth - 28));
        panelH = Math.min(it.h, Math.max(PANEL_MIN.h, innerHeight - 36));
        applyPanelSize();
        save({ panelW, panelH });
        syncAll();
      };
      pPresets.append(b2);
      return [it, b2];
    });
    add({ node: pPresets, sync: () => szBtns.forEach(([it, b2]) => b2.classList.toggle("on", Math.abs((panelW || PANEL_DEF.w) - it.w) <= 20)) });
    const maxW = Math.max(1280, Math.min(1800, innerWidth - 28));
    const maxH = Math.max(960, Math.min(1400, innerHeight - 36));
    const pResetBtn = el("button", "yta-wide", t("pReset"));
    pResetBtn.onclick = () => { panelW = 0; panelH = 0; applyPanelSize(); save({ panelW: 0, panelH: 0 }); syncAll(); };
    sec(
      t("sPanel"),
      pPresets,
      subLabel(t("pW")),
      add(rangeCtl({
        min: PANEL_MIN.w, max: maxW, step: 10, get: () => panelW || PANEL_DEF.w,
        set: (v) => { panelW = v; applyPanelSize(); }, commit: () => save({ panelW }), show: (v) => v + "px",
      })),
      subLabel(t("pH")),
      add(rangeCtl({
        min: PANEL_MIN.h, max: maxH, step: 10, get: () => panelH || PANEL_DEF.h,
        set: (v) => { panelH = v; applyPanelSize(); }, commit: () => save({ panelH }), show: (v) => v + "px",
      })),
      pResetBtn
    );
    // Sozlamalar zaxirasi (Eksport / Import JSON)
    const bkRow = el("div", "yta-bkrow");
    const expCfgBtn = el("button", "yta-wide", t("exportCfg"));
    expCfgBtn.onclick = () => {
      const data = curVals();
      const blob = new Blob([JSON.stringify({ _yta: "settings", version: VERSION, settings: data }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "yt-assistant-settings.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      showToast(t("cfgExported"), "fwd");
    };
    const impIn = document.createElement("input");
    impIn.type = "file"; impIn.accept = "application/json,.json"; impIn.hidden = true;
    impIn.onchange = async () => {
      const f = impIn.files && impIn.files[0];
      impIn.value = "";
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const src = parsed && typeof parsed.settings === "object" ? parsed.settings : parsed;
        if (!src || typeof src !== "object" || Array.isArray(src)) throw new Error("bad");
        const clean = {};
        KEYS.forEach((k) => { if (k in src) clean[k] = src[k]; });
        await chrome.storage.local.set(clean);
        applySettings(clean);
        rebuildSettings();
        render();
        showToast(t("cfgImported"), "fwd");
      } catch (_) {
        showToast(t("cfgBad"), "back");
      }
    };
    const impCfgBtn = el("button", "yta-wide", t("importCfg"));
    impCfgBtn.onclick = () => impIn.click();
    bkRow.append(expCfgBtn, impCfgBtn, impIn);
    sec(t("sBackup"), bkRow);
    // Animatsiyalar (hammasi bitta kalit bilan)
    cur = G.anim;
    sec(
      "",
      add(segCtl(
        [{ value: "off", label: t("animOff") }, { value: "soft", label: t("animSoft") }, { value: "full", label: t("animFull") }],
        () => (anim ? animLevel : "off"),
        (v) => { animLevel = v; anim = v !== "off"; save({ animLevel, anim }); applyTheme(); syncAll(); }
      )),
      el("div", "yta-hint yta-pad", t("sAnimHint"))
    );

    // Podsvetka
    cur = G.glow;
    const glowSub = el("div", "yta-subbox");
    const gchips = el("div", "yta-chipgrid");
    const gbtns = GLOW_STYLES.map(([k, key]) => {
      const b2 = el("button", "yta-fontb", t(key));
      b2.onclick = () => { glowStyle = k; save({ glowStyle }); applyGlow(); syncAll(); };
      gchips.append(b2);
      return [k, b2];
    });
    const dynIn = el("div");
    dynIn.append(subLabel(t("gStyle")), gchips);
    const dynBox = el("div", "yta-collapse");
    dynBox.append(dynIn);
    add({ node: gchips, sync: () => gbtns.forEach(([k, b2]) => b2.classList.toggle("on", glowStyle === k)) });
    add({ node: dynBox, sync: () => dynBox.classList.toggle("shut", glowMode !== "dynamic") });
    glowSub.append(
      add(segCtl(
        [{ value: "dynamic", label: t("gDynamic") }, { value: "static", label: t("gStatic") }],
        () => glowMode,
        (v) => { glowMode = v; save({ glowMode }); applyGlow(); syncAll(); }
      )),
      el("div", "yta-hint yta-pad", t("gDynHint")),
      dynBox,
      subLabel(t("gColor")),
      add(paletteCtl(GLOW_COLORS, () => glowColor, (v, live) => {
        glowColor = v; applyGlow();
        if (!live) { save({ glowColor }); syncAll(); }
      })),
      subLabel(t("gLevel")),
      add(rangeCtl({
        min: 10, max: 100, step: 5, get: () => glowLevel,
        set: (v) => { glowLevel = v; applyGlow(); }, commit: () => save({ glowLevel }), show: (v) => v + "%",
      }))
    );
    add({ node: glowSub, sync: () => glowSub.classList.toggle("off", !glowOn) });
    sec("", hintRow(t("glowHint"), switchCtl(() => glowOn, () => { glowOn = !glowOn; save({ glowOn }); applyGlow(); syncAll(); })), glowSub);

    // Video tezligi va tugmalar
    cur = G.vid;
    const keyCtl = (name) => {
      const wrap = el("div", "yta-keywrap");
      const kb = el("button", "yta-keycap");
      const clr = el("button", "yta-keyclear");
      clr.append(icon("x", 12));
      clr.title = t("keyClear");
      kb.onclick = () => (capturing === name ? endCapture() : startCapture(name));
      clr.onclick = () => { keys[name] = null; save({ keys }); if (capturing === name) capturing = null; syncAll(); updateHud(); };
      wrap.append(kb, clr);
      const sync = () => {
        const on = capturing === name, b = keys[name];
        kb.classList.toggle("capturing", on);
        kb.classList.toggle("empty", !b && !on);
        kb.textContent = on ? t("keyPress") : b ? fmtKey(b) : t("keyNone");
        clr.style.display = b && !on ? "" : "none";
      };
      return { node: wrap, sync };
    };
    const krow = (labelKey, name, valueCtl) => {
      const r = el("div", "yta-krow");
      r.append(el("span", "yta-klabel", t(labelKey)));
      const rc = el("div", "yta-kctl");
      if (valueCtl) rc.append(add(valueCtl));
      rc.append(add(keyCtl(name)));
      r.append(rc);
      return r;
    };
    const kbox = el("div", "yta-keys");
    kbox.append(
      krow("spUp", "up", numField(() => spdStep, (v) => { spdStep = v; save({ spdStep }); }, { min: 0.01, max: 2, step: 0.01 })),
      krow("spDown", "down"),
      krow("spPreset", "preset", numField(() => spdPreset, (v) => { spdPreset = v; save({ spdPreset }); }, { min: 0.1, max: 16, step: 0.05, unit: "×" })),
      krow("spNormal", "normal"),
      krow("spFwd", "fwd", numField(() => skipFwd, (v) => { skipFwd = v; save({ skipFwd }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })),
      krow("spBack", "back", numField(() => skipBack, (v) => { skipBack = v; save({ skipBack }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })),
      krow("spLoop", "loop")
    );
    sec(
      t("spPanel"),
      hintRow(t("spHud"), switchCtl(() => hudOn, () => { hudOn = !hudOn; save({ hudOn }); updateHud(); syncAll(); })),
      el("div", "yta-hint yta-pad", t("spHudHint")),
      subLabel(t("chSpeed")),
      hintRow(t("chSpeedHint"), switchCtl(() => chSpeedOn, () => { chSpeedOn = !chSpeedOn; save({ chSpeedOn }); syncAll(); })),
      subLabel(t("sSponsor")),
      hintRow(t("sbHint"), switchCtl(() => sbOn, () => { sbOn = !sbOn; save({ sbOn }); if (sbOn) loadSponsorBlock(getVideoId()); else clearSbMarkers(); syncAll(); })),
      hintRow(t("sbAuto"), switchCtl(() => sbAuto, () => { sbAuto = !sbAuto; save({ sbAuto }); syncAll(); })),
      (() => {
        const cats = [["sponsor", "sbSponsor"], ["selfpromo", "sbSelfpromo"], ["intro", "sbIntro"], ["outro", "sbOutro"], ["interaction", "sbInteraction"]];
        const cg = el("div", "yta-chipgrid");
        const cbs = cats.map(([cid, lkey]) => {
          const b2 = el("button", "yta-fontb", t(lkey));
          b2.onclick = () => {
            if (sbCats.includes(cid)) sbCats = sbCats.filter((x) => x !== cid);
            else sbCats = [...sbCats, cid];
            save({ sbCats });
            if (sbOn) loadSponsorBlock(getVideoId());
            syncAll();
          };
          cg.append(b2);
          return [cid, b2];
        });
        add({ node: cg, sync: () => cbs.forEach(([cid, b2]) => b2.classList.toggle("on", sbCats.includes(cid))) });
        return cg;
      })()
    );
    // Tablo ko'rinishi
    const hmode = add(segCtl(
      [{ value: "full", label: t("hmFull") }, { value: "mini", label: t("hmMini") }, { value: "pill", label: t("hmPill") }],
      () => hudMode,
      (v) => { hudMode = v; save({ hudMode }); updateHud(); syncAll(); }
    ));
    const hsGrid = el("div", "yta-chipgrid");
    const hsBtns = HUD_STYLES.map(([k, key]) => {
      const b2 = el("button", "yta-fontb", t(key));
      b2.onclick = () => { hudStyle = k; save({ hudStyle }); updateHud(); syncAll(); };
      hsGrid.append(b2);
      return [k, b2];
    });
    add({ node: hsGrid, sync: () => hsBtns.forEach(([k, b2]) => b2.classList.toggle("on", hudStyle === k)) });
    const hfGrid = el("div", "yta-fonts");
    const hfBtns = [["", t("spFontDef"), null], ...Object.entries(FONTS).map(([k, f]) => [k, f.label, f.stack])].map(([k, label, stack]) => {
      const b2 = el("button", "yta-fontb", label);
      if (stack) b2.style.fontFamily = stack;
      b2.onclick = () => { hudFont = k; save({ hudFont }); updateHud(); syncAll(); };
      hfGrid.append(b2);
      return [k, b2];
    });
    add({ node: hfGrid, sync: () => hfBtns.forEach(([k, b2]) => b2.classList.toggle("on", hudFont === k)) });
    sec(
      t("spLook"),
      hmode,
      el("div", "yta-sl sub", t("hsGlass") + " / " + t("hsLight") + " / " + t("hsNeon")),
      hsGrid,
      subLabel(t("spSize")),
      add(rangeCtl({
        min: 60, max: 240, step: 5, get: () => Math.round(hudScale * 100),
        set: (v) => { hudScale = v / 100; applyHudLook(); }, commit: () => save({ hudScale }), show: (v) => v + "%",
      })),
      subLabel(t("spFs")),
      add(rangeCtl({
        min: 14, max: 80, step: 1, get: () => hudFs,
        set: (v) => { hudFs = v; applyHudLook(); }, commit: () => save({ hudFs }), show: (v) => v + "px",
      })),
      subLabel(t("spFont")),
      hfGrid,
      subLabel(t("spXs")),
      add(segCtl([{ value: "×", label: "×" }, { value: "x", label: "x" }], () => hudXSign, (v) => { hudXSign = v; save({ hudXSign }); updateHud(); syncAll(); })),
      subLabel(t("spDec")),
      add(segCtl([{ value: ".", label: "1.25" }, { value: ",", label: "1,25" }], () => hudDec, (v) => { hudDec = v; save({ hudDec }); updateHud(); syncAll(); }))
    );

    // Panel joylashuvi (video ichida) va rangi
    const posBox = el("div", "yta-place short");
    const posBtns = HUD_CORNERS.map((a) => {
      const b2 = el("button", "yta-pp " + a);
      b2.title = cornerLabel(a);
      b2.onclick = () => { hudPos = hudPresetPos(a); save({ hudPos }); applyHudPos(); syncAll(); };
      posBox.append(b2);
      return [a, b2];
    });
    add({ node: posBox, sync: () => posBtns.forEach(([a, b2]) => b2.classList.toggle("on", !!hudPos && hudPos.a === a && hudPos.x === 14 && hudPos.y === hudPresetPos(a).y)) });
    const posReset = el("button", "yta-wide", t("spPosReset"));
    posReset.onclick = () => { hudPos = null; save({ hudPos: null }); applyHudPos(); syncAll(); };
    sec(t("spPos"), el("div", "yta-hint yta-pad", t("spPosHint")), posBox, posReset);
    const colAuto = el("button", "yta-fontb yta-auto", t("spColorAuto"));
    colAuto.onclick = () => { hudColor = ""; save({ hudColor }); updateHud(); syncAll(); };
    const colWrap = el("div", "yta-colwrap");
    colWrap.append(colAuto, add(paletteCtl(ACCENTS, () => hudColor, (v, live) => {
      hudColor = v; updateHud();
      if (!live) { save({ hudColor }); syncAll(); }
    })));
    add({ node: colWrap, sync: () => colAuto.classList.toggle("on", !hudColor) });
    sec(t("spColor"), colWrap);
    sec(t("spKeys"), kbox, el("div", "yta-hint yta-pad", t("keyHint")));

    // Alohida Subtitrlar bo'limi (rejim, hotkey, videodagi yarimshaffof til kapsulasi va kengaytirilgan dizayn)
    cur = G.sub;
    const subKeyBox = el("div", "yta-keys");
    subKeyBox.append(krow("subKey", "sub"));
    const csGrid = el("div", "yta-chipgrid");
    const csBtns = CAP_STYLES.map(([k, key]) => {
      const b2 = el("button", "yta-fontb", t(key));
      b2.type = "button";
      b2.onclick = () => { capStyle = k; applyCapLook(); save({ capStyle }); syncAll(); };
      csGrid.append(b2);
      return [k, b2];
    });
    add({ node: csGrid, sync: () => csBtns.forEach(([k, b2]) => b2.classList.toggle("on", capStyle === k)) });

    const cfGrid = el("div", "yta-fontgrid");
    const cfBtns = [["", { label: t("spFontDef") }], ...Object.entries(FONTS).slice(0, 8)].map(([k, f]) => {
      const b2 = el("button", "yta-fontb", f.label);
      b2.type = "button";
      if (f.stack) b2.style.fontFamily = f.stack;
      b2.onclick = () => { capFont = k; applyCapLook(); save({ capFont }); syncAll(); };
      cfGrid.append(b2);
      return [k, b2];
    });
    add({ node: cfGrid, sync: () => cfBtns.forEach(([k, b2]) => b2.classList.toggle("on", capFont === k)) });

    const capResetBtn = el("button", "yta-wide", t("capDesignReset"));
    capResetBtn.type = "button";
    capResetBtn.onclick = () => {
      capStyle = "glass"; capFs = 18; capFont = ""; capBold = true; capColor = "#ffffff";
      capBgOp = 72; capBottom = 11; capMaxW = 78; capMaxLines = 2; capPillOn = true;
      applyCapLook();
      lastCapSig = "";
      updateCapOverlay();
      save({ capStyle, capFs, capFont, capBold, capColor, capBgOp, capBottom, capMaxW, capMaxLines, capPillOn });
      syncAll();
    };
    sec(
      t("capMode"),
      add(segCtl(
        [
          { value: "off", label: t("capOff") },
          { value: "orig", label: t("capOrig") },
          { value: "tr", label: t("capTr") },
          { value: "bi", label: t("capBi") },
          { value: "karaoke", label: t("capKaraoke") },
        ],
        () => capMode,
        (v) => {
          capMode = v;
          if (v !== "off") capLastMode = v;
          save({ capMode, capLastMode });
          const apply = () => { ensureOverlayTranslation(); lastCapSig = ""; applyCapLook(); updateCapOverlay(); syncAll(); if (isOpen() && tab === "text") render(); };
          if (v !== "off" && !transcript && getVideoId()) loadTranscript().then(apply);
          else apply();
        }
      )),
      el("div", "yta-hint yta-pad", t("capHint")),
      subLabel(t("subLangLbl")),
      add(segCtl(
        [
          { value: "auto", label: t("subLangAuto") },
          { value: "orig", label: t("capOrig") },
          { value: "uz", label: "UZ" },
          { value: "ru", label: "RU" },
          { value: "en", label: "EN" },
        ],
        () => capLang,
        (v) => {
          capLang = v;
          if (v === "uz" || v === "ru" || v === "en") trLang = v;
          save({ capLang });
          ensureOverlayTranslation();
          lastCapSig = "";
          updateCapOverlay();
          syncCapBar();
          syncAll();
        }
      )),
      subLabel(t("spKeys")),
      subKeyBox,
      el("div", "yta-hint yta-pad", t("keyHint")),
      subLabel(t("capPillOn")),
      hintRow(t("capPillHint"), switchCtl(() => capPillOn, () => { capPillOn = !capPillOn; save({ capPillOn }); syncCapBar(); syncAll(); })),
      subLabel(t("capLookup")),
      hintRow(t("capLookupHint"), switchCtl(() => capLookup, () => { capLookup = !capLookup; save({ capLookup }); lastCapSig = ""; updateCapOverlay(); syncAll(); }))
    );
    sec(
      t("capStyleLbl"),
      csGrid,
      subLabel(t("capFsLbl")),
      add(rangeCtl({
        min: 13, max: 36, step: 1, get: () => capFs,
        set: (v) => { capFs = Math.round(v); applyCapLook(); }, commit: () => save({ capFs }), show: (v) => Math.round(v) + "px",
      })),
      hintRow(t("capBoldLbl"), switchCtl(() => capBold, () => { capBold = !capBold; applyCapLook(); save({ capBold }); syncAll(); })),
      subLabel(t("capColorLbl")),
      add(paletteCtl(CAP_COLORS, () => capColor, (v, live) => {
        capColor = CAP_COLORS[v] || v;
        applyCapLook();
        if (!live) { save({ capColor }); syncAll(); }
      })),
      subLabel(t("capBgOpLbl")),
      add(rangeCtl({
        min: 0, max: 95, step: 5, get: () => capBgOp,
        set: (v) => { capBgOp = Math.round(v); applyCapLook(); }, commit: () => save({ capBgOp }), show: (v) => Math.round(v) + "%",
      })),
      subLabel(t("capBottomLbl")),
      add(rangeCtl({
        min: 4, max: 45, step: 1, get: () => capBottom,
        set: (v) => { capBottom = Math.round(v); applyCapLook(); }, commit: () => save({ capBottom }), show: (v) => Math.round(v) + "%",
      })),
      subLabel(t("capMaxWLbl")),
      add(rangeCtl({
        min: 45, max: 94, step: 2, get: () => capMaxW,
        set: (v) => { capMaxW = Math.round(v); applyCapLook(); }, commit: () => save({ capMaxW }), show: (v) => Math.round(v) + "%",
      })),
      subLabel(t("capLinesLbl")),
      add(segCtl(
        [{ value: 2, label: "2" }, { value: 3, label: "3" }, { value: 4, label: "4" }, { value: 0, label: t("capLinesAll") }],
        () => capMaxLines,
        (v) => { capMaxLines = Number(v); applyCapLook(); lastCapSig = ""; updateCapOverlay(); save({ capMaxLines }); syncAll(); }
      )),
      subLabel(t("capFontLbl")),
      cfGrid,
      capResetBtn
    );

    // Ulanish (kalit) holati
    cur = G.bot;
    const connTxt = el("div", "yta-conn");
    const connBtn = el("button", "yta-wide", t("connChange"));
    connBtn.onclick = () => { onb = { stage: "idle", err: "", detail: "" }; keyState = { ...keyState, ok: false }; setDrawer(false); render(); };
    add({ node: connTxt, sync: () => { connTxt.dataset.m = keyState.mode || "none"; connTxt.textContent = keyState.mode === "key" ? t("connKey") : keyState.mode === "alt" ? t("connAlt") : t("connNone"); } });
    sec(t("connTitle"), connTxt, connBtn);
    // Limit rejimi
    sec(
      t("sPerf"),
      add(segCtl(
        [
          { value: "eco", label: t("perfEco") },
          { value: "balanced", label: t("perfBal") },
          { value: "best", label: t("perfBest") },
        ],
        () => perf,
        (v) => { perf = v; save({ perf }); syncAll(); }
      )),
      el("div", "yta-hint yta-pad", t("perfHint"))
    );
    // Joylashuv
    cur = G.btn;
    const pbox = el("div", "yta-place");
    const pbs = [["tl", "pTL"], ["tr", "pTR"], ["bl", "pBL"], ["br", "pBR"]].map(([pp, key]) => {
      const b2 = el("button", "yta-pp " + pp);
      b2.title = t(key);
      b2.onclick = () => { placement = pp; save({ placement }); applyPlacement(); syncAll(); };
      pbox.append(b2);
      return [pp, b2];
    });
    const classic = el("button", "yta-wide", t("placeClassic"));
    classic.onclick = () => { placement = "classic"; save({ placement }); applyPlacement(); syncAll(); };
    sec(
      t("sPlace"),
      add({ node: pbox, sync: () => pbs.forEach(([pp, b2]) => b2.classList.toggle("on", placement === pp)) }),
      add({ node: classic, sync: () => classic.classList.toggle("on", placement === "classic") })
    );
    // Tugma o'lchami va shaffofligi
    sec(t("sSize"), add(rangeCtl({
      min: 22, max: 64, step: 2, get: () => iconSize,
      set: (v) => { iconSize = v; applyIconSize(); }, commit: () => save({ iconSize }), show: (v) => v + "px",
    })));
    sec(t("sOpacity"), add(rangeCtl({
      min: 20, max: 100, step: 5, get: () => iconOpacity,
      set: (v) => { iconOpacity = v; applyOpacity(); }, commit: () => save({ iconOpacity }), show: (v) => v + "%",
    })));
    // Javob rejimi (standart) va internet qidiruvi
    cur = G.bot;
    const mhEl = el("div", "yta-hint yta-pad");
    add({ node: mhEl, sync: () => { mhEl.textContent = t("mh_" + answerMode); } });
    sec(t("cDefMode"), add(segCtl(
      Object.keys(MODES).map((k) => ({ value: k, label: t("m_" + k) })),
      () => answerMode,
      (v) => { answerMode = v; save({ answerMode }); modesCache && modesCache.sync(); syncAll(); }
    )), mhEl);
    // Internet qidiruvi va kadrni ko'rish (Vision)
    sec(t("sSearch"), hintRow(t("sSearchHint"), switchCtl(() => useSearch, () => { useSearch = !useSearch; save({ useSearch }); syncAll(); })));
    sec(t("sVision"), hintRow(t("sVisionHint"), switchCtl(() => useVision, () => { useVision = !useVision; save({ useVision }); syncAll(); if (isOpen() && tab === "qa") render(); })));
    // Shaxsiy AI uslubi va shablonlar (Custom Prompts)
    const styleTa = el("textarea", "yta-styleta");
    styleTa.rows = 2;
    styleTa.placeholder = t("userStylePh");
    styleTa.value = userStyle;
    styleTa.onkeydown = (e) => e.stopPropagation();
    styleTa.onchange = () => { userStyle = styleTa.value.trim(); save({ userStyle }); showToast(t("cfgImported").split(" ")[0] || "OK", "fwd"); };
    add({ node: styleTa, sync: () => { if (document.activeElement !== styleTa) styleTa.value = userStyle; } });
    sec(t("userStyleLbl"), styleTa);

    const cpWrap = el("div", "yta-cpwrap");
    const cpList = el("div", "yta-cplist");
    const paintCpList = () => {
      cpList.replaceChildren();
      customPrompts.forEach((p, idx) => {
        const r = el("div", "yta-cpitem");
        const inf = el("div", "yta-cpinf");
        inf.append(el("strong", null, p.label), el("span", null, p.prompt));
        const del = el("button", "yta-ib yta-cpdel");
        del.title = t("presetDel");
        del.append(icon("x", 13));
        del.onclick = () => {
          customPrompts = customPrompts.filter((_, j) => j !== idx);
          save({ customPrompts });
          paintCpList();
          if (isOpen() && tab === "qa") render();
        };
        r.append(inf, del);
        cpList.append(r);
      });
    };
    const cpName = el("input", "yta-cpin");
    cpName.type = "text"; cpName.placeholder = t("presetNamePh");
    cpName.onkeydown = (e) => e.stopPropagation();
    const cpPrompt = el("textarea", "yta-styleta");
    cpPrompt.rows = 2; cpPrompt.placeholder = t("presetTextPh");
    cpPrompt.onkeydown = (e) => e.stopPropagation();
    const cpAdd = el("button", "yta-wide", "+ " + t("presetAdd"));
    cpAdd.onclick = () => {
      const lbl = cpName.value.trim(), pr = cpPrompt.value.trim();
      if (!lbl || !pr) return;
      customPrompts = [...customPrompts, { id: "p_" + Date.now(), label: lbl.slice(0, 40), prompt: pr.slice(0, 600) }];
      save({ customPrompts });
      cpName.value = ""; cpPrompt.value = "";
      paintCpList();
      if (isOpen() && tab === "qa") render();
    };
    cpWrap.append(cpList, cpName, cpPrompt, cpAdd);
    add({ node: cpWrap, sync: paintCpList });
    sec(t("customPrompts"), cpWrap);

    // Ichki yangilanish (GitHub)
    cur = G.upd;
    const updSt = el("div", "yta-updstatus");
    const updNotes = el("div", "yta-updnotes");
    const updRow = el("div", "yta-updrow");
    const updCheckBtn = el("button", "yta-wide", t("checkUpd"));
    updCheckBtn.onclick = () => checkForUpdates(true);
    const updNowBtn = el("button", "yta-wide primary", t("updNow"));
    updNowBtn.onclick = () => updateState.info && applyUpdateNow(updateState.info);
    const updGhBtn = el("button", "yta-wide", t("updOpenGh"));
    updGhBtn.onclick = () => window.open((updateState.info && updateState.info.pageUrl) || UPDATE_GH_URL, "_blank", "noopener");
    updRow.append(updCheckBtn, updNowBtn, updGhBtn);
    const syncUpd = () => {
      updCheckBtn.disabled = updateState.checking;
      updCheckBtn.textContent = updateState.checking ? t("checkingUpd") : t("checkUpd");
      updSt.className = "yta-updstatus";
      if (updateState.checking) {
        updSt.textContent = t("checkingUpd");
      } else if (updateState.error === "repo_private") {
        updSt.classList.add("err");
        updSt.textContent = t("updPrivate");
      } else if (updateState.error) {
        updSt.classList.add("err");
        updSt.textContent = t("updErr");
      } else if (updateState.info && updateState.info.hasUpdate) {
        updSt.classList.add("warn");
        updSt.textContent = t("updFound").replace("{v}", updateState.info.latest) + ` (v${VERSION} → v${updateState.info.latest})`;
      } else {
        if (updateState.info && updateState.info.ok) updSt.classList.add("ok");
        updSt.textContent = t("updNone").replace("{v}", VERSION);
      }
      const notes = updateState.info && updateState.info.hasUpdate ? updateState.info.notes : "";
      updNotes.textContent = notes || "";
      updNotes.style.display = notes ? "" : "none";
      updNowBtn.style.display = updateState.info && updateState.info.hasUpdate ? "" : "none";
    };
    add({ node: updSt, sync: syncUpd });
    sec(
      "",
      updSt,
      updNotes,
      updRow,
      el("div", "yta-hint yta-pad", isUserscript() ? t("updHintUs") : t("updHintExt"))
    );

    openGroup(settingsOpen, false);
    return { root, lang, sync: syncAll, openGroup };
  }

  // Savol-javob yorliqlari: doimiy qator (DOM almashmaydi, bosilganda joyida o'zgaradi)
  let modesCache = null;
  function getModesRow() {
    if (modesCache && modesCache.lang === lang) { modesCache.sync(); return modesCache.node; }
    const wrap = el("div", "yta-modewrap");
    const row = el("div", "yta-modes");
    const hint = el("div", "yta-modehint");
    const btns = Object.keys(MODES).map((k) => {
      const mb = el("button", "yta-mode", t("m_" + k));
      mb.title = t("mh_" + k);
      mb.onclick = () => { answerMode = k; save({ answerMode }); sync(); settingsUI && settingsUI.sync(); };
      row.append(mb);
      return [k, mb];
    });
    let shown = "";
    const sync = () => {
      btns.forEach(([k, mb]) => mb.classList.toggle("on", answerMode === k));
      if (shown !== answerMode) {
        shown = answerMode;
        hint.textContent = t("mh_" + answerMode);
        if (anim) { hint.classList.remove("swap"); void hint.offsetWidth; hint.classList.add("swap"); }
      }
    };
    wrap.append(row, hint);
    modesCache = { lang, node: wrap, sync };
    sync();
    return wrap;
  }
  let sumBarCache = null;
  function getSumBar() {
    if (sumBarCache && sumBarCache.lang === lang) return sumBarCache.ctl;
    const ctl = segCtl(
      [
        { value: "summary", label: t("smSummary") },
        { value: "chapters", label: t("smChapters") },
        { value: "factcheck", label: t("smFact") },
        { value: "study", label: t("smStudy") },
      ],
      () => sumMode,
      (v) => {
        sumMode = v;
        summaryError = null;
        ctl.sync();
        render();
      }
    );
    sumBarCache = { lang, ctl };
    return ctl;
  }
  let trBarCache = null;
  function getTrBar() {
    if (trBarCache && trBarCache.lang === lang) return trBarCache.ctl;
    const ctl = segCtl(
      [
        { value: "orig", label: t("trOrig") },
        { value: "uz", label: "UZ" },
        { value: "ru", label: "RU" },
        { value: "en", label: "EN" },
      ],
      () => trLang,
      async (v) => {
        trLang = v;
        trError = null;
        ctl.sync();
        if (v !== "orig") {
          if (!trStore[v]) await loadTrCache(v);
          const st = trStore[v];
          if (!st || !st.done) runTranslate(v);
        }
        render();
      }
    );
    trBarCache = { lang, ctl };
    return ctl;
  }
  // Qidiruv matnini <mark> bilan ajratib chizish
  function appendHighlight(parent, text, query) {
    const q = String(query || "").trim();
    if (!q) { parent.textContent = text; return; }
    const low = text.toLowerCase(), ql = q.toLowerCase();
    let idx = 0, pos;
    while ((pos = low.indexOf(ql, idx)) !== -1) {
      if (pos > idx) parent.append(document.createTextNode(text.slice(idx, pos)));
      parent.append(el("mark", "yta-mark", text.slice(pos, pos + q.length)));
      idx = pos + q.length;
    }
    if (idx < text.length) parent.append(document.createTextNode(text.slice(idx)));
  }
  function paintTranscriptRows(box, countEl) {
    box.replaceChildren();
    lastCurRow = null;
    const q = trQuery.trim().toLowerCase();
    let matched = 0;
    if (trLang !== "orig") {
      const blocks = getBlocks();
      const st = trStore[trLang];
      blocks.forEach((x, i) => {
        const tr = st && st.lines[i];
        const txt = tr || x.text;
        if (q && !txt.toLowerCase().includes(q) && !x.text.toLowerCase().includes(q)) return;
        matched++;
        const row = el("div", "yta-line");
        row.dataset.t = String(x.t);
        const lt = el("span", "yta-lt" + (tr ? "" : " yta-untr"));
        appendHighlight(lt, txt, q);
        row.append(el("span", "yta-ts", fmt(x.t)), lt);
        row.onclick = () => { seek(x.t); flashRow(row); };
        box.append(row);
      });
    } else {
      transcript.forEach((x) => {
        if (q && !x.text.toLowerCase().includes(q)) return;
        matched++;
        const row = el("div", "yta-line");
        row.dataset.t = String(x.t);
        const lt = el("span", "yta-lt");
        appendHighlight(lt, x.text, q);
        row.append(el("span", "yta-ts", fmt(x.t)), lt);
        row.onclick = () => { seek(x.t); flashRow(row); };
        box.append(row);
      });
    }
    if (countEl) countEl.textContent = q ? String(matched) : "";
    if (!q) syncTranscriptLine();
  }

  function flashRow(row) {
    if (!anim) return;
    row.classList.remove("flash");
    void row.offsetWidth;
    row.classList.add("flash");
  }
  function playSwap() {
    if (!swapAnim) return;
    swapAnim = false;
    if (!anim) return;
    body.classList.remove("swap-fwd", "swap-back", "swap-open");
    void body.offsetWidth;
    body.classList.add("swap-" + swapDir);
  }
  // Yuborilgan savol kiritish maydonidan o'z joyiga "uchib" keladi (FLIP)
  function playFlip() {
    const from = sendFrom;
    sendFrom = null;
    if (!from || !anim || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const b = body.querySelector(".yta-bubble.user[data-flip]");
    if (!b) return;
    const to = b.getBoundingClientRect();
    const dx = from.right - to.right - 4;
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    b.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(.9)`, opacity: 0.55 }, { transform: "none", opacity: 1 }],
      { duration: 560, easing: "cubic-bezier(.22, 1.05, .3, 1)" }
    );
  }

  let anBarCache = null;
  function getAnBar() {
    if (anBarCache && anBarCache.lang === lang) return anBarCache.ctl;
    const ctl = segCtl(
      [
        { value: "music", label: "🎵 " + t("anMusic") },
        { value: "deep", label: t("anDeep") },
        { value: "score", label: t("anScore") },
      ],
      () => anMode,
      (v) => { anMode = v; anError = null; ctl.sync(); render(); }
    );
    anBarCache = { lang, ctl };
    return ctl;
  }

  let mtlMarkerSig = "";
  function updateMiniTimeline() {
    const vid = getVideoId();
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    const show = !!vid && dur > 5;
    miniTl.classList.toggle("show", show);
    if (!show) { mtlMarkerSig = ""; return; }
    const cur = v ? clamp(v.currentTime, 0, dur) : 0;
    mtlProg.style.width = ((cur / dur) * 100).toFixed(2) + "%";
    mtlTime.textContent = `${fmt(cur)} / ${fmt(dur)}`;
    const chItems = videoMeta ? (videoMeta.chapterItems || (videoMeta.chapterItems = parseChapterItems(videoMeta.chapters))) : [];
    const bms = bookmarks[vid] || [];
    const sig = `${vid}|${Math.round(dur)}|${sbOn ? sbSegments.length : 0}|${chItems.length}|${bms.length}`;
    if (sig === mtlMarkerSig) return;
    mtlMarkerSig = sig;
    mtlTrack.querySelectorAll(".yta-mtlsb, .yta-mtlchap, .yta-mtlbm").forEach((n) => n.remove());
    if (sbOn && sbSegments.length) {
      sbSegments.forEach((seg) => {
        const m = el("div", "yta-mtlsb");
        m.style.left = clamp((seg.start / dur) * 100, 0, 100).toFixed(2) + "%";
        m.style.width = clamp(((seg.end - seg.start) / dur) * 100, 0.5, 100).toFixed(2) + "%";
        m.style.background = SB_COLORS[seg.category] || "#22c55e";
        mtlTrack.append(m);
      });
    }
    chItems.forEach((ch) => {
      if (ch.t > 0 && ch.t < dur) {
        const c = el("div", "yta-mtlchap");
        c.style.left = ((ch.t / dur) * 100).toFixed(2) + "%";
        c.title = `${fmt(ch.t)} ${ch.title || ""}`;
        mtlTrack.append(c);
      }
    });
    bms.forEach((bm) => {
      const b = el("div", "yta-mtlbm");
      b.style.left = clamp((bm.t / dur) * 100, 0, 100).toFixed(2) + "%";
      b.title = `[${fmt(bm.t)}] ${bm.note || bm.text.slice(0, 60)}`;
      b.onclick = (e) => { e.stopPropagation(); seek(bm.t); };
      mtlTrack.append(b);
    });
  }
  function renderSplitTranscript() {
    if (!panel.classList.contains("wide-split") || tab !== "analyze" || !transcript || !transcript.length) {
      splitCol.replaceChildren();
      return;
    }
    splitCol.replaceChildren();
    const hd = el("div", "yta-splithead");
    hd.append(el("span", null, t("splitTrTitle")), el("span", null, String(transcript.length)));
    const list = el("div", "yta-trlist");
    paintTranscriptRows(list, null);
    splitCol.append(hd, list);
  }
  function getCommandItems() {
    const items = [
      { cat: "Tab", label: t("tabSummary"), run: () => { tab = "summary"; tabIdx = 0; render(); } },
      { cat: "Tab", label: t("tabAnalyze"), run: () => { tab = "analyze"; tabIdx = 1; render(); } },
      { cat: "Tab", label: t("tabQa"), run: () => { tab = "qa"; tabIdx = 2; render(); } },
      { cat: "Tab", label: t("tabText"), run: () => { tab = "text"; tabIdx = 3; render(); } },
      { cat: "Music", label: "🎵 " + t("findLyrics"), run: () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); } },
      { cat: "AI", label: "✨ " + t("genAiSub"), run: () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); } },
      { cat: "AI", label: "🎵 " + t("genAnMusic"), run: () => { tab = "analyze"; tabIdx = 1; anMode = "music"; render(); runAnalyze(); } },
      { cat: "AI", label: t("genAnDeep"), run: () => { tab = "analyze"; tabIdx = 1; anMode = "deep"; render(); runAnalyze(); } },
      { cat: "AI", label: t("genAnScore"), run: () => { tab = "analyze"; tabIdx = 1; anMode = "score"; render(); runAnalyze(); } },
      { cat: "Tool", label: t("cropFrame"), run: () => { tab = "qa"; tabIdx = 2; render(); startRegionCrop(); } },
      { cat: "Tool", label: t("bmAdd"), run: () => addBookmark() },
      { cat: "Tool", label: t("libTitle"), run: () => setLibrary(true) },
      { cat: "Tool", label: t("capKaraoke"), run: () => { capMode = capMode === "karaoke" ? "off" : "karaoke"; save({ capMode }); ensureOverlayTranslation(); updateCapOverlay(); render(); } },
      { cat: "Export", label: `${t("expLrc")} (Lyrics)`, run: () => exportSubtitleFile("lrc") },
      { cat: "Export", label: `${t("expSrt")} (Subtitles)`, run: () => exportSubtitleFile("srt") },
      { cat: "Settings", label: t("settings"), run: () => setDrawer(true) },
      { cat: "Update", label: `${t("sUpdate")} — ${t("checkUpd")}`, run: () => checkForUpdates(true) },
    ];
    PRESET_API.PRESET_CATALOG.forEach((p) => {
      items.push({
        cat: p.code,
        label: `${t("cmdStylePrefix")} ${p.name}`,
        run: () => { previewStyleId = p.id; commitStyle(); },
      });
    });
    return items;
  }
  function paintCmdList() {
    cmdList.replaceChildren();
    const q = cmdQuery.trim().toLowerCase();
    const list = getCommandItems().filter((it) => !q || `${it.label} ${it.cat}`.toLowerCase().includes(q));
    if (!list.length) { cmdList.append(el("div", "yta-empty", t("cmdEmpty"))); return; }
    cmdSel = clamp(cmdSel, 0, list.length - 1);
    list.forEach((it, idx) => {
      const b = el("button", "yta-cmditem" + (idx === cmdSel ? " sel" : ""));
      b.type = "button";
      b.append(el("span", null, it.label), el("span", "yta-cmdcat", it.cat));
      b.onclick = () => { setCmdPalette(false); it.run(); };
      cmdList.append(b);
    });
    cmdList._items = list;
  }
  function setCmdPalette(open) {
    cmdOpen = !!open;
    cmdOv.classList.toggle("open", cmdOpen);
    if (cmdOpen) {
      cmdQuery = ""; cmdSel = 0;
      cmdIn.value = ""; cmdIn.placeholder = t("cmdPh");
      paintCmdList();
      setTimeout(() => cmdIn.focus(), 10);
    }
  }
  cmdIn.oninput = () => { cmdQuery = cmdIn.value; cmdSel = 0; paintCmdList(); };
  cmdIn.onkeydown = (e) => {
    e.stopPropagation();
    const list = cmdList._items || [];
    if (e.key === "Escape") { e.preventDefault(); setCmdPalette(false); }
    else if (e.key === "ArrowDown" && list.length) { e.preventDefault(); cmdSel = (cmdSel + 1) % list.length; paintCmdList(); }
    else if (e.key === "ArrowUp" && list.length) { e.preventDefault(); cmdSel = (cmdSel - 1 + list.length) % list.length; paintCmdList(); }
    else if (e.key === "Enter" && list[cmdSel]) { e.preventDefault(); const fn = list[cmdSel].run; setCmdPalette(false); fn(); }
  };

  function render() {
    xBtn.title = t("close");
    gearBtn.title = t("settings");
    grip.title = t("resizeT");
    styleHeadBtn.title = t("styleStudio");
    cmdHeadBtn.title = `${t("cmdTitle")} (Alt+K)`;
    bmHeadBtn.title = t("bmAdd");
    libHeadBtn.title = t("libTitle");
    updateChromeBar();
    const prevTop = body.scrollTop;
    body.replaceChildren();
    foot.replaceChildren();
    sub.style.display = "none";
    tabBtns.forEach((b) => {
      const key = { summary: "tabSummary", analyze: "tabAnalyze", qa: "tabQa", text: "tabText" }[b.dataset.tab];
      const lbl = b.querySelector(".yta-tlbl");
      if (lbl) lbl.textContent = t(key);
      else b.textContent = t(key);
      b.title = t(key);
      b.classList.toggle("on", b.dataset.tab === tab);
    });
    placeTabThumb(tabThumbInstant);
    tabThumbInstant = false;
    updateMiniTimeline();
    syncSplitLayout();

    if (!getVideoId()) { body.append(el("div", "yta-empty", t("noVideo"))); splitCol.replaceChildren(); return; }
    if (transcript === null && !transcriptError) { body.append(el("div", "yta-empty", t("loadingSub"))); splitCol.replaceChildren(); return; }
    if (transcriptError && tab === "text") {
      if (isMusicVid) body.append(el("div", "yta-musicpill", "🎵 " + t("musicDetected")));
      body.append(errBox(transcriptErrorText()));
      if (aiSubErrMsg) body.append(errBox(aiSubErrMsg));
      if (lrcBusy) {
        const w = el("div", "yta-wait");
        w.append(spinner(15), el("span", "yta-wt", t("findingLyrics")));
        body.append(w);
      } else if (aiSubBusy) {
        const w = el("div", "yta-wait");
        w.append(spinner(15), el("span", "yta-wt", aiSubProgTxt || t("genAiSubBusy")));
        body.append(w);
      } else {
        // Tahrirlanadigan LRCLIB qo'shiq qidiruvi (jonli konsertlar uchun ham qulay!)
        const lrcForm = el("div", "yta-lrcform");
        const lrcIn = el("input");
        lrcIn.type = "text";
        lrcIn.placeholder = t("lrcSearchPh");
        lrcIn.value = customLrcQuery || cleanMusicQuery().query || "";
        lrcIn.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") { customLrcQuery = lrcIn.value.trim(); findSongLyricsSmart(customLrcQuery); } };
        lrcIn.oninput = () => { customLrcQuery = lrcIn.value; };
        const lrcGo = el("button", null, "🎵 " + t("lrcSearchGo"));
        lrcGo.onclick = () => { customLrcQuery = lrcIn.value.trim(); findSongLyricsSmart(customLrcQuery); };
        lrcForm.append(lrcIn, lrcGo);
        body.append(lrcForm);

        const aiB = el("button", "yta-primary yta-aisubbtn");
        aiB.append(icon("wand", 15), el("span", null, " " + t("genAiSub")));
        aiB.onclick = () => generateAiSubtitles(false, { music: isMusicVid, autoContinue: false });
        body.append(aiB);

        const biLbl = el("label", "yta-birow");
        const biChk = document.createElement("input");
        biChk.type = "checkbox"; biChk.checked = aiSubBilingual;
        biChk.onchange = () => { aiSubBilingual = biChk.checked; };
        biLbl.append(biChk, el("span", null, t("aiSubBi")));
        body.append(biLbl);

        const vDur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
        if (vDur > 480) {
          const fullB = el("button", "yta-wide", t("aiSubAutoCont"));
          fullB.onclick = () => generateAiSubtitles(false, { music: isMusicVid, autoContinue: true });
          body.append(fullB);
        }
      }
      const rtb = el("button", "yta-wide", t("retrySub"));
      rtb.disabled = aiSubBusy || lrcBusy;
      rtb.onclick = () => { loadTranscript().then(() => { render(); ensureOverlayTranslation(); updateCapOverlay(); }); render(); };
      body.append(rtb);
      splitCol.replaceChildren();
      return;
    }

    if ((tab === "summary" || tab === "analyze" || tab === "qa" || (tab === "text" && trLang !== "orig")) && !keyState.ok) {
      body.append(buildOnboarding());
      playSwap();
      return;
    }

    if (tab === "analyze") {
      const abar = getAnBar();
      const wasHidden = sub.style.display === "none" || sub.firstChild !== abar.node;
      if (sub.firstChild !== abar.node || sub.childNodes.length !== 1) sub.replaceChildren(abar.node);
      sub.style.display = "";
      abar.sync(wasHidden);
      const entry = anStore[anMode];
      const doc = el("div", "yta-doc");
      if (isMusicVid) doc.append(el("div", "yta-musicpill", "🎵 " + t("musicDetected")));
      if (!transcript && transcriptError && !pending.analyze) {
        const nt = el("div", "yta-notice");
        nt.append(el("span", null, t("noCapsBanner") + " "));
        if (isMusicVid) {
          const lrL = el("button", "yta-inlinebtn", "🎵 " + t("findLyrics"));
          lrL.disabled = lrcBusy || aiSubBusy;
          lrL.onclick = () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); };
          nt.append(lrL, " ");
        }
        const aiL = el("button", "yta-inlinebtn", "✨ " + t("genAiSub"));
        aiL.disabled = aiSubBusy;
        aiL.onclick = () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); };
        nt.append(aiL);
        doc.append(nt);
      }
      if (pending.analyze) {
        doc.classList.add("live-an");
        const vis = stripMetrics(anLive);
        if (vis) paintLive(doc, vis);
        else doc.append(waitEl("waitSummary", pending.analyze));
      } else {
        if (anError) doc.append(errBox(anError));
        if (entry && entry.text) {
          if (entry.metrics && entry.metrics.length) {
            const mg = el("div", "yta-ametrics");
            entry.metrics.forEach((m) => {
              const card = el("div", "yta-acard");
              card.append(el("span", "yta-albl", m.k), el("span", "yta-mval", m.v));
              mg.append(card);
            });
            doc.append(mg);
          }
          renderRich(doc, entry.text);
          if (entry.sources && entry.sources.length) {
            const src = el("div", "yta-src");
            src.append(el("span", null, t("sources") + ": "));
            entry.sources.forEach((s) => {
              const a = el("a", null, s.title || hostOf(s.uri));
              a.href = s.uri; a.target = "_blank"; a.rel = "noopener noreferrer";
              src.append(a);
            });
            doc.append(src);
          }
          const act = el("div", "yta-actrow");
          if (entry.model || entry.nativeVideo || entry.tok) {
            const tTag = entry.tok ? ` · ${fmtTok(entry.tok)} ${t("tokShort")}` : "";
            act.append(el("span", "yta-modeltag", (entry.nativeVideo ? "🎥 " : "") + (entry.model || "") + tTag));
          }
          const aTtsKey = `an:${anMode}`;
          const aTts = el("button", "yta-copy yta-tts" + (ttsActiveKey === aTtsKey ? " on" : ""));
          aTts.dataset.k = aTtsKey;
          aTts.title = ttsActiveKey === aTtsKey ? t("ttsStop") : t("ttsPlay");
          aTts.append(icon("volume", 14));
          aTts.onclick = () => toggleTts(aTtsKey, entry.text);
          const aPin = el("button", "yta-copy" + (isPinnedVid(getVideoId()) ? " on" : ""));
          aPin.title = isPinnedVid(getVideoId()) ? t("unpinVid") : t("pinVid");
          aPin.append(icon("pin", 14));
          aPin.onclick = () => togglePinVideo();
          const aBm = el("button", "yta-copy");
          aBm.title = t("bmAdd");
          aBm.append(icon("bookmark", 14));
          aBm.onclick = () => addBookmark(t("tabAnalyze"), entry.text);
          const exp = el("button", "yta-copy");
          exp.title = t("exportMd");
          exp.append(icon("download", 14));
          exp.onclick = () => exportMarkdown("analyze");
          act.append(aTts, aPin, aBm, exp, copyBtn(() => entry.text));
          doc.append(act);
        } else if (!anError) {
          const emptyKey = { music: "emptyAnMusic", deep: "emptyAnDeep", score: "emptyAnScore" }[anMode];
          doc.append(el("div", "yta-empty", t(emptyKey)));
        }
      }
      body.append(doc);
      foot.append(buildModelUsageBar());
      if (pending.analyze) {
        const stopB = el("button", "yta-primary ghost yta-stopbtn", t("stopT"));
        stopB.prepend(icon("stop", 15));
        stopB.onclick = cancelAnalyze;
        foot.append(stopB);
      } else {
        const genKey = { music: "genAnMusic", deep: "genAnDeep", score: "genAnScore" }[anMode];
        const b = el("button", "yta-primary" + (entry && entry.text ? " ghost" : ""), entry && entry.text ? t("regen") : t(genKey));
        b.onclick = runAnalyze;
        foot.append(b);
      }
    }

    if (tab === "summary") {
      const sbar = getSumBar();
      const wasHidden = sub.style.display === "none" || sub.firstChild !== sbar.node;
      if (sub.firstChild !== sbar.node || sub.childNodes.length !== 1) sub.replaceChildren(sbar.node);
      sub.style.display = "";
      sbar.sync(wasHidden);
      const entry = sumStore[sumMode];
      const doc = el("div", "yta-doc");
      if (!transcript && transcriptError && !pending.summary) {
        const nt = el("div", "yta-notice");
        nt.append(el("span", null, t("noCapsBanner") + " "));
        const aiL = el("button", "yta-inlinebtn", "✨ " + t("genAiSub"));
        aiL.disabled = aiSubBusy;
        aiL.onclick = () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); };
        nt.append(aiL);
        if (isMusicVid) {
          const lrL = el("button", "yta-inlinebtn", "🎵 " + t("findLyrics"));
          lrL.disabled = lrcBusy || aiSubBusy;
          lrL.onclick = () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); };
          nt.append(" ", lrL);
        }
        doc.append(nt);
      }
      if (pending.summary) {
        doc.classList.add("live");
        if (summaryLive) paintLive(doc, summaryLive);
        else doc.append(waitEl("waitSummary", pending.summary));
      } else {
        if (summaryError) doc.append(errBox(summaryError));
        if (entry && entry.text) {
          renderRich(doc, entry.text);
          if (entry.sources && entry.sources.length) {
            const src = el("div", "yta-src");
            src.append(el("span", null, t("sources") + ": "));
            entry.sources.forEach((s) => {
              const a = el("a", null, s.title || hostOf(s.uri));
              a.href = s.uri; a.target = "_blank"; a.rel = "noopener noreferrer";
              src.append(a);
            });
            doc.append(src);
          }
          const act = el("div", "yta-actrow");
          if (entry.model || entry.nativeVideo || entry.tok) {
            const tTag = entry.tok ? ` · ${fmtTok(entry.tok)} ${t("tokShort")}` : "";
            act.append(el("span", "yta-modeltag", (entry.nativeVideo ? "🎥 " : "") + (entry.model || "") + tTag));
          }
          const sTtsKey = `sum:${sumMode}`;
          const sTts = el("button", "yta-copy yta-tts" + (ttsActiveKey === sTtsKey ? " on" : ""));
          sTts.dataset.k = sTtsKey;
          sTts.title = ttsActiveKey === sTtsKey ? t("ttsStop") : t("ttsPlay");
          sTts.append(icon("volume", 14));
          sTts.onclick = () => toggleTts(sTtsKey, entry.text);
          const sPin = el("button", "yta-copy" + (isPinnedVid(getVideoId()) ? " on" : ""));
          sPin.title = isPinnedVid(getVideoId()) ? t("unpinVid") : t("pinVid");
          sPin.append(icon("pin", 14));
          sPin.onclick = () => togglePinVideo();
          const sBm = el("button", "yta-copy");
          sBm.title = t("bmAdd");
          sBm.append(icon("bookmark", 14));
          sBm.onclick = () => addBookmark(t("smSummary"), entry.text);
          const exp = el("button", "yta-copy");
          exp.title = t("exportMd");
          exp.append(icon("download", 14));
          exp.onclick = () => exportMarkdown("summary");
          act.append(sTts, sPin, sBm, exp, copyBtn(() => entry.text));
          doc.append(act);
        } else if (!summaryError) {
          const emptyKey = { summary: "summaryEmpty", chapters: "emptyChapters", factcheck: "emptyFact", study: "emptyStudy" }[sumMode];
          doc.append(el("div", "yta-empty", t(emptyKey)));
        }
      }
      body.append(doc);
      foot.append(buildModelUsageBar());
      if (pending.summary) {
        const stopB = el("button", "yta-primary ghost yta-stopbtn", t("stopT"));
        stopB.prepend(icon("stop", 15));
        stopB.onclick = cancelSummary;
        foot.append(stopB);
      } else {
        const genKey = { summary: "genSummary", chapters: "genChapters", factcheck: "genFact", study: "genStudy" }[sumMode];
        const b = el("button", "yta-primary" + (entry && entry.text ? " ghost" : ""), entry && entry.text ? t("regen") : t(genKey));
        b.onclick = runSummary;
        foot.append(b);
      }
    }

    if (tab === "text") {
      const blocks = getBlocks();
      const bar = getTrBar();
      const wasHidden = sub.style.display === "none" || sub.firstChild !== bar.node;
      // Qidiruv va sinxronizatsiya qatori
      const tsRow = el("div", "yta-tsearch");
      const sBox = el("div", "yta-tsbox");
      sBox.append(icon("search", 14));
      const sIn = el("input", "yta-tsin");
      sIn.type = "text"; sIn.placeholder = t("trSearchPh"); sIn.value = trQuery;
      const sCnt = el("span", "yta-tscnt");
      const sClr = el("button", "yta-tsclr");
      sClr.append(icon("x", 12));
      sClr.style.display = trQuery ? "" : "none";
      sBox.append(sIn, sCnt, sClr);
      const followBtn = el("button", "yta-ib yta-tsb" + (trAutoFollow ? " on" : ""));
      followBtn.append(icon("target", 16));
      followBtn.title = t("trFollow");
      followBtn.onclick = () => {
        trAutoFollow = !trAutoFollow;
        followBtn.classList.toggle("on", trAutoFollow);
        if (trAutoFollow) { lastCurRow = null; syncTranscriptLine(); }
      };
      const ccBtn = el("button", "yta-ib yta-tsb yta-ccbtn" + (capMode !== "off" ? " on" : ""));
      ccBtn.append(icon("cc", 16));
      if (capMode === "bi") ccBtn.append(el("span", "yta-ccbadge", "2"));
      else if (capMode === "karaoke") ccBtn.append(el("span", "yta-ccbadge", "♪"));
      ccBtn.title = `${t("capMode")}: ${{ off: t("capOff"), orig: t("capOrig"), tr: t("capTr"), bi: t("capBi"), karaoke: t("capKaraoke") }[capMode]}`;
      ccBtn.onclick = () => {
        capMode = { off: "tr", tr: "bi", bi: "orig", orig: "karaoke", karaoke: "off" }[capMode] || "off";
        if (capMode !== "off") capLastMode = capMode;
        save({ capMode, capLastMode });
        ensureOverlayTranslation();
        applyCapLook();
        updateCapOverlay();
        settingsUI && settingsUI.sync();
        render();
      };
      if (captionTracks.length > 1) {
        const tSel = el("select", "yta-tracksel");
        tSel.title = t("trackPick");
        captionTracks.forEach((tr, idx) => {
          const opt = document.createElement("option");
          opt.value = String(idx);
          const lbl = tr.name?.simpleText || tr.name?.runs?.map((r) => r.text).join("") || tr.languageCode || `Track ${idx + 1}`;
          opt.textContent = lbl + (tr.kind === "asr" ? " (auto)" : "");
          if (idx === activeTrackIdx) opt.selected = true;
          tSel.append(opt);
        });
        tSel.onchange = () => switchCaptionTrack(Number(tSel.value));
        tsRow.append(sBox, tSel, followBtn, ccBtn);
      } else {
        tsRow.append(sBox, followBtn, ccBtn);
      }
      sub.replaceChildren(bar.node, tsRow);
      sub.style.display = "";
      bar.sync(wasHidden);
      const ab = el("div", "yta-aisubbar");
      const badgeTxt = subSource === "lrclib"
        ? `🎵 ${t("lyricsBadge")} (${transcript.length})`
        : isAiSub
        ? `✨ ${t("aiSubBadge")} (${transcript.length})`
        : `${t("tabText")} (${transcript.length})`;
      ab.append(el("span", "yta-aisubtag", badgeTxt));
      const expRow = el("div", "yta-subexprow");
      if (isMusicVid && subSource !== "lrclib") {
        const lrcBtn = el("button", "yta-inlinebtn", "🎵 " + t("findLyrics"));
        lrcBtn.disabled = lrcBusy || aiSubBusy;
        lrcBtn.onclick = () => findSongLyricsSmart();
        expRow.append(lrcBtn);
      }
      if (isAiSub && subSource === "gemini") {
        const lastT = transcript.length ? transcript[transcript.length - 1].t : 0;
        const vDur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
        if (aiSubBusy) {
          expRow.append(spinner(13), el("span", null, aiSubProgTxt || t("genAiSubBusy")));
        } else if (!vDur || lastT < vDur - 30) {
          const cb = el("button", "yta-inlinebtn", t("genAiSubCont"));
          cb.onclick = () => generateAiSubtitles(true, { music: isMusicVid, autoContinue: false });
          expRow.append(cb);
        }
      }
      const lrcExp = el("button", "yta-inlinebtn", t("expLrc"));
      lrcExp.onclick = () => exportSubtitleFile("lrc");
      const srtExp = el("button", "yta-inlinebtn", t("expSrt"));
      srtExp.onclick = () => exportSubtitleFile("srt");
      expRow.append(lrcExp, srtExp);
      ab.append(expRow);
      body.append(ab);
      if (aiSubErrMsg) body.append(errBox(aiSubErrMsg));
      if (trLang !== "orig") {
        const st = trStore[trLang];
        if (trPending === trLang) {
          const pw = el("div", "yta-wait yta-trwait");
          const stopTr = el("button", "yta-retry", t("stopT"));
          stopTr.onclick = cancelTranslate;
          pw.append(spinner(15), el("span", "yta-wt", t("trProgress").replace("{i}", String(trProg.i)).replace("{n}", String(trProg.n))), stopTr);
          body.append(pw);
        } else if (!st || !st.done) {
          body.append(el("div", "yta-hint yta-pad", t("trWarn").replace("{n}", String(trChunks(blocks).length))));
        }
        if (trError) {
          body.append(errBox(trError));
          const rb = el("button", "yta-wide", t("trRetry"));
          rb.onclick = () => runTranslate(trLang);
          body.append(rb);
        }
      }
      const listBox = el("div", "yta-trlist");
      body.append(listBox);
      paintTranscriptRows(listBox, sCnt);
      sIn.oninput = () => {
        trQuery = sIn.value;
        sClr.style.display = trQuery ? "" : "none";
        paintTranscriptRows(listBox, sCnt);
      };
      sIn.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === "Escape") { trQuery = ""; sIn.value = ""; sClr.style.display = "none"; paintTranscriptRows(listBox, sCnt); }
      };
      sClr.onclick = () => { trQuery = ""; sIn.value = ""; sClr.style.display = "none"; paintTranscriptRows(listBox, sCnt); sIn.focus(); };
    }

    if (tab === "qa") {
      body.append(chatNodes());
      let strip = null;
      if (attachedFrames.length) {
        strip = el("div", "yta-frames");
        attachedFrames.forEach((f, idx) => {
          const item = el("div", "yta-fthumb");
          const img = document.createElement("img");
          img.src = f.thumb || `data:${f.mimeType};base64,${f.data}`;
          const ts = el("span", "yta-fts", f.at);
          const rm = el("button", "yta-frm");
          rm.append(icon("x", 10));
          rm.onclick = () => { attachedFrames.splice(idx, 1); render(); };
          item.append(img, ts, rm);
          strip.append(item);
        });
      }
      // Cross-Video Pin paneli
      const otherPins = pinnedVideos.filter((p) => p.vid && p.vid !== getVideoId());
      if (otherPins.length) {
        const pbar = el("div", "yta-pinbar");
        const ptxt = el("span", "yta-pintxt", `📌 ${t("pinBarLbl")} ${otherPins.map((p) => p.title.slice(0, 22)).join(", ")}`);
        const cmpB = el("button", "yta-pinact", t("pinCompare"));
        cmpB.onclick = () => runQuestion(t("pinCompareQ"));
        const clrP = el("button", "yta-updx", "×");
        clrP.onclick = () => { pinnedVideos = pinnedVideos.filter((p) => p.vid === getVideoId()); persistPinned(); render(); };
        pbar.append(ptxt, cmpB, clrP);
        foot.append(pbar);
      }
      if (presetsMenuOpen) {
        const pm = el("div", "yta-presetpop");
        customPrompts.forEach((p) => {
          const b = el("button", "yta-pitem", "✦ " + p.label);
          b.title = p.prompt;
          b.onclick = () => { presetsMenuOpen = false; runQuestion(p.prompt); };
          pm.append(b);
        });
        foot.append(pm);
      }
      if (moreMenuOpen) {
        const mp = el("div", "yta-morepop");
        const mkP = (icoName, lbl, active, fn, dis) => {
          const b = el("button", "yta-pillbtn" + (active ? " on" : ""));
          b.append(icon(icoName, 12), el("span", null, lbl));
          b.disabled = !!dis;
          b.onclick = () => { fn(); };
          return b;
        };
        mp.append(
          mkP("eye", t("sVision"), useVision, () => { useVision = !useVision; save({ useVision }); settingsUI && settingsUI.sync(); render(); }),
          mkP("comment", t("qComments").split(" ")[0], useComments, () => { useComments = !useComments; save({ useComments }); render(); }),
          mkP("wand", t("presetsBtn"), presetsMenuOpen, () => { presetsMenuOpen = !presetsMenuOpen; moreMenuOpen = false; render(); }),
          mkP("pin", isPinnedVid(getVideoId()) ? t("unpinVid") : t("pinVid"), isPinnedVid(getVideoId()), () => { moreMenuOpen = false; togglePinVideo(); }),
          mkP("download", t("exportMd"), false, () => { moreMenuOpen = false; exportMarkdown("qa"); }, !chat.length),
          mkP("trash", t("clearChat"), false, () => {
            moreMenuOpen = false;
            chat = []; renderedLen = 0; saveChat(getVideoId()); render();
          }, !!pending.qa || !chat.length)
        );
        foot.append(mp);
      }
      if (strip) foot.append(strip);

      // Yagona Zamonaviy AI Composer Kartasi (.yta-compbox)
      const compBox = el("div", "yta-compbox");
      const ta = el("textarea");
      ta.placeholder = t("askPh");
      ta.rows = 1;
      ta.value = draft;
      const fitTa = () => {
        ta.style.height = "auto";
        ta.style.height = clamp(ta.scrollHeight, 40, 140) + "px";
      };
      ta.oninput = () => {
        draft = ta.value;
        fitTa();
        send.classList.toggle("ready", !!draft.trim() && !pending.qa);
      };
      if (draft) requestAnimationFrame(fitTa);

      const bar = el("div", "yta-compbar");
      // 1-bosishda javob rejimini almashtirish pilli
      const modeOrder = Object.keys(MODES);
      const modePill = el("button", "yta-pillbtn on", t("m_" + answerMode) + " ▾");
      modePill.title = t("mh_" + answerMode);
      modePill.onclick = () => {
        answerMode = modeOrder[(modeOrder.indexOf(answerMode) + 1) % modeOrder.length];
        save({ answerMode });
        settingsUI && settingsUI.sync();
        render();
      };
      // Ixcham tezkor model tanlovi
      const mSel = el("select", "yta-msel-mini");
      mSel.title = t("quickModel");
      const mOpts = quickModelInfo.options && quickModelInfo.options.length ? quickModelInfo.options : [{ value: "", label: "Avto" }];
      mOpts.forEach((o) => {
        const op = document.createElement("option");
        op.value = o.value;
        op.textContent = o.label.replace(/^Avto \((.+)\)$/, "$1");
        if (o.value === (quickModelInfo.quickModel || "")) op.selected = true;
        mSel.append(op);
      });
      mSel.onchange = async () => {
        try {
          const r = await chrome.runtime.sendMessage({ type: "set-quick-model", value: mSel.value });
          if (r && Array.isArray(r.options)) quickModelInfo = r;
          updateChromeBar();
          showToast(mSel.options[mSel.selectedIndex]?.textContent || "Avto", "fwd");
        } catch (_) {}
      };
      // 4 ta asosiy ixcham vosita + "..." menyu
      const globe = el("button", "yta-cib" + (useSearch ? " on" : ""));
      globe.append(icon("globe", 15));
      globe.title = useSearch ? t("searchOn") : t("searchOff");
      globe.onclick = () => { useSearch = !useSearch; save({ useSearch }); globe.classList.toggle("on", useSearch); settingsUI && settingsUI.sync(); };

      const camBtn = el("button", "yta-cib" + (attachedFrames.length ? " on" : ""));
      camBtn.append(icon("camera", 15));
      if (attachedFrames.length) camBtn.append(el("span", "yta-ccbadge", String(attachedFrames.length)));
      camBtn.title = t("pinFrame");
      camBtn.onclick = () => {
        if (attachedFrames.length >= 4) { showToast(t("pinMax"), "back"); return; }
        const f = captureFrame(true);
        if (!f) { showToast(t("pinFail"), "back"); return; }
        attachedFrames.push(f);
        render();
      };

      const cropBtn = el("button", "yta-cib");
      cropBtn.append(icon("crop", 15));
      cropBtn.title = t("cropFrame");
      cropBtn.onclick = () => startRegionCrop();

      const micBtn = el("button", "yta-cib yta-mic" + (voiceListening ? " on" : ""));
      micBtn.append(icon("mic", 15));
      micBtn.title = voiceListening ? t("voiceStop") : t("voiceStart");

      const moreBtn = el("button", "yta-cib" + (moreMenuOpen || presetsMenuOpen ? " on" : ""));
      moreBtn.append(icon("moreH", 15));
      moreBtn.title = t("moreTools");
      moreBtn.onclick = () => { moreMenuOpen = !moreMenuOpen; presetsMenuOpen = false; render(); };

      const send = el("button", "yta-send");
      micBtn.onclick = () => toggleVoiceInput(ta, fitTa, send);
      if (sendFlash) {
        const arrow = icon("up", 18); arrow.classList.add("yta-fly");
        const stp = icon("stop", 16); stp.classList.add("yta-popin", "yta-stopi");
        send.append(arrow, stp);
        sendFlash = false;
      } else if (pending.qa) {
        const stp = icon("stop", 16); stp.classList.add("yta-stopi");
        send.append(stp);
      } else send.append(icon("up", 18));
      send.classList.toggle("stop", !!pending.qa);
      send.classList.toggle("ready", !!draft.trim() && !pending.qa);
      if (pending.qa) send.title = t("stopT");
      const go = () => {
        if (pending.qa) return;
        const q = ta.value.trim();
        if (!q) return;
        presetsMenuOpen = false; moreMenuOpen = false;
        const r = ta.getBoundingClientRect();
        sendFrom = { left: r.left, right: r.right, top: r.top, height: r.height };
        runQuestion(q);
      };
      send.onclick = () => (pending.qa ? cancelQuestion() : go());
      ta.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(); }
      };
      bar.append(modePill, mSel, globe, camBtn, cropBtn, micBtn, moreBtn, send);
      compBox.append(ta, bar);
      foot.append(compBox);
      const stU = quickModelInfo.usageStats || { reqs: 0, inTok: 0, outTok: 0 };
      const totTok = (stU.inTok || 0) + (stU.outTok || 0);
      if (stU.reqs > 0 || totTok > 0) {
        const fm = el("div", "yta-footmeta");
        fm.append(el("span", "yta-usagepill", `${t("usageDay")}: ${stU.reqs} ${t("reqShort")} · ${fmtTok(totTok)} ${t("tokShort")}`), el("span", null, "Alt+K"));
        foot.append(fm);
      }
      if (!pending.qa) setTimeout(() => ta.focus(), 0);
    }

    if (tab === "qa") {
      const users = body.querySelectorAll(".yta-bubble.user");
      const lastU = users[users.length - 1];
      const target = lastU ? Math.max(0, lastU.offsetTop - 14) : 0;
      // Yangi javob qo'shilganda eski joydan yangi joyga silliq aylanadi (yuborish animatsiyasida esa darhol)
      if (anim && lastTab === "qa" && !swapAnim && !sendFrom && prevTop > 0 && Math.abs(target - prevTop) > 4) {
        body.scrollTop = Math.min(prevTop, Math.max(0, body.scrollHeight - body.clientHeight));
        body.scrollTo({ top: target, behavior: "smooth" });
      } else body.scrollTop = target;
    } else body.scrollTop = 0;
    renderSplitTranscript();
    lastTab = tab;
    playSwap();
    if (tab === "qa") playFlip();
  }

  const isOpen = () => panel.classList.contains("open") && !panel.classList.contains("closing");
  // Panel ikonkadan "sizib chiqadi" (aylana ochilishi + ikonka nuqtasidan kengayish), yopilganda unga "singib ketadi"
  let panelAnim = null, panelTok = 0;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function runPanelAnim(opening) {
    panel.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).forEach((a) => a.cancel());
    panel.style.transformOrigin = "";
    panelAnim = null;
    if (!anim || reducedMotion()) return Promise.resolve();
    let a;
    if (animLevel === "soft") {
      a = panel.animate(
        opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
        { duration: opening ? 160 : 120, easing: "ease-out", fill: opening ? "none" : "forwards" }
      );
    } else {
      // Panel ikonka nuqtasidan o'sib chiqadi (bir tekis masshtab + shaffoflik): faqat compositor xossalari, shuning uchun silliq
      const p = panel.getBoundingClientRect(), bb = btn.getBoundingClientRect();
      panel.style.transformOrigin = `${(bb.left + bb.width / 2 - p.left).toFixed(1)}px ${(bb.top + bb.height / 2 - p.top).toFixed(1)}px`;
      a = panel.animate(
        opening
          ? [{ opacity: 0, transform: "scale(.72)" }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: "none" }]
          : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.8)" }],
        { duration: opening ? 240 : 160, easing: opening ? "cubic-bezier(.2, .9, .25, 1)" : "cubic-bezier(.4, 0, 1, 1)", fill: opening ? "none" : "forwards" }
      );
    }
    panelAnim = a;
    panel.style.willChange = "transform, opacity";
    return a.finished.catch(() => {}).then(() => { if (panelAnim === a) { panel.style.willChange = ""; if (opening) panel.style.transformOrigin = ""; } });
  }
  async function openPanel(open) {
    clearTimeout(closeT);
    btn.classList.toggle("active", open);
    if (!open) {
      if (capturing) endCapture();
      setStudio(false, false);
      setDrawer(false);
      setLibrary(false);
      stopVoiceInput();
      if (!panel.classList.contains("open") || panel.classList.contains("closing")) return;
      const tok = ++panelTok;
      panel.classList.add("closing");
      const done = () => {
        if (tok !== panelTok) return;
        panel.classList.remove("open", "closing");
        panel.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).forEach((a) => a.cancel());
        panel.style.transformOrigin = "";
        panel.style.willChange = "";
        if (anim) { btn.classList.remove("pop"); btn.classList.remove("gulp"); void btn.offsetWidth; btn.classList.add("gulp"); }
      };
      closeT = setTimeout(done, 600); // zaxira: animatsiya tugamasa ham panel yopiladi
      runPanelAnim(false).then(done);
      return;
    }
    panelTok++;
    panel.classList.remove("closing");
    panel.classList.add("open");
    runPanelAnim(true);
    refreshKeyStatus();
    refreshQuickModels();
    swapAnim = false; // tarkib darhol ko'rinadi: ochilishda kutish yo'q
    tabThumbInstant = true;
    applyGlow();
    await loadCached();
    render();
    if (getVideoId() && transcript === null && !transcriptError) {
      await loadTranscript();
      ensureOverlayTranslation();
      updateCapOverlay();
      render();
    }
  }

  // Sozlamalar paneli
  const keyBtn = el("button", "yta-primary ghost");
  keyBtn.onclick = () => chrome.runtime.sendMessage({ type: "open-options" });
  sheetFoot.append(keyBtn);
  function fillSheet() {
    sheetTitle.replaceChildren(icon("gear", 18), el("span", null, t("settings")));
    keyBtn.textContent = t("sKey");
  }
  function rebuildSettings() {
    const keep = sheetBody.scrollTop;
    settingsUI = buildSettings();
    sheetBody.replaceChildren(settingsUI.root);
    fillSheet();
    settingsUI.sync(true);
    sheetBody.scrollTop = keep;
  }
  function setDrawer(open, keepPreview = false) {
    if (open === showSettings) return;
    if (!open && capturing) endCapture();
    if (!open && !keepPreview && previewStyleId) cancelStylePreview(true);
    if (open && studioOpen) setStudio(false, true);
    if (open && showLibrary) setLibrary(false);
    showSettings = open;
    if (open) {
      if (!settingsUI || settingsUI.lang !== lang || !sheetBody.contains(settingsUI.root)) rebuildSettings();
      else { fillSheet(); settingsUI.sync(true); }
      sheetBody.scrollTop = 0;
    }
    clip.classList.toggle("drawer-open", open);
    gearBtn.classList.toggle("on", open);
    if (anim) { gearBtn.classList.remove("press"); void gearBtn.offsetWidth; gearBtn.classList.add("press"); }
  }
  function renderLibrary() {
    libTitleEl.replaceChildren(icon("book", 17), el("span", null, t("libTitle")));
    libBody.replaceChildren();
    const tabs = el("div", "yta-libtabs");
    const bAll = el("button", "yta-libtab" + (libTab === "all" ? " on" : ""), t("libTitle"));
    const bBm = el("button", "yta-libtab" + (libTab === "bm" ? " on" : ""), t("bmTitle"));
    bAll.onclick = () => { libTab = "all"; renderLibrary(); };
    bBm.onclick = () => { libTab = "bm"; renderLibrary(); };
    tabs.append(bAll, bBm);
    libBody.append(tabs);

    if (libTab === "bm") {
      const vid = getVideoId();
      if (vid) {
        const addRow = el("div", "yta-bmadd");
        const nIn = el("input", "yta-cpin");
        nIn.type = "text"; nIn.placeholder = t("bmNotePh");
        nIn.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") { addBookmark(nIn.value); nIn.value = ""; } };
        const nBtn = el("button", "yta-updbtn", "+ " + fmt(getVideoEl()?.currentTime || 0));
        nBtn.onclick = () => { addBookmark(nIn.value); nIn.value = ""; };
        addRow.append(nIn, nBtn);
        libBody.append(addRow);
      }
      const list = (vid && bookmarks[vid]) || [];
      if (!list.length) { libBody.append(el("div", "yta-empty", t("bmEmpty"))); return; }
      list.forEach((bm) => {
        const card = el("div", "yta-libcard");
        const top = el("div", "yta-libtop");
        const ts = el("a", "yta-ts", `[${fmt(bm.t)}]`);
        ts.href = "#";
        ts.onclick = (e) => { e.preventDefault(); seek(bm.t); setLibrary(false); };
        const del = el("button", "yta-ib yta-cpdel");
        del.title = t("bmDel"); del.append(icon("x", 13));
        del.onclick = () => deleteBookmark(vid, bm.id);
        top.append(ts, el("strong", "yta-libname", bm.note || ""), del);
        card.append(top);
        if (bm.text) card.append(el("div", "yta-libsub", bm.text.slice(0, 220)));
        libBody.append(card);
      });
      return;
    }

    const sIn = el("input", "yta-cpin yta-libsearch");
    sIn.type = "text"; sIn.placeholder = t("libSearchPh"); sIn.value = libSearch;
    sIn.onkeydown = (e) => e.stopPropagation();
    sIn.oninput = () => { libSearch = sIn.value; paintLibItems(); };
    const listWrap = el("div", "yta-liblist");
    libBody.append(sIn, listWrap);

    const paintLibItems = () => {
      listWrap.replaceChildren();
      const q = libSearch.trim().toLowerCase();
      const items = Object.values(videoIndex)
        .filter((it) => {
          if (!q) return true;
          const bms = (bookmarks[it.vid] || []).map((b) => b.note + " " + b.text).join(" ");
          return `${it.title} ${it.channel} ${bms}`.toLowerCase().includes(q);
        })
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      if (!items.length) { listWrap.append(el("div", "yta-empty", t("libEmpty"))); return; }
      items.forEach((it) => {
        const card = el("div", "yta-libcard");
        const top = el("div", "yta-libtop");
        const a = el("a", "yta-libname", it.title || it.vid);
        a.href = `https://www.youtube.com/watch?v=${it.vid}`;
        a.target = "_blank"; a.rel = "noopener";
        top.append(a);
        const meta = el("div", "yta-libmeta");
        const parts = [];
        if (it.channel) parts.push(it.channel);
        if (it.hasSum) parts.push(t("libSum"));
        if (it.chatCount) parts.push(`${it.chatCount} ${t("libQa")}`);
        if (it.bmCount) parts.push(`${it.bmCount} ${t("libBm")}`);
        meta.textContent = parts.join(" · ");
        const acts = el("div", "yta-libacts");
        const pinB = el("button", "yta-inlinebtn" + (isPinnedVid(it.vid) ? " on" : ""), (isPinnedVid(it.vid) ? "📌 " + t("unpinVid") : "📌 " + t("pinVid")));
        pinB.onclick = () => togglePinVideo(it.vid);
        const expB = el("button", "yta-inlinebtn", t("libExpAll"));
        expB.onclick = () => exportVideoFullMd(it.vid);
        const delB = el("button", "yta-inlinebtn danger", t("libDel"));
        delB.onclick = async () => {
          delete videoIndex[it.vid];
          delete bookmarks[it.vid];
          pinnedVideos = pinnedVideos.filter((p) => p.vid !== it.vid);
          persistVideoIndex(); persistBookmarks(); persistPinned();
          const rmKs = ["summary", "chapters", "factcheck", "study"].flatMap((m) => ["uz", "ru", "en"].map((l) => sumKey(it.vid, l, m)));
          rmKs.push(`chat:${it.vid}`, `an:${it.vid}`);
          chrome.storage.local.remove(rmKs).catch(() => {});
          paintLibItems();
        };
        acts.append(pinB, expB, delB);
        card.append(top, meta, acts);
        listWrap.append(card);
      });
    };
    paintLibItems();
  }
  function setLibrary(open) {
    if (open === showLibrary) return;
    if (open && showSettings) setDrawer(false);
    showLibrary = open;
    if (open) renderLibrary();
    clip.classList.toggle("lib-open", open);
    libHeadBtn.classList.toggle("on", open);
  }
  libClose.onclick = () => setLibrary(false);
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (cmdOpen) { e.stopPropagation(); setCmdPalette(false); }
      else if (studioOpen) { e.stopPropagation(); setStudio(false, false); }
      else if (previewStyleId) { e.stopPropagation(); cancelStylePreview(false); }
      else if (showSettings) { e.stopPropagation(); setDrawer(false); }
      else if (showLibrary) { e.stopPropagation(); setLibrary(false); }
    }
  });

  // Tugma YouTube pleyeri ichida bo'lsa, pleyerga bosish o'tib ketmasin
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup"].forEach((ev) =>
    btn.addEventListener(ev, (e) => e.stopPropagation())
  );
  btn.onclick = () => {
    if (anim) { btn.classList.remove("gulp"); btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop"); }
    openPanel(!isOpen());
    btn.blur();
  };
  xBtn.onclick = () => openPanel(false);
  gearBtn.onclick = () => setDrawer(!showSettings);
  scrim.onclick = () => { setDrawer(false); setLibrary(false); };
  sheetClose.onclick = () => setDrawer(false);
  tabBtns.forEach((b) => (b.onclick = () => {
    const ni = ["summary", "analyze", "qa", "text"].indexOf(b.dataset.tab);
    swapDir = ni >= tabIdx ? "fwd" : "back";
    tabIdx = ni;
    tab = b.dataset.tab;
    swapAnim = true;
    render();
  }));

  // Interfeys o'lchamini qo'lda o'zgartirish: burchak (grip) va yon/yuqori chetlardan (edgeX, edgeY) erkin tortish
  const bindPanelResize = (handleEl, axis) => {
    handleEl.addEventListener("dblclick", () => {
      panelW = 0; panelH = 0;
      applyPanelSize();
      save({ panelW: 0, panelH: 0 });
      settingsUI && settingsUI.sync();
    });
    handleEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const r = panel.getBoundingClientRect();
      const st = { x: e.clientX, y: e.clientY, w: r.width, h: r.height };
      const fromRight = placement === "classic" || placement === "br" || placement === "tr";
      const fromBottom = placement === "classic" || placement === "br" || placement === "bl";
      try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
      panel.classList.add("resizing");
      sizeBadge.classList.add("show");
      const move = (ev) => {
        const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
        if (axis === "both" || axis === "x") {
          panelW = Math.round(clamp(st.w + (fromRight ? -dx : dx), PANEL_MIN.w, Math.max(PANEL_MIN.w, innerWidth - 24)));
        }
        if (axis === "both" || axis === "y") {
          panelH = Math.round(clamp(st.h + (fromBottom ? -dy : dy), PANEL_MIN.h, Math.max(PANEL_MIN.h, innerHeight - 28)));
        }
        applyPanelSize();
        sizeBadge.textContent = `${panelW || PANEL_DEF.w} × ${panelH || PANEL_DEF.h}`;
      };
      const up = () => {
        sizeBadge.classList.remove("show");
        handleEl.removeEventListener("pointermove", move);
        handleEl.removeEventListener("pointerup", up);
        handleEl.removeEventListener("pointercancel", up);
        panel.classList.remove("resizing");
        save({ panelW, panelH });
        settingsUI && settingsUI.sync();
      };
      handleEl.addEventListener("pointermove", move);
      handleEl.addEventListener("pointerup", up);
      handleEl.addEventListener("pointercancel", up);
    });
  };
  bindPanelResize(grip, "both");
  bindPanelResize(edgeX, "x");
  bindPanelResize(edgeY, "y");
  // O'lcham yoki ko'rinish o'zgarganda sirpanuvchi thumb'lar joyini qayta hisoblaydi
  new ResizeObserver(() => {
    if (!panel.classList.contains("open")) return;
    placeTabThumb(true);
    settingsUI && settingsUI.sync(true);
    if (sumBarCache) sumBarCache.ctl.sync(true);
    if (trBarCache) trBarCache.ctl.sync(true);
  }).observe(panel);

  // ---------- Video tezligi: tugmalar va suzuvchi tablo ----------
  const KEYDEF = {
    up: { c: "BracketRight", k: "]", m: 0 },
    down: { c: "BracketLeft", k: "[", m: 0 },
    preset: { c: "Backslash", k: "\\", m: 0 },
    normal: { c: "Equal", k: "=", m: 0 },
    fwd: { c: "Quote", k: "'", m: 0 },
    back: { c: "Semicolon", k: ";", m: 0 },
    loop: null,
    sub: { c: "KeyC", k: "C", m: 2 },
  };
  let spdStep = 0.1, spdPreset = 2, skipFwd = 2, skipBack = 2;
  let hudOn = true, hudMode = "full", hudPos = null, hudEditOpen = false; // hudMode: full | mini | pill
  let hudColor = "";
  let hudScale = 1, hudFs = 26, hudStyle = "glass", hudFont = "", hudXSign = "×", hudDec = ".";
  const HUD_STYLES = [["glass", "hsGlass"], ["light", "hsLight"], ["solid", "hsSolid"], ["text", "hsText"], ["neon", "hsNeon"]];
  let keys = JSON.parse(JSON.stringify(KEYDEF));
  let capturing = null; // hozir tugma biriktirilayotgan amal

  const round2 = (v) => Math.round(v * 100) / 100;
  const fmtRate = (r) => String(+round2(r).toFixed(2));
  const curRate = () => { const v = getVideoEl(); return v ? v.playbackRate : 1; };

  // Video ustida qisqa vaqt ko'rinadigan "toast" (YouTube'ning o'ziniki kabi)
  toast = el("div");
  toast.id = "yta-toast";
  let toastT = 0;
  // Son + "×" alohida spanlarda: bir xil shrift, to'g'ri o'lcham va vertikal tekislash
  function setRateNode(node, r) {
    const n = fmtRate(r).replace(".", hudDec);
    let a = node.querySelector(".yta-n"), x = node.querySelector(".yta-xm");
    if (!a || !x) {
      node.replaceChildren();
      a = el("span", "yta-n");
      x = el("span", "yta-xm");
      node.append(a, x);
    }
    if (a.textContent !== n) {
      a.textContent = n;
      if (anim) { node.classList.remove("tick"); void node.offsetWidth; node.classList.add("tick"); }
    }
    x.textContent = hudXSign;
    x.dataset.s = hudXSign === "×" ? "m" : "x";
  }
  const rateStr = (r) => fmtRate(r).replace(".", hudDec) + hudXSign;
  // Toast kadrga birlashtirib chiziladi: tez-tez bosilganda (ushlab turish, 600 ta bosish) majburiy qayta hisoblash yo'q
  let toastReq = null, toastRaf = 0;
  function showToast(text, kind, rate) {
    if (!getVideoEl()) return;
    toastReq = { text, kind, rate };
    if (!toastRaf) toastRaf = requestAnimationFrame(() => { toastRaf = 0; paintToast(toastReq); });
  }
  function paintToast({ text, kind, rate }) {
    if (!getVideoEl()) return;
    placeHud();
    if (rate !== undefined) setRateNode(toast, rate);
    else toast.textContent = text;
    toast.dataset.kind = kind || "rate";
    if (!toast.classList.contains("show")) toast.classList.add("show");
    else if (anim) { toast.classList.remove("show"); void toast.offsetWidth; toast.classList.add("show"); } // faqat allaqachon ko'rinib turgan bo'lsa, animatsiya qayta boshlanadi
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove("show"), 900);
  }
  // Kanal bo'yicha tezlikni eslab qolish
  function currentChannelKey() {
    const a = document.querySelector("ytd-video-owner-renderer #channel-name a, #owner #channel-name a, ytd-reel-player-header-renderer #channel-name a");
    const raw = (a && (a.getAttribute("href") || a.textContent)) || (videoMeta && videoMeta.author) || "";
    return raw.trim().toLowerCase().slice(0, 80);
  }
  let chSaveT = 0;
  function rememberChannelSpeed(r) {
    if (!chSpeedOn) return;
    const ch = currentChannelKey();
    if (!ch) return;
    const next = { ...chSpeeds };
    delete next[ch];
    next[ch] = r;
    const ks = Object.keys(next);
    if (ks.length > 100) ks.slice(0, ks.length - 100).forEach((k) => delete next[k]);
    chSpeeds = next;
    clearTimeout(chSaveT);
    chSaveT = setTimeout(() => save({ chSpeeds }), 400);
  }
  let appliedChVid = "";
  function applyChannelSpeed() {
    if (!chSpeedOn) return;
    const vid = getVideoId();
    if (!vid || appliedChVid === vid) return;
    const ch = currentChannelKey();
    const v = getVideoEl();
    if (!ch || !v) return;
    appliedChVid = vid;
    const saved = chSpeeds[ch];
    if (typeof saved === "number" && isFinite(saved) && Math.abs(v.playbackRate - saved) > 0.005) {
      setRate(saved, false, false, true);
    }
  }
  // Buyruq (tugma) ham, tablo (qo'lda) ham BIR xil yo'ldan o'tadi: setRate. "Asosiy tezlik" (baseRate) har qo'lda/buyruq o'zgarishida yangilanadi,
  // "doimiy tezlik" esa vaqtinchalik (bosilganda yoqiladi, qayta bosilsa asosiy tezlikka qaytadi).
  let baseRate = 1, desiredRate = null, desiredVid = "", wasAd = false;
  let lastSet = { r: 0, t: 0 }, enforceN = 0;
  function applyRateToVideo(v, nr) {
    try { v.defaultPlaybackRate = nr; } catch (_) {}
    try { v.playbackRate = nr; } catch (_) {}
  }
  function setRate(r, quiet, isPreset, skipChSave) {
    const v = getVideoEl();
    if (!v) return;
    const nr = clamp(round2(r), 0.1, 16);
    lastSet = { r: nr, t: Date.now() };
    enforceN = 0;
    desiredRate = nr;
    desiredVid = getVideoId() || "";
    applyRateToVideo(v, nr);
    if (!isPreset) {
      baseRate = nr;
      if (!skipChSave) rememberChannelSpeed(nr);
    }
    if (!quiet) showToast(null, "rate", nr);
    refreshRate();
  }
  // Yengil yangilash (raqam, slayder, belgilar): har tugma bosilganda; og'ir updateHud faqat sozlama o'zgarganda/davriy
  let rateRaf = 0;
  let hudRangeActive = false;
  function refreshRate() {
    if (rateRaf) return;
    rateRaf = requestAnimationFrame(() => { rateRaf = 0; paintRate(); });
  }
  function paintRate() {
    if (!hud.classList.contains("show")) { if (hudOn) updateHud(); return; }
    const r = curRate();
    if (hudVal.isConnected) setRateNode(hudVal, r);
    const rr = clamp(r, 0.25, 4);
    if (!hudRangeActive && hudRange.value !== String(rr)) hudRange.value = String(rr);
    hudRange.style.setProperty("--p", ((rr - 0.25) / 3.75) * 100 + "%");
    hNorm.b.classList.toggle("cur", Math.abs(r - 1) < 0.005);
    hPre.b.classList.toggle("cur", Math.abs(r - spdPreset) < 0.005);
  }
  // "×" raqamning vertikal markaziga, "x" harfi esa raqam bilan bir baselinega tushadi (shriftga qarab canvas orqali o'lchanadi)
  const signCache = new Map();
  function alignSign() {
    const src = hudVal.isConnected ? hudVal : hud.querySelector(".yta-hud-box");
    const fam = getComputedStyle(src).fontFamily;
    const key = fam + "|" + hudXSign;
    let dy = signCache.get(key);
    if (dy === undefined) {
      dy = 0;
      if (hudXSign === "×") {
        try {
          const cx = document.createElement("canvas").getContext("2d");
          cx.font = `700 100px ${fam}`;
          const d = cx.measureText("0123456789");
          cx.font = `700 80px ${fam}`;
          const x = cx.measureText("×");
          dy = ((d.actualBoundingBoxAscent - d.actualBoundingBoxDescent) / 2 - (x.actualBoundingBoxAscent - x.actualBoundingBoxDescent) / 2) / 80;
        } catch (_) { dy = 0.08; }
      }
      signCache.set(key, dy);
    }
    hud.style.setProperty("--xdy", dy.toFixed(3));
    toast.style.setProperty("--xdy", dy.toFixed(3));
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => { signCache.clear(); alignSign(); });
  function skipBy(sec) {
    const v = getVideoEl();
    if (!v) return;
    const cur = isFinite(v.currentTime) ? v.currentTime : 0;
    let maxT = isFinite(v.duration) ? v.duration : Infinity;
    if (!isFinite(maxT) && v.seekable && v.seekable.length) {
      try { maxT = v.seekable.end(v.seekable.length - 1); } catch (_) {}
    }
    try { v.currentTime = clamp(cur + sec, 0, maxT); } catch (_) { return; }
    showToast((sec > 0 ? "+" : "−") + fmtRate(Math.abs(sec)) + " s", sec > 0 ? "fwd" : "back");
  }
  // A-B takrorlash (Loop): 1-bosish A, 2-bosish B va yoqish, 3-bosish o'chirish
  function clearLoop(quiet) {
    loopA = null; loopB = null;
    if (!quiet) showToast(t("loopOff"), "back");
    updateHud();
  }
  function toggleLoop() {
    const v = getVideoEl();
    if (!v) return;
    if (loopA === null) {
      loopA = v.currentTime;
      showToast(`A: ${fmt(loopA)}`, "fwd");
    } else if (loopB === null) {
      let a = loopA, b = v.currentTime;
      if (Math.abs(b - a) < 0.5) { clearLoop(); return; }
      if (b < a) { [a, b] = [b, a]; }
      loopA = a; loopB = b;
      v.currentTime = loopA;
      showToast(`A–B: ${fmt(loopA)}–${fmt(loopB)}`, "fwd");
    } else {
      clearLoop();
      return;
    }
    updateHud();
  }
  const ACTIONS = {
    up: () => setRate(curRate() + spdStep),
    down: () => setRate(curRate() - spdStep),
    preset: () => {
      // Doimiy tezlik almashinuvchi: birinchi bosish -> shu tezlik, qayta bosish -> oldingi (asosiy) tezlikka qaytish
      const r = curRate();
      if (Math.abs(r - spdPreset) < 0.005) setRate(Math.abs(baseRate - spdPreset) < 0.005 ? 1 : baseRate);
      else { baseRate = r; setRate(spdPreset, false, true); }
    },
    normal: () => setRate(1),
    fwd: () => skipBy(skipFwd),
    back: () => skipBy(-skipBack),
    loop: () => toggleLoop(),
    sub: () => toggleSubtitles(),
  };

  // Tugma birikmalari: e.code bo'yicha (klaviatura tilidan mustaqil) + modifikatorlar
  const MOD_CODES = new Set(["ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "AltLeft", "AltRight", "MetaLeft", "MetaRight"]);
  const modMask = (e) => (e.ctrlKey ? 1 : 0) | (e.altKey ? 2 : 0) | (e.shiftKey ? 4 : 0) | (e.metaKey ? 8 : 0);
  const keyLabel = (e) => ({ " ": "Space", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓" }[e.key] || (e.key.length === 1 ? e.key.toUpperCase() : e.key));
  const fmtKey = (b) => (b ? (b.m & 1 ? "Ctrl+" : "") + (b.m & 2 ? "Alt+" : "") + (b.m & 4 ? "Shift+" : "") + (b.m & 8 ? "⌘+" : "") + b.k : "");
  const NON_TEXT_INPUTS = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image", "hidden"]);
  const isTypingTarget = (e) => {
    const t0 = (e.composedPath && e.composedPath()[0]) || e.target;
    if (!t0 || t0.nodeType !== 1) return false;
    if (t0.isContentEditable) return true;
    const tag = (t0.tagName || "").toUpperCase();
    if (tag === "TEXTAREA" || tag === "SELECT") return true;
    if (tag === "INPUT") {
      const itype = String(t0.type || "text").toLowerCase();
      return !NON_TEXT_INPUTS.has(itype);
    }
    return false;
  };
  function startCapture(name) { capturing = name; settingsUI && settingsUI.sync(); }
  function endCapture() { capturing = null; settingsUI && settingsUI.sync(); updateHud(); }
  function handleCapture(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (MOD_CODES.has(e.code)) return; // faqat modifikator: asosiy tugmani kutamiz
    const name = capturing;
    if (e.code === "Escape") return endCapture();
    if (e.code === "Backspace" || e.code === "Delete") keys[name] = null;
    else {
      const b = { c: e.code, k: keyLabel(e), m: modMask(e) };
      // Bir tugma ikki amalda bo'lmasin: eskisidan olib tashlanadi
      Object.keys(keys).forEach((n) => { if (n !== name && keys[n] && keys[n].c === b.c && keys[n].m === b.m) keys[n] = null; });
      keys[name] = b;
    }
    save({ keys });
    endCapture();
  }
  // Capture fazasida: YouTube va panel inputlari to'xtatib qo'ymasidan OLDIN ishlaydi
  window.addEventListener("keydown", (e) => {
    // Global panel & command palette shortcuts (Alt+Y, Alt+K) — har qanday fokus holatida ishlaydi
    if (!capturing && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      if (e.code === "KeyY") {
        e.preventDefault();
        e.stopImmediatePropagation();
        openPanel(!isOpen());
        return;
      }
      if (e.code === "KeyK") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!isOpen()) openPanel(true).then(() => setCmdPalette(true));
        else setCmdPalette(!cmdOpen);
        return;
      }
    }
    if (capturing) return handleCapture(e);
    if (e.isComposing || isTypingTarget(e)) return;
    const v = getVideoEl();
    if (!v) return;
    const m = modMask(e);
    for (const name of Object.keys(ACTIONS)) {
      const b = keys[name];
      if (b && b.c === e.code && b.m === m) {
        e.preventDefault();
        e.stopImmediatePropagation();
        ACTIONS[name]();
        return;
      }
    }
  }, true);
  document.addEventListener("pointerdown", (e) => {
    if (capturing && !(e.target.closest && e.target.closest(".yta-keycap"))) endCapture();
  }, true);

  // Suzuvchi tezlik tabloi
  function numField(get, set, o) {
    const w = el("label", "yta-num");
    const inp = el("input");
    inp.type = "number"; inp.min = String(o.min); inp.max = String(o.max); inp.step = String(o.step);
    const sync = () => { if (document.activeElement !== inp) inp.value = String(+get().toFixed(2)); };
    inp.onchange = () => {
      const v = parseFloat(inp.value);
      if (isFinite(v)) set(clamp(v, o.min, o.max));
      sync();
      updateHud();
    };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") inp.blur(); };
    w.append(inp);
    if (o.unit) w.append(el("span", null, o.unit));
    return { node: w, sync };
  }
  // Bosib turilsa takrorlanadi (tez sozlash); window pointerup/cancel bilan 100% sizishsiz to'xtaydi
  function holdable(b, fn) {
    let t1 = 0, t2 = 0, active = false;
    const stop = () => {
      if (!active && !t1 && !t2) return;
      active = false;
      clearTimeout(t1); clearInterval(t2); t1 = t2 = 0;
      window.removeEventListener("pointerup", stop, true);
      window.removeEventListener("pointercancel", stop, true);
      window.removeEventListener("blur", stop);
    };
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      fn();
      stop();
      active = true;
      window.addEventListener("pointerup", stop, true);
      window.addEventListener("pointercancel", stop, true);
      window.addEventListener("blur", stop);
      t1 = setTimeout(() => { if (active) t2 = setInterval(fn, 85); }, 380);
    });
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => b.addEventListener(ev, stop));
    b.onclick = (e) => { if (e.detail === 0) fn(); };
  }
  function hb(ico, onClick, label, hold) {
    const b = el("button", "yta-hb");
    b.type = "button";
    if (ico) b.append(icon(ico, 16));
    const lab = el("span", "yta-hbl", label || "");
    const kb = el("kbd");
    b.append(lab, kb);
    if (hold) holdable(b, onClick);
    else b.onclick = onClick;
    return { b, lab, kb };
  }
  hud = el("div");
  hud.id = "yta-hud";
  const hudBox = el("div", "yta-hud-box");
  const hudDrag = el("div", "yta-hud-drag");
  hudDrag.append(icon("dots", 14));
  const hudVal = el("button", "yta-hud-val");
  hudVal.type = "button";
  const hib = (ico, onClick, cls, hold) => {
    const b = el("button", "yta-hib" + (cls ? " " + cls : ""));
    b.type = "button";
    b.append(icon(ico, 14));
    if (hold) holdable(b, onClick);
    else b.onclick = onClick;
    return b;
  };
  const hudStDown = hib("minus", () => ACTIONS.down(), "st", true);
  const hudStUp = hib("plus", () => ACTIONS.up(), "st", true);
  const hudLoopBtn = hib("repeat", () => toggleLoop(), "lp");
  const hudEditBtn = hib("pencil", () => { hudEditOpen = !hudEditOpen; updateHud(); }, "ed");
  const hudModeBtn = hib("shrink", () => {
    hudMode = hudMode === "full" ? "mini" : hudMode === "mini" ? "pill" : "full";
    save({ hudMode });
    updateHud();
    settingsUI && settingsUI.sync();
  });
  const hudCloseBtn = hib("x", () => { hudOn = false; save({ hudOn }); updateHud(); settingsUI && settingsUI.sync(); });
  const hudHead = el("div", "yta-hud-head");
  hudHead.append(hudDrag, hudVal, el("span", "yta-grow"), hudStDown, hudStUp, hudLoopBtn, hudEditBtn, hudModeBtn, hudCloseBtn);
  const hudRange = el("input", "yta-hud-range");
  hudRange.type = "range"; hudRange.min = "0.25"; hudRange.max = "4"; hudRange.step = "0.05";
  hudRange.addEventListener("pointerdown", () => { hudRangeActive = true; });
  const endRange = () => { hudRangeActive = false; try { hudRange.blur(); } catch (_) {} };
  hudRange.addEventListener("pointerup", endRange);
  hudRange.addEventListener("pointercancel", endRange);
  hudRange.addEventListener("change", endRange);
  hudRange.oninput = () => setRate(parseFloat(hudRange.value), true);
  const hDown = hb("minus", ACTIONS.down, "", true), hUp = hb("plus", ACTIONS.up, "", true);
  const hudRow1 = el("div", "yta-hud-row");
  hudRow1.append(hDown.b, hudRange, hUp.b);
  const hBack = hb("rew", ACTIONS.back), hNorm = hb(null, ACTIONS.normal), hPre = hb(null, ACTIONS.preset), hFwd = hb("fwd", ACTIONS.fwd);
  const hudRow2 = el("div", "yta-hud-row act");
  hudRow2.append(hBack.b, hNorm.b, hPre.b, hFwd.b);
  const hudLoopBar = el("div", "yta-hud-loop");
  const hudLoopTxt = el("span", "yta-hud-looptxt");
  const hudLoopX = hib("x", () => clearLoop(), "lpx");
  hudLoopBar.append(icon("repeat", 12), hudLoopTxt, hudLoopX);
  const hudFields = [
    ["spStep", numField(() => spdStep, (v) => { spdStep = v; save({ spdStep }); }, { min: 0.01, max: 2, step: 0.01 })],
    ["spPreset", numField(() => spdPreset, (v) => { spdPreset = v; save({ spdPreset }); }, { min: 0.1, max: 16, step: 0.05, unit: "×" })],
    ["spBack", numField(() => skipBack, (v) => { skipBack = v; save({ skipBack }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })],
    ["spFwd", numField(() => skipFwd, (v) => { skipFwd = v; save({ skipFwd }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })],
  ];
  const hudEdit = el("div", "yta-collapse");
  const hudEditIn = el("div", "yta-hud-edit");
  hudFields.forEach(([key, f]) => { const c = el("div", "yta-hud-f"); c.append(el("span", null, ""), f.node); c.dataset.k = key; hudEditIn.append(c); });
  hudEdit.append(hudEditIn);
  const hudRs = el("div", "yta-hud-rs");
  hudRs.append(icon("grip", 12));
  hudBox.append(hudHead, hudRow1, hudRow2, hudLoopBar, hudEdit, hudRs);
  hud.append(hudBox);
  document.documentElement.append(hud, toast);

  // Tablo YT Assistant ikonkasi kabi videoning o'zida (#movie_player ichida) turadi va burchakka biriktiriladi:
  // pleyer o'lchami, teatr/to'liq ekran rejimi o'zgarganda ham joyida qoladi.
  const HUD_CORNERS = ["tl", "tr", "bl", "br"];
  const hudPresetPos = (a) => ({ a, x: 14, y: a[0] === "b" ? 72 : 14 }); // pastda boshqaruv paneli ustida
  const defaultHudPos = () => hudPresetPos(placement === "tl" ? "tr" : "tl");
  const hudPosOrDef = () => hudPos || defaultHudPos();
  function placeHud() {
    const player = getActivePlayerHost();
    const host = player || document.fullscreenElement || document.documentElement;
    const where = player ? "player" : "page";
    hud.dataset.where = where;
    toast.dataset.where = where;
    if (hud.parentElement !== host) host.append(hud);
    if (toast.parentElement !== host) host.append(toast);
  }
  function applyHudPos() {
    const p = hudPosOrDef();
    const a = HUD_CORNERS.includes(p.a) ? p.a : "tl";
    const st = hud.style;
    st.left = st.right = st.top = st.bottom = "auto";
    st[a[1] === "l" ? "left" : "right"] = Math.max(0, p.x) + "px";
    st[a[0] === "t" ? "top" : "bottom"] = Math.max(0, p.y) + "px";
  }
  // Tablo pleyer chegarasidan chiqib ketmasligi uchun (kichik pleyer, teatr rejimi)
  function clampHud() {
    const host = hud.parentElement;
    if (!host || host === document.documentElement || !hud.classList.contains("show")) return;
    const pr = host.getBoundingClientRect(), hr = hud.getBoundingClientRect();
    if (!pr.width || !hr.width) return;
    const p = { ...hudPosOrDef() };
    const over = (side, v) => Math.max(0, v);
    const dx = p.a[1] === "l" ? hr.right - pr.right : pr.left - hr.left;
    const dy = p.a[0] === "t" ? hr.bottom - pr.bottom : pr.top - hr.top;
    if (dx > 0 || dy > 0) {
      p.x = Math.max(0, p.x - over("x", dx));
      p.y = Math.max(0, p.y - over("y", dy));
      const st = hud.style;
      st[p.a[1] === "l" ? "left" : "right"] = p.x + "px";
      st[p.a[0] === "t" ? "top" : "bottom"] = p.y + "px";
    }
  }
  // Tablo ko'rinishi: dizayn, o'lcham, shrift (sozlamalarda o'zgaradi)
  function applyHudLook() {
    hud.dataset.hs = hudStyle;
    hud.dataset.mode = hudMode;
    hud.style.setProperty("--hs", String(hudScale));
    hud.style.setProperty("--hfs", hudFs + "px");
    // Panel rangi: ajratish rangi (+ dizaynga mos fon); "Avto" bo'lsa asosiy ranglarga ergashadi
    const X = hudColor ? accentHex(hudColor) : "";
    const hs = hud.style;
    ["--hbg", "--hfg"].forEach((k) => hs.removeProperty(k));
    hs.setProperty("--accent", X || panel.style.getPropertyValue("--accent") || ACCENTS.purple);
    if (X) {
      if (hudStyle === "glass") hs.setProperty("--hbg", `color-mix(in srgb, ${X} 34%, rgba(18, 18, 26, .82))`);
      else if (hudStyle === "light") hs.setProperty("--hbg", `color-mix(in srgb, ${X} 16%, rgba(255, 255, 255, .92))`);
      else if (hudStyle === "solid") { hs.setProperty("--hbg", X); hs.setProperty("--hfg", lumOf(X) > 0.55 ? "#111" : "#fff"); }
      else if (hudStyle === "text") hs.setProperty("--hfg", X);
    }
    alignSign();
    const f = hudFont && FONTS[hudFont];
    if (f) { if (f.web) ensureWebFont(hudFont); hud.style.setProperty("--hf", f.stack); toast.style.setProperty("--hf", f.stack); }
    else { hud.style.removeProperty("--hf"); toast.style.removeProperty("--hf"); }
  }
  function updateHud() {
    if (hud.classList.contains("dragging") || hud.classList.contains("resizing")) return;
    hud.dataset.theme = effTheme();
    applyHudLook();
    placeHud();
    // Zaxira: tahrir maydoni yo'qolib qolsa, raqam tugmasini qaytaramiz
    if (!hudVal.isConnected && !hud.querySelector(".yta-hud-in")) hudHead.insertBefore(hudVal, hudDrag.nextSibling);
    const v = getVideoEl();
    const show = hudOn && !!v && (!!getVideoId() || isVisibleEl(v));
    hud.classList.toggle("show", show);
    hud.classList.toggle("editing", hudEditOpen);
    hudEdit.classList.toggle("shut", !hudEditOpen || hudMode !== "full");
    hudEditBtn.classList.toggle("on", hudEditOpen);
    hudModeBtn.title = hudMode === "full" ? t("hmMini") : hudMode === "mini" ? t("hmPill") : t("hmFull");
    hudCloseBtn.title = t("hudHide"); hudEditBtn.title = t("hudEdit");
    hudStDown.title = t("spDown"); hudStUp.title = t("spUp");
    hudLoopBtn.title = t("loopTip") + (keys.loop ? ` (${fmtKey(keys.loop)})` : "");
    hudLoopBtn.classList.toggle("on", loopA !== null);
    hudLoopBar.classList.toggle("show", loopA !== null && hudMode !== "pill");
    if (loopA !== null) hudLoopTxt.textContent = loopB !== null ? `A ${fmt(loopA)} ⇄ B ${fmt(loopB)}` : `A ${fmt(loopA)} → B…`;
    if (!show) return;
    const r = curRate();
    if (hudVal.isConnected) setRateNode(hudVal, r);
    const rr = clamp(r, 0.25, 4);
    if (!hudRangeActive) hudRange.value = String(rr);
    hudRange.style.setProperty("--p", ((rr - 0.25) / 3.75) * 100 + "%");
    hDown.b.title = t("spDown") + (keys.down ? ` (${fmtKey(keys.down)})` : "");
    hUp.b.title = t("spUp") + (keys.up ? ` (${fmtKey(keys.up)})` : "");
    hBack.b.title = t("spBack") + (keys.back ? ` (${fmtKey(keys.back)})` : "");
    hFwd.b.title = t("spFwd") + (keys.fwd ? ` (${fmtKey(keys.fwd)})` : "");
    hNorm.b.title = t("hudNormal") + (keys.normal ? ` (${fmtKey(keys.normal)})` : "");
    hPre.b.title = t("spPreset") + (keys.preset ? ` (${fmtKey(keys.preset)})` : "");
    hBack.lab.textContent = "−" + fmtRate(skipBack) + "s";
    hFwd.lab.textContent = "+" + fmtRate(skipFwd) + "s";
    hNorm.lab.textContent = rateStr(1);
    hPre.lab.textContent = rateStr(spdPreset);
    [[hBack, "back"], [hFwd, "fwd"], [hNorm, "normal"], [hPre, "preset"]].forEach(([h, n]) => { h.kb.textContent = keys[n] ? fmtKey(keys[n]) : ""; });
    hNorm.b.classList.toggle("cur", Math.abs(r - 1) < 0.005);
    hPre.b.classList.toggle("cur", Math.abs(r - spdPreset) < 0.005);
    hudFields.forEach(([key, f]) => { f.sync(); hudEditIn.querySelector(`[data-k="${key}"] > span`).textContent = t(key); });
    applyHudPos();
    clampHud();
  }
  // Yengil 1-soniyalik nazorat: sudrash/slayder/tugma bosishiga xalaqit bermaydi, faqat uzilgan DOM va reklamadan keyingi tezlikni tiklaydi
  function syncHudTick() {
    if (hud.classList.contains("dragging") || hud.classList.contains("resizing")) return;
    if (!btn.isConnected || (placement !== "classic" && btn.dataset.where !== "player")) placeButton();
    const v = getVideoEl();
    const show = hudOn && !!v && (!!getVideoId() || isVisibleEl(v));
    const wasShown = hud.classList.contains("show");
    if (!hud.isConnected || (show && !wasShown) || (!show && wasShown)) {
      updateHud();
    } else if (show) {
      const player = getActivePlayerHost();
      const targetHost = player || document.fullscreenElement || document.documentElement;
      if (hud.parentElement !== targetHost) placeHud();
      if (hud.dataset.mode !== hudMode) hud.dataset.mode = hudMode;
      paintRate();
    }
    // Reklama tugagandan so'ng foydalanuvchi tanlagan tezlikni avtomatik tiklash
    const adNow = isAdPlaying();
    if (wasAd && !adNow && v && desiredRate != null && (!desiredVid || desiredVid === (getVideoId() || ""))) {
      if (Math.abs(v.playbackRate - desiredRate) > 0.005) {
        lastSet = { r: desiredRate, t: Date.now() };
        enforceN = 0;
        applyRateToVideo(v, desiredRate);
        refreshRate();
      }
    }
    wasAd = adNow;
  }
  // Tezlik qiymatiga bosib, aniq son kiritish
  let hudDragged = false;
  hudVal.onclick = () => {
    if (hudDragged) { hudDragged = false; return; }
    const inp = el("input", "yta-hud-in");
    inp.type = "number"; inp.min = "0.1"; inp.max = "16"; inp.step = "0.05";
    inp.value = String(+curRate().toFixed(2));
    let closed = false;
    const end = (apply) => {
      if (closed) return;
      closed = true;
      if (apply) { const v = parseFloat(inp.value); if (isFinite(v)) setRate(v); }
      inp.replaceWith(hudVal);
      updateHud();
    };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") end(true); else if (e.key === "Escape") end(false); };
    inp.onblur = () => end(true);
    hudVal.replaceWith(inp);
    if (!inp.getClientRects().length) { end(false); return; } // ko'rinmasa, tahrirga kirmaymiz (bo'sh tablo bo'lib qolmasin)
    inp.focus();
    inp.select();
  };
  let hudScaleSaveT = 0;
  hud.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (e.ctrlKey) { // Ctrl + g'ildirak: tablo o'lchami
      hudScale = round2(clamp(hudScale * (e.deltaY < 0 ? 1.06 : 0.94), 0.6, 2.4));
      applyHudLook();
      clearTimeout(hudScaleSaveT);
      hudScaleSaveT = setTimeout(() => { save({ hudScale }); settingsUI && settingsUI.sync(); }, 300);
      return;
    }
    (e.deltaY < 0 ? ACTIONS.up : ACTIONS.down)();
  }, { passive: false });
  // Sudrash: to'liq/ixcham rejimda sarlavhaning bo'sh joyidan, "faqat tezlik" rejimida butun tabloni ushlab
  hudBox.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const tg = e.target;
    if (tg.closest && tg.closest(".yta-hud-rs")) return;
    const pill = hudMode === "pill";
    const free = tg.closest && tg.closest(".yta-hud-head") && !tg.closest("button, input");
    if (!pill && !free) return;
    if (!(tg.closest && tg.closest("button, input"))) e.preventDefault();
    const r = hud.getBoundingClientRect();
    const off = { x: e.clientX - r.left, y: e.clientY - r.top }, start = { x: e.clientX, y: e.clientY };
    let active = false;
    const move = (ev) => {
      if (!active) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4) return;
        active = true;
        hudDragged = true;
        hud.classList.add("dragging");
      }
      const host = hud.parentElement;
      const pr = !host || host === document.documentElement ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight } : host.getBoundingClientRect();
      const left = clamp(ev.clientX - off.x, pr.left, Math.max(pr.left, pr.right - r.width));
      const top = clamp(ev.clientY - off.y, pr.top, Math.max(pr.top, pr.bottom - r.height));
      const a = (top + r.height / 2 - pr.top < pr.height / 2 ? "t" : "b") + (left + r.width / 2 - pr.left < pr.width / 2 ? "l" : "r");
      hudPos = {
        a,
        x: Math.round(a[1] === "l" ? left - pr.left : pr.right - (left + r.width)),
        y: Math.round(a[0] === "t" ? top - pr.top : pr.bottom - (top + r.height)),
      };
      applyHudPos();
    };
    const up = () => {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      hud.classList.remove("dragging");
      if (active) save({ hudPos });
      setTimeout(() => { hudDragged = false; }, 0);
    };
    // window + capture: tez harakatda ko'rsatkich tablodan chiqib ketsa ham, qo'yib yuborish tablo ustida "yutilib" qolsa ham ishlaydi
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
  });
  hudBox.addEventListener("dblclick", () => {
    if (hudMode !== "pill") return;
    hudMode = "full";
    save({ hudMode });
    updateHud();
    settingsUI && settingsUI.sync();
  });
  // Qo'lda o'lcham: burchakdagi tutqichni tortish
  hudRs.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const w0 = hudBox.getBoundingClientRect().width, s0 = hudScale, x0 = e.clientX;
    hudRs.setPointerCapture(e.pointerId);
    hud.classList.add("resizing");
    const move = (ev) => {
      hudScale = round2(clamp((s0 * (w0 + (ev.clientX - x0))) / w0, 0.6, 2.4));
      applyHudLook();
    };
    const up = () => {
      hudRs.removeEventListener("pointermove", move);
      hudRs.removeEventListener("pointerup", up);
      hudRs.removeEventListener("pointercancel", up);
      hud.classList.remove("resizing");
      save({ hudScale });
      settingsUI && settingsUI.sync();
    };
    hudRs.addEventListener("pointermove", move);
    hudRs.addEventListener("pointerup", up);
    hudRs.addEventListener("pointercancel", up);
  });
  hudRs.addEventListener("dblclick", (e) => { e.stopPropagation(); hudScale = 1; applyHudLook(); save({ hudScale }); settingsUI && settingsUI.sync(); });
  // Tablo ustidagi bosishlar YouTube pleyeriga o'tib ketmasin
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup", "wheel", "contextmenu"].forEach((ev) =>
    hud.addEventListener(ev, (e) => e.stopPropagation())
  );
  // Faqat yozish maydonlaridagi tugmalar YouTube'ga o'tmaydi; tugmalarga fokus berilmaydi, shuning uchun YouTube'ning o'z tugmalari (Space, strelkalar) ishlayveradi
  ["keydown", "keyup"].forEach((ev) => hud.addEventListener(ev, (e) => { if (e.target && e.target.tagName === "INPUT") e.stopPropagation(); }));
  hud.addEventListener("mousedown", (e) => { if (e.target.closest && e.target.closest("button")) e.preventDefault(); });
  // YouTube tezlikni o'zi qaytarib qo'ysa (video almashishi, reklama, sifat almashishi), tanlangan tezlik qayta qo'llanadi;
  // tashqaridan (YouTube tezlik menyusi) ongli o'zgargan bo'lsa, qabul qilinadi.
  document.addEventListener("ratechange", (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || v !== getVideoEl()) return;
    if (isAdPlaying()) return;
    if (lastSet.t && Date.now() - lastSet.t < 1500 && Math.abs(v.playbackRate - lastSet.r) > 0.001 && enforceN < 5) {
      enforceN++;
      applyRateToVideo(v, lastSet.r);
      return;
    }
    if (Date.now() - lastSet.t >= 1500) {
      desiredRate = v.playbackRate;
      desiredVid = getVideoId() || "";
      try { v.defaultPlaybackRate = v.playbackRate; } catch (_) {}
      if (Math.abs(v.playbackRate - spdPreset) > 0.005) baseRate = v.playbackRate;
    }
    refreshRate();
  }, true);
  // Video qayta boshlanganda / sifat almashganda / reklamadan qaytganda tezlik va HUD ni darhol sinxronlash
  ["playing", "loadeddata"].forEach((evName) => {
    document.addEventListener(evName, (e) => {
      const v = e.target;
      if (!(v instanceof HTMLVideoElement) || v !== getVideoEl()) return;
      const adNow = isAdPlaying();
      if (!adNow && desiredRate != null && (!desiredVid || desiredVid === (getVideoId() || "")) && Math.abs(v.playbackRate - desiredRate) > 0.005) {
        lastSet = { r: desiredRate, t: Date.now() };
        enforceN = 0;
        applyRateToVideo(v, desiredRate);
      }
      wasAd = adNow;
      refreshRate();
    }, true);
  });
  // Video ijro hodisasi: A-B loop, video ustidagi jonli subtitr va Matn tabini sinxronlash
  let lastSyncT = 0;
  document.addEventListener("timeupdate", (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || v !== getVideoEl()) return;
    if (loopA !== null && loopB !== null && v.currentTime >= loopB) {
      v.currentTime = loopA;
      return;
    }
    checkSponsorBlock(v);
    const now = Date.now();
    if (now - lastSyncT < 250) return;
    lastSyncT = now;
    if (capMode !== "off") updateCapOverlay();
    syncTranscriptLine();
    if (isOpen()) updateMiniTimeline();
  }, true);
  addEventListener("resize", () => { if (!hud.classList.contains("dragging")) applyHudPos(); });
  // Shorts va SPA o'tishlarida yt-navigate-finish chiqmay qolsa ham URL o'zgarishini va DOM uzilishini ushlaymiz
  setInterval(() => {
    if (document.hidden) return;
    if (location.href !== lastHref) {
      lastHref = location.href;
      onNavigate();
    }
    syncHudTick();
    applyChannelSpeed();
    if (capMode !== "off") updateCapOverlay();
  }, 1000);

  // YouTube SPA: video almashganda holatni tozalash
  function onNavigate() {
    lastHref = location.href;
    if (capturing) endCapture();
    const id = getVideoId();
    updateHud();
    setTimeout(updateHud, 900);
    setTimeout(placeButton, 700);
    setTimeout(placeButton, 2500);
    if (id === videoId) return;
    videoId = id;
    appliedChVid = "";
    desiredRate = null;
    desiredVid = "";
    wasAd = false;
    loadToken++;
    transcript = null; transcriptError = null; captionTracks = []; activeTrackIdx = -1; userScrolledUp = false; chat = [];
    isAiSub = false; subSource = ""; isMusicVid = false; aiSubBusy = false; aiSubErrMsg = ""; aiSubProgTxt = ""; lrcBusy = false; customLrcQuery = ""; presetsMenuOpen = false; moreMenuOpen = false;
    Object.keys(anStore).forEach((k) => delete anStore[k]);
    anLive = ""; anError = null; pending.analyze = 0; anToken++;
    if (anCancel) { anCancel.aborted = true; anCancel = null; }
    stopTts(false); stopVoiceInput(); closeWordPop(false);
    clearSbMarkers(); sbSegments = []; sbSkippedSet = new Set();
    if (id && sbOn) loadSponsorBlock(id);
    analysisText = null; analysisProg = null; qaStage = ""; renderedLen = 0; waitShown = false;
    videoMeta = null; trLang = "orig"; trPending = null; trError = null; trQuery = ""; lastCurRow = null;
    attachedFrames = []; commentsCache = null; pageInnertube = null;
    loopA = null; loopB = null;
    hideSelPop();
    if (capOverlay) capOverlay.classList.remove("show");
    if (capBar) capBar.classList.remove("show");
    Object.keys(trStore).forEach((k) => delete trStore[k]);
    Object.keys(sumStore).forEach((k) => delete sumStore[k]);
    summaryText = null; summaryError = null; draft = "";
    pending.summary = 0; pending.qa = 0; streamText = ""; summaryLive = ""; trStart = 0; qaToken++; sumToken++; trToken++;
    if (qaCancel) { qaCancel.aborted = true; qaCancel = null; }
    if (summaryCancel) { summaryCancel.aborted = true; summaryCancel = null; }
    activePorts.forEach((p) => { try { p.disconnect(); } catch (_) { /* yopilgan */ } });
    activePorts.clear();
    maybeStopTick();
    setTimeout(applyChannelSpeed, 900);
    setTimeout(applyChannelSpeed, 2200);
    if (panel.classList.contains("open")) {
      loadCached().then(() => {
        render();
        if (id) loadTranscript().then(() => { render(); ensureOverlayTranslation(); updateCapOverlay(); });
      });
    } else if (id && capMode !== "off") {
      loadTranscript().then(() => { ensureOverlayTranslation(); updateCapOverlay(); });
    }
  }
  document.addEventListener("yt-navigate-finish", onNavigate);
  videoId = getVideoId();

  // ---------- Sozlamalarni yuklash ----------
  const KEYS = ["uiLang", "theme", "placement", "iconOpacity", "useSearch", "useVision", "useComments", "capMode", "capLastMode", "capLang", "capPillOn", "capStyle", "capFs", "capFont", "capBold", "capColor", "capBgOp", "capBottom", "capMaxW", "capMaxLines", "capLookup", "sbOn", "sbAuto", "sbCats", "userStyle", "customPrompts", "chSpeedOn", "chSpeeds", "accent", "uiStyle", "appearance", "effectsMode", "motionMode", "fontSize", "perf", "answerMode", "fontFamily", "iconSize", "iconColor", "anim", "animLevel", "glowOn", "glowMode", "glowColor", "glowStyle", "glowLevel", "panelW", "panelH", "spdStep", "spdPreset", "skipFwd", "skipBack", "hudOn", "hudMode", "hudScale", "hudFs", "hudStyle", "hudFont", "hudXSign", "hudDec", "hudColor", "hudPos", "keys"];
  const curVals = () => ({ uiLang: lang, theme, placement, iconOpacity, useSearch, useVision, useComments, capMode, capLastMode, capLang, capPillOn, capStyle, capFs, capFont, capBold, capColor, capBgOp, capBottom, capMaxW, capMaxLines, capLookup, sbOn, sbAuto, sbCats, userStyle, customPrompts, chSpeedOn, chSpeeds, accent, uiStyle, appearance: { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode }, effectsMode, motionMode, fontSize, perf, answerMode, fontFamily, iconSize, iconColor, anim, animLevel, glowOn, glowMode, glowColor, glowStyle, glowLevel, panelW, panelH, spdStep, spdPreset, skipFwd, skipBack, hudOn, hudMode, hudScale, hudFs, hudStyle, hudFont, hudXSign, hudDec, hudColor, hudPos, keys });
  function applySettings(s) {
    if (LANGS.includes(s.uiLang)) lang = s.uiLang;
    if (["auto", "light", "dark"].includes(s.theme)) theme = s.theme;
    if (["classic", "tl", "tr", "bl", "br"].includes(s.placement)) placement = s.placement;
    if (typeof s.iconOpacity === "number") iconOpacity = clamp(s.iconOpacity, 20, 100);
    if (typeof s.useSearch === "boolean") useSearch = s.useSearch;
    if (typeof s.useVision === "boolean") useVision = s.useVision;
    if (typeof s.useComments === "boolean") useComments = s.useComments;
    if (["off", "orig", "tr", "bi", "karaoke"].includes(s.capMode)) capMode = s.capMode;
    if (["orig", "tr", "bi", "karaoke"].includes(s.capLastMode)) capLastMode = s.capLastMode;
    if (["auto", "orig", "uz", "ru", "en"].includes(s.capLang)) capLang = s.capLang;
    if (typeof s.capPillOn === "boolean") capPillOn = s.capPillOn;
    if (CAP_STYLES.some(([k]) => k === s.capStyle)) capStyle = s.capStyle;
    if (typeof s.capFs === "number" && isFinite(s.capFs)) capFs = Math.round(clamp(s.capFs, 13, 36));
    if (s.capFont === "" || FONTS[s.capFont]) capFont = s.capFont;
    if (typeof s.capBold === "boolean") capBold = s.capBold;
    if (typeof s.capColor === "string" && (CAP_COLORS[s.capColor] || isHex(s.capColor))) capColor = CAP_COLORS[s.capColor] || s.capColor;
    if (typeof s.capBgOp === "number" && isFinite(s.capBgOp)) capBgOp = Math.round(clamp(s.capBgOp, 0, 95));
    if (typeof s.capBottom === "number" && isFinite(s.capBottom)) capBottom = Math.round(clamp(s.capBottom, 4, 45));
    if (typeof s.capMaxW === "number" && isFinite(s.capMaxW)) capMaxW = Math.round(clamp(s.capMaxW, 45, 94));
    if ([0, 2, 3, 4].includes(Number(s.capMaxLines))) capMaxLines = Number(s.capMaxLines);
    if (typeof s.capLookup === "boolean") capLookup = s.capLookup;
    if (typeof s.sbOn === "boolean") sbOn = s.sbOn;
    if (typeof s.sbAuto === "boolean") sbAuto = s.sbAuto;
    if (Array.isArray(s.sbCats)) sbCats = s.sbCats.filter((x) => typeof x === "string");
    if (typeof s.userStyle === "string") userStyle = s.userStyle;
    if (Array.isArray(s.customPrompts)) {
      customPrompts = s.customPrompts.filter((p) => p && typeof p.label === "string" && typeof p.prompt === "string").slice(0, 20);
    }
    if (typeof s.chSpeedOn === "boolean") chSpeedOn = s.chSpeedOn;
    if (s.chSpeeds && typeof s.chSpeeds === "object" && !Array.isArray(s.chSpeeds)) chSpeeds = s.chSpeeds;
    if (s.accent === "preset" || ACCENTS[s.accent] || isHex(s.accent)) accent = s.accent;
    if (ICON_COLORS[s.iconColor] || isHex(s.iconColor)) iconColor = s.iconColor;
    if (["off", "soft", "full"].includes(s.animLevel)) { animLevel = s.animLevel; anim = animLevel !== "off"; }
    else if (typeof s.anim === "boolean") { anim = s.anim; animLevel = anim ? (animLevel === "off" ? "full" : animLevel) : "off"; }
    if (typeof s.glowOn === "boolean") glowOn = s.glowOn;
    if (["dynamic", "static"].includes(s.glowMode)) glowMode = s.glowMode;
    if (GLOW_COLORS[s.glowColor] || isHex(s.glowColor)) glowColor = s.glowColor;
    if (GLOW_STYLES.some(([k]) => k === s.glowStyle)) glowStyle = s.glowStyle;
    if (typeof s.glowLevel === "number") glowLevel = clamp(s.glowLevel, 10, 100);
    if (typeof s.panelW === "number") panelW = s.panelW ? clamp(s.panelW, PANEL_MIN.w, 1800) : 0;
    if (typeof s.panelH === "number") panelH = s.panelH ? clamp(s.panelH, PANEL_MIN.h, 1600) : 0;
    const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? clamp(v, lo, hi) : null);
    if (num(s.spdStep, 0.01, 2) !== null) spdStep = num(s.spdStep, 0.01, 2);
    if (num(s.spdPreset, 0.1, 16) !== null) spdPreset = num(s.spdPreset, 0.1, 16);
    if (num(s.skipFwd, 0.1, 600) !== null) skipFwd = num(s.skipFwd, 0.1, 600);
    if (num(s.skipBack, 0.1, 600) !== null) skipBack = num(s.skipBack, 0.1, 600);
    if (typeof s.hudOn === "boolean") hudOn = s.hudOn;
    if (["full", "mini", "pill"].includes(s.hudMode)) hudMode = s.hudMode;
    else if (s.hudMin === true && !s.hudMode) hudMode = "mini"; // eski sozlama
    if (num(s.hudScale, 0.6, 2.4) !== null) hudScale = num(s.hudScale, 0.6, 2.4);
    if (num(s.hudFs, 14, 80) !== null) hudFs = Math.round(num(s.hudFs, 14, 80));
    if (HUD_STYLES.some(([k]) => k === s.hudStyle)) hudStyle = s.hudStyle;
    if (s.hudFont === "" || FONTS[s.hudFont]) hudFont = s.hudFont;
    if (s.hudXSign === "×" || s.hudXSign === "x") hudXSign = s.hudXSign;
    if (s.hudDec === "." || s.hudDec === ",") hudDec = s.hudDec;
    if (s.hudColor === "" || ACCENTS[s.hudColor] || isHex(s.hudColor)) hudColor = s.hudColor;
    if (s.hudPos && typeof s.hudPos.x === "number" && typeof s.hudPos.y === "number") {
      hudPos = { a: HUD_CORNERS.includes(s.hudPos.a) ? s.hudPos.a : "tl", x: Math.max(0, s.hudPos.x), y: Math.max(0, s.hudPos.y) }; // eski (ekran) koordinatalari ham qabul qilinadi
    }
    if (s.keys && typeof s.keys === "object") {
      Object.keys(KEYDEF).forEach((n) => {
        const b = s.keys[n];
        if (b === null) keys[n] = null;
        else if (b && typeof b.c === "string" && typeof b.k === "string" && typeof b.m === "number") keys[n] = { c: b.c, k: b.k, m: b.m | 0 };
      });
    }
    if (s.appearance && typeof s.appearance === "object") {
      if (s.appearance.presetId) uiStyle = PRESET_API.resolvePresetId(s.appearance.presetId, uiStyle);
      if (["auto", "reduced"].includes(s.appearance.effects)) effectsMode = s.appearance.effects;
      if (["system", "reduced"].includes(s.appearance.motion)) motionMode = s.appearance.motion;
    }
    if (s.uiStyle && !(s.appearance && s.appearance.presetId)) {
      uiStyle = PRESET_API.resolvePresetId(s.uiStyle, uiStyle);
    }
    if (["auto", "reduced"].includes(s.effectsMode)) effectsMode = s.effectsMode;
    if (["system", "reduced"].includes(s.motionMode)) motionMode = s.motionMode;
    const am = { short: "fast", long: "broad" }[s.answerMode] || s.answerMode;
    if (MODES[am]) answerMode = am;
    if (FONTS[s.fontFamily]) fontFamily = s.fontFamily;
    if (typeof s.iconSize === "number") iconSize = clamp(s.iconSize, 22, 64);
    if (["s", "m", "l"].includes(s.fontSize)) fontSize = s.fontSize;
    if (PERF[s.perf]) perf = s.perf;
    applyTheme();
    applyOpacity();
    applyIconSize();
    applyPlacement();
    applyPanelSize();
    applyCapLook();
    updateHud();
  }
  applyTheme(); applyOpacity(); applyIconSize(); applyPlacement(); applyPanelSize(); applyCapLook();
  chrome.storage.local.get([...KEYS, "bookmarks", "videoIndex", "pinnedVideos"]).then((s) => {
    if (s.bookmarks && typeof s.bookmarks === "object") bookmarks = s.bookmarks;
    if (s.videoIndex && typeof s.videoIndex === "object") videoIndex = s.videoIndex;
    if (Array.isArray(s.pinnedVideos)) pinnedVideos = s.pinnedVideos.slice(0, 3);
    applySettings(s);
    if (panel.classList.contains("open")) render();
    setTimeout(applyChannelSpeed, 800);
    if (sbOn && getVideoId()) loadSponsorBlock(getVideoId());
    if (capMode !== "off" && getVideoId() && !transcript) {
      loadTranscript().then(() => { ensureOverlayTranslation(); updateCapOverlay(); });
    }
  });
  refreshKeyStatus();
  refreshQuickModels();
  chrome.storage.onChanged.addListener((ch) => { if (ch.apiKey || ch.altBase || ch.altKey || ch.altModel || ch.model || ch.fallbacks || ch.quickModel) { refreshKeyStatus(); refreshQuickModels(); } });
  // Faqat haqiqatan o'zgargan qiymatlar qo'llanadi: shu tabdagi saqlash qayta chizishga olib kelmaydi (sozlamalar joyida qoladi)
  const sameVal = (a, b) => a === b || (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));
  chrome.storage.onChanged.addListener((ch) => {
    const cur = curVals();
    const s = {};
    KEYS.forEach((k) => { if (ch[k] && !sameVal(ch[k].newValue, cur[k])) s[k] = ch[k].newValue; });
    if (!Object.keys(s).length) return;
    applySettings(s);
    if (!panel.classList.contains("open")) return;
    if ("uiLang" in s) { rebuildSettings(); render(); }
    else {
      settingsUI && settingsUI.sync();
      if ("answerMode" in s || "useSearch" in s || "useVision" in s || "useComments" in s || "capMode" in s) render();
    }
  });
  function applyUpdateNow(info) {
    const target = isUserscript()
      ? (info && info.userscriptUrl) || `https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js`
      : (info && info.zipUrl) || `https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip`;
    window.open(target, "_blank", "noopener");
  }
  function paintUpdateUI() {
    const info = updateState.info;
    const has = !!(info && info.hasUpdate);
    verEl.title = t("sUpdate");
    verEl.classList.toggle("has-upd", has);
    verEl.textContent = has ? `v${VERSION} → v${info.latest} ↑` : `v${VERSION}`;
    updBanner.classList.toggle("show", has && !updateState.dismissed);
    if (has) {
      updBannerTxt.textContent = t("updFound").replace("{v}", info.latest);
      updBannerBtn.textContent = t("updNow");
      updBannerBtn.onclick = () => applyUpdateNow(info);
    }
    if (settingsUI && settingsUI.sync) settingsUI.sync(true);
  }
  async function checkForUpdates(force = false) {
    if (updateState.checking) return;
    updateState.checking = true;
    updateState.error = "";
    paintUpdateUI();
    try {
      const r = await chrome.runtime.sendMessage({ type: "check-update", force });
      if (r && r.ok) {
        updateState.info = r;
        if (force) {
          updateState.dismissed = false;
          showToast(r.hasUpdate ? t("updFound").replace("{v}", r.latest) : t("updNone").replace("{v}", VERSION), "fwd");
        }
      } else {
        updateState.error = (r && r.error) || "network";
        if (force) showToast(updateState.error === "repo_private" ? t("updPrivate") : t("updErr"), "back");
      }
    } catch (_) {
      updateState.error = "network";
      if (force) showToast(t("updErr"), "back");
    } finally {
      updateState.checking = false;
      paintUpdateUI();
    }
  }
  setTimeout(placeButton, 1500);
  setTimeout(() => checkForUpdates(false), 4000);

  // Fondan keladigan holat (limit tufayli kutilmoqda)
  chrome.runtime.onMessage.addListener((m) => {
    if (m && m.type === "status") {
      statusNote = t("waitQuota").replace("{n}", String(m.n));
      tick();
    }
  });
})();

  })(chromeShim);
})();
