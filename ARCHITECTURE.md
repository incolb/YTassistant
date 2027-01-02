# YT Assistant — Modular Architecture (`v10.2.0` / Kernel `v2.3.0`)

This document describes the modular backend kernel (`YT-Assistant/src/bg/`) and modular frontend foundation (`YT-Assistant/src/content/`, `YT-Assistant/src/styles/`, `YT-Assistant/src/adapters/`) powering both the Chrome/Yandex MV3 extension and the standalone Tampermonkey userscript.

## 1. Execution Model (Zero-Bundler, Dual Runtime)

The codebase runs from a single source of truth across two runtimes without Node.js or external bundlers:

1. **Chrome / Edge / Yandex / Brave MV3 Extension:**
   - Service Worker (`YT-Assistant/background.js`) loads `src/bg/00..12` synchronously via `importScripts(...)`, hooks all Chrome event listeners (`onMessage`, `onConnect`, `onAlarm`, `tabs`, `contextMenus`, `commands`, `permissions`, `storage`, `sidePanel`/`action`) synchronously on wake-up, and boots the kernel.
   - Content script pipeline (`manifest.json`) loads `styles_catalog.js` → `src/utils/themePointerTracker.js` → `src/content/vocab-srs.js` → `src/content/backup.js` → `src/content/shadowing.js` → `src/content/audio-engine.js` → `src/content/audio-analyzer.js` → `src/content/audio-ui.js` → `src/content/mindmap.js` → `src/content/playlist-live.js` → `src/content/study-export.js` → `content.js`, paired with `content.css` + `styles_15.css` + `src/styles/themes/*.css` + `src/styles/floating-studios.css`.
2. **Tampermonkey / Violentmonkey Userscript (`YT-Assistant.user.js`):**
   - `python build.py` embeds the exact same ordered backend modules inside an isolated IIFE (`__YTA_BG_SCOPE`, `__YTA_BG_BUNDLED = true`) backed by `bgChrome` and lazy-streaming `gmFetch`, followed by the exact same frontend modules and combined CSS.

## 2. Backend Kernel v2.3.0 Module Graph (Strict Acyclic Order)

| Order | File | Responsibility |
| --- | --- | --- |
| 00 | `src/bg/00-kernel.js` | Constants (`KERNEL_VERSION = 2.3.0`, `SCHEMA_VERSION = 3`), `KernelError` / `ERR` codes, secret-scrubbing Ring-Buffer Logger, isolated `EventBus`, Service Container & idempotent `boot()` |
| 01 | `src/bg/01-storage.js` | `StorageEngine`: `local` + `session` (with RAM fallback), per-key FIFO mutex `transaction()`, namespaced stores (`ns:<prefix>:`), bounded session LRU cache, schema migrations (`v0`→`v3`), secret-free Backup v2 `exportConfig()` and `merge`/`replace` `importConfig()` |
| 02 | `src/bg/02-policy.js` | `PolicyEngine`: URL/origin classification, hardcoded browser-internal denylist, default sensitive-site protection, user host rules (`allow`/`readonly`/`deny`), capability matrix, runtime `chrome.permissions` checks, sender trust guard, token-bucket rate limiter |
| 03 | `src/bg/03-scheduler.js` | MV3 Service Worker ref-counted KeepAlive + `chrome.alarms` Job Scheduler (interval fallback for Userscript) and periodic maintenance |
| 04 | `src/bg/04-tabs.js` | Browser-Wide Tab & Site Supervisor: active `chrome.tabs` sync + passive content-script heartbeats, pluggable Site Adapter Registry, session-persisted tab snapshot, cross-tab context aggregation, policy-guarded tab control & adapter injection |
| 05 | `src/bg/05-http.js` | Resilient HTTP Transport: abort/timeout/idle watchdog, null-body safe SSE stream parser (`event` and `line` modes), in-flight request deduplication, per-origin Circuit Breaker |
| 06 | `src/bg/06-providers.js` | Multi-Provider AI Gateway (`gemini-4-hydrogen` default + Gemini fallback chain + OpenAI-compatible Multi-Provider Free Pool: NVIDIA NIM, Groq, OpenRouter, Ollama), `<think>` stream stripper, non-stalling timeouts (`MAX_THINK_SILENCE_MS`, `FIRST_BYTE_MS`), `ai.listAltModels`, concurrency queue & atomic cooldown persistence |
| 07 | `src/bg/07-router.js` | Versioned v2 RPC Router + 100% backward-compatible v1 legacy bridge + streaming port multiplexer (`ask-stream` + `supervisor-stream`) |
| 08 | `src/bg/08-module-youtube.js` | Decoupled YouTube Domain Module (`yt.sponsorblock`, `yt.lrclib`) backed by session cache and HTTP dedup |
| 09 | `src/bg/09-module-updater.js` | GitHub self-updater (`version.json` + Releases fallback) and secret-scrubbed diagnostics builder |
| 11 | `src/bg/11-module-supervisor.js` | Browser-Wide Supervisor Module: Context Menus, Side Panel bridge, cross-site readable page extractor, multi-tab parallel extraction, duplicate tab cleaner, Universal HTML5 Video Speed & Loop HUD (`src/adapters/universal-speed.js`) and Cross-Site Selection Mini-AI Capsule (`src/adapters/selection-ai.js`) injectors |
| 12 | `src/bg/12-module-cloudsync.js` | Private GitHub Gist Cloud Sync (`cloud.status/configure/push/pull`, 100% secret-free Backup v2 JSON) + lightweight `chrome.storage.sync` preference mirror (`cloud.syncPrefs`) |
| 10 | `src/bg/10-bootstrap.js` | Registers all v2 + v1 routes, hooks MV3 listeners synchronously (`onMessage`, `onConnect`, `onAlarm`, `tabs`, `contextMenus`, `commands`, `permissions`, `storage`, `sidePanel`/`action`), boots kernel |

## 3. Modular Frontend & Design System Layer

| File | Responsibility |
| --- | --- |
| `styles_catalog.js` | Metadata and live thumbnails for all 16 physical UI/UX design architectures (`D01`–`D16`) |
| `src/utils/themePointerTracker.js` | `requestAnimationFrame`-throttled pointer specular highlight tracker |
| `src/content/vocab-srs.js` | Personal Vocabulary Deck, SuperMemo SM-2 spaced repetition flashcards, Anki (`.tsv`) exporter, and Daily Study Streak/Analytics engine (`__YTA_VOCAB`) |
| `src/content/backup.js` | Pure Backup v2 payload builder (settings, loops, bookmarks, library, vocab, study stats), strict validator, secret-stripper, and deduplicating `merge`/`replace` engine (`__YTA_BACKUP`) |
| `src/content/shadowing.js` | Shadowing 2.0 & Pronunciation Coach engine: phrase grouping, bilingual alignment, word-level Levenshtein pronunciation diff (`scorePronunciation`), and `MediaRecorder` + `SpeechRecognition` voice coach (`__YTA_SHADOWING`) |
| `src/content/audio-engine.js` | Pro Headphone Mastering DSP: single shared autoplay-safe & DRM-guarded `AudioContext`, 2-ch speaker upmix, parallel true dry/wet A/B bypass, HPF/LPF + 8-band Mastering EQ + Stereo Width/Mono-Fix/Crossfeed 2×2 Matrix + Comp → Boost → Brickwall Limiter → Duck chain + volume-compensated Float32 FFT + 10 Permanent Headphone Modes + pre-DSP Silence Skipper + Synced AI Auto-Dubbing + Bilingual PiP (`__YTA_AUDIO`) |
| `src/content/audio-analyzer.js` | Real-Time Live FFT Acoustic Analyzer & Adaptive Recommender: zero-gap 20Hz–17.5kHz spectral bands, energetic RMS/peak/crest loudness & L/R imbalance, audible defect diagnostics, Podcast/Music/Cinema classification, and custom Auto-Master DSP synthesis (`__YTA_AUDIO_ANALYZER`) |
| `src/content/audio-ui.js` | Dedicated 5th Panel Tab (`Ovoz`) 3-View Audio Console (`Smart` / `Modes` / `Pro EQ`): HiDPI 20-bar log FFT canvas (30fps), GPU L/R meters, instant A/B compare, diagnostic pills, 1-click tailored sets with inline mini-EQ SVGs, 10 permanent modes, shared Save Scope footer & 8-band Pro fine-tune (`__YTA_AUDIO_UI`) |
| `src/content/mindmap.js` | Offline Markdown/Chapters → Interactive SVG Mind-Map with clickable `[mm:ss]` jump nodes and SVG/PNG export (`__YTA_MINDMAP`) |
| `src/content/playlist-live.js` | Mini-Timeline `Most Replayed` Heatmap SVG parser/renderer, YouTube Playlist Course extractor, and Live Stream Chat collector (`__YTA_PLAYLIST_LIVE`) |
| `src/content/study-export.js` | Printable / Save-as-PDF Study Sheet HTML5 exporter (Summary, Analysis, Mind-Map SVG, Bookmarks, Saved Vocab, Q&A) with strict HTML escaping (`__YTA_STUDY_EXPORT`) |
| `src/styles/themes/base-tokens.css` & `d01..d16.css` | 16 distinct architectural UI themes with dark + light modes and reduced-motion/reduced-effects guardrails |
| `src/styles/floating-studios.css` | Theme-synchronized visual craft layer harmonizing `#yta-looppop`, `#yta-capbar`, `#yta-shadow`, `#yta-wpop`, `#yta-mindmap`, Audio Studio, Vocab SRS & Heatmap across all 16 themes |
| `src/styles/panel-themes.css` | Live 16-theme (`D01`–`D16`) synchronization stylesheet shared by Side Panel (`sidepanel.html`) and Options (`options.html`) |
| `content.js` & `content.css` | Main YouTube controller integrating all modular engines cleanly with zero `.innerHTML =` (strict Trusted Types CSP) |
| `sidepanel.html/css/js` | 16-theme synced Browser Command Center (Page AI, Tabs Supervisor, Multi-Tab Compare, Policy Control, Selection AI & Cloud Push) |
| `options.html/js` | 16-theme synced API keys, Multi-Provider Free Pool, Kernel Health, Optional Permissions, Policy Rules, GitHub Gist Cloud Sync & Backup v2 UI |
| `src/adapters/universal-speed.js` | Shadow-DOM isolated HTML5 video speed + `∞` / `A–B` loop controller for any non-YouTube site |
| `src/adapters/selection-ai.js` | Shadow-DOM isolated Cross-Site Floating Selection Mini-AI Capsule (`Tarjima / Tushuntir / Fakt-chek / Xulosa` → Side Panel) |

## 4. Protocol Contract (`v2` RPC & `v1` Compatibility)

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
- Subscribe to kernel events (`tabs.*`, `supervisor.*`, `policy.*`, `*`): `{ "kind": "subscribe", "events": ["tabs.*"] }`
- Stream AI responses over v2 port: `{ "id": "t1", "op": "ai.askStream", "payload": { ... } }`
- Cancel an in-flight streamed task: `{ "kind": "cancel", "targetId": "t1" }`

### Legacy v1 Compatibility
All v7 messages (`ask`, `key-status`, `validate-key`, `list-models`, `check-update`, `model-quick-list`, `set-quick-model`, `sponsorblock`, `lrclib`, `open-options`) and the `ask-stream` port are preserved identically.

## 5. Security & Permission Invariants

1. **Scoped Core + Optional Browser-Wide Permissions:** `manifest.json` requests core extension permissions up front (`storage`, `alarms`, `sidePanel`, `contextMenus`, `activeTab`, `scripting`) with YouTube + AI/API host permissions, while browser-wide multi-tab and cross-site access (`tabs`, `webNavigation`, `https://*/*`, `http://localhost/*`, `http://127.0.0.1/*`) remain in `optional_permissions` / `optional_host_permissions` and are granted dynamically via Side Panel or `options.html`.
2. **Hard Origin Boundary:** Restricted origins (`chrome://`, `edge://`, `chrome-extension://`, `about:`, `file://`, extension web stores) can never be scripted or controlled regardless of user rules.
3. **Sensitive-Site Protection:** Banking, payment, OAuth, and password-manager origins default to read-only against automated mutations unless explicitly overridden by a user host rule.
4. **Sender Trust Separation:** Content scripts (`trust: "content"`) cannot invoke `core:write`, `tab:control`, or `page:script` operations; those require a trusted extension page (`options.html` or Side Panel).
5. **Secret Redaction:** `scrubSecrets()` and `SECRET_KEYS` strip API keys (`AIza...`, `sk-...`, `gsk_...`, `nvapi-...`, `ghp_...`, `Bearer ...`) from all logs, diagnostics, and Backup v2 JSON exports.

## 6. Automated Verification Matrix (`tests/run_tests.py`)

- `tests/bg-kernel.test.html` — Backend Kernel v2.3.0 + Cloud Sync (incl. truncated Gist `raw_url` & UTF-8 quota) + Global Commands + Selection AI + strict trust boundaries (`25/25`)
- `tests/controls.test.html` — YouTube DOM, Speed HUD, Auto-Fit, Subtitle Studio, Loop/Audio Studio, Shadowing 2.0, Vocab SRS, Mini-Timeline Heatmap, 16-theme contrast (`D05`/`D13`/`#yta-wpop`) & Backup v2 regression tests (`26/26`)
- `tests/ui-suites.test.html` — Pure unit tests (Backup v2, Shadowing 2.0 pronunciation diff, Vocab SM-2 SRS + Anki TSV + Streaks, Pro Audio DSP/Silence/Dub/FFT, Mind-Map SVG, CSP-safe PDF Study Sheet, Heatmap/Playlist/Live) + Side Panel & Options 16-theme sync integration suites (`17/17`)
- Strict static invariants: zero `.innerHTML =` Trusted Types CSP check across all extension JS + Userscript, `608×3` I18N (`uz === ru === en`) key parity check, `31` JS files V8 syntax verification, Userscript E2E smoke, Universal Speed/Loop E2E smoke, and Cross-Site Selection Mini-AI Capsule E2E smoke.
