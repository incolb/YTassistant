# YT Assistant

YouTube uchun aqlli AI yordamchi (UZ / RU / EN): xulosa, boblar, fakt-chek, konspekt, subtitrsiz videolarni to'g'ridan-to'g'ri tahlil qilish, savol-javob, kadr ko'rish (Vision), izohlar tahlili, subtitr tarjimasi va tezlik boshqaruvi (HUD + A–B loop).

## O'rnatish (doimiy aktiv, barcha brauzerlarda)

### 1-usul: Tampermonkey / Violentmonkey (bepul, tavsiya etiladi)
Yandex Browser, Chrome, Edge, Brave, Opera va Firefox'da brauzer yopilganda ham **doim aktiv** turadi va **o'zi avtomatik yangilanadi** (`@updateURL` / `@downloadURL`).

1. Brauzer do'konidan **Tampermonkey** (yoki **Violentmonkey**) o'rnating.
2. [YT-Assistant.user.js](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.user.js) havolasini oching va **Install** bosing.
3. YouTube'ga kiring → Tampermonkey menyusi → **API sozlamalari** → Gemini API kalitingizni kiriting.

### 2-usul: Chrome / Yandex kengaytma (`.zip`)
- Eng so'nggi arxiv: [YT-Assistant.zip](https://raw.githubusercontent.com/incolb/YTassistant/main/YT-Assistant.zip)
- Chrome Web Store (`Unlisted`) ga yuklash yoki `Load unpacked` (`YT-Assistant/` papkasi).

## Plugindan chiqmasdan yangilash

- Panel avtomatik ravishda har 6 soatda GitHub'dagi `version.json` faylini tekshiradi.
- Yangi versiya chiqqanda panel tepasida **Yangilash** tugmasi bilan bildirishnoma chiqadi (shuningdek `⚙ → Yangilanishlar` va sarlavhadagi versiya tugmasi `vX.Y.Z` orqali qo'lda tekshirish mumkin).
- **Tampermonkey** rejimida **Yangilash** tugmasi 1-bosishda yangi `.user.js` ni o'rnatadi.
- **Kengaytma** rejimida **Yangilash** tugmasi eng so'nggi `YT-Assistant.zip` ni yuklab oladi.

> **Muhim:** Avtomatik yangilash tokensiz ishlashi uchun GitHub repository **Public** bo'lishi kerak.

## Yangi versiya chiqarish (ishlab chiquvchi uchun)

1. `YT-Assistant/manifest.json` dagi `version` ni oshiring.
2. `python build.py` buyrug'ini ishga tushiring (`YT-Assistant.zip`, `YT-Assistant.user.js` va `version.json` avtomatik yangilanadi).
3. `git add . && git commit -m "Release vX.Y.Z" && git push`
