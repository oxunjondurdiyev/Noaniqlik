/* P27a — regressiyadan x₀ ± u(x₀) ni GUM kirishiga uzatish (egasi qarorlari 2026-12-08: Q-27c — NUSXA, faqat teskari
   baholash; Q-27b — korrelyatsiya TAKLIF qilinadi, "(unverified — loyiha hosilasi)"). jsdom.
   (1) sof model — src/ui/reglink/model.js; (2) oyna — src/ui/reglink/app.js (haqiqiy LocalAdapter, fake-indexeddb;
   hisoblar P26 `saveCalcRevision` bilan saqlanadi); (3) bog'lanish uzilishi — typeB.js::setField va appState obunasi.
   Sonlar: QUAM:2012 A5 egri chizig'i (tests/cases/quam/quam-a5-calibration.json); kutilgan qiymatlar — dvigatelning
   `result.evaluation` i (mustaqil chaqiruv) bilan AYNAN tenglik — yangi son kutilmaydi. */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const { IDBFactory } = require('fake-indexeddb');
const S = require('../../src/storage/index.js');
const C = require('../../src/storage/calculations.js');
const E = require('../../src/engine/index.js');
const M = require('../../src/ui/reglink/model.js');
const FLOW = require('../../src/ui/flow/model.js');
const { buildCalcDoc } = require('../../src/io/calc-json.js');
const { fmt, fmtSci } = require('../../src/report/format.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const LANGS = ['uz', 'ru', 'en'];
const A5 = require('../cases/quam/quam-a5-calibration.json').modelSpec;
const INV = (y0, extra) => ({ ...A5, evaluation: { mode: 'inverse', y0, ...(extra || {}) } });
const docOf = (spec, id) => buildCalcDoc({ id: id || 'calc-reg', createdAt: '2026-12-08T00:00:00.000Z', input: spec, result: E.evaluate(spec) });
const recOf = (doc, o = {}) => ({ id: o.id || 'r1', format: C.CALC_DOC_RECORD, schema: 4, seriesId: o.seriesId || o.id || 'r1', revision: o.revision || 1, title: o.title === undefined ? 'Cd kalibrlash' : o.title,
  mode: doc.mode, createdAt: o.at || '2026-12-08T00:00:00.000Z', updatedAt: o.at || '2026-12-08T00:00:00.000Z', engineVersion: doc.engineVersion, doc });
const GUM = () => ({ n: 3, params: ['c0', 'V'], directions: [], measurements: { c0: ['0.25', '0.26', '0.27'], V: ['100', '', ''] }, typeA: {}, combined: null, units: {},
  model: { formula: 'm = c0 * V', unit: 'mg' }, settings: { paired: false, P: 0.9545 }, covB: {},
  typeB: [{ id: 'v1', name: 'Kolba', param: 'V', halfWidth: 0.1, distribution: 'triang', k: 2, sensitivity: 1 }] });

/* ───────────── (1) sof model ───────────── */

test('parseY0: son, o\'nlik vergul, bir nechta o\'qish (";" yoki bo\'sh joy); yaroqsiz — null', () => {
  assert.equal(M.parseY0('0.0712'), 0.0712);
  assert.equal(M.parseY0(' 0,0712 '), 0.0712);
  assert.deepEqual(M.parseY0('0,0712; 0,0716'), [0.0712, 0.0716]);
  assert.deepEqual(M.parseY0('0.0712 0.0716'), [0.0712, 0.0716]);
  for (const bad of ['', '  ', 'abc', '0.1; x', null, undefined]) assert.equal(M.parseY0(bad), null, String(bad));
});

test('candidates: faqat REGRESSION + xatosiz TESKARI baholashli yozuvlar; har ish — oxirgi versiyasi', async () => {
  const inv = recOf(await docOf(INV([0.0712, 0.0716])), { id: 'a1', seriesId: 'sa', revision: 1 });
  const inv2 = recOf(await docOf(INV(0.1)), { id: 'a2', seriesId: 'sa', revision: 2, at: '2026-12-08T01:00:00.000Z' });
  const noEval = recOf(await docOf(A5), { id: 'b1' });
  const fwd = recOf(await docOf({ ...A5, evaluation: { mode: 'forward', x0: 0.3 } }), { id: 'c1' });
  const gumSpec = { params: ['a'], measurements: { a: ['1', '2'] }, typeB: [], model: { formula: 'a', unit: '' }, settings: { P: 0.95 } };
  const gum = recOf(await buildCalcDoc({ id: 'g', createdAt: '2026-12-08T00:00:00.000Z', input: gumSpec, result: E.evaluate(gumSpec) }), { id: 'g1' });
  const bad = recOf(await docOf(INV(0.0712)), { id: 'd1' });
  bad.doc = { ...bad.doc, result: { ...bad.doc.result, evaluation: { mode: 'inverse', error: 'b_zero' } } };
  const legacy = { id: 'old', format: 'calc-state/v2', mode: 'REGRESSION', state: {} };
  const list = M.candidates([inv, inv2, noEval, fwd, gum, bad, legacy]);
  assert.deepEqual(list.map(x => [x.id, x.seriesId, x.revision, x.y0Text, x.unit]), [['a2', 'sa', 2, '0.1', 'mg/L']]);
  assert.equal(list[0].record, inv2);
  assert.deepEqual(M.candidates([]), []);
  assert.deepEqual(M.candidates(null), []);
});

test('snapshotOf: sonlar joriy dvigatelning result.evaluation idan AYNAN; nusxada shaxsiy ma\'lumot yo\'q; boshqa y₀ — o\'sha egri chiziqda qayta baholash', async () => {
  const doc = await docOf(INV([0.0712, 0.0716]));
  const rec = recOf(doc, { id: 'a1', seriesId: 'sa', revision: 3 });
  const { snapshot: g, result } = M.snapshotOf(rec, E.evaluate);
  const ev = E.evaluate(INV([0.0712, 0.0716])).evaluation;
  for (const k of ['x0', 'u', 'nu', 'y0', 'uy0', 'p', 'nuBasis']) assert.ok(Object.is(g[k], ev[k]), k);
  assert.deepEqual(result.evaluation, ev);
  assert.deepEqual(Object.keys(g).sort(), ['docHash', 'engineVersion', 'fit', 'id', 'method', 'mode', 'nu', 'nuBasis', 'p', 'revision', 'seriesId', 'title', 'u', 'uncertaintyMethod', 'unit', 'uy0', 'x0', 'y0'].sort(),
    'ruxsat etilgan maydonlar ro\'yxati — yangi maydon (ayniqsa shaxsiy) qo\'shilsa test yangilanadi');
  assert.deepEqual([g.seriesId, g.revision, g.id, g.docHash, g.mode, g.method, g.unit, g.engineVersion, g.title], ['sa', 3, 'a1', doc.hash, 'inverse', 'OLS', 'mg/L', E.ENGINE_VERSION, 'Cd kalibrlash']);
  // boshqa y₀ — egri chiziq (a, b, kovariatsiya) aynan o'sha; x₀ boshqa
  const other = M.snapshotOf(rec, E.evaluate, { y0: 0.15 }).snapshot;
  assert.deepEqual(other.fit, g.fit);
  assert.ok(Object.is(other.x0, E.evaluate(INV(0.15)).evaluation.x0));
  // ν = ∞ (aprior asos: u(y) berilgan WLS) → null
  // xatolar
  assert.equal(M.snapshotOf({}, E.evaluate).error, 'x0_link_not_regression');
  assert.equal(M.snapshotOf(recOf(await docOf(A5)), E.evaluate).error, 'x0_link_not_inverse');
  assert.equal(M.snapshotOf(rec, () => { throw new Error('x'); }).error, 'x0_link_error');
  assert.equal(M.snapshotOf(rec, () => ({ error: 'bad' })).error, 'x0_link_error');
});

test('componentOf + applyPatch: qiymat = x₀ (String orqali ham AYNAN shu son), normal, k = 1, yarim kenglik = u(x₀), ν; boshqa kirish va manbalarga tegilmaydi', async () => {
  const rec = recOf(await docOf(INV([0.0712, 0.0716])));
  const g = M.snapshotOf(rec, E.evaluate).snapshot;
  const comp = M.componentOf(g, 'c0', 'Regressiya — Cd');
  assert.deepEqual({ ...comp, regression: null }, { name: 'Regressiya — Cd', param: 'c0', halfWidth: g.u, distribution: 'normal', k: 1, sensitivity: 1, nu: 13, unit: 'mg/L', sourceId: M.REGLINK_SOURCE_ID, regression: null });
  assert.deepEqual(comp.regression, g);
  assert.notEqual(comp.regression, g, 'nusxa (havola emas)');
  assert.equal(M.componentOf({ ...g, nu: null }, 'c0', 'x').nu, '', 'ν = ∞ — bo\'sh');
  const st = GUM();
  const patch = M.applyPatch(st, 'c0', comp, 'tb_new');
  assert.deepEqual(patch.measurements, { c0: [String(g.x0), '', ''], V: ['100', '', ''] });
  assert.equal(Number(patch.measurements.c0[0]), g.x0, 'matn → son: bit darajasida x₀');
  assert.deepEqual(patch.typeB.map(c => c.id), ['v1', 'tb_new']);
  assert.equal(patch.typeB[0], st.typeB[0]);
  assert.deepEqual(patch.units, { c0: 'mg/L' });
  assert.equal(patch.combined, null);
  assert.deepEqual(st, GUM(), 'holat o\'zgartirilmaydi (sof)');
  // qayta olish — shu parametrning avvalgi regressiya manbasi almashtiriladi (ikkilanmaydi); mavjud birlik saqlanadi
  const st2 = { ...st, ...patch, units: { c0: 'µg/L' } };
  const again = M.applyPatch(st2, 'c0', M.componentOf({ ...g, y0: 0.2 }, 'c0', 'yangi'), 'tb_2');
  assert.deepEqual(again.typeB.map(c => c.id), ['v1', 'tb_2']);
  assert.deepEqual(again.units, { c0: 'µg/L' });

  // QUAM A5: GUM hisobida kirish qiymati va manba noaniqligi — regressiya natijasi bilan BIT darajasida
  const ev = E.evaluate(INV([0.0712, 0.0716])).evaluation;
  const r = E.evaluate({ ...st, ...patch });
  assert.ok(!r.error, r.error);
  assert.ok(Object.is(r.inputs[0].mean, ev.x0) && Object.is(r.inputs[0].uB, ev.u), `${r.inputs[0].mean} / ${r.inputs[0].uB}`);
  const row = r.budget.find(b => b.regression);
  assert.ok(Object.is(row.u, ev.u));
  assert.equal(row.nu, ev.nu);
  assert.equal(r.inputs[0].uA, 0, 'kuzatuvlar bitta qiymat bilan almashtirilgan — A tur hissasi yo\'q (ikki marta hisob yo\'q)');
  assert.ok(!r.findings.some(f => f.code === 'regression_double_count'));
});

test('brokenLinks / unlink: qiymat x₀ dan farq qilsa, kuzatuv qo\'shilsa yoki parametr o\'chsa — bog\'lanish uziladi; manba qoladi, `regression` olib tashlanadi', async () => {
  const g = M.snapshotOf(recOf(await docOf(INV(0.0712))), E.evaluate).snapshot;
  const st = { ...GUM(), ...M.applyPatch(GUM(), 'c0', M.componentOf(g, 'c0', 'Reg'), 'L') };
  assert.deepEqual(M.brokenLinks(st), []);
  assert.deepEqual(M.brokenLinks({ ...st, measurements: { ...st.measurements, c0: [String(g.x0).replace('.', ','), '', ''] } }), [], 'o\'nlik vergul — o\'sha son');
  assert.deepEqual(M.brokenLinks({ ...st, measurements: { ...st.measurements, c0: ['0.3', '', ''] } }), ['L']);
  assert.deepEqual(M.brokenLinks({ ...st, measurements: { ...st.measurements, c0: [String(g.x0), '0.26', ''] } }), ['L']);
  assert.deepEqual(M.brokenLinks({ ...st, params: ['V'] }), ['L']);
  const un = M.unlink(st.typeB, ['L']);
  assert.deepEqual(un.map(c => [c.id, 'regression' in c, c.halfWidth]), [['v1', false, 0.1], ['L', false, g.u]]);
  assert.equal(un[0], st.typeB[0]);
  assert.equal(un[1].sourceId, M.REGLINK_SOURCE_ID, 'manba kelib chiqishi belgisi qoladi');
  assert.deepEqual([...M.REGLINK_FIELDS], ['halfWidth', 'k', 'nu', 'distribution']);
});

test('sharedPairs: bitta egri chiziq (seriesId + revision) — taklif = x0Covariance; kalit kirishlar tartibida; `applied` — covB da qiymat bor; boshqa versiya — juftlik yo\'q', async () => {
  const rec = recOf(await docOf(INV(0.0712)), { id: 'a1', seriesId: 'sa', revision: 2 });
  const g1 = M.snapshotOf(rec, E.evaluate).snapshot, g2 = M.snapshotOf(rec, E.evaluate, { y0: 0.15 }).snapshot;
  // manbalar tartibi teskari (c2 avval) — kalit baribir params tartibida
  const st = { params: ['c1', 'c2'], measurements: { c1: [String(g1.x0)], c2: [String(g2.x0)] }, covB: {}, typeB: [{ id: 'B', ...M.componentOf(g2, 'c2', 'b') }, { id: 'A', ...M.componentOf(g1, 'c1', 'a') }] };
  const [p] = M.sharedPairs(st);
  const c = E.x0Covariance(g1, g2);
  assert.deepEqual([p.a, p.b, p.key, p.applied], ['c1', 'c2', 'c1|c2', false]);
  assert.ok(Object.is(p.cov, c.cov) && Object.is(p.r, c.r));
  assert.ok(p.r > 0 && p.r < 1);
  assert.equal(M.sharedPairs({ ...st, covB: { 'c1|c2': c.cov } })[0].applied, true);
  assert.equal(M.sharedPairs({ ...st, covB: { 'c1|c2': 0 } })[0].applied, false);
  const other = { ...st, typeB: [st.typeB[0], { ...st.typeB[1], regression: { ...g1, revision: 3 } }] };
  assert.deepEqual(M.sharedPairs(other), []);
  assert.deepEqual(M.sharedPairs({ ...st, typeB: [st.typeB[0]] }), []);
  assert.deepEqual(M.sharedPairs(null), []);
});

test('sharedPairs / taklif oynasi (P27b): x0Covariance xatosi (u(x₀) = 0; |r| > 1) — korrelyatsiya TAKLIF QILINMAYDI: cov = r = null, tugma disabled, xato matni role="alert" — uch tilda', async () => {
  const V = await import(pathToFileURL(path.join(ROOT, 'src/ui/reglink/view.js')).href);
  const rec = recOf(await docOf(INV(0.0712)), { id: 'a1', seriesId: 'sa', revision: 2 });
  const g1 = M.snapshotOf(rec, E.evaluate).snapshot, g2 = M.snapshotOf(rec, E.evaluate, { y0: 0.15 }).snapshot;
  const st = g => ({ params: ['c1', 'c2'], measurements: { c1: [String(g1.x0)], c2: [String(g2.x0)] }, covB: {}, typeB: [{ id: 'A', ...M.componentOf(g, 'c1', 'a') }, { id: 'B', ...M.componentOf(g2, 'c2', 'b') }] });
  const cases = { x0_link_zero_u: { ...g1, u: 0 }, invalid_covariance: { ...g1, u: g1.u / 100 } };
  const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  dom.window.eval(I18N_FILES.map(read).join('\n;\n'));
  for (const [code, g] of Object.entries(cases)) {
    assert.equal(E.x0Covariance(g, g2).error, code);
    const [p] = M.sharedPairs(st(g));
    assert.deepEqual([p.error, p.cov, p.r, p.applied], [code, null, null, false]);
    for (const lang of LANGS) {
      dom.window.i18n.lang = lang;
      const t = k => dom.window.i18n.t(k);
      const box = new JSDOM(V.reglinkHTML({ items: [], pairs: [p] }, { t, esc, num: (v, d) => fmt(v, d) })).window.document;
      const li = box.querySelector('[data-rl-pair="c1|c2"]');
      const err = li.querySelector(`[data-rl-pair-error="${code}"]`);
      assert.equal(err.getAttribute('role'), 'alert');
      assert.equal(err.textContent, t('rl_pair_err_' + code));
      assert.notEqual(t('rl_pair_err_' + code), 'rl_pair_err_' + code, lang);
      assert.equal(li.querySelector('[data-rl="cov"]').disabled, true, 'qo\'llash tugmasi o\'chiq');
      assert.ok(li.textContent.includes('= —'), 'son ko\'rsatilmaydi');
    }
  }
  // noma'lum kod — umumiy matn (kalit ko'rsatilmaydi)
  dom.window.i18n.lang = 'uz';
  const other = new JSDOM(V.reglinkHTML({ items: [], pairs: [{ a: 'c1', b: 'c2', key: 'c1|c2', cov: null, r: null, applied: false, error: 'x0_link_bad_fit' }] }, { t: k => dom.window.i18n.t(k), esc, num: fmt })).window.document;
  assert.equal(other.querySelector('[data-rl-pair-error]').textContent, dom.window.i18n.t('rl_pair_err_other'));
});

/* ───────────── (2) oyna ───────────── */

let w, doc, db, toasts;
const $ = s => doc.querySelector(s);
const tick = () => new Promise(r => setTimeout(r, 0));
const change = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
const modal = () => doc.getElementById('tpl-modal');
const state = () => JSON.parse(JSON.stringify(w.eval('appState.get()')));
async function wipe() { for (const r of await db.list(C.CALC_STORE)) await db.remove(C.CALC_STORE, r.id, { role: 'guest' }); }
async function saveReg(spec, o = {}) { return C.saveCalcRevision(db, { doc: await docOf(spec, o.docId), title: o.title, seriesId: o.seriesId, role: 'guest', at: o.at }); }
async function openDialog() { $('#btn-typeb-regression').click(); await tick(); await tick(); }

before(async () => {
  const dom = new JSDOM(INDEX, { url: 'https://example.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  w = dom.window; doc = w.document;
  toasts = [];
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.showToast = (m, type) => toasts.push({ m, type });
  w.Calc = { ...E, fmt, fmtSci };
  w.UCFlow = { ...FLOW, tokenize: E.tokenize };
  w.eval(read('src/js/state.js'));
  db = await new S.LocalAdapter({ indexedDB: new IDBFactory(), name: 'uc-reglink-ui' }).open();
  let fail = false;
  w.UCTemplates = { store: async () => { if (fail) throw new Error('x'); return db; } };
  w.__failStore = v => { fail = v; };
  global.window = w; global.document = doc;
  await import(pathToFileURL(path.join(ROOT, 'src/ui/reglink/app.js')).href);
  await tick();
});
const reset = () => { w.__init = GUM(); w.eval('appState.set(JSON.parse(JSON.stringify(window.__init)))'); toasts.length = 0; };

test('kirish nuqtasi: B tur → "Ko\'proq" menyusidagi band (#btn-typeb-regression); btn-primary emas; chap menyu — 9 band (yangi band yo\'q)', () => {
  const btn = $('#btn-typeb-regression');
  assert.ok(btn && btn.closest('[data-more-menu]'), 'mavjud "Ko\'proq" menyusi ichida');
  assert.equal(btn.classList.contains('btn-primary'), false);
  assert.equal(btn.dataset.i18n, 'rl_btn');
  assert.equal(doc.querySelectorAll('#tab-typeb .panel-footer [data-primary]').length, 1, 'panelda bitta asosiy tugma — o\'zgarmagan');
  assert.ok(w.UCRegLink && typeof w.UCRegLink.open === 'function');
});

test('bo\'sh holat: saqlangan teskari baholashli regressiya yo\'q — izoh; ombor xatosi — xato matni va bildirishnoma (jim emas)', async () => {
  await wipe(); reset();
  await saveReg(A5, { title: 'baholashsiz' });   // spec.evaluation yo'q — ro'yxatga kirmaydi
  await openDialog();
  assert.equal(modal().style.display, 'flex');
  assert.equal($('[data-rl-none]').textContent, w.i18n.t('rl_none'));
  assert.equal($('#rl-pick'), null);
  assert.equal(modal().querySelector('.btn-primary'), null);
  $('[data-rl="close"]').click();
  assert.equal(modal().style.display, 'none');
  w.__failStore(true);
  await openDialog();
  assert.equal($('[data-rl-error="load"]').textContent, w.i18n.t('rl_load_failed'));
  assert.deepEqual(toasts.map(x => x.type), ['error']);
  w.__failStore(false);
  modal().dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(modal().style.display, 'none', 'Esc yopadi');
});

test('oqim: ro\'yxat → tanlash → parametr → "qo\'shish": qiymat va manba result.evaluation dan AYNAN; ko\'rinishda sonlar Calc.fmtSci orqali; Firebase / tarmoq chaqiruvi yo\'q', async () => {
  await wipe(); reset();
  const saved = await saveReg(INV([0.0712, 0.0716]), { title: 'Cd kalibrlash' });
  await saveReg(A5, { title: 'baholashsiz' });
  await openDialog();
  const pick = $('#rl-pick');
  assert.deepEqual([...pick.options].map(o => o.value), [saved.id], 'faqat teskari baholashli hisob');
  assert.ok(pick.options[0].textContent.includes('Cd kalibrlash'));
  assert.deepEqual([...$('#rl-param').options].map(o => o.value), ['c0', 'V']);
  assert.equal($('#rl-y0').value, '0.0712; 0.0716');
  const ev = E.evaluate(INV([0.0712, 0.0716])).evaluation;
  const pv = $('[data-rl-preview]').textContent;
  assert.ok(pv.includes(fmtSci(ev.x0, 8)) && pv.includes(fmtSci(ev.u, 4)) && pv.includes('ν = 13'), pv);
  assert.equal(modal().querySelector('.btn-primary'), null, 'oynada btn-primary yo\'q');
  assert.ok($('[data-rl-replace]'), 'kuzatuvlar almashtirilishi haqida izoh');

  $('[data-rl="add"]').click();
  const st = state();
  assert.deepEqual(st.measurements.c0, [String(ev.x0), '', '']);
  assert.equal(Number(st.measurements.c0[0]), ev.x0);
  assert.deepEqual(st.measurements.V, ['100', '', ''], 'boshqa kirish o\'zgarmagan');
  const src = st.typeB.find(c => c.regression);
  assert.deepEqual([src.param, src.distribution, src.k, src.halfWidth, src.nu, src.unit, src.sourceId], ['c0', 'normal', 1, ev.u, 13, 'mg/L', 'regression_link']);
  assert.deepEqual([src.regression.seriesId, src.regression.revision, src.regression.id, src.regression.docHash, src.regression.mode, src.regression.y0, src.regression.method],
    [saved.seriesId, 1, saved.id, saved.doc.hash, 'inverse', ev.y0, 'OLS']);
  assert.equal(st.units.c0, 'mg/L');
  assert.equal(st.typeB.length, 2);
  assert.equal($('[data-rl-state="added"]').getAttribute('role'), 'status');
  assert.deepEqual(toasts.map(x => x.type), ['success']);
  // GUM natijasi: kirish = x₀, u = u(x₀) — bit darajasida
  const r = E.evaluate(st);
  assert.ok(Object.is(r.inputs[0].mean, ev.x0) && Object.is(r.inputs[0].uB, ev.u));
  $('[data-rl="close"]').click();
});

test('boshqa y₀: o\'sha egri chiziqda qayta baholanadi; yaroqsiz y₀ — xato (role="alert"), tugma disabled; regressiya keyin o\'zgarsa GUM hisobi O\'ZGARMAYDI (nusxa)', async () => {
  await wipe(); reset();
  const saved = await saveReg(INV(0.0712), { title: 'Cd' });
  await openDialog();
  change($('#rl-y0'), 'abc');
  assert.equal($('[data-rl-error="y0"]').getAttribute('role'), 'alert');
  assert.equal($('[data-rl="add"]').disabled, true);
  change($('#rl-y0'), '0,15');
  const ev = E.evaluate(INV(0.15)).evaluation;
  assert.ok($('[data-rl-preview]').textContent.includes(fmtSci(ev.x0, 8)));
  change($('#rl-param'), 'V');
  $('[data-rl="add"]').click();
  const before = state();
  assert.equal(Number(before.measurements.V[0]), ev.x0);
  $('[data-rl="close"]').click();
  // regressiya hisobining yangi versiyasi (boshqa nuqtalar) saqlandi — GUM holati o'sha-o'sha
  await saveReg({ ...INV(0.0712), points: A5.points.slice(0, 12) }, { seriesId: saved.seriesId });
  assert.deepEqual(state(), before);
  assert.equal(before.typeB.find(c => c.regression).regression.revision, 1, 'nusxa o\'z versiyasini ko\'rsatadi');
});

test('bitta egri chiziqdan ikki kirish: korrelyatsiya TAKLIF qilinadi (jimgina qo\'shilmaydi), "unverified — loyiha hosilasi" belgisi; tasdiqlansa covB ga yoziladi', async () => {
  await wipe(); reset();
  await saveReg(INV(0.0712), { title: 'Cd' });
  await openDialog();
  $('[data-rl="add"]').click();                         // c0 ← y₀ = 0,0712
  change($('#rl-param'), 'V'); change($('#rl-y0'), '0.15');
  $('[data-rl="add"]').click();                         // V ← y₀ = 0,15
  let st = state();
  assert.deepEqual(st.covB, {}, 'kovariatsiya o\'zi qo\'shilmaydi');
  const [g1, g2] = ['c0', 'V'].map(p => st.typeB.find(c => c.param === p && c.regression).regression);
  const c = E.x0Covariance(g1, g2);
  const li = $('[data-rl-shared] [data-rl-pair="c0|V"]');
  assert.ok(li, 'juftlik ko\'rsatilgan');
  assert.equal(li.querySelector('[data-rl-unverified]').textContent, w.i18n.t('rl_unverified'));
  assert.ok(li.textContent.includes(fmtSci(c.r, 4)) || li.textContent.includes(fmt(c.r, 4)), li.textContent);
  assert.ok(E.evaluate(st).findings.some(f => f.code === 'regression_shared_curve'), 'tasdiqlanmaguncha — linter ogohlantirishi');
  li.querySelector('[data-rl="cov"]').click();
  st = state();
  assert.ok(Object.is(st.covB['c0|V'], c.cov));
  assert.ok($('[data-rl-pair="c0|V"] [data-rl-state="applied"]'));
  const r = E.evaluate(st);
  assert.deepEqual(r.findings.filter(f => f.rule === 'RG2').map(f => f.code), ['regression_corr_unverified']);
  // LPU dagi r = cov / (u(c0)·u(V)) — u(V) boshqa manbani (kolba) ham o'z ichiga oladi; kovariatsiyaning o'zi aynan taklif qilingani
  assert.ok(Math.abs(r.pairs[0].r * r.inputs[0].u * r.inputs[1].u - c.cov) < 1e-12 * Math.abs(c.cov), `${r.pairs[0].r}`);
  $('[data-rl="close"]').click();
});

test('bog\'lanish uzilishi (qiymat): kirish qiymati qo\'lda o\'zgartirilsa — `regression` olib tashlanadi, manba qoladi, bildirishnoma; ko\'p nuqtali qayta saqlashda uzilmaydi', async () => {
  await wipe(); reset();
  await saveReg(INV(0.0712), { title: 'Cd' });
  await openDialog();
  $('[data-rl="add"]').click();
  $('[data-rl="close"]').click();
  toasts.length = 0;
  let st = state();
  w.__m = { ...st.measurements, V: ['101', '', ''] };       // boshqa kirish o'zgardi — bog'lanish butun
  w.eval('appState.set({ measurements: JSON.parse(JSON.stringify(window.__m)) })');
  assert.ok(state().typeB.some(c => c.regression));
  w.__m = { ...st.measurements, c0: ['0.3', '', ''] };
  w.eval('appState.set({ measurements: JSON.parse(JSON.stringify(window.__m)) })');
  st = state();
  assert.equal(st.typeB.some(c => c.regression), false);
  assert.equal(st.typeB.length, 2, 'manba o\'chirilmaydi');
  assert.deepEqual(toasts.map(x => x.m), [w.i18n.t('rl_link_broken')]);
});

/* ───────────── (3) B tur varag'i: manba maydoni qo'lda o'zgartirilsa ───────────── */

function typeBPage(state) {
  const dom = new JSDOM(`<!doctype html><body>
    <button id="btn-add-typeb"></button><button id="btn-calc-combined"></button><button id="btn-typeb-registry"></button>
    <button id="btn-typeb-suggest" data-tb-more="sources"></button><button data-tb-more="settings"></button>
    <div id="typeb-components"></div><details id="typeb-settings-wrap"><summary>s</summary><div id="typeb-settings"></div></details>
    <div id="typeb-summary"></div></body>`, { url: 'https://example.test/', runScripts: 'outside-only' });
  const win = dom.window;
  win.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
  win.eval(read('src/ui/escape.js'));
  win.eval(I18N_FILES.map(read).join('\n;\n'));
  win.Calc = { ...E, fmt, fmtSci };
  win.toasts = [];
  win.showToast = m => win.toasts.push(m);
  win.eval(read('src/js/state.js'));
  win.__init = state;
  win.eval('appState.set(JSON.parse(JSON.stringify(window.__init)))');
  win.eval(read('src/js/typeB.js'));
  win.eval('TypeB.init()');
  return win;
}

test('B tur jadvali: "regressiyadan" belgisi va izoh (nom, versiya, y₀, usul — sonlar Calc.fmt orqali); u / k / ν / taqsimot o\'zgartirilsa bog\'lanish uziladi (P11 qoidasi), nom o\'zgarsa — yo\'q', async () => {
  const g = M.snapshotOf(recOf(await docOf(INV(0.0712)), { revision: 2 }), E.evaluate).snapshot;
  const st = { ...GUM(), ...M.applyPatch(GUM(), 'c0', M.componentOf(g, 'c0', 'Regressiya — Cd'), 'L') };
  for (const [field, value] of [['halfWidth', '0.02'], ['k', '2'], ['nu', '5'], ['distribution', 'rect']]) {
    const win = typeBPage(st);
    const d = win.document;
    const tag = d.querySelector('tr[data-tb-row="L"] [data-tb-reglink]');
    assert.ok(tag, 'belgi bor');
    assert.equal(tag.textContent, win.i18n.t('tb_tag_reglink'));
    assert.ok(tag.title.includes('Cd kalibrlash') && tag.title.includes('2') && tag.title.includes('OLS'), tag.title);
    d.querySelector('tr[data-tb-row="L"] [data-tb-edit]').click();
    assert.ok(d.querySelector('[data-regression-link]'), 'varaqda izoh');
    if (field === 'distribution') d.querySelector(`.typeb-card [data-tb-dist="${value}"]`).click();   // taqsimot — segment tugmasi
    else {
      const inp = d.querySelector(`.typeb-card [data-field="${field}"]`);
      assert.ok(inp, field);
      inp.value = value;
      inp.dispatchEvent(new win.Event('change', { bubbles: true }));
    }
    const c = win.eval('appState.get()').typeB.find(x => x.id === 'L');
    assert.equal(c.regression, undefined, field + ': bog\'lanish uzildi');
    assert.ok(win.toasts.includes(win.i18n.t('rl_link_broken')), field);
  }
  const win = typeBPage(st);
  win.document.querySelector('tr[data-tb-row="L"] [data-tb-edit]').click();
  const name = win.document.querySelector('.typeb-card [data-field="name"]');
  name.value = 'Boshqa nom';
  name.dispatchEvent(new win.Event('input', { bubbles: true }));
  name.dispatchEvent(new win.Event('change', { bubbles: true }));
  assert.ok(win.eval('appState.get()').typeB.find(x => x.id === 'L').regression, 'nom — hisobga ta\'sir qilmaydi, bog\'lanish qoladi');
});

test('matnlar uch tilda (rl_*, tb_tag_reglink, lr_reg_*); "jonli" / "sinxron" va\'dasi yo\'q — nusxa', () => {
  const keys = ['rl_btn', 'rl_title', 'rl_note', 'rl_none', 'rl_load_failed', 'rl_pick', 'rl_param', 'rl_y0', 'rl_y0_hint', 'rl_replace_note', 'rl_add', 'rl_added', 'rl_added_toast', 'rl_close',
    'rl_link', 'rl_link_broken', 'rl_shared_title', 'rl_shared_note', 'rl_unverified', 'rl_cov_apply', 'rl_cov_applied', 'rl_cov_toast', 'rl_err_y0', 'rl_err_x0_link_error', 'rl_err_x0_link_not_inverse',
    'rl_err_x0_link_degree', 'rl_err_other', 'tb_tag_reglink', 'lr_reg_title', 'lr_reg_line', 'lr_reg_note'];
  for (const k of keys) for (const l of LANGS) { w.i18n.lang = l; assert.notEqual(w.i18n.t(k), k, `${k} (${l})`); }
  for (const l of LANGS) { w.i18n.lang = l; assert.match(w.i18n.t('rl_unverified'), /unverified/); }
  w.i18n.lang = 'uz';
});
