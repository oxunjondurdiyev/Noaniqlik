/* ═══════════════════════════════════════════════════════════════
   SOURCES/VIEW.JS — "O'xshash shablonlardan manba taklifi" oynasi: sof HTML quruvchi (P22-7). ctx = { t, esc }.
   Shablondan kelgan har bir matn ctx.esc dan o'tadi. Oynada son maydoni YO'Q — manba qiymatsiz qo'shiladi.
   Hodisalar — data-ss* atributlari (ulash: src/ui/sources/app.js); inline handler / uslub yo'q (CSP).
═══════════════════════════════════════════════════════════════ */
import { UUT_NONE } from './suggest.js';

/**
 * @param {{items:object[], inputs:{symbol:string}[], uut:string, added:string[]}} m
 *   uut — '' (javobsiz), kirish belgisi yoki UUT_NONE; added — qo'shilgan takliflar kalitlari (input|name)
 */
export function suggestHTML(m, ctx) {
  const { t, esc } = ctx;
  const opt = (v, label) => `<option value="${esc(v)}"${m.uut === v ? ' selected' : ''}>${esc(label)}</option>`;
  const key = it => it.input + '|' + it.name;
  const rows = m.items.map((it, i) => {
    const done = m.added.includes(key(it));
    const act = done ? `<span data-ss-state="added">${esc(t('ss_added'))}</span>`
      : it.needsUut ? `<button type="button" class="btn btn-outline btn-sm" data-ss="add" data-n="${i}" disabled aria-describedby="ss-uut-hint">${esc(t('ss_add'))}</button> <span class="text-xs text-muted" data-ss-wait="1">${esc(t('ss_uut_wait'))}</span>`
        : `<button type="button" class="btn btn-outline btn-sm" data-ss="add" data-n="${i}">${esc(t('ss_add'))}</button>`;
    return `<tr data-ss-item="${i}"><td class="mono">${esc(it.input)}</td><td>${esc(it.name)}${it.unitUnchecked ? ` <span class="badge badge-orange" data-ss-unit="1">${esc(t('ss_unit_unchecked'))}</span>` : ''}</td>
      <td class="mono">${esc(it.kind)}${it.distribution ? ' / ' + esc(it.distribution) : ''}</td>
      <td><span class="mono">${esc(it.fromTemplate.id)}</span>${it.fromTemplate.status === 'DRAFT' ? ` <span class="badge badge-orange" data-ss-draft="1">${esc(t('ss_draft'))}</span>` : ` <span class="badge">${esc(it.fromTemplate.status)}</span>`}</td>
      <td>${act}</td></tr>`;
  }).join('');
  return `<h2>${esc(t('ss_title'))}</h2><p class="text-xs text-muted">${esc(t('ss_note'))}</p>
    <div class="tpl-ed-row"><label>${esc(t('ss_uut_q'))}
      <select id="ss-uut" data-ss-uut="1">${opt('', t('ss_uut_pick'))}${m.inputs.map(i => opt(i.symbol, i.symbol)).join('')}${opt(UUT_NONE, t('ss_uut_none'))}</select></label></div>
    <p class="text-xs text-muted" id="ss-uut-hint">${esc(t('ss_uut_hint'))}</p>
    ${m.items.length ? `<div class="table-scroll"><table class="data-table text-xs"><thead><tr>${['input', 'name', 'kind', 'from'].map(c => `<th>${esc(t('ss_col_' + c))}</th>`).join('')}<th></th></tr></thead><tbody>${rows}</tbody></table></div>`
      : `<p data-ss-none="1">${esc(t('ss_none'))}</p>`}
    <div class="tpl-ed-actions"><button type="button" class="btn btn-ghost btn-sm" data-ss="close">${esc(t('ss_close'))}</button></div>`;
}
