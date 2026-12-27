// Gemini (va ixtiyoriy OpenAI-mos zaxira provayder) ga so'rov yuboradi.
// Kalitlar faqat foydalanuvchining brauzerida (chrome.storage.local) saqlanadi.
const GOOGLE = "https://generativelanguage.googleapis.com";
const DEFAULT_MODEL = "gemini-3.8-flash";
const DEFAULT_FALLBACKS = "gemini-3.5-flash-lite";
const UPDATE_REPO = "incolb/YTassistant";
const UPDATE_RAW = `https://raw.githubusercontent.com/${UPDATE_REPO}/main/`;
const UPDATE_USERSCRIPT_URL = UPDATE_RAW + "YT-Assistant.user.js";
const UPDATE_ZIP_URL = UPDATE_RAW + "YT-Assistant.zip";
const UPDATE_PAGE_URL = `https://github.com/${UPDATE_REPO}`;
const UPDATE_CHECK_TTL = 6 * 3600e3; // 6 soat
const TIMEOUT_MS = 95000; // oqimsiz so'rov: umumiy kutish
const FIRST_BYTE_MS = 75000; // oqimli so'rov: birinchi bo'lakkacha (o'ylash vaqti ham shu yerda)
const IDLE_MS = 35000; // oqimli so'rov: bo'laklar orasidagi eng uzun tanaffus
const MAX_AUTO_WAIT = 65; // soniya: daqiqalik limitda shuncha kutib, o'zi qayta uriniladi

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

const isLocalUrl = (u) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i.test(String(u || "").trim());

function friendlyError(e) {
  return e.name === "AbortError"
    ? "Server javob bermadi (vaqt tugadi)."
    : /Failed to fetch/i.test(String(e.message))
    ? "Serverga ulanib bo'lmadi (internet yoki hudud bloki)."
    : String(e.message || e);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "ask") {
    askGemini(msg, sender.tab && sender.tab.id)
      .then(sendResponse)
      .catch((e) => sendResponse({ error: friendlyError(e) }));
    return true; // javob asinxron
  }
  if (msg.type === "key-status") {
    getConnState()
      .then((s) => sendResponse({ ok: !!(s.conn || s.alt), mode: s.conn ? "key" : s.alt ? "alt" : null }))
      .catch(() => sendResponse({ ok: false, mode: null }));
    return true;
  }
  if (msg.type === "validate-key") {
    validateKey(msg.key).then(sendResponse).catch(() => sendResponse({ ok: false, kind: "network" }));
    return true;
  }
  if (msg.type === "list-models") {
    listModels()
      .then(sendResponse)
      .catch((e) => sendResponse({ error: String(e.message || e) }));
    return true;
  }
  if (msg.type === "check-update") {
    checkUpdate(!!msg.force)
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, current: getCurVersion(), error: friendlyError(e) }));
    return true;
  }
  if (msg.type === "model-quick-list") {
    getQuickModelInfo()
      .then(sendResponse)
      .catch((e) => sendResponse({ error: friendlyError(e) }));
    return true;
  }
  if (msg.type === "set-quick-model") {
    chrome.storage.local.set({ quickModel: String(msg.value || "") })
      .then(() => getQuickModelInfo())
      .then(sendResponse)
      .catch((e) => sendResponse({ error: friendlyError(e) }));
    return true;
  }
  if (msg.type === "sponsorblock") {
    fetchSponsorBlock(msg.vid, msg.categories)
      .then(sendResponse)
      .catch(() => sendResponse({ segments: [] }));
    return true;
  }
  if (msg.type === "lrclib") {
    fetchLrclibLyrics(msg)
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: friendlyError(e) }));
    return true;
  }
  if (msg.type === "open-options") {
    chrome.runtime.openOptionsPage();
  }
});

// Oqimli javob: kontent skript port ochadi, javob bo'laklab ({delta}) keladi, oxirida {done}
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "ask-stream") return;
  const ac = new AbortController();
  let closed = false;
  port.onDisconnect.addListener(() => { closed = true; ac.abort(); });
  const post = (m) => { if (!closed) { try { port.postMessage(m); } catch (_) { /* port yopilgan */ } } };
  // Kontent skript "fon jarayoni tirikmi" deb bilishi uchun har 8 soniyada ping yuboramiz
  const hb = setInterval(() => post({ type: "ping" }), 8000);
  port.onDisconnect.addListener(() => clearInterval(hb));
  port.onMessage.addListener(async (msg) => {
    if (!msg || msg.type !== "ask") return;
    try {
      const r = await askGemini(msg, port.sender && port.sender.tab && port.sender.tab.id, {
        signal: ac.signal,
        onDelta: (text) => post({ type: "delta", text }),
        onReset: () => post({ type: "reset" }),
      });
      clearInterval(hb);
      post({ type: "done", result: r });
    } catch (e) {
      clearInterval(hb);
      post({ type: "done", result: { error: friendlyError(e) } });
    }
  });
});

// MV3 service worker 30 soniya hech narsa bo'lmasa o'chiriladi (uzoq "o'ylash" yoki limit kutish paytida ham).
// So'rov davomida har 20 soniyada kengaytma API'sini chaqirib, uni tirik ushlaymiz.
const KEEPALIVE_MS = 20000;
let kaCount = 0, kaTimer = null;
function keepAlive(on) {
  kaCount = Math.max(0, kaCount + (on ? 1 : -1));
  if (kaCount > 0 && !kaTimer) {
    kaTimer = setInterval(() => {
      try { chrome.runtime.getPlatformInfo(() => void chrome.runtime.lastError); } catch (_) { /* API yo'q bo'lsa e'tibor bermaymiz */ }
    }, KEEPALIVE_MS);
  } else if (kaCount === 0 && kaTimer) { clearInterval(kaTimer); kaTimer = null; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function notify(tabId, n) {
  if (tabId == null) return;
  try {
    chrome.tabs.sendMessage(tabId, { type: "status", n }).catch(() => {});
  } catch (_) { /* e'tiborsiz */ }
}

// Google xatosidan limit turini va kutish vaqtini ajratib olish
function parseQuota(data) {
  const details = data?.error?.details || [];
  let retry = 0, day = false, zero = /limit:\s*0\b/.test(data?.error?.message || "");
  for (const d of details) {
    const type = d["@type"] || "";
    if (/RetryInfo/.test(type) && d.retryDelay) retry = Math.ceil(parseFloat(d.retryDelay)) || 0;
    if (/QuotaFailure/.test(type)) {
      for (const v of d.violations || []) {
        if (/PerDay/i.test(v.quotaId || "")) day = true;
        if (String(v.quotaValue) === "0") zero = true;
      }
    }
  }
  return { kind: zero ? "zero" : day ? "day" : "minute", retry };
}

function httpError(res, data, model) {
  const busy = res.status === 503 || data?.error?.status === "UNAVAILABLE";
  if (res.status === 429) {
    const q = parseQuota(data);
    return {
      error: `Limit (${model}): ${data?.error?.message || ""}`.trim(),
      quota: true, quotaKind: q.kind, retryAfter: q.retry,
    };
  }
  return { error: data?.error?.message || `API xatosi (${res.status})`, busy };
}
const partTexts = (cand) => (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || "");
function sourcesOf(cand) {
  return (cand?.groundingMetadata?.groundingChunks || [])
    .map((c) => c.web)
    .filter((w) => w && w.uri)
    .map((w) => ({ title: w.title || "", uri: w.uri }))
    .filter((s, i, a) => a.findIndex((x) => x.uri === s.uri) === i)
    .slice(0, 5);
}

// Ulanish holati: Gemini shaxsiy kalit va/yoki OpenAI-mos zaxira provayder (jumladan lokal Ollama/LM Studio)
async function getConnState(cfg) {
  const c = cfg && "apiKey" in cfg
    ? cfg
    : await chrome.storage.local.get(["apiKey", "altBase", "altKey", "altModel"]);
  const conn = c.apiKey ? { kind: "key", apiKey: c.apiKey, base: GOOGLE } : null;
  const altBase = String(c.altBase || "").trim();
  const altKey = String(c.altKey || "").trim();
  const altModel = String(c.altModel || "").trim();
  const alt = altBase && altModel && (altKey || isLocalUrl(altBase))
    ? { base: altBase, key: altKey, model: altModel }
    : null;
  return { conn, alt };
}

// Model avlodiga mos thinkingConfig: Gemini 3/4 -> thinkingLevel, Gemini 2.5 -> thinkingBudget
function buildThinkingConfig(model, think) {
  if (think === null || think === undefined) return null;
  if (/^gemini-(3|4)/i.test(model)) {
    return { thinkingLevel: think || "low" };
  }
  if (/^gemini-2\.5/i.test(model)) {
    const isPro = /pro/i.test(model);
    const map = { minimal: isPro ? 1024 : 0, low: 1024, medium: 4096, high: 8192 };
    const budget = map[think] !== undefined ? map[think] : -1;
    return { thinkingBudget: budget };
  }
  return null;
}

const isValidYtUrl = (u) => /^https:\/\/(?:www\.)?youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(String(u || "").trim());

// Gemini: bitta modelga bitta so'rov. ctx.onDelta berilsa, javob oqim (SSE) bilan bo'laklab keladi.
async function callModel(model, conn, system, messages, search, maxOut, think, frames, videoUri, ctx = {}) {
  const stream = typeof ctx.onDelta === "function";
  const ctrl = new AbortController();
  let timer;
  const arm = (ms) => { clearTimeout(timer); timer = setTimeout(() => ctrl.abort(), ms); };
  const onExt = () => ctrl.abort();
  if (ctx.signal) {
    if (ctx.signal.aborted) return { error: "Bekor qilindi", cancelled: true };
    ctx.signal.addEventListener("abort", onExt);
  }
  arm(stream ? ctx.firstByteMs || FIRST_BYTE_MS : TIMEOUT_MS);
  let emitted = false;
  try {
    const thinkingConfig = buildThinkingConfig(model, think);
    const imgList = Array.isArray(frames) ? frames.filter((f) => f && f.data) : frames && frames.data ? [frames] : [];
    const safeVideoUri = isValidYtUrl(videoUri) ? videoUri : "";
    const lastUserIdx = (() => {
      for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role !== "assistant") return i;
      return -1;
    })();
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((x, idx) => {
        const parts = [];
        if (idx === lastUserIdx && safeVideoUri) {
          parts.push({ fileData: { fileUri: safeVideoUri } });
        }
        if (idx === lastUserIdx && imgList.length) {
          imgList.forEach((im) => parts.push({ inlineData: { mimeType: im.mimeType || "image/jpeg", data: im.data } }));
        }
        parts.push({ text: x.content });
        return {
          role: x.role === "assistant" ? "model" : "user",
          parts,
        };
      }),
      generationConfig: {
        maxOutputTokens: maxOut || 2048,
        ...(thinkingConfig ? { thinkingConfig } : {}),
      },
    };
    if (search) body.tools = [{ google_search: {} }];

    const res = await fetch(
      `${conn.base}/v1beta/models/${encodeURIComponent(model)}:${
        stream ? "streamGenerateContent?alt=sse" : "generateContent"
      }`,
      {
        method: "POST",
        signal: ctrl.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": conn.apiKey },
        body: JSON.stringify(body),
      }
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return httpError(res, data, model);
    }

    if (!stream) {
      const data = await res.json().catch(() => ({}));
      const cand = data.candidates?.[0];
      const text = partTexts(cand).join("\n").trim();
      if (!text) return { error: "Model bo'sh javob qaytardi (kontent bloklangan bo'lishi mumkin)." };
      const um = data.usageMetadata || null;
      const usage = um ? {
        inTok: um.promptTokenCount || 0,
        outTok: um.candidatesTokenCount || 0,
        totalTok: um.totalTokenCount || ((um.promptTokenCount || 0) + (um.candidatesTokenCount || 0)),
      } : null;
      return { text, sources: sourcesOf(cand), model, usage };
    }

    // ---- Oqimli javob (Server-Sent Events) ----
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "", text = "", grounding = null, blocked = "", usage = null;
    const handle = (lines) => {
      let data;
      try { data = JSON.parse(lines.join("\n")); } catch (_) { return; }
      if (data.error) { const e = new Error(data.error.message || "Oqim xatosi"); e.apiErr = data; throw e; }
      if (data.usageMetadata) {
        const um = data.usageMetadata;
        usage = {
          inTok: um.promptTokenCount || 0,
          outTok: um.candidatesTokenCount || 0,
          totalTok: um.totalTokenCount || ((um.promptTokenCount || 0) + (um.candidatesTokenCount || 0)),
        };
      }
      const c = data.candidates?.[0];
      if (!c) { if (data.promptFeedback?.blockReason) blocked = data.promptFeedback.blockReason; return; }
      if (c.groundingMetadata) grounding = c.groundingMetadata;
      const piece = partTexts(c).join("");
      if (piece) { text += piece; emitted = true; ctx.onDelta(piece); }
    };
    const dataLines = (evt) => evt.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, ""));
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      arm(IDLE_MS);
      buf += dec.decode(value, { stream: true });
      let m;
      while ((m = /\r?\n\r?\n/.exec(buf))) {
        const evt = buf.slice(0, m.index);
        buf = buf.slice(m.index + m[0].length);
        const dl = dataLines(evt);
        if (dl.length) handle(dl);
      }
    }
    buf += dec.decode();
    if (buf.trim()) { const dl = dataLines(buf); if (dl.length) handle(dl); }
    if (!text.trim()) {
      return { error: "Model bo'sh javob qaytardi" + (blocked ? ` (${blocked})` : " (kontent bloklangan bo'lishi mumkin).") };
    }
    return { text: text.trim(), sources: sourcesOf({ groundingMetadata: grounding }), model, usage };
  } catch (e) {
    if (e.apiErr) {
      return { ...httpError({ status: e.apiErr.error?.code }, e.apiErr, model), emitted };
    }
    if (e.name === "AbortError") {
      if (ctx.signal && ctx.signal.aborted) return { error: "Bekor qilindi", cancelled: true };
      return {
        error: stream
          ? `${model}: javob uzilib qoldi (javob kelmay qoldi).`
          : `${model}: ${TIMEOUT_MS / 1000} soniyada javob bermadi.`,
        timeout: true, emitted,
      };
    }
    throw e;
  } finally {
    clearTimeout(timer);
    if (ctx.signal) ctx.signal.removeEventListener("abort", onExt);
  }
}

// Ixtiyoriy zaxira provayder (OpenAI-mos /chat/completions: Groq, OpenRouter, DeepSeek, Ollama, LM Studio)
async function callAlt(cfg, system, messages, maxOut, frames, ctx = {}) {
  const stream = typeof ctx.onDelta === "function";
  const ctrl = new AbortController();
  let timer;
  const arm = (ms) => { clearTimeout(timer); timer = setTimeout(() => ctrl.abort(), ms); };
  const onExt = () => ctrl.abort();
  if (ctx.signal) {
    if (ctx.signal.aborted) return { error: "Bekor qilindi", cancelled: true };
    ctx.signal.addEventListener("abort", onExt);
  }
  arm(75000);
  try {
    const sys = system.length > 160000 ? system.slice(0, 160000) + "\n[...]" : system;
    const imgList = Array.isArray(frames) ? frames.filter((f) => f && f.data) : frames && frames.data ? [frames] : [];
    const lastUserIdx = (() => {
      for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role !== "assistant") return i;
      return -1;
    })();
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

    const res = await fetch(cfg.base.replace(/\/+$/, "") + "/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers,
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: maxOut || 2048,
        stream,
        messages: payloadMsgs,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { error: data?.error?.message || `Zaxira provayder xatosi (${res.status})`, model: cfg.model };
    }
    const ct = res.headers.get("content-type") || "";
    if (!stream || !ct.includes("event-stream") || !res.body) {
      const data = await res.json().catch(() => ({}));
      const text = (data.choices?.[0]?.message?.content || "").trim();
      if (!text) return { error: "Zaxira provayder bo'sh javob qaytardi.", model: cfg.model };
      if (stream) ctx.onDelta(text);
      const u = data.usage || null;
      const usage = u ? { inTok: u.prompt_tokens || 0, outTok: u.completion_tokens || 0, totalTok: u.total_tokens || ((u.prompt_tokens || 0) + (u.completion_tokens || 0)) } : null;
      return { text, sources: [], model: cfg.model, usage };
    }

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "", text = "", usage = null;
    const handle = (line) => {
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") return;
      let data;
      try { data = JSON.parse(raw); } catch (_) { return; }
      if (data.usage) {
        const u = data.usage;
        usage = { inTok: u.prompt_tokens || 0, outTok: u.completion_tokens || 0, totalTok: u.total_tokens || ((u.prompt_tokens || 0) + (u.completion_tokens || 0)) };
      }
      const piece = data.choices?.[0]?.delta?.content || "";
      if (piece) { text += piece; ctx.onDelta(piece); }
    };
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      arm(IDLE_MS);
      buf += dec.decode(value, { stream: true });
      const lines = buf.split(/\r?\n/);
      buf = lines.pop() || "";
      for (const l of lines) if (l.startsWith("data:")) handle(l);
    }
    if (buf.startsWith("data:")) handle(buf);
    if (!text.trim()) return { error: "Zaxira provayder bo'sh javob qaytardi.", model: cfg.model };
    return { text: text.trim(), sources: [], model: cfg.model, usage };
  } catch (e) {
    if (e.name === "AbortError" && ctx.signal && ctx.signal.aborted) return { error: "Bekor qilindi", cancelled: true };
    return {
      error: e.name === "AbortError" ? "Zaxira provayder javob bermadi." : "Zaxira provayderga ulanib bo'lmadi: " + e.message,
      model: cfg.model,
    };
  } finally {
    clearTimeout(timer);
    if (ctx.signal) ctx.signal.removeEventListener("abort", onExt);
  }
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
async function recordUsage(usage, text, messages, system) {
  const approxIn = Math.ceil((String(system || "").length + JSON.stringify(messages || []).length) / 4);
  const approxOut = Math.ceil(String(text || "").length / 4);
  const u = usage && (usage.inTok || usage.outTok)
    ? usage
    : { inTok: approxIn, outTok: approxOut, totalTok: approxIn + approxOut, approx: true };
  try {
    const day = todayKey();
    const { usageStats } = await chrome.storage.local.get("usageStats");
    const st = usageStats && usageStats.day === day ? { ...usageStats } : { day, reqs: 0, inTok: 0, outTok: 0 };
    st.reqs += 1;
    st.inTok += u.inTok || 0;
    st.outTok += u.outTok || 0;
    await chrome.storage.local.set({ usageStats: st });
    return { usage: u, usageStats: st };
  } catch (_) {
    return { usage: u, usageStats: null };
  }
}

async function askOnce({ system, messages, search, maxOut, eco, think, fb, frame, frames, videoUri, requireVideoUri, preferModel }, ctx = {}) {
  const cfgAll = await chrome.storage.local.get([
    "apiKey", "model", "fallbacks", "blocked", "altBase", "altKey", "altModel", "quickModel",
  ]);
  const { model, fallbacks, blocked, quickModel } = cfgAll;
  const { conn, alt } = await getConnState(cfgAll);
  if (!conn && !alt) return { error: "NO_KEY" };
  const imgInput = Array.isArray(frames) && frames.length ? frames : frame ? [frame] : null;
  const ytUri = isValidYtUrl(videoUri) ? videoUri : "";
  const chosen = String(preferModel != null ? preferModel : (quickModel || "")).trim();
  const preferAlt = chosen === "alt" && !!alt && !requireVideoUri;

  const main = model && !model.startsWith("claude") ? model : DEFAULT_MODEL;
  const extra = (fallbacks == null ? DEFAULT_FALLBACKS : fallbacks)
    .split(",").map((s) => s.trim()).filter(Boolean);
  // Tejamkor rejimda kichik (zaxira) modellar birinchi sinaladi; foydalanuvchi panelda model tanlagan bo'lsa, u 1-o'rinda
  let chain = eco ? [...extra, main] : [main, ...extra];
  if (chosen && chosen !== "alt") chain = [chosen, ...chain];
  chain = chain.filter((m, i, a) => a.indexOf(m) === i);
  if (!conn) chain = [];

  // Limiti tugagan modellarni vaqtincha o'tkazib yuboramiz
  const now = Date.now();
  const block = { ...(blocked || {}) };
  let models = chain.filter((m) => !(block[m] > now));
  if (chain.length && !models.length) {
    const soonest = Math.min(...chain.map((m) => (block[m] || 0) - now));
    if (soonest <= MAX_AUTO_WAIT * 1000) {
      if (!alt || requireVideoUri) return { error: "Limit", quota: true, quotaKind: "minute", retryAfter: Math.max(1, Math.ceil(soonest / 1000)) };
      models = []; // faqat zaxira provayder
    } else models = chain; // blok eskirgan bo'lishi mumkin: bir marta sinab ko'ramiz
  }

  let last = { error: "Noma'lum xato" };
  // Oqim: model almashganda (yoki qayta urinishda) oldingi yarim javob UI da tozalanadi
  let emitted = false;
  const cx = {
    signal: ctx.signal,
    onDelta: ctx.onDelta ? (d) => { emitted = true; ctx.onDelta(d); } : null,
  };
  const reset = () => { if (emitted && ctx.onReset) ctx.onReset(); emitted = false; };

  if (preferAlt) {
    reset();
    let a = await callAlt(alt, system, messages, maxOut, imgInput, cx);
    if (!a.text && !a.cancelled && imgInput && /image|vision|multimodal|content/i.test(a.error || "")) {
      reset();
      a = await callAlt(alt, system, messages, maxOut, null, cx);
    }
    if (a.text) {
      const rec = await recordUsage(a.usage, a.text, messages, system);
      a.usage = rec.usage; a.usageStats = rec.usageStats;
      return a;
    }
    if (a.cancelled) return a;
    last = a;
  }

  let mi = 0;
  for (const m of models) {
    // Asosiy modelga yetarli o'ylash vaqti beriladi; video URI yuborilganda ko'proq vaqt kerak
    cx.firstByteMs = mi++ === 0 && fb ? (ytUri ? Math.max(fb, 75000) : fb) : undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      let useSearch = !!search;
      let useThink = think;
      let useFrames = imgInput;
      let useVideoUri = ytUri;
      const call = () => { reset(); return callModel(m, conn, system, messages, useSearch, maxOut, useThink, useFrames, useVideoUri, cx); };
      last = await call();
      if (last.cancelled) return last;
      // Qidiruv vositasi qo'llab-quvvatlanmasa, usiz qayta urinamiz
      if (!last.text && useSearch && !last.busy && !last.timeout && !last.quota && /search|ground|tool/i.test(last.error || "")) {
        useSearch = false;
        last = await call();
        if (last.cancelled) return last;
      }
      // "O'ylash darajasi" qo'llab-quvvatlanmasa, usiz qayta urinamiz (useSearch o'chgan bo'lsa qayta yoqilmaydi)
      if (!last.text && useThink !== null && !last.busy && !last.timeout && !last.quota && /think/i.test(last.error || "")) {
        useThink = null;
        last = await call();
        if (last.cancelled) return last;
      }
      // To'g'ridan-to'g'ri YouTube video URI qo'llab-quvvatlanmasa (yoki xususiy video bo'lsa)
      if (!last.text && useVideoUri && !last.busy && !last.timeout && !last.quota && /file_?data|file_?uri|video|youtube|private|unsupported|invalid argument|not found|access/i.test(last.error || "")) {
        if (requireVideoUri) {
          last.error = "VIDEO_URI_UNSUPPORTED";
          break;
        }
        useVideoUri = "";
        last = await call();
        if (last.cancelled) return last;
      }
      // Rasm (kadr) qo'llab-quvvatlanmasa, faqat matn bilan qayta urinamiz
      if (!last.text && useFrames && !last.busy && !last.timeout && !last.quota && /image|inline|multimodal|media|mime/i.test(last.error || "")) {
        useFrames = null;
        last = await call();
        if (last.cancelled) return last;
      }
      last.model = m;
      if (last.text) {
        if (useVideoUri) last.nativeVideo = true;
        if (block[m]) { delete block[m]; await chrome.storage.local.set({ blocked: block }); }
        const rec = await recordUsage(last.usage, last.text, messages, system);
        last.usage = rec.usage; last.usageStats = rec.usageStats;
        return last;
      }
      if (!last.busy) break;
      await sleep(2500);
    }
    if (last.quota) {
      const ms =
        last.quotaKind === "day" ? 3 * 3600e3
        : last.quotaKind === "zero" ? 12 * 3600e3
        : ((last.retryAfter || 60) + 1) * 1000;
      block[m] = Date.now() + ms;
      await chrome.storage.local.set({ blocked: block });
    }
    const next = last.busy || last.timeout || last.quota || /not found|no longer available|not supported|VIDEO_URI_UNSUPPORTED/i.test(last.error || "");
    if (!next) { reset(); return last; }
  }

  // Gemini zanjiri tugadi (yoki faqat zaxira provayder sozlangan): zaxira provayderga o'tamiz
  if (alt && !preferAlt && !requireVideoUri) {
    reset();
    let a = await callAlt(alt, system, messages, maxOut, imgInput, cx);
    if (!a.text && !a.cancelled && imgInput && /image|vision|multimodal|content/i.test(a.error || "")) {
      reset();
      a = await callAlt(alt, system, messages, maxOut, null, cx);
    }
    if (a.text) {
      const rec = await recordUsage(a.usage, a.text, messages, system);
      a.usage = rec.usage; a.usageStats = rec.usageStats;
      return a;
    }
    if (a.cancelled) return a;
    if (!models.length) return a;
  }
  return last;
}

async function askGemini(msg, tabId, ctx = {}) {
  keepAlive(true);
  try { return await askGeminiInner(msg, tabId, ctx); } finally { keepAlive(false); }
}
async function askGeminiInner(msg, tabId, ctx = {}) {
  let r = await askOnce(msg, ctx);
  // Daqiqalik limit bo'lsa, foydalanuvchini qo'ldan-qo'lga o'tkazmay, o'zimiz kutib qayta urinamiz
  if (!r.text && !r.cancelled && r.quota && r.quotaKind === "minute" && (r.retryAfter || 60) <= MAX_AUTO_WAIT) {
    const wait = (r.retryAfter || 60) + 1;
    notify(tabId, wait);
    await sleep(wait * 1000);
    if (ctx.signal && ctx.signal.aborted) return { error: "Bekor qilindi", cancelled: true };
    r = await askOnce(msg, ctx);
  }
  return r;
}

// Hisobda mavjud modellar ro'yxati (chat uchun mos modellar birinchi chiqadi)
async function listModels() {
  const { conn } = await getConnState();
  if (!conn) return { error: "NO_KEY" };
  const res = await fetch(`${GOOGLE}/v1beta/models?pageSize=200`, {
    headers: { "x-goog-api-key": conn.apiKey },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data?.error?.message || `API xatosi (${res.status})` };
  const models = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((n) => !/(embedding|imagen|veo|aqa|tts|audio|robotics)/i.test(n))
    .sort((a, b) => {
      const rank = (x) => (/^gemini-4/.test(x) ? 0 : /^gemini-3/.test(x) ? 1 : /^gemini-2/.test(x) ? 2 : 3);
      return rank(a) - rank(b) || b.localeCompare(a);
    });
  chrome.storage.local.set({ cachedModels: models.slice(0, 12) }).catch(() => {});
  return { models };
}

// Panel ichida tezkor model almashtirish va kunlik kvota statistikasi
async function getQuickModelInfo() {
  const s = await chrome.storage.local.get([
    "apiKey", "model", "fallbacks", "altBase", "altModel", "quickModel", "cachedModels", "usageStats", "blocked",
  ]);
  const main = s.model && !s.model.startsWith("claude") ? s.model : DEFAULT_MODEL;
  const fbs = (s.fallbacks == null ? DEFAULT_FALLBACKS : s.fallbacks).split(",").map((x) => x.trim()).filter(Boolean);
  const discovered = Array.isArray(s.cachedModels) ? s.cachedModels : [];
  const options = [];
  const seen = new Set();
  const pushOpt = (value, label) => { if (!seen.has(value)) { seen.add(value); options.push({ value, label }); } };
  if (String(s.apiKey || "").trim()) {
    pushOpt("", `Avto (${main})`);
    [main, ...fbs, ...discovered.slice(0, 8)].forEach((m) => pushOpt(m, m));
  }
  if (String(s.altBase || "").trim() && String(s.altModel || "").trim()) {
    let host = "Alt";
    try { host = new URL(s.altBase).hostname.replace(/^www\./, "").split(".")[0]; } catch (_) {}
    pushOpt("alt", `${host}: ${s.altModel}`);
  }
  const day = todayKey();
  const st = s.usageStats && s.usageStats.day === day ? s.usageStats : { day, reqs: 0, inTok: 0, outTok: 0 };
  const now = Date.now();
  const blockedModels = Object.keys(s.blocked || {}).filter((k) => s.blocked[k] > now);
  return { quickModel: s.quickModel || "", mainModel: main, options, usageStats: st, blockedModels };
}

// SponsorBlock (ochiq API): reklama / kirish / xayrlashuv qismlarini olish
const sbCache = new Map();
async function fetchSponsorBlock(vid, categories) {
  if (!vid || !/^[A-Za-z0-9_-]{11}$/.test(vid)) return { segments: [] };
  const cats = Array.isArray(categories) && categories.length
    ? categories
    : ["sponsor", "selfpromo", "intro", "outro", "interaction"];
  const key = vid + ":" + cats.slice().sort().join(",");
  if (sbCache.has(key)) return { segments: sbCache.get(key) };
  try {
    const u = `https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(vid)}&categories=${encodeURIComponent(JSON.stringify(cats))}`;
    const r = await fetch(u, { cache: "no-store" });
    if (!r.ok) {
      if (r.status === 404) sbCache.set(key, []);
      return { segments: [] };
    }
    const raw = await r.json();
    const segs = (Array.isArray(raw) ? raw : [])
      .filter((x) => Array.isArray(x.segment) && x.segment.length === 2 && x.segment[1] > x.segment[0])
      .map((x) => ({
        uuid: String(x.UUID || `${x.category}-${x.segment[0]}`),
        category: String(x.category || "sponsor"),
        start: Number(x.segment[0]),
        end: Number(x.segment[1]),
      }))
      .sort((a, b) => a.start - b.start);
    if (sbCache.size > 100) sbCache.delete(sbCache.keys().next().value);
    sbCache.set(key, segs);
    return { segments: segs };
  } catch (_) {
    return { segments: [] };
  }
}

// LRCLIB (ochiq, bepul, kalitsiz): qo'shiqlar uchun millisekundlik sinxron LRC matn qidirish
const lrcCache = new Map();
function parseLrcLines(lrcText) {
  const out = [];
  String(lrcText || "").split(/\r?\n/).forEach((line) => {
    const tags = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    if (!tags.length) return;
    const text = line.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g, "").trim();
    if (!text) return;
    tags.forEach((m) => {
      const mins = parseInt(m[1], 10) || 0;
      const secs = parseInt(m[2], 10) || 0;
      const frac = m[3] ? parseInt(m[3].padEnd(3, "0").slice(0, 3), 10) / 1000 : 0;
      out.push({ t: Math.round((mins * 60 + secs + frac) * 10) / 10, text });
    });
  });
  return out.sort((a, b) => a.t - b.t);
}
async function fetchLrclibLyrics({ track, artist, query, duration }) {
  const tr = String(track || "").trim();
  const ar = String(artist || "").trim();
  const q = String(query || `${ar} ${tr}`).trim();
  if (!q) return { ok: false, error: "empty" };
  const dur = Number(duration) || 0;
  const ck = `${ar.toLowerCase()}|${tr.toLowerCase()}|${q.toLowerCase()}|${Math.round(dur)}`;
  if (lrcCache.has(ck)) return lrcCache.get(ck);

  const pickBest = (list) => {
    if (!Array.isArray(list) || !list.length) return null;
    const scored = list.map((it) => {
      let score = 0;
      if (it.syncedLyrics) score += 100;
      else if (it.plainLyrics) score += 20;
      if (dur && it.duration) {
        const diff = Math.abs(Number(it.duration) - dur);
        if (diff <= 5) score += 40;
        else if (diff <= 14) score += 20;
        else if (diff > 45) score -= 35;
      }
      if (ar && String(it.artistName || "").toLowerCase().includes(ar.toLowerCase())) score += 15;
      if (tr && String(it.trackName || "").toLowerCase().includes(tr.toLowerCase())) score += 15;
      return { it, score };
    }).sort((a, b) => b.score - a.score);
    return scored[0] && scored[0].score > 0 ? scored[0].it : null;
  };

  let hit = null;
  try {
    if (ar && tr) {
      const p = new URLSearchParams({ artist_name: ar, track_name: tr });
      if (dur > 10) p.set("duration", String(Math.round(dur)));
      const r = await fetch(`https://lrclib.net/api/get?${p.toString()}`, { headers: { Accept: "application/json" } });
      if (r.ok) {
        const d = await r.json().catch(() => null);
        if (d && (d.syncedLyrics || d.plainLyrics)) hit = d;
      }
    }
    if (!hit) {
      const p = new URLSearchParams({ q });
      const r = await fetch(`https://lrclib.net/api/search?${p.toString()}`, { headers: { Accept: "application/json" } });
      if (r.ok) {
        const list = await r.json().catch(() => []);
        hit = pickBest(list);
      }
    }
    if (!hit && tr && tr !== q) {
      const p = new URLSearchParams({ q: tr });
      const r = await fetch(`https://lrclib.net/api/search?${p.toString()}`, { headers: { Accept: "application/json" } });
      if (r.ok) {
        const list = await r.json().catch(() => []);
        hit = pickBest(list);
      }
    }
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }

  let res = { ok: false, error: "not_found" };
  if (hit) {
    const synced = hit.syncedLyrics ? parseLrcLines(hit.syncedLyrics) : [];
    res = {
      ok: true,
      synced: synced.length > 0,
      lines: synced,
      plainLyrics: String(hit.plainLyrics || "").trim(),
      trackName: String(hit.trackName || tr),
      artistName: String(hit.artistName || ar),
      duration: Number(hit.duration) || dur,
    };
  }
  if (lrcCache.size > 100) lrcCache.delete(lrcCache.keys().next().value);
  lrcCache.set(ck, res);
  return res;
}

// Foydalanuvchi qo'ygan kalitni tekshiradi (modellar ro'yxatini so'rab) va to'g'ri bo'lsa saqlaydi.
async function validateKey(raw) {
  const key = String(raw || "").trim().replace(/^["']+|["']+$/g, "");
  if (key.length < 20 || /\s/.test(key)) return { ok: false, kind: "invalid" };
  try {
    const res = await fetch(`${GOOGLE}/v1beta/models?pageSize=5`, {
      headers: { "x-goog-api-key": key },
      ...(typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(15000) } : {}),
    });
    const data = await res.json().catch(() => ({}));
    const msg = String(data?.error?.message || "");
    if (res.ok || res.status === 429) { // 429: kalit to'g'ri, faqat vaqtincha limit
      await chrome.storage.local.set({ apiKey: key });
      return { ok: true, quota: res.status === 429 };
    }
    if (res.status === 400 || /api key not valid|API_KEY_INVALID/i.test(msg + JSON.stringify(data?.error?.details || ""))) return { ok: false, kind: "invalid" };
    if (res.status === 403 && /location|region|not supported|unavailable/i.test(msg)) return { ok: false, kind: "region" };
    if (res.status === 401 || res.status === 403) return { ok: false, kind: "invalid", error: msg };
    return { ok: false, kind: "other", error: msg || `API xatosi (${res.status})` };
  } catch (_) {
    return { ok: false, kind: "network" };
  }
}

// ---------- Versiyani tekshirish (GitHub'dan) ----------
function getCurVersion() {
  try { return (chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "2.2.0"; } catch (_) { return "2.2.0"; }
}
function compareVersions(a, b) {
  const pa = String(a || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0, db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}
async function checkUpdate(force = false) {
  const current = getCurVersion();
  const cached = await chrome.storage.local.get(["updateInfo", "updateCheckedAt"]);
  if (
    !force &&
    cached.updateInfo &&
    cached.updateInfo.ok &&
    cached.updateInfo.current === current &&
    Date.now() - (cached.updateCheckedAt || 0) < UPDATE_CHECK_TTL
  ) {
    return cached.updateInfo;
  }
  let saw404 = false;
  let remote = null;
  const bust = `?_t=${Date.now()}`;
  const reqInit = { cache: "no-store" };
  try {
    const r = await fetch(UPDATE_RAW + "version.json" + bust, reqInit);
    if (r.ok) {
      const d = await r.json();
      if (d && d.version) {
        remote = {
          version: String(d.version).replace(/^v/i, ""),
          notes: String(d.notes || "").trim(),
          userscriptUrl: String(d.userscriptUrl || UPDATE_USERSCRIPT_URL),
          zipUrl: String(d.zipUrl || UPDATE_ZIP_URL),
          pageUrl: String(d.releaseUrl || UPDATE_PAGE_URL),
        };
      }
    } else if (r.status === 404) {
      saw404 = true;
    }
  } catch (_) { /* fallback sinab ko'ramiz */ }

  if (!remote) {
    try {
      const r = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, {
        cache: "no-store",
        headers: { Accept: "application/vnd.github+json" },
      });
      if (r.ok) {
        const d = await r.json();
        if (d && d.tag_name) {
          const assets = Array.isArray(d.assets) ? d.assets : [];
          const usAsset = assets.find((a) => /\.user\.js$/i.test(a.name || ""));
          const zipAsset = assets.find((a) => /\.zip$/i.test(a.name || ""));
          remote = {
            version: String(d.tag_name).replace(/^v/i, ""),
            notes: String(d.body || "").trim(),
            userscriptUrl: (usAsset && usAsset.browser_download_url) || UPDATE_USERSCRIPT_URL,
            zipUrl: (zipAsset && zipAsset.browser_download_url) || UPDATE_ZIP_URL,
            pageUrl: String(d.html_url || UPDATE_PAGE_URL),
          };
        }
      } else if (r.status === 404) {
        saw404 = true;
      }
    } catch (_) { /* pastda xato qaytaramiz */ }
  }

  if (!remote) {
    return { ok: false, current, error: saw404 ? "repo_private" : "network", pageUrl: UPDATE_PAGE_URL };
  }
  const info = {
    ok: true,
    current,
    latest: remote.version,
    hasUpdate: compareVersions(remote.version, current) > 0,
    notes: remote.notes,
    userscriptUrl: remote.userscriptUrl,
    zipUrl: remote.zipUrl,
    pageUrl: remote.pageUrl,
    checkedAt: Date.now(),
  };
  await chrome.storage.local.set({ updateInfo: info, updateCheckedAt: info.checkedAt });
  return info;
}
