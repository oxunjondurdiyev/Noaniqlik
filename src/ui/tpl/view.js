/* ═══════════════════════════════════════════════════════════════
   TPL/VIEW.JS — shablonlar UI uchun sof HTML quruvchilar (P04).
   (ma'lumot, ctx) → HTML satr. ctx = { t: i18n.t, esc: escHtml, lang }.
   Shablondan va foydalanuvchidan kelgan HAR BIR qiymat ctx.esc dan o'tadi (P02, R-S5).
   Hodisalar — data-* atributlari, ulash src/ui/tpl/app.js da (inline handler yo'q, CSP).
   Node'da test qilinadi: tests/templates/view.test.js.
═══════════════════════════════════════════════════════════════ */
import { tr } from '../../templates/interpreter.js';
import { SECTION_ORDER, FACETS, FACET_KEYS, BETA_MODES, emptyFilters, cleanFilters, activeCount, applyFilters, facetCounts, sortEntries, sectionOf, modeOf, isExampleQuery } from './filter.js';
import { formulaHTML, identHTML } from './formula.js';

export { SECTION_ORDER, isExampleQuery };

export function hasDemo(tpl) {
  return !!((tpl.sampleData && tpl.sampleData.demo) || (tpl.points || []).some(p => p.demo) || (tpl.regression && tpl.regression.demo));
}

/* R-27 (6), egasi qarori (b), 2026-11-20: shablon muharriridagi "Kim" — erkin matn EMAS, rol ro'yxati
   (reestr va P12 dagidek; audit `actor` va history `by` ga faqat rol identifikatori yoziladi — ism emas). */
export const EDITOR_ROLES = Object.freeze(['admin', 'employee', 'superadmin', 'guest']);
export const editorRole = v => (EDITOR_ROLES.includes(v) ? v : 'guest');
export function roleSelectHTML(current, ctx) {
  const cur = editorRole(current);
  return `<select id="ed-by" data-ed-role="1">${EDITOR_ROLES.map(r => `<option value="${ctx.esc(r)}"${r === cur ? ' selected' : ''}>${ctx.esc(r)}</option>`).join('')}</select>`;
}

export function statusBadge(status, ctx) {
  const cls = { AI_DRAFT: 'tpl-st-draft tpl-st-ai', DRAFT: 'tpl-st-draft', REVIEWED: 'tpl-st-reviewed', APPROVED: 'tpl-st-approved', RETIRED: 'tpl-st-retired' }[status] || 'tpl-st-draft';
  return `<span class="tpl-badge ${cls}">${ctx.esc(ctx.t('tpl_status_' + status))}</span>`;
}

function standardsLine(tpl, ctx) {
  const list = tpl.standards || [];
  if (!list.length) return '<span class="text-muted">—</span>';
  return list.map(s => `<span class="tpl-std">${ctx.esc(s.code)}${s.clause ? ' ' + ctx.esc(s.clause) : ''}${s.labCount ? ` <span class="text-muted">(${ctx.esc(s.labCount)})</span>` : ''}</span>`).join(' ');
}

/** Katalog kartasi */
/** P16 (egasi qarori 2026-11-20): shablon kartasidagi "Manba bilan mos" belgisi. Qo'lda yoziladigan bayroq EMAS —
    templates/validation/builtin.json (scripts/template-validation.js: hisob ↔ tests/fixtures etalon misoli) dan.
    Foydalanuvchi nusxasi (local) va ro'yxatda yo'q shablon — "unverified". Δ — nisbiy farq, foizda. */
const fillText = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
const deltaText = rel => { const pct = rel * 100; return pct === 0 ? '0' : pct >= 0.001 ? String(Number(pct.toPrecision(2))) : pct.toExponential(1); };

export function validationBadge(tpl, local, ctx) {
  const v = ctx.validationOf ? ctx.validationOf(tpl, local) : null;
  if (!v || v.status !== 'verified') {
    const why = v && v.reason ? ctx.t('tplv_why_' + v.reason) : '';
    return `<div class="tpl-validation" data-tpl-validation="unverified" data-tpl-validation-reason="${ctx.esc(v && v.reason ? v.reason : 'no_record')}"><span class="badge badge-orange">${ctx.esc(ctx.t('tplv_unverified'))}</span>` +
      (why && v.reason !== 'no_record' ? ` <span class="text-xs text-muted">${ctx.esc(why)}</span>` : '') + '</div>';
  }
  const known = v.known.length ? ` <span class="text-xs text-muted">${ctx.esc(fillText(ctx.t('tplv_known'), { ids: v.known.join(', ') }))}</span>` : '';
  return `<div class="tpl-validation" data-tpl-validation="verified" title="${ctx.esc(ctx.t('tplv_tip'))}"><span class="badge badge-green">${ctx.esc(fillText(ctx.t('tplv_verified'), { source: v.source, clause: v.clause, d: deltaText(v.relDiff) }))}</span>${known}</div>`;
}

/** A4 hisobotidagi BITTA qator (egasi sharti): validatsiya holati + manba + ENGINE_VERSION */
export function validationLineHTML(v, ctx) {
  if (!v) return '';
  const text = v.status === 'verified'
    ? fillText(ctx.t('tplv_report_verified'), { source: v.source, clause: v.clause, d: deltaText(v.relDiff), date: v.date, ev: v.engineVersion }) +
      (v.known.length ? ' ' + fillText(ctx.t('tplv_known'), { ids: v.known.join(', ') }) : '')
    : fillText(ctx.t('tplv_report_unverified'), { why: ctx.t('tplv_why_' + (v.reason || 'no_record')), source: v.source || '—', ev: v.engineVersion });
  return `<div class="tpl-report-validation" data-report-validation="${ctx.esc(v.status)}" data-report-validation-reason="${ctx.esc(v.reason || '')}">${ctx.esc(text)}</div>`;
}

/** P22-5: kartadagi IXCHAM validatsiya belgisi — to'liq matn (sabab, manba, Δ) `title` da va "Batafsil" ichida (`descId`). */
export function validationChip(tpl, local, ctx, descId) {
  const v = ctx.validationOf ? ctx.validationOf(tpl, local) : null;
  const desc = descId ? ` aria-describedby="${ctx.esc(descId)}"` : '';
  if (!v || v.status !== 'verified') {
    const reason = v && v.reason ? v.reason : 'no_record';
    const tip = ctx.t('tplv_unverified') + (reason !== 'no_record' ? ' (' + ctx.t('tplv_why_' + reason) + ')' : '');
    return `<span class="badge tpl-vchip" data-tpl-vchip="unverified" data-tpl-vchip-reason="${ctx.esc(reason)}" title="${ctx.esc(tip)}"${desc}>${ctx.esc(ctx.t('tpl_v_unverified'))}</span>`;
  }
  const tip = fillText(ctx.t('tplv_verified'), { source: v.source, clause: v.clause, d: deltaText(v.relDiff) }) +
    (v.known.length ? '; ' + fillText(ctx.t('tplv_known'), { ids: v.known.join(', ') }) : '');
  return `<span class="badge badge-green tpl-vchip" data-tpl-vchip="verified" title="${ctx.esc(tip)}"${desc}>${ctx.esc(ctx.t('tpl_v_verified'))}</span>`;
}

/** Usul belgisi (filtrdagi nom bilan); mikrobiologiya — BETA belgisi va izoh (P22-2 `mt_beta_note`). */
export function modeLabelHTML(mode, ctx) {
  const beta = BETA_MODES.includes(mode);
  return ctx.esc(ctx.t('tpl_mode_' + mode)) + (beta ? ` <span class="tpl-beta" data-tpl-beta="1">${ctx.esc(ctx.t('mt_beta'))}</span>` : '');
}
const modeTitle = (mode, ctx) => (BETA_MODES.includes(mode) ? ` title="${ctx.esc(ctx.t('mt_beta_note'))}"` : '');

/** DOM identifikatori uchun xavfsiz kalit (aria-describedby) */
const domId = key => 'tplv-' + String(key).replace(/[^A-Za-z0-9_-]/g, c => '_' + c.charCodeAt(0).toString(16));

/** Kartadagi formula: o'qiladigan ko'rinish (src/ui/tpl/formula.js); xom matn — title, aria-label va data-formula-raw da.
    Formula bo'sh bo'lsa — o'lchanuvchi belgisi (avvalgidek). */
export function cardFormulaHTML(tpl, ctx) {
  const raw = (tpl.model && tpl.model.formula) || '';
  if (!raw) return `<div class="tpl-card-formula mono">${ctx.esc((tpl.measurand || {}).symbol)}</div>`;
  const params = (tpl.inputs || []).map(i => i.symbol).filter(x => typeof x === 'string' && x);
  return `<div class="tpl-card-formula mono" role="math" title="${ctx.esc(raw)}" aria-label="${ctx.esc(raw)}" data-formula-raw="${ctx.esc(raw)}">${formulaHTML(raw, { esc: ctx.esc, params })}</div>`;
}

/** Katalog kartasi (P22-5): ko'rinadigan qism ixcham; qolgani — "Batafsil" ichida. */
export function cardHTML(entry, ctx) {
  const { tpl, local } = entry;
  const key = `${tpl.id}@${tpl.version}`;
  const variants = tpl.variants || [];
  const variantSel = variants.length > 1
    ? `<label class="tpl-variant"><span>${ctx.esc(ctx.t('tpl_variant'))}</span>
        <select data-tpl-variant="${ctx.esc(key)}">${variants.map(v =>
          `<option value="${ctx.esc(v.id)}" ${v.id === (tpl.defaultVariant || variants[0].id) ? 'selected' : ''}>${ctx.esc(tr(v.title, ctx.lang))}</option>`).join('')}</select></label>`
    : '';
  const oq = (tpl.openQuestions || []).length;
  const inputs = tpl.inputs || [];
  const nB = (tpl.typeBSources || []).length;
  const mode = modeOf(tpl);
  const descId = domId(key);
  return `
    <article class="tpl-card" data-tpl-card="${ctx.esc(key)}">
      <header class="tpl-card-head">
        <span class="tpl-id mono">${ctx.esc(tpl.id)} <span class="text-muted">v${ctx.esc(tpl.version)}</span></span>
        <span class="tpl-card-badges">${tpl.origin === 'example' ? `<span class="badge badge-blue" data-tpl-example="1" title="${ctx.esc(ctx.t('tpl_example_hint'))}">${ctx.esc(ctx.t('tpl_example_badge'))}</span>` : ''}${statusBadge(tpl.status, ctx)}</span>
      </header>
      <h3 class="tpl-card-title">${ctx.esc(tr(tpl.title, ctx.lang))}</h3>
      ${cardFormulaHTML(tpl, ctx)}
      <dl class="tpl-meta">
        <dt>${ctx.esc(ctx.t('tpl_standards'))}</dt><dd>${standardsLine(tpl, ctx)}</dd>
        <dt>${ctx.esc(ctx.t('tpl_labs'))}</dt><dd>${tpl.labCount === null || tpl.labCount === undefined ? '—' : ctx.esc(tpl.labCount)}</dd>
      </dl>
      <div class="tpl-card-tags">
        <span class="badge tpl-mode" data-tpl-mode="${ctx.esc(mode)}"${modeTitle(mode, ctx)}>${modeLabelHTML(mode, ctx)}</span>
        ${validationChip(tpl, local, ctx, descId)}
      </div>
      ${variantSel}
      <details class="tpl-more" data-tpl-more="1">
        <summary>${ctx.esc(ctx.t('tpl_more'))}</summary>
        <div class="tpl-more-body">
          <div id="${ctx.esc(descId)}">${validationBadge(tpl, local, ctx)}</div>
          ${inputs.length ? `<div class="tpl-more-row" data-tpl-inputs="1"><span class="tpl-more-key">${ctx.esc(ctx.t('tpl_inputs'))}</span>
            <ul class="tpl-inputs">${inputs.map(i => `<li><span class="mono">${identHTML(i.symbol, ctx.esc)}</span>${i.unit ? `<span class="text-muted">, ${ctx.esc(i.unit)}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
          <div class="tpl-more-row" data-tpl-typeb-count="${ctx.esc(nB)}"><span class="tpl-more-key">${ctx.esc(ctx.t('tpl_typeb_count'))}</span> <span>${ctx.esc(nB)}</span></div>
          <div class="tpl-more-row" data-tpl-open-q="${ctx.esc(oq)}"><span class="tpl-more-key">${ctx.esc(ctx.t('tpl_open_q'))}</span> <span>${ctx.esc(oq)}</span></div>
          ${hasDemo(tpl) ? `<div class="tpl-demo" data-demo-warning="1">⚠ ${ctx.esc(ctx.t('tpl_demo_badge'))}</div>` : ''}
          ${local ? `<div class="text-xs text-muted" data-tpl-local="1">${ctx.esc(ctx.t('tpl_local_copy'))}</div>` : ''}
        </div>
      </details>
      <footer class="tpl-card-actions">
        <button type="button" class="btn btn-primary btn-sm" data-tpl-use="${ctx.esc(key)}" ${tpl.status === 'RETIRED' ? 'disabled' : ''}>${ctx.esc(ctx.t('tpl_btn_use'))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-tpl-edit="${ctx.esc(key)}">${ctx.esc(ctx.t('tpl_btn_edit'))}</button>
      </footer>
    </article>`;
}

/* ─── P22-5: filtrlar ─── */
const FACET_LABEL = { section: v => 'tpl_fs_' + v, domain: v => 'tpl_fd_' + v, status: v => 'tpl_fst_' + v, mode: v => 'tpl_mode_' + v };

/** Bitta filtr guruhi: <fieldset> + <legend>, tugmalar aria-pressed bilan; har qiymat yonida soni; 0 — ko'rinadi, lekin disabled. */
function facetHTML(key, filters, counts, ctx) {
  const cur = filters[key];
  const btn = (value, labelHTML, extra = '') => {
    const n = counts[key][value], on = cur === value;
    return `<button type="button" class="tpl-chip" data-tpl-filter="${ctx.esc(key)}" data-value="${ctx.esc(value)}" aria-pressed="${on}"${n === 0 && !on ? ' disabled' : ''}${extra}>` +
      `<span class="tpl-chip-label">${labelHTML}</span> <span class="tpl-chip-n">${ctx.esc(n)}</span></button>`;
  };
  return `<fieldset class="tpl-facet" data-tpl-facet="${ctx.esc(key)}"><legend>${ctx.esc(ctx.t('tpl_f_' + key))}</legend><div class="tpl-facet-list">` +
    btn('', ctx.esc(ctx.t('tpl_f_all'))) +
    FACETS[key].map(v => (key === 'mode' ? btn(v, modeLabelHTML(v, ctx), modeTitle(v, ctx)) : btn(v, ctx.esc(ctx.t(FACET_LABEL[key](v)))))).join('') +
    '</div></fieldset>';
}

/**
 * Filtrlar paneli. `ctx.compact` (telefon, < 720 px) — <details> ichida: "Filtrlar (tanlanganlar soni)"; `ctx.filtersOpen` — ochiqligi.
 * "Filtrlarni tozalash" faqat biror filtr tanlanganda.
 */
export function filtersHTML(entries, filters, query, ctx) {
  const f = cleanFilters(filters);
  const counts = facetCounts(entries, f, query, ctx);
  const n = activeCount(f);
  const body = `<div class="tpl-facets">${FACET_KEYS.map(k => facetHTML(k, f, counts, ctx)).join('')}</div>` +
    (n ? `<button type="button" class="btn btn-ghost btn-sm tpl-filter-clear" data-tpl-filter-clear="filters">${ctx.esc(ctx.t('tpl_f_clear'))}</button>` : '');
  if (!ctx.compact) return `<div class="tpl-filters" data-tpl-filters="wide" data-tpl-filter-count="${n}">${body}</div>`;
  return `<details class="tpl-filters" data-tpl-filters="compact" data-tpl-filter-count="${n}"${ctx.filtersOpen ? ' open' : ''}>` +
    `<summary>${ctx.esc(ctx.t('tpl_f_title'))} (${n})</summary>${body}</details>`;
}

/** Bo'limlarga ajratilgan katalog: qidiruv (standart shifri, ID yoki nomi) VA filtrlar; har bo'lim ichida saralangan;
    filtrdan keyin bo'sh qolgan bo'lim chiqmaydi. */
export function catalogHTML(entries, query, ctx, filters) {
  const shown = applyFilters(entries, filters || emptyFilters(), query, ctx);
  if (!shown.length) {
    return `<div class="tpl-empty" data-tpl-empty="1"><p class="text-muted">${ctx.esc(ctx.t('tpl_f_none'))}</p>` +
      `<button type="button" class="btn btn-outline btn-sm" data-tpl-filter-clear="all">${ctx.esc(ctx.t(String(query || '').trim() ? 'tpl_f_clear_all' : 'tpl_f_clear'))}</button></div>`;
  }
  const groups = SECTION_ORDER.map(sec => [sec, sortEntries(shown.filter(e => sectionOf(e.tpl) === sec))]).filter(([, l]) => l.length);
  return groups.map(([sec, list]) => `
    <section class="tpl-section" data-section="${ctx.esc(sec)}">
      <h2 class="tpl-section-title">${ctx.esc(ctx.t('tpl_sec_' + sec))} <span class="text-muted text-sm">${list.length} ${ctx.esc(ctx.t('tpl_count'))}</span></h2>
      <div class="tpl-grid">${list.map(e => cardHTML(e, ctx)).join('')}</div>
    </section>`).join('');
}

/** Yarim kenglik formulasida belgi qatnashadimi (identifikator sifatida) */
export function usesSymbol(expr, sym) {
  return typeof expr === 'string' && expr.split(/[\s+\-*/^(),]+/).includes(sym);
}

export function missingText(list, ctx) {
  return list.map(m => {
    const what = ctx.t('tpl_missing_' + m.type);
    const who = m.name || m.symbol || m.id || '';
    return `${who}: ${what}`;
  });
}

/** Hisob sahifasidagi shablon paneli (ma'lumot kiritish yorlig'i tepasida) */
export function bannerHTML(state, missing, ctx) {
  const m = state && state.template;
  if (!m) return '';
  const info = m.inputInfo || {};
  const statusCls = m.status === 'APPROVED' ? 'tpl-banner-ok' : 'tpl-banner-warn';
  const consts = [
    ...(m.constants || []).map(sym => ({ sym, kind: 'model', value: ((state.measurements || {})[sym] || [])[0], info: (m.constInfo || {})[sym] || info[sym] || {} })),
    ...Object.keys(m.aux || {}).filter(sym => (state.typeB || []).some(c => usesSymbol(c.halfWidthExpr !== undefined ? c.halfWidthExpr : c.halfWidth, sym)))
      .map(sym => ({ sym, kind: 'aux', value: m.aux[sym], info: (m.auxInfo || {})[sym] || {} })),
  ];
  const num = v => (v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? '' : String(v));
  return `
    <div class="tpl-banner ${statusCls}">
      <div class="tpl-banner-head">
        <strong>${ctx.esc(ctx.t('tpl_template'))}: ${ctx.esc(m.id)} v${ctx.esc(m.version)}</strong>
        — ${ctx.esc(tr(m.title, ctx.lang))}${m.variantTitle ? ` <span class="text-muted">(${ctx.esc(m.variantTitle)})</span>` : ''}
        ${m.status !== 'APPROVED' ? `<div class="tpl-banner-status" data-draft-warning="1">⚠ ${ctx.esc(ctx.t('tpl_banner_' + m.status))}</div>` : ''}
        ${m.demo ? `<div class="tpl-demo" data-demo-warning="1">⚠ ${ctx.esc(ctx.t('tpl_banner_demo'))} <button type="button" class="btn btn-ghost btn-sm" data-tpl-clear-demo="1">${ctx.esc(ctx.t('tpl_clear_demo'))}</button></div>` : ''}
      </div>
      ${(m.standards || []).length ? `<div class="text-xs">${ctx.esc(ctx.t('tpl_standards'))}: ${m.standards.map(s => ctx.esc(s.code)).join(', ')}</div>` : ''}
      ${Object.keys(info).length ? `<ul class="tpl-hints">${Object.entries(info).filter(([s]) => !(m.constants || []).includes(s)).map(([s, x]) =>
        `<li><b class="mono">${ctx.esc(s)}</b> — ${ctx.esc(x.name)}${x.hint ? `<div class="text-xs text-muted">${ctx.esc(x.hint)}</div>` : ''}</li>`).join('')}</ul>` : ''}
      ${consts.length ? `<div class="tpl-block"><div class="tpl-block-title">${ctx.esc(ctx.t('tpl_constants'))}</div>
        ${consts.map(c => `<label class="tpl-const"><span class="mono">${ctx.esc(c.sym)}</span> <span>${ctx.esc(c.info.name || '')}${c.info.unit ? ', ' + ctx.esc(c.info.unit) : ''}</span>
          <input type="text" inputmode="decimal" data-tpl-const="${ctx.esc(c.sym)}" data-kind="${ctx.esc(c.kind)}" value="${ctx.esc(num(c.value))}" autocomplete="off" />
          ${c.info.hint ? `<span class="text-xs text-muted">${ctx.esc(c.info.hint)}</span>` : ''}${c.info.ref ? `<span class="text-xs text-muted">${ctx.esc(c.info.ref)}</span>` : ''}</label>`).join('')}</div>` : ''}
      ${(m.correlations || []).length ? `<div class="tpl-block"><div class="tpl-block-title">${ctx.esc(ctx.t('tpl_corr_title'))}</div>
        ${m.correlations.map((c, i) => `<label class="tpl-corr"><input type="checkbox" data-tpl-corr="${i}" ${c.enabled ? 'checked' : ''} />
          <span><b class="mono">${c.inputs.map(ctx.esc).join(', ')}</b> — ${ctx.esc(((m.correlationInfo || {})[c.id] || {}).question || ctx.t('tpl_corr_yes'))}</span></label>
          ${c.instrument ? `<label class="tpl-split"><span>${ctx.esc(ctx.t('tpl_split_label'))}</span>
            <select data-tpl-split="${i}">
              <option value="known" ${(c.split || 'unknown') === 'known' ? 'selected' : ''}>${ctx.esc(ctx.t('tpl_split_known'))}</option>
              <option value="unknown" ${(c.split || 'unknown') === 'unknown' ? 'selected' : ''}>${ctx.esc(ctx.t('tpl_split_unknown'))}</option>
            </select>
            <span class="text-xs text-muted">${ctx.esc(ctx.t('tpl_split_hint'))}</span></label>` : ''}`).join('')}</div>` : ''}
      ${(m.excludedEntries || []).length ? `<div class="tpl-block"><div class="tpl-block-title">${ctx.esc(ctx.t('tpl_excluded'))}</div>
        ${m.excludedEntries.map((e, i) => `<div class="tpl-excl"><span>${ctx.esc(e.name)} <span class="text-xs text-muted">(${ctx.esc(e.param)}; ${ctx.esc(ctx.t('tpl_optional'))})</span>${e.hint ? `<div class="text-xs text-muted">${ctx.esc(e.hint)}</div>` : ''}</span>
          <button type="button" class="btn btn-ghost btn-sm" data-tpl-include="${i}">${ctx.esc(ctx.t('tpl_include'))}</button></div>`).join('')}</div>` : ''}
      ${m.decisionRule && m.decisionRule.required ? `<div class="tpl-block text-sm">⚖ ${ctx.esc(ctx.t('tpl_decision_required'))}${m.decisionRule.note ? ` <span class="text-muted">${ctx.esc(tr(m.decisionRule.note, ctx.lang))}</span>` : ''}</div>` : ''}
      ${missing && missing.length ? `<div class="tpl-missing"><b>${ctx.esc(ctx.t('tpl_missing'))} (${missing.length}):</b> ${missingText(missing, ctx).map(ctx.esc).join('; ')}</div>` : ''}
      ${(m.openQuestionList || []).length ? `<details class="tpl-block"><summary>${ctx.esc(ctx.t('tpl_open_questions'))} (${m.openQuestionList.length})</summary>
        <ul>${m.openQuestionList.map(q => `<li><b>${ctx.esc(q.id)}</b> [${ctx.esc(q.owner)}] ${ctx.esc(q.text)}</li>`).join('')}</ul></details>` : ''}
      ${m.sourceNote ? `<div class="text-xs text-muted">${ctx.esc(m.sourceNote)}</div>` : ''}
    </div>`;
}

/** P04b: "Korrelyatsiya noma'lum — konservativ chegara: r = …" va ikki marta hisoblash ogohlantirishi */
export function boundLinesHTML(result, ctx) {
  if (!result) return [];
  const lines = [];
  const b = result.templateBound;
  if (b) {
    const rs = [...new Set(b.r)];
    const fmt = v => (Number.isFinite(v) ? Number(v).toPrecision(4) : String(v));
    lines.push(`<div class="tpl-report-bound" data-bound="1">${ctx.esc(ctx.t('tpl_bound_line'))} ${ctx.esc(rs.join(' / '))}` +
      ` <span class="text-muted">(u_c(r = 0) = ${ctx.esc(fmt(b.ucR0))}; u_c(r = 1) = ${ctx.esc(fmt(b.ucR1))}; ${ctx.esc(ctx.t('tpl_bound_project'))})</span></div>`);
  }
  for (const w of result.templateWarnings || []) {
    if (w.code === 'split_exceeds') lines.push(`<div class="tpl-report-warn" data-split-warning="1">⚠ ${ctx.esc(w.param)}: ${ctx.esc(ctx.t('tpl_split_exceeds'))}</div>`);
  }
  return lines;
}

/** Natijalar va bosma hisobot uchun shablon belgilari (DRAFT, demo, kiritilmagan manbalar, korrelyatsiya) */
export function reportNoticeHTML(meta, ctx, result) {
  if (!meta) return '';
  const lines = [];
  // P14: AI_DRAFT shablon bilan hisob — "RASMIY EMAS" suv belgisi (src/report/findings.js::watermarkHTML bilan bir xil belgilash;
  // hisobot qatlami (src/report/) o'zgartirilmagan — belgi shablon eslatmasi orqali qo'shiladi)
  if (meta.status === 'AI_DRAFT') lines.push(`<div class="report-watermark" data-report-watermark="1" data-ai-draft="1" aria-hidden="true">${ctx.esc(ctx.t('fnd_unofficial'))}</div><div class="report-unofficial-banner" data-report-unofficial="1" data-ai-draft="1">${ctx.esc(ctx.t('fnd_unofficial'))} — ${ctx.esc(ctx.t('tpl_banner_AI_DRAFT'))}</div>`);
  if (meta.status !== 'APPROVED') lines.push(`<div class="tpl-report-warn" data-draft-warning="1">⚠ ${ctx.esc(ctx.t('tpl_banner_' + meta.status))}</div>`);
  if (meta.demo) lines.push(`<div class="tpl-report-warn" data-demo-warning="1">⚠ ${ctx.esc(ctx.t('tpl_banner_demo'))}</div>`);
  const std = (meta.standards || []).map(s => s.code).join(', ');
  lines.push(`<div>${ctx.esc(ctx.t('tpl_report_line'))}: ${ctx.esc(meta.id)} v${ctx.esc(meta.version)} (${ctx.esc(meta.status)})${meta.variant ? ', ' + ctx.esc(meta.variantTitle || meta.variant) : ''}${std ? ' — ' + ctx.esc(std) : ''}</div>`);
  const excl = (meta.excludedEntries || []).map(e => e.name);
  if (excl.length) lines.push(`<div>${ctx.esc(ctx.t('tpl_report_excluded'))}: ${excl.map(ctx.esc).join('; ')}</div>`);
  const corr = (meta.correlations || []).filter(c => c.enabled);
  if (corr.length) lines.push(`<div>${ctx.esc(ctx.t('tpl_report_corr'))}: ${corr.map(c => ctx.esc(c.inputs.join(' ↔ ')) + ' (' + (c.split === 'known' ? 'r = ' + ctx.esc(c.r) + ', ' + ctx.esc(ctx.t('tpl_split_known')) : ctx.esc(ctx.t('tpl_split_unknown'))) + ')').join('; ')}</div>`);
  lines.push(...boundLinesHTML(result, ctx));
  lines.push(validationLineHTML(ctx.validation, ctx));
  if (meta.decisionRule && meta.decisionRule.required) lines.push(`<div>⚖ ${ctx.esc(ctx.t('tpl_decision_required'))}</div>`);
  return `<div class="tpl-report-notice">${lines.join('')}</div>`;
}
