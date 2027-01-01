// YT Assistant v9.0 — Pro Audio Studio (Web Audio 5-Band EQ, 300% Volume Boost, Smart Silence Skipper),
// Synced AI Auto-Dubbing with Auto-Ducking, and Document Picture-in-Picture with Live Bilingual Subtitles.
// 100% Trusted-Types safe (zero innerHTML), lazy single-attach WeakMap AudioContext graph.
(() => {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const EQ_BANDS = Object.freeze([
    { freq: 60, type: "lowshelf", label: "60Hz" },
    { freq: 230, type: "peaking", label: "230Hz", q: 1.0 },
    { freq: 910, type: "peaking", label: "910Hz", q: 1.0 },
    { freq: 3600, type: "peaking", label: "3.6kHz", q: 1.0 },
    { freq: 14000, type: "highshelf", label: "14kHz" },
  ]);

  const EQ_PRESETS = Object.freeze({
    flat: Object.freeze([0, 0, 0, 0, 0]),
    voice: Object.freeze([-4, 1, 5, 4, 1]),
    vocal: Object.freeze([-3, 0, 4, 6, 2]),
    bass: Object.freeze([6, 4, 0, 1, 2]),
    podcast: Object.freeze([-5, 2, 4, 3, -1]),
  });

  // ---- Pure DSP & Timing Helpers (Unit-Testable) ----
  function computeRmsDb(samples) {
    if (!samples || !samples.length) return -100;
    let sumSq = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = Number(samples[i]) || 0;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / samples.length);
    if (rms <= 1e-6) return -100;
    return clamp(20 * Math.log10(rms), -100, 0);
  }

  /**
   * Pure Smart Silence Skipper state machine with hysteresis to prevent rapid chatter.
   */
  function createSilenceTracker(opts = {}) {
    let thresholdDb = Number.isFinite(opts.thresholdDb) ? opts.thresholdDb : -38;
    let minSilenceMs = Number.isFinite(opts.minSilenceMs) ? opts.minSilenceMs : 380;
    let hysteresisDb = Number.isFinite(opts.hysteresisDb) ? opts.hysteresisDb : 3;
    let silenceStartAt = 0;
    let skipping = false;
    let lastTickAt = 0;
    let savedSec = 0;

    return {
      configure(cfg = {}) {
        if (Number.isFinite(cfg.thresholdDb)) thresholdDb = clamp(cfg.thresholdDb, -65, -15);
        if (Number.isFinite(cfg.minSilenceMs)) minSilenceMs = clamp(cfg.minSilenceMs, 120, 2000);
      },
      reset() {
        silenceStartAt = 0;
        skipping = false;
        lastTickAt = 0;
      },
      step(rmsDb, nowMs = Date.now(), skipRate = 3, baseRate = 1) {
        const dt = lastTickAt > 0 ? clamp((nowMs - lastTickAt) / 1000, 0, 0.5) : 0;
        lastTickAt = nowMs;
        if (skipping) {
          if (rmsDb > thresholdDb + hysteresisDb) {
            skipping = false;
            silenceStartAt = 0;
          } else if (skipRate > baseRate) {
            savedSec += dt * (1 - baseRate / skipRate);
          }
        } else {
          if (rmsDb <= thresholdDb) {
            if (!silenceStartAt) silenceStartAt = nowMs;
            if (nowMs - silenceStartAt >= minSilenceMs) {
              skipping = true;
            }
          } else {
            silenceStartAt = 0;
          }
        }
        return { skipping, rmsDb: Math.round(rmsDb * 10) / 10, savedSec: Math.round(savedSec * 10) / 10 };
      },
      getStats() {
        return { skipping, savedSec: Math.round(savedSec * 10) / 10, thresholdDb, minSilenceMs };
      },
    };
  }

  /**
   * Compute optimal speechSynthesis utterance rate so translated cue fits its time window cleanly.
   */
  function computeDubRate(text, windowSec, baseRate = 1.05) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return clamp(Number(baseRate) || 1.05, 0.75, 2.0);
    const dur = Math.max(1.2, Number(windowSec) || 3.5);
    // Average comfortable speech is ~14.5 chars/sec at 1.0x
    const estAt1x = clean.length / 14.5;
    const needed = estAt1x / (dur * 0.92);
    const target = Math.max(Number(baseRate) || 1.05, needed);
    return Math.round(clamp(target, 0.85, 1.85) * 100) / 100;
  }

  // ---- Web Audio Studio Controller (Single-Attach WeakMap Graph) ----
  function createAudioStudio(opts = {}) {
    const videoGraphs = new WeakMap();
    const tracker = createSilenceTracker();
    const getVideo = typeof opts.getVideo === "function" ? opts.getVideo : () => document.querySelector("video");
    const getBaseRate = typeof opts.getBaseRate === "function" ? opts.getBaseRate : () => 1;
    const applyRate = typeof opts.applyRate === "function" ? opts.applyRate : (v, r) => { try { v.playbackRate = r; } catch (_) {} };
    const onState = typeof opts.onState === "function" ? opts.onState : () => {};

    let boostPct = 100; // 100..300
    let eqPreset = "flat";
    let eqGains = [0, 0, 0, 0, 0];
    let preservesPitch = true;
    let silenceSkip = false;
    let silenceRate = 3.0;
    let duckMult = 1.0; // 1.0 normal, ~0.2 while auto-dubbing speaks
    let silenceTimer = 0;
    let activeVideo = null;
    let lastRmsDb = -60;

    function needsAudioGraph() {
      return boostPct !== 100 || eqGains.some((g) => Math.abs(g) > 0.1) || silenceSkip || duckMult < 0.99;
    }

    function ensureGraph(video) {
      if (!video) return null;
      const existing = videoGraphs.get(video);
      if (existing) {
        if (existing.ctx && existing.ctx.state === "suspended") {
          existing.ctx.resume().catch(() => {});
        }
        return existing;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        const ctx = new AC();
        const source = ctx.createMediaElementSource(video);
        const filters = EQ_BANDS.map((b) => {
          const f = ctx.createBiquadFilter();
          f.type = b.type;
          f.frequency.value = b.freq;
          if (b.q) f.Q.value = b.q;
          f.gain.value = 0;
          return f;
        });
        const gainNode = ctx.createGain();
        gainNode.gain.value = 1;
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -3;
        compressor.knee.value = 12;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.12;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        const samples = new Float32Array(analyser.fftSize);

        let prev = source;
        for (const f of filters) {
          prev.connect(f);
          prev = f;
        }
        prev.connect(gainNode);
        gainNode.connect(compressor);
        compressor.connect(analyser);
        analyser.connect(ctx.destination);

        const g = { ctx, source, filters, gainNode, compressor, analyser, samples };
        videoGraphs.set(video, g);
        return g;
      } catch (_) {
        return null;
      }
    }

    function syncGraph() {
      const v = getVideo();
      activeVideo = v || null;
      if (!v) return false;
      try {
        v.preservesPitch = preservesPitch;
        if ("mozPreservesPitch" in v) v.mozPreservesPitch = preservesPitch;
        if ("webkitPreservesPitch" in v) v.webkitPreservesPitch = preservesPitch;
      } catch (_) {}

      const existing = videoGraphs.get(v);
      if (!existing && !needsAudioGraph()) return true;
      const g = existing || ensureGraph(v);
      if (!g) {
        // Fallback when AudioContext is unavailable: use native video.volume for ducking
        if (duckMult < 0.99) {
          if (v.dataset.ytaOrigVol == null) v.dataset.ytaOrigVol = String(v.volume);
          try { v.volume = clamp(Number(v.dataset.ytaOrigVol) * duckMult, 0.05, 1); } catch (_) {}
        } else if (v.dataset.ytaOrigVol != null) {
          try { v.volume = clamp(Number(v.dataset.ytaOrigVol), 0, 1); } catch (_) {}
          delete v.dataset.ytaOrigVol;
        }
        return false;
      }
      const now = g.ctx.currentTime;
      const targetGain = clamp((boostPct / 100) * duckMult, 0.05, 3.0);
      g.gainNode.gain.setTargetAtTime(targetGain, now, 0.035);
      for (let i = 0; i < g.filters.length; i++) {
        g.filters[i].gain.setTargetAtTime(clamp(eqGains[i] || 0, -12, 12), now, 0.035);
      }
      return true;
    }

    function stopSilenceLoop() {
      if (silenceTimer) {
        clearInterval(silenceTimer);
        silenceTimer = 0;
      }
      const wasSkipping = tracker.getStats().skipping;
      tracker.reset();
      if (wasSkipping) {
        const v = getVideo() || activeVideo;
        if (v) applyRate(v, getBaseRate());
      }
    }

    function startSilenceLoop() {
      if (silenceTimer) return;
      silenceTimer = setInterval(() => {
        if (!silenceSkip) {
          stopSilenceLoop();
          return;
        }
        const v = getVideo();
        if (!v || v.paused || v.ended || v.muted) {
          if (tracker.getStats().skipping && v) applyRate(v, getBaseRate());
          tracker.reset();
          return;
        }
        const g = ensureGraph(v);
        if (!g) return;
        g.analyser.getFloatTimeDomainData(g.samples);
        const rmsDb = computeRmsDb(g.samples);
        lastRmsDb = rmsDb;
        const base = clamp(Number(getBaseRate()) || 1, 0.25, 4);
        const effSkip = Math.max(base + 0.5, silenceRate);
        const wasSkipping = tracker.getStats().skipping;
        const st = tracker.step(rmsDb, Date.now(), effSkip, base);
        if (st.skipping && !wasSkipping) {
          applyRate(v, effSkip);
          onState(getState());
        } else if (!st.skipping && wasSkipping) {
          applyRate(v, base);
          onState(getState());
        }
      }, 75);
    }

    function setBoost(pct) {
      boostPct = Math.round(clamp(Number(pct) || 100, 50, 300));
      syncGraph();
      onState(getState());
    }

    function setEqPreset(name) {
      const key = EQ_PRESETS[name] ? name : "flat";
      eqPreset = key;
      eqGains = EQ_PRESETS[key].slice();
      syncGraph();
      onState(getState());
    }

    function setEqBand(idx, db) {
      if (idx < 0 || idx >= EQ_BANDS.length) return;
      eqGains = eqGains.slice();
      eqGains[idx] = Math.round(clamp(Number(db) || 0, -12, 12) * 10) / 10;
      eqPreset = "custom";
      syncGraph();
      onState(getState());
    }

    function setPreservesPitch(on) {
      preservesPitch = !!on;
      syncGraph();
      onState(getState());
    }

    function setSilenceSkip(on, rate) {
      silenceSkip = !!on;
      if (Number.isFinite(Number(rate))) silenceRate = clamp(Number(rate), 1.75, 5.0);
      if (silenceSkip) {
        syncGraph();
        startSilenceLoop();
      } else {
        stopSilenceLoop();
      }
      onState(getState());
    }

    function setDuck(mult) {
      duckMult = clamp(Number(mult) || 1, 0.08, 1);
      syncGraph();
    }

    function resetAll() {
      boostPct = 100;
      eqPreset = "flat";
      eqGains = [0, 0, 0, 0, 0];
      preservesPitch = true;
      silenceSkip = false;
      duckMult = 1.0;
      stopSilenceLoop();
      syncGraph();
      onState(getState());
    }

    function getState() {
      const sl = tracker.getStats();
      return {
        boostPct,
        eqPreset,
        eqGains: eqGains.slice(),
        preservesPitch,
        silenceSkip,
        silenceRate,
        skippingNow: sl.skipping,
        savedSec: sl.savedSec,
        rmsDb: Math.round(lastRmsDb),
        ducking: duckMult < 0.99,
      };
    }

    return {
      syncGraph,
      setBoost,
      setEqPreset,
      setEqBand,
      setPreservesPitch,
      setSilenceSkip,
      setDuck,
      resetAll,
      getState,
    };
  }

  // ---- Synced AI Auto-Dubbing Controller with Auto-Ducking ----
  const VOICE_LANG_MAP = { uz: "uz", ru: "ru", en: "en" };

  function pickVoice(langCode) {
    try {
      const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      if (!voices || !voices.length) return null;
      const pfx = String(langCode || "en").toLowerCase().slice(0, 2);
      return (
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(pfx) && /google|natural|neural|online/i.test(v.name)) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(pfx)) ||
        null
      );
    } catch (_) {
      return null;
    }
  }

  function createAutoDubber(opts = {}) {
    const onDuck = typeof opts.onDuck === "function" ? opts.onDuck : () => {};
    const onStatus = typeof opts.onStatus === "function" ? opts.onStatus : () => {};
    let enabled = false;
    let duckLevel = 0.2;
    let baseRate = 1.08;
    let lastCueKey = "";
    let speaking = false;
    let safetyTimer = 0;

    function restoreDuck() {
      clearTimeout(safetyTimer);
      safetyTimer = 0;
      if (speaking) {
        speaking = false;
        onDuck(1.0);
        onStatus({ enabled, speaking: false });
      }
    }

    function cancelSpeech() {
      try {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
      } catch (_) {}
      restoreDuck();
    }

    function setEnabled(on) {
      enabled = !!on;
      lastCueKey = "";
      if (!enabled) cancelSpeech();
      onStatus({ enabled, speaking });
    }

    function configure({ duck, rate } = {}) {
      if (Number.isFinite(Number(duck))) duckLevel = clamp(Number(duck), 0.08, 0.85);
      if (Number.isFinite(Number(rate))) baseRate = clamp(Number(rate), 0.8, 1.8);
    }

    function onCue({ key, text, lang = "uz", windowSec = 4, paused = false } = {}) {
      if (!enabled) return false;
      if (paused) {
        cancelSpeech();
        return false;
      }
      const clean = String(text || "").replace(/\s+/g, " ").trim();
      if (!clean || !key || key === lastCueKey) return false;
      if (typeof window.speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return false;

      lastCueKey = key;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(clean);
        const lc = VOICE_LANG_MAP[lang] || lang || "en";
        utt.lang = lc === "uz" ? "uz-UZ" : lc === "ru" ? "ru-RU" : "en-US";
        const v = pickVoice(lc);
        if (v) utt.voice = v;
        utt.rate = computeDubRate(clean, windowSec, baseRate);
        utt.onstart = () => {
          speaking = true;
          onDuck(duckLevel);
          onStatus({ enabled, speaking: true });
        };
        utt.onend = restoreDuck;
        utt.onerror = restoreDuck;
        speaking = true;
        onDuck(duckLevel);
        onStatus({ enabled, speaking: true });
        clearTimeout(safetyTimer);
        safetyTimer = setTimeout(restoreDuck, Math.max(4000, Math.min(20000, (Number(windowSec) || 5) * 1800)));
        window.speechSynthesis.speak(utt);
        return true;
      } catch (_) {
        restoreDuck();
        return false;
      }
    }

    function resetCue() {
      lastCueKey = "";
      cancelSpeech();
    }

    return {
      setEnabled,
      isEnabled: () => enabled,
      isSpeaking: () => speaking,
      configure,
      onCue,
      resetCue,
      stop: () => setEnabled(false),
    };
  }

  // ---- Document Picture-in-Picture with Live Bilingual Subtitles & Quick Controls ----
  async function openBilingualPiP({ video, getCaption, getState, onAction, onClose } = {}) {
    if (!video) return { ok: false, reason: "no_video" };

    // Preferred path: Chromium Document Picture-in-Picture API (rich subtitles + controls!)
    if (window.documentPictureInPicture && typeof window.documentPictureInPicture.requestWindow === "function") {
      try {
        if (window.documentPictureInPicture.window) {
          window.documentPictureInPicture.window.close();
        }
        const pipWin = await window.documentPictureInPicture.requestWindow({ width: 540, height: 375 });
        const doc = pipWin.document;
        doc.title = "YT Assistant — Bilingual PiP";

        const style = doc.createElement("style");
        style.textContent =
          "*{box-sizing:border-box;margin:0;padding:0}" +
          "body{background:#0b0e14;color:#f1f5f9;font:13px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;height:100vh;overflow:hidden}" +
          ".stage{position:relative;flex:1;min-height:0;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden}" +
          ".stage video{width:100%!important;height:100%!important;position:static!important;object-fit:contain!important;max-width:100%!important;max-height:100%!important}" +
          ".caps{position:absolute;left:10px;right:10px;bottom:10px;display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:none;text-align:center}" +
          ".cap-main{background:rgba(10,14,22,.84);color:#fff;padding:4px 10px;border-radius:8px;font-size:15px;font-weight:700;max-width:96%;box-shadow:0 4px 14px rgba(0,0,0,.55)}" +
          ".cap-sub{background:rgba(10,14,22,.74);color:#cbd5e1;padding:2px 8px;border-radius:6px;font-size:12.5px;max-width:94%}" +
          ".cap-main:empty,.cap-sub:empty{display:none}" +
          ".bar{display:flex;align-items:center;gap:5px;padding:7px 10px;background:#131722;border-top:1px solid rgba(255,255,255,.12);flex:none}" +
          ".btn{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#f8fafc;border-radius:7px;padding:5px 9px;font:600 11.5px/1 inherit;cursor:pointer}" +
          ".btn:hover{background:rgba(255,255,255,.15)}.btn.on{background:#38bdf8;color:#051926;border-color:transparent}" +
          ".sp{margin-left:auto;font:600 11px ui-monospace,monospace;color:#94a3b8}";
        doc.head.append(style);

        const origParent = video.parentNode;
        const origNext = video.nextSibling;
        const origStyle = video.getAttribute("style") || "";
        const placeholder = document.createComment("yta-pip-video-slot");
        if (origParent) origParent.insertBefore(placeholder, origNext);

        const stage = doc.createElement("div");
        stage.className = "stage";
        stage.append(video);

        const caps = doc.createElement("div");
        caps.className = "caps";
        const capMain = doc.createElement("div");
        capMain.className = "cap-main";
        const capSub = doc.createElement("div");
        capSub.className = "cap-sub";
        caps.append(capMain, capSub);
        stage.append(caps);

        const bar = doc.createElement("div");
        bar.className = "bar";
        const mkBtn = (txt, act) => {
          const b = doc.createElement("button");
          b.type = "button";
          b.className = "btn";
          b.textContent = txt;
          b.onclick = () => onAction && onAction(act);
          return b;
        };
        const bBack = mkBtn("−5s", "back");
        const bPlay = mkBtn("⏯", "play");
        const bFwd = mkBtn("+5s", "fwd");
        const bSpd = mkBtn("1×", "speed");
        const bDub = mkBtn("🎙 Dub", "dub");
        const bRet = mkBtn("↩", "close");
        const info = doc.createElement("span");
        info.className = "sp";
        bar.append(bBack, bPlay, bFwd, bSpd, bDub, info, bRet);

        doc.body.append(stage, bar);

        let restored = false;
        let timer = 0;
        const restoreVideo = () => {
          if (restored) return;
          restored = true;
          clearInterval(timer);
          try {
            if (origStyle) video.setAttribute("style", origStyle);
            else video.removeAttribute("style");
            if (placeholder.parentNode) {
              placeholder.parentNode.insertBefore(video, placeholder);
              placeholder.remove();
            } else if (origParent) {
              origParent.append(video);
            }
          } catch (_) {}
          if (typeof onClose === "function") onClose();
        };

        bRet.onclick = () => {
          restoreVideo();
          try { pipWin.close(); } catch (_) {}
        };
        pipWin.addEventListener("pagehide", restoreVideo, { once: true });

        const sync = () => {
          if (restored || pipWin.closed) {
            restoreVideo();
            return;
          }
          const c = typeof getCaption === "function" ? getCaption() : null;
          capMain.textContent = (c && c.main) || "";
          capSub.textContent = (c && c.sub) || "";
          const st = typeof getState === "function" ? getState() : {};
          bPlay.textContent = video.paused ? "▶" : "⏸";
          bSpd.textContent = `${Math.round((video.playbackRate || 1) * 100) / 100}×`;
          bDub.classList.toggle("on", !!st.dubbing);
          info.textContent = st.timeLabel || "";
        };
        sync();
        timer = setInterval(sync, 180);

        return {
          ok: true,
          mode: "document-pip",
          close() {
            restoreVideo();
            try { pipWin.close(); } catch (_) {}
          },
        };
      } catch (_) {
        // Fall through to standard PiP
      }
    }

    // Fallback: Standard HTMLVideoElement Picture-in-Picture
    if (typeof video.requestPictureInPicture === "function") {
      try {
        if (document.pictureInPictureElement === video) {
          await document.exitPictureInPicture();
          return { ok: true, mode: "standard-pip-closed" };
        }
        await video.requestPictureInPicture();
        return { ok: true, mode: "standard-pip" };
      } catch (e) {
        return { ok: false, reason: String((e && e.message) || e) };
      }
    }
    return { ok: false, reason: "unsupported" };
  }

  globalThis.__YTA_AUDIO = Object.freeze({
    EQ_BANDS,
    EQ_PRESETS,
    computeRmsDb,
    createSilenceTracker,
    computeDubRate,
    createAudioStudio,
    createAutoDubber,
    openBilingualPiP,
  });
})();
