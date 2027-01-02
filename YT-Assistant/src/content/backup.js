// YT Assistant v8.5 — Modular Backup, Validation & Non-Destructive Merge Engine
// Shared pure logic for full JSON export/import (Settings + Saved Loops + Bookmarks + Library).
// Guarantees API secrets and transient caches are NEVER exported or imported.
(() => {
  "use strict";

  const FORMAT_VERSION = 2;
  const CACHE_PREFIX = /^(sum|an|an2|tr|chat|aisub):/;
  const SECRET_KEYS = new Set([
    "apiKey",
    "altKey",
    "altProviders",
    "cloudSyncToken",
    "blocked",
    "_cacheIdx",
    "cachedModels",
    "usageStats",
    "updateInfo",
    "updateCheckedAt",
    "_bgSchemaVersion",
    "_bgMeta",
  ]);

  const isPlainObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const BLOCKED_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);
  const stripProto = (obj) => {
    if (!isPlainObj(obj)) return obj;
    const out = {};
    for (const k of Object.keys(obj)) {
      if (BLOCKED_PROTO_KEYS.has(k)) continue;
      out[k] = obj[k];
    }
    return out;
  };

  function sanitizeSavedLoops(raw) {
    if (!isPlainObj(raw)) return {};
    const out = {};
    const vids = Object.keys(raw).slice(-120);
    for (const vid of vids) {
      if (!vid || typeof vid !== "string" || !Array.isArray(raw[vid])) continue;
      const cleanList = [];
      for (const item of raw[vid]) {
        if (!isPlainObj(item)) continue;
        const a = Number(item.a);
        const b = Number(item.b);
        if (!isFinite(a) || !isFinite(b) || b <= a || a < 0) continue;
        const dup = cleanList.some((x) => Math.abs(x.a - a) < 0.5 && Math.abs(x.b - b) < 0.5);
        if (dup) continue;
        cleanList.push({
          id: typeof item.id === "string" && item.id ? item.id.slice(0, 40) : "lp_" + Math.round(a * 10) + "_" + Math.round(b * 10),
          label: String(item.label || "").trim().slice(0, 60) || `${Math.floor(a)}s-${Math.floor(b)}s`,
          a: Math.round(a * 10) / 10,
          b: Math.round(b * 10) / 10,
          createdAt: Number(item.createdAt) || Date.now(),
        });
        if (cleanList.length >= 20) break;
      }
      if (cleanList.length) out[vid] = cleanList;
    }
    return out;
  }

  function sanitizeBookmarks(raw) {
    if (!isPlainObj(raw)) return {};
    const out = {};
    for (const [vid, list] of Object.entries(raw)) {
      if (!vid || !Array.isArray(list)) continue;
      const clean = [];
      for (const bm of list) {
        if (!isPlainObj(bm)) continue;
        const t = Number(bm.t);
        if (!isFinite(t) || t < 0) continue;
        clean.push({
          t: Math.round(t * 10) / 10,
          note: String(bm.note || bm.text || "").slice(0, 400),
          ...(bm.text ? { text: String(bm.text).slice(0, 400) } : {}),
          ...(bm.id ? { id: String(bm.id).slice(0, 48) } : {}),
          ...(bm.createdAt ? { createdAt: Number(bm.createdAt) || Date.now() } : {}),
        });
        if (clean.length >= 100) break;
      }
      if (clean.length) out[vid] = clean;
    }
    return out;
  }

  function sanitizeVideoIndex(raw) {
    if (!isPlainObj(raw)) return {};
    const out = {};
    const entries = Object.entries(raw).slice(-300);
    for (const [vid, meta] of entries) {
      if (!vid || !isPlainObj(meta)) continue;
      out[vid] = { ...meta };
    }
    return out;
  }

  function sanitizePinnedVideos(raw) {
    if (!Array.isArray(raw)) return [];
    const byId = new Map();
    for (const v of raw) {
      if (typeof v === "string" && v.trim()) {
        const id = v.trim().slice(0, 32);
        if (!byId.has(id)) byId.set(id, id);
      } else if (isPlainObj(v) && typeof v.vid === "string" && v.vid.trim()) {
        const id = v.vid.trim().slice(0, 32);
        byId.set(id, {
          vid: id,
          title: String(v.title || "").slice(0, 240),
          channel: String(v.channel || "").slice(0, 120),
          summary: String(v.summary || "").slice(0, 4000),
          savedAt: Number(v.savedAt) || Date.now(),
        });
      }
      if (byId.size >= 3) break;
    }
    return [...byId.values()];
  }

  function sanitizeVocabList(raw) {
    if (globalThis.__YTA_VOCAB && typeof globalThis.__YTA_VOCAB.sanitizeVocab === "function") {
      return globalThis.__YTA_VOCAB.sanitizeVocab(raw);
    }
    if (!Array.isArray(raw)) return [];
    return raw.filter((x) => isPlainObj(x) && typeof x.word === "string" && x.word.trim()).slice(0, 600);
  }

  function sanitizeStudy(raw) {
    if (globalThis.__YTA_VOCAB && typeof globalThis.__YTA_VOCAB.sanitizeStudyStats === "function") {
      return globalThis.__YTA_VOCAB.sanitizeStudyStats(raw);
    }
    return isPlainObj(raw) ? raw : { days: {}, scoreSum: 0, scoreCount: 0 };
  }

  function countStats({ settings, savedLoops, bookmarks, videoIndex, pinnedVideos, vocab, studyStats }) {
    const loops = sanitizeSavedLoops(savedLoops);
    const bms = sanitizeBookmarks(bookmarks);
    const vidx = sanitizeVideoIndex(videoIndex);
    const pins = sanitizePinnedVideos(pinnedVideos);
    const vc = sanitizeVocabList(vocab);
    let loopsCount = 0;
    Object.values(loops).forEach((arr) => { loopsCount += arr.length; });
    let bookmarksCount = 0;
    Object.values(bms).forEach((arr) => { bookmarksCount += arr.length; });
    return {
      settingsCount: isPlainObj(settings) ? Object.keys(settings).length : 0,
      loopVideosCount: Object.keys(loops).length,
      loopsCount,
      bookmarksCount,
      videosCount: Object.keys(vidx).length,
      pinnedCount: pins.length,
      vocabCount: vc.length,
      studyDaysCount: isPlainObj(studyStats) && isPlainObj(studyStats.days) ? Object.keys(studyStats.days).length : 0,
    };
  }

  function buildBackupPayload({ version = "10.2.0", settings = {}, savedLoops = {}, bookmarks = {}, videoIndex = {}, pinnedVideos = [], vocab = [], studyStats = null } = {}) {
    const cleanSettings = {};
    if (isPlainObj(settings)) {
      for (const [k, v] of Object.entries(settings)) {
        if (!k || BLOCKED_PROTO_KEYS.has(k) || k.startsWith("_") || CACHE_PREFIX.test(k) || SECRET_KEYS.has(k)) continue;
        cleanSettings[k] = isPlainObj(v) ? stripProto(v) : v;
      }
    }
    const cleanLoops = sanitizeSavedLoops(savedLoops);
    const cleanBms = sanitizeBookmarks(bookmarks);
    const cleanVidx = sanitizeVideoIndex(videoIndex);
    const cleanPins = sanitizePinnedVideos(pinnedVideos);
    const cleanVocab = sanitizeVocabList(vocab);
    const cleanStudy = sanitizeStudy(studyStats);
    const summary = countStats({
      settings: cleanSettings,
      savedLoops: cleanLoops,
      bookmarks: cleanBms,
      videoIndex: cleanVidx,
      pinnedVideos: cleanPins,
      vocab: cleanVocab,
      studyStats: cleanStudy,
    });
    return {
      _yta: "backup",
      formatVersion: FORMAT_VERSION,
      version: String(version || "9.0.0"),
      exportedAt: new Date().toISOString(),
      summary,
      settings: cleanSettings,
      savedLoops: cleanLoops,
      library: {
        bookmarks: cleanBms,
        videoIndex: cleanVidx,
        pinnedVideos: cleanPins,
        vocab: cleanVocab,
        studyStats: cleanStudy,
      },
    };
  }

  function parseAndValidateBackup(rawInput, allowedSettingKeys = null) {
    let parsed = rawInput;
    if (typeof rawInput === "string") {
      try {
        parsed = JSON.parse(rawInput);
      } catch (_) {
        throw new Error("Invalid JSON backup file");
      }
    }
    if (!isPlainObj(parsed)) {
      throw new Error("Backup payload must be a JSON object");
    }

    const srcSettings = isPlainObj(parsed.settings) ? parsed.settings : parsed;
    const allowSet = Array.isArray(allowedSettingKeys) ? new Set(allowedSettingKeys) : null;
    const cleanSettings = {};

    for (const [k, v] of Object.entries(srcSettings)) {
      if (!k || BLOCKED_PROTO_KEYS.has(k) || k.startsWith("_") || CACHE_PREFIX.test(k) || SECRET_KEYS.has(k)) continue;
      if (k === "savedLoops" || k === "bookmarks" || k === "videoIndex" || k === "pinnedVideos" || k === "library" || k === "vocab" || k === "studyStats") continue;
      if (allowSet && !allowSet.has(k)) continue;
      cleanSettings[k] = isPlainObj(v) ? stripProto(v) : v;
    }

    const rawLoops = isPlainObj(parsed.savedLoops)
      ? parsed.savedLoops
      : isPlainObj(srcSettings.savedLoops)
      ? srcSettings.savedLoops
      : null;

    const lib = isPlainObj(parsed.library) ? parsed.library : {};
    const rawBms = isPlainObj(lib.bookmarks)
      ? lib.bookmarks
      : isPlainObj(parsed.bookmarks)
      ? parsed.bookmarks
      : isPlainObj(srcSettings.bookmarks)
      ? srcSettings.bookmarks
      : null;
    const rawVidx = isPlainObj(lib.videoIndex)
      ? lib.videoIndex
      : isPlainObj(parsed.videoIndex)
      ? parsed.videoIndex
      : isPlainObj(srcSettings.videoIndex)
      ? srcSettings.videoIndex
      : null;
    const rawPins = Array.isArray(lib.pinnedVideos)
      ? lib.pinnedVideos
      : Array.isArray(parsed.pinnedVideos)
      ? parsed.pinnedVideos
      : Array.isArray(srcSettings.pinnedVideos)
      ? srcSettings.pinnedVideos
      : null;

    const rawVocab = Array.isArray(lib.vocab)
      ? lib.vocab
      : Array.isArray(parsed.vocab)
      ? parsed.vocab
      : null;
    const rawStudy = isPlainObj(lib.studyStats)
      ? lib.studyStats
      : isPlainObj(parsed.studyStats)
      ? parsed.studyStats
      : null;

    const savedLoops = rawLoops ? sanitizeSavedLoops(rawLoops) : null;
    const bookmarks = rawBms ? sanitizeBookmarks(rawBms) : null;
    const videoIndex = rawVidx ? sanitizeVideoIndex(rawVidx) : null;
    const pinnedVideos = rawPins ? sanitizePinnedVideos(rawPins) : null;
    const vocab = rawVocab ? sanitizeVocabList(rawVocab) : null;
    const studyStats = rawStudy ? sanitizeStudy(rawStudy) : null;

    const hasAnything =
      Object.keys(cleanSettings).length > 0 ||
      (savedLoops && Object.keys(savedLoops).length > 0) ||
      (bookmarks && Object.keys(bookmarks).length > 0) ||
      (videoIndex && Object.keys(videoIndex).length > 0) ||
      (pinnedVideos && pinnedVideos.length > 0) ||
      (vocab && vocab.length > 0) ||
      (studyStats && isPlainObj(studyStats.days) && Object.keys(studyStats.days).length > 0);

    if (!hasAnything) {
      throw new Error("No valid YT Assistant backup data found");
    }

    return {
      formatVersion: Number(parsed.formatVersion) || 1,
      settings: cleanSettings,
      savedLoops,
      bookmarks,
      videoIndex,
      pinnedVideos,
      vocab,
      studyStats,
    };
  }

  function mergeSavedLoops(cur, inc, mode) {
    if (!inc) return cur || {};
    if (mode === "replace") return sanitizeSavedLoops(inc);
    const merged = sanitizeSavedLoops(cur);
    for (const [vid, list] of Object.entries(inc)) {
      const base = Array.isArray(merged[vid]) ? merged[vid].slice() : [];
      for (const item of list) {
        const dup = base.findIndex((x) => Math.abs(x.a - item.a) < 0.5 && Math.abs(x.b - item.b) < 0.5);
        if (dup >= 0) {
          const prevTs = Number(base[dup].createdAt) || 0;
          const incTs = Number(item.createdAt) || 0;
          if (incTs >= prevTs) base[dup] = { ...base[dup], ...item };
        } else base.push(item);
      }
      merged[vid] = base.slice(0, 20);
    }
    return sanitizeSavedLoops(merged);
  }

  function mergeBookmarks(cur, inc, mode) {
    if (!inc) return cur || {};
    if (mode === "replace") return sanitizeBookmarks(inc);
    const merged = sanitizeBookmarks(cur);
    for (const [vid, list] of Object.entries(inc)) {
      const base = Array.isArray(merged[vid]) ? merged[vid].slice() : [];
      for (const bm of list) {
        const dup = base.findIndex((x) => Math.abs(Number(x.t) - Number(bm.t)) < 0.5 && (x.note || "") === (bm.note || ""));
        if (dup < 0) base.push(bm);
      }
      merged[vid] = base.slice(0, 100);
    }
    return merged;
  }

  function mergeCustomPrompts(cur, inc, mode) {
    if (!Array.isArray(inc)) return cur;
    if (mode === "replace") return inc.slice(0, 20);
    const base = Array.isArray(cur) ? cur.slice() : [];
    for (const p of inc) {
      if (!isPlainObj(p) || typeof p.label !== "string" || typeof p.prompt !== "string") continue;
      const dup = base.some((x) => x.label === p.label && x.prompt === p.prompt);
      if (!dup) base.push(p);
    }
    return base.slice(0, 20);
  }

  function mergeBackupData(currentState = {}, incoming, mode = "merge") {
    const safeMode = mode === "replace" ? "replace" : "merge";
    const nextSettings = { ...(incoming.settings || {}) };

    if (safeMode === "merge") {
      if (Array.isArray(nextSettings.customPrompts) && Array.isArray(currentState.customPrompts)) {
        nextSettings.customPrompts = mergeCustomPrompts(currentState.customPrompts, nextSettings.customPrompts, "merge");
      }
      if (isPlainObj(nextSettings.chSpeeds) && isPlainObj(currentState.chSpeeds)) {
        const combined = { ...currentState.chSpeeds, ...nextSettings.chSpeeds };
        nextSettings.chSpeeds = Object.fromEntries(Object.entries(combined).slice(-100));
      }
      if (isPlainObj(nextSettings.audioChModes) || isPlainObj(currentState.audioChModes)) {
        const combined = {
          ...(isPlainObj(currentState.audioChModes) ? currentState.audioChModes : {}),
          ...(isPlainObj(nextSettings.audioChModes) ? nextSettings.audioChModes : {}),
        };
        if (Object.keys(combined).length) {
          nextSettings.audioChModes = Object.fromEntries(Object.entries(combined).slice(-80));
        }
      }
    }

    const nextSavedLoops = incoming.savedLoops
      ? mergeSavedLoops(currentState.savedLoops, incoming.savedLoops, safeMode)
      : currentState.savedLoops || {};
    const nextBookmarks = incoming.bookmarks
      ? mergeBookmarks(currentState.bookmarks, incoming.bookmarks, safeMode)
      : currentState.bookmarks || {};
    const nextVideoIndex = incoming.videoIndex
      ? (safeMode === "replace"
          ? sanitizeVideoIndex(incoming.videoIndex)
          : sanitizeVideoIndex({ ...(currentState.videoIndex || {}), ...incoming.videoIndex }))
      : currentState.videoIndex || {};
    const nextPinnedVideos = incoming.pinnedVideos
      ? (safeMode === "replace"
          ? sanitizePinnedVideos(incoming.pinnedVideos)
          : sanitizePinnedVideos([...(currentState.pinnedVideos || []), ...incoming.pinnedVideos]))
      : currentState.pinnedVideos || [];
    const nextVocab = incoming.vocab
      ? (globalThis.__YTA_VOCAB && typeof globalThis.__YTA_VOCAB.mergeVocab === "function"
          ? globalThis.__YTA_VOCAB.mergeVocab(currentState.vocab, incoming.vocab, safeMode)
          : safeMode === "replace"
          ? sanitizeVocabList(incoming.vocab)
          : sanitizeVocabList([...(currentState.vocab || []), ...incoming.vocab]))
      : currentState.vocab || [];
    const nextStudyStats = incoming.studyStats
      ? (globalThis.__YTA_VOCAB && typeof globalThis.__YTA_VOCAB.mergeStudyStats === "function"
          ? globalThis.__YTA_VOCAB.mergeStudyStats(currentState.studyStats, incoming.studyStats, safeMode)
          : sanitizeStudy(incoming.studyStats))
      : currentState.studyStats || { days: {}, scoreSum: 0, scoreCount: 0 };

    const storagePatch = { ...nextSettings };
    if (incoming.savedLoops) storagePatch.savedLoops = nextSavedLoops;
    if (incoming.bookmarks) storagePatch.bookmarks = nextBookmarks;
    if (incoming.videoIndex) storagePatch.videoIndex = nextVideoIndex;
    if (incoming.pinnedVideos) storagePatch.pinnedVideos = nextPinnedVideos;
    if (incoming.vocab) storagePatch.vocab = nextVocab;
    if (incoming.studyStats) storagePatch.studyStats = nextStudyStats;

    const stats = countStats({
      settings: nextSettings,
      savedLoops: incoming.savedLoops || {},
      bookmarks: incoming.bookmarks || {},
      videoIndex: incoming.videoIndex || {},
      pinnedVideos: incoming.pinnedVideos || [],
      vocab: incoming.vocab || [],
      studyStats: incoming.studyStats || null,
    });

    return {
      mode: safeMode,
      settings: nextSettings,
      savedLoops: nextSavedLoops,
      bookmarks: nextBookmarks,
      videoIndex: nextVideoIndex,
      pinnedVideos: nextPinnedVideos,
      vocab: nextVocab,
      studyStats: nextStudyStats,
      storagePatch,
      stats,
    };
  }

  globalThis.__YTA_BACKUP = Object.freeze({
    FORMAT_VERSION,
    SECRET_KEYS,
    CACHE_PREFIX,
    clampNum,
    countStats,
    buildBackupPayload,
    parseAndValidateBackup,
    mergeBackupData,
  });
})();
