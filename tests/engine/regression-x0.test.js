/* P23b: x₀ ± U (teskari baholash, ISO 28037:2026 §10.2) va y₀ ± U (to'g'ri baholash, §10.3) — `spec.evaluation`.
   Manbalar: tests/fixtures/iso28037-2026/E.2.2.json, E.3.2.json; tests/cases/quam/ (QUAM:2012 A5, E.4 Eq. (E3.5)). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../../src/engine/index.js');

const load = p => JSON.parse(fs.readFileSync(path.join(__dirname, '..', p), 'utf8'));
const E22 = load('fixtures/iso28037-2026/E.2.2.json'), E32 = load('fixtures/iso28037-2026/E.3.2.json');
const A5 = load('cases/quam/' + fs.readdirSync(path.join(__dirname, '../cases/quam')).find(f => /a5/.test(f)));
const clone = o => JSON.parse(JSON.stringify(o));
const ev = s => E.evaluate(s);
const codes = r => r.warnings.map(w => w.code);

test('E.2.2 (10.2): y₀ = 3,5000, u(y₀) = 0,0050 → x₀ = 3,4650 N·m, u(x₀) = 0,0056 N·m; ν = ∞, k = 2', () => {
  const r = ev(E22.input), q = r.evaluation;
  assert.ok(Math.abs(q.x0 - 3.4650) <= 0.00005 && Math.abs(q.u - 0.0056) <= 0.00005, `${q.x0} ${q.u}`);
  assert.equal(q.ref, 'ISO 28037:2026 §10.2, Formula (9)–(10)');
  assert.equal(q.nu, Infinity); assert.equal(q.nuBasis, 'infinite');
  assert.ok(Math.abs(q.k - 2) < 1e-5 && Math.abs(q.U - q.k * q.u) < 1e-18);
  // Formula (10): u² = c(a)²u²(a) + c(b)²u²(b) + 2c(a)c(b)u(a, b) + c(y)²u²(y₀)
  const [a, b] = r.params, ca = -1 / b.value, cb = -(3.5 - a.value) / b.value ** 2, cy = 1 / b.value;
  const u2 = ca * ca * a.u ** 2 + cb * cb * b.u ** 2 + 2 * ca * cb * r.covariance[0][1] + cy * cy * 0.005 ** 2;
  assert.ok(Math.abs(Math.sqrt(u2) / q.u - 1) < 1e-12);
  assert.deepEqual(q.budget.map(x => x.id), ['a', 'b', 'cov', 'y0']);
  assert.ok(Math.abs(q.budget.reduce((s, x) => s + x.share, 0) - 100) < 1e-9);
  assert.ok(Math.abs(q.budget.reduce((s, x) => s + x.term, 0) / u2 - 1) < 1e-12);
  assert.deepEqual(codes(r), []);
});

test('QUAM A5 (OLS): evaluation mavjud teskari bashorat bilan BIT DARAJASIDA bir xil; u(y₀) = s_{y/x}/√p; ν = N − 2', () => {
  const base = clone(A5.modelSpec);
  const fit = ev(base);
  const y0 = fit.params[0].value + fit.params[1].value * 0.26;                 // manba c₀ = 0,26 mg/L, p = 2 (A5.run)
  const ref = ev({ ...base, inverse: [{ y0, p: 2 }] }).inverse[0];
  const r = ev({ ...base, evaluation: { mode: 'inverse', y0, p: 2 } }), q = r.evaluation;
  assert.equal(q.x0, ref.x0); assert.equal(q.u, ref.u);                        // bit darajasida
  assert.ok(Math.abs(q.u - 0.018) <= 0.0005, String(q.u));                     // QUAM:2012 A5: u(c₀) = 0,018 mg/L
  assert.equal(q.uy0Source, 'residual');
  assert.ok(Math.abs(q.uy0 - r.s / Math.sqrt(2)) < 1e-15);                     // s_{y/x}/√p
  assert.equal(q.nu, base.points.length - 2); assert.equal(q.nuBasis, 'regression_df');
  assert.equal(q.k, E.coverage(0.9545, q.nu, 'floor').k);
  assert.ok(q.k > 2.1);
  // p ta takroriy o'qish massiv sifatida: o'rtacha va p avtomatik
  const two = ev({ ...base, evaluation: { mode: 'inverse', y0: [y0 - 0.001, y0 + 0.001] } }).evaluation;
  assert.equal(two.p, 2); assert.ok(Math.abs(two.x0 - q.x0) < 1e-12 && Math.abs(two.u - q.u) < 1e-12);
  assert.equal(two.nu, q.nu);                                                  // p ta takror bo'lsa ham ν = N − 2
});

test('E.3.2 (10.3.2): x₀ = 0,980, u(x₀) = 0,005 → y₀ = 236,05, u(y₀) = 1,4 pmol/mol (gum-consistent)', () => {
  const q = ev(E32.runs.gum).evaluation;
  assert.ok(Math.abs(q.y0 - 236.05) <= 0.005 && Math.abs(q.u - 1.4) <= 0.05, `${q.y0} ${q.u}`);
  assert.equal(q.ref, 'ISO 28037:2026 §10.3, Formula (10)–(11)');
  assert.deepEqual(q.budget.map(x => x.id), ['a', 'b', 'cov', 'x0']);
  assert.equal(q.nu, Infinity);
});

test('b_zero: b = 0 da teskari baholash bajarilmaydi (aniq xato); to\'g\'ri baholash ishlaydi', () => {
  const flat = { format: 'uc-regression/1', method: 'WLS', points: [1, 2, 3, 4].map(x => ({ x, y: 5, uy: 0.1 })) };
  const inv = ev({ ...flat, evaluation: { mode: 'inverse', y0: 5, uy0: 0.1 } });
  assert.equal(inv.error, undefined);
  assert.equal(inv.params[1].value, 0);
  assert.equal(inv.evaluation.error, 'b_zero');
  assert.ok(E.EVALUATION_ERRORS.includes('b_zero'));
  assert.equal(ev({ ...flat, evaluation: { mode: 'forward', x0: 2 } }).evaluation.error, undefined);
  assert.equal(ev(E22.input).evaluation.error, undefined);                     // salbiy: b ≠ 0
});

test('chi2_failed: χ² testi o\'tmasa ogohlantirish (§10.2 NOTE 4); o\'tsa — yo\'q; evaluation yo\'q bo\'lsa — yo\'q', () => {
  const s = clone(E22.input); s.points.forEach(p => { p.uy = p.uy / 20; });
  const r = ev(s);
  assert.equal(r.chi2.pass, false);
  const w = r.warnings.find(x => x.code === 'chi2_failed');
  assert.ok(w && /§10\.2 NOTE 4/.test(w.ref));
  assert.ok(r.evaluation.x0 > 0);                                             // natija bloklanmaydi
  delete s.evaluation;
  assert.ok(!codes(ev(s)).includes('chi2_failed'));
  assert.ok(!codes(ev(E22.input)).includes('chi2_failed'));
});

test('x0_extrapolation: y₀ kalibrlash nuqtalari y-diapazonidan tashqarida (loyiha qoidasi); ichida — yo\'q', () => {
  const s = clone(E22.input); s.evaluation = { mode: 'inverse', y0: 6, uy0: 0.005 };
  const w = ev(s).warnings.find(x => x.code === 'x0_extrapolation');
  assert.ok(w && /^project-rule/.test(w.ref));
  assert.ok(!codes(ev(E22.input)).includes('x0_extrapolation'));
  const f = clone(E22.input); f.evaluation = { mode: 'forward', x0: 9 };
  assert.ok(codes(ev(f)).includes('x0_extrapolation'));
});

test('xatolar: noma\'lum rejim, polinom, u(y₀) yo\'q (WLS) — evaluation.error; asosiy natija saqlanadi', () => {
  const s = clone(E22.input);
  s.evaluation = { mode: 'both' };
  assert.equal(ev(s).evaluation.error, 'evaluation_bad_mode');
  s.evaluation = { mode: 'inverse', y0: 3.5 };
  assert.equal(ev(s).evaluation.error, 'regression_need_uy0');                 // 0 deb olinmaydi
  s.evaluation = { mode: 'inverse', y0: 3.5, uy0: 0.005 }; s.model = { degree: 2 };
  const r = ev(s);
  assert.equal(r.evaluation.error, 'evaluation_degree');
  assert.equal(r.params.length, 3);
});

test('evaluation yo\'q — natijada maydon yo\'q; kirish obyekti o\'zgarmaydi', () => {
  const s = clone(E22.input); delete s.evaluation;
  assert.ok(!('evaluation' in ev(s)));
  const withEv = clone(E22.input), copy = clone(withEv);
  Object.freeze(withEv.evaluation); Object.freeze(withEv.points);
  ev(withEv);
  assert.deepEqual(withEv, copy);
});

test('x_ref siljishi natijani o\'zgartirmaydi', () => {
  const s = clone(E22.input); s.model = { degree: 1, xRef: 2 };
  const a = ev(E22.input).evaluation, b = ev(s).evaluation;
  assert.ok(Math.abs(a.x0 - b.x0) < 1e-12 && Math.abs(a.u / b.u - 1) < 1e-10);
});

/* ── ν uchun YAGONA qoida (egasi qarori 2026-11-29): Welch–Satterthwaite, komponentlar guruhlab (JCGM 100:2008 G.4.1);
      karta (evaluation) va jadval (inverse / predictions) bitta funksiyadan — k farq qilmaydi ── */
const sameAsTable = (spec, ev, inv) => {
  const r = E.evaluate({ ...spec, evaluation: ev, inverse: [inv] });
  const q = r.evaluation, t = r.inverse[0];
  assert.equal(q.nu, t.nu); assert.equal(q.k, t.k); assert.equal(q.U, t.U); assert.equal(q.x0, t.x0); assert.equal(q.u, t.u);
  return r;
};

test('(a) QUAM A5: u(y₀) = s/√p — regressiya bloki bilan bitta dispersiya bahosi: ν = N − 2; k jadvaldagi (mavjud keys) bilan aynan bir xil', () => {
  const base = clone(A5.modelSpec), N = base.points.length;
  const fit = ev(base), y0 = fit.params[0].value + fit.params[1].value * 0.26;
  const r = sameAsTable(base, { mode: 'inverse', y0, p: 2 }, { y0, p: 2 }), q = r.evaluation;
  assert.equal(q.nu, N - 2); assert.equal(q.nuBasis, 'regression_df');
  assert.equal(q.k, E.coverage(0.9545, N - 2, 'floor').k);
  assert.deepEqual(q.nuComponents.map(c => [c.id, c.nu]), [['regression', N - 2]]);       // y₀ alohida komponent emas
  assert.equal(q.k, ev({ ...base, inverse: [{ y0, p: 2 }] }).inverse[0].k);               // mavjud keys yo'li
});

test('(b) u(y₀) mustaqil, p = 3: ikki komponentli W–S — ν_eff = u⁴/(u_reg⁴/(N − 2) + u_y0⁴/(p − 1)); k = t(⌊ν_eff⌋)', () => {
  const base = clone(A5.modelSpec), N = base.points.length;
  const fit = ev(base), y0 = fit.params[0].value + fit.params[1].value * 0.26;
  const readings = [y0 - 0.002, y0, y0 + 0.002], uy0 = 0.002 / Math.sqrt(3);
  const r = sameAsTable(base, { mode: 'inverse', y0: readings, uy0 }, { y0: readings, uy0 }), q = r.evaluation;
  assert.equal(q.p, 3); assert.equal(q.uy0Source, 'given'); assert.equal(q.nuBasis, 'welch');
  const [a, b] = r.params, ca = -1 / b.value, cb = -(q.y0 - a.value) / b.value ** 2, cy = 1 / b.value;
  const reg = ca * ca * a.u ** 2 + cb * cb * b.u ** 2 + 2 * ca * cb * r.covariance[0][1];   // BITTA komponent (kovariatsiya hadi bilan)
  const obs = cy * cy * uy0 * uy0;
  const nuEff = (reg + obs) ** 2 / (reg ** 2 / (N - 2) + obs ** 2 / 2);
  assert.ok(Math.abs(q.nu / nuEff - 1) < 1e-10, `${q.nu} ${nuEff}`);
  assert.ok(q.nu > 2 && q.nu < N - 2 + 2);
  assert.equal(q.k, E.coverage(0.9545, q.nu, 'floor').k);
  assert.deepEqual(q.nuComponents.map(c => [c.id, c.nu]), [['regression', N - 2], ['y0', 2]]);
  assert.ok(Math.abs(q.nuComponents[0].u2 / reg - 1) < 1e-10 && Math.abs(q.nuComponents[1].u2 / obs - 1) < 1e-10);
  // bitta o'qish (p = 1) va mustaqil u(y₀) — B tur: ν_y0 = ∞
  const one = sameAsTable(base, { mode: 'inverse', y0, uy0 }, { y0, uy0 }).evaluation;
  assert.deepEqual(one.nuComponents.map(c => c.nu), [N - 2, Infinity]);
  assert.ok(one.nu > N - 2);
});

test('(c) WLS + B tur u(y₀): barcha komponentlar ν = ∞ → k = 2 (normal kvantil); karta = jadval', () => {
  const s = clone(E22.input); delete s.evaluation; delete s.inverse;
  const q = sameAsTable(s, { mode: 'inverse', y0: 3.5, uy0: 0.005 }, { y0: 3.5, uy0: 0.005 }).evaluation;
  assert.equal(q.nu, Infinity); assert.equal(q.nuBasis, 'infinite');
  assert.equal(q.k.toFixed(4), '2.0000');
  assert.deepEqual(q.nuComponents.map(c => c.nu), [Infinity, Infinity]);
});

test('to\'g\'ri baholash: karta = jadval (predictions); u(x₀) — B tur (ν = ∞): OLS da ν_eff ≥ N − 2', () => {
  const base = clone(A5.modelSpec), N = base.points.length;
  const r = E.evaluate({ ...base, evaluation: { mode: 'forward', x0: 0.4, ux0: 0.01 }, predict: [{ x: 0.4, ux: 0.01 }] });
  const q = r.evaluation, t = r.predictions[0];
  assert.equal(q.nu, t.nu); assert.equal(q.k, t.k); assert.equal(q.U, t.U);
  assert.ok(q.nu >= N - 2 && isFinite(q.nu));
  const plain = E.evaluate({ ...base, evaluation: { mode: 'forward', x0: 0.4 }, predict: [0.4] });
  assert.equal(plain.evaluation.nu, N - 2); assert.equal(plain.evaluation.k, plain.predictions[0].k);
});
