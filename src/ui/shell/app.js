/* ═══════════════════════════════════════════════════════════════
   SHELL/APP.JS — P16 (Interfeys 2.0): ilova qobig'ining DOM ulanishi.
   Chap menyu, stepper, joylashuv yo'li, profil menyusi, pastki navigatsiya, asosiy amal tugmasi, buyruq qidiruvi
   (Ctrl+K). Yangi holat mashinasi yo'q: hamma o'tishlar mavjud `window.switchTab` va modullar API'si orqali;
   holat `tabchange` hodisasi (src/js/app.js) va appState dan o'qiladi. Matnlar faqat i18n + textContent.
   CSP: inline skript / uslub atributi yo'q (ko'rinish — sinflar va `hidden`).
═══════════════════════════════════════════════════════════════ */
import { NAV, STEPS, WORKFLOW_TABS, activeNav, activeStep, stepStates, search, moveIndex, sectionLabelKey, labTabFor, commandItems, calcInfoRows } from './model.js';

const $ = id => document.getElementById(id);
const t = k => (window.i18n ? window.i18n.t(k) : k);
const state = () => (window.appState ? window.appState.get() : {});

let tab = 'model';       // joriy yorliq (1-qadam)
let labTab = 'standards';
let lastNav = 'gum';
let lastStep = 'model';

/* ─── O'tishlar ─── */
function reveal(selector) {
  if (!selector) return;
  const panel = document.querySelector('.tab-panel.active');
  const el = panel && panel.querySelector(selector);
  if (!el) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (el.scrollIntoView) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
/* P22-2: amal bandlari — yorliq almashtirmaydi, mavjud ishlovchilarni chaqiradi */
function focusEl(el) {
  if (!el) return;
  if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (el.scrollIntoView) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  if (el.focus) el.focus({ preventScroll: true });
}
function newCalc() {
  if (!window.App) return;
  // kiritilgan ma'lumot bor hisob jimgina o'chirilmaydi — avvalgi "Yangi seans" tasdig'i bilan
  const busy = window.UCFlow && window.UCFlow.hasSession(state());
  if (busy && $('confirm-new')) { openConfirm(); return; }
  window.App.newCalculation();
}
/* Tasdiq dialogi (egasi qarori 2026-11-27): brauzer confirm() emas; fokus standart holatda "Bekor qilish" da (xavfsiz tanlov),
   Esc va fon bosilishi — bekor qilish; Tab ikki tugma orasida aylanadi; yopilgach fokus ochgan elementga qaytadi. */
let confirmOpener = null;
function openConfirm() {
  const box = $('confirm-new');
  if (!box.hidden) return;
  confirmOpener = document.activeElement;
  setProfile(false);
  box.hidden = false;
  $('confirm-new-cancel').focus();
}
function closeConfirm(accept) {
  const box = $('confirm-new');
  if (!box || box.hidden) return;
  box.hidden = true;
  const back = confirmOpener;
  confirmOpener = null;
  if (accept) { window.App.newCalculation(); return; }
  if (back && back !== document.body && back.focus && back.isConnected) back.focus();
}
function openSettings(then) {
  const b = document.querySelector('[data-open-lab]');
  const p = window.UCTemplates && window.UCTemplates.openLab ? window.UCTemplates.openLab() : (b ? (b.click(), null) : null);
  if (then) Promise.resolve(p).then(() => setTimeout(then, 0));
}
function runAction(action) {
  if (action === 'home') { if (window.App) window.App.showScreen('dash'); }
  else if (action === 'new') newCalc();
  else if (action === 'templates') go('templates');          // moslik: P22-5 dan katalog — yorliq (`#tab-templates`)
  else if (action === 'saved') go('saved');                  // moslik: P26 dan "Saqlangan hisoblar" — yorliq (`#tab-saved`)
  else if (action === 'settings') openSettings();
  else if (action === 'valreport') openSettings(() => focusEl(document.querySelector('[data-program-validation]')));
  else if (action === 'manual') { const a = $('nav-manual'); if (a && !a.hidden) window.location.href = a.getAttribute('href'); }
}
function go(navKey) {
  const item = NAV.find(n => n.key === navKey);
  if (!item) return;
  if (item.action) { runAction(item.action); return; }
  lastNav = item.key;
  if (item.lab) { labTab = labTabFor(item, labTab); if (window.UCLab) window.UCLab.setTab(labTab); }
  window.switchTab(item.tab);
  reveal(item.focus);
}
function goStep(stepKey) {
  const step = STEPS.find(s => s.key === stepKey);
  if (!step) return;
  lastStep = step.key;
  lastNav = 'gum';
  window.switchTab(step.tab);
  reveal(step.focus);
}

/* ─── Chizish ─── */
function renderNav() {
  const cur = activeNav(tab, labTab, lastNav);
  document.querySelectorAll('[data-nav]').forEach(b => {
    const on = b.dataset.nav === cur;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    // P20 (UX-09): faol band menyuning ichki scroll qutisida ko'rinmay qolmasin (faqat quti suriladi, sahifa emas)
    const box = on && b.closest ? b.closest('.nav-scroll') : null;
    if (box && box.scrollHeight > box.clientHeight) {
      const br = b.getBoundingClientRect(), cr = box.getBoundingClientRect();
      if (br.top < cr.top) box.scrollTop -= cr.top - br.top + 8;
      else if (br.bottom > cr.bottom) box.scrollTop += br.bottom - cr.bottom + 8;
    }
  });
  document.querySelectorAll('[data-bnav]').forEach(b => {
    const on = b.dataset.bnav === tab || (b.dataset.bnav === 'data' && (tab === 'typeb' || tab === 'model')) || (b.dataset.bnav === 'results' && tab === 'report');
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  const sec = $('crumb-section');
  const key = sectionLabelKey(tab, labTab);
  if (sec) sec.textContent = key ? t(key) : '';
}
/* ─── P22-6a: "Hisob haqida" oynasi (ⓘ) ───────────────────────────────
   Yuqori paneldagi hisob ID (#crumb-calc) olib tashlandi; texnik tafsilotlar faqat shu oynada. Mavjud dialog uslubi
   (#confirm-new kabi): fokus "Yopish" da, Esc va fon bosilishi yopadi, Tab oynadan chiqmaydi, yopilgach fokus ochgan
   elementga qaytadi. Matn — faqat textContent. */
let infoOpener = null;
function validationText() {
  const st = state(), T = window.UCTemplates;
  if (!st.template || !st.template.id || !T || !T.validationOf) return '';
  const v = T.validationOf(st.template);
  if (!v) return '';
  if (v.status !== 'verified') return t('tplv_unverified') + (v.reason && v.reason !== 'no_record' ? ` (${t('tplv_why_' + v.reason)})` : '');
  const d = v.relDiff * 100, dText = d === 0 ? '0' : d >= 0.001 ? String(Number(d.toPrecision(2))) : d.toExponential(1);
  const num = window.UCDecimal ? window.UCDecimal.number(dText) : dText;
  return t('tplv_verified').replace('{source}', v.source).replace('{clause}', v.clause).replace('{d}', num);
}
function renderInfo(build) {
  const dl = $('calc-info-list');
  if (!dl) return;
  const rows = calcInfoRows(state(), { engineVersion: window.Calc ? window.Calc.ENGINE_VERSION : '', build: build || '', validationText: validationText() });
  dl.textContent = '';
  for (const r of rows) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = t(r.labelKey);
    dd.textContent = r.value !== undefined ? r.value + (r.version ? ` · ${t('sh_ci_version').replace('{v}', r.version)}` : '') : t(r.valueKey);
    dd.dataset.calcInfo = r.key;
    if (r.mono && r.value !== undefined) dd.classList.add('mono');
    dl.append(dt, dd);
  }
}
function openInfo() {
  const box = $('calc-info');
  if (!box || !box.hidden) return;
  infoOpener = document.activeElement;
  setProfile(false);
  renderInfo('');
  box.hidden = false;
  $('calc-info-close').focus();
  if (window.UCBuild) window.UCBuild.info().then(b => { if (!box.hidden && b && b.shortSha) renderInfo(b.shortSha); }).catch(() => {});
}
function closeInfo() {
  const box = $('calc-info');
  if (!box || box.hidden) return;
  box.hidden = true;
  const back = infoOpener;
  infoOpener = null;
  if (back && back !== document.body && back.focus && back.isConnected) back.focus();
}
function renderStepper() {
  const box = $('stepper');
  if (!box) return;
  const cur = activeStep(tab, lastStep);
  box.hidden = !WORKFLOW_TABS.includes(tab);
  const states = stepStates(state(), cur);
  box.querySelectorAll('[data-step]').forEach(b => {
    const s = states.find(x => x.key === b.dataset.step);
    b.classList.toggle('done', s.done);
    b.classList.toggle('current', s.current);
    if (s.current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    const mark = b.querySelector('.step-mark');
    if (mark) mark.dataset.state = s.done ? 'done' : s.current ? 'current' : 'todo';
    b.title = s.done ? t('sh_step_done') : s.current ? t('sh_step_current') : '';
    if (s.current && b.scrollIntoView && box.scrollWidth > box.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
}
/** Bosh barmoq zonasidagi asosiy amal: joriy qadamning yagona asosiy tugmasini (`[data-primary]`, pastki panelda) bosadi —
    mantiq va yozuv takrorlanmaydi (P22-1: har qadamda bitta asosiy tugma). */
function primary() {
  const panel = document.querySelector('.tab-panel.active');
  return panel && WORKFLOW_TABS.includes(tab) ? panel.querySelector('.panel-footer [data-primary]') : null;
}
function renderFab() {
  const fab = $('fab-primary');
  if (!fab) return;
  const btn = primary();
  fab.hidden = !btn;
  if (btn) $('fab-label').textContent = btn.textContent.replace(/\s*→\s*$/, '').trim();
}
function renderBuild() {
  const el = $('nav-build');
  if (!el) return;
  const v = window.Calc ? window.Calc.ENGINE_VERSION : '';
  const fill = (key, b) => t(key).replace('{v}', v).replace('{b}', b || '');
  el.textContent = fill('sh_build_local');
  if (window.UCBuild) window.UCBuild.info().then(b => { if (b && b.shortSha) el.textContent = fill('sh_build', b.shortSha); }).catch(() => {});
}
/* P22-2: "Qo'llanma" — manual/<til>.html faqat yig'ilgan saytda bor (scripts/build-site.js::MANUAL). Fayl bo'lmasa
   (branch'dan, build qadamisiz chiqqan sayt) band yashirin qoladi. So'rov (HEAD) faqat o'z manzilimizga ('self'), keshsiz. */
let manualSeq = 0;
function renderManual() {
  const a = $('nav-manual');
  if (!a) return;
  const lang = window.i18n && ['uz', 'ru', 'en'].includes(window.i18n.lang) ? window.i18n.lang : 'en';
  const href = 'manual/' + lang + '.html';
  const seq = ++manualSeq;
  a.setAttribute('href', href);
  // Bosh sahifadagi "Video darslar va metodichka" havolasi (qollanma/<til>.html) — qo'llanma bilan bir xil build'da yaratiladi
  const g = $('home-guide');
  if (g) g.setAttribute('href', 'qollanma/' + lang + '.html');
  const show = v => { a.hidden = !v; if (g) g.hidden = !v; };
  if (typeof window.fetch !== 'function' || !window.UCBuild) { show(false); return; }
  // Avval build.json (window.UCBuild — mavjud so'rov): build'siz saytda qo'llanma yo'q — ortiqcha so'rov (va konsoldagi 404) yo'q.
  window.UCBuild.info()
    .then(b => (b && b.shortSha ? window.fetch(href, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' }) : null))
    .then(r => { if (seq === manualSeq) show(r && r.ok); })
    .catch(() => { if (seq === manualSeq) show(false); });
}
function renderAll() { renderNav(); renderStepper(); renderFab(); }

/* ─── Profil menyusi ─── */
function setProfile(open) {
  const menu = $('profile-menu'), btn = $('btn-profile');
  if (!menu || !btn) return;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  if (open) { const first = menu.querySelector('a:not([hidden]), button:not([hidden])'); if (first) first.focus(); }
}

/* ─── Buyruq qidiruvi ─── */
let items = [];        // { id, kind, label, hint, run }
let shown = [];
let index = 0;
let opener = null;

function click(id) { const el = $(id); if (el) el.click(); }
function baseItems() {
  // P22-2: eski nomlar ham topiladi; usul bandlari usul tanlovi orqali ochiladi (src/ui/method/app.js)
  const methods = window.UCMethod ? window.UCMethod.METHODS : [];
  const sec = commandItems(t, methods).map(it => ({ ...it, run: () => runTarget(it.target) }));
  const steps = STEPS.map(s => ({ id: 'step:' + s.key, kind: 'section', label: t('sh_n_gum') + ' — ' + t(s.labelKey), run: () => goStep(s.key) }));
  const act = [
    ['sh_a_calc_c', () => { goStep('typeb'); click('btn-calc-combined'); }],
    ['btn_report', () => goStep('report')],
    ['sh_a_templates', () => go('templates')],
    ['sh_a_labsettings', () => { const b = document.querySelector('[data-open-lab]'); if (b) b.click(); }],
    ['sh_a_data', () => window.UCTemplates && window.UCTemplates.openData()],
    ['sh_a_theme', () => click('btn-theme')],
    ['btn_new', () => click('btn-reset')],
  ].map(([key, run]) => ({ id: 'act:' + key, kind: 'action', label: t(key), run }));
  return [...sec, ...steps, ...act];
}
function runTarget(target) {
  if (target.action) { runAction(target.action); return; }
  if (target.method) {
    // shablonda usul qulflangan (choose → false): eski kalit bo'lsa — avvalgidek o'sha yorliq ochiladi
    const ok = window.UCMethod && window.UCMethod.choose(target.method);
    if (ok && target.nav === 'mc' && state().combined) go('mc');
    else if (!ok && target.nav) go(target.nav);
    return;
  }
  go(target.nav);
}
function titleOf(title) {
  if (title && typeof title === 'object') { const lang = window.i18n ? window.i18n.lang : 'en'; return title[lang] || title.en || title.uz || Object.values(title)[0] || ''; }
  return String(title || '');
}
async function loadTemplates() {
  if (!window.UCTemplates || !window.UCTemplates.list) return;
  try {
    const list = await window.UCTemplates.list();
    const tpl = list.map(x => ({ id: 'tpl:' + x.key, kind: 'template', label: titleOf(x.title), hint: [x.id, x.standard, x.status].filter(Boolean).join(' · '), run: () => window.UCTemplates.use(x.key) }));
    items = [...items.filter(i => i.kind !== 'template'), ...tpl];
    if (!$('cmdk').hidden) renderList();
  } catch (_) { /* katalog yuklanmadi — bo'lim va amallar bilan ishlaydi */ }
}
function renderList() {
  const list = $('cmdk-list'), input = $('cmdk-input');
  shown = search(items, input.value);
  index = Math.min(index, Math.max(0, shown.length - 1));
  list.textContent = '';
  shown.forEach((it, i) => {
    const li = document.createElement('li');
    li.className = 'cmdk-item' + (i === index ? ' active' : '');
    li.id = 'cmdk-opt-' + i;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(i === index));
    li.dataset.index = String(i);
    const kind = document.createElement('span');
    kind.className = 'cmdk-kind cmdk-kind-' + it.kind;
    kind.textContent = t('sh_k_' + it.kind);
    const label = document.createElement('span');
    label.className = 'cmdk-label';
    label.textContent = it.label;
    li.append(kind, label);
    if (it.hint) { const hint = document.createElement('span'); hint.className = 'cmdk-hint mono'; hint.textContent = it.hint; li.append(hint); }
    list.append(li);
  });
  $('cmdk-empty').hidden = shown.length > 0;
  if (shown.length) input.setAttribute('aria-activedescendant', 'cmdk-opt-' + index); else input.removeAttribute('aria-activedescendant');
  const active = list.querySelector('.active');
  if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
}
function openCmdk() {
  const box = $('cmdk');
  if (!box || !box.hidden) return;
  opener = document.activeElement;
  items = baseItems();
  index = 0;
  box.hidden = false;
  const input = $('cmdk-input');
  input.value = '';
  renderList();
  input.focus();
  loadTemplates();
}
function closeCmdk() {
  const box = $('cmdk');
  if (!box || box.hidden) return;
  box.hidden = true;
  // fokus ochgan elementga qaytadi; klaviatura (Ctrl+K) bilan ochilgan bo'lsa — qidiruv tugmasiga
  const back = opener && opener !== document.body && opener.focus ? opener : $('btn-cmdk');
  if (back) back.focus();
  opener = null;
}
function runItem(i) {
  const it = shown[i];
  if (!it) return;
  closeCmdk();
  it.run();
}

/* ─── Ulash ─── */
function bind() {
  if (!$('app')) return;
  document.addEventListener('tabchange', e => { tab = e.detail.tab; renderAll(); if (tab === 'vizlab') openVizlab(); syncHash(); });
  window.addEventListener('hashchange', fromHash);
  document.addEventListener('langchange', () => { setTimeout(renderAll, 0); renderBuild(); renderManual(); const ci = $('calc-info'); if (ci && !ci.hidden) renderInfo(''); });        // FAB yozuvi tarjima qo'llangach o'qiladi
  if (window.appState) window.appState.subscribe(() => { renderStepper(); });

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { go(nav.dataset.nav); return; }
    const own = e.target.closest('[data-nav-action="new"], [data-nav-action="saved"]');          // qolgan amallar — o'z ishlovchilarida
    if (own) { runAction(own.dataset.navAction); return; }
    const step = e.target.closest('[data-step]');
    if (step) { goStep(step.dataset.step); return; }
    const lb = e.target.closest('[data-lb-tab]');
    if (lb) { labTab = lb.dataset.lbTab; lastNav = 'lab-' + labTab; renderNav(); }
    const b = e.target.closest('[data-bnav]');
    if (b) {
      if (b.dataset.bnav === 'profile') { setProfile($('profile-menu').hidden); return; }
      if (b.dataset.bnav === 'lab') go(activeNav('lab', labTab, 'lab-' + labTab)); else goStep(b.dataset.bnav === 'data' ? 'data' : 'results');
      return;
    }
    if (e.target.closest('#btn-profile')) { setProfile($('profile-menu').hidden); return; }
    if (!e.target.closest('#profile-menu')) setProfile(false); else if (e.target.closest('.menu-item')) setProfile(false);
    if (e.target.closest('#btn-calc-info')) { openInfo(); return; }
    if (e.target.closest('[data-calc-info-close]')) { closeInfo(); return; }
    if (e.target.closest('[data-confirm-cancel]')) { closeConfirm(false); return; }
    if (e.target.closest('#confirm-new-ok')) { closeConfirm(true); return; }
    if (e.target.closest('[data-cmdk-close]')) closeCmdk();
    const opt = e.target.closest('.cmdk-item');
    if (opt) runItem(Number(opt.dataset.index));
  });
  const trigger = $('btn-cmdk');
  if (trigger) trigger.addEventListener('click', openCmdk);
  const fab = $('fab-primary');
  if (fab) fab.addEventListener('click', () => { const btn = primary(); if (btn) btn.click(); });

  document.addEventListener('keydown', e => {
    const ci = $('calc-info');
    if (ci && !ci.hidden) {          // modal: Esc — yopish; Tab — yagona tugmada qoladi; boshqa tezkor tugmalar ishlamaydi
      if (e.key === 'Escape') { e.preventDefault(); closeInfo(); }
      else if (e.key === 'Tab') { e.preventDefault(); $('calc-info-close').focus(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) e.preventDefault();
      return;
    }
    const cn = $('confirm-new');
    if (cn && !cn.hidden) {          // modal: Esc — bekor qilish; Tab — ikki tugma orasida; boshqa tezkor tugmalar ishlamaydi
      if (e.key === 'Escape') { e.preventDefault(); closeConfirm(false); }
      else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === $('confirm-new-cancel') ? $('confirm-new-ok') : $('confirm-new-cancel')).focus(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) e.preventDefault();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      if ($('app').classList.contains('hidden')) return;
      e.preventDefault();
      if ($('cmdk').hidden) openCmdk(); else closeCmdk();
      return;
    }
    if (e.key === 'Escape') { if (!$('cmdk').hidden) { e.preventDefault(); closeCmdk(); } else if (!$('profile-menu').hidden) { setProfile(false); $('btn-profile').focus(); } }
  });
  const input = $('cmdk-input');
  if (input) {
    input.addEventListener('input', () => { index = 0; renderList(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); index = moveIndex(index, e.key === 'ArrowDown' ? 1 : -1, shown.length); renderList(); }
      else if (e.key === 'Home') { e.preventDefault(); index = 0; renderList(); }
      else if (e.key === 'End') { e.preventDefault(); index = Math.max(0, shown.length - 1); renderList(); }
      else if (e.key === 'Enter') { e.preventDefault(); runItem(index); }
      else if (e.key === 'Tab') { e.preventDefault(); }          // dialog ichida fokus kiritish maydonida qoladi
    });
  }
  renderAll();
  renderBuild();
  renderManual();
  setTimeout(fromHash, 0);          // app.js (bootstrap) dan keyin
}

/* `#lab` — Vizual laboratoriyani to'g'ridan-to'g'ri ochadigan havola (egasi qarori 2026-11-20). Hisob boshlanmagan bo'lsa ham
   ochiladi (o'quv modeli bilan); sinov hisoblagichiga ta'sir qilmaydi. Yorliq almashganda manzil satri mos yangilanadi. */
const LAB_HASH = '#lab';
function fromHash() {
  if (window.location.hash !== LAB_HASH || tab === 'vizlab') return;
  if ($('app').classList.contains('hidden') && window.App) window.App.showScreen('app');
  go('learn');
}
function syncHash() {
  const on = window.location.hash === LAB_HASH;
  if (tab === 'vizlab' && !on) window.history.replaceState(null, '', LAB_HASH);
  else if (tab !== 'vizlab' && on) window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

/* Vizual laboratoriya — birinchi ochilganda yuklanadi (asosiy sahifa yukini oshirmaydi) */
let vizlab = null;
function openVizlab() {
  const root = $('vizlab-root');
  if (!root) return;
  if (!vizlab) vizlab = import('../vizlab/app.js').then(m => m.mount(root)).catch(() => { vizlab = null; });
}

window.UCShell = Object.freeze({ go, goStep, runAction, openSearch: openCmdk, closeSearch: closeCmdk });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
