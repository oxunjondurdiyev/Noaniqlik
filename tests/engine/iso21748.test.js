/* P23: M6 — ISO 21748:2017 (`approach: 'REPRODUCIBILITY'`, `standard: 'ISO 21748:2017'`).
   Kutilgan qiymatlar: tests/fixtures/iso21748-2017/C.1.json (egasi ko'chirgan, 2026-11-26; standart matni repoda yo'q).
   u(δ̂) (Formula (15)) va qo'shimcha hadlar uchun manbada raqamli misol berilmagan — formulaga nisbatan tekshiriladi
   va natijada `topdown_no_source_example` (info) chiqadi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const E = require('../../src/engine/index.js');
const F = require('../tools/iso-fixture.js');

const STD = 'ISO 21748:2017';
const fixtures = F.loadDir(path.join(__dirname, '../fixtures/iso21748-2017'), STD);
const ev = spec => E.evaluate(spec);
for (const fx of fixtures) F.register(test, fx, ev);

const base = extra => ({ format: 'uc-topdown/1', approach: 'REPRODUCIBILITY', standard: STD, scale: { unit: 'g/km' },
  reproducibility: { s_R: 0.28, s_r: 0.22, unit: 'g/km', ...extra } });
const codes = r => r.warnings.map(w => w.code);

test('C.1: bias nazoratda, n_r = 1 → u = s_R aynan; ogohlantirish yo\'q; formula raqamlari natijada', () => {
  const r = ev(base({}));
  assert.equal(r.uc, 0.28);
  assert.equal(r.standard, STD);
  assert.deepEqual(r.standardRefs, ['ISO 21748:2017 §10, Formula (14)']);
  assert.deepEqual(codes(r), []);
  assert.equal(r.reproducibility.uDelta, null);
});

test('A7: n_r ta takror o\'rtachasi — s_L² + s_r²/n_r (11-band, Table 1); n_r = 1 da o\'zgarmaydi', () => {
  for (const nR of [1, 2, 3, 10]) {
    const r = ev(base({ n_r: nR }));
    assert.ok(Math.abs(r.uc - Math.sqrt(0.28 ** 2 - 0.22 ** 2 + 0.22 ** 2 / nR)) < 1e-15, String(nR));
  }
  const r = ev(base({ n_r: 2 }));
  assert.ok(Math.abs(r.reproducibility.sL2 - (0.28 ** 2 - 0.22 ** 2)) < 1e-18);
  assert.ok(r.standardRefs.includes('ISO 21748:2017 11-band, Table 1'));
  assert.deepEqual(codes(r), ['topdown_no_source_example']);        // hosila test — manba misoli emas
  assert.equal(ev(base({ n_r: 1.5 })).error, 'topdown_bad_data');
  assert.equal(ev(base({ n_r: 0 })).error, 'topdown_bad_data');
});

test('A6: u(δ̂) = √[(s_R² − (1 − 1/n)·s_r²)/p + u²(μ̂)] — p laboratoriyalar, n tadqiqotdagi takrorlar (Formula (15))', () => {
  const p = 12, n = 3, uMu = 0.05;
  const r = ev(base({ biasCorrected: true, p, n, u_mu: uMu }));
  const uDelta = Math.sqrt((0.28 ** 2 - (1 - 1 / n) * 0.22 ** 2) / p + uMu ** 2);
  assert.ok(Math.abs(r.reproducibility.uDelta - uDelta) < 1e-15);
  assert.ok(Math.abs(r.uc - Math.sqrt(0.28 ** 2 + uDelta ** 2)) < 1e-15);
  // p va n almashtirilsa natija boshqa — maydonlar aralashmaydi
  const swapped = ev(base({ biasCorrected: true, p: n, n: p, u_mu: uMu }));
  assert.ok(Math.abs(swapped.reproducibility.uDelta - uDelta) > 1e-3);
  // n (tadqiqot) va n_r (rutina) — mustaqil
  const both = ev(base({ biasCorrected: true, p, n, u_mu: uMu, n_r: 2 }));
  assert.ok(Math.abs(both.uc - Math.sqrt(0.28 ** 2 - 0.22 ** 2 + 0.22 ** 2 / 2 + uDelta ** 2)) < 1e-15);
  assert.ok(r.standardRefs.includes('ISO 21748:2017 §10, Formula (15)'));
  assert.ok(codes(r).includes('topdown_no_source_example'));
});

test('A7: u(δ̂) faqat biasCorrected: true da qo\'shiladi; kerakli maydon yo\'q — aniq xato (0 deb olinmaydi)', () => {
  const off = ev(base({ p: 12, n: 3, u_mu: 0.05 }));
  assert.equal(off.uc, 0.28); assert.equal(off.reproducibility.uDelta, null);
  assert.equal(ev(base({ biasCorrected: true, p: 12, n: 3 })).error, 'topdown_bad_data');     // u_mu yo'q
  assert.equal(ev(base({ biasCorrected: true, n: 3, u_mu: 0 })).error, 'topdown_bad_data');   // p yo'q
  const zero = ev(base({ biasCorrected: true, p: 12, n: 3, u_mu: 0 }));
  assert.ok(Math.abs(zero.reproducibility.uDelta - Math.sqrt((0.28 ** 2 - (2 / 3) * 0.22 ** 2) / 12)) < 1e-15);
});

test('Formula (14): qo\'shimcha hadlar Σ c_i²·u²(x_i)', () => {
  const r = ev(base({ extras: [{ c: 2, u: 0.03 }, { c: -0.5, u: 0.1, name: 'T' }] }));
  assert.ok(Math.abs(r.uc - Math.sqrt(0.28 ** 2 + (2 * 0.03) ** 2 + (0.5 * 0.1) ** 2)) < 1e-15);
  assert.equal(r.budget.length, 3);
  assert.equal(ev(base({ extras: [{ c: 1 }] })).error, 'topdown_bad_data');
});

test('s_R < s_r — aniq xato invalid_precision (jimgina 0 ga kesilmaydi)', () => {
  const r = ev(base({ s_R: 0.2 }));
  assert.equal(r.error, 'invalid_precision');
  assert.ok(E.TOPDOWN_ERRORS.includes('invalid_precision'));
  assert.equal(ev(base({ s_R: 0.22 })).error, undefined);       // teng — ruxsat (s_L = 0)
});

test('avvalgi yo\'l (standard yo\'q) o\'zgarmagan; ISO rejimida avvalgi bloklar qabul qilinmaydi', () => {
  const legacy = ev({ format: 'uc-topdown/1', approach: 'REPRODUCIBILITY', scale: { unit: 'g/km' }, reproducibility: { sR: 0.28, sr: 0.22, unit: 'g/km' } });
  assert.equal(legacy.uc, 0.28);
  assert.ok(!('standard' in legacy) && !('nR' in legacy.reproducibility));
  assert.equal(legacy.approachRef, E.APPROACH_REF.REPRODUCIBILITY);
  const mixed = base({}); mixed.labRepeatability = { s: 0.2, n: 10, unit: 'g/km' };
  assert.equal(ev(mixed).error, 'topdown_bad_spec');
  const nord = base({}); nord.standard = 'ISO 11352:2025';
  assert.equal(ev(nord).error, 'topdown_bad_spec');
});

test('nisbiy shkala va gibrid qo\'shimcha (additional) ISO 21748 rejimida ham ishlaydi', () => {
  const r = ev({ format: 'uc-topdown/1', approach: 'REPRODUCIBILITY', standard: STD, scale: { relative: true },
    reproducibility: { s_R: 4, s_r: 2, n_r: 4, relative: true }, additional: [{ u: 1, relative: true, category: 'sampling' }] });
  assert.ok(Math.abs(r.uc - Math.sqrt(16 - 4 + 1 + 1)) < 1e-12);
});
