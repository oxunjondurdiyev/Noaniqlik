/* ═══════════════════════════════════════════════════════════════
   VISITS/MODEL.JS — saytga tashrif hisoblagichi (sof modul: DOM / tarmoq / brauzer xotirasisiz).
   ─────────────────────────────────────────────────────────────
   Egasi qarori (2026-12-10): test rejimida tashrif buyuruvchilar soni ochiq ko'rsatiladi (ijtimoiy isbot).
   Saqlash — mavjud Firebase loyihasidagi BITTA hujjat `stats/site`: faqat ikkita butun son —
   `visitors` (noyob: shu brauzerdan birinchi kirish) va `views` (ko'rishlar: har yangi brauzer sessiyasi).
   IP, F.I.Sh., userAgent, sahifa manzili va boshqa hech narsa YOZILMAYDI (CLAUDE.md "Shaxsiy ma'lumotlar").
   Qoida — firestore.rules `match /stats/{docId}`: faqat +1 (tests/security/firestore-rules.test.js).
   Belgilar: localStorage `uc_visit_seen` (sana yo'q, faqat '1'), sessionStorage `uc_visit_session`.
═══════════════════════════════════════════════════════════════ */

export const STATS_COLLECTION = 'stats';
export const STATS_DOC_ID = 'site';
export const FIELDS = Object.freeze(['visitors', 'views']);

/* Faqat jonli sayt sanaladi: lokal ishlab chiqish, testlar (Playwright, jsdom) va nusxalar sonni buzmasin.
   P15 (domen) dan keyin yangi xost shu ro'yxatga qo'shiladi. */
export const COUNT_HOSTS = Object.freeze(['oxunjondurdiyev.github.io']);

/* Kichik son teskari ta'sir qiladi — shu chegaradan kam bo'lsa ko'rsatilmaydi (loyiha tanlovi, egasi o'zgartira oladi). */
export const SHOW_MIN = 50;

export const SEEN_KEY = 'uc_visit_seen';
export const SESSION_KEY = 'uc_visit_session';

/**
 * Nimani +1 qilish kerak.
 * @param {{host?:string, seen?:boolean, session?:boolean, webdriver?:boolean, testMode?:boolean}} ctx
 * @returns {{visitor:boolean, view:boolean}|null} null — hech narsa yozilmaydi
 */
export function countPlan(ctx) {
  const c = ctx || {};
  if (!c.testMode || c.webdriver) return null;
  if (!COUNT_HOSTS.includes(String(c.host || '').toLowerCase())) return null;
  if (c.session) return null;                       // shu sessiyada allaqachon sanalgan (ichki sahifalar sanalmaydi)
  return { visitor: !c.seen, view: true };
}

/** Firestore hujjatini tekshirish: ikkala maydon — manfiy bo'lmagan butun son; aks holda null. */
export function sanitize(data) {
  if (!data || typeof data !== 'object') return null;
  const out = {};
  for (const k of FIELDS) {
    const v = data[k];
    if (!Number.isSafeInteger(v) || v < 0) return null;
    out[k] = v;
  }
  if (out.views < out.visitors) out.views = out.visitors;   // eski / qo'lda kiritilgan hujjat — ko'rish noyobdan kam bo'lmaydi
  return out;
}

export function shouldShow(stats, min = SHOW_MIN) {
  return !!stats && stats.visitors >= min;
}

const LOCALE = { uz: 'uz-Latn-UZ', ru: 'ru-RU', en: 'en-US' };

/** Butun sonni guruhlab yozish: uz, ru — "1 234" (bo'shliq), en — "1,234". */
export function formatCount(n, lang) {
  const v = Math.max(0, Math.trunc(Number(n) || 0));
  if (lang === 'en') return v.toLocaleString(LOCALE.en);
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
