/* ═══════════════════════════════════════════════════════════════
   PAYLOAD.JS — AI yordamchiga (P14) yuboriladigan ma'lumotni yig'ish. SOF modul: DOM, window, localStorage,
   tarmoq (fetch) va boshqa modullarga bog'liq emas; brauzerda ham, Node'da ham ishlaydi.
   Loyiha siyosati (egasi qarori B, 2026-11-19; docs/AI_DESIGN.md §4): tashqariga faqat TUZILMA ketadi —
   RUXSAT RO'YXATI (allowlist) bo'yicha. Bu yerda ikki qatlam bor:
     1) quruvchilar (build*Payload) — hisob holatidan faqat ruxsat etilgan maydonlarni OLADI (qolgani ko'chirilmaydi);
     2) qo'riqchi (assertAllowed) — tayyor payload ni SHAKL bo'yicha qayta tekshiradi: noma'lum kalit, SON tipidagi
        har qanday qiymat, chegaradan uzun matn yoki shaxsiy ma'lumotga o'xshash matn bo'lsa — xato.
   Payload da son tipidagi qiymat UMUMAN bo'lmaydi (o'lchov qiymati, natija, yarim kenglik, hissa, P, k, ν …):
   shakl tavsifida "number" turi yo'q. Model formulasi matni (undagi konstantalar bilan) — ruxsat etilgan.
   AI hech narsa hisoblamaydi va natijani o'zgartirmaydi (docs/AI_DESIGN.md §2) — bu modul dvigatelni chaqirmaydi.
   ISO/IEC 42001 (unverified — hujjat repoda yo'q): ma'lumotni minimallashtirish tamoyili.
   P22-7 (egasi tasdiqlagan toraytirish, 2026-11-30): AI qamrovi faqat a) va b). Avvalgi c) tushuntirish va d) manba
   taklifi — AI'siz, deterministik (src/ui/explain/, src/ui/sources/): ularning shakllari va quruvchilari bu yerdan
   OLIB TASHLANGAN, ya'ni hisob holati (model, manbalar, topilmalar) endi tashqariga UMUMAN yuborilmaydi.
═══════════════════════════════════════════════════════════════ */

export const AI_PAYLOAD_FORMAT = 'uc-ai-payload/1';

/** AI funksiyalari (docs/AI_DESIGN.md §3): a) shablon qoralamasi, b) sertifikatdan reestr yozuvi. Boshqa funksiya YO'Q (P22-7). */
export const AI_FUNCTIONS = Object.freeze(['template_draft', 'certificate_extract']);

/** Foydalanuvchi hujjati (metodika / sertifikat matni yoki rasmi) faqat shu funksiyalarda, alohida tasdiq bilan */
export const DOCUMENT_FUNCTIONS = Object.freeze(['template_draft', 'certificate_extract']);

export const AI_LANGS = Object.freeze(['uz', 'ru', 'en']);

/** Chegaralar — yagona joy. */
export const AI_LIMITS = Object.freeze({
  code: 64,
  documentChars: 400000,          // hujjat matni (belgilar)
  imageBase64: 8000000,           // rasm / PDF (base64 belgilar, ≈ 6 MB)
});

export const AI_IMAGE_TYPES = Object.freeze(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);

/* ─── Shaxsiy ma'lumot / sirga o'xshash matnni aniqlash ─────────────────────────────────────────
   Tuzilma maydonlarida (formula, nom, birlik) topilsa — payload RAD ETILADI.
   Hujjat matnida topilsa — faqat OGOHLANTIRISH (foydalanuvchi o'zi olib tashlaydi yoki tasdiqlaydi). */
const SENSITIVE = [
  ['api_key', /sk-ant-[A-Za-z0-9_-]{8,}/g],
  ['email', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
  ['phone', /(?:\+|\b00)\d[\d\s().-]{8,}\d/g],
  ['tax_id', /\b(?:STIR|INN|ИНН|СТИР)\b\s*[:№#]?\s*\d{9,14}/gi],
];

/** @returns {{category:string, count:number}[]} */
export function findSensitive(text) {
  const out = [];
  const s = typeof text === 'string' ? text : '';
  for (const [category, re] of SENSITIVE) {
    const m = s.match(re);
    if (m && m.length) out.push({ category, count: m.length });
  }
  return out;
}

class PayloadError extends Error {
  constructor(code, path) { super(path ? `${code}: ${path}` : code); this.code = code; this.path = path || ''; }
}
const fail = (code, path) => { throw new PayloadError(code, path); };

/* ─── Shakl tavsifi (allowlist). "number" turi YO'Q — ataylab. ─────────────────────────────────── */
const CODE_RE = /^[A-Za-z0-9_./:-]+$/;
const B64_RE = /^[A-Za-z0-9+/]*={0,2}$/;

const S = {
  code: { t: 'string', max: AI_LIMITS.code, re: CODE_RE },
  en: values => ({ t: 'string', enum: values }),
  obj: (keys, required = []) => ({ t: 'object', keys, required }),
};

const DOCUMENT_SHAPE = S.obj({
  kind: S.en(['text', 'image']),
  text: { t: 'string', max: AI_LIMITS.documentChars },
  mediaType: S.en(AI_IMAGE_TYPES),
  data: { t: 'string', max: AI_LIMITS.imageBase64, re: B64_RE },
}, ['kind']);

const HEAD = { format: S.en([AI_PAYLOAD_FORMAT]), fn: S.en(AI_FUNCTIONS), lang: S.en(AI_LANGS) };
const CONSENT_SHAPE = S.obj({ document: S.en(['confirmed']) }, ['document']);

/** Har bir funksiya uchun to'liq ruxsat ro'yxati. Bu yerda yo'q kalit payload da bo'la olmaydi. */
export const PAYLOAD_SHAPES = Object.freeze({
  template_draft: S.obj({ ...HEAD, schemaId: S.code, document: DOCUMENT_SHAPE, consent: CONSENT_SHAPE }, ['format', 'fn', 'lang', 'document', 'consent']),
  certificate_extract: S.obj({ ...HEAD, document: DOCUMENT_SHAPE, consent: CONSENT_SHAPE }, ['format', 'fn', 'lang', 'document', 'consent']),
});

function check(v, spec, path) {
  if (spec.t === 'object') {
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail('ai_payload_bad_type', path);
    for (const k of Object.keys(v)) {
      if (!Object.prototype.hasOwnProperty.call(spec.keys, k)) fail('ai_payload_unknown_key', `${path}.${k}`);
      check(v[k], spec.keys[k], `${path}.${k}`);
    }
    for (const k of spec.required) if (!Object.prototype.hasOwnProperty.call(v, k)) fail('ai_payload_missing_key', `${path}.${k}`);
    return;
  }
  if (spec.t === 'array') {
    if (!Array.isArray(v)) fail('ai_payload_bad_type', path);
    if (v.length > spec.max) fail('ai_payload_too_long', path);
    v.forEach((x, i) => check(x, spec.of, `${path}[${i}]`));
    return;
  }
  if (spec.t === 'boolean') { if (typeof v !== 'boolean') fail('ai_payload_bad_type', path); return; }
  // string — yagona qolgan tur; son, null, undefined, funksiya va h.k. rad etiladi
  if (typeof v !== 'string') fail(typeof v === 'number' ? 'ai_payload_number' : 'ai_payload_bad_type', path);
  if (spec.enum) { if (!spec.enum.includes(v)) fail('ai_payload_bad_value', path); return; }
  if (v.length > spec.max) fail('ai_payload_too_long', path);
  if (spec.re && !spec.re.test(v)) fail('ai_payload_bad_value', path);
  if (spec.oneLine && /[\r\n]/.test(v)) fail('ai_payload_bad_value', path);
  if (spec.strict && findSensitive(v).length) fail('ai_payload_sensitive', path);
}

/**
 * Qo'riqchi: payload ruxsat ro'yxatiga mos kelmasa — xato (code: ai_payload_*). Yuborish / nusxalashdan OLDIN
 * har doim chaqiriladi (serializePayload ichida ham).
 */
export function assertAllowed(payload) {
  if (!payload || typeof payload !== 'object') fail('ai_payload_bad_type', '$');
  const shape = PAYLOAD_SHAPES[payload.fn];
  if (!shape) fail('ai_payload_bad_function', '$.fn');
  check(payload, shape, '$');
  if (payload.document) {
    const d = payload.document;
    if (!DOCUMENT_FUNCTIONS.includes(payload.fn)) fail('ai_payload_unknown_key', '$.document');
    if (d.kind === 'text' ? (typeof d.text !== 'string' || !d.text.trim() || d.data !== undefined || d.mediaType !== undefined)
      : (typeof d.data !== 'string' || !d.data || !d.mediaType || d.text !== undefined)) fail('ai_payload_bad_document', '$.document');
    // sir (API kaliti) hujjat ichida ham ketmaydi
    if (d.kind === 'text' && findSensitive(d.text).some(x => x.category === 'api_key')) fail('ai_payload_sensitive', '$.document.text');
  }
  return payload;
}

/* ─── Yordamchilar ──────────────────────────────────────────────────────────────────────────── */
const lang = l => (AI_LANGS.includes(l) ? l : 'en');

/* ─── Quruvchilar ───────────────────────────────────────────────────────────────────────────── */

function documentOf(doc, consent) {
  if (consent !== true) fail('ai_document_consent_required', '$.consent');
  const d = doc || {};
  if (typeof d.text === 'string') return { kind: 'text', text: d.text };
  if (typeof d.data === 'string') return { kind: 'image', mediaType: d.mediaType, data: d.data };
  return fail('ai_payload_bad_document', '$.document');
}

/**
 * a) Metodika / standart matnidan shablon qoralamasi. Hujjat — foydalanuvchi O'ZI yuklagan matn; faqat
 * `documentConsent: true` (alohida tasdiq) bilan. Fayl nomi yuborilmaydi (unda mijoz nomi bo'lishi mumkin).
 * @param {{text:string}} doc
 * @param {{lang?:string, documentConsent:boolean}} opts
 */
export function buildTemplateDraftPayload(doc, opts = {}) {
  if (!doc || typeof doc.text !== 'string') fail('ai_payload_bad_document', '$.document');
  return assertAllowed({
    format: AI_PAYLOAD_FORMAT, fn: 'template_draft', lang: lang(opts.lang), schemaId: 'methodology.schema.json',
    document: documentOf({ text: doc.text }, opts.documentConsent), consent: { document: 'confirmed' },
  });
}

/**
 * b) Kalibrlash sertifikatidan reestr yozuvi qoralamasi. Hujjat — matn yoki rasm / PDF (base64).
 * @param {{text?:string, data?:string, mediaType?:string}} doc
 * @param {{lang?:string, documentConsent:boolean}} opts
 */
export function buildCertificatePayload(doc, opts = {}) {
  return assertAllowed({
    format: AI_PAYLOAD_FORMAT, fn: 'certificate_extract', lang: lang(opts.lang),
    document: documentOf(doc, opts.documentConsent), consent: { document: 'confirmed' },
  });
}

/* ─── Chiqarish ─────────────────────────────────────────────────────────────────────────────── */
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = sortKeys(v[k]); return o; }
  return v;
}

/**
 * Yuboriladigan / nusxalanadigan AYNAN matn (determinik JSON: kalitlar tartiblangan). Qo'riqchidan o'tmasa — xato.
 * Audit xeshi shu matndan hisoblanadi (matnning o'zi auditga yozilmaydi — docs/AI_DESIGN.md §7).
 */
export function serializePayload(payload) {
  return JSON.stringify(sortKeys(assertAllowed(payload)), null, 2);
}

/**
 * Foydalanuvchiga ko'rsatiladigan to'liq ko'rinish. Matnli payload uchun — serializePayload bilan AYNAN bir xil.
 * Rasm / PDF bo'lsa, base64 o'rniga belgi qo'yiladi (rasmning o'zi UI da alohida ko'rsatiladi); `warnings` —
 * hujjat matnida shaxsiy ma'lumotga o'xshash parchalar (toifa va soni; parchaning o'zi qaytarilmaydi).
 * @returns {{text:string, hasImage:boolean, warnings:{category:string,count:number}[]}}
 */
export function previewPayload(payload) {
  assertAllowed(payload);
  const d = payload.document;
  if (d && d.kind === 'image') {
    const shown = { ...payload, document: { kind: 'image', mediaType: d.mediaType, data: '' } };
    const text = JSON.stringify(sortKeys(shown), null, 2).replace('"data": ""', `"data": "<base64, ${d.data.length}>"`);
    return { text, hasImage: true, warnings: [] };
  }
  return { text: serializePayload(payload), hasImage: false, warnings: d ? findSensitive(d.text) : [] };
}
