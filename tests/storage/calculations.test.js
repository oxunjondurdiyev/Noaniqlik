/* P26: saqlangan hisoblar — U-01 (ilovaning o'z holati "eski versiya" deb ko'chirilmaydi), sxema 3 → 4,
   ish (seriya) / versiya, nomlash va o'chirish auditi (mazmunsiz — egasi qarori Q-26c).
   Ref: ISO/IEC 17025:2017 §7.5.2 (unverified — standart repoda yo'q): avvalgi versiya o'zgarmaydi va yo'qolmaydi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { IDBFactory } = require('fake-indexeddb');
const S = require('../../src/storage/index.js');
const { evaluate, ENGINE_VERSION } = require('../../src/engine/index.js');
const { buildCalcDoc, parseCalcDoc, serializeCalcDoc, reproduce, MODES } = require('../../src/io/calc-json.js');

let n = 0;
async function fresh() { return new S.LocalAdapter({ indexedDB: new IDBFactory(), name: 'uc-calc-' + (++n) }).open(); }
class MemLS {
  constructor(o = {}) { this.m = new Map(Object.entries(o)); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const root = path.join(__dirname, '../..');
const fixture = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
/* src/js/state.js — klassik skript: haqiqiy fayl, berilgan localStorage bilan */
function loadState(ls) {
  const win = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src/js/state.js'), 'utf8'), { window: win, localStorage: ls, JSON, Array, Object, Date, Math, String });
  return win.appState;
}
const SPEC = { params: ['a', 'b'], measurements: { a: ['10.1', '10.2', '10.3'], b: ['2.0', '2.1', '1.9'] }, typeB: [], model: { formula: 'a*b', unit: 'm' }, settings: { P: 0.9545, modelKind: 'unknown' } };
async function docOf(spec = SPEC, extra = {}) {
  return buildCalcDoc({ id: 'calc-test', createdAt: '2026-12-08T00:00:00.000Z', input: spec, result: evaluate(spec), ...extra });
}

/* ── U-01 ── */
test('U-01 (a): toza profil — ilova yozgan holat "eski versiya" emas: ko\'chirilmaydi, zaxira / belgi / yozuv yo\'q', async () => {
  const ls = new MemLS();
  const app = loadState(ls);
  assert.equal(app.get('stateOrigin'), S.STATE_ORIGIN, 'state.js va migrate.js belgisi bir xil');
  app.set({ theme: 'light' });                                  // ilova birinchi marta yozadi (til, mavzu …)
  assert.ok(ls.getItem(S.LEGACY_KEY), 'holat aynan shu kalitga yoziladi');
  const db = await fresh();
  const r = await S.migrateLegacy(ls, db);
  assert.equal(r.status, 'current');
  assert.deepEqual(await db.list('calculations'), []);
  assert.equal(await db.get('meta', S.MIGRATION_KEY), undefined);
  assert.equal(ls.getItem(S.BACKUP_KEY), null);
  assert.deepEqual(await db.listAudit(), []);
  app.reset();                                                  // "Yangi hisob" — belgi saqlanadi
  assert.equal(JSON.parse(ls.getItem(S.LEGACY_KEY)).stateOrigin, S.STATE_ORIGIN);
  assert.equal((await S.migrateLegacy(ls, db)).status, 'current');
});

test('U-01 (b), (c): P04 gacha bo\'lgan haqiqiy uc_state_v2 — ilova uni o\'qib, qayta yozgandan keyin ham avvalgidek ko\'chiriladi; ikkinchi marta takrorlanmaydi', async () => {
  const raw = fixture('uc_state_v2.density.json');
  assert.equal(JSON.parse(raw).stateOrigin, undefined, 'eski ma\'lumotda belgi yo\'q');
  const ls = new MemLS({ [S.LEGACY_KEY]: raw });
  const app = loadState(ls);
  app.set({ lang: 'uz' });                                      // migratsiyadan OLDIN ilova holatni qayta yozadi
  assert.equal(JSON.parse(ls.getItem(S.LEGACY_KEY)).stateOrigin, undefined, 'eski holatga belgi qo\'shilmaydi');
  app.reset();
  assert.equal(JSON.parse(ls.getItem(S.LEGACY_KEY)).stateOrigin, undefined);
  ls.setItem(S.LEGACY_KEY, raw);
  const db = await fresh();
  const r = await S.migrateLegacy(ls, db, { at: '2026-12-08T00:00:00Z' });
  assert.equal(r.status, 'migrated');
  assert.equal(ls.getItem(S.BACKUP_KEY), raw);
  const rec = await db.get('calculations', S.LEGACY_CALC_ID);
  assert.deepEqual(rec.state.measurements, JSON.parse(raw).measurements);
  const again = await S.migrateLegacy(ls, db);
  assert.equal(again.status, 'already');
  assert.equal((await db.list('calculations')).length, 1);
  // allaqachon ko'chirilgan profil: ilova keyin belgili holat yozsa ham hech narsa o'zgarmaydi (soxta yozuv o'chirilmaydi ham)
  const mark = await db.get('meta', S.MIGRATION_KEY);
  ls.setItem(S.LEGACY_KEY, JSON.stringify({ ...JSON.parse(raw), stateOrigin: S.STATE_ORIGIN }));
  assert.equal((await S.migrateLegacy(ls, db)).status, 'already');
  assert.deepEqual(await db.get('meta', S.MIGRATION_KEY), mark);
  assert.deepEqual(await db.get('calculations', S.LEGACY_CALC_ID), rec);
});

/* ── sxema 3 → 4 ── */
test('sxema 3 → 4: eski GUM yozuvlari mazmuni o\'zgarmaydi; har biri alohida ish (Q-26b), nom va updatedAt — null; idempotent', async () => {
  const db = await fresh();
  const state = { ...SPEC };
  const old = [
    { id: 'calc-a', format: 'calc-state/v2', schema: 3, state, result: evaluate(state), engineVersion: ENGINE_VERSION, templateRef: null, createdAt: '2026-11-01T10:00:00.000Z' },
    { id: 'calc-b', format: 'calc-state/v2', schema: 3, state, result: evaluate(state), engineVersion: '2.0.0', templateRef: { id: 'T-03', version: '0.1.0' }, createdAt: '2026-11-02T10:00:00.000Z', copyOf: 'calc-a' },
    { id: S.LEGACY_CALC_ID, format: 'calc-state/v2', schema: 3, state, createdAt: '2026-11-03T00:00:00.000Z', updatedAt: '2026-11-03T00:00:00.000Z' },
  ];
  await db.rawPutAll('calculations', old);
  await db.rawPutAll('meta', [{ key: S.SCHEMA_KEY, calcState: 3, registry: 1 }]);
  const r = await S.migrateSchema(db, { at: '2026-12-08T00:00:00.000Z' });
  assert.deepEqual([r.status, r.from, r.to, r.changed], ['migrated', 3, 4, 3]);
  for (const o of old) {
    const rec = await db.get('calculations', o.id);
    assert.deepEqual([rec.schema, rec.seriesId, rec.revision, rec.title, rec.mode], [4, o.id, 1, null, 'GUM']);
    assert.equal(rec.updatedAt, o.updatedAt === undefined ? null : o.updatedAt);
    const { schema, seriesId, revision, title, mode, updatedAt, ...rest } = rec;
    const { schema: s0, updatedAt: u0, ...orig } = o;
    assert.deepEqual(rest, orig, 'qolgan hamma narsa aynan o\'zi');
  }
  assert.equal(S.listCalcSeries(await db.list('calculations')).length, 3, 'hech biri birlashtirilmagan / o\'chirilmagan');
  assert.equal((await S.migrateSchema(db)).status, 'already');
  assert.equal((await db.verifyAudit()).ok, true);
  // sxema belgisisiz o'qilganda ham (viewOfRecord) — o'sha maydonlar; buzuq yozuv ro'yxatga kirmaydi
  const v = S.viewOfRecord(old[1]);
  assert.deepEqual([v.seriesId, v.revision, v.title, v.updatedAt, v.mode, v.templateId, v.kind, v.copy], ['calc-b', 1, null, null, 'GUM', 'T-03', 'state', true]);
  assert.equal(S.viewOfRecord({ id: 'raw-1', format: 'raw', raw: '{' }), null);
  assert.equal(S.modeOfRecord({ id: 'x', format: 'calc-state/v2', state: {}, result: { mode: 'MULTIVARIATE' } }), 'MULTIVARIATE');
});

/* ── ish va versiyalar ── */
test('versiya: qayta saqlash YANGI yozuv yaratadi (o\'sha seriesId, revision + 1); avvalgi versiya bayt darajasida o\'zgarmaydi', async () => {
  const db = await fresh();
  const d1 = await docOf();
  const r1 = await S.saveCalcRevision(db, { doc: d1, title: '  Zichlik   namunasi ', role: 'admin', at: '2026-12-08T10:00:00.000Z', id: 'calc-r1' });
  assert.deepEqual([r1.seriesId, r1.revision, r1.title, r1.mode, r1.savedBy, r1.format, r1.schema], ['calc-r1', 1, 'Zichlik namunasi', 'GUM', 'admin', 'calc-doc/1', 4]);
  assert.deepEqual(r1.summary, { formula: 'a*b', params: ['a', 'b'], points: 0 });
  const before = JSON.stringify(await db.get('calculations', 'calc-r1'));
  const spec2 = { ...SPEC, measurements: { ...SPEC.measurements, a: ['10.1', '10.2', '10.4'] } };
  const r2 = await S.saveCalcRevision(db, { doc: await docOf(spec2), seriesId: 'calc-r1', role: 'employee', at: '2026-12-08T11:00:00.000Z', id: 'calc-r2' });
  assert.deepEqual([r2.seriesId, r2.revision, r2.title, r2.updatedAt], ['calc-r1', 2, 'Zichlik namunasi', '2026-12-08T11:00:00.000Z']);
  assert.equal(JSON.stringify(await db.get('calculations', 'calc-r1')), before, 'avvalgi versiya o\'zgarmagan');
  assert.notEqual(r2.doc.hash, r1.doc.hash);
  const series = S.listCalcSeries(await db.list('calculations'));
  assert.equal(series.length, 1, 'bir ish — bitta qator');
  assert.deepEqual([series[0].count, series[0].latest.id, series[0].revisions.map(v => v.revision)], [2, 'calc-r2', [2, 1]]);
  assert.deepEqual((await db.listAudit()).map(e => [e.action, e.actor]), [['save', 'admin'], ['revise', 'employee']]);
  await assert.rejects(() => S.saveCalcRevision(db, { doc: d1, seriesId: 'yo\'q' }), /calc_series_not_found/);
  await assert.rejects(() => S.saveCalcRevision(db, { doc: { format: 'x' } }), /calc_save_bad_doc/);
  assert.deepEqual(S.CALC_MODES, MODES);
});

test('nomlash: versiya yaratilmaydi, mazmun va updatedAt o\'zgarmaydi, audit "rename"; nom tozalanadi', async () => {
  const db = await fresh();
  const doc = await docOf();
  await S.saveCalcRevision(db, { doc, title: 'A', at: '2026-12-08T10:00:00.000Z', id: 'calc-1' });
  await S.saveCalcRevision(db, { doc, seriesId: 'calc-1', at: '2026-12-08T11:00:00.000Z', id: 'calc-2' });
  const r = await S.renameCalcSeries(db, 'calc-1', ' Yangi\n nom ', { role: 'admin', at: '2026-12-08T12:00:00.000Z' });
  assert.deepEqual(r, { found: 2, changed: 2, title: 'Yangi nom' });
  const recs = await db.list('calculations');
  assert.equal(recs.length, 2);
  assert.deepEqual(recs.map(x => [x.title, x.revision, x.updatedAt]).sort(), [['Yangi nom', 1, '2026-12-08T10:00:00.000Z'], ['Yangi nom', 2, '2026-12-08T11:00:00.000Z']]);
  assert.ok(recs.every(x => x.doc.hash === doc.hash));
  assert.deepEqual((await db.listAudit()).slice(-2).map(e => [e.action, e.actor]), [['rename', 'admin'], ['rename', 'admin']]);
  assert.equal((await S.renameCalcSeries(db, 'calc-1', 'Yangi nom')).changed, 0);
  assert.equal(S.cleanTitle('   '), null);
  assert.equal(S.cleanTitle('x'.repeat(500)).length, S.TITLE_MAX);
});

test('o\'chirish (Q-26c): butun ish — barcha versiyalar; bitta versiya — faqat o\'zi; auditda nima / kim (rol) / qachon — MAZMUNSIZ', async () => {
  const db = await fresh();
  const doc = await docOf();
  await S.saveCalcRevision(db, { doc, title: 'Maxfiy nom', id: 'calc-1' });
  await S.saveCalcRevision(db, { doc, seriesId: 'calc-1', id: 'calc-2' });
  await S.saveCalcRevision(db, { doc, seriesId: 'calc-1', id: 'calc-3' });
  await S.saveCalcRevision(db, { doc, title: 'Boshqa', id: 'calc-9' });
  assert.equal(await S.removeCalcRevision(db, 'calc-2', { role: 'admin', at: '2026-12-08T12:00:00.000Z' }), true);
  assert.deepEqual((await db.list('calculations')).map(r => r.id).sort(), ['calc-1', 'calc-3', 'calc-9']);
  assert.equal(await S.removeCalcSeries(db, 'calc-1', { role: 'Ali Valiyev <a@b.c>' }), 2);
  assert.deepEqual((await db.list('calculations')).map(r => r.id), ['calc-9']);
  const del = (await db.listAudit()).filter(e => e.action === 'delete');
  assert.equal(del.length, 3);
  assert.deepEqual(del[0].before, { id: 'calc-2', seriesId: 'calc-1', revision: 2, mode: 'GUM', format: 'calc-doc/1', hash: doc.hash });
  assert.deepEqual([del[0].actor, del[0].at, del[0].after], ['admin', '2026-12-08T12:00:00.000Z', null]);
  assert.equal(del[1].actor, 'guest', 'rol emas (shaxsiy ma\'lumotga o\'xshash) qiymat yozilmaydi');
  const text = JSON.stringify(del);
  assert.ok(!text.includes('Maxfiy nom') && !text.includes('measurements') && !text.includes('"result"'), 'mazmun va nom audit "delete" yozuvida yo\'q');
  assert.equal((await db.verifyAudit()).ok, true);
  assert.equal(await S.removeCalcRevision(db, 'yo\'q'), false);
});

test('nusxa: yangi ish (yangi seriesId, revision 1), manba o\'zgarmaydi; P26 gacha yozuv ham nusxalanadi', async () => {
  const db = await fresh();
  const doc = await docOf();
  await S.saveCalcRevision(db, { doc, title: 'Asl', id: 'calc-1' });
  await S.saveCalcRevision(db, { doc, seriesId: 'calc-1', id: 'calc-2' });
  const c = await S.copyCalcRecord(db, 'calc-2', { id: 'calc-c' });
  assert.deepEqual([c.seriesId, c.revision, c.title, c.copyOf, c.doc.hash], ['calc-c', 1, 'Asl', 'calc-2', doc.hash]);
  await db.rawPutAll('calculations', [{ id: 'old', format: 'calc-state/v2', state: SPEC, result: evaluate(SPEC), createdAt: '2026-11-01T00:00:00.000Z' }]);
  const o = await S.copyCalcRecord(db, 'old', { id: 'calc-o', at: '2026-12-08T00:00:00.000Z' });
  assert.deepEqual([o.seriesId, o.revision, o.copyOf, o.format, o.updatedAt], ['calc-o', 1, 'old', 'calc-state/v2', '2026-12-08T00:00:00.000Z']);
  assert.equal(S.listCalcSeries(await db.list('calculations')).length, 4);
});

test('saralash: o\'zgartirilgan sana (updatedAt ?? createdAt), yangisi oldinda; import → saqlash → eksport bit darajasida bir xil', async () => {
  const db = await fresh();
  const doc = await docOf();
  await db.rawPutAll('calculations', [{ id: 'old', format: 'calc-state/v2', state: SPEC, createdAt: '2026-12-08T10:30:00.000Z' }]);
  await S.saveCalcRevision(db, { doc, id: 'calc-1', at: '2026-12-08T10:00:00.000Z' });
  await S.saveCalcRevision(db, { doc, id: 'calc-2', at: '2026-12-08T11:00:00.000Z' });
  await S.saveCalcRevision(db, { doc, seriesId: 'calc-1', id: 'calc-3', at: '2026-12-08T12:00:00.000Z' });
  assert.deepEqual(S.listCalcSeries(await db.list('calculations')).map(s => s.seriesId), ['calc-1', 'calc-2', 'old']);
  // fayl → saqlash → fayl: matn aynan bir xil; qayta hisob bit darajasida mos
  const text = serializeCalcDoc(doc);
  const parsed = await parseCalcDoc(text);
  const rep = reproduce(parsed, evaluate, ENGINE_VERSION);
  assert.equal(rep.identical, true);
  const rec = await S.saveCalcRevision(db, { doc: parsed.doc, check: 'identical', id: 'calc-imp' });
  const back = await db.get('calculations', rec.id);
  assert.equal(serializeCalcDoc(back.doc), text);
  assert.equal(S.viewOfRecord(back).check, 'identical');
  assert.equal(reproduce(await parseCalcDoc(serializeCalcDoc(back.doc)), evaluate, ENGINE_VERSION).identical, true);
});
