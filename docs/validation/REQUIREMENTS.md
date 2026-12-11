# Talablar (REQUIREMENTS)

> **Manba (yagona, qo'lda yuritiladi).** Har bir talabning barqaror identifikatori bor (`REQ-<SOHA>-NNN`); ID qayta ishlatilmaydi va o'zgartirilmaydi. Talab ↔ kod ↔ test bog'lanishi — [`rtm.map.json`](rtm.map.json); izlanuvchanlik matritsasi [`RTM.md`](RTM.md) shu ikki fayldan `node scripts/rtm.js --write` bilan **avtomatik** yaratiladi (qo'lda tahrirlanmaydi). Bog'lanmagan talab — `npm test` xatosi (`tests/validation/rtm.test.js`).
>
> **Kelib chiqishi.** GUM … PTV, SRC, INF bo'limlari — avvalgi `docs/VALIDATION_MATRIX.md` (P01–P12) qatorlaridan ko'chirilgan (2026-11-19, P13; mazmun o'zgartirilmagan, eskirgan holat belgilari CLAUDE.md bo'yicha yangilangan). GOV — CLAUDE.md dagi majburiy qoidalar va egasi qarorlari. VAL — P13. Talab o'ylab topilmagan.
>
> **Me'yoriy asos.** ISO/IEC 17025:2017 §7.11.2 (dasturiy ta'minot validatsiyasi) — **unverified**: standart repoda yo'q (pullik). Talablardagi band havolalari `docs/references/` dagi hujjatlarga; repoda yo'q hujjat talab matnida aytilgan.
>
> **Yangi talab qo'shish:** shu faylga qator (keyingi bo'sh raqam) → `rtm.map.json` ga yozuv (kod, test, holat) → `node scripts/rtm.js --write`. Tartib — [CHANGE_CONTROL.md](CHANGE_CONTROL.md). Talablar ro'yxatini egasi tasdiqlaydi.

## GOV — Loyihaning majburiy qoidalari (CLAUDE.md, egasi qarorlari)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-GOV-001 | Hisoblash yadrosi (`src/engine/`) DOM, `window` va `localStorage` ga bog'liq bo'lmagan sof ES modullardan iborat; brauzerda ham, Node'da ham ishlaydi | CLAUDE.md — Metrologik qoidalar |
| REQ-GOV-002 | Oraliq hisoblar yaxlitlanmaydi; yaxlitlash faqat hisobot qatlamida: U ko'pi bilan 2 qiymatli raqam (0,0999 → 0,10), y — round half away from zero, U ning oxirgi xonasigacha | CLAUDE.md — egasi qarorlari; ILAC P14:09/2020 §5 |
| REQ-GOV-003 | Kalibrlanayotgan asbobning MPE si hech qachon avtomatik noaniqlik manbai bo'lmaydi | CLAUDE.md — Metrologik qoidalar |
| REQ-GOV-004 | U = 0 yoki U < CMC bo'lgan natija ogohlantirishsiz hisobotga chiqmaydi | CLAUDE.md — Metrologik qoidalar; ILAC P14:09/2020 §5.5 |
| REQ-GOV-005 | ν_eff kasr bo'lsa standart qoida `floor`; `interpolate` — ixtiyoriy sozlama; qo'llanilgan qoida hisobotda yoziladi | CLAUDE.md — egasi qarorlari; JCGM 100:2008 G.4.1 Note 1 |
| REQ-GOV-006 | 9 ta etalon Excel nuqtasi (zichlik 1 + gazoanalizator 3 + termometr 5) va 10-test (gazoanalizator 2-nuqta MC intervali) o'zgarmaydi | CLAUDE.md — Muhandislik qoidalari; Q-3 (b) |
| REQ-GOV-007 | Test misolining kutilgan qiymatlari faqat asl manbadan (hujjat bandi / sahifasi yoki Excel katagi havolasi bilan) | CLAUDE.md — Metrologik qoidalar |
| REQ-GOV-008 | Barcha foydalanuvchi matnlari i18n orqali va uch tilda (uz / ru / en) | CLAUDE.md — Muhandislik qoidalari |
| REQ-GOV-009 | `innerHTML` ga foydalanuvchi ma'lumoti escape qilinmasdan qo'yilmaydi; inline skript va `onclick` yo'q (CSP `script-src 'self'`) | CLAUDE.md — Muhandislik qoidalari; P02 |
| REQ-GOV-010 | Tashqi kutubxonalar faqat `vendor/` da, aniq versiya, litsenziya va xesh bilan; devDependency lar saytga yuklanmaydi | CLAUDE.md — Muhandislik qoidalari |
| REQ-GOV-011 | `ENGINE_VERSION` (semver) hisob natijasiga ta'sir qiladigan har qanday o'zgarishda oshiriladi; dvigatel fayllari qayd etilgan xeshga mos | CLAUDE.md — Muhandislik qoidalari |
| REQ-GOV-012 | Eski `localStorage` / saqlangan ma'lumotlar migratsiya funksiyasi orqali yangi formatga o'tkaziladi va yo'qolmaydi | CLAUDE.md — Muhandislik qoidalari |
| REQ-GOV-013 | Shaxsiy ma'lumotlar (F.I.Sh., telefon, email, STIR) yangi joyga, jumladan Firebase'ga, qo'shimcha yozilmaydi | CLAUDE.md — Muhandislik qoidalari |
| REQ-GOV-014 | Firestore qoidalari: default deny, a'zolik, super-admin custom claim | P02; docs/SECURITY_SETUP.md |

## GUM — GUM yondashuvi (JCGM 100:2008)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-GUM-001 | A tur: x̄, s(x̄) = s/√n, ν = n − 1 (§4.2.1–4.2.3) | Matritsa §1 |
| REQ-GUM-002 | A tur: oldindan aniqlangan s_p (§4.2.4) | Matritsa §1 |
| REQ-GUM-003 | A tur: ↑/↓ o'qishlar, birlashtirilgan s, ν = n − 2, histerezis | Matritsa §1 |
| REQ-GUM-004 | B tur: normal (U/k), to'g'ri burchakli, uchburchak, arksinus, rezolyutsiya d/(2√3) (§4.3.4–4.3.9, F.2.2.1) | Matritsa §1 |
| REQ-GUM-005 | B tur: formula ko'rinishidagi yarim kenglik (`0.0002 * I + 0.002`) | Matritsa §1 |
| REQ-GUM-006 | B tur: ν_i (G.4.2, Eq. G.3) | Matritsa §1 |
| REQ-GUM-007 | Formula parseri, o'zboshimcha model y = f(x) (§4.1) | Matritsa §1 |
| REQ-GUM-008 | Sezgirlik koeffitsientlari c_i = ∂f/∂x_i (§5.1.3) | Matritsa §1 |
| REQ-GUM-009 | u_c, mustaqil kirishlar (§5.1.2, Eq. 10) | Matritsa §1 |
| REQ-GUM-010 | Korrelyatsiya: juftlangan kuzatuvlardan r (§5.2.2–5.2.3, Eq. 14, 17) | Matritsa §1 |
| REQ-GUM-011 | Kovariatsiya B tur (`covB`, §5.2.2, F.1.2) | Matritsa §1 |
| REQ-GUM-012 | Welch–Satterthwaite ν_eff (G.4.1, Eq. G.2b) | Matritsa §1 |
| REQ-GUM-013 | ν_eff kasr → `floor` (G.4.1 Note 1; egasi qarori); `interpolate`, `exact` — ixtiyoriy | Matritsa §1 |
| REQ-GUM-014 | k = t_P(ν_eff) (G.3, Table G.2), P = 0,95 / 0,9545 / 0,99 / 0,9973 | Matritsa §1 |
| REQ-GUM-015 | k: ν → ∞ (normal kvantil) | Matritsa §1 |
| REQ-GUM-016 | k: katta ν — har doim t(⌊ν⌋), chegara yo'q (Q-1(a)) | Matritsa §1 |
| REQ-GUM-017 | k = 2 qat'iy (EA-4/02 §5) | Matritsa §1 |
| REQ-GUM-018 | U = k·u_c (§6.2.1) | Matritsa §1 |
| REQ-GUM-019 | Ikkinchi tartibli hadlar (§5.1.2 Note) — diagnostika, standartda o'chiq | Matritsa §1 |
| REQ-GUM-020 | Manfiy dispersiya,\|r\|> 1 → xato (C.3.6; PLAN P03 6-band) | Matritsa §1 |
| REQ-GUM-021 | Birliklar va o'lchamlik tahlili (GUM-6 §5.5 — kattaliklar hisobi; algoritm uchun manba misoli yo'q) | Matritsa §1 |
| REQ-GUM-022 | U = 0 → ogohlantirish (CLAUDE.md) | Matritsa §1 |
| REQ-GUM-023 | Regressiya / kalibrlash egri chizig'i (H.3) | Matritsa §1 |
| REQ-GUM-024 | Kragten usuli (P21): `kragten(spec, result)` — har bir kirish kattaligi o'z u(xᵢ) ga oshiriladi (faqat musbat tomonga), u(y, xᵢ) = f(… xᵢ + u(xᵢ) …) − f(x), u(y)² = Σ u(y, xᵢ)² + korrelyatsiya hadlari (E.2.7); LPU o'rnini bosmaydi — `evaluate()` natijasi o'zgarmaydi; qo'llanmasa — `kragten_unsupported` (+ sabab), `kragten_undefined_at_shift`, `negative_variance`; xulosa va yangi chegara yo'q | EURACHEM/CITAC QUAM:2012 Appendix E.2 (E.2.2, E.2.4, E.2.7), E.3.3; egasi qarori R-29 (#2) |
| REQ-GUM-025 | Kragten — solishtirish ko'rinishi (P21): Natija → Byudjet → "Kragten" segmenti (jadval, u(y) Kragten, u_c LPU, nisbiy farq, izoh); natija kartasi, KPI, muvofiqlik, MCM qarori o'zgarmaydi; hisobotda: byudjet asosnomasi — to'liq jadval, sertifikat ilovasi — bitta qator; Kragten natijasi `uc-calc/1`, xesh va QR ga kirmaydi; sonlar o'nlik ajratgich sozlamasi bo'yicha | Egasi topshirig'i P21 (2026-12-07); QUAM:2012 Appendix E.2 |
| REQ-GUM-026 | A tur usul 3 (kichik tanlama): u_A = √((n − 1)/(n − 3))·s/√n, n ≥ 4 (n ≤ 3 — `coomet_small`, 1-usul; n ≥ 10 — info `coomet_n_ge_10`); ν = ∞ (loyiha talqini — §5.6.5; egasi tasdiqladi 2026-12-09) | COOMET R/GM/32:2017 §5.3.3, formula (4); qaydnoma `docs/references/COOMET_R_GM_32_2017-NOTES.md` |
| REQ-GUM-027 | Ko'p nuqtali kalibrlash: yagona k tanlansa barcha nuqtalarda bir xil k (eng kattasi — loyiha talqini; egasi tasdiqladi 2026-12-09), U = k·u_c | COOMET R/GM/32:2017 §5.7.3 |

## RND — Yaxlitlash va hisobot (ILAC P14, GUM §7.2)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-RND-001 | U — 2 qiymatli raqam, "yuqoriga" / "odatiy" rejim; y — U razryadigacha | Matritsa §2 |

## MCM — Monte-Karlo (JCGM 101:2008)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-MCM-001 | Taqsimotlarni tarqatish, M = 10⁶ (§7) | Matritsa §3 |
| REQ-MCM-002 | Ehtimollik bo'yicha simmetrik interval (§7.7.2) | Matritsa §3 |
| REQ-MCM-003 | Eng qisqa interval (§7.7.2) | Matritsa §3 |
| REQ-MCM-004 | I uchun siljitilgan-masshtablangan t (§6.4.9) | Matritsa §3 |
| REQ-MCM-005 | Raqamli tolerans δ, GUF validatsiyasi (§7.9.2, §8) | Matritsa §3 |
| REQ-MCM-006 | Ko'p o'lchamli normal, korrelyatsiya (§6.4.8) | Matritsa §3 |
| REQ-MCM-007 | t, arksinus, egri trapetsiya kirish taqsimotlari (Table 10) | Matritsa §3 |
| REQ-MCM-008 | Kengaytirilgan Wichmann–Hill: a, b, c, d konstantalari (C.3.3.2, Table C.2 — p. 61) | Matritsa §12 |
| REQ-MCM-009 | 64 bitli shakl i_j = (a_j·i_j) mod d_j (C.3.3.3) = Table C.2 dagi 32 bitli shakl; ko'paytma < 2⁵³ | Matritsa §12 |
| REQ-MCM-010 | Generator sifati (C.3.2.1 a) | Matritsa §12 |
| REQ-MCM-011 | Bir xil urug' → har qanday kompyuterda bir xil natija (C.3.2.1 c) | Matritsa §12 |
| REQ-MCM-012 | Box–Muller (C.4, Table C.3 — p. 62) | Matritsa §12 |
| REQ-MCM-013 | t-taqsimot (C.6, Table C.5 — p. 63) | Matritsa §12 |
| REQ-MCM-014 | To'g'ri burchakli (§6.4.2), uchburchak (§6.4.5), arksinus (§6.4.6), eksponensial (§6.4.10) — E, V va tanlash formulasi | Matritsa §12 |
| REQ-MCM-015 | Trapetsiya (§6.4.4: E, V, Eq. 7) | Matritsa §12 |
| REQ-MCM-016 | Egri trapetsiya (§6.4.3, Eq. 3–4; misol 10,0 V ± 0,1 V, d = 0,05 → u = 0,060 V — p. 21) | Matritsa §12 |
| REQ-MCM-017 | Log-normal | Matritsa §12 |
| REQ-MCM-018 | Ko'p o'lchovli Gauss, Cholesky (C.5, Table C.4; misol C.5.3 — p. 63) | Matritsa §12 |
| REQ-MCM-019 | δ = ½·10^l (§7.9.2, Examples 1–3 — p. 31) | Matritsa §12 |
| REQ-MCM-020 | Intervallar: q, r (§7.7.2 — p. 30) | Matritsa §12 |
| REQ-MCM-021 | Adaptiv protsedura (§7.9.4 — p. 32): M = max(J, 10⁴), 2s ≤ δ | Matritsa §12 |
| REQ-MCM-022 | GUM tekshiruvi (§8.1.3): Table 2 — Yes; Table 4 — No (d = 2,8 / 2,9); Table 6 GUF1 — No (d_low 0,045 1, d_high 0,043 0) | Matritsa §12 |
| REQ-MCM-023 | §9.4 solishtirish yo'qotishi: Table 8 (r = 0), Table 9 (r = 0,9) — 6 holat, M = 10⁶ | Matritsa §12 |
| REQ-MCM-024 | §9.5 KMD: Table 11 MCM — 838 nm, 36 nm, [745, 932] nm (99 %) | Matritsa §12 |
| REQ-MCM-025 | Nochiziqli model Y = X², x̄ = 0 — LPU rad etiladi | Matritsa §12 |
| REQ-MCM-026 | Normal bo'lmagan korrelyatsiya → natija yo'q + M2; `invalid_covariance` | Matritsa §12 |
| REQ-MCM-027 | Eski generator bilan 2.5.0 natijasini takrorlash | Matritsa §12 |
| REQ-MCM-028 | 10-test: gazoanalizator 2-nuqta (qo'llanma 9.1-jadval) | Matritsa §12 |
| REQ-MCM-029 | ν ≤ 2: u(y) aniqlanmagan, mezon faqat interval uchlari (§6.4.9.4, §7.6 Note 2; egasi qarori Q-5) | Matritsa §12 |
| REQ-MCM-030 | GUM tekshiruvida MCM toleransi δ/5 (§8.2; egasi qarori Q-8); erishilgan tolerans hisobotda; δ ga tushirish belgilanadi | Matritsa §12 |
| REQ-MCM-031 | Shablon sxemasida yangi taqsimotlar (trap, ctrap, exp, lognorm) | Matritsa §12 |
| REQ-MCM-032 | Web Worker, progress, bekor qilish; worker'siz bo'laklab (R-16) | Matritsa §12 |
| REQ-MCM-033 | LPU natijalari o'zgarmagan | Matritsa §12 |
| REQ-MCM-034 | MCM gistogrammasi (opt-in `histogram: true`; JCGM 101:2008 §7.5.2): 100 teng katak, soha — 0,05 %–99,95 % kvantillar (ko'rsatish parametri — loyiha qarori, egasi tasdiqlagan 2026-12-01), `under` / `over` alohida; opsiya qolgan natijani bit darajasida o'zgartirmaydi; `uc-calc/1` ga kirmaydi | P16b |

## MVR — Ko'p o'zgaruvchili va oshkormas modellar (JCGM 102:2011; P07, P07b)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-MVR-001 | U_y = C_x·U_x·C_xᵀ (§6.2.1.3, Eq. (3)); §6.2.2 Example 1 | Matritsa §13 |
| REQ-MVR-002 | Ellipsoid k_p (§6.5.3, Table 1 — 20 qiymat), to'g'ri burchakli k_q (§6.5.4, Table 2) | Matritsa §13 |
| REQ-MVR-003 | Ikki o'lchovli soha, yuzlar (§6.5.2.3 Example 1–2, 21-bet) | Matritsa §13 |
| REQ-MVR-004 | MCM ellipsoidi (§7.7.2, Cholesky misoli), to'g'ri burchakli (§7.7.3) | Matritsa §13 |
| REQ-MVR-005 | §9.2.2–9.2.4 (Table 3–5): GUF, MCM, adaptiv MCM (§7.8), §8 xulosasi | Matritsa §13 |
| REQ-MVR-006 | §9.3 (Table 6–7), GUF qatorlari, 6 holat | Matritsa §13 |
| REQ-MVR-007 | §9.4 (Table 11): GUF va MCM (ko'p o'lchovli t, ν = 3) | Matritsa §13 |
| REQ-MVR-008 | JCGM 100 H.2 vektor sifatida (r(R,X) = −0,588; r(R,Z) = −0,485; r(X,Z) = 0,993) | Matritsa §13 |
| REQ-MVR-009 | Ko'p o'lchovli t (§5.3.2): o'rtacha, kovariatsiya ν/(ν − 2)·S/n, marginal t-kvantil; n ≤ N → `mc_t_dof` | Matritsa §13 |
| REQ-MVR-010 | Adaptiv M: §9.2.3 — 0,27·10⁶ (manba 0,35–0,45·10⁶), §9.2.4 — 1,52·10⁶ (manba 1,49–1,85·10⁶) | Matritsa §13 |
| REQ-MVR-011 | U_x musbat aniqlanmagan → `invalid_covariance` | Matritsa §13 |
| REQ-MVR-012 | m = 1: 2.6.0 bilan bit darajasida bir xil | Matritsa §13 |
| REQ-MVR-013 | `uc-calc/1` vektor natija: eksport → import → qayta hisob | Matritsa §13 |
| REQ-MVR-014 | Hisobot: chiqishlar jadvali, korrelyatsiya matritsasi, qamrov sohasi, ellips SVG; uch til | Matritsa §13 |
| REQ-MVR-015 | Linter MV1 | Matritsa §13 |
| REQ-MVR-016 | Shablon `outputs`, MV-01 | Matritsa §13 |
| REQ-MVR-017 | **P07b:** oshkor bo'lmagan model — Nyuton (§6.3.1.2), C_y / C_x, U_y (Eq. (8)); §9.5.2 (p. 56): θ̂ = 20,0232; u = 0,0045; c_y = 0,389; C_x | Matritsa §13 |
| REQ-MVR-018 | §9.5.3 (Table 15, 16 — p. 57): 10 baho, 10 noaniqlik, 45 korrelyatsiya | Matritsa §13 |
| REQ-MVR-019 | §6.3.2 Example 1 (bosim tarozisi), Example 2 (reflektometr) | Matritsa §13 |
| REQ-MVR-020 | C_y singular → `implicit_singular` (§6.3.1.3 Note 1); yaqinlashmasa → `implicit_no_convergence` | Matritsa §13 |
| REQ-MVR-021 | `atan2` (§9.3.1.1): qiymat, simvolik hosila, o'lchamlik | Matritsa §13 |
| REQ-MVR-022 | §9.3 MCM qatorlari (Table 6, 7 — p. 44–45), 6 holat × 5 qiymat | Matritsa §13 |
| REQ-MVR-023 | Eng kichik qamrov sohasi (§7.7.4 a–g), m = 2; misol (p. 31): yuz 9,4; 950 074 nuqta | Matritsa §13 |
| REQ-MVR-024 | Shablon muharririda `outputs`: qo'shish / tahrirlash / o'chirish / tekshiruv / qulf | Matritsa §13 |
| REQ-MVR-025 | `uc-calc/1` da `implicit`: eksport → import → qayta hisob | Matritsa §13 |
| REQ-MVR-026 | U_y — Annex B (B.1 a–j, p. 61); §6.3.1.5 (p. 18): (10) + (9) "not recommended" | Matritsa §13 |
| REQ-MVR-027 | U_x singular → LU yo'li + info `implicit_lu_fallback` (MV2) | Matritsa §13 |
| REQ-MVR-028 | Nyutondan keyin qoldiq tekshiruvi → `implicit_no_convergence` (`residual`) | Matritsa §13 |
| REQ-MVR-029 | cond₁(C_y) natijada va hisobotda | Matritsa §13 |
| REQ-MVR-030 | Shablonda `implicit`; standart y⁽⁰⁾, foydalanuvchi qiymati ustun, yo'q bo'lsa xato | Matritsa §13 |
| REQ-MVR-031 | Ko'p chiqish + ko'p nuqta: yagona k yo'q; U_j — o'z k_j bilan; birgalikda — faqat k_p (§6.5) | Matritsa §13 |
| REQ-MVR-032 | Mavjud natijalar o'zgarmagan (P07b) | Matritsa §13 |
| REQ-MVR-033 | Oshkormas model uchun MCM; eng kichik soha m > 2; nuqtalar orasidagi birgalikdagi soha | Matritsa §13 |
| REQ-MVR-034 | Ko'p chiqishli hisobda chiqishga xos sozlamalar interfeysi: sozlamalar formasida chiqish tanlovi; maydon tanlangan chiqishning `outputs[j].settings` iga yoziladi (yagona mexanizm — `settingsPatch`); bitta chiqishli hisobda forma va holat avvalgidek; qaror qoidasi tasdig'i va muvofiqlik bloki — har chiqish uchun alohida | P27a topshirig'i §1.1 |
| REQ-MVR-035 | CMC jadvali chiqishga xos (`cmcRows`, `cmcX`, `cmcRow` — `OUTPUT_SETTINGS`; egasi qarori Q-27a, ILAC P14:09/2020 §5.5): `results[j].cmcCheck`; `below_cmc` chiqish nomi bilan; umumiy sozlamada qolsa — MV3 error; mavjud vektor misollarda MV3 / `below_cmc` yo'q | P27a topshirig'i §1.2 |
| REQ-MVR-036 | Oshkormas model uchun Monte-Karlo: har sinovda kirishlar mavjud generatorlar bilan, tenglama LPU dagi yechuvchi bilan (o'sha tolerans / iteratsiya chegarasi; boshlang'ich nuqta — LPU bahosi, Q-27e); bitta noma'lum — skalyar, bir nechta — vektor MCM tuzilmasi; oshkor yozuv bilan bir xil urug' va M da Nyuton toleransida bir xil natija; LPU natijasi bit darajasida o'zgarmagan | P27b topshirig'i §1.1, §1.3, §5; JCGM 101:2008 §5.1, §7; JCGM 102:2011 §7.4 (alohida band — tekshirilmagan) |
| REQ-MVR-037 | Oshkormas MCM da yaqinlashmagan sinov: natija berilmaydi — xato `implicit_mc_nonconvergence` + `{ failed, M }`; sinovlar jimgina tashlab yuborilmaydi; hisobot "QORALAMA" (sabab `mcm`); xato matni uch tilda | P27b topshirig'i §1.2; egasi qarori Q-27d (a) — tavsiya etilgan variant |
| REQ-MVR-038 | Bir nechta noma'lumli oshkormas hisobda chiqishga xos sozlamalar: sozlamalar formasida chiqish tanlovi (noma'lumlar); yozish faqat `settingsPatch` / `settingsView` orqali `implicit.unknowns[j].settings` ga; natija va hisobotda har chiqishning muvofiqlik bloki va CMC tekshiruvi; MV3 oshkormas modelda ham; bitta noma'lumli hisobda forma va holat avvalgidek | P27b topshirig'i §2 |

## REG — Regressiya va kalibrlash egri chiziqlari (P08)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-REG-001 | To'g'ri chiziq, OLS: y1, y2, s(y1), s(y2), r(y1, y2), s (JCGM 100:2008 H.3.2 Eq. H.13a–g; H.3.3) | Matritsa §7 |
| REQ-REG-002 | Bashorat qilingan tuzatmalar va qoldiqlar (Table H.6, 4- va 5-ustunlar, 22 qiymat) | Matritsa §7 |
| REQ-REG-003 | To'g'ri bashorat u_c[b(t)], ν = n − 2 (H.3.4 Eq. H.15): b(30 °C) = −0,1494, u_c = 0,0041 | Matritsa §7 |
| REQ-REG-004 | Korrelyatsiyani yo'qotish, t0 = t̄ (H.3.5 Eq. H.16–H.17): y1′ = −0,1625(11) | Matritsa §7 |
| REQ-REG-005 | Chiziqli kalibrlash B1, B0, S (QUAM:2012 A5, Table A5.2) | Matritsa §7 |
| REQ-REG-006 | Teskari bashorat u(c₀) (QUAM A5; E.4 Eq. E3.3, E3.5): u(c₀) = 0,018 mg/L | Matritsa §7 |
| REQ-REG-007 | WLS (QUAM Eq. E3.4) | Matritsa §7 |
| REQ-REG-008 | Polinom 2-, 3-daraja (ISO/TS 28038 — pullik) | Matritsa §7 |
| REQ-REG-009 | GLS, y_i kovariatsiyasi (ISO 28037:2026 8-band — misolsiz; Aitken 1935) | Matritsa §7 |
| REQ-REG-010 | WTLS avvalgi yaqinlashuvi, u(x_i) va u(y_i) (York et al. 2004; ISO 28037:2026 Annex G.2) — `uncertaintyMethod` yo'q hisoblar; GUM ga mos usul — REQ-REG-020 | Matritsa §7 |
| REQ-REG-011 | Model yaroqliligi: χ² testi, P = 0,95 | Matritsa §7 |
| REQ-REG-012 | Chekka holatlar: aniq xato kodi | Matritsa §7 |
| REQ-REG-013 | "U — diapazon" (ILAC P14:09/2020) | Matritsa §7 |
| REQ-REG-014 | Bir o'lchamli GUM natijalari o'zgarmagan | Matritsa §7 |
| REQ-REG-015 | REGRESSION shabloni | Matritsa §7 |
| REQ-REG-016 | ISO 28037:2026 E.2.2 (6-band, WLS; 10.2 — teskari baholash): a = −0,00755, b = 1,01228, u(a, b) = −5,51·10⁻⁷, χ²_obs = 2,581; x₀ = 3,4650, u(x₀) = 0,0056 N·m | P23 topshirig'i §4 (A9) |
| REQ-REG-017 | ISO 28037:2026 E.3.2 (7-band; 10.3 — to'g'ri baholash, u(x₀) bilan): a = −3,4964, b = 244,4391, χ²_obs = 2,839; y₀ = 236,05, u(y₀) = 1,4 pmol/mol (kovariatsiyasiz — kamida 10 marta katta) | P23 topshirig'i §4 (A9) |
| REQ-REG-018 | x₀ ± U / y₀ ± U (`evaluation`): teskari baholash (ISO 28037:2026 §10.2, Formula (9)–(10)) va to'g'ri baholash (§10.3, Formula (10)–(11)); kovariatsiya har doim kiradi; byudjet; OLS da u(y₀) = s_{y/x}/√p ≡ QUAM:2012 E.4 (bit darajasida); ν — guruhlangan Welch–Satterthwaite (JCGM 100:2008 G.4.1), karta va jadval bitta funksiyadan (egasi qarori 2026-11-29) | P23b topshirig'i §1 |
| REQ-REG-019 | `chi2_failed` (§10.2 NOTE 4), `x0_extrapolation` (loyiha qoidasi), `b_zero` (§10.2 NOTE 3 — aniq xato) | P23b topshirig'i §1.5 |
| REQ-REG-020 | x–y regressiya, GUM ga mos kovariatsiya (`uncertaintyMethod: 'gum-consistent'`; ISO 28037:2026 §7.2.1, Annex F): E.3.2 — u(a) = 11,7272; u(b) = 12,1996; u(a, b) = −142,8465; r = −0,9985; maydon yo'q ≡ `'ts2010-approx'` (avvalgi natija o'zgarmagan); `ill_conditioned` | P23b topshirig'i §2 |
| REQ-REG-021 | Regressiya ekrani va hisoboti: natija kartasi x₀ = (… ± U) (k, P, ν), rejim tanlovi, kovariatsiya usuli; eski saqlangan hisobda bo'lim bo'sh, xato yo'q; uch tilda | P23b topshirig'i §1.6–1.8 |
| REQ-REG-022 | Regressiyadan x₀ ± u(x₀) ni GUM kirishiga uzatish — NUSXA (egasi qarori Q-27c; faqat teskari baholash): qiymat = x₀, B tur manbasi normal, k = 1, yarim kenglik = u(x₀), ν = `evaluation.nu`; `typeB[].regression` nusxa yozuvi (shaxsiy ma'lumotsiz); x₀ va u(x₀) bit darajasida (QUAM:2012 A5 egri chizig'i); qo'lda o'zgartirilsa bog'lanish uziladi; `uc-calc/1` nusxani saqlaydi | P27a topshirig'i §2.1, §2.4 |
| REQ-REG-023 | Bitta egri chiziqdan olingan ikki x₀ ning kovariatsiyasi (`x0Covariance`; egasi qarori Q-27b — taklif qilinadi, foydalanuvchi tasdiqlaydi; loyiha hosilasi — unverified): mustaqil qo'lda hisob va Monte-Karlo tekshiruvi | P27a topshirig'i §2.3 |
| REQ-REG-024 | `x0Covariance` tekshiruvlari: u(x₀) = 0 → xato `x0_link_zero_u` ("r = 0" berilmaydi); \|r\| > 1 + ε (`X0_R_EPS`) → xato `invalid_covariance` (kesilmaydi); taklif oynasida xato matni, korrelyatsiya taklif qilinmaydi | P27b topshirig'i §3.1; JCGM 100:2008 §5.2.2 Eq. (14) |
| REQ-REG-025 | ISO 28037:2026 9-band: `covX` / `covY` (to'liq V_x, V_y) — GGMR (§9.2.1.1, §9.2.1.2, §9.3); faqat WTLS + `gum-consistent`; musbat aniqlanmagan V — xato `regression_bad_covariance` (tuzatilmaydi); matritsasiz hisob o'zgarmaydi | ISO 28037:2026 §9, E.5.2 |

## TDN — Top-down va empirik kattaliklar (P09)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-TDN-001 | u(R_w) nazorat kartasi chegaralaridan: chegara / 2 (Nordtest TR 537 ed. 4 §3.2, p. 10; §5.1, p. 15) | Matritsa §8 |
| REQ-TDN-002 | u(bias) = √(RMS_bias² + u(C_ref)²), PT: u(C_ref,i) = s_R,i/√n_Lab,i (§6.2, p. 21; Appendix 4, p. 40) | Matritsa §8 |
| REQ-TDN-003 | u_c = √(u(R_w)² + u(bias)²), U = 2·u_c (§3.2, 5–6-qadam, p. 10) | Matritsa §8 |
| REQ-TDN-004 | Dublikatlar: s = √(Σd²/(2n)), mutlaq (Appendix 5 chap ustun, p. 41; Appendix 6, p. 42) | Matritsa §8 |
| REQ-TDN-005 | Dublikatlar, nisbiy: har bir juftlik o'z o'rtachasiga nisbatan (Appendix 5 o'ng ustun; Table 1, p. 13) | Matritsa §8 |
| REQ-TDN-006 | Dublikatlar, nisbiy: pooled s / umumiy o'rtacha (§5.3, pp. 17–18) | Matritsa §8 |
| REQ-TDN-007 | u(R_w) = √(s_Rw² + s_r²) (§5, p. 15; §5.3, pp. 17–18) | Matritsa §8 |
| REQ-TDN-008 | Nazorat namunasi qatori: s, CV (§5.2, p. 16) | Matritsa §8 |
| REQ-TDN-009 | Bitta CRM: √(bias² + (s_bias/√n)² + u(C_ref)²); bir nechta CRM: RMS (§6, p. 19; §6.1, p. 20) | Matritsa §8 |
| REQ-TDN-010 | Recovery: RMS_bias, u(C_recovery) = √(u(conc)² + u(vol)²) (§6.3, p. 23) | Matritsa §8 |
| REQ-TDN-011 | Robust s × 1,25; PT provayderi U bersa U/2 (§6.2, pp. 21–22) | Matritsa §8 |
| REQ-TDN-012 | QUAM recovery: u(Rec) = s/√n, t = \|1 − Rec\|/u(Rec), t_crit(n − 1; 95 %) (QUAM:2012 A4, p. 66) | Matritsa §8 |
| REQ-TDN-013 | Tuzatilgan bias: hissa u(Rec)/Rec, natija y/Rec; u_c/P = 0,34 (Table A4.4, A4.5, p. 68) | Matritsa §8 |
| REQ-TDN-014 | Tuzatilmagan bias: hissa u(R_m); ahamiyatli bo'lsa ogohlantirish (§7.7.9, p. 20; §7.16.2, p. 25) | Matritsa §8 |
| REQ-TDN-015 | s_R asosida: u_c = s_R (+ qamralmagan omillar) (QUAM §7.6.3, p. 18; A6 Table A6.4–A6.5, p. 86; Nordtest §7, pp. 24–25) | Matritsa §8 |
| REQ-TDN-016 | Rejim parametri hissasi = sezgirlik × u(parametr) (QUAM Table A6.3, Note 4, p. 85) | Matritsa §8 |
| REQ-TDN-017 | Empirik kattalik: usul bias'i 0 (QUAM §7.9.2, p. 21) | Matritsa §8 |
| REQ-TDN-018 | u(x) = √(s₀² + (x·s₁)²); s₀ = √c, s₁ = √m (QUAM E.5.2.1 Eq. [1], p. 117; E.5.5.2, p. 119) | Matritsa §8 |
| REQ-TDN-019 | Avvalgi yo'l (`standard` yo'q): laboratoriya s_r tekshiruvi (χ²; ISO 21748:2017 §7.3 bilan solishtirilmagan), s_R′, u(δ̂) (Formula (15), u(μ̂) = 0) | Matritsa §8 |
| REQ-TDN-020 | **X11** — ikki marta hisoblash | Matritsa §8 |
| REQ-TDN-021 | **X12** — empirik kattalikda bias; "tayanch qiymat qaysi usul bilan olingan" savoli majburiy (egasi qarori 2026-11-17; QUAM §7.9.2–7.9.3) | Matritsa §8 |
| REQ-TDN-022 | X11 chop etilgan hisobotda ham chiqadi, yashirib bo'lmaydi (egasi qarori) | Matritsa §8 |
| REQ-TDN-023 | ν_eff (JCGM 100:2008 G.4.1 Eq. G.2b) ko'rsatiladi; ν_eff < 30 → t_P(⌊ν_eff⌋) taklifi; k = 2 o'zgarmaydi; hisobotda "k = 2, P ≈ 95 %" (egasi qarori; Nordtest §3.2) | Matritsa §8 |
| REQ-TDN-024 | Nisbiy va mutlaq aralashmasi → xato | Matritsa §8 |
| REQ-TDN-025 | Hisobot: y, U, nisbiy U %, k, yondashuv nomi (ISO/IEC 17025:2017 §7.8.3.1 c)) | Matritsa §8 |
| REQ-TDN-026 | U = 0 ogohlantirishsiz chiqmaydi | Matritsa §8 |
| REQ-TDN-027 | GUM va regressiya natijalari o'zgarmagan | Matritsa §8 |
| REQ-TDN-028 | Mutatsiyaga sezgirlik (P09) | Matritsa §8 |
| REQ-TDN-029 | TOP_DOWN shablonlari | Matritsa §8 |
| REQ-TDN-030 | Standart tanlovi `standard`: `ISO 11352:2025` \| `NT TR 537 ed.4` (NORDTEST), `ISO 21748:2017` (REPRODUCIBILITY); maydon yo'q (eski hisob) — avvalgi natija bit darajasida; hisobotda qo'llangan standart va formula raqamlari | P23 topshirig'i §2.1 |
| REQ-TDN-031 | ISO 11352:2025 C.1 — bitta CRM: u_b = √(b² + (s_b/√n_M)² + u(C_ref)²) (§8.3.2, Formula (6)); u_b,rel = 6,89 %, u_c,rel = 8,64 %, U_rel = 17,28 % | P23 topshirig'i §2 (A4) |
| REQ-TDN-032 | ISO 11352:2025 C.2 — PT: u(C_ref,i) = 1,25·s_R,i/√n_p,i (§8.3.3, Formula (8)), o'rtacha (Formula (9)), u_b = √(D_rms² + u(C_ref)²) (Formula (10)); u_b,rel = 5,78 %, U_rel = 14,5 %; NT rejimida 5,72 % | P23 topshirig'i §2 (A1, A2) |
| REQ-TDN-033 | ISO 11352:2025 minimal ma'lumot: `rw_n_lt_20` (§8.2; "dastlabki baho" — info), `crm_runs_lt_6` (§8.3.2), `pt_samples_lt_6` (§8.3.3) | P23 topshirig'i §2.4 (A5) |
| REQ-TDN-034 | ISO 21748:2017: u²(y) = s_L² + s_r²/n_r + u²(δ̂)·[biasCorrected] + Σc_i²u²(x_i) (§10, Formula (14); 11-band, Table 1); misol C.1: u = s_R = 0,28 g/km, U = 0,56 g/km; s_R < s_r → `invalid_precision` | P23 topshirig'i §3 (A7) |
| REQ-TDN-035 | ISO 21748:2017: u(δ̂) = √[(s_R² − (1 − 1/n)·s_r²)/p + u²(μ̂)] (§10, Formula (15)); p — laboratoriyalar, n — tadqiqotdagi takrorlar | P23 topshirig'i §3 (A6) |
| REQ-TDN-036 | ISO 11352:2025 §8.2.1 — nazorat kartasi turi bo'yicha u(R_w) hissasi: o'rtacha karta s = chegara / 3, oraliq karta / 3,69, qabul kartasi / √3 (`chart`; faqat ISO 11352 rejimida; `chart` + `sigmas` — xato) | P27c |
| REQ-TDN-037 | ISO 11352:2025 §8.3.4, Formula (11)–(12) — recovery: u_b = √(b_RMS² + u_add²); misollar C.4 (U = 24,90 %) va C.5 (D-26 — manba oraliq qiymatlarni yaxlitlagan); 6 tadan kam recovery — `recovery_n_lt_6` (warning, egasi qarori 2026-12-09) | P27c |
| REQ-TDN-038 | ISO 11352:2025 Annex A — o'tish nuqtasi c_T = abs / rel (A.1–A.3, A.7), faqat ma'lumot (u_c / U o'zgarmaydi), dastlabki / yakuniy belgisi; (A.4), (A.5) — konsentratsiyadagi s; misollar A.3.1–A.3.3 | P27c |

## SPM — Maxsus rejimlar (P10)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-SPM-001 | Klassik ichma-ich ANOVA: kvadratlar yig'indisi, s_between, s_samp, s_anal, % dispersiya (UfS:2019 Figure A1.2, p. 41) | Matritsa §9 |
| REQ-SPM-002 | Klassik ANOVA, U′ va ᶠU = exp(2·s_G) (UfS Figure A2.2, p. 48; Table A2.3, p. 49; Eq. 4, 5) | Matritsa §9 |
| REQ-SPM-003 | Robust ANOVA: o'rtacha, s_between, s_samp, s_anal, s_meas, % dispersiya, U′ (UfS Figure A1.2, A2.2) | Matritsa §9 |
| REQ-SPM-004 | s_meas² = s_samp² + s_anal²; U′ = 2·100·s_meas/x̄ (UfS Eq. 1–2, 4): A1 — 360,55 mg/kg; 16,4 % | Matritsa §9 |
| REQ-SPM-005 | Manfiy dispersiya bahosi → 0 va ogohlantirish | Matritsa §9 |
| REQ-SPM-006 | Muvozanatsiz dizayn, kam ob'ekt, log uchun musbat bo'lmagan qiymat → aniq xato / ogohlantirish | Matritsa §9 |
| REQ-SPM-007 | SS, SP, FP, FN ulushlari; LR(+), LR(−) (AQA:2021 §3.2, §4.2) | Matritsa §9 |
| REQ-SPM-008 | Wilson score 95 % CI (AQA §4.4 Eq. 8–11): [96,3; 100], [91,6; 99,0]; 400/400 → 99 %; 5/5 → 57 % | Matritsa §9 |
| REQ-SPM-009 | Posterior ehtimol PP (AQA §4.3 Eq. 6; Table E3.1): 0,963; 0,988; 0,963 | Matritsa §9 |
| REQ-SPM-010 | Clopper–Pearson (aniq binomial; loyiha qo'shimchasi — laboratoriya sozlamasi): 7/20, 97/100, 100/100, 0/50, 3/100, 45/60 (P = 0,95), 7/20 (P = 0,99) | Matritsa §9 |
| REQ-SPM-011 | Interval usuli tanlovi (egasi qarori 2026-11-18): standart Wilson; `ciMethod: 'clopper_pearson'`; bosma hisobotda faqat tanlangani, usul nomi va P | Matritsa §9 |
| REQ-SPM-012 | Mikrobiologiya: u_Poisson = 0,4343/√ΣC; u_tech dublikatlarning log₁₀ farqlaridan; interval [10^(y−U); 10^(y+U)] (ISO 19036 — pullik) | Matritsa §9 |
| REQ-SPM-013 | Tibbiy laboratoriya (M9): u = √(u_cal² + u_Rw² [+ u_bias²]) IQC darajalari bo'yicha — ISO/TS 20914:2019 A.2.2 (Table A.1), A.2.4 Rule 1; etalon G1, G3 | Matritsa §9 |
| REQ-SPM-014 | BETA modul (mikrobiologiya): har doim `*_unverified` ogohlantirishi, hisobotda (bosmada ham) "BETA"; shablon APPROVED bo'la olmaydi. Tibbiy laboratoriya (P18 dan) BETA emas | Matritsa §9 |
| REQ-SPM-015 | Hisobotda qo'llanilgan yondashuv va cheklovlar yozilgan (uch tilda) | Matritsa §9 |
| REQ-SPM-016 | "Maxsus rejimlar" oynasi: Excel'dan qo'yish, o'nlik vergul, bo'sh maydon ≠ 0, escape (XSS), CSP | Matritsa §9 |
| REQ-SPM-017 | Mavjud natijalar o'zgarmagan | Matritsa §9 |
| REQ-SPM-018 | Mutatsiyaga sezgirlik (P10) | Matritsa §9 |
| REQ-SPM-019 | M9: daraja qo'llanish oralig'i — natija tushgan oraliqdagi daraja; kesishish / bo'shliq — xato; oraliq yo'q — eng yaqin o'rtacha + ogohlantirish (ISO/TS 20914:2019 A.2.3, A.3.2, C.6.2; G2, G10) | P18 |
| REQ-SPM-020 | M9: aniqlik turi — takrorlanuvchanlik (u_r) da `medical_no_calibrator` yo'q, §6.3 ogohlantirishi bor (ISO/TS 20914:2019 §6.3, A.2.3; G2) | P18 |
| REQ-SPM-021 | M9: lotlar bo'yicha pooled u_Rw (A.3.1, formula A.8; G4, G5), bir xil tizimlar (A.4; G6), davrlar bo'yicha u(y) pooling (A.7; G7) | P18 |
| REQ-SPM-022 | M9: u_bias CRM dan — SD_mean, u_bias, ahamiyatlilik \|bias\| > 2·u_bias, tuzatish qo'llanganda yig'indiga qo'shish (ISO/TS 20914:2019 C.5, C.6; G8, G9, G10) | P18 |
| REQ-SPM-023 | M9: log₁₀ o'lchanuvchi — U mutlaq, qayta o'tkazilgan interval asimmetrik (A.10; G11); ruxsat etilgan maksimal noaniqlik bilan yaroqlilik bahosi (§5.2; G11) | P18 |
| REQ-SPM-024 | M9: manba misolisiz qismlar — proporsional bias tuzatishi (C.5.4), erkinlik darajalari bo'yicha vaznli pooling (A.3.1), sanoq u = √count (§6.10), `allowable` ning boshqa turlari: natijada `medical_no_source_example` | P18 |
| REQ-SPM-025 | M9: U ni yaxlitlash — standart half_up (ISO/TS 20914 §5.4 Option B; egasi qarori 23.11.2026), `up` — sozlama; usul hisobotda yoziladi; boshqa rejimlar yaxlitlashi o'zgarmagan | P18 |
| REQ-SPM-026 | M9 hisoboti va shakli: A.1 shaklidagi jadval, "Laboratoriya foydalanuvchisi uchun ma'lumot" (§5.6), bias ± U_bias va tuzatish turi, §6.3 ogohlantirishi; shakl maydonlari uch tilda; shablon SP-04 — G1 orqali "manba bilan mos" | P18 |
| REQ-SPM-027 | M8 (P19): `standard: 'ISO 19036:2019'` — texnik noaniqlik (§5.2.2.3.2 Formula (1), Annex A (A.1), Annex D), matritsa (§6), Puasson (§7.2), tasdiqlash (§7.3 Formula (3)), MPN (Annex C), §8.1.2 NOTE, §8.1.3, U = 2·u_c (§8.2), LOQ dan past natija (§9.2); ishlangan misollar bilan (D-27 — todo) | P19 |
| REQ-SPM-028 | M8 (P19): standartsiz (P19 gacha saqlangan) hisob — avvalgi BETA yo'l bit darajasida o'zgarmagan; noma'lum standart — xato; BETA belgisi faqat shu yo'lda | P19 |
| REQ-SPM-029 | M8 (P19): interfeys va hisobot — standart tanlovi, usul turi, s_R asosi, "< x_LOQ", e'tiborsiz hissalar, yaxlitlash bayonoti (§9.1; half_up, `up` — sozlama); matnlar uch tilda | P19 |

## LNT — Metrologik linter, asoslangan qabul (P05a)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-LNT-001 | Kalibrlanayotgan asbob MPE si byudjetda bo'lmasligi (JCGM 100:2008 3.4.5, F.2.4.2; CLAUDE.md) | Matritsa §10 |
| REQ-LNT-002 | Noaniqlik nol bo'la olmaydi (JCGM 100:2008 3.3.1, F.2.2.1) | Matritsa §10 |
| REQ-LNT-003 | U ≥ CMC (ILAC P14:09/2020 §5.5) | Matritsa §10 |
| REQ-LNT-004 | Sertifikat U / k (4.3.3); ikki marta hisoblamaslik (4.3.10); korrelyatsiya (5.2.2–5.2.5); rezolyutsiya δ/(2√3) (F.2.2.1) | Matritsa §10 |
| REQ-LNT-005 | Birliklar (JCGM 100 5.1.3; GUM-6 §5.5 — qaydnoma) | Matritsa §10 |
| REQ-LNT-006 | k = 2 ning ishonchliligi (EA-4/02 M:2022 §5.1–5.5; JCGM 100 G.6.6) | Matritsa §10 |
| REQ-LNT-007 | U ≤ 2 qiymatli raqam, y — U xonasigacha (JCGM 100 7.2.6) | Matritsa §10 |
| REQ-LNT-008 | Etalon drifti (EA-4/02 M:2022 App. C, S2.4) | Matritsa §10 |
| REQ-LNT-009 | X11, X12 (Nordtest TR 537 §3.2; QUAM:2012 §7.9) — R-20 qarorlari saqlangan | Matritsa §10 |
| REQ-LNT-010 | Ulush > 90 %; n < 3; ν ≤ 0; Grubbs (ISO 5725-2 — repoda yo'q) | Matritsa §10 |
| REQ-LNT-011 | Modul ogohlantirishlari `result.findings` da, kodlar o'zgarmagan | Matritsa §10 |
| REQ-LNT-012 | 9 ta etalon nuqtada `error` yo'q | Matritsa §10 |
| REQ-LNT-013 | Model turi; muvofiqlik \|y\| ni xato deb faraz qilmaydi (RISKS R-07; ISO/IEC 17025 §7.8.6, JCGM 106 — repoda yo'q) | Matritsa §10 |
| REQ-LNT-014 | Asoslangan qabul: izoh ≥ 10 belgi; audit zanjiri (rol, vaqt, topilma id, izoh) — ISO/IEC 17025 §7.5, §7.11.3 | Matritsa §10 |
| REQ-LNT-015 | Barcha topilmalar bosma hisobotda; "RASMIY EMAS"; U = 0 / U < CMC belgisi yoki bloklash; ν qoidasi, MC seed va M, BETA (RISKS R-05) | Matritsa §10 |
| REQ-LNT-016 | Matnlar uch tilda; i18n'dan tashqari matn yo'q (RISKS R-13) | Matritsa §10 |
| REQ-LNT-017 | Mavjud natijalar o'zgarmagan | Matritsa §10 |
| REQ-LNT-018 | RG1 `regression_double_count` (warning; regressiyadan olingan kirishda A tur kuzatuvlari yoki takrorlanuvchanlik manbasi; hissa olib tashlanmaydi), RG2 `regression_shared_curve` (warning) / `regression_corr_unverified` (info) — ijobiy va salbiy holat; uch tilda | P27a topshirig'i §2.2, §2.3 |
| REQ-LNT-019 | A5 `welch_correlated_inputs` (info): ν_eff chekli va kirishlar korrelyatsiyalangan (korrelyatsiya hadi ≠ 0); ν_eff va k o'zgarmaydi; umumlashtirilgan formula kiritilmagan ("tekshirilmagan") | P27b topshirig'i §3.2; JCGM 100:2008 G.4.1 |

## RIO — Import / eksport, hisobot shakllari, qaror qoidasi (P05b)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-RIO-001 | Muvofiqlik ehtimoli p_c, normal taqsimot (JCGM 106:2012 §7.3.3 Example 1 — p. 15: p_c = 0,92; Example 2: 0,99; §7.4 — p. 16; Table 1) | Matritsa §11 |
| REQ-RIO-002 | Himoya zonasi w = r·U, qabul oralig'i (JCGM 106:2012 §8.3.2; §8.3.2.3 — p. 22) | Matritsa §11 |
| REQ-RIO-003 | r = 0; 0,83; 1; 1,5; 3 uchun eng katta noto'g'ri qabul ehtimoli (ILAC G8:09/2019 Table 1 — p. 12) | Matritsa §11 |
| REQ-RIO-004 | Binar / nobinar bayonot (ILAC G8:09/2019 §4.2.1–4.2.3) | Matritsa §11 |
| REQ-RIO-005 | TUR = T / (2U) (JCGM 106 §7.6.2 C_m; ILAC G8 §1.13) | Matritsa §11 |
| REQ-RIO-006 | Bir va ikki tomonlama chegaralar (JCGM 106 §7.3, §8.3.3) | Matritsa §11 |
| REQ-RIO-007 | Qoida yoki chegara yo'q → bayonot yo'q (ISO/IEC 17025 §7.1.3 — ILAC G8 §2.3 orqali) | Matritsa §11 |
| REQ-RIO-008 | Ko'p nuqtali hisobot = Excel "Xulosa" jadvali (gazoanalizator 3 nuqta, termometr 5 nuqta; katak havolalari testda) | Matritsa §11 |
| REQ-RIO-009 | 4 ta shakl; rekvizitlar yetishmasa ogohlantirish (ISO/IEC 17025:2017 §7.8.2.1, §7.8.3.1, §7.8.4.1 — repoda yo'q) | Matritsa §11 |
| REQ-RIO-010 | Normativ havolalar hisobot tilida; ekvivalent faqat tasdiqlangani (JCGM 106 = ISO/IEC Guide 98-4:2012 — ILAC G8 §9 [2]) | Matritsa §11 |
| REQ-RIO-011 | Kanonik JSON (RFC 8785 JCS) SHA-256; kalitlar tartibiga bog'liq emas | Matritsa §11 |
| REQ-RIO-012 | JSON eksport → import → qayta hisob bit darajasida bir xil | Matritsa §11 |
| REQ-RIO-013 | Hisobot pasti: versiya, build, shablon, hisob ID / sana, xesh, QR; bosma xesh = eksport xeshi | Matritsa §11 |
| REQ-RIO-014 | `.xlsx` / `.csv` import: hajm, qator, ustun, varaq, ZIP chegaralari; formula bajarilmaydi; HTML / skript escape | Matritsa §11 |
| REQ-RIO-015 | `.xlsx` / `.csv` eksport: sonlar yaxlitlanmagan; formula-inyeksiya zararsizlantirilgan | Matritsa §11 |
| REQ-RIO-016 | Vendor: aniq versiya, LICENSE, SHA-256; npm `xlsx` yo'q; faqat dinamik import; CSP o'zgarmagan; `src/io/` da tarmoq chaqiruvi yo'q | Matritsa §11 |
| REQ-RIO-017 | Shaxsiy rekvizitlar Firebase'ga yozilmaydi (faqat `sessionStorage`) | Matritsa §11 |
| REQ-RIO-018 | Mavjud natijalar o'zgarmagan | Matritsa §11 |
| REQ-RIO-019 | ISO/IEC 17025:2017 §7.8.2.1 l) — sertifikat ilovasi, sinov protokoli va muvofiqlik bayonotida "natijalar faqat sinalgan / kalibrlangan obyektga tegishli" bayonoti; §7.8.2.1 k), n), p), §7.8.4.1 d) — ixtiyoriy rekvizit maydonlari (majburiy ro'yxat va QORALAMA sabablari o'zgarmagan) | Egasi qarori 2026-12-09 |

## TPL — Metodika shablonlari (P04)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-TPL-001 | Shablon sxemasi (uc-template/1), o'z validator | Matritsa §6 |
| REQ-TPL-002 | Shablon → modelSpec → evaluate (dvigatel o'zgarmagan) | Matritsa §6 |
| REQ-TPL-003 | 11 ta eski preset JSON'da, P03 bilan bit darajasida bir xil | Matritsa §6 |
| REQ-TPL-004 | Zichlik, gazoanalizator (3), termometr (5) shablonlari Excel bilan | Matritsa §6 |
| REQ-TPL-005 | Bitta asbob korrelyatsiyasi u(xi,xj) = r·u_X(xi)·u_X(xj) (§5.2.2, F.1.2.3) | Matritsa §6 |
| REQ-TPL-006 | P04b: bitta asbob — covB faqat umumiy qismdan, nuqtaga xos qism r = 0 (EA-4/02 M:2022 D4–D5, D.6/D.8) | Matritsa §6 |
| REQ-TPL-007 | P04b: `split: "unknown"` — r = 0 va r = 1, katta u_c (loyiha qarori; EA-4/02 D7 g'oyasi) | Matritsa §6 |
| REQ-TPL-008 | P04b: ikki marta hisoblash tekshiruvi u²(umumiy) + u²(nuqta) ≤ u²(sertifikat) | Matritsa §6 |
| REQ-TPL-009 | P04b: P04 dagi bitta qatorli nusxalar migratsiyasi → `split: "unknown"` | Matritsa §6 |
| REQ-TPL-010 | Holat oqimi, qulflash, yangi versiya | Matritsa §6 |
| REQ-TPL-011 | Saqlash: IndexedDB, uc_state_v2 migratsiyasi (natija bir xil), eksport→import bit darajasida, audit xesh zanjiri | Matritsa §6 |
| REQ-TPL-012 | Kodsiz yangi shablon | Matritsa §6 |

## TPW — 1-to'lqin sinov shablonlari (24 ta, DRAFT)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-TPW-001 | T-01 Metall cho'zilishi: vaqtinchalik qarshilik va oquvchanlik chegarasi — ГОСТ 1497, ГОСТ 12004, ГОСТ 34028 | Matritsa §6.1 |
| REQ-TPW-002 | T-02 Metall nisbiy uzayishi — ГОСТ 1497, ГОСТ 12004 | Matritsa §6.1 |
| REQ-TPW-003 | T-03 Beton siqilishdagi mustahkamligi — ГОСТ 10180 | Matritsa §6.1 |
| REQ-TPW-004 | T-04 Beton qorishmasi: konus cho'kishi va zichligi — ГОСТ 10181 | Matritsa §6.1 |
| REQ-TPW-005 | T-05 Qurilish qorishmasi: o'rtacha zichlik va harakatchanlik — ГОСТ 5802 | Matritsa §6.1 |
| REQ-TPW-006 | T-06 Chaqiq tosh / qum: donador tarkib (elakdagi xususiy qoldiq) — ГОСТ 8269.0, ГОСТ 8735 | Matritsa §6.1 |
| REQ-TPW-007 | T-07 Qumning yiriklik moduli — ГОСТ 8735 | Matritsa §6.1 |
| REQ-TPW-008 | T-08 Chaqiq tosh maydalanuvchanligi; chang va loy zarralari miqdori — ГОСТ 8269.0 | Matritsa §6.1 |
| REQ-TPW-009 | T-09 Sochma zichlik (chaqiq tosh, qum) — ГОСТ 8269.0, ГОСТ 8735 | Matritsa §6.1 |
| REQ-TPW-010 | T-10 Beton va g'isht o'rtacha zichligi — ГОСТ 12730.1, ГОСТ 7025 | Matritsa §6.1 |
| REQ-TPW-011 | T-11 Suv shimuvchanlik (beton, g'isht, plitka) — ГОСТ 12730.3, ГОСТ 7025, ГОСТ 27180 | Matritsa §6.1 |
| REQ-TPW-012 | T-12 Namlik (beton, grunt) — ГОСТ 12730.2, ГОСТ 5180 | Matritsa §6.1 |
| REQ-TPW-013 | T-13 G'isht siqilish va egilishdagi mustahkamligi — ГОСТ 8462 | Matritsa §6.1 |
| REQ-TPW-014 | T-14 Geometrik o'lchamlar va chetlanishlar — ГОСТ 26433.1 | Matritsa §6.1 |
| REQ-TPW-015 | T-15 Plastmassa cho'zilishi — ГОСТ 11262 | Matritsa §6.1 |
| REQ-TPW-016 | T-16 Rokvell qattiqligi — ГОСТ 9013 | Matritsa §6.1 |
| REQ-TPW-017 | T-17 Titrlash (umumiy shablon): kislotalik, ishqoriylik, xloridlar, SAV — ГОСТ 3624, ГОСТ 5898, ГОСТ 5670, ГОСТ 26878, ГОСТ 4245, ГОСТ 22567.6 | Matritsa §6.1 |
| REQ-TPW-018 | T-18 Quritish usulida namlik va uchuvchan moddalar — ГОСТ 29188.4, ГОСТ 13586.5, ГОСТ 5900 | Matritsa §6.1 |
| REQ-TPW-019 | T-19 Kul miqdori — — | Matritsa §6.1 |
| REQ-TPW-020 | T-20 pH (suvli eritma yoki ekstrakt) — ГОСТ 22567.5, ГОСТ 29188.2 | Matritsa §6.1 |
| REQ-TPW-021 | T-21 Gravimetrik massa ulushi (erimaydigan aralashmalar, sovun komponentlari) — ГОСТ 790, ГОСТ 22567.7 | Matritsa §6.1 |
| REQ-TPW-022 | T-22 Izolyatsiya qarshiligi va oqish toki — IEC 60335, IEC 60204, IEC 60950, IEC 60598, IEC 60065, ГОСТ 3940, ГОСТ 2933 | Matritsa §6.1 |
| REQ-TPW-023 | T-23 Elektr mustahkamlik: sinov kuchlanishi — IEC 60335, IEC 60204, IEC 60950, IEC 60598, IEC 60065, ГОСТ 3940, ГОСТ 2933 | Matritsa §6.1 |
| REQ-TPW-024 | T-24 Qizish (harorat oshishi), qarshilik usuli — IEC 60335-1 | Matritsa §6.1 |

## LAB — Laboratoriya jarayonlari: reestr, CMC, QC (P11)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-LAB-001 | CMC ni ifodalash: bitta qiymat, diapazon (chiziqli interpolyatsiya), oshkor funksiya (ILAC P14 §4.2 a–c, p. 6); nisbiy (§4.3) | Matritsa §14 |
| REQ-LAB-002 | Diapazon chegarasi (kiradi), tashqarisi, tutashgan diapazonlar; ochiq interval rad etiladi (§4.2) | Matritsa §14 |
| REQ-LAB-003 | U < CMC(X) → `below_cmc` (ILAC P14 §5.5, p. 8); U almashtirilmaydi | Matritsa §14 |
| REQ-LAB-004 | X sohadan tashqarida → `outside_scope`; X yo'q → `cmc_x_missing` (§4.1 c) | Matritsa §14 |
| REQ-LAB-005 | Kuzatuvchanlik yo'llari 1) – 3b) (ILAC P10 §2, p. 6–7); akkreditatsiya belgisi yo'q → warning | Matritsa §14 |
| REQ-LAB-006 | Muddati o'tgan etalon → error, hisobot "RASMIY EMAS"; muddati yaqin (30 kun) → info | Matritsa §14 |
| REQ-LAB-007 | Reestrdan B tur manbasi: U, k, ν, tuzatma, sertifikat; ID + versiya; reestr o'zgarsa eski hisob o'zgarmaydi | Matritsa §14 |
| REQ-LAB-008 | Nuqtalar orasida interpolyatsiya; ekstrapolyatsiya yo'q | Matritsa §14 |
| REQ-LAB-009 | MPE / tolerans manba sifatida taklif qilinmaydi | Matritsa §14 |
| REQ-LAB-010 | Drift:\|ΔC\|, u =\|ΔC\|/√3; trend; < 2 kalibrlash — yo'q; faqat tasdiqlangach qo'shiladi (EA-4/02 S2.4; JCGM 100 4.3.7) | Matritsa §14 |
| REQ-LAB-011 | Kalibrlash intervali (ILAC G24 / OIML D 10:2022 §6.3): trend → chegara; < 3 kalibrlash — yo'q; faqat tavsiya | Matritsa §14 |
| REQ-LAB-012 | Shewhart konstantalari d₂, d₃, A₂, D₃, D₄ (n = 2…10) | Matritsa §14 |
| REQ-LAB-013 | I–MR va X̄–R chegaralari, ±2s / ±3s | Matritsa §14 |
| REQ-LAB-014 | Westgard 1₃s, 2₂s, R₄s, 4₁s, 10ₓ — har biri ijobiy va salbiy jadval | Matritsa §14 |
| REQ-LAB-015 | s_Rw kartadan → top-down (ν = n − 1) | Matritsa §14 |
| REQ-LAB-016 | Mehmon (`guest`) kiritgan reestr yozuvi / CMC jadvali → info `registry_unauthenticated` / `cmc_unauthenticated`; audit izida rol `guest` (egasi qarori 2026-11-18) | Matritsa §14 |
| REQ-LAB-017 | R₄s seriya belgisisiz — "loyiha yaqinlashuvi" belgisi | Matritsa §14 |
| REQ-LAB-018 | Reestr: yaratish / tahrirlash / o'chirish audit izida (rol, vaqt, oldingi va yangi qiymat); rol cheklovi | Matritsa §14 |
| REQ-LAB-019 | Migratsiya 2 → 3: qo'lda kiritilgan B tur manbalari o'zgarmaydi; idempotent; audit | Matritsa §14 |
| REQ-LAB-020 | Import `.xlsx` / `.csv` (LIMITS), `uc-registry/1` eksport → import; formula bajarilmaydi | Matritsa §14 |
| REQ-LAB-021 | Hisobot: reestr manbasi, CMC tekshiruvi (asoslangan qaror bilan), drift asosi — uch tilda | Matritsa §14 |
| REQ-LAB-022 | UI: uch yorliq, reestrdan tanlash, QC SVG, rol, escape, CSP | Matritsa §14 |
| REQ-LAB-023 | Mavjud natijalar o'zgarmagan | Matritsa §14 |

## PTV — Malaka sinovlari va usul validatsiyasi (P12)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-PTV-001 | Grubbs: G = 2,4687; G_krit = 2,032 (α = 0,05, yuqori bir tomonlama); maksimum chetga chiquvchi (NIST §1.3.5.17.1, eda35h1.htm) | Matritsa §15 |
| REQ-PTV-002 | Grubbs: nuqta o'chirilmaydi; chiqarish izoh ≥ 10 belgi bilan, audit; takror — foydalanuvchi harakati | Matritsa §15 |
| REQ-PTV-003 | Bir omilli ANOVA: SS 27,897 / 17,452 / 45,349; MS 13,949 / 1,454; F = 9,59; F₀,₀₅;₂,₁₂ = 3,89; p = 0,00325 (NIST §7.4.3.3–7.4.3.4) | Matritsa §15 |
| REQ-PTV-004 | Tasodifiy effektlar s_r, s_b, s_I; manfiy komponent → 0 (NIST §2.4.4.2: −0,00028072 → 0) | Matritsa §15 |
| REQ-PTV-005 | Pooled s₁ = 0,07871 (ν = 60), s₂ = 0,02742 (ν = 10) (NIST §2.4.4.1–2.4.4.2) | Matritsa §15 |
| REQ-PTV-006 | Teng bo'lmagan guruhlarda n₀ | Matritsa §15 |
| REQ-PTV-007 | t-test (teng dispersiya): T = −12,62059; s_p = 6,34260; ν = 326; t = 1,9673 / 1,6495 (NIST §1.3.5.3) | Matritsa §15 |
| REQ-PTV-008 | Welch t-test — ν formulasi (NIST §1.3.5.3) | Matritsa §15 |
| REQ-PTV-009 | F-test: F = 1,123037; kritik 0,7756 / 1,2894 (NIST §1.3.5.9) | Matritsa §15 |
| REQ-PTV-010 | Cochran C va kritik qiymat | Matritsa §15 |
| REQ-PTV-011 | Recovery t-testi — P09 funksiyasi chaqiriladi | Matritsa §15 |
| REQ-PTV-012 | Chiziqlilik — P08 regressiyasi chaqiriladi | Matritsa §15 |
| REQ-PTV-013 | LOD = 3·s′₀, LOQ = k_Q·s′₀ (k_Q = 10); s′₀ — o'rtachalash va blank tuzatmasi (Eurachem FfP 2025 §5.3, Misol 4) | Matritsa §15 |
| REQ-PTV-014 | PT ballari z, z′, ζ, E_n; null + sabab; xatolar (σ_pt ≤ 0, U ≤ 0, birlik) | Matritsa §15 |
| REQ-PTV-015 | PT chegaralari 2 / 3, E_n 1; chegaradagi qiymat qoniqarli; 10⁻¹² tolerans; hisobotda ball 2 xona, baho yaxlitlanmagan qiymatdan | Matritsa §15, R-26 #1 |
| REQ-PTV-016 | u(x_pt) > 0,3·σ_pt → info, avtomatik almashtirish yo'q | Matritsa §15 |
| REQ-PTV-017 | PT tarixi → top-down u(bias) (Nordtest TR 537 §6.2) — mavjud dvigatel | Matritsa §15 |
| REQ-PTV-018 | Top-down qoralama: DRAFT, RFC 8785 xesh, sana; builtin da raqam yo'q | Matritsa §15 |
| REQ-PTV-019 | Saqlash: `pt`, `validation` omborlari, audit, rol, IndexedDB 1 → 2 (eski ma'lumot saqlanadi) | Matritsa §15 |
| REQ-PTV-020 | Import `.csv` / `.xlsx` (LIMITS, formula bajarilmaydi), CSV / JSON eksport | Matritsa §15 |
| REQ-PTV-021 | UI va hisobot uch tilda; SVG skriptsiz; escape; CSP o'zgarmagan | Matritsa §15 |
| REQ-PTV-022 | Mavjud natijalar o'zgarmagan | Matritsa §15 |
| REQ-PTV-023 | ν(s_I) — Welch–Satterthwaite (JCGM 100 G.4.1): NIST §7.4.3 misolida ν = 3,903; s_b² < 0 → N − k | R-26 #7 |
| REQ-PTV-024 | Linter L3: oxirgi PT raundi qoniqarsiz → info (GUM, TOP_DOWN); ijobiy va salbiy holatlar | R-26 #6 |
| REQ-PTV-025 | LOD / LOQ kalibrlash grafigidan: 3,3·s_y/x / b, 10·s_y/x / b (ICH Q2 — repoda yo'q; FfP 2025 bu usulni bermaydi) | Matritsa §15, P30 |
| REQ-PTV-026 | E_n bahosi (D-28): `enRule: 'ISO 13528:2022'` — \|E_n\| ≥ 1 qoniqarsiz (ISO 13528:2022 §9.7.2; ISO/IEC 17043:2023 B.4.1.3 e)); yangi PT seriyalari shu qoida bilan; `enRule` yo'q — avvalgi qoida (R-26 #1), natija o'zgarmagan | Egasi qarori (b), 2026-12-09 |

## UIX — Interfeys 2.0 (P16)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-UIX-001 | Dizayn tokenlari yagona joyda (`src/css/tokens.css`); ikkala mavzuda matn va urg'u ranglari kontrasti ≥ 4,5:1; qorong'i fon `#1e2235` (sof qora yo'q) | P16 topshirig'i §1, §9 |
| REQ-UIX-002 | Shriftlar `vendor/fonts/` da (SIL OFL, SHA-256); Google Fonts ishlatilmaydi; CSP `font-src 'self'`, `style-src` da tashqi manba yo'q | P16 topshirig'i §1, §9 |
| REQ-UIX-003 | Ilova qobig'i: chap menyu guruhlari, stepper, pastki navigatsiya, buyruq qidiruvi; o'tishlar mavjud yorliqlar orqali; haqiqiy `<button>` / `<a>`, aria-label | P16 topshirig'i §2, §9 |
| REQ-UIX-004 | Noaniqlik tasmasi: skriptsiz SVG, haqiqiy natijadan (y, u_c, U; MCM intervallari); yorliqlar `rounding.js` qoidalari bilan; U = 0 da chizilmaydi | P16 topshirig'i §3 |
| REQ-UIX-005 | B tur manbasi varag'i: jonli u dvigatel funksiyalari orqali; klaviatura (Esc, fokus qaytishi); vergulli kasr | P16 topshirig'i §4 |
| REQ-UIX-006 | Laboratoriya ko'rinishi: QC zonalari, ogohlantirish / rad etish nuqtalari, Westgard holati (darvoza, `suppressed`) — dvigatel natijasidan; etalon kartochkalari holati | P16 topshirig'i §5 |
| REQ-UIX-007 | Hisobot: A4 ko'rinishi va bosma bitta quruvchidan; pastki qism (ENGINE, build, xesh, QR) har sahifada; jadval sarlavhasi takrorlanadi; shrift: matn ≥ 11 pt, jadvallar ≥ 10 pt, pastki qism ≥ 9 pt (egasi qarori 2026-11-20) | P16 topshirig'i §6 |
| REQ-UIX-008 | Vizual laboratoriya: har bir rejim dvigatel funksiyalari orqali (UI da qoida takrorlanmaydi); "o'quv namunasi" belgisi; hech narsa saqlanmaydi va hisobotga chiqmaydi | P16 topshirig'i §7 |
| REQ-UIX-009 | Harakat: faqat CSS (transform / opacity); `prefers-reduced-motion: reduce` da o'chadi; JS sikli faqat Vizual laboratoriya va MC progressida | P16 topshirig'i §8 |
| REQ-UIX-010 | Inline uslublar: P16 qismlarida yo'q; qolganlari soni oshmaydi; `validation.html` da `style-src 'self'` (XAV-01 dan: son 0 — REQ-UIX-019) | P16 topshirig'i §9 |
| REQ-UIX-019 | CSP `style-src 'self'` barcha sayt sahifalarida (index, admin, superadmin, ai, validation, privacy, terms) — `'unsafe-inline'`, nonce, hash yo'q; inline uslub soni 0 (HTML da `style=` / `<style>`, JS dagi HTML satrlarida `style=`, `setAttribute('style')`, `cssText` — yo'q; istisno — `legacy-warning.js`, alohida CSSOM xossalari); CSP ning qolgan direktivalari o'zgarmagan; haqiqiy brauzerda har bir ekrandan keyin `securitypolicyviolation` ro'yxati bo'sh | Egasi qarori 2026-11-20 (R-29 #3); XAV-01 |
| REQ-UIX-011 | Brauzerda: 390 / 834 / 1440 px, ikkala mavzu — konsol xatosi yo'q, bosiladigan maydon ≥ 44 px, kontrast ≥ 4,5:1, gorizontal surilish yo'q, klaviatura (Ctrl+K, Esc, ko'rinadigan fokus) | P16 topshirig'i §10 |
| REQ-UIX-012 | Hisob o'zgarmagan: `src/engine/` ga tegilmagan; misollar natijasi bit darajasida bir xil | P16 topshirig'i (maqsad) |
| REQ-UIX-013 | Shablon kartasidagi "Manba bilan mos" belgisi avtomatik: shablon hisobi etalon misol (tests/fixtures) bilan solishtiriladi → `templates/validation/builtin.json` (`source`, `clause`, `status`, `relDiff`); qo'lda bayroq yo'q; fayl eskirsa test xatosi; foydalanuvchi natijasida belgi yo'q Fayl `_generated` belgili, yozuvlar: templateId, templateHash, ENGINE_VERSION, testId, source, clause, relDiff, date; runtime'da xesh / versiya mos kelmasa yoki shablon builtin bo'lmasa — unverified; CI qayta yaratib solishtiradi; A4 hisobotida bitta qator (holat + manba + ENGINE_VERSION). | Egasi qarori 2026-11-20 (R-29 #8); ISO/IEC 17025 §7.11.2 (unverified) |
| REQ-UIX-014 | `#lab` havolasi Vizual laboratoriyani ochadi; Ctrl+P GUM yorliqlarida A4 hisobotni chop etadi; yunon harflari Inter dan (vendor); νᵢ belgisi faqat |ulush| ≥ 5 % va chekli ν da | Egasi qarori 2026-11-20 (R-29) |
| REQ-UIX-015 | Kirish / ro'yxatdan o'tish ekrani yangi tokenlarda: til va mavzu tugmalari, chap tomonda tavsif + me'yoriy asos + "o'lchash ma'lumotlari faqat brauzerda" bayonoti; maydonlar ro'yxati qotirilgan (yangi shaxsiy maydon yo'q); xato inline (`role="alert"`, textContent); parolni ko'rsatish / yashirish; Enter bilan yuborish; `<html lang>` joriy tilda; formulalar va raqamlarda `translate="no"` | Egasi topshirig'i 2026-11-20; CLAUDE.md (shaxsiy ma'lumotlar) |
| REQ-UIX-016 | "Bosh sahifa": "Yangi hisob" va "Shablondan boshlash" kartalari; so'nggi sessiyalar (IndexedDB `calculations`: ochish / nusxalash / o'chirish — audit izi bilan; natija faqat aynan shu `ENGINE_VERSION` da hisoblangan bo'lsa tiklanadi); tezkor havolalar; pastda `ENGINE_VERSION` va validatsiya xulosasi (builtin.json bo'yicha); chap menyuda "Bosh sahifa", "Shablonlar katalogi", "Laboratoriya sozlamalari", "Ma'lumotlar"; bir xil toast takrorlanmaydi | Egasi topshirig'i 2026-11-20 |
| REQ-UIX-017 | Ochilish ekrani: URL hash bor bo'lsa — hash ustun (`#home`, `#app`, `#lab`); kirgan foydalanuvchi (admin / xodim) — doim Bosh sahifa; kirmagan va bu brauzerda hech qachon hisob boshlamagan (saqlangan holat ham, `uc_seen_dash` belgisi ham yo'q) — tanishtiruv sahifasi; qolgan hollarda — Bosh sahifa (saqlangan holatda ham ish maydoni emas). "Kalkulyatorni ochish" `uc_seen_dash` ni yozadi. Saqlangan (tugallanmagan) hisob birinchi kartada "Davom ettirish: <model>, <sana>" va "O'chirish" (tasdiq bilan); qobiqdagi logotip Bosh sahifaga olib boradi | Egasi topshirig'i va qarori 2026-11-23 |
| REQ-UIX-018 | Kirish rejimi yagona joyda (`src/js/access-mode.js`, `ACCESS_MODE`): `open-test` — ro'yxatdan o'tish va kirish talab qilinmaydi, sinov hisoblagichi va to'lov oynasi o'chiq, "Ro'yxatdan o'tish" tugmalari yashirin, test belgisi (uch tilda, fikr-mulohaza havolasi bilan) ko'rinadi; mavjud hisoblar "Kirish" orqali kiradi; `subscription` — 7 ta sinov hisobi → ro'yxatdan o'tish → to'lov (avvalgi xatti-harakat); rejim faqat egasi qarori bilan almashtiriladi | Egasi qarori 2026-11-24 |
| REQ-UIX-020 | Sinovchilardan fikr yig'ish (ochiq test rejimi): "Fikr bildirish" oynasi (test belgilari, yuqori paneldagi "TEST" belgisi, profil menyusi) — xato / taklif, foydalanuvchining o'z matni va ixtiyoriy texnik ma'lumot (ruxsat ro'yxati: dastur va dvigatel versiyasi, brauzerning qisqa nomi, bo'lim, til, oyna o'lchami); hech narsa avtomatik yuborilmaydi va saqlanmaydi (yangi server / tarmoq chaqiruvi yo'q) — foydalanuvchi oldindan to'ldirilgan GitHub Issue sahifasini o'zi ochadi (`.github/ISSUE_TEMPLATE/`), o'z pochta dasturida xat ochadi (mailto: — egasi manzili) yoki matnni nusxalab Telegram kanali orqali yuboradi; e-pochta / telefon / STIR ga o'xshash qator bo'lsa yuborish to'xtaydi; test belgisida "natijalar rasmiy hisobot va sertifikatlar uchun emas" bayonoti; uch tilda | Egasi qarori 2026-12-10; CLAUDE.md (shaxsiy ma'lumotlar); ISO/IEC 17025:2017 §4.2 (unverified) |
| REQ-UIX-021 | Tashrif hisoblagichi (ochiq test rejimi, ijtimoiy isbot): Firestore `stats/site` hujjatida faqat ikkita butun son — `visitors` (shu brauzerdan birinchi kirish, `localStorage` belgisi) va `views` (har yangi brauzer sessiyasi, `sessionStorage` belgisi); shaxsiy ma'lumot (IP, F.I.Sh., userAgent, sahifa manzili) yozilmaydi; qoida faqat +1 qadamiga ruxsat beradi; faqat jonli xostda sanaladi (lokal, test, avtomat brauzer — yo'q); Bosh sahifalarda son kamida bitta tashrif bo'lsa (`SHOW_MIN` = 1; egasi qarori 2026-12-11) uch tilda ko'rsatiladi; maxfiylik siyosatida alohida band | Egasi qarori 2026-12-10; CLAUDE.md (shaxsiy ma'lumotlar); ISO/IEC 17025:2017 §4.2 (unverified) |

## SRC — Manba misollari qamrovi

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-SRC-001 | EA-4/02 M:2022 S2, S3 | Matritsa §4 |
| REQ-SRC-002 | EA-4/02 M:2022 S4–S13 | Matritsa §4 |
| REQ-SRC-003 | EURACHEM/CITAC QUAM:2012 A1 | Matritsa §4 |
| REQ-SRC-004 | EURACHEM/CITAC QUAM:2012 A5 (kalibrlash qismi), E.4 | Matritsa §4 |
| REQ-SRC-005 | EURACHEM/CITAC QUAM:2012 A4 (aniqlik, recovery t-test, tuzatish, u_c) | Matritsa §4 |
| REQ-SRC-006 | EURACHEM/CITAC QUAM:2012 A6 (empirik usul, s_R + quritish) | Matritsa §4 |
| REQ-SRC-007 | QUAM A2, A3; A5 ning qolgan qismi | Matritsa §4 |
| REQ-SRC-008 | Nordtest TR 537 ed.4 (NH₄-N: §3.2, Appendix 4) | Matritsa §4 |
| REQ-SRC-009 | Nordtest TR 537 ed.4 (dublikatlar — Appendix 5, 6; BOD — §8.2; recovery — §6.3) | Matritsa §4 |
| REQ-SRC-010 | ISO 21748:2017 (litsenziyalangan nusxa egasida, repoda yo'q) — misol C.1 (`tests/fixtures/iso21748-2017/`); u(δ̂) va §7.3 uchun raqamli misol yo'q | Matritsa §4 |
| REQ-SRC-011 | EURACHEM/CITAC UfS:2019 A1, A2 (dublikat usuli, ANOVA, ᶠU) | Matritsa §4 |
| REQ-SRC-012 | EURACHEM/CITAC AQA:2021 E3, 7.6 (posterior ehtimol, Wilson CI) | Matritsa §4 |
| REQ-SRC-013 | ISO 19036 (mikrobiologiya), ISO/TS 20914 (tibbiy laboratoriya) — pullik | Matritsa §4 |
| REQ-SRC-014 | NIST Uncertainty Machine qo'llanmasi | Matritsa §4 |
| REQ-SRC-015 | ISO 28037:2026 (litsenziyalangan nusxa egasida, repoda yo'q) — misollar E.2.2, E.3.2 (`tests/fixtures/iso28037-2026/`); ISO/TS 28038 — yo'q | Matritsa §4 |
| REQ-SRC-016 | JCGM GUM-6:2020, COOMET R/GM/32:2017 | Matritsa §4 |
| REQ-SRC-017 | NIST TN 1900 (2015) E2 — A tur, m = 22, ν = 21, k = 2,08 (P = 95 %) | P30 |

## INF — Test infratuzilmasi

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-INF-001 | Kutilgan qiymat — faqat manbadan, katak havolasi bilan | Matritsa §5 |
| REQ-INF-002 | Mutatsiyaga sezgirlik | Matritsa §5 |
| REQ-INF-003 | i18n: har bir kalit uch tilda | Matritsa §5 |
| REQ-INF-004 | 11 ta shablon tuzilmasi va hisobi; shablon ↔ etalon ma'lumot mosligi (R-11) | Matritsa §5 |
| REQ-INF-005 | CI | Matritsa §5 |

## VAL — Validatsiya paketi, versiyalangan deploy, takrorlanuvchanlik (P13)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-VAL-001 | Hisobga ta'sir qilmasligi kerak bo'lgan o'zgarishda `tests/cases/` dagi barcha misollar natijasi bit darajasida o'zgarmaydi (regressiya nazorati skripti) | docs/validation/CHANGE_CONTROL.md |
| REQ-VAL-002 | Har bir talab kamida bitta testga bog'langan yoki aniq `unverified` / `pending` / `manual` belgisi bilan; bog'lanmagan talab — `npm test` xatosi | P13 topshirig'i §1 |
| REQ-VAL-003 | Validatsiya hisoboti test natijalaridan avtomatik yaratiladi: skriptsiz, o'zi yetarli HTML va JSON; matnlar escape qilingan; sana va commit dan boshqa hamma narsa deterministik | P13 topshirig'i §2 |
| REQ-VAL-004 | Versiyalangan deploy: har bir mahalliy modul / skript / uslub havolasiga `?v=<commit SHA, 12 belgi>`; `build.json`; oq ro'yxat; vendor fayllari o'zgarmaydi; ishonchsiz holatda build to'xtaydi | Egasi qarori A (2026-11-19), R-22 (b) |
| REQ-VAL-005 | Brauzer `build.json` ni `no-store` bilan o'qiydi; sahifadagi modul versiyasi farq qilsa — "yangi versiya" banneri; avtomatik qayta yuklash yo'q; build.json bo'lmasa — jim | Egasi qarori A (2026-11-19) |
| REQ-VAL-006 | Hisob hujjati (`uc-calc/1`) va hisobot pastiga build va hisoblagan muhit (brauzer qisqa nomi va versiyasi) yoziladi; to'liq userAgent saqlanmaydi; eski hujjatlar importi buzilmaydi | Egasi qarori B (2026-11-19), R-24 |
| REQ-VAL-007 | Brauzerlararo takrorlanuvchanlik (Chromium, Firefox, WebKit): hisobot qatlamida yaxlitlangan y, U, k, interval uchlari AYNAN bir xil; R(0, 1) ketma-ketligi bit darajasida bir xil; xom qiymatlarning nisbiy farqi ≤ 1·10⁻¹⁴ (o'lchangan qiymat hisobotda) | Egasi qarori B (2026-11-19), R-24 |
| REQ-VAL-008 | NIST Uncertainty Machine bilan mustaqil o'zaro tekshiruv (5 ta vakil misol) | P13 topshirig'i §5 |
| REQ-VAL-009 | Foydalanuvchi qo'llanmasi (uz / ru / en) va validatsiya hujjatlari saytga skriptsiz statik HTML sifatida chiqadi (markdown → HTML, xom HTML o'tkazilmaydi) | P13 topshirig'i §6 |

## AIA — AI yordamchi (P14) va R-27 dan kod qismi

> AI — ixtiyoriy, standart holatda o'chiq. Loyiha hujjati — `docs/AI_DESIGN.md`. ISO/IEC 42001 — **(unverified — hujjat repoda yo'q)**. Haqiqiy API bilan avtomatik test yo'q (CI da kalit yo'q) — faqat mock.

| ID | Talab | Manba |
|---|---|---|
| REQ-AIA-001 | AI hech narsa hisoblamaydi va natijani o'zgartirmaydi: `src/engine/` va `src/report/` AI qatlamini bilmaydi; javob sxemalarida natija maydoni yo'q; dvigatel xeshi va `ENGINE_VERSION` o'zgarmagan | P14 topshirig'i, 1-tamoyil |
| REQ-AIA-002 | AI o'chirilgan (standart: `aiEnabled: false`) holatda platforma to'liq ishlaydi; AI kodi faqat dinamik `import()` bilan, yoqilgandagina yuklanadi; yoqish — admin / superadmin / lokal guest, audit bilan | P14 topshirig'i, 3-tamoyil; egasi qarori S-6 (2026-11-20) |
| REQ-AIA-003 | Tashqariga faqat ruxsat ro'yxatidagi ma'lumot ketadi; ro'yxat faqat TORAYTIRILADI: P22-7 dan AI qamrovi — a) metodikadan shablon qoralamasi va b) sertifikatdan reestr yozuvi; `explain` va `source_suggest` shakllari, quruvchilari, promptlari va javob sxemalari olib tashlangan — hisob holati (model, manbalar, topilmalar, natija) tashqariga umuman yuborilmaydi; payload da son tipidagi qiymat, mijoz, shaxs ismi, rekvizit, hisob ID / xesh, login bo'lmaydi; noma'lum kalit rad etiladi | Egasi qarori B (2026-11-19), S-1 (2026-11-20); toraytirish — egasi tasdig'i 2026-11-30 (P22-7, audit AI-04) |
| REQ-AIA-004 | Foydalanuvchi hujjati (metodika / sertifikat) faqat a va b funksiyalarda va alohida tasdiq belgisi bilan yuboriladi; yuborish / nusxalashdan oldin TO'LIQ matn ko'rsatiladi | Egasi qarori B (2026-11-19) |
| REQ-AIA-005 | AI javobi — ishonchsiz ma'lumot: qat'iy JSON, sxema (`additionalProperties: false`), hajm chegaralari; HTML / skript rad etiladi yoki escape qilinadi; `eval` / `Function` yo'q | P14 topshirig'i, 4-tamoyil |
| REQ-AIA-006 | Har bir son manba parchasi bilan keladi; parcha kirish matnida aynan topilmasa yoki son parchada bo'lmasa — qiymat qabul qilinmaydi; tasdiqlanmagan son shablonga / reestrga kirmaydi; har bir qiymat alohida tasdiqlanadi (nuqtalarda — qator) | P14 topshirig'i §2 a, b; egasi qarori S-5 (2026-11-20) |
| REQ-AIA-007 | AI qoralamasi shabloni `AI_DRAFT` holatida: faqat `DRAFT` ga, izoh (≥ 10 belgi) bilan; builtin shablonda taqiqlangan; u bilan hisobot — "RASMIY EMAS" | P14 topshirig'i §2 a; egasi qarori S-8 (2026-11-20) |
| REQ-AIA-008 | Sertifikatdan reestr yozuvi: shaxs ismi uchun maydon yo'q, `cleanStandard` dan o'tadi; yozuvda `origin: 'ai'` (saqlash qatlamida, audit izida); k faraz qilinmaydi; sana — raqamli ko'rinish yoki oy nomi bilan (o'zbek lotin / kirill, rus, ingliz lug'ati), noma'lum oy yoki mavjud bo'lmagan sana rad etiladi (`bad_date`), taxmin qilinmaydi | P14 topshirig'i §2 b; egasi qarorlari S-4 (2026-11-20), R-28 (3) b (2026-11-30) |
| REQ-AIA-009 | Kalibrlanayotgan asbobning MPE si manba bo'la olmaydi: a) shablon qoralamasini ko'rib chiqishda majburiy savol "Qaysi kirish — kalibrlanayotgan asbob?" (kirishlar + "Yo'q — sinov / to'g'ridan-to'g'ri o'lchash"); rad etish (`mpe_source_uut`) faqat o'sha kirishga bog'langan va MPE kalit so'ziga tushgan yoki `kind: 'specification'` bo'lgan manbalarga; boshqa kirishlardagi `specification` — ruxsat; javob berilmaguncha bunday manbalar sonini tasdiqlab bo'lmaydi va `AI_DRAFT → DRAFT` o'tishi bloklanadi (qoralamani saqlash bloklanmaydi); javob shablonga yozilmaydi (faqat ko'rib chiqish holati / muharrir va audit); birlik mos kelmasa manba rad etiladi | P14 topshirig'i §2 a; `CLAUDE.md` (MPE qoidasi); egasi qarorlari R-28 (1) c (2026-11-30), 2026-12-01 |
| REQ-AIA-010 | AI kirish nuqtalari faqat ikkita: shablonlar katalogi (a) va etalonlar reestri (b); AI o'chiq holatda o'sha joylarda havola "AI yordamida qoralama (sozlamada yoqiladi)" → laboratoriya sozlamalari (faqat AI ni yoqa oladigan rollar uchun faol); nusxa-qo'y rejimida qisqa yo'riqnoma (uch tilda) va bitta "Nusxalash" tugmasi, inglizcha prompt faqat "Texnik tafsilotlar" da; AI izohi va uning bosma ilovasi (`UCAINote`) olib tashlangan | P22-7 (audit AI-04); egasi qarori 2026-11-30 |
| REQ-AIA-011 | API kaliti faqat `sessionStorage` da (ai.html); doimiy xotira, IndexedDB, eksport, audit va xato xabarlarida yo'q; "Kalitni o'chirish" tugmasi; ai.html bilan almashinuv yozuvi 15 daqiqa yashaydi (olingach yoki muddati o'tgach o'chiriladi) | Egasi qarorlari A (2026-11-19), R-28 (4) b (2026-11-30) |
| REQ-AIA-012 | Tashqi AI xizmatiga ulanish faqat `ai.html` da (o'z CSP si: `connect-src 'self' https://api.anthropic.com`); asosiy sahifalar CSP si o'zgarmagan; nusxa-qo'y rejimida tashqi so'rov yo'q | Egasi qarorlari A (2026-11-19), S-7 (2026-11-20) |
| REQ-AIA-013 | Har bir AI amali audit zanjirida: amal, rejim, model (api), prompt id + versiya, yuborilgan matn va javobning SHA-256 xeshi, rol; matnning o'zi, kalit va qiymat yozilmaydi | P14 topshirig'i §3 |
| REQ-AIA-014 | Prompt shablonlari versiyalangan (`id`, semver); javob sxemalari `schemas/ai/` da; barcha AI matnlari uch tilda | P14 topshirig'i §2; `CLAUDE.md` (i18n) |
| REQ-AIA-015 | Shablon muharriridagi "Kim" maydoni — rol ro'yxati (erkin matn yo'q); auditga faqat rol identifikatori yoziladi | Egasi qarori R-27 (6) (b), 2026-11-20 |

## AUD — Audit (21.11.2026) bo'yicha P0 tuzatishlar (P20)

> Manba: "UncertaintyCalc — to'liq audit va yakuniy ishlar ro'yxati (21.11.2026)" (egasining hujjati; repoda yo'q) va egasi qarorlari (2026-11-21). MCM qaror qoidasi chegaralari — **loyiha qarori**, me'yoriy talab emas (KL-185).

| ID | Talab | Manba |
|---|---|---|
| REQ-AUD-001 | LPU → MCM avtomatik qaror qoidasi: natijada `mcm = { required, reasons[] }`; shartlar (a) nochiziqlilik indeksi > `nonlinThreshold` yoki c_i = 0, (b) bitta normal bo'lmagan manba uchun \|c_i\|u(x_i)/u_c > 0,50 (nisbat, dispersiya ulushi emas), (c) asimmetrik kirish taqsimoti yoki fizik chegara \|y − chegara\| < U, (d) ν_eff < 6; sonli natija (y, u_c, ν_eff, k, U) o'zgarmaydi; A1 (ulush > 90 %) o'zgarmagan | Audit MET-01; egasi qarori 1 (2026-11-21); JCGM 101:2008 §5.7, §5.8; JCGM 100:2008 §5.1.2 NOTE |
| REQ-AUD-002 | `required = true` bo'lsa hisobdan keyin MCM avtomatik Web Worker'da boshlanadi (adaptiv, n_dig = 2, §8 tekshiruvi); natija ekranida holat: sabablar va "bajarilmoqda / tasdiqlandi / rad etildi / yaqinlashmadi / bajarilmagan"; bir natija uchun bir marta; kirish o'zgarsa eski ish to'xtatiladi; `autoMcm = false` (laboratoriya yoki hisob sozlamasi) faqat avtomatik ishga tushirishni o'chiradi | Audit MET-01; egasi qarori 1 |
| REQ-AUD-003 | Linter M5 `mcm_required` (warning): MCM talab qilingan, lekin natijasi yo'q (bajarilmagan / bekor qilingan / xato); faqat hisobot va UI qatlamida (`lintMcm`), `evaluate()` topilmalari o'zgarmagan; matnlar uch tilda | Audit MET-01; `CLAUDE.md` (linter qoidalari) |
| REQ-AUD-004 | "QORALAMA" holati: tanlangan shaklning majburiy rekvizitlaridan biri bo'sh (kalibrlash sertifikati ilovasida — 13 ta) yoki talab qilingan MCM bajarilmagan bo'lsa — A4 ko'rinishida va bosmada har sahifada diagonal suv belgisi (QORALAMA / ЧЕРНОВИК / DRAFT), sababi satrda va pastki qismda; aks holda belgi yo'q, pastki qismda "Yakuniy"; hisobot bloklanmaydi | Audit VAL-02; egasi qarori 4 |
| REQ-AUD-005 | Hisobotda MCM qaror qoidasi sabablari ro'yxati va JCGM 101 §8 natijasi; ko'p nuqtali hisobotda nuqta bilan saqlangan MCM natijasi hisobga olinadi | Audit MET-01 |
| REQ-AUD-006 | Tez UX tuzatishlar: hech bir atributda "null" / "undefined" matni yo'q (o'lchash katagi placeholder'i); bildirishnoma — bir vaqtda bitta, 3 s, `aria-live="polite"`, kontentni yopmaydi; pastki amal paneli jadvalning oxirgi qatorini / fokuslangan katakni yopmaydi; chap menyu 1440×900 da qirqilmaydi yoki scroll qutisi ichida | Audit UX-05, UX-07, UX-08, UX-09 |
| REQ-AUD-007 | Preset namunaviy ma'lumoti matn sifatida (`'100.00'`) — jadvalda va hisobotda kiritilgandek chiqadi; hisob natijasi son kiritilgandagi bilan bit darajasida bir xil | Audit MET-04 |
| REQ-AUD-008 | Kirish sahifasi: "bepul va ochiq kodli" / "MIT" da'vosi yo'q (litsenziya yopiq); "to'liq mos" o'rniga "talablari asosida ishlab chiqilgan" (uz / ru / en); sonlar (shablonlar, hisoblash rejimlari, taqsimotlar, tillar) dinamik — katalog va dvigateldan | Audit SEC-01, UX-14 (qisman); egasi qarori 2 |
| REQ-AUD-009 | Ro'yxatdan o'tishda majburiy rozilik belgisi (belgisiz tugma faol emas); Firestore `organizations/{uid}` ga faqat `consentVersion` va `consentAt` (server vaqti) qo'shiladi — boshqa yangi maydon yo'q; qoidalar ularni talab qiladi va keyin o'zgartirishga yo'l qo'ymaydi | Audit SEC-02; egasi qarori 3; `CLAUDE.md` (shaxsiy ma'lumotlar) |
| REQ-AUD-010 | Statik huquqiy sahifalar `privacy.html`, `terms.html` (uz / ru / en; "Loyiha — yurist tasdig'ini kutmoqda" belgisi): qaysi ma'lumot, nima uchun, qayerda, qancha muddat, o'chirish so'rovi tartibi, aloqa; sayt oq ro'yxatida; inline skript va tashqi so'rov yo'q | Audit SEC-02; `docs/DATA_RESIDENCY.md` §2, §113–114 |
| REQ-AUD-011 | Fizik chegara (`settings.physicalBounds`, o'lchanuvchi Y ning chegarasi, Y birligida): natija ekranidagi sozlamalarda kiritiladi (ko'p chiqishli hisobda — har chiqish uchun); son, ikkalasi berilsa quyi < yuqori (aks holda xato, holatga yozilmaydi); faqat MCM qarorining (c) shartiga ta'sir qiladi — y, u_c, U, k o'zgarmaydi, natija va MCM namunalari kesilmaydi; y chegaradan tashqarida — ogohlantirish `y_outside_bounds`; hisob hujjatida (`uc-calc/1`) saqlanadi, eksport → import → qayta hisob bit darajasida; hisobotda "Fizik chegara: [quyi; yuqori] — JCGM 101:2008 §5.7" | P24; egasi topshirig'i (2026-12-07); JCGM 101:2008 §5.7, §5.8 |
| REQ-AUD-012 | Ko'p chiqishli hisobda MCM qarori: har chiqish uchun `results[j].mcm` (qatnashmagan kirish uchun "(a) c = 0" yo'q); biror chiqishda talab qilinsa — ko'p o'lchovli MCM avtomatik (bir natija uchun bir marta), holat nishoni; bajarilmagan / xato bilan tugagan MCM — hisobot "QORALAMA" (sabab `mcm`), bajarilgach — "Yakuniy"; ko'p nuqtali vektor hisobotda har nuqta alohida | P24; egasi qarorlari (2026-12-07) |
| REQ-AUD-013 | Oshkormas modelda MCM qarori: `mcm` maydoni `unevaluated: ['a']` bilan ((a) baholanmaydi va o'zi "talab" emas); talab qilinsa — MCM avtomatik bajariladi (P27b; REQ-MVR-036), bajarilmagan / xato bo'lsa hisobot "QORALAMA" (sabab `mcm`, bloklanmaydi); `mcm_unsupported` holati / topilmasi / sababi va `implicit_mc_unsupported` — eskirgan (endi chiqmaydi, nomlari saqlangan) | P24; egasi qarorlari (2026-12-07); P27b |
| REQ-AUD-014 | Shablonda ixtiyoriy `settings.physicalBounds` va `outputs[j].settings.physicalBounds`: shablon qiymati — standart, foydalanuvchi qiymati ustun; `locked` da `settings` bo'lsa qulflangan; quyi < yuqori tekshiruvi; ichki shablonlarda qiymat yo'q; shablondan ajratilganda saqlanadi | P24; egasi qarori (2026-12-07) |
| REQ-AUD-015 | Bitta chiqishli hisobga ikkinchi chiqish qo'shilganda umumiy sozlamadagi chiqishga xos qiymatlar (`OUTPUT_SETTINGS`: MPE, model turi, nominal, diapazon, CMC, qaror qoidasi va chegaralari, fizik chegara) birinchi chiqishga bir marta ko'chadi (faqat u yerda qiymat bo'lmasa) va bitta bildirishnoma (ko'chgan sozlamalar ro'yxati bilan) chiqadi; bitta chiqishga qaytilganda — umumiy sozlamaga qaytadi; ko'p chiqish ichidagi tahrirda saqlanadi; `decisionRule` tasdiqsiz yaratilmaydi. Shablon muharririda har chiqish uchun quyi / yuqori chegara maydoni (tekshiruv — `physicalBoundsOf`; qulf; ichki shablonda taqiq) | P24; egasi qarorlari (2026-12-08) |
| REQ-AUD-016 | Ko'p chiqishli hisobda umumiy sozlamada chiqishga xos qiymat qolgan bo'lsa (fayl, import, shablon) — linter MV3 `output_settings_ignored` (warning; ular orasida `cmc` bo'lsa — error, hisobot "RASMIY EMAS"); topilmada qaysi sozlamalar e'tiborga olinmagani va tuzatish yo'li; mavjud vektor misollarda chiqmaydi | P24; egasi qarori (2026-12-08); U < CMC — ILAC P14:09/2020 §5.5 |

## UXF — Yagona "Yangi hisob" oqimi (P22-1)

> Manba: audit (21.11.2026) — UX-01, UX-02, UX-04 (egasining hujjati; repoda yo'q) va P22 topshirig'i. Hisobga ta'sir qilmaydi.

| ID | Talab | Manba |
|---|---|---|
| REQ-UXF-001 | Bosh sahifadagi "Yangi hisob" to'g'ridan-to'g'ri Model qadamini ochadi; "Hisoblashni sozlash" oynasi (N, P, "Sozlamani yuklash") yo'q | Audit UX-01 |
| REQ-UXF-002 | Parametrlar ro'yxati formuladan (mavjud parser orqali) olinadi; formula bo'sh — bitta parametr `x`; formuladan chiqib ketgan, lekin ma'lumoti bor parametr jimgina o'chirilmaydi (ko'chirish / olib tashlash — foydalanuvchi qarori); shablon va oshkor bo'lmagan modelda ro'yxatga tegilmaydi | Audit UX-02 |
| REQ-UXF-003 | Kuzatuvlar jadvali doim bitta bo'sh qator bilan tugaydi, qiymat kiritilsa qator qo'shiladi (bo'sh qator 100 gacha; mavjud qatorlar kesilmaydi); A tur alohida tugmasiz, ma'lumot o'zgarganda dvigatel funksiyasi bilan qayta hisoblanadi | Audit UX-02 |
| REQ-UXF-004 | Avvalgi 11 sozlama katalogda `origin: 'example'` shabloni sifatida ("Namuna" belgisi); preset ro'yxatlari yo'q; eski saqlangan hisoblar ochiladi — parametrlar, kiritilgan qiymatlar va natija bit darajasida o'zgarmaydi | Audit UX-02; CLAUDE.md (migratsiya) |
| REQ-UXF-005 | Qadamlar: Model → Ma'lumotlar → B tur → Natija → Hisobot; har qadamda bitta asosiy tugma, u kontentni yopmaydi; shablondan natijagacha bosishlar (ma'lumot kiritishdan tashqari) ≤ 3 | Audit UX-04 |
| REQ-UXF-006 | Shablon rejimida formula, chiqishlar va natija birligi qulflangan (parametrlar shablonda qotirilgan — formuladagi o'zgarish jimgina qabul qilinmaydi); izoh va "Shablondan ajratib tahrirlash" tugmasi: tasdiq bilan hisob shablon bo'yicha baholanadigan holatga aylantiriladi (aux sonlari, "bitta asbob" kovariatsiyasi saqlanadi), natija son jihatidan o'zgarmaydi, saqlangan nuqtalar ham ajratiladi; oxirgi bo'sh qatorda "Keyingi o'lchash yoki Ctrl+V" ko'rsatmasi | Egasi qarori 2026-11-24 (sinovda topilgan kamchilik) |
| REQ-UXF-007 | Chap menyuda aynan 9 band, 3 guruh (Hisob, Laboratoriya, Yordam); 1440×900 da aylantirishsiz sig'adi; eski menyu kalitlari (`gum`, `mc`, `multi`, `regression`, `topdown`, `special`, `lab-*`, `vizlab`) o'chirilmaydi — `menu: false` (eski havolalar va Ctrl+K ishlaydi, eski nomlar qidiruvda uch tilda topiladi); "Validatsiya hisoboti" — sozlamalar oynasida ("Dastur validatsiyasi"); "Qo'llanma" fayl bo'lmasa yashirin | Audit UX-03 |
| REQ-UXF-008 | Model qadamida "Usul" qatori: standart — Avtomatik; ro'yxatda faqat dasturda mavjud usullar; tanlov mavjud interfeysni ochadi (yangi hisob mantiqi yo'q); Avtomatik rejim o'zi yorliq almashtirmaydi (faqat tavsiya, "O'tish" — foydalanuvchi harakati); shablonda usul qulflangan; "Ma'lumot turi" (`settings.dataKind`) va tanlov (`settings.method`) — faqat interfeys maydonlari: `evaluate()` natijasiga ta'sir qilmaydi, Firebase'ga yozilmaydi; eski hisoblar — Avtomatik | Audit UX-03 |
| REQ-UXF-009 | `suggestMethod(state, result)` — sof funksiya, faqat tavsiya: usul ∈ linter `MODES`, har bir sababda manba (`ref`), manba bilan solishtirilmagan havola — "(unverified)"; yangi son chegara yo'q (MC — faqat `result.mcm` dan, sabablar aynan nusxa); `evaluate()` ni chaqirmaydi, kirish va natijani o'zgartirmaydi | Audit UX-03; JCGM 100:2008 §5.1; JCGM 102:2011 §6.2, §6.3; JCGM 101:2008 §5.7 |
| REQ-UXF-010 | GUM "Natija" ekrani tartibi: natija kartasi (y ± U, k, P, ν_eff qoidasi, tasma) va uning ostidagi holat chizig'i (MCM holati, shablon belgisi, izohlar, joriy nuqta raqami — nishonlar; to'liq matn bosilganda ochiladi) → "Kalibrlash nuqtalari" ochiladigan bo'limi (standart holatda yopiq) → muvofiqlik bayonoti (mavjud bo'lsa) → topilmalar (qisqa ro'yxat; "Nima uchun" / "Qanday tuzatish" va asoslab qabul qilish — ochiladigan qismda; hech bir topilma yashirilmaydi) → KPI → byudjet → kirish kattaliklari; topilmalar o'ng panelda takrorlanmaydi (o'ng panel — sozlamalar va MCM); 1440×900 va 390×844 da scroll = 0 holatida karta to'liq ko'rinadi, telefonda suzuvchi tugma kartani ham, holat chizig'ini ham yopmaydi; hisob natijasi o'zgarmaydi | Audit UX-06 (21.11.2026) |
| REQ-UXF-011 | "Natija" sarlavhasi bir qator: nom + "Ko'proq" menyusi (`aria-haspopup="menu"`, `aria-expanded`, `role="menu"` / `menuitem`; ↑ / ↓, Enter, Esc — fokus tugmaga qaytadi; tashqariga bosish yopadi): JSON / Excel / CSV eksport, "Hisob faylini ochish" (mavjud `data-io-act` delegatsiyasi), "Kalibrlash nuqtalari", "Hisobot shakli va rekvizitlar", "Hisob sozlamalari"; natija qadamida "Hisobot" so'zli ko'rinadigan tugma — bitta (qadamning yagona asosiy tugmasi; qadam ko'rsatkichi hisobga kirmaydi), ko'p chiqishli natija ekranida ham; Ctrl+P avvalgidek A4 hisobotni chop etadi | Audit UX-07 (21.11.2026); `docs/PLAN.md` P22 ("Hisobot" bitta joyda) |
| REQ-UXF-012 | "Tushuntirish" bloki — deterministik, AI'siz va AI yoqilmagan holatda ham mavjud: `explain(result, spec, { lang })` faqat tayyor natijadan bandlar tuzadi (linter topilmalari — mavjud matnlar; byudjetda eng katta hissa va A / B tur ulushi; k ning sababi — ν_eff va qoida yoki yondashuv; MCM holati — `result.mcm.reasons`; qaror qoidasi holati); yangi son chegara yo'q, yangi hisob yo'q, kirish o'zgartirilmaydi; sonlar hisobot qatlami yaxlitlashi bilan (ulush — 1 o'nlik xona); barcha rejimlar (GUM — ko'p nuqtali hisobda faqat joriy nuqta, nuqta almashsa yangilanadi; ko'p chiqishli, regressiya, top-down, namuna olish, sifatli test, mikrobiologiya — BETA belgisi bilan, tibbiy); rejimda manba bo'lmasa band chiqmaydi; natija ekranida topilmalardan keyin, standart holatda yopiq; bosma hisobotga kirmaydi | P22-7 (audit AI-01); egasi qarori R-28 (2), 2026-11-30 |
| REQ-UXF-013 | "O'xshash shablonlardan manba taklifi" (B tur qadami) — deterministik, AI'siz: `suggestSources(state, templates)` bir xil `evaluationMode` va kamida bitta umumiy kirishli (belgi va birlik: ikkala tomonda birlik bo'lsa aniq mos, biri yo'q bo'lsa "birlik tekshirilmagan" belgisi) shablonlardan manba nomi, turi va taqsimotini taklif qiladi; natijada son maydoni yo'q; tartib APPROVED → REVIEWED → builtin DRAFT ("qoralama shablondan" belgisi), `AI_DRAFT` / foydalanuvchi DRAFT / RETIRED qatnashmaydi; kalibrlanayotgan asbobga bog'langan MPE / `specification` manba taklif qilinmaydi (savolga javobsiz — qo'shib bo'lmaydi); manba qiymatsiz qo'shiladi (`halfWidth: ''`, `sourceId: 'template_suggestion'`), audit zanjirida | P22-7 (audit AI-02); `CLAUDE.md` (MPE qoidasi); egasi qarori R-28 (1) c (2026-11-30) |
| REQ-UXF-014 | "B tur" qadami — ixcham jadval (≥ 720 px): haqiqiy `<table>` (yashirin `<caption>`, `<th scope="col">`), ustunlar: manba (nom + kichik belgilar: reestr sertifikati, drift, shablon izohi, "ixtiyoriy", AI / shablon taklifi, `tpl_point_ignored` / `tpl_k_required` — ikonka + `title` / `aria-label`), parametr, taqsimot, kiritilgan qiymat (`a` / `U` / `d` / `x` belgisi bilan; ifoda — "= qiymat"; xato — `tb-bad` + `aria-invalid`), k yoki bo'luvchi, u(xᵢ) (mavjud `compStd` → `Calc.typeB` dan; ko'paytuvchi ≠ 1 — "×m"; chekli ν — kichik "ν = …" belgisi, ∞ da yo'q; alohida ν ustuni yo'q), birlik, amallar ("Tahrirlash", o'chirish); kiritilgan tartib; qatorni bosish / Enter / Space — mavjud varaq (karta tanasi), Esc / fon yopadi, fokus "Tahrirlash" ga qaytadi; < 720 px — ixcham ro'yxat (`<ul>`, har element bitta `<button>` + alohida o'chirish); sarlavhada `panel-sub` yo'q, "+ Manba qo'shish" va "Ko'proq" menyusi (reestr, P22-7 taklifi — `#btn-typeb-suggest`, modul bo'lsa; sozlamalar); sozlamalar — ochiladigan bo'lim; 1440×900 da 5-qator scroll = 0 da ko'rinadi; hisob natijasi o'zgarmaydi | Audit UX-13 (21.11.2026); `docs/PLAN.md` P22-4 |
| REQ-UXF-015 | u(xᵢ) birligi: `comp.unit` → `state.units[param]` (Ma'lumotlar qadami) → yo'q bo'lsa "birlik?" belgisi (`aria-label` "Birlik ko'rsatilmagan"; bosilganda varaq va birlik maydoniga fokus); ikkalasi bor va matn sifatida farq qilsa — ogohlantirish belgisi (faqat ko'rinish; konvertatsiya / o'lchamlik tekshiruvi qo'shilmaydi); varaqda birlik maydoni barcha taqsimotlarda (normal / log-normal da k bilan yonma-yon); u_B yig'indilari parametr birligi bilan | Audit UX-13 (21.11.2026); `docs/PLAN.md` P22-4 |
| REQ-UXF-016 | Shablonlar katalogi ilova qobig'i ichida — yorliq paneli `#tab-templates` (alohida `#templates-screen` yo'q): chap menyu (aynan 9 band; "Shablonlar" bandi shu yorliqda faol), yuqori panel va Ctrl+K saqlanadi; GUM stepper'i ko'rinmaydi; ochish faqat `window.switchTab('templates')` orqali (`App.showScreen('templates')` — moslik); "← Orqaga", ichki til tanlovi, "Laboratoriya sozlamalari" va "Ma'lumotlar" tugmalari yo'q; yangi `btn-primary` yo'q. Filtrlar (sof `src/ui/tpl/filter.js`): Soha (`section`), Laboratoriya turi (`domain`), Holat (`status`; AI_DRAFT → Qoralama; `origin: 'example'` → Namuna), Usul (`evaluationMode`; yo'q — GUM) — `<fieldset>` + `<legend>`, `aria-pressed`, har qiymat yonida soni (boshqa filtrlar va qidiruv hisobga olinadi; 0 — ko'rinadi, `disabled`), telefonda `<details>`; qidiruv bilan VA; holat faqat xotirada; bo'sh bo'lim chiqmaydi; bo'sh natija — xabar + "Filtrlarni tozalash". Bo'lim ichida saralash: APPROVED → REVIEWED → DRAFT / AI_DRAFT → Namuna → RETIRED, `labCount` kamayishida (`null` oxirida), `id` raqamli; barqaror. Karta: ixcham validatsiya belgisi (to'liq matn `title` / `aria-describedby` va "Batafsil" da), usul belgisi (mikrobiologiya — BETA) | Audit UX-12 (21.11.2026); `docs/PLAN.md` P22-5 |
| REQ-UXF-017 | Katalog kartasidagi formula o'qiladigan ko'rinishda (`src/ui/tpl/formula.js::formulaHTML` — faqat ko'rinish): ajratish dvigatelning `splitFormula` / `tokenize` funksiyalari orqali; `*` → `·` (U+00B7), `-` → `−` (U+2212), `pi` → π, `sqrt(…)` → `√(…)`, `^n` (butun son yoki bitta identifikator) → `<sup>`, oxiri raqamli yoki `_` li identifikator → `<sub>`, yunoncha nomlar → harf; `/`, qavslar va bo'sh joylar manbadagidek aynan saqlanadi (faqat belgi almashadi — zich yoki bo'sh joyni dastur o'zi qo'ymaydi; ko'rinish amallar tartibini noto'g'ri ko'rsatmasligi kerak — egasi qarori 2026-12-01); tokenizator qabul qilmasa — xom matn; har bir matn bo'lagi escape qilinadi (teglar faqat `<sub>`, `<sup>`); xom matn `title`, `aria-label`, `data-formula-raw` da. **Shablon fayllari va xeshi (`templateHashOf`) o'zgarmaydi** — `templates/validation/builtin.json` qayta yaratilmaydi | Audit UX-12 (21.11.2026); `docs/PLAN.md` P22-5 |
| REQ-UXF-018 | Atamalar lug'ati `docs/GLOSSARY.md`: jadval (atama uz \| ru \| en \| taqiqlangan sinonimlar \| manba); ingliz atamasi manbasi — `docs/references/` dagi hujjat bandi; uz / ru shakllari — "loyiha qarori, egasi tasdiqlaydi" (repoda yo'q standart raqami yozilmaydi). Kanonik shakl: "A tur" / "B tur" (ru — «тип A» / «тип B», lotin harfi; en — "Type A" / "Type B"); ru «заключение о соответствии» (ГОСТ ISO/IEC 17025-2019 7.1.3, 7.8.6 — egasi bergan havola). Taqiqlangan sinonimlar ro'yxati testda **lug'at faylidan avtomatik o'qiladi** (kodda nusxasi yo'q); har tildagi lug'at qiymatlarida (`src/js/i18n*.js`) taqiqlangan shakl uchramaydi; istisno — faqat kalit nomi va izoh bilan. Mavjud matnlar kanonik shaklga keltirilgan (ma'no o'zgarmagan) | Audit UX-10 (21.11.2026); `docs/PLAN.md` P22-6a |
| REQ-UXF-019 | Foydalanuvchi ekranida texnik so'zlar yo'q: "IndexedDB", "ENGINE_VERSION", "localStorage", "sessionStorage", "lokal rejim" — "brauzer xotirasi" / "ro'yxatdan o'tmagan rejim"; yuqori paneldagi hisob ID (`#crumb-calc`) va Bosh sahifa pastidagi dvigatel versiyasi olib tashlangan. Ular **"Hisob haqida" oynasida** (ⓘ, `#btn-calc-info` → `#calc-info`): hisob ID, yaratilgan vaqt ("o'zgartirilgan" sanasi ko'rsatilmaydi — egasi qarori 2026-12-03), dvigatel versiyasi va build, saqlash joyi, shablon va versiyasi, validatsiya holati. Oyna mavjud dialog uslubida: fokus "Yopish" da, Esc va fon yopadi, Tab oynadan chiqmaydi, fokus ochgan tugmaga qaytadi; tugma ≥ 44 px, `aria-label`, asosiy tugma emas. Tegilmagan: bosma hisobot pasti, A4 hisobotidagi validatsiya qatori (`tplv_report_*`), `validation.html`, admin sahifalari. Ruxsat etilgan kalitlar — testdagi izohli ro'yxat | Audit UX-11 (21.11.2026); `docs/PLAN.md` P22-6a |
| REQ-UXF-020 | O'nlik ajratgich — FAQAT ko'rsatish qatlami (egasi qarori 2026-12-01): laboratoriya sozlamasi `decimalSep` (`auto` \| `comma` \| `point`); `auto` — til bo'yicha (uz, ru — vergul; en — nuqta), til almashganda ko'rinish yangilanadi. Sof funksiyalar `src/report/number-format.js` (`localizeNumber`, `resolveSep`, `listSep`, `localizeList`); hisobot bo'limlari `createSections(env)` ga berilgan `env.decimalSep` orqali, ekran — `Calc.fmt` / `Calc.fmtSci` (`window.UCDecimal`). Vergul rejimida sonlar ro'yxati `;` bilan ajratiladi. **Nuqta rejimida hisobot HTML'i avvalgisi bilan bayt darajasida bir xil** (tayanch barmoq izi asos commit'da yaratilgan). O'zgarmaydi: hisob, `roundResult().resultText` (kanonik, nuqta bilan), kiritish maydonlari (vergul ham, nuqta ham qabul qilinadi), `data-*` atributlari, SVG koordinatalari, eksport (`uc-calc/1` JSON va `.xlsx` — doim nuqta; `.csv` — til bo'yicha, `decimalSep` dan mustaqil — egasi qarori 2026-12-03); sozlama `labToEngineSettings` ga kirmaydi, hisob hujjatiga va Firebase'ga yozilmaydi | Audit UX-15 (21.11.2026); egasi qarori 2026-12-01; `docs/PLAN.md` P22-6a |
| REQ-UXF-021 | Laboratoriya turi (`labType`: `''` \| `testing` \| `calibration`) — laboratoriya sozlamalari oynasining eng tepasida. Standart hisobot shakli: foydalanuvchi shaklni o'zi tanlagan bo'lsa (`formChosen`) — shu ustun; aks holda `testing` → `test_report`, `calibration` → `calibration_certificate`, bo'sh → `DEFAULT_FORM` (avvalgidek). Migratsiya: eski yozuvda `form` bor, `formChosen` yo'q — faqat `form !== DEFAULT_FORM` bo'lsa tanlangan. Shablonlar katalogida "Laboratoriya turi" filtri shu qiymat bilan ochiladi (bir marta; foydalanuvchi tozalashi mumkin). Shaxsiy ma'lumot emas; Firebase'ga yozilmaydi; dvigatelga o'tmaydi | Audit VAL-03 (21.11.2026); `docs/PLAN.md` P22-6a |
| REQ-UXF-022 | Birinchi kirish yo'riqnomasi: foydalanuvchi Bosh sahifaga (`dash`) birinchi marta kelganda va `uc_tour_v1` belgisi yo'q bo'lganda bitta markaziy `<dialog id="tour">` ochiladi (tanishtiruv sahifasi, `#lab` va `ai.html` da ochilmaydi). 4 qadam (Bosh sahifa; Model; Ma'lumotlar va B tur; Natija va Hisobot), har birida ko'pi bilan 2 gap, atamalar `docs/GLOSSARY.md` shaklida; "1 / 4" hisoblagichi, "Orqaga", "Keyingi" / "Tugatish", "O'tkazib yuborish". Popover / yorituvchi qatlam, rasm va animatsiya yo'q. Fokus dialog ichida qoladi, ochilganda sarlavhada, yopilganda "Yangi hisob" kartasida; Esc = o'tkazib yuborish; tugmalar ≥ 44 px; "Keyingi" `data-primary` emas. Yopilganda `uc_tour_v1 = 'done'` (sana yo'q; Firebase'ga yozilmaydi); brauzer xotirasi ishlamasa xato bermaydi va bir seansda bir martadan ko'p chiqmaydi. Qayta ko'rsatish — Bosh sahifadagi "Qisqa yo'riqnoma" havolasi; chap menyuga band qo'shilmaydi (9 band). Sof model `src/ui/tour/model.js` (`shouldShowTour`, `nextStep`, `prevStep`) | Audit UX-16 (21.11.2026); `docs/PLAN.md` P22-6b |
| REQ-UXF-023 | Tanishtiruv sahifasida auditoriya bo'yicha 3 blok (kalibrlash laboratoriyasi; sinov laboratoriyasi; tibbiy va mikrobiologiya laboratoriyasi) — ma'lumotdan quriladi: `src/ui/home/model.js::audienceBlocks(stats, methods)` → `[{ id, items: [{ key, verified, beta }] }]`; usullar `METHODS` dan, `verified` — `method-advisor.js` dan (tekshirilmagan — "(tekshirilmagan)" belgisi; mikrobiologiya — BETA + mavjud `mt_beta_note`); sonlar faqat `landingStats` dan; standart shifrlari matnda qo'lda yozilmaydi — konstantalardan (`STD_ISO_11352`, `STD_ISO_21748`, `LANDING_STD`), matnda `{std}`. "Qanday ishlaydi" bo'limi P22-1 oqimiga mos (Model yoki shablon → Ma'lumotlar va B tur → Natija va hisobot). P20 qoidalari bloklarga ham tegishli ("bepul", "ochiq kod", "MIT", "to'liq mos" yo'q). Joylashuv: 1440 px — 3 ustun, 720–1179 px — 2, telefon — 1; faqat tokenlar, inline uslub yo'q | Audit UX-14 (21.11.2026); `docs/PLAN.md` P22-6b |
| REQ-UXF-024 | "Tushuntirish" bloki bosma hisobotga **ixtiyoriy ilova** (egasi qarori 2026-12-01): `#rs-report-dialog` da shakl tanlovidan keyin belgi "Tushuntirishni ilova sifatida qo'shish" (izohi: "Avtomatik izoh, natijaga ta'sir qilmaydi"); **standart holatda o'chiq**; holat hujjat darajasida — `sessionStorage` `uc_report_doc_v1.explainAnnex` (`localStorage` / `uc_report_lab_v1` ga, Firebase'ga yozilmaydi; shakl tanlovini o'zgartirmaydi; xotira ishlamasa — xato yo'q, belgi o'chiq). Ilova hisobot ramkasi ichida, asosiy mazmundan keyin, yangi sahifadan (`break-before: page`), pastki qism har sahifada; sarlavha "Ilova. Natijaning avtomatik tushuntirishi" va belgi "Avtomatik izoh — natijaga ta'sir qilmaydi, rasmiy xulosa emas. Hisob hujjati va uning xeshiga kirmaydi."; ko'p nuqtali hisobda — faqat joriy nuqta ("Nuqta N / M uchun"). Mazmun — ekrandagi blok bilan bir xil model (ustun manba, A / B tur ulushi, k sababi, topilmalar `w_` / `why_` / `fix_`), sonlar yaxlitlangan va laboratoriya o'nlik ajratgichi bilan (vergul rejimida ro'yxat `;` bilan). `src/report/` `src/ui` ni import qilmaydi (mazmun UI qatlamida tayyorlanadi). O'zgarmaydi: hisob, `draftReasons` (QORALAMA / Yakuniy, RASMIY EMAS), `uc-calc/1` eksporti, `jcsHash`, QR; ilovasiz hisobot HTML'i bayt darajasida avvalgidek. Rejimlar: ekranda "Tushuntirish" bor joylarning hammasi (GUM — bitta va ko'p chiqishli, oshkormas model; regressiya; top-down; maxsus rejimlar); tushuntirish yo'q holatda belgi `disabled` + izoh. Ko'p chiqishli natijada (ekran va ilova) — korrelyatsiya yoritilmasligi haqida bitta info band (JCGM 102:2011 matritsasiga yo'llanma; egasi qarori 2026-12-03). AI matni ilovaga kirmaydi | `docs/PLAN.md` P22-9; egasi qarori 2026-12-01 |
| REQ-UXF-025 | U-01: ilovaning o'z holati "eski versiya ma'lumoti" deb ko'chirilmaydi. Toza profilda ilova yaratgan holat `stateOrigin: 'app'` belgisi bilan yoziladi ("Yangi hisob" da saqlanadi); `migrateLegacy` belgili holatda hech narsa yozmaydi (`status: 'current'`: yozuv, zaxira kaliti, migratsiya belgisi, audit, bildirishnoma — yo'q). P04 gacha bo'lgan haqiqiy ma'lumot (belgisiz; ilova uni o'qib qayta yozganda ham belgi qo'shilmaydi) — avvalgidek ko'chiriladi, bir marta; `uc_state_v2_backup`, mavjud migratsiya belgisi va allaqachon ko'chirilgan yozuvlar o'zgarmaydi; avval yaratilgan yozuvlar o'chirilmaydi | `docs/PLAN.md` P26 (avvalgi P22-8); egasi qarorlari 2026-12-08 (Q-26a…c) |
| REQ-UXF-026 | Saqlangan hisob yozuvi — ish (`seriesId`) va versiya (`revision`): `title` (ixtiyoriy, ≤ 120 belgi), `mode` (`uc-calc/1` rejimlari), `createdAt`, `updatedAt`, `engineVersion`, `savedBy` (faqat rol). Yangi yozuv ichida JSON eksport bilan aynan bir xil `uc-calc/1` hujjati — barcha rejimlar (GUM, ko'p chiqishli, regressiya, top-down, maxsus rejimlar) bitta omborda. Yozuv faqat foydalanuvchi "Saqlash…" ni bosganda yaratiladi ("Hisoblash" da emas); saqlangan ishni qayta saqlash — yangi versiya, avvalgi versiya o'zgarmaydi va yo'qolmaydi (ISO/IEC 17025:2017 §7.5.2 — unverified); mazmun va nom o'zgarmagan bo'lsa versiya yaratilmaydi. Sxema 3 → 4 (`migrateSchema`): eski GUM yozuvlari — har biri alohida ish, 1-versiya, nomsiz; hech biri o'chirilmaydi. Nomlash versiya yaratmaydi (audit `rename`); o'chirish — butun ish yoki bitta versiya, audit yozuvi mazmunsiz (id, ish, versiya, rejim, format, xesh; kim — rol; qachon). Firebase'ga yozilmaydi | `docs/PLAN.md` P26 (avvalgi P22-8); egasi qarorlari 2026-12-08 (Q-26a…c) |
| REQ-UXF-027 | "Saqlangan hisoblar" ekrani — qobiq ichidagi yorliq (`#tab-saved`; mavjud menyu bandi, menyu 9 band): qidiruv (nom, formula, shablon ID), filtrlar (rejim; shablonli / shablonsiz; sanalar oralig'i) va saralash (o'zgartirilgan sana — standart) — sof model `src/ui/saved/filter.js`, holat faqat xotirada; har ish — bitta qator (nom / formula / rejim nomi, rejim va shablon nishonlari, o'zgartirilgan sana, "Versiyalar (N)"); amallar: Ochish, Nusxa olish (yangi ish), Eksport (`uc-calc/1` — aynan saqlangan hujjat), Nomini o'zgartirish, O'chirish (tasdiq dialogi); "Hisob faylini ochish" — fayl yangi ish sifatida saqlanadi, qayta hisob natijasi nishon bilan. Natija raqamlari ro'yxatda ko'rsatilmaydi; foydalanuvchi matni DOM ga faqat escape qilinib; bo'sh holat matni va "Yangi hisob" havolasi; < 720 px — ro'yxat; panelda va dialogda `btn-primary` yo'q; dialoglar ilova ichida (fokus, Esc, fokus qaytadi). Saqlash / o'qish xatosi — xato bildirishnomasi. Bosh sahifadagi "So'nggi hisoblar" — barcha rejimlar, ish bo'yicha bitta qator, "Hammasi" havolasi | `docs/PLAN.md` P26 (avvalgi P22-8); egasi qarorlari 2026-12-08 (Q-26a…c) |
| REQ-UXF-028 | Saqlangan hisobni ochish: o'z rejimining ekranida, fayldan ochish bilan bitta yo'l (xesh tekshiruvi → muharrir → joriy dvigatelda hisob). Saqlangan versiya boshqa `ENGINE_VERSION` da hisoblangan bo'lsa — kirish ma'lumotlari tiklanadi, natija qayta hisoblanadi va izoh ko'rsatiladi: "Dvigatel versiyasi boshqacha — natija qayta hisoblandi". Muharrirda saqlanmagan o'zgarish bo'lsa — avval tasdiq dialogi (o'zgarish yo'q bo'lsa so'ralmaydi). Eksport → import → saqlash → eksport: hujjat bayt darajasida bir xil | `docs/PLAN.md` P26 (avvalgi P22-8); egasi qarorlari 2026-12-08 (Q-26a…c) |

## DEP — Ishga tushirish infratuzilmasi: jonli sayt tutun-testi, qaytarish, reliz (P29a)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-DEP-001 | Jonli sayt tutun-testi (`npm run test:live -- --url=…`) saytda hech narsa o'zgartirmaydi: yozuvchi so'rovlar (POST / PUT / PATCH / DELETE) har qanday xostga brauzerdan chiqmasdan to'xtatiladi va ularning yuborilmagani tekshiriladi (Firebase — `firestore.googleapis.com`, `identitytoolkit` … — alohida ko'rsatiladi); `localStorage` / IndexedDB — faqat vaqtinchalik test profilida; `npm test` tarkibida emas | P29a topshirig'i §1.1 |
| REQ-DEP-002 | Tutun-testi `build.json` ni o'qiydi; `--expect-sha` berilsa commit mos kelishi shart (Pages kechikishi uchun cheklangan marta qayta so'raladi: 48 × 15 s); `build.json` yo'q va `--expect-sha` berilmagan — xato emas, "build'siz sayt" deb aniq yoziladi va `?v=` tekshiruvlari o'tkazib yuboriladi | P29a topshirig'i §1.1, §2 |
| REQ-DEP-003 | Tutun-testi `index.html`, `validation.html`, `privacy.html`, `terms.html` ni ochadi: sahifa xatosi yo'q; CSP buzilishi yo'q (`tests/crossbrowser/csp.js` ning mavjud kuzatuvchisi va ikki ma'lum istisnosi — yangi istisno qo'shilmaydi); yig'ilgan saytda har bir mahalliy `.js` / `.css` so'rovida `?v=<shortSha>` | P29a topshirig'i §1.1 |
| REQ-DEP-004 | Tutun-testida bitta etalon hisob brauzerda UI orqali bajariladi (namuna `legacy-density`) va ekrandagi yaxlitlangan y, U, k mavjud verified misol `excel-density` ning Excel katagidagi kutilgan qiymatlari bilan solishtiriladi; kutilgan qiymat test kodida yo'q — `tests/cases/**` dan o'qiladi | P29a topshirig'i §1.1; CLAUDE.md (etalon nuqtalar) |
| REQ-DEP-005 | Tutun-testida Monte-Karlo Web Worker'i (yig'ilgan saytda — versiyalangan manzildan) ishga tushadi va natija qaytaradi (kichik qat'iy M; natija baholanmaydi) | P29a topshirig'i §1.1 |
| REQ-DEP-006 | Deploy'dan keyin `smoke` job: jonli saytda tutun-testi uch brauzerda (Chromium, Firefox, WebKit), `--expect-sha` = yig'ilgan commit; `live-smoke.json` — artifact, xulosa — ish sahifasida; muvaffaqiyatsiz bo'lsa job qizil; avtomatik qaytarish yo'q | P29a topshirig'i §1.2 |
| REQ-DEP-007 | Qaytarish (rollback): `deploy.yml` ning qo'lda ishga tushirishida ixtiyoriy `ref` (teg yoki commit) — aynan shu ref tekshiriladi, yig'iladi (build.json dagi commit — shu ref niki) va joylanadi; `smoke` shu commit bilan tekshiradi | P29a topshirig'i §1.3 |
| REQ-DEP-008 | Reliz faqat qo'lda (`release.yml`): testlar o'tgan commit'ga `v<version>` teg va GitHub Release; reliz matni — `scripts/release-notes.js` (CHANGELOG ning oldingi reliz tegidan keyingi bo'limlari, `ENGINE_VERSION`, build SHA, validatsiya hisoboti havolasi); yozish ruxsati (`contents: write`) faqat shu workflow'ning `release` job'ida | P29a topshirig'i §1.4 |
| REQ-DEP-009 | GitHub Actions `uses:` havolalari to'liq commit SHA (40 belgi) bilan qotirilgan, izohda versiya; mahalliy `./` workflow'lar bundan mustasno; `.github/dependabot.yml` (`github-actions`, haftalik) | P29a topshirig'i §1.5; P13 qoldig'i |
| REQ-DEP-010 | Deploy'dan keyingi qo'lda tekshiruvlar (IQ / OQ): Safari (macOS / iOS) va haqiqiy telefon; konsoldagi Firestore qoidalari repodagi `firestore.rules` bilan bir xilligi; Firebase kirishi — ro'yxat `docs/DEPLOY.md` §5 da, natija PQ protokoliga yoziladi | P29a topshirig'i §1.6, §1.7; R-29 |

## APR — Ichki shablonlarni tasdiqlash paketi (P28)

| ID | Talab | Kelib chiqishi |
|---|---|---|
| REQ-APR-001 | Tasdiqlash yozuvi formati `uc-approval/1` (`schemas/approval.schema.json`; `templates/approvals/<templateId>.json` — egasi to'ldiradi): `templateId`, `templateVersion`, `templateHash`, `standards[]` (shifr, nashr, band), `openQuestions[]` javoblari (uch tilda), `verifiedCase`, `uutInput`, `steps[]` (`to`, `role`, `date`, `note`, `checklist`); `role` — login yoki lavozim, F.I.Sh. emas (taqiq maydon tavsifida); noma'lum maydon rad etiladi; namuna `_example.json` haqiqiy shablonga bog'lanmagan | P28 §1.1; CLAUDE.md — shaxsiy ma'lumotlar |
| REQ-APR-002 | Tasdiqlash paketlari `docs/templates/approval/<id>.md` + `README.md` avtomatik yaratiladi (`node scripts/approval-packet.js --write`), deterministik, qo'lda tahrirlanmaydi; eskirgan paket — `npm test` xatosi; har paketda xulosa, standartlar, 7 ta avtomatik tekshiruv ("avtomatik — o'tdi / o'tmadi"), APPROVAL_CHECKLIST bandlari ID bilan, ochiq savollar (`blocking`), "REVIEWED / APPROVED ga tayyor" satrlari; paket shablonni o'zgartirmaydi va nashr yilini o'ylab topmaydi | P28 §1.2 |
| REQ-APR-003 | Paketdagi formula qayta tahlil qilinmaydi: o'qiladigan ko'rinish — `src/ui/tpl/formula.js::formulaHTML` (dvigatelning `tokenize` orqali), manba matni aynan ko'rsatiladi; matn ekvivalenti tokenlari manba formulasi tokenlari bilan mos | P28 §1.2; P22-5 |
| REQ-APR-004 | `scripts/approve-template.js <id> [--dry-run]` faqat yozuvda bor qadamni qo'llaydi; holat FAQAT `interpreter.js::transition()` orqali o'zgaradi (`by` = `role`, `at` = `date`, `note`); nashr / band `standards[]` ga, javoblar `sourceNote` ga yoziladi; shablonga boshqa maydon qo'shilmaydi; `--dry-run` hech narsa yozmaydi | P28 §1.3; egasi qarori 2026-12-08 |
| REQ-APR-005 | Rad etish (aniq sabab kodi bilan, hech narsa yozilmaydi): `templateHash` mos emas; `blocking` savol yopilmagan; nashr yili bo'sh yoki standart ko'rsatilmagan (Q-28c — REVIEWED ga ham); APPROVED da `verifiedCase` yo'q / `verified` emas / shu shablonga bog'lanmagan; BETA rejim; checklist da `false`, to'ldirilmagan yoki noma'lum band; holat o'tishi tartibga zid; tekshiruvchi va tasdiqlovchi `role` bir xil (Q-28a); kalibrlanayotgan asbobga MPE belgili manba bog'langan | P28 §1.3; egasi qarorlari Q-28a, Q-28c; CLAUDE.md — MPE qoidasi |
| REQ-APR-006 | APPROVAL_CHECKLIST bandlari barqaror ID ga ega (`C<bo'lim>.<tartib>`); ro'yxat hujjatdan o'qiladi (kodda nusxa yo'q); REVIEWED — C1.\*, APPROVED — C2.\*–C4.\*; har rad etish kodi hujjatda yozilgan | P28 §1.5 |
| REQ-APR-007 | Birinchi nomzodlar ro'yxati (README boshida) `scripts/lib/template-cases.js` dan o'qiladi; ichki shablonning APPROVED holati ma'nosi (Q-28b: "platforma egasi tomonidan manba bilan tekshirilgan"; laboratoriya o'z usulini o'zi verifikatsiya qiladi) paketlarda va README da yozilgan | P28 §1.4; egasi qarori Q-28b |
| REQ-APR-008 | Claude Code hech bir ichki shablon holatini va mazmunini o'zgartirmaydi; tasdiqni egasi qo'yadi. Har ichki shablonning kutilgan holati `templates/approvals/*.json` dan olinadi (yozuv yo'q — DRAFT; bor — oxirgi qadamning `to` si; har qadam shablon tarixida) — holatni tekshiradigan testlar 'DRAFT' ni qattiq yozmaydi (`tests/tools/expected-status.js`); tasdiqlash testlari muzlatilgan DRAFT nusxalarda ishlaydi; `transition()` qo'yadigan qulf (`DEFAULT_LOCKED`) shablon sxemasidagi `locked` ro'yxatida bor | Egasi qarorlari 2026-12-08 (P28 §4, Q-28d) |
| REQ-APR-009 | C2.1 (egasi qarori Q-28d): APPROVED uchun misol platformadan mustaqil, manbasi kuzatiladigan hisob bilan solishtirilgan (laboratoriya Excel'i, standartning ishlangan misoli yoki qo'lda qilingan hisob); kirish ma'lumotlari namunaviy bo'lishi mumkin. Yozuvning APPROVED qadami izohida asos turi (`standard-worked-example` / `lab-excel` / `manual`) va ma'lumot turi (`real` / `namunaviy`) yoziladi — yo'q bo'lsa rad (`basis_missing`); paket shu qiymatlarni ko'rsatadi (yozuv yo'q — "egasi kiritadi") | Egasi qarori Q-28d, 2026-12-08 |
| REQ-APR-010 | Paket darajasidagi ochiq savollar (`scripts/lib/approval-questions.js`; shablon mazmuniga tegmaydi): `blocking` savol javobsiz — yozuv rad (`blocking_open`); javob yozuvning `openQuestions[]` ida (`P<n>`), qo'llanganda `sourceNote` ga ko'chadi. SP-04: P1 — G1 fixture'ini standart matni bilan egasi solishtiradi (savolda standart mazmuni yo'q — faqat fixture manzili) | Egasi qarori Q-28d, 2026-12-08 |
