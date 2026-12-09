# Hisoblash dvigateli API (`src/engine/`) — ENGINE_VERSION 2.9.0

> Holat: P07b, 2026-11-19 (2.9.0: oshkor bo'lmagan model, atan2, eng kichik qamrov sohasi — §13.4–13.5; 2.8.0: laboratoriya jarayonlari — [§14](#14-laboratoriya-jarayonlari-p11); 2.7.0: vektor chiqish, JCGM 102:2011 — [§13](#13-kop-ozgaruvchili-modellar-p07); 2.6.0: Monte-Karlo 2.0 — [§12](#12-monte-karlo-20-p06); 2.5.0: qaror qoidasi, hisob hujjati — [§11](#11-qaror-qoidasi-hisob-hujjati-va-hisobot-shakllari-p05b); 2.4.0: linter — `result.findings`, model turi — [§10](#10-linter-resultfindings-va-model-turi-p05a); 2.3.0: maxsus rejimlar — [§9](#9-maxsus-rejimlar-p10); 2.2.0: TOP_DOWN rejimi — [§8](#8-top_down-rejimi-uc-topdown1-p09); 2.1.0: REGRESSION rejimi — [§7](#7-regression-rejimi-uc-regression1-p08); §1–§6 dagi bir o'lchamli GUM yo'li 2.0.0 dan beri o'zgarmagan, natijalar bit darajasida bir xil). Dvigatel — sof ES modullar. Ular DOM'ga, global brauzer obyektiga va brauzer xotirasiga bog'liq emas (`grep -r "document\|window\|localStorage" src/engine` — bo'sh). Bir xil kod brauzerda, Node'da va (P15) serverda ishlaydi.
> Yaxlitlash dvigatelda **yo'q**: u hisobot qatlamida bajariladi (`src/report/rounding.js`, CLAUDE.md).

```js
// Node (≥ 20.19 / 22.12) yoki brauzer
import { evaluate, monteCarlo, ENGINE_VERSION } from './src/engine/index.js';
import { roundResult } from './src/report/rounding.js';

const r = evaluate(modelSpec);            // → Result | { error, detail }
const rr = roundResult(r.y, r.U, r.roundUp);  // → { Uround, yround, digits, resultText }
```

CommonJS'dan: `require('./src/engine/index.js')` (Node `require(esm)`; `src/engine/package.json` → `"type": "module"`).
Brauzer UI uchun moslik qatlami: `src/js/calc.js` (`<script type="module">`) P00 dagi `window.Calc` API'sini saqlaydi.

## 1. Modullar

| Fayl | Vazifasi | Asosiy manba |
|---|---|---|
| `index.js` | yagona eksport nuqtasi | — |
| `version.js` | `ENGINE_VERSION` (semver) | CLAUDE.md |
| `spec.js` | `normalize(spec)`, `toModel(state)` — modelSpec formatlari | — |
| `evaluate.js` | `evaluate(spec)` — to'liq GUM baholashi | JCGM 100:2008 §4–§6, Annex G |
| `parser.js` | tokenizer → AST → kompilyatsiya; `derivative(ast, x)` simvolik hosila | §4.1, §5.1.3 |
| `sensitivity.js` | c_i (simvolik + sonli o'zaro tekshiruv), 2- va 3-tartibli hosilalar, 5.1.2 Note hadlari | §5.1.2 Note, §5.1.3 |
| `typeA.js` | `typeA`, `typeAx` (1/2/3-usul, ↑/↓), `correlation` | §4.2, §5.2.3 |
| `typeB.js` | taqsimot bo'luvchilari, `typeB`, `valueOrExpr` | §4.3, F.2.2.1 |
| `coverage.js` | `coverage(P, ν, rule)` — k = t_P(ν_eff) | G.3, G.4.1 Note 1 |
| `special.js` | ln Γ, ln B, I_x(a,b), Φ, Φ⁻¹ (Wichura AS241), t-taqsimot CDF/kvantil | A&S 26.5, 26.7 |
| `units.js` | birliklarni tahlil qilish, o'lchamlik vektori, affin °C ↔ K, AST bo'yicha o'lchamlik | GUM-6 §5.5 (tamoyil; algoritmga manba misoli yo'q) |
| `conformity.js` | MPE bilan muvofiqlik, ko'p nuqtali bir xil k | ISO/IEC 17025 §7.8.6; COOMET R/GM/32:2017 §5.7.3 (bir xil k; "eng katta" — loyiha talqini) |
| `montecarlo.js` | `monteCarlo`, `createMonteCarlo` — adaptiv / qat'iy M, intervallar, GUM tekshiruvi, korrelyatsiya (P06), §12 | JCGM 101:2008 §7.7, §7.9, §8 |
| `mc/rng.js` | R(0, 1): kengaytirilgan Wichmann–Hill; `xorshift32` (faqat eski natijani takrorlash) | JCGM 101:2008 C.3.3, Table C.2 |
| `mc/distributions.js` | tanlash: to'g'ri burchakli, egri trapetsiya, trapetsiya, uchburchak, arksinus, Gauss, t, eksponensial, log-normal (unverified), ko'p o'lchovli Gauss (Cholesky) | JCGM 101:2008 §6.4, C.4–C.6 |
| `mc/legacy.js` | ENGINE ≤ 2.5.0 dagi MCM — o'zgarishsiz (audit izi) | — |
| `regression/index.js` | `evaluateRegression(spec)` — REGRESSION rejimi (P08), §7 | JCGM 100:2008 H.3; QUAM:2012 E.4 |
| `regression/fit.js`, `linalg.js` | polinom (1–3-daraja) OLS / WLS / GLS — oqartirish + Householder QR | H.3.2 Eq. (H.13); QUAM Eq. (E3.4) |
| `regression/wtls.js` | to'g'ri chiziq, u(x_i) va u(y_i) (iterativ WTLS) | York et al. 2004 (repoda yo'q — unverified) |
| `regression/predict.js` | to'g'ri bashorat Y(x), teskari bashorat x̂₀ | H.3.4 Eq. (H.15); QUAM Eq. (E3.2)–(E3.5) |
| `regression/chi2.js` | χ² CDF va kvantil (model yaroqliligi testi) | A&S 6.5.29, 6.5.31, 26.4 |
| `regression/urange.js` | "U — diapazon" ifodasi | ILAC P14 (repoda yo'q — unverified) |
| `topdown/index.js` | `evaluateTopDown(spec)` — TOP_DOWN rejimi (P09), §8; X11 / X12 ogohlantirishlari | Nordtest TR 537 ed. 4 §3.2; QUAM:2012 §7.6, §7.7, §7.9 |
| `topdown/scale.js` | nisbiy / mutlaq shkala nazorati (`unit` yoki `relative: true`), birlik o'tkazish | Nordtest TR 537 §4.3 |
| `topdown/rw.js` | u(R_w): nazorat namunasi qatori, dublikatlar, nazorat chegaralari, tayyor s / CV | Nordtest TR 537 §5, Appendix 5–6 |
| `topdown/bias.js` | u(bias): CRM, PT raundlari, recovery (RMS) | Nordtest TR 537 §6, Appendix 4 |
| `topdown/recovery.js` | R_m, u(R_m), t-test, tuzatilgan / tuzatilmagan | QUAM:2012 A4; §7.7.8–7.7.9, §7.16 |
| `topdown/reproducibility.js` | s_R asosida (avvalgi yo'l); laboratoriya s_r tekshiruvi, u(δ̂) | QUAM:2012 §7.6, A6; Nordtest §7; ISO 21748:2017 Formula (15) (u(μ̂) = 0) — manba misolisiz, unverified |
| `topdown/iso21748.js` (P23) | `standard: 'ISO 21748:2017'`: s_L² + s_r²/n_r + u²(δ̂) + Σc²u²(x) | ISO 21748:2017 §10, Formula (14)–(15); 11-band, Table 1; misol C.1 |
| `topdown/standards.js` (P23) | standart tanlovi, ISO 11352:2025 chegaralari (1,25; 20; 6; 6) | ISO 11352:2025 §8.2, §8.3.2, §8.3.3 |
| `topdown/level.js` | u(x) = √(s₀² + (x·s₁)²), s₀ va s₁ ni aniqlash | QUAM:2012 E.5.2.1 Eq. [1], E.5.5.2 |
| `sampling/index.js` | `evaluateSampling` — dublikat usuli, klassik va robust ichma-ich ANOVA, U′, ᶠU (P10), §9.1 | EURACHEM/CITAC UfS:2019 §9.4–9.5, A1, A2 |
| `qualitative/index.js` | `evaluateQualitative` — 2×2 jadval, SS, SP, LR, posterior, Wilson va Clopper–Pearson (P10), §9.2 | EURACHEM/CITAC AQA:2021 §3.2, §4.2–4.4 |
| `micro/index.js`, `micro/iso19036.js` | `evaluateMicro` → `evaluateMicroIso` (`standard: 'ISO 19036:2019'`, P19) yoki avvalgi BETA hisob, §9.3 | ISO 19036:2019 (P19 — verified); standartsiz — BETA |
| `medical/index.js` | `evaluateMedical` — M9, IQC darajalari: u = √(u_cal² + u_Rw² + u_bias²); oraliq, lotlar / tizimlar / davrlar, bias (CRM), log₁₀, §5.2 (P10; P18 da kengaytirildi), §9.4 | ISO/TS 20914:2019 (PDF repoda yo'q — misollar `tests/fixtures/iso20914/`, G1–G11) |
| `linter/index.js`, `linter/rules/*.js` | `lint(spec, result, ctx)` — metrologik linter: X1–X12, A1–A4, M1, D1, W1, W2 (P05a, P05b); M2–M4 — Monte-Karlo natijasi uchun (P06), §10, §12 | [LINTER_RULES.md](LINTER_RULES.md) |
| `util.js` | `toNum`, `isBlank`, `pairKey` | — |

Bog'liqlik: `engine` hech narsaga bog'liq emas. `report → engine` (faqat natija maydonlari), `ui → report, engine`.

## 2. Kirish: `modelSpec`

REGRESSION rejimi alohida format bilan beriladi — `uc-regression/1` (§7); `evaluate()` uni `evaluateRegression()` ga uzatadi. TOP_DOWN rejimi — `uc-topdown/1` (§8), `evaluateTopDown()`. Maxsus rejimlar (P10) — `uc-sampling/1`, `uc-qualitative/1`, `uc-micro/1`, `uc-medical/1` (§9). Quyidagi uch ko'rinish — bir o'lchamli GUM baholashi uchun (`spec.js::normalize`):

1. **`uc-model/1`** — kanonik format (P04 shablon interpreteri shuni yaratadi);
2. **`{ format: 'calc-state/v2', state }`** — UI holati (`uc_state_v2`), test misollari (`tests/cases/**.json`);
3. **format maydonisiz** `state` obyekti — P00 dagi `Calc.evaluate(state)` bilan moslik.

```js
/**
 * @typedef {Object} ModelSpec            // format 'uc-model/1'
 * @property {'uc-model/1'} format
 * @property {OutputSpec[]} outputs       // bitta element — bir o'lchovli natija (o'zgarmagan); bir nechta — vektor natija (§13)
 * @property {InputSpec[]} inputs
 * @property {('↑'|'↓'|'')[]} [directions] // qatorlar bo'yicha o'qish yo'nalishi (barcha kirishlar uchun umumiy)
 * @property {TypeBSpec[]} [typeB]
 * @property {Object<string, number>} [covB]  // B tur kovariatsiyalar: { 'a|b': u(a,b) }
 * @property {Settings} [settings]
 *
 * @typedef {Object} OutputSpec
 * @property {string} formula             // "ρ = m / V" yoki "m / V"; bitta kirish bo'lsa bo'sh bo'lishi mumkin
 * @property {string} [unit]              // natija birligi ("g/cm³")
 *
 * @typedef {Object} InputSpec
 * @property {string} name
 * @property {string} [unit]              // ixtiyoriy; berilsa o'lchamlik tekshiriladi
 * @property {(number|string)[]} observations   // kuzatuvlar (bitta qiymat — o'zgarmas/etalon qiymat)
 * @property {{method?:1|2|3, sp?:number, nup?:number, directional?:boolean}} [typeA]
 *
 * @typedef {Object} TypeBSpec
 * @property {string} name
 * @property {string} input               // qaysi kirishga tegishli (calc-state da: `param`)
 * @property {number|string} halfWidth    // yarim kenglik a yoki kirish o'rtachalaridan ifoda ("0.0002*I + 0.002")
 * @property {'rect'|'normal'|'triang'|'ushape'|'resol'} distribution
 * @property {number} [k]                 // normal uchun bo'luvchi (standart 2)
 * @property {number} [nu]                // erkinlik darajasi (bo'sh — ∞, GUM G.4.2)
 * @property {number} [sensitivity]       // birlik o'tkazuvchi ko'paytuvchi (model c_i dan ALOHIDA)
 * @property {string} [unit]
 *
 * @typedef {Object} Settings
 * @property {number} [P=0.9545]          // qamrov ehtimoli
 * @property {'nu'|'k2'} [kMethod='nu']   // 'nu' — t_P(ν_eff); 'k2' — k = 2 qat'iy (EA-4/02 §5)
 * @property {'floor'|'interpolate'|'exact'} [nuRule='floor']  // ν_eff kasr bo'lsa (GUM G.4.1 Note 1)
 * @property {boolean} [paired=true]      // juftlangan qatorlardan korrelyatsiya (GUM 5.2.3)
 * @property {boolean} [secondOrder=false]// 5.1.2 Note dagi 2-tartibli hadlarni u_c ga qo'shish
 * @property {number} [nonlinThreshold=0.01] // nochiziqlilik indeksi chegarasi (ogohlantirish)
 * @property {'error'|'value'|'unknown'} [modelKind='unknown']  // model natijasi: xato E = X − X_ref | qiymat Y (nominal bilan) — §10
 * @property {number|string} [nominal]    // modelKind = 'value' uchun nominal
 * @property {string|number} [mpe]        // MPE (son yoki ifoda) — muvofiqlik; byudjetga KIRMAYDI
 * @property {number} [range]             // keltirilgan xato uchun diapazon
 * @property {number} [cmc]               // U < CMC → ogohlantirish
 * @property {'normal'|'up'} [rounding]   // faqat hisobot qatlami uchun uzatiladi (result.roundUp)
 */
```

`calc-state/v2` (`uc_state_v2`) ↔ `uc-model/1` moslik: `params` ↔ `inputs[].name`, `measurements[p]` ↔ `inputs[].observations`, `settings.typeA[p]` ↔ `inputs[].typeA`, `typeB[].param` ↔ `typeB[].input`, `model` ↔ `outputs[0]`, ixtiyoriy `units[p]` ↔ `inputs[].unit`. O'tkazish: `toModel(state)`.

## 3. Chiqish: `Result`

```js
/**
 * @typedef {Object} Result
 * @property {string} engineVersion       // '2.0.0'
 * @property {OutputResult[]} outputs     // hozir bitta element; yuqori darajadagi y, uc, … — outputs[0] bilan bir xil
 * @property {number} y                   // natija bahosi (yaxlitlanmagan)
 * @property {number} uc                  // yig'indi standart noaniqlik
 * @property {number} uc2                 // u_c² (secondOrder.included bo'lsa — 2-tartibli hadlar bilan)
 * @property {number} uc2FirstOrder       // faqat 1-tartibli hadlar (GUM Eq. 10/13)
 * @property {number} nuEff               // Welch–Satterthwaite (∞ bo'lishi mumkin; P03 dan cap yo'q)
 * @property {number} k                   // qamrov koeffitsiyenti
 * @property {number} U                   // kengaytirilgan noaniqlik (yaxlitlanmagan)
 * @property {Coverage} coverage
 * @property {InputResult[]} inputs       // x̄, s, u_A, u_B, u, c, cMethod, ν, …
 * @property {PairResult[]} pairs         // r, kovariatsiyalar, 2·c_i·c_j·u(x_i,x_j)
 * @property {BudgetRow[]} budget         // kind: 'A' | 'B' | 'corr' | 'second'; contrib, share (%)
 * @property {SecondOrder|null} secondOrder
 * @property {{checked:boolean, output:string|null}} units   // o'lchamlik tahlili (output — masalan 'L^-3·M')
 * @property {Finding[]} findings         // P05a: linter topilmalari (§10)
 * @property {{required:boolean, reasons:McmReason[]}} mcm   // P20 (2.11.0): LPU → MCM qaror qoidasi (pastda); sonli natijaga ta'sir qilmaydi
 * @property {'error'|'value'|'unknown'} modelKind, {number|null} nominal, {number|null} deviation   // og'ish: E yoki Y − Y_nom; ko'rsatilmagan — null
 * @property {{code:string, param?:string, value?:any}[]} warnings   // DEPRECATED (2.4.0): findings dan foydalaning; bir versiya davomida qoladi
 * @property {{code:string}[]} notes      // ma'lumot (masalan units_unchecked)
 * @property {Object|null} conf           // { mpe, ratio, simple, guarded, pending? } — oddiy/himoyalangan qabul; model turi (yoki nominal)
 *                                        //   ko'rsatilmagan bo'lsa simple = guarded = 'na', pending = 'model_kind' | 'nominal'
 * @property {number|null} gamma          // keltirilgan xato, % (= |deviation| / range · 100; deviation yo'q bo'lsa null)
 * @property {Object|null} verify         // GUM H.2, 2-yondashuv: u_A to'g'ridan-to'g'ri va formula bo'yicha
 * @property {boolean} roundUp            // hisobot qatlami uchun: settings.rounding === 'up'
 * @property {string} symbol, formulaText, unit, kMethod, nuRule
 * @property {number} P, ucNoCorr, corrEffectPct, relUc, relU
 *
 * @typedef {Object} Coverage
 * @property {'t'|'normal'|'k2'} method   // ν = ∞ → 'normal' (aniq Φ⁻¹)
 * @property {'floor'|'interpolate'|'exact'} nuRule
 * @property {number} nuUsed              // k uchun ishlatilgan ν (floor: ⌊ν_eff⌋, ν < 1 → 1)
 * @property {number} P
 *
 * @typedef {Object} SecondOrder          // JCGM 100:2008 §5.1.2 Note
 * @property {number} u2                  // Σ_i Σ_j [½(∂²f/∂x_i∂x_j)² + ∂f/∂x_i·∂³f/∂x_i∂x_j²]·u²(x_i)·u²(x_j)
 * @property {number} index               // u2 / u_c²(1-tartibli)
 * @property {number} threshold
 * @property {boolean} included           // settings.secondOrder
 * @property {boolean} validCondition     // kirishlar korrelyatsiyasiz (manbadagi shart; normal taqsimot — foydalanuvchi mas'uliyati)
 * @property {boolean} numeric            // simvolik hosila cheksiz bo'lib, sonli zaxira ishlatilganmi
 * @property {{a:string, b:string, value:number}[]} terms
 */
```

### 3.1. `result.mcm` — LPU → MCM avtomatik qaror qoidasi (P20, ENGINE 2.11.0; P24, ENGINE 2.18.0)

`src/engine/mcm-decision.js` (sof modul). **Chegaralar — loyiha qarori (egasi, 2026-11-21), me'yoriy talab emas** (JCGM 101:2008 §5.7, §5.8 da LPU shartlari bor, son yo'q). Sonli natija (y, u_c, ν_eff, k, U) o'zgarmaydi; linter A1 (dispersiya ulushi > 90 %) bu qoidadan mustaqil.

```js
/** mcmDecision(result, settings, opts?) → { required, reasons, unevaluated? }
 * @typedef {Object} McmReason
 * @property {'a'|'b'|'c'|'d'} code
 *   a — nochiziqlilik: secondOrder.index > nonlinThreshold (0,01), yoki biror c_i = 0 (value: 'c = 0', param)
 *   b — bitta normal bo'lmagan manba (rect, ushape, trap, ctrap, triang, resol): |c_i|·u(x_i) / u_c > 0,50 (nisbat — ulush emas)
 *   c — asimmetrik kirish taqsimoti (exp, lognorm; value — taqsimot kodi) yoki settings.physicalBounds: { lower?, upper? }
 *       berilgan va |y − chegara| < U (value — masofa, threshold — U, source — 'lower' | 'upper', bound — chegara)
 *   d — ν_eff < 6
 * @property {number|string} value, threshold
 * @property {string} ref                  // manba bandi + "loyiha qarori"
 * @property {string} [source], [param]    // manba nomi va kirish kattaligi (b, c)
 */
MCM_THRESHOLDS = { ratio: 0.5, nuEff: 6 }
mcmState(result, mc)    // 'not_required' | 'pending' | 'failed' | 'not_converged' | 'validated' | 'rejected' | 'performed'  ('unsupported' — ESKIRGAN, 2.20.0 dan qaytarilmaydi)
mcmMissing(result, mc)  // true — talab qilingan MCM bajarilmagan / xato (hisobot "QORALAMA", sabab `mcm`)
lintMcm(result, mc)     // linter M5 (mcm_required, warning; mcm_unsupported — ESKIRGAN, 2.20.0 dan chiqmaydi) — faqat hisobot / UI qatlamidan; evaluate() chiqarmaydi
// P24 (2.18.0):
physicalBoundsOf(settings) // null (chegara yo'q) | { lower?, upper? } (son) | { error: 'bad_physical_bounds', detail: 'lower' | 'upper' | 'order' }
mcmList(result)         // [{ symbol, mcm }] — bitta chiqishda 1 ta, vektor natijada har chiqish uchun
mcmRequired(result)     // biror chiqishda required = true
mcmUnsupported(result)  // ESKIRGAN (P27b, 2.20.0): har doim false — oshkormas modelda ham MCM bajariladi (2.18.0–2.19.0 da: oshkormas model VA mcmRequired)
```

**Fizik chegara (P24).** `settings.physicalBounds = { lower?, upper? }` — **o'lchanuvchi Y ning** chegarasi, **Y birligida** (kirish kattaliklariniki emas). Qiymat son yoki son matni (o'nlik vergul ham); bo'sh / yo'q ≡ chegara yo'q. Ikkalasi berilsa `lower < upper` shart; aks holda yoki son bo'lmasa — xato `bad_physical_bounds` (`detail`). Chegara **faqat** (c) shartiga ta'sir qiladi: LPU natijasi va MCM namunalari chegarada **kesilmaydi** (y, u_c, U, k o'zgarmaydi — test). Chegara berilgan bo'lsa natijada `physicalBounds: { lower?, upper? }` (sonlar) maydoni bor; berilmagan bo'lsa maydon yo'q (avvalgi natija bit darajasida). y chegaradan tashqarida bo'lsa — linter **PB1** `y_outside_bounds` (warning, `ref: project-rule`). Regressiya, top-down va maxsus rejimlarga **qo'llanilmaydi**.

**Vektor natija (`mode: 'MULTIVARIATE'`).** Har bir chiqishning o'z `mcm` maydoni bor (`results[j].mcm`); chegara chiqishga xos — `outputs[j].settings.physicalBounds` (umumiy `settings.physicalBounds` ko'p chiqishli hisobda ishlatilmaydi — `mpe` kabi, `OUTPUT_SETTINGS`). j-chiqish formulasida **qatnashmagan** kirish uchun "(a) c = 0" sababi chiqarilmaydi (egasi qarori 2026-12-07; linterdagi `c_zero` filtri bilan bir xil). P24 dan avtomatik ishga tushirish (ko'p o'lchovli MCM, JCGM 102:2011 §7–8), holat nishoni va "QORALAMA" sharti vektor natijada ham ishlaydi; MCM xato bilan tugasa (masalan `mc_nonnormal_correlation`) — "bajarilmagan" (`mcmMissing` = true; egasi qarori 2026-12-07).

**Oshkormas model (`state.implicit`).** `mcm` maydoni bor, `unevaluated: ['a']` bilan: (a) sharti (nochiziqlilik indeksi va c = 0) bu modelda **baholanmaydi** va o'zi "talab" hisoblanmaydi; (b), (c), (d) — chiziqli ekvivalent natijadan (egasi qarori 2026-12-07). Chegara: bitta noma'lumda `settings.physicalBounds`, bir nechtasida `implicit.unknowns[j].settings.physicalBounds`. **P27b (2.20.0):** `required = true` bo'lsa MCM oddiy tartibda bajariladi (§13.4 — har sinovda tenglama yechiladi): holat `pending` → `validated` / `rejected` / `not_converged` / `performed`; MCM xato bilan tugasa (jumladan `implicit_mc_nonconvergence`) — `failed`, `mcmMissing` = true, hisobot "QORALAMA" (sabab `mcm`). 2.18.0–2.19.0 dagi `'unsupported'` holati, `mcm_unsupported` topilmasi va QORALAMA sababi — **eskirgan** (nomlari va matnlari saqlangan, endi chiqmaydi).

Xato: `{ error, detail? }`. Kodlar: `need_formula`, `bad_formula`, `need_data`, `formula_eval`, `bad_halfwidth`, `bad_mpe`, **`bad_physical_bounds`** (P24), **`negative_variance`** (P03), **`bad_correlation`** (|r| > 1 yoki u = 0 kirishga kovariatsiya; P03), **`unit_mismatch`**, **`unit_fn_arg`** (P03), **`multi_output`** (P07 gacha), `bad_spec`.

Ogohlantirishlar (`warnings[].code`; UI matni `w_<code>`, uch tilda): `zero_s`, `n_small`, `dir_missing`, `sp_missing`, `coomet_small`, `below_cmc`, `zero_u` (P00) va P03 da qo'shilganlari — `c_zero`, `c_nan`, `c_numeric`, `c_mismatch`, `nonlinear`, `nu_lt1`, `unit_affine`, `unit_pow`, `unit_output`, `unit_budget`. Eslatmalar (`notes`, `n_<code>`): `units_unchecked`, `units_partial`.

## 4. Metrologik qoidalar (qisqa)

- **c_i** — AST bo'yicha simvolik hosila, x̄ da baholanadi; sonli markaziy ayirma (h = ε^⅓·max(|x_i|, u(x_i))) bilan o'zaro tekshiriladi (`c_mismatch`); simvolik cheksiz/NaN → sonli (`c_numeric`); ikkalasi ham bo'lmasa c = 0 (`c_nan`); c = 0 → `c_zero`.
- **k** — egasi qarori Q-1(a): har doim t_P(⌊ν_eff⌋); ν_eff = ∞ → aniq normal kvantil (AS241). Normal kvantilga o'tish chegarasi yo'q. t-kvantil: ν < 2000 — to'liqmas beta funksiyasini teskari yechish; ν ≥ 2000 — Cornish–Fisher yoyilmasi (A&S 26.7.5, qoldiq < 3·10⁻¹⁵). Bu chegara usul almashinuvi, natija uzluksiz (test).
- **ν_eff** — Welch–Satterthwaite, har bir A va B komponent alohida had; B tur ν ko'rsatilmasa ∞ (G.4.2). Excel ν_B = 10⁹ konventsiyasi qo'llanmaydi (D-03, Q-2).
- **2-tartibli hadlar** — faqat diagnostika (indeks > `nonlinThreshold` → `nonlinear`); `secondOrder: true` bo'lsa u_c² ga qo'shiladi va byudjetda `kind: 'second'` qatori chiqadi.
- **Birliklar** — kirishlarning birligi berilmasa tekshiruv o'tkazilmaydi (`units_unchecked`). Berilsa: + / − da o'lchamlik mos kelmasa — xato; c·u(x) o'lchamligi mos kelmasa (B manba birligi ≠ kirish birligi, ko'paytuvchi 1) — `unit_budget`; natija birligi model formulasiga mos kelmasa — `unit_output`.
- **Manfiy dispersiya / |r| > 1** — xato (P00 da jimgina 0 ga kesilardi).

## 5. Hisobot qatlami (`src/report/`)

`roundResult(y, U, mode)` — U ko'pi bilan 2 qiymatli raqam (yuqoriga yaxlitlashdan keyin ham: 0,0999 → **0,10**), y — round half away from zero (−0,125 → **−0,13**), U ning oxirgi xonasigacha. `roundHalfAway`, `roundUpAway` — Excel ROUND/ROUNDUP bilan mos (15 qiymatli raqamgacha ikkilik xatoni tuzatadi). `format.js` — `fmt`, `fmtSci`.

Saqlangan eski natijalar (`uc_state_v2.combined`, `points[].result`, ENGINE 1.0.0) dagi `Uround`, `yround`, `resultText` e'tiborsiz qoldiriladi — hisobot ularni `y`, `U`, `roundUp` dan qayta yaxlitlaydi.

## 6. Tekshiruv

`npm test`: `tests/engine/*.test.js` (kvantillar — mpmath va GUM Table G.2; simvolik hosila; 2-tartibli hadlar; birliklar; yaxlitlash; API va tozalik), `tests/run-cases.test.js` (manba misollari), `tests/security/static.test.js` (dvigatel xeshi `tests/security/engine.sha256.json` — o'zgarsa `ENGINE_VERSION`/CHANGELOG, keyin `node tests/tools/engine-hash.js --write`).

## 7. REGRESSION rejimi: `uc-regression/1` (P08)

Kalibrlash egri chizig'i y = a + b·θ [+ c·θ² + d·θ³], θ = x − x_ref. `evaluate(spec)` yoki `evaluateRegression(spec)`. Natija **yaxlitlanmaydi** (hisobot bo'limi — `src/js/report.js::regressionSection`).

```js
/**
 * @typedef {Object} RegressionSpec
 * @property {'uc-regression/1'} format
 * @property {'OLS'|'WLS'|'WTLS'|'GLS'} [method='OLS']
 * @property {{degree?:1|2|3, xRef?:number}} [model]   // WTLS — faqat degree = 1
 * @property {{x:number|string, ux?:number, y:number|string, uy?:number}[]} points   // "0,5" (o'nlik vergul) qabul qilinadi
 * @property {number[][]} [covY]            // GLS: y_i kovariatsiya matritsasi (m × m, simmetrik, musbat aniqlangan)
 * @property {{x?:string, y?:string}} [units]
 * @property {Object} [settings]
 *   @property {number} [settings.P=0.9545]     // bashoratlar uchun qamrov ehtimoli (k = t_P(ν))
 *   @property {'floor'|'interpolate'|'exact'} [settings.nuRule='floor']
 *   @property {number} [settings.chi2P=0.95]   // χ² testi ehtimoli
 *   @property {'prior'|'posterior'} [settings.sigma]  // kovariatsiya asosi (berilmasa — avtomatik, pastga qarang)
 *   @property {number} [settings.uy]           // OLS: barcha y_i uchun umumiy u(y)
 * @property {{x:number}[]} [predict]       // to'g'ri bashorat
 * @property {{y0:number|number[], p?:number, uy0?:number, nuY0?:number}[]} [inverse]  // teskari bashorat
 * @property {{points:{x:number,U:number}[], mode?:'linear'|'max'}} [uRange]           // "U — diapazon" (unverified)
 *
 * @typedef {Object} RegressionResult
 * @property {string} engineVersion, {'REGRESSION'} mode, {'uc-regression/1'} format
 * @property {string} method, {number} degree, xRef, m, nParam, nu      // ν = m − n_param
 * @property {{name:'a'|'b'|'c'|'d', value:number, u:number}[]} params
 * @property {number[][]} covariance, correlation
 * @property {'prior'|'posterior'} covarianceBasis
 * @property {number[]} fitted, residuals, weightedResiduals
 * @property {number} ssr, s                 // s: OLS — qoldiq standart og'ishi (y birligida); vaznli — √(χ²/ν)
 * @property {{applicable:boolean, obs:number|null, nu:number, P:number, crit:number|null, pValue:number|null, pass:boolean|null}} chi2
 * @property {{x, y, u, nu, k, U, extrapolated}[]} predictions
 * @property {({y0, p, uy0, uy0Source:'given'|'residual'|'common', x0, u, nu, k, U, components:{y0, calibration}, extrapolated} | {y0, p, error, detail?})[]} inverse
 * @property {{mode, a, b, shift, range, points, unverified:true}|{error}|null} uRange
 * @property {{iterations:number, adjustedX:number[]}|null} wtls
 * @property {{code:string, severity:'info'|'warning', ref:string, value?:string}[]} warnings
 */
```

**Usullar.**

| Usul | Minimallashtiriladi | Manba |
|---|---|---|
| OLS | Σ(y_i − ŷ_i)² | JCGM 100:2008 H.3.2, Eq. (H.13a)–(H.13g) |
| WLS | Σ(y_i − ŷ_i)²/u²(y_i) | EURACHEM/CITAC QUAM:2012 E.4.3, Eq. (E3.4) |
| GLS | (y − Ap)ᵀV⁻¹(y − Ap) | Aitken (1935); ISO 28037:2026 8-band — misolsiz, **unverified** |
| WTLS | ΣW_i(y_i − a − bθ_i)², W_i = 1/[u²(y_i) + b²u²(x_i)] (iterativ) | `uncertaintyMethod: 'gum-consistent'` — ISO 28037:2026 §7.2.1, Annex F, misol E.3.2 — **verified** (P23b); maydon yo'q / `'ts2010-approx'` — York et al., Am. J. Phys. 72 (2004) 367, Eq. (13) (ISO 28037:2026 Annex G.2): E.3.2 da noaniqliklar ≈ 1 % kichik — **unverified** |

**Kovariatsiya asosi** (`covarianceBasis`, hisobotda yoziladi):

- `posterior` — cov(p) = s²·(AᵀV⁻¹A)⁻¹, s² = χ²/ν (GUM H.13c–f; QUAM E3.4). Standart holat: OLS, u(y) berilmagan. Bashoratlarda ν = m − n (H.3.4).
- `prior` — cov(p) = (AᵀV⁻¹A)⁻¹, kiritilgan noaniqliklardan; χ² testi bajariladi. Standart holat: WLS, WTLS, GLS va OLS (umumiy u(y) berilgan). Bashoratlarda ν = ∞ (yoki `nuY0` bilan Welch–Satterthwaite).

**χ² testi** (faqat u(y) ma'lum bo'lganda): χ²_obs ≤ χ²_P(ν), P = 0,95. Yiqilsa — `warnings[]` da `regression_chi2_fail`. OLS (u(y) noma'lum) da χ²/ν ≡ 1 — test qo'llanmaydi (`chi2.applicable = false`, `regression_chi2_na`).

**Teskari bashorat** (to'g'ri chiziq): x̂₀ = x_ref + (y₀ − a)/b, u²(x̂₀) = [u²(y₀) + u²(a) + θ₀²u²(b) + 2θ₀·cov(a, b)]/b² (QUAM Eq. E3.3; OLS da u²(y₀) = s²/p → Eq. E3.5, A5 dagi c₀ formulasi). u(y₀): berilgan `uy0`; OLS-posterior da s/√p; OLS + umumiy u(y) da u(y)/√p; boshqa hollarda **xato** `regression_need_uy0` (0 deb olinmaydi). Polinomda f(θ₀) = y₀ kalibrlash diapazonida sonli yechiladi.

*Eslatma:* GUM H.3 misolining o'zi **to'g'ri** bashorat (b(30 °C) va u_c); teskari bashorat formulasi QUAM E.4 dan, noaniqlikning tarqalish qonuni (GUM 5.2.2) va H.3.4 dagi kovariatsiyadan foydalanish tamoyili bilan.

**Xato kodlari** (`{error, detail}`; teskari bashoratda — `inverse[i].error`): `regression_too_few_points` (m < n_param + 1), `regression_x_degenerate` (har xil x soni < n_param — vertikal chiziq), `regression_zero_u` (WLS/GLS da u = 0 yoki bo'sh; WTLS da u(x) = u(y) = 0; `detail` — qator), `regression_bad_data`, `regression_bad_method`, `regression_bad_degree`, `regression_bad_covariance`, `regression_no_convergence`, `regression_need_uy`, `regression_need_uy0`, `regression_slope_zero` (|b| ≤ u(b)), `regression_inverse_no_root`, `regression_inverse_ambiguous`, `urange_too_few_points`, `urange_bad_data`, `urange_x_degenerate`, `urange_nonpositive`, `urange_bad_mode`.

**Ogohlantirishlar** (`warnings[]`, har birida `{code, severity, ref}`; UI matni `w_<code>`, uch tilda; P05 da linter qoidalariga ko'chiriladi): `regression_chi2_fail`, `regression_slope_weak` (|b| < 3u(b), GUM H.3.3), `regression_extrapolation`, `regression_ux_ignored`, `regression_uy_unequal`, `regression_inverse_failed` (warning); `regression_chi2_na`, `regression_posterior_scale`, `regression_method_unverified` (WTLS, GLS), `urange_unverified`, `urange_shifted` (info).

**"U — diapazon"** (`uRangeFunction(points, mode)`): `linear` — (|X_j|, U_j) bo'yicha OLS chizig'i, barcha nuqtalarda U(X_j) ≥ U_j bo'ladigan qilib yuqoriga surilgan; `max` — U = max U_j. Diapazondan tashqarida qiymat berilmaydi. **Unverified** (ILAC P14 PDF repoda yo'q) — natijada `unverified: true` va hisobotda belgi.

Testlar: `tests/cases/jcgm100/jcgm100-h3.json`, `tests/cases/quam/quam-a5-calibration.json` (verified), `tests/cases/regression/york-pearson-wtls.json` (unverified), `tests/engine/regression.test.js`, `tests/engine/regression-wtls.test.js`.

**P23b — bitta natija: x₀ ± U / y₀ ± U (`evaluation`).** `spec.evaluation = { mode: 'inverse', y0: number | number[], uy0?, p? }` yoki `{ mode: 'forward', x0, ux0? }` → `result.evaluation = { mode, ref, value, u, nu, nuBasis, nuComponents, k, U, P, budget: [{ id: 'a' | 'b' | 'cov' | 'y0' | 'x0', c, u, term, share }], extrapolated, x0, y0, uy0?, uy0Source?, p?, ux0? }` yoki `{ mode, error, detail? }` (`b_zero`, `evaluation_bad_mode`, `evaluation_degree`, `regression_need_uy0`, `regression_slope_zero`, `regression_bad_data`). Teskari: x₀ = (y₀ − a)/b, u²(x₀) = c(a)²u²(a) + c(b)²u²(b) + 2c(a)c(b)u(a, b) + c(y)²u²(y₀) (ISO 28037:2026 §10.2, Formula (9)–(10)); to'g'ri: y₀ = a + b·x₀ (§10.3, Formula (10)–(11)). x₀ va u — mavjud `inverse` / `predict` bilan bit darajasida bir xil. ν, k, U — `inverse` / `predictions` bilan aynan bir xil (yagona qoida, egasi qarori 2026-11-29): Welch–Satterthwaite, guruhlab — regressiya bloki bitta komponent (ν = N − 2 `posterior` asosda, ∞ `prior` asosda); u(y₀) = s/√p — o'sha blok bilan; mustaqil u(y₀) — ν = `nuY0` yoki p − 1 (p > 1) yoki ∞; u(x₀) — ∞; `nuBasis: 'regression_df' | 'welch' | 'infinite'`, `nuComponents: [{ id, u2, nu }]`. Ogohlantirishlar (`warnings[]`): `chi2_failed` (§10.2 NOTE 4), `x0_extrapolation` (project-rule). Faqat `degree = 1`. Funksiya: `evaluateAt(fit, ev, opt)`.

**P23b — x–y regressiyada kovariatsiya usuli (`uncertaintyMethod`, faqat `method: 'WTLS'`).** `'gum-consistent'` — `fitGdr` (ISO 28037:2026 §7.1.3, §7.2.1; Annex F): natijada `uncertaintyMethod`, `uncertaintyRef`, `wtls.cond` (cond₁(C_q)); `ill_conditioned` — cond > `GDR_COND_LIMIT` (10⁸, §9.2.1.2); u(y_i) > 0 shart. `'ts2010-approx'` yoki **maydon yo'q** — avvalgi yaqinlashuv (`fitWtls`, natija o'zgarmagan; maydon yo'q bo'lsa natijaga yangi maydon qo'shilmaydi). Konstantalar: `UNCERTAINTY_METHODS`, `DEFAULT_UNCERTAINTY_METHOD` (yangi hisoblar uchun — UI qo'yadi), `GDR_MAX_ITER`, `GDR_TOL`. Misol E.3.2 — verified (D-24 yopildi).

**ISO 28037:2026 9-band (ENGINE 2.23.0) — x va y ning to'liq kovariatsiyasi.** `covX`, `covY` — ixtiyoriy m × m simmetrik matritsalar (birliklari x² / y²); faqat `method: 'WTLS'` + `uncertaintyMethod: 'gum-consistent'` (aks holda `regression_bad_method`). Berilmagan tomoni — nuqtalardagi `ux` / `uy` dan diagonal. `fitGgmr(theta, y, Vx, Vy)` (`regression/ggmr.js`): 2m × 2m V ning Cholesky ko'paytuvchisi (yo'q — `regression_bad_covariance`, `detail: 'not_positive_definite'`), Gauss–Nyuton §9.2.1.1 (boshlang'ich — V_y diagonali bilan WLS, x* = x), V_θ = (H + K)⁻¹H(H + K)⁻¹ — §9.2.1.2, χ² — §9.3. Natijada `fullCovariance: true`, `uncertaintyRef: FULL_COVARIANCE_REF`; `evaluation` (§10.2, §10.3) va `predict` avvalgidek. Misol: `tests/fixtures/iso28037-2026/E.5.2.json` (verified; u(y₀) — D-29). Matritsa berilmasa natija 2.22.1 bilan bit darajasida bir xil.

**P23 — to'g'ri baholashda x₀ noaniqligi.** `predict` elementi son yoki `{ x, ux }`: `ux` berilsa u²(y₀) = gᵀ·V·g + (dY/dx)²·u²(x₀), natijaga `ux` va `components: { x0, calibration }` qo'shiladi (ISO 28037:2026 §10.3; misol E.3.2 — 10.3.2). `ux` yo'q — natija avvalgidek. Misollar: `tests/fixtures/iso28037-2026/E.2.2.json` (WLS + teskari baholash — verified), `E.3.2.json` (WTLS — a, b, χ² mos; u(a), u(b), u(a, b) — D-24).

**P27a (ENGINE 2.19.0) — x₀ ± u(x₀) ni GUM kirishiga uzatish (`src/engine/regression/link.js`).** `x0Link(result)` — regressiya natijasidan (faqat `evaluation.mode === 'inverse'`, to'g'ri chiziq) GUM kirishi uchun sonlar, `result.evaluation` dan **aynan**: `{ mode: 'inverse', x0, u, nu, nuBasis, y0, uy0, p, method, uncertaintyMethod, unit, extrapolated, fit: { a, b, va, vb, cab, xRef } }` yoki `{ error }` (`X0_LINK_ERRORS`: `x0_link_not_regression`, `x0_link_no_evaluation`, `x0_link_not_inverse`, `x0_link_error` + `detail`, `x0_link_degree`, `x0_link_bad_fit`). `x0Covariance(l1, l2)` — bitta egri chiziqdan (bir xil `fit`) olingan ikki x₀ ning kovariatsiyasi: u(x₀₁, x₀₂) = [u²(a) + θ₁θ₂·u²(b) + (θ₁ + θ₂)·u(a, b)] / b², θᵢ = (y₀ᵢ − a)/b; `{ cov, r, ref: X0_COVARIANCE_REF, unverified: true }` yoki `{ error: 'x0_different_curve' | 'x0_link_bad_fit' | 'x0_link_zero_u' | 'invalid_covariance' }`. **P27b (2.20.0):** u(x₀) = 0 (biror nusxada) → `x0_link_zero_u` (`detail`: `'1'` / `'2'`) — r = cov / (u₁·u₂) aniqlanmagan, "r = 0" deb berilmaydi; |r| > 1 + `X0_R_EPS` → `invalid_covariance` (`detail: 'r'`, `value`) — nusxadagi u(x₀) egri chiziq parametrlariga mos emas, r **kesilmaydi**. `X0_R_EPS` = 10⁻¹² — suzuvchi nuqta yaxlitlash zaxirasi (nazariy r = ±1 holatida hisob 1 dan ≈ 10⁻¹⁶ ga oshishi mumkin; bir necha amal xatosidan ancha katta, haqiqiy nomuvofiqlikdan ancha kichik); metrologik chegara emas. **Loyiha hosilasi (unverified):** ISO 28037:2026 §10.2 Formula (10) dagi sezgirlik koeffitsiyentlari + JCGM 100:2008 §5.2.2 Eq. (13); y₀₁ va y₀₂ mustaqil deb olinadi (umumiy s_{y/x} bahosi — korrelyatsiya manbai sifatida hisobga olinmaydi); manba misoli yo'q — testlar mustaqil qo'lda hisob va Monte-Karlo bilan (`tests/engine/p27a.test.js`). **Dvigatel regressiyani qayta hisoblamaydi va saqlangan hisobga murojaat qilmaydi** (egasi qarori Q-27c: nusxa): GUM hisobida B tur manbasining ixtiyoriy `typeB[].regression` maydoni — nusxa yozuvi (`seriesId`, `revision`, `id`, `docHash`, `mode`, `y0`, `method`, `uncertaintyMethod`, `nuBasis`, `engineVersion`, + `x0`, `u`, `nu`, `unit`, `title`, `uy0`, `p`, `fit`); hisobga ta'sir qilmaydi (y, u_c, U o'sha), byudjet qatoriga ko'chiriladi (`budget[].regression` — hisobot va linter uchun). Linter: RG1 `regression_double_count`, RG2 `regression_shared_curve` / `regression_corr_unverified` (§10; `docs/LINTER_RULES.md` §2.2d). Interfeys — `src/ui/reglink/` (dvigateldan tashqarida).

## 8. TOP_DOWN rejimi: `uc-topdown/1` (P09)

Validatsiya va sifat nazorati ma'lumotlaridan noaniqlik. `evaluate(spec)` yoki `evaluateTopDown(spec)`. Natija **yaxlitlanmaydi** (hisobot bo'limi — `src/js/report.js::topdownSection`).

**Shkala qoidasi.** Har bir kattalikda `unit` (mutlaq) **yoki** `relative: true` (nisbiy) bo'ladi. Bitta baholashda barcha hissalar bitta shkalada (`spec.scale`). Boshqa shkaladagi qiymat jimgina o'tkazilmaydi — xato `topdown_mixed_scale`; ikkalasi ham yo'q — `topdown_need_scale` (Nordtest TR 537 §4.3, p. 14). Xom ma'lumot (nazorat namunasi qatori, dublikatlar, sertifikat va PT qiymatlari) `unit` bilan beriladi va nisbiy baholashda o'z o'rtachasiga / tayanch qiymatiga nisbatan olinadi. Nisbiy qiymatlar `relativeUnit` birligida: `'%'` (standart) yoki `'1'` (ulush). Mutlaq birliklar mos o'lchamlikda bo'lsa o'tkaziladi (`mg/L` → `µg/L`), aks holda `topdown_unit_mismatch`. Mutlaq va nisbiy hissa aniq birlashtiriladigan yagona joy — `LEVEL_DEPENDENT` (x orqali).

```js
/**
 * @typedef {Object} TopDownSpec
 * @property {'uc-topdown/1'} format
 * @property {'NORDTEST'|'QUAM_RECOVERY'|'REPRODUCIBILITY'|'LEVEL_DEPENDENT'} approach
 * @property {{relative:true}|{unit:string}} scale       // baholash shkalasi
 * @property {'%'|'1'} [relativeUnit='%']
 * @property {boolean} [isEmpiricalMeasurand=false]     // usul bias'i ta'rif bo'yicha 0 (QUAM §7.9.2)
 * @property {{value:number, unit:string}} [measurement] // y (ixtiyoriy; LEVEL_DEPENDENT da majburiy)
 * @property {{components:RwComponent[], covers?:string[]}} [rw]        // NORDTEST, QUAM_RECOVERY
 * @property {BiasSpec} [bias]                           // NORDTEST
 * @property {{mean?,s?,n?,values?:number[],correction?:'applied'|'not_applied',P?:number,referenceMethod?:'same'|'other'}} [recovery]   // QUAM_RECOVERY
 * @property {'ISO 11352:2025'|'NT TR 537 ed.4'|'ISO 21748:2017'} [standard]   // P23: NORDTEST — birinchi ikkitasi; REPRODUCIBILITY — 'ISO 21748:2017'. Yo'q — avvalgi hisob
 * @property {{sR?,R?,sr?,r?,relative?|unit?,covers?:string[],pLabs?,nRep?}} [reproducibility]   // REPRODUCIBILITY (R, r — chegaralar: s = chegara/2,8)
 *           standard: 'ISO 21748:2017' da: {s_R, s_r?, n_r?=1, biasCorrected?, p?, n?, u_mu?, extras?:{c,u,id?,name?}[], relative?|unit?, covers?}
 * @property {{s?,n?,values?,relative?|unit?,P?,adjust?:boolean}} [labRepeatability]   // unverified
 * @property {{include?:boolean,uDelta?,relative?|unit?,referenceMethod?:'same'|'other'}} [methodBias]   // unverified
 * @property {{s0:{value,unit}, s1:{value,relative:true}} | {points:{x,u}[], unit}} [levelModel]   // LEVEL_DEPENDENT
 * @property {{id?,name?,category?,u?,sensitivity?,uParam?,relative?|unit?}[]} [additional]   // gibrid: asos QAMRAMAGAN omillar
 * @property {{k?:number, P?:number, rounding?:'normal'|'up'}} [settings]   // k standart 2; P (standart 0,9545) — faqat t_P(⌊ν_eff⌋) taklifi uchun
 *
 * RwComponent (type):
 *   control_series  { values[], unit | relative:true }          u = s (mutlaq) yoki F·s/x̄ (nisbiy)
 *   duplicates      { pairs[[x1,x2]…], unit, relativeMethod? }  s = √(Σd²/(2n)); nisbiy: 'per_pair' | 'pooled_over_mean'
 *   control_limits  { limit, sigmas=2, unit | relative:true }   u = limit / sigmas
 *   stated          { s, n?, unit | relative:true }             tayyor s yoki CV (P23: nisbiy baholashda { s, mean, unit } → CV = s/x̄)
 * BiasSpec: { type:'crm'|'pt'|'recovery', relative:true | unit, referenceMethod?:'same'|'other', … }   // referenceByMethod: true — 'same' ning eski ko'rinishi
 *   crm      items[{ bias | (certified, mean), uRef | (certified, U, k=2), sBias, n }]
 *   pt       rounds[{ bias | (assigned, result), uRef | (U, k=2) | (sR, nLab) }], robust?, uRef?
 *   recovery recoveries[], uRef | uRefComponents[{u}]
 *
 * @typedef {Object} TopDownResult
 * @property {string} engineVersion, {'TOP_DOWN'} mode, {'uc-topdown/1'} format
 * @property {string} approach, approachRef        // yondashuv nomi va manbasi (hisobotda yoziladi)
 * @property {boolean} hybrid, isEmpiricalMeasurand
 * @property {'relative'|'absolute'} scale, {string} unit, relativeUnit   // uc va U birligi
 * @property {number|null} y, {string} yUnit, {number|null} yCorrected    // yCorrected — y·F/R_m (tuzatish qo'llansa)
 * @property {number} uc, uc2, k, U                 // baholash shkalasida, yaxlitlanmagan
 * @property {number} nuEff, {number|null} kSuggested, {number} P   // ν_eff (Welch–Satterthwaite) — faqat ma'lumot; kSuggested = t_P(⌊ν_eff⌋), ν_eff < 30 bo'lsa; k O'ZGARMAYDI
 * @property {number|null} relUc, relU              // har doim foizda (mutlaq baholashda — y berilgan bo'lsa)
 * @property {number|null} absUc, absU, {string} absUnit   // mutlaq (nisbiy baholashda — y berilgan bo'lsa)
 * @property {{u, nu, components:{type,id,u,n,nu,mean,s,ref}[]}|null} rw
 * @property {{type,u,rms,uRef,sMean,n,items:{id,bias,uRef}[],formula:'single_crm'|'rms',meanBias?,nu,included,referenceMethod}|null} bias
 * @property {{Rm,s,n,nu,uRm,t,tCrit,P,significant,correction,u,biasFraction,included}|null} recovery
 * @property {{sR,sr,sRUsed,lab:{s,n,nu,ratio,chi2,chi2Crit,P,pass,adjusted}|null,uDelta,unverified:string[]}|null} reproducibility
 * @property {{s0,s1,x,constant,proportional,u,fit}|null} level
 * @property {{id,name,category,u,doubleCounted}[]} additional, {string[]} covers
 * @property {{id,kind,u,nu,variance,share,included,flag?:'X11'|'X12',name?,category?}[]} budget
 * @property {{code,severity:'info'|'warning',ref,rule?:'X11'|'X12',value?}[]} warnings
 */
```

**Yondashuvlar.**

| `approach` | Formula | Manba | Holat |
|---|---|---|---|
| `NORDTEST` | u_c = √(u(R_w)² + u(bias)²); u(bias) = √(RMS_bias² + u(C_ref)²); bitta CRM: √(bias² + (s_bias/√n)² + u(C_ref)²) | Nordtest TR 537 ed. 4 §3.2 (p. 10), §5 (pp. 15–18), §6 (pp. 19–23), Appendix 4–6 | **verified** |
| `QUAM_RECOVERY` | R_m, u(R_m) = s/√n; t = \|1 − R_m\|/u(R_m) ≥ t_crit(n − 1; 95 %) → ahamiyatli; tuzatish qo'llansa hissa u(R_m)/R_m va y/R_m, qo'llanmasa u(R_m) | QUAM:2012 Example A4 (pp. 65–68); §7.7.8–7.7.9, §7.16 | **verified** |
| `REPRODUCIBILITY` | u_c = √(s_R² + Σu_i²); s_R = R/2,8 | QUAM:2012 §7.6 (p. 18), Example A6 (pp. 84–86); Nordtest §7 (pp. 24–25) | **verified** |
| ↳ laboratoriya s_r tekshiruvi (χ²), s_R′² = s_R² − s_r² + s_lab², u(δ̂) = √((s_R² − (1 − 1/n)s_r²)/p) | | avvalgi yo'l; ISO 21748:2017 §7.3 bilan solishtirilmagan, misol yo'q | **unverified** (`topdown_unverified`) |
| `NORDTEST` + `standard: 'ISO 11352:2025'` (P23) | PT: u(C_ref,i) = 1,25·s_R,i/√n_p,i; u(C_ref) — o'rtacha; u_b = √(D_rms² + u(C_ref)²); CRM — Formula (4)–(6); ogohlantirishlar `rw_n_lt_20`, `crm_runs_lt_6`, `pt_samples_lt_6` | ISO 11352:2025 §8.2, §8.3.2, §8.3.3; misollar C.1, C.2 | **verified** |
| `NORDTEST` + `standard: 'ISO 11352:2025'` — karta turi va recovery (P27c, 2.21.0) | `rw.components[]` da `{ type: 'control_limits', limit, chart }`: `chart` = `'mean'` → s = limit / 3, `'range'` → limit / 3,69 (Nordtest TR 569), `'acceptance'` → limit / √3 (ISO 7870-3) — `ISO11352_CHART_DIVISORS` (yagona joy); `chart` va `sigmas` birga — `topdown_bad_spec`; `chart` yo'q — avvalgi limit / sigmas. Recovery: u_b = √(b_RMS² + u_add²) | ISO 11352:2025 §8.2.1; §8.3.4, Formula (11)–(12); misollar C.4, C.5 (D-26) | **verified** (C.5 dagi u(R_w), u_c, U — D-26, todo) |
| ↳ o'tish nuqtasi `spec.transition = { method, abs, rel, relUnit: '%' \| '1', unit }` (P27c) | c_T = abs / rel (`method`: `'sd'` — A.1, `'pt'` — A.2, `'range'` — A.3, `'final'` — A.7); `preliminary = method !== 'final'`; natijada `transition: { method, cT, abs, rel, unit, preliminary, ref, yRange? }`; **faqat ma'lumot — u_c / U ga ta'sir qilmaydi**; y berilsa `yRange: 'low' \| 'high'` va shkala mos kelmasa info `transition_scale_mismatch` (loyiha talqini); boshqa standartda — `topdown_bad_spec`; `transitionPoint`, `concentrationSd` ((A.4), (A.5)) — ommaviy | ISO 11352:2025 Annex A, Formula (A.1)–(A.5), (A.7); misollar A.3.1–A.3.3 | **verified** |
| `REPRODUCIBILITY` + `standard: 'ISO 21748:2017'` (P23) | u² = s_L² + s_r²/n_r + u²(δ̂)·[biasCorrected] + Σc_i²u²(x_i); u(δ̂) = √[(s_R² − (1 − 1/n)s_r²)/p + u²(μ̂)]; s_R < s_r → `invalid_precision` | ISO 21748:2017 §10, Formula (14)–(15); 11-band, Table 1; misol C.1 | u = s_R — **verified**; u(δ̂), n_r > 1, `extras` — manba misolisiz (`topdown_no_source_example`) |
| `LEVEL_DEPENDENT` | u(x) = √(s₀² + (x·s₁)²); s₀ = √c, s₁ = √m (u² = m·x² + c) | QUAM:2012 E.5.2.1 Eq. [1] (p. 117), E.5.5.2 (p. 119) | formula manbadan; manbada raqamli misol yo'q |

**Gibrid** (`additional[]`): har qanday yondashuvga asos **qamramagan** omillar qo'shiladi — tayyor `u` yoki `|sensitivity|·uParam` (QUAM Table A6.3, Note 4). Har bir hissada `category` (`TOPDOWN_CATEGORIES`).

**Empirik kattalik** (`isEmpiricalMeasurand: true`, QUAM §7.9): usul bias'i ta'rif bo'yicha 0. Noaniqlik s_R / u(R_w) va rejim parametrlari (`temperature`, `time`, `speed`) bardoshliligi hissalaridan. `bias`, `recovery` yoki `methodBias` berilsa, **"tayanch qiymat qaysi usul bilan olingan"** savoliga javob (`referenceMethod`) hal qiladi (egasi qarori 2026-11-17, R-20):

| `referenceMethod` | Hissa | Ogohlantirish | Asos |
|---|---|---|---|
| berilmagan | u_c ga **qo'shiladi** (konservativ); byudjetda `flag: 'X12'` | `x12_empirical_bias` (warning) | javob majburiy |
| `'other'` — boshqa usul / ta'rif | chiqarib tashlanadi (`included: false`, `flag: 'X12'`) | `x12_bias_excluded` (info) | QUAM §7.9.2 |
| `'same'` — shu usul (yoki `referenceByMethod: true`) | qo'shiladi | — | QUAM §7.9.3 |

**X11 va X12** (P05 linteri yo'qligi sababli hozircha shu modulning `warnings[]` da; P05 da linterga ko'chiriladi):

| Kod | `rule` | Qachon | Hisobga ta'siri |
|---|---|---|---|
| `x11_double_counting` | X11 | qo'shimcha hissa toifasi asos qamragan toifalar ichida: `repeatability`, `intermediate_precision` (har doim), `reproducibility` (s_R), `reference_material` (bias hisobga kirgan bo'lsa), `recovery`, hamda `rw.covers[]` / `reproducibility.covers[]` | hissa hisobda qoladi (qaror foydalanuvchida), byudjetda `flag: 'X11'` |
| `x12_empirical_bias` | X12 | empirik kattalikda bias / recovery / u(δ̂) berilgan, `referenceMethod` ko'rsatilmagan | hissa u_c ga **qo'shiladi** (konservativ) |
| `x12_bias_excluded` (info) | X12 | empirik kattalik, `referenceMethod: 'other'` | hissa u_c ga kirmaydi |

**Boshqa ogohlantirishlar:** `topdown_no_bias` (NORDTEST da bias berilmagan, kattalik empirik emas — Nordtest §6), `topdown_few_pt_rounds` (< 6 raund — §6.2), `topdown_bias_significant` (R_m ahamiyatli farq qiladi, tuzatish qo'llanmagan — QUAM §7.7.9, §7.16.2), `topdown_sr_check_failed`, `topdown_nu_low` (ν_eff < 30), `zero_u` (warning); `x12_bias_excluded`, `topdown_unverified`, `topdown_level_few` (info). UI matni `w_<code>`, uch tilda (`src/js/i18n-topdown.js`).

**Xato kodlari** (`{error, detail}`; `detail` — maydon yo'li): `topdown_bad_spec`, `topdown_bad_approach`, `topdown_bad_data` (qiymat yo'q yoki son emas — bo'sh maydon 0 deb olinmaydi), `topdown_mixed_scale`, `topdown_need_scale`, `topdown_unit_mismatch`, `topdown_zero_mean`, `topdown_too_few`, `topdown_need_rw`, `topdown_need_bias`, `topdown_need_uref`, `topdown_need_recovery`, `topdown_need_reproducibility`, `topdown_need_level`, `topdown_level_fit_negative`.

**k va ν_eff** (egasi qarori 2026-11-17). Standart k = 2 (Nordtest §3.2, 6-qadam; QUAM A6); hisobotda "k = 2, P ≈ 95 %". Boshqa qiymat — `settings.k`. ν_eff **ma'lumot uchun** hisoblanadi (JCGM 100:2008 G.4.1 Eq. G.2b): ν_eff = u_c⁴ / Σ(u_i⁴/ν_i), bunda ν(R_w) — manbalari bo'yicha Welch–Satterthwaite (nazorat qatori n − 1; dublikatlar — juftliklar soni; tayyor s — n − 1 yoki ∞; chegaralar — ∞), ν(bias) = N − 1 (PT raundlari / CRM lar / recovery soni; bitta CRM — o'lchashlar soni − 1; kamida 1), recovery R_m — n − 1, qolganlari ∞; chiqarilgan hissalar kirmaydi. ν_eff < 30 (`NU_EFF_WARN_BELOW`) bo'lsa — `topdown_nu_low` va `kSuggested = t_P(⌊ν_eff⌋)` (P = `settings.P`, standart 0,9545). **k avtomatik o'zgarmaydi.**

Testlar: `tests/cases/nordtest/*.json` (6 ta verified), `tests/cases/quam/quam-a4-recovery.json`, `quam-a6-empirical.json` (verified), `tests/engine/topdown.test.js`, `tests/ui/topdown.test.js`, `tests/ui/topdown-app.test.js`, `tests/templates/topdown.test.js`.

## 9. Maxsus rejimlar (P10)

To'rt mustaqil modul; har biri o'z formati bilan, `evaluate(spec)` formatga qarab uzatadi. Natijalar **yaxlitlanmaydi** (hisobot — `src/js/report.js::specialSection`). Har birida `{engineVersion, mode, format, approach, approachRef, warnings[{code, severity, ref}]}`; xato — `{error, detail}`.

### 9.1. Namuna olish: `uc-sampling/1` — verified

Dublikat usuli, muvozanatli dizayn: n ob'ekt × 2 namuna × 2 tahlil (UfS:2019 §9.4–9.5).

```js
/** @typedef {Object} SamplingSpec
 * @property {'uc-sampling/1'} format
 * @property {({id?:string, values:[S1A1,S1A2,S2A1,S2A2]} | number[])[]} targets
 * @property {'classical'|'robust'} [method='classical']
 * @property {boolean} [logTransform]          // ᶠU = exp(k·s_G,meas) (UfS Eq. 5)
 * @property {string} [unit], {{value:number}} [measurement], {{k?:number}} [settings]   // k standart 2
 *
 * @typedef {Object} SamplingResult
 * @property {'SAMPLING'} mode, {'DUPLICATE_CLASSICAL_ANOVA'|'DUPLICATE_ROBUST_ANOVA'} approach
 * @property {Summary} classical, robust       // ikkalasi ham har doim hisoblanadi (taqqoslash uchun)
 *   Summary: { mean, s:{between, sampling, analysis, measurement, total}, variancePct:{…}, relU:{sampling, analysis, measurement}, negative:string[], ss? }
 * @property {number} mean, sBetween, sSamp, sAnal, sTotal, uc (= s_meas), k, U, relU, relUSamp, relUAnal   // tanlangan usul bo'yicha
 * @property {{meanLog, geometricMean, sG:{…}, uncertaintyFactor:{sampling, analysis, measurement}}|null} log
 * @property {number|null} y, absU             // absU = |y|·relU/100
 */
```

| Formula | Manba | Holat |
|---|---|---|
| Klassik ichma-ich ANOVA: SS, MS; σ_a² = MS_a; σ_s² = (MS_s − MS_a)/2; σ_t² = (MS_t − MS_s)/4 | UfS:2019 Appendix C3; Figure A1.2 (p. 41), Figure A2.2 (p. 48) | **verified** (to'liq aniqlikda) |
| s_meas² = s_samp² + s_anal²; U′ = 2·100·s_meas/x̄ | UfS:2019 Eq. 1–2 (§9.5.2), Eq. 4 (p. 20) | **verified** |
| ᶠU = exp(2·s_G,meas) (loge qiymatlarda klassik ANOVA) | UfS:2019 Eq. 5 (§9.5.3); Table A2.3 (p. 49) | **verified** (2,6207) |
| Robust ANOVA (Huber, c = 1,5; β = 0,7785) | UfS:2019 Appendix C3, [53] RANOVA — kod repoda yo'q | **verified 4 qiymatli raqamgacha** (qayta tiklangan algoritm, RISKS R-21) |

Manfiy dispersiya bahosi 0 ga tenglanadi va `sampling_negative_variance` chiqadi (jimgina emas). Boshqa ogohlantirishlar: `sampling_few_targets` (< 8), `sampling_fitness` (o'lchash dispersiyasi > 20 %), `sampling_robust_reconstructed`, `sampling_robust_no_convergence`, `sampling_bias_not_included` (har doim), `zero_u`. Xatolar: `sampling_bad_spec`, `sampling_bad_data`, `sampling_too_few`, `sampling_unbalanced`, `sampling_bad_method`, `sampling_log_nonpositive`, `sampling_zero_mean`.

### 9.2. Sifatli (binar) testlar: `uc-qualitative/1` — verified

```js
/** @typedef {Object} QualitativeSpec
 * @property {'uc-qualitative/1'} format
 * @property {{tp:number, fn:number, fp:number, tn:number}} [table]   // yoki
 * @property {{fp:number, fn:number}} [rates]                          // ulushlar (0…1), jadvalsiz
 * @property {number} [prevalence]             // P(+), 0…1 — posterior ehtimollar uchun
 * @property {{P?:number, ciMethod?:'wilson'|'clopper_pearson'}} [settings]   // P — ishonch darajasi (standart 0,95);
 *                                            // ciMethod — hisobotdagi interval usuli (standart 'wilson'; laboratoriya sozlamasi)
 *
 * @typedef {Object} QualitativeResult
 * @property {'QUALITATIVE'} mode
 * @property {Rate} sensitivity, specificity, falsePositiveRate, falseNegativeRate, {Rate|null} ppvStudy, npvStudy
 * @property {'wilson'|'clopper_pearson'} ciMethod   // qo'llanilgan usul — hisobotda nomi va P bilan yoziladi
 *   Rate: { value, x, n, ci:{low, high}, wilson:{low, high}, clopperPearson:{low, high} }   // ci — tanlangan usul intervali
 * @property {number} lrPositive (TP/FP), lrNegative (FN/TN), {number|null} studyPrevalence, prevalence, posteriorPositive, posteriorNegative
 */
```

| Formula | Manba | Holat |
|---|---|---|
| SS = tp/(tp + fn); SP = tn/(tn + fp); FP = 1 − SP; FN = 1 − SS | AQA:2021 §3.2 | **verified** |
| Wilson score intervali | AQA:2021 §4.4 Eq. (8)–(11); Table E6.2 (p. 36) | **verified** |
| LR(+) = TP/FP; PP = O·LR/(O·LR + 1) | AQA:2021 §4.2, §4.3 Eq. (6); Example E3 (p. 28) | **verified** |
| Clopper–Pearson (aniq binomial) — loyiha qo'shimchasi (AQA:2021 da yo'q) | mustaqil ochiq dastur: SciPy 1.18.1 — `scipy.stats.binomtest(x, n).proportion_ci(confidence_level=P, method="exact")` | tekshirilgan — 7 nuqta, 10⁻¹⁰ (qiymatlar sessiyada hisoblangan; RISKS R-21) + analitik: x = n → (α/2)^(1/n) |

**Interval usuli (egasi qarori 2026-11-18, RISKS R-21).** Standart — Wilson; `settings.ciMethod: 'clopper_pearson'` — laboratoriya sozlamasi (`LAB_DEFAULTS.ciMethod`, "Laboratoriya sozlamalari" oynasi). `Rate.ci` — tanlangan usul intervali; `wilson` va `clopperPearson` har doim natijada saqlanadi (ekrandagi solishtirish uchun). Bosma hisobotda faqat tanlangan usul intervali, usul nomi va P chiqadi. Noto'g'ri `ciMethod` → `qualitative_bad_data`. Ogohlantirishlar: `qualitative_zero_false`, `qualitative_small_n` (< 30 holat), `qualitative_prevalence_study`, `qualitative_cp_project_addition` (info; faqat Clopper–Pearson tanlanganda). Xatolar: `qualitative_bad_spec`, `qualitative_bad_data`, `qualitative_no_positive_cases`, `qualitative_no_negative_cases`.

### 9.3. Mikrobiologiya: `uc-micro/1` — ISO 19036:2019 (P19, ENGINE 2.22.0); standartsiz — avvalgi (BETA) hisob

**`standard: 'ISO 19036:2019'`** → `src/engine/micro/iso19036.js::evaluateMicroIso` (BETA emas; ishlangan misollar — `tests/fixtures/iso19036-2019/`, `tests/engine/micro.iso19036.test.js`):

`{ standard, method?:'colony'|'mpn'|'instrumental', basis?:'components'|'sR', unit?, result:{ value, sumCounts?, loq? }, technical?:{ pairs:[[x…]…] | groups:[[x…]…] (element — son yoki {x, sumCounts}), correct?:{ matrixU } } | { s }, matrix?:{ u } | { groups, correct? }, confirmation?:{ np, nc }, mpn?:{ tubes:[{m, n, x}…], value? } | { value?, u }, settings?:{ neglectSmall?, rounding?:'up', k?:2 } }`

- Texnik: §5.2.2.3.2 Formula (1) (dublikatlar) yoki Annex A Formula (A.1) (guruhlar); Annex D — s²_corr = s² − u²_unwanted (manfiy → 0 + info `micro_corr_negative`).
- Taqsimot: Puasson u = 1/(ln10·√ΣC) (§7.2; ΣC = 0 → ΣC = 1 bilan 0,434); tasdiqlash — §7.3 Formula (3) (nc = 0 → 1; natija = taxminiy · nc/np); MPN — Annex C (u eng katta ehtimollik μ yoki MPN jadvali qiymatida; nol musbat — eng katta m da bitta musbat).
- §8.1.2 NOTE — `neglectSmall`: eng katta hissaning 1/5 qismidan oshmagan matritsa / taqsimot hissasi e'tiborsiz (texnik — hech qachon); §8.1.3 — `basis: 'sR'` → u_c = s_R; §8.2 — U = 2·u_c (k ≠ 2 — xato).
- §9.2 — LOQ dan past natija (ΣC = 0, nc = 0, MPN = 0): `y: null`, `loq: {x, y}`, `interval: [0; 10^(y_LOQ + U)]`, `intervalLog.lowIsUpperBound`; `result.loq` yo'q — xato `micro_need_loq`.
- §9.1 — U 2 ta qiymatli raqamgacha oddiy yaxlitlash (`rounding: 'half_up'`; `up` — sozlama), faqat hisobot qatlamida.
- Natija: `{ mode:'MICROBIOLOGY', format, standard, standardRefs[], approach:'ISO19036', unverified:false, basis, method, value, presumptive, sumCounts, y, belowLoq, loq, technical, matrix, confirmation, mpn, uTech, uMatrix, uPoisson, uc, uc2, k, U, budget[{id, u, variance, ratio, neglected?, share}], interval, intervalLog, roundUp, rounding, warnings[] }`.
- Ogohlantirishlar (`ISO19036_WARNINGS`): `micro_no_technical`, `micro_few_samples` (< 10 namuna), `micro_data_low_count` (ΣC < 30), `micro_matrix_few_portions` (§6.3), `micro_corr_negative`, `micro_below_loq`, `micro_neglected`, `micro_basis_sr`. Xatolar: `micro_bad_spec`, `micro_bad_data`, `micro_need_technical`, `micro_need_result`, `micro_need_counts`, `micro_need_loq`, `micro_mpn_all_positive`.
- Ma'lum farq — D-27 (§9.2 misolidagi ikki oraliq son; todo).

**`standard` yo'q** — avvalgi hisob (P19 gacha saqlangan hisoblar; natija bit darajasida o'zgarmagan, egasi qarori 2026-11-29 "legacy"); boshqa `standard` — `micro_bad_spec`:

`{ result:{value, sumCounts}, technical?:{pairs:[[x1,x2]…]} | {s}, matrix?:{u}, unit?, settings?:{k=2, lowCountThreshold=10} }` → `{ mode:'MICROBIOLOGY', unverified:true, y (= log₁₀ N), uTech, uMatrix, uPoisson (= 0,4343/√ΣC), uc, k, U, interval:{low: 10^(y−U), high: 10^(y+U)}, intervalLog, budget[] }`. Har doim `micro_unverified` (warning); `micro_low_count`, `micro_no_technical`, `micro_few_pairs`. Xatolar: `micro_bad_spec`, `micro_bad_data`, `micro_zero_count`, `micro_need_result`.

### 9.4. Tibbiy laboratoriya (M9): `uc-medical/1` — ISO/TS 20914:2019

Kirish:

```
{ unit, scale?: 'linear' | 'log10', precisionType?: 'long_term' | 'repeatability',
  levels: [{ id?, values[] | (mean, cv | sd, n?) | lots:[{id?, mean, sd | cv | values[], n?}] | systems:[{id?, mean, sd, n?}] | (mean, periods:[{uRw}]),
             interval?: { low?, high?, lowInclusive = true, highInclusive = false }, uCal?, uBias? }],
  uCal?: { value, relative: true | unit, k? }, uBias?,
  bias?: { xRef, URef, kRef = 2 | uRef, xLab, sd, n, apply = false, mode = 'absolute' | 'proportional' },
  counting?: { count }, allowable?: { u_rel | U_rel | u_abs | U_abs }, measurement?: { value },
  settings?: { k = 2, poolWeighting = 'none' | 'df', rounding = 'half_up' | 'up' } }
```

Natija: `{ mode: 'MEDICAL', approachRef: 'ISO/TS 20914:2019', unit, scale, precisionType, k, levels: [{ id, mean, n, sd, cv, uRw, uCal, uBias, u: {abs, rel}, U: {abs, rel}, interval, budget[], lots? | systems? + uSystems + uRwPooled | periods?, fitForPurpose?, fit? }], bias, counting, allowable, y, appliedLevel, levelRule: 'interval' | 'nearest', absU, relU, coverage: { low, high, backLow?, backHigh? }, rounding, roundUp, warnings[] }`.

| Imkoniyat | Qoida | Ref (ISO/TS 20914:2019) | Misol |
|---|---|---|---|
| Asosiy | u = √(u_cal² + u_Rw² + u_bias²); nisbiy ↔ mutlaq — darajaning o'z o'rtachasi orqali; kattalikda `k` → u = U / k | A.2.2, A.2.4 Rule 1 | G1, G3 |
| Daraja tanlash | natija tushgan `interval` ([quyi; yuqori)); oraliq yo'q — eng yaqin o'rtacha + `medical_level_by_nearest` (loyiha qoidasi); `medical_interval_overlap` / `medical_interval_gap` | A.2.3, A.3.2, C.6.2 | G2, G10 |
| Aniqlik turi | `repeatability` — `medical_no_calibrator` o'rniga `medical_repeatability_only` (info) | §6.3, A.2.3 | G2 |
| Lotlar | u_Rw = √(Σu_i²/m); o'rtacha — lot o'rtachalarining o'rtachasi; `poolWeighting: 'df'` — √(Σ(n_i − 1)u_i²/Σ(n_i − 1)) + `medical_pool_df`; n nisbati > 2 → `medical_unbalanced_lots` | A.3.1 (A.8), A.3.2, A.3.3 | G4, G5 |
| Tizimlar | u(A,B,…) = s(o'rtachalar); u_Rw(pooled) = √(Σs²/m); u(pooled) = √(u(A,B,…)² + u_Rw(pooled)²) | A.4 | G6 |
| Davrlar | u_i = √(u_cal² + u_Rw,i²); u = √(Σu_i²/m) | A.7, A.14 | G7 |
| Bias | SD_mean = s/√n; u_bias = √(u_ref² + SD_mean²); bias = x_ref − x_lab; \|bias\| > 2·u_bias → `significant`; `apply` → u_bias yig'indida; `medical_bias_significant_not_applied`, `medical_bias_incomplete` | C.5 (C.1–C.4), §6.6 | G8, G9, G10 |
| log₁₀ | U mutlaq; `coverage.backLow / backHigh` = 10^(y ∓ U); `rel: null`, `logRel` — ma'lumot uchun; nisbiy kirish — `medical_log_relative` | A.10 | G11 |
| Yaroqlilik | `fitForPurpose = qiymat ≤ limit`; `medical_not_fit`; muvofiqlik bayonoti emas | §5.2 | G11 |
| Sanoq | u = √count (ixtiyoriy manba) | §6.10 | — (manba misoli yo'q) |

Manba misolisiz qismlar (`medical_no_source_example`, info, "tekshirilmagan"): `bias.mode: 'proportional'` (C.5.4 — nisbiy u_bias = 100·u_bias/\|x_ref\|), `poolWeighting: 'df'`, `counting`, `allowable` ning `U_abs` dan boshqa turlari. Yaxlitlash dvigatelda bajarilmaydi: `rounding` — hisobot qatlami uchun belgi (standart `half_up`, ISO/TS 20914 §5.4 Option B — egasi qarori 23.11.2026). Hisoblangan o'lchanuvchilar (anion gap, osmolallik, eGFR — A.2.4 Rule 1/2, A.6) bu rejimda emas — GUM rejimida (`uc-model/1`). Xatolar: `MEDICAL_ERRORS`; ogohlantirishlar: `MEDICAL_WARNINGS`.

Testlar: `tests/cases/ufs/*.json` (4), `tests/cases/aqa/*.json` (4) — verified; `tests/engine/special-modes.test.js`, `tests/ui/special.test.js`. M9: `tests/fixtures/iso20914/G1…G11.json` + `tests/engine/medical.iso20914.test.js` (manba misollari), `tests/engine/medical.test.js` (analitik).

## 10. Linter: `result.findings` va model turi (P05a)

`evaluate(spec)` har bir muvaffaqiyatli natijaga `findings` ni qo'shadi (`lint(spec, result)`); rejim funksiyalari (`evaluateRegression`, `evaluateTopDown`, …) to'g'ridan-to'g'ri chaqirilsa `findings` bo'lmaydi — `lint()` ni alohida chaqiring. Linter natijaning boshqa maydonlarini o'zgartirmaydi. Qoidalar, manbalar va loyiha qarorlari — [LINTER_RULES.md](LINTER_RULES.md).

```js
/**
 * @typedef {Object} Finding
 * @property {string} id          // barqaror kalit: '<qoida>/<kod>[:<kirish>/<manba>]' — qabul qilish shu bo'yicha
 * @property {string} rule        // 'X1' … 'X12', 'A1' … 'A4', 'M1', 'W1' (GUM ogohlantirishlari), 'W2' (modul ogohlantirishlari)
 * @property {string} code        // matn kaliti: w_<code>, why_<code>, fix_<code>
 * @property {'error'|'warning'|'info'} severity
 * @property {string} ref         // manba bandi; repoda yo'q hujjat — "(unverified)"
 * @property {'GUM'|'REGRESSION'|'TOP_DOWN'|'SAMPLING'|'QUALITATIVE'|'MICRO'|'MEDICAL'} mode
 * @property {string} [param], [source], [value]   // kirish, manba nomi, raqam (matndagi {p}, {s}, {v})
 * @property {boolean} [unverified]                // hech bir manbasi repoda yo'q
 */
lint(spec, result, ctx?)            // → Finding[] (error, warning, info tartibida); ctx.reported = {y, U} — X9
lintReported({ y, U }, mode?)       // hisobot qatlami: chop etiladigan satrlar (X9)
withAcceptances(findings, acc)      // har biriga accepted: null | {comment, role, at}
reportStatus(findings, acc)         // { official, openErrors[], mustFlag, critical[], counts }
validateAcceptance(comment)         // { ok, comment } | { ok: false, error: 'accept_comment_short' }  (MIN_ACCEPT_COMMENT = 10)
LINTER_RULES, FINDING_CODES, LINTER_MODES, LINTER_THRESHOLDS, SEVERITIES
```

**`warnings[]` — deprecated.** GUM, regressiya, top-down va maxsus rejimlarning `warnings[]` maydoni 2.4.0 da o'zgarmagan holda qoladi (moslik); yangi kod `findings` dan foydalanadi. Kodlar bir xil; farqlar: `zero_u` va `below_cmc` topilma sifatida **error**; `zero_s` → rezolyutsiya manbasi bo'lmasa `x8_zero_s_no_resolution`; `n_small` (info) / `n_lt3` (warning).

**Model turi (RISKS R-07).** `settings.modelKind`:

| Qiymat | Ma'nosi | Muvofiqlik (MPE bilan) | `deviation` |
|---|---|---|---|
| `'error'` | ko'rsatish xatosi E = X − X_ref | \|E\| ≤ MPE | y |
| `'value'` | kattalik qiymati Y, nominal bilan (`settings.nominal`) | \|Y − nominal\| ≤ MPE | y − nominal (nominal yo'q — null) |
| `'unknown'` (yoki berilmagan) | ko'rsatilmagan (eski hisoblar) | **berilmaydi**: `conf.simple = conf.guarded = 'na'`, `conf.pending = 'model_kind'`; topilma `model_kind_unknown` | null |

`gamma` ham `deviation` dan. `multiPointCoverage(results, uniformK)` har bir natijaning `deviation` maydonidan foydalanadi; maydon yo'q (ENGINE ≤ 2.3.0 da saqlangan natija) yoki `conf.pending` bo'lsa — hukm bermaydi. y, u_c, ν_eff, k, U model turiga bog'liq emas.

**Saqlash qatlami** (`src/storage/`): `acceptFinding(store, {scope, calcId, finding, comment, role})`, `revokeAcceptance`, `acceptancesFromAudit(entries, scope, calcId)` — audit zanjiri; `upgradeCalcState(state)` — eski hisoblarga `modelKind: 'unknown'`; `LAB_DEFAULTS.criticalMode: 'mark' | 'block'`.

**Hisobot qatlami** (`src/report/findings.js`, sof): `findingsBlockHTML(findings, {t, esc, acceptances, print, canAccept, scope})`, `findingsStatus`, `watermarkHTML`, `criticalMarkHTML`, `reportMarks(result, {t, mc})` (ν qoidasi, MC seed va M, BETA / unverified, dvigatel versiyasi), `modelKindText`.

Testlar: `tests/engine/linter.test.js`, `tests/engine/linter-fixtures.test.js`, `tests/storage/acceptance.test.js`, `tests/ui/findings.test.js`.

## 11. Qaror qoidasi, hisob hujjati va hisobot shakllari (P05b)

### 11.1. `result.decision` — verified (JCGM 106:2012 §7–8; ILAC G8:09/2019)

Kirish (`settings`): `decisionRule` (`'simple'` | `'guard_band'` | bo'sh), `guardR` (w = r·U), `decisionStatement` (`'binary'` | `'non_binary'`), `tolLower` / `tolUpper` (bir yoki ikki tomonlama chegara; berilmasa — ±MPE model turiga ko'ra), `agreement` (mijoz bilan kelishuv raqami).

```js
/** result.decision:
 *   null                         — chegara ham, MPE ham yo'q
 *   { pending: 'rule'|'limit'|'model_kind'|'nominal', lower, upper }   — bayonot berilmaydi
 *   { error }                    — decision_bad_limits, decision_guard_exceeds, …
 *   { type, lower, upper, tolerance, rule, r, w, statement, acceptLower, acceptUpper,
 *     value, u, U, tur, cm, pc, pNonConf, verdict, accepted, specificRisk, riskKind,
 *     maxFalseAccept, assumption: 'normal', agreement, pending: null }
 */
```

`decide(o)`, `conformanceProbability(y, u, lower, upper)`, `decisionInput(settings, ctx)`, `decisionPreset({template, lab})` (2.5.1: shablon / laboratoriya qoidasini tanlov oynasiga oldindan qo'yish — tasdiqlanmaguncha `settings` ga yozilmaydi), `DECISION_RULES`, `DECISION_STATEMENTS`, `GUARD_PRESETS` — `src/engine/decision.js`. Hukm U (hisobotdagi k bilan) bo'yicha; `multiPointCoverage` yagona k bilan qayta hisoblaydi. `conf` (P05a) — moslik uchun qoladi; hisobot faqat `decision` dan hukm chiqaradi.

### 11.2. Hisob hujjati `uc-calc/1` (`src/io/calc-json.js`)

`buildCalcDoc({id, createdAt, input, result, template, points, acceptances, ui})` → `{format, app, engineVersion, id, createdAt, template, input, result, findings, acceptances, points, hash}`; `hash` — hujjatning (xesh maydonisiz) RFC 8785 kanonik JSON'i SHA-256 (`src/storage/canonical.js::canonicalizeJcs`, `jcsHash`; ±∞ → `{"$num":"Infinity"}`). `parseCalcDoc(text)` — hajm chegarasi, format, taqiqlangan kalitlar (`__proto__` …), xesh tekshiruvi; `reproduce(parsed, evaluate, engineVersion)` — qayta hisob va bit darajasida solishtirish.

**P13 (R-22, R-24):** hujjatda ikki ixtiyoriy maydon — `env: { name, version, engine }` (hisoblagan brauzerning qisqa nomi, versiyasi va JS dvigateli; `src/io/env.js::describeEnvironment(userAgent)` — to'liq userAgent saqlanmaydi) va `build: { id, source: 'commit' | 'engine-hash' }` (`src/io/build.js::buildMark`). Ikkalasi xeshga kiradi; yaroqsiz qiymat yozilmaydi (`cleanEnvironment`, `cleanBuildMark`); ularsiz (eski) hujjatlar avvalgidek o'qiladi — `parseCalcDoc()` natijasida `env` / `build` = `null`. `reproduce()` → `{ identical, main, points, sameEngine, maxRel, close }`: `maxRel` — saqlangan va qayta hisoblangan natija orasidagi eng katta nisbiy farq; `close` — bir xil emas, lekin tuzilma bir xil va `maxRel ≤ REPRODUCE_REL_LIMIT` (1·10⁻¹⁴ — boshqa JS dvigatelidagi oxirgi xona farqi, egasi qarori B). `src/io/build.js`: `cleanBuildInfo(json)` (`build.json`, format `uc-build/1`), `versionOf(url)`, `isOutdated(loaded, build)`. Hisobot pasti (`src/report/footer.js::footerModel`): `build` = `shortSha` yoki dvigatel xeshi (`buildDev: true`), `env` — matn.

### 11.3. Jadval importi / eksporti (`src/io/`)

`import.js` (`LIMITS`, `precheck`, `zipInfo`, `xlsxSheet`, `csvTable`, `openTableFile`), `csv.js` (`parseCsv`, `toCsv`, `neutralize`), `table-text.js` (`parseGrid`, `matchColumns`, `planTablePaste`), `export-table.js` (`buildExportModel`, `flattenModel`), `xlsx-write.js`, `calc-state.js`. Vendor kutubxonalar faqat `vendor.js` (`loadXlsx`, `loadQr`) orqali, dinamik `import()` bilan.

### 11.4. Hisobot shakllari (`src/report/`)

`createSections({t, esc, acceptances, canAccept, lab})` — bo'limlar (GUM, regressiya, top-down, maxsus); `summaryRows(points, uniformK)`; `buildReport({form, mode, lang, t, esc, result, points, requisites, footer, …})` — `REPORT_FORMS = ['calibration_certificate', 'test_report', 'budget', 'conformity']`; `missingRequisites(form, req)`; `normativeRefs(lang, {form, mode, decision, monteCarlo})`; `footerModel`, `footerHTML`, `qrSvg`, `qrPayload(id, hash)`. Hammasi sof (DOM siz); DOM ulanishi — `src/js/report.js`, sozlamalar — `src/ui/report/app.js` (`window.UCReport`).

Testlar: `tests/engine/decision.test.js`, `tests/io/*.test.js`, `tests/report/forms.test.js`, `tests/ui/io.test.js`, `tests/security/vendor.test.js`.

## 12. Monte-Karlo 2.0 (P06)

Manba: JCGM 101:2008 (qaydnoma `docs/references/JCGM_101_2008-NOTES.md`; PDF — BIPM sayti). Har bir formula ustida `// Ref: JCGM 101:2008 §…`.

```js
import { monteCarlo, createMonteCarlo } from './src/engine/index.js';

const mc = monteCarlo(modelSpec);                       // standart: adaptiv, n_dig = 2, eng qisqa interval, urug' 20261110
const mc2 = monteCarlo(modelSpec, { mode: 'fixed', M: 1e6, interval: 'symmetric', seed: 7 });
const old = monteCarlo(modelSpec, { rng: 'xorshift32-legacy', M: 200000 });   // 2.5.0 natijasi — bit darajasida
monteCarlo(modelSpec, 200000);                          // eski imzo: son = qat'iy M (yangi generator bilan)

// bo'laklab (Web Worker / asosiy oqim): natija bo'laklarga bog'liq emas
const job = createMonteCarlo(modelSpec, opts);          // → { error } | { step, result, options, blockSize }
let info; do { info = job.step(1); } while (!info.done);   // info: { done, M, target, expected, blocks, progress, ratio }
const res = job.result();
```

### 12.1. Sozlamalar (`opts`; standart — `MC_DEFAULTS`; hisob / laboratoriya sozlamasi — `settings.mc`, `opts` ustun)

| Maydon | Qiymat | Standart | Izoh |
|---|---|---|---|
| `mode` | `'adaptive'` \| `'fixed'` | `'adaptive'` | §7.9.4; qat'iy M — laboratoriya sozlamasi |
| `nDig` | 1 … 4 | 2 | §7.9.2: δ = ½·10^l |
| `M` | 10⁴ … 2·10⁷ | 10⁶ | faqat `fixed` |
| `maxM` | 2·10⁴ … 2·10⁷ | 10⁷ | adaptiv rejim chegarasi; yetilsa `mc_not_converged` |
| `interval` | `'shortest'` \| `'symmetric'` | `'shortest'` | barqarorlik mezoni va §8 tekshiruvi shu tur bo'yicha; natijada ikkalasi ham bor |
| `seed` | butun 0 … 2³² − 1 yoki `[i1, i2, i3, i4]` | 20261110 | natijada va hisobotda yoziladi |
| `rng` | `'wichmann-hill-2006'` \| `'xorshift32-legacy'` | `'wichmann-hill-2006'` | legacy — faqat takrorlash (qat'iy M, korrelyatsiyasiz) |
| `validation` | `true` \| `false` | `true` | `true` — GUM natijasini tekshirish (§8): MCM toleransi δ/5 (§8.2); `false` — oddiy MCM: δ, `validated: null` (egasi qarori Q-8) |
| `tolDivisor` | ≥ 1 | `validation ? 5 : 1` | tekshiruvda 5 dan kichik qiymat — laboratoriya sozlamasi ("δ ga tushirish"): `validation.lowered`, hisobotda belgi |
| `criteria` | `'auto'` \| `'all'` \| `'interval'` | `'auto'` | `'all'` — §7.9.4 k) (y, u(y), y_low, y_high); `'interval'` — faqat interval uchlari, δ GUM u_c dan; `'auto'` — ν ≤ 2 bo'lgan t-kirish bo'lsa `'interval'`, aks holda `'all'` (egasi qarori Q-5) |
| `nonNormalCorrelation` | `'refuse'` \| `'gaussian'` | `'refuse'` | §12.4 |
| `histogram` | `true` \| `false` | `false` | P16b (2.17.0): `true` — natijaga `histogram` maydoni qo'shiladi (§12.2); qolgan natija bit darajasida o'zgarmaydi; faqat `opts` dan (`settings.mc` dan o'qilmaydi); eski generatorda (`xorshift32-legacy`) e'tiborga olinmaydi |
| `onProgress`, `shouldCancel` | funksiya | — | har blokdan keyin; bekor qilinsa `{ error: 'mc_cancelled' }` |

Noto'g'ri qiymat → `{ error: 'mc_bad_option', detail: <maydon> }`.

### 12.2. Natija

```js
{
  engineVersion, mode: 'MC',
  rng: { name: 'wichmann-hill-2006', seed }, seed,        // + M — hisobotga
  M, blocks, blockSize, P,
  mean, u,                                                // §7.6 Eq. (16), (17) — barcha M qiymatdan; ν ≤ 2 li t-kirish bo'lsa u: null
  uDefined, uSample,                                      // uDefined: false → "u(y) aniqlanmagan (ν ≤ 2), faqat qamrov intervali"; uSample — tanlanma s.o. (ma'lumot uchun)
  interval: 'shortest' | 'symmetric',
  low, high,                                              // eng qisqa interval (§7.7.2)
  symLow, symHigh,                                        // ehtimollik bo'yicha simmetrik
  intervalLow, intervalHigh, mcHalf,                      // tanlangan tur
  adaptive: { enabled, nDig, maxM, tolDivisor, criteria, criteriaAuto, converged, reachedMax, nDigAchieved, delta, s: { y, u, low, high } },
  nDig, nDigAchieved,                                     // yetilgan n_dig: 2·max(s) ≤ δ(n_dig) bajariladigan eng katta qiymat
  gumY, gumUc, gumU, gumLow, gumHigh,
  delta, dLow, dHigh, validated,                          // §8.1.3; δ — GUM u_c dan, n_dig bo'yicha; validation: false → validated: null
  validation: { requested, tolDivisor, required, achieved, met, lowered },   // talab (δ/5 yoki δ) va erishilgan tolerans (2·max s)
  correlated, correlation: { handled, groups: [{ inputs, method: 'mvn' | 'gaussian-approx', nonNormal }] },
  varianceUndefined: [{ input, source, nu }],             // t, ν ≤ 2 (§7.6 Note 2)
  sampling: [{ input, joint, parts: [{ kind: 'A' | 'B', name, dist, nu? }] }],
  findings: [...],                                        // M2–M4 (docs/LINTER_RULES.md)
  histogram: { bins, lo, hi, width, counts, under, over, M, pLow, pHigh, ref }   // faqat opts.histogram === true (P16b)
}
```

**Gistogramma (P16b; Ref: JCGM 101:2008 §7.5.2).** `histogramOf(sorted, M)` — tartiblangan chiqish qiymatlaridan, `result()` ichida, namunalar saqlanmaydi va qaytarilmaydi. Parametrlar — yagona joy: `HISTOGRAM = Object.freeze({ bins: 100, pLow: 0.0005, pHigh: 0.9995 })` (**ko'rsatish parametri — loyiha qarori, egasi tasdiqlagan 2026-12-01; egasi qarorisiz o'zgartirilmaydi**; manba kataklar sonini belgilamaydi).

- `lo` = y₍r₎, r = clamp(round(`pLow`·M), 1, M); `hi` — xuddi shunday `pHigh` bilan (1 dan boshlangan tartib raqami);
- `bins` = 100 ta teng katak, `width` = (hi − lo) / bins; kataklar yarim ochiq [a; b), oxirgisi yopiq; `hi === lo` (degenerat taqsimot) → `bins: 1`, `width: 0`;
- `counts` — oddiy massiv (uzunligi `bins`); `under` — y < lo, `over` — y > hi; Σ counts + under + over = M (test);
- zichlik (chizish uchun): counts[i] / (M·width).

Berilmaydi: eski generator, xato natija (`mc_cancelled`, `mc_nonfinite`, `mc_nonnormal_correlation` …), ko'p o'lchovli MCM (`multivariate/montecarlo.js` — rejada). Maydon `uc-calc/1` hujjatiga va uning xeshiga kirmaydi (`tests/io/calc-json.test.js`); brauzerlararo: `counts`, `under`, `over` aynan bir xil bo'lishi shart (`tests/crossbrowser/core.js::histogramCase`).

Xatolar: `mc_nonnormal_correlation` (+ `findings`), `invalid_covariance`, `mc_nonfinite` (model ayrim sinovlarda aniqlanmagan), `mc_lognormal_nonpositive`, `bad_dist_param`, `mc_bad_option`, `mc_cancelled` va `evaluate()` xatolari.

### 12.3. Kirish taqsimotlari

X_i = x_i + (A tur qismi) + Σ (B tur manbalari · ko'paytuvchi); har bir qism — o'rtachasi 0.

| Qism | Taqsimot | Ref |
|---|---|---|
| A tur, usul 1 | (s/√n)·t₍n−1₎ | §6.4.9.2, §6.4.9.5 |
| A tur, usul 2 (s_p) | (s_p/√n)·t₍ν_p₎ | §6.4.9.6 |
| A tur, usul 3 | (s/√n)·t₍n−1₎ — standart og'ishi u_A (Eq. 13); egasi tasdiqladi (2026-11-18) | §6.4.9.4 |
| A tur, ↑/↓ | (s_p/√n)·t₍n−2₎ + histerezis R(−h/2, h/2) | §6.4.9.6, §6.4.2 |
| `normal` | N(0, (a/k)²); `nu` chekli → t_ν(0, (a/k)²) | §6.4.7, §6.4.9.7–8 |
| `rect`, `resol` | R(−a, a); R(−a/2, a/2) | §6.4.2 |
| `triang` | T(−a, a) | §6.4.5 |
| `ushape` | U(−a, a) | §6.4.6 |
| `trap` (`beta`) | Trap(−a, a, β), 0 ≤ β ≤ 1; u = a·√((1 + β²)/6) | §6.4.4 |
| `ctrap` (`d`) | CTrap(−a, a, d), 0 < d < a; u = √(a²/3 + d²/9) | §6.4.3 |
| `exp` | Ex(1/a) − a (a — kattalik bahosi x); u = a | §6.4.10 |
| `lognorm` | E = x_i, V = (a/k)²; x_i > 0 shart | **unverified** (JCGM 101 da yo'q) |

`rect` + `nu` MCM da avtomatik `ctrap` ga aylantirilmaydi (§9.5.2.9 dagi d = a·(ishonchsizlik ulushi) — foydalanuvchi `ctrap` ni o'zi tanlaydi).

### 12.4. Korrelyatsiya

`result.pairs[].cov ≠ 0` bo'lgan kirishlar guruhlanadi (bog'langan komponentlar).

- Guruhdagi **barcha** kirishlar normal (A tur qismi yo'q yoki ν = ∞; B tur — faqat `normal`, ν siz) → N(x, U_x), Cholesky U_x = RᵀR, X = x + Rᵀz (§6.4.8, C.5, Table C.4).
- Aks holda: `nonNormalCorrelation: 'refuse'` → `{ error: 'mc_nonnormal_correlation', detail, findings: [M2] }` — natija **berilmaydi**; `'gaussian'` → guruh N(x, U_x) bilan yaqinlashtiriladi (U_x: u²(x_i) va cov), natijada `method: 'gaussian-approx'` va M2 ogohlantirishi. Topilma matni: "LPU (GUM) natijasi amal qiladi". Copula qo'shilmaydi.
- **Juftlangan A tur kuzatuvlari (2.7.0):** guruhdagi barcha kirishlar usul 1, n bir xil, bo'sh katak yo'q, guruh ichida B tur kovariatsiyasi yo'q bo'lsa — **ko'p o'lchovli t** t_ν(x̄, S/n), ν = n − N (JCGM 102:2011 §5.3.2): ξ = x̄ + L·z·√(ν / w), S/n = L·Lᵀ, w ~ χ²_ν; natijada `inputCorrelation.groups[].method: 'multivariate-t'`, `nu`, `n`. B tur manbalari mustaqil qo'shiladi. n ≤ N → `{ error: 'mc_t_dof' }`. ν ≤ 2 → Q-5 qoidasi (`u: null`). Bu yo'l `'gaussian'` sozlamasidan ustun.
- U_x musbat (yarim) aniqlanmagan → `{ error: 'invalid_covariance' }`; "tuzatish" (C.5.2 Note 2) qo'llanilmaydi. r = ±1 (rang yetishmaydigan, lekin yaroqli matritsa) — qabul qilinadi (C.5.2 Note 3).

### 12.5. Takrorlanuvchanlik

- Bir xil kirish + bir xil `seed` + bir xil sozlama → aynan bir xil natija (bloklarga / worker'ga bog'liq emas).
- R(0, 1) ketma-ketligi faqat IEEE 754 amallaridan (×, mod, ÷, +, ⌊⌋) iborat — har qanday JS muhitida bit darajasida bir xil. Gauss, t, arksinus, eksponensial, log-normal `Math.log / sin / cos / pow / exp` dan foydalanadi: ECMAScript ularning oxirgi bitini kafolatlamaydi. **Node 22 va Chromium (V8) da natijalar bit darajasida bir xil — tekshirildi**; boshqa dvigatellarda (SpiderMonkey, JavaScriptCore) oxirgi xonalarda farq bo'lishi mumkin (tekshirilmagan — P13 da tekshiriladi, R-23).
- Eski hisob: `{ rng: 'xorshift32-legacy', M }` — 2.5.0 natijasi.

### 12.6. Brauzer (`src/ui/mc/`)

`window.UCMonteCarlo.run(spec, opts, onProgress)` → `{ promise, cancel(), via() }`. Modulli Web Worker (`src/ui/mc/worker.js` → `src/engine/index.js`); worker yuklanmasa — asosiy oqimda ≈ 25 ms li bo'laklar. CSP: `script-src 'self'` (o'zgarmagan).

Laboratoriya sozlamalari (`LAB_DEFAULTS`, sozlamalar oynasi): `mcMode` (`adaptive` \| `fixed`), `mcNDig` (1 \| 2), `mcTolerance` (`delta5` \| `delta`) — panel shulardan boshlanadi; `delta` tanlansa tekshiruv `tolDivisor: 1` bilan bajariladi va hisobotda belgilanadi.

## 13. Ko'p o'zgaruvchili modellar (P07)

Manba: JCGM 102:2011 (`docs/references/`). Modullar: `src/engine/multivariate/` — `linalg.js`, `lpu.js`, `region.js`, `montecarlo.js`. `evaluate()` va `monteCarlo()` chiqishlar soni > 1 bo'lsa shu yo'lga o'tadi (`isMultiOutput(state)`); bitta chiqishda kod yo'li va natija 2.6.0 bilan bit darajasida bir xil.

### 13.1. Kirish

- `uc-model/1`: `outputs: [{ symbol, formula, unit?, settings? }, …]` (kamida 1; 0 → `multi_output`).
- `calc-state/v2`: `state.outputs = [{ formula: 'R = …', unit }, …]`; birinchi element `state.model` bilan bir xil. `outputs` yo'q yoki uzunligi 1 — bir o'lchovli hisob.
- Chiqishga xos sozlamalar (`OUTPUT_SETTINGS`: `mpe`, `modelKind`, `nominal`, `range`, `cmc`, qaror qoidasi maydonlari) faqat `outputs[j].settings` orqali; umumiy `settings` dagi shu maydonlar vektor hisobda e'tiborga olinmaydi (bitta MPE bir nechta kattalikka qo'llanilmasin). **Hech qachon jimgina emas (P24, egasi qarori 2026-12-08):** umumiy sozlamada shulardan qiymat qolgan bo'lsa — linter **MV3 `output_settings_ignored`** (warning; ro'yxatda `cmc` bo'lsa — error), topilmada `settings: [kalitlar]`. `outputSettingsIn(settings)` — qiymati bor kalitlar ro'yxati (yagona ta'rif: bo'sh matn / `null` / bo'sh obyekt / `modelKind: 'unknown'` — qiymat emas); interfeysdagi ko'chirish (`src/ui/flow/model.js::outputsPatch`) ham shundan foydalanadi. **P27a (2.19.0; egasi qarori Q-27a):** `OUTPUT_SETTINGS` ga `cmcRows`, `cmcX`, `cmcRow` qo'shildi — CMC jadvali ham chiqishga xos: `results[j].cmc`, `results[j].cmcCheck` (§14.3), `below_cmc` topilmasining `value` si chiqish nomi bilan boshlanadi (`Y2: U = … < CMC = …`); umumiy sozlamada shu kalitlardan (yoki `cmc`) qiymat qolsa — MV3 **error** (`OUTPUT_CMC_SETTINGS`). Interfeysda yozish — `src/ui/flow/model.js::settingsPatch(state, j, changes)` / `settingsView(state, j)` (bitta chiqish — umumiy `settings`; ko'p chiqish — `outputs[j].settings`).

### 13.2. Natija (`mode: 'MULTIVARIATE'`)

```js
{ engineVersion, mode: 'MULTIVARIATE', P, m, N, symbols, outputs: [{ symbol, unit, y, u, k, U, nuEff, … }],
  results: [/* har bir chiqishning to'liq bir o'lchovli natijasi (byudjet bilan) */],
  inputs, pairs, sensitivity /* C_x, m × N */, inputCovariance /* U_x */, y,
  covariance /* U_y */, correlation, coverageRegion, findings }
```

- **U_y = C_x·U_x·C_xᵀ** — §6.2.1.3, Eq. (3). C_x — bir o'lchovli yo'ldagi sezgirlik koeffitsiyentlari; U_x — u²(x_i) va `pairs[].cov` dan.
- `coverageRegion` (§6.5): `{ P, m, distribution: 'gaussian', ellipsoid: { kp, kp2 }, rectangle: { q, kq, intervals }, lambdaMax, lambdaMin, singular, ellipse? }`; k_p² = χ²_{m;P} (Table 1), k_q = Φ⁻¹((1 + q)/2), q = 1 − (1 − P)/m (Table 2). `ellipse` (faqat m = 2): yarim o'qlar, burchak, yuz. `singular` — λ_min / λ_max < 10⁻⁹ (chiqishlar chiziqli bog'liq, masalan Z² = R² + X²).
- `outputs[j].U` — har bir chiqishning **alohida** kengaytirilgan noaniqligi (bir o'lchovli qoida bo'yicha); birgalikdagi qamrov — faqat `coverageRegion`. Hisobot ikkalasini ajratib yozadi.
- Xatolar: `invalid_covariance`, `duplicate_output`; chiqishga xos xato `output: j` bilan.

### 13.3. Ko'p o'lchovli Monte-Karlo

`monteCarlo(spec, opts)` / `createMonteCarlo` — §12 dagi sozlamalar; natija `multivariate: true`:

```js
{ mode: 'MC', multivariate: true, rng, M, blocks, P, m, symbols, y, u, covariance, correlation,
  coverageRegion: { distribution: 'mcm', ellipsoid: { kp }, rectangle: { kq, intervals }, marginal: { q, intervals }, … },
  adaptive, nDig, validation, comparison, validated, findings }
```

- Ellipsoid: (η − y)ᵀ·U_y⁻¹·(η − y) ≤ k_p², k_p — d² qiymatlarining P-kvantili (§7.7.2). To'g'ri burchakli soha — §7.7.3.
- Adaptiv protsedura — §7.8: kamida `MC_MIN_BLOCKS` = 10 blok; barqarorlik y_j, u(y_j), λ_max, k_p, k_q bo'yicha. M chegarasi — `maxTrialsFor(m)` = ⌊2·10⁷ / (m + 1)⌋.
- §8 tekshiruvi: y_j, u(y_j), k_p, k_q bo'yicha (`comparison[]`), standart tolerans δ/5.
- ν ≤ 2 bo'lgan t-kirishda: adaptiv yo'q, `u`, `covariance`, ellipsoid, to'g'ri burchakli soha — `null`; faqat `marginal.intervals`.
- Eski generator (`xorshift32-legacy`) — `mc_bad_option`.

### 13.4. Oshkor bo'lmagan model h(Y, X) = 0 (P07b, 2.9.0)

```js
state.implicit = { unknowns: [{ name: 'θ', start: 20, unit: '°C', settings? }], equations: ['(1 + A*θ + B*θ^2)*R0 - r*RS'], tol?, maxIter?, residualTol? }
```

- Tenglama — kirishlar (`state.params`) va noma'lumlar nomidan ifoda, `= 0` ma'nosida; `"chap = o'ng"` ham qabul qilinadi. Tenglamalar soni = noma'lumlar soni. `uc-model/1` da ham `implicit` (bu holda `outputs` bo'sh bo'lishi mumkin).
- **Nyuton** (§6.3.1.2): y⁽ᵏ⁺¹⁾ = y⁽ᵏ⁾ − C_y⁻¹·h; `start` majburiy (o'ylab topilmaydi). To'xtash: `'step'` — |Δy_j| ≤ `tol`·max(|y_j|, |start_j|) (standart 10⁻¹²) yoki `'stagnation'` — qadam yaxlitlash darajasida to'xtab qolgan (≤ 10⁻⁸ nisbiy va kichraymayapti); aks holda `maxIter` (50) dan keyin `implicit_no_convergence`. **Mezon — loyiha qarori, egasi tasdig'ini kutadi.**
- **U_y** (§6.3.1.3, Eq. (8)–(10)): C_y·C = C_x LU (qisman tanlov) bilan; sezgirlik c = −C; so'ng Y_j = y_j + Σ c_ji·(X_i − x_i) chiziqli ekvivalenti mavjud yo'ldan (`evaluate` / `evaluateMultivariate`) o'tadi. C_y singular (bosh element < 10⁻¹³·max|C_y|) → `implicit_singular`.
- Natija: m = 1 — bir o'lchovli natija (`symbol`, `formulaText` = tenglama); m > 1 — `mode: 'MULTIVARIATE'`. Ikkalasida `implicit: { equations, unknowns, start, y, iterations, residual, criterion, lastStep, tol, maxIter, Cy, Cx, sensitivity }`, `notes: [{ code: 'implicit_model' }]`, `secondOrder: null` (2-tartibli diagnostika yo'q), o'lchamlik tekshirilmaydi.
- **Monte-Karlo (P27b, 2.20.0).** `monteCarlo()` / `createMonteCarlo()` oshkormas modelda ham ishlaydi: har bir sinovda kirishlar mavjud generatorlar bilan olinadi (§12 — ikkinchi generator yo'q) va h(Y, x_r) = 0 **LPU dagi yechuvchi** bilan yechiladi (`solveImplicit`: Nyuton + qoldiq tekshiruvi, o'sha `tol` / `maxIter` / `residualTol` — yangi chegara yo'q); boshlang'ich nuqta — **LPU bahosi y** (har sinovda; `start` emas — egasi qarori Q-27e). Bitta noma'lum — §12 dagi skalyar MCM tuzilmasi, bir nechta — §13.3 dagi vektor MCM tuzilmasi (adaptiv protsedura, M chegarasi 10⁷, urug', Worker, bekor qilish, §8 tekshiruvi — mavjud mexanizm). Natijada qo'shimcha `implicit: { unknowns, start: 'lpu-estimate', failed, iterationsMean, iterationsMax }` (oshkor modelda bu maydon yo'q). **Birorta sinov yaqinlashmasa natija berilmaydi** (egasi qarori Q-27d (a); sinovlar tashlab yuborilmaydi): `{ error: 'implicit_mc_nonconvergence', mode: 'MC', failed, M, detail: 'failed / M', cause }` — `M` shu paytgacha bajarilgan sinovlar soni (bajaruvchi chekli bo'lmagan qiymat chiqqan blok oxirida to'xtaydi), `cause` — birinchi muvaffaqiyatsiz sinov sababi. Eski generator (`rng: 'xorshift32-legacy'`) — `mc_bad_option`. `implicit_mc_unsupported` — **eskirgan kod** (2.19.0 gacha; endi qaytarilmaydi, `IMPLICIT_ERRORS` da va matnlarda saqlangan). Ref: JCGM 101:2008 §5.1, §7; JCGM 102:2011 §7.4 — oshkormas model MCM si uchun alohida band va manbada son qiymatlar yo'q (**tekshirilmagan**; testlar — oshkor ↔ oshkormas ekvivalentlik va MCM ↔ LPU, `tests/engine/implicit-mcm.test.js`). O'lchangan vaqt (Chromium, M = 10⁶): §9.5.2 ≈ 4 s, §9.5.3 ≈ 41 s.
- Yangi (P27b): `compileImplicit(state)` (tekshirish + kompilyatsiya — LPU va MCM uchun yagona joy), `solveImplicit(compiled, env, start)` (yechim + qoldiq tekshiruvi + C_y, C_x), `implicitTrial(state, y0)` → `{ m, names, solve(env) → y[] | null, stats() }`.
- **Qoldiq tekshiruvi** (egasi qarori 2026-11-19): yechimda |h_ℓ(y, x)| ≤ `residualTol`·(Σ_j |∂h_ℓ/∂Y_j|·s_j + Σ_i |∂h_ℓ/∂X_i|·|x_i|), standart 10⁻⁸; bajarilmasa `{ error: 'implicit_no_convergence', detail: 'residual' }`. Natijada `implicit.residualRel`, `implicit.residualTol`.
- **U_y — Annex B (B.1 a–j)** (`annexB(Cy, Cx, Ux)` → `{ Uy, C, CyInvT }` yoki `{ error: 'cholesky' | 'singular' }`): R_xᵀR_x = U_x; C_x = Q_x·W_x; P·C_y = L·W_y; W_yᵀM₁ = I; L_yᵀM₂ = M₁; M₃ = Q_xᵀM₂; K = W_xᵀM₃; M = R_x·K; M → R; U_y = RᵀR. Ko'p chiqishda `covariance`, `correlation`, `coverageRegion` shu U_y dan. U_x singular (Cholesky yo'q) → LU yo'li (C = C_y⁻¹C_x, U_y = C·U_x·Cᵀ) va info topilmasi `implicit_lu_fallback` (linter MV2). `implicit.covarianceMethod`: `'annex-b'` | `'lu'`; `implicit.Uy` — matritsa. Sezgirlik koeffitsiyentlari (byudjet) har doim C_y·C = C_x sistemasidan (tuzilmaviy nollar saqlanadi). `implicit.covarianceMethod: 'lu'` kirishda — faqat solishtirish uchun (natijada `covarianceForced`).
- **cond₁(C_y)** = ‖C_y‖₁·‖C_y⁻¹‖₁ — `implicit.cond`; hisobotda ko'rsatiladi (`sections.implicitLine`).
- API: `evaluateImplicit`, `isImplicit`, `newtonSolve`, `luSolve`, `annexB`, `IMPLICIT_DEFAULTS` (`tol`, `maxIter`, `stagnationTol`, `residualTol`), `IMPLICIT_ERRORS`; `linalg.js`: `luFactor`, `qrHouseholder`, `norm1`.

### 13.5. `atan2` va eng kichik qamrov sohasi (P07b)

- `atan2(y; x)` yoki `atan2(y, x)` — to'rt kvadrantli arktangens (§9.3.1.1); ikki raqam orasidagi vergul — o'nlik belgi, shuning uchun sonli argumentlarda `;`. AST: `{ k: 'fn2', f: 'atan2', a, b }`.
- Ikki chiqishli MCM: `coverageRegion.smallest = { mesh, bounds: [[min1, max1], [min2, max2]], cellArea, cells, area, count, fraction, M, rows }` (§7.7.4; `rows[iy]` — tanlangan kataklar oraliqlari). Sozlama `smallestMesh` (`opts` yoki `settings.mc`): 10…500, standart 100, 0 — hisoblanmaydi. `smallestRegion(a, b, n, P, mesh)` — sof funksiya.

### 13.6. Qilinmagan (RISKS R-24)

Oshkormas model uchun Monte-Karlo (keyingi bosqich) va UI kiritish shakli; eng kichik qamrov sohasi m > 2 uchun; nuqtalar orasidagi birgalikdagi soha.

### 13.7. Ko'p chiqish + ko'p nuqta (P07b; `src/report/summary.js`)

Egasi qarori (2026-11-19): **yagona k yo'q**. `vectorSummaryRows(points)` → `[{ id, label, r, point, P, kp, kq, singular, outputs: [{ symbol, unit, y, U, k, uc, nuEff, rr }] }]` — U_j va k_j har bir chiqishning o'z bir o'lchovli natijasidan; birgalikdagi qamrov — faqat nuqtaning `coverageRegion` (k_p, JCGM 102:2011 §6.5); har bir nuqta alohida. `summaryRows` (skalyar, `multiPointCoverage`) vektor nuqtalarni olmaydi. `isVectorResult(r)`. Hisobot: `sections.vectorSummaryTable`, `vectorPointsSection`.

## 14. Laboratoriya jarayonlari (P11)

Modullar: `src/engine/lab/` — `registry.js`, `drift.js`, `cmc.js`, `qc.js`, `westgard.js`, `interval.js`, `dates.js` (hammasi `src/engine/index.js` dan eksport qilinadi). Sof: DOM, brauzer xotirasi va **soat o'qilmaydi** — "bugungi sana" har doim tashqaridan beriladi. Saqlash — `src/storage/registry.js`; import / eksport — `src/io/registry.js`.

### 14.1. Etalonlar reestri (`uc-registry/1`, `kind: 'standard'`)

```js
{ id, format: 'uc-registry/1', kind: 'standard', version, name, type, serial, unit, range: { min, max }, limit?,
  calibrations: [{ certificate, calibrator /* tashkilot */, accreditation, route, traceability, date, validUntil,
                   points: [{ x, correction, U, k, nu }] }] }
```

- `route` — `TRACEABILITY_ROUTES`: `nmi_cipm`, `accredited`, `nmi_other`, `lab_other`, `crm` (ILAC P10:07/2020 §2, 1) – 3b); 4) – 6)).
- `cleanStandard(s)` — noma'lum maydonlarni tashlaydi (shaxsiy ma'lumot tasodifan yozilmaydi). `currentCalibration(std)` — eng so'nggi sanali.
- `pointAt(calibration, x)` → `{ x, correction, U, k, nu, interpolated, between? }`: nuqtada — aynan; oraliqda — tuzatma chiziqli, **U — ikki qo'shni nuqtadan standart noaniqligi kattasi** (loyiha qarori); tashqarida — `registry_out_of_range` (ekstrapolyatsiya yo'q). Interpolyatsiyaning o'z noaniqligi hisoblanmaydi — alohida manba sifatida taklif qilinadi, qiymatini foydalanuvchi kiritadi.
- `sourceFromStandard(std, { x, param })` → `{ component, snapshot }`: `component` — `typeB[]` elementi (normal, yarim kenglik = U, bo'luvchi = k; k yo'q bo'lsa `kRequired`, 2 deb faraz qilinmaydi) + `registry: snapshot`. **Dvigatel faqat shu nusxadan o'qiydi** — reestr keyin o'zgarsa ham eski hisob o'zgarmaydi. `limit` (MPE / tolerans) hech qachon manba bo'lmaydi.
- `validityStatus(validUntil, asOf, warnDays = 30)` → `{ status: 'valid' | 'expiring' | 'expired' | 'unknown', daysLeft }`; `hasTraceabilityEvidence(snapshot)`.

Hisobda: `typeB[i].registry` (nusxa) va `settings.measurementDate` ('YYYY-MM-DD' — etalon shu sanaga nisbatan tekshiriladi). Natijada `budget[i].registry`, `result.measurementDate`.

### 14.2. Drift

`correctionHistory(std, x)` → `[{ date, day, correction, certificate, U, k }]`; `driftProposal(history, { method: 'last_two' | 'trend', distribution: 'rect' | 'triang' | 'ushape' | 'normal', k, asOf })` → `{ proposal: { halfWidth, distribution, divisorLabel, u, deltaC, basis } }` yoki `{ error: 'drift_need_two' }`. Standart: a = |ΔC| (oxirgi ikki kalibrlash), to'g'ri burchakli, u = a/√3. `trend`: a = |b|·Δt (OLS og'maligi × oxirgi kalibrlashdan `asOf` gacha). `driftComponent(proposal, ctx)` — foydalanuvchi **tasdiqlagandan keyin** `typeB[]` elementi (`drift: basis`); natijada `budget[i].drift`.

### 14.3. CMC jadvali

Qator: `{ id, quantity, min, max, unit, type, value | a, b | cmcMin, cmcMax, method, note }`; `type`: `abs` (CMC = value), `rel` (value % · |X|), `linear` (a + b·|X|), `range` (min da cmcMin … max da cmcMax, chiziqli). `cmcAt(row, x)` → `{ cmc, inRange, x }` (chegaralar kiradi; tashqarida `cmc: null`); `findCmc(rows, x, { quantity, method })`; `cmcCheck(row, x, U)`; `cmcCheckRows(rows, x, U)`.

Hisobda: `settings.cmcRows` (massiv — X ga mos qator avtomatik) yoki `settings.cmcRow`, `settings.cmcX` (son yoki ifoda). Ko'p chiqishli hisobda (P27a) — shu kalitlar `outputs[j].settings` da, natija `results[j].cmcCheck` (§13.1). Natija: `result.cmcCheck = { rowId, tableVersion, quantity, method, type, min, max, unit, x, cmc, inRange, below, pending? }`, `result.cmc` = CMC(X) (jadval qo'lda kiritilgan `settings.cmc` dan ustun). Diapazondan tashqarida — CMC bilan solishtirilmaydi (`cmc: null`) va L2 `outside_scope`. Xatolar: `bad_cmc_x`, `cmc_bad_row`.

### 14.4. QC kartalari va Westgard

- `individualsChart(values)` → `{ type: 'imr', x: { center, sigma, ucl, lcl, uwl, lwl }, r: { center, ucl, lcl }, mr, out }` (σ̂ = MR̄/d₂(2)).
- `xbarRChart(subgroups)` → X̿ ± A₂·R̄; R: D₃R̄ … D₄R̄; `sigmaWithin = R̄/d₂`. Kichik guruh hajmi 2…10, hammasi bir xil.
- `targetLimits({ mean, s })`, `zScores(values, m, s)`, `SHEWHART_CONSTANTS[n] = { d2, d3, A2, D3, D4 }`.
- `sRwFromChart(points)` → `{ sRw, mean, n, nu: n − 1, values }` — top-down `control_series` ga uzatiladi.
- `westgard(z, { rules?, runs?, gate? })` → `{ violations: [{ rule, indices }], flagged, inControl, gate, suppressed }`; alohida: `rule13s`, `rule22s`, `ruleR4s(z, runs?)`, `rule41s`, `rule10x`. Natija o'chirilmaydi — faqat belgilanadi. R₄s seriya belgisisiz (`runs` yo'q) ketma-ket juftlikka qo'llansa — `violations[].approximation: true` (loyiha yaqinlashuvi). **`gate`** (standart `true`, Westgard 1981 1-rasm): oyna tugaydigan seriyada |z| > 2 kuzatuv bo'lmasa — rad etish olinmaydi, `suppressed: [{ rule, indices }]` ga yoziladi; seriya — `runs` belgisi, yo'q bo'lsa har bir nuqta. Laboratoriya sozlamasi `westgardGate` (2.8.1).
- `westgardMulti([{ z, runs }, …], { rules?, gate? })` → `{ violations: [{ rule, indices: [{ material, index }] }], flagged: { 'm:i': [...] }, inControl, gate, suppressed, runs, generalized? }` | `{ error: 'qc_multi_runs_required' | 'qc_need_data' }` (2.8.1; Westgard 1981 494, 496-betlar).

### 14.5. Kalibrlash intervali

`intervalRecommendation(history, { limit, includeU = true })` → `{ recommendation: true, status: 'ok' | 'exceeded' | 'never', days, date, slopePerYear, margin }` yoki `{ error: 'interval_need_three' | 'interval_bad_limit' }`. Faqat tavsiya — amal qilish muddatini o'zgartirmaydi.

### 14.6. Saqlash va rol (`src/storage/registry.js`)

`saveRegistry(store, rec, { role, reason })` (versiya + 1, audit; yozuvga `savedBy` — rol; `guest` bo'lsa nusxada `enteredBy: 'guest'` → info `registry_unauthenticated` / `cmc_unauthenticated`), `removeRegistry`, `listRegistry(store, kind)`, `registryHistory(store, id)`, `canEditRegistry(kind, role)`: etalon va CMC — xodim (`employee`) tahrirlay olmaydi; QC kartasi — hamma. `migrateSchema(store)` — saqlangan hisoblar sxemasi → `CALC_STATE_SCHEMA` = 3.

## 15. Malaka sinovlari va usul validatsiyasi (P12, ENGINE 2.10.0)

Ikkala format `evaluate()` orqali (GUM linteri qo'llanmaydi — modullar o'z topilmalarini `findings` da beradi; tuzilma linter topilmasi bilan bir xil). Natija yaxlitlanmaydi.

### 15.1. `uc-pt/1` — PT ballari (`src/engine/pt/index.js`)

```js
evaluate({ format: 'uc-pt/1', quantity, method, matrix, savedBy, enRule?,   // enRule: 'ISO 13528:2022' (2.24.0) | yo'q — avvalgi qoida
  rounds: [{ id, date, scheme, x, xpt, sigmaPt, ux, uxpt, Ux, Uxpt, unit, primary }] })
// qiymat — son yoki { value, unit } (raund birligiga o'tkaziladi; σ va u — farq birligi, offsetsiz)
→ { mode: 'PT', format, rounds: [{ id, x, xpt, d, unit, sigmaPt, ux, uxpt, Ux, Uxpt,
      scores: { z, zPrime, zeta, En },          // mavjud bo'lmagani — null
      reasons: { z: 'pt_need_sigma', … },       // null sababi: pt_need_sigma | pt_need_ux | pt_need_uxpt | pt_need_U | pt_need_Uxpt
      verdicts: { … }, primary, score, verdict, uxptRatio }],
    n, counts: { satisfactory, questionable, unsatisfactory }, limits, limitsRef, enRule?, mixedUnits, findings }
```

- z = d/σ_pt; z′ = d/√(σ_pt² + u²(x_pt)); ζ = d/√(u²(x) + u²(x_pt)); E_n = d/√(U²(x) + U²(x_pt)), d = x − x_pt (ISO 13528:2022 §9.4.1, §9.5.1, §9.6.1, §9.7.1, Formula (14), (15), (19), (20) — Annex E.4 bilan **verified**, `tests/fixtures/iso13528-2022/E.4.json`; |E_n| = 1 chegarasi — D-28: `enRule: 'ISO 13528:2022'` da |E_n| ≥ 1 qoniqarsiz (§9.7.2; ISO/IEC 17043:2023 B.4.1.3 e); `limitsRef` = `PT_LIMITS_REF_ISO`), `enRule` yo'q — avvalgi qoida R-26 #1 (|E_n| = 1 qoniqarli; eski seriyalar, bit darajasida o'zgarmagan). Noma'lum `enRule` — `pt_bad_spec`).
- `PT_LIMITS = { warn: 2, action: 3, en: 1 }` — yagona joy; chegaradagi qiymat qoniqarli; solishtirish `PT_BOUNDARY_TOL` = 10⁻¹² nisbiy tolerans bilan (egasi tasdiqladi, R-26 #1). Hisobotda ball 2 o'nlik xonada (`src/report/pt.js::scoreText`), baho yaxlitlanmagan qiymatdan.
- `primary` — `'z' | 'zPrime' | 'zeta' | 'En'`; bo'sh bo'lsa mavjudlaridan birinchisi (E_n, z, z′, ζ). Ball **avtomatik almashtirilmaydi**.
- Xatolar: `pt_bad_spec`, `pt_bad_data`, `pt_sigma_nonpositive` (σ_pt ≤ 0), `pt_u_nonpositive` (u(x), U ≤ 0; u(x_pt) < 0), `pt_unit_mismatch`, `pt_unit_unknown`, `pt_no_score`.
- Topilmalar: `pt_uxpt_large` (info; u(x_pt) > 0,3·σ_pt va asosiy ball z), `pt_questionable` (info), `pt_unsatisfactory` (warning), `pt_limits_unverified` (info, har doim), `pt_unauthenticated` (info, `savedBy: 'guest'`).
- `lastRound(result)` (indeksda `ptLastRound`), `ptLinkOf(series, result)` → `{ seriesId, version, name, quantity, method, lastRound: { id, date, primary, score, verdict } }` — hisobga yoziladigan seriya nusxasi (`settings.ptLink`; GUM va `uc-topdown/1` `settings`): linter **L3** `pt_last_unsatisfactory` (info) oxirgi raund qoniqarsiz bo'lsa.
- `ptToTopDownBias(result)` → `{ bias: { type: 'pt', unit, rounds: [{ id, assigned, result, uRef | U, k }] }, rounds, missingUref }` — P09 `evaluateBias` ga (Nordtest TR 537 §6.2); formula qayta yozilmagan. UI uni top-down ustasining `ptRows` matniga ("x − x_pt; u(x_pt)") aylantiradi.

### 15.2. `uc-validation/1` — usul validatsiyasi (`src/engine/validation/`)

```js
evaluate({ format: 'uc-validation/1', method, quantity, matrix, unit, savedBy, tests: [ … ] })
→ { mode: 'VALIDATION', format, tests: [{ id, type, … } | { id, type, error, detail }], errors, findings }
```

Bitta test xatosi qolganlarini to'xtatmaydi. Test turlari (`VALIDATION_TESTS`):

| `type` | Kirish | Natija | Manba |
|---|---|---|---|
| `grubbs` | `values`, `side`: `two` \| `max` \| `min`, `alpha` (0,05), `excluded` | `G`, `critical`, `outlier`, `index`, `flaggedIndex`, `value`, `excluded` | NIST §1.3.5.17.1 (verified) |
| `cochran` | `groups` (teng hajm; qatorlar yoki `{sd, n}`), `alpha`, `excluded` | `C`, `critical`, `flaggedIndex`, `unverified: true` | ISO 5725-2:2025 §8.3.4, Table 5 (unverified — jadval bilan solishtiruv egasida) |
| `anova` | `groups` (qatorlar yoki `{mean, sd, n}`) | `ss`, `df`, `ms`, `F`, `p`, `critical`, `sr`, `sb2`, `sb`, `sI`, `n0`, `negative`, `nu.sr`, `nu.sI` (Welch–Satterthwaite, loyiha qarori R-26 #7; s_b² < 0 → N − k), `nuSIRule` | NIST §7.4.3, §2.4.4 (verified); n₀ (teng emas) — unverified |
| `ttest` | `a`, `b` (qatorlar yoki `{mean, sd, n}`), `equalVariance` (true), `tail`, `alpha` | `T`, `df`, `sp`, `critical`, `p`, `reject` | NIST §1.3.5.3 (verified) |
| `ftest` | `a`, `b`, `tail`, `alpha` | `F`, `df1`, `df2`, `lower`, `upper`, `p`, `reject` | NIST §1.3.5.9 (verified) |
| `recovery` | `values` (%) yoki `mean, s, n`; `correction` | P09 `evaluateRecovery` natijasi | QUAM:2012 A4 (verified, P09) |
| `linearity` | `points: [{x, y}]`, `method`, `degree` | P08 regressiyasi: `params`, `s`, `residuals`, `chi2` | GUM H.3, QUAM E.4 (P08) |
| `lod` | `method: 'blank'` (`values`, `replicates`, `blankCorrection`, `blankReplicates`, `kQ` = 10) yoki `'calibration'` (`points`) | `lod`, `loq`, `s0Prime` / `syx`, `slope` | blank — Eurachem FfP 2025 §5.3 (Misol 4); kalibrlash — ICH Q2 (unverified) |

- **Chiqarish:** `excluded: [{ index, comment (≥ 10 belgi), role, at }]` — foydalanuvchi qarori (saqlash — `excludeValue`, faqat admin); dvigatel qiymatni o'chirmaydi (`values` to'liq qoladi), testni qolgan qiymatlarda bajaradi va `value_excluded` / `grubbs_multiple` topilmalarini beradi. Takroriy Grubbs avtomatik emas.
- Xatolar: `validation_bad_spec`, `validation_bad_test`, `validation_bad_data`, `validation_too_few`, `validation_zero_sd`, `validation_unbalanced`, `validation_bad_alpha`, `validation_bad_exclusion`.
- Topilmalar: `grubbs_flagged` (warning), `grubbs_multiple`, `cochran_unverified`, `cochran_flagged` (warning), `anova_negative_component`, `anova_unbalanced_n0`, `lod_unverified`, `lod_calibration_unverified`, `value_excluded`, `validation_unauthenticated` (info).
- Alohida funksiyalar: `grubbsTest`, `grubbsCriticalValue`, `cochranTest`, `cochranCritical`, `oneWayAnova`, `twoSampleT`, `fTest`, `lodFromBlank`, `lodFromCalibration`; statistik yordamchilar `fCdf`, `fUpperTail`, `fCritical`, `tCriticalUpper`, `tUpperTail` (`src/engine/stats/fdist.js`), `varianceComponent`, `nonNegative`, `pooledSd` (`src/engine/stats/anova.js` — P10 ichma-ich ANOVA ham shulardan foydalanadi).

### 15.3. Top-down shablon qoralamasi

`topDownDraft(result, { id, date, sourceHash, precisionTest, recoveryTest?, scale?, measurand? })` → `{ template }` | `{ error }` — `uc-template/1`, `status: 'DRAFT'`, `evaluationMode: 'TOP_DOWN'`, `topDown.rwSources: ['stated']`, tiklanish bo'lsa `biasSource: 'recovery_quam'`; raqamlar `validationBasis` da (sxemada; builtin shablonda taqiqlangan — `checkTemplate(tpl, schema, { builtin: true })`). `sourceHash` — chaqiruvchi hisoblaydi (`jcsHash(validationSpec)`, RFC 8785 SHA-256; dvigatelda kripto yo'q). Xatolar: `draft_bad_result`, `draft_bad_id`, `draft_bad_date`, `draft_bad_hash`, `draft_need_precision`, `draft_need_recovery`, `draft_recovery_relative`, `draft_need_unit`. `buildTopDownState` s_I ni `statedS` ga, ν(s_I) ni `statedNu` ga (foydalanuvchi o'zgartira oladi), tiklanish R_m / s / n ni `quam*` ga qo'yadi; `statedN` bo'sh. Top-down `stated` komponentida ixtiyoriy `nu` (berilsa n − 1 o'rniga; ≤ 0 — `topdown_bad_data`; berilmasa natija o'zgarmagan).

### 15.4. Saqlash (`src/storage/quality.js`, IndexedDB v2)

Omborlar `pt`, `validation` (`DB_VERSION` 1 → 2; faqat yo'q omborlar yaratiladi). `saveQuality(store, 'pt' | 'validation', rec, { role })` (versiya + 1, `savedBy`, audit), `removeQuality` (xodim — yo'q), `excludeValue(store, setId, testId, index, comment, { role, include })` (faqat admin / guest; audit amali `outlier_exclude` / `outlier_include`, sabab — izoh), `qualityHistory`, `canQuality(action, role)`. `cleanPtSeries` / `cleanValidationSet` noma'lum maydonlarni tashlaydi (ijrochi ismi va h.k. saqlanmaydi). Eksport (`uc-export/1`) P12 omborlari bo'sh bo'lsa ularni yozmaydi. Import / eksport: `src/io/quality.js` — `ptRoundsFromGrid` (.xlsx / .csv, LIMITS), `ptSeriesToRows` (CSV), `uc-quality/1` JSON (RFC 8785 xesh).

## 16. Usul maslahatchisi (P22-2, ENGINE 2.15.0)

`src/engine/method-advisor.js` — sof modul; **faqat tavsiya**: `evaluate()` ni chaqirmaydi, kirish holatini va natijani o'zgartirmaydi, hisobga ta'sir qilmaydi. Yangi son chegara yo'q.

```js
suggestMethod(state, result?)
→ { method, reasons: [{ code, ref, verified }], alternatives: [method, …] }
```

- `state` — hisob holati: `params`, `model`, `outputs`, `implicit`, `template` (`evaluationMode`), `settings.dataKind`, `units`. `result` — oxirgi `evaluate()` natijasi (ixtiyoriy); undan **faqat `result.mcm`** o'qiladi.
- `method` — linter `MODES` dan: `GUM`, `MC`, `MULTIVARIATE`, `REGRESSION`, `TOP_DOWN`, `SAMPLING`, `QUALITATIVE`, `MICRO`, `MEDICAL`. Yangi kalit yo'q: laboratoriyalararo ma'lumot → `TOP_DOWN`, sabab kodi `interlab_precision`.
- `alternatives` — boshqa mos usullar (`method` ning o'zi kirmaydi); shablonda va vektor modelda bo'sh.

Qoidalar — tartib bilan, birinchi mos kelgani:

| # | Shart | `method` | Sabab kodlari | Manba |
|---|---|---|---|---|
| 1 | `state.template.evaluationMode` (sxemadagi 7 qiymat; `GUM_BOTTOM_UP` → `GUM`, `MICROBIOLOGY` → `MICRO`) | mos usul | `template_mode` | shablon |
| 1a | 1-qoida `GUM` bergan, lekin holat oshkormas yoki ≥ 2 chiqishli (masalan MV-01) | `MULTIVARIATE` | `template_mode` + `multi_output` / `implicit_model` | JCGM 102:2011 §6.2, §6.3 |
| 2 | `state.implicit` yoki `outputs.length ≥ 2` | `MULTIVARIATE` | `implicit_model` / `multi_output` | JCGM 102:2011 §6.3 / §6.2 (verified) |
| 3 | `settings.dataKind = 'calibration_curve'` | `REGRESSION` | `calibration_curve`, `calibration_curve_iso` | JCGM 100:2008 H.3; QUAM:2012 App. E.4 (verified); ISO 28037:2026 §6, §7, §10 — misollar E.2.2, E.3.2 (verified, P23 / P23b) |
| 3 | `'qc_crm_pt'` | `TOP_DOWN` | `qc_crm_pt`, `qc_crm_pt_iso` | Nordtest TR 537 ed. 4 §3.2 (verified); ISO 11352:2025 §8 — misollar C.1, C.2 (verified, P23) |
| 3 | `'interlab_sr_sR'` | `TOP_DOWN` | `interlab_precision` | ISO 21748:2017 §10, Formula (14) — misol C.1 (verified, P23); interfeysda Top-down ustasining ichki rejimi (`approach: 'REPRODUCIBILITY'`, `standard: 'ISO 21748:2017'`) |
| 3 | `'sampling_duplicates'` | `SAMPLING` | `sampling_duplicates` | EURACHEM/CITAC UfS:2019 §9.4, App. A (verified) |
| 3 | `'binary'` | `QUALITATIVE` | `binary` | EURACHEM/CITAC AQA:2021 (verified) |
| 3 | `'micro_count'` | `MICRO` | `micro_count` | ISO 19036:2019 (P19 dan verified) |
| 3 | `'iqc_medical'` | `MEDICAL` | `iqc_medical` | ISO/TS 20914:2019 (P18 fixture'lari) |
| 4 | aks holda; `result.mcm.required === true` | `MC` | `result.mcm.reasons` ning **aynan nusxasi** (`a`–`d`, `value`, `threshold`, `ref`, …) | mcm-decision.js (P20) |
| 4 | aks holda | `GUM` | `measurement_model`, `kragten_check` | JCGM 100:2008 §5.1 (verified); EURACHEM/CITAC QUAM:2012 Appendix E.2 — Kragten jadvali bilan solishtirish mumkin (verified, P21; usul kaliti emas) |

- **1a — qoidalar tartibidan chetlanish (egasi tasdiqladi, 2026-11-27):** "birinchi mos kelgan qoida" bo'yicha ko'p chiqishli GUM shabloni (MV-01) `GUM` bo'lar edi; vektor modelda natija kovariatsiya matritsasi va qamrov sohasi bilan beriladi (JCGM 102:2011 §6.2, §6.3), shuning uchun `MULTIVARIATE` qaytadi. Shablon qulfi saqlanadi: `alternatives` bo'sh, `settings.dataKind` va `result.mcm` e'tiborga olinmaydi (test: `1a-qoida`).
- **ISO 11352:2025 va ISO 28037:2026** — nashr yillarini egasi rasmiy nusxalar bilan solishtirgan (2026-11-26: ISO 11352:2025 — 2-nashr, 2012 o'rniga; ISO 28037:2026 — 1-nashr, ISO/TS 28037:2010 o'rniga); P23 / P23b da fixture'lar bilan tasdiqlandi (`tests/fixtures/iso11352-2025/`, `iso28037-2026/`, `iso21748-2017/`) — 2.15.0 dan `verified: true`; standart matni repoda yo'q (litsenziyalangan nusxa egasida).
- `verified: false` — manba bilan solishtirilmagan; bunday `ref` "(unverified)" bilan tugaydi. P19 dan bunday havola yo'q (ISO 19036:2019 ham verified).
- `DATA_KINDS` — `settings.dataKind` qiymatlari (`'model'` va noma'lum qiymat — 4-qoida); `ADVISOR_REASONS` — sabab kodlari (i18n: `adv_r_<kod>`).
- **`settings.dataKind` (va interfeysdagi `settings.method`) — faqat interfeys maydonlari:** `evaluate()` ularni o'qimaydi; 9 ta etalon nuqtada natija bit darajasida o'zgarmasligi `tests/engine/method-advisor.test.js` da tekshiriladi.

## 17. Kragten usuli — LPU bilan solishtirish (P21, ENGINE 2.16.0)

`src/engine/kragten.js` — sof modul. **`evaluate()` ni o'zgartirmaydi va uning o'rnini bosmaydi** (egasi qarori R-29): natija — y, u_c, U, k — har doim LPU dan; Kragten — solishtirish uchun ikkinchi hisob.

```js
kragten(spec, result)
→ { y, rows: [{ param, x, u, yShift, d, d2 }], corr: [{ a, b, r, term }], u2, u, ucLpu, relDiff, hasSecondOrder, ref }
| { error, reason?, param?, value? }
```

- `spec` — `evaluate()` ga berilgan o'sha spetsifikatsiya / holat; `result` — uning natijasi. Kirishlar va y mos kelmasa — `kragten_unsupported`, `reason: 'spec_mismatch'`.
- **Kirish darajasida** (QUAM:2012 E.2.2): qator = kirish kattaligi; `x` = `result.inputs[i].mean`, `u` = `result.inputs[i].u` (A va B tur yig'indisi — `evaluate()` ishlatgan qiymat). Manba darajasidagi qatorlar yo'q.
- **Faqat musbat tomonga** (E.2.4): `yShift = f(… xᵢ + u(xᵢ) …)`, `d = yShift − y` (ishorali), `d2 = d²`. `u = 0` bo'lsa `d = 0` (model qayta hisoblanmaydi).
- **Korrelyatsiya** (E.2.7): `result.pairs` dagi har bir nolga teng bo'lmagan kovariatsiya uchun `term = 2·r·d_a·d_b`; `u2 = Σ d2 + Σ term`.
- `u = √u2`; `ucLpu = result.uc`; `relDiff = (u − ucLpu) / ucLpu` (ulush, foizga hisobot qatlami ko'paytiradi; `ucLpu = 0` → `null`). **Oraliq qiymatlar yaxlitlanmaydi.**
- `hasSecondOrder` — LPU byudjetida 2-tartibli had (`budget[].kind === 'second'`, JCGM 100:2008 5.1.2 izohi) borligi; hisobot jadval ostida izoh beradi.
- `ref` — `KRAGTEN_REF` = `'EURACHEM/CITAC QUAM:2012 Appendix E.2'`; farq sababi haqidagi izoh havolasi — `KRAGTEN_NOTE_REF` (E.3.3).

Xatolar (`KRAGTEN_ERRORS`):

| `error` | Qachon | Qo'shimcha maydon |
|---|---|---|
| `kragten_unsupported` | natija yo'q / xatoli, boshqa rejim (regressiya, top-down, maxsus), ko'p chiqishli, oshkormas model, model tahlil qilinmadi, `spec` natijaga mos emas | `reason` — `KRAGTEN_REASONS`: `no_result`, `result_error`, `mode`, `multi_output`, `implicit`, `model`, `spec_mismatch` |
| `kragten_undefined_at_shift` | `xᵢ + u(xᵢ)` da model aniqlanmagan (nolga bo'lish, manfiy sonning ildizi …) | `param` — kirish nomi |
| `negative_variance` | korrelyatsiya hadlari bilan `u2 < 0` (yaxlitlash shovqinidan katta) | `value` |

**Yo'q va qo'shilmaydi (egasi qarorisiz):** xulosa / chegara ("mos", "farq katta"), simmetrik (± u) yoki 2-tartibli variant, ko'p chiqishli va oshkormas model.

**Manba va testlar:** QUAM:2012 Table A1.3 (40-bet), A2.3 (49-bet), A3.3 (57-bet) — `tests/fixtures/quam2012/*.json` (katak havolasi, tolerans — oxirgi ko'rsatilgan xonaning ½ birligi; D-25); `tests/engine/kragten.test.js`. Hisobot / UI: `src/report/sections.js::kragtenView`, `kragtenPrint`; `buildReport(o)` ga ixtiyoriy `o.kragtenSpec(snap, result)` — nuqta holatidan Kragten spetsifikatsiyasini beradi (shablonli hisobda interpreter tayyorlagan holat). **Kragten natijasi hisob hujjatiga (`uc-calc/1`), xeshga va QR ga kirmaydi.**
