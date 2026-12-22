/* O'z serverdagi kirish (src/js/auth-api.js, src/js/backend.js; Firebase → o'z server, 2-bosqich).
   auth-api haqiqiy server/http.js ga qarshi (xotiradagi baza, 127.0.0.1) — cookie bilan; interfeys Firebase varianti bilan bir xil. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const mod = f => import(path.join(ROOT, f));
const Core = require(path.join(ROOT, 'src/js/auth-core.js'));
const AuthApi = require(path.join(ROOT, 'src/js/auth-api.js'));
const Backend = require(path.join(ROOT, 'src/js/backend.js'));

const keysOf = src => {
  const body = src.slice(src.lastIndexOf('return {'));
  return body.slice(0, body.indexOf('};')).replace(/\/\/.*$/gm, '').replace(/:\s*[^,\n]+/g, '')
    .match(/\b[A-Za-z_]+\b/g).filter(k => k !== 'return').sort();
};

test('backend: xostlar ro\'yxati bitta (visits/model.js bilan bir xil), qolgan xostlarda Firebase', async () => {
  const V = await mod('src/ui/visits/model.js');
  assert.deepEqual([...Backend.API_HOSTS], [...V.API_HOSTS]);
  assert.equal(Backend.backendFor('noaniqlik.ilmstandart.com'), 'api');
  assert.equal(Backend.backendFor('NOANIQLIK.ilmstandart.com'), 'api');
  for (const h of ['oxunjondurdiyev.github.io', 'localhost', '', undefined]) assert.equal(Backend.backendFor(h), 'firebase');
});

test('sahifalar: backend.js → firebase-config.js, auth-api.js → auth.js; sahifalar DB ga to\'g\'ridan-to\'g\'ri murojaat qilmaydi', () => {
  for (const f of ['index.html', 'admin.html', 'superadmin.html']) {
    const s = read(f);
    const at = x => s.indexOf(`<script src="src/js/${x}"></script>`);
    for (const x of ['backend.js', 'firebase-config.js', 'auth-core.js', 'auth-api.js', 'auth.js']) assert.ok(at(x) > 0, `${f}: ${x}`);
    assert.ok(at('backend.js') < at('firebase-config.js'), f);
    assert.ok(at('auth-api.js') < at('auth.js') && at('auth-core.js') < at('auth.js'), f);
  }
  for (const f of ['src/ui/admin-page.js', 'src/ui/superadmin-page.js', 'src/ui/index-auth.js']) {
    assert.doesNotMatch(read(f).replace(/\/\/.*$/gm, ''), /\bDB\./, f);
  }
  assert.match(read('src/js/firebase-config.js'), /if \(window\.UCBackend === 'api'\) return;/);
  assert.match(read('superadmin.html'), /id="sa-cleanup-card"/);
});

test('interfeys: o\'z server varianti Firebase varianti bilan bir xil kalitlarga ega', () => {
  const api = AuthApi.create({ Core, t: k => k, planName: k => k, location: { href: 'https://x/' }, fetchFn: async () => ({ ok: true, json: async () => ({ session: null }) }) });
  assert.deepEqual(Object.keys(api).sort(), keysOf(read('src/js/auth.js')));
});

test('xato kodlari → mavjud i18n kalitlari (uch tilda)', () => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  const T = dom.window.eval(['i18n.js', 'i18n-admin.js'].map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
  for (const key of new Set([...Object.values(AuthApi.ERR_KEYS), 'auth_err_unknown', 'adm_new_pwd_note'])) {
    for (const lang of ['uz', 'ru', 'en']) assert.ok(T[lang][key], `${lang}.${key}`);
  }
});

test('auth-api ↔ server: ro\'yxatdan o\'tish, super-admin, admin, xodim (cookie bilan)', async () => {
  const { openDb } = await mod('server/db.js');
  const { createHandler, createLimiter } = await mod('server/http.js');
  const { createSuperadmin } = await mod('server/admin-cli.js');
  const big = () => createLimiter({ windowMs: 60_000, max: 1000 });
  const db = openDb(':memory:');
  const srv = http.createServer(createHandler(db, { authLimiter: big(), writeLimiter: big() }));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  // Brauzer cookie qutisi o'rnida: bitta "sayt" (Secure / SameSite brauzerga xos — bu yerda faqat qiymat).
  const browser = () => {
    let jar = '';
    return async (url, o = {}) => {
      const r = await fetch(base + url, { ...o, headers: { ...(o.headers || {}), ...(jar ? { Cookie: jar } : {}) } });
      const sc = r.headers.get('set-cookie');
      if (sc) jar = /Max-Age=0/.test(sc) ? '' : sc.split(';')[0];
      return r;
    };
  };
  const mk = fetchFn => AuthApi.create({ Core: { ...Core, PLANS: JSON.parse(JSON.stringify(Core.PLANS)) }, fetchFn,
    t: (k, v) => (v ? `${k}:${JSON.stringify(v)}` : k), planName: k => k, location: { href: `${base}/index.html` } });
  try {
    const anon = mk(browser());
    assert.equal(await anon.ready(), null);
    const org = await anon.register({ inn: '123 456 789', phone: '+998901234567', firstName: 'Ahmad', lastName: 'Karimov',
      login: 'a.karimov', password: 'parol1234', employeeCount: '2', consentVersion: Core.CONSENT_VERSION });
    assert.equal(org.inn, '123456789');
    await assert.rejects(anon.login('a.karimov', 'parol1234'), /auth_err_org_inactive/);
    await assert.rejects(anon.login('a.karimov', 'xato12345'), /auth_err_bad_credentials/);
    await assert.rejects(anon.register({ login: 'x' }), /auth_err_consent/);

    await createSuperadmin(db, 'boss', 'juda-uzun-parol');
    const saB = browser();
    const sa = mk(saB);
    await sa.ready();
    await assert.rejects(sa.login('boss', 'juda-uzun-parol'), /auth_err_use_sa_page/);
    assert.deepEqual(await sa.loginSuperadmin('boss', 'juda-uzun-parol'), { role: 'superadmin' });
    const orgs = await new Promise((res, rej) => { const stop = sa.watchOrgs(o => { stop(); res(o); }, rej); });
    assert.equal(orgs.length, 1);
    for (const a of ['confirm-payment', 'activate']) await sa.orgAction(orgs[0], a);
    const up = await sa.orgAction(orgs[0], 'apply-plan', 'standard');
    assert.deepEqual([up.plan, up.active, up.paymentStatus], ['standard', true, 'paid']);
    const cl = []; sa.watchCleanup(l => cl.push(l));
    assert.deepEqual(cl, [[]]);
    // sahifa qayta ochilsa — sessiya cookie'dan
    assert.equal((await mk(saB).ready()).role, 'superadmin');

    const adB = browser();
    const ad = mk(adB);
    await ad.ready();
    assert.deepEqual(await ad.login('a.karimov', 'parol1234'), { role: 'admin' });
    const s = ad.getSession();
    assert.equal((await ad.getOrg(s.orgId)).plan, 'standard');
    const emp = await ad.addEmployee(s.orgId, { name: 'Ali Valiyev', role: 'Muhandis', phone: '+998901112233' });
    assert.equal(emp.login, 'a.valiyev');
    assert.equal((await ad.getOrgEmployees(s.orgId)).length, 1);
    const rs = await ad.resetEmployeePassword(s.orgId, emp.id);
    assert.equal(rs.login, rs.previousLogin);
    const em = mk(browser());
    await em.ready();
    assert.deepEqual(await em.login('a.valiyev', rs.password), { role: 'employee' });
    await ad.deactivateEmployee(s.orgId, emp.id);
    await ad.requestPlan(s.orgId, 'pro');
    assert.equal((await ad.getOrg(s.orgId)).requestedPlan, 'pro');
    await ad.deleteEmployee(s.orgId, emp.id);
    assert.deepEqual(await ad.getOrgEmployees(s.orgId), []);
    // tarif limiti matni
    const plans = await ad.loadPlans();
    assert.equal(plans, false, 'config/plans yo\'q — koddagi narxlar');
    let changed = null;
    ad.onChange(x => { changed = x; });
    await ad.logout();
    assert.equal(changed, null);
    assert.equal(await mk(adB).ready(), null, 'chiqishdan keyin cookie o\'chgan');
    // tarmoq xatosi
    const off = mk(async () => { throw new TypeError('fail'); });
    await off.ready();
    await assert.rejects(off.login('a', 'b'), /auth_err_network/);
  } finally {
    await new Promise(r => srv.close(r));
  }
});
