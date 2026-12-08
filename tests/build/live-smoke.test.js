/* P29a: tests/crossbrowser/live-lib.js — jonli sayt tutun-testining sof qismi (brauzersiz). Brauzer qismi (live.js) —
   `node tests/crossbrowser/live.js --local` (CI: test.yml → validation) va deploy.yml → smoke. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const lib = () => import('../crossbrowser/live-lib.js');
const COMMIT = '0123456789abcdef0123456789abcdef01234567';
const BUILD = { format: 'uc-build/1', commit: COMMIT, shortSha: COMMIT.slice(0, 12), engineVersion: '2.18.0', engineHash: 'x', builtAt: '2026-12-08T00:00:00Z' };

test('parseArgs: --url majburiy va normallashadi; --expect-sha — hex; qayta so\'rash faqat --expect-sha bilan', async () => {
  const { parseArgs, WAIT } = await lib();
  assert.throws(() => parseArgs([]), /--url/);
  assert.throws(() => parseArgs(['--url=ftp://x/']), /http/);
  assert.throws(() => parseArgs(['--url=https://x.test/a', '--expect-sha=xyz']), /hex/);
  assert.throws(() => parseArgs(['--url=https://x.test/a', '--browsers=opera']), /brauzer/);
  assert.throws(() => parseArgs(['--url=https://x.test/a', '--local']), /birga/);
  const a = parseArgs(['--url=https://x.test/Noaniqlik?q=1#h']);
  assert.equal(a.url, 'https://x.test/Noaniqlik/');
  assert.deepEqual(a.browsers, ['chromium', 'firefox', 'webkit']);
  assert.equal(a.expectSha, null);
  assert.equal(a.tries, 1, 'kutilgan commit yo\'q — kutish ham yo\'q');
  assert.equal(a.out, 'live-smoke.json');
  const b = parseArgs(['--url=http://127.0.0.1:8080/', '--expect-sha=' + COMMIT.toUpperCase(), '--browsers=chromium', '--out=o.json', '--summary=s.md']);
  assert.equal(b.expectSha, COMMIT);
  assert.equal(b.tries, WAIT.tries);
  assert.equal(b.intervalMs, WAIT.intervalMs);
  assert.deepEqual([b.out, b.summary, b.browsers.length], ['o.json', 's.md', 1]);
  assert.equal(parseArgs(['--local']).local, true);
  // chegara: 12 daqiqa (Pages max-age=600 + zaxira) — o'zgarsa deploy.yml izohi va DEPLOY.md ham yangilanadi
  assert.equal(WAIT.tries * WAIT.intervalMs, 12 * 60 * 1000);
});

test('cleanBuild / shaMatches: faqat yaroqli uc-build/1; to\'liq va qisqa SHA', async () => {
  const { cleanBuild, shaMatches } = await lib();
  assert.equal(cleanBuild(null), null);
  assert.equal(cleanBuild({ format: 'x', commit: COMMIT, shortSha: COMMIT.slice(0, 12) }), null);
  assert.equal(cleanBuild({ ...BUILD, shortSha: 'ffffffffffff' }), null, 'shortSha commit ga mos emas');
  const b = cleanBuild(BUILD);
  assert.equal(b.shortSha, COMMIT.slice(0, 12));
  assert.equal(shaMatches(b, COMMIT), true);
  assert.equal(shaMatches(b, COMMIT.slice(0, 7)), true);
  assert.equal(shaMatches(b, 'fedcba9'), false);
  assert.equal(shaMatches(null, COMMIT), false);
  assert.equal(shaMatches(b, null), false);
});

test('classifyRequest: yozuvchi usul har qanday xostga to\'xtatiladi; Firebase alohida belgilanadi', async () => {
  const { classifyRequest } = await lib();
  const site = 'https://x.test/Noaniqlik/';
  assert.equal(classifyRequest('GET', 'https://x.test/Noaniqlik/src/a.js?v=1', site), 'local');
  assert.equal(classifyRequest('GET', 'https://firestore.googleapis.com/v1/x', site), 'external');
  assert.equal(classifyRequest('HEAD', 'https://x.test/Noaniqlik/manual/uz.html', site), 'local');
  for (const m of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    assert.equal(classifyRequest(m, 'https://firestore.googleapis.com/google.firestore.v1.Firestore/Write/channel', site), 'firebase-write', m);
    assert.equal(classifyRequest(m, 'https://identitytoolkit.googleapis.com/v1/accounts:signUp', site), 'firebase-write', m);
    assert.equal(classifyRequest(m, 'https://x.test/Noaniqlik/api', site), 'write', m);
    assert.equal(classifyRequest(m, 'https://other.test/', site), 'write', m);
  }
  assert.equal(classifyRequest('post', 'https://securetoken.googleapis.com/v1/token', site), 'firebase-write');
  assert.equal(classifyRequest('GET', 'blob:https://x.test/1', site), 'local');
});

test('unversioned: ?v=<shortSha> siz yoki boshqa versiyali .js / .css', async () => {
  const { unversioned } = await lib();
  const sha = COMMIT.slice(0, 12);
  assert.deepEqual(unversioned([`/src/a.js?v=${sha}`, `/src/b.css?v=${sha}`, '/build.json', '/templates/builtin/index.json', '/vendor/fonts/x.woff2'], sha), []);
  assert.deepEqual(unversioned(['/src/a.js', `/src/b.css?v=fedcba987654`, `/src/c.js?v=${sha}0`, `/src/d.mjs`], sha), ['/src/a.js', '/src/b.css?v=fedcba987654', `/src/c.js?v=${sha}0`, '/src/d.mjs']);
});

test('parseShown: o\'nlik vergul / nuqta, U+2212, "±"', async () => {
  const { parseShown } = await lib();
  assert.equal(parseShown('0,9982'), 0.9982);
  assert.equal(parseShown('0.9982'), 0.9982);
  assert.equal(parseShown('± 0,0013'), 0.0013);
  assert.equal(parseShown('\u22120,13'), -0.13);
  assert.ok(Number.isNaN(parseShown('')));
  assert.ok(Number.isNaN(parseShown('0,99 g')));
});

test('etalon misol: verified, Excel katagi havolalari bilan; solishtiruv faqat misoldagi qiymatlar bilan', async () => {
  const { REFERENCE, compareReference, inputDiffs } = await lib();
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, REFERENCE.caseFile), 'utf8'));
  assert.equal(c.status, 'verified');
  assert.ok(fs.existsSync(path.join(ROOT, 'templates/builtin', REFERENCE.template + '.json')));
  for (const q of ['y', 'U']) assert.match(c.expectedDisplay[q].ref, /^[^!]+![A-Z]+\d+$/, q);
  // dvigatelning o'zi (Node) bergan natijaning ko'rinishi — hisobot qatlami orqali
  const { roundResult } = require('../../src/report/rounding.js');
  const engine = require('../../src/engine/index.js');
  const r = engine.evaluate(c.modelSpec);
  const rr = roundResult(r.y, r.U, r.roundUp);
  const ok = compareReference(c, { shownY: String(rr.yround).replace('.', ','), shownU: '± ' + String(rr.Uround).replace('.', ','), shownK: 'k = ' + r.k.toFixed(2).replace('.', ',') });
  assert.deepEqual(ok.map(x => x.name), ['y', 'U', 'k']);
  assert.ok(ok.every(x => x.ok), JSON.stringify(ok));
  assert.deepEqual(ok.map(x => x.ref), [c.expectedDisplay.y.ref, c.expectedDisplay.U.ref, c.expected.k.ref]);
  // salbiy: oxirgi xonada farq — xato
  const bad = compareReference(c, { shownY: '0,9983', shownU: '± 0,0014', shownK: 'k = 2,01' });
  assert.ok(bad.every(x => !x.ok));
  // kirishlar: misolning o'zi — mos; kuzatuv / P / formula o'zgarsa — farq
  const st = JSON.parse(JSON.stringify(c.modelSpec.state));
  const page = { ...st, measurements: Object.fromEntries(Object.entries(st.measurements).map(([k, v]) => [k, [...v.map(String), '']])) };
  assert.deepEqual(inputDiffs(c.modelSpec.state, page), []);
  page.measurements.m[0] = '99.8313';
  page.settings = { ...page.settings, P: 0.95 };
  page.model = { formula: 'ρ = m * V' };
  assert.deepEqual(inputDiffs(c.modelSpec.state, page), ['formula', 'kuzatuvlar m', 'P']);
  assert.deepEqual(inputDiffs(c.modelSpec.state, null), ['sahifa holati o\'qilmadi']);
});

test('finish / summarize: bitta xato — umumiy XATO; build\'siz sayt aniq yoziladi (xato emas)', async () => {
  const { finish, summarize, check, FORMAT } = await lib();
  const base = () => ({ format: FORMAT, url: 'https://x.test/', expectSha: null, startedAt: 't', durationMs: 1000, build: null, buildTries: 1, browsers: [{ browser: 'chromium', version: '1', durationMs: 900, checks: [check('a', 'pass'), check('b', 'skip', 'build\'siz sayt')] }] });
  const ok = finish(base());
  assert.equal(ok.ok, true);
  const text = summarize(ok);
  assert.match(text, /O'TDI/);
  assert.match(text, /build\.json yo'q — build'siz sayt/);
  const bad = base();
  bad.browsers.push({ browser: 'webkit', checks: [check('a', 'fail', 'x | y')] });
  assert.equal(finish(bad).ok, false);
  assert.match(summarize(bad), /XATO/);
  assert.match(summarize(bad), /x \\\| y/);
  const fatal = base(); fatal.fatal = 'commit mos emas'; fatal.expectSha = COMMIT;
  assert.equal(finish(fatal).ok, false);
  assert.match(summarize(fatal), /MOS EMAS/);
  const none = base(); none.browsers = [];
  assert.equal(finish(none).ok, false, 'hech bir brauzer tekshirilmagan — o\'tdi deb bo\'lmaydi');
  const built = base(); built.build = { ...BUILD }; built.expectSha = COMMIT;
  assert.match(summarize(finish(built)), /Kutilgan commit: `0123456789abcdef0123456789abcdef01234567` — mos/);
});

test('live.js: yangi CSP istisnosi yo\'q (csp.js kuzatuvchisi), sahifani o\'zgartiradigan yozuv yo\'q, npm test tarkibida emas', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tests/crossbrowser/live.js'), 'utf8');
  assert.match(src, /import \{ watchCsp, knownLines \} from '\.\/csp\.js'/);
  assert.ok(!/KNOWN_CONSOLE|SHOT_CONSOLE|allowedInShot|securitypolicyviolation/.test(src.replace(/\/\*[\s\S]*?\*\//, '')), 'istisnolar faqat csp.js da');
  assert.ok(!/ignoreHTTPSErrors|bypassCSP/.test(src), 'TLS tekshiruvi va CSP o\'chirilmaydi');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['test:live'], 'node tests/crossbrowser/live.js');
  assert.ok(!/crossbrowser/.test(pkg.scripts.test));
});
