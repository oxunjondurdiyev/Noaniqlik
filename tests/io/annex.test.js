/* P22-9 — "Tushuntirish" ilovasi hisob hujjatiga (uc-calc/1) va uning xeshiga KIRMAYDI (egasi qarori 2026-12-01).
   jsdom; haqiqiy src/ui/io/app.js (JSON eksport aynan UCIO.calcDoc ni yozadi) va src/ui/report/app.js (belgi).
   Belgi (sessionStorage uc_report_doc_v1.explainAnnex) o'chiq / yoqilgan: hujjat matni va xesh bit darajasida bir xil;
   eksport → import (parseCalcDoc) → qayta hisob (reproduce) — bir xil; hujjatda ilova / belgi izi yo'q.
   Bitta va ko'p nuqtali GUM hisobi (gazoanalizator — Excel etaloni). Hisob o'zgarmagan. */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const L = require('../cases/lib.js');
const E = L.engine;
const F = require('../../src/report/findings.js');
const M = require('../../src/io/calc-meta.js');
const CJ = require('../../src/io/calc-json.js');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { reportBridge } = require('../ui/lib.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const caseOf = id => L.loadCases().find(c => c.id === id);
const META = { id: 'calc-p22-9-io', createdAt: '2026-12-03T10:00:00.000Z' };

let w, doc;
before(async () => {
  const dom = new JSDOM(INDEX, { url: 'https://example.test/', runScripts: 'outside-only' });
  w = dom.window; doc = w.document;
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.eval(read('src/js/state.js'));
  w.Calc = { ...E, roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, findingText: F.findingText, newMeta: M.newMeta, metaFor: M.metaFor, ...reportBridge };
  w.showToast = () => {};
  w.switchTab = () => {};
  w.eval(read('src/js/points.js'));
  w.eval(read('src/js/report.js'));
  w.Results.init();
  global.window = w; global.document = doc; global.CustomEvent = w.CustomEvent;
  await import(pathToFileURL(path.join(ROOT, 'src/ui/explain/app.js')).href);
  await import(pathToFileURL(path.join(ROOT, 'src/ui/report/app.js')).href);
  await import(pathToFileURL(path.join(ROOT, 'src/ui/io/app.js')).href);
});

function setAnnex(on) {
  const cb = doc.querySelector('[data-report-annex-toggle]');
  cb.checked = on;
  cb.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(w.UCReport.options().explainAnnex, on);
}
async function docText() {
  const d = await w.UCIO.calcDoc('gum');
  assert.ok(d && d.format === CJ.CALC_FORMAT && /^[0-9a-f]{64}$/.test(d.hash));
  return CJ.serializeCalcDoc(d);
}

const STATES = {
  single: () => {
    const spec = caseOf('excel-gas-p2').modelSpec;
    return { ...spec.state, points: [], currentPoint: null, calcMeta: META, combined: E.evaluate(spec) };
  },
  multi: () => {
    const pts = ['excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3'].map((id, i) => {
      const spec = caseOf(id).modelSpec;
      return { id: 'p' + (i + 1), label: String(i + 1), snapshot: spec.state, result: E.evaluate(spec), acceptances: {}, meta: { ...META, id: META.id + i } };
    });
    return { ...caseOf('excel-gas-p2').modelSpec.state, points: pts, currentPoint: 'p2', calcMeta: META, combined: pts[1].result };
  },
};

for (const [name, make] of Object.entries(STATES)) {
  test(`${name}: belgi o'chiq / yoqilgan — uc-calc/1 matni va xesh bit darajasida bir xil; eksport → import → qayta hisob bir xil`, async () => {
    w.appState.set({ template: null, acceptances: {}, ...make() });
    setAnnex(false);
    const off = await docText();
    setAnnex(true);
    const on = await docText();
    assert.equal(on, off, 'hujjat matni (xesh bilan) bir xil');
    assert.doesNotMatch(on, /explainAnnex|annex|report-annex|rf_annex|Tushuntirish/i, 'hujjatda ilova izi yo\'q');
    for (const text of [on, off]) {
      const parsed = await CJ.parseCalcDoc(text);
      assert.equal(parsed.ok, true, parsed.reason);
      assert.equal(await CJ.calcDocHash(parsed.doc), parsed.doc.hash, 'xesh tekshiruvi');
      const rep = CJ.reproduce(parsed, E.evaluate, E.ENGINE_VERSION);
      assert.equal(rep.identical, true, JSON.stringify(rep).slice(0, 300));         // bit darajasida
      assert.equal(rep.sameEngine, true);
      if (name === 'multi') assert.equal(parsed.points.length, 3);
    }
    setAnnex(false);
  });
}

test('manba kodi: hisob hujjati (src/io/) va JSON eksport ko\'prigi ilova belgisini bilmaydi', () => {
  for (const f of ['src/io/calc-json.js', 'src/io/canonical.js', 'src/ui/io/app.js'].filter(f => fs.existsSync(path.join(ROOT, f)))) {
    assert.doesNotMatch(read(f), /explainAnnex|uc_report_doc_v1|annex/i, f);
  }
});
