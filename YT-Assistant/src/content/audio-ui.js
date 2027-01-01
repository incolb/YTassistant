// YT Assistant v10.0 — Dedicated Headphone Audio Optimization Panel UI (5th Tab: "Ovoz")
// 100% Trusted-Types safe (zero innerHTML), 16-theme token native, real-time FFT canvas visualizer +
// live video acoustic diagnosis + 1-click adaptive sets + 10 permanent Windows headphone modes + 8-band Pro fine-tune.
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

  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = String(txt);
    return n;
  }

  /**
   * Build a tiny 8-bar inline SVG curve preview for an audio recipe (zero innerHTML).
   */
  function buildMiniEqSvg(eq = []) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 64 22");
    svg.setAttribute("class", "yta-ao-eqmini");
    svg.setAttribute("aria-hidden", "true");

    // Zero baseline
    const base = document.createElementNS(SVG_NS, "line");
    base.setAttribute("x1", "0");
    base.setAttribute("y1", "11");
    base.setAttribute("x2", "64");
    base.setAttribute("y2", "11");
    base.setAttribute("stroke", "currentColor");
    base.setAttribute("stroke-opacity", "0.22");
    base.setAttribute("stroke-width", "1");
    svg.append(base);

    const pts = [];
    for (let i = 0; i < 8; i++) {
      const db = Math.max(-10, Math.min(10, Number(eq[i]) || 0));
      const x = 4 + i * 8;
      const y = 11 - (db / 10) * 9;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      const bar = document.createElementNS(SVG_NS, "line");
      bar.setAttribute("x1", x.toFixed(1));
      bar.setAttribute("y1", "11");
      bar.setAttribute("x2", x.toFixed(1));
      bar.setAttribute("y2", y.toFixed(1));
      bar.setAttribute("stroke", "currentColor");
      bar.setAttribute("stroke-width", "3");
      bar.setAttribute("stroke-linecap", "round");
      bar.setAttribute("stroke-opacity", Math.abs(db) < 0.4 ? "0.25" : "0.78");
      svg.append(bar);
    }

    const poly = document.createElementNS(SVG_NS, "polyline");
    poly.setAttribute("points", pts.join(" "));
    poly.setAttribute("fill", "none");
    poly.setAttribute("stroke", "currentColor");
    poly.setAttribute("stroke-width", "1.3");
    poly.setAttribute("stroke-linecap", "round");
    poly.setAttribute("stroke-linejoin", "round");
    svg.append(poly);
    return svg;
  }

  /**
   * Build concise human-readable technical summary badge for a DSP recipe (e.g. "HPF 115Hz · LPF 8.2k · +15% · Voice").
   */
  function recipeSpecLine(r = {}) {
    const parts = [];
    if (r.width === 0) parts.push("MONO FIX");
    else if (r.width > 110) parts.push(`3D ${r.width}%`);
    if (r.hpf && r.hpf > 35) parts.push(`HPF ${r.hpf}Hz`);
    if (r.lpf && r.lpf < 18000) parts.push(`LPF ${(r.lpf / 1000).toFixed(1)}k`);
    if (r.boost && r.boost !== 100) parts.push(`${r.boost}%`);
    if (r.comp && r.comp !== "off") parts.push(String(r.comp).toUpperCase());
    if (r.crossfeed) parts.push("Crossfeed");
    return parts.length ? parts.join(" · ") : "Flat 0 dB";
  }

  /**
   * Render the complete Headphone Audio Optimizer Studio into `container`.
   * Returns a cleanup function `{ stop() }` that stops the canvas animation loop cleanly.
   */
  function renderAudioTab(container, ctx = {}) {
    const {
      t = (k) => k,
      studio,
      audioApi = globalThis.__YTA_AUDIO,
      analyzerApi = globalThis.__YTA_AUDIO_ANALYZER,
      analysis = null,
      scanning = false,
      scanProgress = 0,
      proOpen = false,
      catFilter = "all",
      rememberPermanent = true,
      rememberPerChannel = false,
      channelName = "",
      dubEnabled = false,
      pipActive = false,
      onScan = () => {},
      onApplyRecipe = () => {},
      onApplyProfile = () => {},
      onToggleEnabled = () => {},
      onToggleBypass = () => {},
      onTogglePro = () => {},
      onSetCat = () => {},
      onToggleRemember = () => {},
      onTogglePerChannel = () => {},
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

    const profileTitle = (id) => {
      if (id === "auto_master") return t("aoSetAuto");
      if (id === "custom") return st.customLabel || t("aoCustom");
      return t("aoP_" + id) || id;
    };
    const profileDesc = (id) => {
      if (id === "auto_master") return t("aoSetAutoDesc");
      return t("aoPD_" + id) || "";
    };

    // ==== 1. HERO CARD: Live Spectrum + Status + Analyze + A/B Bypass ====
    const hero = el("div", "yta-ao-hero" + (st.active ? " is-on" : "") + (st.bypass ? " is-bypass" : ""));
    const hTop = el("div", "yta-ao-htop");
    const badgeTxt = st.bypass
      ? t("aoBypassOn")
      : !st.enabled
      ? t("aoOffState")
      : `${(profiles[st.activeProfile] && profiles[st.activeProfile].icon) || "✨"} ${profileTitle(st.activeProfile)}`;
    const badge = el("span", "yta-ao-badge" + (st.active ? " on" : ""), badgeTxt);

    const hActs = el("div", "yta-ao-hacts");
    const abBtn = el("button", "yta-ao-chip" + (st.bypass ? " warn" : st.active ? " on" : ""), st.bypass ? t("aoOrigShort") : t("aoAbBtn"));
    abBtn.type = "button";
    abBtn.title = t("aoAbTip");
    abBtn.disabled = !st.enabled || st.activeProfile === "flat";
    abBtn.onclick = () => onToggleBypass(!st.bypass);

    const pwrBtn = el("button", "yta-ao-chip" + (st.enabled ? " on" : ""), st.enabled ? "ON" : "OFF");
    pwrBtn.type = "button";
    pwrBtn.title = t("aoPowerTip");
    pwrBtn.onclick = () => onToggleEnabled(!st.enabled);

    hActs.append(abBtn, pwrBtn);
    hTop.append(badge, hActs);

    // Real-Time Canvas Visualizer + L/R Ear Meters
    const visWrap = el("div", "yta-ao-vis");
    const canvas = document.createElement("canvas");
    canvas.className = "yta-ao-canvas";
    canvas.width = 280;
    canvas.height = 46;

    const meters = el("div", "yta-ao-meters");
    const mkMeter = (lbl) => {
      const r = el("div", "yta-ao-mrow");
      const bar = el("div", "yta-ao-mbar");
      const fill = el("div", "yta-ao-mfill");
      bar.append(fill);
      r.append(el("span", "yta-ao-mlbl", lbl), bar);
      return { r, fill };
    };
    const mL = mkMeter("L");
    const mR = mkMeter("R");
    const dbLbl = el("div", "yta-ao-db", `${st.rmsDb > -60 ? st.rmsDb : "—"} dB`);
    meters.append(mL.r, mR.r, dbLbl);
    visWrap.append(canvas, meters);

    // Hero Analyze Action Button
    const scanBtn = el("button", "yta-primary yta-ao-scanbtn", scanning ? `${t("aoScanning")} ${scanProgress}%` : `🔍 ${t("aoScanBtn")}`);
    scanBtn.type = "button";
    scanBtn.disabled = scanning;
    scanBtn.onclick = () => onScan();

    hero.append(hTop, visWrap, scanBtn);
    if (scanning) {
      const pWrap = el("div", "yta-ao-sprog");
      const pFill = el("div", "yta-ao-sfill");
      pFill.style.width = `${Math.max(6, Math.min(100, scanProgress))}%`;
      pWrap.append(pFill);
      hero.append(pWrap);
    }
    wrap.append(hero);

    // ==== 2. ADAPTIVE VIDEO ANALYSIS & TAILORED RECOMMENDATION SETS ====
    const recSec = el("div", "yta-ao-sec");
    const recHead = el("div", "yta-ao-sech");
    recHead.append(el("strong", null, t("aoRecTitle")));
    if (analysis) {
      const gKey = { music: "aoGenreMusic", podcast: "aoGenrePod", cinema: "aoGenreCin" }[analysis.contentType] || "aoGenreCin";
      const srcTag = analysis.source === "live-fft" ? "Live FFT" : "Smart Meta";
      recHead.append(el("span", "yta-ao-tag", `${t(gKey)} · ${srcTag}`));
    }
    recSec.append(recHead);

    if (analysis) {
      // Diagnosed Acoustic Issues Strip
      const diagRow = el("div", "yta-ao-diags");
      if (analysis.issues && analysis.issues.length) {
        analysis.issues.forEach((iss) => {
          const pill = el("span", "yta-ao-diag sev-" + iss.severity, `${t("aoIss_" + iss.code) || iss.code} (${iss.val})`);
          diagRow.append(pill);
        });
      } else {
        const cleanMsg = analysis.source === "live-fft" ? t("aoNoDefects") : t("aoMetaOnlyHint");
        diagRow.append(el("span", "yta-ao-diag sev-ok", cleanMsg));
      }
      recSec.append(diagRow);

      // 4 Ranked 1-Click Recommendation Cards
      const setList = el("div", "yta-ao-sets");
      (analysis.sets || []).forEach((item) => {
        const isOn = st.activeProfile === item.id && st.enabled && !st.bypass;
        const card = el("button", "yta-ao-setcard" + (item.isAuto ? " auto" : "") + (isOn ? " on" : ""));
        card.type = "button";
        const top = el("div", "yta-ao-settop");
        const titleNode = el("span", "yta-ao-setname", `${(item.recipe && item.recipe.icon) || "✨"} ${profileTitle(item.id)}`);
        top.append(titleNode, buildMiniEqSvg(item.recipe && item.recipe.eq));
        const desc = el("div", "yta-ao-setdesc", profileDesc(item.id));
        const spec = el("div", "yta-ao-setspec", recipeSpecLine(item.recipe));
        card.append(top, desc, spec);
        card.onclick = () => {
          if (item.isAuto) onApplyRecipe({ ...item.recipe, label: t("aoSetAuto") });
          else onApplyProfile(item.id);
        };
        setList.append(card);
      });
      recSec.append(setList);
    } else {
      recSec.append(el("div", "yta-ao-hint", t("aoScanHint")));
    }
    wrap.append(recSec);

    // ==== 3. PERMANENT HEADPHONE MODES ("Doimiy rejimlar") ====
    const permSec = el("div", "yta-ao-sec");
    const permHead = el("div", "yta-ao-sech");
    permHead.append(el("strong", null, t("aoModesTitle")));
    const catBar = el("div", "yta-ao-cats");
    [
      ["all", t("aoCatAll")],
      ["speech", t("aoCatSpeech")],
      ["music", t("aoCatMusic")],
    ].forEach(([ck, lbl]) => {
      const cb = el("button", "yta-ao-cat" + (catFilter === ck ? " on" : ""), lbl);
      cb.type = "button";
      cb.onclick = () => onSetCat(ck);
      catBar.append(cb);
    });
    permHead.append(catBar);
    permSec.append(permHead);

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
      const pt = el("div", "yta-ao-ptop");
      pt.append(el("span", "yta-ao-pico", prof.icon), el("span", "yta-ao-pname", profileTitle(pid)));
      const pd = el("div", "yta-ao-pdesc", profileDesc(pid));
      card.append(pt, pd);
      card.onclick = () => onApplyProfile(pid);
      grid.append(card);
    });
    permSec.append(grid);

    // Persistence Switches (Permanent Global + Per-Channel)
    const memRow = el("div", "yta-ao-memrow");
    const remBtn = el("button", "yta-ao-chip" + (rememberPermanent ? " on" : ""), `${rememberPermanent ? "✓ " : ""}${t("aoKeepPerm")}`);
    remBtn.type = "button";
    remBtn.onclick = () => onToggleRemember(!rememberPermanent);

    const chLabel = channelName ? `${t("aoKeepCh")} (${channelName.slice(0, 14)})` : t("aoKeepCh");
    const chBtn = el("button", "yta-ao-chip" + (rememberPerChannel ? " on" : ""), `${rememberPerChannel ? "✓ " : ""}${chLabel}`);
    chBtn.type = "button";
    chBtn.onclick = () => onTogglePerChannel(!rememberPerChannel);
    memRow.append(remBtn, chBtn);
    permSec.append(memRow);
    wrap.append(permSec);

    // ==== 4. PRO FINE-TUNE STUDIO (Collapsible 8-Band EQ, Filters, Stage, Smart Tools) ====
    const proSec = el("div", "yta-ao-sec");
    const proToggle = el("button", "yta-ao-protog", `${proOpen ? "▾" : "▸"} ${t("aoProTitle")}`);
    proToggle.type = "button";
    proToggle.onclick = () => onTogglePro(!proOpen);
    proSec.append(proToggle);

    if (proOpen) {
      const proBox = el("div", "yta-ao-probox");

      // Volume Boost 50%..300%
      const boostRow = el("div", "yta-ao-srow");
      const boostVal = el("span", "yta-ao-sval", `${st.boostPct}%`);
      const boostIn = document.createElement("input");
      boostIn.type = "range"; boostIn.min = "50"; boostIn.max = "300"; boostIn.step = "5"; boostIn.value = String(st.boostPct);
      boostIn.oninput = () => { boostVal.textContent = `${boostIn.value}%`; if (studio) studio.setBoost(Number(boostIn.value)); onMutated(); };
      boostRow.append(el("span", "yta-ao-slbl", t("audBoost")), boostIn, boostVal);

      // HPF Rumble Cut (20..180Hz)
      const hpfRow = el("div", "yta-ao-srow");
      const hpfVal = el("span", "yta-ao-sval", `${st.hpfHz} Hz`);
      const hpfIn = document.createElement("input");
      hpfIn.type = "range"; hpfIn.min = "20"; hpfIn.max = "180"; hpfIn.step = "5"; hpfIn.value = String(st.hpfHz);
      hpfIn.oninput = () => { hpfVal.textContent = `${hpfIn.value} Hz`; if (studio) studio.setHpf(Number(hpfIn.value)); onMutated(); };
      hpfRow.append(el("span", "yta-ao-slbl", t("aoHpf")), hpfIn, hpfVal);

      // LPF Hiss Cut (4000..20000Hz)
      const lpfRow = el("div", "yta-ao-srow");
      const lpfVal = el("span", "yta-ao-sval", `${(st.lpfHz / 1000).toFixed(1)} kHz`);
      const lpfIn = document.createElement("input");
      lpfIn.type = "range"; lpfIn.min = "4000"; lpfIn.max = "20000"; lpfIn.step = "500"; lpfIn.value = String(st.lpfHz);
      lpfIn.oninput = () => { lpfVal.textContent = `${(Number(lpfIn.value) / 1000).toFixed(1)} kHz`; if (studio) studio.setLpf(Number(lpfIn.value)); onMutated(); };
      lpfRow.append(el("span", "yta-ao-slbl", t("aoLpf")), lpfIn, lpfVal);

      // Stereo Width (0% Mono .. 150% Wide) + Headphone Crossfeed
      const widRow = el("div", "yta-ao-srow");
      const widVal = el("span", "yta-ao-sval", st.stereoWidth === 0 ? "MONO" : `${st.stereoWidth}%`);
      const widIn = document.createElement("input");
      widIn.type = "range"; widIn.min = "0"; widIn.max = "150"; widIn.step = "5"; widIn.value = String(st.stereoWidth);
      widIn.oninput = () => {
        const v = Number(widIn.value);
        widVal.textContent = v === 0 ? "MONO" : `${v}%`;
        if (studio) studio.setStereoWidth(v);
        onMutated();
      };
      widRow.append(el("span", "yta-ao-slbl", t("aoWidth")), widIn, widVal);

      // Dynamics Compressor Mode + Crossfeed
      const dynRow = el("div", "yta-ao-chips");
      dynRow.append(el("span", "yta-ao-slbl", t("aoComp")));
      [
        ["off", t("aoCompOff")],
        ["voice", t("aoCompVoice")],
        ["night", t("aoCompNight")],
        ["limiter", t("aoCompLim")],
      ].forEach(([cm, lbl]) => {
        const b = el("button", "yta-ao-chip" + (st.compMode === cm ? " on" : ""), lbl);
        b.type = "button";
        b.onclick = () => { if (studio) studio.setCompMode(cm); onMutated(true); };
        dynRow.append(b);
      });
      const cfBtn = el("button", "yta-ao-chip" + (st.crossfeed ? " on" : ""), t("aoCrossfeed"));
      cfBtn.type = "button";
      cfBtn.onclick = () => { if (studio) studio.setCrossfeed(!st.crossfeed); onMutated(true); };
      dynRow.append(cfBtn);

      // 8-Band Mastering EQ Grid
      const eqGrid = el("div", "yta-ao-eq8");
      bands.forEach((bd, idx) => {
        const cell = el("div", "yta-ao-eqcell");
        const curG = Number(st.eqGains[idx]) || 0;
        const gTxt = el("span", "yta-ao-eqv", `${curG > 0 ? "+" : ""}${curG}`);
        const sl = document.createElement("input");
        sl.type = "range"; sl.min = "-12"; sl.max = "12"; sl.step = "0.5"; sl.value = String(curG);
        sl.oninput = () => {
          const val = Number(sl.value);
          gTxt.textContent = `${val > 0 ? "+" : ""}${val}`;
          if (studio) studio.setEqBand(idx, val);
          onMutated();
        };
        cell.append(el("span", "yta-ao-eqf", bd.label), sl, gTxt);
        eqGrid.append(cell);
      });

      // Smart Audio Utilities Row (Silence Skipper, Pitch, Dubbing, Bilingual PiP, Reset)
      const utilRow = el("div", "yta-ao-chips");
      const silB = el("button", "yta-ao-chip" + (st.silenceSkip ? " on" : ""), `⚡ ${t("audSilence")}${st.savedSec > 0 ? ` (${st.savedSec}s)` : ""}`);
      silB.type = "button";
      silB.onclick = () => { if (studio) studio.setSilenceSkip(!st.silenceSkip); onMutated(true); };
      const pitB = el("button", "yta-ao-chip" + (st.preservesPitch ? " on" : ""), t("audPitch"));
      pitB.type = "button";
      pitB.onclick = () => { if (studio) studio.setPreservesPitch(!st.preservesPitch); onMutated(true); };
      const dubB = el("button", "yta-ao-chip" + (dubEnabled ? " on" : ""), `🔊 ${t("audDub")}`);
      dubB.type = "button";
      dubB.onclick = () => onToggleDub();
      const pipB = el("button", "yta-ao-chip" + (pipActive ? " on" : ""), `⧉ ${t("audPip")}`);
      pipB.type = "button";
      pipB.onclick = () => onLaunchPip();
      const rstB = el("button", "yta-ao-chip danger", t("audReset"));
      rstB.type = "button";
      rstB.onclick = () => onReset();
      utilRow.append(silB, pitB, dubB, pipB, rstB);

      proBox.append(boostRow, hpfRow, lpfRow, widRow, dynRow, eqGrid, utilRow);
      proSec.append(proBox);
    }
    wrap.append(proSec);
    container.append(wrap);

    // ==== 5. Lightweight Live FFT Canvas Loop (auto-stops when tab unmounts!) ====
    let rafId = 0;
    let stopped = false;
    const g2d = canvas.getContext ? canvas.getContext("2d") : null;

    function drawFrame() {
      if (stopped || !canvas.isConnected) {
        stopped = true;
        return;
      }
      if (g2d) {
        const W = canvas.width;
        const H = canvas.height;
        g2d.clearRect(0, 0, W, H);
        const cs = getComputedStyle(wrap);
        const acc = (cs.getPropertyValue("--accent") || "#38bdf8").trim() || "#38bdf8";
        const frame = studio && typeof studio.readLiveFrame === "function" ? studio.readLiveFrame(false) : null;
        const bars = 24;
        const bw = (W - (bars - 1) * 3) / bars;

        if (frame && frame.freqBins && frame.rmsDb > -62) {
          const step = Math.max(1, Math.floor(frame.freqBins.length / (bars * 2)));
          for (let i = 0; i < bars; i++) {
            const rawV = frame.freqBins[Math.min(frame.freqBins.length - 1, i * step + 1)] || 0;
            const norm = Math.max(0.08, rawV / 255);
            const bh = Math.max(3, norm * (H - 4));
            g2d.fillStyle = acc;
            g2d.globalAlpha = 0.32 + norm * 0.68;
            g2d.fillRect(i * (bw + 3), H - bh, bw, bh);
          }
          g2d.globalAlpha = 1;
          const pctL = Math.max(2, Math.min(100, ((frame.leftDb + 60) / 60) * 100));
          const pctR = Math.max(2, Math.min(100, ((frame.rightDb + 60) / 60) * 100));
          mL.fill.style.width = `${pctL.toFixed(0)}%`;
          mR.fill.style.width = `${pctR.toFixed(0)}%`;
          dbLbl.textContent = `${Math.round(frame.rmsDb)} dB`;
        } else {
          // Crisp static EQ curve silhouette when video is paused or silent
          for (let i = 0; i < bars; i++) {
            const eqIdx = Math.min(7, Math.floor((i / bars) * 8));
            const db = Number(st.eqGains[eqIdx]) || 0;
            const norm = Math.max(0.14, Math.min(0.92, 0.38 + db / 22));
            const bh = norm * (H - 8);
            g2d.fillStyle = acc;
            g2d.globalAlpha = 0.25 + (st.active ? 0.3 : 0);
            g2d.fillRect(i * (bw + 3), H - bh, bw, bh);
          }
          g2d.globalAlpha = 1;
          mL.fill.style.width = "8%";
          mR.fill.style.width = "8%";
        }
      }
      rafId = requestAnimationFrame(drawFrame);
    }
    drawFrame();

    return {
      stop() {
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
      },
    };
  }

  globalThis.__YTA_AUDIO_UI = Object.freeze({
    PROFILE_ORDER,
    buildMiniEqSvg,
    recipeSpecLine,
    renderAudioTab,
  });
})();
