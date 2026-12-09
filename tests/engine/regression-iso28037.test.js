/* P23 / P23b: M7 — ISO 28037:2026 (ISO/TS 28037:2010 bekor qilingan) misollari.
   Kutilgan qiymatlar: tests/fixtures/iso28037-2026/*.json (egasi ko'chirgan, 2026-11-26; standart matni repoda yo'q).
   E.2.2 (6-band, WLS; 10.2) — to'liq mos. E.3.2 (7-band) — P23b dan `uncertaintyMethod: 'gum-consistent'` bilan to'liq mos
   (D-24 yopildi); 7-bandga xos testlar — regression-iso28037-clause7.test.js, x₀ / y₀ baholash — regression-x0.test.js.
   E.5.2 (9-band, to'liq kovariatsiya — P31) — a, b, u(a), u(b), u(a, b), χ² mos; u(y₀) — D-29 (todo); 9-bandga xos testlar —
   regression-iso28037-clause9.test.js. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const E = require('../../src/engine/index.js');
const F = require('../tools/iso-fixture.js');

const fixtures = F.loadDir(path.join(__dirname, '../fixtures/iso28037-2026'), 'ISO 28037:2026');
const byId = Object.fromEntries(fixtures.map(f => [f.id, f]));
const ev = spec => E.evaluate(spec);
for (const fx of fixtures) F.register(test, fx, ev);

test('fixture\'larda ochiq farq: D-24 yopilgan (E.2.2, E.3.2 da yo\'q); E.5.2 da faqat D-29 (u(y₀), manbadagi yaxlitlangan u(x₀))', () => {
  for (const fx of fixtures) {
    const open = fx.expected.filter(x => x.discrepancy);
    if (fx.id === 'ISO28037-E.5.2') assert.deepEqual(open.map(x => `${x.path}:${x.discrepancy}`), ['evaluation.u:D-29']);
    else assert.deepEqual(open, [], fx.id);
  }
});

test('E.2.2: χ² testi o\'tadi (2,581 ≤ 12,592, ν = 6); WLS — "unverified" belgisisiz', () => {
  const r = ev(byId['ISO28037-E.2.2'].input);
  assert.equal(r.chi2.pass, true);
  assert.ok(!r.warnings.some(w => w.code === 'regression_method_unverified'));
});

test('predict: ux berilmasa natija avvalgidek (yangi maydon yo\'q); ux noto\'g\'ri — xato', () => {
  const spec = JSON.parse(JSON.stringify(byId['ISO28037-E.3.2'].runs.ts2010));
  spec.predict = [0.98, { x: 0.98 }, { x: 0.98, ux: 0 }, { x: 0.98, ux: -1 }];
  const [plain, obj, zero, bad] = ev(spec).predictions;
  assert.deepEqual(plain, obj);
  assert.ok(!('ux' in plain) && !('components' in plain));
  assert.equal(zero.u, plain.u);
  assert.equal(bad.error, 'regression_bad_data');
});

test('havolalar: ISO/TS 28037:2010 koddan olib tashlangan (faqat "bekor qilingan nashr yaqinlashuvi" sifatida tilga olinadi)', () => {
  for (const [c, w] of Object.entries(E.REGRESSION_WARNINGS)) assert.ok(!/ISO\/TS 28037/.test(w.ref), c);
});
