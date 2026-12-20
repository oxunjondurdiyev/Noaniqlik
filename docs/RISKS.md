# UncertaintyCalc — texnik xavflar reyestri (P00 audit)

> Holat: `4296f9c` (2026-11-11). Har bir xavf kod joyi bilan ko'rsatilgan. "Tekshirildi" — P00 sessiyasida Node'da ishga tushirib tasdiqlangan.
> Jiddiylik: **K** — kritik (akkreditatsiyada himoya qilib bo'lmaydi yoki ma'lumot sizib chiqadi), **Y** — yuqori, **O** — o'rta, **P** — past.
> "Gemini" belgisi — `docs/audit/gemini-audit-2026-11.md` da ham aytilgan, lekin bu yerda kod bo'yicha mustaqil tasdiqlangan.

## Xulosa jadvali

| ID | Xavf | Jiddiylik | Bosqich |
|---|---|:-:|:-:|
| R-S1 | Firestore qoidalari noma'lum / "test mode"; barcha shaxsiy ma'lumotlar ochiq bo'lishi mumkin | K | P02 |
| R-S2 | Super-admin login/paroli mijoz kodida ochiq | K | P02 |
| R-S3 | Xodim parollari Firestore'da ochiq matnda (`rawPwd`) | K | P02 |
| R-S4 | Sessiya imzosiz, `localStorage` da — qo'lda yasash mumkin | K | P02 |
| R-S5 | XSS: `showToast` va `index.html` `pending-org-info` da escape'siz `innerHTML` | Y | P02 |
| R-19 | Regressiya: WTLS/GLS/polinom va "U — diapazon" unverified; loyiha qarorlari egasi tasdig'ini kutadi | Y | P08 → egasi |
| R-20 | Top-down: barcha loyiha qarorlarini egasi tasdiqladi (2026-11-17, 2026-11-18); usta jonli saytda ko'rib chiqildi; ISO 21748:2017 — P23 da C.1 bilan tekshirildi; ochiq — u(δ̂), n_r > 1 va laboratoriya s_r tekshiruvi (§7.3) uchun manba misoli (R-33) | O | P09, P23 (ochiq: manba misolisiz qismlar — R-33) |
| R-21 | Maxsus rejimlar: mikrobiologiya (ISO 19036) — P19 da yangi hisob uchun yopildi (ISO 19036:2019, ENGINE 2.22.0; qoldiq — D-27, SP-03); standartsiz eski hisob — BETA (tibbiy laboratoriya — P18 da ISO/TS 20914:2019 misollari bilan tekshirildi, R-31); robust ANOVA — qayta tiklangan algoritm; sifatli testlarda interval usuli — egasi qaror qildi (2026-11-18): Wilson standart, Clopper–Pearson sozlama | Y | P10 → egasi (BETA manbalari) |
| R-01 | Etalon Excel fayllar repoda yo'q; testlar faqat yaxlitlangan satrni tekshiradi | K | P01 |
| R-02 | Sonli hosila qadami h; nochiziqli modelda c=0 → u_c=0 | Y | P03 |
| R-03 | t-kvantil: ν `floor` qilinadi, ν=5000 da sakrash, `erf` approksimatsiyasi | O | P03 |
| R-04 | Yaxlitlash dvigatel ichida; manfiy sonlarda assimetriya; ROUNDUP 3 raqam ko'rsatadi | Y | P03/P05 |
| R-05 | Chop etilgan hisobotda ogohlantirishlar (U=0, U<CMC) yo'q | K | P05a (yopildi) |
| R-06 | Monte-Karlo: xorshift32, qat'iy seed, adaptiv M yo'q, korrelyatsiya yo'q | Y | P06 (yopildi) |
| R-07 | Muvofiqlik `|y|` ni xato deb faraz qiladi | Y | P05a, P05b (yopildi) |
| R-08 | Manfiy dispersiya jimgina 0 ga kesiladi | O | P03 |
| R-09 | `localStorage` versiyasiz, migratsiyasiz; saqlangan natijalar dvigatel versiyasiz | Y | P04 |
| R-10 | B tur u_B UI'da dvigateldan mustaqil qayta hisoblanadi | O | P03 |
| R-11 | Preset va test ma'lumotlari ikki joyda | O | P01 |
| R-12 | Parser: `:` → bo'lish, `e` konstanta, birliklar yo'q | O | P03 |
| R-13 | i18n'dan tashqari qattiq matnlar; admin sahifalari bir tilli | O | P05a (yopildi) |
| R-14 | CDN skriptlar SRI'siz, CSP yo'q | O | P02 |
| R-15 | Trial limiti va to'lov holati faqat mijoz tomonda | O | P02 |
| R-16 | MC asosiy oqimda — M=10⁶ da UI qotadi | P | P06 (yopildi — MC qismi) |
| R-17 | Me'yoriy hujjatlarning yarmi `docs/references/` da yo'q | Y | P01 |
| R-18 | Bitta asbob korrelyatsiyasi: butun sertifikat U si r = 1 bilan — ayirma modellarida U kam baholanadi | Y | P04b (yopildi) |
| R-23 | Monte-Karlo 2.0: egasi qarorlari bajarildi; ko'p o'lchovli t — **yopildi (P07, 2.7.0)**; brauzerlararo takrorlanuvchanlik — **yopildi (P13, egasi qarori B — R-24)**; qoldiq — log-normal unverified, Safari qo'lda (PQ) | O | P06, P07 → P13 |
| R-24 | Ko'p o'zgaruvchili modellar: P07b da oshkormas model (U_y — Annex B), `atan2`, eng kichik soha (m = 2), shablonda `outputs` / `implicit`, ko'p chiqish + ko'p nuqta bajarildi; egasi qarorlari (2026-11-19) kiritildi; qoldiq — oshkormas model uchun MCM (keyingi bosqich) va UI shakli, m > 2 da eng kichik soha, nuqtalararo soha; sonli tafsilotlar tasdiq kutadi | O | P07, P07b → egasi qarori |
| R-25 | Laboratoriya reestri (P11): loyiha qarorlarini egasi tasdiqladi (2026-11-18); NIST e-Handbook §6.3.2 va Westgard 1981 manbalari 2.8.1 da solishtirildi (`docs/references/nist-ehandbook-6.3.2/`, `westgard-1981-NOTES.md`) — **yopildi**; ochiq — faqat ISO/IEC 17025 §6.4–6.5, §7.7.1 (pullik) | O | P11 (ochiq: ISO/IEC 17025 — pullik) |
| R-26 | PT va usul validatsiyasi (P12, 2.10.0): NIST misollari verified; **egasi qarorlari kiritildi (2026-11-19)** — PT chegaralari + 10⁻¹² tolerans, s_b² < 0 → 0, Grubbs, Cochran / LOD (unverified belgisi bilan), L3 (info, yoqildi), ν(s_I) Welch–Satterthwaite; ochiq — faqat manbalar (ISO 13528 / 5725-2 pullik); **P30 (2.20.1):** Eurachem PT Guide 2021 va FfP 2025 bilan solishtirildi — PT ballari / chegaralari / 0,3·σ_pt mos, LOD blank usuli Misol 4 bilan tekshirildi | O | P12 (ochiq: ISO 13528, ISO 5725-2) |
| R-22 | Hisobot shakllari, qaror qoidasi, import/eksport: **build identifikatori — yopildi (P13: `build.json` + `?v=<sha>`; egasi Pages manbasini o'tkazadi — `docs/DEPLOY.md`)**; ochiq — ISO/IEC 17025 rekvizitlari, GOST ekvivalentligi | O | P05b, P13 |
| R-27 | Validatsiya paketi (P13): **egasi qarorlari kiritildi (2026-11-20)** — istisnolar ro'yxati (a), oq ro'yxat + ommaviy hisobot (a), NUM toleransi vaqtincha, deploy (a), semver qoidasi (CHANGE_CONTROL §1), "Kim" → rol ro'yxati (b), RTM `manual` (a); ochiq — NUM natijalari va qo'llanmasi, Pages manbasi (egasi), Safari, TraCIM, tashqi ko'rib chiqish | O | P13 → P14 bilan |
| R-28 | AI yordamchi (P14; P22-7 da qamrov toraytirildi — 2026-11-30): AI faqat (a) shablon qoralamasi va (b) sertifikat uchun, standart holatda o'chiq, hisoblamaydi; hisob holati tashqariga yuborilmaydi; tasdiq kutgan 1–5-bandlar egasi qarorlari bilan yopildi (2026-11-30); P22-7 savollariga egasi javob bergan (2026-12-01); qoldiq — hujjatdagi shaxs ismlari, chet el xizmati (yuridik baho egasida), brauzerdagi kalit | O | P14, P22-7 |
| R-29 | Interfeys 2.0 (P16): dizayn qarorlari va qoldiq — MCM gistogrammasi — **yopildi (P16b, 2026-12-07)**, Kragten ko'rinishi — **yopildi (P21, 2026-12-07)**, `style-src 'unsafe-inline'` — **yopildi (XAV-01, 2026-12-07)**, Space Grotesk da kirill yo'q, o'ng panel chegarasi 1180 px, 12 pt bosma hajmi; Safari va real qurilmalar qo'lda ko'rilmagan | P | P16 → egasi qarorlari |
| R-30 | Audit (21.11.2026) bo'yicha P0 tuzatishlar (P20, 2.11.0): LPU → MCM qaror qoidasi (chegaralar — loyiha qarori; 9 etalon nuqtaning hammasida MCM talab qilinadi), "QORALAMA" belgisi, rozilik va huquqiy sahifalar (yurist tasdig'ini kutadi); P18 (M9) dan oldin bajarildi — birlashtirishda ziddiyat bo'lishi mumkin | O | P20 (bajarildi; qoldiq ochiq) |
| R-31 | M9 (P18, 2.12.0): ISO/TS 20914:2019 PDF repoda yo'q — etalon qiymatlar egasidan (G1–G11); **D-23** (G9: ikki qatorda oxirgi xona — egasi qabul qildi 24.11.2026, manba nuansi); manba misolisiz qismlar (proporsional bias — loyiha talqini, egasi qabul qildi; vaznli pooling, sanoq — ochiq); loyiha parametrlari (n < 20, lot nisbati 2, eng yaqin o'rtacha) | O | P18 → egasi |
| R-32 | Yagona "Yangi hisob" oqimi (P22-1, hisob o'zgarmagan): sessiya paneli olib tashlandi, P formuladan, N jadvaldan; ochiq — parametr nomi faqat formulada, shablonda formula qulflangan (ajratish — `detachState`, 2026-11-24), oshkormas modelda sinxronlanmaydi, eski CSS / i18n kalitlari tozalanmagan, Firefox / Safari da ko'rilmagan; **P22-2:** menyu 9 band, usul maslahatchisi (faqat tavsiya) — qarorlar tasdiqlangan (2026-11-27); **P22-3:** natija ekrani tartibi va "Ko'proq" menyusi — qarorlar tasdiqlangan (2026-11-30); **P22-4:** B tur jadvali va birliklar — egasi qarorlari 2026-12-01; **P22-6a:** atamalar lug'ati, o'nlik ajratgich (egasi qarori 2026-12-01), "Hisob haqida" oynasi, laboratoriya turi — egasi qarorlari 2026-12-03 (atamalar, CSV, ⓘ, M); qoldiq — doimiy "o'zgartirilgan" sanasi; **P22-6b:** qisqa yo'riqnoma va tanishtiruv sahifasi bloklari — egasi qarorlari 2026-12-03 (bloklar tarkibi, PT belgisi, CSP / Firebase Auth); **P22-9:** "Tushuntirish" bosma hisobotga ixtiyoriy ilova — egasi qarori 2026-12-01 (standart o'chiq, hisob hujjati va xeshiga kirmaydi); **P26:** saqlangan hisoblar — barcha rejimlar, versiyalar, alohida ekran, U-01 tuzatildi (2026-12-08); qoldiq — pastdagi bo'lim | P | P22-1 → P22-9 |
| R-33 | Standartlar yangilanishi (P23, 2.13.0): ISO 11352:2025, ISO 21748:2017, ISO 28037:2026, ISO 5725-2:2025 — litsenziyalangan nusxa egasida, repoda yo'q; **D-24** (ISO 28037:2026 E.3.2 — WTLS da u(a), u(b), u(a, b) ≈ 1 % kichik, todo); 3 ta savolga egasi javob berdi (2026-11-29): standart qiymat `ISO 11352:2025`, farqda "legacy" rejim, D-24 → P23b; ISO/IEC Guide 98-5:2026 (GUM-5) — nashr tasdiqlandi, matn kutilmoqda | O | P23 (ochiq: D-24 → P23b, Table 5–6 solishtiruvi, ISO 21748 §7.3) |
| R-34 | Regressiya x₀ ± U va GUM ga mos x–y regressiya (P23b, 2.14.0): D-24 yopildi; avvalgi yaqinlashuv "legacy" (eski hisoblarda ≈ 1 % kichik noaniqlik — belgi bilan); ν — yagona qoida (guruhlangan Welch–Satterthwaite) va kartaning joyi — egasi qarorlari 2026-11-29; 9-band yo'q | O | P23b (ochiq: polinom uchun karta; 9-band); P27a — x₀ ni GUM kirishiga uzatish bajarildi (ochiq: ikki x₀ kovariatsiyasi — unverified; oynada boshqa y₀ — egasi tasdig'ini kutadi) |

### P06 natijasi (2026-11-18, branch `feat/p06-montecarlo`, ENGINE_VERSION 2.6.0)

| ID | Holat | Nima qilindi | Qoldiq xavf |
|---|---|---|---|
| R-06 | **yopildi** | Generator — kengaytirilgan Wichmann–Hill (JCGM 101 C.3.3; aniqlik isboti va testlar); urug' natijada, hisobotda va UI da (o'zgartiriladi); taqsimotlar JCGM 101 §6.4 bo'yicha (trapetsiya, egri trapetsiya, eksponensial, log-normal qo'shildi); adaptiv M (§7.9.4); korrelyatsiya (ko'p o'lchovli Gauss; normal bo'lmaganda natija berilmaydi); A tur usul 3 — t₍n−1₎; §9.2–9.5 misollari verified | R-23 |
| R-16 | **yopildi (MC)** | Web Worker + progress + bekor qilish; worker'siz bo'laklab. Chromium: M = 10⁶ — 1,0 s, asosiy oqimda eng uzun to'xtash 12 ms | `appState.set` dagi to'liq `JSON.stringify` va qayta chizish — o'zgarmagan (past ustuvorlik) |
| R-05 | o'zgarmadi | MC topilmalari (M2–M4) ham bosma hisobotda; LPU tasdiqlanmasa MCM intervali natija sifatida | — |

#### R-23. Monte-Karlo 2.0: egasi qarorlari (2026-11-18) va qoldiq xavf (O)

Egasi qarorlari (savollar va javoblar — `tests/cases/DISCREPANCIES.md` Q-3, Q-5…Q-8):

| # | Masala | Qaror | Holat |
|---|---|---|---|
| 1 | 10-test, n_dig = 2 (Q-3) | (b): tolerans = δ + 2·s_ref; qo'llanma qiymati o'zgarmaydi; test majburiy | bajarildi (2,9·10⁻⁴ / 2,3·10⁻⁴ — D-04) |
| 2 | ν ≤ 2 da mezon (Q-5) | avtomatik faqat interval uchlari; hisobotda "u(y) aniqlanmagan (ν ≤ 2), faqat qamrov intervali" | bajarildi |
| 3 | Normal bo'lmagan korrelyatsiya (Q-6) | natija berilmaydi; topilmada "LPU natijasi amal qiladi"; ko'p o'lchovli t — P07 | **yopildi (P07, 2.7.0):** juftlangan A tur kuzatuvlari — t_ν(x̄, S/n), ν = n − N (JCGM 102:2011 §5.3.2); n ≤ N → `mc_t_dof`; boshqa normal bo'lmagan korrelyatsiyada avvalgidek natija berilmaydi |
| 4 | A tur usul 3 (Q-7) | t₍n−1₎ — tasdiqlandi | bajarildi |
| 5 | §8.2 (Q-8) | GUM tekshiruvida δ/5, oddiy MCM da δ; erishilgan tolerans hisobotda; δ ga tushirish — laboratoriya sozlamasi, belgi bilan | bajarildi |

Qarorlarning oqibatlari (egasi bilishi kerak):

- **n_dig = 2 va δ/5 birga ko'p hisobda M chegarasiga (10⁷, ≈ 7–10 s) olib boradi.** Masalan JCGM 101 §9.3 (massa): talab δ/5 = 1·10⁻⁴, M = 10⁷ da erishilgan 2s = 2,7·10⁻⁴ (manba bu misolda n_dig = 1 ishlatgan — 0,63·10⁶ sinov). Gazoanalizator 2-nuqta: talab 1·10⁻⁵, erishilgan 5,8·10⁻⁵. Bunday holatda natija `mc_not_converged` ogohlantirishi va "erishilgan 2s" bilan chiqadi — qarorga muvofiq. Tezlashtirish: n_dig = 1 yoki laboratoriya sozlamasida δ.
- **Juftlangan kuzatuvli hisoblarda MCM ishlamaydi** (zichlik etaloni ham) — P07 da ko'p o'lchovli t qo'shilguncha; LPU natijasi amal qiladi.
- Gauss yaqinlashuvi (`nonNormalCorrelation: 'gaussian'`) panelda sozlama sifatida qoldi (natija shunday belgilanadi) — olib tashlash kerak bo'lsa ayting.

Aniqlik kiritilishi kerak bo'lgan ikki joy:

- **Q-3 dagi arifmetika:** qarorda "δ + 2·s_ref ≈ 3,2·10⁻⁴" deyilgan; δ = 5·10⁻⁵ va s_ref = 1,2·10⁻⁴ / 0,9·10⁻⁴ bilan formula 2,9·10⁻⁴ / 2,3·10⁻⁴ beradi. Testga qattiqroq (formula bo'yicha) qiymatlar yozildi. 3,2·10⁻⁴ kerak bo'lsa — bitta son o'zgaradi.
- **Q-6 dagi havola:** ko'p o'lchovli t-taqsimot JCGM 102:2011 da §5.3.2 (§6.5 — qamrov sohasi). Hujjatlarda §5.3.2 yozildi.

Loyiha qarorlari (o'zgarmagan, e'tiroz bo'lmagan):

- §8.1.3 dagi δ — GUM u_c dan (u_c = 0 bo'lsa δ = 0 → LPU rad etiladi).
- Bitta urug'dan to'rtta holat — MurmurHash3 fmix32.
- Musbat yarim aniqlangan kovariatsiya (r = ±1) qabul qilinadi; manfiy xos qiymatli matritsa — `invalid_covariance`.
- M chegarasi 10⁷ (eng ko'pi 2·10⁷ — xotira 160 MB).

Qoldiq xavf:

- **Firefox / Safari da bit darajasidagi takrorlanuvchanlik tekshirilmagan — P13 da tekshiriladi** (egasi qarori). R(0, 1) ketma-ketligi har qanday muhitda bir xil (faqat IEEE 754 amallari), lekin Gauss / t / arksinus `Math.log`, `sin`, `cos`, `pow` ga tayanadi — oxirgi xonalarda farq bo'lishi mumkin. Node 22 va Chromium 157 (V8) da tekshirilgan. To'liq kafolat uchun bu funksiyalarning o'z (fdlibm) nusxasi kerak bo'ladi.
- **Log-normal** — JCGM 101 da yo'q; momentlar bo'yicha mustaqil tekshiruv (unverified).
- **Eng qisqa interval uchlari** sekin barqarorlashadi (D-18) — adaptiv mezon buni to'liq ushlamaydi.
- Generator sifati: χ², KS, ketma-ket korrelyatsiya — mustaqil tekshiruv; TestU01 BigCrush o'tkazilmagan (manbaning bayoniga tayanilgan, C.3.2.2).
- Shablon muharriri (UI) da β / d maydonlari yo'q — yangi taqsimotlar shablonga JSON orqali kiritiladi (sxema va interpretator qabul qiladi).
- Eski hisoblarning MC natijasi saqlanmagan; takrorlash uchun `rng: 'xorshift32-legacy'` va o'sha M beriladi.

**Yopilganlar (shu PR):** laboratoriya sozlamalari oynasida MC bo'limi (rejim, n_dig, tekshiruv toleransi); shablon sxemasida yangi taqsimot nomlari (`trap` + `beta`, `ctrap` + `d`, `exp`, `lognorm`).

### P05b natijasi (2026-11-18, branch `feat/p05b-reports-io`, ENGINE_VERSION 2.5.0)

| ID | Holat | Nima qilindi | Qoldiq xavf |
|---|---|---|---|
| R-07 | **yopildi (qaror qoidasi)** | `result.decision` (JCGM 106:2012 §7–8, ILAC G8:09/2019 — PDF bilan tekshirilgan misollar): oddiy qabul, himoya zonasi w = r·U, TUR, p_c, bir / ikki tomonlama chegaralar, binar / nobinar bayonot. Qoida yoki chegara yo'q — bayonot yo'q (D1) | R-22 |
| R-04 | o'zgarmadi | Eksportda sonlar yaxlitlanmaydi; "hisobotdagi ko'rinish" alohida matn katagi (`roundResult`) | — |
| R-14 | kengaydi | Ikki yangi vendor kutubxona (SheetJS CE 0.20.3, qrcode-generator 2.0.4) — `vendor/` da, SHA-256 testi bilan; CSP o'zgarmagan | Yangilash qo'lda: yangi versiyada xesh va README yangilanadi; SheetJS CVE lari kuzatiladi |
| R-17 | qisman | ILAC P14, ILAC G8, JCGM 106 havolalari PDF bilan solishtirildi (`below_cmc` → §5.5, verified) | ISO/IEC 17025:2017 repoda yo'q (pullik) |

### P05a natijasi (2026-11-18, branch `feat/p05a-linter`, ENGINE_VERSION 2.4.0)

| ID | Holat | Nima qilindi | Qoldiq xavf |
|---|---|---|---|
| R-05 | **yopildi** | Linter topilmalari (`result.findings`) ekranda va barcha bosma hisobotlarda — bitta nuqta, ko'p nuqtali sertifikat (har bir nuqta ostida), regressiya, top-down, maxsus rejimlar; yashiradigan parametr yo'q, bosma CSS `display: block !important`. `zero_u` va `below_cmc` — error: qabul qilinmaguncha "RASMIY EMAS" suv belgisi; har doim alohida "DIQQAT" belgisi; laboratoriya sozlamasi `criticalMode: 'block'` — hisobot chiqmaydi. ν qoidasi, MC seed va M, BETA / unverified belgisi hisobotda | Ko'p nuqtali **jadvalning o'zida** (qator darajasida) belgi yo'q — belgi hisobot boshida va nuqta bo'limida. CMC jadvali (diapazon bo'yicha) — P11. `below_cmc` manbasi (ILAC P14) repoda yo'q — unverified. Suv belgisi brauzerning "fon grafikasi" sozlamasiga bog'liq emas (matn), lekin real printerda ko'rilmagan |
| R-07 | **yopildi (model turi)** | `settings.modelKind`: `error` / `value` (+ nominal) / `unknown`. Dvigatel \|y\| ni xato deb faraz qilmaydi: ko'rsatilmagan bo'lsa hukm yo'q (`conf.pending`), γ = null, topilma `model_kind_unknown`; natijalar sahifasida tanlov so'raladi. Eski saqlangan hisoblar migratsiyada `unknown`. Har bir hisobotda model turi yoziladi | Qaror qoidasi tanlovi (w = r·U, bir tomonlama chegaralar, muvofiqlik ehtimoli — JCGM 106, ILAC G8) — **P05b**; ikkala hujjat ham repoda yo'q. Shablonlarda `modelKind` faqat `legacy-gas_analyzer` va `legacy-thermometer` da; `decisionRule` li T-shablonlar uchun laboratoriya tanlaydi |
| R-13 | **yopildi** | admin, super-admin, auth sahifalari va qolgan matnlar uz/ru/en (`i18n-admin.js`, 297 kalit); til almashtirgich; `tests/i18n.test.js` barcha HTML/JS da qattiq matnni qidiradi, istisnolar izohli | Istisnolar: shablon diagnostika xabarlari (`src/templates/interpreter.js`, `validator.js` — ~70 ta, inglizcha, muharrirda ko'rinadi); "BETA" / "unverified" belgilari tarjima qilinmagan; `legacy-warning.js` (i18n ishlamaydigan brauzer uchun, uch tilda bitta satr). Ruscha / inglizcha tarjimalarni soha mutaxassisi ko'rib chiqmagan (INN → "TIN (INN)", MFO, QQS → VAT va h.k.) |

**P05a dagi yangi ochiq masalalar (egasi):** linter chegaralari va darajalari — `docs/LINTER_RULES.md` §4 (16 band, loyiha qarorlari). Rol lokal rejimda faqat Firebase sessiyasidan olinadi (kirmagan foydalanuvchi — `guest`); lokal audit — buzilganini aniqlash darajasida (server — P15). Regressiya / top-down / maxsus rejimlarda qabul qilishlar `localStorage` (`uc_findings_accept_v1`) + audit zanjirida; hisobning o'zi hali IndexedDB da emas (R-19…R-21 dagi qayd o'zgarmagan).

### P03 natijasi (2026-11-13, branch `feat/p03-engine`, ENGINE_VERSION 2.0.0)

| ID | Holat | Nima qilindi | Qoldiq xavf |
|---|---|---|---|
| R-02 | **yopildi** | c_i — simvolik hosila; sonli — zaxira/o'zaro tekshiruv, h = ε^⅓·max(\|x\|, u); c = 0/NaN → `c_zero`/`c_nan`; 2-tartibli hadlar diagnostikasi (`nonlinear`) | 2-tartibli hadlar faqat normal, korrelyatsiyasiz kirishlarda haqiqiy (hisobotda yoziladi); MC bilan tekshiruv — P06 |
| R-03 | **yopildi** | AS241 normal kvantil; t-kvantil < 1e-11 (mpmath); Q-1(a) — chegara va sakrash yo'q; ν_eff cap yo'q; ν qoidasi sozlama va hisobotda | — |
| R-04 | **yopildi (dvigatel qismi)** | yaxlitlash `src/report/rounding.js` da; 0,0999 → 0,10; half-away-from-zero; 15 raqamli ikkilik tuzatish | U = 0 / U < CMC ni chop etishda bloklash — P05 |
| R-08 | **yopildi** | manfiy dispersiya va \|r\| > 1 → xato | — |
| R-10 | **qisman** | korrelyatsiya ko'rinishi `typeAx` bilan (evaluate bilan bir xil); ko'p nuqtali bir xil k — `multiPointCoverage` dvigatelda | `typeB.js` dagi u_B ko'rinishi dvigatel funksiyalari bilan hisoblanadi, lekin hali alohida chaqiruv — P04 (shablon interpreteri) |
| R-12 | **qisman** | `units.js`: o'lchamlik tahlili, affin °C ↔ K (kirish birliklari berilsa) | UI'da kirish birligini kiritish maydoni yo'q (`state.units` faqat API/P04 orqali); GUM-6 PDF yo'q (BIPM shartlari; P30 — qaydnoma, havola §11 → §5.5, algoritm uchun manba misoli yo'q) — `unverified`; `:` va `e` parser xatti-harakati o'zgartirilmadi |

### P02 natijasi (2026-11-13, branch `p02-security`)

| ID | Holat | Nima qilindi | Qoldiq xavf / egasining qadami |
|---|---|---|---|
| R-S1 | **kodda yopildi**, konsolga joylash kutilmoqda | `firestore.rules`: default deny, a'zolik bo'yicha o'qish, `active/paymentStatus/plan/planExpiry` faqat super-admin; 28 ta Emulator testi | Egasi qoidalarni konsolga joylaydi (`docs/SECURITY_SETUP.md` 5-qadam). Joylanmaguncha ma'lumot ochiq |
| R-S2 | **yopildi** | `SUPER_ADMIN` olib tashlandi; super-admin = Auth custom claim `superadmin: true` | Eski parol git tarixida — oshkor deb hisoblanadi, qayta ishlatilmaydi (SECURITY_SETUP.md §11) |
| R-S3 | **kodda yopildi** | `rawPwd`, `passwordHash`, `hashPwd` olib tashlandi; parollar faqat Firebase Auth'da; qoidalar parol maydonlarini yozishni taqiqlaydi | Mavjud hujjatlardan o'chirish — `migrate-legacy-users.mjs --strip-legacy`; eski parollar oshkor deb hisoblanadi → yangi parollar (AUTH_MIGRATION.md B yo'l) |
| R-S4 | **yopildi** | Sessiya = Firebase Auth token'i; `uc_session`/`uc_sa_session` o'chiriladi; test: soxta sessiya hech narsa bermaydi | — |
| R-S5 | **yopildi** | yagona `escHtml` (`'` bilan), `showToast` → `textContent`, shablonlar escape qilinadi, inline `onclick` yo'q; jsdom XSS testlari | — (`style-src 'unsafe-inline'` olib tashlandi — XAV-01, 2026-12-07) |
| R-14 | **yopildi** | Firebase SDK `vendor/firebase/9.23.0/` (LICENSE, SHA-384); CSP `<meta>` (`script-src 'self'`) | Google Fonts tashqi; `frame-ancestors` meta'da ishlamaydi (P15) |
| R-15 | **qisman** | Tarif/aktivatsiya/muddat faqat super-admin (qoidalar); admin faqat so'rov yuboradi | Trial hisoblagichi (`uc_trial_count`) va xodimlar limiti hali mijozda (Spark, Cloud Functions'siz); Click/Payme merchant ID'lari to'ldirilmagan |

---

## 1. Metrologik / sonli xavflar

### R-01. Etalon ma'lumotlar va testlar (K)
> **Yangilanish (2026-11-11):** Excel fayllar va qo'llanmalar `tests/fixtures/` ga qo'shildi; 9-nuqta — zichlik. Xavfning qolgan qismi (test faqat yaxlitlangan satrni tekshiradi, `npm test` yo'q) P01 da yopiladi.
- `Noaniqlik_hisobi_gazoanalizator.xlsx`, `Noaniqlik_hisobi_termometr_MS-MK-3.xlsx`, C75.QM va MS-MK-3 qo'llanmalari, zichlik Excel'i repoda **yo'q** (`git log --all` da ham yo'q). Kutilgan qiymatlar `tests/verify-excel.js:7-8` da qo'lda yozilgan — ularning manbasini tekshirib bo'lmaydi.
- Test faqat `resultText` (masalan `0.018 ± 0.021`) ni solishtiradi. u_c 10 % ga o'zgarsa ham, yaxlitlash natijasi bir xil qolsa test o'tadi.
- MC natijasi faqat konsolga chiqariladi (assert yo'q).
- `package.json` yo'q → CLAUDE.md dagi `npm test` qoidasi hozircha bajarib bo'lmaydi.
- **Chora (P01):** Excel'larni `tests/fixtures/` ga qo'shish (yoki ulardan olingan oraliq qiymatlarni manba-havola bilan JSON'ga), u_c/ν_eff/k ni nisbiy tolerantlik bilan tekshirish, `npm test`.

### R-02. Sezgirlik koeffitsiyentlari: sonli hosila qadami h (Y, Gemini)
- `calc.js:427`: `h = (|x₀| || 1) · 1e-6`, markaziy ayirma `(f(x₀+h) − f(x₀−h)) / 2h`.
- Muammolar:
  1. **Absolyut/nisbiy aralash.** x₀ = 0 bo'lsa h = 10⁻⁶ **o'lchov birligidan qat'i nazar**. Kirish 10⁻⁹ tartibida (masalan, metrda nm) va x₀=0 bo'lsa, qadam signaldan 1000 marta katta.
  2. **Nochiziqlilik.** `Y = X²`, x̄ = 0 → c = 0 → u_c = 0 (tekshirildi; faqat `zero_u` ogohlantirishi). X ~ N(0, s²) uchun Var(X²) = 2s⁴, ya'ni u(Y) = √2·s². JCGM 100:2008 5.1.2 Note dagi ikkinchi tartibli hadlar hisoblanmaydi; EA-4/02 M:2022 §4.1 Note bunday hollarda yuqori tartibli hadlarni talab qiladi (Supplement S4, S13 misollari). *Eslatma:* Gemini hisobotidagi T16 bu misolni "EA-4/02 S1 (square law detector)" ga bog'laydi — asl PDF'da S1 bu "Introduction" bo'limi; havola **tasdiqlanmadi**.
  3. **Silliq bo'lmagan funksiyalar.** `sqrt(abs(x))` x̄=0 da c = 0 (tekshirildi), `abs` nolda — xato qaytmaydi.
  4. **Xato yutiladi.** `calc.js:431`: c NaN/∞ bo'lsa `c = 0` — hissa byudjetdan yo'qoladi, ogohlantirish yo'q.
  5. h ni u(x_i) ga bog'lash (GUM 5.1.3 izohi: Δx ≈ u(x)) yoki parser AST'dan analitik hosila — tanlov qilinmagan.
- **Chora (P03):** parser AST bo'yicha simvolik (avtomatik) differensiallash; sonli usulni zaxira sifatida qoldirib, u(x_i) ga bog'liq qadam bilan solishtirish; nochiziqlilik testi (c_i·u ga nisbatan ikkinchi tartibli had nisbati) va ogohlantirish; c = 0/NaN holatini xato sifatida ko'rsatish.

### R-03. t-kvantil (qamrov koeffitsiyenti) (O)
- `coverageFactor` (`calc.js:222-231`): `betai` (Numerical Recipes incomplete beta + Lanczos `lgamma`) orqali P(|T|<t) va `[0;1000]` da 200 qadamli bisection.
- **Aniqlik (tekshirildi):** t₀.₉₇₅ uchun ν = 1, 2, 5, 10, 30 da xato ≤ 1·10⁻⁹. ν=∞ da `erf` orqali: xato 3.7·10⁻⁸. Amaliy jihatdan yetarli.
- **ν kasr bo'lsa:** `Math.floor(nu)` (`calc.js:224`) — pastga yaxlitlanadi (konservativ). Masalan, gaz 2-nuqta ν_eff = 6.93 → ν = 6 → k = 2.52. Bu JCGM 100:2008 G.4.1 Note 1 dagi ikki variantdan biri ("interpolation or truncating ν_eff to the next lower integer"). Qaysi qoida tanlangani foydalanuvchiga va hisobotga ko'rsatilmaydi; ν < 1 holat `max(1, …)` bilan jimgina 1 ga ko'tariladi.
- **Sakrash:** ν > 5000 da t → normal: k(ν=5000) = 1.960439, k(ν=5001) = 1.959964 (tekshirildi) — 5·10⁻⁴ sakrash. Yaxlitlangan k da ko'rinmaydi, lekin monotonlik buziladi.
- ν_eff `min(1e6, …)` bilan cheklanadi (`calc.js:466`): hisobotda "1000000" ko'rinadi (termometr 1 va 4-nuqtalar).
- `erf` izohi "Abramowitz–Stegun 7.1.26" deydi, aslida bu Numerical Recipes `erfcc` Chebyshev approksimatsiyasi (nisbiy xato < 1.2·10⁻⁷) — izoh noto'g'ri.
- `P` `[0.5; 0.99999]` ga jimgina qisiladi.
- **Chora (P03):** ν kasr uchun siyosatni sozlama qilish (floor / interpolyatsiya), uni hisobotda yozish; sakrashsiz yaqinlashish (ν→∞ uchun Cornish–Fisher yoki to'g'ridan-to'g'ri `betai`); GUM Table G.2 qiymatlari bilan test.

### R-04. Yaxlitlash qayerda bajariladi (Y)
- `roundResult` (`calc.js:332`) **dvigatel ichida** chaqiriladi va natijaga `Uround, yround, resultText` yoziladi; `Points.summary` ham qayta yaxlitlaydi. CLAUDE.md qoidasiga zid: yaxlitlash faqat hisobot qatlamida bo'lishi kerak.
- Oraliq qiymatlar yaxlitlanmaydi ✅ (u_c, k, ν to'liq aniqlikda saqlanadi).
- **ROUNDUP 3 raqam:** U = 0.0999, yuqoriga → 0.1, lekin `digits` o'zgarmaydi → `1.235 ± 0.100` (tekshirildi). ILAC P14 §5 "ko'pi bilan 2 qiymatli raqam" ga zid ko'rinish.
- **y uchun `Math.round`:** manfiy sonlarda +∞ tomon: −0.125 → −0.12, +0.125 → +0.13 (tekshirildi). Termometr natijalari manfiy — bu real holat.
- **Ikkilik ko'rinish:** `Math.round(v·10^d)` 1.005 kabi qiymatlarda tasodifiy natija beradi (1.005·100 = 100.49999…).
- `roundAt(up)`: `ceil(v·m − 1e-9)` — 10⁻⁹ absolyut epsilon, masshtabga bog'liq emas.
- U = 0 bo'lsa `digits = 6` → `5.000000 ± 0.000000` (ma'nosiz aniqlik).
- **Chora (P03 + P05):** yaxlitlashni `src/report/` ga ko'chirish; o'nlik arifmetika (satr asosida) yoki `toPrecision`; ROUNDUP dan keyin raqamlar sonini qayta hisoblash; yaxlitlash qoidasini (half-up / half-even / up) aniq tanlash.

### R-05. Hisobotda ogohlantirishlar yo'q (K)
- `report.js:154-170` ekranda `warningsHtml(r)` ko'rsatadi, lekin **chop etish** (`pointDetail`, `report.js:437-468`) va ko'p nuqtali sertifikat jadvali (`summaryTable`) ogohlantirishlarni chiqarmaydi.
- Natijada **U = 0** yoki **U < CMC** bo'lgan natija rasmiy ko'rinishdagi hisobotga ogohlantirishsiz chiqadi.
- CMC tekshiruvi faqat `settings.cmc` kiritilganda; CMC jadvali (diapason bo'yicha) yo'q.
- Gaz 1-nuqta: `s = 0` (n=3, barcha o'qishlar 4) → u_A = 0, ν_eff = ∞. Faqat `zero_s` ogohlantirishi.
- **Chora (P05):** ogohlantirishlarni hisobot modeliga majburiy qo'shish; `zero_u`, `below_cmc` bo'lsa chop etishni bloklash yoki aniq belgi bilan.

### R-06. Monte-Karlo: RNG va seed (Y, Gemini)
- `rng` (`calc.js:557`): **xorshift32**, davri 2³²−1, 32 bitli natija `(s+0.5)/2³²`. JCGM 101:2008 Annex C.3 generatorga talablar qo'yadi (C.3.2 — tasodifiylik testlari, BigCrush; C.3.3 — kengaytirilgan Wichmann–Hill protsedurasi; §9 misollarida Mersenne Twister ishlatilgan). xorshift32 BigCrush testlaridan o'tmaydi va davri juda qisqa.
- **Seed qat'iy `20261110`** (`calc.js:572`): har safar bir xil natija (takrorlanuvchanlik uchun yaxshi), lekin seed hisobotda ko'rsatilmaydi va o'zgartirib bo'lmaydi → statistik barqarorlikni tekshirib bo'lmaydi.
- Normal — Marsaglia polar; t — `gauss/√(χ²/ν)` Marsaglia–Tsang gamma orqali; `triang = a·(U₁−U₂)`, `ushape = a·sin(π(U−½))`. To'g'ri, lekin testlanmagan.
- **M qat'iy** (10⁵/2·10⁵/10⁶), JCGM 101 §7.9 adaptiv protsedura yo'q.
- **Korrelyatsiya hisobga olinmaydi** (`correlated` bayrog'i va izoh bor) — korrelyatsiyali modelda MC "validatsiya" noto'g'ri xulosa beradi.
- A tur namunasi `uA·t_ν`: usul 3 (COOMET, ν=∞, kengaytirilgan uA) va ↑/↓ uchun JCGM 101 §6.4.9 ga to'liq mos emas.
- Trapetsiya, egri trapetsiya, eksponensial, log-normal taqsimotlar yo'q.
- **Chora (P06).** **Yopildi (2026-11-18, ENGINE 2.6.0)** — yuqorida "P06 natijasi"; ochiq qarorlar — R-23.

### R-07. Muvofiqlik `|y|` ni xato deb oladi (Y)
- `conformity(y, U, mpe)` (`calc.js:342`) `|y|` ni MPE bilan solishtiradi. Model natijasi **xato** (E = …) bo'lsa to'g'ri; agar model o'lchangan qiymatni beradi (ρ = m/V) va foydalanuvchi MPE kiritsa — natija ma'nosiz, ogohlantirish yo'q.
- Himoyalangan qabul faqat w = U (ILAC G8:09/2019 §4.2.2); qaror qoidasi tanlovi, iste'molchi/ishlab chiqaruvchi xavfi (JCGM 106) yo'q. Bir tomonlama chegaralar yo'q.
- **Chora (P05):** model turini (xato / qiymat + nominal) aniq belgilash; qaror qoidasini sozlama sifatida; JCGM 106 misollari bilan test — JCGM 106 hozir `docs/references/` da yo'q.

### R-08. Manfiy dispersiya (O)
- `calc.js:453`: `uc2 = max(0, varNoCorr + corrSum)`. Noto'g'ri kiritilgan `covB` (|r| > 1) dispersiyani manfiy qiladi → u_c = 0, faqat `zero_u` (tekshirildi). Kovariatsiya matritsasi musbat aniqlanganligi tekshirilmaydi, |r| ≤ 1 tekshirilmaydi.

### R-12. Parser va birliklar (O)
- `:` bo'lishga aylantiriladi (`calc.js:82`) — ba'zi yozuvlarda kutilmagan.
- Yolg'iz `e` = Eyler soni (`calc.js:104`); `e` nomli parametr bo'lsa birinchi u tanlanadi, lekin `E` (katta) ham `toLowerCase` orqali Eyler soniga aylanishi mumkin (parametr bo'lmasa).
- Funksiya argumenti `parsePrimary` orqali: `sqrt x+1` = `sqrt(x)+1` — kutilmagan ustuvorlik.
- Birliklar va o'lchamlik tahlili yo'q (Gemini ham ko'rsatgan): mK va °C aralashsa xato aniqlanmaydi. B komponentning `unit` maydoni faqat ko'rsatish uchun.
- B komponentning `sensitivity` ("multiplier") va model c_i ikkalasi ko'paytiriladi — foydalanuvchi c_i ni qo'lda kiritsa, ikki marta hisoblanadi.

---

## 2. Arxitektura / ma'lumot xavflari

### R-09. localStorage: versiya va migratsiya yo'q (Y) — P04 da qisman yopildi
- **P04:** `src/storage/` — IndexedDB, `uc_state_v2` migratsiyasi (asl kalit + `_backup`), har bir hisob `engineVersion` va shablon ID/versiyasi bilan, append-only audit (xesh zanjiri), JSON eksport/import. Qoldi: joriy sessiya hali `uc_state_v2` da; kvota xatosi jimgina; lokal audit — faqat buzilishni aniqlash (server — P15).
- `uc_state_v2` da versiya maydoni yo'q; `_load` sayoz birlashtiradi; v1 → v2 migratsiyasi yo'q (eski ma'lumot yo'qolgan).
- `points[].result` — dvigatel natijasining nusxasi; dvigatel o'zgargach eski nuqtalar eski formulalar bilan hisoblangan holda qoladi va hisobotga chiqadi — qaysi versiyada hisoblangani noma'lum.
- `_save` xatosi (kvota) jimgina yutiladi.
- Preset tanlash/Reset barcha nuqtalarni ogohlantirishsiz o'chiradi; eksport/import yo'q — ma'lumotni zaxiralab bo'lmaydi.
- Audit izi yo'q (kim, qachon, nimani o'zgartirdi) — ISO/IEC 17025 §7.11.3, §7.5.

### R-18. Bitta asbob korrelyatsiyasida U ni kam baholash (Y) — P04b da yopildi
- P04 da sertifikat manbasining butun U si r = 1 bilan korrelyatsiyalangan deb olinardi. Ayirma yoki nisbat modellarida (c_i·c_j < 0) bu kalibrlash hissasini qisqartiradi va nochiziqlilik yoki ekssentriklik bo'lsa U ni kam baholaydi.
- **P04b:** sertifikat manbasi umumiy va nuqtaga xos qismga bo'lindi; korrelyatsiyaga faqat umumiy qism kiradi. Bo'lish noma'lum bo'lsa — `split: "unknown"` (r = 0 va r = 1, katta u_c; loyiha qarori). Ikki marta hisoblash tekshiriladi. Qolgan xavf: laboratoriya qismlarni noto'g'ri bo'lishi mumkin. Shuning uchun bu band APPROVAL_CHECKLIST ga kiritilgan.

### R-19. Regressiya: tekshirilmagan usullar va loyiha qarorlari (Y) — P08
- **Unverified usullar.** WTLS (York et al. 2004), GLS va 2-/3-darajali polinom uchun manba misoli `docs/references/` da yo'q (ISO/TS 28038 yo'q; **P23:** ISO 28037:2026 E.2.2 bilan WLS verified, E.3.2 bilan WTLS — a, b, χ² mos, noaniqliklar D-24 — R-33). Faqat o'zaro tekshiruvlardan o'tgan (u(x) = 0 → WLS; tarqalish qonuni bilan sonli taqqoslash; diagonal GLS ≡ WLS). Natijada `regression_method_unverified` belgisi chiqadi. **Kerak:** egasi ochiq manba misolini (NPL/NIST/GTC) yoki laboratoriya Excel'ini qo'shadi.
- **"U — diapazon"** — ILAC P14:09/2020 matni bilan solishtirilmagan (`unverified: true`, hisobotda belgi).
- **Loyiha qarorlari (egasi tasdiqlashi kerak, me'yoriy talab emas):**
  1. kovariatsiya asosi: OLS (u(y) noma'lum) — qoldiqlardan (GUM H.3), WLS/WTLS/GLS — kiritilgan noaniqliklardan; χ² yiqilganda dastur avtomatik ravishda aposterior asosga **o'tmaydi**, faqat ogohlantiradi;
  2. teskari bashorat: |b| ≤ u(b) → xato; |b| < 3u(b) → ogohlantirish (GUM H.3.3 dagi "uch baravar" mulohazasi asosida);
  3. m < n_param + 1 har doim xato (aprior asosda ham);
  4. "U — diapazon" `linear`: OLS chizig'i barcha nuqtalarni qoplaydigan qilib yuqoriga suriladi.
- **Qamrab olinmagan:** standart eritmalar orasidagi korrelyatsiya (bitta asosiy eritmadan suyultirish, QUAM E.4.6) — faqat GLS/`covY` orqali qo'lda; x va y orasidagi kovariatsiya UI'da yo'q; teskari bashoratda birinchi tartibli yaqinlashish (Fieller intervali emas).
- Regressiya holati `localStorage` (`uc_regression_v1`) da — audit izisiz; IndexedDB saqlash qatlamiga (`src/storage/`) ko'chirish — P05.

### R-20. Top-down: tekshirilmagan qism (ISO 21748) (O) — P09; barcha qarorlarni egasi tasdiqladi (2026-11-17, 2026-11-18)
- **Unverified.** ISO 21748 ga xos hisoblar — laboratoriya s_r ni χ² testi bilan tekshirish, s_R ni laboratoriya s_r bilan moslash (s_R′² = s_R² − s_r² + s_lab²), u(δ̂) = √((s_R² − (1 − 1/n)·s_r²)/p) — standart matni bilan solishtirilmagan (pullik, `docs/references/` da yo'q). Natijada `topdown_unverified` belgisi, hisobotda "unverified" yorlig'i. **Kerak:** egasi ochiq manba misoli (NIST, Eurolab TR) yoki laboratoriya Excel'ini qo'shadi. QUAM §7.6 / A6 va Nordtest §7 bilan tasdiqlangan qism (u_c = s_R + qamralmagan omillar) — verified.
- **Qarorlar — egasi tasdiqladi (2026-11-17):**
  1. **X12 — tasdiqlandi, o'zgarish bilan.** Empirik kattalikka bias / recovery / u(δ̂) kiritilganda "tayanch qiymat qaysi usul bilan olingan" savoli **majburiy** (`referenceMethod`; ustada 1-qadamdagi tanlov):
     - javob berilmagan — hissa u_c ga **qo'shiladi** va X12 ogohlantirishi chiqadi (konservativ);
     - "boshqa usul / ta'rif" (`other`) — hissa chiqarib tashlanadi (QUAM §7.9.2), hisobotda eslatma (`x12_bias_excluded`) va qator "hisobga kirmaydi" deb belgilanadi;
     - "shu usul" (`same`; eski `referenceByMethod: true`) — hissa qo'shiladi, ogohlantirishsiz (QUAM §7.9.3).
     Testlar: `tests/engine/topdown.test.js` (bias, recovery, u(δ̂) — uch holat), `tests/ui/topdown.test.js`, `tests/ui/topdown-app.test.js`.
  2. **X11 — tasdiqlandi.** Ikki marta hisoblangan hissa hisobda qoladi, dastur faqat ogohlantiradi. Ogohlantirish chop etilgan hisobotda ham chiqadi; uni yashiradigan parametr yo'q (bosma CSS da `display: block !important`; test `tests/ui/topdown.test.js`).
  3. **k = 2 — tasdiqlandi, qo'shimcha bilan.** ν_eff baribir hisoblanadi (Welch–Satterthwaite, JCGM 100:2008 G.4.1: ν(R_w) = n − 1, dublikatlar — juftliklar soni; ν(bias) — CRM / PT soni bo'yicha) va hisobotda ko'rsatiladi. ν_eff < 30 bo'lsa `topdown_nu_low` ogohlantirishi chiqadi va t_P(⌊ν_eff⌋) taklif qilinadi; **k avtomatik o'zgarmaydi**. Hisobotda "k = 2, P ≈ 95 %" yoziladi (Nordtest TR 537 §3.2).
  4. **`per_pair` standart — tasdiqlandi** (nisbiy dublikat s; `pooled_over_mean` — tanlov bo'yicha).
  5. **Tuzatilmagan recovery — tasdiqlandi:** ahamiyatli bo'lsa hissa u(R_m) qoladi va ogohlantirish chiqadi (QUAM §7.16.2); dastur bias'ni u_c ga "kengaytirish" sifatida qo'shmaydi.
- **ν(bias) = N − 1 — egasi tasdiqladi (2026-11-18), konservativ variant sifatida.** N — PT raundlari / CRM lar / recovery tajribalari soni (kamida 1); bitta CRM uchun — o'lchashlar soni n − 1. Bu faqat ko'rsatiladigan ν_eff va taklif qilinadigan t ga ta'sir qiladi, u_c va U ga emas. s_R, u(C_ref) va qo'shimcha hissalar uchun ν = ∞ (ν berilmagan B tur — GUM G.4.2). Taklif uchun P = 95,45 % (loyihaning standart P si; ν → ∞ da t = 2,00).
- **Manba nuanslari:** TR 537 Appendix 5 da 46 juftlik bosilgan, matnda n = 47 (D-12); QUAM A4 t_crit ≅ 2,021 (ν = 40 jadval qiymati; aniq 2,0195 — D-13); TR 537 §6.1 u(C_ref) = 2,16 % (0,25/11,5 = 2,17 % — D-14). Manba U ni yuqoriga yaxlitlaydi (6,40 → 7 %); dastur egasi qoidasi bo'yicha 2 qiymatli raqam beradi (6,4 %).
- **Qamrab olinmagan:** diapazonni avtomatik bo'lish (TR 537 §4.3: past — mutlaq, yuqori — nisbiy); PT natijalaridan to'g'ridan-to'g'ri s_R; bir nechta bias manbasini birga ishlatish (TR 537 PCB misoli: maksimal u(bias)); ISO 11352 (pullik); QC kartalaridan avtomatik s_Rw (P11).
- **Usta jonli saytda brauzerda ko'rib chiqildi — egasi (2026-11-18, commit `ca1ae0d`):** konsolda xato yo'q; 1-qadam to'g'ri chiqadi; Nordtest NH₄-N misoli saytda u_c = 3,198 %, U = 6,40 % (k = 2, ν_eff ≈ 9,5 → `topdown_nu_low`) — test misoli (`nordtest-tr537-nh4n`) bilan mos.
- **Ochiq qolgan yagona masala:** ISO 21748 manbasi (yuqoridagi "Unverified" band) — ochiq manba misoli yoki laboratoriya Excel'i qo'shilguncha laboratoriya s_r tekshiruvi, s_R ni moslash va u(δ̂) `unverified`. **P23 (2026-11-29):** egasi ISO 21748:2017 nusxasini oldi — u = s_R (C.1) verified, formula (14)–(15) va n_r yangi yo'lda (`standard: 'ISO 21748:2017'`); u(δ̂), n_r > 1 va §7.3 uchun standartda raqamli misol yo'q — R-33.
- Top-down holati `localStorage` (`uc_topdown_v1`) da — audit izisiz; IndexedDB saqlash qatlamiga (`src/storage/`) ko'chirish — P05. Shaxsiy ma'lumot yozilmaydi.

### R-21. Maxsus rejimlar: BETA modullar va qarorlar (Y) — P10
- **BETA / unverified (manba repoda yo'q):**
  - **mikrobiologiya** (`src/engine/micro/`) — ISO 19036 pullik. Formulalar (`u_tech` dublikatlarning log₁₀ farqlaridan, `u_Poisson = 0,4343/√ΣC`, kvadratlar yig'indisi, U = 2u, interval [10^(y−U); 10^(y+U)]) `docs/prompts` dagi tavsif bo'yicha; faqat analitik testlar. Past sanoq chegarasi (ΣC < 10) va "kam juftlik" (< 10) — loyiha parametrlari;
  - **tibbiy laboratoriya** (`src/engine/medical/`) — **P18 da yopildi (R-31)**; quyidagi matn — P10 holati. ISO/TS 20914 pullik. `u = √(u_cal² + u_Rw² [+ u_bias²])`; o'lchangan natijaga eng yaqin IQC darajasining nisbiy noaniqligi qo'llanishi va "kam IQC" (n < 20) — loyiha qoidalari.
  Ikkala modul natijasida har doim `*_unverified` ogohlantirishi (warning darajasida, bosma hisobotda ham) va "BETA" belgisi chiqadi; shablonlari (`SP-03`, `SP-04`) APPROVED holatiga o'tkazib bo'lmaydi. **Kerak:** egasi ochiq manba misoli yoki laboratoriya Excel'ini qo'shadi.
- **P19 (2026-12-09, ENGINE 2.22.0) — mikrobiologiya yopildi (yangi hisob):** `standard: 'ISO 19036:2019'` — egasi bergan litsenziyalangan nusxa bilan tekshirildi (`tests/fixtures/iso19036-2019/`; matn repoda yo'q). Yuqoridagi BETA tavsifi endi faqat standartsiz (P19 gacha saqlangan) hisobga tegishli — u o'zgarmagan. **Qoldiq / egasi:** (a) D-27 — §9.2 misolidagi ikki oraliq son — todo qoladi (egasi qarori 2026-12-09); (b) U yaxlitlash — §9.1 bo'yicha `half_up` — tasdiqlandi (egasi qarori 2026-12-09; ISO 7218 alohida solishtirilmagan); (c) ichki shablon SP-03 dagi "BETA" so'zi (sarlavha, `sourceNote`, Q2) — olib tashlandi (egasi qarori 2026-12-09; holat DRAFT); SP-03 ni fixture'ga bog'lash (`template-cases.js`) — keyingi qadam; (d) fixture sonlarini egasi standart nusxasi bilan ko'rib chiqadi (`transcribed: "claude …"`).
- **Robust ANOVA — qayta tiklangan algoritm.** RANOVA dasturi kodi (UfS [53]) repoda yo'q. Dvigatel Huber vinsorlashli (c = 1,5) iterativ ichma-ich ANOVA ni UfS A1 va A2 chiqishlari bo'yicha tikladi: natijalar manba bilan 4 qiymatli raqamgacha mos (masalan s_samp 319,06 vs 319,05; s_anal 167,947 vs 167,943), oxirgi xonalardagi farq — asl dasturning yaqinlashish mezoni (D-16). Ob'ektlararo dispersiyada τ² = Σ(w − μ)²/(n·β) va yakunda n/(n − 1) ko'paytuvchisi — shu ikki misolga moslab topilgan; boshqa ma'lumotlarda asl dastur bilan farq bo'lishi ehtimoli istisno qilinmaydi. Natijada `sampling_robust_reconstructed` eslatmasi. Klassik ANOVA — yopiq formulalar, manba bilan to'liq aniqlikda mos.
- **Sifatli testlarda ishonch intervali — egasi qaror qildi (2026-11-18): (a) + sozlama.** Hisobotga standart bo'yicha faqat **Wilson score** intervali chiqadi (EURACHEM/CITAC AQA:2021 §4.4, Eq. 8–9; verified). **Clopper–Pearson** — laboratoriya sozlamasi ("Ishonch intervali usuli: Wilson / Clopper–Pearson", `settings.ciMethod`); tanlansa, hisobotda faqat shu interval chiqadi. Hisobotda qo'llanilgan usul nomi va P (95 %) yoziladi; ekrandagi batafsil ko'rinishda ikkinchi usul solishtirish uchun ko'rsatiladi, bosma hisobotda — faqat tanlangani. Izoh: AQA bir nechta modelni tan oladi va Wilson'ni soddaligi uchun tanlagan; Clopper–Pearson — loyiha qo'shimchasi (AQA:2021 da yo'q; tanlanganda natijada `qualitative_cp_project_addition` eslatmasi). Clopper–Pearson testi: mustaqil ochiq dastur qiymatlari bilan — SciPy 1.18.1 — `scipy.stats.binomtest(x, n).proportion_ci(confidence_level=P, method="exact")` (7 nuqta, 10⁻¹⁰ gacha mos). Qiymatlar P10 sessiyasida hisoblab olingan, repoda hujjat sifatida yo'q — **egasi R `binom.test` yoki NIST bilan qayta tekshirishi mumkin**; manba yetarli emas deb topilsa, holat `unverified` ga qaytariladi.
- **Qilinmagan:** LOD₉₅ (probit / logistik model — talabnomada ixtiyoriy; AQA 7.6.2 da raqamli misol to'liq emas); muvozanatsiz dizaynlar va 3 darajali dizayn (UfS Appendix D); namuna olish bias'i; ISO 29201; mikrobiologiyada MPN.
- **Manba nuanslari:** AQA Table E3.1 metadon PP = 0,988 (formula bo'yicha 0,98854 → 0,989; D-15); AQA Table E6.2 SP quyi chegarasi 91,6 % (formula bo'yicha 91,55 %; D-17).
- **Brauzerda qo'lda tekshirilmagan.** "Maxsus rejimlar" oynasi jsdom'da boshidan oxirigacha sinalgan (`tests/ui/special.test.js`), lekin ko'rinishni (CSS, tor ekran, chop etish) egasi ko'rib chiqishi kerak.
- Holat `localStorage` (`uc_special_v1`) da — audit izisiz; IndexedDB ga ko'chirish — P05. Shaxsiy ma'lumot yozilmaydi.

### R-22. Hisobot shakllari, qaror qoidasi, import/eksport (O) — P05b; egasi qarorlari 2026-11-18
- **GOST 34100.3-2017 — yopildi (2026-12-09, ENGINE 2.24.1):** egasi nusxani berdi; ISO/IEC Guide 98-3:2008 (≡ JCGM 100:2008) bilan IDT (Предисловие, 5-band) — `EQUIVALENTS.ru.jcgm100`; rus tilidagi hisobotda "JCGM 100:2008 (GUM; ГОСТ 34100.3-2017)". Qaydnoma `docs/references/GOST_34100-NOTES.md`.
- **ГОСТ 34100.3.1-2017 / 34100.1-2017 (2026-12-09):** egasi nusxalarni berdi; 34100.3.1 = ISO/IEC Guide 98-3/Suppl 1:2008 (≡ JCGM 101:2008) IDT — `EQUIVALENTS.ru.jcgm101` ga qo'shildi (faqat rus tili); 34100.1 (≡ JCGM 104) — hisobotda ishlatilmaydi. Qaydnoma `docs/references/GOST_34100-NOTES.md`. **Ochiq:** ГОСТ 34100.3.2-2017 (JCGM 102) nusxasi; barcha uch GOST ning qabul qilgan davlatlari (BY, KZ, KG, RU) orasida O'zbekiston yo'q, lekin **egasi tasdiqladi (2026-12-09): O'zbekistonda qabul qilingan** — ekvivalent rus tilidagi hisobotda qoladi.
- **P29a (2026-12-08):** deploy'dan keyin jonli saytda `build.json` commit'i avtomatik tekshiriladi (`deploy.yml` → `smoke`); qaytarish va reliz tartibi — `docs/DEPLOY.md` §7, §9; qoldiq — R-27 dagi P29a bandi.
- **Build identifikatori — yopildi (P13, egasi qarori A, 2026-11-19 — variant (b)).** GitHub Actions orqali deploy (`.github/workflows/deploy.yml`), `scripts/build-site.js`: har bir mahalliy modul / skript / uslub havolasiga `?v=<commit SHA, 12 belgi>`, `build.json` (`no-store`), oq ro'yxat, yakuniy tekshiruv; brauzerda "yangi versiya" banneri (avtomatik qayta yuklash yo'q); hisobot pasti va `uc-calc/1` da build = `shortSha` (build.json bo'lmasa — dvigatel xeshi, "dev"). Manba kodi build qadamisiz ishlaydi. **Egasi bajaradi:** Pages manbasi → "GitHub Actions" va `PAGES_DEPLOY = actions` (`docs/DEPLOY.md` §4); ungacha sayt branch'dan chiqadi va kesh muammosi (Ctrl+F5) saqlanadi. Avvalgi holat: (a) dvigatel xeshi (`tests/security/engine.sha256.json`, birinchi 12 belgi); sabab — deploydan keyin ~10 daqiqa eski va yangi ES modullar aralashib, konsolda `export` xatosi chiqqan.
- **Rekvizitlar ro'yxati** (ISO/IEC 17025:2017 §7.8.2.1 / §7.8.3.1 / §7.8.4.1; `src/report/requisites.js::REQUIRED`) — egasi standart matni bilan solishtiradi; **ungacha unverified** (hisobotda ham shunday yoziladi). Ogohlantirish chop etishni bloklamaydi.
- **Etalon misollarga qaror qoidasi qo'shilmaydi** — tasdiqlandi. MPE berilgan etalon nuqtalarda `decision_rule_missing` (warning) — kutilgan holat.
- **Qaror qoidasi** — tasdiqlandi: TUR = T / (2U); p_c normal taqsimot bilan (ν_eff < 30 da eslatma); faqat shu o'lchov uchun (specific) xavf, umumiy xavf (JCGM 106 §9) hisoblanmaydi. **O'zgartirildi:** laboratoriya sozlamasidagi standart qoida (`LAB_DEFAULTS.decisionRule`) va shablondagi `decisionRule` tanlov oynasiga **oldindan qo'yiladi** (`src/engine/decision.js::decisionPreset`; shablon ustun), lekin `settings.decisionRule` ga faqat foydalanuvchi "Tasdiqlash" ni bosgach yoziladi — **tasdiqlanmasa bayonot chiqmaydi** (ekranda ham, bosmada ham). Bir tomonlama shablon turida qoida laboratoriya sozlamasidan, chegara (son bo'lsa) shablondan olinadi.
- **Rekvizitlarni saqlash** — tasdiqlandi: laboratoriya nomi, manzili, akkreditatsiya raqami (va logotip) — `localStorage`; shaxs ismlari (buyurtmachi, tasdiqlovchi) va hujjatga xos maydonlar — faqat `sessionStorage`. Firebase'ga hech narsa yozilmaydi. Hisob xeshi rekvizitlarni qamramaydi (xesh hisobni tasdiqlaydi, hujjat sarlavhasini emas).
- **Import / eksport tanlovlari** — tasdiqlandi: CSV dialekti interfeys tiliga ko'ra (uz / ru — `;` va o'nlik vergul; en — `,` va nuqta); `.xlsx` da formula katagidan saqlangan qiymat; ajratgich evristikasi + qo'lda tanlash; chegaralar `LIMITS` da; `.xls` / `.xlsm` / `.ods` rad etiladi; sonsiz birinchi qator — sarlavha. Vendor ES modullari `.js` kengaytmasida — tasdiqlandi.
- **Linter chegaralari** — `docs/LINTER_RULES.md` §4: 1–2, 4–17, 19–20 tasdiqlandi; 3 (X7: ν_eff < 10 warning, 10 ≤ ν_eff < 30 info) va 18 (D1: TUR < 1 warning, 1 ≤ TUR < 4 info — 4:1 amaliyot, unverified) o'zgartirildi (ENGINE 2.5.1).
- **Qoldiq xavf:** ZIP-bomba himoyasi ZIP katalogida e'lon qilingan hajmga tayanadi (yolg'on sarlavhali fayl bilan sinalmagan); SheetJS CE yangilanishi qo'lda; GUM eksportida natija joriy kirishlardan qayta hisoblanadi; import voqeasi audit zanjiriga yozilmaydi.
- **Qilinmagan:** DCC (Digital Calibration Certificate) XML; PDF/A; elektron imzo; `/verify` sahifasi (P11); B tur manbalarini fayldan import; regressiya / top-down / maxsus rejim `.xlsx` varag'ida tarjima qilingan maydon nomlari.

### R-24. Ko'p o'zgaruvchili modellar: qilinmagan qismlar va ochiq qarorlar (O) — P07 (2026-11-18, ENGINE 2.7.0)

Bajarilgan: vektor LPU (JCGM 102:2011 §6.2), qamrov sohasi (§6.5, §7.7.2, §7.7.3), ko'p o'lchovli MCM (§7, §8), ko'p o'lchovli t (§5.3.2). Verified: Table 1, 2, 3, 4, 5, 6–7 (GUF), 11; JCGM 100 H.2.

**Qilinmagan (majburiy test yo'q, funksiya yo'q):**

| # | Nima | Sabab / oqibat |
|---|---|---|
| 1 | Oshkormas model h(Y, X) = 0 (§6.3) | vaqt yetmadi. §6.3.2 misoli va §9.5 (o'lchov bloklari massasi) qamrab olinmagan. Bunday model kiritib bo'lmaydi — foydalanuvchi Y ni oshkor ifodalashi kerak |
| 2 | Eng kichik qamrov sohasi (§7.7.4) | faqat ellipsoid va to'g'ri burchakli soha. Taqsimot Gaussdan uzoq bo'lsa (§9.2.4 kabi) ellipsoid eng kichik soha emas — hisobotda soha turi aniq yoziladi |
| 3 | Parserda `atan2` yo'q | §9.3 (fazaga o'tkazish) faqat GUF qatorlari bilan tekshirilgan (`atan(X2/X1)`); MCM qatorlari (Table 6–7) — test yo'q, chunki `atan` chorakni yo'qotadi. `atan2` qo'shish — alohida kichik ish (parser + hosila) |
| 4 | ν ≤ 2 bo'lgan t-kirishda vektor MCM | faqat marginal intervallar; U_y va soha berilmaydi (Q-5 qoidasining vektor ko'rinishi — loyiha qarori) |
| 5 | Ko'p chiqish + ko'p nuqta (kalibrlash nuqtalari) birga | UI da qo'llab-quvvatlanmaydi; shablon muharririda `outputs` maydoni yo'q (JSON orqali kiritiladi) |
| 6 | Brauzerda qo'lda ko'rilmagan | faqat jsdom testlari (`tests/ui/multivariate.test.js`) |

**P07 da topilgan, P06 ga ham tegishli (P13 ga):** Monte-Karlo natijasi **JS dvigateli versiyalari orasida bit darajasida bir xil emas**. O'lchov (2026-11-18): Node 22 va Chromium 157 da `Math.sin`, `cos`, `log`, `exp`, `atan`, `tan` ayrim argumentlarda oxirgi ikkilik xonada farq qiladi (`sqrt` va arifmetika — bir xil). Oqibat: R(0, 1) ketma-ketligi bir xil (faqat arifmetika), lekin Gauss kirishli (Box–Muller: ln, sin, cos) yoki trigonometrik modelli MCM natijalari ≈ 10⁻¹⁶ nisbiy (kvantillarda ≈ 10⁻¹²) farq qiladi — `jcgm101-9-2-2-mcm`, `jcgm102-9-2-2-mcm`, `jcgm102-9-4-mcm` da kuzatildi; `excel-gas-p2` (t va to'g'ri burchakli kirishlar) — aynan bir xil. Metrologik ahamiyati yo'q (yaxlitlangan natija o'zgarmaydi), lekin "bit darajasida takrorlanadi" da'vosi faqat **bir xil dvigatel versiyasi** ichida to'g'ri; `uc-calc/1` da MCM natijasini boshqa brauzerda qayta hisoblash "aynan bir xil emas" deb ko'rsatishi mumkin. **Variantlar (egasi qarori, P13):** (a) hozirgidek qoldirish, da'voni "bir xil muhitda" deb aniqlashtirish, qayta hisobda MCM uchun nisbiy tolerans (masalan 10⁻⁹); (b) ln / sin / cos ni dvigatelda o'z kodi bilan (faqat arifmetika, to'g'ri yaxlitlangan emas, lekin deterministik) — MCM raqamlari yana o'zgaradi, ENGINE major / minor. Vektor MCM modulli worker'da `script-src 'self'` ostida ishlashi Chromium 157 da tekshirildi (M = 2·10⁵, m = 3: ≈ 0,5 s, konsolda xato yo'q).

**P13 — egasi qarori B (2026-11-19): takrorlanuvchanlik masalasi YOPILDI.** Turli JS dvigatellarida oxirgi xonadagi farq qabul qilinadi va hujjatlanadi: xom qiymatlarning nisbiy farqi ≤ 1·10⁻¹⁴ (o'lchangan qiymat validatsiya hisobotida), hisobot qatlamida yaxlitlangan natija (y, U, k, interval uchlari) hamma brauzerda **aynan** bir xil bo'lishi shart; R(0, 1) ketma-ketligi bit darajasida bir xil; hisob bilan birga muhit (brauzer qisqa nomi / versiyasi) qayd etiladi (`src/io/env.js`; `uc-calc/1` → `env`, hisobot pasti); o'z log / sin / cos (fdlibm) **qilinmaydi**. Amalga oshirildi: `tests/crossbrowser/` (Playwright 1.63.0 — Chromium, Firefox, WebKit; CI `validation` job; tayanch — Node natijasi; `tests/cases/` dagi barcha 91 ta ishga tushiriladigan misol to'liq M bilan), `src/io/calc-json.js::reproduce` (`maxRel`, `close` — import oynasida "oxirgi xonada farq" alohida ko'rsatiladi). **O'lchov (Node 22.23 ↔ Chromium 157, 2026-11-19):** 28 807 ta sondan 242 tasi farq qiladi; yaxlitlangan farq — 0; R(0, 1) — bir xil; 14 ta son (4 ta JCGM 102 misolida) 1·10⁻¹⁴ dan oshadi — maks. 3,4·10⁻¹¹; ular shartlanganligi yomon hosila kattaliklar (deyarli singular U_y ning λ_min va k_p, nolga yaqin korrelyatsiya, sonli hosila tekshiruvi, bloklar bo'yicha 2·s). Qolgan sonlar bo'yicha maks. 9,8·10⁻¹⁵. Bu 14 ta qiymat istisnolar ro'yxatida (`tests/crossbrowser/exceptions.json`, yuqori chegara 10⁻⁹) — **egasi tasdig'ini kutadi: R-27 (1)**. **CI o'lchovi (2026-11-19, Playwright 1.63.0, Node 22 tayanch; 91 misol, 28 807 son):** Chromium 153 — 242 son farq qiladi, istisnolarsiz maks. 9,8·10⁻¹⁵, istisno 14 ta (maks. 3,4·10⁻¹¹); Firefox 155 — 431, maks. 5,7·10⁻¹⁵, istisno 7 ta (maks. 1,9·10⁻¹¹); WebKit 26.6 (Linux) — 539, maks. 9,8·10⁻¹⁵, istisno 14 ta (maks. 3,4·10⁻¹¹). Uchala brauzerda yaxlitlangan farq — 0, R(0, 1) — bir xil; istisnolar ro'yxatidan tashqari chegaradan oshgan qiymat yo'q. Linux dagi WebKit — Safari emas: Safari (macOS / iOS) qo'lda, PQ da.

**P07b natijasi (2026-11-19, `feat/p07b-multivariate-rest`, ENGINE 2.9.0).** Yuqoridagi jadvaldan **yopildi:** #1 oshkormas model (§6.3; §9.5 — Table 12–16 verified; §6.3.2 — oshkor yechim bilan tenglik), #2 eng kichik qamrov sohasi — **faqat m = 2** (§7.7.4 misoli verified), #3 `atan2` (§9.3 MCM, Table 6–7 verified); #5 ning yarmi — shablon muharririda `outputs`. Chromium da (mehmon yo'li) shablon muharriri sinab ko'rildi.

**P07b dan keyin qolgan (qilinmagan):**

| # | Nima | Sabab / oqibat |
|---|---|---|
| a | Oshkormas model uchun Monte-Karlo — **bajarildi (P27b, 2026-12-09, ENGINE 2.20.0)** | har bir sinovda tenglama LPU dagi yechuvchi bilan yechiladi (boshlang'ich nuqta — LPU bahosi); yaqinlashmagan sinov bo'lsa natija berilmaydi (`implicit_mc_nonconvergence`); qoldiq — R-30 (P27b bandi), KL-198 |
| b | Oshkormas modelni UI da kiritish shakli | `state.implicit` hisob fayli (`uc-calc/1`), `uc-model/1`, API yoki **shablon** (`implicit` bo'limi — JSON; muharrirda alohida shakl yo'q) orqali; natija sahifasi va hisobot ishlaydi. Kirishlar ro'yxati yoki oshkor formula o'zgarsa `implicit` bekor bo'ladi |
| c | Oshkormas modelda 2-tartibli hadlar va o'lchamlik tahlili | chiziqli ekvivalent orqali hisoblanadi — diagnostika yo'q (`notes: implicit_model`) |
| d | Eng kichik qamrov sohasi m > 2 | §7.7.4 Note 4: juda katta M talab qiladi; faqat ellipsoid va to'g'ri burchakli soha |
| e | Ko'p chiqish + ko'p nuqta: **nuqtalar orasidagi birgalikdagi soha** | egasi qarori (8-band): "faqat so'ralganda" — hozircha hisoblanmaydi (nuqtalararo kovariatsiya modeli yo'q: umumiy etalon hissasini nuqtalar orasida ajratish kerak bo'ladi); hisobotda shunday yoziladi. Vektor nuqtalarda muvofiqlik ustuni umumiy jadvalda yo'q (har bir nuqtaning bo'limida) |
| f | Ko'p chiqish + ko'p nuqta paneli va bosma hisobot **real brauzerda ko'rilmagan** | jsdom testlari bor (`tests/ui/multivariate.test.js`); sessiyada brauzer tekshiruvi ruxsat etilmadi |
| g | Annex B dagi K = Cᵀ byudjet uchun ishlatilmaydi | ortogonal almashtirishlar tuzilmaviy nollarni ≈ 10⁻¹⁶·‖C‖ shovqinga aylantiradi (chiqishga ta'sir qilmaydigan kirish byudjetda paydo bo'lardi) — sezgirlik koeffitsiyentlari C_y·C = C_x sistemasidan (LU), U_y — Annex B dan |

**P07b: egasi qarorlari (2026-11-19) — bajarildi:**

1. **Nyuton:** mezon o'zgarmadi (nisbiy qadam ≤ 10⁻¹² yoki turg'unlik ≤ 10⁻⁸; 50 iteratsiya) **+ yakunda qoldiq tekshiruvi**; yaqinlashmasa yoki qoldiq katta — `implicit_no_convergence` (`detail: 'residual'`).
2. **Singularlik** 10⁻¹³·max|C_y| — qoldi; **cond₁(C_y)** natijada (`implicit.cond`) va hisobotda.
3. **U_y — JCGM 102 Annex B (B.1 a–j)**; U_x ning Cholesky ko'paytuvchisi yo'q bo'lsa — LU yo'li ((10) + (9)) + info `implicit_lu_fallback` (MV2). Ikki yo'l §9.5.2 va §9.5.3 da 10⁻¹² nisbiy aniqlikda bir xil (test).
4. **y⁽⁰⁾ majburiy**; shablon `implicit.unknowns[].start` bilan standart qiymat beradi, foydalanuvchi qiymati ustun.
5. **To'r 100 × 100** standart, `smallestMesh` (10…500) bilan sozlanadi, hisobotda yoziladi.
6. **§9.3 testlari M = 3·10⁶** da qoladi.
7. Oshkormas model MCM — keyingi bosqich (yuqorida a).
8. **Ko'p chiqish + ko'p nuqta:** yagona k yo'q; U_j — chiqishning o'z bir o'lchovli qoidasi bilan; birgalikdagi qamrov — faqat nuqtaning qamrov sohasi (k_p, §6.5); har bir nuqta alohida.

**P07b: shu qarorlarni bajarishda tanlangan sonli tafsilotlar — egasi tasdig'ini kutadi:**

1. **Qoldiq chegarasi va masshtabi:** |h_ℓ| ≤ 10⁻⁸·(Σ_j |∂h_ℓ/∂Y_j|·max(|y_j|, |y_j⁽⁰⁾|) + Σ_i |∂h_ℓ/∂X_i|·|x_i|) (`IMPLICIT_DEFAULTS.residualTol`, `implicit.residualTol` bilan sozlanadi). Egasi "qoldiq katta" uchun son bermagan. Muqobillar: mutlaq chegara; qoldiqqa mos qadam ≤ κ·u(y_j).
2. **Shart soni — 1-norma** (cond₁ = ‖C_y‖₁·‖C_y⁻¹‖₁; aniq hisoblanadi). Muqobil: 2-norma (singulyar qiymatlar nisbati).
3. **Sezgirlik koeffitsiyentlari LU dan, U_y Annex B dan** (yuqorida g). Bitta chiqishda u_c — byudjet yig'indisi (JCGM 100 §5); Annex B qiymati `implicit.Uy` da — farq yaxlitlash darajasida (≤ 10⁻¹² nisbiy, test).
4. **Annex B c) da qatorlarni tanlash** (P·C_y = L·W_y) — manbada aytilmagan, sonli barqarorlik uchun.
5. **Vektor nuqtalarda "yagona k" katagi ko'rsatilmaydi**; skalyar va vektor nuqtalar aralash saqlansa — har biri o'z jadvalida.
6. **Shablonda `implicit`:** `model.formula` bo'sh bo'lishi shart, `variants` va `outputs` bilan birga ishlatilmaydi, birinchi noma'lum = `measurand.symbol`; `implicit` APPROVED da qulflangan.
7. **`outputs` qulflanadigan bo'limlar ro'yxatida** (avvalgi 7-band — javobsiz qolgan).

**Egasi tasdig'ini kutayotgan loyiha qarorlari (P07):**

1. **MV1 chegarasi** |r| > 0,5 → info (`docs/LINTER_RULES.md` §4 #24). JCGM 102 da son yo'q.
2. **Korrelyatsiya koeffitsiyentini ko'rsatish:** 3 o'nlik xona; |r| > 0,99 da qo'shimcha "1 − |r|" (JCGM 102 Table 11 dagi kabi). ILAC P14 r uchun qoida bermaydi.
3. **Adaptiv mezon:** U_y bo'yicha barqarorlik λ_max orqali (§7.8.2 bo'yicha), har bir kovariatsiya elementi bo'yicha emas.
4. **Singular chegarasi** λ_min / λ_max < 10⁻⁹.
5. **Chiqishga xos sozlamalar** (MPE, qaror qoidasi) faqat `outputs[j].settings` orqali; umumiy `settings` dagi MPE vektor hisobda e'tiborga olinmaydi.
6. **Ko'p o'lchovli t `nonNormalCorrelation: 'gaussian'` sozlamasidan ustun** (2.7.0 da MCM natijasi o'zgargan holat — CHANGELOG).

### R-28. AI yordamchi (P14): xavflar, egasi qarorlari va tasdiq kutadigan bandlar (O) — 2026-11-20

**Holat: amalga oshirildi** (`feat/p14-ai-assistant`); loyiha hujjati — [AI_DESIGN.md](AI_DESIGN.md), egasi tasdiqlagan (2026-11-20). `src/engine/` va `src/report/` o'zgarmagan (dvigatel xeshi va `ENGINE_VERSION` 2.10.0 — o'sha); 91 ta misol asos (`a4bc06c`) bilan bit darajasida bir xil.

**Egasi qarorlari (2026-11-20):** S-1 (a) manba nomi yuborilmaydi; S-2 (a) standart model `claude-opus-5-5`, sozlamada `claude-sonnet-5-5`; S-3 ogohlantirish matni tasdiqlandi; S-4 (a) `origin: 'ai'` faqat saqlash qatlamida; S-5 (b) nuqtalarda "qatorni tasdiqlash", "hammasini" yo'q; S-6 (a) lokal `guest` yoqa oladi; S-7 (b) "o'z kaliti" — alohida `ai.html`, asosiy CSP o'zgarmagan; S-8 (a) `AI_DRAFT → DRAFT` izohi ≥ 10 belgi; S-9 PR asosiy branchga qaratildi.

Xavflar va nazorat (to'liq jadval — `AI_DESIGN.md` §6): gallyutsinatsiya (son faqat manba parchasi bilan; parcha kirish matnida tekshiriladi; alohida tasdiq); noto'g'ri birlik (shablon validatori, o'lchamlik); yashirin tuzatma (AI ga natija yuborilmaydi; hisob faqat dvigatelda); to'qilgan havola (standart faqat hujjatdagi parcha bilan); prompt injection (javob — faqat ma'lumot, qat'iy sxema, ortiqcha maydon rad); kalit sizishi (faqat `ai.html`, `sessionStorage`); model versiyasi (auditda model va prompt versiyasi); ma'lumot chiqib ketishi (ruxsat ro'yxati + qo'riqchi + kanareyka testlari).

**P22-7 (2026-11-30) — qamrov toraytirildi va egasi qarorlari kiritildi** (`AI_DESIGN.md` §13.1; `CHANGELOG.md` "[ilova] — P22-7"). AI faqat (a) metodikadan shablon qoralamasi va (b) sertifikatdan reestr yozuvi uchun; tushuntirish va manba taklifi — AI'siz, deterministik (`src/ui/explain/`, `src/ui/sources/`), shuning uchun hisob holati (model, manbalar, topilmalar) tashqariga umuman ketmaydi (xavf kamaydi: ma'lumot oqimi, gallyutsinatsiyali izoh, AI taklif qilgan MPE manbasi). **Egasi qarorlari (2026-11-30):** (1) MPE filtri — **(c)**: majburiy savol "Qaysi kirish — kalibrlanayotgan asbob?", rad etish (`mpe_source_uut`) faqat o'sha kirishdagi MPE kalit so'zli yoki `specification` manbalarga, boshqa kirishlardagi `specification` — ruxsat; javobsiz — tasdiqlab / saqlab bo'lmaydi; javob shablonga yozilmaydi; (2) tushuntirish — deterministik, barcha rejimlar; (3) sertifikat sanasi — **(b)** oy nomlari lug'ati (uz lotin / kirill, ru, en); (4) almashinuv yozuvi — **(b) 15 daqiqa**; (5) `fallbacks` — **(a) qo'shilmaydi**. Quyidagi jadval — tarix uchun (bandlar yopilgan).

**Egasi javoblari (2026-12-01) — quyidagi 4 savol yopildi:** (1) builtin DRAFT shablonlar taklifda qatnashadi ("qoralama shablondan" belgisi bilan) — **maqul**; (2) "Tushuntirish" bosma hisobotga — **hozir emas**, keyingi bosqich P22-9 (ixtiyoriy ilova, standart holatda o'chiq, "avtomatik izoh — natijaga ta'sir qilmaydi" belgisi); (3) **birlik qoidasi:** ikkala tomonda birlik bo'lsa — aniq mos kelishi shart (bo'shliqlar normallashtirilgan); biri yo'q bo'lsa — belgi bo'yicha va taklifda "birlik tekshirilmagan" belgisi (kirish birliklari maydoni Ma'lumotlar qadamida bor — avvalgi "UI maydoni yo'q" yozuvi xato edi, tuzatildi); (4) **saqlash bloklanmaydi** — javobsiz qoralama ham AI_DRAFT bo'lib saqlanadi; javobgacha faqat (a) MPE / `specification` belgili manbalarni tasdiqlash va (b) `AI_DRAFT → DRAFT` o'tishi bloklanadi. Qoldiq ham yopildi: ko'p nuqtali hisobda "Tushuntirish" faqat joriy nuqta uchun.

**P22-7 da paydo bo'lgan savollar (tarix — yuqoridagi javoblar bilan yopilgan):**

| # | Savol | Hozirgi holat | Variantlar |
|---|---|---|---|
| 1 | Deterministik manba taklifida builtin DRAFT shablonlar qatnashsinmi? | ha, "qoralama shablondan" belgisi bilan (hozir APPROVED shablon yo'q — aks holda taklif bo'sh bo'lardi) | (a) shunday; (b) faqat APPROVED / REVIEWED |
| 2 | "Tushuntirish" bloki bosma hisobotga ixtiyoriy ilova bo'lsinmi? | yo'q — faqat ekranda | (a) shunday; (b) keyingi bosqichda, foydalanuvchi tanlasa (`src/report/` ga tegiladi — markup xeshi yangilanadi) |
| 3 | Umumiy kirishni aniqlash: hisobda kirish birligi ko'rsatilmagan bo'lsa | belgi bo'yicha moslanadi (kirish birliklari uchun UI maydoni hali yo'q — qat'iy "belgi va birlik" bilan shablonsiz hisobda taklif deyarli chiqmas edi); birlik ko'rsatilgan bo'lsa — aynan mos kelishi shart | (a) shunday; (b) qat'iy: birliksiz kirish mos kelmaydi |
| 4 | Javobsiz holatda qoralamani saqlash | bloklangan ("kalibrlanayotgan asbob" savoli majburiy) | (a) shunday; (b) saqlashga ruxsat, faqat belgili manbalar sonlari tasdiqlanmaydi |

**Qoldiq (P22-7):** AI oynasi (yoqilgan holat) va reestrdagi kirish nuqtasi real brauzerda qo'lda ko'rilmagan (jsdom).

**Qoldiq xavf:** foydalanuvchi yuklagan hujjatdagi shaxs ismlari (dastur faqat ogohlantiradi); "o'z kaliti" rejimida ma'lumot chet el xizmatiga ketadi — yuridik baho egasida (`docs/DATA_RESIDENCY.md`); brauzerdagi kalit XSS da o'g'irlanishi mumkin (to'liq yechim — server orqali chaqiruv, P15 dan keyin); rasmdan o'qilgan qiymatlarda manba parchasi tekshirilmaydi; prompt matni "o'z kaliti" rejimida 15 daqiqagacha IndexedDB da turadi (P22-7 gacha — 1 soat).

**Amalga oshirishda paydo bo'lgan loyiha qarorlari — egasi tasdig'ini kutadi** (`AI_DESIGN.md` §13):

| # | Band | Hozirgi holat | Variantlar |
|---|---|---|---|
| 1 | MPE filtri | kalit so'zlar (uz / ru / en) bo'yicha rad; `kind: 'specification'` rad etilmaydi, ogohlantirish bilan ko'rsatiladi (etalon pasport xatosi — to'g'ri manba) | (a) shunday; (b) model turi `error` bo'lsa `specification` ham rad etiladi (etalon pasporti ham tushib qoladi); (c) foydalanuvchidan "qaysi kirish — kalibrlanayotgan asbob" so'raladi va faqat o'shanga rad |
| 2 | Tushuntirish va bosma ilova | faqat GUM hisobi | (a) shunday; (b) regressiya / top-down / maxsus rejimlar ham ulanadi (keyingi PR) |
| 3 | Sertifikat sanasi | faqat raqamli ko'rinishlar; oy nomi bilan — rad | (a) shunday; (b) oy nomlari (uz / ru / en) lug'ati qo'shiladi |
| 4 | Almashinuv yozuvi muddati | 1 soat | (a) shunday; (b) qisqaroq (masalan 15 daqiqa) |
| 5 | `fallbacks` (rad etilganda zaxira model) | qo'shilmagan (beta parametr) | (a) shunday; (b) qo'shiladi |

**Qilinmagan:** server orqali chaqiruv; ilova ichida PDF matnini ajratish; real API bilan sinov (faqat mock); Firefox / Safari da qo'lda ko'rish.

### R-27. Validatsiya paketi (P13): egasi qarorini kutadigan bandlar (O) — 2026-11-19

Bajarilgan: `docs/validation/` (reja, talablar, RTM, o'zgarishlarni boshqarish, cheklovlar, PQ / URS shablonlari, FAQ), `scripts/validation-report.js`, `scripts/rtm.js`, `scripts/build-site.js`, `scripts/cases-snapshot.js`, `.github/workflows/deploy.yml`, `tests/crossbrowser/`, `tests/crosscheck/num/`, `validation.html`, `docs/manual/`. Hisob natijalari o'zgarmagan (91 misol P12 bilan bit darajasida bir xil).

**Loyiha qarorlari — egasi tasdiqlaguncha "tasdiq kutadi":**

| # | Nima | Hozirgi amal | Variantlar |
|---|---|---|---|
| 1 | **Brauzerlararo mezon B: shartlanganligi yomon kattaliklar.** 1·10⁻¹⁴ chegarasi 14 ta hosila qiymatda (4 ta JCGM 102 misoli) bajarilmaydi — maks. 3,4·10⁻¹¹ (R-24 dagi o'lchov); yaxlitlangan natijalar aynan bir xil | (a) aniq istisnolar ro'yxati: (misol, yo'l) + sabab, yuqori chegara 10⁻⁹; ro'yxatda yo'q qiymat 1·10⁻¹⁴ dan oshsa — CI xatosi; istisnolar va o'lchangan farqlar validatsiya hisobotida | (a) hozirgidek; (b) 1·10⁻¹⁴ faqat hisobotga chiqadigan kattaliklarga (y, u, U, k, ν_eff, interval uchlari), qolganlari faqat o'lchanadi; (c) chegarani shartlanganlik soniga bog'lash (10⁻¹⁴·cond); (d) vektor natijalar uchun alohida chegara (masalan 10⁻⁹) |
| 2 | **Saytga chiqadigan fayllar** (hozir branch'dan butun repo ochiq; Actions ga o'tgach — faqat oq ro'yxat, `docs/DEPLOY.md` §3) va **validatsiya hisobotining ommaviyligi** | oq ro'yxat: 4 ta HTML, `src/`, `vendor/`, `schemas/`, `templates/builtin/`, `LICENSE` + yaratilgan qo'llanma, validatsiya hujjatlari va hisobot — **ommaviy** | (a) hozirgidek; (b) validatsiya hisoboti va hujjatlari faqat CI artifact (saytda yo'q); (c) `docs/*.md` ning boshqalari ham HTML bo'lib chiqsin; (d) `docs/references/` dagi ochiq litsenziyali PDF lar ham |
| 3 | **NUM bilan solishtirish toleransi** (`tests/crosscheck/num/lib.js::compare`) | NUM ko'rsatgan oxirgi xonaning ±½ i + MCM tarqoqligi: o'rtacha 4·√2·u/√M, standart og'ish 4·√2·u/√(2M), interval uchlari — 3 baravar kengroq | natijalar kiritilganda o'lchangan tarqoqlik (`tests/tools/mc-scatter.js` uslubida) bilan qayta ko'riladi |
| 4 | **Deploy boshqaruvi:** `deploy` job faqat `PAGES_DEPLOY = actions` o'zgaruvchisi bilan ishlaydi (Pages manbasi o'tkazilguncha qizil bo'lmasligi uchun); deploy branch'lari — `claude/create-uncertainty-platform-y5EVM` va `main`; asosiy branch'da `test.yml` alohida yurmaydi (deploy.yml ichida) | amalda | (a) hozirgidek; (b) o'zgaruvchisiz (manba o'tkazilmaguncha deploy job qizil); (c) boshqa branch nomi |
| 5 | **Semver:** mavjud natijani o'zgartiradigan o'zgarish major yoki minor? (2.6.0 da MCM raqamlari o'zgargan, minor deb belgilangan) | yozma qoida yo'q; amaldagi tajriba — CHANGELOG da alohida ko'rsatish (`docs/validation/CHANGE_CONTROL.md` §1) | (a) natija o'zgarsa har doim major; (b) hozirgidek minor + CHANGELOG da belgi; (c) faqat LPU natijasi o'zgarsa major |
| 6 | **Shablon muharriridagi "Kim" maydoni** (`src/ui/tpl/app.js::persist`): erkin matn, audit `actor` ga yoziladi; yorliqda "login yoki rol, ism emas" deyilgan, lekin texnik cheklov yo'q (faqat IndexedDB, Firebase'ga yozilmaydi) | o'zgartirilmagan (P13 doirasidan tashqari) | (a) qoldirish; (b) rol ro'yxatidan tanlash (`cleanRole` — reestr va P12 dagidek) |
| 7 | **RTM holati `manual`** (3 talab: P01, P09, P10 dagi bir martalik mutatsiya tekshiruvlari — avtomatik test yo'q) | aniq belgi sifatida qabul qilingan (`unverified` / `pending` qatorida) | (a) hozirgidek; (b) mutatsiya testini avtomatlashtirish (keyingi bosqich); (c) bu qatorlarni talablardan chiqarish |
| 8 | **Talablar ro'yxati** (`docs/validation/REQUIREMENTS.md`, 312 ta: 289 tasi eski matritsadan ko'chirilgan, 14 GOV, 9 VAL) va **ASSESSOR_FAQ / KNOWN_LIMITATIONS** | yozilgan | egasi ko'rib chiqadi va tasdiqlaydi |

**Egasi qarorlari (2026-11-20):**

| # | Qaror |
|---|---|
| 1 | **(a)** — aniq istisnolar ro'yxati (`tests/crossbrowser/exceptions.json`), har biri sababi bilan, yuqori chegara 10⁻⁹; yangi band faqat egasi tasdig'i bilan. Sabab: yaxlitlangan natijalar uchala brauzerda aynan bir xil; istisnolar — hisobotga chiqmaydigan, shartlanganligi yomon hosila kattaliklar. |
| 2 | **(a)** — saytga faqat oq ro'yxat; validatsiya hisoboti va hujjatlari **ommaviy** (shaffoflik — EHM ro'yxati va akkreditatsiya uchun). `docs/references/` dagi PDF lar saytga **chiqmaydi** (qayta tarqatish shartlari har xil). |
| 3 | Joriy tolerans vaqtincha qabul; NUM natijalari kelgach o'lchangan tarqoqlik bilan qayta ko'riladi. |
| 4 | **(a)** — `PAGES_DEPLOY = actions` o'zgaruvchisi bilan. |
| 5 | Yangi semver qoidasi — `docs/validation/CHANGE_CONTROL.md` §1 (yaxlitlangan natija o'zgarsa — major); 2.10.0 dan keyin, retroaktiv emas. |
| 6 | **(b)** — shablon muharriridagi "Kim" maydoni rol ro'yxatidan (`cleanRole`), erkin matn yo'q. **Bajarildi (2026-11-20, P14 PR):** `src/ui/tpl/view.js::roleSelectHTML`, test `tests/ui/ai.test.js`. |
| 7 | **(a)** — `manual` holati izoh bilan qoladi; mutatsiya testini avtomatlashtirish — keyinroq. |
| — | Ruscha nusxa — faqat `ASSESSOR_FAQ.md` va `KNOWN_LIMITATIONS.md`. Safari — egasi qo'lda (PQ). PTB TraCIM va mustaqil tashqi ko'rib chiqish — rejada. |

**Egasi bajaradigan / beradigan:**
- GitHub → Settings → Pages → Source: "GitHub Actions", so'ng `PAGES_DEPLOY = actions` (`docs/DEPLOY.md` §4); birinchi deploy'dan keyingi tekshiruv ro'yxati (§5).
- NIST Uncertainty Machine da 5 ta misolni ishga tushirish va natijalarni `tests/crosscheck/num/` ga kiritish (README); NUM qo'llanmasi PDF i → `docs/references/`.
- Safari (macOS / iOS) da qo'lda tekshiruv (PQ).

**Ko'chirishda topilgan va tuzatilgan (ma'lumot uchun):** `CHANGELOG.md` da `## [2.7.0]` sarlavhasi avvalgi merge'da buzilgan edi — tiklandi (matn o'zgarmagan). `src/report/rounding.js` izohi: ILAC P14 yaxlitlash bandi §5.4 emas, **§5.3** (PDF bilan solishtirildi). Eski matritsadagi eskirgan holatlar (JCGM 102 / 106 / ILAC "PDF yo'q", Shewhart / Westgard "unverified") `CLAUDE.md` bo'yicha yangilandi.

**Qilinmagan (P13):** PTB TraCIM bilan tekshiruv (rejalashtirilgan); validatsiya hujjatlarining ruscha nusxasi — **`ASSESSOR_FAQ.ru.md` va `KNOWN_LIMITATIONS.ru.md` qo'shildi (2026-11-20)**, qolgan hujjatlar o'zbekcha; Safari; GitHub Actions `action` larini commit SHA bo'yicha qotirish — **bajarildi (P29a, 2026-12-08: to'liq SHA + izohda versiya, Dependabot haftalik; `tests/build/workflows.test.js`)**; mustaqil tashqi ko'rib chiqish; saytdagi "Validatsiya" sahifasi va yig'ilgan sayt faqat Chromium da lokal ko'rildi (Firefox / WebKit — CI tutun-testi).

**P29a (2026-12-08) — deploy'dan keyingi nazorat, qaytarish, reliz (hisob o'zgarmagan).** Qo'shildi: jonli sayt tutun-testi (`tests/crossbrowser/live.js` — faqat o'qish; `deploy.yml` → `smoke`, uch brauzer, `--expect-sha`), qaytarish (`workflow_dispatch` → `ref`), reliz (`release.yml`, faqat qo'lda), action'lar SHA bilan. **Qoldiq xavf:** (1) `smoke`, qaytarish va reliz GitHub'da hali BIR MARTA HAM ishga tushmagan — Pages manbasi o'tkazilmagan (egasi qadami, `docs/DEPLOY.md` §4); workflow tuzilmasi testda, haqiqiy ishga tushirish — birinchi deploy'da (REQ-DEP-006…008 — `pending`); (2) `smoke` kirishni (Firebase Auth) va saqlashni sinamaydi — yozuvchi so'rovlar ataylab to'xtatiladi (qo'lda — §5.2); (3) qaytarishda test qadamlari ro'yxati joriy branch'dan, kod — ref dan: P29a dan eski ref uchun `test` yiqilishi mumkin (`git revert` yo'li — §7 B); (4) konsoldagi Firestore qoidalari CI dan ko'rinmaydi — egasi solishtiradi (§4.1); (5) tutun-testidagi etalon hisob faqat yaxlitlangan y, U, k ni hukm qiladi (namunadagi harorat manbasi yaxlitlangan sezgirlik bilan — xom U ≈ 10⁻⁶ nisbiy farq; 10⁻⁹ solishtiruv — `npm test` va `test:browsers` da); (6) Safari va haqiqiy telefon — qo'lda (R-29).

### R-26. PT va usul validatsiyasi: egasi qarorlari va tekshirilmagan qism (O) — P12 (2026-11-19, ENGINE 2.10.0)

Bajarilgan: `src/engine/pt/` (z, z′, ζ, E_n, PT tarixi → top-down), `src/engine/validation/` (Grubbs, Cochran, bir omilli ANOVA, t / F testlari, recovery → P09, chiziqlilik → P08, LOD/LOQ, top-down qoralama), saqlash (IndexedDB v2), UI, hisobot, linter L3. **Verified:** NIST/SEMATECH e-Handbook §1.3.5.17.1, §7.4.3, §2.4.4.1–2.4.4.2, §1.3.5.3, §1.3.5.9 (D-22 — manbada G kesilgan).

**Egasi qarorlari (2026-11-19) — kiritildi:**

| # | Qaror | Amalga oshirilishi |
|---|---|---|
| 1 | PT chegaralari va 10⁻¹² tolerans **tasdiqlandi**: \|z\|, \|z′\|, \|ζ\| ≤ 2 qoniqarli; 2 < \|·\| < 3 shubhali; ≥ 3 qoniqarsiz; \|E_n\| ≤ 1 qoniqarli; chegaradagi qiymat qoniqarli | `PT_LIMITS`, `PT_BOUNDARY_TOL` = 10⁻¹². **Hisobotda ball 2 o'nlik xonagacha** (`scoreText`, round half away from zero), **baho — yaxlitlanmagan qiymatdan** (dvigatel); qoida va tolerans hisobot izohida (`pt_score_rule`) |
| 2 | ANOVA s_b² < 0 → 0 + info — **tasdiqlandi** | `anova_negative_component` |
| 3 | Grubbs (α = 0,05; bitta chetga chiquvchi; avtomatik chiqarish yo'q) — **tasdiqlandi** | o'zgarishsiz |
| 4 | Cochran **"(unverified)" belgisi bilan ko'rsatiladi**, belgi bosma hisobotda ham | test sarlavhasida `(unverified)` + izoh qatori (ekran va bosma), `cochran_unverified` topilmasi |
| 5 | LOD/LOQ: k_Q = 10; kalibrlash usuli "(unverified)" belgisi bilan — **tasdiqlandi** | shu belgi blank va kalibrlash usullarida |
| 6 | **L3 — info darajasida yoqildi** (oxirgi PT raundi qoniqarsiz) | `src/engine/linter/rules/l03-pt-last-round.js`, kod `pt_last_unsatisfactory`; hisob seriyaga aniq bog'langanda (`settings.ptLink` — seriya nusxasi: "Joriy hisobga bog'lash" yoki "→ Top-down"); `docs/LINTER_RULES.md` §4 #30; ijobiy va salbiy testlar (`tests/engine/linter-l3.test.js`) |
| 7 | **ν(s_I) — Welch–Satterthwaite** (JCGM 100:2008 G.4.1; "loyiha qarori" belgisi bilan): s_I² = MS_b/n₀ + (1 − 1/n₀)·MS_w; ν = s_I⁴ / [(MS_b/n₀)²/(k − 1) + ((1 − 1/n₀)·MS_w)²/(N − k)]; s_b² < 0 → s_I = s_r, ν = N − k | `oneWayAnova` → `nu.sI`, `nuSIRule`; NIST §7.4.3 misolida **ν = 3,903** (test, ≈ 3,90); qoralamada `validationBasis.precision.nuSI` → ustaning ν maydoni (`statedNu`, dvigatelda `stated.nu` — ixtiyoriy, berilmasa avvalgidek n − 1), foydalanuvchi o'zgartira oladi; hisobotda "loyiha qarori" deb yoziladi |
| 8 | PT trend qoidalari | qo'shilmagan (manba yo'q) — faqat grafik |

**Tekshirilmagan:** ISO 13528:2022 (ball formulalari, u(x_pt) > 0,3·σ_pt), ISO/IEC 17043:2023, ISO 5725-2:2025 (Cochran — §8.3.4 / Table 5, Grubbs — §8.3.5 / Table 6; P23: nusxa egasida, jadval bilan solishtiruv kutilmoqda — R-33), Eurachem PT Guide 2021, Eurachem Fitness for Purpose 2014 (LOD/LOQ), ICH Q2 (kalibrlash LOD), teng bo'lmagan guruhlarda n₀. **Qilinmagan:** real brauzerda qo'lda ko'rish (faqat jsdom), raundlarni jadvalda joyida tahrirlash (o'chirib qayta qo'shiladi), trend qoidalari, generalized ESD; L3 uchun seriya ↔ shablon avtomatik bog'lash (bog'lash — foydalanuvchi harakati).

**P30 (2026-12-09, ENGINE 2.20.1) — bepul manbalar bilan solishtiruv** (PDF lar repoda yo'q — mualliflik huquqi; qaydnomalar `docs/references/Eurachem_PT_Guide_2021-NOTES.md`, `Eurachem_FfP_2025-NOTES.md`):
- **PT:** z, z′, ζ, E_n formulalari va talqin chegaralari (2 / 3; E_n 1; chegaradagi qiymat qoniqarli) — Eurachem PT Guide (3rd ed. 2021) §7.2.4 bilan **mos**; u(x_pt) < 0,3·σ_pt — §7.2.6 bilan mos. Guide da sonli misol yo'q — ballar testi mustaqil qo'lda hisob bo'lib qoladi. `pt_limits_unverified` endi chiqmaydi (kod eski yozuvlar uchun saqlanadi); `pt_unsatisfactory`, `pt_questionable`, `pt_uxpt_large` — "unverified" belgisiz. ISO 13528 — hamon unverified (refda belgi bilan).
- **LOD / LOQ (5-qaror):** blank usuli — Eurachem FfP (3rd ed. 2025) §5.3.2 (Figure 4), Quick Reference 3, 4 bilan mos; **Misol 4** (s₀ = 1 mg/kg: s′₀ = 1,4 va 1 mg/kg) majburiy test. 5-qarordagi "(unverified)" belgisi **blank usulidan olib tashlandi** (manba qo'shilgach tekshirish — CLAUDE.md P12 bandi); kalibrlash usuli (3,3 / 10 — ICH Q2) FfP da yo'q — belgi qoladi (REQ-PTV-025). **Egasi tasdiqladi (2026-12-09).**
- **Avvalgi havola:** FfP 2-nashr (2014) §6.2 → 3-nashr (2025) §5.3.
- **JCGM PDF lari (egasi qarori 2026-12-09):** JCGM 100 / 101 / 102 / 106 PDF lari repodan olib tashlandi (BIPM: ommaga onlayn qayta tarqatish yozma ruxsatsiz taqiqlangan) — `docs/references/JCGM_10x_20xx-NOTES.md` qaydnomalari. **Qoldiq:** PDF lar git tarixida qoladi; tarixni tozalash (force-push) — faqat egasi buyrug'i bilan.

**ISO 13528:2022 va ISO/IEC 17025:2017 bilan solishtiruv (2026-12-09, ENGINE 2.22.1)** (egasi bergan litsenziyalangan nusxalar; matn repoda yo'q):
- **ISO 13528:** z, z′, ζ, E_n formulalari — Annex E.4 (IMEP 111, 84 ball) bilan mos (`tests/fixtures/iso13528-2022/E.4.json`); z / ζ talqini §9.4.2, §9.6.2 bilan mos; u(x_pt) < 0,3·σ_pt — §9.2.1 Formula (10) bilan mos. **E_n = 1,0 chegarasi** — ISO 13528 §9.7.2 va ISO/IEC 17043:2023 B.4.1.3 e) da harakat signali, R-26 #1 da qoniqarli → D-28. **Egasi qarori (2026-12-09): (b)** — ENGINE 2.24.0: yangi seriyalar `enRule: 'ISO 13528:2022'` (|E_n| ≥ 1 qoniqarsiz), eski seriyalar (maydon yo'q) — avvalgi qoida, natija bit darajasida o'zgarmagan; landing sahifasidagi "Malaka sinovlari" — tekshirilgan.
- **ISO/IEC 17025:** koddagi barcha band havolalari mazmunga mos (`docs/references/ISO_IEC_17025_2017-NOTES.md`). `requisites.js::REQUIRED` da §7.8.2.1 k), l), n), p) va §7.8.4.1 d) yo'q — egasiga savol edi. **Egasi qarori (2026-12-09, tavsiya):** l) — sertifikat ilovasi, sinov protokoli va muvofiqlik bayonotida doimiy bayonot; k), n), p), §7.8.4.1 d) — ixtiyoriy rekvizit maydonlari (standartda "tegishli bo'lsa"; `REQUIRED` va QORALAMA sabablari o'zgarmagan); `REQUISITES_REF` dan "(unverified)" olib tashlandi (ENGINE 2.24.0).

### R-25. Laboratoriya reestri: tekshirilmagan qism va ochiq qarorlar (O) — P11 (2026-11-18, ENGINE 2.8.0)

Bajarilgan: etalonlar reestri, drift taklifi, CMC jadvali, Shewhart kartalari, Westgard qoidalari, kalibrlash intervali tavsiyasi, linter L1 / L2, hisobot bo'limlari, import / eksport, sxema migratsiyasi 2 → 3. Verified: ILAC P14:09/2020 §4.1–4.3, §5.5; ILAC P10:07/2020 §2.

**Tekshirilmagan (manba repoda yo'q yoki sessiyada ochilmadi):**

| # | Nima | Holat |
|---|---|---|
| 1 | ISO/IEC 17025:2017 §6.4, §6.5, §7.7.1 | pullik, repoda yo'q — faqat izohlarda "(unverified)"; linter `ref` da ko'rsatilmaydi |
| 2 | Shewhart konstantalari (NIST e-Handbook §6.3.2.1) | **sayt P11 sessiyasida tarmoq siyosati sababli ochilmadi.** Qiymatlar ta'rifdan (ko'lam momentlari) mustaqil sonli integrallash bilan ±0,001 ichida tekshirilgan. NIST misoli (§6.3.2.2) testi — `todo`. Egasi sahifani PDF sifatida `docs/references/` ga qo'shgach — "verified" ga o'tkaziladi (tarmoq ruxsati berilmaydi — egasi qarori 2026-11-18) |
| 3 | Westgard qoidalari | **yopildi (2026-11-19):** egasi nusxasi bilan solishtirildi (PDF © AACC — repoda qaydnoma `docs/references/westgard-1981-NOTES.md`); W-4 1₂s darvozasi (standart yoqilgan, sozlama), W-5 `westgardMulti` — 2.8.1 |
| 4 | Kalibrlash intervali | ILAC G24 / OIML D 10:2022 repoda bor, lekin §6.3 aniq formula bermaydi — hisob loyihaniki |

**Loyiha qarorlari — egasi tasdiqladi (2026-11-18):** 1–6 o'zgarishsiz; 7 — R₄s ni seriya belgisisiz ketma-ket juftlikka qo'llash "loyiha yaqinlashuvi" deb belgilanadi (natijada `approximation: true`, topilmada va `docs/LINTER_RULES.md` §4 da); 9 (rol) — o'zgartirish bilan: mehmon lokal rejimda tahrirlay oladi, audit izida rol `guest`, yozuvda `savedBy: 'guest'`, shunday yozuvdan foydalangan hisobotda info topilma "reestr yozuvi autentifikatsiyasiz kiritilgan" (`registry_unauthenticated`, `cmc_unauthenticated`; uch tilda). **Manbalar:** NIST e-Handbook §6.3.2.1, §6.3.2.2 va Westgard sahifasini egasi PDF sifatida `docs/references/` ga qo'shadi (tarmoq ruxsati berilmaydi); qo'shilguncha shu havolalar "(unverified)".

1. **Etalon muddati o'lchash sanasiga nisbatan tekshiriladi** (`settings.measurementDate`), bugungi sanaga emas: etalon ishlatilgan kuni amalda bo'lishi kerak; eski hisobni keyin ochganda topilma o'zgarmaydi. Muddatning oxirgi kuni — amalda. Sana ko'rsatilmasa — warning (tekshirilmadi). "Reestrdan tanlash" sanani bugungi kun bilan to'ldiradi (o'zgartirish mumkin).
2. **Linter darajalari** (`docs/LINTER_RULES.md` §4 #25–#28): muddati o'tgan → error; ≤ 30 kun → info; akkreditatsiya belgisi yo'q → warning (CIPM MRA NMI yo'li belgisiz ham dalil); sohadan tashqari → warning.
3. **Interpolyatsiya:** tuzatma — chiziqli; **U — ikki qo'shni nuqtadan standart noaniqligi kattasi** (k va ν o'sha nuqtaniki); ekstrapolyatsiya yo'q. Muqobil: U ni ham chiziqli interpolyatsiya qilish.
4. **Drift standarti:** a = |ΔC| (oxirgi ikki kalibrlash), to'g'ri burchakli, √3. `trend` usulida a = |og'malik| × (oxirgi kalibrlashdan o'lchash sanasigacha).
5. **Kalibrlash intervali:** chegara sharti |C(t)| + U_oxirgi = L (standart, konservativ) yoki |C(t)| = L; chiziqli OLS; kamida 3 ta kalibrlash.
6. **CMC:** diapazon chegaralari kiradi; tutashgan ikki diapazon nuqtasida CMC si kattasi olinadi; jadval qatori qo'lda kiritilgan CMC dan ustun; sohadan tashqarida CMC bilan solishtirilmaydi (below_cmc chiqmaydi, faqat outside_scope); nisbiy CMC foizda.
7. **Westgard:** qat'iy tengsizlik (aynan 2s / 3s — buzilish emas); R₄s — seriya belgisi hamma nuqtada bo'lsa seriya ichida, aks holda ketma-ket juftlikda; 10ₓ da aynan o'rtachadagi nuqta ketma-ketlikni uzadi; belgilangan (target) o'rtacha va s bo'lsa chegaralar undan, aks holda kartaning o'z ma'lumotidan; X̄–R da target s — bitta kuzatuvniki (o'rtacha uchun s/√n).
8. **s_Rw kartadan** — barcha natijalarning oddiy tajriba standart og'ishi (n − 1), MR̄/d₂ emas; top-down ga `control_series` sifatida uzatiladi (ν = n − 1).
9. **Rol:** etalonlar va CMC — xodim (`employee`) tahrirlay olmaydi; QC kartasiga xodim natija qo'shadi (kartani o'chirish tugmasi xodim uchun o'chirilgan; saqlash qatlami QC yozuvlarini rol bo'yicha cheklamaydi); tizimga kirmagan foydalanuvchi (`guest`, sinov / yakka lokal rejim) tahrirlay oladi. Lokal rejimda bu himoya ogohlantirish darajasida (P15 da server).
10. **Reestr bog'lanishi uziladi**, agar foydalanuvchi reestrdan tortilgan U, k, ν yoki taqsimotni qo'lda o'zgartirsa (manba "qo'lda kiritilgan" bo'lib qoladi, xabar chiqadi).

**Qilinmagan:** CMC ning matritsa va grafik ko'rinishlari (ILAC P14 §4.2 d, e); interpolyatsiya uchun P08 regressiyasi (faqat chiziqli); reestrni `.xlsx` ga eksport (CSV va JSON bor); import oynasida ustunlarni qo'lda moslash (faqat sarlavha bo'yicha); CMC jadvalini `.xlsx` dan import (faqat `uc-registry/1` JSON orqali); bir nechta nazorat darajasi bitta kartada; vektor (ko'p chiqishli) hisobda CMC jadvali chiqishga xos emas; bosma hisobot real brauzerda qo'lda ko'rilmagan (ekran — Chromium da ko'rildi).

### R-10. Hisoblash mantig'ining takrorlanishi (O)
- `typeB.js:73-81, 204-221` u_B ni mustaqil hisoblaydi; `typeB.js:241` korrelyatsiyani `typeA` (usulsiz) bilan ko'rsatadi, `evaluate` esa `typeAx` bilan. Ekrandagi va hisobotdagi qiymatlar farq qilishi mumkin. Batafsil: ARCHITECTURE.md §4.

### R-11. Preset va test ma'lumotlari ikki joyda (O)
- `presets.js:345-399` va `tests/excel-cases.js` bir xil holatlarni turli tuzilmada saqlaydi. Test preset'ni tekshirmaydi.

### R-17. Me'yoriy hujjatlar to'liq emas (Y)
- `docs/references/` da: JCGM 100:2008, JCGM 101:2008, EA-4/02 M:2022, EURACHEM QUAM 2012, Nordtest TR 537 ed.4.
- **Yo'q:** JCGM 102:2011, JCGM 106:2012, JCGM GUM-6:2020, ILAC P14:09/2020, ILAC G8:09/2019, COOMET R/GM/32:2017, EURACHEM UfS 2019. Kod va UI ularga havola qiladi (`report.js:41`, `typeB.js:290`, `points.js:4`, `calc.js:256`), lekin tekshirib bo'lmaydi.
- Gemini hisobotidagi 18 ta test misolining ko'pi pullik ISO hujjatlariga (ISO/TS 28037, ISO 21748, ISO 19036) tayanadi — ularni repoga qo'yib bo'lmaydi.

---

## 3. Xavfsizlik va shaxsiy ma'lumotlar

### R-S1. Firestore qoidalari (K)
- `firestore.rules` repoda yo'q; `firebase-config.js:9` "Test mode" ni tavsiya qiladi. Test rejimi — `allow read, write: if true` (muddat bilan). Agar shunday bo'lsa, `apiKey` ochiq bo'lgani uchun (bu Firebase'da normal) **istalgan kishi** `organizations` va `employees` ni o'qiy/yoza/o'chira oladi: INN, telefon, F.I.Sh., parol xeshlari, `rawPwd`, `active`/`paymentStatus` (o'zini o'zi aktivlashtirish).
- Autentifikatsiya to'liq mijoz tomonda: `login()` hujjatni xesh bilan birga yuklab oladi va brauzerda solishtiradi.
- SHA-256 + statik tuz (`auth.js:187`) — sekin KDF emas; xeshlar sizib chiqsa 6 belgili parollar tez topiladi.
- O'RQ-547 (shaxsga doir ma'lumotlarni lokalizatsiya qilish) masalasi Gemini hisobotida ko'tarilgan — huquqiy tahlil kerak, bu texnik audit doirasidan tashqarida.

### R-S2. Super-admin paroli mijoz kodida (K)
- `firebase-config.js:26-29`: login va parol ochiq matnda, GitHub Pages orqali har kimga yuboriladi. `superadmin.html:375-377` uni brauzerda solishtiradi.

### R-S3. Xodim parollari ochiq matnda (K)
- `auth.js:362` `rawPwd` Firestore'ga yoziladi va `admin.html:479-480` da ko'rsatiladi.

### R-S4. Imzosiz sessiyalar (K)
- `uc_session` (`auth.js:251`) va `uc_sa_session = 'true'` (`superadmin.html:346`) — brauzer konsolidan yozilsa admin/super-admin paneli ochiladi. Hamma tekshiruv mijoz tomonda.

### R-S5. XSS (innerHTML) (Y)
`innerHTML` ishlatilishi: `app.js` 7, `table.js` 8, `typeB.js` 5, `report.js` 3, `admin.html` 11, `index.html` 3, `superadmin.html` 2. Ko'pchilik joyda `escHtml` ishlatilgan ✅, lekin:
1. **`app.js:96` `showToast(msg)`** — `msg` escape'siz `innerHTML`. `typeB.js:352-355` unga foydalanuvchi matnini uzatadi: `result.detail` = B komponent **nomi** (`bad_halfwidth`) yoki formuladagi noma'lum token (`bad_formula`). Komponent nomi `<img src=x onerror=…>` bo'lsa va yarim kenglik noto'g'ri formula bo'lsa — skript ishlaydi. Komponent nomi `localStorage` da saqlanadi (stored self-XSS); kelajakda JSON import/ulashish qo'shilsa — to'liq XSS.
2. **`index.html:877-895`** — `org.fullName`, `org.login` escape'siz (o'sha faylda `esc` 906-qatorda bor, lekin ishlatilmagan).
3. `escHtml` (`app.js:115`, `table.js:518`, `typeB.js:377`, `report.js:548`) **4 marta nusxalangan** va `'` ni escape qilmaydi. `admin.html` va `superadmin.html` da `onclick="fn('${esc(x)}')"` — JS-string kontekstida HTML-escape yetarli emas (hozircha qiymatlar tizim generatsiya qiladi, lekin naqsh xavfli).
4. `report.js:57` `w.value` va `typeB.js:146` `comp.id` escape'siz (hozir ichki qiymat).
5. `superadmin.html` / `admin.html` / `index.html` da inline `onclick` lar — qat'iy CSP qo'yishga to'sqinlik qiladi.

### R-14. Ta'minot zanjiri (O)
- Firebase SDK `gstatic.com` dan SRI xeshisiz; Google Fonts. CSP yo'q. CLAUDE.md qoidasi: tashqi kutubxonalar `vendor/` da, versiya va litsenziya bilan.

### R-15. Biznes mantiq mijoz tomonda (O)
- Trial (`uc_trial_count`) `localStorage` ni tozalash bilan tiklanadi. `upgradePlan` (`auth.js:392`) to'lovsiz tarifni o'zgartiradi. Click/Payme merchant ID lari to'ldirilmagan (`auth.js:403-409`).
- **Holat (P20, 2026-11-21): o'zgarmadi — "qisman" (P02 natijasi jadvaliga qarang).** P20 bu xavfga tegmadi: trial hisoblagichi (`uc_trial_count`) va xodimlar limiti hali mijozda; Click / Payme identifikatorlari to'ldirilmagan. Audit (21.11.2026) hujjati repoda yo'q — undagi R-15 ga oid band shu yerga egasi tomonidan qo'shiladi. To'liq yopish server tomonini talab qiladi (P15; Spark tarifida Cloud Functions yo'q). P20 da faqat kirish sahifasidagi litsenziya da'vosi tuzatildi ("bepul va ochiq kodli" / "MIT" → yopiq litsenziya).
- **Holat (2026-11-24, egasi qarori): ochiq test rejimi.** `src/js/access-mode.js` → `ACCESS_MODE = 'open-test'`: sinov hisoblagichi va to'lov oynasi o'chirilgan, ro'yxatdan o'tish yashirin — bu davrda R-15 dagi mijoz tomonidagi cheklov amalda ishlatilmaydi. **Obuna rejimiga qaytishdan oldin** R-15 hal qilinishi kerak: hisoblagich `localStorage` ni tozalash bilan tiklanadi, `upgradePlan` to'lovsiz tarif o'zgartiradi, Click / Payme identifikatorlari bo'sh — server tomoni (P15) yoki hech bo'lmaganda Firestore qoidalari bilan tekshiriladigan obuna muddati kerak.
- **Holat (2026-12-20): Click server tomonda.** To'lov endi mijozda emas: Click Prepare / Complete so'rovlari boshqaruv panelida (boshqaruv.kiberintellekt.uz, `/api/click/noaniqlik`) imzo bilan tekshiriladi; summa — `config/plans` dagi oylik narx × oy (1, 3, 6, 12); to'lov tasdiqlangach panel tashkilotni faollashtiradi va `planExpiry` ni uzaytiradi (service account orqali; muvaffaqiyatsiz bo'lsa Click to'lovi bekor qilinadi). Sayt faqat to'lov havolasini quradi (`AuthCore.clickPayUrl`; Service ID / Merchant ID — ochiq `pay-config.json` dan, maxfiy kalit saytda YO'Q). Narxlar — `config/plans` (qoida: hamma o'qiydi, mijoz yozmaydi). Payme tugmasi olib tashlandi; bank o'tkazmasi (hisob-faktura) qoldi — super-admin tasdiqlaydi. `ACCESS_MODE` o'zgarmagan (`open-test`); egasi rejasi — 2027-03-01 dan obuna. Qoldiq: trial hisoblagichi va xodimlar limiti hali mijozda.

### R-16. Ishlash (P)
- **MC qismi yopildi (P06):** hisob Web Worker'da (`src/ui/mc/`), progress va bekor qilish bilan; worker'siz — bo'laklab.
- (P00) MC asosiy oqimda, M=10⁶ da bir necha soniya UI qotadi. Har bir `appState.set` butun holatni `JSON.stringify` qiladi va bir nechta komponent to'liq qayta chiziladi.

### R-30. Audit (21.11.2026) bo'yicha P0 tuzatishlar: qarorlar va qoldiq (O) — P20 (2026-11-21, ENGINE 2.11.0)

Manba: "UncertaintyCalc — to'liq audit va yakuniy ishlar ro'yxati (21.11.2026)" (egasining hujjati; repoda yo'q). Tekshirilgan versiya — `8155257` (PR #35), ENGINE 2.10.0.

**Egasi qarorlari (2026-11-21):** (1) MCM majburiyligi — loyiha yo'riqnomasi §3.3 (a)–(d); (b) uchun **nisbat** \|c_i\|u(x_i)/u_c > 0,50 (dispersiya ulushi emas); linter A1 (ulush > 90 %) o'zgarmaydi. (2) Litsenziya yopiq — "bepul va ochiq kodli" nishoni olib tashlanadi. (3) Rozilik — Firebase'da faqat `consentVersion` va `consentAt`. (4) Rekvizitlar to'liq bo'lmasa — "QORALAMA" (bloklanmaydi). (5) Raqamlash: P18 = M9, P19 = M8 (ISO 19036), P20 = shu ish, Kragten → P21.

**Bajarildi:** `docs/PLAN.md` P20; `CHANGELOG.md` [2.11.0]. Sonli natijalar o'zgarmagan (91 / 91, `mcm` maydonidan tashqari); 9 ta etalon Excel nuqtasi va 10-test o'zgarmagan.

**Oqibatlar (egasi bilishi kerak):**

1. **Qoida ehtiyotkor.** 0,50 nisbat 25 % dispersiya ulushiga teng: 9 ta etalon Excel nuqtasining **hammasida** `mcm.required = true` (sabab (b): zichlik — 0,917; gaz 1–3 — 0,56 … 0,75; termometr 1–5 — 0,54 … 0,89, shu jumladan avtomatik histerezis manbasi). Amalda deyarli har bir hisobda MCM avtomatik ishga tushadi.
2. **Vaqt.** Zichlik namunasida avtomatik MCM M = 10⁷ chegarasiga yetadi (Chromium: ≈ 19 s, Web Worker — interfeys qotmaydi) va "yaqinlashmadi" bilan tugaydi (R-29 dagi ma'lum holat; M chegarasi oshirilmagan). Bu holat "bajarilgan" hisoblanadi — hisobot QORALAMA emas (topshiriq: QORALAMA faqat "bajarilmagan yoki bekor qilingan"da).
3. **Bajarilayotganda** natijalar panelida M5 ogohlantirishi ko'rinadi (MCM tugaguncha hisobot haqiqatan QORALAMA) — tugagach yo'qoladi.

**Tasdiq / qaror kutadi:**

- (a) "Yaqinlashmadi" holati QORALAMA sabab bo'lsinmi? Hozir — yo'q (KL-186).
- (b) Avtomatik histerezis manbasi ((b) shartida hisobga olinadi) va A tur hissalari (hisobga olinmaydi — t-taqsimot "normal bo'lmagan manba" ro'yxatida yo'q) to'g'ri talqin qilinganmi? Yo'riqnoma §3.3 matni repoda yo'q.
- (c) (a) sharti uchun JCGM 101 havolasi: topshiriqda §5.7 (chiziqli modellar); nochiziqli modellar sharti — §5.8. Kodda ikkalasi ham ko'rsatilgan (PDF bilan solishtirildi).
- (d) Bildirishnoma 3 s da yopiladi; **xato** xabarlarida chaqiruvchi bergan uzoqroq vaqt (4,5–7 s) saqlandi — uzun xato matnini 3 s da o'qib bo'lmaydi. Qat'iy 3 s kerak bo'lsa — bitta satr (`src/ui/toast.js`).
- (e) Kirish sahifasidagi "usullar" soni — dvigatelning hisoblash rejimlari (9 ta). M1–M13 ro'yxati repoda yo'q — egasi bergach "mavjud usullar" shu ro'yxat bo'yicha sanaladi.
- (f) `privacy.html` / `terms.html` matni — loyiha (yurist tasdig'i); saqlash muddati belgilanmagan; Firebase joylashuvi (`docs/DATA_RESIDENCY.md` §3) hali to'ldirilmagan — sahifada "O'zbekistondan tashqarida" deyilgan; versiya o'zgarganda qayta rozilik oqimi yo'q (KL-189).
- (g) **Egasi bajaradi:** yangi `firestore.rules` ni konsolga joylash (`docs/SECURITY_SETUP.md` §5 dagi P20 eslatmasi — tartib muhim); yurist tasdiqlagach sahifalardagi "Loyiha" belgisini olib tashlash.

**P24 (2026-12-07, ENGINE 2.18.0) — yopildi:** fizik chegara (`physicalBounds`) kiritish maydoni (natija ekrani sozlamalari; ko'p chiqishli hisobda har chiqish uchun; shablonda ixtiyoriy standart qiymat) va ko'p chiqishli hisobda avtomatik MCM + holat nishoni + QORALAMA sharti. **Egasi qarorlari (2026-12-07):** (1) vektor hisobda MCM `mc_nonnormal_correlation` bilan tugasa — QORALAMA, sabab `mcm` (bitta chiqishli hisobdagi P20 qoidasi bilan bir xil); (2) oshkormas modelda faqat (b), (c), (d) — (a) baholanmaydi va o'zi "talab" emas, hisobotda "(a) baholanmagan" izohi; MCM talab qilinsa — alohida sabab `mcm_unsupported` bilan QORALAMA (bloklanmaydi); (3) vektor hisobda chiqish formulasida qatnashmagan kirish uchun "(a) c = 0" chiqarilmaydi (P24 da topilgan: avval `jcgm102-9-2-2-guf` kabi misollarda har chiqish soxta "c = 0" sababi bilan `required = true` edi — avtomatik MCM yoqilgach bu har bir vektor hisobni QORALAMA qilardi). **Qoldiq (KL-187):** oshkormas model uchun MCM yo'q; chegara natijani kesmaydi; **egasi qarorlari (2026-12-08):** (4) bitta chiqishli hisobga ikkinchi chiqish qo'shilganda umumiy `settings.physicalBounds` birinchi chiqishga bir marta ko'chadi (faqat unda chegara bo'lmasa; bitta bildirishnoma), qaytishda — umumiy sozlamaga qaytadi (`src/ui/flow/model.js::outputsPatch`); (5) shablon muharririda har chiqish uchun ikki maydon (`setOutputBound`); (6) P24 matnlarida band yozuvi "§" bilan, eski matnlar (P20 `mcm_note` va b.) alohida commit'da bir xillashtiriladi. (7) **MPE / CMC / qaror qoidasi (egasi qarori 2026-12-08, 2-to'plam):** barcha `OUTPUT_SETTINGS` fizik chegara bilan bir xil qoida bo'yicha ko'chadi (yagona `outputsPatch`; bildirishnomada ko'chgan sozlamalar ro'yxati; `decisionPreset` → `decisionRule` yaratilmaydi); umumiy sozlamada qiymat qolsa (fayl / import / shablon) — linter **MV3 `output_settings_ignored`** (warning; `cmc` bo'lsa error → "RASMIY EMAS"). **Qoldiq (P27):** ko'p chiqishli natija ekranida chiqishga xos MPE / CMC / qaror qoidasi kiritish maydonlari yo'q — ko'p chiqish paytida B tur qadamidagi sozlamalar formasi umumiy sozlamaga yozadi (MV3 ogohlantiradi) va birinchi chiqishga ko'chgan qiymatni ko'rsatmaydi; `cmcRows` / `cmcX` (reestr CMC jadvali) `OUTPUT_SETTINGS` da emas — har chiqishga bir xil qo'llanadi (o'zgartirilmagan); vektor nuqtalar ro'yxatida (ko'p nuqta) joriy nuqtadan boshqa nuqtalar uchun MCM avtomatik qayta ishga tushmaydi — nuqta bilan saqlangan natija ishlatiladi.

**Qilinmagan:** oshkormas model uchun MCM (KL-187); regressiya / top-down / maxsus rejim hisobotlarida MCM sharti va fizik chegara (qo'llanilmaydi — loyiha qarori); Safari / Firefox da qo'lda ko'rish (Chromium da `test:screens` va bosma PDF ko'rilgan); chap menyu 1440×900 da to'liq sig'maydi (16 band × 44 px) — ichki scroll qutisi ko'rinadigan scrollbar bilan (topshiriq ruxsat bergan variant).

**P27a (2026-12-08, ENGINE 2.19.0) — chiqishga xos sozlamalar interfeysi (P24 qoldig'i yopildi, bitta istisno bilan).** Ko'p chiqishli hisobda MPE, model turi, diapazon, CMC (qiymat va **jadval** — egasi qarori Q-27a), qaror qoidasi va chegaralari B tur qadamidagi sozlamalar formasida **tanlangan chiqishga** yoziladi (`settingsPatch`); natija va hisobotda har chiqish o'z `decision` / `cmcCheck` i bilan; qaror qoidasi har chiqish uchun alohida tasdiqlanadi. Qoldiq va kuzatuvlar:
- **Oshkormas modelda bir nechta noma'lum** — **yopildi (P27b):** sozlamalar formasida chiqish tanlovi noma'lumlar bilan, yozish `implicit.unknowns[j].settings` ga (`settingsPatch` — o'sha yagona mexanizm; `outputTargets`).
- **Sozlamalar formasi tanlangan chiqishni eslab qolmaydi** (sahifa qayta yuklansa — 1-chiqish); umumiy sozlamada qolgan chiqishga xos qiymat formada ko'rsatilmaydi — uni MV3 topilmasi ko'rsatadi (fayl / import orqali kelgan holat).
- **CMC yorlig'i (`cmcKey`)** — interfeys maydoni, `cmcRows` bilan birga chiqishga yoziladi (`OUTPUT_COMPANIONS`); dvigatel uni o'qimaydi.
- **Regressiyadan olingan kirish qoidalari (RG1, RG2) vektor hisobda har chiqish uchun alohida chiqadi** (bir o'lchovli yo'l qayta ishlatiladi) — bitta kirish ikki chiqishda qatnashsa, topilma ikki marta ko'rinadi.

**P27b (2026-12-09, ENGINE 2.20.0) — oshkormas model uchun MCM (KL-187 qoldig'i yopildi) va P27a qoldiqlari.** Har sinovda kirishlar mavjud generatorlar bilan olinadi, h(Y, x_r) = 0 LPU dagi yechuvchi bilan yechiladi (o'sha tolerans / iteratsiya chegarasi — yangi chegara yo'q); bitta noma'lum — skalyar, bir nechta — vektor MCM tuzilmasi; avtomatik MCM (`maybeAutoMcm`), nishon va QORALAMA sharti oshkormas modelda ham ishlaydi; `mcm_unsupported` (holat, topilma, QORALAMA sababi) va `implicit_mc_unsupported` — eskirgan, endi chiqmaydi. `MCM_THRESHOLDS` va M chegarasi 10⁷ o'zgarmagan; namunalar chegarada kesilmaydi. **Tavsiya etilgan variantlar qo'llandi — egasi tasdig'ini kutadi:**
- **Q-27d (a):** birorta sinovda tenglama yechilmasa natija **berilmaydi** — `implicit_mc_nonconvergence` + `{ failed, M }`; sinovlar jimgina tashlab yuborilmaydi; hisobot QORALAMA (sabab `mcm`). Kuzatuv: bajaruvchi muvaffaqiyatsiz sinov chiqqan **blok oxirida** to'xtaydi (mavjud "chekli bo'lmagan qiymat" mexanizmi) — `M` shu paytgacha bajarilgan sinovlar soni, `failed` — shu sinovlar ichidagi son (butun rejalashtirilgan M bo'yicha emas).
- **Q-27e:** har sinov **LPU bahosi y** dan boshlanadi (spetsifikatsiyadagi `start` dan emas). Oqibat: tenglamaning bir nechta ildizi bo'lsa, MCM LPU topgan ildiz atrofidagini kuzatadi; kirish tarqoqligi katta bo'lib boshqa ildizga "sakrash" yuz bersa, bu aniqlanmaydi (yechim yaqinlashgan hisoblanadi).
- **Manba:** JCGM 101:2008 §5.1, §7 va JCGM 102:2011 §7.4 qo'llanilgan; oshkormas model MCM si uchun **alohida band va manbada son qiymatlar yo'q** (JCGM 102 §9.5 — faqat GUF) → "(unverified — manba MCM qiymati yo'q)". Tekshiruv: oshkor ↔ oshkormas yozuv ekvivalentligi (chiziqli, nochiziqli, ikki noma'lumli; bir xil urug' va M — Nyuton toleransida bir xil), §9.5.2 ning oshkor ildiz ko'rinishi bilan tenglik, MCM ↔ LPU (5 standart xato). Manba misoli topilsa — verified ga o'tkaziladi.
- **Vaqt (o'lchangan, shu konteyner; CI da o'lchanmagan):** M = 10⁶ — §9.5.2 (1 noma'lum): Node 3,7 s, Chromium 3,8 s; §9.5.3 (10 noma'lum): Node 39,5 s, Chromium 41,2 s — 60 s chegarasidan past, lekin **10 noma'lumli holatda zaxira kichik** (sekinroq mashinada oshishi mumkin). Avtomatik (adaptiv, n_dig = 2, δ/5) rejimda: §9.5.2 — M chegarasi 10⁷ gacha, 36,6 s (LPU tasdiqlandi); §9.5.3 — 71 s, M = 1,81·10⁶ da to'xtadi, yaqinlashmadi (`mc_not_converged`). **Egasi qarori kerak bo'lishi mumkin:** ko'p noma'lumli oshkormas modelda avtomatik MCM vaqti (bekor qilish tugmasi ishlaydi; `autoMcm: false` — o'chiradi). Tezlashtirish imkoniyati (har sinovda C_x hisoblanmasin) bor, lekin u "LPU dagi yechuvchi" dan farq qiladigan qoldiq tekshiruvini talab qiladi — qilinmadi.
- **Chiqishga xos sozlamalar (oshkormas, m > 1):** P24 / P27a dagi "bir marta ko'chish" (`outputsPatch`) oshkormas modelda **yo'q** — noma'lumlar soni interfeysda o'zgartirilmaydi (holat fayl / shablondan keladi); umumiy sozlamada qolgan chiqishga xos qiymatni MV3 ko'rsatadi (test). Shablon sxemasida `implicit.unknowns[].settings` yo'q (qo'shilmadi — sxema o'zgarishi alohida qaror).
- **`x0Covariance`:** |r| > 1 + ε → `invalid_covariance`; u(x₀) = 0 → `x0_link_zero_u`. ε = `X0_R_EPS` = 10⁻¹² — **loyiha tanlovi** (suzuvchi nuqta zaxirasi; metrologik chegara emas), egasi tasdig'ini kutadi.
- **A5 `welch_correlated_inputs` (info):** har qanday nolga teng bo'lmagan korrelyatsiya hadida chiqadi (son chegara qo'shilmagan) — 91 misoldan 6 tasida (zichlik etaloni ham); "shovqin" bo'lsa chegara — egasi qarori bilan. Umumlashtirilgan W–S formulasi kiritilmagan (KL-199).
- **Hisobotdagi yangi satr** (`mc_implicit_line`): oshkormas MCM da usul, iteratsiyalar (o'rtacha / eng ko'pi) va yaqinlashmagan sinovlar soni — topshiriqda so'ralmagan qo'shimcha (natijaning kuzatiluvchanligi uchun); keraksiz bo'lsa olib tashlanadi.
- **Qilinmagan:** Firefox / WebKit da lokal ishga tushirish (konteynerda faqat Chromium — CI qadamida); ko'p nuqtali oshkormas hisobda har nuqta uchun MCM (P24 qoidasi: joriy nuqta); oshkormas MCM gistogrammasi vektor holatda (mavjud cheklov — ko'p o'lchovli MCM da gistogramma yo'q).

**P18 (M9) bilan birlashtirish:** P20 P18 dan oldin, `8155257` ustida bajarildi. P18 `ENGINE_VERSION` ni oshirsa — ikkalasidan keyingi versiya qayta kelishiladi (hozir 2.11.0 — P20); `evaluate.js` da `mcm` qo'shilgan joy (natija obyekti oxiri) va `CHANGELOG.md` boshi — ehtimoliy ziddiyat nuqtalari.

### R-32. Yagona "Yangi hisob" oqimi: qarorlar va qoldiq (O) — P22-1 (2026-11-21, hisob o'zgarmagan)

**Birlashtirish (2026-11-24):** PR #37 asosiy branch'ga #41 (ochiq test rejimi), #39 (ochilish ekrani) va #40 (P18, ENGINE 2.12.0) dan keyin birlashtirildi; raqam R-31 → **R-32** (R-31 ni P18 egallagan). #39 bilan moslash: saqlangan hisob mezoni — `UCFlow.hasSession` (bo'sh yangi hisobda "Davom ettirish" kartasi chiqmaydi), sozlash oynasi yo'q — "Yangi hisob" `App.newCalculation()`.

**Asos:** P22 topshirig'ida "P20 birlashtirilgandan keyin boshlanadi" deyilgan; P20 (`fix/p20-audit-p0`) hali asosiy tarmoqqa birlashtirilmagan (PR ochilmagan). P22-1 shu tarmoq **ustida** bajarildi — P20 o'zgarsa, P22-1 qayta asoslanadi (rebase). PR #36 (P18, ham "ENGINE 2.11.0") bilan versiya ziddiyati — R-30 da yozilgan, hal qilinmagan.

**Bajarish paytida qabul qilingan loyiha qarorlari (egasi tasdig'ini kutadi):**

1. **Sessiya paneli butunlay olib tashlandi** (n, parametr qo'shish / nomini o'zgartirish, hosila kattaliklar, preset). Parametr nomi endi formulada o'zgartiriladi; ma'lumoti bor eski nom jimgina o'chmaydi — "ma'lumotni «yangi nom» ga ko'chirish" yoki "olib tashlash" (tasdiq bilan). Avtomatik "nom almashtirildi" deb taxmin qilinmaydi (noto'g'ri kattalikka ma'lumot biriktirilmasin).
2. **"Namuna ma'lumot to'ldirish" (tasodifiy sonlar) olib tashlandi** — N endi jadvaldan olinadi, tasodifiy sonlar esa metrologik dasturda chalg'ituvchi; o'quv ma'lumoti — katalogdagi "Namuna" shablonlarida.
3. **Shablon ostida parametrlar formuladan sinxronlanmaydi** (kirishlar shablonda belgilangan); oshkor bo'lmagan modelda ham. **2026-11-24:** shablonda formula endi qulflangan (jimgina qabul qilinmaydi); o'zgartirish — "Shablondan ajratib tahrirlash" (`detachState`, natija o'zgarmaydi, REQ-UXF-006).
4. **Yangi parametr nomi harf yoki `_` bilan boshlanadi** (parser istalgan belgini nom deb qabul qiladi — masalan "#"; bunday holda formula xato deb ko'rsatiladi). Avval saqlangan nomlarga ta'sir qilmaydi.
5. **Telefonda** qadamning asosiy tugmasi — faqat suzuvchi tugma; statik pastki panel yashiriladi (takror bo'lmasin).
6. **Shablondan boshlanganda** "Ma'lumotlar" qadami ochiladi (model shablonda); shablon paneli (doimiylar, yordamchi qiymatlar) ham shu qadamda.
7. **"Hisobot" qadamida** ham pastki panel bor ("Chop etish") — sahifa tepasidagi mavjud tugmalar saqlangan (2-bosqichda "Hisobot" bitta joyga keltiriladi).

**Qoldiq:**

- Excel dan **qo'yilgan** qiymatlar avvalgidek son sifatida saqlanadi (`pasteGum`, P05b) — oxirgi nollar ko'rinishda yo'qoladi (qo'lda kiritilgan va namuna qiymatlari — matn). Hisobga ta'siri yo'q; P20 MET-04 bilan bir xillashtirish — alohida ish.
- Ishlatilmay qolgan CSS (`.wf-*`, `.session-panel`, `.sidebar*`, `.param-item`, `.derived-*`, `.table-hint`) va i18n kalitlari (`welcome_*`, `label_n`, `label_p`, `btn_calc_a`, `toast_typea_done`, `btn_sample`, `sidebar_*`, …) o'chirilmagan — 6-bosqichda (atamalar) tozalanadi.
- Namuna shablonlaridagi izoh ("P03 dagi src/data/presets.js … ko'chirilgan") texnik matn — 6-bosqichda.
- "Eski ma'lumot (uc_state_v2) IndexedDB ga ko'chirildi" bildirishnomasi — texnik matn, 6-bosqichda.
- **Qo'lda ko'rilmagan:** Firefox, Safari (macOS / iOS), real telefon / planshet (faqat Chromium — `test:screens`); ekran o'quvchisi bilan jadvalga kiritish.

**P22-9 (2026-12-03, ENGINE 2.15.0 — hisob o'zgarmagan): "Tushuntirish" bosma hisobotga ixtiyoriy ilova — talqinlar va qoldiq**

- **Asos:** P22-6a (#51) va P22-6b (#52) birlashtirilgan `claude/create-uncertainty-platform-y5EVM` (b083b7c) ustida.
- **Egasi qarori (2026-12-01) bajarildi:** standart o'chiq; belgi `sessionStorage` `uc_report_doc_v1.explainAnnex`; "avtomatik izoh — natijaga ta'sir qilmaydi" belgisi; `uc-calc/1`, `jcsHash`, QR, `draftReasons` o'zgarmaydi; ko'p nuqtada faqat joriy nuqta; AI matni yo'q.
- **Talqin 1 — rejimlar (egasi qabul qildi 2026-12-03; qo'shimcha: ko'p chiqishli natijada korrelyatsiya yoritilmasligi haqida info band `outputs_correlation_scope`):** topshiriqda "ko'p chiqishli / oshkormas modelda tushuntirish bo'lmasa — belgi disabled" deyilgan. Ekranda "Tushuntirish" ko'p chiqishli (`MULTIVARIATE`) va oshkormas model natijasida HAM bor (`src/ui/explain/model.js::BY_MODE`), shuning uchun ilova u yerda ham qo'shiladi; belgi faqat tushuntirish yo'q holatda `disabled` (ko'p nuqtali vektor natijada joriy nuqta tanlanmagan; natija yo'q). Boshqacha qaror bo'lsa — `src/js/report.js::explainAnnexSupported` bitta joy.
- **Talqin 2 — joylashuv:** ilova imzo blokidan KEYIN (budget shaklida imzo yo'q — asosiy mazmundan keyin), ramka jadvali `<tbody>` ichida, shuning uchun pastki qism ilova sahifalarida ham takrorlanadi.
- **Ekrandagi o'zgarish (egasi qabul qildi 2026-12-03):** vergul rejimida "Tushuntirish" blokidagi ro'yxat ajratgichi `;` (P22-6a qoidasi) — ekranda ham, chunki ekran va ilova bitta modeldan. Nuqta rejimi va foydalanuvchi matni o'zgarmagan.
- **CI hodisasi:** birinchi push'da `test.yml` YAML xatosi (qo'shtirnoq bilan boshlangan `name`) — CI ishga tushmadi; tuzatildi va `tests/build/workflows.test.js` qo'shildi (`yaml` 2.9.1 devDependency).
- **Qoldiq:** Firefox / WebKit — faqat CI da (`--only=annex`; bu konteynerda o'rnatilmagan); bosma emulyatsiyasida sahifa bo'linishi faqat Chromium PDF sahifalari soni bilan tekshiriladi (ilova bilan + 1); Safari va haqiqiy printer — qo'lda; GUM ning yuqoridagi "Tushuntirish" bloki uzun topilmalar ro'yxatida bir necha sahifa bo'lishi mumkin (hammasi chiqadi — hech biri yashirilmaydi).

**P22-6b (2026-12-03, ENGINE 2.15.0 — hisob o'zgarmagan): qisqa yo'riqnoma va tanishtiruv sahifasi bloklari — chetlanish va savollar**

- **Asos:** P22-6b P22-6a (PR #51) ustiga qurilgan; #51 asosiy branch'ga birlashtirilmaguncha P22-6b PR'i uning commit'larini ham ko'rsatadi.
- **Egasi qarorlari (2026-12-03):** (1) "Malaka sinovlari" — "(tekshirilmagan)" belgisi ISO 13528 bilan solishtirilgunga qadar qoladi (alohida vazifa; standart nusxasi egasida yo'q); (2) `AUDIENCE`: namuna olish (UfS) — sinov blokiga ko'chirildi, QC / Westgard — tibbiy blokda HAM (sinov blokida qoladi); (3) telefondagi surilish tuzatishi qabul qilindi; brend havolasi yozuvi yashirilganda nomi `aria-label` bilan saqlanadi (uch tilda); (4) CSP — pastdagi band. `LANDING_STD` ro'yxati CLAUDE.md nashrlari bilan bir xil (test).
- **Merge tartibi (egasi):** avval #51 (merge commit), keyin #52; merge'ni egasi bajaradi.
- **Tuzatish (so'ralmagan, lekin qabul mezoniga kerak):** telefonda tanishtiruv sahifasining gorizontal surilishi (yuqori panel va sonlar qatori; avvaldan bor edi).
- **Topilma (avvaldan bor, P22-6b ga bog'liq emas; CI da WebKit birinchi marta ekran testidan o'tkazilganda ko'rindi):** WebKit da Firebase Auth SDK `https://apis.google.com/js/api.js` ni yuklamoqchi bo'ladi, sahifa CSP si (`script-src 'self'`) rad etadi — konsolda xato xabari, sahifa ishlaydi (yo'riqnoma va tanishtiruv sahifasi tekshiruvlari WebKit da o'tdi). CSP o'zgartirilmagan. Testda shu bitta xabar "ma'lum" deb belgilanadi va chiqariladi (`onboarding-cases.js::KNOWN_CONSOLE`; ro'yxat kengaytirilmaydi). **Egasi qarori (2026-12-03):** CSP o'zgartirilmaydi; kirish — email / parol (popup / redirect yo'q); Safari da kirishni egasi qo'lda tekshiradi. **Uzoq muddat — modulli SDK'da `initializeAuth` `popupRedirectResolver` siz** (shunda SDK `apis.google.com` skriptini so'ramaydi).
- **Qoldiq:** Safari va real qurilmalarda qo'lda ko'rilmagan (CI — Linux WebKit); yo'riqnoma matni qisqa — kontekstli yordam yo'q (rejada emas).

**P22-6a (2026-12-02, ENGINE 2.15.0 — hisob o'zgarmagan): atamalar lug'ati, texnik so'zlar, o'nlik ajratgich, laboratoriya turi — qarorlar, chetlanish va savollar**

**Egasi qarori (2026-12-01):** o'nlik ajratgich til bo'yicha (uz, ru — vergul; en — nuqta), laboratoriya sozlamasida o'zgartiriladi; eksport, `data-*` va kiritish maydonlari o'zgarmaydi; etalon ko'rinishi qoidasiga bitta istisno — o'nlik ajratgich.

**Egasi qarorlari (2026-12-03) — quyidagi savollarning barchasi yopildi:**

1. **Atamalar.** s_R — "laboratoriyalararo qayta tiklanuvchanlik", R_w — "laboratoriya ichidagi qayta tiklanuvchanlik", "qamrov ehtimoli taxminan 95 %" — **qabul**. s_R ning avvalgi nomi "takroriylik" — xato edi (CHANGELOG da tuzatish sifatida). «промежуточная прецизионность» / "intermediate precision" / "oraliq aniqlik" — R_w ning standart ekvivalenti, **taqiqlanmaydi** (lug'at izohida). **ru «заключение о соответствии» → «заявление» almashtirishi QAYTARILDI** (21 joy asl holatda): ГОСТ ISO/IEC 17025-2019 7.1.3, 7.8.6, 7.8.6.2 da «заключение о соответствии»; «заявление о соответствии» — taqiqlangan sinonim (ГОСТ uni faqat 7.8.3.1 b), 7.8.4.1 e) da ishlatadi); M9 dagi 2 eski joy ham «заключение» ga keltirildi. Lug'atda ru manbasi — "ГОСТ ISO/IEC 17025-2019, 7.1.3, 7.8.6 (egasi bergan; standart repoda yo'q)".
2. **CSV.** Hozirgidek qoladi, `decimalSep` ga bog'lanmaydi. Qoida: JSON, xlsx — doim nuqta; CSV — til bo'yicha, `decimalSep` dan mustaqil (CLAUDE.md, qo'llanma).
3. **"O'zgartirilgan" qatori** ⓘ oynasidan olib tashlandi (seans vaqti ko'rsatilmaydi). Doimiy sana — **alohida vazifa** (holat sxemasi + migratsiya; eski yozuvlarda `null`).
4. **M uchun U+202F** — qabul. Nuqta rejimiga tegilmaydi (bayt testi); boshqa sonlarga mingliklar ajratgichi qo'shilmaydi.

**Chetlanishlar (topshiriqdan) — 2026-12-03 qarorlari bilan yopilgan (yuqorida); tarix uchun:**

1. **Branch.** Topshiriqda `feat/p22-6a-terms`; ish sessiya branch'ida (`claude/funny-hypatia-krv3p5`, asos — `claude/create-uncertainty-platform-y5EVM` ning P22-5 dan keyingi holati `b16c194`) bajarildi — sessiya faqat shu branch'ga yoza oladi.
2. **CSV eksporti allaqachon til bo'yicha.** Topshiriqda "eksport fayllarida doim nuqta" deyilgan, lekin mavjud `src/io/csv.js::csvDialect` uz / ru da `;` ajratuvchi va **o'nlik vergul** beradi (P05b dan). Bu bosqichda eksportga tegilmadi (talab — "o'zgarmaydi"); `decimalSep` sozlamasi CSV ga ta'sir qilmaydi. **Qaror (2026-12-03):** hozirgidek — til bo'yicha, sozlamaga bog'lanmaydi.
3. **Mingliklar.** "Mingliklar ajratgichi qilinmaydi" — lekin Monte-Karlo sinovlari soni M avval `toLocaleString()` bilan (`1,000,000`) chiqar edi; vergul rejimida bu o'nlik vergul bilan aralashadi, shuning uchun **faqat vergul rejimida** M tor bo'sh joy bilan yoziladi (`1 000 000`; `localizeCount`). Nuqta rejimida — avvalgidek. Boshqa sonlarga mingliklar ajratgichi qo'shilmagan.
4. **"O'zgartirilgan" sana.** Hisob holatida bunday maydon yo'q (faqat `calcMeta.createdAt`). Saqlash formatiga yangi maydon qo'shilmadi: dastlab "O'zgartirilgan (shu seansda)" qatori bor edi — **qaror (2026-12-03): olib tashlandi**; doimiy sana — alohida vazifa.
5. **Tayanch barmoq izi.** "Nuqta rejimida bayt darajasida bir xil" testi lug'at matniga bog'liq bo'lmasligi uchun "kalit-aks" muhitida hisoblanadi (`t(kalit) = kalit + o'rinbosarlar`): atama tahriri tayanchni buzmaydi, lekin qolipga qo'yiladigan har bir son HTML da qoladi. Tayanch asos commit `b16c194` da yaratilgan. `src/report/` markup'i ataylab o'zgarsa — `node tests/tools/report-snapshot.js --write` (o'nlik ajratgich kodi o'zgargan commit'da emas).
6. **`tpl_local_copy`** ("brauzerdagi nusxa") o'zgartirilmadi — matnda "lokal" so'zi allaqachon yo'q edi.

**Loyiha qarorlari (tasdiq so'raladi):**

- **Atama shakllari (uz / ru)** — `docs/GLOSSARY.md` dagi o'zbekcha va ruscha shakllar "loyiha qarori": repoda VIM, GOST 34100.3, O'z DSt yo'q ((a), (c) — egasi qabul qildi, (b) — qaytarildi: 2026-12-03 qarorlari). Dastlabki taklif: (a) s_R uchun "takroriylik" → **"laboratoriyalararo qayta tiklanuvchanlik"**, R_w uchun → **"laboratoriya ichidagi qayta tiklanuvchanlik"** (top-down ustasi va hisoboti matni uzaydi); (b) ru «заключение о соответствии» → **«заявление о соответствии»** (21 joy); (c) "ishonch ehtimoli / darajasi" → **"qamrov ehtimoli"**, jumladan top-down hisobotidagi `td_k_note` ("qamrov ehtimoli taxminan 95 %"); (d) en da har doim **"Type A" / "Type B"** (kichik harfli "type A" taqiqlangan); (e) "bias" o'zbek va rus matnlarida belgi sifatida qoladi ("siljish (bias)").
- **Vergul rejimidagi ro'yxatlar:** dastur o'zi yozadigan sonlar ro'yxati `;` bilan; lug'at qolipi to'ldirilgan joylarda (validatsiya, PT, reestr, MCM xulosasi) "raqamdan keyingi vergul + bo'sh joy" `;` ga almashtiriladi (`localizeList`). Linter topilmalari matnida faqat `{v}` qiymati mahalliylashtiriladi — nasriy matndagi vergullar o'zgarmaydi.
- **Hisobotdagi kuzatuvlar jadvali va regressiya nuqtalari:** foydalanuvchi kiritgan son matni (`100.00`) vergul rejimida `100,00` ko'rinishida chiqadi (faqat hisobotda; kiritish maydoni va saqlangan qiymat o'zgarmaydi). **Formula matni va manba nomlari — aynan kiritilgandek** (`E = (I - 4) * 1.25 - Ce`).
- **"Hisob haqida" oynasi** barcha yorliqlarda bir xil (GUM holati `appState` dan); regressiya / top-down / maxsus rejim natijalarining vaqtinchalik identifikatori ko'rsatilmaydi.
- **Chap menyu pastidagi yozuv** "Dvigatel 2.15.0" qoldi ("· lokal" olib tashlandi); natija ekranining o'ng panelidagi "Dvigatel versiyasi: …" (hisobot belgisi) — o'zgarmagan. Bular `ENGINE_VERSION` so'zini ko'rsatmaydi.

**Qoldiq:** vergul rejimida hali nuqta bilan chiqadigan joylar — laboratoriya ekranlari (QC kartalari, reestr, PT / validatsiya ro'yxatlari; ularning **hisobot** bo'limlari mahalliylashtirilgan), regressiya grafigi o'q yozuvlari, shablon kartasidagi Δ, Vizual laboratoriya (topshiriq bo'yicha tegilmaydi), `pctOf` dagi `> 99,99` / `< 0,01` (avvaldan vergul bilan — nuqta rejimi bayt darajasida saqlangani uchun o'zgartirilmadi); sozlamalar oynasi real brauzerda qo'lda ko'rilmagan (jsdom + statik test); `npm run test:browsers` (Firefox, WebKit) bu sessiyada ishga tushirilmadi; Safari — qo'lda. Birinchi kirish yo'riqnomasi va kirish sahifasi bloklari — P22-6b.

**P22-4 (2026-12-01, ENGINE 2.15.0 — hisob o'zgarmagan): B tur ixcham jadvali va birliklar — qarorlar, chetlanish va qoldiq**

**Egasi qarorlari (2026-12-01):**

1. Birliklar farq qilganda — faqat belgi yetarli; "Parametr birligini olish" tugmasi qo'shilmaydi.
2. ν ustuni qo'shilmaydi; ν chekli bo'lsa (≠ ∞) u(xᵢ) katagida kichik "ν = …" belgisi, ∞ / bo'sh — hech narsa (`src/js/typeB.js::nuOf`; test `tests/ui/typeb-table.test.js`).
3. Branch nomi (sessiya branch'i) va `test:screens` dagi sichqoncha o'zgarishi — maqul. Commit xabarlari — PR squash bilan birlashtiriladi.
4. Ma'lumotlar jadvalidagi hover qatori kontrasti (qorong'i mavzu, 3,93–4,15) — P22-4 dan keyin alohida kichik PR: faqat token tuzatish, `test:screens` hover holatini ham tekshiradi.

**P22-7 bilan ulanish:** menyu bandi `#btn-typeb-suggest` (`data-tb-more="sources"`) — P22-7 moduli (`src/ui/sources/app.js`) shu id ga o'zi bog'lanadi (P22-4 kodi `open()` ni chaqirmaydi); global `window.UCSourceSuggest` yo'q bo'lsa band yashiriladi (`syncMore`). P22-7 birlashtirilgach band matni — `ss_btn`, boshlang'ich `hidden` atributisiz (P22-7 testi).

**Loyiha qarorlari (shu bosqichda; tasdiq so'raladi):**

- Jadval va ro'yxat DOM da birga emas — `matchMedia('(max-width: 719px)')` bo'yicha bittasi chiziladi (ikki nusxa tugma / fokus bo'lmasligi uchun); chegara o'zgarganda qayta chiziladi.
- Yopiq holatda karta DOM da yo'q — varaq ochilganda o'sha `renderComponent` (karta tanasi) chiziladi; `[data-tb-edit]`, `.btn-remove-tb`, `[data-tb-close]` va boshqa hook'lar saqlangan.
- "Kiritilgan qiymat" ustunida xom kiritilgan matn (nuqta o'nlik belgisi bilan — kiritish maydonidagi kabi), ifodada — qo'shimcha "= qiymat" (`Calc.fmtSci`, 4 qiymatli raqam).
- Shablon manbalarida (`sourceId`) har qatorda "Shablon manbasi" ikonkasi; `sourceId: 'ai_suggestion'` — "AI taklifi". "Ixtiyoriy" — matnli kichik belgi (`title` — `tpl_optional` to'liq matni).
- `test:screens`: har ekrandan oldin sichqoncha (0, 0) ga olinadi. Sabab: jadval qisqargach "Hisoblash" tugmasi yuqoriroqda, sichqoncha o'sha joyda qolib, keyingi "Ma'lumotlar" ekranida qatorni hover holatiga keltirgan; qorong'i mavzuda hover qatorida `text-muted` kontrasti 4,15 va manfiy og'ish (qizil) 3,93 — **avvaldan bor**, alohida tuzatish taklif qilinadi (bu bosqich doirasidan tashqari).

**Qoldiq:** `T-01` shabloni B tur qadamida 4 manba ko'rsatadi (ma'lumot faqat F va d0 da; avvalgi xatti-harakat, o'zgartirilmagan); `btn_add_component` kaliti lug'atda qolgan (bo'sh holat va sarlavha endi `tb_add_source`); Firefox / Safari, real telefon — qo'lda ko'rilmagan (faqat Chromium, `test:screens`).

**P22-3 (2026-11-30, ENGINE 2.15.0 — hisob o'zgarmagan): natija ekrani — qarorlar, chetlanish va qoldiq**

**Egasi qarorlari (2026-11-30) — uchala savol tasdiqlandi:**

1. **"Hisobot" tugmasi (topshiriqdagi ziddiyat).** 2-bo'limda sarlavhada ikki tugma ("Hisobot" va "Ko'proq") so'ralgan; 4-bo'limdagi mezon — "Hisobot" so'zli ko'rinadigan tugma **bitta**; P22-1 qoidasi — har qadamda bitta `.panel-footer [data-primary]` ("Keyingi: Hisobot →", telefonda suzuvchi tugma). Uchalasi birga bajarilmaydi. **Tanlangan:** sarlavhada faqat "Ko'proq"; "Hisobot" ga o'tish — qadamning yagona asosiy tugmasi; natija qadamida yuqori paneldagi `#btn-print` ko'rsatilmaydi (`.is-step-dup` — joyi saqlanadi; `src/ui/results/menu.js::syncTopbar`). Sanoqqa qadam ko'rsatkichi (stepper, "5 Hisobot") kirmaydi. **Tasdiqlandi**; shart — Ctrl+P avvalgidek ishlashi testda (`tests/ui/results.test.js`). Egasi talabi bilan `MULTIVARIATE` natija ekranidagi takror `#btn-print-mv` ham olib tashlandi (vektor mantiqiga tegilmagan) — `test:screens` da JCGM 102:2011 §9.2.2 holati.
2. **KPI plitkalari** topilmalardan keyin — tasdiqlandi; kartaning ichiga qo'shilmagan (`src/report/` ga tegilmagan).
3. **"Kalibrlash nuqtalari" bo'limi** standart holatda yopiq — tasdiqlandi; joyi — kartaning holat chizig'idan keyin, muvofiqlik bayonotidan oldin (ko'p nuqtali ishda nuqta almashtirilganda karta ko'rinib turishi uchun). Natijasiz holatda (yangi nuqta kiritilmoqda) bo'lim ochiq.

**Loyiha qarorlari (shu bosqichda qabul qilingan, tasdiq so'raladi):**

- Holat chizig'idagi to'liq matn standart holatda **ochiq**: talab qilingan MCM bajarilmagan / xato (`mcmMissing` — "ishga tushirish" tugmasi ko'rinishi uchun) va `AI_DRAFT` shablon ("RASMIY EMAS" belgisi). Qolgan hollarda yopiq; DRAFT / namuna shablon — sariq nishon, matn bosilganda.
- Topilmalar ro'yxatida "asoslab qabul qilish" tugmasi ham ochiladigan qismda (ro'yxat qisqa bo'lishi uchun); qabul qilinmagan `error` topilmasi ochiq holda chiqadi. Topilma matni ("nima topildi") kesilmaydi — bir necha qatorga o'tishi mumkin.
- "Topilma yo'q" — avvalgi blok saqlangan (sarlavha + `fnd_none` matni bir qatorda), alohida yangi matn qo'shilmagan (`tests/ui/findings.test.js` dagi mavjud test o'zgarmagan).
- Vektor natija (`MULTIVARIATE`) va bo'sh holat — mazmuni o'zgarmagan (sarlavha; takror "Hisobot" tugmasi yo'q). Vektor bo'limidagi o'ramsiz jadvallar telefonda o'zi suriladi (`results.css`; `src/report/` ga tegilmagan).
- **Telefonda holat chizig'i suzuvchi tugma ostida qolmaydi (egasi talabi):** karta ixchamlashtirildi, holat chizig'i bitta qatorda (sig'masa gorizontal suriladi — surish belgisi ko'rsatilmaydi; nuqta raqami va MCM holati birinchi turadi va ekranda ko'rinishi `test:screens` da tekshiriladi; shablon / izoh nishoni tor ekranda surilgandan keyin ko'rinishi mumkin).

**Qoldiq:** `results_sub` kaliti lug'atda qolgan (ishlatilmaydi); `T-01` holati uchun ekran sinovidagi qiymatlar — o'quv namunasi (metrologik test emas); Firefox / Safari, real telefon — qo'lda ko'rilmagan (faqat Chromium, `test:screens`); qo'llanmadagi skrinshotlar yo'q (matn yangilangan).

**P22-2 (2026-11-27, ENGINE 2.13.0 — hisob natijalari o'zgarmagan): menyu va usul maslahatchisi — qarorlar va qoldiq**

**Egasi qarorlari (2026-11-27) — barcha chetlanishlar tasdiqlandi, savollarga javob berildi:**

1. **"Yangi hisob" tasdig'i** — tasdiqlandi; brauzer `confirm()` emas, **ilova ichidagi dialog** (`#confirm-new`, `src/ui/shell/app.js::openConfirm`): uch tilda, fokus standart holatda "Bekor qilish" da, Esc / fon — bekor qilish. Profil menyusidagi "Yangi seans" ham shu dialog orqali. Bo'sh hisobda — dialogsiz Model qadami.
2. **Laboratoriya ichki yorliqlari ikki guruhda** (`src/ui/lab/view.js::TAB_GROUPS`); **CMC jadvali — "QC va etalonlar" ichida 3-ichki yorliq bo'lib qoladi** (Q1).
3. **Faol menyu bandi:** GUM ish oqimi va usul yorliqlarida hech qaysi band faol emas; joylashuv yo'lida aniq nom qoladi.
4. **`settings.method`** — tasdiqlandi, shartlar: faqat interfeys maydoni; `evaluate()` natijasiga ta'sir qilmasligi 9 etalon nuqtada bit darajasida testlangan (har bir usul kaliti uchun, `dataKind` kabi); Firebase'ga yozilmaydi; maydon yo'q — Avtomatik; **shablon qulfi ustun** — shablondan boshlangan hisobda `settings.method` e'tiborga olinmaydi (test).
5. **MV-01 → `MULTIVARIATE`** — tasdiqlandi (metrologik jihatdan to'g'ri, JCGM 102:2011): qoidalar tartibidagi o'zgarish `docs/ENGINE_API.md` §16 (1a) va `method-advisor.js` izohida; alohida test (`1a-qoida`); shablon qulfi saqlanadi, qatorda "Shablon bo'yicha: Ko'p chiqishli …".
6. **Manbalar:** QUAM:2012 **Appendix E.4** — tasdiqlandi (App. C xato edi, yo'riqnoma tuzatildi). "(unverified)" belgilari qoladi; **ISO 11352:2025** (2-nashr, 2012 o'rniga) va **ISO 28037:2026** (1-nashr, ISO/TS 28037:2010 o'rniga) nashr yillarini egasi rasmiy nusxalar bilan solishtirdi (2026-11-26) — yillar to'g'ri; fixture'lar bilan tasdiqlash P23 da. **Yangilandi (2026-11-30, 2.15.0):** P23 / P23b birlashgach ISO 28037:2026, ISO 11352:2025, ISO 21748:2017 havolalaridan "(unverified)" olib tashlandi; qolgani — ISO 19036 (P19).
7. **"Top-down" tanlansa** ustaning joriy asosi o'zgartirilmaydi; "Laboratoriyalararo" — asos `sR` (ma'lumot saqlanadi; shablonli ustaga tegilmaydi).
8. **MC sabablari usul qatorida qisqa** — batafsil Natija qadamidagi MCM bo'limida.
9. **`#side-nav`** — tasdiqlandi (CLAUDE.md ustun; `#sidebar*` yo'q).
10. **"Qo'llanma" HEAD so'rovi** faqat yig'ilgan saytda (`build.json` bor) — tasdiqlandi.
11. **Saqlangan hisoblar (Q2)** — hozircha Bosh sahifadagi ro'yxat yetarli; qidiruv / filtrli alohida ekran keyingi bosqichga (`docs/PLAN.md`, P22 jadvali).
12. **Mikrobiologiya (Q3)** — BETA belgisi bilan ro'yxatda ko'rinadi; belgi izohi (uch tilda, `mt_beta_note`): "ISO 19036 bo'yicha tekshiruv yakunlanmagan (P19); rasmiy hisobotda ishlatmang" — qatorda ko'rinadigan matn va belgining `title` i.

Qoldiq: "Qo'llanma" bandi sayt build qadamisiz chiqqanda yashirin (Pages manbasi "GitHub Actions" ga o'tkazilgach ko'rinadi — `docs/DEPLOY.md`); "Maxsus rejimlar" umumiy nomi faqat Ctrl+K da; mobil pastki panel (`.bnav`) o'zgarmagan; eski `sh_g_methods`, `sh_s_gum` … i18n kalitlari tozalanmagan; Firefox / Safari da qo'lda ko'rilmagan (Chromium — `test:screens`).

### R-29. Interfeys 2.0: dizayn qarorlari va qoldiq (P) — P16 (2026-11-20, ENGINE 2.10.0 o'zgarmagan)

**Holat.** UI to'liq yangi dizayn tizimiga o'tkazildi (`docs/ARCHITECTURE.md` — P16 bo'limi). Hisob o'zgarmagan: `src/engine/` ga tegilmagan, 91 misol bit darajasida bir xil.

**Egasi qarorlari (2026-11-20):**

- **(0) P14 birlashtirildi (`796bfed`)** — `feat/p16-ui2` shu commit ustiga rebase qilindi; `ai.html` va AI oynasi yangi tokenlar / qobiqqa o'tkazildi (`ai.html` CSP si o'zgarmagan — faqat Google Fonts manbalari olib tashlandi); AI sahifasi skrinshot testida.
- **(#1) MCM gistogrammasi — RUXSAT, lekin P16 da emas:** alohida PR **P16b** (P16 dan keyin): `opts.histogram` (opt-in), sonli natija bit darajasida o'zgarmaydi (snapshot 91 / 91), `ENGINE_VERSION` 2.11.0 (minor), `// Ref: JCGM 101:2008 §7.5`.
  - **YOPILDI (P16b, 2026-12-07, ENGINE 2.17.0):** `opts.histogram` → `result.histogram` (`src/engine/montecarlo.js::histogramOf`, `HISTOGRAM` — 100 katak, 0,05 %–99,95 % kvantillar; ko'rsatish parametri — egasi qarori 2026-12-01, egasi qarorisiz o'zgartirilmaydi); namunalar qaytarilmaydi; `cases-snapshot --compare` 91 / 91 (`--ignore` siz); tasmada (`ribbon.js::ribbonHistogram`) va Vizual laboratoriyada chiziladi; `uc-calc/1` ga kirmaydi. **Qoldiq:** ko'p o'lchovli MCM gistogrammasi (rejada); tasma bosma hisobotda yo'q — gistogramma ham faqat ekranda; Firefox / WebKit — faqat CI da tekshirilgan (mahalliy muhitda Chromium).
- **(#2) Kragten — HA, alohida bosqich P21 (avval P17; egasi qarori 2026-11-21):** QUAM:2012 Appendix E.2; kutilgan qiymatlar FAQAT QUAM ishlangan misolidan (sahifa havolasi bilan); LPU o'rnini bosmaydi — solishtirish ko'rinishi, farq hisobotda yoziladi; minor versiya. **Bajarildi — P21 (2026-12-07, ENGINE 2.16.0):** `src/engine/kragten.js` (kirish darajasida, musbat tomonga, E.2.7 korrelyatsiya hadi); Natija → Byudjet → "Kragten" ko'rinishi; hisobotda byudjet asosnomasi (jadval) va sertifikat ilovasi (bitta qator); fixture'lar `tests/fixtures/quam2012/` (Table A1.3, A2.3, A3.3 — verified; D-25); `evaluate()` natijalari bit darajasida o'zgarmagan (91 / 91); Kragten natijasi hisob hujjati / xesh / QR ga kirmaydi. **Qoldiq:** simmetrik va manba darajasidagi variant, ko'p chiqishli / oshkormas model — qilinmaydi (egasi qarorisiz); Safari va real telefonda qo'lda ko'rilmagan.
- **(#3) `'unsafe-inline'` — HA, TO'LIQ olib tashlanadi:** alohida xavfsizlik PR'ida, P16 dan keyin; `npm run test:rules` va sayt tutun-testi o'tishi shart; `tests/security/inline-style.test.js` dagi qotirilgan son — 0. **Bajarildi — XAV-01 (2026-12-07):** barcha sahifalarda `style-src 'self'`; son 0; `npm test`, `test:rules`, `test:site`, `test:screens` (Chromium) o'tdi; Firefox / WebKit — CI da; jonli saytda qo'lda ko'rish — egasida (`CHANGELOG.md`).
- **(#7) Bosma shrift:** jadvallar 10 pt; asosiy matn ≥ 11 pt; pastki qism ≥ 9 pt; keng byudjet sahifasi landscape bo'lishi mumkin (hozir qo'llanmadi — 10 pt da A4 portretga sig'adi). **Qo'llandi** (`src/css/print.css`, test). Sahifalar soni (Chromium PDF, A4): zichlik (1 nuqta) — 3 bet; gazoanalizator (3 nuqta) — 8 bet; termometr (5 nuqta) — 16 bet (har bir nuqta yangi sahifadan boshlanadi; pastki qism har sahifada).

**Egasi javoblari (2026-11-20, ikkinchi to'plam) — hammasi qo'llandi:**

- **(#4) Vizual laboratoriya yorliq bo'lib qoladi**; to'g'ridan-to'g'ri ochish uchun **`#lab`** hash-havolasi (`index.html#lab`; hisob boshlanmagan bo'lsa o'quv modeli bilan ochiladi, sinov hisoblagichiga ta'sir qilmaydi).
- **(#5) Shriftlar:** Space Grotesk ga yunon to'plami qo'shilmaydi; **Inter ning greek to'plami** `vendor/fonts/` ga qo'shildi (`unicode-range` U+0370–03FF; OFL; SHA-256) va `--font-mono` / `--font-display` zanjirida Inter turadi — ν, σ, ρ tizim shriftiga tushmaydi (Chromium da tekshirildi). Ruscha sarlavhalar Inter bilan — tasdiqlandi.
- **(#6) O'ng panel ≥ 1180 px da yonda, 980–1179 px da pastda — tasdiqlandi.** Shart bajarilgan: byudjet jadvalida uᵢ(y) va "Ulush %" ustunlari yashirilmaydi (tor joyda gorizontal surish; test + 1024 px da brauzerda tekshirildi).
- **(#8) "Manba bilan mos" — foydalanuvchi natijasida YO'Q; shablon kartasida, avtomatik:** `scripts/template-validation.js` har bir builtin shablon hisobini etalon misol (`tests/cases/excel/*.json` ← `tests/fixtures/`) bilan solishtiradi → `templates/validation/builtin.json` (`{ source, clause, status: 'verified' | 'unverified', relDiff, cases, known }`); karta: "Manba bilan mos: <fayl>, <varaq>; Δ = … %", aks holda "unverified". Qo'lda bayroq yo'q; fayl eskirsa `npm test` xato beradi; misol toleranslari o'zgartirilmaydi. Hozir: zichlik (Δ = 2,7·10⁻¹² %), gazoanalizator (2,9·10⁻¹³ %), termometr (Δ = 0,087 % — k qoidasi, D-02 / Q-1 (a); ma'lum farq D-03 ko'rsatiladi); qolgan 42 shablon — unverified. Foydalanuvchi nusxasi — unverified. ISO/IEC 17025 §7.11.2 dalili sifatida (standart repoda yo'q — unverified havola). **Eslatma:** qiymat shablon JSON ichiga (`template.validation`) yozilmadi — sxema va shablon xeshini o'zgartirmaslik uchun alohida avtomatik fayl; UI uni shablon ID bo'yicha bog'laydi.
- **(#9) "Hisobot" tugmasi A4 ko'rinishini ochadi — tasdiqlandi; Ctrl+P** (GUM ish oqimi yorliqlarida, natija bo'lsa) ham shu A4 hujjat va bosma CSS dan foydalanadi; brauzer menyusidan chop etishda (`beforeprint`) oxirgi qurilgan hujjat qo'yiladi.
- **(#10) νᵢ < 10 belgisi — tasdiqlandi (faqat ko'rsatish):** ulushi < 5 % bo'lgan manba va νᵢ = ∞ belgilanmaydi; izohda (tooltip) "loyiha qarori, me'yoriy talab emas".
- **(#12) Vizual laboratoriyada n_dig = 1 qoladi, M oshirilmaydi;** LPU ↔ MCM xulosasi yonida "o'quv rejimi (n_dig = 1) — rasmiy xulosa emas" belgisi; hisobotga tushmaydi (laboratoriya hech narsa saqlamaydi).

**Asosiy dvigatel MCM validatsiyasi n_dig = 2 da (o'lchov, 2026-11-20; dvigatel O'ZGARTIRILMADI).** Standart sozlama: adaptiv (JCGM 101 §7.9.4), n_dig = 2, tekshiruv toleransi δ/5 (§8.2), M chegarasi 10⁷, Web Worker (P06 dan beri bor). Etalon nuqtalarda (Node 22): termometr 1 / 3 / 5 — M = 3,8·10⁶ / 5,5·10⁶ / 4,9·10⁶, yaqinlashdi; gazoanalizator 1 / 3 — 7,6·10⁶ / 8,4·10⁶, yaqinlashdi; **zichlik va gazoanalizator 2 — M = 10⁷ chegarasiga yetdi, yaqinlashmadi** (`mc_not_converged`; erishilgan 2s = 1,5·10⁻⁶ va 8,3·10⁻⁵, talab 1,0·10⁻⁶ va 1,0·10⁻⁵). Vaqt: 4–12 s. Demak **M = 10⁶ n_dig = 2 uchun yetmaydi**; Web Worker + adaptiv M allaqachon ishlaydi. **Taklif (qilinmadi — egasi qarori kerak):** (a) hozirgidek qoldirish — yaqinlashmagan holat ogohlantirish va "erishilgan 2s" bilan chiqadi; (b) laboratoriya sozlamasiga M chegarasini 2·10⁷ gacha oshirish imkonini qo'shish (`MC_LIMITS.maxM` shuni allaqachon ruxsat etadi; xotira ≈ 160 MB, vaqt ≈ 2×); (c) gazoanalizator 2 kabi ν ≤ 2 li t-kirishda (`mc_variance_undefined`) mezon faqat interval uchlari bo'yicha qolishi — hozir shunday.


**Kontseptdan chetga chiqishlar (sababi bilan):**

1. **MCM gistogrammasi yo'q (tasma, Vizual laboratoriya — joriy hisob).** Topshiriq: "gistogramma `result.mc` dan". Dvigatelning Monte-Karlo natijasida namunalar ham, gistogramma ham yo'q (`docs/ENGINE_API.md` §12), `src/engine/` ga tegish esa taqiqlangan. Qilingani: tasmada MCM ning ikkala qamrov intervali (eng qisqa, ehtimoliy simmetrik) va o'rtachasi; Vizual laboratoriyada joriy hisob uchun jonli sonlar — dvigatel MCM ini o'sib boruvchi M bilan takror ishga tushirish orqali (har biri haqiqiy dvigatel natijasi); "tushayotgan nuqtalar" va gistogramma faqat o'quv modelida — dvigatelning o'z generatori (`createRng`) va tanlash funksiyalaridan olingan **illyustrativ** oqim, ekranda shunday deb yozilgan. **Variantlar:** (a) shunday qoldirish; (b) dvigatelga ixtiyoriy chiqish qo'shish (`opts.histogram: { bins }` → `mc.histogram`) — sonli natijaga ta'sir qilmaydi, lekin `src/engine/` o'zgaradi (xesh, `ENGINE_API.md`, semver bo'yicha minor), shundan keyin haqiqiy gistogramma tasmada ham chiziladi.
2. **"Kragten" ko'rinishi qo'shilmadi.** Topshiriqda "mavjud funksiyalar" deyilgan, lekin repoda Kragten ham, Pareto ham yo'q edi. Pareto — yangi hisobsiz (dvigatel bergan ulushlarni saralash) qo'shildi. Kragten (QUAM:2012 E.2 — sonli elektron jadval usuli) — yangi metrologik funksiya: CLAUDE.md bo'yicha manbadan olingan test misolisiz qo'shilmaydi. Manba `docs/references/` da bor — alohida kichik bosqichda qo'shish mumkin.
3. **`style-src 'unsafe-inline'`.** **YOPILDI — XAV-01 (2026-12-07): hech bir sahifada yo'q, inline uslub soni 0.** Quyidagisi — P16 paytidagi holat (tarix uchun). Olib tashlandi: `validation.html`. Qoldi: `index.html`, `admin.html`, `superadmin.html`. Sabab — eski auth / to'lov / hisob-faktura markup'ida inline uslub atributlari: `index.html` 52 ta + 1 ta `<style>`, `admin.html` 19, `superadmin.html` 8 + 1, `src/ui/templates.js` 60 (hisob-faktura — chop etiladigan hujjat), `src/js/table.js` 14. P16 da yozilgan / tozalangan hamma qismda (qobiq, natijalar, B tur, hisobot, laboratoriya, vizual laboratoriya, `src/report/`) inline uslub YO'Q; dinamik o'lchamlar SVG atributlari orqali. `tests/security/inline-style.test.js` qolgan sonni qotiradi — faqat kamayishi mumkin. To'liq olib tashlash — alohida kichik ish (≈ 150 ta atributni sinflarga ko'chirish; hisob-fakturani bosmada tekshirish kerak).
   - **XAV-01 — test asbobi istisnosi (egasi qarori 2026-12-07):** CI da WebKit har skrinshotda `style-src-elem ← inline` (manba fayli bo'sh) berdi. Sabab — Playwright 1.63.0 (`screenshotter.ts::inPagePrepareForScreenshots`: `syncAnimations` da `document.head` ga `<style>body {}</style>` qo'shib olib tashlaydi; `shouldToggleStyleSheetToSyncAnimations()` — `wkPage` da true, `crPage` / `ffPage` da false), sayt kodi emas. Qaror: `tests/crossbrowser/csp.js` da IKKINCHI ma'lum istisno — faqat WebKit, faqat skrinshot chaqiruvi davomida, faqat `style-src-elem` + bo'sh / 'inline' + bo'sh manba (konsol xabari ham faqat shu oynada); boshqa hammasi — xato. Salbiy nazorat: `tests/crossbrowser/csp-selftest.js` (`--only=csp-selftest`, CI da uch brauzerda) — yiqilsa, istisno juda keng. **Qilinmaydi:** sahifalar CSP sini o'zgartirish, `'unsafe-inline'` / `'report-sample'`, `bypassCSP`, skrinshotlarni yoki WebKit ni olib tashlash. Playwright yangilansa — istisno hali kerakligini qayta tekshiring.
4. **Vizual laboratoriya — bo'lim (yorliq), alohida sahifa emas.** Sabab: joriy hisobga (appState) to'g'ridan-to'g'ri kirish, bitta CSP / til / mavzu; modul birinchi ochilganda yuklanadi, asosiy sahifa yukini oshirmaydi.
5. **Space Grotesk da kirill to'plami yo'q** (shrift muallifi chiqarmagan) — ruscha sarlavhalar Inter bilan chiziladi (`unicode-range`, avtomatik). Yunon harflari (ν, σ) va matematik belgilar tizim shriftidan — topshiriq "faqat lotin + kirill" degani uchun yunon to'plami qo'shilmadi (qo'shilsa ≈ +20 KB).
6. **O'ng panel chegarasi 1180 px** (topshiriqda ≥ 980 px). 980–1179 px da chap menyu (248 px) bilan asosiy ustunga 360 px qolar edi — byudjet jadvali o'qilmaydi; shu oraliqda panel pastga tushadi. QC kartasidagi Westgard paneli ham shunday.
7. **Bosma shrifti** — topshiriqda "minimal 12 pt" edi; egasi qarori bilan (yuqorida) jadvallar 10 pt, matn 11 pt, pastki qism 9 pt. Sonlar qator ichida bo'linmaydi.

**Egasi qarorlari (2026-11-20, 3-to'plam) va MCM diagnostikasi:**

- **Shablon validatsiyasi fayli** — alohida fayl `templates/validation/builtin.json` (shablon ichiga qo'yilmaydi), `_generated` belgisi, yozuvlar: `templateId`, `templateHash`, `ENGINE_VERSION`, `testId`, `source`, `clause`, `relDiff`, `date`; runtime'da xesh yoki versiya mos kelmasa / builtin bo'lmasa — "unverified"; CI qayta yaratib `git diff` tekshiradi; A4 hisobotida bitta qator. **Bajarildi.** `date` — yozuv mazmuni oxirgi marta o'zgargan kun (mazmun o'zgarmasa saqlanadi — aks holda fayl har kuni o'zgarardi); faqat sananing o'zi qo'lda o'zgartirilsa buni test ushlamaydi (format va "kelajakda emas" tekshiriladi) — qoldiq.
- **MCM chegarasi 10⁷ OSHIRILMADI**, sozlamaga 2·10⁷ qo'shilmadi; dvigatel o'zgartirilmadi. Diagnostika (zichlik, gazoanalizator 2-nuqta; skript repoda emas — faqat o'qish, `Float64Array.prototype.sort` ni o'rash orqali namuna olingan):
  1. Mezon JCGM 101 §7.9.4 ga mos: `s_z = √(Σ(z_r − z̄)² / (h(h − 1)))` (`src/engine/montecarlo.js::sOfMean`), to'xtash — 2·max(s) ≤ δ/5 (§8.2). **Xato topilmadi.**
  2. Zichlik (h = 1000, M = 10⁷; δ/5 = 1,0·10⁻⁶): 2s_y = 4,1·10⁻⁷ va 2s_u = 2,3·10⁻⁷ — yetgan; **2s_low = 1,51·10⁻⁶, 2s_high = 1,48·10⁻⁶ — yetmagan** (≈ 2,3·10⁷ sinov kerak). Gazoanalizator 2-nuqta (mezon — faqat interval uchlari; δ/5 = 1,0·10⁻⁵): 2s_low = 8,0·10⁻⁵, 2s_high = 8,3·10⁻⁵ — 8,3 marta katta (≈ 7·10⁸ sinov kerak); 2s_u muntazam kamaymaydi.
  3. Shakl (n = 10⁷): zichlik — asimmetriya 0,0014, ekstsess −0,69 (to'g'ri burchakli manba 84 %; **og'ir dumli emas**), maxraj V ≈ 100 (nolga yaqin emas); gazoanalizator — asimmetriya 33,6, ekstsess ≈ 3,5·10⁴, min −10,0 / max +14,7 (sd 0,024) — **og'ir dumli** (t, ν = 2), modelda bo'lish yo'q.
- **Hisobot matni** (og'ir dumli + yaqinlashmagan): "MCM n_dig = 2 da yaqinlashmadi (erishilgan n_dig = …, M = 10⁷) — LPU validatsiyasi o'tkazilmadi"; yaqinlashmagan MCM bilan "LPU tasdiqlandi" — har qanday modelda taqiqlangan. **Bajarildi** (hisobot qatlami; `tests/ui/mc.test.js`).
- **OCHIQ (egasi qarori kerak):** (a) yengil dumli model (zichlik) yaqinlashmagan, lekin farq aniq (d_low ≈ 1,05·10⁻⁴ ≫ δ = 5·10⁻⁶, 2s ≈ 1,5·10⁻⁶) — hozir avvalgidek "tasdiqlanmadi" + "talab / erishilgan tolerans" satri; "o'tkazilmadi" ga o'tkazilsinmi? (b) "o'tkazilmadi" holatida dvigatelning M3 topilmasi (`mc_lpu_not_validated`: "tasdiqlanmadi: d_low yoki d_high δ dan katta") hali chiqadi — dvigatel qoidasi, o'zgartirilmagan; (c) shu holatda natija sifatida nima beriladi (LPU y ± U yoki MCM intervali) — hozir ikkalasi ham ko'rsatiladi, "natija sifatida MCM" satrisiz.

8. **"Manba bilan mos" nishoni ko'rsatilmaydi** — ish vaqtida bunday holat yo'q (verified misollar faqat testlarda); o'ylab topilmadi. Shablon holati (DRAFT / APPROVED) va MCM tekshiruvi natijasi avvalgidek haqiqiy holatdan chiqadi.
9. **Yuqori paneldagi "Hisobot"** endi chop etish oynasini emas, "Hisobot" yorlig'ini (A4 ko'rinishi) ochadi; chop etish — o'sha yerdan.
10. **νᵢ "kichik" chegarasi = 10** (byudjet jadvalida sariq) — faqat ko'rsatish; X7 dagi ν_eff < 10 bilan bir xil son. Hisobga va topilmalarga ta'sir qilmaydi.
12. **Vizual laboratoriyada MCM n_dig = 1 bilan** ishga tushadi (M zinapoyasi 10⁴ … 10⁶, urug' o'zgarmas). Sabab: standart n_dig = 2 va δ/5 toleransda M = 10⁶ yetmaydi, hatto to'liq normal o'quv modelida ham §8 xulosasi "tasdiqlanmadi" chiqar edi. Ekranda "o'quv ko'rinishi (n_dig = 1); rasmiy hisob — Monte-Karlo bo'limida" deb yozilgan; §8 xulosasi dvigatelning `validation` natijasidan. Byudjet sezgirligida A tur manbasi kuzatuvlarni o'rtacha atrofida cho'zish bilan masshtablanadi (faqat usul 1) — y oxirgi bitda siljishi mumkin (≤ 1·10⁻¹², faqat o'quv ko'rinishida); B tur — `sensitivity` ko'paytuvchisi orqali.
11. **Fon to'ri `linear-gradient` bilan chizilgan** (1 px chiziqlar) — "gradient fon" emas, texnik usul.

**Tekshirilgani:** `npm test`; `cases-snapshot --compare` (91 / 91); Chromium da `npm run test:screens` (30 ekran: konsol xatosi yo'q, ≥ 44 px, kontrast ≥ 4,5:1, klaviatura); PDF (Chromium) — pastki qism har sahifada, jadval sarlavhasi takrorlanadi (`pdftotext` bilan).

**Qilinmagan / qo'lda ko'rilmagan:** Safari (macOS / iOS) va real telefon / planshet; Firefox va WebKit da bosma (pastki qismning takrorlanishi brauzerga bog'liq — Safari `<tfoot>` ni takrorlamasligi mumkin); Lighthouse o'lchovi; landing, kirish / ro'yxatdan o'tish, admin va superadmin sahifalari faqat tokenlar orqali yangi ranglarga o'tdi (tuzilmasi o'zgarmagan); ekran o'quvchi (NVDA / VoiceOver) bilan qo'lda tekshiruv.

**Avvaldan bor, P16 da tuzatilmagan (kuzatildi):** PT ekranidagi topilma matnida `{value}` o'rinbosari to'ldirilmay chiqishi mumkin (`w_pt_unsatisfactory`) — sababi `src/report/findings.js` parametrlari; alohida tekshirish kerak. `tests/ui/lab.test.js` dagi ikki IndexedDB testi mashina yuklangan paytda (parallel og'ir jarayonlar) vaqtga sezgir — yakka ishga tushirilganda barqaror.

### R-31. M9 — tibbiy laboratoriya, ISO/TS 20914:2019: qarorlar va qoldiq (O) — P18 (2026-11-23, ENGINE 2.12.0)

Manba: ISO/TS 20914:2019 (E), 1-nashr. Litsenziyali nusxa egasida; PDF repoga joylanmaydi (repo ommaviy). Etalon qiymatlar (Annex A, Annex C) — egasi bergan, `tests/fixtures/iso20914/G1…G11.json`.

**Egasi qarorlari (23.11.2026):** (1) M9 da U ni yaxlitlash — `half_up`, 2 ta qiymatli raqam (ISO/TS 20914 §5.4, Option B); `up` — sozlama; usul hisobotda yoziladi. (2) Test misollarining yagona manbasi — yuqoridagi fixture'lar; qiymat / tolerans o'zgartirilmaydi.

**Egasi qarorlari (24.11.2026, PR #40 birlashtirishda):** (1) **D-23 — (a)**: farq manbadagi oraliq yaxlitlash nuansi sifatida qabul qilindi; fixture qiymati va toleransi o'zgarmaydi, ikki qator `discrepancy: "D-23"` todo-testi izoh bilan qoladi; M9 dan BETA / `medical_unverified` belgisi olib tashlanishi tasdiqlandi. (2) Proporsional bias (C.5.4) — joriy talqin (nisbiy u_bias = 100·u_bias/\|x_ref\|) loyiha qarori sifatida qabul; `medical_no_source_example` belgisi qoladi. (3) `bias.apply` standart qiymati `false` — tasdiqlandi. Quyidagi 1–3-savollar shu bilan yopildi; 4–5 ochiq.

**Egasiga savollar (ochiq):**

1. **D-23** — G9 (C.6.1, Table C.1): U_bias (manba 0,989 45; dvigatel 0,989 444) va U(Na) (manba 2,335 93; dvigatel 2,335 937). Sababi — manbada oraliq qiymatlar yaxlitlangan (tekshirildi: yaxlitlangan SD_mean va u_bias bilan manba qiymatlari aynan chiqadi). Variantlar: (a) manba nuansi sifatida qabul qilish — ikki qator `discrepancy` belgisi bilan qoladi; (b) kutilgan qiymat yoki toleransni egasi aniqlashtiradi. Hozir (a) holatida turibdi (todo-test); `medical_unverified` olib tashlandi, chunki qolgan barcha qatorlar tolerans ichida va farq yaxlitlangan natijaga ta'sir qilmaydi — **egasi rozi bo'lmasa, BETA belgisi qaytariladi**.
2. **Proporsional bias tuzatishi (C.5.4)** — manba misoli berilmagan. Hozirgi talqin: nisbiy u_bias = 100·u_bias/\|x_ref\| (C.5.2 dagi %bias = bias/x_ref bilan izchil). Muqobil: tuzatish koeffitsiyenti x_ref/x_lab ning nisbiy noaniqligi √((u_ref/x_ref)² + (SD_mean/x_lab)²). Standart matni bilan solishtirish kerak; ungacha natijada `medical_no_source_example`.
3. **`apply` standart qiymati** — `false` (bias tuzatilmagan deb olinadi; ahamiyatli bo'lsa ogohlantirish). To'g'rimi?
4. **Sanoq (§6.10)** — u = √count barcha darajalar budjetiga mutlaq manba sifatida qo'shiladi; misol yo'q, UI maydoni qo'shilmagan (faqat API). Qanday qo'llanishi kerakligi aniqlashtirilsin.
5. **Loyiha parametrlari:** `FEW_IQC = 20`, `UNBALANCED_RATIO = 2` (topshiriqdan), oraliq chegarasi standarti [quyi; yuqori).

**Qoldiq:** fixture'larda manbada berilmagan to'ldiruvchilar bor (birlik belgisi; G3 da daraja o'rtachasi; G11 da oraliq chegaralari; G10 da daraja tanlashni tekshirish uchun y = 300) — har biri fixture'ning `note` maydonida ochiq yozilgan va tekshirilayotgan qiymatga ta'sir qilmaydi. G9 da daraja o'rtachasi 141,8 — jadvaldagi "%U (x = 141,8)" dan. Shakl va hisobot Chromium da ko'rildi; Firefox / Safari — yo'q. `docs/validation/KNOWN_LIMITATIONS` KL-071, KL-190…KL-195.

#### P26 — saqlangan hisoblar (2026-12-08, hisob o'zgarmagan)

**Egasi qarorlari (2026-12-08):** Q-26a — versiya faqat foydalanuvchi "Saqlash…" ni bosganda yaratiladi ("Hisoblash" yozuv yaratmaydi); Q-26b — mavjud nomsiz GUM yozuvlari har biri alohida ish, hech biri o'chirilmaydi / birlashtirilmaydi; Q-26c — butun ish o'chirilganda versiyalar o'chadi, audit izida mazmunsiz yozuv qoladi (nima, kim — rol, qachon).

**U-01 yechimi va chekka holat:** ilova toza profilda yaratgan holat `stateOrigin: 'app'` belgisi bilan — ko'chirilmaydi. P26 gacha ilovani ochgan, lekin ombor hech qachon ochilmagan (migratsiya ishlamagan) profilda belgi yo'q: holat avvalgidek bir marta ko'chiriladi — ma'lumot yo'qolmasligi soxta yozuv xavfidan ustun qo'yilgan. Avval yaratilib qolgan soxta yozuvlar avtomatik o'chirilmaydi (haqiqiy hisobdan ishonchli ajratib bo'lmaydi) — foydalanuvchi "Saqlangan hisoblar" ekranida o'chiradi.

**Qoldiq:**
- muharrir ↔ saqlangan ish bog'lanishi (`uc_saved_link_v1`) faqat shu brauzerda — loyiha qoidasiga mos (ma'lumot brauzerda; egasi tasdiqladi 2026-12-08; qo'llanma §11.6 da yozilgan);
- eski (`calc-state/v2`) yozuvlarda "o'zgartirilgan" sana yo'q — yaratilgan sana ko'rsatiladi; ular joriy dvigatelda qayta hisoblanib eksport qilinadi;
- versiyalarni solishtirish (farq ko'rinishi) yo'q — bu bosqichda qilinmaydi, keyinroq (egasi qarori 2026-12-08); ro'yxat 100 tadan sahifalanadi (5000 ta ishda ekran ≈ 0,65 s — o'lchov CHANGELOG da);
- Firebase bilan sinxronlash, ulashish — qilinmaydi (egasi qarorisiz).

### R-33. Standartlar yangilanishi: qarorlar va qoldiq (O) — P23 (2026-11-29, ENGINE 2.13.0)

- **Litsenziya.** ISO 11352:2025, ISO 21748:2017, ISO 28037:2026, ISO 5725-1…6, ISO/IEC 17025:2017, ISO/IEC Guide 98-1:2024, Guide 98-3 Suppl 2:2011, Guide 98-3 Amd 1:2026 — egasi 2026-11-26 da Standartlar institutidan olgan rasmiy nusxalar (xizmat doirasida foydalanish; har sahifada suv belgisi). **PDF, skan, matn parchasi repoga, testlarga, issue / PR matniga kirmaydi** — faqat shifr, band / formula / jadval raqami va test uchun son qiymatlar (`docs/references/README.md`). Xavf: kimdir "qulaylik uchun" parcha qo'shishi — PR ko'rib chiqishda tekshiriladi.
- **Ko'chirish xatosi xavfi.** Fixture qiymatlarini egasi qo'lda ko'chirgan (`transcribed: owner, 2026-11-26`); dvigatel ularni mustaqil qayta hisoblaydi (C.1, C.2, E.2.2 — to'liq mos), shuning uchun bir tomonlama xato ehtimoli past, lekin band raqamlari (§8.2, §8.3.2, §8.3.3, Formula (4)–(10), (14)–(15), Table 1) repoda tekshirib bo'lmaydi — faqat egasi nusxasidan.
- **Egasi javoblari (2026-11-29):** (1) yangi top-down hisoblar uchun standart — **ISO 11352:2025**; `NT TR 537 ed.4` tanlov sifatida qoladi. (2) Mavjud verified natijani o'zgartiradigan farq topilsa — eski xatti-harakat **"legacy" rejim** sifatida saqlanadi, yangi hisoblar yangi formulada; major versiya kerak emas. (3) D-24 — ISO 28037:2026 7-banddagi GUM ga mos algoritm **P23b** da yoziladi (ungacha `wtls.js` o'zgarmaydi, WTLS `unverified`, 4 ta todo-test qoladi).
- **D-24 — yopildi (P23b, 2.14.0; R-34).** Quyidagi yozuv — P23 dagi holat (tarix). ISO 28037:2026 E.3.2: a, b, χ² mos; u(a), u(b), u(a, b) dvigatelda ≈ 1 % **kichik** (konservativ emas). Sonli tekshiruv: manba qiymatlari kiritilgan nuqtalar bo'yicha aniq J·V·Jᵀ ga mos (York et al. 2004 formulasi emas). Algoritm o'zgartirilmadi (mavjud WTLS natijalari o'zgarardi), tolerans kengaytirilmadi; WTLS `unverified` belgisi bilan qoladi. Egasi qarori (2026-11-29): GUM ga mos algoritm — P23b.
- **Standart qiymat (egasi tasdiqladi, 2026-11-29).** Yangi top-down hisoblar — `ISO 11352:2025` (`DEFAULT_TOPDOWN_STANDARD`, yagona joy); eski saqlangan holat va `standard` maydoni yo'q spetsifikatsiya — avvalgi hisob. Ta'siri: PT ma'lumotida u(C_ref,i) 1,25 baravar katta (C.2 da u_b,rel 5,72 % → 5,78 %). TD-01…TD-04 shablonlari (Nordtest asosida, DRAFT, raqamsiz) ham yangi hisobda shu standart qiymatni oladi — egasi boshqacha desa, shablonga `standard` maydoni qo'shiladi.
- **Manba misolisiz (unverified) qismlar.** ISO 21748:2017 — u(δ̂) (Formula (15)), n_r > 1 (faqat formuladan hosila test), qo'shimcha hadlar; laboratoriya s_r tekshiruvi (§7.3 — mezon egasi ko'chirmasida yo'q); ISO 11352:2025 — bir nechta CRM (Formula (4)–(5)) uchun raqamli misol yo'q (formulaga nisbatan test), recovery tajribalari bandi berilmagan; ISO 28037:2026 — 8-band (GLS), 9-band (to'liq kovariatsiya — kodda yo'q).
- **ISO 5725-2:2025.** Cochran / Grubbs kritik qiymatlari kodda jadval emas — formuladan; egasi Table 5–6 bilan solishtiradi (`tests/cases/DISCREPANCIES.md` ilova; `node tests/tools/critical-values.js`). Juft Grubbs testi yo'q. Tasdiqlanmaguncha `(unverified)`.
- **Ogohlantirish darajasi.** Topshiriqda `severity: 'warn'` yozilgan; loyihada daraja nomi — `warning` (linter, hisobot, "asoslangan qabul" shuni taniydi) — shu ishlatildi. "Dastlabki baho" uchun alohida kod `rw_n_lt_20_preliminary` (info; chegara o'sha — 20).
- **JCGM GUM-5.** Avvalgi hujjatlarda "tasdiqlanmagan" deb yuritilgan; ISO/IEC Guide 98-3:2008/Amd 1:2026, Annex ZZ ga ko'ra ISO/IEC Guide 98-5:2026 sifatida nashr qilingan. **Holat: nashr tasdiqlandi, matn kutilmoqda** — hujjatning o'zi repoda ham, egasida ham yo'q; unga tayanadigan kod yo'q. (P23 gacha `docs/RISKS.md` da alohida GUM-5 qatori bo'lmagan — holat shu yerda yuritiladi.)
- **Qilinmagan:** ISO 11352:2025 Annex A (diapazonni absolyut / nisbiy qismlarga ajratish, o'tish nuqtasi), target control chart'lar; ~~regressiya ekranida u(x₀) kiritish maydoni~~ (P23b da qo'shildi); ISO 28037:2026 9-band; ~~`method-advisor.js` havolalari~~ (P22-2 yangi asosga moslanganda yangilandi, 2.15.0 — verified); ~~TD-02 shabloni matni~~ (P23b da yangilandi, v0.2.0); real brauzerda qo'lda ko'rish (jsdom testi bor).
- **P27c (2026-12-09, ENGINE 2.21.0) — ISO 11352:2025 §8.2.1, §8.3.4, Annex A.** Sonlar egasining 2026-12-09 dagi litsenziyalangan nusxasidan (`transcribed: "claude (egasi nusxasidan), 2026-12-09"` — Claude ko'chirgan, egasi ko'rib chiqadi; suv belgisi va matn parchasi repoda yo'q). (1) **Karta turi** (`chart`: ÷ 3, ÷ 3,69 — Nordtest TR 569, ÷ √3 — ISO 7870-3) — faqat ISO 11352 rejimida; `chart` yo'q — avvalgi limit / sigmas (eski hisoblar o'zgarmagan, 92 / 92). (2) **Recovery** — §8.3.4 Formula (11)–(12) havolasi (son o'zgarmagan; C.4, C.5 bilan verified). §8.3.4 dagi "kamida 6 ta recovery tajribasi" — **egasi qarori (2026-12-09):** `recovery_n_lt_6` warning qo'shildi (faqat ISO 11352 rejimida). (3) **O'tish nuqtasi** (Annex A) — faqat ma'lumot: c_T va dastlabki / yakuniy belgisi hisobotda; u_c / U ni absolyut / nisbiy qismlarga AJRATMAYDI (bitta shkala qoidasi — `topdown_mixed_scale` — o'zgarmagan); y va shkala mos kelmasa info `transition_scale_mismatch` — loyiha talqini (Figure A.2), **egasi tasdiqladi (2026-12-09), info qoladi**. (4) **D-26** — C.5 da u(R_w), u_c, U manbada yaxlitlangan oraliq qiymatlardan; todo-test, **egasi qarori (a) — todo qoladi** (`tests/cases/DISCREPANCIES.md`). A.3.2 da manba birligi "mg/l" — kontekstdan µg/l (fixture izohida).

### R-34. Regressiya: x₀ ± U va GUM ga mos x–y regressiya — qarorlar va qoldiq (O) — P23b (2026-11-29, ENGINE 2.14.0)

- **Ikki usul yonma-yon.** x–y regressiyada yangi hisoblar `gum-consistent` (ISO 28037:2026 §7.2.1, Annex F — E.3.2 bilan verified); `uncertaintyMethod` maydoni yo'q hisoblar (P23b gacha saqlangan holat, fayldan ochilgan eski hisob, `york-pearson-wtls`) — avvalgi yaqinlashuv, natija bit darajasida o'zgarmagan (egasi qarori 2026-11-29). **Xavf:** eski hisobda parametr noaniqliklari E.3.2 turidagi ma'lumotda ≈ 1 % kichik (konservativ emas) — hisobotda usul ("Annex G.2") va `regression_method_unverified` belgisi yoziladi; foydalanuvchi usulni tanlov maydonida almashtirib qayta hisoblashi mumkin (avtomatik almashtirilmaydi).
- **"Annex G.2" nomi.** Avvalgi yo'ldagi kod — York et al. (2004) formulasi; uni ISO 28037:2026 Annex G.2 (ISO/TS 28037:2010 yaqinlashuvi) deb atash — egasi ko'rsatmasi bo'yicha. Aynan bir xilligi repoda tekshirilmagan (matn yo'q); kuzatuv: manbadagi "kovariatsiyasiz" 16,6 pmol/mol aynan shu yo'l qiymatlari bilan chiqadi (16,61), GUM ga mos qiymatlar bilan — 16,79.
- **Shartlanish.** `ill_conditioned` chegarasi 10⁸ (ISO 28037:2026 §9.2.1.2 tavsiyasi — egasi ko'chirgan). E.3.2 ning o'zida cond₁(C_q) ≈ 7,6·10⁷ — chegaraga yaqin (1/u²(x_i) masshtabi sababli); x-noaniqliklari bir necha baravar kichik bo'lsa ogohlantirish chiqadi, natija esa to'g'ri qolishi mumkin. Norma — 1-norma (loyiha tanlovi, P07b dagi kabi). u(x_i) = 0 nuqtalarda tenglama masshtablangan shaklda olinadi; u(y_i) = 0 — xato.
- **ν qoidasi — egasi qarori (2026-11-29), yagona qoida.** Welch–Satterthwaite, komponentlar guruhlab (JCGM 100:2008 G.4.1): regressiya bloki (a, b va kovariatsiya hadi) — bitta komponent, ν_reg = N − 2 (aposterior asos) yoki ∞; u(y₀) = s_{y/x}/√p — alohida komponent emas (ν = N − 2); mustaqil u(y₀) — ν = p − 1 (p > 1) yoki ∞ (p = 1, B tur; `nuY0` aniq berilsa — o'sha); u(x₀) — ∞. Karta `inversePredict` / `predict` qaytargan ν, k, U ni aynan ishlatadi (test). **Xatti-harakat o'zgarishi (mavjud jadval):** u(y₀) qo'lda berilgan VA bir nechta o'qish kiritilgan holda avval ν_y0 = ∞ edi, endi p − 1 — k kattalashadi (konservativ tomonga); `tests/cases/` da bunday misol yo'q (snapshot 91 / 91). "p = 1 — B tur" farazi: bitta o'qish bilan berilgan u(y₀) boshqa takrorlardan olingan bo'lsa, foydalanuvchi buni bildira olmaydi (UI da ν(y₀) maydoni yo'q; API da `nuY0`).
- **Byudjet ulushlari.** a, b va kovariatsiya hadlari bir-birini deyarli yo'qotganda (r(a, b) ≈ −1) alohida ulushlar minglab foiz (musbat va manfiy) bo'ladi — bu to'g'ri, lekin chalg'itishi mumkin; shuning uchun jadvalda "Kalibrlash chizig'i jami" qatori bor.
- **Qamrov.** Natija kartasi faqat to'g'ri chiziq (degree = 1) uchun (`evaluation_degree`); polinomda — mavjud jadvallar. `x0_extrapolation` — loyiha qoidasi (me'yoriy band emas, hisobotda shunday yozilgan). `chi2_failed` natijani bloklamaydi.
- **Joylashuv — egasi qarori (2026-11-29):** x₀ ± U faqat regressiya yorlig'ida va uning hisobotida. Keyingi bosqich: x₀ ± u(x₀) ni GUM modeliga kirish kattaligi sifatida uzatish (`docs/PLAN.md`).
- **Qilinmagan:** ISO 28037:2026 9-band — 2.23.0 da dvigatel API ga qo'shildi (E.5.2, D-29), ekranda kiritish yo'q; polinom uchun karta; mavjud "Teskari bashorat" jadvali bilan kartani birlashtirish (ikkalasi ham ko'rinadi); real brauzerda qo'lda ko'rish (jsdom va `test:screens` — Chromium).
- **P27a (2026-12-08, ENGINE 2.19.0) — x₀ ± u(x₀) GUM kirishiga uzatiladi ("keyingi bosqich" bajarildi).** Egasi qarorlari: **Q-27c** — NUSXA (jonli bog'lanish emas; faqat teskari baholash): GUM hisobida `typeB[].regression` nusxa yozuvi, saqlangan regressiya keyin o'zgarsa GUM hisobi o'zgarmaydi; **Q-27b** — bitta egri chiziqdan olingan ikki x₀ ning kovariatsiyasi hisoblanadi va **taklif qilinadi** (foydalanuvchi tasdiqlaydi), "(unverified — loyiha hosilasi)". Ochiq nuqtalar:
  - **Kovariatsiya formulasi manba misolisiz** (`x0Covariance`; ISO 28037:2026 ikki nuqta kovariatsiyasini bermaydi) — testlar mustaqil qo'lda hisob va Monte-Karlo bilan; y₀₁ va y₀₂ **mustaqil** deb olinadi (OLS da ikkalasining u(y₀) i bitta s_{y/x} bahosidan — bu umumiylik hisobga olinmaydi); manba misoli topilsa — verified ga o'tkaziladi.
  - **Oynada boshqa y₀ kiritish mumkin** (o'sha saqlangan egri chiziqda joriy dvigatel bilan qayta baholash; u(y₀) / p — saqlangan hisobdagidek) — topshiriqdagi "saqlangan `result.evaluation`" dan kengroq talqin: ikkinchi kirishni o'sha egri chiziqdan olish (Q-27b) uchun kerak. **Egasi tasdig'ini kutadi**; rad etilsa — maydon faqat o'qish uchun qilinadi.
  - **Nusxa yozuvi maydonlari** topshiriqdagidan ko'proq: + `x0`, `u`, `nu`, `unit`, `title`, `uy0`, `p`, `fit` (a, b, u²(a), u²(b), u(a, b), x_ref) — bog'lanish butunligini tekshirish, hisobot satri va kovariatsiya uchun; shaxsiy ma'lumot yo'q (ruxsat ro'yxati testda qotirilgan). `title` — foydalanuvchi bergan hisob nomi (hisob hujjatiga va eksportga kiradi).
  - **Boshqa dvigatel versiyasida saqlangan regressiya** — nusxa JORIY dvigatelda qayta hisoblangan qiymatlardan olinadi (P26 dagi "ochish" qoidasi); `engineVersion` nusxada yoziladi.
  - **RG1 (ikki marta hisoblash)** — takrorlanuvchanlik manbasi nom bo'yicha kalit so'zlar bilan aniqlanadi (`RX.repeatability`: uz / ru / en) yoki `kind: 'repeatability'`; boshqacha nomlangan manba ushlanmaydi — **loyiha yaqinlashuvi, egasi tasdig'ini kutadi** (`docs/LINTER_RULES.md` §4 #24d).
  - **Parametr qiymati almashtiriladi:** "qo'shish" tanlangan kirishning kuzatuvlarini bitta qiymat (x₀) bilan almashtiradi (oynada izoh bor; tasdiq so'ralmaydi; "Bekor qilish" yo'q — avvalgi kuzatuvlar qaytarilmaydi).
  - **Qilinmagan:** to'g'ri baholash (y₀ ± u) ni uzatish; polinom; shablonli hisobda (formula qulflangan) alohida cheklov — band shablon rejimida ham ochiq; real brauzerda qo'lda ko'rish (jsdom + `test:screens`, Chromium; Firefox / WebKit — CI).
- **P27b (2026-12-09, ENGINE 2.20.0) — `x0Covariance` tekshiruvlari.** u(x₀) = 0 → xato `x0_link_zero_u` (avval r bo'linish natijasi sifatida ∞ / NaN bo'lishi mumkin edi); |r| > 1 + `X0_R_EPS` (10⁻¹²) → xato `invalid_covariance` (r kesilmaydi) — nusxadagi u(x₀) egri chiziq parametrlariga mos kelmagan holat (masalan, qo'lda o'zgartirilgan fayl). Taklif oynasida xato matni ko'rsatiladi, korrelyatsiya taklif qilinmaydi ("Qo'llash" o'chiq). ε tanlovi — loyiha qarori (R-30, P27b bandi).

### R-35. Ichki shablonlarni tasdiqlash: qarorlar va qoldiq (O) — P28 (2026-12-08, hisob o'zgarmagan)

- **Egasi qarorlari (2026-12-08):** Q-28a — tekshiruvchi va tasdiqlovchi `role` bir xil bo'lsa yozuv rad etiladi; Q-28b — ichki shablonning APPROVED holati "platforma egasi tomonidan manba bilan tekshirilgan" degani, laboratoriya o'z usulini o'zi verifikatsiya qiladi (ISO/IEC 17025:2017 §7.2.1.5 — (unverified), standart repoda yo'q); Q-28c — nashr yili noma'lum yoki standart ko'rsatilmagan shablon REVIEWED ga ham o'tkazilmaydi. Tasdiqni faqat egasi qo'yadi; nashr yillarini faqat egasi kiritadi.
- **`role` — shaxsiy ma'lumot emas.** Sxema emailni (`@`) rad etadi, lekin F.I.Sh. ni dastur aniqlay olmaydi — taqiq maydon tavsifida, hujjatda va paketda yozilgan; `note` va javob matnlari ham shaxsiy ma'lumotsiz bo'lishi egasi zimmasida. Yozuv va shablon tarixi (`history[].by`) repoga va saytga chiqadi.
- **"Rol har xil" — texnik, tashkiliy emas.** Skript faqat ikki `role` matnini solishtiradi; ikki yozuvni bir kishi turli rol nomi bilan to'ldirishi mumkin. Haqiqiy nazorat — server tomoni (P15) va tashkiliy tartib.
- **Q-28d (egasi qarori, 2026-12-08).** C2.1 — "platformadan mustaqil, manbasi kuzatiladigan hisob bilan solishtirilgan verified misol (laboratoriya Excel'i, standartning ishlangan misoli yoki qo'lda qilingan hisob); kirish ma'lumotlari namunaviy bo'lishi mumkin". Asos turi (`standard-worked-example` / `lab-excel` / `manual`) va ma'lumot turi (`real` / `namunaviy`) — yozuvning APPROVED qadami izohida; dastur faqat **borligini va ruxsat etilgan qiymatligini** tekshiradi (`basis_missing`), to'g'riligini — egasi. **SP-04:** G1 fixture qiymatlarini standart matni bilan egasi o'zi solishtiradi — paket savoli P1 (`blocking`, `scripts/lib/approval-questions.js`); javobsiz SP-04 REVIEWED ga ham o'tmaydi (boshqa `blocking` savollar kabi). Asos turi matn ichidan o'qiladi (`asos: …; ma'lumot: …`) — alohida sxema maydoni emas (egasi "`step.note` ga" degan); yozuv imlosi boshqacha bo'lsa rad etiladi.
- **Verified misolning mustaqil hisob ekani avtomatik tekshirilmaydi (C2.1 — egasi).** Bog'lanish `scripts/lib/template-cases.js` dan: `legacy-density`, `legacy-gas_analyzer` — laboratoriya Excel'i; `legacy-thermometer` — kuzatuvlari o'quv namunasi (`tests/fixtures/README`); `SP-04` — ISO/TS 20914:2019 ishlangan misoli (G1, `tests/fixtures/iso20914/`; `tests/cases/` da emas). Bular APPROVED sharti uchun yetarlimi — egasi qarori. `legacy-*` shablonlari `origin: example` ("Namuna") — APPROVED bo'lsa katalogdagi belgisi qanday ko'rinishi `src/` da tekshirilmagan (P28 `src/` ga tegmaydi).
- **MPE (C1.8).** Kalibrlash shablonida `specification` / MPE kalit so'zli manba bo'lsa yozuvda `uutInput` majburiy; o'sha kirishga bog'langan belgili manba bo'lsa — rad (`mpe_source_uut`). Sinov shablonlarida (soha TESTING) belgili manbalar o'lchash vositalariga tegishli deb olinadi — egasi C1.8 da tasdiqlaydi.
- **Birlik tekshiruvi ma'lumot sifatida.** Paketdagi "birlik izchilligi — o'tmadi" (masalan `legacy-*` da kirish birligi ko'rsatilmagan) tasdiqlashni bloklamaydi — egasi C1.2 da ko'radi.
- **Sxema tuzatishi.** `locked` ro'yxatiga `outputs`, `implicit` qo'shildi (P07b dan qolgan nomuvofiqlik: `transition()` qo'ygan qulf sxemadan o'tmas edi). Brauzerdagi muharrirda APPROVED qilingan laboratoriya shablonlari shu sababli avval sxema xatosi bergan bo'lishi mumkin — real brauzerda tekshirilmagan.
- **Holat o'zgarganda testlar (Q-28d dan keyin).** Kutilgan holat `templates/approvals/*.json` dan olinadi (`tests/tools/expected-status.js`) — testlar qayta yozilmaydi. Oqibat: **repodagi yozuv = qo'llangan yozuv** — yozuv fayli qo'shilib, `approve-template.js` ishga tushirilmagan (yoki aksincha) commit `npm test` da qizil; paketlar ham yozuvga bog'liq (asos turi) — yozuv o'zgarsa `approval-packet.js --write`. Tasdiqlash testlari muzlatilgan DRAFT nusxalarda (`tests/templates/fixtures/approval/builtin/`, 7 shablon) — shablon DRAFT ekan nusxa repodagi fayl bilan bir xilligi tekshiriladi, tasdiqlangach nusxa eski DRAFT holatida qoladi (ataylab). Holatga bilvosita bog'liq boshqa testlar bo'lishi mumkin (masalan katalog saralashi) — birinchi yozuv qo'llanganda `npm test` ko'rsatadi.
- **Qilinmagan:** laboratoriya ichki (IndexedDB) shablonlari oqimi — o'zgarmagan; katalog interfeysi; nashr yillari; `templates/approvals/` saytga chiqmaydi (`WHITELIST` da yo'q).
