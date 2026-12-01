/* ═══════════════════════════════════════════════════════════════
   SOURCES/SUGGEST.JS — o'xshash shablonlardan B tur manba TAKLIFI (P22-7, audit AI-02). SOF modul: DOM, window,
   tarmoq, saqlash yo'q. AI ishlatilmaydi — taklif faqat mavjud shablonlardan, deterministik.
   Natijada SON MAYDONI YO'Q (yarim kenglik, k, U — ko'chirilmaydi): manba qiymatsiz qo'shiladi, raqamni foydalanuvchi
   o'z sertifikati / pasportidan kiritadi (P11 dagi interpolyatsiya manbasi qoidasi kabi).
   Qoidalar:
     • o'xshash shablon — bir xil `evaluationMode` va kamida bitta umumiy kirish (belgi va birlik bo'yicha). Birlik qoidasi
       (egasi qarori 2026-12-01): IKKALA tomonda birlik bo'lsa — aniq mos kelishi shart (bo'shliqlar normallashtirilgan
       holda); biri yo'q bo'lsa — belgi bo'yicha moslanadi va taklif `unitUnchecked: true` ("birlik tekshirilmagan") bilan
       qaytadi. Hisobdagi birlik — Ma'lumotlar qadamidagi maydon (src/js/table.js, `state.units`);
     • tartib: APPROVED → REVIEWED → builtin DRAFT ("qoralama shablondan" belgisi — UI da); foydalanuvchining DRAFT,
       AI_DRAFT va RETIRED shablonlari qatnashmaydi; joriy hisobning o'z shabloni ham;
     • MPE qoidasi (CLAUDE.md; egasi qarori R-28 (1) c, 2026-11-30): kalibrlanayotgan asbob (`uutInput`) ga bog'langan
       va MPE kalit so'ziga tushgan yoki `kind: 'specification'` bo'lgan manba taklif qilinmaydi. Savolga javob
       berilmagan bo'lsa bunday manbalar `needsUut: true` bilan qaytadi — UI ularni qo'shishga yo'l qo'ymaydi.
       Boshqa kirishlardagi `specification` (etalon pasport xatosi) — ruxsat. Ikkinchi himoya — linter X1.
═══════════════════════════════════════════════════════════════ */
import { isMpeFlagged, UUT_NONE } from '../../templates/mpe.js';

export { UUT_NONE };
export const SUGGEST_SOURCE_ID = 'template_suggestion';
export const DEFAULT_MODE = 'GUM_BOTTOM_UP';

const str = v => (typeof v === 'string' ? v.trim() : '');
/** Birlikni solishtirish uchun: bo'shliqlar olib tashlanadi ("m / s" ≡ "m/s"); boshqa o'zgartirish yo'q (konversiya qilinmaydi). */
export const normUnit = u => str(u).replace(/\s+/g, '');
const tr = (text, lang) => (typeof text === 'string' ? text : (text && (text[lang] || text.en || text.uz)) || '');
const names = n => (typeof n === 'string' ? [n] : (n && typeof n === 'object' ? Object.values(n) : [])).map(x => str(x).toLowerCase()).filter(Boolean);

/** Tartib darajasi; -1 — qatnashmaydi. */
export function templateRank(tpl, builtin) {
  if (!tpl) return -1;
  if (tpl.status === 'APPROVED') return 0;
  if (tpl.status === 'REVIEWED') return 1;
  if (tpl.status === 'DRAFT' && builtin === true) return 2;
  return -1;
}

/** Hisobdagi kirishlar: [{ symbol, unit }] (state.params + state.units). */
export function stateInputs(state) {
  const st = state || {};
  const units = st.units && typeof st.units === 'object' ? st.units : {};
  return (Array.isArray(st.params) ? st.params : []).map(p => ({ symbol: str(p), unit: str(units[p]) })).filter(i => i.symbol);
}

/**
 * @param {object} state      hisob holati (calc-state/v2): params, units, typeB, template?
 * @param {{template:object, builtin:boolean}[]} templates  mavjud shablonlar (builtin — ichki shablon belgisi)
 * @param {{lang?:string, uutInput?:string, evaluationMode?:string}} [opts]
 *   uutInput — "Qaysi kirish — kalibrlanayotgan asbob?" javobi: kirish belgisi, UUT_NONE yoki berilmagan (javobsiz)
 * @returns {{input:string, name:string, kind:string, distribution:string, fromTemplate:{id:string, status:string}, needsUut?:true, unitUnchecked?:true}[]}
 */
export function suggestSources(state, templates, opts = {}) {
  const st = state || {};
  const lang = ['uz', 'ru', 'en'].includes(opts.lang) ? opts.lang : 'en';
  const mode = str(opts.evaluationMode) || DEFAULT_MODE;
  const inputs = stateInputs(st);
  const own = st.template && str(st.template.id);
  const uut = typeof opts.uutInput === 'string' && opts.uutInput ? opts.uutInput : '';
  const have = new Set((Array.isArray(st.typeB) ? st.typeB : []).flatMap(b => names(b && b.name).map(n => str(b.param || b.input) + '|' + n)));
  const list = (Array.isArray(templates) ? templates : [])
    .map((e, i) => ({ tpl: e && e.template, rank: templateRank(e && e.template, e && e.builtin), i }))
    .filter(e => e.rank >= 0 && e.tpl.evaluationMode === mode && str(e.tpl.id) !== own)
    .sort((a, b) => a.rank - b.rank || a.i - b.i);
  const out = [], seen = new Set();
  for (const { tpl } of list) {
    // kirish → birlik tekshirilganmi (true — ikkala tomonda birlik bor va mos; false — biri yo'q, belgi bo'yicha)
    const common = new Map();
    for (const ti of Array.isArray(tpl.inputs) ? tpl.inputs : []) {
      const si = inputs.find(x => x.symbol === str(ti.symbol));
      if (!si) continue;
      const a = normUnit(si.unit), b = normUnit(ti.unit);
      if (a && b && a !== b) continue;                                     // ikkala birlik bor va farq qiladi — umumiy kirish emas
      common.set(si.symbol, !!(a && b));
    }
    if (!common.size) continue;
    for (const s of Array.isArray(tpl.typeBSources) ? tpl.typeBSources : []) {
      const input = str(s && s.input);
      if (!common.has(input)) continue;
      const all = names(s.name);
      const name = str(tr(s.name, lang));
      if (!name || all.some(n => have.has(input + '|' + n))) continue;
      const flagged = isMpeFlagged(s);
      if (flagged && uut === input) continue;                              // kalibrlanayotgan asbobning MPE si — hech qachon
      const key = input + '|' + name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const item = { input, name, kind: str(s.kind), distribution: str(s.distribution), fromTemplate: { id: str(tpl.id), status: str(tpl.status) } };
      if (flagged && !uut) item.needsUut = true;                           // javob berilmaguncha qo'shib bo'lmaydi
      if (!common.get(input)) item.unitUnchecked = true;                   // birlik tekshirilmagan (biri ko'rsatilmagan)
      out.push(item);
    }
  }
  return out;
}

/** Taklifdan B tur manba yozuvi (appState.addTypeBComponent uchun): QIYMATSIZ — `halfWidth: ''`. */
export function toTypeB(item) {
  return { name: item.name, param: item.input, halfWidth: '', distribution: item.distribution || 'rect', k: 2, sensitivity: 1, unit: '', sourceId: SUGGEST_SOURCE_ID };
}
