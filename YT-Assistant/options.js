const $ = (id) => document.getElementById(id);
const DEFAULT_MODEL = "gemini-3.8-flash";
const DEFAULT_FALLBACKS = "gemini-3.5-flash-lite";
const CACHE_PREFIX = /^(sum|an|an2|tr|chat|aisub):/;
const SECRET_KEYS = new Set(["apiKey", "altKey", "blocked", "_cacheIdx", "cachedModels", "usageStats", "updateInfo", "updateCheckedAt"]);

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

// Zaxira provayder manzili uchun ruxsat so'rash (foydalanuvchi bosgan zahoti chaqirilishi kerak)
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
    blocked: {}, // sozlama o'zgarganda limit bloklarini tozalaymiz
  });

$("save").addEventListener("click", async () => {
  const perm = requestAltPermission();
  await save();
  const ok = await perm;
  $("status").textContent = ok ? "Saqlandi" : "Saqlandi, lekin provayder manziliga ruxsat berilmadi";
  setTimeout(() => ($("status").textContent = ""), 3500);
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
        $("status").textContent = e.shiftKey ? `Zaxiraga qo'shildi: ${m}` : `Tanlandi: ${m}`;
        setTimeout(() => ($("status").textContent = ""), 2500);
      };
      chips.append(b);
    });
  } else {
    $("out").textContent = "XATO: " + ((r && r.error) || "javob yo'q");
  }
});

async function refreshCacheInfo() {
  try {
    const all = await chrome.storage.local.get(null);
    const cacheKeys = Object.keys(all).filter((k) => CACHE_PREFIX.test(k) || k === "_cacheIdx");
    const bytes = cacheKeys.reduce((acc, k) => acc + k.length + JSON.stringify(all[k] || "").length, 0);
    const kb = (bytes / 1024).toFixed(1);
    const items = cacheKeys.filter((k) => CACHE_PREFIX.test(k)).length;
    $("cacheInfo").textContent = `Saqlangan xulosa/tahlil/tarjimalar: ${items} ta (~${kb} KB)`;
  } catch (_) {
    $("cacheInfo").textContent = "Kesh ma'lumotini o'qib bo'lmadi";
  }
}

$("clearCache").addEventListener("click", async () => {
  const all = await chrome.storage.local.get(null);
  const cacheKeys = Object.keys(all).filter((k) => CACHE_PREFIX.test(k) || k === "_cacheIdx");
  if (cacheKeys.length) await chrome.storage.local.remove(cacheKeys);
  await refreshCacheInfo();
  $("status").textContent = "Kesh tozalandi";
  setTimeout(() => ($("status").textContent = ""), 2500);
});

$("exportCfg").addEventListener("click", async () => {
  const all = await chrome.storage.local.get(null);
  const out = {};
  Object.keys(all).forEach((k) => {
    if (!CACHE_PREFIX.test(k) && !SECRET_KEYS.has(k)) out[k] = all[k];
  });
  const blob = new Blob([JSON.stringify({ _yta: "settings", version: chrome.runtime.getManifest().version, settings: out }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "yt-assistant-settings.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  $("status").textContent = "Eksport qilindi";
  setTimeout(() => ($("status").textContent = ""), 2500);
});

$("importCfg").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const data = parsed && typeof parsed.settings === "object" ? parsed.settings : parsed;
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Noto'g'ri format");
    const clean = {};
    Object.keys(data).forEach((k) => {
      if (!CACHE_PREFIX.test(k) && !SECRET_KEYS.has(k)) clean[k] = data[k];
    });
    await chrome.storage.local.set(clean);
    if (clean.model) $("model").value = clean.model;
    if (clean.fallbacks != null) $("fallbacks").value = clean.fallbacks;
    if (clean.altBase != null) $("altBase").value = clean.altBase;
    if (clean.altModel != null) $("altModel").value = clean.altModel;
    $("status").textContent = `Import qilindi (${Object.keys(clean).length} ta sozlama)`;
    setTimeout(() => ($("status").textContent = ""), 3500);
  } catch (err) {
    $("out").textContent = "Import xatosi: " + (err && err.message ? err.message : String(err));
  }
});

// Versiyani GitHub'dan tekshirish
let latestUpdInfo = null;
const curVer = (chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "2.2.0";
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
      $("updInfo").textContent = r && r.error === "repo_private"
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

refreshCacheInfo();
