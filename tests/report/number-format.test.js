/* P22-6a (audit UX-15; egasi qarori 2026-12-01): o'nlik ajratgich — FAQAT ko'rsatish qatlami.
   • src/report/number-format.js — sof funksiyalar;
   • `decimalSep: 'point'` (env.decimalSep = '.' yoki berilmagan): hisobot HTML'i P22-6a dan OLDINGI holat bilan BAYT darajasida
     bir xil — tayanch tests/report/point-mode.sha256.json (asos commit 9bddb64 da yaratilgan; tests/tools/report-snapshot.js);
   • vergul rejimi: son kataklarida o'nlik nuqta yo'q; sonlar orasida vergul bilan ajratilgan ro'yxat yo'q (';');
   • 9 etalon nuqta va 10-test (MCM intervali): vergul rejimidagi ko'rinish ',' → '.' dan keyin kanonik qiymat bilan AYNAN teng;
   • hisob, eksport (uc-calc/1, .xlsx, .csv) va dvigatel sozlamalari ajratgichga bog'liq emas. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const NF = require('../../src/report/number-format.js');
const E = require('../../src/engine/index.js');
const { createSections } = require('../../src/report/sections.js');
const { roundResult } = require('../../src/report/rounding.js');
const SNAP = require('../tools/report-snapshot.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const body = html => new JSDOM('<!doctype html><body>' + html + '</body>').window.document.body;
const dot = s => s.replace(/,/g, '.');
const ETALON = ['excel-density', 'excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3', 'excel-term-p1', 'excel-term-p2', 'excel-term-p3', 'excel-term-p4', 'excel-term-p5'];
const caseOf = id => require(`../cases/excel/${id}.json`);

test('localizeNumber: faqat ikki raqam orasidagi o\'nlik nuqta almashadi; ishora, daraja, ± va birlik saqlanadi; \'.\' da kirish AYNAN qaytadi', () => {
  assert.equal(NF.localizeNumber('1234.5678', ','), '1234,5678');
  assert.equal(NF.localizeNumber('−0.125', ','), '−0,125');
  assert.equal(NF.localizeNumber('-1.5e-7', ','), '-1,5e-7');
  assert.equal(NF.localizeNumber('3.952·10⁻⁷', ','), '3,952·10⁻⁷');
  assert.equal(NF.localizeNumber('0.018 ± 0.021', ','), '0,018 ± 0,021');
  assert.equal(NF.localizeNumber('12', ','), '12');
  assert.equal(NF.localizeNumber('∞', ','), '∞');
  assert.equal(NF.localizeNumber('—', ','), '—');
  assert.equal(NF.localizeNumber('5.', ','), '5.');              // raqamlar orasida emas — tegilmaydi
  const obj = '0.018 ± 0.021';
  assert.equal(NF.localizeNumber(obj, '.'), obj);
  assert.equal(NF.localizeNumber(obj, undefined), obj);
  assert.equal(NF.localizeNumber(obj, ';'), obj);                // noma'lum belgi — nuqta rejimi
});

test('resolveSep: auto — uz, ru: vergul; en (va boshqalar): nuqta; comma / point — tildan qat\'i nazar', () => {
  assert.equal(NF.resolveSep('auto', 'uz'), ',');
  assert.equal(NF.resolveSep('auto', 'ru'), ',');
  assert.equal(NF.resolveSep('auto', 'en'), '.');
  assert.equal(NF.resolveSep(undefined, 'uz'), ',');
  assert.equal(NF.resolveSep('auto', undefined), '.');
  for (const l of ['uz', 'ru', 'en']) { assert.equal(NF.resolveSep('comma', l), ','); assert.equal(NF.resolveSep('point', l), '.'); }
  assert.deepEqual([...NF.DECIMAL_SETTINGS], ['auto', 'comma', 'point']);
  assert.equal(NF.DEFAULT_DECIMAL_SETTING, 'auto');
});

test('ro\'yxat ajratgichi: vergul rejimida sonlar \';\' bilan ajratiladi; o\'nlik vergulga tegilmaydi; nuqta rejimida o\'zgarmaydi', () => {
  assert.equal(NF.listSep(','), ';');
  assert.equal(NF.listSep('.'), ',');
  assert.equal(NF.localizeList('n = 5, s = 0,12, G = 2,1 (α = 0,05)', ','), 'n = 5; s = 0,12; G = 2,1 (α = 0,05)');
  assert.equal(NF.localizeList('x̄ = 1,23, u = 0,4', ','), 'x̄ = 1,23; u = 0,4');
  assert.equal(NF.localizeList('95 %, k = 2', ','), '95 %; k = 2');
  assert.equal(NF.localizeList('n = 5, s = 0.12', '.'), 'n = 5, s = 0.12');
  assert.equal(NF.localizeCount(1000000, ','), '1 000 000');       // vergul mingliklarni ajratmaydi
  assert.equal(NF.localizeCount(999, ','), '999');
  assert.equal(NF.localizeCount(1000000, '.'), (1000000).toLocaleString());   // avvalgidek
});

test('NUQTA rejimi: hisobot HTML\'i P22-6a dan oldingi holat bilan BAYT darajasida bir xil (GUM, ko\'p chiqishli, regressiya, top-down, maxsus rejimlar, ko\'p nuqtali 4 shakl, MCM)', () => {
  const want = JSON.parse(fs.readFileSync(SNAP.OUT, 'utf8')).hashes;
  const got = SNAP.hashes();                                   // env.decimalSep berilmagan (standart '.')
  assert.ok(Object.keys(want).length >= 90, 'tayanch to\'liq emas');
  assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort());
  assert.deepEqual(Object.keys(want).filter(k => got[k] !== want[k]), []);
  assert.deepEqual(SNAP.hashes({ decimalSep: '.' }), got);     // aniq berilgan '.' ham xuddi shunday
  // har bir rejim tayanchda bor
  for (const k of ['/excel-density', '/excel-density#screen', '/jcgm100-h3', '/nordtest-tr537-nh4n', '/ufs-a1-nitrate-classical', '/aqa-e6-sarscov2', '/jcgm102-9-2-2-guf', '/multi-gas/test_report', '/multi-term/conformity', '/mc-gas-p2'])
    assert.ok(want[k], 'tayanchda yo\'q: ' + k);
});

test('VERGUL rejimi (uz, ru, en): son kataklarida o\'nlik nuqta yo\'q; nuqta rejimidan FAQAT ajratgich bilan farq qiladi', () => {
  const comma = SNAP.render({ decimalSep: ',' }, ['uz', 'ru', 'en']);
  const point = SNAP.render({ decimalSep: '.' }, ['uz', 'ru', 'en']);
  let cells = 0, changed = 0;
  for (const key of Object.keys(comma)) {
    const a = body(comma[key]), b = body(point[key]);
    for (const root of [a, b]) root.querySelectorAll('svg').forEach(e => { for (const n of [...e.querySelectorAll('*')]) if (!/^(text|title)$/.test(n.tagName)) for (const at of [...n.attributes]) n.removeAttribute(at.name); });
    const sel = 'td.num, td.cell-num, .hero-value, .hero-u, .kpi-value, [data-report-result], [data-mc-interval], [data-rg-eval-k], .pareto-share, .pareto-cum, svg text';
    const A = [...a.querySelectorAll(sel)], B = [...b.querySelectorAll(sel)];
    assert.equal(A.length, B.length, key);
    A.forEach((el, i) => {
      const t = el.textContent;
      cells++;
      if (t !== B[i].textContent) changed++;
      assert.doesNotMatch(t, /\d\.\d/, `${key}: son katagida o'nlik nuqta — ${t.trim().slice(0, 60)}`);
      // nuqta rejimidagi matn bilan faqat ajratgich (va ro'yxat ajratgichi) farq qiladi
      assert.equal(dot(t).replace(/;/g, '.'), dot(B[i].textContent).replace(/;/g, '.'), key);
    });
    // atributlar (data-*, SVG koordinatalari) ikkala rejimda bir xil — ularda doim nuqta
    const attrs = root => [...root.querySelectorAll('*')].flatMap(n => [...n.attributes].filter(at => at.name !== 'aria-label' && at.name !== 'title').map(at => `${n.tagName}.${at.name}=${at.value}`));
    assert.deepEqual(attrs(body(comma[key])), attrs(body(point[key])), key + ': atributlar');
  }
  assert.ok(cells > 5000 && changed > 2000, `qamrov: ${cells} katak, ${changed} tasi o'zgargan`);
});

test('VERGUL rejimi: sonlar orasida vergul bilan ajratilgan ro\'yxat yo\'q (regex); intervallar va ro\'yxatlar \';\' bilan', () => {
  const comma = SNAP.render({ decimalSep: ',' }, ['uz', 'ru', 'en']);
  const { loadCases } = require('../cases/lib.js');
  // foydalanuvchi kiritgan matnlar (manba nomlari, formula, birlik, belgilar) va me'yoriy havolalar tekshiruvga kirmaydi
  const userText = new Set();
  const collect = v => { if (typeof v === 'string') userText.add(v); else if (v && typeof v === 'object') Object.values(v).forEach(collect); };
  for (const c of loadCases()) if (c.modelSpec) collect(c.modelSpec);
  const strings = [...userText].filter(s => s.length >= 3 && /\d/.test(s)).sort((x, y) => y.length - x.length);
  const LIST = /\d,\s+(?:[^\s,;()]{1,14}\s*=\s*)?[-−+±]?\d/;        // "1,23, u = 0,4" yoki "1,2, 3,4"
  const bad = [];
  for (const [key, html] of Object.entries(comma)) {
    const root = body(html);
    root.querySelectorAll('svg, .finding-ref, .finding-why, .finding-fix, [data-report-refs], .report-refs, [data-mv-output] > td.mono').forEach(e => e.remove());
    let text = root.textContent.replace(/\s+/g, ' ');
    for (const s of strings) text = text.split(s.replace(/\s+/g, ' ')).join('§');
    text = text.replace(/ISO 28037:2026 \([^)]*\)/g, '§').replace(/\b[A-Z]\.\d+(\.\d+)*/g, '§')          // "(6-, 7-band; 10.2, 10.3)", "GUM H.2, 2-yondashuv"
      .replace(/§\s?\d+(\.\d+)*/g, '§').replace(/(\d{4}|\b[A-Z]{2,}|[a-z])[,;]? \d+(\.\d+)+(, \d+(\.\d+)*)*/g, '$1 §');   // band raqamlari: "101:2008 5.7, 5.8, 8.1"
    const m = LIST.exec(text);
    if (m) bad.push(`${key}: …${text.slice(Math.max(0, m.index - 30), m.index + 40)}…`);
  }
  assert.deepEqual(bad.slice(0, 10), []);
  // ijobiy nazorat: nuqta rejimida xuddi shu joylarda vergul bor edi (test haqiqatan nimanidir tekshiradi)
  const point = SNAP.render({ decimalSep: '.' }, ['uz']);
  assert.match(body(point['uz/mc-gas-p2']).textContent, /d_low = [\d.e-]+,\s+d_high/);
  assert.match(body(comma['uz/mc-gas-p2']).textContent, /d_low = [\d,e-]+;\s+d_high/);
  assert.match(body(comma['uz/excel-gas-p2']).textContent, /\(n = 3; ν = 2\)/);
});

test('9 etalon nuqta: vergul rejimidagi natija yozuvi \',\' → \'.\' dan keyin kanonik (nuqtali) yozuv bilan AYNAN teng; resultText kanonik qoladi', () => {
  for (const lang of ['uz', 'ru', 'en']) {
    const P = createSections(SNAP.envOf(lang, { decimalSep: '.' })), C = createSections(SNAP.envOf(lang, { decimalSep: ',' }));
    for (const id of ETALON) {
      const c = caseOf(id), r = E.evaluate(c.modelSpec), rr = roundResult(r.y, r.U, r.roundUp);
      assert.doesNotMatch(rr.resultText, /,/, id);                                  // hisobot qatlamining kanonik matni — nuqta bilan
      const p = P.statement(r), k = C.statement(r);
      assert.ok(p.includes(rr.resultText), `${id}: ${p}`);
      assert.ok(k.includes(rr.resultText.replace(/\./g, ',')), `${id}: ${k}`);
      assert.equal(dot(k), p, id);
      assert.doesNotMatch(k, /\d\.\d/, id);
      // natija kartasi, KPI, byudjet: sonlar soni va qiymati bir xil
      const nums = html => (body(html).textContent.match(/[-−]?\d+(?:[.,]\d+)?(?:e[-+]?\d+)?/g) || []).map(dot);
      for (const fn of ['heroCard', 'renderKPIs', 'renderBudget', 'renderInputs']) assert.deepEqual(nums(C[fn](r)), nums(P[fn](r)), `${id} ${fn}`);
      // yaxlitlangan y va U etalon (Excel) qiymatlaridan hisoblangan ko'rinish bilan bir xil — ajratgichni nuqtaga keltirib
      const want = roundResult(c.expected.y.value, c.expected.U.value, r.roundUp);
      assert.equal(dot(C.rounded(r).resultText), want.resultText, `${id}: ${c.expected.y.ref} / ${c.expected.U.ref}`);
    }
  }
});

test('10-test (gazoanalizator 2-nuqta, MCM intervali — qo\'llanma 9.1-jadval): vergul rejimidagi interval \',\' → \'.\' dan keyin manba qiymatiga tolerans ichida teng', () => {
  const c = caseOf('excel-gas-p2-mc');
  const mc = E.monteCarlo(c.modelSpec, { interval: c.run.interval, ...c.run.mc });
  const r = E.evaluate(c.modelSpec);
  const C = createSections(SNAP.envOf('uz', { decimalSep: ',' })), P = createSections(SNAP.envOf('uz', { decimalSep: '.' }));
  const span = S => body(S.mcLines(r, mc).join('<br>')).querySelector('[data-mc-interval="symmetric"]').textContent;
  const text = span(C);
  const m = /\[(-?\d+,\d+); (-?\d+,\d+)\]/.exec(text);
  assert.ok(m, text);                                                             // "[-0,0110; 0,0469]" — uchlar ';' bilan ajratilgan
  const [low, high] = [m[1], m[2]].map(x => Number(dot(x)));
  assert.ok(Math.abs(low - c.expected.interval.low) <= c.tolerance['interval.low'].abs + 5e-5, `quyi uch ${low} ↔ ${c.expected.interval.low} (${c.expected.interval.ref})`);
  assert.ok(Math.abs(high - c.expected.interval.high) <= c.tolerance['interval.high'].abs + 5e-5, `yuqori uch ${high} ↔ ${c.expected.interval.high}`);
  assert.equal(dot(text).replace(/ /g, ''), span(P).replace(/[ ,\s]/g, m => (m === ',' ? '' : m)).replace(/ /g, ''));
});

test('hisob va eksport ajratgichga bog\'liq emas: dvigatel va src/io number-format ni bilmaydi; laboratoriya sozlamasi dvigatelga o\'tmaydi', async () => {
  const uses = f => /number-format|decimalSep|localizeNumber|UCDecimal/.test(read(f));
  assert.deepEqual(walk('src/engine').filter(f => f.endsWith('.js') && uses(f)), []);
  assert.deepEqual(walk('src/io').filter(f => f.endsWith('.js') && uses(f)), []);                 // uc-calc/1, .xlsx, .csv — o'zgarmagan
  assert.doesNotMatch(read('src/report/rounding.js'), /number-format|localize/);                   // resultText kanonik
  const Store = await import('../../src/storage/index.js');
  assert.equal(Store.LAB_DEFAULTS.decimalSep, 'auto');
  assert.equal(Store.LAB_DEFAULTS.labType, '');
  for (const v of [{ decimalSep: 'comma', labType: 'testing' }, { decimalSep: 'point', labType: 'calibration' }, {}])
    assert.deepEqual(Store.labToEngineSettings({ ...Store.LAB_DEFAULTS, ...v }), Store.labToEngineSettings(Store.LAB_DEFAULTS));
  assert.deepEqual(Object.keys(Store.labToEngineSettings({})).sort(), ['P', 'kMethod', 'nuRule', 'rounding', 'secondOrder']);
  // hisob hujjati (uc-calc/1): ajratgich / laboratoriya turi maydoni yo'q; ikki rejimda bir xil hujjat
  const J = await import('../../src/io/calc-json.js');
  const spec = caseOf('excel-gas-p2').modelSpec;
  const doc = await J.buildCalcDoc({ id: 'calc-test', createdAt: '2026-12-02T00:00:00.000Z', input: spec, result: E.evaluate(spec) });
  assert.doesNotMatch(JSON.stringify(doc), /decimalSep|labType/);
  // kiritish maydonlari: vergul ham, nuqta ham avvalgidek qabul qilinadi (dvigatel toNum)
  assert.equal(E.toNum('0,25'), 0.25);
  assert.equal(E.toNum('0.25'), 0.25);
});

test('ekran: Calc.fmt / fmtSci joriy ajratgich bilan (window.UCDecimal); sozlama o\'zgarsa `decimalsepchange`; til almashsa auto qayta hisoblanadi', async () => {
  const src = read('src/js/calc.js');
  assert.match(src, /const fmt = \(v, dp\) => localizeNumber\(fmtRaw\(v, dp\), curSep\(\)\);/);
  assert.match(src, /const fmtSci = \(v, sig\) => localizeNumber\(fmtSciRaw\(v, sig\), curSep\(\)\);/);
  assert.match(src, /document\.dispatchEvent\(new CustomEvent\('decimalsepchange'/);
  assert.match(src, /window\.UCDecimal = UCDecimal;/);
  // natija ekrani bo'lim quruvchilarini joriy ajratgich bilan yaratadi va o'zgarganda qayta yaratadi
  const rep = read('src/js/report.js');
  assert.match(rep, /if \(!_sections \|\| _sectionsSep !== decSep\(\)\)/);
  assert.match(rep, /esc: escHtml, decimalSep: _sectionsSep,/);
  assert.match(read('src/js/app.js'), /addEventListener\('decimalsepchange', \(\) => \{ Table\.render\(\); TypeB\.render\(\); Results\.render\(\); \}\)/);
  for (const f of ['src/ui/regression/app.js', 'src/ui/topdown/app.js', 'src/ui/special/app.js']) assert.match(read(f), /addEventListener\('decimalsepchange', render\)/, f);
  // laboratoriya sozlamasi → UCDecimal.set (tpl/app.js::applyLab); kiritish maydonlari va data-* ga tegilmaydi
  assert.match(read('src/ui/tpl/app.js'), /window\.UCDecimal\.set\(l\.decimalSep\)/);
  // "Tushuntirish" bloki ham shu ajratgich bilan
  const { explain } = await import('../../src/ui/explain/model.js');
  const r = E.evaluate(caseOf('excel-gas-p2').modelSpec);
  const t = SNAP.envOf('uz').t;
  const a = explain(r, null, { t, decimalSep: ',' }).items.map(x => x.text).join(' | ');
  const b = explain(r, null, { t }).items.map(x => x.text).join(' | ');
  assert.match(a, /\d,\d/);
  assert.doesNotMatch(b, /\d,\d/);
  assert.equal(dot(a), dot(b));
});
