// YT Assistant v8.5 — Shadowing & Language Practice Engine
// Pure phrase segmentation, bilingual alignment, adaptive speak-pause calculation, and state transitions.
(() => {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round1 = (v) => Math.round(v * 10) / 10;

  function cleanText(s) {
    return String(s || "").replace(/\s+/g, " ").trim();
  }

  function endsSentence(text) {
    return /[.!?…。！？]["'”’)\]]*$/.test(text);
  }

  /**
   * Align a phrase time window [start, end] against translated subtitle blocks.
   */
  function alignTranslation(start, end, blocks, trLines) {
    if (!Array.isArray(blocks) || !blocks.length || !Array.isArray(trLines) || !trLines.length) return "";
    let bi = -1;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].t <= start + 0.35) bi = i;
      else break;
    }
    if (bi < 0) return "";
    const trFull = cleanText(trLines[bi]);
    if (!trFull) return "";

    const bStart = Number(blocks[bi].t) || 0;
    const bEnd = bi + 1 < blocks.length ? Number(blocks[bi + 1].t) : Math.max(end, bStart + 8);
    const bDur = Math.max(1.5, bEnd - bStart);
    const pDur = Math.max(1, end - start);

    // If phrase covers most of the block or block is short, return whole translated block cleanly
    if (trFull.length <= 120 || pDur / bDur >= 0.72) return trFull;

    // Otherwise proportionally slice translated words to match the phrase window inside the block
    const words = trFull.split(" ");
    if (words.length <= 8) return trFull;
    const f0 = clamp((start - bStart) / bDur, 0, 0.92);
    const f1 = clamp((end - bStart) / bDur, f0 + 0.12, 1);
    const i0 = Math.max(0, Math.floor(f0 * words.length));
    const i1 = Math.min(words.length, Math.max(i0 + 3, Math.ceil(f1 * words.length)));
    return words.slice(i0, i1).join(" ");
  }

  /**
   * Build speakable Shadowing phrases from transcript lines [{ t, text }].
   * Merges overly short fragments (<1.4s) into comfortable 2s–8.5s practice segments.
   */
  function buildPhrases(transcript, opts = {}) {
    if (!Array.isArray(transcript) || !transcript.length) return [];
    const dur = Number(opts.duration) > 0 ? Number(opts.duration) : 0;
    const blocks = opts.blocks || null;
    const trLines = opts.trLines || null;
    const maxSec = clamp(Number(opts.maxSec) || 8.5, 3, 18);
    const minSec = clamp(Number(opts.minSec) || 1.4, 0.6, 4);
    const maxChars = clamp(Number(opts.maxChars) || 135, 50, 260);

    const normalized = transcript
      .map((item) => ({ t: Number(item && item.t), text: cleanText(item && item.text) }))
      .filter((x) => isFinite(x.t) && x.t >= 0 && x.text.length > 0)
      .sort((a, b) => a.t - b.t);

    if (!normalized.length) return [];

    const rawGroups = [];
    let cur = null;

    for (let i = 0; i < normalized.length; i++) {
      const line = normalized[i];
      const nextT = i + 1 < normalized.length ? normalized[i + 1].t : (dur > line.t ? Math.min(dur, line.t + 4.5) : line.t + 4);
      const lineEnd = Math.max(line.t + 0.8, Math.min(nextT, line.t + 9));

      if (!cur) {
        cur = { start: line.t, end: lineEnd, orig: line.text };
        continue;
      }

      const gap = line.t - cur.end;
      const combinedDur = lineEnd - cur.start;
      const combinedLen = cur.orig.length + 1 + line.text.length;
      const curDur = cur.end - cur.start;

      const shouldMerge =
        gap < 1.2 &&
        combinedDur <= maxSec &&
        combinedLen <= maxChars &&
        (curDur < minSec || (!endsSentence(cur.orig) && curDur < 4.2));

      if (shouldMerge) {
        cur.end = lineEnd;
        cur.orig = cur.orig + " " + line.text;
      } else {
        rawGroups.push(cur);
        cur = { start: line.t, end: lineEnd, orig: line.text };
      }
    }
    if (cur) rawGroups.push(cur);

    return rawGroups.map((g, idx) => {
      let start = round1(g.start);
      let end = round1(g.end);
      if (idx + 1 < rawGroups.length) {
        const nextStart = round1(rawGroups[idx + 1].start);
        if (end > nextStart && nextStart > start + 0.6) end = nextStart;
      }
      if (dur > 0) end = Math.min(round1(dur), end);
      if (end - start < 0.7) end = round1(start + 1.2);
      const tr = alignTranslation(start, end, blocks, trLines);
      return {
        index: idx,
        start,
        end,
        orig: g.orig,
        tr: tr && tr.toLowerCase() !== g.orig.toLowerCase() ? tr : "",
      };
    });
  }

  function findPhraseIndex(phrases, timeSec) {
    if (!Array.isArray(phrases) || !phrases.length) return -1;
    const t = Number(timeSec) || 0;
    let idx = 0;
    for (let i = 0; i < phrases.length; i++) {
      if (phrases[i].start <= t + 0.25) idx = i;
      else break;
    }
    return idx;
  }

  /**
   * Compute Speak-Aloud pause duration in milliseconds.
   * pauseSetting: "auto" (1.15x phrase duration clamped 1.5s..6s) or numeric seconds (0..8).
   */
  function computePauseMs(phrase, pauseSetting) {
    if (pauseSetting === "auto" || pauseSetting == null) {
      const pDur = phrase ? Math.max(1, (phrase.end || 0) - (phrase.start || 0)) : 2.5;
      const sec = Math.round(clamp(pDur * 1.15, 1.5, 6.0) * 10) / 10;
      return Math.round(sec * 1000);
    }
    const sec = clamp(Number(pauseSetting) || 0, 0, 10);
    return Math.round(sec * 1000);
  }

  /**
   * Pure transition function when a phrase's speak countdown completes.
   */
  function evaluateStep({ phraseIdx = 0, phraseCount = 0, repeatDone = 0, repeatsLimit = 2, autoNext = true } = {}) {
    if (phraseCount <= 0) return { action: "finish", nextPhraseIdx: 0, nextRepeatDone: 0 };
    const nextRep = repeatDone + 1;
    // repeatsLimit === 0 means infinite repeats on current phrase
    if (repeatsLimit === 0 || nextRep < repeatsLimit) {
      return { action: "repeat", nextPhraseIdx: phraseIdx, nextRepeatDone: nextRep };
    }
    if (autoNext) {
      if (phraseIdx + 1 < phraseCount) {
        return { action: "next", nextPhraseIdx: phraseIdx + 1, nextRepeatDone: 0 };
      }
      return { action: "finish", nextPhraseIdx: phraseIdx, nextRepeatDone: nextRep };
    }
    // autoNext OFF with finite repeats -> loop current phrase cleanly from 0 or finish
    return { action: "finish", nextPhraseIdx: phraseIdx, nextRepeatDone: nextRep };
  }

  globalThis.__YTA_SHADOWING = Object.freeze({
    buildPhrases,
    findPhraseIndex,
    computePauseMs,
    evaluateStep,
  });
})();
