/* Dvigatel versiyasi (semver). Hisoblash natijasiga ta'sir qiladigan har qanday
   o'zgarishda oshiriladi va CHANGELOG.md da qayd etiladi (CLAUDE.md).
   1.0.0 — P00/P01 (src/js/calc.js); 2.0.0 — P03 (src/engine/, ENGINE_API.md);
   2.1.0 — P08 (src/engine/regression/, format 'uc-regression/1'; bir o'lchamli GUM natijalari o'zgarmagan);
   2.2.0 — P09 (src/engine/topdown/, format 'uc-topdown/1'; GUM va regressiya natijalari o'zgarmagan);
   2.3.0 — P10 (sampling/, qualitative/, micro/ (beta), medical/ (beta); mavjud rejimlar natijalari o'zgarmagan);
   2.4.0 — P05a (linter/: result.findings; model turi — settings.modelKind, result.modelKind / deviation;
           y, u_c, ν_eff, k, U o'zgarmagan. Model turi ko'rsatilmagan hisobda muvofiqlik bayonoti berilmaydi — R-07);
   2.5.0 — P05b (decision.js: qaror qoidasi — w = r·U, TUR, muvofiqlik ehtimoli p_c, bir / ikki tomonlama chegaralar —
           JCGM 106:2012, ILAC G8:09/2019; result.decision. y, u_c, ν_eff, k, U va conf o'zgarmagan).
   2.5.1 — egasi qarorlari (2026-11-18): X7 — ν_eff < 10 warning, 10 ≤ ν_eff < 30 info; D1 — TUR < 1 warning,
           1 ≤ TUR < 4 info (decision_tur_below_4, unverified); decisionPreset (oldindan qo'yish, tasdiq bilan).
           Faqat topilmalar darajasi o'zgardi: y, u_c, ν_eff, k, U, conf, decision o'zgarmagan.
   2.6.0 — P06 (Monte-Karlo 2.0, JCGM 101:2008: mc/rng.js — kengaytirilgan Wichmann–Hill; mc/distributions.js; adaptiv
           protsedura §7.9.4; ko'p o'lchovli Gauss; linter M2–M4; B tur: trap, ctrap, exp, lognorm.
           MONTE-KARLO RAQAMLARI O'ZGARDI (yangi generator, JCGM 101 bo'yicha tanlash formulalari, §7.7.2 indekslari);
           eski natija rng: 'xorshift32-legacy' bilan aynan takrorlanadi. LPU (y, u_c, ν_eff, k, U) o'zgarmagan).
   2.7.0 — P07 (JCGM 102:2011: multivariate/ — vektor LPU U_y = C_x·U_x·C_xᵀ, qamrov sohasi §6.5 / §7.7, ko'p o'lchovli
           MCM §7–8; linter MV1; ko'p o'lchovli t §5.3.2 — juftlangan A tur kuzatuvlarida MCM endi natija beradi
           (2.6.0 da mc_nonnormal_correlation). Bitta chiqishli LPU va qolgan MCM natijalari bit darajasida o'zgarmagan).
   2.8.0 — P11 (lab/ — etalonlar reestri, drift, CMC jadvali, QC kartalari, Westgard, kalibrlash intervali; linter L1, L2;
           settings.cmcRow / cmcRows + cmcX → CMC(X) avtomatik; typeB[].registry, typeB[].drift — byudjet qatorida nusxa.
           YANGI IMKONIYAT: yangi maydonlar ishlatilmagan hisoblarning natijasi 2.7.0 bilan bit darajasida bir xil).
   2.8.1 — Westgard 1981 va NIST e-Handbook manbalari: 1₂s darvozasi, westgardMulti, D₄ (n = 3, 5) NIST jadvaliga moslandi
           (faqat QC kartalari va Westgard topilmalari; GUM / MCM natijalari o'zgarmagan).
   2.9.0 — P07b (JCGM 102:2011: oshkor bo'lmagan model h(Y, X) = 0 — §6.3; atan2 — §9.3; eng kichik qamrov sohasi — §7.7.4,
           ikki chiqish. YANGI IMKONIYAT: mavjud bitta va ko'p chiqishli natijalar 2.8.0 bilan bit darajasida bir xil;
           ikki chiqishli MCM natijasiga yangi maydon coverageRegion.smallest qo'shiladi.
           Egasi qarorlari 2026-11-19: U_y — Annex B (U_x singular → LU + info MV2), qoldiq tekshiruvi, cond₁(C_y)).
   2.10.0 — P12 (pt/ — z, z′, ζ, E_n, PT tarixi → top-down bias; validation/ — Grubbs, Cochran (unverified), bir omilli ANOVA,
           t / F testlari, LOD/LOQ (unverified), top-down shablon qoralamasi; stats/ — F-taqsimot, ANOVA yordamchilari.
           YANGI IMKONIYAT: mavjud natijalar 2.9.0 bilan bit darajasida bir xil; sampling/ umumiy yordamchiga o'tkazildi).
   2.11.0 — P20 (audit 21.11.2026, MET-01): mcm-decision.js — LPU → MCM avtomatik qaror qoidasi; natijaga yangi maydon
           result.mcm = { required, reasons } (chegaralar — loyiha qarori: |c_i|u(x_i)/u_c > 0,50; ν_eff < 6); linter M5
           (mcm_required — faqat hisobot / UI qatlamidan, lintMcm). SONLI NATIJALAR O'ZGARMAGAN: 91 ta misol 2.10.0 bilan
           bit darajasida bir xil (yangi `mcm` maydonidan tashqari).
   2.12.0 — P18 (M9, ISO/TS 20914:2019): medical/index.js — daraja qo'llanish oralig'i, takrorlanuvchanlik rejimi, lotlar bo'yicha
           pooled u_Rw (A.8), bir xil tizimlar (A.4), davrlar (A.7), u_bias CRM dan (C.5), log₁₀ shkala (A.10), ruxsat etilgan
           noaniqlik (§5.2), sanoq (§6.10); `medical_unverified` va `unverified: true` olib tashlandi (G1–G11 fixture'lari).
           uc-medical/1 dan boshqa rejimlar natijalari 2.11.0 bilan bit darajasida bir xil (91 / 91).
   2.13.0 — P23 (standartlar yangilanishi): topdown — `standard` maydoni: 'ISO 11352:2025' (PT: 1,25·s_R/√n_p — Formula (8);
           minimal ma'lumot ogohlantirishlari §8.2, §8.3.2, §8.3.3), 'NT TR 537 ed.4', 'ISO 21748:2017' (iso21748.js —
           Formula (14)–(15), n_r — 11-band, Table 1; `invalid_precision`); CRM xom qiymatlari (`items[].values`), mutlaq s +
           o'rtacha; regressiya — to'g'ri baholashda u(x₀) (`predict[].ux`, ISO 28037:2026 §10.3). Havolalar: ISO 28037:2026,
           ISO 5725-2:2025. YANGI IMKONIYAT: `standard` maydoni yo'q hisoblar va mavjud 91 misolning sonlari 2.12.0 bilan
           bit darajasida bir xil (bitta misolda faqat `ref` matni: ISO/TS 28037 → ISO 28037:2026).
   2.14.0 — P23b: regressiya — `evaluation` (x₀ ± U teskari baholash, y₀ ± U to'g'ri baholash; ISO 28037:2026 §10.2, §10.3:
           byudjet, ν = N − 2 / ∞ qoidasi, ogohlantirishlar chi2_failed, x0_extrapolation; xato b_zero) — regression/evaluation.js;
           x–y regressiyada `uncertaintyMethod: 'gum-consistent' | 'ts2010-approx'` — GUM ga mos kovariatsiya (§7.2.1, Annex F;
           regression/gdr.js; ill_conditioned). YANGI IMKONIYAT: maydonlar yo'q hisoblar va mavjud 91 misol 2.13.0 bilan
           bit darajasida bir xil (maydon yo'q ≡ 'ts2010-approx' — egasi qarori 2026-11-29, "legacy").
   2.15.0 — P22-2 (audit 21.11.2026, UX-03): method-advisor.js — usul maslahatchisi suggestMethod(state, result)
           (yangi ommaviy API: FAQAT TAVSIYA — evaluate() ni chaqirmaydi, natijaga tegmaydi; yangi son chegara yo'q,
           MC tavsiyasi result.mcm dan). HISOB NATIJALARI O'ZGARMAGAN: 91 ta misol 2.14.0 bilan bit darajasida bir xil.
   2.16.0 — P21: kragten.js — Kragten usuli (EURACHEM/CITAC QUAM:2012 Appendix E.2) kragten(spec, result): LPU bilan
           SOLISHTIRISH ko'rinishi (yangi ommaviy API; evaluate() ni chaqirmaydi va natijasiga tegmaydi; siljish kirish
           darajasida, E.2.7 korrelyatsiya hadi; hukm va yangi son chegara yo'q). Manba: QUAM Table A1.3, A2.3, A3.3.
           HISOB NATIJALARI O'ZGARMAGAN: 91 ta misol 2.15.0 bilan bit darajasida bir xil (cases-snapshot, ignore'siz).
   2.17.0 — P16b: MCM gistogrammasi — monteCarlo() / createMonteCarlo() opsiyasi `histogram` (opt-in, standart false):
           natijaga `histogram` maydoni (100 ta teng katak, 0,05 % va 99,95 % kvantillar orasi, `under` / `over`;
           parametrlar — montecarlo.js::HISTOGRAM, faqat ko'rinish, egasi qarori 2026-12-01; Ref: JCGM 101:2008 §7.5.1–7.5.2).
           Bir o'lchovli MCM (wichmann-hill-2006) uchun; eski generator va ko'p o'lchovli MCM da qo'llanmaydi.
           HISOB NATIJALARI O'ZGARMAGAN: 91 ta misol 2.16.0 bilan bit darajasida bir xil (cases-snapshot, ignore'siz);
           `histogram: true` natijasi `histogram` maydonidan tashqari `false` dagi bilan bit darajasida bir xil (test).
   2.18.0 — P24: fizik chegara va vektor / oshkormas modelda MCM qarori (KL-187). settings.physicalBounds { lower?, upper? }
           (Y birligida; matn ham; noto'g'ri chegara — xato `bad_physical_bounds`; ko'p chiqishda — outputs[j].settings):
           natijada `physicalBounds`; linter PB1 `y_outside_bounds` (warning, project-rule). Hisobga ta'siri FAQAT qaror
           qoidasining (c) sharti — LPU natijasi va MCM namunalari qirqilmaydi. Oshkormas natijada `mcm.unevaluated: ['a']`
           ((a) baholanmaydi; `required` faqat (b), (c), (d) dan — egasi qarori 2026-12-07); vektor natijada formulada
           qatnashmagan kirish uchun '(a) c = 0' sababi chiqarilmaydi (egasi qarori 2026-12-07). Yangi: mcmRequired,
           mcmUnsupported, mcmList, physicalBoundsOf; mcmState — vektor natija va 'unsupported' holati.
           Linter MV3 `output_settings_ignored` (egasi qarori 2026-12-08): vektor hisobda umumiy sozlamada qolgan
           OUTPUT_SETTINGS qiymati — warning; `cmc` bo'lsa error. Yangi: outputSettingsIn.
           SONLAR O'ZGARMAGAN: 91 ta misol `--ignore '(^|\.)mcm(\.|$)'` bilan 2.17.0 ga bit darajasida teng; ignore'siz
           faqat vektor / oshkormas misollarning `mcm` maydoni farq qiladi (CHANGELOG).
   2.19.0 — P27a: (1) reestr CMC jadvali chiqishga xos (egasi qarori Q-27a, 2026-12-08): OUTPUT_SETTINGS ga `cmcRows`, `cmcX`,
           `cmcRow` qo'shildi — ko'p chiqishli hisobda har chiqishning U_j si O'Z CMC qatori bilan solishtiriladi
           (`outputs[j].cmcCheck`, `outputs[j].cmc`; `below_cmc` qiymatida chiqish nomi); umumiy sozlamada qolgan
           `cmcRows` / `cmcX` / `cmcRow` endi hech bir chiqishga qo'llanmaydi → MV3 error (avval har chiqishga bir xil
           qo'llanar edi — shu sababli minor versiya). Yangi: OUTPUT_CMC_SETTINGS. Ref: ILAC P14:09/2020 §5.5.
           (2) regressiyadan x₀ ± u(x₀) ni GUM kirishiga uzatish (Q-27b, Q-27c): x0Link, x0Covariance
           (regression/link.js — bitta egri chiziqdan olingan ikki x₀ ning kovariatsiyasi: loyiha hosilasi, unverified);
           B tur manbadagi `regression` nusxa yozuvi byudjet qatoriga o'tadi (faqat hisobot / linter);
           linter RG1 `regression_double_count`, RG2 `regression_shared_curve` / `regression_corr_unverified`.
           SONLAR O'ZGARMAGAN: 91 ta misol 2.18.0 bilan bit darajasida teng (cases-snapshot --compare, ignore'siz).
   2.20.0 — P27b: (1) oshkor bo'lmagan model h(Y, X) = 0 uchun Monte-Karlo (KL-187 qoldig'i yopildi): har sinovda kirishlar
           mavjud generatorlar bilan olinadi, tenglama LPU dagi yechuvchi (solveImplicit — o'sha tol / maxIter / qoldiq
           tekshiruvi) bilan yechiladi, boshlang'ich nuqta — LPU bahosi y (Q-27e); bitta noma'lum — skalyar MCM, bir nechta —
           vektor MCM tuzilmasi; natijada `implicit` { unknowns, start, failed, iterationsMean, iterationsMax }. Birorta
           sinov yaqinlashmasa natija berilmaydi — xato `implicit_mc_nonconvergence` { failed, M } (Q-27d (a)).
           Ref: JCGM 101:2008 §5.1, §7; JCGM 102:2011 §7.4 (oshkormas model uchun alohida band — tekshirilmagan).
           `implicit_mc_unsupported`, `mcmUnsupported`, holat 'unsupported', linter `mcm_unsupported` — ESKIRGAN (endi
           chiqmaydi; nomlari va matnlari eski yozuvlar uchun saqlangan). Yangi: compileImplicit, solveImplicit, implicitTrial.
           (2) x0Covariance: u(x₀) = 0 → xato `x0_link_zero_u`; |r| > 1 + X0_R_EPS (10⁻¹²) → xato `invalid_covariance`
           (avval tekshirilmagan edi). (3) linter A5 `welch_correlated_inputs` (info): ν_eff chekli va kirishlar
           korrelyatsiyalangan — Welch–Satterthwaite (JCGM 100:2008 G.4.1) mustaqil hissalar uchun; ν_eff, k O'ZGARMAGAN.
           SONLAR O'ZGARMAGAN: 91 ta misolda y, u_c, ν_eff, k, U 2.19.0 bilan bit darajasida teng; farq faqat `findings`
           (A5 — 6 ta misol: excel-density, jcgm100-h2-R / -X / -Z / -vector, jcgm102-9-4-guf) — CHANGELOG.
   2.20.1 — P30 (bepul manbalar: JCGM GUM-6:2020, Eurachem FfP 2025, Eurachem PT Guide 2021, NIST TN 1900): faqat
           havola matnlari va "tekshirilmagan" belgilari — X6 ref (GUM-6 §11 → §5.5), LOD blank usuli (FfP 2025 §5.3:
           `lod_unverified` chiqmaydi, `unverified: false`), PT (Eurachem PT Guide §7.2.4, §7.2.6: `pt_limits_unverified`
           chiqmaydi, `pt_unsatisfactory` / `pt_questionable` / `pt_uxpt_large` belgisiz). SONLAR O'ZGARMAGAN — CHANGELOG.
   2.21.0 — P27c (ISO 11352:2025 §8.2.1 va Annex A): YANGI IMKONIYAT — `control_limits` komponentida `chart`
           (mean ÷ 3, range ÷ 3,69, acceptance ÷ √3; faqat `standard: 'ISO 11352:2025'`), `spec.transition`
           (o'tish nuqtasi c_T = abs / rel, A.1–A.3, A.7 — faqat ma'lumot, u_c / U ga ta'sir qilmaydi; linter info
           `transition_scale_mismatch`), ISO rejimida recovery havolasi §8.3.4 Formula (11)–(12). Yangi maydonlarsiz
           hisoblar 2.20.1 bilan bit darajasida bir xil (92 / 92) — CHANGELOG.
   2.21.1 — COOMET R/GM/32:2017 (egasi bergan nusxa bilan solishtiruv): faqat havola matnlari — `coomet_small`
           ref §5.3.3 formula (4) (`unverified: false`), X1 ref §8.3.1 belgisiz; yangi info `coomet_n_ge_10` (usul 3, n ≥ 10; egasi qarori 2026-12-09).
           SONLAR O'ZGARMAGAN — CHANGELOG.
   2.22.1 — ISO 13528:2022 bilan solishtiruv (Annex E.4, 84 ball mos): PT havola matnlari (`PT_LIMITS_REF`, `pt_uxpt_large`,
           L3) — sonlar va baholar O'ZGARMAGAN; E_n = 1 chegarasi — D-28 (egasi qarorini kutadi) — CHANGELOG.
   2.23.0 — ISO 28037:2026 9-band (x va y ning to'liq kovariatsiyasi, GGMR): `uc-regression/1` da ixtiyoriy `covX`, `covY`
           (faqat WTLS + `uncertaintyMethod: 'gum-consistent'`; `regression/ggmr.js::fitGgmr`, §9.2.1.1, §9.2.1.2, §9.3);
           E.5.2 bilan verified (u(y₀) — D-29). Matritsasiz hisoblar 2.22.1 bilan bit darajasida bir xil — CHANGELOG.
   2.23.1 — P29b: band yozuvi "§" bilan bir xillashtirildi (linter / dvigatel topilmalari `ref` matnlari, masalan
           "JCGM 100:2008 §4.3.3"); ilova raqamlari (F.2.2.1, G.4.1) — avvalgidek. SONLAR O'ZGARMAGAN — CHANGELOG.
   2.24.0 — D-28 (egasi qarori 2026-12-09, (b)): `uc-pt/1` da ixtiyoriy `enRule: 'ISO 13528:2022'` — |E_n| ≥ 1 qoniqarsiz
           (§9.7.2; ISO/IEC 17043:2023 B.4.1.3 e)); yangi PT seriyalari shu qoida bilan. Maydon yo'q — avvalgi qoida
           (R-26 #1), natija bit darajasida o'zgarmagan (P23 "legacy" qoidasi). Hisobotda ISO/IEC 17025 §7.8.2.1 l) bayonoti
           va ixtiyoriy rekvizitlar (k, n, p; §7.8.4.1 d) — hisobot markup'i — CHANGELOG.
   2.24.1 — ГОСТ 34100.3-2017 ≡ JCGM 100:2008 (ISO/IEC Guide 98-3:2008, IDT): rus tilidagi hisobotning normativ
           havolalarida "JCGM 100:2008 (GUM; ГОСТ 34100.3-2017)" (`normative.js`). SONLAR O'ZGARMAGAN — CHANGELOG.
*/
export const ENGINE_VERSION = '2.24.1';
