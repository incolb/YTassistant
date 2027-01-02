// YT Assistant Backend Kernel — 00-kernel.js
// Core namespace, constants, error model, secret-scrubbing ring logger, EventBus, and service container.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const CONSTANTS = Object.freeze({
    KERNEL_VERSION: "2.3.0",
    SCHEMA_VERSION: 3,
    GOOGLE_API_BASE: "https://generativelanguage.googleapis.com",
    DEFAULT_MODEL: "gemini-4-hydrogen",
    DEFAULT_FALLBACKS: "gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash-lite",
    LEGACY_DEFAULT_MODEL: "gemini-3.8-flash",
    LEGACY_SINGLE_FALLBACK: "gemini-3.5-flash-lite",
    LEGACY_V2_FALLBACKS: "gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash, gemini-2.5-flash-lite",
    UPDATE_REPO: "incolb/YTassistant",
    UPDATE_RAW: "https://raw.githubusercontent.com/incolb/YTassistant/main/",
    UPDATE_USERSCRIPT_URL: "https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js",
    UPDATE_ZIP_URL: "https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip",
    UPDATE_PAGE_URL: "https://github.com/incolb/YTassistant",
    UPDATE_CHECK_TTL: 6 * 3600e3,
    TIMEOUT_MS: 65000,
    FIRST_BYTE_MS: 28000,
    IDLE_MS: 30000,
    MAX_AUTO_WAIT: 18,
    MAX_THINK_SILENCE_MS: 32000,
    TOTAL_ASK_DEADLINE_MS: 85000,
    KEEPALIVE_MS: 20000,
    HEARTBEAT_MS: 8000,
    MAX_LOG_ENTRIES: 200,
    MAX_CONCURRENT_AI: 4,
    MAX_PAYLOAD_BYTES: 12 * 1024 * 1024,
    MAX_TABS_TRACKED: 250,
    TAB_STALE_MS: 10 * 60 * 1000,
  });

  const ERR = Object.freeze({
    VALIDATION: "ERR_VALIDATION",
    UNAUTHORIZED: "ERR_UNAUTHORIZED",
    POLICY_DENIED: "ERR_POLICY_DENIED",
    PERMISSION_MISSING: "ERR_PERMISSION_MISSING",
    RATE_LIMITED: "ERR_RATE_LIMITED",
    NOT_FOUND: "ERR_NOT_FOUND",
    TIMEOUT: "ERR_TIMEOUT",
    CANCELLED: "ERR_CANCELLED",
    NETWORK: "ERR_NETWORK",
    PROVIDER_QUOTA: "ERR_PROVIDER_QUOTA",
    PROVIDER_BUSY: "ERR_PROVIDER_BUSY",
    PROVIDER_ERROR: "ERR_PROVIDER_ERROR",
    CIRCUIT_OPEN: "ERR_CIRCUIT_OPEN",
    INTERNAL: "ERR_INTERNAL",
  });

  class KernelError extends Error {
    constructor(code, message, opts = {}) {
      super(String(message || code || "Unknown error"));
      this.name = "KernelError";
      this.code = code || ERR.INTERNAL;
      this.retryable = !!opts.retryable;
      this.details = opts.details !== undefined ? opts.details : null;
    }
    toJSON() {
      return {
        code: this.code,
        message: this.message,
        retryable: this.retryable,
        ...(this.details != null ? { details: scrubSecrets(this.details) } : {}),
      };
    }
  }

  function ok(data, meta) {
    return meta ? { ok: true, data, meta } : { ok: true, data };
  }

  function fail(code, message, details = null, retryable = false) {
    const err =
      code instanceof KernelError
        ? code
        : new KernelError(code || ERR.INTERNAL, message || "Internal error", { details, retryable });
    return { ok: false, error: err.toJSON() };
  }

  // Preserves exact user-facing Uzbek error wording for v1 compatibility
  function friendlyError(e) {
    if (!e) return "Noma'lum xato";
    if (e instanceof KernelError) return e.message;
    if (e.name === "AbortError") return "Server javob bermadi (vaqt tugadi).";
    if (/Failed to fetch/i.test(String(e.message || e))) {
      return "Serverga ulanib bo'lmadi (internet yoki hudud bloki).";
    }
    return String(e.message || e);
  }

  const isLocalUrl = (u) =>
    /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i.test(String(u || "").trim());

  const isValidYtUrl = (u) =>
    /^https:\/\/(?:www\.)?youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(String(u || "").trim());

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  let uidSeq = 0;
  function uid(prefix = "id") {
    uidSeq = (uidSeq + 1) % 1e9;
    return `${prefix}_${Date.now().toString(36)}_${uidSeq.toString(36)}`;
  }

  function getCurVersion() {
    try {
      return (chrome && chrome.runtime && chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "10.2.0";
    } catch (_) {
      return "10.2.0";
    }
  }

  function detectRuntime() {
    if (typeof __YTA_BG_BUNDLED !== "undefined" && __YTA_BG_BUNDLED) return "userscript";
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.id === "string" && chrome.runtime.id) {
        return "extension";
      }
    } catch (_) {}
    return "userscript";
  }

  // Abortable sleep: immediately rejects or resolves cleanly when caller cancels or tab closes
  function abortableSleep(ms, signal) {
    const delay = Math.max(0, Number(ms) || 0);
    if (signal && signal.aborted) {
      const e = new Error("Aborted");
      e.name = "AbortError";
      return Promise.reject(e);
    }
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(t);
        const e = new Error("Aborted");
        e.name = "AbortError";
        reject(e);
      };
      const t = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve();
      }, delay);
      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  // ---- Secret Scrubber (keeps API keys, tokens, cookies out of logs & diagnostics) ----
  const SECRET_KEY_RE = /^(api[_-]?key|alt[_-]?key|provider[_-]?key|cloud[_-]?sync[_-]?token|x-goog-api-key|authorization|auth|token|access[_-]?token|refresh[_-]?token|secret|password|passwd|cookie|set-cookie|private[_-]?key)$/i;
  const SECRET_VALUE_PATTERNS = [
    /\bAIza[0-9A-Za-z_-]{20,}\b/g,
    /\bsk-(?:proj-|ant-|or-v1-)?[0-9A-Za-z_-]{16,}\b/g,
    /\bgsk_[0-9A-Za-z_-]{16,}\b/g,
    /\bnvapi-[0-9A-Za-z_-]{16,}\b/g,
    /\b(?:gh[pousr]_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,})\b/g,
    /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
    /([?&](?:key|api_key|token|auth)=)[^&\s]+/gi,
  ];

  function scrubString(str) {
    let out = String(str);
    out = out.replace(SECRET_VALUE_PATTERNS[0], "[REDACTED_GOOGLE_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[1], "[REDACTED_API_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[2], "[REDACTED_API_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[3], "[REDACTED_NVIDIA_KEY]");
    out = out.replace(SECRET_VALUE_PATTERNS[4], "[REDACTED_GH_TOKEN]");
    out = out.replace(SECRET_VALUE_PATTERNS[5], "Bearer [REDACTED]");
    out = out.replace(SECRET_VALUE_PATTERNS[6], "$1[REDACTED]");
    return out;
  }

  function scrubSecrets(val, depth = 0, seen = null) {
    if (val == null) return val;
    if (typeof val === "string") return scrubString(val);
    if (typeof val === "number" || typeof val === "boolean") return val;
    if (val instanceof Error) {
      return { name: val.name, message: scrubString(val.message || ""), code: val.code || undefined };
    }
    if (depth > 5) return "[TRUNCATED]";
    if (typeof val !== "object") return String(val);
    const s = seen || new WeakSet();
    if (s.has(val)) return "[CIRCULAR]";
    s.add(val);
    if (Array.isArray(val)) {
      return val.slice(0, 50).map((item) => scrubSecrets(item, depth + 1, s));
    }
    const out = {};
    const keys = Object.keys(val).slice(0, 60);
    for (const k of keys) {
      if (SECRET_KEY_RE.test(k)) {
        out[k] = val[k] ? "[REDACTED]" : "";
      } else {
        out[k] = scrubSecrets(val[k], depth + 1, s);
      }
    }
    return out;
  }

  // ---- Structured Bounded Ring-Buffer Logger ----
  const LOG_LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
  function createLogger(maxEntries = CONSTANTS.MAX_LOG_ENTRIES) {
    const entries = [];
    let minLevel = LOG_LEVELS.info;
    const record = (level, mod, msg, meta) => {
      const lvlNum = LOG_LEVELS[level] || LOG_LEVELS.info;
      if (lvlNum < minLevel) return;
      const entry = {
        ts: Date.now(),
        level,
        mod: String(mod || "kernel"),
        msg: scrubString(String(msg || "")).slice(0, 400),
      };
      if (meta !== undefined) entry.meta = scrubSecrets(meta);
      entries.push(entry);
      if (entries.length > maxEntries) entries.splice(0, entries.length - maxEntries);
    };
    return {
      setLevel(lvl) {
        if (LOG_LEVELS[lvl]) minLevel = LOG_LEVELS[lvl];
      },
      debug: (mod, msg, meta) => record("debug", mod, msg, meta),
      info: (mod, msg, meta) => record("info", mod, msg, meta),
      warn: (mod, msg, meta) => record("warn", mod, msg, meta),
      error: (mod, msg, meta) => record("error", mod, msg, meta),
      getEntries({ level, mod, limit = 60 } = {}) {
        const minN = level && LOG_LEVELS[level] ? LOG_LEVELS[level] : 0;
        const filtered = entries.filter(
          (e) => (!minN || (LOG_LEVELS[e.level] || 0) >= minN) && (!mod || e.mod === mod)
        );
        const cap = Math.max(1, Math.min(maxEntries, Number(limit) || 60));
        return filtered.slice(-cap);
      },
      stats() {
        let warns = 0, errors = 0;
        for (const e of entries) {
          if (e.level === "warn") warns++;
          else if (e.level === "error") errors++;
        }
        return { total: entries.length, warns, errors };
      },
      clear() {
        entries.length = 0;
      },
    };
  }

  // ---- Isolated Typed EventBus ----
  function createEventBus(logger) {
    const map = new Map();
    const on = (evt, fn) => {
      if (typeof fn !== "function") return () => {};
      let set = map.get(evt);
      if (!set) {
        set = new Set();
        map.set(evt, set);
      }
      set.add(fn);
      return () => off(evt, fn);
    };
    const off = (evt, fn) => {
      const set = map.get(evt);
      if (set) {
        set.delete(fn);
        if (!set.size) map.delete(evt);
      }
    };
    const once = (evt, fn) => {
      const wrap = (payload) => {
        off(evt, wrap);
        fn(payload);
      };
      return on(evt, wrap);
    };
    const emit = (evt, payload) => {
      const listeners = [
        ...(map.get(evt) || []),
        ...(evt !== "*" ? map.get("*") || [] : []),
      ];
      for (const fn of listeners) {
        try {
          fn(payload, evt);
        } catch (e) {
          logger && logger.error("bus", `Listener error on ${evt}`, e);
        }
      }
    };
    return { on, off, once, emit, listenerCount: (evt) => (map.get(evt) ? map.get(evt).size : 0) };
  }

  // ---- Service Container & Boot Lifecycle ----
  const logger = createLogger();
  const bus = createEventBus(logger);
  const services = new Map();
  const bootOrder = [];
  let bootPromise = null;
  let bootedAt = 0;
  const startedAt = Date.now();

  const kernel = {
    version: CONSTANTS.KERNEL_VERSION,
    startedAt,
    logger,
    bus,
    registerService(name, svc) {
      if (!name || !svc) throw new KernelError(ERR.VALIDATION, "Invalid service registration");
      if (!services.has(name)) bootOrder.push(name);
      services.set(name, svc);
      return svc;
    },
    getService(name) {
      return services.get(name) || null;
    },
    listServices() {
      return [...bootOrder];
    },
    async boot() {
      if (bootPromise) return bootPromise;
      bootPromise = (async () => {
        const results = {};
        for (const name of bootOrder) {
          const svc = services.get(name);
          if (svc && typeof svc.init === "function") {
            const t0 = Date.now();
            try {
              await svc.init(kernel);
              results[name] = { ok: true, ms: Date.now() - t0 };
            } catch (e) {
              logger.error("kernel", `Service init failed: ${name}`, e);
              results[name] = { ok: false, error: scrubString(e && e.message ? e.message : String(e)) };
            }
          } else {
            results[name] = { ok: true, ms: 0 };
          }
        }
        bootedAt = Date.now();
        logger.info("kernel", "Backend kernel booted", {
          runtime: detectRuntime(),
          version: getCurVersion(),
          services: Object.keys(results).length,
        });
        bus.emit("kernel.booted", { bootedAt, results });
        return results;
      })();
      return bootPromise;
    },
    resetBootForTest() {
      bootPromise = null;
      bootedAt = 0;
    },
    async getHealth() {
      const svcHealth = {};
      for (const name of bootOrder) {
        const svc = services.get(name);
        if (svc && typeof svc.health === "function") {
          try {
            svcHealth[name] = await svc.health();
          } catch (e) {
            svcHealth[name] = { ok: false, error: scrubString(e && e.message ? e.message : String(e)) };
          }
        } else {
          svcHealth[name] = { ok: true };
        }
      }
      return {
        ok: Object.values(svcHealth).every((s) => s && s.ok !== false),
        kernelVersion: CONSTANTS.KERNEL_VERSION,
        extensionVersion: getCurVersion(),
        runtime: detectRuntime(),
        startedAt,
        bootedAt,
        uptimeMs: Date.now() - startedAt,
        logs: logger.stats(),
        services: svcHealth,
      };
    },
  };

  BG.CONSTANTS = CONSTANTS;
  BG.ERR = ERR;
  BG.KernelError = KernelError;
  BG.ok = ok;
  BG.fail = fail;
  BG.friendlyError = friendlyError;
  BG.isLocalUrl = isLocalUrl;
  BG.isValidYtUrl = isValidYtUrl;
  BG.todayKey = todayKey;
  BG.uid = uid;
  BG.getCurVersion = getCurVersion;
  BG.detectRuntime = detectRuntime;
  BG.abortableSleep = abortableSleep;
  BG.scrubString = scrubString;
  BG.scrubSecrets = scrubSecrets;
  BG.createLogger = createLogger;
  BG.createEventBus = createEventBus;
  BG.kernel = kernel;
})();
