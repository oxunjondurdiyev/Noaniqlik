/* ═══════════════════════════════════════════════════════════════
   SERVER/DB.JS — o'z serverdagi baza (SQLite, node:sqlite — tashqi bog'liqliksiz).
   ─────────────────────────────────────────────────────────────
   4-sxema (2026-12-24): bloklash (blocked_at / delete_at) va amallar jurnali (account_log) — server/panel-accounts.js.
   3-sxema (2026-12-23): organizations.name — tashkilot nomi (ixtiyoriy, panel kiritadi).
   2-sxema (2-bosqich): users / organizations / employees / sessions / config — server/accounts.js.
   1-qadam (Firebase → o'z server, 2026-12-21): tashrif hisoblagichi — `stats` jadvalida BITTA qator `site`:
   ikkita butun son (visitors, views). IP, userAgent, sahifa manzili, shaxsiy ma'lumot YOZILMAYDI (CLAUDE.md).
   Firestore'dan ko'chirish — `importStats` (bir marta: eksport fayli xeshi `imports` jadvalida).
═══════════════════════════════════════════════════════════════ */
import { DatabaseSync } from 'node:sqlite';

export const SCHEMA_VERSION = 4;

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
  // 2 — kirish, tashkilotlar, xodimlar (Firebase Auth + Firestore organizations/employees/config o'rniga).
  // Maydonlar Firestore'dagilar bilan AYNAN bir xil (firestore.rules) — yangi shaxsiy maydon YO'Q; email saqlanmaydi.
  `CREATE TABLE users (
     id TEXT PRIMARY KEY,
     login TEXT NOT NULL UNIQUE,
     pass TEXT,
     role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin', 'employee')),
     org_id TEXT,
     created_at TEXT NOT NULL
   );
   CREATE TABLE organizations (
     id TEXT PRIMARY KEY,
     inn TEXT NOT NULL, phone TEXT NOT NULL, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
     login TEXT NOT NULL,
     employee_count INTEGER,
     plan TEXT NOT NULL,
     active INTEGER NOT NULL CHECK (active IN (0, 1)),
     payment_status TEXT NOT NULL,
     registered_at TEXT, consent_version TEXT, consent_at TEXT,
     requested_plan TEXT, plan_expiry TEXT, paid_at TEXT, activated_at TEXT
   );
   CREATE TABLE employees (
     id TEXT PRIMARY KEY,
     org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
     name TEXT NOT NULL, role TEXT, phone TEXT,
     login TEXT NOT NULL,
     created_at TEXT,
     active INTEGER NOT NULL CHECK (active IN (0, 1))
   );
   CREATE INDEX employees_org ON employees (org_id);
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at INTEGER NOT NULL,
     expires_at INTEGER NOT NULL
   );
   CREATE INDEX sessions_user ON sessions (user_id);
   CREATE TABLE config (key TEXT PRIMARY KEY, json TEXT NOT NULL);
   CREATE TABLE fb_hash_config (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     signer_key TEXT NOT NULL, salt_separator TEXT NOT NULL,
     rounds INTEGER NOT NULL, mem_cost INTEGER NOT NULL
   );`,
  // 3 — tashkilot nomi (egasi so'rovi, 2026-12-23). Faqat ustun qo'shiladi: mavjud qatorlar o'zgarmaydi, qiymati NULL
  // (nom avval hech qayerda yig'ilmagan); boshqaruv paneli kiritadi. Shaxsiy ma'lumot emas.
  `ALTER TABLE organizations ADD COLUMN name TEXT;`,
  // 4 — bloklash va o'chirish (egasi qarori, 2026-12-24). Faqat qo'shiladi: mavjud qatorlarda NULL — bloklanmagan.
  // delete_at — butunlay o'chadigan vaqt (ISO, UTC). Jurnalda shaxsiy ma'lumot YO'Q (actor — panel foydalanuvchisi UUID si).
  `ALTER TABLE organizations ADD COLUMN blocked_at TEXT;
   ALTER TABLE organizations ADD COLUMN delete_at TEXT;
   ALTER TABLE employees ADD COLUMN blocked_at TEXT;
   ALTER TABLE employees ADD COLUMN delete_at TEXT;
   CREATE TABLE account_log (
     id INTEGER PRIMARY KEY,
     at TEXT NOT NULL,
     action TEXT NOT NULL CHECK (action IN ('block', 'restore', 'delete', 'auto-delete')),
     role TEXT NOT NULL,
     account_id TEXT NOT NULL,
     actor TEXT
   );`,
];

/** @param {string} file — fayl yo'li yoki ':memory:' */
export function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000; PRAGMA secure_delete = ON;');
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
