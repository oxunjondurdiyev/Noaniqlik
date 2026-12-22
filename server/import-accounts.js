/* ═══════════════════════════════════════════════════════════════
   SERVER/IMPORT-ACCOUNTS.JS — Firebase hisoblari → o'z server (2-bosqich), BIR MARTA, o'tish paytida.
     docker exec -i noaniqlik-api node /srv/noaniqlik/api-current/import-accounts.js < firestore-accounts-YYYY-MM-DD.json
   Fayl — scripts/firestore-export.mjs --accounts (egasi kompyuterida). Faqat bo'sh bazaga (tashkilot / xodim / oddiy
   foydalanuvchi yo'q) — aks holda to'xtaydi; hammasi bitta tranzaksiyada (xato bo'lsa hech narsa yozilmaydi).
   Parollar Firebase xeshi bilan (`fbscrypt$…`) yoziladi va birinchi kirishda o'z formatga o'tadi (server/passwords.js).
   ID lar saqlanadi (Click merchant_trans_id = tashkilot ID). Email saqlanmaydi.
═══════════════════════════════════════════════════════════════ */
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { isValidLogin, validPlans } from './accounts.js';

export const ACCOUNTS_FORMAT = 'uc-firestore-accounts/1';
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const B64_RE = /^[A-Za-z0-9+/=_-]+$/;
const s = (v, max) => (typeof v === 'string' && v.length <= max ? v : null);
const date = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const PLANS = ['basic', 'standard', 'pro'];

/** Sof: fayl matni → tekshirilgan yozuvlar va hisobot. Xato — tushunarli xabar bilan. */
export function parseAccounts(text) {
  let doc;
  try { doc = JSON.parse(text); } catch (_) { throw new Error('accounts_not_json'); }
  if (!doc || doc.format !== ACCOUNTS_FORMAT) throw new Error('accounts_bad_format');
  const hc = doc.hashConfig || {};
  if (!B64_RE.test(hc.signerKey || '') || !B64_RE.test(hc.saltSeparator || '')
      || !Number.isInteger(hc.rounds) || !Number.isInteger(hc.memCost) || hc.memCost < 1 || hc.memCost > 20) {
    throw new Error('accounts_bad_hash_config');
  }
  const report = { orgs: 0, employees: 0, users: 0, skipped: [] };
  const skip = (what, id, why) => report.skipped.push(`${what} ${id}: ${why}`);

  const orgs = [];
  for (const o of doc.organizations || []) {
    const r = {
      id: o.id, inn: s(o.inn, 9), phone: s(o.phone, 20), firstName: s(o.firstName, 60), lastName: s(o.lastName, 60),
      login: o.login, employeeCount: Number.isInteger(o.employeeCount) ? o.employeeCount : null,
      plan: PLANS.includes(o.plan) ? o.plan : 'basic', active: o.active === true,
      paymentStatus: o.paymentStatus === 'paid' ? 'paid' : 'pending',
      registeredAt: date(o.registeredAt), consentVersion: date(o.consentVersion), consentAt: s(o.consentAt, 40),
      requestedPlan: PLANS.includes(o.requestedPlan) ? o.requestedPlan : null,
      planExpiry: date(o.planExpiry), paidAt: date(o.paidAt), activatedAt: date(o.activatedAt),
    };
    if (!ID_RE.test(String(r.id))) { skip('tashkilot', r.id, 'ID'); continue; }
    if (r.inn === null || r.phone === null || r.firstName === null || r.lastName === null || !isValidLogin(r.login)) {
      skip('tashkilot', r.id, 'majburiy maydon noto\'g\'ri'); continue;
    }
    orgs.push(r);
  }
  const orgIds = new Set(orgs.map(o => o.id));
  const emps = [];
  for (const e of doc.employees || []) {
    const r = { id: e.id, orgId: e.orgId, name: s(e.name, 120), role: s(e.role ?? '', 120) ?? '', phone: s(e.phone ?? '', 20) ?? '',
      login: e.login, createdAt: date(e.createdAt), active: e.active === true };
    if (!ID_RE.test(String(r.id)) || orgIds.has(r.id)) { skip('xodim', r.id, 'ID'); continue; }
    if (!orgIds.has(r.orgId)) { skip('xodim', r.id, 'tashkiloti yo\'q'); continue; }
    if (!r.name || !isValidLogin(r.login)) { skip('xodim', r.id, 'majburiy maydon noto\'g\'ri'); continue; }
    emps.push(r);
  }
  const role = new Map([...orgs.map(o => [o.id, ['admin', o.id, o.login]]), ...emps.map(e => [e.id, ['employee', e.orgId, e.login]])]);
  const users = [];
  const seenLogin = new Set();
  for (const u of doc.users || []) {
    const pass = u.passwordHash && u.passwordSalt && B64_RE.test(u.passwordHash) && B64_RE.test(u.passwordSalt)
      ? `fbscrypt$${u.passwordSalt}$${u.passwordHash}` : null;
    let r;
    if (u.superadmin) {
      if (!isValidLogin(u.login)) { skip('super-admin', u.uid, 'sun\'iy email emas — server/admin-cli.js create-superadmin bilan yarating'); continue; }
      r = { id: u.uid, login: u.login, role: 'superadmin', orgId: null, pass };
    } else {
      const m = role.get(u.uid);
      if (!m) { skip('Auth hisob', u.uid, 'tashkilot / xodim hujjati yo\'q (authCleanup)'); continue; }
      r = { id: u.uid, login: m[2], role: m[0], orgId: m[1], pass };
      if (u.login !== m[2]) { skip('Auth hisob', u.uid, 'login hujjatdagidan farq qiladi'); continue; }
    }
    if (!ID_RE.test(String(r.id)) || seenLogin.has(r.login)) { skip('Auth hisob', u.uid, 'ID yoki takror login'); continue; }
    seenLogin.add(r.login);
    users.push(r);
  }
  // Auth hisobi yo'q hujjatlar — kira olmaydigan foydalanuvchi sifatida (pass = null); login band qilinadi.
  for (const [id, [rl, orgId, login]] of role) {
    if (users.some(u => u.id === id)) continue;
    if (seenLogin.has(login)) { skip('hujjat', id, 'login band'); continue; }
    seenLogin.add(login);
    users.push({ id, login, role: rl, orgId, pass: null });
    report.skipped.push(`hujjat ${id}: Auth hisobi yo'q — parolsiz (kira olmaydi)`);
  }
  const plans = doc.plans && validPlans(doc.plans) ? doc.plans : null;
  if (doc.plans && !plans) report.skipped.push('config/plans: noto\'g\'ri — ko\'chirilmadi');
  return { sha256: createHash('sha256').update(text).digest('hex'), hashConfig: hc, orgs, emps, users, plans, report,
    source: `firestore-accounts:${doc.projectId || '?'}@${doc.exportedAt || '?'}` };
}

export function importAccounts(db, rec, now = Date.now()) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const n = db.prepare("SELECT (SELECT COUNT(*) FROM organizations) + (SELECT COUNT(*) FROM employees) + (SELECT COUNT(*) FROM users WHERE role <> 'superadmin') AS n").get().n;
    if (n > 0) throw new Error('accounts_db_not_empty');
    if (db.prepare('SELECT 1 FROM imports WHERE sha256 = ?').get(rec.sha256)) throw new Error('accounts_already_imported');
    const day = new Date(now).toISOString().slice(0, 10);
    const hc = rec.hashConfig;
    db.prepare(`INSERT INTO fb_hash_config (id, signer_key, salt_separator, rounds, mem_cost) VALUES (1, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET signer_key = excluded.signer_key, salt_separator = excluded.salt_separator,
                rounds = excluded.rounds, mem_cost = excluded.mem_cost`).run(hc.signerKey, hc.saltSeparator, hc.rounds, hc.memCost);
    const insOrg = db.prepare(`INSERT INTO organizations (id, inn, phone, first_name, last_name, login, employee_count, plan, active,
      payment_status, registered_at, consent_version, consent_at, requested_plan, plan_expiry, paid_at, activated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const o of rec.orgs) {
      insOrg.run(o.id, o.inn, o.phone, o.firstName, o.lastName, o.login, o.employeeCount, o.plan, o.active ? 1 : 0, o.paymentStatus,
        o.registeredAt, o.consentVersion, o.consentAt, o.requestedPlan, o.planExpiry, o.paidAt, o.activatedAt);
    }
    const insEmp = db.prepare('INSERT INTO employees (id, org_id, name, role, phone, login, created_at, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (const e of rec.emps) insEmp.run(e.id, e.orgId, e.name, e.role, e.phone, e.login, e.createdAt, e.active ? 1 : 0);
    const insUser = db.prepare('INSERT INTO users (id, login, pass, role, org_id, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    for (const u of rec.users) {
      if (u.role === 'superadmin' && db.prepare('SELECT 1 FROM users WHERE id = ? OR login = ?').get(u.id, u.login)) {
        rec.report.skipped.push(`super-admin ${u.id}: serverda allaqachon bor`);
        continue;
      }
      insUser.run(u.id, u.login, u.pass, u.role, u.orgId, day);
    }
    if (rec.plans) {
      db.prepare("INSERT INTO config (key, json) VALUES ('plans', ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json")
        .run(JSON.stringify(rec.plans));
    }
    db.prepare('INSERT INTO imports (sha256, source, at) VALUES (?, ?, ?)').run(rec.sha256, rec.source, new Date(now).toISOString());
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return { ...rec.report, orgs: rec.orgs.length, employees: rec.emps.length, users: rec.users.length };
}

async function main() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const rec = parseAccounts(Buffer.concat(chunks).toString('utf8'));
  const db = openDb(process.env.DB_PATH || '/data/noaniqlik.db');
  const r = importAccounts(db, rec);
  db.close();
  console.log(`✓ tashkilot ${r.orgs}, xodim ${r.employees}, foydalanuvchi ${r.users}`);
  for (const line of r.skipped) console.log('  • ' + line);
}

const isMain = () => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch (_) { return false; } };
if (isMain()) main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
