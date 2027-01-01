// YT Assistant v8.0 — Browser-Wide Side Panel Command Center
// Zero innerHTML (100% Trusted-Types safe), real-time supervisor-stream port, Page AI, Multi-Tab AI Compare & Policy Guard.
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };

  let uiLang = "uz";
  let currentTab = "page";
  let pageSnap = null;
  let chat = []; // [{ role: "user"|"bot"|"err", text, model?, isQuota?, retry? }]
  let streaming = false;
  let activeTaskId = null;
  let allTabs = [];
  let dupSet = new Set();
  let tabFilter = "all";
  let selectedTabIds = new Set();
  let port = null;
  let currentHost = "";

  const LANG_NAMES = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" };

  function rpc(op, payload = {}) {
    return chrome.runtime.sendMessage({ v: 2, op, payload });
  }

  // ---- Safe Minimal Markdown Renderer (zero innerHTML) ----
  function appendInline(parent, text) {
    const rx = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let last = 0, m;
    while ((m = rx.exec(text))) {
      if (m.index > last) parent.append(document.createTextNode(text.slice(last, m.index)));
      const tok = m[0];
      if (tok.startsWith("**")) parent.append(el("strong", null, tok.slice(2, -2)));
      else parent.append(el("code", null, tok.slice(1, -1)));
      last = m.index + tok.length;
    }
    if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
  }

  function renderRich(container, raw) {
    container.replaceChildren();
    const lines = String(raw || "").replace(/\r/g, "").split("\n");
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (l.trim().startsWith("```")) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        const pre = el("pre");
        pre.append(el("code", null, codeLines.join("\n")));
        container.append(pre);
        i++;
        continue;
      }
      if (/^\s*[-*•]\s+/.test(l)) {
        const ul = el("ul");
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          const li = el("li");
          appendInline(li, lines[i].replace(/^\s*[-*•]\s+/, ""));
          ul.append(li);
          i++;
        }
        container.append(ul);
        continue;
      }
      if (/^#{1,4}\s+/.test(l)) {
        const h = el("h4");
        appendInline(h, l.replace(/^#{1,4}\s+/, ""));
        container.append(h);
        i++;
        continue;
      }
      if (!l.trim()) {
        i++;
        continue;
      }
      const p = el("p");
      appendInline(p, l);
      container.append(p);
      i++;
    }
  }

  // ---- Real-Time Port to Backend Kernel v2 (`supervisor-stream`) ----
  function connectPort() {
    if (port) return;
    try {
      port = chrome.runtime.connect({ name: "supervisor-stream" });
    } catch (_) {
      port = null;
      return;
    }
    port.onDisconnect.addListener(() => {
      port = null;
      if (streaming) {
        streaming = false;
        activeTaskId = null;
        syncComposer();
      }
      setTimeout(connectPort, 1200);
    });
    port.onMessage.addListener((m) => {
      if (!m || m.v !== 2) return;
      if (m.kind === "event") {
        if (m.event === "tabs.updated" || m.event === "tabs.removed" || m.event === "tabs.activated") {
          refreshTabsDebounced();
          if (m.event === "tabs.activated") refreshActivePage();
        } else if (m.event === "supervisor.action" && m.payload) {
          handleSupervisorAction(m.payload);
        } else if (m.event === "policy.permissionsChanged") {
          refreshPermissionsBanner();
          refreshTabs();
          refreshActivePage();
        }
        return;
      }
      if (m.id && m.id === activeTaskId) {
        const live = chat[chat.length - 1];
        if (m.kind === "reset" && live && live.role === "bot") {
          live.text = "";
          renderChat();
        } else if (m.kind === "delta" && live && live.role === "bot") {
          live.text += m.text || "";
          paintLiveBubble(live.text);
        } else if (m.kind === "done") {
          streaming = false;
          activeTaskId = null;
          const res = m.ok ? m.data : { error: (m.error && m.error.message) || "Xato" };
          if (!res || res.error) {
            if (live && live.role === "bot" && !live.text) chat.pop();
            if (!res || !res.cancelled) {
              chat.push({
                role: "err",
                text: (res && res.error) || "Javob olinmadi",
                isQuota: !!(res && (res.quota || res.tpm || res.quotaKind)),
                retry: lastUserPrompt,
              });
            }
          } else if (live && live.role === "bot") {
            live.text = res.text || live.text;
            live.model = res.model || "";
          }
          $("streamStatus").textContent = "";
          syncComposer();
          renderChat();
        }
      }
    });
    port.postMessage({ id: "sub_init", kind: "subscribe", events: ["tabs.*", "supervisor.*", "policy.*"] });
  }

  let tabRefreshT = 0;
  function refreshTabsDebounced() {
    clearTimeout(tabRefreshT);
    tabRefreshT = setTimeout(refreshTabs, 250);
  }

  function switchTab(name) {
    currentTab = name;
    document.querySelectorAll(".sp-tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    $("viewPage").classList.toggle("on", name === "page");
    $("viewTabs").classList.toggle("on", name === "tabs");
    $("viewControl").classList.toggle("on", name === "control");
    if (name === "tabs") refreshTabs();
    if (name === "control") refreshControl();
  }

  // ---- Optional Browser-Wide Permissions Banner ----
  async function refreshPermissionsBanner() {
    try {
      const r = await rpc("core.capabilities");
      const caps = (r && r.ok && r.data && r.data.capabilities) || {};
      const needMore = !caps.tabs || !caps.allHttps;
      $("permBanner").classList.toggle("hidden", !needMore);
    } catch (_) {}
  }

  $("btnGrantAll").addEventListener("click", async () => {
    try {
      const ok = await chrome.permissions.request({
        permissions: ["tabs"],
        origins: ["https://*/*"],
      });
      if (ok) {
        $("permBanner").classList.add("hidden");
        refreshTabs();
        refreshActivePage();
        refreshControl();
      }
    } catch (_) {}
  });

  // ---- Active Page Extraction & Context ----
  async function refreshActivePage() {
    $("pageMeta").textContent = "Sahifa o'qilmoqda…";
    try {
      const r = await rpc("supervisor.extractPage", { maxChars: 24000 });
      if (r && r.ok && r.data) {
        pageSnap = r.data;
        currentHost = pageSnap.host || "";
        const site = pageSnap.isYouTube ? "YOUTUBE" : (pageSnap.host || "WEB").replace(/^www\./, "").slice(0, 18);
        $("pageSiteBadge").textContent = site;
        $("pageTitle").textContent = pageSnap.title || pageSnap.url;
        const vidNote = pageSnap.videoCount ? ` · 🎬 ${pageSnap.videoCount}` : "";
        $("pageMeta").textContent = `${Math.round((pageSnap.totalChars || 0) / 1000)}K belgi${vidNote}`;
        if (pageSnap.selection) {
          $("pageSelHint").textContent = `Belgilangan matn: "${pageSnap.selection.slice(0, 90)}"`;
          $("pageSelHint").classList.remove("hidden");
        } else {
          $("pageSelHint").classList.add("hidden");
        }
        $("curHostLabel").textContent = currentHost || "—";
        return pageSnap;
      }
      pageSnap = null;
      const msg = (r && r.error && r.error.message) || "Sahifa o'qilmadi";
      $("pageSiteBadge").textContent = "INFO";
      $("pageTitle").textContent = "Faol sahifa";
      $("pageMeta").textContent = msg;
      $("pageSelHint").classList.add("hidden");
    } catch (e) {
      pageSnap = null;
      $("pageMeta").textContent = String(e && e.message ? e.message : e);
    }
    return null;
  }

  // ---- AI Streaming Chat on Current Page / Multi-Tab ----
  let lastUserPrompt = "";

  function syncComposer() {
    $("btnSend").disabled = streaming;
    $("btnStop").classList.toggle("hidden", !streaming);
  }

  function paintLiveBubble(text) {
    const lastNode = $("chatFeed").querySelector(".sp-msg.bot.live .sp-body");
    if (lastNode) {
      renderRich(lastNode, text || "…");
      $("chatFeed").scrollTop = $("chatFeed").scrollHeight;
    } else {
      renderChat();
    }
  }

  function renderChat() {
    const feed = $("chatFeed");
    feed.replaceChildren();
    if (!chat.length) {
      feed.append(el("div", "sp-empty", "Istalgan saytda xulosa, tarjima, tahlil yoki savol yuboring. Tablar bo'limidan 2–5 ta tabni tanlab AI bilan taqqoslashingiz ham mumkin."));
      return;
    }
    let lastBot = -1;
    chat.forEach((m, i) => { if (m.role === "bot") lastBot = i; });
    chat.forEach((m, i) => {
      if (m.role === "user") {
        feed.append(el("div", "sp-msg user", m.text));
      } else if (m.role === "bot") {
        const isLive = streaming && i === chat.length - 1;
        const box = el("div", "sp-msg bot" + (isLive ? " live" : ""));
        const body = el("div", "sp-body");
        renderRich(body, m.text || (isLive ? "Javob yozilmoqda…" : ""));
        box.append(body);
        if (!isLive && m.text) {
          const foot = el("div", "sp-msgfoot");
          if (m.model) foot.append(el("span", "sp-mtag", m.model));
          const cp = el("button", "sp-btn ghost xs", "Nusxa");
          cp.onclick = () => { navigator.clipboard.writeText(m.text).catch(() => {}); cp.textContent = "✓"; setTimeout(() => (cp.textContent = "Nusxa"), 1200); };
          foot.append(cp);
          if (i === lastBot && !streaming) {
            const addRef = (lbl, fn) => {
              const b = el("button", "sp-btn ghost xs", lbl);
              b.onclick = fn;
              foot.append(b);
            };
            addRef("Chuqurroq", () => sendPageQuestion("Oldingi javobni yanada chuqurroq, aniq faktlar va misollar bilan tushuntir."));
            addRef("Qisqaroq", () => sendPageQuestion("Oldingi javobni eng muhim 3-5 qisqa tezisga siqib ber."));
            addRef("Jadval", () => sendPageQuestion("Oldingi javobdagi asosiy ma'lumotlarni qisqa jadval qilib tartibla."));
            addRef("Boshqa model", () => sendPageQuestion(lastUserPrompt, { excludeModels: m.model ? [m.model] : [] }));
          }
          box.append(foot);
        }
        feed.append(box);
      } else {
        const eb = el("div", "sp-msg err");
        eb.append(el("div", null, m.text));
        const foot = el("div", "sp-msgfoot");
        if (m.retry) {
          const rbtn = el("button", "sp-btn ghost xs", "Qayta urinish");
          rbtn.onclick = () => sendPageQuestion(m.retry);
          foot.append(rbtn);
        }
        if (m.isQuota) {
          const cd = el("button", "sp-btn ghost xs", "Limit blokini tozalash");
          cd.onclick = async () => {
            await rpc("ai.resetCooldowns");
            if (m.retry) sendPageQuestion(m.retry);
          };
          const opt = el("button", "sp-btn pri xs", "Zaxira provayder");
          opt.onclick = () => rpc("supervisor.openOptions");
          foot.append(cd, opt);
        }
        if (foot.childNodes.length) eb.append(foot);
        feed.append(eb);
      }
    });
    feed.scrollTop = feed.scrollHeight;
  }

  function buildSystemForPage(snap, customSys) {
    if (customSys) return customSys;
    const langName = LANG_NAMES[uiLang] || "Uzbek (Latin script)";
    const parts = [
      `You are YT Assistant Browser Supervisor — a sharp, concise AI analyst helping the user across any webpage. Answer ONLY in ${langName}. Start directly with the answer, no filler.`,
    ];
    if (snap) {
      parts.push(`Page title: ${snap.title}\nURL: ${snap.url}`);
      if (snap.description) parts.push(`Meta description: ${snap.description}`);
      if (snap.headings && snap.headings.length) parts.push(`Headings:\n- ${snap.headings.join("\n- ")}`);
      if (snap.selection) parts.push(`USER SELECTED TEXT:\n${snap.selection}`);
      if (snap.text) parts.push(`Page content:\n${snap.text}`);
    } else {
      parts.push("NOTE: Could not read active page DOM (permission or restricted page). Answer helpfully from the user's message.");
    }
    return parts.join("\n\n");
  }

  async function sendPageQuestion(question, opts = {}) {
    const q = String(question || "").trim();
    if (!q || streaming) return;
    if (!opts.customSystem && !pageSnap) await refreshActivePage();
    connectPort();
    lastUserPrompt = q;
    chat.push({ role: "user", text: opts.displayUser || q });
    chat.push({ role: "bot", text: "" });
    streaming = true;
    activeTaskId = "sp_" + Date.now().toString(36);
    $("streamStatus").textContent = "AI o'ylamoqda…";
    syncComposer();
    renderChat();

    const history = chat
      .slice(0, -1)
      .filter((m) => m.role === "user" || m.role === "bot")
      .slice(-8)
      .map((m) => ({ role: m.role === "bot" ? "assistant" : "user", content: m.text }));
    if (!history.length || history[history.length - 1].role !== "user") {
      history.push({ role: "user", content: q });
    } else {
      history[history.length - 1].content = q;
    }

    const payload = {
      system: buildSystemForPage(pageSnap, opts.customSystem),
      messages: history,
      maxOut: opts.maxOut || 4096,
      think: opts.think || "low",
      search: !!opts.search,
      excludeModels: opts.excludeModels || null,
    };

    if (port) {
      port.postMessage({ id: activeTaskId, op: "ai.askStream", payload });
    } else {
      const r = await rpc("ai.ask", payload);
      streaming = false;
      activeTaskId = null;
      const live = chat[chat.length - 1];
      if (r && r.ok && r.data && r.data.text) {
        live.text = r.data.text;
        live.model = r.data.model || "";
      } else {
        chat.pop();
        chat.push({ role: "err", text: (r && ((r.data && r.data.error) || (r.error && r.error.message))) || "Xato", retry: q });
      }
      $("streamStatus").textContent = "";
      syncComposer();
      renderChat();
    }
  }

  // ---- Quick Page Actions & Context Menu Action Handler ----
  const QUICK_PROMPTS = {
    summarize: "Ushbu sahifaning eng muhim g'oyalarini aniq, tuzilgan xulosa qilib ber (5-8 band + yakuniy xulosa).",
    translate: "Ushbu sahifaning (yoki belgilangan matnning) asosiy mazmunini tabiiy, ravon o'zbek tiliga (lotin) tarjima qilib ber.",
    factcheck: "Ushbu sahifadagi asosiy da'volar, raqamlar va faktlarni tanqidiy tahlil qil: qaysilari kuchli dalillangan, qaysilari shubhali yoki bir yoqlama?",
    extract: "Ushbu sahifadagi barcha muhim raqamlar, narxlar, qadamlar, atamalar yoki kod/buyruqlarni tartibli ro'yxat qilib chiqar.",
    deep: "Ushbu sahifani chuqur ekspert nigohi bilan tahlil qil: asosiy tezis, kuchli va zaif tomonlari, amaliy xulosalar.",
    explain: "Belgilangan matnni sodda, tushunarli va aniq misollar bilan tushuntirib ber.",
  };

  async function handleSupervisorAction(act) {
    if (!act || !act.action) return;
    switchTab("page");
    if (act.action === "open") {
      await refreshActivePage();
      return;
    }
    if (act.tabId != null) {
      try {
        const r = await rpc("supervisor.extractPage", { tabId: act.tabId, maxChars: 24000 });
        if (r && r.ok && r.data) {
          pageSnap = r.data;
          if (act.selectionText && !pageSnap.selection) pageSnap.selection = act.selectionText;
        }
      } catch (_) {}
    }
    if (!pageSnap && act.selectionText) {
      pageSnap = { title: act.pageTitle || "Belgilangan matn", url: act.pageUrl || "", host: "", selection: act.selectionText, text: act.selectionText, totalChars: act.selectionText.length };
    }
    const basePrompt = QUICK_PROMPTS[act.action] || QUICK_PROMPTS.explain;
    const fullQ = act.selectionText
      ? `${basePrompt}\n\nBelgilangan matn:\n"${act.selectionText}"`
      : basePrompt;
    sendPageQuestion(fullQ, { displayUser: act.selectionText ? `${act.action.toUpperCase()}: "${act.selectionText.slice(0, 80)}…"` : basePrompt });
  }

  // ---- Tabs Supervisor & Multi-Tab AI Compare ----
  async function refreshTabs() {
    try {
      const [listRes, dupRes] = await Promise.all([
        rpc("tabs.list", { refresh: true, includeRestricted: true }),
        rpc("supervisor.findDuplicates"),
      ]);
      allTabs = (listRes && listRes.ok && Array.isArray(listRes.data)) ? listRes.data : [];
      dupSet = new Set();
      let extraDupes = 0;
      if (dupRes && dupRes.ok && dupRes.data) {
        extraDupes = dupRes.data.extraCount || 0;
        (dupRes.data.groups || []).forEach((g) => {
          dupSet.add(g.keepTabId);
          (g.duplicateTabIds || []).forEach((id) => dupSet.add(id));
        });
      }
      $("tabCountBadge").textContent = String(allTabs.length);
      const btnDup = $("btnCloseDupes");
      btnDup.classList.toggle("hidden", extraDupes === 0);
      btnDup.textContent = `Dublikatlarni yopish (${extraDupes})`;
      // Drop closed tab selections
      const liveSet = new Set(allTabs.map((t) => t.tabId));
      for (const id of [...selectedTabIds]) {
        if (!liveSet.has(id)) selectedTabIds.delete(id);
      }
      renderTabList();
    } catch (_) {}
  }

  function renderTabList() {
    const q = ($("tabSearch").value || "").trim().toLowerCase();
    let list = allTabs.slice();
    if (tabFilter === "audible") list = list.filter((t) => t.audible);
    else if (tabFilter === "youtube") list = list.filter((t) => t.siteType === "youtube");
    else if (tabFilter === "dupes") list = list.filter((t) => dupSet.has(t.tabId));
    if (q) list = list.filter((t) => `${t.title} ${t.host} ${t.url}`.toLowerCase().includes(q));

    const multiBar = $("multiBar");
    multiBar.classList.toggle("hidden", selectedTabIds.size < 2);
    $("multiCount").textContent = `${selectedTabIds.size} ta tab tanlandi`;

    const box = $("tabList");
    box.replaceChildren();
    if (!list.length) {
      box.append(el("div", "sp-empty", allTabs.length ? "Mos tab topilmadi." : "Tablarni ko'rish uchun yuqoridagi 'Ruxsat berish' tugmasini bosing."));
      return;
    }
    list.forEach((t) => {
      const row = el("div", "sp-titem" + (t.active ? " active" : ""));
      const chk = el("input", "sp-tchk");
      chk.type = "checkbox";
      chk.disabled = t.siteType === "restricted";
      chk.checked = selectedTabIds.has(t.tabId);
      chk.onchange = () => {
        if (chk.checked) {
          if (selectedTabIds.size >= 5) { chk.checked = false; return; }
          selectedTabIds.add(t.tabId);
        } else {
          selectedTabIds.delete(t.tabId);
        }
        renderTabList();
      };

      const meta = el("div", "sp-tmeta");
      meta.onclick = () => rpc("tabs.control", { action: "focus", tabId: t.tabId });
      meta.append(el("div", "sp-ttitle", (t.pinned ? "📌 " : "") + (t.title || t.url || `Tab #${t.tabId}`)));
      const sub = el("div", "sp-thost");
      sub.append(el("span", "sp-badge", t.siteType));
      sub.append(el("span", null, (t.audible ? "🔊 " : "") + (t.muted ? "🔇 " : "") + (t.host || "")));
      meta.append(sub);

      const acts = el("div", "sp-tacts");
      const mkAct = (ico, title, action) => {
        const b = el("button", "sp-ib xs", ico);
        b.title = title;
        b.onclick = async (e) => {
          e.stopPropagation();
          await rpc("tabs.control", { action, tabId: t.tabId });
          refreshTabs();
        };
        return b;
      };
      if (t.audible || t.muted) acts.append(mkAct(t.muted ? "🔊" : "🔇", t.muted ? "Ovozni yoqish" : "Ovozni o'chirish", t.muted ? "unmute" : "mute"));
      acts.append(mkAct("↗", "Tabga o'tish", "focus"), mkAct("×", "Tabni yopish", "close"));

      row.append(chk, meta, acts);
      box.append(row);
    });
  }

  async function runMultiTabAi(mode) {
    const ids = [...selectedTabIds];
    if (ids.length < 2) return;
    switchTab("page");
    $("streamStatus").textContent = `${ids.length} ta tab o'qilmoqda…`;
    const r = await rpc("supervisor.extractMultiTab", { tabIds: ids, maxCharsPerTab: 7000 });
    if (!r || !r.ok || !r.data || !r.data.succeeded) {
      chat.push({ role: "err", text: "Tanlangan tablarni o'qib bo'lmadi (yuqoridagi 'Ruxsat berish' tugmasini tekshiring)." });
      $("streamStatus").textContent = "";
      renderChat();
      return;
    }
    const okItems = r.data.items.filter((x) => x.ok && x.page);
    const langName = LANG_NAMES[uiLang] || "Uzbek (Latin script)";
    const ctxBlocks = okItems
      .map((x, idx) => `=== TAB #${idx + 1}: "${x.page.title}" (${x.page.url}) ===\n${x.page.text}`)
      .join("\n\n");
    const sys =
      `You are YT Assistant Multi-Tab Analyst. You are given content extracted from ${okItems.length} open browser tabs. ` +
      `Answer ONLY in ${langName}. Be sharp, factual, and cite tab numbers (Tab #1, Tab #2...).\n\n` +
      ctxBlocks;
    const prompt =
      mode === "compare"
        ? `Ushbu ${okItems.length} ta tabni chuqur taqqosla: umumiy jihatlari, asosiy farqlari, kuchli/zaif tomonlari va yakuniy tavsiyani aniq jadval + xulosa ko'rinishida ber.`
        : `Ushbu ${okItems.length} ta tabdagi barcha muhim ma'lumotlarni bitta yaxlit, tartibli xulosaga birlashtir.`;
    selectedTabIds.clear();
    renderTabList();
    sendPageQuestion(prompt, {
      customSystem: sys,
      displayUser: `${mode === "compare" ? "Ko'p-tab taqqoslash" : "Ko'p-tab xulosa"} (${okItems.length} tab): ${okItems.map((x) => x.page.host).join(", ")}`,
      maxOut: 5120,
      think: "medium",
    });
  }

  // ---- Control & Policy View ----
  async function refreshControl() {
    try {
      const [hRes, stRes] = await Promise.all([rpc("core.health"), rpc("storage.stats")]);
      if (hRes && hRes.ok && hRes.data) {
        const h = hRes.data;
        $("stKernel").textContent = `${h.ok ? "OK" : "XATO"} v${h.kernelVersion}`;
        const ts = h.services && h.services.tabs;
        $("stTabs").textContent = ts ? `${ts.trackedTabs} (${ts.mode === "active-browser-wide" ? "Faol" : "Passiv"})` : "-";
        const aiS = h.services && h.services.ai;
        const cd = aiS && aiS.activeCooldowns ? aiS.activeCooldowns.length : 0;
        const altC = aiS && aiS.configured && aiS.configured.altCount ? ` +${aiS.configured.altCount} alt` : "";
        $("stAi").textContent = aiS ? `${aiS.providers.length} prov${altC} · ${cd} blok` : "-";
      }
      if (stRes && stRes.ok && stRes.data) {
        $("stMem").textContent = `${(stRes.data.totalBytes / 1024).toFixed(1)} KB (v${stRes.data.schemaVersion})`;
      }
      $("curHostLabel").textContent = currentHost || "Faol domen aniqlanmadi";
    } catch (_) {}
  }

  async function refreshModelPicker() {
    const sel = $("spModelPick");
    if (!sel) return;
    try {
      const r = await rpc("ai.quickModels");
      if (!r || !r.ok || !r.data) return;
      const opts = Array.isArray(r.data.options) ? r.data.options : [];
      sel.replaceChildren();
      opts.forEach((o) => {
        const op = document.createElement("option");
        op.value = o.value;
        op.textContent = o.label;
        sel.append(op);
      });
      sel.value = r.data.quickModel || "";
    } catch (_) {}
  }

  function flashCtrl(msg) {
    $("ctrlToast").textContent = msg;
    setTimeout(() => { if ($("ctrlToast").textContent === msg) $("ctrlToast").textContent = ""; }, 3000);
  }

  // ---- Event Wiring ----
  document.querySelectorAll(".sp-tab").forEach((b) => (b.onclick = () => switchTab(b.dataset.tab)));
  document.querySelectorAll(".sp-chip").forEach((b) => (b.onclick = () => sendPageQuestion(QUICK_PROMPTS[b.dataset.act])));
  document.querySelectorAll(".sp-fbtn").forEach((b) => {
    b.onclick = () => {
      tabFilter = b.dataset.f;
      document.querySelectorAll(".sp-fbtn").forEach((x) => x.classList.toggle("on", x === b));
      renderTabList();
    };
  });

  $("btnReloadPage").onclick = () => refreshActivePage();
  $("btnRefreshTabs").onclick = () => refreshTabs();
  $("tabSearch").oninput = () => renderTabList();
  $("btnCloseDupes").onclick = async () => {
    const r = await rpc("supervisor.closeDuplicates");
    if (r && r.ok) refreshTabs();
  };
  $("btnCompareTabs").onclick = () => runMultiTabAi("compare");
  $("btnSynthTabs").onclick = () => runMultiTabAi("synth");
  $("btnClearSel").onclick = () => { selectedTabIds.clear(); renderTabList(); };

  const triggerSpeed = async () => {
    const r = await rpc("supervisor.toggleUniversalSpeed");
    if (r && r.ok) {
      flashCtrl(r.data.alreadyNative ? "YouTube'da native tezlik pulti allaqachon faol!" : "Video tezlik pulti yoqildi/o'chirildi.");
    } else {
      flashCtrl((r && r.error && r.error.message) || "Pultni ishga tushirib bo'lmadi");
    }
  };
  const triggerSelAi = async () => {
    const r = await rpc("supervisor.toggleSelectionAi");
    if (r && r.ok) {
      flashCtrl("Selection Mini-AI kapsulasi yoqildi/o'chirildi (matn belgilang).");
    } else {
      flashCtrl((r && r.error && r.error.message) || "Selection AI kapsulasini ulab bo'lmadi");
    }
  };
  if ($("btnSelAi")) $("btnSelAi").onclick = triggerSelAi;
  if ($("btnCtrlSelAi")) $("btnCtrlSelAi").onclick = triggerSelAi;
  if ($("btnCtrlCloudPush")) {
    $("btnCtrlCloudPush").onclick = async () => {
      flashCtrl("GitHub Gist ga sinxronlanmoqda…");
      const r = await rpc("cloud.push");
      if (r && r.ok) flashCtrl("Bulutga muvaffaqiyatli saqlandi!");
      else flashCtrl((r && r.error && r.error.message) || "Avval Sozlamalarda GitHub token kiriting");
    };
  }
  $("btnSpeed").onclick = triggerSpeed;
  $("btnCtrlSpeed").onclick = triggerSpeed;
  $("btnOpts").onclick = () => rpc("supervisor.openOptions");
  $("btnCtrlOptions").onclick = () => rpc("supervisor.openOptions");
  $("btnCtrlHealth").onclick = () => { refreshControl(); flashCtrl("Holat yangilandi"); };
  $("btnCtrlResetCd").onclick = async () => {
    await rpc("ai.resetCooldowns");
    refreshControl();
    flashCtrl("Barcha AI limit bloklari tozalandi");
  };
  $("hostRuleRow").querySelectorAll("button").forEach((b) => {
    b.onclick = async () => {
      if (!currentHost) return flashCtrl("Avval veb-sahifa oching");
      const acc = b.dataset.acc === "clear" ? null : b.dataset.acc;
      const r = await rpc("policy.setRule", { host: currentHost, access: acc });
      flashCtrl(r && r.ok ? `${currentHost}: ${acc || "standart"}` : "Xato");
    };
  });

  $("btnSend").onclick = () => {
    const v = $("chatInput").value.trim();
    if (!v) return;
    $("chatInput").value = "";
    sendPageQuestion(v);
  };
  $("chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      $("btnSend").click();
    }
  });
  $("btnStop").onclick = () => {
    if (port && activeTaskId) port.postMessage({ kind: "cancel", targetId: activeTaskId });
    streaming = false;
    activeTaskId = null;
    $("streamStatus").textContent = "";
    syncComposer();
  };
  $("btnClearChat").onclick = () => { chat = []; renderChat(); };
  if ($("spModelPick")) {
    $("spModelPick").onchange = async (e) => {
      await rpc("ai.setQuickModel", { value: e.target.value });
      refreshModelPicker();
    };
  }

  // ---- 16-Theme (D01–D16) Live Synchronization ----
  const STYLE_ALIASES = {
    minimal: "modern-minimalism",
    soft: "neumorphism",
    bento: "bento-grid",
    hud: "futuristic-hud",
    fluent: "fluent-2",
    spatial: "spatial-glass",
    cad: "cad-engineering",
    telemetry: "scientific-telemetry",
    aurora: "aurora-gradient",
  };
  function applySyncedTheme(s = {}) {
    const rawStyle = (s.appearance && s.appearance.presetId) || s.uiStyle || "fluent-2";
    const styleId = STYLE_ALIASES[rawStyle] || rawStyle;
    const rawTheme = s.theme || "auto";
    const sysDark = typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const mode = rawTheme === "light" || rawTheme === "dark" ? rawTheme : (sysDark ? "dark" : "light");
    document.documentElement.dataset.style = styleId;
    document.documentElement.dataset.mode = mode;
    if (s.accent && /^#[0-9a-f]{6}$/i.test(s.accent)) {
      document.documentElement.style.setProperty("--accent", s.accent);
    } else {
      document.documentElement.style.removeProperty("--accent");
    }
  }
  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== "local") return;
      if (ch.uiStyle || ch.appearance || ch.theme || ch.accent || ch.uiLang) {
        chrome.storage.local.get(["uiLang", "uiStyle", "appearance", "theme", "accent"]).then((s) => {
          if (s && s.uiLang) uiLang = s.uiLang;
          applySyncedTheme(s || {});
        }).catch(() => {});
      }
    });
  }

  // ---- Boot ----
  (async () => {
    try {
      const s = await chrome.storage.local.get(["uiLang", "uiStyle", "appearance", "theme", "accent"]);
      if (s && s.uiLang) uiLang = s.uiLang;
      applySyncedTheme(s || {});
    } catch (_) {}
    connectPort();
    renderChat();
    await Promise.all([refreshPermissionsBanner(), refreshActivePage(), refreshTabs(), refreshControl(), refreshModelPicker()]);
    // Consume any pending Context Menu action triggered right before Side Panel opened
    try {
      const p = await rpc("supervisor.consumePendingAction");
      if (p && p.ok && p.data) handleSupervisorAction(p.data);
    } catch (_) {}
  })();
})();
