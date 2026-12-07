/* P21 — Kragten usuli hisobot qatlamida (src/report/sections.js::kragtenLine / kragtenTable / kragtenView / kragtenPrint;
   src/report/forms.js::gumBody). Egasi qarori (R-29): solishtirish ko'rinishi — LPU natijasi, hisobot holati va hisob hujjati
   o'zgarmaydi. Qoidalar:
   • bitta qator — byudjet asosnomasi VA kalibrlash sertifikati ilovasida, byudjet jadvalidan keyin; to'liq jadval — FAQAT
     byudjet asosnomasida; sinov protokoli va muvofiqlik bayonoti — o'zgarmagan (Kragten izi yo'q);
   • kragten xatoda — qator chiqmaydi; o.kragten berilmagan pointDetail — avvalgidek (bayt darajasida);
   • sonlar o'nlik ajratgich bilan (vergul rejimi); inline uslub yo'q (XAV-01);
   • qiymatlar manbadan: QUAM:2012 Table A1.3 (tests/fixtures/quam2012/A1.3.json). */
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
const SNAP = require('../tools/report-snapshot.js');
const { loadQuam, specOf } = require('../tools/quam-fixture.js');

const ROOT = path.join(__dirname, '..', '..');
const frag = html => new JSDOM(`<!doctype html><body>${html}</body>`).window.document.body;
const A1 = loadQuam().find(f => f.id === 'QUAM-A1.3');
const a1 = () => { const spec = specOf(A1); const r = E.evaluate(spec); return { spec, r, k: E.kragten(spec, r) }; };
const gasPoints = () => ['excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3'].map((id, i) => {
  const spec = JSON.parse(JSON.stringify(require(`../cases/excel/${id}.json`).modelSpec));
  return { id: 'p' + (i + 1), label: String(i + 1), snapshot: spec.state, result: E.evaluate(spec), acceptances: {} };
});
const build = (form, lang, extra, more) => {
  const env = SNAP.envOf(lang, extra);
  return FM.buildReport({ form, lang, env, sections: createSections(env), requisites: SNAP.REQ, mode: 'GUM', rows: summaryRows(gasPoints(), false), uniformK: false, ...(more || {}) });
};

test('QUAM A1 (Table A1.3): qator — u(c) = 0,8633 va LPU bilan nisbiy farq −0,046 % (manba qiymatlaridan)', () => {
  const { r, k } = a1();
  const S = createSections(SNAP.envOf('en'));
  const line = frag(S.kragtenLine(r, k)).textContent;
  assert.match(line, /Kragten method/);
  assert.ok(line.includes(E.KRAGTEN_REF), line);
  assert.ok(line.includes('u(c) = 0.8633'), line);               // √0,74529 (B11) = 0,8633 → manbada 0,9 (B13)
  assert.ok(line.includes('-0.046 %'), line);
  // jadval: har kirish — bitta qator; ustunlar — QUAM jadvalidagi kabi
  const t = frag(S.kragtenTable(r, k, 'print-table')).querySelector('table');
  assert.equal(t.querySelectorAll('tbody tr[data-kragten-row]').length, 3);
  assert.equal(t.querySelectorAll('thead th[scope="col"]').length, 6);
  assert.ok(t.querySelector('caption.visually-hidden').textContent.length > 10);
  const cells = [...t.querySelector('[data-kragten-row="P"]').children].map(c => c.textContent);
  assert.deepEqual(cells, ['P', '0.9999', '0.00005800', '1002.75788', '0.05816', '0.003383']);   // C9 = 1002.75788; C10 = 0.05816; C11 = 0.00338
  assert.equal(t.querySelector('[data-kragten-row="V"]').children[4].textContent, '-0.7014');    // E10 = −0.70140 (belgili)
  assert.equal(t.querySelector('[data-kragten-total] td:last-child').textContent, '0.7453');     // B11 = 0.74529
  assert.equal(t.querySelectorAll('[data-kragten-corr]').length, 0);
});

test('ekran ko\'rinishi: jadval, u(y) Kragten, u_c LPU, nisbiy farq, izoh; 2-tartibli hadlar izohi faqat kerak bo\'lganda', () => {
  const { r, k } = a1();
  const S = createSections(SNAP.envOf('uz'));
  const el = frag(S.kragtenView(r, k));
  assert.ok(el.querySelector('.kragten-wrap table[data-kragten-table]'));
  assert.match(el.querySelector('[data-kragten-u]').textContent, /Kragten usuli = 0\.8633/);
  assert.match(el.querySelector('[data-kragten-lpu]').textContent, /LPU = 0\.8637/);
  assert.match(el.querySelector('[data-kragten-rel]').textContent, /Nisbiy farq = -0\.046 %/);
  const note = el.querySelector('[data-kragten-note]').textContent;
  assert.ok(note.includes(E.KRAGTEN_REF) && note.includes(E.KRAGTEN_NOTE_REF) && /natija LPU bo'yicha/.test(note), note);
  assert.ok(!/\d\s*%/.test(note), 'izohda son chegara yo\'q');
  assert.equal(el.querySelector('[data-kragten-second]'), null);
  // 2-tartibli hadlar u_c ga kiritilgan (JCGM 100:2008 H.1)
  const c = require('../cases/jcgm100/jcgm100-h1-2nd.json');
  const r2 = E.evaluate(c.modelSpec), k2 = E.kragten(c.modelSpec, r2);
  const el2 = frag(S.kragtenView(r2, k2));
  assert.match(el2.querySelector('[data-kragten-second]').textContent, /2-tartibli hadlar/);
});

test('korrelyatsiya hadi jadvalda alohida qatorda (E.2.7)', () => {
  const c = require('../cases/excel/excel-density.json');
  const r = E.evaluate(c.modelSpec), k = E.kragten(c.modelSpec, r);
  assert.ok(k.corr.length > 0);
  const t = frag(createSections(SNAP.envOf('uz')).kragtenTable(r, k, 'data-table'));
  assert.equal(t.querySelectorAll('[data-kragten-corr]').length, k.corr.length);
  assert.match(t.querySelector('[data-kragten-corr]').textContent, /Korrelyatsiya hadi .*↔.*r = -?\d\.\d{4}/);
});

test('qo\'llanmaslik sabablari: ko\'rinadigan matn (uch tilda), bosmada — bo\'sh', () => {
  for (const lang of ['uz', 'ru', 'en']) {
    const S = createSections(SNAP.envOf(lang));
    const texts = [
      S.kragtenReason({ error: 'kragten_unsupported', reason: 'multi_output' }), S.kragtenReason({ error: 'kragten_unsupported', reason: 'implicit' }),
      S.kragtenReason({ error: 'kragten_unsupported', reason: 'mode' }), S.kragtenReason({ error: 'kragten_unsupported', reason: 'spec_mismatch' }),
      S.kragtenReason({ error: 'kragten_unsupported', reason: 'no_result' }), S.kragtenReason({ error: 'kragten_undefined_at_shift', detail: 'x' }), S.kragtenReason({ error: 'negative_variance', value: -1 }),
    ];
    for (const t of texts) assert.ok(t && !/^kr_/.test(t) && !/\{\w+\}/.test(t), `${lang}: ${t}`);
    assert.equal(new Set(texts).size, texts.length, lang);
    assert.ok(texts[5].includes('x + u(x)'), texts[5]);
    const el = frag(S.kragtenView({ symbol: 'y' }, { error: 'kragten_undefined_at_shift', detail: '<b>x</b>' }));
    assert.equal(el.querySelector('[data-kragten-error]').dataset.kragtenError, 'kragten_undefined_at_shift');
    assert.equal(el.querySelector('b'), null, 'escape');
    assert.equal(S.kragtenPrint({ symbol: 'y' }, { result: { error: 'negative_variance' }, table: true }), '');
    assert.equal(S.kragtenPrint({ symbol: 'y' }, { result: null, table: true }), '');
    assert.equal(S.kragtenLine({ symbol: 'y' }, { error: 'kragten_unsupported' }), '');
  }
});

test('shakllar: qator — byudjet asosnomasi va sertifikat ilovasida (har nuqtada); jadval — faqat byudjet asosnomasida; qolgan ikki shaklda iz yo\'q', () => {
  const by = form => frag(build(form, 'uz'));
  const cert = by('calibration_certificate'), budget = by('budget');
  for (const d of [cert, budget]) {
    const lines = [...d.querySelectorAll('[data-report-kragten="line"]')];
    assert.equal(lines.length, 3);
    for (const p of [...d.querySelectorAll('[data-report-point]')]) {
      const line = p.querySelector('[data-report-kragten="line"]');
      assert.ok(line, 'har nuqtada');
      assert.match(line.textContent, /^Kragten usuli bo'yicha tekshiruv \(EURACHEM\/CITAC QUAM:2012 Appendix E\.2\): u\(E\) = \S+ % об\.; LPU bilan nisbiy farq -?\d+\.\d{3} %$/);
      // byudjet jadvalidan KEYIN
      const tables = [...p.querySelectorAll('table.print-table')];
      const budgetTable = tables.find(t => t.querySelector('.row-total [data-nu-eff]'));
      assert.ok(budgetTable.compareDocumentPosition(line) & 4, 'qator byudjet jadvalidan keyin');
    }
  }
  assert.equal(cert.querySelectorAll('[data-kragten-table]').length, 0);
  assert.equal(cert.querySelectorAll('[data-report-kragten="table"]').length, 0);
  assert.equal(budget.querySelectorAll('[data-kragten-table]').length, 3);
  assert.equal(budget.querySelectorAll('[data-kragten-note]').length, 3);
  for (const form of ['test_report', 'conformity']) assert.ok(!/kragten/i.test(build(form, 'uz')), form);
  // har nuqta — o'z natijasi bilan
  assert.equal(new Set([...budget.querySelectorAll('[data-kragten-u]')].map(e => e.textContent)).size, 3);
});

test('barmoq izlari: Kragten FAQAT ko\'p nuqtali byudjet asosnomasi va sertifikat ilovasini o\'zgartiradi; pointDetail (extra.kragten siz) — Kragtensiz', () => {
  const html = SNAP.render();
  const withK = Object.keys(html).filter(k => /kragten/i.test(html[k])).sort();
  assert.deepEqual(withK, ['/multi-gas/budget', '/multi-gas/calibration_certificate', '/multi-term/budget', '/multi-term/calibration_certificate']);
  const want = JSON.parse(fs.readFileSync(SNAP.OUT, 'utf8')).hashes;
  assert.deepEqual(SNAP.hashes(), want);
  // extra.kragten berilsa — faqat qo'shiladi: qolgan HTML bayt darajasida o'sha
  const { spec, r, k } = a1();
  const S = createSections(SNAP.envOf(''));
  const plain = S.pointDetail(r, spec.state, '', null, undefined, {});
  const line = S.pointDetail(r, spec.state, '', null, undefined, { kragten: { result: k, table: false } });
  const full = S.pointDetail(r, spec.state, '', null, undefined, { kragten: { result: k, table: true } });
  assert.equal(line.replace(S.kragtenPrint(r, { result: k, table: false }), ''), plain);
  assert.equal(full.replace(S.kragtenPrint(r, { result: k, table: true }), ''), plain);
  assert.equal(S.pointDetail(r, spec.state, '', null, undefined, { kragten: { result: { error: 'kragten_unsupported', reason: 'mode' }, table: true } }), plain);
});

test('kragten xatoda qator chiqmaydi (o.kragtenSpec mos kelmagan kirish qaytarsa); hisobot holati va qolgan mazmun o\'zgarmaydi', () => {
  const ok = build('budget', 'uz');
  const bad = build('budget', 'uz', undefined, { kragtenSpec: () => ({ params: ['q'], measurements: { q: [1] }, model: { formula: '' } }) });
  assert.ok(!/kragten/i.test(bad));
  const status = h => frag(h).querySelector('[data-report-frame]').dataset.reportStatus;
  assert.equal(status(ok), status(bad));
  const strip = h => { const d = frag(h); d.querySelectorAll('[data-report-kragten], [data-kragten-table]').forEach(e => e.remove()); [...d.querySelectorAll('p.print-note')].filter(p => p.querySelector('[data-kragten-u], [data-kragten-lpu], [data-kragten-rel], [data-kragten-note], [data-kragten-second]')).forEach(e => e.remove()); return d.textContent.replace(/\s+/g, ' '); };
  assert.equal(strip(ok), strip(bad));
  // o.kragtenSpec — har nuqtaning o'z nusxasi bilan chaqiriladi
  const seen = [];
  build('calibration_certificate', 'uz', undefined, { kragtenSpec: (snap, r) => { seen.push([snap.model.formula, r.y]); return snap; } });
  assert.equal(seen.length, 3);
  assert.equal(new Set(seen.map(x => x[1])).size, 3);
  // QORALAMA sabablari Kragtenga bog'liq emas
  const env = SNAP.envOf('uz');
  const o = { form: 'budget', lang: 'uz', env, sections: createSections(env), requisites: SNAP.REQ, mode: 'GUM', rows: summaryRows(gasPoints(), false) };
  assert.deepEqual(FM.draftReasons(o), FM.draftReasons({ ...o, kragtenSpec: () => null }));
});

test('o\'nlik vergul rejimi: Kragten qatori va jadvalidagi sonlar vergul bilan; nuqta rejimida — nuqta', () => {
  const comma = frag(build('budget', 'uz', { decimalSep: ',' }));
  const point = frag(build('budget', 'en', { decimalSep: '.' }));
  const line = comma.querySelector('[data-report-kragten="line"]').textContent;
  assert.match(line, /u\(E\) = \d+,\d+ % об\.; LPU bilan nisbiy farq -?\d+,\d{3} %$/);
  for (const td of comma.querySelectorAll('[data-kragten-table] td.num')) assert.ok(!/\d\.\d/.test(td.textContent), td.textContent);
  assert.ok([...comma.querySelectorAll('[data-kragten-table] td.num')].some(td => /\d,\d/.test(td.textContent)));
  assert.match(comma.querySelector('[data-kragten-rel]').textContent, /= -?\d+,\d{3} %/);
  for (const td of point.querySelectorAll('[data-kragten-table] td.num')) assert.ok(!/\d,\d/.test(td.textContent), td.textContent);
  assert.match(point.querySelector('[data-report-kragten="line"]').textContent, /relative difference from LPU -?\d+\.\d{3} %$/);
  // korrelyatsiya koeffitsiyenti ham
  const c = require('../cases/excel/excel-density.json');
  const r = E.evaluate(c.modelSpec), k = E.kragten(c.modelSpec, r);
  assert.match(frag(createSections(SNAP.envOf('uz', { decimalSep: ',' })).kragtenTable(r, k, 'data-table')).querySelector('[data-kragten-corr]').textContent, /r = -?\d,\d{4}/);
});

test('XAV-01: Kragten HTML\'ida inline uslub yo\'q; CSS — sinflar va tokenlar (qattiq rang yo\'q); src/report src/ui ni import qilmaydi', () => {
  const html = build('budget', 'uz') + createSections(SNAP.envOf('uz')).kragtenView(a1().r, a1().k);
  const parts = html.split('data-report-kragten="line"').slice(1).join('') + html.split('kragten-table')[1];
  assert.ok(!/\sstyle=|<style/i.test(parts));
  const css = fs.readFileSync(path.join(ROOT, 'src/css/results.css'), 'utf8');
  const block = css.slice(css.indexOf('P21: Kragten'), css.indexOf('/* ─── Byudjet'));
  assert.ok(block.includes('.kragten-line') && !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(block), block);
  for (const f of ['src/report/sections.js', 'src/report/forms.js', 'src/engine/kragten.js']) assert.ok(!/from\s+['"][^'"]*\/ui\//.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f);
});

test('bosma shrift qoidalari: Kragten jadvali — .print-table (10 pt), qatorlar — .print-note (11 pt)', () => {
  const d = frag(build('budget', 'uz'));
  assert.ok(d.querySelector('[data-kragten-table]').classList.contains('print-table'));
  assert.ok(d.querySelector('[data-report-kragten="line"]').classList.contains('print-note'));
  assert.ok([...d.querySelectorAll('[data-kragten-u]')].every(e => e.parentElement.classList.contains('print-note')));
});
