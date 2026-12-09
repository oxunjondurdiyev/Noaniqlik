/* P27a — ko'p chiqishli hisobda chiqishga xos sozlamalar (egasi qarori Q-27a, 2026-12-08). jsdom.
   (1) sof model: src/ui/flow/model.js::settingsPatch / settingsView / isOutputSetting — YAGONA yozish mexanizmi;
   (2) B tur qadamidagi sozlamalar formasi (#typeb-settings): chiqish tanlovi, maydon to'g'ri chiqishga yoziladi,
       bitta chiqishli hisobda forma va holat avvalgidek;
   (3) natija ekrani: qaror qoidasi tasdig'i har chiqish uchun alohida; muvofiqlik bloki va CMC — har chiqish o'ziniki.
   Hisob o'zgarmaydi — kutilgan qiymatlar dvigatelning o'zidan (mustaqil chaqiruv) yoki qoidaning o'zi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const FLOW = require('../../src/ui/flow/model.js');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { reportBridge } = require('./lib.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const I18N = ['i18n.js', 'i18n-ext.js', 'i18n-engine.js', 'i18n-templates.js', 'i18n-regression.js', 'i18n-topdown.js', 'i18n-special.js', 'i18n-linter.js', 'i18n-report.js', 'i18n-lab.js', 'i18n-shell.js', 'i18n-p20.js'].map(f => 'src/js/' + f);
const LANGS = ['uz', 'ru', 'en'];
const N1 = p => ({ id: 'b' + p, name: 'u(' + p + ')', param: p, halfWidth: 1, distribution: 'normal', k: 1, sensitivity: 1 });
const MULTI = () => ({ n: 1, params: ['X1', 'X2', 'X3'], directions: [], measurements: { X1: [0], X2: [0], X3: [0] }, typeA: {}, combined: null, units: {},
  model: { formula: 'Y1 = X1 + X3', unit: 'g' }, outputs: [{ formula: 'Y1 = X1 + X3', unit: 'g' }, { formula: 'Y2 = X2 + X3', unit: 'mL' }],
  settings: { paired: false, P: 0.95 }, covB: {}, typeB: ['X1', 'X2', 'X3'].map(N1) });
const SINGLE = () => { const s = MULTI(); delete s.outputs; return s; };
const ROW = v => ({ id: 'r1', quantity: 'Q', min: -10, max: 10, unit: 'g', type: 'abs', value: v });

/* ───────────── (1) sof model ───────────── */

test('isOutputSetting: OUTPUT_SETTINGS bilan aynan bir xil to\'plam (nusxa ro\'yxat yo\'q); umumiy sozlamalar — emas', () => {
  for (const k of E.OUTPUT_SETTINGS) assert.equal(FLOW.isOutputSetting(k), true, k);
  for (const k of ['P', 'paired', 'kMethod', 'nuRule', 'rounding', 'measurementDate', 'mc', 'autoMcm']) assert.equal(FLOW.isOutputSetting(k), false, k);
  // yo'ldosh kalit (interfeys yorlig'i) o'z asosiy kaliti bilan birga yuradi: cmcRows ↔ cmcKey
  assert.deepEqual(FLOW.OUTPUT_COMPANIONS, { cmcRows: 'cmcKey' });
  assert.equal(FLOW.isOutputSetting('cmcKey'), true);
});

test('settingsPatch: bitta chiqish — umumiy `settings` (avvalgidek); ko\'p chiqish — chiqishga xos kalit tanlangan chiqishga, umumiy kalit umumiyga; undefined — o\'chiradi', () => {
  const one = SINGLE();
  assert.deepEqual(FLOW.settingsPatch(one, 0, { mpe: '5', P: 0.99 }), { settings: { paired: false, P: 0.99, mpe: '5' } });
  assert.deepEqual(FLOW.settingsPatch(one, 3, { cmcRows: [ROW(1)], cmcKey: 'Q' }), { settings: { paired: false, P: 0.95, cmcRows: [ROW(1)], cmcKey: 'Q' } }, 'bitta chiqishda j e\'tiborsiz');
  const m = MULTI();
  const p = FLOW.settingsPatch(m, 1, { mpe: '5', modelKind: 'error', P: 0.99 });
  assert.deepEqual(p.settings, { paired: false, P: 0.99 });
  assert.deepEqual(p.outputs, [m.outputs[0], { ...m.outputs[1], settings: { mpe: '5', modelKind: 'error' } }]);
  assert.equal(p.outputs[0], m.outputs[0], 'boshqa chiqish obyekti o\'zgarmagan');
  assert.deepEqual(Object.keys(FLOW.settingsPatch(m, 0, { cmcX: '2' })), ['outputs'], 'faqat chiqishga xos kalit — umumiy sozlamaga tegilmaydi');
  assert.deepEqual(Object.keys(FLOW.settingsPatch(m, 0, { kMethod: 'k2' })), ['settings']);
  // o'chirish: oxirgi kalit ketsa `settings` obyekti ham qolmaydi (natija bit darajasida "sozlamasiz" holatga qaytadi)
  const withS = { ...m, outputs: p.outputs };
  const back = FLOW.settingsPatch(withS, 1, { mpe: undefined, modelKind: undefined });
  assert.deepEqual(back.outputs, m.outputs);
  // chegaradan tashqari j — eng yaqin chiqish
  assert.deepEqual(FLOW.settingsPatch(m, 9, { mpe: 1 }).outputs[1].settings, { mpe: 1 });
  // holat o'zgartirilmaydi (sof)
  assert.deepEqual(m, MULTI());
});

test('settingsView: ko\'p chiqishda — umumiy (chiqishga xos kalitlarsiz) + tanlangan chiqishniki; bitta chiqishda — umumiy sozlamaning o\'zi', () => {
  const one = { ...SINGLE(), settings: { P: 0.95, mpe: '5' } };
  assert.equal(FLOW.settingsView(one, 0), one.settings);
  const m = MULTI();
  m.settings = { P: 0.95, kMethod: 't', mpe: 'qoldiq', cmcRows: [ROW(9)] };   // umumiy sozlamada qolgan qiymat formada KO'RSATILMAYDI (MV3 ogohlantiradi)
  m.outputs[1].settings = { mpe: '3', cmcX: '1' };
  assert.deepEqual(FLOW.settingsView(m, 0), { P: 0.95, kMethod: 't' });
  assert.deepEqual(FLOW.settingsView(m, 1), { P: 0.95, kMethod: 't', mpe: '3', cmcX: '1' });
});

/* ───────────── (2) sozlamalar formasi ───────────── */

function form(state, lang) {
  const dom = new JSDOM(`<!doctype html><body>
    <button id="btn-add-typeb"></button><button id="btn-calc-combined"></button><button id="btn-typeb-registry"></button>
    <button id="btn-typeb-suggest" data-tb-more="sources"></button><button data-tb-more="settings"></button>
    <div id="typeb-components"></div><details id="typeb-settings-wrap"><summary>s</summary><div id="typeb-settings"></div></details>
    <div id="typeb-summary"></div></body>`, { url: 'https://example.test/', runScripts: 'outside-only' });
  const w = dom.window;
  w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N.map(read).join('\n;\n'));
  w.i18n.lang = lang || 'uz';
  w.Calc = { ...E, fmt, fmtSci };
  w.UCFlow = { ...FLOW, tokenize: E.tokenize };
  w.eval(read('src/js/state.js'));
  w.__init = state;
  w.eval('appState.set(JSON.parse(JSON.stringify(window.__init)))');
  w.eval(read('src/js/typeB.js'));
  w.eval('TypeB.init()');
  return { w, doc: w.document, state: () => JSON.parse(JSON.stringify(w.eval('appState.get()'))) };
}
const change = (w, el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
const field = (doc, k) => doc.querySelector(`#typeb-settings [data-set="${k}"]`);

test('bitta chiqishli hisob: chiqish tanlovi YO\'Q; maydon umumiy `settings` ga yoziladi, `outputs` paydo bo\'lmaydi (avvalgidek)', () => {
  const { w, doc, state } = form(SINGLE());
  assert.equal(doc.querySelector('[data-out-pick]'), null);
  assert.equal(doc.querySelector('#sel-settings-output'), null);
  assert.equal(w.TypeB.settingsOutput(), 0);
  const before = state();
  change(w, field(doc, 'mpe'), '5');
  change(w, field(doc, 'cmc'), '0.1');
  const after = state();
  assert.deepEqual(after.settings, { ...before.settings, mpe: '5', cmc: '0.1' });
  assert.equal('outputs' in after, 'outputs' in before);
  assert.deepEqual({ ...after, settings: null, combined: null }, { ...before, settings: null, combined: null }, 'sozlamadan boshqa hech narsa o\'zgarmagan');
});

test('ko\'p chiqishli hisob: tanlov bor (standart — 1-chiqish, nom va birlik bilan); maydon TANLANGAN chiqishga yoziladi; umumiy sozlama (kMethod) — umumiyga; yangi btn-primary yo\'q', () => {
  const { w, doc, state } = form(MULTI());
  const pick = doc.querySelector('#sel-settings-output');
  assert.ok(pick && doc.querySelector('[data-out-pick]'));
  assert.equal(doc.querySelector(`label[for="sel-settings-output"]`).textContent, w.i18n.t('os_pick_label'));
  assert.deepEqual([...pick.options].map(o => [o.value, o.textContent, o.selected]), [['0', 'Y1, g', true], ['1', 'Y2, mL', false]]);
  assert.equal(doc.querySelector('#typeb-settings .btn-primary'), null);

  change(w, field(doc, 'mpe'), '5');                       // → 1-chiqish
  assert.deepEqual(state().outputs.map(o => o.settings || null), [{ mpe: '5' }, null]);
  assert.equal('mpe' in state().settings, false, 'umumiy sozlamaga yozilmaydi (MV3 chiqmasligi uchun)');

  change(w, doc.querySelector('#sel-settings-output'), '1');   // 2-chiqishga o'tish: forma o'sha chiqish qiymatlarini ko'rsatadi
  assert.equal(w.TypeB.settingsOutput(), 1);
  assert.equal(field(doc, 'mpe').value, '', '2-chiqishda MPE hali yo\'q');
  change(w, field(doc, 'mpe'), '7');
  change(w, field(doc, 'cmc'), '0.2');
  change(w, field(doc, 'kMethod'), 'k2');                  // umumiy sozlama
  const st = state();
  assert.deepEqual(st.outputs.map(o => o.settings || null), [{ mpe: '5' }, { mpe: '7', cmc: '0.2' }]);
  assert.equal(st.settings.kMethod, 'k2');
  assert.deepEqual(Object.keys(st.settings).filter(k => E.OUTPUT_SETTINGS.includes(k)), []);

  change(w, doc.querySelector('#sel-settings-output'), '0');
  assert.equal(field(doc, 'mpe').value, '5', '1-chiqishga qaytilganda uning qiymati');
  // dvigatel shu holatni chiqish bo'yicha o'qiydi; MV3 yo'q
  const r = E.evaluate(st);
  assert.deepEqual(r.findings.filter(f => f.rule === 'MV3'), []);
  assert.deepEqual(r.results.map(o => o.cmc), [null, 0.2]);
});

test('CMC jadvali (reestrdan tanlash yo\'li — TypeB.applySettings): tanlangan chiqishga yoziladi, yorliq (cmcKey) bilan birga', () => {
  const { w, doc, state } = form(MULTI());
  change(w, doc.querySelector('#sel-settings-output'), '1');
  w.__rows = [ROW(5)];
  w.eval('TypeB.applySettings({ cmcRows: JSON.parse(JSON.stringify(window.__rows)), cmcKey: "Q" })');
  change(w, field(doc, 'cmcX'), '0');
  const st = state();
  assert.deepEqual(st.outputs.map(o => o.settings || null), [null, { cmcRows: [ROW(5)], cmcKey: 'Q', cmcX: '0' }]);
  assert.equal('cmcKey' in st.settings || 'cmcRows' in st.settings, false, 'umumiy sozlamada hech narsa qolmaydi (MV3 yo\'q)');
  const r = E.evaluate(st);
  assert.deepEqual([r.results[0].cmcCheck, r.results[1].cmcCheck.below], [undefined, true]);
  assert.deepEqual(r.findings.filter(f => f.code === 'below_cmc').map(f => f.id), ['Y2:X8/below_cmc']);
});

test('matnlar uch tilda: os_pick_label, os_pick_hint, os_cmcRows / os_cmcX / os_cmcRow (ko\'chish bildirishnomasi yorliqlari)', () => {
  const { w } = form(MULTI());
  for (const k of ['os_pick_label', 'os_pick_hint', 'os_cmcRows', 'os_cmcX', 'os_cmcRow']) {
    for (const l of LANGS) { w.i18n.lang = l; assert.notEqual(w.i18n.t(k), k, `${k} (${l})`); }
  }
});

/* ───────────── (3) natija ekrani ───────────── */

function results(state) {
  const dom = new JSDOM('<!doctype html><body><button id="btn-print"></button><div id="results-content"></div><div id="print-report"></div></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  const w = dom.window;
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.Calc = { roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, monteCarlo: E.monteCarlo, evaluate: E.evaluate, ...reportBridge };
  w.UCFlow = { ...FLOW, tokenize: E.tokenize };
  const st = { points: [], summary: {}, acceptances: {}, currentPoint: null, ...state };
  const subs = [];
  w.appState = { get: k => (k ? st[k] : st), set: p => { Object.assign(st, p); subs.forEach(fn => fn(p, st)); }, subscribe: fn => { subs.push(fn); } };
  w.Points = { summary: (pts, uk) => reportBridge.summaryRows(pts, uk), snapshot: s => s };
  w.showToast = () => {};
  w.print = () => {};
  w.switchTab = () => {};
  w.TypeB = { calculate: () => { const r = E.evaluate(w.appState.get()); if (!r.error) w.appState.set({ combined: r }); else w.lastError = r.error; } };
  w.eval(read('src/js/report.js'));
  w.Results.init();
  w.Results.render();
  w.appState.set({ combined: E.evaluate(w.appState.get()) });
  return w;
}

test('qaror qoidasi tasdig\'i — har chiqish uchun alohida: 1-chiqishda tasdiqlash 2-chiqishga o\'tmaydi; muvofiqlik bloki o\'z `decision` i bilan', async () => {
  const s = MULTI();
  s.outputs[0].settings = { mpe: '5', modelKind: 'error' };
  s.outputs[1].settings = { mpe: '1', modelKind: 'error' };
  const w = results(s);
  const doc = w.document;
  const boxes = () => [...doc.querySelectorAll('[data-vector-chooser]')];
  assert.deepEqual(boxes().map(b => b.dataset.vectorChooser), ['0', '1'], 'ikkala chiqishda qoida kutilmoqda');
  assert.deepEqual(boxes().map(b => b.querySelector('[data-decision-chooser]').dataset.out), ['0', '1']);
  assert.deepEqual(w.appState.get('combined').results.map(x => x.decision.pending), ['rule', 'rule']);

  const b0 = boxes()[0];
  b0.querySelector('[data-decision-rule-select]').value = 'simple';
  b0.querySelector('[data-decision-apply]').click();
  const st = w.appState.get();
  assert.equal(st.outputs[0].settings.decisionRule, 'simple');
  assert.equal('decisionRule' in st.outputs[1].settings, false, '2-chiqishga o\'tmagan');
  assert.equal('decisionRule' in st.settings, false, 'umumiy sozlamaga yozilmagan');
  const r = st.combined;
  assert.deepEqual(r.results.map(x => x.decision.pending || null), [null, 'rule']);
  assert.deepEqual(boxes().map(b => b.dataset.vectorChooser), ['1'], 'tasdiqlangan chiqishda tanlov yo\'q');
  // har chiqishning bloki; hukm dvigatelning o'sha chiqish uchun `decision` idan (mustaqil chaqiruv bilan bir xil)
  const blocks = [...doc.querySelectorAll('[data-mv-conformity]')];
  assert.deepEqual(blocks.map(b => b.dataset.mvConformity), ['Y1', 'Y2']);
  const own = E.evaluate({ ...st, combined: null });
  assert.equal(own.results[0].decision.verdict, r.results[0].decision.verdict);
  assert.ok(own.results[0].decision.verdict, 'birinchi chiqishda hukm bor');

  // bosma hisobot: bloklar har chiqish uchun
  await w.Results.printReport();
  assert.deepEqual([...doc.querySelectorAll('#print-report [data-mv-conformity]')].map(b => b.dataset.mvConformity), ['Y1', 'Y2']);
});

test('model turi savoli ham chiqish bo\'yicha: MPE bor, model turi noma\'lum → o\'sha chiqishda savol; javob o\'sha chiqishga yoziladi', () => {
  const s = MULTI();
  s.outputs[1].settings = { mpe: '5' };
  const w = results(s);
  const doc = w.document;
  const box = doc.querySelector('[data-vector-chooser="1"] [data-model-kind-chooser]');
  assert.ok(box, 'savol 2-chiqishda');
  assert.equal(doc.querySelector('[data-vector-chooser="0"]'), null);
  assert.equal(box.dataset.out, '1');
  box.querySelector('[data-model-kind]').value = 'error';
  box.querySelector('[data-model-kind-apply]').click();
  const st = w.appState.get();
  assert.deepEqual([st.outputs[0].settings, st.outputs[1].settings], [undefined, { mpe: '5', modelKind: 'error' }]);
  assert.equal('modelKind' in st.settings, false);
});

test('sozlamasiz ko\'p chiqishli natija: muvofiqlik bloki ham, tanlov ham YO\'Q (avvalgi ko\'rinish); chiqishga xos CMC — o\'sha chiqish blokida', () => {
  const plain = results(MULTI());
  assert.equal(plain.document.querySelector('[data-mv-conformity]'), null);
  assert.equal(plain.document.querySelector('[data-vector-chooser]'), null);
  const s = MULTI();
  s.outputs[1].settings = { cmcRows: [ROW(5)], cmcX: '0' };
  const w = results(s);
  const blocks = [...w.document.querySelectorAll('[data-mv-conformity]')];
  assert.deepEqual(blocks.map(b => b.dataset.mvConformity), ['Y2']);
  assert.ok(w.document.querySelector('[data-finding="below_cmc"]'), 'U < CMC topilmasi ekranda');
});

/* ───────────── (4) P27b: bir nechta noma'lumli oshkormas model — xuddi shu mexanizm, joyi implicit.unknowns[j].settings ───────────── */

const IMPL = () => { const s = SINGLE(); s.model = { formula: '', unit: '' };
  s.implicit = { unknowns: [{ name: 'Y1', start: 0.5, unit: 'g' }, { name: 'Y2', start: 0.5, unit: 'mL' }], equations: ['Y1 - X1 - X3', 'Y2 - X2 - X3'] }; return s; };
const IMPL1 = () => { const s = SINGLE(); s.model = { formula: '', unit: '' };
  s.implicit = { unknowns: [{ name: 'Y1', start: 0.5, unit: 'g' }], equations: ['Y1 - X1 - X3'] }; return s; };

test('P27b sof model: outputTargets — oshkormas (m > 1) → implicit.unknowns; settingsPatch / settingsView shu ro\'yxat bilan; bitta noma\'lum — umumiy `settings` (avvalgidek)', () => {
  assert.equal(FLOW.outputTargets(SINGLE()), null);
  assert.equal(FLOW.outputTargets(IMPL1()), null);
  assert.deepEqual([FLOW.outputTargets(MULTI()).kind, FLOW.outputTargets(IMPL()).kind], ['outputs', 'implicit']);
  // oshkormas model ustun: holatda (eski) `outputs` qolgan bo'lsa ham dvigatel implicit ni baholaydi — sozlama ham o'sha yerga
  assert.equal(FLOW.outputTargets({ ...IMPL(), outputs: MULTI().outputs }).kind, 'implicit');
  const m = IMPL();
  const p = FLOW.settingsPatch(m, 1, { mpe: '5', modelKind: 'error', P: 0.99 });
  assert.deepEqual(Object.keys(p).sort(), ['implicit', 'settings']);
  assert.deepEqual(p.settings, { paired: false, P: 0.99 });
  assert.deepEqual(p.implicit.unknowns, [m.implicit.unknowns[0], { ...m.implicit.unknowns[1], settings: { mpe: '5', modelKind: 'error' } }]);
  assert.deepEqual(p.implicit.equations, m.implicit.equations);
  assert.equal('outputs' in p, false, '`outputs` yaratilmaydi');
  // ko'rish; umumiy sozlamada qolgan chiqishga xos qiymat ko'rsatilmaydi (MV3 ogohlantiradi)
  const withS = { ...m, implicit: p.implicit, settings: { ...p.settings, mpe: 'qoldiq' } };
  assert.deepEqual(FLOW.settingsView(withS, 0), { paired: false, P: 0.99 });
  assert.deepEqual(FLOW.settingsView(withS, 1), { paired: false, P: 0.99, mpe: '5', modelKind: 'error' });
  // o'chirish: bo'sh `settings` obyekti qolmaydi → holat aynan boshlang'ich (eksport / xesh o'zgarmaydi)
  assert.deepEqual(FLOW.settingsPatch({ ...m, implicit: p.implicit }, 1, { mpe: undefined, modelKind: undefined }).implicit, m.implicit);
  // bitta noma'lum: hamma kalit umumiy sozlamaga; `implicit` ga tegilmaydi
  assert.deepEqual(FLOW.settingsPatch(IMPL1(), 0, { mpe: '5' }), { settings: { paired: false, P: 0.95, mpe: '5' } });
  const one = IMPL1();
  assert.equal(FLOW.settingsView(one, 0), one.settings, 'bitta noma\'lum — umumiy sozlamaning o\'zi');
  assert.deepEqual(m, IMPL(), 'sof funksiya');
});

test('P27b sozlamalar formasi: oshkormas, ikki noma\'lum — tanlov bor (nom va birlik bilan); MPE / CMC / diapazon TANLANGAN noma\'lumga (implicit.unknowns[j].settings); umumiy sozlamaga yozilmaydi → MV3 yo\'q; dvigatel natijasi oshkor yozuv bilan bir xil', () => {
  const { w, doc, state } = form(IMPL());
  const pick = doc.querySelector('#sel-settings-output');
  assert.ok(pick && doc.querySelector('[data-out-pick]'));
  assert.deepEqual([...pick.options].map(o => [o.value, o.textContent, o.selected]), [['0', 'Y1, g', true], ['1', 'Y2, mL', false]]);
  assert.equal(doc.querySelector('#typeb-settings .btn-primary'), null);
  change(w, field(doc, 'mpe'), '5');
  change(w, doc.querySelector('#sel-settings-output'), '1');
  assert.equal(field(doc, 'mpe').value, '');
  change(w, field(doc, 'mpe'), '7');
  change(w, field(doc, 'cmc'), '0.2');
  change(w, field(doc, 'modelKind'), 'error');
  change(w, field(doc, 'kMethod'), 'k2');
  w.TypeB.applySettings({ cmcRows: [ROW(5)], cmcKey: 'Q' });   // reestrdan CMC tanlash yo'li (src/ui/lab/app.js) — tanlangan noma'lumga
  const st = state();
  assert.deepEqual(st.implicit.unknowns.map(u => u.settings || null), [{ mpe: '5' }, { mpe: '7', cmc: '0.2', modelKind: 'error', cmcRows: [ROW(5)], cmcKey: 'Q' }]);
  assert.equal(st.settings.kMethod, 'k2');
  assert.deepEqual(Object.keys(st.settings).filter(k => FLOW.isOutputSetting(k)), []);
  assert.equal('outputs' in st, false);
  const r = E.evaluate(st);
  assert.ok(!r.error, r.error);
  assert.ok(!r.findings.some(f => f.rule === 'MV3'));
  assert.deepEqual(r.results.map(x => x.conf.mpe), [5, 7]);
  // oshkor yozuvdagi xuddi shu hisob (outputs[j].settings) — muvofiqlik va CMC natijalari bir xil
  const ex = MULTI(); ex.settings = st.settings;
  ex.outputs[0].settings = st.implicit.unknowns[0].settings; ex.outputs[1].settings = st.implicit.unknowns[1].settings;
  const re = E.evaluate(ex);
  assert.deepEqual(r.results.map(x => [x.conf && x.conf.mpe, x.conf && x.conf.pending, x.cmc, x.decision && x.decision.pending, x.cmcCheck || null, x.U]), re.results.map(x => [x.conf && x.conf.mpe, x.conf && x.conf.pending, x.cmc, x.decision && x.decision.pending, x.cmcCheck || null, x.U]));
});

test('P27b bitta noma\'lumli oshkormas hisob: tanlov YO\'Q; maydon umumiy `settings` ga; `implicit` obyekti o\'zgarmaydi (avvalgidek)', () => {
  const { w, doc, state } = form(IMPL1());
  assert.equal(doc.querySelector('[data-out-pick]'), null);
  const before = state();
  change(w, field(doc, 'mpe'), '5');
  const after = state();
  assert.deepEqual(after.settings, { ...before.settings, mpe: '5' });
  assert.deepEqual(after.implicit, before.implicit);
  assert.equal(E.evaluate(after).conf.mpe, 5);
});

test('P27b natija ekrani (oshkormas, ikki noma\'lum): model turi savoli va qaror qoidasi tasdig\'i HAR NOMA\'LUM uchun alohida → implicit.unknowns[j].settings; muvofiqlik va CMC bloklari o\'z chiqishida; umumiy sozlamada qolgan qiymat — MV3', async () => {
  const s = IMPL();
  s.implicit.unknowns[0].settings = { mpe: '5', modelKind: 'error' };
  s.implicit.unknowns[1].settings = { mpe: '1' };
  const w = results(s);
  const doc = w.document;
  const boxes = () => [...doc.querySelectorAll('[data-vector-chooser]')];
  assert.deepEqual(boxes().map(b => b.dataset.vectorChooser), ['0', '1']);
  assert.ok(boxes()[0].querySelector('[data-decision-chooser][data-out="0"]'), '1-noma\'lum: qoida kutilmoqda');
  const kind = boxes()[1].querySelector('[data-model-kind-chooser][data-out="1"]');
  assert.ok(kind, '2-noma\'lum: model turi savoli');
  kind.querySelector('[data-model-kind]').value = 'error';
  kind.querySelector('[data-model-kind-apply]').click();
  assert.deepEqual(w.appState.get().implicit.unknowns.map(u => u.settings), [{ mpe: '5', modelKind: 'error' }, { mpe: '1', modelKind: 'error' }]);
  const b0 = boxes()[0];
  b0.querySelector('[data-decision-rule-select]').value = 'simple';
  b0.querySelector('[data-decision-apply]').click();
  const st = w.appState.get();
  assert.equal(st.implicit.unknowns[0].settings.decisionRule, 'simple');
  assert.equal('decisionRule' in st.implicit.unknowns[1].settings, false, '2-noma\'lumga o\'tmagan');
  assert.equal('decisionRule' in st.settings, false);
  assert.equal('outputs' in st, false);
  assert.deepEqual(st.combined.results.map(x => (x.decision && x.decision.pending) || null), [null, 'rule']);
  assert.ok(st.combined.results[0].decision.verdict);
  assert.deepEqual(boxes().map(b => b.dataset.vectorChooser), ['1']);
  assert.deepEqual([...doc.querySelectorAll('[data-mv-conformity]')].map(b => b.dataset.mvConformity), ['Y1', 'Y2']);
  await w.Results.printReport();
  assert.deepEqual([...doc.querySelectorAll('#print-report [data-mv-conformity]')].map(b => b.dataset.mvConformity), ['Y1', 'Y2']);
  // chiqishga xos CMC (reestr jadvali nusxasi) — o'sha noma'lum blokida; U < CMC topilmasi
  const c = IMPL(); c.implicit.unknowns[1].settings = { cmcRows: [ROW(5)], cmcX: '0' };
  const wc = results(c);
  assert.deepEqual([...wc.document.querySelectorAll('[data-mv-conformity]')].map(b => b.dataset.mvConformity), ['Y2']);
  assert.ok(wc.document.querySelector('[data-finding="below_cmc"]'));
  // sozlamasiz — blok ham, tanlov ham yo'q (avvalgi ko'rinish)
  const plain = results(IMPL());
  assert.equal(plain.document.querySelector('[data-mv-conformity]'), null);
  assert.equal(plain.document.querySelector('[data-vector-chooser]'), null);
  // MV3: umumiy sozlamada qolgan chiqishga xos qiymat (fayl / import) — jimgina o'tmaydi; `cmc` — error
  const g = IMPL(); g.settings = { ...g.settings, mpe: '5', cmc: '0.1' };
  const f = E.evaluate(g).findings.find(x => x.rule === 'MV3');
  assert.deepEqual([f.code, f.severity, f.settings], ['output_settings_ignored', 'error', ['mpe', 'cmc']]);
  assert.ok(results(g).document.querySelector('[data-finding="output_settings_ignored"]'));
});
