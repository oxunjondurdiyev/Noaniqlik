/* ═══════════════════════════════════════════════════════════════
   REGRESSION/EVALUATION.JS — kalibrlash to'g'ri chizig'i bo'yicha bitta natija: x₀ ± U yoki y₀ ± U (P23b). Sof modul.
     Teskari baholash (y₀ → x₀):  x₀ = (y₀ − a)/b                                   ISO 28037:2026 §10.2, Formula (9)–(10)
       u²(x₀) = c(a)²u²(a) + c(b)²u²(b) + 2c(a)c(b)u(a, b) + c(y)²u²(y₀),
       c(a) = −1/b,  c(b) = −(y₀ − a)/b²,  c(y) = 1/b.
     To'g'ri baholash (x₀ → y₀):  y₀ = a + b·x₀                                     ISO 28037:2026 §10.3, Formula (10)–(11)
       u²(y₀) = u²(a) + x₀²u²(b) + 2x₀u(a, b) + b²u²(x₀).
     u(a, b) HAR DOIM kiradi — kovariatsiyani tashlab ketish imkoniyati yo'q.
     OLS (u(y_i) berilmagan, s_{y/x} qoldiqlardan): u(y₀) = s_{y/x}/√p — QUAM:2012 E.4 Eq. (E3.5) bilan aynan bir xil.
   x₀ va u(x₀) mavjud inversePredict / predict funksiyalaridan olinadi (bit darajasida o'sha qiymat) — bu modul
   byudjetni (hissalar ulushi), k / ν qoidasini va ogohlantirishlarni qo'shadi.
   k va ν — YAGONA qoida (egasi qarori 2026-11-29): karta predict.js dagi inversePredict / predict qaytargan ν, k, U ni
   AYNAN ishlatadi (jadval bilan bir xil). Welch–Satterthwaite, guruhlab (JCGM 100:2008 G.4.1): regressiya bloki — bitta
   komponent (ν_reg = N − 2 aposterior asosda, ∞ aprior asosda); u(y₀) = s_{y/x}/√p — o'sha blok bilan bitta dispersiya
   bahosi (ν = N − 2); mustaqil u(y₀) — ν = p − 1 yoki ∞; u(x₀) — ∞. k = t_P(⌊ν_eff⌋); hammasi ∞ → normal kvantil (k = 2).
   Faqat to'g'ri chiziq (degree = 1); polinomda — mavjud predict / inverse jadvallari.
   θ = x − x_ref: a — θ = 0 dagi qiymat; formulalar θ₀ bilan yoziladi. Natija YAXLITLANMAYDI.
═══════════════════════════════════════════════════════════════ */
import { predict, inversePredict, nuOfY0 } from './predict.js';

export const EVALUATION_MODES = Object.freeze(['inverse', 'forward']);
export const EVALUATION_REFS = Object.freeze({
  inverse: 'ISO 28037:2026 §10.2, Formula (9)–(10)',
  forward: 'ISO 28037:2026 §10.3, Formula (10)–(11)',
});
export const EVALUATION_ERRORS = Object.freeze(['evaluation_bad_mode', 'evaluation_degree', 'b_zero']);

const blank = v => v === undefined || v === null || v === '';

/**
 * @param {object} fit   { p, cov, degree, xRef, nu, s2, basis, unweighted, commonUy, xRange, yRange, m }
 * @param {{mode:'inverse'|'forward', y0?:number|number[], uy0?:number, p?:number, x0?:number, ux0?:number}} ev
 * @param {{P?:number, nuRule?:string}} [opt]
 * @returns {object} { mode, ref, value, u, nu, nuBasis, k, U, P, budget[], extrapolated, … } yoki { mode, error, detail? }
 */
export function evaluateAt(fit, ev, opt = {}) {
  const mode = ev && ev.mode;
  if (!EVALUATION_MODES.includes(mode)) return { mode: mode === undefined ? null : mode, error: 'evaluation_bad_mode' };
  const out = { mode, ref: EVALUATION_REFS[mode] };
  if (fit.degree !== 1) return { ...out, error: 'evaluation_degree' };
  const [a, b] = fit.p;
  const va = fit.cov[0][0], vb = fit.cov[1][1], cab = fit.cov[0][1];
  let res, budget, extrapolated, other;

  if (mode === 'inverse') {
    // Ref: ISO 28037:2026 §10.2 NOTE 3 — b = 0 da teskari baholash bajarilmaydi
    if (!(b !== 0) || !isFinite(b)) return { ...out, error: 'b_zero' };
    res = inversePredict(fit, { y0: ev.y0, uy0: ev.uy0, p: ev.p }, opt);
    if (res.error) return { ...out, y0: res.y0, p: res.p, error: res.error, detail: res.detail };
    const y0 = res.y0, uy0 = res.uy0;
    // Ref: ISO 28037:2026 §10.2, Formula (10) — sezgirlik koeffitsiyentlari
    const ca = -1 / b, cb = -(y0 - a) / (b * b), cy = 1 / b;
    budget = [
      { id: 'a', c: ca, u: Math.sqrt(Math.max(va, 0)), term: ca * ca * va },
      { id: 'b', c: cb, u: Math.sqrt(Math.max(vb, 0)), term: cb * cb * vb },
      { id: 'cov', c: null, u: null, term: 2 * ca * cb * cab },
      { id: 'y0', c: cy, u: uy0, term: cy * cy * uy0 * uy0 },
    ];
    extrapolated = y0 < fit.yRange[0] || y0 > fit.yRange[1];
    other = res.uy0Source === 'residual' ? null : { id: 'y0', u2: cy * cy * uy0 * uy0, nu: nuOfY0(ev, res.p) };
    Object.assign(out, { y0, uy0, uy0Source: res.uy0Source, p: res.p, x0: res.x0, value: res.x0, u: res.u });
  } else {
    if (blank(ev.x0) || !isFinite(Number(ev.x0))) return { ...out, error: 'regression_bad_data', detail: 'x0' };
    const x0 = Number(ev.x0);
    res = predict(fit, x0, blank(ev.ux0) ? opt : { ...opt, ux: Number(ev.ux0) });
    if (res.error) return { ...out, x0, error: res.error, detail: res.detail };
    const ux0 = blank(ev.ux0) ? 0 : Number(ev.ux0), th = x0 - fit.xRef;
    // Ref: ISO 28037:2026 §10.3, Formula (11): c(a) = 1, c(b) = x₀, c(x) = b
    budget = [
      { id: 'a', c: 1, u: Math.sqrt(Math.max(va, 0)), term: va },
      { id: 'b', c: th, u: Math.sqrt(Math.max(vb, 0)), term: th * th * vb },
      { id: 'cov', c: null, u: null, term: 2 * th * cab },
      { id: 'x0', c: b, u: ux0, term: b * b * ux0 * ux0 },
    ];
    extrapolated = res.extrapolated;
    other = ux0 > 0 ? { id: 'x0', u2: b * b * ux0 * ux0, nu: Infinity } : null;
    Object.assign(out, { x0, ux0, y0: res.y, value: res.y, u: res.u });
  }
  const total = budget.reduce((s, r) => s + r.term, 0);
  for (const r of budget) r.share = total > 0 ? 100 * r.term / total : 0;
  // ν komponentlari (hisobot uchun): regressiya bloki (+ s_{y/x} dan olingan y₀) va mustaqil komponent
  const regU2 = out.u * out.u - (other ? other.u2 : 0);
  const nuComponents = [{ id: 'regression', u2: regU2, nu: fit.nu }, ...(other ? [other] : [])];
  const nuBasis = !isFinite(res.nu) ? 'infinite' : (other ? 'welch' : 'regression_df');
  return { ...out, nu: res.nu, nuBasis, nuComponents, k: res.k, U: res.U, P: Number(opt.P) || 0.9545, budget, extrapolated };
}
