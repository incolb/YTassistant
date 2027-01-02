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
    friendlyError,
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

  function isGemini4Model(model) {
    return /^gemini-4/i.test(String(model || ""));
  }

  function buildThinkingConfig(model, think, maxOut) {
    if (think === "off") return null;
    // Gemma models do not support Gemini thinkingConfig
    if (/^gemma/i.test(model)) return null;
    if (isGemini4Model(model)) {
      // Gemini 4 rejects "minimal" with HTTP 400 and defaults to "high" when omitted.
      // For small utility calls (maxOut <= 2048) with unspecified think, force "low" so thinking never starves output.
      if (think === null || think === undefined) {
        return maxOut && Number(maxOut) <= 2048 ? { thinkingLevel: "low" } : null;
      }
      let lvl = think === "minimal" ? "low" : String(think);
      if (lvl === "xhigh" && /carbon|argon/i.test(model)) lvl = "high";
      if (!["low", "medium", "high", "xhigh"].includes(lvl)) lvl = "low";
      return { thinkingLevel: lvl };
    }
    if (think === null || think === undefined) return null;
    // Cap thinking on flash-lite models so they stay fast and don't starve output budget
    const effThink = isLiteOrSmallModel(model) && (think === "high" || think === "medium") ? "low" : think;
    if (/^gemini-3/i.test(model)) {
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

  // Strip <think>...</think> reasoning traces cleanly for OpenAI-compatible reasoning models (DeepSeek/Qwen/GPT-OSS)
  function stripThinkTags(text, fallbackInner = false) {
    const raw = String(text || "");
    const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<\/?think>/gi, "").trim();
    if (cleaned || !fallbackInner) return cleaned;
    return raw.replace(/<\/?think>/gi, "").trim();
  }

  function createThinkStripper(onEmit) {
    let inThink = false;
    let buf = "";
    let rawAll = "";
    let visibleAll = "";

    const emit = (s) => {
      if (!s) return;
      const piece = !visibleAll ? s.replace(/^\s+/, "") : s;
      if (!piece) return;
      visibleAll += piece;
      if (onEmit) onEmit(piece);
    };

    const push = (chunk) => {
      if (!chunk) return;
      rawAll += chunk;
      buf += chunk;
      while (buf.length) {
        if (!inThink) {
          const openM = /<think>/i.exec(buf);
          if (openM) {
            emit(buf.slice(0, openM.index));
            buf = buf.slice(openM.index + openM[0].length);
            inThink = true;
            continue;
          }
          // Hold back a potential split "<think>" prefix at the tail of the chunk
          const lt = buf.lastIndexOf("<");
          if (lt >= 0 && buf.length - lt < 7 && "<think>".startsWith(buf.slice(lt).toLowerCase())) {
            emit(buf.slice(0, lt));
            buf = buf.slice(lt);
          } else {
            emit(buf);
            buf = "";
          }
          break;
        } else {
          const closeM = /<\/think>/i.exec(buf);
          if (closeM) {
            buf = buf.slice(closeM.index + closeM[0].length);
            inThink = false;
            continue;
          }
          // Discard inner thought bytes except last 8 chars in case "</think>" is split across chunks
          if (buf.length > 8) buf = buf.slice(-8);
          break;
        }
      }
    };

    const flush = () => {
      if (!inThink && buf) {
        emit(buf);
        buf = "";
      }
      if (visibleAll.trim()) return visibleAll.trim();
      const fallback = stripThinkTags(rawAll, true);
      if (fallback && onEmit) onEmit(fallback);
      return fallback;
    };

    return { push, flush };
  }

  function hostLabel(url) {
    try {
      const h = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
      if (h.includes("nvidia")) return "NVIDIA";
      if (h.includes("groq")) return "Groq";
      if (h.includes("openrouter")) return "OpenRouter";
      if (h.includes("deepseek")) return "DeepSeek";
      if (h.includes("mistral")) return "Mistral";
      if (h === "localhost" || h === "127.0.0.1") return "Ollama";
      return h.split(".")[0] || "Alt";
    } catch (_) {
      return "Alt";
    }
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
    if (/^gemini-4-hydrogen$/.test(n)) return 5;
    if (/^gemini-4-helium$/.test(n)) return 6;
    if (/^gemini-4-neon$/.test(n)) return 7;
    if (/^gemini-4-argon$/.test(n)) return 8;
    if (/^gemini-4-carbon$/.test(n)) return 9;
    if (/^gemini-4/.test(n)) return 9;
    if (/^gemini-3\.8-flash$/.test(n)) return 10;
    if (/^gemini-3\.6-flash$/.test(n)) return 15;
    if (/^gemini-3\.5-flash-lite$/.test(n)) return 20;
    if (/^gemini-3\.1-flash-lite$/.test(n)) return 25;
    if (/^gemini-2\.5-flash$/.test(n)) return 30;
    if (/^gemini-2\.5-flash-lite$/.test(n)) return 35;
    if (/^gemini-3.*flash/.test(n)) return 22;
    if (/^gemini-3/.test(n)) return 28;
    if (/^gemini-2\.5/.test(n)) return 38;
    if (/^gemini-2/.test(n)) return 45;
    if (/^gemma-3/.test(n)) return 60;
    if (/^gemma/.test(n)) return 70;
    return 90;
  }

  function rankAltModel(name) {
    const n = String(name || "").toLowerCase();
    if (/deepseek-v4-pro|deepseek-r1/.test(n)) return 5;
    if (/deepseek-v4|deepseek-v3/.test(n)) return 8;
    if (/openai\/gpt-oss-120b/.test(n)) return 9;
    if (/openrouter\/free/.test(n)) return 10;
    if (/qwen.*397b|qwen4|qwen3\.8|qwen3\.5/.test(n)) return 12;
    if (/llama-3\.3-70b|nemotron.*49b/.test(n)) return 16;
    if (/gpt-oss-20b|qwen3|qwen2\.5-72b|qwen2\.5-coder-32b/.test(n)) return 20;
    if (/mistral-large|deepseek|qwen/.test(n)) return 25;
    if (/llama-3\.[1-3]-70b|claude|gpt-5|gpt-4/.test(n)) return 30;
    if (/gemma|llama|mistral/.test(n)) return 50;
    return 80;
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
        const thinkingConfig = buildThinkingConfig(model, think, maxOut);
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
        const isGem4 = isGemini4Model(model);
        const rawMax = Number(maxOut) || (isGem4 ? 4096 : 2048);
        // Gemini 4 shares output budget with thinking tokens, so enforce a safe floor
        const effMaxOut = isGem4
          ? rawMax <= 256
            ? 1024
            : Math.max(4096, rawMax)
          : Math.max(1024, rawMax);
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
        let thinkStartedAt = 0;
        let thoughtNotified = false;
        const maxThinkMs = Number(ctx.maxThinkMs) || CONSTANTS.MAX_THINK_SILENCE_MS || 32000;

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
          const parts = (c.content && c.content.parts) || [];
          const hasThought = parts.some((p) => p && p.thought);
          const piece = partTexts(c).join("");
          if (piece) {
            thinkStartedAt = 0;
            text += piece;
            emitted = true;
            ctx.onDelta(piece);
          } else if (hasThought && !emitted) {
            if (!thinkStartedAt) thinkStartedAt = Date.now();
            if (!thoughtNotified) {
              thoughtNotified = true;
              if (typeof ctx.onStatus === "function") ctx.onStatus({ stage: "thinking", model });
            }
            if (Date.now() - thinkStartedAt > maxThinkMs) {
              const e = new Error(`${model}: fikrlash juda cho'zildi.`);
              e.thinkTimeout = true;
              try { handle && handle.abort && handle.abort(); } catch (_) {}
              throw e;
            }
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
            emptyMaxTokens: finishReason === "MAX_TOKENS" || thoughtNotified,
            finishReason,
          };
        }
        return { text: text.trim(), sources: sourcesOf({ groundingMetadata: grounding }), model, provider: "gemini", usage };
      } catch (e) {
        if (e && e.thinkTimeout) {
          return { error: e.message || `${model}: fikrlash juda cho'zildi.`, timeout: true, thinkTimeout: true, emitted };
        }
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
        if (/openrouter\.ai/i.test(cfg.base)) {
          headers["HTTP-Referer"] = "https://github.com/incolb/YTassistant";
          headers["X-Title"] = "YT Assistant";
        }
        const isReasoningModel = /(deepseek|qwen3|qwen4|qwen-?3|gpt-oss|\br1\b|thinking|reasoner)/i.test(String(cfg.model || ""));
        const effMaxTokens = isReasoningModel
          ? Math.max(Number(maxOut) || 2048, Number(maxOut) <= 256 ? 1024 : 4096)
          : Number(maxOut) || 2048;

        handle = await http.request(
          cfg.base.replace(/\/+$/, "") + "/chat/completions",
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              model: cfg.model,
              max_tokens: effMaxTokens,
              stream,
              messages: payloadMsgs,
            }),
          },
          { timeoutMs: stream ? ctx.firstByteMs || CONSTANTS.FIRST_BYTE_MS : 75000, signal: ctx.signal, circuitBreaker: false }
        );

        const { res, resetTimer } = handle;
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          const msg = (data && data.error && data.error.message) || `Zaxira provayder xatosi (${res.status})`;
          const tooLarge = res.status === 413 || /context|token.*exceed|too large|length|payload/i.test(msg);
          const quota = res.status === 429;
          const retryHdr = res.headers && res.headers.get ? parseInt(res.headers.get("retry-after"), 10) || 0 : 0;
          const daily = /per\s*day|daily|tpd|rpd/i.test(msg);
          return {
            error: msg,
            model: cfg.model,
            provider: "openai-compat",
            providerLabel: cfg.label || hostLabel(cfg.base),
            quota,
            quotaKind: quota ? (tooLarge ? "tpm" : daily ? "day" : "minute") : undefined,
            retryAfter: retryHdr,
            tpm: tooLarge || (quota && /tpm|tokens?\s*per\s*min/i.test(msg)),
            busy: res.status === 502 || res.status === 503 || res.status === 504,
          };
        }

        const ct = (res.headers && res.headers.get && res.headers.get("content-type")) || "";
        // Allow null-body buffered SSE (e.g., userscript gmFetch / proxies) to flow through http.readSse
        if (!stream || (!ct.includes("event-stream") && res.body)) {
          const data = await res.json().catch(() => ({}));
          const msgObj = data.choices && data.choices[0] && data.choices[0].message;
          const rawContent = (msgObj && msgObj.content) || "";
          const text = stripThinkTags(rawContent, true);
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
          return { text, sources: [], model: cfg.model, provider: "openai-compat", providerLabel: cfg.label || hostLabel(cfg.base), usage };
        }

        let usage = null;
        let emitted = false;
        let thinkStartedAt = 0;
        let thoughtNotified = false;
        const maxThinkMs = Number(ctx.maxThinkMs) || CONSTANTS.MAX_THINK_SILENCE_MS || 32000;
        const stripper = createThinkStripper((piece) => {
          thinkStartedAt = 0;
          emitted = true;
          ctx.onDelta(piece);
        });
        const sseRes = await http.readSse(res, {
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
            if (data.error) {
              const e = new Error((data.error && data.error.message) || "Oqim xatosi");
              e.apiErr = data;
              throw e;
            }
            if (data.usage) {
              const u = data.usage;
              usage = {
                inTok: u.prompt_tokens || 0,
                outTok: u.completion_tokens || 0,
                totalTok: u.total_tokens || (u.prompt_tokens || 0) + (u.completion_tokens || 0),
              };
            }
            const delta = data.choices && data.choices[0] && data.choices[0].delta;
            const piece = (delta && delta.content) || "";
            if (piece) {
              stripper.push(piece);
            } else if (delta && (delta.reasoning_content || delta.reasoning) && !emitted) {
              if (!thinkStartedAt) thinkStartedAt = Date.now();
              if (!thoughtNotified) {
                thoughtNotified = true;
                if (typeof ctx.onStatus === "function") ctx.onStatus({ stage: "thinking", model: cfg.model });
              }
              if (Date.now() - thinkStartedAt > maxThinkMs) {
                const e = new Error(`${cfg.model}: fikrlash juda cho'zildi.`);
                e.thinkTimeout = true;
                try { handle && handle.abort && handle.abort(); } catch (_) {}
                throw e;
              }
            }
          },
        });

        // Buffered non-SSE JSON fallback when res.body was null
        if (!sseRes.streamed && sseRes.raw) {
          try {
            const data = JSON.parse(sseRes.raw);
            if (data.error) {
              return { error: data.error.message || "Zaxira provayder xatosi", model: cfg.model, provider: "openai-compat", providerLabel: cfg.label || hostLabel(cfg.base) };
            }
            const msgObj = data.choices && data.choices[0] && data.choices[0].message;
            const rawContent = (msgObj && msgObj.content) || "";
            if (rawContent) stripper.push(rawContent);
          } catch (_) {}
        }

        const text = stripper.flush();
        if (!text) {
          return { error: "Zaxira provayder bo'sh javob qaytardi.", model: cfg.model, provider: "openai-compat", providerLabel: cfg.label || hostLabel(cfg.base) };
        }
        return { text, sources: [], model: cfg.model, provider: "openai-compat", providerLabel: cfg.label || hostLabel(cfg.base), usage };
      } catch (e) {
        if (e && e.thinkTimeout) {
          return { error: e.message || `${cfg.model}: fikrlash juda cho'zildi.`, timeout: true, thinkTimeout: true, model: cfg.model, provider: "openai-compat", providerLabel: cfg.label || hostLabel(cfg.base) };
        }
        if (e && e.apiErr) {
          const msg = (e.apiErr.error && e.apiErr.error.message) || "Zaxira provayder oqim xatosi";
          const code = Number(e.apiErr.error && e.apiErr.error.code) || 0;
          return {
            error: msg,
            model: cfg.model,
            provider: "openai-compat",
            providerLabel: cfg.label || hostLabel(cfg.base),
            quota: code === 429 || /rate\s*limit|quota/i.test(msg),
            busy: code === 502 || code === 503 || code === 504,
          };
        }
        if (e && e.name === "AbortError" && (e.externalAbort || (ctx.signal && ctx.signal.aborted))) {
          return { error: "Bekor qilindi", cancelled: true };
        }
        return {
          error:
            e && e.name === "AbortError"
              ? "Zaxira provayder javob bermadi."
              : "Zaxira provayderga ulanib bo'lmadi: " + (e && e.message ? e.message : String(e)),
          timeout: !!(e && e.name === "AbortError"),
          model: cfg.model,
          provider: "openai-compat",
          providerLabel: cfg.label || hostLabel(cfg.base),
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

    function buildAltPool(c) {
      const pool = [];
      const seen = new Set();
      const push = (entry, fallbackId) => {
        if (!entry || entry.enabled === false) return;
        const base = String(entry.base || "").trim().replace(/\/+$/, "");
        const key = String(entry.key || "").trim();
        const model = String(entry.model || "").trim();
        if (!base || !model || (!key && !isLocalUrl(base))) return;
        const sig = `${base.toLowerCase()}|${model.toLowerCase()}`;
        if (seen.has(sig)) return;
        seen.add(sig);
        const id = String(entry.id || fallbackId || `p${pool.length}`);
        const label = String(entry.label || "").trim() || hostLabel(base);
        pool.push({ id, label, base, key, model });
      };
      // Legacy single altBase/altKey/altModel always supported as Slot 0
      push({ id: "0", base: c.altBase, key: c.altKey, model: c.altModel }, "0");
      if (Array.isArray(c.altProviders)) {
        c.altProviders.forEach((p, idx) => push(p, String(idx + 1)));
      }
      return pool.slice(0, 6);
    }

    async function getConnState(cfg) {
      const c =
        cfg && "apiKey" in cfg
          ? cfg
          : await storage.get(["apiKey", "altBase", "altKey", "altModel", "altProviders", "primaryEngine"], "local");
      const conn = c.apiKey ? { kind: "key", apiKey: c.apiKey, base: CONSTANTS.GOOGLE_API_BASE } : null;
      const altPool = buildAltPool(c);
      const alt = altPool[0] || null;
      const primaryEngine = c.primaryEngine === "alt" ? "alt" : "gemini";
      return { conn, alt, altPool, primaryEngine };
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
      await storage.remove("_bgSearchBlockedUntil", "session").catch(() => {});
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

    async function listAltModels({ base, key } = {}) {
      const cleanBase = String(base || "").trim().replace(/\/+$/, "");
      const cleanKey = String(key || "").trim();
      if (!cleanBase) return { error: "Base URL kiritilmagan." };
      let u;
      try {
        u = new URL(cleanBase);
      } catch (_) {
        return { error: "Noto'g'ri Base URL formati." };
      }
      if (u.protocol !== "https:" && !isLocalUrl(cleanBase)) {
        return { error: "Faqat HTTPS yoki lokal Ollama/LM Studio manzili ruxsat etiladi." };
      }
      const headers = { Accept: "application/json" };
      if (cleanKey) headers.authorization = `Bearer ${cleanKey}`;
      const filterAndSort = (ids) =>
        ids
          .filter(Boolean)
          .filter((n) => !/(embed|whisper|tts|rerank|moderation|guard|flux|sdxl|stable-diffusion|bge-|nv-embed|audio|speech|vision-parse|ocr)/i.test(n))
          .filter((v, i, a) => a.indexOf(v) === i)
          .sort((a, b) => rankAltModel(a) - rankAltModel(b) || a.localeCompare(b))
          .slice(0, 80);

      let handle = null;
      try {
        handle = await http.request(`${cleanBase}/models`, { headers }, { timeoutMs: 20000, circuitBreaker: false });
        if (handle.res.ok) {
          const data = await handle.res.json().catch(() => ({}));
          const arr = Array.isArray(data && data.data) ? data.data : Array.isArray(data) ? data : [];
          const models = filterAndSort(arr.map((m) => String((m && (m.id || m.name)) || "")));
          if (models.length) return { models };
        } else if (!isLocalUrl(cleanBase)) {
          const data = await handle.res.json().catch(() => ({}));
          return { error: (data && data.error && data.error.message) || `API xatosi (${handle.res.status})` };
        }
      } catch (e) {
        if (!isLocalUrl(cleanBase)) return { error: friendlyError(e) };
      } finally {
        if (handle) handle.cleanup();
      }

      // Local Ollama fallback: /api/tags
      if (isLocalUrl(cleanBase)) {
        let h2 = null;
        try {
          h2 = await http.request(`${u.origin}/api/tags`, { headers: { Accept: "application/json" } }, { timeoutMs: 10000, circuitBreaker: false });
          if (h2.res.ok) {
            const d2 = await h2.res.json().catch(() => ({}));
            const models = filterAndSort((d2.models || []).map((m) => String((m && (m.name || m.model)) || "")));
            return { models };
          }
        } catch (e) {
          return { error: "Lokal Ollama serveriga ulanib bo'lmadi: " + friendlyError(e) };
        } finally {
          if (h2) h2.cleanup();
        }
      }
      return { models: [] };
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
        ["apiKey", "model", "fallbacks", "blocked", "altBase", "altKey", "altModel", "altProviders", "primaryEngine", "quickModel", "cachedModels"],
        "local"
      );
      const { model, fallbacks, blocked, quickModel } = cfgAll;
      const { conn, alt, altPool, primaryEngine } = await getConnState(cfgAll);
      if (!conn && !altPool.length) return { error: "NO_KEY" };

      const imgInput = Array.isArray(frames) && frames.length ? frames : frame ? [frame] : null;
      const ytUri = isValidYtUrl(videoUri) ? videoUri : "";
      const chosen = String(preferModel != null ? preferModel : quickModel || "").trim();
      const chosenAltId = chosen === "alt" ? "0" : chosen.startsWith("alt:") ? chosen.slice(4) : null;
      const preferAlt =
        !requireVideoUri &&
        altPool.length > 0 &&
        (chosenAltId !== null || explicitProvider === "openai-compat" || (!chosen && primaryEngine === "alt") || !conn);

      const main = model && !model.startsWith("claude") ? model : CONSTANTS.DEFAULT_MODEL;
      const rawFb = fallbacks == null ? CONSTANTS.DEFAULT_FALLBACKS : fallbacks;
      const extra = rawFb
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      // Merge built-in free-tier safety net models after configured fallbacks so separate quota buckets are always available
      const safetyPool = CONSTANTS.DEFAULT_FALLBACKS.split(",").map((s) => s.trim()).filter(Boolean);
      let chain = eco ? [...extra, main, ...safetyPool] : [main, ...extra, ...safetyPool];
      if (chosen && chosenAltId === null) chain = [chosen, ...chain];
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
            if (!altPool.length || requireVideoUri) {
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
      const deadline = Date.now() + (ytUri ? 115000 : CONSTANTS.TOTAL_ASK_DEADLINE_MS || 85000);
      const emitStatus = (st) => {
        if (typeof ctx.onStatus === "function") {
          try { ctx.onStatus(st); } catch (_) {}
        }
      };
      const cx = {
        signal: ctx.signal,
        onStatus: emitStatus,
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

      const runAltPool = async () => {
        if (!altPool.length) return { error: "Zaxira provayder sozlanmagan." };
        const prov = registry.get("openai-compat");
        let ordered = altPool.slice();
        if (chosenAltId !== null) {
          const idx = ordered.findIndex((p) => p.id === chosenAltId);
          if (idx > 0) ordered = [ordered[idx], ...ordered.slice(0, idx), ...ordered.slice(idx + 1)];
        }
        if (excl && excl.size) {
          const filtered = ordered.filter((p) => !excl.has(p.model) && !excl.has("alt:" + p.id));
          if (filtered.length) ordered = filtered;
        }
        const tNow = Date.now();
        let activeList = ordered.filter((p) => !(block["alt:" + p.id] > tNow));
        if (!activeList.length) {
          // Probe soonest-unblocking provider once instead of deadlocking
          activeList = ordered.slice().sort((a, b) => (block["alt:" + a.id] || 0) - (block["alt:" + b.id] || 0)).slice(0, 1);
        }

        let altLast = { error: "Zaxira provayder javob bermadi." };
        for (let aiIdx = 0; aiIdx < activeList.length; aiIdx++) {
          if (aiIdx > 0 && Date.now() >= deadline - 6000) break;
          const cfgItem = activeList[aiIdx];
          const remMs = Math.max(10000, deadline - Date.now());
          cx.firstByteMs = Math.min(aiIdx === 0 ? CONSTANTS.FIRST_BYTE_MS : 22000, remMs);
          cx.maxThinkMs = Math.min(Number(ctx.maxThinkMs) || CONSTANTS.MAX_THINK_SILENCE_MS || 32000, remMs);
          emitStatus({ stage: aiIdx > 0 ? "fallback" : "model", model: `${cfgItem.label}:${cfgItem.model}` });
          triedModels.push(`${cfgItem.label}:${cfgItem.model}`);
          reset();
          let a = await prov.invoke({ cfg: cfgItem, system, messages, maxOut, frames: imgInput }, cx);
          if (!a.text && !a.cancelled && imgInput && Date.now() < deadline - 6000 && /image|vision|multimodal|content|unsupported/i.test(a.error || "")) {
            reset();
            a = await prov.invoke({ cfg: cfgItem, system, messages, maxOut, frames: null }, cx);
          }
          if (!a.text && !a.cancelled && a.tpm && Date.now() < deadline - 6000) {
            const comp = compactPayloadForTpm(system, messages, 1);
            reset();
            a = await prov.invoke({ cfg: cfgItem, system: comp.system, messages: comp.messages, maxOut, frames: null }, cx);
          }
          if (a.text) {
            if (block["alt:" + cfgItem.id]) await setModelBlock("alt:" + cfgItem.id, null);
            const rec = await recordUsage(a.usage, a.text, messages, system, "openai-compat");
            a.usage = rec.usage;
            a.usageStats = rec.usageStats;
            return a;
          }
          if (a.cancelled) return a;
          altLast = a;
          // Put ONLY the rate-limited/busy provider slot on short cooldown and fail over to the next free provider
          if (a.quota || a.busy) {
            const ms =
              a.quotaKind === "day"
                ? 20 * 60 * 1000
                : Math.min(62, (a.retryAfter || 45) + 1) * 1000;
            block["alt:" + cfgItem.id] = Date.now() + ms;
            await setModelBlock("alt:" + cfgItem.id, block["alt:" + cfgItem.id]);
          }
        }
        return altLast;
      };

      let altPoolTried = false;
      if (preferAlt) {
        altPoolTried = true;
        const a = await runAltPool();
        if (a.text || a.cancelled) return a;
        last = a;
      }

      if (search && !searchBlockedUntil) {
        try {
          const persisted = Number(await storage.getOne("_bgSearchBlockedUntil", 0, "session")) || 0;
          if (persisted > Date.now()) searchBlockedUntil = persisted;
        } catch (_) {}
      }

      const gemProv = registry.get("gemini");
      let spilloverLoaded = false;
      let fallbackFastThink = think;

      for (let idx = 0; idx < models.length; idx++) {
        if (idx > 0 && Date.now() >= deadline - 6000) break;
        const m = models[idx];
        triedModels.push(m);
        const remMs = Math.max(10000, deadline - Date.now());
        const baseFb = idx === 0
          ? Math.min(fb || CONSTANTS.FIRST_BYTE_MS, ytUri ? 52000 : 32000)
          : ytUri
          ? 35000
          : 22000;
        cx.firstByteMs = Math.min(baseFb, remMs);
        cx.maxThinkMs = Math.min(Number(ctx.maxThinkMs) || (ytUri ? 45000 : CONSTANTS.MAX_THINK_SILENCE_MS || 32000), remMs);
        emitStatus({ stage: idx > 0 ? "fallback" : "model", model: m });

        let curSystem = system;
        let curMessages = messages;
        let curMaxOut = maxOut;
        let curThink = fallbackFastThink;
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

          // 0. Think-silence stall -> immediately downgrade thinking to "low" and retry once if time remains
          if (!last.text && last.thinkTimeout) {
            fallbackFastThink = "low";
            if (curThink !== "low" && Date.now() < deadline - 14000) {
              curThink = "low";
              emitStatus({ stage: "fast-retry", model: m });
              last = await call();
              if (last.cancelled) return last;
            }
          }
          if (!last.text && last.timeout && (curThink === "medium" || curThink === "high")) {
            fallbackFastThink = "low";
          }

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
              storage.set({ _bgSearchBlockedUntil: searchBlockedUntil }, "session").catch(() => {});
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
            // Gemini 4 rejects "minimal"; downgrade to "low" + larger output budget instead
            curThink = last.emptyMaxTokens ? (isGemini4Model(m) ? "low" : "minimal") : null;
            if (last.emptyMaxTokens) curMaxOut = Math.max(curMaxOut || 4096, isGemini4Model(m) ? 8192 : 4096);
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
            curThink = isGemini4Model(m) ? "low" : "minimal";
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

        // Before spilling to weak Gemma models, try configured Free External Pool (NVIDIA/Groq/OpenRouter/Ollama) first!
        if (canSpill && idx === models.length - 1 && altPool.length && !altPoolTried && !requireVideoUri) {
          altPoolTried = true;
          const a = await runAltPool();
          if (a.text || a.cancelled) return a;
        }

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

      if (altPool.length && !altPoolTried && !requireVideoUri) {
        const a = await runAltPool();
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
        ["apiKey", "model", "fallbacks", "altBase", "altKey", "altModel", "altProviders", "primaryEngine", "quickModel", "cachedModels", "usageStats", "blocked"],
        "local"
      );
      const main = s.model && !s.model.startsWith("claude") ? s.model : CONSTANTS.DEFAULT_MODEL;
      const fbs = (s.fallbacks == null ? CONSTANTS.DEFAULT_FALLBACKS : s.fallbacks)
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      const discovered = Array.isArray(s.cachedModels) ? s.cachedModels : [];
      const altPool = buildAltPool(s);
      const primaryEngine = s.primaryEngine === "alt" ? "alt" : "gemini";
      const options = [];
      const seen = new Set();
      const pushOpt = (value, label) => {
        if (!seen.has(value)) {
          seen.add(value);
          options.push({ value, label });
        }
      };
      const hasGem = !!String(s.apiKey || "").trim();
      if (hasGem || altPool.length) {
        const autoLbl =
          primaryEngine === "alt" && altPool.length
            ? `Avto (${altPool[0].label}: ${altPool[0].model})`
            : hasGem
            ? `Avto (${main})`
            : `Avto (${altPool[0].label}: ${altPool[0].model})`;
        pushOpt("", autoLbl);
      }
      altPool.forEach((p, idx) => {
        const val = idx === 0 && p.id === "0" ? "alt" : `alt:${p.id}`;
        pushOpt(val, `${p.label}: ${p.model}`);
      });
      if (hasGem) {
        [main, ...fbs, ...discovered.slice(0, 10)].forEach((m) => pushOpt(m, m));
      }
      const day = todayKey();
      const st = s.usageStats && s.usageStats.day === day ? s.usageStats : { day, reqs: 0, inTok: 0, outTok: 0 };
      const now = Date.now();
      const blockedModels = Object.keys(s.blocked || {}).filter((k) => s.blocked[k] > now);
      return { quickModel: s.quickModel || "", mainModel: main, primaryEngine, altCount: altPool.length, options, usageStats: st, blockedModels };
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
      listAltModels,
      getQuickModelInfo,
      validateKey,
      resetCooldowns,
      setConcurrencyLimit,
      buildThinkingConfig,
      stripThinkTags,
      createThinkStripper,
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
          configured: { gemini: !!s.conn, alt: !!s.alt, altCount: s.altPool.length, primaryEngine: s.primaryEngine },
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
