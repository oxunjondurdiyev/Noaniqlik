/* ═══════════════════════════════════════════════════════════════
   TOUR/MODEL.JS — P22-6b (audit 21.11.2026 — UX-16): birinchi kirish yo'riqnomasining sof modeli
   (DOM / brauzer xotirasi yo'q — Node'da test qilinadi). HISOB YO'Q.

   Yo'riqnoma — bitta markaziy dialog (#tour), 4 qadam. Element ustiga qo'yiladigan popover va ekranni yorituvchi
   qatlam ishlatilmaydi. Belgi `uc_tour_v1` (localStorage) — faqat 'done' qiymati (sana yozilmaydi; shaxsiy ma'lumot
   emas; Firebase'ga yozilmaydi). O'qish / yozish — ko'prikda (app.js), try/catch ichida.
═══════════════════════════════════════════════════════════════ */

export const TOUR_KEY = 'uc_tour_v1';
export const TOUR_DONE = 'done';

/* Qadamlar: matn kalitlari — src/js/i18n-shell.js (`tour_*`); `icon` — index.html dagi SVG belgi (sprite) identifikatori. */
export const TOUR_STEPS = Object.freeze([
  Object.freeze({ key: 'home', icon: 'ic-home', titleKey: 'tour_s1_title', textKey: 'tour_s1_text' }),
  Object.freeze({ key: 'model', icon: 'ic-gum', titleKey: 'tour_s2_title', textKey: 'tour_s2_text' }),
  Object.freeze({ key: 'data', icon: 'ic-data', titleKey: 'tour_s3_title', textKey: 'tour_s3_text' }),
  Object.freeze({ key: 'results', icon: 'ic-report', titleKey: 'tour_s4_title', textKey: 'tour_s4_text' }),
]);

/**
 * Yo'riqnoma AVTOMATIK ko'rsatiladimi.
 * @param {object} o
 * @param {string} o.screen  joriy ekran: 'dash' (Bosh sahifa) | 'home' (tanishtiruv sahifasi) | 'app'
 * @param {string|null} [o.stored]  localStorage dagi `uc_tour_v1` qiymati (o'qib bo'lmasa — null)
 * @param {string} [o.hash]  URL hash (`#lab` — Vizual laboratoriyaga to'g'ridan-to'g'ri havola: ko'rsatilmaydi)
 * @param {boolean} [o.seen] shu sahifa seansida allaqachon ko'rsatilgan (xotira ishlamasa ham bir martadan ko'p chiqmaydi)
 * @returns {boolean}
 */
export function shouldShowTour(o) {
  const s = o || {};
  if (s.screen !== 'dash') return false;
  if (String(s.hash || '').replace(/^#/, '') === 'lab') return false;
  if (s.seen) return false;
  return s.stored !== TOUR_DONE;
}

const last = steps => Math.max(0, (steps || TOUR_STEPS).length - 1);
const clamp = (i, steps) => Math.min(last(steps), Math.max(0, Number.isInteger(i) ? i : 0));

/** Keyingi qadam indeksi (oxirgi qadamda o'zgarmaydi — "Tugatish" ni ko'prik bajaradi). */
export const nextStep = (i, steps) => clamp(clamp(i, steps) + 1, steps);
/** Oldingi qadam indeksi (birinchi qadamda o'zgarmaydi). */
export const prevStep = (i, steps) => clamp(clamp(i, steps) - 1, steps);
export const isFirstStep = (i, steps) => clamp(i, steps) === 0;
export const isLastStep = (i, steps) => clamp(i, steps) === last(steps);
/** Qadam hisoblagichi matni: "1 / 4" (sonlar qadamlar ro'yxatidan — qo'lda yozilmaydi). */
export const stepCounter = (i, steps) => `${clamp(i, steps) + 1} / ${(steps || TOUR_STEPS).length}`;
