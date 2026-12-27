// YT Assistant v5.0 — 15 ta noyob arxitekturaviy UI/UX uslubi katalogi (DiagnoComp D01–D15).
// Har bir uslub o'ziga xos kompozitsiya, material, navigatsiya shakli, tipografiya va noyob SVG miniatyurasiga ega.
(() => {
  "use strict";

  const PRESET_CATALOG = [
    {
      id: "glassmorphism", code: "D01", name: "Glassmorphism", tone: "dark", badge: "Frosted",
      r: 18, p: 16, h: 38, blur: true,
      colors: { bg: "#0D172B", surface: "#1B2E4B", text: "#F1F7FF", muted: "#B7CCE6", accent: "#7CD8FF", onAccent: "#091B2E" },
      desc: {
        uz: "Tiniq muzlagan shisha qatlamlar, yorug' qirra refraksiyasi va nurli chuqurlik.",
        ru: "Матовое стекло с преломлением граней, мягким свечением и глубиной слоёв.",
        en: "Layered frosted glass panes with specular rim refraction and ambient depth.",
      },
    },
    {
      id: "modern-minimalism", code: "D02", name: "Modern Minimalism", tone: "light", badge: "Editorial",
      r: 6, p: 22, h: 42, blur: false,
      colors: { bg: "#F9FAFB", surface: "#FFFFFF", text: "#141A24", muted: "#586678", accent: "#155AC5", onAccent: "#FFFFFF" },
      desc: {
        uz: "Jurnal uslubidagi keng havo, ramkasiz yengillik va serif/sans tipografiya.",
        ru: "Журнальный минимализм: много воздуха, минимум рамок и выразительная типографика.",
        en: "Editorial whitespace, borderless calm and crisp typographic hierarchy.",
      },
    },
    {
      id: "neumorphism", code: "D03", name: "Soft UI / Neumorphism", tone: "light", badge: "Tactile",
      r: 20, p: 18, h: 42, blur: false,
      colors: { bg: "#E4EBF2", surface: "#E4EBF2", text: "#172C43", muted: "#4C6278", accent: "#1853A1", onAccent: "#FFFFFF" },
      desc: {
        uz: "Haqiqiy bosilib ichkariga kiradigan keramik relyef: bo'rtma karta va botiq tugma.",
        ru: "Тактильный керамический рельеф: выпуклые карточки и вдавленные активные кнопки.",
        en: "Sculpted soft-clay relief with extruded tiles and physically pressed inset states.",
      },
    },
    {
      id: "bento-grid", code: "D04", name: "Bento Grid", tone: "dark", badge: "Mosaic",
      r: 18, p: 14, h: 36, blur: false,
      colors: { bg: "#0C0F16", surface: "#171D29", text: "#F5F8FC", muted: "#9FB0C4", accent: "#7CE8C1", onAccent: "#07221A" },
      desc: {
        uz: "Asimmetrik Bento mozaika to'ri: yirik markaziy karta va yorqin modullar.",
        ru: "Асимметричная Bento-мозаика: крупная главная карточка и контрастные модули.",
        en: "Asymmetric Bento tile mosaic with spanning hero cards and bold stat blocks.",
      },
    },
    {
      id: "futuristic-hud", code: "D05", name: "Futuristic HUD / FUI", tone: "dark", badge: "Cockpit",
      r: 2, p: 12, h: 34, blur: false, mono: true,
      colors: { bg: "#050F15", surface: "#0C1E28", text: "#E6FAFF", muted: "#8EB8C7", accent: "#4DE6FF", onAccent: "#051921" },
      desc: {
        uz: "45° qirqilgan taktik burchaklar, nishon qavslari va telemetriya kokpit satri.",
        ru: "Скошенные углы 45°, тактические уголки-прицелы и кокпит-панель статуса.",
        en: "45° chamfered corners, targeting corner brackets and tactical telemetry strip.",
      },
    },
    {
      id: "industrial", code: "D06", name: "Industrial UI", tone: "light", badge: "Hardware",
      r: 3, p: 12, h: 38, blur: false, mono: true,
      colors: { bg: "#D7DEE3", surface: "#F2F5F7", text: "#142029", muted: "#445663", accent: "#07557A", onAccent: "#FFFFFF" },
      desc: {
        uz: "Po'lat asboblar paneli: 2px qirrali ramka, holat LED nuqtasi va mexanik tugmalar.",
        ru: "Инженерный прибор: стальные фаски 2px, светодиод статуса и механические кнопки.",
        en: "Machined hardware instrument panel with beveled steel frames and LED status.",
      },
    },
    {
      id: "monochrome", code: "D07", name: "Monochrome UI", tone: "dark", badge: "Brutalist",
      r: 0, p: 16, h: 36, blur: false,
      colors: { bg: "#0A0A0A", surface: "#171717", text: "#FFFFFF", muted: "#A8A8A8", accent: "#FFFFFF", onAccent: "#0A0A0A" },
      desc: {
        uz: "Sof oq-qora Shveytsariya brutalizmi: raqamli qatorlar va keskin invert effekt.",
        ru: "Чёрно-белый швейцарский брутализм: нумерация блоков и полная инверсия на hover.",
        en: "Stark Swiss monochrome with bold index numerals and instant invert interactions.",
      },
    },
    {
      id: "linear", code: "D08", name: "Linear Style", tone: "dark", badge: "Precision",
      r: 8, p: 13, h: 32, blur: false,
      colors: { bg: "#0D0E12", surface: "#15161B", text: "#F2F3F7", muted: "#9397A6", accent: "#A7ABFF", onAccent: "#14152B" },
      desc: {
        uz: "Chuqur obsidian, 1px nozik chegara, sokin xrom va klaviatura tezkorligi.",
        ru: "Глубокий обсидиан, тонкие 1px границы, приглушённый хром и плотность Linear.",
        en: "Obsidian precision, whisper-thin 1px borders, recessed chrome and keyboard speed.",
      },
    },
    {
      id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light", badge: "Win11",
      r: 8, p: 15, h: 40, blur: true,
      colors: { bg: "#EFF3F8", surface: "#FFFFFF", text: "#1A2029", muted: "#546275", accent: "#005FB8", onAccent: "#FFFFFF" },
      desc: {
        uz: "Windows 11 Mica qatlami, 3px vertikal aksent indikatori va yumshoq Reveal nur.",
        ru: "Слои Windows 11 Mica, вертикальные акценты 3px и мягкая подсветка Reveal.",
        en: "Windows 11 Mica layering, signature 3px accent pills and Reveal edge glow.",
      },
    },
    {
      id: "spatial-glass", code: "D10", name: "Spatial Glass", tone: "dark", badge: "visionOS",
      r: 26, p: 18, h: 42, blur: true,
      colors: { bg: "#172436", surface: "#2B3F59", text: "#FFFFFF", muted: "#D4E3F5", accent: "#FFFFFF", onAccent: "#172638" },
      desc: {
        uz: "Apple visionOS: pastda suzuvchi kapsula navigatsiya, R26 oyna va ko'z-nur effekti.",
        ru: "Apple visionOS: парящая нижняя капсула навигации, R26 и световой фокус взгляда.",
        en: "Apple visionOS: floating bottom capsule dock, R26 squircle and specular gaze glow.",
      },
    },
    {
      id: "cad-engineering", code: "D11", name: "CAD Engineering", tone: "dark", badge: "Workbench",
      r: 2, p: 10, h: 32, blur: false, mono: true,
      colors: { bg: "#171C24", surface: "#222A35", text: "#EEF4FA", muted: "#9FB0C2", accent: "#66B8FF", onAccent: "#0C2133" },
      desc: {
        uz: "Muhandislik CAD ish stoli: daraxt chiziqlari, R2 kontur va pastki yo'l satri.",
        ru: "Инженерный CAD-интерфейс: дерево свойств, точные R2 рамки и строка пути.",
        en: "CAD precision workbench with property-tree guides, R2 frames and path bar.",
      },
    },
    {
      id: "scientific-telemetry", code: "D12", name: "Scientific Telemetry", tone: "dark", badge: "Grafana",
      r: 4, p: 12, h: 34, blur: false, mono: true,
      colors: { bg: "#0E1014", surface: "#171B22", text: "#F1F3F6", muted: "#A7B1BF", accent: "#6EE7A8", onAccent: "#072116" },
      desc: {
        uz: "Grafana kuzatuv konsoli: sarlavhali bloklar, sparkline grafik va jonli LED.",
        ru: "Консоль мониторинга Grafana: панели с заголовками, спарклайны и LED-статус.",
        en: "Grafana observability console with titled metric panels, sparklines and LEDs.",
      },
    },
    {
      id: "shadcn-ui", code: "D13", name: "shadcn/ui Style", tone: "light", badge: "Zinc",
      r: 10, p: 15, h: 36, blur: false,
      colors: { bg: "#FAFAFA", surface: "#FFFFFF", text: "#09090B", muted: "#71717A", accent: "#18181B", onAccent: "#FAFAFA" },
      desc: {
        uz: "Zamonaviy Zinc tizimi: qat'iy 1px ramka, oq kartalar va aniq qora tugmalar.",
        ru: "Современная система Zinc: чёткие рамки 1px, чистые карточки и строгие кнопки.",
        en: "Crisp Zinc design system: uniform 1px borders, clean cards and high-contrast CTAs.",
      },
    },
    {
      id: "blueprint", code: "D14", name: "Blueprint UI", tone: "dark", badge: "Drafting",
      r: 0, p: 12, h: 34, blur: false, mono: true,
      colors: { bg: "#09213E", surface: "#113258", text: "#F0F8FF", muted: "#A6C8EB", accent: "#9CE0FF", onAccent: "#07203B" },
      desc: {
        uz: "Haqiqiy chizma varag'i: 2-bosqichli ko'k to'r, shtamp sarlavha va punktir izohlar.",
        ru: "Инженерный чертёж: двойная синяя сетка, штамп листа и пунктирные выноски.",
        en: "Prussian-blue drafting sheet with dual grid, title block and dashed callouts.",
      },
    },
    {
      id: "aurora-gradient", code: "D15", name: "Aurora Gradient", tone: "dark", badge: "Nebula",
      r: 16, p: 16, h: 38, blur: true,
      colors: { bg: "#0E1024", surface: "#1B1F3A", text: "#F8F8FF", muted: "#C2C6E8", accent: "#C4B5FD", onAccent: "#181230" },
      desc: {
        uz: "Shimoliy yog'du to'lqini, kamalak hoshiyali obsidian kartalar va yumshoq nur.",
        ru: "Северное сияние, обсидиановые карточки с градиентной кромкой и мягкий свет.",
        en: "Northern-lights nebula mesh framing obsidian cards with iridescent hairline rims.",
      },
    },
  ];

  const DEFAULT_PRESET_ID = "fluent-2";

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

  // Har bir uslubning HAQIQIY arxitektura va material farqini aks ettiruvchi 15 xil noyob SVG miniatyura.
  // 100% Trusted Types safe (zero innerHTML), oflayn va 0 timer.
  function renderPresetMiniPreview(preset) {
    const NS = "http://www.w3.org/2000/svg";
    const c = preset.colors;
    const rad = Math.min(12, Math.max(0, Math.round(preset.r * 0.45)));
    const sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "0 0 200 112");
    sv.setAttribute("class", "yta-gmini");
    sv.setAttribute("aria-hidden", "true");

    const add = (tag, attrs, parent = sv) => {
      const n = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach((k) => n.setAttribute(k, String(attrs[k])));
      parent.append(n);
      return n;
    };

    const defs = add("defs", {});
    const gid = "g_" + preset.id.replace(/[^a-z0-9]/g, "");

    // 1. Canvas background
    add("rect", { x: 0, y: 0, width: 200, height: 112, rx: rad, fill: c.bg });

    // 2. Style-specific signature architecture!
    if (preset.id === "glassmorphism") {
      add("circle", { cx: 36, cy: 28, r: 42, fill: "#38BDF8", "fill-opacity": 0.32 });
      add("circle", { cx: 168, cy: 84, r: 44, fill: "#818CF8", "fill-opacity": 0.28 });
      add("rect", { x: 10, y: 10, width: 180, height: 92, rx: 10, fill: "#FFFFFF", "fill-opacity": 0.08, stroke: "#FFFFFF", "stroke-opacity": 0.32, "stroke-width": 1 });
      add("rect", { x: 18, y: 18, width: 164, height: 12, rx: 6, fill: "#FFFFFF", "fill-opacity": 0.1 });
      add("rect", { x: 20, y: 20, width: 42, height: 8, rx: 4, fill: c.accent, "fill-opacity": 0.85 });
      add("rect", { x: 18, y: 36, width: 102, height: 42, rx: 8, fill: "#FFFFFF", "fill-opacity": 0.11, stroke: "#FFFFFF", "stroke-opacity": 0.24, "stroke-width": 0.8 });
      add("rect", { x: 126, y: 36, width: 56, height: 42, rx: 8, fill: "#FFFFFF", "fill-opacity": 0.09, stroke: "#FFFFFF", "stroke-opacity": 0.22, "stroke-width": 0.8 });
      add("polyline", { points: "26,68 44,58 64,62 84,48 110,52", fill: "none", stroke: c.accent, "stroke-width": 2, "stroke-linecap": "round" });
      add("rect", { x: 18, y: 84, width: 132, height: 11, rx: 5.5, fill: "#FFFFFF", "fill-opacity": 0.12 });
      add("rect", { x: 155, y: 84, width: 27, height: 11, rx: 5.5, fill: c.accent });
    } else if (preset.id === "modern-minimalism") {
      add("rect", { x: 16, y: 14, width: 62, height: 6, rx: 2, fill: c.text });
      add("line", { x1: 16, y1: 28, x2: 184, y2: 28, stroke: c.muted, "stroke-opacity": 0.2, "stroke-width": 1 });
      add("line", { x1: 16, y1: 28, x2: 52, y2: 28, stroke: c.accent, "stroke-width": 2 });
      add("rect", { x: 16, y: 40, width: 76, height: 10, rx: 2, fill: c.text, "fill-opacity": 0.9 });
      add("rect", { x: 16, y: 55, width: 118, height: 4, rx: 1.5, fill: c.muted, "fill-opacity": 0.45 });
      add("rect", { x: 16, y: 63, width: 92, height: 4, rx: 1.5, fill: c.muted, "fill-opacity": 0.3 });
      add("polyline", { points: "136,70 150,60 164,64 182,48", fill: "none", stroke: c.accent, "stroke-width": 1.8, "stroke-linecap": "round" });
      add("line", { x1: 16, y1: 84, x2: 184, y2: 84, stroke: c.muted, "stroke-opacity": 0.16, "stroke-width": 1 });
      add("rect", { x: 16, y: 91, width: 120, height: 9, rx: 4, fill: "#EEF1F5" });
      add("rect", { x: 144, y: 91, width: 40, height: 9, rx: 4, fill: c.accent });
    } else if (preset.id === "neumorphism") {
      // Raised clay cards (light top-left edge + soft bottom-right shadow)
      const clay = (x, y, w, h, rx, inset) => {
        if (!inset) {
          add("rect", { x: x + 2.5, y: y + 2.5, width: w, height: h, rx, fill: "#B5C3D4", "fill-opacity": 0.75 });
          add("rect", { x: x - 2, y: y - 2, width: w, height: h, rx, fill: "#FFFFFF", "fill-opacity": 0.9 });
          add("rect", { x, y, width: w, height: h, rx, fill: c.surface });
        } else {
          add("rect", { x, y, width: w, height: h, rx, fill: "#D4DFEB" });
          add("rect", { x: x + 1.5, y: y + 1.5, width: w - 1.5, height: h - 1.5, rx: Math.max(2, rx - 1), fill: c.surface });
        }
      };
      clay(14, 13, 172, 16, 8, true);
      clay(17, 15.5, 48, 11, 5.5, false);
      add("rect", { x: 25, y: 19.5, width: 32, height: 3, rx: 1.5, fill: c.accent });
      clay(14, 38, 82, 42, 10, false);
      clay(104, 38, 82, 42, 10, false);
      add("rect", { x: 23, y: 48, width: 44, height: 5, rx: 2, fill: c.text, "fill-opacity": 0.8 });
      add("rect", { x: 23, y: 58, width: 60, height: 3.5, rx: 1.5, fill: c.muted, "fill-opacity": 0.55 });
      add("polyline", { points: "114,68 128,58 144,62 160,50 176,53", fill: "none", stroke: c.accent, "stroke-width": 2, "stroke-linecap": "round" });
      clay(14, 88, 132, 14, 7, true);
      clay(152, 88, 34, 14, 7, false);
      add("circle", { cx: 169, cy: 95, r: 4, fill: c.accent });
    } else if (preset.id === "bento-grid") {
      // True asymmetric Bento Mosaic: tall-left mint hero tile + 2 stacked right tiles + wide bottom bar!
      add("rect", { x: 8, y: 8, width: 74, height: 64, rx: 10, fill: c.accent });
      add("rect", { x: 16, y: 17, width: 22, height: 12, rx: 3, fill: c.onAccent, "fill-opacity": 0.85 });
      add("rect", { x: 16, y: 48, width: 52, height: 5, rx: 2, fill: c.onAccent, "fill-opacity": 0.8 });
      add("rect", { x: 16, y: 57, width: 38, height: 4, rx: 2, fill: c.onAccent, "fill-opacity": 0.55 });
      add("rect", { x: 88, y: 8, width: 104, height: 29, rx: 9, fill: "#1B2333", stroke: "#2D394F", "stroke-width": 1 });
      add("polyline", { points: "96,30 118,22 142,26 164,16 184,20", fill: "none", stroke: c.accent, "stroke-width": 2, "stroke-linecap": "round" });
      add("rect", { x: 88, y: 43, width: 49, height: 29, rx: 9, fill: "#171D29", stroke: "#283244", "stroke-width": 1 });
      add("rect", { x: 143, y: 43, width: 49, height: 29, rx: 9, fill: "#1E2738", stroke: c.accent, "stroke-opacity": 0.45, "stroke-width": 1 });
      add("rect", { x: 8, y: 78, width: 184, height: 26, rx: 9, fill: "#171D29", stroke: "#283244", "stroke-width": 1 });
      add("rect", { x: 18, y: 88, width: 88, height: 5, rx: 2, fill: c.text, "fill-opacity": 0.8 });
      add("rect", { x: 148, y: 85, width: 36, height: 12, rx: 6, fill: c.accent });
    } else if (preset.id === "futuristic-hud") {
      // Left tactical micro-rail + top telemetry strip + 45° chamfered polygon cockpit
      add("rect", { x: 6, y: 6, width: 188, height: 11, fill: "#0B1E29", stroke: c.accent, "stroke-opacity": 0.48, "stroke-width": 0.8 });
      add("circle", { cx: 13, cy: 11.5, r: 2, fill: c.accent });
      add("rect", { x: 20, y: 9.5, width: 46, height: 4, fill: c.accent, "fill-opacity": 0.85 });
      // Left vertical micro-rail
      add("rect", { x: 6, y: 21, width: 24, height: 85, fill: "#081720", stroke: c.accent, "stroke-opacity": 0.35, "stroke-width": 0.8 });
      add("rect", { x: 10, y: 27, width: 16, height: 14, fill: c.accent, "fill-opacity": 0.25, stroke: c.accent, "stroke-width": 0.9 });
      add("rect", { x: 12, y: 47, width: 12, height: 10, fill: c.muted, "fill-opacity": 0.3 });
      add("rect", { x: 12, y: 63, width: 12, height: 10, fill: c.muted, "fill-opacity": 0.3 });
      // Chamfered main panel polygon
      add("polygon", { points: "44,21 194,21 194,72 184,82 35,82 35,30", fill: "#0B1E29", stroke: c.accent, "stroke-opacity": 0.55, "stroke-width": 1 });
      add("path", { d: "M39 31 V24 H48 M182 24 H191 V33 M39 72 V79 H48 M182 79 H191 V70", fill: "none", stroke: c.accent, "stroke-width": 1.4 });
      add("polyline", { points: "46,68 74,54 104,60 132,40 162,48 184,36", fill: "none", stroke: c.accent, "stroke-width": 1.8 });
      add("polygon", { points: "40,88 152,88 152,105 35,105 35,93", fill: "#0A1B24", stroke: c.accent, "stroke-opacity": 0.4, "stroke-width": 0.8 });
      add("polygon", { points: "157,88 194,88 194,99 188,105 157,105", fill: c.accent });
    } else if (preset.id === "industrial") {
      // Heavy gunmetal chassis + 4 corner screw rivets + dark LED header + aluminum faceplates
      add("rect", { x: 3, y: 3, width: 194, height: 106, rx: 3, fill: c.bg, stroke: "#394854", "stroke-width": 3 });
      add("rect", { x: 5, y: 5, width: 190, height: 16, fill: "#26323B" });
      add("circle", { cx: 13, cy: 13, r: 2.8, fill: "#22C55E" });
      add("circle", { cx: 22, cy: 13, r: 2.2, fill: "#F59E0B" });
      add("rect", { x: 30, y: 10.5, width: 54, height: 4.5, fill: "#DCE4EA" });
      // Corner rivets
      [[8, 102], [192, 102]].forEach(([rx, ry]) => add("circle", { cx: rx, cy: ry, r: 2, fill: "#64748B" }));
      add("rect", { x: 10, y: 26, width: 180, height: 14, rx: 2, fill: "#C1CCD4", stroke: "#6E808E", "stroke-width": 1 });
      add("rect", { x: 13, y: 28, width: 44, height: 10, rx: 1, fill: c.accent });
      add("rect", { x: 10, y: 45, width: 86, height: 34, rx: 2, fill: c.surface, stroke: "#8A9AA6", "stroke-width": 1 });
      add("rect", { x: 10, y: 45, width: 86, height: 9, fill: "#CBD5DD" });
      add("rect", { x: 104, y: 45, width: 86, height: 34, rx: 2, fill: c.surface, stroke: "#8A9AA6", "stroke-width": 1 });
      add("polyline", { points: "110,72 128,60 148,64 166,52 184,55", fill: "none", stroke: c.accent, "stroke-width": 2 });
      add("rect", { x: 10, y: 84, width: 180, height: 17, rx: 2, fill: "#C8D2DA", stroke: "#8A9AA6", "stroke-width": 1 });
      add("rect", { x: 148, y: 87, width: 38, height: 11, rx: 1, fill: c.accent });
    } else if (preset.id === "monochrome") {
      // Stark Swiss brutalist monochrome (0px radius, bold inversions)
      add("rect", { x: 1, y: 1, width: 198, height: 110, fill: "#0A0A0A", stroke: "#FFFFFF", "stroke-width": 2 });
      add("rect", { x: 2, y: 2, width: 196, height: 18, fill: "#FFFFFF" });
      add("rect", { x: 10, y: 8, width: 64, height: 6, fill: "#0A0A0A" });
      add("rect", { x: 158, y: 7, width: 30, height: 8, fill: "#0A0A0A" });
      add("line", { x1: 2, y1: 36, x2: 198, y2: 36, stroke: "#FFFFFF", "stroke-width": 1.5 });
      add("rect", { x: 10, y: 24, width: 36, height: 8, fill: "#FFFFFF" });
      add("rect", { x: 54, y: 26, width: 28, height: 4, fill: "#888888" });
      add("rect", { x: 92, y: 26, width: 28, height: 4, fill: "#888888" });
      // Numbered brutalist rows
      add("rect", { x: 10, y: 43, width: 180, height: 14, fill: "#FFFFFF" });
      add("rect", { x: 16, y: 48, width: 14, height: 4, fill: "#0A0A0A" });
      add("rect", { x: 36, y: 48, width: 88, height: 4, fill: "#0A0A0A" });
      add("rect", { x: 10, y: 61, width: 180, height: 14, fill: "#0A0A0A", stroke: "#FFFFFF", "stroke-width": 1 });
      add("rect", { x: 16, y: 66, width: 14, height: 4, fill: "#FFFFFF" });
      add("rect", { x: 36, y: 66, width: 76, height: 4, fill: "#AAAAAA" });
      add("rect", { x: 10, y: 83, width: 134, height: 18, fill: "#171717", stroke: "#555555", "stroke-width": 1 });
      add("rect", { x: 148, y: 83, width: 42, height: 18, fill: "#FFFFFF" });
    } else if (preset.id === "linear") {
      // Recessed left sidebar + razor 1px hairlines + obsidian precision
      add("rect", { x: 0, y: 0, width: 52, height: 112, fill: "#090A0D" });
      add("line", { x1: 52, y1: 0, x2: 52, y2: 112, stroke: "#FFFFFF", "stroke-opacity": 0.08, "stroke-width": 1 });
      add("rect", { x: 8, y: 14, width: 36, height: 10, rx: 4, fill: "#FFFFFF", "fill-opacity": 0.08 });
      add("rect", { x: 12, y: 17.5, width: 22, height: 3, rx: 1.5, fill: c.accent });
      add("rect", { x: 12, y: 32, width: 26, height: 3, rx: 1.5, fill: c.muted, "fill-opacity": 0.5 });
      add("rect", { x: 12, y: 43, width: 28, height: 3, rx: 1.5, fill: c.muted, "fill-opacity": 0.4 });
      add("rect", { x: 62, y: 14, width: 128, height: 22, rx: 5, fill: c.surface, stroke: "#FFFFFF", "stroke-opacity": 0.09, "stroke-width": 0.8 });
      add("rect", { x: 70, y: 22, width: 64, height: 4.5, rx: 2, fill: c.text, "fill-opacity": 0.9 });
      add("rect", { x: 62, y: 42, width: 128, height: 36, rx: 5, fill: c.surface, stroke: "#FFFFFF", "stroke-opacity": 0.09, "stroke-width": 0.8 });
      add("polyline", { points: "70,68 92,58 118,62 146,50 180,52", fill: "none", stroke: c.accent, "stroke-width": 1.6 });
      add("rect", { x: 62, y: 85, width: 96, height: 16, rx: 5, fill: c.surface, stroke: "#FFFFFF", "stroke-opacity": 0.1, "stroke-width": 0.8 });
      add("rect", { x: 162, y: 85, width: 28, height: 16, rx: 5, fill: c.accent });
    } else if (preset.id === "fluent-2") {
      // Win11 Fluent 2: Left NavigationView rail with 3px vertical pill + elevated white Mica sheet!
      add("rect", { x: 0, y: 0, width: 50, height: 112, fill: c.bg });
      add("rect", { x: 6, y: 22, width: 38, height: 13, rx: 4, fill: c.surface });
      add("rect", { x: 7, y: 25, width: 3, height: 7, rx: 1.5, fill: c.accent });
      add("rect", { x: 14, y: 27, width: 22, height: 3, rx: 1.5, fill: c.text });
      add("rect", { x: 14, y: 42, width: 24, height: 3, rx: 1.5, fill: c.muted, "fill-opacity": 0.5 });
      add("rect", { x: 14, y: 53, width: 20, height: 3, rx: 1.5, fill: c.muted, "fill-opacity": 0.4 });
      add("rect", { x: 52, y: 12, width: 148, height: 100, rx: 8, fill: c.surface, stroke: "#000000", "stroke-opacity": 0.08, "stroke-width": 1 });
      add("rect", { x: 62, y: 22, width: 72, height: 5, rx: 2, fill: c.text });
      add("rect", { x: 62, y: 32, width: 108, height: 3.5, rx: 1.5, fill: c.muted, "fill-opacity": 0.55 });
      add("polyline", { points: "64,68 92,56 122,60 152,44 186,48", fill: "none", stroke: c.accent, "stroke-width": 2, "stroke-linecap": "round" });
      add("rect", { x: 62, y: 84, width: 88, height: 18, rx: 5, fill: "#F6F8FB", stroke: "#000000", "stroke-opacity": 0.08, "stroke-width": 1 });
      add("rect", { x: 156, y: 84, width: 34, height: 18, rx: 5, fill: c.accent });
    } else if (preset.id === "spatial-glass") {
      // Apple visionOS: curved R26 glass + FLOATING BOTTOM CAPSULE ORNAMENT!
      add("circle", { cx: 100, cy: 26, r: 58, fill: "#60A5FA", "fill-opacity": 0.22 });
      add("rect", { x: 10, y: 8, width: 180, height: 70, rx: 14, fill: "#FFFFFF", "fill-opacity": 0.12, stroke: "#FFFFFF", "stroke-opacity": 0.45, "stroke-width": 1.1 });
      add("rect", { x: 22, y: 20, width: 72, height: 6, rx: 3, fill: "#FFFFFF" });
      add("rect", { x: 22, y: 32, width: 112, height: 4, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.55 });
      add("polyline", { points: "22,62 56,50 92,56 130,42 174,46", fill: "none", stroke: "#FFFFFF", "stroke-width": 2, "stroke-linecap": "round" });
      // Floating visionOS bottom capsule dock!
      add("rect", { x: 28, y: 85, width: 144, height: 19, rx: 9.5, fill: "#FFFFFF", "fill-opacity": 0.18, stroke: "#FFFFFF", "stroke-opacity": 0.5, "stroke-width": 1 });
      add("rect", { x: 33, y: 89, width: 38, height: 11, rx: 5.5, fill: "#FFFFFF" });
      add("circle", { cx: 88, cy: 94.5, r: 4, fill: "#FFFFFF", "fill-opacity": 0.45 });
      add("circle", { cx: 114, cy: 94.5, r: 4, fill: "#FFFFFF", "fill-opacity": 0.45 });
      add("circle", { cx: 148, cy: 94.5, r: 5.5, fill: "#FFFFFF", "fill-opacity": 0.85 });
    } else if (preset.id === "cad-engineering") {
      // Autodesk Fusion CAD: property tree + selection handles + breadcrumb footer
      add("rect", { x: 4, y: 4, width: 54, height: 86, fill: "#131820", stroke: "#313D4E", "stroke-width": 1 });
      add("line", { x1: 12, y1: 14, x2: 12, y2: 72, stroke: c.muted, "stroke-opacity": 0.45, "stroke-dasharray": "2 2" });
      add("rect", { x: 16, y: 16, width: 36, height: 8, fill: c.accent, "fill-opacity": 0.25, stroke: c.accent, "stroke-width": 0.8 });
      add("rect", { x: 16, y: 30, width: 32, height: 4, fill: c.muted, "fill-opacity": 0.65 });
      add("rect", { x: 16, y: 40, width: 28, height: 4, fill: c.muted, "fill-opacity": 0.5 });
      add("rect", { x: 64, y: 4, width: 132, height: 86, fill: c.surface, stroke: c.accent, "stroke-opacity": 0.5, "stroke-width": 1 });
      // Selection handle squares
      [[62, 2], [194, 2], [62, 88], [194, 88]].forEach(([hx, hy]) => add("rect", { x: hx, y: hy, width: 4, height: 4, fill: c.accent }));
      add("polyline", { points: "74,72 100,52 132,58 160,34 186,40", fill: "none", stroke: c.accent, "stroke-width": 1.6 });
      add("rect", { x: 4, y: 94, width: 192, height: 14, fill: "#11161D", stroke: "#313D4E", "stroke-width": 1 });
      add("rect", { x: 10, y: 99, width: 68, height: 4, fill: c.accent });
    } else if (preset.id === "scientific-telemetry") {
      // Grafana titled panels + sparklines + green LED
      add("rect", { x: 6, y: 6, width: 188, height: 13, rx: 2, fill: "#161A21", stroke: "#28303D", "stroke-width": 0.8 });
      add("circle", { cx: 14, cy: 12.5, r: 2.5, fill: c.accent });
      add("rect", { x: 22, y: 10.5, width: 58, height: 4, fill: c.text });
      // Two Grafana panels with emerald top bars
      add("rect", { x: 6, y: 24, width: 114, height: 54, rx: 3, fill: c.surface, stroke: "#28303D", "stroke-width": 0.8 });
      add("rect", { x: 6, y: 24, width: 114, height: 2.5, fill: c.accent });
      add("polyline", { points: "12,68 28,56 46,60 64,42 84,48 112,34", fill: "none", stroke: c.accent, "stroke-width": 2 });
      add("rect", { x: 126, y: 24, width: 68, height: 54, rx: 3, fill: c.surface, stroke: "#28303D", "stroke-width": 0.8 });
      add("rect", { x: 126, y: 24, width: 68, height: 2.5, fill: "#38BDF8" });
      [134, 146, 158, 170, 182].forEach((bx, i) => {
        const bh = [16, 26, 20, 34, 24][i];
        add("rect", { x: bx, y: 72 - bh, width: 7, height: bh, rx: 1, fill: i === 3 ? c.accent : "#38BDF8", "fill-opacity": 0.85 });
      });
      add("rect", { x: 6, y: 84, width: 188, height: 22, rx: 3, fill: c.surface, stroke: "#28303D", "stroke-width": 0.8 });
      add("rect", { x: 146, y: 88, width: 42, height: 14, rx: 2, fill: c.accent });
    } else if (preset.id === "shadcn-ui") {
      // Crisp Zinc dashboard blocks
      add("rect", { x: 10, y: 10, width: 180, height: 16, rx: 6, fill: "#F4F4F5", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 13, y: 13, width: 42, height: 10, rx: 4, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 0.8 });
      add("rect", { x: 20, y: 16.5, width: 28, height: 3, rx: 1.5, fill: c.text });
      add("rect", { x: 10, y: 32, width: 86, height: 42, rx: 7, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 104, y: 32, width: 86, height: 42, rx: 7, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 18, y: 41, width: 32, height: 3.5, rx: 1.5, fill: c.muted });
      add("rect", { x: 18, y: 50, width: 44, height: 8, rx: 2, fill: c.text });
      add("polyline", { points: "112,64 128,54 146,58 164,44 182,48", fill: "none", stroke: c.text, "stroke-width": 1.8 });
      add("rect", { x: 10, y: 81, width: 130, height: 20, rx: 6, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 146, y: 81, width: 44, height: 20, rx: 6, fill: "#18181B" });
    } else if (preset.id === "blueprint") {
      // Dual-scale cyanotype drafting grid + double architectural border + title block
      for (let gx = 10; gx < 200; gx += 10) add("line", { x1: gx, y1: 0, x2: gx, y2: 112, stroke: c.accent, "stroke-opacity": gx % 30 === 0 ? 0.24 : 0.09, "stroke-width": 0.7 });
      for (let gy = 10; gy < 112; gy += 10) add("line", { x1: 0, y1: gy, x2: 200, y2: gy, stroke: c.accent, "stroke-opacity": gy % 30 === 0 ? 0.24 : 0.09, "stroke-width": 0.7 });
      add("rect", { x: 4, y: 4, width: 192, height: 104, fill: "none", stroke: c.accent, "stroke-opacity": 0.75, "stroke-width": 1.2 });
      add("rect", { x: 12, y: 12, width: 176, height: 60, fill: "#113258", "fill-opacity": 0.72, stroke: c.accent, "stroke-dasharray": "4 2", "stroke-width": 0.9 });
      add("circle", { cx: 24, cy: 24, r: 6, fill: "none", stroke: c.accent, "stroke-width": 1.1 });
      add("polyline", { points: "34,58 64,42 98,48 134,28 176,34", fill: "none", stroke: "#FFFFFF", "stroke-width": 1.5 });
      add("rect", { x: 112, y: 80, width: 76, height: 20, fill: "#0D2B4F", stroke: c.accent, "stroke-width": 1 });
      add("rect", { x: 120, y: 87, width: 46, height: 4, fill: c.accent });
      add("rect", { x: 12, y: 80, width: 92, height: 20, fill: "#113258", stroke: c.accent, "stroke-opacity": 0.6, "stroke-width": 0.8 });
    } else {
      // D15 Aurora Gradient: sweeping northern-lights mesh + iridescent rim cards!
      const lg = add("linearGradient", { id: gid, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, defs);
      add("stop", { offset: "0%", "stop-color": "#38BDF8" }, lg);
      add("stop", { offset: "50%", "stop-color": "#A78BFA" }, lg);
      add("stop", { offset: "100%", "stop-color": "#F472B6" }, lg);
      add("ellipse", { cx: 34, cy: 14, rx: 78, ry: 44, fill: "#314994", "fill-opacity": 0.72 });
      add("ellipse", { cx: 164, cy: 20, rx: 72, ry: 40, fill: "#7C3AED", "fill-opacity": 0.62 });
      add("ellipse", { cx: 108, cy: 96, rx: 66, ry: 34, fill: "#0E7490", "fill-opacity": 0.45 });
      add("rect", { x: 12, y: 12, width: 176, height: 14, rx: 7, fill: "#161932", "fill-opacity": 0.86, stroke: `url(#${gid})`, "stroke-width": 0.9 });
      add("rect", { x: 16, y: 15, width: 44, height: 8, rx: 4, fill: `url(#${gid})` });
      add("rect", { x: 12, y: 32, width: 176, height: 46, rx: 10, fill: "#161932", "fill-opacity": 0.88, stroke: `url(#${gid})`, "stroke-width": 1 });
      add("polyline", { points: "24,66 56,52 94,58 134,42 174,48", fill: "none", stroke: `url(#${gid})`, "stroke-width": 2.2, "stroke-linecap": "round" });
      add("rect", { x: 12, y: 84, width: 126, height: 16, rx: 8, fill: "#161932", "fill-opacity": 0.88, stroke: "#FFFFFF", "stroke-opacity": 0.16, "stroke-width": 0.8 });
      add("rect", { x: 144, y: 84, width: 44, height: 16, rx: 8, fill: `url(#${gid})` });
    }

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
