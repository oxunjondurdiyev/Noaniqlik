/* ═══════════════════════════════════════════════════════════════
   REGRESSION/GGMR.JS — to'g'ri chiziq y = a + b·θ, x va y da noaniqlik VA kovariatsiya (to'liq V):
   umumlashgan Gauss–Markov regressiyasi (GGMR). Sof modul.
   Ref: ISO 28037:2026 §9.1.3 Formula (8) (maqsad funksiya), §9.2.1.1 a)–k) (baho, Cholesky orqali),
        §9.2.1.2 a)–e) (GUM ga mos kovariatsiya: V_θ = (JᵀJ + K)⁻¹·JᵀJ·(JᵀJ + K)⁻¹), §9.3 (χ²_obs = Σ f̃ᵢ², ν = m − 2).
   Standart matni repoda yo'q (litsenziya); tekshiruv — misol E.5.2 (tests/fixtures/iso28037-2026/E.5.2.json).

   V = diag(V_x, V_y) (2m × 2m, §9.1.1 — x va y orasida kovariatsiya yo'q), V = L·Lᵀ.
   t = (x*_1…x*_m, a, b);  f = (x − x*; y − a·1 − b·x*);  J = [−I, 0, 0; −b·I, −1, −x*]  (§9.2.1.1 b)).
   Har iteratsiyada: L·f̃ = f, L·J̃ = J; g = J̃ᵀf̃, H = J̃ᵀJ̃; H·δt = −g; t := t + δt.
   Kovariatsiya: Lᵀ·z = f̃ (yakuniy), δq = z_{m+1…2m}, K[i][b] = K[b][i] = −δq_i.
   Annex F (sonli barqaror muqobil) — QILINMAGAN: shartlanish soni (1-norma) > GDR_COND_LIMIT bo'lsa natija
   qaytariladi va chaqiruvchi `ill_conditioned` ogohlantirishini beradi (§9.2.1.2 tavsiyasi).
   Chiziqli algebra — mavjud funksiyalar (cholesky, forwardSolve, luSolve, norm1); yangi yechuvchi yozilmagan.
═══════════════════════════════════════════════════════════════ */
import { cholesky, forwardSolve, leastSquares } from './linalg.js';
import { luSolve } from '../multivariate/implicit.js';
import { norm1 } from '../multivariate/linalg.js';
import { GDR_MAX_ITER, GDR_TOL } from './gdr.js';

/** Lᵀ·z = b (L — quyi uchburchak) */
function backSolveT(L, b) {
  const n = L.length, z = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let k = i + 1; k < n; k++) s -= L[k][i] * z[k];
    z[i] = s / L[i][i];
  }
  return z;
}

/**
 * @param {number[]} theta  x_i − x_ref
 * @param {number[]} y
 * @param {number[][]} Vx  m × m (u²(x_i), u(x_i, x_j))
 * @param {number[][]} Vy  m × m (u²(y_i), u(y_i, y_j))
 * @returns {{p, cov0, fitted, residuals, weighted, chi2, iterations, adjusted, cond, m}|{error, detail?}}
 */
export function fitGgmr(theta, y, Vx, Vy) {
  const m = theta.length, n2 = 2 * m, n = m + 2, ia = m, ib = m + 1;
  const V = Array.from({ length: n2 }, (_, i) => Array.from({ length: n2 }, (_, j) => {
    if (i < m && j < m) return Vx[i][j];
    if (i >= m && j >= m) return Vy[i - m][j - m];
    return 0;
  }));
  // Ref: §9.2.1 — V musbat aniqlangan bo'lishi shart (§5.5.1); aks holda jimgina tuzatilmaydi
  const L = cholesky(V);
  if (!L) return { error: 'regression_bad_covariance', detail: 'not_positive_definite' };

  // a) Boshlang'ich: x* = x; a, b — V_y diagonali bilan WLS (§9.2.1.1 NOTE 1, 6.2.1)
  const uy = Vy.map((r, i) => Math.sqrt(r[i]));
  const ls0 = leastSquares(theta.map((t, i) => [1 / uy[i], t / uy[i]]), y.map((v, i) => v / uy[i]));
  if (ls0.singular) return { error: 'regression_x_degenerate' };
  let [a, b] = ls0.p;
  const xs = theta.slice();

  const residual = () => [...theta.map((v, i) => v - xs[i]), ...y.map((v, i) => v - a - b * xs[i])];
  const jacobianT = () => {
    // L·J̃ = J ustunma-ustun
    const cols = [];
    for (let c = 0; c < n; c++) {
      const col = new Array(n2).fill(0);
      if (c < m) { col[c] = -1; col[m + c] = -b; } else if (c === ia) for (let i = 0; i < m; i++) col[m + i] = -1;
      else for (let i = 0; i < m; i++) col[m + i] = -xs[i];
      cols.push(forwardSolve(L, col));
    }
    return cols;                                    // cols[c][r] = J̃[r][c]
  };
  const gram = cols => cols.map(ci => cols.map(cj => { let s = 0; for (let r = 0; r < n2; r++) s += ci[r] * cj[r]; return s; }));

  let iterations = 0, converged = false;
  for (let it = 0; it < GDR_MAX_ITER; it++) {
    iterations = it + 1;
    const ft = forwardSolve(L, residual());
    const cols = jacobianT();
    const H = gram(cols);
    const g = cols.map(c => { let s = 0; for (let r = 0; r < n2; r++) s += c[r] * ft[r]; return s; });
    const sol = luSolve(H, g.map(v => [-v]));
    if (!sol) return { error: 'regression_x_degenerate', detail: 'JᵀJ' };
    const dt = sol.map(r => r[0]);
    if (dt.some(v => !isFinite(v))) return { error: 'regression_x_degenerate' };
    for (let i = 0; i < m; i++) xs[i] += dt[i];
    a += dt[ia]; b += dt[ib];
    // Yaqinlashish: a, b VA x* tuzatmalari (x* ning birinchi qadamdagi siljishi a, b ni keyingi qadamda o'zgartiradi)
    const xMax = Math.max(...theta.map(Math.abs), 1e-300);
    const scaleA = Math.max(Math.abs(a), Math.abs(b) * xMax, 1e-300);
    if (Math.abs(dt[ia]) <= GDR_TOL * scaleA && Math.abs(dt[ib]) <= GDR_TOL * Math.max(Math.abs(b), 1e-300)
      && dt.slice(0, m).every(v => Math.abs(v) <= GDR_TOL * xMax)) { converged = true; break; }
  }
  if (!converged) return { error: 'regression_no_convergence', detail: String(GDR_MAX_ITER) };

  // Yakuniy holat: f̃, χ² (§9.3), J̃
  const ft = forwardSolve(L, residual());
  const chi2 = ft.reduce((s, v) => s + v * v, 0);
  const cols = jacobianT();
  const H = gram(cols);
  // §9.2.1.2 a)–d)
  const z = backSolveT(L, ft);
  const HK = H.map(r => r.slice());
  for (let i = 0; i < m; i++) { HK[i][ib] -= z[m + i]; HK[ib][i] -= z[m + i]; }
  const I = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const inv = luSolve(HK, I);
  if (!inv) return { error: 'regression_x_degenerate', detail: 'JᵀJ + K' };
  const P = inv.map(r => H[0].map((_, j) => r.reduce((s, v, k) => s + v * H[k][j], 0)));     // (JᵀJ + K)⁻¹·JᵀJ
  const Vt = P.map(r => inv[0].map((_, j) => r.reduce((s, v, k) => s + v * inv[k][j], 0)));  // ·(JᵀJ + K)⁻¹
  const va = Vt[ia][ia], vb = Vt[ib][ib], cab = (Vt[ia][ib] + Vt[ib][ia]) / 2;
  const cond = norm1(HK) * norm1(inv);

  // Tortilgan og'ishlar: f̃ ning y qismi (nuqta bo'yicha ko'rsatish uchun); χ² — butun f̃ dan (§9.3)
  const weighted = ft.slice(m);
  const fitted = theta.map(t => a + b * t);
  const residuals = y.map((v, i) => v - fitted[i]);
  return { p: [a, b], cov0: [[va, cab], [cab, vb]], fitted, residuals, weighted, chi2, iterations, adjusted: xs.slice(), cond, m };
}
