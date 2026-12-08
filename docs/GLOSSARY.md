# Atamalar lug'ati (P22-6a, audit UX-10)

Interfeys, hisobot va hujjatlardagi **yagona atama shakllari**. Yangi matn (i18n kaliti, hujjat, shablon tavsifi) shu jadvaldagi shaklda yoziladi.

**Qoidalar**

- "Taqiqlangan sinonimlar" ustuni `tests/i18n.test.js` tomonidan **shu fayldan avtomatik o'qiladi** (kodda nusxasi yo'q): har tildagi lug'at qiymatlarida (`src/js/i18n*.js`) taqiqlangan shakl uchrasa — `npm test` xato beradi. Solishtiruv: butun so'z bo'yicha, katta-kichik harf farqlanadi. Ustun formati: `uz: …, …; ru: …; en: …` (sinonim yo'q bo'lsa — `—`).
- Atama grammatik qo'shimcha olishi mumkin ("B tur manbalari", "источники типа B") — taqiq faqat boshqa **o'zak / yozilish**ga tegishli.
- Rus tilida "тип A" / "тип B" dagi harf — **lotin** A, B (kirill А, В emas).
- **Manba ustuni** — ingliz atamasi uchun `docs/references/` dagi hujjat bandi (PDF bilan solishtirilgan, 2026-12-02). O'zbekcha va ruscha shakllar uchun repoda me'yoriy manba **yo'q** (JCGM 200 VIM, GOST 34100.3, O'z DSt bu yerda emas) — ular **loyiha qarori, egasi tasdiqlaydi**; standart raqami o'ylab topilmaydi.
- **Egasi bergan manba:** repoda yo'q standartdan faqat egasi bergan havola yoziladi — "(egasi bergan, sana; standart repoda yo'q)" belgisi bilan (hozir: ГОСТ ISO/IEC 17025-2019 — «заключение о соответствии»). Boshqa hollarda repoda yo'q standart raqami yozilmaydi.
- Lug'atga yangi atama yoki taqiq qo'shilsa — avval mavjud matnlar shu shaklga keltiriladi (ma'no o'zgarmaydi, faqat atama).

## Jadval

| Atama (uz) | ru | en | Taqiqlangan sinonimlar (uz / ru / en) | Manba |
|---|---|---|---|---|
| o'lchanuvchi kattalik | измеряемая величина | measurand | uz: o'lchanadigan kattalik, o'lchash kattaligi; ru: —; en: — | JCGM 100:2008 B.2.9; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| kirish kattaligi | входная величина | input quantity | uz: kiruvchi kattalik; ru: —; en: — | JCGM 100:2008 4.1.2; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| o'lchash modeli | модель измерения | measurement model | uz: —; ru: —; en: — | JCGM 102:2011 3.7; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| A tur bo'yicha baholash (qisqa — "A tur") | оценивание по типу A (кратко — «тип A») | Type A evaluation ("Type A") | uz: A-tip, A tip, A turi, A-tur; ru: A-тип, тип А, типа А; en: A-type, Type-A, type A | JCGM 100:2008 2.3.2; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| B tur bo'yicha baholash (qisqa — "B tur") | оценивание по типу B (кратко — «тип B») | Type B evaluation ("Type B") | uz: B-tip, B tip, B turi, B-tur; ru: B-тип, тип В, типа В; en: B-type, Type-B, type B | JCGM 100:2008 2.3.3; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| standart noaniqlik | стандартная неопределённость | standard uncertainty | uz: standart xatolik; ru: стандартная погрешность; en: — | JCGM 100:2008 2.3.1; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| yig'indi standart noaniqlik | суммарная стандартная неопределённость | combined standard uncertainty | uz: yig'ma standart noaniqlik, umumiy standart noaniqlik, birlashgan standart noaniqlik; ru: комбинированная стандартная неопределённость; en: total standard uncertainty | JCGM 100:2008 2.3.4; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| kengaytirilgan noaniqlik | расширенная неопределённость | expanded uncertainty | uz: kengaytirilgan xatolik; ru: расширенная погрешность; en: extended uncertainty | JCGM 100:2008 2.3.5; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| qamrov koeffitsiyenti | коэффициент охвата | coverage factor | uz: qamrash koeffitsiyenti, qoplash koeffitsiyenti; ru: коэффициент покрытия; en: — | JCGM 100:2008 2.3.6; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| qamrov ehtimoli | вероятность охвата | coverage probability | uz: ishonch ehtimoli, ishonchlilik ehtimoli, ishonch darajasi; ru: доверительная вероятность, уровень доверия; en: confidence level, level of confidence | JCGM 101:2008 3.13 (JCGM 106:2012 3.2.8); uz / ru — loyiha qarori, egasi tasdiqlaydi |
| effektiv erkinlik darajasi | эффективное число степеней свободы | effective degrees of freedom | uz: samarali erkinlik darajasi, Samarali erkinlik darajasi; ru: эффективные степени свободы; en: — | JCGM 100:2008 G.4; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| sezgirlik koeffitsiyenti | коэффициент чувствительности | sensitivity coefficient | uz: sezuvchanlik koeffitsiyenti, Sezuvchanlik koeffitsiyentlari, Sezuvchanlik koeff, ta'sir koeffitsiyenti; ru: коэффициент влияния; en: — | JCGM 100:2008 5.1.3; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| noaniqlik byudjeti | бюджет неопределённости | uncertainty budget | uz: noaniqlik balansi; ru: баланс неопределённости; en: — | ILAC P14:09/2020 §5.4 izohi (N5) va EURACHEM/CITAC QUAM:2012 (atama ishlatiladi, ta'rifi berilmagan); uz / ru — loyiha qarori, egasi tasdiqlaydi |
| Monte-Karlo usuli (MCM) | метод Монте-Карло (MCM) | Monte Carlo method (MCM) | uz: Monte Karlo, Monte-Carlo; ru: Монте Карло; en: Monte-Carlo | JCGM 101:2008 3.19; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| qaror qoidasi | правило принятия решения | decision rule | uz: qaror qabul qilish qoidasi; ru: решающее правило; en: — | JCGM 106:2012 3.3.12; ILAC G8:09/2019 §1.8; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| muvofiqlik bayonoti | заключение о соответствии | statement of conformity | uz: muvofiqlik xulosasi; ru: заявление о соответствии, заявления о соответствии, заявлению о соответствии, заявлением о соответствии, заявлении о соответствии; en: conformity statement | en — ILAC G8:09/2019 §2.3–2.7; ru — ГОСТ ISO/IEC 17025-2019, 7.1.3, 7.8.6 (egasi bergan, 2026-12-03; standart repoda yo'q); uz — loyiha qarori, egasi tasdiqladi (2026-12-03) |
| himoya zonasi | защитная полоса | guard band | uz: himoya polosasi; ru: охранная полоса, защитная зона; en: guardband | JCGM 106:2012 3.3.11; ILAC G8:09/2019 §1.7; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| CMC (kalibrlash va o'lchash imkoniyati) | CMC (калибровочная и измерительная возможность) | CMC (calibration and measurement capability) | uz: —; ru: —; en: — | ILAC P14:09/2020 §2.1; uz / ru yoyilmasi — loyiha qarori, egasi tasdiqlaydi |
| etalon | эталон | reference standard | uz: —; ru: —; en: — | repoda ta'rif manbasi yo'q (VIM — `docs/references/` da emas) — uch til ham loyiha qarori, egasi tasdiqlaydi |
| kalibrlash sertifikati | сертификат калибровки | calibration certificate | uz: kalibrovka sertifikati; ru: калибровочный сертификат; en: — | ILAC P14:09/2020 §5.2 (atama ishlatiladi); uz / ru — loyiha qarori, egasi tasdiqlaydi |
| takrorlanuvchanlik | повторяемость | repeatability | uz: —; ru: сходимость; en: — | JCGM 100:2008 B.2.15; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| laboratoriya ichidagi qayta tiklanuvchanlik (R_w) | внутрилабораторная воспроизводимость (R_w) | within-laboratory reproducibility (R_w) | uz: laboratoriya ichidagi takrorlanuvchanlik, Laboratoriya ichidagi takrorlanuvchanlik; ru: —; en: — | Nordtest TR 537 ed. 4 §5; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| laboratoriyalararo qayta tiklanuvchanlik (s_R) | воспроизводимость (s_R; межлабораторная) | reproducibility (s_R; between laboratories) | uz: takroriylik, Takroriylik; ru: —; en: — | JCGM 100:2008 B.2.16; Nordtest TR 537 ed. 4 §7; EURACHEM/CITAC QUAM:2012 §7.6; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| siljish (bias) — belgi va formulalar yonida "bias" | смещение (bias) | bias | uz: sistematik xato, sistematik xatolik; ru: —; en: — | Nordtest TR 537 ed. 4 §6; uz / ru — loyiha qarori, egasi tasdiqlaydi |
| shablon | шаблон | template | uz: andoza; ru: —; en: — | loyiha atamasi (`docs/TEMPLATE_GUIDE.md`) — egasi tasdiqlaydi |
| namuna (o'quv) — `origin: 'example'` belgili shablon | пример (учебный) | example | uz: —; ru: —; en: — | loyiha atamasi (P22-1) — egasi tasdiqlaydi |
| qoralama | черновик | draft | uz: —; ru: —; en: — | loyiha atamasi (shablon holati `DRAFT`; hisobot holati "QORALAMA" — P20) — egasi tasdiqlaydi |
| metodika | методика | method (procedure) | uz: uslubiyot; ru: —; en: — | loyiha atamasi (`schemas/methodology.schema.json`) — egasi tasdiqlaydi |
| Kragten usuli | метод Крагтена | Kragten method | uz: Kragten metodi, Kragtena usuli; ru: —; en: — | EURACHEM/CITAC QUAM:2012 Appendix E.2 ("Spreadsheet method for uncertainty calculation"; muallif nomi bilan atash — loyiha qarori, egasi bergan shakl, 2026-12-07); uz / ru — loyiha qarori, egasi tasdiqlaydi |
| fizik chegara | физическая граница | physical bound | uz: —; ru: —; en: — | JCGM 101:2008 §5.7 (LPU qo'llanish shartlari; atamaning o'zi manbada ta'riflanmagan — tavsifiy shakl); uz / ru — loyiha qarori, egasi bergan shakl (2026-12-07, P24) |

## Izohlar

- **"namuna"** so'zi ikki ma'noda ishlatiladi: (a) o'quv namunasi — "Namuna" belgili shablon; (b) sinov namunasi / namuna olish (sampling). Kontekst aniq bo'lmasa, (a) uchun "o'quv namunasi" yoziladi.
- **«заключение о соответствии» / «заявление о соответствии» (ru).** Kanonik shakl — «заключение о соответствии»: ГОСТ ISO/IEC 17025-2019 7.1.3, 7.8.6, 7.8.6.2 da shu atama (egasi qarori 2026-12-03). «заявление о соответствии» — taqiqlangan sinonim: ГОСТ uni faqat 7.8.3.1 b) va 7.8.4.1 e) da ishlatadi. Interfeys va hisobotda bitta shakl — «заключение».
- **R_w va "oraliq aniqlik".** "Laboratoriya ichidagi qayta tiklanuvchanlik (R_w)" ning standart ekvivalenti — **"oraliq aniqlik" / «промежуточная прецизионность» / "intermediate precision"**. Bu atama **taqiqlanmagan** (top-down ustasida ishlatiladi: `td_src_stated_d`, `td_cat_intermediate_precision`); ikkalasi bitta tushunchani bildiradi.
- **s_R (tuzatish).** P22-6a gacha o'zbek matnlarida s_R "takroriylik" deb yozilgan edi — bu **xato** atama (takrorlanuvchanlik bilan chalkashadi); to'g'risi — "laboratoriyalararo qayta tiklanuvchanlik" (egasi tasdiqladi, 2026-12-03).
- **"bias"** o'zbek va rus matnlarida belgi sifatida qoladi (`u(bias)`, "bias %"); birinchi uchraganda "siljish (bias)" / «смещение (bias)» deb yoziladi.
- **Tugma va bo'lim nomlari** (masalan, "Muharrir", "Ko'proq", "Batafsil") atama emas — ular shu faylga kiritilmaydi (i18n kalitlari bilan boshqariladi).
- Egasi qarorlari (2026-12-03) va qoldiq — `docs/RISKS.md` R-32 (P22-6a).
