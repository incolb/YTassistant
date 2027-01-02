// YT Assistant Backend Kernel — 07-router.js
// Versioned v2 RPC Router + Legacy v1 Compatibility Bridge + Streaming Port Multiplexer (`ask-stream` & `supervisor-stream`).
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { CONSTANTS, ERR, KernelError, ok, fail, friendlyError, kernel, policy, ai } = BG;

  function createRouter() {
    const v2Routes = new Map(); // op -> { handler, capability, rateLimit, description }
    const v1Routes = new Map(); // legacy type -> { handler, capability, rateLimit }
    const supervisorPorts = new Set();
    let totalRequests = 0;
    let totalErrors = 0;

    function registerOp(op, spec) {
      if (!op || !spec || typeof spec.handler !== "function") {
        throw new KernelError(ERR.VALIDATION, `Invalid v2 route registration: ${op}`);
      }
      v2Routes.set(op, {
        op,
        handler: spec.handler,
        capability: spec.capability || "core:read",
        rateLimit: spec.rateLimit || null,
        description: spec.description || "",
      });
    }

    function registerLegacy(type, spec) {
      if (!type || !spec || typeof spec.handler !== "function") {
        throw new KernelError(ERR.VALIDATION, `Invalid legacy route registration: ${type}`);
      }
      v1Routes.set(type, {
        type,
        handler: spec.handler,
        capability: spec.capability || "core:read",
        rateLimit: spec.rateLimit || null,
      });
    }

    function listRoutes() {
      return {
        v2: [...v2Routes.values()].map((r) => ({
          op: r.op,
          capability: r.capability,
          description: r.description,
        })),
        v1: [...v1Routes.keys()],
      };
    }

    function checkPayloadBudget(msg) {
      try {
        const size = JSON.stringify(msg).length;
        if (size > CONSTANTS.MAX_PAYLOAD_BYTES) {
          throw new KernelError(ERR.VALIDATION, "So'rov hajmi ruxsat etilgan chegaradan katta.", {
            bytes: size,
            maxBytes: CONSTANTS.MAX_PAYLOAD_BYTES,
          });
        }
      } catch (e) {
        if (e instanceof KernelError) throw e;
      }
    }

    // ---- Dispatch v2 Structured RPC ----
    async function dispatchV2(msg, sender) {
      const t0 = Date.now();
      const reqId = msg.id || null;
      const op = String(msg.op || "").trim();
      totalRequests++;
      try {
        await kernel.boot();
        checkPayloadBudget(msg);
        const route = v2Routes.get(op);
        if (!route) {
          return { v: 2, id: reqId, ...fail(ERR.NOT_FOUND, `Noma'lum operatsiya: ${op}`), meta: { ms: Date.now() - t0 } };
        }
        const payload = msg.payload && typeof msg.payload === "object" ? msg.payload : {};
        const targetUrl = typeof payload.url === "string" ? payload.url : "";
        const senderInfo = await policy.assertAuthorized({
          sender,
          capability: route.capability,
          targetUrl,
        });
        if (route.rateLimit) {
          const bKey = `v2:${op}:${senderInfo.tabId != null ? senderInfo.tabId : senderInfo.trust}`;
          const rl = policy.checkRateLimit(bKey, route.rateLimit);
          if (!rl.allowed) {
            throw new KernelError(ERR.RATE_LIMITED, "So'rovlar juda tez yuborilmoqda. Biroz kuting.", {
              retryAfterMs: rl.retryAfterMs,
            }, true);
          }
        }
        const data = await route.handler(payload, { sender, senderInfo, op, reqId });
        return { v: 2, id: reqId, ...ok(data, { ms: Date.now() - t0 }) };
      } catch (e) {
        totalErrors++;
        const ke =
          e instanceof KernelError
            ? e
            : new KernelError(ERR.INTERNAL, friendlyError(e), { rawName: e && e.name });
        if (ke.code === ERR.INTERNAL) kernel.logger.error("router", `v2 op failed: ${op}`, e);
        else kernel.logger.warn("router", `v2 op rejected: ${op} (${ke.code})`, ke.details || ke.message);
        return { v: 2, id: reqId, ...fail(ke), meta: { ms: Date.now() - t0 } };
      }
    }

    // ---- Dispatch Legacy v1 Messages (100% backward-compatible with content.js & options.js) ----
    async function dispatchLegacy(msg, sender) {
      const type = String(msg && msg.type || "");
      totalRequests++;
      try {
        await kernel.boot();
        checkPayloadBudget(msg);
        const route = v1Routes.get(type);
        if (!route) return undefined;
        const senderInfo = await policy.assertAuthorized({
          sender,
          capability: route.capability,
        });
        if (route.rateLimit) {
          const bKey = `v1:${type}:${senderInfo.tabId != null ? senderInfo.tabId : senderInfo.trust}`;
          const rl = policy.checkRateLimit(bKey, route.rateLimit);
          if (!rl.allowed) {
            return { error: "Juda ko'p so'rov yuborildi. Biroz kuting." };
          }
        }
        return await route.handler(msg, { sender, senderInfo, type });
      } catch (e) {
        totalErrors++;
        kernel.logger.warn("router", `v1 msg failed: ${type}`, e);
        return { error: friendlyError(e) };
      }
    }

    // Unified entry point for chrome.runtime.onMessage
    function handleRuntimeMessage(msg, sender, sendResponse) {
      if (!msg || typeof msg !== "object") return false;
      if (msg.v === 2 && typeof msg.op === "string") {
        dispatchV2(msg, sender)
          .then(sendResponse)
          .catch((e) => sendResponse({ v: 2, id: msg.id || null, ...fail(ERR.INTERNAL, friendlyError(e)) }));
        return true;
      }
      if (typeof msg.type === "string" && v1Routes.has(msg.type)) {
        // Fire-and-forget synchronous open-options preserves browser user-gesture context
        if (msg.type === "open-options") {
          const s = policy.classifySender(sender);
          if (s.trust !== "external") {
            try {
              const r = v1Routes.get("open-options");
              r && r.handler(msg, { sender, senderInfo: s, type: "open-options" });
            } catch (_) {}
          }
          return false;
        }
        dispatchLegacy(msg, sender)
          .then(sendResponse)
          .catch((e) => sendResponse({ error: friendlyError(e) }));
        return true;
      }
      return false;
    }

    // ---- Port Multiplexer: legacy `ask-stream` + browser-wide `supervisor-stream` ----
    function handleAskStreamPort(port) {
      const ac = new AbortController();
      let closed = false;
      const post = (m) => {
        if (!closed) {
          try {
            port.postMessage(m);
          } catch (_) {}
        }
      };
      const hb = setInterval(() => post({ type: "ping" }), CONSTANTS.HEARTBEAT_MS);
      port.onDisconnect.addListener(() => {
        closed = true;
        clearInterval(hb);
        ac.abort();
      });
      port.onMessage.addListener(async (msg) => {
        if (!msg || msg.type !== "ask") return;
        try {
          await kernel.boot();
          checkPayloadBudget(msg);
          const senderInfo = await policy.assertAuthorized({ sender: port.sender, capability: "ai:invoke" });
          const rl = policy.checkRateLimit(`stream:ask:${senderInfo.tabId != null ? senderInfo.tabId : senderInfo.trust}`, {
            capacity: 20,
            refillPerSec: 0.5,
          });
          if (!rl.allowed) {
            clearInterval(hb);
            post({ type: "done", result: { error: "Juda ko'p so'rov yuborildi. Biroz kuting." } });
            return;
          }
          const r = await ai.ask(msg, senderInfo.tabId, {
            signal: ac.signal,
            onDelta: (text) => post({ type: "delta", text }),
            onReset: () => post({ type: "reset" }),
            onStatus: (st) => post({ type: "status", ...(st || {}) }),
          });
          clearInterval(hb);
          post({ type: "done", result: r });
        } catch (e) {
          clearInterval(hb);
          post({ type: "done", result: { error: friendlyError(e) } });
        }
      });
    }

    function handleSupervisorPort(port) {
      const senderInfo = policy.classifySender(port.sender);
      // Supervisor port carries cross-tab URLs, titles, and user selections — restrict strictly to trusted extension pages
      if (senderInfo.trust !== "extension" && senderInfo.trust !== "internal") {
        try {
          port.disconnect();
        } catch (_) {}
        return;
      }
      let closed = false;
      const subscriptions = new Set(); // event prefixes or exact names
      const activeTasks = new Map(); // id -> AbortController

      const post = (m) => {
        if (!closed) {
          try {
            port.postMessage(m);
          } catch (_) {}
        }
      };

      const onBusEvent = (payload, evtName) => {
        if (!subscriptions.size) return;
        for (const sub of subscriptions) {
          if (sub === "*" || sub === evtName || (sub.endsWith(".*") && evtName.startsWith(sub.slice(0, -1)))) {
            post({ v: 2, kind: "event", event: evtName, payload });
            break;
          }
        }
      };
      const unsubBus = kernel.bus.on("*", onBusEvent);
      const hb = setInterval(() => post({ v: 2, kind: "ping", ts: Date.now() }), CONSTANTS.HEARTBEAT_MS);
      supervisorPorts.add(port);

      port.onDisconnect.addListener(() => {
        closed = true;
        clearInterval(hb);
        unsubBus();
        supervisorPorts.delete(port);
        for (const ac of activeTasks.values()) ac.abort();
        activeTasks.clear();
      });

      port.onMessage.addListener(async (msg) => {
        if (!msg || typeof msg !== "object") return;
        const id = msg.id || null;
        if (msg.kind === "subscribe" && Array.isArray(msg.events)) {
          msg.events.forEach((e) => {
            if (typeof e === "string" && e.length <= 64) subscriptions.add(e);
          });
          post({ v: 2, kind: "ack", id, subscribed: [...subscriptions] });
          return;
        }
        if (msg.kind === "unsubscribe" && Array.isArray(msg.events)) {
          msg.events.forEach((e) => subscriptions.delete(e));
          post({ v: 2, kind: "ack", id, subscribed: [...subscriptions] });
          return;
        }
        if (msg.kind === "cancel" && msg.targetId && activeTasks.has(msg.targetId)) {
          activeTasks.get(msg.targetId).abort();
          activeTasks.delete(msg.targetId);
          post({ v: 2, kind: "ack", id, cancelled: msg.targetId });
          return;
        }
        // Streaming AI over v2 supervisor port
        if (msg.op === "ai.askStream") {
          const taskId = id || BG.uid("task");
          const ac = new AbortController();
          activeTasks.set(taskId, ac);
          try {
            await kernel.boot();
            checkPayloadBudget(msg);
            const sInfo = await policy.assertAuthorized({ sender: port.sender, capability: "ai:invoke" });
            const rl = policy.checkRateLimit(`stream:supervisor:${sInfo.trust}`, {
              capacity: 20,
              refillPerSec: 0.5,
            });
            if (!rl.allowed) {
              throw new KernelError(ERR.RATE_LIMITED, "So'rovlar juda tez yuborilmoqda. Biroz kuting.", {
                retryAfterMs: rl.retryAfterMs,
              }, true);
            }
            const r = await ai.ask(msg.payload || {}, sInfo.tabId, {
              signal: ac.signal,
              onDelta: (text) => post({ v: 2, kind: "delta", id: taskId, text }),
              onReset: () => post({ v: 2, kind: "reset", id: taskId }),
              onStatus: (st) => post({ v: 2, kind: "status", id: taskId, ...(st || {}) }),
            });
            post({ v: 2, kind: "done", id: taskId, ...ok(r) });
          } catch (e) {
            post({ v: 2, kind: "done", id: taskId, ...fail(e instanceof KernelError ? e : ERR.INTERNAL, friendlyError(e)) });
          } finally {
            activeTasks.delete(taskId);
          }
          return;
        }
        // Standard v2 RPC over port
        if (typeof msg.op === "string") {
          const resp = await dispatchV2({ v: 2, id, op: msg.op, payload: msg.payload }, port.sender);
          post({ ...resp, kind: "response" });
        }
      });
    }

    function handleRuntimeConnect(port) {
      if (!port) return;
      if (port.name === "ask-stream") handleAskStreamPort(port);
      else if (port.name === "supervisor-stream") handleSupervisorPort(port);
    }

    return {
      registerOp,
      registerLegacy,
      listRoutes,
      dispatchV2,
      dispatchLegacy,
      handleRuntimeMessage,
      handleRuntimeConnect,
      hasSupervisorClients: () => supervisorPorts.size > 0,
      async health() {
        return {
          ok: true,
          v2Ops: v2Routes.size,
          v1LegacyRoutes: v1Routes.size,
          supervisorPorts: supervisorPorts.size,
          totalRequests,
          totalErrors,
        };
      },
    };
  }

  const router = createRouter();
  kernel.registerService("router", router);
  BG.router = router;
  BG.createRouter = createRouter;
})();
