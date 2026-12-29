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

  function buildThinkingConfig(model, think) {
    if (think === null || think === undefined || think === "off") return null;
    // Gemma models do not support Gemini thinkingConfig
    if (/^gemma/i.test(model)) return null;
    // Cap thinking on flash-lite models so they stay fast and don't starve output budget
    const effThink = isLiteOrSmallModel(model) && (think === "high" || think === "medium") ? "low" : think;
    if (/^gemini-(3|4)/i.test(model)) {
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
    if (/^gemini-3\.8-flash$/.test(n)) return 10;
    if (/^gemini-3\.6-flash$/.test(n)) return 15;
    if (/^gemini-3\.5-flash-lite$/.test(n)) return 20;
    if (/^gemini-3\.1-flash-lite$/.test(n)) return 25;
    if (/^gemini-2\.5-flash$/.test(n)) return 30;
    if (/^gemini-2\.5-flash-lite$/.test(n)) return 35;
    if (/^gemini-4/.test(n)) return 12;
    if (/^gemini-3.*flash/.test(n)) return 22;
    if (/^gemini-3/.test(n)) return 28;
    if (/^gemini-2\.5/.test(n)) return 38;
    if (/^gemini-2/.test(n)) return 45;
    if (/^gemma-3/.test(n)) return 60;
    if (/^gemma/.test(n)) return 70;
    return 90;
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
        const thinkingConfig = buildThinkingConfig(model, think);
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
        const effMaxOut = Math.max(1024, Number(maxOut) || 2048);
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
          const piece = partTexts(c).join("");
          if (piece) {
            text += piece;
            emitted = true;
            ctx.onDelta(piece);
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
            emptyMaxTokens: finishReason === "MAX_TOKENS",
            finishReason,
          };
        }
        return { text: text.trim(), sources: sourcesOf({ groundingMetadata: grounding }), model, provider: "gemini", usage };
      } catch (e) {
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

        handle = await http.request(
          cfg.base.replace(/\/+$/, "") + "/chat/completions",
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              model: cfg.model,
              max_tokens: maxOut || 2048,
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
          const tooLarge = res.status === 413 || /context|token|too large|length/i.test(msg);
          return { error: msg, model: cfg.model, provider: "openai-compat", tpm: tooLarge || res.status === 429 };
        }

        const ct = (res.headers && res.headers.get && res.headers.get("content-type")) || "";
        if (!stream || !ct.includes("event-stream") || !res.body) {
          const data = await res.json().catch(() => ({}));
          const text = ((data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "").trim();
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
          return { text, sources: [], model: cfg.model, provider: "openai-compat", usage };
        }

        let text = "";
        let usage = null;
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
            const piece =
              (data.choices && data.choices[0] && data.choices[0].delta && data.choices[0].delta.content) || "";
            if (piece) {
              text += piece;
              ctx.onDelta(piece);
            }
          },
        });

        if (!text.trim()) {
          return { error: "Zaxira provayder bo'sh javob qaytardi.", model: cfg.model, provider: "openai-compat" };
        }
        return { text: text.trim(), sources: [], model: cfg.model, provider: "openai-compat", usage };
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

    async function getConnState(cfg) {
      const c =
        cfg && "apiKey" in cfg
          ? cfg
          : await storage.get(["apiKey", "altBase", "altKey", "altModel"], "local");
      const conn = c.apiKey ? { kind: "key", apiKey: c.apiKey, base: CONSTANTS.GOOGLE_API_BASE } : null;
      const altBase = String(c.altBase || "").trim();
      const altKey = String(c.altKey || "").trim();
      const altModel = String(c.altModel || "").trim();
      const alt =
        altBase && altModel && (altKey || isLocalUrl(altBase))
          ? { base: altBase, key: altKey, model: altModel }
          : null;
      return { conn, alt };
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
        ["apiKey", "model", "fallbacks", "blocked", "altBase", "altKey", "altModel", "quickModel", "cachedModels"],
        "local"
      );
      const { model, fallbacks, blocked, quickModel } = cfgAll;
      const { conn, alt } = await getConnState(cfgAll);
      if (!conn && !alt) return { error: "NO_KEY" };

      const imgInput = Array.isArray(frames) && frames.length ? frames : frame ? [frame] : null;
      const ytUri = isValidYtUrl(videoUri) ? videoUri : "";
      const chosen = String(preferModel != null ? preferModel : quickModel || "").trim();
      const preferAlt = (chosen === "alt" || explicitProvider === "openai-compat") && !!alt && !requireVideoUri;

      const main = model && !model.startsWith("claude") ? model : CONSTANTS.DEFAULT_MODEL;
      const rawFb = fallbacks == null ? CONSTANTS.DEFAULT_FALLBACKS : fallbacks;
      const extra = rawFb
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      // Merge built-in free-tier safety net models after configured fallbacks so separate quota buckets are always available
      const safetyPool = CONSTANTS.DEFAULT_FALLBACKS.split(",").map((s) => s.trim()).filter(Boolean);
      let chain = eco ? [...extra, main, ...safetyPool] : [main, ...extra, ...safetyPool];
      if (chosen && chosen !== "alt") chain = [chosen, ...chain];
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
            if (!alt || requireVideoUri) {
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
      const cx = {
        signal: ctx.signal,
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

      const runAlt = async () => {
        const prov = registry.get("openai-compat");
        reset();
        let a = await prov.invoke({ cfg: alt, system, messages, maxOut, frames: imgInput }, cx);
        if (!a.text && !a.cancelled && imgInput && /image|vision|multimodal|content/i.test(a.error || "")) {
          reset();
          a = await prov.invoke({ cfg: alt, system, messages, maxOut, frames: null }, cx);
        }
        if (!a.text && !a.cancelled && a.tpm) {
          const comp = compactPayloadForTpm(system, messages, 1);
          reset();
          a = await prov.invoke({ cfg: alt, system: comp.system, messages: comp.messages, maxOut, frames: null }, cx);
        }
        if (a.text) {
          const rec = await recordUsage(a.usage, a.text, messages, system, "openai-compat");
          a.usage = rec.usage;
          a.usageStats = rec.usageStats;
        }
        return a;
      };

      if (preferAlt) {
        const a = await runAlt();
        if (a.text || a.cancelled) return a;
        last = a;
      }

      const gemProv = registry.get("gemini");
      let spilloverLoaded = false;

      for (let idx = 0; idx < models.length; idx++) {
        const m = models[idx];
        triedModels.push(m);
        cx.firstByteMs = idx === 0 && fb ? (ytUri ? Math.max(fb, 75000) : fb) : undefined;

        let curSystem = system;
        let curMessages = messages;
        let curMaxOut = maxOut;
        let curThink = think;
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
            curThink = last.emptyMaxTokens ? "minimal" : null;
            if (last.emptyMaxTokens) curMaxOut = Math.max(curMaxOut || 2048, 4096);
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
            curThink = "minimal";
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

      if (alt && !preferAlt && !requireVideoUri) {
        const a = await runAlt();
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
        ["apiKey", "model", "fallbacks", "altBase", "altModel", "quickModel", "cachedModels", "usageStats", "blocked"],
        "local"
      );
      const main = s.model && !s.model.startsWith("claude") ? s.model : CONSTANTS.DEFAULT_MODEL;
      const fbs = (s.fallbacks == null ? CONSTANTS.DEFAULT_FALLBACKS : s.fallbacks)
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      const discovered = Array.isArray(s.cachedModels) ? s.cachedModels : [];
      const options = [];
      const seen = new Set();
      const pushOpt = (value, label) => {
        if (!seen.has(value)) {
          seen.add(value);
          options.push({ value, label });
        }
      };
      if (String(s.apiKey || "").trim()) {
        pushOpt("", `Avto (${main})`);
        [main, ...fbs, ...discovered.slice(0, 10)].forEach((m) => pushOpt(m, m));
      }
      if (String(s.altBase || "").trim() && String(s.altModel || "").trim()) {
        let host = "Alt";
        try {
          host = new URL(s.altBase).hostname.replace(/^www\./, "").split(".")[0];
        } catch (_) {}
        pushOpt("alt", `${host}: ${s.altModel}`);
      }
      const day = todayKey();
      const st = s.usageStats && s.usageStats.day === day ? s.usageStats : { day, reqs: 0, inTok: 0, outTok: 0 };
      const now = Date.now();
      const blockedModels = Object.keys(s.blocked || {}).filter((k) => s.blocked[k] > now);
      return { quickModel: s.quickModel || "", mainModel: main, options, usageStats: st, blockedModels };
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
      getQuickModelInfo,
      validateKey,
      resetCooldowns,
      setConcurrencyLimit,
      buildThinkingConfig,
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
          configured: { gemini: !!s.conn, alt: !!s.alt },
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
