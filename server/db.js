/* ═══════════════════════════════════════════════════════════════
   SERVER/DB.JS — o'z serverdagi baza (SQLite, node:sqlite — tashqi bog'liqliksiz).
   ─────────────────────────────────────────────────────────────
   1-qadam (Firebase → o'z server, 2026-12-21): faqat tashrif hisoblagichi — `stats` jadvalida BITTA qator `site`:
   ikkita butun son (visitors, views). IP, userAgent, sahifa manzili, shaxsiy ma'lumot YOZILMAYDI (CLAUDE.md).
   Firestore'dan ko'chirish — `importStats` (bir marta: eksport fayli xeshi `imports` jadvalida).
═══════════════════════════════════════════════════════════════ */
import { DatabaseSync } from 'node:sqlite';

export const SCHEMA_VERSION = 1;

const MIGRATIONS = [
  // 1 — tashrif hisoblagichi va import izi
  `CREATE TABLE stats (
     id TEXT PRIMARY KEY CHECK (id = 'site'),
     visitors INTEGER NOT NULL DEFAULT 0 CHECK (visitors >= 0),
     views INTEGER NOT NULL DEFAULT 0 CHECK (views >= 0)
   );
   INSERT INTO stats (id, visitors, views) VALUES ('site', 0, 0);
   CREATE TABLE imports (
     sha256 TEXT PRIMARY KEY,
     source TEXT NOT NULL,
     at TEXT NOT NULL
   );`,
];

/** @param {string} file — fayl yo'li yoki ':memory:' */
export function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_version (v INTEGER NOT NULL)');
  const row = db.prepare('SELECT v FROM schema_version').get();
  let v = row ? row.v : 0;
  if (!row) db.prepare('INSERT INTO schema_version (v) VALUES (0)').run();
  if (v > MIGRATIONS.length) throw new Error(`db_schema_newer: ${v} > ${MIGRATIONS.length}`);
  while (v < MIGRATIONS.length) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[v]);
      v += 1;
      db.prepare('UPDATE schema_version SET v = ?').run(v);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return db;
}

export function getStats(db) {
  const r = db.prepare("SELECT visitors, views FROM stats WHERE id = 'site'").get();
  return { visitors: Number(r.visitors), views: Number(r.views) };
}

/** Bitta tashrif: views +1, yangi brauzer bo'lsa visitors +1 (Firestore qoidasidagi "faqat +1" bilan bir xil). */
export function hit(db, visitor) {
  db.prepare("UPDATE stats SET views = views + 1, visitors = visitors + ? WHERE id = 'site'").run(visitor ? 1 : 0);
  return getStats(db);
}

/**
 * Firestore `stats/site` qiymatlarini QO'SHISH (server o'zi sanaganlari yo'qolmaydi). Bir eksport fayli — bir marta.
 * @returns {{imported:boolean, stats:{visitors:number, views:number}}}
 */
export function importStats(db, { sha256, source, visitors, views, at }) {
  for (const [k, n] of [['visitors', visitors], ['views', views]]) {
    if (!Number.isSafeInteger(n) || n < 0) throw new Error(`import_bad_value: ${k}`);
  }
  if (!/^[0-9a-f]{64}$/.test(String(sha256))) throw new Error('import_bad_hash');
  db.exec('BEGIN');
  try {
    const seen = db.prepare('SELECT 1 FROM imports WHERE sha256 = ?').get(sha256);
    if (seen) { db.exec('ROLLBACK'); return { imported: false, stats: getStats(db) }; }
    db.prepare("UPDATE stats SET visitors = visitors + ?, views = views + ? WHERE id = 'site'")
      .run(visitors, Math.max(views, visitors));
    db.prepare('INSERT INTO imports (sha256, source, at) VALUES (?, ?, ?)').run(sha256, String(source), String(at));
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return { imported: true, stats: getStats(db) };
}
