/* A5 — ν_eff Welch–Satterthwaite formulasi bilan hisoblangan, lekin kirish kattaliklari korrelyatsiyalangan (info; P27b).
   JCGM 100:2008 G.4.1 (73-bet): (G.2a) / (G.2b) formulalari "where u_c²(y) = Σ u_i²(y) (see 5.1.3)" sharti bilan berilgan,
   ya'ni u_c² — alohida dispersiya tashkil etuvchilarining YIG'INDISI bo'lgan (korrelyatsiyasiz, §5.1.2 Eq. (10)) hol uchun.
   Korrelyatsiyali holda u_c² ga 2·c_i·c_j·u(x_i, x_j) hadlari qo'shiladi (§5.2.2 Eq. (13)) — G.4.1 bu holni qamramaydi,
   shuning uchun ν_eff taxminiy baho. Umumlashtirilgan (korrelyatsiyani hisobga oladigan) formula adabiyotda bor —
   repoda manbasi yo'q (tekshirilmagan), dasturga KIRITILMAGAN. Bu qoida ν_eff, k, U ni O'ZGARTIRMAYDI — faqat ma'lumot.
   Shart: ν_eff chekli VA kamida bitta juftlikda korrelyatsiya hadi ≠ 0 (r ≠ 0 va ikkala c ≠ 0). Yangi son chegara yo'q. */
import { finding, short } from '../util.js';

const rule = {
  id: 'A5',
  severity: 'info',
  ref: 'JCGM 100:2008 G.4.1, Eq. (G.2b); §5.2.2 Eq. (13)',
  modes: ['GUM'],
  codes: { welch_correlated_inputs: {} },
  check(spec, result) {
    if (!isFinite(result.nuEff)) return [];
    const pairs = (result.pairs || []).filter(p => isFinite(p.r) && p.r !== 0 && isFinite(p.term) && p.term !== 0);
    if (!pairs.length) return [];
    return [finding(rule, 'welch_correlated_inputs', {
      key: '', param: pairs.map(p => `${p.a} ↔ ${p.b}`).join(', '),
      value: `ν_eff = ${short(result.nuEff, 3)}; ${pairs.map(p => `r(${p.a}, ${p.b}) = ${short(p.r, 3)}`).join('; ')}`,
    })];
  },
};
export default rule;
