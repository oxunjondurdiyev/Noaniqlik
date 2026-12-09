# Metrologik linter qoidalari (`src/engine/linter/`) — ENGINE_VERSION 2.8.0

> Holat: P05a, 2026-11-18. Linter `evaluate()` natijasiga **`result.findings`** ni yozadi. U **hisobni o'zgartirmaydi**: y, u_c, ν_eff, k, U — avvalgidek (55 ta test misolida 2.3.0 bilan bayt darajasida bir xil).
> Har bir qoida — alohida modul (`src/engine/linter/rules/*.js`): `{ id, severity, ref, modes, codes, check(spec, result, ctx) → findings[] }`.
> Rejimlar: `GUM`, `REGRESSION`, `TOP_DOWN`, `SAMPLING`, `QUALITATIVE`, `MICRO`, `MEDICAL`; **`MC`** (P06, 2.6.0) — `monteCarlo()` natijasi uchun (§2.2a).
> Matnlar (nima topildi / nima uchun / qanday tuzatish) — `src/js/i18n-linter.js`, uch tilda: `w_<kod>`, `why_<kod>`, `fix_<kod>`.

**Manba belgisi.** `ref` da hujjat nomi va bandi yoziladi. `docs/references/` da **yo'q** hujjatga havola `(unverified)` bilan belgilanadi (ISO/IEC 17025, ISO 5725-2:2025 — litsenziyalangan nusxa egasida, jadval bilan solishtiruv kutilmoqda). ILAC P14:09/2020, ILAC G8:09/2019 va JCGM 106:2012 repoda bor; JCGM GUM-6:2020 — qaydnoma (`docs/references/JCGM_GUM-6_2020-NOTES.md`, P30); COOMET R/GM/32:2017 — qaydnoma (`docs/references/COOMET_R_GM_32_2017-NOTES.md`, 2026-12-09) — ularga havolalar P05b da PDF bilan solishtirilgan. Hech bir manbasi repoda bo'lmagan qoida/kod — `unverified: true` (jadvalda ❔).

**Gemini hisoboti** (`docs/audit/gemini-audit-2026-11.md` §9) faqat g'oyalar manbai bo'ldi; har bir qoida quyidagi manba bandlari bilan mustaqil tekshirildi (matn `docs/references/` dagi PDF lardan).

## 1. Topilma (finding)

```js
{ id, rule, code, severity: 'error'|'warning'|'info', ref, mode, param?, source?, value?, unverified? }
```

- `id` — barqaror kalit (`<qoida>/<kod>:<kirish>/<manba>`); "asoslangan holda qabul qilish" shu id bo'yicha saqlanadi.
- Tartib: error → warning → info.
- `error` qabul qilinmaguncha hisobot **"RASMIY EMAS"** suv belgisi bilan chiqadi.

## 2. Qoidalar

### 2.1. X1–X12

| Qoida | Kod | Daraja | Rejim | Ref | Nima tekshiriladi | Tuzatish |
|---|---|---|---|---|---|---|
| **X1** | `x1_mpe_in_budget` | error | GUM | JCGM 100:2008 3.4.5, F.2.4.2; ILAC P14:09/2020 §5.4; JCGM 106:2012 §7.6.5; COOMET R/GM/32:2017 §8.3.1 | Kalibrlanayotgan asbobning ruxsat etilgan xatosi (MPE) byudjetda: (a) B tur manbaning yarim kengligi muvofiqlik uchun kiritilgan MPE bilan bir xil (son yoki ifoda); (b) kalibrlash konteksti (model turi "xato" yoki MPE kiritilgan) va manba nomi "MPE / ruxsat etilgan xato / допускаемая погрешность / permissible" ga o'xshaydi. Etalon / kalibrator nomli manba — istisno (F.2.4.2: o'lchash vositasining MPE si qonuniy manba) | Manbani byudjetdan chiqarish; MPE — faqat muvofiqlik maydonida |
| **X2** | `x2_certificate_divisor` | warning | GUM | JCGM 100:2008 4.3.3, 4.3.4; EA-4/02 M:2022 §3.3.2 (a) | Sertifikat manbasi (nom yoki `kind: 'certificate'`) normal taqsimotda k = 1 yoki k ≈ √3 bilan | Sertifikatdagi U va k ni kiritish |
| | `x2_certificate_rect` | info | GUM | JCGM 100:2008 4.3.3, 4.3.7 | Sertifikat manbasi to'g'ri burchakli taqsimotda (√3) | U (k) berilgan bo'lsa — normal + k |
| **X3** | `x3_hysteresis_double` | warning | GUM | JCGM 100:2008 4.3.10, F.2.2.2 | Histerezis ikki marta: (i) ↑/↓ o'qishlar bor, A tur barcha o'qishlardan, histerezis qo'lda ham qo'shilgan; (ii) ↑/↓ rejimi (avtomatik h/2) + qo'lda histerezis | Qo'lda manbani olib tashlash yoki ↑/↓ rejimi |
| **X4** | `x4_correlation_ignored` | warning | GUM | JCGM 100:2008 5.2.2, 5.2.3, 5.2.5, F.1.2.2 | Juftlangan qatorlarda \|r\| > 0,5 **va** r statistik ahamiyatli (t-test, α = 0,05), lekin "juftlangan" o'chiq | "Juftlangan" ni yoqish |
| | `x4_shared_reference` | warning | GUM | JCGM 100:2008 5.2.4, F.1.2.3; EA-4/02 M:2022 Appendix D (D4) | Ikki kirishda bir xil nomli etalon / sertifikat manbasi, B tur kovariatsiya 0 | Kovariatsiyani kiritish |
| **X5** | `x5_resolution_divisor` | warning | GUM | JCGM 100:2008 F.2.2.1, 4.3.7 | Rezolyutsiya manbasi: 'rect' ga to'liq qadam δ yoki 'resol' ga δ/2 kiritilgan (δ kuzatuvlarning o'nlik xonalaridan olinadi) | δ + 'resol' yoki δ/2 + 'rect' |
| | `x5_resolution_distribution` | warning | GUM | shu | Rezolyutsiya manbasi normal / uchburchak / arksinus taqsimotda | 'resol' yoki 'rect' |
| | `x5_resolution_rect` | info | GUM | shu | Rezolyutsiya 'rect' bilan, δ ni kuzatuvlardan aniqlab bo'lmadi | a = δ/2 ekanini tekshirish |
| | `x5_unusual_divisor` | warning | GUM | JCGM 100:2008 4.3.3, 4.3.4 | Normal taqsimotda k < 1 yoki k > 4 | To'g'ri k |
| **X6** | `unit_budget`, `unit_output`, `unit_affine`, `unit_pow` | warning | GUM | JCGM 100:2008 5.1.3; JCGM GUM-6:2020 §5.5 (P30: avval §11 — xato) | Dvigatelning o'lchamlik tahlili (P03) — kodlar o'zgarmagan | Birlikni o'tkazish / ko'paytuvchi |
| | `x6_source_units_differ` | warning | GUM | shu | Manba birligi kirish birligidan (yoki shu kirishning boshqa manbasidan) farq qiladi — masshtab ham (mK va K), ko'paytuvchi 1 | Birlikni o'tkazish / ko'paytuvchi |
| **X7** | `x7_k2_low_dof` | warning (ν_eff < 10) / info (10 ≤ ν_eff < 30) | GUM | EA-4/02 M:2022 §5.1, §5.3, §5.5, Appendix E; JCGM 100:2008 G.6.6 | k = 2 qat'iy, ν_eff < 30 | k = t(ν_eff) yoki ko'proq kuzatuv / s_p |
| | `x7_k2_few_observations` | warning | GUM | shu | k = 2 qat'iy, A tur ulushi > 30 % va n < 10 | shu |
| **X8** | `zero_u` | **error** | GUM, TOP_DOWN, SAMPLING, MICRO, MEDICAL | JCGM 100:2008 3.3.1, F.2.2.1 | U = 0 yoki u_c = 0 | B tur manbalarni kiritish |
| | `below_cmc` | **error** | GUM | ILAC P14:09/2020 §5.5; EA-4/02 M:2022 Appendix A | U < CMC (dastur U ni avtomatik almashtirmaydi) | Byudjetni tekshirish; asoslab qabul qilish |
| | `zero_s` | info | GUM | JCGM 100:2008 F.2.2.1 | s = 0, rezolyutsiya manbasi bor | — (s_p tavsiya) |
| | `x8_zero_s_no_resolution` | warning | GUM | JCGM 100:2008 F.2.2.1 | s = 0, shu kirish uchun rezolyutsiya manbasi yo'q | Rezolyutsiya manbasini qo'shish |
| **X9** | `x9_too_many_digits` | warning | barcha (hisobot qatlami) | JCGM 100:2008 7.2.6; ILAC P14:09/2020 §5.3 | Chop etiladigan U ikki qiymatli raqamdan ko'p | Yaxlitlash |
| | `x9_decimals_mismatch` | warning | barcha | shu | y va U o'nlik xonalari mos emas | y ni U ning oxirgi xonasigacha |
| **X10** | `x10_no_drift` | info | GUM | EA-4/02 M:2022 Appendix C (C3), S2.4, S3.4, S4.4 | Etalon manbasi bor, drift / uzoq muddatli barqarorlik manbasi yo'q | Driftni qo'shish yoki sertifikat U siga kirganini tekshirish |
| **X11** | `x11_double_counting` | warning | TOP_DOWN | Nordtest TR 537 ed. 4 §3.2 (p. 10); QUAM:2012 §7.6.2 d), §7.7.1 | Asos (R_w / s_R / bias) qamragan omil qo'shimcha hissa sifatida yana qo'shilgan. **Hissa hisobda qoladi** (egasi qarori, R-20) | Qatorni olib tashlash yoki asoslab qabul qilish |
| **X12** | `x12_empirical_bias` | warning | TOP_DOWN | QUAM:2012 §7.9.2–7.9.3 (p. 21) | Empirik kattalikda bias, "tayanch qiymat usuli" javobsiz — hissa **qo'shiladi** (konservativ) | Savolga javob berish |
| | `x12_bias_excluded` | info | TOP_DOWN | QUAM:2012 §7.9.2 | `referenceMethod: 'other'` — hissa chiqarilgan | — |

X9 hisobot qatlami satrlarini tekshiradi: `lintReported({ y, U })`. Hisobot har bir GUM natijasini chop etishdan oldin o'z yaxlitlagan satrlarini shu qoidadan o'tkazadi (o'z-o'zini tekshirish).

**X11 va X12** P09 da `src/engine/topdown/` ning `warnings[]` da edi. P05a da linterga ko'chirildi; xatti-harakat va egasi qarorlari (2026-11-17, RISKS R-20) aynan saqlangan. Hissani qo'shish / chiqarish dvigatelda qoladi (`budget[].flag`, `included`); qoida shu belgidan o'qiydi. Eski `warnings[]` maydoni **bir versiya davomida** moslik uchun qoladi (deprecated, 2.5.0 da olib tashlanadi).

### 2.2. Qo'shimcha qoidalar

| Qoida | Kod | Daraja | Rejim | Ref | Nima tekshiriladi | Tuzatish |
|---|---|---|---|---|---|---|
| **A1** | `dominant_source` | info | GUM, TOP_DOWN | EA-4/02 M:2022 §5.2, §5.6, S8.3, S9.14; JCGM 100:2008 G.2.3, G.6.6 | Bitta manba ulushi > 90 % | — (MC bilan tekshirish) |
| **A2** | `n_lt3` | warning | GUM | JCGM 100:2008 E.4.3 (Table E.1), 4.2.4; EA-4/02 M:2022 §5.3, §5.5 | n < 3 (1-usul) | Ko'proq kuzatuv yoki s_p |
| | `n_small` | info | GUM | shu | 3 ≤ n < 5 (P00 kodi) | shu |
| **A3** | `invalid_nu` | **error** | GUM | JCGM 100:2008 G.3.3, G.4.1, G.4.2 | ν ≤ 0 yoki son emas (B tur ν, s_p ning ν_p) — dvigatel uni jimgina ∞ deb oladi | Musbat ν yoki bo'sh (∞) |
| **A4** ❔ | `grubbs_outlier` | info | GUM | ISO 5725-2:2025 §8.3.5, Table 6 (unverified) | Grubbs mezoni (ikki tomonlama, α = 0,05). Qiymat **chiqarilmaydi** | Sababini aniqlash |
| **A5** (P27b) | `welch_correlated_inputs` | info | GUM | JCGM 100:2008 G.4.1, Eq. (G.2b); §5.2.2 Eq. (13) | ν_eff chekli (Welch–Satterthwaite formulasi qo'llangan) VA kamida bitta kirish juftligida korrelyatsiya hadi ≠ 0. G.4.1 formulasi u_c² = Σ u_i²(y) (alohida hissalar yig'indisi, §5.1.3) holi uchun berilgan — korrelyatsiyali holni qamramaydi; ν_eff — taxminiy baho. **ν_eff, k, U o'zgarmaydi** — faqat ma'lumot. Umumlashtirilgan (korrelyatsiyani hisobga oladigan) formula dasturga kiritilmagan (manbasi repoda yo'q — tekshirilmagan). Yangi son chegara yo'q | ν_eff kichik va korrelyatsiya kuchli bo'lsa — MCM intervali bilan solishtirish |
| **M1** | `model_kind_unknown` | warning | GUM | JCGM 106:2012 §7.6.5, §3.3.5, §7.1.1; ILAC G8:09/2019 §1.11, §1.16 | MPE kiritilgan, model turi ko'rsatilmagan — muvofiqlik bayonoti berilmaydi (RISKS R-07) | Model turini tanlash |
| | `model_value_no_nominal` | warning | GUM | shu | Model turi "qiymat", nominal yo'q | Nominalni kiritish |
| **D1** (P05b) | `decision_rule_missing` | warning | GUM | ILAC G8:09/2019 §2.3, §2.6 (ISO/IEC 17025:2017 §7.1.3, §7.8.6.1); JCGM 106:2012 §8 | MPE yoki tolerantlik chegarasi kiritilgan, qaror qoidasi tanlanmagan — muvofiqlik bayonoti berilmaydi | Qaror qoidasini tanlash (oddiy qabul yoki himoya zonasi w = r·U) |
| | `decision_no_agreement` | info | GUM | ILAC G8:09/2019 §2.3, §4.2.3 | Qaror qoidasi tanlangan, mijoz bilan kelishuv raqami yo'q | Kelishuv / shartnoma raqamini kiritish |
| | `decision_invalid` | **error** | GUM | JCGM 106:2012 §8.3.2.2 | Chegaralar noto'g'ri (yuqori ≤ quyi), r son emas yoki himoya zonasi qabul oralig'ini yo'q qiladi (2w > T) | Chegara / r ni tuzatish |
| | `decision_low_tur` | warning | GUM | JCGM 106:2012 §7.6.4, §7.6.5, §8.2.2; ILAC G8:09/2019 §1.13, §5.3 | TUR = T / (2U) < 1 — o'lchash tolerantlikni ajrata olmaydi | Noaniqlikni kamaytirish yoki qoidani qayta ko'rish |
| | `decision_tur_below_4` ❔ | info | GUM | ILAC G8:09/2019 §1.13 (TUR ta'rifi); TUR ≥ 4:1 — amaliyot (unverified) | 1 ≤ TUR < 4 | Himoya zonasini ko'rib chiqish yoki noaniqlikni kamaytirish |
| | `decision_normal_assumed` | info | GUM | JCGM 106:2012 §7.2.3, §7.2.4 | p_c normal taqsimot farazida hisoblangan, lekin ν_eff < 30 | Ehtiyotkorlik bilan talqin qilish |

### 2.2a. Monte-Karlo natijasi uchun qoidalar (P06; rejim `MC` — `monteCarlo()` natijasidagi `findings`)

Bu qoidalar `evaluate()` natijasida chiqmaydi (9 ta etalon nuqtaning GUM topilmalari o'zgarmagan). Manba — JCGM 101:2008 (repoda, verified).

| Qoida | Kod | Daraja | Ref | Nima tekshiriladi | Tuzatish |
|---|---|---|---|---|---|
| **M2** | `mc_nonnormal_correlation` | **error** | JCGM 101:2008 §6.4.8.1, §6.4.8.4 Note, C.5 | Korrelyatsiyalangan kirishlar orasida normal bo'lmagani bor (t — kam kuzatuv, to'g'ri burchakli …) — **MCM natijasi berilmaydi** | "Juftlangan" belgisini olib tashlash (agar juft bo'lmasa); Gauss yaqinlashuvini yoqish; GUM natijasi |
| | `mc_correlation_gaussian_approx` | warning | shu | Laboratoriya sozlamasi bilan guruh N(x, U_x) bilan yaqinlashtirilgan | Natijani yaqinlashuv deb ko'rsatish |
| **M3** | `mc_lpu_not_validated` | warning | JCGM 101:2008 §8.1.1, §8.1.3 (Eq. 19, 20) | d_low yoki d_high > δ — GUM natijasi tasdiqlanmadi; hisobotda MCM intervali natija sifatida chiqadi | MCM intervalini (interval turi, P, M, generator, urug', n_dig bilan) ko'rsatish |
| **M4** | `mc_not_converged` | warning | JCGM 101:2008 §7.9.4 k), §7.9.3 Note 1, §8.2 | Talab qilingan sonli toleransga erishilmadi: adaptiv protsedura M chegarasiga yetdi yoki qat'iy M da tekshiruv uchun δ/5 ta'minlanmadi; erishilgan tolerans hisobotda | n_dig = 1; laboratoriya sozlamasida δ |
| | `mc_variance_undefined` | warning | JCGM 101:2008 §7.6 Note 2, §6.4.9.4, C.6 Note | Kirishga ν ≤ 2 bo'lgan t-taqsimot tayinlangan (n ≤ 3) — u(y) aniqlanmagan, faqat qamrov intervali | n ≥ 4 yoki s_p (usul 2); interval ko'rsatish |
| | `mc_legacy_rng` | info | JCGM 101:2008 C.3.2.1 | Eski generator (xorshift32) bilan takrorlangan natija | Yangi hisobot uchun standart generator |

**M5 — `mcm_required` (P20, P24; `mcm_unsupported` — eskirgan, P27b dan chiqmaydi; rejimlar `GUM`, `MULTIVARIATE`; faqat hisobot / UI qatlamida — `lintMcm(result, mc)`):**

| Qoida | Kod | Daraja | Manba | Shart | Tuzatish |
|---|---|---|---|---|---|
| **M5** | `mcm_required` | warning | JCGM 101:2008 §5.7, §5.8, §8.1.1; JCGM 100:2008 §5.1.2 NOTE; loyiha qarori (2026-11-21) | LPU → MCM qaror qoidasi (`result.mcm.required`, `src/engine/mcm-decision.js`) MCM ni talab qilgan, lekin Monte-Karlo natijasi yo'q (bajarilmagan, bekor qilingan yoki xato). Hisobot "QORALAMA" suv belgisi bilan chiqadi. `evaluate()` bu topilmani chiqarmaydi (u yerda MCM holati ma'lum emas) | Monte-Karlo tekshiruvini bajarish (avtomatik ishga tushadi; `autoMcm: false` bo'lsa — qo'lda) |
| | `mcm_unsupported` | warning | JCGM 101:2008 §5.7, §5.8; JCGM 102:2011 §6.3; loyiha qarori (2026-12-07) | **ESKIRGAN (P27b, ENGINE 2.20.0) — endi chiqmaydi:** 2.18.0–2.19.0 da oshkormas modelda (`state.implicit`) qaror qoidasi MCM ni talab qilganda chiqar edi (MCM yo'q edi). P27b dan oshkormas modelda MCM bajariladi — bajarilmagan / xato (jumladan `implicit_mc_nonconvergence`) bo'lsa oddiy `mcm_required`. Kod va matnlar eski yozuvlar (asoslangan qabul izlari) o'qilishi uchun saqlangan | — |

Qaror qoidasi shartlari (`result.mcm.reasons[].code`): **(a)** 2-tartibli hadlar indeksi > `nonlinThreshold` (0,01) yoki biror c_i = 0; **(b)** bitta normal bo'lmagan manba (to'g'ri burchakli, U-simon, trapetsiya, uchburchak, diskretlik) uchun \|c_i\|·u(x_i) / u_c > **0,50** (nisbat — dispersiya ulushi emas); **(c)** asimmetrik kirish taqsimoti (`exp`, `lognorm`) yoki `settings.physicalBounds` berilgan va \|y − chegara\| < U; **(d)** ν_eff < **6**. A1 (dispersiya ulushi > 90 %, info) bu qoidadan mustaqil va o'zgarmagan.

P24 (2.18.0; egasi qarorlari 2026-12-07): ko'p chiqishli natijada qoida har chiqish uchun alohida (`results[j].mcm`), chiqish formulasida qatnashmagan kirish uchun "(a) c = 0" chiqarilmaydi; MCM xato bilan tugasa (`mc_nonnormal_correlation` …) — bitta chiqishli hisobdagidek `mcm_required`. Oshkormas modelda (a) baholanmaydi (`mcm.unevaluated: ['a']`) va o'zi "talab" emas — faqat (b), (c), (d).

**PB1 — `y_outside_bounds` (P24; rejim `GUM`; `evaluate()` natijasida, ko'p chiqishli hisobda — har chiqishning o'z natijasida):**

| Qoida | Kod | Daraja | Manba | Shart | Tuzatish |
|---|---|---|---|---|---|
| **PB1** | `y_outside_bounds` | warning | project-rule (loyiha qoidasi, P24; fizik chegaraning o'zi — JCGM 101:2008 §5.7, §5.8) | `settings.physicalBounds` berilgan va y < quyi chegara yoki y > yuqori chegara (chegaraning o'zi — ichkarida). Natija kesilmaydi va o'zgartirilmaydi — faqat ogohlantirish | Kiritilgan chegarani va modelni / ma'lumotni tekshirish |

### 2.2b. Vektor natija uchun qoida (P07; rejim `MULTIVARIATE`)

| Qoida | Kod | Daraja | Shart | Manba |
|---|---|---|---|---|
| MV1 | `outputs_correlated` | info | chiqishlar juftida \|r(y_i, y_j)\| > 0,5 — natijalar birgalikda ishlatilsa kovariatsiya hisobga olinishi kerak | JCGM 102:2011 §6.5.2.3 a), EXAMPLE 2; §7.8.2.4 (chegara — loyiha qarori, §4 #24) |
| MV1 | `outputs_singular` | info | U_y singular (λ_min / λ_max < 10⁻⁹) — chiqishlar chiziqli bog'liq; ellipsoid past o'lchamli | JCGM 102:2011 §9.4.2.3 Note 2, §7.8.1.2 Note 6 (chegara — loyiha qarori) |
| MV2 | `implicit_lu_fallback` | info | oshkor bo'lmagan model: U_x ning Cholesky ko'paytuvchisi yo'q (U_x singular) — U_y Annex B o'rniga C = C_y⁻¹C_x, U_y = C·U_x·Cᵀ bilan hisoblangan; topilmada cond₁(C_y). Rejimlar: `GUM`, `MULTIVARIATE` | JCGM 102:2011 §6.3.1.5, Annex B (egasi qarori 2026-11-19) |
| MV3 | `output_settings_ignored` | warning; **error** — e'tiborga olinmaganlar orasida `cmc`, `cmcRows`, `cmcX` yoki `cmcRow` bo'lsa (`OUTPUT_CMC_SETTINGS`) | ko'p chiqishli hisobda (m > 1; oshkormas modelda bir nechta noma'lum ham) **umumiy** `settings` da `OUTPUT_SETTINGS` dan qiymat qolgan (`mpe`, `modelKind`, `nominal`, `range`, `cmc`, `decisionRule`, `guardR`, `decisionStatement`, `tolLower`, `tolUpper`, `agreement`, `decisionPreset`, `physicalBounds`; P27a dan — `cmcRows`, `cmcX`, `cmcRow`) — u hech bir chiqishga qo'llanmaydi. Topilmada ro'yxat (`value`, `settings`); "qiymat bor" ta'rifi — `outputSettingsIn` (bo'sh / `modelKind: 'unknown'` — qiymat emas). `cmc` bo'lsa U < CMC tekshiruvi bajarilmay qoladi → error → hisobot "RASMIY EMAS" (asoslangan qabul mumkin) | project-rule (loyiha qoidasi, P24; egasi qarori 2026-12-08); U < CMC — ILAC P14:09/2020 §5.5 |

### 2.2c. Laboratoriya reestri qoidalari (P11; rejim `GUM`)

L1 faqat reestrdan tanlangan manbalar uchun ishlaydi (`typeB[].registry` nusxasi); qo'lda kiritilgan manbalarda chiqmaydi. Tekshiruv sanasi — `settings.measurementDate` (o'lchash bajarilgan sana; dvigatel soatni o'qimaydi). 9 ta etalon nuqtada bu qoidalar chiqmaydi.

| Qoida | Kod | Daraja | Ref | Nima tekshiriladi | Tuzatish |
|---|---|---|---|---|---|
| **L1** | `standard_expired` | **error** | ILAC P10:07/2020 §2 (p. 6–7); ISO/IEC 17025:2017 §6.4, §6.5 — faqat izohda (unverified) | O'lchash sanasi etalonning amal qilish muddatidan keyin (oxirgi kun — hali amalda). Hisobot "RASMIY EMAS" | Qayta kalibrlash / boshqa etalon; istisnoda asoslab qabul qilish |
| | `standard_expiring` | info | shu | Muddat tugashiga `expiryWarnDays` (standart 30) kun yoki kam qolgan | Kalibrlashni rejalashtirish |
| | `standard_no_validity` | warning | shu | O'lchash sanasi yoki amal qilish muddati yo'q — muddat tekshirilmadi | Sanalarni kiritish |
| | `standard_no_traceability` | warning | ILAC P10:07/2020 §2 (1), (2), Note 3 (p. 6–7) | Akkreditatsiya belgisi / kodi yo'q va yo'l CIPM MRA qamragan NMI emas — kuzatuvchanlik dalili yo'q | Belgini kiritish yoki dalilni (3a / 3b) hujjatlashtirib asoslab qabul qilish |
| | `registry_unauthenticated` | info | loyiha qoidasi (§4 #29) | Reestr yozuvi tizimga kirmasdan (rol `guest`) kiritilgan — audit izida rol `guest`, yozuvda `savedBy: 'guest'` | Admin tizimga kirib, kartochkani sertifikat bilan solishtirib qayta saqlaydi |
| **L2** | `outside_scope` | warning | ILAC P14:09/2020 §4.1 c), §4.2 (p. 6) | X CMC jadvali diapazonidan tashqarida — akkreditatsiya sohasidan tashqarida; CMC bilan solishtirilmaydi | X va kattalikni tekshirish |
| | `cmc_x_missing` | warning | shu | CMC kattaligi tanlangan, X ko'rsatilmagan | "X (CMC uchun)" ni to'ldirish |
| | `cmc_unauthenticated` | info | loyiha qoidasi (§4 #29) | CMC jadvali tizimga kirmasdan (rol `guest`) kiritilgan | Admin tizimga kirib, jadvalni qayta saqlaydi |

| **L3** (P12) | `pt_last_unsatisfactory` | info | ISO 13528:2022 §9 (unverified); §4 #30 (loyiha qoidasi) | Hisob bog'langan PT seriyasining oxirgi raundi qoniqarsiz (baho nusxadan, qayta hisoblanmaydi) | Sabab va tuzatuvchi harakatni tekshirish, kerak bo'lsa hisobot izohida yozish |

U < CMC(X) — mavjud **X8 `below_cmc`** (error): CMC endi jadvaldan avtomatik topilishi mumkin (`settings.cmcRows` + `cmcX`), xatti-harakat o'zgarmagan.

### 2.2d. Regressiyadan olingan kirish qoidalari (P27a; rejim `GUM`)

Faqat "Regressiyadan olish…" orqali qo'shilgan manbalar uchun (`typeB[].regression` nusxasi — P11 reestr nusxasi kabi); qo'lda kiritilgan manbalarda va 9 ta etalon nuqtada chiqmaydi. Hech bir qoida hissani o'zi olib tashlamaydi yoki korrelyatsiyani o'zi qo'shmaydi.

| Qoida | Kod | Daraja | Ref | Nima tekshiriladi | Tuzatish |
|---|---|---|---|---|---|
| **RG1** | `regression_double_count` | warning | project-rule (ISO 28037:2026 §10.2, Formula (10): u(x₀) u(y₀) ni o'z ichiga oladi; JCGM 100:2008 §4.3.10) | Regressiyadan olingan kirishda (a) A tur kuzatuvlari (n > 1, u_A > 0) yoki (b) takrorlanuvchanlik deb belgilangan boshqa B tur manbasi (`kind: 'repeatability'` yoki nomi `RX.repeatability` ga mos) ham bor — o'qishlar tarqoqligi ikki marta hisoblanishi mumkin. **Hissa hisobda qoladi** (X11 uslubi) | Ortiqcha manbani / kuzatuvlarni olib tashlash yoki asoslab qabul qilish |
| **RG2** | `regression_shared_curve` | warning | project-rule — JCGM 100:2008 §5.2.2, F.1.2.3; ISO 28037:2026 §10.2 Formula (10) — loyiha hosilasi (unverified) | Ikki kirish bitta egri chiziqdan (`seriesId` + `revision` bir xil) olingan, lekin ular orasida korrelyatsiya kiritilmagan. Topilmada taklif qilinadigan r (`x0Covariance`) | "Regressiyadan olish…" oynasida taklifni tasdiqlash yoki asoslab qabul qilish |
| | `regression_corr_unverified` | info | shu | Shunday juftlik uchun korrelyatsiya kiritilgan — formulasi loyiha hosilasi, manba misoli bilan solishtirilmagan | — (ma'lumot; hisobotda "(unverified — loyiha hosilasi)") |

### 2.3. Modul ogohlantirishlari topilma sifatida (kodlar o'zgarmagan)

| Qoida | Kodlar | Daraja | Rejim | Ref |
|---|---|---|---|---|
| **W1** | `c_nan` (**error**), `c_zero`, `c_mismatch`, `nonlinear`, `nu_lt1`, `dir_missing`, `sp_missing`, `coomet_small` (warning), `c_numeric`, `coomet_n_ge_10` (info) | — | GUM | JCGM 100:2008 5.1.2 Note, 5.1.3, G.4.1, 4.2.4, 4.2.8, F.2.2.2; COOMET R/GM/32:2017 §5.3.3, formula (4) |
| **W2** | `regression_*`, `urange_*` (11); `topdown_*` (7); `sampling_*` (6); `qualitative_*` (4); `micro_*` (4); `medical_*` (10 — P18) | modul jadvalidagidek | REGRESSION, TOP_DOWN, SAMPLING, QUALITATIVE, MICRO, MEDICAL | modul jadvalidagi `ref` (o'zgarmagan): `REGRESSION_WARNINGS`, `TOPDOWN_WARNINGS`, … |

`c_nan` — error: sezgirlik koeffitsiyenti hisoblanmasa, hissa byudjetdan tushib qoladi. To'liq ro'yxat — `FINDING_CODES` (`src/engine/linter/index.js`).

## 3. "Asoslangan holda qabul qilish"

- warning yoki error topilmasini foydalanuvchi izoh bilan qabul qilishi mumkin; **izoh majburiy, kamida 10 belgi**. Info qabul qilinmaydi.
- Qabul qilish `src/storage/` audit zanjiriga yoziladi (`acceptFinding`): **kim (rol), qachon, topilma id, izoh**. Rol — `admin` / `employee` / `superadmin` / `guest`; ism, login va boshqa shaxsiy ma'lumot yozilmaydi. Zanjirga yozib bo'lmasa (IndexedDB yo'q) — qabul rad etiladi.
- Bekor qilish — yangi yozuv (`finding_revoke`); eski yozuv o'chmaydi.
- Qabul qilingan topilma **yo'qolmaydi**: ekranda va bosma hisobotda izohi, roli va sanasi bilan chiqadi.
- Qabul topilma qiymatiga bog'langan: qayta hisobda qiymat o'zgarsa (masalan U boshqa), eski qabul amal qilmaydi.
- `error` qabul qilinmaguncha hisobot "RASMIY EMAS" suv belgisi bilan chiqadi (har sahifada).
- U = 0, u_c = 0, U < CMC: laboratoriya sozlamasi `criticalMode` — `mark` (standart: hisobot aniq belgi bilan) yoki `block` (hisobot chop etilmaydi). P04 dagi `cmcMode: 'block'` avvalgidek ishlaydi.

## 4. Loyiha qarorlari — egasi tasdiqladi (2026-11-18)

**Holat:** 1–2, 4–17, 19–20-bandlar o'zgarishsiz tasdiqlandi; 3 va 18-bandlar egasi o'zgartirgan ko'rinishda (quyida). Yangi chegara yoki daraja qo'shilsa — shu jadvalga yoziladi va egasidan so'raladi.

Quyidagi chegara va tanlovlar **me'yoriy talab emas** — manbalarda aniq son yo'q yoki boshqa son bor. Qiymatlar `LINTER_THRESHOLDS` da (`src/engine/linter/util.js`).

| # | Qoida | Qaror | Manbada nima bor |
|---|---|---|---|
| 1 | A1 | ulush > **90 %** → info | son yo'q; EA-4/02 S9.3–S9.4: ustun bo'lmagan hadlar / ustun had ≤ 0,3 |
| 2 | X4 | \|r\| > **0,5** **va** t-test (α = 0,05) bo'yicha ahamiyatli; kamida 3 juft qator | JCGM 100 5.2.5: "present and significant" — son yo'q |
| 3 | X7 | ν_eff < **10** → warning; **10 ≤ ν_eff < 30** → info (egasi o'zgartirdi, 2026-11-18) | JCGM 100 G.6.6: "say greater than 10" — 10 chegarasi manbadan; 30 — loyiha chegarasi |
| 4 | X7 | A tur ulushi > **30 %** va n < 10 | n < 10 — EA-4/02 §5.3; ulush chegarasi manbada yo'q |
| 5 | A2 | n < **3** → warning; 3 ≤ n < 5 → info | son yo'q; Table E.1: n = 2 → 76 %, n = 3 → 52 % |
| 6 | A4 | Grubbs, ikki tomonlama, **α = 0,05**, n ≥ 3; faqat info | ISO 5725-2:2025 Table 6 bilan solishtiruv egasida (P23, DISCREPANCIES D-P23 ilova; bir tomonlama 5 % / 1 % bo'lishi mumkin) |
| 7 | X5 | normal taqsimotda k < **1** yoki k > **4** | son yo'q |
| 8 | X5 | δ kuzatuvlarning o'nlik xonalaridan olinadi; mos kelish 1 % ichida | — (evristika) |
| 9 | X8 | `below_cmc` — **error** (warning emas) | ILAC P14:09/2020 §5.5: sertifikatdagi U CMC dan kichik bo'lmasligi kerak — daraja ko'rsatilmagan |
| 10 | X8 | s = 0 + rezolyutsiya manbasi yo'q → warning; bor → info | F.2.2.1 — daraja ko'rsatilmagan |
| 11 | A3, W1 | `invalid_nu` va `c_nan` — **error** | — |
| 12 | X1 | (b) holatda manba **nomi** bo'yicha aniqlash (uz/ru/en kalit so'zlar); etalon nomli manba istisno | — (evristika) |
| 13 | X2, X10 | sertifikat / etalon / drift manbalari nom yoki `kind` bo'yicha | — (evristika) |
| 14 | Qabul | izoh ≥ 10 belgi; qabul topilma qiymatiga bog'langan; rol sifatida faqat `admin` / `employee` / `superadmin` / `guest` | — |
| 15 | Suv belgisi | faqat qabul qilinmagan `error` da; warning — belgisiz | — |
| 16 | R-07 | model turi ko'rsatilmagan hisobda muvofiqlik bayonoti **va** keltirilgan xato γ berilmaydi | — |
| 17 | D1 (P05b) | qaror qoidasi tanlanmagan bo'lsa bayonot **berilmaydi**; `decision_rule_missing` — warning. Laboratoriya sozlamasi / shablondagi qoida tanlov oynasiga oldindan qo'yiladi, lekin foydalanuvchi tasdiqlamaguncha qo'llanmaydi (`decisionPreset`; egasi qarori 2026-11-18) | ISO/IEC 17025 §7.1.3 (ILAC G8 §2.3): qoida mijoz bilan kelishiladi |
| 18 | D1 | TUR = T / (2U) (simmetrik ±MPE da MPE / U); **TUR < 1** → warning (`decision_low_tur`); **1 ≤ TUR < 4** → info (`decision_tur_below_4`) (egasi o'zgartirdi, 2026-11-18) | JCGM 106 §7.6.2 (C_m), ILAC G8 §1.13 (TUR = TL/U); 4:1 — amaliyotdagi qoida, manbasi repoda yo'q (unverified) |
| 19 | D1 | p_c har doim normal taqsimot bilan; ν_eff < **30** da info (t-taqsimotga o'tilmaydi) | JCGM 106 §7.2.3–7.2.4: normal — odatiy faraz |
| 20 | D1 | nobinar bayonot: qabul oralig'ida — `pass`; tolerantlik ichida, lekin himoya zonasida — `conditional_pass`; tolerantlikdan tashqarida, chegaradan w gacha — `conditional_fail`; undan nari — `fail` | ILAC G8 §4.2.3 |
| 21 | M2 (P06) — **egasi tasdiqladi (2026-11-18)** | normal bo'lmagan korrelyatsiyada MCM natijasi **berilmaydi** (error), topilmada "LPU natijasi amal qiladi"; Gauss yaqinlashuvi — faqat sozlama bilan, warning; ko'p o'lchovli t — P07 | JCGM 101 §6.4.8.4 Note: boshqa birgalikdagi taqsimot uchun tanlash usuli "would need to be provided" |
| 22 | M3 — **egasi qarori (2026-11-18)** | LPU tasdiqlanmasa — warning (error emas); δ — GUM u_c dan, n_dig = 2; GUM tekshiruvida MCM toleransi **δ/5** (§8.2), oddiy MCM da δ; δ ga tushirish — laboratoriya sozlamasi, hisobotda belgi | §8.1.3 — daraja ko'rsatilmagan; §8.2 — δ/5 tavsiya etilgan |
| 23 | M4 — **egasi qarori (2026-11-18)** | `mc_variance_undefined` chegarasi ν ≤ 2; warning; bunday kirishda mezon avtomatik faqat interval uchlari, u(y) berilmaydi. `mc_not_converged` — adaptiv M chegarasi **yoki** qat'iy M da tekshiruv toleransiga erishilmagani | §7.6 Note 2: "fewer than three degrees of freedom" |
| 23a | M5 (P20) — **egasi qarori (2026-11-21)** | MCM majburiyligi: (a)–(d); (b) uchun nisbat \|c_i\|u(x_i)/u_c > **0,50**; (d) ν_eff < **6**; talab qilingan MCM bajarilmasa — warning + "QORALAMA"; `autoMcm: false` faqat avtomatik ishga tushirishni o'chiradi | JCGM 101 §5.7, §5.8: LPU shartlari — son yo'q; chegaralar loyihaniki |
| 23b | M5, PB1 (P24) — **egasi qarorlari (2026-12-07)** | (1) vektor hisobda MCM xato bilan tugasa (`mc_nonnormal_correlation`) — QORALAMA, sabab `mcm`; (2) oshkormas modelda faqat (b), (c), (d); (a) baholanmaydi va "talab" emas, hisobotda "(a) baholanmagan" izohi; MCM talab qilinsa — `mcm_unsupported` + QORALAMA (alohida sabab), bloklanmaydi; (3) vektor hisobda chiqishda qatnashmagan kirish uchun "(a) c = 0" yo'q; (4) y chegaradan tashqarida — warning (`ref: project-rule`); yangi son chegara qo'shilmagan (`MCM_THRESHOLDS` o'zgarmagan) | JCGM 101 §5.7, §5.8: fizik chegara yaqinida LPU ning normal / t yaqinlashuvi yaroqsiz bo'lishi mumkin — son yo'q; JCGM 102 da oshkormas model uchun MCM tartibi bor, dasturda qilinmagan |
| 24 | MV1 (P07) — **egasi tasdig'ini kutadi** | \|r\| > **0,5** → info (`outputs_correlated`); singular chegarasi λ_min / λ_max < 10⁻⁹ → info (`outputs_singular`) | JCGM 102 da son yo'q; 0,5 — X4 dagi chegara bilan bir xil olindi |
| 24a | MV2 (P07b) — **egasi qarori (2026-11-19)** | U_x singular → LU yo'li + **info** `implicit_lu_fallback` | JCGM 102 §6.3.1.5: (10) + (9) yo'li "not recommended"; daraja haqida manbada hech narsa yo'q |
| 24b | MV3 (P24) — **egasi qarori (2026-12-08)** | umumiy sozlamada chiqishga xos qiymat qolgan → **warning** `output_settings_ignored`; ro'yxatda `cmc` bor → **error** (hisobot "RASMIY EMAS"). Son chegara yo'q | Me'yoriy band emas — loyiha qoidasi: "hech qachon jimgina emas"; error darajasi — "U < CMC bo'lgan natija ogohlantirishsiz hisobotga chiqmaydi" qoidasidan (ILAC P14:09/2020 §5.5) |
| 24c | MV3 (P27a) — **egasi qarori Q-27a (2026-12-08)** | CMC jadvali (`cmcRows`, `cmcX`, `cmcRow`) — chiqishga xos sozlama; umumiy sozlamada qolsa → **error** (`cmc` bilan bir xil sabab) | ILAC P14:09/2020 §5.5 — CMC har bir kattalik / diapazon uchun; daraja — loyiha qoidasi |
| 24d | RG1 (P27a) — **egasi topshirig'i (2026-12-08): warning, X11 uslubida, `project-rule`** | regressiyadan olingan kirishda A tur kuzatuvlari yoki takrorlanuvchanlik manbasi ham bor → warning `regression_double_count`; hissa avtomatik olib tashlanmaydi. Son chegara yo'q. **Takrorlanuvchanlik manbasini aniqlash usuli (nom bo'yicha kalit so'zlar — `RX.repeatability` — yoki `kind`) — loyiha yaqinlashuvi, egasi tasdig'ini kutadi** | Me'yoriy band emas; ISO 28037:2026 Formula (10) da u(y₀) hadi bor |
| 24e | RG2 (P27a) — **egasi qarori Q-27b (2026-12-08)** | bitta egri chiziqdan ikki x₀: korrelyatsiya **hisoblanadi va taklif qilinadi**, foydalanuvchi tasdiqlaydi; tasdiqlanmasa → warning `regression_shared_curve`; tasdiqlansa → info `regression_corr_unverified`; formula — loyiha hosilasi, "(unverified)" (manba misoli yo'q; testlar — mustaqil qo'lda hisob va Monte-Karlo). "Kiritilgan" = `covB` da shu juftlik uchun nolga teng bo'lmagan qiymat (taklif qilingan qiymat bilan solishtirilmaydi — foydalanuvchi boshqasini kiritishi mumkin) | ISO 28037:2026 ikki nuqta kovariatsiyasini bermaydi; GUM §5.2.2 — umumiy qoida |
| 24f | A5 (P27b) — **egasi topshirig'i (2026-12-08): info, `welch_correlated_inputs`, ref JCGM 100:2008 G.4.1** | ν_eff chekli va korrelyatsiya hadi ≠ 0 → info; ν_eff / k o'zgarmaydi; umumlashtirilgan formula kiritilmaydi ("tekshirilmagan") | G.4.1 da korrelyatsiyali hol uchun formula yo'q; son chegara qo'shilmagan (har qanday nolga teng bo'lmagan had) — chegara kerak bo'lsa egasi qarori bilan |

**P11 — egasi tasdiqladi (2026-11-18):**

| # | Qoida | Qaror | Manbada nima bor |
|---|---|---|---|
| 25 | L1 | muddati o'tgan etalon → **error** (o'lchash sanasi > amal qilish muddati; oxirgi kun amalda). Sana `settings.measurementDate` dan — bugungi sanadan emas | ILAC P10 muddat haqida gapirmaydi; ISO/IEC 17025 §6.4 repoda yo'q |
| 26 | L1 | muddat tugashiga ≤ **30** kun → info (`LINTER_THRESHOLDS.expiryWarnDays`; laboratoriya sozlamasi `expiryWarnDays`); sana yo'q → warning | son yo'q |
| 27 | L1 | akkreditatsiya belgisi yo'q → **warning**; `route: 'nmi_cipm'` belgisiz ham dalil hisoblanadi (ILAC P10 §2 Note 1: CIPM MRA logotipi majburiy emas, KCDB — asos) | ILAC P10 §2: 3a / 3b yo'llari faqat 1) va 2) imkonsiz bo'lganda — daraja ko'rsatilmagan |
| 28 | L2 | sohadan tashqari → **warning** (error emas), CMC bilan solishtirilmaydi; X yo'q → warning | ILAC P14 §4.1 — daraja ko'rsatilmagan |
| 29 | L1, L2 | reestr yozuvi yoki CMC jadvali **autentifikatsiyasiz** (rol `guest`) kiritilgan → **info** (`registry_unauthenticated`, `cmc_unauthenticated`); mehmon lokal rejimda tahrirlay oladi, audit izida rol `guest` (egasi qarori, 2026-11-18) | me'yoriy band emas — loyiha qoidasi |
| 30 | L3 (P12) — **egasi qarori (2026-11-19, R-26 #6): info, yoqildi** | hisob PT seriyasiga aniq bog'langan (`settings.ptLink` — seriya nusxasi: "Joriy hisobga bog'lash" yoki PT → Top-down) va oxirgi raund (sanasi eng kech; sanasiz — ro'yxatdagi oxirgisi) bahosi **qoniqarsiz** → **info** `pt_last_unsatisfactory`; shubhali raund — topilma yo'q; rejimlar GUM, TOP_DOWN | ISO/IEC 17025 §7.7.2 (repoda yo'q) da daraja yo'q; baho chegaralari — R-26 #1 |

**Westgard qoidalari (QC kartalari — linter qoidasi emas, `src/engine/lab/westgard.js`; egasi tasdiqladi 2026-11-18; manba bilan solishtirildi 2026-11-19 — `docs/references/westgard-1981-NOTES.md`).** **1₂s darvozasi** — standart yoqilgan (Westgard 1981 1-rasm), sozlama `westgardGate` (egasi qarori 2026-11-19, W-4); **bir nechta material** — `westgardMulti` (W-5). Qat'iy tengsizlik; 10ₓ da o'rtachadagi nuqta ketma-ketlikni uzadi. **R₄s:** seriya belgisi barcha nuqtalarda berilgan bo'lsa — bir seriya ichida; **seriya belgisisiz ketma-ket ikki natijaga qo'llash — loyiha yaqinlashuvi** (asl qoida bir seriya ichidagi natijalar uchun): natijada `approximation: true`, kartadagi topilmada "loyiha yaqinlashuvi" deb yoziladi (uch tilda). Manba (Westgard nashri) repoga qo'shilguncha barcha Westgard qoidalari "(unverified)".

## 5. Tekshiruv

- `tests/engine/linter.test.js` — har bir qoida uchun kamida bitta ijobiy va bitta salbiy holat (32 test).
- `tests/engine/linter-fixtures.test.js` — 9 ta etalon nuqtada `error` yo'q; gazoanalizator qo'llanmasidagi asl xatolar (MPE byudjetda → X1; nol nuqtada U = 0 → X8) `.docx` iqtiboslari bilan.
- `tests/storage/acceptance.test.js` — qabul qilish va audit zanjiri.
- `tests/ui/findings.test.js` — blok, uch til, escape, bosma hisobot, suv belgisi, belgilar, model turi.

9 ta etalon nuqtadagi topilmalar (dvigatel natijasida; hammasi info — P20 dan keyin ham o'zgarmagan. Hisobot qatlamida bundan tashqari **M5** chiqadi, agar MCM bajarilmagan bo'lsa: 9 nuqtaning hammasida `result.mcm.required = true`, sabab (b)): gaz 1 — `zero_s`, `n_small`, `x10_no_drift`; gaz 2, 3 — `n_small`, `x10_no_drift`; termometr 1 — `zero_s`; termometr 4 — `zero_s`, `x5_resolution_rect`; zichlik — `welch_correlated_inputs` (A5, P27b; m va V juftlangan kuzatuvlari korrelyatsiyalangan); termometr 2, 3, 5 — topilma yo'q.
- `tests/engine/montecarlo.test.js`, `tests/engine/mc-legacy.test.js` — M2, M3, M4: har biri uchun ijobiy va salbiy holat (P06).
- `tests/engine/mcm-decision.test.js` — M5 va qaror qoidasi (a)–(d): ijobiy va salbiy holat (P20); P24: fizik chegara, PB1, ko'p chiqishli va oshkormas model (P27b: oshkormas modelda `mcm_required`; `mcm_unsupported` endi chiqmaydi).
- `tests/engine/multivariate.test.js` — MV1: ijobiy va salbiy holat (P07); MV3: ijobiy (warning / `cmc` → error) va salbiy holat, mavjud vektor misollarda chiqmasligi (P24).
- `tests/engine/lab.test.js` — L1, L2: har bir kod uchun ijobiy va salbiy holat (P11).
- `tests/engine/p27a.test.js` — MV3 (CMC jadvali kalitlari → error), chiqishga xos `below_cmc`; RG1, RG2: har bir kod uchun ijobiy va salbiy holat; mavjud vektor misollarda MV3 / `below_cmc` chiqmasligi (P27a).
- `tests/engine/linter.test.js` — A5 (P27b): ijobiy (B tur kovariatsiyasi, chekli ν_eff) va salbiy (korrelyatsiyasiz; ν_eff = ∞; hadi nol) holat; ν_eff formulasi o'zgarmagani. `tests/engine/linter-fixtures.test.js` — 9 etalon nuqtadan faqat zichlikda (m ↔ V juftlangan kuzatuvlar) chiqadi.
