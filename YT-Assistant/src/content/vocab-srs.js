// YT Assistant v9.0 — Personal Vocabulary Deck, SM-2 Spaced Repetition Flashcards,
// Anki (.tsv) Exporter & Daily Study Analytics / Streak Tracker.
// Pure, zero-dependency, 100% unit-testable module shared by Content UI & Backup v2.
(() => {
  "use strict";

  const DAY_MS = 24 * 60 * 60 * 1000;
  const MAX_CARDS = 600;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function cleanStr(v, max = 300) {
    return String(v || "").replace(/\s+/g, " ").trim().slice(0, max);
  }

  function dateKey(dateObj = new Date()) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function prevDateKey(key) {
    const [y, m, d] = String(key || "").split("-").map(Number);
    if (!y || !m || !d) return "";
    const dt = new Date(y, m - 1, d - 1);
    return dateKey(dt);
  }

  function createCard(input = {}, nowMs = Date.now()) {
    const word = cleanStr(input.word, 120);
    if (!word) return null;
    const key = word.toLowerCase();
    return {
      id: typeof input.id === "string" && input.id ? input.id.slice(0, 48) : "vc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
      key,
      word,
      translation: cleanStr(input.translation, 400),
      context: cleanStr(input.context, 280),
      videoId: cleanStr(input.videoId, 24),
      t: Number.isFinite(Number(input.t)) && Number(input.t) >= 0 ? Math.round(Number(input.t) * 10) / 10 : 0,
      title: cleanStr(input.title, 120),
      lang: cleanStr(input.lang, 12) || "uz",
      ease: clamp(Number(input.ease) || 2.5, 1.3, 3.5),
      interval: Math.max(0, Math.round(Number(input.interval) || 0)),
      reps: Math.max(0, Math.round(Number(input.reps) || 0)),
      lapses: Math.max(0, Math.round(Number(input.lapses) || 0)),
      dueAt: Number.isFinite(Number(input.dueAt)) ? Number(input.dueAt) : nowMs,
      createdAt: Number.isFinite(Number(input.createdAt)) ? Number(input.createdAt) : nowMs,
      lastReviewedAt: Number.isFinite(Number(input.lastReviewedAt)) ? Number(input.lastReviewedAt) : 0,
    };
  }

  function sanitizeVocab(raw) {
    if (!Array.isArray(raw)) return [];
    const byKey = new Map();
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const card = createCard(item, Number(item.createdAt) || Date.now());
      if (!card) continue;
      const prev = byKey.get(card.key);
      if (!prev || card.lastReviewedAt > prev.lastReviewedAt || card.reps > prev.reps) {
        byKey.set(card.key, card);
      }
      if (byKey.size >= MAX_CARDS) break;
    }
    return [...byKey.values()];
  }

  function upsertCard(cards, entry, nowMs = Date.now()) {
    const list = Array.isArray(cards) ? cards.slice() : [];
    const card = createCard(entry, nowMs);
    if (!card) return { cards: list, added: false, card: null };
    const idx = list.findIndex((c) => c && (c.key || String(c.word || "").toLowerCase()) === card.key);
    if (idx >= 0) {
      const merged = {
        ...list[idx],
        word: list[idx].word || card.word,
        translation: card.translation || list[idx].translation,
        context: card.context || list[idx].context,
        videoId: card.videoId || list[idx].videoId,
        t: card.t || list[idx].t,
        title: card.title || list[idx].title,
      };
      list[idx] = merged;
      return { cards: list, added: false, card: merged };
    }
    list.unshift(card);
    return { cards: list.slice(0, MAX_CARDS), added: true, card };
  }

  function deleteCard(cards, idOrKey) {
    if (!Array.isArray(cards)) return [];
    return cards.filter((c) => c && c.id !== idOrKey && c.key !== idOrKey);
  }

  /**
   * Standard SuperMemo SM-2 spaced repetition update.
   * quality: 0 (Again), 3 (Hard), 4 (Good), 5 (Easy).
   */
  function reviewCard(card, quality, nowMs = Date.now()) {
    const rawQ = Number(quality);
    const q = clamp(Math.round(Number.isFinite(rawQ) ? rawQ : 0), 0, 5);
    const cur = createCard(card, nowMs);
    if (!cur) return null;

    let ease = cur.ease;
    let reps = cur.reps;
    let interval = cur.interval;
    let lapses = cur.lapses;
    let dueAt = nowMs;

    if (q < 3) {
      reps = 0;
      interval = 0;
      lapses += 1;
      ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
      dueAt = nowMs + 10 * 60 * 1000; // Re-show in 10 minutes
    } else {
      const delta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
      ease = clamp(Number((ease + delta).toFixed(2)), 1.3, 3.5);
      if (reps === 0) {
        interval = q === 5 ? 3 : 1;
      } else if (reps === 1) {
        interval = q === 3 ? 3 : q === 5 ? 8 : 6;
      } else {
        const mult = q === 3 ? 1.2 : q === 5 ? ease * 1.3 : ease;
        interval = Math.max(1, Math.round(interval * mult));
      }
      reps += 1;
      dueAt = nowMs + interval * DAY_MS;
    }

    return {
      ...cur,
      ease,
      reps,
      interval,
      lapses,
      dueAt,
      lastReviewedAt: nowMs,
    };
  }

  function getDueCards(cards, nowMs = Date.now(), opts = {}) {
    if (!Array.isArray(cards)) return [];
    // Include recently lapsed cards (due within 15 min) when `includeLapsed` is requested so "Again" stays in the active study queue!
    const graceMs = opts && opts.includeLapsed ? 15 * 60 * 1000 : 0;
    return cards
      .filter((c) => c && (Number(c.dueAt) || 0) <= nowMs + graceMs)
      .sort((a, b) => (Number(a.dueAt) || 0) - (Number(b.dueAt) || 0));
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  function escTsv(s, isFirstCol = false) {
    // Escape HTML entities (since #html:true is declared) & quotes so Anki never strips <T>/<div> or misparses CSV quotes
    let out = String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/\t/g, " ")
      .replace(/\r?\n/g, "<br>")
      .trim();
    // Prevent Anki importer from treating lines starting with '#' (e.g. '#include') as comment directives
    if (isFirstCol && out.startsWith("#")) out = "&#35;" + out.slice(1);
    return out;
  }

  /**
   * Export vocabulary deck to Anki-importable TSV (Front \t Back \t Tags).
   */
  function toAnkiTsv(cards) {
    const list = sanitizeVocab(cards);
    const lines = [
      "#separator:tab",
      "#html:true",
      "#columns:Front\tBack\tTags",
    ];
    for (const c of list) {
      const front = escTsv(c.word, true);
      const backParts = [escTsv(c.translation || "—")];
      if (c.context) backParts.push(`<i>${escTsv(c.context)}</i>`);
      if (c.videoId) {
        const safeVid = encodeURIComponent(c.videoId);
        const link = `https://www.youtube.com/watch?v=${safeVid}&amp;t=${Math.floor(c.t || 0)}s`;
        backParts.push(`<small>[${fmtSec(c.t)}] ${escTsv(c.title || c.videoId)} — ${link}</small>`);
      }
      const tags = ["YT-Assistant", c.lang ? `lang_${c.lang.replace(/\s+/g, "_")}` : ""].filter(Boolean).join(" ");
      lines.push(`${front}\t${backParts.join("<br>")}\t${tags}`);
    }
    return lines.join("\n") + "\n";
  }

  function mergeVocab(cur, inc, mode = "merge") {
    if (!Array.isArray(inc)) return sanitizeVocab(cur);
    if (mode === "replace") return sanitizeVocab(inc);
    const merged = sanitizeVocab(cur);
    const byKey = new Map(merged.map((c) => [c.key, c]));
    for (const rawItem of sanitizeVocab(inc)) {
      const prev = byKey.get(rawItem.key);
      if (!prev) {
        byKey.set(rawItem.key, rawItem);
      } else {
        // Keep the most recently reviewed SRS progress while preserving richest context
        const newer = rawItem.lastReviewedAt >= prev.lastReviewedAt ? rawItem : prev;
        const older = newer === rawItem ? prev : rawItem;
        byKey.set(rawItem.key, {
          ...older,
          ...newer,
          translation: newer.translation || older.translation,
          context: newer.context || older.context,
        });
      }
    }
    // Preserve actively reviewed / newest cards if combined deck exceeds MAX_CARDS
    return [...byKey.values()]
      .sort((a, b) => (b.lastReviewedAt || b.createdAt || 0) - (a.lastReviewedAt || a.createdAt || 0))
      .slice(0, MAX_CARDS);
  }

  // ---- Daily Study Analytics & Streak Tracker ----
  function sanitizeStudyStats(raw) {
    const out = { days: {}, scoreSum: 0, scoreCount: 0 };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    if (raw.days && typeof raw.days === "object" && !Array.isArray(raw.days)) {
      const keys = Object.keys(raw.days).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-180);
      for (const k of keys) {
        const d = raw.days[k];
        if (!d || typeof d !== "object") continue;
        out.days[k] = {
          phrases: Math.max(0, Math.round(Number(d.phrases) || 0)),
          reviews: Math.max(0, Math.round(Number(d.reviews) || 0)),
          savedWords: Math.max(0, Math.round(Number(d.savedWords) || 0)),
        };
      }
    }
    out.scoreSum = Math.max(0, Number(raw.scoreSum) || 0);
    out.scoreCount = Math.max(0, Math.round(Number(raw.scoreCount) || 0));
    return out;
  }

  function recordPractice(stats, kind, extra = {}, nowDate = new Date()) {
    const st = sanitizeStudyStats(stats);
    const dk = dateKey(nowDate);
    if (!st.days[dk]) st.days[dk] = { phrases: 0, reviews: 0, savedWords: 0 };
    if (kind === "phrase") st.days[dk].phrases += 1;
    else if (kind === "review") st.days[dk].reviews += 1;
    else if (kind === "word") st.days[dk].savedWords += 1;
    if (typeof extra.score === "number" && isFinite(extra.score)) {
      st.scoreSum += clamp(extra.score, 0, 100);
      st.scoreCount += 1;
    }
    return st;
  }

  function computeStudySummary(stats, nowDate = new Date()) {
    const st = sanitizeStudyStats(stats);
    const today = dateKey(nowDate);
    const hasActivity = (k) => {
      const d = st.days[k];
      return !!(d && (d.phrases > 0 || d.reviews > 0 || d.savedWords > 0));
    };
    let streak = 0;
    let cursor = hasActivity(today) ? today : prevDateKey(today);
    while (cursor && hasActivity(cursor)) {
      streak++;
      cursor = prevDateKey(cursor);
    }
    let totalPhrases = 0;
    let totalReviews = 0;
    let totalWords = 0;
    for (const d of Object.values(st.days)) {
      totalPhrases += d.phrases;
      totalReviews += d.reviews;
      totalWords += d.savedWords;
    }
    const todayRow = st.days[today] || { phrases: 0, reviews: 0, savedWords: 0 };
    const avgScore = st.scoreCount > 0 ? Math.round(st.scoreSum / st.scoreCount) : null;
    return {
      streak,
      today: todayRow,
      totalPhrases,
      totalReviews,
      totalWords,
      avgScore,
      activeDays: Object.keys(st.days).filter(hasActivity).length,
    };
  }

  function mergeStudyStats(cur, inc, mode = "merge") {
    if (!inc || typeof inc !== "object") return sanitizeStudyStats(cur);
    if (mode === "replace") return sanitizeStudyStats(inc);
    const a = sanitizeStudyStats(cur);
    const b = sanitizeStudyStats(inc);
    const useB = b.scoreCount > a.scoreCount || (b.scoreCount === a.scoreCount && b.scoreSum > a.scoreSum);
    const out = {
      days: { ...a.days },
      scoreSum: useB ? b.scoreSum : a.scoreSum,
      scoreCount: useB ? b.scoreCount : a.scoreCount,
    };
    for (const [k, d] of Object.entries(b.days)) {
      if (!out.days[k]) out.days[k] = { ...d };
      else {
        out.days[k] = {
          phrases: Math.max(out.days[k].phrases, d.phrases),
          reviews: Math.max(out.days[k].reviews, d.reviews),
          savedWords: Math.max(out.days[k].savedWords, d.savedWords),
        };
      }
    }
    return sanitizeStudyStats(out);
  }

  globalThis.__YTA_VOCAB = Object.freeze({
    DAY_MS,
    dateKey,
    createCard,
    sanitizeVocab,
    upsertCard,
    deleteCard,
    reviewCard,
    getDueCards,
    toAnkiTsv,
    mergeVocab,
    sanitizeStudyStats,
    recordPractice,
    computeStudySummary,
    mergeStudyStats,
  });
})();
