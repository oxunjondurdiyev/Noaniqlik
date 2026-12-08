/* P22-9 (egasi qarori 2026-12-03): .github/workflows/*.yml — haqiqiy YAML sifatida o'qiladi.
   Sabab: PR #53 da `- name: "Tushuntirish" ilovasi …` (qo'shtirnoq bilan boshlangan, keyin davom etgan qiymat) test.yml ni
   yaroqsiz qildi — GitHub CI umuman ishga tushmadi ("Invalid workflow file"); test.yml deploy.yml dan ham chaqiriladi.
   Parser — `yaml` (devDependency, aniq versiya; saytga yuklanmaydi). Tekshiruv: sintaksis (takroriy kalit ham xato),
   `on` va `jobs` bor, har qadamda `run` yoki `uses`, `steps.<id>.outcome` havolalari shu ishdagi qadam ID siga,
   mahalliy `uses: ./.github/workflows/…` fayli mavjud. Salbiy nazorat: o'sha xato qator parserda xato beradi.
   P29a: har bir tashqi `uses:` — to'liq commit SHA (40 hex) bilan qotirilgan, shu qatorda izohda versiya (`# v4.4.0`);
   mahalliy `./` workflow'lar bundan mustasno; `.github/dependabot.yml` (github-actions, haftalik) bor;
   `contents: write` faqat release.yml ning `release` job'ida; deploy.yml — `ref` kirishi, `smoke` job'i (deploy'dan keyin, --expect-sha). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

const ROOT = path.join(__dirname, '..', '..');
const DIR = path.join(ROOT, '.github', 'workflows');
const FILES = fs.readdirSync(DIR).filter(f => /\.ya?ml$/.test(f)).sort();
const parse = text => {
  const doc = YAML.parseDocument(text, { uniqueKeys: true, prettyErrors: true });
  if (doc.errors.length) throw new Error(doc.errors.map(e => e.message).join('\n'));
  return doc.toJS();
};

test('workflow fayllari topildi (test.yml, deploy.yml, release.yml)', () => {
  for (const f of ['test.yml', 'deploy.yml', 'release.yml']) assert.ok(FILES.includes(f), f);
});

/** Fayldagi barcha `uses:` qatorlari (job darajasidagi va qadamdagi): { value, comment, line }. */
const usesLines = text => text.split('\n').map((l, i) => ({ m: /^\s*(?:-\s+)?uses:\s*(\S+)\s*(?:#\s*(.*))?$/.exec(l), line: i + 1 })).filter(x => x.m).map(x => ({ value: x.m[1], comment: (x.m[2] || '').trim(), line: x.line }));
const PINNED = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(\/[A-Za-z0-9_./-]+)?@[0-9a-f]{40}$/;

for (const f of FILES) {
  test(`${f}: P29a — har bir tashqi \`uses:\` 40 belgili commit SHA bilan, izohda versiya`, () => {
    const text = fs.readFileSync(path.join(DIR, f), 'utf8');
    const list = usesLines(text);
    // YAML dagi `uses` qiymatlari soni matndan topilgani bilan teng (qatorni o'tkazib yuborgan regex — xato)
    const wf = parse(text);
    const n = Object.values(wf.jobs).reduce((s, j) => s + (j.uses ? 1 : 0) + (j.steps || []).filter(st => st.uses).length, 0);
    assert.equal(list.length, n, `${f}: uses qatorlari soni`);
    for (const u of list) {
      if (u.value.startsWith('./')) continue;
      assert.match(u.value, PINNED, `${f}:${u.line}: ${u.value} — to'liq commit SHA bilan qotirilmagan`);
      assert.match(u.comment, /^v\d+\.\d+\.\d+$/, `${f}:${u.line}: izohda versiya yo'q (# v1.2.3)`);
    }
  });
}

test('P29a: bitta action — hamma joyda bitta SHA va bitta versiya', () => {
  const seen = new Map();
  for (const f of FILES) for (const u of usesLines(fs.readFileSync(path.join(DIR, f), 'utf8'))) {
    if (u.value.startsWith('./')) continue;
    const [name, sha] = u.value.split('@');
    const key = `${sha} ${u.comment}`;
    if (seen.has(name)) assert.equal(key, seen.get(name), `${name}: ${f}:${u.line} da boshqa SHA / versiya`); else seen.set(name, key);
  }
  assert.ok(seen.size >= 5);
});

test('P29a salbiy nazorat: teg bo\'yicha yoki qisqa SHA bilan `uses:` — qoidaga mos emas', () => {
  for (const v of ['actions/checkout@v4', 'actions/checkout@v4.4.0', 'actions/checkout@11d5960', 'actions/checkout@main', 'actions/checkout']) assert.doesNotMatch(v, PINNED, v);
  assert.match('actions/checkout@11d5960a326750d5838078e36cf38b85af677262', PINNED);
  assert.equal(usesLines('    uses: ./.github/workflows/test.yml\n      - uses: a/b@c # v1.2.3\n        uses: d/e@f\n').length, 3);
});

test('P29a: .github/dependabot.yml — github-actions, haftalik', () => {
  const d = parse(fs.readFileSync(path.join(ROOT, '.github', 'dependabot.yml'), 'utf8'));
  assert.equal(d.version, 2);
  const ga = d.updates.find(u => u['package-ecosystem'] === 'github-actions');
  assert.ok(ga, 'github-actions yo\'q');
  assert.equal(ga.directory, '/');
  assert.equal(ga.schedule.interval, 'weekly');
});

test('P29a: ruxsatlar — `contents: write` faqat release.yml ning `release` job\'ida; yuqori darajada hamma joyda `contents: read`', () => {
  for (const f of FILES) {
    const wf = parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    assert.deepEqual(wf.permissions, { contents: 'read' }, `${f}: yuqori darajadagi permissions`);
    for (const [jid, job] of Object.entries(wf.jobs)) {
      const write = Object.entries(job.permissions || {}).filter(([, v]) => v === 'write').map(([k]) => k).sort();
      if (f === 'release.yml' && jid === 'release') assert.deepEqual(write, ['contents'], 'release.yml/release');
      else if (f === 'deploy.yml' && jid === 'deploy') assert.deepEqual(write, ['id-token', 'pages'], 'deploy.yml/deploy');
      else assert.deepEqual(write, [], `${f}/${jid}: yozish ruxsati bo'lmasligi kerak`);
    }
  }
});

test('P29a: deploy.yml — `ref` kirishi (qaytarish) testga, yig\'ishga va smoke ga yetib boradi; smoke — deploy\'dan keyin', () => {
  const wf = parse(fs.readFileSync(path.join(DIR, 'deploy.yml'), 'utf8'));
  const on = wf.on || wf.true;
  assert.equal(on.workflow_dispatch.inputs.ref.required, false);
  assert.equal(wf.jobs.test.with.ref, '${{ inputs.ref }}');
  const build = wf.jobs.build;
  assert.equal(build.steps.find(s => /actions\/checkout@/.test(s.uses || '')).with.ref, '${{ inputs.ref }}');
  assert.equal(build.outputs.sha, '${{ steps.sha.outputs.sha }}');
  assert.match(build.steps.find(s => s.id === 'sha').run, /git rev-parse HEAD/);
  assert.match(build.steps.find(s => /build-site\.js/.test(s.run || '')).run, /--sha="\$BUILD_SHA"/, 'yig\'ilgan commit GITHUB_SHA dan emas — checkout qilingan ref dan');
  assert.equal(wf.jobs.deploy.if, "vars.PAGES_DEPLOY == 'actions'");
  assert.equal(wf.jobs.deploy.outputs.page_url, '${{ steps.deployment.outputs.page_url }}');
  const smoke = wf.jobs.smoke;
  assert.deepEqual(smoke.needs, ['build', 'deploy']);
  const run = smoke.steps.find(s => /live\.js/.test(s.run || ''));
  assert.equal(run.env.PAGE_URL, '${{ needs.deploy.outputs.page_url }}');
  assert.equal(run.env.EXPECT_SHA, '${{ needs.build.outputs.sha }}');
  assert.match(run.run, /--url="\$PAGE_URL" --expect-sha="\$EXPECT_SHA"/);
  assert.match(run.run, /--summary="\$GITHUB_STEP_SUMMARY"/);
  assert.ok(!/continue-on-error/.test(JSON.stringify(smoke)), 'smoke xatosi yashirilmaydi');
  assert.ok(!smoke.steps.find(s => /actions\/checkout@/.test(s.uses || '')).with, 'smoke skripti chaqiruvchi commit\'dan (ref dan emas)');
  const up = smoke.steps.find(s => /upload-artifact@/.test(s.uses || ''));
  assert.equal(up.if, 'always()');
  assert.equal(up.with.path, 'live-smoke.json');
  // avtomatik qaytarish yo'q: workflow'da deploy'ni qayta ishga tushiradigan / revert qiladigan qadam yo'q
  assert.ok(!/revert|rollback/i.test(JSON.stringify(smoke.steps.map(s => s.run || ''))));
});

test('P29a: release.yml — faqat qo\'lda; testlar aynan reliz commit\'ida; teg testlardan keyin', () => {
  const wf = parse(fs.readFileSync(path.join(DIR, 'release.yml'), 'utf8'));
  const on = wf.on || wf.true;
  assert.deepEqual(Object.keys(on), ['workflow_dispatch']);
  assert.equal(on.workflow_dispatch.inputs.version.required, true);
  assert.equal(on.workflow_dispatch.inputs.ref.required, true);
  assert.equal(wf.jobs.test.uses, './.github/workflows/test.yml');
  assert.equal(wf.jobs.test.with.ref, '${{ needs.check.outputs.sha }}');
  assert.deepEqual(wf.jobs.release.needs, ['check', 'test']);
  const text = JSON.stringify(wf.jobs.release.steps);
  assert.match(text, /release-notes\.js/);
  assert.match(text, /gh release create \\"v\$VERSION\\" --target \\"\$SHA\\"/);
  // kirishlar skript matniga to'g'ridan-to'g'ri qo'yilmaydi (faqat env orqali) — buyruq in'eksiyasiga yo'l yo'q
  for (const job of Object.values(wf.jobs)) for (const s of job.steps || []) assert.ok(!/\$\{\{\s*inputs\./.test(s.run || ''), 'run ichida ${{ inputs.* }}');
});

test('P29a: test.yml — `ref` kirishi barcha checkout qadamlarida', () => {
  const wf = parse(fs.readFileSync(path.join(DIR, 'test.yml'), 'utf8'));
  const on = wf.on || wf.true;
  assert.equal(on.workflow_call.inputs.ref.type, 'string');
  for (const [jid, job] of Object.entries(wf.jobs)) {
    const co = job.steps.filter(s => /actions\/checkout@/.test(s.uses || ''));
    assert.equal(co.length, 1, jid);
    assert.equal(co[0].with.ref, '${{ inputs.ref }}', jid);
  }
});

for (const f of FILES) {
  test(`${f}: YAML sifatida o'qiladi va GitHub Actions tuzilmasi to'g'ri`, () => {
    const wf = parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    assert.equal(typeof wf, 'object');
    assert.ok(wf.on || wf.true, `${f}: "on" yo'q`);              // YAML 1.1 da `on` → true bo'lishi mumkin
    assert.ok(wf.jobs && typeof wf.jobs === 'object' && Object.keys(wf.jobs).length, `${f}: jobs yo'q`);
    for (const [jid, job] of Object.entries(wf.jobs)) {
      if (job.uses) {                                             // qayta ishlatiladigan workflow
        if (job.uses.startsWith('./')) assert.ok(fs.existsSync(path.join(ROOT, job.uses)), `${f}/${jid}: ${job.uses} yo'q`);
        continue;
      }
      assert.ok(Array.isArray(job.steps) && job.steps.length, `${f}/${jid}: steps yo'q`);
      const ids = new Set(job.steps.filter(s => s.id).map(s => s.id));
      assert.equal(ids.size, job.steps.filter(s => s.id).length, `${f}/${jid}: takroriy qadam ID`);
      job.steps.forEach((s, i) => {
        assert.ok(s && (typeof s.run === 'string' || typeof s.uses === 'string'), `${f}/${jid}[${i}]: run yoki uses yo'q`);
        if (s.name !== undefined) assert.equal(typeof s.name, 'string', `${f}/${jid}[${i}]: name satr emas`);
      });
      const refs = [...JSON.stringify(job).matchAll(/steps\.([A-Za-z0-9_-]+)\.(?:outcome|outputs|conclusion)/g)].map(m => m[1]);
      for (const r of refs) assert.ok(ids.has(r), `${f}/${jid}: steps.${r} — bunday qadam ID yo'q`);
    }
  });
}

test('salbiy nazorat: PR #53 dagi xato qator parserda xato beradi, tuzatilgani — o\'qiladi', () => {
  const head = 'on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n';
  const bad = head + '      - name: "Tushuntirish" ilovasi (A4)\n        run: echo 1\n';
  const good = head + '      - name: \'"Tushuntirish" ilovasi (A4)\'\n        run: echo 1\n';
  assert.throws(() => parse(bad));
  assert.equal(parse(good).jobs.a.steps[0].name, '"Tushuntirish" ilovasi (A4)');
  assert.throws(() => parse(head + '      - run: a\n        run: b\n'), 'takroriy kalit');
});
