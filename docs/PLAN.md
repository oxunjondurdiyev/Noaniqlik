# UncertaintyCalc — rivojlantirish rejasi P01–P15

> **Holat: TASDIQLANGAN (egasi, 2026-11-11).** Bosqichlar ketma-ketligi va raqamlash shu fayldagi bo'yicha. Har bir bosqichning batafsil talablari [docs/prompts/ClaudeCode_promptlar.md](prompts/ClaudeCode_promptlar.md) da — u faylda raqamlash **boshqacha**, moslik pastdagi xaritada.
>
> Har bir bosqich: alohida branch (`feat/pNN-…`, `fix/pNN-…`, `test/pNN-…`), kichik commit'lar, oxirida PR. PR'dan oldin `npm test` o'tadi va 9 ta etalon Excel nuqtasi o'zgarmaydi (CLAUDE.md). PR tavsifida "nima o'zgardi / qanday tekshirildi / ma'lum cheklovlar".
> Bosqich boshida shu fayl, `CLAUDE.md` va `docs/prompts/` dagi tegishli bo'lim qayta o'qiladi. Ikkalasi zid bo'lsa — shu fayl va egasining javoblari (pastda) ustun; zidlik PR'da qayd etiladi.

## Bajarish tartibi

**P02 → P01 → P03 → P04 → P08 → P09 → P10 → P05 → P06 → P07 → P11 → P12 → P13 → P14 → P15**

> **Tartib o'zgarishi (egasining qarori, 2026-11-17).** P04 dan keyin avval **P08 → P09 → P10**, so'ng P05 → P06 → P07 → P11 → …. Sabab — akkreditatsiya tahlili: M7 / M5 / M8 / M13 ulushlari (regressiya, top-down, mikrobiologiya/namuna olish rejimlari laboratoriyalarning katta qismiga kerak). Bosqich raqamlari o'zgarmaydi, faqat bajarish ketma-ketligi.
>
> P05 (linter, hisobot shakllari) hali yo'qligi sababli P08–P10 da:
> - linter qoidalari o'rniga natijadagi **`warnings[]`** ishlatiladi; har bir ogohlantirish `{code, severity, ref}` ko'rinishida — P05 da ular linter qoidalariga ko'chiriladi;
> - yangi rejimlarning hisobot bo'limi mavjud **`src/js/report.js`** ga qo'shiladi (P05 da `src/report/` shakllariga ko'chiriladi).

P02 (kritik xavfsizlik) birinchi bajariladi. U dvigatelga tegmaydi. `npm test` hali yo'qligi sababli P02 o'zi minimal `package.json` qo'shadi (`"test": "node --test tests/"`) va mavjud `tests/verify-excel.js` ni hamda yangi xavfsizlik testlarini shu orqali ishga tushiradi; to'liq test formati P01 da.

## Bosqichlar xaritasi (shu reja ↔ `docs/prompts`)

| Bosqich (shu reja) | Mazmun | `docs/prompts/ClaudeCode_promptlar.md` dagi talablar |
|---|---|---|
| **P01** | Test poydevori, rasmiy misollar | P01 (test infratuzilmasi, `tests/cases/*.json`, status `verified`/`unverified`/`pending`) + P02 (manbadan tekshirilgan misollar, `DISCREPANCIES.md`, `VALIDATION_MATRIX.md`) |
| **P02** | Xavfsizlik, Firebase Auth | P11 ning Firebase va xavfsizlik qismi (4- va 6-bandlar) + `docs/DATA_RESIDENCY.md` |
| **P03** | Dvigatelni ajratish, birliklar, 2-tartibli hadlar | P01 (dvigatelni ajratish, `ENGINE_API.md`, t-kvantil) + P03 A (birliklar) + P03 B (2-tartibli hadlar). API vektor chiqishga (P07) tayyor |
| **P04** | Shablonlar va saqlash | P05 (JSON shablon sxemasi, interpreter, muharrir, DRAFT→REVIEWED→APPROVED, laboratoriya sozlamalari) + P11 ning saqlash qismi (1–3-bandlar: IndexedDB, append-only audit izi, xesh zanjiri, JSON eksport/import) |
| **P05** | Linter, hisobotlar, qaror qoidasi | P04 (metrologik linter X1–X12) + P10 (Excel/CSV import-eksport, hisobot shakllari, SHA-256 va QR) + P09 ning 6-bandi (qaror qoidasi, JCGM 106) |
| **P06** | Monte-Karlo 2.0 | P03 C |
| **P07** | Ko'p o'zgaruvchili modellar (JCGM 102) | — (shu rejadan) |
| **P08** | Regressiya, "U — diapazon" | P06 |
| **P09** | Top-down, empirik kattaliklar | P07 |
| **P10** | Mikrobiologiya, ISO 20914, namuna olish, sifatli testlar | P08 |
| **P11** | Etalonlar reestri, drift, CMC, QC, kalibrlash intervali | P09 ning 1–3- va 7-bandlari |
| **P12** | PT va usul validatsiyasi | P09 ning 4–5-bandlari |
| **P13** | Validatsiya paketi | P12 (`validation-report.js`, `ASSESSOR_FAQ.md`) |
| **P14** | AI yordamchi (ixtiyoriy) | P13 |
| **P15** | O'zbekistondagi server | P11 ning 5-bandi (`SERVER_DESIGN.md`) amalga oshiriladi; hosting qaroridan keyin |

## Maqsadli arxitektura (qisqacha)

```
src/engine/        sof ES modullar (DOM/window/localStorage yo'q), Node + brauzer + (P15) server
  index.js         evaluate(modelSpec) → result   (yagona API, docs/ENGINE_API.md)
  version.js       ENGINE_VERSION (semver)
  parser.js        tokenizer, AST, kompilyatsiya, (simvolik) hosila
  units.js         o'lchamlik tahlili (P03 A)
  typeA.js typeB.js combine.js coverage.js sensitivity.js conformity.js montecarlo.js
  linter/ topdown/ regression/ micro/ sampling/ qualitative/ qc/ pt/   (keyingi bosqichlar)
src/report/        yaxlitlash (ILAC P14), hisobot modeli, shakllar — sof, Node'da test qilinadi
src/templates/     shablon interpreteri (P04)
src/storage/       StorageAdapter, IndexedDB, migratsiyalar, audit izi (P04)
src/ui/            DOM qatlami
schemas/           methodology.schema.json (P04)
templates/builtin/ 11 ta mavjud shablon JSON'da (P04)
vendor/            tashqi kutubxonalar (versiya + LICENSE)
tests/             node:test; cases/*.json; fixtures/ (Excel va qo'llanmalar)
```

Bog'liqlik yo'nalishi: `ui → report → engine`, `ui → templates → engine`, `ui → storage`. `engine` hech narsaga bog'liq emas.

*Eslatma:* `docs/prompts` P01 `rounding.js` ni `src/engine/` ichiga qo'yadi; CLAUDE.md esa yaxlitlashni faqat hisobot qatlamiga ruxsat beradi. Shu reja bo'yicha u `src/report/rounding.js` da bo'ladi (sof modul, dvigatel natijasini o'zgartirmaydi).

---

## P02 — Xavfsizlik, Firebase Authentication, shaxsiy ma'lumotlarni minimallashtirish (BIRINCHI)

**Maqsad:** RISKS dagi K darajali xavfsizlik muammolarini yopish. Hisoblash dvigateliga tegmaydi. Eng yomon holatdan kelib chiqiladi: Firestore "test mode"da, hammaga ochiq.

- **Fayllar:**
  - `firestore.rules` (yangi) — default `deny`; tashkilot hujjatini faqat o'z a'zolari o'qiydi; `active`, `paymentStatus`, `plan`, `planExpiry` ni faqat super-admin o'zgartiradi; xodimlarni faqat o'z tashkiloti admini boshqaradi. Super-admin — custom claim (`superadmin: true`) yoki `admins/{uid}` hujjati orqali (qaror pastda, 5-savol);
  - `src/js/firebase-config.js` — `SUPER_ADMIN` olib tashlanadi;
  - `src/js/auth.js`, `src/js/db.js` — Firebase Authentication (email/parol yoki boshqa provayder — 5-savolga qarang); `hashPwd`, `passwordHash`, `rawPwd` olib tashlanadi; sessiya Firebase Auth token'idan olinadi;
  - `admin.html`, `superadmin.html`, `index.html` — escape, inline `onclick` → `addEventListener`, parol ko'rsatish o'chiriladi, eski brauzer ogohlantirishi (`<script nomodule>`, 9-javob);
  - `src/js/app.js` — `showToast` `textContent` bilan;
  - `src/ui/escape.js` (yangi) — yagona `escHtml` (`'` bilan);
  - `vendor/firebase/<versiya>/` + LICENSE (yoki SRI xeshli CDN), CSP `<meta>`;
  - `package.json` (minimal), `tests/security/*.test.js`;
  - `docs/SECURITY_SETUP.md` (yangi) — `firestore.rules` ni konsolga joylash, Authentication'ni yoqish, super-admin claim/hujjatini berish, eski super-admin parolini bekor qilish — qadam-baqadam (konsol amallarini egasi bajaradi);
  - `docs/AUTH_MIGRATION.md` (yangi) — mavjud foydalanuvchilarni ko'chirish yo'riqnomasi va parolni tiklash oqimi;
  - `docs/DATA_RESIDENCY.md` (yangi) — har bir shaxsiy maydon: qayerda saqlanadi, kim o'qiydi, nima uchun kerak, O'RQ-547 27¹-modda bo'yicha holati, P15 dagi ko'chirish rejasi.
- **Ma'lumotlarni minimallashtirish:** `fullName` (`firstName`+`lastName` dan takror) o'chiriladi; `employees.rawPwd`, `passwordHash` o'chiriladi; yangi shaxsiy maydon qo'shilmaydi. Mavjud hujjatlardan bu maydonlarni o'chirish — `docs/AUTH_MIGRATION.md` dagi qo'lda yoki skript bilan bajariladigan qadam.
- **Nima buzilishi mumkin:** mavjud foydalanuvchilar eski parol bilan kira olmaydi (yangi hisob yaratish/tiklash oqimi kerak); admin yangi xodim yaratganda client SDK admin sessiyasini almashtirib yuborishi (ikkinchi `firebase.initializeApp` instansiyasi bilan hal qilinadi); qat'iy qoidalar super-admin panelini bloklashi; CSP Firebase/Google Fonts'ni bloklashi; Auth hisobini o'chirish (xodimni o'chirish) Admin SDK talab qiladi.
- **Qanday tekshiriladi:**
  - XSS regressiya testlari (`<img src=x onerror=…>` komponent nomi, tashkilot nomi → matn sifatida);
  - Firebase Emulator'da `firestore.rules` testlari (`@firebase/rules-unit-testing`, faqat devDependency): anonim o'qish rad, boshqa tashkilot rad, o'zini aktivlashtirish rad, super-admin ruxsat;
  - `localStorage` ga soxta sessiya yozilganda ma'lumot olinmasligi;
  - `grep` bilan repoda parol/`rawPwd`/`SUPER_ADMIN` qolmaganini tekshirish;
  - `npm test` (mavjud 8 nuqta + xavfsizlik testlari) yashil.
- **Bog'liq xavflar:** R-S1…R-S5, R-14, R-15.

## P01 — Test poydevori va manbadan tekshirilgan rasmiy misollar

**Maqsad:** keyingi har qanday o'zgarishni o'lchab bo'ladigan qilish. Hisoblash natijasi o'zgarmaydi.

- **Fayllar:** `package.json` (`"test": "node --test tests/"`), `tests/cases/*.json` (format: `{id, title, source:{doc, section, page|sheet, cell}, status: "verified"|"unverified"|"pending", domain, modelSpec, expected:{y, uc, nu_eff, k, U, interval?}, tolerance, enabledIn?}`), `tests/run-cases.test.js` (`verified` — majburiy; `unverified`/`pending` — hisobotda ko'rsatiladi, xato bermaydi), `tests/i18n.test.js`, `tests/presets.test.js`, `tests/cases/DISCREPANCIES.md`, `docs/VALIDATION_MATRIX.md`, `CHANGELOG.md`, `ENGINE_VERSION = '1.0.0'` (hozirgi `calc.js` ga), `.github/workflows/test.yml`.
- **Etalon nuqtalar (10 ta test):**
  1. Zichlik ρ = m/V — `tests/fixtures/Zichlik_noaniqligi_hisobi.xlsx` (1 nuqta; juftlangan, korrelyatsiya, GUM H.2 tekshiruvi);
  2–4. Gazoanalizator KEDR-07 — `Noaniqlik_hisobi_gazoanalizator_KEDR-07.xlsx` (3 nuqta);
  5–9. Termometr MS-MK-3 — `Noaniqlik_hisobi_termometr_MS-MK-3.xlsx` (5 nuqta; o'quv namunasi, real laboratoriya ma'lumoti emas);
  10. Gazoanalizator 2-nuqta MC intervali `[−0,0111; 0,0469]` — `Qollanma_noaniqlik_gazoanalizator_C75QM.docx` dan, bo'lim/jadval havolasi bilan. Hozirgi dvigatel `[−0,0113; 0,0465]` beradi; tolerantlik JCGM 101 §8 (δ) bo'yicha belgilanadi. Agar o'tmasa — tuzatilmaydi, sababi tahlil qilinib egasiga ko'rsatiladi (P06 da hal qilinadi).
- **Kutilgan qiymatlar:** faqat `tests/fixtures/` dagi fayllardan, **katak havolasi bilan** (`Varaq!C12`). Usul: `.xlsx` ni devDependency kutubxona bilan o'qish **yoki** bir marta JSON'ga ko'chirish (havola bilan). Tanlov P01 boshida qilinadi; ko'chirilgan bo'lsa, qayta tekshirish skripti qoldiriladi. Tekshiriladi: y, u_c, ν_eff, k, U, muvofiqlik — `resultText` dan tashqari.
- **Rasmiy misollar (`docs/prompts` P02):** JCGM 100 H.1, H.2, H.3 (`pending` → P08); JCGM 101 §9.2–9.5; EA-4/02 S-misollari (raqamlash manbadan: S2 massa, S3 rezistor, S4 KMD, S5 termopara…); NIST UM qo'llanmasi (PDF qo'shilgach); Nordtest TR 537 (`pending` → P09); EURACHEM QUAM A1. Gemini T1–T18 raqamlari manba bilan solishtiriladi, farqlar `DISCREPANCIES.md` ga (masalan, T16 "EA-4/02 S1" havolasi noto'g'ri — RISKS R-02).
- **Hozirgi dvigatelda yiqilgan `verified` testlar tuzatilmaydi** — ro'yxat va sabab egasiga, tuzatish keyingi bosqichda roziligi bilan.
- **Nima buzilishi mumkin:** hech narsa (faqat testlar). Xavf — Excel'dan noto'g'ri ko'chirilgan qiymat; shuning uchun katak havolasi majburiy. `tests/verify-excel.js` dagi fayl nomi (`Noaniqlik_hisobi_gazoanalizator.xlsx`) haqiqiy fixture nomiga (`…_KEDR-07.xlsx`) mos emas — yangilanadi.
- **Qanday tekshiriladi:** `npm test` yashil; mutatsiya tekshiruvi (bitta konstanta o'zgartirilsa testlar qizaradi); CI ishlaydi.
- **Qabul:** kamida 10 ta `verified` misol, har birida manba sahifasi/katagi. **Bog'liq xavflar:** R-01, R-11, R-17.

## P03 — Dvigatelni `src/engine/` ga ajratish, birliklar, 2-tartibli hadlar

**Maqsad:** `calc.js` ni sof ES modullarga bo'lish, UI'dagi takroriy hisoblarni olib tashlash, sonli xavflarni yopish. API boshidan vektor chiqishga (P07) tayyor.

- **Fayllar:** `src/engine/**`, `docs/ENGINE_API.md` (JSDoc tiplar: `modelSpec`, `result`; `outputs[]` massivi — hozir bitta element), `src/report/rounding.js`, `src/js/calc.js` → yupqa moslik qatlami, `table.js`/`typeB.js`/`points.js` (hisob → `evaluate`), `index.html` (`<script type="module">` + `nomodule` ogohlantirish).
- **Ichida:**
  1. Har bir formula ustida `// Ref: JCGM 100:2008 §…`.
  2. Parser AST; c_i — simvolik hosila, sonli hosila zaxira va o'zaro tekshiruv; c_i = 0/NaN → ogohlantirish.
  3. **t-kvantil:** 1 ≤ ν ≤ 200, P ∈ {0,95; 0,9545; 0,99; 0,9973} uchun 1e-6 nisbiy aniqlik testi. **ν_eff kasr qoidasi: standart `floor`** (Excel bilan mos), `interpolate` — ixtiyoriy laboratoriya sozlamasi (`docs/prompts` P01 dagi `exact` varianti ham ixtiyoriy sifatida qo'shilishi mumkin). Qo'llanilgan qoida natijada va hisobotda yoziladi (JCGM 100:2008 G.4.1 Note 1). ν=5000 dagi sakrash yo'qotiladi.
  4. **Birliklar (P03 A):** `units.js` — SI o'lchamlik vektori, prefikslar, affin °C/K; AST bo'yicha o'lchamlik; birliksiz eski hisoblar avvalgidek, eslatma bilan. Ref: JCGM GUM-6:2020 §5.5 (P30: avvalgi "§11" havolasi xato edi — qaydnoma `docs/references/JCGM_GUM-6_2020-NOTES.md`).
  5. **2-tartibli hadlar (P03 B):** sonli Hessian (h — u(x_i) va masshtabga moslashuvchan), JCGM 100 5.1.2 Note hadlari; nochiziqlilik indeksi (> 1 % → ogohlantirish + MC tavsiyasi). **Standartda qo'shilmaydi**, faqat diagnostika; laboratoriya sozlamasi bilan yoqiladi. Test: Y = X², x̄ = 0 → u²(y) = 2u⁴(x).
  6. Manfiy dispersiya / |r| > 1 → xato.
  7. **Yaxlitlash** dvigateldan `src/report/rounding.js` ga ko'chiriladi, egasi qoidalari bilan (pastda, 7-javob): U ≤ 2 qiymatli raqam (0,0999↑ → 0,10), y — half away from zero (−0,125 → −0,13).
- **Nima buzilishi mumkin:** etalon nuqtalar ko'rinishi **faqat** 7-javobdagi ikki holat tufayli o'zgarishi mumkin — har biri CHANGELOG'da va test izohida alohida; boshqa har qanday farq — xato. `uc_state_v2` dagi `combined`/`points[].result` `resultText` siz bo'ladi → hisobot qatlami saqlangan natijani qayta yaxlitlaydi (eski maydonlar e'tiborsiz). GitHub Pages'da ES module yo'llari.
- **Qanday tekshiriladi:** P01 testlari (y, u_c, ν_eff, k, U 1e-9 nisbiy); `grep -r "document\|window\|localStorage" src/engine` bo'sh; Node'da `import {evaluate} from './src/engine/index.js'`; 11 ta shablon qo'lda P00 bilan solishtiriladi; saqlangan nuqtalar ochiladi. `ENGINE_VERSION` → 2.0.0, CHANGELOG.
- **Bog'liq xavflar:** R-02, R-03, R-04, R-08, R-10, R-12.

## P04 — Shablonlar dvigateli, saqlash qatlami, audit izi

**Maqsad:** yangi metodikani kod yozmasdan JSON shablon orqali qo'shish; versiyali, yo'qolmaydigan, auditlanadigan ma'lumot.

- **Fayllar:** `schemas/methodology.schema.json`, `src/templates/interpreter.js` (shablon → `modelSpec` → `evaluate`), `templates/builtin/*.json` (11 ta), shablon muharriri UI (DRAFT → REVIEWED → APPROVED, qulflangan maydonlar, yangi versiya orqali o'zgartirish), laboratoriya sozlamalari (P, k qoidasi `floor`/`interpolate`, yaxlitlash, qaror qoidasi, 2-tartibli hadlar, CMC rejimi), `docs/TEMPLATE_GUIDE.md`; `src/storage/` — `StorageAdapter`, `LocalAdapter` (IndexedDB), `RemoteAdapter` skeleti, `migrate.js` (`uc_state_v2` → IndexedDB; eski kalit o'chirilmaydi, `…_backup`), append-only audit jurnali + xesh zanjiri + yaxlitlikni tekshirish, JSON eksport/import.
- **Nima buzilishi mumkin:** foydalanuvchilarning brauzeridagi joriy ma'lumot — eng katta xavf; migratsiya testlari real `uc_state_v2` namunalari bilan. Rollar lokal rejimda faqat ogohlantirish darajasida (UI'da ochiq yoziladi). 5 ta yangi kutubxona shabloni (`docs/prompts` P05 §7) — manbalar (EURAMET cg-18, cg-17 va h.k.) `docs/references/` da bo'lmaguncha qo'shilmaydi.
- **Qanday tekshiriladi:** zichlik/gaz/termometr shablonlari Excel bilan mos; qolgan 8 tasi P03 natijasi bilan snapshot; migratsiya → bir xil natija; eksport → import → bit darajasida bir xil; audit zanjirida bitta yozuv o'zgartirilsa aniqlanadi.
- **Bog'liq xavflar:** R-09.

## P05 — Metrologik linter, import/eksport, hisobot shakllari, qaror qoidasi

> **Holat: P05a bajarildi (2026-11-18, `feat/p05a-linter`, ENGINE_VERSION 2.4.0)** — linter (`src/engine/linter/`, `docs/LINTER_RULES.md`), asoslangan qabul (audit zanjiri), hisobotdagi majburiy belgilar (R-05), model turi (R-07), i18n (R-13). **P05b bajarildi (2026-11-18, `feat/p05b-reports-io`, ENGINE_VERSION 2.5.0)** — import (`.xlsx` / `.csv`, Excel'dan qo'yish) va eksport (`.json` `uc-calc/1`, `.xlsx`, `.csv`), hisobot shakllari `src/report/` da (sertifikat ilovasi, sinov protokoli, byudjet asosnomasi, muvofiqlik bayonoti), SHA-256 (RFC 8785) va QR, qaror qoidasi (JCGM 106, ILAC G8 — verified). Ochiq qarorlar — `docs/RISKS.md` R-22; linter chegaralari — `docs/LINTER_RULES.md` §4. Qilinmagan: DCC XML, `/verify` sahifasi (P11).

- **Fayllar:** `src/engine/linter/` (X1–X12 + qo'shimcha qoidalar, har biri `{id, severity, ref, check}`), `docs/LINTER_RULES.md`; import (paste, `.xlsx`/`.csv` — SheetJS `vendor/` da), eksport (`.json`, `.xlsx`, `.csv`); hisobot shakllari (sertifikat ilovasi, sinov protokoli, byudjet asosnomasi, muvofiqlik bayonoti) — `src/report/`; pastki qism: ENGINE_VERSION, commit SHA, shablon ID/versiya, sana, kanonik JSON'dan SHA-256, QR (`vendor/qrcode`); qaror qoidasi: w = r·U, TUR, muvofiqlik ehtimoli, bir/ikki tomonlama chegaralar (JCGM 106 §7–9, ILAC G8).
- **Majburiy:** U = 0 va U < CMC hisobotda bloklanadi yoki aniq belgilanadi; barcha ogohlantirishlar va linter topilmalari hisobotda; ν qoidasi, seed, M, qaror qoidasi yoziladi; model turi (xato yoki qiymat+nominal) aniq — R-07; i18n'dan tashqari matnlar i18n'ga.
- **Nima buzilishi mumkin:** 9 nuqtada `error` darajasidagi topilma chiqmasligi kerak (chiqsa — qoida yoki etalon qayta ko'riladi, egasi bilan). Gazoanalizator qo'llanmasidagi asl protsedura xatolari (MPE byudjetda, nol nuqtada U = 0) qoidalarni ishga tushirishi kerak.
- **Qanday tekshiriladi:** har bir linter qoidasi uchun ijobiy/salbiy test; ko'p nuqtali hisobot Excel jadvali bilan mos; kanonik xesh kalitlar tartibiga bog'liq emas; JCGM 106 misollari (PDF qo'shilgach).
- **Bog'liq xavflar:** R-05, R-07, R-13.

## P06 — Monte-Karlo 2.0 (JCGM 101:2008)

> **Holat: bajarildi (2026-11-18, `feat/p06-montecarlo`, ENGINE_VERSION 2.6.0).** Generator — kengaytirilgan Wichmann–Hill (`src/engine/mc/rng.js`), taqsimotlar (`mc/distributions.js`), adaptiv protsedura §7.9.4 (n_dig = 2), simmetrik va eng qisqa interval, §8 tekshiruvi (δ/5), ko'p o'lchovli Gauss, linter M2–M4, Web Worker (`src/ui/mc/`). JCGM 101 §9.2–9.5 — verified. **Egasi qarorlari (2026-11-18, R-23):** 10-test majburiy (tolerans δ + 2·s_ref); ν ≤ 2 da mezon faqat interval; normal bo'lmagan korrelyatsiyada MCM natijasi berilmaydi (LPU amal qiladi); usul 3 — t₍n−1₎; GUM tekshiruvida δ/5. Laboratoriya sozlamalarida MC bo'limi va shablon sxemasida yangi taqsimotlar — qilindi. **Keyingi bosqichlarga:** ko'p o'lchovli t (JCGM 102:2011 §5.3.2) — P07; Firefox / Safari takrorlanuvchanligi — P13.


- **Fayllar:** `src/engine/montecarlo.js` (+ `rng.js`, `distributions.js`), Web Worker (progress bilan).
- **Ichida:** urug'li PRNG (JCGM 101 C.3 talablariga mos: kengaytirilgan Wichmann–Hill yoki xoshiro128**/Mersenne Twister — tanlov asoslanadi), seed hisobotga; taqsimotlar: normal, to'g'ri burchakli, uchburchak, trapetsiya, egri trapetsiya, arksinus, siljitilgan-masshtablangan t (§6.4.9), log-normal, eksponensial, ko'p o'lchamli normal (Cholesky, C.5); korrelyatsiya (normal bo'lmaganlar uchun cheklov ochiq); adaptiv M (§7.9.4, n_dig = 2); eng qisqa va simmetrik interval; §8 validatsiya.
- **Nima buzilishi mumkin:** RNG almashsa MC raqamlari o'zgaradi (10-test qayta baholanadi); Worker yo'llari.
- **Qanday tekshiriladi:** JCGM 101 §9.2–9.5 (`verified` bo'lsa); 10-test (`[−0,0111; 0,0469]`); bir xil seed → aynan bir xil natija; RNG statistik testlari. `ENGINE_VERSION` minor.
- **Bog'liq xavflar:** R-06, R-16.

## P07 — Ko'p o'zgaruvchili modellar (JCGM 102:2011)

> **P07b (2026-11-18, `feat/p07b-multivariate-rest`, ENGINE_VERSION 2.9.0):** R-24 qoldiqlari — oshkor bo'lmagan model h(Y, X) = 0 (§6.3; §9.5 verified), `atan2` (§9.3 MCM verified), eng kichik qamrov sohasi (m = 2, §7.7.4 verified), shablon muharririda `outputs`. **Egasi qarorlari (2026-11-19) kiritildi:** U_y — Annex B (U_x singular → LU + info MV2), Nyutondan keyin qoldiq tekshiruvi, cond₁(C_y) hisobotda, shablonda `implicit` (standart y⁽⁰⁾), ko'p chiqish + ko'p nuqta (yagona k yo'q; birgalikda — faqat k_p). Qolgan: oshkormas model uchun MCM (keyingi bosqich) va UI shakli, m > 2, nuqtalararo soha (R-24).
>
> **Holat: bajarildi (2026-11-18, `feat/p07-multivariate`, ENGINE_VERSION 2.7.0).** Vektor LPU (`src/engine/multivariate/`), qamrov sohasi (ellipsoid, to'g'ri burchakli), ko'p o'lchovli MCM (adaptiv §7.8, tekshiruv §8), ko'p o'lchovli t (§5.3.2 — Q-6 yopildi), `outputs[]`, hisobot / UI, MV-01, linter MV1. Verified: JCGM 102 Table 1–7 (GUF), 11; JCGM 100 H.2. **Qilinmagan (R-24):** oshkormas modellar (§6.3, §9.5), eng kichik qamrov sohasi (§7.7.4), `atan2` (§9.3 MCM). **Egasi qarori kerak:** MV1 chegarasi 0,5; r ni ko'rsatish formati.

> **P06 dan o'tgan vazifa (egasi qarori 2026-11-18, R-23):** juftlangan A tur kuzatuvlari uchun **ko'p o'lchovli t-taqsimot** t_ν(x̄, S/n) (JCGM 102:2011 §5.3.2 — PDF `docs/references/` da) Monte-Karloga qo'shiladi; shundan keyin normal bo'lmagan (t-taqsimotli) korrelyatsiyalangan kirishlarda MCM natija beradi (hozir — `mc_nonnormal_correlation`, LPU natijasi amal qiladi). Test manbasi — JCGM 102 §9 misollari.

- **Fayllar:** `src/engine/` — vektor chiqish, Jacobian, U_y = C·U_x·Cᵀ, ko'p o'lchamli MCM; UI: bir nechta formula, chiqishlar kovariatsiya matritsasi, qamrov sohasi.
- **Nima buzilishi mumkin:** P03 API'si vektorga tayyor bo'lmasa — katta refaktor (shuning uchun P03 da `outputs[]`). Bir o'lchamli natijalar o'zgarmasligi kerak.
- **Qanday tekshiriladi:** JCGM 102:2011 misollari (PDF egasi tomonidan qo'shiladi); JCGM 100 H.2 (R, X, Z — korrelyatsiya); bir o'lchamli holat P03 ga teng.

## P08 — Regressiya va kalibrlash egri chiziqlari, "U — diapazon"

- **Fayllar:** `src/engine/regression/` (OLS, WLS, GLS, WTLS; bashorat va teskari bashorat noaniqligi), U diapazon funksiyasi sifatida, UI.
- **Nima buzilishi mumkin:** yangi modul, mavjud hisobga ta'sir yo'q. ISO/TS 28037/28038 pullik — test manbasi 8-javob bo'yicha (a)/(b)/(c), aniq bo'lmaguncha `unverified`.
- **Qanday tekshiriladi:** JCGM 100:2008 H.3 (PDF'da bor), EURACHEM QUAM kalibrlash misollari (PDF'da bor), NPL/NIST ochiq hujjatlari.

## P09 — Top-down va empirik kattaliklar

> **Holat: bajarildi (2026-11-17, `feat/p09-top-down`, ENGINE_VERSION 2.2.0).** X11 va X12 linter o'rniga `src/engine/topdown/` ning `warnings[]` da (P05 da ko'chiriladi). ISO 21748 ga xos qism — `unverified`. Ochiq qarorlar — `docs/RISKS.md` R-20.

- **Fayllar:** `src/engine/topdown/` — u(R_w) QC'dan, u(bias) CRM/PT/recovery'dan (Nordtest TR 537), QUAM yondashuvlari, empirik kattaliklar; linter X11, X12 yoqiladi.
- **Nima buzilishi mumkin:** nisbiy va absolyut noaniqlik aralashishi; GUM rejimiga ta'sir yo'q. ISO 21748 pullik — 8-javob.
- **Qanday tekshiriladi:** Nordtest TR 537 ed.4 va EURACHEM QUAM misollari (sahifa havolasi bilan).

## P10 — Mikrobiologiya, tibbiy laboratoriya, namuna olish, sifatli testlar

> **Holat: bajarildi (2026-11-18, `feat/p10-micro-sampling-qualitative`, ENGINE_VERSION 2.3.0).** Namuna olish (UfS:2019) va sifatli testlar (AQA:2021) — verified; mikrobiologiya (ISO 19036) va tibbiy laboratoriya (ISO/TS 20914) — BETA / unverified. Ochiq qarorlar — `docs/RISKS.md` R-21.

- **Fayllar:** `src/engine/micro/` (Puasson, log₁₀ shkala), ISO 20914 (tibbiy laboratoriya) yondashuvi, `src/engine/sampling/` (dublikat usuli, (robust) ANOVA — EURACHEM UfS 2019), `src/engine/qualitative/` (aniqlash ehtimoli, LOD₅₀, noto'g'ri musbat/manfiy).
- **Nima buzilishi mumkin:** yangi modul; ISO 19036, ISO 20914, ISO 29201 pullik — 8-javob bo'yicha manba, aks holda `unverified`.
- **Qanday tekshiriladi:** EURACHEM UfS (egasi qo'shadi) va boshqa ochiq manba misollari.

## P11 — Etalonlar reestri, drift, CMC jadvali, QC kartalari, kalibrlash intervali

> **Holat: bajarildi (2026-11-18, `feat/p11-lab-registry`, ENGINE_VERSION 2.8.0).** `src/engine/lab/` (reestr, drift, CMC, QC, Westgard, interval), linter L1 / L2, `src/storage/registry.js` (audit, rol, sxema 2 → 3), `src/io/registry.js` (`uc-registry/1`, jadval importi), `src/ui/lab/` ("Laboratoriya" yorlig'i, "Reestrdan tanlash"), `src/report/lab.js`. Mavjud natijalar 2.7.0 bilan bit darajasida bir xil. Verified: ILAC P14, ILAC P10. Unverified: ISO/IEC 17025, NIST e-Handbook (sayt ochilmadi — mustaqil hisob), Westgard. Ochiq qarorlar — `docs/RISKS.md` R-25, `docs/LINTER_RULES.md` §4 #25–#28.

- **Fayllar:** reestr (kartochka, sertifikat nuqtalari, B tur manbasini reestrdan tortish, muddati o'tgan etalon → linter `error`), drift (u = |ΔC|/√3 sozlanadigan), CMC jadvali (diapazon/formula; U < CMC → sozlamaga ko'ra bloklash yoki ogohlantirish, avtomatik almashtirish yo'q), Shewhart X/R, Westgard qoidalari, s_Rw → P09, kalibrlash intervali (ILAC G24, faqat tavsiya). Hammasi `src/storage/` orqali lokal; Firebase'ga yozilmaydi; kalibrlanayotgan asbob MPE si manba sifatida taklif qilinmaydi.
- **Nima buzilishi mumkin:** saqlash hajmi; mavjud hisoblarga ta'sir yo'q.
- **Qanday tekshiriladi:** jadvalli testlar (Westgard, CMC chegarasi, drift), migratsiya testi. ILAC P10, G24, ISO 7870-2 manbalari kerak.

## P12 — PT va usul validatsiyasi

> **Holat: bajarildi (2026-11-19, `feat/p12-pt-validation`, ENGINE_VERSION 2.10.0).** `src/engine/pt/` (`uc-pt/1`), `src/engine/validation/` (`uc-validation/1`), `src/engine/stats/`, `src/storage/quality.js` (IndexedDB v2), `src/io/quality.js`, `src/ui/lab/quality*.js`, `src/report/pt.js`, `validation.js`. Verified: NIST e-Handbook §1.3.5.17.1, §7.4.3, §2.4.4, §1.3.5.3, §1.3.5.9 (D-22). Unverified: ISO 13528, ISO 5725-2 (Cochran), Eurachem PT Guide, Eurachem FfP (LOD/LOQ). Ochiq qarorlar — `docs/RISKS.md` R-26, `docs/LINTER_RULES.md` §4 #30. Mavjud natijalar 2.9.0 bilan bit darajasida bir xil.

- **Fayllar:** `src/engine/pt/` (E_n, z, z′, ζ; chegaralar), `src/engine/validation/` (Grubbs, Cochran, bir omilli ANOVA, recovery t-testi, chiziqlilik → P08, LOD/LOQ, top-down shablon qoralamasi).
- **Nima buzilishi mumkin:** yangi modul. ISO 13528, ISO 5725-2 pullik — 8-javob.
- **Qanday tekshiriladi:** qo'lda hisoblangan yoki manba misollari; P09 bilan bog'liqlik.

## P13 — Validatsiya paketi (ISO/IEC 17025:2017 §7.11.2)

> **P05 dan ko'chirilgan (egasi qarori, 2026-11-18):** build identifikatori — deploy'da `build.json` (commit SHA) va **versiyalangan modul URL'lari** (kesh: deploydan keyin ~10 daqiqa eski va yangi ES modullar aralashib, konsolda `export` xatosi chiqdi). CI / build qadami qo'shishdan oldin variantlar egasiga yoziladi (`docs/RISKS.md` R-22).

> **Holat: bajarildi (2026-11-19, `feat/p13-validation-package`; ENGINE_VERSION o'zgarmagan — 2.10.0, hisob natijalari P12 bilan bit darajasida bir xil).** Egasi qarorlari (2026-11-19): A — R-22 (b) versiyalangan deploy; B — R-24 brauzerlararo farq ≤ 1·10⁻¹⁴ qabul qilinadi, yaxlitlangan natija aynan bir xil. Qilindi: `docs/validation/` (8 hujjat + `rtm.map.json`; `VALIDATION_MATRIX.md` ko'chirildi), `scripts/validation-report.js`, `scripts/rtm.js`, `scripts/build-site.js`, `scripts/cases-snapshot.js`, `.github/workflows/deploy.yml`, `tests/crossbrowser/` (Playwright), `tests/crosscheck/num/`, `validation.html`, `docs/manual/{uz,ru,en}.md`, `docs/DEPLOY.md`. **Egasi qarorini / amalini kutadi:** `docs/RISKS.md` R-27 (istisnolar ro'yxati, oq ro'yxat, NUM natijalari, Pages manbasi …). **Qilinmagan:** PTB TraCIM (rejalashtirilgan), Safari (qo'lda, PQ), mustaqil tashqi ko'rib chiqish.

- **Fayllar:** `docs/validation/`, `validation-report.js` (test natijalaridan avtomatik), `ASSESSOR_FAQ.md`, izlanuvchanlik matritsasi (P01 dagi `VALIDATION_MATRIX.md` asosida), foydalanuvchi qo'llanmasi (3 tilda), README yangilash; NIST UM va (imkon bo'lsa) PTB TraCIM bilan o'zaro tekshiruv.
- **Qanday tekshiriladi:** har bir talab kamida bitta yashil testga bog'langan; mustaqil ko'rib chiqish.

## P14 — AI yordamchi (ixtiyoriy)

> **Holat: bajarildi (2026-11-20, `feat/p14-ai-assistant`; ENGINE_VERSION o'zgarmagan — 2.10.0).** Loyiha hujjati `docs/AI_DESIGN.md` (egasi tasdiqlagan). `src/ai/` (ruxsat ro'yxati, prompt shablonlari, javob validatori), `src/ui/ai/` + `ai.html` ("o'z kaliti", alohida CSP), `AI_DRAFT` holati, audit, `aiEnabled` (standart o'chiq). Dvigatel va hisobot qatlami o'zgarmagan; 91 misol bit darajasida bir xil. Shu PR da R-27 dan: "Kim" maydoni — rol ro'yxati; FAQ va cheklovlarning ruscha nusxasi. Tasdiq kutadi — `docs/RISKS.md` R-28.

- **Mazmun:** `docs/prompts` P13 bo'yicha (ISO/IEC 42001 tamoyillari). AI faqat tavsiya beradi (manba taklifi, linter topilmasini tushuntirish, shablon qoralamasi); hisoblash natijasini o'zgartirmaydi; har bir tavsiya foydalanuvchi tomonidan tasdiqlanadi va audit izida qayd etiladi.
- **Nima buzilishi mumkin:** shaxsiy yoki mijoz ma'lumotlarining tashqi AI xizmatiga chiqib ketishi — shaxsiy ma'lumot yuborilmaydi, yuboriladigan ma'lumot foydalanuvchiga ko'rsatiladi.
- **Qanday tekshiriladi:** AI o'chirilganda ham barcha funksiyalar ishlaydi; AI tavsiyasi tasdiqlanmaguncha hisobga kirmaydi.

## P16 — Interfeys 2.0

> **Holat: bajarildi (2026-11-20, `feat/p16-ui2`, ENGINE_VERSION 2.10.0 — o'zgarmagan).** P14 dan keyin (P14 birlashtirilgan `796bfed` ustiga). Dizayn tizimi (`src/css/tokens.css`), o'z-o'zidan joylangan shriftlar (Google Fonts yo'q), moslashuvchan qobiq (chap menyu / tor ustun / pastki navigatsiya, stepper, Ctrl+K), Natijalar ekrani va noaniqlik tasmasi, B tur varag'i, Laboratoriya ko'rinishi, "Hisobot" yorlig'i va bosma CSS, Vizual laboratoriya, kirish imkoniyati va skrinshot testlari. **Hisob o'zgarmagan** (91 misol bit darajasida bir xil). Chetga chiqishlar va ochiq qarorlar — `docs/RISKS.md` R-29.

### P16 dan keyingi ishlar (egasi qarorlari 2026-11-20, `docs/RISKS.md` R-29)

- **P16b — MCM gistogrammasi** — **bajarildi (2026-12-07, ENGINE 2.17.0):** dvigatelda `opts.histogram` (opt-in) → `result.histogram` (100 teng katak, 0,05 %–99,95 % kvantillar — ko'rsatish parametri, egasi qarori 2026-12-01; `HISTOGRAM` — yagona joy); sonli natija bit darajasida o'zgarmagan (snapshot 91 / 91, `--ignore` siz); Ref: JCGM 101:2008 §7.5.2; noaniqlik tasmasida va Vizual laboratoriyada ("Dvigatel gistogrammasi bilan solishtirish") haqiqiy gistogramma. **Rejada (alohida vazifa, egasi qarori bilan):** ko'p o'lchovli MCM (`multivariate/montecarlo.js`) uchun gistogramma — hozir yo'q.
- **Xavfsizlik PR'i (XAV-01) — `style-src 'unsafe-inline'` ni to'liq olib tashlash** — **bajarildi (2026-12-07, hisob o'zgarmagan):** index / admin / superadmin / ai da `style-src 'self'`; inline uslublar sinflarga (`src/css/admin.css` yangi); `tests/security/inline-style.test.js` dagi son — 0; brauzerda CSP buzilishi nazorati — `tests/crossbrowser/csp.js`, admin / superadmin ekranlari — `admin-cases.js` (`CHANGELOG.md` "[xavfsizlik] — XAV-01"). Egasi: birlashtirgandan keyin jonli saytda kirish / ro'yxatdan o'tish / admin / superadmin ni qo'lda ko'radi.
- **P21 — Kragten usuli** (avval "P17" deb rejalashtirilgan; egasi qarori 2026-11-21 — raqam o'zgardi) (QUAM:2012 Appendix E.2): solishtirish ko'rinishi (LPU o'rnini bosmaydi; farq hisobotda); kutilgan qiymatlar faqat QUAM ishlangan misolidan, sahifa havolasi bilan; minor versiya.

### Raqamlash (egasi qarori 2026-11-21) — P18 … P21

| Bosqich | Mazmun | Holat |
|---|---|---|
| **P18** | M9 — tibbiy laboratoriya: ISO/TS 20914:2019 bo'yicha validatsiya va kengaytirish (pastda) | **bajarildi (2026-11-23, ENGINE 2.12.0)** |
| **P19** | M8 — mikrobiologiya, ISO 19036 (loyiha hujjatidagi "P17" prompti) | **bajarildi (2026-12-09, ENGINE 2.22.0)** — `standard: 'ISO 19036:2019'` (§5–§9, Annex A, C, D) ishlangan misollar bilan; BETA olib tashlandi (standartsiz eski hisob — o'zgarmagan); D-27 — todo; KL-079 yopildi |
| **P20** | Audit (21.11.2026) bo'yicha P0 tuzatishlar — pastda | **bajarildi (2026-11-21)** |
| **P21** | Kragten usuli (QUAM:2012 Appendix E.2) — avvalgi "P17" | **bajarildi (2026-12-07, ENGINE 2.16.0)** — LPU bilan solishtirish ko'rinishi; Table A1.3, A2.3, A3.3 bilan verified |
| **P24** | Fizik chegara (`physicalBounds`) kiritish maydoni; ko'p chiqishli va oshkormas modelda MCM qarori (KL-187) | **bajarildi (2026-12-07, ENGINE 2.18.0)** — natija ekranidagi maydonlar, vektor hisobda avtomatik MCM va QORALAMA sharti, oshkormas modelda `mcm_unsupported`; shablonda ixtiyoriy chegara; `docs/RISKS.md` R-30 |
| **P27a** | Ko'p chiqishli hisobda chiqishga xos sozlamalar interfeysi (MPE, qaror qoidasi, CMC jadvali); regressiyadan x₀ ± u(x₀) ni GUM kirishiga uzatish (A oqimi) | **bajarildi (2026-12-08, ENGINE 2.19.0)** — pastda |
| **P27b** | Oshkormas model uchun Monte-Karlo (KL-187 qoldig'i); oshkormas modelda bir nechta noma'lum uchun chiqishga xos sozlamalar; P27a qoldiqlari (`x0Covariance` tekshiruvlari, A5) | **bajarildi (2026-12-09, ENGINE 2.20.0)** — pastda |
| **P27c** | ISO 11352:2025 §8.2.1 (karta turlari), §8.3.4 (recovery), Annex A (o'tish nuqtasi) | **bajarildi (2026-12-09, ENGINE 2.21.0)** — pastda |
| **P23** | Standartlar yangilanishi: M5 (ISO 11352:2025), M6 (ISO 21748:2017), M7 (ISO 28037:2026), ISO 5725-2:2025 | **bajarildi (2026-11-29, 2.13.0)** — pastda |
| **P23b** | Regressiya: x₀ ± U ekrani va hisoboti, ISO 28037:2026 7-band (GUM ga mos), TD-02 matni, 9-band da'vosi tekshiruvi | **bajarildi (2026-11-29, 2.14.0)** — pastda |
| **P22** | Interfeys qulayligi (audit P1) — 7 bosqich, pastda | P22-1 (2026-11-21), P22-2 (2026-11-27; 2.15.0), P22-3 (2026-11-30), P22-7 (2026-11-30), P22-4 (2026-12-01), P22-5 (2026-12-01), P22-6a (2026-12-02), P22-6b (2026-12-03) bajarildi |

Avvalgi yozuvlardagi "P17 — Kragten" (`docs/RISKS.md` R-29, `CHANGELOG.md` P16) endi **P21** deb o'qiladi. P16b (MCM gistogrammasi) va `'unsafe-inline'` xavfsizlik PR'i — raqamsiz, avvalgidek.

## P27a — Chiqishga xos sozlamalar va regressiyadan x₀ ± u(x₀) (A oqimi)

**Bajarildi (2026-12-08, ENGINE 2.19.0; mavjud natijalar o'zgarmagan — `cases-snapshot --compare` `--ignore` siz 91 / 91).** Egasi qarorlari (2026-12-08): **Q-27a** — CMC jadvali chiqishga xos; **Q-27b** — bitta egri chiziqdan olingan ikki x₀ ning korrelyatsiyasi hisoblanadi va taklif qilinadi, foydalanuvchi tasdiqlaydi, "(unverified — loyiha hosilasi)"; **Q-27c** — regressiya natijasi nusxa sifatida, faqat teskari baholash.

- **A qism:** B tur qadamidagi sozlamalar formasida chiqish tanlovi (`#sel-settings-output`) — maydonlar `outputs[j].settings` ga (`src/ui/flow/model.js::settingsPatch` / `settingsView` — yagona mexanizm); qaror qoidasi tasdig'i va model turi savoli har chiqish uchun (`report.js::vectorChoosers`); hisobotda har chiqishning muvofiqlik bloki (`sections.js::mvConformity`); `OUTPUT_SETTINGS` ga `cmcRows`, `cmcX`, `cmcRow`; `results[j].cmcCheck`; MV3 — CMC kalitlarida error.
- **B qism:** `src/engine/regression/link.js` (`x0Link`, `x0Covariance`), `src/ui/reglink/` ("Ko'proq" → "Regressiyadan olish…"), `typeB[].regression` nusxa yozuvi, linter RG1 / RG2, hisobot satri (`report/lab.js`), `uc-calc/1` da saqlanadi.
- **Testlar:** `tests/engine/p27a.test.js`, `tests/ui/{outputs-settings,reglink}.test.js`, `tests/report/p27a.test.js`, `tests/io/reglink.test.js`, `test:screens --only=p27a` (`tests/crossbrowser/p27a-cases.js`; CI da Firefox va WebKit ham). Talablar REQ-MVR-034, 035; REQ-REG-022, 023; REQ-LNT-018.
- **Qoldiq (`docs/RISKS.md` R-30, R-34):** oshkormas modelda bir nechta noma'lum uchun chiqishga xos sozlamalar interfeysi (P27b); x₀ kovariatsiyasi formulasi — manba misolisiz (unverified); RG1 da takrorlanuvchanlik manbasini aniqlash — nom bo'yicha (egasi tasdig'ini kutadi); polinom uchun x₀ kartasi; regressiyaga jonli bog'lanish — qilinmaydi (Q-27c).

## P27b — Oshkormas model uchun MCM va noma'lumga xos sozlamalar (A oqimi)

**Bajarildi (2026-12-09, ENGINE 2.20.0; y, u_c, ν_eff, k, U o'zgarmagan — `cases-snapshot --compare`: farq faqat `findings` da, 6 ta misolda yangi A5 info topilmasi).** Tavsiya etilgan variantlar qo'llandi (egasi tasdig'ini kutadi): **Q-27d (a)** — yaqinlashmagan sinov bo'lsa natija berilmaydi; **Q-27e** — har sinov LPU bahosidan boshlanadi.

- **A qism:** `implicit.js` — `compileImplicit` / `solveImplicit` / `implicitTrial` (LPU va MCM uchun bitta yechuvchi); `montecarlo.js` (bitta noma'lum) va `multivariate/montecarlo.js` (bir nechta) — har sinovda tenglama yechiladi; xato `implicit_mc_nonconvergence` { failed, M }; avtomatik MCM oshkormas modelda ham; `mcm_unsupported` / `implicit_mc_unsupported` — eskirgan.
- **B qism:** `src/ui/flow/model.js::outputTargets` — `settingsPatch` / `settingsView` bir nechta noma'lumli oshkormas modelda `implicit.unknowns[j].settings` bilan ishlaydi (yagona mexanizm); sozlamalar formasidagi chiqish tanlovi, natija ekranidagi model turi / qaror qoidasi tasdig'i, fizik chegara — shu orqali; MV3 oshkormas modelda ham (test).
- **C qism:** `x0Covariance` — `x0_link_zero_u`, `invalid_covariance` (`X0_R_EPS`); linter A5 `welch_correlated_inputs` (info; JCGM 100:2008 G.4.1).
- **Testlar:** `tests/engine/implicit-mcm.test.js`, `tests/engine/{p27a,linter,mcm-decision,implicit}.test.js`, `tests/ui/{outputs-settings,bounds,reglink}.test.js`, `tests/report/draft.test.js`, `test:screens --only=p27b` (`tests/crossbrowser/p27b-cases.js`; CI da Firefox va WebKit ham). Talablar REQ-MVR-036…038; REQ-REG-024; REQ-LNT-019; REQ-AUD-013 (yangilangan).
- **Qoldiq (`docs/RISKS.md` R-30 — P27b bandi; KL-198, KL-199):** manbada oshkormas MCM son qiymati yo'q (unverified); 10 noma'lumli holatda M = 10⁶ ≈ 41 s (zaxira kichik), adaptiv rejimda undan uzoq; shablon sxemasida `implicit.unknowns[].settings` yo'q; ISO 11352 Annex A — P27c; "§" yozuvini bir xillashtirish — P29b.

## P27c — ISO 11352:2025: nazorat kartasi turlari, recovery, o'tish nuqtasi (A oqimi)

**Bajarildi (2026-12-09, ENGINE 2.21.0; yangi maydonsiz hisoblar bit darajasida o'zgarmagan — `cases-snapshot --compare` 92 / 92).**

- `control_limits.chart` (`mean` ÷ 3, `range` ÷ 3,69, `acceptance` ÷ √3 — §8.2.1; `standards.js::ISO11352_CHART_DIVISORS`); recovery havolasi §8.3.4 Formula (11)–(12); `spec.transition` — o'tish nuqtasi c_T (Annex A, faqat ma'lumot; `transition.js`), info `transition_scale_mismatch`.
- UI: ustada karta turi tanlovi va "O'tish nuqtasi" kartasi (faqat ISO 11352 rejimida); hisobot — karta turi va c_T satri.
- Testlar: fixture'lar `tests/fixtures/iso11352-2025/{C.4,C.5,A.3}.json`, `tests/engine/topdown-iso11352.test.js`, `tests/ui/topdown.test.js`. Talablar REQ-TDN-036…038.
- **Qoldiq / savollar:** D-26 (C.5 — manba oraliq yaxlitlashi) — todo qoladi (egasi qarori 2026-12-09); "≥ 6 recovery" — `recovery_n_lt_6` qo'shildi (egasi qarori 2026-12-09); absolyut / nisbiy qismlarga ajratilgan U (Annex A ning to'liq qo'llanishi) — qilinmagan.

## P28 — Ichki shablonlarni tasdiqlash paketi (B oqimi)

**Bajarildi (2026-12-08; hisob o'zgarmagan, `ENGINE_VERSION` o'zgarmagan; hech bir shablon holati / mazmuni o'zgarmagan).** Egasi qarori (2026-12-08): A oqimi (P26) bilan parallel — `src/`, sahifalarga tegilmaydi; paketni Claude Code tayyorlaydi, tasdiqni egasi qo'yadi.

- `schemas/approval.schema.json` (`uc-approval/1`), `templates/approvals/` (yozuvlar — egasi; `_example.json`), `scripts/approval-packet.js` → `docs/templates/approval/` (45 paket + README), `scripts/approve-template.js` (faqat `transition()` orqali), `docs/templates/APPROVAL_CHECKLIST.md` (band ID lari, §5 oqim), REQ-APR-001…008.
- **Q-28d (2026-12-08):** C2.1 — mustaqil, manbasi kuzatiladigan hisob (Excel / standart misoli / qo'lda; ma'lumot namunaviy bo'lishi mumkin); APPROVED izohida `asos: …; ma'lumot: …`; SP-04 paketida `blocking` savol P1 (G1 fixture ↔ standart matni — egasi); holatga bog'liq testlar kutilgan holatni `templates/approvals/*.json` dan oladi.
- **Egasi bajaradi:** 1) nashr yillarini (va bandlarni) yozuvlarga kiritish; 2) birinchi nomzodlar uchun REVIEWED; 3) verified misoli bor shablonlar (`legacy-density`, `legacy-gas_analyzer`, `legacy-thermometer`, `SP-04`) uchun APPROVED. Qolgan shablonlar APPROVED uchun laboratoriyaning real hisobini kutadi (APPROVAL_CHECKLIST §2–3).

## P29a — Ishga tushirish infratuzilmasi: jonli sayt tutun-testi, qaytarish, reliz (B oqimi)

**Bajarildi (2026-12-08; hisob o'zgarmagan, `ENGINE_VERSION` o'zgarmagan).** Egasi qarori (2026-12-08): A oqimi (P24 → P26 → P27) bilan parallel — `src/`, sahifalar, CSP ga tegilmaydi; kirish rejimi `open-test` qoladi.

- `tests/crossbrowser/live.js` — jonli sayt tutun-testi (faqat o'qish; `npm run test:live`); `deploy.yml` → `smoke` job (deploy'dan keyin, uch brauzer, `--expect-sha`); qaytarish — `workflow_dispatch` kirishi `ref`; `release.yml` + `scripts/release-notes.js` (faqat qo'lda); action'lar commit SHA bilan + Dependabot; `docs/DEPLOY.md` §4.1, §5, §7, §9; REQ-DEP-001…010.
- **Egasi bajaradi:** Pages manbasi → "GitHub Actions", `PAGES_DEPLOY = actions`; birinchi deploy'dan keyin `smoke`; birinchi reliz; Safari / haqiqiy telefon (R-29); Firestore qoidalari konsol bilan solishtiruvi.
- **Keyin:** P29b — band yozuvini "§" ga bir xillashtirish (alohida, oxirida).

## P20 — Audit (21.11.2026) bo'yicha P0 tuzatishlar

> **Holat: bajarildi (2026-11-21, ENGINE_VERSION 2.11.0 — sonli natijalar o'zgarmagan; 91 snapshot bit darajasida bir xil, yangi `mcm` maydonidan tashqari).** Manba: "UncertaintyCalc — to'liq audit va yakuniy ishlar ro'yxati (21.11.2026)" (egasining hujjati) va egasi qarorlari (2026-11-21). Topshiriqda "P18 (M9) tugagandan keyin" deyilgan — P18 repoda yo'qligi sababli P20 P16 (`8155257`) ustida bajarildi; P18 birlashtirilganda `src/engine/evaluate.js`, `CHANGELOG.md` va `ENGINE_VERSION` da ziddiyat bo'lishi mumkin (R-30).

- **MET-01 — LPU → MCM avtomatik qaror qoidasi:** `src/engine/mcm-decision.js` → `result.mcm = { required, reasons }` ((a) nochiziqlilik / c_i = 0; (b) normal bo'lmagan manba \|c_i\|u(x_i)/u_c > 0,50; (c) asimmetrik taqsimot / fizik chegara; (d) ν_eff < 6 — chegaralar loyiha qarori); avtomatik MCM (Web Worker, adaptiv, n_dig = 2), holat satri, hisobotda sabablar va §8 natijasi; linter M5 `mcm_required`; `autoMcm` sozlamasi.
- **VAL-02 — "QORALAMA" suv belgisi:** majburiy rekvizit bo'sh yoki talab qilingan MCM bajarilmagan → har sahifada suv belgisi va sababi; aks holda "Yakuniy".
- **UX-05, 07, 08, 09; MET-04:** `placeholder="null"`, bitta bildirishnoma (3 s, `aria-live`), amal paneli, chap menyu, namuna qiymatlari matn sifatida.
- **SEC-01, UX-14 (qisman):** "bepul va ochiq kodli" / "MIT" olib tashlandi (litsenziya yopiq); "talablari asosida ishlab chiqilgan"; sonlar dinamik.
- **SEC-02:** majburiy rozilik (`consentVersion`, `consentAt` — boshqa yangi maydon yo'q), `privacy.html`, `terms.html` (loyiha — yurist tasdig'ini kutadi), `firestore.rules`.
- **Qanday tekshirildi:** `npm test`; `cases-snapshot --compare … --ignore '(^|\.)mcm(\.|$)'` (91 / 91); `npm run test:rules` (32 / 32); `npm run test:screens` (Chromium, 54 skrinshot); bosma PDF (suv belgisi va holat har sahifada).
- **Qoldiq:** `docs/RISKS.md` R-30.

## P22 — Interfeys qulayligi (audit 21.11.2026: P1 ishlari 7–16 va AI-01, AI-02, AI-04)

> Manba: "UncertaintyCalc — to'liq audit va yakuniy ishlar ro'yxati (21.11.2026)", A va F bo'limlari (egasining topshirig'i, 2026-11-21). Har bosqich — alohida PR; egasi saytda sinab ko'rgach keyingisi. **Hisob o'zgarmaydi:** `src/engine/` ga tegilmaydi (2-bosqichdagi `suggestMethod` bundan mustasno — faqat tavsiya); ENGINE_VERSION faqat 2-bosqichda minor +1.

| Bosqich | Mazmun | Holat |
|---|---|---|
| **P22-1** | Yagona "Yangi hisob" oqimi (UX-01, UX-02, UX-04): sozlash oynasi yo'q, P — formuladan, N — jadvaldan, namunalar katalogda, 5 qadam, har qadamda bitta asosiy tugma | **bajarildi (2026-11-21)** — egasi sinovini kutadi |
| **P22-2** | Menyu (3 guruh, 9 band) va usul maslahatchisi `src/engine/method-advisor.js` (UX-03); usul tanlovi Model qadamida; "Validatsiya hisoboti" — sozlamalar oynasida | **bajarildi (2026-11-27; P23 / P23b dan keyin yangi asosga moslandi 2026-11-30 — ENGINE 2.15.0, hisob o'zgarmagan)** — chetlanishlar va savollar bo'yicha egasi qarorlari 2026-11-27 (R-32); egasi sinovini kutadi |
| **P22-3** | Natija ekrani (UX-06, UX-07): karta birinchi ekranda, topilmalar, byudjet, "Ko'proq" menyusi | **bajarildi (2026-11-30; hisob o'zgarmagan)** — egasi qarorlari 2026-11-30 (R-32) |
| **P22-4** | B tur ixcham jadval (UX-13), birliklar | **bajarildi (2026-12-01; hisob o'zgarmagan)** — egasi qarorlari 2026-12-01 (R-32) |
| **P22-5** | Shablonlar katalogi (UX-12): qobiq ichida, filtrlar, o'qiladigan formulalar | **bajarildi (2026-12-01; hisob o'zgarmagan; shablon xeshlari o'zgarmagan)** |
| **P22-6a** | Atamalar lug'ati (`docs/GLOSSARY.md`), ekrandagi texnik so'zlar → "Hisob haqida" oynasi, o'nlik ajratgich, laboratoriya turi → standart hisobot shakli (UX-10, UX-11, UX-15; VAL-03) | **bajarildi (2026-12-02; hisob o'zgarmagan)** — egasi qarorlari 2026-12-01 (o'nlik ajratgich) va 2026-12-03 (atamalar, CSV, ⓘ oynasi, M) — R-32 |
| **P22-6b** | Birinchi kirish yo'riqnomasi (`#tour`, 4 qadam), tanishtiruv sahifasida auditoriya bo'yicha 3 blok (UX-14, UX-16) | **bajarildi (2026-12-03; hisob o'zgarmagan)** |
| **P22-7** | AI yordamchiga tez tuzatishlar (AI-01, AI-02, AI-04): tushuntirish va manba taklifi AI'siz | **bajarildi (2026-11-30; hisob o'zgarmagan)** — R-28 bo'yicha egasi qarorlari 2026-11-30 |
| **P22-9** | "Tushuntirish" bloki bosma hisobotga **ixtiyoriy ilova** sifatida (egasi qarori 2026-12-01): standart holatda o'chiq; "avtomatik izoh — natijaga ta'sir qilmaydi" belgisi bilan; hisob hujjati (`uc-calc/1`) va uning xeshiga kirmaydi | **bajarildi (2026-12-03; hisob o'zgarmagan)** |
| **P22-8 / P26** | "Saqlangan hisoblar" alohida ekrani: barcha rejimlar, versiyalar, qidiruv / filtr, doimiy "o'zgartirilgan" sanasi; U-01 tuzatildi (egasi qarori 2026-12-08: ishga tushirishdan oldin to'liq) | **bajarildi (2026-12-08; hisob o'zgarmagan)** |

**O'lchanadigan maqsad (1-bosqichga tegishlisi — `npm run test:screens` da avtomatik):** Bosh sahifa → Model (sozlash ekranisiz); shablondan natijagacha bosishlar ≤ 3; 5 qadam; har qadamda bitta asosiy tugma. Qolgan ko'rsatkichlar (natija kartasi birinchi ekranda, menyu ≤ 9 band, "Hisobot" bitta joyda) — 2- va 3-bosqichlarda.

**P22-1 — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-1"; sof model `src/ui/flow/model.js`; talablar REQ-UXF-001…005. **Qanday tekshirildi:** `npm test`; `npm run test:screens` (Chromium, 66 skrinshot); `src/engine/`, `src/report/` — `git diff` bo'sh. **Qoldiq va qarorlar:** `docs/RISKS.md` R-32.

**P22-2 — nima qilindi:** `CHANGELOG.md` "[2.13.0] — P22-2"; dvigatel — `suggestMethod` (faqat tavsiya, yangi chegara yo'q); menyu modeli `src/ui/shell/model.js` (`MENU` — 9 band; eski kalitlar `menu: false`); usul qatori `src/ui/method/`; talablar REQ-UXF-007…009. **Qanday tekshirildi:** `npm test`; `cases-snapshot --compare` 91 / 91; `npm run test:screens` (1440×900 da menyu aylantirishsiz). **Qoldiq va qarorlar:** `docs/RISKS.md` R-32 (P22-2; egasi qarorlari 2026-11-27).

**P22-3 — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-3"; natija ekrani tartibi `src/js/report.js::render` (karta + holat chizig'i → nuqtalar bo'limi → muvofiqlik → topilmalar → KPI → byudjet → kirish; o'ng panel — sozlamalar va MCM); "Ko'proq" menyusi `src/ui/results/menu.js`; talablar REQ-UXF-010, 011. **Qanday tekshirildi:** `npm test`; `npm run test:screens` (uch holat × o'lchamlar — karta birinchi ekranda, "Hisobot" bitta); `cases-snapshot --compare` 91 / 91; `src/engine/`, `src/report/` — `git diff` bo'sh. **Qoldiq va savollar:** `docs/RISKS.md` R-32 (P22-3).

**P22-5 — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-5"; katalog — qobiq ichidagi yorliq `#tab-templates` (`#templates-screen` yo'q; `App.showScreen('templates')` — moslik); filtrlar va saralash — `src/ui/tpl/filter.js`; o'qiladigan formula — `src/ui/tpl/formula.js` (dvigatel tokenizatori orqali; shablon fayllari va xeshlari o'zgarmagan); ixcham karta + "Batafsil". **Egasi qarorlari (2026-12-01):** formulada manbadagi bo'sh joylar aynan saqlanadi (faqat belgi almashadi); "Muharrir" yozuvi qoladi (tugma nomlari — P22-6a lug'atida); bo'sh natijadagi tozalash tugmasi qidiruvni ham tozalaydi ("Qidiruv va filtrlarni tozalash" / "Filtrlarni tozalash"); sarlavha ostidagi izoh (`tpl_catalog_sub`) olib tashlandi; qo'llanmaga band qo'shildi. **Qoldiq:** "lokal nusxa" matni — P22-6a; Firefox / Safari — egasi qo'lda ko'radi.

**P22-6a — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-6a"; `docs/GLOSSARY.md` (28 atama; taqiqlangan sinonimlar testda shu fayldan o'qiladi) va lug'at matnlarining kanonik shaklga keltirilishi; texnik so'zlar ekrandan olib tashlandi, "Hisob haqida" oynasi (`#btn-calc-info` → `#calc-info`; `src/ui/shell/model.js::calcInfoRows`); o'nlik ajratgich — `src/report/number-format.js`, `env.decimalSep`, `window.UCDecimal` (uz, ru — vergul; en — nuqta; sozlama `decimalSep`); laboratoriya turi `labType` → standart hisobot shakli (`resolveForm`, `formChosen` migratsiyasi) va katalog filtri; talablar REQ-UXF-018…021. **Qanday tekshirildi:** `npm test`; `cases-snapshot --compare` 91 / 91; `src/engine/` — `git diff` bo'sh; nuqta rejimida hisobot HTML'i asos commit bilan bayt darajasida bir xil (95 ko'rinish); `npm run test:screens` (Chromium; uz — vergul, en — nuqta; ⓘ oynasi klaviatura bilan). **Egasi qarorlari (2026-12-03):** s_R / R_w nomlari va "qamrov ehtimoli taxminan 95 %" — qabul; ru «заключение о соответствии» qaytarildi (ГОСТ ISO/IEC 17025-2019 7.1.3, 7.8.6; «заявление» — taqiqlangan sinonim); CSV — til bo'yicha, `decimalSep` ga bog'lanmaydi (JSON, xlsx — doim nuqta); ⓘ oynasidan "o'zgartirilgan" qatori olib tashlandi; M uchun U+202F — qabul, boshqa sonlarga mingliklar ajratgichi qo'shilmaydi. **Qoldiq:** `docs/RISKS.md` R-32 (P22-6a) — hisobning doimiy "o'zgartirilgan" sanasi (alohida vazifa: sxema + migratsiya, eski yozuvlarda null), laboratoriya ekranlari va grafik yozuvlaridagi sonlar hali nuqta bilan; Firefox / Safari.

**P22-6b — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-6b"; qisqa yo'riqnoma — `src/ui/tour/` (sof model + ko'prik), `src/css/tour.css`, belgi `uc_tour_v1`; tanishtiruv sahifasi bloklari — `src/ui/home/model.js::audienceBlocks` (ma'lumotdan; standart shifrlari konstantalardan); "Qanday ishlaydi" P22-1 oqimiga moslandi; `REQ-UXF-022`, `023`; `test:screens` — `onboarding-cases.js` (CI da Firefox va WebKit ham). **Qilinmagan:** video / animatsiyali tanishtiruv, kontekstli yordam pufakchalari, narxlar; bosma ilova va "Saqlangan hisoblar" ekrani — keyingi bosqichlar.

**P26 (avvalgi P22-8) — nima qilindi:** `CHANGELOG.md` "[ilova] — P26"; U-01 — `stateOrigin: 'app'` belgisi (`src/js/state.js`, `src/storage/migrate.js`); yozuv modeli — `src/storage/calculations.js` (ish / versiya; `CALC_STATE_SCHEMA` 4); ekran — `src/ui/saved/` (`filter.js` sof, `app.js`), `#tab-saved`; talablar REQ-UXF-025…028. **Qanday tekshirildi:** `npm test`; `test:screens` (`--only=saved`, `--only=main` — Chromium); `cases-snapshot --compare` `--ignore` siz 91 / 91; ikki xesh fayli o'zgarmagan. **Qoldi:** `docs/RISKS.md` R-32 (P26 bo'limi).

**P22-4 — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-4"; B tur qadami — jadval (`src/js/typeB.js::renderTable`, ≥ 720 px) va ro'yxat (`renderList`, telefon), birlik qoidasi (`unitInfo`), varaq — avvalgi karta tanasi; "Ko'proq" menyusi — P22-3 mexanizmi umumlashtirildi; sozlamalar — ochiladigan bo'lim; talablar REQ-UXF-014, 015. **Qanday tekshirildi:** `npm test`; `npm run test:screens` (uch holat × 3 o'lcham × 2 mavzu); `cases-snapshot --compare` 91 / 91; `src/engine/`, `src/report/` — `git diff` bo'sh. **Qoldiq va qarorlar:** `docs/RISKS.md` R-32 (P22-4; egasi qarorlari 2026-12-01 — birlik farqida faqat belgi, ν — u(xᵢ) katagida belgi). Keyingi kichik PR — Ma'lumotlar jadvalidagi hover qatori kontrasti.

**P22-7 — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-7"; AI qamrovi (a) shablon qoralamasi va (b) sertifikat bilan cheklandi (`PAYLOAD_SHAPES`, promptlar, sxemalar — faqat toraytirildi); deterministik "Tushuntirish" (`src/ui/explain/`, barcha rejimlar) va "O'xshash shablonlardan manba taklifi" (`src/ui/sources/`); R-28 qarorlari: "kalibrlanayotgan asbob" savoli (`mpe_source_uut`), oy nomlari lug'ati, almashinuv muddati 15 daqiqa; talablar REQ-UXF-012, 013, REQ-AIA-003 / 008–011 yangilandi. **Qanday tekshirildi:** `npm test`; `cases-snapshot --compare` 91 / 91 bit darajasida bir xil; `src/engine/`, `src/report/` — o'zgarmagan (dvigatel xeshi o'sha); `npm run test:screens` (Chromium, 90 skrinshot — xatosiz); Chromium da tutun-testi (natija ekrani, manba taklifi oynasi). **Egasi javoblari (2026-12-01):** builtin DRAFT dan taklif — maqul; bosma ilova — P22-9; birlik qoidasi (ikkala tomonda bo'lsa aniq mos, biri yo'q bo'lsa "birlik tekshirilmagan"); saqlash bloklanmaydi, `AI_DRAFT → DRAFT` bloklanadi; ko'p nuqtada "Tushuntirish" faqat joriy nuqta uchun. **Nima qoldi:** AI oynasi (yoqilgan holat) va reestrdagi kirish nuqtasi real brauzerda qo'lda ko'rilmagan (jsdom testlari); Firefox / Safari.

**P22-9 — nima qilindi:** `CHANGELOG.md` "[ilova] — P22-9"; belgi "Tushuntirishni ilova sifatida qo'shish" `#rs-report-dialog` da (`src/ui/report/app.js`; `sessionStorage` `uc_report_doc_v1.explainAnnex`, standart o'chiq); ilova bo'limi — `src/report/forms.js::annexHTML` (`buildReport` ga ixtiyoriy `o.annex`; HTML ni UI qatlami `UCExplain.annexHTML` bilan tayyorlaydi); ulash — `src/js/report.js` (`gumAnnex`, `modeAnnex`); bosma uslubi — `print.css` (`break-before: page`); talab REQ-UXF-024. **Qanday tekshirildi:** `npm test` (yangi `tests/report/annex.test.js`, `tests/ui/report-annex.test.js`, `tests/io/annex.test.js`); `report-snapshot --check` — 95 / 95 mos (ilovasiz hisobot bayt darajasida o'zgarmagan); `cases-snapshot --compare` 91 / 91; `src/engine/` — `git diff` bo'sh; `npm run test:screens` (Chromium; yangi `annex-cases.js` — oyna, A4, bosma emulyatsiyasi, PDF sahifalari + 1). **Talqinlar va qoldiq:** `docs/RISKS.md` R-32 (P22-9) — ko'p chiqishli / oshkormas modelda ham ilova (ekranda tushuntirish bor); Firefox / WebKit — CI da.

## P15 — O'zbekistondagi server (hosting qaroridan keyin)

- **Mazmun:** Node.js servis `src/engine/` ni **aynan o'zi** import qiladi; `POST /api/v1/evaluate` (mustaqil qayta hisob va solishtirish), `POST /api/v1/certificates` (tasdiqlash, xesh, QR, saqlash), `GET /verify/{id}` ochiq tekshirish sahifasi; PostgreSQL (append-only jadvallar), TLS, zaxira nusxa, autentifikatsiya va rollar; `RemoteAdapter` ulanadi; shaxsiy ma'lumotlarni Firebase'dan ko'chirish (`docs/DATA_RESIDENCY.md` rejasi bo'yicha) — Firebase'da faqat anonim ID qoladi; pd.gov.uz reestri bo'yicha yo'riqnoma.
- **Oldindan kerak:** hosting provayderi qarori (UZINFOCOM, Uztelecom va h.k.), domen, elektron imzo qarori (E-IMZO).
- **Nima buzilishi mumkin:** brauzer va server natijalari farqi (bitta engine kodi bilan oldini olinadi); ko'chirish vaqtida login uzilishi.
- **Qanday tekshiriladi:** server va brauzer 10 ta etalon testda bit darajasida bir xil; ko'chirishdan keyin Firebase'da shaxsiy maydon qolmaganini skript bilan tekshirish.

---

## Bosqichlar bog'liqligi

```
P02 ── P01 ── P03 ─┬─ P04 ─┬─ P08 ── P09 ── P10 ── P05 ─┬─ P06 ── P07
                   │       │                            ├─ P11
                   │       │                            └─ P12 (P09 ham kerak)
                   │       └─ (P08–P10 P05 siz: warnings[] + src/js/report.js)
                   └───────────────────────── P13 ── P14
                                              P15 (hosting qaroridan keyin; P03 + P04 talab qilinadi)
```

*2026-11-17 gacha:* P08, P09, P10 va P11 P05 dan keyin rejalashtirilgan edi; yangi tartib yuqoridagi "Bajarish tartibi" da.

## Egasining javoblari (2026-11-11)

1. **Bosqichlar:** shu rejadagi P01–P13 ketma-ketligi va raqamlash qabul qilindi; `docs/prompts` talablari yuqoridagi xarita bo'yicha qo'shildi; P14, P15 yangi. Tartib: **P02 birinchi**, keyin P01, P03…
2. **Excel va qo'llanmalar** `tests/fixtures/` da. Kutilgan qiymatlar shu fayllardan, katak havolasi bilan. `.xlsx` o'qish uchun kutubxona faqat devDependency (saytga yuklanmaydi), yoki qiymatlar bir marta JSON'ga havola bilan ko'chiriladi.
3. **9 ta etalon nuqta** = zichlik 1 (`Zichlik_noaniqligi_hisobi.xlsx`) + gazoanalizator 3 + termometr 5. Gazoanalizator 2-nuqta MC intervali `[−0,0111; 0,0469]` (qo'llanmadan) — alohida **10-test**.
4. **Firestore:** eng yomon holat ("test mode", ochiq) deb qabul qilinadi. P02 da `firestore.rules` repoga yoziladi, joylash `docs/SECURITY_SETUP.md` da qadam-baqadam; konsol amallarini egasi bajaradi.
5. **Autentifikatsiya:** Firebase Authentication'ga o'tiladi — parollar faqat Firebase Auth'da; `rawPwd` va o'z xeshlarimiz o'chiriladi; super-admin — custom claim yoki Firestore qoidalari, mijoz kodida login/parol yo'q; mavjud foydalanuvchilar uchun parolni tiklash oqimi (email yoki admin orqali) va migratsiya yo'riqnomasi. Shaxsiy ma'lumotlarni O'zbekistondagi serverga ko'chirish — P15. Hozircha yangi shaxsiy maydon qo'shilmaydi, mavjudlari minimallashtiriladi.
6. **ν_eff kasr:** standart `floor` (Excel bilan mos); `interpolate` — ixtiyoriy laboratoriya sozlamasi; qo'llanilgan qoida hisobotda yoziladi (JCGM 100:2008 G.4.1 Note 1).
7. **Yaxlitlash:** U ko'pi bilan 2 qiymatli raqam — 0,0999 yuqoriga → **0,10** (0,100 emas). y — **round half away from zero** (Excel ROUND bilan mos): −0,125 → −0,13. Etalon nuqtalar ko'rinishi faqat shu ikki holat tufayli o'zgarsa ruxsat; har bir o'zgarish CHANGELOG'da va test izohida alohida.
8. **Manbalar:** egasi qo'shadi — JCGM 102, JCGM 106, JCGM GUM-6, ILAC P14, ILAC G8, EURACHEM UfS, NIST Uncertainty Machine qo'llanmasi; COOMET R/GM/32 — ichki fonddan. Pullik ISO'ga tayanadigan funksiyalar uchun test manbasi: (a) ochiq manbalar (GTC/MSL, NIST), (b) egasi bergan laboratoriya misollari, (c) mustaqil qo'lda hisob (Excel). Manba aniq bo'lmaguncha `unverified`.
9. **Brauzerlar:** ES modules (2018+) yetarli; eski brauzerlarni qo'llab-quvvatlash shart emas; index sahifasida juda eski brauzer uchun oddiy ogohlantirish.

## P02 bo'yicha egasining qarorlari (2026-11-13) — quyidagi ochiq savollarga javob

1. **Kirish usuli — (a) sun'iy email** `<login>@users.<loyiha-domeni>`, faqat Firebase Auth ichida; haqiqiy email/telefon qo'shilmaydi. Parolni tiklash faqat admin orqali: admin ikkinchi `firebase.initializeApp` instansiyasi bilan xodimga yangi hisob yaratadi; Auth'dagi eski hisobni o'chirish — `docs/SECURITY_SETUP.md` dagi qo'lda qadam.
2. **Super-admin — custom claim** (`superadmin: true`), `scripts/set-superadmin-claim.mjs` (Admin SDK, devDependency, egasining kompyuterida); `.gitignore` da `serviceAccount*.json`, `*.key.json`; qoidalarda `request.auth.token.superadmin == true`.
3. **Tarif noma'lum** — yechim Spark'da ishlashi shart, Cloud Functions yo'q; tekshirish yo'li `docs/SECURITY_SETUP.md` 0-qadamda.
4. **O'RQ-1125 (26.03.2026):** mahalliy saqlash majburiyati endi faqat biometrik, genetik va telekom operatorlari foydalanuvchilari ma'lumotlariga — P15 zaruriyati yuridik qayta baholanadi (`docs/DATA_RESIDENCY.md`); minimallashtirish tamoyili o'zgarmaydi.

## Ochiq savollar (P02 boshida hal qilinadi — javoblar yuqorida)

1. **Firebase Auth va email (5-javob ↔ CLAUDE.md zidligi).** Firebase'ning email/parol provayderi email talab qiladi, hozir esa email umuman saqlanmaydi; email qo'shish "yangi shaxsiy maydon qo'shilmaydi" qoidasiga zid. Variantlar:
   - (a) **Sun'iy email** `login@users.<loyiha-domeni>` (shaxsiy emas, faqat Auth ichida). Parolni tiklash faqat admin orqali: admin xodimga yangi vaqtinchalik parol beradi → bu Admin SDK (Cloud Functions yoki egasi lokal ishlatadigan skript) talab qiladi. Tashkilot admini parolini super-admin tiklaydi.
   - (b) **Haqiqiy email** (ixtiyoriy maydon) — email orqali tiklash ishlaydi, lekin yangi shaxsiy ma'lumot Google serverlariga yoziladi (O'RQ-547 — P15 gacha).
   - (c) **Telefon (SMS) auth** — telefon allaqachon bor, lekin SMS pullik va Firebase Blaze tarifi kerak.
   Tavsiya: (a), Cloud Functions'siz — xodim parolini tiklash uchun admin eski hisobni o'chirib yangisini yaratadi (ikkinchi app instansiyasi orqali); Auth'dagi eski hisobni o'chirish `docs/SECURITY_SETUP.md` dagi qo'lda qadam. Qaror egasida.
2. **Super-admin:** custom claim (Admin SDK bilan bir martalik lokal skript, egasi ishga tushiradi) yoki `admins/{uid}` hujjati (faqat konsoldan yaratiladi, qoidalar uni tekshiradi). Tavsiya: `admins/{uid}` — server/skriptsiz. Qaror egasida.
3. **Firebase tarifi:** Cloud Functions va Emulator'dan tashqari test uchun Blaze kerak bo'lishi mumkin. Hozirgi tarif (Spark/Blaze)?

## P18 — M9 (ISO/TS 20914:2019): validatsiya va kengaytirish

> **Holat: bajarildi (2026-11-23, ENGINE_VERSION 2.12.0).** Asos — `4a4416f` (P20). `uc-medical/1` dan boshqa rejimlar natijalari bit darajasida o'zgarmagan (91 / 91 snapshot). PR ochilgan, egasi ko'rib chiqadi (merge qilinmagan).

- **Dvigatel** (`src/engine/medical/index.js`): daraja qo'llanish oralig'i (A.2.3), aniqlik turi (§6.3), lotlar bo'yicha pooled u_Rw (A.8), bir xil tizimlar (A.4), davrlar (A.7), u_bias CRM dan va ahamiyatlilik testi (C.5), log₁₀ shkala (A.10), ruxsat etilgan noaniqlik (§5.2), sanoq (§6.10); `medical_unverified` / `unverified: true` olib tashlandi.
- **Etalon testlar:** `tests/fixtures/iso20914/G1…G11.json` (egasi bergan qiymatlar; band havolasi bilan) → `tests/engine/medical.iso20914.test.js`; analitik — `tests/engine/medical.test.js`; shakl va hisobot — `tests/ui/special.test.js`.
- **UI / hisobot:** "Maxsus rejimlar → Tibbiy laboratoriya" kengaytirildi (uz / ru / en); hisobot A.1 jadvali shaklida, §5.6 bo'limi, bias va yaxlitlash bayonotlari; `SP-04` v0.2.0 — G1 orqali "manba bilan mos".
- **Qanday tekshirildi:** `npm test`; `cases-snapshot --compare` (91 / 91); `template-validation --check`; `rtm --write`; Chromium da shakl va hisobot (G1, G2, G9, G11 ma'lumoti bilan).
- **Qoldiq / egasiga savollar:** `docs/RISKS.md` R-31 — D-23 (G9, ikki qator), proporsional bias talqini, `apply` standarti, sanoq.

### Egasi qabul qilgan qarorlar (P18)

| Sana | Qaror |
|---|---|
| 23.11.2026 | **M9: `half_up`** — U oddiy yaxlitlash bilan 2 ta qiymatli raqamgacha (ISO/TS 20914 §5.4, Option B); `up` (ILAC P14) — sozlama; y — U xonasigacha, round half away from zero (o'zgarmagan); bayonot hisobotda. M8 (P19) uchun ham shu qoida. |
| 23.11.2026 | M9 test misollarining yagona manbasi — egasi bergan ISO/TS 20914:2019 Annex A / C qiymatlari; PDF repoga joylanmaydi; qiymat / tolerans o'zgartirilmaydi. |

## P23 — Standartlar yangilanishi: ISO 11352:2025, ISO 21748:2017, ISO 28037:2026, ISO 5725-2:2025

> **Holat: bajarildi (2026-11-29, ENGINE_VERSION 2.13.0).** Manba — egasi 2026-11-26 da olgan litsenziyalangan nusxalar (repoda saqlanmaydi). Audit jadvali (A1–A10), D-24 va kritik qiymatlar ilovasi — `tests/cases/DISCREPANCIES.md` (D-P23); qarorlar va qoldiq — `docs/RISKS.md` R-33.

- **M5 (ISO 11352:2025):** `standard: 'ISO 11352:2025' | 'NT TR 537 ed.4'` (maydon yo'q — avvalgi hisob); PT: 1,25·s_R/√n_p (Formula (8)); ogohlantirishlar `rw_n_lt_20`, `crm_runs_lt_6`, `pt_samples_lt_6`; misollar C.1, C.2 — verified.
- **M6 (ISO 21748:2017):** `standard: 'ISO 21748:2017'` — Formula (14)–(15), n_r (11-band, Table 1), `invalid_precision`; misol C.1 — verified; u(δ̂), n_r > 1 — manba misolisiz.
- **M7 (ISO 28037:2026):** havolalar yangilandi; E.2.2 — verified; E.3.2 — a, b, χ², to'g'ri baholash (u(x₀) bilan) mos, u(a), u(b), u(a, b) — **D-24** (todo).
- **ISO 5725-2:2025:** faqat havolalar; kritik qiymatlar jadvali egasiga chiqarildi (solishtiruv kutilmoqda).

**Keyingi bosqichlarga (doiradan tashqari):**

| Ish | Manba | Holat |
|---|---|---|
| ISO 11352:2025 Annex A — diapazonni absolyut / nisbiy qismlarga ajratish, o'tish nuqtasi | ISO 11352:2025 Annex A | rejalashtirilgan |
| Target control chart'lar | ISO 11352:2025 | rejalashtirilgan |
| ISO 28037:2026 9-band — x va y ning to'liq kovariatsiyasi (dasturda yo'q) | ISO 28037:2026 9-band | rejalashtirilgan |
| ~~Regressiya ekranida u(x₀) kiritish maydoni~~ | ISO 28037:2026 §10.3 | bajarildi (P23b) |
| ISO 21748:2017 §7.3 — laboratoriya s_r tekshiruvi mezonini matn bilan solishtirish | ISO 21748:2017 §7.3.1–7.3.2 | egasidan mezon kerak |
| Juft Grubbs testi; kritik qiymatlarni Table 5–6 bilan solishtirish natijasi | ISO 5725-2:2025 §8.3.4–8.3.5 | egasi solishtiradi |

**Egasi javoblari (2026-11-29):** (1) yangi top-down hisoblar uchun standart — **ISO 11352:2025**; `NT TR 537 ed.4` tanlov sifatida qoladi. (2) Mavjud verified natijani o'zgartiradigan farq topilsa — eski xatti-harakat **"legacy" rejim** sifatida saqlanadi, yangi hisoblar yangi formulada; major versiya kerak emas. (3) D-24 — ISO 28037:2026 7-banddagi GUM ga mos algoritm **P23b** da yoziladi (ungacha `wtls.js` o'zgarmaydi, WTLS `unverified`, 4 ta todo-test qoladi).

**Savollar (tarix):** (1) yangi top-down hisoblar uchun standart qiymat `ISO 11352:2025` bo'lsinmi (hozir shunday, `DEFAULT_TOPDOWN_STANDARD`) yoki `NT TR 537 ed.4`? (2) kelajakda audit mavjud verified natijani o'zgartiradigan farq topsa — tuzatib major versiya, yoki "legacy" rejim? (P23 da bunday farq topilmadi — hamma tuzatish yangi `standard` maydoni ortida.) (3) D-24: 2026-nashrdagi GUM ga mos algoritmni P23b da yozamizmi?

## P23b — Regressiya: x₀ ± U, ISO 28037:2026 7-band (GUM ga mos), TD-02, 9-band da'vosi

> **Holat: bajarildi (2026-11-29, ENGINE_VERSION 2.14.0).** P23 dan qolgan to'rt band shu bosqichda yopildi. D-24 — yopildi (`tests/cases/DISCREPANCIES.md`); qarorlar va qoldiq — `docs/RISKS.md` R-34.

| Band | Nima qilindi | Holat |
|---|---|---|
| x₀ ± U — regressiya ekrani va hisobot | `spec.evaluation` (`regression/evaluation.js`): teskari baholash (ISO 28037:2026 §10.2, Formula (9)–(10)) va to'g'ri baholash (§10.3, Formula (10)–(11)); natija kartasi, byudjet (a, b, kovariatsiya, y₀ / x₀ ulushi), ν — guruhlangan Welch–Satterthwaite (yagona qoida); `chi2_failed`, `x0_extrapolation`, `b_zero`; 3 tilda | bajarildi |
| ISO 28037:2026 7-band (GUM ga mos) | `uncertaintyMethod: 'gum-consistent'` (`regression/gdr.js`, §7.2.1, Annex F); maydon yo'q — `'ts2010-approx'` (avvalgi natija); E.3.2 — verified | bajarildi |
| TD-02 shabloni | matn yangilandi (ISO 21748:2017 §10 Formula (14)–(15), 11-band Table 1; n_r, p, n izohi), versiya 0.1.0 → 0.2.0, DRAFT; hisob o'zgarmagan | bajarildi |
| ISO 28037 9-band da'vosi | repo bo'ylab qidirildi: UI, i18n, hisobot, README, qo'llanmada "qo'llab-quvvatlanadi" degan da'vo **topilmadi**; `fit.js` izohi aniqlashtirildi; 9-band — kelajakdagi bosqich | bajarildi |

**Qolganlar (kelajakdagi bosqichlar):** ISO 11352:2025 Annex A va target control chart'lar; ISO 28037:2026 9-band (to'liq kovariatsiya); saqlangan hisoblar uchun alohida ekran (P22-2, 2-savol); polinom (2-, 3-daraja) uchun x₀ ± U kartasi (hozir faqat to'g'ri chiziq — polinomda mavjud bashorat jadvallari); x₀ ± u(x₀) ni GUM modeliga kirish kattaligi sifatida uzatish.

**Egasi javoblari (2026-11-29):** (1) x₀ ± U — faqat regressiya yorlig'i va hisobotda qoladi. (2) ν uchun **bitta qoida** — Welch–Satterthwaite, komponentlar guruhlab (JCGM 100:2008 G.4.1): regressiya bloki u²_reg = c(a)²u²(a) + c(b)²u²(b) + 2c(a)c(b)u(a, b) — bitta komponent, ν_reg = N − 2 (OLS, s_{y/x} qoldiqlardan) yoki ∞ (WLS / x–y regressiya); u(y₀) = s_{y/x}/√p — o'sha blok bilan bitta dispersiya bahosi (umumiy ν = N − 2, QUAM:2012 E.4); mustaqil u(y₀) — ν_y0 = p − 1 (o'z takrorlaridan) yoki ∞ (B tur); k = t_P(⌊ν_eff⌋), hammasi ∞ → k = 2. Karta va jadval bitta funksiyadan; laboratoriya sozlamasi qo'shilmaydi.

**Keyingi bosqich (egasi qarori 2026-11-29):** x₀ ± u(x₀) ni GUM modeliga kirish kattaligi sifatida uzatish (QUAM:2012 misollaridagi kabi: grafikdan topilgan konsentratsiya → suyultirish modeli) — rejalashtirilgan.

**Savollar (tarix):** (1) regressiya natijasi (x₀ ± U) Model qadamidagi asosiy natija kartasida ham ko'rinsinmi, yoki faqat regressiya yorlig'ida (hozir — faqat regressiya yorlig'i va uning hisobotida)? (2) OLS da p ta takror bo'lganda ν = N − 2 qo'llandi (taklif bo'yicha); laboratoriya sozlamasi sifatida boshqa qoida kerakmi?

