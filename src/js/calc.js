/* ═══════════════════════════════════════════════════════════════
   CALC.JS — brauzer uchun yupqa moslik qatlami (P03).
   Hisoblash: src/engine/ (sof ES modullar, docs/ENGINE_API.md).
   Yaxlitlash va ko'rsatish: src/report/ (hisobot qatlami).
   Bu fayl `<script type="module">` sifatida yuklanadi va P00 dagi `window.Calc`
   API'sini saqlaydi (table.js, typeB.js, points.js, report.js, app.js uchun).
   Eslatma: Calc.evaluate natijasida endi Uround/yround/resultText YO'Q —
   ular hisobot qatlamida Calc.roundResult(y, U, roundUp) orqali olinadi.
═══════════════════════════════════════════════════════════════ */
import * as engine from '../engine/index.js';
import { roundResult, roundHalfAway, roundUpAway } from '../report/rounding.js';
import { fmt as fmtRaw, fmtSci as fmtSciRaw } from '../report/format.js';
import { localizeNumber, localizeList, localizeCount, listSep, resolveSep, DECIMAL_SETTINGS, DEFAULT_DECIMAL_SETTING } from '../report/number-format.js';
import { newMeta, metaFor } from '../io/calc-meta.js';
import { createSections } from '../report/sections.js';
import { summaryRows, vectorSummaryRows, isVectorResult } from '../report/summary.js';
import { buildReport, REPORT_FORMS, DEFAULT_FORM, requisiteFields, formForLabType, resolveForm } from '../report/forms.js';
import { footerModel, qrSvg } from '../report/footer.js';
import { cleanRequisites, splitRequisites, missingRequisites, validLogo, MAX_LOGO_BYTES } from '../report/requisites.js';
import { buildCalcDoc } from '../io/calc-json.js';
import { loadQr } from '../io/vendor.js';
import { findingsBlockHTML, findingsStatus, findingText, watermarkHTML, criticalMarkHTML, reportMarks, modelKindText } from '../report/findings.js';

/* ─── P22-6a: o'nlik ajratgich (egasi qarori 2026-12-01) — FAQAT ko'rsatish ───────────────────────────
   Sozlama: laboratoriya sozlamasi `decimalSep` ('auto' | 'comma' | 'point'; src/ui/tpl/app.js o'rnatadi);
   'auto' — til bo'yicha (uz, ru — vergul; en — nuqta). Hisobga, eksportga (uc-calc/1, .xlsx, .csv), data-* atributlariga
   va kiritish maydonlariga ta'sir QILMAYDI. O'zgarganda — `decimalsepchange` hodisasi (ekranlar qayta chiziladi). */
let decimalSetting = DEFAULT_DECIMAL_SETTING;
const curLang = () => (window.i18n && window.i18n.lang) || 'uz';
const curSep = () => resolveSep(decimalSetting, curLang());
const UCDecimal = Object.freeze({
  setting: () => decimalSetting,
  sep: curSep,
  set(value) {
    const before = curSep();
    decimalSetting = DECIMAL_SETTINGS.includes(value) ? value : DEFAULT_DECIMAL_SETTING;
    if (curSep() !== before) document.dispatchEvent(new CustomEvent('decimalsepchange', { detail: { sep: curSep() } }));
  },
  number: text => localizeNumber(text, curSep()),
  list: text => localizeList(text, curSep()),
  count: n => localizeCount(n, curSep()),
  listSep: () => listSep(curSep()),
});
window.UCDecimal = UCDecimal;
// ekrandagi sonlar (jadval, B tur, natija) — joriy ajratgich bilan; xom ko'rinish — fmtRaw / fmtSciRaw
const fmt = (v, dp) => localizeNumber(fmtRaw(v, dp), curSep());
const fmtSci = (v, sig) => localizeNumber(fmtSciRaw(v, sig), curSep());

const Calc = Object.freeze({
  ENGINE_VERSION: engine.ENGINE_VERSION,
  evaluate: engine.evaluate,
  monteCarlo: engine.monteCarlo,
  MC_DEFAULTS: engine.MC_DEFAULTS,
  MC_LIMITS: engine.MC_LIMITS,
  DIST_PARAMS: engine.DIST_PARAMS,
  typeA: engine.typeA,
  typeAx: engine.typeAx,
  typeB: engine.typeB,
  getDivisor: engine.getDivisor,
  getDivisorLabel: engine.getDivisorLabel,
  DIVISORS: engine.DIVISORS,
  splitFormula: engine.splitFormula,
  compile: engine.compile,
  coverageFactor: engine.coverageFactor,
  correlation: engine.correlation,
  pairKey: engine.pairKey,
  conformity: engine.conformity,
  multiPointCoverage: engine.multiPointCoverage,
  valueOrExpr: engine.valueOrExpr,
  toNum: engine.toNum,
  // birliklar (P04: UI dagi o'lchamlik ogohlantirishi)
  parse: engine.parse,
  parseUnit: engine.parseUnit,
  analyzeDimensions: engine.analyzeDimensions,
  dimText: engine.dimText,
  // P05a: linter (natijada result.findings; eski saqlangan natijalar uchun Calc.lint(spec, result))
  lint: engine.lint,
  lintReported: engine.lintReported,
  // P20: LPU → MCM qaror qoidasi (result.mcm) — holat va M5
  kragten: engine.kragten,   // P21: Kragten usuli — LPU bilan solishtirish ko'rinishi (evaluate natijasiga tegmaydi)
  lintMcm: engine.lintMcm, mcmState: engine.mcmState, mcmMissing: engine.mcmMissing, mcmRequired: engine.mcmRequired, mcmUnsupported: engine.mcmUnsupported, mcmList: engine.mcmList, physicalBoundsOf: engine.physicalBoundsOf, MCM_THRESHOLDS: engine.MCM_THRESHOLDS,
  FINDING_CODES: engine.FINDING_CODES,
  MIN_ACCEPT_COMMENT: engine.MIN_ACCEPT_COMMENT,
  validateAcceptance: engine.validateAcceptance,
  MODEL_KINDS: engine.MODEL_KINDS,
  MC_SEED: engine.MC_SEED,
  // P05b: hisob identifikatori (eksport va hisobot xeshi bir xil bo'lishi uchun)
  newMeta, metaFor,
  // hisobot qatlami
  createSections, summaryRows, vectorSummaryRows, isVectorResult, buildReport, REPORT_FORMS, DEFAULT_FORM, requisiteFields, formForLabType, resolveForm, footerModel, qrSvg,
  cleanRequisites, splitRequisites, missingRequisites, validLogo, MAX_LOGO_BYTES, buildCalcDoc, loadQr,
  decide: engine.decide, decisionPreset: engine.decisionPreset, GUARD_PRESETS: engine.GUARD_PRESETS, DECISION_RULES: engine.DECISION_RULES,
  roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, fmtRaw, fmtSciRaw,
  findingsBlockHTML, findingsStatus, findingText, watermarkHTML, criticalMarkHTML, reportMarks, modelKindText,
});

window.Calc = Calc;
export default Calc;
