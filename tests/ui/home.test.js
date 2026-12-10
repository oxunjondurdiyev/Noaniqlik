/* P16 davomi: kirish / ro'yxatdan o'tish ekrani (#auth-screen), "Bosh sahifa" (#dash-screen, src/ui/home/) va chap menyu.
   Hisob yo'q — faqat interfeys. Maydonlar ro'yxati QOTIRILGAN: yangi shaxsiy maydon qo'shilsa test xato beradi (CLAUDE.md). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const doc = new JSDOM(read('index.html')).window.document;
const DICT = (() => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  return dom.window.eval(['i18n.js', 'i18n-ext.js', 'i18n-templates.js', 'i18n-report.js', 'i18n-admin.js', 'i18n-shell.js', 'i18n-advisor.js', 'i18n-access.js', 'i18n-saved.js'].map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
})();
const keysIn = root => [...root.querySelectorAll('[data-i18n], [data-i18n-ph], [data-i18n-title], [data-i18n-aria]')]
  .flatMap(el => ['i18n', 'i18nPh', 'i18nTitle', 'i18nAria'].map(k => el.dataset[k]).filter(Boolean));

test('kirish ekrani: maydonlar o\'zgarmagan (yangi shaxsiy maydon yo\'q); til va mavzu tugmalari; chap tomonda tavsif, me\'yoriy asos va saqlash bayonoti', () => {
  const auth = doc.getElementById('auth-screen');
  assert.ok(auth.hidden, 'standart holatda yashirin (hidden atributi, inline uslubsiz)');
  assert.equal((auth.outerHTML.match(/\sstyle="/g) || []).length, 0, 'inline uslub yo\'q');
  // QOTIRILGAN ro'yxat — P02 dagi maydonlar; yangi maydon (ayniqsa shaxsiy) faqat egasi qarori bilan
  assert.deepEqual([...auth.querySelectorAll('input, select, textarea')].map(i => i.id),
    // P20 (egasi qarori 2026-11-21, SEC-02): + 'reg-consent' — majburiy rozilik belgisi (shaxsiy maydon EMAS)
    ['login-user', 'login-pwd', 'reg-inn', 'reg-phone', 'reg-firstname', 'reg-lastname', 'reg-login', 'reg-pwd', 'reg-pwd2', 'reg-empcount', 'reg-consent']);
  const reg = read('src/ui/index-auth.js').match(/AuthManager\.register\(\{([\s\S]*?)\}\)/)[1].replace(/\s+/g, ' ').trim();
  // P20: + consentVersion (hujjat versiyasi). consentAt — server vaqti, src/js/auth.js da qo'shiladi. Boshqa yangi maydon yo'q.
  assert.equal(reg, 'inn, phone, firstName, lastName, login, password: pwd, employeeCount: empCount, consentVersion: window.AuthCore.CONSENT_VERSION,', 'Firebase\'ga yuboriladigan maydonlar: faqat rozilik versiyasi qo\'shilgan');
  for (const i of auth.querySelectorAll('input')) assert.ok(auth.querySelector(`label[for="${i.id}"]`), i.id + ': label');
  // rozilik: belgi qo'yilmaguncha tugma faol emas; havolalar — privacy.html va terms.html; matnlar uch tilda
  assert.equal(doc.getElementById('reg-consent').type, 'checkbox');
  assert.equal(doc.getElementById('reg-consent').checked, false);
  assert.equal(doc.getElementById('btn-do-register').disabled, true);
  assert.deepEqual([...auth.querySelectorAll('.auth2-consent a')].map(a => a.getAttribute('href')), ['privacy.html', 'terms.html']);
  const authJs = read('src/ui/index-auth.js');
  assert.match(authJs, /function syncConsent\(\) \{ \$\('btn-do-register'\)\.disabled = !\$\('reg-consent'\)\.checked; \}/);
  assert.match(authJs, /if \(!\$\('reg-consent'\)\.checked\) \{ showErr\('reg-error', t\('auth_err_consent'\)\); return; \}/);
  const core = require('../../src/js/auth-core.js');
  assert.match(core.CONSENT_VERSION, /^\d{4}-\d{2}-\d{2}$/);
  // Firestore'ga yoziladigan hujjat: avvalgi maydonlar + FAQAT consentVersion va consentAt (server vaqti)
  const authSrc = read('src/js/auth.js');
  assert.match(authSrc, /DB\.set\('organizations', cred\.user\.uid, \{ \.\.\.org, consentVersion: Core\.CONSENT_VERSION, consentAt: DB\.serverTimestamp\(\) \}\)/);
  assert.match(authSrc, /const org = \{\s*inn, phone, firstName, lastName, login,\s*employeeCount: [^\n]+\n\s*plan:\s+'basic',\s*registeredAt:[^\n]+\n\s*active:[^\n]+\n\s*paymentStatus: 'pending',\s*\};/);
  const rules = read('firestore.rules');
  assert.match(rules, /'employeeCount', 'plan', 'active', 'paymentStatus', 'registeredAt',\s*'consentVersion', 'consentAt'\]\)/);
  assert.match(rules, /request\.resource\.data\.consentAt == request\.time/);
  assert.deepEqual([...auth.querySelectorAll('.lang-btn')].map(b => b.dataset.lang), ['uz', 'ru', 'en']);
  assert.ok(auth.querySelector('.theme-toggle'));
  const aside = auth.querySelector('.auth2-aside');
  assert.deepEqual([...aside.querySelectorAll('.auth2-norms .mono')].map(e => e.textContent), ['JCGM 100:2008', 'JCGM 101:2008', 'JCGM 102:2011', 'ISO/IEC 17025:2017 §7.6', 'ILAC P14:09/2020']);
  assert.equal(aside.querySelector('[data-auth-privacy] [data-i18n]').dataset.i18n, 'au_privacy');
  // formulalar, raqamlar va me'yoriy belgilar tarjima qilinmaydi
  for (const el of aside.querySelectorAll('.mono, .auth2-brand')) assert.equal(el.getAttribute('translate'), 'no');
  for (const id of ['reg-inn', 'reg-phone', 'reg-login', 'login-user', 'reg-empcount']) assert.equal(doc.getElementById(id).getAttribute('translate'), 'no', id);
  // xato — inline, yordamchi texnologiyalarga e'lon qilinadi; matn textContent orqali
  for (const id of ['login-error', 'reg-error']) assert.equal(doc.getElementById(id).getAttribute('role'), 'alert');
  const js = read('src/ui/index-auth.js');
  assert.match(js, /el\.textContent = msg;/);
  assert.ok(!/showErr[\s\S]{0,80}innerHTML/.test(js));
  // Enter bilan yuborish: haqiqiy <form> + submit; parolni ko'rsatish / yashirish — klaviaturadan ochiq tugma
  for (const id of ['auth-panel-login', 'auth-panel-register']) { assert.equal(doc.getElementById(id).tagName, 'FORM'); assert.match(js, new RegExp(`\\$\\('${id}'\\)\\.addEventListener\\('submit'`)); }
  assert.equal(doc.getElementById('btn-do-login').type, 'submit');
  const eyes = [...auth.querySelectorAll('.pwd-eye')];
  assert.equal(eyes.length, 3);
  for (const b of eyes) { assert.equal(b.type, 'button'); assert.ok(!b.hasAttribute('tabindex')); assert.equal(b.getAttribute('aria-pressed'), 'false'); assert.ok(b.dataset.i18nAria); }
  assert.match(js, /setAttribute\('aria-pressed', String\(show\)\)/);
  for (const k of keysIn(auth)) for (const lang of ['uz', 'ru', 'en']) assert.ok(DICT[lang][k], `${lang}: ${k}`);
  for (const lang of ['uz', 'ru', 'en']) assert.ok(DICT[lang].auth_hide_pwd);
  // <html lang> joriy tilga mos
  assert.match(read('src/js/i18n.js'), /document\.documentElement\.lang = this\.lang;/);
});

test('Bosh sahifa: ikkita asosiy karta, so\'nggi sessiyalar, tezkor havolalar, pastda ENGINE_VERSION va validatsiya xulosasi; matnlar uch tilda', () => {
  const dash = doc.getElementById('dash-screen');
  assert.ok(dash.classList.contains('hidden'));
  const cards = [...dash.querySelectorAll('.home-start .home-card')];
  assert.equal(cards.length, 2);
  assert.ok(cards[0].hasAttribute('data-home-new') && cards[1].hasAttribute('data-open-templates'));
  assert.ok(cards.every(c => c.tagName === 'BUTTON'));
  assert.ok(dash.querySelector('#home-sessions') && dash.querySelector('#home-foot'));
  const links = [...dash.querySelectorAll('.home-links .home-link')];
  assert.deepEqual(links.map(l => l.dataset.homeLab || (l.hasAttribute('data-open-lab') ? 'settings' : l.hasAttribute('data-tour-open') ? 'tour' : l.getAttribute('href'))),
    // P22-6b: + 'tour' — "Qisqa yo'riqnoma" (yo'riqnomani qayta ko'rsatish; chap menyuga band qo'shilmagan)
    ['settings', 'lab-standards', 'lab-qc', 'validation/validation-report.html', 'tour', 'qollanma/en.html']);
  assert.equal((dash.outerHTML.match(/\sstyle="/g) || []).length, 0);
  for (const k of keysIn(dash)) for (const lang of ['uz', 'ru', 'en']) assert.ok(DICT[lang][k], `${lang}: ${k}`);
  const app = read('src/ui/home/app.js');
  for (const k of new Set(app.match(/t\('([a-z_0-9]+)'\)/g).map(x => x.slice(3, -2)))) for (const lang of ['uz', 'ru', 'en']) assert.ok(DICT[lang][k], `${lang}: ${k}`);
  assert.ok(!/\sstyle=/.test(app) && !/localStorage|fetch\(/.test(app));
  // kirgandan keyin va "Kalkulyatorni ochish" — Bosh sahifa
  assert.match(read('src/ui/index-auth.js'), /window\.App\.showScreen\('dash'\)/);
  assert.match(read('src/js/app.js'), /getElementById\('btn-home-start'\)\.addEventListener\('click',\s+openDash\)/);
  // chap menyu: "Bosh sahifa"; yuqoridagi tugma — "Hisobot"
  const first = doc.querySelector('#side-nav .nav-list .nav-item');
  assert.ok(first.hasAttribute('data-go-home'));
  assert.equal(first.querySelector('.nav-label').dataset.i18n, 'sh_n_home');
  assert.deepEqual(['uz', 'ru', 'en'].map(l => DICT[l].btn_report), ['Hisobot', 'Отчёт', 'Report']);
  assert.equal(doc.querySelector('#btn-print [data-i18n]').dataset.i18n, 'btn_report');
});

test('model: so\'nggi sessiyalar — yangilari oldinda, chegaralangan, buzuq yozuvlar tashlanadi; natija raqamlari ro\'yxatga kirmaydi', async () => {
  const M = await import('../../src/ui/home/model.js');
  const rec = (id, at, extra = {}) => ({ id, createdAt: at, engineVersion: '2.10.0', state: { n: 6, params: ['m', 'V'], model: { formula: 'ρ = m / V', unit: 'g/cm³' }, measurements: { m: [1, 2, 3, 4, 5, ''], V: [2, 2, 2, '', '', ''] }, typeB: [] }, result: { y: 0.5, U: 0.1, engineVersion: '2.10.0' }, ...extra });
  const rows = M.recentSessions([rec('a', '2026-11-01T10:00:00.000Z'), null, { id: 'x' }, rec('b', '2026-11-03T08:30:00.000Z', { templateRef: { id: 'legacy-density', version: '1.0.0' }, copyOf: 'a' }), rec('c', '2026-11-02T00:00:00.000Z')]);
  assert.deepEqual(rows.map(r => r.id), ['b', 'c', 'a']);
  // P26: bir ish — bitta qator (oxirgi versiya); eski yozuv — alohida ish, nomsiz, GUM
  assert.deepEqual(rows[0], { id: 'b', seriesId: 'b', title: null, mode: 'GUM', formula: 'ρ = m / V', params: ['m', 'V'], template: 'legacy-density v1.0.0', engineVersion: '2.10.0', createdAt: '2026-11-03T08:30:00.000Z', stamp: '2026-11-03T08:30:00.000Z', versions: 1, copy: true });
  // versiyalar bitta qatorga yig'iladi; saralash — o'zgartirilgan sana (updatedAt ?? createdAt); barcha rejimlar
  const doc = mode => ({ format: 'uc-calc/1', mode, input: { rows: [] }, result: { y: 0.5 }, hash: 'h', engineVersion: '2.18.0' });
  const v = (id, rev, at, mode = 'REGRESSION') => ({ id, format: 'calc-doc/1', schema: 4, seriesId: 's1', revision: rev, title: 'Kalibrlash egri chizig\'i', mode, createdAt: at, updatedAt: at, doc: doc(mode) });
  const mixed = M.recentSessions([rec('a', '2026-11-01T10:00:00.000Z'), v('s1', 1, '2026-10-01T00:00:00.000Z'), v('s1b', 2, '2026-12-01T00:00:00.000Z')]);
  assert.deepEqual(mixed.map(r => [r.id, r.seriesId, r.versions, r.mode, r.title]), [['s1b', 's1', 2, 'REGRESSION', 'Kalibrlash egri chizig\'i'], ['a', 'a', 1, 'GUM', null]]);
  assert.equal(M.sessionTitle(mixed[0]), 'Kalibrlash egri chizig\'i');
  assert.ok(!JSON.stringify(rows).includes('0.5'), 'y / U ro\'yxatda yo\'q (yaxlitlash faqat hisobot qatlamida)');
  assert.equal(M.recentSessions(Array.from({ length: 20 }, (_, i) => rec('r' + i, `2026-11-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`))).length, M.RECENT_LIMIT);
  assert.deepEqual(M.recentSessions(undefined), []);
  assert.equal(M.sessionTitle(rows[0]), 'ρ = m / V');
  assert.equal(M.sessionTitle({ formula: '', params: ['x', 'y'], id: 'q' }), 'x, y');
  assert.equal(M.shortTime('2026-11-03T08:30:00.000Z'), '2026-11-03 08:30 UTC');
  assert.equal(M.shortTime('nope'), '');
});

test('model: sessiyani ochish — natija faqat AYNAN shu dvigatel versiyasida hisoblangan bo\'lsa tiklanadi; aks holda qayta hisob talab qilinadi', async () => {
  const M = await import('../../src/ui/home/model.js');
  const rec = { id: 'calc-1', createdAt: '2026-11-03T08:30:00.000Z', engineVersion: '2.10.0', state: { n: 3, params: ['x'], measurements: { x: [1, 2, 3] }, typeB: [{ name: 'a', param: 'x', halfWidth: 0.1, distribution: 'rect' }], model: { formula: '', unit: 'mm' }, settings: { P: 0.95 } }, result: { y: 2, U: 0.5, engineVersion: '2.10.0' } };
  const same = M.sessionPatch(rec, '2.10.0');
  assert.equal(same.stale, false);
  assert.deepEqual(same.patch.combined, rec.result);
  assert.deepEqual(same.patch.calcMeta, { id: 'calc-1', createdAt: '2026-11-03T08:30:00.000Z' });
  assert.deepEqual(same.patch.measurements, { x: [1, 2, 3] });
  assert.notEqual(same.patch.measurements, rec.state.measurements, 'nusxa (saqlangan yozuv o\'zgarmaydi)');
  assert.deepEqual([same.patch.points, same.patch.currentPoint, same.patch.typeA], [[], null, {}]);
  const other = M.sessionPatch(rec, '2.11.0');
  assert.deepEqual([other.stale, other.patch.combined, other.patch.calcMeta], [true, null, null]);
  assert.equal(M.sessionPatch({ ...rec, result: { error: 'x', engineVersion: '2.10.0' } }, '2.10.0').patch.combined, null);
  assert.equal(M.sessionPatch({ id: 'z', state: { params: [] } }, '2.10.0'), null);
  assert.equal(M.sessionPatch(null, '2.10.0'), null);
});

test('uslub: home.css faqat tokenlardan (qattiq rang yo\'q); mavzu foni tokenlarda — qorong\'i #1e2235, yorug\' #f5f7fa', () => {
  const css = read('src/css/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css) && !/rgba?\(/.test(css), 'qattiq yozilgan rang');
  assert.ok(!/box-shadow:(?!\s*none)/.test(css), 'soya yo\'q');
  const tokens = read('src/css/tokens.css');
  assert.match(tokens, /\[data-theme="dark"\][\s\S]*?--c-bg:\s+#1e2235;/);
  assert.match(tokens, /\[data-theme="light"\][\s\S]*?--c-bg:\s+#f5f7fa;/);
  const html = read('index.html');
  assert.ok(html.indexOf('src/css/home.css') > html.indexOf('src/css/shell.css') && html.indexOf('src/css/home.css') < html.indexOf('src/css/motion.css'));
});

test('KNOWN_LIMITATIONS (uz / ru): ISO 19036 bo\'yicha qo\'llab-quvvatlanmaydigan bandlar yozilgan; ISO matni repoda yo\'q', () => {
  for (const f of ['docs/validation/KNOWN_LIMITATIONS.md', 'docs/validation/KNOWN_LIMITATIONS.ru.md']) {
    const row = read(f).split('\n').find(l => l.startsWith('| KL-079 |'));
    assert.ok(row, f);
    for (const s of ['ISO 19036', 'u_conf', '§7.3', 'u_MPN', '§7.4', '§8.1.3', 's_IR,corr', '§9.2', 'LOQ', 'BETA']) assert.ok(row.includes(s), `${f}: ${s}`);
  }
  assert.ok(!fs.readdirSync(path.join(ROOT, 'docs/references')).some(n => /19036/.test(n)));
});

/* ── fix/startup-screen: sayt doim Bosh sahifadan ochiladi; saqlangan hisob — "Davom ettirish" kartasi; logotip → Bosh sahifa ── */
test('ochilish: hash ustun; kirgan foydalanuvchi — Bosh sahifa; toza brauzer — tanishtiruv sahifasi; qolgan hollarda — Bosh sahifa', () => {
  const app = read('src/js/app.js');
  const boot = app.slice(app.indexOf('function bootstrap()'), app.indexOf('const SEEN_DASH_KEY'));
  assert.ok(!/showScreen\('app'\)/.test(boot), 'bootstrap to\'g\'ridan-to\'g\'ri showScreen(\'app\') qilmaydi');
  assert.match(boot, /showScreen\(startScreen\(hash, \{ saved, seen: hasSeenDash\(\), loggedIn: isMember\(session\) \}\)\);/);
  // sessiya keyinroq aniqlansa: kirgan foydalanuvchi tanishtiruv sahifasida qolmaydi
  assert.match(boot, /AuthManager\.ready\(\)\.then\(sess => \{\s*if \(isMember\(sess\) && !homeScreen\.classList\.contains\('hidden'\)/);
  // startScreen — sof funksiya: manbadan ajratib olib bajariladi
  const src = /function startScreen\(hash, o\) \{[\s\S]*?\n  \}/.exec(app)[0];
  const startScreen = new Function(src + '; return startScreen;')();
  // toza brauzer (kirmagan, saqlangan holat ham, belgi ham yo'q) → tanishtiruv sahifasi
  assert.equal(startScreen('', {}), 'home');
  assert.equal(startScreen(undefined, undefined), 'home');
  // "Kalkulyatorni ochish" bosilgan (uc_seen_dash) yoki saqlangan hisob bor → Bosh sahifa
  assert.equal(startScreen('', { seen: true }), 'dash');
  assert.equal(startScreen('', { saved: true }), 'dash', 'saqlangan hisob — Bosh sahifa ("Davom ettirish" kartasi), ish maydoni emas');
  // kirgan foydalanuvchi — doim Bosh sahifa
  assert.equal(startScreen('', { loggedIn: true }), 'dash');
  // hash ustun
  for (const o of [{}, { seen: true }, { saved: true }, { loggedIn: true }]) {
    assert.equal(startScreen('#home', o), 'home', JSON.stringify(o));
    assert.equal(startScreen('#lab', o), 'app', JSON.stringify(o));
  }
  assert.equal(startScreen('#app', { saved: true }), 'app');
  assert.equal(startScreen('#app', {}), 'dash', 'saqlangan hisob yo\'q — ish maydoni bo\'sh ochilmaydi');
  assert.equal(startScreen('#nimadir', {}), 'home');
  assert.equal(startScreen('#nimadir', { seen: true }), 'dash');
  // belgi: faqat "Kalkulyatorni ochish" yozadi; kalit — uc_seen_dash; shaxsiy ma'lumot emas
  assert.match(app, /const SEEN_DASH_KEY = 'uc_seen_dash';/);
  assert.match(app, /const openDash = \(\) => \{ markSeenDash\(\); showScreen\('dash'\); \};/);
  assert.match(app, /getElementById\('btn-home-start'\)\.addEventListener\('click',\s+openDash\)/);
  assert.match(app, /getElementById\('btn-home-start2'\)\.addEventListener\('click', openDash\)/);
  assert.equal((app.match(/markSeenDash\(\)/g) || []).length, 2, 'ta\'rif + bitta chaqiruv');
  assert.match(app, /function isMember\(session\) \{ return !!session && \(session\.role === 'admin' \|\| session\.role === 'employee'\); \}/);
});

test('"Davom ettirish" kartasi: model (formula yoki kirishlar) va sana; holat bo\'sh bo\'lsa — karta yo\'q', async () => {
  const M = await import(path.join(ROOT, 'src/ui/home/model.js'));
  const st = { params: ['m', 'V'], measurements: { m: ['1'], V: ['2'] }, model: { formula: 'ρ = m / V' }, calcMeta: { id: 'c', createdAt: '2026-11-23T08:30:00.000Z' } };
  assert.deepEqual(M.resumeInfo(st), { model: 'ρ = m / V', date: '2026-11-23' });
  assert.deepEqual(M.resumeInfo({ ...st, model: { formula: '  ' }, calcMeta: null }), { model: 'm, V', date: '' });
  for (const empty of [null, undefined, {}, { params: [], measurements: {} }, { params: ['x'], measurements: {} }, { params: ['x'] }]) assert.equal(M.resumeInfo(empty), null);
  // karta — birinchi element; ikki asosiy karta soni o'zgarmagan; matnlar uch tilda
  const start = doc.querySelector('#dash-screen .home-start');
  assert.equal(start.firstElementChild.id, 'home-resume');
  assert.ok(start.firstElementChild.hidden, 'standart holatda yashirin');
  assert.equal(start.querySelectorAll('.home-card').length, 2);
  for (const lang of ['uz', 'ru', 'en']) for (const k of ['hm_resume', 'hm_resume_text', 'hm_resume_deleted', 'hm_delete', 'hm_del_yes', 'hm_del_no']) assert.ok(DICT[lang][k], `${lang}: ${k}`);
  assert.deepEqual(['uz', 'ru', 'en'].map(l => DICT[l].hm_resume), ['Davom ettirish', 'Продолжить', 'Continue']);
  const js = read('src/ui/home/app.js');
  assert.match(js, /esc\(t\('hm_resume'\)\)\}: <span class="mono" translate="no">\$\{esc\(info\.model\)\}<\/span>/, 'model matni escape qilinadi');
  assert.match(js, /if \(q\('\[data-home-resume\]'\)\) \{ resumeCurrent\(\); return; \}/);
  assert.match(js, /if \(q\('\[data-home-resume-del-yes\]'\)\) \{ deleteCurrent\(\); return; \}/);
  assert.match(js, /function deleteCurrent\(\) \{\s*window\.appState\.reset\(\);/, 'o\'chirish — ikki bosqichli tasdiqdan keyin');
});

test('qobiqdagi logotip — Bosh sahifaga olib boradigan haqiqiy tugma (klaviaturadan ochiq, nomi tarjima qilinadi)', () => {
  const b = doc.getElementById('btn-brand-home');
  assert.equal(b.tagName, 'BUTTON');
  assert.equal(b.type, 'button');
  assert.ok(b.classList.contains('topbar-brand') && b.closest('.topbar'));
  assert.equal(b.dataset.goHome, '1');
  assert.equal(b.dataset.i18nAria, 'sh_n_home');
  for (const lang of ['uz', 'ru', 'en']) assert.ok(DICT[lang].sh_n_home, lang);
  assert.match(read('src/ui/home/app.js'), /if \(q\('\[data-go-home\]'\)\) \{ window\.App\.showScreen\('dash'\); return; \}/);
  assert.match(read('src/css/shell.css'), /button\.topbar-brand \{ min-height: var\(--tap\);/);
});

/* ── P22-6b (audit UX-14): kirish sahifasi — auditoriya bo'yicha 3 blok; "Qanday ishlaydi" — P22-1 oqimi ── */
const LANGS = ['uz', 'ru', 'en'];
const audKeys = () => Object.keys(DICT.uz).filter(k => /^aud_/.test(k));
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));

test('P22-6b: auditoriya bloklari ma\'lumotdan quriladi — usullar METHODS dan, holat dvigatel maslahatchisidan, shablonlar soni landingStats dan', async () => {
  const M = await import(path.join(ROOT, 'src/ui/home/model.js'));
  const { METHODS } = await import(path.join(ROOT, 'src/ui/method/model.js'));
  const E = require('../../src/engine/index.js');
  const cat = M.methodCatalog();
  // ro'yxat — aynan METHODS (Avtomatiksiz); BETA belgisi METHODS dan
  assert.deepEqual(cat.map(m => m.key), METHODS.filter(m => m.key !== 'AUTO').map(m => m.key));
  assert.deepEqual(cat.filter(m => m.beta).map(m => m.key), METHODS.filter(m => m.beta).map(m => m.key));
  // holat — maslahatchi sabablaridagi `verified` dan: har bir ma'lumot turi uchun aynan solishtiriladi
  const { methodForSuggestion } = await import(path.join(ROOT, 'src/ui/method/model.js'));
  for (const kind of E.DATA_KINDS) {
    const s = E.suggestMethod({ settings: { dataKind: kind } });
    const key = methodForSuggestion(s).key;
    if (key === 'GUM') continue;                                   // 'model' — umumiy GUM qoidasi
    assert.equal(cat.find(m => m.key === key).verified, s.reasons.every(r => r.verified !== false), kind);
  }
  assert.deepEqual(cat.filter(m => !m.verified).map(m => m.key), [], 'P19 dan barcha usullar manba bilan solishtirilgan (mikrobiologiya — ISO 19036:2019)');
  // maslahatchi tavsiya bermagan usul "tekshirilgan" deb ko'rsatilmaydi (holat o'ylab topilmaydi)
  assert.equal(M.methodCatalog([{ key: 'NEW', labelKey: 'x' }])[0].verified, false);
  assert.equal(M.methodCatalog(METHODS, () => ({ method: 'GUM', reasons: [{ code: 'x', verified: false }] })).find(m => m.key === 'GUM').verified, false);

  const blocks = M.audienceBlocks(M.landingStats({ templates: 35 }), cat);
  assert.deepEqual(blocks.map(b => b.id), ['calibration', 'testing', 'medical']);
  // egasi qarori 2026-12-03: namuna olish (UfS) — sinov blokida; QC / Westgard — sinov VA tibbiy bloklarda
  const inBlock = id => blocks.find(b => b.id === id).items.map(i => i.key);
  assert.ok(inBlock('testing').includes('sampling') && !inBlock('medical').includes('sampling'), 'sampling → testing');
  assert.ok(inBlock('testing').includes('qc') && inBlock('medical').includes('qc'), 'qc — testing va medical');
  for (const b of blocks) assert.equal(new Set(inBlock(b.id)).size, inBlock(b.id).length, `${b.id}: blok ichida takror band`);
  const item = k => blocks.flatMap(b => b.items).find(i => i.key === k);
  for (const b of blocks) for (const i of b.items) assert.deepEqual(Object.keys(i).slice(0, 4), ['key', 'textKey', 'verified', 'beta']);
  // shablonlar soni — statistikadan; noma'lum bo'lsa son o'ylab topilmaydi
  assert.equal(item('templates').n, '35');
  assert.equal(M.audienceBlocks(M.landingStats({}), cat)[1].items.find(i => i.key === 'templates').n, '—');
  // P19: mikrobiologiya — ISO 19036:2019 bilan tekshirilgan, BETA emas; malaka sinovlari — D-28 dan (2026-12-09) yangi seriyalar qoidasi verified
  assert.deepEqual([item('micro').beta, item('micro').verified, item('micro').noteKey, item('micro').std], [false, true, null, M.LANDING_STD.ISO_19036]);
  assert.equal(item('pt').verified, !/unverified/i.test(E.ptLimitsRefOf(E.PT_EN_RULE_DEFAULT)));
  assert.equal(item('pt').verified, true);   // D-28 (2026-12-09): yangi seriyalar qoidasi ISO 13528 §9.7.2 bilan verified
  assert.equal(blocks.flatMap(b => b.items).filter(i => i.beta).length, 0);
  // ro'yxatda yo'q usul bandi chiqmaydi (faqat haqiqatda mavjud imkoniyatlar); usul bo'lmagan bandlar qoladi
  const noReg = M.audienceBlocks({}, cat.filter(m => m.key !== 'REGRESSION' && m.key !== 'MICRO'));
  assert.ok(!noReg.flatMap(b => b.items).some(i => i.key === 'regression' || i.key === 'micro'));
  assert.ok(noReg[0].items.some(i => i.key === 'cmc'));
  assert.deepEqual(M.audienceBlocks(undefined, undefined).map(b => b.items.every(i => i.verified !== true || ['cmc', 'decision', 'kragten', 'pt'].includes(i.key))), [true, true, true]);
  // P21: "Kragten jadvali bilan solishtirish" — sinov blokida; holat maslahatchining `kragten_check` sababidan
  // (QUAM:2012 Table A1.3, A2.3, A3.3 fixture'lari); sabab yo'q / verified: false — "tekshirilgan" deyilmaydi
  assert.ok(inBlock('testing').includes('kragten') && !inBlock('calibration').includes('kragten') && !inBlock('medical').includes('kragten'));
  assert.deepEqual([item('kragten').verified, item('kragten').std, item('kragten').beta], [true, M.LANDING_STD.QUAM, false]);
  assert.equal(M.kragtenVerified(), E.suggestMethod({}).reasons.find(r => r.code === 'kragten_check').verified);
  assert.equal(M.kragtenVerified(() => ({ method: 'GUM', reasons: [] })), false);
  assert.equal(M.kragtenVerified(() => ({ method: 'GUM', reasons: [{ code: 'kragten_check', verified: false }] })), false);
  assert.ok(E.KRAGTEN_REF.startsWith(M.LANDING_STD.QUAM));
});

test('P22-6b: standart shifrlari konstantalardan — matnda qo\'lda yozilmagan; nashrlar maslahatchi havolalari va CLAUDE.md bilan mos', async () => {
  const M = await import(path.join(ROOT, 'src/ui/home/model.js'));
  const S = await import(path.join(ROOT, 'src/engine/topdown/standards.js'));
  const E = require('../../src/engine/index.js');
  // top-down standartlari — dvigatel konstantalarining o'zi
  assert.deepEqual([M.LANDING_STD.ISO_11352, M.LANDING_STD.ISO_21748, M.LANDING_STD.NORDTEST], [S.STD_ISO_11352, S.STD_ISO_21748, S.STD_NORDTEST]);
  // qolganlari: maslahatchi sabablaridagi havolada yoki CLAUDE.md "nashrlar" ro'yxatida aynan shu nashr bor
  const refs = [[{}], [{ outputs: [{}, {}] }], ...E.DATA_KINDS.map(k => [{ settings: { dataKind: k } }])].flatMap(a => E.suggestMethod(...a).reasons.map(r => r.ref)).join(' | ');
  const claude = read('CLAUDE.md');
  for (const k of ['JCGM_100', 'JCGM_102', 'ISO_28037', 'ISO_TS_20914', 'UFS', 'AQA', 'QUAM']) assert.ok(refs.includes(M.LANDING_STD[k]), `${k}: ${M.LANDING_STD[k]} maslahatchi havolalarida yo'q`);
  for (const k of ['JCGM_100', 'JCGM_101', 'JCGM_102', 'JCGM_106', 'ILAC_P14', 'ILAC_G8', 'ISO_28037', 'ISO_11352', 'ISO_21748']) assert.ok(claude.includes(M.LANDING_STD[k]), `${k}: ${M.LANDING_STD[k]} CLAUDE.md da yo'q`);
  // blok matnlari: standart shifri va son yo'q — faqat {std}, {n}, {form} o'rinbosarlari
  const keys = audKeys();
  assert.ok(keys.length >= 20, String(keys.length));
  for (const l of LANGS) for (const k of keys) {
    const v = DICT[l][k];
    assert.ok(v && v.trim(), `${l}.${k}`);
    assert.ok(!/ISO[\s /]*(\/IEC|\/TS)?[\s ]*\d|JCGM|ILAC|EURACHEM|Nordtest|NT TR/i.test(v), `${l}.${k}: standart shifri qo'lda yozilgan — ${v}`);
    assert.ok(!/\d/.test(v), `${l}.${k}: matnda qo'lda yozilgan son — ${v}`);
  }
  // har bir band matni uch tilda bor; shifrli bandda {std}, sonli bandda {n}, shaklda {form} o'rinbosari bor
  const blocks = M.audienceBlocks(M.landingStats({ templates: 35 }), M.methodCatalog());
  for (const b of blocks) {
    for (const l of LANGS) assert.ok(DICT[l][b.titleKey], `${l}.${b.titleKey}`);
    for (const i of b.items) for (const l of LANGS) {
      const v = DICT[l][i.textKey];
      assert.ok(v, `${l}.${i.textKey}`);
      assert.equal(/\{std\}/.test(v), !!i.std, `${l}.${i.textKey}: {std}`);
      assert.equal(/\{n\}/.test(v), i.n !== null, `${l}.${i.textKey}: {n}`);
      assert.equal(/\{form\}/.test(v), !!i.formKey, `${l}.${i.textKey}: {form}`);
      if (i.formKey) assert.ok(DICT[l][i.formKey], `${l}.${i.formKey}`);
      if (i.noteKey) assert.ok(DICT[l][i.noteKey], `${l}.${i.noteKey}`);
      const out = fill(v, { std: i.std, n: i.n === null ? undefined : i.n, form: i.formKey ? DICT[l][i.formKey] : undefined });
      assert.ok(!/[{}]/.test(out), `${l}.${i.textKey}: to'ldirilmagan o'rinbosar — ${out}`);
    }
  }
  assert.equal(fill(DICT.uz.aud_i_regression, { std: M.LANDING_STD.ISO_28037 }), "Kalibrlash egri chizig'i va x₀ ± U, ISO 28037:2026");
  assert.equal(fill(DICT.en.aud_i_templates, { n: '35' }), 'Template catalogue: 35 templates');
});

test('P22-6b: kirish sahifasi — "Everything a Metrologist Needs" o\'rnida 3 blok uchun bo\'sh konteyner (HTML da son / shifr yo\'q); P20 iboralari', () => {
  const html = read('index.html');
  assert.ok(!/home_feat_heading|home_f\d_(title|desc)|features-grid|feat-card/.test(html), 'eski bo\'lim olib tashlangan');
  for (const l of LANGS) for (const k of ['home_feat_heading', 'home_f1_title', 'home_f6_desc']) assert.equal(DICT[l][k], undefined, `${l}.${k}`);
  const sec = doc.getElementById('landing-audience');
  assert.ok(sec && sec.closest('#home-screen'));
  assert.equal(sec.querySelector('h2').dataset.i18n, 'aud_heading');
  const grid = doc.getElementById('landing-audience-grid');
  assert.equal(grid.children.length, 0, 'mazmunni skript ma\'lumotdan quradi');
  assert.equal((sec.outerHTML.match(/\sstyle="/g) || []).length, 0);
  // tartib: hero → auditoriya bloklari → "Qanday ishlaydi" → standartlar
  const order = ['landing-hero', 'id="landing-audience"', 'id="landing-how"', 'home_std_heading', 'home_about_heading'].map(x => html.indexOf(x));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.ok(order.every(i => i > 0));
  // chizish: model orqali, matn escape qilinadi, til almashganda qayta chiziladi; inline uslub yo'q
  const app = read('src/ui/home/app.js');
  assert.match(app, /audienceBlocks\(lastStats \|\| landingStats\(\{\}\), methodCatalog\(\)\)/);
  assert.match(app, /data-aud-item="\$\{esc\(it\.key\)\}">\$\{esc\(text\)\}/);
  assert.match(app, /document\.addEventListener\('langchange', \(\) => renderAudience\(\)\);/);
  assert.match(app, /it\.verified === false \? ` <span class="aud-note" data-aud-unverified="1">\$\{esc\(t\('aud_unverified'\)\)\}/);
  // P20 qoidalari bloklarga ham: "bepul", "ochiq kod", "MIT", "to'liq mos" yo'q; "talablari asosida ishlab chiqilgan" qolgan
  const banned = /bepul|ochiq kod|ochiq manba|to'liq mos|бесплатн|открыты[йм] (исходны[йм] )?кодо?м?|полностью соответствует|\bfree\b|open source|fully compliant|\bMIT\b/i;
  for (const l of LANGS) for (const k of [...audKeys(), 'home_how_heading', 'home_s1_title', 'home_s1_desc', 'home_s2_title', 'home_s2_desc', 'home_s3_title', 'home_s3_desc', 'mt_beta_note']) assert.ok(!banned.test(DICT[l][k]), `${l}.${k}: ${DICT[l][k]}`);
  assert.equal(DICT.uz.home_hero_sub, 'ISO/IEC 17025:2017 va JCGM 100:2008 (GUM) talablari asosida ishlab chiqilgan.');
  // uslub: 3 → 2 → 1 ustun (1440 / 720–1179 / telefon)
  const css = read('src/css/home.css');
  assert.match(css, /\.aud-grid \{ display: grid; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
  assert.match(css, /@media \(max-width: 1179px\) \{ \.aud-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \} \}/);
  assert.match(css, /@media \(max-width: 719px\) \{ \.aud-grid \{ grid-template-columns: minmax\(0, 1fr\); \} \}/);
});

test('P22-6b: "Qanday ishlaydi" — P22-1 oqimi (Model yoki shablon → Ma\'lumotlar va B tur → Natija va hisobot); eskirgan qadamlar yo\'q', () => {
  const how = doc.getElementById('landing-how');
  assert.deepEqual([...how.querySelectorAll('.step-card h3')].map(h => h.dataset.i18n), ['home_s1_title', 'home_s2_title', 'home_s3_title']);
  assert.deepEqual(['home_s1_title', 'home_s2_title', 'home_s3_title'].map(k => DICT.uz[k]), ['Model yoki shablon', "Ma'lumotlar va B tur", 'Natija va hisobot']);
  assert.deepEqual(['home_s1_title', 'home_s2_title', 'home_s3_title'].map(k => DICT.ru[k]), ['Модель или шаблон', 'Данные и тип B', 'Результат и отчёт']);
  assert.deepEqual(['home_s1_title', 'home_s2_title', 'home_s3_title'].map(k => DICT.en[k]), ['Model or template', 'Data and Type B', 'Result and report']);
  const stale = /sozlash oynasi|sonini belgilang|Sozlamani yuklang|N va P|preset|пресет|число измерений|окно настройки|number of measurements|setup window|ISO[\s /]*(\/IEC)?[\s ]*\d/i;
  for (const l of LANGS) for (const k of ['home_s1_title', 'home_s1_desc', 'home_s2_title', 'home_s2_desc', 'home_s3_title', 'home_s3_desc']) {
    assert.ok(DICT[l][k] && !stale.test(DICT[l][k]), `${l}.${k}: ${DICT[l][k]}`);
    assert.ok(!/^\d/.test(DICT[l][k]), `${l}.${k}: raqam HTML dagi .step-num da — matnda takrorlanmaydi`);
  }
  // HTML dagi zaxira matn ham eskirmagan
  assert.ok(!stale.test(how.textContent.replace(/0[123]/g, '')), how.textContent);
});

test('P22-6b: tanishtiruv sahifasi brend havolasi — telefonda yozuv yashirilsa ham nomi bor (aria-label, 3 tilda)', () => {
  const html = read('index.html');
  const a = html.match(/<a class="landing-brand"[^>]*>/);
  assert.ok(a, 'landing-brand havolasi');
  assert.match(a[0], /data-i18n-aria="landing_brand_aria"/);
  assert.match(a[0], /aria-label="[^"]+"/, 'skriptsiz ham nom bor');
  for (const l of LANGS) assert.ok(/UncertaintyCalc/.test(DICT[l].landing_brand_aria || ''), `${l}.landing_brand_aria`);
  // yozuv telefonda yashiriladi — shuning uchun aria-label majburiy
  assert.match(read('src/css/home.css'), /\.landing-brand span\s*\{\s*display:\s*none/);
});
