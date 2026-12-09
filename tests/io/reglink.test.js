/* P27a — hisob hujjati `uc-calc/1`: regressiyadan olingan manbaning nusxa yozuvi (`typeB[].regression`) va chiqishga xos
   sozlamalar (`outputs[j].settings`: MPE, qaror qoidasi, CMC jadvali) hujjatda SAQLANADI:
   eksport → import → qayta hisob bit darajasida bir xil (egasi qarori Q-27c: nusxa — saqlangan regressiyaga murojaat yo'q).
   Sonlar: QUAM:2012 A5 egri chizig'i (tests/cases/quam/quam-a5-calibration.json) — yangi kutilgan son yo'q. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../src/engine/index.js');
const J = require('../../src/io/calc-json.js');
const C = require('../../src/storage/canonical.js');
const M = require('../../src/ui/reglink/model.js');

const A5 = require('../cases/quam/quam-a5-calibration.json').modelSpec;
const INV = y0 => ({ ...A5, evaluation: { mode: 'inverse', y0 } });
async function regRecord() {
  const spec = INV([0.0712, 0.0716]);
  const doc = await J.buildCalcDoc({ id: 'calc-reg', createdAt: '2026-12-08T00:00:00.000Z', input: spec, result: E.evaluate(spec) });
  return { id: 'r1', format: 'calc-doc/1', seriesId: 's1', revision: 2, title: 'Cd', mode: 'REGRESSION', doc };
}
async function roundTrip(input) {
  const result = E.evaluate(input);
  assert.ok(!result.error, result.error);
  const doc = await J.buildCalcDoc({ id: 'calc-gum', createdAt: '2026-12-08T00:00:00.000Z', input, result });
  const parsed = await J.parseCalcDoc(J.serializeCalcDoc(doc));
  assert.equal(parsed.ok, true, parsed.reason);
  const rep = J.reproduce(parsed, E.evaluate, E.ENGINE_VERSION);
  assert.deepEqual([rep.identical, rep.sameEngine, rep.maxRel], [true, true, 0]);
  assert.equal(C.canonicalizeJcs(C.portable(E.evaluate(parsed.input))), C.canonicalizeJcs(doc.result));
  return { doc, parsed, result };
}

test('regressiya nusxasi: hujjatda saqlanadi; eksport → import → qayta hisob bit darajasida; x₀ va u(x₀) matn orqali ham aynan', async () => {
  const rec = await regRecord();
  const g1 = M.snapshotOf(rec, E.evaluate).snapshot, g2 = M.snapshotOf(rec, E.evaluate, { y0: 0.15 }).snapshot;
  let st = { n: 1, params: ['c1', 'c2'], directions: [], measurements: { c1: [''], c2: [''] }, units: {}, model: { formula: 'd = c2 - c1', unit: 'mg/L' }, settings: { paired: false, P: 0.9545 }, covB: {}, typeB: [] };
  st = { ...st, ...M.applyPatch(st, 'c1', M.componentOf(g1, 'c1', 'Regressiya — Cd'), 'L1') };
  st = { ...st, ...M.applyPatch(st, 'c2', M.componentOf(g2, 'c2', 'Regressiya — Cd'), 'L2') };
  st.covB = { 'c1|c2': M.sharedPairs(st)[0].cov };
  delete st.combined;
  const { doc, parsed, result } = await roundTrip(st);
  const back = parsed.input.typeB.map(c => c.regression);
  assert.deepEqual(back, [g1, g2], 'nusxa yozuvi to\'liq saqlangan');
  assert.ok(Object.is(Number(parsed.input.measurements.c1[0]), g1.x0) && Object.is(parsed.input.typeB[0].halfWidth, g1.u));
  assert.deepEqual(doc.result.budget.filter(b => b.regression).map(b => b.regression.docHash), [rec.doc.hash, rec.doc.hash]);
  assert.ok(result.findings.some(f => f.code === 'regression_corr_unverified'));
  // hujjatda shaxsiy ma'lumot maydoni yo'q: nusxa kalitlari — ruxsat etilgan ro'yxat
  assert.deepEqual(Object.keys(back[0]).sort(), ['docHash', 'engineVersion', 'fit', 'id', 'method', 'mode', 'nu', 'nuBasis', 'p', 'revision', 'seriesId', 'title', 'u', 'uncertaintyMethod', 'unit', 'uy0', 'x0', 'y0'].sort());
  // nusxa — hisobning bir qismi: nusxasiz hujjat xeshi boshqa (izlanuvchanlik), lekin y, u_c, U — o'sha
  const plain = { ...st, typeB: st.typeB.map(c => { const { regression, ...rest } = c; void regression; return rest; }) };
  const r2 = E.evaluate(plain);
  assert.deepEqual([r2.y, r2.uc, r2.U, r2.k], [result.y, result.uc, result.U, result.k]);
});

test('chiqishga xos sozlamalar (MPE, qaror qoidasi, CMC jadvali): hujjatda saqlanadi va qayta hisobda o\'sha `decision` / `cmcCheck`', async () => {
  const N1 = p => ({ name: 'u(' + p + ')', param: p, halfWidth: 1, distribution: 'normal', k: 1 });
  const st = { n: 1, params: ['X1', 'X2', 'X3'], directions: [], measurements: { X1: [0], X2: [0], X3: [0] }, model: { formula: 'Y1 = X1 + X3', unit: 'g' },
    outputs: [{ formula: 'Y1 = X1 + X3', unit: 'g', settings: { mpe: 5, modelKind: 'error', decisionRule: 'simple' } },
      { formula: 'Y2 = X2 + X3', unit: 'mL', settings: { cmcRows: [{ id: 'r1', quantity: 'Q', min: -10, max: 10, unit: 'mL', type: 'abs', value: 5 }], cmcX: 0 } }],
    settings: { paired: false, P: 0.95 }, covB: {}, typeB: ['X1', 'X2', 'X3'].map(N1) };
  const { parsed, result } = await roundTrip(st);
  assert.deepEqual(parsed.input.outputs.map(o => o.settings), st.outputs.map(o => o.settings));
  const again = E.evaluate(parsed.input);
  assert.deepEqual(again.results.map(o => [o.decision && o.decision.verdict, o.cmcCheck && o.cmcCheck.below]), result.results.map(o => [o.decision && o.decision.verdict, o.cmcCheck && o.cmcCheck.below]));
  assert.equal(again.results[0].decision.verdict, 'pass');
  assert.equal(again.results[1].cmcCheck.below, true);
});
