/* ═══════════════════════════════════════════════════════════════
   RESULTS/MENU.JS — P22-3: "Natija" yorlig'i sarlavhasidagi "Ko'proq" menyusi (DOM qatlami; hisobga ta'sir qilmaydi).
   • Tugma: <button aria-haspopup="menu" aria-expanded>; ro'yxat: role="menu", bandlar: role="menuitem".
     Klaviatura: ↑ / ↓ / Home / End — bandlar orasida, Enter / Space — bandni bosadi, Esc — yopadi va fokusni tugmaga
     qaytaradi, Tab — yopadi; tashqariga bosish yopadi.
   • Eksport / import bandlari — index.html dagi mavjud `data-io-act` tugmalari (src/ui/io/app.js hujjat darajasidagi
     delegatsiya bilan ishlaydi — bu modul ularning bosilishiga aralashmaydi, faqat menyuni yopadi).
   • "Kalibrlash nuqtalari" → Results.openPoints(); "Hisob sozlamalari" → Results.gotoSettings();
     "Hisobot shakli va rekvizitlar" → #rs-report-dialog (mazmuni — src/ui/report/app.js, [data-report-bar]).
   • Natija qadamida yuqori paneldagi "Hisobot" (#btn-print) ko'rsatilmaydi: "Hisobot" ga o'tish — qadamning yagona
     asosiy tugmasi (takror tugma bo'lmasligi uchun; joyi saqlanadi — visibility).
   CSP: inline skript / onclick yo'q. Global: window.UCResultsMenu.
═══════════════════════════════════════════════════════════════ */
(function () {
  const $ = id => document.getElementById(id);
  const btn = () => $('btn-results-more');
  const list = () => $('results-more-menu');
  const items = () => [...list().querySelectorAll('[role="menuitem"]')].filter(el => !el.hidden && !el.disabled);
  const isOpen = () => !!list() && !list().hidden;

  function open(focus) {
    if (!btn() || !list()) return;
    list().hidden = false;
    btn().setAttribute('aria-expanded', 'true');
    const all = items();
    const target = focus === 'last' ? all[all.length - 1] : all[0];
    if (target) target.focus();
  }
  function close(returnFocus) {
    if (!isOpen()) return;
    list().hidden = true;
    btn().setAttribute('aria-expanded', 'false');
    if (returnFocus) btn().focus();
  }
  function move(step) {
    const all = items();
    if (!all.length) return;
    const i = all.indexOf(document.activeElement);
    all[(i + step + all.length) % all.length].focus();
  }

  /* ─── Hisobot shakli va rekvizitlar oynasi ─── */
  let dialogOpener = null;
  const dialog = () => $('rs-report-dialog');
  function openDialog() {
    const d = dialog();
    if (!d) return;
    dialogOpener = btn();
    d.hidden = false;
    const first = d.querySelector('select, button:not([data-rs-dialog-close])') || $('rs-report-dialog-close');
    if (first) first.focus();
  }
  function closeDialog(returnFocus) {
    const d = dialog();
    if (!d || d.hidden) return;
    d.hidden = true;
    const back = dialogOpener;
    dialogOpener = null;
    if (returnFocus && back) back.focus();
  }

  function run(action) {
    const R = window.Results;
    if (action === 'points') { if (R && R.openPoints) R.openPoints(); }
    else if (action === 'settings') { if (R && R.gotoSettings) R.gotoSettings(); }
    else if (action === 'report-form') openDialog();
  }

  function onClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#btn-results-more')) { if (isOpen()) close(false); else open('first'); return; }
    const item = t.closest('#results-more-menu [role="menuitem"]');
    if (item) {
      const action = item.dataset.rsMore;
      close(!action);                              // eksport / import: fokus tugmaga qaytadi; o'z amali bor bandlar fokusni o'zi boshqaradi
      if (action) run(action);
      return;
    }
    if (isOpen()) close(false);                    // tashqariga bosish
    if (t.closest('[data-rs-dialog-close]')) { closeDialog(true); return; }
    // "Rekvizitlar" oynasi (src/ui/report/app.js) ochilganda bu oyna yopiladi — ikki oyna ustma-ust turmaydi
    if (t.closest('#rs-report-dialog [data-report-requisites-open]')) closeDialog(false);
  }
  function onKey(e) {
    const d = dialog();
    if (d && !d.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeDialog(true); }
      else if (e.key === 'Tab') {                  // fokus oyna ichida qoladi
        const f = [...d.querySelectorAll('select,button,input')].filter(el => !el.disabled && !el.hidden);
        if (!f.length) return;
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
      return;
    }
    if (isOpen()) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Home') { e.preventDefault(); const a = items(); if (a[0]) a[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); const a = items(); if (a.length) a[a.length - 1].focus(); }
      else if (e.key === 'Tab') close(false);
      return;
    }
    if (document.activeElement === btn() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); open(e.key === 'ArrowUp' ? 'last' : 'first'); }
  }

  /* Natija qadamida yuqori paneldagi "Hisobot" takrorlanmaydi (joyi saqlanadi) */
  function syncTopbar(tab) {
    const top = $('btn-print');
    if (top) top.classList.toggle('is-step-dup', tab === 'results');
  }

  function init() {
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('tabchange', e => { close(false); closeDialog(false); syncTopbar(e.detail && e.detail.tab); });
    const active = document.querySelector('.tab-panel.active');
    syncTopbar(active ? active.id.replace(/^tab-/, '') : '');
  }
  window.UCResultsMenu = Object.freeze({ open, close, isOpen, openDialog, closeDialog });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
