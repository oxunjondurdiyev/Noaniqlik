/* P22-4 (audit UX-13): "B tur" qadami — ixcham jadval (≥ 720 px), telefonda ixcham ro'yxat, u(xᵢ) birligi. jsdom.
   Hisob o'zgarmaydi: qatordagi u(xᵢ) — o'sha compStd (→ Calc.typeB, Calc.valueOrExpr) natijasi; bu yerda kutilgan qiymat
   dvigatelning o'zidan (src/engine) mustaqil chaqiruv bilan olinadi va AYNAN tenglik tekshiriladi. Varaq — avvalgi karta tanasi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const { fmt, fmtSci } = require('../../src/report/format.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const I18N = ['i18n.js', 'i18n-ext.js', 'i18n-engine.js', 'i18n-templates.js', 'i18n-lab.js', 'i18n-shell.js'].map(f => 'src/js/' + f);

const MEAS = { m: [10, 10.2, 9.8], V: [2, 2, 2] };
const COMPS = [
  { id: 'n1', name: 'Sertifikat', param: 'm', halfWidth: 0.6, distribution: 'normal', k: 2, sensitivity: 1, unit: 'g' },
  { id: 'r1', name: 'Harorat', param: 'm', halfWidth: 0.3, distribution: 'rect', k: 2, sensitivity: 1, unit: '' },
  { id: 't1', name: 'Uchburchak', param: 'V', halfWidth: 0.05, distribution: 'triang', k: 2, sensitivity: 1, unit: 'mL' },
  { id: 'u1', name: 'U-shakl', param: 'V', halfWidth: 0.02, distribution: 'ushape', k: 2, sensitivity: 1 },
  { id: 'd1', name: 'Ajratish', param: 'm', halfWidth: 0.01, distribution: 'resol', k: 2, sensitivity: 1, unit: 'kg' },
  { id: 'tr', name: 'Trapetsiya', param: 'm', halfWidth: 0.4, distribution: 'trap', beta: 0.5, k: 2, sensitivity: 1 },
  { id: 'ct', name: 'Egri trapetsiya', param: 'm', halfWidth: 0.4, distribution: 'ctrap', d: 0.1, k: 2, sensitivity: 1 },
  { id: 'ex', name: 'Eksponensial', param: 'm', halfWidth: 0.07, distribution: 'exp', k: 2, sensitivity: 1 },
  { id: 'ln', name: 'Log-normal', param: 'm', halfWidth: 0.5, distribution: 'lognorm', k: 2.5, sensitivity: 1 },
  { id: 'xe', name: 'Ifoda', param: 'm', halfWidth: '0.001*m + 0.002', distribution: 'rect', k: 2, sensitivity: 3 },
  { id: 'bd', name: 'Xato ifoda', param: 'm', halfWidth: '0.001*zz', distribution: 'rect', k: 2, sensitivity: 1 },
];

function setup({ phone = false, comps = COMPS, units = { m: 'g' } } = {}) {
  const dom = new JSDOM(`<!doctype html><body>
    <button id="btn-add-typeb"></button><button id="btn-calc-combined"></button><button id="btn-typeb-registry"></button>
    <button id="btn-typeb-suggest" data-tb-more="sources"></button><button data-tb-more="settings"></button>
    <div id="typeb-components"></div><details id="typeb-settings-wrap"><summary>s</summary><div id="typeb-settings"></div></details>
    <div id="typeb-summary"></div></body>`, { url: 'https://example.test/', runScripts: 'outside-only' });
  const w = dom.window;
  w.matchMedia = q => ({ matches: phone && /max-width: 719px/.test(q), media: q, addEventListener() {}, removeEventListener() {} });
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N.map(read).join('\n;\n'));
  w.Calc = { ...E, fmt, fmtSci };
  w.eval(read('src/js/state.js'));
  w.__init = { n: 3, params: ['m', 'V'], measurements: MEAS, typeA: {}, combined: null, settings: { paired: true, P: 0.9545 }, units, typeB: comps };
  w.eval('appState.set(JSON.parse(JSON.stringify(window.__init)))');
  w.eval(read('src/js/typeB.js'));
  w.eval('TypeB.init()');
  return { w, doc: w.document, state: () => w.eval('appState.get()') };
}
const key = (w, el, k) => el.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
const row = (doc, id) => doc.querySelector(`tr[data-tb-row="${id}"]`);

/** Kutilgan u(xᵢ) — dvigateldan to'g'ridan-to'g'ri (typeB.js::compStd bilan bir xil yo'l) */
function expectedU(c) {
  const means = { m: E.typeAx(MEAS.m, {}).mean, V: E.typeAx(MEAS.V, {}).mean };
  let a = 0;
  try { a = E.valueOrExpr(c.halfWidth, ['m', 'V'], means); if (!isFinite(a)) a = 0; } catch (_) { a = 0; }
  const mult = Number(c.sensitivity);
  return Math.abs(mult) * E.typeB(a, c.distribution, c.k, c);
}

test('jadval: <caption>, 8 ta <th scope="col">, har manbaga bitta qator, panel matni i18n orqali', () => {
  const { w, doc } = setup();
  const t = doc.querySelector('table[data-tb-table]');
  assert.ok(t);
  assert.equal(t.querySelector('caption').textContent, w.i18n.t('tb_caption'));
  assert.ok(t.querySelector('caption').classList.contains('visually-hidden'));
  const ths = [...t.querySelectorAll('thead th')];
  assert.equal(ths.length, 8);
  for (const th of ths) assert.equal(th.getAttribute('scope'), 'col');
  assert.deepEqual(ths.map(th => th.textContent), ['tb_col_source', 'tb_col_param', 'tb_col_dist', 'tb_col_value', 'tb_col_div', 'tb_col_u', 'tb_col_unit', 'tb_col_actions'].map(k => w.i18n.t(k)));
  assert.equal(t.querySelectorAll('tbody tr[data-tb-row]').length, COMPS.length);
  assert.deepEqual([...t.querySelectorAll('tbody tr')].map(r => r.dataset.tbRow), COMPS.map(c => c.id), 'kiritilgan tartib (saralash yo\'q)');
  assert.equal(doc.querySelector('ul[data-tb-list]'), null, 'keng ekranda ro\'yxat yo\'q');
  assert.equal(doc.querySelector('.typeb-card'), null, 'varaq yopiq');
  assert.ok(!/\sstyle=/.test(doc.getElementById('typeb-components').innerHTML));
});

test('u(xᵢ) — dvigatel bilan AYNAN bir xil (har taqsimot, ifodali a, trap β, ctrap d, ko\'paytuvchi ≠ 1)', () => {
  const { doc } = setup();
  for (const c of COMPS) {
    const cell = row(doc, c.id).querySelector('[data-tb-u]');
    assert.equal(cell.textContent, fmtSci(expectedU(c)), c.id);
  }
  // ko'paytuvchi ≠ 1 — kichik "×m" belgisi; = 1 — belgi yo'q
  assert.equal(row(doc, 'xe').querySelector('.tb-mult').textContent, '×' + fmtSci(3));
  assert.equal(row(doc, 'n1').querySelector('.tb-mult'), null);
});

test('ν (egasi qarori 2026-12-01): chekli ν — u(xᵢ) katagida kichik "ν = …" belgisi; bo\'sh / ∞ — belgi yo\'q; ν ustuni yo\'q', () => {
  const comps = [
    { id: 'a', name: 'Chekli', param: 'm', halfWidth: 0.2, distribution: 'normal', k: 2, nu: 9, unit: 'g' },
    { id: 'b', name: 'Bo\'sh', param: 'm', halfWidth: 0.2, distribution: 'rect', nu: '' },
    { id: 'c', name: 'Yo\'q', param: 'm', halfWidth: 0.2, distribution: 'rect' },
    { id: 'd', name: 'Kasr', param: 'm', halfWidth: 0.2, distribution: 'rect', nu: 12.5 },
  ];
  const { w, doc } = setup({ comps });
  const nu = id => row(doc, id).querySelector('.tb-c-u [data-tb-nu]');
  assert.equal(nu('a').textContent, 'ν = 9');
  assert.equal(nu('b'), null);
  assert.equal(nu('c'), null);
  assert.equal(nu('d').textContent, 'ν = 12.5');
  assert.equal(doc.querySelectorAll('table[data-tb-table] thead th').length, 8, 'alohida ν ustuni qo\'shilmagan');
  // u(xᵢ) qiymati belgidan alohida va o'zgarmagan
  assert.equal(row(doc, 'a').querySelector('[data-tb-u]').textContent, fmtSci(E.typeB(0.2, 'normal', 2, {})));
  // varaqda ν o'zgartirilsa — belgi yangilanadi; tozalansa (∞) — yo'qoladi
  row(doc, 'a').querySelector('[data-tb-edit]').click();
  const inp = doc.querySelector('.typeb-card.is-open [data-field="nu"]');
  inp.value = '';
  inp.dispatchEvent(new w.Event('change', { bubbles: true }));
  key(w, doc, 'Escape');
  assert.equal(nu('a'), null);
});

test('kiritilgan qiymat va k / bo\'luvchi ustunlari; xato ifoda — tb-bad + aria-invalid', () => {
  const { doc } = setup();
  const val = id => row(doc, id).querySelector('.tb-c-val');
  const div = id => row(doc, id).querySelector('.tb-c-div').textContent;
  assert.equal(val('n1').textContent, 'U = 0.6');
  assert.equal(val('r1').textContent, 'a = 0.3');
  assert.equal(val('d1').textContent, 'd = 0.01');
  assert.equal(val('ex').textContent, 'x = 0.07');
  const means = { m: E.typeAx(MEAS.m, {}).mean, V: 2 };
  assert.equal(val('xe').textContent, 'a = 0.001*m + 0.002 = ' + fmtSci(E.valueOrExpr('0.001*m + 0.002', ['m', 'V'], means)));
  assert.ok(val('bd').classList.contains('tb-bad'));
  assert.equal(val('bd').getAttribute('aria-invalid'), 'true');
  assert.equal(val('n1').getAttribute('aria-invalid'), null);
  assert.equal(div('n1'), 'k = 2');
  assert.equal(div('ln'), 'k = 2.5');
  for (const id of ['r1', 't1', 'u1', 'd1', 'tr', 'ex']) assert.equal(div(id), E.getDivisorLabel(COMPS.find(c => c.id === id).distribution, 2), id);
  assert.equal(div('ct'), '√(a²/3 + d²/9)');
});

test('birlik qoidasi: comp.unit → state.units[param] → "birlik?"; farq — ogohlantirish belgisi', () => {
  const { w, doc } = setup();
  const unit = id => row(doc, id).querySelector('.tb-c-unit');
  assert.equal(unit('n1').querySelector('.tb-unit').textContent, 'g');             // o'z birligi
  assert.equal(unit('n1').querySelector('.tb-tag-warn'), null);                    // g = g — farq yo'q
  assert.equal(unit('r1').querySelector('.tb-unit').textContent, 'g');             // parametr birligi (Ma'lumotlar)
  assert.equal(unit('t1').querySelector('.tb-unit').textContent, 'mL');            // o'z birligi, parametrda yo'q
  const miss = unit('u1').querySelector('button.tb-unit-missing');                 // V — hech qayerda yo'q
  assert.ok(miss);
  assert.equal(miss.textContent, w.i18n.t('tb_unit_missing'));
  assert.equal(miss.getAttribute('aria-label'), w.i18n.t('tb_unit_missing_aria'));
  const warn = unit('d1').querySelector('.tb-tag-warn');                           // kg ≠ g
  assert.ok(warn);
  assert.ok(warn.getAttribute('aria-label').includes('kg') && warn.getAttribute('aria-label').includes('g'));
  // har qatorda u(xᵢ) va birlik (yoki "birlik?")
  for (const c of COMPS) assert.ok(unit(c.id).querySelector('.tb-unit, .tb-unit-missing'), c.id);
  // "birlik?" bosilganda varaq ochiladi va fokus birlik maydonida
  miss.click();
  const open = doc.querySelector('.typeb-card.is-open');
  assert.equal(open.dataset.id, 'u1');
  assert.equal(doc.activeElement, open.querySelector('[data-field="unit"]'));
});

test('qatorni bosish va Enter / Space varaqni ochadi; Esc yopadi, fokus qatorning "Tahrirlash" tugmasiga qaytadi', () => {
  const { w, doc } = setup();
  row(doc, 'r1').querySelector('.tb-c-dist').click();
  assert.equal(doc.querySelector('.typeb-card.is-open').dataset.id, 'r1');
  assert.equal(doc.querySelector('.typeb-card.is-open').getAttribute('role'), 'dialog');
  assert.equal(doc.activeElement, doc.querySelector('.typeb-card.is-open [data-field="halfWidth"]'));
  key(w, doc, 'Escape');
  assert.equal(doc.querySelector('.typeb-card.is-open'), null);
  assert.equal(doc.activeElement, row(doc, 'r1').querySelector('[data-tb-edit="r1"]'));
  const tr = row(doc, 't1');
  assert.equal(tr.getAttribute('tabindex'), '0');
  tr.focus();
  key(w, tr, 'Enter');
  assert.equal(doc.querySelector('.typeb-card.is-open').dataset.id, 't1');
  doc.querySelector('.sheet-actions [data-tb-close]').click();
  assert.equal(doc.activeElement, row(doc, 't1').querySelector('[data-tb-edit]'));
  row(doc, 'n1').focus();
  key(w, row(doc, 'n1'), ' ');
  assert.equal(doc.querySelector('.typeb-card.is-open').dataset.id, 'n1');
  // fon pardasi ham yopadi
  doc.querySelector('.sheet-backdrop').click();
  assert.equal(doc.querySelector('.typeb-card.is-open'), null);
});

test('varaq: barcha taqsimotlarda birlik maydoni (normal / log-normal da k bilan yonma-yon); tahrir holatga yoziladi', () => {
  const { w, doc, state } = setup();
  for (const id of ['n1', 'ln', 'r1']) {
    row(doc, id).querySelector('[data-tb-edit]').click();
    const open = doc.querySelector('.typeb-card.is-open');
    assert.ok(open.querySelector('[data-field="unit"]'), id + ': birlik maydoni');
    if (id !== 'r1') assert.ok(open.querySelector('[data-field="k"]'), id + ': k maydoni');
    key(w, doc, 'Escape');
  }
  row(doc, 'u1').querySelector('[data-tb-edit]').click();
  const inp = doc.querySelector('.typeb-card.is-open [data-field="unit"]');
  inp.value = 'mL';
  inp.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(state().typeB.find(c => c.id === 'u1').unit, 'mL');
  key(w, doc, 'Escape');
  assert.equal(row(doc, 'u1').querySelector('.tb-unit').textContent, 'mL');
});

test('o\'chirish: qatordagi tugma manbani o\'chiradi, varaq ochilmaydi; u(xᵢ) o\'zgarmagan holatda qoladi', () => {
  const { doc, state } = setup();
  row(doc, 'r1').querySelector('.btn-remove-tb').click();
  assert.equal(state().typeB.length, COMPS.length - 1);
  assert.equal(row(doc, 'r1'), null);
  assert.equal(doc.querySelector('.typeb-card.is-open'), null);
  assert.equal(row(doc, 'n1').querySelector('[data-tb-u]').textContent, fmtSci(expectedU(COMPS[0])));
});

test('belgilar: reestr, drift, shablon izohi, ixtiyoriy, AI / shablon taklifi, tpl_k_required — ikonka + title / aria-label', () => {
  const comps = [
    { id: 'a', name: 'Reestr', param: 'm', halfWidth: 0.2, distribution: 'normal', k: 2, registry: { id: 's1', certificate: 'C-123', version: 1 } },
    { id: 'b', name: 'Drift', param: 'm', halfWidth: 0.1, distribution: 'rect', drift: { deltaC: 0.2, divisorLabel: '√3' } },
    { id: 'c', name: 'Shablon', param: 'm', halfWidth: '', distribution: 'normal', k: '', kRequired: true, sourceId: 'F_cert', hint: 'Sertifikatdan', optional: true },
    { id: 'd', name: 'AI', param: 'm', halfWidth: 0.1, distribution: 'rect', sourceId: 'ai_suggestion' },
    { id: 'e', name: 'Taklif', param: 'm', halfWidth: '', distribution: 'rect', sourceId: 'template_suggestion' },
  ];
  const { w, doc } = setup({ comps });
  const tags = id => [...row(doc, id).querySelectorAll('.tb-tag')].map(t => t.getAttribute('aria-label') || t.getAttribute('title'));
  assert.ok(tags('a').some(t => t.includes('C-123')));
  assert.ok(tags('b').includes(w.i18n.t('tb_tag_drift')));
  assert.ok(tags('c').some(t => t.includes('Sertifikatdan')));
  assert.ok(tags('c').includes(w.i18n.t('tpl_optional')));
  assert.ok(tags('c').includes(w.i18n.t('tb_tag_template')));
  assert.ok(tags('c').includes(w.i18n.t('tpl_k_required')));
  assert.equal(row(doc, 'c').querySelector('.tb-c-div').textContent, 'k = ?');
  assert.ok(tags('d').includes(w.i18n.t('tb_tag_ai')));
  assert.ok(tags('e').includes(w.i18n.t('tb_tag_suggested')));
  // to'liq matn — varaqda
  row(doc, 'a').querySelector('[data-tb-edit]').click();
  assert.ok(doc.querySelector('.typeb-card.is-open [data-registry-link]'));
  // matnda "null" / "undefined" / "NaN" yo'q
  key(w, doc, 'Escape');
  assert.ok(!/\b(null|undefined|NaN)\b/.test(doc.getElementById('typeb-components').textContent));
});

test('telefon (< 720 px, matchMedia): ixcham ro\'yxat — har element bitta <button> (nom; taqsimot · u · birlik) + alohida o\'chirish tugmasi', () => {
  const { w, doc, state } = setup({ phone: true });
  assert.equal(doc.querySelector('table[data-tb-table]'), null);
  const items = [...doc.querySelectorAll('ul[data-tb-list] > li')];
  assert.equal(items.length, COMPS.length);
  const first = items[0];
  const btn = first.querySelector('.tb-item-btn');
  assert.equal(btn.tagName, 'BUTTON');
  assert.equal(first.querySelectorAll('button').length, 2, 'asosiy tugma va o\'chirish');
  assert.ok(btn.querySelector('.tb-item-l1').textContent.includes('Sertifikat'));
  const l2 = btn.querySelector('.tb-item-l2').textContent;
  assert.ok(l2.includes(fmtSci(expectedU(COMPS[0]))) && l2.includes('g'), l2);
  // "birlik?" tugma ichida — matn (ichma-ich tugma yo'q)
  const miss = items[3].querySelector('.tb-unit-missing');
  assert.equal(miss.tagName, 'SPAN');
  assert.equal(miss.getAttribute('aria-label'), w.i18n.t('tb_unit_missing_aria'));
  btn.click();
  assert.equal(doc.querySelector('.typeb-card.is-open').dataset.id, 'n1');
  key(w, doc, 'Escape');
  assert.equal(doc.activeElement, doc.querySelector('ul[data-tb-list] [data-tb-edit="n1"]'));
  items[1].querySelector('.btn-remove-tb').click();
  assert.equal(state().typeB.length, COMPS.length - 1);
});

test('jadval ostida u_B yig\'indisi birligi bilan; "Ko\'proq" → sozlamalar ochiladigan bo\'limni ochadi; P22-7 bandi modulsiz yashirin', () => {
  const { w, doc } = setup();
  const items = [...doc.querySelectorAll('#typeb-summary .stat-item')];
  assert.equal(items.length, 2);
  assert.ok(items[0].textContent.includes('u_B(m)') && items[0].querySelector('.tb-sum-unit').textContent === 'g');
  assert.equal(items[1].querySelector('.tb-sum-unit'), null, 'V da birlik yo\'q');
  const d = doc.getElementById('typeb-settings-wrap');
  assert.equal(d.open, false);
  doc.querySelector('[data-tb-more="settings"]').click();
  assert.equal(d.open, true);
  assert.ok(d.contains(doc.activeElement), 'fokus sozlamalar ichida');
  assert.equal(doc.querySelector('[data-tb-more="sources"]').hidden, true, 'P22-7 modulisiz yashirin');
  w.UCSourceSuggest = { open() {} };
  doc.dispatchEvent(new w.Event('langchange'));
  assert.equal(doc.querySelector('[data-tb-more="sources"]').hidden, false, 'window.UCSourceSuggest bo\'lsa ko\'rinadi');
});

test('index.html: sarlavhada panel-sub yo\'q; "Ko\'proq" menyusi (reestr, sozlamalar); pastki panelda bitta [data-primary]', () => {
  const dom = new JSDOM(read('index.html'));
  const tab = dom.window.document.getElementById('tab-typeb');
  assert.equal(tab.querySelector('.panel-sub'), null);
  const menu = tab.querySelector('[data-more-menu="typeb"]');
  assert.ok(menu);
  assert.equal(menu.querySelector('.more-btn').getAttribute('aria-haspopup'), 'menu');
  const list = menu.querySelector('.more-list');
  assert.equal(list.getAttribute('role'), 'menu');
  assert.ok(list.hidden);
  assert.ok(list.querySelector('#btn-typeb-registry[role="menuitem"]'));
  assert.ok(list.querySelector('[data-tb-more="settings"][role="menuitem"]'));
  assert.ok(list.querySelector('#btn-typeb-suggest[data-tb-more="sources"][role="menuitem"]'), 'P22-7 bandi — src/ui/sources/app.js bog\'lanadigan id bilan');
  assert.ok(tab.querySelector('details#typeb-settings-wrap > summary'));
  assert.ok(tab.querySelector('#typeb-settings-wrap #typeb-settings'));
  assert.equal(tab.querySelectorAll('[data-primary]').length, 1);
  assert.equal(tab.querySelector('.panel-footer [data-primary]').id, 'btn-calc-combined');
  assert.equal(tab.querySelectorAll('.btn-primary').length, 1);
});

test('"Ko\'proq" menyusi (umumiy mexanizm, src/ui/results/menu.js): ochiladi, Esc yopadi va fokus tugmaga qaytadi', () => {
  const dom = new JSDOM(read('index.html'), { url: 'https://example.test/', runScripts: 'outside-only' });
  const w = dom.window, doc = w.document;
  w.eval(read('src/ui/results/menu.js'));
  const btn = doc.getElementById('btn-typeb-more'), list = doc.getElementById('typeb-more-menu');
  btn.click();
  assert.equal(list.hidden, false);
  assert.equal(btn.getAttribute('aria-expanded'), 'true');
  assert.equal(doc.activeElement, doc.getElementById('btn-typeb-registry'));
  const visible = [...list.querySelectorAll('[role="menuitem"]')].filter(el => !el.hidden);
  doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.equal(doc.activeElement, visible[1], 'keyingi ko\'rinadigan band (yashirini o\'tkazib yuboriladi)');
  doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  assert.equal(list.hidden, true);
  assert.equal(doc.activeElement, btn);
  // natija menyusi bilan bir vaqtda ochiq bo'lmaydi
  btn.click();
  doc.getElementById('btn-results-more').click();
  assert.equal(list.hidden, true);
  assert.equal(doc.getElementById('results-more-menu').hidden, false);
});

test('yangi matn kalitlari uch tilda', () => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  dom.window.eval(I18N.map(read).join('\n;\n'));
  const keys = ['tb_caption', 'tb_col_source', 'tb_col_param', 'tb_col_dist', 'tb_col_value', 'tb_col_div', 'tb_col_u', 'tb_col_unit', 'tb_col_actions',
    'tb_add_source', 'tb_unit_missing', 'tb_unit_missing_aria', 'tb_unit_mismatch', 'tb_tag_registry', 'tb_tag_drift', 'tb_tag_optional', 'tb_tag_hint',
    'tb_tag_ai', 'tb_tag_template', 'tb_tag_suggested', 'tb_mult', 'tb_row_open', 'tb_more_sources', 'tb_more_settings', 'tb_settings_title'];
  for (const k of keys) {
    const all = dom.window.i18n.all(k);
    for (const lang of ['uz', 'ru', 'en']) assert.ok(all[lang] && all[lang] !== k, lang + ': ' + k);
  }
});
