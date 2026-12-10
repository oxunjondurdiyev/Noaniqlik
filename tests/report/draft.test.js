/* P20 (audit 21.11.2026, VAL-02) — "QORALAMA" suv belgisi: majburiy rekvizit bo'sh yoki talab qilingan MCM bajarilmagan
   bo'lsa hisobot QORALAMA (bloklanmaydi); hammasi joyida bo'lsa — belgi yo'q, pastki qismda "Yakuniy".
   Sof modullar (src/report/forms.js, footer.js) — jsdom faqat HTML ni tahlil qilish uchun. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const { createSections } = require('../../src/report/sections.js');
const { summaryRows } = require('../../src/report/summary.js');
const FM = require('../../src/report/forms.js');
const FT = require('../../src/report/footer.js');
const RQ = require('../../src/report/requisites.js');
const { escHtml } = require('../../src/ui/escape.js');

const ROOT = path.join(__dirname, '..', '..');
const LANGS = ['uz', 'ru', 'en'];
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const I18N = ['i18n.js', 'i18n-ext.js', 'i18n-engine.js', 'i18n-templates.js', 'i18n-regression.js', 'i18n-topdown.js', 'i18n-special.js', 'i18n-linter.js', 'i18n-report.js', 'i18n-p20.js'];
const DICT = (() => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  return dom.window.eval(I18N.map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
})();
const envOf = lang => ({ t: k => (DICT[lang][k] !== undefined ? DICT[lang][k] : k), esc: escHtml });
const frag = html => new JSDOM('<!doctype html><body><div id="r">' + html + '</div></body>').window.document.getElementById('r');
const DENS = require('../cases/excel/excel-density.json').modelSpec;

// 13 ta majburiy rekvizit (kalibrlash sertifikati ilovasi — requisites.js::REQUIRED)
const REQ = { labName: 'Namuna laboratoriyasi', labAddress: 'Toshkent', reportNo: 'K-001', issueDate: '2026-11-21', customer: 'Buyurtmachi MChJ', item: 'Kolba',
  method: 'M-01', activityDate: '2026-11-20', authorizedBy: 'Rahbar', itemId: '№ 7', place: 'laboratoriya', conditions: '20 °C', traceability: 'Etalon tarozi' };
// MCM talab qilinmaydigan hisob: faqat normal manbalar, chiziqli model
const PLAIN = { format: 'calc-state/v2', state: { params: ['X1', 'X2'], n: 1, measurements: { X1: [10], X2: [5] }, directions: [], model: { formula: 'Y = X1 + X2', unit: 'g' },
  settings: { paired: false, P: 0.9545 }, covB: {}, typeB: [{ name: 'c1', param: 'X1', halfWidth: 0.02, distribution: 'normal', k: 2 }, { name: 'c2', param: 'X2', halfWidth: 0.02, distribution: 'normal', k: 2 }] } };
const MC_OK = { M: 200000, seed: 1, validated: true, adaptive: { enabled: true, converged: true }, validation: { requested: true, met: true }, delta: 0.0005, dLow: 0.0001, dHigh: 0.0001,
  mean: 1, u: 0.01, low: 0, high: 2, symLow: 0, symHigh: 2, gumLow: 0, gumHigh: 2, gumU: 1, P: 0.9545, blocks: 20, blockSize: 10000, nDig: 2, rng: { name: 'wichmann-hill-2006', seed: 1 } };
const FOOT = { model: FT.footerModel({ engineVersion: E.ENGINE_VERSION, build: null, template: null, meta: { id: 'calc-test', createdAt: '2026-11-21T00:00:00Z' }, hash: 'a'.repeat(64) }), qr: '' };

function report(lang, spec, o) {
  const env = envOf(lang);
  const r = E.evaluate(spec);
  return frag(FM.buildReport({ form: 'calibration_certificate', lang, env, sections: createSections(env), requisites: REQ, mode: 'GUM', result: r, snapshot: spec.state, footer: FOOT, ...o }));
}

test('13 ta majburiy rekvizit: ro\'yxat o\'zgarmagan (kalibrlash sertifikati ilovasi)', () => {
  assert.equal(RQ.REQUIRED.calibration_certificate.length, 13);
  assert.deepEqual(RQ.missingRequisites(REQ, 'calibration_certificate'), []);
});

test('rekvizitsiz → QORALAMA suv belgisi, sababi satrda va pastki qismda; uch tilda QORALAMA / ЧЕРНОВИК / DRAFT', () => {
  const WORD = { uz: 'QORALAMA', ru: 'ЧЕРНОВИК', en: 'DRAFT' };
  for (const lang of LANGS) {
    const d = report(lang, PLAIN, { requisites: {} });
    const mark = d.querySelector('[data-report-draft]');
    assert.ok(mark, lang);
    assert.equal(mark.getAttribute('aria-hidden'), 'true');
    assert.equal(mark.querySelector('span').textContent, WORD[lang]);
    assert.ok(mark.querySelectorAll('span').length >= 16, 'har sahifa joyiga bittadan (eng uzun etalon hisobot — 16 sahifa)');
    assert.equal(d.querySelector('[data-report-draft-reasons]').dataset.reportDraftReasons, 'requisites');
    assert.ok(d.querySelector('[data-report-draft-reasons]').textContent.includes(DICT[lang].rf_draft_reason_requisites));
    assert.equal(d.querySelector('.report-frame').dataset.reportStatus, 'draft');
    const foot = d.querySelector('tfoot [data-report-foot="status"]');                 // <tfoot> — har sahifada takrorlanadi
    assert.equal(foot.dataset.reportFootStatus, 'draft');
    assert.ok(foot.textContent.includes(WORD[lang]) && foot.textContent.includes(DICT[lang].rf_draft_reason_requisites));
  }
  // bitta rekvizit bo'sh bo'lsa ham
  for (const k of RQ.REQUIRED.calibration_certificate) {
    const d = report('uz', PLAIN, { requisites: { ...REQ, [k]: '' } });
    assert.ok(d.querySelector('[data-report-draft]'), k);
  }
});

test('rekvizitlar to\'liq va MCM talab qilinmaydi → suv belgisi yo\'q, pastki qismda "Yakuniy"', () => {
  const FINAL = { uz: 'Yakuniy', ru: 'Окончательный', en: 'Final' };
  for (const lang of LANGS) {
    const d = report(lang, PLAIN);
    assert.equal(d.querySelector('[data-report-draft]'), null, lang);
    assert.equal(d.querySelector('[data-report-draft-reasons]'), null);
    assert.equal(d.querySelector('[data-mcm-status]'), null);
    assert.equal(d.querySelector('.report-frame').dataset.reportStatus, 'final');
    const foot = d.querySelector('tfoot [data-report-foot="status"]');
    assert.equal(foot.dataset.reportFootStatus, 'final');
    assert.ok(foot.textContent.includes(FINAL[lang]));
  }
  assert.deepEqual(FM.draftReasons({ form: 'calibration_certificate', requisites: REQ, mode: 'GUM', result: E.evaluate(PLAIN) }), []);
});

test('MCM talab qilingan (zichlik), lekin bajarilmagan → QORALAMA + M5 topilmasi + sabablar ro\'yxati; bajarilgach — yakuniy, §8 natijasi bilan', () => {
  const miss = report('uz', DENS);
  assert.equal(miss.querySelector('[data-report-draft-reasons]').dataset.reportDraftReasons, 'mcm');
  assert.ok(miss.querySelector('[data-report-draft]'));
  assert.ok(miss.querySelector('[data-finding="mcm_required"]'));
  const st = miss.querySelector('[data-mcm-status]');
  assert.equal(st.dataset.mcmStatus, 'pending');
  assert.equal(st.querySelector('[data-mcm-reasons]').dataset.mcmReasons, '1');
  assert.match(st.querySelector('.mcm-reasons li').textContent, /^\(b\) V — «Idish toleransi».*= 0\.92 > 0\.50$/);
  assert.ok(st.querySelector('[data-mcm-draft]'));
  assert.match(miss.querySelector('tfoot [data-report-foot="status"]').textContent, /QORALAMA — talab qilingan MCM tekshiruvi bajarilmagan/);
  // bekor qilingan / xato bilan tugagan MCM ham — QORALAMA
  assert.deepEqual(FM.draftReasons({ form: 'calibration_certificate', requisites: REQ, mode: 'GUM', result: E.evaluate(DENS), mc: null }), ['mcm']);

  const ok = report('uz', DENS, { mc: MC_OK });
  assert.equal(ok.querySelector('[data-report-draft]'), null);
  assert.equal(ok.querySelector('[data-finding="mcm_required"]'), null);
  assert.equal(ok.querySelector('[data-mcm-status]').dataset.mcmStatus, 'validated');
  assert.ok(ok.querySelector('[data-mcm-s8] [data-mc-validation="valid"]'));
  assert.equal(ok.querySelector('tfoot [data-report-foot="status"]').dataset.reportFootStatus, 'final');

  // rad etilgan (tasdiqlanmagan) MCM — bajarilgan hisoblanadi: QORALAMA emas, holat "rad etildi"
  const rej = report('uz', DENS, { mc: { ...MC_OK, validated: false } });
  assert.equal(rej.querySelector('[data-report-draft]'), null);
  assert.equal(rej.querySelector('[data-mcm-status]').dataset.mcmStatus, 'rejected');
  // ikkala sabab birga
  const both = report('uz', DENS, { requisites: {} });
  assert.equal(both.querySelector('[data-report-draft-reasons]').dataset.reportDraftReasons, 'requisites,mcm');
});

test('ko\'p nuqtali hisobot: nuqta bilan saqlangan MCM natijasi hisobga olinadi; bittasida yo\'q bo\'lsa — QORALAMA', () => {
  const env = envOf('uz');
  const r = E.evaluate(DENS);
  const pt = (id, mc) => ({ id, label: id, snapshot: DENS.state, result: r, acceptances: {}, ...(mc ? { mc } : {}) });
  const build = pts => frag(FM.buildReport({ form: 'calibration_certificate', lang: 'uz', env, sections: createSections(env), requisites: REQ, mode: 'GUM', rows: summaryRows(pts, false), footer: FOOT }));
  assert.equal(build([pt('p1', MC_OK), pt('p2', MC_OK)]).querySelector('[data-report-draft]'), null);
  const d = build([pt('p1', MC_OK), pt('p2', null)]);
  assert.ok(d.querySelector('[data-report-draft]'));
  assert.deepEqual([...d.querySelectorAll('[data-mcm-status]')].map(x => x.dataset.mcmStatus), ['validated', 'pending']);
});

/* P24 — vektor (ko'p chiqishli) va oshkormas model: QORALAMA sharti. Misollar — JCGM 102:2011 §9.2.2 va §9.5
   (tests/cases/jcgm102/); chegara qiymati qoidani ishga tushirish uchun (|y − chegara| < U), manba qiymati emas. */
test('P24 vektor hisobot (JCGM 102 §9.2.2 + chiqishga xos fizik chegara): MCM bajarilmagan / xato → QORALAMA sababi "mcm"; bajarilgach — "Yakuniy"; chegarasiz — yakuniy', () => {
  const env = envOf('uz');
  const S = createSections(env);
  const load = id => JSON.parse(JSON.stringify(require('../cases/jcgm102/' + id + '.json').modelSpec));
  const spec = load('jcgm102-9-2-2-guf');
  const sreq = { ...REQ, receiptDate: '2026-11-19' };
  const build = (r, mc) => frag(FM.buildReport({ form: 'test_report', lang: 'uz', env, sections: S, requisites: sreq, mode: 'MULTIVARIATE',
    bodyHTML: S.multivariateSection(r, { print: true, mc }), mcmItems: [{ r, mc }], footer: FOOT }));
  const r0 = E.evaluate(spec);
  assert.deepEqual(FM.draftReasons({ form: 'test_report', requisites: sreq, mode: 'MULTIVARIATE', mcmItems: [{ r: r0, mc: null }] }), []);
  assert.equal(build(r0, null).querySelector('[data-report-draft]'), null);
  assert.equal(build(r0, null).querySelector('[data-mcm-status]'), null, 'chegara ham, talab ham yo\'q — MCM bo\'limi chiqmaydi');
  spec.state.outputs[1].settings = { physicalBounds: { lower: -1.5 } };
  const r = E.evaluate(spec);
  const miss = build(r, null);
  assert.equal(miss.querySelector('[data-report-draft-reasons]').dataset.reportDraftReasons, 'mcm');
  assert.ok(miss.querySelector('[data-finding="mcm_required"]'));
  assert.equal(miss.querySelector('[data-mcm-status]').dataset.mcmStatus, 'pending');
  assert.match(miss.querySelector('.mcm-reasons li').textContent, /^Y2: \(c\)/);
  assert.match(miss.querySelector('[data-mcm-bounds]').textContent, /^Fizik chegara \(Y2\): \[-1\.5; \+∞\] 1 — JCGM 101:2008 §5\.7$/);
  assert.match(miss.querySelector('tfoot [data-report-foot="status"]').textContent, /QORALAMA — talab qilingan MCM tekshiruvi bajarilmagan/);
  assert.deepEqual(FM.draftReasons({ form: 'test_report', requisites: sreq, mode: 'MULTIVARIATE', mcmItems: [{ r, mc: { error: 'mc_nonnormal_correlation' } }] }), ['mcm'], 'egasi qarori 2026-12-07');
  const mc = E.monteCarlo(spec, { mode: 'fixed', M: 20000 });
  assert.ok(!mc.error, mc.error);
  const ok = build(r, mc);
  assert.equal(ok.querySelector('[data-report-draft]'), null);
  assert.equal(ok.querySelector('[data-finding="mcm_required"]'), null);
  assert.equal(ok.querySelector('tfoot [data-report-foot="status"]').dataset.reportFootStatus, 'final');
  assert.match(ok.querySelector('tfoot [data-report-foot="status"]').textContent, /Yakuniy/);
  // ko'p nuqtali vektor: har nuqta alohida — bittasida MCM yo'q bo'lsa QORALAMA
  assert.deepEqual(FM.draftReasons({ form: 'test_report', requisites: sreq, mode: 'MULTIVARIATE', mcmItems: [{ r, mc }, { r, mc: null }] }), ['mcm']);
  assert.deepEqual(FM.draftReasons({ form: 'test_report', requisites: sreq, mode: 'MULTIVARIATE', mcmItems: [{ r, mc }, { r, mc }] }), []);
  // mcmItems berilmagan boshqa rejim — avvalgidek (MCM sharti qo'llanmaydi)
  assert.deepEqual(FM.draftReasons({ form: 'test_report', requisites: sreq, mode: 'MULTIVARIATE' }), []);
});

test('P24 / P27b oshkormas model (JCGM 102 §9.5): MCM talab qilinsa va bajarilmagan / yaqinlashmagan sinov bo\'lsa — QORALAMA sababi "mcm" (uch tilda), bloklanmaydi; bajarilgach — yakuniy; talab qilinmasa — yakuniy va "(a) baholanmagan" izohi; "mcm_unsupported" endi chiqmaydi', () => {
  const load = id => JSON.parse(JSON.stringify(require('../cases/jcgm102/' + id + '.json').modelSpec));
  const sreq = { ...REQ, receiptDate: '2026-11-19' };
  assert.deepEqual(FM.DRAFT_REASONS, ['requisites', 'mcm', 'mcm_unsupported'], 'eskirgan sabab nomi ro\'yxatda qoladi');
  for (const lang of LANGS) {
    const env = envOf(lang), S = createSections(env);
    const build = (r, mc) => frag(FM.buildReport({ form: 'test_report', lang, env, sections: S, requisites: sreq, mode: 'MULTIVARIATE',
      bodyHTML: S.multivariateSection(r, { print: true, mc: mc || null }), mcmItems: [{ r, mc: mc || null }], footer: FOOT }));
    const spec = load('jcgm102-9-5-3-several');
    const plain = build(E.evaluate(spec));
    assert.equal(plain.querySelector('[data-report-draft]'), null, lang);
    assert.ok(plain.querySelector('[data-mcm-status="not_required"]').textContent.includes(env.t('mcm_unevaluated_a')), lang);
    spec.state.implicit.unknowns[0].settings = { physicalBounds: { lower: 0.009 } };
    const r = E.evaluate(spec);
    const d = build(r);
    assert.equal(d.querySelector('[data-report-draft-reasons]').dataset.reportDraftReasons, 'mcm', lang);
    assert.ok(d.querySelector('[data-report-draft]'), lang);
    assert.equal(d.querySelector('[data-mcm-status]').dataset.mcmStatus, 'pending');
    assert.equal(d.querySelector('[data-finding="mcm_unsupported"]'), null, lang);
    assert.ok(d.querySelector('[data-finding="mcm_required"]'), lang);
    // yaqinlashmagan sinov (Q-27d (a)): natija yo'q — QORALAMA sababi "mcm"
    const bad = build(r, { error: 'implicit_mc_nonconvergence', mode: 'MC', failed: 2, M: 5000, detail: '2 / 5000' });
    assert.equal(bad.querySelector('[data-report-draft-reasons]').dataset.reportDraftReasons, 'mcm', lang);
    assert.equal(bad.querySelector('[data-mcm-status]').dataset.mcmStatus, 'failed');
    // bajarilgan MCM: QORALAMA emas
    const mc = E.monteCarlo(spec, { mode: 'fixed', M: 2000 });
    assert.ok(!mc.error, mc.error);
    const ok = build(r, mc);
    assert.equal(ok.querySelector('[data-report-draft]'), null, lang);
    // usul satri: har sinovda tenglama yechilgani, iteratsiyalar va yaqinlashmagan sinovlar soni — natijadan (mc.implicit)
    const line = ok.querySelector('[data-mc-implicit]').textContent;
    assert.ok(line.includes(String(mc.implicit.iterationsMax)) && /: 0 \(JCGM 101:2008 §5\.1; JCGM 102:2011 §6\.3, §7\.4\)$/.test(line), line);
    assert.ok(!/\{[a-z]+\}/.test(line), line);
    assert.equal(plain.querySelector('[data-mc-implicit]'), null);
    assert.notEqual(env.t('rf_draft_reason_mcm_unsupported'), 'rf_draft_reason_mcm_unsupported', 'eskirgan matn saqlanadi');
  }
});

test('P24 bitta chiqishli hisobot: fizik chegara satri MCM bo\'limida (sonlar nf() orqali — vergul rejimida o\'nlik vergul); chegarasiz hisobot HTML\'i o\'zgarmagan', () => {
  const b = JSON.parse(JSON.stringify(PLAIN)); b.state.settings.physicalBounds = { lower: 0, upper: 15.01 };
  const d = report('uz', b, { mc: MC_OK });
  assert.equal(d.querySelector('[data-mcm-bounds]').textContent, 'Fizik chegara: [0; 15.01] g — JCGM 101:2008 §5.7');
  const env = { ...envOf('uz'), decimalSep: ',' };
  const c = frag(FM.buildReport({ form: 'calibration_certificate', lang: 'uz', env, sections: createSections(env), requisites: REQ, mode: 'GUM', result: E.evaluate(b), snapshot: b.state, footer: FOOT, mc: MC_OK }));
  assert.equal(c.querySelector('[data-mcm-bounds]').textContent, 'Fizik chegara: [0; 15,01] g — JCGM 101:2008 §5.7');
  assert.equal(report('uz', PLAIN).querySelector('[data-mcm-bounds]'), null);
});

test('boshqa rejimlar (tayyor bo\'lim): MCM sharti qo\'llanmaydi, rekvizitlar sharti qo\'llanadi', () => {
  const env = envOf('uz');
  const base = { form: 'test_report', lang: 'uz', env, sections: createSections(env), mode: 'REGRESSION', bodyHTML: '<p>x</p>' };
  assert.deepEqual(FM.draftReasons({ ...base, requisites: {} }), ['requisites']);
  assert.deepEqual(FM.draftReasons({ ...base, requisites: { ...REQ, receiptDate: '2026-11-19' } }), []);
});

test('bosma CSS: suv belgisi har sahifada (position: fixed), yashirilmaydi; ekranda — qog\'oz ustida; ranglar tokenlardan', () => {
  const css = read('src/css/print.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const print = css.slice(css.lastIndexOf('@media print'));
  assert.match(print, /\.report-doc \.report-draft-mark \{ position: fixed; display: block !important; \}/);
  assert.match(print, /\.report-doc \.report-draft-mark > span \+ span \{ display: none !important; \}/);
  assert.match(print, /\.report-doc \.report-draft-banner[^{]*\{[^}]*display: block !important; visibility: visible !important/);
  assert.match(css, /\.report-doc \.report-draft-mark \{ position: absolute; inset: 0;[^}]*pointer-events: none;/);
  assert.match(css, /\.report-doc \.report-draft-mark > span \{[^}]*height: 297mm;[^}]*transform: rotate\(-28deg\);/);
  assert.match(css, /\.paper \{ position: relative; \}/);
  assert.ok(!/\.report-draft-(mark|banner)[^{}]*\{[^}]*display:\s*none(?! !important; \})/.test(css.replace(/span \+ span \{ display: none !important; \}/, '')));
});

test('metodichka kuzatuvi (2026-12-10): M5 — mc_nonnormal_correlation da "MCM ni ishga tushiring" emas, alohida tuzatish matni; ref tilga o\'giriladi', () => {
  const FM2 = require('../../src/report/findings.js');
  for (const lang of LANGS) {
    // UI dagidek: bajarilmagan MCM natijasi env.mc (report.js::mcFor) orqali keladi
    const env = { ...envOf(lang), mc: () => ({ mode: 'MC', error: 'mc_nonnormal_correlation' }) };
    const d = frag(FM.buildReport({ form: 'calibration_certificate', lang, env, sections: createSections(env), requisites: REQ, mode: 'GUM', result: E.evaluate(DENS), snapshot: DENS.state, footer: FOOT }));
    const f = d.querySelector('[data-finding="mcm_required"]');
    assert.ok(f, lang);
    assert.ok(f.textContent.includes(DICT[lang].fix_mcm_required_nonnormal), lang);
    assert.ok(!f.textContent.includes(DICT[lang].fix_mcm_required), lang + ': umumiy maslahat chiqmaydi');
    if (lang !== 'uz') assert.ok(!f.textContent.includes('loyiha qarori'), lang + ': ref tarjima qilingan');
    // MCM hali bajarilmagan (null) — umumiy maslahat qoladi
    const p = report(lang, DENS).querySelector('[data-finding="mcm_required"]');
    assert.ok(p.textContent.includes(DICT[lang].fix_mcm_required), lang);
  }
  const t = lang => envOf(lang).t;
  const ref = 'JCGM 101:2008 §5.7; loyiha qarori (2026-11-21) — chegara 0,50; ILAC P14 — tekshirilmagan';
  assert.equal(FM2.localizeRef(ref, t('uz')), ref, 'uz — bayt darajasida o\'zgarmaydi');
  assert.equal(FM2.localizeRef(ref, t('ru')), 'JCGM 101:2008 §5.7; решение проекта (2026-11-21) — порог 0,50; ILAC P14 — не проверено');
  assert.equal(FM2.localizeRef(ref, t('en')), 'JCGM 101:2008 §5.7; project decision (2026-11-21) — threshold 0,50; ILAC P14 — unverified');
  assert.equal(FM2.localizeRef(ref, k => k), ref, 'lug\'atsiz — o\'zgarmaydi');
});
