/* Tashrif hisoblagichi (src/ui/visits/; egasi qarori 2026-12-10). Sof model — Node'da; markup, i18n, maxfiylik va
   Firestore qoidasi — statik. Qoidaning o'zi — tests/security/firestore-rules.test.js (Emulator, `npm run test:rules`). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const model = () => import(path.join(ROOT, 'src/ui/visits/model.js'));
const strip = src => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const DICT = file => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  return dom.window.eval(['i18n.js', file].map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
};

const LIVE = { testMode: true, host: 'oxunjondurdiyev.github.io', seen: false, session: false, webdriver: false };

test('countPlan: birinchi kirish — noyob + ko\'rish; qayta sessiya — faqat ko\'rish; shu sessiya — hech narsa', async () => {
  const M = await model();
  assert.deepEqual(M.countPlan(LIVE), { visitor: true, view: true });
  assert.deepEqual(M.countPlan({ ...LIVE, seen: true }), { visitor: false, view: true });
  assert.equal(M.countPlan({ ...LIVE, seen: true, session: true }), null);
  assert.equal(M.countPlan({ ...LIVE, session: true }), null);
});

test('countPlan: test rejimidan tashqari, lokal / boshqa xost va avtomat brauzer sanalmaydi', async () => {
  const M = await model();
  assert.equal(M.countPlan({ ...LIVE, testMode: false }), null);
  for (const host of ['localhost', '127.0.0.1', 'example.test', '', 'evil.github.io']) assert.equal(M.countPlan({ ...LIVE, host }), null, host);
  assert.equal(M.countPlan({ ...LIVE, webdriver: true }), null);
  assert.deepEqual(M.countPlan({ ...LIVE, host: 'OxunjonDurdiyev.github.io' }), { visitor: true, view: true });
  assert.deepEqual(M.countPlan({ ...LIVE, host: 'noaniqlik.ilmstandart.com' }), { visitor: true, view: true });
  assert.equal(M.countPlan({ ...LIVE, host: 'evil.ilmstandart.com' }), null);
  assert.equal(M.countPlan(undefined), null);
  assert.equal(M.active({ ...LIVE, host: 'localhost' }), false);
  assert.equal(M.active({ ...LIVE, session: true }), true);
});

test('sanitize / shouldShow / formatCount', async () => {
  const M = await model();
  assert.deepEqual(M.sanitize({ visitors: 120, views: 340 }), { visitors: 120, views: 340 });
  assert.deepEqual(M.sanitize({ visitors: 5, views: 3 }), { visitors: 5, views: 5 });
  for (const bad of [null, {}, { visitors: -1, views: 2 }, { visitors: 1.5, views: 2 }, { visitors: '7', views: 9 }, { visitors: 1 }]) assert.equal(M.sanitize(bad), null);
  assert.equal(M.shouldShow(null), false);
  assert.equal(M.shouldShow({ visitors: M.SHOW_MIN - 1, views: 999 }), false);
  assert.equal(M.shouldShow({ visitors: M.SHOW_MIN, views: M.SHOW_MIN }), true);
  assert.equal(M.formatCount(1234567, 'uz'), '1 234 567');
  assert.equal(M.formatCount(1234, 'ru'), '1 234');
  assert.equal(M.formatCount(1234, 'en'), '1,234');
  assert.equal(M.formatCount(42, 'uz'), '42');
});

test('index.html: ikkala Bosh sahifada yashirin element, belgi va modul ulangan; CSP o\'zgarmagan (yangi domen yo\'q)', () => {
  const html = read('index.html');
  const doc = new JSDOM(html).window.document;
  const els = doc.querySelectorAll('[data-visit-stat]');
  assert.equal(els.length, 2);
  els.forEach(el => { assert.equal(el.hidden, true); assert.ok(el.querySelector('[data-visit-text]')); });
  assert.ok(doc.querySelector('#home-screen [data-visit-stat]') && doc.querySelector('#dash-screen [data-visit-stat]'));
  assert.ok(doc.querySelector('symbol#ic-users'));
  assert.ok(doc.querySelector('script[type="module"][src="src/ui/visits/app.js"]'));
  const csp = doc.querySelector('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  assert.match(csp, /connect-src 'self' https:\/\/firestore\.googleapis\.com https:\/\/identitytoolkit\.googleapis\.com https:\/\/securetoken\.googleapis\.com;/);
});

test('REST: faqat stats/site, faqat visitors / views increment (0 yoki 1); javob o\'qilishi', async () => {
  const M = await model();
  assert.equal(M.docUrl('p1'), 'https://firestore.googleapis.com/v1/projects/p1/databases/(default)/documents/stats/site');
  assert.equal(M.commitUrl('p1'), 'https://firestore.googleapis.com/v1/projects/p1/databases/(default)/documents:commit');
  assert.deepEqual(M.commitBody('p1', { visitor: true, view: true }), { writes: [{ transform: {
    document: 'projects/p1/databases/(default)/documents/stats/site',
    fieldTransforms: [{ fieldPath: 'visitors', increment: { integerValue: '1' } }, { fieldPath: 'views', increment: { integerValue: '1' } }] } }] });
  assert.equal(M.commitBody('p1', { visitor: false, view: true }).writes[0].transform.fieldTransforms[0].increment.integerValue, '0');
  assert.deepEqual(M.fromRest({ fields: { visitors: { integerValue: '120' }, views: { integerValue: '340' } } }), { visitors: 120, views: 340 });
  for (const bad of [null, {}, { fields: { visitors: { integerValue: '-1' }, views: { integerValue: '2' } } }, { fields: { visitors: { doubleValue: 1 }, views: { integerValue: '2' } } }]) assert.equal(M.fromRest(bad), null);
});

test('app.js: SDK siz (WebChannel yo\'q), faqat active() da tarmoq; son textContent orqali; innerHTML / shaxsiy maydon yo\'q', () => {
  const src = strip(read('src/ui/visits/app.js'));
  assert.doesNotMatch(src, /innerHTML|insertAdjacentHTML|userAgent|firebaseDb|firestore\(\)|\.collection\(/);
  assert.match(src, /if \(!active\(ctx\)\) return;/);
  const run = src.slice(src.indexOf('async function run()'));
  assert.ok(run.indexOf('if (!active(ctx)) return;') < run.indexOf('st.write('), 'yozish faqat active() tekshiruvidan keyin');
  assert.ok(run.indexOf('if (!active(ctx)) return;') < run.indexOf('st.read('), 'o\'qish faqat active() tekshiruvidan keyin');
  assert.doesNotMatch(run, /fetch\(/, 'fetch faqat STORES ichida');
  assert.match(src, /credentials: 'omit'/);
  assert.match(src, /\.textContent = /);
});

test('i18n: vs_stat uch tilda, {visitors} va {views} bilan; maxfiylik bandi uch tilda va privacy.html da', () => {
  const D = DICT('i18n-access.js');
  for (const l of ['uz', 'ru', 'en']) {
    assert.match(D[l].vs_stat, /\{visitors\}/, l);
    assert.match(D[l].vs_stat, /\{views\}/, l);
  }
  const L = DICT('i18n-legal.js');
  for (const l of ['uz', 'ru', 'en']) assert.match(L[l].lg_pv_local_4, /Firestore/, l);
  assert.match(read('privacy.html'), /data-i18n="lg_pv_local_4"/);
});

test('firestore.rules: stats/site — faqat ikkita butun son va +1 qadami', () => {
  const r = read('firestore.rules');
  assert.match(r, /match \/stats\/\{docId\}/);
  assert.match(r, /hasOnly\(\['visitors', 'views'\]\)/);
  assert.match(r, /<= resource\.data\[field\] \+ 1/);
  assert.match(r, /allow list: if false;/);
});

test('o\'z server (2026-12-21): API_HOSTS da — nisbiy /api/v1, tana faqat { visitor }; qolgan xostlar — Firestore', async () => {
  const M = await model();
  assert.deepEqual([...M.API_HOSTS], ['noaniqlik.ilmstandart.com']);
  for (const h of M.API_HOSTS) assert.ok(M.COUNT_HOSTS.includes(h));
  assert.equal(M.backend('noaniqlik.ilmstandart.com'), 'api');
  assert.equal(M.backend('NOANIQLIK.ILMSTANDART.COM'), 'api');
  assert.equal(M.backend('oxunjondurdiyev.github.io'), 'firestore');
  assert.equal(M.backend(''), 'firestore');
  assert.equal(M.API_STATS, '/api/v1/stats/site');
  assert.equal(M.API_HIT, '/api/v1/stats/site/hit');
  assert.deepEqual(M.apiBody({ visitor: true, view: true }), { visitor: true });
  assert.deepEqual(M.apiBody({ visitor: false, view: true }), { visitor: false });
  assert.deepEqual(M.fromApi({ visitors: 3, views: 5, x: 1 }), { visitors: 3, views: 5 });
  for (const bad of [null, {}, { visitors: '3', views: 5 }, { visitors: -1, views: 5 }]) assert.equal(M.fromApi(bad), null);
  const { parseHit } = await import(path.join(ROOT, 'server/http.js'));
  assert.deepEqual(parseHit(JSON.stringify(M.apiBody({ visitor: true }))), { visitor: true }, 'mijoz tanasini server qabul qiladi');
});
