# Farqlar reyestri (P01, 2026-11-13; P03, P06 da yangilandi)

Bu faylda uch turdagi farqlar qayd etilgan:

- **A. Dvigatel ↔ manba.** Ular `knownDiscrepancies` da todo-test sifatida yuritiladi. PLAN P01 bo'yicha **tuzatilmaydi**, tuzatish P03 da va egasining roziligi bilan bo'ladi.
- **B. Manbaning o'zidagi nuanslar.**
- **C. Gemini hisoboti ↔ asl manba.** Gemini raqamlari test qiymati sifatida ishlatilmagan.

> **P03 holati (2026-11-13, ENGINE_VERSION 2.0.0, `src/engine/`):** D-01, D-02, D-07 — **yopildi (P03)**; D-09 — 2-tartibli hadlar qo'shildi (diagnostika), U = 0 ni bloklash — P05; D-03 — todo (Q-2); D-04 — n_dig = 2 todo → P06 (Q-3); D-05 — manba nuansi. Yangi: D-11 (GUM Table G.2 nuansi). Egasining Q-1…Q-4 javoblari pastda.

> **P06 holati (2026-11-18, ENGINE_VERSION 2.6.0):** D-04 — **yopildi** egasi qarori Q-3 (b) bilan (tolerans = δ + 2·s_ref; 10-test majburiy); yangi D-18 (eng qisqa interval uchlarining tarqoqligi); Q-5…Q-8 ga egasi javob berdi (pastda).

P01 dagi dvigatel: `src/js/calc.js`, `ENGINE_VERSION` 1.0.0. Hech bir farq **hisobotda ko'rinadigan (yaxlitlangan) natijani o'zgartirmaydi**: 9 ta Excel nuqtasining `expectedDisplay` qiymatlari (U va y) hammasi mos keladi.

> **P21 holati (2026-12-07, ENGINE_VERSION 2.16.0):** Kragten usuli (QUAM:2012 Appendix E.2) — Table A1.3, A2.3, A3.3 fixture'lari farqsiz; **D-25** — A2.3 ning 13-qator alohida kataklari manbada yaxlitlangan qiymatlardan olingan (testga kiritilmagan; yig'indi va u(y) mos). Mavjud 91 misol bit darajasida o'zgarmagan (`evaluate()` ga tegilmagan).
>
> **P23b holati (2026-11-29, ENGINE_VERSION 2.14.0):** **D-24 — yopildi** (GUM ga mos 7-band algoritmi, `uncertaintyMethod: 'gum-consistent'`; avvalgi yaqinlashuv "legacy" sifatida saqlangan). Mavjud 91 misol bit darajasida o'zgarmagan.
>
> **P23 holati (2026-11-29, ENGINE_VERSION 2.13.0):** standartlar auditi — pastda **D-P23** bo'limi (A1–A10); yangi **D-24** (ISO 28037:2026 E.3.2 — WTLS da u(a), u(b), u(a, b) ≈ 1 % kichik; a, b, χ² mos; todo-test, egasiga 3-savol). ISO 11352:2025 C.1, C.2; ISO 21748:2017 C.1; ISO 28037:2026 E.2.2 — farqsiz. Mavjud 91 misol: sonlar bit darajasida o'zgarmagan.
>
> **P18 holati (2026-11-23, ENGINE_VERSION 2.12.0):** yangi D-23 (ISO/TS 20914:2019 C.6.1, Table C.1 — manbada oraliq qiymatlar yaxlitlangan: U_bias va U(Na) oxirgi xonada 1 birlikka farq qiladi; **egasi qarori 24.11.2026 — (a): manba nuansi, belgi qoladi**). G1–G8, G10, G11 — farqsiz (`tests/fixtures/iso20914/`, `tests/engine/medical.iso20914.test.js`).
>
> **P12 holati (2026-11-19, ENGINE_VERSION 2.10.0):** yangi D-22 (NIST Grubbs misolida G kesilgan, yaxlitlanmagan). NIST ANOVA, t-test, F-test, 2.4.4 misollari — farqsiz (yig'ma kirish statistikasi yaxlitlanishi toleransda hisobga olingan).
>
> **P07b holati (2026-11-18, ENGINE_VERSION 2.9.0):** yangi D-21 (JCGM 102 §9.5.2.6 — C_x elementidagi bosma xato). §9.3 MCM, §9.5, §7.7.4 misollari — farqsiz.
>
> **P07 holati (2026-11-18, ENGINE_VERSION 2.7.0):** Q-6 — **yopildi** (ko'p o'lchovli t, JCGM 102:2011 §5.3.2); yangi D-19 (§6.5.2.3 to'g'ri burchakli soha yuzi), D-20 (§9.4 MCM, Table 11). JCGM 100 H.2 vektor misolida `u.X` — avvalgi D-05.

## A. Dvigatel ↔ manba (todo-testlar)

| ID | Qayerda | Manba qiymati | Dvigatel | Nisbiy farq | Sabab | Bosqich |
|---|---|---|---|---|---|---|
| **D-01** — **yopildi (P03)** | `excel-gas-p1`, `excel-term-p1`, `-p3`, `-p4`: k, U | k = 2,000 002 443 899 6 (`NORMSINV(0,97725)`, masalan `Nuqta_1!D38`) | 2,000 002 405 781 | −1,9·10⁻⁸ | ν katta bo'lganda dvigatel normal kvantilni `erf` ning Abramowitz–Stegun 7.1.26 approksimatsiyasi bilan hisoblaydi (xatosi ~10⁻⁷). Mustaqil tekshiruv: Python `statistics.NormalDist().inv_cdf(0.97725)` = 2,000 002 443 899 6 — Excel bilan mos. **Dvigatel xatosi** (RISKS R-03). | P03 (t-kvantil 1e-6 aniqlik talabi) |
| **D-02** — **yopildi (P03)** | `excel-term-p2` (ν_eff = 1438), `excel-term-p5` (ν_eff = 3416): k, U | Excel: ν_eff ≥ 1000 bo'lsa k = z (normal), `Nuqta_2!D39` = 2,000 002 | t(⌊ν⌋): 2,001 742 (p2), 2,000 735 (p5) | +8,7·10⁻⁴, +3,7·10⁻⁴ | k tanlash chegarasi har xil: Excel normal kvantilga ν ≥ 1000 da o'tadi, dvigatel ν ≤ 5000 gacha t-taqsimotni ishlatadi (ν = 5000 da sakrash — R-03). GUM G.4.1/G.6.4 bo'yicha t(ν_eff) to'g'ri, normalga o'tish — konventsiya. **Metrologik qaror egasida — Q-1.** | P03 |
| **D-03** — todo (Q-2) | `excel-term-p2`, `-p3`, `-p5`: ν_eff | `Nuqta_2!D38` = 1438,575 53 | 1438,576 41 | +6·10⁻⁷ … +2,7·10⁻⁶ | Excel B tur komponentlariga ν = 10⁹ qo'yadi (cheksizlik o'rniga, `Nuqta_i!L27:L35`); bu Welch–Satterthwaite maxrajiga kichik hissa qo'shadi. Dvigatel ν_B = ∞ (GUM G.4.2). Dvigatel xatosi emas, **Excel konventsiyasi**. Tolerans qarori — Q-2. | P03 (yoki tolerans qarori) |
| **D-04** — **yopildi (egasi qarori Q-3 (b), 2026-11-18)** | `excel-gas-p2-mc` (10-test): 95,45 % MC intervali | qo'llanma 9.1-jadval: [−0,0111; 0,0469] | ENGINE 2.6.0, standart sozlama (adaptiv, n_dig = 2, GUM tekshiruvi δ/5; ν = 2 → mezon faqat interval uchlari): [−0,010 99; 0,046 88] (M = 10⁷ — chegara; erishilgan 2s = 5,8·10⁻⁵) | Δ = 1,1·10⁻⁴; 2·10⁻⁵ | Qo'llanma qiymati bitta M = 10⁶ simulyatsiyasidan — tarqoqligi (s_ref: mustaqil 8 takrorda 1,2·10⁻⁴ / 0,9·10⁻⁴) toleransga kiritildi: **tolerans = δ + 2·s_ref = 2,9·10⁻⁴ (quyi), 2,3·10⁻⁴ (yuqori)**; δ = 5·10⁻⁵ (n_dig = 2). Test majburiy (todo emas). Qo'llanma qiymati o'zgartirilmagan. Batafsil — pastda. | yopildi |
| **D-05** | `jcgm100-h2-X`: u_c(X) | Table H.3: 0,295 Ω | 0,295 58 Ω (→ 0,296) | +2·10⁻³ | 1-yondashuv (5.2.2 Eq. 16, juftlangan korrelyatsiya bilan) aniq hisobda 0,2956 beradi. Manbadagi 0,295 aslida 2-yondashuv qiymati (Table H.4: X_k lardan s/√5 = 0,2948). GUM ikkala yondashuv bir xil deydi (H.2.4), lekin 3-xonada farq bor. R va Z mos. **Manba nuansi**, dvigatel xatosi emas. | — (manba) |

### P03 da yopilgan farqlar — qanday yopildi

| ID | Yechim | Tekshiruv |
|---|---|---|
| D-01 | `src/engine/special.js::normalQuantile` — Wichura AS241 (PPND16). | `tests/engine/quantiles.test.js`: NORMSINV(0,97725) = 2,000 002 443 899 6 (1e-12, `Nuqta_1!D38`); mpmath bilan 1e-13. `excel-gas-p1`, `-term-p1`, `-term-p4` da k, U 1e-9 da o'tadi (todo emas). |
| D-02 | Egasi qarori Q-1(a): k = t(⌊ν_eff⌋) har doim, chegara yo'q; ν = ∞ → Φ⁻¹. | `excel-term-p2`, `-p3`, `-p5`: k, U toleransi 1e-3, sababi testda ("Excel ν ≥ 1000 da z ishlatadi; egasi qarori Q-1(a) — GUM G.4.1"). `-p3` (ν_eff = 5279) ham shu sababga ko'ra qo'shildi: P00 da u D-01 ostida edi (ν > 5000 → z), Q-1(a) dan keyin farq +2,4·10⁻⁴. `expectedDisplay` uchala nuqtada o'zgarmadi. Uzluksizlik va monotonlik testi (ν = 1000, 2000, 5000 atrofida). |
| D-07 | c_i — simvolik hosila (`parser.js::derivative`), sonli — zaxira/o'zaro tekshiruv, h = ε^⅓·max(|x|, u). | `tests/engine/sensitivity.test.js`: `jcgm100-h1` c_d = 1 (1e-12); 11 funksiya turida simvolik ↔ sonli. |
| D-09 | 2-tartibli hadlar (GUM 5.1.2 Note) — `sensitivity.js::secondOrderTerms`, standartda faqat diagnostika. | Y = X², x̄ = 0 → u² = 2u⁴; GUM H.1.7 (11,7 nm, 1,7 nm; u_c 32 → 34 nm) — `jcgm100-h1-2nd` va `second-order.test.js`. U = 0 ni hisobotda bloklash — P05. |

### D-04: P06 raqamlari (ENGINE 2.6.0, 2026-11-18)

Model: E = (I − 4)·1,25 − C_e; I — 3 ta kuzatuv (ν = 2) + ikki to'g'ri burchakli manba; C_e — to'g'ri burchakli. P = 95,45 %.
GUM: y = 0,017 917, u_c = 0,008 258, k = 2,5165 (ν_eff = 6,93), U = 0,020 781 → [−0,002 86; 0,038 70]. δ(n_dig = 2) = 5·10⁻⁵; δ(n_dig = 1) = 5·10⁻⁴.
Qo'llanma (9.1-jadval, "Monte-Karlo (10⁶)"): E = 0,0179; [−0,0111; 0,0469].

| Hisob (simmetrik interval) | M | y | quyi uch | yuqori uch | qo'llanmadan farq | Izoh |
|---|---|---|---|---|---|---|
| Adaptiv, n_dig = 2, mezon §7.9.4 k) (standart) | 10⁷ (chegara) | 0,017 93 | −0,010 99 | 0,046 88 | 1,1·10⁻⁴; 2·10⁻⁵ | **barqarorlashmadi**: u(y) = 0,024 (GUM u_c dan 3 marta katta) va barqaror emas — t₂ ning dispersiyasi cheksiz (§7.6 Note 2); `mc_not_converged`, `mc_variance_undefined` |
| Adaptiv, n_dig = 1, mezon §7.9.4 k) | 2·10⁴ | 0,017 82 | −0,011 78 | 0,047 69 | 6,8·10⁻⁴; 7,9·10⁻⁴ | "barqarorlashdi", lekin δ shishgan u(y) = 0,02 dan olingan (5·10⁻³) — natija qo'pol |
| Adaptiv, n_dig = 2, `criteria: 'interval'` (faqat uchlar, δ GUM u_c dan) | 1,359·10⁷ | 0,017 93 | −0,011 01 | 0,046 87 | 9·10⁻⁵; 3·10⁻⁵ | barqarorlashdi (uchlarning s = 2,5·10⁻⁵) |
| Adaptiv, n_dig = 1, `criteria: 'interval'` | 2,2·10⁵ | 0,017 84 | −0,010 85 | 0,046 60 | 2,5·10⁻⁴; 3,0·10⁻⁴ | δ = 5·10⁻⁴ ichida |
| Qat'iy M = 2·10⁷ | 2·10⁷ | 0,017 93 | −0,011 02 | 0,046 89 | 8·10⁻⁵; 1·10⁻⁵ | eng aniq baho (uchlarning s ≈ 2·10⁻⁵) |
| Qat'iy M = 10⁶, 20 ta urug' | 10⁶ | 0,017 917 ± 0,000 026 | −0,011 053 ± 0,000 111 (−0,011 30 … −0,010 79) | 0,046 883 ± 0,000 084 (0,046 70 … 0,047 06) | — | qo'llanma qiymati shu tarqoqlik ichida (0,4 σ; 0,2 σ) |

Eng qisqa interval (ma'lumot uchun): M = 2·10⁷ da [−0,011 21; 0,046 70]; M = 10⁶ da uchlarning s.o. 2,8·10⁻⁴ / 3,1·10⁻⁴. MCM u(y): 20 urug'da 0,0216 … 0,0421 (mavjud emas).

**Egasi qarori (2026-11-18, Q-3 (b)).** Dvigatelda n_dig = 2; 10-test toleransi = δ + 2·s_ref, s_ref — shu jadvaldan oldingi (P01) mustaqil 8 takrordagi standart og'ish (1,2·10⁻⁴ / 0,9·10⁻⁴). Egasi yig'indini ≈ 3,2·10⁻⁴ deb ko'rsatgan; formula bo'yicha 5·10⁻⁵ + 2·1,2·10⁻⁴ = 2,9·10⁻⁴ (quyi uch) va 5·10⁻⁵ + 2·0,9·10⁻⁴ = 2,3·10⁻⁴ (yuqori uch) chiqadi — testga shu qattiqroq qiymatlar yozildi (ikkalasi ham 3,2·10⁻⁴ dan kichik; farq egasiga xabar qilindi). Standart sozlamadagi natija [−0,010 99; 0,046 88] — farq 1,1·10⁻⁴ va 2·10⁻⁵, test o'tadi. Quyidagi jadval — qaror qabul qilinishidan oldingi (mezon `'all'` standart bo'lgan) holat; hozir ν ≤ 2 da mezon avtomatik `'interval'` (Q-5).

**Xulosa (qarordan oldin).** (1) Qo'llanma qiymati yangi dvigatel bilan statistik jihatdan mos (bitta M = 10⁶ simulyatsiyasining tarqoqligi ichida). (2) n_dig = 2 dagi δ = 5·10⁻⁵ tolerans bilan u **o'tmaydi va o'tishi mumkin emas**: qo'llanmadagi −0,0111 ning o'zi "haqiqiy" −0,011 02 dan 8·10⁻⁵ uzoqda. (3) Standart adaptiv mezon (§7.9.4 k) bu misolda hech qachon barqarorlashmaydi, chunki u(y) mavjud emas. Qarorlar — pastda Q-3 (qayta) va Q-5.

### P03 da topilgan yangi nuans

| ID | Qayerda | Kuzatuv | Qanday hisobga olingan |
|---|---|---|---|
| **D-11** | JCGM 100:2008 Table G.2 (78-bet), ν = 35, p = 90 % | Jadvalda **1,70**; aniq qiymat t₀.₉₀(35) = 1,689 57 (→ 1,69). Mustaqil mpmath hisobi ham 1,689 572 46 beradi. Jadvalning qolgan 167 katagi ±½ oxirgi xona ichida mos. | Manba nuansi (yaxlitlash). `quantiles.test.js` da shu katak uchun ≤ 0,011 farq ruxsat etilgan va izohlangan. |

## B. Manba nuanslari va kuzatuvlar (test yiqilmaydi)

| ID | Qayerda | Kuzatuv | Qanday hisobga olingan |
|---|---|---|---|
| **D-06** | QUAM A1 (`quam-a1`) | Manba u(V) ni komponentlardan 0,066 mL deb hisoblab, uni **0,07** ga yaxlitlab ishlatgan (Table A1.2, A1.3). Natijada u_c = 0,863 → 0,9 mg/L. Komponentlardan to'g'ridan-to'g'ri hisob u_c = 0,835 mg/L beradi (→ 0,8). | Test manba ishlatgan u(V) = 0,07 bilan yozilgan. U = 2 × 0,9 = 1,8 uchun tolerans ±0,15. |
| **D-07** — **yopildi (P03)** | `jcgm100-h1`, `ea4-02-s3` | Dvigatelning sonli hosilasi xatosi: H.1 da c_d = 1,000 006 5 (aniq qiymati 1), S3 da c_{δR_D} = 0,999 989 (aniq qiymati r_C·r = 1,000 010 5). Nisbiy xato 10⁻⁶…10⁻⁵ — katta qiymatli kirishlarda (l_S = 5·10⁷ nm, R_S = 10⁴ Ω) qadam h noto'g'ri tanlanadi. Natijalar manba aniqligida mos. | RISKS R-02 → P03 (simvolik hosila + sonli o'zaro tekshiruv). |
| **D-08** | `jcgm100-h2-R` | Korrelyatsiyalangan kirishlarda Welch–Satterthwaite ν_eff(R) = 0,13 (< 1) beradi. Manba ν bermaydi; GUM G.4.1 formulasi faqat mustaqil kirishlar uchun. | Test qilinmagan. P03/P05: korrelyatsiya bo'lsa ν_eff uchun ogohlantirish (linter). |
| **D-09** — qisman (P03: 2-tartibli hadlar) | `jcgm101-9-4-x0-r0-guf1` | 1-tartibli GUF u = 0 beradi (manbaga mos, lekin noto'g'ri — 9.4.2.2.8). Dvigatel `zero_u` ogohlantirishini chiqaradi (testda tekshiriladi). | 2-tartibli hadlar — P03; U = 0 ni hisobotda bloklash — P05. |
| **D-12** (P09) | Nordtest TR 537 ed. 4, §5.3 (p. 16) ↔ Appendix 5 (p. 41); `nordtest-tr537-nh4n-dup-low` | Matnda past diapazon (2–30 µg/L) uchun n = 47 deyilgan, Appendix 5 jadvalida esa 46 juftlik bosilgan (yuqori diapazon — 26, mos). 46 juftlikdan pooled s = 0,441 → 0,44 — manba qiymatiga mos. | Test jadvaldagi 46 juftlik bilan; n tekshirilmaydi. Manba nuansi. |
| **D-13** (P09) | QUAM:2012 A4, Bias study (p. 66); `quam-a4-recovery` | Manba "t_crit;41 ≅ 2.021" beradi — bu ν = 40 uchun jadval qiymati. Aniq t₀.₉₅(41) = 2,019 54 (dvigatel; GUM Table G.2 da ν = 40 → 2,02, ν = 45 → 2,01). Xulosa (t = 2,31 ≥ t_crit) o'zgarmaydi. | `recovery.tCrit` uchun tolerans ±0,002 (`reason` bilan); `recovery.significant` aniq tekshiriladi. Manba nuansi (≅). |
| **D-14** (P09) | Nordtest TR 537 ed. 4, §6.1 (p. 20) | Manba: "0.25/11.5 · 100 = 2.16 %"; aniq qiymat 2,174 % (→ 2,17). Xom qiymatlardan u(bias) = 4,15 %, manba qiymatlaridan 4,14 % — ikkalasi ham 4,1 % ga yaxlitlanadi, lekin birinchisi chegarada. | `tests/engine/topdown.test.js`: manba ishlatgan 2,16 bilan ±0,05; xom qiymatlar bilan ±0,06 (izoh bilan). Manba nuansi (yaxlitlash). |
| **D-15** (P10) | AQA:2021 Example E3, Table E3.1 va Eq. (E3.1) (p. 28); `aqa-e3-emit-methadone` | Manba metadon uchun PP = 0,988 beradi; Eq. (E3.1) ga manba qiymatlari (0,26; 1 − 0,018; 0,004) qo'yilsa 0,98854 (→ 0,989) chiqadi. Opiatlar va kokain (0,963) mos. | Tolerans ±0,001 (`reason` bilan). Manba nuansi (kesish). |
| **D-16** (P10) | UfS:2019 Figure A1.2 (p. 41), Figure A2.2 (p. 48) — robust ANOVA; `ufs-a1-nitrate-robust`, `ufs-a2-lead-robust` | RANOVA dasturi kodi repoda yo'q. Qayta tiklangan algoritm natijalari manbadan oxirgi xonalarda farq qiladi: A1 — o'rtacha 4408,319 vs 4408,3237; s_between 565,420 vs 565,399; s_samp 319,060 vs 319,048; s_anal 167,947 vs 167,943. Nisbiy farq ≤ 8·10⁻⁵ (asl dasturning yaqinlashish mezoni bo'lishi ehtimoli katta). Klassik ANOVA to'liq aniqlikda mos. | Robust kattaliklar uchun nisbiy tolerans 2·10⁻⁴ (`reason` bilan); natijada `sampling_robust_reconstructed`. RISKS R-21. |
| **D-17** (P10) | AQA:2021 Table E6.2 (p. 36); `aqa-e6-sarscov2` | Spetsifiklikning quyi 95 % chegarasi manbada 91,6 %; Eq. (8)–(11) (Wilson) bo'yicha 97/100 uchun 91,548 % (→ 91,5). Qolgan uch chegara (96,3; 100; 99,0) mos. | `specificity.wilson.low` uchun tolerans ±0,001 (`reason` bilan). Manba nuansi (ikki marta yaxlitlash). |
| **D-18** (P06) | JCGM 101:2008 §9.4 (Table 8, 9), §9.5 (Table 11) — eng qisqa interval; `jcgm101-9-4-mcm-*`, `jcgm101-9-5-mcm` | Eng qisqa interval uchlari o'rtacha va u(y) ga nisbatan ancha sekin barqarorlashadi (interval uzunligi minimum atrofida deyarli o'zgarmaydi). §9.5 da adaptiv protsedura (δ = 0,5 nm) "barqarorlashgan" natijada uchlarning urug'dan-urug'ga s.o. 0,51 / 0,45 nm (12 urug'; simmetrik intervalniki 0,14 / 0,22 nm) — ya'ni bloklar bo'yicha o'rtachaning barqarorligi (§7.9.4) yig'ma tanlanmadan olingan eng qisqa interval uchining aniqligini to'liq bildirmaydi. Manbaning o'zida ham ko'rinadi: Table 11 MCM [745, 932] — markazi 838,5; taqsimot 838 ga nisbatan simmetrik. Bizda 12 urug' o'rtachasi [744,33; 931,57]. §9.4 da x1 = 0,050: uchlarning s.o. 5–6·10⁻⁶ (M = 10⁶). | Tolerans: ½ oxirgi xona + 2·√2·s (s — o'lchangan, `tests/tools/mc-scatter.js`), sababi `tolerance.*.reason` da. Manba nuansi / usul xususiyati; dvigatel xatosi emas. |
| **D-19** (P07) | JCGM 102:2011 §6.5.2.3, EXAMPLE 2 (21-bet) — to'g'ri burchakli soha yuzi | Manbada yuz 40,1. Aniq k_q = Φ⁻¹(0,9875) = 2,2414 bilan 4·k_q²·u₁·u₂ = 40,19; manbadagi yaxlitlangan k_q = 2,24 bilan 40,14 → 40,1. Ya'ni manba yaxlitlangan k_q dan hisoblagan. EXAMPLE 1 (28,4) va ellips yuzlari (26,6; 11,8) ikkala usulda ham mos. | `tests/engine/multivariate.test.js`: yaxlitlangan k_q bilan ±0,05, aniq qiymat ±0,1 — sababi test izohida. Manba nuansi (oraliq yaxlitlash); dvigatel xatosi emas. |
| **D-20** (P07) | JCGM 102:2011 §9.4, Table 11 (MCM qatori); `jcgm102-9-4-mcm` | u(R) = 0,130 (mos); u(X): manba 0,536, bizda 0,544 ± 0,015; u(Z): manba 0,429, bizda 0,436 ± 0,015 (± — 8 urug' bo'yicha 2√2·s). ν = n − N = 3 da t-taqsimot dumlari og'ir: dispersiya bahosi sekin yaqinlashadi (ν = 3 da 4-moment mavjud emas), shuning uchun u(X), u(Z) urug'dan-urug'ga sezilarli o'zgaradi. | Tolerans: ½ oxirgi xona + 2√2·s (o'lchangan), sababi `tolerance.*.reason` da. Manba qiymati tolerans ichida. Usul xususiyati. |
| **D-21** (P07b) | JCGM 102:2011 §9.5.2.6 (p. 56), sezgirlik matritsasi C_x; `tests/engine/implicit.test.js` | Manbada C_x ning uchinchi elementi (∂h/∂B = R₀θ²) **"4.01 Ω°C²"** deb bosilgan; formula bo'yicha R₀θ² = 99,996 1 · 20,023 2² = **4,01·10⁴** Ω°C² (qo'shni elementlar "2.00 × 10³", "−1.00 × 10²" ko'paytuvchi bilan berilgan). | Manbadagi bosma xato (ko'paytuvchi × 10⁴ tushib qolgan): yakuniy natija u(θ̂) = 0,004 5 °C faqat 4,01·10⁴ bilan chiqadi va manba bilan mos. Test mantissani (4,01) va formulani tekshiradi. Dvigatel o'zgartirilmagan. |
| **D-22** (P12) | NIST/SEMATECH e-Handbook §1.3.5.17.1 (`docs/references/nist-ehandbook-p12/eda/section3/eda35h1.htm`), Grubbs misoli; `tests/engine/validation.test.js` | Manbada "Test statistic: G = 2.4687". Berilgan 8 ta qiymatdan aniq (ratsional arifmetika) hisob: G = 2,468 764 6… — 4 xonagacha **yaxlitlansa 2,4688**. | Manba qiymatni yaxlitlamasdan **kesgan** (Dataplot chiqishi). Test: 2,4687 ≤ G < 2,4688 va mustaqil aniq hisob (10⁻¹⁰). Kritik qiymat 2,032 va xulosa ("reject H₀") mos. Dvigatel o'zgartirilmagan. |
| **D-23** (P18) | ISO/TS 20914:2019 C.6.1, Table C.1 (egasi bergan qiymatlar — `tests/fixtures/iso20914/G9.json`); `tests/engine/medical.iso20914.test.js` | Manba: U_bias = **0,989 45**, U(Na) = **2,335 93**. Dvigatel (oraliq hisob yaxlitlanmaydi — CLAUDE.md): u_bias = √(0,450² + (0,65/√10)²) = 0,494 722 14 → U_bias = **0,989 444 3**; u(Na) = 1,167 968 3 → U = **2,335 936 6**. Farq: −5,7·10⁻⁶ va +6,6·10⁻⁶ (nisbiy −5,8·10⁻⁶; +2,8·10⁻⁶) — fixture toleransi (½ birlik = 5·10⁻⁶) dan tashqarida. **Sababi (tekshirildi):** manba yaxlitlangan oraliq qiymatlardan hisoblagan — 2·√(0,450² + 0,205 55²) = 0,989 446 → 0,989 45; 2·√(0,63² + 0,85² + 0,494 72²) = 2,335 935 → 2,335 93. Fixture qiymati va toleransi O'ZGARTIRILMAGAN; ikki qator `discrepancy: "D-23"` belgisi bilan todo-test. G9 ning qolgan qatorlari (u_crm, SD_mean, u_bias, u(Na), %U) tolerans ichida. **Egasiga savol:** bu ikki qator uchun (a) farq manba nuansi sifatida qabul qilinadi (belgi qoladi) yoki (b) kutilgan qiymat / tolerans egasi tomonidan aniqlashtiriladi. Yaxlitlangan natijaga ta'sir yo'q (U = 2,3 mmol/l). **Egasi qarori (24.11.2026): (a)** — farq manba nuansi sifatida qabul qilindi; ikki qator todo-test sifatida izoh bilan qoladi. |
| **D-10** | `tests/fixtures/README.md`, `tests/verify-excel.js` | `verify-excel.js` sarlavhasidagi fayl nomi `…gazoanalizator.xlsx` haqiqiy fixture nomiga (`…_KEDR-07.xlsx`) mos emas edi (PLAN P01). | Tuzatildi (izoh). |

## C. Gemini hisoboti (`docs/audit/gemini-audit-2026-11.md` §8.1, T1–T18) ↔ asl manba

| T | Gemini manbasi | Tekshiruv natijasi | Bizdagi misol |
|---|---|---|---|
| T1 | Zichlik Excel | Raqamlar Excel bilan mos (0,998 209 8; 0,000 628 65; 996,01; 2,0025; 0,001 258 9). | `excel-density` (Excel kataklaridan) |
| T2 | KEDR-07, 1-nuqta | Mos (u_c = 0,003 089 8; U = 0,006 179 6 → 0,0062). | `excel-gas-p1` |
| T3 | KEDR-07, 2-nuqta + MC | Mos (ν 6,9307; k 2,5165; U 0,020 781; MC [−0,0111; 0,0469]). | `excel-gas-p2`, `excel-gas-p2-mc` |
| T4 | KEDR-07, 3-nuqta | Mos. "COOMET §5.7.3 yagona k = 2,52 (U = 0,031)" — COOMET R/GM/32:2017 §5.7.3 bilan solishtirildi (2026-12-09, qaydnoma `docs/references/COOMET_R_GM_32_2017-NOTES.md`): barcha nuqtalarda bir xil k — **mos**; qaysi k (eng kattasi) — manbada yo'q, loyiha talqini (Excel bilan mos). | `excel-gas-p3` |
| T5 | MS-MK-3, 5 nuqta | Mos (ν_eff 2,01·10⁹ / 1438,58 / 5279,34 / 1,52·10⁹ / 3416,37; muvofiqlik `Nuqta_4!D50`, `Nuqta_5!D50` = "NOANIQ ZONA"). | `excel-term-p1…p5` |
| T6 | GUM H.1 + JCGM 101 §9.5 + "NPL MS1" | Gemini y, ν, k, U ni "manbada yo'q" deydi — **noto'g'ri**: GUM H.1.5–H.1.6 (l = 50,000 838 mm, ν_eff = 16,7, k₉₉ = 2,92, U₉₉ = 93 nm) va JCGM 101 Table 11 (GUF 838/32/[745, 931]; MCM 838/36/[745, 932]) bularni beradi. "NPL MS1" hisoboti repoda yo'q. | `jcgm100-h1`, `jcgm101-9-5-guf`, `jcgm101-9-5-mcm` (**verified**, P06) |
| T7 | JCGM 101 §9.3 + "NPL MS1" | Kirishlar mos; natijalarni "manbada yo'q" deydi — **noto'g'ri**: Table 6 (GUF1 1,2340/0,0539/[1,1285; 1,3395]; MCM 1,2341/0,0754/[1,0834; 1,3825]). | `jcgm101-9-3-guf1`, `jcgm101-9-3-mcm` |
| T8 | GUM H.3 | y₁ = −0,1712, y₂ = 0,00218, s(y₁), s(y₂), r = −0,930, s = 0,0035 mos. "t = 23,8 °C da b = −0,1629, u_c = 0,0011" — **manbada yo'q**: GUM b(30 °C) = −0,1494 °C, u_c = 0,0041 °C ni beradi (H.3.4, Eq. H.14); 0,0011 — t̄ dagi s(y₁′) (H.17). | `jcgm100-h3` (**verified**, P08: 33 kattalik ±½ oxirgi xona) |
| T9 | GUM H.4 | Gemini "manbada yo'q" deydi — GUM H.4 da raqamli natijalar bor. Hozircha misol yozilmagan. | — (keyingi nomzod) |
| T10–T13, T17 | ISO/TS 28037/28038, GTC hujjati, PMC maqola | Pullik ISO va tashqi manbalar `docs/references/` da yo'q → **tekshirilmagan** (CLAUDE.md: GTC/MSL, NIST ochiq manbasi qo'shilgach). P08 da WTLS/GLS/polinom faqat o'zaro tekshiruvlar bilan (`unverified`). | `york-pearson-wtls` (unverified) |
| T14 | NIST Uncertainty Machine qo'llanmasi | PDF repoda yo'q → **tekshirilmagan**. | `nist-um-ratio` (unverified) |
| T15 | Nordtest TR 537 | "148 ± 10 µg/L" manbada bor (TR 537 ed.4, 6–7-betlar, natijani ifodalash misoli: "Concentration of ammonium nitrogen (NH4-N) = 148 ± 10 µg L-1", ±7 %). **P09:** Gemini raqamlari ishlatilmadi; qiymatlar to'g'ridan-to'g'ri manbadan: u(R_w) = 1,67 %, RMS_bias = 2,26 %, u(C_ref) = 1,52 %, u(bias) = 2,73 %, u_c = 3,20 %, U = 6,40 ≈ 7 % (§3.2, p. 10; Appendix 4, p. 40). Manba U ni yuqoriga yaxlitlagan (7 %): 148 µg/L uchun 10,4 → 10; dastur 2 qiymatli raqam bilan 6,4 % (9,5 µg/L) beradi. | `nordtest-tr537-nh4n` (**verified**, P09) + 5 ta qo'shimcha TR 537 misoli |
| T16 | "EA-4/02 M:2022 Supplement S1" (Y = X²) | **Havola noto'g'ri**: EA-4/02 M:2022 da S1 — "Introduction" (28-bet); Y = X² misoli yo'q (RISKS R-02). Formula u = √2·s² (m = 0) — GUM 5.1.2 Note dan kelib chiqadi, lekin bu raqamli misol emas. | P03: mustaqil qo'lda hisob bilan |
| T18 | QUAM A1–A6 | Gemini A1 natijalarini "manbada yo'q" deydi — **noto'g'ri**: Table A1.1 va A1.5–A1.6: 1002,7 ± 1,8 mg/L (u_c = 0,9). | `quam-a1` |

## Egasining javoblari (2026-11-13)

- **Q-1 → (a)** har doim t(⌊ν_eff⌋); normalga o'tish chegarasi olib tashlandi; ν = ∞ → aniq normal kvantil. `excel-term-p2/-p3/-p5` da k, U toleransi 1e-3 (D-02). **Bajarildi (P03).**
- **Q-2 → todo.** D-03 todo holatida; dvigatel ν_B = ∞ (GUM G.4.2).
- **Q-3 →** hozir n_dig = 1 (`excel-gas-p2-mc-ndig1` — majburiy), n_dig = 2 (`excel-gas-p2-mc`) — P06 ga bog'langan todo.
- **Q-4 → tasdiqlandi.** H.1, S2, A1 dagi toleranslar saqlanadi, sababi `tolerance.*.reason` da.

## Egasining javoblari (P06, 2026-11-18)

- **Q-3 → (b).** Dvigatelda n_dig = 2; 10-test toleransi = δ + 2·s_ref (s_ref — D-04 dagi mustaqil 8 takror). Qo'llanma qiymati o'zgartirilmaydi. 10-test todo dan chiqarildi. **Bajarildi.**
- **Q-5 →** ν ≤ 2 bo'lgan istalgan t-kirishda (JCGM 101 §6.4.9: ν > 2 bo'lmasa dispersiya cheksiz) `criteria: 'interval'` avtomatik; hisobotda "u(y) aniqlanmagan (ν ≤ 2), faqat qamrov intervali" (uch tilda). **Bajarildi** (`criteria: 'auto'` — standart; natijada `u: null`, `uDefined: false`).
- **Q-6 →** hozirgidek: normal bo'lmagan korrelyatsiyada MCM natijasi berilmaydi; topilmada sabab va "LPU natijasi amal qiladi". Ko'p o'lchovli t — P07 ga. **Bajarildi** (matnlar). **P07 da yopildi (2.7.0):** juftlangan A tur kuzatuvlari ko'p o'lchovli t dan tanlanadi; zichlik etaloni va JCGM 100 H.2 da MCM yana natija beradi. Eslatma: egasi "JCGM 102:2011 §6.5" deb ko'rsatgan; PDF da ko'p o'lchovli t-taqsimot — **§5.3.2** (11-bet), §6.5 — "Coverage region for the output quantity". Kod va hujjatlarda §5.3.2 yozildi.
- **Q-7 → tasdiqlandi.** A tur usul 3 MCM da t₍n−1₎(x̄, s²/n); s.o. = s/√n·√((n−1)/(n−3)) = usul 3 dagi u_A (JCGM 101 §6.4.9.4).
- **Q-8 →** §8 GUM tekshiruvida standart δ/5 (JCGM 101 §8.2), oddiy MCM da δ; M chegarasiga yetilsa erishilgan tolerans hisobotda; δ ga tushirish — laboratoriya sozlamasi, hisobotda belgi bilan. **Bajarildi** (`validation`, `tolDivisor`, `result.validation`; laboratoriya sozlamasi `mcTolerance`).

## Egasiga savollar (P06, 2026-11-18) — tarix

- **Q-3 (qayta, D-04).** 10-test toleransi: (a) n_dig = 1 majburiy bo'lib qoladi; (b) n_dig = 2, tolerans = δ + qo'llanma qiymatining noaniqligi; (c) qo'llanma qiymatini yangilash.
- **Q-5.** ν ≤ 2 da adaptiv mezon: (a) §7.9.4 so'zma-so'z; (b) avtomatik `criteria: 'interval'`; (c) qat'iy M.
- **Q-6.** Normal bo'lmagan korrelyatsiya: natija berilmaydi / Gauss copula / ko'p o'lchovli t / Gauss yaqinlashuvi standart.
- **Q-7.** A tur usul 3 MCM da: t₍n−1₎ yoki N(0, u_A²).
- **Q-8.** §8.2 dagi δ/5 standart bo'lsinmi.

## Egasiga savollar (P01, tarix)

- **Q-1 (D-02).** ν_eff katta bo'lganda k qanday tanlanadi? Variantlar:
  - (a) har doim t(⌊ν_eff⌋) — GUM G.4.1 ga eng yaqin;
  - (b) ν_eff ≥ 1000 da normal z — Excel fayllari bilan to'liq mos;
  - (c) boshqa chegara.

  Displey natijasi uch variantda ham o'zgarmaydi. Lekin 1e-9 dagi etalon mosligi faqat (b) da bo'ladi.
- **Q-2 (D-03).** Excel ν_B = 10⁹ konventsiyasi uchun ν_eff solishtiruvi qanday bo'lsin? Variantlar:
  - (a) ν_eff ni 10⁻⁵ nisbiy tolerans bilan solishtirish;
  - (b) dvigatelga "ν_B = 10⁹" moslik rejimi qo'shish (tavsiya etilmaydi);
  - (c) todo holatida qoldirish.
- **Q-3 (D-04).** 10-test (MC intervali) uchun majburiy tolerans:
  - (a) n_dig = 1, δ = 5·10⁻⁴ — hozir o'tadi;
  - (b) n_dig = 2, δ = 5·10⁻⁵ — P06 dagi adaptiv M dan keyin. Hozircha todo.
- **Q-4.** Manba natijani yaxlitlangan oraliq qiymatdan hisoblagan hollarda (U = k × yaxlitlangan u_c; masalan H.1, S2, A1) toleransga oraliq yaxlitlash tarqalishini qo'shish qoidasini tasdiqlaysizmi? Har bir holat `tolerance.*.reason` da yozilgan.

## D-P23. Standartlar auditi (P23, 2026-11-29): ISO 11352:2025, ISO 21748:2017, ISO 28037:2026, ISO 5725-2:2025

Manba: egasi 2026-11-26 da Standartlar institutidan olgan rasmiy nusxalar. **Standart matni, PDF yoki skan repoda yo'q va joylanmaydi** (litsenziya — xizmat doirasida foydalanish); bu yerda faqat shifr, band / formula / jadval raqami va test uchun son qiymatlar. Band raqamlari va qiymatlarni egasi ko'chirgan (`transcribed: owner, 2026-11-26`).

"Kodda (P23 gacha)" ustuni — audit paytidagi holat (`5dc1fb7`, ENGINE 2.12.0); fayl:qator o'sha holat bo'yicha.

| # | Tekshirilgan joy | Kodda (P23 gacha) | Standartda | Farq | Nima qilindi |
|---|---|---|---|---|---|
| **A1** | `src/engine/topdown/bias.js:83–87` — PT: u(C_ref,i) | `s_R,i/√n_Lab,i`; 1,25 faqat `robust: true` da (Nordtest TR 537 §6.2). Provayder `uRef` yoki `U/k` bersa — o'sha ustun (`:78–82`) | ISO 11352:2025 §8.3.3, Formula (8): `1,25·s_R,i/√n_p,i` (provayder noaniqlik bermasa, konsensus o'rtacha); provayder qiymati bo'lsa — o'sha | **bor**: 1,25 har doim emas edi | **tuzatildi** — `standard: 'ISO 11352:2025'` da 1,25 har doim; maydon yo'q / `NT TR 537 ed.4` — avvalgidek. Test: C.2 (5,78 % ↔ 5,72 %) |
| **A2** | `bias.js:93–97` — u(C_ref) va u_b (PT) | arifmetik o'rtacha; `u = √(RMS² + u(C_ref)²)` | Formula (9): arifmetik o'rtacha; Formula (10): `√(D_rms² + u(C_ref)²)` | yo'q | o'zgarmadi; test qo'shildi (o'rtacha ≠ RMS) |
| **A3** | `bias.js:68–71` — bir nechta CRM | `rms = √(Σb_i²/N)`; u(C_ref) — o'rtacha; `u = √(rms² + u(C_ref)²)` | Formula (4)–(5): `u_b = √(u(C_ref)² + b_rms²)`, `b_rms = √(Σb_i²/n_r)` | yo'q (u(C_ref) ni bir nechta CRM bo'yicha birlashtirish usuli — egasi bergan ko'chirmada yo'q; kodda o'rtacha qoldi) | o'zgarmadi; test qo'shildi |
| **A4** | `bias.js:61–67` — bitta CRM | `√(bias² + (s_bias/√n)² + u(C_ref)²)` | Formula (6): `√(b² + (s_b/√n_M)² + u(C_ref)²)` | yo'q | formula o'zgarmadi; **qo'shildi**: CRM ning xom o'lchashlari (`items[].values`) — x̄, CV_b = s_b/x̄, n_M oraliq yaxlitlashsiz. Test: C.1 |
| **A5** | `src/engine/topdown/index.js:154` va `bias.js:17` | faqat PT: `MIN_PT_ROUNDS = 6` → `topdown_few_pt_rounds`; u(R_w) va CRM uchun tekshiruv yo'q | u(R_w): ≥ 20 o'lchash (§8.2, Foreword); CRM: ≥ 6 seriya (§8.3.2); PT: ≥ 6 namuna (§8.3.3) | **bor**: ikkita tekshiruv yo'q edi | **qo'shildi** (faqat ISO 11352:2025 rejimida): `rw_n_lt_20` (+ `rw_n_lt_20_preliminary`, info — "dastlabki baho"), `crm_runs_lt_6`, `pt_samples_lt_6`; chegaralar — `topdown/standards.js` |
| **A6** | `src/engine/topdown/reproducibility.js:72–82` — u(δ̂); `index.js:177–183` — yig'indi | `u(δ̂) = √((s_R² − (1 − 1/n)·s_r²)/p)`, `pLabs` = p, `nRep` = n; `u_c² = s_R² + u²(δ̂)·[methodBias] + Σu_i²` | ISO 21748:2017 §10, Formula (14)–(15): `u(δ̂) = √[(s_R² − (1 − 1/n)·s_r²)/p + u²(μ̂)]` | **bor**: `u²(μ̂)` hadi yo'q edi. p va n **aralashmagan** (nomlari boshqa: `pLabs`, `nRep`) | avvalgi yo'l **o'zgartirilmadi** (mavjud natijalar); **yangi yo'l** `standard: 'ISO 21748:2017'` — `topdown/iso21748.js`, maydonlar `s_r, s_R, p, n, n_r, u_mu, biasCorrected, extras`. Manbada u(δ̂) uchun raqamli misol yo'q → `topdown_no_source_example` (info) |
| **A7** | `reproducibility.js` — rutinada takrorlar | `n_r` umuman yo'q (asos har doim `s_R`); u(δ̂) `methodBias` bloki berilsa qo'shiladi | 11-band, Table 1: `s_L² + s_r²/n_r`, `s_L² = s_R² − s_r²`; u(δ̂) — faqat tadqiqotda bias tuzatmasi qo'llangan va e'tiborsiz bo'lmasa | **bor**: n_r yo'q edi | **qo'shildi** yangi yo'lda (`n_r`, `biasCorrected`). Test: C.1 (verified), n_r = 2 (hosila) |
| **A8** | `reproducibility.js:38–69` — laboratoriya s_r tekshiruvi | χ² testi: `(n − 1)·s_lab²/s_r² ≤ χ²_P(n − 1)`; ixtiyoriy moslash `s_R′² = s_R² − s_r² + s_lab²`; `unverified` | ISO 21748:2017 §7.3 (7.3.1–7.3.2) | **solishtirilmadi**: §7.3 mezoni (formula / kritik qiymat) egasi bergan ko'chirmada yo'q | o'zgarmadi, `unverified` belgisi qoldi (faqat avvalgi yo'lda). **Egasidan kerak:** §7.3.1–7.3.2 dagi mezon |
| **A9** | `src/engine/regression/fit.js` (WLS, GLS), `wtls.js` (x va y noaniqligi), `predict.js` | havolalar `ISO/TS 28037:2010 §6, §7, §10` ("repoda yo'q"); WLS — Aitken; WTLS — York et al. (2004); to'g'ri baholashda u(x₀) yo'q | ISO 28037:2026: 6-band (WLS), 7-band (stimul + javob), 8-band (javob kovariatsiyalari), 9-band (to'liq kovariatsiya), 10.2 (teskari), 10.3 (to'g'ri baholash) | havolalar eskirgan; **E.2.2 — farqsiz**; **E.3.2 — D-24** (pastda); 10.3 uchun u(x₀) kiritish yo'q edi | havolalar yangilandi; `predict[]` ga `{ x, ux }` qo'shildi (10.3); **P23b:** 7-band GUM ga mos usul (`gum-consistent`) — D-24 yopildi; 9-band (to'liq kovariatsiya) — **yo'q** (rejalashtirilgan); 8-band (GLS) — misolsiz, unverified |
| **A10** | `src/engine/validation/cochran.js:13`, `grubbs.js`, `linter/rules/a04-grubbs-outlier.js:34` | kritik qiymatlar **formuladan** (jadval kodda yo'q); havola `ISO 5725-2:2019 §7.3.3` / `ISO 5725-2 §7.3.4` | ISO 5725-2:2025 §8.3.4 / Table 5 (Cochran), §8.3.5 / Table 6 (Grubbs) | havolalar eskirgan; qiymatlar — egasi solishtiradi (ilova pastda) | faqat `ref` yangilandi; qiymatlar **o'zgartirilmadi**; `(unverified)` qoldi. **Juft (ikki chetki) Grubbs testi kodda yo'q** |

**To'xtash qoidasi bo'yicha:** hech bir tuzatish `tests/cases/` dagi mavjud verified misol natijasini o'zgartirmadi (snapshot: 91 / 91 — sonlar bit darajasida bir xil; `york-pearson-wtls` da faqat `ref` matni — "ISO/TS 28037" → "ISO 28037:2026", talab bo'yicha).

### D-24 — ISO 28037:2026 E.3.2 (7-band): u(a), u(b), u(a, b) — **yopildi (P23b, 2026-11-29, ENGINE 2.14.0)**

> **Qanday yopildi.** `uncertaintyMethod: 'gum-consistent'` (`src/engine/regression/gdr.js`; ISO 28037:2026 §7.1.3, §7.2.1 — baho, Annex F — kovariatsiya: oshkormas ko'p chiqishli model, C_q·Z = C_p, V_q = Z·V_p·Zᵀ): a = −3,496 447; b = 244,439 130; u(a) = 11,727 218; u(b) = 12,199 575; u(a, b) = −142,846 463; r(a, b) = −0,998 458; χ²_obs = 2,838 886 — manbaning barcha ko'rsatilgan xonalarida mos; to'g'ri baholash y₀ = 236,053 9, u(y₀) = 1,406 5 (manba 236,05; 1,4). Fixture'dagi 4 ta `discrepancy` belgisi olib tashlandi (todo-testlar endi oddiy test). Avvalgi yaqinlashuv (`wtls.js`) **o'zgartirilmadi**: `uncertaintyMethod` yo'q hisoblar (eski saqlangan hisoblar, `york-pearson-wtls`) o'sha natijani beradi — egasi qarori 2026-11-29 ("legacy"); uning E.3.2 dagi qiymatlari fixture'da `status: "regression-baseline"` (manba emas).
>
> **16,6 / 16,8 farqi (manba nuansi).** Manba "kovariatsiya e'tiborsiz qoldirilsa" u(y₀) = 16,6 pmol/mol deb yozadi. Mustaqil qayta hisob: √(u²(a) + x₀²u²(b) + b²u²(x₀)) = 16,79 (GUM ga mos u(a), u(b) bilan; egasi hisobi — 16,8); avvalgi yaqinlashuv qiymatlari bilan — 16,61. Manbadagi hisoblash tafsiloti noma'lum, shuning uchun test aniq qiymatni emas, "to'g'ri u(y₀) dan kamida 10 marta katta" ekanini tekshiradi (egasi ko'rsatmasi).

#### Tarix (P23): u(a), u(b), u(a, b) — todo (egasiga savol)

| Kattalik | Manba (7.2.1) | Dvigatel (WTLS, York et al. 2004) | Nisbiy farq | Sonli J·V·Jᵀ |
|---|---|---|---|---|
| a, pmol/mol | −3,4964 | −3,496 447 | 1,3·10⁻⁵ — **mos** | — |
| b | 244,4391 | 244,439 130 | 1,2·10⁻⁷ — **mos** | — |
| χ²_obs (ν = 3) | 2,839 | 2,838 886 | −4,0·10⁻⁵ — **mos** | — |
| u(a), pmol/mol | 11,7272 | 11,603 420 | **−1,06·10⁻²** | 11,727 218 |
| u(b) | 12,1996 | 12,068 855 | **−1,07·10⁻²** | 12,199 575 |
| u(a, b), pmol/mol | −142,8465 | −139,819 423 | **−2,12·10⁻²** | −142,846 463 |
| r(a, b) | −0,9985 | −0,998 425 | −7,5·10⁻⁵ (oxirgi xonada 1 birlik) | −0,998 458 |
| y₀ (x₀ = 0,980), pmol/mol | 236,05 | 236,053 901 | **mos** | — |
| u(y₀), u(x₀) = 0,005 | 1,4 | 1,405 808 | **mos** (ko'rsatilgan xonada) | 1,406 6 |

- **Sabab (sonli tekshiruv, `tests/engine/regression-iso28037.test.js`):** manba qiymatlari WTLS baholovchisining **kiritilgan** (x_i, y_i) bo'yicha yakobiani bilan noaniqlikning tarqalish qonuniga (J·V·Jᵀ, JCGM 100 §5 / JCGM 102 §6.3) 4 o'nlik xonagacha mos keladi. Dvigateldagi York et al. (2004) Eq. (13) standart xatolari **tuzatilgan** nuqtalardagi vaznli yig'indilardan hisoblanadi — x-noaniqliklari kichik bo'lganda ikkalasi yaqinlashadi (P23 topshirig'idagi "TS dagi yechimlar x-noaniqliklari kichik bo'lganda yaroqli" izohiga mos). Baholarning o'zi (a, b) va χ² bir xil.
- **Qilinmagan (ataylab):** tolerans kengaytirilmadi; `wtls.js` algoritmi o'zgartirilmadi (mavjud `york-pearson-wtls` va P08 natijalari o'zgarardi). Fixture'da 4 qator `discrepancy: "D-24"` → todo-test.
- **Ta'sir:** WTLS da parametr noaniqliklari va ulardan hosil bo'ladigan u (bashorat) bu misolda ≈ 1 % kichik (konservativ EMAS). `regression_method_unverified` belgisi WTLS da qoladi.
- **Egasi qarori (2026-11-29):** GUM ga mos 7-band algoritmi **P23b** da yoziladi; ungacha todo. Savol (tarix): 2026-nashrdagi GUM ga mos yechimni alohida bosqichda (P23b) yozamizmi — va u standart bo'ladimi (WTLS natijalari o'zgaradi → versiya) yoki York formulasi "ilova usuli" sifatida qoladimi?

### D-25 — QUAM:2012 Table A2.3, 13-qator (P21, 2026-12-07): alohida u(y, xᵢ)² kataklari — **testga kiritilmagan, egasiga ma'lumot**

Manba: EURACHEM/CITAC QUAM:2012, Example A2, Table A2.3 (bosma 49-bet, PDF 55). Fixture: `tests/fixtures/quam2012/A2.3.json`.

| Katak | Manba | Dvigatel (`kragten().rows[i].d2`) | Oxirgi xonaning ½ birligida mosmi |
|---|---|---|---|
| C13 (rep) | 2.62E-9 | 2.6079E-9 | **yo'q** (2.61E-9) |
| D13 (m) | 1.16E-9 | 1.1663E-9 | **yo'q** (1.17E-9) |
| E13 (P) | 9E-10 | 8.7731E-10 | ha |
| F13 (M) | 4E-12 | 3.6117E-12 | ha |
| G13 (V) | 5.041E-9 | 5.0670E-9 | **yo'q** |
| **B13 (yig'indi)** | **9.72E-9** | **9.7221E-9** | **ha** |
| **B15 (u(y))** | **0.000099** | **0.00009860** | **ha** |

- **Sabab (taxmin, manbadan ko'rinadi):** 13-qator kataklari 12-qatorning *ko'rsatilgan* (yaxlitlangan) qiymatlaridan olingan — G13 = 5,041E-9 = 0,000071² (G12 = −0,000071), holbuki yaxlitlanmagan farq −7,1183E-5 → 5,0670E-9. 12-qator (C12…G12), yig'indi (B13) va u(y) (B15) dvigatel bilan oxirgi xonagacha mos.
- **Qaror (CLAUDE.md — qiymat yoki tolerans "o'tsin" deb o'zgartirilmaydi):** C13…G13 fixture'ning `expected` ro'yxatiga **kiritilmagan** (sababi `note` da); majburiy testlar — B11, C12…G12, B13, B15. Dvigatel oraliq qiymatlarni yaxlitlamaydi — o'zgartirilmaydi.
- **Table A3.3 sahifasi:** topshiriqda "56 / 62-bet" deyilgan; jadvalning o'zi bosma **57**-betda (PDF **63**) — fixture'da manbadagi sahifa yozilgan (56-betda A3.5 matni boshlanadi). Qiymatlarga ta'siri yo'q.
- **Egasiga savol yo'q** — ma'lumot uchun; agar C13…G13 ni ham majburiy qilish kerak bo'lsa (tolerans sababi bilan), egasi aytadi.

### D-26 — ISO 11352:2025 Annex C.5 (Table C.8, kumush): u(R_w), u_c, U — manba oraliq qiymatlarni yaxlitlagan (P27c, 2026-12-09) — **egasi qarori (2026-12-09): todo qoladi**

Manba: ISO 11352:2025, C.5 (Table C.8). Fixture: `tests/fixtures/iso11352-2025/C.5.json` (sonlar egasi bergan litsenziyalangan nusxadan; matn repoda yo'q).

| Kattalik | Manba | Dvigatel (yaxlitlanmagan) | Oxirgi xonaning ½ birligida mosmi |
|---|---|---|---|
| s (o'rtacha karta) = 15 / 3 | 5 | 5 | ha |
| s (oraliq karta) = 15 / 3,69 | 4,1 | 4,0650 | ha |
| u(R_w) | 6,5 | 6,4440 | **yo'q** |
| b_RMS | 3,96 | 3,9621 | ha |
| u_b | 4,97 | 4,9697 | ha |
| u_c | 8,18 | 8,1377 | **yo'q** |
| U (k = 2) | 16,36 | 16,2754 | **yo'q** |

- **Sabab (manbadan ko'rinadi):** manba 15 / 3,69 ni 4,1 ga yaxlitlab, u(R_w) = √(5² + 4,1²) = 6,466 → **6,5** ni oladi, so'ng u_c = √(6,5² + 4,97²) = 8,182 → 8,18; U = 2 · 8,18 = 16,36. Yaxlitlangan oraliq qiymatlar bilan bu sonlar aynan chiqadi — `tests/engine/topdown-iso11352.test.js` ("D-26 …" testi) shuni isbotlaydi.
- **Qaror (CLAUDE.md — qiymat / tolerans "o'tsin" deb o'zgartirilmaydi; oraliq hisoblar yaxlitlanmaydi):** u(R_w), u_c, U qatorlari fixture'da `discrepancy: "D-26"` — **todo-test**; qolgan qatorlar (5; 4,1; b_RMS; u_b) — majburiy. Dvigatel o'zgartirilmaydi. C.4 (karbamazepin, Table C.7) — barcha qatorlar mos, majburiy.
- **Egasi qarori (2026-12-09):** (a) — todo-test bo'lib qoladi (tavsiya qilingan variant).
- **Avvalgi savol:** (a) D-26 qatorlari todo bo'lib qoladi (tavsiya — D-23 bilan bir xil yondashuv) yoki (b) bu qatorlar uchun tolerans manbaning oraliq yaxlitlashi bilan asoslanib kengaytiriladi (masalan u_c uchun ±0,05).

### D-27 — ISO 19036:2019 §9.2 (aniqlash chegarasidagi natija): y_LOQ − U va 10^(y_LOQ + U) — manbadagi yaxlitlash va arifmetik siljish (P19, 2026-12-09) — **egasi qarori (2026-12-09): todo qoladi**

Manba: ISO 19036:2019, §9.2 misoli (ΣC = 0, x_LOQ = 10 / 1,1). Fixture: `tests/fixtures/iso19036-2019/9.2.json` (sonlar egasi bergan litsenziyalangan nusxadan; matn repoda yo'q).

| Kattalik | Manba | Dvigatel (yaxlitlanmagan) | Oxirgi xonaning ½ birligida mosmi |
|---|---|---|---|
| u_c | 0,470 | 0,4697 | ha |
| U (k = 2) | 0,940 | 0,9394 | ha |
| x_LOQ | 9,091 | 9,0909 | ha |
| y_LOQ = log₁₀ x_LOQ | 0,959 | 0,9586 | ha |
| y_LOQ + U | 1,899 | 1,8980 | ha |
| y_LOQ − U | 0,019 | 0,0182 | **yo'q** |
| 10^(y_LOQ + U) | 79,16 | 79,26 | **yo'q** |

- **Sabab:** (1) manba y_LOQ − U ni yaxlitlangan 0,959 − 0,940 = 0,019 dan oladi; aniq qiymat 0,018 2. (2) manbada "10^1,899 = 79,16" yozilgan, lekin 10^1,899 = 79,25 (10^1,898 0 = 79,26) — manbadagi arifmetik siljish; yakuniy ko'rinish "[0,0; 79,2]" ga ta'sir qilmaydi.
- **Qaror (CLAUDE.md — qiymat / tolerans "o'tsin" deb o'zgartirilmaydi; oraliq hisoblar yaxlitlanmaydi):** ikki qator fixture'da `discrepancy: "D-27"` — **todo-test**; qolgan 5 qator majburiy. Dvigatel o'zgartirilmaydi.
- **Egasiga savol:** (a) ikki qator todo bo'lib qoladi (tavsiya — D-23, D-26 bilan bir xil yondashuv) yoki (b) bu ikki qator uchun manbaning yaxlitlashi bilan asoslangan kengroq tolerans.

### D-28 — ISO 13528:2022 §9.7.2: |E_n| = 1,0 chegarasi — loyiha qoidasi R-26 #1 bilan farq (2026-12-09) — **yopildi: egasi qarori (b), 2026-12-09**

Manba: ISO 13528:2022 §9.7.2; ISO/IEC 17043:2023 B.4.1.3 e) (egasi bergan litsenziyalangan nusxalar; matn repoda yo'q). Ikkala standart: |E_n| < 1,0 — qabul, **|E_n| ≥ 1,0 — harakat signali**. Loyiha (R-26 #1, egasi 2026-11-19; Eurachem PT Guide 2021 §7.2.4 bilan mos): |E_n| ≤ 1 — qoniqarli, ya'ni aynan 1,0 — qoniqarli.

- **Formulalar** (§9.4.1 (14), §9.5.1 (15), §9.6.1 (19), §9.7.1 (20)) — Annex E.4 (Table E.6 / E.7, 21 ishtirokchi × 4 ball) bilan **to'liq mos** (`tests/fixtures/iso13528-2022/E.4.json`). z, z′, ζ talqini (§9.4.2, §9.6.2: ≤ 2,0 / 2,0 < · < 3,0 / ≥ 3,0) — `PT_LIMITS` bilan mos.
- **Farq faqat E_n = 1,0 nuqtasida** (E.4 da bunday qiymat yo'q — misol natijalari o'zgarmaydi).
- **Egasiga savol:** (a) R-26 #1 qoladi (Eurachem), hisobotda manba "Eurachem PT Guide" deb ko'rsatiladi; (b) ISO 13528 / ISO/IEC 17043 ga o'tish — yangi hisoblar uchun |E_n| ≥ 1 qoniqarsiz, eski saqlangan raundlar avvalgi bahoda (P23 "legacy" qoidasi bo'yicha) — **tavsiya (b)**: akkreditatsiya baholovchisi ISO/IEC 17043 ga tayanadi.
- **Egasi qarori (2026-12-09): (b).** ENGINE 2.24.0: `uc-pt/1` da `enRule: 'ISO 13528:2022'` — |E_n| ≥ 1 qoniqarsiz; yangi seriyalar shu qoida bilan yaratiladi; `enRule` yo'q (eski seriyalar) — R-26 #1, natija bit darajasida o'zgarmagan. Todo-test majburiy testga aylantirildi (`tests/engine/pt-iso13528.test.js`, legacy holati ham).

### D-29 — ISO 28037:2026 E.5.2: V_x / V_y tuzilmasi talqini va u(y₀) = 0,059 (2026-12-09) — **egasi qarori 2026-12-09: (1) tasdiqlandi, (2) todo**

Manba: ISO 28037:2026 E.5.2 (Table E.4; E.5.2.2–E.5.2.5) — egasi bergan litsenziyalangan nusxa, matn repoda yo'q. Fixture `tests/fixtures/iso28037-2026/E.5.2.json`.

- **(1) Kovariatsiya tuzilmasi.** Misol matnini so'zma-so'z o'qilsa V_y ning diagonali ham, diagonaldan tashqari elementlari ham 0,006² kPa² — matritsa **singular** (§9.2.1 musbat aniqlanganlikni talab qiladi). Fixture'da manba havola qilgan maqola (Palenčár va b., Meas. Sci. Rev. 22 (2022) 293, eq. (22)) tuzilmasi ishlatilgan: V_x = 0,0038²·I + 0,0014²·11ᵀ, V_y = 0,006²·I + 0,006²·11ᵀ (keyin E.5.2.2 dagidek × 1,44). Shu talqinda a, b, u(a), u(b), u(a, b), χ² (oshirilgan va asl 25,785) manba bilan oxirgi xonagacha mos. **Bu talqin — loyiha tanlovi; dvigatel har qanday musbat aniqlangan V ni qabul qiladi, talqin faqat testga tegishli.**
- **(2) u(y₀).** E.5.2.4 da u(x₀) = 0,016 mA bilan u(y₀) = 0,059 kPa berilgan; dvigatel 0,016 bilan 0,0611 beradi. 0,059 ga yaxlitlanmagan u(x₀) = 0,0155 mA (0,0592) mos keladi — manba oraliq qiymatni yaxlitlab yozgan. y₀ = 13,083 mos. **Todo-test** (`evaluation.u`); qiymat / tolerans o'zgartirilmadi.
- **Egasiga savol:** (a) (1) talqinini tasdiqlash; (b) (2) — D-23 / D-26 / D-27 kabi todo qoladi (tavsiya) yoki fixture'ga u(x₀) = 0,0155 bilan qo'shimcha qator.
- **Egasi qarori (2026-12-09, tavsiya bo'yicha):** (1) Palenčár (2022) eq. (22) talqini tasdiqlandi; (2) u(y₀) — todo-test qoladi, qiymat / tolerans o'zgartirilmaydi, qo'shimcha qator qo'shilmaydi.

### Ilova (A10): koddagi Cochran va Grubbs kritik qiymatlari — egasi ISO 5725-2:2025 Table 5, Table 6 bilan solishtiradi

Manba belgisi: **bu qiymatlar standart jadvalidan ko'chirilmagan** — `src/engine/validation/cochran.js::cochranCritical` va `grubbs.js::grubbsCriticalValue` formulalaridan hisoblangan (ENGINE 2.13.0, `node tests/tools/critical-values.js`), 3 o'nlik xonagacha yaxlitlab ko'rsatilgan (kodda yaxlitlanmaydi). p — laboratoriyalar soni, n — har bir laboratoriyadagi natijalar soni. Farq topilsa — qiymat o'zgartirilmaydi, shu faylga yoziladi.

Eslatma: Grubbs uchun ISO jadvalidagi "5 %" / "1 %" ustunlari kodning qaysi variantiga (`two` — α/(2p) yoki bir tomonlama — α/p) mos kelishini egasi jadvaldan aniqlaydi (linter A4 va `validation` standart holatda `two`, α = 0,05 ishlatadi). **Juft Grubbs testi (ikki eng katta / ikki eng kichik) kodda yo'q** — jadvalning shu qismi solishtirilmaydi.

#### Cochran C — `cochranCritical(p, n, α)` = 1 / (1 + (p − 1) / F_{α/p; n−1, (p−1)(n−1)})

| p | n=2, 1 % | n=2, 5 % | n=3, 1 % | n=3, 5 % | n=4, 1 % | n=4, 5 % | n=5, 1 % | n=5, 5 % | n=6, 1 % | n=6, 5 % |
|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 0.993 | 0.967 | 0.942 | 0.871 | 0.883 | 0.798 | 0.833 | 0.746 | 0.793 | 0.707 |
| 4 | 0.968 | 0.906 | 0.864 | 0.768 | 0.781 | 0.684 | 0.721 | 0.629 | 0.676 | 0.589 |
| 5 | 0.928 | 0.841 | 0.789 | 0.684 | 0.696 | 0.598 | 0.633 | 0.544 | 0.588 | 0.506 |
| 6 | 0.883 | 0.781 | 0.722 | 0.616 | 0.626 | 0.532 | 0.563 | 0.480 | 0.520 | 0.445 |
| 7 | 0.838 | 0.727 | 0.664 | 0.561 | 0.568 | 0.480 | 0.508 | 0.431 | 0.466 | 0.397 |
| 8 | 0.794 | 0.680 | 0.615 | 0.516 | 0.521 | 0.438 | 0.463 | 0.391 | 0.423 | 0.359 |
| 9 | 0.754 | 0.638 | 0.573 | 0.477 | 0.481 | 0.403 | 0.425 | 0.358 | 0.387 | 0.328 |
| 10 | 0.717 | 0.602 | 0.536 | 0.445 | 0.447 | 0.373 | 0.393 | 0.331 | 0.357 | 0.303 |
| 11 | 0.684 | 0.570 | 0.504 | 0.417 | 0.418 | 0.348 | 0.366 | 0.308 | 0.332 | 0.281 |
| 12 | 0.653 | 0.541 | 0.475 | 0.392 | 0.392 | 0.326 | 0.343 | 0.288 | 0.310 | 0.262 |
| 13 | 0.624 | 0.515 | 0.450 | 0.371 | 0.369 | 0.307 | 0.322 | 0.271 | 0.291 | 0.246 |
| 14 | 0.599 | 0.492 | 0.427 | 0.352 | 0.350 | 0.291 | 0.304 | 0.255 | 0.274 | 0.232 |
| 15 | 0.575 | 0.471 | 0.407 | 0.335 | 0.332 | 0.276 | 0.288 | 0.242 | 0.259 | 0.220 |
| 16 | 0.553 | 0.452 | 0.389 | 0.319 | 0.316 | 0.262 | 0.274 | 0.230 | 0.246 | 0.208 |
| 17 | 0.532 | 0.434 | 0.372 | 0.305 | 0.301 | 0.250 | 0.261 | 0.219 | 0.234 | 0.198 |
| 18 | 0.514 | 0.418 | 0.357 | 0.293 | 0.288 | 0.240 | 0.249 | 0.209 | 0.223 | 0.189 |
| 19 | 0.496 | 0.403 | 0.343 | 0.281 | 0.276 | 0.230 | 0.239 | 0.200 | 0.214 | 0.181 |
| 20 | 0.480 | 0.389 | 0.330 | 0.270 | 0.265 | 0.221 | 0.229 | 0.192 | 0.205 | 0.174 |
| 21 | 0.465 | 0.377 | 0.318 | 0.261 | 0.255 | 0.212 | 0.220 | 0.185 | 0.197 | 0.167 |
| 22 | 0.451 | 0.365 | 0.307 | 0.252 | 0.246 | 0.204 | 0.212 | 0.178 | 0.189 | 0.160 |
| 23 | 0.437 | 0.354 | 0.297 | 0.243 | 0.237 | 0.197 | 0.204 | 0.171 | 0.182 | 0.155 |
| 24 | 0.425 | 0.343 | 0.287 | 0.235 | 0.229 | 0.191 | 0.197 | 0.166 | 0.176 | 0.149 |
| 25 | 0.413 | 0.334 | 0.278 | 0.228 | 0.222 | 0.185 | 0.190 | 0.160 | 0.170 | 0.144 |
| 26 | 0.402 | 0.325 | 0.270 | 0.221 | 0.215 | 0.179 | 0.184 | 0.155 | 0.164 | 0.139 |
| 27 | 0.391 | 0.316 | 0.262 | 0.215 | 0.209 | 0.174 | 0.179 | 0.150 | 0.159 | 0.135 |
| 28 | 0.382 | 0.308 | 0.255 | 0.209 | 0.202 | 0.168 | 0.173 | 0.146 | 0.154 | 0.131 |
| 29 | 0.372 | 0.300 | 0.248 | 0.203 | 0.197 | 0.164 | 0.168 | 0.142 | 0.150 | 0.127 |
| 30 | 0.363 | 0.293 | 0.241 | 0.198 | 0.191 | 0.159 | 0.164 | 0.138 | 0.145 | 0.124 |
| 31 | 0.355 | 0.286 | 0.235 | 0.193 | 0.186 | 0.155 | 0.159 | 0.134 | 0.141 | 0.120 |
| 32 | 0.347 | 0.279 | 0.229 | 0.188 | 0.181 | 0.151 | 0.155 | 0.130 | 0.138 | 0.117 |
| 33 | 0.339 | 0.273 | 0.224 | 0.184 | 0.177 | 0.147 | 0.151 | 0.127 | 0.134 | 0.114 |
| 34 | 0.332 | 0.267 | 0.218 | 0.179 | 0.173 | 0.144 | 0.147 | 0.124 | 0.131 | 0.111 |
| 35 | 0.325 | 0.262 | 0.213 | 0.175 | 0.168 | 0.140 | 0.144 | 0.121 | 0.127 | 0.108 |
| 36 | 0.318 | 0.256 | 0.209 | 0.171 | 0.165 | 0.137 | 0.140 | 0.118 | 0.124 | 0.106 |
| 37 | 0.312 | 0.251 | 0.204 | 0.168 | 0.161 | 0.134 | 0.137 | 0.116 | 0.121 | 0.103 |
| 38 | 0.306 | 0.246 | 0.200 | 0.164 | 0.157 | 0.131 | 0.134 | 0.113 | 0.119 | 0.101 |
| 39 | 0.300 | 0.241 | 0.196 | 0.161 | 0.154 | 0.128 | 0.131 | 0.111 | 0.116 | 0.099 |
| 40 | 0.294 | 0.237 | 0.192 | 0.158 | 0.151 | 0.126 | 0.128 | 0.108 | 0.114 | 0.097 |

#### Grubbs, bitta chetga chiquvchi — `grubbsCriticalValue(p, α, side)` = ((p − 1)/√p)·√(t²/(p − 2 + t²))

`two`: t = t_{α/(2p); p−2}; `max` / `min` (bir tomonlama): t = t_{α/p; p−2}.

| p | two, 1 % | two, 5 % | bir tomonlama, 1 % | bir tomonlama, 5 % |
|---|---|---|---|---|
| 3 | 1.155 | 1.154 | 1.155 | 1.153 |
| 4 | 1.496 | 1.481 | 1.492 | 1.462 |
| 5 | 1.764 | 1.715 | 1.749 | 1.671 |
| 6 | 1.973 | 1.887 | 1.944 | 1.822 |
| 7 | 2.139 | 2.020 | 2.097 | 1.938 |
| 8 | 2.274 | 2.127 | 2.221 | 2.032 |
| 9 | 2.387 | 2.215 | 2.323 | 2.110 |
| 10 | 2.482 | 2.290 | 2.410 | 2.176 |
| 11 | 2.564 | 2.355 | 2.484 | 2.234 |
| 12 | 2.636 | 2.412 | 2.549 | 2.285 |
| 13 | 2.699 | 2.462 | 2.607 | 2.331 |
| 14 | 2.755 | 2.507 | 2.658 | 2.372 |
| 15 | 2.806 | 2.548 | 2.705 | 2.409 |
| 16 | 2.852 | 2.586 | 2.747 | 2.443 |
| 17 | 2.894 | 2.620 | 2.785 | 2.475 |
| 18 | 2.932 | 2.652 | 2.821 | 2.504 |
| 19 | 2.968 | 2.681 | 2.853 | 2.531 |
| 20 | 3.001 | 2.708 | 2.884 | 2.557 |
| 21 | 3.031 | 2.734 | 2.912 | 2.580 |
| 22 | 3.060 | 2.758 | 2.939 | 2.603 |
| 23 | 3.087 | 2.780 | 2.963 | 2.624 |
| 24 | 3.112 | 2.802 | 2.987 | 2.644 |
| 25 | 3.135 | 2.822 | 3.009 | 2.663 |
| 26 | 3.158 | 2.841 | 3.029 | 2.681 |
| 27 | 3.179 | 2.859 | 3.049 | 2.698 |
| 28 | 3.199 | 2.876 | 3.068 | 2.714 |
| 29 | 3.218 | 2.893 | 3.086 | 2.730 |
| 30 | 3.236 | 2.908 | 3.103 | 2.745 |
| 31 | 3.253 | 2.924 | 3.119 | 2.760 |
| 32 | 3.270 | 2.938 | 3.135 | 2.773 |
| 33 | 3.286 | 2.952 | 3.150 | 2.787 |
| 34 | 3.301 | 2.965 | 3.164 | 2.799 |
| 35 | 3.316 | 2.978 | 3.178 | 2.812 |
| 36 | 3.330 | 2.991 | 3.191 | 2.824 |
| 37 | 3.343 | 3.003 | 3.204 | 2.835 |
| 38 | 3.356 | 3.014 | 3.216 | 2.846 |
| 39 | 3.369 | 3.025 | 3.228 | 2.857 |
| 40 | 3.381 | 3.036 | 3.239 | 2.868 |
