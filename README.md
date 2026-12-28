# YT Assistant v7.2.0

YouTube va brauzer uchun yangi avlod modulli AI nazoratchi (**UZ / RU / EN**) — **Backend Kernel v2.1**, **Limitlarga chidamli aqlli chatbot**, **16 ta fizik UI/UX arxitekturasi (`D01`–`D16`)**, **Qo'shiq studiyasi** va **Chuqur tahlil**.

## v7.2.0 dagi asosiy yangiliklar

### 1. Aqlli Chatbot va Limitlarga chidamli AI Gateway v2.1
- **6 ta alohida bepul kvotali model zanjiri:** `gemini-3.8-flash` → `gemini-3.6-flash` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-2.5-flash` → `gemini-2.5-flash-lite` + **Auto-Discovery Spillover** (barcha asosiy modellar 429 bersa, hisobingizdagi boshqa mavjud modellarga, jumladan `gemma-3-*` ga avtomatik o'tadi).
- **Free-Tier Google Search 429 himoyasi:** Bepul tarifda `google_search` rad etilsa, modelni bloklamasdan qidiruvsiz qayta urinadi.
- **TPM / katta kontekst tiklash:** Daqiqalik token limitiga tegilganda kontekstni avtomatik siqib darhol qayta yuboradi; `MAX_TOKENS` bo'sh javoblarni avtomatik tiklaydi.
- **Savol niyatini aniqlash (`Intent Router`):** Savol tahliliy, kod/ro'yxat ajratish, vizual kadr, aniq daqiqa yoki umumiy sharh ekanini aniqlab, ko'p-signalli `BM25 + ibora + raqam` qidiruvi, aqlli kadr biriktirish va ixcham chat tarixi bilan **3–6x kamroq token** sarflaydi.
- **1-bosishda bepul zaxira provayderlar (`options.html`):** **Groq (bepul, tez)**, **OpenRouter (bepul)**, **Ollama (lokal, limitsiz)** va **Limit blokini tozalash**.

### 2. Modulli Backend Kernel v2.1 (Butun brauzer bo'ylab nazoratchi poydevori)
- **11 ta ajratilgan yadro moduli** (`YT-Assistant/src/bg/00..10`): `Kernel` / `EventBus` / kalit yashiruvchi Logger, atomar tranzaksiyali `StorageEngine` (`local` + `session` + sxema migratsiyasi), `PolicyEngine` (domen qoidalari va bank/avtorizatsiya himoyasi), MV3 `Scheduler` (`chrome.alarms`), brauzer-keng `Tab Supervisor` (Site Adapter Registry + ko'p-tab kontekst), `Resilient HTTP` (Circuit Breaker + Deduplication + null-body xavfsiz SSE), `Multi-Provider AI Gateway` va `v2 RPC` + `v1` mos Router.
- Batafsil arxitektura: [ARCHITECTURE.md](ARCHITECTURE.md).

### 3. 16 ta Modulli Fizik UI/UX Arxitekturasi (`D01`–`D16`, Dark + Light)
- **Yangi `D16 iOS Style` (Apple HIG):** `systemGroupedBackground`, guruhli kartalar, 36×5px sheet tutqichi, prujinali iOS kalitlar va shisha sarlavha.
- **rAF Pointer-Tracking yorug'lik dvigateli:** `D01 Glassmorphism`, `D08 Linear`, `D09 Fluent 2`, `D10 Spatial Glass (visionOS)`, `D15 Aurora Gradient`.
- **Chap yon panelli va muhandislik uslublar:** `D02 Modern Minimalism`, `D03 Soft UI / Neumorphism`, `D04 Bento Grid`, `D05 Futuristic HUD`, `D06 Industrial UI`, `D07 Brutalist Monochrome`, `D11 CAD Engineering`, `D12 Scientific Telemetry (Grafana)`, `D13 shadcn/ui`, `D14 Blueprint UI`.
- **Qo'shiqlar studiyasi va Tahlil:** LRCLIB (0 token) + Gemini Audio/Video AI subtitr + Karaoke + `.LRC`/`.SRT` eksport + Genius-uslubidagi chuqur tahlil + SponsorBlock.

---

## O'rnatish (Chrome, Yandex, Edge, Brave, Opera)

### 1-usul: Kengaytma (Tavsiya etiladi — barcha brauzer-keng nazorat imkoniyatlari)
1. Eng so'nggi arxivni yuklab oling va oching: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)
2. Brauzerda `chrome://extensions` (Yandex'da `browser://extensions`, Edge'da `edge://extensions`) ni oching.
3. **Developer mode** (**Режим разработчика**) ni yoqing → **Load unpacked** (**Загрузить распакованное расширение**) → ochilgan papkani tanlang.
4. Kengaytma ikonkasini bosib `options.html` da **Gemini API kalit** (va ixtiyoriy bepul **Groq** zaxira) hamda kerakli brauzer-keng ruxsatlarni yoqing.

### 2-usul: Tampermonkey (Faqat YouTube, 1-bosishda avto-yangilanish)
1. Brauzer do'konidan **Tampermonkey** o'rnating va `browser://extensions` → **Tampermonkey → Details / Сведения** da **Allow User Scripts / Разрешить пользовательские скрипты** ni yoqing.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) havolasini oching (yoki Tampermonkey → Dashboard → Utilities → **Install from URL**).
3. YouTube'da `F5` bosing → pastki o'ng burchak tugmasi, `Alt + Y` (panel) yoki `Alt + K` (buyruqlar palitrasi).

## Ishlab chiquvchilar uchun tekshiruv
```bash
python build.py
python tests/run_tests.py
```
