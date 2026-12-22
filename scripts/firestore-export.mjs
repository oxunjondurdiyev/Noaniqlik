/* Firestore → o'z server: eksport.
   ─────────────────────────────────────────────────────────────
   Egasining kompyuterida, service account kaliti bilan (docs/SECURITY_SETUP.md, 4-qadam):
     1-qadam: node scripts/firestore-export.mjs --key ./serviceAccount.json [--out firestore-export-YYYY-MM-DD.json]
       Faylda faqat ikkita butun son (visitors, views) — shaxsiy ma'lumot yo'q.
     2-bosqich: node scripts/firestore-export.mjs --key ./serviceAccount.json --accounts --hash-config ./hash-config.txt
       → firestore-accounts-YYYY-MM-DD.json: organizations, employees (Firestore'dagi maydonlar — boshqasi yo'q),
       config/plans va Auth hisoblari (uid, login, parol xeshi + tuzi, super-admin belgisi). EMAIL YOZILMAYDI.
       hash-config.txt — Firebase konsoli → Authentication → Users → ⋮ → "Password hash parameters" matni.
       FAYLDA SHAXSIY MA'LUMOT VA PAROL XESHLARI BOR: faqat serverga (scp), importdan keyin ikkala joyda o'chiring.
   Serverga qo'shish — deploy/server/README.md §4 (server/import-firestore.js, server/import-accounts.js).
   Emulator: FIRESTORE_EMULATOR_HOST / FIREBASE_AUTH_EMULATOR_HOST o'rnatilsa — kalitsiz. */
import { writeFileSync, existsSync } from 'node:fs';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs, initAdmin, readWebConfig, die } from './lib/admin-init.mjs';

export const EXPORT_FORMAT = 'uc-firestore-export/1';

/** Sof: Firestore hujjat ma'lumotidan eksport obyekti. Noto'g'ri qiymat — xato (jimgina 0 qilinmaydi). */
export function buildExport({ projectId, exportedAt, site }) {
  if (!site) throw new Error('stats/site hujjati topilmadi');
  const out = {};
  for (const k of ['visitors', 'views']) {
    const v = site[k];
    if (!Number.isSafeInteger(v) || v < 0) throw new Error(`stats/site.${k} — manfiy bo'lmagan butun son emas: ${v}`);
    out[k] = v;
  }
  return { format: EXPORT_FORMAT, projectId, exportedAt, stats: { site: out } };
}

export const ACCOUNTS_FORMAT = 'uc-firestore-accounts/1';
// Firestore'dagi hujjat maydonlari (firestore.rules + super-admin / panel yozadiganlar). Boshqa maydon eksport qilinmaydi.
export const ORG_KEYS = ['inn', 'phone', 'firstName', 'lastName', 'login', 'employeeCount', 'plan', 'active', 'paymentStatus',
  'registeredAt', 'consentVersion', 'consentAt', 'requestedPlan', 'planExpiry', 'paidAt', 'activatedAt'];
export const EMP_KEYS = ['orgId', 'name', 'role', 'phone', 'login', 'createdAt', 'active'];

/** Firebase konsolidagi "Password hash parameters" matni → { signerKey, saltSeparator, rounds, memCost }. */
export function parseHashConfig(text) {
  const get = k => (String(text).match(new RegExp(k + '\\s*[:=]\\s*"?([A-Za-z0-9+/=_-]+)"?')) || [])[1];
  const cfg = { signerKey: get('base64_signer_key'), saltSeparator: get('base64_salt_separator'),
    rounds: Number(get('rounds')), memCost: Number(get('mem_cost')) };
  const alg = get('algorithm');
  if (alg && alg.toUpperCase() !== 'SCRYPT') throw new Error(`hash-config: algoritm SCRYPT emas (${alg})`);
  if (!cfg.signerKey || !cfg.saltSeparator || !Number.isInteger(cfg.rounds) || !Number.isInteger(cfg.memCost)) {
    throw new Error('hash-config: base64_signer_key, base64_salt_separator, rounds, mem_cost topilmadi');
  }
  return cfg;
}

const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const tsIso = v => (v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v);

/**
 * Sof: Firestore + Auth ma'lumotidan hisoblar eksporti. Ro'yxatda yo'q maydonlar tashlanadi va `dropped` da sanaladi.
 * users: [{ uid, email, passwordHash, passwordSalt, disabled, customClaims }] (Admin SDK listUsers).
 */
export function buildAccountsExport({ projectId, exportedAt, domain, orgs, emps, plans, users, hashConfig }) {
  const dropped = {};
  const clean = (list, keys) => list.map(({ id, data }) => {
    for (const k of Object.keys(data)) if (!keys.includes(k)) dropped[k] = (dropped[k] || 0) + 1;
    const d = pick(data, keys);
    if (d.consentAt !== undefined) d.consentAt = tsIso(d.consentAt);
    return { id, ...d };
  });
  const suffix = '@users.' + String(domain).toLowerCase();
  const out = users.map(u => {
    const email = String(u.email || '').toLowerCase();
    const login = email.endsWith(suffix) ? email.slice(0, -suffix.length) : null;   // boshqa email (super-admin) — yozilmaydi
    return {
      uid: u.uid, login,
      passwordHash: u.disabled ? null : (u.passwordHash || null),
      passwordSalt: u.disabled ? null : (u.passwordSalt || null),
      superadmin: !!(u.customClaims && u.customClaims.superadmin === true),
    };
  });
  return {
    format: ACCOUNTS_FORMAT, projectId, exportedAt,
    hashConfig, organizations: clean(orgs, ORG_KEYS), employees: clean(emps, EMP_KEYS),
    plans: plans || null, users: out, dropped,
  };
}

async function exportAccounts(args, app) {
  const { getFirestore } = await import('firebase-admin/firestore');
  const { getAuth } = await import('firebase-admin/auth');
  if (!args['hash-config']) die('--hash-config ./hash-config.txt kerak (Firebase konsoli → Authentication → Users → ⋮ → Password hash parameters)');
  const { readFileSync } = await import('node:fs');
  const hashConfig = parseHashConfig(readFileSync(args['hash-config'], 'utf8'));
  const fs = getFirestore(app);
  const docs = async c => (await fs.collection(c).get()).docs.map(d => ({ id: d.id, data: d.data() }));
  const plansSnap = await fs.doc('config/plans').get();
  const users = [];
  let page;
  do {
    page = await getAuth(app).listUsers(1000, page && page.pageToken);
    users.push(...page.users);
  } while (page.pageToken);
  const exportedAt = new Date().toISOString();
  const { projectId, domain } = readWebConfig();
  const doc = buildAccountsExport({
    projectId: args.project || projectId, exportedAt, domain,
    orgs: await docs('organizations'), emps: await docs('employees'),
    plans: plansSnap.exists ? plansSnap.data() : null, users, hashConfig,
  });
  const out = args.out || `firestore-accounts-${exportedAt.slice(0, 10)}.json`;
  if (existsSync(out) && !args.force) die(`${out} allaqachon bor (--force bilan ustidan yoziladi)`);
  writeFileSync(out, JSON.stringify(doc, null, 2) + '\n', { mode: 0o600 });
  console.log(`✓ ${out}: tashkilot ${doc.organizations.length}, xodim ${doc.employees.length}, Auth hisob ${doc.users.length}`
    + (Object.keys(doc.dropped).length ? `; eksport qilinmagan maydonlar: ${JSON.stringify(doc.dropped)}` : ''));
  console.log('! Faylda shaxsiy ma\'lumot va parol xeshlari bor — serverga olib borib importdan keyin o\'chiring.');
}

async function main() {
  const args = parseArgs();
  const app = initAdmin(args);
  if (args.accounts) return exportAccounts(args, app);
  const { getFirestore } = await import('firebase-admin/firestore');
  const snap = await getFirestore(app).doc('stats/site').get();
  const exportedAt = new Date().toISOString();
  const doc = buildExport({ projectId: args.project || readWebConfig().projectId, exportedAt, site: snap.exists ? snap.data() : null });
  const out = args.out || `firestore-export-${exportedAt.slice(0, 10)}.json`;
  if (existsSync(out) && !args.force) die(`${out} allaqachon bor (--force bilan ustidan yoziladi)`);
  writeFileSync(out, JSON.stringify(doc, null, 2) + '\n');
  console.log(`✓ ${out}: ${JSON.stringify(doc.stats.site)}`);
}

/* To'g'ridan-to'g'ri ishga tushirilganda (simvolik havola orqali ham — api-current/…); test import qilganda emas. */
const isMain = () => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch (_) { return false; } };
if (isMain()) {
  main().catch(e => die(e.message));
}
