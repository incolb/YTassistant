// YT Assistant v10.0 — Live Video Acoustic Analyzer & Adaptive Headphone Mastering Recommender
// Measures real FFT spectrum bands, RMS/peak loudness, dynamic crest factor, and L/R stereo imbalance,
// detects exact audio defects (low volume, room mud, rumble, weak voice, harshness, hiss, 1-ear stereo),
// classifies content (Podcast/Speech, Music/Song, Cinema/Vlog), and synthesizes custom 1-click DSP sets!
(() => {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round1 = (v) => Math.round(v * 10) / 10;

  const STRONG_MUSIC_RX = /\b(official\s*(music\s*)?video|mv|lyrics?|remix|concert|live\s*session|instrumental|lo-?fi|soundtrack|ost|ft\.|feat\.|qo'shiq|klip|песня|клип|концерт|альбом|музыка|dj\s*set)\b/i;
  const MUSIC_RX = /\b(official\s*(music\s*)?video|mv|lyrics?|audio|remix|cover|acoustic|concert|live\s*session|beat|instrumental|lo-?fi|soundtrack|ost|ft\.|feat\.|qo'shiq|klip|песня|клип|концерт|альбом|музыка|bass|dj\s*set)\b/i;
  const PODCAST_RX = /\b(podcast|podkast|подкаст|interview|intervyu|интервью|lecture|ma'ruza|лекция|dars|kurs|course|tutorial|review|obzor|обзор|talk|suhbat|tedx?|audiobook|kitob|news|yangilik|tahlil|разбор|эфир)\b/i;

  /**
   * Classify video audio genre from YouTube metadata + optional acoustic cues.
   * Returns "music" | "podcast" | "cinema".
   */
  function classifyContent(meta = {}, metrics = null) {
    if (meta.isMusicVid) return "music";
    const hay = `${meta.title || ""} ${meta.channel || ""} ${meta.category || ""}`;
    if (STRONG_MUSIC_RX.test(hay)) return "music";
    // Check podcast/review/tutorial BEFORE weak generic words like "audio"/"bass" ("Podcast Audio Setup Review" => podcast!)
    if (PODCAST_RX.test(hay)) return "podcast";
    if (MUSIC_RX.test(hay)) return "music";
    if (metrics && metrics.hasSignal) {
      // Strong sub-bass + rich air sparkle typically signals music; concentrated midband signals speech
      if (metrics.bands.sub > 0.22 && metrics.bands.air > 0.09) return "music";
      if (metrics.bands.speech > 0.28 && metrics.bands.sub < 0.16) return "podcast";
    }
    if ((Number(meta.duration) || 0) >= 900) return "podcast";
    return "cinema";
  }

  /**
   * Compute normalized frequency band ratios from a Web Audio FFT byte (0..255) or Float32 dB array.
   * Uses contiguous bands across 20Hz..17.5kHz (zero frequency blind gaps).
   */
  function computeSpectralBands(freqBins, sampleRate = 48000, fftSize = 2048, isFloatOverride = null) {
    if (!freqBins || !freqBins.length) {
      return { sub: 0, mud: 0, body: 0, speech: 0, harsh: 0, hiss: 0, air: 0, energy: 0 };
    }
    let isFloatDb = false;
    if (typeof isFloatOverride === "boolean") {
      isFloatDb = isFloatOverride;
    } else if (freqBins instanceof Float32Array) {
      for (let k = 0; k < Math.min(32, freqBins.length); k++) {
        if (freqBins[k] < 0) { isFloatDb = true; break; }
        if (freqBins[k] > 1) { isFloatDb = false; break; }
      }
    }
    const binHz = sampleRate / Math.max(256, fftSize);
    const avgBand = (loHz, hiHz) => {
      const i0 = Math.max(1, Math.round(loHz / binHz));
      const i1 = Math.min(freqBins.length - 1, Math.max(i0, Math.round(hiHz / binHz)));
      if (i1 < i0) return 0;
      let sum = 0;
      for (let i = i0; i <= i1; i++) {
        const rawV = Number(freqBins[i]);
        if (isFloatDb) {
          sum += clamp((Number.isFinite(rawV) ? rawV + 95 : 0) / 85, 0, 1);
        } else {
          sum += clamp((Number.isFinite(rawV) ? rawV : 0) / 255, 0, 1);
        }
      }
      return sum / (i1 - i0 + 1);
    };

    const raw = {
      sub: avgBand(20, 100),
      mud: avgBand(100, 380),
      body: avgBand(380, 1050),
      speech: avgBand(1050, 4500),
      harsh: avgBand(4500, 9200),
      hiss: avgBand(9200, 17500),
      air: avgBand(10000, 16500),
    };
    const total = raw.sub + raw.mud + raw.body + raw.speech + raw.harsh + raw.hiss;
    if (total <= 0.005) {
      return { sub: 0, mud: 0, body: 0, speech: 0, harsh: 0, hiss: 0, air: 0, energy: 0 };
    }
    return {
      sub: round1((raw.sub / total) * 100) / 100,
      mud: round1((raw.mud / total) * 100) / 100,
      body: round1((raw.body / total) * 100) / 100,
      speech: round1((raw.speech / total) * 100) / 100,
      harsh: round1((raw.harsh / total) * 100) / 100,
      hiss: round1((raw.hiss / total) * 100) / 100,
      air: round1((raw.air / total) * 100) / 100,
      energy: round1(total),
    };
  }

  /**
   * Aggregate multiple live Web Audio frames into one clean acoustic signature using true energetic RMS averaging.
   */
  function aggregateFrames(frames = []) {
    const valid = (Array.isArray(frames) ? frames : []).filter((f) => f && !f.paused && !f.muted && f.freqBins && f.freqBins.length);
    if (!valid.length) {
      return {
        hasSignal: false,
        source: "metadata",
        framesCount: 0,
        avgRmsDb: -60,
        peakDb: -60,
        crestDb: 0,
        lrImbalanceDb: 0,
        dominantEar: "center",
        bands: { sub: 0, mud: 0, body: 0, speech: 0, harsh: 0, hiss: 0, air: 0, energy: 0 },
      };
    }

    const binLen = valid[0].freqBins.length;
    const avgBins = new Float32Array(binLen);
    let rmsPowSum = 0;
    let peakMax = -100;
    let leftPowSum = 0;
    let rightPowSum = 0;
    let activeFrames = 0;

    for (const f of valid) {
      const rDb = Number.isFinite(f.rmsDb) ? f.rmsDb : -100;
      if (rDb > -65) {
        activeFrames++;
        rmsPowSum += Math.pow(10, clamp(rDb, -100, 0) / 10);
        const pDb = Number.isFinite(f.peakDb) ? f.peakDb : rDb;
        if (pDb > peakMax) peakMax = pDb;
        const lDb = Number.isFinite(f.leftDb) ? f.leftDb : rDb;
        const rtDb = Number.isFinite(f.rightDb) ? f.rightDb : rDb;
        leftPowSum += Math.pow(10, clamp(lDb, -100, 0) / 10);
        rightPowSum += Math.pow(10, clamp(rtDb, -100, 0) / 10);
        for (let i = 0; i < binLen; i++) avgBins[i] += Number(f.freqBins[i]) || 0;
      }
    }

    if (activeFrames === 0) {
      return {
        hasSignal: false,
        source: "metadata",
        framesCount: valid.length,
        avgRmsDb: -65,
        peakDb: -65,
        crestDb: 0,
        lrImbalanceDb: 0,
        dominantEar: "center",
        bands: { sub: 0, mud: 0, body: 0, speech: 0, harsh: 0, hiss: 0, air: 0, energy: 0 },
      };
    }

    for (let i = 0; i < binLen; i++) avgBins[i] /= activeFrames;
    // True energetic RMS mean prevents brief inter-word pauses from artificially dragging avgRmsDb down by 10-18 dB!
    const avgRmsDb = round1(clamp(10 * Math.log10(Math.max(1e-10, rmsPowSum / activeFrames)), -100, 0));
    const peakDb = round1(Math.max(avgRmsDb, peakMax));
    const crestDb = round1(Math.max(0, peakDb - avgRmsDb));
    const avgL = 10 * Math.log10(Math.max(1e-10, leftPowSum / activeFrames));
    const avgR = 10 * Math.log10(Math.max(1e-10, rightPowSum / activeFrames));
    const lrDiff = avgL - avgR;
    const lrImbalanceDb = round1(Math.abs(lrDiff));
    const dominantEar = lrImbalanceDb >= 5 ? (lrDiff > 0 ? "left" : "right") : "center";
    const isFloat = valid.some((f) => f.isFloat === true || (f.freqBins instanceof Float32Array && f.freqBins.some((v) => v < 0)));
    const bands = computeSpectralBands(avgBins, valid[0].sampleRate || 48000, valid[0].fftSize || 2048, isFloat);

    return {
      hasSignal: bands.energy > 0.02,
      source: bands.energy > 0.02 ? "live-fft" : "metadata",
      framesCount: activeFrames,
      avgRmsDb,
      peakDb,
      crestDb,
      lrImbalanceDb,
      dominantEar,
      bands,
    };
  }

  /**
   * Diagnose audible headphone issues from measured acoustic signature + content type.
   */
  function diagnoseAudio(metrics, contentType = "podcast") {
    const issues = [];
    if (!metrics || !metrics.hasSignal) return issues;
    const b = metrics.bands || {};

    if (metrics.lrImbalanceDb >= 6.5) {
      issues.push({ code: "lr_imbalance", severity: "high", val: `${metrics.lrImbalanceDb} dB` });
    }
    if (metrics.avgRmsDb < -27) {
      issues.push({ code: "too_quiet", severity: "high", val: `${metrics.avgRmsDb} dB` });
    } else if (metrics.avgRmsDb > -9.5 || (metrics.peakDb > -1.0 && metrics.crestDb < 7)) {
      issues.push({ code: "too_loud", severity: "high", val: `${metrics.avgRmsDb} dB` });
    }
    if (contentType !== "music" && b.sub >= 0.24) {
      issues.push({ code: "low_rumble", severity: "medium", val: `${Math.round(b.sub * 100)}%` });
    }
    if (b.mud >= 0.29) {
      issues.push({ code: "room_mud", severity: "high", val: `${Math.round(b.mud * 100)}%` });
    }
    if (contentType !== "music" && b.speech <= 0.17) {
      issues.push({ code: "weak_voice", severity: "high", val: `${Math.round(b.speech * 100)}%` });
    }
    if (b.harsh >= 0.2) {
      issues.push({ code: "harsh_sibilance", severity: "high", val: `${Math.round(b.harsh * 100)}%` });
    }
    if (b.hiss >= 0.16 && contentType !== "music") {
      issues.push({ code: "high_hiss", severity: "medium", val: `${Math.round(b.hiss * 100)}%` });
    }
    if (metrics.crestDb >= 17) {
      issues.push({ code: "wide_dynamics", severity: "medium", val: `${metrics.crestDb} dB` });
    }
    if (contentType === "music" && b.sub <= 0.15) {
      issues.push({ code: "thin_bass", severity: "info", val: `${Math.round(b.sub * 100)}%` });
    }
    return issues;
  }

  /**
   * Synthesize a bespoke Auto-Master DSP recipe tailored specifically to the measured video defects!
   */
  function synthesizeAutoMaster(metrics, issues = [], contentType = "podcast") {
    const has = (code) => issues.some((i) => i.code === code);
    // Start from genre-appropriate headphone reference curve
    const eq =
      contentType === "music"
        ? [2.5, 1.0, -0.5, 0.5, 1.5, 2.0, 0.5, 2.0]
        : contentType === "podcast"
        ? [-3.5, -1.5, -2.0, 1.0, 3.5, 3.0, -1.0, 1.0]
        : [-1.0, 0.0, -1.0, 0.5, 2.5, 2.0, -0.5, 1.0];

    let hpf = contentType === "music" ? 24 : 80;
    let lpf = contentType === "music" ? 20000 : 16500;
    let boost = contentType === "podcast" ? 112 : 104;
    let comp = contentType === "podcast" ? "voice" : "off";
    let width = contentType === "music" ? 115 : 92;
    let crossfeed = contentType !== "music";

    if (has("lr_imbalance")) {
      width = 0; // Rescue broken 1-ear audio immediately!
      crossfeed = false;
    }
    if (has("too_quiet")) {
      const deficit = Math.max(0, -18 - (metrics ? metrics.avgRmsDb : -30));
      boost = Math.round(clamp(120 + deficit * 8, 125, 240));
      comp = comp === "off" ? "voice" : comp;
    }
    if (has("too_loud")) {
      boost = 88;
      comp = "limiter";
      eq[4] -= 1.0;
      eq[5] -= 2.0;
      eq[6] -= 2.5;
    }
    if (has("low_rumble")) {
      hpf = Math.max(hpf, 115);
      eq[0] = Math.min(eq[0], -6);
    }
    if (has("room_mud")) {
      eq[1] -= 2.5;
      eq[2] -= 4.0;
    }
    if (has("weak_voice")) {
      eq[3] += 1.5;
      eq[4] += 3.0;
      eq[5] += 2.5;
      // Never override too_loud limiter protection with extra boost!
      if (!has("too_loud")) {
        boost = Math.max(boost, 125);
        comp = "voice";
      }
    }
    if (has("harsh_sibilance")) {
      eq[5] -= 2.5;
      eq[6] -= 4.5;
      lpf = Math.min(lpf, 12500);
    }
    if (has("high_hiss")) {
      lpf = Math.min(lpf, 8200);
      eq[6] -= 2.5;
      eq[7] -= 5.0;
    }
    if (has("wide_dynamics")) {
      comp = "night";
    }
    if (has("thin_bass") && contentType === "music") {
      eq[0] += 3.5;
      eq[1] += 2.0;
    }

    return {
      id: "auto_master",
      icon: "✨",
      eq: eq.map((v) => round1(clamp(v, -12, 12))),
      hpf,
      lpf,
      boost: Math.round(clamp(boost, 60, 260)),
      comp,
      width,
      crossfeed,
    };
  }

  /**
   * Build 4 ranked, video-tailored optimization sets (1 custom Auto-Master + 3 genre/issue matched sets).
   */
  function buildRecommendations(metrics, meta = {}) {
    const contentType = classifyContent(meta, metrics);
    const issues = diagnoseAudio(metrics, contentType);
    const autoRecipe = synthesizeAutoMaster(metrics, issues, contentType);
    const profiles = (globalThis.__YTA_AUDIO && globalThis.__YTA_AUDIO.AUDIO_PROFILES) || {};

    const has = (c) => issues.some((i) => i.code === c);
    const pickIds = [];

    // Defect-driven priorities first!
    if (has("lr_imbalance")) pickIds.push("mono_fix");
    if (has("high_hiss") || has("low_rumble")) pickIds.push("noise_clean");
    if (has("room_mud") || has("weak_voice") || has("too_quiet")) pickIds.push("mic_rescue");
    if (has("too_loud") || has("harsh_sibilance")) pickIds.push("ear_safe");
    if (has("wide_dynamics")) pickIds.push("night");

    // Genre-driven polish sets
    const genreDefaults =
      contentType === "music"
        ? ["bass", "vocal", "instrumental", "night"]
        : contentType === "podcast"
        ? ["podcast", "noise_clean", "mic_rescue", "ear_safe"]
        : ["night", "podcast", "instrumental", "ear_safe"];

    for (const id of genreDefaults) {
      if (!pickIds.includes(id)) pickIds.push(id);
    }

    const secondary = pickIds.slice(0, 3).map((id) => ({
      id,
      kind: "preset",
      isAuto: false,
      recipe: profiles[id] ? { ...profiles[id] } : { id },
    }));

    return {
      contentType,
      source: (metrics && metrics.source) || "metadata",
      metrics,
      issues,
      sets: [
        {
          id: "auto_master",
          kind: "auto",
          isAuto: true,
          recipe: autoRecipe,
        },
        ...secondary,
      ],
    };
  }

  /**
   * Perform a real-time acoustic capture (~1.5s) from the active audioStudio and produce full recommendations.
   */
  async function analyzePlayingVideo(studio, meta = {}, opts = {}) {
    const durationMs = clamp(Number(opts.durationMs) || 1500, 400, 3000);
    const stepMs = 75;
    const totalSteps = Math.max(4, Math.round(durationMs / stepMs));
    const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : () => {};
    const shouldAbort = typeof opts.shouldAbort === "function" ? opts.shouldAbort : () => false;
    const frames = [];

    if (studio && typeof studio.readLiveFrame === "function") {
      for (let i = 0; i < totalSteps; i++) {
        if (shouldAbort()) return null;
        const f = studio.readLiveFrame(true);
        if (f && !f.paused && !f.muted) {
          // Copy typed array snapshot so subsequent analyser calls don't overwrite earlier frames
          frames.push({
            sampleRate: f.sampleRate,
            fftSize: f.fftSize,
            freqBins: new Uint8Array(f.freqBins),
            rmsDb: f.rmsDb,
            peakDb: f.peakDb,
            leftDb: f.leftDb,
            rightDb: f.rightDb,
          });
        }
        onProgress(Math.round(((i + 1) / totalSteps) * 100));
        await new Promise((r) => setTimeout(r, stepMs));
      }
    } else {
      onProgress(100);
    }
    if (shouldAbort()) return null;

    const metrics = aggregateFrames(frames);
    return buildRecommendations(metrics, meta);
  }

  globalThis.__YTA_AUDIO_ANALYZER = Object.freeze({
    classifyContent,
    computeSpectralBands,
    aggregateFrames,
    diagnoseAudio,
    synthesizeAutoMaster,
    buildRecommendations,
    analyzePlayingVideo,
  });
})();
