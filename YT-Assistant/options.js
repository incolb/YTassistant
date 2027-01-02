const $ = (id) => document.getElementById(id);
const DEFAULT_MODEL = "gemini-4-hydrogen";
const DEFAULT_FALLBACKS = "gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-2.5-flash-lite";
let altProviders = [];

const STYLE_ALIASES = {
  glass: "glassmorphism",
  minimal: "modern-minimalism",
  soft: "neumorphism",
  bento: "bento-grid",
  hud: "futuristic-hud",
  retro: "industrial-retro",
  editorial: "monochrome-editorial",
  fluent: "fluent-2",
  spatial: "spatial-glass",
  cad: "cad-engineering",
  telemetry: "scientific-telemetry",
  shadcn: "shadcn-ui",
  aurora: "aurora-gradient",
};
const NAMED_ACCENTS = {
  purple: "#8b5cf6",
  blue: "#3b82f6",
  green: "#10b981",
  orange: "#f97316",
  pink: "#ec4899",
  red: "#ef4444",
  teal: "#14b8a6",
  amber: "#f59e0b",
};
function contrastFg(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.42 ? "#09090b" : "#ffffff";
}
let uiLang = "uz";
const OPT_UI = {
  ru: {
    save: "Сохранить", test: "Проверить", models: "Модели Gemini", resetCd: "Сбросить лимиты",
    addPool: "+ В пул", altModels: "Модели провайдера", refreshHealth: "Обновить статус",
    downloadDiag: "Диагностика (.json)", addRule: "Добавить", checkUpd: "Проверить", doUpd: "Обновить",
    cloudSave: "Сохранить Token/ID", cloudClear: "Удалить токен", cloudPush: "☁ В облако (Push)",
    cloudPull: "⬇ Из облака (Merge)", clearCache: "Очистить кэш", exportCfg: "Полный экспорт (.json)",
    importCfg: "Импорт (.json)", autoSync: "Автосинхронизация в облако (каждые 60 мин GitHub Gist Push)",
  },
  en: {
    save: "Save", test: "Test", models: "Gemini models", resetCd: "Reset cooldowns",
    addPool: "+ Add to pool", altModels: "Provider models", refreshHealth: "Refresh status",
    downloadDiag: "Diagnostics (.json)", addRule: "Add", checkUpd: "Check", doUpd: "Update",
    cloudSave: "Save Token/ID", cloudClear: "Clear token", cloudPush: "☁ Push to cloud",
    cloudPull: "⬇ Pull from cloud", clearCache: "Clear cache", exportCfg: "Full export (.json)",
    importCfg: "Import (.json)", autoSync: "Auto cloud sync (GitHub Gist Push every 60 min)",
  },
};
function applyOptLang(lang) {
  uiLang = lang || "uz";
  document.documentElement.lang = uiLang;
  const d = OPT_UI[uiLang];
  if (!d) return;
  const map = {
    save: d.save, test: d.test, models: d.models, resetCooldowns: d.resetCd,
    addPoolBtn: d.addPool, altModelsBtn: d.altModels, refreshHealth: d.refreshHealth,
    downloadDiag: d.downloadDiag, addRule: d.addRule, checkUpd: d.checkUpd, doUpd: d.doUpd,
    cloudSave: d.cloudSave, cloudClearToken: d.cloudClear, cloudPush: d.cloudPush,
    cloudPull: d.cloudPull, clearCache: d.clearCache, exportCfg: d.exportCfg,
    importCfg: d.importCfg, lblCloudAutoSync: d.autoSync,
  };
  Object.entries(map).forEach(([id, txt]) => { if ($(id)) $(id).textContent = txt; });
}
function applySyncedTheme(s = {}) {
  const rawStyle = (s.appearance && s.appearance.presetId) || s.uiStyle || "fluent-2";
  const styleId = STYLE_ALIASES[rawStyle] || rawStyle;
  const rawTheme = s.theme || "auto";
  const sysDark = typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const mode = rawTheme === "light" || rawTheme === "dark" ? rawTheme : (sysDark ? "dark" : "light");
  document.documentElement.dataset.style = styleId;
  document.documentElement.dataset.mode = mode;
  const accHex = (s.accent && /^#[0-9a-f]{6}$/i.test(s.accent)) ? s.accent : (NAMED_ACCENTS[s.accent] || "");
  if (accHex) {
    document.documentElement.style.setProperty("--accent", accHex);
    document.documentElement.style.setProperty("--accent-fg", contrastFg(accHex));
  } else {
    document.documentElement.style.removeProperty("--accent");
    document.documentElement.style.removeProperty("--accent-fg");
  }
  if (s.uiLang) applyOptLang(s.uiLang);
}
chrome.storage.local.get(["uiLang", "uiStyle", "appearance", "theme", "accent"]).then((s) => applySyncedTheme(s || {})).catch(() => {});
if (chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === "local" && (ch.uiLang || ch.uiStyle || ch.appearance || ch.theme || ch.accent)) {
      chrome.storage.local.get(["uiLang", "uiStyle", "appearance", "theme", "accent"]).then((s) => applySyncedTheme(s || {})).catch(() => {});
    }
  });
}

function rpc(op, payload = {}) {
  return chrome.runtime.sendMessage({ v: 2, op, payload });
}

function flashStatus(text, ms = 2800) {
  $("status").textContent = text;
  setTimeout(() => {
    if ($("status").textContent === text) $("status").textContent = "";
  }, ms);
}

function hostBadge(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (h.includes("nvidia")) return "NVIDIA";
    if (h.includes("groq")) return "Groq";
    if (h.includes("openrouter")) return "OpenRouter";
    if (h === "localhost" || h === "127.0.0.1") return "Ollama";
    return h.split(".")[0] || "Alt";
  } catch (_) {
    return "Alt";
  }
}

function renderPoolList() {
  const box = $("poolList");
  if (!box) return;
  box.replaceChildren();
  if (!altProviders.length) {
    const empty = document.createElement("small");
    empty.textContent = "Qo'shimcha havza bo'sh (yuqoridagi asosiy tashqi provayder + istasangiz yana 1–5 ta bepul provayder qo'shishingiz mumkin).";
    box.append(empty);
    return;
  }
  altProviders.forEach((p, idx) => {
    const row = document.createElement("div");
    row.className = "rule-row";
    const lbl = document.createElement("span");
    lbl.textContent = `#${idx + 1} [${p.label || hostBadge(p.base)}] ${p.model}`;
    const acts = document.createElement("div");
    acts.style.cssText = "display:flex;gap:6px;flex:none;";
    if (idx > 0) {
      const up = document.createElement("button");
      up.type = "button";
      up.className = "ghost sm";
      up.textContent = "↑";
      up.title = "Yuqoriga (ustuvorroq)";
      up.onclick = async () => {
        const tmp = altProviders[idx - 1];
        altProviders[idx - 1] = altProviders[idx];
        altProviders[idx] = tmp;
        renderPoolList();
        await save();
        flashStatus("Tartib saqlandi");
      };
      acts.append(up);
    }
    const del = document.createElement("button");
    del.type = "button";
    del.className = "danger sm";
    del.textContent = "O'chirish";
    del.onclick = async () => {
      altProviders.splice(idx, 1);
      renderPoolList();
      await save();
      flashStatus("Havzadan olib tashlandi");
    };
    acts.append(del);
    row.append(lbl, acts);
    box.append(row);
  });
}

chrome.storage.local
  .get(["apiKey", "model", "fallbacks", "altBase", "altKey", "altModel", "altProviders", "primaryEngine"])
  .then((s) => {
    $("apiKey").value = s.apiKey || "";
    $("model").value = s.model && !s.model.startsWith("claude") ? s.model : DEFAULT_MODEL;
    $("fallbacks").value = s.fallbacks == null ? DEFAULT_FALLBACKS : s.fallbacks;
    $("altBase").value = s.altBase || "";
    $("altKey").value = s.altKey || "";
    $("altModel").value = s.altModel || "";
    $("primaryEngine").value = s.primaryEngine === "alt" ? "alt" : "gemini";
    altProviders = Array.isArray(s.altProviders) ? s.altProviders.slice(0, 5) : [];
    renderPoolList();
  });

function normalizeOriginPattern(raw) {
  try {
    const u = new URL(raw);
    const isLocal = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (u.protocol === "https:" || (u.protocol === "http:" && isLocal)) {
      // Chrome match patterns disallow explicit ports (e.g., http://localhost:11434/* throws!)
      return `${u.protocol}//${u.hostname}/*`;
    }
  } catch (_) {}
  return null;
}

function collectAltOrigins() {
  const urls = [$("altBase").value.trim(), ...altProviders.map((p) => p && p.base)].filter(Boolean);
  const origins = [];
  for (const raw of urls) {
    const pat = normalizeOriginPattern(raw);
    if (pat && !origins.includes(pat)) origins.push(pat);
  }
  return origins;
}

async function requestAltPermission(singleUrl) {
  const origins = singleUrl
    ? (() => {
        const pat = normalizeOriginPattern(singleUrl);
        return pat ? [pat] : [];
      })()
    : collectAltOrigins();
  if (!origins.length) return true;
  try {
    return await chrome.permissions.request({ origins });
  } catch (_) {
    return false;
  }
}

const save = () =>
  chrome.storage.local.set({
    apiKey: $("apiKey").value.trim(),
    model: $("model").value.trim() || DEFAULT_MODEL,
    fallbacks: $("fallbacks").value.trim(),
    primaryEngine: $("primaryEngine").value === "alt" ? "alt" : "gemini",
    altBase: $("altBase").value.trim(),
    altKey: $("altKey").value.trim(),
    altModel: $("altModel").value.trim(),
    altProviders,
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
  const provTag = r && r.providerLabel ? `[${r.providerLabel}] ` : "";
  $("out").textContent =
    r && r.text
      ? `OK (${sec} s)\nModel: ${provTag}${r.model}\nJavob: ${r.text}`
      : `XATO (${sec} s)\nModel: ${provTag}${(r && r.model) || "-"}\n${(r && r.error) || "javob yo'q"}`;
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

  const setPreset = (base, model, hint, quickModels = []) => {
    $("altBase").value = base;
    $("altModel").value = model;
    const qc = $("altQuickChips");
    if (qc) {
      qc.replaceChildren();
      quickModels.forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mchip";
        b.textContent = m;
        b.onclick = () => {
          $("altModel").value = m;
          flashStatus(`Model tanlandi: ${m}`);
        };
        qc.append(b);
      });
    }
    flashStatus(hint, 4800);
  };
  $("presetNvidia").addEventListener("click", () =>
    setPreset(
      "https://integrate.api.nvidia.com/v1",
      "deepseek-ai/deepseek-v4-flash",
      "NVIDIA NIM tanlandi (40 RPM, kartasiz!) — build.nvidia.com dan bepul nvapi-... kalit oling",
      [
        "deepseek-ai/deepseek-v4-flash",
        "deepseek-ai/deepseek-v4-pro",
        "qwen/qwen3.5-397b-a17b",
        "qwen/qwen4-35b-a3b",
        "meta/llama-3.3-70b-instruct",
      ]
    )
  );
  $("presetGroq").addEventListener("click", () =>
    setPreset(
      "https://api.groq.com/openai/v1",
      "openai/gpt-oss-120b",
      "Groq tanlandi (kartasiz, yashin tez!) — console.groq.com/keys dan bepul gsk_... kalit kiriting",
      ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"]
    )
  );
  $("presetOr").addEventListener("click", () =>
    setPreset(
      "https://openrouter.ai/api/v1",
      "openrouter/free",
      "OpenRouter Free tanlandi (kartasiz!) — openrouter.ai/keys dan kalit kiriting va Saqlash bosing",
      ["openrouter/free"]
    )
  );
  $("presetOllama").addEventListener("click", () =>
    setPreset(
      "http://localhost:11434/v1",
      "qwen3:8b",
      "Lokal Ollama tanlandi — API kalit shart emas, Saqlash bosing",
      ["qwen3:8b", "qwen2.5:14b", "gemma3:12b", "deepseek-r1:8b"]
    )
  );
  $("addPoolBtn").addEventListener("click", async () => {
    const base = $("altBase").value.trim().replace(/\/+$/, "");
    const key = $("altKey").value.trim();
    const model = $("altModel").value.trim();
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(base);
    if (!base || !model || (!key && !isLocal)) {
      flashStatus("Avval Base URL, API kalit va Model nomini kiriting", 3800);
      return;
    }
    if (altProviders.length >= 5) {
      flashStatus("Havzada ko'pi bilan 5 ta qo'shimcha provayder saqlanadi", 3500);
      return;
    }
    const perm = requestAltPermission(base);
    const id = "p" + Date.now().toString(36);
    altProviders.push({ id, label: hostBadge(base), base, key, model, enabled: true });
    // Clear single-slot fields so the newly pooled provider isn't duplicated as Slot 0
    $("altBase").value = "";
    $("altKey").value = "";
    $("altModel").value = "";
    if ($("altQuickChips")) $("altQuickChips").replaceChildren();
    renderPoolList();
    await save();
    const ok = await perm;
    flashStatus(ok ? `Havzaga qo'shildi: ${hostBadge(base)} (${model})` : "Qo'shildi, lekin ruxsat rad etildi", 4000);
    refreshSupervisor();
  });
  $("altModelsBtn").addEventListener("click", async () => {
    const base = $("altBase").value.trim();
    const key = $("altKey").value.trim();
    if (!base) {
      flashStatus("Avval Base URL tanlang yoki kiriting");
      return;
    }
    const permOk = await requestAltPermission(base);
    if (!permOk) {
      $("out").textContent = "Ruxsat berilmadi: " + base;
      return;
    }
    $("modelChips").replaceChildren();
    $("out").textContent = "Provayder modellari yuklanmoqda…";
    const r = await rpc("ai.listAltModels", { base, key });
    const data = r && r.ok ? r.data : null;
    if (data && Array.isArray(data.models) && data.models.length) {
      $("out").textContent = `${hostBadge(base)} da ${data.models.length} ta model topildi (bosib tanlang):`;
      const chips = $("modelChips");
      data.models.forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mchip";
        b.textContent = m;
        b.onclick = () => {
          $("altModel").value = m;
          flashStatus(`Model tanlandi: ${m}`);
        };
        chips.append(b);
      });
    } else {
      $("out").textContent = "XATO: " + ((data && data.error) || (r && r.error && r.error.message) || "modellar topilmadi");
    }
  });
  $("resetCooldowns").addEventListener("click", async () => {
    const r = await rpc("ai.resetCooldowns");
    flashStatus(r && r.ok ? "Barcha model limit bloklari tozalandi" : "Xato");
    refreshSupervisor();
  });

// ---- Backend Kernel v2: Health, Optional Browser-Wide Permissions, Policy Rules ----
const OPTIONAL_CAP_SPECS = [
  { key: "tabs", label: "Barcha tablar nazorati (tabs)", desc: "Barcha ochiq tablar ro'yxati, dublikat tozalash va ko'p-tab AI taqqoslash", req: { permissions: ["tabs"] } },
  { key: "webNavigation", label: "Navigatsiya kuzatuvi (webNavigation)", desc: "SPA va sahifa o'tishlarini tez aniqlash", req: { permissions: ["webNavigation"] } },
  { key: "allHttps", label: "Barcha HTTPS saytlar (https://*/*)", desc: "Brauzer bo'ylab istalgan HTTPS sahifani Yon Panelda o'qish va video tezlik pultini yoqish", req: { origins: ["https://*/*"] } },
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
      const bkBox = $("bkSummary");
      if (bkBox && s.buckets) {
        bkBox.replaceChildren();
        const addP = (txt) => {
          const sp = document.createElement("span");
          sp.className = "bk-pill";
          sp.textContent = txt;
          bkBox.append(sp);
        };
        addP(`Sozlamalar: ${(s.buckets.settings && s.buckets.settings.keys) || 0}`);
        addP(`Kutubxona: ${(s.buckets.library && s.buckets.library.keys) || 0}`);
        addP(`Kesh: ${(cc && cc.keys) || 0}`);
      }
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
  a.download = `yt-assistant-backup-v${curVer}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  const sm = r.data && r.data.summary;
  flashStatus(sm ? `Eksport qilindi (${sm.settingsCount} sozlama · ${sm.loopsCount} loop)` : "Eksport qilindi");
});

async function hydrateSettingsFromStorage() {
  try {
    const s = await chrome.storage.local.get([
      "model", "fallbacks", "altBase", "altModel", "altProviders", "primaryEngine",
      "uiLang", "uiStyle", "appearance", "theme", "accent",
    ]);
    if (s.model) $("model").value = s.model;
    if (s.fallbacks != null) $("fallbacks").value = s.fallbacks;
    if (s.altBase != null) $("altBase").value = s.altBase;
    if (s.altModel != null) $("altModel").value = s.altModel;
    if (s.primaryEngine) $("primaryEngine").value = s.primaryEngine === "alt" ? "alt" : "gemini";
    if (Array.isArray(s.altProviders)) {
      altProviders = s.altProviders.slice(0, 5);
      renderPoolList();
    }
    applySyncedTheme(s || {});
  } catch (_) {}
}

$("importCfg").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const mode = $("importMode") ? $("importMode").value : "merge";
    const r = await rpc("storage.import", { data: parsed, mode });
    if (!r || !r.ok) throw new Error((r && r.error && r.error.message) || "Import xatosi");
    await hydrateSettingsFromStorage();
    flashStatus(`Import qilindi (${r.data.importedKeys} ta kalit · ${r.data.mode || mode})`, 3500);
    refreshSupervisor();
    refreshCloudSync();
  } catch (err) {
    $("out").textContent = "Import xatosi: " + (err && err.message ? err.message : String(err));
  }
});

// ---- Bulut Sinxronlash (GitHub Gist + Chrome Sync) ----
async function refreshCloudSync() {
  if (!$("cloudStatus")) return;
  try {
    const r = await rpc("cloud.status");
    if (!r || !r.ok || !r.data) return;
    const st = r.data;
    if ($("cloudGistId") && !$("cloudGistId").value && st.gistId) $("cloudGistId").value = st.gistId;
    if ($("cloudAutoSync")) $("cloudAutoSync").checked = !!st.autoSync;
    if ($("cloudClearToken")) $("cloudClearToken").style.display = st.hasToken ? "" : "none";
    const parts = [];
    parts.push(st.configured ? "Token ulangan" : "Token kiritilmagan");
    if (st.autoSync) parts.push("Auto-60m");
    if (st.gistId) parts.push(`Gist: ${st.gistId.slice(0, 10)}…`);
    if (st.lastPushAt) parts.push(`Push: ${new Date(st.lastPushAt).toLocaleString()}`);
    if (st.lastPullAt) parts.push(`Pull: ${new Date(st.lastPullAt).toLocaleString()}`);
    $("cloudStatus").textContent = parts.join(" · ");
    const lnk = $("cloudGistLink");
    if (lnk) {
      if (st.gistUrl) { lnk.href = st.gistUrl; lnk.style.display = ""; }
      else lnk.style.display = "none";
    }
  } catch (_) {}
}
if ($("cloudAutoSync")) {
  $("cloudAutoSync").addEventListener("change", async (e) => {
    const r = await rpc("cloud.configure", { autoSync: !!e.target.checked });
    if (r && r.ok) {
      flashStatus(e.target.checked ? "Avto-sinxronlash yoqildi (har 60 daq)" : "Avto-sinxronlash o'chirildi");
      refreshCloudSync();
    } else {
      $("out").textContent = "Cloud Sync xatosi: " + ((r && r.error && r.error.message) || "xato");
    }
  });
}
if ($("cloudClearToken")) {
  $("cloudClearToken").addEventListener("click", async () => {
    const r = await rpc("cloud.configure", { token: "" });
    if (r && r.ok) {
      $("cloudToken").value = "";
      flashStatus("GitHub token o'chirildi");
      refreshCloudSync();
    }
  });
}
if ($("cloudSave")) {
  $("cloudSave").addEventListener("click", async () => {
    const payload = { gistId: $("cloudGistId").value.trim() };
    const tok = $("cloudToken").value.trim();
    if (tok) payload.token = tok;
    if ($("cloudAutoSync")) payload.autoSync = !!$("cloudAutoSync").checked;
    const r = await rpc("cloud.configure", payload);
    if (r && r.ok) {
      $("cloudToken").value = "";
      flashStatus("Bulut sozlamalari saqlandi");
      refreshCloudSync();
    } else {
      $("out").textContent = "Cloud Sync xatosi: " + ((r && r.error && r.error.message) || "xato");
    }
  });
}
if ($("cloudPush")) {
  $("cloudPush").addEventListener("click", async () => {
    const tok = $("cloudToken").value.trim();
    const gid = $("cloudGistId").value.trim();
    if (tok || gid) await rpc("cloud.configure", { ...(tok ? { token: tok } : {}), gistId: gid });
    $("cloudToken").value = "";
    $("out").textContent = "GitHub Gist ga yuklanmoqda…";
    const r = await rpc("cloud.push");
    if (r && r.ok && r.data) {
      if ($("cloudGistId") && r.data.gistId) $("cloudGistId").value = r.data.gistId;
      $("out").textContent = `OK — Shaxsiy Gist yangilandi (${r.data.gistId}). API kalitlar kiritilmadi.`;
      flashStatus("Bulutga yuklandi!");
      refreshCloudSync();
    } else {
      $("out").textContent = "Push xatosi: " + ((r && r.error && r.error.message) || "xato");
    }
  });
}
if ($("cloudPull")) {
  $("cloudPull").addEventListener("click", async () => {
    const tok = $("cloudToken").value.trim();
    const gid = $("cloudGistId").value.trim();
    if (tok || gid) await rpc("cloud.configure", { ...(tok ? { token: tok } : {}), gistId: gid });
    $("cloudToken").value = "";
    const mode = $("importMode") ? $("importMode").value : "merge";
    $("out").textContent = "GitHub Gist dan yuklanmoqda…";
    const r = await rpc("cloud.pull", { mode, gistId: gid || undefined });
    if (r && r.ok && r.data) {
      await hydrateSettingsFromStorage();
      $("out").textContent = `OK — ${r.data.importedKeys} ta kalit birlashtirildi (${r.data.mode}).`;
      flashStatus("Bulutdan yuklandi!");
      refreshCloudSync();
      refreshSupervisor();
    } else {
      $("out").textContent = "Pull xatosi: " + ((r && r.error && r.error.message) || "xato");
    }
  });
}
if ($("chromeSyncPush")) {
  $("chromeSyncPush").addEventListener("click", async () => {
    const r = await rpc("cloud.syncPrefs", { direction: "push" });
    flashStatus(r && r.ok ? `Chrome Sync yuklandi (${r.data.count})` : ((r && r.error && r.error.message) || "Xato"));
  });
}
if ($("chromeSyncPull")) {
  $("chromeSyncPull").addEventListener("click", async () => {
    const r = await rpc("cloud.syncPrefs", { direction: "pull" });
    if (r && r.ok) await hydrateSettingsFromStorage();
    flashStatus(r && r.ok ? `Chrome Sync olindi (${r.data.count})` : ((r && r.error && r.error.message) || "Xato"));
  });
}

// ---- Versiyani GitHub'dan tekshirish ----
let latestUpdInfo = null;
const curVer = (chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "10.2.0";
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
refreshCloudSync();
