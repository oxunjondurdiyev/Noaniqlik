/* ═══════════════════════════════════════════════════════════════
   REGLINK/APP.JS — B tur qadami → "Ko'proq" → "Regressiyadan olish…" (P27a). Ko'prik: sof model (./model.js) ↔ DOM.
   Saqlangan regressiya hisoblari — UCTemplates.store() (IndexedDB, `calculations`; P26); hisob — window.Calc.evaluate
   (joriy dvigatel). Holatga yozish — appState.set (bitta patch); Firebase'ga hech narsa yozilmaydi. Nusxa, jonli havola emas.
   Bog'lanish uzilishi: parametr qiymati qo'lda o'zgartirilsa (appState obunasi) — `regression` nusxa yozuvi olib tashlanadi
   (manbaning U / k / ν / taqsimoti o'zgartirilsa — src/js/typeB.js::setField, P11 `registry` bilan bir xil qoida).
   Global: window.UCRegLink.
═══════════════════════════════════════════════════════════════ */
import { CALC_STORE } from '../../storage/calculations.js';
import { candidates, snapshotOf, componentOf, applyPatch, brokenLinks, unlink, sharedPairs, parseY0 } from './model.js';
import { reglinkHTML, sourceName } from './view.js';

const $ = id => document.getElementById(id);
const t = k => window.i18n.t(k);
const num = (v, sig) => (window.Calc && window.Calc.fmtSci ? window.Calc.fmtSci(v, sig) : String(v));
const ctx = () => ({ t, esc: window.escHtml, num });
const toast = (m, kind, ms) => { if (window.showToast) window.showToast(m, kind, ms); };

let S = null;        // oyna holati (faqat ochiq paytda)
let opener = null;

async function load() {
  const rt = window.UCTemplates;
  const db = rt && rt.store ? await rt.store() : null;
  if (!db) throw new Error('store_unavailable');
  return candidates(await db.list(CALC_STORE));
}

function compute() {
  S.preview = null; S.error = '';
  const it = S.items.find(x => x.id === S.pick);
  if (!it) return;
  const y0 = parseY0(S.y0Text);
  if (y0 === null) { S.error = 'y0'; return; }
  const r = snapshotOf(it.record, window.Calc.evaluate, { y0 });
  if (r.error) { S.error = r.error; return; }
  S.preview = r.snapshot;
}
function render() {
  const m = $('tpl-modal');
  S.pairs = sharedPairs(window.appState.get());
  // qayta chizishda fokus yo'qolmasin (klaviatura, Esc): avvalgi element (id yoki data-rl bo'yicha), bo'lmasa — "Yopish"
  const act = document.activeElement, body = m.querySelector('.tpl-modal-body');
  const was = act && body.contains(act) ? (act.id ? '#' + act.id : act.dataset.rl ? `[data-rl="${act.dataset.rl}"]` : '') : '';
  const had = m.style.display === 'flex';
  body.innerHTML = reglinkHTML({ ...S, params: window.appState.get('params') || [] }, ctx());
  m.style.display = 'flex';
  if (had) {
    const next = (was && body.querySelector(was + ':not([disabled])')) || body.querySelector('[data-rl="close"]');
    if (next) next.focus();
  }
}
function close() {
  $('tpl-modal').style.display = 'none';
  S = null;
  if (opener && opener.focus) opener.focus();
  opener = null;
}

function add() {
  if (!S || !S.preview || S.error) return;
  const st = window.appState.get();
  if (!(st.params || []).includes(S.param)) return;
  const comp = componentOf(S.preview, S.param, sourceName(S.preview, t));
  linking = true;
  try { window.appState.set(applyPatch(st, S.param, comp, 'tb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6))); } finally { linking = false; }
  S.added = S.param;
  toast(t('rl_added_toast'), 'success', 6000);
  render();
}
function applyCov(n) {
  const p = (S.pairs || [])[n];
  if (!p || p.cov === null) return;
  const st = window.appState.get();
  window.appState.set({ covB: { ...(st.covB || {}), [p.key]: p.cov }, combined: null });
  toast(t('rl_cov_toast'), 'info', 7000);
  render();
}

async function open() {
  opener = document.activeElement;
  const params = window.appState.get('params') || [];
  S = { items: [], pick: '', param: params[0] || '', y0Text: '', preview: null, error: '', pairs: [], added: '', loadFailed: false };
  try { S.items = await load(); } catch (_) { S.loadFailed = true; toast(t('rl_load_failed'), 'error', 6000); }
  if (S.items.length) { S.pick = S.items[0].id; S.y0Text = S.items[0].y0Text; compute(); }
  render();
  const first = $('rl-pick') || $('tpl-modal').querySelector('[data-rl="close"]');
  if (first) first.focus();
}

/* ─── Bog'lanish uzilishi: parametr qiymati qo'lda o'zgartirildi ─── */
let linking = false;
function watch(changes) {
  if (linking || !changes || !('measurements' in changes || 'params' in changes)) return;
  const st = window.appState.get();
  const ids = brokenLinks(st);
  if (!ids.length) return;
  linking = true;
  try { window.appState.set({ typeB: unlink(st.typeB, ids), combined: null }); } finally { linking = false; }
  toast(t('rl_link_broken'), 'info', 6000);
}

function bind() {
  const btn = $('btn-typeb-regression');
  if (btn) btn.addEventListener('click', open);
  if (window.appState && window.appState.subscribe) window.appState.subscribe(watch);
  const m = $('tpl-modal');
  if (!m) return;
  m.addEventListener('click', e => {
    if (!S) return;
    if (e.target === m || e.target.closest('.tpl-modal-close')) { close(); return; }
    const b = e.target.closest('[data-rl]');
    if (!b || b.disabled) return;
    if (b.dataset.rl === 'close') close(); else if (b.dataset.rl === 'add') add(); else if (b.dataset.rl === 'cov') applyCov(Number(b.dataset.n));
  });
  m.addEventListener('change', e => {
    if (!S) return;
    const el = e.target;
    if (el.dataset.rlPick !== undefined) { S.pick = el.value; const it = S.items.find(x => x.id === S.pick); S.y0Text = it ? it.y0Text : ''; S.added = ''; }
    else if (el.dataset.rlParam !== undefined) { S.param = el.value; S.added = ''; }
    else if (el.dataset.rlY0 !== undefined) { S.y0Text = el.value; S.added = ''; }
    else return;
    compute();
    render();
  });
  m.addEventListener('keydown', e => { if (S && e.key === 'Escape') { e.preventDefault(); close(); } });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

window.UCRegLink = Object.freeze({ open, sharedPairs: () => sharedPairs(window.appState.get()) });
