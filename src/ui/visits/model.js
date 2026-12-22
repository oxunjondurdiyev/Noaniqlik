/* ═══════════════════════════════════════════════════════════════
   VISITS/MODEL.JS — saytga tashrif hisoblagichi (sof modul: DOM / tarmoq / brauzer xotirasisiz).
   ─────────────────────────────────────────────────────────────
   Egasi qarori (2026-12-10): test rejimida tashrif buyuruvchilar soni ochiq ko'rsatiladi (ijtimoiy isbot).
   Saqlash — mavjud Firebase loyihasidagi BITTA hujjat `stats/site`: faqat ikkita butun son —
   `visitors` (noyob: shu brauzerdan birinchi kirish) va `views` (ko'rishlar: har yangi brauzer sessiyasi).
   IP, F.I.Sh., userAgent, sahifa manzili va boshqa hech narsa YOZILMAYDI (CLAUDE.md "Shaxsiy ma'lumotlar").
   Qoida — firestore.rules `match /stats/{docId}`: faqat +1 (tests/security/firestore-rules.test.js).
   Tarmoq — Firestore REST v1 (`fetch`, SDK siz), faqat `active()` bo'lganda.
   O'z server (2026-12-21, Firebase → server 1-qadam): `API_HOSTS` dagi xostda son Firestore'dan emas, o'sha saytning
   o'z API sidan (`server/http.js`, `/api/v1/stats/site`) — so'rov faqat o'sha manzilga (CSP connect-src 'self').
   Belgilar: localStorage `uc_visit_seen` (sana yo'q, faqat '1'), sessionStorage `uc_visit_session`.
═══════════════════════════════════════════════════════════════ */

export const STATS_COLLECTION = 'stats';
export const STATS_DOC_ID = 'site';
export const FIELDS = Object.freeze(['visitors', 'views']);

/* Faqat jonli sayt sanaladi: lokal ishlab chiqish, testlar (Playwright, jsdom) va nusxalar sonni buzmasin.
   O'z server (2026-12-16): noaniqlik.ilmstandart.com qo'shildi (deploy/server/README.md). */
export const COUNT_HOSTS = Object.freeze(['oxunjondurdiyev.github.io', 'noaniqlik.ilmstandart.com']);

/* Egasi qarori (2026-12-11): son kichik bo'lsa ham ko'rsatiladi — faqat kamida bitta tashrif bo'lsa (avval 50 edi). */
export const SHOW_MIN = 1;

export const SEEN_KEY = 'uc_visit_seen';
export const SESSION_KEY = 'uc_visit_session';

/** Hisoblagich umuman ishlaydimi (o'qish ham): ochiq test rejimi, jonli xost, avtomat brauzer emas. */
export function active(ctx) {
  const c = ctx || {};
  return !!c.testMode && !c.webdriver && COUNT_HOSTS.includes(String(c.host || '').toLowerCase());
}

/**
 * Nimani +1 qilish kerak.
 * @param {{host?:string, seen?:boolean, session?:boolean, webdriver?:boolean, testMode?:boolean}} ctx
 * @returns {{visitor:boolean, view:boolean}|null} null — hech narsa yozilmaydi
 */
export function countPlan(ctx) {
  if (!active(ctx)) return null;
  if (ctx.session) return null;                       // shu sessiyada allaqachon sanalgan (ichki sahifalar sanalmaydi)
  return { visitor: !ctx.seen, view: true };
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

/* ── O'z server API (server/http.js) — nisbiy manzil, cookie yo'q; tana faqat { visitor: boolean }. */
export const API_HOSTS = Object.freeze(['noaniqlik.ilmstandart.com']);
export const API_STATS = '/api/v1/stats/site';
export const API_HIT = '/api/v1/stats/site/hit';

/** Qaysi saqlash joyi: 'api' (o'z server) yoki 'firestore'. */
export function backend(host) {
  return API_HOSTS.includes(String(host || '').toLowerCase()) ? 'api' : 'firestore';
}

export function apiBody(plan) {
  return { visitor: !!(plan && plan.visitor) };
}

/** API javobidan { visitors, views } — faqat shu ikki kalit; boshqasi bo'lsa ham e'tiborga olinmaydi. */
export function fromApi(json) {
  if (!json || typeof json !== 'object') return null;
  return sanitize({ visitors: json.visitors, views: json.views });
}

/* ── Firestore REST (v1) — SDK siz: WebChannel (Listen kanali, cleardot.gif — CSP img-src) ishlatilmaydi;
   connect-src da firestore.googleapis.com allaqachon bor. Yozish — faqat fieldTransforms.increment (qoida tekshiradi). */
export const REST_ORIGIN = 'https://firestore.googleapis.com';

export function docName(projectId) {
  return `projects/${projectId}/databases/(default)/documents/${STATS_COLLECTION}/${STATS_DOC_ID}`;
}
export function docUrl(projectId) {
  return `${REST_ORIGIN}/v1/${docName(projectId)}`;
}
export function commitUrl(projectId) {
  return `${REST_ORIGIN}/v1/projects/${projectId}/databases/(default)/documents:commit`;
}

/** documents:commit tanasi — bitta transform yozuvi; noyob bo'lmasa visitors +0 (hujjat yaratilganda maydon bo'lsin). */
export function commitBody(projectId, plan) {
  const inc = n => ({ integerValue: String(n) });
  return {
    writes: [{
      transform: {
        document: docName(projectId),
        fieldTransforms: [
          { fieldPath: 'visitors', increment: inc(plan && plan.visitor ? 1 : 0) },
          { fieldPath: 'views', increment: inc(1) },
        ],
      },
    }],
  };
}

/** REST hujjatidan { visitors, views } (integerValue — satr); noto'g'ri bo'lsa null. */
export function fromRest(json) {
  const f = json && json.fields;
  if (!f) return null;
  const num = v => (v && typeof v.integerValue === 'string' && /^\d{1,15}$/.test(v.integerValue) ? Number(v.integerValue) : NaN);
  return sanitize({ visitors: num(f.visitors), views: num(f.views) });
}
