/* ═══════════════════════════════════════════════════════════════
   SAVED/FILTER.JS — P26: "Saqlangan hisoblar" ekranining sof modeli (DOM yo'q — Node'da test qilinadi:
   tests/ui/saved.test.js). Kirish — src/storage/calculations.js::listCalcSeries() natijasi (ishlar ro'yxati; faqat o'qiladi).
   Filtr holati — { mode, template, from, to }; saralash — 'updated' (standart) | 'created' | 'title'.
   Holat faqat xotirada (src/ui/saved/app.js) — URL / brauzer xotirasiga yozilmaydi (src/ui/tpl/filter.js kabi).
   Natija raqamlari bu yerda YO'Q va ro'yxatda ko'rsatilmaydi (P16 qoidasi) — faqat tavsif.
   Shuningdek: muharrir holatining barmoq izi (saqlanmagan o'zgarishni aniqlash uchun) — fingerprint().
═══════════════════════════════════════════════════════════════ */

/** Rejimlar — src/io/calc-json.js::MODES qiymatlari, ekrandagi tartibda (tengligi testda tekshiriladi). */
export const SAVED_MODES = Object.freeze(['GUM', 'MULTIVARIATE', 'REGRESSION', 'TOP_DOWN', 'SAMPLING', 'QUALITATIVE', 'MICRO', 'MEDICAL']);
export const TEMPLATE_FILTER = Object.freeze(['with', 'without']);
export const SORTS = Object.freeze(['updated', 'created', 'title']);
/** Rejim → muharrir (yorliq) kaliti: GUM va ko'p chiqishli — GUM oqimi; to'rt maxsus rejim — bitta yorliq. */
export const SCOPE_OF_MODE = Object.freeze({ GUM: 'gum', MULTIVARIATE: 'gum', REGRESSION: 'regression', TOP_DOWN: 'topdown', SAMPLING: 'special', QUALITATIVE: 'special', MICRO: 'special', MEDICAL: 'special' });
export const SCOPES = Object.freeze(['gum', 'regression', 'topdown', 'special']);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = v => typeof v === 'string' && DATE.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z'));

export function emptySavedFilters() { return { mode: '', template: '', from: '', to: '' }; }

/** Noma'lum qiymat tashlanadi; sana — 'YYYY-MM-DD'. */
export function cleanSavedFilters(f) {
  const o = f && typeof f === 'object' ? f : {};
  return {
    mode: SAVED_MODES.includes(o.mode) ? o.mode : '',
    template: TEMPLATE_FILTER.includes(o.template) ? o.template : '',
    from: validDate(o.from) ? o.from : '',
    to: validDate(o.to) ? o.to : '',
  };
}
export const activeSavedCount = f => Object.values(cleanSavedFilters(f)).filter(v => v !== '').length;
export const cleanSort = s => (SORTS.includes(s) ? s : 'updated');

const fold = s => String(s === null || s === undefined ? '' : s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[ʻʼ‘’`]/g, "'");

/** Qidiruv: nom, formula, shablon ID (registr va diakritikaga befarq; so'zlar bo'yicha VA). */
export function matchesSavedQuery(series, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const v = series.latest;
  const hay = fold([series.title || '', v.formula, v.templateId || '', v.params.join(' ')].join('\n'));
  return words.every(w => hay.includes(w));
}

/** O'zgartirilgan sana (`updatedAt ?? createdAt`) ning kun qismi — 'YYYY-MM-DD' (UTC) yoki ''. */
export const dayOf = series => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(series.stamp || ''); return m ? m[1] : ''; };

function matchesFilters(series, f) {
  const v = series.latest;
  if (f.mode && v.mode !== f.mode) return false;
  if (f.template === 'with' && !v.templateId) return false;
  if (f.template === 'without' && v.templateId) return false;
  if (f.from || f.to) {
    const d = dayOf(series);
    if (!d || (f.from && d < f.from) || (f.to && d > f.to)) return false;
  }
  return true;
}

export function sortSaved(list, sort) {
  const s = cleanSort(sort);
  const key = x => (s === 'created' ? (x.revisions[x.revisions.length - 1].createdAt || '') : x.stamp || '');
  const byTime = (a, b) => (key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : (a.seriesId < b.seriesId ? 1 : a.seriesId > b.seriesId ? -1 : 0));
  if (s !== 'title') return [...list].sort(byTime);
  // nomsiz ishlar — oxirida (o'zgartirilgan sana bo'yicha)
  return [...list].sort((a, b) => {
    if (!a.title !== !b.title) return a.title ? -1 : 1;
    return (a.title && b.title ? fold(a.title).localeCompare(fold(b.title), 'en', { numeric: true }) : 0) || byTime(a, b);
  });
}

/** Filtr + qidiruv + saralash. @returns {object[]} ishlar (kirish o'zgarmaydi) */
export function applySaved(list, filters, query, sort) {
  const f = cleanSavedFilters(filters);
  return sortSaved((Array.isArray(list) ? list : []).filter(s => matchesSavedQuery(s, query) && matchesFilters(s, f)), sort);
}

/** Rejimlar bo'yicha soni (qidiruv va BOSHQA filtrlar hisobga olinadi; '' — hammasi). */
export function modeCounts(list, filters, query) {
  const f = { ...cleanSavedFilters(filters), mode: '' };
  const pool = (Array.isArray(list) ? list : []).filter(s => matchesSavedQuery(s, query) && matchesFilters(s, f));
  const out = { '': pool.length };
  for (const m of SAVED_MODES) out[m] = pool.filter(s => s.latest.mode === m).length;
  return out;
}

/** Qator sarlavhasi: nom → formula → kirish kattaliklari → '' (bo'sh bo'lsa UI rejim nomini qo'yadi). */
export function seriesHeading(series) {
  const v = series.latest;
  return series.title || v.formula || '';
}

/** ISO vaqt → til bo'yicha qisqa sana-vaqt (UTC): uz, ru — 'DD.MM.YYYY HH:MM'; en — 'YYYY-MM-DD HH:MM'. Noto'g'ri qiymat — ''. */
export function formatStamp(iso, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(iso || ''));
  if (!m) return '';
  const date = lang === 'en' ? `${m[1]}-${m[2]}-${m[3]}` : `${m[3]}.${m[2]}.${m[1]}`;
  return `${date} ${m[4]}:${m[5]} UTC`;
}

/* ─── Saqlanmagan o'zgarishni aniqlash ─── */
function stable(v) {
  if (v === null || typeof v !== 'object') return v === undefined ? null : v;
  if (Array.isArray(v)) return v.map(stable);
  const o = {};
  for (const k of Object.keys(v).sort()) if (v[k] !== undefined) o[k] = stable(v[k]);
  return o;
}
/** Barmoq izi: kalitlar tartibiga bog'liq bo'lmagan JSON → FNV-1a (32 bit, hex). Kriptografik emas — faqat "o'zgarganmi". */
export function fingerprint(value) {
  const s = JSON.stringify(stable(value));
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0') + ':' + s.length;
}
/** GUM muharriri holatidan kiritilgan ma'lumot (natija, mavzu, til, hisob belgisi kirmaydi). Jadvalning bo'sh oxirgi
    qatorlari va qatorlar soni (`n`) hisobga olinmaydi — jadval bo'sh qatorni o'zi qo'shadi (src/ui/flow/model.js::fitRows). */
const GUM_INPUT_KEYS = ['params', 'typeB', 'model', 'settings', 'covB', 'units', 'template', 'outputs', 'implicit', 'summary'];
const blank = v => v === '' || v === null || v === undefined;
const trimTail = a => { const out = Array.isArray(a) ? [...a] : []; while (out.length && blank(out[out.length - 1])) out.pop(); return out; };
function gumPart(st) {
  const out = {};
  for (const k of GUM_INPUT_KEYS) if (st[k] !== undefined && st[k] !== null) out[k] = st[k];
  out.measurements = {};
  for (const p of Object.keys(st.measurements || {})) { const v = trimTail(st.measurements[p]); if (v.length) out.measurements[p] = v.map(x => (blank(x) ? '' : String(x))); }
  out.directions = trimTail(st.directions);
  return out;
}
export function gumEditorInput(state) {
  const st = state && typeof state === 'object' ? state : {};
  return { ...gumPart(st), points: Array.isArray(st.points) ? st.points.map(p => ({ id: p && p.id, label: p && p.label, snapshot: gumPart((p && p.snapshot) || {}) })) : [] };
}

/**
 * Muharrirda saqlanmagan o'zgarish bormi: ma'lumot bor VA holat bog'langan (ochilgan / saqlangan) versiya izi bilan mos emas.
 * @param {{hasData:boolean, fp:string, link:{fp?:string}|null}} o
 */
export function isDirty(o) {
  if (!o || !o.hasData) return false;
  return !(o.link && typeof o.link.fp === 'string' && o.link.fp === o.fp);
}
