/* ═══════════════════════════════════════════════════════════════
   EXPLAIN/MODEL.JS — "Tushuntirish" bloki uchun DETERMINISTIK model (P22-7, audit AI-01). SOF modul: DOM, window,
   tarmoq, saqlash yo'q; dvigatelni CHAQIRMAYDI — faqat tayyor natija obyektini O'QIYDI va kirishni o'zgartirmaydi.
   AI ishlatilmaydi: bandlar faqat mavjud ma'lumotdan yig'iladi —
     • linter topilmalari (result.findings) — mavjud w_ / why_ / fix_ matnlari (src/report/findings.js::findingText);
     • byudjet: eng katta hissa va A / B tur ulushi (yig'indi dispersiyadan — budget[].share);
     • k ning sababi: coverage.method / ν_eff / ν qoidasi; top-down — kBasis; regressiya — evaluation.nuBasis;
     • MCM holati: result.mcm.reasons (P20) — kodlar va mavjud matnlar; YANGI SON CHEGARA YO'Q;
     • qaror qoidasi: decision.pending sababi.
   Rejimda biror manba bo'lmasa — o'sha band chiqmaydi (xato emas). Barcha rejimlar: GUM (bitta nuqta; ko'p nuqtada — joriy nuqta),
   ko'p chiqishli (har chiqish), regressiya, top-down, namuna olish, sifatli test, mikrobiologiya (BETA), tibbiy.
   Sonlar: ulush % — 1 o'nlik xona (src/report/rounding.js::roundHalfAway); k, ν, P — hisobotdagidek
   (src/report/sections.js: k — 2 o'nlik xona, ν — ⌊ν⌋ yoki ∞). Matn — t(kalit) orqali (uz / ru / en).
═══════════════════════════════════════════════════════════════ */
import { findingText } from '../../report/findings.js';
import { roundHalfAway } from '../../report/rounding.js';
import { localizeNumber, localizeList } from '../../report/number-format.js';

/* P22-6a: o'nlik ajratgich — explain() chaqiruvi davomida (opts.decimalSep; standart '.'). Sinxron va qayta kirishsiz. */
let SEP = '.';
const L = s => localizeNumber(s, SEP);

/* P22-9: vergul rejimida qolipdagi sonlar ro'yxati ajratgichi ';' ("A tur 62,4 %; B tur 37,6 %") — localizeList QOLIPGA
   (o'rinbosarlar qo'yilishidan OLDIN) qo'llanadi: foydalanuvchi matni (manba nomi) o'zgarmaydi; nuqta rejimida — aynan. */
const put = (text, map) => Object.entries(map).reduce((s, [k, v]) => s.split('{' + k + '}').join(String(v)), localizeList(String(text), SEP));
const num = v => typeof v === 'number' && Number.isFinite(v);
const pct1 = v => L(roundHalfAway(v, 1).toFixed(1));
const kText = k => L(Number(k).toFixed(2));
const nuText = nu => (num(nu) ? String(Math.floor(nu)) : '∞');
const pText = P => L((P * 100).toFixed(2).replace(/\.?0+$/, ''));
const str = v => (v === null || v === undefined ? '' : String(v));

/** Topilmalar → bandlar (matn — hisobotdagi bilan AYNAN bir xil manbadan). */
function findingItems(result, spec, t) {
  const acc = (spec && spec.acceptances) || {};
  return (Array.isArray(result.findings) ? result.findings : []).map(f => {
    const tx = findingText(f, t, SEP);
    const it = { code: str(f.code), level: ['error', 'warning', 'info'].includes(f.severity) ? f.severity : 'info', text: tx.what };
    const why = [tx.why, f.ref ? `[${f.ref}]` : ''].filter(Boolean).join(' ');
    if (why) it.why = why;
    if (tx.fix) it.fix = tx.fix;
    const a = acc[f.id];
    if (a && typeof a.comment === 'string' && a.comment.trim().length >= 10) it.accepted = true;
    return it;
  }).filter(it => it.code);
}

/* ─── GUM (bitta chiqish) ─── */
function sourceName(b, t) {
  if (b.kind === 'A') return put(t('ex_src_A'), { p: str(b.param || b.name) });
  if (b.kind === 'B') return put(t('ex_src_B'), { p: str(b.param), s: str(b.name) });
  if (b.kind === 'corr') return put(t('ex_src_corr'), { s: str(b.name) });
  return t('ex_src_second');
}
function budgetItems(r, t) {
  const rows = (Array.isArray(r.budget) ? r.budget : []).filter(b => b && num(b.share));
  if (!rows.length) return [];
  const out = [];
  const top = rows.reduce((a, b) => (Math.abs(b.share) > Math.abs(a.share) ? b : a));
  out.push({ code: 'budget_dominant', level: 'info', text: put(t('ex_dominant'), { s: sourceName(top, t), v: pct1(top.share) }) });
  const sum = kind => rows.filter(b => b.kind === kind).reduce((s, b) => s + b.share, 0);
  const a = sum('A'), b = sum('B'), other = rows.filter(x => x.kind !== 'A' && x.kind !== 'B').reduce((s, x) => s + x.share, 0);
  let text = put(t('ex_ab'), { a: pct1(a), b: pct1(b) });
  if (rows.some(x => x.kind !== 'A' && x.kind !== 'B')) text += ' ' + put(t('ex_ab_other'), { c: pct1(other) });
  out.push({ code: 'budget_ab', level: 'info', text });
  return out;
}
function coverageItems(r, t) {
  const c = r.coverage;
  if (!c || !num(r.k)) return [];
  const map = { k: kText(r.k), P: pText(num(c.P) ? c.P : r.P), nu: nuText(r.nuEff), rule: t('nu_rule_' + (c.nuRule || 'floor')) };
  const key = c.method === 'k2' ? 'ex_k_fixed' : c.method === 't' ? 'ex_k_t' : c.method === 'normal' ? 'ex_k_normal' : '';
  return key ? [{ code: 'k_reason', level: 'info', text: put(t(key), map) }] : [];
}
const distName = (d, t) => { const key = 'dist_' + d, v = t(key); return v === key ? str(d) : v.replace(/\s*\(.*$/, ''); };
function mcmReasonText(x, t) {
  const code = `(${x.code})`;
  if (x.code === 'a') {
    return num(x.value) ? `${code} ${put(t('mcm_reason_a_index'), { v: L(Number(x.value).toPrecision(2)), t: L(str(x.threshold)) })}`
      : `${code} ${put(t('mcm_reason_a_zero'), { p: str(x.param) })}`;
  }
  if (x.code === 'b') return `${code} ${put(t('mcm_reason_b'), { p: str(x.param), s: str(x.source), v: L(Number(x.value).toFixed(2)), t: L(Number(x.threshold).toFixed(2)) })}`;
  if (x.code === 'c') {
    return num(x.value)
      ? `${code} ${put(t('mcm_reason_c_bound'), { b: t(x.source === 'lower' ? 'mcm_bound_lower' : 'mcm_bound_upper'), v: L(Number(x.value).toPrecision(2)), t: L(Number(x.threshold).toPrecision(2)) })}`
      : `${code} ${put(t('mcm_reason_c_dist'), { s: str(x.source), d: distName(x.value, t) })}`;
  }
  return `${code} ${put(t('mcm_reason_d'), { v: L(Number(x.value).toFixed(1)), t: L(str(x.threshold)) })}`;
}
function mcmItems(r, t, state) {
  const m = r.mcm;
  if (!m || typeof m.required !== 'boolean') return [];
  if (!m.required) return [{ code: 'mcm_not_required', level: 'info', text: t('ex_mcm_no') }];
  const reasons = (Array.isArray(m.reasons) ? m.reasons : []).map(x => mcmReasonText(x, t));
  let text = `${t('mcm_title')} ${reasons.join('; ')}`.trim();
  if (state) { const key = 'mcm_state_' + state, v = t(key); if (v !== key) text += ` — ${v}`; }
  return [{ code: 'mcm_required', level: 'warning', text, why: t('mcm_note') }];
}
function decisionItems(r, t) {
  const d = r.decision;
  if (!d || !d.pending) return [];
  if ((r.findings || []).some(f => /^decision_/.test(String(f.code)))) return [];      // sababi topilmada (D1) allaqachon aytilgan — takrorlanmaydi
  const key = 'ex_dec_' + d.pending, v = t(key);
  return [{ code: 'decision_pending', level: 'info', text: v === key ? t('ex_dec_generic') : v }];
}
function gumItems(r, spec, t, o) {
  return [...budgetItems(r, t), ...coverageItems(r, t), ...mcmItems(r, t, o && o.mcmState), ...decisionItems(r, t), ...findingItems(r, spec, t)];
}

/* ─── Regressiya ─── */
function regressionItems(r, spec, t) {
  const out = [];
  const q = r.evaluation;
  if (q && !q.error && Array.isArray(q.budget)) {
    const share = ids => q.budget.filter(x => ids.includes(x.id) && num(x.share)).reduce((s, x) => s + x.share, 0);
    const own = q.mode === 'forward' ? 'x0' : 'y0';
    out.push({ code: 'eval_budget', level: 'info', text: put(t('ex_rg_budget_' + (q.mode === 'forward' ? 'forward' : 'inverse')), { c: pct1(share(['a', 'b', 'cov'])), y: pct1(share([own])) }) });
    if (num(q.k)) {
      const key = 'rg_eval_nu_' + q.nuBasis, v = t(key);
      out.push({ code: 'k_reason', level: 'info', text: `k = ${kText(q.k)}${v === key ? '' : ': ' + v}` });
    }
    if (q.extrapolated) out.push({ code: 'eval_extrapolated', level: 'warning', text: t('ex_rg_extrapolated') });
  }
  return [...out, ...findingItems(r, spec, t)];
}

/* ─── Top-down ─── */
function topdownItems(r, spec, t) {
  const out = [];
  const rows = (Array.isArray(r.budget) ? r.budget : []).filter(b => b && b.included !== false && num(b.share));
  if (rows.length) {
    const top = rows.reduce((a, b) => (b.share > a.share ? b : a));
    const name = top.kind === 'additional' ? str(top.name || top.id) : t('td_row_' + (top.id === 'uDelta' ? 'uDelta' : top.kind));
    out.push({ code: 'budget_dominant', level: 'info', text: put(t('ex_dominant'), { s: name, v: pct1(top.share) }) });
  }
  if (num(r.k)) {
    const parts = [put(t(r.kBasis === 'given' ? 'ex_td_k_given' : 'ex_td_k_default'), { k: kText(r.k) })];
    if (num(r.nuEff)) parts.push(put(t('ex_td_nu'), { nu: nuText(r.nuEff) }));
    if (num(r.kSuggested) && r.kBasis !== 'given') parts.push(put(t('ex_td_k_suggested'), { ks: kText(r.kSuggested) }));
    out.push({ code: 'k_reason', level: 'info', text: parts.join('; ') + '.' });
  }
  return [...out, ...findingItems(r, spec, t)];
}

/* ─── Maxsus rejimlar ─── */
const modeK = (r, t) => (num(r.k) ? [{ code: 'k_reason', level: 'info', text: put(t('ex_k_mode'), { k: kText(r.k), ref: str(r.approachRef) }) }] : []);
function samplingItems(r, spec, t) {
  const out = [];
  const v = r.variancePct;
  if (v && num(v.sampling) && num(v.analysis) && num(v.between)) out.push({ code: 'variance_split', level: 'info', text: put(t('ex_sp_variance'), { b: pct1(v.between), s: pct1(v.sampling), a: pct1(v.analysis) }) });
  return [...out, ...modeK(r, t), ...findingItems(r, spec, t)];
}
function qualitativeItems(r, spec, t) {
  const key = 'sp_ci_' + r.ciMethod, m = t(key);
  const out = num(r.P) ? [{ code: 'qualitative_scope', level: 'info', text: put(t('ex_ql'), { m: m === key ? str(r.ciMethod) : m, P: pText(r.P) }) }] : [];
  return [...out, ...findingItems(r, spec, t)];
}
function microItems(r, spec, t) {
  // P19: ISO 19036:2019 yo'li — BETA emas; avvalgi (standartsiz) hisob — BETA belgisi qoladi
  if (r.standard) {
    const rows = (Array.isArray(r.budget) ? r.budget : []).filter(b => b && !b.neglected && num(b.share));
    const top = rows.length ? rows.reduce((a, b) => (b.share > a.share ? b : a)) : null;
    return [...(top ? [{ code: 'budget_dominant', level: 'info', text: put(t('ex_dominant'), { s: t('sp_mi_u_' + top.id), v: pct1(top.share) }) }] : []),
      ...modeK(r, t), ...findingItems(r, spec, t)];
  }
  return [{ code: 'beta', level: 'warning', text: t('mt_beta_note') }, ...modeK(r, t), ...findingItems(r, spec, t)];
}
const ME_NAME = { uRw: 'u(Rw)', uCal: 'u(cal)', uBias: 'u(bias)' };
function medicalItems(r, spec, t) {
  const out = [];
  for (const lv of Array.isArray(r.levels) ? r.levels : []) {
    const rows = (Array.isArray(lv.budget) ? lv.budget : []).filter(b => b && num(b.share));
    if (!rows.length) continue;
    const top = rows.reduce((a, b) => (b.share > a.share ? b : a));
    out.push({ code: 'budget_dominant', level: 'info', scope: str(lv.id), text: put(t('ex_dominant'), { s: ME_NAME[top.id] || str(top.id), v: pct1(top.share) }) });
  }
  return [...out, ...modeK(r, t), ...findingItems(r, spec, t)];
}

const BY_MODE = { REGRESSION: regressionItems, TOP_DOWN: topdownItems, SAMPLING: samplingItems, QUALITATIVE: qualitativeItems, MICROBIOLOGY: microItems, MICRO: microItems, MEDICAL: medicalItems };
const scoped = (items, scope) => (scope ? items.map(it => (it.scope ? it : { ...it, scope })) : items);

/**
 * Natijani oddiy tilda tushuntiruvchi bandlar. Hech narsa hisoblanmaydi va kirish o'zgartirilmaydi.
 * @param {object|null} result  dvigatel natijasi (istalgan rejim); null / xato — bo'sh ro'yxat
 * @param {object|null} spec    hisob holati (faqat `acceptances` o'qiladi — qabul qilingan topilma belgisi)
 * @param {{lang?:string, t?:(key:string)=>string, mcmState?:string}} [opts]
 *   t — tarjimon (kalit → matn; yo'q bo'lsa kalitning o'zi). Ko'p nuqtali hisobda chaqiruvchi FAQAT joriy nuqta natijasini beradi.
 * @returns {{items:{code:string, level:'error'|'warning'|'info', text:string, why?:string, fix?:string, scope?:string, accepted?:boolean}[]}}
 */
export function explain(result, spec, opts = {}) {
  const t = typeof opts.t === 'function' ? opts.t : k => k;
  SEP = opts.decimalSep === ',' ? ',' : '.';
  const items = [];
  const one = (r, scope, o) => {
    if (!r || typeof r !== 'object' || r.error) return;
    if (r.mode === 'MULTIVARIATE' && Array.isArray(r.results)) {                 // ko'p chiqishli: har bir chiqish alohida
      r.results.forEach((x, j) => { if (x && !x.error) items.push(...scoped(gumItems(x, spec, t, null), [scope, str(x.symbol || (r.symbols || [])[j])].filter(Boolean).join(' / '))); });
      // P22-9 (egasi qarori 2026-12-03): chiqishlar orasidagi korrelyatsiya bandlarda yoritilmaydi — matritsaga yo'llanma
      if (r.results.length > 1) items.push(...scoped([{ code: 'outputs_correlation_scope', level: 'info', text: t('ex_mv_corr') }], scope));
      items.push(...scoped(findingItems(r, spec, t), scope));
      return;
    }
    const fn = BY_MODE[r.mode];
    items.push(...scoped(fn ? fn(r, spec, t) : gumItems(r, spec, t, o), scope));
  };
  one(result, '', opts);
  return { items };
}
