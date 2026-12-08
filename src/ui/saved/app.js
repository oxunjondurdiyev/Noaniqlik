/* ═══════════════════════════════════════════════════════════════
   SAVED/APP.JS — P26: "Saqlangan hisoblar" ekrani (qobiq ichidagi `#tab-saved` yorlig'i — switchTab('saved')),
   "Saqlash…" amali (barcha rejimlar), ochish, nusxa, eksport, nomlash, o'chirish, hisob faylini qo'shish.
   • Hech narsa hisoblamaydi: hujjat — src/ui/io/app.js::calcDoc (JSON eksport bilan AYNAN bir xil 'uc-calc/1'),
     ochish — UCIO.openDoc (fayldan ochish bilan bir yo'l; natija joriy dvigatelda qayta hisoblanadi).
   • Saqlash — src/storage/calculations.js: har "Saqlash" — yangi versiya (egasi qarori Q-26a: "Hisoblash" da EMAS);
     avvalgi versiya o'zgarmaydi. Ombor — UCTemplates.store() (IndexedDB; Firebase'ga hech narsa yozilmaydi).
   • Muharrir ↔ saqlangan ish bog'lanishi (`uc_saved_link_v1`: seriesId, versiya id, holat barmoq izi) — faqat shu
     brauzerda; hisob hujjatiga va xeshga KIRMAYDI.
   • Foydalanuvchi matni (nom, formula) DOM ga faqat escHtml / textContent orqali. Natija raqamlari ko'rsatilmaydi.
   • Xato jimgina yutilmaydi: saqlash / o'qish muvaffaqiyatsiz bo'lsa — xato bildirishnomasi.
   Global: window.UCSaved.
═══════════════════════════════════════════════════════════════ */
import * as Store from '../../storage/index.js';
import {
  SAVED_MODES, TEMPLATE_FILTER, SORTS, SCOPE_OF_MODE, SCOPES, emptySavedFilters, cleanSavedFilters, activeSavedCount, cleanSort,
  applySaved, modeCounts, seriesHeading, formatStamp, fingerprint, gumEditorInput, isDirty,
} from './filter.js';
import { sessionPatch } from '../home/model.js';

const $ = id => document.getElementById(id);
const t = k => window.i18n.t(k);
const esc = s => window.escHtml(s);
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
const toast = (m, type = 'info', ms) => window.showToast && window.showToast(m, type, ms);
const T = () => window.UCTemplates;
const IO = () => window.UCIO;
const role = () => (window.UCFindings && window.UCFindings.role ? window.UCFindings.role() : 'guest');

export const TAB = 'saved';
export const PAGE = 100;                 // bir martada chiziladigan qatorlar ("Yana ko'rsatish" bilan davom etadi)
const LINK_KEY = 'uc_saved_link_v1';
const MODE_LABEL = Object.freeze({ GUM: 'mt_gum', MULTIVARIATE: 'mt_multi', REGRESSION: 'mt_regression', TOP_DOWN: 'mt_topdown', SAMPLING: 'mt_sampling', QUALITATIVE: 'mt_qualitative', MICRO: 'mt_micro', MEDICAL: 'mt_medical' });
const modeLabel = m => (MODE_LABEL[m] ? t(MODE_LABEL[m]) : String(m || ''));

let filters = emptySavedFilters();       // faqat xotirada
let sort = 'updated';
let shown = PAGE;
let series = [];                         // listCalcSeries() natijasi (oxirgi o'qish)
let loadFailed = false;
const openVersions = new Set();          // "Versiyalar" ochiq turgan ishlar

/* ─── Ombor ─── */
async function store() {
  const rt = T();
  const db = rt && rt.store ? await rt.store() : null;
  if (!db) throw new Error('store_unavailable');
  return db;
}
async function reload() {
  try { series = Store.listCalcSeries(await (await store()).list(Store.CALC_STORE)); loadFailed = false; }
  catch (_) { series = []; loadFailed = true; }
  return series;
}
const changed = () => document.dispatchEvent(new CustomEvent('uc:saved-changed'));

/* ─── Muharrir holati va bog'lanish ─── */
const API = scope => ({ regression: window.UCRegression, topdown: window.UCTopDown, special: window.UCSpecial }[scope]);
function editorInput(scope) {
  if (scope === 'gum') return gumEditorInput(window.appState.get());
  const api = API(scope);
  return api && api.getState ? api.getState() : null;
}
function hasData(scope) {
  try {
    if (scope === 'gum') return !!(window.UCFlow && window.UCFlow.hasSession(window.appState.get()));
    if (scope === 'regression') return !!(IO() && IO().hasData('regression'));
    const api = API(scope);
    return !!api && (api.isDefault ? !api.isDefault() : true);
  } catch (_) { return false; }
}
const fpOf = scope => fingerprint(editorInput(scope));
function readLinks() {
  try { const o = JSON.parse(window.localStorage.getItem(LINK_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; }
}
let links = readLinks();
function writeLinks() { try { window.localStorage.setItem(LINK_KEY, JSON.stringify(links)); } catch (_) { /* xotira ishlamasa — bog'lanish faqat shu seansda */ } }
function setLink(scope, link) {
  if (link) links = { ...links, [scope]: link }; else { const { [scope]: _, ...rest } = links; links = rest; }
  writeLinks();
  syncNotes();
}
const linkOf = scope => (links[scope] && typeof links[scope] === 'object' ? links[scope] : null);

/** Natija yonidagi izoh: saqlangan versiya boshqa dvigatel versiyasida hisoblangan — natija qayta hisoblandi. */
function note(scope) {
  const l = linkOf(scope);
  if (!l || !l.recomputed) return null;
  return { chip: t('sv_engine_chip'), text: t('sv_engine_note'), long: fill(t('sv_engine_note_long'), { v: l.engine || '—', cur: window.Calc ? window.Calc.ENGINE_VERSION : '' }) };
}
let gumNoteShown = false;
function syncNotes() {
  document.querySelectorAll('[data-saved-note]').forEach(el => {
    const n = note(el.dataset.savedNote);
    el.hidden = !n;
    el.textContent = n ? `${n.text} ${n.long}` : '';
  });
  // GUM natija ekranidagi nishon (src/js/report.js) — izoh holati o'zgargandagina, joriy ishlov tugagach qayta chiziladi
  const gum = !!note('gum');
  if (gum !== gumNoteShown) {
    gumNoteShown = gum;
    setTimeout(() => { if (window.Results && window.Results.render && window.appState && window.appState.get('combined')) { try { window.Results.render(); } catch (_) { /* natija ekrani hali tayyor emas */ } } }, 0);
  }
}

/* ─── Dialog (ilova ichida; brauzer prompt() / confirm() emas): fokus, Esc, Tab oynada, fokus qaytadi ─── */
let dlg = null;                          // { resolve, opener, read }
function ask(o) {
  const box = $('saved-dialog');
  if (!box) return Promise.resolve(null);
  if (dlg) closeDialog(null);
  $('saved-dialog-title').textContent = o.title;
  const body = $('saved-dialog-body');
  body.textContent = '';
  let input = null;
  const radios = [];
  if (o.text) { const p = document.createElement('p'); p.className = 'confirm-text'; p.textContent = o.text; body.appendChild(p); }
  if (o.input) {
    const lab = document.createElement('label');
    lab.className = 'sv-field';
    const span = document.createElement('span');
    span.textContent = o.input.label;
    input = document.createElement('input');
    input.type = 'text';
    input.id = 'saved-dialog-input';
    input.maxLength = Store.TITLE_MAX;
    input.autocomplete = 'off';
    input.value = o.input.value || '';
    input.setAttribute('aria-describedby', 'saved-dialog-hint');
    lab.append(span, input);
    const hint = document.createElement('p');
    hint.className = 'text-xs text-muted sv-hint';
    hint.id = 'saved-dialog-hint';
    hint.textContent = o.input.hint;
    body.append(lab, hint);
  }
  if (o.choices) {
    const fs = document.createElement('div');
    fs.className = 'sv-choices';
    fs.setAttribute('role', 'radiogroup');
    o.choices.forEach((c, i) => {
      const lab = document.createElement('label');
      lab.className = 'sv-choice';
      const r = document.createElement('input');
      r.type = 'radio'; r.name = 'saved-dialog-choice'; r.value = c.value; r.checked = i === 0;
      const span = document.createElement('span');
      span.textContent = c.label;
      lab.append(r, span);
      fs.appendChild(lab);
      radios.push(r);
    });
    body.appendChild(fs);
  }
  if (o.note) { const p = document.createElement('p'); p.className = 'text-xs text-muted'; p.textContent = o.note; body.appendChild(p); }
  const ok = $('saved-dialog-ok');
  ok.textContent = o.ok;
  ok.className = 'btn ' + (o.danger ? 'btn-danger' : 'btn-outline');
  return new Promise(resolve => {
    dlg = { resolve, opener: document.activeElement, read: () => ({ value: input ? input.value : '', choice: (radios.find(r => r.checked) || {}).value || '' }) };
    box.hidden = false;
    (input && !o.danger ? input : $('saved-dialog-cancel')).focus();
    if (input && !o.danger) input.select();
  });
}
function closeDialog(accept) {
  const box = $('saved-dialog');
  if (!dlg || !box) return;
  const d = dlg;
  dlg = null;
  box.hidden = true;
  if (d.opener && d.opener !== document.body && d.opener.focus && d.opener.isConnected) d.opener.focus();
  d.resolve(accept ? d.read() : null);
}
function onDialogKey(e) {
  if (!dlg) return;
  const box = $('saved-dialog');
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDialog(false); return; }
  if (e.key === 'Enter' && e.target && e.target.id === 'saved-dialog-input') { e.preventDefault(); closeDialog(true); return; }
  if (e.key === 'Tab') {
    const f = [...box.querySelectorAll('input,button')].filter(el => !el.disabled && !el.hidden && (el.type !== 'radio' || el.checked));
    if (!f.length) return;
    e.preventDefault();
    const i = f.indexOf(document.activeElement);
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
}

/* ─── Amallar ─── */
const titleOf = s => seriesHeading(s) || modeLabel(s.latest.mode);
const findSeries = id => series.find(s => s.seriesId === id) || null;
const fail = (key = 'sv_action_failed') => toast(t(key), 'error', 8000);

/** "Saqlash…": joriy hisob hujjati → yangi ish yoki bog'langan ishning navbatdagi versiyasi. @returns {Promise<object|null>} yozuv */
async function save(scope) {
  const sc = SCOPES.includes(scope) ? scope : 'gum';
  const doc = IO() && IO().calcDoc ? await IO().calcDoc(sc) : null;
  if (!doc) { toast(t('sv_need_result'), 'error', 5000); return null; }
  const fp = fpOf(sc);                    // barmoq izi — hujjat olingan paytdagi holat (saqlash tugaguncha kiritilgan o'zgarish "saqlangan" bo'lib qolmaydi)
  await reload();
  if (loadFailed) { fail('sv_save_failed'); return null; }
  const link = linkOf(sc);
  const cur = link ? findSeries(link.seriesId) : null;
  const next = cur ? cur.latest.revision + 1 : 1;
  const ans = await ask({
    title: t('sv_dlg_save_title'), ok: t('sv_dlg_save_ok'),
    input: { label: t('sv_dlg_name'), hint: t('sv_dlg_name_hint'), value: cur ? cur.title || '' : '' },
    choices: cur ? [{ value: 'revision', label: fill(t('sv_dlg_as_revision'), { title: titleOf(cur), n: next }) }, { value: 'new', label: t('sv_dlg_as_new') }] : null,
  });
  if (!ans) return null;
  const title = Store.cleanTitle(ans.value);
  const asRevision = !!cur && ans.choice !== 'new';
  try {
    const db = await store();
    if (asRevision && cur.latest.hash === doc.hash && cur.title === title) {
      setLink(sc, { seriesId: cur.seriesId, id: cur.latest.id, fp });
      toast(t('sv_no_change'), 'info');
      return null;
    }
    if (asRevision && cur.title !== title) await Store.renameCalcSeries(db, cur.seriesId, title, { role: role() });
    const rec = await Store.saveCalcRevision(db, { doc, title, seriesId: asRevision ? cur.seriesId : undefined, role: role() });
    setLink(sc, { seriesId: rec.seriesId, id: rec.id, fp });
    toast(asRevision ? fill(t('sv_saved_rev'), { n: rec.revision }) : t('sv_saved_new'), 'success');
    await refresh();
    changed();
    return rec;
  } catch (_) { fail('sv_save_failed'); return null; }
}

/** Saqlangan versiyani o'z rejimining ekranida ochish. Saqlanmagan o'zgarish bo'lsa — avval tasdiq. */
async function open(id) {
  let rec;
  try { rec = await (await store()).get(Store.CALC_STORE, id); } catch (_) { fail('sv_load_failed'); return false; }
  const v = Store.viewOfRecord(rec);
  if (!v) { fail('sv_open_failed'); return false; }
  const scope = SCOPE_OF_MODE[v.mode] || 'gum';
  if (isDirty({ hasData: hasData(scope), fp: fpOf(scope), link: linkOf(scope) })) {
    const ans = await ask({ title: t('sv_dlg_open_title'), text: t('sv_dlg_open_text'), ok: t('sv_dlg_open_ok'), danger: true });
    if (!ans) return false;
  }
  const cur = window.Calc ? window.Calc.ENGINE_VERSION : '';
  let recomputed = false;
  if (v.kind === 'doc') {
    const r = await IO().openDoc(rec.doc);
    if (!r.ok) { fail('sv_open_failed'); return false; }
    recomputed = !r.sameEngine;
  } else {
    // P26 gacha saqlangan GUM yozuvi: natija faqat AYNAN shu dvigatel versiyasida tiklanadi (src/ui/home/model.js::sessionPatch)
    const p = sessionPatch(rec, cur);
    if (!p) { fail('sv_open_failed'); return false; }
    window.appState.set(p.patch);
    window.App.showScreen('app');
    window.App.renderSidebar();
    window.Table.render(); window.TypeB.render(); window.Results.render();
    if (window.UCShell) window.UCShell.goStep(p.stale ? 'data' : 'results');
    if (p.stale) toast(t('hm_open_stale'), 'info', 6000);
  }
  // barmoq izi — muharrir yuklangan holatni chizib bo'lgach (jadval bo'sh qator qo'shishi mumkin — iz bunga befarq)
  setLink(scope, { seriesId: v.seriesId, id: v.id, fp: fpOf(scope), recomputed, engine: v.engineVersion });
  setTimeout(() => { const l = linkOf(scope); if (l && l.id === v.id) { links = { ...links, [scope]: { ...l, fp: fpOf(scope) } }; writeLinks(); } }, 0);
  if (recomputed) toast(t('sv_engine_note'), 'info', 8000);
  return true;
}

async function copy(id) {
  try { await Store.copyCalcRecord(await store(), id, { role: role() }); toast(t('sv_copied'), 'success'); await refresh(); changed(); return true; }
  catch (_) { fail(); return false; }
}

async function exportRec(id) {
  let rec;
  try { rec = await (await store()).get(Store.CALC_STORE, id); } catch (_) { fail('sv_load_failed'); return false; }
  if (!rec) { fail(); return false; }
  let doc = rec.doc;
  if (!doc && rec.state) doc = await IO().docFromState(JSON.parse(JSON.stringify(rec.state)), { id: rec.id, createdAt: rec.createdAt || '' });
  if (!doc) { fail('sv_export_failed'); return false; }
  toast(fill(t('sv_exported'), { name: IO().downloadDoc(doc) }), 'success');
  return true;
}

async function rename(seriesId) {
  const s = findSeries(seriesId);
  if (!s) return false;
  const ans = await ask({ title: t('sv_dlg_rename_title'), ok: t('sv_dlg_save_ok'), input: { label: t('sv_dlg_name'), hint: t('sv_dlg_name_hint'), value: s.title || '' }, note: t('sv_dlg_rename_note') });
  if (!ans) return false;
  try { await Store.renameCalcSeries(await store(), seriesId, ans.value, { role: role() }); toast(t('sv_renamed'), 'success'); await refresh(); changed(); return true; }
  catch (_) { fail(); return false; }
}

async function remove(seriesId, revisionId) {
  const s = findSeries(seriesId);
  if (!s) return false;
  const rev = revisionId ? s.revisions.find(r => r.id === revisionId) : null;
  const single = !!rev && s.count > 1;
  const ans = await ask({
    title: t('sv_dlg_delete_title'), ok: t('sv_dlg_delete_ok'), danger: true,
    text: fill(t(single ? 'sv_dlg_delete_rev' : 'sv_dlg_delete_series'), { title: titleOf(s), n: single ? rev.revision : s.count }),
  });
  if (!ans) return false;
  try {
    const db = await store();
    if (single) await Store.removeCalcRevision(db, rev.id, { role: role() }); else await Store.removeCalcSeries(db, seriesId, { role: role() });
    for (const sc of SCOPES) { const l = linkOf(sc); if (l && l.seriesId === seriesId && (!single || l.id === rev.id)) setLink(sc, null); }
    toast(t('sv_deleted'), 'info');
    await refresh();
    changed();
    return true;
  } catch (_) { fail(); return false; }
}

/** "Hisob faylini ochish": fayl ('uc-calc/1') yangi ish sifatida saqlanadi; qayta hisob natijasi qatorda belgi bilan. */
async function importText(text) {
  const r = await IO().checkCalcText(text);
  if (!r.ok) { toast(t('io_json_err_' + r.reason), 'error', 6000); return null; }
  try {
    const rec = await Store.saveCalcRevision(await store(), { doc: r.doc, check: r.check, role: role() });
    toast(t('sv_imported'), 'success');
    await refresh();
    changed();
    return rec;
  } catch (_) { fail('sv_save_failed'); return null; }
}
async function importFile() {
  const f = await IO().pickCalcText();
  if (!f.ok) { if (f.reason !== 'cancelled') toast(t(f.reason === 'too_large' ? 'io_json_err_too_large' : 'sv_action_failed'), 'error', 6000); return null; }
  return importText(f.text);
}

/* ─── Chizish ─── */
const query = () => ($('sv-search') || {}).value || '';
const active = () => { const p = $('tab-' + TAB); return !!p && p.classList.contains('active'); };
const option = (value, label, cur) => `<option value="${esc(value)}"${value === cur ? ' selected' : ''}>${esc(label)}</option>`;

function filtersHTML() {
  const f = cleanSavedFilters(filters);
  const counts = modeCounts(series, f, query());
  const n = activeSavedCount(f);
  return `<div class="sv-filters" data-sv-filters="1">
    <label class="sv-field"><span>${esc(t('sv_f_mode'))}</span><select data-sv-filter="mode">${option('', `${t('sv_f_all')} (${counts['']})`, f.mode)}${SAVED_MODES.map(m => option(m, `${modeLabel(m)} (${counts[m]})`, f.mode)).join('')}</select></label>
    <label class="sv-field"><span>${esc(t('sv_f_template'))}</span><select data-sv-filter="template">${option('', t('sv_f_all'), f.template)}${TEMPLATE_FILTER.map(v => option(v, t('sv_f_tpl_' + v), f.template)).join('')}</select></label>
    <label class="sv-field"><span>${esc(t('sv_f_from'))}</span><input type="date" data-sv-filter="from" value="${esc(f.from)}" /></label>
    <label class="sv-field"><span>${esc(t('sv_f_to'))}</span><input type="date" data-sv-filter="to" value="${esc(f.to)}" /></label>
    <label class="sv-field"><span>${esc(t('sv_sort'))}</span><select data-sv-sort="1">${SORTS.map(s => option(s, t('sv_sort_' + s), sort)).join('')}</select></label>
    ${n || query().trim() ? `<button type="button" class="btn btn-ghost btn-sm" data-sv-clear="1">${esc(t('sv_f_clear'))}</button>` : ''}
  </div>`;
}
function badgesHTML(v) {
  const out = [`<span class="badge" data-sv-mode="${esc(v.mode || '')}">${esc(modeLabel(v.mode))}</span>`];
  if (v.templateId) out.push(`<span class="badge badge-blue" data-sv-template="1" translate="no">${esc(v.templateId)}${v.templateVersion ? ' v' + esc(v.templateVersion) : ''}</span>`);
  if (v.copy) out.push(`<span class="badge badge-orange">${esc(t('sv_badge_copy'))}</span>`);
  if (v.check) out.push(`<span class="badge ${v.check === 'identical' ? 'badge-green' : 'badge-orange'}" data-sv-check="${esc(v.check)}">${esc(t('sv_check_' + v.check))}</span>`);
  return out.join(' ');
}
function menuHTML(s) {
  const item = (act, label, extra = '') => `<button type="button" role="menuitem" tabindex="-1" class="more-item" data-more-own-focus="1" data-sv-act="${act}" data-sv-series="${esc(s.seriesId)}" data-sv-id="${esc(s.latest.id)}"${extra}>${esc(label)}</button>`;
  const mid = 'sv-menu-' + esc(s.seriesId);
  return `<div class="more-menu" data-more-menu="saved">
    <button type="button" class="btn btn-ghost btn-sm more-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="${mid}"><span>${esc(t('sv_actions'))}</span><svg class="ic" aria-hidden="true"><use href="#ic-chevron"/></svg></button>
    <div class="more-list" id="${mid}" role="menu" hidden>
      ${item('copy', t('sv_copy'))}${item('export', t('sv_export'))}${item('rename', t('sv_rename'))}
      <div class="more-sep" role="separator"></div>${item('delete', t('sv_delete'))}
    </div>
  </div>`;
}
function versionsHTML(s) {
  const lang = window.i18n.lang;
  const rows = s.revisions.map(v => `<li class="sv-version" data-sv-version="${esc(v.id)}">
      <span class="sv-version-main"><span class="mono">${esc(fill(t('sv_version'), { n: v.revision }))}</span> <span class="text-xs text-muted" translate="no">${esc(formatStamp(v.updatedAt || v.createdAt, lang))}</span></span>
      <span class="sv-version-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-sv-act="open" data-sv-id="${esc(v.id)}">${esc(t('sv_open'))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-sv-act="export" data-sv-id="${esc(v.id)}">${esc(t('sv_export'))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-sv-act="delete" data-sv-series="${esc(s.seriesId)}" data-sv-id="${esc(v.id)}" data-sv-rev="1">${esc(t('sv_delete_rev'))}</button>
      </span>
    </li>`).join('');
  return `<details class="sv-versions" data-sv-versions="${esc(s.seriesId)}"${openVersions.has(s.seriesId) ? ' open' : ''}>
    <summary>${esc(fill(t('sv_versions'), { n: s.count }))}</summary>
    <ul class="sv-version-list">${rows}</ul>
  </details>`;
}
function rowHTML(s) {
  const v = s.latest;
  const head = seriesHeading(s);
  const stamp = formatStamp(s.stamp, window.i18n.lang);
  return `<li class="sv-row" data-sv-row="${esc(s.seriesId)}">
    <div class="sv-main">
      <span class="sv-title${s.title ? '' : ' mono'}" translate="no">${esc(head || modeLabel(v.mode))}</span>
      <span class="sv-badges">${badgesHTML(v)}</span>
      <span class="sv-meta text-xs text-muted">${stamp ? `${esc(t('sv_changed'))}: <span translate="no">${esc(stamp)}</span>` : ''}${s.title && v.formula ? ` · <span class="mono" translate="no">${esc(v.formula)}</span>` : ''}</span>
    </div>
    <div class="sv-actions">
      <button type="button" class="btn btn-outline btn-sm" data-sv-act="open" data-sv-id="${esc(v.id)}">${esc(t('sv_open'))}</button>
      ${menuHTML(s)}
    </div>
    ${versionsHTML(s)}
  </li>`;
}
function render() {
  const fbox = $('sv-filters'), list = $('sv-list');
  if (!fbox || !list) return;
  fbox.innerHTML = series.length ? filtersHTML() : '';
  if (loadFailed) { list.innerHTML = `<p class="home-empty io-error" data-sv-error="1">${esc(t('sv_load_failed'))}</p>`; return; }
  if (!series.length) {
    list.innerHTML = `<p class="home-empty text-muted" data-sv-empty="1">${esc(t('sv_empty'))} <button type="button" class="btn btn-ghost btn-sm" data-sv-new="1">${esc(t('sv_empty_new'))}</button></p>`;
    return;
  }
  const rows = applySaved(series, filters, query(), sort);
  if (!rows.length) { list.innerHTML = `<p class="home-empty text-muted" data-sv-none="1">${esc(t('sv_none'))}</p>`; return; }
  const part = rows.slice(0, shown);
  list.innerHTML = `<p class="text-xs text-muted" data-sv-count="${rows.length}">${esc(fill(t('sv_count'), { n: rows.length }))}</p>
    <ul class="sv-list">${part.map(rowHTML).join('')}</ul>
    ${rows.length > part.length ? `<button type="button" class="btn btn-outline btn-sm sv-more" data-sv-more="1">${esc(fill(t('sv_show_more'), { n: rows.length - part.length }))}</button>` : ''}`;
}
async function refresh() { await reload(); if (active()) render(); }
function show() { shown = PAGE; return refresh(); }

/* ─── Ulash ─── */
function onClick(e) {
  const q = sel => e.target.closest && e.target.closest(sel);
  if (q('[data-saved-cancel]')) { closeDialog(false); return; }
  if (q('#saved-dialog-ok')) { closeDialog(true); return; }
  const sv = q('[data-saved-act="save"]');
  if (sv) { save(sv.dataset.savedScope || 'gum'); return; }
  if (!q('#tab-' + TAB)) return;
  if (q('#sv-btn-import')) { importFile(); return; }
  if (q('[data-sv-new]')) { if (window.App) window.App.newCalculation(); return; }
  if (q('[data-sv-clear]')) { filters = emptySavedFilters(); const s = $('sv-search'); if (s) s.value = ''; shown = PAGE; render(); return; }
  if (q('[data-sv-more]')) { shown += PAGE; render(); return; }
  const b = q('[data-sv-act]');
  if (!b) return;
  const act = b.dataset.svAct, id = b.dataset.svId, sid = b.dataset.svSeries;
  if (act === 'open') open(id);
  else if (act === 'copy') copy(id);
  else if (act === 'export') exportRec(id);
  else if (act === 'rename') rename(sid);
  else if (act === 'delete') remove(sid, b.dataset.svRev ? id : null);
}
function onChange(e) {
  const el = e.target;
  if (!el || !el.closest || !el.closest('#tab-' + TAB)) return;
  if (el.dataset.svFilter) { filters = cleanSavedFilters({ ...filters, [el.dataset.svFilter]: el.value }); shown = PAGE; render(); const again = document.querySelector(`[data-sv-filter="${el.dataset.svFilter}"]`); if (again) again.focus(); }
  else if (el.dataset.svSort) { sort = cleanSort(el.value); render(); const again = document.querySelector('[data-sv-sort]'); if (again) again.focus(); }
}
function bind() {
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onDialogKey, true);
  document.addEventListener('toggle', e => {                       // "Versiyalar" ochiqligi qayta chizishda saqlanadi
    const d = e.target;
    if (d && d.dataset && d.dataset.svVersions) { if (d.open) openVersions.add(d.dataset.svVersions); else openVersions.delete(d.dataset.svVersions); }
  }, true);
  const search = $('sv-search');
  if (search) search.addEventListener('input', () => { shown = PAGE; const f = $('sv-filters'); render(); if (f) search.focus(); });
  document.addEventListener('tabchange', e => { if (e.detail && e.detail.tab === TAB) { window.scrollTo(0, 0); show(); } });
  document.addEventListener('langchange', () => { if (active()) render(); syncNotes(); });
  // "Yangi hisob" (holat tozalandi) yoki boshqa shablon yuklandi — GUM muharriri endi avvalgi ishga bog'liq emas
  let tplKey = null;
  const keyOf = st => (st && st.template ? `${st.template.id}@${st.template.version}` : '');
  if (window.appState) {
    tplKey = keyOf(window.appState.get());
    window.appState.subscribe((changes, st) => {
      const k = keyOf(st);
      if (linkOf('gum') && (changes === null || k !== tplKey)) setLink('gum', null);
      tplKey = k;
    });
  }
  syncNotes();
  if (active()) show();
}

window.UCSaved = Object.freeze({
  TAB, save, open, copy, exportRec, rename, remove, importText, importFile, refresh: show, note,
  list: async () => reload(),
  link: scope => { const l = linkOf(scope); return l ? { ...l } : null; },
  dirty: scope => isDirty({ hasData: hasData(scope), fp: fpOf(scope), link: linkOf(scope) }),
  closeDialog: () => closeDialog(false),
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
