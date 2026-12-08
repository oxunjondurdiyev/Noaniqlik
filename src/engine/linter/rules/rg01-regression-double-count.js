/* RG1 — regressiyadan olingan x₀ kirishida takrorlanuvchanlik ikki marta hisoblangan (P27a).
   Kirish kattaligining qiymati va noaniqligi kalibrlash to'g'ri chizig'idan olingan (B tur manbadagi `regression` nusxa
   yozuvi — src/engine/regression/link.js): u(x₀) allaqachon u(y₀) ni — ko'rsatishning takrorlanuvchanligini — o'z ichiga
   oladi (ISO 28037:2026 §10.2, Formula (10): c(y)²·u²(y₀) hadi). Shu kirishga
     • A tur kuzatuvlari ham kiritilgan (n > 1 — byudjetda A tur qatori bor), yoki
     • boshqa B tur manba takrorlanuvchanlik sifatida belgilangan (`kind: 'repeatability'` yoki nomi bo'yicha — uz / ru / en)
   bo'lsa — regression_double_count (warning). Hissa hisobda QOLADI (X11 uslubi: qaror foydalanuvchida; avtomatik
   o'chirish yo'q). Yangi son chegara yo'q.
   Ref: project-rule — me'yoriy band emas (bitta ta'sirni ikki marta kiritmaslik: JCGM 100:2008 §4.3.10). */
import { finding, gumState, typeBOf, isRepeatabilityLike } from '../util.js';

const rule = {
  id: 'RG1',
  severity: 'warning',
  ref: 'project-rule — me\'yoriy band emas: u(x₀) u(y₀) ni o\'z ichiga oladi (ISO 28037:2026 §10.2, Formula (10); JCGM 100:2008 §4.3.10)',
  modes: ['GUM'],
  codes: { regression_double_count: {} },
  check(spec, result) {
    const state = gumState(spec);
    if (!state) return [];
    const comps = typeBOf(state);
    const out = [];
    const seen = new Set();
    for (const c of comps) {
      if (!c.regression || typeof c.regression !== 'object' || seen.has(c.param)) continue;
      seen.add(c.param);
      const why = [];
      if ((result.budget || []).some(b => b.kind === 'A' && b.param === c.param)) why.push('A');
      for (const o of comps) if (o.index !== c.index && o.param === c.param && !o.regression && isRepeatabilityLike(o)) why.push(o.name || 'B');
      if (why.length) out.push(finding(rule, 'regression_double_count', { param: c.param, value: why.join('; ') }));
    }
    return out;
  },
};
export default rule;
