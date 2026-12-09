/* P20 (audit 21.11.2026, MET-01) — LPU → MCM avtomatik qaror qoidasi (src/engine/mcm-decision.js) va linter M5.
   Chegaralar (|c_i|u(x_i)/u_c > 0,50; ν_eff < 6) — LOYIHA QARORI (egasi, 2026-11-21), me'yoriy son emas: bu testlar
   qoidaning o'zini tekshiradi (manba — egasi qarori matni); sonli natijalar (y, u_c, U …) bu modulda hisoblanmaydi.
   Zichlik namunasi uchun kutilgan qiymatlar egasi topshirig'idan: sabab (b), V manbasi, nisbat ≈ 0,917
   (dispersiya ulushi 84,0 %) — √0,840 = 0,917. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const E = require('../../src/engine/index.js');
const DENS = require('../cases/excel/excel-density.json');

const ROOT = path.join(__dirname, '..', '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/data/presets.js'), 'utf8'), ctx);
const PRESETS = JSON.parse(JSON.stringify(ctx.window.PRESETS));

const state = (o) => ({ format: 'calc-state/v2', state: {
  params: o.params, measurements: o.measurements, directions: [], model: { formula: o.formula, unit: o.unit || '' },
  settings: { paired: false, P: 0.9545, ...(o.settings || {}) }, covB: {}, typeB: o.typeB || [] } });
const linear = (typeB, settings) => state({ params: ['X1', 'X2'], measurements: { X1: [10], X2: [5] }, formula: 'Y = X1 + X2', typeB, settings });
const NORMAL = [
  { name: 'cert 1', param: 'X1', halfWidth: 0.02, distribution: 'normal', k: 2 },
  { name: 'cert 2', param: 'X2', halfWidth: 0.02, distribution: 'normal', k: 2 },
];

test('zichlik namunasi (preset density): required = true, sabab (b), V manbasi, nisbat ≈ 0,917 (ulush 84,0 %)', () => {
  const pd = PRESETS.density;
  const r = E.evaluate(state({ params: pd.params, measurements: pd.sampleData, formula: pd.formula, unit: pd.unit, typeB: pd.typeBComponents,
    settings: { paired: true } }));   // ilovaning standart holati (src/js/state.js): paired = true, P = 0,9545
  assert.ok(!r.error, r.error);
  assert.equal(r.mcm.required, true);
  const b = r.mcm.reasons.filter(x => x.code === 'b');
  assert.equal(b.length, 1);
  assert.equal(b[0].param, 'V');
  assert.equal(b[0].source, 'Glassware tolerance');
  assert.equal(b[0].threshold, 0.5);
  assert.ok(Math.abs(b[0].value - 0.917) < 5e-4, String(b[0].value));
  const row = r.budget.find(x => x.name === 'Glassware tolerance');
  assert.ok(Math.abs(row.share - 84.0) < 0.05, String(row.share));               // dispersiya ulushi — nisbat emas
  assert.ok(Math.abs(b[0].value - Math.sqrt(row.share / 100)) < 1e-12);
  assert.match(b[0].ref, /JCGM 101:2008 §5\.7/);
  // A1 (dispersiya ulushi > 90 %) o'zgarmagan: 84 % da chiqmaydi
  assert.ok(!r.findings.some(f => f.code === 'dominant_source'));
});

test('etalon Excel zichlik nuqtasi: (b), V; sonli natija mcm qo\'shilishi bilan o\'zgarmagan', () => {
  const r = E.evaluate(DENS.modelSpec);
  assert.equal(r.mcm.required, true);
  assert.deepEqual(r.mcm.reasons.map(x => [x.code, x.param]), [['b', 'V']]);
  assert.ok(Math.abs(r.mcm.reasons[0].value - 0.917) < 5e-4);
});

test('faqat normal manbali chiziqli model: required = false, sabablar bo\'sh', () => {
  const r = E.evaluate(linear(NORMAL));
  assert.ok(!r.error, r.error);
  assert.deepEqual(r.mcm, { required: false, reasons: [] });
});

test('(b): chegara — nisbat 0,50 (dispersiya ulushi 25 %): undan pastda yo\'q, yuqorida bor; normal manba hech qachon (b) emas', () => {
  // u_rect = a/√3; u_norm = 0,01·√2 (ikki manba). nisbat = u_rect / √(u_rect² + 2·0,01²)
  const withRect = a => E.evaluate(linear([...NORMAL, { name: 'rect', param: 'X1', halfWidth: a, distribution: 'rect' }])).mcm;
  const below = withRect(0.012);    // u = 0,00693 → nisbat 0,44
  const above = withRect(0.016);    // u = 0,00924 → nisbat 0,547
  assert.equal(below.required, false);
  assert.equal(above.required, true);
  assert.equal(above.reasons[0].code, 'b');
  assert.ok(above.reasons[0].value > 0.5 && above.reasons[0].value < 0.6);
  // ustun, lekin NORMAL manba — (b) emas
  const dom = E.evaluate(linear([{ name: 'big', param: 'X1', halfWidth: 1, distribution: 'normal', k: 2 }, NORMAL[1]])).mcm;
  assert.equal(dom.required, false);
  for (const d of ['rect', 'ushape', 'triang', 'resol']) {
    const m = E.evaluate(linear([{ name: 's', param: 'X1', halfWidth: 1, distribution: d }, NORMAL[1]])).mcm;
    assert.deepEqual(m.reasons.map(x => x.code), ['b'], d);
  }
});

test('(d): ν_eff = 4 → talab qilinadi; ν_eff ≥ 6 → (d) yo\'q', () => {
  const one = nu => E.evaluate(linear([{ ...NORMAL[0], nu }, { ...NORMAL[1], halfWidth: 0 }]));
  const r4 = one(4);
  assert.equal(r4.nuEff, 4);
  assert.deepEqual(r4.mcm.reasons.map(x => [x.code, x.value, x.threshold]), [['d', 4, 6]]);
  assert.equal(r4.mcm.required, true);
  assert.equal(one(6).mcm.required, false);
  assert.equal(one(5.9).mcm.required, true);
});

test('(c): fizik chegara — y = 99,95 %, upper = 100 %, U = 0,1 % → talab qilinadi; chegara uzoqda — yo\'q', () => {
  const spec = b => state({ params: ['w'], measurements: { w: [99.95] }, formula: 'Y = w', unit: '%',
    typeB: [{ name: 'cert', param: 'w', halfWidth: 0.1, distribution: 'normal', k: 2 }], settings: { kMethod: 'k2', physicalBounds: b } });
  const r = E.evaluate(spec({ upper: 100 }));
  assert.equal(r.y, 99.95);
  assert.ok(Math.abs(r.U - 0.1) < 1e-12);
  assert.equal(r.mcm.required, true);
  assert.equal(r.mcm.reasons.length, 1);
  assert.equal(r.mcm.reasons[0].code, 'c');
  assert.equal(r.mcm.reasons[0].source, 'upper');
  assert.ok(Math.abs(r.mcm.reasons[0].value - 0.05) < 1e-9);
  assert.equal(E.evaluate(spec({ upper: 101, lower: 0 })).mcm.required, false);
  assert.equal(E.evaluate(spec(undefined)).mcm.required, false);
  // sonli natija chegara berilishi bilan o'zgarmaydi
  const plain = E.evaluate(spec(undefined));
  for (const q of ['y', 'uc', 'U', 'k', 'nuEff']) assert.ok(Object.is(plain[q], r[q]), q);
});

test('(c): asimmetrik kirish taqsimoti (exp, lognorm)', () => {
  for (const d of ['exp', 'lognorm']) {
    const m = E.evaluate(linear([...NORMAL, { name: 'asym', param: 'X1', halfWidth: 0.001, distribution: d, k: 2 }])).mcm;
    assert.deepEqual(m.reasons.map(x => [x.code, x.value]), [['c', d]], d);
  }
});

test('(a): nochiziqli model (2-tartibli hadlar indeksi > 0,01) va c_i = 0', () => {
  // Y = X1² , X1 = 0 atrofida: c = 0, faqat 2-tartibli had
  const zero = E.evaluate(state({ params: ['X1'], measurements: { X1: [0] }, formula: 'Y = X1^2',
    typeB: [{ name: 'n', param: 'X1', halfWidth: 0.2, distribution: 'normal', k: 2 }] }));
  assert.ok(zero.mcm.required);
  assert.ok(zero.mcm.reasons.some(x => x.code === 'a' && x.param === 'X1'));
  const curved = E.evaluate(state({ params: ['X1'], measurements: { X1: [1] }, formula: 'Y = X1^2',
    typeB: [{ name: 'n', param: 'X1', halfWidth: 1, distribution: 'normal', k: 2 }] }));
  const a = curved.mcm.reasons.find(x => x.code === 'a');
  assert.ok(a && a.value > 0.01 && a.threshold === 0.01, JSON.stringify(curved.mcm));
  assert.equal(a.value, curved.secondOrder.index);
});

test('mcmDecision sof funksiya: xato / bo\'sh natijada required = false; natijani o\'zgartirmaydi', () => {
  assert.deepEqual(E.mcmDecision({ error: 'x' }), { required: false, reasons: [] });
  assert.deepEqual(E.mcmDecision(null), { required: false, reasons: [] });
  const r = E.evaluate(DENS.modelSpec);
  const copy = JSON.stringify(r);
  assert.deepEqual(E.mcmDecision(r, {}), r.mcm);
  assert.equal(JSON.stringify(r), copy);
  assert.deepEqual(E.MCM_THRESHOLDS, { ratio: 0.5, nuEff: 6 });
});

test('mcmState: pending / failed / not_converged / validated / rejected / performed; mcmMissing', () => {
  const req = { mcm: { required: true, reasons: [{ code: 'd' }] } };
  assert.equal(E.mcmState({ mcm: { required: false, reasons: [] } }, null), 'not_required');
  assert.equal(E.mcmState({}, null), 'not_required');
  assert.equal(E.mcmState(req, null), 'pending');
  assert.equal(E.mcmState(req, { error: 'mc_nonnormal_correlation' }), 'failed');
  assert.equal(E.mcmState(req, { validated: true, adaptive: { enabled: true, reachedMax: true, converged: false } }), 'not_converged');
  assert.equal(E.mcmState(req, { validated: true, adaptive: { enabled: true, converged: true } }), 'validated');
  assert.equal(E.mcmState(req, { validated: false, adaptive: { enabled: true, converged: true } }), 'rejected');
  assert.equal(E.mcmState(req, { validated: null, adaptive: { enabled: false }, validation: { requested: false } }), 'performed');
  assert.equal(E.mcmMissing(req, null), true);
  assert.equal(E.mcmMissing(req, { error: 'x' }), true);
  assert.equal(E.mcmMissing(req, { validated: false }), false);
});

test('linter M5 mcm_required: evaluate() chiqarmaydi; lintMcm — natija yo\'q bo\'lsa warning, bor bo\'lsa yo\'q', () => {
  const r = E.evaluate(DENS.modelSpec);
  assert.ok(!r.findings.some(f => f.code === 'mcm_required'));              // dvigatel natijasidagi topilmalar o'zgarmagan
  const miss = E.lintMcm(r, null);
  assert.equal(miss.length, 1);
  assert.deepEqual([miss[0].rule, miss[0].code, miss[0].severity, miss[0].mode, miss[0].value], ['M5', 'mcm_required', 'warning', 'GUM', 'b']);
  assert.match(miss[0].ref, /JCGM 101:2008 §5\.7/);
  assert.equal(E.lintMcm(r, { error: 'mc_cancelled' }).length, 1);
  assert.deepEqual(E.lintMcm(r, { validated: true, adaptive: { enabled: true, converged: true } }), []);   // salbiy: MCM bajarilgan
  assert.deepEqual(E.lintMcm(E.evaluate(linear(NORMAL)), null), []);                                        // salbiy: talab qilinmaydi
  assert.equal(E.FINDING_CODES.mcm_required.rule, 'M5');
});

/* ---------------------------------------------------------------------------------------------------------------------
   P24 (2.18.0) — fizik chegara (settings.physicalBounds; JCGM 101:2008 §5.7, §5.8 — (c) shart), ko'p chiqishli va
   oshkormas modelda MCM qarori. Kutilgan qiymatlar — qoidaning o'zi (egasi qarorlari 2026-12-07): bu yerda yangi son
   hisoblanmaydi (y, U — dvigatelning o'zgarmagan natijasi; JCGM 102:2011 §9.2.2 va §9.5 misollari — tests/cases/jcgm102/).
--------------------------------------------------------------------------------------------------------------------- */
const case102 = id => JSON.parse(JSON.stringify(require('../cases/jcgm102/' + id + '.json').modelSpec));

test('P24 physicalBoundsOf: yo\'q ≡ null; matn → son (o\'nlik vergul ham); bitta chegara; quyi ≥ yuqori va son bo\'lmagan qiymat — xato', () => {
  assert.equal(E.physicalBoundsOf({}), null);
  assert.equal(E.physicalBoundsOf(undefined), null);
  assert.equal(E.physicalBoundsOf({ physicalBounds: null }), null);
  assert.equal(E.physicalBoundsOf({ physicalBounds: {} }), null);
  assert.equal(E.physicalBoundsOf({ physicalBounds: { lower: '', upper: '  ' } }), null);
  assert.deepEqual(E.physicalBoundsOf({ physicalBounds: { lower: '0', upper: '1,5' } }), { lower: 0, upper: 1.5 });
  assert.deepEqual(E.physicalBoundsOf({ physicalBounds: { lower: 0 } }), { lower: 0 });
  assert.deepEqual(E.physicalBoundsOf({ physicalBounds: { upper: '100' } }), { upper: 100 });
  assert.deepEqual(E.physicalBoundsOf({ physicalBounds: { lower: 'abc' } }), { error: 'bad_physical_bounds', detail: 'lower' });
  assert.deepEqual(E.physicalBoundsOf({ physicalBounds: { upper: Infinity } }), { error: 'bad_physical_bounds', detail: 'upper' });
  assert.deepEqual(E.physicalBoundsOf({ physicalBounds: { lower: 1, upper: 1 } }), { error: 'bad_physical_bounds', detail: 'order' });
  assert.deepEqual(E.physicalBoundsOf({ physicalBounds: { lower: 2, upper: 1 } }), { error: 'bad_physical_bounds', detail: 'order' });
});

test('P24 evaluate: chegara faqat (c) ga ta\'sir qiladi — y, u_c, U, k, byudjet bit darajasida o\'zgarmaydi; matn chegarasi; quyi ≥ yuqori — xato; chegarasiz natijada physicalBounds maydoni yo\'q', () => {
  const base = E.evaluate(linear(NORMAL));
  assert.ok(!('physicalBounds' in base));
  assert.equal(base.mcm.required, false);
  const far = E.evaluate(linear(NORMAL, { physicalBounds: { lower: '0', upper: '100' } }));
  assert.equal(far.mcm.required, false);
  assert.deepEqual(far.physicalBounds, { lower: 0, upper: 100 });
  const near = E.evaluate(linear(NORMAL, { physicalBounds: { upper: '15,01' } }));      // |y − 15,01| = 0,01 < U
  assert.equal(near.mcm.required, true);
  assert.deepEqual(near.mcm.reasons.map(x => [x.code, x.source, x.bound]), [['c', 'upper', 15.01]]);
  assert.ok(near.mcm.reasons[0].value < near.mcm.reasons[0].threshold);
  assert.equal(near.mcm.reasons[0].threshold, near.U);
  const strip = r => { const o = JSON.parse(JSON.stringify(r)); delete o.mcm; delete o.physicalBounds; o.findings = o.findings.filter(f => f.rule !== 'PB1'); return JSON.stringify(o); };
  assert.equal(strip(far), strip(base));
  assert.equal(strip(near), strip(base));
  assert.deepEqual(E.evaluate(linear(NORMAL, { physicalBounds: { lower: 20, upper: 10 } })).error, 'bad_physical_bounds');
  assert.equal(E.evaluate(linear(NORMAL, { physicalBounds: { lower: 'x' } })).detail, 'lower');
});

test('P24 linter PB1 y_outside_bounds: y chegaradan tashqarida — warning (project-rule); ichida va chegarasiz — yo\'q; MCM ham talab qilinadi yoki yo\'q — |y − chegara| < U bo\'yicha', () => {
  const out = E.evaluate(linear(NORMAL, { physicalBounds: { lower: 16 } }));            // y = 15 < 16
  const f = out.findings.filter(x => x.code === 'y_outside_bounds');
  assert.equal(f.length, 1);
  assert.deepEqual([f[0].rule, f[0].severity, f[0].mode], ['PB1', 'warning', 'GUM']);
  assert.match(f[0].ref, /^project-rule/);
  assert.equal(out.mcm.required, false, '|y − 16| = 1 > U — (c) alohida mezon');
  const out2 = E.evaluate(linear(NORMAL, { physicalBounds: { upper: 14.99 } }));
  assert.equal(out2.findings.filter(x => x.code === 'y_outside_bounds').length, 1);
  assert.equal(out2.mcm.required, true);
  for (const s of [undefined, { physicalBounds: { lower: 0, upper: 100 } }, { physicalBounds: { lower: 15 } }]) {    // salbiy (chegaraning o'zi — ichkarida)
    assert.equal(E.evaluate(linear(NORMAL, s)).findings.some(x => x.code === 'y_outside_bounds'), false);
  }
  assert.equal(E.FINDING_CODES.y_outside_bounds.rule, 'PB1');
});

test('P24 ko\'p chiqishli model (JCGM 102:2011 §9.2.2): chegarasiz — talab qilinmaydi, qatnashmagan kirish uchun "(a) c = 0" yo\'q (egasi qarori 2026-12-07); chiqishga xos chegara → (c), faqat o\'sha chiqishda', () => {
  const spec = case102('jcgm102-9-2-2-guf');
  const r0 = E.evaluate(spec);
  assert.equal(r0.mode, 'MULTIVARIATE');
  assert.deepEqual(r0.results.map(x => x.mcm), [{ required: false, reasons: [] }, { required: false, reasons: [] }]);
  assert.ok(r0.results[0].findings.some(f => f.code === 'c_zero' && f.param === 'X2'), 'bir o\'lchovli natijaning o\'zida c = 0 bor — filtr faqat MCM sabablariga');
  assert.equal(E.mcmRequired(r0), false);
  assert.equal(E.mcmState(r0, null), 'not_required');
  spec.state.outputs[1].settings = { physicalBounds: { lower: '-1,5' } };                // Y2 = 0, U = 2,77 → |y − (−1,5)| < U
  const r = E.evaluate(spec);
  assert.equal(r.results[0].mcm.required, false);
  assert.deepEqual(r.results[1].mcm.reasons.map(x => [x.code, x.source, x.bound]), [['c', 'lower', -1.5]]);
  assert.deepEqual(r.results[1].physicalBounds, { lower: -1.5 });
  assert.equal(E.mcmList(r).length, 2);
  assert.equal(E.mcmRequired(r), true);
  assert.equal(E.mcmUnsupported(r), false);
  assert.equal(E.mcmState(r, null), 'pending');
  assert.equal(E.mcmMissing(r, null), true);
  assert.equal(E.mcmMissing(r, { error: 'mc_nonnormal_correlation' }), true, 'egasi qarori 2026-12-07: vektorda ham xato bilan tugagan MCM — bajarilmagan');
  assert.equal(E.mcmMissing(r, { validated: true, adaptive: { enabled: true, converged: true } }), false);
  const m5 = E.lintMcm(r, null);
  assert.deepEqual(m5.map(f => [f.rule, f.code, f.severity, f.mode, f.value]), [['M5', 'mcm_required', 'warning', 'MULTIVARIATE', 'c']]);
  // y, U, kovariatsiya — o'zgarmagan
  assert.deepEqual([r.y, r.covariance, r.results.map(x => x.U)], [r0.y, r0.covariance, r0.results.map(x => x.U)]);
  // umumiy settings.physicalBounds ko'p chiqishli hisobda ishlatilmaydi (mpe kabi chiqishga xos sozlama — OUTPUT_SETTINGS): faqat outputs[j].settings
  const s2 = case102('jcgm102-9-2-2-guf'); s2.state.settings.physicalBounds = { upper: 1 };
  assert.deepEqual(E.evaluate(s2).results.map(x => x.mcm.required), [false, false]);
  const s3 = case102('jcgm102-9-2-2-guf'); s3.state.outputs[0].settings = { physicalBounds: { lower: 5, upper: 1 } };
  assert.equal(E.evaluate(s3).error, 'bad_physical_bounds');
});

test('P24 oshkormas model (JCGM 102:2011 §9.5): mcm maydoni bor, (a) baholanmagan (unevaluated) va o\'zi "talab" emas; (c) → required → MCM bajariladi (P27b: "unsupported" holati eskirgan — endi chiqmaydi); lintMcm — mcm_required', () => {
  for (const id of ['jcgm102-9-5-2-single', 'jcgm102-9-5-3-several']) {
    const r = E.evaluate(case102(id));
    const list = E.mcmList(r);
    assert.ok(list.length >= 1, id);
    list.forEach(m => assert.deepEqual(m.mcm, { required: false, reasons: [], unevaluated: ['a'] }, id));
    assert.equal(E.mcmRequired(r), false, id);
    assert.equal(E.mcmUnsupported(r), false, id);
    assert.deepEqual(E.lintMcm(r, null), [], id);
  }
  // bitta noma'lumli oshkormas model: chegara umumiy sozlamada
  const one = case102('jcgm102-9-5-2-single'); one.state.settings = { ...(one.state.settings || {}), physicalBounds: { upper: '20,03' } };   // θ ≈ 20,023 °C; U ≈ 0,0088
  const r1 = E.evaluate(one);
  assert.deepEqual([r1.mcm.required, r1.mcm.reasons.map(x => x.code), r1.mcm.unevaluated], [true, ['c'], ['a']]);
  assert.equal(E.mcmState(r1, null), 'pending');
  const spec = case102('jcgm102-9-5-3-several');
  const r0 = E.evaluate(spec);
  spec.state.implicit.unknowns[0].settings = { physicalBounds: { lower: 0.009 } };       // θ1 ≈ 0,00998 °C; U ≈ 0,0036
  const r = E.evaluate(spec);
  assert.deepEqual(r.results[0].mcm.reasons.map(x => x.code), ['c']);
  assert.deepEqual(r.results[0].mcm.unevaluated, ['a']);
  assert.equal(E.mcmRequired(r), true);
  // P27b (2.20.0): oshkormas modelda MCM bajariladi — mcmUnsupported har doim false, holat oddiy "pending" / "done" / "failed"
  assert.equal(E.mcmUnsupported(r), false);
  assert.equal(E.mcmState(r, null), 'pending');
  assert.equal(E.mcmMissing(r, null), true);
  assert.equal(E.mcmState(r, { error: 'implicit_mc_nonconvergence', failed: 1, M: 1000 }), 'failed');
  assert.equal(E.mcmMissing(r, { error: 'implicit_mc_nonconvergence', failed: 1, M: 1000 }), true, 'yaqinlashmagan sinov — QORALAMA sababi "mcm" (Q-27d (a))');
  const f = E.lintMcm(r, null);
  assert.deepEqual(f.map(x => [x.rule, x.code, x.severity]), [['M5', 'mcm_required', 'warning']]);
  assert.deepEqual(r.y, r0.y);
  assert.deepEqual(r.covariance, r0.covariance);
  const mc = E.monteCarlo(spec, { mode: 'fixed', M: 1000 });
  assert.ok(!mc.error, mc.error);
  assert.equal(E.mcmMissing(r, mc), false);
  assert.deepEqual(E.lintMcm(r, mc), []);
  assert.ok(E.MCM_STATES.includes('unsupported'), 'eskirgan holat nomi ro\'yxatda qoladi (eski yozuvlar o\'qilishi uchun)');
  assert.deepEqual(E.MCM_THRESHOLDS, { ratio: 0.5, nuEff: 6 });
});
