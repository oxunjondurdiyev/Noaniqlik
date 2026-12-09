/* P31: ISO 28037:2026 9-band — stimul va javob noaniqligi VA kovariatsiyasi (GGMR; src/engine/regression/ggmr.js).
   Manba misoli — E.5.2 (tests/fixtures/iso28037-2026/E.5.2.json; regression-iso28037.test.js ro'yxatdan o'tkazadi).
   Bu fayl — tuzilma testlari: covX / covY yo'q — avvalgi yo'l (bit darajasida); diagonal V da 9-band = 7-band (E.3.2);
   V musbat aniqlanmagan — xato (jimgina tuzatilmaydi); covX faqat WTLS + gum-consistent bilan. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../../src/engine/index.js');

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/iso28037-2026', f), 'utf8'));
const e32 = read('E.3.2.json'), e52 = read('E.5.2.json');
const clone = o => JSON.parse(JSON.stringify(o));
const diag = v => v.map((d, i) => v.map((_, j) => (i === j ? d : 0)));

test('covX / covY yo\'q — natija avvalgidek (fullCovariance maydoni yo\'q, 7-band havolasi)', () => {
  const r = E.evaluate(clone(e32.runs.gum));
  assert.equal(r.fullCovariance, undefined);
  assert.equal(r.uncertaintyRef, E.UNCERTAINTY_METHOD_REF['gum-consistent']);
});

test('diagonal V: 9-band (GGMR) natijasi 7-band (§7.2.1 + Annex F) bilan bir xil — E.3.2 (nisbiy ≤ 1e-9)', () => {
  const s7 = clone(e32.runs.gum);
  const s9 = clone(s7);
  s9.covX = diag(s9.points.map(p => p.ux * p.ux));
  s9.covY = diag(s9.points.map(p => p.uy * p.uy));
  const r7 = E.evaluate(s7), r9 = E.evaluate(s9);
  assert.equal(r9.error, undefined, r9.detail);
  assert.equal(r9.fullCovariance, true);
  assert.equal(r9.uncertaintyRef, E.FULL_COVARIANCE_REF);
  const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);
  for (let j = 0; j < 2; j++) {
    assert.ok(rel(r9.params[j].value, r7.params[j].value) < 1e-9, `p${j}`);
    assert.ok(rel(r9.params[j].u, r7.params[j].u) < 1e-9, `u${j}`);
  }
  assert.ok(rel(r9.covariance[0][1], r7.covariance[0][1]) < 1e-9, 'u(a, b)');
  assert.ok(rel(r9.chi2.obs, r7.chi2.obs) < 1e-9, 'χ²');
  assert.ok(rel(r9.evaluation.u, r7.evaluation.u) < 1e-9, 'u(y₀)');
});

test('E.5.2: noaniqliklarni 1,2 marta oshirish a, b ni o\'zgartirmaydi, χ² ni 1,44 marta kamaytiradi (§E.5.2.5)', () => {
  const a = E.evaluate(clone(e52.runs.scaled)), b = E.evaluate(clone(e52.runs.orig));
  assert.ok(Math.abs(a.params[0].value - b.params[0].value) < 1e-9);
  assert.ok(Math.abs(a.params[1].value - b.params[1].value) < 1e-10);
  assert.ok(Math.abs(b.chi2.obs / a.chi2.obs - 1.44) < 1e-9);
  assert.equal(a.chi2.pass, true);
  assert.equal(b.chi2.pass, false);
});

test('V musbat aniqlanmagan (manba matnini so\'zma-so\'z o\'qish: u(y_i)² = u(y_i, y_j)) — xato regression_bad_covariance', () => {
  const s = clone(e52.runs.orig);
  const m = s.points.length, c = 0.006 * 0.006;
  s.covY = Array.from({ length: m }, () => new Array(m).fill(c));
  const r = E.evaluate(s);
  assert.equal(r.error, 'regression_bad_covariance');
  assert.equal(r.detail, 'not_positive_definite');
});

test('covX: faqat WTLS + uncertaintyMethod gum-consistent; o\'lcham / simmetriya tekshiriladi; yo\'q tomoni — diag(u²) nuqtalardan', () => {
  const s = clone(e52.runs.orig);
  delete s.uncertaintyMethod;
  assert.equal(E.evaluate(s).error, 'regression_bad_method');
  const t = clone(e52.runs.orig);
  t.covX = t.covX.slice(1);
  assert.equal(E.evaluate(t).error, 'regression_bad_covariance');
  const u = clone(e52.runs.orig);
  u.covX[0][1] += 1e-9;
  assert.equal(E.evaluate(u).error, 'regression_bad_covariance');
  const v = clone(e52.runs.orig);
  delete v.covY;                                   // u(y_i) nuqtalarda yo'q — xato
  assert.equal(E.evaluate(v).error, 'regression_zero_u');
  v.points.forEach(p => { p.uy = 0.0085; });
  assert.equal(E.evaluate(v).error, undefined);
});
