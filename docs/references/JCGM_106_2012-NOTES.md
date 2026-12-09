# JCGM 106:2012 (muvofiqlikni baholash) — manba qaydnomasi

**Manba:** JCGM 106:2012 *Evaluation of measurement data — The role of measurement uncertainty in conformity
assessment*, 1st ed., 2012. Ekvivalent: ISO/IEC Guide 98-4:2012.

**PDF repoda yo'q (egasi qarori 2026-12-09, P30).** © JCGM 2008–2012; JCGM hujjatlarining mualliflik shartlari
(BIPM sayti): hujjatni bepul yuklab olish va shaxsiy foydalanish mumkin, lekin uni boshqa joyda ommaga onlayn
tarqatish yozma ruxsatsiz taqiqlangan. Shu sababli PDF avval `docs/references/` da turgan bo'lsa ham olib tashlandi;
tekshiruvchi rasmiy nusxani BIPM saytidan (https://www.bipm.org/en/committees/jc/jcgm/publications) yuklab oladi. Bu qaydnoma — loyihada
ishlatilgan bandlar ro'yxati (qayta aytilgan, iqtibos emas). **Kutilgan sonlar shu yerda takrorlanmaydi** — ular
`tests/cases/<papka>/*.json` fayllarida, har birida `source.section` va `source.page` bilan.

## 1. Kodda tayanilgan bandlar (`src/engine/decision.js`)

| Band | Loyihada nima uchun |
|---|---|
| §7.2, §7.3 (7.3.3), §7.4 | muvofiqlik ehtimoli p_c — normal taqsimot, bir va ikki tomonlama chegaralar |
| §7.6 (7.6.2, 7.6.4, 7.6.5) | o'lchash qobiliyati indeksi C_m = T/(4u); TUR bilan bog'lanish |
| §8 (8.2, 8.3.2.2, 8.3.2.3) | qabul chegaralari, himoya zonasi w = r·U, noto'g'ri qabul / rad xavfi |
| §9.3.2 | global (o'rtacha) xavflar — ma'lumot uchun |

## 2. Testlardagi misollar (`tests/engine/decision.test.js`)

| Test | Band | Bet |
|---|---|---|
| Zener diod, yuqori chegara | §7.3.3 Example 1 | 15 |
| idish mustahkamligi, pastki chegara | §7.3.3 Example 2 | 15 |
| bir tomonlama chegara — p_c va z | Table 1 | 15 |
| motor moyi, ikki tomonlama chegara | §7.4 Example | 16 |
| C_m = T/(4u) | Eq. (12) | 17 |
| w = U da noto'g'ri qabul ehtimoli | §8.3.2.3 Example | 22 |

Kutilgan sonlar testning o'zida (bet raqami bilan).
