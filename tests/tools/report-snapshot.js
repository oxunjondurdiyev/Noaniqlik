#!/usr/bin/env node
/* TESTS/TOOLS/REPORT-SNAPSHOT.JS — hisobot HTML'ining barmoq izi (P22-6a, o'nlik ajratgich).
   Maqsad: `decimalSep: 'point'` (env.decimalSep = '.') da hisobot bo'limlari HTML'i P22-6a dan OLDINGI holat bilan
   BAYT darajasida bir xil ekanini isbotlash. Tayanch fayl — tests/report/point-mode.sha256.json — o'nlik ajratgich kodi
   yozilishidan OLDIN (asos commit 9bddb64) shu skript bilan yaratilgan.
     node tests/tools/report-snapshot.js --write     # tayanchni qayta yozish
     node tests/tools/report-snapshot.js --check     # solishtirish (npm test ham tekshiradi: tests/report/number-format.test.js)
   Qayta yozish FAQAT src/report/ markup'i ATAYLAB o'zgarganda (engine-hash --write bilan birga; CHANGELOG da "faqat
   ko'rinish") — o'nlik ajratgich kodi (src/report/number-format.js va uning chaqiruvlari) o'zgargan commit'da EMAS.
   Lug'at matni barmoq iziga KIRMAYDI ("kalit-aks" muhiti — envOf): atama / uslub tahriri tayanchni buzmaydi.
   Qamrov: tests/cases dagi Monte-Karlodan boshqa barcha misollar (GUM, ko'p chiqishli, regressiya, top-down, maxsus
   rejimlar); GUM uchun ekran bo'limlari ham (natija kartasi, KPI, byudjet, kirishlar, qadamlar);
   ko'p nuqtali hisobot (gazoanalizator, termometr) × 4 shakl; qat'iy M li MCM bo'limi. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'tests', 'report', 'point-mode.sha256.json');
const LANGS = ['uz', 'ru', 'en'];
const I18N = ['i18n.js', 'i18n-ext.js', 'i18n-engine.js', 'i18n-templates.js', 'i18n-regression.js', 'i18n-topdown.js', 'i18n-special.js',
  'i18n-linter.js', 'i18n-io.js', 'i18n-report.js', 'i18n-lab.js', 'i18n-pt.js', 'i18n-p20.js'];

let DICT = null;
function dict() {
  if (DICT) return DICT;
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  DICT = dom.window.eval(I18N.map(f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8')).join('\n;\n') + '\n;TRANSLATIONS');
  return DICT;
}
/* Muhit. `lang` berilsa — haqiqiy lug'at (o'nlik vergul rejimini tekshirish uchun). Berilmasa — "kalit-aks" lug'ati:
   t(kalit) = kalit + lug'atdagi o'rinbosarlar ({P}, {v} …), ya'ni barmoq izi matn TAHRIRIGA (atama, uslub) bog'liq emas,
   lekin qolipga qo'yiladigan har bir son HTML da qoladi. Shu sabab lug'at o'zgarsa tayanch qayta yozilmaydi. */
function envOf(lang, extra) {
  const { escHtml } = require('../../src/ui/escape.js');
  const D = dict();
  const real = k => (D[lang][k] !== undefined ? D[lang][k] : (D.en[k] !== undefined ? D.en[k] : k));
  const echo = k => { const v = D.uz[k]; return v === undefined ? k : k + [...new Set(String(v).match(/\{\w+\}/g) || [])].sort().join(''); };
  return { t: lang ? real : echo, esc: escHtml, ...(extra || {}) };
}

const REQ = { labName: 'Namuna laboratoriyasi', labAddress: 'Toshkent', accreditation: 'O\'ZAK.KL.0000', reportNo: 'K-001', issueDate: '2026-11-18', customer: 'Buyurtmachi MChJ',
  item: 'Gazoanalizator', itemId: '№ 123', method: 'C75.QM', place: 'laboratoriya', activityDate: '2026-11-17', conditions: '20 °C', traceability: 'PGS GSO 9751',
  authorizedBy: 'Rahbar', authorizedRole: 'Bo\'lim boshlig\'i' };
const GAS = ['excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3'];
const TERM = ['excel-term-p1', 'excel-term-p2', 'excel-term-p3', 'excel-term-p4', 'excel-term-p5'];
const GUARD = { decisionRule: 'guard_band', guardR: 1, decisionStatement: 'non_binary', agreement: 'Shartnoma 15' };

/**
 * Barcha ko'rinishlar: { kalit: html }.
 * @param {object} [extraEnv]  createSections muhitiga qo'shimcha (masalan { decimalSep: ',' })
 */
function render(extraEnv, langs) {
  const E = require('../../src/engine/index.js');
  const { loadCases, engine } = require('../cases/lib.js');
  const { runCase } = require('../crossbrowser/core.js');
  const { createSections } = require('../../src/report/sections.js');
  const { summaryRows } = require('../../src/report/summary.js');
  const FM = require('../../src/report/forms.js');
  const out = {};
  const cases = loadCases().filter(c => c.modelSpec && (c.run || {}).method !== 'monteCarlo');
  const results = cases.map(c => { try { return { c, r: runCase(engine, c).r }; } catch (e) { return { c, r: null }; } }).filter(x => x.r && !x.r.error);
  for (const lang of (langs || [''])) {
    const env = envOf(lang, extraEnv);
    const S = createSections(env);
    for (const { c, r } of results) {
      const method = (c.run || {}).method || 'evaluate';
      const key = `${lang}/${c.id}`;
      if (method === 'regression') out[key] = S.regressionSection(r, { print: true, residualTable: true });
      else if (method === 'topdown') out[key] = r.format ? S.topdownSection(r, { print: true }) : '';
      else if (method === 'path') out[key] = S.specialSection(r, { print: true });
      else if (r.mode === 'MULTIVARIATE') out[key] = S.multivariateSection(r, { print: true }) + S.multivariateSection(r, {});
      else {
        const snap = c.modelSpec.state;
        out[key] = S.pointDetail(r, snap, '', null, undefined, {});
        out[key + '#screen'] = [S.heroCard(r), S.renderKPIs(r), JSON.stringify(S.kpiTiles(r)), S.renderInputs(r), S.renderBudget(r), S.budgetPareto(r),
          S.renderCorrelation(r), S.renderSteps(r), S.renderVerify(r), S.confLines(r).join('\n'), S.mcmSection(r, {})].join('\n<!-- -->\n');
      }
    }
    // ko'p nuqtali hisobot × 4 shakl
    const specOf = (id, patch) => { const s = JSON.parse(JSON.stringify(require(`../cases/excel/${id}.json`).modelSpec)); Object.assign(s.state.settings, patch); return s; };
    const points = ids => ids.map((id, i) => { const spec = specOf(id, GUARD); return { id: 'p' + (i + 1), label: `${i + 1}`, snapshot: spec.state, result: E.evaluate(spec), acceptances: {} }; });
    for (const [name, ids] of [['gas', GAS], ['term', TERM]]) {
      const rows = summaryRows(points(ids), false);
      for (const form of FM.REPORT_FORMS) out[`${lang}/multi-${name}/${form}`] = FM.buildReport({ form, lang: lang || 'uz', env, sections: S, requisites: REQ, mode: 'GUM', rows, uniformK: false });
    }
    // MCM bo'limi (qat'iy M — tez; urug' standart)
    const spec = specOf('excel-gas-p2', {});
    const r = E.evaluate(spec);
    const mc = E.monteCarlo(spec, { mode: 'fixed', M: 20000 });
    out[`${lang}/mc-gas-p2`] = S.mcLines(r, mc).join('\n') + S.mcFindingsHtml(mc, { print: true }) + S.mcmSection(r, { print: true, mc }) + S.pointDetail(r, spec.state, '', null, undefined, { mc });
  }
  return out;
}

const sha = s => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
function hashes(extraEnv, langs) {
  const r = render(extraEnv, langs);
  return Object.fromEntries(Object.keys(r).sort().map(k => [k, sha(r[k])]));
}

module.exports = { render, hashes, envOf, OUT, LANGS, REQ };

if (require.main === module) {
  const h = hashes();
  if (process.argv.includes('--write')) {
    fs.writeFileSync(OUT, JSON.stringify({ _note: 'node tests/tools/report-snapshot.js --write — qo\'lda tahrirlanmaydi', count: Object.keys(h).length, hashes: h }, null, 1) + '\n');
    console.log(`${Object.keys(h).length} ta ko'rinish → ${path.relative(ROOT, OUT)}`);
  } else {
    const want = JSON.parse(fs.readFileSync(OUT, 'utf8')).hashes;
    const bad = [...new Set([...Object.keys(want), ...Object.keys(h)])].filter(k => want[k] !== h[k]);
    console.log(bad.length ? `FARQ: ${bad.length}\n  ${bad.slice(0, 20).join('\n  ')}` : `mos: ${Object.keys(h).length}`);
    process.exit(bad.length ? 1 : 0);
  }
}
