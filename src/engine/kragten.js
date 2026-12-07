/* ═══════════════════════════════════════════════════════════════
   KRAGTEN.JS — Kragten usuli (jadval usuli): LPU bilan SOLISHTIRISH ko'rinishi (P21).
   Egasi qarori (docs/RISKS.md R-29, 2026-11-20): Kragten LPU o'rnini BOSMAYDI — y, u_c, U, k avvalgidek evaluate()
   dan; bu modul faqat qo'shimcha sonli tekshiruv beradi. evaluate() ni chaqirmaydi va uning natijasini o'zgartirmaydi
   (lintMcm kabi — UI va hisobot qatlamidan alohida chaqiriladi). Natija YAXLITLANMAYDI (yaxlitlash — hisobot qatlamida).

   Siljish KIRISH KATTALIGI darajasida (egasi qarori 2026-12-03): har x_i uning yig'indi standart noaniqligi u(x_i) ga
   (A tur va shu kirishning barcha B tur manbalari birga — evaluate() ishlatgan aynan o'sha qiymat, result.inputs[].u)
   siljitiladi. Faqat musbat yo'nalish (manbada shunday); simmetrik (±u), 2-tartibli va manba darajasidagi variant YO'Q.
   Hukm chiqarilmaydi va son chegara qo'shilmaydi (relDiff — faqat ko'rsatish uchun).
═══════════════════════════════════════════════════════════════ */
import { normalize } from './spec.js';
import { prepareModel } from './evaluate.js';
import { isMultiOutput, MULTIVARIATE_MODE } from './multivariate/lpu.js';
import { isImplicit } from './multivariate/implicit.js';

export const KRAGTEN_REF = 'EURACHEM/CITAC QUAM:2012 Appendix E.2';
/** Kragten, GUM va MCS natijalari orasidagi farq haqidagi izoh manbasi (faqat izoh matnida, sonsiz) */
export const KRAGTEN_NOTE_REF = 'EURACHEM/CITAC QUAM:2012 E.3.3';
export const KRAGTEN_ERRORS = Object.freeze(['kragten_unsupported', 'kragten_undefined_at_shift', 'negative_variance']);
/** `kragten_unsupported` sabablari (reason) */
export const KRAGTEN_REASONS = Object.freeze(['no_result', 'result_error', 'mode', 'multi_output', 'implicit', 'model', 'spec_mismatch']);

// spec va result bir-biriga tegishli ekanini tekshirish: f(x̄) = result.y (bir xil dvigatelda bit darajasida teng;
// boshqa versiyada saqlangan natija uchun yaxlitlash xatosi darajasidagi farqqa ruxsat). Metrologik chegara emas.
const SAME_Y_REL = 1e-9;

const unsupported = reason => ({ error: 'kragten_unsupported', reason });

/**
 * Kragten jadvali.
 * @param {object} spec    evaluate() qabul qiladigan o'sha spetsifikatsiya (bitta oshkor chiqish; 'uc-model/1',
 *                         'calc-state/v2' yoki calc-state obyekti)
 * @param {object} result  evaluate(spec) natijasi (kirishlar, u(x_i), byudjet, korrelyatsiya juftliklari)
 * @returns {{ y:number, rows:{param:string, x:number, u:number, yShift:number, d:number, d2:number}[],
 *            corr:{a:string, b:string, r:number, term:number}[], u2:number, u:number, ucLpu:number,
 *            relDiff:number|null, hasSecondOrder:boolean, ref:string }
 *          | { error:string, reason?:string, detail?:string, value?:number }}
 */
export function kragten(spec, result) {
  if (!result || typeof result !== 'object') return unsupported('no_result');
  if (result.error) return unsupported('result_error');
  // Regressiya, top-down, maxsus rejimlar, PT / validatsiya — o'z formatiga ega (natijada `format`); vektor natija — `mode`
  if (result.format || (spec && spec.format && spec.format !== 'uc-model/1' && spec.format !== 'calc-state/v2')) return unsupported('mode');
  if (result.mode === MULTIVARIATE_MODE || Array.isArray(result.results)) return unsupported('multi_output');
  if (result.implicit) return unsupported('implicit');
  const norm = normalize(spec);
  if (norm.error) return unsupported('model');
  const state = norm.state;
  if (isImplicit(state)) return unsupported('implicit');
  if (isMultiOutput(state)) return unsupported('multi_output');
  if (!Array.isArray(result.inputs) || !Array.isArray(result.budget) || !Array.isArray(result.pairs)) return unsupported('no_result');

  const mdl = prepareModel(state);
  if (mdl.error) return unsupported('model');
  const f = mdl.f;
  const params = state.params || [];
  const inputs = result.inputs;
  if (inputs.length !== params.length || inputs.some((inp, i) => inp.name !== params[i])) return unsupported('spec_mismatch');

  const x = {};
  inputs.forEach(inp => { x[inp.name] = inp.mean; });
  const y = f(x);
  if (!isFinite(y) || !(Math.abs(y - result.y) <= SAME_Y_REL * Math.max(Math.abs(y), Math.abs(result.y)))) return unsupported('spec_mismatch');

  // Ref: EURACHEM/CITAC QUAM:2012 E.2.2, E.2.4 ii)–iii): u(y, x_i) = f(…, x_i + u(x_i), …) − f(x) — belgili farq (NOTE)
  const rows = [];
  for (const inp of inputs) {
    const u = inp.u;
    const yShift = u === 0 ? y : f({ ...x, [inp.name]: inp.mean + u });
    if (!isFinite(yShift)) return { error: 'kragten_undefined_at_shift', detail: inp.name };
    const d = yShift - y;
    rows.push({ param: inp.name, x: inp.mean, u, yShift, d, d2: d * d });
  }
  const dOf = name => rows.find(r => r.param === name).d;

  // Ref: QUAM:2012 E.2.7 — korrelyatsiyalangan juftlik uchun qo'shimcha had 2·r(a, b)·u(y, a)·u(y, b);
  // r — evaluate() ishlatgan aynan o'sha qiymat (result.pairs[].r), bu yerda qayta hisoblanmaydi
  const corr = result.pairs.filter(p => p.cov !== 0).map(p => ({ a: p.a, b: p.b, r: p.r, term: 2 * p.r * dOf(p.a) * dOf(p.b) }));

  // Ref: QUAM:2012 E.2.4 iv): u(y)² = Σ u(y, x_i)² (+ E.2.7 hadlari)
  const sumSq = rows.reduce((s, r) => s + r.d2, 0);
  const corrSum = corr.reduce((s, c) => s + c.term, 0);
  const u2raw = sumSq + corrSum;
  // Manfiy dispersiya — xato, jimgina 0 ga kesilmaydi (evaluate() dagi bilan bir xil shart: faqat suzuvchi nuqta
  // yaxlitlash xatosi darajasidagi manfiy qiymat 0 deb olinadi — Ref: JCGM 100:2008 C.3.6)
  if (u2raw < -1e-12 * (sumSq + Math.abs(corrSum))) return { error: 'negative_variance', value: u2raw };
  const u2 = Math.max(0, u2raw);
  const u = Math.sqrt(u2);

  const ucLpu = result.uc;
  return {
    y, rows, corr, u2, u, ucLpu,
    relDiff: ucLpu > 0 ? (u - ucLpu) / ucLpu : null,
    // LPU u_c ga 2-tartibli hadlar kiritilganmi (JCGM 100:2008 §5.1.2 izohi) — Kragten 1-tartibli sonli yaqinlashuv
    hasSecondOrder: result.budget.some(b => b.kind === 'second'),
    ref: KRAGTEN_REF,
  };
}
