import datetime
import json
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent
EXT = ROOT / "YT-Assistant"

REPO = "incolb/YTassistant"
RAW_BASE = f"https://raw.githubusercontent.com/{REPO}/main"
GH_URL = f"https://github.com/{REPO}"
USERSCRIPT_URL = f"{RAW_BASE}/YT-Assistant.user.js"
ZIP_URL = f"{RAW_BASE}/YT-Assistant.zip"

BG_MODULES = [
    "src/bg/00-kernel.js",
    "src/bg/01-storage.js",
    "src/bg/02-policy.js",
    "src/bg/03-scheduler.js",
    "src/bg/04-tabs.js",
    "src/bg/05-http.js",
    "src/bg/06-providers.js",
    "src/bg/07-router.js",
    "src/bg/08-module-youtube.js",
    "src/bg/09-module-updater.js",
    "src/bg/11-module-supervisor.js",
    "src/bg/12-module-cloudsync.js",
    "src/bg/10-bootstrap.js",
]

manifest = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
VERSION = manifest["version"]

RELEASE_NOTES = (
    f"v{VERSION}:\n"
    "- 3-qavatli Sozlamalar Himoyasi (Zero-Loss Persistence):\n"
    "  * Obnovleniya yoki qayta o'rnatishdan keyin barcha 70+ non-secret sozlamalar (hotkeylar, tezliklar, D01–D16 visual stillar, mavzu, shriftlar, matn/promptlar, panel/subtitr/HUD joylashuvi) avtomatik tiklanadi\n"
    "  * chrome.storage.local + chrome.storage.sync (debounced, 8KB limit-safe) + youtube.com localStorage zaxira qatlami (API kalitlar sizib chiqmaydi)\n"
    "- Shadowing 2.0 & SM-2 Lug'at Studiyasi:\n"
    "  * Mikrofon yozuvi (MediaRecorder) + qayta tinglash + so'zma-so'z talaffuz aniqligi (SpeechRecognition diff %)\n"
    "  * Subtitr so'z lug'atidan 1-bosishda shaxsiy lug'atga saqlash, SM-2 Flashcards takrorlash, Anki (.tsv) eksport va kunlik streak tahlili\n"
    "- Pro Audio Studio + AI Auto-Dubbing + Bilingual Document PiP:\n"
    "  * Web Audio 5-polosali EQ (Flat/Voice/Vocal/Bass/Podcast), 300% Volume Boost + kompressor, Smart Silence Skipper (sukunatni avto-tezlatish) va Pitch nazorati\n"
    "  * Tarjima subtitrlarini video bilan sinxron ovozli dublyaj qilish (Auto-Ducking bilan asl ovozni avtomatik pasaytiradi)\n"
    "  * Document Picture-in-Picture: video + 2-tilli jonli subtitr + tezkor boshqaruv pulti alohida suzuvchi oynada\n"
    "- Bilim, Tahlil va Eksport Suite:\n"
    "  * Interaktiv oflayn SVG Mind-Map ([mm:ss] ga sakrash + SVG/PNG yuklash), Mini-Timeline 'Most Replayed' Heatmap, PDF/Print Study Sheet, Playlist kurs yo'l xaritasi va Live Stream Chat AI tahlili\n"
    "- Brauzer-Keng Nazoratchi v9.0:\n"
    "  * Side Panel va Options 16 ta mavzu (D01–D16) bilan jonli sinxronlash, Global klaviatura tugmalari (Alt+Shift+Y / V / A), Shadow-DOM Selection Mini-AI kapsulasi va shaxsiy GitHub Gist Cloud Sync + Chrome Sync"
)

# 1. Remove old versioned zip files if present
for old_zip in ROOT.glob("YT-Assistant-v*.zip"):
    old_zip.unlink()
    print("Removed old:", old_zip.name)

# 2. Build always-latest Chrome Web Store / unpacked zip (POSIX paths, manifest.json at root)
zip_path = ROOT / "YT-Assistant.zip"
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for p in sorted(EXT.rglob("*")):
        if p.is_file():
            zf.write(p, p.relative_to(EXT).as_posix())
print("Created:", zip_path.name, zip_path.stat().st_size, "bytes")

# 3. Write version.json (read by the in-plugin updater)
version_info = {
    "version": VERSION,
    "notes": RELEASE_NOTES,
    "userscriptUrl": USERSCRIPT_URL,
    "zipUrl": ZIP_URL,
    "releaseUrl": f"{GH_URL}/releases/latest",
    "updatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
}
version_path = ROOT / "version.json"
version_path.write_text(json.dumps(version_info, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Created:", version_path.name)

# 4. Build standalone Tampermonkey/Violentmonkey userscript (YT-Assistant.user.js)
bg_parts = []
for rel in BG_MODULES:
    mod_path = EXT / rel
    if not mod_path.exists():
        raise FileNotFoundError(f"Missing backend module: {mod_path}")
    bg_parts.append(mod_path.read_text(encoding="utf-8"))
bg_parts.append((EXT / "background.js").read_text(encoding="utf-8"))
bg_src = "\n\n".join(bg_parts)

cat_src = (EXT / "styles_catalog.js").read_text(encoding="utf-8")
ptr_path = EXT / "src" / "utils" / "themePointerTracker.js"
ptr_src = ptr_path.read_text(encoding="utf-8") if ptr_path.exists() else ""
CONTENT_MODULES = [
    "src/content/vocab-srs.js",
    "src/content/backup.js",
    "src/content/shadowing.js",
    "src/content/audio-engine.js",
    "src/content/mindmap.js",
    "src/content/playlist-live.js",
    "src/content/study-export.js",
]
content_mod_parts = []
for rel in CONTENT_MODULES:
    mp = EXT / rel
    if not mp.exists():
        raise FileNotFoundError(f"Missing content module: {mp}")
    content_mod_parts.append(mp.read_text(encoding="utf-8"))
content_mods_src = "\n\n".join(content_mod_parts)
cs_src = (EXT / "content.js").read_text(encoding="utf-8")
themes_dir = EXT / "src" / "styles" / "themes"
theme_css_parts = []
if (themes_dir / "base-tokens.css").exists():
    theme_css_parts.append((themes_dir / "base-tokens.css").read_text(encoding="utf-8"))
if themes_dir.exists():
    for tp in sorted(themes_dir.glob("d*.css")):
        theme_css_parts.append(tp.read_text(encoding="utf-8"))
floating_css_path = EXT / "src" / "styles" / "floating-studios.css"
if floating_css_path.exists():
    theme_css_parts.append(floating_css_path.read_text(encoding="utf-8"))
css_src = "\n\n".join(
    [(EXT / "content.css").read_text(encoding="utf-8"), (EXT / "styles_15.css").read_text(encoding="utf-8")]
    + theme_css_parts
)
css_json = json.dumps(css_src)

userscript = f"""// ==UserScript==
// @name         YT Assistant
// @namespace    {GH_URL}
// @version      {VERSION}
// @description  YouTube uchun aqlli AI yordamchi: xulosa, video+kadr tahlili, savol-javob, matn tarjimasi, izohlar tahlili va tezlik boshqaruvi (UZ/RU/EN).
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @updateURL    {USERSCRIPT_URL}
// @downloadURL  {USERSCRIPT_URL}
// @homepageURL  {GH_URL}
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @connect      generativelanguage.googleapis.com
// @connect      raw.githubusercontent.com
// @connect      api.github.com
// @connect      sponsor.ajay.app
// @connect      lrclib.net
// @connect      *
// @run-at       document-idle
// ==/UserScript==

(function () {{
  "use strict";
  if (window.__ytaLoaded) return;
  window.__ytaUserscript = true;

  // Avoid running inside embedded ads/iframes unless it's a YouTube embed/watch
  if (window.top !== window.self && !/^\\/(embed|watch|shorts)\\//.test(location.pathname)) return;

  // ---- Inject CSS ----
  const YTA_CSS = {css_json};
  if (typeof GM_addStyle === "function") GM_addStyle(YTA_CSS);
  else {{
    const st = document.createElement("style");
    st.textContent = YTA_CSS;
    document.head.append(st);
  }}

  // ---- Cross-origin fetch shim via GM_xmlhttpRequest (with lazy SSE ReadableStream allocation) ----
  function parseHeaders(raw) {{
    const map = Object.create(null);
    String(raw || "").split(/\\r?\\n/).forEach((line) => {{
      const i = line.indexOf(":");
      if (i > 0) map[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    }});
    return {{ get: (k) => map[String(k || "").toLowerCase()] || null }};
  }}
  function gmFetch(url, init = {{}}) {{
    try {{
      const u = new URL(url, location.href);
      if (u.origin === location.origin) return window.fetch(url, init);
    }} catch (_) {{}}
    return new Promise((resolve, reject) => {{
      const enc = new TextEncoder();
      let settled = false;
      let lastLen = 0;
      let bodyStream = null;
      let streamCtrl = null;
      let streamClosed = false;
      let req = null;

      const ensureStream = () => {{
        if (!bodyStream) {{
          bodyStream = new ReadableStream({{
            start(c) {{ streamCtrl = c; }},
            cancel() {{ try {{ req && req.abort(); }} catch (_) {{}} streamClosed = true; }},
          }});
        }}
        return bodyStream;
      }};
      const closeStream = () => {{
        if (streamClosed || !streamCtrl) return;
        streamClosed = true;
        try {{ streamCtrl.close(); }} catch (_) {{}}
      }};
      const failAll = (err) => {{
        if (!settled) {{ settled = true; reject(err); }}
        else if (!streamClosed && streamCtrl) {{
          streamClosed = true;
          try {{ streamCtrl.error(err); }} catch (_) {{}}
        }}
      }};
      const onAbort = () => {{
        try {{ req && req.abort(); }} catch (_) {{}}
        const e = new Error("Aborted");
        e.name = "AbortError";
        failAll(e);
      }};
      if (init.signal) {{
        if (init.signal.aborted) return onAbort();
        init.signal.addEventListener("abort", onAbort, {{ once: true }});
      }}

      const makeResp = (r, isStreaming) => ({{
        ok: r.status >= 200 && r.status < 300,
        status: r.status,
        headers: parseHeaders(r.responseHeaders),
        body: isStreaming ? ensureStream() : null,
        text: async () => r.responseText || "",
        json: async () => JSON.parse(r.responseText || "{{}}"),
      }});

      req = GM_xmlhttpRequest({{
        method: init.method || "GET",
        url: String(url),
        headers: init.headers || {{}},
        data: init.body || undefined,
        onprogress(r) {{
          if (!settled && r.status > 0) {{
            const ct = parseHeaders(r.responseHeaders).get("content-type") || "";
            if (ct.includes("event-stream") && r.status >= 200 && r.status < 300) {{
              settled = true;
              resolve(makeResp(r, true));
            }}
          }}
          if (settled && bodyStream && !streamClosed && typeof r.responseText === "string" && r.responseText.length > lastLen) {{
            const chunk = r.responseText.slice(lastLen);
            lastLen = r.responseText.length;
            try {{ streamCtrl && streamCtrl.enqueue(enc.encode(chunk)); }} catch (_) {{}}
          }}
        }},
        onload(r) {{
          if (init.signal) init.signal.removeEventListener("abort", onAbort);
          if (!settled) {{
            settled = true;
            const ct = parseHeaders(r.responseHeaders).get("content-type") || "";
            if (ct.includes("event-stream") && r.status >= 200 && r.status < 300) {{
              const resp = makeResp(r, true);
              if (typeof r.responseText === "string" && r.responseText.length > lastLen) {{
                const chunk = r.responseText.slice(lastLen);
                lastLen = r.responseText.length;
                try {{ streamCtrl && streamCtrl.enqueue(enc.encode(chunk)); }} catch (_) {{}}
              }}
              closeStream();
              resolve(resp);
            }} else {{
              resolve(makeResp(r, false));
            }}
          }} else {{
            if (bodyStream && typeof r.responseText === "string" && r.responseText.length > lastLen) {{
              const chunk = r.responseText.slice(lastLen);
              lastLen = r.responseText.length;
              try {{ streamCtrl && streamCtrl.enqueue(enc.encode(chunk)); }} catch (_) {{}}
            }}
            closeStream();
          }}
        }},
        onerror() {{
          if (init.signal) init.signal.removeEventListener("abort", onAbort);
          failAll(new Error("Failed to fetch"));
        }},
        ontimeout() {{
          if (init.signal) init.signal.removeEventListener("abort", onAbort);
          const e = new Error("Timeout");
          e.name = "AbortError";
          failAll(e);
        }},
      }});
    }});
  }}

  // ---- Lightweight chrome.* API shim backed by GM storage & in-process Backend Kernel v2 ----
  const storageListeners = [];
  const runtimeMsgListeners = [];
  const runtimeConnectListeners = [];
  const tabMsgListeners = [];
  const emitStorage = (changes, area = "local") => {{
    if (!Object.keys(changes).length) return;
    storageListeners.forEach((fn) => {{ try {{ fn(changes, area); }} catch (_) {{}} }});
  }};
  const storage = {{
    async get(keys) {{
      const out = {{}};
      if (keys == null) {{
        const all = typeof GM_listValues === "function" ? GM_listValues() : [];
        all.forEach((k) => {{ const v = GM_getValue(k); if (v !== undefined) out[k] = v; }});
        return out;
      }}
      const list = Array.isArray(keys) ? keys : typeof keys === "string" ? [keys] : Object.keys(keys);
      list.forEach((k) => {{
        const v = GM_getValue(k);
        if (v !== undefined) out[k] = v;
        else if (keys && typeof keys === "object" && !Array.isArray(keys) && k in keys) out[k] = keys[k];
      }});
      return out;
    }},
    async set(obj) {{
      const changes = {{}};
      Object.keys(obj || {{}}).forEach((k) => {{
        const oldValue = GM_getValue(k);
        GM_setValue(k, obj[k]);
        changes[k] = {{ oldValue, newValue: obj[k] }};
      }});
      emitStorage(changes, "local");
    }},
    async remove(keys) {{
      const list = Array.isArray(keys) ? keys : [keys];
      const changes = {{}};
      list.forEach((k) => {{
        const oldValue = GM_getValue(k);
        if (typeof GM_deleteValue === "function") GM_deleteValue(k);
        if (oldValue !== undefined) changes[k] = {{ oldValue, newValue: undefined }};
      }});
      emitStorage(changes, "local");
    }},
    onChanged: {{ addListener: (fn) => storageListeners.push(fn) }},
  }};

  const sessionMap = new Map();
  const sessionStorageArea = {{
    async get(keys) {{
      const out = {{}};
      if (keys == null) {{
        for (const [k, v] of sessionMap.entries()) out[k] = v;
        return out;
      }}
      const list = Array.isArray(keys) ? keys : typeof keys === "string" ? [keys] : Object.keys(keys);
      list.forEach((k) => {{
        if (sessionMap.has(k)) out[k] = sessionMap.get(k);
        else if (keys && typeof keys === "object" && !Array.isArray(keys) && k in keys) out[k] = keys[k];
      }});
      return out;
    }},
    async set(obj) {{ Object.keys(obj || {{}}).forEach((k) => sessionMap.set(k, obj[k])); }},
    async remove(keys) {{ (Array.isArray(keys) ? keys : [keys]).forEach((k) => sessionMap.delete(k)); }},
  }};

  const makePortPair = (name) => {{
    const makeHalf = () => {{
      const msgLs = [], discLs = [];
      let peer = null, closed = false;
      return {{
        name,
        sender: {{ tab: {{ id: 0, url: location.href }} }},
        onMessage: {{ addListener: (fn) => msgLs.push(fn) }},
        onDisconnect: {{ addListener: (fn) => discLs.push(fn) }},
        postMessage(m) {{
          if (closed || !peer) return;
          setTimeout(() => peer && peer._recv(m), 0);
        }},
        disconnect() {{
          if (closed) return;
          closed = true;
          discLs.forEach((fn) => {{ try {{ fn(); }} catch (_) {{}} }});
          if (peer) peer._peerClosed();
        }},
        _recv(m) {{ if (!closed) msgLs.forEach((fn) => {{ try {{ fn(m); }} catch (_) {{}} }}); }},
        _peerClosed() {{
          if (closed) return;
          closed = true;
          discLs.forEach((fn) => {{ try {{ fn(); }} catch (_) {{}} }});
        }},
        _link(other) {{ peer = other; }},
      }};
    }};
    const client = makeHalf(), server = makeHalf();
    client._link(server); server._link(client);
    return {{ client, server }};
  }};

  function sendInternalMessage(msg, trusted = false) {{
    return new Promise((resolve) => {{
      let responded = false, isAsync = false;
      const sendResp = (res) => {{ if (!responded) {{ responded = true; resolve(res); }} }};
      const sender = {{ tab: {{ id: 0, url: location.href }}, _trusted: trusted }};
      runtimeMsgListeners.forEach((fn) => {{
        try {{ if (fn(msg, sender, sendResp) === true) isAsync = true; }} catch (e) {{ sendResp({{ error: String(e.message || e) }}); }}
      }});
      if (!isAsync && !responded) resolve(undefined);
    }});
  }}

  // ---- In-page API Settings Modal (replaces options.html in userscript mode; Trusted-Types safe, zero innerHTML) ----
  function openSettingsModal() {{
    const existing = document.getElementById("yta-umodal");
    if (existing) {{ existing.remove(); return; }}
    const mk = (tag, css, text) => {{
      const n = document.createElement(tag);
      if (css) n.style.cssText = css;
      if (text != null) n.textContent = text;
      return n;
    }};
    const ov = mk("div", "position:fixed;inset:0;z-index:2147483500;background:rgba(0,0,0,.55);display:grid;place-items:center;font:14px/1.45 Roboto,'Segoe UI',system-ui,sans-serif;backdrop-filter:blur(4px);");
    ov.id = "yta-umodal";
    const card = mk("div", "width:min(510px,92vw);max-height:86vh;overflow:auto;background:#1c1d22;color:#f1f1f5;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.6);");
    const inpCss = "width:100%;margin-top:5px;padding:9px 11px;border:1px solid rgba(255,255,255,.16);border-radius:9px;background:#262830;color:#fff;font:inherit;box-sizing:border-box;";
    const lblCss = "display:block;margin-top:13px;font-weight:600;font-size:13px;";
    const btnCss = "padding:9px 14px;border:0;border-radius:9px;font:600 13px/1 inherit;cursor:pointer;background:#6d5ce8;color:#fff;";
    const ghostCss = "padding:9px 14px;border:0;border-radius:9px;font:600 13px/1 inherit;cursor:pointer;background:#2d2f39;color:#fff;";
    const dangerCss = "padding:9px 14px;border:0;border-radius:9px;font:600 13px/1 inherit;cursor:pointer;background:rgba(248,113,113,.18);color:#fca5a5;";

    const hdr = mk("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;");
    const closeBtn = mk("button", "background:none;border:0;color:#aaa;font-size:20px;cursor:pointer;", "×");
    closeBtn.id = "ytau-close";
    hdr.append(mk("b", "font-size:17px;", "YT Assistant — API sozlamalari (v{VERSION})"), closeBtn);

    const addField = (label, id, type, ph, hintNode) => {{
      card.append(mk("label", lblCss, label));
      const inp = mk("input", inpCss);
      inp.id = id; inp.type = type; inp.placeholder = ph;
      card.append(inp);
      if (hintNode) card.append(hintNode);
      return inp;
    }};

    card.append(hdr);
    const keyHint = mk("small", "color:#9a9aa6;display:block;margin-top:4px;", "Kalit: ");
    const keyLink = mk("a", "color:#8b7cff;", "aistudio.google.com/apikey");
    keyLink.href = "https://aistudio.google.com/apikey"; keyLink.target = "_blank"; keyLink.rel = "noopener";
    keyHint.append(keyLink);

    const inKey = addField("Gemini API kalit", "ytau-key", "password", "AIza...", keyHint);
    const inModel = addField("Asosiy model", "ytau-model", "text", "gemini-4-hydrogen");
    const inFb = addField("Zaxira modellar (vergul bilan)", "ytau-fb", "text", "gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash-lite");

    const preRow = mk("div", "display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;");
    const addPre = (lbl, base, mod, note) => {{
      const b = mk("button", "padding:6px 9px;border:1px solid rgba(255,255,255,.16);border-radius:8px;background:#23252b;color:#ececf1;font:600 11.5px/1 inherit;cursor:pointer;", lbl);
      b.onclick = () => {{ inAb.value = base; inAm.value = mod; stEl.textContent = note; setTimeout(() => {{ if (stEl.textContent === note) stEl.textContent = ""; }}, 3800); }};
      preRow.append(b);
    }};
    card.append(preRow);

    const inAb = addField("Bepul muqobil Base URL (NVIDIA NIM / Groq / OpenRouter / Ollama)", "ytau-ab", "text", "https://integrate.api.nvidia.com/v1");
    const inAk = addField("Muqobil API kalit", "ytau-ak", "password", "nvapi-... / gsk_... / sk-or-v1-...");
    const inAm = addField("Muqobil model nomi", "ytau-am", "text", "deepseek-ai/deepseek-v4-flash");
    addPre("NVIDIA (DeepSeek V4)", "https://integrate.api.nvidia.com/v1", "deepseek-ai/deepseek-v4-flash", "NVIDIA NIM tanlandi (build.nvidia.com)");
    addPre("Groq (GPT-OSS 120B)", "https://api.groq.com/openai/v1", "openai/gpt-oss-120b", "Groq tanlandi (console.groq.com/keys)");
    addPre("OpenRouter Free", "https://openrouter.ai/api/v1", "openrouter/free", "OpenRouter Free tanlandi");
    addPre("Ollama Lokal", "http://localhost:11434/v1", "qwen3:8b", "Lokal Ollama tanlandi (kalit shart emas)");

    const row = mk("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;align-items:center;");
    const btnSave = mk("button", btnCss, "Saqlash"); btnSave.id = "ytau-save";
    const btnTest = mk("button", ghostCss, "Tekshirish"); btnTest.id = "ytau-test";
    const btnModels = mk("button", ghostCss, "Mavjud modellar"); btnModels.id = "ytau-models";
    const btnUpd = mk("button", ghostCss, "Yangilanish"); btnUpd.id = "ytau-upd";
    const stEl = mk("span", "color:#4ade80;font-size:12.5px;"); stEl.id = "ytau-st";
    row.append(btnSave, btnTest, btnModels, btnUpd, stEl);

    const row2 = mk("div", "display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center;");
    const btnClear = mk("button", dangerCss, "Keshni tozalash");
    const btnExp = mk("button", ghostCss, "Eksport (.json)");
    const btnImp = mk("button", ghostCss, "Import (.json)");
    const btnDiag = mk("button", ghostCss, "Diagnostika");
    const impFile = mk("input", "display:none;");
    impFile.type = "file"; impFile.accept = "application/json,.json";
    row2.append(btnClear, btnExp, btnImp, btnDiag, impFile);

    const chips = mk("div", "display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;"); chips.id = "ytau-chips";
    const out = mk("pre", "white-space:pre-wrap;margin:10px 0 0;padding:10px;border-radius:9px;background:#131418;font:12px/1.45 ui-monospace,Consolas,monospace;display:none;max-height:220px;overflow:auto;"); out.id = "ytau-out";
    card.append(row, row2, chips, out);

    ov.append(card);
    ov.addEventListener("keydown", (e) => e.stopPropagation());
    ov.addEventListener("mousedown", (e) => {{ if (e.target === ov) ov.remove(); }});
    document.documentElement.append(ov);

    closeBtn.onclick = () => ov.remove();
    storage.get(["apiKey", "model", "fallbacks", "altBase", "altKey", "altModel"]).then((s) => {{
      inKey.value = s.apiKey || "";
      inModel.value = s.model || "gemini-4-hydrogen";
      inFb.value = s.fallbacks == null ? "gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash-lite" : s.fallbacks;
      inAb.value = s.altBase || "";
      inAk.value = s.altKey || "";
      inAm.value = s.altModel || "";
    }});
    const doSave = () => storage.set({{
      apiKey: inKey.value.trim(),
      model: inModel.value.trim() || "gemini-4-hydrogen",
      fallbacks: inFb.value.trim(),
      altBase: inAb.value.trim(),
      altKey: inAk.value.trim(),
      altModel: inAm.value.trim(),
      blocked: {{}},
    }});
    btnSave.onclick = async () => {{
      await doSave();
      stEl.textContent = "Saqlandi";
      setTimeout(() => (stEl.textContent = ""), 2500);
    }};
    btnTest.onclick = async () => {{
      await doSave();
      out.style.display = "block"; out.textContent = "Tekshirilmoqda...";
      const t0 = Date.now();
      const r = await sendInternalMessage({{ type: "ask", system: "Qisqa javob ber.", messages: [{{ role: "user", content: "Faqat 'tayyor' deb yoz." }}], search: false, maxOut: 64, eco: false }}, true);
      const sec = ((Date.now() - t0) / 1000).toFixed(1);
      out.textContent = r && r.text ? `OK (${{sec}} s)\\nModel: ${{r.model}}\\nJavob: ${{r.text}}` : `XATO (${{sec}} s)\\n${{(r && r.error) || "javob yo'q"}}`;
    }};
    btnModels.onclick = async () => {{
      await doSave();
      chips.replaceChildren(); out.style.display = "block"; out.textContent = "So'ralmoqda...";
      const r = await sendInternalMessage({{ type: "list-models" }}, true);
      if (r && r.models) {{
        out.textContent = `${{r.models.length}} ta model (bosish: asosiy, Shift+bosish: zaxira):`;
        r.models.forEach((m) => {{
          const b = mk("button", "padding:5px 9px;border:1px solid rgba(255,255,255,.16);border-radius:7px;background:#262830;color:#fff;font:11.5px ui-monospace,monospace;cursor:pointer;", m);
          b.onclick = (e) => {{
            if (e.shiftKey) {{
              const list = inFb.value.split(",").map((x) => x.trim()).filter(Boolean);
              if (!list.includes(m)) list.push(m);
              inFb.value = list.join(", ");
            }} else inModel.value = m;
            doSave();
            stEl.textContent = m;
          }};
          chips.append(b);
        }});
      }} else out.textContent = "XATO: " + ((r && r.error) || "javob yo'q");
    }};
    btnUpd.onclick = async () => {{
      out.style.display = "block"; out.textContent = "Tekshirilmoqda...";
      const r = await sendInternalMessage({{ type: "check-update", force: true }}, true);
      if (!r || !r.ok) {{
        out.textContent = r && r.error === "repo_private"
          ? "GitHub repo yopiq (private) — Public qiling."
          : "Yangilanishni tekshirib bo'lmadi.";
        return;
      }}
      if (r.hasUpdate) {{
        out.textContent = `Yangi versiya: v${{r.current}} -> v${{r.latest}}\\n${{r.notes || ""}}`;
        window.open(r.userscriptUrl || "{USERSCRIPT_URL}", "_blank", "noopener");
      }} else {{
        out.textContent = `Eng so'nggi versiya o'rnatilgan (v${{r.current}}).`;
      }}
    }};
    btnClear.onclick = async () => {{
      const r = await sendInternalMessage({{ v: 2, op: "storage.clearCache" }}, true);
      stEl.textContent = r && r.ok ? `Kesh tozalandi (${{r.data.removedLocal}})` : "Xato";
      setTimeout(() => (stEl.textContent = ""), 2500);
    }};
    btnExp.onclick = async () => {{
      const r = await sendInternalMessage({{ v: 2, op: "storage.export" }}, true);
      if (!r || !r.ok) return;
      const blob = new Blob([JSON.stringify(r.data, null, 2)], {{ type: "application/json" }});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "yt-assistant-settings.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      stEl.textContent = "Eksport qilindi";
      setTimeout(() => (stEl.textContent = ""), 2500);
    }};
    btnImp.onclick = () => impFile.click();
    impFile.onchange = async (e) => {{
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      try {{
        const parsed = JSON.parse(await f.text());
        const r = await sendInternalMessage({{ v: 2, op: "storage.import", payload: {{ data: parsed }} }}, true);
        if (!r || !r.ok) throw new Error((r && r.error && r.error.message) || "Import xatosi");
        stEl.textContent = `Import (${{r.data.importedKeys}})`;
        setTimeout(() => (stEl.textContent = ""), 3000);
      }} catch (err) {{
        out.style.display = "block";
        out.textContent = "Import xatosi: " + String(err && err.message ? err.message : err);
      }}
    }};
    btnDiag.onclick = async () => {{
      out.style.display = "block";
      const r = await sendInternalMessage({{ v: 2, op: "core.health" }}, true);
      out.textContent = JSON.stringify(r && r.ok ? r.data : r, null, 2);
    }};
  }}

  if (typeof GM_registerMenuCommand === "function") {{
    GM_registerMenuCommand("API sozlamalari", openSettingsModal);
  }}

  const chromeShim = {{
    action: {{ onClicked: {{ addListener() {{}} }} }},
    storage: {{ local: storage, session: sessionStorageArea, onChanged: storage.onChanged }},
    tabs: {{
      sendMessage: async (_id, msg) => {{
        tabMsgListeners.forEach((fn) => {{ try {{ fn(msg); }} catch (_) {{}} }});
      }},
    }},
    runtime: {{
      lastError: null,
      getManifest: () => ({{ version: "{VERSION}" }}),
      getPlatformInfo: (cb) => {{ if (cb) cb({{ os: "win" }}); }},
      openOptionsPage: openSettingsModal,
      onMessage: {{
        addListener(fn) {{
          tabMsgListeners.push(fn);
        }},
      }},
      onConnect: {{
        addListener(fn) {{ runtimeConnectListeners.push(fn); }},
      }},
      sendMessage(msg) {{
        return sendInternalMessage(msg, false);
      }},
      connect({{ name }}) {{
        const {{ client, server }} = makePortPair(name);
        runtimeConnectListeners.forEach((fn) => {{ try {{ fn(server); }} catch (_) {{}} }});
        return client;
      }},
    }},
  }};

  const bgChrome = {{
    ...chromeShim,
    runtime: {{
      ...chromeShim.runtime,
      onMessage: {{ addListener: (fn) => runtimeMsgListeners.push(fn) }},
      onConnect: {{ addListener: (fn) => runtimeConnectListeners.push(fn) }},
    }},
  }};

  // ---- Start embedded Backend Kernel v2 ----
  (function (chrome, fetch) {{
    const __YTA_BG_BUNDLED = true;
    const __YTA_BG_SCOPE = Object.create(null);
{bg_src}
  }})(bgChrome, gmFetch);

  // ---- Load 16-style Preset Catalog ----
{cat_src}

  // ---- Load Pointer-Tracking Specular Engine ----
{ptr_src}

  // ---- Load Modular Content Engines (v9.0) ----
{content_mods_src}

  // ---- Start content UI ----
  (function (chrome) {{
{cs_src}
  }})(chromeShim);
}})();
"""

us_path = ROOT / "YT-Assistant.user.js"
us_path.write_text(userscript, encoding="utf-8")
print("Created:", us_path.name, us_path.stat().st_size, "bytes")
