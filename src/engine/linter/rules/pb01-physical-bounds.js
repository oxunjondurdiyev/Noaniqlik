/* PB1 (physical-bounds) — o'lchov natijasi y o'lchanuvchining fizik chegarasidan tashqarida (P24).
   Foydalanuvchi Y ning fizik chegarasini bergan (settings.physicalBounds: { lower?, upper? }, Y birligida — masalan
   tozalik ≤ 100 %, konsentratsiya ≥ 0) va y < quyi yoki y > yuqori. Bu xato EMAS (natija qirqilmaydi, hisob davom etadi):
   model yoki ma'lumotni tekshirish kerakligi haqida ogohlantirish. Chegaraga YAQINLIK (|y − chegara| < U) — bu qoida emas,
   LPU → MCM qaror qoidasining (c) sharti (src/engine/mcm-decision.js). Yangi son chegara yo'q — faqat foydalanuvchi qiymati.
   Ref: project-rule — me'yoriy band emas (fizik chegaraning ahamiyati: JCGM 101:2008 §5.7, §5.8). */
import { finding } from '../util.js';

const rule = {
  id: 'PB1',
  severity: 'warning',
  ref: 'project-rule — me\'yoriy band emas: o\'lchov natijasi fizik chegaradan tashqarida',
  modes: ['GUM'],
  codes: { y_outside_bounds: {} },
  check(spec, result) {
    const pb = result && result.physicalBounds;
    if (!pb || !isFinite(result.y)) return [];
    const out = [];
    if (isFinite(pb.lower) && result.y < pb.lower) out.push(finding(rule, 'y_outside_bounds', { key: 'lower', source: 'lower', value: pb.lower }));
    if (isFinite(pb.upper) && result.y > pb.upper) out.push(finding(rule, 'y_outside_bounds', { key: 'upper', source: 'upper', value: pb.upper }));
    return out;
  },
};
export default rule;
