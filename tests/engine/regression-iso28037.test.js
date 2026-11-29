/* P23: M7 — ISO 28037:2026 (ISO/TS 28037:2010 bekor qilingan) misollari.
   Kutilgan qiymatlar: tests/fixtures/iso28037-2026/*.json (egasi ko'chirgan, 2026-11-26; standart matni repoda yo'q).
   E.2.2 (6-band, WLS; 10.2) — to'liq mos. E.3.2 (7-band): a, b, χ², to'g'ri baholash — mos; u(a), u(b), u(a, b), r(a, b) —
   D-24 (todo): tolerans KENGAYTIRILMAYDI, algoritm egasi qarorisiz o'zgartirilmaydi (P23, 3-savol). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const E = require('../../src/engine/index.js');
const F = require('../tools/iso-fixture.js');

const fixtures = F.loadDir(path.join(__dirname, '../fixtures/iso28037-2026'), 'ISO 28037:2026');
const byId = Object.fromEntries(fixtures.map(f => [f.id, f]));
const ev = spec => E.evaluate(spec);
for (const fx of fixtures) F.register(test, fx, ev);

test('E.2.2: χ² testi o\'tadi (2,581 ≤ 12,592, ν = 6); WLS — "unverified" belgisisiz', () => {
  const r = ev(byId['ISO28037-E.2.2'].input);
  assert.equal(r.chi2.pass, true);
  assert.ok(!r.warnings.some(w => w.code === 'regression_method_unverified'));
});

test('E.3.2 (10.3.2): kovariatsiya e\'tiborsiz qoldirilsa NOTO\'G\'RI 16,6 pmol/mol — dvigatel kovariatsiyani hisobga oladi', () => {
  const fx = byId['ISO28037-E.3.2'];
  const r = ev(fx.input);
  const [a, b] = r.params, x0 = 0.980, ux0 = 0.005;
  const wrong = Math.sqrt(a.u ** 2 + x0 ** 2 * b.u ** 2 + b.value ** 2 * ux0 ** 2);
  assert.ok(Math.abs(wrong - fx.noCovariance.value) <= fx.noCovariance.tol, String(wrong));
  const p = r.predictions[0];
  assert.ok(p.u < 2 && wrong / p.u > 10);
  // to'g'ri formula: u² = u²(a) + x₀²u²(b) + 2x₀u(a, b) + b²u²(x₀)
  const right = Math.sqrt(a.u ** 2 + x0 ** 2 * b.u ** 2 + 2 * x0 * r.covariance[0][1] + b.value ** 2 * ux0 ** 2);
  assert.ok(Math.abs(p.u - right) < 1e-9);
  assert.deepEqual(Object.keys(p.components).sort(), ['calibration', 'x0']);
  assert.ok(Math.abs(p.components.x0 - Math.abs(b.value) * ux0) < 1e-12);
});

test('E.3.2: WTLS hali "unverified" (D-24) — belgi natijada qoladi', () => {
  const r = ev(byId['ISO28037-E.3.2'].input);
  const w = r.warnings.find(x => x.code === 'regression_method_unverified');
  assert.ok(w && /D-24/.test(w.ref) && /ISO 28037:2026/.test(w.ref));
  assert.equal(r.chi2.pass, true);
});

test('D-24 diagnostikasi: manba qiymatlari sonli J·V·Jᵀ (kiritilgan nuqtalar bo\'yicha yakobian) bilan mos — York formulasi emas', () => {
  // Bu test dvigatel natijasini emas, FARQ SABABINI qayd etadi (egasiga 3-savol uchun asos). Tolerans — manbaning oxirgi xonasi.
  const pts = byId['ISO28037-E.3.2'].input.points;
  const x = pts.map(p => p.x), y = pts.map(p => p.y), ux = pts.map(p => p.ux), uy = pts.map(p => p.uy);
  const fit = (xx, yy) => E.fitWtls(xx, yy, ux, uy).p;
  const V = [[0, 0], [0, 0]];
  for (let i = 0; i < x.length; i++) for (const isX of [true, false]) {
    const arr = isX ? x : y, u = isX ? ux[i] : uy[i], h = Math.abs(arr[i]) * 1e-6;
    const up = arr.slice(), dn = arr.slice(); up[i] += h; dn[i] -= h;
    const p = isX ? fit(up, y) : fit(x, up), q = isX ? fit(dn, y) : fit(x, dn);
    const J = [(p[0] - q[0]) / (2 * h), (p[1] - q[1]) / (2 * h)];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) V[r][c] += J[r] * J[c] * u * u;
  }
  const exp = Object.fromEntries(byId['ISO28037-E.3.2'].expected.filter(e => e.discrepancy).map(e => [e.path, e]));
  assert.ok(Math.abs(Math.sqrt(V[0][0]) - exp['params.0.u'].value) <= 1e-4, String(Math.sqrt(V[0][0])));
  assert.ok(Math.abs(Math.sqrt(V[1][1]) - exp['params.1.u'].value) <= 1e-4, String(Math.sqrt(V[1][1])));
  assert.ok(Math.abs(V[0][1] - exp['covariance.0.1'].value) <= 1e-3, String(V[0][1]));
});

test('predict: ux berilmasa natija avvalgidek (yangi maydon yo\'q); ux noto\'g\'ri — xato', () => {
  const spec = JSON.parse(JSON.stringify(byId['ISO28037-E.3.2'].input));
  spec.predict = [0.98, { x: 0.98 }, { x: 0.98, ux: 0 }, { x: 0.98, ux: -1 }];
  const [plain, obj, zero, bad] = ev(spec).predictions;
  assert.deepEqual(plain, obj);
  assert.ok(!('ux' in plain) && !('components' in plain));
  assert.equal(zero.u, plain.u);
  assert.equal(bad.error, 'regression_bad_data');
});

test('havolalar: ISO/TS 28037:2010 koddan olib tashlangan', () => {
  for (const w of Object.values(E.REGRESSION_WARNINGS)) assert.ok(!/ISO\/TS 28037/.test(w.ref), w.ref);
});
