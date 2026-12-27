// YT Assistant v4.0 — 15 ta tanlanadigan UI/UX uslubi katalogi (DiagnoComp standarti asosida).
// Har bir uslub barqaror ID, aniq rang/radius/zichlik tokenlari, 3 tilli tavsif va yengil miniatyuraga ega.
(() => {
  "use strict";

  const PRESET_CATALOG = [
    {
      id: "glassmorphism", code: "D01", name: "Glassmorphism", tone: "dark",
      r: 16, p: 18, h: 38, blur: true,
      colors: { bg: "#101B32", surface: "#203551", text: "#F1F7FF", muted: "#C0D4EC", accent: "#8BDEFF", onAccent: "#102237" },
      desc: {
        uz: "Shaffof qatlamlar, yorug' yuqori qirra va chuqur tungi fon.",
        ru: "Полупрозрачные слои, светлая верхняя грань и глубокий фон.",
        en: "Frosted glass layers, crisp top hairline edge and deep backdrop.",
      },
    },
    {
      id: "modern-minimalism", code: "D02", name: "Modern Minimalism", tone: "light",
      r: 8, p: 24, h: 42, blur: false,
      colors: { bg: "#F7F8FA", surface: "#FFFFFF", text: "#19212D", muted: "#536171", accent: "#155AC5", onAccent: "#FFFFFF" },
      desc: {
        uz: "Ochiq havo, ramkasiz yengil sirt va kuchli tipografiya ierarxiyasi.",
        ru: "Много воздуха, минимум рамок и чёткая типографическая иерархия.",
        en: "Airy spacing, minimal borders and crisp typographic hierarchy.",
      },
    },
    {
      id: "neumorphism", code: "D03", name: "Soft UI / Neumorphism", tone: "light",
      r: 18, p: 20, h: 42, blur: false,
      colors: { bg: "#E6ECF3", surface: "#E6ECF3", text: "#172C43", muted: "#465B70", accent: "#1853A1", onAccent: "#FFFFFF" },
      desc: {
        uz: "Bir tusli yumshoq relyef: botiq faol tugma va bo'rtma kartochkalar.",
        ru: "Монотонный мягкий рельеф: вогнутые активные и выпуклые кнопки.",
        en: "Monochromatic tactile relief with raised cards and inset active controls.",
      },
    },
    {
      id: "bento-grid", code: "D04", name: "Bento Grid", tone: "dark",
      r: 16, p: 16, h: 36, blur: false,
      colors: { bg: "#10141C", surface: "#1C2330", text: "#F5F8FC", muted: "#B7C4D4", accent: "#8BE3C3", onAccent: "#0C2820" },
      desc: {
        uz: "Modulli to'r kartochkalari: tahlil va xulosa kataklarda jamlangan.",
        ru: "Модульная сетка карточек: анализ и метрики в аккуратных блоках.",
        en: "Modular grid tiles organizing summary, metrics and controls cleanly.",
      },
    },
    {
      id: "futuristic-hud", code: "D05", name: "Futuristic HUD / FUI", tone: "dark",
      r: 3, p: 12, h: 34, blur: false, mono: true,
      colors: { bg: "#071319", surface: "#10232E", text: "#E6F9FF", muted: "#A4C6D2", accent: "#69DEF5", onAccent: "#082029" },
      desc: {
        uz: "To'q kokpit foni, qisqa burchak belgilari va texnik monospace o'lchovlar.",
        ru: "Тёмный кокпит, угловые метки и технические моноширинные показатели.",
        en: "Dark technical cockpit with corner ticks and monospace readouts.",
      },
    },
    {
      id: "industrial", code: "D06", name: "Industrial UI", tone: "light",
      r: 3, p: 12, h: 38, blur: false, mono: true,
      colors: { bg: "#DDE3E7", surface: "#F4F6F7", text: "#18242D", muted: "#40515D", accent: "#07557A", onAccent: "#FFFFFF" },
      desc: {
        uz: "Aniq muhandislik holat tasmasi, ustun tekisligi va yuqori o'qilish.",
        ru: "Чёткая инженерная строка статуса, выравнивание и высокий контраст.",
        en: "Crisp engineering status bars, aligned instruments and utilitarian clarity.",
      },
    },
    {
      id: "monochrome", code: "D07", name: "Monochrome UI", tone: "dark",
      r: 4, p: 16, h: 36, blur: false,
      colors: { bg: "#111111", surface: "#202020", text: "#FAFAFA", muted: "#BBBBBB", accent: "#F2F2F2", onAccent: "#151515" },
      desc: {
        uz: "Sof oq-qora kontrast, invert tanlov — rangsiz ham 100% tushunarli.",
        ru: "Чистый чёрно-белый контраст и инверсия активных элементов.",
        en: "Pure black-and-white contrast with inverted active states.",
      },
    },
    {
      id: "linear", code: "D08", name: "Linear Style", tone: "dark",
      r: 6, p: 12, h: 32, blur: false,
      colors: { bg: "#101114", surface: "#191A1F", text: "#F1F2F5", muted: "#ACAFBA", accent: "#B3B7FF", onAccent: "#191A30" },
      desc: {
        uz: "Grafit fon, 1px nozik ajratgichlar va tezkor klaviatura zichligi.",
        ru: "Графитовый фон, тонкие разделители 1px и плотная навигация.",
        en: "Graphite canvas, 1px subtle dividers and high-density keyboard UX.",
      },
    },
    {
      id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light",
      r: 8, p: 16, h: 40, blur: true,
      colors: { bg: "#F0F4F9", surface: "#FFFFFF", text: "#1C222B", muted: "#536173", accent: "#005FB8", onAccent: "#FFFFFF" },
      desc: {
        uz: "Zamonaviy Windows Fluent 2 indikatori va muvozanatli sirt qatlamlari.",
        ru: "Современные индикаторы Windows Fluent 2 и спокойные поверхности.",
        en: "Balanced Windows Fluent 2 navigation pills and layered surfaces.",
      },
    },
    {
      id: "spatial-glass", code: "D10", name: "Spatial Glass", tone: "dark",
      r: 24, p: 20, h: 42, blur: true,
      colors: { bg: "#182536", surface: "#2D4056", text: "#FFFFFF", muted: "#DBE6F4", accent: "#EAF5FF", onAccent: "#1D3042" },
      desc: {
        uz: "Katta radiusli (R24) kapsula navigatsiya va chuqur fazoviy shisha.",
        ru: "Капсульная навигация (R24) и глубокое пространственное стекло.",
        en: "Floating capsule navigation (R24) and spacious layered glass depth.",
      },
    },
    {
      id: "cad-engineering", code: "D11", name: "CAD Engineering", tone: "dark",
      r: 2, p: 10, h: 32, blur: false, mono: true,
      colors: { bg: "#1A2028", surface: "#28313C", text: "#F0F5FA", muted: "#B7C4D1", accent: "#74BFFF", onAccent: "#112739" },
      desc: {
        uz: "Qat'iy R2 burchaklar, ixcham CAD daraxt ko'rinishi va aniq konturlar.",
        ru: "Строгие углы R2, компактная CAD-структура и чёткие контуры.",
        en: "Sharp R2 precision, compact CAD tree dividers and clear focus lines.",
      },
    },
    {
      id: "scientific-telemetry", code: "D12", name: "Scientific Telemetry", tone: "dark",
      r: 4, p: 12, h: 34, blur: false, mono: true,
      colors: { bg: "#111317", surface: "#1B1F26", text: "#F2F3F5", muted: "#B9C1CC", accent: "#86D9AA", onAccent: "#09271D" },
      desc: {
        uz: "Grafana uslubidagi zich tahlil panellari, vaqt o'qi va metrikalar.",
        ru: "Плотные телеметрические панели в стиле Grafana и временные оси.",
        en: "Grafana-inspired telemetry panels, time-axis focus and crisp stats.",
      },
    },
    {
      id: "shadcn-ui", code: "D13", name: "shadcn/ui Style", tone: "light",
      r: 10, p: 16, h: 36, blur: false,
      colors: { bg: "#FAFAFA", surface: "#FFFFFF", text: "#18181B", muted: "#5C5C66", accent: "#18181B", onAccent: "#FFFFFF" },
      desc: {
        uz: "Neytral och fon, bir xil 1px ramkalar va aniq zamonaviy komponentlar.",
        ru: "Нейтральный светлый фон, единые рамки 1px и строгие компоненты.",
        en: "Neutral canvas, uniform 1px borders and consistent modern primitives.",
      },
    },
    {
      id: "blueprint", code: "D14", name: "Blueprint UI", tone: "dark",
      r: 2, p: 12, h: 34, blur: false, mono: true,
      colors: { bg: "#0D2746", surface: "#14385D", text: "#F1F8FF", muted: "#BAD1EA", accent: "#A8DEFF", onAccent: "#092641" },
      desc: {
        uz: "To'q ko'k texnik chizma to'ri va saranjom chiziqli annotatsiyalar.",
        ru: "Тёмно-синяя чертёжная сетка и аккуратные технические выноски.",
        en: "Deep blue technical blueprint grid with hairline annotations.",
      },
    },
    {
      id: "aurora-gradient", code: "D15", name: "Aurora Gradient", tone: "dark",
      r: 14, p: 18, h: 40, blur: false,
      colors: { bg: "#111328", surface: "#20243F", text: "#F8F8FF", muted: "#C5C8E5", accent: "#BFB6FF", onAccent: "#191632" },
      desc: {
        uz: "Indigo-moviy-binafsha yumshoq statik fon, matn yaxlit tiniq panelda.",
        ru: "Спокойный статичный градиент индиго-фиолет на фоне чётких панелей.",
        en: "Calm static indigo-violet gradient framing solid legible surfaces.",
      },
    },
  ];

  const DEFAULT_PRESET_ID = "fluent-2";

  // Aniq ma'lum eski YT Assistant v1-v3 uslublarini xavfsiz migratsiya qilish (noaniq raqamlarni taxmin qilmaydi)
  const LEGACY_STYLE_MAP = {
    figma: "modern-minimalism",
    notion: "shadcn-ui",
    spotify: "bento-grid",
    win11: "fluent-2",
    glass: "glassmorphism",
    soft: "neumorphism",
    retro: "industrial",
    aurora: "aurora-gradient",
    material: "fluent-2",
    neogalaxy: "futuristic-hud",
    minimal: "modern-minimalism",
    compact: "linear",
  };

  const PRESET_BY_ID = Object.create(null);
  PRESET_CATALOG.forEach((p) => { PRESET_BY_ID[p.id] = p; });

  function resolvePresetId(raw, fallback = DEFAULT_PRESET_ID) {
    const k = String(raw || "").trim().toLowerCase();
    if (PRESET_BY_ID[k]) return k;
    if (LEGACY_STYLE_MAP[k] && PRESET_BY_ID[LEGACY_STYLE_MAP[k]]) return LEGACY_STYLE_MAP[k];
    return PRESET_BY_ID[fallback] ? fallback : DEFAULT_PRESET_ID;
  }

  function getPreset(id) {
    return PRESET_BY_ID[resolvePresetId(id)] || PRESET_BY_ID[DEFAULT_PRESET_ID];
  }

  // Har bir kartada bir xil tarkibdagi yengil SVG miniatyura (navigatsiya, sarlavha, asosiy qiymat, grafik va tugmalar).
  // Trusted Types bilan 100% mos (innerHTML ishlatmaydi) va jonli timer ochmaydi.
  function renderPresetMiniPreview(preset) {
    const NS = "http://www.w3.org/2000/svg";
    const c = preset.colors;
    const rad = Math.min(8, Math.max(1, Math.round(preset.r * 0.42)));
    const sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "0 0 180 96");
    sv.setAttribute("class", "yta-gmini");
    sv.setAttribute("aria-hidden", "true");

    const add = (tag, attrs) => {
      const n = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach((k) => n.setAttribute(k, String(attrs[k])));
      sv.append(n);
      return n;
    };

    // Asosiy fon
    add("rect", { x: 0, y: 0, width: 180, height: 96, rx: rad, fill: c.bg });

    // Uslubga xos fon detallari (Blueprint grid, Aurora gradient, HUD corner ticks)
    if (preset.id === "blueprint") {
      for (let gx = 18; gx < 180; gx += 18) add("line", { x1: gx, y1: 0, x2: gx, y2: 96, stroke: c.accent, "stroke-opacity": 0.14, "stroke-width": 0.6 });
      for (let gy = 16; gy < 96; gy += 16) add("line", { x1: 0, y1: gy, x2: 180, y2: gy, stroke: c.accent, "stroke-opacity": 0.14, "stroke-width": 0.6 });
    } else if (preset.id === "aurora-gradient") {
      add("ellipse", { cx: 28, cy: 14, rx: 64, ry: 34, fill: "#314994", "fill-opacity": 0.55 });
      add("ellipse", { cx: 152, cy: 22, rx: 56, ry: 32, fill: "#53338C", "fill-opacity": 0.5 });
    } else if (preset.id === "glassmorphism" || preset.id === "spatial-glass") {
      add("circle", { cx: 36, cy: 26, r: 30, fill: c.accent, "fill-opacity": 0.16 });
      add("circle", { cx: 148, cy: 76, r: 34, fill: c.accent, "fill-opacity": 0.12 });
    }

    // Sarlavha qatori
    add("rect", { x: 8, y: 7, width: 42, height: 5, rx: 2, fill: c.text, "fill-opacity": 0.88 });
    add("rect", { x: 142, y: 6, width: 30, height: 7, rx: Math.min(4, rad), fill: c.accent, "fill-opacity": 0.28 });

    // Navigatsiya tablari (kapsula / tekis / chiziq)
    const tabRx = preset.id === "spatial-glass" ? 6 : Math.min(4, rad);
    add("rect", { x: 8, y: 18, width: 164, height: 11, rx: tabRx, fill: c.surface, stroke: c.muted, "stroke-opacity": 0.22, "stroke-width": 0.7 });
    add("rect", { x: 10, y: 20, width: 38, height: 7, rx: Math.max(1, tabRx - 1), fill: c.accent });
    add("rect", { x: 54, y: 22, width: 26, height: 3, rx: 1.5, fill: c.muted, "fill-opacity": 0.75 });
    add("rect", { x: 88, y: 22, width: 28, height: 3, rx: 1.5, fill: c.muted, "fill-opacity": 0.75 });
    add("rect", { x: 124, y: 22, width: 22, height: 3, rx: 1.5, fill: c.muted, "fill-opacity": 0.75 });

    // Kontent kompozitsiyasi (Bento 2-kartali, HUD/CAD daraxtli, Telemetry grafikli, standart kartali)
    if (preset.id === "bento-grid" || preset.id === "scientific-telemetry") {
      add("rect", { x: 8, y: 34, width: 96, height: 38, rx: rad, fill: c.surface, stroke: c.muted, "stroke-opacity": 0.24, "stroke-width": 0.8 });
      add("rect", { x: 109, y: 34, width: 63, height: 38, rx: rad, fill: c.surface, stroke: c.accent, "stroke-opacity": 0.45, "stroke-width": 0.8 });
      add("polyline", { points: "14,62 28,54 44,58 62,44 80,48 96,40", fill: "none", stroke: c.accent, "stroke-width": 1.6, "stroke-linecap": "round" });
      add("rect", { x: 115, y: 41, width: 32, height: 7, rx: 2, fill: c.text, "fill-opacity": 0.9 });
      add("rect", { x: 115, y: 52, width: 46, height: 3.5, rx: 1.5, fill: c.muted, "fill-opacity": 0.75 });
      add("rect", { x: 115, y: 60, width: 38, height: 3.5, rx: 1.5, fill: c.accent, "fill-opacity": 0.75 });
    } else if (preset.id === "cad-engineering" || preset.id === "industrial" || preset.id === "futuristic-hud") {
      add("rect", { x: 8, y: 34, width: 44, height: 38, rx: rad, fill: c.surface, stroke: c.muted, "stroke-opacity": 0.3, "stroke-width": 0.8 });
      add("rect", { x: 12, y: 40, width: 32, height: 4, rx: 1, fill: c.accent });
      add("rect", { x: 12, y: 48, width: 28, height: 3, rx: 1, fill: c.muted, "fill-opacity": 0.7 });
      add("rect", { x: 12, y: 55, width: 34, height: 3, rx: 1, fill: c.muted, "fill-opacity": 0.55 });
      add("rect", { x: 56, y: 34, width: 116, height: 38, rx: rad, fill: c.surface, stroke: c.accent, "stroke-opacity": 0.35, "stroke-width": 0.8 });
      add("polyline", { points: "64,62 82,53 102,57 122,44 142,48 164,41", fill: "none", stroke: c.accent, "stroke-width": 1.5 });
      if (preset.id === "futuristic-hud") {
        add("path", { d: "M56 41 V34 H63 M165 34 H172 V41 M56 65 V72 H63 M165 72 H172 V65", fill: "none", stroke: c.accent, "stroke-width": 1.2 });
      }
    } else {
      add("rect", { x: 8, y: 34, width: 164, height: 38, rx: rad, fill: c.surface, stroke: c.muted, "stroke-opacity": preset.id === "modern-minimalism" ? 0.14 : 0.26, "stroke-width": 0.8 });
      add("rect", { x: 16, y: 41, width: 54, height: 5.5, rx: 2, fill: c.text, "fill-opacity": 0.9 });
      add("rect", { x: 16, y: 50, width: 92, height: 3.5, rx: 1.5, fill: c.muted, "fill-opacity": 0.7 });
      add("polyline", { points: "118,62 128,53 140,56 152,44 164,47", fill: "none", stroke: c.accent, "stroke-width": 1.6, "stroke-linecap": "round" });
      add("rect", { x: 16, y: 58, width: 72, height: 3.5, rx: 1.5, fill: c.muted, "fill-opacity": 0.55 });
    }

    // Pastki kiritish / amal qatori
    add("rect", { x: 8, y: 77, width: 126, height: 12, rx: tabRx, fill: c.surface, stroke: c.muted, "stroke-opacity": 0.28, "stroke-width": 0.8 });
    add("rect", { x: 139, y: 77, width: 33, height: 12, rx: tabRx, fill: c.accent });
    return sv;
  }

  window.__YTA_PRESETS = {
    PRESET_CATALOG,
    PRESET_BY_ID,
    DEFAULT_PRESET_ID,
    LEGACY_STYLE_MAP,
    resolvePresetId,
    getPreset,
    renderPresetMiniPreview,
  };
})();
