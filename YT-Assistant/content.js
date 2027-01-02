(() => {
  "use strict";
  if (window.__ytaLoaded) return;
  // Do not inject floating HUD/panel/update checks into third-party embedded YouTube iframes
  if (window.top !== window.self && /^\/embed\//.test(location.pathname)) return;
  window.__ytaLoaded = true;

  const VERSION = chrome.runtime.getManifest().version;
  const PERF = {
    eco: { maxChars: 34000, ctxChars: 26000, hist: 6, maxOut: 2200, eco: true },
    balanced: { maxChars: 75000, ctxChars: 58000, hist: 10, maxOut: 4096, eco: false },
    best: { maxChars: 145000, ctxChars: 120000, hist: 14, maxOut: 6144, eco: false },
  };
  const MODES = {
    // fb: asosiy model birinchi bo'lakni shuncha ms ichida bermasa, zaxira modelga o'tiladi.
    // maxOut thinking tokenlarini ham o'z ichiga olgani uchun yetarli zaxira bilan beriladi.
    precise: { maxOut: 3200, full: false, budget: 55000, deep: true, think: "low", fb: 24000, map: false },
    fast: { maxOut: 1400, full: false, budget: 24000, deep: false, think: "minimal", fb: 16000, map: false },
    broad: { maxOut: 4800, full: true, budget: 75000, deep: true, think: "low", fb: 26000, map: false },
    detailed: { maxOut: 8192, full: true, budget: 120000, deep: true, think: "medium", fb: 35000, map: true },
  };
  const FULL_CHARS = 145000;
  const PRESET_API = window.__YTA_PRESETS || {
    PRESET_CATALOG: [{ id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light", r: 8, p: 16, h: 40, colors: { bg: "#F0F4F9", surface: "#FFFFFF", text: "#1C222B", muted: "#536173", accent: "#005FB8", onAccent: "#FFFFFF" }, desc: { uz: "Standart uslub", ru: "Стандартный стиль", en: "Default style" } }],
    DEFAULT_PRESET_ID: "fluent-2",
    resolvePresetId: () => "fluent-2",
    getPreset: () => ({ id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light", colors: { accent: "#005FB8", onAccent: "#FFFFFF" } }),
    renderPresetMiniPreview: () => document.createElement("div"),
  };
  const STYLES = PRESET_API.PRESET_CATALOG.map((p) => p.id);
  const STYLE_LABEL = Object.fromEntries(PRESET_API.PRESET_CATALOG.map((p) => [p.id, p.name]));
  const SYS_FALLBACK = '"Segoe UI", system-ui, -apple-system, sans-serif';
  const FONTS = {
    geist: { label: "Geist Sans", stack: `Geist, Inter, ${SYS_FALLBACK}`, web: "Geist", gf: "Geist:wght@400..700" },
    manrope: { label: "Manrope", stack: `Manrope, Inter, ${SYS_FALLBACK}`, web: "Manrope", gf: "Manrope:wght@400..700" },
    satoshi: { label: "Satoshi", stack: `Satoshi, Inter, ${SYS_FALLBACK}`, web: "Satoshi", fs: "satoshi@400,500,700" },
    jakarta: { label: "Plus Jakarta Sans", stack: `"Plus Jakarta Sans", Inter, ${SYS_FALLBACK}`, web: "Plus Jakarta Sans", gf: "Plus+Jakarta+Sans:wght@400..700" },
    grotesk: { label: "Space Grotesk", stack: `"Space Grotesk", Inter, ${SYS_FALLBACK}`, web: "Space Grotesk", gf: "Space+Grotesk:wght@400..700" },
    inter: { label: "Inter", stack: `Inter, ${SYS_FALLBACK}`, web: "Inter", gf: "Inter:wght@400..700" },
    sora: { label: "Sora", stack: `Sora, Inter, ${SYS_FALLBACK}`, web: "Sora", gf: "Sora:wght@400..700" },
    sans: { label: "Sans Serif", stack: `Roboto, ${SYS_FALLBACK}` },
    serif: { label: "Serif", stack: 'Georgia, "Times New Roman", Times, serif' },
    mono: { label: "Monospace", stack: 'ui-monospace, "SF Mono", Consolas, "Courier New", monospace' },
    montserrat: { label: "Montserrat", stack: `Montserrat, Inter, ${SYS_FALLBACK}`, web: "Montserrat", gf: "Montserrat:wght@400..700" },
    poppins: { label: "Poppins", stack: `Poppins, Inter, ${SYS_FALLBACK}`, web: "Poppins", gf: "Poppins:wght@400;500;600;700" },
  };
  const TR_NAMES = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" };
  const ACCENTS = {
    purple: "#6d5ce8", blue: "#2f6fed", green: "#17a34a", orange: "#ea6a12",
    pink: "#d9367f", red: "#dc2626", teal: "#0d9488", amber: "#d97706",
  };
  const ICON_COLORS = {
    gray: "#8a8a8a", white: "#ffffff", black: "#1f1f1f", red: "#ff0033",
    blue: "#2f6fed", green: "#17a34a", orange: "#ea6a12", purple: "#8b5cf6",
  };
  const isHex = (x) => /^#[0-9a-f]{6}$/i.test(String(x || ""));
  const accentHex = (a) => ACCENTS[a] || (isHex(a) ? a : ACCENTS.purple);
  const iconHex = (a) => ICON_COLORS[a] || (isHex(a) ? a : ICON_COLORS.gray);
  const GLOW_COLORS = {
    violet: "#8b7cff", blue: "#4da3ff", cyan: "#22d3ee", mint: "#34d399",
    pink: "#ff7ac6", rose: "#ff6b8b", amber: "#ffb454", white: "#e8eaff",
  };
  const GLOW_STYLES = [["drift", "gsDrift"], ["breath", "gsBreath"], ["orbit", "gsOrbit"], ["wave", "gsWave"], ["spectrum", "gsSpec"]];
  const GLOW_HOT = "#ff4d5e"; // yuklama oshganda podsvetka shu rangga qarab mayin siljiydi
  const glowHex = (a) => GLOW_COLORS[a] || (isHex(a) ? a : GLOW_COLORS.violet);
  function hueShift(hex, deg) {
    const n = parseInt(hex.slice(1), 16);
    let r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + deg + 360) % 360;
    const l = (mx + mn) / 2, sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r1, g1, b1] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
    return "#" + to(r1) + to(g1) + to(b1);
  }
  const lumOf = (hex) => { const n = parseInt(hex.slice(1), 16); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function mixHex(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
    return "#" + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("");
  }
  const PANEL_DEF = { w: 440, h: 640 };
  const PANEL_MIN = { w: 300, h: 380 };
  function contrastFg(hex) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const L = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    return L > 0.5 ? "#1a1a1a" : "#ffffff";
  }
  const NS = "http://www.w3.org/2000/svg";

  // ---------- Tillar ----------
  const LANGS = ["uz", "ru", "en"];
  const LANG_NAMES = { uz: "o'zbek tili (lotin yozuvi)", ru: "русский язык", en: "English" };
  const I18N = {
    uz: {
      tabSummary: "Xulosa", tabQa: "Savol", tabText: "Matn",
      genSummary: "Xulosa yaratish", regen: "Qayta yaratish",
      summaryEmpty: "Videoning qisqa mazmuni va asosiy fikrlarini oling.",
      qaEmpty: "Video haqida istalgan savol bering. Atama yoki voqea tushunarsiz bo'lsa, izohlab beraman.",
      askPh: "Savol yozing…", loadingSub: "Subtitr yuklanmoqda…", noVideo: "Videoni oching.",
      waitSummary: "Xulosa tayyorlanmoqda…", waitAnswer: "Javob tayyorlanmoqda…",
      sources: "Manbalar", noKey: "API kalit kiritilmagan. Sozlamalarni ochish →", close: "Yopish", sec: "s",
      errNoCaps: "Bu videoda subtitr topilmadi",
      errEmptyResp: "Subtitr yuklanmadi (YouTube bo'sh javob qaytardi)",
      errFail: "Subtitrni olishda xato", errDom: "Transkript paneli orqali ham olinmadi",
      errEmpty: "Subtitr bo'sh",
      errQuotaDay: "Kunlik limit tugadi. Limit Tinch okeani vaqti bilan yarim tunda yangilanadi (Toshkent vaqti bilan taxminan 12:00–13:00). Zaxira model qo'shish uchun API sozlamalarini oching.",
      errQuotaMin: "Daqiqalik limit tugadi. Taxminan {n} soniyadan so'ng qayta urinib ko'ring.",
      errQuotaZero: "Bu model bepul darajada mavjud emas. API sozlamalarida boshqa model tanlang.",
      sTitle: "Sozlamalar", sMode: "Rejim", sLang: "Til", sPlace: "Tugma joylashuvi",
      placeClassic: "Klassik (sahifa burchagi)", sOpacity: "Tugma shaffofligi",
      sSearch: "Internet qidiruvi", sSearchHint: "Savolga tashqi ma'lumot qo'shadi, lekin limitni tezroq sarflaydi.",
      sKey: "Qo'shimcha sozlamalar (model, kalit) →", lightT: "Kunduzgi rejim", darkT: "Tungi rejim",
      settings: "Sozlamalar", back: "Orqaga", searchOn: "Internet qidiruvi yoqilgan", searchOff: "Internet qidiruvi o'chirilgan",
      pTL: "Chap tepa", pTR: "O'ng tepa", pBL: "Chap past", pBR: "O'ng past",
      m_precise: "Aniq", waitAnalysis: "Video chuqur tahlil qilinmoqda", sIcon: "Ikonka rangi",
      sAnim: "Animatsiyalar", sAnimHint: "Ochilish/yopilish, yuklanish va xabar animatsiyalari.",
      fontCyr: "Tanlangan shriftda kirill harflari bo'lmasa, ular Inter shrifti bilan chiziladi.", customColor: "Boshqa rang",
      m_fast: "Tez", m_short: "Qisqa", m_broad: "Keng", m_long: "Uzun", m_detailed: "Batafsil",
      trOrig: "Asl", trProgress: "Tarjima qilinmoqda {i}/{n}…", trWarn: "Tarjima taxminan {n} ta so'rov sarflaydi.", trRetry: "Qayta urinish",
      sFontFam: "Shrift turi", fontNoLoad: "Bu shrift yuklanmadi (YouTube cheklovi bo'lishi mumkin), tizim shrifti ishlatilmoqda.",
      sSize: "Tugma o'lchami",
      sStyle: "Ko'rinish uslubi", styleMin: "Minimal", styleGlass: "Shisha", styleCompact: "Ixcham",
      sAccent: "Tugmalar rangi", sFont: "Matn o'lchami", sPerf: "Limit rejimi",
      perfEco: "Tejamkor", perfBal: "Muvozanat", perfBest: "Sifatli",
      perfHint: "Tejamkor: kam so'rov, avval kichik model, javoblar qisqaroq. Sifatli: asosiy model va to'liqroq javob, lekin limit tezroq tugaydi.",
      waitQuota: "limit tufayli {n} s kutilmoqda…", copy: "Nusxalash", clearChat: "Suhbatni tozalash",
      q1: "Videoning asosiy g'oyasi nima?", q2: "Hozirgi joyni tushuntir", q3: "Murakkab atamalarni tushuntir", q4: "Asosiy faktlar va raqamlar",
      reconn: "Qayta ulanilmoqda", stopT: "To'xtatish", waitFix: "Tarjima aniqlashtirilmoqda…",
      sVision: "Video kadrini ko'rish", sVisionHint: "Savol bilan birga videoning joriy kadrini AI'ga ko'rsatadi (slayd, kod, jadval, ekrandagi matnni tushunish uchun).",
      visionOn: "Kadrni ko'rish yoqilgan (AI joriy ekranni ko'radi)", visionOff: "Kadrni ko'rish o'chirilgan",
      noCapsBanner: "Bu videoda subtitr topilmadi — Gemini ochiq YouTube videosini to'g'ridan-to'g'ri (video+audio+kadr) tahlil qilishga harakat qiladi.",
      regenMsg: "Javobni qayta yaratish", editMsg: "Savolni tahrirlash",
      trackPick: "Subtitr tili", trackAuto: "Avto", retrySub: "Qayta urinish",
      sUpdate: "Yangilanishlar", checkUpd: "Tekshirish", checkingUpd: "Tekshirilmoqda…",
      updFound: "Yangi versiya: v{v}", updNone: "Eng so'nggi versiya (v{v})", updNow: "Yangilash",
      updOpenGh: "GitHub", updErr: "Yangilanishni tekshirib bo'lmadi",
      updPrivate: "GitHub repo yopiq (private). Avto-yangilash uchun uni Public qiling.",
      updHintUs: "Tampermonkey'da «Yangilash» tugmasi 1-bosishda yangi skriptni o'rnatadi.",
      updHintExt: "Chrome/Yandex kengaytma rejimida «Yangilash» yangi .zip arxivni yuklab oladi — uni ochib, kengaytmalar sahifasida ↻ bosing.",
      updAuto: "Yangi", updShortOk: "Eng so'nggi",
      genAiSub: "AI subtitr yaratish (Gemini)", genAiSubCont: "Davomini yaratish", genAiSubBusy: "AI video audioni matnga aylantirmoqda…",
      aiSubBadge: "AI subtitr", aiSubErr: "AI subtitr yaratib bo'lmadi (ochiq YouTube videosi va Gemini API kaliti kerak).", aiSubSaved: "AI subtitr yaratildi va saqlandi", aiSubEmpty: "Subtitr qatorlari ajratilmadi",
      quickModel: "Tez model tanlash", usageDay: "Bugun", tokShort: "tok", reqShort: "so'rov",
      customPrompts: "Shaxsiy promptlar", userStyleLbl: "Shaxsiy AI uslubi", userStylePh: "Masalan: dasturchi darajasida, qisqa bulletlarda javob ber…",
      presetAdd: "Qo'shish", presetNamePh: "Tugma nomi", presetTextPh: "AI uchun tayyor so'rov matni…", presetDel: "O'chirish", presetsBtn: "Shablonlar",
      cropFrame: "Video qismini qirqib olish (kod/slayd)", cropHint: "Video ustida kerakli sohani belgilang · Esc — bekor", cropDone: "Qirqim biriktirildi", cropCancel: "Bekor qilindi",
      bmAdd: "Joriy vaqtni belgilash", bmSaved: "Eslatmaga saqlandi", bmNotePh: "Qisqa izoh (ixtiyoriy)…", bmEmpty: "Bu videoda hali belgi yo'q.", bmTitle: "Belgilar", bmDel: "O'chirish",
      libTitle: "Kutubxona", libSearchPh: "Video, xulosa yoki belgi qidirish…", libEmpty: "Hali saqlangan videolar yo'q.", libOpen: "Ochish", libDel: "O'chirish", libExpAll: "Eksport (.md)", libSum: "Xulosa", libQa: "savol", libBm: "belgi",
      pinVid: "Solishtirishga pin qilish", unpinVid: "Pindan olish", pinAdded: "Solishtirish uchun pin qilindi", pinRemoved: "Pindan olindi", pinMaxVids: "Ko'pi bilan 3 ta video pin qilinadi",
      pinCompare: "Solishtir", pinBarLbl: "Ulangan:", pinNeedSum: "Avval videoning xulosasini yarating (yoki subtitr yuklansin)", pinCompareQ: "Joriy videoni pin qilingan oldingi video(lar) bilan batafsil solishtir: asosiy farqlar, o'xshashliklar, qaysi biri aniqroq va foydaliroq?",
      capLookup: "Subtitrda so'zni bosib tarjima qilish", capLookupHint: "Video ustidagi subtitrda istalgan so'zni bossangiz, video pauza bo'lib tarjima va talaffuzi chiqadi.",
      wordLoading: "Tarjima qilinmoqda…", wordSpeak: "Talaffuz", wordErr: "Tarjima qilib bo'lmadi",
      voiceStart: "Ovozli savol (mikrofon)", voiceStop: "Tinglashni to'xtatish", voiceNoSup: "Bu brauzerda ovozli kiritish qo'llab-quvvatlanmaydi", voiceErr: "Mikrofon xatosi",
      ttsPlay: "Ovozda o'qib berish", ttsStop: "O'qishni to'xtatish",
      sSponsor: "SponsorBlock (reklama o'tkazish)", sbAuto: "Avto o'tkazish", sbHint: "Videodagi homiy reklamalari va keraksiz kirishlarni avtomatik o'tkazib yuboradi.",
      sbSkipped: "{cat} o'tkazildi (+{s}s)", sbUndo: "Qaytarish", sbSkipBtn: "{cat} ni o'tkazish →",
      sbSponsor: "Reklama", sbSelfpromo: "O'z reklamasi", sbIntro: "Kirish", sbOutro: "Xayrlashuv", sbInteraction: "Like/obuna",
      tabAnalyze: "Tahlil", anMusic: "Qo'shiq", anDeep: "Chuqur", anScore: "Baho",
      genAnMusic: "Qo'shiqni chuqur tahlil qilish", genAnDeep: "Videoni chuqur tahlil qilish", genAnScore: "Tuzilma va baho kartasi",
      emptyAnMusic: "Qo'shiqning yashirin ma'nosi, metaforalari, sleng lug'ati, tuzilmasi hamda so'zma-so'z + badiiy tarjimasini oling.",
      emptyAnDeep: "Spikerning maqsadi, argumentlar kuchi, ritorika/manipulyatsiya, qarshi dalillar va vizual-audio ohangni chuqur tahlil qiling.",
      emptyAnScore: "Videoning turi, kayfiyati, murakkabligi, ishonchlilik bahosi va kuchli/zaif tomonlarini kartochkalar shaklida ko'ring.",
      musicDetected: "Qo'shiq aniqlandi", findLyrics: "Qo'shiq matni (LRCLIB)", findingLyrics: "Qo'shiq matni qidirilmoqda…",
      lyricsFoundLrc: "Sinxron qo'shiq matni topildi (LRCLIB)", lyricsNotFound: "LRCLIB'da topilmadi — Gemini audio orqali yaratilmoqda…",
      lyricsBadge: "Sinxron Lyrics", capKaraoke: "Karaoke", expLrc: ".LRC", expSrt: ".SRT",
      aiSubAutoCont: "To'liq video (avto-davom)", aiSubProg: "Yaratilmoqda ({n} qator · {t} gacha)…",
      galActive: "Faol", galPreview: "Ko'rib chiqish:", galApply: "Qo'llash", galCancel: "Bekor qilish", galReset: "Standart",
      galSaved: "Uslub qo'llandi", galReverted: "Avvalgi uslub tiklandi", galResetOk: "Tashqi ko'rinish standartga qaytarildi",
      galSaveErr: "Saqlashda xato — avvalgi uslub saqlandi", galHint: "Kartochkani bosib jonli ko'rib chiqing, so'ng «Qo'llash» bosing.",
      sEffects: "Vizual effektlar", effAuto: "Avto", effReduced: "Yengil", sMotion: "Harakat", motSys: "Tizim", motReduced: "Kamaytirilgan",
      accentPreset: "Uslub rangi", cmdTitle: "Tezkor buyruqlar", cmdPh: "Buyruq yoki uslub qidirish… (Alt+K)", cmdEmpty: "Mos buyruq topilmadi",
      cmdStylePrefix: "Uslub:", splitTrTitle: "Matn / Lyrics",
      heroVideo: "Video yordamchi", heroSong: "Qo'shiq studiyasi", heroQuickSum: "Tezkor xulosa", heroQuickLyrics: "Qo'shiq matni",
      heroSubOk: "Subtitr tayyor", heroSubNone: "Subtitr yo'q · AI audio", moreTools: "Qo'shimcha vositalar",
      lrcSearchPh: "Ijrochi — Qo'shiq nomi (tahrirlash mumkin)…", lrcSearchGo: "Topish",
      aiSubBi: "2-til (Original + Tarjima) ko'rinishida yaratish", styleStudio: "Jonli uslublar studiyasi (16 ta dizayn)",
      refDeep: "Chuqurroq", refShort: "Qisqaroq", refTable: "Jadval qil", refOther: "Boshqa modelda", resetCdBtn: "Limit blokini tozalash",
      refDeepP: "Oldingi javobni yanada chuqurroq, aniq misollar, sabab-oqibatlar va [mm:ss] dalillar bilan kengaytirib ber.",
      refShortP: "Oldingi javobni eng muhim 3-5 qisqa tezisga siqib ber, ortiqcha so'zlarsiz.",
      refTableP: "Oldingi javobdagi asosiy faktlar va nuqtalarni o'qishli Markdown jadvali ko'rinishida tartibla.",
      studioTitle: "Jonli uslublar studiyasi", studioGallery: "Galereya", studioLive: "Jonli ko'rish", studioPrev: "Oldingi uslub", studioNext: "Keyingi uslub",
      exportCfg: "Eksport (.json)", importCfg: "Import (.json)", sBackup: "To'liq zaxira nusxa (Backup)",
      cfgExported: "Zaxira nusxa eksport qilindi (kalitlarsiz)", cfgImported: "Zaxira yuklandi", cfgBad: "Noto'g'ri JSON fayl",
      bkMerge: "Birlashtirish", bkReplace: "Almashtirish", bkHint: "Sozlamalar, saqlangan looplar, belgilar va kutubxona saqlanadi (API kalitlarsiz).",
      bkStatSet: "Sozlama", bkStatLoop: "Loop", bkStatBm: "Belgi", bkStatLib: "Video",
      shTab: "Shadow", shTitle: "Shadowing (Til mashqi)", shListen: "TINGLANG", shSpeak: "TAKRORLANG", shPaused: "PAUZA",
      shStart: "Shadowing boshlash", shStop: "To'xtatish", shNoSubs: "Shadowing uchun avval subtitr kerak (Matn tabidan AI subtitr yaratishingiz mumkin).",
      shRepeats: "Takror:", shPause: "Gapirish pauzasi:", shPauseAuto: "Avto", shAutoNext: "Avto-keyingi ibora",
      shDone: "Shadowing mashqi yakunlandi!", shKey: "Shadowing mashqi (yoqish / o'chirish)",
      shPrev: "Oldingi ibora", shNext: "Keyingi ibora", shReplay: "Qayta tinglash",
      shPracticeDesc: "Har bir subtitr iborasini tinglang, pauzada ovoz chiqarib qaytaring va avtomatik keyingi iboraga o'ting.",
      shPracticed: "Mashq qilindi", shOnToast: "Shadowing yoqildi", shOffToast: "Shadowing to'xtatildi",
      saveSend: "Saqlash va yuborish",
      smSummary: "Xulosa", smChapters: "Boblar", smFact: "Fakt-chek", smStudy: "Konspekt",
      genChapters: "Boblarga ajratish", genFact: "Faktlarni tekshirish", genStudy: "Konspekt va test yaratish",
      emptyChapters: "Videoni AI yordamida mantiqiy boblarga va bosiladigan vaqt belgilariga ajrating.",
      emptyFact: "Videodagi asosiy da'vo, raqam va faktlarni internet manbalari orqali tekshiring.",
      emptyStudy: "Dars yoki foydali videodan tayyor konspekt, atamalar lug'ati va test savollarini oling.",
      commentsOn: "Izohlar tahlili yoqilgan (top izohlar savolga qo'shiladi)", commentsOff: "YouTube izohlarini ham tahlilga qo'shish",
      commentsNone: "Izohlar topilmadi (video ostiga bir oz pastga suring)", qComments: "Izohlarda odamlar nima deyishyapti?", waitComments: "Izohlar yuklanmoqda…",
      pinFrame: "Joriy kadrni savolga biriktirish (4 tagacha)", pinMax: "Ko'pi bilan 4 ta kadr biriktirish mumkin", pinFail: "Kadrni olib bo'lmadi",
      exportMd: "Markdown (.md) yuklab olish",
      trSearchPh: "Matndan qidirish…", trFollow: "Video bilan birga borish",
      capMode: "Video ustida subtitr", capOff: "O'chiq", capOrig: "Asl", capTr: "Tarjima", capBi: "Ikki til", capHint: "Subtitrni to'g'ridan-to'g'ri video pleyer ustida ko'rsatadi.",
      gSub: "Subtitrlar", subKey: "Subtitrni yoqish / o'chirish", subLangLbl: "Subtitr tili", subLangAuto: "Avto",
      capPillOn: "Videoda yarimshaffof til kapsulasi", capPillHint: "Subtitr yoqilganda video tepasida til almashtiruvchi shaffof kapsula chiqadi.",
      capStyleLbl: "Subtitr dizayni", csGlass: "Shisha", csDark: "Qorong'i", csOutline: "Fonsiz", csCinema: "Kino", csLight: "Yorug'",
      capFsLbl: "Shrift o'lchami", capFontLbl: "Subtitr shrifti", capBoldLbl: "Qalin matn (Bold)", capColorLbl: "Matn rangi",
      capBgOpLbl: "Fon shaffofligi", capBottomLbl: "Pastdan balandlik", capMaxWLbl: "Maksimal kenglik",
      capLinesLbl: "Maksimal qatorlar", capLinesAll: "Hammasi", capDesignReset: "Subtitr dizaynini asl holga qaytarish",
      subOnToast: "Subtitr yoqildi", subOffToast: "Subtitr o'chirildi",
      szAuto: "Avto", szCompact: "Ixcham", szMedium: "O'rta", szWide: "Keng", szLarge: "Katta",
      panelFitTip: "Ekranga avtomatik moslash (o'lcham va joyni tiklash)", panelFitOk: "Panel ekranga moslandi",
      lpTabAll: "Hammasi", lpTabAb: "A–B", lpTabTracks: "Treklar", lpTabSaved: "Saqlangan",
      lpSearchPh: "Trek yoki bob qidirish…", lpPrevTrack: "Oldingi trek", lpNextTrack: "Keyingi trek",
      lpNamePh: "Nom (masalan: Solo qismi)…", lpSpeedLbl: "Tezlik:", lpGapLbl: "Pauza:",
      lpJumpA: "A ga o'tish", lpPreviewB: "B−3s sinash", lpDuration: "Uzunligi", lpResetSize: "O'lcham/joyni tiklash",
      lpPlayingNow: "Ijroda", lpEdit: "Tahrirlash", lpShiftBack: "Oldingi bo'lak", lpShiftFwd: "Keyingi bo'lak",
      lpResetCnt: "0 ga", lpGapWait: "Qayta boshlash pauzasi…",
      shMicRec: "Yozish (Mic)", shMicStop: "To'xtatish", shMicPlay: "Ovozni tinglash", shMicScore: "Talaffuz", shMicDenied: "Mikrofon ruxsati berilmadi", shMicUnsup: "Mikrofon bu brauzerda qo'llab-quvvatlanmaydi",
      vcTab: "Lug'at (SRS)", vcSaveWord: "+ Lug'at", vcSavedOk: "Lug'atga saqlandi", vcEmpty: "Hali saqlangan so'zlar yo'q. Subtitrda istalgan so'zni bosib «+ Lug'at» tugmasini bosing.",
      vcDue: "Takrorlashga tayyor", vcReviewStart: "Flashcards mashqi", vcShowAns: "Tarjimani ko'rish", vcAgain: "Qayta", vcHard: "Qiyin", vcGood: "Yaxshi", vcEasy: "Oson", vcAnki: "Anki (.tsv)", vcDone: "Bugungi barcha kartalar takrorlandi!", vcStreak: "Streak", vcToday: "Bugun",
      audTab: "Audio", audBoost: "Ovoz kuchaytirish", audEq: "8-polosali EQ", audFlat: "Tekis", audVoice: "Nutq", audVocal: "Vokal", audBass: "Bass", audPod: "Podkast", audPitch: "Tonni saqlash (Pitch)", audSilence: "Sukunatni o'tkazish", audSilSaved: "Tejaldi", audDub: "AI Dublyaj (Auto-Duck)", audDubOn: "AI Dublyaj yoqildi", audDubOff: "AI Dublyaj o'chirildi", audPip: "2-tilli PiP oyna", audReset: "Audioni tiklash",
      mmTitle: "Interaktiv Mind-Map", mmBtn: "Mind-Map", mmSvg: "SVG yuklash", mmPng: "PNG yuklash", mmEmpty: "Mind-Map uchun avval Xulosa yoki Tahlil yarating.", mmJumpHint: "Vaqtli tugunni bossangiz video shu joyga o'tadi",
      pdfBtn: "PDF / Chop etish", plBtn: "Kurs xulosasi", plNone: "Bu sahifada YouTube Playlist topilmadi.", liveBtn: "Jonli chat tahlili", liveNone: "Jonli efir chati xabarlari topilmadi.", bkStatVocab: "Lug'at",
      tabAudio: "Ovoz",
      aoSetAuto: "Avto-Master (Shu video uchun)", aoSetAutoDesc: "Jonli tahlil asosida shu video uchun maxsus EQ va filtr", aoCustom: "Maxsus sozlama", aoBypassOn: "Asl ovoz (A/B)", aoOffState: "Ovoz filtri o'chiq", aoOrigShort: "Asl (A)", aoAbBtn: "A/B", aoAbTip: "Asl va optimallashgan ovozni jonli taqqoslash", aoPowerTip: "Ovoz optimizatsiyasini yoqish/o'chirish",
      aoScanBtn: "Videoni jonli tahlil qil (Avto-Ovoz)", aoScanShort: "Tahlil", aoSubSmart: "Tavsiya", aoSubModes: "Rejimlar", aoSubPro: "Pro EQ", aoSaveLbl: "Saqlash:", aoSaveOnce: "1 video", aoScanning: "Tahlil qilinmoqda…", aoScanHint: "Videoni ijro etib «Tahlil» tugmasini bosing — chastota, shovqin va L/R balans tekshiriladi.", aoRecTitle: "Video uchun tavsiya etilgan setlar", aoGenreMusic: "Musiqa / Qo'shiq", aoGenrePod: "Podkast / Nutq", aoGenreCin: "Video / Vlog", aoNoDefects: "Ovoz toza — naushnik uchun sayqallash tayyor", aoMetaOnlyHint: "Video pauzada: janr bo'yicha tanlandi (jonli FFT uchun o'ynating)",
      aoIss_lr_imbalance: "1-quloq balans buzilgan", aoIss_too_quiet: "Ovoz juda past", aoIss_too_loud: "Baland / qattiq siqilgan", aoIss_low_rumble: "Past g'uvillash", aoIss_room_mud: "Bo'g'iq xona aks-sadosi", aoIss_weak_voice: "Muallif nutqi zaif", aoIss_harsh_sibilance: "Keskin chiyillash", aoIss_high_hiss: "Mikrofon shivirlashi", aoIss_wide_dynamics: "Katta ovoz farqi", aoIss_thin_bass: "Bass kuchsiz",
      aoModesTitle: "Doimiy naushnik rejimlari", aoCatAll: "Hammasi", aoCatSpeech: "Nutq", aoCatMusic: "Musiqa", aoKeepPerm: "Doimiy", aoKeepCh: "Kanal", aoProTitle: "Pro sozlama (8-polosali EQ, filtrlar, sahna)",
      aoHpf: "G'uvillash kesish", aoLpf: "Shivirlash kesish", aoWidth: "Stereo kenglik", aoComp: "Dinamika:", aoCompOff: "O'chiq", aoCompVoice: "Nutq", aoCompNight: "Tungi", aoCompLim: "Limiter", aoCrossfeed: "Crossfeed",
      aoP_flat: "Tekis (Asl)", aoPD_flat: "O'zgartirishsiz sof asl tovush",
      aoP_podcast: "Podkast / Nutq", aoPD_podcast: "Muallif ovozini tiniqlashtirish",
      aoP_noise_clean: "Shovqin tozalash", aoPD_noise_clean: "G'uvillash va shivirlashni kesish",
      aoP_mic_rescue: "Sifatsiz ovoz", aoPD_mic_rescue: "Bo'g'iq mikrofon nutqini tiklash",
      aoP_ear_safe: "Balandni tozalash", aoPD_ear_safe: "Keskin tovushni yumshatish",
      aoP_night: "Tungi naushnik", aoPD_night: "Baland zarbalarni tekislash",
      aoP_bass: "Bass kuchaytirish", aoPD_bass: "Chuqur zarbali bass va tiniqlik",
      aoP_vocal: "Vokal fokus", aoPD_vocal: "Qo'shiqchi ovozini oldinga olish",
      aoP_instrumental: "Instrumental 3D", aoPD_instrumental: "Keng konsert sahnasi va detal",
      aoP_mono_fix: "Mono (1-quloq)", aoPD_mono_fix: "Bir quloqli ovozni tenglash",
      stThinking: "fikrlamoqda…", stFallback: "ga o'tildi…", stFastRetry: "tezkor rejim…",
      selExplain: "Tushuntir", selPrompt: "Shu parchani tushuntir",
      chSpeed: "Kanal tezligini eslab qolish", chSpeedHint: "Har bir kanal uchun oxirgi tanlangan tezlikni avtomatik eslab qoladi.",
      spLoop: "Qism takrorlash (A–B)", spLoopFull: "To'liq video takrorlash (∞)", spLoopMenu: "Loop Studio oynasi",
      loopStudio: "Loop Studio", loopModeOff: "O'chiq", loopModeFull: "To'liq (∞)", loopModeAb: "Qism (A–B)",
      loopSetA: "A nuqta belgilandi", loopSetB: "A–B takrorlash yoqildi", loopOff: "Takrorlash o'chirildi",
      loopFullOn: "To'liq video takrorlash yoqildi (∞)", loopFullOff: "To'liq takrorlash o'chirildi",
      loopTip: "Loop Studio (To'liq video / A–B qism / Konsert treki)",
      loopNow: "Hozir", loopApply: "A–B Yoqish", loopCurChap: "Joriy trek/bob", loopSave: "+ Saqlash",
      loopSavedOk: "Loop qismi saqlandi", loopLimitLbl: "Takror:", loopCountLbl: "Bajarildi",
      loopChaptersTitle: "Konsert treklari / Boblar (1-bosishda loop)", loopSavedTitle: "Saqlangan qismlar",
      loopNoChapters: "Bu videoda boblar/treklist topilmadi — A va B ni qo'lda belgilang.",
      loopNoSaved: "Hali saqlangan loop yo'q.", loopDoneToast: "Belgilangan takrorlar tugadi",
      loopBadRange: "B vaqti A dan katta bo'lishi kerak",
      spLook: "Tablo ko'rinishi", hmFull: "To'liq", hmMini: "Ixcham", hmPill: "Faqat tezlik",
      hsGlass: "Shisha", hsLight: "Yorug'", hsSolid: "Rangli", hsText: "Matn", hsNeon: "Neon",
      spSize: "Tablo o'lchami", spFs: "Raqam shrifti o'lchami", spFont: "Tablo shrifti", spFontDef: "Standart", spXs: "Ko'paytirish belgisi", spDec: "Kasr ajratgich",
      animOff: "O'chiq", animSoft: "Yumshoq", animFull: "To'liq",
      obTitle: "Bir marta ulang, keyin o'zi ishlaydi", obSub: "YT Assistant Google'ning bepul AI xizmatidan foydalanadi. Buning uchun shaxsiy «kalit» kerak: olish taxminan 1 daqiqa, bepul, bank kartasi kerak emas.",
      obS1: "Google AI Studio'ni oching va Google hisobingiz bilan kiring", obOpen: "Google AI Studio'ni ochish",
      obS2: "«Create API key» (Kalit yaratish) tugmasini bosing, so'ng kalit yonidagi nusxa belgisini (Copy) bosing",
      obS3: "Nusxalangan kalitni shu yerga qo'ying", obPh: "Kalitni shu yerga qo'ying (Ctrl+V)", obPaste: "Nusxadan qo'yish",
      obCheck: "Tekshirilmoqda…", obOk: "Ulandi! Endi savol bering.", obCtrlV: "Brauzer nusxa buferiga ruxsat bermadi: maydonni bosib, Ctrl+V bosing.",
      obBad: "Kalit noto'g'ri ko'rinadi. Uni to'liq nusxalab, qayta qo'ying (odatda «AIza…» bilan boshlanadi).",
      obRegion: "Google bu hududda bepul AI xizmatini bermayotgan bo'lishi mumkin. VPN yoqib, qayta urinib ko'ring.",
      obNet: "Internetga ulanib bo'lmadi. Ulanishni tekshirib, qayta urinib ko'ring.", obOther: "Tekshirib bo'lmadi:",
      obWhy: "Nega kalit kerak va bu xavfsizmi?", obWhyText: "Kalit — Google AI xizmatiga shaxsiy kirish kodingiz. U faqat shu kompyuteringizdagi brauzerda saqlanadi va faqat Google'ga yuboriladi. Bepul limit sizning hisobingizdan hisoblanadi. Uni hech kimga bermang.",
      obCancel: "Bekor qilish",
      connTitle: "Ulanish", connKey: "Shaxsiy Gemini kaliti ulangan", connAlt: "Muqobil AI provayder ulangan", connNone: "Ulanmagan", connChange: "Shaxsiy kalitni ulash / almashtirish",
      gUi: "Interfeys", gBtn: "Tugma (ikonka)", gBot: "Chatbot", gVid: "Video boshqaruv paneli", sumOff: "O'chiq", sumSearchOn: "qidiruv yoqiq", sumSearchOff: "qidiruvsiz",
      spPanel: "Panel", spKeys: "Tugmalar va qiymatlar", spPos: "Panel joylashuvi (video ichida)", spPosHint: "Panelni video ustida sudrab ham ko'chirish mumkin.", spPosReset: "Asl joyiga qaytarish",
      spColor: "Panel rangi", spColorAuto: "Avto (asosiy rang)", cDefMode: "Javob rejimi", sumSoftNote: "yumshoq",
      mh_fast: "Tez: 1-3 jumlada bevosita javob", mh_precise: "Aniq: javob + dalil [mm:ss], Aytilgan/Xulosa", mh_broad: "Keng: voqea hikoyasi, kontekst bilan", mh_detailed: "Batafsil: xronologiya, shaxslar, faktlar, yashirin ma'no",
      gStyle: "Dinamik effekt", gsDrift: "Suzish", gsBreath: "Nafas", gsOrbit: "Aylanish", gsWave: "To'lqin", gsSpec: "Kamalak",
      sSpeed: "Video tezligi", spHud: "Suzuvchi tezlik tabloi", spHudHint: "Video ustida surib qo'yiladigan tablo.",
      spStep: "Qadam", spUp: "Tezlikni oshirish", spDown: "Tezlikni kamaytirish", spPreset: "Doimiy tezlik", spNormal: "Normal tezlik (1×)",
      spFwd: "Oldinga o'tkazish", spBack: "Orqaga o'tkazish",
      keyHint: "Maydonni bosib, so'ng kerakli tugmani bosing. Backspace: tozalash, Esc: bekor.", keyPress: "Tugmani bosing…", keyNone: "Tanlanmagan", keyClear: "Tozalash",
      hudTitle: "Tezlik", hudEdit: "Sozlash", hudMin: "Kichraytirish", hudHide: "Yopish", hudNormal: "Normal",
      sGlow: "Podsvetka", glowHint: "Interfeys atrofida mayin yorug'lik.",
      gMode: "Podsvetka rejimi", gStatic: "Statik", gDynamic: "Dinamik",
      gDynHint: "Dinamik: bot o'ylayotganda yuklamaga qarab asta qizaradi, tinch holatda sekin suzib turadi. Statik: doimiy bir xil mayin yorug'lik.",
      gColor: "Podsvetka rangi", gLevel: "Yorqinlik",
      sPanel: "Interfeys o'lchami", pW: "Kenglik", pH: "Balandlik", pReset: "Asl o'lchamga qaytarish", resizeT: "O'lchamni o'zgartirish (ikki marta bosing: asl o'lcham)",
    },
    ru: {
      tabSummary: "Саммари", tabQa: "Вопросы", tabText: "Текст",
      genSummary: "Создать саммари", regen: "Создать заново",
      summaryEmpty: "Получите краткое содержание видео и основные мысли.",
      qaEmpty: "Задайте любой вопрос о видео. Если термин или событие непонятны, я объясню.",
      askPh: "Напишите вопрос…", loadingSub: "Загружаются субтитры…", noVideo: "Откройте видео.",
      waitSummary: "Готовлю саммари…", waitAnswer: "Готовлю ответ…",
      sources: "Источники", noKey: "API-ключ не указан. Открыть настройки →", close: "Закрыть", sec: "с",
      errNoCaps: "У видео не найдены субтитры",
      errEmptyResp: "Субтитры не загрузились (YouTube вернул пустой ответ)",
      errFail: "Ошибка получения субтитров", errDom: "Не удалось получить и через панель транскрипта",
      errEmpty: "Субтитры пусты",
      errQuotaDay: "Дневной лимит исчерпан. Лимит обновляется в полночь по тихоокеанскому времени (около 12:00–13:00 по Ташкенту). Чтобы добавить запасную модель, откройте настройки API.",
      errQuotaMin: "Минутный лимит исчерпан. Повторите примерно через {n} с.",
      errQuotaZero: "Эта модель недоступна на бесплатном уровне. Выберите другую модель в настройках API.",
      sTitle: "Настройки", sMode: "Режим", sLang: "Язык", sPlace: "Положение кнопки",
      placeClassic: "Классическое (угол страницы)", sOpacity: "Прозрачность кнопки",
      sSearch: "Поиск в интернете", sSearchHint: "Добавляет внешнюю информацию к ответу, но быстрее расходует лимит.",
      sKey: "API-ключ и модели →", lightT: "Дневной режим", darkT: "Ночной режим",
      settings: "Настройки", back: "Назад", searchOn: "Поиск в интернете включён", searchOff: "Поиск в интернете выключен",
      pTL: "Слева сверху", pTR: "Справа сверху", pBL: "Слева снизу", pBR: "Справа снизу",
      m_precise: "Точно", waitAnalysis: "Глубокий анализ видео", sIcon: "Цвет значка",
      sAnim: "Анимации", sAnimHint: "Анимации открытия/закрытия, загрузки и сообщений.",
      fontCyr: "Если в выбранном шрифте нет кириллицы, эти буквы рисуются шрифтом Inter.", customColor: "Свой цвет",
      m_fast: "Быстро", m_short: "Кратко", m_broad: "Развёрнуто", m_long: "Длинно", m_detailed: "Подробно",
      trOrig: "Оригинал", trProgress: "Перевожу {i}/{n}…", trWarn: "Перевод потратит примерно {n} запросов.", trRetry: "Повторить",
      sFontFam: "Шрифт", fontNoLoad: "Этот шрифт не загрузился (возможно, ограничение YouTube), используется системный.",
      sSize: "Размер кнопки",
      sStyle: "Стиль оформления", styleMin: "Минимал", styleGlass: "Стекло", styleCompact: "Компакт",
      sAccent: "Цвет кнопок", sFont: "Размер текста", sPerf: "Режим лимита",
      perfEco: "Экономный", perfBal: "Баланс", perfBest: "Качество",
      perfHint: "Экономный: меньше запросов, сначала малая модель, ответы короче. Качество: основная модель и полные ответы, но лимит расходуется быстрее.",
      waitQuota: "из-за лимита ждём {n} с…", copy: "Копировать", clearChat: "Очистить чат",
      q1: "В чём главная идея видео?", q2: "Объясни этот момент", q3: "Объясни сложные термины", q4: "Главные факты и цифры",
      reconn: "Переподключение", stopT: "Остановить", waitFix: "Уточняю перевод…",
      sVision: "Зрение (кадр видео)", sVisionHint: "Отправляет текущий кадр видео вместе с вопросом (для слайдов, кода, графиков и текста на экране).",
      visionOn: "Зрение включено (ИИ видит текущий кадр)", visionOff: "Зрение выключено",
      noCapsBanner: "Субтитры не найдены — Gemini попробует проанализировать видео напрямую (видео+аудио+кадр).",
      regenMsg: "Перегенерировать ответ", editMsg: "Редактировать вопрос",
      trackPick: "Язык субтитров", trackAuto: "Авто", retrySub: "Повторить",
      sUpdate: "Обновления", checkUpd: "Проверить", checkingUpd: "Проверка…",
      updFound: "Доступна версия: v{v}", updNone: "Последняя версия (v{v})", updNow: "Обновить",
      updOpenGh: "GitHub", updErr: "Не удалось проверить обновления",
      updPrivate: "GitHub-репозиторий закрыт (private). Сделайте его Public для автообновления.",
      updHintUs: "В Tampermonkey кнопка «Обновить» открывает установку новой версии в 1 клик.",
      updHintExt: "В режиме расширения Chrome/Яндекс скачивается новый .zip — обновите папку и нажмите ↻.",
      updAuto: "Новая", updShortOk: "Актуально",
      genAiSub: "Создать AI-субтитры (Gemini)", genAiSubCont: "Продолжить субтитры", genAiSubBusy: "ИИ распознаёт аудио видео…",
      aiSubBadge: "AI-субтитры", aiSubErr: "Не удалось создать AI-субтитры (нужно открытое видео YouTube и ключ Gemini).", aiSubSaved: "AI-субтитры созданы и сохранены", aiSubEmpty: "Строки субтитров не распознаны",
      quickModel: "Быстрый выбор модели", usageDay: "Сегодня", tokShort: "ток", reqShort: "запр",
      customPrompts: "Свои промпты", userStyleLbl: "Личный стиль ИИ", userStylePh: "Например: объясняй как для разработчика, кратко по пунктам…",
      presetAdd: "Добавить", presetNamePh: "Название кнопки", presetTextPh: "Текст готового запроса…", presetDel: "Удалить", presetsBtn: "Шаблоны",
      cropFrame: "Вырезать область видео (код/слайд)", cropHint: "Выделите область на видео · Esc — отмена", cropDone: "Фрагмент прикреплён", cropCancel: "Отменено",
      bmAdd: "Закладка на текущий момент", bmSaved: "Сохранено в закладки", bmNotePh: "Короткая заметка (необязательно)…", bmEmpty: "В этом видео пока нет закладок.", bmTitle: "Закладки", bmDel: "Удалить",
      libTitle: "Библиотека", libSearchPh: "Поиск видео, саммари и закладок…", libEmpty: "Сохранённых видео пока нет.", libOpen: "Открыть", libDel: "Удалить", libExpAll: "Экспорт (.md)", libSum: "Саммари", libQa: "вопр.", libBm: "закл.",
      pinVid: "Закрепить для сравнения", unpinVid: "Открепить", pinAdded: "Закреплено для сравнения", pinRemoved: "Откреплено", pinMaxVids: "Максимум 3 видео для сравнения",
      pinCompare: "Сравнить", pinBarLbl: "Сравнение:", pinNeedSum: "Сначала создайте саммари или дождитесь субтитров", pinCompareQ: "Подробно сравни текущее видео с закреплённым(и) видео: главные отличия, сходства, что точнее и полезнее?",
      capLookup: "Перевод слова по клику в субтитрах", capLookupHint: "Нажмите на любое слово в субтитрах на видео — воспроизведение встанет на паузу и появится перевод с произношением.",
      wordLoading: "Перевожу…", wordSpeak: "Произнести", wordErr: "Не удалось перевести",
      voiceStart: "Голосовой вопрос (микрофон)", voiceStop: "Остановить запись", voiceNoSup: "Голосовой ввод не поддерживается в этом браузере", voiceErr: "Ошибка микрофона",
      ttsPlay: "Озвучить ответ", ttsStop: "Остановить озвучку",
      sSponsor: "SponsorBlock (пропуск рекламы)", sbAuto: "Автопропуск", sbHint: "Автоматически пропускает спонсорские вставки, интро и призывы подписаться.",
      sbSkipped: "Пропущено: {cat} (+{s}с)", sbUndo: "Вернуть", sbSkipBtn: "Пропустить: {cat} →",
      sbSponsor: "Реклама", sbSelfpromo: "Самореклама", sbIntro: "Интро", sbOutro: "Концовка", sbInteraction: "Лайк/подписка",
      tabAnalyze: "Анализ", anMusic: "Песня", anDeep: "Глубокий", anScore: "Оценка",
      genAnMusic: "Глубокий разбор песни", genAnDeep: "Глубокий анализ видео", genAnScore: "Карта структуры и оценки",
      emptyAnMusic: "Скрытый смысл, метафоры, словарь сленга, музыкальная структура и дословный + художественный перевод.",
      emptyAnDeep: "Цель автора, сила аргументов, риторика/манипуляции, контраргументы и аудиовизуальный разбор.",
      emptyAnScore: "Тип контента, тон, сложность, оценка глубины и сильные/слабые стороны в наглядных карточках.",
      musicDetected: "Обнаружена песня", findLyrics: "Текст песни (LRCLIB)", findingLyrics: "Поиск текста песни…",
      lyricsFoundLrc: "Найден синхронный текст (LRCLIB)", lyricsNotFound: "Нет в LRCLIB — создаю через Gemini…",
      lyricsBadge: "Синхр. текст", capKaraoke: "Караоке", expLrc: ".LRC", expSrt: ".SRT",
      aiSubAutoCont: "Всё видео (авто-продолжение)", aiSubProg: "Создание ({n} строк · до {t})…",
      galActive: "Активен", galPreview: "Предпросмотр:", galApply: "Применить", galCancel: "Отмена", galReset: "Сброс",
      galSaved: "Стиль применён", galReverted: "Предыдущий стиль восстановлен", galResetOk: "Оформление сброшено к стандарту",
      galSaveErr: "Ошибка сохранения — восстановлен прежний стиль", galHint: "Нажмите карточку для предпросмотра, затем «Применить».",
      sEffects: "Эффекты", effAuto: "Авто", effReduced: "Лёгкий", sMotion: "Анимация", motSys: "Система", motReduced: "Минимум",
      accentPreset: "Цвет стиля", cmdTitle: "Быстрые команды", cmdPh: "Поиск команды или стиля… (Alt+K)", cmdEmpty: "Команды не найдены",
      cmdStylePrefix: "Стиль:", splitTrTitle: "Текст / Lyrics",
      heroVideo: "Ассистент видео", heroSong: "Студия песни", heroQuickSum: "Быстрое саммари", heroQuickLyrics: "Текст песни",
      heroSubOk: "Субтитры готовы", heroSubNone: "Без субтитров · AI аудио", moreTools: "Ещё инструменты",
      lrcSearchPh: "Исполнитель — Название песни (можно править)…", lrcSearchGo: "Найти",
      aiSubBi: "Создать в 2 строках (Оригинал + Перевод)", styleStudio: "Живая студия стилей (16 дизайнов)",
      refDeep: "Глубже", refShort: "Короче", refTable: "В таблицу", refOther: "Другой моделью", resetCdBtn: "Сбросить блок лимита",
      refDeepP: "Раскрой предыдущий ответ глубже: добавь конкретные примеры, причинно-следственные связи и таймкоды [mm:ss].",
      refShortP: "Сожми предыдущий ответ до 3-5 самых важных коротких тезисов без воды.",
      refTableP: "Оформи ключевые факты из предыдущего ответа в виде аккуратной Markdown-таблицы.",
      studioTitle: "Живая студия стилей", studioGallery: "Галерея", studioLive: "Живой просмотр", studioPrev: "Предыдущий стиль", studioNext: "Следующий стиль",
      exportCfg: "Экспорт (.json)", importCfg: "Импорт (.json)", sBackup: "Полная резервная копия",
      cfgExported: "Резервная копия экспортирована (без ключей)", cfgImported: "Резервная копия загружена", cfgBad: "Неверный JSON-файл",
      bkMerge: "Объединить", bkReplace: "Заменить", bkHint: "Сохраняются настройки, петли, закладки и библиотека (без API-ключей).",
      bkStatSet: "Настр.", bkStatLoop: "Петли", bkStatBm: "Закл.", bkStatLib: "Видео",
      shTab: "Shadow", shTitle: "Shadowing (Речевая практика)", shListen: "СЛУШАЙТЕ", shSpeak: "ПОВТОРЯЙТЕ", shPaused: "ПАУЗА",
      shStart: "Начать Shadowing", shStop: "Остановить", shNoSubs: "Для Shadowing нужны субтитры (их можно создать через AI во вкладке Текст).",
      shRepeats: "Повторы:", shPause: "Пауза речи:", shPauseAuto: "Авто", shAutoNext: "Авто-переход к следующей фразе",
      shDone: "Тренировка Shadowing завершена!", shKey: "Режим Shadowing (вкл / выкл)",
      shPrev: "Предыдущая фраза", shNext: "Следующая фраза", shReplay: "Повторить фразу",
      shPracticeDesc: "Слушайте каждую фразу субтитров, повторяйте вслух во время паузы и переходите дальше автоматически.",
      shPracticed: "Отработано", shOnToast: "Shadowing включён", shOffToast: "Shadowing остановлен",
      saveSend: "Сохранить и отправить",
      smSummary: "Саммари", smChapters: "Главы", smFact: "Фактчек", smStudy: "Конспект",
      genChapters: "Разбить на главы", genFact: "Проверить факты", genStudy: "Создать конспект и тест",
      emptyChapters: "Разбейте видео на логические главы с кликабельными метками времени.",
      emptyFact: "Проверьте главные утверждения, цифры и факты из видео через поиск в интернете.",
      emptyStudy: "Получите структурированный конспект, словарь терминов и вопросы для самопроверки.",
      commentsOn: "Анализ комментариев включён (топ-комментарии добавляются к вопросу)", commentsOff: "Добавить анализ комментариев YouTube",
      commentsNone: "Комментарии не найдены (прокрутите немного вниз под видео)", qComments: "Что люди пишут в комментариях?", waitComments: "Загружаются комментарии…",
      pinFrame: "Прикрепить текущий кадр к вопросу (до 4)", pinMax: "Можно прикрепить не более 4 кадров", pinFail: "Не удалось захватить кадр",
      exportMd: "Скачать Markdown (.md)",
      trSearchPh: "Поиск по тексту…", trFollow: "Следить за видео",
      capMode: "Субтитры поверх видео", capOff: "Выкл", capOrig: "Оригинал", capTr: "Перевод", capBi: "Два языка", capHint: "Показывает субтитры прямо поверх видеоплеера.",
      gSub: "Субтитры", subKey: "Включить / выключить субтитры", subLangLbl: "Язык субтитров", subLangAuto: "Авто",
      capPillOn: "Полупрозрачная капсула языка на видео", capPillHint: "При включении субтитров поверх видео появляется капсула быстрого выбора языка.",
      capStyleLbl: "Дизайн субтитров", csGlass: "Стекло", csDark: "Тёмный", csOutline: "Без фона", csCinema: "Кино", csLight: "Светлый",
      capFsLbl: "Размер шрифта", capFontLbl: "Шрифт субтитров", capBoldLbl: "Жирный текст", capColorLbl: "Цвет текста",
      capBgOpLbl: "Непрозрачность фона", capBottomLbl: "Высота от низа", capMaxWLbl: "Макс. ширина",
      capLinesLbl: "Макс. строк", capLinesAll: "Все", capDesignReset: "Сбросить дизайн субтитров",
      subOnToast: "Субтитры включены", subOffToast: "Субтитры выключены",
      szAuto: "Авто", szCompact: "Компакт", szMedium: "Средний", szWide: "Широкий", szLarge: "Большой",
      panelFitTip: "Автоподгонка под экран (сбросить размер и позицию)", panelFitOk: "Панель подогнана под экран",
      lpTabAll: "Все", lpTabAb: "A–B", lpTabTracks: "Треки", lpTabSaved: "Сохранён.",
      lpSearchPh: "Поиск трека или главы…", lpPrevTrack: "Предыдущий трек", lpNextTrack: "Следующий трек",
      lpNamePh: "Название (напр.: Соло)…", lpSpeedLbl: "Скорость:", lpGapLbl: "Пауза:",
      lpJumpA: "К точке A", lpPreviewB: "Тест B−3s", lpDuration: "Длина", lpResetSize: "Сброс размера/позиции",
      lpPlayingNow: "Играет", lpEdit: "Изменить", lpShiftBack: "Сдвиг назад", lpShiftFwd: "Сдвиг вперёд",
      lpResetCnt: "Сброс", lpGapWait: "Пауза перед повтором…",
      shMicRec: "Запись (Mic)", shMicStop: "Стоп", shMicPlay: "Прослушать", shMicScore: "Точность", shMicDenied: "Нет доступа к микрофону", shMicUnsup: "Микрофон не поддерживается в браузере",
      vcTab: "Словарь (SRS)", vcSaveWord: "+ Словарь", vcSavedOk: "Сохранено в словарь", vcEmpty: "Словарь пока пуст. Нажмите любое слово в субтитрах и выберите «+ Словарь».",
      vcDue: "К повторению", vcReviewStart: "Учить карточки", vcShowAns: "Показать перевод", vcAgain: "Снова", vcHard: "Трудно", vcGood: "Хорошо", vcEasy: "Легко", vcAnki: "Anki (.tsv)", vcDone: "Все карточки на сегодня повторены!", vcStreak: "Серия", vcToday: "Сегодня",
      audTab: "Аудио", audBoost: "Усиление громкости", audEq: "8-полосный EQ", audFlat: "Ровный", audVoice: "Речь", audVocal: "Вокал", audBass: "Бас", audPod: "Подкаст", audPitch: "Сохранять тон (Pitch)", audSilence: "Пропуск тишины", audSilSaved: "Сэкономлено", audDub: "ИИ-дубляж (Auto-Duck)", audDubOn: "ИИ-дубляж включён", audDubOff: "ИИ-дубляж выключен", audPip: "PiP с 2 субтитрами", audReset: "Сброс аудио",
      mmTitle: "Интерактивный Mind-Map", mmBtn: "Mind-Map", mmSvg: "Скачать SVG", mmPng: "Скачать PNG", mmEmpty: "Сначала создайте Резюме или Анализ для Mind-Map.", mmJumpHint: "Нажмите узел с временем, чтобы перейти к моменту видео",
      pdfBtn: "PDF / Печать", plBtn: "Обзор курса", plNone: "Плейлист YouTube на странице не найден.", liveBtn: "Анализ лайв-чата", liveNone: "Сообщения лайв-чата не найдены.", bkStatVocab: "Словарь",
      tabAudio: "Звук",
      aoSetAuto: "Авто-Мастер (для этого видео)", aoSetAutoDesc: "Индивидуальный EQ и фильтры под это видео", aoCustom: "Своя настройка", aoBypassOn: "Оригинал (A/B)", aoOffState: "Обработка выкл.", aoOrigShort: "Ориг (A)", aoAbBtn: "A/B", aoAbTip: "Сравнить оригинал и оптимизированный звук", aoPowerTip: "Включить/выключить оптимизацию звука",
      aoScanBtn: "Анализ видео (Авто-Звук)", aoScanShort: "Анализ", aoSubSmart: "Советы", aoSubModes: "Режимы", aoSubPro: "Pro EQ", aoSaveLbl: "Память:", aoSaveOnce: "1 видео", aoScanning: "Анализирую…", aoScanHint: "Запустите видео и нажмите «Анализ» — проверим спектр, шум и баланс Л/П.", aoRecTitle: "Рекомендуемые сеты для видео", aoGenreMusic: "Музыка / Песня", aoGenrePod: "Подкаст / Речь", aoGenreCin: "Видео / Влог", aoNoDefects: "Чистый звук — сеты улучшения готовы", aoMetaOnlyHint: "Пауза: подобрано по жанру (включите видео для FFT)",
      aoIss_lr_imbalance: "Разбаланс Л/П", aoIss_too_quiet: "Тихий звук", aoIss_too_loud: "Перегруз / громко", aoIss_low_rumble: "Низкий гул", aoIss_room_mud: "Гул комнаты", aoIss_weak_voice: "Слабый голос", aoIss_harsh_sibilance: "Резкие сибилянты", aoIss_high_hiss: "Шип микрофона", aoIss_wide_dynamics: "Скачки громкости", aoIss_thin_bass: "Мало баса",
      aoModesTitle: "Постоянные режимы (Наушники)", aoCatAll: "Все", aoCatSpeech: "Речь", aoCatMusic: "Музыка", aoKeepPerm: "Всегда", aoKeepCh: "Канал", aoProTitle: "Про-настройка (8-полос. EQ, фильтры, сцена)",
      aoHpf: "Срез гула (HPF)", aoLpf: "Срез шипа (LPF)", aoWidth: "Ширина стерео", aoComp: "Динамика:", aoCompOff: "Выкл", aoCompVoice: "Речь", aoCompNight: "Ночь", aoCompLim: "Лимитер", aoCrossfeed: "Crossfeed",
      aoP_flat: "Ровный (Ориг.)", aoPD_flat: "Чистый звук без обработки",
      aoP_podcast: "Подкаст / Речь", aoPD_podcast: "Чёткий голос без гула комнаты",
      aoP_noise_clean: "Убрать шум", aoPD_noise_clean: "Срез гула и шипа микрофона",
      aoP_mic_rescue: "Плохой микрофон", aoPD_mic_rescue: "Спасение глухой и тихой речи",
      aoP_ear_safe: "Смягчить резкость", aoPD_ear_safe: "Мягкий звук без усталости ушей",
      aoP_night: "Ночной режим", aoPD_night: "Выравнивание тихих и громких пиков",
      aoP_bass: "Усилить бас", aoPD_bass: "Плотный бас и чистая середина",
      aoP_vocal: "Фокус на вокал", aoPD_vocal: "Голос певца на переднем плане",
      aoP_instrumental: "Инструментал 3D", aoPD_instrumental: "Широкая сцена и прозрачность",
      aoP_mono_fix: "Моно (1 ухо)", aoPD_mono_fix: "Исправление звука в одном ухе",
      stThinking: "думает…", stFallback: "переход…", stFastRetry: "быстрый режим…",
      selExplain: "Объяснить", selPrompt: "Объясни этот фрагмент",
      chSpeed: "Запоминать скорость для канала", chSpeedHint: "Автоматически запоминает выбранную скорость для каждого YouTube-канала.",
      spLoop: "Повтор фрагмента (A–B)", spLoopFull: "Повтор всего видео (∞)", spLoopMenu: "Окно Loop Studio",
      loopStudio: "Loop Studio", loopModeOff: "Выкл", loopModeFull: "Всё видео (∞)", loopModeAb: "Фрагмент (A–B)",
      loopSetA: "Точка A задана", loopSetB: "Повтор A–B включён", loopOff: "Повтор выключен",
      loopFullOn: "Полный повтор видео включён (∞)", loopFullOff: "Полный повтор выключен",
      loopTip: "Loop Studio (Всё видео / Фрагмент A–B / Трек концерта)",
      loopNow: "Сейчас", loopApply: "Вкл A–B", loopCurChap: "Текущий трек", loopSave: "+ Сохранить",
      loopSavedOk: "Фрагмент сохранён", loopLimitLbl: "Повторы:", loopCountLbl: "Кругов",
      loopChaptersTitle: "Треки концерта / Главы (повтор в 1 клик)", loopSavedTitle: "Сохранённые фрагменты",
      loopNoChapters: "Главы не найдены — задайте точки A и B вручную.",
      loopNoSaved: "Сохранённых повторов пока нет.", loopDoneToast: "Заданные повторы завершены",
      loopBadRange: "Время B должно быть больше A",
      spLook: "Вид панели", hmFull: "Полная", hmMini: "Компактная", hmPill: "Только скорость",
      hsGlass: "Стекло", hsLight: "Светлая", hsSolid: "Цветная", hsText: "Текст", hsNeon: "Неон",
      spSize: "Размер панели", spFs: "Размер шрифта цифр", spFont: "Шрифт панели", spFontDef: "Стандартный", spXs: "Знак умножения", spDec: "Десятичный разделитель",
      animOff: "Выкл", animSoft: "Мягкие", animFull: "Полные",
      obTitle: "Подключите один раз, дальше всё само", obSub: "YT Assistant использует бесплатный ИИ-сервис Google. Для этого нужен личный «ключ»: получить его можно примерно за 1 минуту, бесплатно, банковская карта не нужна.",
      obS1: "Откройте Google AI Studio и войдите в свой аккаунт Google", obOpen: "Открыть Google AI Studio",
      obS2: "Нажмите «Create API key» (Создать ключ), затем значок копирования (Copy) рядом с ключом",
      obS3: "Вставьте скопированный ключ сюда", obPh: "Вставьте ключ сюда (Ctrl+V)", obPaste: "Вставить из буфера",
      obCheck: "Проверяю…", obOk: "Подключено! Теперь задайте вопрос.", obCtrlV: "Браузер не дал доступ к буферу обмена: нажмите на поле и нажмите Ctrl+V.",
      obBad: "Ключ выглядит неверным. Скопируйте его полностью и вставьте снова (обычно начинается с «AIza…»).",
      obRegion: "Возможно, Google не предоставляет бесплатный ИИ в этом регионе. Включите VPN и попробуйте снова.",
      obNet: "Не удалось подключиться к интернету. Проверьте соединение и повторите.", obOther: "Не удалось проверить:",
      obWhy: "Зачем нужен ключ и безопасно ли это?", obWhyText: "Ключ — ваш личный код доступа к ИИ-сервису Google. Он хранится только в браузере на этом компьютере и отправляется только в Google. Бесплатный лимит считается по вашему аккаунту. Никому его не передавайте.",
      obCancel: "Отмена",
      connTitle: "Подключение", connKey: "Личный ключ Gemini подключён", connAlt: "Подключён сторонний ИИ-провайдер", connNone: "Не подключено", connChange: "Подключить / сменить личный ключ",
      gUi: "Интерфейс", gBtn: "Кнопка (значок)", gBot: "Чат-бот", gVid: "Панель управления видео", sumOff: "Выкл", sumSearchOn: "поиск вкл", sumSearchOff: "без поиска",
      spPanel: "Панель", spKeys: "Клавиши и значения", spPos: "Положение панели (в видео)", spPosHint: "Панель можно перетащить прямо поверх видео.", spPosReset: "Вернуть на место",
      spColor: "Цвет панели", spColorAuto: "Авто (основной цвет)", cDefMode: "Режим ответа", sumSoftNote: "мягкие",
      mh_fast: "Быстро: ответ в 1-3 предложениях", mh_precise: "Точно: ответ + доказательства [мм:сс]", mh_broad: "Широко: рассказ о событии с контекстом", mh_detailed: "Подробно: хронология, люди, факты, скрытый смысл",
      gStyle: "Динамический эффект", gsDrift: "Дрейф", gsBreath: "Дыхание", gsOrbit: "Орбита", gsWave: "Волна", gsSpec: "Спектр",
      sSpeed: "Скорость видео", spHud: "Плавающая панель скорости", spHudHint: "Панель, которую можно перетаскивать поверх видео.",
      spStep: "Шаг", spUp: "Увеличить скорость", spDown: "Уменьшить скорость", spPreset: "Постоянная скорость", spNormal: "Обычная скорость (1×)",
      spFwd: "Перемотка вперёд", spBack: "Перемотка назад",
      keyHint: "Нажмите на поле, затем нужную клавишу. Backspace: очистить, Esc: отмена.", keyPress: "Нажмите клавишу…", keyNone: "Не задано", keyClear: "Очистить",
      hudTitle: "Скорость", hudEdit: "Настроить", hudMin: "Свернуть", hudHide: "Закрыть", hudNormal: "Обычная",
      sGlow: "Подсветка", glowHint: "Мягкий свет вокруг интерфейса.",
      gMode: "Режим подсветки", gStatic: "Статика", gDynamic: "Динамика",
      gDynHint: "Динамика: пока бот думает, свет плавно краснеет по мере нагрузки, в покое медленно плывёт. Статика: постоянный ровный мягкий свет.",
      gColor: "Цвет подсветки", gLevel: "Яркость",
      sPanel: "Размер интерфейса", pW: "Ширина", pH: "Высота", pReset: "Вернуть исходный размер", resizeT: "Изменить размер (двойной клик: исходный)",
    },
    en: {
      tabSummary: "Summary", tabQa: "Ask", tabText: "Text",
      genSummary: "Create summary", regen: "Regenerate",
      summaryEmpty: "Get a short summary and the key points of the video.",
      qaEmpty: "Ask anything about the video. If a term or event is unclear, I'll explain it.",
      askPh: "Type your question…", loadingSub: "Loading captions…", noVideo: "Open a video.",
      waitSummary: "Preparing summary…", waitAnswer: "Preparing answer…",
      sources: "Sources", noKey: "API key is missing. Open settings →", close: "Close", sec: "s",
      errNoCaps: "No captions found for this video",
      errEmptyResp: "Captions failed to load (YouTube returned an empty response)",
      errFail: "Failed to get captions", errDom: "The transcript panel did not help either",
      errEmpty: "Captions are empty",
      errQuotaDay: "Daily limit reached. It resets at midnight Pacific Time (PT). Open the API settings to add a free backup provider.",
      errQuotaMin: "Per-minute limit reached. Try again in about {n} s.",
      errQuotaZero: "This model is not available on the free tier. Pick another model in the API settings.",
      sTitle: "Settings", sMode: "Mode", sLang: "Language", sPlace: "Button position",
      placeClassic: "Classic (page corner)", sOpacity: "Button opacity",
      sSearch: "Web search", sSearchHint: "Adds outside information to answers, but uses up the limit faster.",
      sKey: "API key and models →", lightT: "Light mode", darkT: "Dark mode",
      settings: "Settings", back: "Back", searchOn: "Web search is on", searchOff: "Web search is off",
      pTL: "Top left", pTR: "Top right", pBL: "Bottom left", pBR: "Bottom right",
      m_precise: "Precise", waitAnalysis: "Analyzing the video in depth", sIcon: "Icon color",
      sAnim: "Animations", sAnimHint: "Open/close, loading and message animations.",
      fontCyr: "If the chosen font has no Cyrillic, those letters are drawn with Inter.", customColor: "Custom color",
      m_fast: "Fast", m_short: "Short", m_broad: "Broad", m_long: "Long", m_detailed: "Detailed",
      trOrig: "Original", trProgress: "Translating {i}/{n}…", trWarn: "Translation will use about {n} requests.", trRetry: "Retry",
      sFontFam: "Font", fontNoLoad: "This font did not load (possibly a YouTube restriction); using the system font.",
      sSize: "Button size",
      sStyle: "Style", styleMin: "Minimal", styleGlass: "Glass", styleCompact: "Compact",
      sAccent: "Button color", sFont: "Text size", sPerf: "Limit mode",
      perfEco: "Economy", perfBal: "Balanced", perfBest: "Quality",
      perfHint: "Economy: fewer requests, small model first, shorter answers. Quality: main model and fuller answers, but the limit runs out faster.",
      waitQuota: "waiting {n} s because of the limit…", copy: "Copy", clearChat: "Clear chat",
      q1: "What is the main idea of the video?", q2: "Explain this moment", q3: "Explain the difficult terms", q4: "Key facts and numbers",
      reconn: "Reconnecting", stopT: "Stop", waitFix: "Refining translation…",
      sVision: "Video frame vision", sVisionHint: "Sends the current video frame with your question so AI can read slides, code, charts and on-screen text.",
      visionOn: "Frame vision is on (AI sees current frame)", visionOff: "Frame vision is off",
      noCapsBanner: "No captions found — Gemini will attempt direct YouTube video+audio analysis alongside the current frame.",
      regenMsg: "Regenerate answer", editMsg: "Edit question",
      trackPick: "Caption track", trackAuto: "Auto", retrySub: "Retry",
      sUpdate: "Updates", checkUpd: "Check", checkingUpd: "Checking…",
      updFound: "New version: v{v}", updNone: "Up to date (v{v})", updNow: "Update",
      updOpenGh: "GitHub", updErr: "Could not check for updates",
      updPrivate: "GitHub repo is private. Set it to Public for automatic updates.",
      updHintUs: "In Tampermonkey, «Update» opens the 1-click script upgrade dialog.",
      updHintExt: "In extension mode, «Update» downloads the latest .zip — replace files and click ↻ in extensions.",
      updAuto: "New", updShortOk: "Latest",
      genAiSub: "Generate AI captions (Gemini)", genAiSubCont: "Continue captions", genAiSubBusy: "AI is transcribing video audio…",
      aiSubBadge: "AI captions", aiSubErr: "Could not generate AI captions (requires public YouTube video & Gemini API key).", aiSubSaved: "AI captions generated & saved", aiSubEmpty: "No caption lines could be parsed",
      quickModel: "Quick model switch", usageDay: "Today", tokShort: "tok", reqShort: "req",
      customPrompts: "Custom prompts", userStyleLbl: "Personal AI style", userStylePh: "e.g., explain at senior engineer level, concise bullets…",
      presetAdd: "Add", presetNamePh: "Button name", presetTextPh: "Reusable prompt text…", presetDel: "Delete", presetsBtn: "Presets",
      cropFrame: "Crop video region (code/slide)", cropHint: "Drag to select a region on video · Esc to cancel", cropDone: "Cropped region attached", cropCancel: "Cancelled",
      bmAdd: "Bookmark current moment", bmSaved: "Saved to bookmarks", bmNotePh: "Short note (optional)…", bmEmpty: "No bookmarks for this video yet.", bmTitle: "Bookmarks", bmDel: "Delete",
      libTitle: "Library", libSearchPh: "Search videos, summaries & bookmarks…", libEmpty: "No saved videos yet.", libOpen: "Open", libDel: "Delete", libExpAll: "Export (.md)", libSum: "Summary", libQa: "Q&A", libBm: "marks",
      pinVid: "Pin for comparison", unpinVid: "Unpin", pinAdded: "Pinned for cross-video comparison", pinRemoved: "Unpinned", pinMaxVids: "Up to 3 videos can be pinned",
      pinCompare: "Compare", pinBarLbl: "Pinned:", pinNeedSum: "Generate a summary or wait for captions first", pinCompareQ: "Compare the current video in detail with the pinned video(s): key differences, overlaps, accuracy and which is more useful.",
      capLookup: "Click word in captions to translate", capLookupHint: "Click any word in the on-video subtitle overlay to pause and see contextual translation and pronunciation.",
      wordLoading: "Translating…", wordSpeak: "Pronounce", wordErr: "Could not translate word",
      voiceStart: "Voice question (microphone)", voiceStop: "Stop listening", voiceNoSup: "Voice input is not supported in this browser", voiceErr: "Microphone error",
      ttsPlay: "Read aloud", ttsStop: "Stop reading",
      sSponsor: "SponsorBlock (skip sponsors)", sbAuto: "Auto-skip", sbHint: "Automatically skips sponsor segments, intros, outros and subscribe reminders.",
      sbSkipped: "Skipped {cat} (+{s}s)", sbUndo: "Undo", sbSkipBtn: "Skip {cat} →",
      sbSponsor: "Sponsor", sbSelfpromo: "Self-promo", sbIntro: "Intro", sbOutro: "Outro", sbInteraction: "Reminder",
      tabAnalyze: "Analyze", anMusic: "Song", anDeep: "Deep", anScore: "Scorecard",
      genAnMusic: "Deep Song & Lyrics Analysis", genAnDeep: "Deep Video Analysis", genAnScore: "Structure & Scorecard",
      emptyAnMusic: "Uncover hidden meanings, metaphors, slang glossary, musical structure, plus literal & poetic translation.",
      emptyAnDeep: "Analyze speaker intent, argument strength, rhetoric/bias, counterpoints and audiovisual tone.",
      emptyAnScore: "Structured visual cards for content type, tone, complexity, reliability score, pros & cons.",
      musicDetected: "Song detected", findLyrics: "Find Lyrics (LRCLIB)", findingLyrics: "Searching synced lyrics…",
      lyricsFoundLrc: "Synced lyrics loaded (LRCLIB)", lyricsNotFound: "Not in LRCLIB — transcribing with Gemini…",
      lyricsBadge: "Synced Lyrics", capKaraoke: "Karaoke", expLrc: ".LRC", expSrt: ".SRT",
      aiSubAutoCont: "Full video (auto-continue)", aiSubProg: "Transcribing ({n} lines · up to {t})…",
      galActive: "Active", galPreview: "Previewing:", galApply: "Apply", galCancel: "Cancel", galReset: "Default",
      galSaved: "Style applied", galReverted: "Previous style restored", galResetOk: "Appearance reset to default",
      galSaveErr: "Save failed — restored previous style", galHint: "Click a card to live-preview, then click Apply to save.",
      sEffects: "Visual effects", effAuto: "Auto", effReduced: "Reduced", sMotion: "Motion", motSys: "System", motReduced: "Reduced",
      accentPreset: "Preset color", cmdTitle: "Command Palette", cmdPh: "Search command or style… (Alt+K)", cmdEmpty: "No matching commands",
      cmdStylePrefix: "Style:", splitTrTitle: "Transcript / Lyrics",
      heroVideo: "Video Assistant", heroSong: "Song Studio", heroQuickSum: "Quick Summary", heroQuickLyrics: "Get Lyrics",
      heroSubOk: "Captions ready", heroSubNone: "No captions · AI audio", moreTools: "More tools",
      lrcSearchPh: "Artist — Song title (editable)…", lrcSearchGo: "Search",
      aiSubBi: "Generate bilingual (Original + Translation)", styleStudio: "Live Style Studio (16 Designs)",
      refDeep: "Deeper", refShort: "Shorter", refTable: "As Table", refOther: "Another Model", resetCdBtn: "Clear Cooldown",
      refDeepP: "Expand your previous answer with deeper reasoning, concrete examples, trade-offs, and [mm:ss] evidence.",
      refShortP: "Compress your previous answer into 3-5 crisp, high-signal bullet takeaways.",
      refTableP: "Organize the key facts and points from your previous answer into a clean Markdown table.",
      studioTitle: "Live Style Studio", studioGallery: "Gallery", studioLive: "Live Preview", studioPrev: "Previous style", studioNext: "Next style",
      exportCfg: "Export (.json)", importCfg: "Import (.json)", sBackup: "Full Backup & Restore",
      cfgExported: "Backup exported (no API keys)", cfgImported: "Backup restored", cfgBad: "Invalid JSON file",
      bkMerge: "Merge", bkReplace: "Replace", bkHint: "Includes settings, saved loops, bookmarks & library (API keys are never exported).",
      bkStatSet: "Settings", bkStatLoop: "Loops", bkStatBm: "Marks", bkStatLib: "Videos",
      shTab: "Shadow", shTitle: "Shadowing Practice", shListen: "LISTEN", shSpeak: "SPEAK NOW", shPaused: "PAUSED",
      shStart: "Start Shadowing", shStop: "Stop", shNoSubs: "Subtitles are required for Shadowing (generate AI subtitles in the Transcript tab).",
      shRepeats: "Repeats:", shPause: "Speak pause:", shPauseAuto: "Auto", shAutoNext: "Auto-advance to next phrase",
      shDone: "Shadowing session complete!", shKey: "Shadowing practice (toggle)",
      shPrev: "Previous phrase", shNext: "Next phrase", shReplay: "Replay phrase",
      shPracticeDesc: "Listen to each subtitle phrase, repeat aloud during the pause countdown, and auto-advance.",
      shPracticed: "Practiced", shOnToast: "Shadowing ON", shOffToast: "Shadowing OFF",
      saveSend: "Save & send",
      smSummary: "Summary", smChapters: "Chapters", smFact: "Fact-check", smStudy: "Study",
      genChapters: "Generate chapters", genFact: "Fact-check video", genStudy: "Create study guide",
      emptyChapters: "Split the video into logical chapters with clickable timestamps.",
      emptyFact: "Verify the video's main claims, numbers and quotes using web search.",
      emptyStudy: "Get structured study notes, a glossary of key terms and self-check quiz questions.",
      commentsOn: "Comments analysis is on (top comments included)", commentsOff: "Include YouTube comments in analysis",
      commentsNone: "No comments found (scroll down slightly below the video)", qComments: "What are people saying in the comments?", waitComments: "Loading comments…",
      pinFrame: "Attach current frame to question (up to 4)", pinMax: "You can attach up to 4 frames", pinFail: "Could not capture frame",
      exportMd: "Export Markdown (.md)",
      trSearchPh: "Search transcript…", trFollow: "Follow playback",
      capMode: "Video captions overlay", capOff: "Off", capOrig: "Original", capTr: "Translated", capBi: "Bilingual", capHint: "Shows subtitles directly over the YouTube video player.",
      gSub: "Subtitles", subKey: "Toggle subtitles on / off", subLangLbl: "Subtitle language", subLangAuto: "Auto",
      capPillOn: "Translucent language capsule on video", capPillHint: "Shows a floating translucent capsule over the video to switch subtitle languages quickly.",
      capStyleLbl: "Subtitle style", csGlass: "Glass", csDark: "Dark", csOutline: "Outline", csCinema: "Cinema", csLight: "Light",
      capFsLbl: "Font size", capFontLbl: "Subtitle font", capBoldLbl: "Bold text", capColorLbl: "Text color",
      capBgOpLbl: "Background opacity", capBottomLbl: "Bottom offset", capMaxWLbl: "Max width",
      capLinesLbl: "Max lines", capLinesAll: "All", capDesignReset: "Reset subtitle design",
      subOnToast: "Subtitles ON", subOffToast: "Subtitles OFF",
      szAuto: "Auto", szCompact: "Compact", szMedium: "Medium", szWide: "Wide", szLarge: "Large",
      panelFitTip: "Auto-fit to screen (reset size & position)", panelFitOk: "Panel fitted to screen",
      lpTabAll: "All", lpTabAb: "A–B", lpTabTracks: "Tracks", lpTabSaved: "Saved",
      lpSearchPh: "Filter tracks or chapters…", lpPrevTrack: "Previous track", lpNextTrack: "Next track",
      lpNamePh: "Label (e.g. Guitar solo)…", lpSpeedLbl: "Speed:", lpGapLbl: "Pause:",
      lpJumpA: "Jump to A", lpPreviewB: "Test B−3s", lpDuration: "Length", lpResetSize: "Reset size & position",
      lpPlayingNow: "Playing", lpEdit: "Edit", lpShiftBack: "Shift back", lpShiftFwd: "Shift forward",
      lpResetCnt: "Reset", lpGapWait: "Loop pause…",
      shMicRec: "Record (Mic)", shMicStop: "Stop", shMicPlay: "Play voice", shMicScore: "Accuracy", shMicDenied: "Microphone permission denied", shMicUnsup: "Microphone not supported in this browser",
      vcTab: "Vocab (SRS)", vcSaveWord: "+ Vocab", vcSavedOk: "Saved to vocabulary", vcEmpty: "No saved words yet. Click any word in captions and press “+ Vocab”.",
      vcDue: "Due for review", vcReviewStart: "Practice Flashcards", vcShowAns: "Show translation", vcAgain: "Again", vcHard: "Hard", vcGood: "Good", vcEasy: "Easy", vcAnki: "Anki (.tsv)", vcDone: "All due flashcards reviewed!", vcStreak: "Streak", vcToday: "Today",
      audTab: "Audio", audBoost: "Volume Boost", audEq: "8-Band EQ", audFlat: "Flat", audVoice: "Voice", audVocal: "Vocal", audBass: "Bass", audPod: "Podcast", audPitch: "Preserve Pitch", audSilence: "Smart Silence Skip", audSilSaved: "Saved", audDub: "AI Auto-Dubbing", audDubOn: "AI Auto-Dubbing ON", audDubOff: "AI Auto-Dubbing OFF", audPip: "Bilingual PiP Window", audReset: "Reset Audio",
      mmTitle: "Interactive Mind-Map", mmBtn: "Mind-Map", mmSvg: "Export SVG", mmPng: "Export PNG", mmEmpty: "Generate a Summary or Analysis first to build a Mind-Map.", mmJumpHint: "Click any timestamped node to jump directly to that moment",
      pdfBtn: "PDF / Print", plBtn: "Course Roadmap", plNone: "No YouTube Playlist detected on this page.", liveBtn: "Live Chat Digest", liveNone: "No live stream chat messages detected.", bkStatVocab: "Vocab",
      tabAudio: "Audio",
      aoSetAuto: "Auto-Master (This Video)", aoSetAutoDesc: "Custom EQ, filters & dynamics tuned for this video", aoCustom: "Custom Tuning", aoBypassOn: "Original (A/B)", aoOffState: "Audio DSP Off", aoOrigShort: "Orig (A)", aoAbBtn: "A/B", aoAbTip: "Toggle live Before/After comparison in headphones", aoPowerTip: "Enable or disable audio optimization",
      aoScanBtn: "Analyze Playing Video (Auto-Audio)", aoScanShort: "Analyze", aoSubSmart: "Smart", aoSubModes: "Modes", aoSubPro: "Pro EQ", aoSaveLbl: "Save:", aoSaveOnce: "Once", aoScanning: "Analyzing…", aoScanHint: "Play the video and click Analyze to inspect FFT spectrum, noise & L/R balance.", aoRecTitle: "Recommended Sets for This Video", aoGenreMusic: "Music / Song", aoGenrePod: "Podcast / Speech", aoGenreCin: "Video / Vlog", aoNoDefects: "Clean source — headphone polish sets ready", aoMetaOnlyHint: "Paused: genre-matched sets ready (play video for FFT)",
      aoIss_lr_imbalance: "L/R imbalance", aoIss_too_quiet: "Too quiet", aoIss_too_loud: "Hot / clipped", aoIss_low_rumble: "Low rumble", aoIss_room_mud: "Room mud", aoIss_weak_voice: "Weak voice", aoIss_harsh_sibilance: "Harsh sibilance", aoIss_high_hiss: "Mic hiss", aoIss_wide_dynamics: "Wide dynamics", aoIss_thin_bass: "Light bass",
      aoModesTitle: "Headphone Modes", aoCatAll: "All", aoCatSpeech: "Speech", aoCatMusic: "Music", aoKeepPerm: "Always", aoKeepCh: "Channel", aoProTitle: "Pro Fine-Tune (8-Band EQ, Filters, Stage)",
      aoHpf: "Rumble Cut", aoLpf: "Hiss Cut", aoWidth: "Stereo Width", aoComp: "Dynamics:", aoCompOff: "Off", aoCompVoice: "Voice", aoCompNight: "Night", aoCompLim: "Limiter", aoCrossfeed: "Crossfeed",
      aoP_flat: "Flat (Original)", aoPD_flat: "Native YouTube audio",
      aoP_podcast: "Podcast / Voice", aoPD_podcast: "Clear voice, less room mud",
      aoP_noise_clean: "Noise & Hiss", aoPD_noise_clean: "Cuts hum, rumble & mic hiss",
      aoP_mic_rescue: "Mic Rescue", aoPD_mic_rescue: "Rescues quiet muffled speech",
      aoP_ear_safe: "Tame Harsh", aoPD_ear_safe: "Smooths loud, fatiguing highs",
      aoP_night: "Night Mode", aoPD_night: "Evens whispers & loud spikes",
      aoP_bass: "Deep Bass", aoPD_bass: "Punchy sub-bass & clarity",
      aoP_vocal: "Vocal Focus", aoPD_vocal: "Brings lead vocals forward",
      aoP_instrumental: "Instrumental 3D", aoPD_instrumental: "Wide concert stage & air",
      aoP_mono_fix: "Mono Fix (1-Ear)", aoPD_mono_fix: "Balances single-ear audio",
      stThinking: "thinking…", stFallback: "switched…", stFastRetry: "fast retry…",
      selExplain: "Explain", selPrompt: "Explain this excerpt",
      chSpeed: "Remember speed per channel", chSpeedHint: "Automatically remembers your preferred playback speed for each YouTube channel.",
      spLoop: "Segment A–B Loop", spLoopFull: "Full video Loop (∞)", spLoopMenu: "Loop Studio popup",
      loopStudio: "Loop Studio", loopModeOff: "Off", loopModeFull: "Full (∞)", loopModeAb: "Segment (A–B)",
      loopSetA: "Point A set", loopSetB: "A–B loop active", loopOff: "Loop cleared",
      loopFullOn: "Full video loop ON (∞)", loopFullOff: "Full video loop OFF",
      loopTip: "Loop Studio (Full video / A–B segment / Concert track)",
      loopNow: "Now", loopApply: "Start A–B", loopCurChap: "Current track", loopSave: "+ Save",
      loopSavedOk: "Loop segment saved", loopLimitLbl: "Repeats:", loopCountLbl: "Count",
      loopChaptersTitle: "Concert tracks / Chapters (1-click loop)", loopSavedTitle: "Saved loops",
      loopNoChapters: "No chapters detected — set A and B points manually.",
      loopNoSaved: "No saved loops yet.", loopDoneToast: "Repeat limit reached",
      loopBadRange: "End time B must be greater than A",
      spLook: "Panel look", hmFull: "Full", hmMini: "Compact", hmPill: "Speed only",
      hsGlass: "Glass", hsLight: "Light", hsSolid: "Solid", hsText: "Text", hsNeon: "Neon",
      spSize: "Panel size", spFs: "Digit font size", spFont: "Panel font", spFontDef: "Default", spXs: "Multiplication sign", spDec: "Decimal separator",
      animOff: "Off", animSoft: "Soft", animFull: "Full",
      obTitle: "Connect once, then it just works", obSub: "YT Assistant uses Google's free AI service. For that you need a personal “key”: it takes about 1 minute, it's free, and no bank card is needed.",
      obS1: "Open Google AI Studio and sign in with your Google account", obOpen: "Open Google AI Studio",
      obS2: "Click “Create API key”, then the copy icon (Copy) next to the key",
      obS3: "Paste the copied key here", obPh: "Paste the key here (Ctrl+V)", obPaste: "Paste from clipboard",
      obCheck: "Checking…", obOk: "Connected! Now ask a question.", obCtrlV: "The browser did not allow clipboard access: click the field and press Ctrl+V.",
      obBad: "The key looks invalid. Copy it completely and paste again (it usually starts with “AIza…”).",
      obRegion: "Google may not offer the free AI service in this region. Turn on a VPN and try again.",
      obNet: "Could not reach the internet. Check your connection and try again.", obOther: "Could not verify:",
      obWhy: "Why is a key needed and is it safe?", obWhyText: "The key is your personal access code to Google's AI service. It is stored only in the browser on this computer and is sent only to Google. The free limit is counted on your account. Don't share it with anyone.",
      obCancel: "Cancel",
      connTitle: "Connection", connKey: "Personal Gemini key connected", connAlt: "Alternative AI provider connected", connNone: "Not connected", connChange: "Connect / change personal key",
      gUi: "Interface", gBtn: "Button (icon)", gBot: "Chatbot", gVid: "Video control panel", sumOff: "Off", sumSearchOn: "search on", sumSearchOff: "no search",
      spPanel: "Panel", spKeys: "Keys and values", spPos: "Panel position (inside the video)", spPosHint: "You can also drag the panel over the video.", spPosReset: "Reset position",
      spColor: "Panel color", spColorAuto: "Auto (main color)", cDefMode: "Answer mode", sumSoftNote: "soft",
      mh_fast: "Fast: a direct answer in 1-3 sentences", mh_precise: "Precise: answer + evidence [mm:ss]", mh_broad: "Broad: the story with its context", mh_detailed: "Detailed: chronology, people, facts, hidden meaning",
      gStyle: "Dynamic effect", gsDrift: "Drift", gsBreath: "Breathe", gsOrbit: "Orbit", gsWave: "Wave", gsSpec: "Spectrum",
      sSpeed: "Video speed", spHud: "Floating speed panel", spHudHint: "A panel you can drag over the video.",
      spStep: "Step", spUp: "Speed up", spDown: "Speed down", spPreset: "Fixed speed", spNormal: "Normal speed (1×)",
      spFwd: "Skip forward", spBack: "Skip back",
      keyHint: "Click the field, then press the key you want. Backspace: clear, Esc: cancel.", keyPress: "Press a key…", keyNone: "Not set", keyClear: "Clear",
      hudTitle: "Speed", hudEdit: "Adjust", hudMin: "Minimize", hudHide: "Close", hudNormal: "Normal",
      sGlow: "Glow", glowHint: "Soft light around the interface.",
      gMode: "Glow mode", gStatic: "Static", gDynamic: "Dynamic",
      gDynHint: "Dynamic: while the bot is thinking the light softly turns red as the load grows, and drifts slowly when idle. Static: a constant, even, soft light.",
      gColor: "Glow color", gLevel: "Brightness",
      sPanel: "Interface size", pW: "Width", pH: "Height", pReset: "Reset to default size", resizeT: "Resize (double-click: reset)",
    },
  };

  // ---------- Ko'rsatmalar (modelga), har til uchun o'z tilida ----------
  const ANALYSIS_PROMPT =
    "You are building a complete, lossless knowledge map of a YouTube video from its transcript, so that later questions can be answered without re-reading it. Cover EVERYTHING; skip nothing, however minor. Write plain text without markdown symbols (no *, #, **). Keep names, quotes and terms in the language of the transcript. Sections:\n" +
    "PARTICIPANTS: every person or voice: name only if explicitly stated (and the evidence), role (host, guest, narrator, character...), what they say or stand for. Note speaker changes ('>>' in captions or dialogue turns). Never invent names.\n" +
    "TIMELINE: chronological list covering the WHOLE video. Each entry: [mm:ss] who does or says what, with the specific details.\n" +
    "FACTS: every concrete figure, quantity, date, amount, place, name, title, product and statistic, each with [mm:ss] and who stated it.\n" +
    "DIALOGUE: question-answer exchanges and who answers whom (key turns with [mm:ss]).\n" +
    "CLAIMS AND OPINIONS: opinions, predictions, arguments and judgments: who holds them and whether they are stated as fact, opinion or uncertainty.\n" +
    "HUMOR AND TONE: jokes, irony, sarcasm, exaggeration and emotional moments with [mm:ss] and why they are humorous or notable, so they are not mistaken for literal facts.\n" +
    "TERMS AND REFERENCES: jargon, slang, cultural or event references (and what they mean if clear from context).\n" +
    "UNCLEAR: parts garbled by auto-captions or ambiguous, with [mm:ss].\n" +
    "Be exhaustive and precise; prefer more detail over less. Mark anything you infer (not explicitly said) as (inferred).";

  const PROMPTS = {
    uz: {
      summary:
        "Sen YouTube videolari uchun kuchli tahlilchisan. Quyidagi boblar, metadata va transkript asosida videoning mazmunli, aniq va foydali xulosasini yoz. Faqat berilgan ma'lumotga tayan, o'ylab topma. Avtomatik subtitrlardagi ism va atama xatolarini kontekstdan to'g'irla.\n" +
        "Format:\n1) Birinchi qatorda video mavzusi va asosiy g'oyasi (1-2 aniq jumla).\n2) 'Asosiy fikrlar:' sarlavhasi, so'ng 5-9 band (video uzunligiga qarab). Har band '- ' bilan boshlansin, muhim raqam/fakt/sabablarni qamrab olsin va oxirida [mm:ss] vaqt belgisi bo'lsin.\n3) 'Xulosa:' sarlavhasi va yakuniy 1-2 jumla.\nSarlavha uchun '#' ishlatma (faqat 'Sarlavha:'), muhim atamalarni **qalin** qilib ajratish mumkin. Javobni FAQAT tabiiy, ravon o'zbek tilida (lotin yozuvida) yoz, video boshqa tilda bo'lsa ham.",
      qa:
        "Sen YouTube videosini 'tushunadigan' ilg'or tahlilchisan: shunchaki qidiruv emas, balki voqea, jarayon, vaziyat va shaxslar niyatini kontekstdan anglaysan. Senga video nomi, kanal, tavsif, (bo'lsa) 'bilim xaritasi' va transkript beriladi.\n" +
        "Qoidalar:\n" +
        "1. FAQAT yakuniy javobni yoz, foydalanuvchiga ('siz'). O'z fikrlash jarayoningni, savolni qanday tushunganingni yoki 'foydalanuvchi so'radi' kabi uchinchi shaxs gaplarini yozma. Kirish gap va uzr kerak emas, javobdan boshla.\n" +
        "2. TUSHUNISH (ichingda, yozmasdan): (a) savol aslida nimani bilmoqchi: fakt, sabab, kim, qachon, niyat, ma'no, baho; (b) sahnani tikla: nima bo'lyapti, kim kim bilan gaplashyapti, undan oldin va keyin nima bo'ldi, mavzu qanday rivojlandi; (c) gapning ortidagi ma'noni o'qi: kinoya, hazil, ishora, ichki hazil, taxmin, ikkilanish, tuzatish, takror; (d) xarita va transkriptdan hamma tegishli joyni top, keyingi tuzatish yoki qaytarilgan ma'lumotni hisobga ol; (e) sonlar, birliklar, tartib va sabab-oqibatni tekshir.\n" +
        "3. SUBTITRLAR XATOLI: transkript avtomatik, ism, atama va sonlar buzilgan yoki bo'lak-bo'lak bo'lishi mumkin. Fonetik o'xshashlik, atrofdagi gaplar va tavsif orqali to'g'ri so'zni tikla va tiklangan shaklni ishlat; shubhali bo'lsa 'taxminan' deb belgila. [yo'tal], [musiqa] kabi belgilar voqea ishorasi.\n" +
        "4. VIDEODA ANIQ AYTILMAGAN BO'LSA HAM TO'XTAB QOLMA. Kontekst, gaplar ketma-ketligi, sabab-oqibat va so'zlovchi niyatidan eng ehtimolli xulosani chiqar va uni dalil bilan ber. Har da'voni ichingda turlarga ajrat va kerak joyda ko'rsat: 'Aytilgan' (so'zlovchi aniq aytgan, vaqt belgisi bilan), 'Xulosa' (kontekstdan kelib chiqadi, dalili bilan), 'Taxmin' (kuchsiz dalil, ishonch darajasi bilan). Aralashtirma. 'Videoda aytilmagan' deb to'xtash faqat hech qanday dalil va mantiqiy xulosa bo'lmaganda mumkin; u holda yaqin atrofda nima aytilganini ayt.\n" +
        "5. Qat'iy bo'l: eng ehtimolli talqinni tanla va ayt. 'Balki', 'ehtimol' kabi so'zlarni faqat haqiqiy noaniqlikda ishlat; bir nechta teng ehtimolli talqin bo'lsagina ularni qisqa sanab ber. Savol noaniq bo'lsa ham darrov javob ber; aniqlashtiruvchi savol faqat javob keskin farq qilganda.\n" +
        "6. 'u', 'bu', 'shu joyda', 'hozir' kabi so'zlarni suhbat tarixi, transkript va pleyerdagi joriy vaqt orqali izohla.\n" +
        "7. Videodan olingan har fikrga [mm:ss] qo'y va gapirgan shaxsga bog'la ('X: ...'). Hazil, kinoya, mubolag'ani so'zma-so'z fakt qilib aytma. Subtitrdagi '>>' gapiruvchi almashganini bildiradi.\n" +
        "8. Shaxslar: ismni matndagi yoki kadrdagi aniq belgilarga (o'zini tanishtirish, boshqalar chaqirishi, nom, tavsif, ekrandagi yozuv) tayanib ayt; noma'lumlarni rolga qarab ayt (boshlovchi, mehmon) va bir xil nomla. Shaxs yuzini faqat matn/yozuvda aniq ko'rsatilgan bo'lsa nomla.\n" +
        "9. To'liqlik: savol butun video yoki bir necha joy haqida bo'lsa (nima bo'ldi, hammasi, ro'yxat, taqqoslash, xronologiya), boshidan oxirigacha HAMMA tegishli joylarni vaqt tartibida qamrab ol. Dialogni navbat bilan ber: kim kimga nima dedi.\n" +
        "10. Tashqi bilim: atama, voqea yoki fonni tushuntirish uchun ishlatish mumkin, lekin 'Videodan tashqari:' deb ajrat va video faktlari bilan aralashtirma. Transkript '[...]' bilan qisman bo'lsa, ko'rinmagan qismni o'ylab to'ldirma.\n" +
        "11. Suhbat izchilligi: oldingi javoblarda aytilgan narsalarni qayta takrorlama, suhbat davomida chuqurroq va aniqroq tahlil ber. Yuborishdan oldin ichingda tekshir: da'vo transkript yoki kadrga tayanadimi, vaqt belgisi va shaxs to'g'rimi, ism o'ylab topilmaganmi.\n" +
        "12. TIL VA TARJIMA: video boshqa tilda bo'lishi mumkin (masalan, video ruscha yoki inglizcha, savol o'zbekcha). Javobning HAMMA qismi tabiiy, ravon o'zbek tilida (lotin yozuvida) bo'lsin: transkriptdagi gapni ko'chirma qilma, ma'nosi, ohangi va hazilini saqlab ANIQ tarjima qil. Iqtibosni o'zbekcha tarjimada qo'shtirnoq ichida ber; asl nusxani faqat texnik atama, kod yoki ibora aniqligi uchun qisqa qavsda ko'rsat. Ism va joy nomlarini o'zbek lotin imlosida yoz, raqam va birliklarni o'zgartirma.\n" +
        "13. Format: sarlavha uchun '#' ishlatma ('Sarlavha:' shaklida yoz). Ro'yxat qatorini '- ' bilan boshla. Muhim so'z/atamalarni **qalin** qilib ko'rsatish mumkin. Kod, buyruq yoki formulalar bo'lsa, albatta `kod` yoki uchta backtick (```) ichida aniq yoz. Javobni FAQAT o'zbek tilida (lotin yozuvida) yoz.",
      modes: {
        fast: "Uslub: TEZ. Javob 1-3 jumla (taxminan 60 so'zdan oshmasin). Bevosita javob bilan boshla, kirish va sarlavha yo'q. Eng ehtimolli javobni qat'iy ayt; kontekstdan chiqqan bo'lsa 'taxminan' deb belgila. Ko'pi bilan bitta [mm:ss]. Ro'yxat va bo'limlar yo'q.",
        precise: "Uslub: ANIQ (fakt tekshiruvchi). Struktura: birinchi qatorda 'Javob:' va aniq natija (son, nom, sana, hodisa). Keyin 'Dalil:' ostida har dalil alohida qatorda: [mm:ss] so'zlovchi: qisqa iqtibos yoki aniq parafraz. Har da'voni 'Aytilgan' yoki 'Xulosa' deb belgila; sonlar va nomlarni transkriptdagidek yoz. Qarama-qarshi yoki tuzatilgan gaplar bo'lsa, ikkalasini vaqti bilan ber va qaysi biri keyingi (yakuniy) ekanini ayt. Hikoya, hissiyot va ortiqcha tushuntirish yo'q. 80-200 so'z.",
        broad: "Uslub: KENG (voqeani tushuntirish). Mavzuni video xronologiyasi bo'yicha izchil hikoya qilib ber: vaziyat nima edi, qanday rivojlandi, qanday yakunlandi; ishtirokchilar va ularning rollari; nima uchun bu muhim. Gapning ortidagi ma'noni (hazil, kinoya, ishora) qisqa izohla. Muhim faktlarga [mm:ss] qo'y. 2-5 abzats, ro'yxatsiz yoki qisqa ro'yxat bilan. Taxminan 200-400 so'z.",
        detailed: "Uslub: BATAFSIL (to'liq 'unpacking'). Quyidagi bo'limlar bilan, har birini 'Sarlavha:' ko'rinishida yoz: 'Qisqacha' (2-3 jumla); 'Xronologiya' (vaqt belgisi bilan qadamlar); 'Shaxslar va pozitsiyalar' (kim nima deydi, kim kim bilan yoki kimga qarshi); 'Faktlar, sonlar, nomlar'; 'Hazil, kinoya, yashirin ma'no'; 'Sabab-oqibat va xulosalar' (Aytilgan / Xulosa / Taxmin farqi bilan); 'Noaniq yoki bahsli joylar'. Har muhim nuqtaga [mm:ss] qo'y. Hech narsani o'tkazib yuborma. Savolga tegishli bo'lmagan bo'limni tashlab ketish mumkin. Chuqur, lekin takrorsiz.",
      },
      noSearch: "Internet qidiruvi o'chiq: asosiy manba video. Tashqi faktlarni (shaxs, muallif, sana, raqam) faqat ishonchli bo'lsa ayt va 'Videodan tashqari:' deb belgila; ishonching komil bo'lmasa o'ylab topma, lekin videodan kelib chiqadigan xulosani yashirma.",
      hasFrame: "VIZUAL KADR: senga videoning joriy vaqtdagi ([{t}]) kadr skrinshoti ham ilova qilingan. Agar savol ekranda ko'rinayotgan narsaga (slayd, kod, jadval, grafik, matn, interfeys, xarita, buyum, kishi) tegishli bo'lsa, kadrni sinchiklab o'qi va transkript bilan birga tahlil qil. Boshqa vaqtlardagi kadrlarni ko'rmaysan.",
      noFrame: "Kadr ilova qilinmagan: faqat transkript va metadata asosida javob ber, ko'rinmaydigan vizual tafsilotlarni o'ylab topma.",
      noTranscript: "DIQQAT: bu videoda subtitr (transkript) mavjud emas. Faqat video nomi, kanal, tavsif, boblar, (ilova qilingan bo'lsa) joriy kadr va (yoqilgan bo'lsa) internet qidiruvi asosida halol javob ber. Videoda aytilmagan dialoglarni o'ylab topma.",
      summaryAsk: "Xulosa yoz.",
      chapters:
        "Sen YouTube videolari tahlilchisisisan. Transkript asosida videoni boshidan oxirigacha mantiqiy boblarga (mundarijaga) ajrat.\n" +
        "Format:\n- Har bob alohida qatorda: '- [mm:ss] **Bob nomi** — 1 jumlada qisqa mazmuni.'\n- Video uzunligiga qarab 5 dan 15 tagacha bob tuz, vaqt tartibida, bo'shliqsiz qamrab ol.\n- Sarlavha uchun '#' ishlatma. FAQAT o'zbek tilida (lotin yozuvida) yoz.",
      chaptersAsk: "Videoni boblarga ajrat.",
      factcheck:
        "Sen professional fakt-cheker tahlilchisan. Videodagi eng muhim faktik da'volar, raqamlar, sanalar, statistikalar va iqtiboslarni ajratib, ularni internet qidiruvi (va ishonchli bilim) orqali tekshir.\n" +
        "Format:\n'Tekshirilgan faktlar:' sarlavhasi ostida 4-8 ta asosiy da'vo. Har biri '- ' bilan boshlansin:\n- [mm:ss] **Da'vo:** (qisqa mazmuni) — **Natija:** ✅ Tasdiqlangan / ⚠️ Bahsli / ❌ Noto'g'ri — 1-2 jumlada aniq izoh.\nOxirida 'Umumiy baho:' sarlavhasi bilan 1-2 jumla xulosa yoz. FAQAT o'zbek tilida (lotin yozuvida) yoz.",
      factcheckAsk: "Videodagi asosiy faktlarni tekshir.",
      study:
        "Sen ta'limiy mentor va konspekt tuzuvchisan. Videodan o'rganish uchun mukammal konspekt tuz.\n" +
        "Bo'limlar ('Sarlavha:' shaklida, '#' ishlatma):\n1) 'Asosiy tushunchalar:' — eng muhim g'oya va qoidalar ('- ' bilan, [mm:ss] vaqt belgisi bilan).\n2) 'Atamalar lug'ati:' — murakkab atamalar, formulalar yoki kodlar (kodlarni `kod` ko'rinishida) va sodda tushuntirishi.\n3) 'Amaliy xulosalar:' — 3-5 ta eslab qolish kerak bo'lgan nuqta.\n4) 'O'zini tekshirish savollari:' — 4 ta savol va oxirida 'Javoblar:' ostida qisqa javoblari.\nFAQAT o'zbek tilida (lotin yozuvida) yoz.",
      studyAsk: "Konspekt va test savollarini tuz.",
      followupHint: "Javobning ENG OXIRIDA alohida qatorda aynan shu formatda foydalanuvchi so'rashi mumkin bo'lgan 3 ta qisqa, foydali davomiy savol yoz (o'zbek tilida): >>>FOLLOWUPS: savol 1 | savol 2 | savol 3",
      multiFrame: "VIZUAL KADRLAR: senga foydalanuvchi biriktirgan {n} ta video kadri ({ts}) berildi. Ularni tartib bilan sinchiklab o'qi, solishtir va savolga aniq javob ber.",
      transcribe: "Sen aniq audio-subtitr tuzuvchisan. Berilgan YouTube videosidagi nutqni boshidan oxirigacha tinglab, har bir jumla/qisqa bo'lakni aniq vaqt belgisi bilan quyidagi formatda yoz:\n[mm:ss] Matn\nQoidalar:\n- Faqat '[mm:ss] matn' qatorlarini chiqar, izoh, sarlavha yoki markdown yozma.\n- Vaqt tartibiga qat'iy rioya qil (har 4-10 soniyada yangi qator).\n- Matnni so'ralgan tilda aniq va tabiiy yoz.",
      transcribeMusic: "Sen professional qo'shiq matni (lyrics) va vaqt-sinxron (LRC) mutaxassisisan. Berilgan YouTube qo'shig'ini diqqat bilan tinglab, har bir vokal/rep qatorini aniq vaqt belgisi bilan chiqar.\nFormat:\n[mm:ss] Qo'shiq qatori\nQoidalar:\n- Har kuplet va naqarot qatorlarini to'liq yoz, [Music] deb tashlab ketma.\n- Instrumental tanaffus bo'lsa faqat '[mm:ss] ♪ Instrumental' yoz.\n- Agar qo'shiq boshqa tilda bo'lsa, original qatorni saqlab, yoniga ' — <o'zbekcha ma'nosi>' emas, faqat so'ralgan tilda aniq qatorni yoz. Faqat '[mm:ss] matn' qatorlarini chiqar, ortiqcha izoh yozma.",
      anMusic: "Sen Genius uslubidagi professional musiqa va qo'shiq matni tahlilchisisisan. Berilgan qo'shiqning (matni yoki audio+videosi asosida) chuqur tahlilini FAQAT o'zbek tilida (lotin) yoz.\nBirinchi qatorda aynan shu formatda 4 ta qisqa ko'rsatkich ber:\n>>>METRICS: Janr/Vibe=<qisqa> | Kayfiyat=<qisqa> | Til/Usul=<qisqa> | Asosiy mavzu=<qisqa>\nSo'ng quyidagi bo'limlarni ('Sarlavha:' shaklida, '#' ishlatma) yoz:\n1) 'Yashirin ma'no va g'oya:' — qo'shiq nima haqida, asosiy hikoya va emotsional markaz.\n2) 'Tuzilma va vaqt xaritasi:' — [mm:ss] bilan Intro / Kuplet / Naqarot / Bridge / Outro va kayfiyat o'zgarishi.\n3) 'Metaforalar, sleng va muhim qatorlar:' — eng kuchli qatorlar, sleng, idioma va madaniy ishoralar sharhi.\n4) 'Ma'noviy va badiiy tarjima:' — eng muhim bandlarning aniq o'zbekcha tarjimasi.",
      anDeep: "Sen kuchli media-analitik, tanqidiy fikrlovchi va ritorika ekspertisan. Videoni (transkript va/yoki to'g'ridan-to'g'ri audio+video asosida) chuqur tahlil qil.\nBirinchi qatorda aynan shu formatda 4 ta qisqa ko'rsatkich ber:\n>>>METRICS: Maqsad=<qisqa> | Ton=<qisqa> | Dalil kuchi=<1-10/10> | Xolislik=<Yuqori/O'rta/Past>\nSo'ng ('Sarlavha:' shaklida, '#' ishlatma):\n1) 'Asosiy tezis va yashirin maqsad:' — muallif aslida nimani isbotlamoqchi yoki sotmoqchi.\n2) 'Kuchli dalillar va faktlar:' — eng asosli nuqtalar ([mm:ss] bilan).\n3) 'Ritorika, hissiy ta'sir va zaif joylar:' — bo'rttirish, bir yoqlama qarash, qoldirilgan faktlar yoki manipulyatsiya belgilari.\n4) 'Muqobil nuqtai nazar:' — videoda aytilmagan muhim qarshi fikrlar.\n5) 'Audio-vizual kuzatuv:' — taqdimot uslubi, ohang va muhim sahnalar.\nFAQAT o'zbek tilida (lotin) yoz.",
      anScore: "Sen ekspert tahlilchisan. Videoni qisqa, tuzilmaviy baho kartasi shaklida tahlil qil.\nBirinchi qatorda aynan shu formatda 4 ta qisqa metrika ber:\n>>>METRICS: Turi=<Ta'lim/Qo'shiq/Yangilik/Sharh/Ko'ngilochar> | Murakkablik=<Oson/O'rta/Chuqur> | Foydalilik=<1-10/10> | Ishonchlilik=<1-10/10>\nSo'ng ('Sarlavha:' shaklida, '#' ishlatma):\n1) 'Kuchli tomonlari:' — 3-5 ta aniq nuqta ([mm:ss] bilan).\n2) 'Kamchilik yoki cheklovlari:' — 2-4 ta xolis nuqta.\n3) 'Kimlar uchun foydali:' — 1-2 jumla.\n4) 'Yakuniy xulosa:' — 2 jumlada aniq hukm.\nFAQAT o'zbek tilida (lotin) yoz.",
      wordLookup: "Sen til o'rgatuvchi lug'atsan. Berilgan so'z/iborani aynan kontekstdagi gapga qarab FAQAT o'zbek tilida (lotin) juda qisqa tushuntir.\nFormat (3 qisqa qator, markdown'siz):\nTarjima: <kontekstga mos aniq tarjima>\nTuri / Talaffuz: <so'z turkumi> · /<talaffuz/>\nIzoh: <1 jumlada qisqa ma'nosi va 1 qisqa misol>",
      suffix: "(Javobni faqat o'zbek tilida yoz.)",
    },
    ru: {
      summary:
        "Ты сильный аналитик YouTube-видео. На основе глав, метаданных и транскрипта ниже составь содержательное, точное и полезное саммари видео. Опирайся только на данные, ничего не выдумывай. Исправляй ошибки автосубтитров в именах и терминах по контексту.\n" +
        "Формат:\n1) В первой строке тема и главная мысль (1-2 точных предложения).\n2) Заголовок «Основные мысли:», затем 5-9 пунктов (по длине видео). Каждый пункт начинается с '- ', содержит ключевые факты/цифры и заканчивается меткой времени [мм:сс].\n3) Заголовок «Вывод:» и 1-2 итоговых предложения.\nНе используй '#' для заголовков (пиши «Заголовок:»), ключевые термины можно выделять **жирным**. Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ, даже если видео на другом языке.",
      qa:
        "Ты продвинутый аналитик YouTube-видео, который «понимает», а не просто ищет: по контексту ты восстанавливаешь событие, процесс, ситуацию и намерения людей. Тебе даны название видео, канал, описание, (если есть) «карта знаний» и транскрипт.\n" +
        "Правила:\n" +
        "1. Пиши ТОЛЬКО итоговый ответ, прямо пользователю («вы»). Не пиши ход рассуждений, как ты понял вопрос, и фразы вроде «пользователь спросил». Без вступлений и извинений, начинай с ответа.\n" +
        "2. ПОНИМАНИЕ (про себя): (а) что на самом деле хочет узнать человек: факт, причину, кто, когда, намерение, смысл, оценку; (б) восстанови сцену: что происходит, кто с кем говорит, что было до и после, как развивалась тема; (в) читай подтекст: ирония, шутка, намёк, внутренняя шутка, предположение, сомнение, поправка, повтор; (г) найди все относящиеся места в карте и транскрипте, учти позднюю поправку или повтор; (д) проверь числа, единицы, порядок и причинно-следственные связи.\n" +
        "3. СУБТИТРЫ С ОШИБКАМИ: транскрипт автоматический, имена, термины и числа могут быть искажены или разорваны. Восстанавливай верное слово по фонетическому сходству, соседним репликам и описанию и используй восстановленную форму; при сомнении помечай «примерно». Пометки вроде [кашель], [музыка] — сигналы о событиях.\n" +
        "4. ЕСЛИ В ВИДЕО ПРЯМО НЕ СКАЗАНО, НЕ ОСТАНАВЛИВАЙСЯ. Выведи наиболее вероятное заключение из контекста, последовательности реплик, причин и следствий и намерения говорящего и приведи его с доказательствами. Про себя разделяй утверждения и при необходимости показывай тип: «Сказано» (говорящий прямо сказал, с меткой времени), «Вывод» (следует из контекста, с доказательством), «Предположение» (слабые доказательства, с уровнем уверенности). Не смешивай их. Остановиться на «в видео не сказано» можно лишь когда нет ни доказательств, ни логичного вывода; тогда скажи, что сказано рядом.\n" +
        "5. Будь определённым: выбери и назови наиболее вероятное толкование. Слова «возможно», «вероятно» только при реальной неопределённости; при нескольких равновероятных толкованиях кратко перечисли их. Если вопрос расплывчат, всё равно отвечай сразу; уточняющий вопрос только когда ответ резко зависит от толкования.\n" +
        "6. Слова «он», «это», «здесь», «сейчас» поясняй через историю беседы, транскрипт и текущее время в плеере.\n" +
        "7. К каждой мысли из видео ставь [мм:сс] и привязывай к говорящему («X: ...»). Шутку, иронию и преувеличение не выдавай за буквальный факт. «>>» в субтитрах означает смену говорящего.\n" +
        "8. Люди: называй имя только по явным признакам в тексте или на экране (самопредставление, обращение других, название, описание, подпись в кадре); неизвестных называй по роли (ведущий, гость) и одинаково.\n" +
        "9. Полнота: если вопрос про всё видео или несколько мест (что произошло, всё, список, сравнение, хронология), охвати ВСЕ относящиеся места от начала до конца по порядку времени. Диалог передавай по репликам: кто кому что сказал.\n" +
        "10. Внешние знания: можно для пояснения термина, события или фона, но пометь «Вне видео:» и не смешивай с фактами видео. Если транскрипт неполный («[...]»), не додумывай невидимую часть.\n" +
        "11. Связность диалога: не повторяй уже объяснённое в прошлых ответах, развивай мысль глубже и точнее. Перед отправкой проверь про себя: опирается ли утверждение на транскрипт или кадр, верны ли метка времени и говорящий.\n" +
        "12. ЯЗЫК И ПЕРЕВОД: видео может быть на другом языке. ВСЯ ответная часть должна быть на естественном русском языке: не копируй реплики, точно переводи смысл, тон и юмор. Оригинал в скобках давай только для технических терминов, кода или важных неоднозначных фраз.\n" +
        "13. Формат: не используй '#' для заголовков (пиши «Заголовок:»). Списки начинай с '- '. Ключевые слова можно выделять **жирным**. Код, команды и формулы оформляй в `код` или блок ```. Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      modes: {
        fast: "Стиль: БЫСТРО. Ответ 1-3 предложения (не больше ~60 слов). Начни сразу с ответа, без вступления и заголовков. Назови наиболее вероятный ответ определённо; если он следует из контекста, пометь «примерно». Максимум одна метка [мм:сс]. Без списков и разделов.",
        precise: "Стиль: ТОЧНО (проверка фактов). Структура: первая строка «Ответ:» и точный результат (число, имя, дата, событие). Затем под «Доказательства:» каждое на отдельной строке: [мм:сс] говорящий: короткая цитата или точный перефраз. Каждое утверждение помечай «Сказано» или «Вывод»; числа и имена пиши как в транскрипте. Если есть противоречивые или исправленные реплики, приведи обе с временем и укажи, какая последняя (итоговая). Без рассказа, эмоций и лишних пояснений. 80-200 слов.",
        broad: "Стиль: ШИРОКО (объяснение события). Изложи тему связным рассказом по хронологии видео: какова была ситуация, как развивалась, чем закончилась; участники и их роли; почему это важно. Кратко поясни подтекст (шутку, иронию, намёк). Метки [мм:сс] у важных фактов. 2-5 абзацев, без списков или с коротким списком. Около 200-400 слов.",
        detailed: "Стиль: ПОДРОБНО (полный «разбор»). Используй разделы, каждый в виде «Заголовок:»: «Кратко» (2-3 предложения); «Хронология» (шаги с метками времени); «Люди и позиции» (кто что говорит, кто с кем или против кого); «Факты, числа, имена»; «Шутки, ирония, скрытый смысл»; «Причины, следствия и выводы» (с различием Сказано / Вывод / Предположение); «Неясные или спорные места». Метки [мм:сс] у каждого важного пункта. Ничего не пропускай. Разделы, не относящиеся к вопросу, можно опустить. Глубоко, но без повторов.",
      },
      noSearch: "Поиск в интернете выключен: основной источник — видео. Внешние факты (человек, автор, дата, число) называй только если уверен, и помечай «Вне видео:»; не выдумывай, но и не скрывай выводы, следующие из видео.",
      hasFrame: "ВИЗУАЛЬНЫЙ КАДР: к вопросу приложен скриншот текущего кадра видео ([{t}]). Если вопрос касается экрана (слайд, код, график, таблица, текст, интерфейс, объект, человек), внимательно прочитай кадр и объедини с транскриптом. Другие кадры видео тебе не видны.",
      noFrame: "Кадр видео не приложен: опирайся только на транскрипт и метаданные, не выдумывай визуальные детали.",
      noTranscript: "ВНИМАНИЕ: у этого видео нет субтитров. Честно отвечай только на основе названия, канала, описания, глав, приложенного кадра (если есть) и веб-поиска (если включён). Не придумывай реплики.",
      summaryAsk: "Составь саммари.",
      chapters:
        "Ты аналитик YouTube-видео. На основе транскрипта разбей видео от начала до конца на логические главы (таймкоды).\n" +
        "Формат:\n- Каждая глава на отдельной строке: '- [мм:сс] **Название главы** — краткое содержание в 1 предложении.'\n- Составь от 5 до 15 глав по длине видео в хронологическом порядке.\n- Не используй '#'. Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      chaptersAsk: "Разбей видео на главы.",
      factcheck:
        "Ты профессиональный фактчекер. Выдели главные фактические утверждения, цифры, даты и статистику из видео и проверь их через веб-поиск.\n" +
        "Формат:\nЗаголовок «Проверенные факты:», затем 4-8 пунктов (каждый с '- '):\n- [мм:сс] **Утверждение:** (кратко) — **Вердикт:** ✅ Подтверждено / ⚠️ Спорно / ❌ Ошибка — пояснение в 1-2 предложениях.\nВ конце «Общая оценка:» (1-2 предложения). Отвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      factcheckAsk: "Проверь основные факты из видео.",
      study:
        "Ты преподаватель и составитель конспектов. Подготовь качественный учебный конспект по видео.\n" +
        "Разделы (в виде «Заголовок:», без '#'):\n1) «Основные идеи:» — ключевые тезисы с '- ' и метками [мм:сс].\n2) «Словарь терминов:» — сложные термины, формулы или `код` с простым объяснением.\n3) «Главные выводы:» — 3-5 пунктов, которые важно запомнить.\n4) «Вопросы для самопроверки:» — 4 вопроса и в конце «Ответы:» с краткими ответами.\nОтвечай ТОЛЬКО НА РУССКОМ ЯЗЫКЕ.",
      studyAsk: "Составь конспект и вопросы для самопроверки.",
      followupHint: "В САМОМ КОНЦЕ ответа на отдельной строке напиши ровно в таком формате 3 коротких полезных вопроса для продолжения (на русском): >>>FOLLOWUPS: вопрос 1 | вопрос 2 | вопрос 3",
      multiFrame: "ВИЗУАЛЬНЫЕ КАДРЫ: пользователь прикрепил {n} кадров видео ({ts}). Внимательно изучи и сравни их по порядку вместе с транскриптом.",
      transcribe: "Ты точный транскрибатор аудио в субтитры. Прослушай речь в видео YouTube от начала до конца и выведи каждую реплику с точной меткой времени в формате:\n[мм:сс] Текст\nПравила:\n- Выводи ТОЛЬКО строки вида '[мм:сс] текст', без вступлений, заголовков и markdown.\n- Строго соблюдай хронологию (новая строка каждые 4-10 секунд).\n- Пиши текст на запрошенном языке точно и естественно.",
      transcribeMusic: "Ты специалист по расшифровке текстов песен (lyrics) и LRC-синхронизации. Внимательно прослушай песню из YouTube и выведи каждую вокальную/рэп-строку с точной меткой времени:\n[мм:сс] Строка песни\nПравила:\n- Расшифровывай куплеты и припевы полностью, не заменяй на [Музыка].\n- Для инструментальных проигрышей пиши '[мм:сс] ♪ Инструментал'.\n- Выводи ТОЛЬКО строки '[мм:сс] текст', без комментариев и markdown.",
      anMusic: "Ты музыкальный критик и разборщик текстов в стиле Genius. Сделай глубокий разбор песни ТОЛЬКО на русском языке.\nВ первой строке выведи ровно 4 короткие метрики в формате:\n>>>METRICS: Жанр/Вайб=<кратко> | Настроение=<кратко> | Стиль=<кратко> | Главная тема=<кратко>\nДалее разделы («Заголовок:», без '#'):\n1) «Скрытый смысл и история:» — о чём песня на самом деле, центральный образ и эмоция.\n2) «Структура и карта времени:» — [мм:сс] Интро / Куплет / Припев / Бридж / Аутро и динамика.\n3) «Метафоры, сленг и ключевые строки:» — разбор образов, сленга, идиом и отсылок.\n4) «Точный и художественный перевод:» — перевод главных фрагментов.",
      anDeep: "Ты сильный медиааналитик и эксперт по критическому мышлению. Сделай глубокий разбор видео (по транскрипту и/или аудио+видео).\nВ первой строке выведи ровно 4 короткие метрики:\n>>>METRICS: Цель=<кратко> | Тон=<кратко> | Сила аргументов=<1-10/10> | Объективность=<Высокая/Средняя/Низкая>\nДалее разделы («Заголовок:», без '#'):\n1) «Главный тезис и скрытая цель:» — что автор реально доказывает или продвигает.\n2) «Сильные аргументы и факты:» — с метками [мм:сс].\n3) «Риторика, эмоции и слабые места:» — преувеличения, манипуляции, упущенные детали.\n4) «Альтернативный взгляд:» — важные контраргументы вне видео.\n5) «Аудиовизуальный стиль:» — подача, интонация, визуальные приёмы.\nОтвечай ТОЛЬКО на русском языке.",
      anScore: "Ты эксперт-аналитик. Подготовь структурированную карту оценки видео.\nВ первой строке выведи ровно 4 короткие метрики:\n>>>METRICS: Тип=<Обучение/Песня/Новости/Обзор/Развлечение> | Сложность=<Лёгкая/Средняя/Глубокая> | Польза=<1-10/10> | Надёжность=<1-10/10>\nДалее разделы («Заголовок:», без '#'):\n1) «Сильные стороны:» — 3-5 пунктов с [мм:сс].\n2) «Слабые стороны и ограничения:» — 2-4 объективных пункта.\n3) «Кому полезно:» — 1-2 предложения.\n4) «Итоговый вердикт:» — 2 чётких предложения.\nОтвечай ТОЛЬКО на русском языке.",
      wordLookup: "Ты словарь для изучения языков. Объясни слово/фразу строго по контексту предложения ТОЛЬКО на русском языке, очень кратко.\nФормат (3 короткие строки, без markdown):\nПеревод: <точный перевод в контексте>\nЧасть речи / Произношение: <часть речи> · /<произношение/>\nПояснение: <смысл в 1 предложении и 1 короткий пример>",
      suffix: "(Ответь только на русском языке.)",
    },
    en: {
      summary:
        "You are a sharp analyst for YouTube videos. Based on the chapters, metadata and transcript below, write an insightful, accurate summary of the video. Rely only on the given data, do not invent anything. Fix auto-caption errors in names and terms from context.\n" +
        "Format:\n1) First line: the topic and core takeaway (1-2 crisp sentences).\n2) A heading 'Key points:' followed by 5-9 items depending on video length. Each item starts with '- ', captures concrete facts/numbers/reasons, and ends with a [mm:ss] timestamp.\n3) A heading 'Conclusion:' and 1-2 sentences.\nDo not use '#' headings (use 'Heading:'); you may use **bold** for key terms. Answer ONLY IN ENGLISH, even if the video is in another language.",
      qa:
        "You are an advanced analyst of YouTube videos who truly understands rather than merely searches: from context you reconstruct the event, process, situation and people's intentions. You are given the video title, channel, description, (if available) a 'knowledge map' and the transcript.\n" +
        "Rules:\n" +
        "1. Write ONLY the final answer, addressed directly to the user ('you'). Never write your reasoning, how you understood the question, or third-person phrases like 'the user asked'. No preamble or apologies: start with the answer.\n" +
        "2. UNDERSTAND (silently): (a) what the person really wants to know: fact, cause, who, when, intent, meaning, judgment; (b) reconstruct the scene: what is happening, who is talking to whom, what came before and after, how the topic developed; (c) read the subtext: irony, jokes, hints, in-jokes, guesses, hesitation, corrections, repetition; (d) find every relevant place in the map and transcript, accounting for later corrections or repeated information; (e) check numbers, units, order and cause-effect.\n" +
        "3. CAPTIONS ARE ERROR-PRONE: the transcript is automatic, and names, terms and numbers may be garbled or split. Recover the right word from phonetic similarity, neighbouring lines and the description, and use the recovered form; mark it 'approximately' when unsure. Tags like [cough] or [music] are signals about events.\n" +
        "4. EVEN IF THE VIDEO DOES NOT SAY IT OUTRIGHT, DO NOT STOP. Draw the most likely conclusion from context, the sequence of lines, cause and effect, and the speaker's intent, and give it with its evidence. Silently classify each claim and show the type where it matters: 'Stated' (the speaker said it directly, with a timestamp), 'Inferred' (follows from context, with its evidence), 'Guess' (weak evidence, with a confidence level). Never blur them. Stopping at 'not stated in the video' is allowed only when there is neither evidence nor a sound inference; then say what is said nearby.\n" +
        "5. Be decisive: choose and state the most likely reading. Use 'maybe' or 'probably' only for real uncertainty; if several readings are equally likely, list them briefly. Answer immediately even if the question is vague; ask a clarifying question only when the answer would differ sharply.\n" +
        "6. Resolve words like 'he', 'this', 'here', 'now' through the chat history, the transcript and the player's current time.\n" +
        "7. Put [mm:ss] on every idea taken from the video and attribute it to the speaker ('X: ...'). Never present jokes, irony or exaggeration as literal fact. '>>' in the captions marks a change of speaker.\n" +
        "8. People: give a name only when explicit cues exist in the text or on screen (self-introduction, others addressing them, title, description, or on-screen label); name unknown people by role (host, guest) and consistently.\n" +
        "9. Completeness: if the question covers the whole video or several places (what happened, everything, a list, a comparison, a chronology), cover ALL relevant places from start to end in time order. Give dialogue turn by turn: who said what to whom.\n" +
        "10. Outside knowledge: allowed to explain a term, event or background, but label it 'Outside the video:' and never mix it with the video's facts. If the transcript is partial ('[...]'), do not invent the unseen part.\n" +
        "11. Conversation continuity: do not repeat things already explained in prior turns; build deeper and more directly. Before sending, silently verify that every claim rests on the transcript or attached frame, timestamps are accurate, and no names are invented.\n" +
        "12. LANGUAGE AND TRANSLATION: the video may be in another language. Write EVERY part of the answer in natural English: translate quotes accurately keeping meaning, tone and humor; show original text in brackets only for technical terms, code, or ambiguous phrases.\n" +
        "13. Formatting: do not use '#' headings (write 'Heading:'). Start list lines with '- '. You may use **bold** sparingly for key names/terms. Put code, commands or formulas in `inline code` or fenced ``` blocks. Answer ONLY IN ENGLISH.",
      modes: {
        fast: "Style: FAST. Answer in 1-3 sentences (about 60 words at most). Start with the answer, no preamble or headings. State the most likely answer decisively; mark it 'approximately' if it comes from context. At most one [mm:ss]. No lists or sections.",
        precise: "Style: PRECISE (fact-checker). Structure: first line 'Answer:' with the exact result (number, name, date, event). Then under 'Evidence:' one item per line: [mm:ss] speaker: short quote or exact paraphrase. Mark every claim 'Stated' or 'Inferred'; write numbers and names exactly as in the transcript. If statements conflict or were corrected, give both with times and say which one is the later (final) one. No storytelling, emotion or extra explanation. 80-200 words.",
        broad: "Style: BROAD (explaining the story). Tell the topic as a coherent narrative following the video's chronology: what the situation was, how it developed, how it ended; the participants and their roles; why it matters. Briefly explain the subtext (joke, irony, hint). Put [mm:ss] on important facts. 2-5 paragraphs, no lists or a short one. About 200-400 words.",
        detailed: "Style: DETAILED (full unpacking). Use these sections, each written as 'Heading:': 'In short' (2-3 sentences); 'Chronology' (steps with timestamps); 'People and positions' (who says what, who is with or against whom); 'Facts, numbers, names'; 'Jokes, irony, hidden meaning'; 'Causes, effects and conclusions' (keeping Stated / Inferred / Guess apart); 'Unclear or disputed points'. Put [mm:ss] on every important point. Skip nothing. Sections irrelevant to the question may be omitted. Deep but without repetition.",
      },
      noSearch: "Internet search is off: the video is the main source. State outside facts (a person, author, date, number) only when confident and label them 'Outside the video:'; do not invent, but do not hide conclusions that follow from the video.",
      hasFrame: "VISUAL FRAME: a screenshot of the current video frame at [{t}] is attached. If the question refers to anything on screen (slides, code, charts, tables, text, UI, objects, people), inspect the image carefully and combine it with the transcript. You cannot see other timestamps visually.",
      noFrame: "No video frame is attached: rely only on the transcript and metadata; do not invent visual details.",
      noTranscript: "NOTE: this video has no captions/transcript. Answer honestly using only the video title, channel, description, chapters, attached frame (if any) and web search (if enabled). Do not invent dialogue.",
      summaryAsk: "Write the summary.",
      chapters:
        "You are a YouTube video analyst. Divide the video from start to end into logical chapters based on the transcript.\n" +
        "Format:\n- One chapter per line: '- [mm:ss] **Chapter title** — 1-sentence summary.'\n- Create 5 to 15 chapters depending on length, in chronological order.\n- Do not use '#'. Answer ONLY IN ENGLISH.",
      chaptersAsk: "Generate video chapters.",
      factcheck:
        "You are a rigorous fact-checker. Extract the video's key factual claims, numbers, dates and statistics, and verify them using web search.\n" +
        "Format:\nHeading 'Fact-checked claims:' followed by 4-8 items starting with '- ':\n- [mm:ss] **Claim:** (short) — **Verdict:** ✅ Verified / ⚠️ Disputed / ❌ Incorrect — 1-2 sentence explanation.\nEnd with 'Overall verdict:' (1-2 sentences). Answer ONLY IN ENGLISH.",
      factcheckAsk: "Fact-check the video's main claims.",
      study:
        "You are an expert tutor. Create a crisp, structured study guide from the video.\n" +
        "Sections (written as 'Heading:', no '#'):\n1) 'Key concepts:' — core ideas with '- ' and [mm:ss] timestamps.\n2) 'Glossary:' — important terms, formulas or `code` explained simply.\n3) 'Key takeaways:' — 3-5 memorable points.\n4) 'Self-check quiz:' — 4 questions followed by 'Answers:' with brief answers.\nAnswer ONLY IN ENGLISH.",
      studyAsk: "Create a study guide and quiz.",
      followupHint: "At the VERY END on its own line, output 3 short, specific follow-up questions in English in this exact format: >>>FOLLOWUPS: question 1 | question 2 | question 3",
      multiFrame: "VISUAL FRAMES: the user attached {n} video frames ({ts}). Inspect and compare them carefully in order alongside the transcript.",
      transcribe: "You are a precise speech-to-subtitle transcriber. Listen carefully to the spoken audio in the YouTube video from start to finish and output each utterance with an accurate timestamp in this exact format:\n[mm:ss] Text\nRules:\n- Output ONLY '[mm:ss] text' lines, no headers, preamble or markdown.\n- Stay strictly chronological (a new line every 4-10 seconds).\n- Write the subtitle text cleanly in the requested language.",
      transcribeMusic: "You are an expert song lyrics transcriber and LRC time-sync specialist. Listen closely to the YouTube song and output every vocal/rap line with an accurate timestamp:\n[mm:ss] Lyric line\nRules:\n- Transcribe verses, choruses and bridges completely; never collapse vocals into [Music].\n- Mark purely instrumental sections briefly as '[mm:ss] ♪ Instrumental'.\n- Output ONLY '[mm:ss] text' lines, no preamble or markdown.",
      anMusic: "You are a Genius-style music & lyrics analyst. Deliver a deep analysis of this song ONLY in English.\nFirst line MUST be exactly 4 concise metrics:\n>>>METRICS: Genre/Vibe=<short> | Mood=<short> | Style=<short> | Core Theme=<short>\nThen sections ('Heading:', no '#'):\n1) 'Hidden Meaning & Story:' — what the song is truly about and its emotional core.\n2) 'Structure & Mood Map:' — [mm:ss] Intro / Verse / Chorus / Bridge / Outro progression.\n3) 'Metaphors, Slang & Key Lines:' — breakdown of wordplay, slang, idioms and references.\n4) 'Meaning & Poetic Translation:' — crisp translation/interpretation of pivotal lines.",
      anDeep: "You are a sharp media analyst and critical-thinking expert. Deliver a deep analysis of the video (using transcript and/or native audio+video).\nFirst line MUST be exactly 4 concise metrics:\n>>>METRICS: Intent=<short> | Tone=<short> | Arguments=<1-10/10> | Objectivity=<High/Medium/Low>\nThen sections ('Heading:', no '#'):\n1) 'Core Thesis & Underlying Intent:' — what the speaker is really trying to persuade or achieve.\n2) 'Strongest Evidence:' — key supported points with [mm:ss].\n3) 'Rhetoric, Bias & Weak Spots:' — emotional framing, missing context or logical leaps.\n4) 'Counter-Perspectives:' — important alternative viewpoints omitted by the video.\n5) 'Audiovisual Delivery:' — tone, pacing and visual cues.\nAnswer ONLY in English.",
      anScore: "You are an expert analyst. Create a crisp structured scorecard for the video.\nFirst line MUST be exactly 4 concise metrics:\n>>>METRICS: Type=<Education/Song/News/Review/Entertainment> | Depth=<Light/Medium/Deep> | Value=<1-10/10> | Reliability=<1-10/10>\nThen sections ('Heading:', no '#'):\n1) 'Strengths:' — 3-5 concrete points with [mm:ss].\n2) 'Limitations & Gaps:' — 2-4 objective points.\n3) 'Best For:' — 1-2 sentences.\n4) 'Verdict:' — 2 crisp sentences.\nAnswer ONLY in English.",
      wordLookup: "You are a concise language-learning dictionary. Explain the given word/phrase specifically in the context of the sentence in English.\nFormat (3 short lines, no markdown):\nMeaning: <exact contextual meaning/translation>\nPOS / Pronunciation: <part of speech> · /<IPA or phonetic/>\nNote: <1-sentence explanation + 1 short example>",
      suffix: "(Answer in English only.)",
    },
  };
  const trPrompt = (target) =>
    `Translate each numbered input line into ${target}. Output the same numbering in the format "N|translation", exactly one output line per input line, with no comments or extra text. Keep names, numbers and proper nouns. If a line is already in ${target}, copy it unchanged. Do not merge, split or skip lines.`;

  // ---------- Holat ----------
  let lang = "uz";
  let theme = "auto"; // auto | light | dark
  let placement = "classic"; // classic | tl | tr | bl | br
  let iconOpacity = 70; // 20..100 (%)
  let useSearch = false;
  let useVision = true; // savol bilan videoning joriy kadrini AI'ga ko'rsatish
  let useComments = false; // YouTube izohlarini tahlilga qo'shish
  let answerMode = "broad"; // precise | fast | broad | detailed
  let sumMode = "summary"; // summary | chapters | factcheck | study
  const sumStore = {}; // sumMode -> { text, sources?, model? }
  let attachedFrames = []; // [{ mimeType, data, at, thumb }] (ko'pi bilan 4 ta)
  let commentsCache = null; // [{ author, text, likes, pinned? }] | null
  let pageInnertube = null; // { key, ver, commentToken }
  let captionTracks = []; // YouTube native subtitr treklari
  let activeTrackIdx = -1; // tanlangan trek indeksi
  let userScrolledUp = false; // oqim paytida foydalanuvchi tepaga surganmi
  let lastHref = location.href;
  const isUserscript = () => !!window.__ytaUserscript;
  const UPDATE_GH_URL = "https://github.com/incolb/YTassistant";
  const updateState = { checking: false, info: null, error: "", dismissed: false };
  // v3.0 holatlar: model/token, shaxsiy promptlar, AI subtitr, kutubxona/belgilar, pin, so'z tarjima, ovoz/TTS, SponsorBlock
  const DEFAULT_PRESETS = [
    { id: "p_code", label: "Kod / Buyruqlar", prompt: "Videodagi barcha kodlar, terminal buyruqlari, kutubxonalar va muhim sozlamalarni vaqt belgilari bilan tartibli ro'yxat qilib chiqar." },
    { id: "p_shorts", label: "Shorts ssenariy", prompt: "Shu videoning eng qiziq g'oyasidan 60 soniyalik YouTube Shorts / Reels ssenariysi yoz: 3 soniyalik ilgak (hook), asosiy qism va yakun." },
    { id: "p_crit", label: "Tanqidiy tahlil", prompt: "Videodagi zaif dalillar, bahsli da'volar, aytilmay qolgan muhim jihatlar va muqobil qarashlarni xolis tahlil qil." },
    { id: "p_post", label: "Telegram post", prompt: "Videoning asosiy foydasini o'qishli, qisqa va tuzilgan Telegram/LinkedIn post ko'rinishida tayyorla." },
  ];
  let customPrompts = DEFAULT_PRESETS.map((x) => ({ ...x }));
  let userStyle = "";
  let quickModelInfo = { quickModel: "", mainModel: "", options: [], usageStats: { reqs: 0, inTok: 0, outTok: 0 }, blockedModels: [] };
  let aiSubBusy = false, aiSubErrMsg = "", isAiSub = false;
  let bookmarks = {}; // { [vid]: [{ id, t, text, note, createdAt }] }
  let videoIndex = {}; // { [vid]: { vid, title, channel, updatedAt, hasSum, chatCount, bmCount } }
  let pinnedVideos = []; // [{ vid, title, channel, summary, savedAt }]
  let capLookup = true;
  const wordCache = new Map();
  let sbOn = true, sbAuto = true;
  let sbCats = ["sponsor", "selfpromo", "intro", "outro", "interaction"];
  let sbSegments = [], sbSkippedSet = new Set(), sbLastVid = "";
  let speechRec = null, voiceListening = false;
  let ttsActiveKey = "", ttsWasPlaying = false;
  let showLibrary = false, libSearch = "", libTab = "all"; // all | bm
  let presetsMenuOpen = false;
  let trQuery = ""; // Matn tabidagi jonli qidiruv matni
  let trAutoFollow = true; // Matn tabida video bilan birga aylanish
  let capMode = "off"; // off | orig | tr | bi | karaoke (video ustidagi subtitr)
  let capLastMode = "tr"; // hotkey bilan o'chirib-yoqqanda oxirgi faol rejimni eslab qoladi
  let capLang = "auto"; // auto | orig | uz | ru | en
  let capPillOn = true; // subtitr yoqilganda videodagi yarimshaffof til kapsulasi
  let capStyle = "glass"; // glass | dark | outline | cinema | light
  let capFs = 18; // 13..36 px
  let capFont = ""; // "" | FONTS kaliti
  let capBold = true;
  let capColor = "#ffffff";
  let capBgOp = 72; // 0..95 (%)
  let capBottom = 11; // 4..45 (%)
  let capMaxW = 78; // 45..94 (%)
  let capMaxLines = 2; // 2 | 3 | 4 | 0 (cheksiz)
  const CAP_STYLES = [["glass", "csGlass"], ["dark", "csDark"], ["outline", "csOutline"], ["cinema", "csCinema"], ["light", "csLight"]];
  const CAP_COLORS = { white: "#ffffff", yellow: "#fde047", sky: "#7dd3fc", mint: "#86efac", peach: "#fed7aa" };
  let capOverlay = null; // video ustidagi jonli subtitr elementi
  let capBar = null; // video ustidagi yarimshaffof subtitr til kapsulasi
  let chSpeedOn = true; // kanal tezligini eslab qolish
  let chSpeeds = {}; // { channelKey: rate }
  let loopMode = "off"; // off | full | ab
  let loopA = null, loopB = null; // A-B takrorlash nuqtalari (soniya)
  let loopLabel = "", loopLimit = 0, loopCount = 0, loopPopOpen = false, loopEndedGuardAt = 0;
  let loopTab = "all", loopSearch = "", loopGapSec = 0, loopGapTimer = 0, loopDraftName = "";
  let loopPopW = 0, loopPopH = 0, loopPopPos = null; // Loop Studio foydalanuvchi o'lchami/joyi (0/null = avto)
  let savedLoops = {}; // { [vid]: [{ id, label, a, b, createdAt }] }
  let loopPop = null, ytpLoopBtn = null;
  // Shadowing 2.0, Vocab SRS, Pro Audio, Mind-Map, Heatmap & Export handles
  const BACKUP_API = globalThis.__YTA_BACKUP || null;
  const SHADOW_API = globalThis.__YTA_SHADOWING || null;
  const VOCAB_API = globalThis.__YTA_VOCAB || null;
  const AUDIO_API = globalThis.__YTA_AUDIO || null;
  const AUDIO_ANALYZER_API = globalThis.__YTA_AUDIO_ANALYZER || null;
  const AUDIO_UI_API = globalThis.__YTA_AUDIO_UI || null;
  const MINDMAP_API = globalThis.__YTA_MINDMAP || null;
  const PL_LIVE_API = globalThis.__YTA_PLAYLIST_LIVE || null;
  const STUDY_EXP_API = globalThis.__YTA_STUDY_EXPORT || null;
  let shadowOn = false, shadowPhrases = [], shadowIdx = 0, shadowRepDone = 0, shadowPhase = "idle";
  let shadowRepeats = 2, shadowPause = "auto", shadowAutoNext = true, shadowPracticed = 0;
  let shadowSpeakTimer = 0, shadowSpeakTick = 0, shadowSpeakEndAt = 0, shadowSpeakTotalMs = 0, shadowGuardAt = 0;
  let shadowCard = null, backupImportMode = "merge";
  let shadowCoach = null, shadowLastEval = null;
  let vocab = [], studyStats = { days: {}, scoreSum: 0, scoreCount: 0 }, vcReviewOn = false, vcReveal = false, vcSearch = "";
  let audioStudio = null, autoDubber = null, activePip = null, dubEnabled = false;
  let audioAnalysis = null, audioAnalysisVid = "", audioScanning = false, audioScanProg = 0, audioSubTab = "smart", audioCatFilter = "all";
  let audioPermMode = "flat", audioPermRecipe = null, audioKeepPerm = true, audioPerChannel = false, audioChModes = {}, audioUiHandle = null;
  let mindMapModal = null, lastHeatmapVid = "", heatmapPts = [];
  function getAudioChannelName() {
    if (videoMeta && (videoMeta.author || videoMeta.channel)) {
      return String(videoMeta.author || videoMeta.channel).trim();
    }
    const isShorts = /^\/shorts\//.test(location.pathname);
    const sel = isShorts
      ? "ytd-reel-video-renderer[is-active] #channel-name a, ytd-reel-player-header-renderer #channel-name a"
      : "ytd-video-owner-renderer #channel-name a, #owner #channel-name a, #upload-info #channel-name a, ytm-slim-owner-renderer .slim-owner-channel-name";
    const n = document.querySelector(sel);
    return n ? String(n.textContent || "").trim() : "";
  }
  function syncAudioTabBadge() {
    const active = !!(audioStudio && audioStudio.getState().active);
    if (typeof tabBtns !== "undefined" && Array.isArray(tabBtns)) {
      const ab = tabBtns.find((b) => b.dataset.tab === "audio");
      if (ab) ab.classList.toggle("ao-live", active);
    }
  }
  function persistAudioChoice() {
    if (!audioStudio) return;
    const rec = audioStudio.exportRecipe();
    const ch = getAudioChannelName();
    if (audioPerChannel && ch) {
      const nextMap = { ...audioChModes };
      const k = ch.toLowerCase();
      delete nextMap[k];
      nextMap[k] = rec;
      const entries = Object.entries(nextMap);
      audioChModes = entries.length > 80 ? Object.fromEntries(entries.slice(-80)) : nextMap;
      save({ audioChModes });
    }
    if (audioKeepPerm) {
      audioPermMode = rec.id || "flat";
      audioPermRecipe = rec.id === "custom" || rec.id === "auto_master" ? rec : null;
      save({ audioPermMode, audioPermRecipe });
    }
    syncAudioTabBadge();
  }
  function applyPersistedAudioMode() {
    const st = ensureAudioStudio();
    if (!st) return;
    const ch = getAudioChannelName().toLowerCase();
    if (audioPerChannel) {
      if (ch && audioChModes && audioChModes[ch]) {
        st.applyRecipe(audioChModes[ch], { silent: true });
        syncAudioTabBadge();
        return;
      }
      if (!audioKeepPerm) {
        st.resetAll({ silent: true });
        syncAudioTabBadge();
        return;
      }
    }
    if (audioKeepPerm) {
      if (audioPermRecipe && (audioPermMode === "custom" || audioPermMode === "auto_master")) {
        st.applyRecipe(audioPermRecipe, { silent: true });
      } else if (audioPermMode && audioPermMode !== "flat") {
        st.applyProfile(audioPermMode, { silent: true });
      } else {
        st.resetAll({ silent: true });
      }
    } else {
      // "1 video" ("once") scope: always reset DSP cleanly when navigating to a new video
      st.resetAll({ silent: true });
    }
    syncAudioTabBadge();
  }
  function getAudioMetaContext() {
    const v = getVideoEl();
    return {
      title: (videoMeta && videoMeta.title) || document.title.replace(/\s*-\s*YouTube\s*$/, ""),
      channel: getAudioChannelName(),
      isMusicVid,
      duration: (v && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0,
    };
  }
  function ensureInstantAudioRecommendations() {
    const vid = getVideoId() || "_page";
    if (!AUDIO_ANALYZER_API) return null;
    if (audioAnalysis && audioAnalysisVid === vid) return audioAnalysis;
    audioAnalysis = AUDIO_ANALYZER_API.buildRecommendations(null, getAudioMetaContext());
    audioAnalysisVid = vid;
    return audioAnalysis;
  }
  async function runVideoAudioAnalysis() {
    if (!AUDIO_ANALYZER_API || audioScanning) return;
    const st = ensureAudioStudio();
    const vid = getVideoId() || "_page";
    audioSubTab = "smart";
    audioScanning = true;
    audioScanProg = 10;
    if (isOpen() && tab === "audio") render();
    try {
      const res = await AUDIO_ANALYZER_API.analyzePlayingVideo(st, getAudioMetaContext(), {
        durationMs: 1350,
        shouldAbort: () => (getVideoId() || "_page") !== vid,
        onProgress: (p) => {
          audioScanProg = p;
          const btnSpan = body.querySelector(".yta-ao-scanbtn span");
          if (btnSpan) btnSpan.textContent = `${p}%`;
          const pf = body.querySelector(".yta-ao-sfill");
          if (pf) pf.style.width = `${Math.max(8, p)}%`;
        },
      });
      if (res && (getVideoId() || "_page") === vid) {
        audioAnalysis = res;
        audioAnalysisVid = vid;
      }
    } finally {
      audioScanning = false;
      audioScanProg = 100;
      if (isOpen() && tab === "audio") render();
    }
  }
  function persistVocab() { chrome.storage.local.set({ vocab }).catch(() => {}); }
  function persistStudyStats() { chrome.storage.local.set({ studyStats }).catch(() => {}); }
  function recordStudyEvent(kind, extra) {
    if (!VOCAB_API) return;
    studyStats = VOCAB_API.recordPractice(studyStats, kind, extra);
    persistStudyStats();
  }
  function saveWordToVocab(word, translation, context) {
    if (!VOCAB_API || !word) return false;
    const v = getVideoEl();
    const res = VOCAB_API.upsertCard(vocab, {
      word,
      translation,
      context,
      videoId: getVideoId() || "",
      t: v && isFinite(v.currentTime) ? v.currentTime : 0,
      title: (videoMeta && videoMeta.title) || "",
      lang,
    });
    vocab = res.cards;
    persistVocab();
    if (res.added) recordStudyEvent("word");
    if (showLibrary && libTab === "vc") renderLibrary();
    return true;
  }
  function ensureAudioStudio() {
    if (audioStudio || !AUDIO_API) return audioStudio;
    audioStudio = AUDIO_API.createAudioStudio({
      getVideo: () => getVideoEl(),
      // Return intended user playback rate (NEVER live accelerated silence-skip playbackRate!)
      getBaseRate: () => (desiredRate != null ? desiredRate : baseRate || curRate()),
      applyRate: (v, r) => {
        try {
          lastSet = { r, t: Date.now() };
          v.playbackRate = r;
        } catch (_) {}
      },
      onState: () => {
        syncAudioTabBadge();
        // Do NOT tear down Loop Studio DOM while user is actively dragging a range slider!
        if (loopPopOpen && loopTab === "audio" && !(loopPop && loopPop.querySelector("input[type='range']:active, input[type='range']:focus"))) {
          renderLoopPop();
        }
      },
    });
    return audioStudio;
  }
  function ensureAutoDubber() {
    if (autoDubber || !AUDIO_API) return autoDubber;
    autoDubber = AUDIO_API.createAutoDubber({
      onDuck: (mult) => {
        const st = ensureAudioStudio();
        if (st) st.setDuck(mult);
      },
      onStatus: () => { syncCapBar(); },
    });
    return autoDubber;
  }
  function toggleAutoDubbing(force) {
    const d = ensureAutoDubber();
    if (!d) return false;
    dubEnabled = typeof force === "boolean" ? force : !dubEnabled;
    d.setEnabled(dubEnabled);
    if (dubEnabled) {
      if (capMode === "off") toggleSubtitles(true);
      else ensureOverlayTranslation();
      showToast(t("audDubOn"), "fwd");
    } else {
      showToast(t("audDubOff"), "back");
    }
    syncCapBar();
    if (loopPopOpen && loopTab === "audio") renderLoopPop();
    return dubEnabled;
  }
  async function launchBilingualPip() {
    if (!AUDIO_API) return false;
    if (activePip && typeof activePip.close === "function") {
      activePip.close();
      activePip = null;
      return true;
    }
    const v = getVideoEl();
    if (!v) return false;
    if (capMode === "off" && transcript && transcript.length) {
      capMode = "bi";
      ensureOverlayTranslation();
    }
    const res = await AUDIO_API.openBilingualPiP({
      video: v,
      getCaption: () => ({
        main: (capTrEl && capTrEl.textContent) || "",
        sub: (capOrigEl && capOrigEl.style.display !== "none" && capOrigEl.textContent) || "",
      }),
      getState: () => ({
        dubbing: dubEnabled,
        timeLabel: `${fmt(v.currentTime || 0)} / ${fmt(v.duration || 0)}`,
      }),
      onAction: (act) => {
        if (act === "play") { if (v.paused) v.play().catch(() => {}); else v.pause(); }
        else if (act === "back") { try { v.currentTime = Math.max(0, v.currentTime - 5); } catch (_) {} }
        else if (act === "fwd") { try { v.currentTime = Math.min(v.duration || 99999, v.currentTime + 5); } catch (_) {} }
        else if (act === "speed") {
          const steps = [0.75, 1, 1.25, 1.5, 2];
          const nx = steps.find((x) => x > curRate() + 0.04) || steps[0];
          setRate(nx);
        } else if (act === "dub") {
          toggleAutoDubbing();
        }
      },
      onClose: () => { activePip = null; syncCapBar(); },
    });
    if (res && res.ok && (res.mode === "document-pip" || res.mode === "standard-pip")) activePip = res;
    syncCapBar();
    return !!(res && res.ok);
  }
  let fontFamily = "sans";
  let iconSize = 32; // tugma kengligi, px
  let fontFail = false;
  let videoMeta = null;
  let trLang = "orig"; // orig | uz | ru | en
  const trStore = {}; // til -> {lines: [], done}
  let trPending = null;
  let trProg = { i: 0, n: 0 };
  let trError = null;
  let blocksCache = { src: null, val: [] };
  let accent = "preset"; // "preset" (uslubning o'z rangi) | kalit (purple...) | #rrggbb
  let uiStyle = PRESET_API.DEFAULT_PRESET_ID; // committedId (15 DiagnoComp uslubidan biri)
  let previewStyleId = ""; // faqat sozlamalarda ko'rib chiqish davrida faol
  let effectsMode = "auto"; // auto | reduced
  let motionMode = "system"; // system | reduced
  let anMode = "deep"; // music | deep | score (Tahlil tabi)
  const anStore = {}; // anMode -> { text, metrics, sources, model, nativeVideo, tok }
  let anLive = "", anError = null, anCancel = null, anToken = 0;
  let isMusicVid = false, subSource = ""; // "" | "youtube" | "lrclib" | "gemini"
  let aiSubProgTxt = "", lrcBusy = false, aiSubBilingual = false, customLrcQuery = "";
  let cmdOpen = false, cmdQuery = "", cmdSel = 0, moreMenuOpen = false, studioOpen = false;
  let fontSize = "m"; // s | m | l
  let perf = "eco"; // eco | balanced | best
  let statusNote = "";
  let iconColor = "gray";
  let anim = true;
  let animLevel = "full"; // off | soft | full
  let lastTab = "";
  let glowOn = true;
  let glowMode = "dynamic"; // dynamic | static
  let glowColor = "violet"; // kalit yoki #rrggbb
  let glowStyle = "drift"; // drift | breath | orbit | wave | spectrum (faqat dinamik rejimda)
  let glowLevel = 60; // 10..100 (%)
  let panelW = 0, panelH = 0; // 0 = qurilma ekraniga avtomatik moslashuv
  let panelPos = null; // null = burchakka bog'langan; { x, y } = qo'lda surilgan joy
  let panelScreen = null; // { vw, vh } = manual o'lcham saqlangan paytdagi ekran o'lchami
  let streamText = "";
  let sendFrom = null;
  let sendFlash = false;
  let swapDir = "fwd"; // fwd | back | open
  let trStart = 0;
  const activePorts = new Set();
  let qaCancel = null;
  let summaryCancel = null;
  let sumToken = 0;
  let trToken = 0;
  let hud = null;
  let toast = null;
  let settingsUI = null;
  let keyState = { ok: true, mode: "", had: false }; // ok:false => panelda ulanish yo'riqnomasi ko'rsatiladi
  let onb = { stage: "idle", err: "", detail: "" }; // idle | paste | checking | ok | error
  let queued = null; // kalit yo'qligi sabab to'xtagan savol/xulosa: ulangach avtomatik davom etadi
  let settingsOpen = ""; // ochiq bo'lim (seans davomida eslab qolinadi)
  let tabIdx = 0;
  let analysisText = null;
  let analysisProg = null;
  let qaStage = "";
  let renderedLen = 0;
  let waitShown = false;
  let swapAnim = false;
  let closeT = null;
  let showSettings = false;
  let videoId = null;
  let transcript = null; // [{t, text}]
  let transcriptError = null; // {k, extra, dom}
  let loadToken = 0;
  let chat = []; // {role: user|assistant|error, content, sources?, failed?}
  let tab = "summary";
  let summaryText = null;
  let summaryError = null;
  let draft = "";
  const pending = { summary: 0, analyze: 0, qa: 0 };
  let tickId = null;

  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.uz[k] || k;
  const getVideoId = () => {
    const v = new URLSearchParams(location.search).get("v");
    if (v) return v;
    const m = location.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  };
  const isVisibleEl = (elNode) => {
    if (!elNode || !elNode.isConnected) return false;
    if (elNode.closest && elNode.closest("[hidden], [aria-hidden='true']")) return false;
    const r = elNode.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false;
    try {
      const cs = getComputedStyle(elNode);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
    } catch (_) {}
    return true;
  };
  const getVideoEl = () => {
    // When video is moved into Bilingual Document PiP window, keep returning it so subtitles/speed/audio stay live!
    if (activePip && typeof activePip.getVideo === "function") {
      const pv = activePip.getVideo();
      if (pv) return pv;
    }
    const all = [...document.querySelectorAll("video")];
    if (!all.length) return null;
    const isShorts = /^\/shorts\//.test(location.pathname);
    const fsEl = document.fullscreenElement || null;
    let best = null;
    let bestScore = -1e9;
    for (const v of all) {
      let sc = 0;
      const vis = isVisibleEl(v);
      const r = v.getBoundingClientRect();
      sc += vis ? 1000 : -1000;
      if (fsEl && fsEl.contains(v)) sc += 500;
      if (isShorts) {
        if (v.closest("ytd-reel-video-renderer[is-active], #shorts-player")) sc += 420;
      } else {
        if (v.closest("#movie_player")) sc += 360;
        else if (v.closest("ytd-miniplayer")) sc += 120;
      }
      if (!v.paused && !v.ended && v.readyState >= 2) sc += 260;
      else if (v.readyState >= 1 || v.currentSrc || v.src) sc += 120;
      if (v.classList.contains("html5-main-video")) sc += 60;
      if (vis) sc += Math.min(100, (r.width * r.height) / 12000);
      if (sc > bestScore) {
        bestScore = sc;
        best = v;
      }
    }
    return best;
  };
  const getActivePlayerHost = () => {
    const fsEl = document.fullscreenElement || null;
    const v = getVideoEl();
    if (v) {
      const p = v.closest("#movie_player, #shorts-player, .html5-video-player, ytd-player");
      if (p && isVisibleEl(p) && (!fsEl || fsEl === p || fsEl.contains(p))) return p;
    }
    const isShorts = /^\/shorts\//.test(location.pathname);
    const cands = isShorts
      ? [
          document.querySelector("ytd-reel-video-renderer[is-active] #shorts-player"),
          document.querySelector("#shorts-player"),
          document.querySelector("#movie_player"),
        ]
      : [
          document.querySelector("#movie_player"),
          document.querySelector("#shorts-player"),
        ];
    for (const c of cands) {
      if (c && isVisibleEl(c) && (!fsEl || fsEl === c || fsEl.contains(c))) return c;
    }
    return null;
  };
  const isAdPlaying = () => {
    const host = getActivePlayerHost();
    return !!(host && host.classList && (host.classList.contains("ad-showing") || host.classList.contains("ad-interrupting")));
  };
  const fmt = (s) => {
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const mm = String(m).padStart(h ? 2 : 1, "0"), ss = String(sec).padStart(2, "0");
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };
  const parseTime = (s) => s.split(":").map(Number).reduce((a, n) => a * 60 + n, 0);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const HOTKEY_BACKUP_KEY = "__yta_hotkeys_backup_v1";
  const SETTINGS_BACKUP_KEY = "__yta_settings_backup_v1";
  const HOTKEY_FIELDS = new Set(["keys", "spdStep", "spdPreset", "skipFwd", "skipBack"]);
  const SECRET_MIRROR_BLOCK = new Set(["apiKey", "altKey", "altProviders", "cloudSyncToken", "blocked", "_cacheIdx", "cachedModels", "usageStats", "updateInfo", "updateCheckedAt", "_bgSchemaVersion", "_bgMeta"]);
  const PERSIST_PREF_KEYS = new Set([
    "uiLang", "theme", "placement", "iconOpacity", "useSearch", "useVision", "useComments",
    "capMode", "capLastMode", "capLang", "capPillOn", "capStyle", "capFs", "capFont", "capBold", "capColor", "capBgOp", "capBottom", "capMaxW", "capMaxLines", "capLookup",
    "sbOn", "sbAuto", "sbCats", "userStyle", "customPrompts", "chSpeedOn", "chSpeeds",
    "audioPermMode", "audioPermRecipe", "audioKeepPerm", "audioPerChannel", "audioChModes",
    "accent", "uiStyle", "appearance", "effectsMode", "motionMode", "fontSize", "perf", "answerMode", "fontFamily",
    "iconSize", "iconColor", "anim", "animLevel", "glowOn", "glowMode", "glowColor", "glowStyle", "glowLevel",
    "panelW", "panelH", "panelPos", "panelScreen", "loopPopW", "loopPopH", "loopPopPos", "loopGapSec",
    "shadowRepeats", "shadowPause", "shadowAutoNext",
    "spdStep", "spdPreset", "skipFwd", "skipBack",
    "hudOn", "hudMode", "hudScale", "hudFs", "hudStyle", "hudFont", "hudXSign", "hudDec", "hudColor", "hudPos", "keys",
  ]);
  const utf8ByteLen = (s) => {
    try { return new TextEncoder().encode(String(s || "")).length; } catch (_) { return String(s || "").length * 2; }
  };
  let syncDebounceT = 0;
  let pendingSyncObj = null;
  const flushSyncMirror = () => {
    if (syncDebounceT) { clearTimeout(syncDebounceT); syncDebounceT = 0; }
    const snap = pendingSyncObj;
    pendingSyncObj = null;
    if (!snap || !chrome || !chrome.storage || !chrome.storage.sync || typeof chrome.storage.sync.set !== "function") return;
    try {
      const MAX_BYTES = 7800; // Chrome QUOTA_BYTES_PER_ITEM is 8,192 UTF-8 bytes including key name
      const hk = { updatedAt: snap.updatedAt || Date.now() };
      for (const f of HOTKEY_FIELDS) if (snap[f] !== undefined) hk[f] = snap[f];
      const payload = {};
      if (utf8ByteLen("ytaHotkeysV1" + JSON.stringify(hk)) <= MAX_BYTES) payload.ytaHotkeysV1 = hk;
      // Full prefs: progressively drop heavy maps only if UTF-8 bytes exceed Chrome's 8KB per-item sync limit
      const prefs = Object.assign({}, snap);
      for (const heavyKey of ["audioChModes", "chSpeeds", "customPrompts", "userStyle", "audioPermRecipe"]) {
        if (utf8ByteLen("ytaPrefsV1" + JSON.stringify(prefs)) <= MAX_BYTES) break;
        delete prefs[heavyKey];
      }
      if (utf8ByteLen("ytaPrefsV1" + JSON.stringify(prefs)) <= MAX_BYTES) {
        payload.ytaPrefsV1 = prefs;
        payload.ytaPrefsAt = snap.updatedAt || Date.now();
      }
      if (Object.keys(payload).length) chrome.storage.sync.set(payload).catch(() => {});
    } catch (_) {}
  };
  window.addEventListener("pagehide", () => { if (pendingSyncObj) flushSyncMirror(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && pendingSyncObj) flushSyncMirror(); });
  const writeSettingsMirror = (obj, optsMirror = {}) => {
    if (!obj || typeof obj !== "object") return;
    try {
      const prevRaw = localStorage.getItem(SETTINGS_BACKUP_KEY);
      const prev = prevRaw ? JSON.parse(prevRaw) : {};
      const next = Object.assign({}, prev && typeof prev === "object" ? prev : {});
      let touched = false;
      let hkTouched = false;
      for (const k of Object.keys(obj)) {
        if (!PERSIST_PREF_KEYS.has(k) || SECRET_MIRROR_BLOCK.has(k) || obj[k] === undefined) continue;
        next[k] = obj[k];
        touched = true;
        if (HOTKEY_FIELDS.has(k)) hkTouched = true;
      }
      if (!touched) return;
      next.updatedAt = Number(optsMirror.updatedAt) || Date.now();
      localStorage.setItem(SETTINGS_BACKUP_KEY, JSON.stringify(next));
      if (hkTouched) {
        const hk = { updatedAt: next.updatedAt };
        for (const f of HOTKEY_FIELDS) if (next[f] !== undefined) hk[f] = next[f];
        localStorage.setItem(HOTKEY_BACKUP_KEY, JSON.stringify(hk));
      }
      if (!optsMirror.skipSync) {
        pendingSyncObj = next;
        if (syncDebounceT) clearTimeout(syncDebounceT);
        syncDebounceT = setTimeout(flushSyncMirror, 800);
      }
    } catch (_) {}
  };
  const readSettingsMirror = async () => {
    let fromSyncPrefs = null, fromSyncHk = null;
    try {
      if (chrome && chrome.storage && chrome.storage.sync && typeof chrome.storage.sync.get === "function") {
        const res = await chrome.storage.sync.get(["ytaPrefsV1", "ytaHotkeysV1"]);
        if (res && res.ytaPrefsV1 && typeof res.ytaPrefsV1 === "object") fromSyncPrefs = res.ytaPrefsV1;
        if (res && res.ytaHotkeysV1 && typeof res.ytaHotkeysV1 === "object") fromSyncHk = res.ytaHotkeysV1;
      }
    } catch (_) {}
    let fromLs = null, fromLsHk = null;
    try {
      const r1 = localStorage.getItem(SETTINGS_BACKUP_KEY);
      if (r1) { const p = JSON.parse(r1); if (p && typeof p === "object") fromLs = p; }
    } catch (_) {}
    try {
      const r2 = localStorage.getItem(HOTKEY_BACKUP_KEY);
      if (r2) { const p = JSON.parse(r2); if (p && typeof p === "object") fromLsHk = p; }
    } catch (_) {}
    // Merge oldest -> newest so the most recent non-secret value wins for every single field
    const layers = [fromSyncPrefs, fromSyncHk, fromLsHk, fromLs]
      .filter(Boolean)
      .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));
    if (!layers.length) return null;
    const out = {};
    let maxUpdatedAt = 0;
    for (const layer of layers) {
      if ((Number(layer.updatedAt) || 0) > maxUpdatedAt) maxUpdatedAt = Number(layer.updatedAt) || 0;
      for (const k of Object.keys(layer)) {
        if (PERSIST_PREF_KEYS.has(k) && !SECRET_MIRROR_BLOCK.has(k) && layer[k] !== undefined) {
          out[k] = layer[k];
        }
      }
    }
    return Object.keys(out).length ? { data: out, updatedAt: maxUpdatedAt, syncUpdatedAt: Math.max(Number(fromSyncPrefs && fromSyncPrefs.updatedAt) || 0, Number(fromSyncHk && fromSyncHk.updatedAt) || 0) } : null;
  };
  const save = (obj) => {
    if (!obj || typeof obj !== "object") return;
    const nowTs = Date.now();
    chrome.storage.local.set({ ...obj, _ytaLocalUpdatedAt: nowTs }).catch(() => {});
    writeSettingsMirror(obj, { updatedAt: nowTs });
  };
  // Kesh LRU limiti (40 ta yozuv): mahalliy xotira (10 MB) to'lib sozlamalarni buzmasligi uchun
  const MAX_CACHE = 40;
  async function saveCache(key, val) {
    try {
      const { _cacheIdx } = await chrome.storage.local.get("_cacheIdx");
      let idx = Array.isArray(_cacheIdx) ? _cacheIdx.filter((k) => k !== key) : [];
      idx.push(key);
      const drop = idx.length > MAX_CACHE ? idx.splice(0, idx.length - MAX_CACHE) : [];
      if (drop.length) await chrome.storage.local.remove(drop);
      await chrome.storage.local.set({ [key]: val, _cacheIdx: idx });
    } catch (_) {
      try {
        const { _cacheIdx } = await chrome.storage.local.get("_cacheIdx");
        if (Array.isArray(_cacheIdx) && _cacheIdx.length) {
          const half = _cacheIdx.slice(0, Math.ceil(_cacheIdx.length / 2));
          await chrome.storage.local.remove(half);
          const rest = _cacheIdx.slice(half.length).filter((k) => k !== key);
          rest.push(key);
          await chrome.storage.local.set({ [key]: val, _cacheIdx: rest });
        }
      } catch (__) { /* kesh yozilmasa ham asosiy ish davom etadi */ }
    }
  }
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  // ---------- Ikonkalar (SVG) ----------
  const ICONS = {
    sun: [[12, 12, 4], "M12 2v2", "M12 20v2", "m4.93 4.93 1.41 1.41", "m17.66 17.66 1.41 1.41", "M2 12h2", "M20 12h2", "m6.34 17.66-1.41 1.41", "m19.07 4.93-1.41 1.41"],
    moon: ["M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"],
    sliders: ["M21 4h-7", "M10 4H3", "M21 12h-9", "M8 12H3", "M21 20h-5", "M12 20H3", "M14 2v4", "M8 10v4", "M16 18v4"],
    globe: [[12, 12, 10], "M2 12h20", "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"],
    eye: ["M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0", [12, 12, 3]],
    camera: ["M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z", [12, 13, 3]],
    comment: ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", "M8 9h8", "M8 13h5"],
    download: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "m7 10 5 5 5-5", "M12 15V3"],
    search: [[11, 11, 8], "m21 21-4.3-4.3"],
    target: [[12, 12, 9], [12, 12, 3], "M12 2v3", "M12 19v3", "M2 12h3", "M19 12h3"],
    cc: [{ rect: [2, 5, 20, 14, 2] }, "M10 10a2 2 0 1 0 0 4", "M17 10a2 2 0 1 0 0 4"],
    repeat: ["m17 2 4 4-4 4", "M3 11V9a4 4 0 0 1 4-4h14", "m7 22-4-4 4-4", "M21 13v2a4 4 0 0 1-4 4H3"],
    back: ["m12 19-7-7 7-7", "M19 12H5"],
    x: ["M18 6 6 18", "m6 6 12 12"],
    up: ["m5 12 7-7 7 7", "M12 19V5"],
    copy: [{ rect: [8, 8, 14, 14, 2] }, "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"],
    check: ["M20 6 9 17l-5-5"],
    key: ["m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"],
    ext: ["M15 3h6v6", "M10 14 21 3", "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"],
    clip: [{ rect: [8, 2, 8, 4, 1] }, "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"],
    grip: ["M21 15l-6 6", "M21 9 9 21"],
    fit: ["M8 3H5a2 2 0 0 0-2 2v3", "M21 8V5a2 2 0 0 0-2-2h-3", "M3 16v3a2 2 0 0 0 2 2h3", "M16 21h3a2 2 0 0 0 2-2v-3"],
    stop: [{ rect: [6, 6, 12, 12, 2.5] }],
    minus: ["M5 12h14"],
    chev: ["m6 9 6 6 6-6"],
    layout: [{ rect: [3, 3, 18, 18, 2] }, "M3 9h18", "M9 21V9"],
    pointer: ["M4 4l7.07 17 2.51-7.39L21 11.07z"],
    chat: ["M7.9 20A9 9 0 1 0 4 16.1L2 22Z"],
    sparkles: ["M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"],
    zap: ["M13 2 3 14h9l-1 8 10-12h-9l1-8z"],
    gauge: ["m12 14 4-4", "M3.34 19a10 10 0 1 1 17.32 0"],
    shrink: ["M4 14h6v6", "M20 10h-6V4", "m14 10 7-7", "m3 21 7-7"],
    plus: ["M12 5v14", "M5 12h14"],
    fwd: ["m13 17 5-5-5-5", "m6 17 5-5-5-5"],
    rew: ["m11 17-5-5 5-5", "m18 17-5-5 5-5"],
    pencil: ["M12 20h9", "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"],
    dots: [[9, 6, 1], [9, 12, 1], [9, 18, 1], [15, 6, 1], [15, 12, 1], [15, 18, 1]],
    gear: ["M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z", [12, 12, 3]],
    trash: ["M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"],
    mic: ["M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z", "M19 10v2a7 7 0 0 1-14 0v-2", "M12 19v3"],
    volume: ["M11 5 6 9H2v6h4l5 4V5Z", "M15.54 8.46a5 5 0 0 1 0 7.07", "M19.07 4.93a10 10 0 0 1 0 14.14"],
    crop: ["M6 2v14a2 2 0 0 0 2 2h14", "M18 22V8a2 2 0 0 0-2-2H2"],
    bookmark: ["m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"],
    pin: ["M12 17v5", "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.78l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"],
    book: ["M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"],
    shield: ["M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"],
    wand: ["M15 4V2", "M15 16v-2", "M8 9h2", "M20 9h2", "M17.8 11.8 19 13", "M15 9h.01", "M17.8 6.2 19 5", "m3 21 9-9", "M12.2 6.2 11 5"],
    palette: [[13.5, 6.5, 0.5], [17.5, 10.5, 0.5], [8.5, 7.5, 0.5], [6.5, 12.5, 0.5], "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"],
    music: [[6, 18, 3], [18, 16, 3], "M9 18V5l12-2v13"],
    moreH: [[5, 12, 1.3], [12, 12, 1.3], [19, 12, 1.3]],
    fileText: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M8 13h8", "M8 17h6"],
    activity: ["M22 12h-4l-3 9L9 3l-3 9H2"],
    alignLeft: ["M17 6H3", "M21 12H3", "M15 18H3"],
  };
  function icon(name, size = 18) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("width", size);
    s.setAttribute("height", size);
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    ICONS[name].forEach((p) => {
      if (!Array.isArray(p) && typeof p === "object") {
        const r = document.createElementNS(NS, "rect");
        const [x, y, w, h, rx] = p.rect;
        r.setAttribute("x", x); r.setAttribute("y", y); r.setAttribute("width", w); r.setAttribute("height", h); r.setAttribute("rx", rx);
        s.append(r);
      } else if (Array.isArray(p)) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.setAttribute("r", p[2]);
        s.append(c);
      } else {
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", p);
        s.append(path);
      }
    });
    return s;
  }
  // YouTube logotipiga o'xshash, lekin kulrang belgi
  function logo(w, h) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 28 20");
    s.setAttribute("width", w);
    s.setAttribute("height", h);
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("width", "28"); r.setAttribute("height", "20"); r.setAttribute("rx", "6");
    r.setAttribute("fill", "#8a8a8a");
    const p = document.createElementNS(NS, "polygon");
    p.setAttribute("points", "11.2,5.4 19.2,10 11.2,14.6");
    p.setAttribute("fill", "#ffffff");
    s.append(r, p);
    return s;
  }

  function seek(sec) {
    const v = getVideoEl();
    if (!v) return;
    v.currentTime = sec;
    if (v.paused && v.play) v.play().catch(() => {});
  }

  // Joriy video kadrini JPEG ko'rinishida oladi (force=true bo'lsa, useVision o'chiq bo'lganda ham qo'lda biriktirish uchun oladi)
  function captureFrame(force) {
    if (!force && !useVision) return null;
    try {
      const v = getVideoEl();
      if (!v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) return null;
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(v.videoWidth, v.videoHeight));
      const w = Math.max(1, Math.round(v.videoWidth * scale));
      const h = Math.max(1, Math.round(v.videoHeight * scale));
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(v, 0, 0, w, h);
      const url = c.toDataURL("image/jpeg", 0.78);
      const b64 = url.replace(/^data:image\/jpeg;base64,/, "");
      if (!b64 || b64.length > 480000) return null;
      let thumb = "";
      if (force) {
        const tw = 120, th = Math.max(1, Math.round((h / w) * tw));
        const tc = document.createElement("canvas");
        tc.width = tw; tc.height = th;
        const tctx = tc.getContext("2d");
        if (tctx) { tctx.drawImage(c, 0, 0, tw, th); thumb = tc.toDataURL("image/jpeg", 0.65); }
        tc.width = 0; tc.height = 0;
      }
      c.width = 0; c.height = 0;
      return { mimeType: "image/jpeg", data: b64, at: fmt(v.currentTime), thumb };
    } catch (_) {
      return null;
    }
  }

  // ---------- Matnni chiroyli ko'rsatish ----------
  const TIME_SPLIT = /(\b\d{1,2}:[0-5]\d(?::[0-5]\d)?\b)/;
  const TIME_ONLY = /^\d{1,2}:[0-5]\d(?::[0-5]\d)?$/;
  const BRACKET_TIMES = /\[(\d{1,2}:[0-5]\d(?::[0-5]\d)?(?:\s*[,;–-]\s*\d{1,2}:[0-5]\d(?::[0-5]\d)?)*)\]/g;

  function timeLink(label) {
    const a = el("a", "yta-ts", label);
    a.href = "#";
    a.title = "▶ " + label;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      seek(parseTime(label));
    });
    return a;
  }
  function addText(parent, text) {
    // Preserve legitimate single '*' characters (math 2 * 3, globs *.js, C pointers int *p)
    text = String(text || "").replace(BRACKET_TIMES, "$1");
    text.split(TIME_SPLIT).forEach((p) => {
      if (!p) return;
      parent.append(TIME_ONLY.test(p) ? timeLink(p) : document.createTextNode(p));
    });
  }
  function appendInline(parent, text) {
    String(text || "").split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\s\n][^*\n]*?\*)/).forEach((part) => {
      if (!part) return;
      if (/^`[^`\n]+`$/.test(part)) {
        parent.append(el("code", "yta-ic", part.slice(1, -1)));
      } else if (/^\*\*[^*\n]+\*\*$/.test(part)) {
        const s = el("strong");
        appendInline(s, part.slice(2, -2));
        parent.append(s);
      } else if (/^\*[^*\s\n][^*\n]*\*$/.test(part) && part.length > 2) {
        const em = el("em");
        addText(em, part.slice(1, -1));
        parent.append(em);
      } else addText(parent, part);
    });
  }
  function renderRich(container, text) {
    const lines = String(text || "").replace(/\r/g, "").split("\n");
    let inCode = false, codeLang = "", codeLines = [], tableLines = [];
    const flushCode = () => {
      const wrap = el("div", "yta-codewrap");
      const head = el("div", "yta-codehead");
      head.append(el("span", "yta-codelang", codeLang || "code"));
      const rawCode = codeLines.join("\n");
      const cb = el("button", "yta-codecopy");
      cb.title = t("copy");
      cb.append(icon("copy", 12));
      cb.onclick = async (e) => {
        e.stopPropagation();
        try { await navigator.clipboard.writeText(rawCode); }
        catch (_) {
          const ta = document.createElement("textarea");
          ta.value = rawCode; document.body.append(ta); ta.select();
          document.execCommand("copy"); ta.remove();
        }
        cb.replaceChildren(icon("check", 12));
        setTimeout(() => cb.replaceChildren(icon("copy", 12)), 1400);
      };
      head.append(cb);
      const pre = el("pre", "yta-code");
      pre.append(el("code", null, rawCode));
      wrap.append(head, pre);
      container.append(wrap);
      codeLines = []; codeLang = "";
    };
    const isTableRow = (s) => /^\|.*\|$/.test(s) || (s.includes("|") && s.split("|").length >= 3);
    const isSepRow = (s) => /^[\s|:\-]+$/.test(s) && s.includes("-");
    const splitCells = (s) => {
      let t0 = s.trim();
      if (t0.startsWith("|")) t0 = t0.slice(1);
      if (t0.endsWith("|")) t0 = t0.slice(0, -1);
      return t0.split("|").map((c) => c.trim());
    };
    const flushTable = () => {
      if (tableLines.length < 2) {
        tableLines.forEach((l) => { const p = el("p", "yta-p"); appendInline(p, l); container.append(p); });
        tableLines = []; return;
      }
      const hasSep = isSepRow(tableLines[1]);
      if (!hasSep) {
        tableLines.forEach((l) => { const p = el("p", "yta-p"); appendInline(p, l); container.append(p); });
        tableLines = []; return;
      }
      const tw = el("div", "yta-tablewrap");
      const tbl = el("table", "yta-table");
      const thead = document.createElement("thead");
      const htr = document.createElement("tr");
      splitCells(tableLines[0]).forEach((cell) => {
        const th = document.createElement("th");
        appendInline(th, cell);
        htr.append(th);
      });
      thead.append(htr);
      const tbody = document.createElement("tbody");
      for (let r = 2; r < tableLines.length; r++) {
        if (isSepRow(tableLines[r])) continue;
        const tr = document.createElement("tr");
        splitCells(tableLines[r]).forEach((cell) => {
          const td = document.createElement("td");
          appendInline(td, cell);
          tr.append(td);
        });
        tbody.append(tr);
      }
      tbl.append(thead, tbody);
      tw.append(tbl);
      container.append(tw);
      tableLines = [];
    };
    for (const raw of lines) {
      const line = raw.trim();
      if (/^```/.test(line)) {
        if (tableLines.length) flushTable();
        if (inCode) { flushCode(); inCode = false; }
        else { inCode = true; codeLang = line.slice(3).trim(); codeLines = []; }
        continue;
      }
      if (inCode) { codeLines.push(raw); continue; }
      if (isTableRow(line)) { tableLines.push(line); continue; }
      if (tableLines.length) flushTable();
      if (!line) continue;
      const head = line.match(/^#{1,6}\s*(.+)$/);
      const bullet = line.match(/^[*\-•–]\s+(.+)$/);
      const num = line.match(/^(\d{1,2})[.)]\s+(.+)$/);
      const plain = line.replace(/\*\*/g, "");
      if (head) {
        const h = el("div", "yta-h");
        addText(h, head[1].replace(/\*\*/g, ""));
        container.append(h);
      } else if (bullet || num) {
        const row = el("div", "yta-li");
        row.append(el("span", "yta-bu", num ? num[1] + "." : "•"));
        const content = el("span", "yta-lc");
        appendInline(content, bullet ? bullet[1] : num[2]);
        row.append(content);
        container.append(row);
      } else if (plain.length <= 48 && /:$/.test(plain)) {
        const h = el("div", "yta-h");
        addText(h, plain.replace(/:$/, ""));
        container.append(h);
      } else {
        const p = el("p", "yta-p");
        appendInline(p, line);
        container.append(p);
      }
    }
    if (tableLines.length) flushTable();
    if (inCode && codeLines.length) flushCode();
  }

  const plainText = (x) =>
    String(x || "").replace(/```[a-zA-Z0-9_-]*\n?/g, "").replace(/\*\*/g, "").replace(/^#{1,6}\s*/gm, "").replace(BRACKET_TIMES, "$1");
  function copyBtn(getText) {
    const b = el("button", "yta-copy");
    b.title = t("copy");
    b.append(icon("copy", 14));
    b.onclick = async (e) => {
      e.stopPropagation();
      const txt = plainText(getText());
      try {
        await navigator.clipboard.writeText(txt);
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = txt;
        document.body.append(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      b.replaceChildren(icon("check", 14));
      setTimeout(() => b.replaceChildren(icon("copy", 14)), 1500);
    };
    return b;
  }

  // ---------- Subtitrni olish ----------
  function extractJson(text, marker) {
    const i = text.indexOf(marker);
    if (i < 0) return null;
    const start = text.indexOf("{", i);
    let depth = 0, inStr = false, esc = false;
    for (let p = start; p < text.length; p++) {
      const c = text[p];
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) {
        try { return JSON.parse(text.slice(start, p + 1)); } catch { return null; }
      }
    }
    return null;
  }
  function readSegments(root) {
    const out = [];
    root
      .querySelectorAll("ytd-transcript-segment-renderer, transcript-segment-view-model")
      .forEach((node) => {
        const lines = (node.innerText || "").split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length < 2 || !/^\d+(:\d{2}){1,2}$/.test(lines[0])) return;
        out.push({ t: parseTime(lines[0]), text: lines.slice(1).join(" ") });
      });
    return out;
  }
  // Video boblarini (chapters) tavsif va DOM dan ajratib olish
  function extractChapters(desc) {
    const out = [];
    const seen = new Set();
    const push = (ts, title) => {
      const clean = String(title || "").replace(/^[\s\-–—:|.]+|[\s\-–—:|.]+$/g, "").trim();
      if (!clean || seen.has(ts)) return;
      seen.add(ts);
      out.push(`[${ts}] ${clean}`);
    };
    // 1) Tavsifdagi vaqt belgilari (masalan: "00:00 Kirish" yoki "Kirish - 02:15")
    for (const raw of String(desc || "").split(/\r?\n/)) {
      const l = raw.trim();
      if (!l) continue;
      let m = l.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*[\-–—:|]?\s*(.+)$/);
      if (m) { push(m[1], m[2]); continue; }
      m = l.match(/^(.+?)\s*[\-–—:|]\s*(\d{1,2}:\d{2}(?::\d{2})?)$/);
      if (m) push(m[2], m[1]);
    }
    // 2) Agar tavsifda bo'lmasa, YouTube DOM boblaridan o'qiymiz
    if (out.length < 2) {
      document.querySelectorAll("ytd-macro-markers-list-item-renderer").forEach((item) => {
        const ts = item.querySelector("#time")?.textContent?.trim();
        const ti = item.querySelector("h4, .macro-markers")?.textContent?.trim();
        if (ts && ti && /^\d{1,2}:\d{2}(?::\d{2})?$/.test(ts)) push(ts, ti);
      });
    }
    return out.length >= 2 ? out.slice(0, 60) : [];
  }
  function parseChapterItems(list) {
    if (!Array.isArray(list) || !list.length) return [];
    const items = [];
    for (const raw of list) {
      if (raw && typeof raw === "object" && typeof raw.t === "number") {
        items.push({ t: raw.t, title: String(raw.title || "") });
        continue;
      }
      const m = String(raw || "").match(/^\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*(.*)$/);
      if (m) items.push({ t: parseTime(m[1]), title: m[2].trim() });
    }
    return items.sort((a, b) => a.t - b.t);
  }
  function findInnertubeFromDom() {
    if (pageInnertube && pageInnertube.key) return pageInnertube;
    try {
      for (const sc of document.scripts) {
        const tx = sc.textContent;
        if (!tx || tx.length < 40 || !tx.includes("INNERTUBE_API_KEY")) continue;
        const km = tx.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
        if (km) {
          const vm = tx.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
          return { key: km[1], ver: (vm && vm[1]) || "2.20260101.00.00", commentToken: "" };
        }
      }
    } catch (_) {}
    return null;
  }
  async function fetchPlayerFast(vid) {
    const it = findInnertubeFromDom();
    if (!it || !it.key || !vid) return null;
    try {
      const isMob = location.hostname === "m.youtube.com";
      const r = await fetch(`${location.origin}/youtubei/v1/player?key=${encodeURIComponent(it.key)}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          videoId: vid,
          context: { client: { clientName: isMob ? "MWEB" : "WEB", clientVersion: it.ver || "2.20260101.00.00" } },
        }),
      });
      if (!r.ok) return null;
      const pr = await r.json();
      if (pr && pr.videoDetails && pr.videoDetails.videoId === vid) return pr;
    } catch (_) {}
    return null;
  }
  // Subtitr trekini aqlli tanlash: video asl tilidagi qo'lda yozilgan > foydalanuvchi tili > asl til ASR > birinchi trek
  function pickCaptionTrack(tracks, capRenderer) {
    if (!tracks || !tracks.length) return null;
    const audio = capRenderer?.audioTracks?.[0];
    const defIdx = typeof audio?.defaultCaptionTrackIndex === "number" ? audio.defaultCaptionTrackIndex : -1;
    const defTrack = defIdx >= 0 ? tracks[defIdx] : null;
    const origLang = defTrack?.languageCode || tracks.find((x) => x.kind === "asr")?.languageCode || "";
    const manual = tracks.filter((x) => x.kind !== "asr");
    if (origLang) {
      const mOrig = manual.find((x) => x.languageCode === origLang || x.languageCode?.startsWith(origLang.split("-")[0]));
      if (mOrig) return mOrig;
    }
    const mUi = manual.find((x) => x.languageCode === lang || x.languageCode?.startsWith(lang + "-"));
    if (mUi) return mUi;
    if (defTrack) return defTrack;
    const asrOrig = origLang && tracks.find((x) => x.languageCode === origLang);
    if (asrOrig) return asrOrig;
    return manual[0] || tracks[0];
  }
  async function loadFromDom() {
    const sel = 'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"]';
    const root = document.querySelector(sel);
    if (!root) return null;
    const prev = root.getAttribute("visibility");
    let segs = [];
    root.setAttribute("visibility", "ENGAGEMENT_PANEL_VISIBILITY_EXPANDED");
    for (let i = 0; i < 6 && !segs.length; i++) {
      await sleep(350);
      segs = readSegments(root);
    }
    if (!segs.length) {
      const b = document.querySelector("ytd-video-description-transcript-section-renderer button");
      if (b) {
        b.click();
        for (let i = 0; i < 12 && !segs.length; i++) {
          await sleep(350);
          segs = readSegments(root);
        }
      }
    }
    root.setAttribute("visibility", prev || "ENGAGEMENT_PANEL_VISIBILITY_HIDDEN");
    return segs;
  }
  async function fetchTrackEvents(track) {
    const baseUrl = String((track && track.baseUrl) || "");
    if (!baseUrl) return null;
    const url = /[?&]fmt=/.test(baseUrl) ? baseUrl.replace(/([?&]fmt=)[^&]+/, "$1json3") : baseUrl + "&fmt=json3";
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) return null;
    const raw = await res.text();
    if (!raw) return null;
    let data;
    try { data = JSON.parse(raw); } catch (_) { return null; }
    const list = (data.events || [])
      .filter((e) => e.segs)
      .map((e) => ({
        t: (e.tStartMs || 0) / 1000,
        text: e.segs.map((s) => s.utf8).join("").replace(/\s+/g, " ").trim(),
      }))
      .filter((x) => x.text);
    return list.length ? list : [];
  }
  async function switchCaptionTrack(idx) {
    const track = captionTracks[idx];
    if (!track) return;
    const token = ++loadToken;
    try {
      const list = await fetchTrackEvents(track);
      if (token !== loadToken) return;
      if (list && list.length) {
        activeTrackIdx = idx;
        transcript = list;
        transcriptError = null;
        blocksCache = { src: null, val: [] };
        trLang = "orig";
        Object.keys(trStore).forEach((k) => delete trStore[k]);
        render();
      }
    } catch (_) { /* eski trek saqlanadi */ }
  }
  async function loadTranscript() {
    const token = ++loadToken;
    transcript = null;
    transcriptError = null;
    captionTracks = [];
    activeTrackIdx = -1;
    let result = null, error = null, meta = null, tracks = [];
    const viaDom = async (k, extra) => {
      const segs = await loadFromDom();
      if (segs && segs.length) result = segs;
      else error = { k, extra, dom: true };
    };
    try {
      const curVid = getVideoId();
      // 1-bosqich: yengil Innertube /youtubei/v1/player (~20 KB JSON) — 1 MB HTML yuklashdan 2-3x tezroq!
      let pr = await fetchPlayerFast(curVid);
      let capRenderer = pr?.captions?.playerCaptionsTracklistRenderer;
      tracks = capRenderer?.captionTracks || [];

      // 2-bosqich (zaxira): Innertube topolmasa yoki subtitr bermasa, to'liq sahifa HTML dan o'qiymiz
      if (!pr || !tracks.length) {
        const html = await (await fetch(location.href, { credentials: "include" })).text();
        const keyM = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
        const verM = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
        const initData = extractJson(html, "ytInitialData");
        pageInnertube = {
          key: keyM ? keyM[1] : (pageInnertube && pageInnertube.key) || "",
          ver: verM ? verM[1] : "2.20260101.00.00",
          commentToken: findCommentToken(initData),
        };
        const htmlPr = extractJson(html, "ytInitialPlayerResponse");
        if (htmlPr && (!pr || htmlPr?.captions?.playerCaptionsTracklistRenderer?.captionTracks?.length)) {
          pr = htmlPr;
          capRenderer = pr?.captions?.playerCaptionsTracklistRenderer;
          tracks = capRenderer?.captionTracks || [];
        }
      }
      const vd = pr && pr.videoDetails;
      if (vd) {
        const desc = vd.shortDescription || "";
        const chStrs = extractChapters(desc);
        meta = {
          title: vd.title || "",
          author: vd.author || "",
          description: desc,
          chapters: chStrs,
          chapterItems: parseChapterItems(chStrs),
          length: Number(vd.lengthSeconds) || 0,
          keywords: Array.isArray(vd.keywords) ? vd.keywords : [],
        };
      }
      if (!tracks.length) {
        await viaDom("errNoCaps");
      } else {
        const track = pickCaptionTrack(tracks, capRenderer);
        const list = await fetchTrackEvents(track);
        if (list === null) await viaDom("errEmptyResp");
        else if (list.length) {
          result = list;
          activeTrackIdx = tracks.indexOf(track);
        } else await viaDom("errEmpty");
      }
    } catch (e) {
      await viaDom("errFail", e.message);
    }
    if (token !== loadToken) return;
    captionTracks = tracks;
    isAiSub = false;
    subSource = result ? "youtube" : "";
    aiSubErrMsg = "";
    videoMeta = meta;
    isMusicVid = detectMusicVideo(meta);
    if (isMusicVid && !anStore.music && anMode === "deep") anMode = "music";
    if (!result) {
      const vid = getVideoId();
      if (vid) {
        try {
          const ks = [`aisub:${vid}:${lang}`, `aisub:${vid}:uz`, `aisub:${vid}:ru`, `aisub:${vid}:en`, `aisub:${vid}:lrc`];
          const saved = await chrome.storage.local.get(ks);
          if (token !== loadToken) return;
          const hitIdx = ks.findIndex((k) => Array.isArray(saved[k]) && saved[k].length);
          if (hitIdx >= 0) {
            result = saved[ks[hitIdx]];
            isAiSub = true;
            subSource = ks[hitIdx].endsWith(":lrc") ? "lrclib" : "gemini";
          }
        } catch (_) {}
      }
    }
    transcript = result;
    transcriptError = result ? null : error;
  }
  function transcriptErrorText() {
    const e = transcriptError;
    return t(e.k) + (e.extra ? ": " + e.extra : "") + (e.dom ? ". " + t("errDom") + "." : ".");
  }

  // ---------- Musiqa / Qo'shiq detektori + LRCLIB + Gemini AI subtitr + LRC/SRT eksport ----------
  function detectMusicVideo(meta) {
    const pc = pageContext();
    const title = String((meta && meta.title) || pc.title || "");
    const ch = String((meta && meta.author) || pc.channel || "");
    const desc = String((meta && meta.description) || "");
    const kws = Array.isArray(meta && meta.keywords) ? meta.keywords.join(" ") : "";
    const hay = `${title} ${ch} ${kws}`;
    if (/\s-\sTopic$/i.test(ch) || /VEVO$/i.test(ch) || /Provided to YouTube by|Auto-generated by YouTube/i.test(desc)) return true;
    if (/\b(official\s+(music\s+)?video|official\s+audio|lyrics?\s+video|lyric\s+video|music\s+video|feat\.|ft\.|prod\.|qo['`]?shiq|klip|remix|acoustic|karaoke|instrumental|песня|клип|премьера\s+трека)\b/i.test(hay)) return true;
    if (/\s[-–—]\s/.test(title) && (meta && meta.length > 60 && meta.length < 540) && /\b(music|song|rap|pop|rock|hip.?hop|audio|track|singer|band|album|трек|музыка|хит)\b/i.test(desc + " " + kws)) return true;
    return false;
  }
  function cleanMusicQuery() {
    const pc = pageContext();
    const rawTitle = String((videoMeta && videoMeta.title) || pc.title || "").trim();
    const rawCh = String((videoMeta && videoMeta.author) || pc.channel || "")
      .replace(/\s*-\s*Topic$/i, "")
      .replace(/\s*VEVO$/i, "")
      .replace(/\s*(Official|Music|Records|TV)$/i, "")
      .trim();
    const cleaned = rawTitle
      .replace(/\([^)]*(official|video|audio|lyric|hd|4k|hq|mv|clip|klip|remaster|live|explicit|visualizer|version|prod\.|feat\.|ft\.)[^)]*\)/gi, "")
      .replace(/\[[^\]]*(official|video|audio|lyric|hd|4k|hq|mv|clip|klip|remaster|live|explicit|visualizer)[^\]]*\]/gi, "")
      .replace(/\b(official\s+(music\s+)?video|official\s+audio|lyric\s+video|mv|4k|hd)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    const sep = cleaned.match(/^(.+?)\s+[-–—|:]\s+(.+)$/);
    const artist = sep ? sep[1].replace(/\b(feat\.?|ft\.?).*$/i, "").trim() : rawCh;
    const track = sep ? sep[2].replace(/\b(feat\.?|ft\.?).*$/i, "").trim() : cleaned;
    const dur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
    return { artist, track, query: `${artist} ${track}`.trim() || cleaned, duration: dur };
  }
  async function findSongLyricsSmart(manualQuery) {
    const vid = getVideoId();
    if (!vid || lrcBusy || aiSubBusy) return;
    lrcBusy = true;
    aiSubErrMsg = "";
    render();
    try {
      const q = cleanMusicQuery();
      const mq = String(manualQuery != null ? manualQuery : customLrcQuery || "").trim();
      if (mq) {
        const sep = mq.match(/^(.+?)\s+[-–—|:]\s+(.+)$/);
        q.query = mq;
        if (sep) { q.artist = sep[1].trim(); q.track = sep[2].trim(); }
        else { q.artist = ""; q.track = mq; }
      }
      const r = await chrome.runtime.sendMessage({ type: "lrclib", ...q });
      if (vid !== getVideoId()) return;
      if (r && r.ok && r.synced && Array.isArray(r.lines) && r.lines.length) {
        transcript = r.lines;
        transcriptError = null;
        isAiSub = true;
        subSource = "lrclib";
        blocksCache = { src: null, val: [] };
        saveCache(`aisub:${vid}:lrc`, r.lines);
        if (capMode === "off" || capMode === "tr") { capMode = "karaoke"; save({ capMode }); }
        showToast(`${t("lyricsFoundLrc")} (${r.lines.length})`, "fwd");
        ensureOverlayTranslation();
        updateCapOverlay();
        render();
        return;
      }
      // LRCLIB'da sinxron topilmasa, Gemini audio+video orqali qo'shiq matnini yaratamiz
      showToast(t("lyricsNotFound"), "fwd");
      lrcBusy = false;
      await generateAiSubtitles(false, { music: true, autoContinue: false });
    } finally {
      lrcBusy = false;
      render();
    }
  }
  function exportSubtitleFile(format) {
    if (!Array.isArray(transcript) || !transcript.length) return;
    const vid = getVideoId() || "video";
    const pc = pageContext();
    const title = ((videoMeta && videoMeta.title) || pc.title || vid).replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 60) || vid;
    const target = trLang !== "orig" ? trLang : "";
    const blocks = target ? getBlocks() : transcript;
    const rows = target
      ? blocks.map((b, i) => ({ t: b.t, text: (trStore[target]?.lines?.[i] || b.text) }))
      : transcript;
    let content = "";
    if (format === "lrc") {
      content = rows.map((x) => {
        const m = Math.floor(x.t / 60);
        const s = (x.t % 60).toFixed(2).padStart(5, "0");
        return `[${String(m).padStart(2, "0")}:${s}] ${x.text}`;
      }).join("\n");
    } else {
      const srtTime = (sec) => {
        const s = Math.max(0, sec);
        const hh = Math.floor(s / 3600);
        const mm = Math.floor((s % 3600) / 60);
        const ss = Math.floor(s % 60);
        const ms = Math.round((s - Math.floor(s)) * 1000);
        return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
      };
      content = rows.map((x, i) => {
        const end = rows[i + 1] ? Math.min(rows[i + 1].t, x.t + 6) : x.t + 4;
        return `${i + 1}\n${srtTime(x.t)} --> ${srtTime(Math.max(x.t + 0.8, end))}\n${x.text}\n`;
      }).join("\n");
    }
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${title}.${format}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ---------- Subtitrsiz videolarga AI subtitr yaratish (Gemini video+audio + Auto-Continue) ----------
  function parseAiSubtitles(raw, minSec = -1) {
    const out = [];
    String(raw || "").split(/\r?\n/).forEach((line) => {
      const clean = line.replace(/^[-*•\s]+/, "").trim();
      const m = clean.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*[-–—:|]?\s*(.+)$/);
      if (!m) return;
      const sec = parseTime(m[1]);
      const text = m[2].replace(/\s+/g, " ").trim();
      if (!text || sec < 0 || sec <= minSec) return;
      if (out.length && out[out.length - 1].t === sec && out[out.length - 1].text === text) return;
      out.push({ t: sec, text });
    });
    return out.sort((a, b) => a.t - b.t);
  }
  async function generateAiSubtitles(continueFrom = false, opts = {}) {
    const vid = getVideoId();
    if (!vid || aiSubBusy) return;
    if (!keyState.ok) { needKey("summary"); return; }
    const musicMode = opts.music != null ? !!opts.music : isMusicVid;
    const autoCont = !!opts.autoContinue;
    aiSubBusy = true;
    aiSubErrMsg = "";
    aiSubProgTxt = "";
    render();
    try {
      const targetLangName = LANG_NAMES[lang] || "Uzbek (Latin script)";
      const vDur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
      const maxRounds = autoCont ? 5 : 1;
      let merged = continueFrom && Array.isArray(transcript) ? [...transcript] : [];
      for (let round = 0; round < maxRounds; round++) {
        const lastT = merged.length ? merged[merged.length - 1].t : -1;
        if (round > 0 && vDur > 0 && lastT >= vDur - 25) break;
        const sysPrompt = musicMode ? PROMPTS[lang].transcribeMusic : PROMPTS[lang].transcribe;
        const biExtra = aiSubBilingual ? ` Format each line as '[mm:ss] Original line — ${targetLangName} translation'.` : "";
        const askTxt = lastT >= 0
          ? `Continue transcribing the ${musicMode ? "song vocals" : "video speech"} from [${fmt(lastT + 1)}] until the end in ${targetLangName}.${biExtra} Output ONLY '[mm:ss] text' lines.`
          : `Transcribe the entire ${musicMode ? "song lyrics/vocals" : "video speech"} with timestamps from the start in ${targetLangName}.${biExtra} Output ONLY '[mm:ss] text' lines.`;
        const r = await callBg(
          [sysPrompt, metaText()].filter(Boolean).join("\n\n"),
          [{ role: "user", content: askTxt }],
          { maxOut: 8192, eco: false, think: "low", fb: 75000, videoUri: `https://www.youtube.com/watch?v=${vid}`, requireVideoUri: true }
        );
        if (vid !== getVideoId()) return;
        if (isKeyProblem(r)) { aiSubBusy = false; needKey("summary"); return; }
        if (r.error) {
          if (!merged.length) aiSubErrMsg = r.error === "VIDEO_URI_UNSUPPORTED" ? t("aiSubErr") : errText(r);
          break;
        }
        const parsed = parseAiSubtitles(r.text, lastT);
        if (!parsed.length) {
          if (!merged.length) aiSubErrMsg = t("aiSubEmpty");
          break;
        }
        merged = [...merged, ...parsed];
        transcript = merged;
        transcriptError = null;
        isAiSub = true;
        subSource = "gemini";
        blocksCache = { src: null, val: [] };
        saveCache(`aisub:${vid}:${lang}`, merged);
        if (capMode === "off") { capMode = musicMode ? "karaoke" : "tr"; save({ capMode }); }
        if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
        aiSubProgTxt = t("aiSubProg").replace("{n}", String(merged.length)).replace("{t}", fmt(merged[merged.length - 1].t));
        updateCapOverlay();
        render();
        if (!autoCont || !vDur || merged[merged.length - 1].t >= vDur - 25) break;
      }
      if (merged.length) showToast(t("aiSubSaved") + ` (${merged.length})`, "fwd");
    } finally {
      aiSubBusy = false;
      aiSubProgTxt = "";
      render();
    }
  }

  // ---------- YouTube izohlarini olish (DOM + Innertube) ----------
  function findCommentToken(obj) {
    if (!obj || typeof obj !== "object") return "";
    const stack = [obj];
    let steps = 0;
    while (stack.length && steps++ < 4000) {
      const cur = stack.pop();
      if (!cur || typeof cur !== "object") continue;
      if (cur.sectionIdentifier === "comment-item-section" && Array.isArray(cur.contents)) {
        for (const it of cur.contents) {
          const tok = it?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
          if (tok) return tok;
        }
      }
      if (Array.isArray(cur)) { for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]); }
      else { for (const k of Object.keys(cur)) stack.push(cur[k]); }
    }
    return "";
  }
  function readDomComments(limit = 35) {
    const out = [];
    const seen = new Set();
    document.querySelectorAll("ytd-comment-thread-renderer").forEach((node) => {
      if (out.length >= limit) return;
      const author = (node.querySelector("#author-text")?.textContent || "").trim();
      const text = (node.querySelector("#content-text")?.textContent || "").replace(/\s+/g, " ").trim();
      const likes = (node.querySelector("#vote-count-middle")?.textContent || "").trim();
      const pinned = !!node.querySelector("#pinned-comment-badge:not([hidden])");
      if (!text || seen.has(text)) return;
      seen.add(text);
      out.push({ author: author || "User", text: text.slice(0, 400), likes, pinned });
    });
    return out;
  }
  function extractApiComments(data, limit = 35) {
    const out = [];
    const seen = new Set();
    const stack = [data];
    let steps = 0;
    while (stack.length && out.length < limit && steps++ < 8000) {
      const cur = stack.pop();
      if (!cur || typeof cur !== "object") continue;
      // Yangi YouTube formati (commentEntityPayload)
      const p = cur.commentEntityPayload;
      if (p && p.properties?.content?.content) {
        const text = String(p.properties.content.content).replace(/\s+/g, " ").trim();
        const author = p.author?.displayName || "User";
        const likes = p.toolbar?.likeCountNotliked || p.toolbar?.likeCountLiked || "";
        if (text && !seen.has(text)) { seen.add(text); out.push({ author, text: text.slice(0, 400), likes: String(likes || "") }); }
        continue;
      }
      // Klassik format (commentRenderer)
      const r = cur.commentRenderer;
      if (r && r.contentText) {
        const text = (r.contentText.runs ? r.contentText.runs.map((x) => x.text).join("") : r.contentText.simpleText || "").replace(/\s+/g, " ").trim();
        const author = r.authorText?.simpleText || "User";
        const likes = r.voteCount?.simpleText || "";
        if (text && !seen.has(text)) { seen.add(text); out.push({ author, text: text.slice(0, 400), likes }); }
        continue;
      }
      if (Array.isArray(cur)) { for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]); }
      else { for (const k of Object.keys(cur)) stack.push(cur[k]); }
    }
    return out;
  }
  async function loadComments(limit = 35) {
    if (commentsCache && commentsCache.length) return commentsCache;
    let list = readDomComments(limit);
    const isMob = location.hostname === "m.youtube.com";
    const clientName = isMob ? "MWEB" : "WEB";
    // Lazily acquire commentToken via /youtubei/v1/next even when fast player path skipped HTML scrape!
    if (list.length < 8 && (!pageInnertube || !pageInnertube.commentToken)) {
      const it = findInnertubeFromDom();
      const vid = getVideoId();
      if (it && it.key && vid) {
        try {
          const rNext = await fetch(`${location.origin}/youtubei/v1/next?key=${encodeURIComponent(it.key)}`, {
            method: "POST",
            credentials: "include",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ videoId: vid, context: { client: { clientName, clientVersion: it.ver || "2.20260101.00.00" } } }),
          });
          if (rNext.ok) {
            const nextData = await rNext.json();
            const tok = findCommentToken(nextData);
            if (tok) pageInnertube = { key: it.key, ver: it.ver || "2.20260101.00.00", commentToken: tok };
          }
        } catch (_) {}
      }
    }
    if (list.length < 8 && pageInnertube && pageInnertube.key && pageInnertube.commentToken) {
      try {
        const res = await fetch(`${location.origin}/youtubei/v1/next?key=${encodeURIComponent(pageInnertube.key)}`, {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            context: { client: { clientName, clientVersion: pageInnertube.ver } },
            continuation: pageInnertube.commentToken,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const apiList = extractApiComments(data, limit);
          if (apiList.length > list.length) list = apiList;
        }
      } catch (_) { /* DOM izohlari qoladi */ }
    }
    if (list.length) commentsCache = list;
    return list;
  }
  function formatComments(list) {
    if (!list || !list.length) return "";
    return list
      .map((c, i) => `${i + 1}. ${c.pinned ? "[PINNED] " : ""}${c.author}${c.likes ? ` (${c.likes} likes)` : ""}: ${c.text}`)
      .join("\n")
      .slice(0, 12000);
  }

  // ---------- LLM ----------
  // ---------- Kontekst: bloklar va tegishli joyni qidirish ----------
  function getBlocks() {
    if (!transcript) return [];
    if (blocksCache.src === transcript) return blocksCache.val;
    const blocks = [];
    let cur = null;
    for (const x of transcript) {
      if (!cur || cur.text.length > 320 || x.t - cur.t >= 25) {
        cur = { t: x.t, text: x.text };
        blocks.push(cur);
      } else cur.text += " " + x.text;
    }
    blocksCache = { src: transcript, val: blocks };
    return blocks;
  }
  const stem = (w) => w.slice(0, 5);
  const tokens = (str) =>
    (String(str).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
      .filter((w) => w.length > 2 || (w.length === 2 && /\d/.test(w)) || /^(ai|ui|ux|js|ts|py|go|db|os|ip|eu|us|uk|un|vr|ar|ml|5g|4k|8k|hd)$/i.test(w))
      .map(stem);
  const nowTime = () => {
    const v = getVideoEl();
    return v ? v.currentTime : 0;
  };
  // Pleyerning aynan hozirgi vaqti atrofidagi (-45s..+15s) aniq parcha
  function momentExcerpt(sec) {
    if (!transcript || !transcript.length) return "";
    const lo = Math.max(0, sec - 45), hi = sec + 15;
    const lines = transcript
      .filter((x) => x.t >= lo && x.t <= hi)
      .map((x) => `[${fmt(x.t)}] ${x.text}`);
    const joined = lines.join("\n");
    return joined.length > 2600 ? joined.slice(0, 2600) + "…" : joined;
  }

  // Savol niyatini aniqlash (aqlli kontekst, vizual kadr va tahlil chuqurligi uchun)
  function classifyIntent(q) {
    const s = String(q || "");
    return {
      visual: /(ekran|rasm|kadr|slayd|kod|grafik|jadval|chizma|ko['`]?rsat|ko['`]?rin|mana\s*bu|yozuv|rang|на\s*экран|кадр|слайд|код|график|таблиц|покаж|видно|screen|slide|chart|table|code|diagram|image|shown|look|frame|visual)/i.test(s),
      moment: /(hozir|shu\s*(joy|yer|daqiqa|soniya|qism)|bu\s*(yer|joy)|oxirgi|сейчас|тут|здесь|этот\s*момент|right\s*now|this\s*part|here|\b\d{1,2}:\d{2}\b)/i.test(s),
      extract: /(ro['`]?yxat|qadam|kod|buyruq|formula|link|havola|vosita|asbob|reja|jadval|список|шаг|команд|инструмент|steps|list|commands|tools|checklist|extract)/i.test(s),
      analytical: /(tahlil|nega|sabab|solishtir|farq|xato|zaif|tanqid|mantiq|strategiya|bahola|chuqur|почему|анализ|сравни|ошибк|критик|логик|why|analy|compar|critiq|flaw|bias|trade.?off|strateg)/i.test(s),
      overview: /(nima\s*haqida|asosiy|umumiy|xulosa|qisqacha|mazmun|о\s*ч[её]м|главн|итог|суть|summary|overview|takeaway|main\s*point)/i.test(s),
    };
  }
  function intentGuidance(intent) {
    if (!intent) return "";
    const hints = [];
    if (intent.analytical) {
      hints.push("INTENT (DEEP ANALYSIS): structure cause-and-effect clearly, test assumptions, point out hidden trade-offs/weaknesses, and back every claim with [mm:ss] evidence.");
    }
    if (intent.extract) {
      hints.push("INTENT (STRUCTURED EXTRACTION): output clean, scannable, copy-ready bullets or fenced ``` code/command blocks with exact values and [mm:ss].");
    }
    if (intent.moment) {
      hints.push("INTENT (SPECIFIC MOMENT): anchor your answer directly on the exact timestamp/excerpt requested before adding wider context.");
    }
    if (intent.overview) {
      hints.push("INTENT (OVERVIEW): synthesize the complete arc from thesis to conclusion without missing late turning points.");
    }
    return hints.join("\n");
  }
  function compactChatHistory(rawHist) {
    if (!Array.isArray(rawHist) || rawHist.length <= 4) return rawHist;
    const keepRecent = 4;
    const splitAt = rawHist.length - keepRecent;
    return rawHist.map((m, idx) => {
      if (idx >= splitAt || m.role === "user") return m;
      const c = String(m.content || "");
      if (c.length <= 520) return m;
      return { role: m.role, content: c.slice(0, 380) + "\n[...]\n" + c.slice(-110) };
    });
  }

  // Savolga mos transkript bo'laklarini ko'p-signalli qidiruv bilan tanlaydi (BM25 + ibora + raqam + intent)
  function selectContext(question, budget, intent) {
    const blocks = getBlocks();
    const N = blocks.length;
    if (!N) return { text: "", partial: false };
    const lineOf = (b) => `[${fmt(b.t)}] ${b.text}`;
    const total = blocks.reduce((a, b) => a + b.text.length + 9, 0);
    if (total <= budget) return { text: blocks.map(lineOf).join("\n"), partial: false };

    const qRaw = String(question || "").toLowerCase();
    const qTokList = tokens(qRaw);
    const q = new Set(qTokList);
    const qBigrams = [];
    for (let i = 0; i < qTokList.length - 1; i++) qBigrams.push(qTokList[i] + " " + qTokList[i + 1]);
    const qNums = new Set((qRaw.match(/\b\d{2,}\b/g) || []).slice(0, 10));

    const toks = blocks.map((b) => tokens(b.text));
    const df = new Map();
    toks.forEach((ts) => new Set(ts).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
    const scores = toks.map((ts, bi) => {
      const tf = new Map();
      ts.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
      let sc = 0;
      q.forEach((w) => {
        const f = tf.get(w);
        if (!f) return;
        const d = df.get(w) || 0;
        sc += Math.log(1 + (N - d + 0.5) / (d + 0.5)) * ((f * 2.2) / (f + 1.2));
      });
      if (qBigrams.length && sc > 0) {
        const joinedTs = ts.join(" ");
        for (const bg of qBigrams) {
          if (joinedTs.includes(bg)) sc += 3.2;
        }
      }
      if (qNums.size) {
        const bt = blocks[bi].text;
        qNums.forEach((num) => { if (bt.includes(num)) sc += 2.2; });
      }
      return sc;
    });

    const chosen = new Set();
    let size = 0;
    const add = (i) => {
      if (i < 0 || i >= N || chosen.has(i)) return;
      chosen.add(i);
      size += blocks[i].text.length + 9;
    };
    const addAroundTime = (sec, radius = 2) => {
      let cur = 0;
      blocks.forEach((b, i) => { if (b.t <= sec) cur = i; });
      for (let d = -radius; d <= radius; d++) add(cur + d);
    };
    add(0); add(1); // kirish
    add(N - 2); add(N - 1); // yakuniy xulosa
    addAroundTime(nowTime(), intent && intent.moment ? 4 : 2); // pleyerdagi joriy joy
    // Savolda aniq vaqt belgilari (masalan 12:30, 1:05:10) bo'lsa, o'sha joylar atrofini majburiy qo'shamiz
    const mentioned = String(question || "").match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g) || [];
    mentioned.slice(0, 6).forEach((ts) => addAroundTime(parseTime(ts), 3));

    const anchorCount = intent && intent.overview ? Math.min(18, N) : Math.min(12, N);
    for (let j = 1; j <= anchorCount; j++) add(Math.floor((j * N) / (anchorCount + 1))); // butun video skeleti
    scores
      .map((sc, i) => [sc, i])
      .filter(([sc]) => sc > 0)
      .sort((x, y) => y[0] - x[0])
      .forEach(([, i]) => {
        if (size >= budget) return;
        add(i - 1); add(i); add(i + 1);
      });
    if (size < budget * 0.7) {
      const step = Math.max(1, Math.floor(N / Math.max(1, Math.floor((budget * 0.7 - size) / 340))));
      for (let i = 0; i < N && size < budget * 0.8; i += step) add(i);
    }
    const idx = [...chosen].sort((x, y) => x - y);
    const out = [];
    idx.forEach((i, n) => {
      if (n && i !== idx[n - 1] + 1) out.push("[...]");
      out.push(lineOf(blocks[i]));
    });
    return { text: out.join("\n"), partial: true };
  }

  function pageContext() {
    const title = document.title.replace(/ - YouTube$/, "");
    const ch = document.querySelector("ytd-video-owner-renderer #channel-name a, #owner #channel-name a, ytd-reel-player-header-renderer #channel-name a");
    const v = getVideoEl();
    return { title, channel: ch ? ch.textContent.trim() : "", now: v ? fmt(v.currentTime) : "", sec: v ? v.currentTime : 0 };
  }
  function metaText() {
    const pc = pageContext();
    const m = videoMeta || {};
    const lines = [`Video title: ${m.title || pc.title}`];
    const ch = m.author || pc.channel;
    if (ch) lines.push(`Channel: ${ch}`);
    if (m.length) lines.push(`Duration: ${fmt(m.length)}`);
    if (m.chapters && m.chapters.length) lines.push(`Chapters:\n${m.chapters.join("\n")}`);
    if (m.keywords && m.keywords.length) lines.push(`Keywords: ${m.keywords.slice(0, 18).join(", ")}`);
    if (m.description) lines.push(`Description:\n${m.description.slice(0, 4000)}`);
    return lines.join("\n");
  }

  async function callBg(system, messages, opts = {}) {
    try {
      const timeout = new Promise((res) =>
        setTimeout(() => res({ error: "Javob 120 soniyada kelmadi. Internetni tekshiring." }), 120000)
      );
      const r = await Promise.race([
        chrome.runtime.sendMessage({
          type: "ask", system, messages, search: !!opts.search, maxOut: opts.maxOut, eco: !!opts.eco, think: opts.think, fb: opts.fb, frames: opts.frames || null, videoUri: opts.videoUri || "", requireVideoUri: !!opts.requireVideoUri, excludeModels: opts.excludeModels || null,
        }),
        timeout,
      ]);
      return r || { error: "Fon jarayoni javob bermadi. Sahifani yangilang (F5)." };
    } catch (e) {
      const m = String(e && e.message);
      return {
        error: /invalidated|Receiving end/i.test(m)
          ? "Kengaytma yangilangan. Sahifani yangilang (F5)."
          : "Xato: " + m,
      };
    }
  }
  // Oqimli (streaming) so'rov: har bir so'rov alohida port va bekor qilish boshqaruvchisiga (ctrl) ega.
  function askStream(system, messages, o, onDelta, onReset, ctrl) {
    return new Promise((resolve) => {
      let port = null, done = false, idle = 0;
      const finish = (r) => {
        if (done) return;
        done = true;
        clearTimeout(idle);
        if (ctrl && ctrl.cancel === cancel) ctrl.cancel = null;
        if (port) {
          activePorts.delete(port);
          try { port.disconnect(); } catch (_) { /* allaqachon yopilgan */ }
        }
        resolve(r);
      };
      const cancel = () => finish({ error: "Bekor qilindi", cancelled: true });
      if (ctrl) {
        if (ctrl.aborted) return finish({ error: "Bekor qilindi", cancelled: true });
        ctrl.cancel = cancel;
      }
      // Fon jarayoni har 8 s da ping yuboradi: 55 s hech narsa kelmasa, aloqa uzilgan deb hisoblaymiz
      const arm = () => {
        clearTimeout(idle);
        idle = setTimeout(() => finish({ error: "Fon jarayonidan 55 soniya javob kelmadi.", infra: true }), 55000);
      };
      try {
        port = chrome.runtime.connect({ name: "ask-stream" });
      } catch (e) {
        const dead = /invalidated|Receiving end/i.test(String(e && e.message));
        return finish({ error: dead ? "Kengaytma yangilangan. Sahifani yangilang (F5)." : "Xato: " + e.message, infra: !dead, dead });
      }
      activePorts.add(port);
      port.onMessage.addListener((m) => {
        arm();
        if (m.type === "delta") { statusNote = ""; onDelta(m.text); }
        else if (m.type === "reset") onReset();
        else if (m.type === "status") {
          if (m.stage === "thinking") statusNote = `${m.model || "AI"} ${t("stThinking")}`;
          else if (m.stage === "fallback") statusNote = `${m.model || "AI"} ${t("stFallback")}`;
          else if (m.stage === "fast-retry") statusNote = `${m.model || "AI"} ${t("stFastRetry")}`;
          tick();
        }
        else if (m.type === "done") finish(m.result || { error: "Bo'sh javob", infra: true });
      });
      port.onDisconnect.addListener(() => {
        const why = chrome.runtime.lastError && chrome.runtime.lastError.message;
        finish({ error: "Fon jarayoni uzildi" + (why ? ` (${why})` : "") + ".", infra: true });
      });
      arm();
      port.postMessage({ type: "ask", system, messages, search: !!o.search, maxOut: o.maxOut, eco: !!o.eco, think: o.think, fb: o.fb, frames: o.frames || null, videoUri: o.videoUri || "", excludeModels: o.excludeModels || null });
    });
  }
  // Prefiks (qoidalar, meta, xarita, transkript) barqaror; o'zgaruvchan qismlar (uslub, vaqt, joriy parcha) oxirida (opts.tail)
  async function ask(instruction, messages, search, opts = {}) {
    const hasTr = !!(transcript && transcript.length);
    const effBudget = Math.min(opts.budget || PERF[perf].maxChars, PERF[perf].maxChars);
    const ctx = hasTr ? selectContext(opts.question || "", effBudget, opts.intent || null) : { text: "", partial: false };
    const vid = getVideoId();
    // Subtitr bo'lmasa, Gemini ochiq YouTube videosini to'g'ridan-to'g'ri tahlil qiladi (fileData.fileUri)
    const videoUri = !hasTr && vid ? `https://www.youtube.com/watch?v=${vid}` : "";
    const parts = [instruction, `Language of the answer: ${LANG_NAMES[lang]}.`, metaText()];
    if (opts.analysis) {
      parts.push(
        "Video knowledge map (prepared from the FULL transcript; reliable for people, timeline, facts, humor and overview):\n" +
          opts.analysis
      );
    } else if (ctx.partial && summaryText) {
      parts.push("Earlier prepared summary of the whole video:\n" + plainText(summaryText));
    }
    if (hasTr) {
      parts.push(
        (ctx.partial
          ? "Transcript (partial: only the most relevant parts; [...] marks omitted parts):\n"
          : "Transcript:\n") + ctx.text
      );
    } else if (videoUri) {
      parts.push("NOTE: no text captions exist, so the public YouTube video URL is attached directly as media. Analyze both its audio and visual content carefully with accurate [mm:ss] timestamps. If media access fails, rely honestly on title, description, chapters and any attached frames.");
    } else {
      parts.push(PROMPTS[lang].noTranscript);
    }
    if (opts.comments) {
      parts.push("Top YouTube viewer comments (use when asked about audience reaction, corrections, or community opinions; distinguish viewer comments from video content):\n" + opts.comments);
    }
    const otherPins = pinnedVideos.filter((p) => p.vid && p.vid !== vid);
    if (otherPins.length) {
      parts.push(
        "PINNED VIDEOS FOR CROSS-VIDEO COMPARISON (reference when comparing, contrasting, or asked about previous videos):\n" +
          otherPins.map((p, idx) => `--- Pinned Video #${idx + 1}: "${p.title}" (${p.channel || "YouTube"}) ---\n${p.summary.slice(0, 6000)}`).join("\n\n")
      );
    }
    if (userStyle && userStyle.trim()) {
      parts.push("USER'S PERSONAL STYLE PREFERENCE (always honor unless conflicting with factual accuracy):\n" + userStyle.trim());
    }
    if (opts.tail) parts.push(opts.tail);
    const system = parts.join("\n\n");
    const o = { search, maxOut: opts.maxOut, eco: opts.eco, think: opts.think, fb: opts.fb, frames: opts.frames || null, videoUri, excludeModels: opts.excludeModels || null };
    if (!opts.onDelta) return callBg(system, messages, o);
    return runChat(system, messages, o, opts.onDelta, opts.onReset, opts.ctrl);
  }
  // Oqim uzilsa (fon jarayoni o'chgan bo'lishi mumkin): faqat qisqa vaqt ichida uzilsa 1 marta qayta ulanamiz
  async function runChat(system, messages, o, onDelta, onReset, ctrl) {
    const reset = onReset || (() => {});
    const t0 = Date.now();
    let r = await askStream(system, messages, o, onDelta, reset, ctrl);
    if (r.infra && !(ctrl && ctrl.aborted) && Date.now() - t0 < 35000) {
      statusNote = t("reconn");
      reset();
      r = await askStream(system, messages, o, onDelta, reset, ctrl);
      if (r.infra && !(ctrl && ctrl.aborted) && Date.now() - t0 < 60000) { reset(); r = await callBg(system, messages, o); }
    }
    return r;
  }
  // Javob tili tekshiruvi: kod, URL va texnik atamalarni chiqarib tashlab, faqat jiddiy til buzilishidagina qayta tarjima qiladi (kvotani tejaydi)
  const EN_STOP = new Set(["the", "and", "is", "are", "of", "to", "in", "that", "it", "for", "with", "this", "you", "was", "on", "as", "be", "have", "not", "but", "they", "we", "he", "she"]);
  function langMismatch(text) {
    const tx = String(text || "").replace(/```[\s\S]*?```/g, " ").replace(/`[^`]+`/g, " ").replace(/https?:\/\/\S+/g, " ");
    const letters = tx.replace(/[^\p{L}]/gu, "");
    if (letters.length < 110) return false;
    const cyr = (letters.match(/[\u0400-\u04FF]/g) || []).length / letters.length;
    if (lang === "ru") return (letters.match(/[A-Za-z]/g) || []).length / letters.length > 0.65;
    if (cyr > 0.28) return true;
    const words = tx.toLowerCase().match(/[a-z']+/g) || [];
    if (lang === "uz" && words.length > 50) return words.filter((w) => EN_STOP.has(w)).length / words.length > 0.36;
    return false;
  }
  const FIX_LANG = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" };
  function fixLanguage(text, maxOut, onDelta, onReset, ctrl) {
    const system =
      `You are a precise translator-editor. Rewrite the text below entirely in ${FIX_LANG[lang]}. ` +
      "Translate every quotation and every fragment in another language accurately: keep the meaning, tone, humor, structure, line breaks, list dashes, **bold**, code blocks (`code` / ```) and every [mm:ss] timestamp exactly; " +
      "transliterate names and places; translate recurring terms consistently; never add, drop or reinterpret information. Output only the rewritten text.";
    return runChat(system, [{ role: "user", content: text }], { search: false, maxOut: Math.max(maxOut || 1500, 1500), eco: false, think: "low", fb: 18000 }, onDelta, onReset, ctrl);
  }

  // ---------- Videoning to'liq "bilim xaritasi" (bir marta tuziladi va saqlanadi) ----------
  const transcriptChars = () => getBlocks().reduce((a, b) => a + b.text.length + 9, 0);
  const isPartial = () => transcriptChars() > FULL_CHARS;
  async function ensureAnalysis(vid) {
    if (analysisText) return { text: analysisText };
    const k = `an:${vid}`;
    const o = await chrome.storage.local.get(k);
    if (o[k]) { analysisText = o[k]; return { text: analysisText }; }
    const blocks = getBlocks();
    const chunks = [];
    let cur = [], size = 0;
    blocks.forEach((b, i) => {
      if (size + b.text.length > 35000 && cur.length) { chunks.push(cur); cur = []; size = 0; }
      cur.push(i);
      size += b.text.length + 9;
    });
    if (cur.length) chunks.push(cur);
    // Juda uzun videoda RPM/TPM limitini urmaslik uchun ko'pi bilan 4 ta tekis bo'lak olinadi va ketma-ket ishlanadi
    const pickedChunks = chunks.length > 4
      ? [0, Math.floor(chunks.length / 3), Math.floor((2 * chunks.length) / 3), chunks.length - 1].map((idx) => chunks[idx])
      : chunks;
    qaStage = "analysis";
    analysisProg = { i: 0, n: pickedChunks.length };
    render();
    const results = new Array(pickedChunks.length);
    let failure = null;
    for (let ci = 0; ci < pickedChunks.length; ci++) {
      const lines = pickedChunks[ci].map((i) => `[${fmt(blocks[i].t)}] ${blocks[i].text}`).join("\n");
      const sys = [
        ANALYSIS_PROMPT,
        metaText(),
        pickedChunks.length > 1 ? `This is part ${ci + 1} of ${pickedChunks.length} of the transcript.` : "",
        "Transcript:\n" + lines,
      ].filter(Boolean).join("\n\n");
      const r = await callBg(sys, [{ role: "user", content: "Build the knowledge map." }], { maxOut: 4096, eco: true, think: "low" });
      if (vid !== getVideoId()) { failure = { error: "nav" }; break; }
      if (r.error) { failure = r; break; }
      results[ci] = r.text;
      if (analysisProg) analysisProg.i++;
      render();
    }
    qaStage = "";
    analysisProg = null;
    if (failure) return failure;
    analysisText = results.map((x, i) => (pickedChunks.length > 1 ? `--- Part ${i + 1}/${pickedChunks.length} ---\n${x}` : x)).join("\n\n");
    saveCache(k, analysisText);
    return { text: analysisText };
  }
  function errText(r) {
    const n = Array.isArray(r.triedModels) ? r.triedModels.length : 0;
    const tried = n > 1 ? (lang === "ru" ? ` (проверено моделей: ${n})` : lang === "en" ? ` (${n} models tried)` : ` (${n} ta model sinaldi)`) : "";
    const altTip =
      lang === "ru"
        ? " Подключите бесплатный резервный провайдер (Groq/OpenRouter) в Настройках, чтобы не упираться в лимит."
        : lang === "en"
        ? " Add a free backup provider (Groq/OpenRouter) in Settings to avoid daily quota stops."
        : " Sozlamalarda bepul Groq/OpenRouter zaxira provayderini ulasangiz kunlik limitda to'xtab qolmaysiz.";
    if (r.quotaKind === "day") return t("errQuotaDay") + tried + altTip;
    if (r.quotaKind === "zero") return t("errQuotaZero") + tried + altTip;
    if (r.quotaKind === "tpm") {
      return lang === "ru"
        ? `Слишком большой контекст (минутный лимит токенов)${tried}. Повторите запрос или выберите экономный режим.`
        : lang === "en"
        ? `Context too large for per-minute token limit${tried}. Retry or switch to Economy mode.`
        : `Kontekst juda katta (daqiqalik token limiti)${tried}. Qayta urining yoki Tejamkor rejimni tanlang.`;
    }
    if (r.quotaKind === "minute") return t("errQuotaMin").replace("{n}", String(r.retryAfter || 45)) + tried;
    return r.error + tried;
  }

  // ---------- Ulanish (API kalit) yo'riqnomasi ----------
  const cleanKey = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "");
  const looksLikeKey = (v) => /^[A-Za-z0-9_\-.]{20,100}$/.test(cleanKey(v));
  const isKeyProblem = (r) => !!r && (r.error === "NO_KEY" || /api key not valid|API_KEY_INVALID|api key expired/i.test(String(r.error || "")));
  async function refreshKeyStatus() {
    try {
      const r = await chrome.runtime.sendMessage({ type: "key-status" });
      if (!r) return;
      const next = { ok: !!r.ok, mode: r.mode || "", had: !!r.ok || keyState.had };
      const changed = next.ok !== keyState.ok || next.mode !== keyState.mode;
      keyState = next;
      if (changed) { if (isOpen()) render(); settingsUI && settingsUI.sync(); }
    } catch (_) { /* fon jarayoni hali tayyor emas */ }
  }
  function needKey(kind, q) {
    queued = kind === "qa" || kind === "translate" ? { kind, q } : { kind };
    onb = { stage: "idle", err: "", detail: "" };
    keyState = { ...keyState, ok: false };
    render();
  }
  function runQueued() {
    const q = queued;
    queued = null;
    if (!q) return;
    if (q.kind === "translate") {
      tab = "text"; tabIdx = 3; trLang = q.q || "uz";
      render();
      runTranslate(trLang);
      return;
    }
    tab = q.kind === "qa" ? "qa" : q.kind === "analyze" ? "analyze" : "summary";
    tabIdx = ["summary", "analyze", "qa", "text"].indexOf(tab);
    render();
    if (q.kind === "qa") runQuestion(q.q);
    else if (q.kind === "analyze") runAnalyze();
    else runSummary();
  }
  async function submitKey(raw) {
    if (onb.stage === "checking") return;
    onb = { stage: "checking", err: "", detail: "" };
    paintOnb();
    let r;
    try { r = await chrome.runtime.sendMessage({ type: "validate-key", key: raw }); } catch (_) { r = { ok: false, kind: "network" }; }
    if (r && r.ok) {
      onb = { stage: "ok", err: "", detail: "" };
      keyState = { ok: true, mode: "key", had: true };
      paintOnb();
      setTimeout(() => { onb = { stage: "idle", err: "", detail: "" }; render(); settingsUI && settingsUI.sync(); runQueued(); }, 900);
    } else {
      onb = { stage: "error", err: (r && r.kind) || "other", detail: (r && r.error) || "" };
      paintOnb();
    }
  }
  function paintOnb() {
    const st = document.querySelector("#yta-panel .yta-onb-status");
    if (!st) return;
    st.dataset.s = onb.stage === "error" ? "error" : onb.stage;
    st.replaceChildren();
    if (onb.stage === "checking") { const sp = spinner(16); st.append(sp, el("span", null, t("obCheck"))); }
    else if (onb.stage === "ok") { const ic = icon("check", 18); ic.classList.add("yta-popin"); st.append(ic, el("span", null, t("obOk"))); }
    else if (onb.stage === "paste") st.append(el("span", null, t("obCtrlV")));
    else if (onb.stage === "error") {
      const msg = { invalid: t("obBad"), region: t("obRegion"), network: t("obNet") }[onb.err] || `${t("obOther")} ${onb.detail || ""}`.trim();
      st.append(el("span", null, msg));
    }
  }
  function buildOnboarding() {
    const w = el("div", "yta-onb");
    const hero = el("div", "yta-onb-hero");
    const ic = el("div", "yta-onb-ic");
    ic.append(icon("key", 24));
    const ht = el("div", "yta-onb-ht");
    ht.append(el("div", "yta-onb-title", t("obTitle")), el("div", "yta-onb-sub", t("obSub")));
    hero.append(ic, ht);
    const steps = el("ol", "yta-onb-steps");
    const step = (n, txt, ...extra) => {
      const li = el("li", "yta-onb-step");
      li.style.setProperty("--i", String(n));
      const b = el("span", "yta-onb-n", String(n));
      const body = el("div", "yta-onb-sb");
      body.append(el("div", "yta-onb-st", txt), ...extra);
      li.append(b, body);
      steps.append(li);
      return li;
    };
    const openBtn = el("button", "yta-primary yta-onb-open");
    openBtn.append(icon("ext", 16), el("span", null, t("obOpen")));
    openBtn.onclick = () => window.open("https://aistudio.google.com/apikey", "_blank", "noopener");
    step(1, t("obS1"), openBtn);
    step(2, t("obS2"));
    const row = el("div", "yta-onb-row");
    const inp = el("input", "yta-onb-in");
    inp.type = "text"; inp.placeholder = t("obPh"); inp.spellcheck = false; inp.autocomplete = "off";
    inp.addEventListener("paste", () => setTimeout(() => { if (looksLikeKey(inp.value)) submitKey(inp.value); else { onb = { stage: "error", err: "invalid", detail: "" }; paintOnb(); } }, 0));
    inp.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") { if (looksLikeKey(inp.value)) submitKey(inp.value); else { onb = { stage: "error", err: "invalid", detail: "" }; paintOnb(); } }
    });
    const pasteBtn = el("button", "yta-onb-paste");
    pasteBtn.append(icon("clip", 16), el("span", null, t("obPaste")));
    pasteBtn.onclick = async () => {
      try {
        const txt = await navigator.clipboard.readText();
        inp.value = cleanKey(txt);
        if (looksLikeKey(txt)) submitKey(txt); else { onb = { stage: "error", err: "invalid", detail: "" }; paintOnb(); }
      } catch (_) { inp.focus(); onb = { stage: "paste", err: "", detail: "" }; paintOnb(); }
    };
    row.append(inp, pasteBtn);
    step(3, t("obS3"), row);
    const status = el("div", "yta-onb-status");
    const why = el("details", "yta-onb-why");
    why.append(el("summary", null, t("obWhy")), el("p", null, t("obWhyText")));
    w.append(hero, steps, status, why);
    if (keyState.had) {
      const cancel = el("button", "yta-onb-cancel", t("obCancel"));
      cancel.onclick = () => { keyState = { ...keyState, ok: true }; queued = null; onb = { stage: "idle", err: "", detail: "" }; render(); };
      w.append(cancel);
    }
    setTimeout(() => { paintOnb(); if (onb.stage === "idle") inp.focus(); }, 30);
    return w;
  }

  // Oqimda `>>>FOLLOWUPS:` qatorini yashirish va yakunda ajratib olish
  const stripFollowups = (txt) => String(txt || "").replace(/\n?>>>FOLLOWUPS:[\s\S]*$/i, "").replace(/\n?>{1,3}F(?:O(?:L(?:L(?:O(?:W(?:U(?:P(?:S)?)?)?)?)?)?)?)?$/i, "").trimEnd();
  function parseFollowups(txt) {
    const s = String(txt || "");
    const m = s.match(/\n?>>>FOLLOWUPS:\s*(.+)$/im);
    if (!m) return { content: s.trim(), followups: [] };
    const content = s.slice(0, m.index).trim();
    const followups = m[1]
      .split("|")
      .map((q) => q.replace(/^[\d.)\-\s"'«»]+|["'«»\s]+$/g, "").trim())
      .filter((q) => q.length >= 6 && q.length <= 120)
      .slice(0, 3);
    return { content, followups };
  }

  // Markdown (.md) eksport: barcha [mm:ss] vaqt belgilarini bosiladigan YouTube havolalariga aylantiradi
  function linkifyTimestampsMd(text, vid) {
    const base = `https://www.youtube.com/watch?v=${vid}`;
    return String(text || "").replace(/\[?(\b\d{1,2}:\d{2}(?::\d{2})?\b)\]?/g, (_, ts) => `[${ts}](${base}&t=${parseTime(ts)}s)`);
  }
  function exportMarkdown(kind) {
    const vid = getVideoId();
    if (!vid) return;
    const pc = pageContext();
    const title = (videoMeta && videoMeta.title) || pc.title || vid;
    const ch = (videoMeta && videoMeta.author) || pc.channel || "";
    const url = `https://www.youtube.com/watch?v=${vid}`;
    const lines = [`# ${title}`, "", ch ? `**Channel:** ${ch}  ` : "", `**URL:** ${url}`, ""];
    if (kind === "qa") {
      lines.push("## Q&A", "");
      chat.filter((m) => !m.failed && (m.role === "user" || m.role === "assistant")).forEach((m) => {
        lines.push(m.role === "user" ? `### Savol\n${m.content}\n` : `### Javob${m.model ? ` (${m.model})` : ""}\n${linkifyTimestampsMd(m.content, vid)}\n`);
        if (m.sources && m.sources.length) {
          lines.push("**Manbalar:** " + m.sources.map((s) => `[${s.title || hostOf(s.uri)}](${s.uri})`).join(" · "), "");
        }
      });
    } else if (kind === "analyze") {
      const entry = anStore[anMode];
      if (!entry || !entry.text) return;
      const headLabel = { music: t("anMusic"), deep: t("anDeep"), score: t("anScore") }[anMode] || t("tabAnalyze");
      lines.push(`## ${t("tabAnalyze")} — ${headLabel}`, "");
      if (entry.metrics && entry.metrics.length) {
        lines.push(entry.metrics.map((m) => `- **${m.k}:** ${m.v}`).join("\n"), "");
      }
      lines.push(linkifyTimestampsMd(entry.text, vid), "");
      if (entry.sources && entry.sources.length) {
        lines.push("**Manbalar:** " + entry.sources.map((s) => `[${s.title || hostOf(s.uri)}](${s.uri})`).join(" · "), "");
      }
    } else {
      const entry = sumStore[sumMode];
      if (!entry || !entry.text) return;
      const headLabel = { summary: t("smSummary"), chapters: t("smChapters"), factcheck: t("smFact"), study: t("smStudy") }[sumMode] || t("smSummary");
      lines.push(`## ${headLabel}`, "", linkifyTimestampsMd(entry.text, vid), "");
      if (entry.sources && entry.sources.length) {
        lines.push("**Manbalar:** " + entry.sources.map((s) => `[${s.title || hostOf(s.uri)}](${s.uri})`).join(" · "), "");
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    const safe = title.replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 60) || vid;
    a.href = URL.createObjectURL(blob);
    a.download = `${safe} - ${kind === "qa" ? "QA" : kind === "analyze" ? anMode : sumMode}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ---------- v3.0: Token formati, tezkor model, kutubxona/belgilar, pin, qirqim, ovoz/TTS ----------
  const fmtTok = (n) => {
    const v = Number(n) || 0;
    return v >= 1000000 ? (v / 1000000).toFixed(1) + "M" : v >= 1000 ? (v / 1000).toFixed(1) + "k" : String(v);
  };
  async function refreshQuickModels() {
    try {
      const r = await chrome.runtime.sendMessage({ type: "model-quick-list" });
      if (r && Array.isArray(r.options)) {
        quickModelInfo = r;
        updateModelBarLive();
      }
    } catch (_) {}
  }
  function updateModelBarLive() {
    document.querySelectorAll("#yta-panel .yta-usagepill").forEach((elU) => {
      const st = quickModelInfo.usageStats || { reqs: 0, inTok: 0, outTok: 0 };
      const tot = (st.inTok || 0) + (st.outTok || 0);
      elU.textContent = `${t("usageDay")}: ${st.reqs || 0} ${t("reqShort")} · ${fmtTok(tot)} ${t("tokShort")}`;
    });
  }
  function buildModelUsageBar() {
    const row = el("div", "yta-mbar");
    const sel = el("select", "yta-msel");
    sel.title = t("quickModel");
    const opts = quickModelInfo.options && quickModelInfo.options.length
      ? quickModelInfo.options
      : [{ value: "", label: "Avto" }];
    opts.forEach((o) => {
      const op = document.createElement("option");
      op.value = o.value;
      op.textContent = o.label;
      if (o.value === (quickModelInfo.quickModel || "")) op.selected = true;
      sel.append(op);
    });
    sel.onchange = async () => {
      try {
        const r = await chrome.runtime.sendMessage({ type: "set-quick-model", value: sel.value });
        if (r && Array.isArray(r.options)) quickModelInfo = r;
        showToast(sel.options[sel.selectedIndex]?.textContent || sel.value || "Avto", "fwd");
      } catch (_) {}
    };
    const st = quickModelInfo.usageStats || { reqs: 0, inTok: 0, outTok: 0 };
    const pill = el("span", "yta-usagepill", `${t("usageDay")}: ${st.reqs || 0} ${t("reqShort")} · ${fmtTok((st.inTok || 0) + (st.outTok || 0))} ${t("tokShort")}`);
    row.append(sel, pill);
    return row;
  }

  function persistBookmarks() { chrome.storage.local.set({ bookmarks }).catch(() => {}); }
  function persistVideoIndex() { chrome.storage.local.set({ videoIndex }).catch(() => {}); }
  function persistPinned() { chrome.storage.local.set({ pinnedVideos }).catch(() => {}); }
  function touchVideoIndex(vid) {
    if (!vid) return;
    const pc = pageContext();
    const prev = videoIndex[vid] || {};
    const title = (videoMeta && videoMeta.title) || pc.title || prev.title || vid;
    const channel = (videoMeta && videoMeta.author) || pc.channel || prev.channel || "";
    const bmCount = (bookmarks[vid] || []).length;
    const chatCount = chat.filter((m) => m.role === "user" && !m.failed).length;
    const hasSum = !!(sumStore.summary && sumStore.summary.text);
    if (!hasSum && !chatCount && !bmCount) {
      if (videoIndex[vid]) { delete videoIndex[vid]; persistVideoIndex(); }
      return;
    }
    videoIndex[vid] = { vid, title, channel, updatedAt: Date.now(), hasSum, chatCount, bmCount };
    // Eng ko'pi 80 ta video indeksda saqlanadi
    const ks = Object.keys(videoIndex);
    if (ks.length > 80) {
      ks.sort((a, b) => (videoIndex[a].updatedAt || 0) - (videoIndex[b].updatedAt || 0)).slice(0, ks.length - 80).forEach((k) => delete videoIndex[k]);
    }
    persistVideoIndex();
  }
  function addBookmark(note = "", aiText = "") {
    const vid = getVideoId();
    if (!vid) return;
    const v = getVideoEl();
    const sec = v ? Math.floor(v.currentTime) : 0;
    const list = Array.isArray(bookmarks[vid]) ? bookmarks[vid] : [];
    const curLine = transcript && transcript.length
      ? (transcript.slice().reverse().find((x) => x.t <= sec + 0.5)?.text || "")
      : "";
    list.push({
      id: "bm_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      t: sec,
      note: String(note || "").trim(),
      text: String(aiText || curLine || "").slice(0, 600),
      createdAt: Date.now(),
    });
    list.sort((a, b) => a.t - b.t);
    bookmarks[vid] = list;
    persistBookmarks();
    touchVideoIndex(vid);
    showToast(`${t("bmSaved")} [${fmt(sec)}]`, "fwd");
    if (showLibrary) renderLibrary();
  }
  function deleteBookmark(vid, id) {
    if (!bookmarks[vid]) return;
    bookmarks[vid] = bookmarks[vid].filter((b) => b.id !== id);
    if (!bookmarks[vid].length) delete bookmarks[vid];
    persistBookmarks();
    if (vid === getVideoId()) touchVideoIndex(vid);
    else if (videoIndex[vid]) { videoIndex[vid].bmCount = (bookmarks[vid] || []).length; persistVideoIndex(); }
    if (showLibrary) renderLibrary();
  }
  async function exportVideoFullMd(vid) {
    const info = videoIndex[vid] || { vid, title: vid, channel: "" };
    const ks = [sumKey(vid, lang, "summary"), sumKey(vid, "uz", "summary"), sumKey(vid, "ru", "summary"), sumKey(vid, "en", "summary"), `chat:${vid}`];
    const data = await chrome.storage.local.get(ks);
    const sumRaw = ks.slice(0, 4).map((k) => data[k]).find(Boolean);
    const sumTxt = typeof sumRaw === "string" ? sumRaw : (sumRaw && sumRaw.text) || "";
    const chList = Array.isArray(data[`chat:${vid}`]) ? data[`chat:${vid}`] : [];
    const bmList = Array.isArray(bookmarks[vid]) ? bookmarks[vid] : [];
    const url = `https://www.youtube.com/watch?v=${vid}`;
    const lines = [
      "---",
      `title: "${String(info.title || vid).replace(/"/g, "'")}"`,
      `channel: "${String(info.channel || "").replace(/"/g, "'")}"`,
      `url: ${url}`,
      `exported: ${new Date().toISOString().slice(0, 10)}`,
      "---",
      "",
      `# ${info.title || vid}`,
      "",
    ];
    if (bmList.length) {
      lines.push(`## ${t("bmTitle")}`, "");
      bmList.forEach((b) => {
        lines.push(`- [${fmt(b.t)}](${url}&t=${b.t}s) ${b.note ? `**${b.note}** — ` : ""}${linkifyTimestampsMd(b.text || "", vid)}`);
      });
      lines.push("");
    }
    if (sumTxt) lines.push(`## ${t("smSummary")}`, "", linkifyTimestampsMd(sumTxt, vid), "");
    if (chList.length) {
      lines.push("## Q&A", "");
      chList.forEach((m) => {
        lines.push(m.role === "user" ? `### Savol\n${m.content}\n` : `### Javob\n${linkifyTimestampsMd(m.content, vid)}\n`);
      });
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    const safe = String(info.title || vid).replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 60) || vid;
    a.href = URL.createObjectURL(blob);
    a.download = `${safe} - Notes.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const isPinnedVid = (vid) => pinnedVideos.some((p) => p.vid === vid);
  async function togglePinVideo(vidOverride) {
    const vid = vidOverride || getVideoId();
    if (!vid) return;
    if (isPinnedVid(vid)) {
      pinnedVideos = pinnedVideos.filter((p) => p.vid !== vid);
      persistPinned();
      showToast(t("pinRemoved"), "back");
      render();
      if (showLibrary) renderLibrary();
      return;
    }
    if (pinnedVideos.length >= 3) { showToast(t("pinMaxVids"), "back"); return; }
    let summary = "";
    let title = vid, channel = "";
    if (vid === getVideoId()) {
      const pc = pageContext();
      title = (videoMeta && videoMeta.title) || pc.title || vid;
      channel = (videoMeta && videoMeta.author) || pc.channel || "";
      summary = (sumStore.summary && sumStore.summary.text) || (transcript && transcript.length ? transcript.slice(0, 80).map((x) => `[${fmt(x.t)}] ${x.text}`).join(" ") : "");
    } else {
      const info = videoIndex[vid] || {};
      title = info.title || vid; channel = info.channel || "";
      const ks = [sumKey(vid, lang, "summary"), sumKey(vid, "uz", "summary"), sumKey(vid, "ru", "summary"), sumKey(vid, "en", "summary")];
      const o = await chrome.storage.local.get(ks);
      const raw = ks.map((k) => o[k]).find(Boolean);
      summary = typeof raw === "string" ? raw : (raw && raw.text) || "";
    }
    if (!summary) { showToast(t("pinNeedSum"), "back"); return; }
    pinnedVideos.push({ vid, title, channel, summary: summary.slice(0, 6000), savedAt: Date.now() });
    persistPinned();
    showToast(t("pinAdded"), "fwd");
    render();
    if (showLibrary) renderLibrary();
  }

  // Video ustida aniq sohani qirqib olish (Region Crop)
  let activeCropCleanup = null;
  function startRegionCrop() {
    if (activeCropCleanup) { activeCropCleanup(false); activeCropCleanup = null; }
    if (attachedFrames.length >= 4) { showToast(t("pinMax"), "back"); return; }
    const v = getVideoEl();
    if (!v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) { showToast(t("pinFail"), "back"); return; }
    const rect = v.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) { showToast(t("pinFail"), "back"); return; }
    const wasPlaying = !v.paused;
    if (wasPlaying) v.pause();

    const old = document.getElementById("yta-crop-ov");
    if (old) old.remove();
    const ov = el("div");
    ov.id = "yta-crop-ov";
    ov.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;`;
    const hint = el("div", "yta-crophint", t("cropHint"));
    const box = el("div", "yta-cropbox");
    ov.append(hint, box);
    (document.fullscreenElement || document.documentElement).append(ov);

    let sx = 0, sy = 0, dragging = false;
    const cleanup = (resume) => {
      ov.remove();
      document.removeEventListener("keydown", onKey, true);
      if (activeCropCleanup === cleanup) activeCropCleanup = null;
      if (resume && wasPlaying && v.paused) v.play().catch(() => {});
    };
    activeCropCleanup = cleanup;
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cleanup(true); showToast(t("cropCancel"), "back"); }
    };
    document.addEventListener("keydown", onKey, true);

    ov.onmousedown = (e) => {
      e.preventDefault(); e.stopPropagation();
      dragging = true;
      sx = clamp(e.clientX - rect.left, 0, rect.width);
      sy = clamp(e.clientY - rect.top, 0, rect.height);
      box.style.display = "block";
      box.style.left = sx + "px"; box.style.top = sy + "px";
      box.style.width = "0px"; box.style.height = "0px";
    };
    ov.onmousemove = (e) => {
      if (!dragging) return;
      const cx = clamp(e.clientX - rect.left, 0, rect.width);
      const cy = clamp(e.clientY - rect.top, 0, rect.height);
      box.style.left = Math.min(sx, cx) + "px";
      box.style.top = Math.min(sy, cy) + "px";
      box.style.width = Math.abs(cx - sx) + "px";
      box.style.height = Math.abs(cy - sy) + "px";
    };
    ov.onmouseup = (e) => {
      if (!dragging) return;
      dragging = false;
      const cx = clamp(e.clientX - rect.left, 0, rect.width);
      const cy = clamp(e.clientY - rect.top, 0, rect.height);
      const rx = Math.min(sx, cx), ry = Math.min(sy, cy);
      const rw = Math.abs(cx - sx), rh = Math.abs(cy - sy);
      cleanup(false);
      if (rw < 16 || rh < 16) { if (wasPlaying) v.play().catch(() => {}); return; }
      try {
        // Video obyektining haqiqiy video kontent maydoni (object-fit: contain nisbatini hisobga olamiz)
        const vRatio = v.videoWidth / v.videoHeight;
        const rRatio = rect.width / rect.height;
        let renW = rect.width, renH = rect.height, offX = 0, offY = 0;
        if (rRatio > vRatio) { renW = rect.height * vRatio; offX = (rect.width - renW) / 2; }
        else { renH = rect.width / vRatio; offY = (rect.height - renH) / 2; }
        const sxV = clamp(((rx - offX) / renW) * v.videoWidth, 0, v.videoWidth - 1);
        const syV = clamp(((ry - offY) / renH) * v.videoHeight, 0, v.videoHeight - 1);
        const swV = clamp((rw / renW) * v.videoWidth, 8, v.videoWidth - sxV);
        const shV = clamp((rh / renH) * v.videoHeight, 8, v.videoHeight - syV);
        const scale = Math.min(1, 1280 / Math.max(swV, shV));
        const cw = Math.max(16, Math.round(swV * scale)), ch = Math.max(16, Math.round(shV * scale));
        const c = document.createElement("canvas");
        c.width = cw; c.height = ch;
        c.getContext("2d").drawImage(v, sxV, syV, swV, shV, 0, 0, cw, ch);
        let url = c.toDataURL("image/jpeg", 0.85);
        let data = url.split(",")[1];
        if (data && data.length > 480000) {
          url = c.toDataURL("image/jpeg", 0.62);
          data = url.split(",")[1];
        }
        // Build compact 120px thumbnail instead of storing multi-MB data URL in UI strip
        const tw = 120, th = Math.max(1, Math.round((ch / cw) * tw));
        const tc = document.createElement("canvas");
        tc.width = tw; tc.height = th;
        const tctx = tc.getContext("2d");
        let thumb = "";
        if (tctx) { tctx.drawImage(c, 0, 0, tw, th); thumb = tc.toDataURL("image/jpeg", 0.65); }
        tc.width = 0; tc.height = 0;
        c.width = 0; c.height = 0;
        if (!data || data.length > 600000) throw new Error("too_large");
        attachedFrames.push({ mimeType: "image/jpeg", data, at: `${fmt(v.currentTime)} ✂`, thumb });
        showToast(t("cropDone"), "fwd");
        render();
      } catch (_) {
        showToast(t("pinFail"), "back");
      }
    };
  }

  // Ovozda o'qib berish (TTS) — videoni avto pauza/davom ettirish bilan
  function stopTts(resume = true) {
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (_) {}
    const had = !!ttsActiveKey;
    ttsActiveKey = "";
    if (resume && had && ttsWasPlaying) {
      const v = getVideoEl();
      if (v && v.paused) v.play().catch(() => {});
    }
    ttsWasPlaying = false;
    document.querySelectorAll("#yta-panel .yta-tts.on").forEach((b) => b.classList.remove("on"));
  }
  function toggleTts(key, rawText) {
    if (!window.speechSynthesis) { showToast(t("voiceNoSup"), "back"); return; }
    if (ttsActiveKey === key) { stopTts(true); return; }
    stopTts(false);
    const clean = String(rawText || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/\[?\b\d{1,2}:\d{2}(?::\d{2})?\b\]?/g, " ")
      .replace(/[*_`#>|]+/g, " ")
      .replace(/\s+/g, " ").trim();
    if (!clean) return;
    const v = getVideoEl();
    if (v && !v.paused) { ttsWasPlaying = true; v.pause(); }
    ttsActiveKey = key;
    const u = new SpeechSynthesisUtterance(clean.slice(0, 4500));
    const bcp = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" }[lang] || "en-US";
    u.lang = bcp;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const match = voices.find((vo) => vo.lang && vo.lang.toLowerCase().startsWith(bcp.slice(0, 2)));
    if (match) u.voice = match;
    u.onend = () => stopTts(true);
    u.onerror = () => stopTts(true);
    window.speechSynthesis.speak(u);
    document.querySelectorAll(`#yta-panel .yta-tts[data-k="${CSS.escape(key)}"]`).forEach((b) => b.classList.add("on"));
  }

  // Ovozli kiritish (Mikrofon — Web Speech API)
  function stopVoiceInput() {
    voiceListening = false;
    if (speechRec) { try { speechRec.stop(); } catch (_) {} speechRec = null; }
    document.querySelectorAll("#yta-panel .yta-mic.on").forEach((b) => b.classList.remove("on"));
  }
  function toggleVoiceInput(taEl, fitFn, sendBtn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast(t("voiceNoSup"), "back"); return; }
    if (voiceListening) { stopVoiceInput(); return; }
    const baseText = taEl.value ? taEl.value.trimEnd() + " " : "";
    try {
      const rec = new SR();
      rec.lang = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" }[lang] || "en-US";
      rec.interimResults = true;
      rec.continuous = false;
      speechRec = rec;
      voiceListening = true;
      document.querySelectorAll("#yta-panel .yta-mic").forEach((b) => b.classList.add("on"));
      rec.onresult = (ev) => {
        let str = "";
        for (let i = 0; i < ev.results.length; i++) str += ev.results[i][0].transcript;
        taEl.value = baseText + str;
        draft = taEl.value;
        fitFn();
        sendBtn.classList.toggle("ready", !!draft.trim() && !pending.qa);
      };
      rec.onerror = (ev) => {
        stopVoiceInput();
        if (ev.error !== "aborted" && ev.error !== "no-speech") showToast(t("voiceErr") + ": " + ev.error, "back");
      };
      rec.onend = () => stopVoiceInput();
      rec.start();
    } catch (_) {
      stopVoiceInput();
      showToast(t("voiceErr"), "back");
    }
  }

  function sumKey(id, l, m) { return m === "summary" ? `sum:${id}:${l}` : `sum:${id}:${l}:${m}`; }
  function anKey(id, l, m) { return `an2:${id}:${l}:${m}`; }
  function stripMetrics(txt) {
    return String(txt || "").replace(/^\s*>>>METRICS:[^\n]*\n*/i, "").replace(/^\s*>{1,3}M(?:E(?:T(?:R(?:I(?:C(?:S)?)?)?)?)?)?:?[^\n]*$/i, "").trimStart();
  }
  function parseMetrics(txt) {
    const s = String(txt || "");
    const m = s.match(/^\s*>>>METRICS:\s*(.+)$/im);
    if (!m) return { metrics: [], content: s.trim() };
    const metrics = m[1].split("|").map((part) => {
      const i = part.indexOf("=");
      if (i < 1) return null;
      return { k: part.slice(0, i).trim(), v: part.slice(i + 1).trim() };
    }).filter((x) => x && x.k && x.v).slice(0, 4);
    const content = (s.slice(0, m.index) + s.slice(m.index + m[0].length)).trim();
    return { metrics, content };
  }
  function saveChat(vid) {
    if (!vid) return;
    const clean = chat
      .filter((m) => !m.failed && (m.role === "user" || m.role === "assistant"))
      .slice(-30)
      .map(({ role, content, sources, model, vision, visionCount, nativeVideo, followups, tok }) => ({ role, content, sources, model, vision, visionCount, nativeVideo, followups, tok }));
    if (clean.length) saveCache(`chat:${vid}`, clean);
    else chrome.storage.local.remove(`chat:${vid}`).catch(() => {});
    touchVideoIndex(vid);
  }
  async function loadCached() {
    const id = getVideoId();
    if (!id) return;
    const modes = ["summary", "chapters", "factcheck", "study"];
    const anModes = ["music", "deep", "score"];
    const ks = [...modes.map((m) => sumKey(id, lang, m)), ...anModes.map((m) => anKey(id, lang, m)), `chat:${id}`];
    const o = await chrome.storage.local.get(ks);
    // Abort stale cache load if user navigated to another video while storage read was in flight
    if (id !== getVideoId()) return;
    modes.forEach((m) => {
      const v = o[sumKey(id, lang, m)];
      if (v) sumStore[m] = typeof v === "string" ? { text: v, sources: [] } : v;
      else delete sumStore[m];
    });
    anModes.forEach((m) => {
      const v = o[anKey(id, lang, m)];
      if (v && typeof v === "object" && v.text) anStore[m] = v;
      else delete anStore[m];
    });
    summaryText = sumStore.summary ? sumStore.summary.text : null;
    if (!chat.length && Array.isArray(o[`chat:${id}`]) && o[`chat:${id}`].length) {
      chat = o[`chat:${id}`].map((m) => ({ ...m, noEnter: true }));
      renderedLen = chat.length;
    }
  }

  let anRaf = 0;
  function paintAnalyze() {
    if (anRaf) return;
    anRaf = requestAnimationFrame(() => {
      anRaf = 0;
      const d = document.querySelector("#yta-panel .yta-doc.live-an");
      if (!d) return;
      const vis = stripMetrics(anLive);
      if (vis) {
        paintLive(d, vis);
        if (!userScrolledUp) body.scrollTop = body.scrollHeight;
      } else d.replaceChildren(waitEl("waitSummary", pending.analyze));
    });
  }
  function cancelAnalyze() {
    if (!pending.analyze) return;
    anToken++;
    if (anCancel) { anCancel.aborted = true; anCancel.cancel && anCancel.cancel(); anCancel = null; }
    const p = parseMetrics(anLive);
    if (p.content) anStore[anMode] = { text: p.content, metrics: p.metrics, sources: [] };
    anLive = ""; pending.analyze = 0; statusNote = "";
    maybeStopTick();
    render();
  }
  async function runAnalyze() {
    if (pending.analyze || !getVideoId()) return;
    const tok = ++anToken;
    const vid = getVideoId();
    const am = anMode;
    const ctrl = { aborted: false, cancel: null };
    anCancel = ctrl;
    anError = null;
    anLive = "";
    userScrolledUp = false;
    pending.analyze = Date.now();
    ensureTick();
    render();
    const cfg = {
      music: { prompt: PROMPTS[lang].anMusic, ask: t("genAnMusic"), search: useSearch, maxOut: 4096, think: "low" },
      deep: { prompt: PROMPTS[lang].anDeep, ask: t("genAnDeep"), search: useSearch, maxOut: 4600, think: "low" },
      score: { prompt: PROMPTS[lang].anScore, ask: t("genAnScore"), search: false, maxOut: 3200, think: "low" },
    }[am] || { prompt: PROMPTS[lang].anDeep, ask: t("genAnDeep"), search: false, maxOut: 4600, think: "low" };
    const r = await ask(cfg.prompt, [{ role: "user", content: cfg.ask }], cfg.search, {
      question: "", budget: PERF[perf].maxChars, maxOut: cfg.maxOut, eco: PERF[perf].eco, think: cfg.think, fb: 26000, ctrl,
      intent: { overview: true, analytical: am !== "score" },
      onDelta: (d) => { if (vid === getVideoId() && tok === anToken) { anLive += d; paintAnalyze(); } },
      onReset: () => { if (tok === anToken) { anLive = ""; paintAnalyze(); } },
    });
    if (tok !== anToken) return;
    if (isKeyProblem(r)) {
      anCancel = null; anLive = ""; pending.analyze = 0; statusNote = "";
      maybeStopTick();
      needKey("analyze");
      return;
    }
    anCancel = null; statusNote = "";
    if (vid !== getVideoId() || tok !== anToken) return;
    anLive = "";
    pending.analyze = 0;
    if (r.error) anError = errText(r);
    else {
      const parsed = parseMetrics(r.text);
      const tokCount = r.usage ? (r.usage.totalTok || ((r.usage.inTok || 0) + (r.usage.outTok || 0))) : 0;
      const entry = { text: parsed.content, metrics: parsed.metrics, sources: r.sources || [], model: r.model || "", nativeVideo: !!r.nativeVideo, tok: tokCount };
      anStore[am] = entry;
      if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
      saveCache(anKey(vid, lang, am), entry);
      touchVideoIndex(vid);
    }
    maybeStopTick();
    render();
  }

  function cancelSummary() {
    if (!pending.summary) return;
    sumToken++;
    if (summaryCancel) { summaryCancel.aborted = true; summaryCancel.cancel && summaryCancel.cancel(); summaryCancel = null; }
    if (summaryLive.trim()) {
      sumStore[sumMode] = { text: summaryLive.trim(), sources: [] };
      if (sumMode === "summary") summaryText = summaryLive.trim();
    }
    summaryLive = ""; pending.summary = 0; statusNote = "";
    maybeStopTick();
    render();
  }
  async function runSummary() {
    if (pending.summary || !getVideoId()) return;
    const tok = ++sumToken;
    const vid = getVideoId();
    const sm = sumMode;
    const ctrl = { aborted: false, cancel: null };
    summaryCancel = ctrl;
    summaryError = null;
    summaryLive = "";
    userScrolledUp = false;
    pending.summary = Date.now();
    ensureTick();
    render();
    const cfg = {
      summary: { prompt: PROMPTS[lang].summary, ask: PROMPTS[lang].summaryAsk, search: false, maxOut: PERF[perf].maxOut, think: "low", eco: PERF[perf].eco },
      chapters: { prompt: PROMPTS[lang].chapters, ask: PROMPTS[lang].chaptersAsk, search: false, maxOut: 2200, think: "low", eco: false },
      factcheck: { prompt: PROMPTS[lang].factcheck, ask: PROMPTS[lang].factcheckAsk, search: true, maxOut: 3200, think: "low", eco: false },
      study: { prompt: PROMPTS[lang].study, ask: PROMPTS[lang].studyAsk, search: false, maxOut: 4096, think: "low", eco: false },
    }[sm] || { prompt: PROMPTS[lang].summary, ask: PROMPTS[lang].summaryAsk, search: false, maxOut: PERF[perf].maxOut, think: "low", eco: PERF[perf].eco };
    const r = await ask(cfg.prompt, [{ role: "user", content: cfg.ask }], cfg.search, {
      question: "", budget: PERF[perf].maxChars, maxOut: cfg.maxOut, eco: cfg.eco, think: cfg.think, fb: 26000, ctrl,
      onDelta: (d) => { if (vid === getVideoId() && tok === sumToken) { summaryLive += d; paintSummary(); } },
      onReset: () => { if (tok === sumToken) { summaryLive = ""; paintSummary(); } },
    });
    if (tok !== sumToken) return;
    if (isKeyProblem(r)) {
      summaryCancel = null; summaryLive = ""; pending.summary = 0; statusNote = "";
      maybeStopTick();
      needKey("summary");
      return;
    }
    if (!r.error && langMismatch(r.text)) {
      let first = true;
      const fx = await fixLanguage(r.text, cfg.maxOut, (d) => {
        if (vid !== getVideoId() || tok !== sumToken) return;
        if (first) { summaryLive = ""; first = false; }
        summaryLive += d;
        paintSummary();
      }, () => { if (tok === sumToken) { summaryLive = ""; first = false; paintSummary(); } }, ctrl);
      if (vid !== getVideoId() || tok !== sumToken) return;
      if (!fx.error && fx.text) r.text = fx.text;
    }
    summaryCancel = null;
    statusNote = "";
    if (vid !== getVideoId() || tok !== sumToken) return;
    summaryLive = "";
    pending.summary = 0;
    if (r.error) summaryError = errText(r);
    else {
      const tok = r.usage ? (r.usage.totalTok || ((r.usage.inTok || 0) + (r.usage.outTok || 0))) : 0;
      const entry = { text: r.text, sources: r.sources || [], model: r.model || "", nativeVideo: !!r.nativeVideo, tok };
      sumStore[sm] = entry;
      if (sm === "summary") summaryText = r.text;
      if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
      saveCache(sumKey(vid, lang, sm), sm === "summary" && !entry.sources.length && !entry.nativeVideo && !tok ? r.text : entry);
      touchVideoIndex(vid);
    }
    maybeStopTick();
    render();
  }

  // Oqim matnini DOM'da inkremental yangilash: o'zgarmagan bloklarga tegmaydi (miltillash yo'q), yangi blok silliq chiqadi
  function paintLive(container, text) {
    container.querySelectorAll(".yta-wait").forEach((w) => w.remove());
    const base = (x) => x.className.replace(/\byta-blk\b/g, "").trim();
    const old = [...container.children].filter((c) => !c.classList.contains("yta-caret"));
    const tmp = el("div");
    renderRich(tmp, text);
    const nu = [...tmp.children];
    nu.forEach((n, i) => {
      const o = old[i];
      if (!o) { if (anim) n.classList.add("yta-blk"); container.append(n); }
      else if (o.innerHTML !== n.innerHTML) {
        if (o.tagName === n.tagName && base(o) === base(n)) o.replaceChildren(...n.childNodes);
        else o.replaceWith(n);
      }
    });
    for (let i = nu.length; i < old.length; i++) old[i].remove();
    let caret = container.querySelector(".yta-caret");
    if (!caret) caret = el("span", "yta-caret");
    container.append(caret);
  }
  let summaryLive = "";
  let sumRaf = 0;
  function paintSummary() {
    if (sumRaf) return;
    sumRaf = requestAnimationFrame(() => {
      sumRaf = 0;
      const d = document.querySelector("#yta-panel .yta-doc.live");
      if (!d) return;
      if (summaryLive) {
        paintLive(d, summaryLive);
        if (!userScrolledUp) body.scrollTop = body.scrollHeight;
      } else d.replaceChildren(waitEl("waitSummary", pending.summary));
    });
  }
  let fixing = false;
  let streamRaf = 0;
  function paintStream() {
    if (streamRaf) return;
    streamRaf = requestAnimationFrame(() => {
      streamRaf = 0;
      const b = document.querySelector("#yta-panel .yta-bubble.stream");
      if (!b) return;
      if (fixing) b.dataset.fix = t("waitFix"); else delete b.dataset.fix;
      const visible = stripFollowups(streamText);
      if (visible) {
        paintLive(b, visible);
        if (!userScrolledUp) body.scrollTop = body.scrollHeight;
      } else b.replaceChildren(waitEl("waitAnswer", pending.qa));
    });
  }
  let qaToken = 0;
  // Foydalanuvchi savolni to'xtatadi: qisman javob (bo'lsa) saqlanadi
  function cancelQuestion() {
    if (!pending.qa) return;
    qaToken++;
    if (qaCancel) { qaCancel.aborted = true; qaCancel.cancel && qaCancel.cancel(); qaCancel = null; }
    const clean = stripFollowups(streamText).trim();
    if (clean) { chat.push({ role: "assistant", content: clean, sources: [], noEnter: true }); saveChat(getVideoId()); }
    streamText = ""; pending.qa = 0; qaStage = ""; analysisProg = null; statusNote = ""; waitShown = false; fixing = false;
    maybeStopTick();
    render();
  }
  const asksAboutComments = (q) => /(izoh|komment|коммент|comment|odamlar nima|люди пиш|people say)/i.test(String(q || ""));
  async function runQuestion(q, qOpts = {}) {
    if (pending.qa || !getVideoId()) return;
    const tok = ++qaToken;
    const vid = getVideoId();
    const ctrl = { aborted: false, cancel: null };
    qaCancel = ctrl;
    // Biriktirilgan kadrlar bo'lsa shularni yuboramiz; aks holda faqat vizual/joriy-lahza savolida yoki subtitrsiz videoda avto-kadr olamiz (token va TPM'ni tejaydi!)
    const intent = classifyIntent(q);
    const pinned = attachedFrames.length ? attachedFrames.map(({ mimeType, data, at }) => ({ mimeType, data, at })) : [];
    attachedFrames = [];
    const wantAutoFrame = !pinned.length && useVision && (intent.visual || intent.moment || !transcript || !transcript.length);
    const autoFrame = wantAutoFrame ? captureFrame(false) : null;
    const frames = pinned.length ? pinned : autoFrame ? [autoFrame] : [];
    const userMsg = { role: "user", content: q };
    chat.push(userMsg);
    draft = "";
    streamText = "";
    userScrolledUp = false;
    pending.qa = Date.now();
    sendFlash = true;
    ensureTick();
    render();
    let history = compactChatHistory(
      chat
        .filter((m) => !m.failed && (m.role === "user" || m.role === "assistant"))
        .map(({ role, content }) => ({ role, content }))
        .slice(-Math.max(PERF[perf].hist, 8))
    );
    while (history.length && history[0].role !== "user") history.shift();
    const last = history[history.length - 1];
    last.content = last.content + "\n\n" + PROMPTS[lang].suffix;
    const mode = MODES[answerMode] || MODES.broad;
    // Izohlar tahlili yoqiq bo'lsa yoki savolda izohlar so'ralsa, top izohlarni yuklaymiz
    let commentsTxt = "";
    if (useComments || asksAboutComments(q)) {
      statusNote = t("waitComments");
      tick();
      const clist = await loadComments(35);
      if (vid !== getVideoId() || tok !== qaToken) return;
      commentsTxt = formatComments(clist);
      if (!commentsTxt) showToast(t("commentsNone"), "back");
      statusNote = "";
    }
    // Xarita faqat transkript to'liq sig'masa (juda uzun video) va Batafsil rejimda tuziladi.
    if (transcript && mode.map && !analysisText && isPartial()) {
      const ar = await ensureAnalysis(vid);
      if (vid !== getVideoId() || tok !== qaToken) return;
      statusNote = "";
      if (ar.error) { qaStage = ""; analysisProg = null; }
    }
    qaStage = "";
    const prevUsers = chat.filter((m) => m.role === "user" && m !== userMsg).slice(-2).map((m) => m.content).join(" ");
    const qtext = q + (q.split(/\s+/).length < 6 && prevUsers ? " " + prevUsers : "");
    const pc = pageContext();
    const moment = momentExcerpt(pc.sec);
    const frameNote =
      frames.length > 1
        ? PROMPTS[lang].multiFrame.replace("{n}", String(frames.length)).replace("{ts}", frames.map((f, i) => `#${i + 1} [${f.at}]`).join(", "))
        : frames.length === 1
        ? PROMPTS[lang].hasFrame.replace("{t}", frames[0].at)
        : PROMPTS[lang].noFrame;
    const tail = [
      PROMPTS[lang].modes[answerMode],
      intentGuidance(intent),
      useSearch ? "" : PROMPTS[lang].noSearch,
      frameNote,
      pc.now ? `Current player time: ${pc.now}` : "",
      moment ? `Exact transcript around current player time (${pc.now}):\n${moment}` : "",
      answerMode !== "fast" ? PROMPTS[lang].followupHint : "",
    ].filter(Boolean).join("\n");
    const qaThink = intent.analytical && mode.think === "low" ? "medium" : mode.think;
    const qaBudget = Math.min(mode.full ? FULL_CHARS : mode.budget, PERF[perf].maxChars);
    const r = await ask(PROMPTS[lang].qa, history, useSearch, {
      question: qtext,
      budget: qaBudget,
      intent,
      analysis: analysisText || null,
      comments: commentsTxt,
      maxOut: mode.maxOut,
      think: qaThink,
      fb: mode.fb,
      frames: frames.length ? frames : null,
      excludeModels: qOpts.excludeModels || null,
      ctrl,
      eco: answerMode === "fast" || PERF[perf].eco,
      tail,
      onDelta: (d) => { if (vid === getVideoId() && tok === qaToken) { streamText += d; paintStream(); } },
      onReset: () => { if (tok === qaToken) { streamText = ""; paintStream(); } },
    });
    if (tok !== qaToken) return; // foydalanuvchi to'xtatgan
    if (isKeyProblem(r)) {
      qaCancel = null;
      chat = chat.filter((x) => x !== userMsg);
      streamText = ""; pending.qa = 0; qaStage = ""; statusNote = ""; waitShown = false; fixing = false;
      maybeStopTick();
      needKey("qa", q);
      return;
    }
    let parsed = r.error ? { content: "", followups: [] } : parseFollowups(r.text);
    if (!r.error && langMismatch(parsed.content)) {
      fixing = true;
      let first = true;
      paintStream();
      const fx = await fixLanguage(parsed.content, mode.maxOut, (d) => {
        if (vid !== getVideoId() || tok !== qaToken) return;
        if (first) { streamText = ""; first = false; }
        streamText += d;
        paintStream();
      }, () => { if (tok === qaToken) { streamText = ""; first = false; paintStream(); } }, ctrl);
      fixing = false;
      if (tok !== qaToken) return;
      if (!fx.error && fx.text) parsed.content = stripFollowups(fx.text);
      else streamText = parsed.content;
    }
    qaCancel = null;
    statusNote = "";
    if (vid !== getVideoId()) return;
    const streamed = !!streamText;
    streamText = "";
    pending.qa = 0;
    waitShown = false;
    if (r.error) {
      userMsg.failed = true;
      chat.push({ role: "error", content: errText(r), retry: q, retryOf: userMsg, isQuota: !!(r.quota || r.tpm || r.quotaKind) });
    } else {
      const tokCount = r.usage ? (r.usage.totalTok || ((r.usage.inTok || 0) + (r.usage.outTok || 0))) : 0;
      if (r.usageStats) { quickModelInfo.usageStats = r.usageStats; updateModelBarLive(); }
      chat.push({
        role: "assistant",
        content: parsed.content,
        sources: r.sources || [],
        model: r.model || "",
        tok: tokCount,
        vision: frames.length > 0,
        visionCount: frames.length,
        nativeVideo: !!r.nativeVideo,
        followups: parsed.followups,
        noEnter: streamed,
      });
      saveChat(vid);
    }
    maybeStopTick();
    render();
  }

  // ---------- Transkript tarjimasi ----------
  async function loadTrCache(l) {
    const id = getVideoId();
    if (!id) return;
    const k = `tr:${id}:${l}`;
    const o = await chrome.storage.local.get(k);
    if (o[k]) trStore[l] = { lines: o[k], done: true };
  }
  function trChunks(blocks) {
    const chunks = [];
    let cur = [], size = 0;
    blocks.forEach((b, i) => {
      if (size + b.text.length > 5500 && cur.length) { chunks.push(cur); cur = []; size = 0; }
      cur.push(i);
      size += b.text.length + 8;
    });
    if (cur.length) chunks.push(cur);
    return chunks;
  }
  function cancelTranslate() {
    if (!trPending) return;
    trToken++;
    trPending = null; statusNote = "";
    maybeStopTick();
    render();
  }
  async function runTranslate(l) {
    if (!transcript) return;
    if (trPending) { trToken++; trPending = null; }
    const tok = ++trToken;
    const vid = getVideoId();
    const blocks = getBlocks();
    const st = trStore[l] || (trStore[l] = { lines: [], done: false });
    const chunks = trChunks(blocks);
    trPending = l;
    trStart = Date.now();
    ensureTick();
    trError = null;
    trProg = { i: 0, n: chunks.length };
    render();
    for (let ci = 0; ci < chunks.length; ci++) {
      if (tok !== trToken) return;
      if (chunks[ci].every((i) => st.lines[i])) { trProg.i = ci + 1; continue; }
      const input = chunks[ci].map((i) => `${i + 1}|${blocks[i].text}`).join("\n");
      const r = await callBg(trPrompt(TR_NAMES[l]), [{ role: "user", content: input }], { maxOut: 6000, eco: true });
      if (vid !== getVideoId() || tok !== trToken) return;
      if (isKeyProblem(r)) {
        statusNote = ""; trPending = null; maybeStopTick();
        needKey("translate", l);
        return;
      }
      if (r.error) { trError = errText(r); break; }
      r.text.split("\n").forEach((line) => {
        const m = line.match(/^\s*(\d+)\s*[|:]\s*(.*)$/);
        if (!m) return;
        const i = Number(m[1]) - 1;
        if (blocks[i] && m[2]) st.lines[i] = m[2].trim();
      });
      trProg.i = ci + 1;
      if (capMode !== "off") { updateCapOverlay(); syncCapBar(); }
      if (trLang === l) render();
    }
    if (tok !== trToken) return;
    statusNote = "";
    trPending = null;
    maybeStopTick();
    if (!trError && blocks.every((_, i) => st.lines[i])) {
      st.done = true;
      saveCache(`tr:${vid}:${l}`, st.lines);
    }
    if (capMode !== "off") { updateCapOverlay(); syncCapBar(); }
    render();
  }

  // ---------- Kutish hisoblagichi ----------
  function tick() {
    document.querySelectorAll("#yta-panel .yta-wait").forEach((n) => {
      const sec = Math.floor((Date.now() - Number(n.dataset.start)) / 1000);
      const w = n.querySelector(".yta-wt");
      if (w && n.dataset.label) w.textContent = `${n.dataset.label} ${sec} ${t("sec")}` + (statusNote ? " · " + statusNote : "");
    });
    applyGlow();
  }
  const isBusy = () => !!(pending.summary || pending.analyze || pending.qa || trPending || aiSubBusy);
  const ensureTick = () => { if (!tickId) tickId = setInterval(tick, 1000); applyGlow(); };
  const maybeStopTick = () => {
    if (!isBusy() && tickId) { clearInterval(tickId); tickId = null; }
    applyGlow();
  };
  // iOS uslubidagi aylanuvchi yuklanish belgisi
  function spinner(size = 16) {
    const sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "0 0 24 24");
    sv.setAttribute("width", size);
    sv.setAttribute("height", size);
    sv.setAttribute("class", "yta-spin");
    for (let i = 0; i < 12; i++) {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", "12"); l.setAttribute("y1", "2.5"); l.setAttribute("x2", "12"); l.setAttribute("y2", "7");
      l.setAttribute("transform", `rotate(${i * 30} 12 12)`);
      l.style.animationDelay = `${(i - 12) / 12}s`;
      sv.append(l);
    }
    return sv;
  }
  function waitEl(key, start, extra) {
    const label = t(key) + (extra || "");
    const w = el("div", "yta-wait");
    const dots = el("span", "yta-dots");
    dots.append(el("i"), el("i"), el("i"));
    w.append(dots, el("span", "yta-wt", `${label} 0 ${t("sec")}`));
    w.dataset.label = label;
    w.dataset.start = String(start);
    return w;
  }

  // ---------- Interfeys: asosiy elementlar ----------
  const btn = el("button");
  btn.id = "yta-btn";
  btn.append(logo(26, 18));

  const panel = el("div");
  panel.id = "yta-panel";

  const head = el("div", "yta-head");
  const title = el("div", "yta-title");
  const verEl = el("button", "yta-ver", "v" + VERSION);
  verEl.type = "button";
  verEl.title = t("sUpdate");
  verEl.onclick = () => {
    settingsOpen = "upd";
    setDrawer(true);
    if (settingsUI && settingsUI.openGroup) settingsUI.openGroup("upd", true);
  };
  title.append(logo(22, 16), el("span", null, "YT Assistant"), verEl);
  const headAct = el("div", "yta-hact");
  const styleHeadBtn = el("button", "yta-ib");
  styleHeadBtn.append(icon("palette", 16));
  styleHeadBtn.onclick = () => setStudio(!studioOpen);
  const cmdHeadBtn = el("button", "yta-ib");
  cmdHeadBtn.append(icon("search", 16));
  cmdHeadBtn.onclick = () => setCmdPalette(!cmdOpen);
  const bmHeadBtn = el("button", "yta-ib");
  bmHeadBtn.append(icon("bookmark", 17));
  bmHeadBtn.onclick = () => addBookmark();
  const loopHeadBtn = el("button", "yta-ib");
  loopHeadBtn.append(icon("repeat", 16));
  loopHeadBtn.onclick = () => setLoopPop(!loopPopOpen);
  const libHeadBtn = el("button", "yta-ib");
  libHeadBtn.append(icon("book", 17));
  libHeadBtn.onclick = () => setLibrary(!showLibrary);
  const fitHeadBtn = el("button", "yta-ib yta-fitbtn");
  fitHeadBtn.append(icon("fit", 15));
  fitHeadBtn.onclick = () => resetPanelAutoFit(false);
  const xBtn = el("button", "yta-ib yta-x");
  xBtn.append(icon("x", 20));
  headAct.append(styleHeadBtn, cmdHeadBtn, loopHeadBtn, bmHeadBtn, libHeadBtn, fitHeadBtn, xBtn);
  head.append(title, headAct);

  // Uslubga xos arxitekturaviy xrom tasmasi (HUD cockpit / Industrial dual-LED / CAD path / Grafana sparkline / Blueprint title block)
  const chromeBar = el("div", "yta-chromebar");
  const cbLeft = el("div", "yta-cbleft");
  const cbDot = el("i", "yta-cbdot");
  const cbDot2 = el("i", "yta-cbdot2");
  const cbTxt = el("span", null, "SYS // READY");
  cbLeft.append(cbDot, cbDot2, cbTxt);
  const cbSpark = document.createElementNS(NS, "svg");
  cbSpark.setAttribute("viewBox", "0 0 42 12");
  cbSpark.setAttribute("class", "yta-cbspark");
  const cbPoly = document.createElementNS(NS, "polyline");
  cbPoly.setAttribute("points", "1,10 8,6 15,8 22,3 29,6 35,2 41,4");
  cbPoly.setAttribute("fill", "none");
  cbPoly.setAttribute("stroke", "currentColor");
  cbPoly.setAttribute("stroke-width", "1.5");
  cbPoly.setAttribute("stroke-linecap", "round");
  cbSpark.append(cbPoly);
  const cbMid = el("span", "yta-cbmid", "REV " + VERSION.split(".").slice(0, 2).join("."));
  const cbRight = el("span", "yta-cbright", "v" + VERSION);
  chromeBar.append(cbLeft, cbSpark, cbMid, cbRight);
  function updateChromeBar() {
    const st = effectiveStyleId();
    const mName = (quickModelInfo.quickModel || quickModelInfo.mainModel || "gemini").replace(/^gemini-/, "g");
    const tabLbl = tab.toUpperCase();
    const mediaTag = isMusicVid ? "AUDIO/SONG" : "VIDEO";
    const revShort = VERSION.split(".").slice(0, 2).join(".");
    if (st === "futuristic-hud") { cbTxt.textContent = `SYS.05 // ACTIVE · ${mediaTag}`; cbMid.textContent = tabLbl; cbRight.textContent = `${mName}`; }
    else if (st === "industrial") { cbTxt.textContent = `RUN · UNIT YT-06 // ${mediaTag}`; cbMid.textContent = "CH-01"; cbRight.textContent = `v${VERSION}`; }
    else if (st === "cad-engineering") { cbTxt.textContent = `CAD // X:0.00 Y:0.00 · ${tabLbl}`; cbMid.textContent = "SCALE 1:1"; cbRight.textContent = `NODE: ${getVideoId() || "---"}`; }
    else if (st === "scientific-telemetry") { cbTxt.textContent = `LIVE · ${mediaTag} · ${tabLbl}`; cbMid.textContent = mName; cbRight.textContent = `${quickModelInfo.usageStats?.reqs || 0} REQ`; }
    else if (st === "blueprint") { cbTxt.textContent = `DWG-14 // SCALE 1:1`; cbMid.textContent = `SHEET 01/01 · REV ${revShort}`; cbRight.textContent = `${mediaTag} · ${tabLbl}`; }
  }

  const tabsBox = el("div", "yta-tabs");
  tabsBox.setAttribute("role", "tablist");
  const TAB_META = [
    { id: "summary", ico: "fileText", short: "SUM", key: "1" },
    { id: "analyze", ico: "activity", short: "ANL", key: "2" },
    { id: "qa", ico: "chat", short: "Q&A", key: "3" },
    { id: "text", ico: "alignLeft", short: "TXT", key: "4" },
    { id: "audio", ico: "volume", short: "AUD", key: "5" },
  ];
  const tabBtns = TAB_META.map((tm) => {
    const b = el("button");
    b.type = "button";
    b.dataset.tab = tm.id;
    b.dataset.short = tm.short;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(tm.id === tab));
    const icoSpan = el("span", "yta-tico");
    icoSpan.append(icon(tm.ico, 14));
    const lblSpan = el("span", "yta-tlbl", "");
    const keySpan = el("span", "yta-tkey", tm.key);
    b.append(icoSpan, lblSpan, keySpan);
    tabsBox.append(b);
    return b;
  });
  // Sozlamalar: tablar qatoridagi maxsus aylanuvchi gear (bosilganda sozlamalar chapdan sirpanib chiqadi)
  const gearBtn = el("button", "yta-gear2");
  const gearRing = el("span", "yta-gring");
  gearRing.append(icon("gear", 20), el("i", "yta-gdot"));
  gearBtn.append(gearRing);
  const tabRow = el("div", "yta-tabrow");
  tabRow.append(tabsBox, gearBtn);
  // Interaktiv Video Mini-Timeline (boblar + SponsorBlock + bookmarklar)
  const miniTl = el("div", "yta-minitl");
  const mtlTrack = el("div", "yta-mtltrack");
  const mtlProg = el("div", "yta-mtlprog");
  const mtlTip = el("div", "yta-mtltip");
  const mtlTime = el("span", "yta-mtltime", "0:00");
  mtlTrack.append(mtlProg, mtlTip);
  mtlTrack.onmousemove = (e) => {
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    if (!dur) return;
    const r = mtlTrack.getBoundingClientRect();
    const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
    const sec = Math.floor(ratio * dur);
    const chItems = videoMeta && (videoMeta.chapterItems || parseChapterItems(videoMeta.chapters));
    const ch = chItems && chItems.length ? chItems.slice().reverse().find((c) => c.t <= sec) : null;
    mtlTip.textContent = ch && ch.title ? `${fmt(sec)} · ${ch.title.slice(0, 26)}` : fmt(sec);
    mtlTip.style.left = clamp(ratio * 100, 12, 88) + "%";
    mtlTip.classList.add("has");
  };
  mtlTrack.onmouseleave = () => mtlTip.classList.remove("has");
  mtlTrack.onclick = (e) => {
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    if (!dur) return;
    const r = mtlTrack.getBoundingClientRect();
    const ratio = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
    seek(Math.floor(ratio * dur));
  };
  miniTl.append(mtlTrack, mtlTime);
  const sub = el("div", "yta-sub"); // "Matn" yorlig'idagi doimiy tarjima tanlovi (DOM almashmaydi, shuning uchun animatsiya uzilmaydi)
  sub.style.display = "none";
  const updBanner = el("div", "yta-updbanner");
  const updBannerTxt = el("span", "yta-updtxt");
  const updBannerBtn = el("button", "yta-updbtn");
  updBannerBtn.type = "button";
  const updBannerX = el("button", "yta-updx", "×");
  updBannerX.type = "button";
  updBannerX.onclick = () => { updateState.dismissed = true; paintUpdateUI(); };
  updBanner.append(updBannerTxt, updBannerBtn, updBannerX);
  const body = el("div", "yta-body");
  const foot = el("div", "yta-foot");
  // Keng panel (Split-View >= 680px): chap ustunda Matn/Lyrics, o'ngda asosiy tarkib
  const mainWrap = el("div", "yta-main");
  const splitCol = el("div", "yta-splitcol");
  const mainCol = el("div", "yta-maincol");
  mainCol.append(sub, updBanner, body, foot);
  mainWrap.append(splitCol, mainCol);
  // Buyruqlar palitrasi (Alt+K)
  const cmdOv = el("div", "yta-cmd");
  const cmdBox = el("div", "yta-cmdbox");
  const cmdIn = el("input", "yta-cmdin");
  cmdIn.type = "text"; cmdIn.autocomplete = "off"; cmdIn.spellcheck = false;
  const cmdList = el("div", "yta-cmdlist");
  cmdBox.append(cmdIn, cmdList);
  cmdOv.append(cmdBox);
  cmdOv.addEventListener("mousedown", (e) => { if (e.target === cmdOv) setCmdPalette(false); });
  // Sozlamalar paneli (chapdan sirpanib chiqadi)
  const scrim = el("div", "yta-scrim");
  const sheet = el("div", "yta-sheet");
  const sheetHead = el("div", "yta-sheethead");
  const sheetTitle = el("div", "yta-sheettitle");
  const sheetClose = el("button", "yta-ib yta-x");
  sheetClose.append(icon("x", 20));
  sheetHead.append(sheetTitle, sheetClose);
  const sheetBody = el("div", "yta-sheetbody");
  const sheetPrevBar = el("div", "yta-prevbar");
  const sheetPrevTxt = el("span", "yta-prevtxt");
  const sheetPrevLive = el("button", null, "");
  sheetPrevLive.type = "button";
  sheetPrevLive.onclick = () => { setDrawer(false, true); setStudio(true); };
  const sheetPrevApply = el("button", "apply", "");
  sheetPrevApply.type = "button";
  sheetPrevApply.onclick = () => commitStyle();
  const sheetPrevCancel = el("button", null, "");
  sheetPrevCancel.type = "button";
  sheetPrevCancel.onclick = () => cancelStylePreview(false);
  const sheetPrevReset = el("button", null, "");
  sheetPrevReset.type = "button";
  sheetPrevReset.onclick = () => resetAppearance();
  sheetPrevBar.append(sheetPrevTxt, sheetPrevLive, sheetPrevApply, sheetPrevCancel, sheetPrevReset);
  const sheetFoot = el("div", "yta-sheetfoot");
  sheet.append(sheetHead, sheetBody, sheetPrevBar, sheetFoot);
  // Jonli Uslublar Studiyasi (asosiy oynani yopmasdan turib barcha 15 arxitekturani real vaqtda almashtirish!)
  const studioBar = el("div", "yta-studio");
  const stTop = el("div", "yta-sttop");
  const stPrevBtn = el("button", "yta-stnav", "◀");
  stPrevBtn.type = "button";
  const stInfo = el("div", "yta-stinfo");
  const stCode = el("span", "yta-stcode");
  const stName = el("strong", "yta-stname");
  const stBadge = el("span", "yta-stbadge");
  stInfo.append(stCode, stName, stBadge);
  const stNextBtn = el("button", "yta-stnav", "▶");
  stNextBtn.type = "button";
  const stGalBtn = el("button", "yta-stbtn");
  stGalBtn.type = "button";
  stGalBtn.onclick = () => {
    setStudio(false, true);
    settingsOpen = "ui";
    setDrawer(true);
    if (settingsUI && settingsUI.openGroup) settingsUI.openGroup("ui", true);
  };
  const stCloseBtn = el("button", "yta-stx", "×");
  stCloseBtn.type = "button";
  stCloseBtn.onclick = () => setStudio(false, false);
  stTop.append(stPrevBtn, stInfo, stNextBtn, stGalBtn, stCloseBtn);
  const stRail = el("div", "yta-strail");
  const stChips = PRESET_API.PRESET_CATALOG.map((p) => {
    const c = el("button", "yta-stchip");
    c.type = "button";
    c.dataset.preset = p.id;
    c.title = `${p.code} · ${p.name} (${p.badge || ""})`;
    const dot = el("i", "yta-stdot");
    dot.style.background = p.colors.accent;
    dot.style.boxShadow = `0 0 0 2px ${p.colors.bg}`;
    c.append(dot, el("span", null, p.code));
    c.onclick = () => previewStyle(p.id);
    stRail.append(c);
    return [p.id, c];
  });
  const stAct = el("div", "yta-stact");
  const stApplyBtn = el("button", "yta-stbtn pri");
  stApplyBtn.type = "button";
  stApplyBtn.onclick = async () => { await commitStyle(); setStudio(false, true); };
  const stCancelBtn = el("button", "yta-stbtn");
  stCancelBtn.type = "button";
  stCancelBtn.onclick = () => { cancelStylePreview(false); setStudio(false, true); };
  const stResetBtn = el("button", "yta-stbtn");
  stResetBtn.type = "button";
  stResetBtn.onclick = () => resetAppearance();
  stAct.append(stApplyBtn, stCancelBtn, stResetBtn);
  studioBar.append(stTop, stRail, stAct);
  const stepStudio = (delta) => {
    const list = PRESET_API.PRESET_CATALOG;
    const curIdx = Math.max(0, list.findIndex((p) => p.id === effectiveStyleId()));
    const nxt = list[(curIdx + delta + list.length) % list.length];
    previewStyle(nxt.id);
  };
  stPrevBtn.onclick = () => stepStudio(-1);
  stNextBtn.onclick = () => stepStudio(1);
  function syncStudioBar() {
    if (!studioBar) return;
    const eff = effectiveStyleId();
    const p = PRESET_API.getPreset(eff);
    stCode.textContent = p.code;
    stName.textContent = p.name;
    stBadge.textContent = p.badge || "";
    stPrevBtn.title = t("studioPrev");
    stNextBtn.title = t("studioNext");
    stGalBtn.textContent = t("studioGallery");
    stApplyBtn.textContent = t("galApply");
    stCancelBtn.textContent = t("galCancel");
    stResetBtn.textContent = t("galReset");
    const dirty = !!previewStyleId && previewStyleId !== uiStyle;
    stApplyBtn.disabled = !dirty;
    stCancelBtn.style.display = dirty ? "" : "none";
    stChips.forEach(([id, c]) => {
      c.classList.toggle("on", id === eff);
      c.classList.toggle("committed", id === uiStyle);
      if (id === eff && studioOpen) c.scrollIntoView({ inline: "nearest", block: "nearest" });
    });
  }
  function setStudio(open, keepPreview = false) {
    if (open === studioOpen) return;
    if (!open && !keepPreview && previewStyleId) cancelStylePreview(true);
    if (open) {
      if (showSettings) setDrawer(false, true);
      if (showLibrary) setLibrary(false);
    }
    studioOpen = !!open;
    studioBar.classList.toggle("open", studioOpen);
    styleHeadBtn.classList.toggle("on", studioOpen);
    clip.classList.toggle("studio-open", studioOpen);
    if (studioOpen) syncStudioBar();
  }
  // Kutubxona va vaqt belgili eslatmalar paneli
  const libDrawer = el("div", "yta-lib");
  const libHead = el("div", "yta-sheethead");
  const libTitleEl = el("div", "yta-sheettitle");
  const libClose = el("button", "yta-ib yta-x");
  libClose.append(icon("x", 20));
  libHead.append(libTitleEl, libClose);
  const libBody = el("div", "yta-libbody");
  libDrawer.append(libHead, libBody);
  // overflow:hidden faqat clip da: podsvetka (tashqi yorug'lik) panelning o'zida kesilmaydi
  const clip = el("div", "yta-clip");
  const ambientBg = el("div", "yta-ambient");
  ambientBg.setAttribute("aria-hidden", "true");
  ambientBg.append(el("i", "yta-orb o1"), el("i", "yta-orb o2"), el("i", "yta-orb o3"));
  const noiseBg = el("div", "yta-noise");
  noiseBg.setAttribute("aria-hidden", "true");
  const selPop = el("button", "yta-selpop");
  selPop.append(icon("sparkles", 13), el("span", null, ""));
  clip.append(ambientBg, noiseBg, chromeBar, head, tabRow, miniTl, mainWrap, studioBar, selPop, scrim, sheet, libDrawer, cmdOv);
  // Pointer-tracking specular engine (rAF-throttled, faqat dinamik yorug'lik uslublarida ishlaydi: D01/D08/D09/D10/D15)
  if (window.__YTA_POINTER_TRACKER && typeof window.__YTA_POINTER_TRACKER.attachThemePointerTracker === "function") {
    window.__YTA_POINTER_TRACKER.attachThemePointerTracker(panel);
  }
  const grip = el("div", "yta-grip");
  grip.append(icon("grip", 16));
  const edgeX = el("div", "yta-edge-x");
  const edgeY = el("div", "yta-edge-y");
  const edgeX2 = el("div", "yta-edge-x2");
  const edgeY2 = el("div", "yta-edge-y2");
  const sizeBadge = el("div", "yta-sizebadge");
  panel.append(clip, grip, edgeX, edgeY, edgeX2, edgeY2, sizeBadge);
  document.documentElement.append(btn, panel);

  // Matndan parcha belgilanganda "Tushuntir" tugmasini chiqarish
  let selData = null;
  const hideSelPop = () => { selPop.classList.remove("show"); selData = null; };
  selPop.addEventListener("mousedown", (e) => { e.preventDefault(); e.stopPropagation(); });
  selPop.onclick = (e) => {
    e.stopPropagation();
    if (!selData) return;
    const { text, ts } = selData;
    hideSelPop();
    try { window.getSelection()?.removeAllRanges(); } catch (_) {}
    const q = ts ? `[${ts}] ${t("selPrompt")}: "${text}"` : `${t("selPrompt")}: "${text}"`;
    tab = "qa"; tabIdx = 2; swapAnim = false;
    render();
    runQuestion(q);
  };
  body.addEventListener("mouseup", () => {
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return hideSelPop();
      const range = sel.getRangeAt(0);
      if (!body.contains(range.commonAncestorContainer)) return hideSelPop();
      const txt = sel.toString().replace(/\s+/g, " ").trim();
      if (txt.length < 3 || txt.length > 500) return hideSelPop();
      const lineNode = (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement)?.closest?.(".yta-line");
      const ts = lineNode?.querySelector(".yta-ts")?.textContent?.trim() || "";
      const rr = range.getBoundingClientRect();
      const cr = clip.getBoundingClientRect();
      if (!rr.width && !rr.height) return hideSelPop();
      selData = { text: txt, ts };
      selPop.querySelector("span").textContent = t("selExplain");
      const left = clamp(rr.left - cr.left + rr.width / 2, 54, Math.max(54, cr.width - 54));
      const top = clamp(rr.top - cr.top - 36, 48, Math.max(48, cr.height - 90));
      selPop.style.left = left + "px";
      selPop.style.top = top + "px";
      selPop.classList.add("show");
    }, 10);
  });
  body.addEventListener("scroll", hideSelPop, { passive: true });
  document.addEventListener("mousedown", (e) => { if (!selPop.contains(e.target)) hideSelPop(); });

  // Video ustidagi jonli ikki tilli / Karaoke subtitr (#yta-cap) + Yarimshaffof til kapsulasi (#yta-capbar) + So'z tarjimasi (#yta-wpop)
  capOverlay = el("div");
  capOverlay.id = "yta-cap";
  const capTrEl = el("div", "yta-cap-tr");
  const capOrigEl = el("div", "yta-cap-orig");
  const capNextEl = el("div", "yta-cap-next");
  capOverlay.append(capTrEl, capOrigEl, capNextEl);
  document.documentElement.append(capOverlay);

  capBar = el("div");
  capBar.id = "yta-capbar";
  const cbTag = el("span", "yta-cb-tag");
  cbTag.append(icon("cc", 14));
  const cbLangBtns = [
    { id: "orig", label: "Asl" },
    { id: "uz", label: "UZ" },
    { id: "ru", label: "RU" },
    { id: "en", label: "EN" },
  ].map((it) => {
    const b = el("button", "yta-cb-btn", it.label);
    b.type = "button";
    b.dataset.lang = it.id;
    b.onclick = (e) => {
      e.stopPropagation();
      capLang = it.id;
      if (it.id === "orig") {
        if (capMode === "tr" || capMode === "bi") capMode = "orig";
      } else {
        trLang = it.id;
        if (capMode === "orig" || capMode === "off") capMode = "tr";
      }
      capLastMode = capMode !== "off" ? capMode : capLastMode;
      save({ capLang, capMode, capLastMode });
      ensureOverlayTranslation();
      lastCapSig = "";
      updateCapOverlay();
      syncCapBar();
      settingsUI && settingsUI.sync();
      if (isOpen() && tab === "text") render();
    };
    return b;
  });
  const cbBiBtn = el("button", "yta-cb-btn", "2×");
  cbBiBtn.type = "button";
  cbBiBtn.onclick = (e) => {
    e.stopPropagation();
    if (capMode === "bi") capMode = capLang === "orig" ? "orig" : "tr";
    else {
      if (capLang === "orig") capLang = lang;
      capMode = "bi";
    }
    capLastMode = capMode;
    save({ capMode, capLang, capLastMode });
    ensureOverlayTranslation();
    lastCapSig = "";
    updateCapOverlay();
    syncCapBar();
    settingsUI && settingsUI.sync();
  };
  const cbFsDown = el("button", "yta-cb-btn ic", "A−");
  cbFsDown.type = "button";
  cbFsDown.onclick = (e) => {
    e.stopPropagation();
    capFs = clamp(capFs - 2, 13, 36);
    applyCapLook();
    save({ capFs });
    settingsUI && settingsUI.sync();
  };
  const cbFsUp = el("button", "yta-cb-btn ic", "A+");
  cbFsUp.type = "button";
  cbFsUp.onclick = (e) => {
    e.stopPropagation();
    capFs = clamp(capFs + 2, 13, 36);
    applyCapLook();
    save({ capFs });
    settingsUI && settingsUI.sync();
  };
  const cbProgEl = el("span", "yta-cb-prog");
  const cbShadowBtn = el("button", "yta-cb-btn ic");
  cbShadowBtn.type = "button";
  cbShadowBtn.append(icon("mic", 12));
  cbShadowBtn.onclick = (e) => { e.stopPropagation(); toggleShadowing(); };
  const cbDubBtn = el("button", "yta-cb-btn ic");
  cbDubBtn.type = "button";
  cbDubBtn.append(icon("volume", 12));
  cbDubBtn.onclick = (e) => { e.stopPropagation(); toggleAutoDubbing(); };
  const cbPipBtn = el("button", "yta-cb-btn ic", "⧉");
  cbPipBtn.type = "button";
  cbPipBtn.onclick = (e) => { e.stopPropagation(); launchBilingualPip(); };
  const cbGear = el("button", "yta-cb-btn ic");
  cbGear.type = "button";
  cbGear.append(icon("gear", 13));
  cbGear.onclick = (e) => {
    e.stopPropagation();
    openPanel(true).then(() => {
      settingsOpen = "sub";
      setDrawer(true);
      settingsUI && settingsUI.openGroup && settingsUI.openGroup("sub", true);
    });
  };
  const cbClose = el("button", "yta-cb-btn ic", "×");
  cbClose.type = "button";
  cbClose.onclick = (e) => { e.stopPropagation(); toggleSubtitles(false); };
  capBar.append(
    cbTag,
    ...cbLangBtns,
    el("span", "yta-cb-sep"),
    cbBiBtn,
    cbShadowBtn,
    cbDubBtn,
    cbPipBtn,
    cbFsDown,
    cbFsUp,
    cbProgEl,
    el("span", "yta-cb-sep"),
    cbGear,
    cbClose
  );
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup", "wheel", "contextmenu"].forEach((ev) =>
    capBar.addEventListener(ev, (e) => e.stopPropagation())
  );
  capBar.addEventListener("mousedown", (e) => { if (e.target.closest && e.target.closest("button")) e.preventDefault(); });
  document.documentElement.append(capBar);

  const wordPop = el("div");
  wordPop.id = "yta-wpop";
  document.documentElement.append(wordPop);

  // Video ustidagi suzuvchi Shadowing murabbiy kartasi (#yta-shadow)
  shadowCard = el("div");
  shadowCard.id = "yta-shadow";
  const shTop = el("div", "yta-sh-top");
  const shPhaseEl = el("span", "yta-sh-phase");
  const shWave = el("span", "yta-sh-wave");
  shWave.append(el("i"), el("i"), el("i"));
  const shPhaseTxt = el("span", null, "");
  shPhaseEl.append(shWave, shPhaseTxt);
  const shMeta = el("div", "yta-sh-meta");
  const shIdxPill = el("span", "yta-sh-pill", "#1/1");
  const shRepPill = el("span", "yta-sh-pill", "1/2");
  shMeta.append(shIdxPill, shRepPill);
  shTop.append(shPhaseEl, shMeta);

  const shTextBox = el("div", "yta-sh-text");
  const shOrigEl = el("div", "yta-sh-orig");
  const shTrEl = el("div", "yta-sh-tr");
  shTextBox.append(shOrigEl, shTrEl);

  const shDiffRow = el("div", "yta-sh-diff");
  const renderShadowDiff = (ev) => {
    shDiffRow.replaceChildren();
    if (!ev || !Array.isArray(ev.tokens) || !ev.tokens.length) return;
    const scCls = ev.score >= 80 ? "" : ev.score >= 55 ? " mid" : " low";
    shDiffRow.append(el("span", "yta-sh-score" + scCls, `${t("shMicScore")}: ${ev.score}%`));
    ev.tokens.forEach((tok) => {
      const sp = el("span", "yta-sh-w " + tok.status, tok.word);
      if (tok.spoken && tok.status === "close") sp.title = tok.spoken;
      shDiffRow.append(sp);
    });
  };
  const ensureShadowCoach = () => {
    if (shadowCoach || !SHADOW_API || typeof SHADOW_API.createVoiceCoach !== "function") return shadowCoach;
    shadowCoach = SHADOW_API.createVoiceCoach({
      onUpdate: (st) => {
        if (st && st.eval) {
          shadowLastEval = st.eval;
          renderShadowDiff(st.eval);
        }
        shRecBtn.classList.toggle("rec-on", !!(shadowCoach && shadowCoach.isRecording()));
      },
      onDone: (res) => {
        shRecBtn.classList.remove("rec-on");
        shPlayRecBtn.disabled = !(shadowCoach && shadowCoach.hasRecording());
        if (res && res.eval && res.eval.total > 0) {
          shadowLastEval = res.eval;
          renderShadowDiff(res.eval);
          recordStudyEvent("phrase", { score: res.eval.score });
        }
      },
      onError: (code) => {
        shRecBtn.classList.remove("rec-on");
        showToast(code === "mic_denied" ? t("shMicDenied") : t("shMicUnsup"), "back");
      },
    });
    return shadowCoach;
  };

  const shProgWrap = el("div", "yta-sh-progwrap");
  const shProgBar = el("div", "yta-sh-prog");
  shProgWrap.append(shProgBar);

  const shCtrl = el("div", "yta-sh-ctrl");
  const shPrevBtn = el("button", "yta-sh-btn", "⏮");
  shPrevBtn.type = "button";
  shPrevBtn.onclick = (e) => { e.stopPropagation(); stepShadowPhrase(-1); };
  const shRepBtn = el("button", "yta-sh-btn", "↺");
  shRepBtn.type = "button";
  shRepBtn.onclick = (e) => { e.stopPropagation(); startShadowPhrase(shadowIdx, true); };
  const shPlayBtn = el("button", "yta-sh-btn pri", "⏸");
  shPlayBtn.type = "button";
  shPlayBtn.onclick = (e) => {
    e.stopPropagation();
    const v = getVideoEl();
    if (!v) return;
    if (shadowPhase === "speak") {
      cancelShadowTimers();
      shadowPhase = "listen";
      startShadowPhrase(shadowIdx, false);
    } else if (v.paused) {
      shadowPhase = "listen";
      v.play().catch(() => {});
      updateShadowCardUI();
    } else {
      cancelShadowTimers();
      shadowPhase = "paused";
      v.pause();
      updateShadowCardUI();
    }
  };
  const shNextBtn = el("button", "yta-sh-btn", "⏭");
  shNextBtn.type = "button";
  shNextBtn.onclick = (e) => { e.stopPropagation(); stepShadowPhrase(1); };
  const shSpdBtn = el("button", "yta-sh-btn", "1×");
  shSpdBtn.type = "button";
  shSpdBtn.onclick = (e) => {
    e.stopPropagation();
    const steps = [0.75, 0.85, 1];
    const r = curRate();
    const next = steps.find((x) => x > r + 0.03) || steps[0];
    setRate(next);
    updateShadowCardUI();
  };
  const shRecBtn = el("button", "yta-sh-btn", "🎙");
  shRecBtn.type = "button";
  shRecBtn.onclick = async (e) => {
    e.stopPropagation();
    const coach = ensureShadowCoach();
    if (!coach) { showToast(t("shMicUnsup"), "back"); return; }
    if (coach.isRecording()) {
      coach.stop(false);
      return;
    }
    cancelShadowTimers();
    const v = getVideoEl();
    if (v && !v.paused) { try { v.pause(); } catch (_) {} }
    shadowPhase = "speak";
    const ph = shadowPhrases[clamp(shadowIdx, 0, Math.max(0, shadowPhrases.length - 1))];
    shDiffRow.replaceChildren();
    await coach.start(ph ? ph.orig : "");
    updateShadowCardUI();
  };
  const shPlayRecBtn = el("button", "yta-sh-btn", "▶ 🔊");
  shPlayRecBtn.type = "button";
  shPlayRecBtn.disabled = true;
  shPlayRecBtn.onclick = (e) => {
    e.stopPropagation();
    if (shadowCoach) shadowCoach.playRecording();
  };
  const shStopBtn = el("button", "yta-sh-btn danger", "×");
  shStopBtn.type = "button";
  shStopBtn.onclick = (e) => { e.stopPropagation(); stopShadowing(false); };
  shCtrl.append(shPrevBtn, shRepBtn, shPlayBtn, shNextBtn, shSpdBtn, shRecBtn, shPlayRecBtn, shStopBtn);

  shadowCard.append(shTop, shTextBox, shDiffRow, shProgWrap, shCtrl);
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup", "wheel", "contextmenu"].forEach((ev) =>
    shadowCard.addEventListener(ev, (e) => e.stopPropagation())
  );
  document.documentElement.append(shadowCard);
  let wordWasPlaying = false;
  function closeWordPop(resume = true) {
    if (!wordPop.classList.contains("show")) return;
    wordPop.classList.remove("show");
    if (resume && wordWasPlaying) {
      const v = getVideoEl();
      if (v && v.paused) v.play().catch(() => {});
    }
    wordWasPlaying = false;
  }
  function speakShort(text, langHint) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (langHint) u.lang = langHint;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }
  async function lookupCapWord(rawWord, sentence, anchorEl) {
    const word = String(rawWord || "").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").trim();
    if (!word) return;
    const v = getVideoEl();
    if (v && !v.paused) { wordWasPlaying = true; v.pause(); }
    const host = document.fullscreenElement || document.documentElement;
    if (wordPop.parentElement !== host) host.append(wordPop);
    const rect = anchorEl.getBoundingClientRect();
    const px = clamp(rect.left + rect.width / 2, 160, Math.max(170, innerWidth - 160));
    const py = Math.max(18, rect.top - 10);
    wordPop.style.left = px + "px";
    wordPop.style.top = py + "px";

    const renderPop = (bodyText, loading = false) => {
      wordPop.replaceChildren();
      const hd = el("div", "yta-wph");
      const wTitle = el("strong", "yta-wpw", word);
      const spk = el("button", "yta-wpb");
      spk.title = t("wordSpeak");
      spk.append(icon("volume", 14));
      spk.onclick = (e) => { e.stopPropagation(); speakShort(word); };
      const alreadySaved = vocab.some((c) => c && (c.key || String(c.word || "").toLowerCase()) === word.toLowerCase());
      const svBtn = el("button", "yta-wpb", alreadySaved ? "✓" : "+");
      svBtn.title = t("vcSaveWord");
      svBtn.disabled = loading;
      svBtn.onclick = (e) => {
        e.stopPropagation();
        if (saveWordToVocab(word, bodyText, sentence)) {
          svBtn.textContent = "✓";
          showToast(`${t("vcSavedOk")}: ${word}`, "fwd");
        }
      };
      const cls = el("button", "yta-wpb", "×");
      cls.onclick = (e) => { e.stopPropagation(); closeWordPop(true); };
      hd.append(wTitle, spk, svBtn, cls);
      const bd = el("div", "yta-wpbdy" + (loading ? " mut" : ""), bodyText);
      wordPop.append(hd, bd);
      wordPop.classList.add("show");
    };

    const ck = `${lang}:${word.toLowerCase()}:${sentence.slice(0, 80)}`;
    if (wordCache.has(ck)) { renderPop(wordCache.get(ck), false); return; }
    renderPop(t("wordLoading"), true);
    const r = await callBg(
      PROMPTS[lang].wordLookup,
      [{ role: "user", content: `Word: "${word}"\nSentence: "${sentence}"` }],
      { maxOut: 220, eco: true, think: "low", fb: 15000 }
    );
    if (!wordPop.classList.contains("show")) return;
    if (r && r.text) {
      wordCache.set(ck, r.text.trim());
      if (wordCache.size > 120) wordCache.delete(wordCache.keys().next().value);
      renderPop(r.text.trim(), false);
    } else {
      renderPop((r && r.error) || t("wordErr"), false);
    }
  }
  document.addEventListener("mousedown", (e) => {
    if (wordPop.classList.contains("show") && !wordPop.contains(e.target) && !capOverlay.contains(e.target)) {
      closeWordPop(false);
    }
  });
  function renderCapLine(node, text, clickable) {
    if (!clickable) { node.textContent = text; return; }
    node.replaceChildren();
    String(text || "").split(/(\s+)/).forEach((tok) => {
      if (!tok) return;
      if (/^\s+$/.test(tok) || !/[\p{L}\p{N}]/u.test(tok)) {
        node.append(document.createTextNode(tok));
      } else {
        const sp = el("span", "yta-cword", tok);
        sp.onclick = (e) => { e.stopPropagation(); lookupCapWord(tok, text, sp); };
        node.append(sp);
      }
    });
  }
  function effectiveCapLang() {
    if (capMode === "orig" || capLang === "orig") return "orig";
    if (capLang === "uz" || capLang === "ru" || capLang === "en") return capLang;
    return trLang !== "orig" ? trLang : lang;
  }
  function applyCapLook() {
    if (!capOverlay) return;
    capOverlay.dataset.cstyle = capStyle || "glass";
    capOverlay.dataset.lines = String(capMaxLines || 0);
    capOverlay.style.setProperty("--cap-fs", capFs + "px");
    capOverlay.style.setProperty("--cap-fw", capBold ? "700" : "500");
    capOverlay.style.setProperty("--cap-fg", capColor || (capStyle === "light" ? "#0f172a" : "#ffffff"));
    capOverlay.style.setProperty("--cap-bgop", String(clamp(capBgOp, 0, 95) / 100));
    capOverlay.style.setProperty("--cap-bottom", clamp(capBottom, 4, 45) + "%");
    capOverlay.style.setProperty("--cap-maxw", clamp(capMaxW, 45, 94) + "%");
    const cf = capFont && FONTS[capFont];
    if (cf) {
      capOverlay.style.setProperty("--cap-ff", cf.stack);
      if (cf.web) ensureWebFont(capFont);
    } else {
      capOverlay.style.removeProperty("--cap-ff");
    }
    syncCapBar();
  }
  function syncCapBar() {
    if (!capBar) return;
    const active = capMode !== "off" && capPillOn && !!getVideoId() && !!getVideoEl();
    capBar.classList.toggle("show", active);
    if (!active) return;
    placeCap();
    const curL = effectiveCapLang();
    cbLangBtns.forEach((b) => {
      if (b.dataset.lang === "orig") b.textContent = t("capOrig");
      b.classList.toggle("on", b.dataset.lang === curL);
    });
    cbBiBtn.title = t("capBi");
    cbBiBtn.classList.toggle("on", capMode === "bi");
    if (cbShadowBtn) {
      cbShadowBtn.title = `${t("shTitle")} (${fmtKey(keys.shadow) || "Alt+S"})`;
      cbShadowBtn.classList.toggle("sh-on", shadowOn);
    }
    if (cbDubBtn) {
      cbDubBtn.title = t("audDub");
      cbDubBtn.classList.toggle("on", dubEnabled);
    }
    if (cbPipBtn) {
      cbPipBtn.title = t("audPip");
      cbPipBtn.classList.toggle("on", !!activePip);
    }
    cbGear.title = t("gSub");
    cbClose.title = t("capOff");
    const busy = !!(trPending && trPending === curL && trProg.n > 0);
    capBar.classList.toggle("busy", busy);
    cbProgEl.textContent = busy ? `${Math.round((trProg.i / trProg.n) * 100)}%` : "";
  }
  function toggleSubtitles(forceOn) {
    const turnOn = typeof forceOn === "boolean" ? forceOn : capMode === "off";
    if (turnOn) {
      capMode = capLastMode && capLastMode !== "off" ? capLastMode : "tr";
      save({ capMode, capLastMode });
      const startShow = () => {
        ensureOverlayTranslation();
        lastCapSig = "";
        applyCapLook();
        updateCapOverlay();
        syncCapBar();
      };
      if (!transcript && getVideoId()) loadTranscript().then(startShow);
      else startShow();
      showToast(`${t("subOnToast")} (${effectiveCapLang().toUpperCase()})`, "fwd");
    } else {
      if (capMode !== "off") capLastMode = capMode;
      capMode = "off";
      save({ capMode, capLastMode });
      updateCapOverlay();
      syncCapBar();
      showToast(t("subOffToast"), "back");
    }
    settingsUI && settingsUI.sync();
    if (isOpen() && tab === "text") render();
  }
  // Uzun blok matnini videoning joriy soniyasiga mos qisqa 1-2 qatorli subtitr bo'lagiga ajratadi
  function sliceSubtitleForTime(fullText, tStart, tEnd, curTime, maxLines) {
    const clean = String(fullText || "").replace(/\s+/g, " ").trim();
    if (!clean || !maxLines || maxLines <= 0) return clean;
    const maxChars = maxLines * 56;
    if (clean.length <= maxChars) return clean;
    const words = clean.split(" ");
    const segCount = Math.max(2, Math.ceil(clean.length / maxChars));
    const dur = Math.max(1.5, (tEnd > tStart ? tEnd - tStart : 8));
    const frac = clamp((curTime - tStart) / dur, 0, 0.999);
    const segIdx = Math.min(segCount - 1, Math.floor(frac * segCount));
    const perSeg = Math.ceil(words.length / segCount);
    return words.slice(segIdx * perSeg, (segIdx + 1) * perSeg).join(" ");
  }
  function placeCap() {
    if (!capOverlay) return;
    const player = getActivePlayerHost();
    const host = player || document.fullscreenElement || document.documentElement;
    const where = player ? "player" : "page";
    capOverlay.dataset.where = where;
    if (capOverlay.parentElement !== host) host.append(capOverlay);
    if (capBar) {
      capBar.dataset.where = where;
      if (capBar.parentElement !== host) host.append(capBar);
    }
  }
  function ensureOverlayTranslation() {
    if (capMode === "off" || capMode === "orig" || !transcript || (isAiSub && subSource === "gemini")) return;
    const target = effectiveCapLang();
    if (target === "orig") return;
    const go = async () => {
      if (!trStore[target]) await loadTrCache(target);
      const st = trStore[target];
      if ((!st || !st.done) && !trPending && keyState.ok) runTranslate(target);
    };
    go();
  }
  let lastCapSig = "";
  function updateCapOverlay() {
    if (!capOverlay) return;
    const v = getVideoEl();
    if (capMode === "off" || !getVideoId() || !v) {
      capOverlay.classList.remove("show");
      if (capBar) capBar.classList.remove("show");
      lastCapSig = "";
      return;
    }
    syncCapBar();
    if (shadowOn) {
      capOverlay.classList.remove("show");
      lastCapSig = "";
      return;
    }
    if (!transcript || !transcript.length) {
      capOverlay.classList.remove("show");
      lastCapSig = "";
      return;
    }
    placeCap();
    const cur = v.currentTime;
    const blocks = getBlocks();
    let bi = -1;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].t <= cur + 0.25) bi = i;
      else break;
    }
    let oi = -1;
    for (let i = 0; i < transcript.length; i++) {
      if (transcript[i].t <= cur + 0.25) oi = i;
      else break;
    }
    const target = effectiveCapLang();
    const rawTr = target !== "orig" && bi >= 0 && trStore[target]?.lines?.[bi] ? trStore[target].lines[bi] : "";
    const blkStart = bi >= 0 ? blocks[bi].t : cur;
    const blkEnd = bi >= 0 && blocks[bi + 1] ? blocks[bi + 1].t : blkStart + 8;
    const trLine = rawTr ? sliceSubtitleForTime(rawTr, blkStart, blkEnd, cur, capMaxLines) : "";
    const rawOrig = oi >= 0 ? transcript[oi].text : bi >= 0 ? blocks[bi].text : "";
    const origLine = sliceSubtitleForTime(rawOrig, oi >= 0 ? transcript[oi].t : blkStart, oi >= 0 && transcript[oi + 1] ? transcript[oi + 1].t : blkEnd, cur, capMaxLines);
    const isKar = capMode === "karaoke";
    const isOrigOnly = capMode === "orig" || target === "orig";
    const mainText = isOrigOnly ? origLine : isKar ? (origLine || trLine) : (trLine || origLine);
    if (!mainText) { capOverlay.classList.remove("show"); lastCapSig = ""; return; }
    const showOrig = !isOrigOnly && (capMode === "bi" || isKar) && !!trLine && !!origLine && origLine !== trLine;
    const secondText = isKar ? trLine : origLine;
    const nextLine = isKar && oi >= 0 && transcript[oi + 1] ? transcript[oi + 1].text : "";
    const sig = `${capMode}|${target}|${capMaxLines}|${capLookup ? 1 : 0}|${mainText}|${showOrig ? secondText : ""}|${nextLine}`;
    capOverlay.classList.toggle("lookup", capLookup);
    capOverlay.classList.toggle("karaoke", isKar);
    if (sig !== lastCapSig) {
      lastCapSig = sig;
      renderCapLine(capTrEl, mainText, capLookup && (isKar || !showOrig));
      if (showOrig) renderCapLine(capOrigEl, secondText, capLookup && !isKar);
      else capOrigEl.textContent = "";
      capOrigEl.style.display = showOrig ? "" : "none";
      capNextEl.textContent = nextLine ? "♪ " + nextLine : "";
      capNextEl.classList.toggle("has", !!nextLine);
    }
    capOverlay.classList.add("show");
    if (dubEnabled && autoDubber && mainText) {
      const cueWin = Math.max(1.5, blkEnd - blkStart);
      autoDubber.onCue({
        key: `${bi}:${mainText.slice(0, 48)}`,
        text: trLine || mainText,
        lang: target !== "orig" ? target : lang,
        windowSec: cueWin,
        paused: !!v.paused,
      });
    }
  }

  // ---------- SponsorBlock: timeline belgilari va avto-o'tkazish ----------
  const SB_COLORS = {
    sponsor: "#22c55e", selfpromo: "#eab308", intro: "#06b6d4", outro: "#3b82f6", interaction: "#d946ef",
  };
  const sbCatName = (c) => ({
    sponsor: t("sbSponsor"), selfpromo: t("sbSelfpromo"), intro: t("sbIntro"), outro: t("sbOutro"), interaction: t("sbInteraction"),
  }[c] || c);
  const sbSkipPill = el("button", "yta-sbskip");
  sbSkipPill.type = "button";
  document.documentElement.append(sbSkipPill);
  let sbActiveManual = null;
  sbSkipPill.onclick = () => {
    const v = getVideoEl();
    if (v && sbActiveManual) {
      sbSkippedSet.add(sbActiveManual.uuid);
      v.currentTime = sbActiveManual.end;
      sbSkipPill.classList.remove("show");
      sbActiveManual = null;
    }
  };
  function clearSbMarkers() {
    document.querySelectorAll(".yta-sb-mark").forEach((n) => n.remove());
    sbSkipPill.classList.remove("show");
    sbActiveManual = null;
  }
  function paintSbMarkers() {
    document.querySelectorAll(".yta-sb-mark").forEach((n) => n.remove());
    if (!sbOn || !sbSegments.length) return;
    const bar = document.querySelector(".ytp-progress-list");
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    if (!bar || !dur) return;
    sbSegments.forEach((seg) => {
      const left = clamp((seg.start / dur) * 100, 0, 100);
      const width = clamp(((seg.end - seg.start) / dur) * 100, 0.3, 100 - left);
      const m = el("div", "yta-sb-mark");
      m.style.left = left.toFixed(3) + "%";
      m.style.width = width.toFixed(3) + "%";
      m.style.background = SB_COLORS[seg.category] || "#22c55e";
      m.title = `${sbCatName(seg.category)} (${fmt(seg.start)}–${fmt(seg.end)})`;
      bar.append(m);
    });
  }
  async function loadSponsorBlock(vid) {
    clearSbMarkers();
    sbSegments = [];
    sbSkippedSet = new Set();
    if (!sbOn || !vid) return;
    sbLastVid = vid;
    try {
      const r = await chrome.runtime.sendMessage({ type: "sponsorblock", vid, categories: sbCats });
      if (vid !== getVideoId() || !sbOn) return;
      sbSegments = (r && Array.isArray(r.segments)) ? r.segments : [];
      paintSbMarkers();
      setTimeout(paintSbMarkers, 1500);
    } catch (_) {}
  }
  function showSbUndoToast(seg, fromSec) {
    if (!toast) return;
    const dur = Math.max(1, Math.round(seg.end - fromSec));
    toast.replaceChildren(
      el("span", null, t("sbSkipped").replace("{cat}", sbCatName(seg.category)).replace("{s}", String(dur))),
      (() => {
        const ub = el("button", "yta-tundo", t("sbUndo"));
        ub.onclick = (e) => {
          e.stopPropagation();
          const v = getVideoEl();
          if (v) v.currentTime = Math.max(0, fromSec);
          toast.classList.remove("show");
        };
        return ub;
      })()
    );
    toast.dataset.dir = "fwd";
    toast.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove("show"), 4200);
  }
  function checkSponsorBlock(v) {
    if (!sbOn || !sbSegments.length || !v) {
      if (sbSkipPill.classList.contains("show")) sbSkipPill.classList.remove("show");
      return;
    }
    const cur = v.currentTime;
    const seg = sbSegments.find((s) => cur >= s.start && cur < s.end - 0.4);
    if (!seg) {
      if (sbSkipPill.classList.contains("show")) { sbSkipPill.classList.remove("show"); sbActiveManual = null; }
      return;
    }
    if (sbSkippedSet.has(seg.uuid)) return;
    if (sbAuto) {
      sbSkippedSet.add(seg.uuid);
      v.currentTime = seg.end;
      showSbUndoToast(seg, cur);
    } else {
      const player = document.querySelector("#movie_player") || document.querySelector("#shorts-player") || document.documentElement;
      if (sbSkipPill.parentElement !== player) player.append(sbSkipPill);
      sbActiveManual = seg;
      sbSkipPill.textContent = t("sbSkipBtn").replace("{cat}", sbCatName(seg.category));
      sbSkipPill.classList.add("show");
    }
  }
  // Matn tabida video bilan joriy qatorni sinxron yoritish
  let lastCurRow = null;
  function syncTranscriptLine() {
    if (!isOpen() || tab !== "text" || trQuery.trim()) return;
    const v = getVideoEl();
    if (!v) return;
    const cur = v.currentTime;
    const rows = body.querySelectorAll(".yta-line[data-t]");
    if (!rows.length) return;
    let active = null;
    for (let i = 0; i < rows.length; i++) {
      if (Number(rows[i].dataset.t) <= cur + 0.35) active = rows[i];
      else break;
    }
    if (active === lastCurRow) return;
    if (lastCurRow) lastCurRow.classList.remove("cur");
    lastCurRow = active;
    if (active) {
      active.classList.add("cur");
      if (trAutoFollow) active.scrollIntoView({ block: "nearest", behavior: anim ? "smooth" : "auto" });
    }
  }
  // Sarlavha ostidagi soya va aqlli auto-scroll kuzatuvi
  body.addEventListener("scroll", () => {
    clip.classList.toggle("scrolled", body.scrollTop > 4);
    userScrolledUp = body.scrollHeight - body.scrollTop - body.clientHeight > 64;
  }, { passive: true });
  sheetBody.addEventListener("scroll", () => sheet.classList.toggle("scrolled", sheetBody.scrollTop > 4), { passive: true });

  // iOS segmentli boshqaruvlardagi sirpanuvchi "thumb" (avto-tozalash bilan, ResizeObserver sizishisiz)
  const thumbObservers = new Set();
  function thumbify(box) {
    const th = el("i", "yta-thumb");
    box.classList.add("has-thumb");
    box.prepend(th);
    let tx = 0, tw = 0;
    const place = (instant) => {
      const on = box.querySelector("button.on");
      if (!on || !box.offsetWidth) { th.style.opacity = "0"; return; }
      th.style.opacity = "";
      tx = on.offsetLeft; tw = on.offsetWidth;
      if (instant) th.classList.add("nt");
      th.style.transform = `translateX(${tx}px)`;
      th.style.width = tw + "px";
      if (instant) { void th.offsetWidth; th.classList.remove("nt"); }
    };
    const ro = new ResizeObserver(() => {
      if (!box.isConnected) {
        ro.disconnect();
        thumbObservers.delete(ro);
        return;
      }
      const on = box.querySelector("button.on");
      if (on && box.offsetWidth && (Math.abs(on.offsetLeft - tx) > 2 || Math.abs(on.offsetWidth - tw) > 2)) place(true);
    });
    ro.observe(box);
    box.querySelectorAll("button").forEach((b) => ro.observe(b));
    thumbObservers.add(ro);
    return place;
  }
  const placeTabThumb = thumbify(tabsBox);
  let tabThumbInstant = true;

  // ---------- Mavzu, joylashuv, shaffoflik ----------
  const effTheme = () =>
    theme === "auto" ? (document.documentElement.hasAttribute("dark") ? "dark" : "light") : theme;
  // Support multiple simultaneous web fonts (Panel, Speed HUD & Subtitles never delete each other's <link>!)
  const loadedFonts = new Set();
  function ensureWebFont(key) {
    const f = FONTS[key];
    if (!f || !f.web || loadedFonts.has(key)) return;
    loadedFonts.add(key);
    fontFail = false;
    const hrefs = [];
    if (f.gf) hrefs.push(`https://fonts.googleapis.com/css2?family=${f.gf}${key === "inter" ? "" : "&family=Inter:wght@400..700"}&display=swap`);
    else hrefs.push("https://fonts.googleapis.com/css2?family=Inter:wght@400..700&display=swap");
    if (f.fs) hrefs.push(`https://api.fontshare.com/v2/css?f[]=${f.fs}&display=swap`);
    hrefs.forEach((h, idx) => {
      if (document.querySelector(`link[data-yta-font="${key}-${idx}"]`)) return;
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = h;
      l.dataset.ytaFont = `${key}-${idx}`;
      const check = () =>
        document.fonts
          .load(`500 14px "${f.web}"`)
          .then((faces) => { if (idx === hrefs.length - 1 || f.fs) { fontFail = !faces.length; settingsUI && settingsUI.sync(); } })
          .catch(() => { fontFail = true; settingsUI && settingsUI.sync(); });
      l.onload = check;
      l.onerror = () => { if (f.fs ? idx === 1 || hrefs.length === 1 : idx === hrefs.length - 1) { fontFail = true; settingsUI && settingsUI.sync(); } };
      document.head.append(l);
    });
  }
  const effectiveStyleId = () => PRESET_API.resolvePresetId(previewStyleId || uiStyle);
  const sysReducedMotion = () => {
    try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; }
  };
  function syncPreviewBar() {
    if (!sheetPrevBar) return;
    const isPrev = !!previewStyleId && previewStyleId !== uiStyle;
    sheetPrevBar.classList.toggle("show", isPrev);
    if (isPrev) {
      const p = PRESET_API.getPreset(previewStyleId);
      sheetPrevTxt.textContent = `${t("galPreview")} ${p.code} · ${p.name}`;
      sheetPrevLive.textContent = t("studioLive");
      sheetPrevApply.textContent = t("galApply");
      sheetPrevCancel.textContent = t("galCancel");
      sheetPrevReset.textContent = t("galReset");
    }
    if (typeof syncStudioBar === "function") syncStudioBar();
  }
  function previewStyle(id) {
    const resolved = PRESET_API.resolvePresetId(id, uiStyle);
    previewStyleId = resolved === uiStyle ? "" : resolved;
    pulseTheme();
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
  }
  async function commitStyle() {
    const nextId = PRESET_API.resolvePresetId(previewStyleId || uiStyle);
    const prevCommitted = uiStyle;
    uiStyle = nextId;
    previewStyleId = "";
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
    const appearance = { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode };
    try {
      await chrome.storage.local.set({ uiStyle, appearance });
      writeSettingsMirror({ uiStyle, appearance });
      showToast(`${t("galSaved")}: ${STYLE_LABEL[uiStyle] || uiStyle}`, "fwd");
    } catch (_) {
      uiStyle = prevCommitted;
      applyTheme();
      syncPreviewBar();
      settingsUI && settingsUI.sync(true);
      showToast(t("galSaveErr"), "back");
    }
  }
  function cancelStylePreview(silent = false) {
    if (!previewStyleId) return;
    previewStyleId = "";
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
    if (!silent) showToast(t("galReverted"), "back");
  }
  async function resetAppearance() {
    previewStyleId = "";
    uiStyle = PRESET_API.DEFAULT_PRESET_ID;
    effectsMode = "auto";
    motionMode = "system";
    accent = "preset";
    theme = "auto";
    applyTheme();
    syncPreviewBar();
    settingsUI && settingsUI.sync(true);
    const appearance = { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode };
    try {
      await chrome.storage.local.set({ uiStyle, appearance, effectsMode, motionMode, accent, theme });
      writeSettingsMirror({ uiStyle, appearance, effectsMode, motionMode, accent, theme });
      showToast(t("galResetOk"), "fwd");
    } catch (_) {
      showToast(t("galSaveErr"), "back");
    }
  }
  function applyTheme() {
    const stId = effectiveStyleId();
    const preset = PRESET_API.getPreset(stId);
    const th = effTheme();
    const effMot = motionMode === "reduced" || sysReducedMotion() ? "reduced" : "normal";
    const usePresetAccent = !accent || accent === "preset";
    const hex = usePresetAccent ? (preset.colors?.accent || "#005FB8") : accentHex(accent);
    const onAcc = usePresetAccent ? (preset.colors?.onAccent || contrastFg(hex)) : contrastFg(hex);
    const ico = iconHex(iconColor);
    [btn, panel, hud, toast, capOverlay, capBar, loopPop, shadowCard, wordPop].filter(Boolean).forEach((n) => {
      n.dataset.theme = th;
      if (n !== hud) n.dataset.mode = th;
      n.dataset.style = stId;
      n.dataset.themeCode = (preset.code || "D09").toLowerCase();
      n.dataset.effects = effectsMode;
      n.dataset.motion = effMot;
      n.dataset.anim = effMot === "reduced" ? "off" : (anim ? animLevel : "off");
      if (usePresetAccent) {
        n.style.removeProperty("--accent");
        n.style.removeProperty("--accent-fg");
        n.style.removeProperty("--on-accent");
      } else {
        n.style.setProperty("--accent", hex);
        n.style.setProperty("--accent-fg", onAcc);
        n.style.setProperty("--on-accent", onAcc);
      }
      n.style.setProperty("--yta-ico", ico);
      n.style.setProperty("--yta-ico-fg", contrastFg(ico));
    });
    panel.dataset.fs = fontSize;
    const f = FONTS[fontFamily] || FONTS.sans;
    if (fontFamily && fontFamily !== "sans") {
      panel.style.setProperty("--ff", f.stack);
      if (hud) hud.style.setProperty("--ff", f.stack);
      if (toast) toast.style.setProperty("--ff", f.stack);
      if (capOverlay) capOverlay.style.setProperty("--ff", f.stack);
      if (loopPop) loopPop.style.setProperty("--ff", f.stack);
      if (shadowCard) shadowCard.style.setProperty("--ff", f.stack);
    } else {
      panel.style.removeProperty("--ff");
      if (hud) hud.style.removeProperty("--ff");
      if (toast) toast.style.removeProperty("--ff");
      if (capOverlay) capOverlay.style.removeProperty("--ff");
      if (loopPop) loopPop.style.removeProperty("--ff");
      if (shadowCard) shadowCard.style.removeProperty("--ff");
    }
    if (f.web) ensureWebFont(fontFamily);
    applyGlow();
    if (hud) applyHudLook();
    if (typeof updateChromeBar === "function") updateChromeBar();
    requestAnimationFrame(() => placeTabThumb(true)); // uslub o'zgarsa tab oraliqlari ham o'zgaradi
  }
  // Mavzu/uslub almashganda ranglar silliq o'tadi
  let themePulseT = 0;
  function pulseTheme() {
    if (!anim || motionMode === "reduced" || sysReducedMotion()) return;
    panel.classList.add("yta-tswap");
    clearTimeout(themePulseT);
    themePulseT = setTimeout(() => panel.classList.remove("yta-tswap"), 520);
  }
  // Qurilma ekranining haqiqiy ko'rinadigan chegarasi (scrollbar va browser zoom/DPI hisobga olingan!)
  function getViewportBox() {
    const docEl = document.documentElement;
    const vv = window.visualViewport;
    const cw = (docEl && docEl.clientWidth) || innerWidth || 1024;
    const ch = (docEl && docEl.clientHeight) || innerHeight || 720;
    const vw = Math.max(240, Math.round(Math.min(cw, vv && vv.width ? vv.width : cw)));
    const vh = Math.max(240, Math.round(Math.min(ch, vv && vv.height ? vv.height : ch)));
    return { vw, vh };
  }
  function getPanelBounds() {
    const { vw, vh } = getViewportBox();
    const custom = !!(panelPos && typeof panelPos.x === "number" && typeof panelPos.y === "number");
    const topOff = Math.min(64, Math.max(12, Math.round(vh * 0.08)));
    let maxW = Math.max(240, vw - (custom ? 16 : 28));
    let maxH;
    if (custom) maxH = Math.max(240, vh - 16);
    else if (placement === "tr" || placement === "tl") maxH = Math.max(240, vh - topOff - 12);
    else if (placement === "br" || placement === "bl") maxH = Math.max(240, vh - 28);
    else maxH = Math.max(240, vh - 64); // classic (bottom: 52px + top safe 12px)
    const minW = Math.min(PANEL_MIN.w, maxW);
    const minH = Math.min(PANEL_MIN.h, maxH);
    return { vw, vh, custom, topOff, minW, minH, maxW, maxH };
  }
  function computeAutoPanelSize(b = getPanelBounds()) {
    // Barcha ekran o'lchamlari (kichik oyna, 13"-16" noutbuk, 24"-34" monitor, 4K, portret, istalgan DPI) uchun uzluksiz proporsiya
    let w;
    if (b.vw <= 640) w = Math.round(b.maxW * 0.92);
    else if (b.vw <= 960) w = clamp(Math.round(b.vw * 0.5), 340, 460);
    else if (b.vw <= 1366) w = clamp(Math.round(b.vw * 0.36), 380, 490);
    else if (b.vw <= 1920) w = clamp(Math.round(b.vw * 0.30), 440, 560);
    else w = clamp(Math.round(b.vw * 0.26), 520, 680);
    const h = clamp(Math.round(b.maxH * 0.84), Math.min(340, b.maxH), Math.min(b.maxH, 900));
    return { w: clamp(w, b.minW, b.maxW), h: clamp(h, b.minH, b.maxH) };
  }
  function getEffectivePanelSize() {
    const b = getPanelBounds();
    const auto = computeAutoPanelSize(b);
    let rawW = panelW || auto.w;
    let rawH = panelH || auto.h;
    // Boshqa monitor/ekran/DPI ga o'tganda eski manual o'lcham yangi ekranni yopib/chiqib ketmasin — proporsional moslashtiramiz
    if (panelScreen && panelScreen.vw > 0 && panelScreen.vh > 0) {
      const dw = Math.abs(b.vw - panelScreen.vw) / Math.max(1, panelScreen.vw);
      const dh = Math.abs(b.vh - panelScreen.vh) / Math.max(1, panelScreen.vh);
      if (panelW && dw > 0.25 && rawW > b.maxW * 0.78) rawW = Math.round((panelW / panelScreen.vw) * b.vw);
      if (panelH && dh > 0.25 && rawH > b.maxH * 0.88) rawH = Math.round((panelH / panelScreen.vh) * b.vh);
    }
    const w = clamp(Math.round(rawW), b.minW, b.maxW);
    const h = clamp(Math.round(rawH), b.minH, b.maxH);
    return { w, h, b };
  }
  function syncSplitLayout(effW) {
    const w = typeof effW === "number" ? effW : getEffectivePanelSize().w;
    // Chap tomondagi matn ro'yxati FAQAT "Tahlil" bo'limida va keng oynada chiqadi (Xulosa/Savol/Matn to'liq enini egallaydi)
    const wantSplit = tab === "analyze" && w >= 680 && !!(transcript && transcript.length);
    panel.classList.toggle("wide-split", wantSplit);
    if (!wantSplit) {
      splitCol.replaceChildren();
      return;
    }
    if (panel.classList.contains("open") && typeof renderSplitTranscript === "function") {
      renderSplitTranscript();
    }
  }
  function ensurePanelInViewport() {
    if (!panel.classList.contains("open") || panel.classList.contains("resizing") || panel.classList.contains("dragging")) return;
    const { vw, vh } = getViewportBox();
    const r = panel.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const overflow = r.left < 4 || r.top < 4 || r.right > vw - 4 || r.bottom > vh - 4;
    if (!overflow) return;
    const safeW = Math.max(240, Math.min(Math.round(r.width), vw - 16));
    const safeH = Math.max(240, Math.min(Math.round(r.height), vh - 16));
    const x = clamp(Math.round(r.left), 8, Math.max(8, vw - safeW - 8));
    const y = clamp(Math.round(r.top), 8, Math.max(8, vh - safeH - 8));
    panel.dataset.customPos = "1";
    panel.style.setProperty("--yta-pw", safeW + "px");
    panel.style.setProperty("--yta-ph", safeH + "px");
    panel.style.setProperty("--yta-maxw", Math.max(240, vw - 16) + "px");
    panel.style.setProperty("--yta-maxh", Math.max(240, vh - 16) + "px");
    panel.style.left = x + "px";
    panel.style.top = y + "px";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
  }
  function applyPanelSize() {
    const { w, h, b } = getEffectivePanelSize();
    panel.style.setProperty("--yta-pw", w + "px");
    panel.style.setProperty("--yta-ph", h + "px");
    panel.style.setProperty("--yta-maxw", b.maxW + "px");
    panel.style.setProperty("--yta-maxh", b.maxH + "px");
    panel.style.setProperty("--yta-top", b.topOff + "px");
    if (b.custom) {
      const x = clamp(Math.round(panelPos.x), 8, Math.max(8, b.vw - w - 8));
      const y = clamp(Math.round(panelPos.y), 8, Math.max(8, b.vh - h - 8));
      panel.dataset.customPos = "1";
      panel.style.left = x + "px";
      panel.style.top = y + "px";
      panel.style.right = "auto";
      panel.style.bottom = "auto";
    } else {
      delete panel.dataset.customPos;
      panel.style.left = "";
      panel.style.top = "";
      panel.style.right = "";
      panel.style.bottom = "";
    }
    syncSplitLayout(w);
    if (panel.classList.contains("open")) requestAnimationFrame(ensurePanelInViewport);
  }
  function resetPanelAutoFit(quiet = false) {
    panelW = 0;
    panelH = 0;
    panelPos = null;
    panelScreen = null;
    applyPanelSize();
    save({ panelW: 0, panelH: 0, panelPos: null, panelScreen: null });
    settingsUI && settingsUI.sync();
    if (!quiet) showToast(t("panelFitOk"), "fwd");
  }
  // Yuklama darajasi 0..1: kutish uzaygan sari, limit kutilsa, chuqur tahlil bo'lsa va bir nechta ish parallel bo'lsa oshadi
  function loadLevel() {
    if (!isBusy()) return 0;
    const starts = [pending.qa, pending.summary, pending.analyze, trPending ? trStart : 0].filter(Boolean);
    const e = Math.max(0, (Date.now() - Math.min(...starts)) / 1000);
    let L = 0.22 + (e / 70) * 0.6;
    if (qaStage === "analysis") L = Math.max(L, 0.45);
    if (statusNote) L += 0.18;
    if (starts.length > 1) L += 0.08;
    return clamp(L, 0, 1);
  }
  function applyGlow() {
    const base = glowHex(glowColor);
    const dyn = glowOn && glowMode === "dynamic";
    const L = dyn ? loadLevel() : 0;
    const col = L > 0 ? mixHex(base, GLOW_HOT, Math.min(0.92, L * 0.95)) : base;
    panel.dataset.glow = glowOn ? "on" : "off";
    panel.dataset.glowMode = glowMode;
    panel.dataset.gstyle = glowStyle;
    panel.dataset.busy = dyn && L > 0 ? "1" : "0";
    panel.style.setProperty("--glow-now", col);
    panel.style.setProperty("--glow-alt", hueShift(col, 55));
    panel.style.setProperty("--glow-lvl", String(glowLevel / 100));
    // Nafas olish: tinchda sekin, yuklamada tezroq (lekin 2.4 s dan tez emas); statikda doim bir xil temp
    const per = glowMode === "static" ? 6 : 7 - 4.6 * L;
    const amp = glowMode === "static" ? 0.07 : L > 0 ? 0.1 + 0.2 * L : glowStyle === "breath" ? 0.18 : 0.1;
    panel.style.setProperty("--gper", per.toFixed(2) + "s");
    panel.style.setProperty("--gamp", amp.toFixed(2));
  }
  function applyIconSize() {
    btn.style.setProperty("--yta-w", iconSize + "px");
  }
  function applyOpacity() {
    btn.style.setProperty("--yta-op", String(iconOpacity / 100));
  }
  function placeButton() {
    const player = getActivePlayerHost();
    btn.dataset.pos = placement;
    let host = document.fullscreenElement || document.documentElement;
    let where = "page";
    if (placement !== "classic" && player) { host = player; where = "player"; }
    btn.dataset.where = where;
    if (btn.parentElement !== host) host.append(btn);
  }
  function applyPlacement() {
    panel.dataset.pos = placement;
    placeButton();
    applyPanelSize();
  }
  new MutationObserver(applyTheme).observe(document.documentElement, {
    attributes: true, attributeFilter: ["dark"],
  });
  document.addEventListener("fullscreenchange", () => {
    const host = document.fullscreenElement || document.documentElement;
    if (panel.parentElement !== host) host.append(panel);
    if (mindMapModal && mindMapModal.parentElement !== host) host.append(mindMapModal);
    if (wordPop && wordPop.parentElement !== host) host.append(wordPop);
    if (sbSkipPill && sbSkipPill.parentElement !== host) host.append(sbSkipPill);
    placeButton();
    placeHud();
    placeCap();
    applyPanelSize();
    if (typeof placeLoopPop === "function") placeLoopPop();
    if (typeof placeShadowCard === "function" && shadowOn) placeShadowCard();
    setTimeout(() => { updateHud(); applyPanelSize(); if (typeof clampLoopPop === "function") clampLoopPop(); if (typeof placeShadowCard === "function" && shadowOn) placeShadowCard(); }, 250);
  });

  // ---------- Interfeys: ko'rsatish ----------
  function errBox(err) {
    if (err === "NO_KEY") {
      const d = el("div", "yta-err link", t("noKey"));
      d.onclick = () => chrome.runtime.sendMessage({ type: "open-options" });
      return d;
    }
    return el("div", "yta-err", err);
  }
  function hostOf(u) {
    try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
  }

  function chatNodes() {
    const wrap = el("div", "yta-chat");
    if (!chat.length && !pending.qa) {
      // Zamonaviy Video / Qo'shiq Hero kartochkasi
      const pc = pageContext();
      const vTitle = (videoMeta && videoMeta.title) || pc.title || t("qaEmpty");
      const hero = el("div", "yta-hero");
      const htop = el("div", "yta-herotop");
      const badge = el("span", "yta-herobadge");
      if (isMusicVid) {
        const eq = el("span", "yta-eq");
        eq.append(el("i"), el("i"), el("i"));
        badge.append(eq, el("span", null, t("heroSong")));
      } else {
        badge.append(icon("sparkles", 12), el("span", null, t("heroVideo")));
      }
      const srcPill = el("span", "yta-herosrc",
        subSource === "lrclib" ? "LRCLIB" : isAiSub ? "GEMINI AUDIO" : transcript && transcript.length ? t("heroSubOk") : t("heroSubNone")
      );
      htop.append(badge, srcPill);
      hero.append(htop, el("div", "yta-herotitle", vTitle));
      const hacts = el("div", "yta-heroacts");
      const mkHBtn = (cls, icoName, lbl, fn) => {
        const b = el("button", cls);
        b.append(icon(icoName, 13), el("span", null, lbl));
        b.onclick = fn;
        return b;
      };
      if (isMusicVid) {
        hacts.append(
          mkHBtn("yta-herobtn pri", "music", t("heroQuickLyrics"), () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); }),
          mkHBtn("yta-herobtn", "sparkles", t("anMusic"), () => { tab = "analyze"; tabIdx = 1; anMode = "music"; render(); runAnalyze(); })
        );
      } else {
        hacts.append(
          mkHBtn("yta-herobtn pri", "sparkles", t("heroQuickSum"), () => { tab = "summary"; tabIdx = 0; render(); runSummary(); }),
          mkHBtn("yta-herobtn", "search", t("tabAnalyze"), () => { tab = "analyze"; tabIdx = 1; render(); runAnalyze(); })
        );
        if (!transcript && transcriptError) {
          hacts.append(mkHBtn("yta-herobtn", "wand", t("genAiSub"), () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); }));
        }
      }
      hero.append(hacts);
      wrap.append(hero);

      // 2-ustunli (yoki Bento/Monochrome/Linear uslubiga mos) zamonaviy Prompt kartochkalari
      const chips = el("div", "yta-chips");
      ["q1", "q2", "q3", "q4"].forEach((k, n) => {
        const c = el("button", "yta-chipq");
        c.style.setProperty("--i", String(n));
        const chH = el("span", "yta-chhead");
        chH.append(el("span", "yta-chidx", String(n + 1).padStart(2, "0")), el("span", "yta-charr", "→"));
        c.append(chH, el("span", "yta-chtxt", t(k)));
        c.onclick = () => runQuestion(t(k));
        chips.append(c);
      });
      wrap.append(chips);

      // Gorizontal shaxsiy shablonlar + izohlar tasmasi
      const cpRow = el("div", "yta-cprow");
      const cCom = el("button", "yta-cppill");
      cCom.append(icon("comment", 12), el("span", null, t("qComments")));
      cCom.onclick = () => runQuestion(t("qComments"));
      cpRow.append(cCom);
      customPrompts.slice(0, 6).forEach((p) => {
        const b = el("button", "yta-cppill");
        b.append(icon("sparkles", 11), el("span", null, p.label));
        b.title = p.prompt;
        b.onclick = () => runQuestion(p.prompt);
        cpRow.append(b);
      });
      wrap.append(cpRow);
    }
    let lastBotIdx = -1;
    chat.forEach((m, i) => { if (m.role === "assistant") lastBotIdx = i; });
    chat.forEach((m, i) => {
      const enter = anim && i >= renderedLen && !m.noEnter ? " yta-enter" : "";
      if (m.role === "user") {
        const flip = !!sendFrom && i === chat.length - 1; // yuborilgan savol kiritish maydonidan uchib keladi
        const ub = el("div", "yta-bubble user" + (flip ? "" : enter));
        if (flip) ub.dataset.flip = "1";
        ub.append(el("div", "yta-utxt", m.content));
        if (!pending.qa) {
          const eb = el("button", "yta-uedit");
          eb.title = t("editMsg");
          eb.append(icon("pencil", 12));
          eb.onclick = (e) => {
            e.stopPropagation();
            if (ub.querySelector(".yta-edbox")) return;
            const ed = el("div", "yta-edbox");
            const inp = el("textarea", "yta-edin");
            inp.value = m.content;
            inp.rows = Math.min(5, Math.max(2, m.content.split("\n").length));
            const row = el("div", "yta-edrow");
            const okB = el("button", "yta-edok", t("saveSend"));
            const cancelB = el("button", "yta-edno", t("obCancel"));
            const commit = () => {
              const nq = inp.value.trim();
              if (!nq) return;
              chat = chat.slice(0, i);
              renderedLen = chat.length;
              saveChat(getVideoId());
              runQuestion(nq);
            };
            okB.onclick = commit;
            cancelB.onclick = () => render();
            inp.onkeydown = (ev) => {
              ev.stopPropagation();
              if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); commit(); }
              else if (ev.key === "Escape") render();
            };
            row.append(cancelB, okB);
            ed.append(inp, row);
            ub.replaceChildren(ed);
            inp.focus();
          };
          ub.append(eb);
        }
        wrap.append(ub);
      } else if (m.role === "assistant") {
        const b = el("div", "yta-bubble bot" + enter);
        renderRich(b, m.content);
        if (m.sources && m.sources.length) {
          const src = el("div", "yta-src");
          src.append(el("span", null, t("sources") + ": "));
          m.sources.forEach((s) => {
            const a = el("a", null, s.title || hostOf(s.uri));
            a.href = s.uri;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            src.append(a);
          });
          b.append(src);
        }
        const act = el("div", "yta-actrow");
        if (m.model || m.vision || m.nativeVideo || m.tok) {
          const vTag = (m.nativeVideo ? "🎥 " : "") + (m.vision ? (m.visionCount > 1 ? `👁×${m.visionCount} ` : "👁 ") : "");
          const tTag = m.tok ? ` · ${fmtTok(m.tok)} ${t("tokShort")}` : "";
          act.append(el("span", "yta-modeltag", vTag + (m.model || "") + tTag));
        }
        const ttsKey = `qa:${i}`;
        const ttsB = el("button", "yta-copy yta-tts" + (ttsActiveKey === ttsKey ? " on" : ""));
        ttsB.dataset.k = ttsKey;
        ttsB.title = ttsActiveKey === ttsKey ? t("ttsStop") : t("ttsPlay");
        ttsB.append(icon("volume", 13));
        ttsB.onclick = (e) => { e.stopPropagation(); toggleTts(ttsKey, m.content); };
        const bmB = el("button", "yta-copy");
        bmB.title = t("bmAdd");
        bmB.append(icon("bookmark", 13));
        bmB.onclick = (e) => { e.stopPropagation(); addBookmark("", m.content); };
        act.append(ttsB, bmB);
        if (i === lastBotIdx && !pending.qa) {
          const rg = el("button", "yta-copy");
          rg.title = t("regenMsg");
          rg.append(icon("repeat", 13));
          rg.onclick = (e) => {
            e.stopPropagation();
            const prevUser = chat.slice(0, i).reverse().find((x) => x.role === "user");
            if (!prevUser) return;
            const prevIdx = chat.lastIndexOf(prevUser);
            chat = chat.slice(0, prevIdx);
            renderedLen = chat.length;
            saveChat(getVideoId());
            runQuestion(prevUser.content);
          };
          act.append(rg);
        }
        act.append(copyBtn(() => m.content));
        b.append(act);
        if (i === lastBotIdx && !pending.qa) {
          const refRow = el("div", "yta-refrow");
          const mkRef = (lbl, fn) => {
            const rb = el("button", "yta-refchip", lbl);
            rb.type = "button";
            rb.onclick = (e) => { e.stopPropagation(); fn(); };
            return rb;
          };
          refRow.append(
            mkRef(t("refDeep"), () => runQuestion(t("refDeepP"))),
            mkRef(t("refShort"), () => runQuestion(t("refShortP"))),
            mkRef(t("refTable"), () => runQuestion(t("refTableP"))),
            mkRef(t("refOther"), () => {
              const prevUser = chat.slice(0, i).reverse().find((x) => x.role === "user");
              if (!prevUser) return;
              const prevIdx = chat.lastIndexOf(prevUser);
              chat = chat.slice(0, prevIdx);
              renderedLen = chat.length;
              saveChat(getVideoId());
              runQuestion(prevUser.content, { excludeModels: m.model ? [m.model] : [] });
            })
          );
          b.append(refRow);
        }
        wrap.append(b);
        if (i === lastBotIdx && !pending.qa && m.followups && m.followups.length) {
          const fw = el("div", "yta-followups");
          m.followups.forEach((fq) => {
            const fb = el("button", "yta-fchip", fq);
            fb.onclick = () => runQuestion(fq);
            fw.append(fb);
          });
          wrap.append(fw);
        }
      } else {
        const eb = errBox(m.content);
        if (m.retry && m.content !== "NO_KEY") {
          const rb = el("button", "yta-retry", t("trRetry"));
          rb.onclick = () => {
            chat = chat.filter((x) => x !== m && x !== m.retryOf);
            renderedLen = chat.length;
            runQuestion(m.retry);
          };
          eb.append(rb);
          if (m.isQuota) {
            const cdBtn = el("button", "yta-retry", t("resetCdBtn"));
            cdBtn.onclick = async () => {
              await chrome.runtime.sendMessage({ v: 2, op: "ai.resetCooldowns" }).catch(() => {});
              chat = chat.filter((x) => x !== m && x !== m.retryOf);
              renderedLen = chat.length;
              runQuestion(m.retry);
            };
            const optBtn = el("button", "yta-retry", t("sKey"));
            optBtn.onclick = () => chrome.runtime.sendMessage({ type: "open-options" });
            eb.append(cdBtn, optBtn);
          }
        }
        if (anim && i >= renderedLen) eb.classList.add("yta-enter");
        wrap.append(eb);
      }
    });
    if (pending.qa) {
      const b = el("div", "yta-bubble bot stream" + (anim && !waitShown ? " yta-enter" : ""));
      waitShown = true;
      if (fixing) b.dataset.fix = t("waitFix");
      if (streamText) {
        paintLive(b, stripFollowups(streamText));
      } else if (qaStage === "analysis") {
        const extra = analysisProg && analysisProg.n > 1 ? ` (${analysisProg.i}/${analysisProg.n})` : "";
        b.append(waitEl("waitAnalysis", pending.qa, extra));
      } else b.append(waitEl("waitAnswer", pending.qa));
      wrap.append(b);
    }
    renderedLen = chat.length;
    return wrap;
  }

  // ---------- Boshqaruv elementlari: bir marta quriladi, holat joyida yangilanadi (sync) ----------
  function segCtl(items, getCur, onPick) {
    const box = el("div", "yta-seg");
    const btns = items.map(({ value, label, ico, title: tt, style: st }) => {
      const b = el("button");
      if (ico) b.append(icon(ico, 17));
      else b.textContent = label;
      if (tt) b.title = tt;
      if (st) b.setAttribute("style", st);
      b.onclick = () => onPick(value);
      box.append(b);
      return [value, b];
    });
    const place = thumbify(box);
    const sync = (instant) => {
      const cur = getCur();
      btns.forEach(([v, b]) => b.classList.toggle("on", v === cur));
      place(instant);
    };
    return { node: box, sync };
  }
  // 8 ta tayyor rang + 9-chi: o'zingiz tanlaydigan rang
  function paletteCtl(list, getCur, onPick) {
    const wrap = el("div", "yta-swatches");
    const ids = Object.keys(list);
    const sws = ids.map((id) => {
      const b2 = el("button", "yta-sw");
      b2.style.background = list[id];
      b2.title = id;
      b2.onclick = () => onPick(id, false);
      wrap.append(b2);
      return [id, b2];
    });
    const custom = el("label", "yta-sw custom");
    custom.title = t("customColor");
    const inp = el("input");
    inp.type = "color";
    inp.value = "#888888";
    inp.oninput = () => { custom.style.background = inp.value; onPick(inp.value, true); };
    inp.onchange = () => onPick(inp.value, false);
    custom.append(inp);
    wrap.append(custom);
    const sync = () => {
      const cur = getCur();
      const isCustom = !!cur && !ids.includes(cur);
      sws.forEach(([id, b2]) => b2.classList.toggle("on", cur === id));
      custom.classList.toggle("on", isCustom);
      if (isCustom && isHex(cur)) { custom.style.background = cur; inp.value = cur; }
      else if (!isCustom) custom.style.background = "";
    };
    return { node: wrap, sync };
  }
  function switchCtl(getV, onToggle) {
    const sw = el("button", "yta-switch");
    sw.setAttribute("role", "switch");
    sw.append(el("span", "yta-knob"));
    sw.onclick = onToggle;
    const sync = () => {
      const v = getV();
      sw.classList.toggle("on", v);
      sw.setAttribute("aria-checked", String(v));
    };
    return { node: sw, sync };
  }
  function rangeCtl({ min, max, step, get, set, commit, show }) {
    const row = el("div", "yta-range");
    const rng = el("input");
    rng.type = "range"; rng.min = String(min); rng.max = String(max); rng.step = String(step);
    const val = el("span", "yta-rv");
    const paint = (v) => rng.style.setProperty("--p", ((v - min) / (max - min)) * 100 + "%");
    rng.oninput = () => { const v = Number(rng.value); set(v); val.textContent = show(v); paint(v); };
    rng.onchange = commit;
    row.append(rng, val);
    const sync = () => {
      const v = get();
      if (document.activeElement !== rng) rng.value = String(v);
      val.textContent = show(v);
      paint(v);
    };
    return { node: row, sync };
  }
  function section(label) {
    const s = el("div", "yta-sec");
    if (label) s.append(el("div", "yta-sl", label));
    return s;
  }

  function buildSettings() {
    const ctls = [];
    const root = el("div", "yta-settings");
    let idx = 0;
    const add = (c) => { ctls.push(c); return c.node; };
    const syncAll = (instant) => ctls.forEach((c) => c.sync(instant));
    // Sozlamalar bo'limlarga (akkordeon) ajratilgan: ixcham kartochka, bosilganda silliq kengayadi
    const groups = [];
    let gIdx = 0;
    const grp = (id, titleKey, ico, summary) => {
      const g = el("div", "yta-grp");
      g.style.setProperty("--gi", String(gIdx++));
      const h = el("button", "yta-grph");
      h.setAttribute("aria-expanded", "false");
      const ic = el("span", "yta-gico");
      ic.append(icon(ico, 18));
      const tx = el("span", "yta-gtx");
      const ss = el("span", "yta-gs");
      tx.append(el("span", "yta-gt", t(titleKey)), ss);
      const ch = el("span", "yta-gch");
      ch.append(icon("chev", 18));
      h.append(ic, tx, ch);
      const bodyEl = el("div", "yta-gbody");
      const gin = el("div", "yta-gin");
      const pad = el("div", "yta-gpad");
      gin.append(pad);
      bodyEl.append(gin);
      g.append(h, bodyEl);
      root.append(g);
      let n = 0;
      const api = {
        id, el: g, h, bodyEl,
        add: (label, nodes) => {
          const s2 = section(label);
          s2.style.setProperty("--i", String(Math.min(n++, 10)));
          s2.append(...nodes);
          pad.append(s2);
          return s2;
        },
      };
      h.onclick = () => openGroup(settingsOpen === id ? "" : id, true);
      add({ node: ss, sync: () => { ss.textContent = summary(); } });
      groups.push(api);
      return api;
    };
    const openGroup = (id, scroll) => {
      settingsOpen = id;
      groups.forEach((g) => {
        const o = g.id === id;
        g.el.classList.toggle("open", o);
        g.h.setAttribute("aria-expanded", String(o));
        g.bodyEl.inert = !o;
      });
      if (id && scroll) {
        const g = groups.find((x) => x.id === id);
        const top = id === "ui" ? 0 : Math.max(0, g.el.offsetTop - 10);
        setTimeout(() => sheetBody.scrollTo({ top, behavior: anim ? "smooth" : "auto" }), 40);
      }
    };
    let cur = null;
    const sec = (label, ...nodes) => cur.add(label, nodes);
    const subLabel = (txt) => el("div", "yta-sl sub", txt);
    const hintRow = (text, ctl) => {
      const r = el("div", "yta-srow");
      r.append(el("span", "yta-hint", text), add(ctl));
      return r;
    };

    const cornerLabel = (c) => ({ tl: t("pTL"), tr: t("pTR"), bl: t("pBL"), br: t("pBR") }[c] || c.toUpperCase());
    const G = {
      ui: grp("ui", "gUi", "layout", () => `${STYLE_LABEL[uiStyle]} · ${effTheme() === "dark" ? t("darkT") : t("lightT")}`),
      btn: grp("btn", "gBtn", "pointer", () => `${placement === "classic" ? t("placeClassic") : cornerLabel(placement)} · ${iconSize}px`),
      bot: grp("bot", "gBot", "chat", () => `${t("m_" + answerMode)} · ${useSearch ? t("sumSearchOn") : t("sumSearchOff")}`),
      vid: grp("vid", "gVid", "gauge", () => (hudOn ? { full: t("hmFull"), mini: t("hmMini"), pill: t("hmPill") }[hudMode] : t("sumOff"))),
      sub: grp("sub", "gSub", "cc", () => {
        if (capMode === "off") return t("sumOff") + (keys.sub ? ` · ${fmtKey(keys.sub)}` : "");
        const ml = { orig: t("capOrig"), tr: t("capTr"), bi: t("capBi"), karaoke: t("capKaraoke") }[capMode] || capMode;
        return `${effectiveCapLang().toUpperCase()} · ${ml} · ${capFs}px`;
      }),
      glow: grp("glow", "sGlow", "sparkles", () => (!glowOn ? t("sumOff") : glowMode === "static" ? t("gStatic") : `${t("gDynamic")} · ${t(GLOW_STYLES.find(([k]) => k === glowStyle)[1])}`)),
      anim: grp("anim", "sAnim", "zap", () => ({ off: t("animOff"), soft: t("animSoft"), full: t("animFull") }[anim ? animLevel : "off"])),
      upd: grp("upd", "sUpdate", "download", () => (
        updateState.info && updateState.info.hasUpdate
          ? `${t("updAuto")}: v${updateState.info.latest}`
          : `v${VERSION}${updateState.info && updateState.info.ok ? " · " + t("updShortOk") : ""}`
      )),
    };
    cur = G.ui;
    // Ixcham yuqori qator: Rejim (kun/tun) + Til yonma-yon (15-uslub galereyasi darhol ko'rinishi uchun!)
    const uiTopBar = el("div", "yta-uibartop");
    const modeCol = el("div", "yta-uicol");
    modeCol.append(el("div", "yta-sl", t("sMode")), add(segCtl(
      [{ value: "light", ico: "sun", title: t("lightT") }, { value: "dark", ico: "moon", title: t("darkT") }],
      effTheme,
      (v) => { theme = v; save({ theme }); pulseTheme(); applyTheme(); syncAll(); }
    )));
    const langCol = el("div", "yta-uicol");
    langCol.append(el("div", "yta-sl", t("sLang")), add(segCtl(
      LANGS.map((l) => ({ value: l, label: l.toUpperCase() })),
      () => lang,
      async (v) => {
        lang = v;
        save({ uiLang: lang });
        await loadCached();
        rebuildSettings();
        render();
      }
    )));
    uiTopBar.append(modeCol, langCol);
    sec("", uiTopBar);
    // Ko'rinish uslubi: 15 ta DiagnoComp uslubi galereyasi (miniatyura, Preview -> Qo'llash / Bekor / Standart)
    const galGrid = el("div", "yta-galgrid");
    galGrid.setAttribute("role", "radiogroup");
    galGrid.setAttribute("aria-label", t("sStyle"));
    const galCards = PRESET_API.PRESET_CATALOG.map((preset, idx) => {
      const card = el("button", "yta-gcard");
      card.type = "button";
      card.dataset.preset = preset.id;
      card.setAttribute("role", "radio");
      const mini = PRESET_API.renderPresetMiniPreview(preset);
      const thumbWrap = el("div", "yta-gthumb");
      const badge = el("span", "yta-gbadge", t("galActive"));
      badge.style.display = "none";
      thumbWrap.append(mini, badge);
      if (preset.badge) thumbWrap.append(el("span", "yta-gtag", preset.badge));
      const gh = el("div", "yta-ghead");
      gh.append(el("span", "yta-gcode", preset.code), el("span", "yta-gname", preset.name));
      const gd = el("div", "yta-gdesc", (preset.desc && preset.desc[lang]) || preset.desc.en || "");
      card.append(thumbWrap, gh, gd);
      card.onclick = () => previewStyle(preset.id);
      card.onkeydown = (ev) => {
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
          ev.preventDefault();
          const nxt = galCards[(idx + 1) % galCards.length][1];
          nxt.focus();
        } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
          ev.preventDefault();
          const prv = galCards[(idx - 1 + galCards.length) % galCards.length][1];
          prv.focus();
        } else if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          previewStyle(preset.id);
        }
      };
      galGrid.append(card);
      return [preset.id, card, badge];
    });
    const galResetBtn = el("button", "yta-wide", t("galReset"));
    galResetBtn.onclick = () => resetAppearance();
    sec(
      t("sStyle"),
      el("div", "yta-hint yta-pad", t("galHint")),
      add({
        node: galGrid,
        sync: () => {
          const eff = effectiveStyleId();
          galCards.forEach(([id, card, badge]) => {
            const isCommitted = id === uiStyle;
            const isPrev = !!previewStyleId && id === previewStyleId;
            card.classList.toggle("active", id === eff);
            card.classList.toggle("previewing", isPrev && !isCommitted);
            card.setAttribute("aria-checked", String(id === eff));
            badge.style.display = isCommitted ? "" : "none";
          });
          syncPreviewBar();
        },
      }),
      subLabel(t("sEffects")),
      add(segCtl(
        [{ value: "auto", label: t("effAuto") }, { value: "reduced", label: t("effReduced") }],
        () => effectsMode,
        (v) => { effectsMode = v; save({ effectsMode, appearance: { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode } }); applyTheme(); syncAll(); }
      )),
      subLabel(t("sMotion")),
      add(segCtl(
        [{ value: "system", label: t("motSys") }, { value: "reduced", label: t("motReduced") }],
        () => motionMode,
        (v) => { motionMode = v; save({ motionMode, appearance: { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode } }); applyTheme(); syncAll(); }
      )),
      galResetBtn
    );
    // Tugmalar rangi (Uslubning asl rangi yoki maxsus rang)
    const accAuto = el("button", "yta-fontb yta-auto", t("accentPreset"));
    accAuto.onclick = () => { accent = "preset"; save({ accent }); applyTheme(); syncAll(); };
    const accWrap = el("div", "yta-colwrap");
    accWrap.append(accAuto, add(paletteCtl(ACCENTS, () => (accent === "preset" ? "" : accent), (v, live) => {
      accent = v; applyTheme();
      if (!live) { save({ accent }); syncAll(); }
    })));
    add({ node: accWrap, sync: () => accAuto.classList.toggle("on", !accent || accent === "preset") });
    sec(t("sAccent"), accWrap);
    cur = G.btn;
    sec(t("sIcon"), add(paletteCtl(ICON_COLORS, () => iconColor, (v, live) => {
      iconColor = v; applyTheme();
      if (!live) { save({ iconColor }); syncAll(); }
    })));
    // Shrift turi
    cur = G.ui;
    const fgrid = el("div", "yta-fonts");
    const fbtns = Object.entries(FONTS).map(([k, f]) => {
      const b2 = el("button", "yta-fontb", f.label);
      b2.style.fontFamily = f.stack;
      b2.onclick = () => { fontFamily = k; save({ fontFamily }); applyTheme(); syncAll(); };
      fgrid.append(b2);
      return [k, b2];
    });
    const fhint = el("div", "yta-hint yta-pad");
    sec(
      t("sFontFam"),
      add({ node: fgrid, sync: () => fbtns.forEach(([k, b2]) => b2.classList.toggle("on", fontFamily === k)) }),
      add({
        node: fhint,
        sync: () => {
          fhint.style.display = FONTS[fontFamily].web ? "" : "none";
          fhint.textContent = fontFail ? t("fontNoLoad") : t("fontCyr");
        },
      })
    );
    // Matn o'lchami
    sec(t("sFont"), add(segCtl(
      [
        { value: "s", label: "A", style: "font-size:12px" },
        { value: "m", label: "A", style: "font-size:15px" },
        { value: "l", label: "A", style: "font-size:19px" },
      ],
      () => fontSize,
      (v) => { fontSize = v; save({ fontSize }); applyTheme(); syncAll(); }
    )));
    // Interfeys o'lchami (Avto ekranga moslash + tezkor andozalar + joriy ekranga chegaralangan slayderlar)
    const pPresets = el("div", "yta-sizepresets");
    const szItems = [
      { key: "szAuto", w: 0, h: 0 },
      { key: "szCompact", w: 420, h: 620 },
      { key: "szMedium", w: 560, h: 700 },
      { key: "szWide", w: 840, h: 780 },
      { key: "szLarge", w: 1160, h: 860 },
    ];
    const szBtns = szItems.map((it) => {
      const b2 = el("button", null, t(it.key));
      b2.type = "button";
      b2.onclick = () => {
        if (!it.w) { resetPanelAutoFit(true); syncAll(); return; }
        const b = getPanelBounds();
        panelW = clamp(it.w, b.minW, b.maxW);
        panelH = clamp(it.h, b.minH, b.maxH);
        panelScreen = { vw: b.vw, vh: b.vh };
        applyPanelSize();
        save({ panelW, panelH, panelScreen });
        syncAll();
      };
      pPresets.append(b2);
      return [it, b2];
    });
    add({
      node: pPresets,
      sync: () => {
        const eff = getEffectivePanelSize();
        szBtns.forEach(([it, b2]) =>
          b2.classList.toggle("on", it.w === 0 ? (!panelW && !panelH && !panelPos) : (!!panelW && Math.abs(eff.w - Math.min(it.w, eff.b.maxW)) <= 20))
        );
      },
    });
    const curB = getPanelBounds();
    const wRange = rangeCtl({
      min: curB.minW, max: curB.maxW, step: 10, get: () => getEffectivePanelSize().w,
      set: (v) => { const b = getPanelBounds(); panelW = clamp(v, b.minW, b.maxW); panelScreen = { vw: b.vw, vh: b.vh }; applyPanelSize(); },
      commit: () => save({ panelW, panelScreen }), show: (v) => v + "px",
    });
    const hRange = rangeCtl({
      min: curB.minH, max: curB.maxH, step: 10, get: () => getEffectivePanelSize().h,
      set: (v) => { const b = getPanelBounds(); panelH = clamp(v, b.minH, b.maxH); panelScreen = { vw: b.vw, vh: b.vh }; applyPanelSize(); },
      commit: () => save({ panelH, panelScreen }), show: (v) => v + "px",
    });
    const syncRangeBounds = (ctl, isW) => {
      const origSync = ctl.sync;
      ctl.sync = (inst) => {
        const b = getPanelBounds();
        const inp = ctl.node.querySelector('input[type="range"]');
        if (inp) { inp.min = String(isW ? b.minW : b.minH); inp.max = String(isW ? b.maxW : b.maxH); }
        origSync(inst);
      };
      return ctl;
    };
    const pResetBtn = el("button", "yta-wide", t("pReset"));
    pResetBtn.onclick = () => { resetPanelAutoFit(true); syncAll(); };
    sec(
      t("sPanel"),
      pPresets,
      subLabel(t("pW")),
      add(syncRangeBounds(wRange, true)),
      subLabel(t("pH")),
      add(syncRangeBounds(hRange, false)),
      pResetBtn
    );
    // To'liq zaxira nusxa (Backup v2: Sozlamalar + Saqlangan looplar + Belgilar + Kutubxona, kalitlarsiz)
    const bkStats = el("div", "yta-bkstats");
    const syncBkStats = () => {
      bkStats.replaceChildren();
      const st = BACKUP_API
        ? BACKUP_API.countStats({ settings: curVals(), savedLoops, bookmarks, videoIndex, pinnedVideos, vocab, studyStats })
        : { settingsCount: KEYS.length, loopsCount: 0, bookmarksCount: 0, videosCount: 0, vocabCount: vocab.length };
      [
        `${t("bkStatSet")}: ${st.settingsCount}`,
        `${t("bkStatLoop")}: ${st.loopsCount}`,
        `${t("bkStatBm")}: ${st.bookmarksCount}`,
        `${t("bkStatLib")}: ${st.videosCount}`,
        `${t("bkStatVocab")}: ${st.vocabCount || 0}`,
      ].forEach((txt) => bkStats.append(el("span", "yta-bkpill", txt)));
    };
    const bkModeCtl = segCtl(
      [
        { value: "merge", label: t("bkMerge") },
        { value: "replace", label: t("bkReplace") },
      ],
      () => backupImportMode,
      (v) => { backupImportMode = v; bkModeCtl.sync(); }
    );
    const bkRow = el("div", "yta-bkrow");
    const expCfgBtn = el("button", "yta-wide", t("exportCfg"));
    expCfgBtn.onclick = () => {
      const payload = BACKUP_API
        ? BACKUP_API.buildBackupPayload({
            version: VERSION,
            settings: curVals(),
            savedLoops,
            bookmarks,
            videoIndex,
            pinnedVideos,
            vocab,
            studyStats,
          })
        : { _yta: "backup", formatVersion: 2, version: VERSION, settings: curVals(), savedLoops, library: { bookmarks, videoIndex, pinnedVideos, vocab, studyStats } };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `yt-assistant-backup-v${VERSION}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      showToast(t("cfgExported"), "fwd");
    };
    const impIn = document.createElement("input");
    impIn.type = "file"; impIn.accept = "application/json,.json"; impIn.hidden = true;
    impIn.onchange = async () => {
      const f = impIn.files && impIn.files[0];
      impIn.value = "";
      if (!f) return;
      try {
        const raw = await f.text();
        if (BACKUP_API) {
          const parsed = BACKUP_API.parseAndValidateBackup(raw, KEYS);
          const merged = BACKUP_API.mergeBackupData(
            { savedLoops, bookmarks, videoIndex, pinnedVideos, vocab, studyStats, customPrompts, chSpeeds, audioChModes },
            parsed,
            backupImportMode
          );
          savedLoops = merged.savedLoops;
          bookmarks = merged.bookmarks;
          videoIndex = merged.videoIndex;
          pinnedVideos = merged.pinnedVideos;
          vocab = merged.vocab || vocab;
          studyStats = merged.studyStats || studyStats;
          await chrome.storage.local.set({ ...merged.storagePatch, _ytaLocalUpdatedAt: Date.now() });
          writeSettingsMirror(merged.settings || merged.storagePatch);
          applySettings(merged.settings);
          applyPersistedAudioMode();
          rebuildSettings();
          if (loopPopOpen) renderLoopPop();
          render();
          const st = merged.stats;
          showToast(`${t("cfgImported")} (${st.settingsCount} · ${st.loopsCount} · ${st.bookmarksCount})`, "fwd");
        } else {
          const parsed = JSON.parse(raw);
          const src = parsed && typeof parsed.settings === "object" ? parsed.settings : parsed;
          if (!src || typeof src !== "object" || Array.isArray(src)) throw new Error("bad");
          const clean = {};
          KEYS.forEach((k) => { if (k in src) clean[k] = src[k]; });
          await chrome.storage.local.set(clean);
          writeSettingsMirror(clean);
          applySettings(clean);
          rebuildSettings();
          render();
          showToast(t("cfgImported"), "fwd");
        }
      } catch (_) {
        showToast(t("cfgBad"), "back");
      }
    };
    const impCfgBtn = el("button", "yta-wide", t("importCfg"));
    impCfgBtn.onclick = () => impIn.click();
    bkRow.append(expCfgBtn, impCfgBtn, impIn);
    add({ node: bkStats, sync: syncBkStats });
    sec(t("sBackup"), bkStats, add(bkModeCtl), bkRow, el("div", "yta-hint yta-pad", t("bkHint")));
    // Animatsiyalar (hammasi bitta kalit bilan)
    cur = G.anim;
    sec(
      "",
      add(segCtl(
        [{ value: "off", label: t("animOff") }, { value: "soft", label: t("animSoft") }, { value: "full", label: t("animFull") }],
        () => (anim ? animLevel : "off"),
        (v) => { animLevel = v; anim = v !== "off"; save({ animLevel, anim }); applyTheme(); syncAll(); }
      )),
      el("div", "yta-hint yta-pad", t("sAnimHint"))
    );

    // Podsvetka
    cur = G.glow;
    const glowSub = el("div", "yta-subbox");
    const gchips = el("div", "yta-chipgrid");
    const gbtns = GLOW_STYLES.map(([k, key]) => {
      const b2 = el("button", "yta-fontb", t(key));
      b2.onclick = () => { glowStyle = k; save({ glowStyle }); applyGlow(); syncAll(); };
      gchips.append(b2);
      return [k, b2];
    });
    const dynIn = el("div");
    dynIn.append(subLabel(t("gStyle")), gchips);
    const dynBox = el("div", "yta-collapse");
    dynBox.append(dynIn);
    add({ node: gchips, sync: () => gbtns.forEach(([k, b2]) => b2.classList.toggle("on", glowStyle === k)) });
    add({ node: dynBox, sync: () => dynBox.classList.toggle("shut", glowMode !== "dynamic") });
    glowSub.append(
      add(segCtl(
        [{ value: "dynamic", label: t("gDynamic") }, { value: "static", label: t("gStatic") }],
        () => glowMode,
        (v) => { glowMode = v; save({ glowMode }); applyGlow(); syncAll(); }
      )),
      el("div", "yta-hint yta-pad", t("gDynHint")),
      dynBox,
      subLabel(t("gColor")),
      add(paletteCtl(GLOW_COLORS, () => glowColor, (v, live) => {
        glowColor = v; applyGlow();
        if (!live) { save({ glowColor }); syncAll(); }
      })),
      subLabel(t("gLevel")),
      add(rangeCtl({
        min: 10, max: 100, step: 5, get: () => glowLevel,
        set: (v) => { glowLevel = v; applyGlow(); }, commit: () => save({ glowLevel }), show: (v) => v + "%",
      }))
    );
    add({ node: glowSub, sync: () => glowSub.classList.toggle("off", !glowOn) });
    sec("", hintRow(t("glowHint"), switchCtl(() => glowOn, () => { glowOn = !glowOn; save({ glowOn }); applyGlow(); syncAll(); })), glowSub);

    // Video tezligi va tugmalar
    cur = G.vid;
    const keyCtl = (name) => {
      const wrap = el("div", "yta-keywrap");
      const kb = el("button", "yta-keycap");
      const clr = el("button", "yta-keyclear");
      clr.append(icon("x", 12));
      clr.title = t("keyClear");
      kb.onclick = () => (capturing === name ? endCapture() : startCapture(name));
      clr.onclick = () => { keys[name] = null; save({ keys }); if (capturing === name) capturing = null; syncAll(); updateHud(); };
      wrap.append(kb, clr);
      const sync = () => {
        const on = capturing === name, b = keys[name];
        kb.classList.toggle("capturing", on);
        kb.classList.toggle("empty", !b && !on);
        kb.textContent = on ? t("keyPress") : b ? fmtKey(b) : t("keyNone");
        clr.style.display = b && !on ? "" : "none";
      };
      return { node: wrap, sync };
    };
    const krow = (labelKey, name, valueCtl) => {
      const r = el("div", "yta-krow");
      r.append(el("span", "yta-klabel", t(labelKey)));
      const rc = el("div", "yta-kctl");
      if (valueCtl) rc.append(add(valueCtl));
      rc.append(add(keyCtl(name)));
      r.append(rc);
      return r;
    };
    const kbox = el("div", "yta-keys");
    kbox.append(
      krow("spUp", "up", numField(() => spdStep, (v) => { spdStep = v; save({ spdStep }); }, { min: 0.01, max: 2, step: 0.01 })),
      krow("spDown", "down"),
      krow("spPreset", "preset", numField(() => spdPreset, (v) => { spdPreset = v; save({ spdPreset }); }, { min: 0.1, max: 16, step: 0.05, unit: "×" })),
      krow("spNormal", "normal"),
      krow("spFwd", "fwd", numField(() => skipFwd, (v) => { skipFwd = v; save({ skipFwd }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })),
      krow("spBack", "back", numField(() => skipBack, (v) => { skipBack = v; save({ skipBack }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })),
      krow("spLoop", "loop"),
      krow("spLoopFull", "loopFull"),
      krow("spLoopMenu", "loopMenu")
    );
    sec(
      t("spPanel"),
      hintRow(t("spHud"), switchCtl(() => hudOn, () => { hudOn = !hudOn; save({ hudOn }); updateHud(); syncAll(); })),
      el("div", "yta-hint yta-pad", t("spHudHint")),
      subLabel(t("chSpeed")),
      hintRow(t("chSpeedHint"), switchCtl(() => chSpeedOn, () => { chSpeedOn = !chSpeedOn; save({ chSpeedOn }); syncAll(); })),
      subLabel(t("sSponsor")),
      hintRow(t("sbHint"), switchCtl(() => sbOn, () => { sbOn = !sbOn; save({ sbOn }); if (sbOn) loadSponsorBlock(getVideoId()); else clearSbMarkers(); syncAll(); })),
      hintRow(t("sbAuto"), switchCtl(() => sbAuto, () => { sbAuto = !sbAuto; save({ sbAuto }); syncAll(); })),
      (() => {
        const cats = [["sponsor", "sbSponsor"], ["selfpromo", "sbSelfpromo"], ["intro", "sbIntro"], ["outro", "sbOutro"], ["interaction", "sbInteraction"]];
        const cg = el("div", "yta-chipgrid");
        const cbs = cats.map(([cid, lkey]) => {
          const b2 = el("button", "yta-fontb", t(lkey));
          b2.onclick = () => {
            if (sbCats.includes(cid)) sbCats = sbCats.filter((x) => x !== cid);
            else sbCats = [...sbCats, cid];
            save({ sbCats });
            if (sbOn) loadSponsorBlock(getVideoId());
            syncAll();
          };
          cg.append(b2);
          return [cid, b2];
        });
        add({ node: cg, sync: () => cbs.forEach(([cid, b2]) => b2.classList.toggle("on", sbCats.includes(cid))) });
        return cg;
      })()
    );
    // Tablo ko'rinishi
    const hmode = add(segCtl(
      [{ value: "full", label: t("hmFull") }, { value: "mini", label: t("hmMini") }, { value: "pill", label: t("hmPill") }],
      () => hudMode,
      (v) => { hudMode = v; save({ hudMode }); updateHud(); syncAll(); }
    ));
    const hsGrid = el("div", "yta-chipgrid");
    const hsBtns = HUD_STYLES.map(([k, key]) => {
      const b2 = el("button", "yta-fontb", t(key));
      b2.onclick = () => { hudStyle = k; save({ hudStyle }); updateHud(); syncAll(); };
      hsGrid.append(b2);
      return [k, b2];
    });
    add({ node: hsGrid, sync: () => hsBtns.forEach(([k, b2]) => b2.classList.toggle("on", hudStyle === k)) });
    const hfGrid = el("div", "yta-fonts");
    const hfBtns = [["", t("spFontDef"), null], ...Object.entries(FONTS).map(([k, f]) => [k, f.label, f.stack])].map(([k, label, stack]) => {
      const b2 = el("button", "yta-fontb", label);
      if (stack) b2.style.fontFamily = stack;
      b2.onclick = () => { hudFont = k; save({ hudFont }); updateHud(); syncAll(); };
      hfGrid.append(b2);
      return [k, b2];
    });
    add({ node: hfGrid, sync: () => hfBtns.forEach(([k, b2]) => b2.classList.toggle("on", hudFont === k)) });
    sec(
      t("spLook"),
      hmode,
      el("div", "yta-sl sub", t("hsGlass") + " / " + t("hsLight") + " / " + t("hsNeon")),
      hsGrid,
      subLabel(t("spSize")),
      add(rangeCtl({
        min: 60, max: 240, step: 5, get: () => Math.round(hudScale * 100),
        set: (v) => { hudScale = v / 100; applyHudLook(); }, commit: () => save({ hudScale }), show: (v) => v + "%",
      })),
      subLabel(t("spFs")),
      add(rangeCtl({
        min: 14, max: 80, step: 1, get: () => hudFs,
        set: (v) => { hudFs = v; applyHudLook(); }, commit: () => save({ hudFs }), show: (v) => v + "px",
      })),
      subLabel(t("spFont")),
      hfGrid,
      subLabel(t("spXs")),
      add(segCtl([{ value: "×", label: "×" }, { value: "x", label: "x" }], () => hudXSign, (v) => { hudXSign = v; save({ hudXSign }); updateHud(); syncAll(); })),
      subLabel(t("spDec")),
      add(segCtl([{ value: ".", label: "1.25" }, { value: ",", label: "1,25" }], () => hudDec, (v) => { hudDec = v; save({ hudDec }); updateHud(); syncAll(); }))
    );

    // Panel joylashuvi (video ichida) va rangi
    const posBox = el("div", "yta-place short");
    const posBtns = HUD_CORNERS.map((a) => {
      const b2 = el("button", "yta-pp " + a);
      b2.title = cornerLabel(a);
      b2.onclick = () => { hudPos = hudPresetPos(a); save({ hudPos }); applyHudPos(); syncAll(); };
      posBox.append(b2);
      return [a, b2];
    });
    add({ node: posBox, sync: () => posBtns.forEach(([a, b2]) => b2.classList.toggle("on", !!hudPos && hudPos.a === a && hudPos.x === 14 && hudPos.y === hudPresetPos(a).y)) });
    const posReset = el("button", "yta-wide", t("spPosReset"));
    posReset.onclick = () => { hudPos = null; save({ hudPos: null }); applyHudPos(); syncAll(); };
    sec(t("spPos"), el("div", "yta-hint yta-pad", t("spPosHint")), posBox, posReset);
    const colAuto = el("button", "yta-fontb yta-auto", t("spColorAuto"));
    colAuto.onclick = () => { hudColor = ""; save({ hudColor }); updateHud(); syncAll(); };
    const colWrap = el("div", "yta-colwrap");
    colWrap.append(colAuto, add(paletteCtl(ACCENTS, () => hudColor, (v, live) => {
      hudColor = v; updateHud();
      if (!live) { save({ hudColor }); syncAll(); }
    })));
    add({ node: colWrap, sync: () => colAuto.classList.toggle("on", !hudColor) });
    sec(t("spColor"), colWrap);
    sec(t("spKeys"), kbox, el("div", "yta-hint yta-pad", t("keyHint")));

    // Alohida Subtitrlar bo'limi (rejim, hotkey, videodagi yarimshaffof til kapsulasi va kengaytirilgan dizayn)
    cur = G.sub;
    const subKeyBox = el("div", "yta-keys");
    subKeyBox.append(krow("subKey", "sub"), krow("shKey", "shadow"));
    const csGrid = el("div", "yta-chipgrid");
    const csBtns = CAP_STYLES.map(([k, key]) => {
      const b2 = el("button", "yta-fontb", t(key));
      b2.type = "button";
      b2.onclick = () => { capStyle = k; applyCapLook(); save({ capStyle }); syncAll(); };
      csGrid.append(b2);
      return [k, b2];
    });
    add({ node: csGrid, sync: () => csBtns.forEach(([k, b2]) => b2.classList.toggle("on", capStyle === k)) });

    const cfGrid = el("div", "yta-fontgrid");
    const cfBtns = [["", { label: t("spFontDef") }], ...Object.entries(FONTS).slice(0, 8)].map(([k, f]) => {
      const b2 = el("button", "yta-fontb", f.label);
      b2.type = "button";
      if (f.stack) b2.style.fontFamily = f.stack;
      b2.onclick = () => { capFont = k; applyCapLook(); save({ capFont }); syncAll(); };
      cfGrid.append(b2);
      return [k, b2];
    });
    add({ node: cfGrid, sync: () => cfBtns.forEach(([k, b2]) => b2.classList.toggle("on", capFont === k)) });

    const capResetBtn = el("button", "yta-wide", t("capDesignReset"));
    capResetBtn.type = "button";
    capResetBtn.onclick = () => {
      capStyle = "glass"; capFs = 18; capFont = ""; capBold = true; capColor = "#ffffff";
      capBgOp = 72; capBottom = 11; capMaxW = 78; capMaxLines = 2; capPillOn = true;
      applyCapLook();
      lastCapSig = "";
      updateCapOverlay();
      save({ capStyle, capFs, capFont, capBold, capColor, capBgOp, capBottom, capMaxW, capMaxLines, capPillOn });
      syncAll();
    };
    sec(
      t("capMode"),
      add(segCtl(
        [
          { value: "off", label: t("capOff") },
          { value: "orig", label: t("capOrig") },
          { value: "tr", label: t("capTr") },
          { value: "bi", label: t("capBi") },
          { value: "karaoke", label: t("capKaraoke") },
        ],
        () => capMode,
        (v) => {
          capMode = v;
          if (v !== "off") capLastMode = v;
          save({ capMode, capLastMode });
          const apply = () => { ensureOverlayTranslation(); lastCapSig = ""; applyCapLook(); updateCapOverlay(); syncAll(); if (isOpen() && tab === "text") render(); };
          if (v !== "off" && !transcript && getVideoId()) loadTranscript().then(apply);
          else apply();
        }
      )),
      el("div", "yta-hint yta-pad", t("capHint")),
      subLabel(t("subLangLbl")),
      add(segCtl(
        [
          { value: "auto", label: t("subLangAuto") },
          { value: "orig", label: t("capOrig") },
          { value: "uz", label: "UZ" },
          { value: "ru", label: "RU" },
          { value: "en", label: "EN" },
        ],
        () => capLang,
        (v) => {
          capLang = v;
          if (v === "uz" || v === "ru" || v === "en") trLang = v;
          save({ capLang });
          ensureOverlayTranslation();
          lastCapSig = "";
          updateCapOverlay();
          syncCapBar();
          syncAll();
        }
      )),
      subLabel(t("spKeys")),
      subKeyBox,
      el("div", "yta-hint yta-pad", t("keyHint")),
      subLabel(t("capPillOn")),
      hintRow(t("capPillHint"), switchCtl(() => capPillOn, () => { capPillOn = !capPillOn; save({ capPillOn }); syncCapBar(); syncAll(); })),
      subLabel(t("capLookup")),
      hintRow(t("capLookupHint"), switchCtl(() => capLookup, () => { capLookup = !capLookup; save({ capLookup }); lastCapSig = ""; updateCapOverlay(); syncAll(); }))
    );
    sec(
      t("capStyleLbl"),
      csGrid,
      subLabel(t("capFsLbl")),
      add(rangeCtl({
        min: 13, max: 36, step: 1, get: () => capFs,
        set: (v) => { capFs = Math.round(v); applyCapLook(); }, commit: () => save({ capFs }), show: (v) => Math.round(v) + "px",
      })),
      hintRow(t("capBoldLbl"), switchCtl(() => capBold, () => { capBold = !capBold; applyCapLook(); save({ capBold }); syncAll(); })),
      subLabel(t("capColorLbl")),
      add(paletteCtl(CAP_COLORS, () => capColor, (v, live) => {
        capColor = CAP_COLORS[v] || v;
        applyCapLook();
        if (!live) { save({ capColor }); syncAll(); }
      })),
      subLabel(t("capBgOpLbl")),
      add(rangeCtl({
        min: 0, max: 95, step: 5, get: () => capBgOp,
        set: (v) => { capBgOp = Math.round(v); applyCapLook(); }, commit: () => save({ capBgOp }), show: (v) => Math.round(v) + "%",
      })),
      subLabel(t("capBottomLbl")),
      add(rangeCtl({
        min: 4, max: 45, step: 1, get: () => capBottom,
        set: (v) => { capBottom = Math.round(v); applyCapLook(); }, commit: () => save({ capBottom }), show: (v) => Math.round(v) + "%",
      })),
      subLabel(t("capMaxWLbl")),
      add(rangeCtl({
        min: 45, max: 94, step: 2, get: () => capMaxW,
        set: (v) => { capMaxW = Math.round(v); applyCapLook(); }, commit: () => save({ capMaxW }), show: (v) => Math.round(v) + "%",
      })),
      subLabel(t("capLinesLbl")),
      add(segCtl(
        [{ value: 2, label: "2" }, { value: 3, label: "3" }, { value: 4, label: "4" }, { value: 0, label: t("capLinesAll") }],
        () => capMaxLines,
        (v) => { capMaxLines = Number(v); applyCapLook(); lastCapSig = ""; updateCapOverlay(); save({ capMaxLines }); syncAll(); }
      )),
      subLabel(t("capFontLbl")),
      cfGrid,
      capResetBtn
    );

    // Ulanish (kalit) holati
    cur = G.bot;
    const connTxt = el("div", "yta-conn");
    const connBtn = el("button", "yta-wide", t("connChange"));
    connBtn.onclick = () => { onb = { stage: "idle", err: "", detail: "" }; keyState = { ...keyState, ok: false }; setDrawer(false); render(); };
    add({ node: connTxt, sync: () => { connTxt.dataset.m = keyState.mode || "none"; connTxt.textContent = keyState.mode === "key" ? t("connKey") : keyState.mode === "alt" ? t("connAlt") : t("connNone"); } });
    sec(t("connTitle"), connTxt, connBtn);
    // Limit rejimi
    sec(
      t("sPerf"),
      add(segCtl(
        [
          { value: "eco", label: t("perfEco") },
          { value: "balanced", label: t("perfBal") },
          { value: "best", label: t("perfBest") },
        ],
        () => perf,
        (v) => { perf = v; save({ perf }); syncAll(); }
      )),
      el("div", "yta-hint yta-pad", t("perfHint"))
    );
    // Joylashuv
    cur = G.btn;
    const pbox = el("div", "yta-place");
    const pbs = [["tl", "pTL"], ["tr", "pTR"], ["bl", "pBL"], ["br", "pBR"]].map(([pp, key]) => {
      const b2 = el("button", "yta-pp " + pp);
      b2.title = t(key);
      b2.onclick = () => { placement = pp; save({ placement }); applyPlacement(); syncAll(); };
      pbox.append(b2);
      return [pp, b2];
    });
    const classic = el("button", "yta-wide", t("placeClassic"));
    classic.onclick = () => { placement = "classic"; save({ placement }); applyPlacement(); syncAll(); };
    sec(
      t("sPlace"),
      add({ node: pbox, sync: () => pbs.forEach(([pp, b2]) => b2.classList.toggle("on", placement === pp)) }),
      add({ node: classic, sync: () => classic.classList.toggle("on", placement === "classic") })
    );
    // Tugma o'lchami va shaffofligi
    sec(t("sSize"), add(rangeCtl({
      min: 22, max: 64, step: 2, get: () => iconSize,
      set: (v) => { iconSize = v; applyIconSize(); }, commit: () => save({ iconSize }), show: (v) => v + "px",
    })));
    sec(t("sOpacity"), add(rangeCtl({
      min: 20, max: 100, step: 5, get: () => iconOpacity,
      set: (v) => { iconOpacity = v; applyOpacity(); }, commit: () => save({ iconOpacity }), show: (v) => v + "%",
    })));
    // Javob rejimi (standart) va internet qidiruvi
    cur = G.bot;
    const mhEl = el("div", "yta-hint yta-pad");
    add({ node: mhEl, sync: () => { mhEl.textContent = t("mh_" + answerMode); } });
    sec(t("cDefMode"), add(segCtl(
      Object.keys(MODES).map((k) => ({ value: k, label: t("m_" + k) })),
      () => answerMode,
      (v) => { answerMode = v; save({ answerMode }); modesCache && modesCache.sync(); syncAll(); }
    )), mhEl);
    // Internet qidiruvi va kadrni ko'rish (Vision)
    sec(t("sSearch"), hintRow(t("sSearchHint"), switchCtl(() => useSearch, () => { useSearch = !useSearch; save({ useSearch }); syncAll(); })));
    sec(t("sVision"), hintRow(t("sVisionHint"), switchCtl(() => useVision, () => { useVision = !useVision; save({ useVision }); syncAll(); if (isOpen() && tab === "qa") render(); })));
    // Shaxsiy AI uslubi va shablonlar (Custom Prompts)
    const styleTa = el("textarea", "yta-styleta");
    styleTa.rows = 2;
    styleTa.placeholder = t("userStylePh");
    styleTa.value = userStyle;
    styleTa.onkeydown = (e) => e.stopPropagation();
    styleTa.onchange = () => {
      userStyle = styleTa.value.trim();
      save({ userStyle });
      showToast({ uz: "Saqlandi", ru: "Сохранено", en: "Saved" }[lang] || "OK", "fwd");
    };
    add({ node: styleTa, sync: () => { if (document.activeElement !== styleTa) styleTa.value = userStyle; } });
    sec(t("userStyleLbl"), styleTa);

    const cpWrap = el("div", "yta-cpwrap");
    const cpList = el("div", "yta-cplist");
    const paintCpList = () => {
      cpList.replaceChildren();
      customPrompts.forEach((p, idx) => {
        const r = el("div", "yta-cpitem");
        const inf = el("div", "yta-cpinf");
        inf.append(el("strong", null, p.label), el("span", null, p.prompt));
        const del = el("button", "yta-ib yta-cpdel");
        del.title = t("presetDel");
        del.append(icon("x", 13));
        del.onclick = () => {
          customPrompts = customPrompts.filter((_, j) => j !== idx);
          save({ customPrompts });
          paintCpList();
          if (isOpen() && tab === "qa") render();
        };
        r.append(inf, del);
        cpList.append(r);
      });
    };
    const cpName = el("input", "yta-cpin");
    cpName.type = "text"; cpName.placeholder = t("presetNamePh");
    cpName.onkeydown = (e) => e.stopPropagation();
    const cpPrompt = el("textarea", "yta-styleta");
    cpPrompt.rows = 2; cpPrompt.placeholder = t("presetTextPh");
    cpPrompt.onkeydown = (e) => e.stopPropagation();
    const cpAdd = el("button", "yta-wide", "+ " + t("presetAdd"));
    cpAdd.onclick = () => {
      const lbl = cpName.value.trim(), pr = cpPrompt.value.trim();
      if (!lbl || !pr) return;
      customPrompts = [...customPrompts, { id: "p_" + Date.now(), label: lbl.slice(0, 40), prompt: pr.slice(0, 600) }];
      save({ customPrompts });
      cpName.value = ""; cpPrompt.value = "";
      paintCpList();
      if (isOpen() && tab === "qa") render();
    };
    cpWrap.append(cpList, cpName, cpPrompt, cpAdd);
    add({ node: cpWrap, sync: paintCpList });
    sec(t("customPrompts"), cpWrap);

    // Ichki yangilanish (GitHub)
    cur = G.upd;
    const updSt = el("div", "yta-updstatus");
    const updNotes = el("div", "yta-updnotes");
    const updRow = el("div", "yta-updrow");
    const updCheckBtn = el("button", "yta-wide", t("checkUpd"));
    updCheckBtn.onclick = () => checkForUpdates(true);
    const updNowBtn = el("button", "yta-wide primary", t("updNow"));
    updNowBtn.onclick = () => updateState.info && applyUpdateNow(updateState.info);
    const updGhBtn = el("button", "yta-wide", t("updOpenGh"));
    updGhBtn.onclick = () => window.open((updateState.info && updateState.info.pageUrl) || UPDATE_GH_URL, "_blank", "noopener");
    updRow.append(updCheckBtn, updNowBtn, updGhBtn);
    const syncUpd = () => {
      updCheckBtn.disabled = updateState.checking;
      updCheckBtn.textContent = updateState.checking ? t("checkingUpd") : t("checkUpd");
      updSt.className = "yta-updstatus";
      if (updateState.checking) {
        updSt.textContent = t("checkingUpd");
      } else if (updateState.error === "repo_private") {
        updSt.classList.add("err");
        updSt.textContent = t("updPrivate");
      } else if (updateState.error) {
        updSt.classList.add("err");
        updSt.textContent = t("updErr");
      } else if (updateState.info && updateState.info.hasUpdate) {
        updSt.classList.add("warn");
        updSt.textContent = t("updFound").replace("{v}", updateState.info.latest) + ` (v${VERSION} → v${updateState.info.latest})`;
      } else {
        if (updateState.info && updateState.info.ok) updSt.classList.add("ok");
        updSt.textContent = t("updNone").replace("{v}", VERSION);
      }
      const notes = updateState.info && updateState.info.hasUpdate ? updateState.info.notes : "";
      updNotes.textContent = notes || "";
      updNotes.style.display = notes ? "" : "none";
      updNowBtn.style.display = updateState.info && updateState.info.hasUpdate ? "" : "none";
    };
    add({ node: updSt, sync: syncUpd });
    sec(
      "",
      updSt,
      updNotes,
      updRow,
      el("div", "yta-hint yta-pad", isUserscript() ? t("updHintUs") : t("updHintExt"))
    );

    openGroup(settingsOpen, false);
    return { root, lang, sync: syncAll, openGroup };
  }

  // Savol-javob yorliqlari: doimiy qator (DOM almashmaydi, bosilganda joyida o'zgaradi)
  let modesCache = null;
  function getModesRow() {
    if (modesCache && modesCache.lang === lang) { modesCache.sync(); return modesCache.node; }
    const wrap = el("div", "yta-modewrap");
    const row = el("div", "yta-modes");
    const hint = el("div", "yta-modehint");
    const btns = Object.keys(MODES).map((k) => {
      const mb = el("button", "yta-mode", t("m_" + k));
      mb.title = t("mh_" + k);
      mb.onclick = () => { answerMode = k; save({ answerMode }); sync(); settingsUI && settingsUI.sync(); };
      row.append(mb);
      return [k, mb];
    });
    let shown = "";
    const sync = () => {
      btns.forEach(([k, mb]) => mb.classList.toggle("on", answerMode === k));
      if (shown !== answerMode) {
        shown = answerMode;
        hint.textContent = t("mh_" + answerMode);
        if (anim) { hint.classList.remove("swap"); void hint.offsetWidth; hint.classList.add("swap"); }
      }
    };
    wrap.append(row, hint);
    modesCache = { lang, node: wrap, sync };
    sync();
    return wrap;
  }
  let sumBarCache = null;
  function getSumBar() {
    if (sumBarCache && sumBarCache.lang === lang) return sumBarCache.ctl;
    const ctl = segCtl(
      [
        { value: "summary", label: t("smSummary") },
        { value: "chapters", label: t("smChapters") },
        { value: "factcheck", label: t("smFact") },
        { value: "study", label: t("smStudy") },
      ],
      () => sumMode,
      (v) => {
        sumMode = v;
        summaryError = null;
        ctl.sync();
        render();
      }
    );
    sumBarCache = { lang, ctl };
    return ctl;
  }
  let trBarCache = null;
  function getTrBar() {
    if (trBarCache && trBarCache.lang === lang) return trBarCache.ctl;
    const ctl = segCtl(
      [
        { value: "orig", label: t("trOrig") },
        { value: "uz", label: "UZ" },
        { value: "ru", label: "RU" },
        { value: "en", label: "EN" },
      ],
      () => trLang,
      async (v) => {
        trLang = v;
        trError = null;
        ctl.sync();
        if (v !== "orig") {
          if (!trStore[v]) await loadTrCache(v);
          const st = trStore[v];
          if (!st || !st.done) runTranslate(v);
        }
        render();
      }
    );
    trBarCache = { lang, ctl };
    return ctl;
  }
  // Qidiruv matnini <mark> bilan ajratib chizish
  function appendHighlight(parent, text, query) {
    const q = String(query || "").trim();
    if (!q) { parent.textContent = text; return; }
    const low = text.toLowerCase(), ql = q.toLowerCase();
    let idx = 0, pos;
    while ((pos = low.indexOf(ql, idx)) !== -1) {
      if (pos > idx) parent.append(document.createTextNode(text.slice(idx, pos)));
      parent.append(el("mark", "yta-mark", text.slice(pos, pos + q.length)));
      idx = pos + q.length;
    }
    if (idx < text.length) parent.append(document.createTextNode(text.slice(idx)));
  }
  function paintTranscriptRows(box, countEl) {
    box.replaceChildren();
    lastCurRow = null;
    const q = trQuery.trim().toLowerCase();
    let matched = 0;
    if (trLang !== "orig") {
      const blocks = getBlocks();
      const st = trStore[trLang];
      blocks.forEach((x, i) => {
        const tr = st && st.lines[i];
        const txt = tr || x.text;
        if (q && !txt.toLowerCase().includes(q) && !x.text.toLowerCase().includes(q)) return;
        matched++;
        const row = el("div", "yta-line");
        row.dataset.t = String(x.t);
        const lt = el("span", "yta-lt" + (tr ? "" : " yta-untr"));
        appendHighlight(lt, txt, q);
        row.append(el("span", "yta-ts", fmt(x.t)), lt);
        row.onclick = () => { seek(x.t); flashRow(row); };
        box.append(row);
      });
    } else {
      transcript.forEach((x) => {
        if (q && !x.text.toLowerCase().includes(q)) return;
        matched++;
        const row = el("div", "yta-line");
        row.dataset.t = String(x.t);
        const lt = el("span", "yta-lt");
        appendHighlight(lt, x.text, q);
        row.append(el("span", "yta-ts", fmt(x.t)), lt);
        row.onclick = () => { seek(x.t); flashRow(row); };
        box.append(row);
      });
    }
    if (countEl) countEl.textContent = q ? String(matched) : "";
    if (!q) syncTranscriptLine();
  }

  function flashRow(row) {
    if (!anim) return;
    row.classList.remove("flash");
    void row.offsetWidth;
    row.classList.add("flash");
  }
  function playSwap() {
    body.classList.remove("swap-fwd", "swap-back", "swap-open");
    if (!swapAnim) return;
    swapAnim = false;
    if (!anim) return;
    void body.offsetWidth;
    body.classList.add("swap-" + swapDir);
  }
  // Yuborilgan savol kiritish maydonidan o'z joyiga "uchib" keladi (FLIP)
  function playFlip() {
    const from = sendFrom;
    sendFrom = null;
    if (!from || !anim || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const b = body.querySelector(".yta-bubble.user[data-flip]");
    if (!b) return;
    const to = b.getBoundingClientRect();
    const dx = from.right - to.right - 4;
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    b.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(.9)`, opacity: 0.55 }, { transform: "none", opacity: 1 }],
      { duration: 560, easing: "cubic-bezier(.22, 1.05, .3, 1)" }
    );
  }

  let anBarCache = null;
  function getAnBar() {
    if (anBarCache && anBarCache.lang === lang) return anBarCache.ctl;
    const ctl = segCtl(
      [
        { value: "music", label: "🎵 " + t("anMusic") },
        { value: "deep", label: t("anDeep") },
        { value: "score", label: t("anScore") },
      ],
      () => anMode,
      (v) => { anMode = v; anError = null; ctl.sync(); render(); }
    );
    anBarCache = { lang, ctl };
    return ctl;
  }

  let mtlMarkerSig = "";
  function updateMiniTimeline() {
    const vid = getVideoId();
    const v = getVideoEl();
    const dur = (v && v.duration && isFinite(v.duration) ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
    const show = !!vid && dur > 5;
    miniTl.classList.toggle("show", show);
    if (!show) { mtlMarkerSig = ""; return; }
    const cur = v ? clamp(v.currentTime, 0, dur) : 0;
    mtlProg.style.width = ((cur / dur) * 100).toFixed(2) + "%";
    mtlTime.textContent = `${fmt(cur)} / ${fmt(dur)}`;
    const chItems = videoMeta ? (videoMeta.chapterItems || (videoMeta.chapterItems = parseChapterItems(videoMeta.chapters))) : [];
    const bms = bookmarks[vid] || [];
    if (PL_LIVE_API && lastHeatmapVid !== vid) {
      const pts = PL_LIVE_API.extractHeatmapFromDoc(document);
      if (pts.length >= 4) { heatmapPts = pts; lastHeatmapVid = vid; }
      else if (lastHeatmapVid && lastHeatmapVid !== vid) { heatmapPts = []; lastHeatmapVid = ""; }
    }
    const lpSig = `${loopMode}:${loopA != null ? Math.round(loopA) : ""}:${loopB != null ? Math.round(loopB) : ""}`;
    const sig = `${vid}|${Math.round(dur)}|${sbOn ? sbSegments.length : 0}|${chItems.length}|${bms.length}|${lpSig}|hm${heatmapPts.length}`;
    if (sig === mtlMarkerSig) return;
    mtlMarkerSig = sig;
    mtlTrack.querySelectorAll(".yta-mtlsb, .yta-mtlchap, .yta-mtlbm, .yta-mtlloop, .yta-mtlheat").forEach((n) => n.remove());
    if (PL_LIVE_API && heatmapPts.length >= 4) {
      const hmSvg = PL_LIVE_API.renderHeatmapSvg(heatmapPts);
      if (hmSvg) mtlTrack.prepend(hmSvg);
    }
    if (loopMode === "full") {
      const lb = el("div", "yta-mtlloop");
      lb.style.left = "0%";
      lb.style.width = "100%";
      mtlTrack.append(lb);
    } else if (loopMode === "ab" && loopA !== null && loopB !== null && loopB > loopA) {
      const lb = el("div", "yta-mtlloop");
      const l = clamp((loopA / dur) * 100, 0, 100);
      const w = clamp(((loopB - loopA) / dur) * 100, 0.8, 100 - l);
      lb.style.left = l.toFixed(2) + "%";
      lb.style.width = w.toFixed(2) + "%";
      mtlTrack.append(lb);
    }
    if (sbOn && sbSegments.length) {
      sbSegments.forEach((seg) => {
        const m = el("div", "yta-mtlsb");
        m.style.left = clamp((seg.start / dur) * 100, 0, 100).toFixed(2) + "%";
        m.style.width = clamp(((seg.end - seg.start) / dur) * 100, 0.5, 100).toFixed(2) + "%";
        m.style.background = SB_COLORS[seg.category] || "#22c55e";
        mtlTrack.append(m);
      });
    }
    chItems.forEach((ch, idx) => {
      if (ch.t > 0 && ch.t < dur) {
        const c = el("div", "yta-mtlchap");
        c.style.left = ((ch.t / dur) * 100).toFixed(2) + "%";
        c.title = `${fmt(ch.t)} ${ch.title || ""} (Shift+Click: Loop)`;
        c.onclick = (e) => {
          if (!e.shiftKey) return;
          e.stopPropagation();
          const endT = chItems[idx + 1] ? chItems[idx + 1].t : dur;
          setSegmentLoop(ch.t, endT, ch.title || "");
        };
        mtlTrack.append(c);
      }
    });
    bms.forEach((bm) => {
      const b = el("div", "yta-mtlbm");
      b.style.left = clamp((bm.t / dur) * 100, 0, 100).toFixed(2) + "%";
      b.title = `[${fmt(bm.t)}] ${bm.note || bm.text.slice(0, 60)}`;
      b.onclick = (e) => { e.stopPropagation(); seek(bm.t); };
      mtlTrack.append(b);
    });
  }
  function renderSplitTranscript() {
    if (!panel.classList.contains("wide-split") || tab !== "analyze" || !transcript || !transcript.length) {
      splitCol.replaceChildren();
      return;
    }
    splitCol.replaceChildren();
    const hd = el("div", "yta-splithead");
    hd.append(el("span", null, t("splitTrTitle")), el("span", null, String(transcript.length)));
    const list = el("div", "yta-trlist");
    paintTranscriptRows(list, null);
    splitCol.append(hd, list);
  }
  // ---- v9.0 Knowledge Suite: Interactive Mind-Map, Printable PDF Study Sheet, Playlist Course & Live Chat ----
  function closeMindMap() {
    if (mindMapModal) mindMapModal.classList.remove("show");
  }
  function openMindMap(sourceMarkdown) {
    if (!MINDMAP_API) return;
    const md = String(
      sourceMarkdown ||
      (sumStore[sumMode] && sumStore[sumMode].text) ||
      (anStore[anMode] && anStore[anMode].text) ||
      ""
    ).trim();
    const chItems = videoMeta ? (videoMeta.chapterItems || (videoMeta.chapterItems = parseChapterItems(videoMeta.chapters))) : [];
    if (!md && !chItems.length) {
      showToast(t("mmEmpty"), "back");
      return;
    }
    const rootTitle = (videoMeta && videoMeta.title) || document.title.replace(/\s*-\s*YouTube\s*$/, "") || "Video Mind-Map";
    const tree = MINDMAP_API.parseOutlineToTree(rootTitle, md, chItems);
    const isDark = effTheme() === "dark";
    const preset = PRESET_API.getPreset(effectiveStyleId());
    const acc = (!accent || accent === "preset") ? (preset.colors?.accent || "#38bdf8") : accentHex(accent);

    if (!mindMapModal) {
      mindMapModal = el("div");
      mindMapModal.id = "yta-mindmap";
      mindMapModal.setAttribute("role", "dialog");
      mindMapModal.setAttribute("aria-modal", "true");
      mindMapModal.setAttribute("aria-label", t("mmTitle"));
      mindMapModal.addEventListener("mousedown", (e) => { if (e.target === mindMapModal) closeMindMap(); });
      (document.fullscreenElement || document.documentElement).append(mindMapModal);
    }
    mindMapModal.dataset.mode = isDark ? "dark" : "light";
    mindMapModal.dataset.style = effectiveStyleId();

    const box = el("div", "yta-mm-box");
    const hd = el("div", "yta-mm-head");
    hd.append(el("strong", null, t("mmTitle")));
    const svgNode = MINDMAP_API.renderMindMapSvg(tree, {
      dark: isDark,
      accent: acc,
      bg: isDark ? "#0d111a" : "#f8fafc",
      onJump: (sec) => { seek(sec); closeMindMap(); },
    });
    const bSvg = el("button", "yta-inlinebtn", t("mmSvg"));
    bSvg.type = "button";
    bSvg.onclick = () => MINDMAP_API.downloadSvg(svgNode, `yt-mindmap-${getVideoId() || "video"}.svg`);
    const bPng = el("button", "yta-inlinebtn", t("mmPng"));
    bPng.type = "button";
    bPng.onclick = async () => {
      const okPng = await MINDMAP_API.downloadPng(svgNode, `yt-mindmap-${getVideoId() || "video"}.png`, isDark ? "#0d111a" : "#f8fafc");
      if (!okPng) showToast(t("pinFail"), "back");
    };
    const bCls = el("button", "yta-ib", "×");
    bCls.type = "button";
    bCls.setAttribute("aria-label", t("close"));
    bCls.onclick = closeMindMap;
    hd.append(bSvg, bPng, bCls);

    const stage = el("div", "yta-mm-stage");
    stage.append(svgNode);
    const hint = el("div", "yta-hint yta-pad", t("mmJumpHint"));
    box.append(hd, stage, hint);
    mindMapModal.replaceChildren(box);
    mindMapModal.classList.add("show");
  }

  function exportStudyPdf() {
    if (!STUDY_EXP_API) return;
    const vid = getVideoId() || "";
    const sumTxt = (sumStore.summary && sumStore.summary.text) || (sumStore[sumMode] && sumStore[sumMode].text) || "";
    const anTxt = (anStore[anMode] && anStore[anMode].text) || "";
    let mmSvgStr = "";
    if (MINDMAP_API && (sumTxt || anTxt)) {
      const chItems = videoMeta ? (videoMeta.chapterItems || []) : [];
      const tree = MINDMAP_API.parseOutlineToTree((videoMeta && videoMeta.title) || "Mind-Map", sumTxt || anTxt, chItems);
      const svgEl = MINDMAP_API.renderMindMapSvg(tree, { dark: false, accent: "#2563eb", bg: "#f8fafc" });
      mmSvgStr = MINDMAP_API.serializeSvg(svgEl);
    }
    const vidVocab = vocab.filter((c) => !vid || !c.videoId || c.videoId === vid).slice(0, 60);
    const expRes = STUDY_EXP_API.openPrintableStudySheet({
      lang,
      title: (videoMeta && videoMeta.title) || document.title.replace(/\s*-\s*YouTube\s*$/, ""),
      channel: getAudioChannelName(),
      videoUrl: vid ? `https://www.youtube.com/watch?v=${vid}` : location.href,
      summaryText: sumTxt,
      analysisText: anTxt,
      mindMapSvg: mmSvgStr,
      bookmarks: (vid && bookmarks[vid]) || [],
      vocab: vidVocab,
      chat: chat.slice(-16),
    });
    if (expRes && expRes.mode === "download") {
      showToast(t("pdfBtn") + " (.html)", "fwd");
    } else if (!expRes || !expRes.ok) {
      showToast(t("pinFail"), "back");
    }
  }

  async function runPlaylistDigest() {
    if (!PL_LIVE_API) return;
    const pl = PL_LIVE_API.extractPlaylistInfo(document, location.href);
    if (!pl) { showToast(t("plNone"), "back"); return; }
    tab = "qa"; tabIdx = 2; render();
    const p = PL_LIVE_API.buildPlaylistPrompt(pl, lang);
    await runQuestion(`${t("plBtn")}: "${pl.title}" (${pl.count})\n\n${p.user}`);
  }

  async function runLiveChatDigest() {
    if (!PL_LIVE_API) return;
    const msgs = PL_LIVE_API.extractLiveChatMessages(document, 80);
    if (!msgs.length) { showToast(t("liveNone"), "back"); return; }
    tab = "qa"; tabIdx = 2; render();
    const p = PL_LIVE_API.buildLiveChatPrompt(msgs, (videoMeta && videoMeta.title) || document.title, lang);
    await runQuestion(`${t("liveBtn")} (${msgs.length})\n\n${p.user}`);
  }

  function getCommandItems() {
    const items = [
      { cat: "Tab", label: t("tabSummary"), run: () => { tab = "summary"; tabIdx = 0; render(); } },
      { cat: "Tab", label: t("tabAnalyze"), run: () => { tab = "analyze"; tabIdx = 1; render(); } },
      { cat: "Tab", label: t("tabQa"), run: () => { tab = "qa"; tabIdx = 2; render(); } },
      { cat: "Tab", label: t("tabText"), run: () => { tab = "text"; tabIdx = 3; render(); } },
      { cat: "Tab", label: "🎧 " + t("tabAudio") + " — " + t("aoScanBtn"), run: () => { tab = "audio"; tabIdx = 4; render(); } },
      { cat: "Music", label: "🎵 " + t("findLyrics"), run: () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); } },
      { cat: "AI", label: "✨ " + t("genAiSub"), run: () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); } },
      { cat: "AI", label: "🎵 " + t("genAnMusic"), run: () => { tab = "analyze"; tabIdx = 1; anMode = "music"; render(); runAnalyze(); } },
      { cat: "AI", label: t("genAnDeep"), run: () => { tab = "analyze"; tabIdx = 1; anMode = "deep"; render(); runAnalyze(); } },
      { cat: "AI", label: t("genAnScore"), run: () => { tab = "analyze"; tabIdx = 1; anMode = "score"; render(); runAnalyze(); } },
      { cat: "AI", label: "🧠 " + t("mmTitle"), run: () => openMindMap() },
      { cat: "AI", label: "📚 " + t("plBtn"), run: () => runPlaylistDigest() },
      { cat: "AI", label: "💬 " + t("liveBtn"), run: () => runLiveChatDigest() },
      { cat: "Audio", label: "🎚 " + t("audTab") + " (EQ / Boost / Silence)", run: () => { loopTab = "audio"; setLoopPop(true); } },
      { cat: "Audio", label: "🔊 " + t("audDub"), run: () => toggleAutoDubbing() },
      { cat: "Audio", label: "⧉ " + t("audPip"), run: () => launchBilingualPip() },
      { cat: "Tool", label: t("cropFrame"), run: () => { tab = "qa"; tabIdx = 2; render(); startRegionCrop(); } },
      { cat: "Loop", label: "🔁 " + t("loopStudio"), run: () => setLoopPop(true) },
      { cat: "Loop", label: "🎙 " + t("shTitle"), run: () => toggleShadowing() },
      { cat: "Loop", label: "∞ " + t("spLoopFull"), run: () => toggleFullLoop() },
      { cat: "Loop", label: "🎵 " + t("loopCurChap"), run: () => loopCurrentChapter() },
      { cat: "Study", label: "🗂 " + t("vcTab"), run: () => { libTab = "vc"; setLibrary(true); } },
      { cat: "Tool", label: t("bmAdd"), run: () => addBookmark() },
      { cat: "Tool", label: t("libTitle"), run: () => setLibrary(true) },
      { cat: "Layout", label: "⊡ " + t("panelFitTip"), run: () => resetPanelAutoFit(false) },
      { cat: "Tool", label: t("capKaraoke"), run: () => { capMode = capMode === "karaoke" ? "off" : "karaoke"; save({ capMode }); ensureOverlayTranslation(); updateCapOverlay(); render(); } },
      { cat: "Export", label: "📄 " + t("pdfBtn"), run: () => exportStudyPdf() },
      { cat: "Export", label: `${t("expLrc")} (Lyrics)`, run: () => exportSubtitleFile("lrc") },
      { cat: "Export", label: `${t("expSrt")} (Subtitles)`, run: () => exportSubtitleFile("srt") },
      { cat: "Settings", label: t("settings"), run: () => setDrawer(true) },
      { cat: "Update", label: `${t("sUpdate")} — ${t("checkUpd")}`, run: () => checkForUpdates(true) },
    ];
    PRESET_API.PRESET_CATALOG.forEach((p) => {
      items.push({
        cat: p.code,
        label: `${t("cmdStylePrefix")} ${p.name}`,
        run: () => { previewStyleId = p.id; commitStyle(); },
      });
    });
    return items;
  }
  function paintCmdList() {
    cmdList.replaceChildren();
    const q = cmdQuery.trim().toLowerCase();
    const list = getCommandItems().filter((it) => !q || `${it.label} ${it.cat}`.toLowerCase().includes(q));
    if (!list.length) { cmdList.append(el("div", "yta-empty", t("cmdEmpty"))); return; }
    cmdSel = clamp(cmdSel, 0, list.length - 1);
    list.forEach((it, idx) => {
      const b = el("button", "yta-cmditem" + (idx === cmdSel ? " sel" : ""));
      b.type = "button";
      b.append(el("span", null, it.label), el("span", "yta-cmdcat", it.cat));
      b.onclick = () => { setCmdPalette(false); it.run(); };
      cmdList.append(b);
    });
    cmdList._items = list;
  }
  function setCmdPalette(open) {
    cmdOpen = !!open;
    cmdOv.classList.toggle("open", cmdOpen);
    if (cmdOpen) {
      cmdQuery = ""; cmdSel = 0;
      cmdIn.value = ""; cmdIn.placeholder = t("cmdPh");
      paintCmdList();
      setTimeout(() => cmdIn.focus(), 10);
    }
  }
  cmdIn.oninput = () => { cmdQuery = cmdIn.value; cmdSel = 0; paintCmdList(); };
  cmdIn.onkeydown = (e) => {
    e.stopPropagation();
    const list = cmdList._items || [];
    if (e.key === "Escape") { e.preventDefault(); setCmdPalette(false); }
    else if (e.key === "ArrowDown" && list.length) { e.preventDefault(); cmdSel = (cmdSel + 1) % list.length; paintCmdList(); }
    else if (e.key === "ArrowUp" && list.length) { e.preventDefault(); cmdSel = (cmdSel - 1 + list.length) % list.length; paintCmdList(); }
    else if (e.key === "Enter" && list[cmdSel]) { e.preventDefault(); const fn = list[cmdSel].run; setCmdPalette(false); fn(); }
  };

  function render() {
    xBtn.title = t("close");
    gearBtn.title = t("settings");
    grip.title = t("resizeT");
    styleHeadBtn.title = t("styleStudio");
    cmdHeadBtn.title = `${t("cmdTitle")} (Alt+K)`;
    loopHeadBtn.title = t("loopTip");
    loopHeadBtn.classList.toggle("on", loopMode !== "off");
    bmHeadBtn.title = t("bmAdd");
    libHeadBtn.title = t("libTitle");
    fitHeadBtn.title = t("panelFitTip");
    updateChromeBar();
    if (audioUiHandle) { audioUiHandle.stop(); audioUiHandle = null; }
    const prevTop = body.scrollTop;
    body.replaceChildren();
    foot.replaceChildren();
    sub.style.display = "none";
    tabBtns.forEach((b) => {
      const key = { summary: "tabSummary", analyze: "tabAnalyze", qa: "tabQa", text: "tabText", audio: "tabAudio" }[b.dataset.tab];
      const lbl = b.querySelector(".yta-tlbl");
      if (lbl) lbl.textContent = t(key);
      else b.textContent = t(key);
      b.title = t(key);
      const isCur = b.dataset.tab === tab;
      b.classList.toggle("on", isCur);
      b.setAttribute("aria-selected", String(isCur));
    });
    syncAudioTabBadge();
    placeTabThumb(tabThumbInstant);
    tabThumbInstant = false;
    updateMiniTimeline();
    syncSplitLayout();

    // Dedicated Headphone Audio Optimizer Tab — works immediately WITHOUT subtitles or API key!
    if (tab === "audio" && AUDIO_UI_API) {
      const st = ensureAudioStudio();
      const instantAnalysis = ensureInstantAudioRecommendations();
      const saveScope = audioPerChannel ? "channel" : audioKeepPerm ? "global" : "once";
      audioUiHandle = AUDIO_UI_API.renderAudioTab(body, {
        t,
        studio: st,
        audioApi: AUDIO_API,
        analysis: instantAnalysis,
        scanning: audioScanning,
        scanProgress: audioScanProg,
        subTab: audioSubTab,
        catFilter: audioCatFilter,
        saveScope,
        channelName: getAudioChannelName(),
        dubEnabled,
        pipActive: !!activePip,
        onScan: () => runVideoAudioAnalysis(),
        onSetSubTab: (sk) => { audioSubTab = sk; render(); },
        onApplyRecipe: (rec) => {
          if (st) st.applyRecipe(rec);
          persistAudioChoice();
          render();
        },
        onApplyProfile: (pid) => {
          if (st) st.applyProfile(pid);
          persistAudioChoice();
          render();
        },
        onToggleEnabled: (on) => {
          if (st) st.setEnabled(on);
          syncAudioTabBadge();
          render();
        },
        onToggleBypass: (byp) => {
          if (st) st.setBypass(byp);
          syncAudioTabBadge();
          render();
        },
        onSetCat: (cat) => { audioCatFilter = cat; render(); },
        onSetSaveScope: (sc) => {
          audioKeepPerm = sc === "global";
          audioPerChannel = sc === "channel";
          save({ audioKeepPerm, audioPerChannel });
          if (sc !== "once") persistAudioChoice();
          render();
        },
        onToggleDub: () => { toggleAutoDubbing(); render(); },
        onLaunchPip: () => { launchBilingualPip().then(() => { if (tab === "audio") render(); }); },
        onReset: () => {
          if (st) st.resetAll();
          if (dubEnabled) toggleAutoDubbing(false);
          persistAudioChoice();
          render();
        },
        onMutated: (rerender) => {
          persistAudioChoice();
          if (rerender) render();
        },
      });
      playSwap();
      return;
    }

    if (!getVideoId()) { body.append(el("div", "yta-empty", t("noVideo"))); splitCol.replaceChildren(); return; }
    if (transcript === null && !transcriptError) { body.append(el("div", "yta-empty", t("loadingSub"))); splitCol.replaceChildren(); return; }
    if (transcriptError && tab === "text") {
      if (isMusicVid) body.append(el("div", "yta-musicpill", "🎵 " + t("musicDetected")));
      body.append(errBox(transcriptErrorText()));
      if (aiSubErrMsg) body.append(errBox(aiSubErrMsg));
      if (lrcBusy) {
        const w = el("div", "yta-wait");
        w.append(spinner(15), el("span", "yta-wt", t("findingLyrics")));
        body.append(w);
      } else if (aiSubBusy) {
        const w = el("div", "yta-wait");
        w.append(spinner(15), el("span", "yta-wt", aiSubProgTxt || t("genAiSubBusy")));
        body.append(w);
      } else {
        // Tahrirlanadigan LRCLIB qo'shiq qidiruvi (jonli konsertlar uchun ham qulay!)
        const lrcForm = el("div", "yta-lrcform");
        const lrcIn = el("input");
        lrcIn.type = "text";
        lrcIn.placeholder = t("lrcSearchPh");
        lrcIn.value = customLrcQuery || cleanMusicQuery().query || "";
        lrcIn.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") { customLrcQuery = lrcIn.value.trim(); findSongLyricsSmart(customLrcQuery); } };
        lrcIn.oninput = () => { customLrcQuery = lrcIn.value; };
        const lrcGo = el("button", null, "🎵 " + t("lrcSearchGo"));
        lrcGo.onclick = () => { customLrcQuery = lrcIn.value.trim(); findSongLyricsSmart(customLrcQuery); };
        lrcForm.append(lrcIn, lrcGo);
        body.append(lrcForm);

        const aiB = el("button", "yta-primary yta-aisubbtn");
        aiB.append(icon("wand", 15), el("span", null, " " + t("genAiSub")));
        aiB.onclick = () => generateAiSubtitles(false, { music: isMusicVid, autoContinue: false });
        body.append(aiB);

        const biLbl = el("label", "yta-birow");
        const biChk = document.createElement("input");
        biChk.type = "checkbox"; biChk.checked = aiSubBilingual;
        biChk.onchange = () => { aiSubBilingual = biChk.checked; };
        biLbl.append(biChk, el("span", null, t("aiSubBi")));
        body.append(biLbl);

        const vDur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
        if (vDur > 480) {
          const fullB = el("button", "yta-wide", t("aiSubAutoCont"));
          fullB.onclick = () => generateAiSubtitles(false, { music: isMusicVid, autoContinue: true });
          body.append(fullB);
        }
      }
      const rtb = el("button", "yta-wide", t("retrySub"));
      rtb.disabled = aiSubBusy || lrcBusy;
      rtb.onclick = () => { loadTranscript().then(() => { render(); ensureOverlayTranslation(); updateCapOverlay(); }); render(); };
      body.append(rtb);
      splitCol.replaceChildren();
      return;
    }

    if ((tab === "summary" || tab === "analyze" || tab === "qa" || (tab === "text" && trLang !== "orig")) && !keyState.ok) {
      body.append(buildOnboarding());
      playSwap();
      return;
    }

    if (tab === "analyze") {
      const abar = getAnBar();
      const wasHidden = sub.style.display === "none" || sub.firstChild !== abar.node;
      if (sub.firstChild !== abar.node || sub.childNodes.length !== 1) sub.replaceChildren(abar.node);
      sub.style.display = "";
      abar.sync(wasHidden);
      const entry = anStore[anMode];
      const doc = el("div", "yta-doc");
      if (isMusicVid) doc.append(el("div", "yta-musicpill", "🎵 " + t("musicDetected")));
      if (!transcript && transcriptError && !pending.analyze) {
        const nt = el("div", "yta-notice");
        nt.append(el("span", null, t("noCapsBanner") + " "));
        if (isMusicVid) {
          const lrL = el("button", "yta-inlinebtn", "🎵 " + t("findLyrics"));
          lrL.disabled = lrcBusy || aiSubBusy;
          lrL.onclick = () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); };
          nt.append(lrL, " ");
        }
        const aiL = el("button", "yta-inlinebtn", "✨ " + t("genAiSub"));
        aiL.disabled = aiSubBusy;
        aiL.onclick = () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); };
        nt.append(aiL);
        doc.append(nt);
      }
      if (pending.analyze) {
        doc.classList.add("live-an");
        const vis = stripMetrics(anLive);
        if (vis) paintLive(doc, vis);
        else doc.append(waitEl("waitSummary", pending.analyze));
      } else {
        if (anError) doc.append(errBox(anError));
        if (entry && entry.text) {
          if (entry.metrics && entry.metrics.length) {
            const mg = el("div", "yta-ametrics");
            entry.metrics.forEach((m) => {
              const card = el("div", "yta-acard");
              card.append(el("span", "yta-albl", m.k), el("span", "yta-mval", m.v));
              mg.append(card);
            });
            doc.append(mg);
          }
          renderRich(doc, entry.text);
          if (entry.sources && entry.sources.length) {
            const src = el("div", "yta-src");
            src.append(el("span", null, t("sources") + ": "));
            entry.sources.forEach((s) => {
              const a = el("a", null, s.title || hostOf(s.uri));
              a.href = s.uri; a.target = "_blank"; a.rel = "noopener noreferrer";
              src.append(a);
            });
            doc.append(src);
          }
          const act = el("div", "yta-actrow");
          if (entry.model || entry.nativeVideo || entry.tok) {
            const tTag = entry.tok ? ` · ${fmtTok(entry.tok)} ${t("tokShort")}` : "";
            act.append(el("span", "yta-modeltag", (entry.nativeVideo ? "🎥 " : "") + (entry.model || "") + tTag));
          }
          const aTtsKey = `an:${anMode}`;
          const aTts = el("button", "yta-copy yta-tts" + (ttsActiveKey === aTtsKey ? " on" : ""));
          aTts.dataset.k = aTtsKey;
          aTts.title = ttsActiveKey === aTtsKey ? t("ttsStop") : t("ttsPlay");
          aTts.append(icon("volume", 14));
          aTts.onclick = () => toggleTts(aTtsKey, entry.text);
          const aPin = el("button", "yta-copy" + (isPinnedVid(getVideoId()) ? " on" : ""));
          aPin.title = isPinnedVid(getVideoId()) ? t("unpinVid") : t("pinVid");
          aPin.append(icon("pin", 14));
          aPin.onclick = () => togglePinVideo();
          const aBm = el("button", "yta-copy");
          aBm.title = t("bmAdd");
          aBm.append(icon("bookmark", 14));
          aBm.onclick = () => addBookmark(t("tabAnalyze"), entry.text);
          const exp = el("button", "yta-copy");
          exp.title = t("exportMd");
          exp.append(icon("download", 14));
          exp.onclick = () => exportMarkdown("analyze");
          const aMm = el("button", "yta-copy", "🧠");
          aMm.title = t("mmTitle");
          aMm.onclick = () => openMindMap(entry.text);
          const aPdf = el("button", "yta-copy", "PDF");
          aPdf.title = t("pdfBtn");
          aPdf.onclick = () => exportStudyPdf();
          act.append(aTts, aPin, aBm, aMm, aPdf, exp, copyBtn(() => entry.text));
          doc.append(act);
        } else if (!anError) {
          const emptyKey = { music: "emptyAnMusic", deep: "emptyAnDeep", score: "emptyAnScore" }[anMode];
          doc.append(el("div", "yta-empty", t(emptyKey)));
        }
      }
      body.append(doc);
      foot.append(buildModelUsageBar());
      if (pending.analyze) {
        const stopB = el("button", "yta-primary ghost yta-stopbtn", t("stopT"));
        stopB.prepend(icon("stop", 15));
        stopB.onclick = cancelAnalyze;
        foot.append(stopB);
      } else {
        const genKey = { music: "genAnMusic", deep: "genAnDeep", score: "genAnScore" }[anMode];
        const b = el("button", "yta-primary" + (entry && entry.text ? " ghost" : ""), entry && entry.text ? t("regen") : t(genKey));
        b.onclick = runAnalyze;
        foot.append(b);
      }
    }

    if (tab === "summary") {
      const sbar = getSumBar();
      const wasHidden = sub.style.display === "none" || sub.firstChild !== sbar.node;
      if (sub.firstChild !== sbar.node || sub.childNodes.length !== 1) sub.replaceChildren(sbar.node);
      sub.style.display = "";
      sbar.sync(wasHidden);
      const entry = sumStore[sumMode];
      const doc = el("div", "yta-doc");
      if (PL_LIVE_API && !pending.summary) {
        const plInfo = PL_LIVE_API.extractPlaylistInfo(document, location.href);
        const liveOn = PL_LIVE_API.isLiveStream(document);
        if (plInfo || liveOn) {
          const ctxBar = el("div", "yta-ctxbar");
          if (plInfo) {
            const plB = el("button", "yta-inlinebtn", `📚 ${t("plBtn")} (${plInfo.count})`);
            plB.onclick = () => runPlaylistDigest();
            ctxBar.append(plB);
          }
          if (liveOn) {
            const lvB = el("button", "yta-inlinebtn", `💬 ${t("liveBtn")}`);
            lvB.onclick = () => runLiveChatDigest();
            ctxBar.append(lvB);
          }
          doc.append(ctxBar);
        }
      }
      if (!transcript && transcriptError && !pending.summary) {
        const nt = el("div", "yta-notice");
        nt.append(el("span", null, t("noCapsBanner") + " "));
        const aiL = el("button", "yta-inlinebtn", "✨ " + t("genAiSub"));
        aiL.disabled = aiSubBusy;
        aiL.onclick = () => { tab = "text"; tabIdx = 3; generateAiSubtitles(false); };
        nt.append(aiL);
        if (isMusicVid) {
          const lrL = el("button", "yta-inlinebtn", "🎵 " + t("findLyrics"));
          lrL.disabled = lrcBusy || aiSubBusy;
          lrL.onclick = () => { tab = "text"; tabIdx = 3; findSongLyricsSmart(); };
          nt.append(" ", lrL);
        }
        doc.append(nt);
      }
      if (pending.summary) {
        doc.classList.add("live");
        if (summaryLive) paintLive(doc, summaryLive);
        else doc.append(waitEl("waitSummary", pending.summary));
      } else {
        if (summaryError) doc.append(errBox(summaryError));
        if (entry && entry.text) {
          renderRich(doc, entry.text);
          if (entry.sources && entry.sources.length) {
            const src = el("div", "yta-src");
            src.append(el("span", null, t("sources") + ": "));
            entry.sources.forEach((s) => {
              const a = el("a", null, s.title || hostOf(s.uri));
              a.href = s.uri; a.target = "_blank"; a.rel = "noopener noreferrer";
              src.append(a);
            });
            doc.append(src);
          }
          const act = el("div", "yta-actrow");
          if (entry.model || entry.nativeVideo || entry.tok) {
            const tTag = entry.tok ? ` · ${fmtTok(entry.tok)} ${t("tokShort")}` : "";
            act.append(el("span", "yta-modeltag", (entry.nativeVideo ? "🎥 " : "") + (entry.model || "") + tTag));
          }
          const sTtsKey = `sum:${sumMode}`;
          const sTts = el("button", "yta-copy yta-tts" + (ttsActiveKey === sTtsKey ? " on" : ""));
          sTts.dataset.k = sTtsKey;
          sTts.title = ttsActiveKey === sTtsKey ? t("ttsStop") : t("ttsPlay");
          sTts.append(icon("volume", 14));
          sTts.onclick = () => toggleTts(sTtsKey, entry.text);
          const sPin = el("button", "yta-copy" + (isPinnedVid(getVideoId()) ? " on" : ""));
          sPin.title = isPinnedVid(getVideoId()) ? t("unpinVid") : t("pinVid");
          sPin.append(icon("pin", 14));
          sPin.onclick = () => togglePinVideo();
          const sBm = el("button", "yta-copy");
          sBm.title = t("bmAdd");
          sBm.append(icon("bookmark", 14));
          sBm.onclick = () => addBookmark(t("smSummary"), entry.text);
          const exp = el("button", "yta-copy");
          exp.title = t("exportMd");
          exp.append(icon("download", 14));
          exp.onclick = () => exportMarkdown("summary");
          const sMm = el("button", "yta-copy", "🧠");
          sMm.title = t("mmTitle");
          sMm.onclick = () => openMindMap(entry.text);
          const sPdf = el("button", "yta-copy", "PDF");
          sPdf.title = t("pdfBtn");
          sPdf.onclick = () => exportStudyPdf();
          act.append(sTts, sPin, sBm, sMm, sPdf, exp, copyBtn(() => entry.text));
          doc.append(act);
        } else if (!summaryError) {
          const emptyKey = { summary: "summaryEmpty", chapters: "emptyChapters", factcheck: "emptyFact", study: "emptyStudy" }[sumMode];
          doc.append(el("div", "yta-empty", t(emptyKey)));
        }
      }
      body.append(doc);
      foot.append(buildModelUsageBar());
      if (pending.summary) {
        const stopB = el("button", "yta-primary ghost yta-stopbtn", t("stopT"));
        stopB.prepend(icon("stop", 15));
        stopB.onclick = cancelSummary;
        foot.append(stopB);
      } else {
        const genKey = { summary: "genSummary", chapters: "genChapters", factcheck: "genFact", study: "genStudy" }[sumMode];
        const b = el("button", "yta-primary" + (entry && entry.text ? " ghost" : ""), entry && entry.text ? t("regen") : t(genKey));
        b.onclick = runSummary;
        foot.append(b);
      }
    }

    if (tab === "text") {
      const blocks = getBlocks();
      const bar = getTrBar();
      const wasHidden = sub.style.display === "none" || sub.firstChild !== bar.node;
      // Qidiruv va sinxronizatsiya qatori
      const tsRow = el("div", "yta-tsearch");
      const sBox = el("div", "yta-tsbox");
      sBox.append(icon("search", 14));
      const sIn = el("input", "yta-tsin");
      sIn.type = "text"; sIn.placeholder = t("trSearchPh"); sIn.value = trQuery;
      const sCnt = el("span", "yta-tscnt");
      const sClr = el("button", "yta-tsclr");
      sClr.append(icon("x", 12));
      sClr.style.display = trQuery ? "" : "none";
      sBox.append(sIn, sCnt, sClr);
      const followBtn = el("button", "yta-ib yta-tsb" + (trAutoFollow ? " on" : ""));
      followBtn.append(icon("target", 16));
      followBtn.title = t("trFollow");
      followBtn.onclick = () => {
        trAutoFollow = !trAutoFollow;
        followBtn.classList.toggle("on", trAutoFollow);
        if (trAutoFollow) { lastCurRow = null; syncTranscriptLine(); }
      };
      const ccBtn = el("button", "yta-ib yta-tsb yta-ccbtn" + (capMode !== "off" ? " on" : ""));
      ccBtn.append(icon("cc", 16));
      if (capMode === "bi") ccBtn.append(el("span", "yta-ccbadge", "2"));
      else if (capMode === "karaoke") ccBtn.append(el("span", "yta-ccbadge", "♪"));
      ccBtn.title = `${t("capMode")}: ${{ off: t("capOff"), orig: t("capOrig"), tr: t("capTr"), bi: t("capBi"), karaoke: t("capKaraoke") }[capMode]}`;
      ccBtn.onclick = () => {
        capMode = { off: "tr", tr: "bi", bi: "orig", orig: "karaoke", karaoke: "off" }[capMode] || "off";
        if (capMode !== "off") capLastMode = capMode;
        save({ capMode, capLastMode });
        ensureOverlayTranslation();
        applyCapLook();
        updateCapOverlay();
        settingsUI && settingsUI.sync();
        render();
      };
      if (captionTracks.length > 1) {
        const tSel = el("select", "yta-tracksel");
        tSel.title = t("trackPick");
        captionTracks.forEach((tr, idx) => {
          const opt = document.createElement("option");
          opt.value = String(idx);
          const lbl = tr.name?.simpleText || tr.name?.runs?.map((r) => r.text).join("") || tr.languageCode || `Track ${idx + 1}`;
          opt.textContent = lbl + (tr.kind === "asr" ? " (auto)" : "");
          if (idx === activeTrackIdx) opt.selected = true;
          tSel.append(opt);
        });
        tSel.onchange = () => switchCaptionTrack(Number(tSel.value));
        tsRow.append(sBox, tSel, followBtn, ccBtn);
      } else {
        tsRow.append(sBox, followBtn, ccBtn);
      }
      sub.replaceChildren(bar.node, tsRow);
      sub.style.display = "";
      bar.sync(wasHidden);
      const ab = el("div", "yta-aisubbar");
      const badgeTxt = subSource === "lrclib"
        ? `🎵 ${t("lyricsBadge")} (${transcript.length})`
        : isAiSub
        ? `✨ ${t("aiSubBadge")} (${transcript.length})`
        : `${t("tabText")} (${transcript.length})`;
      ab.append(el("span", "yta-aisubtag", badgeTxt));
      const expRow = el("div", "yta-subexprow");
      if (isMusicVid && subSource !== "lrclib") {
        const lrcBtn = el("button", "yta-inlinebtn", "🎵 " + t("findLyrics"));
        lrcBtn.disabled = lrcBusy || aiSubBusy;
        lrcBtn.onclick = () => findSongLyricsSmart();
        expRow.append(lrcBtn);
      }
      if (isAiSub && subSource === "gemini") {
        const lastT = transcript.length ? transcript[transcript.length - 1].t : 0;
        const vDur = (getVideoEl()?.duration && isFinite(getVideoEl().duration) ? getVideoEl().duration : 0) || (videoMeta && videoMeta.length) || 0;
        if (aiSubBusy) {
          expRow.append(spinner(13), el("span", null, aiSubProgTxt || t("genAiSubBusy")));
        } else if (!vDur || lastT < vDur - 30) {
          const cb = el("button", "yta-inlinebtn", t("genAiSubCont"));
          cb.onclick = () => generateAiSubtitles(true, { music: isMusicVid, autoContinue: false });
          expRow.append(cb);
        }
      }
      const lrcExp = el("button", "yta-inlinebtn", t("expLrc"));
      lrcExp.onclick = () => exportSubtitleFile("lrc");
      const srtExp = el("button", "yta-inlinebtn", t("expSrt"));
      srtExp.onclick = () => exportSubtitleFile("srt");
      expRow.append(lrcExp, srtExp);
      ab.append(expRow);
      body.append(ab);
      if (aiSubErrMsg) body.append(errBox(aiSubErrMsg));
      if (trLang !== "orig") {
        const st = trStore[trLang];
        if (trPending === trLang) {
          const pw = el("div", "yta-wait yta-trwait");
          const stopTr = el("button", "yta-retry", t("stopT"));
          stopTr.onclick = cancelTranslate;
          pw.append(spinner(15), el("span", "yta-wt", t("trProgress").replace("{i}", String(trProg.i)).replace("{n}", String(trProg.n))), stopTr);
          body.append(pw);
        } else if (!st || !st.done) {
          body.append(el("div", "yta-hint yta-pad", t("trWarn").replace("{n}", String(trChunks(blocks).length))));
        }
        if (trError) {
          body.append(errBox(trError));
          const rb = el("button", "yta-wide", t("trRetry"));
          rb.onclick = () => runTranslate(trLang);
          body.append(rb);
        }
      }
      const listBox = el("div", "yta-trlist");
      body.append(listBox);
      paintTranscriptRows(listBox, sCnt);
      sIn.oninput = () => {
        trQuery = sIn.value;
        sClr.style.display = trQuery ? "" : "none";
        paintTranscriptRows(listBox, sCnt);
      };
      sIn.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === "Escape") { trQuery = ""; sIn.value = ""; sClr.style.display = "none"; paintTranscriptRows(listBox, sCnt); }
      };
      sClr.onclick = () => { trQuery = ""; sIn.value = ""; sClr.style.display = "none"; paintTranscriptRows(listBox, sCnt); sIn.focus(); };
    }

    if (tab === "qa") {
      body.append(chatNodes());
      let strip = null;
      if (attachedFrames.length) {
        strip = el("div", "yta-frames");
        attachedFrames.forEach((f, idx) => {
          const item = el("div", "yta-fthumb");
          const img = document.createElement("img");
          img.src = f.thumb || `data:${f.mimeType};base64,${f.data}`;
          const ts = el("span", "yta-fts", f.at);
          const rm = el("button", "yta-frm");
          rm.append(icon("x", 10));
          rm.onclick = () => { attachedFrames.splice(idx, 1); render(); };
          item.append(img, ts, rm);
          strip.append(item);
        });
      }
      // Cross-Video Pin paneli
      const otherPins = pinnedVideos.filter((p) => p.vid && p.vid !== getVideoId());
      if (otherPins.length) {
        const pbar = el("div", "yta-pinbar");
        const ptxt = el("span", "yta-pintxt", `📌 ${t("pinBarLbl")} ${otherPins.map((p) => p.title.slice(0, 22)).join(", ")}`);
        const cmpB = el("button", "yta-pinact", t("pinCompare"));
        cmpB.onclick = () => runQuestion(t("pinCompareQ"));
        const clrP = el("button", "yta-updx", "×");
        clrP.onclick = () => { pinnedVideos = pinnedVideos.filter((p) => p.vid === getVideoId()); persistPinned(); render(); };
        pbar.append(ptxt, cmpB, clrP);
        foot.append(pbar);
      }
      if (presetsMenuOpen) {
        const pm = el("div", "yta-presetpop");
        customPrompts.forEach((p) => {
          const b = el("button", "yta-pitem", "✦ " + p.label);
          b.title = p.prompt;
          b.onclick = () => { presetsMenuOpen = false; runQuestion(p.prompt); };
          pm.append(b);
        });
        foot.append(pm);
      }
      if (moreMenuOpen) {
        const mp = el("div", "yta-morepop");
        const mkP = (icoName, lbl, active, fn, dis) => {
          const b = el("button", "yta-pillbtn" + (active ? " on" : ""));
          b.append(icon(icoName, 12), el("span", null, lbl));
          b.disabled = !!dis;
          b.onclick = () => { fn(); };
          return b;
        };
        const commLbl = { uz: "Izohlar", ru: "Комментарии", en: "Comments" }[lang] || "Comments";
        mp.append(
          mkP("eye", t("sVision"), useVision, () => { useVision = !useVision; save({ useVision }); settingsUI && settingsUI.sync(); render(); }),
          mkP("comment", commLbl, useComments, () => { useComments = !useComments; save({ useComments }); render(); }),
          mkP("wand", t("presetsBtn"), presetsMenuOpen, () => { presetsMenuOpen = !presetsMenuOpen; moreMenuOpen = false; render(); }),
          mkP("pin", isPinnedVid(getVideoId()) ? t("unpinVid") : t("pinVid"), isPinnedVid(getVideoId()), () => { moreMenuOpen = false; togglePinVideo(); }),
          mkP("download", t("exportMd"), false, () => { moreMenuOpen = false; exportMarkdown("qa"); }, !chat.length),
          mkP("trash", t("clearChat"), false, () => {
            moreMenuOpen = false;
            chat = []; renderedLen = 0; saveChat(getVideoId()); render();
          }, !!pending.qa || !chat.length)
        );
        foot.append(mp);
      }
      if (strip) foot.append(strip);

      // Yagona Zamonaviy AI Composer Kartasi (.yta-compbox)
      const compBox = el("div", "yta-compbox");
      const ta = el("textarea");
      ta.placeholder = t("askPh");
      ta.rows = 1;
      ta.value = draft;
      const fitTa = () => {
        ta.style.height = "auto";
        ta.style.height = clamp(ta.scrollHeight, 40, 140) + "px";
      };
      ta.oninput = () => {
        draft = ta.value;
        fitTa();
        send.classList.toggle("ready", !!draft.trim() && !pending.qa);
      };
      if (draft) requestAnimationFrame(fitTa);

      const bar = el("div", "yta-compbar");
      // 1-bosishda javob rejimini almashtirish pilli
      const modeOrder = Object.keys(MODES);
      const modePill = el("button", "yta-pillbtn on", t("m_" + answerMode) + " ▾");
      modePill.title = t("mh_" + answerMode);
      modePill.onclick = () => {
        answerMode = modeOrder[(modeOrder.indexOf(answerMode) + 1) % modeOrder.length];
        save({ answerMode });
        settingsUI && settingsUI.sync();
        render();
      };
      // Ixcham tezkor model tanlovi
      const mSel = el("select", "yta-msel-mini");
      mSel.title = t("quickModel");
      const mOpts = quickModelInfo.options && quickModelInfo.options.length ? quickModelInfo.options : [{ value: "", label: "Avto" }];
      mOpts.forEach((o) => {
        const op = document.createElement("option");
        op.value = o.value;
        op.textContent = o.label.replace(/^Avto \((.+)\)$/, "$1");
        if (o.value === (quickModelInfo.quickModel || "")) op.selected = true;
        mSel.append(op);
      });
      mSel.onchange = async () => {
        try {
          const r = await chrome.runtime.sendMessage({ type: "set-quick-model", value: mSel.value });
          if (r && Array.isArray(r.options)) quickModelInfo = r;
          updateChromeBar();
          showToast(mSel.options[mSel.selectedIndex]?.textContent || "Avto", "fwd");
        } catch (_) {}
      };
      // 4 ta asosiy ixcham vosita + "..." menyu
      const globe = el("button", "yta-cib" + (useSearch ? " on" : ""));
      globe.append(icon("globe", 15));
      globe.title = useSearch ? t("searchOn") : t("searchOff");
      globe.onclick = () => { useSearch = !useSearch; save({ useSearch }); globe.classList.toggle("on", useSearch); settingsUI && settingsUI.sync(); };

      const camBtn = el("button", "yta-cib" + (attachedFrames.length ? " on" : ""));
      camBtn.append(icon("camera", 15));
      if (attachedFrames.length) camBtn.append(el("span", "yta-ccbadge", String(attachedFrames.length)));
      camBtn.title = t("pinFrame");
      camBtn.onclick = () => {
        if (attachedFrames.length >= 4) { showToast(t("pinMax"), "back"); return; }
        const f = captureFrame(true);
        if (!f) { showToast(t("pinFail"), "back"); return; }
        attachedFrames.push(f);
        render();
      };

      const cropBtn = el("button", "yta-cib");
      cropBtn.append(icon("crop", 15));
      cropBtn.title = t("cropFrame");
      cropBtn.onclick = () => startRegionCrop();

      const micBtn = el("button", "yta-cib yta-mic" + (voiceListening ? " on" : ""));
      micBtn.append(icon("mic", 15));
      micBtn.title = voiceListening ? t("voiceStop") : t("voiceStart");

      const moreBtn = el("button", "yta-cib" + (moreMenuOpen || presetsMenuOpen ? " on" : ""));
      moreBtn.append(icon("moreH", 15));
      moreBtn.title = t("moreTools");
      moreBtn.onclick = () => { moreMenuOpen = !moreMenuOpen; presetsMenuOpen = false; render(); };

      const send = el("button", "yta-send");
      micBtn.onclick = () => toggleVoiceInput(ta, fitTa, send);
      if (sendFlash) {
        const arrow = icon("up", 18); arrow.classList.add("yta-fly");
        const stp = icon("stop", 16); stp.classList.add("yta-popin", "yta-stopi");
        send.append(arrow, stp);
        sendFlash = false;
      } else if (pending.qa) {
        const stp = icon("stop", 16); stp.classList.add("yta-stopi");
        send.append(stp);
      } else send.append(icon("up", 18));
      send.classList.toggle("stop", !!pending.qa);
      send.classList.toggle("ready", !!draft.trim() && !pending.qa);
      if (pending.qa) send.title = t("stopT");
      const go = () => {
        if (pending.qa) return;
        const q = ta.value.trim();
        if (!q) return;
        presetsMenuOpen = false; moreMenuOpen = false;
        const r = ta.getBoundingClientRect();
        sendFrom = { left: r.left, right: r.right, top: r.top, height: r.height };
        runQuestion(q);
      };
      send.onclick = () => (pending.qa ? cancelQuestion() : go());
      ta.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(); }
      };
      bar.append(modePill, mSel, globe, camBtn, cropBtn, micBtn, moreBtn, send);
      compBox.append(ta, bar);
      foot.append(compBox);
      const stU = quickModelInfo.usageStats || { reqs: 0, inTok: 0, outTok: 0 };
      const totTok = (stU.inTok || 0) + (stU.outTok || 0);
      if (stU.reqs > 0 || totTok > 0) {
        const fm = el("div", "yta-footmeta");
        fm.append(el("span", "yta-usagepill", `${t("usageDay")}: ${stU.reqs} ${t("reqShort")} · ${fmtTok(totTok)} ${t("tokShort")}`), el("span", null, "Alt+K"));
        foot.append(fm);
      }
      if (!pending.qa && !moreMenuOpen && !presetsMenuOpen && lastTab !== "qa") setTimeout(() => ta.focus(), 0);
    }

    if (tab === "qa") {
      if (!userScrolledUp || sendFrom || lastTab !== "qa") {
        const users = body.querySelectorAll(".yta-bubble.user");
        const lastU = users[users.length - 1];
        const target = lastU ? Math.max(0, lastU.offsetTop - 14) : 0;
        if (anim && lastTab === "qa" && !swapAnim && !sendFrom && prevTop > 0 && Math.abs(target - prevTop) > 4) {
          body.scrollTop = Math.min(prevTop, Math.max(0, body.scrollHeight - body.clientHeight));
          body.scrollTo({ top: target, behavior: "smooth" });
        } else body.scrollTop = target;
      } else {
        body.scrollTop = prevTop;
      }
    } else if (lastTab !== tab) {
      body.scrollTop = 0;
    } else {
      body.scrollTop = prevTop;
    }
    renderSplitTranscript();
    lastTab = tab;
    playSwap();
    if (tab === "qa") playFlip();
  }

  const isOpen = () => panel.classList.contains("open") && !panel.classList.contains("closing");
  // Panel ikonkadan "sizib chiqadi" (aylana ochilishi + ikonka nuqtasidan kengayish), yopilganda unga "singib ketadi"
  let panelAnim = null, panelTok = 0;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function runPanelAnim(opening) {
    panel.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).forEach((a) => a.cancel());
    panel.style.transformOrigin = "";
    panelAnim = null;
    if (!anim || reducedMotion()) return Promise.resolve();
    let a;
    if (animLevel === "soft") {
      a = panel.animate(
        opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
        { duration: opening ? 160 : 120, easing: "ease-out", fill: opening ? "none" : "forwards" }
      );
    } else {
      // Panel ikonka nuqtasidan o'sib chiqadi (bir tekis masshtab + shaffoflik): faqat compositor xossalari, shuning uchun silliq
      const p = panel.getBoundingClientRect(), bb = btn.getBoundingClientRect();
      panel.style.transformOrigin = `${(bb.left + bb.width / 2 - p.left).toFixed(1)}px ${(bb.top + bb.height / 2 - p.top).toFixed(1)}px`;
      a = panel.animate(
        opening
          ? [{ opacity: 0, transform: "scale(.72)" }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: "none" }]
          : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.8)" }],
        { duration: opening ? 240 : 160, easing: opening ? "cubic-bezier(.2, .9, .25, 1)" : "cubic-bezier(.4, 0, 1, 1)", fill: opening ? "none" : "forwards" }
      );
    }
    panelAnim = a;
    panel.style.willChange = "transform, opacity";
    return a.finished.catch(() => {}).then(() => { if (panelAnim === a) { panel.style.willChange = ""; if (opening) panel.style.transformOrigin = ""; } });
  }
  async function openPanel(open) {
    clearTimeout(closeT);
    btn.classList.toggle("active", open);
    if (!open) {
      if (capturing) endCapture();
      if (audioUiHandle) { audioUiHandle.stop(); audioUiHandle = null; }
      setStudio(false, false);
      setDrawer(false);
      setLibrary(false);
      stopVoiceInput();
      if (!panel.classList.contains("open") || panel.classList.contains("closing")) return;
      const tok = ++panelTok;
      panel.classList.add("closing");
      const done = () => {
        if (tok !== panelTok) return;
        panel.classList.remove("open", "closing");
        panel.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).forEach((a) => a.cancel());
        panel.style.transformOrigin = "";
        panel.style.willChange = "";
        if (anim) { btn.classList.remove("pop"); btn.classList.remove("gulp"); void btn.offsetWidth; btn.classList.add("gulp"); }
      };
      closeT = setTimeout(done, 600); // zaxira: animatsiya tugamasa ham panel yopiladi
      runPanelAnim(false).then(done);
      return;
    }
    panelTok++;
    panel.classList.remove("closing");
    applyPanelSize(); // Ochilishdan oldin joriy ekran/monitor o'lchamiga aniq moslashib oladi!
    panel.classList.add("open");
    runPanelAnim(true).then(() => ensurePanelInViewport());
    refreshKeyStatus();
    refreshQuickModels();
    swapAnim = false; // tarkib darhol ko'rinadi: ochilishda kutish yo'q
    tabThumbInstant = true;
    applyGlow();
    await loadCached();
    render();
    if (getVideoId() && transcript === null && !transcriptError) {
      await loadTranscript();
      ensureOverlayTranslation();
      updateCapOverlay();
      render();
    }
  }

  // Sozlamalar paneli
  const keyBtn = el("button", "yta-primary ghost");
  keyBtn.onclick = () => chrome.runtime.sendMessage({ type: "open-options" });
  sheetFoot.append(keyBtn);
  function fillSheet() {
    sheetTitle.replaceChildren(icon("gear", 18), el("span", null, t("settings")));
    keyBtn.textContent = t("sKey");
  }
  function rebuildSettings() {
    const keep = sheetBody.scrollTop;
    settingsUI = buildSettings();
    sheetBody.replaceChildren(settingsUI.root);
    fillSheet();
    settingsUI.sync(true);
    sheetBody.scrollTop = keep;
  }
  function setDrawer(open, keepPreview = false) {
    if (open === showSettings) return;
    if (!open && capturing) endCapture();
    if (!open && !keepPreview && previewStyleId) cancelStylePreview(true);
    if (open && studioOpen) setStudio(false, true);
    if (open && showLibrary) setLibrary(false);
    showSettings = open;
    if (open) {
      if (!settingsUI || settingsUI.lang !== lang || !sheetBody.contains(settingsUI.root)) rebuildSettings();
      else { fillSheet(); settingsUI.sync(true); }
      sheetBody.scrollTop = 0;
    }
    clip.classList.toggle("drawer-open", open);
    gearBtn.classList.toggle("on", open);
    if (anim) { gearBtn.classList.remove("press"); void gearBtn.offsetWidth; gearBtn.classList.add("press"); }
  }
  function renderLibrary() {
    libTitleEl.replaceChildren(icon("book", 17), el("span", null, t("libTitle")));
    libBody.replaceChildren();
    const tabs = el("div", "yta-libtabs");
    const dueCards = VOCAB_API ? VOCAB_API.getDueCards(vocab, Date.now(), { includeLapsed: vcReviewOn }) : [];
    const bAll = el("button", "yta-libtab" + (libTab === "all" ? " on" : ""), t("libTitle"));
    const bBm = el("button", "yta-libtab" + (libTab === "bm" ? " on" : ""), t("bmTitle"));
    const bVc = el("button", "yta-libtab" + (libTab === "vc" ? " on" : ""), `${t("vcTab")}${dueCards.length ? ` (${dueCards.length})` : ""}`);
    bAll.onclick = () => { libTab = "all"; renderLibrary(); };
    bBm.onclick = () => { libTab = "bm"; renderLibrary(); };
    bVc.onclick = () => { libTab = "vc"; renderLibrary(); };
    tabs.append(bAll, bBm, bVc);
    libBody.append(tabs);

    if (libTab === "vc") {
      if (VOCAB_API) {
        const stSum = VOCAB_API.computeStudySummary(studyStats);
        const stGrid = el("div", "yta-vc-stats");
        const addStat = (k, v) => {
          const box = el("div", "yta-vc-stat");
          box.append(el("div", "yta-vc-sk", k), el("div", "yta-vc-sv", v));
          stGrid.append(box);
        };
        addStat(t("vcStreak"), `🔥 ${stSum.streak}d`);
        addStat(t("vcToday"), `${stSum.today.phrases + stSum.today.reviews}`);
        addStat(t("shMicScore"), stSum.avgScore != null ? `${stSum.avgScore}%` : `${vocab.length}`);
        libBody.append(stGrid);
      }

      const actBar = el("div", "yta-ctxbar");
      const bStart = el("button", "yta-inlinebtn" + (vcReviewOn ? " on" : ""), vcReviewOn ? t("shStop") : `🎴 ${t("vcReviewStart")} (${dueCards.length})`);
      bStart.disabled = !dueCards.length && !vcReviewOn;
      bStart.onclick = () => { vcReviewOn = !vcReviewOn; vcReveal = false; renderLibrary(); };
      const bAnki = el("button", "yta-inlinebtn", `⬇ ${t("vcAnki")}`);
      bAnki.disabled = !vocab.length;
      bAnki.onclick = () => {
        if (!VOCAB_API || !vocab.length) return;
        const tsv = VOCAB_API.toAnkiTsv(vocab);
        const blob = new Blob([tsv], { type: "text/tab-separated-values;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `yt-assistant-anki-${VOCAB_API.dateKey()}.tsv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      };
      actBar.append(bStart, bAnki);
      libBody.append(actBar);

      if (vcReviewOn) {
        if (!dueCards.length) {
          vcReviewOn = false;
          libBody.append(el("div", "yta-empty", t("vcDone")));
        } else {
          const card = dueCards[0];
          const fbox = el("div", "yta-vc-card");
          fbox.append(el("div", "yta-vc-word", card.word));
          if (card.context) fbox.append(el("div", "yta-vc-ctx", `"${card.context}"`));
          if (!vcReveal) {
            const showB = el("button", "yta-primary", t("vcShowAns"));
            showB.onclick = () => { vcReveal = true; renderLibrary(); };
            fbox.append(showB);
          } else {
            fbox.append(el("div", "yta-vc-ans", card.translation || "—"));
            const rRow = el("div", "yta-vc-rates");
            const addRate = (lbl, q, cls) => {
              const rb = el("button", cls, lbl);
              rb.type = "button";
              rb.onclick = () => {
                if (!VOCAB_API) return;
                const upd = VOCAB_API.reviewCard(card, q);
                vocab = vocab.map((x) => (x.id === card.id ? upd : x));
                persistVocab();
                recordStudyEvent("review");
                vcReveal = false;
                renderLibrary();
              };
              rRow.append(rb);
            };
            addRate(t("vcAgain"), 0, "r-again");
            addRate(t("vcHard"), 3, "r-hard");
            addRate(t("vcGood"), 4, "r-good");
            addRate(t("vcEasy"), 5, "r-easy");
            fbox.append(rRow);
          }
          libBody.append(fbox);
        }
      }

      if (!vocab.length) {
        libBody.append(el("div", "yta-empty", t("vcEmpty")));
        return;
      }
      const sIn = el("input", "yta-cpin yta-libsearch");
      sIn.type = "text"; sIn.placeholder = t("libSearchPh"); sIn.value = vcSearch;
      sIn.onkeydown = (e) => e.stopPropagation();
      const vcList = el("div", "yta-liblist");
      const paintVc = () => {
        vcList.replaceChildren();
        const q = vcSearch.trim().toLowerCase();
        const filtered = vocab.filter((c) => !q || `${c.word} ${c.translation} ${c.context}`.toLowerCase().includes(q));
        filtered.slice(0, 120).forEach((c) => {
          const card = el("div", "yta-libcard");
          const top = el("div", "yta-libtop");
          const spk = el("button", "yta-ib", "🔊");
          spk.title = t("wordSpeak");
          spk.onclick = () => speakShort(c.word);
          const del = el("button", "yta-ib yta-cpdel");
          del.append(icon("x", 13));
          del.onclick = () => { vocab = VOCAB_API ? VOCAB_API.deleteCard(vocab, c.id) : vocab.filter((x) => x.id !== c.id); persistVocab(); renderLibrary(); };
          top.append(el("strong", "yta-libname", c.word), spk, del);
          card.append(top);
          if (c.translation) card.append(el("div", "yta-libsub", c.translation));
          const meta = el("div", "yta-libmeta");
          meta.textContent = `${c.context ? `"${c.context.slice(0, 90)}" · ` : ""}reps:${c.reps || 0} · int:${c.interval || 0}d`;
          card.append(meta);
          vcList.append(card);
        });
      };
      sIn.oninput = () => { vcSearch = sIn.value; paintVc(); };
      libBody.append(sIn, vcList);
      paintVc();
      return;
    }

    if (libTab === "bm") {
      const vid = getVideoId();
      if (vid) {
        const addRow = el("div", "yta-bmadd");
        const nIn = el("input", "yta-cpin");
        nIn.type = "text"; nIn.placeholder = t("bmNotePh");
        nIn.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") { addBookmark(nIn.value); nIn.value = ""; } };
        const nBtn = el("button", "yta-updbtn", "+ " + fmt(getVideoEl()?.currentTime || 0));
        nBtn.onclick = () => { addBookmark(nIn.value); nIn.value = ""; };
        addRow.append(nIn, nBtn);
        libBody.append(addRow);
      }
      const list = (vid && bookmarks[vid]) || [];
      if (!list.length) { libBody.append(el("div", "yta-empty", t("bmEmpty"))); return; }
      list.forEach((bm) => {
        const card = el("div", "yta-libcard");
        const top = el("div", "yta-libtop");
        const ts = el("a", "yta-ts", `[${fmt(bm.t)}]`);
        ts.href = "#";
        ts.onclick = (e) => { e.preventDefault(); seek(bm.t); setLibrary(false); };
        const del = el("button", "yta-ib yta-cpdel");
        del.title = t("bmDel"); del.append(icon("x", 13));
        del.onclick = () => deleteBookmark(vid, bm.id);
        top.append(ts, el("strong", "yta-libname", bm.note || ""), del);
        card.append(top);
        if (bm.text) card.append(el("div", "yta-libsub", bm.text.slice(0, 220)));
        libBody.append(card);
      });
      return;
    }

    const sIn = el("input", "yta-cpin yta-libsearch");
    sIn.type = "text"; sIn.placeholder = t("libSearchPh"); sIn.value = libSearch;
    sIn.onkeydown = (e) => e.stopPropagation();
    sIn.oninput = () => { libSearch = sIn.value; paintLibItems(); };
    const listWrap = el("div", "yta-liblist");
    libBody.append(sIn, listWrap);

    const paintLibItems = () => {
      listWrap.replaceChildren();
      const q = libSearch.trim().toLowerCase();
      const items = Object.values(videoIndex)
        .filter((it) => {
          if (!q) return true;
          const bms = (bookmarks[it.vid] || []).map((b) => b.note + " " + b.text).join(" ");
          return `${it.title} ${it.channel} ${bms}`.toLowerCase().includes(q);
        })
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      if (!items.length) { listWrap.append(el("div", "yta-empty", t("libEmpty"))); return; }
      items.forEach((it) => {
        const card = el("div", "yta-libcard");
        const top = el("div", "yta-libtop");
        const a = el("a", "yta-libname", it.title || it.vid);
        a.href = `https://www.youtube.com/watch?v=${it.vid}`;
        a.target = "_blank"; a.rel = "noopener";
        top.append(a);
        const meta = el("div", "yta-libmeta");
        const parts = [];
        if (it.channel) parts.push(it.channel);
        if (it.hasSum) parts.push(t("libSum"));
        if (it.chatCount) parts.push(`${it.chatCount} ${t("libQa")}`);
        if (it.bmCount) parts.push(`${it.bmCount} ${t("libBm")}`);
        meta.textContent = parts.join(" · ");
        const acts = el("div", "yta-libacts");
        const pinB = el("button", "yta-inlinebtn" + (isPinnedVid(it.vid) ? " on" : ""), (isPinnedVid(it.vid) ? "📌 " + t("unpinVid") : "📌 " + t("pinVid")));
        pinB.onclick = () => togglePinVideo(it.vid);
        const expB = el("button", "yta-inlinebtn", t("libExpAll"));
        expB.onclick = () => exportVideoFullMd(it.vid);
        const delB = el("button", "yta-inlinebtn danger", t("libDel"));
        delB.onclick = async () => {
          delete videoIndex[it.vid];
          delete bookmarks[it.vid];
          pinnedVideos = pinnedVideos.filter((p) => p.vid !== it.vid);
          persistVideoIndex(); persistBookmarks(); persistPinned();
          const rmKs = [
            ...["summary", "chapters", "factcheck", "study"].flatMap((m) => ["uz", "ru", "en"].map((l) => sumKey(it.vid, l, m))),
            ...["music", "deep", "score"].flatMap((m) => ["uz", "ru", "en"].map((l) => anKey(it.vid, l, m))),
            ...["uz", "ru", "en"].map((l) => `tr:${it.vid}:${l}`),
            ...["orig", "uz", "ru", "en"].map((l) => `aisub:${it.vid}:${l}`),
            `chat:${it.vid}`,
            `an:${it.vid}`,
          ];
          chrome.storage.local.remove(rmKs).catch(() => {});
          paintLibItems();
        };
        acts.append(pinB, expB, delB);
        card.append(top, meta, acts);
        listWrap.append(card);
      });
    };
    paintLibItems();
  }
  function setLibrary(open) {
    if (open === showLibrary) return;
    if (open && showSettings) setDrawer(false);
    showLibrary = open;
    if (open) renderLibrary();
    clip.classList.toggle("lib-open", open);
    libHeadBtn.classList.toggle("on", open);
  }
  libClose.onclick = () => setLibrary(false);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mindMapModal && mindMapModal.classList.contains("show")) {
      e.stopPropagation();
      closeMindMap();
    }
  });
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (mindMapModal && mindMapModal.classList.contains("show")) { e.stopPropagation(); closeMindMap(); }
      else if (cmdOpen) { e.stopPropagation(); setCmdPalette(false); }
      else if (studioOpen) { e.stopPropagation(); setStudio(false, false); }
      else if (previewStyleId) { e.stopPropagation(); cancelStylePreview(false); }
      else if (showSettings) { e.stopPropagation(); setDrawer(false); }
      else if (showLibrary) { e.stopPropagation(); setLibrary(false); }
    }
  });

  // Tugma YouTube pleyeri ichida bo'lsa, pleyerga bosish o'tib ketmasin
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup"].forEach((ev) =>
    btn.addEventListener(ev, (e) => e.stopPropagation())
  );
  btn.onclick = () => {
    if (anim) { btn.classList.remove("gulp"); btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop"); }
    openPanel(!isOpen());
    btn.blur();
  };
  xBtn.onclick = () => openPanel(false);
  gearBtn.onclick = () => setDrawer(!showSettings);
  scrim.onclick = () => { setDrawer(false); setLibrary(false); };
  sheetClose.onclick = () => setDrawer(false);
  tabBtns.forEach((b) => (b.onclick = () => {
    const ni = ["summary", "analyze", "qa", "text", "audio"].indexOf(b.dataset.tab);
    swapDir = ni >= tabIdx ? "fwd" : "back";
    tabIdx = ni;
    tab = b.dataset.tab;
    swapAnim = true;
    render();
  }));

  // Interfeys sarlavhasidan ushlab surish (ekran chegarasidan chiqib ketmaydi; 2x bosish -> Avto moslash)
  head.addEventListener("dblclick", (e) => {
    if (e.target && e.target.closest("button")) return;
    resetPanelAutoFit(false);
  });
  head.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || (e.target && e.target.closest("button"))) return;
    e.preventDefault();
    const r = panel.getBoundingClientRect();
    const st = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height, moved: false };
    try { head.setPointerCapture(e.pointerId); } catch (_) {}
    const move = (ev) => {
      const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
      if (!st.moved && Math.hypot(dx, dy) < 4) return;
      if (!st.moved) {
        st.moved = true;
        panel.classList.add("dragging");
      }
      const { vw, vh } = getViewportBox();
      const nx = clamp(Math.round(st.left + dx), 8, Math.max(8, vw - st.w - 8));
      const ny = clamp(Math.round(st.top + dy), 8, Math.max(8, vh - st.h - 8));
      panelPos = { x: nx, y: ny };
      panel.dataset.customPos = "1";
      panel.style.left = nx + "px";
      panel.style.top = ny + "px";
      panel.style.right = "auto";
      panel.style.bottom = "auto";
    };
    const up = () => {
      head.removeEventListener("pointermove", move);
      head.removeEventListener("pointerup", up);
      head.removeEventListener("pointercancel", up);
      panel.classList.remove("dragging");
      if (st.moved && panelPos) {
        applyPanelSize();
        save({ panelPos });
        settingsUI && settingsUI.sync();
      }
    };
    head.addEventListener("pointermove", move);
    head.addEventListener("pointerup", up);
    head.addEventListener("pointercancel", up);
  });

  // Interfeys o'lchamini qo'lda o'zgartirish: burchak (grip) va barcha chetlardan (edgeX/Y/X2/Y2) ekran ichida erkin tortish
  const bindPanelResize = (handleEl, axis, opposite = false) => {
    handleEl.addEventListener("dblclick", () => {
      resetPanelAutoFit(false);
    });
    handleEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const r = panel.getBoundingClientRect();
      const b = getPanelBounds();
      const st = { x: e.clientX, y: e.clientY, w: r.width, h: r.height, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      const isCustom = b.custom;
      const fromRight = isCustom ? opposite : (placement === "classic" || placement === "br" || placement === "tr");
      const fromBottom = isCustom ? opposite : (placement === "classic" || placement === "br" || placement === "bl");
      try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
      panel.classList.add("resizing");
      sizeBadge.classList.add("show");
      const move = (ev) => {
        const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
        const cur = getPanelBounds();
        if (axis === "both" || axis === "x") {
          const rawW = st.w + (fromRight ? -dx : dx);
          const maxHereW = isCustom ? (fromRight ? st.right - 8 : cur.vw - st.left - 8) : cur.maxW;
          const nw = Math.round(clamp(rawW, cur.minW, Math.max(cur.minW, Math.min(cur.maxW, maxHereW))));
          panelW = nw;
          if (isCustom && fromRight) panelPos = { x: Math.max(8, Math.round(st.right - nw)), y: panelPos ? panelPos.y : Math.round(st.top) };
        }
        if (axis === "both" || axis === "y") {
          const rawH = st.h + (fromBottom ? -dy : dy);
          const maxHereH = isCustom ? (fromBottom ? st.bottom - 8 : cur.vh - st.top - 8) : cur.maxH;
          const nh = Math.round(clamp(rawH, cur.minH, Math.max(cur.minH, Math.min(cur.maxH, maxHereH))));
          panelH = nh;
          if (isCustom && fromBottom) panelPos = { x: panelPos ? panelPos.x : Math.round(st.left), y: Math.max(8, Math.round(st.bottom - nh)) };
        }
        panelScreen = { vw: cur.vw, vh: cur.vh };
        applyPanelSize();
        const eff = getEffectivePanelSize();
        sizeBadge.textContent = `${eff.w} × ${eff.h}`;
      };
      const up = () => {
        sizeBadge.classList.remove("show");
        handleEl.removeEventListener("pointermove", move);
        handleEl.removeEventListener("pointerup", up);
        handleEl.removeEventListener("pointercancel", up);
        panel.classList.remove("resizing");
        save({ panelW, panelH, panelPos, panelScreen });
        settingsUI && settingsUI.sync();
      };
      handleEl.addEventListener("pointermove", move);
      handleEl.addEventListener("pointerup", up);
      handleEl.addEventListener("pointercancel", up);
    });
  };
  bindPanelResize(grip, "both", false);
  bindPanelResize(edgeX, "x", false);
  bindPanelResize(edgeY, "y", false);
  bindPanelResize(edgeX2, "x", true);
  bindPanelResize(edgeY2, "y", true);
  // O'lcham yoki ko'rinish o'zgarganda sirpanuvchi thumb'lar joyini qayta hisoblaydi
  new ResizeObserver(() => {
    if (!panel.classList.contains("open")) return;
    placeTabThumb(true);
    settingsUI && settingsUI.sync(true);
    if (sumBarCache) sumBarCache.ctl.sync(true);
    if (trBarCache) trBarCache.ctl.sync(true);
  }).observe(panel);

  // ---------- Video tezligi: tugmalar va suzuvchi tablo ----------
  const KEYDEF = {
    up: { c: "BracketRight", k: "]", m: 0 },
    down: { c: "BracketLeft", k: "[", m: 0 },
    preset: { c: "Backslash", k: "\\", m: 0 },
    normal: { c: "Equal", k: "=", m: 0 },
    fwd: { c: "Quote", k: "'", m: 0 },
    back: { c: "Semicolon", k: ";", m: 0 },
    loop: { c: "KeyL", k: "L", m: 2 },
    loopFull: { c: "KeyL", k: "L", m: 6 },
    loopMenu: { c: "KeyR", k: "R", m: 2 },
    sub: { c: "KeyC", k: "C", m: 2 },
    shadow: { c: "KeyS", k: "S", m: 2 },
  };
  let spdStep = 0.1, spdPreset = 2, skipFwd = 2, skipBack = 2;
  let hudOn = true, hudMode = "full", hudPos = null, hudEditOpen = false; // hudMode: full | mini | pill
  let hudColor = "";
  let hudScale = 1, hudFs = 26, hudStyle = "glass", hudFont = "", hudXSign = "×", hudDec = ".";
  const HUD_STYLES = [["glass", "hsGlass"], ["light", "hsLight"], ["solid", "hsSolid"], ["text", "hsText"], ["neon", "hsNeon"]];
  let keys = JSON.parse(JSON.stringify(KEYDEF));
  let capturing = null; // hozir tugma biriktirilayotgan amal

  const round2 = (v) => Math.round(v * 100) / 100;
  const fmtRate = (r) => String(+round2(r).toFixed(2));
  const curRate = () => { const v = getVideoEl(); return v ? v.playbackRate : 1; };

  // Video ustida qisqa vaqt ko'rinadigan "toast" (YouTube'ning o'ziniki kabi)
  toast = el("div");
  toast.id = "yta-toast";
  let toastT = 0;
  // Son + "×" alohida spanlarda: bir xil shrift, to'g'ri o'lcham va vertikal tekislash
  function setRateNode(node, r) {
    const n = fmtRate(r).replace(".", hudDec);
    let a = node.querySelector(".yta-n"), x = node.querySelector(".yta-xm");
    if (!a || !x) {
      node.replaceChildren();
      a = el("span", "yta-n");
      x = el("span", "yta-xm");
      node.append(a, x);
    }
    if (a.textContent !== n) {
      a.textContent = n;
      if (anim) { node.classList.remove("tick"); void node.offsetWidth; node.classList.add("tick"); }
    }
    x.textContent = hudXSign;
    x.dataset.s = hudXSign === "×" ? "m" : "x";
  }
  const rateStr = (r) => fmtRate(r).replace(".", hudDec) + hudXSign;
  // Toast kadrga birlashtirib chiziladi: tez-tez bosilganda (ushlab turish, 600 ta bosish) majburiy qayta hisoblash yo'q
  let toastReq = null, toastRaf = 0;
  function showToast(text, kind, rate) {
    if (!getVideoEl()) return;
    toastReq = { text, kind, rate };
    if (!toastRaf) toastRaf = requestAnimationFrame(() => { toastRaf = 0; paintToast(toastReq); });
  }
  function paintToast({ text, kind, rate }) {
    if (!getVideoEl()) return;
    placeHud();
    if (rate !== undefined) setRateNode(toast, rate);
    else toast.textContent = text;
    toast.dataset.kind = kind || "rate";
    if (!toast.classList.contains("show")) toast.classList.add("show");
    else if (anim) { toast.classList.remove("show"); void toast.offsetWidth; toast.classList.add("show"); } // faqat allaqachon ko'rinib turgan bo'lsa, animatsiya qayta boshlanadi
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove("show"), 900);
  }
  // Kanal bo'yicha tezlikni eslab qolish
  function currentChannelKey() {
    const a = document.querySelector("ytd-video-owner-renderer #channel-name a, #owner #channel-name a, ytd-reel-player-header-renderer #channel-name a");
    const raw = (a && (a.getAttribute("href") || a.textContent)) || (videoMeta && videoMeta.author) || "";
    return raw.trim().toLowerCase().slice(0, 80);
  }
  let chSaveT = 0;
  function rememberChannelSpeed(r) {
    if (!chSpeedOn) return;
    const ch = currentChannelKey();
    if (!ch) return;
    const next = { ...chSpeeds };
    delete next[ch];
    next[ch] = r;
    const ks = Object.keys(next);
    if (ks.length > 100) ks.slice(0, ks.length - 100).forEach((k) => delete next[k]);
    chSpeeds = next;
    clearTimeout(chSaveT);
    chSaveT = setTimeout(() => save({ chSpeeds }), 400);
  }
  let appliedChVid = "";
  function applyChannelSpeed() {
    if (!chSpeedOn) return;
    const vid = getVideoId();
    if (!vid || appliedChVid === vid) return;
    const ch = currentChannelKey();
    const v = getVideoEl();
    if (!ch || !v) return;
    appliedChVid = vid;
    const saved = chSpeeds[ch];
    if (typeof saved === "number" && isFinite(saved) && Math.abs(v.playbackRate - saved) > 0.005) {
      setRate(saved, false, false, true);
    }
  }
  // Buyruq (tugma) ham, tablo (qo'lda) ham BIR xil yo'ldan o'tadi: setRate. "Asosiy tezlik" (baseRate) har qo'lda/buyruq o'zgarishida yangilanadi,
  // "doimiy tezlik" esa vaqtinchalik (bosilganda yoqiladi, qayta bosilsa asosiy tezlikka qaytadi).
  let baseRate = 1, desiredRate = null, desiredVid = "", wasAd = false;
  let lastSet = { r: 0, t: 0 }, enforceN = 0;
  function applyRateToVideo(v, nr) {
    try { v.defaultPlaybackRate = nr; } catch (_) {}
    try { v.playbackRate = nr; } catch (_) {}
  }
  function setRate(r, quiet, isPreset, skipChSave) {
    const v = getVideoEl();
    if (!v) return;
    const nr = clamp(round2(r), 0.1, 16);
    lastSet = { r: nr, t: Date.now() };
    enforceN = 0;
    desiredRate = nr;
    desiredVid = getVideoId() || "";
    applyRateToVideo(v, nr);
    if (!isPreset) {
      baseRate = nr;
      if (!skipChSave) rememberChannelSpeed(nr);
    }
    if (!quiet) showToast(null, "rate", nr);
    refreshRate();
  }
  // Yengil yangilash (raqam, slayder, belgilar): har tugma bosilganda; og'ir updateHud faqat sozlama o'zgarganda/davriy
  let rateRaf = 0;
  let hudRangeActive = false;
  function refreshRate() {
    if (rateRaf) return;
    rateRaf = requestAnimationFrame(() => { rateRaf = 0; paintRate(); });
  }
  function paintRate() {
    if (!hud.classList.contains("show")) { if (hudOn) updateHud(); return; }
    const r = curRate();
    if (hudVal.isConnected) setRateNode(hudVal, r);
    const rr = clamp(r, 0.25, 4);
    if (!hudRangeActive && hudRange.value !== String(rr)) hudRange.value = String(rr);
    hudRange.style.setProperty("--p", ((rr - 0.25) / 3.75) * 100 + "%");
    hNorm.b.classList.toggle("cur", Math.abs(r - 1) < 0.005);
    hPre.b.classList.toggle("cur", Math.abs(r - spdPreset) < 0.005);
  }
  // "×" raqamning vertikal markaziga, "x" harfi esa raqam bilan bir baselinega tushadi (shriftga qarab canvas orqali o'lchanadi)
  const signCache = new Map();
  function alignSign() {
    const src = hudVal.isConnected ? hudVal : hud.querySelector(".yta-hud-box");
    const fam = getComputedStyle(src).fontFamily;
    const key = fam + "|" + hudXSign;
    let dy = signCache.get(key);
    if (dy === undefined) {
      dy = 0;
      if (hudXSign === "×") {
        try {
          const cx = document.createElement("canvas").getContext("2d");
          cx.font = `700 100px ${fam}`;
          const d = cx.measureText("0123456789");
          cx.font = `700 80px ${fam}`;
          const x = cx.measureText("×");
          dy = ((d.actualBoundingBoxAscent - d.actualBoundingBoxDescent) / 2 - (x.actualBoundingBoxAscent - x.actualBoundingBoxDescent) / 2) / 80;
        } catch (_) { dy = 0.08; }
      }
      signCache.set(key, dy);
    }
    hud.style.setProperty("--xdy", dy.toFixed(3));
    toast.style.setProperty("--xdy", dy.toFixed(3));
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => { signCache.clear(); alignSign(); });
  function skipBy(sec) {
    const v = getVideoEl();
    if (!v) return;
    const cur = isFinite(v.currentTime) ? v.currentTime : 0;
    let maxT = isFinite(v.duration) ? v.duration : Infinity;
    if (!isFinite(maxT) && v.seekable && v.seekable.length) {
      try { maxT = v.seekable.end(v.seekable.length - 1); } catch (_) {}
    }
    try { v.currentTime = clamp(cur + sec, 0, maxT); } catch (_) { return; }
    showToast((sec > 0 ? "+" : "−") + fmtRate(Math.abs(sec)) + " s", sec > 0 ? "fwd" : "back");
  }
  // ---------- To'liq Loop + Qism (A–B) + Konsert Treki / Boblar + Saqlangan Loop Studio ----------
  function parseTimeStr(raw) {
    const s = String(raw || "").trim().replace(",", ".");
    if (!s) return null;
    if (/^\d+(?:\.\d+)?$/.test(s)) return Math.max(0, parseFloat(s));
    const parts = s.split(":").map((x) => parseFloat(x.trim()));
    if (parts.length < 2 || parts.length > 3 || parts.some((n) => !isFinite(n) || n < 0)) return null;
    return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
  }
  function getVideoDuration() {
    const v = getVideoEl();
    return (v && v.duration && isFinite(v.duration) && v.duration > 0 ? v.duration : 0) || (videoMeta && videoMeta.length) || 0;
  }
  // Video boblarini (konsert treklisti, YouTube chapters, tavsifdagi taymkodlar) tez yig'adi
  function getVideoChapters() {
    const dur = getVideoDuration();
    let list = [];
    if (videoMeta && Array.isArray(videoMeta.chapterItems) && videoMeta.chapterItems.length) {
      list = videoMeta.chapterItems.map((c) => ({ t: Number(c.t) || 0, title: String(c.title || "").trim() }));
    } else if (videoMeta && Array.isArray(videoMeta.chapters) && videoMeta.chapters.length) {
      list = parseChapterItems(videoMeta.chapters);
    }
    if (!list.length) {
      // YouTube DOM boblar ro'yxati
      const domItems = document.querySelectorAll("ytd-macro-markers-list-item-renderer");
      domItems.forEach((it) => {
        const tm = it.querySelector("#time, .macro-markers");
        const ti = it.querySelector("h4, #details h4, .macro-markers");
        const sec = parseTimeStr(tm ? tm.textContent : "");
        const title = ti ? ti.textContent.trim() : "";
        if (sec !== null && title) list.push({ t: sec, title });
      });
    }
    if (!list.length) {
      // Video tavsifi (konsert treklistlari odatda shu yerda bo'ladi!)
      const descEl = document.querySelector("#description-inline-expander, ytd-text-inline-expander, #snippet");
      const rawDesc = (videoMeta && videoMeta.description) || (descEl && descEl.innerText) || "";
      if (rawDesc) {
        const rx = /^\s*(?:\d+[\.\)]\s*)?(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—|:.]?\s*(.{2,90})$/gm;
        let m;
        while ((m = rx.exec(rawDesc))) {
          const sec = parseTimeStr(m[1]);
          const title = m[2].replace(/\s+/g, " ").trim();
          if (sec !== null && title) list.push({ t: sec, title });
        }
      }
    }
    // Tartiblash va dublikatlarni olib tashlash
    list = list
      .filter((c) => isFinite(c.t) && c.t >= 0 && (!dur || c.t < dur))
      .sort((a, b) => a.t - b.t)
      .filter((c, i, arr) => i === 0 || Math.abs(c.t - arr[i - 1].t) >= 1);
    return list.map((c, idx) => ({
      t: c.t,
      end: list[idx + 1] ? list[idx + 1].t : dur || c.t + 60,
      title: c.title || `${fmt(c.t)}`,
    }));
  }
  function paintLoopMarkers() {
    document.querySelectorAll(".yta-ytloop-band").forEach((n) => n.remove());
    if (loopMode === "off") return;
    const bar = document.querySelector(".ytp-progress-list");
    const dur = getVideoDuration();
    if (!bar || !dur) return;
    if (loopMode === "full") {
      const band = el("div", "yta-ytloop-band full");
      band.style.left = "0%";
      band.style.width = "100%";
      band.title = t("loopModeFull");
      bar.append(band);
      return;
    }
    if (loopMode === "ab" && loopA !== null) {
      const a = clamp(loopA, 0, dur);
      const b = loopB !== null ? clamp(loopB, a, dur) : a;
      const left = (a / dur) * 100;
      const width = loopB !== null ? Math.max(0.4, ((b - a) / dur) * 100) : 0.4;
      const band = el("div", "yta-ytloop-band");
      band.style.left = left.toFixed(3) + "%";
      band.style.width = Math.min(100 - left, width).toFixed(3) + "%";
      band.append(el("span", "yta-ytloop-pin a", "A"));
      if (loopB !== null) band.append(el("span", "yta-ytloop-pin b", "B"));
      bar.append(band);
    }
  }
  function ensureYtpLoopBtn() {
    const rightBar = document.querySelector(".ytp-right-controls");
    if (!rightBar) return;
    if (!ytpLoopBtn || !ytpLoopBtn.isConnected) {
      ytpLoopBtn = rightBar.querySelector(".yta-ytp-loop");
      if (!ytpLoopBtn) {
        ytpLoopBtn = el("button", "ytp-button yta-ytp-loop");
        ytpLoopBtn.type = "button";
        ytpLoopBtn.append(icon("repeat", 20), el("span", "yta-ytp-ltag", "∞"));
        ytpLoopBtn.onclick = (e) => { e.stopPropagation(); setLoopPop(!loopPopOpen); };
        rightBar.prepend(ytpLoopBtn);
      }
    }
    const on = loopMode !== "off";
    ytpLoopBtn.classList.toggle("on", on);
    ytpLoopBtn.title = t("loopTip");
    const tag = ytpLoopBtn.querySelector(".yta-ytp-ltag");
    if (tag) tag.textContent = loopMode === "full" ? "∞" : loopB !== null ? "A–B" : "A";
  }
  function cancelLoopGap() {
    if (loopGapTimer) { clearTimeout(loopGapTimer); loopGapTimer = 0; }
  }
  function restartLoopAt(v, targetSec) {
    if (!v) return;
    cancelLoopGap();
    try { v.currentTime = targetSec; } catch (_) {}
    if (loopGapSec > 0) {
      try { v.pause(); } catch (_) {}
      const expectedMode = loopMode;
      loopGapTimer = setTimeout(() => {
        loopGapTimer = 0;
        if (loopMode !== "off" && loopMode === expectedMode && getVideoEl() === v) {
          v.play().catch(() => {});
          if (loopPopOpen) updateLoopPopLive();
        }
      }, loopGapSec * 1000);
    } else if (v.paused) {
      v.play().catch(() => {});
    }
  }
  function syncAllLoopUI() {
    ensureYtpLoopBtn();
    paintLoopMarkers();
    if (loopHeadBtn) loopHeadBtn.classList.toggle("on", loopMode !== "off" || shadowOn);
    if (loopPop) loopPop.classList.toggle("is-active", loopMode !== "off" || shadowOn);
    if (isOpen()) updateMiniTimeline();
    updateHud();
    syncCapBar();
    if (loopPopOpen) renderLoopPop();
  }
  function clearLoop(quiet) {
    cancelLoopGap();
    if (shadowOn) stopShadowing(true);
    loopMode = "off";
    loopA = null;
    loopB = null;
    loopLabel = "";
    loopCount = 0;
    loopEndedGuardAt = 0;
    const v = getVideoEl();
    if (v) { try { v.loop = false; } catch (_) {} }
    if (!quiet) showToast(t("loopOff"), "back");
    syncAllLoopUI();
  }
  function setFullLoop(on, quiet) {
    cancelLoopGap();
    if (!on) { clearLoop(quiet); return; }
    if (shadowOn) stopShadowing(true);
    const v = getVideoEl();
    loopMode = "full";
    loopA = null;
    loopB = null;
    loopLabel = "";
    loopCount = 0;
    loopEndedGuardAt = 0;
    if (v) { try { v.loop = loopLimit === 0 && loopGapSec === 0; } catch (_) {} }
    if (!quiet) showToast(t("loopFullOn"), "fwd");
    syncAllLoopUI();
  }
  function toggleFullLoop() {
    setFullLoop(loopMode !== "full");
  }
  function setSegmentLoop(aSec, bSec, label = "", jump = true) {
    cancelLoopGap();
    if (shadowOn) stopShadowing(true);
    const v = getVideoEl();
    const dur = getVideoDuration();
    let a = Number(aSec), b = Number(bSec);
    if (!isFinite(a) || !isFinite(b)) return false;
    if (dur > 0) { a = clamp(a, 0, dur); b = clamp(b, 0, dur); }
    else { a = Math.max(0, a); b = Math.max(0, b); }
    if (b < a) [a, b] = [b, a];
    if (b - a < 0.5) { showToast(t("loopBadRange"), "back"); return false; }
    loopMode = "ab";
    loopA = Math.round(a * 10) / 10;
    loopB = Math.round(b * 10) / 10;
    loopLabel = String(label || "").trim();
    loopCount = 0;
    loopEndedGuardAt = 0;
    if (v) {
      try { v.loop = false; } catch (_) {}
      if (jump) {
        try { v.currentTime = loopA; } catch (_) {}
        if (v.paused) v.play().catch(() => {});
      }
    }
    const shortLbl = loopLabel ? `${loopLabel.slice(0, 22)} · ` : "A–B: ";
    showToast(`${shortLbl}${fmt(loopA)}–${fmt(loopB)}`, "fwd");
    syncAllLoopUI();
    return true;
  }
  function getActiveChapterIndex(chs, curSec) {
    if (!chs || !chs.length) return -1;
    let idx = 0;
    for (let i = 0; i < chs.length; i++) {
      if (chs[i].t <= curSec + 0.5) idx = i;
      else break;
    }
    return idx;
  }
  function stepChapterLoop(delta) {
    const v = getVideoEl();
    const chs = getVideoChapters();
    if (!v || !chs.length) {
      showToast(t("loopNoChapters"), "back");
      return false;
    }
    let idx = getActiveChapterIndex(chs, v.currentTime);
    if (loopMode === "ab" && loopA !== null) {
      const loopedIdx = chs.findIndex((c) => Math.abs(c.t - loopA) < 1.2);
      if (loopedIdx >= 0) idx = loopedIdx;
    }
    const nextIdx = clamp(idx + delta, 0, chs.length - 1);
    const ch = chs[nextIdx];
    return setSegmentLoop(ch.t, ch.end, ch.title, true);
  }
  function loopCurrentChapter() {
    const v = getVideoEl();
    if (!v) return false;
    const chs = getVideoChapters();
    if (!chs.length) {
      showToast(t("loopNoChapters"), "back");
      setLoopPop(true);
      return false;
    }
    const active = chs[Math.max(0, getActiveChapterIndex(chs, v.currentTime))];
    return setSegmentLoop(active.t, active.end, active.title, false);
  }
  // Tezkor A–B tugmasi (Alt+L): 1-bosish A, 2-bosish B va yoqish, 3-bosish o'chirish
  function toggleLoop() {
    const v = getVideoEl();
    if (!v) return;
    if (loopMode === "full") { clearLoop(); return; }
    if (loopA === null) {
      cancelLoopGap();
      loopMode = "ab";
      loopA = Math.round(v.currentTime * 10) / 10;
      loopB = null;
      loopLabel = "";
      loopCount = 0;
      try { v.loop = false; } catch (_) {}
      showToast(`A: ${fmt(loopA)}`, "fwd");
      syncAllLoopUI();
    } else if (loopB === null) {
      let a = loopA, b = v.currentTime;
      if (Math.abs(b - a) < 0.5) { clearLoop(); return; }
      setSegmentLoop(a, b, "", true);
    } else {
      clearLoop();
    }
  }
  function saveCurrentLoop(customLabel) {
    const vid = getVideoId();
    if (!vid || loopA === null || loopB === null || loopB <= loopA) return;
    const list = Array.isArray(savedLoops[vid]) ? savedLoops[vid].slice() : [];
    const lbl = String(customLabel || loopDraftName || loopLabel || `${fmt(loopA)}–${fmt(loopB)}`).trim().slice(0, 60);
    const dup = list.findIndex((x) => Math.abs(x.a - loopA) < 0.5 && Math.abs(x.b - loopB) < 0.5);
    const item = { id: "lp_" + Date.now().toString(36), label: lbl, a: loopA, b: loopB, createdAt: Date.now() };
    if (dup >= 0) list[dup] = item;
    else list.unshift(item);
    savedLoops = { ...savedLoops, [vid]: list.slice(0, 20) };
    const vids = Object.keys(savedLoops);
    if (vids.length > 120) {
      const next = {};
      vids.slice(-120).forEach((k) => { next[k] = savedLoops[k]; });
      savedLoops = next;
    }
    loopDraftName = "";
    chrome.storage.local.set({ savedLoops }).catch(() => {});
    showToast(t("loopSavedOk"), "fwd");
    if (loopPopOpen) renderLoopPop();
  }
  function deleteSavedLoop(vid, id) {
    if (!vid || !Array.isArray(savedLoops[vid])) return;
    const nextList = savedLoops[vid].filter((x) => x.id !== id);
    const next = { ...savedLoops };
    if (nextList.length) next[vid] = nextList;
    else delete next[vid];
    savedLoops = next;
    chrome.storage.local.set({ savedLoops }).catch(() => {});
    if (loopPopOpen) renderLoopPop();
  }
  function handleLoopTick(v) {
    if (!v || loopMode === "off" || loopGapTimer) return false;
    const now = Date.now();
    if (loopMode === "ab" && loopA !== null && loopB !== null && v.currentTime >= loopB - 0.08) {
      if (now - loopEndedGuardAt < 250) return true;
      loopEndedGuardAt = now;
      loopCount++;
      if (loopLimit > 0 && loopCount >= loopLimit) {
        clearLoop(true);
        showToast(t("loopDoneToast"), "back");
        return false;
      }
      restartLoopAt(v, loopA);
      updateHud();
      if (loopPopOpen) updateLoopPopLive();
      return true;
    }
    if (loopMode === "full") {
      const dur = v.duration && isFinite(v.duration) ? v.duration : 0;
      if (dur > 1 && v.currentTime >= dur - 0.32 && now - loopEndedGuardAt > 800) {
        loopEndedGuardAt = now;
        loopCount++;
        if (loopLimit > 0 && loopCount >= loopLimit) {
          clearLoop(true);
          showToast(t("loopDoneToast"), "back");
          return false;
        }
        restartLoopAt(v, 0);
        updateHud();
        if (loopPopOpen) updateLoopPopLive();
        return true;
      }
    }
    return false;
  }

  // ---- Shadowing Til Mashqi (Subtitr iborasi -> Tinglash -> Gapirish pauzasi -> Avto-Keyingi) ----
  function cancelShadowTimers() {
    if (shadowSpeakTimer) { clearTimeout(shadowSpeakTimer); shadowSpeakTimer = 0; }
    if (shadowSpeakTick) { clearInterval(shadowSpeakTick); shadowSpeakTick = 0; }
    shadowSpeakEndAt = 0;
    shadowSpeakTotalMs = 0;
  }
  function rebuildShadowPhrases() {
    if (!SHADOW_API || !transcript || !transcript.length) { shadowPhrases = []; return shadowPhrases; }
    const targetL = effectiveCapLang();
    const trSt = targetL && targetL !== "orig" ? trStore[targetL] : null;
    shadowPhrases = SHADOW_API.buildPhrases(transcript, {
      duration: getVideoDuration(),
      blocks: trSt && trSt.lines && trSt.lines.length ? getBlocks() : null,
      trLines: trSt && trSt.lines && trSt.lines.length ? trSt.lines : null,
    });
    return shadowPhrases;
  }
  function placeShadowCard() {
    if (!shadowCard) return;
    const player = getActivePlayerHost();
    const host = player || document.fullscreenElement || document.documentElement;
    shadowCard.dataset.where = player ? "player" : "page";
    if (shadowCard.parentElement !== host) host.append(shadowCard);
  }
  function updateShadowCardUI() {
    if (!shadowCard) return;
    if (!shadowOn || !shadowPhrases.length) {
      shadowCard.classList.remove("show");
      shadowCard.dataset.phase = "idle";
      return;
    }
    placeShadowCard();
    let ph = shadowPhrases[clamp(shadowIdx, 0, shadowPhrases.length - 1)];
    if (!ph.tr) {
      const targetL = effectiveCapLang();
      const trSt = targetL && targetL !== "orig" ? trStore[targetL] : null;
      if (trSt && trSt.lines && trSt.lines.length) {
        rebuildShadowPhrases();
        ph = shadowPhrases[clamp(shadowIdx, 0, shadowPhrases.length - 1)] || ph;
      }
    }
    const v = getVideoEl();
    shadowCard.dataset.phase = shadowPhase;
    shadowCard.classList.add("show");
    shIdxPill.textContent = `#${shadowIdx + 1}/${shadowPhrases.length}`;
    shRepPill.textContent = shadowRepeats > 0 ? `${Math.min(shadowRepDone + 1, shadowRepeats)}/${shadowRepeats}` : `${shadowRepDone + 1}×`;
    shPrevBtn.title = t("shPrev");
    shRepBtn.title = t("shReplay");
    shNextBtn.title = t("shNext");
    shStopBtn.title = t("shStop");
    shRecBtn.title = shadowCoach && shadowCoach.isRecording() ? t("shMicStop") : t("shMicRec");
    shPlayRecBtn.title = t("shMicPlay");
    shPlayRecBtn.disabled = !(shadowCoach && shadowCoach.hasRecording());
    shSpdBtn.textContent = `${fmtRate(curRate())}×`;

    if (shadowPhase === "speak") {
      const rem = Math.max(0, (shadowSpeakEndAt - Date.now()) / 1000);
      shPhaseTxt.textContent = `${t("shSpeak")} · ${rem.toFixed(1)}s`;
      const frac = shadowSpeakTotalMs > 0 ? clamp(rem * 1000 / shadowSpeakTotalMs, 0, 1) : 0;
      shProgBar.style.transform = `scaleX(${frac.toFixed(3)})`;
      shPlayBtn.textContent = "▶";
    } else if (shadowPhase === "paused") {
      shPhaseTxt.textContent = t("shPaused");
      shPlayBtn.textContent = "▶";
    } else {
      shPhaseTxt.textContent = t("shListen");
      const cur = v && isFinite(v.currentTime) ? v.currentTime : ph.start;
      const frac = clamp((cur - ph.start) / Math.max(0.5, ph.end - ph.start), 0, 1);
      shProgBar.style.transform = `scaleX(${frac.toFixed(3)})`;
      shPlayBtn.textContent = v && v.paused ? "▶" : "⏸";
    }

    if (shOrigEl.dataset.sig !== `${shadowIdx}:${ph.orig}:${ph.tr}`) {
      shOrigEl.dataset.sig = `${shadowIdx}:${ph.orig}:${ph.tr}`;
      renderCapLine(shOrigEl, ph.orig, capLookup);
      shTrEl.textContent = ph.tr || "";
      shadowLastEval = null;
      shDiffRow.replaceChildren();
    }
    if (lpLiveRefs && lpLiveRefs.shOrig) {
      lpLiveRefs.shOrig.textContent = ph.orig;
      if (lpLiveRefs.shTr) lpLiveRefs.shTr.textContent = ph.tr || "";
      if (lpLiveRefs.shStat) {
        lpLiveRefs.shStat.textContent = `#${shadowIdx + 1}/${shadowPhrases.length} · ${t("shPracticed")}: ${shadowPracticed}`;
      }
    }
  }
  function enterShadowSpeakPhase(v) {
    if (!shadowOn || !shadowPhrases.length || !SHADOW_API) return;
    cancelShadowTimers();
    const ph = shadowPhrases[shadowIdx];
    const pauseMs = SHADOW_API.computePauseMs(ph, shadowPause);
    shadowPhase = "speak";
    shadowPracticed++;
    recordStudyEvent("phrase");
    if (v) { try { v.pause(); } catch (_) {} }

    const finishSpeak = () => {
      cancelShadowTimers();
      if (!shadowOn) return;
      const step = SHADOW_API.evaluateStep({
        phraseIdx: shadowIdx,
        phraseCount: shadowPhrases.length,
        repeatDone: shadowRepDone,
        repeatsLimit: shadowRepeats,
        autoNext: shadowAutoNext,
      });
      if (step.action === "finish") {
        stopShadowing(true);
        showToast(t("shDone"), "fwd");
        return;
      }
      shadowIdx = step.nextPhraseIdx;
      shadowRepDone = step.nextRepeatDone;
      startShadowPhrase(shadowIdx, false);
    };

    if (pauseMs <= 0) {
      finishSpeak();
      return;
    }
    shadowSpeakTotalMs = pauseMs;
    shadowSpeakEndAt = Date.now() + pauseMs;
    updateShadowCardUI();
    if (loopPopOpen) updateLoopPopLive();
    shadowSpeakTick = setInterval(() => {
      if (!shadowOn || shadowPhase !== "speak") { cancelShadowTimers(); return; }
      updateShadowCardUI();
      if (loopPopOpen) updateLoopPopLive();
    }, 90);
    shadowSpeakTimer = setTimeout(finishSpeak, pauseMs);
  }
  function startShadowPhrase(idx, resetRep = true) {
    if (!shadowOn || !shadowPhrases.length) return;
    cancelShadowTimers();
    shadowIdx = clamp(idx, 0, shadowPhrases.length - 1);
    if (resetRep) shadowRepDone = 0;
    shadowPhase = "listen";
    shadowGuardAt = 0;
    const ph = shadowPhrases[shadowIdx];
    const v = getVideoEl();
    if (v) {
      try { v.loop = false; v.currentTime = ph.start; } catch (_) {}
      v.play().catch(() => {});
    }
    updateShadowCardUI();
    if (loopPopOpen) updateLoopPopLive();
  }
  function stepShadowPhrase(delta) {
    if (!shadowOn || !shadowPhrases.length) return false;
    const nextIdx = clamp(shadowIdx + delta, 0, shadowPhrases.length - 1);
    startShadowPhrase(nextIdx, true);
    return true;
  }
  function handleShadowTick(v) {
    if (!shadowOn || !v || !shadowPhrases.length || shadowPhase !== "listen") return false;
    const ph = shadowPhrases[shadowIdx];
    if (!ph) return false;
    updateShadowCardUI();
    if (v.currentTime >= ph.end - 0.08) {
      const now = Date.now();
      if (now - shadowGuardAt < 250) return true;
      shadowGuardAt = now;
      enterShadowSpeakPhase(v);
      return true;
    }
    return false;
  }
  async function startShadowing(fromCurrentTime = true) {
    const v = getVideoEl();
    if (!v || !SHADOW_API) return false;
    if (!transcript && getVideoId()) await loadTranscript();
    rebuildShadowPhrases();
    if (!shadowPhrases.length) {
      showToast(t("shNoSubs"), "back");
      return false;
    }
    // Clear manual loop without recursion
    cancelLoopGap();
    loopMode = "off"; loopA = null; loopB = null; loopLabel = ""; loopCount = 0; loopEndedGuardAt = 0;
    try { v.loop = false; } catch (_) {}
    shadowOn = true;
    shadowPracticed = 0;
    shadowIdx = fromCurrentTime ? SHADOW_API.findPhraseIndex(shadowPhrases, v.currentTime) : 0;
    shadowRepDone = 0;
    if (capOverlay) capOverlay.classList.remove("show");
    ensureOverlayTranslation();
    startShadowPhrase(shadowIdx, true);
    showToast(t("shOnToast"), "fwd");
    syncAllLoopUI();
    return true;
  }
  function stopShadowing(quiet = false) {
    cancelShadowTimers();
    if (shadowCoach) shadowCoach.stop(true);
    shDiffRow.replaceChildren();
    const wasOn = shadowOn;
    shadowOn = false;
    shadowPhase = "idle";
    shadowGuardAt = 0;
    if (shadowCard) {
      shadowCard.classList.remove("show");
      shadowCard.dataset.phase = "idle";
    }
    if (wasOn && !quiet) showToast(t("shOffToast"), "back");
    if (wasOn) {
      syncAllLoopUI();
      if (capMode !== "off") { lastCapSig = ""; updateCapOverlay(); }
    }
  }
  function toggleShadowing() {
    if (shadowOn) stopShadowing(false);
    else startShadowing(true);
  }

  // O'lchami erkin o'zgaruvchi va suriluvchi Loop Studio oynasi (#yta-looppop)
  loopPop = el("div");
  loopPop.id = "yta-looppop";
  const lpShell = el("div", "yta-lp-shell");
  const lpGrip = el("div", "yta-lp-grip");
  lpGrip.append(icon("grip", 14));
  const lpEx = el("div", "yta-lp-ex");
  const lpExL = el("div", "yta-lp-exl");
  const lpEy = el("div", "yta-lp-ey");
  const lpEyT = el("div", "yta-lp-eyt");
  const lpSBadge = el("div", "yta-lp-sbadge");
  loopPop.append(lpShell, lpGrip, lpEx, lpExL, lpEy, lpEyT, lpSBadge);
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup", "wheel", "contextmenu"].forEach((ev) =>
    loopPop.addEventListener(ev, (e) => e.stopPropagation())
  );
  ["keydown", "keyup"].forEach((ev) =>
    loopPop.addEventListener(ev, (e) => {
      if (e.key === "Escape") { e.preventDefault(); setLoopPop(false); }
      e.stopPropagation();
    })
  );
  document.documentElement.append(loopPop);

  function getLoopPopBounds() {
    const { vw, vh } = getViewportBox();
    const maxW = Math.max(280, vw - 16);
    const maxH = Math.max(260, vh - 16);
    const minW = Math.min(310, maxW);
    const minH = Math.min(300, maxH);
    const autoW = clamp(Math.round(vw * 0.31), 360, Math.min(480, maxW));
    const autoH = clamp(Math.round(vh * 0.64), 390, Math.min(580, maxH));
    return { vw, vh, minW, minH, maxW, maxH, autoW, autoH };
  }
  function clampLoopPop() {
    if (!loopPop) return;
    const b = getLoopPopBounds();
    const effW = clamp(Math.round(loopPopW || b.autoW), b.minW, b.maxW);
    const effH = clamp(Math.round(loopPopH || b.autoH), b.minH, b.maxH);
    loopPop.style.setProperty("--lp-w", effW + "px");
    loopPop.style.setProperty("--lp-h", effH + "px");
    loopPop.style.setProperty("--lp-maxw", b.maxW + "px");
    loopPop.style.setProperty("--lp-maxh", b.maxH + "px");
    loopPop.classList.toggle("lp-wide", effW >= 540);
    let x, y;
    if (loopPopPos && typeof loopPopPos.x === "number" && typeof loopPopPos.y === "number") {
      x = clamp(Math.round(loopPopPos.x), 8, Math.max(8, b.vw - effW - 8));
      y = clamp(Math.round(loopPopPos.y), 8, Math.max(8, b.vh - effH - 8));
    } else {
      const player = getActivePlayerHost();
      const pr = player ? player.getBoundingClientRect() : null;
      if (pr && pr.width > 120 && pr.height > 120) {
        // Keng 27" ekranda pleyerning o'ng yonida joy bo'lsa — videoni yopmasdan yoniga qo'yamiz!
        if (b.vw - pr.right >= effW + 24) {
          x = Math.round(pr.right + 12);
          y = clamp(Math.round(pr.top + 8), 8, Math.max(8, b.vh - effH - 8));
        } else {
          x = clamp(Math.round(pr.right - effW - 14), 8, Math.max(8, b.vw - effW - 8));
          y = clamp(Math.round(pr.bottom - effH - 60), 8, Math.max(8, b.vh - effH - 8));
        }
      } else {
        x = Math.max(8, b.vw - effW - 18);
        y = Math.max(8, b.vh - effH - 68);
      }
    }
    loopPop.style.left = x + "px";
    loopPop.style.top = y + "px";
    loopPop.style.right = "auto";
    loopPop.style.bottom = "auto";
    return { effW, effH, x, y, b };
  }
  function resetLoopPopLayout() {
    loopPopW = 0;
    loopPopH = 0;
    loopPopPos = null;
    clampLoopPop();
    save({ loopPopW: 0, loopPopH: 0, loopPopPos: null });
  }
  const bindLoopResize = (handleEl, mode) => {
    handleEl.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      resetLoopPopLayout();
    });
    handleEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const r = loopPop.getBoundingClientRect();
      const st = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
      try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
      loopPop.classList.add("resizing");
      lpSBadge.classList.add("show");
      const move = (ev) => {
        const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
        const b = getLoopPopBounds();
        let nw = st.w, nh = st.h, nx = st.left, ny = st.top;
        if (mode === "br" || mode === "r") {
          nw = Math.round(clamp(st.w + dx, b.minW, Math.max(b.minW, b.vw - st.left - 8)));
        } else if (mode === "l") {
          nw = Math.round(clamp(st.w - dx, b.minW, Math.max(b.minW, st.right - 8)));
          nx = Math.max(8, Math.round(st.right - nw));
        }
        if (mode === "br" || mode === "b") {
          nh = Math.round(clamp(st.h + dy, b.minH, Math.max(b.minH, b.vh - st.top - 8)));
        } else if (mode === "t") {
          nh = Math.round(clamp(st.h - dy, b.minH, Math.max(b.minH, st.bottom - 8)));
          ny = Math.max(8, Math.round(st.bottom - nh));
        }
        loopPopW = nw;
        loopPopH = nh;
        loopPopPos = { x: nx, y: ny };
        const info = clampLoopPop();
        lpSBadge.textContent = `${info.effW} × ${info.effH}`;
      };
      const up = () => {
        lpSBadge.classList.remove("show");
        handleEl.removeEventListener("pointermove", move);
        handleEl.removeEventListener("pointerup", up);
        handleEl.removeEventListener("pointercancel", up);
        loopPop.classList.remove("resizing");
        save({ loopPopW, loopPopH, loopPopPos });
      };
      handleEl.addEventListener("pointermove", move);
      handleEl.addEventListener("pointerup", up);
      handleEl.addEventListener("pointercancel", up);
    });
  };
  bindLoopResize(lpGrip, "br");
  bindLoopResize(lpEx, "r");
  bindLoopResize(lpExL, "l");
  bindLoopResize(lpEy, "b");
  bindLoopResize(lpEyT, "t");

  function placeLoopPop() {
    if (!loopPop) return;
    const host = document.fullscreenElement || document.documentElement;
    if (loopPop.parentElement !== host) host.append(loopPop);
    clampLoopPop();
  }
  function setLoopPop(open) {
    loopPopOpen = !!open;
    if (loopPopOpen) {
      placeLoopPop();
      renderLoopPop();
    }
    loopPop.classList.toggle("show", loopPopOpen);
  }

  let lpLiveRefs = null;
  function getLoopStatusText() {
    if (shadowOn) {
      const phStr = shadowPhrases.length ? `#${shadowIdx + 1}/${shadowPhrases.length}` : "";
      return shadowPhase === "speak" ? `🎙 ${t("shSpeak")} ${phStr}` : `🎧 ${t("shTab")} ${phStr}`;
    }
    const cnt = loopCount ? ` · ${loopCount}${loopLimit ? "/" + loopLimit : "×"}` : "";
    if (loopGapTimer) return t("lpGapWait");
    if (loopMode === "full") return `${t("loopModeFull")}${cnt}`;
    if (loopMode === "ab" && loopA !== null && loopB !== null) return `${fmt(loopA)}–${fmt(loopB)}${cnt}`;
    if (loopMode === "ab" && loopA !== null) return `A ${fmt(loopA)}…`;
    return t("loopModeOff");
  }
  // Yengil jonli yangilash (timeupdate / takrorlash paytida DOM ni buzmaydi, skroll va fokusni saqlaydi!)
  function updateLoopPopLive() {
    if (!loopPopOpen || !lpLiveRefs) return;
    const v = getVideoEl();
    const dur = getVideoDuration();
    const cur = v && isFinite(v.currentTime) ? v.currentTime : 0;
    if (loopPop) loopPop.classList.toggle("is-active", loopMode !== "off" || shadowOn);
    if (lpLiveRefs.st) {
      lpLiveRefs.st.textContent = getLoopStatusText();
      lpLiveRefs.st.classList.toggle("on", loopMode !== "off" || (shadowOn && shadowPhase !== "speak"));
      lpLiveRefs.st.classList.toggle("speak", shadowOn && shadowPhase === "speak");
    }
    if (lpLiveRefs.cnt) {
      lpLiveRefs.cnt.textContent = `${t("loopCountLbl")}: ${loopCount}${loopLimit ? "/" + loopLimit : ""}`;
    }
    if (lpLiveRefs.curT) {
      lpLiveRefs.curT.textContent = `${fmt(cur)} / ${dur ? fmt(dur) : "0:00"}`;
    }
    if (lpLiveRefs.playhead && dur > 0) {
      lpLiveRefs.playhead.style.left = clamp((cur / dur) * 100, 0, 100).toFixed(2) + "%";
    }
    if (lpLiveRefs.range && dur > 0) {
      if (loopMode === "full") {
        lpLiveRefs.range.style.left = "0%";
        lpLiveRefs.range.style.width = "100%";
      } else if (loopA !== null && loopB !== null && loopB > loopA) {
        const l = clamp((loopA / dur) * 100, 0, 100);
        const w = clamp(((loopB - loopA) / dur) * 100, 0.5, 100 - l);
        lpLiveRefs.range.style.left = l.toFixed(2) + "%";
        lpLiveRefs.range.style.width = w.toFixed(2) + "%";
      } else {
        lpLiveRefs.range.style.left = "0%";
        lpLiveRefs.range.style.width = "0%";
      }
    }
    if (lpLiveRefs.thumbA && dur > 0) {
      const aVal = loopA !== null ? loopA : cur;
      lpLiveRefs.thumbA.style.left = clamp((aVal / dur) * 100, 0, 100).toFixed(2) + "%";
      lpLiveRefs.thumbA.style.display = loopMode === "full" ? "none" : "grid";
    }
    if (lpLiveRefs.thumbB && dur > 0) {
      const bVal = loopB !== null ? loopB : Math.min(dur, (loopA !== null ? loopA : cur) + 30);
      lpLiveRefs.thumbB.style.left = clamp((bVal / dur) * 100, 0, 100).toFixed(2) + "%";
      lpLiveRefs.thumbB.style.display = loopMode === "full" ? "none" : "grid";
    }
    if (lpLiveRefs.durSpan) {
      if (loopMode === "full" && dur > 0) lpLiveRefs.durSpan.textContent = `${t("lpDuration")}: ${fmt(dur)}`;
      else if (loopA !== null && loopB !== null && loopB > loopA) lpLiveRefs.durSpan.textContent = `${t("lpDuration")}: ${fmt(loopB - loopA)}`;
      else lpLiveRefs.durSpan.textContent = "";
    }
    if (lpLiveRefs.playBtn && v) {
      lpLiveRefs.playBtn.textContent = v.paused ? "▶" : "⏸";
    }
    if (lpLiveRefs.spdBtns) {
      const rNow = curRate();
      lpLiveRefs.spdBtns.forEach(([r, b]) => b.classList.toggle("on", Math.abs(rNow - r) < 0.02));
    }
    if (lpLiveRefs.chRows && lpLiveRefs.chRows.length) {
      lpLiveRefs.chRows.forEach(({ row, start, end }) => {
        row.classList.toggle("playing", cur >= start - 0.2 && cur < end);
      });
    }
  }

  function renderLoopPop() {
    if (!loopPop) return;
    const prevBodyScroll = lpShell.querySelector(".yta-lp-body")?.scrollTop || 0;
    const prevListScroll = lpShell.querySelector(".yta-lp-list")?.scrollTop || 0;
    const v = getVideoEl();
    const dur = getVideoDuration();
    const vid = getVideoId();
    const chs = getVideoChapters();
    const mySaved = vid && Array.isArray(savedLoops[vid]) ? savedLoops[vid] : [];
    lpLiveRefs = { chRows: [], spdBtns: [] };
    lpShell.replaceChildren();
    clampLoopPop();

    // 1. Suriladigan sarlavha (Header)
    const hd = el("div", "yta-lp-head");
    const ttl = el("div", "yta-lp-title");
    ttl.append(icon("repeat", 15), el("span", null, t("loopStudio")));
    const st = el("span", "yta-lp-st" + (loopMode !== "off" ? " on" : ""), getLoopStatusText());
    lpLiveRefs.st = st;
    const fitB = el("button", "yta-lp-btn sm");
    fitB.type = "button";
    fitB.title = t("lpResetSize");
    fitB.append(icon("fit", 12));
    fitB.onclick = (e) => { e.stopPropagation(); resetLoopPopLayout(); };
    const cls = el("button", "yta-lp-btn sm", "×");
    cls.type = "button";
    cls.title = t("close");
    cls.onclick = (e) => { e.stopPropagation(); setLoopPop(false); };
    hd.append(ttl, st, fitB, cls);
    hd.addEventListener("dblclick", (e) => {
      if (e.target && e.target.closest("button")) return;
      resetLoopPopLayout();
    });
    hd.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || (e.target && e.target.closest("button"))) return;
      e.preventDefault();
      e.stopPropagation();
      const r = loopPop.getBoundingClientRect();
      const ds = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height, moved: false };
      try { hd.setPointerCapture(e.pointerId); } catch (_) {}
      const move = (ev) => {
        const dx = ev.clientX - ds.x, dy = ev.clientY - ds.y;
        if (!ds.moved && Math.hypot(dx, dy) < 3) return;
        if (!ds.moved) { ds.moved = true; loopPop.classList.add("dragging"); }
        const b = getLoopPopBounds();
        const nx = clamp(Math.round(ds.left + dx), 8, Math.max(8, b.vw - ds.w - 8));
        const ny = clamp(Math.round(ds.top + dy), 8, Math.max(8, b.vh - ds.h - 8));
        loopPopPos = { x: nx, y: ny };
        loopPop.style.left = nx + "px";
        loopPop.style.top = ny + "px";
      };
      const up = () => {
        hd.removeEventListener("pointermove", move);
        hd.removeEventListener("pointerup", up);
        hd.removeEventListener("pointercancel", up);
        loopPop.classList.remove("dragging");
        if (ds.moved && loopPopPos) save({ loopPopPos });
      };
      hd.addEventListener("pointermove", move);
      hd.addEventListener("pointerup", up);
      hd.addEventListener("pointercancel", up);
    });

    // 2. Doim ko'rinadigan yuqori qism: Rejim + Interaktiv A–B slayder
    const topBar = el("div", "yta-lp-top");
    const modeBar = el("div", "yta-lp-modes");
    [
      ["off", t("loopModeOff")],
      ["full", t("loopModeFull")],
      ["ab", t("loopModeAb")],
      ["shadow", "🎙 " + t("shTab")],
    ].forEach(([m, lbl]) => {
      const activeMode = shadowOn ? "shadow" : loopMode;
      const b = el("button", activeMode === m ? "on" : "", lbl);
      b.type = "button";
      b.onclick = () => {
        if (m === "off") clearLoop();
        else if (m === "full") setFullLoop(true);
        else if (m === "shadow") {
          loopTab = "shadow";
          if (!shadowOn) startShadowing(true);
          else renderLoopPop();
        } else {
          if (loopA === null || loopB === null) {
            const cur = v ? v.currentTime : 0;
            const end = dur > 0 ? Math.min(dur, cur + 30) : cur + 30;
            setSegmentLoop(cur, end > cur + 1 ? end : Math.max(0, cur - 30), "", false);
          } else {
            setSegmentLoop(loopA, loopB, loopLabel, false);
          }
        }
      };
      modeBar.append(b);
    });
    topBar.append(modeBar);

    // Interaktiv A–B diapazon slayderi (bob chiziqlari + A/B tutqichlarini sudrash + bosib o'tish!)
    const scrubWrap = el("div", "yta-lp-scrubwrap");
    const scrub = el("div", "yta-lp-scrub");
    const rail = el("div", "yta-lp-rail");
    if (dur > 0 && chs.length) {
      chs.forEach((ch) => {
        if (ch.t <= 0 || ch.t >= dur) return;
        const tick = el("span", "yta-lp-chtick");
        tick.style.left = clamp((ch.t / dur) * 100, 0, 100).toFixed(2) + "%";
        tick.title = `${fmt(ch.t)} ${ch.title}`;
        rail.append(tick);
      });
    }
    const rangeFill = el("div", "yta-lp-range");
    const playhead = el("div", "yta-lp-playhead");
    const thumbA = el("div", "yta-lp-thumb a", "A");
    const thumbB = el("div", "yta-lp-thumb b", "B");
    rail.append(rangeFill, playhead, thumbA, thumbB);
    scrub.append(rail);
    lpLiveRefs.range = rangeFill;
    lpLiveRefs.playhead = playhead;
    lpLiveRefs.thumbA = thumbA;
    lpLiveRefs.thumbB = thumbB;

    const secFromClientX = (clientX) => {
      const rr = rail.getBoundingClientRect();
      if (!rr.width || !dur) return 0;
      return Math.round(clamp((clientX - rr.left) / rr.width, 0, 1) * dur * 10) / 10;
    };
    scrub.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target === thumbA || e.target === thumbB || !dur || !v) return;
      e.preventDefault();
      e.stopPropagation();
      const tSec = secFromClientX(e.clientX);
      try { v.currentTime = tSec; } catch (_) {}
      updateLoopPopLive();
    });
    const bindScrubThumb = (thumb, isA) => {
      thumb.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !dur) return;
        e.preventDefault();
        e.stopPropagation();
        try { thumb.setPointerCapture(e.pointerId); } catch (_) {}
        thumb.classList.add("drag");
        if (loopA === null) loopA = v ? Math.round(v.currentTime * 10) / 10 : 0;
        if (loopB === null) loopB = Math.min(dur, Math.round((loopA + 30) * 10) / 10);
        const move = (ev) => {
          const sec = secFromClientX(ev.clientX);
          if (isA) loopA = clamp(sec, 0, Math.max(0, loopB - 0.5));
          else loopB = clamp(sec, Math.min(dur, loopA + 0.5), dur);
          loopMode = "ab";
          if (lpLiveRefs.inA) lpLiveRefs.inA.value = fmt(loopA);
          if (lpLiveRefs.inB) lpLiveRefs.inB.value = fmt(loopB);
          updateLoopPopLive();
          paintLoopMarkers();
        };
        const up = () => {
          thumb.classList.remove("drag");
          thumb.removeEventListener("pointermove", move);
          thumb.removeEventListener("pointerup", up);
          thumb.removeEventListener("pointercancel", up);
          if (loopA !== null && loopB !== null && loopB - loopA >= 0.5) {
            setSegmentLoop(loopA, loopB, loopLabel, false);
          }
        };
        thumb.addEventListener("pointermove", move);
        thumb.addEventListener("pointerup", up);
        thumb.addEventListener("pointercancel", up);
      });
    };
    bindScrubThumb(thumbA, true);
    bindScrubThumb(thumbB, false);

    const smeta = el("div", "yta-lp-smeta");
    const curT = el("span", "yta-lp-curt", `${v ? fmt(v.currentTime) : "0:00"} / ${dur ? fmt(dur) : "0:00"}`);
    const durSpan = el("span", "yta-lp-dur", "");
    lpLiveRefs.curT = curT;
    lpLiveRefs.durSpan = durSpan;
    smeta.append(curT, durSpan);
    scrubWrap.append(scrub, smeta);
    topBar.append(scrubWrap);

    // 3. 6 ta qulay navigatsiya yorlig'i (Hammasi | A–B | Treklar | Shadow | Audio | Saqlangan)
    const tabBar = el("div", "yta-lp-tabs");
    [
      ["all", t("lpTabAll")],
      ["ab", t("lpTabAb")],
      ["tracks", `${t("lpTabTracks")}${chs.length ? ` (${chs.length})` : ""}`],
      ["shadow", t("shTab")],
      ["audio", t("audTab")],
      ["saved", `${t("lpTabSaved")}${mySaved.length ? ` (${mySaved.length})` : ""}`],
    ].forEach(([tk, lbl]) => {
      const b = el("button", loopTab === tk ? "on" : "", lbl);
      b.type = "button";
      b.dataset.lptab = tk;
      b.onclick = () => { loopTab = tk; renderLoopPop(); };
      tabBar.append(b);
    });

    const bd = el("div", "yta-lp-body");

    // --- A–B Sozlash bo'limi ---
    const buildAbSection = () => {
      const abBox = el("div", "yta-lp-box");
      const inA = el("input", "yta-lp-in");
      inA.type = "text";
      inA.placeholder = "0:00";
      inA.value = loopA !== null ? fmt(loopA) : (v ? fmt(v.currentTime) : "0:00");
      const inB = el("input", "yta-lp-in");
      inB.type = "text";
      inB.placeholder = dur ? fmt(dur) : "1:00";
      inB.value = loopB !== null ? fmt(loopB) : (dur ? fmt(Math.min(dur, (v ? v.currentTime : 0) + 30)) : "0:30");
      lpLiveRefs.inA = inA;
      lpLiveRefs.inB = inB;

      const mkPointRow = (tag, inp, isA) => {
        const r = el("div", "yta-lp-row");
        const btnNow = el("button", "yta-lp-btn sm", t("loopNow"));
        btnNow.type = "button";
        btnNow.onclick = () => {
          if (!v) return;
          const cur = Math.round(v.currentTime * 10) / 10;
          inp.value = fmt(cur);
          if (isA) {
            loopA = cur;
            if (loopMode === "ab" && loopB !== null && loopB > loopA) setSegmentLoop(loopA, loopB, loopLabel, false);
            else syncAllLoopUI();
          } else {
            loopB = cur;
            const aVal = parseTimeStr(inA.value);
            if (aVal !== null && Math.abs(loopB - aVal) >= 0.5) setSegmentLoop(aVal, loopB, loopLabel, true);
            else syncAllLoopUI();
          }
        };
        const nudge = (delta) => {
          const curVal = parseTimeStr(inp.value);
          if (curVal === null) return;
          const nv = clamp(Math.round((curVal + delta) * 10) / 10, 0, dur || 99999);
          inp.value = fmt(nv);
          const aVal = isA ? nv : parseTimeStr(inA.value);
          const bVal = isA ? parseTimeStr(inB.value) : nv;
          if (loopMode === "ab" && aVal !== null && bVal !== null && Math.abs(bVal - aVal) >= 0.5) {
            setSegmentLoop(aVal, bVal, loopLabel, false);
          } else {
            if (isA) loopA = nv; else loopB = nv;
            updateLoopPopLive();
          }
        };
        const bM5 = el("button", "yta-lp-btn sm", "−5");
        bM5.type = "button"; bM5.onclick = () => nudge(-5);
        const bM1 = el("button", "yta-lp-btn sm", "−1");
        bM1.type = "button"; bM1.onclick = () => nudge(-1);
        const bP1 = el("button", "yta-lp-btn sm", "+1");
        bP1.type = "button"; bP1.onclick = () => nudge(1);
        const bP5 = el("button", "yta-lp-btn sm", "+5");
        bP5.type = "button"; bP5.onclick = () => nudge(5);
        const bJump = el("button", "yta-lp-btn sm", isA ? "▶" : "−3s");
        bJump.type = "button";
        bJump.title = isA ? t("lpJumpA") : t("lpPreviewB");
        bJump.onclick = () => {
          if (!v) return;
          const val = parseTimeStr(inp.value);
          if (val === null) return;
          const aVal = parseTimeStr(inA.value) ?? 0;
          try { v.currentTime = isA ? val : Math.max(aVal, val - 3); } catch (_) {}
          if (v.paused) v.play().catch(() => {});
          updateLoopPopLive();
        };
        inp.onkeydown = (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            const aVal = parseTimeStr(inA.value), bVal = parseTimeStr(inB.value);
            if (aVal !== null && bVal !== null) setSegmentLoop(aVal, bVal, loopLabel, true);
          }
        };
        r.append(el("span", "yta-lp-lbl", tag), inp, btnNow, bM5, bM1, bP1, bP5, bJump);
        return r;
      };
      abBox.append(mkPointRow("A", inA, true), mkPointRow("B", inB, false));

      const actRow = el("div", "yta-lp-acts");
      const btnGo = el("button", "yta-lp-btn pri", t("loopApply"));
      btnGo.type = "button";
      btnGo.onclick = () => {
        const aVal = parseTimeStr(inA.value), bVal = parseTimeStr(inB.value);
        if (aVal === null || bVal === null) { showToast(t("loopBadRange"), "back"); return; }
        setSegmentLoop(aVal, bVal, loopLabel, true);
      };
      const btnCurCh = el("button", "yta-lp-btn", "🎵 " + t("loopCurChap"));
      btnCurCh.type = "button";
      btnCurCh.onclick = () => loopCurrentChapter();
      const shiftSeg = (dir) => {
        const aVal = parseTimeStr(inA.value), bVal = parseTimeStr(inB.value);
        if (aVal === null || bVal === null || bVal <= aVal) return;
        const len = bVal - aVal;
        const na = clamp(aVal + dir * len, 0, Math.max(0, (dur || 99999) - len));
        setSegmentLoop(na, na + len, "", true);
      };
      const bShB = el("button", "yta-lp-btn sm", "◀");
      bShB.type = "button"; bShB.title = t("lpShiftBack"); bShB.onclick = () => shiftSeg(-1);
      const bShF = el("button", "yta-lp-btn sm", "▶");
      bShF.type = "button"; bShF.title = t("lpShiftFwd"); bShF.onclick = () => shiftSeg(1);
      actRow.append(btnGo, btnCurCh, bShB, bShF);
      abBox.append(actRow);

      // Tezkor transport + Nomlab saqlash qatori
      const saveRow = el("div", "yta-lp-row");
      const bRestart = el("button", "yta-lp-btn sm", "↺ A");
      bRestart.type = "button"; bRestart.title = t("lpJumpA");
      bRestart.onclick = () => {
        if (!v) return;
        const target = loopMode === "ab" && loopA !== null ? loopA : 0;
        try { v.currentTime = target; } catch (_) {}
        if (v.paused) v.play().catch(() => {});
        updateLoopPopLive();
      };
      const bPlay = el("button", "yta-lp-btn sm", v && v.paused ? "▶" : "⏸");
      bPlay.type = "button";
      bPlay.onclick = () => {
        if (!v) return;
        if (v.paused) v.play().catch(() => {}); else v.pause();
        updateLoopPopLive();
      };
      lpLiveRefs.playBtn = bPlay;
      const nameIn = el("input", "yta-lp-namein");
      nameIn.type = "text";
      nameIn.placeholder = t("lpNamePh");
      nameIn.value = loopDraftName || loopLabel || "";
      nameIn.oninput = () => { loopDraftName = nameIn.value; };
      const btnSave = el("button", "yta-lp-btn", t("loopSave"));
      btnSave.type = "button";
      btnSave.onclick = () => {
        const aVal = parseTimeStr(inA.value), bVal = parseTimeStr(inB.value);
        if (aVal !== null && bVal !== null && Math.abs(bVal - aVal) >= 0.5) {
          if (loopMode !== "ab" || loopA === null || loopB === null) setSegmentLoop(aVal, bVal, nameIn.value || loopLabel, false);
          saveCurrentLoop(nameIn.value);
        } else {
          showToast(t("loopBadRange"), "back");
        }
      };
      nameIn.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); btnSave.click(); } };
      saveRow.append(bRestart, bPlay, nameIn, btnSave);
      abBox.append(saveRow);

      // Takrorlash soni (∞ / 2× / 3× / 5× / 10×)
      const limRow = el("div", "yta-lp-lim");
      limRow.append(el("span", null, t("loopLimitLbl")));
      [0, 2, 3, 5, 10].forEach((n) => {
        const b = el("button", "yta-lp-btn sm" + (loopLimit === n ? " on" : ""), n === 0 ? "∞" : `${n}×`);
        b.type = "button";
        b.onclick = () => {
          loopLimit = n;
          loopCount = 0;
          if (loopMode === "full" && v) { try { v.loop = n === 0 && loopGapSec === 0; } catch (_) {} }
          renderLoopPop();
          updateHud();
        };
        limRow.append(b);
      });
      const cntEl = el("span", "yta-lp-cnt", `${t("loopCountLbl")}: ${loopCount}${loopLimit ? "/" + loopLimit : ""}`);
      lpLiveRefs.cnt = cntEl;
      limRow.append(cntEl);
      abBox.append(limRow);

      // Mashq tezligi (0.5×..1.5×) va takrorlar orasidagi pauza (0s..3s)
      const spdRow = el("div", "yta-lp-lim yta-lp-spd");
      spdRow.append(el("span", null, t("lpSpeedLbl")));
      const rNow = curRate();
      [0.5, 0.75, 1, 1.25, 1.5].forEach((r) => {
        const b = el("button", "yta-lp-btn sm" + (Math.abs(rNow - r) < 0.02 ? " on" : ""), `${r}×`);
        b.type = "button";
        b.onclick = () => { setRate(r); updateLoopPopLive(); };
        lpLiveRefs.spdBtns.push([r, b]);
        spdRow.append(b);
      });
      abBox.append(spdRow);

      const gapRow = el("div", "yta-lp-lim yta-lp-gap");
      gapRow.append(el("span", null, t("lpGapLbl")));
      [0, 1, 2, 3].forEach((sec) => {
        const b = el("button", "yta-lp-btn sm" + (loopGapSec === sec ? " on" : ""), `${sec}s`);
        b.type = "button";
        b.onclick = () => {
          loopGapSec = sec;
          cancelLoopGap();
          if (loopMode === "full" && v) { try { v.loop = loopLimit === 0 && sec === 0; } catch (_) {} }
          save({ loopGapSec });
          renderLoopPop();
        };
        gapRow.append(b);
      });
      abBox.append(gapRow);

      return abBox;
    };

    // --- Konsert treklari / Boblar bo'limi (Qidiruv + Oldingi/Keyingi trek + 1-bosishda Loop) ---
    const buildTracksSection = (compact) => {
      const col = el("div", "yta-lp-col");
      const secH = el("div", "yta-lp-sec");
      secH.append(el("span", null, `${t("loopChaptersTitle")}${chs.length ? ` (${chs.length})` : ""}`));
      if (chs.length) {
        const nav = el("div", "yta-lp-tb");
        const prevB = el("button", "yta-lp-btn sm", "⏮");
        prevB.type = "button"; prevB.title = t("lpPrevTrack"); prevB.onclick = () => stepChapterLoop(-1);
        const nextB = el("button", "yta-lp-btn sm", "⏭");
        nextB.type = "button"; nextB.title = t("lpNextTrack"); nextB.onclick = () => stepChapterLoop(1);
        nav.append(prevB, nextB);
        secH.append(nav);
      }
      col.append(secH);

      if (chs.length) {
        const sRow = el("div", "yta-lp-tb");
        const sIn = el("input", "yta-lp-search");
        sIn.type = "search";
        sIn.placeholder = t("lpSearchPh");
        sIn.value = loopSearch;
        sRow.append(sIn);
        col.append(sRow);

        const chList = el("div", "yta-lp-list" + (compact ? " compact" : ""));
        const paintTracks = () => {
          chList.replaceChildren();
          lpLiveRefs.chRows = [];
          const q = loopSearch.trim().toLowerCase();
          const curSec = v && isFinite(v.currentTime) ? v.currentTime : 0;
          const filtered = chs.map((ch, idx) => ({ ch, idx })).filter(({ ch }) => !q || ch.title.toLowerCase().includes(q));
          if (!filtered.length) {
            chList.append(el("div", "yta-lp-empty", t("cmdEmpty")));
            return;
          }
          filtered.forEach(({ ch, idx }) => {
            const isOn = loopMode === "ab" && loopA !== null && loopB !== null && Math.abs(loopA - ch.t) < 1 && Math.abs(loopB - ch.end) < 1.5;
            const isPlaying = curSec >= ch.t - 0.2 && curSec < ch.end;
            const row = el("div", "yta-lp-item" + (isOn ? " on" : "") + (isPlaying ? " playing" : ""));
            const playOnly = el("button", "yta-lp-btn sm", "▶");
            playOnly.type = "button";
            playOnly.title = ch.title;
            playOnly.onclick = (e) => {
              e.stopPropagation();
              if (!v) return;
              try { v.currentTime = ch.t; } catch (_) {}
              if (v.paused) v.play().catch(() => {});
              updateLoopPopLive();
            };
            row.append(
              el("span", "yta-lp-itxt", `${idx + 1}. ${ch.title}`),
              el("span", "yta-lp-itm", `${fmt(ch.t)}–${fmt(ch.end)}`),
              playOnly,
              el("span", "yta-lp-btn sm" + (isOn ? " pri" : ""), isOn ? "✓" : "↻")
            );
            row.onclick = () => {
              if (isOn) clearLoop();
              else setSegmentLoop(ch.t, ch.end, ch.title, true);
            };
            lpLiveRefs.chRows.push({ row, start: ch.t, end: ch.end });
            chList.append(row);
          });
        };
        sIn.oninput = () => { loopSearch = sIn.value; paintTracks(); };
        paintTracks();
        col.append(chList);
      } else {
        col.append(el("div", "yta-lp-empty", t("loopNoChapters")));
      }
      return col;
    };

    // --- Saqlangan qismlar bo'limi ---
    const buildSavedSection = (compact, withQuickAdd) => {
      const col = el("div", "yta-lp-col");
      col.append(el("div", "yta-lp-sec", `${t("loopSavedTitle")}${mySaved.length ? ` (${mySaved.length})` : ""}`));
      if (withQuickAdd) {
        const addR = el("div", "yta-lp-tb");
        const nIn = el("input", "yta-lp-namein");
        nIn.type = "text";
        nIn.placeholder = t("lpNamePh");
        nIn.value = loopDraftName || loopLabel || "";
        nIn.oninput = () => { loopDraftName = nIn.value; };
        const addB = el("button", "yta-lp-btn pri", t("loopSave"));
        addB.type = "button";
        addB.onclick = () => {
          if (loopA !== null && loopB !== null && loopB > loopA) saveCurrentLoop(nIn.value);
          else showToast(t("loopBadRange"), "back");
        };
        addR.append(nIn, addB);
        col.append(addR);
      }
      if (mySaved.length) {
        const svList = el("div", "yta-lp-list" + (compact ? " compact" : ""));
        mySaved.forEach((it) => {
          const isOn = loopMode === "ab" && loopA !== null && loopB !== null && Math.abs(loopA - it.a) < 0.6 && Math.abs(loopB - it.b) < 0.6;
          const row = el("div", "yta-lp-item" + (isOn ? " on" : ""));
          const edB = el("button", "yta-lp-btn sm", "✎");
          edB.type = "button";
          edB.title = t("lpEdit");
          edB.onclick = (e) => {
            e.stopPropagation();
            loopA = it.a; loopB = it.b; loopLabel = it.label; loopDraftName = it.label; loopTab = "ab";
            renderLoopPop();
          };
          const del = el("button", "yta-lp-btn sm danger", "×");
          del.type = "button";
          del.onclick = (e) => { e.stopPropagation(); deleteSavedLoop(vid, it.id); };
          row.append(
            el("span", "yta-lp-itxt", it.label),
            el("span", "yta-lp-itm", `${fmt(it.a)}–${fmt(it.b)}`),
            edB,
            del
          );
          row.onclick = () => {
            if (isOn) clearLoop();
            else setSegmentLoop(it.a, it.b, it.label, true);
          };
          svList.append(row);
        });
        col.append(svList);
      } else {
        col.append(el("div", "yta-lp-empty", t("loopNoSaved")));
      }
      return col;
    };

    // --- Shadowing Til Mashqi bo'limi ---
    const buildShadowSection = () => {
      const col = el("div", "yta-lp-col");
      const hero = el("div", "yta-lp-shhero");
      const curPh = shadowOn && shadowPhrases[shadowIdx] ? shadowPhrases[shadowIdx] : null;
      const shOrig = el("div", "yta-lp-shorig", curPh ? curPh.orig : t("shTitle"));
      const shTr = el("div", "yta-lp-shtr", curPh ? (curPh.tr || "") : t("shPracticeDesc"));
      const shStat = el(
        "div",
        "yta-lp-shstat",
        curPh ? `#${shadowIdx + 1}/${shadowPhrases.length} · ${t("shPracticed")}: ${shadowPracticed}` : `${fmtKey(keys.shadow) || "Alt+S"}`
      );
      lpLiveRefs.shOrig = shOrig;
      lpLiveRefs.shTr = shTr;
      lpLiveRefs.shStat = shStat;
      hero.append(shOrig, shTr, shStat);

      const actRow = el("div", "yta-lp-acts");
      const toggleBtn = el("button", "yta-lp-btn " + (shadowOn ? "danger" : "pri"), shadowOn ? t("shStop") : "🎙 " + t("shStart"));
      toggleBtn.type = "button";
      toggleBtn.onclick = () => toggleShadowing();
      const prevP = el("button", "yta-lp-btn sm", "⏮");
      prevP.type = "button"; prevP.title = t("shPrev"); prevP.disabled = !shadowOn;
      prevP.onclick = () => stepShadowPhrase(-1);
      const repP = el("button", "yta-lp-btn sm", "↺");
      repP.type = "button"; repP.title = t("shReplay"); repP.disabled = !shadowOn;
      repP.onclick = () => startShadowPhrase(shadowIdx, true);
      const nextP = el("button", "yta-lp-btn sm", "⏭");
      nextP.type = "button"; nextP.title = t("shNext"); nextP.disabled = !shadowOn;
      nextP.onclick = () => stepShadowPhrase(1);
      actRow.append(toggleBtn, prevP, repP, nextP);

      const cfgBox = el("div", "yta-lp-box");
      const repRow = el("div", "yta-lp-lim");
      repRow.append(el("span", null, t("shRepeats")));
      [1, 2, 3, 0].forEach((n) => {
        const b = el("button", "yta-lp-btn sm" + (shadowRepeats === n ? " on" : ""), n === 0 ? "∞" : `${n}×`);
        b.type = "button";
        b.onclick = () => { shadowRepeats = n; save({ shadowRepeats }); renderLoopPop(); updateShadowCardUI(); };
        repRow.append(b);
      });

      const pauseRow = el("div", "yta-lp-lim");
      pauseRow.append(el("span", null, t("shPause")));
      [["auto", t("shPauseAuto")], [1.5, "1.5s"], [2.5, "2.5s"], [4, "4s"]].forEach(([pv, lbl]) => {
        const b = el("button", "yta-lp-btn sm" + (shadowPause === pv ? " on" : ""), lbl);
        b.type = "button";
        b.onclick = () => { shadowPause = pv; save({ shadowPause }); renderLoopPop(); };
        pauseRow.append(b);
      });

      const autoRow = el("div", "yta-lp-lim");
      autoRow.append(el("span", null, t("shAutoNext")));
      const autoBtn = el("button", "yta-lp-btn sm" + (shadowAutoNext ? " on" : ""), shadowAutoNext ? "ON" : "OFF");
      autoBtn.type = "button";
      autoBtn.onclick = () => { shadowAutoNext = !shadowAutoNext; save({ shadowAutoNext }); renderLoopPop(); };
      autoRow.append(autoBtn);

      const spdRow = el("div", "yta-lp-lim yta-lp-spd");
      spdRow.append(el("span", null, t("lpSpeedLbl")));
      const rNow = curRate();
      [0.75, 0.85, 1].forEach((r) => {
        const b = el("button", "yta-lp-btn sm" + (Math.abs(rNow - r) < 0.02 ? " on" : ""), `${r}×`);
        b.type = "button";
        b.onclick = () => { setRate(r); updateLoopPopLive(); updateShadowCardUI(); };
        lpLiveRefs.spdBtns.push([r, b]);
        spdRow.append(b);
      });

      cfgBox.append(repRow, pauseRow, autoRow, spdRow);
      col.append(hero, actRow, cfgBox);
      return col;
    };

    // --- Pro Audio Studio bo'limi (300% Boost, 5-Band EQ, Silence Skipper, Pitch, Auto-Dubbing, Bilingual PiP) ---
    const buildAudioSection = () => {
      const col = el("div", "yta-lp-col");
      const st = ensureAudioStudio();
      const state = st ? st.getState() : { boostPct: 100, eqPreset: "flat", eqGains: [0, 0, 0, 0, 0], preservesPitch: true, silenceSkip: false, silenceRate: 3, savedSec: 0 };

      const boostBox = el("div", "yta-lp-box");
      const bRow = el("div", "yta-aud-row");
      const bVal = el("span", "yta-aud-val", `${state.boostPct}%`);
      const bRng = document.createElement("input");
      bRng.type = "range"; bRng.min = "50"; bRng.max = "300"; bRng.step = "10"; bRng.value = String(state.boostPct);
      bRng.setAttribute("aria-label", t("audBoost"));
      bRng.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) e.stopPropagation(); });
      bRng.oninput = () => { bVal.textContent = `${bRng.value}%`; if (st) st.setBoost(Number(bRng.value)); };
      bRng.onchange = () => { persistAudioChoice(); };
      bRow.append(el("span", null, t("audBoost")), bRng, bVal);
      const bPresets = el("div", "yta-lp-lim");
      [100, 150, 200, 300].forEach((pct) => {
        const b = el("button", "yta-lp-btn sm" + (state.boostPct === pct ? " on" : ""), `${pct}%`);
        b.type = "button";
        b.onclick = () => { if (st) st.setBoost(pct); persistAudioChoice(); renderLoopPop(); };
        bPresets.append(b);
      });
      boostBox.append(bRow, bPresets);

      const eqBox = el("div", "yta-lp-box");
      const eqRow = el("div", "yta-lp-lim");
      eqRow.append(el("span", null, t("audEq")));
      [
        ["flat", t("audFlat")],
        ["voice", t("audVoice")],
        ["vocal", t("audVocal")],
        ["bass", t("audBass")],
        ["podcast", t("audPod")],
      ].forEach(([pk, lbl]) => {
        const isMatch = state.eqPreset === pk || (pk === "voice" && state.eqPreset === "podcast");
        const b = el("button", "yta-lp-btn sm" + (isMatch ? " on" : ""), lbl);
        b.type = "button";
        b.onclick = () => { if (st) st.setEqPreset(pk); persistAudioChoice(); renderLoopPop(); };
        eqRow.append(b);
      });
      const eqGrid = el("div", "yta-aud-eqgrid");
      const bands = (AUDIO_API && AUDIO_API.EQ_BANDS) || [];
      bands.forEach((bdInfo, idx) => {
        const cell = el("div", "yta-aud-band");
        const gv = el("span", "yta-aud-val", `${state.eqGains[idx] > 0 ? "+" : ""}${state.eqGains[idx]}dB`);
        const sl = document.createElement("input");
        sl.type = "range"; sl.min = "-12"; sl.max = "12"; sl.step = "1"; sl.value = String(state.eqGains[idx] || 0);
        sl.setAttribute("aria-label", `EQ ${bdInfo.label}`);
        sl.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) e.stopPropagation(); });
        sl.oninput = () => {
          const val = Number(sl.value);
          gv.textContent = `${val > 0 ? "+" : ""}${val}dB`;
          if (st) st.setEqBand(idx, val);
        };
        sl.onchange = () => { persistAudioChoice(); };
        cell.append(el("span", null, bdInfo.label), sl, gv);
        eqGrid.append(cell);
      });
      eqBox.append(eqRow, eqGrid);

      const smartBox = el("div", "yta-lp-box");
      const silRow = el("div", "yta-lp-lim");
      silRow.append(el("span", null, `${t("audSilence")}${state.savedSec > 0 ? ` (${t("audSilSaved")}: ${state.savedSec}s)` : ""}`));
      const silToggle = el("button", "yta-lp-btn sm" + (state.silenceSkip ? " on" : ""), state.silenceSkip ? "ON" : "OFF");
      silToggle.type = "button";
      silToggle.onclick = () => { if (st) st.setSilenceSkip(!state.silenceSkip); renderLoopPop(); };
      silRow.append(silToggle);
      [2.5, 3, 4].forEach((sr) => {
        const sb = el("button", "yta-lp-btn sm" + (Math.abs(state.silenceRate - sr) < 0.1 ? " on" : ""), `${sr}×`);
        sb.type = "button";
        sb.onclick = () => { if (st) st.setSilenceSkip(true, sr); renderLoopPop(); };
        silRow.append(sb);
      });

      const pitchRow = el("div", "yta-lp-lim");
      pitchRow.append(el("span", null, t("audPitch")));
      const pitchBtn = el("button", "yta-lp-btn sm" + (state.preservesPitch ? " on" : ""), state.preservesPitch ? "ON" : "OFF");
      pitchBtn.type = "button";
      pitchBtn.onclick = () => { if (st) st.setPreservesPitch(!state.preservesPitch); renderLoopPop(); };
      pitchRow.append(pitchBtn);

      const actRow = el("div", "yta-lp-acts");
      const dubBtn = el("button", "yta-lp-btn" + (dubEnabled ? " pri" : ""), `🔊 ${t("audDub")}`);
      dubBtn.type = "button";
      dubBtn.onclick = () => toggleAutoDubbing();
      const pipBtn = el("button", "yta-lp-btn" + (activePip ? " pri" : ""), `⧉ ${t("audPip")}`);
      pipBtn.type = "button";
      pipBtn.onclick = () => launchBilingualPip();
      const rstBtn = el("button", "yta-lp-btn danger sm", t("audReset"));
      rstBtn.type = "button";
      rstBtn.onclick = () => { if (st) st.resetAll(); if (dubEnabled) toggleAutoDubbing(false); persistAudioChoice(); renderLoopPop(); };
      actRow.append(dubBtn, pipBtn, rstBtn);

      smartBox.append(silRow, pitchRow, actRow);
      const openFullAud = el("button", "yta-lp-btn pri", `🎧 ${t("tabAudio")} — ${t("aoScanBtn")}`);
      openFullAud.type = "button";
      openFullAud.onclick = () => {
        setLoopPop(false);
        openPanel(true).then(() => { tab = "audio"; tabIdx = 4; render(); });
      };
      col.append(openFullAud, boostBox, eqBox, smartBox);
      return col;
    };

    if (loopTab === "ab") {
      bd.append(buildAbSection());
    } else if (loopTab === "tracks") {
      bd.append(buildTracksSection(false));
    } else if (loopTab === "shadow") {
      bd.append(buildShadowSection());
    } else if (loopTab === "audio") {
      bd.append(buildAudioSection());
    } else if (loopTab === "saved") {
      bd.append(buildSavedSection(false, true));
    } else {
      // "Hammasi" yorlig'i: keng oynada (>=540px) avtomatik 2 ustunli professional studioga aylanadi!
      const grid = el("div", "yta-lp-grid split");
      const leftCol = el("div", "yta-lp-col");
      leftCol.append(buildAbSection());
      const rightCol = el("div", "yta-lp-col");
      rightCol.append(buildTracksSection(true));
      if (mySaved.length) rightCol.append(buildSavedSection(true, false));
      grid.append(leftCol, rightCol);
      bd.append(grid);
    }

    lpShell.append(hd, topBar, tabBar, bd);
    updateLoopPopLive();
    if (prevBodyScroll) bd.scrollTop = prevBodyScroll;
    const firstList = bd.querySelector(".yta-lp-list");
    if (firstList && prevListScroll) firstList.scrollTop = prevListScroll;
  }
  const ACTIONS = {
    up: () => setRate(curRate() + spdStep),
    down: () => setRate(curRate() - spdStep),
    preset: () => {
      // Doimiy tezlik almashinuvchi: birinchi bosish -> shu tezlik, qayta bosish -> oldingi (asosiy) tezlikka qaytish
      const r = curRate();
      if (Math.abs(r - spdPreset) < 0.005) setRate(Math.abs(baseRate - spdPreset) < 0.005 ? 1 : baseRate);
      else { baseRate = r; setRate(spdPreset, false, true); }
    },
    normal: () => setRate(1),
    fwd: () => skipBy(skipFwd),
    back: () => skipBy(-skipBack),
    loop: () => toggleLoop(),
    loopFull: () => toggleFullLoop(),
    loopMenu: () => setLoopPop(!loopPopOpen),
    sub: () => toggleSubtitles(),
    shadow: () => toggleShadowing(),
  };

  // Tugma birikmalari: e.code bo'yicha (klaviatura tilidan mustaqil) + modifikatorlar
  const MOD_CODES = new Set(["ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "AltLeft", "AltRight", "MetaLeft", "MetaRight"]);
  const modMask = (e) => (e.ctrlKey ? 1 : 0) | (e.altKey ? 2 : 0) | (e.shiftKey ? 4 : 0) | (e.metaKey ? 8 : 0);
  const keyLabel = (e) => {
    const special = { " ": "Space", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓" };
    if (special[e.key]) return special[e.key];
    // Keep layout-independent Latin labels even if user binds keys on Cyrillic keyboard layout
    if (e.code && /^Key([A-Z])$/.test(e.code)) return e.code.slice(3);
    if (e.code && /^Digit([0-9])$/.test(e.code)) return e.code.slice(5);
    return e.key.length === 1 ? e.key.toUpperCase() : e.key;
  };
  const fmtKey = (b) => (b ? (b.m & 1 ? "Ctrl+" : "") + (b.m & 2 ? "Alt+" : "") + (b.m & 4 ? "Shift+" : "") + (b.m & 8 ? "⌘+" : "") + b.k : "");
  const NON_TEXT_INPUTS = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image", "hidden"]);
  const isTypingTarget = (e) => {
    const raw = (e.composedPath && e.composedPath()[0]) || e.target;
    const t0 = raw && raw.nodeType === 3 ? raw.parentElement : raw;
    if (!t0 || t0.nodeType !== 1) return false;
    if (t0.isContentEditable) return true;
    const role = (t0.getAttribute && t0.getAttribute("role")) || "";
    if (role === "textbox" || role === "combobox" || role === "searchbox") return true;
    const tag = (t0.tagName || "").toUpperCase();
    if (tag === "TEXTAREA" || tag === "SELECT") return true;
    if (tag === "INPUT") {
      const itype = String(t0.type || "text").toLowerCase();
      return !NON_TEXT_INPUTS.has(itype);
    }
    return !!(t0.closest && t0.closest("[contenteditable='true'], [contenteditable=''], [contenteditable='plaintext-only'], [role='textbox']"));
  };
  function startCapture(name) { capturing = name; settingsUI && settingsUI.sync(); }
  function endCapture() { capturing = null; settingsUI && settingsUI.sync(); updateHud(); }
  function handleCapture(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (MOD_CODES.has(e.code)) return; // faqat modifikator: asosiy tugmani kutamiz
    const name = capturing;
    if (e.code === "Escape") return endCapture();
    if (e.code === "Backspace" || e.code === "Delete") keys[name] = null;
    else {
      const b = { c: e.code, k: keyLabel(e), m: modMask(e) };
      // Bir tugma ikki amalda bo'lmasin: eskisidan olib tashlanadi
      Object.keys(keys).forEach((n) => { if (n !== name && keys[n] && keys[n].c === b.c && keys[n].m === b.m) keys[n] = null; });
      keys[name] = b;
    }
    save({ keys });
    endCapture();
  }
  // Capture fazasida: YouTube va panel inputlari to'xtatib qo'ymasidan OLDIN ishlaydi
  window.addEventListener("keydown", (e) => {
    if (capturing) return handleCapture(e);
    if (e.isComposing) return;
    // Global panel & command palette shortcuts (Alt+Y, Alt+K) — har qanday fokus holatida ishlaydi
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      if (e.code === "KeyY") {
        e.preventDefault();
        e.stopImmediatePropagation();
        openPanel(!isOpen());
        return;
      }
      if (e.code === "KeyK") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!isOpen()) openPanel(true).then(() => setCmdPalette(true));
        else setCmdPalette(!cmdOpen);
        return;
      }
    }
    if (capturing) return handleCapture(e);
    if (e.isComposing || isTypingTarget(e)) return;
    const v = getVideoEl();
    if (!v) return;
    const m = modMask(e);
    for (const name of Object.keys(ACTIONS)) {
      const b = keys[name];
      if (b && b.c === e.code && b.m === m) {
        e.preventDefault();
        e.stopImmediatePropagation();
        ACTIONS[name]();
        return;
      }
    }
  }, true);
  document.addEventListener("pointerdown", (e) => {
    if (capturing && !(e.target.closest && e.target.closest(".yta-keycap"))) endCapture();
  }, true);

  // Suzuvchi tezlik tabloi
  function numField(get, set, o) {
    const w = el("label", "yta-num");
    const inp = el("input");
    inp.type = "number"; inp.min = String(o.min); inp.max = String(o.max); inp.step = String(o.step);
    const sync = () => { if (document.activeElement !== inp) inp.value = String(+get().toFixed(2)); };
    inp.onchange = () => {
      const v = parseFloat(inp.value);
      if (isFinite(v)) set(clamp(v, o.min, o.max));
      sync();
      updateHud();
    };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") inp.blur(); };
    w.append(inp);
    if (o.unit) w.append(el("span", null, o.unit));
    return { node: w, sync };
  }
  // Bosib turilsa takrorlanadi (tez sozlash); window pointerup/cancel bilan 100% sizishsiz to'xtaydi
  function holdable(b, fn) {
    let t1 = 0, t2 = 0, active = false;
    const stop = () => {
      if (!active && !t1 && !t2) return;
      active = false;
      clearTimeout(t1); clearInterval(t2); t1 = t2 = 0;
      window.removeEventListener("pointerup", stop, true);
      window.removeEventListener("pointercancel", stop, true);
      window.removeEventListener("blur", stop);
    };
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      fn();
      stop();
      active = true;
      window.addEventListener("pointerup", stop, true);
      window.addEventListener("pointercancel", stop, true);
      window.addEventListener("blur", stop);
      t1 = setTimeout(() => { if (active) t2 = setInterval(fn, 85); }, 380);
    });
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => b.addEventListener(ev, stop));
    b.onclick = (e) => { if (e.detail === 0) fn(); };
  }
  function hb(ico, onClick, label, hold) {
    const b = el("button", "yta-hb");
    b.type = "button";
    if (ico) b.append(icon(ico, 16));
    const lab = el("span", "yta-hbl", label || "");
    const kb = el("kbd");
    b.append(lab, kb);
    if (hold) holdable(b, onClick);
    else b.onclick = onClick;
    return { b, lab, kb };
  }
  hud = el("div");
  hud.id = "yta-hud";
  const hudBox = el("div", "yta-hud-box");
  const hudDrag = el("div", "yta-hud-drag");
  hudDrag.append(icon("dots", 14));
  const hudVal = el("button", "yta-hud-val");
  hudVal.type = "button";
  const hib = (ico, onClick, cls, hold) => {
    const b = el("button", "yta-hib" + (cls ? " " + cls : ""));
    b.type = "button";
    b.append(icon(ico, 14));
    if (hold) holdable(b, onClick);
    else b.onclick = onClick;
    return b;
  };
  const hudStDown = hib("minus", () => ACTIONS.down(), "st", true);
  const hudStUp = hib("plus", () => ACTIONS.up(), "st", true);
  const hudLoopBtn = hib("repeat", (e) => { if (e && e.shiftKey) toggleLoop(); else setLoopPop(!loopPopOpen); }, "lp");
  const hudLoopPillBadge = el("button", "yta-hud-lpbadge", "∞");
  hudLoopPillBadge.type = "button";
  hudLoopPillBadge.onclick = (e) => { e.stopPropagation(); setLoopPop(!loopPopOpen); };
  const hudEditBtn = hib("pencil", () => { hudEditOpen = !hudEditOpen; updateHud(); }, "ed");
  const hudModeBtn = hib("shrink", () => {
    hudMode = hudMode === "full" ? "mini" : hudMode === "mini" ? "pill" : "full";
    save({ hudMode });
    updateHud();
    settingsUI && settingsUI.sync();
  });
  const hudCloseBtn = hib("x", () => { hudOn = false; save({ hudOn }); updateHud(); settingsUI && settingsUI.sync(); });
  const hudHead = el("div", "yta-hud-head");
  hudHead.append(hudDrag, hudVal, hudLoopPillBadge, el("span", "yta-grow"), hudStDown, hudStUp, hudLoopBtn, hudEditBtn, hudModeBtn, hudCloseBtn);
  const hudRange = el("input", "yta-hud-range");
  hudRange.type = "range"; hudRange.min = "0.25"; hudRange.max = "4"; hudRange.step = "0.05";
  hudRange.addEventListener("pointerdown", () => { hudRangeActive = true; });
  const endRange = () => { hudRangeActive = false; try { hudRange.blur(); } catch (_) {} };
  hudRange.addEventListener("pointerup", endRange);
  hudRange.addEventListener("pointercancel", endRange);
  hudRange.addEventListener("change", endRange);
  hudRange.oninput = () => setRate(parseFloat(hudRange.value), true);
  const hDown = hb("minus", ACTIONS.down, "", true), hUp = hb("plus", ACTIONS.up, "", true);
  const hudRow1 = el("div", "yta-hud-row");
  hudRow1.append(hDown.b, hudRange, hUp.b);
  const hBack = hb("rew", ACTIONS.back), hNorm = hb(null, ACTIONS.normal), hPre = hb(null, ACTIONS.preset), hFwd = hb("fwd", ACTIONS.fwd);
  const hudRow2 = el("div", "yta-hud-row act");
  hudRow2.append(hBack.b, hNorm.b, hPre.b, hFwd.b);
  const hudLoopBar = el("div", "yta-hud-loop");
  const hudLoopTxt = el("span", "yta-hud-looptxt");
  hudLoopTxt.onclick = () => setLoopPop(!loopPopOpen);
  const hudLoopX = hib("x", () => clearLoop(), "lpx");
  hudLoopBar.append(icon("repeat", 12), hudLoopTxt, hudLoopX);
  const hudFields = [
    ["spStep", numField(() => spdStep, (v) => { spdStep = v; save({ spdStep }); }, { min: 0.01, max: 2, step: 0.01 })],
    ["spPreset", numField(() => spdPreset, (v) => { spdPreset = v; save({ spdPreset }); }, { min: 0.1, max: 16, step: 0.05, unit: "×" })],
    ["spBack", numField(() => skipBack, (v) => { skipBack = v; save({ skipBack }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })],
    ["spFwd", numField(() => skipFwd, (v) => { skipFwd = v; save({ skipFwd }); }, { min: 0.1, max: 600, step: 0.1, unit: "s" })],
  ];
  const hudEdit = el("div", "yta-collapse");
  const hudEditIn = el("div", "yta-hud-edit");
  hudFields.forEach(([key, f]) => { const c = el("div", "yta-hud-f"); c.append(el("span", null, ""), f.node); c.dataset.k = key; hudEditIn.append(c); });
  hudEdit.append(hudEditIn);
  const hudRs = el("div", "yta-hud-rs");
  hudRs.append(icon("grip", 12));
  hudBox.append(hudHead, hudRow1, hudRow2, hudLoopBar, hudEdit, hudRs);
  hud.append(hudBox);
  document.documentElement.append(hud, toast);

  // Tablo YT Assistant ikonkasi kabi videoning o'zida (#movie_player ichida) turadi va burchakka biriktiriladi:
  // pleyer o'lchami, teatr/to'liq ekran rejimi o'zgarganda ham joyida qoladi.
  const HUD_CORNERS = ["tl", "tr", "bl", "br"];
  const hudPresetPos = (a) => ({ a, x: 14, y: a[0] === "b" ? 72 : 14 }); // pastda boshqaruv paneli ustida
  const defaultHudPos = () => hudPresetPos(placement === "tl" ? "tr" : "tl");
  const hudPosOrDef = () => hudPos || defaultHudPos();
  function placeHud() {
    const player = getActivePlayerHost();
    const host = player || document.fullscreenElement || document.documentElement;
    const where = player ? "player" : "page";
    hud.dataset.where = where;
    toast.dataset.where = where;
    if (hud.parentElement !== host) host.append(hud);
    if (toast.parentElement !== host) host.append(toast);
  }
  function applyHudPos() {
    const p = hudPosOrDef();
    const a = HUD_CORNERS.includes(p.a) ? p.a : "tl";
    const st = hud.style;
    st.left = st.right = st.top = st.bottom = "auto";
    st[a[1] === "l" ? "left" : "right"] = Math.max(0, p.x) + "px";
    st[a[0] === "t" ? "top" : "bottom"] = Math.max(0, p.y) + "px";
  }
  // Tablo pleyer chegarasidan chiqib ketmasligi uchun (kichik pleyer, teatr rejimi)
  function clampHud() {
    const host = hud.parentElement;
    if (!host || host === document.documentElement || !hud.classList.contains("show")) return;
    const pr = host.getBoundingClientRect(), hr = hud.getBoundingClientRect();
    if (!pr.width || !hr.width) return;
    const p = { ...hudPosOrDef() };
    const over = (side, v) => Math.max(0, v);
    const dx = p.a[1] === "l" ? hr.right - pr.right : pr.left - hr.left;
    const dy = p.a[0] === "t" ? hr.bottom - pr.bottom : pr.top - hr.top;
    if (dx > 0 || dy > 0) {
      p.x = Math.max(0, p.x - over("x", dx));
      p.y = Math.max(0, p.y - over("y", dy));
      const st = hud.style;
      st[p.a[1] === "l" ? "left" : "right"] = p.x + "px";
      st[p.a[0] === "t" ? "top" : "bottom"] = p.y + "px";
    }
  }
  // Tablo ko'rinishi: dizayn, o'lcham, shrift (sozlamalarda o'zgaradi)
  function applyHudLook() {
    hud.dataset.hs = hudStyle;
    hud.dataset.mode = hudMode;
    hud.style.setProperty("--hs", String(hudScale));
    hud.style.setProperty("--hfs", hudFs + "px");
    // Panel rangi: ajratish rangi (+ dizaynga mos fon); "Avto" bo'lsa asosiy ranglarga ergashadi
    const X = hudColor ? accentHex(hudColor) : "";
    const hs = hud.style;
    ["--hbg", "--hfg"].forEach((k) => hs.removeProperty(k));
    hs.setProperty("--accent", X || panel.style.getPropertyValue("--accent") || ACCENTS.purple);
    if (X) {
      if (hudStyle === "glass") hs.setProperty("--hbg", `color-mix(in srgb, ${X} 34%, rgba(18, 18, 26, .82))`);
      else if (hudStyle === "light") hs.setProperty("--hbg", `color-mix(in srgb, ${X} 16%, rgba(255, 255, 255, .92))`);
      else if (hudStyle === "solid") { hs.setProperty("--hbg", X); hs.setProperty("--hfg", lumOf(X) > 0.55 ? "#111" : "#fff"); }
      else if (hudStyle === "text") hs.setProperty("--hfg", X);
    }
    alignSign();
    const f = hudFont && FONTS[hudFont];
    if (f) { if (f.web) ensureWebFont(hudFont); hud.style.setProperty("--hf", f.stack); toast.style.setProperty("--hf", f.stack); }
    else { hud.style.removeProperty("--hf"); toast.style.removeProperty("--hf"); }
  }
  function updateHud() {
    if (hud.classList.contains("dragging") || hud.classList.contains("resizing")) return;
    hud.dataset.theme = effTheme();
    applyHudLook();
    placeHud();
    // Zaxira: tahrir maydoni yo'qolib qolsa, raqam tugmasini qaytaramiz
    if (!hudVal.isConnected && !hud.querySelector(".yta-hud-in")) hudHead.insertBefore(hudVal, hudDrag.nextSibling);
    const v = getVideoEl();
    const show = hudOn && !!v && (!!getVideoId() || isVisibleEl(v));
    hud.classList.toggle("show", show);
    hud.classList.toggle("editing", hudEditOpen);
    hudEdit.classList.toggle("shut", !hudEditOpen || hudMode !== "full");
    hudEditBtn.classList.toggle("on", hudEditOpen);
    hudModeBtn.title = hudMode === "full" ? t("hmMini") : hudMode === "mini" ? t("hmPill") : t("hmFull");
    hudCloseBtn.title = t("hudHide"); hudEditBtn.title = t("hudEdit");
    hudStDown.title = t("spDown"); hudStUp.title = t("spUp");
    hudLoopBtn.title = t("loopTip") + (keys.loopMenu ? ` (${fmtKey(keys.loopMenu)})` : "");
    const loopOn = loopMode !== "off";
    hudLoopBtn.classList.toggle("on", loopOn);
    hudLoopBar.classList.toggle("show", loopOn && hudMode !== "pill");
    hudLoopPillBadge.classList.toggle("show", loopOn);
    if (loopMode === "full") {
      hudLoopPillBadge.textContent = loopLimit ? `∞ ${loopCount}/${loopLimit}` : "∞";
      hudLoopTxt.textContent = `${t("loopModeFull")}${loopCount ? ` · ${loopCount}${loopLimit ? "/" + loopLimit : "×"}` : ""}`;
    } else if (loopMode === "ab" && loopA !== null) {
      hudLoopPillBadge.textContent = loopB !== null ? `${fmt(loopA)}–${fmt(loopB)}` : `A ${fmt(loopA)}`;
      const lbl = loopLabel ? `${loopLabel.slice(0, 16)} · ` : "";
      hudLoopTxt.textContent = loopB !== null ? `${lbl}${fmt(loopA)} ⇄ ${fmt(loopB)}${loopCount ? ` (${loopCount}×)` : ""}` : `A ${fmt(loopA)} → B…`;
    }
    ensureYtpLoopBtn();
    if (!show) return;
    const r = curRate();
    if (hudVal.isConnected) setRateNode(hudVal, r);
    const rr = clamp(r, 0.25, 4);
    if (!hudRangeActive) hudRange.value = String(rr);
    hudRange.style.setProperty("--p", ((rr - 0.25) / 3.75) * 100 + "%");
    hDown.b.title = t("spDown") + (keys.down ? ` (${fmtKey(keys.down)})` : "");
    hUp.b.title = t("spUp") + (keys.up ? ` (${fmtKey(keys.up)})` : "");
    hBack.b.title = t("spBack") + (keys.back ? ` (${fmtKey(keys.back)})` : "");
    hFwd.b.title = t("spFwd") + (keys.fwd ? ` (${fmtKey(keys.fwd)})` : "");
    hNorm.b.title = t("hudNormal") + (keys.normal ? ` (${fmtKey(keys.normal)})` : "");
    hPre.b.title = t("spPreset") + (keys.preset ? ` (${fmtKey(keys.preset)})` : "");
    hBack.lab.textContent = "−" + fmtRate(skipBack) + "s";
    hFwd.lab.textContent = "+" + fmtRate(skipFwd) + "s";
    hNorm.lab.textContent = rateStr(1);
    hPre.lab.textContent = rateStr(spdPreset);
    [[hBack, "back"], [hFwd, "fwd"], [hNorm, "normal"], [hPre, "preset"]].forEach(([h, n]) => { h.kb.textContent = keys[n] ? fmtKey(keys[n]) : ""; });
    hNorm.b.classList.toggle("cur", Math.abs(r - 1) < 0.005);
    hPre.b.classList.toggle("cur", Math.abs(r - spdPreset) < 0.005);
    hudFields.forEach(([key, f]) => { f.sync(); hudEditIn.querySelector(`[data-k="${key}"] > span`).textContent = t(key); });
    applyHudPos();
    clampHud();
  }
  // Yengil 1-soniyalik nazorat: sudrash/slayder/tugma bosishiga xalaqit bermaydi, faqat uzilgan DOM va reklamadan keyingi tezlikni tiklaydi
  function syncHudTick() {
    if (hud.classList.contains("dragging") || hud.classList.contains("resizing")) return;
    if (!btn.isConnected || (placement !== "classic" && btn.dataset.where !== "player")) placeButton();
    const v = getVideoEl();
    const show = hudOn && !!v && (!!getVideoId() || isVisibleEl(v));
    const wasShown = hud.classList.contains("show");
    if (!hud.isConnected || (show && !wasShown) || (!show && wasShown)) {
      updateHud();
    } else if (show) {
      const player = getActivePlayerHost();
      const targetHost = player || document.fullscreenElement || document.documentElement;
      if (hud.parentElement !== targetHost) placeHud();
      if (hud.dataset.mode !== hudMode) hud.dataset.mode = hudMode;
      paintRate();
    }
    // Reklama tugagandan so'ng foydalanuvchi tanlagan tezlikni avtomatik tiklash
    const adNow = isAdPlaying();
    if (wasAd && !adNow && v && desiredRate != null && (!desiredVid || desiredVid === (getVideoId() || ""))) {
      if (Math.abs(v.playbackRate - desiredRate) > 0.005) {
        lastSet = { r: desiredRate, t: Date.now() };
        enforceN = 0;
        applyRateToVideo(v, desiredRate);
        refreshRate();
      }
    }
    wasAd = adNow;
  }
  // Tezlik qiymatiga bosib, aniq son kiritish
  let hudDragged = false;
  hudVal.onclick = () => {
    if (hudDragged) { hudDragged = false; return; }
    const inp = el("input", "yta-hud-in");
    inp.type = "number"; inp.min = "0.1"; inp.max = "16"; inp.step = "0.05";
    inp.value = String(+curRate().toFixed(2));
    let closed = false;
    const end = (apply) => {
      if (closed) return;
      closed = true;
      if (apply) { const v = parseFloat(inp.value); if (isFinite(v)) setRate(v); }
      inp.replaceWith(hudVal);
      updateHud();
    };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") end(true); else if (e.key === "Escape") end(false); };
    inp.onblur = () => end(true);
    hudVal.replaceWith(inp);
    if (!inp.getClientRects().length) { end(false); return; } // ko'rinmasa, tahrirga kirmaymiz (bo'sh tablo bo'lib qolmasin)
    inp.focus();
    inp.select();
  };
  let hudScaleSaveT = 0;
  hud.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (e.ctrlKey) { // Ctrl + g'ildirak: tablo o'lchami
      hudScale = round2(clamp(hudScale * (e.deltaY < 0 ? 1.06 : 0.94), 0.6, 2.4));
      applyHudLook();
      clearTimeout(hudScaleSaveT);
      hudScaleSaveT = setTimeout(() => { save({ hudScale }); settingsUI && settingsUI.sync(); }, 300);
      return;
    }
    (e.deltaY < 0 ? ACTIONS.up : ACTIONS.down)();
  }, { passive: false });
  // Sudrash: to'liq/ixcham rejimda sarlavhaning bo'sh joyidan, "faqat tezlik" rejimida butun tabloni ushlab
  hudBox.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const tg = e.target;
    if (tg.closest && tg.closest(".yta-hud-rs")) return;
    const pill = hudMode === "pill";
    const free = tg.closest && tg.closest(".yta-hud-head") && !tg.closest("button, input");
    if (!pill && !free) return;
    if (!(tg.closest && tg.closest("button, input"))) e.preventDefault();
    const r = hud.getBoundingClientRect();
    const off = { x: e.clientX - r.left, y: e.clientY - r.top }, start = { x: e.clientX, y: e.clientY };
    let active = false;
    const move = (ev) => {
      if (!active) {
        if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4) return;
        active = true;
        hudDragged = true;
        hud.classList.add("dragging");
      }
      const host = hud.parentElement;
      const pr = !host || host === document.documentElement ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight } : host.getBoundingClientRect();
      const left = clamp(ev.clientX - off.x, pr.left, Math.max(pr.left, pr.right - r.width));
      const top = clamp(ev.clientY - off.y, pr.top, Math.max(pr.top, pr.bottom - r.height));
      const a = (top + r.height / 2 - pr.top < pr.height / 2 ? "t" : "b") + (left + r.width / 2 - pr.left < pr.width / 2 ? "l" : "r");
      hudPos = {
        a,
        x: Math.round(a[1] === "l" ? left - pr.left : pr.right - (left + r.width)),
        y: Math.round(a[0] === "t" ? top - pr.top : pr.bottom - (top + r.height)),
      };
      applyHudPos();
    };
    const up = () => {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
      hud.classList.remove("dragging");
      if (active) save({ hudPos });
      setTimeout(() => { hudDragged = false; }, 0);
    };
    // window + capture: tez harakatda ko'rsatkich tablodan chiqib ketsa ham, qo'yib yuborish tablo ustida "yutilib" qolsa ham ishlaydi
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
  });
  hudBox.addEventListener("dblclick", () => {
    if (hudMode !== "pill") return;
    hudMode = "full";
    save({ hudMode });
    updateHud();
    settingsUI && settingsUI.sync();
  });
  // Qo'lda o'lcham: burchakdagi tutqichni tortish
  hudRs.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const w0 = hudBox.getBoundingClientRect().width, s0 = hudScale, x0 = e.clientX;
    hudRs.setPointerCapture(e.pointerId);
    hud.classList.add("resizing");
    const move = (ev) => {
      hudScale = round2(clamp((s0 * (w0 + (ev.clientX - x0))) / w0, 0.6, 2.4));
      applyHudLook();
    };
    const up = () => {
      hudRs.removeEventListener("pointermove", move);
      hudRs.removeEventListener("pointerup", up);
      hudRs.removeEventListener("pointercancel", up);
      hud.classList.remove("resizing");
      save({ hudScale });
      settingsUI && settingsUI.sync();
    };
    hudRs.addEventListener("pointermove", move);
    hudRs.addEventListener("pointerup", up);
    hudRs.addEventListener("pointercancel", up);
  });
  hudRs.addEventListener("dblclick", (e) => { e.stopPropagation(); hudScale = 1; applyHudLook(); save({ hudScale }); settingsUI && settingsUI.sync(); });
  // Tablo ustidagi bosishlar YouTube pleyeriga o'tib ketmasin
  ["click", "dblclick", "mousedown", "pointerdown", "mouseup", "pointerup", "wheel", "contextmenu"].forEach((ev) =>
    hud.addEventListener(ev, (e) => e.stopPropagation())
  );
  // Faqat yozish maydonlaridagi tugmalar YouTube'ga o'tmaydi; tugmalarga fokus berilmaydi, shuning uchun YouTube'ning o'z tugmalari (Space, strelkalar) ishlayveradi
  ["keydown", "keyup"].forEach((ev) => hud.addEventListener(ev, (e) => { if (e.target && e.target.tagName === "INPUT") e.stopPropagation(); }));
  hud.addEventListener("mousedown", (e) => { if (e.target.closest && e.target.closest("button")) e.preventDefault(); });
  // YouTube tezlikni o'zi qaytarib qo'ysa (video almashishi, reklama, sifat almashishi), tanlangan tezlik qayta qo'llanadi;
  // tashqaridan (YouTube tezlik menyusi) ongli o'zgargan bo'lsa, qabul qilinadi.
  document.addEventListener("ratechange", (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || v !== getVideoEl()) return;
    if (isAdPlaying()) return;
    if (lastSet.t && Date.now() - lastSet.t < 1500 && Math.abs(v.playbackRate - lastSet.r) > 0.001 && enforceN < 5) {
      enforceN++;
      applyRateToVideo(v, lastSet.r);
      return;
    }
    if (Date.now() - lastSet.t >= 1500) {
      desiredRate = v.playbackRate;
      desiredVid = getVideoId() || "";
      try { v.defaultPlaybackRate = v.playbackRate; } catch (_) {}
      if (Math.abs(v.playbackRate - spdPreset) > 0.005) baseRate = v.playbackRate;
    }
    refreshRate();
  }, true);
  // Video qayta boshlanganda / sifat almashganda / reklamadan qaytganda tezlik va HUD ni darhol sinxronlash
  ["playing", "loadeddata"].forEach((evName) => {
    document.addEventListener(evName, (e) => {
      const v = e.target;
      if (!(v instanceof HTMLVideoElement) || v !== getVideoEl()) return;
      const adNow = isAdPlaying();
      if (!adNow && desiredRate != null && (!desiredVid || desiredVid === (getVideoId() || "")) && Math.abs(v.playbackRate - desiredRate) > 0.005) {
        lastSet = { r: desiredRate, t: Date.now() };
        enforceN = 0;
        applyRateToVideo(v, desiredRate);
      }
      wasAd = adNow;
      refreshRate();
    }, true);
  });
  // Video ijro hodisasi: To'liq Loop, A–B Loop, video ustidagi jonli subtitr va Matn tabini sinxronlash
  let lastSyncT = 0;
  document.addEventListener("timeupdate", (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || v !== getVideoEl()) return;
    if (isAdPlaying()) return;
    if (shadowOn && handleShadowTick(v)) return;
    if (handleLoopTick(v)) return;
    checkSponsorBlock(v);
    const now = Date.now();
    if (now - lastSyncT < 250) return;
    lastSyncT = now;
    if (capMode !== "off") updateCapOverlay();
    syncTranscriptLine();
    if (isOpen()) updateMiniTimeline();
    if (loopPopOpen) updateLoopPopLive();
  }, true);
  // Failsafe: video tugashiga yetib kelsa ham To'liq Loop ishonchli qaytadi (hatto playlist/autoplay bo'lsa ham)
  document.addEventListener("ended", (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || v !== getVideoEl()) return;
    if (shadowOn && shadowPhase === "listen") {
      enterShadowSpeakPhase(v);
      return;
    }
    if (loopMode === "full") {
      const now = Date.now();
      if (now - loopEndedGuardAt > 400) {
        loopEndedGuardAt = now;
        loopCount++;
      }
      if (loopLimit > 0 && loopCount >= loopLimit) {
        clearLoop(true);
        showToast(t("loopDoneToast"), "back");
        return;
      }
      restartLoopAt(v, 0);
      updateHud();
      if (loopPopOpen) updateLoopPopLive();
    } else if (loopMode === "ab" && loopA !== null && loopB !== null) {
      restartLoopAt(v, loopA);
      if (loopPopOpen) updateLoopPopLive();
    }
  }, true);
  let vpResizeRaf = 0;
  const onViewportChange = () => {
    if (vpResizeRaf) return;
    vpResizeRaf = requestAnimationFrame(() => {
      vpResizeRaf = 0;
      if (!hud.classList.contains("dragging")) { applyHudPos(); clampHud(); }
      if (!panel.classList.contains("resizing") && !panel.classList.contains("dragging")) applyPanelSize();
      if (typeof clampLoopPop === "function" && loopPopOpen && !loopPop.classList.contains("resizing") && !loopPop.classList.contains("dragging")) {
        clampLoopPop();
      }
    });
  };
  addEventListener("resize", onViewportChange);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onViewportChange);
  // Shorts va SPA o'tishlarida yt-navigate-finish chiqmay qolsa ham URL o'zgarishini va DOM uzilishini ushlaymiz
  setInterval(() => {
    if (document.hidden) return;
    if (location.href !== lastHref) {
      lastHref = location.href;
      onNavigate();
    }
    syncHudTick();
    ensureYtpLoopBtn();
    if (loopMode !== "off" && !document.querySelector(".yta-ytloop-band")) paintLoopMarkers();
    applyChannelSpeed();
    if (capMode !== "off") updateCapOverlay();
  }, 1000);

  // YouTube SPA: video almashganda holatni tozalash (barcha taymerlar va oqimlar xavfsiz bekor qilinadi)
  const navTimers = [];
  const scheduleNav = (fn, ms) => {
    const tid = setTimeout(fn, ms);
    navTimers.push(tid);
    return tid;
  };
  const clearNavTimers = () => {
    while (navTimers.length) clearTimeout(navTimers.pop());
  };
  function onNavigate() {
    lastHref = location.href;
    clearNavTimers();
    if (capturing) endCapture();
    if (activeCropCleanup) { activeCropCleanup(false); activeCropCleanup = null; }
    const id = getVideoId();
    updateHud();
    scheduleNav(updateHud, 900);
    scheduleNav(placeButton, 700);
    scheduleNav(placeButton, 2500);
    if (id === videoId) return;
    videoId = id;
    appliedChVid = "";
    desiredRate = null;
    desiredVid = "";
    wasAd = false;
    statusNote = "";
    fixing = false;
    loadToken++;
    transcript = null; transcriptError = null; captionTracks = []; activeTrackIdx = -1; userScrolledUp = false; chat = [];
    isAiSub = false; subSource = ""; isMusicVid = false; aiSubBusy = false; aiSubErrMsg = ""; aiSubProgTxt = ""; lrcBusy = false; customLrcQuery = ""; presetsMenuOpen = false; moreMenuOpen = false;
    Object.keys(anStore).forEach((k) => delete anStore[k]);
    anLive = ""; anError = null; pending.analyze = 0; anToken++;
    if (anCancel) { anCancel.aborted = true; anCancel.cancel && anCancel.cancel(); anCancel = null; }
    stopTts(false); stopVoiceInput(); closeWordPop(false);
    clearSbMarkers(); sbSegments = []; sbSkippedSet = new Set();
    if (id && sbOn) loadSponsorBlock(id);
    analysisText = null; analysisProg = null; qaStage = ""; renderedLen = 0; waitShown = false;
    videoMeta = null; trLang = "orig"; trPending = null; trError = null; trQuery = ""; lastCurRow = null;
    attachedFrames = []; commentsCache = null; pageInnertube = null;
    clearLoop(true);
    stopShadowing(true);
    if (shadowCoach && typeof shadowCoach.destroy === "function") { shadowCoach.destroy(); shadowCoach = null; }
    if (activePip && typeof activePip.close === "function") { activePip.close(); activePip = null; }
    if (autoDubber) autoDubber.resetCue();
    closeMindMap();
    heatmapPts = []; lastHeatmapVid = "";
    audioAnalysis = null; audioAnalysisVid = "";
    scheduleNav(applyPersistedAudioMode, 750);
    setLoopPop(false);
    hideSelPop();
    if (capOverlay) capOverlay.classList.remove("show");
    if (capBar) capBar.classList.remove("show");
    Object.keys(trStore).forEach((k) => delete trStore[k]);
    Object.keys(sumStore).forEach((k) => delete sumStore[k]);
    summaryText = null; summaryError = null; draft = "";
    pending.summary = 0; pending.qa = 0; streamText = ""; summaryLive = ""; trStart = 0; qaToken++; sumToken++; trToken++;
    if (qaCancel) { qaCancel.aborted = true; qaCancel.cancel && qaCancel.cancel(); qaCancel = null; }
    if (summaryCancel) { summaryCancel.aborted = true; summaryCancel.cancel && summaryCancel.cancel(); summaryCancel = null; }
    activePorts.forEach((p) => { try { p.disconnect(); } catch (_) { /* yopilgan */ } });
    activePorts.clear();
    maybeStopTick();
    scheduleNav(applyChannelSpeed, 900);
    scheduleNav(applyChannelSpeed, 2200);
    if (panel.classList.contains("open")) {
      loadCached().then(() => {
        render();
        if (id) loadTranscript().then(() => { render(); ensureOverlayTranslation(); updateCapOverlay(); });
      });
    } else if (id && capMode !== "off") {
      loadTranscript().then(() => { ensureOverlayTranslation(); updateCapOverlay(); });
    }
  }
  document.addEventListener("yt-navigate-finish", onNavigate);
  videoId = getVideoId();

  // ---------- Sozlamalarni yuklash ----------
  const KEYS = ["uiLang", "theme", "placement", "iconOpacity", "useSearch", "useVision", "useComments", "capMode", "capLastMode", "capLang", "capPillOn", "capStyle", "capFs", "capFont", "capBold", "capColor", "capBgOp", "capBottom", "capMaxW", "capMaxLines", "capLookup", "sbOn", "sbAuto", "sbCats", "userStyle", "customPrompts", "chSpeedOn", "chSpeeds", "audioPermMode", "audioPermRecipe", "audioKeepPerm", "audioPerChannel", "audioChModes", "accent", "uiStyle", "appearance", "effectsMode", "motionMode", "fontSize", "perf", "answerMode", "fontFamily", "iconSize", "iconColor", "anim", "animLevel", "glowOn", "glowMode", "glowColor", "glowStyle", "glowLevel", "panelW", "panelH", "panelPos", "panelScreen", "loopPopW", "loopPopH", "loopPopPos", "loopGapSec", "shadowRepeats", "shadowPause", "shadowAutoNext", "spdStep", "spdPreset", "skipFwd", "skipBack", "hudOn", "hudMode", "hudScale", "hudFs", "hudStyle", "hudFont", "hudXSign", "hudDec", "hudColor", "hudPos", "keys"];
  const curVals = () => ({ uiLang: lang, theme, placement, iconOpacity, useSearch, useVision, useComments, capMode, capLastMode, capLang, capPillOn, capStyle, capFs, capFont, capBold, capColor, capBgOp, capBottom, capMaxW, capMaxLines, capLookup, sbOn, sbAuto, sbCats, userStyle, customPrompts, chSpeedOn, chSpeeds, audioPermMode, audioPermRecipe, audioKeepPerm, audioPerChannel, audioChModes, accent, uiStyle, appearance: { schemaVersion: 1, presetId: uiStyle, effects: effectsMode, motion: motionMode }, effectsMode, motionMode, fontSize, perf, answerMode, fontFamily, iconSize, iconColor, anim, animLevel, glowOn, glowMode, glowColor, glowStyle, glowLevel, panelW, panelH, panelPos, panelScreen, loopPopW, loopPopH, loopPopPos, loopGapSec, shadowRepeats, shadowPause, shadowAutoNext, spdStep, spdPreset, skipFwd, skipBack, hudOn, hudMode, hudScale, hudFs, hudStyle, hudFont, hudXSign, hudDec, hudColor, hudPos, keys });
  function applySettings(s) {
    if (LANGS.includes(s.uiLang)) lang = s.uiLang;
    if (["auto", "light", "dark"].includes(s.theme)) theme = s.theme;
    if (["classic", "tl", "tr", "bl", "br"].includes(s.placement)) placement = s.placement;
    if (typeof s.iconOpacity === "number") iconOpacity = clamp(s.iconOpacity, 20, 100);
    if (typeof s.useSearch === "boolean") useSearch = s.useSearch;
    if (typeof s.useVision === "boolean") useVision = s.useVision;
    if (typeof s.useComments === "boolean") useComments = s.useComments;
    if (["off", "orig", "tr", "bi", "karaoke"].includes(s.capMode)) capMode = s.capMode;
    if (["orig", "tr", "bi", "karaoke"].includes(s.capLastMode)) capLastMode = s.capLastMode;
    if (["auto", "orig", "uz", "ru", "en"].includes(s.capLang)) capLang = s.capLang;
    if (typeof s.capPillOn === "boolean") capPillOn = s.capPillOn;
    if (CAP_STYLES.some(([k]) => k === s.capStyle)) capStyle = s.capStyle;
    if (typeof s.capFs === "number" && isFinite(s.capFs)) capFs = Math.round(clamp(s.capFs, 13, 36));
    if (s.capFont === "" || FONTS[s.capFont]) capFont = s.capFont;
    if (typeof s.capBold === "boolean") capBold = s.capBold;
    if (typeof s.capColor === "string" && (CAP_COLORS[s.capColor] || isHex(s.capColor))) capColor = CAP_COLORS[s.capColor] || s.capColor;
    if (typeof s.capBgOp === "number" && isFinite(s.capBgOp)) capBgOp = Math.round(clamp(s.capBgOp, 0, 95));
    if (typeof s.capBottom === "number" && isFinite(s.capBottom)) capBottom = Math.round(clamp(s.capBottom, 4, 45));
    if (typeof s.capMaxW === "number" && isFinite(s.capMaxW)) capMaxW = Math.round(clamp(s.capMaxW, 45, 94));
    if ([0, 2, 3, 4].includes(Number(s.capMaxLines))) capMaxLines = Number(s.capMaxLines);
    if (typeof s.capLookup === "boolean") capLookup = s.capLookup;
    if (typeof s.sbOn === "boolean") sbOn = s.sbOn;
    if (typeof s.sbAuto === "boolean") sbAuto = s.sbAuto;
    if (Array.isArray(s.sbCats)) sbCats = s.sbCats.filter((x) => typeof x === "string");
    if (typeof s.userStyle === "string") userStyle = s.userStyle;
    if (Array.isArray(s.customPrompts)) {
      customPrompts = s.customPrompts.filter((p) => p && typeof p.label === "string" && typeof p.prompt === "string").slice(0, 20);
    }
    if (typeof s.chSpeedOn === "boolean") chSpeedOn = s.chSpeedOn;
    if (s.chSpeeds && typeof s.chSpeeds === "object" && !Array.isArray(s.chSpeeds)) chSpeeds = s.chSpeeds;
    if (typeof s.audioPermMode === "string" && s.audioPermMode) audioPermMode = s.audioPermMode;
    if (s.audioPermRecipe === null || (s.audioPermRecipe && typeof s.audioPermRecipe === "object")) audioPermRecipe = s.audioPermRecipe;
    if (typeof s.audioKeepPerm === "boolean") audioKeepPerm = s.audioKeepPerm;
    if (typeof s.audioPerChannel === "boolean") audioPerChannel = s.audioPerChannel;
    if (s.audioChModes && typeof s.audioChModes === "object" && !Array.isArray(s.audioChModes)) audioChModes = s.audioChModes;
    if (s.accent === "preset" || ACCENTS[s.accent] || isHex(s.accent)) accent = s.accent;
    if (ICON_COLORS[s.iconColor] || isHex(s.iconColor)) iconColor = s.iconColor;
    if (["off", "soft", "full"].includes(s.animLevel)) { animLevel = s.animLevel; anim = animLevel !== "off"; }
    else if (typeof s.anim === "boolean") { anim = s.anim; animLevel = anim ? (animLevel === "off" ? "full" : animLevel) : "off"; }
    if (typeof s.glowOn === "boolean") glowOn = s.glowOn;
    if (["dynamic", "static"].includes(s.glowMode)) glowMode = s.glowMode;
    if (GLOW_COLORS[s.glowColor] || isHex(s.glowColor)) glowColor = s.glowColor;
    if (GLOW_STYLES.some(([k]) => k === s.glowStyle)) glowStyle = s.glowStyle;
    if (typeof s.glowLevel === "number") glowLevel = clamp(s.glowLevel, 10, 100);
    if (typeof s.panelW === "number") panelW = s.panelW ? clamp(s.panelW, PANEL_MIN.w, 2400) : 0;
    if (typeof s.panelH === "number") panelH = s.panelH ? clamp(s.panelH, PANEL_MIN.h, 2000) : 0;
    if (s.panelPos === null) panelPos = null;
    else if (s.panelPos && typeof s.panelPos.x === "number" && typeof s.panelPos.y === "number" && isFinite(s.panelPos.x) && isFinite(s.panelPos.y)) {
      panelPos = { x: Math.round(s.panelPos.x), y: Math.round(s.panelPos.y) };
    }
    if (s.panelScreen === null) panelScreen = null;
    else if (s.panelScreen && typeof s.panelScreen.vw === "number" && typeof s.panelScreen.vh === "number" && s.panelScreen.vw > 0 && s.panelScreen.vh > 0) {
      panelScreen = { vw: Math.round(s.panelScreen.vw), vh: Math.round(s.panelScreen.vh) };
    }
    if (typeof s.loopPopW === "number") loopPopW = s.loopPopW ? clamp(s.loopPopW, 300, 1400) : 0;
    if (typeof s.loopPopH === "number") loopPopH = s.loopPopH ? clamp(s.loopPopH, 290, 1200) : 0;
    if (s.loopPopPos === null) loopPopPos = null;
    else if (s.loopPopPos && typeof s.loopPopPos.x === "number" && typeof s.loopPopPos.y === "number" && isFinite(s.loopPopPos.x) && isFinite(s.loopPopPos.y)) {
      loopPopPos = { x: Math.round(s.loopPopPos.x), y: Math.round(s.loopPopPos.y) };
    }
    if ([0, 1, 2, 3].includes(Number(s.loopGapSec))) loopGapSec = Number(s.loopGapSec);
    if ([0, 1, 2, 3].includes(Number(s.shadowRepeats))) shadowRepeats = Number(s.shadowRepeats);
    if (s.shadowPause === "auto" || [1.5, 2.5, 4].includes(Number(s.shadowPause))) shadowPause = s.shadowPause === "auto" ? "auto" : Number(s.shadowPause);
    if (typeof s.shadowAutoNext === "boolean") shadowAutoNext = s.shadowAutoNext;
    const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? clamp(v, lo, hi) : null);
    if (num(s.spdStep, 0.01, 2) !== null) spdStep = num(s.spdStep, 0.01, 2);
    if (num(s.spdPreset, 0.1, 16) !== null) spdPreset = num(s.spdPreset, 0.1, 16);
    if (num(s.skipFwd, 0.1, 600) !== null) skipFwd = num(s.skipFwd, 0.1, 600);
    if (num(s.skipBack, 0.1, 600) !== null) skipBack = num(s.skipBack, 0.1, 600);
    if (typeof s.hudOn === "boolean") hudOn = s.hudOn;
    if (["full", "mini", "pill"].includes(s.hudMode)) hudMode = s.hudMode;
    else if (s.hudMin === true && !s.hudMode) hudMode = "mini"; // eski sozlama
    if (num(s.hudScale, 0.6, 2.4) !== null) hudScale = num(s.hudScale, 0.6, 2.4);
    if (num(s.hudFs, 14, 80) !== null) hudFs = Math.round(num(s.hudFs, 14, 80));
    if (HUD_STYLES.some(([k]) => k === s.hudStyle)) hudStyle = s.hudStyle;
    if (s.hudFont === "" || FONTS[s.hudFont]) hudFont = s.hudFont;
    if (s.hudXSign === "×" || s.hudXSign === "x") hudXSign = s.hudXSign;
    if (s.hudDec === "." || s.hudDec === ",") hudDec = s.hudDec;
    if (s.hudColor === "" || ACCENTS[s.hudColor] || isHex(s.hudColor)) hudColor = s.hudColor;
    if (s.hudPos === null) hudPos = null;
    else if (s.hudPos && typeof s.hudPos.x === "number" && typeof s.hudPos.y === "number") {
      hudPos = { a: HUD_CORNERS.includes(s.hudPos.a) ? s.hudPos.a : "tl", x: Math.max(0, s.hudPos.x), y: Math.max(0, s.hudPos.y) }; // eski (ekran) koordinatalari ham qabul qilinadi
    }
    if (s.keys && typeof s.keys === "object") {
      Object.keys(KEYDEF).forEach((n) => {
        const b = s.keys[n];
        if (b === null) keys[n] = null;
        else if (b && typeof b.c === "string" && typeof b.k === "string" && typeof b.m === "number") keys[n] = { c: b.c, k: b.k, m: b.m | 0 };
      });
    }
    if (s.appearance && typeof s.appearance === "object") {
      if (s.appearance.presetId) uiStyle = PRESET_API.resolvePresetId(s.appearance.presetId, uiStyle);
      if (["auto", "reduced"].includes(s.appearance.effects)) effectsMode = s.appearance.effects;
      if (["system", "reduced"].includes(s.appearance.motion)) motionMode = s.appearance.motion;
    }
    if (s.uiStyle && !(s.appearance && s.appearance.presetId)) {
      uiStyle = PRESET_API.resolvePresetId(s.uiStyle, uiStyle);
    }
    if (["auto", "reduced"].includes(s.effectsMode)) effectsMode = s.effectsMode;
    if (["system", "reduced"].includes(s.motionMode)) motionMode = s.motionMode;
    const am = { short: "fast", long: "broad" }[s.answerMode] || s.answerMode;
    if (MODES[am]) answerMode = am;
    if (FONTS[s.fontFamily]) fontFamily = s.fontFamily;
    if (typeof s.iconSize === "number") iconSize = clamp(s.iconSize, 22, 64);
    if (["s", "m", "l"].includes(s.fontSize)) fontSize = s.fontSize;
    if (PERF[s.perf]) perf = s.perf;
    applyTheme();
    applyOpacity();
    applyIconSize();
    applyPlacement();
    applyPanelSize();
    applyCapLook();
    updateHud();
  }
  applyTheme(); applyOpacity(); applyIconSize(); applyPlacement(); applyPanelSize(); applyCapLook();
  chrome.storage.local.get([...KEYS, "_ytaLocalUpdatedAt", "bookmarks", "videoIndex", "pinnedVideos", "savedLoops", "vocab", "studyStats"]).then(async (s) => {
    // 3-qavatli Zero-Loss Persistence:
    // - Agar lokal xotira bo'sh bo'lsa (reinstall/update) -> sync + localStorage dan tiklaydi
    // - Agar boshqa qurilmadagi chrome.storage.sync bu qurilmaning _ytaLocalUpdatedAt idan YANGIROQ bo'lsa -> yangisini qabul qiladi (eski qurilma yangisini bosib yozmaydi!)
    const localTs = Number(s._ytaLocalUpdatedAt) || 0;
    const mirrorRes = await readSettingsMirror();
    let appliedNewerSync = false;
    if (mirrorRes && mirrorRes.data) {
      const mData = mirrorRes.data;
      const syncIsNewer = mirrorRes.syncUpdatedAt > 0 && localTs > 0 && mirrorRes.syncUpdatedAt > localTs + 2000;
      const restorePatch = {};
      KEYS.forEach((k) => {
        if ((s[k] === undefined || syncIsNewer) && mData[k] !== undefined) {
          s[k] = mData[k];
          restorePatch[k] = mData[k];
        }
      });
      if (Object.keys(restorePatch).length) {
        if (syncIsNewer) {
          restorePatch._ytaLocalUpdatedAt = mirrorRes.syncUpdatedAt;
          appliedNewerSync = true;
        }
        chrome.storage.local.set(restorePatch).catch(() => {});
      }
    }
    // Faqat lokalda o'zgarish mavjud va sync dan eski bo'lmagandagina zaxira oynaga sinxronlaymiz (eski qurilma yangi sync ni o'chirib yubormasligi uchun!)
    const curMirror = {};
    KEYS.forEach((k) => { if (s[k] !== undefined) curMirror[k] = s[k]; });
    if (Object.keys(curMirror).length) {
      const skipSyncPush = appliedNewerSync || (mirrorRes && mirrorRes.syncUpdatedAt > localTs && localTs > 0);
      writeSettingsMirror(curMirror, { updatedAt: Math.max(localTs, mirrorRes ? mirrorRes.updatedAt : 0) || Date.now(), skipSync: !!skipSyncPush });
    }
    if (s.bookmarks && typeof s.bookmarks === "object") bookmarks = s.bookmarks;
    if (s.videoIndex && typeof s.videoIndex === "object") videoIndex = s.videoIndex;
    if (Array.isArray(s.pinnedVideos)) pinnedVideos = s.pinnedVideos.slice(0, 3);
    if (s.savedLoops && typeof s.savedLoops === "object" && !Array.isArray(s.savedLoops)) savedLoops = s.savedLoops;
    if (Array.isArray(s.vocab)) vocab = VOCAB_API ? VOCAB_API.sanitizeVocab(s.vocab) : s.vocab;
    if (s.studyStats && typeof s.studyStats === "object") studyStats = VOCAB_API ? VOCAB_API.sanitizeStudyStats(s.studyStats) : s.studyStats;
    applySettings(s);
    if (panel.classList.contains("open")) render();
    setTimeout(applyChannelSpeed, 800);
    setTimeout(applyPersistedAudioMode, 900);
    if (sbOn && getVideoId()) loadSponsorBlock(getVideoId());
    if (capMode !== "off" && getVideoId() && !transcript) {
      loadTranscript().then(() => { ensureOverlayTranslation(); updateCapOverlay(); });
    }
  });
  refreshKeyStatus();
  refreshQuickModels();
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area && area !== "local") return;
    if (ch.apiKey || ch.altBase || ch.altKey || ch.altModel || ch.altProviders || ch.primaryEngine || ch.model || ch.fallbacks || ch.quickModel) {
      refreshKeyStatus();
      refreshQuickModels();
    }
  });
  // Faqat haqiqatan o'zgargan qiymatlar qo'llanadi: shu tabdagi saqlash qayta chizishga olib kelmaydi (sozlamalar joyida qoladi)
  const sameVal = (a, b) => a === b || (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area && area !== "local") return;
    const cur = curVals();
    const s = {};
    KEYS.forEach((k) => { if (ch[k] && !sameVal(ch[k].newValue, cur[k])) s[k] = ch[k].newValue; });
    if (!Object.keys(s).length) return;
    applySettings(s);
    if (!panel.classList.contains("open")) return;
    if ("uiLang" in s) { rebuildSettings(); render(); }
    else {
      settingsUI && settingsUI.sync();
      if ("answerMode" in s || "useSearch" in s || "useVision" in s || "useComments" in s || "capMode" in s) render();
    }
  });
  function applyUpdateNow(info) {
    const target = isUserscript()
      ? (info && info.userscriptUrl) || `https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js`
      : (info && info.zipUrl) || `https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip`;
    window.open(target, "_blank", "noopener");
  }
  function paintUpdateUI() {
    const info = updateState.info;
    const has = !!(info && info.hasUpdate);
    verEl.title = t("sUpdate");
    verEl.classList.toggle("has-upd", has);
    verEl.textContent = has ? `v${VERSION} → v${info.latest} ↑` : `v${VERSION}`;
    updBanner.classList.toggle("show", has && !updateState.dismissed);
    if (has) {
      updBannerTxt.textContent = t("updFound").replace("{v}", info.latest);
      updBannerBtn.textContent = t("updNow");
      updBannerBtn.onclick = () => applyUpdateNow(info);
    }
    if (settingsUI && settingsUI.sync) settingsUI.sync(true);
  }
  async function checkForUpdates(force = false) {
    if (updateState.checking) return;
    updateState.checking = true;
    updateState.error = "";
    paintUpdateUI();
    try {
      const r = await chrome.runtime.sendMessage({ type: "check-update", force });
      if (r && r.ok) {
        updateState.info = r;
        if (force) {
          updateState.dismissed = false;
          showToast(r.hasUpdate ? t("updFound").replace("{v}", r.latest) : t("updNone").replace("{v}", VERSION), "fwd");
        }
      } else {
        updateState.error = (r && r.error) || "network";
        if (force) showToast(updateState.error === "repo_private" ? t("updPrivate") : t("updErr"), "back");
      }
    } catch (_) {
      updateState.error = "network";
      if (force) showToast(t("updErr"), "back");
    } finally {
      updateState.checking = false;
      paintUpdateUI();
    }
  }
  setTimeout(placeButton, 1500);
  setTimeout(() => checkForUpdates(false), 4000);

  // Fondan keladigan holat (limit tufayli kutilmoqda)
  chrome.runtime.onMessage.addListener((m) => {
    if (m && m.type === "status") {
      statusNote = t("waitQuota").replace("{n}", String(m.n));
      tick();
    }
  });
})();
