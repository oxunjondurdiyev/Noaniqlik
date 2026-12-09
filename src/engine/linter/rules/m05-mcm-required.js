/* M5 (mcm-required) — MCM tekshiruvi talab qilinadi, lekin natijasi yo'q (P20, audit 21.11.2026 — MET-01).
   LPU → MCM qaror qoidasi (src/engine/mcm-decision.js, result.mcm.required) MCM ni talab qilgan, ammo Monte-Karlo
   bajarilmagan, bekor qilingan yoki xato bilan tugagan. Hisobot "QORALAMA" suv belgisi bilan chiqadi.
   Ref: JCGM 101:2008 §5.7, §5.8 (LPU qo'llanishining shartlari), §8.1.1 (GUM natijasini MCM bilan tekshirish);
        JCGM 100:2008 §5.1.2 NOTE. Chegaralar (|c_i|u(x_i)/u_c > 0,50; ν_eff < 6) — LOYIHA QARORI (egasi, 2026-11-21).
   Qoida evaluate() ichida ISHLAMAYDI (u yerda MCM natijasi ma'lum emas): hisobot / UI qatlami MCM holatini
   ctx.mcm = { missing: boolean } orqali beradi (lintMcm() — X9 dagi lintReported() kabi). */
import { finding } from '../util.js';
import { mcmList } from '../../mcm-decision.js';

const rule = {
  id: 'M5',
  severity: 'warning',
  ref: 'JCGM 101:2008 §5.7, §5.8, §8.1.1; JCGM 100:2008 §5.1.2 NOTE; loyiha qarori (2026-11-21)',
  modes: ['GUM', 'MULTIVARIATE'],
  // mcm_unsupported — ESKIRGAN kod (P24, 2.18.0–2.19.0: oshkormas model uchun MCM yo'q edi). P27b (2.20.0) dan oshkormas
  // modelda ham MCM bajariladi — bu kod endi CHIQMAYDI (ctx.mcm.unsupported har doim false); matnlari eski yozuvlar uchun.
  codes: { mcm_required: {}, mcm_unsupported: { ref: 'JCGM 101:2008 §5.7, §5.8; JCGM 102:2011 §6.3; loyiha qarori (2026-12-07)' } },
  check(spec, result, ctx) {
    const c = ctx && ctx.mcm;
    if (!c || (c.missing !== true && c.unsupported !== true)) return [];
    // Vektor natijada (P24) — har chiqishning qarori (results[j].mcm); kodlar birlashtiriladi
    const required = mcmList(result).filter(x => x.mcm && x.mcm.required);
    if (!required.length) return [];
    const codes = [...new Set(required.flatMap(x => (x.mcm.reasons || []).map(y => y.code)))].join(', ');   // matnda: "… talab qilinadi ({v})" → "(b, d)"
    return [finding(rule, c.unsupported === true ? 'mcm_unsupported' : 'mcm_required', { key: '', value: codes, ...(c.unsupported === true ? { ref: rule.codes.mcm_unsupported.ref } : {}) })];
  },
};
export default rule;
