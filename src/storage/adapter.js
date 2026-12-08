/* ═══════════════════════════════════════════════════════════════
   ADAPTER.JS — StorageAdapter interfeysi (P04; docs/prompts P11 §1).
   Ma'lumot turlari (store): hisoblar, shablonlar, sozlamalar, reestrlar (P11), audit, meta.
   Amalga oshirishlar: LocalAdapter (IndexedDB, ./local-adapter.js), RemoteAdapter
   (REST skeleti, ./remote-adapter.js — server P15 da).
   Barcha usullar Promise qaytaradi. Yozish usullari (save/remove) audit yozuvini o'zi qo'shadi.
   Shaxsiy ma'lumot (F.I.Sh., telefon, email, STIR) bu qatlamga yozilmaydi (CLAUDE.md):
   audit `actor` maydoni — login yoki rol, ism emas.
═══════════════════════════════════════════════════════════════ */

/** Store nomi → kalit (keyPath) */
export const STORES = Object.freeze({
  calculations: 'id',            // P26: { id, format: 'calc-doc/1', seriesId, revision, title, mode, doc, … } — ./calculations.js; avvalgi: 'calc-state/v2'
  templates: ['id', 'version'],  // uc-template/1 (har bir versiya alohida yozuv)
  settings: 'key',               // { key: 'lab', value: {P, kMethod, nuRule, rounding, decisionRule, secondOrder, cmcMode, ciMethod} }
  registries: 'id',              // etalonlar reestri va h.k. (P11)
  pt: 'id',                      // malaka sinovlari seriyalari (P12; IndexedDB v2)
  validation: 'id',              // usul validatsiyasi to'plamlari (P12; IndexedDB v2)
  ai_exchange: 'id',             // P14: ai.html ("o'z kaliti" rejimi) bilan vaqtinchalik almashinuv (IndexedDB v3). Eksportga KIRMAYDI, auditga yozilmaydi
  audit: 'seq',                  // append-only (./audit.js)
  meta: 'key',                   // migratsiyalar holati va h.k.
});
export const DATA_STORES = ['calculations', 'templates', 'settings', 'registries', 'pt', 'validation', 'meta'];

/** Yozuv kaliti (compound kalit — massiv) */
export function keyOf(store, obj) {
  const kp = STORES[store];
  if (!kp) throw new Error('unknown_store:' + store);
  return Array.isArray(kp) ? kp.map(k => obj[k]) : obj[kp];
}

export class StorageAdapter {
  /** @returns {Promise<this>} */
  async open() { throw new Error('not_implemented'); }
  async close() {}
  /** @returns {Promise<object|undefined>} */
  async get(store, key) { throw new Error('not_implemented'); }
  /** @returns {Promise<object[]>} kalit bo'yicha tartiblangan */
  async list(store) { throw new Error('not_implemented'); }
  /** Yozish + audit ('create' | 'update'). ctx: { actor, reason, action? } */
  async save(store, obj, ctx = {}) { throw new Error('not_implemented'); }
  /** O'chirish + audit ('delete'; asl qiymat audit `before` da saqlanadi; `ctx.summary` berilsa — o'rniga shu qisqa tavsif, P26) */
  async remove(store, key, ctx = {}) { throw new Error('not_implemented'); }
  /** Audit yozuvini qo'shish (faqat qo'shish) */
  async appendAudit(ev) { throw new Error('not_implemented'); }
  async listAudit() { throw new Error('not_implemented'); }
  /** @returns {Promise<{ok, count, brokenAt, reason}>} */
  async verifyAudit() { throw new Error('not_implemented'); }
  /** Eksport/import uchun xom yozuvlar (audit qo'shilmaydi) */
  async rawList(store) { return this.list(store); }
  async rawPutAll(store, records) { throw new Error('not_implemented'); }
  /** Auditsiz o'chirish — faqat vaqtinchalik (eksport qilinmaydigan) omborlar uchun (P14: ai_exchange) */
  async rawRemove(store, key) { throw new Error('not_implemented'); }
  async clearAll() { throw new Error('not_implemented'); }
}
