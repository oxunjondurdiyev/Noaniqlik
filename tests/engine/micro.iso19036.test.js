/* P19: M8 — ISO 19036:2019 (mikrobiologiya, log₁₀ sanoq) ishlangan misollari.
   Kutilgan qiymatlar FAQAT tests/fixtures/iso19036-2019/*.json dan (egasi bergan litsenziyalangan nusxadan ko'chirilgan;
   standart matni repoda yo'q). Tolerans — manbadagi oxirgi xonaning 1/2 birligi; qiymat yoki tolerans "o'tsin" deb
   o'zgartirilmaydi — farq `discrepancy` + tests/cases/DISCREPANCIES.md (D-27) + todo-test. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const E = require('../../src/engine/index.js');
const { loadDir, register } = require('../tools/iso-fixture.js');

const fixtures = loadDir(path.join(__dirname, '../fixtures/iso19036-2019'), 'ISO 19036:2019');

test('fixture\'lar: Table 1, Annex A, 7-band, 8.3 misollari, 9.2', () => {
  assert.deepEqual(fixtures.map(f => f.id).sort(), ['ISO19036-7', 'ISO19036-8.3', 'ISO19036-9.2', 'ISO19036-A.1', 'ISO19036-T1']);
});

for (const fx of fixtures) register(test, fx, spec => E.evaluate(spec));

const S = 'ISO 19036:2019';
const base = { format: 'uc-micro/1', standard: S, technical: { s: 0.15 }, matrix: { u: 0.1 }, result: { value: 1e5, sumCounts: 110 } };

test('avvalgi (BETA) yo\'l: `standard` yo\'q — natija o\'zgarmagan, unverified; noma\'lum standart — xato', () => {
  const legacy = { format: 'uc-micro/1', result: { value: 1e5, sumCounts: 110 }, technical: { pairs: [[1e5, 1.2e5], [3e4, 2.5e4]] } };
  const r = E.evaluate(legacy);
  assert.equal(r.unverified, true); assert.equal(r.standard, undefined);
  assert.equal(E.evaluate({ ...legacy, standard: 'ISO 0000' }).error, 'micro_bad_spec');
});

test('yangi yo\'l: standart va havolalar, unverified = false, k = 2, yaxlitlash half_up (§9.1)', () => {
  const r = E.evaluate(base);
  assert.equal(r.standard, S); assert.equal(r.unverified, false); assert.equal(r.k, 2);
  assert.equal(r.rounding, 'half_up'); assert.equal(r.roundUp, false);
  assert.ok(r.standardRefs.includes('ISO 19036:2019 §8.2, Formula (5)'));
  assert.equal(E.evaluate({ ...base, settings: { k: 3 } }).error, 'micro_bad_data');
  assert.equal(E.evaluate({ ...base, settings: { rounding: 'up' } }).roundUp, true);
});

test('8.1.3: u_c = s_R — boshqa qismlar qo\'shilmaydi, info micro_basis_sr; tuzatish taqiqlangan', () => {
  const r = E.evaluate({ ...base, basis: 'sR', technical: { s: 0.3 } });
  assert.equal(r.uc, 0.3); assert.equal(r.U, 0.6); assert.equal(r.budget.length, 1);
  assert.ok(r.warnings.some(w => w.code === 'micro_basis_sr'));
});

test('8.1.2 NOTE: texnik qism hech qachon e\'tiborga olinmaydi; 1/5 chegarasidan katta qism qoladi', () => {
  const r = E.evaluate({ ...base, technical: { s: 0.02 }, settings: { neglectSmall: true } });
  assert.ok(!r.budget.find(b => b.id === 'technical').neglected);
  const ex4 = fixtures.find(f => f.id === 'ISO19036-8.3').runs.ex4;
  const n = E.evaluate({ ...ex4, settings: { neglectSmall: true } });   // u_matrix / u_tech = 0,204 > 0,2 — qoladi
  assert.ok(n.budget.every(b => !b.neglected));
});

test('MPN va u_Poisson birga emas; asbobiy usulda sanoq yo\'q; MPN — hamma probirka musbat — xato', () => {
  const tubes = [{ m: 1, n: 5, x: 4 }, { m: 0.1, n: 5, x: 0 }, { m: 0.01, n: 5, x: 1 }];
  assert.equal(E.evaluate({ ...base, mpn: { tubes } }).error, 'micro_bad_spec');
  const ins = E.evaluate({ format: 'uc-micro/1', standard: S, method: 'instrumental', technical: { s: 0.2 }, matrix: { u: 0.1 }, result: { value: 500 } });
  assert.equal(ins.uPoisson, null); assert.ok(Math.abs(ins.uc - Math.sqrt(0.05)) < 1e-15);
  assert.equal(E.evaluate({ format: 'uc-micro/1', standard: S, technical: { s: 0.2 }, mpn: { tubes: tubes.map(t => ({ ...t, x: t.n })) } }).error, 'micro_mpn_all_positive');
});

test('sanoq ma\'lumotida ogohlantirishlar: n < 10 namuna, ΣC < 30, portsiyalar < namunalar + 10', () => {
  const pairs = [[{ x: 1e4, sumCounts: 20 }, { x: 1.2e4, sumCounts: 40 }], [{ x: 3e4, sumCounts: 50 }, { x: 2.5e4, sumCounts: 45 }]];
  const r = E.evaluate({ ...base, technical: { pairs }, matrix: { groups: [[2e4, 2.2e4, 1.9e4]] } });
  const codes = r.warnings.map(w => w.code);
  for (const c of ['micro_few_samples', 'micro_data_low_count', 'micro_matrix_few_portions']) assert.ok(codes.includes(c), c);
});

test('LOQ dan past natija: loq berilmasa xato, berilsa y = null va "<" interval', () => {
  assert.equal(E.evaluate({ ...base, result: { value: 0, sumCounts: 0 } }).error, 'micro_need_loq');
  const r = E.evaluate({ ...base, result: { value: 0, sumCounts: 0, loq: 9.091 } });
  assert.equal(r.y, null); assert.equal(r.belowLoq, true); assert.equal(r.interval.low, 0);
  assert.ok(r.warnings.some(w => w.code === 'micro_below_loq'));
});
