/* P22-9 (egasi qarori 2026-12-03): .github/workflows/*.yml — haqiqiy YAML sifatida o'qiladi.
   Sabab: PR #53 da `- name: "Tushuntirish" ilovasi …` (qo'shtirnoq bilan boshlangan, keyin davom etgan qiymat) test.yml ni
   yaroqsiz qildi — GitHub CI umuman ishga tushmadi ("Invalid workflow file"); test.yml deploy.yml dan ham chaqiriladi.
   Parser — `yaml` (devDependency, aniq versiya; saytga yuklanmaydi). Tekshiruv: sintaksis (takroriy kalit ham xato),
   `on` va `jobs` bor, har qadamda `run` yoki `uses`, `steps.<id>.outcome` havolalari shu ishdagi qadam ID siga,
   mahalliy `uses: ./.github/workflows/…` fayli mavjud. Salbiy nazorat: o'sha xato qator parserda xato beradi. */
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

test('workflow fayllari topildi (test.yml, deploy.yml)', () => {
  for (const f of ['test.yml', 'deploy.yml']) assert.ok(FILES.includes(f), f);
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
