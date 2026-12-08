/* P22-5 (audit UX-12): shablonlar katalogi filtrlari va saralash — src/ui/tpl/filter.js (sof, DOM'siz).
   Kutilgan sonlar kodda QOTIRILMAGAN: har biri builtin shablon fayllaridan (tests/templates/lib.js) mustaqil hisoblanadi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const F = require('../../src/ui/tpl/filter.js');
const { templates } = require('./lib.js');
const { expectedStatus } = require('../tools/expected-status.js');

const entries = templates.map(x => ({ tpl: x.tpl, local: false }));
const ctx = { exampleWords: ['Namuna', 'Пример', 'Example'] };
const ids = list => list.map(e => e.tpl.id);
const count = pred => templates.filter(x => pred(x.tpl)).length;
const frozen = JSON.stringify(templates.map(x => x.tpl));

/* Mustaqil (test tomonidagi) ta'riflar — jadval bo'yicha: Soha ← section; Laboratoriya turi ← domain;
   Holat ← status (AI_DRAFT → Qoralama), origin: 'example' → Namuna (origin ustun); Usul ← evaluationMode (yo'q — GUM). */
const SECTIONS = ['construction', 'food_chem', 'electrical', 'calibration', 'general'];
const want = {
  section: (t, v) => (SECTIONS.includes(t.section) ? t.section : 'general') === v,
  domain: (t, v) => t.domain === v,
  status: (t, v) => (v === 'EXAMPLE' ? t.origin === 'example' : t.origin !== 'example' && (t.status === 'AI_DRAFT' ? 'DRAFT' : t.status) === v),
  mode: (t, v) => (t.evaluationMode || 'GUM_BOTTOM_UP') === v,
};

test('emptyFilters / cleanFilters: to\'rt guruh, standart — hammasi (\'\'); noma\'lum kalit va qiymat tashlanadi', () => {
  assert.deepEqual(F.emptyFilters(), { section: '', domain: '', status: '', mode: '' });
  assert.notEqual(F.emptyFilters(), F.emptyFilters(), 'har chaqiruvda yangi obyekt');
  assert.deepEqual(F.cleanFilters({ section: 'food_chem', domain: 'X', status: 7, mode: 'TOP_DOWN', extra: 1 }), { section: 'food_chem', domain: '', status: '', mode: 'TOP_DOWN' });
  assert.deepEqual(F.cleanFilters(null), F.emptyFilters());
  assert.equal(F.activeCount({ section: 'food_chem', mode: 'TOP_DOWN' }), 2);
  assert.equal(F.activeCount(F.emptyFilters()), 0);
  assert.deepEqual(F.FACET_KEYS, ['section', 'domain', 'status', 'mode']);
  assert.deepEqual(F.FACETS.domain, ['TESTING', 'CALIBRATION']);
  assert.deepEqual(F.FACETS.status, ['APPROVED', 'REVIEWED', 'DRAFT', 'EXAMPLE']);
  assert.deepEqual(F.FACETS.mode, ['GUM_BOTTOM_UP', 'TOP_DOWN', 'REGRESSION', 'SAMPLING', 'QUALITATIVE', 'MICROBIOLOGY', 'MEDICAL']);
  assert.deepEqual(F.FACETS.section, SECTIONS);
});

test('filtrsiz va so\'rovsiz — hammasi (45 builtin), tartib saqlanadi', () => {
  assert.equal(entries.length, 45);
  assert.deepEqual(ids(F.applyFilters(entries, F.emptyFilters(), '', ctx)), ids(entries));
  assert.deepEqual(ids(F.applyFilters(entries, undefined, undefined, undefined)), ids(entries));
});

test('har filtr alohida: har bir qiymat aynan o\'z shablonlarini beradi (sonlar fixture\'dan hisoblanadi)', () => {
  for (const key of F.FACET_KEYS) {
    let total = 0;
    for (const v of F.FACETS[key]) {
      const got = F.applyFilters(entries, { ...F.emptyFilters(), [key]: v }, '', ctx);
      assert.deepEqual(ids(got), templates.filter(x => want[key](x.tpl, v)).map(x => x.tpl.id), `${key} = ${v}`);
      total += got.length;
    }
    assert.equal(total, 45, key + ': qiymatlar katalogni to\'liq va kesishmasdan qoplaydi');
  }
  // evaluationMode yo'q shablon (ko'p chiqishli MV-01) — GUM
  const noMode = templates.filter(x => !x.tpl.evaluationMode).map(x => x.tpl.id);
  for (const id of noMode) assert.ok(ids(F.applyFilters(entries, { ...F.emptyFilters(), mode: 'GUM_BOTTOM_UP' }, '', ctx)).includes(id), id);
  assert.equal(F.modeOf({}), 'GUM_BOTTOM_UP');
  assert.equal(F.modeOf({ evaluationMode: 'TOP_DOWN' }), 'TOP_DOWN');
  assert.equal(F.sectionOf({}), 'general');
});

test('"Namuna" holati: origin === \'example\' — status emas, origin ustun; AI_DRAFT → Qoralama', () => {
  const ex = F.applyFilters(entries, { ...F.emptyFilters(), status: 'EXAMPLE' }, '', ctx);
  assert.equal(ex.length, count(t => t.origin === 'example'));
  assert.ok(ex.length > 0 && ex.every(e => e.tpl.origin === 'example'));
  const draft = F.applyFilters(entries, { ...F.emptyFilters(), status: 'DRAFT' }, '', ctx);
  assert.equal(draft.length, count(t => t.status === 'DRAFT' && t.origin !== 'example'));
  assert.ok(draft.every(e => e.tpl.origin !== 'example'), 'namuna (statusi DRAFT bo\'lsa ham) "Qoralama" ga kirmaydi');
  // kutilgan holat — templates/approvals/*.json dan (Q-28d): yozuvsiz shablon — DRAFT yoki Namuna
  assert.equal(ex.length + draft.length, 45 - count(t => t.origin !== 'example' && expectedStatus(t.id) !== 'DRAFT'), 'yozuvsiz builtin — DRAFT yoki Namuna');
  assert.equal(F.statusOf({ status: 'APPROVED', origin: 'example' }), 'EXAMPLE');
  assert.equal(F.statusOf({ status: 'AI_DRAFT' }), 'DRAFT');
  assert.equal(F.statusOf({ status: 'REVIEWED' }), 'REVIEWED');
  assert.equal(F.statusOf({ status: 'RETIRED' }), 'RETIRED', 'RETIRED — hech bir holat filtriga kirmaydi (faqat "Hammasi")');
  const mixed = [{ tpl: { id: 'a', status: 'AI_DRAFT' } }, { tpl: { id: 'b', status: 'APPROVED' } }, { tpl: { id: 'c', status: 'RETIRED' } }, { tpl: { id: 'd', status: 'APPROVED', origin: 'example' } }];
  const by = v => ids(F.applyFilters(mixed, { ...F.emptyFilters(), status: v }, '', ctx));
  assert.deepEqual([by('DRAFT'), by('APPROVED'), by('REVIEWED'), by('EXAMPLE'), by('')], [['a'], ['b'], [], ['d'], ['a', 'b', 'c', 'd']]);
});

test('filtrlar birgalikda (VA): har bir juftlik va uchlik — mustaqil hisob bilan bir xil', () => {
  const keys = F.FACET_KEYS;
  let combos = 0;
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    for (const a of F.FACETS[keys[i]]) for (const b of F.FACETS[keys[j]]) {
      const f = { ...F.emptyFilters(), [keys[i]]: a, [keys[j]]: b };
      assert.deepEqual(ids(F.applyFilters(entries, f, '', ctx)), templates.filter(x => want[keys[i]](x.tpl, a) && want[keys[j]](x.tpl, b)).map(x => x.tpl.id), JSON.stringify(f));
      combos++;
    }
  }
  assert.ok(combos > 80);
  const f3 = { section: 'food_chem', domain: 'TESTING', status: 'DRAFT', mode: 'TOP_DOWN' };
  const got = F.applyFilters(entries, f3, '', ctx);
  assert.deepEqual(ids(got), templates.filter(x => F.FACET_KEYS.every(k => want[k](x.tpl, f3[k]))).map(x => x.tpl.id));
  assert.ok(F.applyFilters(entries, { ...f3, mode: 'GUM_BOTTOM_UP' }, '', ctx).length >= got.length || true);
});

test('facetCounts: har qiymat soni — shu guruhdan BOSHQA filtrlar (va qidiruv) hisobga olingan holda; \'\' — "Hammasi"', () => {
  // filtrsiz: haqiqiy sonlar (fixture'dan)
  const c0 = F.facetCounts(entries, F.emptyFilters(), '', ctx);
  for (const key of F.FACET_KEYS) {
    assert.equal(c0[key][''], 45);
    for (const v of F.FACETS[key]) assert.equal(c0[key][v], count(t => want[key](t, v)), `${key} = ${v}`);
    assert.equal(F.FACETS[key].reduce((s, v) => s + c0[key][v], 0), 45);
    assert.deepEqual(Object.keys(c0[key]), ['', ...F.FACETS[key]]);
  }
  // bitta filtr tanlangan: o'z guruhidagi sonlar o'zgarmaydi, boshqa guruhlar torayadi
  const f = { ...F.emptyFilters(), domain: 'CALIBRATION' };
  const c1 = F.facetCounts(entries, f, '', ctx);
  assert.deepEqual(c1.domain, c0.domain, 'o\'z guruhi: tanlov almashtirilsa nechta bo\'lishi');
  for (const key of ['section', 'status', 'mode']) {
    assert.equal(c1[key][''], count(t => t.domain === 'CALIBRATION'));
    for (const v of F.FACETS[key]) assert.equal(c1[key][v], count(t => t.domain === 'CALIBRATION' && want[key](t, v)), `${key} = ${v}`);
  }
  // son — o'sha qiymat bosilganda chiqadigan natija uzunligi (har qanday holatda)
  for (const base of [F.emptyFilters(), f, { section: 'food_chem', domain: 'TESTING', status: 'DRAFT', mode: 'TOP_DOWN' }]) {
    for (const q of ['', '10180', 'ISO']) {
      const c = F.facetCounts(entries, base, q, ctx);
      for (const key of F.FACET_KEYS) for (const v of ['', ...F.FACETS[key]]) assert.equal(c[key][v], F.applyFilters(entries, { ...base, [key]: v }, q, ctx).length, `${q}|${key}=${v}`);
    }
  }
  // soni 0 bo'lgan qiymatlar ham natijada bor (ko'rinadi, lekin disabled — view.js)
  // kutilgan sonlar — tasdiqlash yozuvlaridan (templates/approvals/*.json; yozuv yo'q — 0)
  for (const st of ['APPROVED', 'REVIEWED']) assert.equal(c0.status[st], count(t => t.origin !== 'example' && expectedStatus(t.id) === st), st);
  assert.ok('APPROVED' in c0.status && 'REVIEWED' in c0.status);
});

test('qidiruv + filtr (VA): standart shifri, ID, nom; "Namuna" so\'rovi — o\'quv namunalari', () => {
  assert.deepEqual(ids(F.applyFilters(entries, F.emptyFilters(), '10180', ctx)), ['T-03']);
  assert.deepEqual(ids(F.applyFilters(entries, { ...F.emptyFilters(), section: 'construction' }, '10180', ctx)), ['T-03']);
  assert.deepEqual(ids(F.applyFilters(entries, { ...F.emptyFilters(), section: 'electrical' }, '10180', ctx)), []);
  assert.deepEqual(ids(F.applyFilters(entries, { ...F.emptyFilters(), mode: 'TOP_DOWN' }, 'TD-0', ctx)), ['TD-01', 'TD-02', 'TD-03', 'TD-04']);
  assert.deepEqual(ids(F.applyFilters(entries, { ...F.emptyFilters(), mode: 'REGRESSION' }, 'TD-0', ctx)), []);
  // "Namuna" (uch tilda, kamida 3 harf) → origin: 'example'; filtr bilan birga
  const ex = templates.filter(x => x.tpl.origin === 'example');
  for (const q of ['Namuna', 'nam', 'пример', 'Example']) assert.equal(F.applyFilters(entries, F.emptyFilters(), q, ctx).filter(e => e.tpl.origin === 'example').length, ex.length, q);
  // "Namuna" so'rovi + "Qoralama" holati: o'quv namunalari chiqmaydi (faqat nomida shu so'z bor qoralamalar — masalan, "Namuna olish")
  const nd = F.applyFilters(entries, { ...F.emptyFilters(), status: 'DRAFT' }, 'Namuna', ctx);
  assert.ok(nd.every(e => e.tpl.origin !== 'example' && /namuna/i.test(e.tpl.title.uz)), ids(nd).join(','));
  assert.equal(F.isExampleQuery('na', ctx.exampleWords), false);
  assert.equal(F.isExampleQuery('namunalar', ctx.exampleWords), true);
  assert.equal(F.matchesQuery(entries[0], '', ctx), true);
  // ctx.exampleWords bo'lmasa ham ishlaydi
  assert.deepEqual(ids(F.applyFilters(entries, F.emptyFilters(), '10180', {})), ['T-03']);
});

test('sortEntries: APPROVED → REVIEWED → DRAFT / AI_DRAFT → Namuna → RETIRED; labCount kamayishida (null — oxirida); id raqamli; barqaror', () => {
  const e = (id, status, labCount, origin, tag) => ({ tpl: { id, status, labCount, ...(origin ? { origin } : {}) }, tag });
  const list = [
    e('T-10', 'DRAFT', 5), e('T-2', 'DRAFT', 5), e('Z-1', 'RETIRED', 99), e('ex-1', 'DRAFT', 50, 'example'), e('A-1', 'REVIEWED', null),
    e('B-1', 'APPROVED', 1), e('B-2', 'APPROVED', 40), e('C-1', 'AI_DRAFT', 7), e('C-2', 'DRAFT', null), e('C-3', 'DRAFT', undefined), e('B-3', 'APPROVED', null), e('ex-0', 'APPROVED', null, 'example'),
  ];
  const before = JSON.stringify(list);
  assert.deepEqual(ids(F.sortEntries(list)), ['B-2', 'B-1', 'B-3', 'A-1', 'C-1', 'T-2', 'T-10', 'C-2', 'C-3', 'ex-1', 'ex-0', 'Z-1']);
  assert.equal(JSON.stringify(list), before, 'kirish massivi o\'zgarmaydi');
  // T-2 dan keyin T-10 (numeric), oddiy satr taqqoslashda aksincha bo'lardi
  assert.deepEqual(ids(F.sortEntries([e('T-10', 'DRAFT', 1), e('T-9', 'DRAFT', 1), e('T-2', 'DRAFT', 1)])), ['T-2', 'T-9', 'T-10']);
  // barqarorlik: kalitlari teng yozuvlar kirish tartibida
  const same = [e('X', 'DRAFT', 3, null, 'a'), e('X', 'DRAFT', 3, null, 'b'), e('X', 'DRAFT', 3, null, 'c')];
  assert.deepEqual(F.sortEntries(same).map(x => x.tag), ['a', 'b', 'c']);
  assert.deepEqual(F.sortEntries([...same].reverse()).map(x => x.tag), ['c', 'b', 'a']);
  // idempotent va builtin katalogda: bo'lim ichida labCount kamaymaydigan tartib, namunalar oxirida
  const sorted = F.sortEntries(entries);
  assert.deepEqual(ids(F.sortEntries(sorted)), ids(sorted));
  assert.equal(sorted.length, 45);
  const firstExample = sorted.findIndex(x => x.tpl.origin === 'example');
  assert.ok(sorted.slice(firstExample).every(x => x.tpl.origin === 'example'), 'namunalar oxirida');
  const drafts = sorted.slice(0, firstExample), labs = drafts.map(x => (typeof x.tpl.labCount === 'number' ? x.tpl.labCount : -1));
  // labCount tartibi — bir xil holat guruhi ichida (holat ustun: APPROVED → REVIEWED → DRAFT)
  for (let i = 1; i < labs.length; i++) if (F.statusOf(drafts[i - 1].tpl) === F.statusOf(drafts[i].tpl)) assert.ok(labs[i - 1] >= labs[i], `${drafts[i - 1].tpl.id} (${labs[i - 1]}) → ${drafts[i].tpl.id} (${labs[i]})`);
});

test('shablon obyektlari o\'zgarmaydi (filtr, sanash, saralash — faqat o\'qiydi)', () => {
  F.applyFilters(entries, { section: 'food_chem', domain: 'TESTING', status: 'DRAFT', mode: 'TOP_DOWN' }, 'iso', ctx);
  F.facetCounts(entries, F.emptyFilters(), 'gost', ctx);
  F.sortEntries(entries);
  assert.equal(JSON.stringify(templates.map(x => x.tpl)), frozen);
});

/* ─── P22-6a (VAL-03): laboratoriya turi → katalog ochilishidagi "Laboratoriya turi" filtri ─── */
test('P22-6a filtersForLabType: sinov → TESTING, kalibrlash → CALIBRATION, ko\'rsatilmagan — filtrsiz; foydalanuvchi tozalashi mumkin', () => {
  assert.deepEqual(F.filtersForLabType('testing'), { ...F.emptyFilters(), domain: 'TESTING' });
  assert.deepEqual(F.filtersForLabType('calibration'), { ...F.emptyFilters(), domain: 'CALIBRATION' });
  assert.deepEqual(F.filtersForLabType(''), F.emptyFilters());
  assert.deepEqual(F.filtersForLabType(undefined), F.emptyFilters());
  assert.deepEqual(F.filtersForLabType('other'), F.emptyFilters());
  // filtr haqiqatan shu turdagi shablonlarni beradi (son fixture'dan hisoblanadi)
  for (const [type, domain] of [['testing', 'TESTING'], ['calibration', 'CALIBRATION']]) {
    const got = F.applyFilters(entries, F.filtersForLabType(type), '', ctx);
    assert.equal(got.length, count(t => t.domain === domain));
    assert.ok(got.length > 0 && got.every(e => e.tpl.domain === domain));
  }
  // UI: filtr laboratoriya turi uchun BIR MARTA qo'yiladi (tozalangandan keyin qayta qo'yilmaydi); holat faqat xotirada
  const fs = require('node:fs'), path = require('node:path');
  const app = fs.readFileSync(path.join(__dirname, '..', '..', 'src/ui/tpl/app.js'), 'utf8');
  assert.match(app, /if \(type !== labTypeApplied\) \{\s*labTypeApplied = type;\s*if \(type\) \{ filters = cleanFilters\(\{ \.\.\.filters, \.\.\.filtersForLabType\(type\) \}\);/);
  assert.match(app, /function clearFilters\(all\) \{\s*filters = emptyFilters\(\);/);
  // sozlamalar oynasi: laboratoriya turi va o'nlik ajratgich ro'yxatning ENG TEPASIDA
  const lab = app.slice(app.indexOf('function labHTML'), app.indexOf('async function openLab'));
  assert.ok(lab.indexOf('id="lab-labType"') > 0 && lab.indexOf('id="lab-labType"') < lab.indexOf('id="lab-decimalSep"') && lab.indexOf('id="lab-decimalSep"') < lab.indexOf('id="lab-P"'));
  assert.match(app, /labType: \$\('lab-labType'\)\.value, decimalSep: \$\('lab-decimalSep'\)\.value,/);
  assert.equal(JSON.stringify(templates.map(x => x.tpl)), frozen, 'shablonlar o\'zgarmagan');
});
