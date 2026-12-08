/* RG2 — bitta kalibrlash to'g'ri chizig'idan olingan ikki kirish kattaligi korrelyatsiyalangan (P27a; egasi qarori Q-27b, 2026-12-08).
   Ikki kirishning x₀ qiymati BITTA regressiyadan (bir xil `seriesId` + `revision`) olingan: ular a va b orqali
   korrelyatsiyalangan — u(x₀₁, x₀₂) = [u²(a) + θ₁θ₂u²(b) + (θ₁ + θ₂)u(a, b)]/b² (src/engine/regression/link.js::x0Covariance).
   Dastur kovariatsiyani TAKLIF qiladi, jimgina qo'shmaydi — foydalanuvchi tasdiqlaydi (B tur kovariatsiyasi `covB`):
     • regression_shared_curve (warning) — B tur kovariatsiya kiritilmagan (0): "korrelyatsiya hisobga olinmagan";
       `value` da taklif qilinadigan r (hisoblab bo'lsa);
     • regression_corr_unverified (info) — kovariatsiya kiritilgan: formula loyiha hosilasi, manba misoli bilan
       solishtirilmagan — hisobotda "(unverified — loyiha hosilasi)".
   Yangi son chegara yo'q.
   Ref: JCGM 100:2008 §5.2.2, F.1.2.3 (umumiy kirish orqali korrelyatsiya); hosila — loyihaniki (unverified). */
import { finding, gumState, typeBOf, short, toNum } from '../util.js';
import { pairKey } from '../../util.js';
import { x0Covariance } from '../../regression/link.js';

const rule = {
  id: 'RG2',
  severity: 'warning',
  ref: 'project-rule — JCGM 100:2008 §5.2.2, F.1.2.3; ISO 28037:2026 §10.2 Formula (10) — loyiha hosilasi (unverified)',
  unverified: true,
  modes: ['GUM'],
  codes: { regression_shared_curve: {}, regression_corr_unverified: { severity: 'info' } },
  check(spec) {
    const state = gumState(spec);
    if (!state) return [];
    const links = [];
    for (const c of typeBOf(state)) {
      const g = c.regression;
      if (!g || typeof g !== 'object' || !g.seriesId || links.some(l => l.param === c.param)) continue;
      links.push({ param: c.param, g });
    }
    const order = state.params || [];
    links.sort((x, y) => order.indexOf(x.param) - order.indexOf(y.param));   // pairKey — kirishlar tartibida (evaluate.js bilan bir xil)
    const covB = state.covB || {};
    const out = [];
    for (let i = 0; i < links.length; i++) {
      for (let j = i + 1; j < links.length; j++) {
        const a = links[i], b = links[j];
        if (String(a.g.seriesId) !== String(b.g.seriesId) || Number(a.g.revision) !== Number(b.g.revision)) continue;
        const key = pairKey(a.param, b.param);
        const cb = toNum(covB[key]);
        const pair = `${a.param} ↔ ${b.param}`;
        if (isFinite(cb) && cb !== 0) { out.push(finding(rule, 'regression_corr_unverified', { key, severity: 'info', param: pair })); continue; }
        const c = x0Covariance(a.g, b.g);
        out.push(finding(rule, 'regression_shared_curve', { key, param: pair, ...(c.error ? {} : { value: `r = ${short(c.r, 3)}` }) }));
      }
    }
    return out;
  },
};
export default rule;
