/* ═══════════════════════════════════════════════════════════════
   FLOW/MODEL.JS — P22-1 (audit 21.11.2026: UX-01, UX-02, UX-04): yagona "Yangi hisob" oqimining sof modeli.
   DOM yo'q — Node'da test qilinadi (tests/ui/flow.test.js). HISOB YO'Q: bu yerda faqat kiritish holati tartibga
   solinadi (parametrlar ro'yxati, jadval qatorlari soni).
   • P (parametrlar) — formuladan: mavjud parser tokenlari orqali (src/engine/parser.js::tokenize — o'zgartirilmagan).
   • N (qatorlar)   — jadvaldan: oxirgi to'ldirilgan qator + bitta bo'sh qator (bo'sh qator MAX_ROWS gacha).
     Excel / CSV dan qo'yish — mavjud src/ui/io/app.js::pasteGum (P05b); u qatorlarni o'zi uzaytiradi.
   Foydalanuvchi kiritgan qiymat hech qachon jimgina o'chirilmaydi: formulada qolmagan, lekin ma'lumoti bor parametr
   saqlanadi va `unused` ro'yxatida qaytadi (ekranda ogohlantirish + "olib tashlash" — foydalanuvchi qarori).
═══════════════════════════════════════════════════════════════ */
import { outputSettingsIn, OUTPUT_SETTINGS } from '../../engine/multivariate/lpu.js';

/** Jadval qatorlarining yuqori chegarasi (avvalgi `n` maydonining max qiymati bilan bir xil). */
export const MAX_ROWS = 100;
/** Formula bo'sh bo'lganda yagona parametr — to'g'ridan-to'g'ri o'lchash (y = x). */
export const DEFAULT_PARAM = 'x';

const blank = v => v === undefined || v === null || String(v).trim() === '';

/** "y = expr" → expr (src/engine/parser.js::splitFormula bilan bir xil qoida; bu yerda dvigatelga bog'liqliksiz). */
function exprOf(formula) {
  const src = String(formula || '').trim();
  const i = src.indexOf('=');
  return i === -1 ? src : src.slice(i + 1).trim();
}

/**
 * Formulalarda qatnashgan o'zgaruvchilar — birinchi uchrash tartibida.
 * Mavjud nomlar (`known`) parserga beriladi — "mV" kabi yozuv avvalgidek m·V deb o'qiladi; noma'lum so'z yangi
 * parametr bo'ladi (parser `unknown:<so'z>` xatosini beradi — shu so'z qo'shilib, qayta tokenlanadi).
 * @param {string[]} formulas  model formulalari ("y = …" yoki faqat ifoda)
 * @param {string[]} known     mavjud parametr nomlari
 * @param {(src:string, params:string[]) => {t:string, v:any}[]} tokenize  dvigatel tokenizatori
 * @returns {{ used: string[], added: string[], error: string|null }}
 */
export function formulaParams(formulas, known, tokenize) {
  const names = [...(known || [])];
  const used = [], added = [];
  for (const f of formulas || []) {
    const expr = exprOf(f);
    if (!expr) continue;
    let tokens = null;
    for (let guard = 0; guard < 64 && !tokens; guard++) {
      try { tokens = tokenize(expr, names); } catch (e) {
        const m = /^unknown:(.+)$/.exec(String((e && e.message) || ''));
        // yangi nom harf yoki "_" bilan boshlanadi (parser istalgan belgini qabul qiladi, lekin "#" kabi belgi — nom emas:
        // formula xato deb hisoblanadi va parametrlar o'zgarmaydi). Avval saqlangan nomlar (`known`) bu cheklovga tushmaydi.
        if (!m || !/^[\p{L}_]/u.test(m[1]) || names.includes(m[1])) return { used: [], added: [], error: m ? m[1] : 'syntax' };
        names.push(m[1]); added.push(m[1]);
      }
    }
    if (!tokens) return { used: [], added: [], error: 'syntax' };
    for (const t of tokens) if (t.t === 'var' && !used.includes(t.v)) used.push(t.v);
  }
  return { used, added: added.filter(a => used.includes(a)), error: null };
}

/** Parametrning foydalanuvchi kiritgan ma'lumoti bormi (kuzatuv yoki B tur manbasi)? */
export function hasData(state, param) {
  const st = state || {};
  if (((st.measurements || {})[param] || []).some(v => !blank(v))) return true;
  return (st.typeB || []).some(c => c && c.param === param);
}

/**
 * Formula o'zgargandan keyingi parametrlar ro'yxati.
 *  • formulada qatnashganlar — qoladi / qo'shiladi (formuladagi tartibda);
 *  • formulada yo'q va ma'lumotsiz — olib tashlanadi;
 *  • formulada yo'q, lekin ma'lumoti bor — QOLADI (`unused`), qarorni foydalanuvchi beradi;
 *  • formula bo'sh — ro'yxat o'zgarmaydi (bo'sh ro'yxat → ['x']).
 * Formula xato bo'lsa (`error`) — ro'yxat o'zgarmaydi.
 * @returns {{ params: string[], added: string[], removed: string[], unused: string[], error: string|null, changed: boolean }}
 */
export function syncParams(state, tokenize) {
  const st = state || {};
  const cur = Array.isArray(st.params) ? st.params : [];
  const formulas = [(st.model || {}).formula || ''].concat((Array.isArray(st.outputs) ? st.outputs.slice(1) : []).map(o => (o && o.formula) || ''));
  const same = { params: cur.length ? cur : [DEFAULT_PARAM], added: [], removed: [], unused: [], error: null, changed: !cur.length };
  if (!formulas.some(f => exprOf(f))) return same;
  const r = formulaParams(formulas, cur, tokenize);
  if (r.error) return { ...same, error: r.error };
  const unused = cur.filter(p => !r.used.includes(p) && hasData(st, p));
  const removed = cur.filter(p => !r.used.includes(p) && !unused.includes(p));
  const params = r.used.concat(unused);
  if (!params.length) return same;
  const changed = params.length !== cur.length || params.some((p, i) => p !== cur[i]);
  return { params, added: r.added, removed, unused, error: null, changed };
}

/** Kamida bitta parametrda qiymati bor oxirgi qator indeksi + 1 (0 — jadval bo'sh). */
export function usedRows(state) {
  const st = state || {};
  let used = 0;
  for (const p of st.params || []) {
    const a = (st.measurements || {})[p] || [];
    for (let i = a.length - 1; i >= used; i--) if (!blank(a[i])) { used = i + 1; break; }
  }
  return used;
}

/**
 * Jadval qatorlari soni: to'ldirilgan qatorlar + bitta bo'sh qator. Bo'sh qator faqat MAX_ROWS gacha qo'shiladi;
 * import / qo'yish bilan kelgan undan ortiq qatorlar (src/io/import.js::LIMITS.maxTableRows) hech qachon kesilmaydi.
 */
export function fitRows(state, max = MAX_ROWS) {
  const used = usedRows(state);
  return used >= max ? used : used + 1;
}

/**
 * P24: chiqishlar ro'yxatini yangilash va CHIQISHGA XOS SOZLAMALARNI bitta chiqish ↔ ko'p chiqish o'rtasida ko'chirish
 * (egasi qarorlari 2026-12-08). Ko'p chiqishli hisobda OUTPUT_SETTINGS (MPE, model turi, nominal, diapazon, CMC, qaror
 * qoidasi va chegaralari, fizik chegara) chiqishga xos — `outputs[j].settings`; umumiy `settings` dagi shu kalitlar
 * hisobga kirmaydi. Shuning uchun (barcha kalitlar uchun AYNAN bir xil qoida — yagona mexanizm):
 *   • bitta → ko'p chiqish: umumiy sozlamadagi qiymatlar birinchi chiqishga BIR MARTA ko'chadi (faqat u yerda qiymat bo'lmasa);
 *   • ko'p → bitta chiqish: birinchi chiqish sozlamalari umumiy sozlamaga qaytadi;
 *   • ko'p chiqish ichidagi tahrir (formula / birlik): birinchi chiqish sozlamalari saqlanadi, hech narsa ko'chmaydi.
 * Qiymatlar o'zgarmaydi va tekshirilmaydi. `decisionPreset` ko'chishi bayonot qoidasini o'zgartirmaydi: `decisionRule`
 * faqat foydalanuvchi tasdiqlagach yoziladi (P05b) — bu yerda hech qachon yaratilmaydi. "Qiymat bor" ta'rifi — dvigatelda
 * (outputSettingsIn; `modelKind: 'unknown'` — qiymat emas). Sof funksiya.
 * @returns {{ patch: object, moved: 'to_output'|'to_settings'|null, keys: string[] }}  keys — ko'chgan sozlamalar (OUTPUT_SETTINGS tartibida)
 */
export function outputsPatch(state, model, extras) {
  const st = state || {};
  const list = Array.isArray(extras) ? extras : [];
  const prev = Array.isArray(st.outputs) && st.outputs.length > 1 ? st.outputs : null;
  const copy = v => (v !== null && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
  const global = { ...(st.settings || {}) };
  const own = prev && prev[0] && prev[0].settings ? copy(prev[0].settings) : {};
  const first = { formula: (model && model.formula) || '', unit: (model && model.unit) || '' };
  const clear = k => { if (k === 'modelKind') global.modelKind = 'unknown'; else delete global[k]; };
  // P27a: hamroh kalit (hisobga kirmaydigan interfeys yorlig'i) asosiy kaliti bilan birga ko'chadi — alohida sanalmaydi
  const companion = (k, from, to) => { const c = OUTPUT_COMPANIONS[k]; if (c && from[c] !== undefined) { to[c] = copy(from[c]); delete from[c]; } };
  if (list.length) {
    let keys = [];
    if (!prev) {
      const has = outputSettingsIn(own);
      keys = outputSettingsIn(global).filter(k => !has.includes(k));
      for (const k of keys) { own[k] = copy(global[k]); clear(k); companion(k, global, own); }
    }
    if (Object.keys(own).length) first.settings = own;
    const patch = { outputs: [first].concat(list) };
    if (keys.length) patch.settings = global;
    return { patch, moved: keys.length ? 'to_output' : null, keys };
  }
  const keys = prev ? outputSettingsIn(own) : [];
  if (!keys.length) return { patch: { outputs: undefined }, moved: null, keys: [] };
  for (const k of keys) { global[k] = own[k]; companion(k, own, global); }
  return { patch: { outputs: undefined, settings: global }, moved: 'to_settings', keys };
}

/** Hamroh kalitlar: `cmcKey` — tanlangan CMC kattaligining nomi (faqat interfeys; hisobga kirmaydi) `cmcRows` bilan yuradi. */
export const OUTPUT_COMPANIONS = Object.freeze({ cmcRows: 'cmcKey' });
const OUTPUT_KEYS = new Set([...OUTPUT_SETTINGS, ...Object.values(OUTPUT_COMPANIONS)]);
/** Kalit chiqishga xosmi (OUTPUT_SETTINGS yoki uning hamrohi)? */
export const isOutputSetting = key => OUTPUT_KEYS.has(key);

/**
 * P27a: sozlamalarni YOZISH — yagona joy (B tur qadamidagi sozlamalar formasi, reestr CMC tanlovi, natija ekranidagi
 * qaror qoidasi tasdig'i va fizik chegara shundan foydalanadi; boshqa yozish yo'li yozilmaydi).
 *   • bitta chiqishli hisob: hamma kalit umumiy `settings` ga (avvalgi xatti-harakat — o'zgarmagan);
 *   • ko'p chiqishli hisob: chiqishga xos kalitlar (isOutputSetting) — `outputs[j].settings` ga, qolganlari — umumiy `settings` ga;
 *   • P27b: bir nechta noma'lumli oshkormas model — xuddi shu qoida, joyi `implicit.unknowns[j].settings` (outputTargets).
 * `undefined` qiymat — kalit olib tashlanadi; bo'sh qolgan `outputs[j].settings` obyekti qoldirilmaydi (eksport o'zgarmasligi uchun).
 * Qiymatlar tekshirilmaydi va o'zgartirilmaydi. Sof funksiya.
 * @param {object} state
 * @param {number} j        chiqish tartib raqami (bitta chiqishli hisobda e'tiborsiz)
 * @param {object} changes  { kalit: qiymat }
 * @returns {object} appState.set() uchun patch: { settings } va / yoki { outputs } / { implicit }
 */
/**
 * P27b: chiqishga xos sozlamalar SAQLANADIGAN ro'yxat (yagona ta'rif — settingsPatch / settingsView / forma shundan foydalanadi):
 *   • oshkor bo'lmagan model, bir nechta noma'lum — `implicit.unknowns` (dvigatel `unknowns[j].settings` ni o'qiydi);
 *   • ko'p chiqishli oshkor model — `outputs`;
 *   • bitta chiqish / bitta noma'lum — null (hamma sozlama umumiy `settings` da, avvalgidek).
 * @returns {{ kind: 'implicit'|'outputs', list: object[] }|null}
 */
export function outputTargets(state) {
  const st = state || {};
  if (st.implicit && typeof st.implicit === 'object') {
    const un = Array.isArray(st.implicit.unknowns) ? st.implicit.unknowns : [];
    return un.length > 1 ? { kind: 'implicit', list: un } : null;
  }
  return Array.isArray(st.outputs) && st.outputs.length > 1 ? { kind: 'outputs', list: st.outputs } : null;
}

export function settingsPatch(state, j, changes) {
  const st = state || {};
  const tg = outputTargets(st);
  const put = (target, k, v) => { if (v === undefined) delete target[k]; else target[k] = v; };
  const global = { ...(st.settings || {}) };
  const idx = tg ? Math.min(Math.max(Number(j) || 0, 0), tg.list.length - 1) : 0;
  const own = tg ? { ...(tg.list[idx].settings || {}) } : null;
  let touchedGlobal = false, touchedOwn = false;
  for (const [k, v] of Object.entries(changes || {})) {
    if (tg && isOutputSetting(k)) { put(own, k, v); touchedOwn = true; } else { put(global, k, v); touchedGlobal = true; }
  }
  const patch = {};
  if (touchedGlobal) patch.settings = global;
  if (touchedOwn) {
    const list = tg.list.map((o, i) => {
      if (i !== idx) return o;
      const next = { ...o };
      if (Object.keys(own).length) next.settings = own; else delete next.settings;
      return next;
    });
    if (tg.kind === 'implicit') patch.implicit = { ...st.implicit, unknowns: list }; else patch.outputs = list;
  }
  return patch;
}

/** Forma ko'rsatadigan sozlamalar: bitta chiqish — umumiy; ko'p chiqish / bir nechta noma'lum — umumiy (chiqishga xos kalitlarsiz) + j-chiqishniki. */
export function settingsView(state, j) {
  const st = state || {};
  const global = st.settings || {};
  const tg = outputTargets(st);
  if (!tg) return global;
  const view = {};
  for (const [k, v] of Object.entries(global)) if (!isOutputSetting(k)) view[k] = v;
  const o = tg.list[Math.min(Math.max(Number(j) || 0, 0), tg.list.length - 1)] || {};
  return { ...view, ...(o.settings || {}) };
}

/** Yangi (bo'sh) hisob holati — mavzu va til saqlanadi (appState ularni alohida saqlaydi). */
export function blankCalc() {
  return {
    n: 1, params: [DEFAULT_PARAM], measurements: { [DEFAULT_PARAM]: [''] }, typeA: {}, typeB: [], combined: null,
    model: { formula: '', unit: '' }, outputs: undefined, implicit: undefined, covB: {}, units: {}, template: null,
    settings: { paired: true, P: 0.9545, modelKind: 'unknown' }, directions: [], points: [], currentPoint: null,
    acceptances: {}, calcMeta: null,
  };
}

/** Hisob boshlanganmi (davom ettirish mumkinmi)? — kiritilgan kuzatuv, formula, B tur manbasi yoki shablon bor. */
export function hasSession(state) {
  const st = state || {};
  if (!Array.isArray(st.params) || !st.params.length) return false;
  return usedRows(st) > 0 || !!String((st.model || {}).formula || '').trim() || (st.typeB || []).length > 0 || !!st.template || (st.points || []).length > 0;
}

/**
 * Qadamdan keyingisiga o'tish mumkinmi? Faqat kiritish to'liqligini tekshiradi (hisob emas).
 * @param {'model'|'data'} step
 * @param {{ formulaOk: boolean, hasFormula: boolean, typeA: object }} facts  formulaOk — parser xatosiz o'qidi
 * @returns {null|'need_formula'|'bad_formula'|'need_data'}
 */
export function stepBlocker(step, state, facts) {
  const st = state || {};
  const multi = (st.params || []).length > 1;
  if (!st.implicit) {
    if (multi && !facts.hasFormula) return 'need_formula';
    if (facts.hasFormula && !facts.formulaOk) return 'bad_formula';
  }
  if (step === 'data' && (st.params || []).some(p => !(facts.typeA || {})[p])) return 'need_data';
  return null;
}
