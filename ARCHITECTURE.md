# YT Assistant — Backend Kernel v2 Architecture

This document describes the modular backend foundation (`YT-Assistant/src/bg/`) designed to support both the existing YouTube assistant and future browser-wide supervision, multi-tab orchestration, cross-site adapters, and multi-provider AI agents.

## 1. Execution Model (Zero-Bundler, Dual Runtime)

The backend runs from a single source of truth across two runtimes without requiring Node.js or external build tools:

1. **Chrome / Edge / Yandex / Brave MV3 Service Worker:** `YT-Assistant/background.js` loads `src/bg/00..10` synchronously via `importScripts(...)`, registers all Chrome event listeners synchronously on wake-up, and boots the kernel.
2. **Tampermonkey / Violentmonkey Userscript:** `python build.py` embeds the exact same ordered modules inside a private IIFE scope (`__YTA_BG_SCOPE`, `__YTA_BG_BUNDLED = true`) backed by `bgChrome` and `gmFetch`.

## 2. Layered Module Graph (Strict Acyclic Order)

| Order | File | Responsibility |
| --- | --- | --- |
| 00 | `src/bg/00-kernel.js` | Constants, `KernelError` / `ERR` codes, secret-scrubbing Ring-Buffer Logger, isolated `EventBus`, Service Container & idempotent `boot()` |
| 01 | `src/bg/01-storage.js` | `StorageEngine`: `local` + `session` (with RAM fallback), per-key FIFO mutex `transaction()`, namespaced stores (`ns:<prefix>:`), bounded session LRU cache, ordered schema migrations, safe export/import |
| 02 | `src/bg/02-policy.js` | `PolicyEngine`: URL/origin classification, hardcoded browser-internal denylist, default sensitive-site protection, user host rules (`allow`/`readonly`/`deny`), capability matrix, runtime `chrome.permissions` checks, sender trust guard, token-bucket rate limiter |
| 03 | `src/bg/03-scheduler.js` | MV3 Service Worker ref-counted KeepAlive + `chrome.alarms` Job Scheduler (with interval fallback for Userscript) and periodic maintenance |
| 04 | `src/bg/04-tabs.js` | Browser-Wide Tab & Site Supervisor: active `chrome.tabs` sync + passive content-script heartbeats, pluggable Site Adapter Registry, session-persisted tab snapshot, cross-tab context aggregation, policy-guarded tab control & adapter injection |
| 05 | `src/bg/05-http.js` | Resilient HTTP Transport: abort/timeout/idle watchdog, null-body safe SSE stream parser (`event` and `line` modes), in-flight request deduplication, per-origin Circuit Breaker |
| 06 | `src/bg/06-providers.js` | Multi-Provider AI Gateway: pluggable provider registry (`gemini`, `openai-compat`), signal-aware concurrency queue (`MAX_CONCURRENT_AI`), fallback chain, abortable retry/quota waits, atomic usage & cooldown persistence |
| 07 | `src/bg/07-router.js` | Versioned v2 RPC Router + 100% backward-compatible v1 legacy bridge + streaming port multiplexer (`ask-stream` + `supervisor-stream`) |
| 08 | `src/bg/08-module-youtube.js` | Decoupled YouTube Domain Module (`yt.sponsorblock`, `yt.lrclib`) backed by session cache and HTTP dedup |
| 09 | `src/bg/09-module-updater.js` | GitHub self-updater (`version.json` + Releases fallback) and secret-scrubbed diagnostics builder |
| 11 | `src/bg/11-module-supervisor.js` | Browser-Wide Supervisor Module: Context Menus, Side Panel bridge, cross-site readable page extractor, multi-tab parallel extraction, duplicate tab cleaner, Universal HTML5 Video Speed HUD injector (`src/adapters/universal-speed.js`) |
| 10 | `src/bg/10-bootstrap.js` | Registers all v2 + v1 routes, hooks MV3 listeners synchronously (`onMessage`, `onConnect`, `onAlarm`, `tabs`, `contextMenus`, `permissions`, `storage`, `sidePanel`/`action`), boots kernel |

## 3. Protocol Contract (`v2` RPC & `v1` Compatibility)

### v2 Request / Response Envelope
```json
{ "v": 2, "id": "req_1", "op": "tabs.list", "payload": { "siteType": "youtube" } }
```
Success:
```json
{ "v": 2, "id": "req_1", "ok": true, "data": [ ... ], "meta": { "ms": 3 } }
```
Error:
```json
{ "v": 2, "id": "req_1", "ok": false, "error": { "code": "ERR_POLICY_DENIED", "message": "...", "retryable": false }, "meta": { "ms": 1 } }
```

### Real-Time Supervisor Port (`supervisor-stream`)
- Subscribe to kernel events (`tabs.*`, `policy.changed`, `ai.usage`, `*`): `{ "kind": "subscribe", "events": ["tabs.*"] }`
- Stream AI responses over v2 port: `{ "id": "t1", "op": "ai.askStream", "payload": { ... } }`
- Cancel an in-flight streamed task: `{ "kind": "cancel", "targetId": "t1" }`

### Legacy v1 Compatibility
All v7 messages (`ask`, `key-status`, `validate-key`, `list-models`, `check-update`, `model-quick-list`, `set-quick-model`, `sponsorblock`, `lrclib`, `open-options`) and the `ask-stream` port are preserved identically.

## 4. Security & Permission Invariants

1. **Least Privilege by Default:** `manifest.json` requests only `storage` and `alarms` up front. Browser-wide APIs (`tabs`, `scripting`, `webNavigation`, `contextMenus`) and `https://*/*` are declared in `optional_permissions` / `optional_host_permissions` and activated dynamically via `options.html` without disrupting existing installs.
2. **Hard Origin Boundary:** Restricted origins (`chrome://`, `edge://`, `chrome-extension://`, `about:`, `file://`, extension web stores) can never be scripted or controlled regardless of user rules.
3. **Sensitive-Site Protection:** Banking, payment, OAuth, and password-manager origins default to read-only against automated mutations unless explicitly overridden by a user host rule.
4. **Sender Trust Separation:** Content scripts (`trust: "content"`) cannot invoke `core:write`, `tab:control`, or `page:script` operations; those require a trusted extension page (`options.html`, Side Panel, or Popup).
5. **Secret Redaction:** `scrubSecrets()` strips API keys (`AIza...`, `sk-...`, `gsk_...`, `ghp_...`, `Bearer ...`) and sensitive keys from all ring-buffer logs, error details, and diagnostics exports.

## 5. How to Extend for Cardinal Upgrades

- **Add a new AI Provider** (e.g. Anthropic, Chrome Built-in Prompt API, custom agent): call `BG.ai.registerProvider("my-provider", { id, label, supportsStreaming, invoke(req, ctx) })`.
- **Add a new Site Adapter** (e.g. Figma, Jira, PDF, Gmail): call `BG.tabs.registerAdapter("figma", { label, priority, capabilities, match(urlInfo) })`.
- **Add a new Feature Module** (e.g. Focus Blocker, Multi-Tab Researcher, Side Panel Controller): create `YT-Assistant/src/bg/11-module-<name>.js`, register its service with `BG.kernel.registerService(...)`, register v2 ops with `BG.router.registerOp(...)`, add it to `BG_MODULES` in `background.js` and `build.py`, then run `python build.py`.
