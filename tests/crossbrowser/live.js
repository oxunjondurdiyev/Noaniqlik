#!/usr/bin/env node
/* TESTS/CROSSBROWSER/LIVE.JS — JONLI sayt tutun-testi (P29a; deploy'dan keyingi IQ / OQ ning avtomatik qismi).
   site.js dan farqi: u saytni o'zi yig'ib, lokal serverda tekshiradi; bu skript BERILGAN manzildagi (haqiqiy) saytni tekshiradi
   va unda hech narsa O'ZGARTIRMAYDI: yozuvchi so'rovlar (POST / PUT / PATCH / DELETE) brauzerdan chiqmasdan to'xtatiladi va
   ularning umuman yuborilmagani tekshiriladi; `localStorage` / IndexedDB — faqat Playwright ning vaqtinchalik test profilida.

   Tekshiruvlar (har brauzerda):
     • build.json — o'qiladi; `--expect-sha` berilsa commit mos kelishi SHART (deploy haqiqatan yangilangani isboti).
       build.json yo'q — "build'siz sayt" (branch'dan, yig'ish qadamisiz chiqqan): xato EMAS, `?v=` tekshiruvlari o'tkazib yuboriladi;
       lekin `--expect-sha` bilan — xato.
     • index.html, validation.html, privacy.html, terms.html: `pageerror` yo'q; CSP buzilishi yo'q (tests/crossbrowser/csp.js ning
       mavjud kuzatuvchisi va uning ikki ma'lum istisnosi — bu yerda yangi istisno YO'Q); har bir mahalliy .js / .css so'rovida
       `?v=<shortSha>`.
     • Etalon hisob: `legacy-density` namunasi UI orqali ochiladi (katalog → "ishlatish" → qadamlar), sahifadagi kirishlar
       tests/cases/excel/excel-density.json dagi kirishlar bilan solishtiriladi, ekrandagi YAXLITLANGAN y, U, k o'sha misolning
       kutilgan qiymatlari (Excel katagi havolasi bilan) bilan solishtiriladi. Yangi kutilgan qiymat yo'q; xom qiymatlar
       natija fayliga ma'lumot uchun yoziladi (sababi — live-lib.js::inputDiffs izohida).
     • Monte-Karlo Web Worker'i (versiyalangan manzildan) ishga tushadi va natija qaytaradi (kichik qat'iy M).
     • Yozuvchi so'rov yuborilmagan (Firebase — firestore.googleapis.com, identitytoolkit … — alohida ko'rsatiladi).

   Natija: live-smoke.json (`uc-live-smoke/1`) + qisqa matn xulosasi (konsol; `--summary=<fayl>` — faylga qo'shib yoziladi,
   masalan $GITHUB_STEP_SUMMARY). `npm test` tarkibida EMAS.

     npm run test:live -- --url=<sayt manzili> [--expect-sha=<commit>] [--browsers=chromium,firefox,webkit]
                          [--out=live-smoke.json] [--summary=<fayl>] [--wait-tries=N] [--wait-interval-ms=N]
     node tests/crossbrowser/live.js --local [--browsers=…]     — skriptning o'zini tekshirish: sayt vaqtinchalik papkaga yig'iladi
                          (scripts/build-site.js), lokal serverda (server.js) ochiladi va `--expect-sha` bilan tekshiriladi (CI: test.yml) */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { watchCsp, knownLines } from './csp.js';
import { startServer } from './server.js';
import { FORMAT, PAGES, REFERENCE, MC_M, parseArgs, shaMatches, cleanBuild, classifyRequest, unversioned, inputDiffs, compareReference, check, finish, summarize } from './live-lib.js';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TIMEOUT = 45000;      // haqiqiy tarmoq: bitta kutish uchun yuqori chegara (lokal testlardagi 30 s dan kattaroq)

const sleep = ms => new Promise(r => setTimeout(r, ms));
const launchOptions = name => {
  const o = {};
  if (name === 'chromium' && process.env.UC_CHROMIUM_PATH) o.executablePath = process.env.UC_CHROMIUM_PATH;
  if (process.env.UC_PROXY) o.proxy = { server: process.env.UC_PROXY };      // ixtiyoriy (proksi ortidagi muhit); CI da yo'q
  return o;
};

/** build.json ni brauzersiz o'qish (kesh chetlab). `--expect-sha` bilan — mos kelguncha cheklangan marta qayta so'raladi. */
async function readBuild(playwright, opt, log) {
  const api = await playwright.request.newContext({ extraHTTPHeaders: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' }, ...(process.env.UC_PROXY ? { proxy: { server: process.env.UC_PROXY } } : {}) });
  let build = null, tries = 0, error = null;
  try {
    for (; tries < Math.max(1, opt.tries);) {
      tries++;
      error = null;
      try {
        const r = await api.get(`${opt.url}build.json?t=${Date.now()}`, { timeout: TIMEOUT, failOnStatusCode: false });
        build = r.ok() ? cleanBuild(await r.json().catch(() => null)) : null;
        if (!r.ok() && r.status() !== 404) error = `build.json: HTTP ${r.status()}`;
      } catch (e) { build = null; error = String(e && e.message || e).split('\n')[0]; }
      if (!opt.expectSha || shaMatches(build, opt.expectSha) || tries >= opt.tries) break;
      log(`  build.json: ${build ? `commit ${build.shortSha} — kutilgani ${opt.expectSha.slice(0, 12)} emas` : (error || 'yo\'q')}; ${Math.round(opt.intervalMs / 1000)} s dan keyin qayta (${tries} / ${opt.tries})`);
      await sleep(opt.intervalMs);
    }
  } finally { await api.dispose(); }
  return { build, tries, error };
}

/** Sahifani kuzatuv bilan ochish: so'rovlar tasnifi (yozuvchilar to'xtatiladi), pageerror, CSP. */
async function openPage(browser, name, opt, file, state) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  ctx.setDefaultTimeout(TIMEOUT);
  // faqat TEST PROFILIDA: yo'riqnoma dialogi hisob oqimini to'smasin; til — misol nomlari uchun emas, barqarorlik uchun
  await ctx.addInitScript(() => { try { localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_lang', 'uz'); } catch (_) { /* */ } });
  const problems = [];
  const csp = await watchCsp(ctx, { name, problems, where: 'jonli' });
  const page = await ctx.newPage();
  const local = [], errors = [];
  await page.route('**/*', route => {
    const req = route.request();
    const kind = classifyRequest(req.method(), req.url(), opt.url);
    if (kind === 'write' || kind === 'firebase-write') { state.writes.push({ kind, method: req.method(), url: req.url().split('?')[0], page: file }); return route.abort(); }
    if (kind === 'local') { const u = new URL(req.url()); if (/^https?:$/.test(u.protocol)) local.push(u.pathname + u.search); }
    return route.continue();
  });
  page.on('pageerror', e => errors.push(String(e && e.message || e)));
  const res = await page.goto(opt.url + file, { waitUntil: 'load' });
  return { ctx, page, csp, problems, local, errors, status: res ? res.status() : 0 };
}

/** Etalon hisob — UI orqali: Bosh sahifa → katalog → namuna → Ma'lumotlar → B tur → Natija. */
async function referenceCalc(page, refCase) {
  const visible = id => page.evaluate(i => { const el = document.getElementById(i); return !!el && !el.classList.contains('hidden'); }, id);
  if (await visible('home-screen')) await page.click('#btn-home-start');
  await page.waitForFunction(() => !!(window.UCTemplates && window.UCTemplates.openCatalog && window.appState));
  await page.evaluate(() => window.UCTemplates.openCatalog());
  const use = `[data-tpl-use^="${REFERENCE.template}@"]`;
  await page.waitForSelector(use);
  await page.click(use);
  await page.waitForSelector('#tab-data.active');
  const primary = async () => {
    const btn = page.locator('.tab-panel.active .panel-footer [data-primary]');
    if (await btn.isVisible()) await btn.click(); else await page.click('#fab-primary');
  };
  await primary();
  await page.waitForSelector('#tab-typeb.active');
  await primary();
  await page.waitForSelector('#tab-results.active');
  await page.waitForSelector('#results-content [data-hero]');
  const got = await page.evaluate(() => {
    const st = window.appState.get(), r = st.combined || {};
    const text = sel => { const el = document.querySelector('#results-content ' + sel); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
    return {
      state: { params: st.params, measurements: st.measurements, typeB: (st.typeB || []).map(b => ({ param: b.param, distribution: b.distribution, halfWidth: b.halfWidth, k: b.k })), settings: { P: st.settings && st.settings.P, paired: st.settings && st.settings.paired }, model: { formula: st.model && st.model.formula } },
      y: r.y, U: r.U, k: r.k,
      shownY: text('[data-hero-value] .hero-y'), shownU: text('[data-hero-value] .hero-pm'), shownK: text('[data-hero-meta] span'),
    };
  });
  return { diffs: inputDiffs(refCase.modelSpec.state, got.state), rows: compareReference(refCase, got), got: { y: got.y, U: got.U, k: got.k, shownY: got.shownY, shownU: got.shownU, shownK: got.shownK } };
}

async function monteCarlo(page) {
  return page.evaluate(async M => {
    const spec = { format: 'calc-state/v2', state: { params: ['x'], measurements: { x: [1, 1.1, 0.9, 1.05, 0.95] }, directions: [], model: { formula: 'y = x * 2', unit: '' }, settings: { P: 0.95 }, covB: {}, typeB: [] } };
    const job = window.UCMonteCarlo.run(spec, { mode: 'fixed', M }, null);
    const r = await job.promise;
    return { M: r && r.M, error: (r && r.error) || null, via: job.via() };
  }, MC_M).catch(e => ({ error: String(e && e.message || e).split('\n')[0] }));
}

async function checkBrowser(name, playwright, opt, build, refCase) {
  const t0 = Date.now();
  const browser = await playwright[name].launch(launchOptions(name));
  const row = { browser: name, version: browser.version(), sha: build ? build.commit : null, checks: [] };
  const state = { writes: [] };
  const sha = build ? build.shortSha : null;
  try {
    for (const file of PAGES) {
      let h;
      try { h = await openPage(browser, name, opt, file, state); } catch (e) { row.checks.push(check(`${file}: ochiladi`, 'fail', String(e && e.message || e).split('\n')[0])); continue; }
      const { ctx, page, csp, problems, local, errors } = h;
      try {
        row.checks.push(check(`${file}: ochiladi`, h.status === 200 ? 'pass' : 'fail', `HTTP ${h.status}`));
        if (file === 'index.html') {
          await page.waitForFunction(() => !!window.UCBuild).catch(() => {});
          const info = await page.evaluate(() => (window.UCBuild ? window.UCBuild.info() : null)).catch(() => null);
          const loaded = await page.evaluate(() => (window.UCBuild ? window.UCBuild.loaded : null)).catch(() => null);
          if (build) row.checks.push(check('build.json — sahifa o\'qiydi (no-store)', info && info.shortSha === sha && loaded === sha ? 'pass' : 'fail', `sahifada build ${info ? info.shortSha : 'yo\'q'}, modullar versiyasi ${loaded || 'yo\'q'}; kutilgan ${sha}`));
          else row.checks.push(check('build.json — sahifa o\'qiydi (no-store)', info ? 'fail' : 'skip', info ? `sahifa build.json ni o'qidi (${info.shortSha}), lekin to'g'ridan-to'g'ri so'rovda yo'q edi` : 'build.json yo\'q — build\'siz sayt'));
          try {
            const ref = await referenceCalc(page, refCase);
            const bad = ref.rows.filter(r => !r.ok);
            const text = 'ekranda: ' + ref.rows.map(r => `${r.name}: ${r.got} — ${r.ref} = ${r.expected}${r.ok ? '' : ' ✗'}`).join('; ');
            if (ref.diffs.length) row.checks.push(check(`etalon hisob (${refCase.id})`, 'fail', `sahifadagi namuna kirishlari misol bilan mos emas: ${ref.diffs.join(', ')}`));
            else row.checks.push(check(`etalon hisob (${refCase.id})`, bad.length ? 'fail' : 'pass', text));
            row.reference = { case: refCase.id, source: refCase.source.doc, template: REFERENCE.template, rows: ref.rows, raw: { y: ref.got.y, U: ref.got.U, k: ref.got.k } };
          } catch (e) { row.checks.push(check(`etalon hisob (${refCase.id})`, 'fail', String(e && e.message || e).split('\n')[0])); }
          const mc = await monteCarlo(page);
          const workerReq = local.find(u => /\/src\/ui\/mc\/worker\.js(\?|$)/.test(u));
          const okMc = !mc.error && mc.M === MC_M && mc.via === 'worker' && !!workerReq && (!sha || !unversioned([workerReq], sha).length);
          row.checks.push(check('Monte-Karlo (Web Worker)', okMc ? 'pass' : 'fail', `M = ${mc.M}, ${mc.via || '?'}${mc.error ? `, xato: ${mc.error}` : ''}; worker manzili: ${workerReq || 'so\'ralmadi'}`));
          row.monteCarlo = mc;
        } else {
          await page.waitForTimeout(1200);      // kechikkan modullar / xatolar yig'ilsin
        }
        row.checks.push(check(`${file}: sahifa xatosi yo'q`, errors.length ? 'fail' : 'pass', errors.slice(0, 3).join(' | ')));
        await csp.check(file, page);
        row.checks.push(check(`${file}: CSP buzilishi yo'q`, problems.length ? 'fail' : 'pass', problems.slice(0, 3).join(' | ')));
        const assets = local.filter(u => /\.(js|mjs|css)(\?|$)/.test(u));
        if (sha) {
          const unv = unversioned(local, sha);
          row.checks.push(check(`${file}: ?v=${sha}`, unv.length ? 'fail' : 'pass', unv.length ? `versiyasiz / boshqa versiyali: ${unv.slice(0, 5).join(', ')}` : `${assets.length} ta .js / .css so'rovi`));
        } else row.checks.push(check(`${file}: ?v=<sha>`, 'skip', `build'siz sayt (${assets.length} ta .js / .css so'rovi)`));
      } catch (e) {
        row.checks.push(check(`${file}: tekshiruv`, 'fail', String(e && e.message || e).split('\n')[0]));
      } finally { await ctx.close().catch(() => {}); }
    }
    const fb = state.writes.filter(w => w.kind === 'firebase-write');
    row.writes = state.writes;
    row.checks.push(check('yozuvchi so\'rov yuborilmagan (Firebase va boshqalar)', state.writes.length ? 'fail' : 'pass',
      state.writes.length ? `to'xtatildi × ${state.writes.length}${fb.length ? ` (Firebase × ${fb.length})` : ''}: ${state.writes.slice(0, 4).map(w => `${w.method} ${w.url} [${w.page}]`).join(' | ')}` : ''));
  } finally { await browser.close(); }
  row.durationMs = Date.now() - t0;
  return row;
}

async function main() {
  let opt;
  try { opt = parseArgs(process.argv.slice(2)); } catch (e) { console.error(String(e.message || e)); process.exit(2); }
  const refCase = JSON.parse(fs.readFileSync(path.join(ROOT, REFERENCE.caseFile), 'utf8'));
  if (refCase.status !== 'verified') throw new Error(`${REFERENCE.caseFile}: holati "verified" emas — etalon sifatida ishlatilmaydi`);
  const playwright = require('playwright');
  let cleanup = async () => {};
  if (opt.local) {
    const { buildSite } = require('../../scripts/build-site.js');
    const commit = '0123456789abcdef0123456789abcdef01234567';      // sinov qiymati (site.js dagi kabi) — haqiqiy commit emas
    const site = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-live-'));
    buildSite({ out: site, commit, validation: null });
    const server = await startServer(site);
    opt.url = server.url + '/';
    opt.expectSha = opt.expectSha || commit;
    cleanup = async () => { await server.close(); fs.rmSync(site, { recursive: true, force: true }); };
  }
  const t0 = Date.now();
  const result = { format: FORMAT, url: opt.url, expectSha: opt.expectSha, startedAt: new Date(t0).toISOString(), build: null, buildTries: 0, mode: 'unbuilt', browsers: [] };
  console.log(`Jonli sayt tutun-testi: ${opt.url}${opt.expectSha ? ` (kutilgan commit ${opt.expectSha})` : ''}`);
  const b = await readBuild(playwright, opt, console.log);
  result.build = b.build; result.buildTries = b.tries; result.mode = b.build ? 'built' : 'unbuilt';
  if (b.error && !b.build) result.fatal = `saytga ulanib bo'lmadi / build.json o'qilmadi: ${b.error}`;
  else if (opt.expectSha && !shaMatches(b.build, opt.expectSha)) result.fatal = b.build ? `build.json dagi commit ${b.build.commit} — kutilgani ${opt.expectSha} emas (${b.tries} marta so'raldi)` : `build.json yo'q, lekin --expect-sha berilgan (${b.tries} marta so'raldi)`;
  if (!b.build && !result.fatal) console.log('  build.json yo\'q — build\'siz sayt: ?v= va commit tekshiruvlari o\'tkazib yuboriladi');
  // ulanish xatosida brauzerlar ishga tushirilmaydi; commit mos kelmasa ham sayt tekshiriladi (holat hisobotda ko'rinsin)
  if (!(b.error && !b.build)) for (const name of opt.browsers) {
    let row;
    try { row = await checkBrowser(name, playwright, opt, b.build, refCase); } catch (e) { row = { browser: name, checks: [check('brauzer ishga tushdi', 'fail', String(e && e.message || e).split('\n')[0])] }; }
    result.browsers.push(row);
  }
  result.known = knownLines();
  result.durationMs = Date.now() - t0;
  result.finishedAt = new Date().toISOString();
  finish(result);
  const text = summarize(result);
  console.log('\n' + text);
  fs.writeFileSync(path.resolve(opt.out), JSON.stringify(result, null, 2) + '\n');
  if (opt.summary) fs.appendFileSync(path.resolve(opt.summary), text + '\n');
  await cleanup();
  process.exit(result.ok ? 0 : 1);
}
main().catch(e => { console.error(e); process.exit(1); });
