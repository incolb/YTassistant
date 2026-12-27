# YT Assistant v6.0

YouTube uchun yangi avlod AI yordamchi (**UZ / RU / EN**) — **15 ta haqiqiy turlicha arxitekturaviy UI/UX topologiyasi**, **Jonli Uslublar Studiyasi**, **Qo'shiq studiyasi** va **Chuqur Tahlil**:

## v6.0 dagi asosiy yangiliklar
- **15 ta HAQIQIY turlicha arxitekturaviy UI/UX tizimi (`D01`–`D15`, DiagnoComp standarti)** — shunchaki rang almashtirish emas, har bir uslub butun ilova topologiyasi, navigatsiyasi, materiali va komponent anatomiyasini o'zgartiradi:
  - **4 ta noyob chap yon panelli (Left-Rail) arxitektura:**
    - `D05 Futuristic HUD / FUI` — `58px` chap taktik mikro-rel (`SUM / ANL / Q&A / TXT`), yuqori kokpit telemetry tasmasi, 45° kesilgan poligonlar va nishon qavslari.
    - `D08 Linear Style` — `124px` chuqur obsidian chap menyu (`1–4` klaviatura indikatorlari), 1px nozik ajratgichlar va tekis qatorlar.
    - `D09 Fluent Design 2` — Windows 11 chap `NavigationView` (`3px` vertikal aksent indikatori) + ko'tarilgan yumaloq Mica kontent varag'i (Light/Dark).
    - `D11 CAD Engineering` — chap iyerarxik komponent daraxti (`├─`), o'tkir `R2` inspektor ramkalari va pastki CAD breadcrumb yo'li.
  - **11 ta boshqa mustaqil fazoviy arxitektura:**
    - `D01 Glassmorphism` (ajralgan suzuvchi muzlagan shisha orollar + kursor refraksiyasi), `D02 Modern Minimalism` (ramkasiz Georgia Serif jurnal + chiziqli yozish satri), `D03 Soft UI / Neumorphism` (0 chegarali 3D keramik relyef + botiq ariqlar), `D04 Bento Grid` (2-qatorli tik Mint `01` mozaika kartasi + ustma-ust `02/03` + keng `04`), `D06 Industrial UI` (4 vintli po'lat korpus + 2 LED SCADA tasmasi + mexanik tugmalar), `D07 Monochrome UI` (invert oq plakat sarlavha + `0px` Shveytsariya brutalizmi), `D10 Spatial Glass` (Apple visionOS pastki suzuvchi kapsula navigatsiya), `D12 Scientific Telemetry` (Grafana sparkline + chizg'ichli timeline + rangli sarlavhali panellar), `D13 shadcn/ui Style` (tiniq Zinc bloklar), `D14 Blueprint UI` (Prussiya ko'ki ikki to'rli chizma + aylana calloutlar `①──` + 3-katakli shtamp), `D15 Aurora Gradient` (Shimoliy yog'du + 2-qatlamli kamalak hoshiyalar).
- **Jonli Uslublar Studiyasi (`🎨`):** Asosiy oynani berkitmasdan turib pastki ixcham suzuvchi panelda `◀ / ▶` yoki `D01–D15` tugmalari bilan barcha 15 arxitekturani real vaqtda almashtirib ko'rish + `Qo'llash / Bekor / Standart / Galereya`.
- **To'liq kenglikdagi 15-uslub Galereyasi:** Kesilmaydigan to'liq nomlar, har uslubning o'z arxitekturaviy SVG miniatyurasi va `Jonli ko'rish` tugmasi.
- **Qo'shiqlar studiyasi va Tahlil:** Tahrirlanadigan LRCLIB qidiruv (0 token) + ikki tilli (`Original + Tarjima`) Gemini Audio/Video AI subtitr + Karaoke + `.LRC`/`.SRT` eksport + Genius-uslubidagi chuqur tahlil.
- **Plugindan chiqmasdan yangilash:** `version.json` + Tampermonkey `@updateURL` / `@downloadURL`.

## O'rnatish (Yandex, Chrome, Edge, Brave, Opera)

### 1-usul: Tampermonkey (bepul, doimiy aktiv + 1-bosishda yangilanish)
1. Brauzer do'konidan **Tampermonkey** o'rnating va `browser://extensions` → **Tampermonkey → Сведения / Details** da **«Разрешить пользовательские скрипты»** (va **Режим разработчика**) yoqing.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) havolasini oching (yoki Tampermonkey → Dashboard → Utilities → **Install from URL**).
3. YouTube'da `F5` bosing → pastki o'ng burchak tugmasi, `Alt + Y` (panel) yoki `Alt + K` (buyruqlar palitrasi).
4. Yangi versiya chiqqanda panel ichidagi **`v6.0.0`** belgisini yoki **Sozlamalar → Yangilanish** bo'limini bosing.

### 2-usul: Kengaytma (`.zip`)
- Eng so'nggi arxiv: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)
