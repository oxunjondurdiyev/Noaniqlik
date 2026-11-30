/* ═══════════════════════════════════════════════════════════════
   REGRESSION/GDR.JS — to'g'ri chiziq y = a + b·θ, x va y ikkalasida ham noaniqlik (kovariatsiyasiz):
   og'irlikli ortogonal masofa regressiyasi va GUM ga mos kovariatsiya (P23b). Sof modul.
   Ref: ISO 28037:2026 §7.1.3, §7.2.1 (baho), Annex F (kovariatsiya); JCGM 102:2011 §6.3 (oshkormas ko'p chiqishli model).
   Standart matni repoda yo'q (litsenziya) — algoritm egasi ko'chirgan qadamlar bo'yicha; tekshiruv: misol E.3.2
   (tests/fixtures/iso28037-2026/E.3.2.json — a, b, u(a), u(b), u(a, b), r(a, b), χ² barcha ko'rsatilgan xonalarda).

   Baho (har iteratsiyada):
     t_i  = 1/(u²(y_i) + b²·u²(x_i));
     x*_i = [x_i·u²(y_i) + (y_i − a)·b·u²(x_i)]·t_i          — tuzatilgan x;
     z_i  = y_i − a − b·x_i                                    — KUZATILGAN x_i bilan (x*_i bilan emas);
     f_i = √t_i, g_i = f_i·x*_i, h_i = f_i·z_i;  f_i·δa + g_i·δb = h_i — oddiy eng kichik kvadratlar; a += δa, b += δb.
   χ²_obs = Σ[(x_i − x*_i)²/u²(x_i) + (y_i − a − b·x*_i)²/u²(y_i)],  ν = m − 2.

   Kovariatsiya: chiqishlar q = (x*_1…x*_m, a, b), kirishlar p = (x_1…x_m, y_1…y_m), d_i = x_i − x*_i, e_i = y_i − a − b·x*_i:
     h_1 = Σ e_i/u²(y_i) = 0;  h_2 = Σ x*_i·e_i/u²(y_i) = 0;  h_{2+i} = d_i/u²(x_i) + b·e_i/u²(y_i) = 0;
     C_q = ∂h/∂q, C_p = ∂h/∂p (analitik);  C_q·Z = C_p;  V_q = Z·V_p·Zᵀ, V_p = diag(u²(x), u²(y));
     u²(a), u²(b), u(a, b) — V_q ning oxirgi 2 × 2 bloki.
   u(x_i) = 0 bo'lgan nuqtada h_{2+i} tenglamasi u²(x_i) ga ko'paytirilgan shaklda olinadi (d_i + b·e_i·u²(x_i)/u²(y_i) = 0) —
   yechim o'zgarmaydi (qatorni masshtablash Z ga ta'sir qilmaydi). u(y_i) > 0 hamma nuqtada shart.
   Chiziqli algebra — mavjud LU yechuvchi (multivariate/implicit.js::luSolve) va norm1; yangi yechuvchi yozilmagan.
═══════════════════════════════════════════════════════════════ */
import { leastSquares } from './linalg.js';
import { luSolve } from '../multivariate/implicit.js';
import { norm1 } from '../multivariate/linalg.js';

/** Iteratsiya chegarasi (yaqinlashish chiziqli — ISO 28037:2026 §7.2.1). */
export const GDR_MAX_ITER = 1000;
/** Yaqinlashish mezoni: |δa| ≤ tol·max(|a|, u_a-masshtab) va |δb| ≤ tol·|b| (nisbiy). */
export const GDR_TOL = 1e-14;
/** Ref: ISO 28037:2026 §9.2.1.2 (tavsiya): shartlanish soni shu chegaradan katta bo'lsa — ogohlantirish `ill_conditioned`. */
export const GDR_COND_LIMIT = 1e8;

/**
 * @param {number[]} theta  x_i − x_ref
 * @param {number[]} y
 * @param {number[]} ux  u(x_i) ≥ 0
 * @param {number[]} uy  u(y_i) > 0
 * @returns {{p, cov0, fitted, residuals, weighted, chi2, iterations, adjusted, cond, m}|{error, detail?}}
 */
export function fitGdr(theta, y, ux, uy) {
  const m = theta.length;
  const vx = ux.map(v => v * v), vy = uy.map(v => v * v);
  const badY = vy.findIndex(v => !(v > 0) || !isFinite(v));
  if (badY >= 0) return { error: 'regression_zero_u', detail: String(badY + 1) };

  // Boshlang'ich a, b — x-noaniqliklarini e'tiborsiz qoldirib WLS (§7.2.1)
  const ls0 = leastSquares(theta.map((t, i) => [1 / uy[i], t / uy[i]]), y.map((v, i) => v / uy[i]));
  if (ls0.singular) return { error: 'regression_x_degenerate' };
  let [a, b] = ls0.p;
  const xs = new Array(m);
  let iterations = 0, converged = false;
  for (let it = 0; it < GDR_MAX_ITER; it++) {
    iterations = it + 1;
    const A = [], rhs = [];
    for (let i = 0; i < m; i++) {
      const t = 1 / (vy[i] + b * b * vx[i]);
      xs[i] = (theta[i] * vy[i] + (y[i] - a) * b * vx[i]) * t;
      const f = Math.sqrt(t);
      A.push([f, f * xs[i]]);
      rhs.push(f * (y[i] - a - b * theta[i]));
    }
    const ls = leastSquares(A, rhs);
    if (ls.singular || !isFinite(ls.p[0]) || !isFinite(ls.p[1])) return { error: 'regression_x_degenerate' };
    a += ls.p[0]; b += ls.p[1];
    const scaleA = Math.max(Math.abs(a), Math.abs(b) * Math.max(...theta.map(Math.abs)), 1e-300);
    if (Math.abs(ls.p[0]) <= GDR_TOL * scaleA && Math.abs(ls.p[1]) <= GDR_TOL * Math.max(Math.abs(b), 1e-300)) { converged = true; break; }
  }
  if (!converged) return { error: 'regression_no_convergence', detail: String(GDR_MAX_ITER) };

  // Yakuniy a, b bilan tuzatilgan nuqtalar va χ²
  let chi2 = 0;
  const weighted = new Array(m), d = new Array(m), e = new Array(m);
  for (let i = 0; i < m; i++) {
    const t = 1 / (vy[i] + b * b * vx[i]);
    xs[i] = (theta[i] * vy[i] + (y[i] - a) * b * vx[i]) * t;
    d[i] = theta[i] - xs[i]; e[i] = y[i] - a - b * xs[i];
    chi2 += (vx[i] > 0 ? d[i] * d[i] / vx[i] : 0) + e[i] * e[i] / vy[i];
    weighted[i] = (y[i] - a - b * theta[i]) * Math.sqrt(t);      // Σ weighted² = χ² (bir xil yig'indi)
  }

  // ── Kovariatsiya (Annex F; JCGM 102:2011 §6.3): C_q·Z = C_p, V_q = Z·V_p·Zᵀ ──
  const n = m + 2, ia = m, ib = m + 1;
  const Cq = Array.from({ length: n }, () => new Array(n).fill(0));
  const Cp = Array.from({ length: n }, () => new Array(2 * m).fill(0));
  for (let i = 0; i < m; i++) {
    const wy = 1 / vy[i];
    // h_1 = Σ e_i·wy_i
    Cq[0][i] = -b * wy; Cq[0][ia] -= wy; Cq[0][ib] -= xs[i] * wy;
    Cp[0][m + i] = wy;
    // h_2 = Σ x*_i·e_i·wy_i
    Cq[1][i] = (e[i] - b * xs[i]) * wy; Cq[1][ia] -= xs[i] * wy; Cq[1][ib] -= xs[i] * xs[i] * wy;
    Cp[1][m + i] = xs[i] * wy;
    // h_{2+i} = d_i·wx_i + b·e_i·wy_i  (u(x_i) = 0 → u²(x_i) ga ko'paytirilgan shakl)
    const sx = vx[i] > 0 ? 1 / vx[i] : 1, sy = vx[i] > 0 ? wy : vx[i] * wy;
    const r = 2 + i;
    Cq[r][i] = -sx - b * b * sy; Cq[r][ia] = -b * sy; Cq[r][ib] = (e[i] - b * xs[i]) * sy;
    Cp[r][i] = sx; Cp[r][m + i] = b * sy;
  }
  const Z = luSolve(Cq, Cp);
  if (!Z) return { error: 'regression_x_degenerate', detail: 'C_q' };
  const cov = (r, c) => { let s = 0; for (let j = 0; j < m; j++) s += Z[r][j] * Z[c][j] * vx[j] + Z[r][m + j] * Z[c][m + j] * vy[j]; return s; };
  const va = cov(ia, ia), vb = cov(ib, ib), cab = cov(ia, ib);
  // Shartlanish soni (1-norma): cond₁(C_q) = ‖C_q‖₁·‖C_q⁻¹‖₁
  const inv = luSolve(Cq, Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
  const cond = inv ? norm1(Cq) * norm1(inv) : Infinity;

  const fitted = theta.map(t => a + b * t);
  const residuals = y.map((v, i) => v - fitted[i]);
  return { p: [a, b], cov0: [[va, cab], [cab, vb]], fitted, residuals, weighted, chi2, iterations, adjusted: xs.slice(), cond, m };
}
