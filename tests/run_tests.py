import http.server
import json
import os
import pathlib
import re
import socketserver
import subprocess
import sys
import tempfile
import threading
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXT = ROOT / "YT-Assistant"

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


def find_browser():
    for c in CHROME_CANDIDATES:
        if os.path.exists(c):
            return c
    raise RuntimeError("No Chromium/Edge binary found to execute V8 tests.")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        pass


def check_manifest_and_zip():
    manifest = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["manifest_version"] == 3, "manifest_version must be 3"
    assert set(manifest["permissions"]) >= {"storage", "alarms", "sidePanel", "contextMenus", "activeTab", "scripting"}, "core perms missing"
    assert manifest.get("side_panel", {}).get("default_path") == "sidepanel.html", "side_panel default_path missing"
    assert set(manifest.get("optional_permissions", [])) >= {"tabs", "webNavigation"}, "optional_permissions missing"
    assert set(manifest.get("commands", {}).keys()) >= {"open-sidepanel", "toggle-universal-speed", "toggle-selection-ai"}, "global commands missing"

    with zipfile.ZipFile(ROOT / "YT-Assistant.zip") as zf:
        names = set(zf.namelist())
        for req in [
            "manifest.json",
            "background.js",
            "sidepanel.html",
            "sidepanel.css",
            "sidepanel.js",
            "src/adapters/universal-speed.js",
            "src/adapters/selection-ai.js",
            "src/content/vocab-srs.js",
            "src/content/backup.js",
            "src/content/shadowing.js",
            "src/content/audio-engine.js",
            "src/content/audio-analyzer.js",
            "src/content/audio-ui.js",
            "src/content/mindmap.js",
            "src/content/playlist-live.js",
            "src/content/study-export.js",
            "src/styles/floating-studios.css",
            "src/styles/panel-themes.css",
        ]:
            assert req in names, f"zip missing {req}"
        for i in range(13):
            matches = [n for n in names if n.startswith(f"src/bg/{i:02d}-") and n.endswith(".js")]
            assert len(matches) == 1, f"zip missing src/bg/{i:02d}-*.js"

    # Strict Trusted Types CSP audit: zero `.innerHTML =` assignments anywhere in extension JS or userscript
    for p in list(EXT.rglob("*.js")) + [ROOT / "YT-Assistant.user.js"]:
        txt = p.read_text(encoding="utf-8")
        assert not re.search(r"\.innerHTML\s*=", txt), f"Forbidden .innerHTML assignment in {p}"

    # Strict I18N uz === ru === en key parity audit
    cs = (EXT / "content.js").read_text(encoding="utf-8")
    m_i18n = re.search(r"const I18N\s*=\s*\{([\s\S]*?)\n  \};", cs)
    assert m_i18n, "I18N block not found in content.js"
    block = m_i18n.group(1)
    m_uz = re.search(r"\buz:\s*\{([\s\S]*?)\n    \},", block)
    m_ru = re.search(r"\bru:\s*\{([\s\S]*?)\n    \},", block)
    m_en = re.search(r"\ben:\s*\{([\s\S]*?)\n    \},?\s*$", block)
    assert m_uz and m_ru and m_en, "I18N uz/ru/en sections not found"
    key_rx = re.compile(r"(?:^|[,\{\n]\s*)([A-Za-z0-9_]+)\s*:")
    k_uz = set(key_rx.findall(m_uz.group(1)))
    k_ru = set(key_rx.findall(m_ru.group(1)))
    k_en = set(key_rx.findall(m_en.group(1)))
    assert k_uz == k_ru == k_en, f"I18N mismatch: uz-ru={k_uz-k_ru} ru-uz={k_ru-k_uz} uz-en={k_uz-k_en} en-uz={k_en-k_uz}"

    print(f"[PASS] manifest.json v10.2 schema + YT-Assistant.zip + zero-innerHTML CSP + I18N parity ({len(k_uz)} keys x 3 langs) verified")


class ThreadedServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


def run_v8_suite(browser):
    with ThreadedServer(("127.0.0.1", 0), QuietHandler) as httpd:
        port = httpd.server_address[1]
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()
        try:
            # 1. Run modular Backend Kernel v2 unit + integration suite
            url = f"http://127.0.0.1:{port}/tests/bg-kernel.test.html"
            with tempfile.TemporaryDirectory() as profile:
                cmd = [
                    browser,
                    "--headless=new",
                    "--disable-gpu",
                    "--no-first-run",
                    f"--user-data-dir={profile}",
                    "--virtual-time-budget=8000",
                    "--dump-dom",
                    url,
                ]
                proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
                m = re.search(r'<pre id="results">([\s\S]*?)</pre>', proc.stdout)
                if not m:
                    print("STDOUT:", proc.stdout[:1000])
                    print("STDERR:", proc.stderr[:1000])
                    raise RuntimeError("Could not extract #results from headless Chromium output.")
                raw_json = m.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
                data = json.loads(raw_json)
                for item in data["results"]:
                    tag = "PASS" if item["ok"] else "FAIL"
                    print(f"[{tag}] {item['name']} ({item['ms']} ms)")
                    if not item["ok"]:
                        print("      ", item.get("error", ""))
                if not data["ok"]:
                    raise SystemExit(1)
                print(f"\nKernel V8 suite: {data['passed']}/{data['passed'] + data['failed']} passed")

            # 2. Parse-check ALL extension JS files + built YT-Assistant.user.js in V8
            js_files = [
                "YT-Assistant/background.js",
                "YT-Assistant/options.js",
                "YT-Assistant/sidepanel.js",
                "YT-Assistant/content.js",
                "YT-Assistant/styles_catalog.js",
                "YT-Assistant/src/utils/themePointerTracker.js",
                "YT-Assistant/src/content/vocab-srs.js",
                "YT-Assistant/src/content/backup.js",
                "YT-Assistant/src/content/shadowing.js",
                "YT-Assistant/src/content/audio-engine.js",
                "YT-Assistant/src/content/audio-analyzer.js",
                "YT-Assistant/src/content/audio-ui.js",
                "YT-Assistant/src/content/mindmap.js",
                "YT-Assistant/src/content/playlist-live.js",
                "YT-Assistant/src/content/study-export.js",
                "YT-Assistant/src/adapters/universal-speed.js",
                "YT-Assistant/src/adapters/selection-ai.js",
                "YT-Assistant.user.js",
            ] + sorted(p.relative_to(ROOT).as_posix() for p in (EXT / "src" / "bg").glob("*.js"))

            syntax_html = ROOT / "tests" / "_syntax_check.html"
            try:
                syntax_html.write_text(
                    "<!doctype html><pre id='syn'>RUNNING</pre><script>(async()=>{"
                    f"const files={json.dumps(js_files)};"
                    "const out=[];"
                    "for(const f of files){"
                    "  const src=await (await fetch('/'+f)).text();"
                    "  try{ new Function(src); out.push({f,ok:true,bytes:src.length}); }"
                    "  catch(e){ out.push({f,ok:false,err:String(e)}); }"
                    "}"
                    "document.getElementById('syn').textContent=JSON.stringify({ok:out.every(x=>x.ok),out});"
                    "})();</script>",
                    encoding="utf-8",
                )
                with tempfile.TemporaryDirectory() as profile2:
                    cmd2 = [
                        browser,
                        "--headless=new",
                        "--disable-gpu",
                        "--no-first-run",
                        f"--user-data-dir={profile2}",
                        "--virtual-time-budget=5000",
                        "--dump-dom",
                        f"http://127.0.0.1:{port}/tests/_syntax_check.html",
                    ]
                    proc2 = subprocess.run(cmd2, capture_output=True, text=True, timeout=30)
                    m2 = re.search(r"<pre id=\"syn\">([\s\S]*?)</pre>", proc2.stdout)
                    assert m2, "Syntax check output missing"
                    sdata = json.loads(m2.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">"))
                    for row in sdata["out"]:
                        tag = "PASS" if row["ok"] else "FAIL"
                        print(f"[{tag}] V8 syntax: {row['f']} ({row.get('bytes', 0)} chars)")
                        if not row["ok"]:
                            print("      ", row["err"])
                    if not sdata["ok"]:
                        raise SystemExit(1)
            finally:
                if syntax_html.exists():
                    syntax_html.unlink()

            # 3. Runtime E2E smoke test: boot actual built YT-Assistant.user.js in simulated Tampermonkey sandbox!
            us_html = ROOT / "tests" / "_userscript_smoke.html"
            try:
                us_html.write_text(
                    """<!doctype html>
<html><head><meta charset="utf-8"><title>Demo - YouTube</title></head><body>
<pre id="usres">RUNNING</pre>
<script>
const __gmStore = new Map();
let __menuFn = null;
const __errors = [];
window.addEventListener("error", (e) => __errors.push(String(e.message || e)));
window.addEventListener("unhandledrejection", (e) => __errors.push(String(e.reason || e)));
window.GM_getValue = (k) => (__gmStore.has(k) ? __gmStore.get(k) : undefined);
window.GM_setValue = (k, v) => __gmStore.set(k, v);
window.GM_deleteValue = (k) => __gmStore.delete(k);
window.GM_listValues = () => [...__gmStore.keys()];
window.GM_addStyle = (css) => { const s = document.createElement("style"); s.textContent = css; document.head.append(s); };
window.GM_registerMenuCommand = (label, fn) => { __menuFn = fn; };
window.GM_xmlhttpRequest = (opts) => {
  setTimeout(() => opts.onload && opts.onload({ status: 200, responseHeaders: "content-type: application/json", responseText: "{}" }), 5);
  return { abort() {} };
};
</script>
<script src="/YT-Assistant.user.js"></script>
<script>
(async () => {
  await new Promise((r) => setTimeout(r, 150));
  const panelExists = !!document.getElementById("yta-panel");
  const menuRegistered = typeof __menuFn === "function";
  let modalExists = false;
  let diagKernelOk = false;
  if (menuRegistered) {
    __menuFn();
    modalExists = !!document.getElementById("yta-umodal");
    const buttons = [...document.querySelectorAll("#yta-umodal button")];
    const diagBtn = buttons.find((b) => b.textContent.trim() === "Diagnostika");
    if (diagBtn) {
      diagBtn.click();
      await new Promise((r) => setTimeout(r, 100));
      const outTxt = (document.getElementById("ytau-out") || {}).textContent || "";
      diagKernelOk = outTxt.includes('"kernelVersion": "2.3.0"') && outTxt.includes('"runtime": "userscript"');
    }
  }
  const ok = panelExists && menuRegistered && modalExists && diagKernelOk && __errors.length === 0;
  document.getElementById("usres").textContent = JSON.stringify({ ok, panelExists, menuRegistered, modalExists, diagKernelOk, errors: __errors });
})();
</script>
</body></html>""",
                    encoding="utf-8",
                )
                with tempfile.TemporaryDirectory() as profile3:
                    cmd3 = [
                        browser,
                        "--headless=new",
                        "--disable-gpu",
                        "--no-first-run",
                        f"--user-data-dir={profile3}",
                        "--virtual-time-budget=5000",
                        "--dump-dom",
                        f"http://127.0.0.1:{port}/tests/_userscript_smoke.html",
                    ]
                    proc3 = subprocess.run(cmd3, capture_output=True, text=True, timeout=30)
                    m3 = re.search(r'<pre id="usres">([\s\S]*?)</pre>', proc3.stdout)
                    assert m3, "Userscript smoke output missing"
                    udata = json.loads(m3.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">"))
                    tag = "PASS" if udata["ok"] else "FAIL"
                    print(f"[{tag}] Userscript E2E smoke: panel={udata['panelExists']} modal={udata['modalExists']} diagKernelV2={udata['diagKernelOk']} errors={udata['errors']}")
                    if not udata["ok"]:
                        raise SystemExit(1)
            finally:
                if us_html.exists():
                    us_html.unlink()
            # 4. DOM Controls, Speed HUD, Multi-Video & Shortcuts Regression Suite
            with tempfile.TemporaryDirectory() as profile4:
                cmd4 = [
                    browser,
                    "--headless=new",
                    "--disable-gpu",
                    "--no-first-run",
                    f"--user-data-dir={profile4}",
                    "--virtual-time-budget=8000",
                    "--dump-dom",
                    f"http://127.0.0.1:{port}/tests/controls.test.html",
                ]
                proc4 = subprocess.run(cmd4, capture_output=True, text=True, timeout=30)
                m4 = re.search(r'<pre id="ctlres">([\s\S]*?)</pre>', proc4.stdout)
                assert m4, "Controls regression test output missing"
                cdata = json.loads(m4.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">"))
                for item in cdata["results"]:
                    tag = "PASS" if item["ok"] else "FAIL"
                    print(f"[{tag}] {item['name']} ({item['ms']} ms)")
                    if not item["ok"]:
                        print("      ", item.get("error", ""))
                if not cdata["ok"]:
                    raise SystemExit(1)
                print(f"Controls V8 suite: {cdata['passed']}/{cdata['passed'] + cdata['failed']} passed")

            # 5. Universal HTML5 Video Speed & Loop Controller E2E Smoke (non-YouTube site)
            uni_html = ROOT / "tests" / "_unispeed_smoke.html"
            try:
                uni_html.write_text(
                    """<!doctype html>
<html><body style="margin:0"><video id="v" style="width:480px;height:270px;display:block"></video><input id="rng" type="range"><pre id="unires">RUNNING</pre>
<script>
const v = document.getElementById("v");
let r = 1, dr = 1, curT = 10, lp = false;
Object.defineProperty(v, "readyState", { value: 4 });
Object.defineProperty(v, "paused", { value: false });
Object.defineProperty(v, "duration", { value: 120 });
Object.defineProperty(v, "currentTime", { get: () => curT, set: (x) => { curT = Number(x); } });
Object.defineProperty(v, "loop", { get: () => lp, set: (x) => { lp = !!x; } });
Object.defineProperty(v, "playbackRate", { get: () => r, set: (x) => { r = Number(x); } });
Object.defineProperty(v, "defaultPlaybackRate", { get: () => dr, set: (x) => { dr = Number(x); } });
v.play = () => Promise.resolve();
</script>
<script src="/YT-Assistant/src/adapters/universal-speed.js"></script>
<script>
const host = document.getElementById("yta-uni-speed-host");
document.getElementById("rng").focus();
window.dispatchEvent(new KeyboardEvent("keydown", { code: "BracketRight", key: "]", bubbles: true, cancelable: true }));
const afterUp = v.playbackRate;
const afterDef = v.defaultPlaybackRate;

// Test Full Loop (∞)
const btns = [...host.shadowRoot.querySelectorAll("button.b")];
const btnFull = btns.find((b) => b.textContent === "∞");
const btnAb = btns.find((b) => b.textContent === "A–B");
btnFull.click();
const fullOn = v.loop === true && btnFull.classList.contains("on");
v.currentTime = 119.8;
v.dispatchEvent(new Event("timeupdate"));
const fullRewound = v.currentTime === 0;
v.currentTime = 120;
v.dispatchEvent(new Event("ended"));
const fullEndedRewound = v.currentTime === 0;

// Test A-B Segment Loop
v.currentTime = 20;
btnAb.click(); // set A = 20 (auto disables full loop)
v.currentTime = 35;
btnAb.click(); // set B = 35 & jump to 20
const abJumpedA = Math.abs(v.currentTime - 20) < 0.1 && v.loop === false;
v.currentTime = 35.2;
v.dispatchEvent(new Event("timeupdate"));
const abLooped = Math.abs(v.currentTime - 20) < 0.1;
btnAb.click(); // clear A-B
const abCleared = window.__ytaUniversalSpeed.getState().loopA === null;

const vis1 = window.__ytaUniversalSpeed.isVisible();
window.__ytaUniversalSpeed.toggle();
const vis2 = window.__ytaUniversalSpeed.isVisible();
const ok = !!host && !!host.shadowRoot && Math.abs(afterUp - 1.1) < 0.001 && Math.abs(afterDef - 1.1) < 0.001
  && fullOn && fullRewound && fullEndedRewound && abJumpedA && abLooped && abCleared
  && vis1 === true && vis2 === false;
document.getElementById("unires").textContent = JSON.stringify({ ok, afterUp, afterDef, fullOn, fullRewound, fullEndedRewound, abJumpedA, abLooped, abCleared, vis1, vis2 });
</script></body></html>""",
                    encoding="utf-8",
                )
                with tempfile.TemporaryDirectory() as profile5:
                    cmd5 = [
                        browser,
                        "--headless=new",
                        "--disable-gpu",
                        "--no-first-run",
                        f"--user-data-dir={profile5}",
                        "--virtual-time-budget=5000",
                        "--dump-dom",
                        f"http://127.0.0.1:{port}/tests/_unispeed_smoke.html",
                    ]
                    proc5 = subprocess.run(cmd5, capture_output=True, text=True, timeout=30)
                    m5 = re.search(r'<pre id="unires">([\s\S]*?)</pre>', proc5.stdout)
                    assert m5, "Universal speed smoke output missing"
                    undata = json.loads(m5.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">"))
                    tag = "PASS" if undata["ok"] else "FAIL"
                    print(f"[{tag}] Universal Video Speed & Loop E2E smoke: rate={undata['afterUp']} fullLoop={undata['fullOn']}/{undata['fullRewound']} abLoop={undata['abJumpedA']}/{undata['abLooped']} toggle={undata['vis1']}->{undata['vis2']}")
                    if not undata["ok"]:
                        raise SystemExit(1)
            finally:
                if uni_html.exists():
                    uni_html.unlink()

            # 5b. Cross-Site Selection Mini-AI Capsule E2E Smoke (Shadow DOM isolated)
            sel_html = ROOT / "tests" / "_selai_smoke.html"
            try:
                sel_html.write_text(
                    """<!doctype html>
<html><body><p id="p">Artificial intelligence advances rapidly.</p><pre id="selres">RUNNING</pre>
<script>
const sent = [];
window.chrome = { runtime: { sendMessage: (m) => { sent.push(m); return Promise.resolve({ ok: true }); } } };
</script>
<script src="/YT-Assistant/src/adapters/selection-ai.js"></script>
<script>
const host = document.getElementById("yta-sel-ai-host");
window.__ytaSelectionAi.showForText("Artificial intelligence advances rapidly.", 280, 140);
const visBefore = window.__ytaSelectionAi.isVisible();
const trBtn = host.shadowRoot.querySelector('button[data-act="translate"]');
trBtn.click();
const visAfter = window.__ytaSelectionAi.isVisible();
const dispatched = sent.length === 1 && sent[0].op === "supervisor.selectionAction" && sent[0].payload.action === "translate";
const off = window.__ytaSelectionAi.toggle() === false;
const ok = !!host && !!host.shadowRoot && visBefore && !visAfter && dispatched && off;
document.getElementById("selres").textContent = JSON.stringify({ ok, visBefore, visAfter, dispatched, off });
</script></body></html>""",
                    encoding="utf-8",
                )
                with tempfile.TemporaryDirectory() as profile5b:
                    cmd5b = [
                        browser,
                        "--headless=new",
                        "--disable-gpu",
                        "--no-first-run",
                        f"--user-data-dir={profile5b}",
                        "--virtual-time-budget=5000",
                        "--dump-dom",
                        f"http://127.0.0.1:{port}/tests/_selai_smoke.html",
                    ]
                    proc5b = subprocess.run(cmd5b, capture_output=True, text=True, timeout=30)
                    m5b = re.search(r'<pre id="selres">([\s\S]*?)</pre>', proc5b.stdout)
                    assert m5b, "Selection AI smoke output missing"
                    seld = json.loads(m5b.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">"))
                    tag = "PASS" if seld["ok"] else "FAIL"
                    print(f"[{tag}] Cross-Site Selection Mini-AI Capsule E2E smoke: vis={seld['visBefore']}->{seld['visAfter']} dispatched={seld['dispatched']} toggleOff={seld['off']}")
                    if not seld["ok"]:
                        raise SystemExit(1)
            finally:
                if sel_html.exists():
                    sel_html.unlink()

            # 6. Backup/Shadowing Unit Tests + Side Panel + Options Page V8 Suites
            with tempfile.TemporaryDirectory() as profile6:
                cmd6 = [
                    browser,
                    "--headless=new",
                    "--disable-gpu",
                    "--no-first-run",
                    f"--user-data-dir={profile6}",
                    "--virtual-time-budget=8000",
                    "--dump-dom",
                    f"http://127.0.0.1:{port}/tests/ui-suites.test.html",
                ]
                proc6 = subprocess.run(cmd6, capture_output=True, text=True, timeout=30)
                m6 = re.search(r'<pre id="uires">([\s\S]*?)</pre>', proc6.stdout)
                assert m6, "UI suites output missing"
                uidata = json.loads(m6.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">"))
                for item in uidata["results"]:
                    tag = "PASS" if item["ok"] else "FAIL"
                    print(f"[{tag}] {item['name']} ({item['ms']} ms)")
                    if not item["ok"]:
                        print("      ", item.get("error", ""))
                if not uidata["ok"]:
                    raise SystemExit(1)
                print(f"UI & Module V8 suite: {uidata['passed']}/{uidata['passed'] + uidata['failed']} passed")
        finally:
            httpd.shutdown()


if __name__ == "__main__":
    check_manifest_and_zip()
    browser = find_browser()
    print(f"Using browser V8 engine: {browser}")
    run_v8_suite(browser)
    print("\nALL CHECKS PASSED!")
