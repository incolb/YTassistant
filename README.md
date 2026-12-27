# YT Assistant v5.0

YouTube uchun yangi avlod AI yordamchi (**UZ / RU / EN**) — tubdan qayta ishlangan **15 ta noyob arxitekturaviy UI/UX uslubi**, **Qo'shiq studiyasi** va **Chuqur Tahlil**:

## v5.0 dagi tub yangiliklar
- **15 ta haqiqiy arxitekturaviy UI/UX uslubi (`D01`–`D15`, DiagnoComp standarti)** — shunchaki rang almashtirish emas, har bir uslubning o'z tuzilmasi, navigatsiyasi, materiali va interaktiv fizikasi:
  - `D01 Glassmorphism` (muzlagan shisha refraksiyasi + kursor nuri), `D02 Modern Minimalism` (Georgia serif + ramkasiz jurnal), `D03 Soft UI / Neumorphism` (bosilganda ichkariga kiradigan keramik relyef), `D04 Bento Grid` (asimmetrik mozaika to'ri + yorqin mint hero), `D05 Futuristic HUD / FUI` (45° qirqilgan kokpit + burchak nishonlari + yuqori telemetry tasmasi), `D06 Industrial UI` (qirrali po'lat korpus + yashil LED), `D07 Monochrome UI` (invert oq sarlavha + 0px Shveytsariya brutalizmi), `D08 Linear Style` (chuqur xrom + nozik 1-ustunli chiziqlar), `D09 Fluent Design 2` (Windows 11 Mica + Reveal + Light/Dark), `D10 Spatial Glass` (Apple visionOS pastki suzuvchi kapsula navigatsiya), `D11 CAD Engineering` (pastki breadcrumb + daraxt chizig'i + o'tkir R2), `D12 Scientific Telemetry` (Grafana sparkline + chizg'ichli timeline), `D13 shadcn/ui Style` (tiniq zinc bloklar), `D14 Blueprint UI` (Prussiya ko'ki ikki masshtabli chizma to'ri + pastki shtamp + raqamli calloutlar), `D15 Aurora Gradient` (Shimoliy yog'du + 2-qatlamli nurli qirralar).
- **1-bosishda Uslublar Studiyasi (`🎨`) va to'liq kenglikdagi Galereya:** Oldingi qirqilib qoladigan sozlamalar o'rniga 100% kenglikdagi zamonaviy galereya, har bir uslubning o'z arxitekturaviy SVG miniatyurasi, jonli **Preview → Qo'llash / Bekor qilish / Standart**, `effects: auto | reduced` va `motion: system | reduced`.
- **Zamonaviy Q&A studiyasi va Yagona AI Composer:** 9 ta zerikarli quti o'rniga **Video / Qo'shiq Hero kartasi** (pulsatsiyalanuvchi ekvalayzer), 2-ustunli raqamlangan prompt to'ri (`01–04`), gorizontal shablonlar qatori va **yagona ixcham AI Composer** (`Rejim ▾`, mini model tanlovi, Qidiruv, Kadr, Qirqim, Ovoz, `⋯` menyu).
- **Qo'shiqlar va subtitrsiz videolar (Lyrics Studio):**
  - Avtomatik qo'shiq/konsert detektori + **tahrirlanadigan LRCLIB qidiruv qatori** (`Ijrochi - Qo'shiq`, 0 token) + **Gemini Audio/Video AI subtitr** (`[Verse]`/`[Chorus]`, **ikki tilli `Original + Tarjima` rejimi**, uzun videolarda avto-davom).
  - Video ustida **Karaoke** va ikki tilli subtitr + so'z bosib tarjima/talaffuz + **`.LRC` / `.SRT` eksport**.
- **Chuqur Tahlil (`Tahlil` tabi):**
  - **Qo'shiq tahlili** (metafora, sleng, tuzilma, so'zma-so'z + badiiy tarjima), **Chuqur video tahlili** va **Baho kartasi** (4 ta metrika kartochkasi).
- **Interaktiv Mini-Timeline va Keng Panel:** Hover vaqt/bob tooltipi, SponsorBlock segmentlari, bookmarklar, `>= 680px` **Split-View**, **`Alt+K` Buyruqlar palitrasi**, Region Crop, ovozli savol/TTS, Kutubxona va Cross-Video solishtirish.
- **Plugindan chiqmasdan yangilash:** `version.json` + Tampermonkey `@updateURL` / `@downloadURL`.

## O'rnatish (Yandex, Chrome, Edge, Brave, Opera)

### 1-usul: Tampermonkey (bepul, doimiy aktiv + 1-bosishda yangilanish)
1. Brauzer do'konidan **Tampermonkey** o'rnating va `browser://extensions` → **Tampermonkey → Сведения / Details** da **«Разрешить пользовательские скрипты»** (va **Режим разработчика**) yoqing.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) havolasini oching (yoki Tampermonkey → Dashboard → Utilities → **Install from URL**).
3. YouTube'da `F5` bosing → pastki o'ng burchak tugmasi, `Alt + Y` (panel) yoki `Alt + K` (buyruqlar palitrasi).
4. Yangi versiya chiqqanda panel ichidagi **`v5.0.0`** belgisini yoki **Sozlamalar → Yangilanish** bo'limini bosing.

### 2-usul: Kengaytma (`.zip`)
- Eng so'nggi arxiv: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)
