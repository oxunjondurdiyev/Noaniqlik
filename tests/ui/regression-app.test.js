/* P23b: "Regressiya" yorlig'i kontrolleri (src/ui/regression/app.js) — jsdom'da boshidan oxirigacha:
   teskari / to'g'ri baholash rejimi, x₀ ± U natija kartasi, GUM ga mos x–y regressiya tanlovi,
   P23b gacha saqlangan holat (bo'lim bo'sh, usul avvalgi, xato yo'q), uch tilda matn. */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { reportBridge } = require('./lib.js');
const E22 = require('../fixtures/iso28037-2026/E.2.2.json');
const E32 = require('../fixtures/iso28037-2026/E.3.2.json');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const I18N_FILES = ['src/js/i18n.js', 'src/js/i18n-ext.js', 'src/js/i18n-engine.js', 'src/js/i18n-templates.js', 'src/js/i18n-regression.js', 'src/js/i18n-topdown.js', 'src/js/i18n-linter.js', 'src/js/i18n-report.js', 'src/js/i18n-p20.js'];
const rowsOf = pts => pts.map(p => ({ x: String(p.x), ux: p.ux === undefined ? '' : String(p.ux), y: String(p.y), uy: String(p.uy) }));
// P23b gacha saqlangan holat: uncertaintyMethod va evaluation maydonlari YO'Q
const OLD = { method: 'WTLS', degree: 1, xRef: '', sigma: 'auto', unitX: '', unitY: 'pmol/mol', rows: rowsOf(E32.runs.ts2010.points), covY: '', y0: '236', uy0: '0.8', predictX: '0.98', urPoints: '', urMode: 'linear', template: null };

let w, doc, App, toasts;
const $ = sel => doc.querySelector(sel);
const fire = (el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
function setValue(sel, value) { const el = $(sel); el.value = value; fire(el, 'input'); fire(el, 'change'); }
const click = sel => fire($(sel), 'click');
// inglizcha matnda "undefined" so'zi qonuniy uchraydi ("inverse prediction is undefined") — u tilda faqat null / NaN tekshiriladi
const noJunk = lang => { const re = lang === 'en' ? /\bnull\b|\bNaN\b/ : /\bnull\b|undefined|\bNaN\b/, t = $('#regression-root').textContent; assert.ok(!re.test(t), (t.match(/.{0,40}(\bnull\b|undefined|NaN).{0,40}/) || [])[0]); };

before(async () => {
  const dom = new JSDOM('<!doctype html><body><div id="regression-root"></div><button id="btn-print"></button><div id="print-report"></div></body>',
    { url: 'https://example.test/', runScripts: 'outside-only' });
  w = dom.window; doc = w.document; toasts = [];
  w.localStorage.setItem('uc_regression_v1', JSON.stringify(OLD));
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.Calc = { roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, ...reportBridge };
  w.appState = { get: () => ({}), subscribe() {} };
  w.showToast = (m, type) => toasts.push({ m, type });
  w.eval(read('src/js/report.js'));
  w.HTMLElement.prototype.scrollIntoView = () => {};
  global.window = w; global.document = doc;
  App = await import(pathToFileURL(path.join(ROOT, 'src/ui/regression/app.js')).href);
});

test('eski saqlangan hisob ochiladi: baholash bo\'limi bo\'sh (rejim tanlanmagan), usul — avvalgi yaqinlashuv, xato yo\'q', () => {
  const st = w.UCRegression.getState();
  assert.equal(st.uncertaintyMethod, ''); assert.deepEqual(st.evaluation, { mode: '', x0: '', ux0: '' });
  assert.equal(doc.querySelectorAll('[data-rg-eval="mode"]:checked').length, 0);
  assert.equal($('#rg-um').value, 'ts2010-approx');
  const { spec, bad } = App.buildSpec(st);
  assert.deepEqual(bad, []);
  assert.ok(!('uncertaintyMethod' in spec) && !('evaluation' in spec));      // dvigatelga avvalgi kirish — natija o'zgarmaydi
  click('[data-rg-act="calc"]');
  const r = w.UCRegression.current().result;
  assert.equal(r.error, undefined);
  assert.equal(r.params[0].u, 11.603420408766686);                           // 2.13.0 dagi qiymat (regression-baseline)
  assert.equal($('#rg-result [data-rg-eval]'), null);
  assert.equal($('#rg-result [data-rg-um]').dataset.rgUm, 'ts2010-approx');
  noJunk();
});

test('yangi hisob: GUM ga mos usul va "teskari baholash" rejimi oldindan tanlangan', () => {
  click('[data-rg-act="clear"]');
  w.UCRegression.setState({ ...OLD, uncertaintyMethod: undefined });          // setState — fayldan ochilgan hisob: eski deb qaraladi
  assert.equal(w.UCRegression.getState().uncertaintyMethod, '');
  const fresh = App.migrateState({ uncertaintyMethod: 'gum-consistent', evaluation: { mode: 'inverse', x0: '', ux0: '' } });
  assert.equal(fresh.uncertaintyMethod, 'gum-consistent'); assert.equal(fresh.evaluation.mode, 'inverse');
  assert.match(read('src/ui/regression/app.js'), /uncertaintyMethod: DEFAULT_UNCERTAINTY_METHOD,\s*\n\s*evaluation: \{ mode: 'inverse'/);
});

test('teskari baholash (E.2.2): y₀ va u(y₀) → natija kartasi x₀ = (3,465 ± 0,011) N·m, k, P, ν; byudjet', () => {
  w.UCRegression.setState({ method: 'WLS', unitX: 'N·m', unitY: 'N·m', rows: rowsOf(E22.input.points), y0: '', uy0: '', uncertaintyMethod: 'gum-consistent', evaluation: { mode: 'inverse', x0: '', ux0: '' } });
  assert.equal($('[data-rg-eval="mode"]:checked').value, 'inverse');
  assert.equal($('#rg-um'), null);                                           // WLS da kovariatsiya usuli tanlovi yo'q
  click('[data-rg-act="calc"]');
  assert.equal($('#rg-result [data-rg-eval]'), null);                        // y₀ bo'sh — 0 deb olinmaydi, karta chiqmaydi
  setValue('#rg-y0', '3,5'); setValue('#rg-uy0', '0,005');
  click('[data-rg-act="calc"]');
  const card = $('#rg-result [data-rg-eval="inverse"]');
  assert.match(card.querySelector('[data-rg-eval-result]').textContent, /x₀ = \(3\.465 ± 0\.011\) N·m/);
  assert.match(card.querySelector('[data-rg-eval-k]').textContent, /k = 2\.00, P = 95[.,]45 %, ν = ∞/);
  assert.equal(doc.querySelectorAll('#rg-result [data-rg-eval-row]').length, 4);
  assert.equal(w.UCRegression.current().spec.evaluation.mode, 'inverse');
  noJunk();
});

test('rejim almashtirish: to\'g\'ri baholash — x₀ va u(x₀) maydonlari; GUM ga mos x–y regressiya (E.3.2) → y₀ kartasi', () => {
  w.UCRegression.setState({ method: 'WTLS', unitX: '', unitY: 'pmol/mol', rows: rowsOf(E32.runs.gum.points), y0: '', uy0: '', uncertaintyMethod: 'gum-consistent', evaluation: { mode: 'inverse', x0: '', ux0: '' } });
  assert.equal($('#rg-eval-x0'), null);
  const fwd = $('[data-rg-eval="mode"][value="forward"]'); fwd.checked = true; fire(fwd, 'change');
  assert.ok($('#rg-eval-x0') && $('#rg-eval-ux0'));
  assert.equal($('#rg-um').value, 'gum-consistent');
  setValue('#rg-eval-x0', '0,980'); setValue('#rg-eval-ux0', '0,005');
  click('[data-rg-act="calc"]');
  const r = w.UCRegression.current().result;
  assert.ok(Math.abs(r.params[0].u - 11.7272) <= 0.00005 && Math.abs(r.covariance[0][1] + 142.8465) <= 0.00005);
  assert.match($('#rg-result [data-rg-eval="forward"] [data-rg-eval-result]').textContent, /y₀ = \(236\.1 ± 2\.8\) pmol\/mol/);
  assert.equal($('#rg-result [data-rg-um]').dataset.rgUm, 'gum-consistent');
  // avvalgi yaqinlashuvga almashtirish — natija boshqa, belgi qaytadi
  setValue('#rg-um', 'ts2010-approx');
  click('[data-rg-act="calc"]');
  assert.equal(w.UCRegression.current().result.params[0].u, 11.603420408766686);
  // holat saqlangan (rejim va maydonlar) — qayta yuklashda tiklanadi
  const saved = JSON.parse(w.localStorage.getItem('uc_regression_v1'));
  assert.deepEqual(saved.evaluation, { mode: 'forward', x0: '0,980', ux0: '0,005' });
  assert.deepEqual(App.migrateState(saved).evaluation, saved.evaluation);
  noJunk();
});

test('noto\'g\'ri kiritish: x₀ son emas — aniq xato; b = 0 — b_zero matni; uch tilda rejim nomlari', () => {
  setValue('#rg-eval-x0', 'abc');
  click('[data-rg-act="calc"]');
  assert.equal(w.UCRegression.current().result.error, 'regression_bad_data');
  w.UCRegression.setState({ method: 'WLS', rows: [1, 2, 3, 4].map(x => ({ x: String(x), ux: '', y: '5', uy: '0.1' })), y0: '5', uy0: '0.1', uncertaintyMethod: 'gum-consistent', evaluation: { mode: 'inverse', x0: '', ux0: '' } });
  click('[data-rg-act="calc"]');
  assert.equal($('#rg-result [data-rg-eval-error]').dataset.rgEvalError, 'b_zero');
  for (const lang of ['uz', 'ru', 'en']) {
    w.i18n.lang = lang; fire(doc, 'langchange');
    const labels = [...doc.querySelectorAll('[data-rg-eval-mode] strong')].map(e => e.textContent);
    assert.deepEqual(labels, [w.i18n.t('rg_eval_inverse'), w.i18n.t('rg_eval_forward')], lang);
    assert.ok($('#rg-result').textContent.includes(w.i18n.t('err_b_zero')), lang);
    noJunk(lang);
  }
  w.i18n.lang = 'uz';
  assert.equal(doc.querySelectorAll('#regression-root [onclick], #regression-root [oninput], #regression-root [style]').length, 0);
});
