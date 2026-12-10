# Video darslar — uz, ru

Metodichka (`docs/metodika/`) bilan bir xil yo'l va bitta misol: suyuqlik zichligi ρ = m / V (laboratoriya Excel etaloni `tests/cases/excel/excel-density.json`; natija ρ = 0,9982 g/cm³, U = 0,0013 g/cm³, k = 2,00). Laboratoriya mijozi ma'lumoti ishlatilmaydi; rekvizitlarda shaxs ismi yo'q (rol).

## Seriya rejasi

| № | Dars | Mazmuni (metodichka bo'limi) | Taxminiy uzunlik |
|---|---|---|---|
| 1 | Platforma bilan tanishuv va o'lchash modeli | Sayt, til, sinov belgisi, qisqa yo'riqnoma, Bosh sahifa, formula va birliklar (§2–3) | ~2 daq |
| 2 | O'lchash ma'lumotlari (A tur) | Kuzatuvlar jadvali, Excel dan qo'yish, x̄, s, u_A = s/√n, juftlangan o'lchashlar, ikki marta hisoblamaslik (§4) | ~2,5 daq |
| 3 | B tur manbalari | Sertifikat (normal, k = 2), chegarasi ma'lum manba (to'g'ri burchakli, a/√3), formula bilan yarim kenglik, manbalar jadvali, sozlamalar (§5) | ~3 daq |
| 4 | Natija va noaniqlik byudjeti | y ± U, k, ν_eff, P; holat belgilari, topilmalar, byudjet va Pareto, Monte-Karlo tekshiruvi (§6.1–6.4) | ~3 daq |
| 5 | Saqlash va hisobot | «Saqlash…», hisobot shakllari, rekvizitlar, QORALAMA belgisi, chop etish (§6.5, §7) | ~2,5 daq |
| 6 | Saqlangan hisoblar va shablonlar | Versiyalar, ochish, shablonlar katalogi, shablondan hisob (§8) | ~2 daq |
| 7 | Fikr bildirish va tez-tez uchraydigan xatolar | Fikr bildirish oynasi, 10 ta maslahat (§9–10) | ~1,5 daq |

Jami ~16–17 daqiqa har bir tilda. Har dars alohida fayl: 1920 × 1080, H.264 + AAC, subtitr videoga yozilgan va alohida `.srt`.

## Qayta yig'ish

Interfeys o'zgarsa videolar qo'lda qayta yozilmaydi — skript sayt nusxasini lokal serverda ochib, qadamlarni o'zi bajaradi:

```
node docs/video/tools/make.mjs --lesson=01-kirish [--lang=uz,ru] [--tts=none|edge|elevenlabs] [--no-burn]
```

| Fayl | Mazmuni |
|---|---|
| `lessons/<dars>.mjs` | Dars ssenariysi: har qadamda ovoz matni (`say`), subtitr (`sub`) va ekrandagi harakat (`do`); `prep` — yozilmaydigan alohida sahifada oldingi darslar holatini tez tayyorlash. |
| `lessons/common.mjs` | Umumiy misol ma'lumotlari va tayyorlash yordamchilari; `resume()` — sarlavha kartasi ostida kerakli qadamni ochadi, `uncover()` — kartani olib tashlaydi. |
| `lessons/talaffuz.mjs` | Faqat ovoz matniga talaffuz almashtirishlari (GUM → "Gam", ISO/IEC 17025 → "Iso Iek oʻn yetti nol yigirma besh" …); subtitr asl yozuvda qoladi. |
| `tools/make.mjs` | Ovoz (TTS) → ekran yozuvi (Playwright) → yig'ish (ffmpeg). |
| `tools/card.*` | Sarlavha va yakun kartasi. |
| `out/`, `.cache/` | Natija va ovoz keshi — repoga qo'shilmaydi. |

Ovoz (`--tts`):

- `none` — ovozsiz, subtitr bilan (qadam davomiyligi matn uzunligidan).
- `edge` — Microsoft neyron ovozlari (`pip install edge-tts`; uz-UZ-SardorNeural, ru-RU-DmitryNeural), bepul, internet kerak.
- `elevenlabs` — ElevenLabs (`ELEVENLABS_API_KEY`; model eleven_v3; o'zbekcha ovoz — "Davronbek" (egasi tanlovi, 2026-12-10), ruscha — "Farruh"). Pullik: 1 belgi ≈ 1 kredit. Kesh bor — o'zgarmagan matn qayta pullik yaratilmaydi.
  Tayyor ovoz fayllari bo'lsa: `--audio=<papka>` (`s01.mp3`, `s02.mp3` … — qadamlar tartibida) — keshga ko'chiriladi, API chaqirilmaydi.

Videodagi kechikish: yozuv boshlanishi sarlavha kartasining birinchi qorong'i kadri bo'yicha aniqlanadi (`darkAt`), subtitr va ovoz shunga moslanadi.

Umumiy (barcha darslar) video: darslar bir xil parametrlarda yig'iladi, so'ng `ffmpeg -f concat -c copy` bilan qayta kodlashsiz birlashtiriladi; `.srt` lar vaqt siljishi bilan qo'shiladi.

Qoidalar: ovoz matni va subtitr — `docs/GLOSSARY.md` atamalari bilan; standartlarga faqat shifr va band raqami; yozuv kontekstida sahifa CSP si faqat ko'rinadigan kursor uchun chetlab o'tiladi (`bypassCSP`) — saytning o'ziga ta'sir qilmaydi. Videolar ommaviy xizmatga (YouTube va b.) faqat egasi qarori bilan joylanadi.
