# YT Assistant v10.2.0 — Headphone Audio Optimizer, Browser-Wide AI Supervisor & Study Studio

YouTube va **butun brauzer** uchun modulli AI + **Windows Naushnik Ovoz Optimizatsiyasi** (**UZ / RU / EN**) — **3-bo'limli Audio Konsol + Jonli FFT/RMS Tahlil & Avto-Master**, **10 ta doimiy naushnik rejimi + 8-polosali EQ / Stereo / Mono Fix / Crossfeed**, **Shadowing 2.0 + SM-2 Lug'at/Anki**, **AI Auto-Dubbing + Bilingual PiP**, **Interaktiv SVG Mind-Map + Heatmap + CSP-safe PDF**, **100% bepul Smart Brain Engine**, **16-mavzuli Side Panel (UZ/RU/EN)** va **GitHub Gist Cloud Sync (avto-sinxronlash bilan)**.

---

## Yangi va Asosiy imkoniyatlar (`v9.0` → `v10.2`)

### 0. Katta burilish: Windows Naushniklar uchun Aqlli Ovoz Optimizatsiyasi (`Ovoz` tabi · `v10.0–v10.2`)
- **Panelda 3-bo'limli ozoda «Ovoz» konsoli (`Tavsiya` / `Rejimlar` / `Pro EQ`):** API kalit va subtitrsiz ham bir zumda ishlaydi — HiDPI **20-ustunli logarifmik spektr vizualizatori**, GPU **L/R quloq balansi indikatorlari**, parallel true dry/wet **A/B Taqqoslash (`Asl` ↔ `Optimizatsiya`)**, **ON/OFF** va barcha 3 bo'limda ko'rinadigan ixcham **`Saqlash: Doimiy / Kanal / 1 video`** paneli.
- **O'ynayotgan videoni jonli FFT/RMS tahlil qilish:** 1.4 soniyada ovoz balandligiga kompensatsiyalangan Float32 FFT chastota spektri, energetik RMS/Peak dB, dinamik diapazon va chap/o'ng quloq balansini o'lchab aniq kamchiliklarni topadi (*past ovoz, xona bo'g'iqligi, past chastotali g'uvillash, zaif nutq, keskin chiyillash, mikrofon shivirlashi, 1-quloq balans buzilishi*).
- **Video uchun maxsus 1-bosishli tavsiya setlari:** Aynan shu video nuqsonlari asosida sintez qilingan **Avto-Master** hamda janrga mos eng kuchli setlar:
  - *Podkast / Ma'ruza:* Muallif ovozini kuchaytirish, shovqin va g'uvillashni kesish, sifatsiz mikrofonni tiklash, baland noaniq tovushni yumshatish, 1-quloq Mono tuzatish (1-kanalli mono videolarda chap-quloq muammosisiz).
  - *Qo'shiq / Konsert:* Chuqur Bass kuchaytirish, Vokal fokus, Instrumental 3D keng sahna, Tungi naushnik.
- **10 ta doimiy naushnik rejimi + Pro 8-polosali sozlama:** **Doimiy saqlash (Global)**, **Kanal bo'yicha eslab qolish** yoki **1 video** (3-qavatli Zero-Loss Persistence bilan yangilanishdan keyin ham saqlanadi), 8-polosali Mastering EQ (`60Hz–13kHz`), HPF/LPF filtrlar (`20–220 Hz` / `3.5–20 kHz`), Stereo Width (`0% Mono – 150% 3D`), Crossfeed va Broadcast/Tungi/Limiter dinamikasi.

### 1. Shadowing 2.0 + Shaxsiy SM-2 Lug'at & Anki Studiyasi (`Alt+S`)
- **Mikrofon yozuvi va talaffuz bahosi:** Shadowing kartasida (`#yta-shadow`) ovozingizni yozib oling (`MediaRecorder`), darhol qayta tinglang va **SpeechRecognition** orqali so'zma-so'z aniqlik farqini (yashil = to'g'ri, sariq = yaqin, qizil = tushib qolgan, `%` ball) ko'ring.
- **1-bosishda lug'atga saqlash va SM-2 Flashcards:** Subtitr so'z tarjimasidan (`#yta-wpop`) **`+`** tugmasi bilan so'zlarni kontekst va `[mm:ss]` vaqti bilan saqlang; Kutubxonadagi **`Lug'at (SRS)`** bo'limida SM-2 interval takrorlash (`Qayta / Qiyin / Yaxshi / Oson`), kunlik **`🔥 Streak`** tahlili va **Anki (`.tsv`)** eksportidan foydalaning.

### 2. Pro Audio Studio + AI Auto-Dubbing + Bilingual Document PiP
- **Web Audio Pro Engine (Loop Studio → `Audio`):** **300% Volume Boost** (kompressor + brickwall limiter bilan tiniq), **8-polosali EQ** (`60Hz–13kHz`, tayyor 10 ta naushnik profili), **Smart Silence Skipper** (pre-DSP signalda sukunat pauzalarini `2.5×–4×` tezlashtirib vaqtni tejaydi) va **Pitch** nazorati.
- **Sinxron AI Auto-Dubbing (Auto-Ducking):** Tarjima subtitrlarini video bilan sinxron ovozda o'qiydi va gapirayotganda asl video ovozini avtomatik pasaytirib (~20%), tugagach qaytaradi.
- **2-tilli Document Picture-in-Picture (`⧉`):** Video + 2 qatorli jonli subtitr + tezkor boshqaruv tugmalarini alohida suzuvchi oynaga chiqaradi (yopilganda video asl joyiga qaytadi).

### 3. Bilim, Tahlil va Eksport Suite (Mind-Map · Heatmap · PDF · Playlist · Live Chat)
- **Interaktiv oflayn SVG Mind-Map (`🧠`):** Xulosa/Tahlil va boblardan daraxt sxema quradi — istalgan `[mm:ss]` tugunni bosib videoning aynan shu soniyasiga o'ting yoki **SVG / PNG** yuklab oling.
- **Mini-Timeline `Most Replayed` Heatmap:** Videoning eng ko'p qayta ko'rilgan qismlarini `.yta-minitl` chizig'ida jonli to'lqin sifatida ko'rsatadi.
- **PDF / Print Study Sheet (`PDF`):** Xulosa, Tahlil, Mind-Map SVG, Belgilar, Saqlangan lug'at va Savol-Javobni chop etish/PDF saqlashga tayyor sahifaga yig'adi.
- **Playlist Kurs Yo'l Xaritasi & Live Stream Chat Tahlili:** Playlist sahifasida butun kurs rejasi va jonli efirda chat savollari/kayfiyati AI tahlilini 1-bosishda yaratadi.

### 4. Brauzer-Keng Nazoratchi (`Browser-Wide Supervisor v9.0`)
- **16 ta Mavzuga Jonli Sinxronlash (`D01`–`D16`):** YouTube'da tanlangan mavzu va yorug'/to'q rejim bir zumda **Side Panel** va **Options** sahifasiga ham qo'llanadi.
- **Global Klaviatura Tugmalari:** `Alt+Shift+Y` (Yon Panel), `Alt+Shift+V` (Universal Video Tezlik & Loop pulti), `Alt+Shift+A` (Cross-Site Selection Mini-AI kapsulasi).
- **Selection Mini-AI Kapsulasi (`src/adapters/selection-ai.js`):** Istalgan saytda matn belgilanganda Shadow-DOM kapsula chiqadi (*Tarjima / Tushuntir / Fakt-chek / Xulosa* → Yon Panel).
- **Shaxsiy GitHub Gist Cloud Sync + Chrome Sync:** Backup v2 (sozlamalar, looplar, belgilar, kutubxona, SM-2 lug'at — **API kalitlarisiz**) shaxsiy yopiq Gist orqali qurilmalar o'rtasida Push/Pull (Merge) qilinadi.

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
- `tests/bg-kernel.test.html` — Backend Kernel `v2.3.0`, Cloud Sync, Global Commands, Selection AI, xavfsizlik chegaralari va Gist/Sync kvota tekshiruvlari (`25/25`)
- `tests/controls.test.html` — YouTube HUD, Auto-Fit, Subtitle, Loop/Audio Studio, Shadowing 2.0, Vocab SRS, Heatmap, 16-mavzu kontrasti, D13/D05/Wpop va Backup v2 (`26/26`)
- `tests/ui-suites.test.html` — Backup v2, Shadowing 2.0, SM-2 Vocab/Anki, Pro Audio DSP & FFT, Mind-Map SVG, CSP-safe PDF Export, Heatmap/Playlist/Live unit testlari hamda 16-mavzuli Side Panel & Options integratsiyasi (`17/17`)
- Userscript E2E + Universal Video Speed/Loop E2E + Selection Mini-AI Capsule E2E + Zero-`innerHTML` CSP + I18N (`608×3`) parity + barcha `31` ta JS fayl V8 sintaksis tekshiruvi.
