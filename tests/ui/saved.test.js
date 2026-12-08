/* P26: "Saqlangan hisoblar" — sof filtr modeli (src/ui/saved/filter.js) va ekran (jsdom; src/ui/saved/app.js).
   Ombor — haqiqiy LocalAdapter (fake-indexeddb); hujjatlar — haqiqiy buildCalcDoc. Muharrirga yuklash (UCIO.openDoc)
   bu yerda soxta: har rejimning haqiqiy ochilishi — tests/crossbrowser/saved-cases.js (haqiqiy brauzer). */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const { IDBFactory } = require('fake-indexeddb');
const S = require('../../src/storage/index.js');
const { evaluate, ENGINE_VERSION } = require('../../src/engine/index.js');
const { buildCalcDoc, MODES } = require('../../src/io/calc-json.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const model = () => import(pathToFileURL(path.join(ROOT, 'src/ui/saved/filter.js')).href);

const SPEC = { params: ['a', 'b'], measurements: { a: ['10.1', '10.2', '10.3'], b: ['2.0', '2.1', '1.9'] }, typeB: [], model: { formula: 'a*b', unit: 'm' }, settings: { P: 0.9545, modelKind: 'unknown' } };
const gumDoc = (extra = {}) => buildCalcDoc({ id: 'calc-gum', createdAt: '2026-12-08T00:00:00.000Z', input: SPEC, result: evaluate(SPEC), ...extra });
const modeDoc = (mode, extra = {}) => buildCalcDoc({ createdAt: '2026-12-08T00:00:00.000Z', input: { marker: mode }, result: { mode, engineVersion: extra.engine || ENGINE_VERSION }, id: extra.id || 'calc-' + mode.toLowerCase() });

/* ── Sof model ── */
const ser = (o = {}) => {
  const latest = { id: o.id || 'r1', mode: o.mode || 'GUM', formula: o.formula || '', params: o.params || [], templateId: o.templateId || null, createdAt: o.createdAt || '2026-12-01T10:00:00.000Z', revision: 1 };
  return { seriesId: o.seriesId || latest.id, title: o.title || null, stamp: o.stamp === undefined ? latest.createdAt : o.stamp, count: 1, latest, revisions: [latest] };
};

test('model: rejimlar — calc-json MODES bilan bir xil to\'plam; har rejimning muharriri bor', async () => {
  const M = await model();
  assert.deepEqual([...M.SAVED_MODES].sort(), [...MODES].sort());
  for (const m of M.SAVED_MODES) assert.ok(M.SCOPES.includes(M.SCOPE_OF_MODE[m]), m);
  assert.deepEqual(M.emptySavedFilters(), { mode: '', template: '', from: '', to: '' });
  assert.deepEqual(M.cleanSavedFilters({ mode: 'X', template: 'maybe', from: '2026-13-45', to: '08.12.2026' }), M.emptySavedFilters());
  assert.equal(M.activeSavedCount({ mode: 'GUM', from: '2026-12-01' }), 2);
  assert.equal(M.cleanSort('nope'), 'updated');
});

test('model: qidiruv (nom, formula, shablon ID; registr va diakritikaga befarq), filtrlar, sanalar oralig\'i, saralash', async () => {
  const M = await model();
  const list = [
    ser({ id: 'a', title: 'Zichlik — piknometr', formula: 'm/V', stamp: '2026-12-03T09:00:00.000Z' }),
    ser({ id: 'b', mode: 'REGRESSION', formula: 'y = a + b·x', templateId: 'R-01', stamp: '2026-12-05T09:00:00.000Z' }),
    ser({ id: 'c', mode: 'TOP_DOWN', title: 'Аммоний', stamp: '2026-12-01T09:00:00.000Z', createdAt: '2026-12-07T00:00:00.000Z' }),
    ser({ id: 'd', formula: 'a*b', stamp: null }),
  ];
  const ids = (f, q, s) => M.applySaved(list, f, q, s).map(x => x.seriesId);
  assert.deepEqual(ids({}, 'ZICHLIK'), ['a']);
  assert.deepEqual(ids({}, 'm/v'), ['a']);
  assert.deepEqual(ids({}, 'r-01'), ['b']);
  assert.deepEqual(ids({}, 'аммоний'), ['c']);
  assert.deepEqual(ids({}, 'zichlik r-01'), [], 'so\'zlar — VA');
  assert.deepEqual(ids({ mode: 'REGRESSION' }, ''), ['b']);
  assert.deepEqual(ids({ template: 'with' }, ''), ['b']);
  assert.deepEqual(ids({ template: 'without' }, ''), ['a', 'c', 'd']);
  assert.deepEqual(ids({ from: '2026-12-02', to: '2026-12-05' }, ''), ['b', 'a']);
  assert.deepEqual(ids({ from: '2026-12-01' }, ''), ['b', 'a', 'c'], 'sanasi yo\'q yozuv sana filtridan o\'tmaydi');
  assert.deepEqual(ids({}, '', 'updated'), ['b', 'a', 'c', 'd'], 'standart — o\'zgartirilgan sana, yangisi yuqorida');
  assert.equal(M.sortSaved(list, 'created')[0].seriesId, 'c');
  assert.deepEqual(ids({}, '', 'title').slice(0, 2), ['a', 'c'], 'nomlilar oldin');
  const counts = M.modeCounts(list, { mode: 'GUM' }, '');
  assert.equal(counts[''], 4);
  assert.equal(counts.GUM, 2);
  assert.equal(counts.REGRESSION, 1);
  assert.equal(M.seriesHeading(list[0]), 'Zichlik — piknometr');
  assert.equal(M.seriesHeading(list[3]), 'a*b');
  assert.equal(M.formatStamp('2026-12-08T09:05:00.000Z', 'uz'), '08.12.2026 09:05 UTC');
  assert.equal(M.formatStamp('2026-12-08T09:05:00.000Z', 'en'), '2026-12-08 09:05 UTC');
  assert.equal(M.formatStamp(null, 'uz'), '');
});

test('model: barmoq izi — kalit tartibiga befarq; jadvalning bo\'sh oxirgi qatorlari va natija hisobga olinmaydi; isDirty', async () => {
  const M = await model();
  assert.equal(M.fingerprint({ a: 1, b: [1, 2] }), M.fingerprint({ b: [1, 2], a: 1 }));
  assert.notEqual(M.fingerprint({ a: 1 }), M.fingerprint({ a: 2 }));
  const st = { params: ['a'], measurements: { a: ['1', '2'] }, model: { formula: 'a' }, settings: {}, typeB: [] };
  const base = M.fingerprint(M.gumEditorInput(st));
  assert.equal(M.fingerprint(M.gumEditorInput({ ...st, n: 9, measurements: { a: ['1', '2', '', null] }, combined: { y: 1 }, theme: 'dark', lang: 'ru' })), base);
  assert.notEqual(M.fingerprint(M.gumEditorInput({ ...st, measurements: { a: ['1', '3'] } })), base);
  assert.equal(M.isDirty({ hasData: false, fp: 'x', link: null }), false);
  assert.equal(M.isDirty({ hasData: true, fp: 'x', link: null }), true);
  assert.equal(M.isDirty({ hasData: true, fp: 'x', link: { fp: 'x' } }), false);
  assert.equal(M.isDirty({ hasData: true, fp: 'y', link: { fp: 'x' } }), true);
});

/* ── Ekran (jsdom) ── */
let w, doc, db, toasts, opened, downloads, current, editor;
const $ = s => doc.querySelector(s);
const $$ = s => [...doc.querySelectorAll(s)];
const tick = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise(r => setTimeout(r, 0)); };
const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const key = (el, k) => el.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const dialog = () => doc.getElementById('saved-dialog');
const rows = () => $$('#sv-list [data-sv-row]');
async function showTab() {
  doc.getElementById('tab-saved').classList.add('active');
  await w.UCSaved.refresh();
}
async function wipe() {
  for (const r of await db.list(S.CALC_STORE)) await db.remove(S.CALC_STORE, r.id, { role: 'guest' });
  w.localStorage.clear();
  toasts.length = 0; opened.length = 0; downloads.length = 0;
}
/** "Saqlash…" → dialog → nom → OK */
async function saveAs(scope, doc0, title, choice) {
  current[scope] = doc0;
  const p = w.UCSaved.save(scope);
  await tick();
  assert.equal(dialog().hidden, false, 'dialog ochildi');
  if (title !== undefined) doc.getElementById('saved-dialog-input').value = title;
  if (choice) $$('#saved-dialog input[type=radio]').find(r => r.value === choice).checked = true;
  click(doc.getElementById('saved-dialog-ok'));
  return p;
}

before(async () => {
  const dom = new JSDOM(INDEX, { url: 'https://example.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  w = dom.window; doc = w.document;
  toasts = []; opened = []; downloads = []; current = {}; editor = { gum: { data: false, input: { v: 0 } } };
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.scrollTo = () => {};
  w.showToast = (m, type) => toasts.push({ m, type });
  w.Calc = { ENGINE_VERSION, evaluate };
  db = await new S.LocalAdapter({ indexedDB: new IDBFactory(), name: 'uc-saved-ui' }).open();
  let fail = false;
  w.UCTemplates = { store: async () => { if (fail) throw new Error('x'); return db; } };
  w.__failStore = v => { fail = v; };
  w.UCFindings = { role: () => 'guest' };
  w.UCFlow = { hasSession: () => editor.gum.data };
  const subs = [];
  w.appState = { get: k => (k ? undefined : { params: ['a'], measurements: { a: [String(editor.gum.input.v)] }, model: { formula: 'a' } }), set: () => {}, subscribe: f => subs.push(f) };
  w.App = { newCalculation: () => opened.push({ new: true }) };
  w.UCIO = {
    calcDoc: async scope => current[scope] || null,
    openDoc: async d => { opened.push(d); return { ok: true, tab: 'gum', sameEngine: d.engineVersion === ENGINE_VERSION }; },
    checkCalcText: async text => { const { parseCalcDoc, reproduce } = require('../../src/io/calc-json.js'); const p = await parseCalcDoc(text); if (!p.ok) return { ok: false, reason: p.reason }; const r = reproduce(p, evaluate, ENGINE_VERSION); return { ok: true, doc: p.doc, check: r.identical ? 'identical' : r.close ? 'close' : 'differs' }; },
    downloadDoc: d => { downloads.push(d); return 'uncertaintycalc-' + d.id + '.json'; },
    docFromState: async () => null,
    hasData: () => false,
    pickCalcText: async () => ({ ok: false, reason: 'cancelled' }),
  };
  global.window = w; global.document = doc; global.CustomEvent = w.CustomEvent;
  await import(pathToFileURL(path.join(ROOT, 'src/ui/saved/app.js')).href);
  await tick();
});

test('tuzilma: panel #tab-saved, dialog #saved-dialog (role, sarlavha bilan bog\'langan); panelda btn-primary yo\'q; har rejimda "Saqlash…"', () => {
  const panel = doc.getElementById('tab-saved');
  assert.ok(panel && panel.classList.contains('tab-panel'));
  assert.equal(panel.querySelectorAll('.btn-primary').length, 0);
  assert.equal(dialog().querySelectorAll('.btn-primary').length, 0);
  assert.equal(dialog().hidden, true);
  const box = dialog().querySelector('[role="dialog"]') || dialog();
  assert.equal(box.getAttribute('aria-modal'), 'true');
  assert.equal(box.getAttribute('aria-labelledby'), 'saved-dialog-title');
  assert.deepEqual($$('[data-saved-act="save"]').map(b => b.dataset.savedScope).sort(), ['gum', 'regression', 'special', 'topdown']);
  for (const b of $$('[data-saved-act="save"]')) assert.equal(b.classList.contains('btn-primary'), false);
  assert.equal(doc.getElementById('templates-screen'), null);
});

test('bo\'sh holat: matn va "Yangi hisob" havolasi; filtrlar chizilmaydi', async () => {
  await wipe();
  await showTab();
  const empty = $('#sv-list [data-sv-empty]');
  assert.ok(empty);
  assert.ok(empty.textContent.includes(w.i18n.t('sv_empty')));
  assert.equal($('#sv-filters').innerHTML, '');
  click(empty.querySelector('[data-sv-new]'));
  assert.deepEqual(opened, [{ new: true }]);
});

test('saqlash: dialog — fokus nom maydonida, shaxsiy ma\'lumot eslatmasi; Esc — hech narsa saqlanmaydi, fokus qaytadi; OK — yozuv', async () => {
  await wipe();
  await showTab();
  const opener = doc.getElementById('sv-search');
  opener.focus();
  current.gum = await gumDoc();
  let p = w.UCSaved.save('gum');
  await tick();
  assert.equal(dialog().hidden, false);
  const input = doc.getElementById('saved-dialog-input');
  assert.equal(doc.activeElement, input);
  assert.equal(doc.getElementById('saved-dialog-hint').textContent, w.i18n.t('sv_dlg_name_hint'));
  assert.match(w.i18n.all('sv_dlg_name_hint').uz, /shaxsiy ma'lumot/);
  assert.equal(input.maxLength, S.TITLE_MAX);
  key(input, 'Escape');
  assert.equal(await p, null);
  assert.equal(dialog().hidden, true);
  assert.equal(doc.activeElement, opener, 'fokus ochgan elementga qaytdi');
  assert.equal((await db.list(S.CALC_STORE)).length, 0);

  const rec = await saveAs('gum', current.gum, 'Zichlik');
  assert.equal(rec.title, 'Zichlik');
  assert.equal(rec.revision, 1);
  assert.equal(rec.savedBy, 'guest');
  assert.deepEqual(rec.doc, current.gum, 'hujjat — eksport bilan aynan bir xil');
  assert.equal(rows().length, 1);
  assert.equal(toasts.at(-1).type, 'success');
});

test('qayta saqlash: o\'zgarish yo\'q — versiya yaratilmaydi; o\'zgargan — yangi versiya, avvalgisi o\'zgarmaydi; "yangi ish" tanlovi', async () => {
  await wipe();
  await showTab();
  const d1 = await gumDoc();
  const r1 = await saveAs('gum', d1, 'Ish');
  assert.equal(await saveAs('gum', d1, 'Ish'), null);
  assert.equal(toasts.at(-1).m, w.i18n.t('sv_no_change'));
  assert.equal((await db.list(S.CALC_STORE)).length, 1);
  const spec2 = { ...SPEC, measurements: { ...SPEC.measurements, a: ['10.1', '10.2', '10.4'] } };
  const d2 = await buildCalcDoc({ id: 'calc-gum', createdAt: '2026-12-08T00:00:00.000Z', input: spec2, result: evaluate(spec2) });
  const r2 = await saveAs('gum', d2);
  assert.equal(r2.seriesId, r1.seriesId);
  assert.equal(r2.revision, 2);
  assert.deepEqual((await db.get(S.CALC_STORE, r1.id)).doc, d1, 'avvalgi versiya o\'zgarmagan');
  assert.equal(rows().length, 1, 'bitta ish — bitta qator');
  assert.match($('#sv-list [data-sv-versions] summary').textContent, /2/);
  assert.equal($$('#sv-list [data-sv-version]').length, 2);
  const r3 = await saveAs('gum', d2, 'Boshqa ish', 'new');
  assert.notEqual(r3.seriesId, r1.seriesId);
  assert.equal(r3.revision, 1);
  assert.equal(rows().length, 2);
});

test('ro\'yxat: har rejimdan yozuv — rejim nishoni, shablon nishoni, sana, versiyalar; natija raqamlari YO\'Q; <script> nomi escape qilinadi', async () => {
  await wipe();
  const r = evaluate(SPEC);
  await S.saveCalcRevision(db, { doc: await gumDoc({ template: { id: 'T-01', version: '0.1.0', status: 'DRAFT' } }), title: '<script>window.__xss=1</script>', role: 'guest', at: '2026-12-01T08:00:00.000Z' });
  const others = ['MULTIVARIATE', 'REGRESSION', 'TOP_DOWN', 'QUALITATIVE', 'SAMPLING', 'MICRO', 'MEDICAL'];
  let i = 2;
  for (const m of others) await S.saveCalcRevision(db, { doc: await modeDoc(m), title: 'Ish ' + m, role: 'guest', at: `2026-12-0${i++}T08:00:00.000Z` });
  await showTab();
  assert.equal(rows().length, 8);
  assert.deepEqual($$('#sv-list [data-sv-mode]').map(b => b.dataset.svMode).sort(), ['GUM', ...others].sort());
  for (const b of $$('#sv-list [data-sv-mode]')) assert.ok(b.textContent.trim() && !/^mt_/.test(b.textContent), 'rejim nomi tarjima qilingan');
  const xss = rows().find(x => x.textContent.includes('<script>'));
  assert.ok(xss, 'nom matn sifatida ko\'rinadi');
  assert.equal($('#sv-list script'), null);
  assert.equal(w.__xss, undefined);
  assert.ok(xss.querySelector('[data-sv-template]').textContent.includes('T-01'));
  // natija raqamlari ro'yxatda ko'rsatilmaydi (P16 qoidasi): y va U ning to'liq qiymatlari matnda yo'q
  const text = $('#sv-list').textContent;
  for (const v of [r.y, r.U, r.uc]) assert.equal(text.includes(String(v)), false);
  assert.equal(text.includes(String(r.y).slice(0, 6)), false);
  // har qatorda sana va "Versiyalar (1)"
  for (const row of rows()) {
    assert.match(row.querySelector('.sv-meta').textContent, /\d{2}\.\d{2}\.2026/);
    assert.ok(row.querySelector('[data-sv-versions] summary').textContent.includes('1'));
    assert.equal(row.querySelectorAll('.sv-actions > [data-sv-act="open"]').length, 1);
    assert.deepEqual([...row.querySelectorAll('.more-list [data-sv-act]')].map(b => b.dataset.svAct), ['copy', 'export', 'rename', 'delete']);
  }
  // standart saralash: o'zgartirilgan sana, yangisi yuqorida
  assert.equal(rows()[0].querySelector('[data-sv-mode]').dataset.svMode, 'MEDICAL');
});

test('qidiruv va filtrlar: ro\'yxat torayadi, soni yangilanadi; "topilmadi" holati; tozalash', async () => {
  const search = doc.getElementById('sv-search');
  search.value = 'TOP_DOWN';
  search.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(rows().length, 1);
  assert.equal($('#sv-list [data-sv-count]').dataset.svCount, '1');
  search.value = 'yo\'q-bunday-nom';
  search.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(rows().length, 0);
  assert.ok($('#sv-list [data-sv-none]'));
  click($('#sv-filters [data-sv-clear]'));
  assert.equal(search.value, '');
  assert.equal(rows().length, 8);
  const set = (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  set('[data-sv-filter="mode"]', 'REGRESSION');
  assert.deepEqual(rows().map(x => x.querySelector('[data-sv-mode]').dataset.svMode), ['REGRESSION']);
  set('[data-sv-filter="mode"]', '');
  set('[data-sv-filter="template"]', 'with');
  assert.equal(rows().length, 1);
  set('[data-sv-filter="template"]', 'without');
  assert.equal(rows().length, 7);
  set('[data-sv-filter="template"]', '');
  set('[data-sv-filter="from"]', '2026-12-03');
  set('[data-sv-filter="to"]', '2026-12-04');
  assert.equal(rows().length, 2);
  click($('#sv-filters [data-sv-clear]'));
  set('[data-sv-sort]', 'title');
  assert.ok(rows()[0].textContent.includes('<script>'), 'nom bo\'yicha: belgilar harflardan oldin');
  set('[data-sv-sort]', 'updated');
  // filtr holati manzilga / brauzer xotirasiga yozilmaydi
  assert.equal(w.location.search, '');
  assert.equal(w.location.hash, '');
});

test('ochish: har rejim — saqlangan hujjat aynan muharrirga uzatiladi; boshqa dvigatel versiyasi — izoh; saqlanmagan o\'zgarishda tasdiq', async () => {
  opened.length = 0; toasts.length = 0;
  editor.gum.data = false;
  for (const row of rows()) {
    click(row.querySelector('.sv-actions > [data-sv-act="open"]'));
    await tick();
    assert.equal(dialog().hidden, true, 'toza muharrirda tasdiq so\'ralmaydi');
  }
  assert.deepEqual(opened.map(d => d.mode).sort(), [...MODES].sort());
  for (const d of opened) assert.equal(d.format, 'uc-calc/1');
  assert.equal(toasts.filter(x => x.m === w.i18n.t('sv_engine_note')).length, 0, 'bir xil versiya — izoh yo\'q');
  assert.equal(w.UCSaved.note('gum'), null);

  // boshqa ENGINE_VERSION da saqlangan versiya: natija qayta hisoblanadi va bu yozib qo'yiladi
  const old = await S.saveCalcRevision(db, { doc: await modeDoc('REGRESSION', { id: 'calc-old', engine: '2.0.0' }), title: 'Eski dvigatel', role: 'guest' });
  await w.UCSaved.open(old.id);
  await tick();
  assert.equal(toasts.at(-1).m, w.i18n.t('sv_engine_note'));
  assert.match(w.i18n.all('sv_engine_note').uz, /Dvigatel versiyasi boshqacha — natija qayta hisoblandi/);
  const n = w.UCSaved.note('regression');
  assert.ok(n && n.long.includes('2.0.0') && n.long.includes(ENGINE_VERSION));
  const noteEl = $('[data-saved-note="regression"]');
  assert.equal(noteEl.hidden, false);
  assert.ok(noteEl.textContent.includes(w.i18n.t('sv_engine_note')));

  // saqlanmagan o'zgarish: tasdiq dialogi (fokus "Bekor qilish" da); bekor — ochilmaydi; tasdiq — ochiladi
  editor.gum.data = true; editor.gum.input.v = 42;
  opened.length = 0;
  const gumRow = rows().find(x => x.querySelector('[data-sv-mode]').dataset.svMode === 'GUM');
  const id = gumRow.querySelector('[data-sv-act="open"]').dataset.svId;
  let p = w.UCSaved.open(id);
  await tick();
  assert.equal(dialog().hidden, false);
  assert.equal(doc.getElementById('saved-dialog-title').textContent, w.i18n.t('sv_dlg_open_title'));
  assert.equal(doc.activeElement, doc.getElementById('saved-dialog-cancel'));
  key(doc.activeElement, 'Escape');
  assert.equal(await p, false);
  assert.equal(opened.length, 0);
  p = w.UCSaved.open(id);
  await tick();
  click(doc.getElementById('saved-dialog-ok'));
  assert.equal(await p, true);
  assert.equal(opened.length, 1);
  assert.equal(w.UCSaved.dirty('gum'), false, 'ochilgandan keyin holat saqlangan versiya bilan bog\'langan');
  editor.gum.data = false;
});

test('nusxa (yangi ish), eksport (aynan saqlangan hujjat), nomlash (versiya yaratmaydi; audit), o\'chirish (tasdiq; audit mazmunsiz)', async () => {
  await wipe();
  const d = await gumDoc();
  const rec = await S.saveCalcRevision(db, { doc: d, title: 'Asl', role: 'guest' });
  await showTab();
  click($('#sv-list [data-sv-act="copy"]'));
  await tick(12);
  const all = await db.list(S.CALC_STORE);
  assert.equal(all.length, 2);
  const cp = all.find(x => x.id !== rec.id);
  assert.notEqual(cp.seriesId, rec.seriesId);
  assert.deepEqual(cp.doc.input, d.input);
  assert.equal(rows().length, 2);

  click(rows().find(x => x.dataset.svRow === rec.seriesId).querySelector('[data-sv-act="export"]'));
  await tick();
  assert.deepEqual(downloads, [d]);

  // nomlash
  const p = w.UCSaved.rename(rec.seriesId);
  await tick();
  assert.equal(doc.getElementById('saved-dialog-input').value, 'Asl');
  doc.getElementById('saved-dialog-input').value = 'Yangi nom';
  key(doc.getElementById('saved-dialog-input'), 'Enter');
  assert.equal(await p, true);
  const after = await db.get(S.CALC_STORE, rec.id);
  assert.equal(after.title, 'Yangi nom');
  assert.equal(after.revision, 1);
  assert.deepEqual(after.doc, d);
  assert.equal((await db.list(S.CALC_STORE)).length, 2, 'nomlash versiya yaratmaydi');
  let audit = await db.listAudit();
  assert.ok(audit.some(a => a.action === 'rename' && a.actor === 'guest'));

  // o'chirish: tasdiq dialogi — xavfli tugma, fokus "Bekor qilish" da
  const del = w.UCSaved.remove(rec.seriesId);
  await tick();
  assert.equal(dialog().hidden, false);
  assert.ok(doc.getElementById('saved-dialog-ok').classList.contains('btn-danger'));
  assert.equal(doc.activeElement, doc.getElementById('saved-dialog-cancel'));
  assert.ok($('#saved-dialog-body').textContent.includes('Yangi nom'));
  click(doc.getElementById('saved-dialog-ok'));
  assert.equal(await del, true);
  assert.equal(await db.get(S.CALC_STORE, rec.id), undefined);
  audit = await db.listAudit();
  const entry = audit.filter(a => a.action === 'delete').at(-1);
  assert.equal(entry.actor, 'guest');
  assert.ok(entry.at || entry.ts || entry.time, 'vaqt');
  assert.equal(JSON.stringify(entry).includes('10.1'), false, 'audit yozuvida mazmun (kuzatuvlar) yo\'q');
  assert.equal(rows().length, 1);
});

test('versiyani alohida o\'chirish: faqat o\'sha versiya; ish qoladi', async () => {
  await wipe();
  const r1 = await S.saveCalcRevision(db, { doc: await gumDoc(), title: 'Ish', role: 'guest' });
  const r2 = await S.saveCalcRevision(db, { doc: await gumDoc({ id: 'calc-x' }), seriesId: r1.seriesId, role: 'guest' });
  await showTab();
  const btn = $(`#sv-list [data-sv-version="${r1.id}"] [data-sv-rev]`);
  click(btn);
  await tick();
  assert.equal(dialog().hidden, false);
  click(doc.getElementById('saved-dialog-ok'));
  await tick(12);
  assert.equal(await db.get(S.CALC_STORE, r1.id), undefined);
  assert.ok(await db.get(S.CALC_STORE, r2.id));
  assert.equal(rows().length, 1);
});

test('import: hisob fayli yangi ish sifatida saqlanadi; qayta hisob natijasi — nishon; buzilgan fayl — xato, yozuv yo\'q', async () => {
  await wipe();
  await showTab();
  const { serializeCalcDoc } = require('../../src/io/calc-json.js');
  const d = await gumDoc();
  const rec = await w.UCSaved.importText(serializeCalcDoc(d));
  assert.equal(rec.check, 'identical');
  assert.deepEqual(rec.doc, d);
  assert.equal(rec.revision, 1);
  const badge = $('#sv-list [data-sv-check]');
  assert.equal(badge.dataset.svCheck, 'identical');
  assert.equal(badge.textContent, w.i18n.t('sv_check_identical'));
  const again = await w.UCSaved.importText(serializeCalcDoc(d));
  assert.notEqual(again.seriesId, rec.seriesId, 'har import — yangi ish');
  assert.equal(await w.UCSaved.importText('{"format":"uc-calc/1"'), null);
  assert.equal(toasts.at(-1).type, 'error');
  assert.equal((await db.list(S.CALC_STORE)).length, 2);
});

test('xato jimgina yutilmaydi: ombor ishlamasa — saqlashda xato bildirishnomasi, ro\'yxatda xato matni', async () => {
  await wipe();
  current.gum = await gumDoc();
  w.__failStore(true);
  try {
    assert.equal(await w.UCSaved.save('gum'), null);
    assert.deepEqual(toasts.at(-1), { m: w.i18n.t('sv_save_failed'), type: 'error' });
    await showTab();
    assert.ok($('#sv-list [data-sv-error]'));
    assert.equal($('#sv-list [data-sv-error]').textContent, w.i18n.t('sv_load_failed'));
  } finally { w.__failStore(false); }
  await showTab();
  assert.ok($('#sv-list [data-sv-empty]'));
  // natija yo'q — saqlab bo'lmaydi
  current.gum = null;
  assert.equal(await w.UCSaved.save('gum'), null);
  assert.equal(toasts.at(-1).m, w.i18n.t('sv_need_result'));
});

test('sahifalash: 100 tadan ko\'p ish — "Yana ko\'rsatish"; matnlar uch tilda; ekran matnida texnik so\'z yo\'q', async () => {
  await wipe();
  const d = await modeDoc('TOP_DOWN');
  for (let i = 0; i < 130; i++) await S.saveCalcRevision(db, { doc: d, title: 'Ish ' + i, role: 'guest', at: new Date(Date.UTC(2026, 10, 1, 0, i)).toISOString() });
  await showTab();
  assert.equal(rows().length, 100);
  assert.equal($('#sv-list [data-sv-count]').dataset.svCount, '130');
  click($('#sv-list [data-sv-more]'));
  assert.equal(rows().length, 130);
  assert.equal($('#sv-list [data-sv-more]'), null);
  const dict = w.i18n;
  const keys = [...read('src/js/i18n-saved.js').matchAll(/^\s*(sv_\w+):/gm)].map(m => m[1]);
  assert.ok(keys.length > 50);
  for (const k of new Set(keys)) {
    const all = dict.all(k);
    for (const lang of ['uz', 'ru', 'en']) {
      assert.ok(all[lang] && all[lang] !== k, `${lang}: ${k}`);
      assert.equal(/IndexedDB|localStorage|sessionStorage|ENGINE_VERSION|lokal rejim/i.test(all[lang]), false, `${lang}: ${k}`);
    }
  }
});
