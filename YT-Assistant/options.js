const $ = (id) => document.getElementById(id);
const DEFAULT_MODEL = "gemini-3.8-flash";
const DEFAULT_FALLBACKS = "gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash, gemini-2.5-flash-lite";

function rpc(op, payload = {}) {
  return chrome.runtime.sendMessage({ v: 2, op, payload });
}

function flashStatus(text, ms = 2800) {
  $("status").textContent = text;
  setTimeout(() => {
    if ($("status").textContent === text) $("status").textContent = "";
  }, ms);
}

chrome.storage.local
  .get(["apiKey", "model", "fallbacks", "altBase", "altKey", "altModel"])
  .then((s) => {
    $("apiKey").value = s.apiKey || "";
    $("model").value = s.model && !s.model.startsWith("claude") ? s.model : DEFAULT_MODEL;
    $("fallbacks").value = s.fallbacks == null ? DEFAULT_FALLBACKS : s.fallbacks;
    $("altBase").value = s.altBase || "";
    $("altKey").value = s.altKey || "";
    $("altModel").value = s.altModel || "";
  });

function requestAltPermission() {
  const base = $("altBase").value.trim();
  if (!base) return Promise.resolve(true);
  try {
    const u = new URL(base);
    if (u.protocol !== "https:" && u.hostname !== "localhost" && u.hostname !== "127.0.0.1") {
      return Promise.resolve(false);
    }
    return chrome.permissions.request({ origins: [u.origin + "/*"] });
  } catch (_) {
    return Promise.resolve(false);
  }
}

const save = () =>
  chrome.storage.local.set({
    apiKey: $("apiKey").value.trim(),
    model: $("model").value.trim() || DEFAULT_MODEL,
    fallbacks: $("fallbacks").value.trim(),
    altBase: $("altBase").value.trim(),
    altKey: $("altKey").value.trim(),
    altModel: $("altModel").value.trim(),
    blocked: {},
  });

$("save").addEventListener("click", async () => {
  const perm = requestAltPermission();
  await save();
  const ok = await perm;
  flashStatus(ok ? "Saqlandi" : "Saqlandi, lekin provayder manziliga ruxsat berilmadi", 3500);
  refreshSupervisor();
});

$("test").addEventListener("click", async () => {
  const perm = requestAltPermission();
  await save();
  await perm;
  $("modelChips").replaceChildren();
  $("out").textContent = "Tekshirilmoqda...";
  const t0 = Date.now();
  let r;
  try {
    r = await chrome.runtime.sendMessage({
      type: "ask",
      system: "Qisqa javob ber.",
      messages: [{ role: "user", content: "Faqat 'tayyor' deb yoz." }],
      search: false,
      maxOut: 64,
      eco: false,
    });
  } catch (e) {
    r = { error: String(e.message) };
  }
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  $("out").textContent =
    r && r.text
      ? `OK (${sec} s)\nModel: ${r.model}\nJavob: ${r.text}`
      : `XATO (${sec} s)\nModel: ${(r && r.model) || "-"}\n${(r && r.error) || "javob yo'q"}`;
});

$("models").addEventListener("click", async () => {
  await save();
  $("modelChips").replaceChildren();
  $("out").textContent = "So'ralmoqda...";
  let r;
  try {
    r = await chrome.runtime.sendMessage({ type: "list-models" });
  } catch (e) {
    r = { error: String(e.message) };
  }
  if (r && r.models) {
    $("out").textContent = `Hisobingizda ${r.models.length} ta chat modeli topildi (bosib asosiy model sifatida tanlang, Shift+bosish — zaxiraga qo'shadi):`;
    const chips = $("modelChips");
    r.models.forEach((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mchip";
      b.textContent = m;
      b.title = "Bosish: asosiy model · Shift+bosish: zaxiraga qo'shish";
      b.onclick = (e) => {
        if (e.shiftKey) {
          const list = $("fallbacks").value.split(",").map((s) => s.trim()).filter(Boolean);
          if (!list.includes(m)) list.push(m);
          $("fallbacks").value = list.join(", ");
        } else {
          $("model").value = m;
        }
        save();
        flashStatus(e.shiftKey ? `Zaxiraga qo'shildi: ${m}` : `Tanlandi: ${m}`);
      };
      chips.append(b);
    });
  } else {
    $("out").textContent = "XATO: " + ((r && r.error) || "javob yo'q");
  }
});

  const setPreset = (base, model, hint) => {
    $("altBase").value = base;
    $("altModel").value = model;
    flashStatus(hint, 4000);
  };
  $("presetGroq").addEventListener("click", () => setPreset("https://api.groq.com/openai/v1", "llama-3.3-70b-versatile", "Groq tanlandi — console.groq.com/keys dan bepul kalit kiriting va Saqlash bosing"));
  $("presetOr").addEventListener("click", () => setPreset("https://openrouter.ai/api/v1", "google/gemma-3-27b-it:free", "OpenRouter tanlandi — openrouter.ai/keys dan kalit kiriting va Saqlash bosing"));
  $("presetOllama").addEventListener("click", () => setPreset("http://localhost:11434/v1", "qwen2.5:7b", "Lokal Ollama tanlandi — API kalit shart emas, Saqlash bosing"));
  $("resetCooldowns").addEventListener("click", async () => {
    const r = await rpc("ai.resetCooldowns");
    flashStatus(r && r.ok ? "Barcha model limit bloklari tozalandi" : "Xato");
    refreshSupervisor();
  });

// ---- Backend Kernel v2: Health, Optional Browser-Wide Permissions, Policy Rules ----
const OPTIONAL_CAP_SPECS = [
  { key: "tabs", label: "Tablar nazorati (tabs)", desc: "Barcha ochiq tablar, URL va faol tab holatini kuzatish/boshqarish", req: { permissions: ["tabs"] } },
  { key: "scripting", label: "Saytlarga adapter kiritish (scripting)", desc: "YouTube'dan tashqari saytlarga kerak paytda skript ulash", req: { permissions: ["scripting"] } },
  { key: "webNavigation", label: "Navigatsiya kuzatuvi (webNavigation)", desc: "SPA va sahifa o'tishlarini tez aniqlash", req: { permissions: ["webNavigation"] } },
  { key: "contextMenus", label: "Kontekst menyu (contextMenus)", desc: "O'ng tugma menyusida tezkor AI amallari", req: { permissions: ["contextMenus"] } },
  { key: "allHttps", label: "Barcha HTTPS saytlar (https://*/*)", desc: "Brauzer bo'ylab istalgan HTTPS sahifa bilan ishlash", req: { origins: ["https://*/*"] } },
];

async function refreshSupervisor() {
  try {
    const [hRes, capRes, polRes, stRes] = await Promise.all([
      rpc("core.health"),
      rpc("core.capabilities"),
      rpc("policy.get"),
      rpc("storage.stats"),
    ]);

    if (hRes && hRes.ok && hRes.data) {
      const h = hRes.data;
      $("hKernel").textContent = `${h.ok ? "OK" : "XATO"} · v${h.kernelVersion} (${h.runtime})`;
      const ts = h.services && h.services.tabs;
      $("hTabs").textContent = ts
        ? `${ts.mode === "active-browser-wide" ? "Faol (barcha tab)" : "Passiv"} · ${ts.trackedTabs} tab`
        : "-";
      const aiS = h.services && h.services.ai;
      const provNames = aiS && Array.isArray(aiS.providers) ? aiS.providers.join(", ") : "-";
      const cd = aiS && Array.isArray(aiS.activeCooldowns) && aiS.activeCooldowns.length ? ` · ${aiS.activeCooldowns.length} blok` : "";
      $("hAi").textContent = aiS ? `${provNames} (${aiS.concurrency.active}/${aiS.concurrency.maxConcurrent})${cd}` : "-";
    }

    if (stRes && stRes.ok && stRes.data) {
      const s = stRes.data;
      const kb = (s.totalBytes / 1024).toFixed(1);
      $("hStorage").textContent = `v${s.schemaVersion} · ${kb} KB (${s.sessionBackedByChrome ? "session+" : "ram"})`;
      const cc = s.buckets && s.buckets.contentCache;
      $("cacheInfo").textContent = cc
        ? `Saqlangan xulosa/tahlil/tarjimalar: ${cc.keys} ta (~${(cc.bytes / 1024).toFixed(1)} KB)`
        : `Jami: ${s.totalKeys} ta (~${kb} KB)`;
    }

    if (capRes && capRes.ok && capRes.data) {
      renderPermissions(capRes.data.capabilities || {});
    }

    if (polRes && polRes.ok && polRes.data) {
      renderPolicy(polRes.data);
    }
  } catch (e) {
    $("hKernel").textContent = "Ulanib bo'lmadi";
  }
}

function renderPermissions(caps) {
  const box = $("permList");
  box.replaceChildren();
  OPTIONAL_CAP_SPECS.forEach((sp) => {
    const granted = !!caps[sp.key];
    const row = document.createElement("div");
    row.className = "perm-item";

    const left = document.createElement("div");
    const title = document.createElement("div");
    title.style.fontWeight = "600";
    title.textContent = sp.label;
    const sub = document.createElement("small");
    sub.style.marginTop = "2px";
    sub.textContent = sp.desc;
    left.append(title, sub);

    const right = document.createElement("div");
    right.style.cssText = "display:flex;align-items:center;gap:8px;flex:none;";
    const badge = document.createElement("span");
    badge.className = "perm-badge" + (granted ? " on" : "");
    badge.textContent = granted ? "YOQILGAN" : "O'CHIQ";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = (granted ? "ghost" : "") + " sm";
    btn.textContent = granted ? "O'chirish" : "Ruxsat berish";
    btn.onclick = async () => {
      try {
        if (granted) {
          await chrome.permissions.remove(sp.req);
          flashStatus(`O'chirildi: ${sp.key}`);
        } else {
          const ok = await chrome.permissions.request(sp.req);
          flashStatus(ok ? `Ruxsat berildi: ${sp.key}` : "Ruxsat rad etildi");
        }
      } catch (err) {
        flashStatus("Xato: " + String(err && err.message ? err.message : err), 4000);
      }
      refreshSupervisor();
    };
    right.append(badge, btn);
    row.append(left, right);
    box.append(row);
  });
}

function renderPolicy(pol) {
  $("policyMode").value = pol.globalMode || "standard";
  $("protectSensitive").checked = pol.protectSensitiveSites !== false;
  const list = $("ruleList");
  list.replaceChildren();
  const entries = Object.entries(pol.rules || {});
  if (!entries.length) {
    const empty = document.createElement("small");
    empty.textContent = "Hozircha maxsus domen qoidalari yo'q.";
    list.append(empty);
    return;
  }
  entries.forEach(([host, cfg]) => {
    const row = document.createElement("div");
    row.className = "rule-row";
    const lbl = document.createElement("span");
    lbl.textContent = `${host} — ${cfg.access}`;
    const del = document.createElement("button");
    del.type = "button";
    del.className = "danger sm";
    del.textContent = "O'chirish";
    del.onclick = async () => {
      const r = await rpc("policy.setRule", { host, access: null });
      if (r && r.ok) renderPolicy(r.data);
    };
    row.append(lbl, del);
    list.append(row);
  });
}

$("refreshHealth").addEventListener("click", () => {
  refreshSupervisor();
  flashStatus("Yangilandi");
});

$("downloadDiag").addEventListener("click", async () => {
  const r = await rpc("core.diagnostics");
  if (!r || !r.ok) {
    $("out").textContent = "Diagnostika xatosi: " + ((r && r.error && r.error.message) || "noma'lum");
    return;
  }
  const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "yt-assistant-diagnostics.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  flashStatus("Diagnostika yuklandi (kalitlarsiz)");
});

$("policyMode").addEventListener("change", async (e) => {
  const r = await rpc("policy.setGlobalMode", { mode: e.target.value });
  if (r && r.ok) flashStatus("Siyosat rejimi saqlandi");
});

$("protectSensitive").addEventListener("change", async (e) => {
  const r = await rpc("policy.setProtectSensitive", { enabled: e.target.checked });
  if (r && r.ok) flashStatus("Himoya sozlamasi saqlandi");
});

$("addRule").addEventListener("click", async () => {
  const host = $("ruleHost").value.trim();
  const access = $("ruleAccess").value;
  if (!host) return;
  const r = await rpc("policy.setRule", { host, access });
  if (r && r.ok) {
    $("ruleHost").value = "";
    renderPolicy(r.data);
    flashStatus(`Qoida qo'shildi: ${host}`);
  } else {
    $("out").textContent = "Qoida xatosi: " + ((r && r.error && r.error.message) || "noto'g'ri domen");
  }
});

// ---- Kesh va Eksport/Import (Backend StorageEngine orqali) ----
$("clearCache").addEventListener("click", async () => {
  const r = await rpc("storage.clearCache");
  if (r && r.ok) flashStatus(`Kesh tozalandi (${r.data.removedLocal} ta)`);
  refreshSupervisor();
});

$("exportCfg").addEventListener("click", async () => {
  const r = await rpc("storage.export");
  if (!r || !r.ok) return;
  const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "yt-assistant-settings.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  flashStatus("Eksport qilindi");
});

$("importCfg").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const r = await rpc("storage.import", { data: parsed });
    if (!r || !r.ok) throw new Error((r && r.error && r.error.message) || "Import xatosi");
    const s = await chrome.storage.local.get(["model", "fallbacks", "altBase", "altModel"]);
    if (s.model) $("model").value = s.model;
    if (s.fallbacks != null) $("fallbacks").value = s.fallbacks;
    if (s.altBase != null) $("altBase").value = s.altBase;
    if (s.altModel != null) $("altModel").value = s.altModel;
    flashStatus(`Import qilindi (${r.data.importedKeys} ta sozlama)`, 3500);
    refreshSupervisor();
  } catch (err) {
    $("out").textContent = "Import xatosi: " + (err && err.message ? err.message : String(err));
  }
});

// ---- Versiyani GitHub'dan tekshirish ----
let latestUpdInfo = null;
const curVer = (chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "7.2.0";
$("updInfo").textContent = `Joriy versiya: v${curVer}`;
$("doUpd").addEventListener("click", () => {
  if (latestUpdInfo && latestUpdInfo.zipUrl) window.open(latestUpdInfo.zipUrl, "_blank", "noopener");
});
$("checkUpd").addEventListener("click", async () => {
  $("updInfo").textContent = "Tekshirilmoqda…";
  $("updNotes").textContent = "";
  $("doUpd").style.display = "none";
  try {
    const r = await chrome.runtime.sendMessage({ type: "check-update", force: true });
    if (!r || !r.ok) {
      $("updInfo").textContent =
        r && r.error === "repo_private"
          ? "GitHub repo yopiq (private) — uni Public qiling"
          : "Yangilanishni tekshirib bo'lmadi";
      return;
    }
    latestUpdInfo = r;
    if (r.hasUpdate) {
      $("updInfo").textContent = `Yangi versiya mavjud: v${r.current} → v${r.latest}`;
      $("updNotes").textContent = r.notes || "";
      $("doUpd").style.display = "";
    } else {
      $("updInfo").textContent = `Eng so'nggi versiya o'rnatilgan (v${r.current})`;
    }
  } catch (err) {
    $("updInfo").textContent = "Xato: " + String(err.message || err);
  }
});

refreshSupervisor();
