/* ═══════════════════════════════════════════════════════════════
   REGRESSION/LINK.JS — kalibrlash to'g'ri chizig'idan olingan x₀ ni GUM modeliga kirish kattaligi sifatida uzatish (P27a). Sof modul.
   1. x0Link(result) — regressiya natijasidagi TESKARI baholashdan (result.evaluation, mode 'inverse'; ISO 28037:2026 §10.2)
      GUM kirishiga beriladigan sonlar: x₀, u(x₀), ν va egri chiziq parametrlari (a, b, u²(a), u²(b), u(a, b)). Sonlar
      result.evaluation dan AYNAN olinadi — qayta hisoblanmaydi va yaxlitlanmaydi. To'g'ri baholash ('forward') dan olinmaydi.
   2. x0Covariance(l1, l2) — BITTA egri chiziqdan olingan ikki x₀ ning kovariatsiyasi va korrelyatsiya koeffitsiyenti.
        x₀ᵢ = x_ref + (y₀ᵢ − a)/b,  θᵢ = (y₀ᵢ − a)/b;   ∂x₀ᵢ/∂a = −1/b,  ∂x₀ᵢ/∂b = −θᵢ/b,  ∂x₀ᵢ/∂y₀ᵢ = 1/b
        (ISO 28037:2026 §10.2, Formula (10) dagi sezgirlik koeffitsiyentlari; x_ref = 0 da θᵢ = x₀ᵢ).
        y₀₁ va y₀₂ — MUSTAQIL o'lchashlar deb olinadi, shuning uchun umumiy hissa faqat a va b orqali:
        u(x₀₁, x₀₂) = [u²(a) + θ₁θ₂·u²(b) + (θ₁ + θ₂)·u(a, b)] / b²      — JCGM 100:2008 §5.2.2 Eq. (13), F.1.2.3 Eq. (F.2)
        r(x₀₁, x₀₂) = u(x₀₁, x₀₂) / (u(x₀₁)·u(x₀₂))                      — JCGM 100:2008 §5.2.2 Eq. (14)
      MANBA MISOLI YO'Q — loyiha hosilasi (egasi qarori Q-27b, 2026-12-08): natijada `unverified: true`; hisobot va
      interfeysda "(unverified — loyiha hosilasi)" belgisi bilan. Testda: mustaqil qo'lda hisob va Monte-Karlo tekshiruvi.
      u(y₀) qoldiq s_{y/x} dan olingan holatda (OLS) ikkala y₀ bitta s bahosidan foydalanadi — bu ularning XATOLARINI
      korrelyatsiyalamaydi (o'qishlar mustaqil), shuning uchun formulaga qo'shimcha had kirmaydi.
      P27b: natija JIMGINA TUZATILMAYDI (loyiha qoidasi — kovariatsiya matritsasi "ta'mirlanmaydi"):
        • u(x₀₁) = 0 yoki u(x₀₂) = 0 → xato `x0_link_zero_u` (r aniqlanmagan — Eq. (14) da nolga bo'lish; avval r = 0 qaytarilar edi);
        • |r| > 1 + X0_R_EPS → xato `invalid_covariance` (−1 ≤ r ≤ +1 — JCGM 100:2008 §5.2.2 Eq. (14), C.3.6). Matematik jihatdan
          |u(x₀₁, x₀₂)| ≤ u(x₀₁)·u(x₀₂) (umumiy hissa har bir u²(x₀ᵢ) ning bir qismi — Koshi–Bunyakovskiy), shuning uchun
          |r| > 1 faqat saqlangan nusxadagi u(x₀) egri chiziq parametrlariga mos kelmasa chiqadi (nusxa buzilgan / qo'lda o'zgartirilgan).
          1 < |r| ≤ 1 + X0_R_EPS — Float64 yaxlitlash xatosi deb qabul qilinadi; r QIRQILMAYDI, aynan qaytariladi.
   Hech narsa yaxlitlanmaydi.
═══════════════════════════════════════════════════════════════ */

export const X0_LINK_REF = 'ISO 28037:2026 §10.2, Formula (9)–(10)';
export const X0_COVARIANCE_REF = 'JCGM 100:2008 §5.2.2 Eq. (13)–(14), F.1.2.3; ISO 28037:2026 §10.2 Formula (10) — loyiha hosilasi (unverified)';
export const X0_LINK_ERRORS = Object.freeze(['x0_link_not_regression', 'x0_link_no_evaluation', 'x0_link_not_inverse', 'x0_link_error', 'x0_link_degree', 'x0_link_bad_fit', 'x0_different_curve', 'x0_link_zero_u', 'invalid_covariance']);
/**
 * |r| ≤ 1 tekshiruvidagi yaxlitlash zaxirasi (P27b). r = cov/(u₁·u₂): bir necha ko'paytirish, bo'lish va ildiz — nisbiy xato
 * bir necha ulp (≈ 10⁻¹⁵). 10⁻¹² — undan ~10³ marta katta (yolg'on rad etish bo'lmaydi), lekin evaluate.js dagi umumiy
 * `bad_correlation` zaxirasidan (10⁻⁹) qat'iyroq: bu yerda r o'lchangan emas, bitta formuladan hisoblangan. Loyiha tanlovi.
 */
export const X0_R_EPS = 1e-12;

const fin = v => typeof v === 'number' && Number.isFinite(v);

/**
 * Regressiya natijasi → GUM kirishi uchun sonlar.
 * @param {object} result  evaluate({ format: 'uc-regression/1', …, evaluation: { mode: 'inverse', … } }) natijasi
 * @returns {{mode:'inverse', x0:number, u:number, nu:number, nuBasis:string, y0:number, uy0:number, p:number, method:string,
 *            uncertaintyMethod:string, unit:string, extrapolated:boolean, fit:{a:number,b:number,va:number,vb:number,cab:number,xRef:number}}
 *           | {error:string, detail?:string}}
 */
export function x0Link(result) {
  if (!result || result.mode !== 'REGRESSION' || result.error) return { error: 'x0_link_not_regression' };
  const ev = result.evaluation;
  if (!ev || typeof ev !== 'object') return { error: 'x0_link_no_evaluation' };
  if (ev.mode !== 'inverse') return { error: 'x0_link_not_inverse' };
  if (ev.error) return { error: 'x0_link_error', detail: String(ev.error) };
  if (result.degree !== 1) return { error: 'x0_link_degree' };
  const P = result.params || [], C = result.covariance || [];
  const a = P[0] && P[0].value, b = P[1] && P[1].value;
  const va = C[0] && C[0][0], vb = C[1] && C[1][1], cab = C[0] && C[0][1];
  if (![a, b, va, vb, cab, ev.x0, ev.u, ev.y0].every(fin) || b === 0 || !(ev.u >= 0)) return { error: 'x0_link_bad_fit' };
  return {
    mode: 'inverse', x0: ev.x0, u: ev.u, nu: ev.nu, nuBasis: ev.nuBasis, y0: ev.y0, uy0: ev.uy0, p: ev.p,
    method: String(result.method || ''), uncertaintyMethod: String(result.uncertaintyMethod || ''),
    unit: String((result.units || {}).x || ''), extrapolated: !!ev.extrapolated,
    fit: { a, b, va, vb, cab, xRef: fin(result.xRef) ? result.xRef : 0 },
  };
}

const sameFit = (f, g) => ['a', 'b', 'va', 'vb', 'cab', 'xRef'].every(k => f[k] === g[k]);

/**
 * Bitta egri chiziqdan olingan ikki x₀ ning kovariatsiyasi (loyiha hosilasi — unverified).
 * @param {{y0:number, u:number, fit:object}} l1  x0Link() natijasi (yoki uning hisobda saqlangan nusxasi)
 * @param {{y0:number, u:number, fit:object}} l2
 * @returns {{cov:number, r:number, ref:string, unverified:true} | {error:string, detail?:string, value?:number}}
 */
export function x0Covariance(l1, l2) {
  const f = l1 && l1.fit, g = l2 && l2.fit;
  if (!f || !g || ![f.a, f.b, f.va, f.vb, f.cab, l1.y0, l2.y0, l1.u, l2.u].every(fin) || f.b === 0) return { error: 'x0_link_bad_fit' };
  if (!sameFit(f, g)) return { error: 'x0_different_curve' };
  const t1 = (l1.y0 - f.a) / f.b, t2 = (l2.y0 - f.a) / f.b;
  // Ref: JCGM 100:2008 §5.2.2 Eq. (13), F.1.2.3 Eq. (F.2) — umumiy kirishlar (a, b) orqali kovariatsiya; y₀ lar mustaqil
  const cov = (f.va + t1 * t2 * f.vb + (t1 + t2) * f.cab) / (f.b * f.b);
  // Ref: JCGM 100:2008 §5.2.2 Eq. (14) — r = u(x_i, x_j)/(u(x_i)·u(x_j)); u = 0 da aniqlanmagan (r = 0 deb OLINMAYDI)
  if (!(l1.u > 0 && l2.u > 0)) return { error: 'x0_link_zero_u', detail: !(l1.u > 0) ? '1' : '2' };
  const r = cov / (l1.u * l2.u);
  // Ref: JCGM 100:2008 §5.2.2 Eq. (14), C.3.6 — −1 ≤ r ≤ +1; buzilgan qiymat jimgina kesilmaydi
  if (!(Math.abs(r) <= 1 + X0_R_EPS)) return { error: 'invalid_covariance', detail: 'r', value: r };
  return { cov, r, ref: X0_COVARIANCE_REF, unverified: true };
}
