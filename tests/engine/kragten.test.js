/* P21: Kragten usuli (jadval usuli) — src/engine/kragten.js::kragten(spec, result).
   Egasi qarori (docs/RISKS.md R-29): LPU bilan SOLISHTIRISH ko'rinishi — y, u_c, U, k avvalgidek evaluate() dan.
   Kutilgan qiymatlar FAQAT EURACHEM/CITAC QUAM:2012 ishlangan misollaridan (tests/fixtures/quam2012/: Table A1.3 —
   bosma 40-bet, A2.3 — 49-bet, A3.3 — 57-bet; katak havolasi bilan; tests/fixture-refs.test.js qiymat ↔ katak).
   Tolerans — jadvaldagi oxirgi ko'rsatilgan xonaning 1/2 birligi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../src/engine/index.js');
const { loadQuam, specOf, pick } = require('../tools/quam-fixture.js');

const clone = v => JSON.parse(JSON.stringify(v));
const NINE = ['excel-density', 'excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3', 'excel-term-p1', 'excel-term-p2', 'excel-term-p3', 'excel-term-p4', 'excel-term-p5'];
const loadCase = (dir, id) => require(`../cases/${dir}/${id}.json`);
/** oddiy holat: har kirish — bitta qiymat va bitta normal (k = 1) manba */
const state = (formula, ins, extra) => ({
  params: ins.map(i => i[0]), measurements: Object.fromEntries(ins.map(i => [i[0], [i[1]]])), directions: [],
  model: { formula, unit: '' }, settings: { paired: false, kMethod: 'k2' }, covB: {},
  typeB: ins.filter(i => i[2] !== undefined).map(i => ({ name: 'u(' + i[0] + ')', param: i[0], halfWidth: i[2], distribution: 'normal', k: 1 })),
  ...(extra || {}),
});

test('ommaviy API: kragten, KRAGTEN_REF, KRAGTEN_ERRORS, KRAGTEN_REASONS — src/engine/index.js dan', () => {
  assert.equal(typeof E.kragten, 'function');
  assert.equal(E.KRAGTEN_REF, 'EURACHEM/CITAC QUAM:2012 Appendix E.2');
  assert.deepEqual([...E.KRAGTEN_ERRORS], ['kragten_unsupported', 'kragten_undefined_at_shift', 'negative_variance']);
  assert.ok(E.KRAGTEN_REASONS.includes('multi_output') && E.KRAGTEN_REASONS.includes('implicit') && E.KRAGTEN_REASONS.includes('mode'));
});

/* ── Manba misollari: QUAM:2012 Table A1.3, A2.3, A3.3 ── */
for (const fx of loadQuam()) {
  test(`${fx.id} (${fx.source} ${fx.clause}; bosma ${fx.page.print}-bet): ${fx.title}`, t => {
    const spec = specOf(fx);
    const r = E.evaluate(spec);
    assert.equal(r.error, undefined);
    // u(x_i) aynan jadvalning 3-qatori (normal, k = 1)
    fx.inputs.forEach((inp, i) => { assert.equal(r.inputs[i].mean, inp.value, inp.cell); assert.equal(r.inputs[i].u, inp.u, inp.uCell); });
    const k = E.kragten(spec, r);
    assert.equal(k.error, undefined);
    assert.equal(k.rows.length, fx.inputs.length);
    assert.equal(k.ref, E.KRAGTEN_REF);
    for (const x of fx.expected) {
      const got = pick(k, x.path);
      const text = `${fx.table} ${x.cell} (${x.path}): kutilgan ${x.text} ± ${x.tol}, olingan ${got}`;
      t.diagnostic(text);
      assert.ok(Number.isFinite(got) && Math.abs(got - x.value) <= x.tol, text);
    }
    // jadval tuzilishi: f(… x_i + u(x_i) …) − f(x) = u(y, x_i); u² = Σ u(y, x_i)²
    for (const row of k.rows) { assert.equal(row.d, row.yShift - k.y); assert.equal(row.d2, row.d * row.d); }
    assert.equal(k.u2, k.rows.reduce((s, row) => s + row.d2, 0));
    assert.equal(k.u, Math.sqrt(k.u2));
    assert.equal(k.ucLpu, r.uc);
    assert.equal(k.relDiff, (k.u - r.uc) / r.uc);
    assert.deepEqual(k.corr, []);
    assert.equal(k.hasSecondOrder, false);
  });
}

test('chiziqli model (QUAM:2012 §8.2.8 Example 1, bosma 27-bet: y = p − q + r → u = 0,26): Kragten = LPU', () => {
  const s = state('y = p - q + r', [['p', 5.02, 0.13], ['q', 6.45, 0.05], ['r', 9.04, 0.22]]);
  const r = E.evaluate(s), k = E.kragten(s, r);
  assert.ok(Math.abs(k.y - 7.61) <= 0.005);            // manba: y = 7.61
  assert.ok(Math.abs(k.u - 0.26) <= 0.005, String(k.u)); // manba: u(y) = 0.26
  assert.ok(Math.abs(k.relDiff) <= 1e-12, String(k.relDiff));
  assert.deepEqual(k.rows.map(x => Math.sign(x.d)), [1, -1, 1]);   // belgili farq (E.2.4 iii, NOTE)
});

test('siljish KIRISH darajasida: A tur + ikki B tur manba → u(x_i) birlashtirilgan; qatorlar soni = kirishlar soni', () => {
  const s = state('y = a * b', [['a', 0, undefined], ['b', 2, 0.01]]);
  s.measurements.a = [10.1, 10.2, 10.0, 10.3, 10.15];
  s.typeB.push({ name: 'sertifikat', param: 'a', halfWidth: 0.05, distribution: 'normal', k: 2 }, { name: 'ajratish', param: 'a', halfWidth: 0.02, distribution: 'rect' });
  const r = E.evaluate(s), k = E.kragten(s, r);
  assert.equal(k.error, undefined);
  assert.equal(r.budget.filter(b => b.param === 'a').length, 3);            // byudjetda 3 qator (A + 2 ta B) …
  assert.equal(k.rows.length, 2);                                           // … Kragtenda bitta qator
  const a = r.inputs[0];
  assert.ok(a.uA > 0 && a.uB > 0);
  assert.equal(k.rows[0].u, Math.sqrt(a.uA * a.uA + a.uB2));
  assert.equal(k.rows[0].u, a.u);
  assert.equal(k.rows[0].yShift, (a.mean + a.u) * 2);
  assert.ok(Math.abs(k.relDiff) < 1e-3);
});

test('korrelyatsiya hadi (QUAM E.2.7): 2·r·u(y, a)·u(y, b); chiziqli modelda evaluate ning kovariatsiyali u_c ga teng', () => {
  const s = state('y = 2*a - 3*b + c', [['a', 1, 0.1], ['b', 2, 0.2], ['c', 5, 0.05]]);
  s.covB = { [E.pairKey('a', 'b')]: 0.6 * 0.1 * 0.2 };
  const r = E.evaluate(s);
  assert.equal(r.error, undefined);
  const pair = r.pairs.find(p => p.cov !== 0);
  assert.ok(Math.abs(pair.r - 0.6) < 1e-12);
  const k = E.kragten(s, r);
  assert.equal(k.corr.length, 1);
  assert.equal(k.corr[0].r, pair.r);                                   // r — evaluate ishlatgan aynan o'sha qiymat
  const da = k.rows[0].d, db = k.rows[1].d;
  assert.equal(k.corr[0].term, 2 * pair.r * da * db);
  assert.ok(k.corr[0].term < 0);                                       // belgilar: (+0,2)·(−0,6)
  assert.equal(k.u2, k.rows.reduce((t, x) => t + x.d2, 0) + k.corr[0].term);
  assert.ok(Math.abs(k.relDiff) <= 1e-12, String(k.relDiff));
  assert.notEqual(r.uc, r.ucNoCorr);
});

test('manfiy dispersiya — xato (jimgina 0 ga kesilmaydi)', () => {
  // sun'iy natija: r = −1,5 (evaluate bunday natija bermaydi — bad_correlation); Kragten o'zi ham tekshiradi
  const s = state('y = a + b', [['a', 1, 0.1], ['b', 2, 0.1]]);
  const r = clone(E.evaluate(s));
  r.pairs[0].cov = -0.015; r.pairs[0].r = -1.5;
  const k = E.kragten(s, r);
  assert.equal(k.error, 'negative_variance');
  assert.ok(k.value < 0);
  // r = −1 da yaxlitlash xatosi darajasidagi manfiy qiymat xato emas (evaluate dagi bilan bir xil shart)
  const s1 = state('y = a + b', [['a', 1, 0.1], ['b', 2, 0.1]]);
  s1.covB = { [E.pairKey('a', 'b')]: -0.01 };
  const r1 = E.evaluate(s1);
  assert.equal(r1.error, undefined);
  const k1 = E.kragten(s1, r1);
  assert.equal(k1.error, undefined);
  assert.ok(k1.u >= 0 && k1.u < 1e-7, String(k1.u));   // √(yaxlitlash xatosi) — amalda nol
});

test('hasSecondOrder: 2-tartibli hadlar u_c ga kiritilgan misolda true (JCGM 100:2008 H.1), aks holda false', () => {
  const c2 = loadCase('jcgm100', 'jcgm100-h1-2nd'), c1 = loadCase('jcgm100', 'jcgm100-h1');
  const r2 = E.evaluate(c2.modelSpec), r1 = E.evaluate(c1.modelSpec);
  assert.ok(r2.budget.some(b => b.kind === 'second'));
  const k2 = E.kragten(c2.modelSpec, r2), k1 = E.kragten(c1.modelSpec, r1);
  assert.equal(k2.error, undefined);
  assert.equal(k2.hasSecondOrder, true);
  assert.equal(k1.hasSecondOrder, false);
  assert.equal(k2.ucLpu, r2.uc);
  assert.ok(k2.u < r2.uc);            // Kragten — 1-tartibli yaqinlashuv; LPU u_c ga 2-tartibli hadlar qo'shilgan
});

test('kragten_unsupported: ko\'p chiqishli, oshkormas, regressiya, top-down, maxsus rejimlar, xatoli natija, mos kelmagan spec', () => {
  const un = (spec, r, reason) => { const k = E.kragten(spec, r); assert.equal(k.error, 'kragten_unsupported'); assert.equal(k.reason, reason); assert.ok(E.KRAGTEN_REASONS.includes(k.reason)); };
  const mv = loadCase('jcgm100', 'jcgm100-h2-vector');
  const rmv = E.evaluate(mv.modelSpec);
  assert.equal(rmv.mode, 'MULTIVARIATE');
  un(mv.modelSpec, rmv, 'multi_output');
  const all = require('../cases/lib.js').loadCases();
  const imp = all.find(c => c.modelSpec && JSON.stringify(c.modelSpec).includes('"implicit"'));
  assert.ok(imp, 'oshkormas misol');
  un(imp.modelSpec, E.evaluate(imp.modelSpec), 'implicit');
  for (const fmt of ['uc-regression/1', 'uc-topdown/1', 'uc-sampling/1', 'uc-qualitative/1', 'uc-micro/1', 'uc-medical/1']) {
    const c = all.find(x => x.modelSpec && x.modelSpec.format === fmt);
    if (!c) continue;
    un(c.modelSpec, E.evaluate(c.modelSpec), 'mode');
  }
  un({ format: 'uc-topdown/1' }, { format: 'uc-topdown/1', y: 1 }, 'mode');
  const s = state('y = a * b', [['a', 1, 0.1], ['b', 2, 0.1]]);
  un(s, { error: 'need_data' }, 'result_error');
  un(s, null, 'no_result');
  const r = E.evaluate(s);
  un(state('y = a + b', [['a', 1, 0.1], ['b', 2, 0.1]]), r, 'spec_mismatch');       // boshqa formula
  un(state('y = a * q', [['a', 1, 0.1], ['q', 2, 0.1]]), r, 'spec_mismatch');       // boshqa kirishlar
  un({ ...s, model: { formula: 'y = a * (' } }, r, 'model');
});

test('siljigan nuqtada model aniqlanmagan — kragten_undefined_at_shift va kirish nomi', () => {
  // x = −0,5, u(x) = 0,5 → x + u = 0: y = 1/x aniqlanmagan (±∞)
  const s = state('y = a / x', [['a', 1, 0.01], ['x', -0.5, 0.5]]);
  const r = E.evaluate(s);
  assert.equal(r.error, undefined);
  const k = E.kragten(s, r);
  assert.equal(k.error, 'kragten_undefined_at_shift');
  assert.equal(k.detail, 'x');
  // NaN holati: sqrt(x) da x + u < 0 bo'lmaydi (faqat musbat siljish), lekin ln(−x) da x + u > 0 → NaN
  const s2 = state('y = ln(0 - x)', [['x', -0.1, 0.2]]);
  const r2 = E.evaluate(s2);
  if (!r2.error) assert.deepEqual(E.kragten(s2, r2), { error: 'kragten_undefined_at_shift', detail: 'x' });
});

test('u(x_i) = 0 bo\'lgan kirish: u(y, x_i) = 0, qator saqlanadi', () => {
  const s = state('y = a * b', [['a', 3, 0.1], ['b', 2, undefined]]);
  const r = E.evaluate(s);
  if (r.error) return;      // dvigatel bunday kirishni rad etsa — holat mavjud emas
  const k = E.kragten(s, r);
  assert.equal(k.rows.length, 2);
  assert.equal(k.rows[1].u, 0); assert.equal(k.rows[1].d, 0); assert.equal(k.rows[1].yShift, k.y);
});

test('9 etalon nuqta: Kragten hisoblanadi; evaluate natijasi va kirish spetsifikatsiyasi O\'ZGARMAYDI (deepEqual)', () => {
  for (const id of NINE) {
    const c = loadCase('excel', id);
    const spec = clone(c.modelSpec), before = clone(spec);
    const r = E.evaluate(spec);
    const frozen = clone(r);
    const k = E.kragten(spec, r);
    assert.equal(k.error, undefined, id);
    assert.deepEqual(clone(r), frozen, id + ': natija');
    assert.deepEqual(spec, before, id + ': spec');
    assert.deepEqual(clone(E.evaluate(spec)), frozen, id + ': qayta hisob');
    assert.equal(k.rows.length, r.inputs.length, id);
    assert.equal(k.y, r.y, id);
    assert.equal(k.ucLpu, r.uc, id);
    assert.ok(Number.isFinite(k.u) && k.u >= 0, id);
    assert.equal(k.corr.length, r.pairs.filter(p => p.cov !== 0).length, id);
    // natijada evaluate maydonlari yo'q (Kragten y, U, k ni almashtirmaydi)
    for (const f of ['U', 'k', 'nuEff', 'budget', 'findings']) assert.equal(k[f], undefined, id + ': ' + f);
  }
});

test('ko\'p nuqtali hisob: har nuqta uchun alohida chaqiriladi (gazoanalizator 3 nuqta — natijalar mustaqil)', () => {
  const ks = ['excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3'].map(id => { const c = loadCase('excel', id); return E.kragten(c.modelSpec, E.evaluate(c.modelSpec)); });
  assert.ok(ks.every(k => !k.error));
  assert.equal(new Set(ks.map(k => k.y)).size, 3);
});

test('modul sof: DOM / global obyektga murojaat yo\'q; evaluate() chaqirilmaydi', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../src/engine/kragten.js'), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/\b(window|document|localStorage|sessionStorage)\b/.test(code));
  assert.ok(!/\bevaluate\s*\(/.test(code));
  assert.ok(/Ref: EURACHEM\/CITAC QUAM:2012 E\.2\.2/.test(src) && /E\.2\.7/.test(src));
});
