// YT Assistant v9.0 — Shadowing 2.0 & Pronunciation Coach Engine
// Pure phrase segmentation, bilingual alignment, adaptive speak-pause calculation,
// word-level pronunciation scoring (Levenshtein + alignment diff), and MediaRecorder + SpeechRecognition coach.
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

    if (trFull.length <= 120 || pDur / bDur >= 0.72) return trFull;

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
      if (end - start < 0.7) end = round1(start + 1.2);
      if (dur > 0) {
        end = Math.min(round1(dur), end);
        if (end <= start) start = Math.max(0, round1(end - 0.5));
      }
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

  function computePauseMs(phrase, pauseSetting) {
    if (pauseSetting === "auto" || pauseSetting == null) {
      const pDur = phrase ? Math.max(1, (phrase.end || 0) - (phrase.start || 0)) : 2.5;
      const sec = Math.round(clamp(pDur * 1.15, 1.5, 6.0) * 10) / 10;
      return Math.round(sec * 1000);
    }
    const sec = clamp(Number(pauseSetting) || 0, 0, 10);
    return Math.round(sec * 1000);
  }

  function evaluateStep({ phraseIdx = 0, phraseCount = 0, repeatDone = 0, repeatsLimit = 2, autoNext = true } = {}) {
    if (phraseCount <= 0) return { action: "finish", nextPhraseIdx: 0, nextRepeatDone: 0 };
    const nextRep = repeatDone + 1;
    if (repeatsLimit === 0 || nextRep < repeatsLimit) {
      return { action: "repeat", nextPhraseIdx: phraseIdx, nextRepeatDone: nextRep };
    }
    if (autoNext) {
      if (phraseIdx + 1 < phraseCount) {
        return { action: "next", nextPhraseIdx: phraseIdx + 1, nextRepeatDone: 0 };
      }
      return { action: "finish", nextPhraseIdx: phraseIdx, nextRepeatDone: nextRep };
    }
    return { action: "finish", nextPhraseIdx: phraseIdx, nextRepeatDone: nextRep };
  }

  // ---- Shadowing 2.0: Pure Word-Level Pronunciation Scoring & Diff ----
  function normalizeWord(w) {
    return String(w || "")
      .toLowerCase()
      .normalize("NFKC")
      .replace(/[’'`ʻʼ]/g, "'")
      .replace(/[^\p{L}\p{N}']/gu, "")
      .replace(/^'+|'+$/g, "");
  }

  function tokenizeWords(text) {
    const cleaned = cleanText(text);
    // Split CJK ideographs/kana individually so Japanese/Chinese pronunciation diff scores character-by-character
    const cjkSplit = cleaned.replace(/([\u3040-\u30ff\u3400-\u9fff])/g, " $1 ");
    const raw = cjkSplit.split(/\s+/).filter(Boolean);
    const out = [];
    for (const r of raw) {
      const norm = normalizeWord(r);
      if (norm) out.push({ raw: r, norm });
    }
    return out;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = new Array(n + 1);
    for (let j = 0; j <= n; j++) dp[j] = j;
    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
        prev = tmp;
      }
    }
    return dp[n];
  }

  function wordSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    const dist = levenshtein(a, b);
    return Math.max(0, 1 - dist / maxLen);
  }

  /**
   * Align expected phrase against user-spoken transcript and produce word-by-word pronunciation diff.
   * Returns { score (0..100), matched, close, missed, total, spokenText, tokens: [{ word, status, spoken? }] }.
   */
  function scorePronunciation(expected, spoken) {
    const expTokens = tokenizeWords(expected);
    const spkTokens = tokenizeWords(spoken);
    const total = expTokens.length;
    if (!total) {
      return { score: 0, matched: 0, close: 0, missed: 0, total: 0, spokenText: cleanText(spoken), tokens: [] };
    }
    if (!spkTokens.length) {
      return {
        score: 0,
        matched: 0,
        close: 0,
        missed: total,
        total,
        spokenText: "",
        tokens: expTokens.map((t) => ({ word: t.raw, status: "miss" })),
      };
    }

    // Dynamic programming sequence alignment maximizing word similarity
    const m = expTokens.length;
    const n = spkTokens.length;
    const dp = Array.from({ length: m + 1 }, () => new Float32Array(n + 1));
    const bt = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1)); // 1=diag, 2=up(miss), 3=left(extra)

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const sim = wordSimilarity(expTokens[i - 1].norm, spkTokens[j - 1].norm);
        const matchGain = sim >= 0.99 ? 1.0 : sim >= 0.65 ? 0.68 : -0.35;
        const diag = dp[i - 1][j - 1] + matchGain;
        const up = dp[i - 1][j];
        const left = dp[i][j - 1];
        if (diag >= up && diag >= left && matchGain > 0) {
          dp[i][j] = diag;
          bt[i][j] = 1;
        } else if (up >= left) {
          dp[i][j] = up;
          bt[i][j] = 2;
        } else {
          dp[i][j] = left;
          bt[i][j] = 3;
        }
      }
    }

    const aligned = new Array(m);
    let i = m;
    let j = n;
    while (i > 0) {
      if (j > 0 && bt[i][j] === 1) {
        const sim = wordSimilarity(expTokens[i - 1].norm, spkTokens[j - 1].norm);
        aligned[i - 1] = {
          word: expTokens[i - 1].raw,
          status: sim >= 0.99 ? "match" : "close",
          spoken: spkTokens[j - 1].raw,
        };
        i--;
        j--;
      } else if (j > 0 && bt[i][j] === 3) {
        j--;
      } else {
        aligned[i - 1] = { word: expTokens[i - 1].raw, status: "miss" };
        i--;
      }
    }

    let matched = 0;
    let close = 0;
    let missed = 0;
    for (const tok of aligned) {
      if (tok.status === "match") matched++;
      else if (tok.status === "close") close++;
      else missed++;
    }
    const rawScore = ((matched + close * 0.65) / total) * 100;
    const score = Math.round(clamp(rawScore, 0, 100));
    return {
      score,
      matched,
      close,
      missed,
      total,
      spokenText: cleanText(spoken),
      tokens: aligned,
    };
  }

  /**
   * Detect BCP-47 speech recognition language hint from text script or UI language.
   */
  function inferSpeechLang(text, fallback = "en-US") {
    const s = String(text || "");
    if (/[а-яёА-ЯЁ]/.test(s)) return "ru-RU";
    if (/[ぁ-んァ-ヶ]/.test(s)) return "ja-JP";
    if (/[가-힣]/.test(s)) return "ko-KR";
    if (/[\u4e00-\u9fff]/.test(s)) return "zh-CN";
    if (/(?:o['ʻ’]|g['ʻ’])/i.test(s) || /\b(va|uchun|bilan|qilish|kerak|bu|siz|men|biz|ham|lekin|yoki|bo'lsa|ekan|qanday)\b/i.test(s)) return "uz-UZ";
    return fallback || "en-US";
  }

  /**
   * Voice Coach controller: captures microphone audio (MediaRecorder) + live SpeechRecognition transcript
   * with safe cleanup and zero unhandled exceptions when permissions/APIs are missing.
   */
  function createVoiceCoach(opts = {}) {
    let mediaStream = null;
    let recorder = null;
    let chunks = [];
    let recognition = null;
    let audioUrl = "";
    let audioEl = null;
    let recording = false;
    let finalTranscript = "";
    let interimTranscript = "";
    let expectedText = "";
    let sessionToken = 0; // Prevents async getUserMedia leaks & stale onstop killing a newer stream!
    let srErrorCode = "";

    const onUpdate = typeof opts.onUpdate === "function" ? opts.onUpdate : () => {};
    const onDone = typeof opts.onDone === "function" ? opts.onDone : () => {};
    const onError = typeof opts.onError === "function" ? opts.onError : () => {};

    function revokeAudio() {
      if (audioEl) {
        try { audioEl.pause(); } catch (_) {}
        audioEl = null;
      }
      if (audioUrl) {
        try { URL.revokeObjectURL(audioUrl); } catch (_) {}
        audioUrl = "";
      }
    }

    function stopStreamTracks(stream) {
      if (!stream) return;
      try { stream.getTracks().forEach((tr) => tr.stop()); } catch (_) {}
    }

    function stopTracks() {
      stopStreamTracks(mediaStream);
      mediaStream = null;
    }

    function hasRecording() {
      return !!audioUrl;
    }

    function isRecording() {
      return recording;
    }

    async function start(expected, langHint) {
      stop(true);
      const myToken = ++sessionToken;
      expectedText = cleanText(expected);
      finalTranscript = "";
      interimTranscript = "";
      srErrorCode = "";
      chunks = [];
      revokeAudio();

      const hasMedia = !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function" && typeof MediaRecorder !== "undefined");
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
      if (!hasMedia && !SR) {
        onError("unsupported");
        return false;
      }

      if (hasMedia) {
        try {
          const acquiredStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          // If stop() or another start() happened while getUserMedia was pending, release the mic immediately!
          if (myToken !== sessionToken) {
            stopStreamTracks(acquiredStream);
            return false;
          }
          mediaStream = acquiredStream;
          const mime =
            typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
              ? "audio/webm;codecs=opus"
              : "";
          const myRecorder = mime ? new MediaRecorder(acquiredStream, { mimeType: mime }) : new MediaRecorder(acquiredStream);
          recorder = myRecorder;
          myRecorder.ondataavailable = (ev) => {
            if (myToken !== sessionToken) return;
            if (ev && ev.data && ev.data.size > 0) chunks.push(ev.data);
          };
          myRecorder.onstop = () => {
            stopStreamTracks(acquiredStream);
            if (mediaStream === acquiredStream) mediaStream = null;
            if (myToken !== sessionToken) return;
            if (chunks.length) {
              try {
                const blob = new Blob(chunks, { type: (myRecorder && myRecorder.mimeType) || "audio/webm" });
                revokeAudio();
                audioUrl = URL.createObjectURL(blob);
              } catch (_) {}
            }
            // Wait briefly for SpeechRecognition's final result chunk before finalizing score
            setTimeout(() => {
              if (myToken !== sessionToken) return;
              const spoken = cleanText(`${finalTranscript} ${interimTranscript}`);
              const evalRes = expectedText ? scorePronunciation(expectedText, spoken) : null;
              onDone({ audioUrl, spoken, eval: evalRes, srError: srErrorCode || undefined });
            }, 220);
          };
          myRecorder.start(200);
        } catch (err) {
          stopTracks();
          recorder = null;
          const code = err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") ? "mic_denied" : "mic_error";
          // Always surface microphone denial/error instead of silently returning true with 0% score
          if (code === "mic_denied" || !SR) {
            onError(code);
            return false;
          }
        }
      }

      if (myToken !== sessionToken) return false;

      if (SR) {
        try {
          const myRec = new SR();
          recognition = myRec;
          myRec.lang = langHint || inferSpeechLang(expectedText);
          myRec.continuous = true;
          myRec.interimResults = true;
          myRec.maxAlternatives = 1;
          myRec.onresult = (ev) => {
            if (myToken !== sessionToken) return;
            let fin = "";
            let inter = "";
            for (let i = 0; i < ev.results.length; i++) {
              const seg = ev.results[i][0] ? ev.results[i][0].transcript : "";
              if (ev.results[i].isFinal) fin += seg + " ";
              else inter += seg + " ";
            }
            finalTranscript = cleanText(fin);
            interimTranscript = cleanText(inter);
            const live = cleanText(`${finalTranscript} ${interimTranscript}`);
            onUpdate({ spoken: live, eval: expectedText ? scorePronunciation(expectedText, live) : null });
          };
          myRec.onerror = (ev) => {
            if (myToken !== sessionToken) return;
            const errName = (ev && ev.error) || "";
            if (errName && errName !== "aborted" && errName !== "no-speech") {
              srErrorCode = errName;
              // Surface SpeechRecognition service errors (common in Yandex Browser / offline) clearly
              if (errName === "not-allowed" || errName === "service-not-allowed") onError("mic_denied");
              else if (errName === "network") onError("sr_network");
            }
          };
          myRec.onend = () => {
            if (myToken !== sessionToken) return;
            if (!recorder && recording) {
              recording = false;
              const spoken = cleanText(`${finalTranscript} ${interimTranscript}`);
              onDone({ audioUrl: "", spoken, eval: expectedText ? scorePronunciation(expectedText, spoken) : null, srError: srErrorCode || undefined });
            }
          };
          myRec.start();
        } catch (_) {
          recognition = null;
        }
      }

      recording = true;
      onUpdate({ recording: true, spoken: "", eval: null });
      return true;
    }

    function stop(silent = false) {
      const wasRec = recording;
      recording = false;
      if (silent) sessionToken++;
      const prevRec = recognition;
      recognition = null;
      if (prevRec) {
        try { prevRec.onend = null; prevRec.stop(); } catch (_) {}
      }
      const prevRecorder = recorder;
      const prevStream = mediaStream;
      recorder = null;
      if (prevRecorder) {
        try {
          if (silent) {
            prevRecorder.onstop = () => stopStreamTracks(prevStream);
          }
          if (prevRecorder.state !== "inactive") prevRecorder.stop();
          else stopStreamTracks(prevStream);
        } catch (_) {
          stopStreamTracks(prevStream);
        }
        if (mediaStream === prevStream) mediaStream = null;
      } else {
        stopTracks();
        if (wasRec && !silent) {
          const spoken = cleanText(`${finalTranscript} ${interimTranscript}`);
          onDone({ audioUrl, spoken, eval: expectedText ? scorePronunciation(expectedText, spoken) : null, srError: srErrorCode || undefined });
        }
      }
    }

    function playRecording() {
      if (!audioUrl) return false;
      try {
        if (audioEl) audioEl.pause();
        audioEl = new Audio(audioUrl);
        audioEl.play().catch(() => {});
        return true;
      } catch (_) {
        return false;
      }
    }

    function destroy() {
      stop(true);
      revokeAudio();
    }

    return {
      start,
      stop,
      playRecording,
      hasRecording,
      isRecording,
      destroy,
    };
  }

  globalThis.__YTA_SHADOWING = Object.freeze({
    buildPhrases,
    findPhraseIndex,
    computePauseMs,
    evaluateStep,
    normalizeWord,
    levenshtein,
    scorePronunciation,
    inferSpeechLang,
    createVoiceCoach,
  });
})();
