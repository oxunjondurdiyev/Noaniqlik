# JCGM GUM-6:2020 — manba qaydnomasi (P30)

**Manba:** JCGM GUM-6:2020 "Guide to the expression of uncertainty in measurement — Part 6: Developing and using
measurement models". BIPM / JCGM, 1st edition, 2020. Bepul: <https://www.bipm.org/en/committees/jc/jcgm/publications>.

**PDF repoda yo'q.** © JCGM 2020; foydalanish shartlarida uchinchi shaxslar BIPM direktorining yozma ruxsatisiz
hujjat nusxasini ommaga tarqatishi va onlayn joylashi mumkin emas — repo ommaviy, shuning uchun faqat shu qaydnoma.
Egasi 2026-12-09 da matn nusxasini taqdim etdi; quyidagi qaydlar shu nusxa bilan solishtirib yozilgan (qayta aytilgan,
iqtibos emas). Tekshiruvchi hujjatni BIPM saytidan oladi.

## 1. Kodda havola qilingan band

| Kod / hujjat | Avvalgi havola | To'g'ri band | Mazmuni (qayta aytilgan) |
|---|---|---|---|
| `src/engine/units.js`, `evaluate.js` (o'lchamlik tahlili), `templates/interpreter.js`, linter X6 | §11 (unverified) | **§5.5** | O'lchash modeli kattaliklar orasidagi matematik munosabat, shuning uchun u kattaliklar hisobi (quantity calculus) qoidalariga bo'ysunadi; [20] — SI Brochure (2019). |

**Avvalgi "§11" havolasi xato edi:** GUM-6 ning 11-bandi — "Statistical models used in metrology" (11.1–11.10:
A tur baholash asosidagi statistik modellar, kuzatuv tenglamalari, regressiya, Bayes va h.k.), birliklar yoki
o'lchamlik tahliliga tegishli emas. Havola Gemini audit hisobotidan kelgan (`docs/audit/`).

**Cheklov.** GUM-6 o'lchamlik tahlilining algoritmini (o'lchamlik vektori, prefikslar, birliklarni almashtirish) va sonli
misolini bermaydi — u faqat tamoyilni (§5.5) aytadi. Shuning uchun `tests/engine/units.test.js` mustaqil qo'lda hisob
(SI Brochure ta'riflari) bo'lib qoladi; REQ-GUM-021 holati — `unverified` (algoritmga manba misoli yo'q).

## 2. Keyingi ishlar uchun foydali bandlar (kodda hozircha havola yo'q)

| Band | Mavzu |
|---|---|
| §8.3.7 | Oshkor va oshkormas model shakllari |
| §12 | O'lchash modelining yaroqliligini baholash |
| §13.5, §13.6 | Bir va ko'p o'zgaruvchili oshkormas modellar uchun noaniqlik baholash (JCGM 102 ga havola) |
