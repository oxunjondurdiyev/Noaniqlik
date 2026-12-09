/* ═══════════════════════════════════════════════════════════════
   MICRO/ISO19036.JS — mikrobiologik sanoq noaniqligi, ISO 19036:2019 (P19).
   Faqat `standard: 'ISO 19036:2019'` bo'lganda ishlaydi; maydon yo'q — avvalgi (legacy, BETA) yo'l
   `micro/index.js` da o'zgarmagan (egasi qarori 2026-11-29, P23 — "legacy" rejim).
   Manba: egasi bergan litsenziyalangan nusxa; repoda faqat band / formula / jadval raqami va test sonlari
   (tests/fixtures/iso19036-2019/).
     u_tech = s_IR (§5.2.2.3.2, Formula (1); Annex A, Formula (A.1)) yoki s_IR:corr (Annex D, Formula (D.1))
     u_matrix = qat'iy qiymat (§6.2) yoki s_r (§6.3, Annex A) yoki s_r:corr (Formula (D.2))
     u_Poisson = (1/ln 10)/√ΣC; ΣC = 0 → 0,434 (§7.2, Formula (2), Table 2)
     u_conf = (1/ln 10)·√((n_c + 0,5)(n_p − n_c + 0,5)·n_p² / ((n_p + 1)²(n_p + 2)·n_c²)); n_c = 0 → n_c = 1 (§7.3, Formula (3))
     u_MPN = (1/ln 10) / (μ·√Σ x_i m_i² e^(−m_i μ)/(1 − e^(−m_i μ))²) (§7.4, Annex C, Formula (C.1))
     u_c = √(u_tech² + u_matrix² + u_distrib²) (§8.1.2) yoki u_c = s_R (§8.1.3, Formula (4)); U = 2·u_c (§8.2, Formula (5))
   Sof modul (brauzer obyektlari yo'q). Natija YAXLITLANMAYDI.
═══════════════════════════════════════════════════════════════ */
import { ENGINE_VERSION } from '../version.js';
import { isBlank, toNum } from '../util.js';

export const STD_ISO_19036 = 'ISO 19036:2019';
const LN10 = Math.LN10;

/** Ref: ISO 19036:2019 §5.2.2.3.1 — takrorlanuvchanlik ma'lumotida qabul qilinadigan natija: ΣC ≥ 30 (koloniya sanog'i). */
export const ISO19036_MIN_DATA_COUNT = 30;
/** Ref: ISO 19036:2019 §5.2.2.3.2 — s_IR uchun kamida 10 ta laboratoriya namunasi (n ≥ 10). */
export const ISO19036_MIN_SAMPLES = 10;
/** Ref: ISO 19036:2019 §6.3 — test portsiyalari soni laboratoriya namunalari sonidan kamida 10 ta ko'p. */
export const ISO19036_MATRIX_EXTRA_PORTIONS = 10;
/** Ref: ISO 19036:2019 §8.1.2 NOTE — standart noaniqligi eng kattasining 1/5 qismidan oshmagan hissa ahamiyatsiz. */
export const ISO19036_NEGLIGIBLE_RATIO = 0.2;
/** Ref: ISO 19036:2019 §8.2, Formula (5) — k = 2. */
export const ISO19036_K = 2;

export const ISO19036_WARNINGS = {
  micro_no_technical: { severity: 'warning', ref: 'ISO 19036:2019 §8.1.2: texnik noaniqlik (§5) kiritilmagan' },
  micro_few_samples: { severity: 'warning', ref: 'ISO 19036:2019 §5.2.2.3.2: s_IR uchun kamida 10 ta laboratoriya namunasi' },
  micro_data_low_count: { severity: 'warning', ref: 'ISO 19036:2019 §5.2.2.3.1: ΣC < 30 bo\'lgan natijalar hisobdan chiqarilishi kerak' },
  micro_matrix_few_portions: { severity: 'warning', ref: 'ISO 19036:2019 §6.3: test portsiyalari soni namunalar sonidan kamida 10 ta ko\'p bo\'lishi kerak' },
  micro_corr_negative: { severity: 'info', ref: 'ISO 19036:2019 Annex D: s² < u²_unwanted — tuzatilgan standart og\'ish 0 deb olinadi (sababi tekshirilsin)' },
  micro_below_loq: { severity: 'info', ref: 'ISO 19036:2019 §9.2: natija aniqlash chegarasidan past — "< x_LOQ" ko\'rinishida' },
  micro_neglected: { severity: 'info', ref: 'ISO 19036:2019 §8.1.2 NOTE: eng katta hissaning 1/5 qismidan oshmagan hissa e\'tiborga olinmadi' },
  micro_basis_sr: { severity: 'info', ref: 'ISO 19036:2019 §8.1.3, §9.1: u_c = s_R (faqat qayta tiklanuvchanlik) — hisobotda aniq yoziladi' },
};

class MicroError extends Error { constructor(code, detail) { super(code); this.code = code; this.detail = detail; } }
const fail = (code, detail) => { throw new MicroError(code, detail); };
const pos = (v, name) => { const n = toNum(v); if (!(n > 0) || !Number.isFinite(n)) fail('micro_bad_data', name); return n; };
const nonneg = (v, name) => { const n = toNum(v); if (!(n >= 0) || !Number.isFinite(n)) fail('micro_bad_data', name); return n; };
const intNonneg = (v, name) => { const n = nonneg(v, name); if (!Number.isInteger(n)) fail('micro_bad_data', name); return n; };

/** Ref: ISO 19036:2019 §7.2, Formula (2); ΣC = 0 → 0,434 (Table 2: ΣC = 1 bilan bir xil). */
export function uPoisson(sumCounts) {
  const C = sumCounts > 0 ? sumCounts : 1;
  return 1 / (LN10 * Math.sqrt(C));
}

/** Ref: ISO 19036:2019 §7.3, Formula (3) (ISO 29201:2012, Formula (E.4)); n_c = 0 → n_c = 1 deb hisoblanadi. */
export function uConfirmation(np, nc) {
  const c = nc === 0 ? 1 : nc;
  return Math.sqrt((c + 0.5) * (np - c + 0.5) * np * np / ((np + 1) ** 2 * (np + 2) * c * c)) / LN10;
}

/** MPN — maksimal haqiqatnamolik bahosi (ISO 7218 da tavsiflangan; Annex C, Ref. [19]):
    Σ x_i·m_i/(1 − e^(−m_i μ)) = Σ n_i·m_i. Barcha probirkalar musbat — cheksiz (xato); hech biri musbat emas — 0. */
export function mpnEstimate(tubes) {
  const sx = tubes.reduce((a, t) => a + t.x, 0);
  if (sx === 0) return 0;
  if (tubes.every(t => t.x === t.n)) fail('micro_mpn_all_positive');
  const rhs = tubes.reduce((a, t) => a + t.n * t.m, 0);
  const f = mu => tubes.reduce((a, t) => a + (t.x ? t.x * t.m / -Math.expm1(-t.m * mu) : 0), 0) - rhs;
  // f monoton kamayuvchi; logarifmik shkalada ikkiga bo'lish (aniqlik — Float64 chegarasigacha)
  let lo = 1e-300, hi = 1e300;
  for (let i = 0; i < 2000 && hi / lo > 1 + 1e-15; i++) { const mid = Math.sqrt(lo * hi); if (f(mid) > 0) lo = mid; else hi = mid; }
  return Math.sqrt(lo * hi);
}

/** Ref: ISO 19036:2019 Annex C, Formula (C.1). Σx_i = 0 — eng katta m_i da bitta musbat natija deb hisoblanadi. */
export function uMpn(tubes, mu) {
  let t = tubes, m = mu;
  if (tubes.every(x => x.x === 0)) {
    const big = tubes.reduce((a, x) => (x.m > a.m ? x : a), tubes[0]);
    t = tubes.map(x => (x === big ? { ...x, x: 1 } : x));
    m = mpnEstimate(t);
  }
  const S = t.reduce((a, x) => a + (x.x ? x.x * x.m * x.m * Math.exp(-x.m * m) / Math.expm1(-x.m * m) ** 2 : 0), 0);
  return { u: 1 / (LN10 * m * Math.sqrt(S)), muForU: m };
}

/** Natija elementi: son (x) yoki { x, sumCounts?, uConf? }. */
function readResult(v, name) {
  if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
    const out = { x: pos(v.x, name + '.x') };
    if (!isBlank(v.sumCounts)) out.sumCounts = nonneg(v.sumCounts, name + '.sumCounts');
    if (!isBlank(v.uConf)) out.uConf = nonneg(v.uConf, name + '.uConf');
    return out;
  }
  return { x: pos(v, name) };
}

/** Ref: ISO 19036:2019 Annex A, Formula (A.1): s = √(ΣΣ(y_ij − ȳ_i)² / Σ(p_i − 1)), y = log₁₀ x. Juftliklarda (p = 2) —
    Formula (1) bilan bir xil: (y_A − ȳ)² + (y_B − ȳ)² = (y_A − y_B)²/2. */
function groupSd(groups, name) {
  let ss = 0, df = 0, N = 0;
  const rows = groups.map((g, i) => {
    if (!Array.isArray(g) || g.length < 2) fail('micro_bad_data', `${name}[${i}]`);
    const r = g.map((v, j) => readResult(v, `${name}[${i}][${j}]`));
    const y = r.map(e => Math.log10(e.x));
    const m = y.reduce((a, b) => a + b, 0) / y.length;
    ss += y.reduce((a, b) => a + (b - m) ** 2, 0); df += y.length - 1; N += y.length;
    return r;
  });
  return { s: Math.sqrt(ss / df), ss, df, N, nSamples: groups.length, rows };
}

/** Ref: ISO 19036:2019 Annex D: u²_unwanted = S_unwanted / N; s²_corr = s² − u²_unwanted (manfiy → 0). */
function correct(sd, rows, matrixU, name) {
  let S = 0, N = 0;
  rows.forEach((g, i) => g.forEach((e, j) => {
    if (e.sumCounts === undefined && e.uConf === undefined) fail('micro_need_counts', `${name}[${i}][${j}]`);
    const up = e.sumCounts === undefined ? 0 : uPoisson(e.sumCounts);
    S += up * up + (e.uConf || 0) ** 2 + matrixU * matrixU; N++;
  }));
  const u2 = S / N, s2c = sd * sd - u2;
  return { sCorr: s2c > 0 ? Math.sqrt(s2c) : 0, unwanted2: u2, sUnwanted: S, N, negative: !(s2c > 0) };
}

/**
 * ISO 19036:2019 bo'yicha baholash.
 * @param {object} spec { format:'uc-micro/1', standard:'ISO 19036:2019', unit?, basis?:'components'|'sR',
 *   method?:'colony'|'mpn'|'instrumental',
 *   result:{ value?, sumCounts?, loq? }, technical?:{ pairs|groups|s, correct?:{ matrixU } },
 *   matrix?:{ u } | { groups, correct?:true }, confirmation?:{ np, nc }, mpn?:{ tubes:[{m,n,x}], value? } | { value, u },
 *   settings?:{ neglectSmall?:boolean, rounding?:'up' } }
 */
export function evaluateMicroIso(spec) {
  try { return run(spec); } catch (e) { if (e instanceof MicroError) return { error: e.code, ...(e.detail ? { detail: e.detail } : {}) }; throw e; }
}

function run(spec) {
  const settings = spec.settings || {};
  if (!isBlank(settings.k) && toNum(settings.k) !== ISO19036_K) fail('micro_bad_data', 'settings.k: ISO 19036:2019 §8.2 — k = 2');
  const basis = spec.basis === undefined || spec.basis === '' ? 'components' : spec.basis;
  if (!['components', 'sR'].includes(basis)) fail('micro_bad_spec', 'basis');
  const warnings = [];
  const warn = (code, extra) => warnings.push({ code, ...ISO19036_WARNINGS[code], ...(extra || {}) });
  const refs = [];

  // ── Texnik noaniqlik (§5) ──
  let tech = null;
  const T = spec.technical;
  if (T && ((Array.isArray(T.pairs) && T.pairs.length) || (Array.isArray(T.groups) && T.groups.length))) {
    const g = groupSd(T.pairs && T.pairs.length ? T.pairs : T.groups, T.pairs && T.pairs.length ? 'technical.pairs' : 'technical.groups');
    tech = { source: 'data', s: g.s, df: g.df, N: g.N, nSamples: g.nSamples, u: g.s };
    refs.push(g.rows.every(r => r.length === 2) ? 'ISO 19036:2019 §5.2.2.3.2, Formula (1)' : 'ISO 19036:2019 Annex A, Formula (A.1)');
    if (g.nSamples < ISO19036_MIN_SAMPLES) warn('micro_few_samples', { value: String(g.nSamples) });
    const low = g.rows.flat().filter(e => e.sumCounts !== undefined && e.sumCounts < ISO19036_MIN_DATA_COUNT).length;
    if (low) warn('micro_data_low_count', { value: `technical: ${low}` });
    if (T.correct) {
      if (basis === 'sR') fail('micro_bad_spec', 'technical.correct: §8.1.3 — s_R tuzatilmaydi');
      const mU = isBlank(T.correct.matrixU) ? 0 : nonneg(T.correct.matrixU, 'technical.correct.matrixU');
      const c = correct(g.s, g.rows, mU, 'technical');
      Object.assign(tech, { corrected: true, sCorr: c.sCorr, unwanted2: c.unwanted2, matrixU: mU, u: c.sCorr });
      refs.push('ISO 19036:2019 Annex D, Formula (D.1)');
      if (c.negative) warn('micro_corr_negative', { value: 'technical' });
    }
  } else if (T && !isBlank(T.s)) {
    tech = { source: 'stated', s: nonneg(T.s, 'technical.s'), u: null };
    tech.u = tech.s;
    if (T.correct) fail('micro_bad_spec', 'technical.correct: ma\'lumotsiz tuzatib bo\'lmaydi');
  }
  if (!tech) { if (basis === 'sR') fail('micro_need_technical'); warn('micro_no_technical'); }

  // ── Natija qiymati, MPN, tasdiqlash (§7) ──
  const res = spec.result || {};
  const C = spec.confirmation;
  const M = spec.mpn;
  let mpn = null;
  if (M) {
    if (!isBlank(res.sumCounts)) fail('micro_bad_spec', 'mpn + result.sumCounts (§8.1.2: u_Poisson va u_MPN birga emas)');
    if (Array.isArray(M.tubes) && M.tubes.length) {
      const tubes = M.tubes.map((t, i) => {
        const r = { m: pos(t && t.m, `mpn.tubes[${i}].m`), n: intNonneg(t && t.n, `mpn.tubes[${i}].n`), x: intNonneg(t && t.x, `mpn.tubes[${i}].x`) };
        if (!(r.n > 0) || r.x > r.n) fail('micro_bad_data', `mpn.tubes[${i}]`);
        return r;
      });
      // MPN qiymati jadvaldan (ISO 7218) berilsa — u shu μ da (Annex C misoli: μ = 1,7 MPN/g); aks holda ML bahosi
      const muMl = mpnEstimate(tubes);
      const stated = !isBlank(M.value);
      const mu = stated ? nonneg(M.value, 'mpn.value') : muMl;
      if (stated && mu === 0 && muMl > 0) fail('micro_bad_data', 'mpn.value');
      const um = uMpn(tubes, mu);
      mpn = { source: stated ? 'tubes+value' : 'tubes', value: mu, ml: muMl, u: um.u, tubes, zero: mu === 0,
        ...(mu === 0 ? { muForU: um.muForU } : {}) };
    } else if (!isBlank(M.u)) {
      mpn = { source: 'stated', value: isBlank(M.value) ? null : nonneg(M.value, 'mpn.value'), u: nonneg(M.u, 'mpn.u') };
      mpn.zero = mpn.value === 0;
    } else fail('micro_need_result', 'mpn');
    refs.push(mpn.source === 'tubes' ? 'ISO 19036:2019 §7.4, Annex C, Formula (C.1)' : 'ISO 19036:2019 §7.4, Annex C');
  }
  let presumptive;
  if (!isBlank(res.value)) presumptive = nonneg(res.value, 'result.value');
  else if (mpn && mpn.value !== null) presumptive = mpn.value;
  else fail('micro_need_result', 'result.value');
  let sumCounts = null;
  // Ref: ISO 19036:2019 §8.1.2 EXAMPLE 1 — asbobiy usullar (ATP …): sanoq yo'q, u_Poisson yo'q
  const instrumental = spec.method === 'instrumental';
  if (!['', undefined, 'colony', 'mpn', 'instrumental'].includes(spec.method)) fail('micro_bad_spec', 'method');
  if (instrumental && (M || C || !isBlank(res.sumCounts))) fail('micro_bad_spec', 'method: instrumental');
  if (!mpn && !instrumental) {
    if (isBlank(res.sumCounts)) fail('micro_need_result', 'result.sumCounts');
    sumCounts = nonneg(res.sumCounts, 'result.sumCounts');
    refs.push('ISO 19036:2019 §7.2, Formula (2)');
  }
  let conf = null;
  if (C) {
    if (mpn) fail('micro_bad_spec', 'confirmation + mpn (§7.4: MPN tasdiqlangan musbat natijalardan)');
    const np = intNonneg(C.np, 'confirmation.np'), nc = intNonneg(C.nc, 'confirmation.nc');
    if (!(np > 0) || nc > np) fail('micro_bad_data', 'confirmation');
    conf = { np, nc, u: uConfirmation(np, nc), ratio: nc / np };
    refs.push('ISO 19036:2019 §7.3, Formula (3)');
  }
  const value = conf ? presumptive * conf.ratio : presumptive;   // Table 4: tasdiqlangan son = taxminiy × n_c/n_p

  // ── Matritsa noaniqligi (§6) ──
  let matrix = null;
  const Mx = spec.matrix;
  if (Mx && Array.isArray(Mx.groups) && Mx.groups.length) {
    const g = groupSd(Mx.groups, 'matrix.groups');
    matrix = { source: 'data', s: g.s, df: g.df, N: g.N, nSamples: g.nSamples, u: g.s };
    refs.push('ISO 19036:2019 §6.3, Annex A, Formula (A.1)');
    if (g.N < g.nSamples + ISO19036_MATRIX_EXTRA_PORTIONS) warn('micro_matrix_few_portions', { value: `${g.N} / ${g.nSamples}` });
    const low = g.rows.flat().filter(e => e.sumCounts !== undefined && e.sumCounts < ISO19036_MIN_DATA_COUNT).length;
    if (low) warn('micro_data_low_count', { value: `matrix: ${low}` });
    if (Mx.correct) {
      const c = correct(g.s, g.rows, 0, 'matrix');
      Object.assign(matrix, { corrected: true, sCorr: c.sCorr, unwanted2: c.unwanted2, u: c.sCorr });
      refs.push('ISO 19036:2019 Annex D, Formula (D.2)');
      if (c.negative) warn('micro_corr_negative', { value: 'matrix' });
    }
  } else if (Mx && !isBlank(Mx.u)) {
    matrix = { source: 'stated', u: nonneg(Mx.u, 'matrix.u') };
    refs.push('ISO 19036:2019 §6.2, §6.4');
  }

  // ── Yig'indi noaniqlik (§8.1) ──
  let parts;
  if (basis === 'sR') {
    parts = [{ id: 'technical', u: tech.u }];
    warn('micro_basis_sr');
    refs.push('ISO 19036:2019 §8.1.3, Formula (4)');
  } else {
    parts = [{ id: 'technical', u: tech ? tech.u : 0, absent: !tech }];
    if (matrix) parts.push({ id: 'matrix', u: matrix.u });
    if (sumCounts !== null) parts.push({ id: 'poisson', u: uPoisson(sumCounts) });
    if (conf) parts.push({ id: 'confirmation', u: conf.u });
    if (mpn) parts.push({ id: 'mpn', u: mpn.u });
    refs.push('ISO 19036:2019 §8.1.2');
  }
  const uMax = Math.max(...parts.map(p => p.u));
  parts.forEach(p => { p.ratio = uMax > 0 ? p.u / uMax : 0; });
  if (settings.neglectSmall && basis === 'components') {
    // Ref: §8.1.2 NOTE — faqat matritsa va taqsimot hissalari; texnik hissa doim qoladi
    const dropped = parts.filter(p => p.id !== 'technical' && p.u <= ISO19036_NEGLIGIBLE_RATIO * uMax);
    dropped.forEach(p => { p.neglected = true; });
    if (dropped.length) warn('micro_neglected', { value: dropped.map(p => p.id).join(', ') });
  }
  const used = parts.filter(p => !p.neglected);
  const uc2 = used.reduce((a, p) => a + p.u * p.u, 0), uc = Math.sqrt(uc2), k = ISO19036_K, U = k * uc;
  refs.push('ISO 19036:2019 §8.2, Formula (5)');

  // ── LOQ dan past natija (§9.2) ──
  const belowLoq = value === 0 || sumCounts === 0 || (conf && conf.nc === 0) || (mpn && mpn.zero);
  let y, interval, intervalLog, loq = null;
  if (belowLoq) {
    if (isBlank(res.loq)) fail('micro_need_loq');
    loq = pos(res.loq, 'result.loq');
    const yL = Math.log10(loq);
    y = null;
    loq = { x: loq, y: yL };
    // natural ko'rinish: [0; 10^(y_LOQ + U)]; log: [< y_LOQ − U; y_LOQ + U]
    interval = { low: 0, high: Math.pow(10, yL + U) };
    intervalLog = { low: yL - U, high: yL + U, lowIsUpperBound: true };
    warn('micro_below_loq');
    refs.push('ISO 19036:2019 §9.2');
  } else {
    y = Math.log10(value);
    interval = { low: Math.pow(10, y - U), high: Math.pow(10, y + U) };
    intervalLog = { low: y - U, high: y + U };
  }
  const rounding = settings.rounding === 'up' ? 'up' : 'half_up';
  return {
    engineVersion: ENGINE_VERSION, mode: 'MICROBIOLOGY', format: 'uc-micro/1',
    standard: STD_ISO_19036, standardRefs: [...new Set(refs)],
    approach: 'ISO19036', approachRef: 'ISO 19036:2019', unverified: false, basis,
    method: instrumental ? 'instrumental' : (mpn ? 'mpn' : 'colony'),
    value, presumptive, sumCounts, unit: spec.unit || '',
    y, belowLoq: !!belowLoq, loq,
    technical: tech, matrix, confirmation: conf, mpn,
    uTech: tech ? tech.u : null, uMatrix: matrix ? matrix.u : 0, uPoisson: sumCounts === null ? null : uPoisson(sumCounts),
    uc, uc2, k, U,
    budget: parts.map(p => ({ id: p.id, u: p.u, variance: p.u * p.u, ratio: p.ratio, ...(p.neglected ? { neglected: true } : {}),
      share: p.neglected || !(uc2 > 0) ? 0 : 100 * p.u * p.u / uc2 })),
    interval, intervalLog,
    // Ref: ISO 19036:2019 §9.1 — U 2 ta qiymatli raqamgacha oddiy yaxlitlash (ISO 7218); egasi qarori 23.11.2026 (M9 bilan bir xil)
    roundUp: rounding === 'up', rounding,
    warnings,
  };
}
