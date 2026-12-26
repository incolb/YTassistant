# YT Assistant v3.0

YouTube uchun professional AI yordamchi (**UZ / RU / EN**):
- **Xulosa, Boblar, Fakt-chek va Konspekt (Study)** rejimlari
- **Subtitrsiz videolarga AI subtitr** (Gemini video+audio orqali `[mm:ss]` subtitr yaratish + video ustida jonli ko'rsatish)
- **Tezkor model almashtirgich va token hisoblagichi** (panel ichida Gemini / Groq / Ollama tanlash)
- **Shaxsiy prompt shablonlari va AI uslubi** (1-bosish tayyor tugmalar)
- **Video qirqimi (Region Crop)** — kod, formula va slaydlarni aniq qirqib AI'ga ko'rsatish
- **Vaqt belgili eslatmalar (Bookmarks) va Kutubxona** — barcha videolar bo'yicha qidiruv va Obsidian/Notion `.md` eksport
- **Cross-Video Solishtirish** — 3 tagacha videoni Pin qilib o'zaro solishtirish
- **Interaktiv subtitr tarjimasi** — video ustidagi subtitrda istalgan so'zni bosib kontekstli tarjima va talaffuz
- **Ovozli savol (Mikrofon) va TTS** — javobni ovozda eshitish (avto pauza/davom)
- **SponsorBlock** — homiy reklamalari va kirish qismlarini timeline'da ko'rsatish hamda avto-o'tkazish
- **Plugindan chiqmasdan yangilash** (`version.json` + Tampermonkey `@updateURL`)

## O'rnatish (Yandex, Chrome, Edge, Brave, Opera)

### 1-usul: Tampermonkey (bepul, doimiy aktiv + avto-update)
1. Brauzer do'konidan **Tampermonkey** o'rnating va `browser://extensions` → **Tampermonkey → Сведения / Details** da **«Разрешить пользовательские скрипты»** (va tepada **Режим разработчика**) yoqing.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) havolasini oching (yoki Tampermonkey → Dashboard → Utilities → **Install from URL**).
3. YouTube'ga kiring (`F5`) → pastki o'ng burchakdagi tugmani bosing yoki `Alt + Y`.

### 2-usul: Kengaytma (`.zip`)
- Eng so'nggi arxiv: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)

## Yangi versiya chiqarish
1. `YT-Assistant/manifest.json` dagi `version` ni oshiring.
2. `python build.py` ni ishga tushiring.
3. `git add . && git commit -m "vX.Y.Z" && git push`
