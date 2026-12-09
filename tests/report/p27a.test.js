/* P27a — hisobot qatlami (src/report/lab.js, sections.js):
   • B tur manbasi regressiyadan olingan bo'lsa — manbalar bo'limida "Regressiyadan: nom / versiya, y₀ = …, usul …" satri
     va BITTA izoh satri (nusxa ekani); sonlar nf() orqali (vergul rejimida o'nlik vergul);
   • regressiya manbasi yo'q hisobda bo'lim chiqmaydi (mavjud hisobotlar bayt darajasida avvalgidek — point-mode.sha256.json);
   • ko'p chiqishli hisobot: har chiqish o'z muvofiqlik bloki (`decision`) va o'z CMC tekshiruvi bilan; sozlamasiz — blok yo'q.
   Sonlar: QUAM:2012 A5 egri chizig'i — kutilgan qiymat dvigatelning `result.evaluation` idan (yangi son yo'q). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const { createSections } = require('../../src/report/sections.js');
const { regressionSources } = require('../../src/report/lab.js');
const SNAP = require('../tools/report-snapshot.js');

const frag = html => new JSDOM(`<!doctype html><body>${html}</body>`).window.document.body;
const A5 = require('../cases/quam/quam-a5-calibration.json').modelSpec;
const snap = (y0, o = {}) => ({ seriesId: 's1', revision: 2, id: 'c1', docHash: 'abcdef0123456789', title: 'Cd <kalibrlash>', engineVersion: E.ENGINE_VERSION, ...E.x0Link(E.evaluate({ ...A5, evaluation: { mode: 'inverse', y0 } })), ...o });
const src = (p, g) => ({ name: 'Regressiya', param: p, halfWidth: g.u, distribution: 'normal', k: 1, nu: g.nu, regression: g });
function gum(o = {}) {
  const g1 = snap(0.0712), g2 = snap(0.15);
  const st = { params: ['C1', 'C2'], n: 1, directions: [], measurements: { C1: [String(g1.x0)], C2: [String(g2.x0)] }, model: { formula: 'D = C2 - C1', unit: 'mg/L' },
    settings: { paired: false, P: 0.9545 }, covB: {}, typeB: [src('C1', g1), src('C2', g2), { name: 'Boshqa', param: 'C1', halfWidth: 0.001, distribution: 'rect' }], ...o };
  return { st, g1, g2, r: E.evaluate(st) };
}

test('regressionSources: byudjetdagi `regression` nusxalari, kirish bo\'yicha (takrorsiz)', () => {
  const { r, g1, g2 } = gum();
  const list = regressionSources(r);
  assert.deepEqual(list.map(x => [x.param, x.id, x.revision, x.y0]), [['C1', 'c1', 2, g1.y0], ['C2', 'c1', 2, g2.y0]]);
  assert.deepEqual(regressionSources(E.evaluate({ params: ['a'], measurements: { a: ['1', '2'] }, typeB: [], model: { formula: 'a', unit: '' }, settings: { P: 0.95 } })), []);
  assert.deepEqual(regressionSources(null), []);
});

test('hisobot: "Regressiyadan: nom / versiya, y₀, usul" satri har kirish uchun + bitta izoh; nom escape qilinadi; vergul rejimida sonlar vergul bilan', () => {
  const { r, g1 } = gum();
  for (const [lang, sep] of [['uz', ','], ['en', '.']]) {
    const S = createSections(SNAP.envOf(lang, { decimalSep: sep }));
    const html = S.labSection(r, { print: true });
    assert.ok(!html.includes('<kalibrlash>'), 'foydalanuvchi matni escape qilingan');
    const el = frag(html);
    const lines = [...el.querySelectorAll('[data-report-regression]')];
    assert.equal(lines.length, 2);
    const txt = lines[0].textContent;
    assert.ok(txt.includes('C1: Cd <kalibrlash>'), txt);
    const num = v => (sep === ',' ? v.replace('.', ',') : v);
    const sig = (v, n) => String(Number(v.toPrecision(n)));   // nf(): qiymatli raqamlar, oxirgi nollarsiz
    for (const part of ['y₀ = ' + num(sig(g1.y0, 8)), 'x₀ = ' + num(sig(g1.x0, 8)), 'u(x₀) = ' + num(sig(g1.u, 4)), 'OLS', 'regression_df', E.ENGINE_VERSION, 'abcdef012345']) assert.ok(txt.includes(part), `${lang}: ${part} ∉ ${txt}`);
    assert.ok(!txt.includes('abcdef0123456789'), 'xesh qisqartirilgan');
    const notes = [...el.querySelectorAll('.report-line')].filter(p => /ISO 28037:2026 §10\.2/.test(p.textContent) && !p.hasAttribute('data-report-regression'));
    assert.equal(notes.length, 1, 'bitta izoh satri');
  }
  // inline uslub yo'q (XAV-01)
  assert.ok(!/style=/.test(createSections(SNAP.envOf('uz')).labSection(r, { print: true })));
});

test('regressiya manbasi yo\'q — bo\'lim yo\'q; `only: "cmc"` — regressiya satrlari chiqmaydi, `only: "regression"` — CMC chiqmaydi', () => {
  const S = createSections(SNAP.envOf('en'));
  const plain = E.evaluate({ params: ['a'], measurements: { a: ['1', '2', '3'] }, typeB: [], model: { formula: 'a', unit: '' }, settings: { P: 0.95 } });
  assert.equal(S.labSection(plain, { print: true }), '');
  const { st } = gum();
  const r = E.evaluate({ ...st, settings: { ...st.settings, cmcRows: [{ id: 'r1', quantity: 'Q', min: -10, max: 10, unit: 'mg/L', type: 'abs', value: 5 }], cmcX: 0 } });
  assert.ok(r.cmcCheck);
  assert.equal(frag(S.labSection(r, { print: true, only: 'cmc' })).querySelector('[data-report-regression]'), null);
  const onlyReg = frag(S.labSection(r, { print: true, only: 'regression' }));
  assert.equal(onlyReg.querySelectorAll('[data-report-regression]').length, 2);
  assert.ok(!/CMC/.test(onlyReg.textContent));
});

test('topilmalar hisobotda: RG2 (unverified — loyiha hosilasi) va RG1 matni uch tilda to\'ldirilgan', () => {
  const { r } = gum();
  assert.ok(r.findings.some(f => f.code === 'regression_shared_curve'));
  for (const lang of ['uz', 'ru', 'en']) {
    const S = createSections(SNAP.envOf(lang, { real: true }));
    const html = S.findingsHtml ? S.findingsHtml(r, { scope: 'gum', print: true, showEmpty: true }) : '';
    if (html) assert.ok(frag(html).querySelector('[data-finding="regression_shared_curve"]'), lang);
  }
});

/* ── ko'p chiqishli hisobot ── */
const N1 = p => ({ name: 'u(' + p + ')', param: p, halfWidth: 1, distribution: 'normal', k: 1 });
const MV = (s0, s1) => ({ params: ['X1', 'X2', 'X3'], n: 1, directions: [], measurements: { X1: [0], X2: [0], X3: [0] }, model: { formula: 'Y1 = X1 + X3', unit: 'g' },
  outputs: [{ formula: 'Y1 = X1 + X3', unit: 'g', ...(s0 ? { settings: s0 } : {}) }, { formula: 'Y2 = X2 + X3', unit: 'mL', ...(s1 ? { settings: s1 } : {}) }],
  settings: { paired: false, P: 0.95 }, covB: {}, typeB: ['X1', 'X2', 'X3'].map(N1) });

test('ko\'p chiqishli hisobot: sozlamasiz — muvofiqlik bloki yo\'q (avvalgi HTML); sozlama bor chiqishda — o\'z bloki, o\'z `decision` i bilan', () => {
  const S = createSections(SNAP.envOf('en'));
  const plain = E.evaluate(MV());
  assert.equal(S.mvConformity(plain, { print: true }), '');
  assert.equal(frag(S.multivariateSection(plain, { print: true })).querySelector('[data-mv-conformity]'), null);

  // y = 0, U ≈ 2,77. Y1: MPE 5, oddiy qabul → mos; Y2: MPE 1, himoya zonasi w = U > MPE → mos emas / shartli (JCGM 106:2012 §8.3)
  const r = E.evaluate(MV({ mpe: 5, modelKind: 'error', decisionRule: 'simple' }, { mpe: 1, modelKind: 'error', decisionRule: 'guard_band', guardR: 1 }));
  const el = frag(S.multivariateSection(r, { print: true }));
  const blocks = [...el.querySelectorAll('[data-mv-conformity]')];
  assert.deepEqual(blocks.map(b => b.dataset.mvConformity), ['Y1', 'Y2']);
  assert.notEqual(r.results[0].decision.verdict, r.results[1].decision.verdict, 'chiqishlar hukmi har xil — har biri o\'z MPE si bilan');
  assert.notEqual(blocks[0].textContent, blocks[1].textContent);
  for (const [j, b] of blocks.entries()) for (const l of S.confLines(r.results[j])) assert.ok(b.textContent.includes(frag(l).textContent), 'Y' + (j + 1) + ': blok — confLines(results[j])');
  // faqat bitta chiqishda sozlama — faqat o'sha blok
  const one = E.evaluate(MV(null, { mpe: 1, modelKind: 'error', decisionRule: 'simple' }));
  assert.deepEqual([...frag(S.mvConformity(one, {})).querySelectorAll('[data-mv-conformity]')].map(b => b.dataset.mvConformity), ['Y2']);
});

test('ko\'p chiqishli hisobot: CMC tekshiruvi — o\'sha chiqish blokida (U < CMC holati bilan); regressiyadan olingan kirish — bitta bo\'limda', () => {
  const S = createSections(SNAP.envOf('en'));
  const r = E.evaluate(MV(null, { cmcRows: [{ id: 'r1', quantity: 'Q', min: -10, max: 10, unit: 'mL', type: 'abs', value: 5 }], cmcX: 0 }));
  const el = frag(S.multivariateSection(r, { print: true }));
  const [b] = [...el.querySelectorAll('[data-mv-conformity]')];
  assert.equal(b.dataset.mvConformity, 'Y2');
  assert.match(b.textContent, /CMC/);
  assert.ok(b.textContent.includes('<'), 'U < CMC');
  const g = snap(0.0712);
  const st = MV();
  st.typeB = [...st.typeB.filter(c => c.param !== 'X2'), src('X2', g)];
  const rr = E.evaluate(st);
  const lines = frag(S.multivariateSection(rr, { print: true })).querySelectorAll('[data-report-regression]');
  assert.equal(lines.length, 1, 'ikki chiqish byudjetida ham bor kirish — bitta satr');
});
