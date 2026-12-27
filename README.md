# YT Assistant v4.0

YouTube uchun professional AI yordamchi (**UZ / RU / EN**):
- **15 ta tanlanadigan UI/UX uslubi (`D01`–`D15`, DiagnoComp standarti)** — Glassmorphism, Modern Minimalism, Soft UI / Neumorphism, Bento Grid, Futuristic HUD / FUI, Industrial UI, Monochrome UI, Linear Style, Fluent Design 2, Spatial Glass, CAD Engineering, Scientific Telemetry, shadcn/ui Style, Blueprint UI, Aurora Gradient.
  - Vizual miniatyurali **Uslub Galereyasi** (`Sozlamalar → Interfeys → Ko'rinish uslubi`), jonli **Preview → Qo'llash / Bekor qilish / Standart**, `effects: auto | reduced` va `motion: system | reduced`.
- **Qo'shiqlar va subtitrsiz videolar (Lyrics Studio):**
  - Avtomatik qo'shiq detektori + **LRCLIB** bepul sinxron matn (0 token) + **Gemini Audio/Video** AI subtitr (`[Verse]`/`[Chorus]` + uzun videolarda avto-davom).
  - Video ustida **Karaoke** va ikki tilli subtitr + so'z bosib tarjima/talaffuz + **`.LRC` / `.SRT` eksport**.
- **Chuqur Tahlil (`Tahlil` tabi):**
  - **🎵 Qo'shiq tahlili** (Genius uslubida metafora, sleng, tuzilma, so'zma-so'z + badiiy tarjima), **Chuqur video tahlili** (ritorika/xolislik/audio-vizual) va **Baho kartasi** (metrika kartochkalari).
- **Zamonaviy UX:** Interaktiv **Mini-Timeline** (boblar + SponsorBlock + belgilar), keng panelda **Split-View** (`>= 680px`), **`Alt+K` Buyruqlar palitrasi**, ekran qirqimi (Region Crop), ovozli savol/TTS, tezkor model almashtirgich, Kutubxona va Cross-Video solishtirish.
- **Plugindan chiqmasdan yangilash:** `version.json` + Tampermonkey `@updateURL` / `@downloadURL`.

## O'rnatish (Yandex, Chrome, Edge, Brave, Opera)

### 1-usul: Tampermonkey (bepul, doimiy aktiv + avto-update)
1. Brauzer do'konidan **Tampermonkey** o'rnating va `browser://extensions` → **Tampermonkey → Сведения / Details** da **«Разрешить пользовательские скрипты»** (va **Режим разработчика**) yoqing.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) havolasini oching (yoki Tampermonkey → Dashboard → Utilities → **Install from URL**).
3. YouTube'da `F5` bosing → pastki o'ng burchak tugmasi, `Alt + Y` (panel) yoki `Alt + K` (buyruqlar palitrasi).

### 2-usul: Kengaytma (`.zip`)
- Eng so'nggi arxiv: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)
