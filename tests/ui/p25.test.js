/* P25 — qulaylik tuzatishlari (yangi foydalanuvchi auditi 2026-12-08, U-02 … U-13).
   Hisob yo'q — faqat interfeys; src/engine/ va src/report/ ga tegilmagan (xesh fayllari o'zgarmagan). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* i18n.js ni berilgan brauzer tillari va saqlangan uc_lang bilan yuklash */
function langOf(languages, stored) {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  const w = dom.window;
  Object.defineProperty(w.navigator, 'languages', { get: () => languages, configurable: true });
  Object.defineProperty(w.navigator, 'language', { get: () => languages[0], configurable: true });
  if (stored !== undefined) w.localStorage.setItem('uc_lang', stored);
  w.eval(read('src/js/i18n.js'));
  return { lang: w.i18n.lang, stored: w.localStorage.getItem('uc_lang'), I18n: w.i18n.constructor };
}

test('U-02: til brauzer tilidan aniqlanadi (uz-UZ, ru-RU, en-US); noma\'lum til — uz (Q-U1, tavsiya); avtomatik aniqlash uc_lang ga yozmaydi', () => {
  assert.equal(langOf(['uz-UZ', 'en']).lang, 'uz');
  assert.equal(langOf(['ru-RU']).lang, 'ru');
  assert.equal(langOf(['en-US']).lang, 'en');
  assert.equal(langOf(['de-DE']).lang, 'uz');
  assert.equal(langOf(['de-DE', 'ru']).lang, 'ru', 'ro\'yxatdagi birinchi MOS til');
  assert.equal(langOf(['uz-Cyrl-UZ']).lang, 'uz');
  const r = langOf(['ru-RU']);
  assert.equal(r.stored, null, 'aniqlangan til saqlanmaydi');
});

test('U-02: saqlangan uc_lang brauzer tilidan ustun; noto\'g\'ri saqlangan qiymat e\'tiborsiz', () => {
  assert.equal(langOf(['ru-RU'], 'en').lang, 'en');
  assert.equal(langOf(['en-US'], 'uz').lang, 'uz');
  assert.equal(langOf(['ru-RU'], 'xx').lang, 'ru');
  const { I18n } = langOf(['en-US']);
  assert.equal(I18n.detect(null, []), 'uz');
  assert.equal(I18n.detect(null, undefined), 'uz');
  assert.equal(I18n.DEFAULT_LANG, 'uz');
});

/* B tur qadami — tests/ui/typeb-table.test.js dagi muhit */
function typeB() {
  const E = require('../../src/engine/index.js');
  const { fmt, fmtSci } = require('../../src/report/format.js');
  const dom = new JSDOM(`<!doctype html><body>
    <button id="btn-add-typeb"></button><button id="btn-calc-combined"></button><button id="btn-typeb-registry"></button>
    <button id="btn-typeb-suggest" data-tb-more="sources"></button><button data-tb-more="settings"></button>
    <div id="typeb-components"></div><details id="typeb-settings-wrap"><summary>s</summary><div id="typeb-settings"></div></details>
    <div id="typeb-summary"></div></body>`, { url: 'https://example.test/', runScripts: 'outside-only' });
  const w = dom.window;
  w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
  w.eval(read('src/ui/escape.js'));
  w.eval(['i18n.js', 'i18n-ext.js', 'i18n-engine.js', 'i18n-templates.js', 'i18n-lab.js', 'i18n-shell.js'].map(f => read('src/js/' + f)).join('\n;\n'));
  w.Calc = { ...E, fmt, fmtSci };
  w.eval(read('src/js/state.js'));
  w.__init = { n: 3, params: ['m'], measurements: { m: [10, 10.2, 9.8] }, typeA: {}, combined: null, settings: { paired: true, P: 0.9545 }, units: { m: 'g' },
    typeB: [{ id: 'b1', name: 'Harorat', param: 'm', halfWidth: 0.3, distribution: 'triang', k: 2, sensitivity: 1, unit: 'g' }] };
  w.eval('appState.set(JSON.parse(JSON.stringify(window.__init)))');
  w.eval(read('src/js/typeB.js'));
  w.eval('TypeB.init()');
  return { w, doc: w.document, comp: () => w.eval('appState.get()').typeB[0] };
}

test('U-03: varaqda nom yozilib (change / Tab siz) taqsimot tugmasi bosilsa — taqsimot ham, nom ham saqlanadi', () => {
  const { w, doc, comp } = typeB();
  doc.querySelector('tr[data-tb-row="b1"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const name = doc.querySelector('.typeb-card.is-open input[data-field="name"]');
  assert.ok(name, 'varaq ochiq');
  name.focus();
  name.value = 'Xona harorati';                       // foydalanuvchi yozdi, change yuborilmadi
  const btn = doc.querySelector('[data-tb-dist="ushape"][data-id="b1"]');
  const md = new w.MouseEvent('mousedown', { bubbles: true, cancelable: true });
  btn.dispatchEvent(md);
  assert.equal(md.defaultPrevented, true, 'bosishda fokus maydonda qoladi');
  btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(comp().distribution, 'ushape');
  assert.equal(comp().name, 'Xona harorati');
  assert.ok(doc.querySelector('.typeb-card.is-open'), 'varaq ochiq qoladi');
  assert.equal(doc.activeElement, doc.querySelector('[data-tb-dist="ushape"][data-id="b1"]'), 'fokus yangi tanlangan tugmada');
});

test('U-03: maydon o\'zgarmagan bo\'lsa — faqat taqsimot o\'zgaradi (ortiqcha yozuv yo\'q)', () => {
  const { w, doc, comp } = typeB();
  doc.querySelector('tr[data-tb-row="b1"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  doc.querySelector('.typeb-card.is-open input[data-field="name"]').focus();
  doc.querySelector('[data-tb-dist="rect"][data-id="b1"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(comp().distribution, 'rect');
  assert.equal(comp().name, 'Harorat');
});

test('U-06: birlik maydonlari placeholder\'i "masalan: …" ko\'rinishida (Model, Ma\'lumotlar, B tur, Top-down, Regressiya); rang — umumiy placeholder tokeni', () => {
  const files = { 'src/js/table.js': 2, 'src/js/typeB.js': 1, 'src/ui/topdown/view.js': 1, 'src/ui/regression/app.js': 2 };
  for (const [f, n] of Object.entries(files)) assert.equal((read(f).match(/p25_ph_eg/g) || []).length, n, f);
  assert.ok(!/placeholder="(g\/cm³|mg\/L)"/.test(read('src/js/table.js') + read('src/ui/topdown/view.js')), 'qiymatga o\'xshash placeholder qolmadi');
  const { w } = typeB();
  const ph = l => { w.i18n.lang = l; return w.i18n.tf('p25_ph_eg', { v: 'g/cm³' }); };
  assert.deepEqual(['uz', 'ru', 'en'].map(ph), ['masalan: g/cm³', 'например: g/cm³', 'e.g. g/cm³']);
  assert.match(read('src/css/shell.css'), /input::placeholder[^{]*\{\s*color: var\(--c-text-3\)/, 'kontrast testidagi token');
  const card = (() => { const d = typeB(); d.w.i18n.lang = 'uz'; d.doc.querySelector('tr[data-tb-row="b1"]').dispatchEvent(new d.w.MouseEvent('click', { bubbles: true })); return d.doc; })();
  assert.equal(card.querySelector('.typeb-card.is-open input[data-field="unit"]').placeholder, 'masalan: g');
});

test('U-09: Regressiya / Top-down / Maxsus — "Usul: … · O\'zgartirish" qatori; eksport, import va saqlash "Ko\'proq" menyusida (amallar o\'zgarmagan)', () => {
  const doc = new JSDOM(read('index.html')).window.document;
  for (const sc of ['regression', 'topdown', 'special']) {
    const panel = doc.getElementById('tab-' + sc);
    const mini = panel.querySelector(`[data-method-mini="${sc}"]`);
    assert.ok(mini && mini.querySelector('[data-method-mini-change]').tagName === 'BUTTON', sc + ': usul qatori');
    assert.ok(mini.compareDocumentPosition(doc.getElementById(sc + '-root')) & 4, sc + ': usul qatori mazmundan oldin');
    const menu = panel.querySelector(`[data-more-menu="${sc}"]`);
    const list = menu.querySelector('.more-list[role="menu"]');
    assert.ok(list.hidden, sc + ': menyu yopiq');
    assert.equal(list.dataset.ioBar, sc);
    // panelda menyudan tashqarida eksport / saqlash tugmasi yo'q
    const loose = [...panel.querySelectorAll('[data-io-act],[data-saved-act]')].filter(b => !list.contains(b));
    assert.equal(loose.length, 0, sc + ': menyudan tashqarida tugma yo\'q');
    const acts = [...list.querySelectorAll('[role="menuitem"]')].map(b => [b.dataset.ioAct || b.dataset.savedAct, b.dataset.ioFormat || b.dataset.ioScope || b.dataset.savedScope || b.dataset.ioTarget || '']);
    for (const f of ['json', 'xlsx', 'csv']) assert.ok(acts.some(([a, x]) => a === 'export' && x === f), `${sc}: export ${f}`);
    assert.ok(acts.some(([a, x]) => a === 'save' && x === sc), sc + ': saqlash');
    assert.ok(acts.some(([a]) => a === 'import-calc'), sc + ': hisob faylini ochish');
    assert.equal(panel.querySelectorAll('.btn-primary, [data-primary]').length, 0, sc + ': asosiy tugma qo\'shilmagan');
  }
});

test('U-10: Top-down va Regressiya tanlovlari — avval oddiy gap, formula ikkinchi qatorda; kalitlar uch tilda; select yozuvi title da', async () => {
  const { pathToFileURL } = require('node:url');
  const win = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' }).window;
  const TR = win.eval(['i18n.js', 'i18n-topdown.js', 'i18n-regression.js'].map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
  const B = await import(pathToFileURL(path.join(ROOT, 'src/ui/topdown/build.js')).href);
  const keys = [...B.BASES.map(b => 'td_basis_' + b + '_p'), ...B.RW_SOURCES.map(s => 'td_src_' + s + '_p'), ...B.BIAS_SOURCES.map(b => 'td_bias_' + b + '_p'),
    ...['OLS', 'WLS', 'WTLS', 'GLS'].map(m => 'rg_p_m_' + m), ...[1, 2, 3].map(d => 'rg_p_deg_' + d), ...['auto', 'prior', 'posterior'].map(s => 'rg_p_sigma_' + s)];
  for (const lang of ['uz', 'ru', 'en']) for (const k of keys) assert.ok(TR[lang][k], `${lang}: ${k}`);
  const V = await import(pathToFileURL(path.join(ROOT, 'src/ui/topdown/view.js')).href);
  const ctx = { t: k => TR.uz[k] || k, esc: s => String(s) };
  const html = V.step1HTML(B.defaults ? B.defaults() : { basis: 'within', rwSources: [], bias: 'none' }, ctx);
  const doc = new JSDOM(html).window.document;
  const ch = doc.querySelector('input[value="within"]').closest('.td-choice');
  const smalls = [...ch.querySelectorAll('small')];
  assert.equal(smalls[0].dataset.tdPlain, 'td_basis_within_p', 'birinchi — oddiy gap');
  assert.equal(smalls[1].textContent, TR.uz.td_basis_within_d, 'mavjud matn saqlangan, ikkinchi qatorda');
  const src = read('src/ui/regression/app.js');
  for (const id of ['rg-method', 'rg-degree', 'rg-sigma']) assert.match(src, new RegExp(`id="${id}"[^>]*\\$\\{selTitle\\(`), id + ': title');
});

test('U-11: B tur — ≥ 720 px da u_B(…) chiplari yashirin (jadvalda u(xᵢ) bor), telefonda qoladi', () => {
  const css = read('src/css/sheet.css');
  assert.match(css, /@media \(min-width: 720px\) \{ \.typeb-summary \{ display: none; \} \}/);
  assert.match(read('src/js/typeB.js'), /720 px/, 'jadval / ro\'yxat chegarasi bilan bir xil');
});

test('U-13: qo\'llanma §2 — "bepul" yo\'q, open-test rejimi oddiy tilda; P19 dan keyin §8.3 BETA emas; P26 "Saqlangan hisoblar" tilga olingan', () => {
  for (const lang of ['uz', 'ru', 'en']) {
    const md = read(`docs/manual/${lang}.md`);
    const s2 = md.slice(md.indexOf('## 2.'), md.indexOf('## 3.'));
    assert.ok(!/bepul|бесплатн|\bfree\b/i.test(s2), lang + ': §2 da "bepul" yo\'q');
    assert.ok(!/\b7\b/.test(s2.split('\n').find(l => /^2\. /.test(l)) || ''), lang + ': "7 ta hisoblash" yo\'q');
    assert.match(md, /^### 8\.3\. .*\(ISO 19036:2019\)$/m, lang + ': §8.3');
    assert.ok(!/^### 8\.3\..*BETA/m.test(md));
    assert.match(md, /^### 11\.6\. /m, lang + ': saqlangan hisoblar bo\'limi');
  }
});
