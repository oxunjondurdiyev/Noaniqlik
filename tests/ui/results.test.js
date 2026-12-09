/* P22-3 (audit UX-06, UX-07) — "Natija" ekrani (jsdom; haqiqiy index.html, src/js/report.js, src/ui/results/menu.js, src/ui/io/app.js):
   • bloklar tartibi: natija kartasi + holat chizig'i → "Kalibrlash nuqtalari" bo'limi → muvofiqlik → topilmalar → KPI → byudjet →
     kirish kattaliklari; o'ng panelda faqat sozlamalar va MCM (topilmalar takrorlanmaydi);
   • sarlavha: bir qator ("Natija" + "Ko'proq"), panel-sub yo'q, eksport tugmalari faqat menyu ichida;
   • "Ko'proq" menyusi: aria-expanded, ↑ / ↓, Esc (fokus tugmaga qaytadi), tashqariga bosish; eksport bandi mavjud
     `data-io-act` delegatsiyasi orqali src/ui/io/app.js::exportCalc ni chaqiradi (fayl hosil bo'ladi);
   • ko'p nuqtali hisob: bo'lim standart holatda yopiq, holat chizig'ida "Nuqta i / n", nuqta almashtirish ishlaydi;
   • topilmalar: qisqa ro'yxat — "Nima uchun" / "Qanday tuzatish" ochiladigan qismda, matn yo'qolmaydi.
   Hisob o'zgarmagan: bu yerda faqat ko'rinish tekshiriladi (natija qiymatlari — tests/run-cases.test.js va boshqalar). */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const F = require('../../src/report/findings.js');
const M = require('../../src/io/calc-meta.js');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { reportBridge } = require('./lib.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pctx = { window: {} };
vm.runInNewContext(read('src/data/presets.js'), pctx);
const DENSITY = JSON.parse(JSON.stringify(pctx.window.PRESETS.density));
const INDEX = read('index.html');
// index.html dagi lug'at fayllari — shu tartibda (yangi kalitlar: src/js/i18n-shell.js)
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);

const densityState = () => ({ params: DENSITY.params, n: 5, measurements: DENSITY.sampleData, directions: [], model: { formula: DENSITY.formula, unit: DENSITY.unit },
  settings: { paired: true, P: 0.9545, modelKind: 'unknown', autoMcm: false }, covB: {}, typeB: DENSITY.typeBComponents.map(c => ({ ...c })) });
/** Topilmasiz hisob (tests/ui/findings.test.js dagi "topilma yo'q" holati bilan bir xil kirish) */
const cleanState = () => ({ params: ['X'], n: 10, measurements: { X: [10.02, 10.01, 10.03, 10.02, 10.01, 10.02, 10.03, 10.02, 10.01, 10.02] }, model: { formula: '' }, directions: [], covB: {},
  settings: { modelKind: 'value' }, typeB: [{ name: 'Rezolyutsiya', param: 'X', halfWidth: 0.004, distribution: 'resol' }, { name: 'Harorat ta\'siri', param: 'X', halfWidth: 0.002, distribution: 'rect' }] });

let w, doc, downloads, tabs;
const $ = sel => doc.querySelector(sel);
const tick = () => new Promise(r => setTimeout(r, 0));
const key = (el, k) => el.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const after = (a, b) => !!(a.compareDocumentPosition(b) & w.Node.DOCUMENT_POSITION_FOLLOWING);
const root = () => doc.getElementById('results-content');
function setCalc(state) {
  const r = E.evaluate(state);
  assert.ok(!r.error, 'hisob xatosiz');
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {}, ...state, combined: r });
  return r;
}

before(async () => {
  const dom = new JSDOM(INDEX, { url: 'https://example.test/', runScripts: 'outside-only' });
  w = dom.window; doc = w.document; downloads = []; tabs = [];
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.eval(read('src/js/state.js'));
  w.Calc = { ...E, roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, findingText: F.findingText, newMeta: M.newMeta, metaFor: M.metaFor, ...reportBridge };
  w.showToast = () => {};
  w.printCalls = 0;
  w.print = () => { w.printCalls++; };
  w.confirm = () => true;
  w.switchTab = t => { tabs.push(t); doc.dispatchEvent(new w.CustomEvent('tabchange', { detail: { tab: t } })); };
  w.Element.prototype.scrollIntoView = function () { this.dataset.scrolled = '1'; };
  w.Blob = function (parts, o) { this.parts = parts; this.type = o && o.type; };
  w.URL.createObjectURL = b => { downloads.push(b); return 'blob:test'; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { downloads[downloads.length - 1].name = this.download; };
  w.eval(read('src/js/points.js'));
  w.eval(read('src/js/report.js'));
  w.eval(read('src/ui/results/menu.js'));
  w.Results.init();
  global.window = w; global.document = doc;
  await import(pathToFileURL(path.join(ROOT, 'src/ui/io/app.js')).href);
});

test('index.html: sarlavha bir qator — "Natija" + "Ko\'proq"; panel-sub yo\'q; eksport tugmalari faqat menyu ichida', () => {
  const head = $('#tab-results .panel-header');
  assert.equal(head.querySelector('.panel-title').dataset.i18n, 'rs_title');
  assert.equal(w.i18n.t('rs_title'), 'Natija');
  assert.equal($('#tab-results .panel-sub'), null);
  const menu = doc.getElementById('results-more-menu'), btn = doc.getElementById('btn-results-more');
  assert.equal(btn.tagName, 'BUTTON');
  assert.equal(btn.getAttribute('aria-haspopup'), 'menu');
  assert.equal(btn.getAttribute('aria-expanded'), 'false');
  assert.equal(btn.getAttribute('aria-controls'), 'results-more-menu');
  assert.equal(menu.getAttribute('role'), 'menu');
  assert.equal(menu.hidden, true);
  const io = [...doc.querySelectorAll('#tab-results [data-io-act]')];
  assert.deepEqual(io.map(b => b.dataset.ioAct + ':' + (b.dataset.ioFormat || '')), ['export:json', 'export:xlsx', 'export:csv', 'import-calc:']);
  for (const b of io) { assert.equal(b.closest('[role="menu"]'), menu, 'menyu ichida'); assert.equal(b.getAttribute('role'), 'menuitem'); assert.equal(b.tagName, 'BUTTON'); }
  assert.deepEqual([...menu.querySelectorAll('[data-rs-more]')].map(b => b.dataset.rsMore), ['points', 'report-form', 'settings']);
  for (const it of menu.querySelectorAll('[role="menuitem"]')) assert.ok(it.dataset.i18n, 'matn i18n orqali');
  // hisobot shakli va rekvizitlar — oynada (src/ui/report/app.js [data-report-bar] ni to'ldiradi); sarlavhada emas
  assert.equal(head.querySelector('[data-report-bar]'), null);
  assert.ok($('#rs-report-dialog [data-report-bar]'));
  assert.equal(doc.getElementById('rs-report-dialog').hidden, true);
  // P22-1 qoidasi: qadam panelida aynan bitta asosiy tugma; "Hisobot" ga o'tish — o'sha
  assert.equal(doc.querySelectorAll('#tab-results .panel-footer [data-primary]').length, 1);
  assert.equal(head.querySelectorAll('.btn-primary').length, 0);
  // CSP: inline uslub / skript yo'q
  assert.equal(doc.querySelectorAll('#tab-results [style], #rs-report-dialog [style]').length, 0);
});

test('bloklar tartibi: karta → nuqtalar bo\'limi → muvofiqlik → topilmalar → KPI → byudjet → kirish; o\'ng panelda topilmalar yo\'q', () => {
  setCalc({ ...densityState(), settings: { ...densityState().settings, mpe: 0.005 } });
  const el = root();
  const order = ['[data-hero]', '[data-hero-status]', '[data-points-section]', '[data-results-block="conformity"]', '[data-results-block="findings"]',
    '[data-results-block="kpi"]', '[data-results-block="budget"]', '[data-results-block="inputs"]', '.results-side'];
  const nodes = order.map(s => { const n = el.querySelector(s); assert.ok(n, s); return n; });
  for (let i = 1; i < nodes.length; i++) assert.ok(after(nodes[i - 1], nodes[i]), order[i - 1] + ' → ' + order[i]);
  for (const n of nodes.slice(0, -1)) assert.ok(n.closest('.results-main'), 'asosiy ustunda');
  assert.ok(el.querySelector('[data-results-block="kpi"] [data-kpi-grid]'));
  assert.ok(el.querySelector('[data-results-block="budget"] [data-budget-panel="table"]'));
  assert.ok(el.querySelector('[data-results-block="conformity"] [data-model-kind-line]'), 'muvofiqlik bloki mavjud bo\'lsa — kartadan keyin');
  // topilmalar: aynan bitta blok, asosiy ustunda; o'ng panelda — faqat sozlamalar va MCM
  const fnd = el.querySelectorAll('[data-findings-scope="gum"]');
  assert.equal(fnd.length, 1);
  assert.ok(fnd[0].closest('[data-results-block="findings"]'));
  assert.equal(el.querySelector('.results-side [data-findings-scope="gum"]'), null);
  assert.deepEqual([...el.querySelectorAll('.results-side [data-side]')].map(x => x.dataset.side), ['settings', 'mc']);
  assert.ok(el.querySelector('.results-side [data-goto-settings]'));
  assert.ok(el.querySelector('.results-side [data-mc-panel]'));
  assert.doesNotMatch(el.textContent, /\b(null|undefined|NaN)\b/);
});

test('muvofiqlik bayonoti yo\'q bo\'lsa blok bo\'sh (joy egallamaydi); topilma yo\'q — bitta qisqa blok', () => {
  const r = setCalc(cleanState());
  assert.deepEqual(r.findings, []);
  const el = root();
  assert.equal(el.querySelector('[data-results-block="conformity"]').children.length, 0);
  const b = el.querySelector('[data-results-block="findings"] [data-findings]');
  assert.equal(b.querySelector('.findings-empty').textContent, w.i18n.t('fnd_none'));
  assert.equal(b.querySelectorAll('.finding').length, 0);
  // holat chizig'ida faqat mavjud narsalar: MCM talab qilinmagan, shablon va nuqta yo'q
  assert.equal(el.querySelector('[data-status-chip="mcm"], [data-status-chip="template"], [data-status-chip="point"]'), null);
  const notes = el.querySelector('[data-status-chip="notes"]');
  assert.equal(!!notes, (r.notes || []).length > 0);
  if (notes) { assert.equal(notes.getAttribute('aria-expanded'), 'false'); assert.equal(el.querySelector('[data-status-panel="notes"]').hidden, true); }
});

test('holat chizig\'i: MCM nishoni to\'liq blokni ochadi / yopadi (aria-expanded); mazmun DOM da saqlanadi', () => {
  const r = setCalc(densityState());
  assert.equal(r.mcm.required, true);
  const el = root();
  const chip = el.querySelector('[data-status-chip="mcm"]');
  assert.equal(chip.tagName, 'BUTTON');
  assert.match(chip.textContent, /^MCM: /);
  const panel = () => root().querySelector('[data-status-panel="mcm"]');
  assert.equal(chip.getAttribute('aria-controls'), panel().id);
  // MCM bajarilmagan (autoMcm o'chiq) — "ishga tushirish" kerak: to'liq matn standart holatda ochiq
  assert.equal(chip.getAttribute('aria-expanded'), 'true');
  assert.equal(panel().hidden, false);
  assert.ok(panel().querySelector('[data-mcm-status]'));
  assert.ok(panel().querySelector('[data-mcm-run]'));
  chip.click();
  assert.equal(chip.getAttribute('aria-expanded'), 'false');
  assert.equal(panel().hidden, true);
  assert.ok(panel().querySelector('[data-mcm-status]'), 'yopiq holatda ham mazmun olib tashlanmaydi');
  w.Results.render();                                             // tanlov qayta chizishda saqlanadi
  assert.equal(root().querySelector('[data-status-chip="mcm"]').getAttribute('aria-expanded'), 'false');
  root().querySelector('[data-status-chip="mcm"]').click();
  assert.equal(panel().hidden, false);
});

test('topilmalar — qisqa ro\'yxat: "Nima uchun" / "Qanday tuzatish" ochiladigan qismda; matn yo\'qolmaydi; holat saqlanadi', () => {
  const r = setCalc(densityState());
  const el = root();
  const list = w.Results.findingsOf(r, w.appState.get());
  assert.ok(list.length > 0);
  const items = [...el.querySelectorAll('[data-results-block="findings"] .finding')];
  assert.equal(items.length, list.length, 'hech bir topilma yashirilmagan');
  const m5 = items.find(f => f.dataset.finding === 'mcm_required');
  assert.ok(m5);
  const more = m5.querySelector('details.finding-more');
  assert.equal(more.open, false);
  assert.equal(more.querySelector('summary').textContent, w.i18n.t('fnd_why') + ' · ' + w.i18n.t('fnd_fix'));
  const tx = F.findingText(list.find(f => f.code === 'mcm_required'), k => w.i18n.t(k));
  assert.ok(more.querySelector('.finding-why').textContent.includes(tx.why));
  assert.ok(more.querySelector('.finding-fix').textContent.includes(tx.fix));
  assert.ok(m5.querySelector(':scope > .finding-what').textContent.includes(tx.what), 'bir qatorli matn — ochiq holda');
  for (const f of items) for (const c of f.children) assert.ok(c.classList.contains('finding-what') || c.classList.contains('finding-more') || c.classList.contains('finding-accepted'), 'topilma: nishon + matn, qolgani ochiladigan qismda');
  more.open = true;
  more.dispatchEvent(new w.Event('toggle'));
  w.Results.render();
  assert.equal(root().querySelector('[data-finding="mcm_required"] details.finding-more').open, true, 'ochilgan topilma qayta chizishda ochiq qoladi');
});

test('"Ko\'proq" menyusi: ochiladi / yopiladi, aria-expanded, ↑ / ↓, Esc — fokus tugmaga qaytadi, tashqariga bosish yopadi', () => {
  setCalc(densityState());
  const btn = doc.getElementById('btn-results-more'), menu = doc.getElementById('results-more-menu');
  const items = [...menu.querySelectorAll('[role="menuitem"]')];
  btn.click();
  assert.equal(menu.hidden, false);
  assert.equal(btn.getAttribute('aria-expanded'), 'true');
  assert.equal(doc.activeElement, items[0]);
  key(doc.activeElement, 'ArrowDown');
  assert.equal(doc.activeElement, items[1]);
  key(doc.activeElement, 'ArrowUp'); key(doc.activeElement, 'ArrowUp');
  assert.equal(doc.activeElement, items[items.length - 1], 'aylanma');
  key(doc.activeElement, 'Home');
  assert.equal(doc.activeElement, items[0]);
  key(doc.activeElement, 'End');
  assert.equal(doc.activeElement, items[items.length - 1]);
  key(doc.activeElement, 'Escape');
  assert.equal(menu.hidden, true);
  assert.equal(btn.getAttribute('aria-expanded'), 'false');
  assert.equal(doc.activeElement, btn, 'fokus tugmaga qaytdi');
  key(btn, 'ArrowDown');                                           // tugmada ↓ — menyuni ochadi
  assert.equal(menu.hidden, false);
  root().click();                                                  // tashqariga bosish
  assert.equal(menu.hidden, true);
  btn.click(); btn.click();                                        // tugma — almashtirgich
  assert.equal(menu.hidden, true);
  btn.click();
  w.switchTab('data');                                             // yorliq almashsa menyu yopiladi
  assert.equal(menu.hidden, true);
});

test('eksport bandi: mavjud data-io-act delegatsiyasi (src/ui/io/app.js) ishlaydi — fayl hosil bo\'ladi; menyu yopiladi', async () => {
  setCalc(densityState());
  const btn = doc.getElementById('btn-results-more'), menu = doc.getElementById('results-more-menu');
  downloads.length = 0;
  btn.click();
  menu.querySelector('[data-io-act="export"][data-io-format="json"]').click();
  for (let i = 0; i < 20 && !downloads.length; i++) await tick();
  assert.equal(downloads.length, 1, 'UCIO.exportCalc chaqirildi');
  assert.equal(downloads[0].type, 'application/json');
  assert.match(downloads[0].name, /\.json$/);
  const docJson = JSON.parse(downloads[0].parts.join(''));
  assert.equal(docJson.format, 'uc-calc/1');
  assert.equal(menu.hidden, true);
  assert.equal(doc.activeElement, btn);
});

test('menyu bandlari: "Hisob sozlamalari" → B tur qadami; "Hisobot shakli va rekvizitlar" → oyna (Esc yopadi, fokus qaytadi)', () => {
  setCalc(densityState());
  const btn = doc.getElementById('btn-results-more'), menu = doc.getElementById('results-more-menu');
  tabs.length = 0;
  btn.click();
  menu.querySelector('[data-rs-more="settings"]').click();
  assert.deepEqual(tabs, ['typeb']);
  assert.equal(doc.getElementById('typeb-settings').dataset.scrolled, '1');
  assert.equal(menu.hidden, true);
  // o'ng paneldagi tugma — o'sha amal
  tabs.length = 0;
  root().querySelector('[data-goto-settings]').click();
  assert.deepEqual(tabs, ['typeb']);
  const dlg = doc.getElementById('rs-report-dialog');
  btn.click();
  menu.querySelector('[data-rs-more="report-form"]').click();
  assert.equal(dlg.hidden, false);
  assert.equal(dlg.querySelector('[role="dialog"]').getAttribute('aria-modal'), 'true');
  assert.ok(dlg.contains(doc.activeElement), 'fokus oyna ichida');
  key(doc.activeElement, 'Escape');
  assert.equal(dlg.hidden, true);
  assert.equal(doc.activeElement, btn);
  btn.click();
  menu.querySelector('[data-rs-more="report-form"]').click();
  doc.getElementById('rs-report-dialog-close').click();
  assert.equal(dlg.hidden, true);
});

test('natija qadamida yuqori paneldagi "Hisobot" takrorlanmaydi (boshqa qadamlarda ko\'rinadi)', async () => {
  const top = doc.getElementById('btn-print');
  w.switchTab('results');
  assert.equal(top.classList.contains('is-step-dup'), true);
  w.switchTab('data');
  assert.equal(top.classList.contains('is-step-dup'), false);
  // P25 U-04: Hisobot qadamida ham yashirin; hech bir qadamda ko'k (btn-primary) emas
  w.switchTab('report');
  assert.equal(top.classList.contains('is-step-dup'), true);
  assert.equal(top.classList.contains('btn-primary'), false);
  await w.Results.renderReportTab();   // tabchange boshlagan ko'rinish tugashini kutish (keyingi testdagi chop etish band bo'lmasin)
  w.switchTab('results');
});

test('Ctrl+P natija qadamida avvalgidek A4 hisobotni chop etadi (yuqori paneldagi "Hisobot" yashirin bo\'lsa ham)', async () => {
  setCalc(densityState());
  doc.getElementById('app').classList.remove('hidden');
  doc.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-results'));
  w.switchTab('results');
  assert.equal(doc.getElementById('btn-print').classList.contains('is-step-dup'), true);
  const before = w.printCalls;
  const out = doc.getElementById('print-report');
  out.innerHTML = '';
  const ev = new w.KeyboardEvent('keydown', { key: 'p', ctrlKey: true, bubbles: true, cancelable: true });
  doc.dispatchEvent(ev);
  assert.equal(ev.defaultPrevented, true, 'brauzerning standart chop etishi o\'rniga ilova hisoboti');
  for (let i = 0; i < 200 && w.printCalls === before; i++) await tick();
  assert.equal(w.printCalls, before + 1, 'window.print chaqirildi');
  assert.ok(out.classList.contains('report-doc'));
  assert.ok(out.querySelector('table.report-frame'), 'A4 hujjat qurilgan');
  assert.match(out.textContent, /0[.,]9982/);
  // yashirin tugmaning o'zi ham ishlaydi (klaviatura / dastur orqali): "Hisobot" qadamiga o'tadi yoki chop etadi
  const calls = w.printCalls;
  tabs.length = 0;
  doc.getElementById('btn-print').click();
  for (let i = 0; i < 50 && !tabs.length && w.printCalls === calls; i++) await tick();
  assert.ok(tabs.includes('report') || w.printCalls > calls);
  doc.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-results'));
});

test('ko\'p nuqtali hisob: bo\'lim standart holatda yopiq; "Nuqta i / n"; menyu bandi ochadi; nuqta almashtirish ishlaydi', () => {
  const st = densityState();
  setCalc(st);
  // uch nuqta (o'quv namunasi: bir xil model, bitta kuzatuv o'zgartirilgan — faqat ekran mantiqi tekshiriladi)
  for (let i = 0; i < 3; i++) {
    const m = JSON.parse(JSON.stringify(st.measurements));
    const p0 = st.params[0];
    m[p0][0] = String(Number(m[p0][0]) + i * 0.01);
    w.appState.set({ measurements: m, combined: E.evaluate({ ...st, measurements: m }), currentPoint: null });
    const res = w.Points.save('P' + (i + 1));
    assert.ok(!res || !res.error);
  }
  const pts = w.appState.get('points');
  assert.equal(pts.length, 3);
  w.Points.load(pts[0].id);
  const sect = () => root().querySelector('[data-points-section]');
  assert.equal(sect().tagName, 'DETAILS');
  assert.equal(sect().open, false, 'standart holatda yopiq');
  assert.ok(after(root().querySelector('[data-hero]'), sect()), 'kartadan keyin');
  assert.equal(sect().querySelector('[data-points-count]').textContent, '3');
  const chip = () => root().querySelector('[data-status-chip="point"]');
  assert.equal(chip().textContent, 'Nuqta 1 / 3');
  // jadval va amallar — bo'lim ichida, o'zgarmagan
  assert.equal(sect().querySelectorAll('[data-pt-load]').length, 3);
  assert.ok(sect().querySelector('#btn-pt-save') && sect().querySelector('#btn-pt-new') && sect().querySelector('#pt-uniform-k'));
  // "Ko'proq" → "Kalibrlash nuqtalari" bo'limni ochadi
  doc.getElementById('btn-results-more').click();
  doc.querySelector('#results-more-menu [data-rs-more="points"]').click();
  assert.equal(sect().open, true);
  assert.equal(sect().dataset.scrolled, '1');
  // nuqta almashtirish: natija kartasi va nishon yangilanadi; bo'lim ochiq qoladi
  const y1 = root().querySelector('[data-hero-value]').textContent;
  sect().querySelectorAll('[data-pt-load]')[2].click();
  assert.equal(w.appState.get('currentPoint'), pts[2].id);
  assert.equal(chip().textContent, 'Nuqta 3 / 3');
  assert.equal(sect().open, true);
  assert.equal(sect().querySelector('tr.row-active strong').textContent, 'P3');
  assert.equal(typeof y1, 'string');
  // nishon ham bo'limni ochadi
  sect().open = false; sect().dispatchEvent(new w.Event('toggle'));
  w.Results.render();
  assert.equal(sect().open, false);
  chip().click();
  assert.equal(sect().open, true);
  // natijasiz holat (yangi nuqta kiritilmoqda): saqlangan nuqtalar ko'rinib turadi
  w.appState.set({ combined: null, currentPoint: null });
  assert.equal(sect().open, true);
  assert.ok(root().querySelector('.empty-state'));
  assert.equal(sect().querySelectorAll('[data-pt-load]').length, 3);
});

test('yangi matn kalitlari uch tilda (rs_title, rs_more …)', () => {
  const keys = ['rs_title', 'rs_more', 'rs_more_points', 'rs_more_report', 'rs_more_settings', 'rs_close', 'rs_points_section', 'rs_side2', 'rs_point_of', 'rs_point_new', 'rs_chip_template', 'rs_chip_notes'];
  for (const lang of ['uz', 'ru', 'en']) {
    w.i18n.lang = lang;
    for (const k of keys) { const v = w.i18n.t(k); assert.ok(v && v !== k, lang + ': ' + k); }
  }
  w.i18n.lang = 'uz';
});

// oxirgi test: holatda `outputs` qoldiradi
test('ko\'p chiqishli natija (JCGM 102:2011 §9.2.2): alohida "Hisobot" tugmasi yo\'q (#btn-print-mv) — yagona [data-primary]; mazmun o\'zgarmagan', () => {
  const C = require('../cases/jcgm102/jcgm102-9-2-2-guf.json');
  const st = JSON.parse(JSON.stringify(C.modelSpec.state));
  const r = E.evaluate(st);
  assert.equal(r.mode, 'MULTIVARIATE');
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {}, implicit: null, ...st, combined: r });
  const el = root();
  assert.ok(el.querySelector('[data-mv-section]'), 'vektor bo\'limi');
  assert.ok(el.querySelector('[data-vector-points]'));
  assert.ok(el.querySelector('[data-mc-panel]'));
  assert.equal(doc.getElementById('btn-print-mv'), null);
  assert.equal(el.querySelector('.page-header-row'), null);
  const rep = [...doc.querySelectorAll('#tab-results button, #tab-results a')].filter(b => !b.closest('[hidden]') && /Hisobot|Report/.test(b.textContent));
  assert.deepEqual(rep.map(b => b.dataset.primary), ['1'], '"Hisobot" so\'zli tugma — faqat qadamning asosiy tugmasi');
  // saqlangan vektor nuqtalar bilan natijasiz holat — u yerda ham takror tugma yo'q
  w.appState.set({ combined: r });
  w.Points.save('V1');
  w.appState.set({ combined: null, currentPoint: null });
  assert.ok(root().querySelector('[data-vector-points]'));
  assert.equal(doc.getElementById('btn-print-mv'), null);
});

test('P25 U-05: natija birligi bo\'sh — kartadan keyin izoh va Model qadamiga o\'tish; birlik taxmin qilinmaydi, natija o\'zgarmaydi', async () => {
  const st = densityState();
  st.model = { ...st.model, unit: '' };
  const r = setCalc(st);
  assert.equal(r.unit || '', '', 'dvigatel birlikni taxmin qilmaydi');
  w.switchTab('results');
  const note = root().querySelector('[data-unit-missing]');
  assert.ok(note, 'izoh bor');
  assert.equal(note.textContent.includes(w.i18n.t('p25_unit_missing')), true);
  assert.ok(after(root().querySelector('.hero-card, [data-results-block="hero"] > *'), note), 'kartadan keyin');
  assert.equal(note.querySelector('.btn-primary'), null, 'yangi asosiy tugma emas');
  if (!doc.getElementById('model-unit')) doc.body.insertAdjacentHTML('beforeend', '<input id="model-unit">');   // table.js bu muhitda yuklanmagan
  note.querySelector('[data-unit-goto]').click();
  await tick();
  assert.equal(tabs[tabs.length - 1], 'model', 'Model qadamiga o\'tdi');
  assert.equal(doc.activeElement && doc.activeElement.id, 'model-unit', 'birlik maydoniga fokus');
  // birlik bor — izoh yo'q
  setCalc(densityState());
  w.switchTab('results');
  assert.equal(root().querySelector('[data-unit-missing]'), null);
});

test('P25 Q-U4 (tavsiya): ν_eff = ∞ — natija kartasida "ν qoidasi" belgisi ekranda yashirin; chekli ν_eff da ko\'rinadi', () => {
  const inf = setCalc({ params: ['X'], n: 1, measurements: { X: [10.02] }, model: { formula: '' }, directions: [], covB: {}, settings: { modelKind: 'value', autoMcm: false }, typeB: [{ name: 'Harorat', param: 'X', halfWidth: 0.002, distribution: 'rect' }] });
  assert.equal(inf.nuEff, Infinity);
  w.switchTab('results');
  const rule = root().querySelector('[data-hero] .hero-rule');
  assert.ok(rule && rule.hidden, 'ν = ∞ — yashirin');
  const fin = setCalc(densityState());
  assert.ok(Number.isFinite(fin.nuEff));
  w.switchTab('results');
  assert.equal(root().querySelector('[data-hero] .hero-rule').hidden, false, 'chekli ν — ko\'rinadi');
});
