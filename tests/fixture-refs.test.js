/* Test misollaridagi kutilgan qiymatlar va kirish ma'lumotlari asl manba fayllariga
   mosligini qayta tekshirish (PLAN P01: "ko'chirilgan bo'lsa, qayta tekshirish skripti qoldiriladi").
   • .xlsx: expected / expectedDisplay dagi har bir "Varaq!Katak" Excel saqlagan qiymat bilan AYNAN teng;
     source.inputRefs dagi kirish ma'lumotlari modelSpec dagi qiymatlar bilan teng.
   • .docx: source.quotes dagi har bir iqtibos hujjat matnida bor. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadCases } = require('./cases/lib.js');
const { readRef } = require('./tools/excel-read.js');
const { docxParagraphs } = require('./tools/docx-text.js');

const ROOT = path.join(__dirname, '..');
const get = (obj, p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

for (const c of loadCases()) {
  const file = c.source && c.source.file;
  if (!file) continue;
  if (file.endsWith('.xlsx')) {
    const xlsx = path.basename(file);
    test(`${c.id}: kutilgan qiymatlar ${xlsx} kataklariga teng`, async () => {
      for (const [q, e] of Object.entries({ ...c.expected, ...prefix(c.expectedDisplay) })) {
        assert.equal(await readRef(xlsx, e.ref), e.value, `${q}: ${e.ref}`);
      }
    });
    test(`${c.id}: kirish ma'lumotlari ${xlsx} bilan bir xil`, async () => {
      for (const [p, ref] of Object.entries(c.source.inputRefs || {})) {
        const want = await readRef(xlsx, ref);
        let have = get(c.modelSpec.state, p);
        if (Array.isArray(want) && !Array.isArray(have)) have = [have];
        if (!Array.isArray(want) && Array.isArray(have) && have.length === 1) have = have[0];
        assert.deepEqual(have, want, `${p} ↔ ${ref}`);
      }
    });
  } else if (file.endsWith('.docx')) {
    test(`${c.id}: iqtiboslar ${path.basename(file)} matnida bor`, async () => {
      const paras = await docxParagraphs(path.join(ROOT, file));
      for (const q of c.source.quotes || []) assert.ok(paras.some(p => p.includes(q)), `topilmadi: ${q}`);
    });
  }
}

function prefix(obj) {
  return Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => ['display.' + k, v]));
}

/* ── P21: QUAM:2012 Kragten jadvallari (tests/fixtures/quam2012/) — qiymat ↔ katak ──
   • har qiymat: `text` (manbada bosilgan ko'rinish) = `value`; `tol` = oxirgi xonaning 1/2 birligi;
   • katak ↔ yo'l: kirish ustunlari C, D, … (2-qator — qiymat, 3-qator — standart noaniqlik); rows.<i>.* — o'sha ustun;
     y, u2, u — B ustuni;
   • pdftotext (poppler) o'rnatilgan bo'lsa — har `text` hujjatning ko'rsatilgan PDF betida bor (bo'lmasa — o'tkazib yuboriladi). */
{
  const { execFileSync } = require('node:child_process');
  const fs = require('node:fs');
  const { loadQuam, halfUnit, SOURCE } = require('./tools/quam-fixture.js');
  const COLS = 'CDEFGHIJKL';
  const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.abs(b);
  let pdftotext = true;
  try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (_) { pdftotext = false; }

  for (const fx of loadQuam()) {
    test(`${fx.id}: fixture maydonlari, katak havolalari va toleranslar (${fx.table})`, () => {
      assert.equal(fx.source, SOURCE);
      assert.ok(/^Appendix E\.2; Example A\d, Table A\d\.3$/.test(fx.clause) && fx.status === 'verified' && /^\d{4}-\d{2}-\d{2}$/.test(fx.transcribed), fx.file);
      assert.ok(Number.isInteger(fx.page.print) && Number.isInteger(fx.page.pdf) && fx.model.formula && fx.model.clause, fx.file);
      assert.ok(fs.existsSync(path.join(ROOT, fx.doc)), fx.doc);
      fx.inputs.forEach((inp, i) => {
        assert.equal(inp.cell, COLS[i] + '2', inp.name);
        assert.equal(inp.uCell, COLS[i] + '3', inp.name);
        assert.equal(Number(inp.text), inp.value, inp.cell);
        assert.equal(Number(inp.uText), inp.u, inp.uCell);
      });
      const seen = new Set();
      for (const x of fx.expected) {
        assert.ok(!seen.has(x.cell), `takror katak ${x.cell}`); seen.add(x.cell);
        assert.equal(Number(x.text), x.value, x.cell);
        assert.ok(close(x.tol, halfUnit(x.text)), `${x.cell}: tolerans ${x.tol} ≠ oxirgi xonaning 1/2 birligi ${halfUnit(x.text)}`);
        const m = /^rows\.(\d+)\.(d|d2)$/.exec(x.path);
        const col = x.cell[0];
        if (m) assert.equal(col, COLS[Number(m[1])], `${x.cell} ↔ ${x.path}`);
        else { assert.ok(['y', 'u2', 'u'].includes(x.path), x.path); assert.equal(col, 'B', `${x.cell} ↔ ${x.path}`); }
      }
      // bir xil yo'ldagi kataklar bir qatorda (masalan, barcha u(y, x_i) — 10-qator)
      for (const key of ['d', 'd2']) {
        const rowsOf = new Set(fx.expected.filter(x => x.path.endsWith('.' + key)).map(x => x.cell.slice(1)));
        assert.ok(rowsOf.size <= 1, `${key}: ${[...rowsOf]}`);
      }
    });
    test(`${fx.id}: qiymatlar hujjatning ${fx.page.pdf}-betida (bosma ${fx.page.print}) bor`, { skip: pdftotext ? false : 'pdftotext (poppler) o\'rnatilmagan' }, () => {
      const text = execFileSync('pdftotext', ['-f', String(fx.page.pdf), '-l', String(fx.page.pdf), '-layout', path.join(ROOT, fx.doc), '-'], { encoding: 'utf8' });
      assert.ok(text.includes(`Table ${fx.table.replace('Table ', '')}:`), fx.table);
      assert.ok(new RegExp(`Page ${fx.page.print}\\s*$`, 'm').test(text), `bosma bet ${fx.page.print}`);
      for (const s of [...fx.inputs.flatMap(i => [i.text, i.uText]), ...fx.expected.map(x => x.text)]) assert.ok(text.includes(s), `${fx.table}: "${s}" topilmadi`);
    });
  }
}
