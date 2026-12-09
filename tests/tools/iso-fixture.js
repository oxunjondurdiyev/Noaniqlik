/* P23: litsenziyalangan ISO standartlaridan ko'chirilgan misollar uchun umumiy yordamchi.
   P27c: `transcribed` — "owner, sana" yoki "claude (egasi nusxasidan), sana" (egasi bergan litsenziyalangan nusxadan).
   Standart matni / PDF repoda YO'Q (litsenziya) — fixture'da faqat shifr, band / formula raqami va test uchun son qiymatlar.
   Tolerans — manbada ko'rsatilgan oxirgi xonaning 1/2 birligi (boshqa bo'lsa sababi `reason` da); qiymat yoki tolerans
   "o'tsin" deb o'zgartirilmaydi — farq `discrepancy` belgisi + tests/cases/DISCREPANCIES.md + todo-test. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const pick = (o, p) => p.split('.').reduce((a, k) => (a === null || a === undefined ? undefined : a[k]), o);

function loadDir(dir, source) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  return files.map(f => {
    const fx = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    // Majburiy maydonlar (P23 §0): source, clause, table yoki formula, status, transcribed
    assert.equal(fx.source, source, f);
    assert.ok(fx.clause && (fx.formula || fx.table) && fx.status === 'verified' && /^(owner|claude \(egasi nusxasidan\)), \d{4}-\d{2}-\d{2}$/.test(fx.transcribed), f);
    assert.ok((fx.input || fx.runs) && Array.isArray(fx.expected) && fx.expected.length, f);
    for (const x of fx.expected) assert.ok(typeof x.path === 'string' && Number.isFinite(x.value) && x.tol >= 0, `${f}: ${x.path}`);
    return fx;
  });
}

/** @returns {{ok:boolean, text:string}}  kutilgan / olingan / nisbiy farq */
function check(result, x) {
  const got = pick(result, x.path);
  return { ok: Number.isFinite(got) && Math.abs(got - x.value) <= x.tol, got,
    text: `${x.run ? x.run + ': ' : ''}${x.path}: kutilgan ${x.value} ± ${x.tol}, olingan ${got}, nisbiy farq ${x.value ? ((got - x.value) / x.value).toExponential(2) : '—'}` };
}

/**
 * Fixture'ning barcha qatorlarini test sifatida ro'yxatdan o'tkazadi. `discrepancy` qatorlari — todo-test.
 * @param {Function} test  node:test
 * @param {object} fx
 * @param {(spec:object)=>object} evaluate
 */
function register(test, fx, evaluate) {
  const runs = fx.runs || { main: fx.input };
  const cache = {};
  const run = name => (cache[name] = cache[name] || evaluate(runs[name]));
  const first = Object.keys(runs)[0];
  test(`${fx.id} (${fx.source} ${fx.clause}): ${fx.title}`, t => {
    for (const name of Object.keys(runs)) assert.equal(run(name).error, undefined, `${name}: ${run(name).error} ${run(name).detail || ''}`);
    for (const x of fx.expected.filter(x => !x.discrepancy)) {
      const c = check(run(x.run || first), x);
      t.diagnostic(c.text);
      assert.ok(c.ok, c.text);
    }
  });
  for (const x of fx.expected.filter(x => x.discrepancy)) {
    test(`${fx.id} ${x.path} — ${x.discrepancy} (ma'lum farq, tests/cases/DISCREPANCIES.md)`, { todo: `${x.discrepancy} — todo (egasi qarori 2026-12-09, DISCREPANCIES.md)` }, t => {
      const c = check(run(x.run || first), x);
      if (c.ok) t.diagnostic(`${x.discrepancy} endi mos keladi — fixture'dagi discrepancy belgisini olib tashlang`);
      assert.ok(c.ok, c.text);
    });
  }
  return run;
}

module.exports = { pick, loadDir, check, register };
