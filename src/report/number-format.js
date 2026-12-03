/* ═══════════════════════════════════════════════════════════════
   NUMBER-FORMAT.JS — o'nlik ajratgich (P22-6a, audit UX-15). Sof modul (DOM yo'q).
   Egasi qarori (2026-12-01): standart ajratgich til bo'yicha — uz, ru: vergul; en: nuqta; laboratoriya sozlamasida
   (`decimalSep`: 'auto' | 'comma' | 'point') o'zgartiriladi.
   FAQAT ko'rsatish qatlami: yaxlitlash (rounding.js) va `resultText` kanonik (nuqta bilan) qoladi; eksport (uc-calc/1 JSON,
   .xlsx, .csv), data-* atributlari, kiritish maydonlari va SVG koordinatalari bu funksiyalardan O'TMAYDI.
   sep === '.' da har bir funksiya kirishni AYNAN qaytaradi (hisobot HTML'i bayt darajasida avvalgidek —
   tests/report/number-format.test.js, tests/report/point-mode.sha256.json).
═══════════════════════════════════════════════════════════════ */

export const DECIMAL_SETTINGS = Object.freeze(['auto', 'comma', 'point']);
export const DEFAULT_DECIMAL_SETTING = 'auto';

/** Sozlama → ajratgich belgisi. 'auto' — til bo'yicha (uz, ru — ','; en va boshqalar — '.'). */
export function resolveSep(setting, lang) {
  if (setting === 'comma') return ',';
  if (setting === 'point') return '.';
  return lang === 'uz' || lang === 'ru' ? ',' : '.';
}

/**
 * '1234.5678' → '1234,5678' (sep === ','). Faqat ikki raqam orasidagi o'nlik nuqta almashadi; ishora ('−', '-'),
 * daraja ('e-5', '·10⁻³'), '±', birlik va boshqa belgilar saqlanadi. Kirish — SON matni (yoki bir nechta son:
 * '0.018 ± 0.021'); erkin matn (band raqami "§7.1.3", versiya "2.15.0") bu funksiyaga berilmaydi.
 */
export function localizeNumber(text, sep) {
  if (sep !== ',') return text;
  return String(text).replace(/(\d)\.(?=\d)/g, '$1,');
}

/** Sonlar ro'yxati ajratgichi: vergul rejimida ';' (aks holda "x̄ = 1,23, u = …" noaniq o'qiladi). */
export function listSep(sep) { return sep === ',' ? ';' : ','; }

/**
 * To'ldirilgan matndagi (lug'at qolipi + mahalliylashtirilgan sonlar) ro'yxat vergullari: vergul rejimida raqamdan keyin
 * kelgan va ortidan bo'sh joy turgan vergul — ro'yxat ajratgichi, u ';' ga almashadi ("n = 5, s = 0,12, G = 2,1" →
 * "n = 5; s = 0,12; G = 2,1"). O'nlik vergul ortidan hech qachon bo'sh joy kelmaydi, shuning uchun unga tegilmaydi.
 */
export function localizeList(text, sep) {
  if (sep !== ',') return text;
  return String(text).replace(/([\d⁰¹²³⁴⁵⁶⁷⁸⁹%∞]),(?=\s)/g, '$1;');
}

/** Butun son (masalan Monte-Karlo sinovlari soni M): nuqta rejimida — avvalgidek brauzer formati; vergul rejimida xonalar
    tor bo'sh joy bilan (vergul mingliklarni ajratmasin — "1,000,000" o'nlik vergul bilan aralashadi). */
export function localizeCount(n, sep) {
  if (sep !== ',') return n.toLocaleString();
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
}
