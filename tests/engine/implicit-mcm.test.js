/* P27b — oshkor bo'lmagan model h(Y, X) = 0 uchun Monte-Karlo (src/engine/montecarlo.js, multivariate/montecarlo.js,
   multivariate/implicit.js::implicitTrial). Har sinovda kirishlar mavjud generatorlar bilan olinadi va tenglama LPU dagi
   yechuvchi bilan yechiladi (boshlang'ich nuqta — LPU bahosi y; egasi qarori Q-27e).

   MANBA: JCGM 101:2008 §5.1, §7 (MCM bosqichlari) va JCGM 102:2011 §7.4 (model qiymatlarini hisoblash) — oshkormas model uchun
   ALOHIDA band va MCM son qiymatlari manbada YO'Q (JCGM 102 §9.5 faqat GUF / LPU natijalarini beradi). Shuning uchun:
     1) asosiy tekshiruv — EKVIVALENTLIK: bir xil model oshkor va oshkormas yozilganda, bir xil urug' va M da natijalar
        Nyuton toleransi (IMPLICIT_DEFAULTS.tol = 10⁻¹²) darajasida bir xil — kutilgan qiymat manbadan emas, dasturning
        verified oshkor yo'lidan (JCGM 101 §9.2–9.5, JCGM 102 §9.2–9.4 bilan tekshirilgan);
     2) §9.5.2 / §9.5.3 — MCM ↔ LPU solishtiruvi: "(unverified — manba MCM qiymati yo'q)"; toleranslar statistik (5 standart
        xato), "o'tsin" deb tanlanmagan — sababi har testda.
   Kirish qiymatlari (1–3-testlar) — o'quv namunasi, manbadan emas. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../src/engine/index.js');
const J = require('../../src/io/calc-json.js');
const single = require('../cases/jcgm102/jcgm102-9-5-2-single.json');
const several = require('../cases/jcgm102/jcgm102-9-5-3-several.json');

const clone = o => JSON.parse(JSON.stringify(o));
const rel = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-300), `${msg || ''} ${a} ≠ ${b} (rel ${tol})`);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} ≠ ${b} (±${tol})`);
const NEWTON = 1e-10;   // IMPLICIT_DEFAULTS.tol = 1e-12 (nisbiy qadam) + yig'indi / kvantil yaxlitlash zaxirasi; yangi chegara emas — test toleransi
const BASE = () => ({ params: ['a', 'b', 'c'], n: 1, measurements: { a: [10], b: [2], c: [4] }, directions: [], covB: {},
  settings: { paired: false, P: 0.95 },
  typeB: [
    { name: 'u(a)', param: 'a', halfWidth: 0.05, distribution: 'normal', k: 1 },
    { name: 'u(b)', param: 'b', halfWidth: 0.03, distribution: 'rect' },
    { name: 'u(c)', param: 'c', halfWidth: 0.04, distribution: 'tri' },
  ] });
const explicit = (formula, unit) => ({ format: 'calc-state/v2', state: { ...BASE(), model: { formula, unit: unit || '' } } });
const implicit = (unknowns, equations) => ({ format: 'calc-state/v2', state: { ...BASE(), model: { formula: '', unit: '' }, implicit: { unknowns, equations } } });
const OPTS = { mode: 'fixed', M: 20000, validation: false };
const scalarEq = (ex, im, tol) => {
  assert.ok(!ex.error, ex.error); assert.ok(!im.error, im.error);
  assert.deepEqual([im.M, im.blocks, im.rng, im.seed], [ex.M, ex.blocks, ex.rng, ex.seed]);
  for (const k of ['mean', 'u', 'low', 'high', 'symLow', 'symHigh']) rel(im[k], ex[k], tol, k);
};

test('ekvivalentlik (chiziqli, bitta noma\'lum): Y = a + 2·b − c ≡ Y − a − 2·b + c = 0 — bir xil urug\' va M da o\'rtacha, u, interval Nyuton toleransida bir xil', () => {
  const ex = E.monteCarlo(explicit('Y = a + 2*b - c'), OPTS);
  const im = E.monteCarlo(implicit([{ name: 'Y', start: 1 }], ['Y - a - 2*b + c']), OPTS);
  scalarEq(ex, im, NEWTON);
  assert.deepEqual([im.implicit.unknowns, im.implicit.start, im.implicit.failed], [['Y'], 'lpu-estimate', 0]);
  assert.ok(im.implicit.iterationsMax <= 3 && im.implicit.iterationsMean >= 1, JSON.stringify(im.implicit));
  assert.equal(ex.implicit, undefined, 'oshkor model natijasida `implicit` maydoni yo\'q (avvalgidek)');
  // boshlang'ich nuqta spetsifikatsiyadagi y⁽⁰⁾ ga bog'liq emas — har sinov LPU bahosidan boshlanadi (Q-27e)
  const im2 = E.monteCarlo(implicit([{ name: 'Y', start: 500 }], ['Y - a - 2*b + c']), OPTS);
  rel(im2.mean, im.mean, 1e-13); rel(im2.u, im.u, 1e-12);
});

test('ekvivalentlik (nochiziqli, bitta noma\'lum): Y = a·b / c ≡ Y·c − a·b = 0 va Y = sqrt(a·b) ≡ Y² − a·b = 0 — adaptiv rejimda ham bir xil M va natija', () => {
  scalarEq(E.monteCarlo(explicit('Y = a*b/c'), OPTS), E.monteCarlo(implicit([{ name: 'Y', start: 1 }], ['Y*c - a*b']), OPTS), NEWTON);
  scalarEq(E.monteCarlo(explicit('Y = sqrt(a*b)'), OPTS), E.monteCarlo(implicit([{ name: 'Y', start: 3 }], ['Y^2 = a*b']), OPTS), NEWTON);
  // adaptiv (§7.9.4) + GUM tekshiruvi (§8, δ/5): to'xtash nuqtasi ham bir xil → M, bloklar soni, xulosa bir xil
  const a = { mode: 'adaptive', nDig: 1, maxM: 200000 };
  const ex = E.monteCarlo(explicit('Y = a*b/c'), a), im = E.monteCarlo(implicit([{ name: 'Y', start: 1 }], ['Y*c - a*b']), a);
  scalarEq(ex, im, NEWTON);
  assert.deepEqual([im.adaptive.converged, im.validated, im.nDigAchieved], [ex.adaptive.converged, ex.validated, ex.nDigAchieved]);
  rel(im.gumUc, ex.gumUc, 1e-9, 'LPU u_c');
});

test('ekvivalentlik (vektor, ikki noma\'lum — bog\'langan tenglamalar): Y1 = a + b, Y2 = a·b/c ≡ { Y1 + Y2 − a − b − a·b/c = 0; Y1 − Y2 − a − b + a·b/c = 0 }', () => {
  const exSpec = explicit('Y1 = a + b');
  exSpec.state.outputs = [{ formula: 'Y1 = a + b', unit: '' }, { formula: 'Y2 = a*b/c', unit: '' }];
  const imSpec = implicit([{ name: 'Y1', start: 1 }, { name: 'Y2', start: 1 }], ['Y1 + Y2 - a - b - a*b/c', 'Y1 - Y2 - a - b + a*b/c']);
  const ex = E.monteCarlo(exSpec, OPTS), im = E.monteCarlo(imSpec, OPTS);
  assert.ok(!ex.error, ex.error); assert.ok(!im.error, im.error);
  assert.deepEqual([im.multivariate, im.m, im.M, im.symbols], [true, 2, ex.M, ['Y1', 'Y2']]);
  for (let j = 0; j < 2; j++) {
    rel(im.y[j], ex.y[j], NEWTON, 'y' + j); rel(im.u[j], ex.u[j], NEWTON, 'u' + j);
    for (let k = 0; k < 2; k++) rel(im.covariance[j][k], ex.covariance[j][k], 1e-8, `cov ${j}${k}`);
    for (const side of [0, 1]) rel(im.intervals[j][side], ex.intervals[j][side], NEWTON, 'interval ' + side + j);
  }
  rel(im.coverageRegion.ellipsoid.kp, ex.coverageRegion.ellipsoid.kp, 1e-8, 'k_p');
  assert.deepEqual([im.implicit.unknowns, im.implicit.failed], [['Y1', 'Y2'], 0]);
  assert.equal(ex.implicit, undefined);
});

test('JCGM 102:2011 §9.5.2 (bitta noma\'lum θ): MCM ↔ LPU (§9.5.2: θ̂ = 20,023 2 °C, u = 0,004 5 °C) va oshkor ildiz ko\'rinishi bilan tenglik — (unverified — manba MCM qiymati yo\'q)', () => {
  const M = 200000;
  const im = E.monteCarlo(single.modelSpec, { mode: 'fixed', M, validation: false });
  assert.ok(!im.error, im.error);
  assert.equal(im.implicit.failed, 0);
  assert.ok(im.implicit.iterationsMax <= 5, 'boshlang\'ich nuqta LPU bahosi — bir necha iteratsiya');
  // LPU bilan: o'rtachaning standart xatosi u/√M, u ning standart xatosi ≈ u/√(2M) (normalga yaqin chiqish) — 5 standart xato
  const lpu = E.evaluate(single.modelSpec);
  near(im.mean, lpu.y, 5 * lpu.uc / Math.sqrt(M), 'o\'rtacha');
  near(im.u, lpu.uc, 5 * lpu.uc / Math.sqrt(2 * M), 'u');
  near(im.mean, 20.0232, 0.00005 + 5 * 0.0045 / Math.sqrt(M));   // manbadagi GUF qiymati (4 o'nlik xona)
  // §9.5.2 Note: oshkor ko'rinish (kvadrat tenglama ildizi) — bir xil urug' va M da bir xil natija
  const s = clone(single.modelSpec); delete s.state.implicit;
  s.state.model = { formula: 'θ = (-A + sqrt(A^2 - 4*B*(1 - r*RS/R0))) / (2*B)', unit: '°C' };
  const ex = E.monteCarlo(s, { mode: 'fixed', M, validation: false });
  // ildiz formulasida ayirishdagi yo'qotish (A² − 4B(…)) bor — oshkor ko'rinishning o'zi ≈ 10⁻⁹ nisbiy aniqlikda (LPU testida ham 10⁻¹⁰…10⁻⁸)
  rel(im.mean, ex.mean, 1e-9, 'mean'); rel(im.u, ex.u, 1e-6, 'u'); rel(im.low, ex.low, 1e-9, 'low'); rel(im.high, ex.high, 1e-9, 'high');
});

test('JCGM 102:2011 §9.5.3 (o\'nta noma\'lum): vektor MCM — har θ_j va u(θ_j) LPU bilan 5 standart xato ichida; r(θ6, θ10) ≈ 0,918 — (unverified — manba MCM qiymati yo\'q)', () => {
  const M = 20000;
  const im = E.monteCarlo(several.modelSpec, { mode: 'fixed', M, validation: false });
  assert.ok(!im.error, im.error);
  assert.deepEqual([im.multivariate, im.m, im.M, im.implicit.failed, im.implicit.unknowns.length], [true, 10, M, 0, 10]);
  const lpu = E.evaluate(several.modelSpec);
  for (let j = 0; j < 10; j++) {
    const u = lpu.results[j].uc;
    near(im.y[j], lpu.y[j], 5 * u / Math.sqrt(M), 'θ' + (j + 1));
    near(im.u[j], u, 5 * u / Math.sqrt(2 * M), 'u(θ' + (j + 1) + ')');
  }
  // Table 16: r(θ6, θ10) = 0,918 (LPU); MCM bahosining standart xatosi ≈ (1 − r²)/√M
  near(im.correlation[5][9], lpu.correlation[5][9], 5 * (1 - 0.918 ** 2) / Math.sqrt(M), 'r(θ6, θ10)');
});

test('yaqinlashmagan sinovlar (Q-27d (a)): natija BERILMAYDI — implicit_mc_nonconvergence { failed, M }; son — mustaqil sanoq bilan AYNAN bir xil; jimgina tashlab yuborilmaydi', () => {
  // Y² = a, a ~ N(1; 0,5²): a < 0 bo'lgan sinovlarda haqiqiy ildiz yo'q (≈ 2,3 %) → Nyuton yaqinlashmaydi.
  const st = () => ({ params: ['a'], n: 1, measurements: { a: [1] }, directions: [], covB: {}, settings: { paired: false, P: 0.95 },
    typeB: [{ name: 'u(a)', param: 'a', halfWidth: 0.5, distribution: 'normal', k: 1 }] });
  const M = 20000;
  const bad = E.monteCarlo({ format: 'calc-state/v2', state: { ...st(), model: { formula: '', unit: '' }, implicit: { unknowns: [{ name: 'Y', start: 1 }], equations: ['Y^2 - a'] } } }, { mode: 'fixed', M, validation: false });
  assert.equal(bad.error, 'implicit_mc_nonconvergence');
  assert.equal(bad.mode, 'MC');
  // bajaruvchi chekli bo'lmagan qiymat chiqqan BLOK oxirida to'xtaydi (mavjud mexanizm) — M: shu paytgacha bajarilgan sinovlar soni
  assert.equal(bad.M, 10000);
  assert.equal(bad.mean, undefined, 'natija maydonlari yo\'q');
  assert.equal(bad.interval, undefined);
  // mustaqil sanoq: o'sha urug' va M da oshkor model Y = (1 − sign(a)) / 2 — o'rtacha·M = a < 0 bo'lgan sinovlar soni
  const ind = E.monteCarlo({ format: 'calc-state/v2', state: { ...st(), model: { formula: 'Y = (1 - a/abs(a))/2', unit: '' } } }, { mode: 'fixed', M: bad.M, validation: false });
  assert.ok(!ind.error, ind.error);
  const negatives = Math.round(ind.mean * bad.M);
  assert.ok(negatives > 150 && negatives < 300, 'kutilgan ulush Φ(−2) ≈ 2,28 % → ≈ 228: ' + negatives);
  assert.equal(bad.failed, negatives);
  assert.equal(bad.detail, `${negatives} / ${bad.M}`);
  assert.equal(bad.cause, 'implicit_no_convergence:50');   // birinchi muvaffaqiyatsiz sinov sababi: maxIter = 50 dan keyin yaqinlashmadi
  // adaptiv rejimda ham natija yo'q
  const ad = E.monteCarlo({ format: 'calc-state/v2', state: { ...st(), model: { formula: '', unit: '' }, implicit: { unknowns: [{ name: 'Y', start: 1 }], equations: ['Y^2 - a'] } } }, { nDig: 1, maxM: 50000 });
  assert.equal(ad.error, 'implicit_mc_nonconvergence');
  assert.ok(ad.failed > 0 && ad.M >= 10000 && ad.M <= 50000);
  // vektor (ikki noma'lum): xuddi shu qoida
  const vec = E.monteCarlo({ format: 'calc-state/v2', state: { ...st(), model: { formula: '', unit: '' },
    implicit: { unknowns: [{ name: 'Y1', start: 1 }, { name: 'Y2', start: 2 }], equations: ['Y1^2 - a', 'Y2 - Y1 - 1'] } } }, { mode: 'fixed', M, validation: false });
  assert.deepEqual([vec.error, vec.failed, vec.M], ['implicit_mc_nonconvergence', negatives, bad.M]);
  // bitta ham muvaffaqiyatsiz sinov bo'lmasa — natija bor (a ~ N(1; 0,05²))
  const okSt = st(); okSt.typeB[0].halfWidth = 0.05;
  const ok = E.monteCarlo({ format: 'calc-state/v2', state: { ...okSt, model: { formula: '', unit: '' }, implicit: { unknowns: [{ name: 'Y', start: 1 }], equations: ['Y^2 - a'] } } }, { mode: 'fixed', M, validation: false });
  assert.ok(!ok.error, ok.error);
  assert.equal(ok.implicit.failed, 0);
});

test('bloklab bajarish (Worker yo\'li — createMonteCarlo.step) natijani o\'zgartirmaydi; LPU xatosi MCM ga o\'tadi; eski generator (xorshift32-legacy) oshkormas modelda yo\'q', () => {
  const one = implicit([{ name: 'Y', start: 1 }], ['Y*c - a*b']);
  const whole = E.monteCarlo(one, { mode: 'fixed', M: 25000, validation: false });
  const job = E.createMonteCarlo(one, { mode: 'fixed', M: 25000, validation: false });
  while (!job.step(1).done);
  assert.deepEqual(job.result(), whole);
  assert.equal(whole.blocks, 3);
  const two = implicit([{ name: 'Y1', start: 1 }, { name: 'Y2', start: 1 }], ['Y1 + Y2 - a - b - a*b/c', 'Y1 - Y2 - a - b + a*b/c']);
  const w2 = E.monteCarlo(two, OPTS), j2 = E.createMonteCarlo(two, OPTS);
  while (!j2.step(1).done);
  assert.deepEqual(j2.result(), w2);
  // LPU yechilmasa (boshlang'ich nuqtadan yaqinlashmaydi) — MCM boshlanmaydi, o'sha xato
  const noRoot = implicit([{ name: 'Y', start: 1 }], ['Y^2 + a']);
  assert.equal(E.evaluate(noRoot).error, 'implicit_no_convergence');
  assert.equal(E.monteCarlo(noRoot, OPTS).error, 'implicit_no_convergence');
  assert.deepEqual([E.monteCarlo(one, { ...OPTS, rng: 'xorshift32-legacy' }).error, E.monteCarlo(one, { ...OPTS, rng: 'xorshift32-legacy' }).detail], ['mc_bad_option', 'rng']);
});

test('uc-calc/1: oshkormas hisob (chiqishga xos sozlamali) — eksport → import → qayta hisob va MCM bit darajasida bir xil; MCM natijasi hujjat xeshiga kirmaydi', async () => {
  const spec = clone(several.modelSpec);
  spec.state.implicit.unknowns[1].settings = { mpe: '0.01', modelKind: 'value', nominal: '5', decisionRule: 'simple', physicalBounds: { lower: 0 } };
  const r = E.evaluate(spec);
  assert.ok(!r.error, r.error);
  const doc = await J.buildCalcDoc({ id: 'calc-p27b', createdAt: '2026-12-09T00:00:00.000Z', input: spec, result: r });
  const parsed = await J.parseCalcDoc(J.serializeCalcDoc(doc));
  assert.ok(!parsed.error, parsed.error);
  const again = E.evaluate(parsed.doc.input);
  assert.deepEqual(again, r);
  const o = { mode: 'fixed', M: 10000, validation: false };
  assert.deepEqual(E.monteCarlo(parsed.doc.input, o), E.monteCarlo(spec, o));
  assert.equal(JSON.stringify(parsed.doc.input.state.implicit.unknowns[1].settings), JSON.stringify(spec.state.implicit.unknowns[1].settings));
});
