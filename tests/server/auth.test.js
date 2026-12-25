/* O'z server: kirish, tashkilotlar, xodimlar, super-admin, boshqaruv paneli, Firebase hisoblarini ko'chirish
   (Firebase → o'z server, 2-bosqich, egasi qarori 2026-12-21). Baza xotirada, API 127.0.0.1 dagi tasodifiy portda. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.join(__dirname, '..', '..');
const mod = f => import(path.join(ROOT, f));
const Core = require(path.join(ROOT, 'src/js/auth-core.js'));

// Firebase scrypt namunaviy vektori — github.com/firebase/scrypt README ("Hash config" va "user1password" misoli).
const FB = {
  hashConfig: { signerKey: 'jxspr8Ki0RYycVU8zykbdLGjFQ3McFUH0uiiTvC8pVMXAn210wjLNmdZJzxUECKbm0QsEmYUSDzZvpjeJ9WmXA==',
    saltSeparator: 'Bw==', rounds: 8, memCost: 14 },
  salt: '42xEC+ixf3L2lw==',
  hash: 'lSrfV15cpx95/sZS2W9c9Kp6i/LVgQNDNC/qzrCnh1SAyZvqmZqAjTdn3aoItz+VHjoZilo78198JAdRuid5lQ==',
  password: 'user1password',
};

async function startApi(opts = {}) {
  const { openDb } = await mod('server/db.js');
  const { createHandler } = await mod('server/http.js');
  const db = opts.db || openDb(':memory:');
  const srv = http.createServer(createHandler(db, opts));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, p, body, { cookie, headers = {} } = {}) => {
    const h = { ...headers };
    if (body !== undefined) h['Content-Type'] = h['Content-Type'] || 'application/json';
    if (cookie) h.Cookie = cookie;
    const r = await fetch(base + p, { method, headers: h, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
    const sc = r.headers.get('set-cookie');
    return { status: r.status, body: await r.json(), cookie: sc ? sc.split(';')[0] : null, setCookie: sc };
  };
  return { db, call, base, close: () => new Promise(r => srv.close(r)) };
}

const REG = { inn: '123456789', phone: '+998901234567', firstName: 'Ahmad', lastName: 'Karimov', login: 'a.karimov',
  password: 'parol1234', employeeCount: 3, consentVersion: Core.CONSENT_VERSION };

test('parollar: o\'z scrypt, Firebase scrypt (namunaviy vektor), qayta xeshlash belgisi', async () => {
  const P = await mod('server/passwords.js');
  const h = await P.hashPassword('maxfiy-parol');
  assert.match(h, /^scrypt\$15\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  assert.equal(await P.verifyPassword('maxfiy-parol', h), true);
  assert.equal(await P.verifyPassword('maxfiy-paroL', h), false);
  assert.equal(P.needsRehash(h), false);
  assert.equal((await P.firebaseScrypt(FB.password, FB.salt, FB.hashConfig)).toString('base64'), FB.hash);
  const fb = `fbscrypt$${FB.salt}$${FB.hash}`;
  assert.equal(await P.verifyPassword(FB.password, fb, FB.hashConfig), true);
  assert.equal(await P.verifyPassword('user2password', fb, FB.hashConfig), false);
  assert.equal(await P.verifyPassword(FB.password, fb, null), false, 'sozlamasiz Firebase xeshi qabul qilinmaydi');
  assert.equal(P.needsRehash(fb), true);
  for (const bad of ['', 'x', 'scrypt$1$2', null]) assert.equal(await P.verifyPassword('a', bad), false);
  await assert.rejects(P.hashPassword('qisqa'));
  assert.match(P.genPassword(), /^[abcdefghjkmnpqrstuvwxyz23456789]{12}$/);
});

test('server va mijoz bir xil qoidada: tariflar, login tavsiyasi, rozilik versiyasi, super-admin amallari', async () => {
  const A = await mod('server/accounts.js');
  const H = await mod('server/http.js');
  for (const k of Object.keys(Core.PLANS)) {
    assert.deepEqual(A.DEFAULT_PLANS[k], { maxUsers: Core.PLANS[k].maxUsers, priceMonthly: Core.PLANS[k].priceMonthly }, k);
  }
  assert.deepEqual(Object.keys(A.DEFAULT_PLANS), Object.keys(Core.PLANS));
  assert.equal(String(A.LOGIN_RE), String(Core.LOGIN_RE));
  assert.equal(H.CONSENT_VERSION, Core.CONSENT_VERSION);
  for (const [f, l] of [['Ahmad', 'Karimov'], ['Шерзод', 'Юлдашев'], ['', ''], ['Ali', ''], ['Ğani', 'Şukurov']]) {
    assert.equal(A.suggestLogin(f, l), Core.suggestLogin(f, l));
    for (const n of [1, 2, 17]) assert.equal(A.loginCandidate(A.suggestLogin(f, l), n), Core.loginCandidate(Core.suggestLogin(f, l), n));
  }
  const now = Date.parse('2026-12-22T09:00:00Z');
  const orgs = [{}, { planExpiry: '2026-12-01' }, { planExpiry: '2027-01-10' }];
  for (const org of orgs) for (const [a, p] of [['confirm-payment'], ['activate'], ['deactivate'], ['apply-plan', 'pro'], ['apply-plan', 'x'], ['extend'], ['zzz']]) {
    assert.deepEqual(A.orgActionFields(org, a, p, now), Core.orgActionFields(org, a, p, now), `${a} ${JSON.stringify(org)}`);
  }
  assert.deepEqual(A.orgActionFields({ planExpiry: '2027-01-10' }, 'extend', undefined, now), { planExpiry: '2027-02-09' });
});

test('bazada faqat Firestore\'dagi maydonlar + tashkilot nomi (yangi shaxsiy maydon yo\'q, email yo\'q)', async () => {
  const { openDb } = await mod('server/db.js');
  const db = openDb(':memory:');
  const cols = t => db.prepare(`SELECT name FROM pragma_table_info('${t}')`).all().map(r => r.name);
  assert.deepEqual(cols('organizations'), ['id', 'inn', 'phone', 'first_name', 'last_name', 'login', 'employee_count', 'plan', 'active',
    'payment_status', 'registered_at', 'consent_version', 'consent_at', 'requested_plan', 'plan_expiry', 'paid_at', 'activated_at',
    'name', 'blocked_at', 'delete_at']);   // 4-sxema: bloklash vaqtlari; 3-sxema: tashkilot nomi (egasi so'rovi, 2026-12-23) — shaxsiy ma'lumot emas
  assert.deepEqual(cols('employees'), ['id', 'org_id', 'name', 'role', 'phone', 'login', 'created_at', 'active', 'blocked_at', 'delete_at']);
  assert.deepEqual(cols('account_log'), ['id', 'at', 'action', 'role', 'account_id', 'actor'], 'jurnalda shaxsiy ma\'lumot yo\'q');
  assert.deepEqual(cols('users'), ['id', 'login', 'pass', 'role', 'org_id', 'created_at']);
  assert.deepEqual(cols('sessions'), ['token_hash', 'user_id', 'created_at', 'expires_at']);
});

test('to\'liq oqim: ro\'yxatdan o\'tish → super-admin faollashtiradi → admin xodim qo\'shadi → xodim kiradi', async () => {
  const { createSuperadmin } = await mod('server/admin-cli.js');
  let t = Date.parse('2026-12-22T09:00:00Z');
  const { createLimiter } = await mod('server/http.js');
  const big = () => createLimiter({ windowMs: 60_000, max: 1000 });
  const api = await startApi({ now: () => t, authLimiter: big(), writeLimiter: big() });
  const { call } = api;
  try {
    // ro'yxatdan o'tish: sessiya ochilmaydi, tashkilot nofaol
    const reg = await call('POST', '/api/v1/auth/register', REG);
    assert.equal(reg.status, 200);
    assert.equal(reg.cookie, null);
    assert.equal(reg.body.org.active, false);
    assert.equal(reg.body.org.plan, 'basic');
    assert.equal(reg.body.org.paymentStatus, 'pending');
    assert.equal(reg.body.org.consentVersion, Core.CONSENT_VERSION);
    const orgId = reg.body.org.id;
    assert.match(orgId, /^[A-Za-z0-9_-]{20}$/);
    assert.equal((await call('POST', '/api/v1/auth/register', REG)).body.error, 'login_taken');
    assert.equal((await call('POST', '/api/v1/auth/register', { ...REG, login: 'b.x', inn: '12' })).body.error, 'inn');
    assert.equal((await call('POST', '/api/v1/auth/register', { ...REG, login: 'c.x', consentVersion: '2020-01-01' })).body.error, 'consent');
    assert.equal((await call('POST', '/api/v1/auth/register', { ...REG, login: 'd.x', email: 'a@b.c' })).status, 400, 'noma\'lum kalit');
    assert.equal((await call('POST', '/api/v1/auth/register', { ...REG, login: 'e.x', firstName: 'x'.repeat(61) })).body.error, 'bad_field');

    // nofaol tashkilot admini kira olmaydi
    const l0 = await call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: 'parol1234' });
    assert.deepEqual([l0.status, l0.body.error], [403, 'org_inactive']);
    assert.equal((await call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: 'xato12345' })).body.error, 'bad_credentials');
    assert.equal((await call('POST', '/api/v1/auth/login', { login: 'yoq', password: 'xato12345' })).body.error, 'bad_credentials');

    // super-admin
    await createSuperadmin(api.db, 'boss', 'juda-uzun-parol', t);
    assert.equal((await call('POST', '/api/v1/auth/login', { login: 'boss', password: 'juda-uzun-parol' })).body.error, 'use_sa_page');
    const sa = await call('POST', '/api/v1/auth/login', { login: 'boss', password: 'juda-uzun-parol', page: 'superadmin' });
    assert.equal(sa.status, 200);
    assert.match(sa.setCookie, /^uc_sid=[A-Za-z0-9_-]{43}; Path=\/api\/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800$/);
    assert.equal(sa.body.session.role, 'superadmin');
    const list = await call('GET', '/api/v1/admin/orgs', undefined, { cookie: sa.cookie });
    assert.deepEqual(list.body.orgs.map(o => o.login), ['a.karimov']);
    assert.equal((await call('GET', '/api/v1/admin/orgs')).status, 401);
    for (const a of ['confirm-payment', 'activate']) {
      assert.equal((await call('POST', `/api/v1/admin/orgs/${orgId}/action`, { action: a }, { cookie: sa.cookie })).status, 200, a);
    }
    const org1 = (await call('GET', '/api/v1/admin/orgs', undefined, { cookie: sa.cookie })).body.orgs[0];
    assert.deepEqual([org1.active, org1.paymentStatus, org1.paidAt, org1.activatedAt, org1.planExpiry], [true, 'paid', '2026-12-22', '2026-12-22', '2027-01-21']);
    assert.equal((await call('POST', `/api/v1/admin/orgs/${orgId}/action`, { action: 'x' }, { cookie: sa.cookie })).body.error, 'bad_action');

    // admin
    const ad = await call('POST', '/api/v1/auth/login', { login: 'A.Karimov ', password: 'parol1234' });
    assert.equal(ad.status, 200);
    assert.deepEqual(ad.body.session, { role: 'admin', uid: orgId, orgId, login: 'a.karimov', name: 'Ahmad Karimov', active: true });
    const me = await call('GET', '/api/v1/auth/me', undefined, { cookie: ad.cookie });
    assert.deepEqual(me.body.session, ad.body.session);
    assert.equal((await call('GET', '/api/v1/admin/orgs', undefined, { cookie: ad.cookie })).status, 403);
    assert.equal((await call('POST', `/api/v1/admin/orgs/${orgId}/action`, { action: 'extend' }, { cookie: ad.cookie })).status, 403);
    assert.equal((await call('GET', `/api/v1/orgs/${orgId}`, undefined, { cookie: ad.cookie })).body.org.inn, '123456789');
    // CSRF: boshqa Origin / JSON bo'lmagan tur
    assert.equal((await call('POST', `/api/v1/orgs/${orgId}/requested-plan`, { plan: 'pro' }, { cookie: ad.cookie, headers: { Origin: 'https://evil.example' } })).status, 403);
    assert.equal((await call('POST', `/api/v1/orgs/${orgId}/requested-plan`, 'plan=pro', { cookie: ad.cookie, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).status, 415);
    assert.equal((await call('POST', `/api/v1/orgs/${orgId}/requested-plan`, { plan: 'pro' }, { cookie: ad.cookie })).body.org.requestedPlan, 'pro');
    assert.equal((await call('POST', `/api/v1/orgs/${orgId}/requested-plan`, { plan: 'gold' }, { cookie: ad.cookie })).body.error, 'unknown_plan');

    const added = [];
    for (let i = 0; i < 5; i++) {
      const r = await call('POST', `/api/v1/orgs/${orgId}/employees`, { name: 'Ali Valiyev', role: 'Muhandis', phone: '+998901112233' }, { cookie: ad.cookie });
      assert.equal(r.status, 200);
      added.push(r.body.employee);
    }
    assert.deepEqual(added.map(e => e.login), ['a.valiyev', 'a.valiyev2', 'a.valiyev3', 'a.valiyev4', 'a.valiyev5']);
    assert.match(added[0].password, /^[a-z2-9]{12}$/);
    const lim = await call('POST', `/api/v1/orgs/${orgId}/employees`, { name: 'Bo Ri' }, { cookie: ad.cookie });
    assert.deepEqual([lim.status, lim.body.error, lim.body.detail], [403, 'plan_limit', { plan: 'basic', n: 5 }]);
    const emps = (await call('GET', `/api/v1/orgs/${orgId}/employees`, undefined, { cookie: ad.cookie })).body.employees;
    assert.equal(emps.length, 5);
    assert.equal(emps.some(e => 'password' in e || 'pass' in e), false, 'ro\'yxatda parol yo\'q');

    // xodim
    const e0 = added[0];
    const em = await call('POST', '/api/v1/auth/login', { login: e0.login, password: e0.password });
    assert.equal(em.body.session.role, 'employee');
    assert.equal((await call('GET', `/api/v1/orgs/${orgId}`, undefined, { cookie: em.cookie })).status, 200);
    assert.equal((await call('GET', `/api/v1/orgs/${orgId}/employees`, undefined, { cookie: em.cookie })).status, 403);
    // parolni tiklash: o'sha login, eski parol va sessiya bekor
    const rs = await call('POST', `/api/v1/orgs/${orgId}/employees/${e0.id}/reset-password`, {}, { cookie: ad.cookie });
    assert.deepEqual([rs.body.employee.login, rs.body.employee.previousLogin], [e0.login, e0.login]);
    assert.equal((await call('GET', '/api/v1/auth/me', undefined, { cookie: em.cookie })).body.session, null);
    assert.equal((await call('POST', '/api/v1/auth/login', { login: e0.login, password: e0.password })).body.error, 'bad_credentials');
    const em2 = await call('POST', '/api/v1/auth/login', { login: e0.login, password: rs.body.employee.password });
    assert.equal(em2.status, 200);
    // faolsizlantirish
    assert.equal((await call('POST', `/api/v1/orgs/${orgId}/employees/${e0.id}/active`, { active: false }, { cookie: ad.cookie })).body.employee.active, false);
    assert.equal((await call('GET', '/api/v1/auth/me', undefined, { cookie: em2.cookie })).body.session, null);
    assert.equal((await call('POST', '/api/v1/auth/login', { login: e0.login, password: rs.body.employee.password })).body.error, 'emp_inactive');
    // o'chirish — hisob ham yo'qoladi
    assert.equal((await call('DELETE', `/api/v1/orgs/${orgId}/employees/${added[1].id}`, undefined, { cookie: ad.cookie })).status, 200);
    assert.equal((await call('POST', '/api/v1/auth/login', { login: added[1].login, password: added[1].password })).body.error, 'bad_credentials');
    assert.equal(api.db.prepare('SELECT COUNT(*) AS n FROM users WHERE id = ?').get(added[1].id).n, 0);
    // boshqa tashkilot xodimiga tegib bo'lmaydi
    const reg2 = await call('POST', '/api/v1/auth/register', { ...REG, login: 'b.boshqa' });
    assert.equal((await call('DELETE', `/api/v1/orgs/${reg2.body.org.id}/employees/${added[2].id}`, undefined, { cookie: ad.cookie })).status, 403);
    assert.equal((await call('DELETE', `/api/v1/orgs/${orgId}/employees/${reg2.body.org.id}`, undefined, { cookie: ad.cookie })).status, 404);

    // tashkilot o'chirilsa (super-admin) — a'zolar sessiyasi yopiladi
    const em3 = await call('POST', '/api/v1/auth/login', { login: added[2].login, password: added[2].password });
    assert.equal((await call('POST', `/api/v1/admin/orgs/${orgId}/action`, { action: 'deactivate' }, { cookie: sa.cookie })).body.org.active, false);
    for (const c of [ad.cookie, em3.cookie]) assert.equal((await call('GET', '/api/v1/auth/me', undefined, { cookie: c })).body.session, null);

    // parol almashtirish va chiqish
    const sa2 = await call('POST', '/api/v1/auth/password', { oldPassword: 'xato', newPassword: 'yangi-parol-123' }, { cookie: sa.cookie });
    assert.equal(sa2.body.error, 'bad_credentials');
    assert.equal((await call('POST', '/api/v1/auth/password', { oldPassword: 'juda-uzun-parol', newPassword: 'yangi-parol-123' }, { cookie: sa.cookie })).status, 200);
    assert.equal((await call('GET', '/api/v1/auth/me', undefined, { cookie: sa.cookie })).body.session, null);
    const sa3 = await call('POST', '/api/v1/auth/login', { login: 'boss', password: 'yangi-parol-123', page: 'superadmin' });
    assert.equal((await call('POST', '/api/v1/auth/logout', {}, { cookie: sa3.cookie })).setCookie.includes('Max-Age=0'), true);
    assert.equal((await call('GET', '/api/v1/auth/me', undefined, { cookie: sa3.cookie })).body.session, null);

    // sessiya muddati — 8 soat
    const sa4 = await call('POST', '/api/v1/auth/login', { login: 'boss', password: 'yangi-parol-123', page: 'superadmin' });
    t += 8 * 3600 * 1000;
    assert.equal((await call('GET', '/api/v1/auth/me', undefined, { cookie: sa4.cookie })).body.session, null);
  } finally { await api.close(); }
});

test('tezlik chegarasi: bitta loginga ko\'p xato urinish — 429', async () => {
  const { createLimiter } = await mod('server/http.js');
  const api = await startApi({ authLimiter: createLimiter({ windowMs: 60_000, max: 1000 }), loginFailLimiter: createLimiter({ windowMs: 60_000, max: 3 }) });
  try {
    await api.call('POST', '/api/v1/auth/register', REG);
    for (let i = 0; i < 3; i++) assert.equal((await api.call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: 'xato-' + i })).status, 401);
    assert.equal((await api.call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: 'parol1234' })).status, 429);
  } finally { await api.close(); }
});

test('boshqaruv paneli: token bilan faqat to\'lov / tarif maydonlari va tashkilot nomi o\'zgaradi; token sozlanmagan — 404', async () => {
  const token = 'p'.repeat(40);
  const off = await startApi();
  try { assert.equal((await off.call('GET', '/api/v1/panel/orgs/x')).status, 404); } finally { await off.close(); }
  const api = await startApi({ panelToken: token });
  const auth = { headers: { Authorization: 'Bearer ' + token } };
  try {
    const reg = (await api.call('POST', '/api/v1/auth/register', REG)).body.org;
    const id = reg.id;
    assert.equal((await api.call('GET', `/api/v1/panel/orgs/${id}`, undefined, { headers: { Authorization: 'Bearer ' + 'q'.repeat(40) } })).status, 401);
    const g = await api.call('GET', `/api/v1/panel/orgs/${id}`, undefined, auth);
    assert.deepEqual(g.body.org, { ...reg, name: null, status: 'pending' });
    const p = await api.call('PATCH', `/api/v1/panel/orgs/${id}`, { active: true, paymentStatus: 'paid', plan: 'standard', planExpiry: '2027-03-01', paidAt: '2026-12-22', requestedPlan: null }, auth);
    assert.deepEqual(p.body.org, { ...reg, name: null, status: 'active', plan: 'standard', active: true, paymentStatus: 'paid', planExpiry: '2027-03-01', paidAt: '2026-12-22' });
    // tashkilot nomi: panel kiritadi / o'chiradi; bo'sh, uzun, ko'p satrli — rad
    const nm = async name => api.call('PATCH', `/api/v1/panel/orgs/${id}`, { name }, auth);
    assert.equal((await nm('  "Namuna" MChJ ')).body.org.name, '"Namuna" MChJ');
    for (const bad of ['', '   ', 'x'.repeat(201), 'a\nb', 5]) assert.equal((await nm(bad)).status, 400, JSON.stringify(bad));
    assert.equal((await api.call('GET', `/api/v1/panel/orgs/${id}`, undefined, auth)).body.org.name, '"Namuna" MChJ');
    assert.equal((await nm(null)).body.org.name, null);
    // nofaol, lekin to'langan — inactive
    assert.equal((await api.call('PATCH', `/api/v1/panel/orgs/${id}`, { active: false }, auth)).body.org.status, 'inactive');
    await api.call('PATCH', `/api/v1/panel/orgs/${id}`, { active: true }, auth);
    assert.equal((await api.call('PATCH', `/api/v1/panel/orgs/${id}`, { phone: '+1' }, auth)).status, 400, 'shaxsiy maydon panel orqali o\'zgarmaydi');
    assert.equal((await api.call('PATCH', `/api/v1/panel/orgs/${id}`, { planExpiry: '1 mart' }, auth)).status, 400);
    assert.equal((await api.call('PATCH', '/api/v1/panel/orgs/yoq', { active: true }, auth)).status, 404);
    assert.deepEqual((await api.call('GET', '/api/v1/config/plans')).body, { plans: null });
    const plans = { basic: { priceMonthly: 120000, maxUsers: 3 }, standard: { priceMonthly: 300000, maxUsers: 20 }, pro: { priceMonthly: 600000, maxUsers: -1 } };
    assert.equal((await api.call('PUT', '/api/v1/panel/plans', { ...plans, basic: { priceMonthly: 5, maxUsers: 3 } }, auth)).body.error, 'bad_plans');
    assert.deepEqual((await api.call('PUT', '/api/v1/panel/plans', plans, auth)).body.plans, plans);
    assert.deepEqual((await api.call('GET', '/api/v1/config/plans')).body.plans, plans);
    const remote = JSON.parse(JSON.stringify(Core.PLANS));
    assert.equal(Core.applyRemotePlans(remote, plans), true, 'mijoz shu hujjatni qabul qiladi');
    // panel narxi — limitga ta'sir qiladi (basic: 3)
    const ad = await api.call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: 'parol1234' });
    await api.call('PATCH', `/api/v1/panel/orgs/${id}`, { plan: 'basic' }, auth);
    for (let i = 0; i < 3; i++) assert.equal((await api.call('POST', `/api/v1/orgs/${id}/employees`, { name: 'Ali Valiyev' }, { cookie: ad.cookie })).status, 200);
    assert.equal((await api.call('POST', `/api/v1/orgs/${id}/employees`, { name: 'Ali Valiyev' }, { cookie: ad.cookie })).body.error, 'plan_limit');
  } finally { await api.close(); }
});

test('boshqaruv paneli: tashkilotlar ro\'yxati rekvizitlari bilan va xodimlar — faqat o\'qish, token bilan', async () => {
  const token = 'p'.repeat(40);
  const off = await startApi();
  try {
    assert.equal((await off.call('GET', '/api/v1/panel/orgs')).status, 404);
  } finally { await off.close(); }
  const api = await startApi({ panelToken: token });
  const auth = { headers: { Authorization: 'Bearer ' + token } };
  try {
    const reg = (await api.call('POST', '/api/v1/auth/register', REG)).body.org;
    const id = reg.id;
    assert.equal((await api.call('GET', '/api/v1/panel/orgs')).status, 401);
    assert.equal((await api.call('GET', `/api/v1/panel/orgs/${id}/employees`)).status, 401);
    await api.call('PATCH', `/api/v1/panel/orgs/${id}`, { active: true, paymentStatus: 'paid' }, auth);
    const ad = await api.call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: 'parol1234' });
    assert.equal((await api.call('POST', `/api/v1/orgs/${id}/employees`, { name: 'Ali Valiyev', role: 'muhandis' }, { cookie: ad.cookie })).status, 200);
    const list = await api.call('GET', '/api/v1/panel/orgs', undefined, auth);
    assert.equal(list.status, 200);
    assert.equal(list.body.orgs.length, 1);
    const sa = list.body.orgs[0];
    // super-admin ko'radigan maydonlar + tashkilot nomi va hisoblangan holat
    assert.deepEqual(Object.keys(sa).sort(), [...Object.keys(reg), 'name', 'status'].sort());
    assert.deepEqual([sa.name, sa.status], [null, 'active']);
    for (const k of ['inn', 'phone', 'firstName', 'lastName', 'login']) assert.equal(sa[k], reg[k], k);
    const em = await api.call('GET', `/api/v1/panel/orgs/${id}/employees`, undefined, auth);
    assert.equal(em.status, 200);
    assert.equal(em.body.employees.length, 1);
    assert.deepEqual(Object.keys(em.body.employees[0]).sort(), ['active', 'createdAt', 'id', 'login', 'name', 'orgId', 'role'], 'xodim telefoni berilmaydi');
    assert.equal(em.body.employees[0].name, 'Ali Valiyev');
    assert.ok(!JSON.stringify(em.body).includes('pass'), 'parol / xesh chiqmaydi');
    assert.ok(!JSON.stringify(list.body).includes('pass'));
    assert.equal((await api.call('GET', '/api/v1/panel/orgs/yoq/employees', undefined, auth)).status, 404);
    assert.equal((await api.call('POST', '/api/v1/panel/orgs', {}, auth)).status, 405);
    assert.equal((await api.call('DELETE', `/api/v1/panel/orgs/${id}/employees`, undefined, auth)).status, 405);
  } finally { await api.close(); }
});

test('boshqaruv paneli: kirgan foydalanuvchilar (admin, xodim, super-admin) sessiyasi bilan yopiq', async () => {
  const { createSuperadmin } = await mod('server/admin-cli.js');
  const { createLimiter } = await mod('server/http.js');
  const api = await startApi({ panelToken: 'p'.repeat(40), authLimiter: createLimiter({ windowMs: 60_000, max: 1000 }) });
  try {
    await createSuperadmin(api.db, 'boss', 'juda-uzun-parol-1');
    const sa = await api.call('POST', '/api/v1/auth/login', { login: 'boss', password: 'juda-uzun-parol-1', page: 'superadmin' });
    const id = (await api.call('POST', '/api/v1/auth/register', REG)).body.org.id;
    assert.equal((await api.call('POST', `/api/v1/admin/orgs/${id}/action`, { action: 'activate' }, { cookie: sa.cookie })).status, 200);
    const ad = await api.call('POST', '/api/v1/auth/login', { login: REG.login, password: REG.password });
    const e = (await api.call('POST', `/api/v1/orgs/${id}/employees`, { name: 'Ali Valiyev' }, { cookie: ad.cookie })).body.employee;
    const em = await api.call('POST', '/api/v1/auth/login', { login: e.login, password: e.password || e.pwd });
    for (const [who, s] of [['super-admin', sa], ['admin', ad], ['xodim', em]]) {
      assert.ok(s.cookie, who);
      for (const [m, p, b] of [['GET', 'orgs'], ['GET', `orgs/${id}`], ['GET', `orgs/${id}/employees`], ['PATCH', `orgs/${id}`, { plan: 'pro' }], ['PUT', 'plans', {}],
        ['POST', `orgs/${id}/action`, { action: 'extend' }], ['POST', `orgs/${id}/reset-password`, {}],
        ['GET', 'accounts'], ['POST', `accounts/${id}/block`, {}], ['POST', `accounts/${id}/restore`, {}], ['POST', `accounts/${id}/delete`, { confirm: id }]]) {
        const r = await api.call(m, '/api/v1/panel/' + p, b, { cookie: s.cookie });
        assert.deepEqual([r.status, r.body], [401, { error: 'panel_auth' }], `${who}: ${m} ${p}`);
      }
    }
  } finally { await api.close(); }
});

test('boshqaruv paneli: super-admin amallari — super-admin API si bilan aynan bir xil natija', async () => {
  const { createSuperadmin } = await mod('server/admin-cli.js');
  const { createLimiter } = await mod('server/http.js');
  let t = Date.parse('2026-12-24T09:00:00Z');
  const big = () => createLimiter({ windowMs: 60_000, max: 1000 });
  const auth = { headers: { Authorization: 'Bearer ' + 'p'.repeat(40) } };
  const api = await startApi({ panelToken: 'p'.repeat(40), now: () => t, authLimiter: big(), writeLimiter: big() });
  try {
    await createSuperadmin(api.db, 'boss', 'juda-uzun-parol-1', t);
    const sa = await api.call('POST', '/api/v1/auth/login', { login: 'boss', password: 'juda-uzun-parol-1', page: 'superadmin' });
    const a = (await api.call('POST', '/api/v1/auth/register', REG)).body.org.id;
    const b = (await api.call('POST', '/api/v1/auth/register', { ...REG, login: 'b.karimov' })).body.org.id;
    const cut = ({ id, login, name, status, ...o }) => o;
    for (const [action, plan] of [['confirm-payment'], ['activate'], ['extend'], ['apply-plan', 'pro'], ['deactivate'], ['activate']]) {
      const body = plan ? { action, plan } : { action };
      const s = await api.call('POST', `/api/v1/admin/orgs/${a}/action`, body, { cookie: sa.cookie });
      const p = await api.call('POST', `/api/v1/panel/orgs/${b}/action`, body, auth);
      assert.deepEqual([s.status, p.status], [200, 200], action);
      assert.deepEqual(cut(p.body.org), cut(s.body.org), action);
      assert.equal(p.body.org.status, action === 'deactivate' ? 'inactive' : action === 'confirm-payment' ? 'inactive' : 'active', action);
      t += 86400000 / 8;
      if (sa.cookie) sa.cookie = (await api.call('POST', '/api/v1/auth/login', { login: 'boss', password: 'juda-uzun-parol-1', page: 'superadmin' })).cookie;
    }
    const act = (id, body) => api.call('POST', `/api/v1/panel/orgs/${id}/action`, body, auth);
    assert.equal((await act(b, { action: 'delete' })).body.error, 'bad_action');
    assert.equal((await act(b, { action: 'apply-plan', plan: 'vip' })).body.error, 'bad_action');
    assert.equal((await act(b, { action: 'extend', phone: '1' })).status, 400);
    assert.equal((await act('yoq', { action: 'extend' })).status, 404);
    assert.equal((await api.call('GET', `/api/v1/panel/orgs/${b}/action`, undefined, auth)).status, 405);
  } finally { await api.close(); }
});

test('boshqaruv paneli: tashkilot adminiga yangi parol', async () => {
  const { createLimiter } = await mod('server/http.js');
  const auth = { headers: { Authorization: 'Bearer ' + 'p'.repeat(40) } };
  const api = await startApi({ panelToken: 'p'.repeat(40), authLimiter: createLimiter({ windowMs: 60_000, max: 1000 }) });
  try {
    const id = (await api.call('POST', '/api/v1/auth/register', REG)).body.org.id;
    const other = (await api.call('POST', '/api/v1/auth/register', { ...REG, login: 'b.karimov' })).body.org.id;
    for (const o of [id, other]) await api.call('PATCH', `/api/v1/panel/orgs/${o}`, { active: true }, auth);
    const login = (password, l = REG.login) => api.call('POST', '/api/v1/auth/login', { login: l, password });
    const me = async c => (await api.call('GET', '/api/v1/auth/me', undefined, { cookie: c })).body.session;
    const set = (o, body) => api.call('POST', `/api/v1/panel/orgs/${o}/reset-password`, body, auth);
    const s1 = await login(REG.password), s2 = await login(REG.password, 'b.karimov');
    const emp = (await api.call('POST', `/api/v1/orgs/${id}/employees`, { name: 'Ali Valiyev' }, { cookie: s1.cookie })).body.employee;
    const se = await login(emp.password, emp.login);
    const before = (await api.call('GET', `/api/v1/panel/orgs/${id}`, undefined, auth)).body.org;

    // server yaratadi: javobda bir marta; eski parol va eski sessiya ishlamaydi, bazada — faqat xesh
    const g = await set(id, {});
    assert.equal(g.status, 200);
    assert.deepEqual(Object.keys(g.body), ['login', 'password']);
    assert.equal(g.body.login, REG.login);
    assert.match(g.body.password, /^[a-z2-9]{12}$/);
    assert.equal(await me(s1.cookie), null, 'admin sessiyasi yopildi');
    assert.equal((await login(REG.password)).body.error, 'bad_credentials');
    assert.equal((await login(g.body.password)).status, 200);
    assert.ok(!JSON.stringify(api.db.prepare('SELECT * FROM users').all()).includes(g.body.password));
    // xodim va boshqa tashkilotga ta'sir yo'q, tashkilot yozuvi o'zgarmaydi
    assert.ok(await me(se.cookie));
    assert.ok(await me(s2.cookie));
    assert.deepEqual((await api.call('GET', `/api/v1/panel/orgs/${id}`, undefined, auth)).body.org, before);

    // tanada boshqa kalit — rad, parol o'zgarmaydi
    assert.equal((await set(id, { password: 'yangi-parol-77' })).status, 400);
    assert.equal((await login(g.body.password)).status, 200);
    assert.equal((await api.call('GET', `/api/v1/panel/orgs/${id}/reset-password`, undefined, auth)).status, 405);
    // xodim ID si bilan ishlamaydi
    assert.equal((await set(emp.id, {})).status, 404);
    const none = await set('yoq', {});
    assert.deepEqual([none.status, none.body], [404, { error: 'org_not_found' }]);

    // ko'p xato urinishdan bloklangan login yangi paroldan keyin darhol kiradi
    for (let i = 0; i < 11; i++) await login('xato-parol-0');
    assert.equal((await login(g.body.password)).status, 429);
    const u = (await set(id, {})).body.password;
    assert.equal((await login(u)).status, 200);
  } finally { await api.close(); }
});

test('panel tokeni: PANEL_TOKEN (.env) ustun, keyin fayl; qisqa — o\'chiq, qiymati jurnalga chiqmaydi', async () => {
  const { readPanelToken } = await mod('server/panel-token.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-token-'));
  try {
    const f = path.join(dir, 't');
    fs.writeFileSync(f, 'f'.repeat(64) + '\n');
    const env = { PANEL_TOKEN: 'e'.repeat(64), PANEL_TOKEN_FILE: f };
    assert.equal(readPanelToken(env), 'e'.repeat(64));
    assert.equal('PANEL_TOKEN' in env, false, 'o\'qilgach muhitdan olib tashlanadi');
    assert.equal(readPanelToken({ PANEL_TOKEN: '', PANEL_TOKEN_FILE: f }), 'f'.repeat(64));
    assert.equal(readPanelToken({ PANEL_TOKEN_FILE: path.join(dir, 'yoq') }), null);
    assert.equal(readPanelToken({}), null);
    const logs = [];
    assert.equal(readPanelToken({ PANEL_TOKEN: 'qisqa-token', PANEL_TOKEN_FILE: f }, m => logs.push(m)), null, 'faylga jimgina o\'tilmaydi');
    assert.equal(logs.length, 1);
    assert.ok(!logs[0].includes('qisqa-token'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('migratsiya 2 → 4: mavjud tashkilot, xodim va hisoblar o\'zgarmaydi, nom va blok — null', async () => {
  const { openDb, SCHEMA_VERSION } = await mod('server/db.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-mig-'));
  const file = path.join(dir, 'a.db');
  const TABLES = ['organizations', 'employees', 'users', 'stats'];
  const dump = db => TABLES.map(t => db.prepare(`SELECT * FROM ${t} ORDER BY id`).all().map(r => ({ ...r })));
  try {
    let db = openDb(file);
    db.exec(`DROP TABLE account_log; ALTER TABLE organizations DROP COLUMN blocked_at; ALTER TABLE organizations DROP COLUMN delete_at;
      ALTER TABLE employees DROP COLUMN blocked_at; ALTER TABLE employees DROP COLUMN delete_at`);
    db.exec('ALTER TABLE organizations DROP COLUMN name; UPDATE schema_version SET v = 2');   // 2-sxema holati
    db.exec(`INSERT INTO organizations (id, inn, phone, first_name, last_name, login, plan, active, payment_status)
      VALUES ('org1', '123456789', '+998901234567', 'Ahmad', 'Karimov', 'a.karimov', 'pro', 1, 'paid');
      INSERT INTO employees (id, org_id, name, login, active) VALUES ('e1', 'org1', 'Ali Valiyev', 'x.1', 1);
      INSERT INTO users (id, login, pass, role, org_id, created_at) VALUES ('org1', 'a.karimov', 'h', 'admin', 'org1', '2026-12-22');
      UPDATE stats SET visitors = 7, views = 9`);
    const before = dump(db);
    db.close();
    db = openDb(file);
    assert.equal(db.prepare('SELECT v FROM schema_version').get().v, SCHEMA_VERSION);
    Object.assign(before[0][0], { name: null, blocked_at: null, delete_at: null });
    Object.assign(before[1][0], { blocked_at: null, delete_at: null });
    assert.deepEqual(dump(db), before);
    db.close();
    openDb(file).close();   // qayta ochish — migratsiya takrorlanmaydi
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('Firebase hisoblari → import: ID, rollar, parol (Firebase xeshi bilan kiradi va qayta xeshlanadi)', async () => {
  const { buildAccountsExport } = await mod('scripts/firestore-export.mjs');
  const { parseAccounts, importAccounts } = await mod('server/import-accounts.js');
  const { openDb } = await mod('server/db.js');
  const dom = 'proj.firebaseapp.com';
  const doc = buildAccountsExport({
    projectId: 'proj', exportedAt: '2026-12-22T00:00:00.000Z', domain: dom, hashConfig: FB.hashConfig,
    orgs: [{ id: 'ORGUID1', data: { inn: '123456789', phone: '+998901234567', firstName: 'Ahmad', lastName: 'Karimov', login: 'a.karimov',
      employeeCount: 2, plan: 'standard', active: true, paymentStatus: 'paid', registeredAt: '2026-11-30', consentVersion: '2026-11-21',
      consentAt: { toDate: () => new Date('2026-11-30T10:00:00Z') }, planExpiry: '2027-01-30', fullName: 'eski maydon' } }],
    emps: [{ id: 'EMPUID1', data: { orgId: 'ORGUID1', name: 'Ali Valiyev', role: 'Muhandis', phone: '+998901112233', login: 'a.valiyev', createdAt: '2026-12-01', active: true } },
      { id: 'EMPUID2', data: { orgId: 'YOQ', name: 'X Y', login: 'x.y', active: true } }],
    plans: { basic: { priceMonthly: 99000, maxUsers: 5 }, standard: { priceMonthly: 299000, maxUsers: 20 }, pro: { priceMonthly: 599000, maxUsers: -1 } },
    users: [
      { uid: 'ORGUID1', email: `a.karimov@users.${dom}`, passwordHash: FB.hash, passwordSalt: FB.salt },
      { uid: 'EMPUID1', email: `a.valiyev@users.${dom}`, passwordHash: FB.hash, passwordSalt: FB.salt, disabled: true },
      { uid: 'SAUID', email: 'egasi@gmail.com', passwordHash: FB.hash, passwordSalt: FB.salt, customClaims: { superadmin: true } },
      { uid: 'OLDUID', email: `eski@users.${dom}`, passwordHash: FB.hash, passwordSalt: FB.salt },
    ],
  });
  assert.equal(JSON.stringify(doc).includes('@'), false, 'eksportda email yo\'q');
  assert.deepEqual(doc.dropped, { fullName: 1 });
  assert.equal(doc.organizations[0].consentAt, '2026-11-30T10:00:00.000Z');
  const text = JSON.stringify(doc);
  const rec = parseAccounts(text);
  const db = openDb(':memory:');
  const r = importAccounts(db, rec, Date.parse('2026-12-22T09:00:00Z'));
  assert.deepEqual([r.orgs, r.employees, r.users], [1, 1, 2]);
  assert.ok(r.skipped.some(s => s.startsWith('xodim EMPUID2')));
  assert.ok(r.skipped.some(s => s.startsWith('super-admin SAUID')));
  assert.ok(r.skipped.some(s => s.startsWith('Auth hisob OLDUID')));
  assert.throws(() => importAccounts(db, parseAccounts(text)), /accounts_db_not_empty/);
  const api = await startApi({ db });
  try {
    const ad = await api.call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: FB.password });
    assert.deepEqual(ad.body.session, { role: 'admin', uid: 'ORGUID1', orgId: 'ORGUID1', login: 'a.karimov', name: 'Ahmad Karimov', active: true });
    assert.match(db.prepare("SELECT pass FROM users WHERE id = 'ORGUID1'").get().pass, /^scrypt\$15\$/, 'qayta xeshlandi');
    assert.equal((await api.call('POST', '/api/v1/auth/login', { login: 'a.karimov', password: FB.password })).status, 200);
    assert.equal((await api.call('POST', '/api/v1/auth/login', { login: 'a.valiyev', password: FB.password })).body.error, 'bad_credentials', 'o\'chirilgan Auth hisob');
    const org = (await api.call('GET', '/api/v1/orgs/ORGUID1', undefined, { cookie: ad.cookie })).body.org;
    assert.deepEqual([org.plan, org.planExpiry, org.consentAt, 'fullName' in org], ['standard', '2027-01-30', '2026-11-30T10:00:00.000Z', false]);
    assert.notEqual((await api.call('GET', '/api/v1/config/plans')).body.plans, null);
  } finally { await api.close(); }
  for (const [bad, re] of [['{', /accounts_not_json/], ['{"format":"x"}', /accounts_bad_format/], [JSON.stringify({ ...doc, hashConfig: {} }), /accounts_bad_hash_config/]]) {
    assert.throws(() => parseAccounts(bad), re);
  }
});

test('hash-config matni (Firebase konsoli) o\'qiladi', async () => {
  const { parseHashConfig } = await mod('scripts/firestore-export.mjs');
  const txt = `hash_config {\n  algorithm: SCRYPT,\n  base64_signer_key: ${FB.hashConfig.signerKey},\n  base64_salt_separator: Bw==,\n  rounds: 8,\n  mem_cost: 14,\n}`;
  assert.deepEqual(parseHashConfig(txt), FB.hashConfig);
  assert.throws(() => parseHashConfig('algorithm: BCRYPT, base64_signer_key: a, base64_salt_separator: b, rounds: 1, mem_cost: 1'));
  assert.throws(() => parseHashConfig('hech narsa'));
});
