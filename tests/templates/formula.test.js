/* P22-5 (audit UX-12): o'qiladigan formula — src/ui/tpl/formula.js::formulaHTML (faqat ko'rinish).
   Ajratish dvigatel tokenizatori orqali (src/engine/parser.js); shablon fayllari va ularning xeshi O'ZGARMAYDI. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { JSDOM } = require('jsdom');
const { formulaHTML, identHTML } = require('../../src/ui/tpl/formula.js');
const V = require('../../src/ui/tpl/view.js');
const F = require('../../src/ui/tpl/filter.js');
const { escHtml } = require('../../src/ui/escape.js');
const { templateHashOf } = require('../../src/templates/validation-status.js');
const { canonicalizeJcs } = require('../../src/storage/canonical.js');
const { templates, byId, ROOT } = require('./lib.js');

const ctx = { esc: escHtml };
const fh = (text, params) => formulaHTML(text, params ? { esc: escHtml, params } : ctx);
const ofTpl = id => formulaHTML(byId[id].model.formula, { esc: escHtml, params: byId[id].inputs.map(i => i.symbol) });
const MINUS = '−', DOT = '·';

test('kutilgan ko\'rinish (aynan): T-01, T-14, TD-01, MV-01', () => {
  // QOIDA (egasi qarori 2026-12-01): manbadagi bo'sh joylar AYNAN saqlanadi — faqat belgi almashadi (`*` → `·`, `-` → `−`);
  // zich yoki bo'sh joyni dastur o'zi qo'ymaydi. Sabab: "V / I·cos(φ)" ko'zga V/(I·cos φ) bo'lib ko'rinadi, aslida (V/I)·cos φ —
  // ko'rinish amallar tartibini noto'g'ri ko'rsatmasligi kerak.
  assert.equal(ofTpl('T-01'), 'σ = F / (π · d<sub>0</sub><sup>2</sup> / 4)');
  assert.equal(ofTpl('T-14'), 'Δ = x − x<sub>loyiha</sub>');
  assert.ok(ofTpl('T-14').includes(MINUS) && !ofTpl('T-14').includes('-'), 'ayirish belgisi U+2212');
  assert.equal(ofTpl('TD-01'), 'u<sub>c</sub> = √(u<sub>Rw</sub><sup>2</sup> + u<sub>bias</sub><sup>2</sup>)');
  assert.equal(ofTpl('MV-01'), 'R = V / I · cos(φ)');
  assert.ok(ofTpl('T-01').includes(DOT), 'ko\'paytirish belgisi U+00B7');
  // e'lon qilingan kirishlar ro'yxatisiz ham natija bir xil (identifikatorlar formuladan)
  for (const id of ['T-01', 'T-14', 'TD-01', 'MV-01']) assert.equal(fh(byId[id].model.formula), ofTpl(id), id);
});

test('qoidalar: * → ·, - → −, pi → π, sqrt → √, ^n → <sup>, indeks → <sub>, yunoncha nomlar; /, qavslar va bo\'sh joylar o\'zgarmaydi', () => {
  assert.equal(fh('y = a * b'), 'y = a · b');
  assert.equal(fh('y = (a * b) * c'), 'y = (a · b) · c', 'qavs ichida ham manbadagi bo\'sh joylar saqlanadi');
  assert.equal(fh('y = (a*b) * c'), 'y = (a·b) · c', 'manbada zich yozilgan — zich qoladi');
  assert.equal(fh('R = V / I * cos(phi)'), 'R = V / I · cos(φ)', 'amallar tartibi: (V/I)·cos φ — zichlashtirilmaydi');
  assert.equal(fh('y = a*b'), 'y = a·b');
  assert.equal(fh('y = a - b'), 'y = a − b');
  assert.equal(fh('y = -a * (b - -c)'), 'y = −a · (b − −c)', 'unar minus ham U+2212');
  assert.equal(fh('A = pi * r^2'), 'A = π · r<sup>2</sup>');
  assert.equal(fh('y = sqrt(a) + sqrt(b + c)'), 'y = √(a) + √(b + c)');
  assert.equal(fh('y = x^n'), 'y = x<sup>n</sup>');
  assert.equal(fh('y = x^k1'), 'y = x<sup>k<sub>1</sub></sup>', 'daraja — bitta identifikator');
  assert.equal(fh('y = x^(n + 1)'), 'y = x^(n + 1)', 'murakkab daraja o\'zgarmaydi');
  assert.equal(fh('y = x^2.5'), 'y = x^2.5', 'butun bo\'lmagan daraja o\'zgarmaydi');
  assert.equal(fh('y = x^-1'), 'y = x^−1');
  assert.equal(fh('y = x ^ 2'), 'y = x<sup>2</sup>');
  assert.equal(fh('y = x²'), 'y = x<sup>2</sup>');
  assert.equal(fh('y = (a + b)^2'), 'y = (a + b)<sup>2</sup>');
  assert.equal(fh('y = d0 + m1 + V0 + m0315'), 'y = d<sub>0</sub> + m<sub>1</sub> + V<sub>0</sub> + m<sub>0315</sub>');
  assert.equal(fh('y = x_loyiha + u_Rw + ρ_n'), 'y = x<sub>loyiha</sub> + u<sub>Rw</sub> + ρ<sub>n</sub>');
  assert.equal(fh('y = alpha + beta + gamma + delta + phi + theta + sigma + rho + mu + nu + epsilon'), 'y = α + β + γ + δ + φ + θ + σ + ρ + μ + ν + ε');
  assert.equal(fh('y = alpha_t * dt'), 'y = α<sub>t</sub> · dt');
  assert.equal(fh('y = alpha1 + u_alpha'), 'y = α<sub>1</sub> + u<sub>α</sub>');
  assert.equal(fh('y = alphabet'), 'y = alphabet', 'faqat butun nom almashtiriladi');
  assert.equal(fh('y = a / b'), 'y = a / b');
  assert.equal(fh('y  =  a   /   ( b + c )'), 'y  =  a   /   ( b + c )', 'bo\'sh joylar o\'zgarmaydi ("=" atrofida ham)');
  assert.equal(fh('y=a*b'), 'y=a·b');
  assert.equal(fh('y = ln(a) + log10(b) + cos(phi) + atan2(a; b)'), 'y = ln(a) + log10(b) + cos(φ) + atan2(a; b)', 'funksiya nomlari o\'zgarmaydi');
  assert.equal(fh('E = (I - 4) * 1.25 - Ce'), 'E = (I − 4) · 1.25 − Ce', 'sonlar manbadagidek');
  assert.equal(fh('y = 1,5 * a + 2e-3'), 'y = 1,5 · a + 2e-3', 'o\'nlik vergul va eksponenta saqlanadi');
  assert.equal(fh('y = √(a×b) ÷ c'), 'y = √(a·b) ÷ c');
  assert.equal(fh('y = √(a × b)'), 'y = √(a · b)');
  assert.equal(fh('a * b'), 'a · b', 'tenglik belgisisiz ifoda');
  assert.equal(fh('y = exp(-x) * e'), 'y = exp(−x) · e');
  assert.equal(identHTML('d0', escHtml), 'd<sub>0</sub>');
  assert.equal(identHTML('x_a_b', escHtml), 'x<sub>a_b</sub>');
  assert.equal(identHTML('25', escHtml), '25');
  assert.equal(identHTML('_x', escHtml), '_x');
  // e'lon qilingan kirish belgisi funksiya / o'zgarmas nomi bilan bir xil bo'lsa — o'zgaruvchi (dvigateldagi kabi)
  assert.equal(fh('y = e * 2', ['e']), 'y = e · 2');
});

test('xavfsizlik: har bir matn bo\'lagi escape qilinadi; teglar faqat <sub> / <sup>; tokenizator qabul qilmasa — xom matn escape bilan', () => {
  assert.equal(fh('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(fh('y = <script>alert(1)</script>'), escHtml('y = <script>alert(1)</script>'));
  assert.equal(fh('y = a & b'), 'y = a &amp; b');
  assert.equal(fh('y = x_<b>'), 'y = x<sub>&lt;b&gt;</sub>');
  assert.equal(fh('<img> = a * b'), '&lt;img&gt; = a · b', 'chap tomon (belgi) ham escape qilinadi');
  assert.equal(fh('<img src=x> = a * b'), '&lt;img src=x&gt; = a * b', 'ikki "=" — tokenizator qabul qilmaydi → xom matn');
  assert.equal(fh('y = "a" * b'), 'y = &quot;a&quot; · b');
  // tokenizator xatosi (ikki "=", yopilmagan belgi) → o'zgartirilmagan xom matn
  assert.equal(fh('a = b = c * d'), 'a = b = c * d');
  for (const bad of ['a = b = <i>', 'y = .', '= = =']) assert.equal(fh(bad), escHtml(bad.trim()), bad);
  // har qanday kirishda: natijada faqat <sub>, <sup> teglari
  const nasty = ['<b>x</b> = y*z', 'y = a<i>^2', 'y = sqrt(<u>)', "y = a'b * c", 'y = a\u0000b', 'σ = F / (pi * d0^2 / 4)<img>'];
  for (const s of [...nasty, ...templates.map(x => x.tpl.model.formula || '')]) {
    const tags = fh(s).match(/<[^>]*>/g) || [];
    assert.ok(tags.every(t => /^<\/?(sub|sup)>$/.test(t)), s + ' → ' + tags.join(' '));
  }
  // bo'sh / yo'q qiymat
  for (const v of ['', '   ', null, undefined]) assert.equal(fh(v), '');
  assert.equal(fh(42), '42');
});

test('har bir builtin shablon: ko\'rinish matni xom formuladan faqat belgilar bilan farq qiladi (hech narsa yo\'qolmaydi, qo\'shilmaydi)', () => {
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', phi: 'φ', theta: 'θ', sigma: 'σ', rho: 'ρ', mu: 'μ', nu: 'ν', epsilon: 'ε' };
  // mustaqil "soddalashtirish": bo'sh joy, indeks belgisi va belgilar almashtiruvlarini olib tashlab solishtirish
  const flat = s => s.replace(/\s+/g, '').replace(/\*/g, DOT).replace(/-/g, MINUS).replace(/sqrt/g, '√').replace(/\^/g, '').replace(/_/g, '')
    .replace(/[A-Za-z]+/g, w => (w === 'pi' ? 'π' : GREEK[w] || w));
  let shown = 0;
  for (const { tpl } of templates) {
    const raw = tpl.model.formula || '';
    if (!raw) continue;
    const html = formulaHTML(raw, { esc: escHtml, params: tpl.inputs.map(i => i.symbol) });
    const text = JSDOM.fragment(html).textContent;
    assert.equal(flat(text), flat(raw), tpl.id);
    assert.ok(!/[*]|sqrt|\bpi\b/.test(text), tpl.id + ': ' + text);
    assert.ok(!/(^|[^\de])-/.test(text), tpl.id + ': ASCII minus qolmagan');
    shown++;
  }
  assert.equal(shown, templates.filter(x => x.tpl.model.formula).length);
  assert.ok(shown >= 39);
});

test('ASOSIY: formulaHTML / karta / katalog chizilgandan keyin har bir builtin shablonning templateHashOf qiymati avvalgidek', async () => {
  const nodeHash = tpl => crypto.createHash('sha256').update(canonicalizeJcs(tpl), 'utf8').digest('hex');
  // 1) xeshlar chizishdan OLDIN — fayldan qayta o'qilgan (xotiradagi obyektga bog'liq emas) va templateHashOf bilan
  const disk = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/builtin', f), 'utf8'));
  const before = new Map();
  for (const { file, tpl } of templates) { before.set(tpl.id, await templateHashOf(tpl)); assert.equal(before.get(tpl.id), nodeHash(disk(file)), tpl.id); }
  const json = JSON.stringify(templates.map(x => x.tpl));
  // 2) chizish: formula, karta, filtrlar, katalog (uch tilda)
  const dict = k => k;
  for (const lang of ['uz', 'ru', 'en']) {
    const c = { t: dict, esc: escHtml, lang, exampleWords: [] };
    const entries = templates.map(x => ({ tpl: x.tpl, local: false }));
    for (const { tpl } of templates) { formulaHTML(tpl.model.formula, { esc: escHtml, params: tpl.inputs.map(i => i.symbol) }); V.cardFormulaHTML(tpl, c); V.cardHTML({ tpl, local: false }, c); }
    V.filtersHTML(entries, F.emptyFilters(), '', c);
    V.catalogHTML(entries, '', c, { ...F.emptyFilters(), mode: 'GUM_BOTTOM_UP' });
    V.catalogHTML(entries, '', c);
  }
  // 3) keyin: obyektlar bayt darajasida o'zgarmagan, xesh avvalgidek, fayllar bilan mos
  assert.equal(JSON.stringify(templates.map(x => x.tpl)), json);
  for (const { file, tpl } of templates) {
    assert.equal(await templateHashOf(tpl), before.get(tpl.id), tpl.id);
    assert.equal(nodeHash(disk(file)), before.get(tpl.id), tpl.id + ': fayl');
  }
  // 4) templates/validation/builtin.json dagi xeshlar ham shu (faylni qayta yaratish kerak emas)
  const vf = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/validation/builtin.json'), 'utf8'));
  assert.ok(vf.records.length >= 10);
  for (const r of vf.records) assert.equal(r.templateHash, before.get(r.templateId), r.templateId + ' / ' + r.testId);
});

test('npm run validate:templates -- --check toza o\'tadi (templates/validation/builtin.json qayta yaratilmagan)', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'scripts/template-validation.js'), '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.ok(typeof out === 'string');
});

test('formula.js: dvigatelning splitFormula / tokenize funksiyalaridan foydalanadi; DOM, window va saqlashga tegmaydi', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/ui/tpl/formula.js'), 'utf8');
  assert.match(src, /import \{ splitFormula, tokenize, FUNCS, FUNCS2 \} from '\.\.\/\.\.\/engine\/parser\.js';/);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.ok(/tokenize\(expr, params\)/.test(code) && /splitFormula\(raw\)/.test(code));
  assert.ok(!/\b(document|window|localStorage|innerHTML|eval|Function)\b/.test(code));
  for (const f of ['src/ui/tpl/filter.js', 'src/ui/tpl/formula.js']) assert.ok(!/\b(document|window|localStorage)\b/.test(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')), f);
});
