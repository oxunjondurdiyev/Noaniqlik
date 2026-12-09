/* COOMET R/GM/32:2017 — A tur usul 3 (kichik tanlama) va ko'p nuqtali bir xil k.
   Manba: §5.3.3, formula (4) — u = √((m − 1)/(m − 3))·S/√m, m < 10 uchun tavsiya; §5.7.3 — barcha nuqtalarda bir xil k.
   Qaydnoma: docs/references/COOMET_R_GM_32_2017-NOTES.md (PDF repoga qo'yilmaydi).
   Manbada formula (4) uchun sonli misol YO'Q — kutilgan qiymatlar mustaqil qo'lda hisob (har birida hisob izohi). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../src/engine/index.js');

test('COOMET §5.3.3, formula (4): u_A = √((n−1)/(n−3))·s/√n, ν = ∞ (qo\'lda hisob)', () => {
  // x = 10,1; 10,3; 9,9; 10,2; 10,0 → x̄ = 10,1; Σ(x − x̄)² = 0 + 0,04 + 0,04 + 0,01 + 0,01 = 0,10
  // s² = 0,10 / 4 = 0,025; s/√5 = √(0,005) = 0,070710678…; √((5 − 1)/(5 − 3)) = √2 → u_A = √(0,01) = 0,1
  const r = E.typeAx([10.1, 10.3, 9.9, 10.2, 10.0], { method: 3 });
  assert.ok(Math.abs(r.mean - 10.1) < 1e-12);
  assert.ok(Math.abs(r.uA - 0.1) < 1e-12, String(r.uA));
  assert.equal(r.nu, Infinity);                 // loyiha talqini: §5.6.5 — (4) bilan k = 2
  assert.deepEqual(r.warnings, []);
  // 1-usul bilan nisbat aynan √((n − 1)/(n − 3)) (formula (3) → (4))
  const r1 = E.typeAx([10.1, 10.3, 9.9, 10.2, 10.0], { method: 1 });
  assert.ok(Math.abs(r.uA / r1.uA - Math.SQRT2) < 1e-12);
  assert.equal(r1.nu, 4);
});

test('COOMET usul 3: n = 4 — eng kichik aniqlangan holat; n ≤ 3 — coomet_small va 1-usul', () => {
  // n = 4: 1, 2, 3, 4 → x̄ = 2,5; Σ = 5; s² = 5/3; s/√4 = √(5/12); √(3/1) → u_A = √(5/4) = 1,118033988…
  const r4 = E.typeAx([1, 2, 3, 4], { method: 3 });
  assert.ok(Math.abs(r4.uA - Math.sqrt(1.25)) < 1e-12, String(r4.uA));
  assert.equal(r4.nu, Infinity);
  // n = 3: (m − 3) = 0 — ifoda aniqlanmagan → ogohlantirish, u = s/√n (1-usul); ν o'zgarmaydi (n − 1)
  const r3 = E.typeAx([1, 2, 3], { method: 3 });
  assert.deepEqual(r3.warnings, ['coomet_small']);
  assert.ok(Math.abs(r3.uA - 1 / Math.sqrt(3)) < 1e-12);          // s = 1, s/√3
  assert.equal(r3.nu, 2);
  // topilma havolasi — manba bandi bilan, "(unverified)" siz
  const c = E.FINDING_CODES.coomet_small;
  assert.equal(c.ref, 'COOMET R/GM/32:2017 §5.3.3, formula (4)');
  assert.equal(c.unverified, false);
});

test('COOMET §5.7.3: yagona k tanlansa barcha nuqtalarda bir xil k (eng kattasi — loyiha talqini)', () => {
  const rs = [{ k: 2.1, uc: 1, y: 0 }, { k: 2.5, uc: 2, y: 0 }, { k: 2.0, uc: 3, y: 0 }];
  const u = E.multiPointCoverage(rs, true);
  assert.equal(new Set(u.map(x => x.k)).size, 1);
  assert.deepEqual(u.map(x => x.k), [2.5, 2.5, 2.5]);
  assert.deepEqual(u.map(x => x.U), [2.5, 5, 7.5]);
});

test('COOMET §5.3.3: usul 3 da n ≥ 10 — info coomet_n_ge_10, hisob o\'zgarmaydi; n = 9 — yo\'q (egasi qarori 2026-12-09)', () => {
  assert.equal(E.COOMET_MAX_N, 10);
  const x9 = [1, 2, 3, 4, 5, 6, 7, 8, 9], x10 = [...x9, 10];
  assert.ok(!E.typeAx(x9, { method: 3 }).warnings.includes('coomet_n_ge_10'));
  const r = E.typeAx(x10, { method: 3 });
  assert.deepEqual(r.warnings, ['coomet_n_ge_10']);
  // x̄ = 5,5; Σ(x − x̄)² = 82,5; s² = 82,5/9; u_A = s/√10 · √(9/7) — qo'lda hisob
  assert.ok(Math.abs(r.uA - Math.sqrt(82.5 / 9 / 10 * 9 / 7)) < 1e-12, String(r.uA));
  assert.equal(r.nu, Infinity);
  assert.ok(!E.typeAx(x10, { method: 1 }).warnings.includes('coomet_n_ge_10'));
  const c = E.FINDING_CODES.coomet_n_ge_10;
  assert.equal(c.severity, 'info');
  assert.match(c.ref, /^COOMET R\/GM\/32:2017 §5\.3\.3/);
  assert.equal(c.unverified, false);
});
