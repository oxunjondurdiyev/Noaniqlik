/* Boshqaruv paneli: /api/v1/panel/accounts — ro'yxat, bloklash, qaytarish, o'chirish, 30 kunlik muddat (egasi qarori, 2026-12-24).
   Faqat soxta hisoblar, baza xotirada. */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');

const mod = f => import(path.join(__dirname, '..', '..', f));
const DAY = 86400000, T0 = Date.parse('2026-12-24T10:00:00Z');
const PWD = 'parol1234', ACTOR = '3f2b8c1e-0d4a-4b6f-9a77-5c1d2e3f4a5b';
const KEYS = ['id', 'name', 'hint', 'role', 'org', 'state', 'createdAt', 'blockedAt', 'deleteAt', 'deletedAt', 'affects', 'protected'];

/** Ikki tashkilot (a: 2 xodim, b: xodimsiz) va super-admin. */
async function setup() {
  const { openDb } = await mod('server/db.js');
  const { createHandler, createLimiter, CONSENT_VERSION } = await mod('server/http.js');
  const { createSuperadmin } = await mod('server/admin-cli.js');
  const P = await mod('server/panel-accounts.js');
  const big = () => createLimiter({ windowMs: 60_000, max: 1000 });
  const x = { t: T0, db: openDb(':memory:'), P };
  const srv = http.createServer(createHandler(x.db, { panelToken: 'p'.repeat(40), now: () => x.t, authLimiter: big(), writeLimiter: big() }));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  x.close = () => new Promise(r => srv.close(r));
  x.call = async (method, p, body, headers = {}) => {
    const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/v1${p}`, { method,
      headers: { ...headers, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json(), cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const auth = { Authorization: 'Bearer ' + 'p'.repeat(40), 'X-Panel-Actor': ACTOR };
  x.panel = (method, p, body) => x.call(method, '/panel' + p, body, auth);
  x.act = (id, a, body = {}) => x.panel('POST', `/accounts/${id}/${a}`, body);
  x.list = async (qs = '') => (await x.panel('GET', '/accounts' + qs)).body;
  x.login = (login, password = PWD) => x.call('POST', '/auth/login', { login, password });
  x.me = async c => (await x.call('GET', '/auth/me', undefined, { Cookie: c })).body.session;
  x.count = (tb, w = '1') => x.db.prepare(`SELECT COUNT(*) AS n FROM ${tb} WHERE ${w}`).get().n;
  x.reg = (login, firstName) => x.call('POST', '/auth/register', { inn: '123456789', phone: '+998901234567', firstName, lastName: 'Karimov',
    login, password: PWD, employeeCount: 3, consentVersion: CONSENT_VERSION });
  await createSuperadmin(x.db, 'boss', 'juda-uzun-parol-1');
  x.a = (await x.reg('a.karimov', 'Ahmad')).body.org.id;
  x.b = (await x.reg('b.karimov', 'Botir')).body.org.id;
  for (const o of [x.a, x.b]) await x.panel('POST', `/orgs/${o}/action`, { action: 'activate' });
  x.ca = (await x.login('a.karimov')).cookie;
  x.cb = (await x.login('b.karimov')).cookie;
  x.emps = [];
  for (const name of ['Olim Gʻaniyev', 'Vali Aliyev']) {
    const e = (await x.call('POST', `/orgs/${x.a}/employees`, { name, phone: '+998900000000' }, { Cookie: x.ca })).body.employee;
    x.emps.push({ ...e, cookie: (await x.login(e.login, e.password)).cookie });
  }
  return x;
}
const withApi = fn => async () => { const x = await setup(); try { await fn(x); } finally { await x.close(); } };

test('ro\'yxat: shartnomadagi maydonlar, qidiruv, sahifalash, noto\'g\'ri parametr — 400', withApi(async x => {
  await x.panel('PATCH', `/orgs/${x.a}`, { name: 'Namuna MChJ' });
  const l = await x.list();
  assert.deepEqual([l.version, l.found, l.counts], [1, 4, { active: 4, blocked: 0, deleted: 0 }], 'super-admin ro\'yxatda yo\'q');
  for (const a of l.accounts) assert.deepEqual(Object.keys(a), KEYS);
  assert.ok(!/998|123456789|pass|scrypt/.test(JSON.stringify(l)), 'telefon, STIR, parol yo\'q');
  const org = l.accounts.find(a => a.id === x.a), emp = l.accounts.find(a => a.id === x.emps[0].id);
  assert.deepEqual(org, { id: x.a, name: 'Ahmad Karimov', hint: 'a.karimov', role: 'Tashkilot', org: 'Namuna MChJ', state: 'active',
    createdAt: '2026-12-24T00:00:00.000Z', blockedAt: null, deleteAt: null, deletedAt: null, affects: 2, protected: null });
  assert.deepEqual([emp.role, emp.org, emp.affects], ['Xodim', 'Namuna MChJ', 0]);
  assert.equal(l.accounts.find(a => a.id === x.b).org, null);
  const found = async q => (await x.list('?q=' + encodeURIComponent(q))).found;
  assert.deepEqual([await found('namuna'), await found('G\'ANIYEV'), await found('b.kar'), await found('yo\'q')], [3, 1, 1, 0]);
  const p2 = await x.list('?size=3&page=2');
  assert.deepEqual([p2.found, p2.accounts.length], [4, 1]);
  for (const bad of ['state=x', 'page=0', 'size=101', 'size=a', 'q=' + 'a'.repeat(101)]) {
    assert.equal((await x.panel('GET', '/accounts?' + bad)).status, 400, bad);
  }
}));

test('xodimni bloklash: faqat o\'zi yopiladi; tashkilot admini na ocholadi, na parolini tiklaydi', withApi(async x => {
  const [e, e2] = x.emps;
  const r = (await x.act(e.id, 'block')).body.account;
  assert.deepEqual([r.state, r.blockedAt, r.deleteAt], ['blocked', '2026-12-24T10:00:00.000Z', '2027-01-23T10:00:00.000Z']);
  assert.equal(await x.me(e.cookie), null);
  assert.ok(await x.me(e2.cookie));
  await x.call('POST', `/orgs/${x.a}/employees/${e.id}/active`, { active: true }, { Cookie: x.ca });
  assert.equal((await x.call('POST', `/orgs/${x.a}/employees/${e.id}/reset-password`, {}, { Cookie: x.ca })).status, 409);
  assert.deepEqual([(await x.login(e.login, e.password)).status, (await x.login(e.login, e.password)).body.error], [403, 'account_blocked']);
  assert.equal((await x.act(e.id, 'restore')).body.account.state, 'active');
  assert.equal(await x.me(e.cookie), null, 'eski sessiya qaytmaydi');
  assert.equal((await x.login(e.login, e.password)).status, 200);
}));

test('tashkilotni bloklash va qaytarish: xodimlar birga, to\'lov / faollashtirish ochmaydi, muddat yangilanmaydi', withApi(async x => {
  const [e, e2] = x.emps;
  const before = (await x.panel('GET', `/orgs/${x.a}`)).body.org;
  await x.act(e2.id, 'block');                              // xodimning o'z bloki tashkilot qaytarilgandan keyin ham qoladi
  x.t = T0 + 3600000;
  assert.equal((await x.act(x.a, 'block')).body.account.affects, 2);
  assert.deepEqual([await x.me(x.ca), await x.me(e.cookie)], [null, null]);
  assert.ok(await x.me(x.cb), 'boshqa tashkilotga ta\'sir yo\'q');
  for (const [l, p] of [['a.karimov', PWD], [e.login, e.password]]) assert.equal((await x.login(l, p)).body.error, 'account_blocked');
  assert.equal((await x.login('a.karimov', 'xato-parol-0')).body.error, 'bad_credentials', 'blok faqat to\'g\'ri parolga aytiladi');

  const bl = await x.list('?state=blocked');
  assert.deepEqual([bl.found, bl.counts], [3, { active: 1, blocked: 3, deleted: 0 }]);
  assert.equal(bl.accounts[0].id, e2.id, 'deleteAt yaqini birinchi');
  const row = bl.accounts.find(a => a.id === e.id);
  assert.equal(row.deleteAt, '2027-01-23T11:00:00.000Z');
  for (const a of ['block', 'restore']) {
    const r = await x.act(e.id, a);
    assert.deepEqual([r.status, r.body], [409, { error: 'refused', message: row.protected }]);
  }
  assert.equal((await x.act(e.id, 'delete', { confirm: e.id })).status, 409);

  const pay = await x.panel('PATCH', `/orgs/${x.a}`, { active: true, planExpiry: '2027-06-01' });
  assert.deepEqual([pay.status, pay.body.org.active, pay.body.org.status], [200, false, 'inactive']);
  const ac = await x.panel('POST', `/orgs/${x.a}/action`, { action: 'activate' });
  assert.deepEqual([ac.status, ac.body.error, typeof ac.body.message], [409, 'account_blocked', 'string']);
  assert.equal((await x.panel('POST', `/orgs/${x.a}/reset-password`, {})).status, 409);
  x.t = T0 + 5 * DAY;
  assert.equal((await x.act(x.a, 'block')).body.account.deleteAt, '2027-01-23T11:00:00.000Z');

  const r = (await x.act(x.a, 'restore')).body.account;
  assert.deepEqual([r.state, r.blockedAt, r.deleteAt], ['active', null, null]);
  assert.deepEqual((await x.panel('GET', `/orgs/${x.a}`)).body.org, { ...before, planExpiry: '2027-06-01' });
  assert.equal((await x.login(e.login, e.password)).status, 200);
  assert.equal((await x.login(e2.login, e2.password)).body.error, 'account_blocked');
}));

test('30 kundan keyin o\'chish: faqat hali bloklangan va muddati o\'tgan; tashkilot xodimlari bilan', withApi(async x => {
  await x.act(x.a, 'block');
  await x.act(x.b, 'block');
  await x.act(x.b, 'restore');
  assert.equal(x.P.purgeExpired(x.db, T0 + 30 * DAY - 1), 0);
  x.t = T0 + 30 * DAY;
  assert.equal(x.P.purgeExpired(x.db, x.t), 1);
  assert.deepEqual([x.count('organizations'), x.count('employees'), x.count('users'), x.count('sessions', 'user_id NOT IN (SELECT id FROM users)')],
    [1, 0, 2, 0], 'qoladi: b tashkiloti va super-admin');
  assert.equal((await x.act(x.a, 'restore')).body.error, 'account_not_found');
  const d = await x.list('?state=deleted');
  assert.deepEqual([d.found, d.counts], [3, { active: 1, blocked: 0, deleted: 3 }]);
  for (const a of d.accounts) assert.deepEqual([a.name, a.hint, a.org, a.deletedAt], [null, null, null, '2027-01-23T10:00:00.000Z']);
  assert.equal((await x.reg('a.karimov', 'Yangi')).status, 200, 'login bo\'shaydi');
  x.P.purgeExpired(x.db, x.t + 90 * DAY);
  assert.equal(x.count('account_log'), 0, 'iz 90 kun saqlanadi');
}));

test('darhol o\'chirish: tasdiq majburiy, faol hisobga ham, takror so\'rov xato emas; jurnal shaxsiy ma\'lumotsiz', withApi(async x => {
  for (const body of [{}, { confirm: x.b }]) assert.equal((await x.act(x.a, 'delete', body)).status, 400);
  assert.equal(x.count('organizations'), 2);
  const [e] = x.emps;
  assert.deepEqual((await x.act(e.id, 'delete', { confirm: e.id })).body, { deleted: true, id: e.id });
  assert.equal(x.count('users', `id = '${e.id}'`), 0);
  for (let i = 0; i < 2; i++) assert.deepEqual([(await x.act(x.a, 'delete', { confirm: x.a })).body], [{ deleted: true, id: x.a }]);
  assert.deepEqual([x.count('organizations'), x.count('employees'), x.count('users')], [1, 0, 2]);
  assert.equal(await x.me(x.ca), null);
  const boss = x.db.prepare("SELECT id FROM users WHERE role = 'superadmin'").get().id;
  for (const id of [boss, 'yoq']) {
    for (const a of ['block', 'restore']) assert.deepEqual([(await x.act(id, a)).status, (await x.act(id, a)).body], [404, { error: 'account_not_found' }]);
    assert.equal((await x.act(id, 'delete', { confirm: id })).status, 404);
  }
  assert.equal((await x.panel('GET', `/accounts/${x.b}/block`)).status, 405);
  const log = x.db.prepare('SELECT * FROM account_log ORDER BY id').all();
  assert.deepEqual(log.map(r => [r.role, r.action, r.actor]), [['Xodim', 'delete', ACTOR], ['Xodim', 'delete', ACTOR], ['Tashkilot', 'delete', ACTOR]]);
  assert.ok(!/karimov|aliyev|123456789/i.test(JSON.stringify(log)));
}));

test('o\'chirish — bitta tranzaksiya: o\'rtada xato bo\'lsa hech narsa o\'chmaydi', withApi(async x => {
  x.db.exec("CREATE TRIGGER t BEFORE DELETE ON organizations BEGIN SELECT RAISE(ABORT, 'x'); END");
  const err = console.error; console.error = () => {};
  try { assert.equal((await x.act(x.a, 'delete', { confirm: x.a })).status, 500); } finally { console.error = err; }
  assert.deepEqual([x.count('organizations'), x.count('employees'), x.count('users'), x.count('account_log')], [2, 2, 5, 0]);
}));
