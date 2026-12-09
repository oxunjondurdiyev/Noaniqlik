/* ═══════════════════════════════════════════════════════════════
   TOPDOWN/TRANSITION.JS — o'lchash diapazonini doimiy mutlaq va doimiy nisbiy noaniqlik qismlariga ajratish (P27c).
   Ref: ISO 11352:2025 Annex A (informative). Standart matni repoda yo'q (litsenziyalangan nusxa egasida) — bu yerda
   faqat formula raqamlari; kutilgan sonlar — tests/fixtures/iso11352-2025/A.3.json.
     c_T,p = s_Rw / s_Rw,rel                     A.2.1, Formula (A.1)   ('sd')
     c_T,p ≈ s_R / s_R,rel                       A.2.2, Formula (A.2)   ('pt')
     c_T,p ≈ R̄ / R̄_rel                           A.2.3, Formula (A.3)   ('range')
     c_T   = U / U_rel                           A.4,   Formula (A.7)   ('final')
     s_c = √(s_Rw² + (s_Rw,rel·c)²);  s_c,rel = s_c / c                 Formula (A.4), (A.5)
   Faqat ma'lumot: natija (y, u_c, U) ga ta'sir qilmaydi.
═══════════════════════════════════════════════════════════════ */
import { fail, num, has } from './scale.js';
import { levelUncertainty } from './level.js';

export const TRANSITION_METHODS = Object.freeze(['sd', 'pt', 'range', 'final']);
const REF = Object.freeze({
  sd: 'ISO 11352:2025 A.2.1, Formula (A.1)',
  pt: 'ISO 11352:2025 A.2.2, Formula (A.2)',
  range: 'ISO 11352:2025 A.2.3, Formula (A.3)',
  final: 'ISO 11352:2025 A.4, Formula (A.7)',
});

/**
 * O'tish nuqtasi.
 * @param {{method:'sd'|'pt'|'range'|'final', abs:number|string, rel:number|string, relUnit?:'%'|'1', unit:string}} t
 *   abs — mutlaq kattalik (s, s_R, R̄ yoki U; `unit` birligida); rel — nisbiy kattalik (relUnit: '%' yoki ulush '1').
 * @returns {{method, cT, abs, rel, unit, preliminary:boolean, ref}}  rel — har doim ulush (×1)
 */
export function transitionPoint(t) {
  if (!t || typeof t !== 'object') fail('topdown_bad_spec', 'transition');
  if (!TRANSITION_METHODS.includes(t.method)) fail('topdown_bad_spec', 'transition.method');
  if (!has(t.unit)) fail('topdown_need_scale', 'transition.unit');
  const relUnit = has(t.relUnit) ? String(t.relUnit) : '1';
  if (relUnit !== '%' && relUnit !== '1') fail('topdown_bad_spec', 'transition.relUnit');
  const abs = num(t.abs, 'transition.abs');
  const rel = num(t.rel, 'transition.rel') / (relUnit === '%' ? 100 : 1);
  if (!(abs > 0)) fail('topdown_bad_data', 'transition.abs');
  if (!(rel > 0)) fail('topdown_bad_data', 'transition.rel');
  return { method: t.method, cT: abs / rel, abs, rel, unit: String(t.unit).trim(), preliminary: t.method !== 'final', ref: REF[t.method] };
}

/**
 * Konsentratsiyaga bog'liq standart og'ish — Formula (A.4), (A.5).
 * @param {number} c     konsentratsiya
 * @param {number} sAbs  past konsentratsiyadagi s (c birligida)
 * @param {number} sRel  yuqori konsentratsiyadagi nisbiy s (ulush)
 * @returns {{s:number, sRel:number|null}}
 */
export function concentrationSd(c, sAbs, sRel) {
  // Ref: ISO 11352:2025 Formula (A.4) — QUAM:2012 E.5.2.1 Eq. [1] bilan bir xil shakl (level.js)
  const s = levelUncertainty(c, sAbs, sRel);
  // Ref: ISO 11352:2025 Formula (A.5)
  return { s, sRel: c !== 0 ? s / Math.abs(c) : null };
}
