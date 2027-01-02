// YT Assistant v10.2 — 16 ta noyob arxitekturaviy UI/UX uslubi katalogi (DiagnoComp D01–D16).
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
      r: 6, p: 12, h: 36, blur: false, mono: true,
      colors: { bg: "#D8DCE0", surface: "#E4E7EB", text: "#1A1D21", muted: "#4D5560", accent: "#FF4F00", onAccent: "#FFFFFF" },
      desc: {
        uz: "Machined alyuminiy korpus: 3D qirra, qora LCD displey va bosiluvchi mexanik tugmalar.",
        ru: "Анодированный корпус: 3D-фаски, утопленный LCD-экран и механические клавиши.",
        en: "Machined aluminum hardware panel with 3D bevels, recessed dark LCD well and keycaps.",
      },
    },
    {
      id: "monochrome", code: "D07", name: "Monochrome UI", tone: "light", badge: "Brutalist",
      r: 0, p: 14, h: 38, blur: false,
      colors: { bg: "#FFFFFF", surface: "#FFFFFF", text: "#000000", muted: "#000000", accent: "#000000", onAccent: "#FFFFFF" },
      desc: {
        uz: "Sof oq-qora Shveytsariya brutalizmi: 0px burchak, 4px qattiq soya va 0ms invert.",
        ru: "Швейцарский брутализм: 0px углы, жёсткая тень 4px и мгновенная инверсия 0ms.",
        en: "Stark Swiss brutalism: 0px corners, 4px hard offset shadows and instant 0ms invert.",
      },
    },
    {
      id: "linear", code: "D08", name: "Linear Style", tone: "dark", badge: "Precision",
      r: 10, p: 12, h: 32, blur: false,
      colors: { bg: "#08090A", surface: "#101114", text: "#F7F8F8", muted: "#8A8F98", accent: "#5E6AD2", onAccent: "#FFFFFF" },
      desc: {
        uz: "Obsidian aniqlik: yuqoridan yoritilgan 1px chegara, kbd yorliqlar va kursor nuri.",
        ru: "Обсидиановая точность: 1px градиентные грани, kbd-клавиши и свет курсора.",
        en: "Obsidian precision: top-lit 1px gradient borders, kbd caps and pointer spotlight.",
      },
    },
    {
      id: "fluent-2", code: "D09", name: "Fluent Design 2", tone: "light", badge: "Win11",
      r: 8, p: 14, h: 38, blur: true,
      colors: { bg: "#F3F3F3", surface: "#FFFFFF", text: "#1A1A1A", muted: "#5C5C5C", accent: "#0067C0", onAccent: "#FFFFFF" },
      desc: {
        uz: "Windows 11 Mica qatlami, 3px yumaloq aksent kapsula va kursor bo'ylab Reveal nur.",
        ru: "Слои Windows 11 Mica, 3px акцентная капсула и подсветка Reveal по курсору.",
        en: "Windows 11 Mica depth, signature 3px rounded accent pill and Reveal Highlight.",
      },
    },
    {
      id: "spatial-glass", code: "D10", name: "Spatial Glass", tone: "dark", badge: "visionOS",
      r: 26, p: 18, h: 42, blur: true,
      colors: { bg: "#2B2F3A", surface: "#454A58", text: "#FFFFFF", muted: "#D4DAE6", accent: "#FFFFFF", onAccent: "#1C1C1E" },
      desc: {
        uz: "Apple visionOS: 44px hajmli shisha, R26 oyna va pastki suzuvchi kapsula-dok.",
        ru: "Apple visionOS: объёмное стекло 44px, окно R26 и парящий нижний док-капсула.",
        en: "Apple visionOS: 44px volumetric glass, R26 squircle window and floating capsule dock.",
      },
    },
    {
      id: "cad-engineering", code: "D11", name: "CAD Engineering", tone: "dark", badge: "Workbench",
      r: 2, p: 10, h: 28, blur: false, mono: true,
      colors: { bg: "#1A1D22", surface: "#21252B", text: "#E2E8F0", muted: "#8E9AAB", accent: "#00D2FF", onAccent: "#071921" },
      desc: {
        uz: "Muhandislik CAD ish stoli: 20px koordinata to'ri, 4px burchak tugunlari va daraxt panel.",
        ru: "Инженерный CAD-интерфейс: сетка 20px, узлы выделения 4px и дерево свойств.",
        en: "CAD precision workbench with 20px coordinate grid, 4px vertex handles and tree rail.",
      },
    },
    {
      id: "scientific-telemetry", code: "D12", name: "Scientific Telemetry", tone: "dark", badge: "Grafana",
      r: 3, p: 10, h: 34, blur: false, mono: true,
      colors: { bg: "#111217", surface: "#181B1F", text: "#CCCCDC", muted: "#8E929B", accent: "#73BF69", onAccent: "#09180B" },
      desc: {
        uz: "Grafana kuzatuv konsoli: sarlavhali metrika panellari, jonli LED va telemetriya grafiklari.",
        ru: "Консоль мониторинга Grafana: панели с заголовками, живые LED и телеметрия.",
        en: "Grafana observability console with titled metric panels, status LEDs and live graphs.",
      },
    },
    {
      id: "shadcn-ui", code: "D13", name: "shadcn/ui Style", tone: "light", badge: "Zinc",
      r: 8, p: 16, h: 36, blur: false,
      colors: { bg: "#FFFFFF", surface: "#FFFFFF", text: "#09090B", muted: "#71717A", accent: "#18181B", onAccent: "#FAFAFA" },
      desc: {
        uz: "Vercel/Radix Zinc tizimi: 1px ramka, qo'sh fokus halqasi va aniq zamonaviy bloklar.",
        ru: "Система Vercel/Radix Zinc: 1px границы, двойное кольцо фокуса и строгий баланс.",
        en: "Vercel/Radix Zinc system: uniform 1px borders, double focus rings and crisp balance.",
      },
    },
    {
      id: "blueprint", code: "D14", name: "Blueprint UI", tone: "dark", badge: "Drafting",
      r: 0, p: 14, h: 34, blur: false, mono: true,
      colors: { bg: "#0B2545", surface: "#081C36", text: "#E8F1F8", muted: "#9AC6EC", accent: "#64B5F6", onAccent: "#071930" },
      desc: {
        uz: "Prussiya ko'k chizma varag'i: 10px/50px qo'sh to'r, punktir chiziqlar va DWG-14 shtamp.",
        ru: "Синька-чертёж: двойная сетка 10/50px, пунктир и архитектурный штамп DWG-14.",
        en: "Prussian-blue cyanotype sheet with 10/50px dual grid, dashed lines and DWG-14 title block.",
      },
    },
    {
      id: "aurora-gradient", code: "D15", name: "Aurora Gradient", tone: "dark", badge: "Nebula",
      r: 16, p: 15, h: 38, blur: true,
      colors: { bg: "#06070B", surface: "#0D101B", text: "#F8FAFC", muted: "#A6B0C6", accent: "#A78BFA", onAccent: "#090714" },
      desc: {
        uz: "Jonli shimoliy yog'du to'ri, 1px kamalak qirrali obsidian kartalar va kursor nuri.",
        ru: "Живая туманность, 1px радужные грани обсидиановых карточек и свет курсора.",
        en: "Living nebula mesh framing obsidian cards with masked 1px iridescent gradient borders.",
      },
    },
    {
      id: "ios", code: "D16", name: "iOS Style", tone: "light", badge: "Apple HIG",
      r: 20, p: 16, h: 44, blur: true,
      colors: { bg: "#F2F2F7", surface: "#FFFFFF", text: "#000000", muted: "#8E8E93", accent: "#007AFF", onAccent: "#FFFFFF" },
      desc: {
        uz: "Haqiqiy Apple iOS/iPadOS: guruhli kartalar, yashil prujina kalit va shisha sarlavha.",
        ru: "Нативный Apple iOS/iPadOS: сгруппированные карточки, зелёный тумблер и размытие.",
        en: "Authentic Apple iOS/iPadOS: inset grouped lists, green spring toggle and vibrancy header.",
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

    // 2. Style-specific signature architecture (Chapter 1 high-fidelity micro-details for D01-D05!)
    if (preset.id === "glassmorphism") {
      // Deep navy canvas + 3 glowing refracted ambient orbs + specular top-left glass rim + luminous cyan chart
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: rad, fill: "#070B14" });
      const og1 = add("radialGradient", { id: gid + "_o1" }, defs);
      add("stop", { offset: "0%", "stop-color": "#38BDF8", "stop-opacity": 0.72 }, og1);
      add("stop", { offset: "100%", "stop-color": "#38BDF8", "stop-opacity": 0 }, og1);
      const og2 = add("radialGradient", { id: gid + "_o2" }, defs);
      add("stop", { offset: "0%", "stop-color": "#818CF8", "stop-opacity": 0.65 }, og2);
      add("stop", { offset: "100%", "stop-color": "#818CF8", "stop-opacity": 0 }, og2);
      add("circle", { cx: 38, cy: 26, r: 52, fill: `url(#${gid}_o1)` });
      add("circle", { cx: 164, cy: 84, r: 54, fill: `url(#${gid}_o2)` });
      // Suspended frosted pane with bright specular top/left rim
      add("rect", { x: 10, y: 10, width: 180, height: 92, rx: 11, fill: "#FFFFFF", "fill-opacity": 0.08, stroke: "#FFFFFF", "stroke-opacity": 0.34, "stroke-width": 1 });
      add("line", { x1: 18, y1: 11, x2: 182, y2: 11, stroke: "#FFFFFF", "stroke-opacity": 0.55, "stroke-width": 0.9 });
      add("rect", { x: 18, y: 18, width: 164, height: 12, rx: 6, fill: "#FFFFFF", "fill-opacity": 0.09 });
      add("rect", { x: 20, y: 20, width: 44, height: 8, rx: 4, fill: "#38BDF8", "fill-opacity": 0.9 });
      add("rect", { x: 18, y: 36, width: 102, height: 42, rx: 9, fill: "#FFFFFF", "fill-opacity": 0.11, stroke: "#FFFFFF", "stroke-opacity": 0.28, "stroke-width": 0.9 });
      add("rect", { x: 126, y: 36, width: 56, height: 42, rx: 9, fill: "#FFFFFF", "fill-opacity": 0.08, stroke: "#FFFFFF", "stroke-opacity": 0.22, "stroke-width": 0.8 });
      add("polyline", { points: "26,68 44,57 64,61 84,46 110,50", fill: "none", stroke: "#38BDF8", "stroke-width": 3.8, "stroke-opacity": 0.25, "stroke-linecap": "round" });
      add("polyline", { points: "26,68 44,57 64,61 84,46 110,50", fill: "none", stroke: "#38BDF8", "stroke-width": 1.8, "stroke-linecap": "round" });
      add("rect", { x: 18, y: 84, width: 130, height: 11, rx: 5.5, fill: "#000000", "fill-opacity": 0.28, stroke: "#FFFFFF", "stroke-opacity": 0.18, "stroke-width": 0.7 });
      add("rect", { x: 154, y: 84, width: 28, height: 11, rx: 5.5, fill: "#38BDF8" });
    } else if (preset.id === "modern-minimalism") {
      // 100% flat matte editorial: zero shadows, hairline rules, solid ink button, underline input, razor 1.5px stroke
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 2, fill: "#FFFFFF" });
      add("rect", { x: 16, y: 12, width: 46, height: 3, fill: "#6E6E68", "fill-opacity": 0.7 });
      add("rect", { x: 16, y: 19, width: 72, height: 6, fill: "#111111" });
      add("line", { x1: 16, y1: 31, x2: 184, y2: 31, stroke: "#E5E5E0", "stroke-width": 1 });
      add("line", { x1: 16, y1: 31, x2: 52, y2: 31, stroke: "#1D4ED8", "stroke-width": 2 });
      add("rect", { x: 16, y: 39, width: 102, height: 18, fill: "#F7F7F5" });
      add("rect", { x: 22, y: 45, width: 64, height: 5, fill: "#111111" });
      add("line", { x1: 16, y1: 64, x2: 120, y2: 64, stroke: "#E5E5E0", "stroke-width": 1 });
      add("rect", { x: 16, y: 70, width: 88, height: 3.5, fill: "#6E6E68", "fill-opacity": 0.55 });
      add("polyline", { points: "130,72 146,60 162,64 184,44", fill: "none", stroke: "#1D4ED8", "stroke-width": 1.5 });
      // Bottom-border-only underline input + solid ink rectangle CTA
      add("line", { x1: 16, y1: 99, x2: 136, y2: 99, stroke: "#111111", "stroke-width": 1.3 });
      add("rect", { x: 16, y: 90, width: 52, height: 3.5, fill: "#6E6E68", "fill-opacity": 0.45 });
      add("rect", { x: 144, y: 88, width: 40, height: 12, rx: 2, fill: "#111111" });
    } else if (preset.id === "neumorphism") {
      // Exact canvas-matched #E6EBF2 clay + extruded & inset dual shadows + LED spherical toggle
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 10, fill: "#E6EBF2" });
      const clay = (x, y, w, h, rx, inset) => {
        if (!inset) {
          add("rect", { x: x + 3, y: y + 3, width: w, height: h, rx, fill: "#C5CDD9", "fill-opacity": 0.9 });
          add("rect", { x: x - 2.5, y: y - 2.5, width: w, height: h, rx, fill: "#FFFFFF", "fill-opacity": 0.95 });
          add("rect", { x, y, width: w, height: h, rx, fill: "#E6EBF2" });
        } else {
          add("rect", { x, y, width: w, height: h, rx, fill: "#CFD7E2" });
          add("rect", { x: x + 2, y: y + 2, width: w - 2, height: h - 2, rx: Math.max(2, rx - 1), fill: "#E6EBF2" });
        }
      };
      clay(14, 12, 124, 15, 7.5, true);
      clay(17, 14.5, 44, 10, 5, false);
      add("rect", { x: 24, y: 18, width: 30, height: 3, rx: 1.5, fill: "#3B82F6" });
      // Recessed pill toggle trough + raised spherical knob with glowing LED dot!
      clay(148, 12, 38, 15, 7.5, true);
      clay(169, 14, 14, 11, 5.5, false);
      add("circle", { cx: 176, cy: 19.5, r: 2.6, fill: "#3B82F6" });
      clay(14, 36, 82, 42, 11, false);
      clay(104, 36, 82, 42, 11, false);
      add("rect", { x: 23, y: 46, width: 46, height: 5, rx: 2, fill: "#2D3748", "fill-opacity": 0.85 });
      add("rect", { x: 23, y: 56, width: 58, height: 3.5, rx: 1.5, fill: "#5A677A", "fill-opacity": 0.6 });
      add("polyline", { points: "114,66 128,56 144,60 160,48 176,51", fill: "none", stroke: "#3B82F6", "stroke-width": 2, "stroke-linecap": "round" });
      clay(14, 87, 134, 15, 7.5, true);
      clay(154, 87, 32, 15, 7.5, false);
      add("circle", { cx: 170, cy: 94.5, r: 4, fill: "#3B82F6" });
    } else if (preset.id === "bento-grid") {
      // 22px chunky Bento tiles + saturated #10B981 emerald hero tile with oversized KPI + area sparkline
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 11, fill: "#0A0B0E" });
      const bgGrad = add("linearGradient", { id: gid + "_b", x1: "0%", y1: "0%", x2: "0%", y2: "100%" }, defs);
      add("stop", { offset: "0%", "stop-color": "#10B981", "stop-opacity": 0.42 }, bgGrad);
      add("stop", { offset: "100%", "stop-color": "#10B981", "stop-opacity": 0 }, bgGrad);
      add("rect", { x: 8, y: 8, width: 74, height: 64, rx: 12, fill: "#10B981" });
      add("rect", { x: 16, y: 16, width: 28, height: 14, rx: 3, fill: "#FFFFFF", "fill-opacity": 0.92 });
      add("rect", { x: 16, y: 48, width: 52, height: 5, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.85 });
      add("rect", { x: 16, y: 57, width: 38, height: 4, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.6 });
      add("rect", { x: 88, y: 8, width: 104, height: 29, rx: 11, fill: "#14161B", stroke: "#FFFFFF", "stroke-opacity": 0.1, "stroke-width": 0.9 });
      add("path", { d: "M96,31 C112,24 128,28 148,18 C164,12 174,20 184,15 L184,33 L96,33 Z", fill: `url(#${gid}_b)` });
      add("path", { d: "M96,31 C112,24 128,28 148,18 C164,12 174,20 184,15", fill: "none", stroke: "#10B981", "stroke-width": 2, "stroke-linecap": "round" });
      add("rect", { x: 88, y: 43, width: 49, height: 29, rx: 11, fill: "#14161B", stroke: "#FFFFFF", "stroke-opacity": 0.09, "stroke-width": 0.9 });
      add("rect", { x: 143, y: 43, width: 49, height: 29, rx: 11, fill: "#1B1F27", stroke: "#10B981", "stroke-opacity": 0.45, "stroke-width": 1 });
      add("rect", { x: 8, y: 78, width: 184, height: 26, rx: 11, fill: "#14161B", stroke: "#FFFFFF", "stroke-opacity": 0.09, "stroke-width": 0.9 });
      add("rect", { x: 18, y: 88, width: 88, height: 5, rx: 2.5, fill: "#F8FAFC", "fill-opacity": 0.8 });
      add("rect", { x: 148, y: 85, width: 36, height: 12, rx: 6, fill: "#10B981" });
    } else if (preset.id === "futuristic-hud") {
      // 0px radius + CRT scanlines + 45° chamfered polygon + glowing L targeting brackets + amber tag + miter polyline
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 0, fill: "#03090C" });
      for (let sy = 3; sy < 112; sy += 4) add("line", { x1: 0, y1: sy, x2: 200, y2: sy, stroke: "#00E5FF", "stroke-opacity": 0.06, "stroke-width": 1 });
      add("rect", { x: 6, y: 6, width: 188, height: 11, fill: "#07161E", stroke: "#00E5FF", "stroke-opacity": 0.55, "stroke-width": 0.9 });
      add("rect", { x: 10, y: 9.5, width: 5, height: 4, fill: "#00E5FF" });
      add("rect", { x: 19, y: 9.5, width: 48, height: 4, fill: "#00E5FF", "fill-opacity": 0.85 });
      add("rect", { x: 154, y: 9.5, width: 34, height: 4, fill: "#FFB000" });
      // Left 58px tactical rail
      add("rect", { x: 6, y: 21, width: 24, height: 85, fill: "#06141C", stroke: "#00E5FF", "stroke-opacity": 0.35, "stroke-width": 0.8 });
      add("polygon", { points: "13,26 26,26 26,38 22,42 9,42 9,30", fill: "#00E5FF", "fill-opacity": 0.25, stroke: "#00E5FF", "stroke-width": 1 });
      add("rect", { x: 11, y: 48, width: 14, height: 10, fill: "#00E5FF", "fill-opacity": 0.14 });
      add("rect", { x: 11, y: 64, width: 14, height: 10, fill: "#00E5FF", "fill-opacity": 0.14 });
      // 45° chamfered cockpit polygon + glowing L targeting brackets
      add("polygon", { points: "46,21 194,21 194,70 182,82 35,82 35,32", fill: "#07161E", stroke: "#00E5FF", "stroke-opacity": 0.6, "stroke-width": 1 });
      add("path", { d: "M39 32 V24 H48 M182 24 H191 V33 M39 72 V79 H48 M182 79 H191 V70", fill: "none", stroke: "#00E5FF", "stroke-width": 1.6 });
      // Dashed HUD grid + sharp miter polyline + glowing cyan vertices
      add("line", { x1: 42, y1: 52, x2: 186, y2: 52, stroke: "#00E5FF", "stroke-opacity": 0.2, "stroke-dasharray": "3 3" });
      add("polyline", { points: "46,68 74,52 104,60 134,38 160,48 184,34", fill: "none", stroke: "#00E5FF", "stroke-width": 1.8, "stroke-linejoin": "miter" });
      [[74, 52], [134, 38], [184, 34]].forEach(([vx, vy]) => add("rect", { x: vx - 2, y: vy - 2, width: 4, height: 4, fill: "#00E5FF" }));
      add("polygon", { points: "42,88 152,88 152,105 35,105 35,95", fill: "#07161E", stroke: "#00E5FF", "stroke-opacity": 0.45, "stroke-width": 0.8 });
      add("polygon", { points: "157,88 194,88 194,98 187,105 157,105", fill: "#00E5FF" });
    } else if (preset.id === "industrial") {
      // Teenage Engineering / Braun machined aluminum chassis + beveled 3D keys + RECESSED DARK LCD + Safety Orange #FF4F00!
      add("rect", { x: 2, y: 2, width: 196, height: 108, rx: 5, fill: "#D8DCE0", stroke: "#8A929B", "stroke-width": 1.5 });
      add("line", { x1: 5, y1: 3, x2: 195, y2: 3, stroke: "#FFFFFF", "stroke-opacity": 0.75, "stroke-width": 1.2 });
      add("rect", { x: 6, y: 6, width: 188, height: 15, rx: 2, fill: "#14191D" });
      add("circle", { cx: 14, cy: 13.5, r: 2.6, fill: "#38F28B" });
      add("circle", { cx: 23, cy: 13.5, r: 2.2, fill: "#FF4F00" });
      add("rect", { x: 31, y: 11.5, width: 46, height: 4, fill: "#38F28B", "fill-opacity": 0.85 });
      // Ventilation grille slots
      for (let vx = 160; vx <= 186; vx += 4) add("rect", { x: vx, y: 10, width: 2, height: 7, fill: "#4B5563" });
      // Corner machined screws
      [[9, 102], [191, 102]].forEach(([rx, ry]) => add("circle", { cx: rx, cy: ry, r: 2.4, fill: "#6B7280", stroke: "#1A1D21", "stroke-width": 0.8 }));
      // Recessed Dark LCD display well inside light aluminum chassis!
      add("rect", { x: 10, y: 27, width: 112, height: 48, rx: 3, fill: "#14191D", stroke: "#090C0F", "stroke-width": 1.4 });
      add("polyline", { points: "18,64 36,52 56,57 78,40 98,46 114,35", fill: "none", stroke: "#38F28B", "stroke-width": 2 });
      add("rect", { x: 18, y: 33, width: 34, height: 4, fill: "#FFB800" });
      // Machined tactile keycaps with 3D depth shadows + Safety Orange primary key!
      add("rect", { x: 128, y: 29, width: 62, height: 20, rx: 3, fill: "#1A1D21" });
      add("rect", { x: 128, y: 27, width: 62, height: 19, rx: 3, fill: "#E4E7EB", stroke: "#FFFFFF", "stroke-width": 0.8 });
      add("rect", { x: 136, y: 34, width: 30, height: 4, fill: "#1A1D21" });
      add("rect", { x: 128, y: 56, width: 62, height: 20, rx: 3, fill: "#111111" });
      add("rect", { x: 128, y: 53, width: 62, height: 20, rx: 3, fill: "#FF4F00" });
      add("rect", { x: 138, y: 61, width: 42, height: 4, fill: "#FFFFFF" });
      // Recessed composer LCD bar + knurled toggle
      add("rect", { x: 18, y: 84, width: 132, height: 15, rx: 3, fill: "#14191D" });
      add("rect", { x: 156, y: 84, width: 28, height: 15, rx: 3, fill: "#14191D" });
      add("rect", { x: 170, y: 86, width: 12, height: 11, rx: 1.5, fill: "#FF4F00" });
    } else if (preset.id === "monochrome") {
      // Pure Swiss Brutalism: 0px radius, 2px solid binary borders, HARD 4px OFFSET SHADOWS, [ON] block switch!
      add("rect", { x: 0, y: 0, width: 200, height: 112, fill: "#FFFFFF" });
      add("rect", { x: 6, y: 6, width: 186, height: 98, fill: "#000000" });
      add("rect", { x: 2, y: 2, width: 186, height: 98, fill: "#FFFFFF", stroke: "#000000", "stroke-width": 2.2 });
      add("rect", { x: 2, y: 2, width: 186, height: 17, fill: "#000000" });
      add("rect", { x: 10, y: 8, width: 62, height: 5, fill: "#FFFFFF" });
      // Binary [ ON ] square block switch
      add("rect", { x: 152, y: 6, width: 28, height: 9, fill: "#FFFFFF" });
      add("rect", { x: 157, y: 9, width: 18, height: 3, fill: "#000000" });
      // Hard offset shadow hero card
      add("rect", { x: 14, y: 29, width: 164, height: 22, fill: "#000000" });
      add("rect", { x: 10, y: 25, width: 164, height: 22, fill: "#FFFFFF", stroke: "#000000", "stroke-width": 2 });
      add("rect", { x: 17, y: 33, width: 92, height: 6, fill: "#000000" });
      // Inverted row + bordered row
      add("rect", { x: 10, y: 55, width: 164, height: 14, fill: "#000000" });
      add("rect", { x: 17, y: 60, width: 16, height: 4, fill: "#FFFFFF" });
      add("rect", { x: 40, y: 60, width: 82, height: 4, fill: "#FFFFFF" });
      add("rect", { x: 10, y: 74, width: 118, height: 18, fill: "#FFFFFF", stroke: "#000000", "stroke-width": 2 });
      add("rect", { x: 136, y: 77, width: 40, height: 18, fill: "#000000" });
      add("rect", { x: 133, y: 74, width: 40, height: 18, fill: "#000000" });
    } else if (preset.id === "linear") {
      // Linear.app Obsidian (#08090A) + recessed sidebar + 1px TOP-LIT GRADIENT BORDERS + indigo glow CTA
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 8, fill: "#08090A" });
      const linBdr = add("linearGradient", { id: gid + "_lb", x1: "0%", y1: "0%", x2: "0%", y2: "100%" }, defs);
      add("stop", { offset: "0%", "stop-color": "#FFFFFF", "stop-opacity": 0.24 }, linBdr);
      add("stop", { offset: "100%", "stop-color": "#FFFFFF", "stop-opacity": 0.04 }, linBdr);
      const linAura = add("radialGradient", { id: gid + "_la" }, defs);
      add("stop", { offset: "0%", "stop-color": "#5E6AD2", "stop-opacity": 0.34 }, linAura);
      add("stop", { offset: "100%", "stop-color": "#5E6AD2", "stop-opacity": 0 }, linAura);
      add("circle", { cx: 126, cy: 14, r: 58, fill: `url(#${gid}_la)` });
      add("rect", { x: 0, y: 0, width: 54, height: 112, fill: "#050607" });
      add("line", { x1: 54, y1: 0, x2: 54, y2: 112, stroke: "#FFFFFF", "stroke-opacity": 0.08, "stroke-width": 1 });
      add("rect", { x: 7, y: 14, width: 40, height: 12, rx: 4, fill: "#5E6AD2", "fill-opacity": 0.22, stroke: "#5E6AD2", "stroke-opacity": 0.45, "stroke-width": 0.7 });
      add("rect", { x: 12, y: 18.5, width: 18, height: 3, rx: 1.5, fill: "#F7F8F8" });
      add("rect", { x: 36, y: 16.5, width: 7, height: 7, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.08, stroke: "#FFFFFF", "stroke-opacity": 0.2, "stroke-width": 0.6 });
      add("rect", { x: 12, y: 34, width: 24, height: 3, rx: 1.5, fill: "#8A8F98", "fill-opacity": 0.55 });
      add("rect", { x: 12, y: 45, width: 26, height: 3, rx: 1.5, fill: "#8A8F98", "fill-opacity": 0.45 });
      // Top-lit 1px gradient bordered cards
      add("rect", { x: 63, y: 14, width: 128, height: 24, rx: 6, fill: "#101114", stroke: `url(#${gid}_lb)`, "stroke-width": 1 });
      add("rect", { x: 71, y: 23, width: 68, height: 4.5, rx: 2, fill: "#F7F8F8" });
      add("rect", { x: 63, y: 44, width: 128, height: 35, rx: 6, fill: "#101114", stroke: `url(#${gid}_lb)`, "stroke-width": 1 });
      add("polyline", { points: "71,69 94,59 120,63 148,51 182,53", fill: "none", stroke: "#818CF8", "stroke-width": 1.6 });
      add("rect", { x: 63, y: 86, width: 92, height: 16, rx: 5, fill: "#101114", stroke: `url(#${gid}_lb)`, "stroke-width": 1 });
      add("rect", { x: 159, y: 86, width: 32, height: 16, rx: 5, fill: "#5E6AD2" });
    } else if (preset.id === "fluent-2") {
      // Win11 Fluent 2: Mica base #F3F3F3 + ICONIC 3px ROUNDED ACCENT PILL on nav + card + focused input!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 7, fill: "#F3F3F3" });
      add("rect", { x: 6, y: 20, width: 42, height: 15, rx: 4, fill: "#FFFFFF", stroke: "#000000", "stroke-opacity": 0.08, "stroke-width": 0.8 });
      // Signature 3px vertical rounded Fluent accent pill!
      add("rect", { x: 8, y: 23.5, width: 3, height: 8, rx: 1.5, fill: "#0067C0" });
      add("rect", { x: 15, y: 26, width: 24, height: 3, rx: 1.5, fill: "#1A1A1A" });
      add("rect", { x: 15, y: 43, width: 24, height: 3, rx: 1.5, fill: "#5C5C5C", "fill-opacity": 0.55 });
      add("rect", { x: 15, y: 55, width: 20, height: 3, rx: 1.5, fill: "#5C5C5C", "fill-opacity": 0.45 });
      // Elevated Win11 Content Sheet
      add("rect", { x: 54, y: 12, width: 144, height: 98, rx: 8, fill: "#FFFFFF", "fill-opacity": 0.86, stroke: "#000000", "stroke-opacity": 0.09, "stroke-width": 1 });
      // Card with 3px vertical Fluent indicator
      add("rect", { x: 63, y: 20, width: 126, height: 22, rx: 5, fill: "#FFFFFF", stroke: "#000000", "stroke-opacity": 0.1, "stroke-width": 0.9 });
      add("rect", { x: 66, y: 25, width: 3, height: 12, rx: 1.5, fill: "#0067C0" });
      add("rect", { x: 75, y: 28, width: 70, height: 4.5, rx: 2, fill: "#1A1A1A" });
      add("polyline", { points: "65,70 92,58 122,62 152,48 184,52", fill: "none", stroke: "#0067C0", "stroke-width": 2, "stroke-linecap": "round" });
      // Focused input with 3px rounded bottom Fluent accent pill!
      add("rect", { x: 63, y: 82, width: 86, height: 19, rx: 4, fill: "#FFFFFF", stroke: "#000000", "stroke-opacity": 0.1, "stroke-width": 0.9 });
      add("rect", { x: 66, y: 98, width: 80, height: 3, rx: 1.5, fill: "#0067C0" });
      add("rect", { x: 154, y: 82, width: 35, height: 19, rx: 4, fill: "#0067C0" });
    } else if (preset.id === "spatial-glass") {
      // Apple visionOS: R26 volumetric glass with bright 1.5px specular rim + FLOATING BOTTOM CAPSULE DOCK!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 14, fill: "#222630" });
      const spOrb = add("radialGradient", { id: gid + "_sp" }, defs);
      add("stop", { offset: "0%", "stop-color": "#FFFFFF", "stop-opacity": 0.34 }, spOrb);
      add("stop", { offset: "100%", "stop-color": "#60A5FA", "stop-opacity": 0 }, spOrb);
      add("circle", { cx: 96, cy: 22, r: 64, fill: `url(#${gid}_sp)` });
      // Squircle volumetric glass window with intense top specular rim
      add("rect", { x: 10, y: 8, width: 180, height: 68, rx: 15, fill: "#FFFFFF", "fill-opacity": 0.14, stroke: "#FFFFFF", "stroke-opacity": 0.48, "stroke-width": 1.2 });
      add("line", { x1: 24, y1: 9.2, x2: 176, y2: 9.2, stroke: "#FFFFFF", "stroke-opacity": 0.8, "stroke-width": 1.1 });
      add("rect", { x: 22, y: 20, width: 72, height: 6, rx: 3, fill: "#FFFFFF" });
      add("rect", { x: 22, y: 32, width: 110, height: 4, rx: 2, fill: "#FFFFFF", "fill-opacity": 0.58 });
      add("polyline", { points: "22,61 56,49 92,55 130,41 174,45", fill: "none", stroke: "#FFFFFF", "stroke-width": 2, "stroke-linecap": "round" });
      // Detached floating 999px visionOS bottom capsule dock!
      add("rect", { x: 26, y: 84, width: 148, height: 20, rx: 10, fill: "#FFFFFF", "fill-opacity": 0.2, stroke: "#FFFFFF", "stroke-opacity": 0.58, "stroke-width": 1.1 });
      add("rect", { x: 31, y: 88, width: 42, height: 12, rx: 6, fill: "#FFFFFF" });
      add("circle", { cx: 90, cy: 94, r: 4, fill: "#FFFFFF", "fill-opacity": 0.48 });
      add("circle", { cx: 116, cy: 94, r: 4, fill: "#FFFFFF", "fill-opacity": 0.48 });
      add("circle", { cx: 152, cy: 94, r: 5.5, fill: "#FFFFFF", "fill-opacity": 0.88 });
    } else if (preset.id === "cad-engineering") {
      // AutoCAD / Rhino 3D Workbench: 20px coordinate crosshair grid + 1px property tree + 4px corner vertices + orange construction tag
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 2, fill: "#1A1D22" });
      for (let gx = 64; gx < 196; gx += 16) add("line", { x1: gx, y1: 4, x2: gx, y2: 90, stroke: "#E2E8F0", "stroke-opacity": 0.08, "stroke-width": 0.7 });
      for (let gy = 16; gy < 90; gy += 16) add("line", { x1: 64, y1: gy, x2: 196, y2: gy, stroke: "#E2E8F0", "stroke-opacity": 0.08, "stroke-width": 0.7 });
      add("rect", { x: 4, y: 4, width: 54, height: 86, rx: 1.5, fill: "#14171C", stroke: "#323842", "stroke-width": 1 });
      add("line", { x1: 12, y1: 14, x2: 12, y2: 74, stroke: "#323842", "stroke-width": 1 });
      add("rect", { x: 16, y: 16, width: 36, height: 9, rx: 1, fill: "#00D2FF", "fill-opacity": 0.22, stroke: "#00D2FF", "stroke-width": 0.9 });
      add("rect", { x: 16, y: 31, width: 32, height: 4, fill: "#8E9AAB", "fill-opacity": 0.65 });
      add("rect", { x: 16, y: 41, width: 28, height: 4, fill: "#8E9AAB", "fill-opacity": 0.5 });
      add("rect", { x: 64, y: 4, width: 132, height: 86, rx: 1.5, fill: "#21252B", "fill-opacity": 0.65, stroke: "#00D2FF", "stroke-width": 1 });
      // 4px x 4px solid CAD corner vertex squares!
      [[62, 2], [194, 2], [62, 88], [194, 88]].forEach(([hx, hy]) => add("rect", { x: hx, y: hy, width: 4, height: 4, fill: "#00D2FF" }));
      add("polyline", { points: "74,72 100,52 132,58 160,34 186,40", fill: "none", stroke: "#00D2FF", "stroke-width": 1.6 });
      add("rect", { x: 4, y: 94, width: 192, height: 14, rx: 1.5, fill: "#14171C", stroke: "#323842", "stroke-width": 1 });
      add("rect", { x: 10, y: 99, width: 58, height: 4, fill: "#00D2FF" });
      add("rect", { x: 148, y: 99, width: 40, height: 4, fill: "#FF9F1C" });
    } else if (preset.id === "scientific-telemetry") {
      // Grafana Observability Console: #111217 canvas + titled panels with #1E2228 header bar + status LEDs
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 3, fill: "#111217" });
      add("rect", { x: 6, y: 6, width: 188, height: 13, rx: 2, fill: "#1E2228", stroke: "#2C3235", "stroke-width": 0.9 });
      add("circle", { cx: 14, cy: 12.5, r: 2.6, fill: "#73BF69" });
      add("rect", { x: 22, y: 10.5, width: 58, height: 4, fill: "#CCCCDC" });
      add("rect", { x: 158, y: 10.5, width: 28, height: 4, fill: "#5794F2" });
      add("rect", { x: 6, y: 24, width: 114, height: 55, rx: 3, fill: "#181B1F", stroke: "#2C3235", "stroke-width": 0.9 });
      add("rect", { x: 6, y: 24, width: 114, height: 12, rx: 2, fill: "#1E2228" });
      add("line", { x1: 6, y1: 36, x2: 120, y2: 36, stroke: "#2C3235", "stroke-width": 0.9 });
      add("circle", { cx: 13, cy: 30, r: 2.2, fill: "#73BF69" });
      add("rect", { x: 19, y: 28.5, width: 42, height: 3, fill: "#8E929B" });
      add("polyline", { points: "12,70 28,58 46,62 64,46 84,52 112,41", fill: "none", stroke: "#73BF69", "stroke-width": 2 });
      add("rect", { x: 126, y: 24, width: 68, height: 55, rx: 3, fill: "#181B1F", stroke: "#2C3235", "stroke-width": 0.9 });
      add("rect", { x: 126, y: 24, width: 68, height: 12, rx: 2, fill: "#1E2228" });
      add("circle", { cx: 133, cy: 30, r: 2.2, fill: "#5794F2" });
      [134, 146, 158, 170, 182].forEach((bx, i) => {
        const bh = [14, 24, 18, 30, 22][i];
        const col = ["#5794F2", "#73BF69", "#FADE2A", "#73BF69", "#F2495C"][i];
        add("rect", { x: bx, y: 74 - bh, width: 7, height: bh, rx: 1, fill: col });
      });
      add("rect", { x: 6, y: 85, width: 188, height: 21, rx: 3, fill: "#181B1F", stroke: "#2C3235", "stroke-width": 0.9 });
      add("rect", { x: 146, y: 89, width: 42, height: 13, rx: 2, fill: "#73BF69" });
    } else if (preset.id === "shadcn-ui") {
      // Vercel/Radix Zinc: #FFFFFF cards, #E4E4E7 uniform 1px borders, DOUBLE FOCUS RING on input!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 7, fill: "#FFFFFF" });
      add("rect", { x: 10, y: 10, width: 180, height: 16, rx: 6, fill: "#F4F4F5", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 13, y: 13, width: 44, height: 10, rx: 4, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 0.9 });
      add("rect", { x: 20, y: 16.5, width: 28, height: 3, rx: 1.5, fill: "#09090B" });
      add("rect", { x: 10, y: 32, width: 86, height: 42, rx: 7, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 104, y: 32, width: 86, height: 42, rx: 7, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 18, y: 41, width: 32, height: 3.5, rx: 1.5, fill: "#71717A" });
      add("rect", { x: 18, y: 50, width: 46, height: 8, rx: 2, fill: "#09090B" });
      add("polyline", { points: "112,64 128,54 146,58 164,44 182,48", fill: "none", stroke: "#09090B", "stroke-width": 1.8 });
      add("rect", { x: 8, y: 79, width: 134, height: 24, rx: 7, fill: "none", stroke: "#18181B", "stroke-width": 1.4 });
      add("rect", { x: 11, y: 82, width: 128, height: 18, rx: 5, fill: "#FFFFFF", stroke: "#E4E4E7", "stroke-width": 1 });
      add("rect", { x: 147, y: 82, width: 43, height: 18, rx: 5, fill: "#18181B" });
    } else if (preset.id === "blueprint") {
      // Prussian-Blue Cyanotype #0B2545 + 10px/50px dual grid + double drafting frame + dashed lines + DWG-14 title block
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 0, fill: "#0B2545" });
      for (let gx = 10; gx < 200; gx += 10) add("line", { x1: gx, y1: 0, x2: gx, y2: 112, stroke: "#FFFFFF", "stroke-opacity": gx % 50 === 0 ? 0.2 : 0.06, "stroke-width": 0.7 });
      for (let gy = 10; gy < 112; gy += 10) add("line", { x1: 0, y1: gy, x2: 200, y2: gy, stroke: "#FFFFFF", "stroke-opacity": gy % 50 === 0 ? 0.2 : 0.06, "stroke-width": 0.7 });
      add("rect", { x: 3, y: 3, width: 194, height: 106, fill: "none", stroke: "#E8F1F8", "stroke-opacity": 0.82, "stroke-width": 1.3 });
      add("rect", { x: 7, y: 7, width: 186, height: 98, fill: "none", stroke: "#64B5F6", "stroke-opacity": 0.55, "stroke-width": 0.8 });
      add("rect", { x: 13, y: 13, width: 174, height: 59, fill: "#081C36", "fill-opacity": 0.76, stroke: "#64B5F6", "stroke-dasharray": "4 2", "stroke-width": 1 });
      add("rect", { x: 19, y: 19, width: 12, height: 10, fill: "none", stroke: "#64B5F6", "stroke-width": 1 });
      add("polyline", { points: "34,58 64,42 98,48 134,28 176,34", fill: "none", stroke: "#E8F1F8", "stroke-width": 1.5 });
      add("rect", { x: 13, y: 78, width: 174, height: 21, fill: "#081C36", stroke: "#64B5F6", "stroke-width": 1 });
      add("line", { x1: 108, y1: 78, x2: 108, y2: 99, stroke: "#64B5F6", "stroke-width": 1 });
      add("rect", { x: 20, y: 86, width: 54, height: 4, fill: "#E8F1F8" });
      add("rect", { x: 116, y: 86, width: 62, height: 4, fill: "#64B5F6" });
    } else if (preset.id === "aurora-gradient") {
      // D15 Aurora Gradient: #06070B obsidian + Emerald/Violet/Magenta/Cyan nebula mesh + 1px iridescent masked borders!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 10, fill: "#06070B" });
      const lg = add("linearGradient", { id: gid, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, defs);
      add("stop", { offset: "0%", "stop-color": "#10B981" }, lg);
      add("stop", { offset: "35%", "stop-color": "#06B6D4" }, lg);
      add("stop", { offset: "70%", "stop-color": "#8B5CF6" }, lg);
      add("stop", { offset: "100%", "stop-color": "#EC4899" }, lg);
      add("ellipse", { cx: 34, cy: 14, rx: 72, ry: 40, fill: "#10B981", "fill-opacity": 0.44 });
      add("ellipse", { cx: 162, cy: 22, rx: 72, ry: 42, fill: "#8B5CF6", "fill-opacity": 0.56 });
      add("ellipse", { cx: 118, cy: 96, rx: 68, ry: 34, fill: "#EC4899", "fill-opacity": 0.42 });
      add("rect", { x: 12, y: 12, width: 176, height: 14, rx: 7, fill: "#0C0E16", "fill-opacity": 0.88, stroke: `url(#${gid})`, "stroke-width": 1 });
      add("rect", { x: 16, y: 15, width: 44, height: 8, rx: 4, fill: `url(#${gid})` });
      add("rect", { x: 12, y: 32, width: 176, height: 44, rx: 10, fill: "#0C0E16", "fill-opacity": 0.86, stroke: `url(#${gid})`, "stroke-width": 1 });
      add("polyline", { points: "22,64 54,52 92,58 132,42 178,46", fill: "none", stroke: `url(#${gid})`, "stroke-width": 2.2, "stroke-linecap": "round" });
      add("rect", { x: 12, y: 82, width: 132, height: 18, rx: 9, fill: "#0C0E16", "fill-opacity": 0.88, stroke: `url(#${gid})`, "stroke-width": 0.9 });
      add("rect", { x: 150, y: 82, width: 38, height: 18, rx: 9, fill: `url(#${gid})` });
    } else {
      // D16 iOS Style (Apple HIG): #F2F2F7 grouped sheet + 36x5 centered grabber + segmented pill + green iOS toggle + blue sparkline!
      add("rect", { x: 0, y: 0, width: 200, height: 112, rx: 12, fill: "#F2F2F7" });
      add("rect", { x: 84, y: 5, width: 32, height: 4, rx: 2, fill: "#3C3C43", "fill-opacity": 0.28 });
      add("rect", { x: 12, y: 14, width: 176, height: 16, rx: 8, fill: "#767680", "fill-opacity": 0.14 });
      add("rect", { x: 14.5, y: 16.5, width: 56, height: 11, rx: 5.5, fill: "#FFFFFF" });
      add("rect", { x: 26, y: 20.5, width: 32, height: 3, rx: 1.5, fill: "#000000" });
      add("rect", { x: 86, y: 20.5, width: 32, height: 3, rx: 1.5, fill: "#8E8E93" });
      add("rect", { x: 12, y: 36, width: 176, height: 46, rx: 10, fill: "#FFFFFF" });
      add("rect", { x: 22, y: 45, width: 58, height: 4.5, rx: 2, fill: "#000000" });
      add("rect", { x: 148, y: 41, width: 30, height: 16, rx: 8, fill: "#34C759" });
      add("circle", { cx: 170, cy: 49, r: 6.5, fill: "#FFFFFF" });
      add("line", { x1: 22, y1: 61, x2: 188, y2: 61, stroke: "#3C3C43", "stroke-opacity": 0.2, "stroke-width": 0.8 });
      add("polyline", { points: "22,76 58,68 96,72 138,65 178,68", fill: "none", stroke: "#007AFF", "stroke-width": 2, "stroke-linecap": "round" });
      add("rect", { x: 12, y: 88, width: 114, height: 16, rx: 8, fill: "#007AFF", "fill-opacity": 0.13 });
      add("rect", { x: 24, y: 94.5, width: 52, height: 3.5, rx: 1.5, fill: "#007AFF" });
      add("rect", { x: 132, y: 88, width: 56, height: 16, rx: 8, fill: "#007AFF" });
      add("rect", { x: 144, y: 94.5, width: 32, height: 3.5, rx: 1.5, fill: "#FFFFFF" });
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
