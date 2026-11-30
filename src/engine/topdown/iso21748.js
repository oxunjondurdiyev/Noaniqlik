/* ═══════════════════════════════════════════════════════════════
   TOPDOWN/ISO21748.JS — ISO 21748:2017 bo'yicha s_R asosidagi noaniqlik (P23). Sof modul.
   Faqat `standard: 'ISO 21748:2017'` berilganda ishlaydi; maydon yo'q bo'lsa avvalgi yo'l
   (reproducibility.js) o'zgarmagan.
     u²(y) = ŝ_R² + u²(δ̂) + Σ c_i²·u²(x_i)                                  ISO 21748:2017 §10, Formula (14)
     u(δ̂)  = √[(s_R² − (1 − 1/n)·s_r²)/p + u²(μ̂)]                           ISO 21748:2017 §10, Formula (15)
       p — tadqiqotdagi LABORATORIYALAR soni; n — tadqiqotda har bir laboratoriyadagi TAKRORLAR soni.
     Rutinada n_r ta takror o'rtachasi: takrorlanuvchanlik hadi s_r/√n_r, ya'ni
       ŝ_R² = s_L² + s_r²/n_r,  s_L² = s_R² − s_r²                            ISO 21748:2017 11-band, Table 1
     u(δ̂) faqat tadqiqotda bias tuzatmasi qo'llangan bo'lsa (biasCorrected) qo'shiladi; bias e'tiborsiz va
     boshqa omil yo'q bo'lsa u(y) = s_R                                        §10 NOTE 2.
   Maydon nomlari standart belgilari bilan (aralashtirilmaydi): s_r, s_R, p, n, n_r, u_mu, biasCorrected, extras.
   s_R < s_r — xato `invalid_precision` (jimgina 0 ga kesilmaydi).
   Tekshiruv: tests/fixtures/iso21748-2017/ (C.1 — verified; n_r = 2 — formuladan hosila; u(δ̂) — manba misolisiz).
═══════════════════════════════════════════════════════════════ */
import { fail, num, has, stated } from './scale.js';

export const ISO21748_REFS = Object.freeze({
  combined: 'ISO 21748:2017 §10, Formula (14)',
  uDelta: 'ISO 21748:2017 §10, Formula (15)',
  routineMean: 'ISO 21748:2017 11-band, Table 1',
});

/**
 * @param {{s_R:number, s_r?:number, p?:number, n?:number, n_r?:number, u_mu?:number, biasCorrected?:boolean,
 *          extras?:{c:number,u:number,id?:string,name?:string}[], relative?:true, unit?:string}} rep
 * @returns {{sR, sr, sL2, nR, sRHat, uDelta, p, n, uMu, biasCorrected, extras:{id,name,c,uX,u}[], noExample:string[]}}
 *   barcha dispersiya hadlari kontekst shkalasida; natija YAXLITLANMAYDI
 */
export function evaluateIso21748(rep, ctx) {
  const w = 'reproducibility';
  if (!rep || !has(rep.s_R)) fail('topdown_need_reproducibility', `${w}.s_R`);
  const sR = stated(rep, rep.s_R, ctx, `${w}.s_R`);
  const sr = has(rep.s_r) ? stated(rep, rep.s_r, ctx, `${w}.s_r`) : null;
  if (!(sR >= 0) || (sr !== null && !(sr >= 0))) fail('topdown_bad_data', w);
  if (sr !== null && sR < sr) fail('invalid_precision', `s_R = ${sR} < s_r = ${sr}`);
  const nR = has(rep.n_r) ? num(rep.n_r, `${w}.n_r`) : 1;
  if (!Number.isInteger(nR) || nR < 1) fail('topdown_bad_data', `${w}.n_r`);
  const biasCorrected = rep.biasCorrected === true;
  const noExample = [];

  // Ref: ISO 21748:2017 11-band, Table 1 — ŝ_R² = s_L² + s_r²/n_r (n_r = 1 → ŝ_R = s_R, s_r kerak emas)
  let sL2 = null, sRHat = sR;
  if (nR > 1) {
    if (sr === null) fail('topdown_bad_data', `${w}.s_r`);
    sL2 = sR * sR - sr * sr;
    sRHat = Math.sqrt(sL2 + sr * sr / nR);
    noExample.push('n_r');
  } else if (sr !== null) sL2 = sR * sR - sr * sr;

  // Ref: ISO 21748:2017 §10, Formula (15) — u(δ̂) = √[(s_R² − (1 − 1/n)·s_r²)/p + u²(μ̂)]
  let uDelta = null, p = null, n = null, uMu = null;
  if (biasCorrected) {
    if (sr === null || !has(rep.p) || !has(rep.n) || !has(rep.u_mu)) fail('topdown_bad_data', `${w}: s_r, p, n, u_mu`);
    p = num(rep.p, `${w}.p`); n = num(rep.n, `${w}.n`);
    if (!Number.isInteger(p) || p < 1 || !Number.isInteger(n) || n < 1) fail('topdown_bad_data', `${w}.p/n`);
    uMu = stated(rep, rep.u_mu, ctx, `${w}.u_mu`);
    if (!(uMu >= 0)) fail('topdown_bad_data', `${w}.u_mu`);
    // s_R ≥ s_r tekshirilgan → qavs ichi manfiy bo'la olmaydi
    uDelta = Math.sqrt((sR * sR - (1 - 1 / n) * sr * sr) / p + uMu * uMu);
    noExample.push('u_delta');
  }

  // Ref: ISO 21748:2017 §10, Formula (14) — Σ c_i²·u²(x_i): tadqiqot qamramagan omillar (8–9-bandlar)
  const extras = (Array.isArray(rep.extras) ? rep.extras : []).map((e, i) => {
    const we = `${w}.extras[${i}]`;
    if (!e || typeof e !== 'object' || !has(e.c) || !has(e.u)) fail('topdown_bad_data', we);
    const c = num(e.c, `${we}.c`), uX = num(e.u, `${we}.u`);
    if (!(uX >= 0)) fail('topdown_bad_data', `${we}.u`);
    // |c_i|·u(x_i) — blokning e'lon qilingan shkalasida (relative: true yoki unit)
    return { id: e.id || `extra_${i + 1}`, name: e.name || '', c, uX, u: stated(rep, Math.abs(c) * uX, ctx, we) };
  });
  if (extras.length) noExample.push('extras');
  return { sR, sr, sL2, nR, sRHat, uDelta, p, n, uMu, biasCorrected, extras, noExample };
}
