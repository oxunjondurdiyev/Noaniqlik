/* ISO 13528:2022 — PT ballari (src/engine/pt/) manba misoli bilan solishtiruv (2026-12-09).
   Kutilgan qiymatlar FAQAT tests/fixtures/iso13528-2022/*.json dan (egasi nusxasidan ko'chirilgan; standart matni repoda yo'q).
   Formulalar: §9.4.1 (14), §9.5.1 (15), §9.6.1 (19), §9.7.1 (20) — Annex E.4 (Table E.6 / E.7) bilan verified.
   Talqin: z, z′, ζ — §9.4.2, §9.6.2 (≤ 2,0 qabul; 2,0 < |·| < 3,0 ogohlantirish; ≥ 3,0 harakat) — PT_LIMITS bilan mos.
   E_n: §9.7.2 va ISO/IEC 17043:2023 B.4.1.3 e) — |E_n| ≥ 1,0 harakat signali; loyiha qoidasi R-26 #1 (Eurachem) — |E_n| = 1,0
   qoniqarli. D-28 — egasi qarori 2026-12-09 (b): yangi seriyalar (`enRule: 'ISO 13528:2022'`) — §9.7.2; enRule yo'q — avvalgi qoida. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const E = require('../../src/engine/index.js');
const F = require('../tools/iso-fixture.js');

const fixtures = F.loadDir(path.join(__dirname, '../fixtures/iso13528-2022'), 'ISO 13528:2022');
const byId = Object.fromEntries(fixtures.map(f => [f.id, f]));

test('fixture\'lar: E.4', () => assert.deepEqual(Object.keys(byId), ['ISO13528-E.4']));
for (const fx of fixtures) F.register(test, fx, spec => E.evaluate(spec));

test('E.4: z baholari §9.4.2 bo\'yicha (|z| ≥ 3,0 — harakat; ≤ 2,0 — qabul)', () => {
  const r = E.evaluate(byId['ISO13528-E.4'].runs.main);
  const v = id => r.rounds.find(x => x.id === id).verdicts.z;
  for (const id of ['L04', 'L05', 'L23', 'L02', 'L15', 'L06', 'L09', 'L26', 'L12']) assert.equal(v(id), 'unsatisfactory', id);   // |z| ≥ 3,05
  for (const id of ['L03', 'L29', 'L07', 'L21', 'L25', 'L16', 'L08', 'L10', 'L24', 'L18', 'L28', 'L01']) assert.equal(v(id), 'satisfactory', id);
  assert.equal(r.rounds.length, 21);
});

test('chegaralar §9.4.2 / §9.6.2: |z| = 2,0 qabul, |z| = 3,0 harakat (ζ ham)', () => {
  assert.equal(E.verdictOf(2, 'z'), 'satisfactory');
  assert.equal(E.verdictOf(3, 'z'), 'unsatisfactory');
  assert.equal(E.verdictOf(-3, 'zeta'), 'unsatisfactory');
  assert.equal(E.verdictOf(2.5, 'zeta'), 'questionable');
});

test('E_n = 1,0 — ISO 13528 §9.7.2 / ISO/IEC 17043:2023 B.4.1.3 e) bo\'yicha harakat signali (D-28, egasi qarori 2026-12-09)', () => {
  const ISO = 'ISO 13528:2022';
  assert.equal(E.verdictOf(1, 'En', ISO), 'unsatisfactory');
  assert.equal(E.verdictOf(-1, 'En', ISO), 'unsatisfactory');
  assert.equal(E.verdictOf(1 - 1e-15, 'En', ISO), 'unsatisfactory');   // ikkilik arifmetikadagi "aynan 1" — 10⁻¹² tolerans
  assert.equal(E.verdictOf(0.99, 'En', ISO), 'satisfactory');
  assert.equal(E.verdictOf(1.2, 'En', ISO), 'unsatisfactory');
  // z, z′, ζ — qoida E_n dan boshqasiga ta'sir qilmaydi
  assert.equal(E.verdictOf(2, 'z', ISO), 'satisfactory');
  assert.equal(E.verdictOf(3, 'zeta', ISO), 'unsatisfactory');
});

test('D-28 legacy: enRule yo\'q seriya — avvalgi qoida (R-26 #1, |E_n| = 1 qoniqarli), natija va havola o\'zgarmagan', () => {
  assert.equal(E.verdictOf(1, 'En'), 'satisfactory');
  const round = { x: 10.4, xpt: 10, Ux: 0.3, Uxpt: 0.4, primary: 'En' };          // E_n = 0,4 / 0,5 = 0,8 ... aniq 1 uchun:
  const one = { x: 10.5, xpt: 10, Ux: 0.3, Uxpt: 0.4, primary: 'En' };            // E_n = 0,5 / 0,5 = 1
  const legacy = E.evaluatePT({ format: 'uc-pt/1', rounds: [round, one] });
  assert.equal(legacy.rounds[1].verdict, 'satisfactory');
  assert.equal(legacy.limitsRef, E.PT_LIMITS_REF);
  assert.equal('enRule' in legacy, false);
  const iso = E.evaluatePT({ format: 'uc-pt/1', enRule: 'ISO 13528:2022', rounds: [round, one] });
  assert.equal(iso.rounds[0].verdict, 'satisfactory');
  assert.equal(iso.rounds[1].verdict, 'unsatisfactory');
  assert.equal(iso.enRule, 'ISO 13528:2022');
  assert.equal(iso.limitsRef, E.PT_LIMITS_REF_ISO);
  assert.doesNotMatch(iso.limitsRef, /unverified/);
  const f = iso.findings.find(x => x.code === 'pt_unsatisfactory');
  assert.equal(f.ref, E.PT_LIMITS_REF_ISO);
  // ballar qoidaga bog'liq emas
  assert.deepEqual(iso.rounds.map(r => r.score), legacy.rounds.map(r => r.score));
});

test('D-28: noma\'lum enRule — xato (jimgina almashtirilmaydi)', () => {
  const r = E.evaluatePT({ format: 'uc-pt/1', enRule: 'ISO 13528:2015', rounds: [{ x: 1, xpt: 1, sigmaPt: 1 }] });
  assert.equal(r.error, 'pt_bad_spec');
});
