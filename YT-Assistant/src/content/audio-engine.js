// YT Assistant v10.0 — Pro Headphone Audio Optimization & Mastering DSP Engine
// Real-time Web Audio graph: High-Pass Rumble Filter -> Low-Pass Hiss Filter -> 8-Band Mastering EQ ->
// Stereo Width / Mono Fix / Headphone Crossfeed Matrix -> Volume Boost (50-300%) ->
// Adaptive Dynamics Compressor (Voice / Night / Limiter) -> Brickwall Ear-Safe Limiter ->
// Live Spectrum + L/R Balance Analyser + Smart Silence Skipper + Synced AI Auto-Dubbing + Bilingual PiP.
// 100% Trusted-Types safe (zero innerHTML), lazy single-attach WeakMap AudioContext graph.
(() => {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // 8-Band Headphone Mastering EQ (covers sub-bass, mud, room boxiness, body, speech, vocal clarity, sibilance, air)
  const EQ_BANDS = Object.freeze([
    { freq: 60, type: "lowshelf", label: "60Hz" },
    { freq: 150, type: "peaking", label: "150Hz", q: 1.0 },
    { freq: 350, type: "peaking", label: "350Hz", q: 1.1 },
    { freq: 900, type: "peaking", label: "900Hz", q: 1.0 },
    { freq: 2200, type: "peaking", label: "2.2k", q: 1.1 },
    { freq: 4500, type: "peaking", label: "4.5k", q: 1.1 },
    { freq: 7500, type: "peaking", label: "7.5k", q: 1.3 },
    { freq: 13000, type: "highshelf", label: "13k" },
  ]);

  const COMP_MODES = Object.freeze({
    off: Object.freeze({ threshold: -2, knee: 6, ratio: 1.5, attack: 0.005, release: 0.12 }),
    voice: Object.freeze({ threshold: -20, knee: 14, ratio: 3.5, attack: 0.006, release: 0.16 }),
    night: Object.freeze({ threshold: -30, knee: 20, ratio: 6.5, attack: 0.003, release: 0.22 }),
    limiter: Object.freeze({ threshold: -12, knee: 8, ratio: 8.0, attack: 0.002, release: 0.1 }),
  });

  // 10 Permanent Windows Headphone Audio Modes (every parameter drives real Web Audio DSP nodes!)
  const AUDIO_PROFILES = Object.freeze({
    flat: Object.freeze({
      id: "flat",
      cat: "general",
      icon: "🎧",
      eq: Object.freeze([0, 0, 0, 0, 0, 0, 0, 0]),
      hpf: 20,
      lpf: 20000,
      boost: 100,
      comp: "off",
      width: 100,
      crossfeed: false,
    }),
    podcast: Object.freeze({
      id: "podcast",
      cat: "speech",
      icon: "🎙",
      eq: Object.freeze([-4, -2, -2.5, 1.5, 4.5, 4, -1.5, 1]),
      hpf: 85,
      lpf: 16000,
      boost: 120,
      comp: "voice",
      width: 85,
      crossfeed: true,
    }),
    noise_clean: Object.freeze({
      id: "noise_clean",
      cat: "speech",
      icon: "🧹",
      eq: Object.freeze([-6, -3, -4, 1, 4.5, 3.5, -3.5, -5]),
      hpf: 115,
      lpf: 8200,
      boost: 115,
      comp: "voice",
      width: 80,
      crossfeed: true,
    }),
    mic_rescue: Object.freeze({
      id: "mic_rescue",
      cat: "speech",
      icon: "🛠",
      eq: Object.freeze([-5, -3.5, -5, 2, 6, 5.5, -2.5, 2]),
      hpf: 100,
      lpf: 13500,
      boost: 140,
      comp: "voice",
      width: 75,
      crossfeed: true,
    }),
    ear_safe: Object.freeze({
      id: "ear_safe",
      cat: "speech",
      icon: "🛡",
      eq: Object.freeze([-2, -2.5, -3.5, 0.5, 1.5, -3, -5, -3.5]),
      hpf: 75,
      lpf: 11500,
      boost: 92,
      comp: "limiter",
      width: 90,
      crossfeed: true,
    }),
    night: Object.freeze({
      id: "night",
      cat: "general",
      icon: "🌙",
      eq: Object.freeze([-3, -1, -1.5, 1.5, 3.5, 2, -2.5, -2]),
      hpf: 65,
      lpf: 14000,
      boost: 110,
      comp: "night",
      width: 85,
      crossfeed: true,
    }),
    bass: Object.freeze({
      id: "bass",
      cat: "music",
      icon: "🔊",
      eq: Object.freeze([6.5, 4, -1.5, 0, 1, 2, 0.5, 2.5]),
      hpf: 24,
      lpf: 20000,
      boost: 108,
      comp: "off",
      width: 115,
      crossfeed: false,
    }),
    vocal: Object.freeze({
      id: "vocal",
      cat: "music",
      icon: "🎤",
      eq: Object.freeze([-2, -1.5, -1, 2.5, 5, 5.5, -1, 2.5]),
      hpf: 60,
      lpf: 18500,
      boost: 110,
      comp: "voice",
      width: 95,
      crossfeed: false,
    }),
    instrumental: Object.freeze({
      id: "instrumental",
      cat: "music",
      icon: "🎸",
      eq: Object.freeze([3, 1.5, -1, 0.5, 2, 3.5, 2, 4.5]),
      hpf: 22,
      lpf: 20000,
      boost: 105,
      comp: "off",
      width: 140,
      crossfeed: false,
    }),
    mono_fix: Object.freeze({
      id: "mono_fix",
      cat: "speech",
      icon: "⚖",
      eq: Object.freeze([-3, -1, -1.5, 1, 3.5, 3, -1, 1]),
      hpf: 75,
      lpf: 16000,
      boost: 115,
      comp: "voice",
      width: 0,
      crossfeed: false,
    }),
  });

  // Backward-compatible v9.0 alias map
  const EQ_PRESETS = Object.freeze({
    flat: AUDIO_PROFILES.flat.eq,
    voice: AUDIO_PROFILES.podcast.eq,
    vocal: AUDIO_PROFILES.vocal.eq,
    bass: AUDIO_PROFILES.bass.eq,
    podcast: AUDIO_PROFILES.podcast.eq,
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

  function computePeakDb(samples) {
    if (!samples || !samples.length) return -100;
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
      const a = Math.abs(Number(samples[i]) || 0);
      if (a > peak) peak = a;
    }
    if (peak <= 1e-6) return -100;
    return clamp(20 * Math.log10(peak), -100, 0);
  }

  /**
   * Compute L->L, R->L, L->R, R->R stereo matrix gains for width (0..150%) and headphone crossfeed.
   * width = 0 => pure clean mono sum (0.5 L + 0.5 R to both ears, fixes 1-ear videos!)
   * width = 100 => normal stereo (with optional subtle 14% headphone crossfeed)
   * width = 140 => widened concert stereo stage
   */
  function computeStereoMatrix(widthPct = 100, crossfeed = false) {
    const rawW = Number.isFinite(Number(widthPct)) ? Number(widthPct) : 100;
    const w = clamp(rawW, 0, 150) / 100;
    // Standard M/S matrix: outL = (1+w)/2 * L + (1-w)/2 * R
    let ll = 0.5 * (1 + w);
    let rl = 0.5 * (1 - w);
    if (crossfeed && w > 0.01) {
      // Smooth continuous crossfeed taper so there is zero jump around w=0.25 (at w=1.0: cf=0.14 => ll=0.86, rl=0.14)
      const cf = 0.14 * Math.min(1, w / 0.35);
      const nll = ll * (1 - cf) + rl * cf;
      const nrl = rl * (1 - cf) + ll * cf;
      ll = nll;
      rl = nrl;
    }
    // Normalize gain slightly when widening > 100% to prevent peaks exceeding headroom
    const norm = w > 1 ? 1 / (1 + (w - 1) * 0.35) : 1;
    return {
      ll: Math.round(ll * norm * 1000) / 1000,
      rl: Math.round(rl * norm * 1000) / 1000,
      lr: Math.round(rl * norm * 1000) / 1000,
      rr: Math.round(ll * norm * 1000) / 1000,
    };
  }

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

  function computeDubRate(text, windowSec, baseRate = 1.05) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return clamp(Number(baseRate) || 1.05, 0.75, 2.0);
    const dur = Math.max(1.2, Number(windowSec) || 3.5);
    const estAt1x = clean.length / 14.5;
    const needed = estAt1x / (dur * 0.92);
    const target = Math.max(Number(baseRate) || 1.05, needed);
    return Math.round(clamp(target, 0.85, 1.85) * 100) / 100;
  }

  // ---- Web Audio Mastering Studio Controller (Single-Attach WeakMap Graph, Shared AudioContext) ----
  function createAudioStudio(opts = {}) {
    const videoGraphs = new WeakMap();
    const tracker = createSilenceTracker();
    const getVideo = typeof opts.getVideo === "function" ? opts.getVideo : () => document.querySelector("video");
    const getBaseRate = typeof opts.getBaseRate === "function" ? opts.getBaseRate : () => 1;
    const applyRate = typeof opts.applyRate === "function" ? opts.applyRate : (v, r) => { try { v.playbackRate = r; } catch (_) {} };
    const onState = typeof opts.onState === "function" ? opts.onState : () => {};

    let sharedCtx = null;
    let gestureUnlockHooked = false;
    let pendingAttachVideo = null;
    let drmProtected = false;
    let savedBaseRate = null;

    let enabled = true;
    let bypass = false; // Instant A/B comparison (true = hear raw unprocessed sound!)
    let activeProfile = "flat";
    let customLabel = "";
    let boostPct = 100;
    let eqGains = [0, 0, 0, 0, 0, 0, 0, 0];
    let hpfHz = 20;
    let lpfHz = 20000;
    let compMode = "off";
    let stereoWidth = 100;
    let crossfeed = false;
    let preservesPitch = true;
    let silenceSkip = false;
    let silenceRate = 3.0;
    let duckMult = 1.0;
    let silenceTimer = 0;
    let activeVideo = null;
    let lastRmsDb = -60;

    function isNonFlat() {
      return (
        boostPct !== 100 ||
        hpfHz > 25 ||
        lpfHz < 19500 ||
        compMode !== "off" ||
        stereoWidth !== 100 ||
        crossfeed ||
        eqGains.some((g) => Math.abs(g) > 0.1)
      );
    }

    function needsAudioGraph() {
      return (enabled && !bypass && isNonFlat()) || silenceSkip || duckMult < 0.99;
    }

    function hookGestureUnlock() {
      if (gestureUnlockHooked || typeof window === "undefined") return;
      gestureUnlockHooked = true;
      const unlock = () => {
        if (sharedCtx && sharedCtx.state === "suspended") {
          sharedCtx.resume().catch(() => {});
        }
        if (pendingAttachVideo && needsAudioGraph()) {
          const pv = pendingAttachVideo;
          pendingAttachVideo = null;
          ensureGraph(pv, { fromUserGesture: true });
          syncGraph();
        }
        if ((!sharedCtx || sharedCtx.state === "running") && !pendingAttachVideo) {
          gestureUnlockHooked = false;
          ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.removeEventListener(ev, unlock, true));
        }
      };
      ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
    }

    function isUserActiveNow() {
      try {
        if (navigator.userActivation && (navigator.userActivation.hasBeenActive || navigator.userActivation.isActive)) {
          return true;
        }
      } catch (_) {}
      return false;
    }

    function ensureGraph(video, optsG = {}) {
      if (!video) return null;
      // Never hijack DRM/EME encrypted streams (Web Audio outputs pure silence on protected media!)
      try {
        if (video.mediaKeys) {
          drmProtected = true;
          return null;
        }
        drmProtected = false;
      } catch (_) {}

      const existing = videoGraphs.get(video);
      if (existing) {
        if (existing.ctx && existing.ctx.state === "suspended") {
          existing.ctx.resume().catch(() => {});
          hookGestureUnlock();
        }
        return existing;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;

      // Avoid muting YouTube on cold page load before Chromium autoplay gesture unlocks AudioContext
      if (!optsG.fromUserGesture && !sharedCtx && !isUserActiveNow()) {
        pendingAttachVideo = video;
        hookGestureUnlock();
        return null;
      }

      try {
        // Reuse a single AudioContext across YouTube SPA/Shorts video swaps (prevents OS audio thread leak!)
        if (!sharedCtx || sharedCtx.state === "closed") {
          sharedCtx = new AC();
        }
        const ctx = sharedCtx;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
          hookGestureUnlock();
        }
        const source = ctx.createMediaElementSource(video);

        // Explicit 2-channel speaker upmix so 1-channel mono YouTube tracks play in BOTH ears instead of Left-only!
        const stereoUpmix = ctx.createGain();
        stereoUpmix.channelCount = 2;
        stereoUpmix.channelCountMode = "explicit";
        stereoUpmix.channelInterpretation = "speakers";
        source.connect(stereoUpmix);

        // Pre-DSP raw L/R analyser taps (measures true incoming YouTube audio BEFORE our DSP!)
        const rawSplitter = ctx.createChannelSplitter(2);
        const rawAnalyser = ctx.createAnalyser();
        rawAnalyser.fftSize = 2048;
        rawAnalyser.smoothingTimeConstant = 0.55;
        const rawLeftAnalyser = ctx.createAnalyser();
        rawLeftAnalyser.fftSize = 1024;
        const rawRightAnalyser = ctx.createAnalyser();
        rawRightAnalyser.fftSize = 1024;
        stereoUpmix.connect(rawAnalyser);
        stereoUpmix.connect(rawSplitter);
        rawSplitter.connect(rawLeftAnalyser, 0);
        rawSplitter.connect(rawRightAnalyser, 1);

        // True Dry Bypass branch (bit-clean unprocessed audio when bypass=true, disabled, or flat!)
        const dryGain = ctx.createGain();
        dryGain.gain.value = 0;

        // High-pass (rumble/hum cut) + Low-pass (hiss cut)
        const hpf = ctx.createBiquadFilter();
        hpf.type = "highpass";
        hpf.frequency.value = 20;
        hpf.Q.value = 0.707;

        const lpf = ctx.createBiquadFilter();
        lpf.type = "lowpass";
        lpf.frequency.value = 20000;
        lpf.Q.value = 0.707;

        // 8-Band Mastering EQ
        const filters = EQ_BANDS.map((b) => {
          const f = ctx.createBiquadFilter();
          f.type = b.type;
          f.frequency.value = b.freq;
          if (b.q) f.Q.value = b.q;
          f.gain.value = 0;
          return f;
        });

        // Stereo Width / Mono-Fix / Headphone Crossfeed 2x2 Matrix
        const stSplit = ctx.createChannelSplitter(2);
        const gLL = ctx.createGain(); gLL.gain.value = 1;
        const gRL = ctx.createGain(); gRL.gain.value = 0;
        const gLR = ctx.createGain(); gLR.gain.value = 0;
        const gRR = ctx.createGain(); gRR.gain.value = 1;
        const stMerge = ctx.createChannelMerger(2);

        stSplit.connect(gLL, 0);
        stSplit.connect(gRL, 1);
        stSplit.connect(gLR, 0);
        stSplit.connect(gRR, 1);
        gLL.connect(stMerge, 0, 0);
        gRL.connect(stMerge, 0, 0);
        gLR.connect(stMerge, 0, 1);
        gRR.connect(stMerge, 0, 1);

        // Adaptive Compressor -> Volume Boost -> Ear-Safe Limiter -> Wet Gain -> Post Ducking -> Destination
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -2;
        compressor.knee.value = 6;
        compressor.ratio.value = 1.5;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.12;

        const gainNode = ctx.createGain();
        gainNode.gain.value = 1;

        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -1.2;
        limiter.knee.value = 2;
        limiter.ratio.value = 18;
        limiter.attack.value = 0.001;
        limiter.release.value = 0.08;

        const wetGain = ctx.createGain();
        wetGain.gain.value = 1;

        // Post-DSP Auto-Dubbing ducking node (after compressor/limiter so ducking never fights compression!)
        const duckNode = ctx.createGain();
        duckNode.gain.value = 1;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.78;
        const postSplit = ctx.createChannelSplitter(2);
        const postLeft = ctx.createAnalyser();
        postLeft.fftSize = 512;
        const postRight = ctx.createAnalyser();
        postRight.fftSize = 512;

        // Dry branch
        stereoUpmix.connect(dryGain);
        dryGain.connect(duckNode);

        // Wet DSP branch
        stereoUpmix.connect(hpf);
        hpf.connect(lpf);
        let prev = lpf;
        for (const f of filters) {
          prev.connect(f);
          prev = f;
        }
        prev.connect(stSplit);
        stMerge.connect(compressor);
        compressor.connect(gainNode);
        gainNode.connect(limiter);
        limiter.connect(wetGain);
        wetGain.connect(duckNode);

        duckNode.connect(analyser);
        analyser.connect(postSplit);
        postSplit.connect(postLeft, 0);
        postSplit.connect(postRight, 1);
        analyser.connect(ctx.destination);

        // Restore any fallback v.volume ducking once Web Audio takes over cleanly
        if (video.dataset && video.dataset.ytaOrigVol != null) {
          try { video.volume = clamp(Number(video.dataset.ytaOrigVol), 0, 1); } catch (_) {}
          delete video.dataset.ytaOrigVol;
        }

        const g = {
          ctx,
          source,
          stereoUpmix,
          dryGain,
          wetGain,
          duckNode,
          hpf,
          lpf,
          filters,
          matrix: { gLL, gRL, gLR, gRR },
          gainNode,
          compressor,
          limiter,
          analyser,
          postLeft,
          postRight,
          rawAnalyser,
          rawLeftAnalyser,
          rawRightAnalyser,
          samples: new Float32Array(analyser.fftSize),
          rawFreq: new Uint8Array(rawAnalyser.frequencyBinCount),
          rawFreqFloat: new Float32Array(rawAnalyser.frequencyBinCount),
          rawTime: new Float32Array(rawAnalyser.fftSize),
          lrBufL: new Float32Array(1024),
          lrBufR: new Float32Array(1024),
          postLrBufL: new Float32Array(512),
          postLrBufR: new Float32Array(512),
          visBins: new Uint8Array(analyser.frequencyBinCount),
        };
        videoGraphs.set(video, g);
        return g;
      } catch (_) {
        return null;
      }
    }

    function syncGraph(optsSync = {}) {
      const v = getVideo();
      if (activeVideo && activeVideo !== v && activeVideo.dataset && activeVideo.dataset.ytaOrigVol != null) {
        try { activeVideo.volume = clamp(Number(activeVideo.dataset.ytaOrigVol), 0, 1); } catch (_) {}
        delete activeVideo.dataset.ytaOrigVol;
      }
      activeVideo = v || null;
      if (!v) return false;
      try {
        v.preservesPitch = preservesPitch;
        if ("mozPreservesPitch" in v) v.mozPreservesPitch = preservesPitch;
        if ("webkitPreservesPitch" in v) v.webkitPreservesPitch = preservesPitch;
      } catch (_) {}

      const existing = videoGraphs.get(v);
      if (!existing && !needsAudioGraph()) return true;
      const g = existing || ensureGraph(v, { fromUserGesture: !!optsSync.fromUserGesture });
      if (!g) {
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
      const active = enabled && !bypass && isNonFlat();
      // True A/B crossfade: when bypassed/disabled/flat, route 100% through clean dryGain (zero compressor/limiter!)
      g.dryGain.gain.setTargetAtTime(active ? 0 : 1, now, 0.015);
      g.wetGain.gain.setTargetAtTime(active ? 1 : 0, now, 0.015);
      g.duckNode.gain.setTargetAtTime(clamp(duckMult, 0.08, 1), now, 0.03);

      g.hpf.frequency.setTargetAtTime(active ? clamp(hpfHz, 20, 220) : 20, now, 0.03);
      g.lpf.frequency.setTargetAtTime(active ? clamp(lpfHz, 3500, 20000) : 20000, now, 0.03);
      for (let i = 0; i < g.filters.length; i++) {
        g.filters[i].gain.setTargetAtTime(active ? clamp(eqGains[i] || 0, -12, 12) : 0, now, 0.03);
      }
      const mx = active ? computeStereoMatrix(stereoWidth, crossfeed) : { ll: 1, rl: 0, lr: 0, rr: 1 };
      g.matrix.gLL.gain.setTargetAtTime(mx.ll, now, 0.03);
      g.matrix.gRL.gain.setTargetAtTime(mx.rl, now, 0.03);
      g.matrix.gLR.gain.setTargetAtTime(mx.lr, now, 0.03);
      g.matrix.gRR.gain.setTargetAtTime(mx.rr, now, 0.03);

      const effBoost = active ? boostPct / 100 : 1;
      g.gainNode.gain.setTargetAtTime(clamp(effBoost, 0.25, 3.0), now, 0.035);

      const cm = COMP_MODES[active ? compMode : "off"] || COMP_MODES.off;
      g.compressor.threshold.setTargetAtTime(cm.threshold, now, 0.04);
      g.compressor.knee.setTargetAtTime(cm.knee, now, 0.04);
      g.compressor.ratio.setTargetAtTime(cm.ratio, now, 0.04);
      g.compressor.attack.setTargetAtTime(cm.attack, now, 0.04);
      g.compressor.release.setTargetAtTime(cm.release, now, 0.04);
      return true;
    }

    // Read real-time spectrum + L/R levels for the live visualizer and acoustic analyzer.
    // Passive visualizer (raw=false) NEVER attaches a new AudioContext on flat/disabled videos.
    function readLiveFrame(raw = false) {
      const v = getVideo();
      if (!v) return null;
      const g = raw ? ensureGraph(v, { fromUserGesture: true }) : videoGraphs.get(v) || (needsAudioGraph() ? ensureGraph(v) : null);
      if (!g) return null;
      if (raw) {
        if (v.paused || v.muted || v.volume < 0.02) {
          return {
            sampleRate: g.ctx.sampleRate || 48000,
            fftSize: g.rawAnalyser.fftSize,
            freqBins: new Uint8Array(g.rawFreq.length),
            rmsDb: -100,
            peakDb: -100,
            leftDb: -100,
            rightDb: -100,
            paused: !!v.paused,
            muted: !!v.muted || v.volume < 0.02,
            volume: Number(v.volume) || 0,
          };
        }
        // Compensate HTMLMediaElement.volume (applied pre-WebAudio in Chromium) so YouTube's volume slider never causes false too_quiet!
        const volOffsetDb = v.volume > 0.02 && v.volume < 0.999 ? -20 * Math.log10(v.volume) : 0;
        if (typeof g.rawAnalyser.getFloatFrequencyData === "function") {
          g.rawAnalyser.getFloatFrequencyData(g.rawFreqFloat);
          // Map volume-compensated [-95 dB .. -10 dB] cleanly into 0..255 (avoids -30 dB hard clipping on loud tracks!)
          for (let i = 0; i < g.rawFreq.length; i++) {
            const db = Number.isFinite(g.rawFreqFloat[i]) ? g.rawFreqFloat[i] + volOffsetDb : -100;
            g.rawFreq[i] = Math.round(clamp(((db + 95) / 85) * 255, 0, 255));
          }
        } else {
          g.rawAnalyser.getByteFrequencyData(g.rawFreq);
        }
        g.rawAnalyser.getFloatTimeDomainData(g.rawTime);
        g.rawLeftAnalyser.getFloatTimeDomainData(g.lrBufL);
        g.rawRightAnalyser.getFloatTimeDomainData(g.lrBufR);
        return {
          sampleRate: g.ctx.sampleRate || 48000,
          fftSize: g.rawAnalyser.fftSize,
          freqBins: g.rawFreq,
          rmsDb: clamp(computeRmsDb(g.rawTime) + volOffsetDb, -100, 0),
          peakDb: clamp(computePeakDb(g.rawTime) + volOffsetDb, -100, 0),
          leftDb: clamp(computeRmsDb(g.lrBufL) + volOffsetDb, -100, 0),
          rightDb: clamp(computeRmsDb(g.lrBufR) + volOffsetDb, -100, 0),
          paused: false,
          muted: false,
          volume: Number(v.volume) || 1,
        };
      }
      g.analyser.getByteFrequencyData(g.visBins);
      g.analyser.getFloatTimeDomainData(g.samples);
      g.postLeft.getFloatTimeDomainData(g.postLrBufL);
      g.postRight.getFloatTimeDomainData(g.postLrBufR);
      lastRmsDb = computeRmsDb(g.samples);
      return {
        sampleRate: g.ctx.sampleRate || 48000,
        fftSize: g.analyser.fftSize,
        freqBins: g.visBins,
        rmsDb: lastRmsDb,
        leftDb: computeRmsDb(g.postLrBufL),
        rightDb: computeRmsDb(g.postLrBufR),
      };
    }

    function stopSilenceLoop() {
      if (silenceTimer) {
        clearInterval(silenceTimer);
        silenceTimer = 0;
      }
      const wasSkipping = tracker.getStats().skipping;
      const restore = savedBaseRate != null ? savedBaseRate : getBaseRate();
      savedBaseRate = null;
      tracker.reset();
      if (wasSkipping) {
        const v = getVideo() || activeVideo;
        if (v) applyRate(v, clamp(Number(restore) || 1, 0.25, 4));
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
        const isAd = typeof document !== "undefined" && !!document.querySelector(".ad-showing");
        if (!v || v.paused || v.ended || v.muted || isAd) {
          if (tracker.getStats().skipping && v) {
            const restore = savedBaseRate != null ? savedBaseRate : getBaseRate();
            applyRate(v, clamp(Number(restore) || 1, 0.25, 4));
          }
          savedBaseRate = null;
          tracker.reset();
          return;
        }
        const g = ensureGraph(v, { fromUserGesture: true });
        if (!g) return;
        // Always measure PRE-DSP raw signal (compensated for video.volume) so Auto-Dubbing ducking / Night mode never breaks silence skip!
        g.rawAnalyser.getFloatTimeDomainData(g.rawTime);
        const volOffsetDb = v.volume > 0.02 && v.volume < 0.999 ? -20 * Math.log10(v.volume) : 0;
        const rmsDb = clamp(computeRmsDb(g.rawTime) + volOffsetDb, -100, 0);
        lastRmsDb = rmsDb;
        const wasSkipping = tracker.getStats().skipping;
        // Lock base rate BEFORE accelerating so skipping at 3x never feeds back as the new base rate!
        const base = wasSkipping && savedBaseRate != null ? savedBaseRate : clamp(Number(getBaseRate()) || 1, 0.25, 4);
        const effSkip = Math.max(base + 0.5, silenceRate);
        const st = tracker.step(rmsDb, Date.now(), effSkip, base);
        if (st.skipping && !wasSkipping) {
          savedBaseRate = base;
          applyRate(v, effSkip);
          onState(getState());
        } else if (!st.skipping && wasSkipping) {
          const restore = savedBaseRate != null ? savedBaseRate : base;
          savedBaseRate = null;
          applyRate(v, restore);
          onState(getState());
        }
      }, 75);
    }

    function applyRecipe(recipe = {}, opts2 = {}) {
      if (!recipe || typeof recipe !== "object") return;
      if (Array.isArray(recipe.eq)) {
        eqGains = EQ_BANDS.map((_, i) => Math.round(clamp(Number(recipe.eq[i]) || 0, -12, 12) * 10) / 10);
      }
      if (Number.isFinite(Number(recipe.hpf))) hpfHz = Math.round(clamp(Number(recipe.hpf), 20, 220));
      if (Number.isFinite(Number(recipe.lpf))) lpfHz = Math.round(clamp(Number(recipe.lpf), 3500, 20000));
      if (Number.isFinite(Number(recipe.boost))) boostPct = Math.round(clamp(Number(recipe.boost), 50, 300));
      if (recipe.comp && COMP_MODES[recipe.comp]) compMode = recipe.comp;
      if (Number.isFinite(Number(recipe.width))) stereoWidth = Math.round(clamp(Number(recipe.width), 0, 150));
      if (typeof recipe.crossfeed === "boolean") crossfeed = recipe.crossfeed;
      activeProfile = String(recipe.id || "custom");
      customLabel = String(recipe.label || "");
      enabled = true;
      bypass = false;
      syncGraph({ fromUserGesture: !opts2.silent });
      if (!opts2.silent) onState(getState());
    }

    function applyProfile(id, opts2 = {}) {
      const alias = { voice: "podcast" }[id] || id;
      const prof = AUDIO_PROFILES[alias] || AUDIO_PROFILES.flat;
      applyRecipe(prof, opts2);
    }

    function setEnabled(on) {
      enabled = !!on;
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setBypass(on) {
      bypass = !!on;
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setBoost(pct) {
      const raw = Number(pct);
      boostPct = Math.round(clamp(Number.isFinite(raw) ? raw : 100, 50, 300));
      activeProfile = "custom";
      customLabel = "";
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setEqPreset(name) {
      applyProfile(name);
    }

    function setEqBand(idx, db) {
      if (idx < 0 || idx >= EQ_BANDS.length) return;
      eqGains = eqGains.slice();
      const raw = Number(db);
      eqGains[idx] = Math.round(clamp(Number.isFinite(raw) ? raw : 0, -12, 12) * 10) / 10;
      activeProfile = "custom";
      customLabel = "";
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setHpf(hz) {
      const raw = Number(hz);
      hpfHz = Math.round(clamp(Number.isFinite(raw) ? raw : 20, 20, 220));
      activeProfile = "custom";
      customLabel = "";
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setLpf(hz) {
      const raw = Number(hz);
      lpfHz = Math.round(clamp(Number.isFinite(raw) ? raw : 20000, 3500, 20000));
      activeProfile = "custom";
      customLabel = "";
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setCompMode(mode) {
      compMode = COMP_MODES[mode] ? mode : "off";
      activeProfile = "custom";
      customLabel = "";
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setStereoWidth(pct) {
      const raw = Number(pct);
      // Do NOT use `Number(pct) || 100` — 0 is MONO!
      stereoWidth = Math.round(clamp(Number.isFinite(raw) ? raw : 100, 0, 150));
      activeProfile = "custom";
      customLabel = "";
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setCrossfeed(on) {
      crossfeed = !!on;
      activeProfile = "custom";
      customLabel = "";
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setPreservesPitch(on) {
      preservesPitch = !!on;
      syncGraph({ fromUserGesture: true });
      onState(getState());
    }

    function setSilenceSkip(on, rate) {
      silenceSkip = !!on;
      if (Number.isFinite(Number(rate))) silenceRate = clamp(Number(rate), 1.75, 5.0);
      if (silenceSkip) {
        syncGraph({ fromUserGesture: true });
        startSilenceLoop();
      } else {
        stopSilenceLoop();
      }
      onState(getState());
    }

    function setDuck(mult) {
      const raw = Number(mult);
      duckMult = clamp(Number.isFinite(raw) ? raw : 1, 0.08, 1);
      syncGraph({ fromUserGesture: true });
    }

    function resetAll(optsR = {}) {
      enabled = true;
      bypass = false;
      activeProfile = "flat";
      customLabel = "";
      boostPct = 100;
      eqGains = [0, 0, 0, 0, 0, 0, 0, 0];
      hpfHz = 20;
      lpfHz = 20000;
      compMode = "off";
      stereoWidth = 100;
      crossfeed = false;
      preservesPitch = true;
      silenceSkip = false;
      duckMult = 1.0;
      stopSilenceLoop();
      syncGraph({ fromUserGesture: !optsR.silent });
      if (!optsR.silent) onState(getState());
    }

    function exportRecipe() {
      return {
        id: activeProfile,
        label: customLabel,
        eq: eqGains.slice(),
        hpf: hpfHz,
        lpf: lpfHz,
        boost: boostPct,
        comp: compMode,
        width: stereoWidth,
        crossfeed,
      };
    }

    function getState() {
      const sl = tracker.getStats();
      return {
        enabled,
        bypass,
        active: enabled && !bypass && isNonFlat(),
        drmProtected,
        activeProfile,
        eqPreset: activeProfile,
        customLabel,
        boostPct,
        eqGains: eqGains.slice(),
        hpfHz,
        lpfHz,
        compMode,
        stereoWidth,
        duckMult,
        crossfeed,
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
      readLiveFrame,
      applyProfile,
      applyRecipe,
      exportRecipe,
      setEnabled,
      setBypass,
      setBoost,
      setEqPreset,
      setEqBand,
      setHpf,
      setLpf,
      setCompMode,
      setStereoWidth,
      setCrossfeed,
      setPreservesPitch,
      setSilenceSkip,
      setDuck,
      resetAll,
      getState,
    };
  }

  // ---- Synced AI Auto-Dubbing Controller with Auto-Ducking ----
  const VOICE_LANG_MAP = { uz: "uz", ru: "ru", en: "en", tr: "tr", de: "de", fr: "fr", es: "es", ar: "ar", ja: "ja", ko: "ko", zh: "zh" };
  let cachedVoices = [];
  if (typeof window !== "undefined" && window.speechSynthesis) {
    try {
      cachedVoices = window.speechSynthesis.getVoices() || [];
      window.speechSynthesis.addEventListener?.("voiceschanged", () => {
        try { cachedVoices = window.speechSynthesis.getVoices() || []; } catch (_) {}
      });
    } catch (_) {}
  }

  function pickVoice(langCode) {
    try {
      const live = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      const voices = live && live.length ? live : cachedVoices;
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
    let uttGen = 0; // Guards against stale canceled utterance onerror un-ducking active speech!

    function restoreDuck(gen = null) {
      if (gen !== null && gen !== uttGen) return;
      clearTimeout(safetyTimer);
      safetyTimer = 0;
      if (speaking) {
        speaking = false;
        onDuck(1.0);
        onStatus({ enabled, speaking: false });
      }
    }

    function cancelSpeech() {
      uttGen++;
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
        lastCueKey = ""; // Allow resuming the interrupted cue cleanly on unpause
        cancelSpeech();
        return false;
      }
      const clean = String(text || "").replace(/\s+/g, " ").trim();
      if (!clean || !key || key === lastCueKey) return false;
      if (typeof window.speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return false;

      lastCueKey = key;
      const myGen = ++uttGen;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(clean);
        const rawLc = String(lang || "en").trim();
        const lc = VOICE_LANG_MAP[rawLc.toLowerCase()] || rawLc;
        utt.lang = lc.includes("-") ? lc : lc === "uz" ? "uz-UZ" : lc === "ru" ? "ru-RU" : lc === "en" ? "en-US" : lc;
        const v = pickVoice(lc);
        if (v) utt.voice = v;
        utt.rate = computeDubRate(clean, windowSec, baseRate);
        utt.onstart = () => {
          if (myGen !== uttGen) return;
          speaking = true;
          onDuck(duckLevel);
          onStatus({ enabled, speaking: true, missingVoice: !v });
        };
        utt.onend = () => restoreDuck(myGen);
        utt.onerror = () => restoreDuck(myGen);
        speaking = true;
        onDuck(duckLevel);
        onStatus({ enabled, speaking: true, missingVoice: !v });
        clearTimeout(safetyTimer);
        safetyTimer = setTimeout(() => restoreDuck(myGen), Math.max(4000, Math.min(20000, (Number(windowSec) || 5) * 1800)));
        window.speechSynthesis.speak(utt);
        return true;
      } catch (_) {
        restoreDuck(myGen);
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
            if (placeholder.parentNode && placeholder.parentNode.isConnected) {
              placeholder.parentNode.insertBefore(video, placeholder);
              placeholder.remove();
            } else if (origParent && origParent.isConnected) {
              origParent.append(video);
            } else {
              const host = document.querySelector("#movie_player .html5-video-container, #shorts-player .html5-video-container");
              if (host) host.append(video);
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
          video,
          getVideo: () => (restored ? null : video),
          close() {
            restoreVideo();
            try { pipWin.close(); } catch (_) {}
          },
        };
      } catch (_) {}
    }

    if (typeof video.requestPictureInPicture === "function") {
      try {
        if (document.pictureInPictureElement === video) {
          await document.exitPictureInPicture();
          return { ok: true, mode: "standard-pip-closed" };
        }
        await video.requestPictureInPicture();
        const onLeave = () => {
          video.removeEventListener("leavepictureinpicture", onLeave);
          if (typeof onClose === "function") onClose();
        };
        video.addEventListener("leavepictureinpicture", onLeave, { once: true });
        return {
          ok: true,
          mode: "standard-pip",
          video,
          getVideo: () => (document.pictureInPictureElement === video ? video : null),
          close() {
            try { if (document.pictureInPictureElement === video) document.exitPictureInPicture(); } catch (_) {}
          },
        };
      } catch (e) {
        return { ok: false, reason: String((e && e.message) || e) };
      }
    }
    return { ok: false, reason: "unsupported" };
  }

  globalThis.__YTA_AUDIO = Object.freeze({
    EQ_BANDS,
    EQ_PRESETS,
    COMP_MODES,
    AUDIO_PROFILES,
    computeRmsDb,
    computePeakDb,
    computeStereoMatrix,
    createSilenceTracker,
    computeDubRate,
    createAudioStudio,
    createAutoDubber,
    openBilingualPiP,
  });
})();
