/* ═══════════════════════════════════════════════════════════════
   EXPLAIN/VIEW.JS — "Tushuntirish" bloki: (model, ctx) → HTML satr (P22-7). Sof quruvchi; ctx = { t, esc }.
   Har bir qiymat ctx.esc dan o'tadi (manba nomlari — foydalanuvchi matni). Blok — <details>, standart holatda YOPIQ;
   bosma hisobotga kirmaydi. Inline uslub / handler yo'q (CSP).
═══════════════════════════════════════════════════════════════ */
const ICON = { error: '⛔', warning: '⚠', info: 'ⓘ' };

/**
 * @param {{items:object[]}} model  src/ui/explain/model.js::explain natijasi
 * @param {{t:Function, esc:Function}} ctx
 * @param {{open?:boolean, key?:string}} [o]  key — blok kaliti (ochiq / yopiq holatni eslab qolish uchun)
 */
export function explainHTML(model, ctx, o = {}) {
  const { t, esc } = ctx;
  const items = (model && model.items) || [];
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
