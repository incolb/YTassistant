// YT Assistant v10.1 — Refined Headphone Audio Optimization Console ("Ovoz" / "Audio" Tab)
// Clean 3-view architecture (Smart Recommendations | 10 Permanent Modes | Pro 8-Band EQ),
// 100% monochrome vector SVG icons (zero messy OS emojis), zero innerHTML (Trusted Types safe),
// fits cleanly on a single screen across all 16 themes (D01–D16) in both Light & Dark modes.
(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const PROFILE_ORDER = [
    "flat",
    "podcast",
    "noise_clean",
    "mic_rescue",
    "ear_safe",
    "night",
    "bass",
    "vocal",
    "instrumental",
    "mono_fix",
  ];

  // Crisp 14x14 monochrome stroke SVG icon paths (zero emoji clutter)
  const ICON_PATHS = {
    flat: ["M3 12v-1a9 9 0 0 1 18 0v1", "M3 14a2 2 0 0 1 2-2h1v6H5a2 2 0 0 1-2-2z", "M21 14a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2z"],
    podcast: ["M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z", "M19 10v1a7 7 0 0 1-14 0v-1", "M12 18v4", "M8 22h8"],
    noise_clean: ["M3 12h3l2-6 4 12 2-6h7"],
    mic_rescue: ["M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.7-3.7a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"],
    ear_safe: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M9 12l2 2 4-4"],
    night: ["M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"],
    bass: ["M11 5L6 9H2v6h4l5 4V5z", "M15.5 8.5a5 5 0 0 1 0 7", "M19 5a9.5 9.5 0 0 1 0 14"],
    vocal: ["M9 18V5l12-2v13", "M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
    instrumental: ["M4 12a8 8 0 0 1 16 0", "M7 12a5 5 0 0 1 10 0", "M12 12v8", "M9 20h6"],
    mono_fix: ["M12 3v18", "M4 8l4 8H0l4-8z", "M20 8l4 8h-8l4-8z", "M4 8h16"],
    auto_master: ["M12 2l2.2 6.2L20 10.5l-5.8 2.3L12 19l-2.2-6.2L4 10.5l5.8-2.3z"],
    scan: ["M3 12h2", "M7 8v8", "M11 4v16", "M15 7v10", "M19 10v4", "M21 12h0"],
    check: ["M5 13l4 4L19 7"],
    sliders: ["M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3", "M2 14h4", "M10 8h4", "M18 16h4"],
    bolt: ["M13 2L3 14h7l-1 8 10-12h-7z"],
    pip: ["M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M12 12h7v5h-7z"],
    dub: ["M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z", "M17 11a5 5 0 0 1-10 0", "M19 8c1 1.2 1 4.8 0 6"],
    reset: ["M3 12a9 9 0 1 0 3-6.7L3 8", "M3 3v5h5"],
  };

  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = String(txt);
    return n;
  }

  function svgIcon(name, size = 14) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("class", "yta-ao-svg");
    svg.setAttribute("aria-hidden", "true");
    const paths = ICON_PATHS[name] || ICON_PATHS.flat;
    for (const d of paths) {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      svg.append(p);
    }
    return svg;
  }

  function buildMiniEqSvg(eq = []) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 56 18");
    svg.setAttribute("class", "yta-ao-eqmini");
    svg.setAttribute("aria-hidden", "true");

    const base = document.createElementNS(SVG_NS, "line");
    base.setAttribute("x1", "0");
    base.setAttribute("y1", "9");
    base.setAttribute("x2", "56");
    base.setAttribute("y2", "9");
    base.setAttribute("stroke", "currentColor");
    base.setAttribute("stroke-opacity", "0.2");
    base.setAttribute("stroke-width", "1");
    svg.append(base);

    const pts = [];
    for (let i = 0; i < 8; i++) {
      const db = Math.max(-10, Math.min(10, Number(eq[i]) || 0));
      const x = 3.5 + i * 7;
      const y = 9 - (db / 10) * 7.2;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      const bar = document.createElementNS(SVG_NS, "line");
      bar.setAttribute("x1", x.toFixed(1));
      bar.setAttribute("y1", "9");
      bar.setAttribute("x2", x.toFixed(1));
      bar.setAttribute("y2", y.toFixed(1));
      bar.setAttribute("stroke", "currentColor");
      bar.setAttribute("stroke-width", "2.4");
      bar.setAttribute("stroke-linecap", "round");
      bar.setAttribute("stroke-opacity", Math.abs(db) < 0.4 ? "0.22" : "0.75");
      svg.append(bar);
    }

    const poly = document.createElementNS(SVG_NS, "polyline");
    poly.setAttribute("points", pts.join(" "));
    poly.setAttribute("fill", "none");
    poly.setAttribute("stroke", "currentColor");
    poly.setAttribute("stroke-width", "1.2");
    poly.setAttribute("stroke-linecap", "round");
    poly.setAttribute("stroke-linejoin", "round");
    svg.append(poly);
    return svg;
  }

  function recipeSpecLine(r = {}) {
    const parts = [];
    if (r.width === 0) parts.push("MONO");
    else if (r.width > 110) parts.push(`3D ${r.width}%`);
    if (r.hpf && r.hpf > 35) parts.push(`HPF ${r.hpf}Hz`);
    if (r.lpf && r.lpf < 18000) parts.push(`LPF ${(r.lpf / 1000).toFixed(1)}k`);
    if (r.boost && r.boost !== 100) parts.push(`${r.boost}%`);
    if (r.comp && r.comp !== "off") parts.push(String(r.comp).toUpperCase());
    if (r.crossfeed) parts.push("Crossfeed");
    return parts.length ? parts.join(" · ") : "Flat · 0 dB";
  }

  /**
   * Render the clean, compact 3-view Headphone Audio Studio into `container`.
   */
  function renderAudioTab(container, ctx = {}) {
    const {
      t = (k) => k,
      studio,
      audioApi = globalThis.__YTA_AUDIO,
      analysis = null,
      scanning = false,
      scanProgress = 0,
      subTab = "smart", // "smart" | "modes" | "pro"
      catFilter = "all",
      saveScope = "global", // "global" | "channel" | "once"
      channelName = "",
      dubEnabled = false,
      pipActive = false,
      onScan = () => {},
      onSetSubTab = () => {},
      onApplyRecipe = () => {},
      onApplyProfile = () => {},
      onToggleEnabled = () => {},
      onToggleBypass = () => {},
      onSetCat = () => {},
      onSetSaveScope = () => {},
      onToggleDub = () => {},
      onLaunchPip = () => {},
      onReset = () => {},
      onMutated = () => {},
    } = ctx;

    container.replaceChildren();
    const wrap = el("div", "yta-ao");
    const st = studio ? studio.getState() : {
      enabled: true, bypass: false, active: false, activeProfile: "flat",
      boostPct: 100, eqGains: [0, 0, 0, 0, 0, 0, 0, 0], hpfHz: 20, lpfHz: 20000,
      compMode: "off", stereoWidth: 100, crossfeed: false, preservesPitch: true,
      silenceSkip: false, silenceRate: 3, savedSec: 0, rmsDb: -60,
    };
    const profiles = (audioApi && audioApi.AUDIO_PROFILES) || {};
    const bands = (audioApi && audioApi.EQ_BANDS) || [];
    const cleanCh = String(channelName || "").trim();

    const profileTitle = (id) => {
      if (id === "auto_master") return t("aoSetAuto");
      if (id === "custom") return st.customLabel || t("aoCustom");
      return t("aoP_" + id) || id;
    };
    const profileDesc = (id) => {
      if (id === "auto_master") return t("aoSetAutoDesc");
      return t("aoPD_" + id) || "";
    };

    // ==== 1. COMPACT CONTROL DECK (Status + Live Spectrum + Analyze + A/B + ON/OFF) ====
    const deck = el("div", "yta-ao-hero" + (st.active ? " is-on" : "") + (st.bypass ? " is-bypass" : ""));

    const topRow = el("div", "yta-ao-htop");
    const statusBox = el("div", "yta-ao-stbox");
    const led = el("i", "yta-ao-led" + (st.active ? " on" : st.bypass ? " warn" : ""));
    const stNameEl = el("span", "yta-ao-stname");
    const dbSpan = el("span", "yta-ao-dbpill", `${st.rmsDb > -60 ? st.rmsDb : "—"} dB`);
    statusBox.append(led, stNameEl, dbSpan);

    const hActs = el("div", "yta-ao-hacts");
    const abBtn = el("button", "yta-ao-pill");
    abBtn.type = "button";
    abBtn.title = t("aoAbTip");
    abBtn.setAttribute("aria-label", t("aoAbTip"));
    abBtn.onclick = () => onToggleBypass(!((studio ? studio.getState() : st).bypass));

    const pwrBtn = el("button", "yta-ao-pill");
    pwrBtn.type = "button";
    pwrBtn.title = t("aoPowerTip");
    pwrBtn.setAttribute("aria-label", t("aoPowerTip"));
    pwrBtn.onclick = () => onToggleEnabled(!((studio ? studio.getState() : st).enabled));

    const syncDeckHeader = () => {
      const cur = studio ? studio.getState() : st;
      deck.className = "yta-ao-hero" + (cur.active ? " is-on" : "") + (cur.bypass ? " is-bypass" : "");
      led.className = "yta-ao-led" + (cur.active ? " on" : cur.bypass ? " warn" : "");
      stNameEl.textContent = cur.bypass
        ? t("aoBypassOn")
        : !cur.enabled
        ? t("aoOffState")
        : cur.activeProfile === "auto_master"
        ? t("aoSetAuto")
        : cur.activeProfile === "custom"
        ? cur.customLabel || t("aoCustom")
        : t("aoP_" + cur.activeProfile) || cur.activeProfile;
      abBtn.className = "yta-ao-pill" + (cur.bypass ? " warn" : "");
      abBtn.textContent = cur.bypass ? t("aoOrigShort") : t("aoAbBtn");
      abBtn.disabled = !cur.enabled || cur.activeProfile === "flat";
      abBtn.setAttribute("aria-pressed", String(!!cur.bypass));
      pwrBtn.className = "yta-ao-pill" + (cur.enabled ? " on" : "");
      pwrBtn.textContent = cur.enabled ? "ON" : "OFF";
      pwrBtn.setAttribute("aria-pressed", String(!!cur.enabled));
    };
    syncDeckHeader();

    hActs.append(abBtn, pwrBtn);
    topRow.append(statusBox, hActs);

    // Compact Live Spectrum Strip + Side-by-Side Analyze CTA (zero wasted vertical space!)
    const visRow = el("div", "yta-ao-visrow");
    const visBox = el("div", "yta-ao-vis");
    const canvas = document.createElement("canvas");
    canvas.className = "yta-ao-canvas";
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const CSS_W = 210, CSS_H = 28;
    canvas.width = Math.round(CSS_W * dpr);
    canvas.height = Math.round(CSS_H * dpr);
    const lrCol = el("div", "yta-ao-lr");
    const mkBar = (lbl) => {
      const r = el("div", "yta-ao-mrow");
      const tr = el("div", "yta-ao-mbar");
      const fl = el("div", "yta-ao-mfill");
      fl.style.width = "100%";
      fl.style.transformOrigin = "left center";
      fl.style.transform = "scaleX(0.1)";
      tr.append(fl);
      r.append(el("span", "yta-ao-mlbl", lbl), tr);
      return { r, fl };
    };
    const mL = mkBar("L");
    const mR = mkBar("R");
    lrCol.append(mL.r, mR.r);
    visBox.append(canvas, lrCol);

    const scanBtn = el("button", "yta-ao-scanbtn" + (scanning ? " busy" : ""));
    scanBtn.type = "button";
    scanBtn.disabled = scanning;
    scanBtn.setAttribute("aria-label", t("aoScanBtn"));
    scanBtn.append(svgIcon("scan", 13), el("span", null, scanning ? `${scanProgress}%` : t("aoScanShort")));
    scanBtn.title = t("aoScanBtn");
    scanBtn.onclick = () => onScan();

    visRow.append(visBox, scanBtn);
    deck.append(topRow, visRow);

    if (scanning) {
      const pWrap = el("div", "yta-ao-sprog");
      const pFill = el("div", "yta-ao-sfill");
      pFill.style.width = `${Math.max(8, Math.min(100, scanProgress))}%`;
      pWrap.append(pFill);
      deck.append(pWrap);
    }
    wrap.append(deck);

    // ==== 2. CLEAN 3-SEGMENT SUB-NAVIGATION (Eliminates vertical chaos!) ====
    const subNav = el("div", "yta-ao-subnav");
    subNav.setAttribute("role", "tablist");
    [
      ["smart", t("aoSubSmart")],
      ["modes", t("aoSubModes")],
      ["pro", t("aoSubPro")],
    ].forEach(([sk, lbl]) => {
      const b = el("button", "yta-ao-subbtn" + (subTab === sk ? " on" : ""), lbl);
      b.type = "button";
      b.dataset.sub = sk;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(subTab === sk));
      b.onclick = () => onSetSubTab(sk);
      subNav.append(b);
    });
    wrap.append(subNav);

    // ==== VIEW A: SMART RECOMMENDATIONS (Fits on 1 screen, zero duplicates!) ====
    if (subTab === "smart") {
      const sec = el("div", "yta-ao-pane");
      if (analysis) {
        const metaBar = el("div", "yta-ao-metabar");
        const gKey = { music: "aoGenreMusic", podcast: "aoGenrePod", cinema: "aoGenreCin" }[analysis.contentType] || "aoGenreCin";
        metaBar.append(
          el("span", "yta-ao-metalbl", t(gKey)),
          el("span", "yta-ao-tag", analysis.source === "live-fft" ? "Live FFT" : "Smart Meta")
        );
        sec.append(metaBar);

        // Concise top-3 diagnosis tags (calm, readable, never screaming clutter)
        const diagRow = el("div", "yta-ao-diags");
        const topIssues = Array.isArray(analysis.issues) ? analysis.issues.slice(0, 3) : [];
        if (topIssues.length) {
          topIssues.forEach((iss) => {
            diagRow.append(el("span", "yta-ao-diag sev-" + iss.severity, `${t("aoIss_" + iss.code) || iss.code} · ${iss.val}`));
          });
          if (analysis.issues.length > 3) {
            diagRow.append(el("span", "yta-ao-diag sev-info", `+${analysis.issues.length - 3}`));
          }
        } else {
          const cleanMsg = analysis.source === "live-fft" ? t("aoNoDefects") : t("aoMetaOnlyHint");
          diagRow.append(el("span", "yta-ao-diag sev-ok", cleanMsg));
        }
        sec.append(diagRow);

        // 4 Clean Ranked Set Cards (1 Auto-Master Hero + 3 Compact Smart Picks)
        const setList = el("div", "yta-ao-sets");
        (analysis.sets || []).forEach((item) => {
          const isOn = st.activeProfile === item.id && st.enabled && !st.bypass;
          const card = el("button", "yta-ao-setcard" + (item.isAuto ? " auto" : "") + (isOn ? " on" : ""));
          card.type = "button";
          card.dataset.set = item.id;

          const left = el("div", "yta-ao-setmain");
          const head = el("div", "yta-ao-sethead");
          head.append(svgIcon(item.id, 14), el("span", "yta-ao-setname", profileTitle(item.id)));
          if (isOn) head.append(svgIcon("check", 13));
          left.append(head);
          left.append(el("div", "yta-ao-setdesc", profileDesc(item.id)));
          left.append(el("div", "yta-ao-setspec", recipeSpecLine(item.recipe)));

          const right = el("div", "yta-ao-setr");
          right.append(buildMiniEqSvg(item.recipe && item.recipe.eq));
          card.append(left, right);

          card.onclick = () => {
            if (item.isAuto) onApplyRecipe({ ...item.recipe, label: t("aoSetAuto") });
            else onApplyProfile(item.id);
          };
          setList.append(card);
        });
        sec.append(setList);
      } else {
        sec.append(el("div", "yta-ao-hint", t("aoScanHint")));
      }
      wrap.append(sec);
    }

    // ==== VIEW B: 10 PERMANENT HEADPHONE MODES (Compact 2-Col Grid, Fits on 1 Screen!) ====
    if (subTab === "modes") {
      const sec = el("div", "yta-ao-pane");
      const bar = el("div", "yta-ao-sech");
      bar.append(el("span", "yta-ao-metalbl", t("aoModesTitle")));
      const cats = el("div", "yta-ao-cats");
      [
        ["all", t("aoCatAll")],
        ["speech", t("aoCatSpeech")],
        ["music", t("aoCatMusic")],
      ].forEach(([ck, lbl]) => {
        const cb = el("button", "yta-ao-cat" + (catFilter === ck ? " on" : ""), lbl);
        cb.type = "button";
        cb.onclick = () => onSetCat(ck);
        cats.append(cb);
      });
      bar.append(cats);
      sec.append(bar);

      const grid = el("div", "yta-ao-pgrid");
      PROFILE_ORDER.forEach((pid) => {
        const prof = profiles[pid];
        if (!prof) return;
        if (catFilter === "speech" && prof.cat !== "speech" && pid !== "flat" && pid !== "night") return;
        if (catFilter === "music" && prof.cat !== "music" && pid !== "flat" && pid !== "night") return;
        const isOn = st.activeProfile === pid && st.enabled && !st.bypass;
        const card = el("button", "yta-ao-pcard" + (isOn ? " on" : ""));
        card.type = "button";
        card.dataset.profile = pid;
        const top = el("div", "yta-ao-ptop");
        top.append(svgIcon(pid, 13), el("span", "yta-ao-pname", profileTitle(pid)));
        if (isOn) top.append(svgIcon("check", 12));
        card.append(top, el("div", "yta-ao-pdesc", profileDesc(pid)));
        card.onclick = () => onApplyProfile(pid);
        grid.append(card);
      });
      sec.append(grid);
      wrap.append(sec);
    }

    // ==== VIEW C: PRO 8-BAND EQ, FILTERS, HEADPHONE STAGE & SMART TOOLS ====
    if (subTab === "pro") {
      const sec = el("div", "yta-ao-pane");
      let persistDebounce = 0;
      const notifySliderMutated = () => {
        syncDeckHeader();
        clearTimeout(persistDebounce);
        persistDebounce = setTimeout(() => onMutated(false), 180);
      };
      const stopArrowLeak = (e) => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(e.key)) {
          e.stopPropagation();
        }
      };

      // Sliders Card
      const sCard = el("div", "yta-ao-procard");
      const addSlider = (label, min, max, step, val, fmtFn, onChange, resetVal) => {
        const r = el("div", "yta-ao-srow");
        const vSpan = el("span", "yta-ao-sval", fmtFn(val));
        const inp = document.createElement("input");
        inp.type = "range"; inp.min = String(min); inp.max = String(max); inp.step = String(step); inp.value = String(val);
        inp.setAttribute("aria-label", label);
        inp.addEventListener("keydown", stopArrowLeak);
        inp.ondblclick = () => {
          if (resetVal == null) return;
          inp.value = String(resetVal);
          vSpan.textContent = fmtFn(resetVal);
          onChange(resetVal);
          notifySliderMutated();
        };
        inp.oninput = () => {
          const nv = Number(inp.value);
          vSpan.textContent = fmtFn(nv);
          onChange(nv);
          notifySliderMutated();
        };
        inp.onchange = () => {
          clearTimeout(persistDebounce);
          syncDeckHeader();
          onMutated(false);
        };
        r.append(el("span", "yta-ao-slbl", label), inp, vSpan);
        sCard.append(r);
      };
      addSlider(t("audBoost"), 50, 300, 5, st.boostPct, (v) => `${v}%`, (v) => studio && studio.setBoost(v), 100);
      addSlider(t("aoHpf"), 20, 220, 5, st.hpfHz, (v) => `${v} Hz`, (v) => studio && studio.setHpf(v), 20);
      addSlider(t("aoLpf"), 3500, 20000, 500, st.lpfHz, (v) => `${(v / 1000).toFixed(1)} kHz`, (v) => studio && studio.setLpf(v), 20000);
      addSlider(t("aoWidth"), 0, 150, 5, st.stereoWidth, (v) => (v === 0 ? "MONO" : `${v}%`), (v) => studio && studio.setStereoWidth(v), 100);

      // Dynamics & Crossfeed Row
      const dynRow = el("div", "yta-ao-scoperow");
      dynRow.append(el("span", "yta-ao-slbl", t("aoComp")));
      const dynSeg = el("div", "yta-ao-seg");
      [
        ["off", t("aoCompOff")],
        ["voice", t("aoCompVoice")],
        ["night", t("aoCompNight")],
        ["limiter", t("aoCompLim")],
      ].forEach(([cm, lbl]) => {
        const b = el("button", "yta-ao-segb" + (st.compMode === cm ? " on" : ""), lbl);
        b.type = "button";
        b.setAttribute("aria-pressed", String(st.compMode === cm));
        b.onclick = () => { if (studio) studio.setCompMode(cm); onMutated(true); };
        dynSeg.append(b);
      });
      dynRow.append(dynSeg);
      sCard.append(dynRow);
      sec.append(sCard);

      // 8-Band Mastering EQ Card
      const eqCard = el("div", "yta-ao-procard");
      const eqHead = el("div", "yta-ao-sech");
      eqHead.append(el("span", "yta-ao-metalbl", "8-Band Mastering EQ"));
      const eqActs = el("div", "yta-ao-hacts");
      const cfBtn = el("button", "yta-ao-pill" + (st.crossfeed ? " on" : ""), t("aoCrossfeed"));
      cfBtn.type = "button";
      cfBtn.setAttribute("aria-pressed", String(!!st.crossfeed));
      cfBtn.onclick = () => { if (studio) studio.setCrossfeed(!st.crossfeed); onMutated(true); };
      const rstBtn = el("button", "yta-ao-pill danger");
      rstBtn.type = "button";
      rstBtn.append(svgIcon("reset", 11), el("span", null, t("audReset")));
      rstBtn.onclick = () => onReset();
      eqActs.append(cfBtn, rstBtn);
      eqHead.append(eqActs);

      const eqGrid = el("div", "yta-ao-eq8");
      bands.forEach((bd, idx) => {
        const cell = el("div", "yta-ao-eqcell");
        const curG = Number(st.eqGains[idx]) || 0;
        const gTxt = el("span", "yta-ao-eqv", `${curG > 0 ? "+" : ""}${curG} dB`);
        const sl = document.createElement("input");
        sl.type = "range"; sl.min = "-12"; sl.max = "12"; sl.step = "0.5"; sl.value = String(curG);
        sl.setAttribute("aria-label", `EQ ${bd.label}`);
        sl.title = `${bd.label} (2× click = 0 dB)`;
        sl.addEventListener("keydown", stopArrowLeak);
        sl.ondblclick = () => {
          sl.value = "0";
          gTxt.textContent = "0 dB";
          if (studio) studio.setEqBand(idx, 0);
          notifySliderMutated();
        };
        sl.oninput = () => {
          const val = Number(sl.value);
          gTxt.textContent = `${val > 0 ? "+" : ""}${val} dB`;
          if (studio) studio.setEqBand(idx, val);
          notifySliderMutated();
        };
        sl.onchange = () => {
          clearTimeout(persistDebounce);
          syncDeckHeader();
          onMutated(false);
        };
        cell.append(el("span", "yta-ao-eqf", bd.label), sl, gTxt);
        eqGrid.append(cell);
      });
      eqCard.append(eqHead, eqGrid);
      sec.append(eqCard);

      // Compact Smart Audio Tools Row
      const utilRow = el("div", "yta-ao-tools");
      const addTool = (icoName, label, active, onClick) => {
        const b = el("button", "yta-ao-pill" + (active ? " on" : ""));
        b.type = "button";
        b.setAttribute("aria-pressed", String(!!active));
        b.append(svgIcon(icoName, 12), el("span", null, label));
        b.onclick = onClick;
        utilRow.append(b);
      };
      addTool("bolt", `${t("audSilence")}${st.savedSec > 0 ? ` (${st.savedSec}s)` : ""}`, st.silenceSkip, () => {
        if (studio) studio.setSilenceSkip(!st.silenceSkip);
        onMutated(true);
      });
      addTool("sliders", t("audPitch"), st.preservesPitch, () => {
        if (studio) studio.setPreservesPitch(!st.preservesPitch);
        onMutated(true);
      });
      addTool("dub", t("audDub"), dubEnabled, () => onToggleDub());
      addTool("pip", t("audPip"), pipActive, () => onLaunchPip());
      sec.append(utilRow);

      wrap.append(sec);
    }

    // ==== SHARED COMPACT SAVE-SCOPE FOOTER (Visible on Smart, Modes & Pro so scope is always clear!) ====
    const scopeRow = el("div", "yta-ao-scoperow yta-ao-scopefoot");
    scopeRow.append(el("span", "yta-ao-slbl", t("aoSaveLbl")));
    const scopeSeg = el("div", "yta-ao-seg");
    [
      ["global", t("aoKeepPerm"), t("aoKeepPerm")],
      ["channel", cleanCh || t("aoKeepCh"), cleanCh ? `${t("aoKeepCh")}: ${cleanCh}` : t("aoKeepCh")],
      ["once", t("aoSaveOnce"), t("aoSaveOnce")],
    ].forEach(([sc, lbl, tip]) => {
      const sb = el("button", "yta-ao-segb" + (saveScope === sc ? " on" : ""), lbl);
      sb.type = "button";
      sb.title = tip;
      sb.setAttribute("aria-pressed", String(saveScope === sc));
      sb.onclick = () => onSetSaveScope(sc);
      scopeSeg.append(sb);
    });
    scopeRow.append(scopeSeg);
    wrap.append(scopeRow);

    container.append(wrap);

    // ==== Lightweight HiDPI Live Spectrum Canvas Loop (Zero 60fps getComputedStyle / layout thrash) ====
    let rafId = 0;
    let stopped = false;
    let cachedAcc = "#38bdf8";
    let lastStyleRead = 0;
    let lastDrawAt = 0;
    const g2d = canvas.getContext ? canvas.getContext("2d") : null;
    if (g2d && dpr !== 1) g2d.scale(dpr, dpr);

    function drawFrame(nowTs) {
      if (stopped || !canvas.isConnected) {
        stopped = true;
        return;
      }
      if (document.hidden) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      // Throttle to ~30fps (33ms) for smooth visual metering at half CPU cost
      if (nowTs && lastDrawAt && nowTs - lastDrawAt < 32) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastDrawAt = nowTs || performance.now();

      if (g2d) {
        if (!lastStyleRead || lastDrawAt - lastStyleRead > 1000) {
          lastStyleRead = lastDrawAt;
          const cs = getComputedStyle(wrap);
          cachedAcc = (cs.getPropertyValue("--accent") || "#38bdf8").trim() || "#38bdf8";
        }
        g2d.clearRect(0, 0, CSS_W, CSS_H);
        const frame = studio && typeof studio.readLiveFrame === "function" ? studio.readLiveFrame(false) : null;
        const bars = 20;
        const bw = (CSS_W - (bars - 1) * 3) / bars;

        if (frame && frame.freqBins && frame.rmsDb > -62) {
          // Logarithmic bin spacing covers full 40Hz..16kHz spectrum smoothly
          const maxBin = frame.freqBins.length - 1;
          for (let i = 0; i < bars; i++) {
            const b0 = Math.max(1, Math.floor(Math.pow(maxBin, i / bars)));
            const b1 = Math.max(b0, Math.min(maxBin, Math.floor(Math.pow(maxBin, (i + 1) / bars))));
            let peak = 0;
            for (let b = b0; b <= b1; b++) if (frame.freqBins[b] > peak) peak = frame.freqBins[b];
            const norm = Math.max(0.1, peak / 255);
            const bh = Math.max(3, norm * (CSS_H - 3));
            g2d.fillStyle = cachedAcc;
            g2d.globalAlpha = 0.28 + norm * 0.72;
            g2d.fillRect(i * (bw + 3), CSS_H - bh, bw, bh);
          }
          g2d.globalAlpha = 1;
          const scL = Math.max(0.04, Math.min(1, (frame.leftDb + 60) / 60));
          const scR = Math.max(0.04, Math.min(1, (frame.rightDb + 60) / 60));
          mL.fl.style.transform = `scaleX(${scL.toFixed(3)})`;
          mR.fl.style.transform = `scaleX(${scR.toFixed(3)})`;
          dbSpan.textContent = `${Math.round(frame.rmsDb)} dB`;
        } else {
          const liveSt = studio ? studio.getState() : st;
          for (let i = 0; i < bars; i++) {
            const eqIdx = Math.min(7, Math.floor((i / bars) * 8));
            const db = Number(liveSt.eqGains[eqIdx]) || 0;
            const norm = Math.max(0.16, Math.min(0.92, 0.36 + db / 22));
            const bh = norm * (CSS_H - 4);
            g2d.fillStyle = cachedAcc;
            g2d.globalAlpha = 0.22 + (liveSt.active ? 0.34 : 0);
            g2d.fillRect(i * (bw + 3), CSS_H - bh, bw, bh);
          }
          g2d.globalAlpha = 1;
          mL.fl.style.transform = "scaleX(0.1)";
          mR.fl.style.transform = "scaleX(0.1)";
        }
      }
      rafId = requestAnimationFrame(drawFrame);
    }
    drawFrame(0);

    return {
      stop() {
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
      },
    };
  }

  globalThis.__YTA_AUDIO_UI = Object.freeze({
    PROFILE_ORDER,
    svgIcon,
    buildMiniEqSvg,
    recipeSpecLine,
    renderAudioTab,
  });
})();
