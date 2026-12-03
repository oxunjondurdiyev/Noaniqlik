/* ═══════════════════════════════════════════════════════════════
   TOUR/APP.JS — P22-6b (UX-16): birinchi kirish yo'riqnomasi — ko'prik (DOM). Model — ./model.js.
   Bitta <dialog id="tour"> (showModal: fokus dialog ichida qoladi, Esc — "O'tkazib yuborish"). Hech narsa hisoblamaydi.
   Avtomatik: foydalanuvchi Bosh sahifaga (dash) birinchi marta kelganda va `uc_tour_v1` yo'q bo'lganda.
   Qayta ko'rsatish: Bosh sahifadagi "Qisqa yo'riqnoma" havolasi (`[data-tour-open]`).
   Matn faqat textContent orqali. Brauzer xotirasi ishlamasa — xato bermaydi; bir seansda bir martadan ko'p chiqmaydi.
═══════════════════════════════════════════════════════════════ */
import { TOUR_STEPS, TOUR_KEY, TOUR_DONE, shouldShowTour, nextStep, prevStep, isFirstStep, isLastStep, stepCounter } from './model.js';

const $ = id => document.getElementById(id);
const t = k => window.i18n.t(k);

let step = 0;
let seen = false;          // shu sahifa seansida ko'rsatilgan (xotira ishlamasa ham qayta chiqmaydi)

function readStored() { try { return window.localStorage.getItem(TOUR_KEY); } catch (_) { return null; } }
function writeDone() { try { window.localStorage.setItem(TOUR_KEY, TOUR_DONE); } catch (_) { /* xotira o'chirilgan — holat `seen` da */ } }

function render() {
  const d = $('tour');
  if (!d) return;
  const s = TOUR_STEPS[step];
  $('tour-title').textContent = t(s.titleKey);
  $('tour-text').textContent = t(s.textKey);
  $('tour-count').textContent = stepCounter(step);
  $('tour-icon').setAttribute('href', '#' + s.icon);
  $('tour-back').hidden = isFirstStep(step);
  $('tour-next').textContent = t(isLastStep(step) ? 'tour_done' : 'tour_next');
  d.dataset.tourStep = s.key;
}

function open() {
  const d = $('tour');
  if (!d || d.open) return;
  step = 0;
  seen = true;
  render();
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  $('tour-title').focus();                 // ochilganda fokus sarlavhada
}

/* "O'tkazib yuborish", "Tugatish" va Esc — bir xil: belgi yoziladi, fokus "Yangi hisob" kartasiga qaytadi */
function finish() {
  const d = $('tour');
  if (!d || !d.open) return;
  writeDone();
  if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  const card = document.querySelector('#dash-screen:not(.hidden) [data-home-new]');
  if (card) card.focus();
}

function maybeOpen(screen) {
  if (shouldShowTour({ screen, stored: readStored(), hash: window.location.hash, seen })) open();
}

const d = $('tour');
if (d) {
  d.addEventListener('cancel', e => { e.preventDefault(); finish(); });          // Esc
  d.addEventListener('click', e => {
    if (e.target.closest('#tour-skip')) { finish(); return; }
    if (e.target.closest('#tour-back')) { step = prevStep(step); render(); $('tour-next').focus(); return; }
    if (e.target.closest('#tour-next')) { if (isLastStep(step)) finish(); else { step = nextStep(step); render(); } }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-tour-open]')) open(); });
  document.addEventListener('screenchange', e => maybeOpen(e.detail && e.detail.screen));
  document.addEventListener('langchange', () => { if (d.open) render(); });
  const dash = $('dash-screen');
  if (dash && !dash.classList.contains('hidden')) maybeOpen('dash');
  window.UCTour = { open, close: finish };
}
