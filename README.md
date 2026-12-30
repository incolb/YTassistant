# YT Assistant v8.5.0 — Browser-Wide AI Supervisor, Pro Loop & Shadowing Studio

YouTube va **butun brauzer** uchun modulli AI nazoratchi (**UZ / RU / EN**) — **100% bepul Smart Brain Engine (Gemini 4 + NVIDIA NIM / Groq / OpenRouter / Ollama)**, **Shadowing til o'rganish studiyasi**, **Pro Loop Studio**, **Subtitr Studiyasi**, **Universal ekran Auto-Fit**, **Chrome Side Panel Command Center**, **Backend Kernel v2.3.0** va **16 ta fizik UI/UX arxitekturasi (`D01`–`D16`)**.

---

## Asosiy imkoniyatlar (`v8.0` → `v8.5`)

### 1. Shadowing Til O'rganish Studiyasi (`Alt+S` · `v8.5`)
- **Subtitr + Loop integratsiyasi:** Video subtitrlarini tabiiy gapirish iboralariga ajratib, har bir ibora bo'yicha **`Tinglash` → `Takrorlash pauzasi` (Avto / `1.5s` / `2.5s` / `4s`) → `Qaytarish` (`1× / 2× / 3× / ∞`) → `Avto-keyingi`** siklini boshqaradi.
- **Suzuvchi murabbiy kartasi (`#yta-shadow`):** Video ustida asl matn (so'zga bosib AI lug'at) + tarjima, jonli audio to'lqin va taymer chizig'i, `⏮ / ↺ / ⏯ / ⏭` va mashq tezligi (`0.75× / 0.85× / 1×`).
- **Tezkor kirish:** `Alt+S` tugmasi, Loop Studio'dagi **Shadow** yorlig'i yoki video ustidagi subtitr kapsulasidagi mikrofon tugmasi orqali.

### 2. Universal Screen Auto-Fit + Pro Loop Studio (`Alt+R` / `Alt+L` / `Alt+Shift+L`)
- **Har qanday monitor va DPI ga mos panel:** Kichik noutbuk, 24"–34" QHD/4K yoki portret ekranda `#yta-panel` ekrandan chiqib ketmaydi; sarlavhadan surish, 4 chetdan resize va **`⊡`** (Ekranga moslash) tugmasi mavjud.
- **Pro Loop Studio (`#yta-looppop`):** O'lchami erkin o'zgaruvchi, suriluvchi, keng oynada (`>=540px`) 2-ustunli oyna; **5 ta yorliq** (`Hammasi / A–B / Treklar / Shadow / Saqlangan`), bob chiziqli interaktiv `A–B` slayder, konsert treklari qidiruvi, `⏮/⏭`, `−5/−1/+1/+5s`, `B−3s`, nomlab saqlash, mashq tezligi (`0.5×–1.5×`) va pauza (`0s–3s`).

### 3. 16 ta Mavzuga Uyg'unlashgan Vizual Tizim (`D01`–`D16`)
- Barcha 16 ta arxitekturaviy mavzu (`Glassmorphism`, `Modern Minimalism`, `Neumorphism`, `Bento`, `Futuristic HUD`, `Industrial`, `Monochrome`, `Linear`, `Fluent 2`, `Spatial Glass`, `CAD`, `Telemetry`, `Shadcn`, `Blueprint`, `Aurora`, `iOS HIG`) nafaqat asosiy panelda, balki **Loop Studio**, **Subtitr kapsulasi (`#yta-capbar`)**, **Shadowing kartasi (`#yta-shadow`)** va **So'z lug'ati (`#yta-wpop`)** da ham yorug' va to'q rejimlarda to'liq moslashadi.

### 4. 100% Bepul Smart Brain Engine & Tezkor AI Streaming
- **`gemini-4-hydrogen` standart** + zaxira Gemini modellari + **Multi-Provider Bepul Havza** (**NVIDIA NIM**, **Groq**, **OpenRouter Free**, lokal **Ollama**).
- Qotmaydigan timeout/fallback (`MAX_THINK_SILENCE_MS`, `FIRST_BYTE_MS`, `TOTAL_ASK_DEADLINE_MS`), `<think>` oqim tozalagichi, 429/TPM avtomatik tiklash va har javob ostida **Chuqurroq / Qisqaroq / Jadval qil / Boshqa modelda** tugmalari.

### 5. Subtitr Studiyasi (`Alt+C`) & To'liq Zaxira Nusxa (`Backup v2`)
- **Subtitr Studiyasi:** 2-qatorli subtitr, video ustidagi yarimshaffof til kapsulasi (`#yta-capbar`), AI subtitr yaratish, LRCLIB sinxron qo'shiq matni, `.LRC`/`.SRT` eksport.
- **To'liq Zaxira Nusxa (JSON):** Sozlamalar, saqlangan looplar, belgilar va kutubxonani **API kalitlarisiz** eksport qilish va **Birlashtirish (`Merge`) / Almashtirish (`Replace`)** rejimida import qilish (ham YouTube paneli sozlamalarida, ham `options.html` da).

### 6. Butun Brauzer Bo'ylab AI Nazoratchi (`Browser-Wide Supervisor`)
- **Chrome Side Panel Command Center:** Istalgan saytda Sahifa AI, barcha tablar nazorati, dublikatlarni 1-bosishda yopish, **2–5 ta tabni AI bilan taqqoslash** va domen siyosati (`Policy Guard`).
- **Context Menu AI & Universal HTML5 Video Speed:** Istalgan saytda o'ng tugma AI menyusi va Shadow-DOM ichidagi video tezlik + `∞` / `A–B` loop pulti (`src/adapters/universal-speed.js`).

Batafsil arxitektura: [ARCHITECTURE.md](ARCHITECTURE.md).

---

## O'rnatish (Chrome, Yandex, Edge, Brave, Opera)

### 1-usul: Kengaytma (Tavsiya etiladi — barcha brauzer-keng nazorat imkoniyatlari)
1. Eng so'nggi arxivni yuklab oling va oching: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)
2. Brauzerda `chrome://extensions` (Yandex'da `browser://extensions`, Edge'da `edge://extensions`) ni oching.
3. **Developer mode** (**Режим разработчика**) ni yoqing → **Load unpacked** (**Загрузить распакованное расширение**) → ochilgan papkani tanlang.
4. Brauzer panelidagi **YT Assistant** ikonkasini bosing → **Yon Panel Command Center** ochiladi. **⚙** tugmasi orqali **Gemini API kalit** (va ixtiyoriy bepul **NVIDIA NIM / Groq / OpenRouter / Ollama** zaxira) ni kiriting.

### 2-usul: Tampermonkey (Faqat YouTube, 1-bosishda avto-yangilanish)
1. **Tampermonkey** o'rnating va **Allow User Scripts / Разрешить пользовательские скрипты** ni yoqing.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) ni o'rnating.

---

## Ishlab chiquvchilar uchun yig'ish va testlar

Windows PowerShell 5.1 (Python 3.11 + Chrome, `node`/`npm` talab qilinmaydi):
```powershell
python build.py; if ($LASTEXITCODE -eq 0) { python tests/run_tests.py }
```
Avtomatik Chrome V8 tekshiruvi quyidagilarni o'z ichiga oladi:
- `tests/bg-kernel.test.html` — Backend Kernel `v2.3.0` (`21/21`)
- `tests/controls.test.html` — YouTube HUD, Auto-Fit, Subtitle, Loop Studio, Shadowing, 16-mavzu kontrasti va Backup v2 (`22/22`)
- `tests/ui-suites.test.html` — Backup/Shadowing unit testlari, Side Panel va Options integratsiyasi (`8/8`)
- Userscript E2E smoke + Universal HTML5 Video Speed & Loop E2E smoke + barcha `22` ta JS fayl V8 sintaksis tekshiruvi.
