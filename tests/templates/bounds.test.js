/* P24 — shablonda fizik chegara: ixtiyoriy `settings.physicalBounds` va `outputs[j].settings.physicalBounds`
   (egasi qarori 2026-12-07). Shablon qiymati — standart, foydalanuvchi qiymati ustun; `locked` ro'yxatida `settings`
   bo'lsa (APPROVED) — qulflangan; ichki (builtin) shablonlarda qiymat YO'Q. Chegara faqat LPU → MCM qaror qoidasining
   (c) shartiga ta'sir qiladi (JCGM 101:2008 §5.7, §5.8) — y, U o'zgarmaydi. Sintetik sonlar (tenglik / qoida testi). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('../../src/templates/interpreter.js');
const E = require('../../src/engine/index.js');
const { schema, templates, byId } = require('./lib.js');

const t3 = s => ({ uz: s, ru: s, en: s });
const clone = o => JSON.parse(JSON.stringify(o));
function tpl(extra) {
  return {
    schemaVersion: 'uc-template/1', id: 'HAND-PB', version: '0.1.0', status: 'DRAFT', domain: 'TESTING', section: 'general',
    evaluationMode: 'GUM_BOTTOM_UP', title: t3('purity'), standards: [], ref: 'tests/templates/bounds.test.js',
    measurand: { symbol: 'w', name: t3('w'), unit: '%' }, model: { formula: 'w = a + b' },
    inputs: [{ symbol: 'a', name: t3('a'), unit: '%', kind: 'observation' }, { symbol: 'b', name: t3('b'), unit: '%', kind: 'observation' }],
    typeBSources: ['a', 'b'].map(x => ({ id: x + '_cert', input: x, name: t3('cert ' + x), kind: 'certificate', distribution: 'normal', halfWidth: null, k: null, unit: '%', correlated: false, hint: t3('h') })),
    ...extra,
  };
}
const data = extra => ({ observations: { a: [99.0], b: [0.99] }, sources: { a_cert: { halfWidth: 0.02, k: 2 }, b_cert: { halfWidth: 0.02, k: 2 } }, settings: { paired: false }, ...extra });   // y = 99,99; U ≈ 0,028

test('sxema va semantik tekshiruv: chegara ixtiyoriy; quyi ≥ yuqori, son emas, ortiqcha kalit — xato; ichki shablonda qiymat taqiqlangan', () => {
  assert.deepEqual(T.checkTemplate(tpl(), schema).errors, []);
  for (const pb of [{ lower: 0, upper: 100 }, { upper: 100 }, { lower: 0 }]) assert.deepEqual(T.checkTemplate(tpl({ settings: { physicalBounds: pb } }), schema).errors, [], JSON.stringify(pb));
  assert.ok(T.checkTemplate(tpl({ settings: { physicalBounds: { lower: 100, upper: 0 } } }), schema).errors.some(e => /physicalBounds: lower must be less than upper/.test(e)));
  assert.ok(T.checkTemplate(tpl({ settings: { physicalBounds: { lower: 5, upper: 5 } } }), schema).errors.length > 0);
  assert.ok(T.checkTemplate(tpl({ settings: { physicalBounds: { lower: 'abc' } } }), schema).errors.some(e => /^schema /.test(e)));
  assert.ok(T.checkTemplate(tpl({ settings: { physicalBounds: { lower: 0, max: 1 } } }), schema).errors.some(e => /^schema /.test(e)));
  const mv = tpl({ outputs: [{ symbol: 'd', name: t3('d'), formula: 'd = a - b', unit: '%', settings: { physicalBounds: { lower: 2, upper: 1 } } }] });
  assert.ok(T.checkTemplate(mv, schema).errors.some(e => /outputs\[0\]\.settings\.physicalBounds/.test(e)));
  assert.ok(T.checkTemplate(tpl({ settings: { physicalBounds: { upper: 100 } } }), schema, { builtin: true }).errors.some(e => /not allowed in builtin/.test(e)));
});

test('ichki shablonlarning hech birida fizik chegara qiymati yo\'q (1-to\'lqin qoidasi: raqam qo\'shilmaydi)', () => {
  assert.ok(templates.length >= 35);
  for (const { file, tpl: t } of templates) {
    assert.equal(/physicalBounds/.test(JSON.stringify(t)), false, file);
    assert.deepEqual(T.checkTemplate(t, schema, { builtin: true }).errors, [], file);
  }
});

test('interpreter: shablon qiymati — standart; foydalanuvchi qiymati ustun; chegara faqat MCM qaroriga ta\'sir qiladi (y, U bir xil)', () => {
  const base = T.evaluateTemplate(tpl(), data()).result;
  assert.equal(base.mcm.required, false);
  assert.ok(!('physicalBounds' in base));
  const withTpl = T.buildState(tpl({ settings: { physicalBounds: { upper: 100 } } }), data());
  assert.deepEqual(withTpl.state.settings.physicalBounds, { upper: 100 });
  assert.ok(!withTpl.state.template.boundsLocked);
  const r = T.evaluateState(withTpl.state).result;
  assert.deepEqual(r.mcm.reasons.map(x => [x.code, x.source, x.bound]), [['c', 'upper', 100]]);     // |99,99 − 100| = 0,01 < U
  assert.deepEqual([r.y, r.uc, r.U, r.k], [base.y, base.uc, base.U, base.k]);
  // foydalanuvchi qiymati ustun (data.settings); keyin UI holatida o'zgartirish ham shu maydonda
  const own = T.buildState(tpl({ settings: { physicalBounds: { upper: 100 } } }), data({ settings: { paired: false, physicalBounds: { upper: 200 } } }));
  assert.deepEqual(own.state.settings.physicalBounds, { upper: 200 });
  assert.equal(T.evaluateState(own.state).result.mcm.required, false);
  const edited = { ...withTpl.state, settings: { ...withTpl.state.settings, physicalBounds: { lower: 0, upper: 150 } } };
  assert.deepEqual(T.evaluateState(edited).result.physicalBounds, { lower: 0, upper: 150 });
});

test('qulf: APPROVED shablonda `locked` ro\'yxatida `settings` bo\'lsa — shablon qiymati qoladi (foydalanuvchiniki e\'tiborga olinmaydi), holatda boundsLocked belgisi; qulfda `settings` yo\'q bo\'lsa — foydalanuvchi qiymati', () => {
  const approved = extra => tpl({ status: 'APPROVED', settings: { physicalBounds: { upper: 100 } }, ...extra });
  const lk = T.buildState(approved({ locked: ['model', 'settings'] }), data({ settings: { paired: false, physicalBounds: { upper: 200 } } }), { allowMissing: true });
  assert.deepEqual(lk.state.settings.physicalBounds, { upper: 100 });
  assert.equal(lk.state.template.boundsLocked, true);
  const lk0 = T.buildState(tpl({ status: 'APPROVED', locked: ['settings'] }), data({ settings: { paired: false, physicalBounds: { upper: 200 } } }), { allowMissing: true });
  assert.equal('physicalBounds' in lk0.state.settings, false, 'qulflangan va shablonda chegara yo\'q — chegara yo\'q');
  const free = T.buildState(approved({ locked: ['model'] }), data({ settings: { paired: false, physicalBounds: { upper: 200 } } }), { allowMissing: true });
  assert.deepEqual(free.state.settings.physicalBounds, { upper: 200 });
  assert.ok(!free.state.template.boundsLocked);
});

test('ko\'p chiqishli shablon: asosiy chiqish — settings.physicalBounds, qo\'shimcha — outputs[j].settings.physicalBounds; foydalanuvchi qiymati (data.outputBounds) ustun', () => {
  const mv = tpl({ settings: { physicalBounds: { upper: 100 } }, outputs: [{ symbol: 'd', name: t3('d'), formula: 'd = a - b', unit: '%', settings: { physicalBounds: { lower: 98 } } }] });
  assert.deepEqual(T.checkTemplate(mv, schema).errors, []);
  const st = T.buildState(mv, data()).state;
  assert.deepEqual(st.outputs.map(o => o.settings), [{ physicalBounds: { upper: 100 } }, { physicalBounds: { lower: 98 } }]);
  const r = T.evaluateState(st).result;
  assert.equal(r.mode, 'MULTIVARIATE');
  assert.deepEqual(r.results.map(x => x.mcm.reasons.map(q => q.code)), [['c'], ['c']]);                // 99,99 ↔ 100; 98,01 ↔ 98
  const own = T.buildState(mv, data({ outputBounds: { d: { lower: 0 } } })).state;
  assert.deepEqual(own.outputs[1].settings, { physicalBounds: { lower: 0 } });
  assert.deepEqual(T.evaluateState(own).result.results.map(x => x.mcm.required), [true, false]);
  // MV-01 (ichki, chegarasiz): outputs da settings paydo bo'lmaydi — natija avvalgidek
  const b = T.buildState(byId['MV-01'], {}, { allowMissing: true, ui: true }).state;
  assert.ok(b.outputs.every(o => !('settings' in o)));
});

test('detachState: shablondan ajratilganda chegara saqlanadi — natija (jumladan mcm va physicalBounds) aynan bir xil; bitta va ko\'p chiqishli', () => {
  const one = T.buildState(tpl({ settings: { physicalBounds: { upper: 100 } } }), data()).state;
  const mv = T.buildState(tpl({ settings: { physicalBounds: { upper: 100 } }, outputs: [{ symbol: 'd', name: t3('d'), formula: 'd = a - b', unit: '%', settings: { physicalBounds: { lower: 98 } } }] }), data()).state;
  for (const st of [one, mv]) {
    const before = JSON.stringify(st);
    const ref = T.evaluateState(st).result;
    const d = T.detachState(st);
    assert.equal(JSON.stringify(st), before);
    assert.equal(d.template, null);
    const got = E.evaluate(d);
    assert.equal(JSON.stringify(got), JSON.stringify(ref));
    assert.ok(E.mcmRequired(got));
  }
  assert.deepEqual(T.detachState(one).settings.physicalBounds, { upper: 100 });
  assert.deepEqual(T.detachState(mv).outputs.map(o => o.settings), [{ physicalBounds: { upper: 100 } }, { physicalBounds: { lower: 98 } }]);
});
