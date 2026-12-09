/* P27a (ENGINE 2.19.0) — dvigatel:
   A) CMC jadvali chiqishga xos sozlama (egasi qarori Q-27a, 2026-12-08; Ref: ILAC P14:09/2020 §5.5): OUTPUT_SETTINGS,
      outputs[j].settings.cmcRows / cmcX / cmcRow → results[j].cmcCheck; `below_cmc` — chiqish nomi bilan; umumiy
      sozlamada qolgan CMC jadvali — MV3 error.
   B) regressiyadan x₀ ± u(x₀) (Q-27c — nusxa, faqat teskari baholash): x0Link — sonlar result.evaluation dan AYNAN;
      x0Covariance (Q-27b — loyiha hosilasi, unverified): mustaqil QO'LDA hisob + Monte-Karlo tekshiruvi;
      linter RG1 (regression_double_count), RG2 (regression_shared_curve / regression_corr_unverified).
   Kutilgan qiymatlar: qoidaning o'zi yoki shu faylda ko'rsatilgan qo'lda hisob; manba misoli — QUAM:2012 A5
   (tests/cases/quam/quam-a5-calibration.json) faqat "aynan uzatiladi" tekshiruvi uchun (yangi son kutilmaydi). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../../src/engine/index.js');

const CASES = path.join(__dirname, '..', 'cases');
const A5 = require('../cases/quam/quam-a5-calibration.json');
const N1 = (p, u) => ({ name: 'u(' + p + ')', param: p, halfWidth: u === undefined ? 1 : u, distribution: 'normal', k: 1 });
const ROW = v => ({ id: 'r1', quantity: 'Q', min: -10, max: 10, unit: '1', type: 'abs', value: v, tableVersion: 3 });
const ADD = (s0, s1, global) => ({ format: 'calc-state/v2', state: {
  params: ['X1', 'X2', 'X3'], directions: [], measurements: { X1: [0], X2: [0], X3: [0] }, model: { formula: 'Y1 = X1 + X3', unit: '1' },
  outputs: [{ formula: 'Y1 = X1 + X3', unit: '1', ...(s0 ? { settings: s0 } : {}) }, { formula: 'Y2 = X2 + X3', unit: '1', ...(s1 ? { settings: s1 } : {}) }],
  settings: { paired: false, P: 0.95, ...(global || {}) }, covB: {}, typeB: ['X1', 'X2', 'X3'].map(p => N1(p)) } });

/* ───────────── A) CMC chiqish bo'yicha ───────────── */

test('OUTPUT_SETTINGS: CMC jadvali kalitlari chiqishga xos (Q-27a); OUTPUT_CMC_SETTINGS — MV3 ning "error" ro\'yxati', () => {
  for (const k of ['cmc', 'cmcRows', 'cmcX', 'cmcRow']) assert.ok(E.OUTPUT_SETTINGS.includes(k), k);
  assert.deepEqual([...E.OUTPUT_CMC_SETTINGS], ['cmc', 'cmcRows', 'cmcX', 'cmcRow']);
  assert.ok(E.OUTPUT_CMC_SETTINGS.every(k => E.OUTPUT_SETTINGS.includes(k)));
});

test('chiqishga xos CMC jadvali: results[j].cmcCheck faqat o\'sha chiqishda; U < CMC → below_cmc (error) chiqish nomi bilan; U ≥ CMC — yo\'q', () => {
  // U(Y1) = U(Y2) = t-siz k·√2 ≈ 2,77 (ikki normal manba, u = 1) — CMC = 5 dan kichik, CMC = 0,05 dan katta
  const below = E.evaluate(ADD({ cmcRows: [ROW(5)], cmcX: 0 }));
  assert.ok(!below.error);
  const [y1, y2] = below.results;
  assert.ok(y1.U < 5 && y1.U > 0.05);
  assert.deepEqual([y1.cmc, y1.cmcCheck.rowId, y1.cmcCheck.cmc, y1.cmcCheck.tableVersion, y1.cmcCheck.inRange, y1.cmcCheck.below], [5, 'r1', 5, 3, true, true]);
  assert.equal(y2.cmcCheck, undefined, 'ikkinchi chiqishda CMC berilmagan');
  const f = below.findings.filter(x => x.code === 'below_cmc');
  assert.equal(f.length, 1);
  assert.deepEqual([f[0].id, f[0].severity], ['Y1:X8/below_cmc', 'error']);
  assert.match(f[0].value, /^Y1: /, 'topilmada chiqish nomi');
  assert.equal(E.reportStatus(below.findings, {}).official, false);

  const ok = E.evaluate(ADD({ cmcRows: [ROW(0.05)], cmcX: 0 }));
  assert.deepEqual([ok.results[0].cmcCheck.below, ok.findings.filter(x => x.code === 'below_cmc').length], [false, 0]);

  // har chiqish o'z jadvali bilan: Y1 — past emas, Y2 — past
  const both = E.evaluate(ADD({ cmcRows: [ROW(0.05)], cmcX: 0 }, { cmcRow: ROW(5), cmcX: 0 }));
  assert.deepEqual(both.results.map(r => r.cmcCheck.below), [false, true]);
  assert.deepEqual(both.findings.filter(x => x.code === 'below_cmc').map(x => x.id), ['Y2:X8/below_cmc']);

  // CMC hisobni o'zgartirmaydi (U almashtirilmaydi)
  const plain = E.evaluate(ADD());
  assert.deepEqual([below.y, below.covariance, below.results.map(r => [r.U, r.k])], [plain.y, plain.covariance, plain.results.map(r => [r.U, r.k])]);
});

test('sohadan tashqarida: chiqishga xos jadvalda X mos kelmasa — outside_scope, CMC bilan solishtirilmaydi', () => {
  const r = E.evaluate(ADD({ cmcRows: [ROW(5)], cmcX: 500 }));
  assert.equal(r.results[0].cmcCheck.inRange, false);
  assert.ok(r.findings.some(f => f.code === 'outside_scope'));
  assert.ok(!r.findings.some(f => f.code === 'below_cmc'));
});

test('MV3: umumiy sozlamada qolgan cmcRows / cmcX / cmcRow — error (jimgina e\'tiborsiz qoldirilmaydi); chiqishga ko\'chirilsa — yo\'q', () => {
  for (const g of [{ cmcRows: [ROW(5)], cmcX: 0 }, { cmcRow: ROW(5) }, { cmcX: 0 }]) {
    const r = E.evaluate(ADD(null, null, g));
    const [f] = r.findings.filter(x => x.rule === 'MV3');
    assert.ok(f, JSON.stringify(Object.keys(g)));
    assert.deepEqual([f.code, f.severity, f.settings], ['output_settings_ignored', 'error', Object.keys(g).sort((a, b) => E.OUTPUT_SETTINGS.indexOf(a) - E.OUTPUT_SETTINGS.indexOf(b))]);
    assert.ok(!r.findings.some(x => x.code === 'below_cmc'), 'umumiy CMC hech bir chiqishga qo\'llanmaydi');
    assert.ok(r.results.every(o => o.cmcCheck === undefined));
    assert.equal(E.reportStatus(r.findings, {}).official, false);
  }
  assert.deepEqual(E.evaluate(ADD({ cmcRows: [ROW(0.05)], cmcX: 0 })).findings.filter(x => x.rule === 'MV3'), []);
  assert.deepEqual(E.evaluate(ADD(null, null, { cmcRows: [] })).findings.filter(x => x.rule === 'MV3'), [], 'bo\'sh jadval — qiymat emas');
});

test('mavjud ko\'p chiqishli misollar (tests/cases): MV3 ham, below_cmc ham chiqmaydi; natijada cmcCheck yo\'q', () => {
  let seen = 0;
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.json') ? [path.join(d, e.name)] : []));
  for (const f of walk(CASES)) {
    const c = JSON.parse(fs.readFileSync(f, 'utf8'));
    const st = c.modelSpec && (c.modelSpec.state || c.modelSpec);
    if (!st || !(Array.isArray(st.outputs) && st.outputs.length > 1) && !st.implicit) continue;
    const r = E.evaluate(c.modelSpec);
    if (r.error || r.mode !== 'MULTIVARIATE') continue;
    seen++;
    assert.deepEqual(r.findings.filter(x => x.rule === 'MV3' || x.code === 'below_cmc').map(x => x.id), [], c.id);
    assert.ok(r.results.every(o => !('cmcCheck' in o)), c.id);
  }
  assert.ok(seen >= 5, 'ko\'p chiqishli misollar topildi: ' + seen);
});

/* ───────────── B) regressiyadan x₀ ± u(x₀) ───────────── */

const REG = y0 => E.evaluate({ ...A5.modelSpec, evaluation: { mode: 'inverse', y0 } });

test('x0Link: sonlar result.evaluation dan AYNAN (QUAM:2012 A5 egri chizig\'i); to\'g\'ri chiziq parametrlari — result.params / covariance dan', () => {
  const r = REG([0.0712, 0.0716]);
  const l = E.x0Link(r);
  assert.ok(!l.error);
  const ev = r.evaluation;
  for (const k of ['x0', 'u', 'nu', 'nuBasis', 'y0', 'uy0', 'p']) assert.ok(Object.is(l[k], ev[k]), k);
  assert.deepEqual([l.mode, l.method, l.unit, l.extrapolated], ['inverse', 'OLS', 'mg/L', false]);
  assert.deepEqual(l.fit, { a: r.params[0].value, b: r.params[1].value, va: r.covariance[0][0], vb: r.covariance[1][1], cab: r.covariance[0][1], xRef: r.xRef || 0 });
});

test('x0Link: xatolar — regressiya emas / baholash yo\'q / to\'g\'ri baholash (faqat teskari — Q-27c) / baholash xatosi / polinom', () => {
  assert.equal(E.x0Link(null).error, 'x0_link_not_regression');
  assert.equal(E.x0Link(E.evaluate(ADD())).error, 'x0_link_not_regression');
  assert.equal(E.x0Link(E.evaluate(A5.modelSpec)).error, 'x0_link_no_evaluation');
  assert.equal(E.x0Link(E.evaluate({ ...A5.modelSpec, evaluation: { mode: 'forward', x0: 0.3 } })).error, 'x0_link_not_inverse');
  const r = REG(0.0712);
  assert.equal(E.x0Link({ ...r, evaluation: { ...r.evaluation, error: 'b_zero' } }).error, 'x0_link_error');
  assert.equal(E.x0Link({ ...r, degree: 2 }).error, 'x0_link_degree');
  assert.equal(E.x0Link({ ...r, params: [{ value: 1 }, { value: 0 }] }).error, 'x0_link_bad_fit');
  for (const e of ['x0_link_not_regression', 'x0_link_no_evaluation', 'x0_link_not_inverse', 'x0_link_error', 'x0_link_degree', 'x0_link_bad_fit', 'x0_different_curve']) assert.ok(E.X0_LINK_ERRORS.includes(e), e);
});

/* Mustaqil QO'LDA hisob (kalkulyatorda; dastur formulasidan emas — sezgirlik koeffitsiyentlaridan, GUM §5.2.2 Eq. (13)):
     a = 1, b = 2, u²(a) = 0,04, u²(b) = 0,01, u(a, b) = −0,006, u(y₀) = 0,1; y₀₁ = 5, y₀₂ = 9
     x₀ᵢ = (y₀ᵢ − a)/b → x₀₁ = 2, x₀₂ = 4;  ∂x₀ᵢ/∂a = −1/b = −0,5;  ∂x₀ᵢ/∂b = −x₀ᵢ/b → −1 va −2
     u(x₀₁, x₀₂) = (−0,5)(−0,5)·0,04 + (−1)(−2)·0,01 + [(−0,5)(−2) + (−1)(−0,5)]·(−0,006) = 0,01 + 0,02 − 0,009 = 0,021
     u²(x₀₁) = 0,25·0,01 + 0,25·0,04 + 1·0,01 + 2·(−0,5)(−1)(−0,006) = 0,0025 + 0,01 + 0,01 − 0,006 = 0,0165
     u²(x₀₂) = 0,0025 + 0,01 + 4·0,01 + 2·(−0,5)(−2)(−0,006) = 0,0525 − 0,012 = 0,0405
     r = 0,021 / √(0,0165 · 0,0405) = 0,021 / 0,0258505… = 0,81236… */
const HAND = { fit: { a: 1, b: 2, va: 0.04, vb: 0.01, cab: -0.006, xRef: 0 }, uy0: 0.1 };
const link = (y0, u2, fit) => ({ y0, u: Math.sqrt(u2), fit: fit || HAND.fit });

test('x0Covariance: mustaqil qo\'lda hisob bilan mos (cov = 0,021; r = 0,81236); natija "unverified — loyiha hosilasi" belgisi bilan', () => {
  const c = E.x0Covariance(link(5, 0.0165), link(9, 0.0405));
  assert.ok(Math.abs(c.cov - 0.021) < 1e-15, String(c.cov));
  assert.ok(Math.abs(c.r - 0.021 / Math.sqrt(0.0165 * 0.0405)) < 1e-14, String(c.r));
  assert.ok(Math.abs(c.r - 0.81236) < 5e-6);
  assert.equal(c.unverified, true);
  assert.match(c.ref, /unverified/);
  assert.match(c.ref, /JCGM 100:2008 §5\.2\.2/);
  // simmetriya; bir xil y₀ — kovariatsiya dispersiyadan u²(y₀)/b² ga kichik (y₀ lar mustaqil), r < 1
  assert.equal(E.x0Covariance(link(9, 0.0405), link(5, 0.0165)).cov, c.cov);
  const same = E.x0Covariance(link(5, 0.0165), link(5, 0.0165));
  assert.ok(Math.abs(same.cov - (0.0165 - 0.01 / 4)) < 1e-15 && same.r < 1);
  // boshqa egri chiziq / yaroqsiz nusxa
  assert.equal(E.x0Covariance(link(5, 0.0165), link(9, 0.0405, { ...HAND.fit, b: 2.5 })).error, 'x0_different_curve');
  assert.equal(E.x0Covariance(link(5, 0.0165), { y0: 9, u: 0.2 }).error, 'x0_link_bad_fit');
  assert.equal(E.x0Covariance(link(5, 0.0165, { ...HAND.fit, b: 0 }), link(9, 0.0405, { ...HAND.fit, b: 0 })).error, 'x0_link_bad_fit');
});

test('x0Covariance (P27b): u(x₀) = 0 → x0_link_zero_u ("r = 0" berilmaydi); |r| > 1 + ε → invalid_covariance (kesilmaydi); ε ichidagi yaxlitlash xatosi — o\'tadi', () => {
  // u = 0: r = cov / (u₁·u₂) aniqlanmagan (JCGM 100:2008 §5.2.2 Eq. (14)) — xato, qaysi nusxa ekani `detail` da
  const z = E.x0Covariance({ ...link(5, 0.0165), u: 0 }, link(9, 0.0405));
  assert.deepEqual([z.error, z.detail, z.r, z.cov], ['x0_link_zero_u', '1', undefined, undefined]);
  assert.deepEqual([E.x0Covariance(link(5, 0.0165), { ...link(9, 0.0405), u: 0 }).error, E.x0Covariance(link(5, 0.0165), { ...link(9, 0.0405), u: 0 }).detail], ['x0_link_zero_u', '2']);
  // nomuvofiq nusxa: u(x₀) egri chiziq hissasidan KICHIK qilib o'zgartirilgan (to'g'ri qiymatlar 0,0165 / 0,0405) → |r| > 1
  const bad = E.x0Covariance(link(5, 0.0165 / 4), link(9, 0.0405 / 4));
  assert.equal(bad.error, 'invalid_covariance');
  assert.equal(bad.detail, 'r');
  assert.ok(Math.abs(bad.value - 4 * 0.021 / Math.sqrt(0.0165 * 0.0405)) < 1e-12 && bad.value > 1, String(bad.value));
  assert.equal(bad.cov, undefined, 'taklif yo\'q');
  // chegarada: u(y₀) = 0 va bir xil y₀ → nazariy r = 1; suzuvchi nuqtada 1 dan ≈ 10⁻¹⁶ ga oshishi mumkin — ε = X0_R_EPS ichida, xato emas
  assert.equal(E.X0_R_EPS, 1e-12);
  const u2 = 0.0165 - 0.01 / 4;                                   // u²(y₀)/b² hadisiz: faqat egri chiziq hissasi
  const one = E.x0Covariance(link(5, u2), link(5, u2));
  assert.ok(!one.error && Math.abs(one.r - 1) <= E.X0_R_EPS, JSON.stringify(one));
  // ε dan tashqari (nisbiy 10⁻⁹ kichraytirilgan u) — xato
  assert.equal(E.x0Covariance(link(5, u2 * (1 - 1e-9)), link(5, u2 * (1 - 1e-9))).error, 'invalid_covariance');
  for (const c of ['x0_link_zero_u', 'invalid_covariance']) assert.ok(E.X0_LINK_ERRORS.includes(c), c);
});

test('x0Covariance: Monte-Karlo tekshiruvi — (a, b) birgalikda normal, y₀₁ va y₀₂ mustaqil; tanlanma kovariatsiya formulaga mos', () => {
  /* Model nochiziqli (b ga bo'lish) — chiziqlashtirish xatosi sezilmasligi uchun noaniqliklar 10 marta kichik
     (dispersiyalar 100 marta): u(b)/b = 0,5 %. Kutilgan: cov = 0,021/100 = 2,1·10⁻⁴.
     Tolerans (asosi): tanlanma kovariatsiyaning standart xatosi s_e = √[(σ₁²σ₂² + cov²)/M]
       = √[(1,65·10⁻⁴ · 4,05·10⁻⁴ + (2,1·10⁻⁴)²)/2·10⁵] ≈ 7,4·10⁻⁷ → 4·s_e ≈ 3,0·10⁻⁶ (nisbiy ≈ 1,4 %).
     Generator testning o'zida (mulberry32 + Box–Muller) — dvigatel MCM idan mustaqil; urug' qat'iy. */
  const f = { a: 1, b: 2, va: 4e-4, vb: 1e-4, cab: -6e-5, xRef: 0 }, uy = 0.01, M = 2e5;
  let s = 20261208;
  const rnd = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  // Cholesky: a = 1 + l11·z1;  b = 2 + l21·z1 + l22·z2
  const l11 = Math.sqrt(f.va), l21 = f.cab / l11, l22 = Math.sqrt(f.vb - l21 * l21);
  let s1 = 0, s2 = 0, s11 = 0, s22 = 0, s12 = 0;
  for (let i = 0; i < M; i++) {
    const z1 = gauss(), z2 = gauss();
    const a = f.a + l11 * z1, b = f.b + l21 * z1 + l22 * z2;
    const x1 = (5 + uy * gauss() - a) / b, x2 = (9 + uy * gauss() - a) / b;
    s1 += x1; s2 += x2; s11 += x1 * x1; s22 += x2 * x2; s12 += x1 * x2;
  }
  const m1 = s1 / M, m2 = s2 / M, v1 = (s11 - M * m1 * m1) / (M - 1), v2 = (s22 - M * m2 * m2) / (M - 1), cov = (s12 - M * m1 * m2) / (M - 1);
  const c = E.x0Covariance(link(5, 1.65e-4, f), link(9, 4.05e-4, f));
  assert.ok(Math.abs(c.cov - 2.1e-4) < 1e-17);
  assert.ok(Math.abs(cov - c.cov) < 3.0e-6, `MC cov = ${cov}, formula = ${c.cov}`);
  // dispersiyalar ham (formulaning kirishlari to'g'ri ekanini ko'rsatadi): 4·s_e(v) = 4·v·√(2/M) ≈ 1,3 %
  assert.ok(Math.abs(v1 - 1.65e-4) / 1.65e-4 < 0.013 && Math.abs(v2 - 4.05e-4) / 4.05e-4 < 0.013, `${v1}, ${v2}`);
  assert.ok(Math.abs(cov / Math.sqrt(v1 * v2) - c.r) < 0.01);
});

test('x0Covariance: dvigatelning o\'z teskari baholashi bilan izchil — bir xil y₀ va u(y₀) = 0 da cov = u²(x₀) (QUAM A5 egri chizig\'i)', () => {
  // u(y₀) = 0 bo'lsa x₀ ning butun noaniqligi (a, b) dan → ikki "nusxa" to'liq korrelyatsiyalangan: cov = u², r = 1
  const r = E.evaluate({ ...A5.modelSpec, evaluation: { mode: 'inverse', y0: 0.0712, uy0: 0 } });
  const l = E.x0Link(r);
  assert.ok(!l.error && l.uy0 === 0);
  const c = E.x0Covariance(l, l);
  assert.ok(Math.abs(c.cov - l.u * l.u) / (l.u * l.u) < 1e-12, `${c.cov} vs ${l.u * l.u}`);
  assert.ok(Math.abs(c.r - 1) < 1e-12);
});

/* GUM hisobi: ikki kirish bitta egri chiziqdan (A5; y₀ = 0,0712 va 0,1500) */
function gumLinked(o = {}) {
  const snap = (y0, id) => { const r = REG(y0), l = E.x0Link(r); return { seriesId: 's1', revision: o.rev && id === 2 ? o.rev : 1, id: 'c1', docHash: 'h', mode: 'inverse', ...l }; };
  const g1 = snap(0.0712, 1), g2 = snap(0.15, 2);
  const src = (p, g) => ({ name: 'Reg ' + p, param: p, halfWidth: g.u, distribution: 'normal', k: 1, nu: g.nu, regression: g });
  const st = { params: ['C1', 'C2'], n: 1, directions: [], measurements: { C1: o.obs1 || [String(g1.x0)], C2: [String(g2.x0)] }, model: { formula: 'D = C2 - C1', unit: 'mg/L' },
    settings: { paired: false, P: 0.9545 }, covB: {}, typeB: [src('C1', g1), src('C2', g2), ...(o.extra || [])] };
  if (o.cov) st.covB[E.pairKey ? E.pairKey('C1', 'C2') : 'C1|C2'] = E.x0Covariance(g1, g2).cov;
  return { st, g1, g2 };
}
const codes = r => r.findings.map(f => f.code);

test('uzatish bit darajasida: GUM kirishi x = x₀ va u = u(x₀) (QUAM A5) — String(x₀) orqali ham aynan; byudjet qatorida `regression` nusxasi', () => {
  const { st, g1, g2 } = gumLinked();
  const r = E.evaluate(st);
  assert.ok(!r.error, r.error);
  const ev = REG(0.0712).evaluation;
  assert.ok(Object.is(r.inputs[0].mean, ev.x0) && Object.is(r.inputs[0].uB, ev.u), `${r.inputs[0].mean} / ${r.inputs[0].uB}`);
  assert.ok(Object.is(r.inputs[1].mean, g2.x0) && Object.is(r.inputs[1].uB, g2.u));
  const row = r.budget.find(b => b.regression);
  assert.ok(Object.is(row.u, ev.u), 'byudjetdagi u(xᵢ) = u(x₀) aynan');
  assert.equal(row.nu, ev.nu);
  assert.deepEqual([row.regression.seriesId, row.regression.revision, row.regression.y0], ['s1', 1, g1.y0]);
});

test('RG2: bitta egri chiziqdan ikki x₀, korrelyatsiya kiritilmagan → regression_shared_curve (warning, taklif r bilan); kiritilgan → regression_corr_unverified (info) va r = x0Covariance', () => {
  const { st, g1, g2 } = gumLinked();
  const r = E.evaluate(st);
  const [w] = r.findings.filter(f => f.rule === 'RG2');
  const c = E.x0Covariance(g1, g2);
  assert.deepEqual([w.code, w.severity, w.mode], ['regression_shared_curve', 'warning', 'GUM']);
  assert.match(w.ref, /project-rule/);
  assert.match(w.ref, /unverified/);
  assert.ok(String(w.value).includes(c.r.toFixed(4)), w.value);
  assert.equal(E.reportStatus(r.findings, {}).official, true, 'warning — hisobot rasmiyligicha qoladi');
  // tasdiqlangan: kovariatsiya covB da → LPU dagi r aynan shu; ogohlantirish o'rniga info
  const y = E.evaluate(gumLinked({ cov: true }).st);
  assert.deepEqual(y.findings.filter(f => f.rule === 'RG2').map(f => [f.code, f.severity]), [['regression_corr_unverified', 'info']]);
  assert.ok(Math.abs(y.pairs[0].r - c.r) < 1e-12, `${y.pairs[0].r} vs ${c.r}`);
  // D = C2 − C1: musbat korrelyatsiya u_c ni kamaytiradi — u_c² = u₁² + u₂² − 2·cov (qo'lda)
  assert.ok(Math.abs(y.uc ** 2 - (g1.u ** 2 + g2.u ** 2 - 2 * c.cov)) < 1e-15);
  assert.ok(Math.abs(r.uc ** 2 - (g1.u ** 2 + g2.u ** 2)) < 1e-15, 'tasdiqlanmagan — kovariatsiya qo\'shilmaydi');
  // salbiy: boshqa versiya (revision) — umumiy egri chiziq emas; bitta bog'langan kirish — yo'q
  assert.deepEqual(E.evaluate(gumLinked({ rev: 2 }).st).findings.filter(f => f.rule === 'RG2'), []);
  const one = gumLinked().st; delete one.typeB[1].regression;
  assert.deepEqual(E.evaluate(one).findings.filter(f => f.rule === 'RG2'), []);
});

test('RG1: regressiyadan olingan kirishda A tur kuzatuvlari yoki takrorlanuvchanlik manbasi ham bor → regression_double_count (warning); hissa avtomatik olib tashlanmaydi', () => {
  assert.ok(!codes(E.evaluate(gumLinked().st)).includes('regression_double_count'), 'salbiy: bitta qiymat, boshqa manba yo\'q');
  // (1) A tur kuzatuvlari (n > 1)
  const a = gumLinked({ obs1: ['0.25', '0.26', '0.27'] });
  const ra = E.evaluate(a.st);
  const [fa] = ra.findings.filter(f => f.code === 'regression_double_count');
  assert.deepEqual([fa.rule, fa.severity, fa.param], ['RG1', 'warning', 'C1']);
  assert.match(fa.ref, /project-rule/);
  assert.ok(ra.inputs[0].uA > 0 && ra.inputs[0].u > a.g1.u, 'A tur hissasi hisobda qoladi');
  // (2) takrorlanuvchanlik deb nomlangan boshqa B tur manbasi
  const rep = { name: 'Takrorlanuvchanlik', param: 'C1', halfWidth: 0.001, distribution: 'normal', k: 1 };
  const rb = E.evaluate(gumLinked({ extra: [rep] }).st);
  assert.ok(codes(rb).includes('regression_double_count'));
  assert.ok(rb.budget.some(b => b.name === 'Takrorlanuvchanlik'), 'manba byudjetda qoladi');
  for (const name of ['Повторяемость', 'Repeatability']) assert.ok(codes(E.evaluate(gumLinked({ extra: [{ ...rep, name }] }).st)).includes('regression_double_count'), name);
  // salbiy: boshqa turdagi manba (masalan, etalon sertifikati) — yo'q; boshqa kirishdagi takrorlanuvchanlik — yo'q
  assert.ok(!codes(E.evaluate(gumLinked({ extra: [{ ...rep, name: 'Etalon sertifikati' }] }).st)).includes('regression_double_count'));
  const other = gumLinked({ extra: [{ ...rep, param: 'C2' }] }).st; delete other.typeB[1].regression;
  assert.ok(!codes(E.evaluate(other)).includes('regression_double_count'));
});

test('yangi topilmalar matni uch tilda (w_ / why_ / fix_) va docs/LINTER_RULES.md da', () => {
  const dict = fs.readFileSync(path.join(__dirname, '..', '..', 'src/js/i18n-linter.js'), 'utf8');
  const doc = fs.readFileSync(path.join(__dirname, '..', '..', 'docs/LINTER_RULES.md'), 'utf8');
  for (const code of ['regression_double_count', 'regression_shared_curve', 'regression_corr_unverified']) {
    for (const p of ['w_', 'why_', 'fix_']) assert.equal((dict.match(new RegExp('\\b' + p + code + '\\b', 'g')) || []).length, 3, p + code);
    assert.ok(doc.includes(code), 'LINTER_RULES.md: ' + code);
  }
  assert.ok(E.LINTER_RULES ? E.LINTER_RULES.some(r => r.id === 'RG1') && E.LINTER_RULES.some(r => r.id === 'RG2') : true);
});
