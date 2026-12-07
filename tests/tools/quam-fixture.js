/* P21: EURACHEM/CITAC QUAM:2012 jadvallaridan ko'chirilgan Kragten misollari (tests/fixtures/quam2012/) uchun yordamchi.
   QUAM — ochiq hujjat (docs/references/EURACHEM_CITAC_QUAM_2012.pdf). Fixture'da har qiymat yonida jadval katagi (`cell`)
   va manbada bosilgan ko'rinishi (`text`); tolerans — oxirgi ko'rsatilgan xonaning 1/2 birligi (halfUnit) — "o'tsin" deb
   kengaytirilmaydi: farq → tests/cases/DISCREPANCIES.md. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'fixtures', 'quam2012');
const SOURCE = 'EURACHEM/CITAC QUAM:2012';

function loadQuam() {
  return fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort().map(f => ({ file: f, ...JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) }));
}

/** Manbada bosilgan son matnining oxirgi xonasi 1/2 birligi: "0.05816" → 5e-6; "9.72E-9" → 5e-12; "15" → 0.5 */
function halfUnit(text) {
  const m = /^-?(\d+)(?:\.(\d+))?(?:E([+-]?\d+))?$/.exec(String(text));
  if (!m) throw new Error('son matni emas: ' + text);
  return 0.5 * Math.pow(10, (m[3] ? Number(m[3]) : 0) - (m[2] ? m[2].length : 0));
}

/** Fixture → dvigatel kirishi: har kirishga bitta qiymat va bitta B tur manba — normal, k = 1 (u(x_i) = jadvaldagi qiymat) */
function specOf(fx) {
  return {
    format: 'calc-state/v2',
    state: {
      params: fx.inputs.map(i => i.name),
      measurements: Object.fromEntries(fx.inputs.map(i => [i.name, [i.value]])),
      directions: [],
      model: { formula: fx.model.formula, unit: '' },
      settings: { paired: false, P: 0.9545, kMethod: 'k2' },
      covB: {},
      typeB: fx.inputs.map(i => ({ name: `u(${i.name}) — ${fx.table} ${i.uCell}`, param: i.name, halfWidth: i.u, distribution: 'normal', k: 1 })),
    },
  };
}

const pick = (o, p) => p.split('.').reduce((a, k) => (a === null || a === undefined ? undefined : a[k]), o);

module.exports = { loadQuam, halfUnit, specOf, pick, DIR, SOURCE };
