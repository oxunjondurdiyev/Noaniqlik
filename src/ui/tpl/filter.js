/* ═══════════════════════════════════════════════════════════════
   TPL/FILTER.JS — P22-5 (audit UX-12): shablonlar katalogi filtrlari va saralash. Sof funksiyalar (DOM yo'q — Node'da
   test qilinadi: tests/templates/filter.test.js). Shablon obyektlari FAQAT o'qiladi (xesh o'zgarmaydi).
   Filtr holati — { section, domain, status, mode }; har biri '' (hammasi) yoki FACETS dagi qiymat.
   Holat faqat xotirada (src/ui/tpl/app.js) — URL / localStorage ga yozilmaydi.
═══════════════════════════════════════════════════════════════ */
import { matchTemplate } from '../../templates/interpreter.js';

export const SECTION_ORDER = Object.freeze(['construction', 'food_chem', 'electrical', 'calibration', 'general']);
export const DOMAIN_ORDER = Object.freeze(['TESTING', 'CALIBRATION']);
/** 'EXAMPLE' — `origin: 'example'` (o'quv namunasi): status emas, origin ustun. AI_DRAFT → 'DRAFT'. */
export const STATUS_ORDER = Object.freeze(['APPROVED', 'REVIEWED', 'DRAFT', 'EXAMPLE']);
export const MODE_ORDER = Object.freeze(['GUM_BOTTOM_UP', 'TOP_DOWN', 'REGRESSION', 'SAMPLING', 'QUALITATIVE', 'MICROBIOLOGY', 'MEDICAL']);
/** BETA belgili usullar (src/ui/method/model.js dagi `beta: true` bilan bir xil). P19 dan — bo'sh: mikrobiologiya ISO 19036:2019 bilan tekshirilgan. */
export const BETA_MODES = Object.freeze([]);

export const FACETS = Object.freeze({ section: SECTION_ORDER, domain: DOMAIN_ORDER, status: STATUS_ORDER, mode: MODE_ORDER });
export const FACET_KEYS = Object.freeze(Object.keys(FACETS));

/* ─── Shablon → filtr qiymati ─── */
export const sectionOf = tpl => (SECTION_ORDER.includes(tpl.section) ? tpl.section : 'general');
export const domainOf = tpl => (DOMAIN_ORDER.includes(tpl.domain) ? tpl.domain : '');
export function statusOf(tpl) {
  if (tpl.origin === 'example') return 'EXAMPLE';
  if (tpl.status === 'AI_DRAFT') return 'DRAFT';
  return STATUS_ORDER.includes(tpl.status) ? tpl.status : (tpl.status || 'DRAFT');
}
/** `evaluationMode` yo'q (masalan, ko'p chiqishli MV-01) — GUM. */
export const modeOf = tpl => (MODE_ORDER.includes(tpl.evaluationMode) ? tpl.evaluationMode : 'GUM_BOTTOM_UP');

const VALUE_OF = { section: sectionOf, domain: domainOf, status: statusOf, mode: modeOf };

/** @returns {{ section: string, domain: string, status: string, mode: string }} har biri '' (hammasi) yoki qiymat */
export function emptyFilters() { return { section: '', domain: '', status: '', mode: '' }; }

/** Noma'lum kalit / qiymat tashlanadi (holat faqat ma'lum qiymatlardan iborat). */
export function cleanFilters(filters) {
  const out = emptyFilters();
  for (const k of FACET_KEYS) { const v = filters ? filters[k] : ''; if (typeof v === 'string' && FACETS[k].includes(v)) out[k] = v; }
  return out;
}
/** P22-6a (VAL-03): laboratoriya turi ('testing' | 'calibration') → katalog ochilishidagi "Laboratoriya turi" (domain) filtri. */
export function filtersForLabType(labType) {
  return cleanFilters({ domain: labType === 'testing' ? 'TESTING' : labType === 'calibration' ? 'CALIBRATION' : '' });
}
export const activeCount = filters => { const f = cleanFilters(filters); return FACET_KEYS.filter(k => f[k] !== '').length; };

/** P22-1: "Namuna" belgisi matni bo'yicha so'rov (istalgan tilda, kamida 3 harf) — o'quv namunalarini (`origin: 'example'`) topadi.
    @param {string[]} words belgi matni uch tilda (ctx.exampleWords — i18n dan) */
export function isExampleQuery(query, words) {
  const q = String(query || '').trim().toLowerCase();
  return q.length >= 3 && (words || []).some(w => { const x = String(w).toLowerCase(); return x.startsWith(q) || q.startsWith(x); });
}

/** Qidiruv: standart shifri, ID yoki nom (matchTemplate) YOKI "Namuna" so'rovi. */
export function matchesQuery(entry, query, ctx) {
  return matchTemplate(entry.tpl, query) || (entry.tpl.origin === 'example' && isExampleQuery(query, ctx && ctx.exampleWords));
}
const matchesFilters = (entry, f, skip) => FACET_KEYS.every(k => k === skip || f[k] === '' || VALUE_OF[k](entry.tpl) === f[k]);

/** Yozuvga filtr qo'llash (qidiruv bilan VA); status 'EXAMPLE' — origin === 'example'. Tartib saqlanadi. */
export function applyFilters(entries, filters, query, ctx) {
  const f = cleanFilters(filters);
  return entries.filter(e => matchesQuery(e, query, ctx) && matchesFilters(e, f));
}

/**
 * Har bir filtr qiymati uchun soni: shu guruhdan BOSHQA filtrlar va qidiruv hisobga olinadi ('' — "Hammasi").
 * @returns {{ [facet: string]: { [value: string]: number } }}
 */
export function facetCounts(entries, filters, query, ctx) {
  const f = cleanFilters(filters);
  const found = entries.filter(e => matchesQuery(e, query, ctx));
  const out = {};
  for (const k of FACET_KEYS) {
    const pool = found.filter(e => matchesFilters(e, f, k));
    out[k] = { '': pool.length };
    for (const v of FACETS[k]) out[k][v] = pool.filter(e => VALUE_OF[k](e.tpl) === v).length;
  }
  return out;
}

/* Saralash (har bo'lim ichida): APPROVED → REVIEWED → DRAFT / AI_DRAFT → Namuna → RETIRED; keyin labCount kamayish
   tartibida (null — oxirida); keyin id (raqamli: T-2 dan keyin T-10). Barqaror: teng yozuvlar kirish tartibida qoladi. */
const RANK = { APPROVED: 0, REVIEWED: 1, DRAFT: 2, AI_DRAFT: 2 };
function rankOf(tpl) {
  if (tpl.status === 'RETIRED') return 4;
  if (tpl.origin === 'example') return 3;
  return RANK[tpl.status] === undefined ? 2 : RANK[tpl.status];
}
const labsOf = tpl => (typeof tpl.labCount === 'number' && Number.isFinite(tpl.labCount) ? tpl.labCount : null);

export function sortEntries(entries) {
  return entries.map((e, i) => ({ e, i })).sort((a, b) => {
    const r = rankOf(a.e.tpl) - rankOf(b.e.tpl);
    if (r) return r;
    const la = labsOf(a.e.tpl), lb = labsOf(b.e.tpl);
    if (la !== lb) { if (la === null) return 1; if (lb === null) return -1; return lb - la; }
    return String(a.e.tpl.id).localeCompare(String(b.e.tpl.id), 'en', { numeric: true }) || a.i - b.i;
  }).map(x => x.e);
}
