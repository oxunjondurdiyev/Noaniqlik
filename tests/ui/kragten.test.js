/* P21 — "Kragten" byudjet ko'rinishi (jsdom; haqiqiy index.html, src/js/report.js, src/ui/io/app.js).
   Egasi qarori (R-29): LPU bilan SOLISHTIRISH ko'rinishi — natija kartasi, KPI, muvofiqlik va MCM qarori o'zgarmaydi.
   • "Jadval / Pareto" segmentida uchinchi tugma `data-budget-view="kragten"`; bosilganda faqat ko'rinish almashadi;
   • qiymatlar manbadan: QUAM:2012 Table A1.3 (tests/fixtures/quam2012/A1.3.json);
   • qo'llanmasa — tugma disabled, sababi title da VA ko'rinadigan matnda;
   • ko'p nuqtali hisob — joriy nuqta; ko'p chiqishli natija ekranida segment yo'q;
   • Kragten ko'rinishi ochiq / yopiq — hisob hujjati (uc-calc/1) matni va xeshi bit darajasida bir xil;
   • shablonli hisob — interpreter tayyorlagan holat bilan (evaluateState → state). */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const F = require('../../src/report/findings.js');
const M = require('../../src/io/calc-meta.js');
const CJ = require('../../src/io/calc-json.js');
const T = require('../../src/templates/interpreter.js');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { localizeNumber, localizeCount } = require('../../src/report/number-format.js');
const { reportBridge } = require('./lib.js');
const { loadQuam, specOf } = require('../tools/quam-fixture.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const A1 = loadQuam().find(f => f.id === 'QUAM-A1.3');
const META = { id: 'calc-p21', createdAt: '2026-12-07T10:00:00.000Z' };
const caseState = id => JSON.parse(JSON.stringify(require(`../cases/excel/${id}.json`).modelSpec.state));

let w, doc;
const root = () => doc.getElementById('results-content');
const $ = sel => root().querySelector(sel);
const view = v => $(`[data-budget-view="${v}"]`);
const panel = v => $(`[data-budget-panel="${v}"]`);
function setCalc(state, extra) {
  const r = E.evaluate(state);
  assert.ok(!r.error, 'hisob xatosiz: ' + r.error);
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {}, calcMeta: META, outputs: undefined, implicit: undefined, ...state, ...(extra || {}), combined: r });
  return r;
}
const a1State = () => ({ ...specOf(A1).state, n: 1, settings: { paired: false, P: 0.9545, kMethod: 'k2', modelKind: 'value', autoMcm: false } });

before(async () => {
  const dom = new JSDOM(INDEX, { url: 'https://example.test/', runScripts: 'outside-only' });
  w = dom.window; doc = w.document;
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.eval(read('src/js/state.js'));
  w.Calc = { ...E, roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, findingText: F.findingText, newMeta: M.newMeta, metaFor: M.metaFor, ...reportBridge };
  w.showToast = () => {};
  w.switchTab = () => {};
  w.confirm = () => true;
  w.Element.prototype.scrollIntoView = function () {};
  w.eval(read('src/js/points.js'));
  w.eval(read('src/js/report.js'));
  w.Results.init();
  global.window = w; global.document = doc; global.CustomEvent = w.CustomEvent;
  await import(pathToFileURL(path.join(ROOT, 'src/ui/io/app.js')).href);
});

test('segment: Jadval / Pareto / Kragten — uchinchi tugma; standart holatda Kragten yopiq; bosilganda faqat ko\'rinish almashadi', () => {
  w.Results.render();
  const r = setCalc(a1State());
  const btns = [...root().querySelectorAll('[data-budget-seg] [data-budget-view]')];
  assert.deepEqual(btns.map(b => b.dataset.budgetView), ['table', 'pareto', 'kragten']);
  assert.equal(view('kragten').textContent, 'Kragten');
  assert.equal(view('kragten').tagName, 'BUTTON');
  assert.equal(view('kragten').disabled, false);
  assert.equal(panel('kragten').hidden, true);
  assert.equal(panel('table').hidden, false);
  const hero = $('[data-results-block="hero"]').innerHTML, kpi = $('[data-results-block="kpi"]').innerHTML, conf = $('[data-results-block="conformity"]').innerHTML, side = $('.results-side').innerHTML;
  const before = JSON.stringify(w.appState.get());
  view('kragten').click();
  assert.equal(panel('kragten').hidden, false);
  assert.equal(panel('table').hidden, true);
  assert.equal(panel('pareto').hidden, true);
  assert.equal(view('kragten').getAttribute('aria-selected'), 'true');
  assert.equal(view('table').getAttribute('aria-selected'), 'false');
  // natija kartasi, KPI, muvofiqlik va o'ng panel (MCM) — o'zgarmagan; holat ham
  assert.equal($('[data-results-block="hero"]').innerHTML, hero);
  assert.equal($('[data-results-block="kpi"]').innerHTML, kpi);
  assert.equal($('[data-results-block="conformity"]').innerHTML, conf);
  assert.equal($('.results-side').innerHTML, side);
  assert.equal(JSON.stringify(w.appState.get()), before);
  assert.equal(w.appState.get('combined').uc, r.uc);
  // tanlov qayta chizishda saqlanadi
  w.Results.render();
  assert.equal(panel('kragten').hidden, false);
  view('table').click();
  assert.equal(panel('kragten').hidden, true);
});

test('QUAM A1 (Table A1.3) ekranda: har kirish — bitta qator; u(y) Kragten, u_c LPU, nisbiy farq va izoh', () => {
  const r = setCalc(a1State());
  view('kragten').click();
  const p = panel('kragten');
  const t = p.querySelector('table[data-kragten-table]');
  assert.equal(t.tagName, 'TABLE');
  assert.ok(t.querySelector('caption.visually-hidden'));
  assert.equal(t.querySelectorAll('thead th[scope="col"]').length, 6);
  assert.deepEqual([...t.querySelectorAll('[data-kragten-row]')].map(x => x.dataset.kragtenRow), ['P', 'm', 'V']);
  // manba kataklari (Table A1.3): ekrandagi son fixture toleransi + ko'rsatish xonasi ichida
  const cell = (path, col, shown) => { const e = A1.expected.find(x => x.path === path); const v = Number(t.querySelector('[data-kragten-row="m"]').children[col].textContent);
    assert.ok(Math.abs(v - e.value) <= e.tol + shown, `${e.cell}: ${v} ↔ ${e.text}`); };
  cell('rows.1.d', 4, 5e-5);
  assert.match(p.querySelector('[data-kragten-u]').textContent, /= 0\.8633/);
  assert.match(p.querySelector('[data-kragten-lpu]').textContent, new RegExp('= ' + fmtSci(r.uc).replace('.', '\\.')));
  assert.match(p.querySelector('[data-kragten-rel]').textContent, /-0\.046 %/);
  assert.match(p.querySelector('[data-kragten-note]').textContent, /sonli yaqinlashuv .*natija LPU bo'yicha/);
  assert.equal(p.querySelector('[data-kragten-second]'), null);
  // jadval gorizontal suriladigan o'ramda (sahifa emas) — telefon uchun
  assert.ok(t.closest('.budget-table-wrap'));
  // natija ekraniga yangi btn-primary qo'shilmagan; inline uslub yo'q
  assert.equal(p.querySelectorAll('.btn-primary, [data-primary]').length, 0);
  assert.equal($('[data-results-block="budget"]').querySelectorAll('[style]').length, 0);
});

test('o\'nlik vergul rejimi (UCDecimal): Kragten jadvalidagi sonlar vergul bilan', () => {
  w.UCDecimal = { sep: () => ',', number: s => localizeNumber(s, ','), count: n => localizeCount(n, ',') };
  try {
    setCalc(a1State());
    view('kragten').click();
    const p = panel('kragten');
    assert.match(p.querySelector('[data-kragten-row="m"]').children[3].textContent, /^1003,1996\d$/);
    assert.match(p.querySelector('[data-kragten-rel]').textContent, /-0,046 %/);
    for (const td of p.querySelectorAll('td.num')) assert.ok(!/\d\.\d/.test(td.textContent), td.textContent);
  } finally { delete w.UCDecimal; setCalc(a1State()); }
});

test('qo\'llanmasa: tugma disabled, sababi title da va ko\'rinadigan matnda; tanlangan bo\'lsa "Jadval" ko\'rsatiladi', () => {
  setCalc(a1State());
  view('kragten').click();                                // Kragten tanlangan holatda …
  const bad = { params: ['a', 'x'], n: 1, measurements: { a: [1], x: [-0.5] }, directions: [], model: { formula: 'y = a / x', unit: '' }, covB: {},
    settings: { paired: false, kMethod: 'k2', modelKind: 'value', autoMcm: false },
    typeB: [{ name: 'u(a)', param: 'a', halfWidth: 0.01, distribution: 'normal', k: 1 }, { name: 'u(x)', param: 'x', halfWidth: 0.5, distribution: 'normal', k: 1 }] };
  setCalc(bad);                                           // … x + u(x) = 0 da model aniqlanmagan
  const b = view('kragten');
  assert.equal(b.disabled, true);
  assert.match(b.title, /x \+ u\(x\) qiymatida model aniqlanmagan/);
  const na = $('[data-kragten-na]');
  assert.equal(na.dataset.kragtenNa, 'kragten_undefined_at_shift');
  assert.match(na.textContent, /Kragten usuli qo'llanmaydi: x \+ u\(x\) qiymatida model aniqlanmagan/);
  assert.equal(b.getAttribute('aria-describedby'), na.id);
  assert.equal(panel('kragten'), null);
  assert.equal(panel('table').hidden, false);
  assert.equal(view('table').classList.contains('active'), true);
  // natija kartasi baribir ko'rsatiladi (LPU natijasi Kragtenga bog'liq emas)
  assert.ok($('[data-results-block="hero"]').textContent.length > 0);
  setCalc(a1State());
  assert.equal(view('kragten').disabled, false);
  view('table').click();
});

test('ko\'p nuqtali hisob: Kragten — joriy nuqta uchun; nuqta almashsa yangilanadi', () => {
  const pts = ['excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3'].map((id, i) => { const st = caseState(id); return { id: 'p' + (i + 1), label: String(i + 1), snapshot: { ...st, n: 3 }, result: E.evaluate(st), acceptances: {}, meta: META }; });
  w.appState.set({ ...pts[0].snapshot, points: pts, currentPoint: 'p1', template: null, acceptances: {}, combined: pts[0].result });
  view('kragten').click();
  const u = () => panel('kragten').querySelector('[data-kragten-u]').textContent;
  const u1 = u();
  assert.match(u1, new RegExp(fmtSci(E.kragten(pts[0].snapshot, pts[0].result).u).replace('.', '\\.')));
  w.Points.load('p3');
  const u3 = u();
  assert.notEqual(u3, u1);
  assert.match(u3, new RegExp(fmtSci(E.kragten(pts[2].snapshot, pts[2].result).u).replace('.', '\\.')));
  view('table').click();
});

test('ko\'p chiqishli natija ekrani: byudjet segmenti va Kragten ko\'rinishi yo\'q', () => {
  const c = require('../cases/jcgm100/jcgm100-h2-vector.json');
  const st = E.normalize(c.modelSpec).state;
  const r = E.evaluate(c.modelSpec);
  assert.equal(r.mode, 'MULTIVARIATE');
  w.appState.set({ ...st, points: [], currentPoint: null, template: null, acceptances: {}, combined: r });
  assert.equal(root().querySelector('[data-budget-view="kragten"]'), null);
  assert.ok(!/kragten/i.test(root().innerHTML));
  assert.equal(E.kragten(c.modelSpec, r).reason, 'multi_output');
  w.appState.set({ outputs: undefined });
});

test('hisob hujjati (uc-calc/1): Kragten ko\'rinishi ochiq / yopiq — eksport matni va xesh bit darajasida bir xil; hujjatda Kragten izi yo\'q', async () => {
  setCalc(a1State());
  const text = async () => { const d = await w.UCIO.calcDoc('gum'); assert.ok(d && d.format === CJ.CALC_FORMAT && /^[0-9a-f]{64}$/.test(d.hash)); return { text: CJ.serializeCalcDoc(d), hash: d.hash }; };
  view('table').click();
  const closed = await text();
  view('kragten').click();
  assert.equal(panel('kragten').hidden, false);
  const open = await text();
  assert.equal(open.text, closed.text);
  assert.equal(open.hash, closed.hash);
  assert.ok(!/kragten/i.test(open.text));
  // bosma hisobot (byudjet asosnomasi — Kragten jadvali bilan) qurilgandan keyin ham
  const el = doc.createElement('div');
  doc.body.appendChild(el);
  await w.Results.preview(el);
  const after = await text();
  assert.equal(after.text, closed.text);
  assert.equal(after.hash, closed.hash);
  // pastki qismdagi xesh (QR ga ham shu kiradi) — hujjat xeshi
  if (el.querySelector('[data-report-hash]')) assert.ok(el.innerHTML.includes(closed.hash));
  view('table').click();
  el.remove();
});

test('A4 hisobot (ekrandagi holatdan): sertifikat ilovasida bitta qator; natija bayonoti LPU dan', async () => {
  const r = setCalc(a1State());
  const el = doc.createElement('div');
  doc.body.appendChild(el);
  await w.Results.preview(el);
  const line = el.querySelector('[data-report-kragten="line"]');
  assert.ok(line, 'Kragten qatori');
  assert.match(line.textContent, /Kragten usuli bo'yicha tekshiruv .*u\(c\) = 0\.8633; LPU bilan nisbiy farq -0\.046 %/);
  assert.equal(el.querySelectorAll('[data-kragten-table]').length, 0);       // standart shakl — sertifikat ilovasi
  const rr = roundResult(r.y, r.U, r.roundUp);
  assert.ok(el.querySelector('.print-lead').textContent.includes(rr.resultText), 'natija — LPU bo\'yicha');
  el.remove();
});

test('shablonli hisob: Kragten interpreter tayyorlagan holat bilan ("bitta asbob" kovariatsiyasi — E.2.7 hadi)', () => {
  const t3 = s => ({ uz: s, ru: s, en: s });
  const src = x => [
    { id: x + '_cal_common', input: x, name: t3('cal common ' + x), kind: 'certificate', distribution: 'normal', halfWidth: null, k: null, unit: 'g', instrument: 'balance', correlated: true, share: 'common', certificateU: null, certificateK: null, hint: t3('h') },
    { id: x + '_res', input: x, name: t3('res ' + x), kind: 'resolution', distribution: 'resol', halfWidth: null, unit: 'g', instrument: 'balance', correlated: false, hint: t3('h') },
  ];
  const tpl = { schemaVersion: 'uc-template/1', id: 'HAND-K', version: '0.1.0', status: 'DRAFT', domain: 'TESTING', section: 'general', evaluationMode: 'GUM_BOTTOM_UP', title: t3('w'), standards: [],
    ref: 'tests/ui/kragten.test.js', measurand: { symbol: 'w', name: t3('w'), unit: '1' }, model: { formula: 'w = (m - m1) / m1' },
    inputs: [{ symbol: 'm', name: t3('m'), unit: 'g', kind: 'observation' }, { symbol: 'm1', name: t3('m1'), unit: 'g', kind: 'observation' }],
    typeBSources: [...src('m'), ...src('m1')],
    correlations: [{ id: 'm_m1', inputs: ['m', 'm1'], r: 1, sharedInstrument: 'balance', ask: true, defaultEnabled: true, split: 'known', question: t3('q') }] };
  const sources = {};
  for (const x of ['m', 'm1']) { sources[x + '_cal_common'] = { halfWidth: 0.004, k: 2 }; sources[x + '_res'] = { halfWidth: 0.001 }; }
  const st = T.buildState(tpl, { observations: { m: [105.2, 105.3, 105.4], m1: [100.0, 100.1, 100.2] }, sources, settings: { paired: false } }).state;
  const ev = T.evaluateState(st);
  assert.ok(!ev.result.error);
  const k = E.kragten(ev.state, ev.result);                // src/js/report.js::kragtenSpecOf aynan shu holatni beradi
  assert.equal(k.error, undefined);
  assert.equal(k.rows.length, 2);
  assert.equal(k.corr.length, 1);
  assert.ok(Math.abs(k.relDiff) < 1e-3, String(k.relDiff));
  // report.js: shablonli holatda UCTemplates.evaluateState(...).state ishlatiladi
  const src2 = read('src/js/report.js');
  assert.match(src2, /function kragtenSpecOf\(st\)[\s\S]{0,200}UCTemplates\.evaluateState\(st\)\.state/);
  assert.match(src2, /kragtenSpec: kragtenSpecOf/);
});

test('"Tushuntirish" bloki va usul tanlovi: Kragten qo\'shilmagan (alohida usul kaliti yo\'q)', () => {
  assert.ok(!/kragten/i.test(read('src/ui/explain/model.js')));
  assert.ok(!/kragten/i.test(read('src/ui/explain/app.js')));
  const MODEL = read('src/ui/method/model.js');
  assert.ok(!/key:\s*'kragten'/i.test(MODEL));
  const { MODES } = require('../../src/engine/linter/util.js');
  assert.ok(!MODES.some(m => /kragten/i.test(m)));
});
