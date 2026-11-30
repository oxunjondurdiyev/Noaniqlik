/* P23: M5 — ISO 11352:2025 (top-down, `standard: 'ISO 11352:2025'`).
   Kutilgan qiymatlar FAQAT tests/fixtures/iso11352-2025/*.json dan (egasi ko'chirgan, 2026-11-26; standart matni repoda yo'q).
   Maydon yo'q (eski hisob) — avvalgi xatti-harakat: alohida test + tests/cases snapshot (bit darajasida). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const E = require('../../src/engine/index.js');
const F = require('../tools/iso-fixture.js');

const ISO = 'ISO 11352:2025', NT = 'NT TR 537 ed.4';
const fixtures = F.loadDir(path.join(__dirname, '../fixtures/iso11352-2025'), ISO);
const byId = Object.fromEntries(fixtures.map(f => [f.id, f]));
const ev = spec => E.evaluate(spec);

test('fixture\'lar: C.1 va C.2', () => assert.deepEqual(Object.keys(byId).sort(), ['ISO11352-C.1', 'ISO11352-C.2']));
for (const fx of fixtures) F.register(test, fx, ev);

const c2 = name => JSON.parse(JSON.stringify(byId['ISO11352-C.2'].runs[name]));
const c1 = () => JSON.parse(JSON.stringify(byId['ISO11352-C.1'].input));
const codes = r => r.warnings.map(w => w.code);

test('A1: ISO 11352:2025 rejimi NT TR 537 ed.4 rejimidan farq qiladi (1,25 ko\'paytuvchi, Formula (8))', () => {
  const iso = ev(c2('iso')), nt = ev(c2('nt'));
  iso.bias.items.forEach((it, i) => assert.ok(Math.abs(it.uRef / nt.bias.items[i].uRef - 1.25) < 1e-12, String(i)));
  assert.ok(iso.bias.u > nt.bias.u && iso.uc > nt.uc);
  assert.equal(iso.bias.rms, nt.bias.rms);                      // D_rms o'zgarmaydi
  // ISO rejimida `robust` belgisi natijaga ta'sir qilmaydi (1,25 har doim)
  const s = c2('iso'); s.bias.robust = true;
  assert.equal(ev(s).uc, iso.uc);
  // NT rejimida robust: true — xuddi shu 1,25 (Nordtest §6.2)
  const n = c2('nt'); n.bias.robust = true;
  assert.equal(ev(n).bias.u, iso.bias.u);
});

test('A1: provayder bergan noaniqlik ustun (uRef yoki U/k) — 1,25 qo\'llanmaydi', () => {
  const s = c2('iso');
  s.bias.rounds[0].uRef = 0.5; s.bias.rounds[1].U = 1.8; s.bias.rounds[1].k = 2;
  const r = ev(s);
  assert.equal(r.bias.items[0].uRef, 0.5);
  assert.equal(r.bias.items[1].uRef, 0.9);
  assert.ok(Math.abs(r.bias.items[2].uRef - 1.25 * 7.6 / Math.sqrt(28)) < 1e-12);
});

test('A2: u(C_ref) — arifmetik o\'rtacha (RMS emas), u_b = √(D_rms² + u(C_ref)²)', () => {
  const r = ev(c2('iso'));
  const u = r.bias.items.map(it => it.uRef);
  const mean = u.reduce((a, b) => a + b, 0) / u.length, rms = Math.sqrt(u.reduce((a, b) => a + b * b, 0) / u.length);
  assert.ok(Math.abs(r.bias.uRef - mean) < 1e-12 && Math.abs(r.bias.uRef - rms) > 1e-3);
  assert.ok(Math.abs(r.bias.u - Math.hypot(r.bias.rms, r.bias.uRef)) < 1e-12);
});

test('A3: bir nechta CRM — u_b = √(u(C_ref)² + b_rms²), b_rms = √(Σb_i²/n_r) (Formula (4)–(5))', () => {
  const r = ev({ format: 'uc-topdown/1', approach: 'NORDTEST', standard: ISO, scale: { relative: true },
    rw: { components: [{ type: 'stated', s: 2, relative: true, n: 25 }] },
    bias: { type: 'crm', relative: true, items: [{ bias: 3, uRef: 1, n: 8 }, { bias: -4, uRef: 2, n: 8 }] } });
  assert.ok(Math.abs(r.bias.rms - Math.sqrt((9 + 16) / 2)) < 1e-12);
  assert.ok(Math.abs(r.bias.u - Math.sqrt(12.5 + 1.5 * 1.5)) < 1e-12);
  assert.deepEqual(r.bias.refs, ['ISO 11352:2025 §8.3.2, Formula (4)–(5)']);
});

test('A4: bitta CRM — (s_b/√n_M)² hadi qo\'shiladi; xom qiymatlardan x̄, CV_b, n_M (oraliq yaxlitlashsiz)', () => {
  const r = ev(c1());
  const b = r.bias;
  assert.equal(b.formula, 'single_crm');
  assert.equal(b.items[0].n, 30);
  assert.ok(Math.abs(b.items[0].sBias - r.rw.u) < 1e-12);                       // CV_b = s/x̄ — xuddi shu qator
  assert.ok(Math.abs(b.u - Math.sqrt(b.items[0].bias ** 2 + (b.items[0].sBias / Math.sqrt(30)) ** 2 + b.uRef ** 2)) < 1e-12);
  assert.deepEqual(b.refs, ['ISO 11352:2025 §8.3.2, Formula (6)']);
  // values bilan birga tayyor mean / sBias / n berilsa — aniq xato (ikki manba aralashmaydi)
  const s = c1(); s.bias.items[0].n = 30;
  assert.equal(ev(s).error, 'topdown_bad_spec');
});

test('natijada qo\'llangan standart va formula raqamlari; noma\'lum standart — xato', () => {
  const r = ev(c2('iso'));
  assert.equal(r.standard, ISO);
  assert.deepEqual(r.standardRefs, ['ISO 11352:2025 §8.2', 'ISO 11352:2025 §8.3.3, Formula (8)–(10)']);
  assert.match(r.approachRef, /^ISO 11352:2025/);
  const n = ev(c2('nt'));
  assert.equal(n.standard, NT); assert.deepEqual(n.standardRefs, []); assert.equal(n.approachRef, E.APPROACH_REF.NORDTEST);
  const bad = c2('iso'); bad.standard = 'ISO 11352:2012';
  assert.equal(ev(bad).error, 'topdown_bad_spec');
  const wrong = c2('iso'); wrong.standard = 'ISO 21748:2017';
  assert.equal(ev(wrong).error, 'topdown_bad_spec');
  assert.equal(E.DEFAULT_TOPDOWN_STANDARD, ISO);
});

test('maydon yo\'q (eski hisob): natija NT TR 537 ed.4 bilan aynan bir xil, yangi maydon va ogohlantirish qo\'shilmaydi', () => {
  const legacy = c2('nt'); delete legacy.standard;
  const a = ev(legacy), b = ev(c2('nt'));
  assert.ok(!('standard' in a) && !('standardRefs' in a));
  assert.equal(a.approachRef, E.APPROACH_REF.NORDTEST);
  for (const k of ['uc', 'U', 'nuEff']) assert.equal(a[k], b[k], k);
  assert.deepEqual(a.bias.items, b.bias.items);
  // 5 ta PT: eski kod (topdown_few_pt_rounds), ISO kodlari chiqmaydi
  legacy.bias.rounds.pop(); legacy.rw.components[0].n = 10;
  assert.deepEqual(codes(ev(legacy)).filter(c => /lt_|few/.test(c)), ['topdown_few_pt_rounds']);
});

test('A5: rw_n_lt_20 — n < 20 da chiqadi, n = 20 da yo\'q; "dastlabki baho" — yumshoq (info)', () => {
  assert.ok(!codes(ev(c2('iso'))).includes('rw_n_lt_20'));                     // n = 20
  const s = c2('iso'); s.rw.components[0].n = 19;
  const w = ev(s).warnings.find(x => x.code === 'rw_n_lt_20');
  assert.ok(w && w.severity === 'warning' && w.value === '19' && /ISO 11352:2025 §8\.2/.test(w.ref));
  s.rw.preliminary = true;
  const p = ev(s).warnings;
  assert.ok(!p.some(x => x.code === 'rw_n_lt_20'));
  assert.equal(p.find(x => x.code === 'rw_n_lt_20_preliminary').severity, 'info');
  // nazorat qatori: 19 ta qiymat
  const q = c1(); q.rw.components[0].values = q.rw.components[0].values.slice(0, 19);
  assert.ok(codes(ev(q)).includes('rw_n_lt_20'));
  assert.ok(!codes(ev(c1())).includes('rw_n_lt_20'));                          // 30 ta
});

test('A5: crm_runs_lt_6 — n_M < 6 da chiqadi, ≥ 6 da yo\'q', () => {
  assert.ok(!codes(ev(c1())).includes('crm_runs_lt_6'));
  const s = c1(); s.bias.items[0].values = s.bias.items[0].values.slice(0, 5);
  const w = ev(s).warnings.find(x => x.code === 'crm_runs_lt_6');
  assert.ok(w && w.value === '5' && /§8\.3\.2/.test(w.ref));
  s.bias.items[0].values = c1().bias.items[0].values.slice(0, 6);
  assert.ok(!codes(ev(s)).includes('crm_runs_lt_6'));
});

test('A5: pt_samples_lt_6 — 5 ta namunada chiqadi (topdown_few_pt_rounds o\'rniga), 6 tada yo\'q', () => {
  assert.ok(!codes(ev(c2('iso'))).includes('pt_samples_lt_6'));
  const s = c2('iso'); s.bias.rounds.pop();
  const c = codes(ev(s));
  assert.ok(c.includes('pt_samples_lt_6') && !c.includes('topdown_few_pt_rounds'));
  assert.match(ev(s).warnings.find(x => x.code === 'pt_samples_lt_6').ref, /§8\.3\.3/);
  // NT rejimida — avvalgi kod
  const n = c2('nt'); n.bias.rounds.pop();
  assert.ok(codes(ev(n)).includes('topdown_few_pt_rounds') && !codes(ev(n)).includes('pt_samples_lt_6'));
});

test('chegaralar — yagona joy (standards.js), har biri standart bandiga bog\'langan', () => {
  assert.equal(E.ISO11352_PT_FACTOR, 1.25);
  assert.deepEqual([E.ISO11352_MIN_RW_N, E.ISO11352_MIN_CRM_RUNS, E.ISO11352_MIN_PT_SAMPLES], [20, 6, 6]);
  for (const c of ['rw_n_lt_20', 'rw_n_lt_20_preliminary', 'crm_runs_lt_6', 'pt_samples_lt_6']) assert.match(E.TOPDOWN_WARNINGS[c].ref, /^ISO 11352:2025 §8\./, c);
});

test('linter: yangi ogohlantirishlar topilma sifatida chiqadi (W2)', () => {
  const s = c2('iso'); s.bias.rounds.pop(); s.rw.components[0].n = 12;
  const f = ev(s).findings.map(x => x.code);
  assert.ok(f.includes('pt_samples_lt_6') && f.includes('rw_n_lt_20'), f.join(','));
});
