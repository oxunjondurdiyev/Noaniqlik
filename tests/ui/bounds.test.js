/* P24 — natijalar ekrani: "Fizik chegara" maydonlari (o'ng paneldagi sozlamalar; ko'p chiqishli hisobda — har chiqish uchun),
   ko'p chiqishli hisobda avtomatik MCM va MCM holati nishoni, oshkormas modelda "MCM talab qilinadi — oshkormas modelda yo'q".
   Chegara FAQAT LPU → MCM qaror qoidasining (c) shartiga ta'sir qiladi (JCGM 101:2008 §5.7, §5.8) — y, U o'zgarmaydi.
   Misollar: JCGM 102:2011 §9.2.2 (qo'shish modeli) va §9.5 (oshkormas model) — tests/cases/jcgm102/; kutilgan qiymatlar —
   qoidaning o'zi (egasi qarorlari 2026-12-07), yangi son hisoblanmaydi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const J = require('../../src/io/calc-json.js');
const CS = require('../../src/io/calc-state.js');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { reportBridge } = require('./lib.js');
const FLOW = require('../../src/ui/flow/model.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const load = id => JSON.parse(read('tests/cases/jcgm102/' + id + '.json')).modelSpec;
const I18N_FILES = ['src/js/i18n.js', 'src/js/i18n-ext.js', 'src/js/i18n-engine.js', 'src/js/i18n-templates.js', 'src/js/i18n-regression.js', 'src/js/i18n-topdown.js', 'src/js/i18n-special.js', 'src/js/i18n-linter.js', 'src/js/i18n-report.js', 'src/js/i18n-shell.js', 'src/js/i18n-p20.js'];
const LANGS = ['uz', 'ru', 'en'];
const NORMAL = () => ({ params: ['X1', 'X2'], n: 1, measurements: { X1: [10], X2: [5] }, directions: [], model: { formula: 'Y = X1 + X2', unit: 'g' }, settings: { paired: false, P: 0.9545 }, covB: {},
  typeB: [{ name: 'c1', param: 'X1', halfWidth: 0.02, distribution: 'normal', k: 2 }, { name: 'c2', param: 'X2', halfWidth: 0.02, distribution: 'normal', k: 2 }] });

function page(state, extra, lang) {
  const dom = new JSDOM('<!doctype html><body><button id="btn-print"></button><div id="results-content"></div><div id="print-report"></div></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  const w = dom.window;
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = lang || 'uz';
  w.Calc = { roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, monteCarlo: E.monteCarlo, evaluate: E.evaluate, ...reportBridge };
  const st = { points: [], summary: {}, settings: {}, acceptances: {}, currentPoint: null, ...state };
  const subs = [];
  w.appState = { get: k => (k ? st[k] : st), set: p => { Object.assign(st, p); subs.forEach(fn => fn(p, st)); }, subscribe: fn => { subs.push(fn); } };
  w.Points = { summary: (pts, uk) => reportBridge.summaryRows(pts, uk), snapshot: s => s };
  w.toasts = [];
  w.showToast = (m, type) => w.toasts.push({ m, type });
  w.printed = 0;
  w.print = () => { w.printed++; };
  w.switchTab = () => {};
  w.calcCalls = 0;
  // "Hisoblash" (src/js/typeB.js::calculate) o'rniga: holatdan qayta hisob
  w.UCFlow = { ...FLOW, tokenize: E.tokenize };   // sozlamani yozish — yagona mexanizm (settingsPatch; P27a / P27b)
  w.TypeB = { calculate: () => { w.calcCalls++; const r = E.evaluate(w.appState.get()); if (!r.error) w.appState.set({ combined: r }); else w.lastError = r.error; } };
  Object.assign(w, extra || {});
  w.eval(read('src/js/report.js'));
  w.Results.init();
  w.Results.render();
  return w;
}
function fakeMc() {
  const calls = [];
  const api = { run: (spec, opts, onProgress) => { const c = { spec, opts: JSON.parse(JSON.stringify(opts)), onProgress, cancelled: false }; c.promise = new Promise(r => { c.resolve = r; });
    calls.push(c); return { promise: c.promise, cancel: () => { c.cancelled = true; c.resolve({ error: 'mc_cancelled', mode: 'MC' }); } }; } };
  return { api, calls };
}
const tick = () => new Promise(r => setTimeout(r, 0));
const type = (w, inp, v) => { inp.value = v; inp.dispatchEvent(new w.Event('change', { bubbles: true })); };

test('bitta chiqish: maydonlar o\'ng paneldagi sozlamalarda (yangi blok / btn-primary yo\'q); matn (o\'nlik vergul) → son; holatga yoziladi va qayta hisoblanadi; y, U o\'zgarmaydi', () => {
  for (const lang of LANGS) {
    const s = NORMAL();
    const w = page({ ...s, combined: E.evaluate(s) }, {}, lang);
    const doc = w.document;
    const box = doc.querySelector('.side-card[data-side="settings"] [data-pb]');
    assert.ok(box, lang);
    assert.equal(doc.querySelectorAll('[data-pb]').length, 1);
    assert.equal(box.querySelector('.btn-primary'), null);
    assert.equal(box.querySelectorAll('[data-pb-row]').length, 1);
    assert.equal(box.querySelector('[data-pb-row]').dataset.pbKind, 'settings');
    assert.ok(box.textContent.includes(w.i18n.t('pb_title')) && w.i18n.t('pb_title') !== 'pb_title', lang);
    assert.ok(box.textContent.includes(w.i18n.t('pb_hint')), lang);
    box.querySelectorAll('label input').forEach(i => assert.equal(i.closest('label').querySelector('.pb-label').textContent.endsWith(', g'), true, 'birlik — Y ning birligi'));
    const before = E.evaluate(s);
    type(w, box.querySelector('[data-pb-side="upper"]'), '15,01');
    assert.deepEqual(w.appState.get('settings').physicalBounds, { upper: 15.01 });
    assert.equal(w.calcCalls, 1);
    const r = w.appState.get('combined');
    assert.deepEqual([r.y, r.uc, r.U, r.k], [before.y, before.uc, before.U, before.k]);
    assert.equal(r.mcm.required, true);
    assert.deepEqual(r.mcm.reasons.map(x => x.code), ['c']);
    // qayta chizilgan maydonda qiymat saqlangan; holat chizig'ida MCM nishoni
    assert.equal(doc.querySelector('[data-pb-side="upper"]').value, '15.01');
    assert.ok(doc.querySelector('[data-status-chip="mcm"]'), lang);
  }
});

test('tekshiruv: son emas / quyi ≥ yuqori — xato matni (role="alert"), aria-invalid, holatga YOZILMAYDI va qayta hisoblanmaydi; bo\'shatish — kalit olib tashlanadi', () => {
  const s = NORMAL();
  const w = page({ ...s, combined: E.evaluate(s) });
  const doc = w.document;
  const lo = () => doc.querySelector('[data-pb-side="lower"]'), up = () => doc.querySelector('[data-pb-side="upper"]'), err = () => doc.querySelector('[data-pb-error]');
  assert.equal(err().hidden, true);
  assert.equal(err().getAttribute('role'), 'alert');
  type(w, lo(), 'abc');
  assert.equal(err().hidden, false);
  assert.equal(err().textContent, w.i18n.t('pb_err_number'));
  assert.equal(lo().getAttribute('aria-invalid'), 'true');
  assert.equal(up().getAttribute('aria-invalid'), null);
  assert.equal('physicalBounds' in w.appState.get('settings'), false);
  assert.equal(w.calcCalls, 0);
  lo().value = '20'; type(w, up(), '10');
  assert.equal(err().textContent, w.i18n.t('pb_err_order'));
  assert.equal(w.calcCalls, 0);
  lo().value = '0'; type(w, up(), '100');
  assert.deepEqual(w.appState.get('settings').physicalBounds, { lower: 0, upper: 100 });
  assert.equal(w.calcCalls, 1);
  assert.equal(w.appState.get('combined').mcm.required, false);
  // talab qilinmaydi, lekin chegara bor — holat chizig'ida ma'lumot bloki (chegara satri bilan)
  const info = doc.querySelector('[data-mcm-status="not_required"]');
  assert.ok(info);
  assert.match(info.querySelector('[data-mcm-bounds]').textContent, /\[0; 100\] g — JCGM 101:2008 §5\.7/);
  lo().value = ''; type(w, up(), '');
  assert.equal('physicalBounds' in w.appState.get('settings'), false, 'yo\'q ≡ chegara yo\'q (eksport o\'zgarmasligi uchun kalit qoldirilmaydi)');
  assert.equal(doc.querySelector('[data-mcm-status="not_required"]'), null);
});

test('y chegaradan tashqarida — ogohlantirish topilmasi (y_outside_bounds) ekranda; uch tilda matn bor', () => {
  for (const lang of LANGS) {
    const s = NORMAL(); s.settings.physicalBounds = { lower: 16 };
    const w = page({ ...s, combined: E.evaluate(s) }, {}, lang);
    assert.ok(w.document.querySelector('[data-finding="y_outside_bounds"]'), lang);
    for (const p of ['w_', 'why_', 'fix_']) for (const c of ['y_outside_bounds', 'mcm_unsupported']) assert.notEqual(w.i18n.t(p + c), p + c, lang + ' ' + p + c);
  }
});

test('shablon chegarani qulflagan (template.boundsLocked) — maydonlar disabled, izoh bor', () => {
  const s = NORMAL(); s.settings.physicalBounds = { lower: 0 };
  const w = page({ ...s, template: { id: 'X', boundsLocked: true }, combined: E.evaluate(s) }, { UCTemplates: { evaluateState: st => ({ state: st, result: E.evaluate(st) }), reportNoticeHTML: () => '' } });
  const box = w.document.querySelector('[data-pb]');
  assert.ok([...box.querySelectorAll('input')].every(i => i.disabled));
  assert.equal(box.querySelector('[data-pb-locked]').textContent, w.i18n.t('pb_locked'));
});

test('ko\'p chiqishli hisob (JCGM 102 §9.2.2): har chiqish uchun maydon; chegara → (c) → MCM AVTOMATIK va bir marta; nishon "bajarilmoqda" → bajarilgan; bosmada chegara satri', async () => {
  const spec = load('jcgm102-9-2-2-guf');
  const mc = fakeMc();
  const w = page({ ...spec.state, combined: null }, { UCMonteCarlo: mc.api });
  const doc = w.document;
  w.appState.set({ combined: E.evaluate(w.appState.get()) });
  assert.equal(mc.calls.length, 0, 'chegarasiz — talab qilinmaydi');
  assert.equal(doc.querySelector('[data-status-chip="mcm"]'), null);
  const rows = [...doc.querySelectorAll('.vector-settings [data-pb-row]')];
  assert.deepEqual(rows.map(x => [x.dataset.pbKind, x.querySelector('.pb-out').textContent]), [['output', w.i18n.t('pb_output') + ' Y1'], ['output', w.i18n.t('pb_output') + ' Y2']]);
  assert.equal(doc.querySelector('.vector-settings .btn-primary'), null);
  type(w, rows[1].querySelector('[data-pb-side="lower"]'), '-1,5');
  const st = w.appState.get();
  assert.equal(JSON.stringify(st.outputs.map(o => o.settings || null)), JSON.stringify([null, { physicalBounds: { lower: -1.5 } }]));
  const r = st.combined;
  assert.equal(E.mcmRequired(r), true);
  assert.equal(mc.calls.length, 1, 'MCM avtomatik boshlandi');
  assert.deepEqual([mc.calls[0].opts.mode, mc.calls[0].opts.nDig, mc.calls[0].opts.validation], ['adaptive', 2, true]);
  let chip = doc.querySelector('[data-status-chip="mcm"]');
  assert.equal(chip.textContent, 'MCM: ' + w.i18n.t('mcm_state_running'));
  assert.match(doc.querySelector('[data-status-panel="mcm"] .mcm-reasons li').textContent, /^Y2: \(c\)/);
  w.Results.render();
  assert.equal(mc.calls.length, 1, 'qayta chizish ikkinchi ishni boshlamaydi');
  const res = E.monteCarlo(mc.calls[0].spec, { ...mc.calls[0].opts, mode: 'fixed', M: 20000 });
  assert.ok(!res.error, res.error);
  mc.calls[0].resolve(res);
  await tick();
  chip = doc.querySelector('[data-status-chip="mcm"]');
  assert.equal(chip.textContent, 'MCM: ' + w.i18n.t('mcm_state_' + E.mcmState(r, res)));
  assert.equal(E.mcmMissing(r, res), false);
  assert.equal(doc.querySelector('[data-finding="mcm_required"]'), null);
  assert.equal(mc.calls.length, 1);
  await w.Results.printReport();
  const p = doc.querySelector('#print-report');
  assert.match(p.querySelector('[data-mcm-bounds]').textContent, /Y2.*\[-1\.5; \+∞\].*JCGM 101:2008 §5\.7/);
  assert.equal((p.querySelector('[data-report-draft-reasons]') || { dataset: {} }).dataset.reportDraftReasons, 'requisites', 'MCM bajarilgan — "mcm" sababi yo\'q (rekvizitlar bu testda bo\'sh)');
});

test('ko\'p chiqishli hisob: MCM xato bilan tugasa (mc_nonnormal_correlation) — "bajarib bo\'lmadi", M5 topilmasi, hisobot QORALAMA sababi "mcm" (egasi qarori 2026-12-07); autoMcm = false — boshlanmaydi', async () => {
  const spec = load('jcgm102-9-2-2-guf');
  spec.state.outputs[1].settings = { physicalBounds: { lower: -1.5 } };
  const mc = fakeMc();
  const w = page({ ...spec.state, combined: null }, { UCMonteCarlo: mc.api });
  w.appState.set({ combined: E.evaluate(w.appState.get()) });
  assert.equal(mc.calls.length, 1);
  mc.calls[0].resolve({ error: 'mc_nonnormal_correlation', mode: 'MC' });
  await tick();
  const doc = w.document;
  assert.equal(doc.querySelector('[data-status-chip="mcm"]').textContent, 'MCM: ' + w.i18n.t('mcm_state_failed'));
  assert.ok(doc.querySelector('[data-finding="mcm_required"]'));
  await w.Results.printReport();
  assert.deepEqual(doc.querySelector('#print-report [data-report-draft-reasons]').dataset.reportDraftReasons.split(',').sort(), ['mcm', 'requisites']);
  const mc2 = fakeMc();
  const w2 = page({ ...spec.state, combined: null, settings: { ...spec.state.settings, autoMcm: false } }, { UCMonteCarlo: mc2.api });
  w2.appState.set({ combined: E.evaluate(w2.appState.get()) });
  assert.equal(mc2.calls.length, 0);
  assert.equal(w2.document.querySelector('[data-status-chip="mcm"]').textContent, 'MCM: ' + w2.i18n.t('mcm_state_pending'));
});

test('oshkormas model (JCGM 102 §9.5; P27b): (c) → MCM AVTOMATIK va bir marta; "(a) baholanmagan" izohi qoladi; bajarilgach QORALAMA sababi "mcm" / "mcm_unsupported" yo\'q; yaqinlashmagan sinov (implicit_mc_nonconvergence) — "bajarib bo\'lmadi" + QORALAMA "mcm" — uch tilda', async () => {
  for (const lang of LANGS) {
    const spec = load('jcgm102-9-5-3-several');
    spec.state.implicit.unknowns[0].settings = { physicalBounds: { lower: 0.009 } };
    const mc = fakeMc();
    const w = page({ ...spec.state, combined: null }, { UCMonteCarlo: mc.api }, lang);
    w.appState.set({ combined: E.evaluate(w.appState.get()) });
    const doc = w.document, r = w.appState.get('combined');
    assert.equal(mc.calls.length, 1, 'oshkormas modelda ham MCM avtomatik boshlanadi (P27b)');
    assert.equal(doc.querySelector('[data-status-chip="mcm"]').textContent, 'MCM: ' + w.i18n.t('mcm_state_running'));
    const panel = doc.querySelector('[data-status-panel="mcm"]');
    assert.ok(panel.textContent.includes(w.i18n.t('mcm_unevaluated_a')), lang);
    assert.equal(doc.querySelector('[data-finding="mcm_unsupported"]'), null, lang);
    assert.equal(doc.querySelectorAll('.vector-settings [data-pb-row][data-pb-kind="implicit"]').length, 10);
    w.Results.render();
    assert.equal(mc.calls.length, 1, 'qayta chizish ikkinchi ishni boshlamaydi');
    const res = E.monteCarlo(mc.calls[0].spec, { ...mc.calls[0].opts, mode: 'fixed', M: 2000 });
    assert.ok(!res.error, res.error);
    assert.equal(res.implicit.failed, 0);
    mc.calls[0].resolve(res);
    await tick();
    assert.equal(doc.querySelector('[data-status-chip="mcm"]').textContent, 'MCM: ' + w.i18n.t('mcm_state_' + E.mcmState(r, res)));
    assert.equal(E.mcmMissing(r, res), false);
    await w.Results.printReport();
    const p = doc.querySelector('#print-report');
    assert.equal((p.querySelector('[data-report-draft-reasons]') || { dataset: {} }).dataset.reportDraftReasons, 'requisites', lang);
    assert.equal(w.printed, 1, 'bloklanmaydi');
    // yaqinlashmagan sinov: natija berilmaydi (Q-27d (a)) — "bajarib bo'lmadi", M5 topilmasi, QORALAMA sababi "mcm"
    const mc2 = fakeMc();
    const w2 = page({ ...spec.state, combined: null }, { UCMonteCarlo: mc2.api }, lang);
    w2.appState.set({ combined: E.evaluate(w2.appState.get()) });
    mc2.calls[0].resolve({ error: 'implicit_mc_nonconvergence', mode: 'MC', detail: '3 / 10000', failed: 3, M: 10000 });
    await tick();
    assert.equal(w2.document.querySelector('[data-status-chip="mcm"]').textContent, 'MCM: ' + w2.i18n.t('mcm_state_failed'));
    assert.ok(w2.document.querySelector('[data-finding="mcm_required"]'), lang);
    assert.ok(w2.document.querySelector('#results-content').textContent.includes(w2.i18n.t('mc_err_implicit_mc_nonconvergence')), lang);
    assert.ok(w2.document.querySelector('#results-content').textContent.includes('3 / 10000'), lang);
    await w2.Results.printReport();
    assert.deepEqual(w2.document.querySelector('#print-report [data-report-draft-reasons]').dataset.reportDraftReasons.split(',').sort(), ['mcm', 'requisites'], lang);
    for (const k of ['pb_hint']) assert.match(w.i18n.t(k), /JCGM 101:2008 §5\.7/, lang + '.' + k);   // egasi qarori 2026-12-08: P24 matnlari "§" bilan
  }
  // chegarasiz: talab qilinmaydi; "(a) baholanmagan" ma'lumot sifatida ko'rinadi, nishon / QORALAMA sababi yo'q
  const s0 = load('jcgm102-9-5-3-several');
  const w0 = page({ ...s0.state, combined: E.evaluate(s0) });
  assert.equal(w0.document.querySelector('[data-status-chip="mcm"]'), null);
  assert.ok(w0.document.querySelector('[data-mcm-status="not_required"]').textContent.includes(w0.i18n.t('mcm_unevaluated_a')));
});

test('uc-calc/1: chegarali hisob (bitta / chiqishga xos / oshkormas) — eksport → import → qayta hisob bit darajasida; muharrir holati chegarani saqlaydi; chegarasiz hujjat xeshi o\'zgarmagan', async () => {
  const one = { format: 'calc-state/v2', state: { ...NORMAL(), settings: { paired: false, P: 0.9545, physicalBounds: { lower: 0, upper: 15.01 } } } };
  const vec = load('jcgm102-9-2-2-guf'); vec.state.outputs[1].settings = { physicalBounds: { lower: -1.5 } };
  const imp = load('jcgm102-9-5-3-several'); imp.state.implicit.unknowns[0].settings = { physicalBounds: { lower: 0.009 } };
  for (const spec of [one, vec, imp]) {
    const r = E.evaluate(spec);
    assert.ok(!r.error, r.error);
    const doc = await J.buildCalcDoc({ id: 'calc-pb', createdAt: '2026-12-07T00:00:00.000Z', input: spec, result: r });
    const parsed = await J.parseCalcDoc(J.serializeCalcDoc(doc));
    assert.equal(parsed.ok, true);
    assert.equal(J.reproduce(parsed, E.evaluate, E.ENGINE_VERSION).identical, true);
    const st = CS.gumStateFromInput(parsed.doc.input);
    assert.equal(st.ok, true);
    assert.equal(JSON.stringify(E.evaluate(st.state)), JSON.stringify(r));
    assert.equal(JSON.stringify(E.evaluate(CS.gumInput(st.state))), JSON.stringify(r));
  }
  // chegara yo'q hujjat: kirish (input) da physicalBounds kaliti paydo bo'lmaydi
  const plain = { format: 'calc-state/v2', state: NORMAL() };
  const d0 = await J.buildCalcDoc({ id: 'calc-pb0', createdAt: '2026-12-07T00:00:00.000Z', input: plain, result: E.evaluate(plain) });
  assert.equal(/physicalBounds/.test(J.serializeCalcDoc(d0)), false);
});
