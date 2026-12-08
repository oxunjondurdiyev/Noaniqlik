/* ═══════════════════════════════════════════════════════════════
   CALCULATIONS.JS — saqlangan hisoblar: "ish" (seriya) va uning versiyalari (P26). Sof modul (DOM yo'q).
   `calculations` omboridagi yozuv (CALC_STATE_SCHEMA = 4):
     { id, format, schema, seriesId, revision, title, mode, createdAt, updatedAt, engineVersion, templateRef, summary,
       savedBy, doc | state + result, check?, copyOf? }
     • format 'calc-doc/1'   — P26 dan: `doc` — hisob hujjati 'uc-calc/1' (src/io/calc-json.js; BARCHA rejimlar uchun bir xil).
                               Eksport aynan shu hujjatni yozadi; ochish — hujjatni o'qish yo'li bilan (bitta mexanizm).
     • format 'calc-state/v2' — P26 gacha: GUM holati (`state`) + natija (`result`); o'zgarmay o'qiladi.
     • format 'raw'           — buzilgan eski ma'lumot (migratsiya, P04); ro'yxatda ko'rsatilmaydi, o'chirilmaydi.
   seriesId — bitta ishning barcha versiyalarini bog'laydi; revision — 1, 2, … . Versiya yaratilgach O'ZGARMAYDI:
   qayta saqlash YANGI yozuv yaratadi (o'sha seriesId, revision + 1) — eski versiya yo'qolmaydi.
   Ref: ISO/IEC 17025:2017 §7.5.2 (texnik yozuvlardagi o'zgartirishlar izlanadi, asl va o'zgartirilgan ma'lumot
        saqlanadi) — (unverified: standart repoda yo'q).
   Nom (`title`) — ishning metama'lumoti: o'zgartirilsa versiya yaratilmaydi (audit 'rename'), `updatedAt` o'zgarmaydi.
   Audit: har bir yozish / o'chirish zanjirga tushadi (`actor` — ROL, shaxsiy ma'lumot emas). O'chirishda audit
   yozuviga MAZMUN kirmaydi (egasi qarori Q-26c, 2026-12-08): faqat identifikatorlar, rejim, versiya raqami va hujjat xeshi.
   Firebase'ga hech narsa yozilmaydi.
═══════════════════════════════════════════════════════════════ */
import { MODES, CALC_FORMAT, newCalcId } from '../io/calc-json.js';
import { cleanRole } from './acceptance.js';

export const CALC_STORE = 'calculations';
export const CALC_DOC_RECORD = 'calc-doc/1';
export const CALC_STATE_RECORD = 'calc-state/v2';
export const CALC_MODES = MODES;
export const TITLE_MAX = 120;
/** Hujjatni qayta hisoblash natijasi (src/io/calc-json.js::reproduce): bit darajasida mos / oxirgi xonada farq / farq qiladi */
export const CHECK_VALUES = Object.freeze(['identical', 'close', 'differs']);

/** Nom: bo'shliqlar bitta bo'shliqqa, chetlari kesiladi, uzunligi ≤ TITLE_MAX; bo'sh → null. */
export function cleanTitle(title) {
  const s = String(title === null || title === undefined ? '' : title).replace(/\s+/g, ' ').trim().slice(0, TITLE_MAX).trim();
  return s || null;
}

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = v => (typeof v === 'string' ? v : '');

/** Yozuv rejimi: saqlangan `mode`, bo'lmasa hujjat / natijadan (P26 gacha yozuvlar — GUM yoki ko'p chiqishli). */
export function modeOfRecord(rec) {
  if (!isObj(rec)) return null;
  if (MODES.includes(rec.mode)) return rec.mode;
  if (isObj(rec.doc) && MODES.includes(rec.doc.mode)) return rec.doc.mode;
  if (rec.format === 'raw') return null;
  return isObj(rec.result) && rec.result.mode === 'MULTIVARIATE' ? 'MULTIVARIATE' : 'GUM';
}

/**
 * Ro'yxat uchun qisqa tavsif (natija raqamlari YO'Q — P16 qoidasi): formula(lar), kirish kattaliklari, nuqtalar soni.
 * @returns {{formula:string, params:string[], points:number}}
 */
export function summaryOfDoc(doc) {
  const inp = isObj(doc) && isObj(doc.input) ? doc.input : {};
  const outs = Array.isArray(inp.outputs) ? inp.outputs.filter(isObj).map(o => str(o.formula).trim()).filter(Boolean) : [];
  const formula = outs.length > 1 ? outs.join('; ') : str(isObj(inp.model) ? inp.model.formula : '').trim() || outs[0] || '';
  return {
    formula,
    params: Array.isArray(inp.params) ? inp.params.map(String) : [],
    points: isObj(doc) && Array.isArray(doc.points) ? doc.points.length : 0,
  };
}
function summaryOfState(state) {
  const st = isObj(state) ? state : {};
  return { formula: str(isObj(st.model) ? st.model.formula : '').trim(), params: Array.isArray(st.params) ? st.params.map(String) : [], points: 0 };
}

/**
 * P26 gacha saqlangan yozuvni sxema 4 ga keltirish (sof; kirishni o'zgartirmaydi). Mazmun (`state`, `result`, `raw`)
 * O'ZGARMAYDI — faqat yangi maydonlar: har bir yozuv ALOHIDA ish (egasi qarori Q-26b: seriesId = o'z id si, revision 1;
 * hech biri birlashtirilmaydi va o'chirilmaydi), nom yo'q (null), `updatedAt` — bor bo'lsa o'zi, bo'lmasa null
 * (egasi qarori 2026-12-03: eski yozuvlarda null).
 * @returns {{record:object, changed:boolean}}
 */
export function upgradeCalcRecord(rec) {
  if (!isObj(rec) || typeof rec.id !== 'string') return { record: rec, changed: false };
  const out = { ...rec };
  let changed = false;
  const put = (k, v) => { if (out[k] === undefined) { out[k] = v; changed = true; } };
  put('seriesId', rec.id);
  put('revision', 1);
  put('title', null);
  put('mode', modeOfRecord(rec));
  put('updatedAt', null);
  return { record: changed ? out : rec, changed };
}

/** Yozuvning ko'rinishi (o'qishda; yozuv o'zgarmaydi) — sxema 4 maydonlari har doim bor. Ro'yxatga yaroqsiz yozuv — null. */
export function viewOfRecord(rec) {
  if (!isObj(rec) || typeof rec.id !== 'string') return null;
  const hasDoc = rec.format === CALC_DOC_RECORD && isObj(rec.doc);
  const hasState = rec.format !== CALC_DOC_RECORD && isObj(rec.state);
  if (!hasDoc && !hasState) return null;
  const r = upgradeCalcRecord(rec).record;
  const tr = isObj(r.templateRef) && typeof r.templateRef.id === 'string' && r.templateRef.id ? r.templateRef : null;
  const sum = isObj(r.summary) ? { formula: str(r.summary.formula), params: Array.isArray(r.summary.params) ? r.summary.params.map(String) : [], points: Number(r.summary.points) || 0 }
    : hasDoc ? summaryOfDoc(r.doc) : summaryOfState(r.state);
  return {
    id: r.id, seriesId: String(r.seriesId), revision: Number.isInteger(r.revision) && r.revision > 0 ? r.revision : 1,
    title: cleanTitle(r.title), mode: modeOfRecord(r), createdAt: str(r.createdAt), updatedAt: str(r.updatedAt) || null,
    engineVersion: str(r.engineVersion) || str(hasDoc ? r.doc.engineVersion : isObj(r.result) ? r.result.engineVersion : ''),
    templateId: tr ? tr.id : null, templateVersion: tr ? str(tr.version) : '',
    formula: sum.formula, params: sum.params, points: sum.points,
    kind: hasDoc ? 'doc' : 'state', copy: typeof r.copyOf === 'string', check: CHECK_VALUES.includes(r.check) ? r.check : null,
    hash: hasDoc ? str(r.doc.hash) : '',
  };
}

const stamp = v => v.updatedAt || v.createdAt || '';

/**
 * Yozuvlar → ishlar ro'yxati: bir ish — bitta qator (oxirgi versiya), ichida barcha versiyalar (yangisi oldinda).
 * Saralash: o'zgartirilgan sana (`updatedAt ?? createdAt`) bo'yicha, yangisi oldinda; teng bo'lsa — id bo'yicha (barqaror).
 * @returns {{seriesId:string, latest:object, revisions:object[], count:number, title:string|null, stamp:string}[]}
 */
export function listCalcSeries(records) {
  const by = new Map();
  for (const rec of Array.isArray(records) ? records : []) {
    const v = viewOfRecord(rec);
    if (!v) continue;
    if (!by.has(v.seriesId)) by.set(v.seriesId, []);
    by.get(v.seriesId).push(v);
  }
  const out = [];
  for (const [seriesId, revs] of by) {
    revs.sort((a, b) => b.revision - a.revision || (stamp(a) < stamp(b) ? 1 : stamp(a) > stamp(b) ? -1 : 0) || (a.id < b.id ? 1 : -1));
    const latest = revs[0];
    out.push({ seriesId, latest, revisions: revs, count: revs.length, title: latest.title, stamp: stamp(latest) });
  }
  return out.sort((a, b) => (a.stamp < b.stamp ? 1 : a.stamp > b.stamp ? -1 : (a.seriesId < b.seriesId ? 1 : -1)));
}

const ctxOf = (o, action, reason) => ({ action, actor: cleanRole(o && o.role), reason, at: o && o.at });
const seriesOf = async (store, seriesId) => (await store.list(CALC_STORE)).filter(r => isObj(r) && String(r.seriesId === undefined ? r.id : r.seriesId) === String(seriesId));
const revOf = r => (Number.isInteger(r.revision) && r.revision > 0 ? r.revision : 1);

/**
 * Yangi versiyani saqlash. `seriesId` berilmasa — yangi ish (revision 1); berilsa — o'sha ishning navbatdagi versiyasi
 * (avvalgi versiyalar O'ZGARMAYDI). Nom berilmasa — ishning joriy nomi saqlanadi.
 * @param {import('./adapter.js').StorageAdapter} store
 * @param {{doc:object, title?:string|null, seriesId?:string, check?:string, copyOf?:string, role?:string, at?:string, id?:string}} o
 * @returns {Promise<object>} saqlangan yozuv
 */
export async function saveCalcRevision(store, o) {
  const doc = o && o.doc;
  if (!isObj(doc) || doc.format !== CALC_FORMAT || !MODES.includes(doc.mode) || !isObj(doc.input) || !isObj(doc.result) || typeof doc.hash !== 'string') throw new Error('calc_save_bad_doc');
  const at = o.at || new Date().toISOString();
  const id = o.id || newCalcId();
  let revision = 1, title = cleanTitle(o.title), seriesId = id;
  if (o.seriesId) {
    const prev = await seriesOf(store, o.seriesId);
    if (!prev.length) throw new Error('calc_series_not_found');
    const last = prev.reduce((a, b) => (revOf(b) > revOf(a) ? b : a));
    seriesId = String(o.seriesId);
    revision = revOf(last) + 1;
    if (o.title === undefined) title = cleanTitle(last.title);
  }
  const tm = isObj(doc.template) && doc.template.id ? doc.template : null;
  const rec = {
    id, format: CALC_DOC_RECORD, schema: 4, seriesId, revision, title, mode: doc.mode, createdAt: at, updatedAt: at,
    engineVersion: str(doc.engineVersion), templateRef: tm ? { id: str(tm.id), version: str(tm.version), status: str(tm.status), variant: str(tm.variant) } : null,
    summary: summaryOfDoc(doc), savedBy: cleanRole(o.role), doc,
    ...(CHECK_VALUES.includes(o.check) ? { check: o.check } : {}),
    ...(typeof o.copyOf === 'string' ? { copyOf: o.copyOf } : {}),
  };
  return store.save(CALC_STORE, rec, ctxOf(o, revision === 1 ? (o.copyOf ? 'copy' : 'save') : 'revise', `${seriesId} r${revision}`));
}

/** Ish nomini o'zgartirish: versiya yaratilmaydi, mazmun va `updatedAt` o'zgarmaydi; ishning har bir yozuvi — audit 'rename'. */
export async function renameCalcSeries(store, seriesId, title, o = {}) {
  const t = cleanTitle(title);
  const recs = await seriesOf(store, seriesId);
  let n = 0;
  for (const r of recs) {
    if (cleanTitle(r.title) === t && r.title !== undefined) continue;
    await store.save(CALC_STORE, { ...upgradeCalcRecord(r).record, title: t }, ctxOf(o, 'rename', String(seriesId)));
    n++;
  }
  return { found: recs.length, changed: n, title: t };
}

const removalSummary = r => ({
  id: r.id, seriesId: String(r.seriesId === undefined ? r.id : r.seriesId), revision: revOf(r), mode: modeOfRecord(r),
  format: str(r.format), hash: isObj(r.doc) ? str(r.doc.hash) : '',
});

/** Bitta versiyani o'chirish (audit 'delete' — mazmunsiz). @returns {Promise<boolean>} */
export async function removeCalcRevision(store, id, o = {}) {
  const r = await store.get(CALC_STORE, id);
  if (!r) return false;
  return store.remove(CALC_STORE, id, { ...ctxOf(o, 'delete', 'revision'), summary: removalSummary(r) });
}

/** Butun ishni o'chirish: barcha versiyalar (egasi qarori Q-26c); har biri uchun audit 'delete' — mazmunsiz. @returns {Promise<number>} */
export async function removeCalcSeries(store, seriesId, o = {}) {
  const recs = await seriesOf(store, seriesId);
  for (const r of recs) await store.remove(CALC_STORE, r.id, { ...ctxOf(o, 'delete', 'series ' + seriesId), summary: removalSummary(r) });
  return recs.length;
}

/** Nusxa: berilgan versiya — yangi ish (yangi seriesId, revision 1); manba o'zgarmaydi. P26 gacha yozuv ham nusxalanadi. */
export async function copyCalcRecord(store, id, o = {}) {
  const r = await store.get(CALC_STORE, id);
  if (!r) return null;
  if (r.format === CALC_DOC_RECORD && isObj(r.doc)) return saveCalcRevision(store, { doc: r.doc, title: r.title, check: r.check, copyOf: r.id, role: o.role, at: o.at, id: o.id });
  const at = o.at || new Date().toISOString();
  const nid = o.id || newCalcId();
  const copy = { ...JSON.parse(JSON.stringify(upgradeCalcRecord(r).record)), id: nid, seriesId: nid, revision: 1, createdAt: at, updatedAt: at, copyOf: r.id };
  return store.save(CALC_STORE, copy, ctxOf(o, 'copy', r.id));
}
