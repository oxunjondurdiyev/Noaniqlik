/* O'z server API (server/; Firebase → o'z server, 1-qadam, egasi qarori 2026-12-21): baza, HTTP, Firestore importi, deploy fayllari.
   Haqiqiy server / tarmoq yo'q — API 127.0.0.1 dagi tasodifiy portda, baza xotirada. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const mod = f => import(path.join(ROOT, f));

async function startApi(opts) {
  const { openDb } = await mod('server/db.js');
  const { createHandler } = await mod('server/http.js');
  const db = openDb(':memory:');
  const srv = http.createServer(createHandler(db, opts));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const req = (p, o = {}) => fetch(base + p, o).then(async r => ({ status: r.status, body: await r.json() }));
  const post = (p, body, type = 'application/json') => req(p, { method: 'POST', headers: { 'Content-Type': type }, body });
  return { db, req, post, close: () => new Promise(r => srv.close(r)) };
}

test('db: sxema, faqat +1, import qo\'shadi va bir fayl bir marta', async () => {
  const { openDb, getStats, hit, importStats, SCHEMA_VERSION } = await mod('server/db.js');
  const db = openDb(':memory:');
  assert.equal(db.prepare('SELECT v FROM schema_version').get().v, SCHEMA_VERSION);
  assert.deepEqual(getStats(db), { visitors: 0, views: 0 });
  assert.deepEqual(hit(db, true), { visitors: 1, views: 1 });
  assert.deepEqual(hit(db, false), { visitors: 1, views: 2 });
  const rec = { sha256: 'a'.repeat(64), source: 'firestore:p@t', visitors: 120, views: 340, at: '2026-12-21T00:00:00Z' };
  assert.deepEqual(importStats(db, rec), { imported: true, stats: { visitors: 121, views: 342 } });
  assert.deepEqual(importStats(db, rec), { imported: false, stats: { visitors: 121, views: 342 } });
  for (const bad of [{ visitors: -1 }, { views: 1.5 }, { sha256: 'x' }]) assert.throws(() => importStats(db, { ...rec, sha256: 'b'.repeat(64), ...bad }));
  assert.deepEqual(getStats(db), { visitors: 121, views: 342 });
  // jadvallar — 1-qadam: sxema, stats, imports; 2-bosqich: hisoblar (tests/server/auth.test.js — ustunlar ro'yxati qotirilgan)
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map(r => r.name);
  assert.deepEqual(tables, ['account_log', 'config', 'employees', 'fb_hash_config', 'imports', 'organizations', 'schema_version', 'sessions', 'stats', 'users']);
  const cols = db.prepare("SELECT name FROM pragma_table_info('stats')").all().map(r => r.name);
  assert.deepEqual(cols, ['id', 'visitors', 'views']);
});

test('http: oq ro\'yxatdagi yo\'llar, qat\'iy tana, 404 / 405 / 415 / 413 / 429', async () => {
  const { createLimiter } = await mod('server/http.js');
  let t = 0;
  const { SCHEMA_VERSION } = await mod('server/db.js');
  const api = await startApi({ limiter: createLimiter({ windowMs: 1000, max: 2 }, () => t) });
  try {
    assert.deepEqual(await api.req('/api/v1/health'), { status: 200, body: { ok: true, schema: SCHEMA_VERSION } });
    assert.deepEqual(await api.req('/api/v1/stats/site'), { status: 200, body: { visitors: 0, views: 0 } });
    assert.deepEqual(await api.post('/api/v1/stats/site/hit', '{"visitor":true}'), { status: 200, body: { visitors: 1, views: 1 } });
    assert.equal((await api.post('/api/v1/stats/site/hit', '{"visitor":false}')).status, 200);
    assert.equal((await api.post('/api/v1/stats/site/hit', '{"visitor":false}')).status, 429);
    t = 1000;
    for (const bad of ['{}', '{"visitor":1}', '{"visitor":true,"ip":"1.2.3.4"}', '[true]', 'x']) {
      assert.equal((await api.post('/api/v1/stats/site/hit', bad)).status, 400, bad);
      t += 1000;
    }
    assert.equal((await api.post('/api/v1/stats/site/hit', '{"visitor":true}', 'text/plain')).status, 415);
    assert.equal((await api.post('/api/v1/stats/site/hit', JSON.stringify({ visitor: true, p: 'x'.repeat(400) }))).status, 413);
    assert.equal((await api.req('/api/v1/stats/site/hit')).status, 405);
    assert.equal((await api.post('/api/v1/stats/site', '{}')).status, 405);
    assert.equal((await api.req('/api/v1/organizations')).status, 404);
    assert.deepEqual((await api.req('/api/v1/stats/site')).body, { visitors: 1, views: 2 });
  } finally { await api.close(); }
});

test('Firestore eksporti → import: format, xatolar jimgina 0 ga aylanmaydi', async () => {
  const { buildExport, EXPORT_FORMAT } = await mod('scripts/firestore-export.mjs');
  const { parseExport, EXPORT_FORMAT: F2 } = await mod('server/import-firestore.js');
  assert.equal(EXPORT_FORMAT, F2);
  const doc = buildExport({ projectId: 'p1', exportedAt: '2026-12-21T10:00:00.000Z', site: { visitors: 7, views: 9, extra: 'x' } });
  assert.deepEqual(doc, { format: EXPORT_FORMAT, projectId: 'p1', exportedAt: '2026-12-21T10:00:00.000Z', stats: { site: { visitors: 7, views: 9 } } });
  for (const site of [null, { visitors: -1, views: 1 }, { visitors: '7', views: 9 }]) assert.throws(() => buildExport({ projectId: 'p', exportedAt: 't', site }));
  const text = JSON.stringify(doc);
  const rec = parseExport(text);
  assert.match(rec.sha256, /^[0-9a-f]{64}$/);
  assert.equal(rec.source, 'firestore:p1@2026-12-21T10:00:00.000Z');
  assert.equal(rec.visitors, 7);
  assert.equal(rec.views, 9);
  assert.throws(() => parseExport('{'), /export_not_json/);
  assert.throws(() => parseExport('{"format":"x"}'), /export_bad_format/);
  assert.throws(() => parseExport(JSON.stringify({ format: EXPORT_FORMAT })), /export_no_stats/);
});

test('server/: tashqi bog\'liqlik yo\'q, saytga chiqmaydi; deploy — api konteyneri va nginx /api/', () => {
  const pkg = JSON.parse(read('server/package.json'));
  assert.equal(pkg.dependencies, undefined);
  for (const f of fs.readdirSync(path.join(ROOT, 'server')).filter(f => f.endsWith('.js'))) {
    for (const m of read('server/' + f).matchAll(/from '([^']+)'/g)) assert.match(m[1], /^(node:|\.\/)/, `${f}: ${m[1]}`);
  }
  assert.doesNotMatch(read('scripts/build-site.js'), /'server\/?'/);
  const compose = read('deploy/server/docker-compose.yml');
  const api = compose.slice(compose.indexOf('\n  api:'));
  assert.match(api, /read_only: true/);
  assert.match(api, /cap_drop: \[ALL\]/);
  assert.match(api, /user: "node"/);
  assert.doesNotMatch(api.slice(0, api.indexOf('\n# networks')), /\n    ports:/, 'API tashqariga port ochmaydi');
  const nginx = read('deploy/server/nginx.conf');
  assert.match(nginx, /location \/api\/ \{[^}]*proxy_pass \$uc_api;/s);
  assert.match(nginx, /"~\^\/api\/"\s+"no-store"/);
  assert.doesNotMatch(nginx.match(/log_format[^;]*;/)[0], /remote_addr/);
  const wf = read('.github/workflows/deploy.yml');
  assert.match(wf, /rsync [^\n]*_src\/server\/ "srv:\$R\/api\/releases\/\$SHA\/"/);
  assert.match(wf, /mv -Tf api-current\.new api-current/);
});
