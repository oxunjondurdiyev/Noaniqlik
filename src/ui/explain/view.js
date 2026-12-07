/* ═══════════════════════════════════════════════════════════════
   EXPLAIN/VIEW.JS — "Tushuntirish" bloki: (model, ctx) → HTML satr (P22-7). Sof quruvchi; ctx = { t, esc }.
   Har bir qiymat ctx.esc dan o'tadi (manba nomlari — foydalanuvchi matni). Ekranda — <details>, standart holatda YOPIQ.
   P22-9: o.print — bosma hisobotning ixtiyoriy ilovasi uchun o'sha bandlar (<details> / izohsiz; sarlavha va "avtomatik izoh"
   belgisini src/report/forms.js::annexHTML qo'yadi). Mazmun — ekrandagi bilan AYNAN bir xil model. Inline uslub / handler yo'q (CSP).
═══════════════════════════════════════════════════════════════ */
const ICON = { error: '⛔', warning: '⚠', info: 'ⓘ' };

/**
 * @param {{items:object[]}} model  src/ui/explain/model.js::explain natijasi
 * @param {{t:Function, esc:Function}} ctx
 * @param {{open?:boolean, key?:string, print?:boolean}} [o]  key — blok kaliti (ochiq / yopiq holatni eslab qolish uchun);
 *   print — bosma ilova ko'rinishi (P22-9)
 */
export function explainHTML(model, ctx, o = {}) {
  const { t, esc } = ctx;
  const items = (model && model.items) || [];
  if (o.print) return printHTML(items, ctx);
  const li = it => `<li class="explain-item explain-${esc(it.level)}" data-explain-code="${esc(it.code)}">
      <div class="explain-text"><span aria-hidden="true">${ICON[it.level] || ICON.info}</span> ${it.scope ? `<span class="badge explain-scope">${esc(it.scope)}</span> ` : ''}${esc(it.text)}${it.accepted ? ` <span class="badge badge-green">${esc(t('fnd_accepted'))}</span>` : ''}</div>
      ${it.why ? `<div class="explain-why"><span class="finding-label">${esc(t('fnd_why'))}:</span> ${esc(it.why)}</div>` : ''}
      ${it.fix ? `<div class="explain-fix"><span class="finding-label">${esc(t('fnd_fix'))}:</span> ${esc(it.fix)}</div>` : ''}</li>`;
  return `<details class="results-details explain-block" data-explain="${esc(o.key || 'gum')}"${o.open ? ' open' : ''}>
    <summary>${esc(t('ex_title'))}</summary>
    <p class="text-xs text-muted" data-explain-note="1">${esc(t('ex_note'))}</p>
    ${items.length ? `<ul class="explain-list">${items.map(li).join('')}</ul>` : `<p class="text-xs text-muted" data-explain-empty="1">${esc(t('ex_none'))}</p>`}
  </details>`;
}

/* P22-9: bosma ilova — oddiy ro'yxat (A4; shrift print.css da ≥ 11 pt). Belgi (⛔ / ⚠ / ⓘ) va matnlar ekrandagidek. */
function printHTML(items, ctx) {
  const { t, esc } = ctx;
  if (!items.length) return `<p class="report-line" data-explain-empty="1">${esc(t('ex_none'))}</p>`;
  const li = it => `<li class="report-annex-item" data-explain-code="${esc(it.code)}" data-explain-level="${esc(it.level)}">
      <div class="report-annex-text"><span aria-hidden="true">${ICON[it.level] || ICON.info}</span> ${it.scope ? `<span class="badge">${esc(it.scope)}</span> ` : ''}${esc(it.text)}${it.accepted ? ` <span class="badge">${esc(t('fnd_accepted'))}</span>` : ''}</div>
      ${it.why ? `<div class="report-annex-why"><span class="finding-label">${esc(t('fnd_why'))}:</span> ${esc(it.why)}</div>` : ''}
      ${it.fix ? `<div class="report-annex-fix"><span class="finding-label">${esc(t('fnd_fix'))}:</span> ${esc(it.fix)}</div>` : ''}</li>`;
  return `<ul class="report-annex-list" data-explain-print="1">${items.map(li).join('')}</ul>`;
}
