# YT Assistant v8.0.0 — Browser-Wide AI Supervisor

YouTube va **butun brauzer** uchun yangi avlod modulli AI nazoratchi (**UZ / RU / EN**) — **Chrome Side Panel Command Center**, **Ko'p-tab AI taqqoslash**, **Istalgan saytda o'ng tugma AI va Video Tezlik Pulti**, **Backend Kernel v2.2**, **Limitlarga chidamli aqlli chatbot** va **16 ta fizik UI/UX arxitekturasi (`D01`–`D16`)**.

## v8.0.0 dagi asosiy yangiliklar

### 1. Butun Brauzer Bo'ylab AI Nazoratchi (`Browser-Wide Supervisor`)
- **Universal Yon Panel (`Side Panel — Command Center`):** Kengaytma ikonkasini bosganingizda brauzerning o'ng yonida ochiladi va **istalgan saytda** ishlaydi:
  - **Sahifa AI:** maqola, hujjat, GitHub, yangilik yoki forum sahifasini 1 bosishda o'qish, xulosa, tarjima, fakt-chek va streaming AI suhbat.
  - **Tablar nazoratchisi:** barcha ochiq tablar, ovozli (`Audible`) tabni 1 bosishda `Mute / Focus / Close`, dublikat tablar aniqlagich va **1-bosishda dublikatlarni yopish**.
  - **Ko'p-tab AI taqqoslash:** 2–5 ta ochiq tabni belgilab parallel ravishda o'qish va AI bilan taqqoslash / umumlashtirish.
  - **Joriy domen qoidasi (`Policy Guard`):** 1 bosishda istalgan saytga `Allow / Faqat o'qish / Bloklash` qoidasi qo'yish.
- **Istalgan saytda O'ng Tugma (`Context Menu`) AI menyusi:** Matnni belgilab o'ng tugma → **YT Assistant AI** → *Tushuntir / O'zbekchaga tarjima / Xulosa / Fakt-chek / Video tezlik pulti*.
- **Universal HTML5 Video Tezlik Pulti (`src/adapters/universal-speed.js`):** Shadow-DOM ichida ajratilgan tezlik pulti + `]`, `[`, `\`, `=`, `'`, `;` va `A–B Loop` — YouTube'dan tashqari istalgan saytda (kurslar, Vimeo, Telegram Web va b.) ishlaydi.

### 2. YouTube Plaginidagi Mustahkamlash va Tezlik
- **Mustahkamlangan tezlik HUD va klaviatura komandalari:** Slayder fokus tuzog'i, yashirin ghost `<video>`, Shorts/Fullscreen pleyer almashishi, reklama tugagandan keyin tezlikni tiklash va `Alt+Y`/`Alt+K` capture fazasi to'liq mustahkamlandi.
- **Mini-Timeline boblar (chapters) va CPU optimizatsiyasi:** Bob chiziqlari va hover nomlari to'liq ishlaydi; markerlar endi sekundiga 4 marta qayta chizilmaydi.
- **2–3x tezroq subtitr yuklash:** Avval yengil Innertube `/youtubei/v1/player` (~20 KB) sinab ko'riladi (HTML + DOM zaxira saqlangan).
- **Aqlli chat tugmalari:** Har javob ostida **Chuqurroq / Qisqaroq / Jadval qil / Boshqa modelda**, kvota xatosida esa to'g'ridan-to'g'ri **Limit blokini tozalash**.
- **Yengillashtirilgan CSS:** 145 ta o'lik eski v3/v4 CSS qoidasi tozalandi (`-22 KB`).

### 3. Limitlarga Chidamli AI Gateway & Backend Kernel v2.2
- **6 ta alohida bepul kvotali Gemini model zanjiri** + **Auto-Discovery Spillover** (`gemma-3-*` va hisobdagi boshqa modellar) + Free-Tier Search 429 himoyasi + TPM avtomatik kontekst siqish + `MAX_TOKENS` tiklash + **Groq / OpenRouter / Ollama** 1-bosishda bepul zaxira andozalari.
- Batafsil arxitektura: [ARCHITECTURE.md](ARCHITECTURE.md).

---

## O'rnatish (Chrome, Yandex, Edge, Brave, Opera)

### 1-usul: Kengaytma (Tavsiya etiladi — barcha brauzer-keng nazorat imkoniyatlari)
1. Eng so'nggi arxivni yuklab oling va oching: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)
2. Brauzerda `chrome://extensions` (Yandex'da `browser://extensions`, Edge'da `edge://extensions`) ni oching.
3. **Developer mode** (**Режим разработчика**) ni yoqing → **Load unpacked** (**Загрузить распакованное расширение**) → ochilgan papkani tanlang.
4. Brauzer panelidagi **YT Assistant** ikonkasini bosing → **Yon Panel Command Center** ochiladi. **⚙** tugmasi orqali **Gemini API kalit** (va ixtiyoriy bepul **Groq** zaxira) ni kiriting.

### 2-usul: Tampermonkey (Faqat YouTube, 1-bosishda avto-yangilanish)
1. **Tampermonkey** o'rnating va **Allow User Scripts / Разрешить пользовательские скрипты** ni yoqing.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) ni o'rnating.

## Ishlab chiquvchilar uchun tekshiruv
```bash
python build.py
python tests/run_tests.py
```
