/* P22-9 — "Tushuntirishni ilova sifatida qo'shish" belgisi (#rs-report-dialog; src/ui/report/app.js) va bosma hisobotdagi ilova
   (src/js/report.js → UCExplain.annexHTML → src/report/forms.js). jsdom; haqiqiy index.html, report.js, menu.js va ES modullar.
   Tekshiriladi: belgi shakl tanlovidan keyin, standart holatda O'CHIQ; holat faqat sessionStorage uc_report_doc_v1 da
   (explainAnnex) — uc_report_lab_v1 / shakl tanlovi o'zgarmaydi; yoqilganda A4 hisobotda ilova bor, o'chirilganda — yo'q;
   pastki qism (xesh, QR) ikkala holatda bir xil; ko'p nuqtali hisobda — faqat joriy nuqta; ko'p chiqishli natijada ham (ekrandagidek);
   tushuntirish yo'q holatda — disabled + izoh; xotira ishlamasa — xato yo'q, belgi o'chiq. Hisob yo'q. */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const L = require('../cases/lib.js');
const E = L.engine;
const F = require('../../src/report/findings.js');
const M = require('../../src/io/calc-meta.js');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { reportBridge } = require('./lib.js');
const { explain } = require('../../src/ui/explain/model.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const cases = L.loadCases();
const caseOf = id => cases.find(c => c.id === id);
const DOC_KEY = 'uc_report_doc_v1', LAB_KEY = 'uc_report_lab_v1';
const META = { id: 'calc-p22-9', createdAt: '2026-12-03T10:00:00.000Z' };

let w, doc, events;
const $ = s => doc.querySelector(s);
const tick = () => new Promise(r => setTimeout(r, 0));
const toggle = () => $('#rs-report-dialog [data-report-annex-toggle]');
function setAnnex(on) {
  const cb = toggle();
  cb.checked = on;
  cb.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function setGum(id, extra = {}) {
  const spec = caseOf(id).modelSpec;
  const r = E.evaluate(spec);
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {}, ...spec.state, settings: { ...(spec.state.settings || {}), autoMcm: false }, calcMeta: META, combined: r, ...extra });
  return r;
}
async function paper() {
  const el = doc.createElement('article');
  el.className = 'paper report-doc';
  doc.body.appendChild(el);
  await w.Results.preview(el);
  return el;
}

before(async () => {
  const dom = new JSDOM(INDEX, { url: 'https://example.test/', runScripts: 'outside-only' });
  w = dom.window; doc = w.document; events = [];
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.eval(read('src/js/state.js'));
  w.Calc = { ...E, roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, findingText: F.findingText, newMeta: M.newMeta, metaFor: M.metaFor, ...reportBridge };
  w.showToast = () => {};
  w.switchTab = () => {};
  w.print = () => {};
  w.eval(read('src/js/points.js'));
  w.eval(read('src/js/report.js'));
  w.eval(read('src/ui/results/menu.js'));
  w.Results.init();
  global.window = w; global.document = doc; global.CustomEvent = w.CustomEvent;
  doc.addEventListener('uc:report-options', e => events.push(e.detail));
  await import(pathToFileURL(path.join(ROOT, 'src/ui/explain/app.js')).href);
  await import(pathToFileURL(path.join(ROOT, 'src/ui/report/app.js')).href);
  await tick();
});

test('belgi: #rs-report-dialog da, shakl tanlovidan KEYIN; standart holatda o\'chiq; yonida "avtomatik izoh" izohi; yangi tugma yo\'q', () => {
  const bar = $('#rs-report-dialog [data-report-bar]');
  const cb = toggle();
  assert.ok(cb, 'belgi bor');
  assert.equal(cb.type, 'checkbox');
  assert.equal(cb.checked, false);
  assert.equal(cb.disabled, false);
  assert.ok(bar.querySelector('[data-report-form-select]').compareDocumentPosition(cb) & w.Node.DOCUMENT_POSITION_FOLLOWING, 'shakl tanlovidan keyin');
  assert.equal(cb.closest('label').textContent.trim(), w.i18n.t('rp_explain_annex'));
  assert.equal(bar.querySelector('[data-report-annex-hint]').textContent, w.i18n.t('rp_explain_annex_hint'));
  assert.equal(cb.getAttribute('aria-describedby'), 'report-annex-hint');
  assert.equal(w.UCReport.options().explainAnnex, false);
  assert.equal(w.sessionStorage.getItem(DOC_KEY), null);
  // natija ekranida yagona "Hisobot" (P22-3) — belgi dialog ichida, tugma emas
  assert.equal(doc.querySelectorAll('[data-report-annex-toggle]').length, 1);
  assert.equal(bar.querySelectorAll('button').length, 1, 'barda faqat avvalgi "Rekvizitlar" tugmasi');
  // matnlar uch tilda
  for (const k of ['rp_explain_annex', 'rp_explain_annex_hint', 'rp_explain_annex_na', 'rf_annex_explain_title', 'rf_annex_explain_mark', 'rf_annex_point', 'rf_annex_point_new']) {
    const all = w.i18n.all(k);
    for (const lang of ['uz', 'ru', 'en']) assert.ok(all[lang] !== k && all[lang].trim(), `${lang}: ${k}`);
  }
});

test('bosma: belgi o\'chiq — ilova yo\'q; yoqilgan — ilova (sarlavha, belgi, ekrandagi bandlar); pastki qism (xesh, QR) bir xil', async () => {
  const r = setGum('excel-gas-p2');
  const off = await paper();
  assert.equal(off.querySelector('section.report-annex'), null, 'standart holatda ilova yo\'q');
  setAnnex(true);
  const on = await paper();
  const sec = on.querySelector('table.report-frame > tbody.report-frame-body section.report-annex[data-report-annex="explain"]');
  assert.ok(sec, 'ilova ramka ichida');
  assert.equal(sec.querySelector('[data-report-annex-title]').textContent, w.i18n.t('rf_annex_explain_title'));
  assert.equal(sec.querySelector('[data-report-annex-mark]').textContent, w.i18n.t('rf_annex_explain_mark'));
  assert.deepEqual([...sec.querySelectorAll('[data-explain-code]')].map(x => x.dataset.explainCode),
    explain(r, w.appState.get(), { t: k => w.i18n.t(k) }).items.map(i => i.code), 'ekrandagi model bilan bir xil');
  const foot = el => el.querySelector('tfoot.report-frame-foot').innerHTML;
  assert.ok(/[0-9a-f]{64}/.test(foot(on)), 'pastki qismda xesh');
  assert.equal(foot(on), foot(off), 'xesh / QR / holat ilovaga bog\'liq emas');
  assert.equal(on.querySelector('table.report-frame').dataset.reportStatus, off.querySelector('table.report-frame').dataset.reportStatus);
  setAnnex(false);
  assert.equal((await paper()).querySelector('section.report-annex'), null);
});

test('saqlash: faqat sessionStorage uc_report_doc_v1.explainAnnex; uc_report_lab_v1 va shakl tanlovi o\'zgarmaydi; hodisa tarqaladi', () => {
  w.UCReport.setForm('budget');
  const lab = w.localStorage.getItem(LAB_KEY);
  const form = w.UCReport.options().form;
  events.length = 0;
  setAnnex(true);
  assert.equal(JSON.parse(w.sessionStorage.getItem(DOC_KEY)).explainAnnex, true);
  assert.equal(w.localStorage.getItem(LAB_KEY), lab, 'laboratoriya yozuvi o\'zgarmagan');
  assert.doesNotMatch(lab, /explainAnnex/);
  assert.equal(w.UCReport.options().form, form);
  assert.equal(w.UCReport.options().explainAnnex, true);
  assert.deepEqual(events, [{ explainAnnex: true }]);
  // rekvizitlar saqlansa ham belgi saqlanadi (bitta hujjat yozuvi)
  w.UCReport.setRequisites({ ...w.UCReport.options().requisites, reportNo: 'K-9' });
  assert.deepEqual(JSON.parse(w.sessionStorage.getItem(DOC_KEY)), { reportNo: 'K-9', explainAnnex: true });
  setAnnex(false);
  assert.deepEqual(JSON.parse(w.sessionStorage.getItem(DOC_KEY)), { reportNo: 'K-9' }, 'o\'chiq — maydon yozilmaydi');
  assert.doesNotMatch(w.localStorage.getItem(LAB_KEY), /explainAnnex/);
  // P22-6a: shakl tanlovi standartga qaytariladi (keyingi testlar uchun)
  w.UCReport.setForm('calibration_certificate');
});

test('ko\'p nuqtali hisob: faqat JORIY nuqta — "Nuqta 2 / 3 uchun", bitta ilova', async () => {
  const pts = ['excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3'].map((id, i) => {
    const spec = caseOf(id).modelSpec;
    return { id: 'p' + (i + 1), label: String(i + 1), snapshot: spec.state, result: E.evaluate(spec), acceptances: {}, meta: META };
  });
  const r2 = setGum('excel-gas-p2', { points: pts, currentPoint: 'p2' });
  setAnnex(true);
  const el = await paper();
  assert.ok(el.querySelectorAll('[data-report-point]').length >= 3, 'asosiy qismda barcha nuqtalar');
  const secs = el.querySelectorAll('section.report-annex');
  assert.equal(secs.length, 1, 'ilova — bitta (barcha nuqtalar uchun emas)');
  assert.equal(secs[0].querySelector('[data-report-annex-point]').textContent, 'Nuqta 2 / 3 uchun');
  assert.deepEqual([...secs[0].querySelectorAll('[data-explain-code]')].map(x => x.dataset.explainCode),
    explain(r2, w.appState.get(), { t: k => w.i18n.t(k) }).items.map(i => i.code));
  // joriy nuqta almashsa — ilova ham almashadi
  w.appState.set({ currentPoint: 'p3', combined: pts[2].result });
  assert.equal((await paper()).querySelector('[data-report-annex-point]').textContent, 'Nuqta 3 / 3 uchun');
  setAnnex(false);
});

test('ko\'p chiqishli natija: ilova har chiqish bo\'yicha (ekrandagidek); vektor nuqtalar joriy natijasiz — disabled + izoh, ilova yo\'q', async () => {
  const mvState = caseOf('jcgm102-9-2-2-guf').modelSpec.state || caseOf('jcgm102-9-2-2-guf').modelSpec;
  const mv = L.run(caseOf('jcgm102-9-2-2-guf')).r;
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {}, ...mvState, settings: { ...(mvState.settings || {}), autoMcm: false }, calcMeta: META, combined: mv });
  w.UCReport.renderBar();
  assert.equal(toggle().disabled, false);
  setAnnex(true);
  const sec = (await paper()).querySelector('section.report-annex');
  assert.ok(sec, 'ko\'p chiqishli hisobotda ilova');
  assert.deepEqual([...new Set([...sec.querySelectorAll('.badge')].map(b => b.textContent))].filter(x => mv.symbols.includes(x)), [...mv.symbols]);
  // egasi qarori 2026-12-03: korrelyatsiya yoritilmasligi haqida bitta info band — ilovada ham (ekran bilan bir manba)
  const corr = sec.querySelectorAll('[data-explain-code="outputs_correlation_scope"]');
  assert.equal(corr.length, 1);
  assert.ok(corr[0].textContent.includes(w.i18n.t('ex_mv_corr')));
  // vektor nuqtalar saqlangan, joriy natija yo'q — ekranda tushuntirish yo'q → belgi disabled, izoh; ilova qo'shilmaydi
  w.appState.set({ points: [{ id: 'v1', label: '1', snapshot: mvState, result: mv, acceptances: {}, meta: META }], currentPoint: null, combined: null });
  w.UCReport.renderBar();
  assert.equal(toggle().disabled, true);
  assert.equal(toggle().checked, false);
  assert.equal($('#rs-report-dialog [data-report-annex-hint]').textContent, w.i18n.t('rp_explain_annex_na'));
  assert.equal(w.Results.explainAnnexSupported(), false);
  assert.equal((await paper()).querySelector('section.report-annex'), null);
  setAnnex(false);
  w.appState.set({ points: [], combined: null });
  w.UCReport.renderBar();
});

test('xotira ishlamasa (sessionStorage / localStorage murojaati xato beradi): xato chiqmaydi, belgi o\'chiq holatda qoladi', async () => {
  w.sessionStorage.setItem(DOC_KEY, JSON.stringify({ explainAnnex: true }));
  const real = { s: Object.getOwnPropertyDescriptor(w, 'sessionStorage'), l: Object.getOwnPropertyDescriptor(w, 'localStorage') };
  const boom = { configurable: true, get() { throw new w.DOMException('blocked', 'SecurityError'); } };
  Object.defineProperty(w, 'sessionStorage', boom);
  Object.defineProperty(w, 'localStorage', boom);
  try {
    // modulning yangi nusxasi (sahifa qayta yuklangandek) — load() xotirani o'qiy olmaydi
    await import(pathToFileURL(path.join(ROOT, 'src/ui/report/app.js')).href + '?storage-blocked');
    await tick();
    assert.equal(w.UCReport.options().explainAnnex, false, 'o\'qib bo\'lmadi — standart (o\'chiq)');
    w.UCReport.renderBar();
    assert.equal(toggle().checked, false);
    assert.doesNotThrow(() => setAnnex(true));                    // yozib bo'lmaydi — jim
    assert.doesNotThrow(() => w.UCReport.setForm('test_report'));
  } finally {
    if (real.s) Object.defineProperty(w, 'sessionStorage', real.s); else delete w.sessionStorage;
    if (real.l) Object.defineProperty(w, 'localStorage', real.l); else delete w.localStorage;
  }
  // try / catch — manba kodida ham: xotiraga har bir murojaat read / write ichida
  const src = read('src/ui/report/app.js').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.deepEqual(src.match(/window\.(sessionStorage|localStorage)/g), null, 'to\'g\'ridan-to\'g\'ri murojaat yo\'q');
  assert.match(src, /function read\(name, key\) \{\s*try \{/);
  assert.match(src, /function write\(name, key, value\) \{\s*try \{/);
});

test('P25 U-07: majburiy rekvizit bo\'sh — Hisobot qadamida UI eslatmasi va "Rekvizitlarni to\'ldirish" (birinchi bo\'sh maydonga fokus); hujjat va asosiy tugmalar o\'zgarmaydi', async () => {
  w.UCReport.setRequisites({});
  setGum('excel-density');
  await w.Results.renderReportTab();
  const note = $('#report-root [data-report-req-note]');
  assert.ok(note, 'eslatma bor');
  const n = w.UCReport.missingRequisites().length;
  assert.ok(n > 0);
  assert.equal(note.dataset.reportReqNote, String(n));
  assert.equal(note.querySelector('.btn-primary'), null, 'yangi asosiy tugma yo\'q');
  assert.equal(note.closest('.report-doc'), null, 'hujjat ichida emas (UI qatlami)');
  note.querySelector('[data-report-requisites-open]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const ov = doc.getElementById('report-req-overlay');
  assert.equal(ov.hidden, false, 'rekvizitlar oynasi ochildi');
  const first = ov.querySelector('.report-req-missing input[data-req-field]');
  assert.equal(doc.activeElement, first, 'birinchi bo\'sh majburiy maydonga fokus');
  ov.querySelector('[data-req-close]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  // hammasi to'ldirilgan — eslatma yo'q
  const all = {};
  for (const k of w.UCReport.missingRequisites()) all[k] = 'X';
  w.UCReport.setRequisites(all);
  await w.Results.renderReportTab();
  assert.equal($('#report-root [data-report-req-note]'), null);
  w.UCReport.setRequisites({});
});
