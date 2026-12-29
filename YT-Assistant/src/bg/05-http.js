// YT Assistant Backend Kernel — 05-http.js
// Resilient HTTP Transport: Abort/Timeout/Idle Watchdog, Null-Body Safe SSE Parser, In-Flight Deduplication, Circuit Breaker.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, ERR, KernelError, kernel } = BG;

  function originKey(url) {
    try {
      return new URL(String(url)).origin;
    } catch (_) {
      return "unknown";
    }
  }

  function createHttpTransport() {
    const inflight = new Map(); // dedupeKey -> Promise
    const circuits = new Map(); // origin -> { failures, openUntil, halfOpenProbe }

    const CB_THRESHOLD = 5;
    const CB_OPEN_MS = 30000;

    function getCircuit(origin) {
      let c = circuits.get(origin);
      if (!c) {
        c = { failures: 0, openUntil: 0, halfOpenProbe: false };
        circuits.set(origin, c);
      }
      return c;
    }

    function checkCircuit(url, useCircuit = true) {
      if (!useCircuit) return null;
      const orig = originKey(url);
      const c = getCircuit(orig);
      const now = Date.now();
      if (c.openUntil > now) {
        throw new KernelError(ERR.CIRCUIT_OPEN, `Server vaqtincha bloklangan (${orig}), qayta urinish birozdan keyin.`, {
          origin: orig,
          retryAfterMs: c.openUntil - now,
        }, true);
      }
      if (c.openUntil > 0 && c.openUntil <= now) {
        c.halfOpenProbe = true;
      }
      return orig;
    }

    function recordSuccess(orig) {
      if (!orig) return;
      const c = getCircuit(orig);
      c.failures = 0;
      c.openUntil = 0;
      c.halfOpenProbe = false;
    }

    function recordInfraFailure(orig) {
      if (!orig) return;
      const c = getCircuit(orig);
      c.failures += 1;
      if (c.halfOpenProbe || c.failures >= CB_THRESHOLD) {
        c.openUntil = Date.now() + CB_OPEN_MS;
        c.halfOpenProbe = false;
        kernel.logger.warn("http", `Circuit breaker opened for ${orig}`, { failures: c.failures, openMs: CB_OPEN_MS });
      }
    }

    function resetCircuits() {
      circuits.clear();
    }

    // Deduplicates concurrent identical read-only network calls (SponsorBlock, LRCLIB, Updater)
    function dedupe(key, fn) {
      if (!key) return fn();
      if (inflight.has(key)) return inflight.get(key);
      const p = Promise.resolve()
        .then(fn)
        .finally(() => {
          if (inflight.get(key) === p) inflight.delete(key);
        });
      inflight.set(key, p);
      return p;
    }

    // Fetch with timeout, external AbortSignal chaining, and optional circuit breaker
    async function request(url, init = {}, opts = {}) {
      const timeoutMs = Number(opts.timeoutMs) || CONSTANTS.TIMEOUT_MS;
      const useCircuit = opts.circuitBreaker !== false;
      const orig = checkCircuit(url, useCircuit);

      const ctrl = new AbortController();
      let timedOut = false;
      let timer = setTimeout(() => {
        timedOut = true;
        ctrl.abort();
      }, timeoutMs);

      const onExtAbort = () => ctrl.abort();
      if (opts.signal) {
        if (opts.signal.aborted) {
          clearTimeout(timer);
          const e = new Error("Aborted");
          e.name = "AbortError";
          e.externalAbort = true;
          throw e;
        }
        opts.signal.addEventListener("abort", onExtAbort, { once: true });
      }

      const resetTimer = (ms) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timedOut = true;
          ctrl.abort();
        }, ms);
      };

      const cleanup = () => {
        clearTimeout(timer);
        if (opts.signal) opts.signal.removeEventListener("abort", onExtAbort);
      };

      try {
        const res = await fetch(url, { ...init, signal: ctrl.signal });
        if (res.status >= 500 && res.status !== 503) {
          recordInfraFailure(orig);
        } else {
          recordSuccess(orig);
        }
        return {
          res,
          resetTimer,
          cleanup,
          abort: () => ctrl.abort(),
          wasTimedOut: () => timedOut,
          isExtAborted: () => !!(opts.signal && opts.signal.aborted),
        };
      } catch (e) {
        cleanup();
        const extAborted = !!(opts.signal && opts.signal.aborted);
        if (!extAborted) recordInfraFailure(orig);
        if (e && typeof e === "object") {
          e.timedOut = timedOut;
          e.externalAbort = extAborted;
        }
        throw e;
      }
    }

    // Null-body safe SSE stream reader (fixes res.body.getReader() null crash in MV3 proxies & Userscript gmFetch!)
    // mode: "event" (double-newline event blocks, e.g. Gemini) | "line" (line-by-line data:, e.g. OpenAI)
    async function readSse(res, { mode = "event", idleMs = CONSTANTS.IDLE_MS, resetTimer, onEvent }) {
      const extractDataLines = (evt) =>
        evt
          .split(/\r?\n/)
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).replace(/^ /, ""));

      const feedTextBlock = (text) => {
        if (mode === "line") {
          for (const l of String(text || "").split(/\r?\n/)) {
            if (l.startsWith("data:")) onEvent([l.slice(5).replace(/^ /, "")]);
          }
          return;
        }
        let buf = String(text || "");
        let m;
        while ((m = /\r?\n\r?\n/.exec(buf))) {
          const evt = buf.slice(0, m.index);
          buf = buf.slice(m.index + m[0].length);
          const dl = extractDataLines(evt);
          if (dl.length) onEvent(dl);
        }
        if (buf.trim()) {
          const dl = extractDataLines(buf);
          if (dl.length) onEvent(dl);
        }
      };

      // Graceful fallback when body stream is null (proxy/gmFetch buffered response)
      if (!res.body || typeof res.body.getReader !== "function") {
        const raw = await res.text().catch(() => "");
        if (!raw) return { streamed: false, raw: "" };
        if (raw.includes("data:")) {
          feedTextBlock(raw);
          return { streamed: true, raw };
        }
        return { streamed: false, raw };
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (typeof resetTimer === "function") resetTimer(idleMs);
          buf += dec.decode(value, { stream: true });
          if (mode === "line") {
            const lines = buf.split(/\r?\n/);
            buf = lines.pop() || "";
            for (const l of lines) {
              if (l.startsWith("data:")) onEvent([l.slice(5).replace(/^ /, "")]);
            }
          } else {
            let m;
            while ((m = /\r?\n\r?\n/.exec(buf))) {
              const evt = buf.slice(0, m.index);
              buf = buf.slice(m.index + m[0].length);
              const dl = extractDataLines(evt);
              if (dl.length) onEvent(dl);
            }
          }
        }
        buf += dec.decode();
        if (buf.trim()) {
          if (mode === "line") {
            for (const l of buf.split(/\r?\n/)) {
              if (l.startsWith("data:")) onEvent([l.slice(5).replace(/^ /, "")]);
            }
          } else {
            const dl = extractDataLines(buf);
            if (dl.length) onEvent(dl);
          }
        }
        return { streamed: true, raw: "" };
      } finally {
        try {
          reader.releaseLock();
        } catch (_) {}
      }
    }

    return {
      request,
      readSse,
      dedupe,
      resetCircuits,
      getCircuitSnapshot() {
        const out = {};
        const now = Date.now();
        for (const [k, c] of circuits.entries()) {
          out[k] = {
            state: c.openUntil > now ? "open" : c.halfOpenProbe ? "half-open" : "closed",
            failures: c.failures,
            retryAfterMs: c.openUntil > now ? c.openUntil - now : 0,
          };
        }
        return out;
      },
      async health() {
        const snap = this.getCircuitSnapshot();
        const openCount = Object.values(snap).filter((x) => x.state === "open").length;
        return {
          ok: true,
          inflightDeduped: inflight.size,
          openCircuits: openCount,
          circuits: snap,
        };
      },
    };
  }

  const http = createHttpTransport();
  kernel.registerService("http", http);
  BG.http = http;
  BG.createHttpTransport = createHttpTransport;
})();
