/* ═══════════════════════════════════════════════════════════════
   SERVER/ADMIN-CLI.JS — super-admin hisobi (Firebase custom claim o'rniga). Faqat serverda, egasi:
     docker exec -it noaniqlik-api node /srv/noaniqlik/api-current/admin-cli.js create-superadmin <login>
     docker exec -it noaniqlik-api node /srv/noaniqlik/api-current/admin-cli.js set-password <login>
   Parol stdin'dan o'qiladi (kamida 12 belgi), buyruq satriga / jurnalga yozilmaydi.
═══════════════════════════════════════════════════════════════ */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { openDb } from './db.js';
import { isValidLogin, normalizeLogin, newId } from './accounts.js';
import { hashPassword } from './passwords.js';

export const SUPERADMIN_MIN_PASSWORD = 12;

export async function createSuperadmin(db, login, password, now = Date.now()) {
  const l = normalizeLogin(login);
  if (!isValidLogin(l)) throw new Error('login formati noto\'g\'ri');
  if (typeof password !== 'string' || password.length < SUPERADMIN_MIN_PASSWORD) throw new Error(`parol kamida ${SUPERADMIN_MIN_PASSWORD} belgi`);
  if (db.prepare('SELECT 1 FROM users WHERE login = ?').get(l)) throw new Error('bu login band');
  const id = newId();
  db.prepare("INSERT INTO users (id, login, pass, role, org_id, created_at) VALUES (?, ?, ?, 'superadmin', NULL, ?)")
    .run(id, l, await hashPassword(password), new Date(now).toISOString().slice(0, 10));
  return id;
}

export async function setPassword(db, login, password) {
  const u = db.prepare('SELECT * FROM users WHERE login = ?').get(normalizeLogin(login));
  if (!u) throw new Error('foydalanuvchi topilmadi');
  const min = u.role === 'superadmin' ? SUPERADMIN_MIN_PASSWORD : 8;
  if (typeof password !== 'string' || password.length < min) throw new Error(`parol kamida ${min} belgi`);
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(await hashPassword(password), u.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}

async function readSecret(prompt) {
  if (process.stdin.isTTY) process.stderr.write(prompt);
  const rl = createInterface({ input: process.stdin, terminal: false });
  for await (const line of rl) { rl.close(); return line.replace(/\r$/, ''); }
  return '';
}

async function main() {
  const [cmd, login] = process.argv.slice(2);
  if (!['create-superadmin', 'set-password'].includes(cmd) || !login) {
    throw new Error('foydalanish: admin-cli.js create-superadmin|set-password <login>  (parol — stdin)');
  }
  const pwd = await readSecret('Parol: ');
  const db = openDb(process.env.DB_PATH || '/data/noaniqlik.db');
  try {
    if (cmd === 'create-superadmin') await createSuperadmin(db, login, pwd);
    else await setPassword(db, login, pwd);
  } finally { db.close(); }
  console.log('✓ bajarildi');
}

const isMain = () => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch (_) { return false; } };
if (isMain()) main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
