/* ═══════════════════════════════════════════════════════════════
   SECTIONS.JS — hisobot bo'limlari (HTML satrlari): GUM (natija, kirishlar, byudjet, korrelyatsiya, qadamlar,
   muvofiqlik, ko'p nuqtali jadval), REGRESSION, TOP_DOWN va maxsus rejimlar (namuna olish, sifatli test,
   mikrobiologiya, tibbiy laboratoriya). P05b da src/js/report.js dan shu yerga ko'chirildi (PLAN.md P05).
   Sof modul: DOM, global obyekt va brauzer xotirasi yo'q — Node'da test qilinadi. Tashqi bog'liqliklar `env` orqali:
     env.t(key)             — matn (uz / ru / en);
     env.esc(text)          — HTML escape (src/ui/escape.js); HAR QANDAY foydalanuvchi qiymati shu orqali;
     env.acceptances(scope) — asoslangan holda qabul qilingan topilmalar { id: {comment, role, at, value} };
     env.canAccept()        — qabul qilish tugmalari ko'rsatilsinmi (ekranda);
     env.lab()              — laboratoriya sozlamalari (criticalMode, cmcMode …) yoki null;
     env.mc(result)         — shu natija uchun Monte-Karlo natijasi yoki null (P20: MCM talab qilingan hisob — M5, "QORALAMA").
   Yaxlitlash faqat shu qatlamda: roundResult (U ≤ 2 qiymatli raqam — ILAC P14:09/2020 §5.3; JCGM 100:2008 §7.2.6).
   Bo'limlar mazmuni P05a dagi bilan AYNAN bir xil (funksiya tanalari o'zgarmagan) — tests/ui/*.test.js.
═══════════════════════════════════════════════════════════════ */
import { lint, lintReported, lintMcm, mcmState, mcmRequired, mcmList, KRAGTEN_REF, KRAGTEN_NOTE_REF } from '../engine/index.js';
import { roundResult, roundHalfAway } from './rounding.js';
import { fmtSci as fmtSciRaw } from './format.js';
import { localizeNumber, localizeList, localizeCount, listSep } from './number-format.js';
import { ellipseSvg } from './ellipse.js';
import { ribbonSvg, ribbonHistogram } from './ribbon.js';
import { findingsBlockHTML, findingsStatus, watermarkHTML, criticalMarkHTML, reportMarks, modelKindText } from './findings.js';
import { labSectionHTML } from './lab.js';
import { ptSectionHTML } from './pt.js';
import { validationSectionHTML } from './validation.js';

/**
 * Bo'lim quruvchilari to'plami.
 * @param {{t:Function, esc:Function, acceptances?:Function, canAccept?:Function, lab?:Function}} environment
 */
export function createSections(environment) {
  const env = { acceptances: () => ({}), canAccept: () => false, lab: () => null, mc: () => null, ...environment };
  // ko'chirilgan kod o'zgarmasligi uchun eski nomlar saqlangan (i18n.t, escHtml, Calc.*)
  const i18n = { t: env.t };
  const escHtml = env.esc;
  /* P22-6a (egasi qarori 2026-12-01): o'nlik ajratgich — FAQAT ko'rsatishda. env.decimalSep: '.' (standart — HTML avvalgisi
     bilan bayt darajasida bir xil) yoki ','. nf(matn) — tayyor son matnini mahalliylashtiradi; LS — sonlar ro'yxati ajratgichi
     (vergul rejimida ';'); lt(matn) — to'ldirilgan qolipdagi ro'yxat vergullari. data-* atributlari, SVG koordinatalari va
     linterga beriladigan qiymatlar (lintReported) nf dan O'TMAYDI; roundResult().resultText kanonik qoladi. */
  const SEP = env.decimalSep === ',' ? ',' : '.';
  const nf = s => localizeNumber(s, SEP);
  const lt = s => localizeList(s, SEP);
  const LS = listSep(SEP);
  const nfs = v => nf(String(v));
  const cnt = n => localizeCount(n, SEP);
  const fmtSci = (v, sig) => nf(fmtSciRaw(v, sig));
  const Calc = { lint, lintReported, lintMcm, mcmState, mcmRequired, mcmList, roundResult, fmtSci, findingsBlockHTML, findingsStatus, watermarkHTML, criticalMarkHTML, reportMarks, modelKindText };

  /* P16: byudjet jadvalida "kichik ν" belgisi chegarasi — ko'rsatish uchun loyiha qarori (X7 dagi ν_eff < 10 bilan bir xil son;
   docs/RISKS.md R-29). Hisobga, k ga va topilmalarga ta'sir qilmaydi. */
const NU_LOW = 10;
const NU_LOW_MIN_SHARE = 5;   // %
const DIST_KEYS = { rect: 'dist_rect', normal: 'dist_normal', triang: 'dist_triang',
                      ushape: 'dist_ushape', resol: 'dist_resol',
                      trap: 'dist_trap', ctrap: 'dist_ctrap', exp: 'dist_exp', lognorm: 'dist_lognorm' };   // P06 (JCGM 101:2008 §6.4)

  function unitOf(r) { return r.unit ? ' ' + escHtml(r.unit) : ''; }
  function pct(P) { return nf((P * 100).toFixed(2).replace(/\.?0+$/, '')); }
  function nuText(nu) { return isFinite(nu) ? String(Math.floor(nu)) : '∞'; }
  function distLabel(d) { return DIST_KEYS[d] ? i18n.t(DIST_KEYS[d]).replace(/\s*\(.*$/, '') : (d || '—'); }

  /* Yaxlitlash — faqat hisobot qatlamida (src/report/rounding.js, P03). Saqlangan eski natijalardagi
     Uround/yround/resultText e'tiborsiz qoldiriladi va qayta hisoblanadi. */
  function rounded(r) { return Calc.roundResult(r.y, r.U, r.roundUp); }

  function statement(r, rr, k) {
    const text = nf((rr || rounded(r)).resultText);
    const kk = k !== undefined ? k : r.k;
    return `${escHtml(r.symbol)} = (${text})${unitOf(r)};  k = ${nf(kk.toFixed(2))};  P ≈ ${pct(r.P)} %`;
  }

  /* ILAC P14:09/2020 §5.2 statement */
  function ilacNote(r) {
    return i18n.t(r.kMethod === 'k2' ? 'ilac_note_k2' : 'ilac_note').replace('{P}', pct(r.P));
  }

  const CONF_KEYS = { ok: 'conf_ok', fail: 'conf_fail', zone: 'conf_zone', na: 'conf_na' };
  function confLabel(code, guarded) {
    if (!code) return '—';
    const cls = code === 'ok' ? 'badge-green' : code === 'fail' ? 'badge-red' : 'badge-orange';
    const txt = i18n.t(CONF_KEYS[code] || 'conf_na') + (guarded && code !== 'zone' && code !== 'na' ? ' ' + i18n.t('conf_reliable') : '');
    return `<span class="badge ${cls}">${txt}</span>`;
  }

  /* P07b: oshkor bo'lmagan model (JCGM 102:2011 §6.3) — Nyuton yechimi, qoldiq, cond₁(C_y) va U_y qaysi yo'l bilan
     hisoblangani (Annex B yoki LU). Egasi qarori 2026-11-19: shart soni hisobotda ko'rsatiladi. */
  function implicitLine(r) {
    const im = r && r.implicit;
    if (!im) return '';
    const num = v => (isFinite(v) ? Calc.fmtSci(v, 3) : '∞');
    const start = (im.unknowns || []).map((n, j) => `${escHtml(n)}⁽⁰⁾ = ${escHtml(nfs(im.start[j]))}`).join(LS + ' ');
    return `<span data-implicit-info="${escHtml(im.covarianceMethod || '')}">${i18n.t('imp_newton')} (JCGM 102:2011 §6.3.1.2): ${i18n.t('imp_start')} ${start}; ` +
      `${i18n.t('imp_iterations')} — ${Number(im.iterations) || 0}; ${i18n.t('imp_residual')} ${num(im.residualRel)}. ` +
      `<span data-implicit-cond="1">${i18n.t('imp_cond')} = ${num(im.cond)}</span>. ` +
      `${i18n.t('imp_cov')}: ${i18n.t(im.covarianceMethod === 'lu' ? 'imp_cov_lu' : 'imp_cov_annexb')}.</span>`;
  }

  function notesHtml(r) {
    return (r.notes || []).map(n => `<div class="text-xs text-muted">ⓘ ${escHtml(i18n.t('n_' + n.code))}</div>`).join('')
      + (r.implicit ? `<div class="text-xs text-muted">ⓘ ${implicitLine(r)}</div>` : '');
  }

  /* ─── P05a: linter topilmalari ("Tekshiruv natijalari") ──────────────
     Topilmalar dvigatel natijasida (result.findings). Eski versiyada saqlangan natijada bu maydon yo'q —
     u holda saqlangan kirish (spec) bo'yicha linter qayta ishga tushiriladi (hisob o'zgarmaydi).
     Blok ekranda ham, bosma hisobotda ham chiqadi; uni yashiradigan parametr yo'q (RISKS R-05).
     Matn va HTML — src/report/findings.js (sof modul, escHtml bilan). */
  const fctx = () => ({ t: k => i18n.t(k), esc: escHtml, sep: SEP });
  /** @param {object|null} [mc]  Monte-Karlo natijasi (undefined — env.mc(r) dan; null — yo'q) */
  function mcOf(r, mc) { return mc !== undefined ? mc : env.mc(r); }
  function findingsOf(r, spec, mc) {
    if (!r || r.error) return [];
    let list = Array.isArray(r.findings) ? r.findings : (spec ? Calc.lint(spec, r) : Calc.lint({}, r));
    // M5 (P20) — MCM talab qilingan (result.mcm.required), lekin natijasi yo'q: hisobot qatlamidan (dvigatel MCM holatini bilmaydi)
    // P24: vektor natijada ham (biror chiqishda talab qilinsa); P27b: oshkormas modelda ham oddiy mcm_required (MCM bajariladi)
    if ((!r.mode || r.mode === 'MULTIVARIATE') && Calc.mcmRequired(r)) {
      const order = { error: 0, warning: 1, info: 2 };
      const m = mcOf(r, mc);
      // MCM normal bo'lmagan korrelyatsiyali kirish sababli natija bermagan (R-23 (3)) — "MCM ni ishga tushiring" maslahati chalg'itadi
      // bosma hisobotga xato MCM null bo'lib keladi (forms.js) — maslahat matni uchungina env.mc(r) dagi joriy holat ham ko'riladi
      const fm = m || env.mc(r);
      const fixKey = fm && fm.error === 'mc_nonnormal_correlation' ? 'fix_mcm_required_nonnormal' : '';
      list = list.concat(Calc.lintMcm(r, m).map(f => (fixKey && f.code === 'mcm_required' ? { ...f, fixKey } : f)))
        .sort((a, b) => order[a.severity] - order[b.severity]);
    }
    // X9 — hisobot qatlamining o'z-o'zini tekshiruvi: chop etiladigan yaxlitlangan satrlar
    if (!r.mode && isFinite(r.y) && isFinite(r.U)) {
      const rr = rounded(r);
      list = list.concat(Calc.lintReported({ y: rr.yround.toFixed(rr.digits), U: rr.Uround.toFixed(rr.digits) }, 'GUM'));
    }
    return list;
  }
  function findingsHtml(r, o) {
    const opt = o || {};
    const scope = opt.scope || 'gum';
    return Calc.findingsBlockHTML(findingsOf(r, opt.spec, opt.mc), { ...fctx(), scope, print: !!opt.print,
      acceptances: opt.acceptances || env.acceptances(scope), canAccept: !opt.print && env.canAccept() && !opt.readOnly,
      legacy: opt.legacy, legacyOn: opt.legacyOn, showEmpty: !!opt.showEmpty });
  }
  function statusOf(r, o) {
    const opt = o || {};
    return Calc.findingsStatus(findingsOf(r, opt.spec, opt.mc), opt.acceptances || env.acceptances(opt.scope || 'gum'));
  }
  /** Hisobotdagi majburiy belgilar: ν qoidasi, MC seed va M, BETA / unverified, dvigatel versiyasi */
  function marksHtml(r, o) {
    const marks = Calc.reportMarks(r, { t: k => i18n.t(k), mc: (o && o.mc) || null });
    if (!marks.length) return '';
    return `<div class="report-marks" data-report-marks="1">${marks.map(m => `<div class="report-mark" data-report-mark="${escHtml(m.key)}">${escHtml(m.text)}</div>`).join('')}</div>`;
  }
  /** "RASMIY EMAS" suv belgisi + U = 0 / U < CMC belgisi (bosma hisobot boshida) */
  function officialMarksHtml(statuses) {
    const merged = { official: statuses.every(x => x.official), critical: [...new Set(statuses.flatMap(x => x.critical))] };
    merged.mustFlag = merged.critical.length > 0;
    return Calc.watermarkHTML(merged, fctx()) + Calc.criticalMarkHTML(merged, fctx());
  }
  /** Laboratoriya sozlamasi bo'yicha bloklash: criticalMode = 'block' (U = 0, U < CMC) yoki cmcMode = 'block' (U < CMC) */
  function blockedBy(statuses) {
    const lab = env.lab();
    if (!lab) return null;
    const crit = new Set(statuses.flatMap(x => x.critical));
    if (lab.criticalMode === 'block' && crit.size) return crit.has('zero_u') ? 'zero_u' : 'below_cmc';
    if (lab.cmcMode === 'block' && crit.has('below_cmc')) return 'below_cmc';
    return null;
  }

  /* Model turi (RISKS R-07): hisobotda har doim ko'rsatiladi; ko'rsatilmagan bo'lsa muvofiqlik bayonoti berilmaydi */
  function modelKindLine(r) { return escHtml(Calc.modelKindText(r, k => i18n.t(k), SEP).text); }
  function nuUsedText(r) {
    const c = r.coverage;
    if (!c) return nuText(r.nuEff); // P03 dan oldingi saqlangan natija
    if (!isFinite(c.nuUsed)) return '∞';
    return c.nuRule === 'floor' ? String(c.nuUsed) : nf((+c.nuUsed.toFixed(2)).toString());
  }
  function nuRuleText(r) {
    const rule = (r.coverage && r.coverage.nuRule) || 'floor';
    return `${i18n.t('nu_rule_line')}: ${i18n.t('nu_rule_' + rule)}`;
  }

  function confKind(r) { return ['error', 'value'].includes(r.modelKind) ? r.modelKind : 'unknown'; }
  function confPending(r) { return !!r.conf && (r.conf.pending || confKind(r) === 'unknown' || r.deviation === null || r.deviation === undefined); }
  /* Qaror qoidasi va muvofiqlik bayonoti (P05b). Ref: JCGM 106:2012 §7–8; ILAC G8:09/2019 §4.2, §5.2;
     ISO/IEC 17025:2017 §7.1.3, §7.8.6 (ILAC G8 §2.3, §2.6–2.7 dagi iqtiboslar bo'yicha).
     Chegara yoki qaror qoidasi berilmagan bo'lsa bayonot CHIQMAYDI (faqat eslatma). Eski saqlangan natijada
     (ENGINE < 2.5.0 — `decision` maydoni yo'q) ham bayonot berilmaydi: qayta hisoblash kerak. */
  const VERDICT_KEYS = { pass: 'dr_pass', fail: 'dr_fail', conditional_pass: 'dr_cond_pass', conditional_fail: 'dr_cond_fail' };
  function verdictBadge(d) {
    const cls = d.verdict === 'pass' ? 'badge-green' : d.verdict === 'fail' ? 'badge-red' : 'badge-orange';
    return `<span class="badge ${cls}" data-decision-verdict="${escHtml(d.verdict)}">${escHtml(i18n.t(VERDICT_KEYS[d.verdict]))}</span>`;
  }
  function decisionOf(r, decision) { return decision !== undefined ? decision : (r.decision === undefined ? null : r.decision); }
  /** Jadval katagi uchun qisqa ko'rinish */
  function decisionCell(r, decision) {
    const d = decisionOf(r, decision);
    if (!d) return '—';
    if (d.error) return `<span class="badge badge-red">${escHtml(i18n.t('dr_error_short'))}</span>`;
    if (d.pending) return `<span class="badge badge-orange" data-conf-pending="1">${escHtml(i18n.t(d.pending === 'rule' ? 'dr_pending_rule_short' : 'mk_pending_short'))}</span>`;
    return verdictBadge(d);
  }
  function limitText(v) { return v === null || v === undefined ? '—' : Calc.fmtSci(v, 6); }
  function decisionLines(r, decision) {
    const d = decisionOf(r, decision);
    const s = escHtml(r.symbol);
    if (!d) {
      // eski natija (decision maydoni yo'q), lekin chegara bor: qayta hisoblash so'raladi
      return r.decision === undefined && r.conf && r.conf.mpe > 0 && !confPending(r)
        ? [`<span data-decision-pending="recalc">⚠ ${escHtml(i18n.t('dr_pending_recalc'))}</span>`] : [];
    }
    if (d.pending === 'rule') return [`<span data-decision-pending="rule">⚠ ${escHtml(i18n.t('dr_pending_rule'))}</span>`];
    if (d.pending === 'limit') return [`<span data-decision-pending="limit">⚠ ${escHtml(i18n.t('dr_pending_limit'))}</span>`];
    if (d.pending) return [];                                   // model turi / nominal — yuqorida (mk_pending)
    if (d.error) return [`<span data-decision-error="${escHtml(d.error)}">⚠ ${escHtml(i18n.t('dr_error'))} (${escHtml(d.error)})</span>`];
    const u = unitOf(r);
    const pctOf = v => (v * 100 >= 99.995 ? '> 99,99' : v * 100 < 0.005 ? '< 0,01' : nf((v * 100).toFixed(2)));
    const lines = [];
    const tol = d.type === 'two_sided' ? `${limitText(d.lower)} ≤ ${s} ≤ ${limitText(d.upper)}` : (d.type === 'upper' ? `${s} ≤ ${limitText(d.upper)}` : `${s} ≥ ${limitText(d.lower)}`);
    lines.push(`<span data-decision-limits="${escHtml(d.type)}">${escHtml(i18n.t('dr_limits'))}: ${tol}${u}</span>`);
    const ruleText = d.rule === 'simple' ? i18n.t('dr_rule_simple')
      : i18n.t(d.r < 0 ? 'dr_rule_guard_reject' : 'dr_rule_guard').replace('{r}', nfs(d.r)).replace('{w}', Calc.fmtSci(Math.abs(d.w), 3));
    lines.push(`<span data-decision-rule="${escHtml(d.rule)}">${escHtml(i18n.t('dr_rule'))}: ${escHtml(ruleText)}${u}; ${escHtml(i18n.t('dr_statement_' + d.statement))}</span>`);
    const acc = d.type === 'two_sided' ? `[${limitText(d.acceptLower)}; ${limitText(d.acceptUpper)}]` : (d.type === 'upper' ? `≤ ${limitText(d.acceptUpper)}` : `≥ ${limitText(d.acceptLower)}`);
    lines.push(`${escHtml(i18n.t('dr_accept'))}: ${acc}${u}${d.tur !== null ? `;   TUR = ${nf(d.tur.toFixed(2))}` : ''}`);
    lines.push(`<span data-decision-pc="1">${escHtml(i18n.t('dr_pc'))}: p<sub>c</sub> = ${pctOf(d.pc)} %;   ${escHtml(i18n.t(d.riskKind === 'consumer' ? 'dr_risk_consumer' : 'dr_risk_producer'))}: ${pctOf(d.specificRisk)} % <span class="text-xs text-muted">(${escHtml(i18n.t('dr_normal'))})</span></span>`);
    lines.push(`<span data-decision-statement="${escHtml(d.verdict)}"><strong>${escHtml(i18n.t('dr_result'))}:</strong> ${verdictBadge(d)}</span>`);
    lines.push(`<span data-decision-agreement="${d.agreement ? '1' : '0'}">${escHtml(i18n.t('dr_agreement'))}: ${d.agreement ? escHtml(d.agreement) : escHtml(i18n.t('dr_agreement_none'))}</span>`);
    return lines;
  }
  function confLines(r, conf, decision) {
    const c = conf || r.conf, s = escHtml(r.symbol);
    const d = decisionOf(r, decision);
    const lines = [];
    if (!c && !d) return lines;
    lines.push(`<span data-model-kind-line="${confKind(r)}">${modelKindLine(r)}</span>`);
    if (c && confPending(r)) {
      if (c.mpe > 0) lines.push(`MPE = ±${Calc.fmtSci(c.mpe, 4)}${unitOf(r)};   U / MPE = ${nf((c.ratio !== null && c.ratio !== undefined ? c.ratio : r.U / c.mpe).toFixed(3))}`);
      lines.push(`<span data-conf-pending="${escHtml((c.pending) || 'model_kind')}">⚠ ${escHtml(i18n.t(c.pending === 'nominal' ? 'mk_pending_nominal' : 'mk_pending'))}</span>`);
      return lines;
    }
    if (!c && d && (d.pending === 'model_kind' || d.pending === 'nominal')) {
      lines.push(`<span data-conf-pending="${escHtml(d.pending)}">⚠ ${escHtml(i18n.t(d.pending === 'nominal' ? 'mk_pending_nominal' : 'mk_pending'))}</span>`);
      return lines;
    }
    // og'ish belgisi: |E| yoki |Y − Y_nom|
    const dev = confKind(r) === 'value' ? `|${s} − ${escHtml(nfs(r.nominal))}|` : `|${s}|`;
    if (c && c.mpe > 0) {
      lines.push(`MPE = ±${Calc.fmtSci(c.mpe, 4)}${unitOf(r)};   U / MPE = ${nf(c.ratio.toFixed(3))}`);
      if (c.ratio > 1) lines.push(`⚠ ${i18n.t('w_u_gt_mpe')}`);
    } else if (c) {
      lines.push(i18n.t('conf_zero_mpe'));
    }
    lines.push(...decisionLines(r, decision));
    if (r.gamma !== null && r.gamma !== undefined) lines.push(`${i18n.t('conf_gamma')}: γ = ${dev} / ${i18n.t('set_range').toLowerCase()} · 100 = ${nf(r.gamma.toFixed(3))} %`);
    return lines;
  }

  /* Monte-Karlo natijasi (P06). Hisobotda majburiy: interval turi, P, M, generator, urug', n_dig (JCGM 101:2008 §7.9, §8).
     Tekshiruv (§8.1.3) tanlangan interval turi bo'yicha; ikkinchi tur — ma'lumot uchun. LPU tasdiqlanmasa,
     natija sifatida MCM intervali ko'rsatiladi (M3 topilmasi bilan birga). */
  /** MCM sonli toleransga yetmagan (M chegarasi yoki qat'iy M yetarli emas): §8 solishtiruvi ishonchli emas.
      Ref: JCGM 101:2008 §8.2 — tekshiruv uchun MCM natijalari δ/5 sonli toleransga yetgan bo'lishi kerak; §7.9.4 — barqarorlashuv mezoni. */
  function mcNotConverged(mc) {
    return !!(mc && mc.validation && mc.validation.requested !== false && mc.validation.met === false);
  }
  /** Og'ir dumli chiqish: ν ≤ 2 bo'lgan t-kirish — u(y) aniqlanmagan (JCGM 101:2008 §6.4.9.4; dvigatel: uDefined / varianceUndefined). */
  function mcHeavyTailed(mc) {
    return !!mc && (mc.uDefined === false || (Array.isArray(mc.varianceUndefined) && mc.varianceUndefined.length > 0));
  }
  /** §8 xulosasi berilmaydigan holat. Egasi qarori (2026-11-20, R-29):
      — MCM yaqinlashmagan bo'lsa "tasdiqlandi" yozuvi TAQIQLANGAN (har qanday modelda);
      — og'ir dumli modelda yaqinlashmasa — "LPU validatsiyasi o'tkazilmadi" (erishilgan n_dig va M bilan).
      Yengil dumli modelda yaqinlashmagan MCM bilan "tasdiqlanmadi" — avvalgidek (egasi qarorini kutadi, R-29). */
  function mcNotPerformed(mc) {
    return mcNotConverged(mc) && (mc.validated === true || mcHeavyTailed(mc));
  }
  /* P27b: oshkor bo'lmagan model MCM si — usul satri (har sinovda tenglama yechilgan; boshlang'ich nuqta LPU bahosi — Q-27e;
     iteratsiyalar va yaqinlashmagan sinovlar soni — natijadan, `mc.implicit`). Oshkor modelda bu satr yo'q.
     Ref: JCGM 101:2008 §5.1, §7; JCGM 102:2011 §6.3, §7.4 (oshkormas model uchun alohida band — tekshirilmagan) */
  function mcImplicitLine(mc) {
    const im = mc.implicit;
    const text = lt(i18n.t('mc_implicit_line')).replace('{mean}', nf(roundHalfAway(im.iterationsMean, 2).toFixed(2))).replace('{max}', String(im.iterationsMax)).replace('{failed}', String(im.failed));
    return `<span data-mc-implicit="1">${escHtml(text)}</span>`;
  }

  function mcVerdict(mc) {
    if (mcNotPerformed(mc)) {
      const a = mc.nDigAchieved !== null && mc.nDigAchieved !== undefined ? String(mc.nDigAchieved) : '—';
      return `<span class="badge badge-orange" data-mc-validation="not-performed">${escHtml(lt(i18n.t('mc_not_performed')
        .replace('{n}', String(mc.nDig || 2)).replace('{a}', a).replace('{M}', cnt(Number(mc.M)))))}</span>`;
    }
    return mc.validated ? `<span class="badge badge-green" data-mc-validation="valid">${i18n.t('mc_valid')}</span>`
      : `<span class="badge badge-orange" data-mc-validation="not-valid">${i18n.t('mc_not_valid')}</span>`;
  }
  function mcLines(r, mc) {
    const d = rounded(r).digits + 1;
    const shortest = (mc.interval || 'shortest') !== 'symmetric';
    const main = shortest ? [mc.low, mc.high] : [mc.symLow, mc.symHigh];
    const other = shortest ? [mc.symLow, mc.symHigh] : [mc.low, mc.high];
    const mainKey = shortest ? 'mc_interval' : 'mc_interval_sym', otherKey = shortest ? 'mc_interval_sym' : 'mc_interval';
    const rngName = mc.rng && mc.rng.name ? mc.rng.name : 'xorshift32-legacy';
    const ad = mc.adaptive || {};
    const nDig = mc.nDig || 2;
    const lines = [
      // Egasi qarori (Q-5): ν ≤ 2 bo'lgan t-kirishda u(y) aniqlanmagan (JCGM 101:2008 §6.4.9.4, §7.6 Note 2) — son ko'rsatilmaydi
      `M = ${cnt(mc.M)};  ${i18n.t('res_y')} = ${Calc.fmtSci(mc.mean, 8)};  ` +
        (mc.uDefined === false ? `<span data-mc-u-undefined="1">${i18n.t('mc_u_undefined')}</span>` : `u = ${Calc.fmtSci(mc.u)}`),
      `<span data-mc-interval="${shortest ? 'shortest' : 'symmetric'}">${i18n.t(mainKey)} (${pct(mc.P)} %): [${nf(main[0].toFixed(d))}; ${nf(main[1].toFixed(d))}]  →  ${i18n.t('mc_half')} ${Calc.fmtSci((main[1] - main[0]) / 2, 3)}</span>`,
      `${i18n.t(otherKey)} (${pct(mc.P)} %): [${nf(other[0].toFixed(d))}; ${nf(other[1].toFixed(d))}]`,
      `GUM: [${nf(mc.gumLow.toFixed(d))}; ${nf(mc.gumHigh.toFixed(d))}]  →  U = ${Calc.fmtSci(mc.gumU, 3)}`,
    ];
    const val = mc.validation || {};
    // §8 xulosasi faqat tekshiruv so'ralganda (oddiy MCM da berilmaydi — egasi qarori Q-8)
    if (mc.validated !== null && mc.validated !== undefined) {
      lines.push(`JCGM 101 §8: n_dig = ${nDig};  δ = ${Calc.fmtSci(mc.delta, 2)};  d_low = ${Calc.fmtSci(mc.dLow, 2)}${LS}  d_high = ${Calc.fmtSci(mc.dHigh, 2)}  →  ` +
        mcVerdict(mc));
    }
    // MCM natijalarining sonli toleransi: talab (§8.2: δ/5; oddiy MCM: δ) va erishilgani (2·max s); δ ga tushirilgan bo'lsa — belgi
    if (val.required !== null && val.required !== undefined) {
      lines.push(`<span data-mc-tolerance="${val.met ? 'met' : 'not-met'}">${i18n.t('mc_tol_line')}: ${i18n.t('mc_tol_required')} ${val.tolDivisor > 1 ? 'δ/' + val.tolDivisor : 'δ'} = ${Calc.fmtSci(val.required, 2)};  ` +
        `${i18n.t('mc_tol_achieved')} = ${Calc.fmtSci(val.achieved, 2)}` +
        (val.lowered ? `;  <strong data-mc-tol-lowered="1">${i18n.t('mc_tol_lowered')}</strong>` : '') + '</span>');
    }
    lines.push(
      `<span data-mc-run="1">${i18n.t('mc_generator')}: ${escHtml(rngName)};  ${i18n.t('mc_seed')} = ${escHtml(nfs(mc.seed))};  ` +
        `${i18n.t(ad.enabled ? 'mc_mode_adaptive' : 'mc_mode_fixed')}` +
        (ad.enabled ? ` (JCGM 101 §7.9.4): ${i18n.t('mc_blocks')} ${mc.blocks} × ${cnt(mc.blockSize)} — ${i18n.t(ad.converged ? 'mc_converged' : 'mc_not_converged')}` : '') +
        (mc.nDigAchieved !== null && mc.nDigAchieved !== undefined ? `;  ${i18n.t('mc_ndig_achieved')} = ${mc.nDigAchieved}` : '') + '</span>');
    if (mc.implicit) lines.push(mcImplicitLine(mc));
    if (mc.validated === false && !mcNotPerformed(mc)) {
      lines.push(`<strong data-mc-result="1">${i18n.t('mc_result_instead')}: ${escHtml(r.symbol)} = ${nf(mc.mean.toFixed(d))}${unitOf(r)};  ` +
        `${i18n.t(mainKey)} (${pct(mc.P)} %): [${nf(main[0].toFixed(d))}; ${nf(main[1].toFixed(d))}]${unitOf(r)}</strong>`);
    }
    return lines;
  }
  /** MC topilmalari (M2–M4) — ekranda va bosma hisobotda (yashirilmaydi) */
  function mcFindingsHtml(mc, o) {
    const list = mc && Array.isArray(mc.findings) ? mc.findings : [];
    if (!list.length) return '';
    return Calc.findingsBlockHTML(list, { ...fctx(), scope: 'mc', print: !!(o && o.print), acceptances: {}, canAccept: false });
  }

  /* ─── P20 (MET-01): LPU → MCM qaror qoidasi — sabablar va tekshiruv holati ───────────
     result.mcm = { required, reasons } (src/engine/mcm-decision.js; chegaralar — loyiha qarori, egasi 2026-11-21).
     Holat: running (faqat ekranda) | pending | failed | not_converged | validated | rejected | performed.
     Ref: JCGM 101:2008 §5.7, §5.8 (LPU shartlari), §8.1 (GUM natijasini MCM bilan tekshirish). */
  function mcmReasonText(x) {
    const code = `(${x.code})`;
    const put = (key, map) => Object.entries(map).reduce((txt, [k, v]) => txt.split('{' + k + '}').join(String(v)), i18n.t(key));
    if (x.code === 'a') {
      return typeof x.value === 'number'
        ? `${code} ${put('mcm_reason_a_index', { v: Calc.fmtSci(x.value, 2), t: nfs(x.threshold) })}`
        : `${code} ${put('mcm_reason_a_zero', { p: x.param || '' })}`;
    }
    if (x.code === 'b') return `${code} ${put('mcm_reason_b', { p: x.param || '', s: x.source || '', v: nf(Number(x.value).toFixed(2)), t: nf(Number(x.threshold).toFixed(2)) })}`;
    if (x.code === 'c') {
      return typeof x.value === 'number'
        ? `${code} ${put('mcm_reason_c_bound', { b: i18n.t(x.source === 'lower' ? 'mcm_bound_lower' : 'mcm_bound_upper'), v: Calc.fmtSci(x.value, 2), t: Calc.fmtSci(Number(x.threshold), 2) })}`
        : `${code} ${put('mcm_reason_c_dist', { s: x.source || '', d: distLabel(x.value) })}`;
    }
    return `${code} ${put('mcm_reason_d', { v: nf(Number(x.value).toFixed(1)), t: nfs(x.threshold) })}`;
  }
  /** Sabablar ro'yxati (escape qilingan HTML bo'laklari). Vektor natijada (P24) — har chiqishniki, chiqish belgisi bilan. */
  function mcmReasons(r) {
    const vec = !!r && r.mode === 'MULTIVARIATE';
    return Calc.mcmList(r).flatMap(x => ((x.mcm && x.mcm.reasons) || []).map(y => escHtml((vec ? x.symbol + ': ' : '') + mcmReasonText(y))));
  }
  /* P24: fizik chegara (settings.physicalBounds — o'lchanuvchi Y ning chegarasi, Y birligida) va baholanmagan shartlar.
     Chegara berilgan bo'lsa — bitta qator ("Fizik chegara: [quyi; yuqori] — JCGM 101:2008 §5.7"); berilmagan tomon — "−∞" / "+∞".
     Sonlar nf() orqali (o'nlik ajratgich sozlamasi). Natija va MCM namunalari chegaraga QIRQILMAYDI. */
  function mcmBoundsLines(r) {
    if (!r) return [];
    const vec = r.mode === 'MULTIVARIATE';
    const items = vec ? (r.results || []).map((x, j) => ({ sym: (r.symbols || [])[j] || '', pb: x.physicalBounds, unit: x.unit })) : [{ sym: '', pb: r.physicalBounds, unit: r.unit }];
    return items.filter(x => x.pb).map(x => `<div class="mcm-status-line" data-mcm-bounds="${escHtml(x.sym)}">${escHtml(i18n.t('mcm_bounds'))}${x.sym ? ' (' + escHtml(x.sym) + ')' : ''}: ` +
      `[${isFinite(x.pb.lower) ? nfs(x.pb.lower) : '−∞'}; ${isFinite(x.pb.upper) ? nfs(x.pb.upper) : '+∞'}]${x.unit ? ' ' + escHtml(x.unit) : ''} — JCGM 101:2008 §5.7</div>`);
  }
  function mcmUnevaluatedLine(r) {
    const codes = [...new Set(Calc.mcmList(r).flatMap(x => (x.mcm && x.mcm.unevaluated) || []))];
    return codes.length ? `<div class="mcm-status-line" data-mcm-unevaluated="${escHtml(codes.join(','))}">${escHtml(i18n.t('mcm_unevaluated_a'))}</div>` : '';
  }
  /**
   * "MCM tekshiruvi talab qilinadi: (b) V — … 0,92 > 0,50 — bajarilmoqda / tasdiqlandi / rad etildi / yaqinlashmadi".
   * P24: vektor natija (mode: 'MULTIVARIATE' — ko'p o'lchovli MCM, JCGM 102:2011 §7–8); P27b: oshkormas model ham shu yo'lda
   * ham; MCM talab qilinmasa ham fizik chegara yoki baholanmagan shart bo'lsa — qisqa ma'lumot bloki.
   * @param {{mc?:object|null, running?:boolean, print?:boolean, progress?:string}} [o]
   */
  function mcmSection(r, o) {
    const opt = o || {};
    const vec = !!r && r.mode === 'MULTIVARIATE';
    if (!r || r.error || (r.mode && !vec)) return '';
    const extra = mcmBoundsLines(r).join('') + mcmUnevaluatedLine(r);
    if (!Calc.mcmRequired(r)) {
      if (!extra) return '';
      return `<div class="mcm-status mcm-status-info" data-mcm-status="not_required">
        <div class="mcm-status-head"><strong>${escHtml(i18n.t('mcm_title_info'))}</strong> <span class="badge badge-green" data-mcm-verdict="not_required">${escHtml(i18n.t('mcm_state_not_required'))}</span></div>
        ${extra}
        <div class="mcm-status-note text-xs">${escHtml(i18n.t('mcm_note'))}</div>
      </div>`;
    }
    const mc = mcOf(r, opt.mc);
    const state = opt.running ? 'running' : Calc.mcmState(r, mc);
    const cls = state === 'validated' ? 'badge-green' : state === 'running' ? 'badge-blue' : 'badge-orange';
    const draft = state === 'pending' || state === 'failed' || state === 'unsupported';
    const reasons = mcmReasons(r);
    const verdict = `<span class="badge ${cls}" data-mcm-verdict="${state}">${escHtml(i18n.t('mcm_state_' + state))}</span>`;
    const live = opt.print ? '' : ' role="status" aria-live="polite"';
    return `<div class="mcm-status" data-mcm-status="${state}"${live}>
        <div class="mcm-status-head"><strong>${escHtml(i18n.t('mcm_title'))}</strong> ${verdict}${opt.running ? ` <span class="text-xs mono" data-mcm-progress="1">${escHtml(opt.progress || '')}</span>` : ''}</div>
        <ul class="mcm-reasons" data-mcm-reasons="${reasons.length}">${reasons.map(x => `<li>${x}</li>`).join('')}</ul>${extra}
        ${!vec && mc && !mc.error && mc.validated !== null && mc.validated !== undefined ? `<div class="mcm-status-line" data-mcm-s8="1">JCGM 101 §8: δ = ${Calc.fmtSci(mc.delta, 2)};  d_low = ${Calc.fmtSci(mc.dLow, 2)}${LS}  d_high = ${Calc.fmtSci(mc.dHigh, 2)}  →  ${mcVerdict(mc)}</div>` : ''}
        ${draft ? `<div class="mcm-status-line mcm-status-warn" data-mcm-draft="1">${escHtml(i18n.t(state === 'unsupported' ? 'mcm_warn_unsupported' : state === 'failed' ? 'mcm_warn_failed' : 'mcm_warn_pending'))}</div>` : ''}
        <div class="mcm-status-note text-xs">${escHtml(i18n.t('mcm_note'))}</div>
      </div>`;
  }

  /** P16: asosiy natija kartasi — y (katta), ± U, k, P, ν_eff va uning qoidasi; noaniqlik tasmasi (./ribbon.js).
      Hammasi natijadan; yaxlitlash — rounded() (rounding.js). mc — Monte-Karlo natijasi (bo'lsa, intervallari chiziladi). */
  function heroCard(r, o) {
    const mc = (o && o.mc) || null;
    const rr = rounded(r);
    const [yText, uText] = nf(rr.resultText).split(' ± ');
    const plain = `${r.symbol} = (${nf(rr.resultText)})${r.unit ? ' ' + r.unit : ''}; k = ${nf(r.k.toFixed(2))}; P ≈ ${pct(r.P)} %`;
    // P16b: MCM gistogrammasi (mc.histogram bo'lsa) — sonlar yozuvda mahalliylashtiriladi (M — cnt, ulush — nf); koordinatalar emas
    const hist = mc ? ribbonHistogram({ y: r.y, uc: r.uc, U: r.U, mc }) : null;
    const histDrawn = !!(hist && hist.bars.length);
    const histTitle = histDrawn ? i18n.t('rb_hist_title').replace('{M}', cnt(hist.M)).replace('{bins}', String(hist.bins)) : '';
    const ribbon = ribbonSvg({ y: r.y, uc: r.uc, U: r.U, roundUp: r.roundUp, mc, esc: escHtml, nf,
      labels: { title: plain, lpu: i18n.t('rb_lpu'), mcShortest: i18n.t('mc_interval'), mcSymmetric: i18n.t('mc_interval_sym'), hist: histTitle } });
    const hh = histDrawn ? mc.histogram : null;
    const histLegend = histDrawn
      ? ` <span data-ribbon-hist-legend="1">${escHtml(i18n.t('rb_legend_hist').replace('{M}', cnt(hist.M)).replace('{bins}', String(hist.bins))
          .replace('{pl}', nf((hh.pLow * 100).toFixed(2))).replace('{ph}', nf((hh.pHigh * 100).toFixed(2))))} <span data-ribbon-hist-outside="${hist.outside}">${escHtml(i18n.t('rb_hist_outside')
          .replace('{n}', cnt(hist.outside)).replace('{p}', nf((hist.outside / hist.M * 100).toFixed(2))))}.</span></span>`
      : (mc && !mc.error && !mc.histogram && Number.isFinite(mc.low) ? ` <span data-ribbon-nohist="1">${escHtml(i18n.t('rb_legend_nohist'))}</span>` : '');
    return `
      <section class="hero-card" data-hero="1">
        <div class="hero-label">${i18n.t('res_statement')}</div>
        <div class="hero-value mono" data-hero-value="1">
          <span class="hero-sym">${escHtml(r.symbol)} =</span>
          <span class="hero-y">${escHtml(yText)}</span>
          <span class="hero-pm">± ${escHtml(uText)}</span>
          ${r.unit ? `<span class="hero-unit">${escHtml(r.unit)}</span>` : ''}
        </div>
        <div class="hero-meta mono" data-hero-meta="1">
          <span>k = ${nf(r.k.toFixed(2))}</span><span>P ≈ ${pct(r.P)} %</span><span>ν_eff = ${nuText(r.nuEff)}</span><span class="hero-rule">${escHtml(nuRuleText(r))}</span>
        </div>
        ${ribbon ? `<div class="hero-ribbon">${ribbon}</div>
        <p class="hero-legend text-xs">${escHtml(i18n.t('rb_legend'))}${mc ? ' ' + escHtml(i18n.t('rb_legend_mc')) : ''}${histLegend}</p>` : ''}
        <p class="hero-note text-xs">${ilacNote(r)}</p>
      </section>`;
  }
  /** P16: KPI plitkalari — u_c, ν_eff, k, ustun manba ulushi (dvigatel natijasidagi eng katta |ulush|) */
  function dominantSource(r) {
    const rows = (r.budget || []).filter(b => isFinite(b.share));
    if (!rows.length) return null;
    const top = rows.reduce((a, b) => (Math.abs(b.share) > Math.abs(a.share) ? b : a));
    return { name: budgetName(top), share: top.share, kind: top.kind };
  }
  function kpiTiles(r) {
    const dom = dominantSource(r);
    const tiles = [
      { key: 'uc', label: i18n.t('kpi_uc'), value: Calc.fmtSci(r.uc), sub: r.relUc !== null && r.relUc !== undefined ? nf(r.relUc.toFixed(4)) + ' %' : (r.unit || '') },
      { key: 'nu', label: 'ν_eff', value: nuText(r.nuEff), sub: 'Welch–Satterthwaite', warn: isFinite(r.nuEff) && r.nuEff < NU_LOW },
      { key: 'k', label: i18n.t('res_k'), value: nf(r.k.toFixed(3)), sub: `P = ${pct(r.P)} %` },
      { key: 'U', label: i18n.t('res_U'), value: Calc.fmtSci(r.U), sub: r.relU !== null && r.relU !== undefined ? nf(r.relU.toFixed(4)) + ' %' : (r.unit || '') },
    ];
    if (dom) tiles.push({ key: 'dominant', label: i18n.t('kpi_dominant'), value: nf(dom.share.toFixed(1)) + ' %', subHtml: dom.name, warn: Math.abs(dom.share) > 50 });
    return `
      <div class="kpi-grid" data-kpi-grid="1">
        ${tiles.map(k => `
          <div class="kpi-tile${k.warn ? ' kpi-warn' : ''}" data-kpi="${k.key}">
            <div class="kpi-label math">${k.label}</div>
            <div class="kpi-value mono">${k.value}</div>
            <div class="kpi-sub">${k.subHtml !== undefined ? k.subHtml : escHtml(k.sub || '')}</div>
          </div>`).join('')}
      </div>`;
  }

  function renderKPIs(r) {
    const kpis = [
      { label: `${i18n.t('res_y')} ${escHtml(r.symbol)}`, value: Calc.fmtSci(r.y, 8), unit: r.unit, cls: '' },
      { label: i18n.t('kpi_uc'),     value: Calc.fmtSci(r.uc), unit: r.relUc !== null ? nf(r.relUc.toFixed(4)) + ' %' : '', cls: '' },
      { label: 'ν_eff',              value: nuText(r.nuEff),   unit: 'Welch–Satterthwaite', cls: '' },
      { label: i18n.t('res_k'),      value: nf(r.k.toFixed(3)),    unit: `P = ${pct(r.P)} %`, cls: '' },
      { label: i18n.t('res_U'),      value: Calc.fmtSci(r.U),  unit: r.relU !== null ? nf(r.relU.toFixed(4)) + ' %' : '', cls: 'kpi-success' },
    ];
    return `
      <div class="results-grid">
        ${kpis.map(k => `
          <div class="result-kpi ${k.cls}">
            <div class="result-kpi-label math">${k.label}</div>
            <div class="result-kpi-value">${k.value}</div>
            ${k.unit ? `<div class="result-kpi-unit">${escHtml(k.unit)}</div>` : ''}
          </div>`).join('')}
      </div>`;
  }

  function inputsTable(r, cls) {
    return `
      <table class="${cls}">
        <thead><tr>
          <th>${i18n.t('col_quantity')}</th>
          <th class="cell-num">n</th>
          <th class="cell-num">${i18n.t('foot_mean')}</th>
          <th class="cell-num">s</th>
          <th class="cell-num">u_A</th>
          <th class="cell-num">u_B</th>
          <th class="cell-num">u(x)</th>
          <th class="cell-num">c = ∂${escHtml(r.symbol)}/∂x</th>
          <th class="cell-num">|c|·u(x)</th>
        </tr></thead>
        <tbody>
          ${r.inputs.map(i => `<tr>
            <td><strong>${escHtml(i.name)}</strong></td>
            <td class="cell-num num mono">${i.n}</td>
            <td class="cell-num num mono">${Calc.fmtSci(i.mean, 8)}</td>
            <td class="cell-num num mono">${i.n > 1 ? Calc.fmtSci(i.s) : '—'}</td>
            <td class="cell-num num mono">${i.n > 1 ? Calc.fmtSci(i.uA) : '—'}</td>
            <td class="cell-num num mono">${Calc.fmtSci(i.uB)}</td>
            <td class="cell-num num mono">${Calc.fmtSci(i.u)}</td>
            <td class="cell-num num mono">${Calc.fmtSci(i.c)}</td>
            <td class="cell-num num mono">${Calc.fmtSci(Math.abs(i.c) * i.u)}</td>
          </tr>`).join('')}
        </tbody>
      </table>`;
  }

  function renderInputs(r) {
    return `
      <div class="section-title">${i18n.t('sec_inputs')}</div>
      <div class="formula-box">${escHtml(r.symbol)} = ${escHtml(r.formulaText)}</div>
      <div class="text-xs text-muted" data-model-kind-info="${confKind(r)}">${modelKindLine(r)}</div>
      <div class="budget-table-wrap">${inputsTable(r, 'data-table math-head')}</div>`;
  }

  function budgetRows(r, withBar) {
    return r.budget.map(b => {
      const badge = b.kind === 'A' ? '<span class="badge badge-blue">A</span>'
                  : b.kind === 'B' ? '<span class="badge badge-orange">B</span>'
                  : b.kind === 'second' ? '<span class="badge badge-blue">2</span>'
                  : '<span class="badge badge-green">r</span>';
      const aNote = b.method === 2 ? ', s_p' : b.method === 3 ? ', COOMET' : '';
      const name = b.kind === 'A' ? `${escHtml(b.name)}: ${i18n.t('budget_repeat')} (n = ${b.n}${b.directional ? LS + ' ↑/↓' : ''}${aNote}${LS} ν = ${nuText(b.nu)})`
                 : b.kind === 'B' ? `${escHtml(b.param)}: ${b.auto ? i18n.t('budget_hyst') : escHtml(b.name)}${isFinite(b.nu) ? ` (ν = ${b.nu})` : ''}`
                 : b.kind === 'second' ? escHtml(i18n.t('so_title'))
                 : `${i18n.t('budget_corr')} ${escHtml(b.name)}`;
      const w = Math.min(100, Math.abs(b.share));
      // P16: νᵢ ustuni; kichik ν (chekli va < NU_LOW) sariq bilan belgilanadi — faqat ko'rsatish, hisobga ta'sir qilmaydi
      const noNu = b.kind === 'corr' || b.kind === 'second';
      // Egasi qarori (2026-11-20, R-29 #10): ulushi < NU_LOW_MIN_SHARE % bo'lgan manba va ν = ∞ belgilanmaydi
      const nuLow = !noNu && isFinite(b.nu) && b.nu < NU_LOW && Math.abs(b.share) >= NU_LOW_MIN_SHARE;
      return `<tr>
        <td>${name}</td>
        <td>${badge}</td>
        <td>${b.kind === 'corr' || b.kind === 'second' ? '—' : distLabel(b.dist)}</td>
        <td class="cell-num num mono">${Calc.fmtSci(b.u)}</td>
        <td class="cell-num num mono">${Calc.fmtSci(b.c)}</td>
        <td class="cell-num num mono">${b.ui === null ? '—' : Calc.fmtSci(b.ui)}</td>
        <td class="cell-num num mono">${Calc.fmtSci(b.contrib)}</td>
        <td class="cell-num num mono${nuLow ? ' nu-low' : ''}"${nuLow ? ` data-nu-low="1" title="${escHtml(i18n.t('nu_low_tip'))}"` : ''}>${noNu ? '—' : nuText(b.nu)}</td>
        <td class="cell-num num mono">${nf(b.share.toFixed(2))}${withBar ? `
          <svg class="share-bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect class="${b.share < 0 ? 'neg' : 'pos'}" width="${w}" height="4"/></svg>` : ''}</td>
      </tr>`;
    }).join('');
  }

  function budgetTable(r, cls, withBar) {
    return `
      <table class="${cls}">
        <thead><tr>
          <th>${i18n.t('budget_source')}</th>
          <th>${i18n.t('budget_type')}</th>
          <th>${i18n.t('budget_dist')}</th>
          <th class="cell-num">u(xᵢ)</th>
          <th class="cell-num">cᵢ</th>
          <th class="cell-num">|cᵢ|·u(xᵢ)</th>
          <th class="cell-num">uᵢ²(${escHtml(r.symbol)})</th>
          <th class="cell-num">νᵢ</th>
          <th class="cell-num">${i18n.t('col_share')}</th>
        </tr></thead>
        <tbody>
          ${budgetRows(r, withBar)}
          <tr class="row-total">
            <td colspan="5">${i18n.t('budget_total')}</td>
            <td class="cell-num num mono">${Calc.fmtSci(r.uc)}</td>
            <td class="cell-num num mono">${Calc.fmtSci(r.uc2)}</td>
            <td class="cell-num num mono" data-nu-eff="1">${nuText(r.nuEff)}</td>
            <td class="cell-num num mono">${nf('100.00')}</td>
          </tr>
        </tbody>
      </table>`;
  }

  /** P16: Pareto ko'rinishi — byudjet qatorlari |ulush| bo'yicha kamayish tartibida, yig'ma ulush bilan.
      Hisob yo'q: ulushlar dvigatel natijasidan (r.budget[].share); bu yerda faqat saralash va yig'indi. */
  function paretoRows(r) {
    const rows = r.budget.filter(b => isFinite(b.share)).map(b => ({ b, abs: Math.abs(b.share) })).sort((x, y) => y.abs - x.abs);
    let cum = 0;
    return rows.map(x => { cum += x.b.share; return { name: budgetName(x.b), kind: x.b.kind, share: x.b.share, cumulative: cum }; });
  }
  function budgetName(b) {
    return b.kind === 'A' ? `${escHtml(b.name)}: ${i18n.t('budget_repeat')}`
      : b.kind === 'B' ? `${escHtml(b.param)}: ${b.auto ? i18n.t('budget_hyst') : escHtml(b.name)}`
      : b.kind === 'second' ? escHtml(i18n.t('so_title'))
      : `${i18n.t('budget_corr')} ${escHtml(b.name)}`;
  }
  function budgetPareto(r) {
    const rows = paretoRows(r);
    if (!rows.length) return '';
    return `<ol class="pareto" data-pareto="1">${rows.map(x => `
      <li class="pareto-row" data-pareto-kind="${escHtml(x.kind)}">
        <span class="pareto-name">${x.name}</span>
        <svg class="share-bar pareto-bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect class="${x.share < 0 ? 'neg' : 'pos'}" width="${Math.min(100, Math.abs(x.share)).toFixed(2)}" height="4"/></svg>
        <span class="pareto-share mono">${nf(x.share.toFixed(2))} %</span>
        <span class="pareto-cum mono text-muted">Σ ${nf(x.cumulative.toFixed(1))} %</span>
      </li>`).join('')}</ol>`;
  }

  /* ─── P21: Kragten usuli (QUAM:2012 Appendix E.2) — LPU bilan SOLISHTIRISH ko'rinishi ───────────
     Egasi qarori (R-29): LPU o'rnini bosmaydi — natija kartasi, KPI, muvofiqlik va MCM qarori o'zgarmaydi. Bu yerda faqat
     chizish: `k` — src/engine/kragten.js::kragten(spec, result) natijasi (chaqiruvchi beradi — UI yoki forms.js);
     hisob yo'q (nisbiy farq % — k.relDiff·100, ko'rsatish uchun yaxlitlangan). Hukm chiqarilmaydi, son chegara yo'q.
     Jadval QUAM jadvali shaklida: har KIRISH kattaligi — bitta qator (manba darajasida emas). */
  const KR_REL_DECIMALS = 3;   // nisbiy farq, % — ko'rsatishda o'nlik xonalar (yaxlitlash — rounding.js::roundHalfAway)
  const KR_SHIFT_SIG = 9;      // xᵢ va f(… xᵢ + u(xᵢ) …) — ko'pi bilan 9 qiymatli raqam (farq ko'rinishi uchun; QUAM jadvallaridagi kabi)
  const krNum = v => (isFinite(v) ? nf(String(Number(v.toPrecision(KR_SHIFT_SIG)))) : '—');   // oxiridagi nollarsiz
  function kragtenRel(k) {
    if (k.relDiff === null || k.relDiff === undefined || !isFinite(k.relDiff)) return '—';
    const v = roundHalfAway(k.relDiff * 100, KR_REL_DECIMALS);
    return nf((Object.is(v, -0) ? 0 : v).toFixed(KR_REL_DECIMALS));
  }
  const krPut = (text, vars) => Object.keys(vars).reduce((a, key) => a.split('{' + key + '}').join(vars[key]), text);
  /** Bitta qator (bosma hisobot: byudjet jadvalidan keyin) */
  function kragtenLine(r, k) {
    if (!k || k.error) return '';
    return krPut(escHtml(i18n.t('kr_line')), { ref: escHtml(k.ref || KRAGTEN_REF), y: escHtml(r.symbol), u: Calc.fmtSci(k.u) + unitOf(r), d: kragtenRel(k) });
  }
  function kragtenTable(r, k, cls) {
    const num = v => `<td class="cell-num num mono">${v}</td>`;
    return `
      <table class="${cls} kragten-table" data-kragten-table="1">
        <caption class="visually-hidden">${escHtml(i18n.t('kr_caption'))}</caption>
        <thead><tr>
          <th scope="col">${escHtml(i18n.t('kr_col_input'))}</th>
          <th scope="col" class="cell-num">xᵢ</th>
          <th scope="col" class="cell-num">u(xᵢ)</th>
          <th scope="col" class="cell-num">f(… xᵢ + u(xᵢ) …)</th>
          <th scope="col" class="cell-num">u(${escHtml(r.symbol)}, xᵢ)</th>
          <th scope="col" class="cell-num">u(${escHtml(r.symbol)}, xᵢ)²</th>
        </tr></thead>
        <tbody>
          ${k.rows.map(x => `<tr data-kragten-row="${escHtml(x.param)}">
            <td>${escHtml(x.param)}</td>${num(krNum(x.x))}${num(Calc.fmtSci(x.u))}${num(krNum(x.yShift))}${num(Calc.fmtSci(x.d))}${num(Calc.fmtSci(x.d2))}
          </tr>`).join('')}${k.corr.map(c => `
          <tr data-kragten-corr="1">
            <td colspan="4">${escHtml(i18n.t('kr_corr'))} ${escHtml(c.a)} ↔ ${escHtml(c.b)}: 2·r·u(${escHtml(r.symbol)}, ${escHtml(c.a)})·u(${escHtml(r.symbol)}, ${escHtml(c.b)}), r = ${nf(c.r.toFixed(4))}</td>${num('—')}${num(Calc.fmtSci(c.term))}
          </tr>`).join('')}
          <tr class="row-total" data-kragten-total="1">
            <td colspan="4">${escHtml(i18n.t('kr_total'))}</td>${num(Calc.fmtSci(k.u))}${num(Calc.fmtSci(k.u2))}
          </tr>
        </tbody>
      </table>`;
  }
  /** Jadval ostidagi qatorlar: u(y) Kragten, u_c LPU, nisbiy farq, izoh(lar) — matn satrlari (HTML xavfsiz) */
  function kragtenLines(r, k) {
    const s = escHtml(r.symbol);
    return [
      `<span data-kragten-u="1">${krPut(escHtml(i18n.t('kr_u')), { y: s })} = ${Calc.fmtSci(k.u)}${unitOf(r)}</span>`,
      `<span data-kragten-lpu="1">${krPut(escHtml(i18n.t('kr_u_lpu')), { y: s })} = ${Calc.fmtSci(k.ucLpu)}${unitOf(r)}</span>`,
      `<span data-kragten-rel="1">${escHtml(i18n.t('kr_rel'))} = ${kragtenRel(k)} %</span>`,
      `<span data-kragten-note="1">${krPut(escHtml(i18n.t('kr_note')), { ref: escHtml(k.ref || KRAGTEN_REF), ref3: escHtml(KRAGTEN_NOTE_REF) })}</span>`,
      ...(k.hasSecondOrder ? [`<span data-kragten-second="1">${escHtml(i18n.t('kr_second_order'))}</span>`] : []),
    ];
  }
  /** Qo'llanmaslik / xato sababi (ekranda ko'rinadigan matn; bosmaga chiqmaydi) */
  function kragtenReason(k) {
    if (!k || !k.error) return '';
    if (k.error === 'kragten_undefined_at_shift') return krPut(i18n.t('kr_err_undefined'), { p: String(k.detail || '') });
    if (k.error === 'negative_variance') return i18n.t('kr_err_negative');
    const key = 'kr_reason_' + (k.reason || ''), v = i18n.t(key);
    return v === key ? i18n.t('kr_reason_other') : v;
  }
  /** Ekran: "Kragten" byudjet ko'rinishi (Jadval / Pareto yonida) */
  function kragtenView(r, k) {
    if (!k || k.error) return `<p class="kragten-na text-sm" data-kragten-error="${escHtml(k ? k.error : 'none')}">${escHtml(kragtenReason(k) || i18n.t('kr_reason_other'))}</p>`;
    return `
      <div class="section-title">${escHtml(i18n.t('kr_title'))}</div>
      <div class="budget-table-wrap kragten-wrap">${kragtenTable(r, k, 'data-table math-head')}</div>
      <div class="kragten-summary" data-kragten-summary="1">${kragtenLines(r, k).map(l => `<p class="kragten-line">${l}</p>`).join('')}</div>`;
  }
  /** Bosma: byudjet jadvalidan keyin bitta qator; `table` — to'liq jadval (faqat byudjet asosnomasi shaklida). Xatoda — bo'sh. */
  function kragtenPrint(r, o) {
    const k = o && o.result;
    if (!k || k.error) return '';
    const p9 = l => `<p class="print-note">${l}</p>`;
    return `<p class="print-note" data-report-kragten="line">${kragtenLine(r, k)}</p>` + (o.table ? `
      <div class="print-section" data-report-kragten="table">${escHtml(i18n.t('kr_title'))}</div>
      ${kragtenTable(r, k, 'print-table')}
      ${kragtenLines(r, k).map(p9).join('')}` : '');
  }

  function renderBudget(r) {
    return `
      <div class="section-title">${i18n.t('results_title')}</div>
      <div class="budget-table-wrap">${budgetTable(r, 'data-table math-head', true)}</div>${labSection(r, { acceptances: env.acceptances('gum') })}`;
  }

  /** P11: reestrdan tanlangan manbalar, CMC tekshiruvi, drift asosi (./lab.js). Ishlatilmagan bo'lsa — bo'sh satr. */
  function labSection(r, opt) { return labSectionHTML(env, r, opt); }
  /** P12: malaka sinovlari va usul validatsiyasi bo'limlari (./pt.js, ./validation.js) + barcha topilmalar */
  function ptSection(r, opt) { const o = opt || {}; return ptSectionHTML(env, r, o) + findingsHtml(r, { scope: 'pt', print: !!o.print, showEmpty: false }); }
  function validationSection(r, opt) { const o = opt || {}; return validationSectionHTML(env, r, o) + findingsHtml(r, { scope: 'validation', print: !!o.print, showEmpty: false }); }

  function corrTable(r, cls) {
    return `
      <table class="${cls}">
        <thead><tr>
          <th>${i18n.t('corr_pair')}</th>
          <th class="cell-num">${i18n.t('corr_ra')}</th>
          <th class="cell-num">s(x̄ᵢ,x̄ⱼ)</th>
          <th class="cell-num">u_B(xᵢ,xⱼ)</th>
          <th class="cell-num">u(xᵢ,xⱼ)</th>
          <th class="cell-num">r(xᵢ,xⱼ)</th>
          <th class="cell-num">2·cᵢ·cⱼ·u(xᵢ,xⱼ)</th>
        </tr></thead>
        <tbody>
          ${r.pairs.map(p => `<tr>
            <td>${escHtml(p.a)} ↔ ${escHtml(p.b)}</td>
            <td class="cell-num num mono">${nf(p.rA.toFixed(4))}</td>
            <td class="cell-num num mono">${Calc.fmtSci(p.covA)}</td>
            <td class="cell-num num mono">${Calc.fmtSci(p.covB)}</td>
            <td class="cell-num num mono">${Calc.fmtSci(p.cov)}</td>
            <td class="cell-num num mono">${nf(p.r.toFixed(4))}</td>
            <td class="cell-num num mono">${Calc.fmtSci(p.term)}</td>
          </tr>`).join('')}
        </tbody>
      </table>`;
  }

  function corrNote(r) {
    return `${i18n.t('corr_effect')}: u_c,0 = ${Calc.fmtSci(r.ucNoCorr)} → u_c = ${Calc.fmtSci(r.uc)}
      (${r.corrEffectPct >= 0 ? '+' : ''}${nf(r.corrEffectPct.toFixed(2))} %)`;
  }

  function hasCorrelation(r) { return r.pairs.length && (r.paired || r.pairs.some(p => p.cov !== 0)); }

  function renderCorrelation(r) {
    if (!hasCorrelation(r)) return '';
    return `
      <div class="section-title">${i18n.t('sec_corr')}</div>
      <div class="budget-table-wrap">${corrTable(r, 'data-table math-head')}</div>
      <div class="formula-box">${corrNote(r)}</div>`;
  }

  function stepLines(r) {
    const s = escHtml(r.symbol);
    return [
      `u_c²(${s}) = Σ cᵢ²·u²(xᵢ)${r.pairs.length ? ' + 2·ΣΣ cᵢ·cⱼ·u(xᵢ,xⱼ)' : ''} = ${Calc.fmtSci(r.uc2)}  →  u_c(${s}) = ${Calc.fmtSci(r.uc)}`,
      `ν_eff = u_c⁴ / Σ[(cᵢ·uᵢ)⁴/νᵢ] = ${isFinite(r.nuEff) ? nf(r.nuEff.toFixed(1)) : '∞'}`,
      r.kMethod === 'k2' ? `k = 2 (${i18n.t('set_k_2')})` : `k = t(P = ${pct(r.P)} %; ν = ${nuUsedText(r)}) = ${nf(r.k.toFixed(4))}  (${nuRuleText(r)})`,
      `U = k·u_c = ${nf(r.k.toFixed(4))} × ${Calc.fmtSci(r.uc)} = ${Calc.fmtSci(r.U)}${unitOf(r)}`,
      (rr => `${i18n.t('round_line')} (${i18n.t(r.roundUp ? 'set_round_up' : 'set_round_normal')}): U = ${nf(rr.Uround.toFixed(rr.digits))};  ${escHtml(r.symbol)} = ${nf(rr.yround.toFixed(rr.digits))}`)(rounded(r)),
      ...secondOrderLines(r),
    ];
  }

  /* 2-tartibli hadlar diagnostikasi (JCGM 100:2008 §5.1.2 Note) — standartda u_c ga qo'shilmaydi */
  function secondOrderLines(r) {
    const so = r.secondOrder;
    if (!so || !(so.u2 > 0)) return [];
    const idx = isFinite(so.index) ? nf((so.index * 100).toPrecision(3)) : '∞';
    return [
      `${i18n.t('so_title')}: ${i18n.t('so_line').replace('{u2}', Calc.fmtSci(so.u2)).replace('{idx}', idx)} — ${i18n.t(so.included ? 'so_included' : 'so_not_included')}. ` +
      `${i18n.t(so.validCondition ? 'so_condition' : 'so_condition_bad')}`,
    ];
  }

  function renderSteps(r) {
    return `
      <div class="section-title">${i18n.t('section_expanded')}</div>
      ${stepLines(r).map(l => `<div class="formula-box">${l}</div>`).join('')}`;
  }

  function verifyLines(r) {
    const v = r.verify;
    const s = escHtml(r.symbol);
    return [
      `${s}̄ = Σ${s}ᵢ/n = ${Calc.fmtSci(v.mean, 8)}`,
      `${i18n.t('ver_direct')}: u_A = s(${s}ᵢ)/√n = ${Calc.fmtSci(v.uAdirect)}`,
      `${i18n.t('ver_formula')}: u_A = ${Calc.fmtSci(v.uAformula)}   (Δ = ${nf(v.diffPct.toFixed(3))} %)`,
    ];
  }

  function renderVerify(r) {
    if (!r.verify) return '';
    return `
      <div class="section-title">${i18n.t('sec_verify')}</div>
      ${verifyLines(r).map(l => `<div class="formula-box">${l}</div>`).join('')}`;
  }

  /* ─── PRINT REPORT ──────────────────────────────── */
  function dataTable(snap) {
    const dirOn = snap.params.some(p => (((snap.settings || {}).typeA || {})[p] || {}).directional);
    const rows = Array.from({ length: snap.n }, (_, i) => i)
      .filter(i => snap.params.some(p => !isBlankCell((snap.measurements[p] || [])[i])));
    return `
      <table class="print-table">
        <thead><tr><th>#</th>${dirOn ? '<th>↑/↓</th>' : ''}${snap.params.map(p => `<th>${escHtml(p)}</th>`).join('')}</tr></thead>
        <tbody>
          ${rows.map(i => `<tr><td>${i + 1}</td>${dirOn ? `<td>${escHtml((snap.directions || [])[i] || '')}</td>` : ''}${snap.params.map(p =>
            `<td class="num">${escHtml(nfs((snap.measurements[p] || [])[i] ?? ''))}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>`;
  }

  /** @param {{acceptances?:object, conf?:object, mc?:object, kragten?:{result:object, table?:boolean}}} [extra]  nuqtaga tegishli qabul qilishlar; yagona k bilan qayta
      hisoblangan muvofiqlik; P21: kragten — Kragten tekshiruvi qatori (berilmasa HTML avvalgidek, bayt darajasida) */
  function pointDetail(r, snap, title, rr, k, extra) {
    const p9 = l => `<p class="print-note">${l}</p>`;
    const ex = extra || {};
    const conf = confLines(r, ex.conf, ex.decision);
    return `
      ${title ? `<div class="print-point-title">${escHtml(title)}</div>` : ''}
      ${findingsHtml(r, { scope: 'gum', print: true, spec: snap, acceptances: ex.acceptances, showEmpty: true, mc: ex.mc })}
      ${mcmSection(r, { print: true, mc: ex.mc })}
      <div class="print-section">${i18n.t('model_title')}</div>
      <p class="print-note-lg"><strong>${escHtml(r.symbol)} = ${escHtml(r.formulaText)}</strong></p>
      ${p9(`<span data-model-kind-info="${confKind(r)}">${modelKindLine(r)}</span>`)}
      ${r.implicit ? p9(escHtml(i18n.t('n_implicit_model'))) + p9(implicitLine(r)) : ''}

      <div class="print-section">${i18n.t('data_title')}</div>
      ${dataTable(snap)}

      <div class="print-section">${i18n.t('sec_inputs')}</div>
      ${inputsTable(r, 'print-table')}

      <div class="print-section">${i18n.t('results_title')}</div>
      ${budgetTable(r, 'print-table', false)}${labSection(r, { print: true, acceptances: ex.acceptances || env.acceptances('gum') })}${ex.kragten ? kragtenPrint(r, ex.kragten) : ''}

      ${hasCorrelation(r) ? `
      <div class="print-section">${i18n.t('sec_corr')}</div>
      ${corrTable(r, 'print-table')}
      ${p9(corrNote(r))}` : ''}

      <div class="print-section">${i18n.t('section_expanded')}</div>
      ${stepLines(r).map(p9).join('')}

      ${r.verify ? `<div class="print-section">${i18n.t('sec_verify')}</div>${verifyLines(r).map(p9).join('')}` : ''}
      ${conf.length ? `<div class="print-section">${i18n.t('conf_title')}</div>${conf.map(p9).join('')}` : ''}

      <div class="print-section">${i18n.t('res_statement')}</div>
      <p class="print-lead"><strong>${statement(r, rr, k)}</strong></p>
      ${p9(ilacNote(r))}
      ${ex.mc ? `<div class="print-section">${i18n.t('mc_title')}</div>${mcLines(r, ex.mc).map(p9).join('')}${mcFindingsHtml(ex.mc, { print: true })}` : ''}
      ${marksHtml(r, { mc: ex.mc })}`;
  }

  function summaryTable(rows) {
    const anyConf = rows.some(x => x.conf && x.conf.mpe > 0);
    const anyDecision = anyConf || rows.some(x => decisionOf(x.r, x.decision));
    const sym = escHtml(rows[0].r.symbol), unit = rows[0].r.unit ? ', ' + escHtml(rows[0].r.unit) : '';
    return `
      <table class="print-table">
        <thead><tr>
          <th>${i18n.t('pt_col')}</th><th>${sym}${unit}</th><th>U${unit}</th><th>k</th><th>ν_eff</th>
          ${anyConf ? `<th>MPE</th>` : ''}${anyDecision ? `<th>${i18n.t('dr_col')}</th>` : ''}
        </tr></thead>
        <tbody>
          ${rows.map(x => `<tr>
            <td>${escHtml(x.label)}</td>
            <td class="num">${nf(x.rr.yround.toFixed(x.rr.digits))}</td>
            <td class="num">${nf(x.rr.Uround.toFixed(x.rr.digits))}</td>
            <td class="num">${nf(x.k.toFixed(2))}</td>
            <td class="num">${nuText(x.r.nuEff)}</td>
            ${anyConf ? `<td class="num">${x.conf && x.conf.mpe > 0 ? Calc.fmtSci(x.conf.mpe, 3) : '—'}</td>` : ''}
            ${anyDecision ? `<td data-summary-decision="1">${x.conf && x.conf.pending ? escHtml(i18n.t('mk_pending_short')) : decisionCell(x.r, x.decision)}</td>` : ''}
          </tr>`).join('')}
        </tbody>
      </table>`;
  }

  /* P04: shablon belgilari — "Shablon tasdiqlanmagan (DRAFT)", "Namunaviy ma'lumot — real emas" va h.k. */
  /* ─── P08: REGRESSION rejimi hisobot bo'limi ─────────────────────
     Usul, parametrlar, kovariatsiya, χ² testi, teskari va to'g'ri bashorat, U — diapazon, ogohlantirishlar.
     P05 gacha shu faylda (PLAN.md "Bajarish tartibi"); keyin src/report/ shakllariga ko'chiriladi.
     Yaxlitlash faqat shu yerda (hisobot qatlami): qiymat ± noaniqlik — Calc.roundResult (U ≤ 2 qiymatli raqam). */
  function rgWarnText(w) {
    return i18n.t('w_' + w.code).replace('{p}', escHtml(w.param || '')).replace('{v}', escHtml(w.value ?? ''));
  }
  function rgErrText(code, detail) {
    return escHtml(i18n.t('err_' + code)) + (detail ? ' — ' + escHtml(detail) : '');
  }
  function rgUnit(u) { return u && u !== '1' ? ' ' + escHtml(u) : ''; }
  function rgNu(nu) { return isFinite(nu) ? (Number.isInteger(nu) ? String(nu) : nf(nu.toFixed(1))) : '∞'; }
  function rgPair(v, u) { // qiymat va noaniqlik: noaniqlik 2 qiymatli raqamgacha, qiymat uning oxirgi xonasigacha
    const rr = Calc.roundResult(v, u, false);
    return { v: nf(rr.yround.toFixed(rr.digits)), u: nf(rr.Uround.toFixed(rr.digits)), text: nf(rr.resultText) };
  }
  function rgEquation(r) {
    const x = r.xRef ? `(x − ${escHtml(nfs(r.xRef))})` : 'x';
    const names = ['', `·${x}`, `·${x}²`, `·${x}³`];
    return 'y = ' + r.params.map((p, j) => {
      const v = rgPair(p.value, p.u).v;
      return (j === 0 ? v : (p.value < 0 ? '− ' + v.replace(/^-/, '') : '+ ' + v)) + names[j];
    }).join(' ');
  }
  function rgWarnings(r, opt) {   // P05a: yagona "Tekshiruv natijalari" bloki (eski data-rg-warning atributlari saqlangan)
    return findingsHtml(r, { scope: 'regression', print: !!(opt && opt.print), legacy: 'rg', legacyOn: 'what' });
  }
  function rgChi2(r) {
    const c = r.chi2;
    if (!c.applicable) return `<p class="rg-line" data-rg-chi2="na"><strong>${i18n.t('rg_chi2')}:</strong> ${i18n.t('rg_chi2_na')}</p>`;
    const badge = c.pass ? 'badge-green' : 'badge-red';
    return `<p class="rg-line" data-rg-chi2="${c.pass ? 'pass' : 'fail'}"><strong>${i18n.t('rg_chi2')}:</strong>
      ${i18n.t('rg_chi2_obs')} = ${Calc.fmtSci(c.obs, 4)}; ν = ${c.nu};
      ${i18n.t('rg_chi2_crit').replace('{P}', pct(c.P) + ' %')} = ${Calc.fmtSci(c.crit, 4)}
      <span class="badge ${badge}">${i18n.t(c.pass ? 'rg_chi2_pass' : 'rg_chi2_fail')}</span></p>`;
  }
  function rgMatrix(r, cls, M, title) {
    return `<table class="${cls} rg-matrix"><thead><tr><th>${escHtml(title)}</th>${r.params.map(p => `<th>${escHtml(p.name)}</th>`).join('')}</tr></thead>
      <tbody>${M.map((row, i) => `<tr><th>${escHtml(r.params[i].name)}</th>${row.map(v => `<td class="num">${Calc.fmtSci(v, 4)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function rgInverse(r, cls) {
    if (!r.inverse || !r.inverse.length) return '';
    const src = { given: 'rg_uy0_given', residual: 'rg_uy0_residual', common: 'rg_uy0_common' };
    return `<h4 class="rg-h">${i18n.t('rg_inverse_res')}</h4>
      <table class="${cls}" data-rg-inverse="1"><thead><tr>
        <th>${i18n.t('rg_col_y0')}</th><th>${i18n.t('rg_col_p')}</th><th>${i18n.t('rg_col_uy0')}</th><th>${i18n.t('rg_col_x0')}</th><th>${i18n.t('rg_col_u')}(x̂₀)</th>
        <th>${i18n.t('rg_col_from_y0')}</th><th>${i18n.t('rg_col_from_cal')}</th><th>${i18n.t('rg_col_nu')}</th><th>${i18n.t('rg_col_k')}</th><th>${i18n.t('rg_col_result')}</th>
      </tr></thead><tbody>${r.inverse.map(q => q.error
        ? `<tr><td class="num">${Calc.fmtSci(q.y0, 6)}</td><td class="num">${escHtml(q.p ?? '')}</td><td colspan="8">⚠ ${rgErrText(q.error, q.detail)}</td></tr>`
        : `<tr><td class="num">${Calc.fmtSci(q.y0, 6)}</td><td class="num">${q.p}</td>
            <td class="num">${Calc.fmtSci(q.uy0, 3)} <span class="text-muted">(${i18n.t(src[q.uy0Source])})</span></td>
            <td class="num">${Calc.fmtSci(q.x0, 6)}</td><td class="num">${Calc.fmtSci(q.u, 3)}</td>
            <td class="num">${Calc.fmtSci(q.components.y0, 3)}</td><td class="num">${Calc.fmtSci(q.components.calibration, 3)}</td>
            <td class="num">${rgNu(q.nu)}</td><td class="num">${nf(q.k.toFixed(2))}</td>
            <td class="num"><strong>(${rgPair(q.x0, q.U).text})${rgUnit(r.units.x)}</strong>${q.extrapolated ? ` <span class="badge badge-orange">${i18n.t('rg_extrap')}</span>` : ''}${
              !(q.U > 0) ? ` <span class="badge badge-red">⚠ ${escHtml(i18n.t('w_zero_u'))}</span>` : ''}</td></tr>`).join('')}</tbody></table>`;
  }
  /* P23b: bitta natija — x₀ ± U (teskari baholash) yoki y₀ ± U (to'g'ri baholash): natija kartasi + byudjet.
     Yaxlitlash faqat shu yerda (rgPair → rounding.js: U — 2 qiymatli raqam, qiymat — U xonasigacha). */
  function rgEvalNuText(q) {
    const parts = (q.nuComponents || []).map(c => `ν(${i18n.t('rg_eval_nuc_' + c.id)}) = ${rgNu(c.nu)}`).join('; ');
    return `${i18n.t('rg_eval_nu_' + q.nuBasis)}${q.nuBasis === 'welch' && parts ? ` ${parts}; ν_eff = ${rgNu(q.nu)}.` : ''}`;
  }
  function rgEvaluation(r, cls) {
    const q = r.evaluation;
    if (!q) return '';
    const head = `<h4 class="rg-h">${i18n.t('rg_eval_title')}: ${q.mode ? i18n.t('rg_eval_' + q.mode) : ''}</h4>`;
    if (q.error) return `${head}<div class="warn-box" data-rg-eval-error="${escHtml(q.error)}">⚠ ${rgErrText(q.error, q.detail)}</div>`;
    const inv = q.mode === 'inverse';
    const unit = rgUnit(inv ? r.units.x : r.units.y), inUnit = rgUnit(inv ? r.units.y : r.units.x);
    const pair = rgPair(q.value, q.U);
    const sym = inv ? 'x₀' : 'y₀';
    const [a, b] = r.params;
    const c = r.chi2;
    const srcKey = { given: 'rg_uy0_given', residual: 'rg_uy0_residual', common: 'rg_uy0_common' };
    const input = inv
      ? `y₀ = ${Calc.fmtSci(q.y0, 6)}${inUnit}${q.p > 1 ? ` (${i18n.t('rg_eval_readings').replace('{p}', String(q.p))})` : ''}; u(y₀) = ${Calc.fmtSci(q.uy0, 3)}${inUnit} <span class="text-muted">(${i18n.t(srcKey[q.uy0Source])})</span>`
      : `x₀ = ${Calc.fmtSci(q.x0, 6)}${inUnit}; u(x₀) = ${Calc.fmtSci(q.ux0, 3)}${inUnit}`;
    const cal = q.budget.filter(x => x.id === 'a' || x.id === 'b' || x.id === 'cov').reduce((s, x) => s + x.share, 0);
    return `${head}
      <div class="card rg-eval" data-rg-eval="${escHtml(q.mode)}">
        <p class="rg-line rg-eval-result" data-rg-eval-result="1"><strong>${sym} = (${pair.text})${unit}</strong>
          <span data-rg-eval-k="1">(k = ${nf(q.k.toFixed(2))}${LS} P = ${pct(q.P)} %${LS} ν = ${rgNu(q.nu)})</span>${
          !(q.U > 0) ? ` <span class="badge badge-red">⚠ ${escHtml(i18n.t('w_zero_u'))}</span>` : ''}${
          q.extrapolated ? ` <span class="badge badge-orange">${i18n.t('rg_extrap')}</span>` : ''}</p>
        <p class="rg-line text-sm" data-rg-eval-params="1">a = ${rgPair(a.value, a.u).v}; b = ${rgPair(b.value, b.u).v}; u(a) = ${Calc.fmtSci(a.u, 3)}; u(b) = ${Calc.fmtSci(b.u, 3)};
          u(a, b) = ${Calc.fmtSci(r.covariance[0][1], 3)}; r(a, b) = ${nf(r.correlation[0][1].toFixed(4))}${
          c.applicable ? `; ${i18n.t('rg_chi2_obs')} = ${Calc.fmtSci(c.obs, 4)} / ${Calc.fmtSci(c.crit, 4)} (ν = ${c.nu})` : ''}</p>
      </div>
      <p class="rg-line"><strong>${i18n.t('rg_eval_input')}:</strong> ${input}</p>
      <p class="rg-line"><strong>${i18n.t('rg_eval_formula')}:</strong> <span class="mono">${inv
        ? 'x₀ = (y₀ − a)/b; u²(x₀) = c(a)²u²(a) + c(b)²u²(b) + 2c(a)c(b)u(a, b) + c(y)²u²(y₀)'
        : 'y₀ = a + b·x₀; u²(y₀) = u²(a) + x₀²u²(b) + 2x₀u(a, b) + b²u²(x₀)'}</span> — <span data-rg-eval-ref="1">${escHtml(q.ref)}</span></p>
      <table class="${cls}" data-rg-eval-budget="1"><thead><tr><th>${i18n.t('rg_eval_col_comp')}</th><th>c</th><th>u</th><th>${i18n.t('rg_eval_col_term')}</th><th>${i18n.t('rg_eval_col_share')}</th></tr></thead>
        <tbody>${q.budget.map(x => `<tr data-rg-eval-row="${escHtml(x.id)}"><td>${i18n.t('rg_eval_comp_' + x.id)}</td><td class="num">${x.c === null ? '—' : Calc.fmtSci(x.c, 4)}</td>
          <td class="num">${x.u === null ? '—' : Calc.fmtSci(x.u, 3)}</td><td class="num">${Calc.fmtSci(x.term, 3)}</td><td class="num">${nf(x.share.toFixed(1))}</td></tr>`).join('')}
          <tr class="td-total"><td>${i18n.t('rg_eval_cal_total')}</td><td></td><td></td><td></td><td class="num">${nf(cal.toFixed(1))}</td></tr>
          <tr class="td-total"><td><strong>u(${sym})</strong></td><td></td><td class="num"><strong>${Calc.fmtSci(q.u, 3)}</strong></td><td class="num">${Calc.fmtSci(q.u * q.u, 3)}</td><td class="num">${nf('100.0')}</td></tr></tbody></table>
      <p class="rg-line text-muted" data-rg-eval-nu="${escHtml(q.nuBasis)}">${rgEvalNuText(q)} ${i18n.t('rg_eval_cov_always')}</p>`;
  }
  function rgUncertaintyMethod(r) {
    if (r.method !== 'WTLS') return '';
    const m = r.uncertaintyMethod || 'ts2010-approx';
    return `<p class="rg-line" data-rg-um="${escHtml(m)}"><strong>${i18n.t('rg_um')}:</strong> ${i18n.t('rg_um_' + m.replace(/-.*/, ''))} — ${escHtml(m === 'gum-consistent' ? 'ISO 28037:2026 §7.2.1, Annex F' : 'ISO 28037:2026 Annex G.2')}${
      r.wtls && isFinite(r.wtls.cond) ? `; cond₁(C_q) = ${r.wtls.cond.toExponential(1)}` : ''}</p>`;
  }
  function rgPredict(r, cls) {
    if (!r.predictions || !r.predictions.length) return '';
    return `<h4 class="rg-h">${i18n.t('rg_predict_res')}</h4>
      <table class="${cls}" data-rg-predict="1"><thead><tr><th>x</th><th>${i18n.t('rg_col_Y')}</th><th>${i18n.t('rg_col_u')}</th><th>${i18n.t('rg_col_nu')}</th><th>${i18n.t('rg_col_k')}</th><th>${i18n.t('rg_col_result')}</th></tr></thead>
      <tbody>${r.predictions.map(q => q.error
        ? `<tr><td class="num">${escHtml(q.x)}</td><td colspan="5">⚠ ${rgErrText(q.error, q.detail)}</td></tr>`
        : `<tr><td class="num">${Calc.fmtSci(q.x, 6)}${rgUnit(r.units.x)}</td><td class="num">${Calc.fmtSci(q.y, 6)}</td><td class="num">${Calc.fmtSci(q.u, 3)}</td>
            <td class="num">${rgNu(q.nu)}</td><td class="num">${nf(q.k.toFixed(2))}</td>
            <td class="num"><strong>(${rgPair(q.y, q.U).text})${rgUnit(r.units.y)}</strong>${q.extrapolated ? ` <span class="badge badge-orange">${i18n.t('rg_extrap')}</span>` : ''}${
              !(q.U > 0) ? ` <span class="badge badge-red">⚠ ${escHtml(i18n.t('w_zero_u'))}</span>` : ''}</td></tr>`).join('')}</tbody></table>`;
  }
  function rgURange(r, cls) {
    const f = r.uRange;
    if (!f) return '';
    if (f.error) return `<h4 class="rg-h">${i18n.t('rg_urange_title')}</h4><div class="warn-box">⚠ ${rgErrText(f.error, f.detail)}</div>`;
    const expr = f.mode === 'max' ? `U = ${Calc.fmtSci(f.a, 3)}` : `U(X) = ${Calc.fmtSci(f.a, 3)} ${f.b < 0 ? '−' : '+'} ${Calc.fmtSci(Math.abs(f.b), 3)}·|X|`;
    return `<h4 class="rg-h">${i18n.t('rg_urange_title')}</h4>
      <p class="rg-line" data-rg-urange="${escHtml(f.mode)}"><strong>${i18n.t('rg_urange_applied')}:</strong> ${i18n.t('rg_urange_' + f.mode)} — <span class="mono">${expr}</span>${rgUnit(r.units.y)};
        |X| ∈ [${Calc.fmtSci(f.range[0], 4)}; ${Calc.fmtSci(f.range[1], 4)}]${f.shift > 0 ? `; ${i18n.t('rg_urange_shift')} ${Calc.fmtSci(f.shift, 3)}` : ''}</p>
      <p class="rg-line"><span class="badge badge-orange">unverified</span> ${i18n.t('rg_urange_unverified')}</p>
      <table class="${cls}"><thead><tr><th>X_j</th><th>U_j</th><th>U(X_j)</th><th>${i18n.t('rg_urange_margin')}</th></tr></thead>
      <tbody>${f.points.map(q => `<tr><td class="num">${Calc.fmtSci(q.x, 6)}</td><td class="num">${Calc.fmtSci(q.U, 3)}</td><td class="num">${Calc.fmtSci(q.Ufit, 3)}</td><td class="num">${Calc.fmtSci(q.margin, 2)}</td></tr>`).join('')}</tbody></table>`;
  }
  function rgResiduals(r, cls) {
    return `<h4 class="rg-h">${i18n.t('rg_residuals')}</h4>
      <table class="${cls}"><thead><tr><th>#</th><th>x</th><th>u(x)</th><th>y</th><th>u(y)</th><th>${i18n.t('rg_col_fitted')}</th><th>${i18n.t('rg_col_resid')}</th><th>${i18n.t('rg_col_wres')}</th></tr></thead>
      <tbody>${r.points.map((p, i) => `<tr><td>${i + 1}</td><td class="num">${escHtml(nfs(p.x))}</td><td class="num">${p.ux === null ? '—' : escHtml(nfs(p.ux))}</td>
        <td class="num">${escHtml(nfs(p.y))}</td><td class="num">${p.uy === null ? '—' : escHtml(nfs(p.uy))}</td>
        <td class="num">${Calc.fmtSci(r.fitted[i], 6)}</td><td class="num">${Calc.fmtSci(r.residuals[i], 3)}</td><td class="num">${Calc.fmtSci(r.weightedResiduals[i], 3)}</td></tr>`).join('')}</tbody></table>`;
  }

  /**
   * Regressiya bo'limi (ekran va bosma hisobot uchun bir xil mazmun).
   * @param {object} r     evaluate({format:'uc-regression/1', …}) natijasi
   * @param {{print?:boolean, plots?:string, residualTable?:boolean}} [o]  plots — src/ui/regression/view.js SVG'lari
   */
  function regressionSection(r, o) {
    const opt = o || {};
    if (!r) return '';
    if (r.error) return `<div class="warn-box" data-rg-error="${escHtml(r.error)}">⚠ ${rgErrText(r.error, r.detail)}</div>`;
    const cls = opt.print ? 'print-table' : 'data-table math-head';
    const sLine = r.sKind === 'y'
      ? `${i18n.t('rg_s')} = ${Calc.fmtSci(r.s, 4)}${rgUnit(r.units.y)}`
      : `${i18n.t('rg_s_rel')} = ${Calc.fmtSci(r.s, 4)}`;
    const anyPred = (r.inverse && r.inverse.length) || (r.predictions && r.predictions.length);
    // P23b: ekranda har bir jadval gorizontal surilish konteynerida (tor ekranda sahifa surilmaydi); bosmada — o'zgarmagan
    const wrap = html => (opt.print ? html : html.replace(/<table class="data-table/g, '<div class="table-scroll"><table class="data-table').replace(/<\/table>/g, '</table></div>'));
    return wrap(`<div class="rg-report" data-rg-report="1">
      <div class="${opt.print ? 'print-section' : 'rg-section-title'}">${i18n.t('rg_report_section')}</div>
      ${rgWarnings(r, opt)}
      <p class="rg-line"><strong>${i18n.t('rg_method')}:</strong> <span data-rg-method="${escHtml(r.method)}">${i18n.t('rg_m_' + r.method)}</span>;
        <strong>${i18n.t('rg_degree')}:</strong> ${i18n.t('rg_deg_' + r.degree)}${r.xRef ? `; x₀ = ${escHtml(nfs(r.xRef))}${rgUnit(r.units.x)}` : ''}</p>
      <p class="rg-line">${i18n.t('rg_points_n')} = ${r.m}; ${i18n.t('rg_nu')} = ${r.nu}; ${sLine}${r.wtls ? `; ${i18n.t('rg_wtls_iter')}: ${r.wtls.iterations}` : ''}</p>
      ${rgUncertaintyMethod(r)}
      <p class="rg-line"><strong>${i18n.t('rg_equation')}:</strong> <span class="mono" data-rg-equation="1">${rgEquation(r)}</span></p>
      <h4 class="rg-h">${i18n.t('rg_params')}</h4>
      <table class="${cls}" data-rg-params="1"><thead><tr><th>${i18n.t('rg_param')}</th><th>${i18n.t('rg_value')}</th><th>${i18n.t('rg_std_u')}</th><th>${i18n.t('rg_rel_u')}</th></tr></thead>
        <tbody>${r.params.map(p => { const v = rgPair(p.value, p.u); return `<tr><td>${escHtml(p.name)}</td><td class="num">${v.v}</td><td class="num">${v.u}</td>
          <td class="num">${p.value !== 0 ? nf((Math.abs(p.u / p.value) * 100).toPrecision(3)) : '—'}</td></tr>`; }).join('')}</tbody></table>
      <p class="rg-line"><strong>${i18n.t('rg_basis')}:</strong> <span data-rg-basis="${escHtml(r.covarianceBasis)}">${i18n.t('rg_basis_' + r.covarianceBasis)}</span></p>
      <h4 class="rg-h">${i18n.t('rg_cov')}</h4>
      ${rgMatrix(r, cls, r.covariance, 'cov')}
      ${rgMatrix(r, cls, r.correlation, 'r')}
      ${rgChi2(r)}
      ${opt.plots || ''}
      ${rgEvaluation(r, cls)}
      ${rgInverse(r, cls)}
      ${rgPredict(r, cls)}
      ${anyPred ? `<p class="rg-line text-muted">${i18n.t('rg_k_note').replace('{P}', pct(r.P)).replace('{rule}', i18n.t('nu_rule_' + (r.nuRule || 'floor')))}</p>` : ''}
      ${rgURange(r, cls)}
      ${opt.residualTable ? rgResiduals(r, cls) : ''}
      <p class="rg-line text-muted text-xs">${i18n.t('rg_ref_line')}: ${i18n.t('rg_ref_text')}. ${i18n.t('rg_engine')}: ${escHtml(r.engineVersion)}</p>
    </div>`);
  }

  /** Faqat regressiya hisoboti (regressiya yorlig'idagi "Chop etish"). meta — shablon belgilari (DRAFT, demo). */
  /* ─── P09: TOP_DOWN rejimi hisobot bo'limi ───────────────────────
     Natija sinov protokoliga mos ko'rinishda — ISO/IEC 17025:2017 §7.8.3.1 c): noaniqlik o'lchanayotgan
     kattalik birligida yoki unga nisbatan (foizda). Ko'rsatiladi: y, U, nisbiy U %, k, qo'llanilgan yondashuv nomi.
     Byudjet, u(R_w) / u(bias) / recovery / s_R tafsilotlari, X11 / X12 va boshqa ogohlantirishlar.
     P05 gacha shu faylda; yaxlitlash faqat shu yerda (Calc.roundResult: U ≤ 2 qiymatli raqam). */
  function tdNum(v, sig) { return v === null || v === undefined || !isFinite(v) ? '—' : Calc.fmtSci(v, sig || 4); }
  function tdU2(u, up) { // noaniqlik: ko'pi bilan 2 qiymatli raqam (ILAC P14 §5)
    if (u === null || u === undefined || !isFinite(u)) return '—';
    const rr = Calc.roundResult(0, u, !!up);
    return nf(rr.Uround.toFixed(rr.digits));
  }
  function tdScaleUnit(r) { return r.unit === '1' ? '' : ' ' + escHtml(r.unit); }
  function tdWarnings(r, opt) {   // P05a: X11 / X12 va boshqalar — linter topilmalari (eski data-td-warning atributlari saqlangan)
    return findingsHtml(r, { scope: 'topdown', print: !!(opt && opt.print), legacy: 'td' });
  }
  function tdBudgetName(b) {
    if (b.kind === 'additional') return `${escHtml(b.name || b.id)} <span class="text-xs text-muted">(${i18n.t('td_cat_' + b.category)})</span>`;
    return i18n.t('td_row_' + (b.id === 'uDelta' ? 'uDelta' : b.kind));
  }
  function tdBudget(r, cls) {
    return `<h4 class="rg-h">${i18n.t('td_budget')}</h4>
      <table class="${cls}" data-td-budget="1"><thead><tr><th>${i18n.t('td_col_component')}</th><th>u${tdScaleUnit(r)}</th><th>u²</th><th>ν</th><th>${i18n.t('td_col_share')}</th><th>${i18n.t('td_col_note')}</th></tr></thead>
        <tbody>${r.budget.map(b => `<tr data-td-row="${escHtml(b.id)}"${b.included ? '' : ' class="td-excluded"'}>
          <td>${tdBudgetName(b)}</td><td class="num">${tdNum(b.u)}</td><td class="num">${tdNum(b.variance)}</td><td class="num">${rgNu(b.nu)}</td>
          <td class="num">${b.included ? nf(b.share.toFixed(1)) : '—'}</td>
          <td>${b.flag ? `<span class="badge badge-orange" data-td-flag="${escHtml(b.flag)}">${escHtml(b.flag)}</span> ` : ''}${b.included ? '' : i18n.t('td_excluded')}</td></tr>`).join('')}
          <tr class="td-total"><td><strong>u_c</strong></td><td class="num"><strong>${tdNum(r.uc)}</strong></td><td class="num">${tdNum(r.uc2)}</td><td class="num">${rgNu(r.nuEff)}</td><td class="num">${nf('100.0')}</td><td></td></tr>
        </tbody></table>`;
  }
  function tdRw(r, cls) {
    if (!r.rw) return '';
    return `<h4 class="rg-h">${i18n.t('td_rw_title')}</h4>
      <table class="${cls}" data-td-rw="1"><thead><tr><th>${i18n.t('td_col_source')}</th><th>n</th><th>${i18n.t('td_col_mean')}</th><th>s</th><th>u${tdScaleUnit(r)}</th></tr></thead>
        <tbody>${r.rw.components.map(c => `<tr><td>${i18n.t('td_src_' + c.type)}${c.relativeMethod ? ` <span class="text-xs text-muted">(${i18n.t('td_dup_' + c.relativeMethod)})</span>` : ''}${
          c.chart ? ` <span class="text-xs text-muted" data-td-chart="${escHtml(c.chart)}">(${i18n.t('td_chart_' + c.chart)}; ${escHtml(c.ref)})</span>` : ''}</td>
          <td class="num">${c.n === null || c.n === undefined ? '—' : escHtml(nfs(c.n))}</td><td class="num">${tdNum(c.mean)}</td><td class="num">${tdNum(c.s)}</td><td class="num">${tdNum(c.u)}</td></tr>`).join('')}
          <tr class="td-total"><td><strong>u(R_w)</strong></td><td></td><td></td><td></td><td class="num"><strong>${tdNum(r.rw.u)}</strong></td></tr></tbody></table>`;
  }
  function tdBias(r, cls) {
    const b = r.bias;
    if (!b) return '';
    const single = b.formula === 'single_crm';
    return `<h4 class="rg-h">${i18n.t('td_bias_title')}: ${i18n.t('td_bias_' + b.type)}</h4>
      <table class="${cls}" data-td-bias="1"><thead><tr><th>#</th><th>bias${tdScaleUnit(r)}</th><th>u(C_ref)${tdScaleUnit(r)}</th></tr></thead>
        <tbody>${b.items.map(it => `<tr><td>${escHtml(it.id)}</td><td class="num">${tdNum(it.bias)}</td><td class="num">${tdNum(it.uRef)}</td></tr>`).join('')}</tbody></table>
      <p class="rg-line">${single ? `bias = ${tdNum(b.rms)}; s_bias/√n = ${tdNum(b.sMean)}` : `RMS_bias = ${tdNum(b.rms)} (N = ${b.n})`}; u(C_ref) = ${tdNum(b.uRef)};
        <strong>u(bias) = ${tdNum(b.u)}${tdScaleUnit(r)}</strong> — <span class="mono">${single ? '√(bias² + (s_bias/√n)² + u(C_ref)²)' : '√(RMS_bias² + u(C_ref)²)'}</span></p>
      ${b.refs && b.refs.length ? `<p class="rg-line text-xs text-muted" data-td-bias-refs="1">${escHtml(b.refs.join('; '))}${b.type === 'pt' ? ' — ' + i18n.t('td_pt_iso_factor') : ''}</p>` : ''}`;
  }
  // P27c: o'tish nuqtasi (ISO 11352:2025 Annex A) — faqat ma'lumot; yo'q bo'lsa hech narsa chiqmaydi (avvalgi hisobotlar bayt darajasida)
  function tdTransition(r) {
    const t = r.transition;
    if (!t) return '';
    return `<p class="rg-line" data-td-transition="${escHtml(t.method)}"><strong>${i18n.t('td_r_transition')}</strong> (${i18n.t(t.preliminary ? 'td_r_transition_prelim' : 'td_r_transition_final')}):
      c_T = ${tdNum(t.abs)} / ${tdNum(t.rel)} = <strong>${tdNum(t.cT)}${rgUnit(t.unit)}</strong>${t.yRange ? ` — y: ${t.yRange === 'low' ? '&lt;' : '≥'} c_T` : ''}
      <span class="text-xs text-muted">${escHtml(t.ref)}</span></p>`;
  }
  function tdRecovery(r) {
    const c = r.recovery;
    if (!c) return '';
    return `<h4 class="rg-h">${i18n.t('td_rec_title')}</h4>
      <p class="rg-line" data-td-recovery="${c.significant ? 'significant' : 'not_significant'}">R_m = ${tdNum(c.Rm)}${tdScaleUnit(r)}; s = ${tdNum(c.s)}; n = ${c.n};
        u(R_m) = s/√n = ${tdNum(c.uRm)}; t = |1 − R_m|/u(R_m) = ${tdNum(c.t, 3)}; t_crit(${Math.round(c.P * 100)} %, ν = ${c.nu}) = ${tdNum(c.tCrit, 4)}
        <span class="badge ${c.significant ? 'badge-orange' : 'badge-green'}">${i18n.t(c.significant ? 'td_rec_sig' : 'td_rec_nosig')}</span></p>
      <p class="rg-line"><strong>${i18n.t('td_rec_correction')}:</strong> <span data-td-correction="${escHtml(c.correction)}">${i18n.t('td_corr_' + c.correction)}</span>;
        ${i18n.t('td_rec_contrib')} = ${tdNum(c.u)}${tdScaleUnit(r)}${r.yCorrected !== null ? `; ${i18n.t('td_y_corrected')} = ${tdNum(r.yCorrected, 6)}${rgUnit(r.yUnit)}` : ''}</p>`;
  }
  function tdRepro(r) {
    const p = r.reproducibility;
    if (!p) return '';
    const l = p.lab;
    return `<h4 class="rg-h">${i18n.t('td_sr_title')}</h4>
      <p class="rg-line" data-td-sr="1">s_R = ${tdNum(p.sR)}${tdScaleUnit(r)}${p.sr !== null ? `; s_r = ${tdNum(p.sr)}${tdScaleUnit(r)}` : ''}${p.sRUsed !== p.sR ? `; ${p.nR === undefined ? 's_R′' : 'ŝ_R'} = ${tdNum(p.sRUsed)}${tdScaleUnit(r)}` : ''}</p>
      ${p.nR === undefined ? '' : `<p class="rg-line" data-td-iso21748="1"><span class="mono">u²(y) = s_L² + s_r²/n_r + u²(δ̂) + Σc_i²u²(x_i)</span>; n_r = ${escHtml(nfs(p.nR))}${p.sL2 !== null ? `; s_L² = s_R² − s_r² = ${tdNum(p.sL2)}` : ''}${
        p.uDelta !== null ? `; <span data-td-udelta="1">u(δ̂) = √[(s_R² − (1 − 1/n)·s_r²)/p + u²(μ̂)] = ${tdNum(p.uDelta)}${tdScaleUnit(r)} (p = ${escHtml(nfs(p.p))}${LS} n = ${escHtml(nfs(p.n))}${LS} u(μ̂) = ${tdNum(p.uMu)})</span>` : `; ${i18n.t('td_bias_not_corrected')}`}</p>`}
      ${l ? `<p class="rg-line" data-td-labcheck="${l.pass ? 'pass' : 'fail'}"><strong>${i18n.t('td_lab_check')}:</strong> s_lab = ${tdNum(l.s)} (n = ${escHtml(nfs(l.n))}); s_lab/s_r = ${tdNum(l.ratio, 3)};
        χ² = ${tdNum(l.chi2, 4)} ${l.pass ? '≤' : '&gt;'} ${tdNum(l.chi2Crit, 4)} <span class="badge ${l.pass ? 'badge-green' : 'badge-orange'}">${i18n.t(l.pass ? 'td_lab_pass' : 'td_lab_fail')}</span>
        <span class="badge badge-orange">unverified</span></p>` : ''}`;
  }
  function tdLevel(r) {
    const l = r.level;
    if (!l) return '';
    return `<h4 class="rg-h">${i18n.t('td_level_title')}</h4>
      <p class="rg-line" data-td-level="1"><span class="mono">u(x) = √(s₀² + (x·s₁)²)</span>; s₀ = ${tdNum(l.s0)}${tdScaleUnit(r)}; s₁ = ${tdNum(l.s1)}; x = ${tdNum(l.x, 6)}${tdScaleUnit(r)}</p>`;
  }

  /**
   * Top-down bo'limi (ekran va bosma hisobot uchun bir xil mazmun).
   * @param {object} r  evaluate({format:'uc-topdown/1', …}) natijasi
   * @param {{print?:boolean}} [o]
   */
  function topdownSection(r, o) {
    const opt = o || {};
    if (!r) return '';
    if (r.error) return `<div class="warn-box" data-td-error="${escHtml(r.error)}">⚠ ${rgErrText(r.error, r.detail)}</div>`;
    const cls = opt.print ? 'print-table' : 'data-table math-head';
    const approach = `${i18n.t('td_approach_' + r.approach)}${r.hybrid ? ' + ' + i18n.t('td_hybrid') : ''}`;
    // Natija: y ± U (o'lchanayotgan kattalik birligida) va nisbiy U, % — ISO/IEC 17025:2017 §7.8.3.1 c)
    const yShown = r.yCorrected !== null ? r.yCorrected : r.y;
    const hasAbs = yShown !== null && r.absU !== null;
    const rr = hasAbs ? Calc.roundResult(yShown, r.absU, r.roundUp) : null;
    const unit = rgUnit(r.absUnit);
    const yCell = yShown === null ? '—' : (rr ? nf(rr.yround.toFixed(rr.digits)) : tdNum(yShown, 6)) + unit;
    const uCell = r.absU === null ? '—' : tdU2(r.absU, r.roundUp) + unit;
    const relCell = r.relU === null ? '—' : tdU2(r.relU, r.roundUp) + ' %';
    const statement = rr
      ? `(${nf(rr.resultText)})${unit}; U<sub>rel</sub> = ${relCell}`
      : (r.scale === 'relative' ? `U<sub>rel</sub> = ${relCell}` : `U = ${uCell}`);
    return `<div class="rg-report td-report" data-td-report="1">
      <div class="${opt.print ? 'print-section' : 'rg-section-title'}">${i18n.t('td_report_section')}</div>
      ${tdWarnings(r, opt)}
      <table class="${cls} td-result" data-td-result="1"><thead><tr>
        <th>${i18n.t('td_col_y')}</th><th>${i18n.t('td_col_U')}</th><th>${i18n.t('td_col_Urel')}</th><th>k</th><th>${i18n.t('td_col_approach')}</th></tr></thead>
        <tbody><tr><td class="num" data-td-y="1">${yCell}</td><td class="num" data-td-u="1"><strong>${uCell}</strong></td>
          <td class="num" data-td-urel="1"><strong>${relCell}</strong></td><td class="num" data-td-k="1">${escHtml(nfs(r.k))}</td>
          <td data-td-approach="${escHtml(r.approach)}">${approach}<div class="text-xs text-muted">${escHtml(r.approachRef)}</div></td></tr></tbody></table>
      <p class="rg-line" data-td-statement="1"><strong>${i18n.t('td_statement')}:</strong> ${statement}; <span data-td-kline="1">k = ${escHtml(nfs(r.k))}${r.k === 2 ? LS + ' P ≈ 95 %' : ''}</span>; ${i18n.t('td_col_approach')}: ${approach}.</p>
      <p class="rg-line" data-td-nueff="${isFinite(r.nuEff) ? r.nuEff.toFixed(1) : 'inf'}"><strong>ν<sub>eff</sub></strong> = ${rgNu(r.nuEff)} (${i18n.t('td_nu_note')})${
        r.kSuggested !== null ? `; <span data-td-ksuggested="1">${i18n.t('td_k_suggested').replace('{P}', pct(r.P)).replace('{nu}', String(Math.max(1, Math.floor(r.nuEff))))} = ${nf(r.kSuggested.toFixed(2))}</span> — ${i18n.t('td_k_unchanged')}` : ''}</p>
      <p class="rg-line"><strong>${i18n.t('td_scale')}:</strong> <span data-td-scale="${escHtml(r.scale)}">${i18n.t('td_scale_' + r.scale)}${tdScaleUnit(r) ? ' (' + escHtml(r.unit) + ')' : ''}</span>;
        u_c = ${tdNum(r.uc)}${tdScaleUnit(r)}; U = k·u_c = ${tdNum(r.U)}${tdScaleUnit(r)}${r.y === null && r.scale === 'relative' ? `. ${i18n.t('td_no_y')}` : ''}</p>
      ${r.standard ? `<p class="rg-line" data-td-standard="${escHtml(r.standard)}"><strong>${i18n.t('td_standard_applied')}:</strong> ${escHtml(r.standard)}${
        r.standardRefs && r.standardRefs.length ? `; ${i18n.t('td_formulas')}: ${escHtml(r.standardRefs.join('; '))}` : ''}</p>` : ''}
      ${r.isEmpiricalMeasurand ? `<p class="rg-line" data-td-empirical="1">ⓘ ${i18n.t('td_empirical_note')}</p>` : ''}
      ${tdBudget(r, cls)}
      ${tdRw(r, cls)}${tdBias(r, cls)}${tdTransition(r)}${tdRecovery(r)}${tdRepro(r)}${tdLevel(r)}
      <p class="rg-line text-muted text-xs">${i18n.t('rg_ref_line')}: ${i18n.t('td_ref_text')}. ${i18n.t('rg_engine')}: ${escHtml(r.engineVersion)}</p>
    </div>`;
  }

  /** Faqat top-down hisoboti ("Chop etish"). meta — shablon belgilari (DRAFT). */
  /* ─── P10: maxsus rejimlar hisobot bo'limlari ────────────────────
     Namuna olish (dublikat usuli, ANOVA), sifatli test (2×2), mikrobiologiya (BETA), tibbiy laboratoriya (BETA).
     Har bir bo'limda: natija, qo'llanilgan yondashuv nomi va manbasi, cheklovlar, ogohlantirishlar.
     P05 gacha shu faylda; yaxlitlash faqat shu yerda. */
  function spWarnings(r, opt) {   // P05a: yagona "Tekshiruv natijalari" bloki (eski data-sp-warning atributlari saqlangan)
    return findingsHtml(r, { scope: 'special', print: !!(opt && opt.print), legacy: 'sp' });
  }
  function spHead(r, opt, inner) {
    return `<div class="rg-report td-report sp-report" data-sp-report="${escHtml(r.mode)}">
      <div class="${opt.print ? 'print-section' : 'rg-section-title'}">${i18n.t('sp_section_' + r.mode)}${r.unverified ? ' <span class="badge badge-orange" data-sp-beta="1">BETA</span>' : ''}</div>
      ${spWarnings(r, opt)}
      ${inner}
      <p class="rg-line" data-sp-approach="${escHtml(r.approach)}"><strong>${i18n.t('td_col_approach')}:</strong> ${i18n.t('sp_approach_' + r.approach)} <span class="text-xs text-muted">[${escHtml(r.approachRef)}]</span></p>
      <p class="rg-line" data-sp-limits="1"><strong>${i18n.t('sp_limits')}:</strong> ${i18n.t('sp_limits_' + r.mode + (r.mode === 'MICROBIOLOGY' && r.standard ? '_ISO' : ''))}</p>
      <p class="rg-line text-muted text-xs">${i18n.t('rg_engine')}: ${escHtml(r.engineVersion)}</p>
    </div>`;
  }
  const spPct = (v, d) => (v === null || v === undefined || !isFinite(v) ? '—' : nf((100 * v).toFixed(d === undefined ? 1 : d)));

  function samplingSection(r, opt) {
    const cls = opt.print ? 'print-table' : 'data-table math-head';
    const unit = rgUnit(r.unit);
    const rr = r.y !== null && r.absU !== null ? Calc.roundResult(r.y, r.absU, r.roundUp) : null;
    const col = (a, used) => `<td class="num"${used ? ' data-sp-used="1"' : ''}>${tdNum(a.mean, 8)}</td><td class="num">${tdNum(a.s.between, 6)}</td><td class="num">${tdNum(a.s.sampling, 6)}</td>
      <td class="num">${tdNum(a.s.analysis, 6)}</td><td class="num"><strong>${tdNum(a.s.measurement, 6)}</strong></td><td class="num">${nf(a.variancePct.measurement.toFixed(1))}</td><td class="num">${tdU2(a.relU.measurement)}</td>`;
    return spHead(r, opt, `
      <table class="${cls} td-result" data-sp-result="1"><thead><tr><th>${i18n.t('td_col_y')}</th><th>${i18n.t('td_col_U')}</th><th>${i18n.t('td_col_Urel')}</th><th>k</th><th>s<sub>samp</sub></th><th>s<sub>anal</sub></th><th>s<sub>meas</sub></th></tr></thead>
        <tbody><tr><td class="num" data-sp-y="1">${rr ? nf(rr.yround.toFixed(rr.digits)) + unit : '—'}</td><td class="num" data-sp-u="1"><strong>${rr ? nf(rr.Uround.toFixed(rr.digits)) + unit : '—'}</strong></td>
          <td class="num" data-sp-urel="1"><strong>${tdU2(r.relU, r.roundUp)} %</strong></td><td class="num">${escHtml(nfs(r.k))}</td>
          <td class="num" data-sp-ssamp="1">${tdNum(r.sSamp, 5)}${unit}</td><td class="num" data-sp-sanal="1">${tdNum(r.sAnal, 5)}${unit}</td><td class="num" data-sp-smeas="1">${tdNum(r.uc, 5)}${unit}</td></tr></tbody></table>
      <p class="rg-line"><span class="mono">s<sub>meas</sub>² = s<sub>samp</sub>² + s<sub>anal</sub>²; U′ = ${escHtml(nfs(r.k))}·100·s<sub>meas</sub>/x̄</span>; ${i18n.t('sp_sa_n_targets')} = ${r.nTargets};
        U′<sub>samp</sub> = ${tdU2(r.relUSamp)} %; U′<sub>anal</sub> = ${tdU2(r.relUAnal)} %</p>
      <h4 class="rg-h">${i18n.t('sp_sa_anova')}</h4>
      <table class="${cls}" data-sp-anova="1"><thead><tr><th>${i18n.t('sp_sa_method')}</th><th>x̄</th><th>s<sub>between</sub></th><th>s<sub>samp</sub></th><th>s<sub>anal</sub></th><th>s<sub>meas</sub></th><th>${i18n.t('sp_sa_meas_pct')}</th><th>U′, %</th></tr></thead>
        <tbody>${['classical', 'robust'].map(m => `<tr data-sp-method="${m}"${r.method === m ? ' class="td-total"' : ''}><td>${i18n.t('sp_sa_' + m)}${r.method === m ? ' ✓' : ''}</td>${col(r[m], r.method === m)}</tr>`).join('')}</tbody></table>
      ${r.log ? `<p class="rg-line" data-sp-fu="1"><strong>${i18n.t('sp_sa_fu')}:</strong> <sup>F</sup>U = exp(${escHtml(nfs(r.k))}·s<sub>G,meas</sub>) = ${tdNum(r.log.uncertaintyFactor.measurement, 5)}
        (s<sub>G,meas</sub> = ${tdNum(r.log.sG.measurement, 4)}; ${i18n.t('sp_sa_gmean')} = ${tdNum(r.log.geometricMean, 4)}${unit})${r.y !== null ? `; ${i18n.t('sp_sa_fu_interval')}: [${tdNum(r.y / r.log.uncertaintyFactor.measurement, 4)}; ${tdNum(r.y * r.log.uncertaintyFactor.measurement, 4)}]${unit}` : ''}</p>` : ''}`);
  }

  function qualitativeSection(r, opt) {
    const cls = opt.print ? 'print-table' : 'data-table math-head';
    const ci = c => (c ? `[${spPct(c.low)}; ${spPct(c.high)}]` : '—');
    const t = r.table;
    // Egasi qarori (2026-11-18, R-21): hisobotga faqat tanlangan usul intervali chiqadi (standart — Wilson);
    // ekrandagi batafsil ko'rinishda ikkinchisi solishtirish uchun ko'rsatiladi, bosma hisobotda — yo'q.
    const method = r.ciMethod || 'wilson', other = method === 'wilson' ? 'clopper_pearson' : 'wilson';
    const field = { wilson: 'wilson', clopper_pearson: 'clopperPearson' };
    const compare = !opt.print && !!t;
    const row = (key, q) => `<tr data-sp-rate="${key}"><td>${i18n.t('sp_ql_' + key)}</td><td class="num"><strong>${spPct(q.value)}</strong></td><td class="num">${q.n !== undefined ? `${q.x} / ${q.n}` : '—'}</td>
      <td class="num" data-sp-ci="${method}"><strong>${ci(q[field[method]])}</strong></td>${compare ? `<td class="num text-muted" data-sp-ci-compare="${other}">${ci(q[field[other]])}</td>` : ''}</tr>`;
    const lr = v => (isFinite(v) ? tdNum(v, 4) : '∞');
    return spHead(r, opt, `
      ${t ? `<table class="${cls} sp-2x2" data-sp-table="1"><thead><tr><th></th><th>${i18n.t('sp_ql_case_pos')}</th><th>${i18n.t('sp_ql_case_neg')}</th></tr></thead>
        <tbody><tr><th>${i18n.t('sp_ql_res_pos')}</th><td class="num">tp = ${t.tp}</td><td class="num">fp = ${t.fp}</td></tr>
          <tr><th>${i18n.t('sp_ql_res_neg')}</th><td class="num">fn = ${t.fn}</td><td class="num">tn = ${t.tn}</td></tr></tbody></table>` : ''}
      <table class="${cls}" data-sp-rates="1"><thead><tr><th>${i18n.t('sp_ql_metric')}</th><th>%</th><th>x / n</th><th>${i18n.t('sp_ql_ci').replace('{P}', pct(r.P))} — ${i18n.t('sp_ci_' + method)}</th>${compare ? `<th class="text-muted">${i18n.t('sp_ql_ci_compare')}: ${i18n.t('sp_ci_' + other)}</th>` : ''}</tr></thead>
        <tbody>${row('ss', r.sensitivity)}${row('sp', r.specificity)}${row('fp', r.falsePositiveRate)}${row('fn', r.falseNegativeRate)}
          ${r.ppvStudy ? row('ppv', r.ppvStudy) : ''}${r.npvStudy ? row('npv', r.npvStudy) : ''}</tbody></table>
      ${t ? `<p class="rg-line" data-sp-cimethod="${escHtml(method)}"><strong>${i18n.t('sp_ql_ci_method')}:</strong> ${i18n.t('sp_ci_' + method)}; P = ${pct(r.P)} % <span class="text-xs text-muted">[${i18n.t('sp_ci_ref_' + method)}]</span></p>` : ''}
      <p class="rg-line" data-sp-lr="1">LR(+) = TP/FP = ${lr(r.lrPositive)}; LR(−) = FN/TN = ${lr(r.lrNegative)}</p>
      ${r.prevalence !== null ? `<p class="rg-line" data-sp-posterior="1"><strong>${i18n.t('sp_ql_posterior')}</strong> (${i18n.t('sp_ql_prev')} ${spPct(r.prevalence)} %): PP = ${spPct(r.posteriorPositive, 2)} %; PN = ${spPct(r.posteriorNegative, 2)} %</p>`
        : (r.studyPrevalence !== null ? `<p class="rg-line text-muted">${i18n.t('sp_ql_study_prev')}: ${spPct(r.studyPrevalence)} %</p>` : '')}`);
  }

  /* P19 — M8, ISO 19036:2019. Yaxlitlash faqat shu yerda: U — 2 qiymatli raqam (§9.1; `up` — sozlama), y — U xonasigacha.
     LOQ dan past natija (§9.2) — "< x_LOQ", interval [0; 10^(y_LOQ + U)]. */
  function microIsoSection(r, opt) {
    const cls = opt.print ? 'print-table' : 'data-table math-head';
    const unit = rgUnit(r.unit);
    const t = k => i18n.t(k);
    const below = r.y === null;
    const rr = Calc.roundResult(below ? r.loq.y : r.y, r.U, r.roundUp);
    const yCell = below ? '&lt; ' + nf(rr.yround.toFixed(rr.digits)) : nf(rr.yround.toFixed(rr.digits));
    const valCell = below ? '&lt; ' + tdNum(r.loq.x, 3) : tdNum(r.value, 3);
    const ivLow = below ? nf('0') : tdNum(r.interval.low, 2);
    const extra = [];
    if (r.sumCounts !== null && r.sumCounts !== undefined) extra.push('ΣC = ' + escHtml(nfs(r.sumCounts)));
    if (r.confirmation) extra.push(`nc / np = ${escHtml(nfs(r.confirmation.nc))} / ${escHtml(nfs(r.confirmation.np))}`);
    return spHead(r, opt, `
      <p class="rg-line" data-sp-standard="${escHtml(r.standard)}"><strong>${t('sp_mi_r_std')}:</strong> ${escHtml(r.standard)} <span class="text-xs text-muted">[${r.standardRefs.map(escHtml).join(LS + ' ')}]</span></p>
      <table class="${cls} td-result" data-sp-result="1"><thead><tr><th>${t('sp_mi_value')}</th><th>log₁₀ y</th><th>U (log₁₀)</th><th>k</th><th>${t('sp_mi_interval')}</th></tr></thead>
        <tbody><tr><td class="num">${valCell}${unit}</td><td class="num" data-sp-y="1">${yCell}</td><td class="num" data-sp-u="1"><strong>${nf(rr.Uround.toFixed(rr.digits))}</strong></td><td class="num">${escHtml(nfs(r.k))}</td>
          <td class="num" data-sp-interval="1">[${ivLow}; ${tdNum(r.interval.high, 2)}]${unit}</td></tr></tbody></table>
      ${below ? `<p class="rg-line" data-sp-below-loq="1">${escHtml(t('sp_mi_r_below_loq').replace('{v}', nfs(r.loq.x)))}${unit}</p>` : ''}
      ${r.confirmation && r.presumptive !== r.value ? `<p class="rg-line" data-sp-presumptive="1">${t('sp_mi_r_presumptive')}: ${tdNum(r.presumptive, 3)}${unit}</p>` : ''}
      <p class="rg-line"><strong>${t('td_statement')}:</strong> log₁₀ = ${below ? '&lt; ' : ''}${nf(rr.resultText)}; ${t('sp_mi_interval')} [${below ? '0' : '10<sup>y−U</sup>'}; 10<sup>y+U</sup>]; k = ${escHtml(nfs(r.k))}${extra.length ? LS + ' ' + extra.join(LS + ' ') : ''}</p>
      ${r.basis === 'sR' ? `<p class="rg-line" data-sp-basis="sR">${t('sp_mi_r_basis_sR')}</p>` : ''}
      <p class="rg-line" data-sp-rounding="${escHtml(r.rounding)}">${t('sp_mi_r_round_' + r.rounding)}</p>
      <h4 class="rg-h">${t('td_budget')}</h4>
      <table class="${cls}" data-sp-budget="1"><thead><tr><th>${t('td_col_component')}</th><th>u (log₁₀)</th><th>${t('td_col_share')}</th></tr></thead>
        <tbody>${r.budget.map(b => `<tr data-sp-row="${escHtml(b.id)}"${b.neglected ? ' data-sp-neglected="1"' : ''}><td>${t('sp_mi_u_' + b.id)}${b.neglected ? ` <span class="text-xs text-muted">(${t('sp_mi_r_neglected')})</span>` : ''}</td><td class="num">${tdNum(b.u)}</td><td class="num">${b.neglected ? '—' : nf(b.share.toFixed(1))}</td></tr>`).join('')}
          <tr class="td-total"><td><strong>u_c</strong></td><td class="num"><strong>${tdNum(r.uc)}</strong></td><td class="num">${nf('100.0')}</td></tr></tbody></table>`);
  }

  function microSection(r, opt) {
    const cls = opt.print ? 'print-table' : 'data-table math-head';
    if (r.standard) return microIsoSection(r, opt);
    const rr = Calc.roundResult(r.y, r.U, r.roundUp);
    const unit = rgUnit(r.unit);
    return spHead(r, opt, `
      <table class="${cls} td-result" data-sp-result="1"><thead><tr><th>${i18n.t('sp_mi_value')}</th><th>log₁₀ y</th><th>U (log₁₀)</th><th>k</th><th>${i18n.t('sp_mi_interval')}</th></tr></thead>
        <tbody><tr><td class="num">${tdNum(r.value, 3)}${unit}</td><td class="num" data-sp-y="1">${nf(rr.yround.toFixed(rr.digits))}</td><td class="num" data-sp-u="1"><strong>${nf(rr.Uround.toFixed(rr.digits))}</strong></td><td class="num">${escHtml(nfs(r.k))}</td>
          <td class="num" data-sp-interval="1">[${tdNum(r.interval.low, 2)}; ${tdNum(r.interval.high, 2)}]${unit}</td></tr></tbody></table>
      <p class="rg-line"><strong>${i18n.t('td_statement')}:</strong> log₁₀ = ${nf(rr.resultText)}; ${i18n.t('sp_mi_interval')} [10<sup>y−U</sup>; 10<sup>y+U</sup>]; k = ${escHtml(nfs(r.k))}; ΣC = ${escHtml(nfs(r.sumCounts))}</p>
      <h4 class="rg-h">${i18n.t('td_budget')}</h4>
      <table class="${cls}" data-sp-budget="1"><thead><tr><th>${i18n.t('td_col_component')}</th><th>u (log₁₀)</th><th>${i18n.t('td_col_share')}</th></tr></thead>
        <tbody>${r.budget.map(b => `<tr data-sp-row="${escHtml(b.id)}"><td>${i18n.t('sp_mi_u_' + b.id)}</td><td class="num">${tdNum(b.u)}</td><td class="num">${nf(b.share.toFixed(1))}</td></tr>`).join('')}
          <tr class="td-total"><td><strong>u_c</strong></td><td class="num"><strong>${tdNum(r.uc)}</strong></td><td class="num">${nf('100.0')}</td></tr></tbody></table>`);
  }

  /* P18 — M9, ISO/TS 20914:2019. Jadval A.1 shaklida: daraja | N | o'rtacha | u_Rw | u | U | %U_rel | bemor natijalariga ±.
     Yaxlitlash faqat shu yerda (U — 2 qiymatli raqam; §5.4 Option B — oddiy yaxlitlash, `up` — sozlama). */
  function medicalSection(r, opt) {
    const cls = opt.print ? 'print-table' : 'data-table math-head';
    const unit = rgUnit(r.unit);
    const log = r.scale === 'log10';
    const t = k => i18n.t(k);
    const fill = (k, o) => Object.keys(o).reduce((x, key) => x.replace('{' + key + '}', o[key]), t(k));
    const rr = r.y !== null ? Calc.roundResult(r.y, r.absU, r.roundUp) : null;
    const q = v => (v ? (v.rel === null ? tdNum(v.abs) : `${tdNum(v.abs)} (${tdNum(v.rel, 3)} %)`) : '—');
    const ivText = iv => (!iv ? '—' : `${iv.low === null ? '' : escHtml(nfs(iv.low)) + (iv.lowInclusive ? ' ≤ ' : ' < ')}x${iv.high === null ? '' : (iv.highInclusive ? ' ≤ ' : ' < ') + escHtml(nfs(iv.high))}`);
    const any = key => r.levels.some(L => L[key]);
    const hasIv = any('interval'), hasFit = !!r.allowable, hasBias = any('uBias'), hasCal = any('uCal');
    const k = escHtml(nfs(r.k));
    const patient = L => (log ? `± ${tdU2(L.U.abs, r.roundUp)}${unit}` : `± ${tdU2(L.U.rel, r.roundUp)} %`);
    const groups = r.levels.map(L => {
      const id = escHtml(L.id);
      if (L.lots) return `<p class="rg-line" data-sp-me-group="lots"><strong>${id}</strong> — ${t('sp_me_rep_lots')} (m = ${L.lots.length}; ${t('sp_me_pool_' + L.poolWeighting)}): ${L.lots.map(x => `x̄ = ${tdNum(x.mean, 6)}${LS} u<sub>Rw</sub> = ${tdNum(x.sd)}`).join('; ')} → u<sub>Rw</sub> = ${tdNum(L.uRw.abs, 6)}</p>`;
      if (L.systems) return `<p class="rg-line" data-sp-me-group="systems"><strong>${id}</strong> — ${t('sp_me_rep_systems')} (m = ${L.systems.length}): u(${L.systems.map(x => escHtml(x.id)).join(', ')}) = ${tdNum(L.uSystems.abs, 6)}; u<sub>Rw</sub>(${t('sp_me_rep_pooled')}) = ${tdNum(L.uRwPooled.abs, 6)}; u(${t('sp_me_rep_pooled')}) = ${tdNum(L.uRw.abs, 6)}</p>`;
      if (L.periods) return `<p class="rg-line" data-sp-me-group="periods"><strong>${id}</strong> — ${t('sp_me_rep_periods')} (m = ${L.periods.length}): ${L.periods.map(x => `u = ${tdNum(x.u)}`).join('; ')} → u(${t('sp_me_rep_pooled')}) = ${tdNum(L.u.abs, 6)}</p>`;
      return '';
    }).join('');
    const B = r.bias;
    const biasBlock = B ? `<h4 class="rg-h">${t('sp_me_rep_bias_title')}</h4>
      <p class="rg-line" data-sp-me-bias="${B.apply ? 'applied' : 'not_applied'}">bias = x<sub>ref</sub> − x<sub>lab</sub> = ${tdNum(B.bias, 5)}${unit}${B.biasRel === null ? '' : ` (${tdNum(B.biasRel, 4)} %)`} ± ${tdU2(B.UBias, r.roundUp)}${unit} (U<sub>bias</sub>, k = ${k});
        u<sub>bias</sub> = √(u<sub>ref</sub>² + (s/√n)²) = ${tdNum(B.uBias, 5)}${unit}; u<sub>ref</sub> = ${B.uRef === null ? '—' : tdNum(B.uRef, 5)}; s/√n = ${tdNum(B.sdMean, 5)} (n = ${escHtml(nfs(B.n))})</p>
      <p class="rg-line">${t(B.significant ? 'sp_me_rep_bias_sig' : 'sp_me_rep_bias_insig')} ${t(B.apply ? 'sp_me_rep_bias_applied_' + B.mode : 'sp_me_rep_bias_not_applied')}</p>` : '';
    return spHead(r, opt, `
      <p class="rg-line" data-sp-me-userinfo="1"><strong>${t('sp_me_rep_userinfo_title')}.</strong> ${t('sp_me_rep_userinfo')}</p>
      ${rr ? `<table class="${cls} td-result" data-sp-result="1"><thead><tr><th>${t('td_col_y')}</th><th>${t('td_col_U')}</th>${log ? '' : `<th>${t('td_col_Urel')}</th>`}<th>k</th><th>${t('sp_me_level')}</th></tr></thead>
        <tbody><tr><td class="num" data-sp-y="1">${nf(rr.yround.toFixed(rr.digits))}${unit}</td><td class="num" data-sp-u="1"><strong>${nf(rr.Uround.toFixed(rr.digits))}${unit}</strong></td>
          ${log ? '' : `<td class="num" data-sp-urel="1"><strong>${tdU2(r.relU, r.roundUp)} %</strong></td>`}<td class="num">${k}</td><td>${escHtml(r.appliedLevel)}</td></tr></tbody></table>
        ${r.levels.length > 1 ? `<p class="rg-line" data-sp-me-rule="${escHtml(r.levelRule)}">${t('sp_me_rep_rule_' + r.levelRule)}</p>` : ''}
        ${log ? `<p class="rg-line" data-sp-me-coverage="1">${fill('sp_me_rep_log_interval', { lo: tdNum(r.coverage.low, 4), hi: tdNum(r.coverage.high, 4), blo: tdNum(r.coverage.backLow, 3), bhi: tdNum(r.coverage.backHigh, 3) })}</p>` : ''}` : ''}
      <h4 class="rg-h">${t('sp_me_levels_title')}</h4>
      <table class="${cls}" data-sp-levels="1"><thead><tr><th>${t('sp_me_level')}</th><th>N</th><th>x̄${unit}</th><th>${r.precisionType === 'repeatability' ? 'u<sub>r</sub>' : 'u<sub>Rw</sub>'}</th>${hasCal ? '<th>u<sub>cal</sub></th>' : ''}${hasBias ? '<th>u<sub>bias</sub></th>' : ''}
        <th>u</th><th>U (k = ${k})${unit}</th>${log ? '' : '<th>%U<sub>rel</sub></th>'}${hasIv ? `<th>${t('sp_me_rep_interval')}</th>` : ''}<th>${t('sp_me_rep_patient')}</th>${hasFit ? `<th>${t('sp_me_rep_fit')}</th>` : ''}</tr></thead>
        <tbody>${r.levels.map(L => `<tr data-sp-level="${escHtml(L.id)}"><td>${escHtml(L.id)}</td><td class="num">${L.n === null ? '—' : escHtml(nfs(L.n))}</td><td class="num">${tdNum(L.mean, 6)}</td>
          <td class="num">${q(L.uRw)}</td>${hasCal ? `<td class="num">${q(L.uCal)}</td>` : ''}${hasBias ? `<td class="num">${q(L.uBias)}</td>` : ''}<td class="num">${tdNum(L.u.abs)}</td>
          <td class="num"><strong>${tdU2(L.U.abs, r.roundUp)}</strong></td>${log ? '' : `<td class="num" data-sp-me-urel="1"><strong>${tdU2(L.U.rel, r.roundUp)}</strong></td>`}
          ${hasIv ? `<td>${ivText(L.interval)}</td>` : ''}<td data-sp-me-patient="1">${patient(L)}</td>
          ${hasFit ? `<td data-sp-me-fit="${L.fitForPurpose ? 'yes' : 'no'}"><span class="badge ${L.fitForPurpose ? 'badge-green' : 'badge-red'}">${t(L.fitForPurpose ? 'sp_me_fit_yes' : 'sp_me_fit_no')}</span></td>` : ''}</tr>`).join('')}</tbody></table>
      <p class="rg-line"><span class="mono">u = √(u<sub>cal</sub>² + u<sub>Rw</sub>² + u<sub>bias</sub>²)</span>; ${t('sp_me_precision')}: ${t('sp_me_precision_' + r.precisionType)}${log ? `; ${t('sp_me_scale')}: ${t('sp_me_scale_log10')}` : ''}</p>
      ${groups}
      ${r.counting ? `<p class="rg-line" data-sp-me-count="1">${fill('sp_me_rep_count', { n: tdNum(r.counting.count, 6), u: tdNum(r.counting.u, 5) })}</p>` : ''}
      ${hasFit ? `<p class="rg-line" data-sp-me-allowable="1">${fill('sp_me_rep_allowable', { q: t('sp_me_allow_' + r.allowable.quantity), v: escHtml(nfs(r.allowable.limit)) })}</p>` : ''}
      ${biasBlock}
      <p class="rg-line" data-sp-me-rounding="${escHtml(r.rounding)}">${t('sp_me_rep_round_' + r.rounding)}</p>`);
  }

  /** Maxsus rejim natijasi → hisobot bo'limi (rejim natijadagi `mode` bo'yicha tanlanadi). */
  function specialSection(r, o) {
    const opt = o || {};
    if (!r) return '';
    if (r.error) return `<div class="warn-box" data-sp-error="${escHtml(r.error)}">⚠ ${rgErrText(r.error, r.detail)}</div>`;
    const fn = { SAMPLING: samplingSection, QUALITATIVE: qualitativeSection, MICROBIOLOGY: microSection, MEDICAL: medicalSection }[r.mode];
    return fn ? fn(r, opt) : '';
  }

  /* ─── P07: vektor natija (JCGM 102:2011) ───────────────────────────
     Har bir chiqish — alohida qator (y_i, u(y_i), U_i — bir o'lchamli qoidalar bilan yaxlitlangan); chiqishlarning
     korrelyatsiya matritsasi; qamrov sohasi: turi, P, k_p (gipper-ellipsoid, §6.5.3 a) va k_q (gipper-to'rtburchak, §6.5.3 b).
     Korrelyatsiya koeffitsiyenti 3 kasr xona bilan (JCGM 102 jadvallaridagi kabi); |r| > 0,99 bo'lsa 1 − |r| ham
     ko'rsatiladi (§3.21 Note 5, Table 11) — ko'rinish LOYIHA QARORI (egasi tasdig'ini kutadi, RISKS R-24). */
  function corrText(v) {
    if (!isFinite(v)) return '—';
    const base = nf(v.toFixed(3));
    return Math.abs(v) > 0.99 && Math.abs(v) < 1 ? `${base} (1 − |r| = ${Calc.fmtSci(1 - Math.abs(v), 3)})` : base;
  }
  function mvOutputsTable(r, cls) {
    return `<table class="${cls || 'data-table'}" data-mv-outputs="1"><thead><tr>
        <th>${i18n.t('mv_col_output')}</th><th>y</th><th>u(y)</th><th>k</th><th>U (${pct(r.P)} %)</th><th>ν_eff</th><th>${i18n.t('mv_col_statement')}</th>
      </tr></thead><tbody>${r.results.map((x, j) => {
        const rr = rounded(x);
        return `<tr data-mv-output="${escHtml(r.symbols[j])}"><td class="mono">${escHtml(r.symbols[j])}${x.unit ? ', ' + escHtml(x.unit) : ''}</td>
          <td class="num">${nf(rr.yround.toFixed(rr.digits))}</td><td class="num">${Calc.fmtSci(x.uc)}</td><td class="num">${nf(x.k.toFixed(2))}</td>
          <td class="num">${nf(rr.Uround.toFixed(rr.digits))}</td><td class="num">${nuText(x.nuEff)}</td>
          <td>${escHtml(r.symbols[j])} = (${nf(rr.yround.toFixed(rr.digits))} ± ${nf(rr.Uround.toFixed(rr.digits))})${unitOf(x)}</td></tr>`;
      }).join('')}</tbody></table>`;
  }
  function mvMatrix(symbols, M, cls, attr) {
    return `<table class="${cls || 'data-table'}" ${attr}><thead><tr><th></th>${symbols.map(s => `<th class="mono">${escHtml(s)}</th>`).join('')}</tr></thead>
      <tbody>${M.map((row, i) => `<tr><th class="mono">${escHtml(symbols[i])}</th>${row.map((v, j) => `<td class="num">${i === j ? '1' : corrText(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function mvRegionLines(r) {
    const g = r.coverageRegion, lines = [];
    const u = r.results.map(x => x.unit || '');
    if (g.ellipsoid) {
      lines.push(`<span data-mv-region="ellipsoid">${i18n.t(g.m === 2 ? 'mv_region_ellipse' : 'mv_region_ellipsoid')} (P = ${pct(g.P)} %): (η − y)ᵀ U_y⁻¹ (η − y) = k_p²;  k_p = ${nf(g.ellipsoid.kp.toFixed(2))}` +
        (g.distribution === 'gaussian' ? `  (${i18n.t('mv_region_gauss')}, χ²(${g.m}))` : `  (${i18n.t('mv_region_mcm')})`) +
        (g.singular ? `  — ${i18n.t('mv_region_singular')}` : '') + '</span>');
    }
    if (g.rectangle) {
      lines.push(`<span data-mv-region="rectangle">${i18n.t('mv_region_rectangle')} (P ≥ ${pct(g.P)} %): y_j ± k_q·u(y_j);  k_q = ${nf(g.rectangle.kq.toFixed(2))};  ` +
        g.rectangle.intervals.map((iv, j) => `${escHtml(r.symbols[j])}: [${Calc.fmtSci(iv[0], 5)}; ${Calc.fmtSci(iv[1], 5)}]${u[j] ? ' ' + escHtml(u[j]) : ''}`).join(';  ') + '</span>');
    }
    return lines;
  }
  function mvPlot(r, mc) {
    const g = r.coverageRegion;
    if (r.m !== 2 || !g.ellipse || g.singular) return '';
    const lab = j => r.symbols[j] + (r.results[j].unit ? ', ' + r.results[j].unit : '');
    const sm = mc && mc.coverageRegion ? mc.coverageRegion.smallest : null;
    return `<div class="region-plot-box">${ellipseSvg({ y: r.y, ellipse: g.ellipse, rectangle: g.rectangle.intervals, labels: [lab(0), lab(1)], esc: escHtml, nf, ...(sm ? { smallest: sm } : {}) })}
      <div class="text-xs text-muted">${i18n.t('mv_plot_caption')}${sm ? ' ' + i18n.t('mv_plot_caption_smallest') : ''}</div></div>`;
  }
  /** Vektor MCM natijasi satrlari (§7.6–7.8, §8) */
  function mvMcLines(r, mc) {
    const lines = [`M = ${cnt(mc.M)};  ` + mc.symbols.map((s, j) => `${escHtml(s)} = ${Calc.fmtSci(mc.y[j], 8)}` + (mc.uDefined ? `${LS} u = ${Calc.fmtSci(mc.u[j])}` : '')).join(';  ')];
    if (!mc.uDefined) {
      lines.push(`<span data-mc-u-undefined="1">${i18n.t('mc_u_undefined')}</span>`);
      lines.push(`<span data-mv-mc-intervals="1">${i18n.t('mc_interval_sym')} (${pct(mc.P)} %): ` + mc.symbols.map((s, j) => `${escHtml(s)}: [${Calc.fmtSci(mc.intervals[j][0], 6)}; ${Calc.fmtSci(mc.intervals[j][1], 6)}]`).join(';  ') + '</span>');
    } else {
      const pairs = [];
      for (let i = 0; i < mc.m; i++) for (let j = i + 1; j < mc.m; j++) pairs.push(`r(${escHtml(mc.symbols[i])}, ${escHtml(mc.symbols[j])}) = ${corrText(mc.correlation[i][j])}`);
      lines.push(pairs.join(';  '));
      const g = mc.coverageRegion;
      lines.push(`<span data-mv-mc-region="1">${i18n.t('mv_region_title')} (${i18n.t('mv_region_mcm')}, P = ${pct(mc.P)} %): ` +
        (g.ellipsoid ? `k_p = ${nf(g.ellipsoid.kp.toFixed(2))} (GUM: ${nf(mc.gum.kp.toFixed(2))})` : i18n.t('mv_region_singular')) +
        (g.rectangle ? `;  k_q = ${nf(g.rectangle.kq.toFixed(2))} (GUM: ${nf(mc.gum.kq.toFixed(2))})` : '') + '</span>');
      // P07b: eng kichik qamrov sohasi (JCGM 102:2011 §7.7.4) — faqat ikki chiqish; to'r, M, yuz va qamragan nuqtalar ulushi yoziladi
      const sm = g.smallest;
      if (sm) {
        const un = [mc.units && mc.units[0], mc.units && mc.units[1]].filter(Boolean).map(escHtml).join('·');
        lines.push(`<span data-mv-smallest="1">${i18n.t('mv_smallest')} (JCGM 102 §7.7.4, P = ${pct(mc.P)} %): ${i18n.t('mv_smallest_area')} = ${Calc.fmtSci(sm.area, 3)}${un ? ' ' + un : ''};  ` +
          `${i18n.t('mv_smallest_mesh')} ${sm.mesh} × ${sm.mesh}${LS} ${sm.cells} ${i18n.t('mv_smallest_cells')};  ${cnt(sm.count)} / ${cnt(sm.M)} (${nf((sm.fraction * 100).toFixed(2))} %) — ${i18n.t('mv_smallest_note')}</span>`);
      }
      if (mc.validated !== null && mc.validated !== undefined) {
        const bad = (mc.comparison || []).filter(c => !c.ok).map(c => (c.q === 'lambdaMax' ? 'λ_max' : c.q === 'kp' ? 'k_p' : c.q === 'kq' ? 'k_q' : `${c.q}(${escHtml(c.output)})`));
        lines.push(`JCGM 102 §8: n_dig = ${mc.nDig}  →  ` + mcVerdict(mc) + (mc.validated || mcNotPerformed(mc) ? '' : ` (${bad.join(', ')})`));
      }
      const v = mc.validation || {};
      if (v.items && v.items.length) {
        const worst = v.items.reduce((a, b) => (b.required > 0 && b.achieved / b.required > (a.required > 0 ? a.achieved / a.required : 0) ? b : a), v.items[0]);
        lines.push(`<span data-mc-tolerance="${v.met ? 'met' : 'not-met'}">${i18n.t('mc_tol_line')}: ${i18n.t('mc_tol_required')} ${v.tolDivisor > 1 ? 'δ/' + v.tolDivisor : 'δ'} = ${Calc.fmtSci(worst.required, 2)};  ` +
          `${i18n.t('mc_tol_achieved')} = ${Calc.fmtSci(worst.achieved, 2)}` + (v.lowered ? `;  <strong data-mc-tol-lowered="1">${i18n.t('mc_tol_lowered')}</strong>` : '') + '</span>');
      }
    }
    const ad = mc.adaptive || {};
    lines.push(`<span data-mc-run="1">${i18n.t('mc_generator')}: ${escHtml(mc.rng.name)};  ${i18n.t('mc_seed')} = ${escHtml(nfs(mc.seed))};  ${i18n.t(ad.enabled ? 'mc_mode_adaptive' : 'mc_mode_fixed')}` +
      (ad.enabled ? ` (JCGM 102 §7.8.3): ${i18n.t('mc_blocks')} ${mc.blocks} × ${cnt(mc.blockSize)} — ${i18n.t(ad.converged ? 'mc_converged' : 'mc_not_converged')}` : '') + '</span>');
    if (mc.implicit) lines.push(mcImplicitLine(mc));
    return lines;
  }
  /**
   * Vektor natija bo'limi (ekran va bosma).
   * @param {{print?:boolean, mc?:object, acceptances?:object}} o
   */
  /* P07b: ko'p chiqish + ko'p nuqta — umumiy jadval (har bir nuqta × har bir chiqish). Egasi qarori 2026-11-19: yagona k
     yo'q; U_j — chiqishning o'z k_j si bilan; birgalikdagi qamrov — faqat nuqtaning qamrov sohasi (k_p, JCGM 102 §6.5). */
  function vectorSummaryTable(rows, cls) {
    return `<table class="${cls || 'data-table'}" data-vector-summary="1"><thead><tr>
        <th>${i18n.t('pt_col')}</th><th>${i18n.t('pt_output_col')}</th><th class="cell-num">y</th><th class="cell-num">U</th><th class="cell-num">k</th><th class="cell-num">ν_eff</th><th class="cell-num">${i18n.t('pt_kp_col')}</th>
      </tr></thead><tbody>${rows.map(x => x.outputs.map((o, j) => `<tr data-vector-point="${escHtml(x.id || '')}">
        ${j === 0 ? `<td rowspan="${x.outputs.length}"><strong>${escHtml(x.label || '')}</strong></td>` : ''}
        <td class="mono">${escHtml(o.symbol)}${o.unit ? ', ' + escHtml(o.unit) : ''}</td>
        <td class="cell-num num mono">${nf(o.rr.yround.toFixed(o.rr.digits))}</td>
        <td class="cell-num num mono">${nf(o.rr.Uround.toFixed(o.rr.digits))}</td>
        <td class="cell-num num mono">${nf(o.k.toFixed(2))}</td>
        <td class="cell-num num mono">${nuText(o.nuEff)}</td>
        ${j === 0 ? `<td rowspan="${x.outputs.length}" class="cell-num num mono" data-vector-kp="1">${x.kp === null || !isFinite(x.kp) ? '—' : nf(x.kp.toFixed(2))}</td>` : ''}
      </tr>`).join('')).join('')}</tbody></table>`;
  }
  /** Bosma hisobot tanasi: umumiy jadval + izoh, so'ng har bir nuqtaning to'liq vektor bo'limi. */
  function vectorPointsSection(rows, o) {
    const opt = o || {};
    if (!rows || !rows.length) return '';
    const note = `<p class="${opt.print ? 'report-line' : 'text-xs text-muted'}" data-vector-note="1">${escHtml(i18n.t('pt_vector_note'))}</p>`;
    return `${opt.print ? `<div class="print-section">${i18n.t('pt_summary')}</div>` : ''}
      <div data-report-summary="vector">${vectorSummaryTable(rows, opt.print ? 'print-table' : 'data-table')}</div>${note}
      ${opt.print ? rows.map(x => `<div class="print-page-break"></div><div data-report-point="${escHtml(x.label || '')}">
        <div class="print-point-title">${escHtml(x.label || '')}</div>${multivariateSection(x.r, { print: true, acceptances: (x.point && x.point.acceptances) || {}, mc: (x.point && x.point.mc) || null })}</div>`).join('') : ''}`;
  }

  /* P27a: har chiqishning O'Z muvofiqlik bayonoti (outputs[j].settings dagi MPE / qaror qoidasi → results[j].decision) va
     O'Z CMC tekshiruvi (Q-27a: results[j].cmcCheck; Ref: ILAC P14:09/2020 §5.5). Hech bir chiqishda MPE / qaror / CMC jadvali
     bo'lmasa — bo'sh satr (avvalgi vektor hisobotlar bayt darajasida o'zgarmaydi). */
  function mvConformity(r, opt) {
    const wrap = l => (opt.print ? `<p class="print-note">${l}</p>` : `<div class="formula-box">${l}</div>`);
    return r.results.map((x, j) => {
      const sym = r.symbols[j];
      const lines = confLines(x);
      const own = { ...x, findings: (r.findings || []).filter(f => f.output === sym) };
      const cmc = x.cmcCheck ? labSection(own, { print: !!opt.print, acceptances: opt.acceptances || env.acceptances('gum'), only: 'cmc' }) : '';
      if (!lines.length && !cmc) return '';
      const head = `${escHtml(i18n.t('conf_title'))} — <span class="mono">${escHtml(sym)}</span>`;
      return `<div data-mv-conformity="${escHtml(sym)}">${lines.length ? (opt.print ? `<div class="print-section">${head}</div>` : `<div class="section-title">${head}</div>`) + lines.map(wrap).join('') : ''}${cmc}</div>`;
    }).join('');
  }

  function multivariateSection(r, o) {
    const opt = o || {};
    if (!r) return '';
    const cls = opt.print ? 'print-table' : 'data-table';
    const wrap = l => (opt.print ? `<p class="print-note">${l}</p>` : `<div class="formula-box">${l}</div>`);
    const title = k => (opt.print ? `<div class="print-section">${i18n.t(k)}</div>` : `<div class="section-title">${i18n.t(k)}</div>`);
    const mc = opt.mc && opt.mc.multivariate ? opt.mc : null;
    return `<div data-mv-section="1">
      ${title('mv_title')}
      ${r.implicit ? wrap(`${escHtml(i18n.t('imp_method'))};  m = ${r.m}${LS}  N = ${r.N}`) + wrap(implicitLine(r))
        : wrap(`${i18n.t('mv_method')}: U_y = C_x U_x C_xᵀ (JCGM 102:2011 §6.2);  m = ${r.m}${LS}  N = ${r.N}`)}
      ${findingsHtml(r, { scope: 'gum', print: !!opt.print, acceptances: opt.acceptances, showEmpty: true, mc: opt.mc === undefined ? undefined : (opt.mc || null) })}${opt.noMcm ? '' : mcmSection(r, { print: !!opt.print, mc: opt.mc === undefined ? undefined : (opt.mc || null) })}
      ${mvOutputsTable(r, cls)}${mvConformity(r, opt)}${labSection({ budget: r.results.flatMap(x => x.budget || []) }, { print: !!opt.print, only: 'regression' })}
      ${title('mv_corr_title')}
      ${mvMatrix(r.symbols, r.correlation, cls, 'data-mv-correlation="1"')}
      ${title('mv_region_title')}
      ${mvRegionLines(r).map(wrap).join('')}
      ${mvPlot(r, mc)}
      ${mc ? title('mc_title') + mvMcLines(r, mc).map(wrap).join('') + mcFindingsHtml(mc, { print: !!opt.print }) : ''}
      ${opt.print ? r.results.map((x, j) => `<div class="print-section">${escHtml(r.symbols[j])}: ${i18n.t('mv_budget_of')}</div>${budgetTable(x, 'print-table')}`).join('') : ''}
      ${marksHtml(r.results[0], { mc: null })}
    </div>`;
  }

  function isBlankCell(v) { return v === '' || v === null || v === undefined; }

  // Yagona escape: src/ui/escape.js (P02)

  return {
    decisionLines, decisionCell, decisionOf, verdictBadge,
    kragtenLine, kragtenTable, kragtenLines, kragtenReason, kragtenView, kragtenPrint,
    unitOf, pct, nuText, distLabel, rounded, statement, ilacNote, confLabel, notesHtml, implicitLine, fctx, findingsOf, findingsHtml, statusOf, marksHtml, officialMarksHtml, blockedBy, modelKindLine, nuUsedText, nuRuleText, confKind, confPending, confLines, mcLines, mcFindingsHtml, mcmSection, mcmReasons, mcmReasonText, mcmBoundsLines, mcOf, multivariateSection, mvConformity, vectorSummaryTable, vectorPointsSection, mvMcLines, mvOutputsTable, mvRegionLines, corrText, renderKPIs, heroCard, kpiTiles, dominantSource, budgetPareto, paretoRows, inputsTable, renderInputs, budgetRows, budgetTable, renderBudget, labSection, ptSection, validationSection, corrTable, corrNote, hasCorrelation, renderCorrelation, stepLines, secondOrderLines, renderSteps, verifyLines, renderVerify, dataTable, pointDetail, summaryTable, rgWarnText, rgErrText, rgUnit, rgNu, rgPair, rgEquation, rgWarnings, rgChi2, rgMatrix, rgInverse, rgEvaluation, rgUncertaintyMethod, rgPredict, rgURange, rgResiduals, regressionSection, tdNum, tdU2, tdScaleUnit, tdWarnings, tdBudgetName, tdBudget, tdRw, tdBias, tdRecovery, tdRepro, tdLevel, topdownSection, spWarnings, spHead, spPct, samplingSection, qualitativeSection, microSection, medicalSection, specialSection, isBlankCell, CONF_KEYS, DIST_KEYS,
  };
}
