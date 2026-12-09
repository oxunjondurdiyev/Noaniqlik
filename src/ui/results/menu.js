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
   • P22-4: xuddi shu mexanizm boshqa `[data-more-menu]` konteynerlari uchun ham (masalan, "B tur" sarlavhasi — `typeb`):
     tugma `.more-btn`, ro'yxat `.more-list[role="menu"]`; bir vaqtda faqat bitta menyu ochiq. Natija menyusining
     identifikatorlari va API si (window.UCResultsMenu) o'zgarmagan; yangi menyu komponenti yozilmagan.
   CSP: inline skript / onclick yo'q. Global: window.UCResultsMenu.
═══════════════════════════════════════════════════════════════ */
(function () {
  const $ = id => document.getElementById(id);
  /* Joriy (ochiq yoki oxirgi bosilgan) menyu konteyneri; standart — natija menyusi */
  let cur = null;
  const resultsBox = () => { const b = $('btn-results-more'); return b && b.closest('[data-more-menu]'); };
  const box = () => cur || resultsBox();
  const btnOf = m => m && m.querySelector('.more-btn');
  const listOf = m => m && m.querySelector('.more-list');
  const btn = () => btnOf(box());
  const list = () => listOf(box());
  const items = () => [...list().querySelectorAll('[role="menuitem"]')].filter(el => !el.hidden && !el.disabled);
  const isOpen = () => !!list() && !list().hidden;

  function open(focus, menu) {
    if (menu && menu !== box()) close(false);
    if (menu) cur = menu; else if (!isOpen()) cur = resultsBox();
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
    dialogOpener = $('btn-results-more');
    // P22-9: ilova belgisining mavjudligi joriy hisob turiga bog'liq (ko'p chiqishli — disabled) — ochilganda yangilanadi
    if (window.UCReport && typeof window.UCReport.renderBar === 'function') window.UCReport.renderBar();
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
    const mb = t.closest('[data-more-menu] .more-btn');
    if (mb) { const m = mb.closest('[data-more-menu]'); if (isOpen() && m === box()) close(false); else open('first', m); return; }
    const item = t.closest('[data-more-menu] .more-list [role="menuitem"]');
    if (item) {
      const action = item.dataset.rsMore;
      const own = action || item.dataset.moreOwnFocus;   // o'z amali fokusni o'zi boshqaradi
      close(!own);                                 // eksport / import: fokus tugmaga qaytadi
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
    const ab = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-more-menu] .more-btn');
    if (ab && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); open(e.key === 'ArrowUp' ? 'last' : 'first', ab.closest('[data-more-menu]')); }
  }

  /* Natija qadamida yuqori paneldagi "Hisobot" takrorlanmaydi (joyi saqlanadi); P25 U-04: Hisobot qadamida ham
     (u yerda asosiy tugma — pastki panel "Chop etish"); boshqa qadamlarda — ikkinchi darajali uslub (index.html). */
  function syncTopbar(tab) {
    const top = $('btn-print');
    if (top) top.classList.toggle('is-step-dup', tab === 'results' || tab === 'report');
  }

  function init() {
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('tabchange', e => { close(false); closeDialog(false); syncTopbar(e.detail && e.detail.tab); });
    const active = document.querySelector('.tab-panel.active');
    syncTopbar(active ? active.id.replace(/^tab-/, '') : '');
  }
  /* Natija menyusi API si (P22-3) — avvalgidek faqat natija menyusiga tegishli */
  const resOpen = focus => open(focus, resultsBox());
  const resIsOpen = () => { const m = resultsBox(); return !!m && !listOf(m).hidden; };
  const resClose = rf => { if (resIsOpen()) { cur = resultsBox(); close(rf); } };
  window.UCResultsMenu = Object.freeze({ open: resOpen, close: resClose, isOpen: resIsOpen, openDialog, closeDialog });
  /* P22-4: umumiy "Ko'proq" menyusi (har qanday [data-more-menu] konteyneri) */
  window.UCMoreMenu = Object.freeze({ open: (menu, focus) => open(focus || 'first', menu), close, isOpen });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
