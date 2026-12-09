/* ═══════════════════════════════════════════════════════════════
   REGLINK/MODEL.JS — regressiyadan x₀ ± u(x₀) ni GUM kirishiga uzatish: sof model (P27a; DOM yo'q).
   Egasi qarorlari (2026-12-08): Q-27c — NUSXA, jonli havola emas (P11 reestr namunasi): GUM hisobida regressiya
   natijasining nusxa yozuvi (`typeB[].regression`) saqlanadi; saqlangan regressiya keyin o'zgarsa GUM hisobi O'ZGARMAYDI.
   Faqat TESKARI baholash (y₀ → x₀). Q-27b — bitta egri chiziqdan olingan ikki x₀ ning korrelyatsiyasi hisoblanadi va
   TAKLIF qilinadi (jimgina qo'shilmaydi); manba misoli bo'lmaguncha "(unverified — loyiha hosilasi)".
   Sonlar dvigateldan AYNAN olinadi (x0Link — result.evaluation): qiymat = x₀ (to'liq Float64 — String(x₀) aynan shu
   songa qaytadi), yarim kenglik = u(x₀), taqsimot normal, k = 1, ν = evaluation.nu (∞ — bo'sh).
   Ombor yozuvlari — src/storage/calculations.js (`calc-doc/1`, mode 'REGRESSION'); hujjat `uc-calc/1`.
═══════════════════════════════════════════════════════════════ */
import { x0Link, x0Covariance } from '../../engine/regression/link.js';
import { pairKey, toNum } from '../../engine/util.js';
import { listCalcSeries, CALC_DOC_RECORD } from '../../storage/calculations.js';

export const REGLINK_SOURCE_ID = 'regression_link';
/** Qo'lda o'zgartirilsa bog'lanish uziladigan manba maydonlari (P11 `registry` bilan bir xil qoida). */
export const REGLINK_FIELDS = Object.freeze(['halfWidth', 'k', 'nu', 'distribution']);

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const fin = v => typeof v === 'number' && Number.isFinite(v);

/** y₀ maydoni matni → son yoki o'qishlar massivi ("0,12; 0,13" — bir nechta o'qish); yaroqsiz — null. */
export function parseY0(text) {
  const parts = String(text === null || text === undefined ? '' : text).split(/[;\s]+/).map(s => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  const nums = parts.map(toNum);
  if (!nums.every(fin)) return null;
  return nums.length === 1 ? nums[0] : nums;
}
const y0Text = y0 => (Array.isArray(y0) ? y0.join('; ') : (y0 === undefined || y0 === null ? '' : String(y0)));

/**
 * Ombor yozuvlari → tanlash mumkin bo'lgan regressiya hisoblari (har bir ish — oxirgi versiyasi): faqat hujjatida
 * XATOSIZ teskari baholash (`result.evaluation`, mode 'inverse') bor yozuvlar.
 * @returns {{id:string, seriesId:string, revision:number, title:string|null, stamp:string, y0Text:string, unit:string, record:object}[]}
 */
export function candidates(records) {
  const byId = new Map((Array.isArray(records) ? records : []).filter(isObj).map(r => [r.id, r]));
  const out = [];
  for (const s of listCalcSeries(records)) {
    const v = s.latest;
    if (v.mode !== 'REGRESSION' || v.kind !== 'doc') continue;
    const rec = byId.get(v.id);
    if (!rec || rec.format !== CALC_DOC_RECORD || !isObj(rec.doc) || !isObj(rec.doc.input) || !isObj(rec.doc.result)) continue;
    const ev = rec.doc.result.evaluation;
    if (!isObj(ev) || ev.mode !== 'inverse' || ev.error) continue;
    const spec = rec.doc.input;
    out.push({ id: v.id, seriesId: v.seriesId, revision: v.revision, title: v.title, stamp: s.stamp,
      y0Text: y0Text(isObj(spec.evaluation) ? spec.evaluation.y0 : ev.y0), unit: String((isObj(spec.units) ? spec.units.x : '') || ''), record: rec });
  }
  return out;
}

/**
 * Saqlangan regressiya hujjatidan nusxa yozuvi. Hisob JORIY dvigatelda bajariladi (P26: ochish bilan bir xil qoida);
 * `y0` berilsa — o'sha egri chiziqda boshqa y₀ uchun teskari baholash (u(y₀) / p — hujjatdagidek).
 * @param {object} rec       ombor yozuvi (calc-doc/1)
 * @param {(spec:object)=>object} evaluate  dvigatel
 * @param {{y0?:number|number[]}} [o]
 * @returns {{snapshot:object, result:object} | {error:string, detail?:string}}
 */
export function snapshotOf(rec, evaluate, o = {}) {
  if (!isObj(rec) || !isObj(rec.doc) || !isObj(rec.doc.input)) return { error: 'x0_link_not_regression' };
  const base = rec.doc.input;
  if (!isObj(base.evaluation) || base.evaluation.mode !== 'inverse') return { error: 'x0_link_not_inverse' };
  const spec = o.y0 === undefined || o.y0 === null ? base : { ...base, evaluation: { ...base.evaluation, y0: o.y0 } };
  let result;
  try { result = evaluate(spec); } catch (_) { return { error: 'x0_link_error' }; }
  if (!result || result.error) return { error: 'x0_link_error', detail: String((result && result.error) || '') };
  const l = x0Link(result);
  if (l.error) return l;
  return {
    result,
    snapshot: {
      seriesId: String(rec.seriesId === undefined ? rec.id : rec.seriesId), revision: Number.isInteger(rec.revision) && rec.revision > 0 ? rec.revision : 1,
      id: String(rec.id), docHash: String(rec.doc.hash || ''), title: typeof rec.title === 'string' ? rec.title : '',
      mode: 'inverse', y0: l.y0, uy0: l.uy0, p: l.p, method: l.method, uncertaintyMethod: l.uncertaintyMethod, nuBasis: l.nuBasis,
      engineVersion: String(result.engineVersion || ''), x0: l.x0, u: l.u, nu: fin(l.nu) ? l.nu : null, unit: l.unit, fit: l.fit,
    },
  };
}

/** B tur manbasi (qiymatlar nusxa yozuvidan AYNAN): normal, k = 1, yarim kenglik = u(x₀), ν — chekli bo'lsa. */
export function componentOf(snapshot, param, name) {
  return { name: String(name || ''), param, halfWidth: snapshot.u, distribution: 'normal', k: 1, sensitivity: 1,
    nu: fin(snapshot.nu) ? snapshot.nu : '', unit: snapshot.unit || '', sourceId: REGLINK_SOURCE_ID, regression: { ...snapshot, fit: { ...snapshot.fit } } };
}

/**
 * Holatga qo'llash (sof): parametrning kuzatuvlari bitta qiymat — x₀ bilan almashtiriladi; shu parametrning avvalgi
 * regressiya manbasi (bo'lsa) yangisi bilan almashtiriladi; boshqa manbalar va kirishlar o'zgarmaydi.
 * @returns {{measurements:object, typeB:object[], units:object, combined:null}} appState.set() uchun patch
 */
export function applyPatch(state, param, component, newId) {
  const st = state || {};
  const n = Math.max(1, Number(st.n) || 1, ((st.measurements || {})[param] || []).length);
  const row = Array(n).fill('');
  row[0] = String(component.regression.x0);
  const typeB = (st.typeB || []).filter(c => !(c.param === param && c.regression)).concat([{ ...component, id: newId }]);
  const units = { ...(st.units || {}) };
  if (component.unit && !units[param]) units[param] = component.unit;
  return { measurements: { ...(st.measurements || {}), [param]: row }, typeB, units, combined: null };
}

/** Parametrning kuzatuvlari aynan bitta qiymat va u x₀ ga tengmi (bog'lanish butunmi)? */
function valueIntact(state, c) {
  const vals = ((state.measurements || {})[c.param] || []).map(v => String(v === null || v === undefined ? '' : v).trim()).filter(Boolean);
  return vals.length === 1 && toNum(vals[0]) === c.regression.x0;
}
/** Bog'lanishi uzilgan manbalar id lari: parametr qiymati qo'lda o'zgartirilgan (x₀ ga teng emas) yoki parametr yo'q. */
export function brokenLinks(state) {
  const st = state || {};
  return (st.typeB || []).filter(c => isObj(c.regression) && !((st.params || []).includes(c.param) && valueIntact(st, c))).map(c => c.id);
}
/** Bog'lanishni uzish: manba qoladi (qo'lda kiritilgan bo'lib), `regression` nusxa yozuvi olib tashlanadi. */
export function unlink(typeB, ids) {
  return (typeB || []).map(c => {
    if (!ids.includes(c.id) || !c.regression) return c;
    const { regression, ...rest } = c;
    void regression;
    return rest;
  });
}

/**
 * Bitta egri chiziqdan (seriesId + revision) olingan kirish juftlari va taklif qilinadigan kovariatsiya (unverified).
 * @returns {{a:string, b:string, key:string, cov:number|null, r:number|null, applied:boolean, error?:string}[]}
 */
export function sharedPairs(state) {
  const st = state || {};
  const links = [];
  for (const c of st.typeB || []) if (isObj(c.regression) && !links.some(l => l.param === c.param)) links.push({ param: c.param, g: c.regression });
  const order = st.params || [];
  links.sort((x, y) => order.indexOf(x.param) - order.indexOf(y.param));   // kovariatsiya kaliti — kirishlar tartibida (dvigatel bilan bir xil)
  const out = [];
  for (let i = 0; i < links.length; i++) {
    for (let j = i + 1; j < links.length; j++) {
      const a = links[i], b = links[j];
      if (String(a.g.seriesId) !== String(b.g.seriesId) || Number(a.g.revision) !== Number(b.g.revision)) continue;
      const key = pairKey(a.param, b.param);
      const cur = toNum((st.covB || {})[key]);
      const c = x0Covariance(a.g, b.g);
      out.push({ a: a.param, b: b.param, key, cov: c.error ? null : c.cov, r: c.error ? null : c.r, applied: fin(cur) && cur !== 0, ...(c.error ? { error: c.error } : {}) });
    }
  }
  return out;
}
