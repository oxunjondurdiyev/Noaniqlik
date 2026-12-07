/* ═══════════════════════════════════════════════════════════════
   HOME/MODEL.JS — "Bosh sahifa" ning sof modeli (DOM yo'q — Node'da test qilinadi).
   So'nggi sessiyalar — IndexedDB `calculations` omboridagi yozuvlardan (src/ui/tpl/app.js::saveCalculation).
   Bu yerda HISOB YO'Q va natija raqamlari ko'rsatilmaydi (yaxlitlash — faqat hisobot qatlamida): faqat tavsif.
═══════════════════════════════════════════════════════════════ */

import { usedRows } from '../flow/model.js';
import { METHODS, methodForSuggestion } from '../method/model.js';
import { suggestMethod, DATA_KINDS } from '../../engine/method-advisor.js';
import { STD_ISO_11352, STD_NORDTEST, STD_ISO_21748 } from '../../engine/topdown/standards.js';
import { PT_LIMITS_REF } from '../../engine/pt/index.js';

/** Ro'yxatda ko'rsatiladigan eng ko'p yozuv */
export const RECENT_LIMIT = 8;

/**
 * @param {Array<object>} records `calculations` yozuvlari
 * @param {number} [limit]
 * @returns {{id:string, formula:string, params:string[], n:number|null, template:string|null, engineVersion:string, createdAt:string, copy:boolean}[]}
 *          yangilari oldinda; buzuq yozuvlar tashlanadi
 */
export function recentSessions(records, limit = RECENT_LIMIT) {
  return (Array.isArray(records) ? records : [])
    .filter(r => r && typeof r.id === 'string' && r.state && typeof r.state === 'object')
    .map(r => {
      const st = r.state;
      const tr = r.templateRef && typeof r.templateRef.id === 'string' ? `${r.templateRef.id} v${r.templateRef.version || ''}`.trim() : null;
      return {
        id: r.id,
        formula: String((st.model && st.model.formula) || '').trim(),
        params: Array.isArray(st.params) ? st.params.map(String) : [],
        n: usedRows(st) || null,          // P22-1: kiritilgan kuzatuv qatorlari (jadvaldagi bo'sh oxirgi qator sanalmaydi)
        template: tr,
        engineVersion: String(r.engineVersion || (r.result && r.result.engineVersion) || ''),
        createdAt: typeof r.createdAt === 'string' ? r.createdAt : '',
        copy: typeof r.copyOf === 'string',
      };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
    .slice(0, limit);
}

/** Yozuv sarlavhasi: formula, bo'lmasa kirish kattaliklari ro'yxati */
export function sessionTitle(row) {
  return row.formula || row.params.join(', ') || row.id;
}

/** ISO vaqt → 'YYYY-MM-DD HH:MM' (mahalliy vaqt zonasisiz — yozuvdagi UTC; til va joyga bog'liq emas) */
export function shortTime(iso) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(iso || ''));
  return m ? `${m[1]} ${m[2]} UTC` : '';
}

/**
 * Saqlangan yozuvni tahrirlash holatiga o'tkazish. Natija faqat AYNAN shu dvigatel versiyasida hisoblangan bo'lsa
 * qaytariladi — aks holda `combined: null` (foydalanuvchi qayta hisoblaydi; eski natija yangi deb ko'rsatilmaydi).
 * @returns {{patch:object, stale:boolean}|null}
 */
export function sessionPatch(rec, engineVersion) {
  if (!rec || !rec.state || !Array.isArray(rec.state.params) || !rec.state.params.length) return null;
  const st = JSON.parse(JSON.stringify(rec.state));
  const same = !!rec.result && !rec.result.error && String(rec.engineVersion || rec.result.engineVersion || '') === String(engineVersion);
  return {
    stale: !same,
    patch: {
      n: st.n, params: st.params, measurements: st.measurements || {}, directions: st.directions || [], typeB: st.typeB || [],
      model: st.model || { formula: '', unit: '' }, settings: st.settings || {}, covB: st.covB || {}, units: st.units || {}, template: st.template || null,
      typeA: {}, combined: same ? JSON.parse(JSON.stringify(rec.result)) : null, points: [], currentPoint: null, acceptances: {},
      calcMeta: same ? { id: rec.id, createdAt: rec.createdAt || '' } : null,
    },
  };
}

/* ─── P20 (audit 21.11.2026, SEC-01): kirish sahifasidagi sonlar — qattiq yozilmaydi ───
   templates     — o'rnatilgan shablonlar katalogi (templates/builtin/index.json) uzunligi;
   methods       — dvigatelning hisoblash rejimlari (LINTER_MODES: GUM, MCM, vektor, regressiya, top-down, namuna olish,
                   sifatli test, mikrobiologiya, tibbiy laboratoriya);
   distributions — B tur taqsimotlari (dvigatel: DIVISORS kalitlari);
   languages     — interfeys tillari.
   Qiymat ma'lum bo'lmasa (katalog yuklanmagan) — '—' (son o'ylab topilmaydi). */
export function landingStats(o) {
  const src = o || {};
  const count = v => (Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : (Number.isInteger(v) && v >= 0 ? v : null)));
  const out = {};
  for (const k of ['templates', 'methods', 'distributions', 'languages']) { const n = count(src[k]); out[k] = n === null ? '—' : String(n); }
  return out;
}

/* ─── "Davom ettirish" kartasi: brauzerda saqlangan (tugallanmagan) joriy hisob ───
   Sayt doim Bosh sahifadan ochiladi; joriy ish holati (appState, localStorage) bo'lsa — birinchi kartada ko'rsatiladi.
   Shart app.js dagi avvalgi "sessiyani davom ettirish" sharti bilan bir xil: kirish kattaliklari va o'lchashlar bor.
   @returns {{model:string, date:string}|null}  model — formula, bo'lmasa kirishlar ro'yxati; date — 'YYYY-MM-DD' yoki '' */
export function resumeInfo(state) {
  const st = state && typeof state === 'object' ? state : null;
  if (!st || !Array.isArray(st.params) || !st.params.length || !st.measurements || !Object.keys(st.measurements).length) return null;
  const formula = String((st.model && st.model.formula) || '').trim();
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(String((st.calcMeta && st.calcMeta.createdAt) || ''));
  return { model: formula || st.params.map(String).join(', '), date: m ? m[1] : '' };
}

/* ─── P22-6b (audit UX-14): kirish sahifasi — auditoriya bo'yicha 3 blok ───────────────────────────
   Bloklar MA'LUMOTDAN quriladi: usullar ro'yxati — src/ui/method/model.js::METHODS (faqat dasturda mavjud usullar),
   "manba bilan solishtirilgan" holati — dvigatel maslahatchisi (method-advisor.js) sabablaridagi `verified` dan,
   shablonlar soni — landingStats dan. Matnda qo'lda yozilgan son va standart shifri YO'Q: shifrlar pastdagi
   konstantalardan `{std}` o'rinbosari orqali qo'yiladi. */

/* Standart shifrlari. Top-down standartlari — dvigatel konstantalari (src/engine/topdown/standards.js). Qolganlari uchun
   dvigatelda eksport qilingan konstanta yo'q, shuning uchun BITTA joyda — shu yerda (src/engine/ ga tegilmaydi).
   Nashrlar — CLAUDE.md "Me'yoriy hujjatlarning nashrlari"; usul maslahatchisi havolalari bilan mosligi testda
   tekshiriladi (tests/ui/home.test.js) — nashr o'zgarsa test xato beradi. */
export const LANDING_STD = Object.freeze({
  JCGM_100: 'JCGM 100:2008',
  JCGM_101: 'JCGM 101:2008',
  JCGM_102: 'JCGM 102:2011',
  JCGM_106: 'JCGM 106:2012',
  ILAC_P14: 'ILAC P14:09/2020',
  ILAC_G8: 'ILAC G8:09/2019',
  ISO_28037: 'ISO 28037:2026',
  ISO_TS_20914: 'ISO/TS 20914:2019',
  UFS: 'EURACHEM/CITAC UfS:2019',
  AQA: 'EURACHEM/CITAC AQA:2021',
  QUAM: 'EURACHEM/CITAC QUAM:2012',
  ISO_11352: STD_ISO_11352,
  NORDTEST: STD_NORDTEST,
  ISO_21748: STD_ISO_21748,
});

/* Maslahatchiga beriladigan sinov holatlari: har biri bitta usulni qaytaradi (hisob bajarilmaydi — suggestMethod
   evaluate() ni chaqirmaydi). Bo'sh holat → GUM; `mcm.required` → MC; ikki chiqish → ko'p chiqishli; ma'lumot turlari. */
const ADVISOR_PROBES = Object.freeze([
  [{}],
  [{}, { mcm: { required: true, reasons: [] } }],
  [{ outputs: [{}, {}] }],
  ...DATA_KINDS.map(kind => [{ settings: { dataKind: kind } }]),
]);

/**
 * Mavjud usullar va ularning holati: [{ key, labelKey, verified, beta }].
 * `verified` — maslahatchi shu usul uchun bergan BARCHA sabablar `verified !== false` bo'lsa true; usul uchun birorta
 * ham tavsiya topilmasa — false (holat o'ylab topilmaydi). `beta` — METHODS dagi belgi.
 */
export function methodCatalog(methods = METHODS, suggest = suggestMethod) {
  const status = {};
  for (const args of ADVISOR_PROBES) {
    const s = suggest(...args);
    const m = methodForSuggestion(s);
    const ok = (s.reasons || []).every(r => r.verified !== false);
    status[m.key] = status[m.key] === undefined ? ok : status[m.key] && ok;
  }
  return methods.filter(m => m.key !== 'AUTO').map(m => ({ key: m.key, labelKey: m.labelKey, verified: status[m.key] === true, beta: !!m.beta }));
}

/* Blok bandlari. `method` — METHODS kaliti (holati methodCatalog dan; ro'yxatda yo'q usul bandi CHIQMAYDI);
   `std` — LANDING_STD kalitlari; `stat` — landingStats maydoni; `form` — hisobot shakli nomi kaliti (i18n-report.js).
   Usul bo'lmagan imkoniyatlarda `verified`: true — manba bilan solishtirilgan (CMC — ILAC P14 §4.1–4.3, §5.5; qaror
   qoidasi — JCGM 106 §7–8, ILAC G8: P11, P05b); false — solishtirilmagan; null — me'yoriy da'vo yo'q (loyiha
   imkoniyati). Malaka sinovlari: holat dvigateldagi PT_LIMITS_REF dan olinadi (ISO 13528 — hozir "unverified").
   "Usul validatsiyasi" bandida faqat manbali testi bor qismlar sanaladi (Grubbs, ANOVA, t / F — NIST e-Handbook, P12). */
/* P21: "Kragten jadvali bilan solishtirish" bandining holati — maslahatchining GUM sababidan (`kragten_check`; manba —
   QUAM:2012 Table A1.3, A2.3, A3.3 fixture'lari). Sabab topilmasa — false (holat o'ylab topilmaydi). */
export function kragtenVerified(suggest = suggestMethod) {
  const r = ((suggest({}) || {}).reasons || []).find(x => x.code === 'kragten_check');
  return !!r && r.verified === true;
}

const AUDIENCE = Object.freeze([
  { id: 'calibration', items: [
    { key: 'gum', method: 'GUM', std: ['JCGM_100'] },
    { key: 'mc', method: 'GUM_MC', std: ['JCGM_101'] },
    { key: 'multi', method: 'MULTIVARIATE', std: ['JCGM_102'] },
    { key: 'regression', method: 'REGRESSION', std: ['ISO_28037'] },
    { key: 'cmc', std: ['ILAC_P14'], verified: true },
    { key: 'registry', verified: null },
    { key: 'decision', std: ['ILAC_G8', 'JCGM_106'], verified: true },
    { key: 'form_cert', text: 'form', form: 'rp_form_calibration_certificate', verified: null },
  ] },
  { id: 'testing', items: [
    { key: 'templates', stat: 'templates', verified: null },
    { key: 'topdown', method: 'TOP_DOWN', std: ['ISO_11352', 'NORDTEST'] },
    { key: 'interlab', method: 'INTERLAB', std: ['ISO_21748'] },
    { key: 'kragten', std: ['QUAM'], verified: kragtenVerified() },   // P21: solishtirish ko'rinishi (natija — LPU)
    { key: 'sampling', method: 'SAMPLING', std: ['UFS'] },          // egasi qarori 2026-12-03: medical → testing
    { key: 'qc', verified: null },
    { key: 'pt', verified: !/unverified/i.test(PT_LIMITS_REF) },
    { key: 'validation', verified: null },
    { key: 'form_test', text: 'form', form: 'rp_form_test_report', verified: null },
  ] },
  { id: 'medical', items: [
    { key: 'medical', method: 'MEDICAL', std: ['ISO_TS_20914'] },
    { key: 'qc', verified: null },                                  // egasi qarori 2026-12-03: Westgard — medical blokida HAM
    { key: 'qualitative', method: 'QUALITATIVE', std: ['AQA'] },
    { key: 'micro', method: 'MICRO', note: 'mt_beta_note' },
  ] },
]);

/**
 * Kirish sahifasining auditoriya bloklari.
 * @param {object} stats    landingStats() natijasi (shablonlar soni — `templates`; noma'lum bo'lsa '—')
 * @param {Array}  methods  methodCatalog() natijasi
 * @returns {{id:string, titleKey:string, items:{key:string, textKey:string, verified:boolean|null, beta:boolean,
 *            std:string, n:string|null, formKey:string|null, noteKey:string|null}[]}[]}
 *   Matn — `textKey` (i18n) + o'rinbosarlar `{std}`, `{n}`, `{form}`; "(tekshirilmagan)" belgisi — `verified === false`
 *   (BETA bo'lmasa); BETA nishoni va izohi (`noteKey`) — `beta`.
 */
export function audienceBlocks(stats, methods) {
  const st = stats || {};
  const byKey = new Map((Array.isArray(methods) ? methods : []).map(m => [m.key, m]));
  return AUDIENCE.map(b => ({
    id: b.id,
    titleKey: 'aud_b_' + b.id,
    items: b.items.filter(it => !it.method || byKey.has(it.method)).map(it => {
      const m = it.method ? byKey.get(it.method) : null;
      return {
        key: it.key,
        textKey: 'aud_i_' + (it.text || it.key),
        verified: m ? m.verified === true : (it.verified === undefined ? null : it.verified),
        beta: !!(m && m.beta),
        std: (it.std || []).map(k => LANDING_STD[k]).join(', '),
        n: it.stat ? (st[it.stat] === undefined ? '—' : String(st[it.stat])) : null,
        formKey: it.form || null,
        noteKey: it.note || null,
      };
    }),
  }));
}
