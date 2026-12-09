/* ═══════════════════════════════════════════════════════════════
   EVALUATE.JS — GUM baholashi: y = f(x1…xN), A/B tur, korrelyatsiya, c_i,
   u_c, ν_eff, k, U, byudjet, 2-tartibli hadlar diagnostikasi, o'lchamlik tahlili.
   Natija YAXLITLANMAYDI (yaxlitlash — src/report/rounding.js, CLAUDE.md).
═══════════════════════════════════════════════════════════════ */
import { ENGINE_VERSION } from './version.js';
import { isBlank, toNum, pairKey } from './util.js';
import { splitFormula, parse, compileAst } from './parser.js';
import { typeA, typeAx, correlation } from './typeA.js';
import { typeB, valueOrExpr, distParamError } from './typeB.js';
import { coverage, DEFAULT_NU_RULE } from './coverage.js';
import { sensitivities, higherDerivatives, secondOrderTerms } from './sensitivity.js';
import { conformity, pendingConformity, MODEL_KINDS } from './conformity.js';
import { lint } from './linter/index.js';
import { decide, decisionInput } from './decision.js';
import { parseUnit, analyzeDimensions, dimEqual, dimText } from './units.js';
import { normalize } from './spec.js';
import { cmcCheck as cmcTableCheck, cmcCheckRows } from './lab/cmc.js';
import { evaluateRegression, REGRESSION_FORMAT } from './regression/index.js';
import { evaluateTopDown, TOPDOWN_FORMAT } from './topdown/index.js';
import { evaluateSampling, SAMPLING_FORMAT } from './sampling/index.js';
import { evaluateQualitative, QUALITATIVE_FORMAT } from './qualitative/index.js';
import { evaluateMicro, MICRO_FORMAT } from './micro/index.js';
import { evaluateMedical, MEDICAL_FORMAT } from './medical/index.js';
import { evaluateMultivariate, isMultiOutput, MULTIVARIATE_MODE } from './multivariate/lpu.js';
import { evaluateImplicit, isImplicit } from './multivariate/implicit.js';
import { evaluatePT, PT_FORMAT } from './pt/index.js';
import { evaluateValidation, VALIDATION_FORMAT } from './validation/index.js';
import { mcmDecision, physicalBoundsOf } from './mcm-decision.js';

const DEFAULT_NONLIN_THRESHOLD = 0.01; // 1 % (PLAN P03 5-band; laboratoriya sozlamasi)

/** Model formulasini tayyorlash: { f, ast, symbol, formulaText } yoki { error } */
export function prepareModel(state) {
  const params = state.params || [];
  const model = state.model || {};
  const { symbol: lhs, expr } = splitFormula(model.formula);
  if (!expr) {
    if (params.length !== 1) return { error: 'need_formula' };
    const only = params[0];
    return { f: e => e[only], ast: null, symbol: only, formulaText: only, expr: '' };
  }
  let ast;
  try { ast = parse(expr, params); }
  catch (err) { return { error: 'bad_formula', detail: String(err.message || '').replace(/^unknown:/, '') }; }
  return { f: compileAst(ast), ast, symbol: lhs || 'y', formulaText: expr, expr };
}

/**
 * To'liq GUM baholashi.
 * @param {object} spec  modelSpec ('uc-model/1' | {format:'calc-state/v2', state} | calc-state obyekti)
 * @returns {object} result (docs/ENGINE_API.md) yoki { error: code, detail }
 */
export function evaluate(spec) {
  // P12: PT va usul validatsiyasi — o'z topilmalari bilan (GUM linteri qo'llanmaydi); qolgan yo'llar o'zgarmagan
  if (spec && spec.format === PT_FORMAT) return evaluatePT(spec);
  if (spec && spec.format === VALIDATION_FORMAT) return evaluateValidation(spec);
  const result = evaluateCore(spec);
  // P05a: metrologik linter — hisobni o'zgartirmaydi, faqat result.findings ni to'ldiradi (docs/LINTER_RULES.md).
  // result.warnings — eski maydon, bir versiya davomida moslik uchun qoladi (deprecated, 2.4.0).
  if (result && !result.error) {
    if (result.mode === MULTIVARIATE_MODE) {
      // P07: har bir chiqishning o'z topilmalari + vektor natija qoidalari (MV1); daraja bo'yicha saralanadi
      const order = { error: 0, warning: 1, info: 2 };
      const own = result.outputFindings || [];
      delete result.outputFindings;
      result.findings = own.concat(lint(spec, result)).sort((a, b) => order[a.severity] - order[b.severity]);
    } else result.findings = lint(spec, result);
  }
  return result;
}

function evaluateCore(spec) {
  // P08: REGRESSION rejimi alohida format bilan — bir o'lchamli GUM yo'li o'zgarmagan
  if (spec && spec.format === REGRESSION_FORMAT) return evaluateRegression(spec);
  if (spec && spec.format === TOPDOWN_FORMAT) return evaluateTopDown(spec); // P09
  // P10: maxsus rejimlar
  if (spec && spec.format === SAMPLING_FORMAT) return evaluateSampling(spec);
  if (spec && spec.format === QUALITATIVE_FORMAT) return evaluateQualitative(spec);
  if (spec && spec.format === MICRO_FORMAT) return evaluateMicro(spec);
  if (spec && spec.format === MEDICAL_FORMAT) return evaluateMedical(spec);
  const norm = normalize(spec);
  if (norm.error) return { error: norm.error, detail: norm.detail };
  const state = norm.state;
  // P07: vektor chiqish (JCGM 102:2011 §6.2). Bitta chiqishda — quyidagi (o'zgarmagan) yo'l.
  // P07b: oshkor bo'lmagan model h(Y, X) = 0 (JCGM 102:2011 §6.3) — faqat state.implicit berilganda
  if (isImplicit(state)) return evaluateImplicit(state, st => evaluate(st));
  if (isMultiOutput(state)) return evaluateMultivariate(state, st => evaluate(st));

  const params   = state.params || [];
  const model    = state.model || {};
  const settings = state.settings || {};
  const paired   = settings.paired !== false;
  const P        = Number(settings.P) || 0.9545;
  const methods  = settings.typeA || {};
  const dirs     = state.directions || [];
  const nuRule   = settings.nuRule || DEFAULT_NU_RULE;

  // 1. Model. Ref: JCGM 100:2008 §4.1.1, §4.1.4
  const mdl = prepareModel(state);
  if (mdl.error) return mdl;
  const { f, ast, symbol, formulaText, expr } = mdl;

  // 2–3. Kirish bahosi va A tur. Ref: JCGM 100:2008 §4.2
  const inputs = [];
  for (const p of params) {
    const opt = { ...(methods[p] || {}), dirs };
    const ta = typeAx(state.measurements ? state.measurements[p] : [], opt);
    if (!ta) return { error: 'need_data', detail: p };
    inputs.push({ name: p, ...ta });
  }
  const means = {};
  inputs.forEach(inp => { means[inp.name] = inp.mean; });

  // 4. B tur (yarim kenglik kirish o'rtachalaridan ifoda bo'lishi mumkin). Ref: JCGM 100:2008 §4.3
  const comps = [];
  for (const c of (state.typeB || [])) {
    let a;
    try { a = valueOrExpr(c.halfWidth, params, means); }
    catch (_) { return { error: 'bad_halfwidth', detail: c.name }; }
    // P06: parametrli taqsimotlar (trapetsiya β, egri trapetsiya d). Ref: JCGM 101:2008 §6.4.3, §6.4.4
    if (distParamError(a, c.distribution, c)) return { error: 'bad_dist_param', detail: c.name };
    const std  = typeB(a, c.distribution, c.k, c);
    const mult = (c.sensitivity === undefined || c.sensitivity === null || c.sensitivity === '') ? 1 : Number(c.sensitivity) || 0;
    const param = params.includes(c.param) ? c.param : params[0];
    const nuB = toNum(c.nu);
    // Ref: JCGM 100:2008 G.4.2 — B tur ν_i ko'rsatilmasa ∞ (aniq ma'lum deb)
    comps.push({ ...c, param, a, std, mult, u: Math.abs(mult) * std, nu: isFinite(nuB) && nuB > 0 ? nuB : Infinity });
  }
  // ↑/↓ o'qishlardan histerezis: to'g'ri burchakli, yarim kenglik h/2. Ref: JCGM 100:2008 §4.3.7
  inputs.forEach(inp => {
    if (inp.directional && inp.h > 0) {
      const a = inp.h / 2;
      comps.push({ name: 'hysteresis', auto: true, param: inp.name, a, halfWidth: a, distribution: 'rect',
                   std: a / Math.sqrt(3), mult: 1, u: a / Math.sqrt(3), nu: Infinity });
    }
  });

  // 5. Har bir kirishning standart noaniqligi u²(x_i) = u_A² + Σ u_B². Ref: JCGM 100:2008 §5.1.2
  inputs.forEach(inp => {
    const own = comps.filter(c => c.param === inp.name);
    inp.uB2 = own.reduce((a, c) => a + c.u * c.u, 0);
    inp.uB  = Math.sqrt(inp.uB2);
    inp.u   = Math.sqrt(inp.uA * inp.uA + inp.uB2);
  });

  // 6. Baho va sezgirlik koeffitsiyentlari. Ref: JCGM 100:2008 §4.1.4, §5.1.3
  const y = f(means);
  if (!isFinite(y)) return { error: 'formula_eval' };
  const sens = sensitivities(ast, f, inputs);
  const warnings = [];
  inputs.forEach((inp, i) => {
    const s = sens[i];
    inp.c = s.c;
    inp.cMethod = s.method;
    inp.cNumeric = s.cNum;
    if (s.method === 'none') warnings.push({ code: 'c_nan', param: inp.name });
    else if (s.method === 'numeric') warnings.push({ code: 'c_numeric', param: inp.name });
    else if (s.mismatch) warnings.push({ code: 'c_mismatch', param: inp.name, value: s.cNum });
    if (inp.c === 0 && s.method !== 'none') warnings.push({ code: 'c_zero', param: inp.name });
  });

  // 7. Kirishlar orasidagi korrelyatsiya. Ref: JCGM 100:2008 §5.2.2 (Eq. 13, 14), §5.2.3 (Eq. 17), F.1.2
  const covB = state.covB || {};
  const pairs = [];
  for (let i = 0; i < inputs.length; i++) {
    for (let j = i + 1; j < inputs.length; j++) {
      const a = inputs[i], b = inputs[j];
      const rA   = paired ? correlation(a.rowVals, b.rowVals) : 0;
      const covA = rA * a.uA * b.uA;
      const cB   = toNum(covB[pairKey(a.name, b.name)]);
      const cov  = covA + (isFinite(cB) ? cB : 0);
      // Ref: JCGM 100:2008 §5.2.2, Eq. (14): r = u(x_i,x_j)/(u(x_i)u(x_j)), −1 ≤ r ≤ +1 (C.3.6)
      if (cov !== 0 && !(a.u > 0 && b.u > 0)) return { error: 'bad_correlation', detail: pairKey(a.name, b.name) };
      const r    = (a.u > 0 && b.u > 0) ? cov / (a.u * b.u) : 0;
      if (Math.abs(r) > 1 + 1e-9) return { error: 'bad_correlation', detail: pairKey(a.name, b.name), value: r };
      pairs.push({ a: a.name, b: b.name, rA, covA, covB: isFinite(cB) ? cB : 0, cov, r,
                   term: 2 * a.c * b.c * cov, termA: 2 * a.c * b.c * covA });
    }
  }

  // 8. Yig'indi dispersiya (1-tartibli). Ref: JCGM 100:2008 §5.1.2 Eq. (10), §5.2.2 Eq. (13)
  const varNoCorr = inputs.reduce((s, inp) => s + (inp.c * inp.u) ** 2, 0);
  const corrSum   = pairs.reduce((s, p) => s + p.term, 0);
  const uc2First  = varNoCorr + corrSum;
  // Manfiy dispersiya — kovariatsiya matritsasi musbat yarim aniqlanmagan (C.3.6) → xato (PLAN P03 6-band)
  if (uc2First < -1e-12 * (varNoCorr + Math.abs(corrSum))) return { error: 'negative_variance', value: uc2First };

  // 9. 2-tartibli hadlar — diagnostika; standartda u_c ga QO'SHILMAYDI. Ref: JCGM 100:2008 §5.1.2 Note
  let secondOrder = null;
  if (ast) {
    const hd = higherDerivatives(ast, f, inputs, sens);
    const so = secondOrderTerms(inputs.map(i => i.c), hd.H, hd.T3, inputs.map(i => i.u));
    const u2 = so.u2;
    const threshold = isFinite(toNum(settings.nonlinThreshold)) ? toNum(settings.nonlinThreshold) : DEFAULT_NONLIN_THRESHOLD;
    const base = Math.max(0, uc2First);
    const index = base > 0 ? u2 / base : (u2 > 0 ? Infinity : 0);
    secondOrder = {
      u2, index, threshold, numeric: hd.numeric,
      terms: so.terms.map(t => ({ a: inputs[t.i].name, b: inputs[t.j].name, value: t.value })),
      included: settings.secondOrder === true,
      // Manbadagi haqiqiylik sharti: har bir X_i normal, korrelyatsiyasiz
      validCondition: pairs.every(p => p.cov === 0),
    };
    if (Math.abs(index) > threshold) warnings.push({ code: 'nonlinear', value: (index * 100).toPrecision(3) });
  }
  const uc2 = Math.max(0, uc2First + (secondOrder && secondOrder.included ? secondOrder.u2 : 0));
  const uc  = Math.sqrt(uc2);
  const ucNoCorr = Math.sqrt(varNoCorr);

  // 10. Welch–Satterthwaite (B tur: ko'rsatilmasa ν = ∞). Ref: JCGM 100:2008 G.4.1 Eq. (G.2b), G.4.2
  let denom = inputs.reduce((s, inp) =>
    s + (isFinite(inp.nu) && inp.uA > 0 ? Math.pow(inp.c * inp.uA, 4) / inp.nu : 0), 0);
  comps.forEach(cm => {
    if (isFinite(cm.nu)) {
      const ci = inputs.find(i => i.name === cm.param).c;
      denom += Math.pow(ci * cm.u, 4) / cm.nu;
    }
  });
  const nuEff = denom > 0 ? Math.pow(uc, 4) / denom : Infinity;

  // 11. Qamrov koeffitsiyenti va kengaytirilgan noaniqlik. Ref: JCGM 100:2008 §6.2.1, §6.3, G.4.1 (Q-1(a))
  const kMethod = settings.kMethod === 'k2' ? 'k2' : 'nu';
  // Ref: EA-4/02 M:2022 §5 — k = 2 (qat'iy)
  const cov = kMethod === 'k2' ? { k: 2, nuUsed: nuEff, rule: nuRule, distribution: 'k2' } : coverage(P, nuEff, nuRule);
  const k = cov.k;
  const U = k * uc;
  if (isFinite(nuEff) && nuEff < 1 && kMethod === 'nu') warnings.push({ code: 'nu_lt1', value: nuEff.toPrecision(3) });

  // Byudjet. Ref: EA-4/02 M:2022 §7 (noaniqlik byudjeti jadvali)
  const budget = [];
  inputs.forEach(inp => {
    if (inp.n > 1 || inp.method === 2) {
      budget.push({ kind: 'A', name: inp.name, param: inp.name, dist: 'normal', n: inp.n, method: inp.method,
                    directional: inp.directional, nu: inp.nu, u: inp.uA, c: inp.c, contrib: (inp.c * inp.uA) ** 2 });
    }
    comps.filter(cm => cm.param === inp.name).forEach(cm => {
      budget.push({ kind: 'B', name: cm.name, auto: !!cm.auto, param: inp.name, dist: cm.distribution, unit: cm.unit,
                    nu: cm.nu, u: cm.u, c: inp.c, contrib: (inp.c * cm.u) ** 2,
                    // P11: reestrdan tanlangan manba (sertifikat nusxasi) va drift manbasi asosi — faqat hisobot uchun
                    ...(cm.registry && typeof cm.registry === 'object' ? { registry: { ...cm.registry } } : {}),
                    ...(cm.drift && typeof cm.drift === 'object' ? { drift: { ...cm.drift } } : {}),
                    // P27a: regressiyadan olingan x₀ (nusxa yozuvi — src/engine/regression/link.js) — faqat hisobot va linter uchun
                    ...(cm.regression && typeof cm.regression === 'object' ? { regression: { ...cm.regression } } : {}) });
    });
  });
  pairs.forEach(p => {
    if (p.cov !== 0) {
      budget.push({ kind: 'corr', name: p.a + ' ↔ ' + p.b, param: '', dist: '',
                    u: p.cov, c: 2 * inputs.find(i => i.name === p.a).c * inputs.find(i => i.name === p.b).c,
                    contrib: p.term });
    }
  });
  if (secondOrder && secondOrder.included && secondOrder.u2 !== 0) {
    budget.push({ kind: 'second', name: '2nd order', param: '', dist: '', u: null, c: null, contrib: secondOrder.u2 });
  }
  budget.forEach(row => {
    row.ui = row.kind === 'corr' || row.kind === 'second' ? null : Math.abs(row.c) * row.u;
    row.share = uc2 > 0 ? row.contrib / uc2 * 100 : 0;
  });

  // 12. Tekshiruv — GUM H.2, 2-yondashuv: har bir juftlangan qatordan y_i (faqat oddiy A tur)
  let verify = null;
  const n0 = inputs[0].n;
  const plain = inputs.every(inp => inp.method === 1 && !inp.directional);
  const rowsOk = paired && expr && plain && inputs.every(inp => inp.n === n0) && n0 > 1 &&
    inputs[0].rowVals.every((_, r) => {
      const fin = inputs.map(inp => isFinite(inp.rowVals[r]));
      return fin.every(Boolean) || !fin.some(Boolean);
    });
  if (rowsOk) {
    const ys = [];
    inputs[0].rowVals.forEach((v, r) => {
      if (!isFinite(v)) return;
      const env = {};
      inputs.forEach(inp => { env[inp.name] = inp.rowVals[r]; });
      ys.push(f(env));
    });
    if (ys.every(isFinite)) {
      const st = typeA(ys);
      const varA = inputs.reduce((s, inp) => s + (inp.c * inp.uA) ** 2, 0) + pairs.reduce((s, p) => s + p.termA, 0);
      const uAformula = Math.sqrt(Math.max(0, varA));
      verify = { ys, mean: st.mean, uAdirect: st.uA, uAformula,
                 diffPct: st.uA > 0 ? (uAformula - st.uA) / st.uA * 100 : 0 };
    }
  }

  // Muvofiqlik, keltirilgan xato, CMC. MPE byudjetga KIRMAYDI (CLAUDE.md)
  // Model turi (RISKS R-07, P05a): natija — ko'rsatish xatosi E = X − X_ref ('error') yoki kattalik qiymati Y
  // nominal bilan ('value'). Ko'rsatilmagan ('unknown') bo'lsa |y| xato deb FARAZ QILINMAYDI — muvofiqlik
  // bayonoti berilmaydi (conf.pending), foydalanuvchidan tanlov so'raladi. y, u_c, k, U ga ta'sir yo'q.
  const modelKind = MODEL_KINDS.includes(settings.modelKind) ? settings.modelKind : 'unknown';
  const nominal = toNum(settings.nominal);
  // deviation — MPE bilan solishtiriladigan og'ish: E ('error') yoki Y − Y_nom ('value'); aks holda null
  const deviation = modelKind === 'error' ? y : (modelKind === 'value' && isFinite(nominal) ? y - nominal : null);
  let conf = null;
  if (!isBlank(settings.mpe)) {
    let mpe;
    try { mpe = Math.abs(valueOrExpr(settings.mpe, params, means)); }
    catch (_) { return { error: 'bad_mpe' }; }
    conf = deviation !== null ? conformity(deviation, U, mpe) : pendingConformity(U, mpe, modelKind === 'value' ? 'nominal' : 'model_kind');
  }
  // Qaror qoidasi (P05b). Ref: JCGM 106:2012 §7–8; ILAC G8:09/2019 §4.2, §5.2; ISO/IEC 17025:2017 §7.1.3, §7.8.6
  // (ILAC G8 §2.3, §2.6–2.7 dagi iqtiboslar bo'yicha). Chegara yoki qoida berilmagan bo'lsa bayonot berilmaydi
  // (decision.pending) — foydalanuvchidan so'raladi. `conf` (P00: oddiy / himoyalangan w = U) moslik uchun o'zgarmagan.
  let decision = null;
  const dIn = decisionInput(settings, { y, uc, U, mpe: conf ? conf.mpe : null, modelKind, nominal });
  if (dIn) {
    if (dIn.spec) {
      const d = decide(dIn.spec);
      decision = d.error ? { pending: null, error: d.error, detail: d.detail || null, lower: dIn.spec.lower, upper: dIn.spec.upper }
                         : { ...d, pending: null, agreement: isBlank(settings.agreement) ? '' : String(settings.agreement).trim() };
    } else {
      decision = { pending: dIn.pending, lower: dIn.lower === undefined ? null : dIn.lower, upper: dIn.upper === undefined ? null : dIn.upper };
    }
  }
  const range = toNum(settings.range);
  // keltirilgan xato γ = |og'ish| / diapazon · 100 — og'ish (E yoki Y − Y_nom) ma'lum bo'lsagina (R-07)
  const gamma = isFinite(range) && range > 0 && deviation !== null ? Math.abs(deviation) / range * 100 : null;

  // O'lchamlik tahlili (ixtiyoriy; birliksiz eski hisoblar — faqat eslatma). Ref: JCGM GUM-6:2020 §5.5 (kattaliklar hisobi; algoritm — loyiha, manba misoli yo'q)
  const notes = [];
  const unitsIn = state.units || {};
  const parsedUnits = {};
  params.forEach(p => { const u = parseUnit(unitsIn[p]); if (u) parsedUnits[p] = u; });
  const units = { checked: false, output: null };
  if (Object.keys(parsedUnits).length === 0) {
    notes.push({ code: 'units_unchecked' });
  } else {
    units.checked = Object.keys(parsedUnits).length === params.length;
    if (!units.checked) notes.push({ code: 'units_partial' });
    const dims = ast ? analyzeDimensions(ast, parsedUnits) : { dim: parsedUnits[params[0]] ? parsedUnits[params[0]].dim : null, problems: [] };
    const err = dims.problems.find(p => p.severity === 'error');
    if (err) return { error: err.code, detail: err.detail };
    dims.problems.forEach(p => warnings.push({ code: p.code, value: p.detail }));
    units.output = dims.dim ? dimText(dims.dim) : null;
    const outU = parseUnit(model.unit);
    if (dims.dim && outU && !dimEqual(dims.dim, outU.dim)) {
      warnings.push({ code: 'unit_output', value: `${model.unit} [${dimText(outU.dim)}] ≠ [${dimText(dims.dim)}]` });
    }
    // c_i·u(x_i): B komponent birligi kirish birligiga mos bo'lishi kerak (ko'paytuvchi 1 bo'lsa)
    comps.forEach(cm => {
      if (cm.auto || cm.mult !== 1) return;
      const iu = parsedUnits[cm.param], cu = parseUnit(cm.unit);
      if (iu && cu && !dimEqual(iu.dim, cu.dim)) {
        warnings.push({ code: 'unit_budget', param: cm.param, value: `${cm.name}: ${cm.unit} ≠ ${unitsIn[cm.param]}` });
      }
    });
  }

  // Ogohlantirishlar (CLAUDE.md: U = 0 va U < CMC ogohlantirishsiz chiqmaydi)
  inputs.forEach(inp => inp.warnings.forEach(w => warnings.push({ code: w, param: inp.name })));
  let cmc = toNum(settings.cmc);
  // P11: CMC jadvali qatori (hisobda saqlangan nusxa) — CMC(X) avtomatik topiladi; qo'lda kiritilgan settings.cmc dan ustun.
  // X diapazondan tashqarida bo'lsa CMC bilan solishtirilmaydi (linter L2: outside_scope). U avtomatik almashtirilmaydi.
  // Ref: ILAC P14:09/2020 §4.2 (CMC ni ifodalash usullari), §5.5 (U ≥ CMC)
  let cmcInfo = null;
  // settings.cmcRows (massiv) — bir kattalikning barcha diapazon qatorlari: X ga mos qator avtomatik topiladi;
  // settings.cmcRow — bitta qator.
  const cmcRows = Array.isArray(settings.cmcRows) && settings.cmcRows.length ? settings.cmcRows : null;
  const checkCmc = (xv) => (cmcRows ? cmcCheckRows(cmcRows, xv, U) : cmcTableCheck(settings.cmcRow, xv, U));
  if (cmcRows || (settings.cmcRow && typeof settings.cmcRow === 'object')) {
    let cx = NaN;
    if (!isBlank(settings.cmcX)) {
      try { cx = valueOrExpr(settings.cmcX, params, means); }
      catch (_) { return { error: 'bad_cmc_x' }; }
    }
    if (!isFinite(cx)) {
      const first = cmcRows ? cmcRows[0] : settings.cmcRow;
      cmcInfo = { ...cmcTableCheck(first, 0, U), ...(cmcRows ? { rowId: '', type: '' } : {}), x: null, cmc: null, inRange: null, below: null, pending: 'x' };
      delete cmcInfo.error;
      cmc = NaN;
    } else {
      cmcInfo = checkCmc(cx);
      if (cmcInfo.error) return { error: cmcInfo.error };
      cmc = cmcInfo.inRange ? cmcInfo.cmc : NaN;
    }
  }
  if (isFinite(cmc) && cmc > 0 && U < cmc) warnings.push({ code: 'below_cmc', value: cmc });
  if (U === 0) warnings.push({ code: 'zero_u' });

  const coverageInfo = { method: kMethod === 'k2' ? 'k2' : cov.distribution, nuRule: cov.rule, nuUsed: cov.nuUsed, P };
  const out = {
    symbol, formula: formulaText, unit: model.unit || '',
    y, uc2, uc, nuEff, k, U, coverage: coverageInfo,
  };
  // P20 (MET-01): LPU → MCM avtomatik qaror qoidasi — sonli natijani O'ZGARTIRMAYDI, faqat result.mcm ni qo'shadi.
  // Ref: JCGM 100:2008 §5.1.2 NOTE; JCGM 101:2008 §5.7, §5.8; chegaralar — loyiha qarori (src/engine/mcm-decision.js)
  // P24: fizik chegara (settings.physicalBounds, Y birligida) — FAQAT (c) shartiga kiradi; y, u_c, U va MCM namunalari qirqilmaydi.
  const bounds = physicalBoundsOf(settings);
  if (bounds && bounds.error) return bounds;
  const mcm = mcmDecision({ y, uc, U, nuEff, budget, inputs, secondOrder }, settings);
  return {
    engineVersion: ENGINE_VERSION,
    outputs: [out],
    symbol, formulaText, unit: model.unit || '', P, paired, kMethod, nuRule: cov.rule,
    roundUp: settings.rounding === 'up', rounding: settings.rounding === 'up' ? 'up' : 'normal',
    inputs: inputs.map(({ rowVals, deviations, values, warnings: w, ...rest }) => rest),
    pairs, budget, verify, conf, gamma, warnings, notes, units, secondOrder, cmc: isFinite(cmc) ? cmc : null,
    modelKind, nominal: modelKind === 'value' && isFinite(nominal) ? nominal : null, deviation,
    decision, mcm,
    ...(cmcInfo ? { cmcCheck: cmcInfo } : {}),
    ...(bounds ? { physicalBounds: bounds } : {}),
    ...(isBlank(settings.measurementDate) ? {} : { measurementDate: String(settings.measurementDate) }),
    y, mean: y, uc2, uc, ucNoCorr, uc2FirstOrder: Math.max(0, uc2First),
    corrEffectPct: ucNoCorr > 0 ? (uc - ucNoCorr) / ucNoCorr * 100 : 0,
    nuEff, k, U, coverage: coverageInfo,
    relUc: y ? uc / Math.abs(y) * 100 : null, relU: y ? U / Math.abs(y) * 100 : null,
  };
}
