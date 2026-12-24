/* ═══════════════════════════════════════════════════════════════
   SERVER/PANEL-ACCOUNTS.JS — boshqaruv paneli: hisoblar ro'yxati, bloklash, qaytarish, butunlay o'chirish.
   ─────────────────────────────────────────────────────────────
   Egasi qarori (2026-12-24): "Avval bloklash, keyin o'chirish". Shartnoma — deploy/server/README.md §4b (/api/v1/panel/accounts).
   • Hisob — tashkilot (admini bilan) yoki xodim; super-admin ro'yxatda yo'q va unga amal qo'llanmaydi.
   • Bloklash — `active` dan ALOHIDA belgi (blocked_at / delete_at): kirish darhol yopiladi, BLOCK_DAYS kundan keyin o'chadi.
     To'lov, "Faollashtirish" yoki tashkilot admini uni ochmaydi — faqat `restoreAccount`; boshqa maydonlarga tegilmaydi.
   • O'chirish — yozuv, kirish hisoblari, sessiyalar (tashkilotda xodimlar ham) bitta tranzaksiyada; login bo'shaydi.
   • Jurnal (account_log) — faqat amal, rol, ID, vaqt va panel foydalanuvchisi UUID si; ism / login YO'Q; LOG_DAYS kun saqlanadi.
═══════════════════════════════════════════════════════════════ */
import { ApiError, tx } from './accounts.js';

export const BLOCK_DAYS = 30;
export const LOG_DAYS = 90;
export const PAGE_SIZE = 25;
const DAY_MS = 86400000;
const TABLE = { org: 'organizations', employee: 'employees' };
const ROLE = { org: 'Tashkilot', employee: 'Xodim' };
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const ORG_BLOCKED = 'Xodimning tashkiloti bloklangan, amalni tashkilot hisobida bajaring.';
const iso = ms => new Date(ms).toISOString();
const fail = (status, code, extra) => { throw new ApiError(status, code, extra); };

// Bazada — kun (YYYY-MM-DD) yoki bo'sh; shartnomada — ISO UTC.
function isoDate(v) {
  const t = v ? Date.parse(v) : NaN;
  return Number.isNaN(t) ? null : iso(t);
}

/* ─── O'qish ─── */
const SELECT = `
  SELECT 'org' AS kind, o.id, o.id AS org_id, trim(o.first_name || ' ' || o.last_name) AS name, o.login, o.name AS org_name,
         o.registered_at AS created, o.blocked_at, o.delete_at, NULL AS org_blocked_at, NULL AS org_delete_at,
         (SELECT COUNT(*) FROM employees x WHERE x.org_id = o.id) AS affects
    FROM organizations o
  UNION ALL
  SELECT 'employee', e.id, e.org_id, e.name, e.login, COALESCE(o.name, trim(o.first_name || ' ' || o.last_name)),
         e.created_at, e.blocked_at, e.delete_at, o.blocked_at, o.delete_at, 0
    FROM employees e JOIN organizations o ON o.id = e.org_id`;

function toJson(r) {
  // Bloklangan tashkilot xodimi ham bloklangan; ikkalasi bloklangan bo'lsa — ertaroq o'chish vaqti.
  const deletes = [r.delete_at, r.org_delete_at].filter(Boolean).sort();
  return {
    id: r.id, name: r.name || null, hint: r.login, role: ROLE[r.kind], org: r.org_name || null,
    state: r.blocked_at || r.org_blocked_at ? 'blocked' : 'active',
    createdAt: isoDate(r.created), blockedAt: r.blocked_at || r.org_blocked_at || null, deleteAt: deletes[0] || null, deletedAt: null,
    affects: r.affects, protected: r.org_blocked_at ? ORG_BLOCKED : null,
  };
}
function find(db, id) {
  const r = db.prepare(`SELECT * FROM (${SELECT}) WHERE id = ?`).get(String(id));
  return r || fail(404, 'account_not_found');
}
const deletedRows = (db, now) => db.prepare(
  "SELECT account_id, role, at FROM account_log WHERE action IN ('delete', 'auto-delete') AND at > ? ORDER BY id DESC").all(iso(now - LOG_DAYS * DAY_MS));

const fold = s => String(s ?? '').toLowerCase().replace(/[ʻʼ‘’`]/g, "'");
/** Solishtirish: yo'nalish `dir`, null — har doim oxirida, tenglikda — ID. */
const by = (key, dir) => (a, b) => {
  if (a[key] !== b[key]) {
    if (a[key] === null) return 1;
    if (b[key] === null) return -1;
    return a[key] < b[key] ? -dir : dir;
  }
  return a.id < b.id ? -1 : 1;
};
function int(v, def, max) {
  if (v === null) return def;
  const n = /^\d{1,9}$/.test(v) ? Number(v) : 0;
  return n >= 1 && n <= max ? n : fail(400, 'bad_field');
}

/** @param {URLSearchParams} params — state, q, page, size */
export function listAccounts(db, params, now) {
  const state = params.get('state') || null;
  const q = fold((params.get('q') || '').trim());
  if ((state && !['active', 'blocked', 'deleted'].includes(state)) || q.length > 100) fail(400, 'bad_field');
  const page = int(params.get('page'), 1, 1e9), size = int(params.get('size'), PAGE_SIZE, 100);
  const all = db.prepare(SELECT).all().map(toJson);
  const gone = deletedRows(db, now);
  const blocked = all.filter(a => a.state === 'blocked').length;
  let rows;
  if (state === 'deleted') {
    // Shaxsni ko'rsatadigan narsa qolmagan — qidiruvga hech biri mos kelmaydi.
    rows = q ? [] : gone.map(r => ({ id: r.account_id, name: null, hint: null, role: r.role, org: null, state: 'deleted',
      createdAt: null, blockedAt: null, deleteAt: null, deletedAt: r.at, affects: 0, protected: null }));
  } else {
    rows = all.filter(a => (!state || a.state === state) && (!q || [a.name, a.hint, a.org].some(v => fold(v).includes(q))))
      .sort(state === 'blocked' ? by('deleteAt', 1) : by('createdAt', -1));
  }
  return { version: 1, found: rows.length, counts: { active: all.length - blocked, blocked, deleted: gone.length },
    accounts: rows.slice((page - 1) * size, page * size) };
}

/* ─── Amallar ─── */
function log(db, action, r, actor, now) {
  db.prepare('INSERT INTO account_log (at, action, role, account_id, actor) VALUES (?, ?, ?, ?, ?)')
    .run(iso(now), action, ROLE[r.kind], r.id, UUID_RE.test(String(actor)) ? String(actor).toLowerCase() : null);
}
const guard = r => { if (r.org_blocked_at) fail(409, 'refused', { message: ORG_BLOCKED }); };

/** Takroriy bloklash muddatni yangilamaydi. */
export function blockAccount(db, id, actor, now) {
  return tx(db, () => {
    const r = find(db, id);
    guard(r);
    if (!r.blocked_at) {
      db.prepare(`UPDATE ${TABLE[r.kind]} SET blocked_at = ?, delete_at = ? WHERE id = ?`).run(iso(now), iso(now + BLOCK_DAYS * DAY_MS), r.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?1 OR user_id IN (SELECT id FROM employees WHERE org_id = ?1)').run(r.id);
      log(db, 'block', r, actor, now);
    }
    return { account: toJson(find(db, id)) };
  });
}

export function restoreAccount(db, id, actor, now) {
  return tx(db, () => {
    const r = find(db, id);
    guard(r);
    if (r.blocked_at) {
      db.prepare(`UPDATE ${TABLE[r.kind]} SET blocked_at = NULL, delete_at = NULL WHERE id = ?`).run(r.id);
      log(db, 'restore', r, actor, now);
    }
    return { account: toJson(find(db, id)) };
  });
}

/** Tranzaksiya ichida. Sessiyalar — users dan CASCADE; super-admin hisobiga hech qachon tegmaydi. */
function erase(db, r, action, actor, now) {
  if (r.kind === 'org') {
    for (const e of db.prepare('SELECT id FROM employees WHERE org_id = ?').all(r.id)) erase(db, { kind: 'employee', id: e.id }, action, actor, now);
  }
  db.prepare("DELETE FROM users WHERE id = ? AND role IN ('admin', 'employee')").run(r.id);
  db.prepare(`DELETE FROM ${TABLE[r.kind]} WHERE id = ?`).run(r.id);
  log(db, action, r, actor, now);
}

/** Darhol, qaytarib bo'lmaydi. `confirm` — aynan shu ID. Allaqachon o'chirilgan hisobga takror so'rov — xato emas. */
export function deleteAccount(db, id, confirm, actor, now) {
  if (confirm !== id) fail(400, 'confirm');
  return tx(db, () => {
    if (!deletedRows(db, now).some(r => r.account_id === id)) {
      const r = find(db, id);
      guard(r);
      erase(db, r, 'delete', actor, now);
    }
    return { deleted: true, id };
  });
}

/** Hali bloklangan VA muddati o'tgan hisoblarni o'chirish, eski jurnalni tozalash (main.js: ishga tushganda va har soatda). */
export function purgeExpired(db, now) {
  return tx(db, () => {
    let n = 0;
    for (const kind of ['org', 'employee']) {          // avval tashkilotlar: xodimlari ular bilan birga ketadi
      const due = db.prepare(`SELECT id FROM ${TABLE[kind]} WHERE blocked_at IS NOT NULL AND delete_at <= ?`).all(iso(now));
      for (const { id } of due) { erase(db, { kind, id }, 'auto-delete', null, now); n += 1; }
    }
    db.prepare('DELETE FROM account_log WHERE at <= ?').run(iso(now - LOG_DAYS * DAY_MS));
    return n;
  });
}
