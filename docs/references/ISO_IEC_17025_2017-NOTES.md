# ISO/IEC 17025:2017 — kod havolalarini solishtirish qaydnomasi (2026-12-09)

**Manba:** ISO/IEC 17025:2017 (3-nashr). Litsenziyalangan nusxa egasida (xizmat doirasida, suv belgili) — **PDF, skan va
matn parchasi repoga QO'YILMAYDI**; quyida faqat band raqami va mazmunning qayta aytilgani (iqtibos emas). Tekshiruvchi
nusxani egasidan oladi. Ruscha ekvivalent — ГОСТ ISO/IEC 17025-2019, o'zbekcha — O'z DSt ISO/IEC 17025:2019 (taqqoslanmagan).

## 1. Koddagi havolalar — band raqami va mavzusi mosmi

| Band | Mavzu (qayta aytilgan) | Koddagi ishlatilishi | Natija |
|---|---|---|---|
| §4.2 | maxfiylik | maxfiylik izohlari | mos |
| §6.4 | uskunalar (kalibrlash dasturi, yaroqlilik muddati yorlig'i, yozuvlar) | reestr, linter L1 | mos |
| §6.5 | metrologik izlanuvchanlik | reestr (`traceability`), L1 | mos |
| §7.1.3 | muvofiqlik bayonoti so'ralganda qaror qoidasi mijoz bilan kelishiladi | P05b qaror qoidasi | mos |
| §7.2.1.5 | usulni joriy etishdan oldin verifikatsiya | P28 (Q-28b) | mos |
| §7.2.2 | nostandart / laboratoriyada ishlab chiqilgan usullar validatsiyasi | P12 validatsiya | mos |
| §7.5.1, §7.5.2 | texnik yozuvlar; o'zgartirishlar avvalgi versiyagacha kuzatilishi | P26 versiyalar, audit izi | mos |
| §7.6 | o'lchash noaniqligini baholash (kalibrlash — §7.6.2, sinov — §7.6.3) | umumiy | mos |
| §7.7.1 | natijalar haqiqiyligini monitoring (ichki QC) | P11 QC / Westgard | mos |
| §7.7.2 | boshqa laboratoriyalar bilan solishtirish (PT / ILC) | P12 PT | mos |
| §7.8.2.1 | hisobotning umumiy rekvizitlari, a)–p) | `src/report/requisites.js` | band mos; ro'yxat to'liq emas (§2) |
| §7.8.3.1 | sinov hisobotiga qo'shimcha (a) sharoit, b) muvofiqlik, c) noaniqlik …) | sinov protokoli | mos |
| §7.8.4.1 | kalibrlash sertifikatiga qo'shimcha (a) noaniqlik, b) sharoit, c) izlanuvchanlik, d) sozlashdan oldin / keyin …) | sertifikat ilovasi | band mos; d) yo'q (§2) |
| §7.8.6 | muvofiqlik bayonoti va qaror qoidasi hisobotda | P05b | mos |
| §7.11.2 | axborot tizimi validatsiyasi | P13 validatsiya paketi | mos |

Barcha band raqamlari standart mazmuniga mos keladi; noto'g'ri band topilmadi.

## 2. `requisites.js::REQUIRED` va §7.8.2.1 a)–p), §7.8.4.1 — farqlar (egasi qarori 2026-12-09 — pastda)

Dasturda maydon yoki doimiy matn yo'q bandlar (standartda "asosli sabab bo'lmasa" sharti bor):

- §7.8.2.1 **k)** namuna olish rejasi / usuliga havola (namuna olish natijaga ta'sir qilganda);
- §7.8.2.1 **l)** "natijalar faqat sinalgan / kalibrlangan ob'ektga tegishli" bayonoti;
- §7.8.2.1 **n)** usuldan chetlanish, qo'shimcha yoki istisno;
- §7.8.2.1 **p)** tashqi provayderdan olingan natijalar belgisi;
- §7.8.4.1 **d)** sozlash / ta'mirdan oldingi va keyingi natijalar (mavjud bo'lsa).

Qisman: e) mijoz manzili maydoni bor, lekin majburiy emas; h) qabul sanasi faqat sinov protokolida majburiy; c) joy —
muvofiqlik bayonotida majburiy emas; §7.8.3.1 a) sharoit — sinov protokolida majburiy emas ("talqin uchun zarur bo'lsa").

Qo'shish hisobot HTML ini (va `point-mode.sha256.json`) hamda QORALAMA sabablarini o'zgartiradi — shuning uchun egasi
qarorisiz qilinmadi. `REQUISITES_REF` dagi "(unverified)" belgisi shu savol hal bo'lguncha qoladi.

**Egasi qarori (2026-12-09, tavsiya bo'yicha; ENGINE 2.24.0):** l) — sertifikat ilovasi, sinov protokoli va muvofiqlik
bayonotida doimiy bayonot (`rf_scope_statement`, `[data-report-scope]`); k) `samplingRef`, n) `deviations`, p) `externalResults`,
§7.8.4.1 d) `adjustment` — ixtiyoriy rekvizit maydonlari (`REQUIRED` va QORALAMA sabablari o'zgarmagan). `REQUISITES_REF` dagi
"(unverified)" olib tashlandi.
