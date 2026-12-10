/* ═══════════════════════════════════════════════════════════════
   FEEDBACK/MODEL.JS — sinovchilardan fikr-mulohaza yig'ish (sof modul: DOM / tarmoq / brauzer xotirasisiz).
   ─────────────────────────────────────────────────────────────
   Egasi qarori (2026-12-10): sayt test rejimida GitHub Pages havolasi orqali tarqatiladi; sinovchi xato yoki
   taklifni oson yubora olishi kerak. YANGI SERVER YO'Q: hech narsa avtomatik yuborilmaydi — foydalanuvchi o'zi
   GitHub Issue sahifasini ochadi (maydonlar oldindan to'ldirilgan), o'z pochta dasturida xat ochadi (mailto:) yoki
   matnni nusxalab Telegram orqali yuboradi.
   Maxfiylik (ISO/IEC 17025 §4.2; CLAUDE.md "Shaxsiy ma'lumotlar"): xabarga FAQAT foydalanuvchining o'z matni va
   (ixtiyoriy) texnik ma'lumot kiradi — dastur versiyasi, dvigatel versiyasi, brauzerning qisqa nomi, bo'lim, til.
   O'lchash ma'lumotlari, hisob, mijoz hisobotlari, to'liq userAgent, URL so'rov qismi — KIRMAYDI.
   Matnda e-pochta / telefon / STIR (JSHSHIR) ga o'xshash qator bo'lsa — yuborish to'xtatiladi (privacyFlags).
═══════════════════════════════════════════════════════════════ */

export const FEEDBACK_REPO = 'oxunjondurdiyev/Noaniqlik';
export const FEEDBACK_TELEGRAM = 'https://t.me/kiberintellekt';   // egasi kanali (2026-12-10)
export const FEEDBACK_EMAIL = 'oxunjon.durdiyev@mail.ru';          // egasi manzili (2026-12-10)
export const MAILTO_MAX = 1800;     // mailto: havolasi — pochta dasturlari uzun URL ni kesadi; loyiha tanlovi

/* Issue shablonlari — .github/ISSUE_TEMPLATE/<template>; maydon ID lari shablondagi `id:` bilan bir xil (test) */
export const FEEDBACK_KINDS = Object.freeze({
  bug: Object.freeze({ template: 'bug.yml', textField: 'description', infoField: 'environment' }),
  suggestion: Object.freeze({ template: 'suggestion.yml', textField: 'description', infoField: 'environment' }),
});

export const TITLE_MAX = 120;
export const TEXT_MAX = 2000;
export const URL_MAX = 7500;          // GitHub URL uzunligi chegarasidan (≈ 8 KB) pastda — loyiha tanlovi

/* Texnik ma'lumot — ruxsat ro'yxati; qiymat faqat xavfsiz belgilardan va qisqa */
export const INFO_KEYS = Object.freeze(['app', 'engine', 'browser', 'section', 'lang', 'viewport']);
const SAFE = /^[A-Za-z0-9 ._()/-]{1,40}$/;

const clip = (s, n) => {
  const v = String(s == null ? '' : s).replace(/\r\n?/g, '\n');
  return v.length > n ? v.slice(0, n - 1) + '…' : v;
};

/** Faqat ruxsat etilgan kalitlar va xavfsiz qiymatlar; qolgani tashlanadi. */
export function cleanInfo(info) {
  const out = {};
  if (!info || typeof info !== 'object' || Array.isArray(info)) return out;
  for (const k of INFO_KEYS) {
    const v = info[k];
    if ((typeof v === 'string' || typeof v === 'number') && SAFE.test(String(v).trim())) out[k] = String(v).trim();
  }
  return out;
}

/** Texnik ma'lumot matni (issue maydoni va nusxa uchun): "app: …" qatorlari. Mashina kalitlari — tarjima qilinmaydi. */
export function infoText(info) {
  const c = cleanInfo(info);
  return INFO_KEYS.filter(k => k in c).map(k => `${k}: ${c[k]}`).join('\n');
}

/* Shaxsiy ma'lumotga o'xshash qatorlar (CLAUDE.md: F.I.Sh., telefon, email, STIR/INN yangi joyga yozilmaydi).
   Evristika — to'liq emas; foydalanuvchiga ogohlantirish ham ko'rsatiladi. */
const PRIVACY_RULES = [
  ['email', /[^\s@<>()]+@[^\s@<>()]+\.[A-Za-z]{2,}/],
  ['phone', /(?:\+\s?\d[\d\s()-]{7,}\d)|(?:\b998[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b)|(?:\(\d{2,3}\)\s?\d{3}[\s-]\d{2}[\s-]\d{2}\b)/],
  ['taxid', /(?:^|[^\d.,])(?:\d{9}|\d{14})(?!\d|[.,]\d)/],
];
export const PRIVACY_CODES = Object.freeze(PRIVACY_RULES.map(([c]) => c));

/** Matndagi shaxsiy ma'lumotga o'xshash qatorlar turlari (bo'sh massiv — topilmadi). */
export function privacyFlags(...texts) {
  const s = texts.map(x => String(x == null ? '' : x)).join('\n');
  return PRIVACY_RULES.filter(([, re]) => re.test(s)).map(([c]) => c);
}

/** Kirishni tozalash: tur, sarlavha, matn, texnik ma'lumot (yoqilgan bo'lsa). */
export function normalize({ kind, title, text, info, includeInfo } = {}) {
  return {
    kind: Object.prototype.hasOwnProperty.call(FEEDBACK_KINDS, kind) ? kind : 'bug',
    title: clip(String(title == null ? '' : title).replace(/\s+/g, ' ').trim(), TITLE_MAX),
    text: clip(String(text == null ? '' : text).trim(), TEXT_MAX),
    info: includeInfo === false ? '' : infoText(info),
  };
}

/** Yuborish mumkinmi: matn bo'sh emas va shaxsiy ma'lumotga o'xshash qator yo'q. */
export function readiness(input) {
  const n = normalize(input);
  const flags = privacyFlags(n.title, n.text);
  return { ok: n.text.length > 0 && flags.length === 0, empty: n.text.length === 0, flags };
}

/** GitHub Issue sahifasi (shablon + oldindan to'ldirilgan maydonlar). URL juda uzun bo'lsa matn qisqartiriladi. */
export function issueUrl(input, repo = FEEDBACK_REPO) {
  const n = normalize(input);
  const k = FEEDBACK_KINDS[n.kind];
  const build = text => {
    const q = new URLSearchParams();
    q.set('template', k.template);
    if (n.title) q.set('title', n.title);
    if (text) q.set(k.textField, text);
    if (n.info) q.set(k.infoField, n.info);
    return `https://github.com/${repo}/issues/new?${q.toString()}`;
  };
  let text = n.text, url = build(text);
  while (url.length > URL_MAX && text.length > 1) {
    text = clip(text, Math.max(1, Math.floor(text.length * 0.8)));
    url = build(text);
  }
  return url;
}

/** Nusxalash (Telegram) uchun oddiy matn; yorliqlar — chaqiruvchining tarjimasi (t). */
export function plainText(input, t) {
  const n = normalize(input);
  const tr = typeof t === 'function' ? t : (x => x);
  const lines = [`[${tr('fb_kind_' + n.kind)}] ${n.title}`.trim(), '', n.text];
  if (n.info) lines.push('', tr('fb_info_label') + ':', n.info);
  return lines.join('\n');
}

/** O'z pochta dasturida xat (mailto:) — mavzu va matn oldindan to'ldirilgan; uzun bo'lsa matn qisqartiriladi. */
export function mailtoUrl(input, t, to = FEEDBACK_EMAIL) {
  const n = normalize(input);
  const tr = typeof t === 'function' ? t : (x => x);
  const subject = `[UncertaintyCalc] [${tr('fb_kind_' + n.kind)}] ${n.title}`.trim();
  const build = text => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainText({ ...input, text }, t))}`;
  let text = n.text, url = build(text);
  while (url.length > MAILTO_MAX && text.length > 1) {
    text = clip(text, Math.max(1, Math.floor(text.length * 0.8)));
    url = build(text);
  }
  return url;
}
