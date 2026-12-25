/* ═══════════════════════════════════════════════════════════════
   SERVER/ACCOUNTS.JS — kirish, tashkilotlar, xodimlar, tariflar (Firebase → o'z server, 2-bosqich).
   ─────────────────────────────────────────────────────────────
   Qoidalar firestore.rules dagilar bilan bir xil (kim nimani o'qiydi / o'zgartiradi, maydon turlari va uzunliklari);
   endi ular serverda tekshiriladi. Shaxsiy maydonlar ro'yxati o'zgarmagan (inn, phone, firstName, lastName, xodim
   name / phone) — yangi shaxsiy maydon YO'Q, email saqlanmaydi (CLAUDE.md).
   Farqlar (soddalashuv, Spark cheklovi yo'qligi sababli):
     • Xodim parolini tiklash — o'sha login, yangi parol (avval: yangi login, eski hisob authCleanup ga).
     • Xodimni o'chirish — hisob ham darhol o'chadi (authCleanup kerak emas).
     • Tarif limiti (maxUsers) serverda tekshiriladi.
     • Bloklash (server/panel-accounts.js) — `active` dan alohida belgi (blocked_at); JSON dagi `active` — amaldagi holat
       (faol VA bloklanmagan).
   Hammasi sof: tashqi holat faqat `db` va `now` (sinovda almashtiriladi).
═══════════════════════════════════════════════════════════════ */
import { randomBytes, createHash } from 'node:crypto';
import { hashPassword, verifyPassword, needsRehash, genPassword, MIN_PASSWORD, MAX_PASSWORD } from './passwords.js';

export class ApiError extends Error {
  constructor(status, code, extra) { super(code); this.status = status; this.code = code; this.extra = extra; }
}
const fail = (status, code, extra) => { throw new ApiError(status, code, extra); };

/* ─── Tariflar: src/js/auth-core.js::PLANS bilan bir xil (test tekshiradi) ─── */
export const DEFAULT_PLANS = Object.freeze({
  basic:    { maxUsers: 5,  priceMonthly: 99000 },
  standard: { maxUsers: 20, priceMonthly: 299000 },
  pro:      { maxUsers: -1, priceMonthly: 599000 },
});
const PLAN_KEYS = Object.keys(DEFAULT_PLANS);
// Chegaralar AuthCore.validPlanRow bilan bir xil.
const PRICE_MIN = 1000, PRICE_MAX = 100000000, USERS_MAX = 10000;

export const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;       // auth.js dagi kabi 8 soat
export const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/;   // AuthCore.LOGIN_RE / firestore.rules validLogin
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;                       // Firebase UID va yangi ID lar (Click merchant_trans_id bilan mos)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isValidLogin = l => typeof l === 'string' && LOGIN_RE.test(l) && !l.includes('..');
export const normalizeLogin = s => String(s ?? '').trim().toLowerCase();
export const newId = () => randomBytes(15).toString('base64url');
export const today = now => new Date(now).toISOString().slice(0, 10);
const plusDays = (days, base) => new Date(base + days * 86400000).toISOString().slice(0, 10);

function str(v, max, { required = false, field } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) fail(400, 'fill_all', { field });
    return '';
  }
  if (typeof v !== 'string' || v.length > max) fail(400, 'bad_field', { field });
  return v;
}

const isOn = r => r.active === 1 && !r.blocked_at;
const notBlocked = r => { if (r.blocked_at) fail(409, 'account_blocked', { message: 'Hisob bloklangan. Avval blokdan qaytaring.' }); };

/* ─── Qatorlar → JSON (Firestore hujjati ko'rinishida; mijoz shablonlari o'zgarmaydi) ─── */
function orgJson(r) {
  if (!r) return null;
  const o = {
    id: r.id, inn: r.inn, phone: r.phone, firstName: r.first_name, lastName: r.last_name, login: r.login,
    employeeCount: r.employee_count, plan: r.plan, active: isOn(r), paymentStatus: r.payment_status,
    registeredAt: r.registered_at, consentVersion: r.consent_version, consentAt: r.consent_at,
  };
  for (const [k, c] of [['requestedPlan', 'requested_plan'], ['planExpiry', 'plan_expiry'], ['paidAt', 'paid_at'], ['activatedAt', 'activated_at']]) {
    if (r[c] !== null && r[c] !== undefined) o[k] = r[c];
  }
  if (o.employeeCount === null) delete o.employeeCount;
  return o;
}
const empJson = r => r && ({
  id: r.id, orgId: r.org_id, name: r.name, role: r.role || '', phone: r.phone || '', login: r.login,
  createdAt: r.created_at, active: isOn(r),
});

const getOrgRow = (db, id) => db.prepare('SELECT * FROM organizations WHERE id = ?').get(String(id));
const getEmpRow = (db, id) => db.prepare('SELECT * FROM employees WHERE id = ?').get(String(id));
const getUser = (db, id) => db.prepare('SELECT * FROM users WHERE id = ?').get(String(id));
const getUserByLogin = (db, login) => db.prepare('SELECT * FROM users WHERE login = ?').get(login);

export function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

/* ─── Firebase xesh sozlamalari (import qilingan hisoblar uchun) ─── */
export function fbHashConfig(db) {
  const r = db.prepare('SELECT * FROM fb_hash_config WHERE id = 1').get();
  return r ? { signerKey: r.signer_key, saltSeparator: r.salt_separator, rounds: Number(r.rounds), memCost: Number(r.mem_cost) } : null;
}

/* ─── Tariflar (config/plans) ─── */
export function validPlans(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return false;
  if (Object.keys(doc).some(k => !PLAN_KEYS.includes(k))) return false;
  return PLAN_KEYS.every(k => {
    const r = doc[k];
    return !!r && typeof r === 'object' && Object.keys(r).every(x => x === 'priceMonthly' || x === 'maxUsers')
      && Number.isInteger(r.priceMonthly) && r.priceMonthly >= PRICE_MIN && r.priceMonthly <= PRICE_MAX
      && Number.isInteger(r.maxUsers) && (r.maxUsers === -1 || (r.maxUsers >= 1 && r.maxUsers <= USERS_MAX));
  });
}
/** Saqlangan hujjat (yo'q bo'lsa — null; mijoz koddagi PLANS ni ishlatadi, Firestore'dagi kabi). */
export function getPlansDoc(db) {
  const r = db.prepare("SELECT json FROM config WHERE key = 'plans'").get();
  return r ? JSON.parse(r.json) : null;
}
export function putPlans(db, doc) {
  if (!validPlans(doc)) fail(400, 'bad_plans');
  const clean = Object.fromEntries(PLAN_KEYS.map(k => [k, { priceMonthly: doc[k].priceMonthly, maxUsers: doc[k].maxUsers }]));
  db.prepare("INSERT INTO config (key, json) VALUES ('plans', ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json")
    .run(JSON.stringify(clean));
  return clean;
}
function effectivePlans(db) {
  const d = getPlansDoc(db);
  return validPlans(d) ? d : DEFAULT_PLANS;
}

/* ─── Sessiyalar ─── */
const tokenHash = t => createHash('sha256').update(String(t)).digest('hex');

export function createSession(db, userId, now) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(tokenHash(token), userId, now, now + SESSION_MAX_AGE_MS);
  return token;
}
export function destroySession(db, token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
}
/** Token → foydalanuvchi (faol bo'lsa) yoki null. */
export function userForToken(db, token, now) {
  if (!token || typeof token !== 'string' || token.length > 100) return null;
  const s = db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(tokenHash(token));
  if (!s) return null;
  if (s.expires_at <= now) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(s.token_hash); return null; }
  const u = getUser(db, s.user_id);
  if (!u) return null;
  const info = sessionInfo(db, u);
  return info && info.active !== false ? { user: u, info } : null;
}

/** AuthManager.getSession() bilan bir xil shakl. */
export function sessionInfo(db, u) {
  if (u.role === 'superadmin') return { role: 'superadmin', uid: u.id, login: u.login };
  if (u.role === 'admin') {
    const org = getOrgRow(db, u.id);
    if (!org) return null;
    return { role: 'admin', uid: u.id, orgId: u.id, login: org.login,
      name: [org.first_name, org.last_name].filter(Boolean).join(' ').trim() || org.login, active: isOn(org) };
  }
  const emp = getEmpRow(db, u.id);
  if (!emp) return null;
  const org = getOrgRow(db, emp.org_id);
  return { role: 'employee', uid: u.id, orgId: emp.org_id, empId: u.id, login: emp.login, name: emp.name,
    active: isOn(emp) && !!org && isOn(org) };
}

/** Hisobning o'zi yoki (xodimda) tashkiloti bloklanganmi. */
function isBlocked(db, u) {
  const emp = u.role === 'employee' ? getEmpRow(db, u.id) : null;
  const org = getOrgRow(db, emp ? emp.org_id : u.id);
  return !!((emp && emp.blocked_at) || (org && org.blocked_at));
}

/* ─── Kirish ─── */
/**
 * @param {'user'|'superadmin'} page — oddiy sahifada super-admin kira olmaydi va aksincha (auth.js dagi kabi)
 * @returns {Promise<{token:string, session:object}>}
 */
export async function login(db, body, page, now) {
  const lg = normalizeLogin(body && body.login);
  const pwd = body && body.password;
  if (!lg || typeof pwd !== 'string' || !pwd) fail(400, 'enter_both');
  const u = isValidLogin(lg) ? getUserByLogin(db, lg) : null;
  // Foydalanuvchi bo'lmasa ham xesh hisoblanadi — javob vaqti login mavjudligini oshkor qilmasin.
  const ok = await verifyPassword(pwd, u && u.pass ? u.pass : 'scrypt$15$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA', fbHashConfig(db));
  if (!u || !u.pass || !ok) fail(401, 'bad_credentials');
  if (page === 'superadmin' && u.role !== 'superadmin') fail(403, 'not_superadmin');
  if (page !== 'superadmin' && u.role === 'superadmin') fail(403, 'use_sa_page');
  const info = sessionInfo(db, u);
  if (!info) fail(403, 'account_gone');
  if (info.active === false && isBlocked(db, u)) fail(403, 'account_blocked');
  if (info.active === false) fail(403, info.role === 'admin' ? 'org_inactive' : 'emp_inactive');
  if (needsRehash(u.pass)) db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(await hashPassword(pwd), u.id);
  return { token: createSession(db, u.id, now), session: info };
}

export async function changePassword(db, user, body) {
  const { oldPassword, newPassword } = body || {};
  if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD) fail(400, 'pwd_short');
  if (newPassword.length > MAX_PASSWORD) fail(400, 'bad_field', { field: 'newPassword' });
  if (!(await verifyPassword(oldPassword, user.pass, fbHashConfig(db)))) fail(401, 'bad_credentials');
  const h = await hashPassword(newPassword);
  tx(db, () => {
    db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(h, user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);     // boshqa qurilmalardagi sessiyalar ham yopiladi
  });
  return { ok: true };
}

/* ─── Ro'yxatdan o'tish (firestore.rules: organizations create) ─── */
export async function register(db, body, consentVersion, now) {
  const b = body || {};
  const inn = String(b.inn ?? '').replace(/\s/g, '');
  const phone = str(String(b.phone ?? '').trim(), 20, { required: true, field: 'phone' });
  const firstName = str(String(b.firstName ?? '').trim(), 60, { required: true, field: 'firstName' });
  const lastName = str(String(b.lastName ?? '').trim(), 60, { required: true, field: 'lastName' });
  const lg = normalizeLogin(b.login);
  const pwd = b.password;
  if (!inn || !lg || typeof pwd !== 'string' || !pwd) fail(400, 'fill_all');
  if (!/^\d{9}$/.test(inn)) fail(400, 'inn');
  if (!isValidLogin(lg)) fail(400, 'login_format');
  if (pwd.length < MIN_PASSWORD) fail(400, 'pwd_short');
  if (b.consentVersion !== consentVersion) fail(400, 'consent');
  const ec = Math.max(1, Math.min(100000, parseInt(b.employeeCount, 10) || 1));
  const pass = await hashPassword(pwd);
  const id = newId();
  const day = today(now);
  tx(db, () => {
    if (getUserByLogin(db, lg)) fail(409, 'login_taken');
    db.prepare("INSERT INTO users (id, login, pass, role, org_id, created_at) VALUES (?, ?, ?, 'admin', ?, ?)").run(id, lg, pass, id, day);
    db.prepare(`INSERT INTO organizations (id, inn, phone, first_name, last_name, login, employee_count, plan, active,
                payment_status, registered_at, consent_version, consent_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'basic', 0, 'pending', ?, ?, ?)`)
      .run(id, inn, phone, firstName, lastName, lg, ec, day, consentVersion, new Date(now).toISOString());
  });
  // Sessiya OCHILMAYDI — to'lov va faollashtirishdan keyin kiriladi (auth.js dagi kabi).
  return orgJson(getOrgRow(db, id));
}

/* ─── Tashkilot admini ─── */
function requireOrgAccess(db, info, orgId) {
  if (!info || !(info.role === 'admin' || info.role === 'employee') || info.orgId !== orgId) fail(403, 'permission');
  const org = getOrgRow(db, orgId);
  if (!org) fail(404, 'org_not_found');
  return org;
}
function requireOrgAdmin(db, info, orgId) {
  if (!info || info.role !== 'admin' || info.orgId !== orgId) fail(403, 'admin_only');
  const org = getOrgRow(db, orgId);
  if (!org) fail(404, 'org_not_found');
  return org;
}

export function getOrg(db, info, orgId) {
  return orgJson(requireOrgAccess(db, info, orgId));
}

export function listEmployees(db, info, orgId) {
  requireOrgAdmin(db, info, orgId);
  return db.prepare('SELECT * FROM employees WHERE org_id = ? ORDER BY created_at, login').all(orgId).map(empJson);
}

const TR = {
  'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n',
  'о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'ts','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'i','ь':'',
  'э':'e','ю':'yu','я':'ya','ў':'o','қ':'q','ғ':'g','ҳ':'h','ğ':'g','ş':'sh','ç':'ch','ı':'i','ö':'o','ü':'u',
};
const translit = s => String(s ?? '').toLowerCase().split('').map(c => TR[c] ?? (/[a-z0-9]/.test(c) ? c : '')).join('');
/** AuthCore.suggestLogin + loginCandidate bilan bir xil (test tekshiradi). */
export function suggestLogin(firstName, lastName) {
  const f = translit(String(firstName ?? '').trim());
  const l = translit(String(lastName ?? '').trim());
  let base = (f && l) ? f[0] + '.' + l : (l || f || 'user');
  base = base.slice(0, 28);
  if (base.length < 3) base = (base + 'user').slice(0, 4);
  return base;
}
export function loginCandidate(base, n) {
  const b = normalizeLogin(base).replace(/[^a-z0-9._-]/g, '').replace(/\d+$/, '') || 'user';
  return n <= 1 ? b : b.slice(0, 28) + n;
}
function freeLogin(db, base) {
  for (let n = 1; n <= 50; n++) {
    const l = loginCandidate(base, n);
    if (isValidLogin(l) && !getUserByLogin(db, l)) return l;
  }
  return fail(409, 'no_free_login');
}

export async function addEmployee(db, info, orgId, body, now) {
  const b = body || {};
  const name = str(String(b.name ?? '').trim(), 120, { required: true, field: 'name' });
  const role = str(String(b.role ?? '').trim(), 120, { field: 'role' });
  const phone = str(String(b.phone ?? '').trim(), 20, { field: 'phone' });
  const password = genPassword(12);
  const pass = await hashPassword(password);
  const id = newId();
  const day = today(now);
  const login = tx(db, () => {
    const org = requireOrgAdmin(db, info, orgId);
    if (!isOn(org)) fail(403, 'org_not_active');
    const plans = effectivePlans(db);
    const plan = plans[org.plan] || plans.basic;
    const n = db.prepare('SELECT COUNT(*) AS n FROM employees WHERE org_id = ? AND active = 1').get(orgId).n;
    if (plan.maxUsers !== -1 && n >= plan.maxUsers) fail(403, 'plan_limit', { plan: org.plan, n: plan.maxUsers });
    const parts = name.split(/\s+/);
    const lg = freeLogin(db, suggestLogin(parts[0] || '', parts.slice(1).join(' ')));
    db.prepare("INSERT INTO users (id, login, pass, role, org_id, created_at) VALUES (?, ?, ?, 'employee', ?, ?)").run(id, lg, pass, orgId, day);
    db.prepare('INSERT INTO employees (id, org_id, name, role, phone, login, created_at, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)')
      .run(id, orgId, name, role, phone, lg, day);
    return lg;
  });
  // Parol FAQAT shu javobda (bir marta ko'rsatish uchun); hech qayerga yozilmaydi.
  return { ...empJson(getEmpRow(db, id)), login, password };
}

function ownEmployee(db, info, orgId, empId) {
  requireOrgAdmin(db, info, orgId);
  const e = getEmpRow(db, empId);
  if (!e || e.org_id !== orgId) fail(404, 'emp_not_found');
  return e;
}

export async function resetEmployeePassword(db, info, orgId, empId) {
  const e = ownEmployee(db, info, orgId, empId);
  notBlocked(e);
  const password = genPassword(12);
  const pass = await hashPassword(password);
  tx(db, () => {
    db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(pass, e.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(e.id);
  });
  return { ...empJson(getEmpRow(db, e.id)), password, previousLogin: e.login };
}

export function setEmployeeActive(db, info, orgId, empId, active) {
  const e = ownEmployee(db, info, orgId, empId);
  tx(db, () => {
    db.prepare('UPDATE employees SET active = ? WHERE id = ?').run(active ? 1 : 0, e.id);
    if (!active) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(e.id);
  });
  return empJson(getEmpRow(db, e.id));
}

export function deleteEmployee(db, info, orgId, empId) {
  const e = ownEmployee(db, info, orgId, empId);
  tx(db, () => {
    db.prepare('DELETE FROM employees WHERE id = ?').run(e.id);
    db.prepare('DELETE FROM users WHERE id = ?').run(e.id);          // sessiyalar — ON DELETE CASCADE
  });
  return { ok: true };
}

export function requestPlan(db, info, orgId, plan) {
  requireOrgAdmin(db, info, orgId);
  if (!PLAN_KEYS.includes(plan)) fail(400, 'unknown_plan');
  db.prepare('UPDATE organizations SET requested_plan = ? WHERE id = ?').run(plan, orgId);
  return orgJson(getOrgRow(db, orgId));
}

/* ─── Super-admin (firestore.rules: isSuperadmin) ─── */
function requireSuperadmin(info) {
  if (!info || info.role !== 'superadmin') fail(403, 'permission');
}
export function listOrgs(db, info) {
  requireSuperadmin(info);
  return db.prepare('SELECT * FROM organizations ORDER BY registered_at DESC, id').all().map(orgJson);
}

/**
 * Super-admin amali → o'zgaradigan maydonlar. src/js/auth-core.js::orgActionFields bilan AYNAN bir xil (test).
 * requestedPlan: null — maydonni o'chirish.
 */
export function orgActionFields(org, action, plan, now) {
  const day = today(now);
  const extended = o => plusDays(30, o && o.planExpiry && Date.parse(o.planExpiry) > now ? Date.parse(o.planExpiry) : now);
  switch (action) {
    case 'confirm-payment': return { paymentStatus: 'paid', paidAt: day };
    case 'activate': {
      const f = { active: true, activatedAt: day };
      if (!org.planExpiry || Date.parse(org.planExpiry) <= now) f.planExpiry = extended(org);
      return f;
    }
    case 'deactivate': return { active: false };
    case 'apply-plan': return PLAN_KEYS.includes(plan) ? { plan, requestedPlan: null, planExpiry: extended(null) } : null;
    case 'extend': return { planExpiry: extended(org) };
    default: return null;
  }
}

const ORG_FIELDS = {
  active: ['active', v => typeof v === 'boolean', v => (v ? 1 : 0)],
  paymentStatus: ['payment_status', v => ['pending', 'paid'].includes(v)],
  plan: ['plan', v => PLAN_KEYS.includes(v)],
  requestedPlan: ['requested_plan', v => v === null || PLAN_KEYS.includes(v)],
  planExpiry: ['plan_expiry', v => v === null || (typeof v === 'string' && DATE_RE.test(v))],
  paidAt: ['paid_at', v => v === null || (typeof v === 'string' && DATE_RE.test(v))],
  activatedAt: ['activated_at', v => v === null || (typeof v === 'string' && DATE_RE.test(v))],
  // tashkilot nomi (3-sxema): bitta satr, 1–200 belgi; null — o'chirish
  name: ['name', v => v === null || (typeof v === 'string' && v.trim() !== '' && v.length <= 200 && !/[\u0000-\u001f\u007f]/.test(v)),
    v => (v === null ? null : v.trim())],
};
/** Super-admin / boshqaruv paneli: faqat ORG_FIELDS dagi maydonlar (shaxsiy maydonlar bu yo'l bilan o'zgarmaydi). */
export function patchOrg(db, orgId, fields) {
  if (!ID_RE.test(String(orgId))) fail(404, 'org_not_found');
  if (!fields || typeof fields !== 'object' || Array.isArray(fields) || !Object.keys(fields).length) fail(400, 'bad_field');
  const sets = [], vals = [];
  for (const [k, v] of Object.entries(fields)) {
    const d = ORG_FIELDS[k];
    if (!d || !d[1](v)) fail(400, 'bad_field', { field: k });
    sets.push(`${d[0]} = ?`);
    vals.push(d[2] ? d[2](v) : v);
  }
  return tx(db, () => {
    if (!getOrgRow(db, orgId)) fail(404, 'org_not_found');
    db.prepare(`UPDATE organizations SET ${sets.join(', ')} WHERE id = ?`).run(...vals, orgId);
    if (fields.active === false) {
      db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE org_id = ? AND role IN ('admin', 'employee'))").run(orgId);
    }
    return orgJson(getOrgRow(db, orgId));
  });
}

function applyOrgAction(db, orgId, action, plan, now) {
  const org = ID_RE.test(String(orgId)) ? orgJson(getOrgRow(db, orgId)) : null;
  if (!org) fail(404, 'org_not_found');
  if (action === 'activate') notBlocked(getOrgRow(db, orgId));          // blokni faqat panel-accounts.js::restoreAccount ochadi
  const f = orgActionFields(org, action, plan, now);
  if (!f) fail(400, 'bad_action');
  return patchOrg(db, orgId, f);
}
export function orgAction(db, info, orgId, action, plan, now) {
  requireSuperadmin(info);
  return applyOrgAction(db, orgId, action, plan, now);
}

/**
 * Panel ko'rinishi (egasi so'rovi, 2026-12-23): rekvizitlar (`orgJson` — super-admin ko'radigan maydonlar), tashkilot nomi
 * (`name`, kiritilmagan bo'lsa null) va hisoblangan holat (`status`). Parol / xesh yo'q.
 * Holat qoidasi superadmin-page.js bilan bir xil: faol — active; to'langan, lekin nofaol (yoki bloklangan) — inactive; qolgani — pending.
 */
const panelOrgJson = r => {
  const o = orgJson(r);
  const status = o.active ? 'active' : o.paymentStatus === 'paid' || r.blocked_at ? 'inactive' : 'pending';
  return { ...o, name: r.name ?? null, status };
};

export function panelOrg(db, orgId) {
  const r = ID_RE.test(String(orgId)) ? getOrgRow(db, orgId) : null;
  if (!r) fail(404, 'org_not_found');
  return panelOrgJson(r);
}

export function panelOrgs(db) {
  return db.prepare('SELECT * FROM organizations ORDER BY registered_at DESC, id').all().map(panelOrgJson);
}

/** Panel: super-admin sahifasidagi amallarning o'zi (bitta qoida — orgActionFields; sanalarni server hisoblaydi). */
export function panelOrgAction(db, orgId, action, plan, now) {
  applyOrgAction(db, orgId, action, plan, now);
  return panelOrg(db, orgId);
}

/**
 * Panel: tashkilot adminiga yangi parol (egasi so'rovi, 2026-12-24) — resetEmployeePassword bilan bir xil qoida: parolni server
 * yaratadi, u FAQAT shu javobda qaytadi (bazada faqat xesh). Login o'zgarmaydi, adminning ochiq sessiyalari yopiladi;
 * tashkilot holati va xodimlar hisoblariga tegilmaydi.
 */
export async function panelResetPassword(db, orgId) {
  const u = getUser(db, panelOrg(db, orgId).id);
  notBlocked(getOrgRow(db, orgId));
  if (!u || u.role !== 'admin') fail(404, 'org_not_found');
  const password = genPassword(12);
  const pass = await hashPassword(password);
  tx(db, () => {
    db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(pass, u.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
  });
  return { login: u.login, password };
}

/** Panel: bitta tashkilot xodimlari; faqat o'qish. Telefon berilmaydi (panelga kerak emas — minimallashtirish). */
export function panelEmployees(db, orgId) {
  if (!ID_RE.test(String(orgId)) || !getOrgRow(db, orgId)) fail(404, 'org_not_found');
  return db.prepare('SELECT * FROM employees WHERE org_id = ? ORDER BY created_at, login').all(String(orgId))
    .map(r => { const { phone, ...e } = empJson(r); return e; });
}
