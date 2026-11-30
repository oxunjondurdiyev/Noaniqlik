/* P23: koddagi Cochran va Grubbs kritik qiymatlarini jadval ko'rinishida chiqaradi (Markdown) —
   egasi ISO 5725-2:2025 Table 5 (§8.3.4) va Table 6 (§8.3.5) bilan solishtirishi uchun.
   Qiymatlar FORMULADAN hisoblanadi (src/engine/validation/cochran.js, grubbs.js) — standart jadvalidan ko'chirilmagan.
   Ishga tushirish: node tests/tools/critical-values.js > jadval.md */
'use strict';
const E = require('../../src/engine/index.js');
const out = [];
const P = Array.from({ length: 38 }, (_, i) => i + 3);          // p = 3 … 40
out.push('#### Cochran C — `cochranCritical(p, n, α)` = 1 / (1 + (p − 1) / F_{α/p; n−1, (p−1)(n−1)})', '');
out.push('| p | n=2, 1 % | n=2, 5 % | n=3, 1 % | n=3, 5 % | n=4, 1 % | n=4, 5 % | n=5, 1 % | n=5, 5 % | n=6, 1 % | n=6, 5 % |', '|---|' + '---|'.repeat(10));
for (const p of P) out.push(`| ${p} | ` + [2, 3, 4, 5, 6].flatMap(n => [0.01, 0.05].map(a => E.cochranCritical(p, n, a).toFixed(3))).join(' | ') + ' |');
out.push('', '#### Grubbs, bitta chetga chiquvchi — `grubbsCriticalValue(p, α, side)` = ((p − 1)/√p)·√(t²/(p − 2 + t²))', '',
  '`two`: t = t_{α/(2p); p−2}; `max` / `min` (bir tomonlama): t = t_{α/p; p−2}.', '');
out.push('| p | two, 1 % | two, 5 % | bir tomonlama, 1 % | bir tomonlama, 5 % |', '|---|---|---|---|---|');
for (const p of P) out.push(`| ${p} | ` + [['two', 0.01], ['two', 0.05], ['max', 0.01], ['max', 0.05]].map(([s, a]) => E.grubbsCriticalValue(p, a, s).toFixed(3)).join(' | ') + ' |');
process.stdout.write(out.join('\n') + '\n');
