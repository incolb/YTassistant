// YT Assistant v10.2 — Browser-Wide Side Panel Command Center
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
  let chat = []; // [{ role: "user"|"bot"|"err", text, model?, isQuota?, retry?, retryOpts? }]
  let streaming = false;
  let activeTaskId = null;
  let allTabs = [];
  let dupSet = new Set();
  let tabFilter = "all";
  let selectedTabIds = new Set();
  let port = null;
  let currentHost = "";
  let permDismissed = false;
  let lastHandledActionTs = 0;
  let lastAskOpts = null;
  let toastTimer = 0;

  const LANG_NAMES = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" };

  const SP_I18N = {
    uz: {
      tabPage: "Sahifa AI", tabTabs: "Tablar", tabControl: "Nazorat",
      permTitle: "Butun brauzer nazoratini yoqing",
      permDesc: "Barcha saytlarni o'qish, tablar boshqaruvi va ko'p-tab AI taqqoslash uchun ruxsat bering.",
      btnGrant: "Ruxsat berish",
      qSum: "Xulosa", qTrans: "Tarjima (UZ)", qFact: "Fakt-chek", qExt: "Fakt / Kod", qDeep: "Chuqur tahlil",
      chatPh: "Sahifa yoki tanlangan tablar haqida so'rang…",
      btnSend: "Yuborish", btnStop: "To'xtatish",
      tabSearchPh: "Tab qidirish (sarlavha, domen)…",
      fAll: "Hammasi", fAudible: "Ovozli", fDupes: "Dublikat",
      closeDupes: (n) => `Dublikatlarni yopish (${n})`,
      multiSel: (n) => `${n} ta tab tanlandi`,
      btnCompare: "Taqqosla (AI)", btnSynth: "Umumlashtir", btnCancel: "Bekor",
      hostRuleTitle: "Joriy domen qoidasi",
      accAllow: "Ruxsat", accRead: "Faqat o'qish", accDeny: "Bloklash", accClear: "Standart",
      quickActsTitle: "Tezkor amallar",
      actSelAi: "Selection Mini-AI kapsulasini yoqish (Alt+Shift+A)",
      actSpeed: "Ushbu saytda video tezlik pultini yoqish (Alt+Shift+V)",
      actCloudPush: "Bulutga sinxronlash (GitHub Gist Push)",
      actResetCd: "AI limit bloklarini tozalash",
      actHealth: "Holatni yangilash",
      actOptions: "To'liq API va sozlamalar oynasi",
      emptyChat: "Istalgan saytda xulosa, tarjima, tahlil yoki savol yuboring. Tablar bo'limidan 2–5 ta tabni tanlab AI bilan taqqoslashingiz ham mumkin.",
      readingPage: "Sahifa o'qilmoqda…", activePage: "Faol sahifa", pageReadFail: "Sahifa o'qilmadi",
      selectedPrefix: "Belgilangan matn", charsUnit: "K belgi",
      thinking: "AI o'ylamoqda…", reasoning: "Chuqur tahlil qilmoqda…", switchingModel: "Zaxira modelga o'tilmoqda…",
      writing: "Javob yozilmoqda…", disconnected: "Ulanish uzildi — qayta urinib ko'ring.",
      copy: "Nusxa", deeper: "Chuqurroq", shorter: "Qisqaroq", table: "Jadval", otherModel: "Boshqa model",
      retry: "Qayta urinish", resetCd: "Limit blokini tozalash", backupProv: "Zaxira provayder",
      noMatchTabs: "Mos tab topilmadi.", needTabsPerm: "Tablarni ko'rish uchun yuqoridagi 'Ruxsat berish' tugmasini bosing.",
      readingTabs: (n) => `${n} ta tab o'qilmoqda…`,
      multiReadFail: "Tanlangan tablarni o'qib bo'lmadi (yuqoridagi 'Ruxsat berish' tugmasini tekshiring).",
      permPartial: "Faqat tablar ruxsati berildi; HTTPS sayt ruxsati keyinroq sozlanishi mumkin.",
      permDenied: "Ruxsat berilmadi.",
      hostMissing: "Avval veb-sahifa oching",
      speedNative: "YouTube'da native tezlik pulti allaqachon faol!",
      speedOk: "Video tezlik pulti yoqildi/o'chirildi.", speedErr: "Pultni ishga tushirib bo'lmadi",
      selAiOk: "Selection Mini-AI kapsulasi yoqildi/o'chirildi (matn belgilang).", selAiErr: "Selection AI kapsulasini ulab bo'lmadi",
      cloudPushing: "GitHub Gist ga sinxronlanmoqda…", cloudOk: "Bulutga muvaffaqiyatli saqlandi!",
      cloudNeedTok: "Avval Sozlamalarda GitHub token kiriting",
      healthRefreshed: "Holat yangilandi", cdCleared: "Barcha AI limit bloklari tozalandi",
      dupClosed: (n) => `${n} ta dublikat tab yopildi`,
      prompts: {
        summarize: "Ushbu sahifaning eng muhim g'oyalarini aniq, tuzilgan xulosa qilib ber (5-8 band + yakuniy xulosa).",
        translate: "Ushbu sahifaning (yoki belgilangan matnning) asosiy mazmunini tabiiy, ravon o'zbek tiliga (lotin) tarjima qilib ber.",
        factcheck: "Ushbu sahifadagi asosiy da'volar, raqamlar va faktlarni tanqidiy tahlil qil: qaysilari kuchli dalillangan, qaysilari shubhali yoki bir yoqlama?",
        extract: "Ushbu sahifadagi barcha muhim raqamlar, narxlar, qadamlar, atamalar yoki kod/buyruqlarni tartibli ro'yxat qilib chiqar.",
        deep: "Ushbu sahifani chuqur ekspert nigohi bilan tahlil qil: asosiy tezis, kuchli va zaif tomonlari, amaliy xulosalar.",
        explain: "Belgilangan matnni sodda, tushunarli va aniq misollar bilan tushuntirib ber.",
        deeper: "Oldingi javobni yanada chuqurroq, aniq faktlar va misollar bilan tushuntir.",
        shorter: "Oldingi javobni eng muhim 3-5 qisqa tezisga siqib ber.",
        table: "Oldingi javobdagi asosiy ma'lumotlarni qisqa jadval qilib tartibla.",
        compare: (n) => `Ushbu ${n} ta tabni chuqur taqqosla: umumiy jihatlari, asosiy farqlari, kuchli/zaif tomonlari va yakuniy tavsiyani aniq jadval + xulosa ko'rinishida ber.`,
        synth: (n) => `Ushbu ${n} ta tabdagi barcha muhim ma'lumotlarni bitta yaxlit, tartibli xulosaga birlashtir.`,
        compareLabel: "Ko'p-tab taqqoslash", synthLabel: "Ko'p-tab xulosa",
      },
    },
    ru: {
      tabPage: "Страница AI", tabTabs: "Вкладки", tabControl: "Контроль",
      permTitle: "Включите контроль всего браузера",
      permDesc: "Дайте доступ для чтения сайтов, управления вкладками и сравнения вкладок с ИИ.",
      btnGrant: "Разрешить",
      qSum: "Резюме", qTrans: "Перевод (RU)", qFact: "Фактчек", qExt: "Факты / Код", qDeep: "Глубокий анализ",
      chatPh: "Спросите о странице или выбранных вкладках…",
      btnSend: "Отправить", btnStop: "Стоп",
      tabSearchPh: "Поиск вкладок (заголовок, домен)…",
      fAll: "Все", fAudible: "Со звуком", fDupes: "Дубликаты",
      closeDupes: (n) => `Закрыть дубликаты (${n})`,
      multiSel: (n) => `Выбрано вкладок: ${n}`,
      btnCompare: "Сравнить (AI)", btnSynth: "Объединить", btnCancel: "Отмена",
      hostRuleTitle: "Правило текущего домена",
      accAllow: "Разрешить", accRead: "Только чтение", accDeny: "Блокировать", accClear: "По умолчанию",
      quickActsTitle: "Быстрые действия",
      actSelAi: "Включить Selection Mini-AI на сайте (Alt+Shift+A)",
      actSpeed: "Включить пульт скорости видео на сайте (Alt+Shift+V)",
      actCloudPush: "Синхронизация в облако (GitHub Gist Push)",
      actResetCd: "Сбросить блокировки лимитов ИИ",
      actHealth: "Обновить статус",
      actOptions: "Полные настройки и API",
      emptyChat: "Запросите резюме, перевод, анализ или вопрос по любой странице. Во вкладках можно выбрать 2–5 страниц для сравнения с ИИ.",
      readingPage: "Чтение страницы…", activePage: "Активная страница", pageReadFail: "Не удалось прочитать страницу",
      selectedPrefix: "Выделенный текст", charsUnit: "K симв.",
      thinking: "ИИ думает…", reasoning: "Глубокое рассуждение…", switchingModel: "Переключение на резервную модель…",
      writing: "Формируется ответ…", disconnected: "Соединение прервано — повторите попытку.",
      copy: "Копировать", deeper: "Глубже", shorter: "Короче", table: "Таблица", otherModel: "Другая модель",
      retry: "Повторить", resetCd: "Сбросить лимиты", backupProv: "Резервный провайдер",
      noMatchTabs: "Подходящих вкладок нет.", needTabsPerm: "Нажмите «Разрешить» выше, чтобы увидеть все вкладки.",
      readingTabs: (n) => `Чтение вкладок (${n})…`,
      multiReadFail: "Не удалось прочитать выбранные вкладки (проверьте разрешения выше).",
      permPartial: "Выдан доступ только к вкладкам; доступ к HTTPS-сайтам можно выдать позже.",
      permDenied: "Разрешение отклонено.",
      hostMissing: "Сначала откройте веб-страницу",
      speedNative: "На YouTube уже работает встроенный пульт скорости!",
      speedOk: "Пульт скорости видео переключён.", speedErr: "Не удалось запустить пульт скорости",
      selAiOk: "Капсула Selection Mini-AI переключена (выделите текст).", selAiErr: "Не удалось подключить Selection AI",
      cloudPushing: "Отправка в GitHub Gist…", cloudOk: "Успешно сохранено в облако!",
      cloudNeedTok: "Сначала укажите GitHub токен в Настройках",
      healthRefreshed: "Статус обновлён", cdCleared: "Блокировки лимитов ИИ сброшены",
      dupClosed: (n) => `Закрыто дубликатов: ${n}`,
      prompts: {
        summarize: "Сделай чёткое, структурированное резюме главных идей этой страницы (5–8 пунктов + итог).",
        translate: "Переведи основное содержание этой страницы (или выделенного фрагмента) на естественный, грамотный русский язык.",
        factcheck: "Проведи критический фактчек ключевых утверждений и цифр на этой странице: что подтверждено, а что сомнительно или однобоко?",
        extract: "Извлеки все важные цифры, цены, шаги, термины или код/команды со страницы в виде структурированного списка.",
        deep: "Проведи глубокий экспертный разбор страницы: главный тезис, сильные и слабые стороны, практические выводы.",
        explain: "Объясни выделенный текст просто, понятно и с конкретными примерами.",
        deeper: "Раскрой предыдущий ответ глубже, с конкретными фактами и примерами.",
        shorter: "Сожми предыдущий ответ до 3–5 самых важных коротких тезисов.",
        table: "Оформи ключевые данные из предыдущего ответа в виде компактной таблицы.",
        compare: (n) => `Подробно сравни эти ${n} вкладок: общие черты, ключевые отличия, плюсы/минусы и итоговую рекомендацию в формате таблицы + вывода.`,
        synth: (n) => `Объедини все важные факты из этих ${n} вкладок в единый, структурированный обзор.`,
        compareLabel: "Сравнение вкладок", synthLabel: "Сводка вкладок",
      },
    },
    en: {
      tabPage: "Page AI", tabTabs: "Tabs", tabControl: "Control",
      permTitle: "Enable browser-wide control",
      permDesc: "Grant access to read pages, manage tabs, and compare multiple tabs with AI.",
      btnGrant: "Grant access",
      qSum: "Summary", qTrans: "Translate (EN)", qFact: "Fact-check", qExt: "Facts / Code", qDeep: "Deep analysis",
      chatPh: "Ask about this page or selected tabs…",
      btnSend: "Send", btnStop: "Stop",
      tabSearchPh: "Search tabs (title, domain)…",
      fAll: "All", fAudible: "Audible", fDupes: "Duplicates",
      closeDupes: (n) => `Close duplicates (${n})`,
      multiSel: (n) => `${n} tabs selected`,
      btnCompare: "Compare (AI)", btnSynth: "Synthesize", btnCancel: "Cancel",
      hostRuleTitle: "Current domain policy",
      accAllow: "Allow", accRead: "Read-only", accDeny: "Deny", accClear: "Default",
      quickActsTitle: "Quick actions",
      actSelAi: "Toggle Selection Mini-AI capsule (Alt+Shift+A)",
      actSpeed: "Toggle universal video speed HUD (Alt+Shift+V)",
      actCloudPush: "Cloud sync push (GitHub Gist)",
      actResetCd: "Clear AI rate-limit cooldowns",
      actHealth: "Refresh status",
      actOptions: "Full API & extension settings",
      emptyChat: "Ask for a summary, translation, fact-check, or Q&A on any site. You can also select 2–5 tabs in Tabs view to compare them with AI.",
      readingPage: "Reading page…", activePage: "Active page", pageReadFail: "Could not read page",
      selectedPrefix: "Selected text", charsUnit: "K chars",
      thinking: "AI is thinking…", reasoning: "Reasoning deeply…", switchingModel: "Switching to fallback model…",
      writing: "Writing response…", disconnected: "Connection lost — please retry.",
      copy: "Copy", deeper: "Deeper", shorter: "Shorter", table: "Table", otherModel: "Other model",
      retry: "Retry", resetCd: "Reset cooldowns", backupProv: "Backup provider",
      noMatchTabs: "No matching tabs.", needTabsPerm: "Click 'Grant access' above to view all browser tabs.",
      readingTabs: (n) => `Reading ${n} tabs…`,
      multiReadFail: "Could not read selected tabs (check browser permissions above).",
      permPartial: "Tabs permission granted; HTTPS site access can be granted later.",
      permDenied: "Permission denied.",
      hostMissing: "Open a webpage first",
      speedNative: "Native YouTube speed HUD is already active on YouTube!",
      speedOk: "Universal video speed HUD toggled.", speedErr: "Could not toggle speed HUD",
      selAiOk: "Selection Mini-AI capsule toggled (highlight any text).", selAiErr: "Could not attach Selection AI",
      cloudPushing: "Pushing to GitHub Gist…", cloudOk: "Saved to cloud!",
      cloudNeedTok: "Configure your GitHub token in Settings first",
      healthRefreshed: "Status refreshed", cdCleared: "All AI cooldowns cleared",
      dupClosed: (n) => `Closed ${n} duplicate tab(s)`,
      prompts: {
        summarize: "Provide a clear, structured summary of the key ideas on this page (5-8 bullets + conclusion).",
        translate: "Translate the main content of this page (or the selected text) into clear, natural English.",
        factcheck: "Critically fact-check the main claims, numbers, and arguments on this page: what is well-supported vs questionable or one-sided?",
        extract: "Extract all key figures, prices, steps, terms, or code/commands from this page as a structured list.",
        deep: "Give a deep expert analysis of this page: core thesis, strengths, weaknesses, and practical takeaways.",
        explain: "Explain the selected text simply and clearly with concrete examples.",
        deeper: "Expand the previous answer with deeper reasoning, specific facts, and examples.",
        shorter: "Compress the previous answer into the 3–5 sharpest key takeaways.",
        table: "Organize the key facts from the previous answer into a concise table.",
        compare: (n) => `Deeply compare these ${n} tabs: common ground, key differences, pros/cons, and a clear recommendation in a table + summary.`,
        synth: (n) => `Synthesize all key information across these ${n} tabs into one cohesive, well-structured summary.`,
        compareLabel: "Multi-tab compare", synthLabel: "Multi-tab synthesis",
      },
    },
  };

  function tr() {
    return SP_I18N[uiLang] || SP_I18N.uz;
  }

  function applySpLang() {
    const t = tr();
    document.documentElement.lang = uiLang || "uz";
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const k = node.dataset.i18n;
      if (k && typeof t[k] === "string") node.textContent = t[k];
    });
    if ($("permTitle")) $("permTitle").textContent = t.permTitle;
    if ($("permDesc")) $("permDesc").textContent = t.permDesc;
    if ($("btnGrantAll")) $("btnGrantAll").textContent = t.btnGrant;
    if ($("chatInput")) $("chatInput").placeholder = t.chatPh;
    if ($("btnSend")) $("btnSend").textContent = t.btnSend;
    if ($("btnStop")) $("btnStop").textContent = t.btnStop;
    if ($("tabSearch")) $("tabSearch").placeholder = t.tabSearchPh;
    const ver = (chrome.runtime && chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "10.2.0";
    if ($("spSub")) $("spSub").textContent = `Browser Supervisor v${ver.split(".").slice(0, 2).join(".")}`;
  }

  function showToast(msg, isErr = false, ms = 3200) {
    const bar = $("spToast");
    if (bar) {
      bar.textContent = msg;
      bar.classList.toggle("err", !!isErr);
      bar.classList.remove("hidden");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        if (bar.textContent === msg) bar.classList.add("hidden");
      }, ms);
    }
    if ($("ctrlToast")) {
      $("ctrlToast").textContent = msg;
      setTimeout(() => { if ($("ctrlToast") && $("ctrlToast").textContent === msg) $("ctrlToast").textContent = ""; }, ms);
    }
  }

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
        const live = chat[chat.length - 1];
        if (live && live.role === "bot" && !live.text) chat.pop();
        chat.push({
          role: "err",
          text: tr().disconnected,
          retry: lastUserPrompt,
          retryOpts: lastAskOpts,
        });
        $("streamStatus").textContent = "";
        syncComposer();
        renderChat();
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
          handleSupervisorAction(m.payload, false);
        } else if (m.event === "policy.permissionsChanged") {
          refreshPermissionsBanner();
          refreshTabs();
          refreshActivePage();
        }
        return;
      }
      if (m.id && m.id === activeTaskId) {
        const live = chat[chat.length - 1];
        if (m.kind === "status") {
          const st = m.status || {};
          if (st.stage === "thinking") $("streamStatus").textContent = tr().reasoning;
          else if (st.stage === "fallback" || st.stage === "fast-retry") $("streamStatus").textContent = `${tr().switchingModel} (${st.model || ""})`;
        } else if (m.kind === "reset" && live && live.role === "bot") {
          live.text = "";
          renderChat();
        } else if (m.kind === "delta" && live && live.role === "bot") {
          live.text += m.text || "";
          paintLiveBubble(live.text);
        } else if (m.kind === "done") {
          streaming = false;
          activeTaskId = null;
          const res = m.ok ? m.data : { error: (m.error && m.error.message) || "Error" };
          if (!res || res.error) {
            if (live && live.role === "bot" && !live.text) chat.pop();
            if (!res || !res.cancelled) {
              chat.push({
                role: "err",
                text: (res && res.error) || tr().disconnected,
                isQuota: !!(res && (res.quota || res.tpm || res.quotaKind)),
                retry: lastUserPrompt,
                retryOpts: lastAskOpts,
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
    document.querySelectorAll(".sp-tab").forEach((b) => {
      const on = b.dataset.tab === name;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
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
      $("permBanner").classList.toggle("hidden", !needMore || permDismissed);
    } catch (_) {}
  }

  if ($("btnDismissPerm")) {
    $("btnDismissPerm").addEventListener("click", () => {
      permDismissed = true;
      $("permBanner").classList.add("hidden");
    });
  }

  $("btnGrantAll").addEventListener("click", async () => {
    let ok = false;
    try {
      ok = await chrome.permissions.request({
        permissions: ["tabs"],
        origins: ["https://*/*"],
      });
    } catch (_) {
      ok = false;
    }
    if (!ok) {
      let tabsOnly = false;
      try {
        tabsOnly = await chrome.permissions.request({ permissions: ["tabs"] });
      } catch (_) {}
      if (tabsOnly) {
        showToast(tr().permPartial, false, 4000);
        refreshTabs();
        refreshControl();
        refreshPermissionsBanner();
      } else {
        showToast(tr().permDenied, true, 3200);
      }
      return;
    }
    $("permBanner").classList.add("hidden");
    refreshTabs();
    refreshActivePage();
    refreshControl();
  });

  // ---- Active Page Extraction & Context ----
  async function refreshActivePage() {
    $("pageMeta").textContent = tr().readingPage;
    try {
      const r = await rpc("supervisor.extractPage", { maxChars: 24000 });
      if (r && r.ok && r.data) {
        pageSnap = r.data;
        currentHost = pageSnap.host || "";
        const site = pageSnap.isYouTube ? "YOUTUBE" : (pageSnap.host || "WEB").replace(/^www\./, "").slice(0, 18);
        $("pageSiteBadge").textContent = site;
        $("pageTitle").textContent = pageSnap.title || pageSnap.url;
        const vidNote = pageSnap.videoCount ? ` · 🎬 ${pageSnap.videoCount}` : "";
        $("pageMeta").textContent = `${Math.round((pageSnap.totalChars || 0) / 1000)}${tr().charsUnit}${vidNote}`;
        if (pageSnap.selection) {
          $("pageSelHint").textContent = `${tr().selectedPrefix}: "${pageSnap.selection.slice(0, 90)}"`;
          $("pageSelHint").classList.remove("hidden");
        } else {
          $("pageSelHint").classList.add("hidden");
        }
        $("curHostLabel").textContent = currentHost || "—";
        return pageSnap;
      }
      pageSnap = null;
      const msg = (r && r.error && r.error.message) || tr().pageReadFail;
      $("pageSiteBadge").textContent = "INFO";
      $("pageTitle").textContent = tr().activePage;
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
    const t = tr();
    const feed = $("chatFeed");
    feed.replaceChildren();
    if (!chat.length) {
      feed.append(el("div", "sp-empty", t.emptyChat));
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
        renderRich(body, m.text || (isLive ? t.writing : ""));
        box.append(body);
        if (!isLive && m.text) {
          const foot = el("div", "sp-msgfoot");
          if (m.model) foot.append(el("span", "sp-mtag", m.model));
          const cp = el("button", "sp-btn ghost xs", t.copy);
          cp.onclick = () => { navigator.clipboard.writeText(m.text).catch(() => {}); cp.textContent = "✓"; setTimeout(() => (cp.textContent = tr().copy), 1200); };
          foot.append(cp);
          if (i === lastBot && !streaming) {
            const addRef = (lbl, fn) => {
              const b = el("button", "sp-btn ghost xs", lbl);
              b.onclick = fn;
              foot.append(b);
            };
            const baseOpts = lastAskOpts && lastAskOpts.customSystem ? { customSystem: lastAskOpts.customSystem } : {};
            addRef(t.deeper, () => sendPageQuestion(t.prompts.deeper, baseOpts));
            addRef(t.shorter, () => sendPageQuestion(t.prompts.shorter, baseOpts));
            addRef(t.table, () => sendPageQuestion(t.prompts.table, baseOpts));
            addRef(t.otherModel, () => sendPageQuestion(lastUserPrompt, { ...(lastAskOpts || {}), excludeModels: m.model ? [m.model] : [] }));
          }
          box.append(foot);
        }
        feed.append(box);
      } else {
        const eb = el("div", "sp-msg err");
        eb.append(el("div", null, m.text));
        const foot = el("div", "sp-msgfoot");
        if (m.retry) {
          const rbtn = el("button", "sp-btn ghost xs", t.retry);
          rbtn.onclick = () => sendPageQuestion(m.retry, m.retryOpts || {});
          foot.append(rbtn);
        }
        if (m.isQuota) {
          const cd = el("button", "sp-btn ghost xs", t.resetCd);
          cd.onclick = async () => {
            await rpc("ai.resetCooldowns");
            if (m.retry) sendPageQuestion(m.retry, m.retryOpts || {});
          };
          const opt = el("button", "sp-btn pri xs", t.backupProv);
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
    lastAskOpts = {
      customSystem: opts.customSystem || null,
      maxOut: opts.maxOut || 4096,
      think: opts.think || "low",
      search: !!opts.search,
    };
    chat.push({ role: "user", text: opts.displayUser || q });
    chat.push({ role: "bot", text: "" });
    streaming = true;
    activeTaskId = "sp_" + Date.now().toString(36);
    $("streamStatus").textContent = tr().thinking;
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
  function getQuickPrompt(act) {
    const p = tr().prompts;
    return (p && p[act]) || p.explain;
  }

  async function handleSupervisorAction(act, fromPending = false) {
    if (!act || !act.action) return;
    if (act.ts && act.ts === lastHandledActionTs) return;
    if (act.ts) lastHandledActionTs = act.ts;
    if (!fromPending) {
      rpc("supervisor.consumePendingAction").catch(() => {});
    }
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
      pageSnap = { title: act.pageTitle || tr().selectedPrefix, url: act.pageUrl || "", host: "", selection: act.selectionText, text: act.selectionText, totalChars: act.selectionText.length };
    }
    const basePrompt = getQuickPrompt(act.action);
    const fullQ = act.selectionText
      ? `${basePrompt}\n\n${tr().selectedPrefix}:\n"${act.selectionText}"`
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
      btnDup.textContent = tr().closeDupes(extraDupes);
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
    $("multiCount").textContent = tr().multiSel(selectedTabIds.size);

    const box = $("tabList");
    box.replaceChildren();
    if (!list.length) {
      box.append(el("div", "sp-empty", allTabs.length ? tr().noMatchTabs : tr().needTabsPerm));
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
      meta.onclick = async () => {
        const r = await rpc("tabs.control", { action: "focus", tabId: t.tabId });
        if (r && !r.ok) showToast((r.error && r.error.message) || "Error", true);
      };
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
          const r = await rpc("tabs.control", { action, tabId: t.tabId });
          if (r && !r.ok) showToast((r.error && r.error.message) || "Error", true);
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
    const t = tr();
    switchTab("page");
    $("streamStatus").textContent = t.readingTabs(ids.length);
    const r = await rpc("supervisor.extractMultiTab", { tabIds: ids, maxCharsPerTab: 7000 });
    if (!r || !r.ok || !r.data || !r.data.succeeded) {
      chat.push({ role: "err", text: t.multiReadFail });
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
    const prompt = mode === "compare" ? t.prompts.compare(okItems.length) : t.prompts.synth(okItems.length);
    selectedTabIds.clear();
    renderTabList();
    sendPageQuestion(prompt, {
      customSystem: sys,
      displayUser: `${mode === "compare" ? t.prompts.compareLabel : t.prompts.synthLabel} (${okItems.length}): ${okItems.map((x) => x.page.host).join(", ")}`,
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

  function flashCtrl(msg, isErr = false) {
    showToast(msg, isErr, 3200);
  }

  // ---- Event Wiring ----
  document.querySelectorAll(".sp-tab").forEach((b) => (b.onclick = () => switchTab(b.dataset.tab)));
  document.querySelectorAll(".sp-chip").forEach((b) => (b.onclick = () => sendPageQuestion(getQuickPrompt(b.dataset.act))));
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
    if (r && r.ok) {
      if (r.data && r.data.closedCount) showToast(tr().dupClosed(r.data.closedCount));
      refreshTabs();
    } else {
      showToast((r && r.error && r.error.message) || "Error", true);
    }
  };
  $("btnCompareTabs").onclick = () => runMultiTabAi("compare");
  $("btnSynthTabs").onclick = () => runMultiTabAi("synth");
  $("btnClearSel").onclick = () => { selectedTabIds.clear(); renderTabList(); };

  const triggerSpeed = async () => {
    const r = await rpc("supervisor.toggleUniversalSpeed");
    if (r && r.ok) {
      flashCtrl(r.data.alreadyNative ? tr().speedNative : tr().speedOk);
    } else {
      flashCtrl((r && r.error && r.error.message) || tr().speedErr, true);
    }
  };
  const triggerSelAi = async () => {
    const r = await rpc("supervisor.toggleSelectionAi");
    if (r && r.ok) {
      flashCtrl(tr().selAiOk);
    } else {
      flashCtrl((r && r.error && r.error.message) || tr().selAiErr, true);
    }
  };
  if ($("btnSelAi")) $("btnSelAi").onclick = triggerSelAi;
  if ($("btnCtrlSelAi")) $("btnCtrlSelAi").onclick = triggerSelAi;
  if ($("btnCtrlCloudPush")) {
    $("btnCtrlCloudPush").onclick = async () => {
      flashCtrl(tr().cloudPushing);
      const r = await rpc("cloud.push");
      if (r && r.ok) flashCtrl(tr().cloudOk);
      else flashCtrl((r && r.error && r.error.message) || tr().cloudNeedTok, true);
    };
  }
  $("btnSpeed").onclick = triggerSpeed;
  $("btnCtrlSpeed").onclick = triggerSpeed;
  $("btnOpts").onclick = () => rpc("supervisor.openOptions");
  $("btnCtrlOptions").onclick = () => rpc("supervisor.openOptions");
  $("btnCtrlHealth").onclick = () => { refreshControl(); flashCtrl(tr().healthRefreshed); };
  $("btnCtrlResetCd").onclick = async () => {
    await rpc("ai.resetCooldowns");
    refreshControl();
    flashCtrl(tr().cdCleared);
  };
  $("hostRuleRow").querySelectorAll("button").forEach((b) => {
    b.onclick = async () => {
      if (!currentHost) return flashCtrl(tr().hostMissing, true);
      const acc = b.dataset.acc === "clear" ? null : b.dataset.acc;
      const r = await rpc("policy.setRule", { host: currentHost, access: acc });
      flashCtrl(r && r.ok ? `${currentHost}: ${acc || tr().accClear}` : ((r && r.error && r.error.message) || "Error"), !(r && r.ok));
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
  }
  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== "local") return;
      if (ch.uiStyle || ch.appearance || ch.theme || ch.accent || ch.uiLang) {
        chrome.storage.local.get(["uiLang", "uiStyle", "appearance", "theme", "accent"]).then((s) => {
          if (s && s.uiLang) uiLang = s.uiLang;
          applySpLang();
          applySyncedTheme(s || {});
          renderChat();
          renderTabList();
        }).catch(() => {});
      }
      if (ch.apiKey || ch.model || ch.fallbacks || ch.altBase || ch.altModel || ch.altProviders || ch.quickModel || ch.primaryEngine) {
        refreshModelPicker();
      }
    });
  }

  // ---- Boot ----
  (async () => {
    try {
      const s = await chrome.storage.local.get(["uiLang", "uiStyle", "appearance", "theme", "accent"]);
      if (s && s.uiLang) uiLang = s.uiLang;
      applySpLang();
      applySyncedTheme(s || {});
    } catch (_) {
      applySpLang();
    }
    connectPort();
    renderChat();
    await Promise.all([refreshPermissionsBanner(), refreshActivePage(), refreshTabs(), refreshControl(), refreshModelPicker()]);
    // Consume any pending Context Menu action triggered right before Side Panel opened
    try {
      const p = await rpc("supervisor.consumePendingAction");
      if (p && p.ok && p.data) handleSupervisorAction(p.data, true);
    } catch (_) {}
  })();
})();
