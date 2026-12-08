/* P22-7 (audit AI-02): "O'xshash shablonlardan manba taklifi" — DETERMINISTIK, AI'siz (src/ui/sources/).
   Tekshiriladi: o'xshashlik qoidasi (bir xil evaluationMode + kamida bitta umumiy kirish — belgi va birlik), tartib
   (APPROVED → REVIEWED → builtin DRAFT), AI_DRAFT / foydalanuvchi DRAFT / RETIRED chiqarilishi, MPE / `specification` + "kalibrlanayotgan
   asbob" qoidasi (egasi qarori R-28 (1) c), taklifda SON MAYDONI yo'qligi va qo'shilgan manbada `halfWidth: ''`. Hisob yo'q. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const S = require('../../src/ui/sources/suggest.js');
const V = require('../../src/ui/sources/view.js');
const E = require('../../src/engine/index.js');
const { escHtml } = require('../../src/ui/escape.js');
const { looksLikeMpe, isMpeFlagged, UUT_NONE } = require('../../src/templates/mpe.js');
const { expectedStatus } = require('../tools/expected-status.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const TR = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' }).window.eval(I18N_FILES.map(read).join('\n;\n') + '\n;TRANSLATIONS');
const ctx = (lang = 'uz') => ({ t: k => TR[lang][k] ?? k, esc: escHtml });
const n3 = s => ({ uz: s, ru: s + ' (ru)', en: s + ' (en)' });

/** Sinov shabloni: sonlar ATAYLAB bor (halfWidth, k, certificateU) — taklifga o'tmasligi kerak. */
const tpl = (id, status, o = {}) => ({
  schemaVersion: 'uc-template/1', id, version: '1.0.0', status, evaluationMode: o.mode || 'GUM_BOTTOM_UP',
  inputs: o.inputs || [{ symbol: 't', unit: '°C' }, { symbol: 'ts', unit: '°C' }],
  typeBSources: o.sources || [
    { id: 's1', input: 'ts', name: n3('Etalon sertifikati ' + id), kind: 'certificate', distribution: 'normal', halfWidth: 0.0271828, k: 2, certificateU: 0.0314159 },
    { id: 's2', input: 't', name: n3('O\'qish diskretligi ' + id), kind: 'resolution', distribution: 'resol', halfWidth: 0.0577215 },
  ],
});
const entry = (t, builtin) => ({ template: t, builtin });
const state = (o = {}) => ({ params: ['t', 'ts'], units: {}, typeB: [], measurements: {}, model: { formula: 'E = t - ts' }, settings: {}, ...o });
const ids = list => list.map(x => x.fromTemplate.id);
function leaves(v, out = []) { if (Array.isArray(v)) v.forEach(x => leaves(x, out)); else if (v && typeof v === 'object') Object.values(v).forEach(x => leaves(x, out)); else out.push(v); return out; }

test('o\'xshashlik: bir xil evaluationMode va kamida bitta umumiy kirish (belgi va birlik); faqat umumiy kirishlar manbalari', () => {
  const list = [
    entry(tpl('A', 'APPROVED'), false),
    entry(tpl('TD', 'APPROVED', { mode: 'TOP_DOWN' }), false),                                 // boshqa rejim
    entry(tpl('X', 'APPROVED', { inputs: [{ symbol: 'm', unit: 'g' }], sources: [{ id: 's1', input: 'm', name: n3('Tarozi'), kind: 'certificate', distribution: 'normal' }] }), false),   // umumiy kirish yo'q
    entry(tpl('P', 'APPROVED', { inputs: [{ symbol: 't', unit: '°C' }, { symbol: 'V', unit: 'ml' }], sources: [{ id: 's1', input: 't', name: n3('Vanna barqarorligi'), kind: 'environment', distribution: 'rect' }, { id: 's2', input: 'V', name: n3('Kolba'), kind: 'specification', distribution: 'rect' }] }), false),
  ];
  const r = S.suggestSources(state(), list, { lang: 'uz', uutInput: UUT_NONE });
  assert.deepEqual(r.map(x => [x.fromTemplate.id, x.input, x.name]), [['A', 'ts', 'Etalon sertifikati A'], ['A', 't', 'O\'qish diskretligi A'], ['P', 't', 'Vanna barqarorligi']]);   // V — hisobda yo'q kirish
  // Birlik qoidasi (egasi qarori 2026-12-01): ikkala tomonda birlik bo'lsa — aniq mos kelishi shart (bo'shliqlar normallashtirilgan);
  // biri yo'q bo'lsa — belgi bo'yicha moslanadi va taklif "birlik tekshirilmagan" belgisi bilan (unitUnchecked)
  assert.ok(r.every(x => x.unitUnchecked === true), 'hisobda birlik yo\'q — hammasi tekshirilmagan');
  assert.deepEqual(ids(S.suggestSources(state({ units: { t: 'K', ts: 'K' } }), list, { uutInput: UUT_NONE })), []);
  const both = S.suggestSources(state({ units: { t: '°C', ts: ' °C ' } }), list, { uutInput: UUT_NONE });
  assert.deepEqual([[...new Set(ids(both))], both.some(x => x.unitUnchecked)], [['A', 'P'], false]);               // ikkala birlik mos — belgi yo'q
  const mixed = S.suggestSources(state({ units: { t: '°C' } }), list, { uutInput: UUT_NONE });
  assert.deepEqual(mixed.map(x => [x.fromTemplate.id, x.input, !!x.unitUnchecked]), [['A', 'ts', true], ['A', 't', false], ['P', 't', false]]);
  assert.deepEqual(S.suggestSources(state({ units: { t: 'K', ts: '°C' } }), list, { uutInput: UUT_NONE }).map(x => [x.fromTemplate.id, x.input]), [['A', 'ts']]);   // faqat mos kelgan kirish
  // shablonda birlik yo'q, hisobda bor — belgi bo'yicha, "tekshirilmagan"
  const noUnitTpl = [entry(tpl('N', 'APPROVED', { inputs: [{ symbol: 't' }, { symbol: 'ts', unit: '' }] }), false)];
  assert.ok(S.suggestSources(state({ units: { t: '°C', ts: '°C' } }), noUnitTpl, { uutInput: UUT_NONE }).every(x => x.unitUnchecked === true));
  // bo'shliqlar normallashtiriladi; konversiya qilinmaydi (mm ≠ m)
  const sp = [entry(tpl('S', 'APPROVED', { inputs: [{ symbol: 't', unit: 'kg / m^3' }], sources: [{ id: 's1', input: 't', name: n3('Manba'), kind: 'other', distribution: 'rect' }] }), false)];
  assert.deepEqual(S.suggestSources(state({ units: { t: 'kg/m^3' } }), sp, { uutInput: UUT_NONE }).map(x => !!x.unitUnchecked), [false]);
  assert.deepEqual(S.suggestSources(state({ units: { t: 'g/m^3' } }), sp, { uutInput: UUT_NONE }), []);
  assert.deepEqual(['m / s', ' m/s ', '', undefined].map(S.normUnit), ['m/s', 'm/s', '', '']);
  // oynada belgi ko'rinadi
  const fr = JSDOM.fragment(V.suggestHTML({ items: mixed, inputs: S.stateInputs(state()), uut: UUT_NONE, added: [] }, ctx()));
  assert.deepEqual([...fr.querySelectorAll('[data-ss-item]')].map(tr => (tr.querySelector('[data-ss-unit]') || {}).textContent), ['birlik tekshirilmagan', undefined, undefined]);
  for (const lang of ['uz', 'ru', 'en']) assert.ok(TR[lang].ss_unit_unchecked);
  // hisobdagi birlik — Ma'lumotlar qadamidagi maydondan (state.units)
  assert.match(read('src/js/table.js'), /data-unit-param=/);
  // rejim: standart — GUM; boshqa rejim so'ralsa — o'sha rejim shablonlari
  assert.deepEqual([...new Set(ids(S.suggestSources(state(), list, { evaluationMode: 'TOP_DOWN', uutInput: UUT_NONE })))], ['TD']);
  assert.deepEqual(S.suggestSources(state({ params: [] }), list), []);
  assert.deepEqual(S.suggestSources(null, null), []);
  // til: nom tanlangan tilda; noma'lum til — en
  assert.equal(S.suggestSources(state(), list, { lang: 'ru', uutInput: UUT_NONE })[0].name, 'Etalon sertifikati A (ru)');
  assert.equal(S.suggestSources(state(), list, { lang: 'de', uutInput: UUT_NONE })[0].name, 'Etalon sertifikati A (en)');
});

test('tartib: APPROVED → REVIEWED → builtin DRAFT; AI_DRAFT, foydalanuvchi DRAFT, RETIRED va joriy hisobning o\'z shabloni qatnashmaydi', () => {
  const list = [
    entry(tpl('B-DRAFT', 'DRAFT'), true), entry(tpl('U-DRAFT', 'DRAFT'), false), entry(tpl('AI-1', 'AI_DRAFT'), false), entry(tpl('AI-2', 'AI_DRAFT'), true),
    entry(tpl('R-1', 'REVIEWED'), false), entry(tpl('OLD', 'RETIRED'), false), entry(tpl('A-2', 'APPROVED'), true), entry(tpl('A-1', 'APPROVED'), false), entry(tpl('OWN', 'APPROVED'), false),
  ];
  const r = S.suggestSources(state({ template: { id: 'OWN', version: '1.0.0' } }), list, { uutInput: UUT_NONE });
  assert.deepEqual([...new Set(ids(r))], ['A-2', 'A-1', 'R-1', 'B-DRAFT']);                   // daraja ichida — ro'yxatdagi tartib
  assert.deepEqual([...new Set(r.map(x => x.fromTemplate.status))], ['APPROVED', 'REVIEWED', 'DRAFT']);
  assert.deepEqual([S.templateRank({ status: 'APPROVED' }, false), S.templateRank({ status: 'REVIEWED' }, true), S.templateRank({ status: 'DRAFT' }, true), S.templateRank({ status: 'DRAFT' }, false),
    S.templateRank({ status: 'AI_DRAFT' }, true), S.templateRank({ status: 'RETIRED' }, false), S.templateRank(null, true)], [0, 1, 2, -1, -1, -1, -1]);
  // "qoralama shablondan" belgisi — faqat DRAFT uchun
  const f = JSDOM.fragment(V.suggestHTML({ items: r, inputs: S.stateInputs(state()), uut: UUT_NONE, added: [] }, ctx()));
  assert.deepEqual([...f.querySelectorAll('[data-ss-item]')].map(tr => !!tr.querySelector('[data-ss-draft]')), r.map(x => x.fromTemplate.status === 'DRAFT'));
  assert.ok(f.querySelector('[data-ss-draft]').textContent.includes('qoralama shablondan'));
});

test('takror va mavjud manbalar: bir xil (kirish, nom) bir marta; hisobda bor manba (istalgan tildagi nomi bilan) taklif qilinmaydi', () => {
  const same = { id: 's1', input: 'ts', name: n3('Etalon sertifikati'), kind: 'certificate', distribution: 'normal' };
  const list = [entry(tpl('A', 'APPROVED', { sources: [same] }), false), entry(tpl('B', 'DRAFT', { sources: [same, { id: 's2', input: 'ts', name: n3('Etalon dreyfi'), kind: 'drift', distribution: 'rect' }] }), true)];
  assert.deepEqual(S.suggestSources(state(), list, { lang: 'uz' }).map(x => [x.fromTemplate.id, x.name]), [['A', 'Etalon sertifikati'], ['B', 'Etalon dreyfi']]);
  const have = state({ typeB: [{ name: 'etalon sertifikati (RU)', param: 'ts', halfWidth: 0.02, distribution: 'normal' }] });
  assert.deepEqual(S.suggestSources(have, list, { lang: 'uz' }).map(x => x.name), ['Etalon dreyfi']);
  assert.deepEqual(S.suggestSources(state({ typeB: [{ name: 'Etalon sertifikati', param: 't' }] }), list, { lang: 'uz' }).map(x => x.name), ['Etalon sertifikati', 'Etalon dreyfi']);   // boshqa kirishdagi shu nom — to'siq emas
});

test('MPE qoidasi (R-28 (1) c): kalibrlanayotgan asbobga bog\'langan MPE / specification taklif qilinmaydi; javobsiz — qo\'shib bo\'lmaydi', () => {
  const sources = [
    { id: 's1', input: 't', name: n3('Termometrning ruxsat etilgan xatosi (MPE)'), kind: 'other', distribution: 'rect', halfWidth: 0.5 },   // UUT + kalit so'z
    { id: 's2', input: 't', name: n3('Termometr pasporti'), kind: 'specification', distribution: 'rect' },                                 // UUT + specification
    { id: 's3', input: 't', name: n3('O\'qish diskretligi'), kind: 'resolution', distribution: 'resol' },
    { id: 's4', input: 'ts', name: n3('Etalon pasport xatosi'), kind: 'specification', distribution: 'rect' },                             // etalon — ruxsat
    { id: 's5', input: 'ts', name: { uz: 'Etalon', ru: 'Пределы допускаемой погрешности эталона', en: 'Reference' }, kind: 'other', distribution: 'rect' },   // kalit so'z boshqa tilda
    { id: 's6', input: 'ts', name: n3('Etalon sertifikati'), kind: 'certificate', distribution: 'normal' },
  ];
  const list = [entry(tpl('A', 'APPROVED', { sources }), false)];
  const key = r => r.map(x => [x.input, x.name, !!x.needsUut]);
  // javobsiz: belgili manbalar ro'yxatda, lekin needsUut — UI qo'shishga yo'l qo'ymaydi
  const none = S.suggestSources(state(), list, { lang: 'uz' });
  assert.deepEqual(key(none), [['t', 'Termometrning ruxsat etilgan xatosi (MPE)', true], ['t', 'Termometr pasporti', true], ['t', 'O\'qish diskretligi', false], ['ts', 'Etalon pasport xatosi', true], ['ts', 'Etalon', true], ['ts', 'Etalon sertifikati', false]]);
  // javob: t — faqat t dagi belgili manbalar chiqariladi; etalonning specification manbasi ruxsat, ogohlantirishsiz
  assert.deepEqual(key(S.suggestSources(state(), list, { lang: 'uz', uutInput: 't' })), [['t', 'O\'qish diskretligi', false], ['ts', 'Etalon pasport xatosi', false], ['ts', 'Etalon', false], ['ts', 'Etalon sertifikati', false]]);
  assert.deepEqual(key(S.suggestSources(state(), list, { lang: 'uz', uutInput: 'ts' })).map(x => x[1]), ['Termometrning ruxsat etilgan xatosi (MPE)', 'Termometr pasporti', 'O\'qish diskretligi', 'Etalon sertifikati']);
  // javob: "Yo'q — sinov / to'g'ridan-to'g'ri o'lchash" — hammasi ruxsat
  assert.ok(S.suggestSources(state(), list, { lang: 'uz', uutInput: UUT_NONE }).every(x => !x.needsUut));
  assert.equal(S.suggestSources(state(), list, { uutInput: UUT_NONE }).length, 6);
  // kalit so'zlar — AI shablon qoralamasi bilan BITTA ro'yxat (src/templates/mpe.js)
  assert.equal(require('../../src/ai/response.js').looksLikeMpe, looksLikeMpe);
  assert.deepEqual(['Etalon dreyfi', 'MPE', 'класс точности 0,5', 'aniqlik klassi', 'maximum permissible error'].map(looksLikeMpe), [false, true, true, true, true]);
  assert.deepEqual([isMpeFlagged({ name: 'x', kind: 'specification' }), isMpeFlagged({ name: n3('Aniqlik klassi'), kind: 'other' }), isMpeFlagged({ name: n3('Dreyf'), kind: 'drift' }), isMpeFlagged(null)], [true, true, false, false]);
  // oyna: javobsiz holatda belgili qatorlarda tugma faol emas, izoh bilan; javobdan keyin — faol
  const f = JSDOM.fragment(V.suggestHTML({ items: none, inputs: S.stateInputs(state()), uut: '', added: [] }, ctx()));
  assert.deepEqual([...f.querySelectorAll('[data-ss-item]')].map(tr => tr.querySelector('[data-ss="add"]').disabled), none.map(x => !!x.needsUut));
  assert.equal(f.querySelectorAll('[data-ss-wait]').length, 4);
  assert.deepEqual([...f.querySelector('select[data-ss-uut]').options].map(o => o.value), ['', 't', 'ts', UUT_NONE]);
  assert.equal(f.querySelector('select[data-ss-uut]').closest('label').firstChild.textContent.trim(), 'Qaysi kirish — kalibrlanayotgan asbob?');
  // ikkinchi himoya — linter X1 — o'zgarmagan (dvigatelda mavjud)
  assert.ok(JSON.stringify(E.FINDING_CODES).includes('mpe'), 'linter X1 kodi mavjud');
});

test('taklifda SON MAYDONI yo\'q; shablondagi qiymatlar (yarim kenglik, k, U) ko\'chirilmaydi; qo\'shilgan manba — halfWidth: \'\'', () => {
  const list = [entry(tpl('A', 'APPROVED'), false), entry(tpl('B', 'DRAFT'), true)];
  const r = S.suggestSources(state(), list, { lang: 'uz', uutInput: UUT_NONE });
  assert.equal(r.length, 4);
  for (const it of r) {
    assert.deepEqual(Object.keys(it).sort(), ['distribution', 'fromTemplate', 'input', 'kind', 'name', 'unitUnchecked']);
    assert.deepEqual(Object.keys(it.fromTemplate).sort(), ['id', 'status']);
    assert.equal(leaves(it).filter(v => typeof v === 'number').length, 0);
  }
  for (const s of ['0.0271828', '0.0314159', '0.0577215', '0,0271828']) assert.ok(!JSON.stringify(r).includes(s), s);
  const tb = S.toTypeB(r[0]);
  assert.deepEqual(tb, { name: 'Etalon sertifikati A', param: 'ts', halfWidth: '', distribution: 'normal', k: 2, sensitivity: 1, unit: '', sourceId: 'template_suggestion' });   // k, sensitivity — yangi manbaning standart qiymatlari (src/js/typeB.js::addComponent)
  assert.equal(S.SUGGEST_SOURCE_ID, 'template_suggestion');
  // oynada son kiritish maydoni yo'q; har bir matn escape qilinadi
  const XSS = '<img src=x onerror=alert(1)>';
  const html = V.suggestHTML({ items: [{ input: XSS, name: XSS, kind: XSS, distribution: XSS, fromTemplate: { id: XSS, status: XSS } }], inputs: [{ symbol: XSS }], uut: '', added: [] }, ctx());
  const f = JSDOM.fragment(html);
  assert.equal(f.querySelector('img, script, input'), null);
  assert.doesNotMatch(html, /\sstyle\s*=/);
  assert.equal(JSDOM.fragment(V.suggestHTML({ items: r, inputs: S.stateInputs(state()), uut: UUT_NONE, added: ['ts|Etalon sertifikati A'] }, ctx())).querySelector('[data-ss-item="0"] [data-ss-state="added"]').textContent, TR.uz.ss_added);
  assert.equal(JSDOM.fragment(V.suggestHTML({ items: [], inputs: [], uut: '', added: [] }, ctx())).querySelector('[data-ss-none]').textContent, TR.uz.ss_none);
});

test('ichki shablonlar bilan (real ma\'lumot): takliflar faqat qiymatsiz; funksiya kirishni o\'zgartirmaydi; determinik', () => {
  const dir = path.join(ROOT, 'templates/builtin');
  const builtins = fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => entry(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), true));
  const st = state({ params: ['F', 'd0'], units: { F: 'N', d0: 'mm' }, model: { formula: 'σ = F / (pi * d0^2 / 4)' } });
  const before = JSON.stringify([st, builtins]);
  const r = S.suggestSources(st, builtins, { lang: 'uz' });
  assert.equal(JSON.stringify([st, builtins]), before);
  assert.ok(r.length >= 4, 'T-01 va o\'xshashlar: ' + r.length);
  assert.ok(r.some(x => x.fromTemplate.id === 'T-01'));
  assert.ok(r.every(x => x.fromTemplate.status === expectedStatus(x.fromTemplate.id) && ['F', 'd0'].includes(x.input)));   // holat — tasdiqlash yozuvidan (yozuv yo'q — DRAFT: "qoralama shablondan")
  assert.equal(leaves(r).filter(v => typeof v === 'number').length, 0);
  assert.deepEqual(S.suggestSources(st, builtins, { lang: 'uz' }), r);
  assert.ok(builtins.every(b => b.template.status !== 'AI_DRAFT'));
});

test('ulash: B tur qadamida tugma (asosiy tugma emas); AI ga bog\'liq emas; qo\'shish — appState.addTypeBComponent; audit — faqat kodlar', () => {
  const doc = new JSDOM(INDEX).window.document;
  const btn = doc.querySelector('#tab-typeb #btn-typeb-suggest');
  assert.ok(btn);
  // P22-4 dan: tugma B tur sarlavhasidagi "Ko'proq" menyusining bandi (menuitem); manbada yashirin — src/js/typeB.js uni
  // window.UCSourceSuggest yuklangan bo'lsa ko'rsatadi (AI ga bog'liq emas)
  assert.deepEqual([btn.dataset.i18n, btn.getAttribute('role'), !!btn.closest('#typeb-more-menu'), btn.classList.contains('btn-primary'), btn.hasAttribute('data-primary'), btn.hasAttribute('data-ai-open')], ['tb_more_sources', 'menuitem', true, false, false, false]);
  assert.equal(TR.uz.tb_more_sources, 'O\'xshash shablonlardan taklif');
  assert.match(read('src/js/typeB.js'), /it\.hidden = !\(window\.UCSourceSuggest && window\.UCSourceSuggest\.open\);/);
  assert.equal(doc.querySelectorAll('#tab-typeb .panel-footer [data-primary]').length, 1);       // har qadamda bitta asosiy tugma (P22-1)
  assert.match(INDEX, /<script type="module" src="src\/ui\/sources\/app\.js"><\/script>/);
  const app = read('src/ui/sources/app.js'), code = app.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.doesNotMatch(code, /\/ai\/|aiEnabled|UCAI\b|fetch\s*\(|aiAudit/);
  assert.match(code, /window\.appState\.addTypeBComponent\(toTypeB\(item\)\)/);
  assert.match(code, /if \(!item \|\| item\.needsUut \|\|/);                                    // javobsiz — belgili manba qo'shilmaydi
  assert.match(code, /appendAudit\(\{ action: 'source_suggest_add', entity: SUGGEST_SOURCE_ID,/);
  assert.doesNotMatch(code.slice(code.indexOf('appendAudit'), code.indexOf('await db.close')), /item\.name|halfWidth/);   // auditga nom va qiymat yozilmaydi
  for (const f of ['src/ui/sources/suggest.js', 'src/ui/sources/view.js']) {
    const c = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const re of [/\bfetch\s*\(/, /\blocalStorage\b/, /\bindexedDB\b/, /(?<![.\w$])document\./, /(?<![.\w$])window\./, /\/ai\//, /engine\//]) assert.doesNotMatch(c, re, f + ' ' + re);
  }
  assert.match(read('src/ui/tpl/app.js'), /listTemplates: async \(\) => \{ await ready; return \[\.\.\.builtins\.map\(t => \(\{ template: clone\(t\), builtin: true \}\)\), \.\.\.locals\.map\(t => \(\{ template: clone\(t\), builtin: false \}\)\)\]; \}/);
  for (const lang of ['uz', 'ru', 'en']) for (const k of ['ss_btn', 'ss_title', 'ss_note', 'ss_uut_q', 'ss_uut_none', 'ss_uut_wait', 'ss_draft', 'ss_add', 'ss_none']) assert.ok(TR[lang][k], `${lang}: ${k}`);
});
