/* ═══════════════════════════════════════════════════════════════
   REGLINK/VIEW.JS — "Regressiyadan olish…" oynasi: sof HTML quruvchi (P27a). ctx = { t, esc, num }.
   Saqlangan hisob nomi va boshqa foydalanuvchi matni ctx.esc dan o'tadi; sonlar ctx.num (o'nlik ajratgich sozlamasi).
   Hodisalar — data-rl* atributlari (ulash: ./app.js); inline handler / uslub yo'q (CSP). Oynada `btn-primary` yo'q.
═══════════════════════════════════════════════════════════════ */

/**
 * @param {{items:object[], pick:string, params:string[], param:string, y0Text:string, preview:object|null, error:string,
 *          pairs:object[], added:string, loadFailed:boolean}} m
 */
export function reglinkHTML(m, ctx) {
  const { t, esc, num } = ctx;
  const head = `<h2 id="rl-title">${esc(t('rl_title'))}</h2><p class="text-xs text-muted">${esc(t('rl_note'))}</p>`;
  const close = `<div class="tpl-ed-actions"><button type="button" class="btn btn-ghost btn-sm" data-rl="close">${esc(t('rl_close'))}</button></div>`;
  if (m.loadFailed) return `${head}<p role="alert" data-rl-error="load">${esc(t('rl_load_failed'))}</p>${close}`;
  const pairs = (m.pairs || []).map((p, i) => `<li data-rl-pair="${esc(p.key)}">
      <span class="mono">r(${esc(p.a)}, ${esc(p.b)}) = ${p.r === null ? '—' : esc(num(p.r, 4))}</span>;
      <span class="mono">u(${esc(p.a)}, ${esc(p.b)}) = ${p.cov === null ? '—' : esc(num(p.cov, 6))}</span>
      <span class="badge badge-orange" data-rl-unverified="1">${esc(t('rl_unverified'))}</span>
      ${p.applied ? `<span data-rl-state="applied">${esc(t('rl_cov_applied'))}</span>`
        : `<button type="button" class="btn btn-outline btn-sm" data-rl="cov" data-n="${i}"${p.cov === null ? ' disabled' : ''}>${esc(t('rl_cov_apply'))}</button>`}
      ${p.error ? `<span class="pb-error text-xs" role="alert" data-rl-pair-error="${esc(p.error)}">${esc(t('rl_pair_err_' + p.error) === 'rl_pair_err_' + p.error ? t('rl_pair_err_other') : t('rl_pair_err_' + p.error))}</span>` : ''}
    </li>`).join('');
  const shared = pairs ? `<div data-rl-shared="1"><div class="section-title">${esc(t('rl_shared_title'))}</div>
      <p class="text-xs text-muted">${esc(t('rl_shared_note'))}</p><ul class="rl-pairs">${pairs}</ul></div>` : '';
  if (!m.items.length) return `${head}<p data-rl-none="1">${esc(t('rl_none'))}</p>${shared}${close}`;
  const label = it => `${it.title || t('rl_untitled')} — ${t('rl_version')} ${it.revision}${it.stamp ? ' (' + String(it.stamp).slice(0, 10) + ')' : ''}`;
  const pv = m.preview;
  const preview = m.error ? `<p class="pb-error text-xs" role="alert" data-rl-error="${esc(m.error)}">${esc(t('rl_err_' + m.error) === 'rl_err_' + m.error ? t('rl_err_other') : t('rl_err_' + m.error))}</p>`
    : pv ? `<div class="formula-box mono" data-rl-preview="1">x₀ = ${esc(num(pv.x0, 8))}${pv.unit ? ' ' + esc(pv.unit) : ''};  u(x₀) = ${esc(num(pv.u, 4))};  ν = ${pv.nu === null ? '∞' : esc(num(pv.nu, 4))};  ${esc(pv.method)}${pv.uncertaintyMethod ? ' / ' + esc(pv.uncertaintyMethod) : ''}</div>` : '';
  return `${head}
    <div class="settings-grid">
      <div class="form-group"><label for="rl-pick">${esc(t('rl_pick'))}</label>
        <select id="rl-pick" data-rl-pick="1">${m.items.map(it => `<option value="${esc(it.id)}"${it.id === m.pick ? ' selected' : ''}>${esc(label(it))}</option>`).join('')}</select></div>
      <div class="form-group"><label for="rl-param">${esc(t('rl_param'))}</label>
        <select id="rl-param" data-rl-param="1">${m.params.map(p => `<option value="${esc(p)}"${p === m.param ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></div>
      <div class="form-group"><label for="rl-y0" title="${esc(t('rl_y0_hint'))}">${esc(t('rl_y0'))} ⓘ</label>
        <input type="text" id="rl-y0" class="mono" data-rl-y0="1" value="${esc(m.y0Text)}" autocomplete="off" aria-describedby="rl-y0-hint" /></div>
    </div>
    <p class="text-xs text-muted" id="rl-y0-hint">${esc(t('rl_y0_hint'))}</p>
    ${preview}
    <p class="text-xs text-muted" data-rl-replace="1">${esc(t('rl_replace_note'))}</p>
    <div class="tpl-ed-actions">
      <button type="button" class="btn btn-outline btn-sm" data-rl="add"${pv && !m.error ? '' : ' disabled'}>${esc(t('rl_add'))}</button>
      ${m.added ? `<span data-rl-state="added" role="status">${esc(t('rl_added').replace('{p}', m.added))}</span>` : ''}
    </div>
    ${shared}${close}`;
}

/** B tur manbasi nomi: "Regressiya: <nom>, versiya N" (nom yo'q — "nomsiz"). */
export function sourceName(snapshot, t) {
  return `${t('rl_source_name')}: ${snapshot.title || t('rl_untitled')}, ${t('rl_version')} ${snapshot.revision}`;
}
