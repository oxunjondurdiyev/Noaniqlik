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

test('fixture\'lar: A.3, C.1, C.2, C.4, C.5', () => assert.deepEqual(Object.keys(byId).sort(),
  ['ISO11352-A.3', 'ISO11352-C.1', 'ISO11352-C.2', 'ISO11352-C.4', 'ISO11352-C.5']));
// A.3 — o'tish nuqtasi (Annex A): runs — `transition` obyektlari, dvigatelning transitionPoint() bilan
const evTransition = t => { try { return E.transitionPoint(t); } catch (e) { return { error: e.code, detail: e.detail }; } };
for (const fx of fixtures) F.register(test, fx, fx.id === 'ISO11352-A.3' ? evTransition : ev);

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


/* ── P27c: ISO 11352:2025 Annex A va maqsadli / qabul nazorat kartalari ── */
const spec = id => JSON.parse(JSON.stringify(byId[id].runs.main));

test('P27c D-26: C.5 manba sonlari oraliq yaxlitlash bilan qayta hosil bo\'ladi (4,1 % → 6,5 % → 8,18 % → 16,36 %)', () => {
  // Manbaning o'zi: u_r,range,rel = 15/3,69 = 4,065 → "4,1" (C.40); √(5² + 4,1²) = 6,466 → "6,5" (C.41);
  // √(6,5² + 4,97²) = 8,18 (C.44). Dvigatel yaxlitlamaydi (CLAUDE.md) — farq faqat shundan.
  const r = ev(spec('ISO11352-C.5'));
  const uRange = Math.round(r.rw.components[1].u * 10) / 10;
  assert.equal(uRange, 4.1);
  const uRw = Math.round(Math.sqrt(5 ** 2 + uRange ** 2) * 10) / 10;
  assert.equal(uRw, 6.5);
  const ub = Math.round(r.bias.u * 100) / 100;
  assert.equal(ub, 4.97);
  const uc = Math.sqrt(uRw ** 2 + ub ** 2);
  assert.ok(Math.abs(uc - 8.18) <= 0.005 && Math.abs(2 * Math.round(uc * 100) / 100 - 16.36) < 1e-9);
  // yaxlitlanmagan dvigatel natijasi
  assert.ok(Math.abs(r.rw.u - 6.444) < 5e-4 && Math.abs(r.uc - 8.138) < 5e-4);
});

test('P27c: control_limits.chart — bo\'luvchilar 3 / 3,69 / √3 (§8.2.1); sigmas bilan birga — xato; noma\'lum chart — xato', () => {
  assert.deepEqual({ ...E.ISO11352_CHART_DIVISORS }, { mean: 3, range: 3.69, acceptance: Math.sqrt(3) });
  const s = spec('ISO11352-C.4');
  for (const [chart, d] of [['mean', 3], ['range', 3.69], ['acceptance', Math.sqrt(3)]]) {
    s.rw.components[0].chart = chart;
    const r = ev(s);
    assert.equal(r.rw.components[0].u, 20 / d);
    assert.equal(r.rw.components[0].divisor, d);
    assert.ok(r.standardRefs.includes('ISO 11352:2025 §8.2.1'));
  }
  s.rw.components[0].sigmas = 2;
  assert.equal(ev(s).error, 'topdown_bad_spec');
  delete s.rw.components[0].sigmas; s.rw.components[0].chart = 'cusum';
  assert.equal(ev(s).error, 'topdown_bad_spec');
});

test('P27c: chart yo\'q — avvalgi yo\'l (limit / sigmas, Nordtest §3.2) bit darajasida', () => {
  const s = spec('ISO11352-C.4');
  delete s.rw.components[0].chart; s.rw.components[0].sigmas = 2;
  const r = ev(s);
  assert.equal(r.rw.components[0].u, 10);
  assert.equal(r.rw.components[0].chart, undefined);
  assert.ok(!r.standardRefs.includes('ISO 11352:2025 §8.2.1'));
});

test('P27c: recovery — ISO rejimida §8.3.4 Formula (11)–(12) havolasi; NT rejimida yo\'q; son o\'zgarmaydi', () => {
  const s = spec('ISO11352-C.4'), iso = ev(s);
  assert.deepEqual(iso.bias.refs, ['ISO 11352:2025 §8.3.4, Formula (11)–(12)']);
  s.standard = NT; delete s.rw.components[0].chart; s.rw.components[0].sigmas = Math.sqrt(3);
  const nt = ev(s);
  assert.equal(nt.bias.refs, undefined);
  assert.equal(nt.bias.u, iso.bias.u);
});

test('P27c: recovery_n_lt_6 — ISO 11352:2025 §8.3.4: 5 ta recovery da warning, 6 tada yo\'q; NT rejimida yo\'q; son o\'zgarmaydi', () => {
  const s = spec('ISO11352-C.4');
  assert.ok(!codes(ev(s)).includes('recovery_n_lt_6'));
  const r8 = ev(s);
  s.bias.recoveries = s.bias.recoveries.slice(0, 6);
  assert.ok(!codes(ev(s)).includes('recovery_n_lt_6'));
  s.bias.recoveries = s.bias.recoveries.slice(0, 5);
  const r5 = ev(s), w = r5.warnings.find(x => x.code === 'recovery_n_lt_6');
  assert.ok(w); assert.equal(w.severity, 'warning'); assert.equal(w.value, '5');
  assert.match(w.ref, /^ISO 11352:2025 §8\.3\.4/);
  assert.equal(E.ISO11352_MIN_RECOVERY, 6);
  s.standard = NT; delete s.rw.components[0].chart; s.rw.components[0].sigmas = Math.sqrt(3);
  assert.ok(!codes(ev(s)).includes('recovery_n_lt_6'));
  assert.ok(r8.U > 0);
});

test('P27c: transition (Annex A) — faqat ma\'lumot: u_c, U o\'zgarmaydi; standartga bog\'liq; birlik va shkala', () => {
  const base = spec('ISO11352-C.4'), r0 = ev(base);
  const s = spec('ISO11352-C.4');
  s.transition = { method: 'final', abs: 0.05, rel: 25, relUnit: '%', unit: 'ng/l' };
  let r = ev(s);
  assert.equal(r.uc, r0.uc); assert.equal(r.U, r0.U);
  assert.equal(r.transition.cT, 0.2); assert.equal(r.transition.preliminary, false);
  assert.ok(r.standardRefs.includes('ISO 11352:2025 A.4, Formula (A.7)'));
  assert.equal(r0.transition, undefined);
  // y o'tish nuqtasidan past, nisbiy shkala — info (hisob o'zgarmaydi)
  s.measurement = { value: 0.1, unit: 'ng/l' };
  r = ev(s);
  assert.equal(r.transition.yRange, 'low');
  assert.ok(codes(r).includes('transition_scale_mismatch'));
  assert.equal(r.warnings.find(w => w.code === 'transition_scale_mismatch').severity, 'info');
  s.measurement.value = 200;
  r = ev(s);
  assert.equal(r.transition.yRange, 'high');
  assert.ok(!codes(r).includes('transition_scale_mismatch'));
  s.measurement.unit = 'µg/l';
  assert.equal(ev(s).error, 'topdown_unit_mismatch');
  // NT rejimi yoki standart yo'q — transition qabul qilinmaydi
  const n = spec('ISO11352-C.4'); n.transition = { method: 'sd', abs: 1, rel: 0.1, unit: 'mg/l' };
  delete n.standard;
  assert.equal(ev(n).error, 'topdown_bad_spec');
  for (const bad of [{ method: 'x', abs: 1, rel: 1, unit: 'a' }, { method: 'sd', abs: 0, rel: 1, unit: 'a' },
    { method: 'sd', abs: 1, rel: -1, unit: 'a' }, { method: 'sd', abs: 1, rel: 1 }, { method: 'sd', abs: 1, rel: 1, relUnit: 'ppm', unit: 'a' }]) {
    const b = spec('ISO11352-C.4'); b.transition = bad;
    assert.ok(ev(b).error, JSON.stringify(bad));
  }
});

test('P27c: Formula (A.4), (A.5) — mustaqil qo\'lda hisob (manbada sonli misol yo\'q, faqat Figure A.3)', () => {
  const { concentrationSd, transitionPoint } = E;
  const sAbs = 0.0135, sRel = 0.027, cT = transitionPoint({ method: 'sd', abs: sAbs, rel: sRel, unit: 'µg/l' }).cT;
  // c = c_T da ikki hissa teng: s_c = √2·s_Rw
  assert.ok(Math.abs(concentrationSd(cT, sAbs, sRel).s - Math.SQRT2 * sAbs) < 1e-15);
  // c → 0: s_c → s_Rw; katta c: s_c,rel → s_Rw,rel
  assert.equal(concentrationSd(0, sAbs, sRel).s, sAbs);
  assert.equal(concentrationSd(0, sAbs, sRel).sRel, null);
  assert.ok(Math.abs(concentrationSd(1e6, sAbs, sRel).sRel - sRel) < 1e-9);
  // 20 µg/l: √(0,0135² + (0,027·20)²) = 0,540169
  assert.ok(Math.abs(concentrationSd(20, sAbs, sRel).s - Math.sqrt(0.0135 ** 2 + 0.54 ** 2)) < 1e-15);
});
