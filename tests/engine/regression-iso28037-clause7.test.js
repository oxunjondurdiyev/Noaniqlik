/* P23b: ISO 28037:2026 7-band — x va y noaniqligi (kovariatsiyasiz), GUM ga mos kovariatsiya (§7.2.1, Annex F).
   Kutilgan qiymatlar: tests/fixtures/iso28037-2026/E.3.2.json ("gum" — manba; "ts2010" — regression-baseline, manba emas).
   `uncertaintyMethod` yo'q — avvalgi yaqinlashuv (natija bit darajasida o'zgarmagan — egasi qarori 2026-11-29, "legacy"). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../../src/engine/index.js');

const fx = JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/iso28037-2026/E.3.2.json'), 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));
const gum = () => clone(fx.runs.gum), legacy = () => clone(fx.runs.ts2010);
const ev = s => E.evaluate(s);

test('E.3.2 gum-consistent: a, b, u(a), u(b), u(a, b), r, χ² — manbaning barcha ko\'rsatilgan xonalarida', () => {
  const r = ev(gum());
  assert.equal(r.error, undefined);
  for (const x of fx.expected.filter(e => e.run === 'gum')) {
    const got = x.path.split('.').reduce((a, k) => a[k], r);
    assert.ok(Math.abs(got - x.value) <= x.tol, `${x.path}: ${got} ≠ ${x.value} ± ${x.tol}`);
  }
  assert.equal(r.uncertaintyMethod, 'gum-consistent');
  assert.match(r.uncertaintyRef, /§7\.2\.1, Annex F/);
  assert.ok(!r.warnings.some(w => w.code === 'regression_method_unverified'));   // manba bilan tekshirilgan
  assert.ok(r.wtls.iterations > 1 && r.wtls.iterations < E.GDR_MAX_ITER);
});

test('gum-consistent kovariatsiyasi = kiritilgan nuqtalar bo\'yicha sonli J·V·Jᵀ (mustaqil tekshiruv)', () => {
  const pts = fx.runs.gum.points;
  const x = pts.map(p => p.x), y = pts.map(p => p.y), ux = pts.map(p => p.ux), uy = pts.map(p => p.uy);
  const fit = (xx, yy) => E.fitGdr(xx, yy, ux, uy).p;
  const V = [[0, 0], [0, 0]];
  for (let i = 0; i < x.length; i++) for (const isX of [true, false]) {
    const arr = isX ? x : y, u = isX ? ux[i] : uy[i], h = Math.abs(arr[i]) * 1e-6;
    const up = arr.slice(), dn = arr.slice(); up[i] += h; dn[i] -= h;
    const p = isX ? fit(up, y) : fit(x, up), q = isX ? fit(dn, y) : fit(x, dn);
    const J = [(p[0] - q[0]) / (2 * h), (p[1] - q[1]) / (2 * h)];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) V[r][c] += J[r] * J[c] * u * u;
  }
  const g = E.fitGdr(x, y, ux, uy);
  for (const [i, j] of [[0, 0], [1, 1], [0, 1]]) assert.ok(Math.abs(g.cov0[i][j] / V[i][j] - 1) < 1e-6, `${i}${j}`);
});

test('ts2010-approx: maydon yo\'q ≡ aniq \'ts2010-approx\'; baseline qiymatlari o\'zgarmagan; belgi qoladi', () => {
  const a = ev(legacy());
  const s = legacy(); s.uncertaintyMethod = 'ts2010-approx';
  const b = ev(s);
  assert.ok(!('uncertaintyMethod' in a));
  assert.equal(b.uncertaintyMethod, 'ts2010-approx');
  assert.match(b.uncertaintyRef, /Annex G\.2/);
  assert.deepEqual(a.params, b.params); assert.deepEqual(a.covariance, b.covariance); assert.equal(a.chi2.obs, b.chi2.obs);
  for (const x of fx.expected.filter(e => e.status === 'regression-baseline')) {
    const got = x.path.split('.').reduce((p, k) => p[k], a);
    assert.ok(Math.abs(got - x.value) <= x.tol, `${x.path}: ${got} ≠ ${x.value}`);
  }
  assert.ok(a.warnings.some(w => w.code === 'regression_method_unverified'));
});

test('ikki usul: a, b va χ² bir xil (10⁻¹⁰), noaniqliklar farq qiladi (≈ 1 %)', () => {
  const g = ev(gum()), l = ev(legacy());
  for (const j of [0, 1]) assert.ok(Math.abs(g.params[j].value / l.params[j].value - 1) < 1e-10);
  assert.ok(Math.abs(g.chi2.obs / l.chi2.obs - 1) < 1e-10);
  const d = g.params[0].u / l.params[0].u - 1;
  assert.ok(d > 0.005 && d < 0.02, String(d));
});

test('u(x_i) = 0 hamma nuqtada → WLS bilan bir xil (baho va kovariatsiya)', () => {
  const s = gum(); delete s.evaluation; s.points.forEach(p => { p.ux = 0; });
  const g = ev(s), w = ev({ ...s, method: 'WLS', uncertaintyMethod: undefined });
  for (const j of [0, 1]) {
    assert.ok(Math.abs(g.params[j].value / w.params[j].value - 1) < 1e-10);
    assert.ok(Math.abs(g.params[j].u / w.params[j].u - 1) < 1e-10);
  }
  assert.ok(Math.abs(g.covariance[0][1] / w.covariance[0][1] - 1) < 1e-10);
});

test('noto\'g\'ri uncertaintyMethod yoki WTLS dan boshqa usulda — xato; u(y_i) = 0 — xato', () => {
  const bad = gum(); bad.uncertaintyMethod = 'exact';
  assert.equal(ev(bad).error, 'regression_bad_method');
  const wls = gum(); wls.method = 'WLS';
  assert.equal(ev(wls).error, 'regression_bad_method');
  const zero = gum(); zero.points[1].uy = 0;
  assert.equal(ev(zero).error, 'regression_zero_u');
  assert.equal(E.DEFAULT_UNCERTAINTY_METHOD, 'gum-consistent');
});

test('ill_conditioned: C_q shartlanish soni > 10⁸ da chiqadi; E.3.2 da yo\'q', () => {
  const r = ev(gum());
  assert.ok(r.wtls.cond > 1 && r.wtls.cond <= E.GDR_COND_LIMIT);
  assert.ok(!r.warnings.some(w => w.code === 'ill_conditioned'));
  const s = gum(); delete s.evaluation; s.predict = [];
  s.points.forEach(p => { p.ux = p.ux * 1e-3; });               // u(x) juda kichik → 1/u²(x) katta → shartlanish yomon
  const w = ev(s).warnings.find(x => x.code === 'ill_conditioned');
  assert.ok(w && /§9\.2\.1\.2/.test(w.ref));
  assert.equal(E.GDR_COND_LIMIT, 1e8);
});

test('salbiy: u(a, b) tashlab yuborilsa u(y₀) to\'g\'ri qiymatdan kamida 10 marta katta (manba: 16,6; aniq qiymat tekshirilmaydi)', () => {
  const r = ev(gum());
  const [a, b] = r.params, x0 = 0.980, ux0 = 0.005;
  const wrong = Math.sqrt(a.u ** 2 + x0 ** 2 * b.u ** 2 + b.value ** 2 * ux0 ** 2);
  assert.ok(wrong / r.evaluation.u >= fx.noCovariance.minRatio, `${wrong} / ${r.evaluation.u}`);
  // dvigatelda kovariatsiyani o'chirish imkoniyati yo'q: byudjetda 'cov' qatori har doim bor
  assert.ok(r.evaluation.budget.some(x => x.id === 'cov' && x.term < 0));
});
