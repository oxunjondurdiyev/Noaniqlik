/* P16: noaniqlik tasmasi (src/report/ribbon.js), asosiy natija kartasi, KPI plitkalari, Pareto (src/report/sections.js).
   Hammasi dvigatel natijasidan; yaxlitlash faqat yorliqlarda (egasi qoidalari: 0,0999 → 0,10; −0,125 → −0,13). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const E = require('../../src/engine/index.js');
const { ribbonSvg, RIBBON } = require('../../src/report/ribbon.js');
const { createSections } = require('../../src/report/sections.js');
const { roundResult } = require('../../src/report/rounding.js');
const { escHtml } = require('../../src/ui/escape.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const DICT = (() => {
  const files = ['i18n.js', 'i18n-ext.js', 'i18n-engine.js', 'i18n-templates.js', 'i18n-regression.js', 'i18n-topdown.js', 'i18n-special.js', 'i18n-linter.js', 'i18n-io.js', 'i18n-report.js', 'i18n-p20.js', 'i18n-admin.js', 'i18n-lab.js', 'i18n-pt.js', 'i18n-build.js', 'i18n-shell.js'];
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  return dom.window.eval(files.map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
})();
const env = { t: k => (DICT.uz[k] !== undefined ? DICT.uz[k] : k), esc: escHtml };
const frag = html => new JSDOM('<!doctype html><body><div id="r">' + html + '</div></body>').window.document.getElementById('r');
const caseSpec = id => require(`../cases/excel/${id}.json`).modelSpec;
const LABELS = { title: 'natija', lpu: 'LPU', mcShortest: 'eng qisqa', mcSymmetric: 'simmetrik' };
const nums = s => (s.match(/-?\d+(\.\d+)?/g) || []).map(Number);

test('ribbonSvg: U yoki u_c nol / chekli emas — chizma berilmaydi (o\'ylab topilmaydi)', () => {
  for (const o of [{ y: 1, uc: 0, U: 0 }, { y: 1, uc: 0.1, U: 0 }, { y: NaN, uc: 1, U: 2 }, { y: 1, uc: 1, U: Infinity }]) {
    assert.equal(ribbonSvg({ ...o, esc: escHtml, labels: LABELS }), '');
  }
});

test('ribbonSvg: ±U ramkasi belgilangan joyda; yorliqlar — rounding.js qoidalari bilan (0,0999 → 0,10; −0,125 → −0,13)', () => {
  const doc = frag(ribbonSvg({ y: 1, uc: 0.05, U: 0.0999, esc: escHtml, labels: LABELS }));
  const band = doc.querySelector('.ribbon-band');
  assert.equal(Number(band.getAttribute('x')), RIBBON.X0);
  assert.equal(Number(band.getAttribute('width')), RIBBON.SPAN);
  assert.deepEqual([...doc.querySelectorAll('.ribbon-value')].map(t => t.textContent), ['0.90', '1.00', '1.10']);
  assert.deepEqual([...doc.querySelectorAll('.ribbon-label')].map(t => t.textContent), ['y − U', 'y', 'y + U']);
  const neg = frag(ribbonSvg({ y: -0.125, uc: 0.2, U: 0.4, esc: escHtml, labels: LABELS }));
  const rr = roundResult(-0.125, 0.4);
  assert.equal(neg.querySelectorAll('.ribbon-value')[1].textContent, rr.yround.toFixed(rr.digits));
  assert.equal(neg.querySelectorAll('.ribbon-value')[1].textContent, '-0.13');
  // k chizmadan emas — berilgan U / u_c dan (dvigatel qiymatlari)
  assert.equal(Number(doc.querySelector('svg').getAttribute('data-ribbon-k')), 0.0999 / 0.05);
});

test('ribbonSvg: egri chiziq N(y, u_c) — cho\'qqisi y da, ±u_c dagi balandlik exp(−1/2)', () => {
  const y = 10, uc = 0.5, U = 1;
  const doc = frag(ribbonSvg({ y, uc, U, esc: escHtml, labels: LABELS }));
  const pts = doc.querySelector('.ribbon-curve').getAttribute('d').split(/[ML]/).filter(Boolean).map(p => p.trim().split(' ').map(Number));
  const cx = RIBBON.X0 + RIBBON.SPAN / 2, hgt = RIBBON.BASE - RIBBON.TOP;
  const peak = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  assert.ok(Math.abs(peak[0] - cx) < 1, 'cho\'qqi markazda');
  assert.ok(Math.abs(peak[1] - RIBBON.TOP) < 0.01);
  // x = y + u_c nuqtasi: markazdan (u_c / U)·SPAN/2 o'ngda
  const xs = cx + (uc / U) * RIBBON.SPAN / 2;
  const near = pts.reduce((a, b) => (Math.abs(b[0] - xs) < Math.abs(a[0] - xs) ? b : a));
  const expected = RIBBON.BASE - hgt * Math.exp(-0.5 * Math.pow((near[0] - cx) / (RIBBON.SPAN / 2) * (U / uc), 2));
  assert.ok(Math.abs(near[1] - expected) < 0.02);
  for (const [px] of pts) assert.ok(px >= 0 && px <= RIBBON.W);
});

test('ribbonSvg: MCM natijasi — ikkala interval (eng qisqa, simmetrik) va o\'rtacha; ±U dan keng bo\'lsa o\'q siqiladi, hech narsa chizmadan chiqmaydi', () => {
  const mc = { low: 9.2, high: 12.9, symLow: 9.0, symHigh: 12.5, mean: 10.4 };
  const svg = ribbonSvg({ y: 10, uc: 0.5, U: 1, mc, esc: escHtml, labels: LABELS });
  const doc = frag(svg);
  assert.ok(doc.querySelector('[data-ribbon-interval="mc-shortest"]'));
  assert.ok(doc.querySelector('[data-ribbon-interval="mc-symmetric"]'));
  assert.ok(doc.querySelector('[data-ribbon-mc-mean]'));
  assert.match(doc.querySelector('[data-ribbon-interval="mc-shortest"] text').textContent, /eng qisqa \[9\.2; 12\.9\]/);
  for (const p of doc.querySelectorAll('[data-ribbon-interval] path')) for (const v of nums(p.getAttribute('d').replace(/V[\d.]+/g, '')).filter((_, i) => i % 2 === 0)) assert.ok(v >= 0 && v <= RIBBON.W, 'x = ' + v);
  const band = doc.querySelector('.ribbon-band');
  assert.ok(Number(band.getAttribute('width')) < RIBBON.SPAN, 'o\'q siqilgan');
  // MCM siz — intervallar yo'q
  assert.equal(frag(ribbonSvg({ y: 10, uc: 0.5, U: 1, esc: escHtml, labels: LABELS })).querySelector('[data-ribbon-interval]'), null);
});

test('ribbonSvg: skriptsiz, uslub atributisiz; yorliqlar escape qilinadi', () => {
  const svg = ribbonSvg({ y: 1, uc: 0.1, U: 0.2, esc: escHtml, labels: { ...LABELS, title: '<img src=x onerror=1>', lpu: '"><script>x</script>' } });
  assert.ok(!/<script|onerror=1>|\sstyle=|javascript:/i.test(svg.replace(/&lt;[^&]*&gt;/g, '')));
  assert.ok(svg.includes('&lt;img'));
  assert.match(svg, /role="img"/);
});

test('heroCard / kpiTiles: qiymatlar dvigatel natijasidan (9 etalon nuqtadan biri) — yaxlitlangan y ± U, k, ν_eff, ustun manba', () => {
  const S = createSections({ ...env, acceptances: () => ({}), canAccept: () => false, lab: () => null });
  for (const id of ['excel-density', 'excel-gas-p2', 'excel-term-p3']) {
    const r = E.evaluate(caseSpec(id));
    const rr = roundResult(r.y, r.U, r.roundUp);
    const hero = frag(S.heroCard(r, {}));
    const [yT, uT] = rr.resultText.split(' ± ');
    assert.equal(hero.querySelector('.hero-y').textContent, yT, id);
    assert.equal(hero.querySelector('.hero-pm').textContent, '± ' + uT, id);
    assert.match(hero.querySelector('[data-hero-meta]').textContent, new RegExp('k = ' + r.k.toFixed(2).replace('.', '\\.')));
    assert.match(hero.querySelector('[data-hero-meta]').textContent, new RegExp('ν_eff = ' + (isFinite(r.nuEff) ? Math.floor(r.nuEff) : '∞')));
    if (r.U > 0) assert.ok(hero.querySelector('svg.ribbon'), id); else assert.equal(hero.querySelector('svg.ribbon'), null, id + ': U = 0 da tasma yo\'q');
    assert.ok(!/\sstyle=/.test(hero.innerHTML));
    const tiles = frag(S.kpiTiles(r));
    assert.deepEqual([...tiles.querySelectorAll('[data-kpi]')].map(x => x.dataset.kpi), ['uc', 'nu', 'k', 'U', 'dominant']);
    const dom = S.dominantSource(r);
    const top = r.budget.filter(b => isFinite(b.share)).reduce((a, b) => (Math.abs(b.share) > Math.abs(a.share) ? b : a));
    assert.equal(dom.share, top.share, id);
  }
});

test('byudjet: νᵢ ustuni (kichik ν belgilanadi), ulush chizig\'i SVG (uslub atributisiz); Pareto — |ulush| bo\'yicha, yig\'ma ulush', () => {
  const S = createSections({ ...env, acceptances: () => ({}), canAccept: () => false, lab: () => null });
  const r = E.evaluate(caseSpec('excel-gas-p2'));
  const html = S.renderBudget(r);
  assert.ok(!/\sstyle=/.test(html));
  const doc = frag(html);
  const rows = [...doc.querySelectorAll('tbody tr')].filter(tr => !tr.classList.contains('row-total'));
  assert.equal(rows.length, r.budget.length);
  r.budget.forEach((b, i) => {
    const cell = rows[i].children[7];
    const noNu = b.kind === 'corr' || b.kind === 'second';
    assert.equal(cell.textContent.trim(), noNu ? '—' : (isFinite(b.nu) ? String(Math.floor(b.nu)) : '∞'));
    // egasi qarori: νᵢ < 10 VA |ulush| ≥ 5 % bo'lsa belgilanadi; ν = ∞ va kichik ulushli manba — yo'q; izohda "loyiha qarori"
    const low = !noNu && isFinite(b.nu) && b.nu < 10 && Math.abs(b.share) >= 5;
    assert.equal(cell.hasAttribute('data-nu-low'), low);
    if (low) assert.equal(cell.getAttribute('title'), DICT.uz.nu_low_tip);
    assert.equal(Number(rows[i].querySelector('svg.share-bar rect').getAttribute('width')), Math.min(100, Math.abs(b.share)));
  });
  assert.equal(doc.querySelector('[data-nu-eff]').textContent, String(Math.floor(r.nuEff)));
  const pr = S.paretoRows(r);
  for (let i = 1; i < pr.length; i++) assert.ok(Math.abs(pr[i - 1].share) >= Math.abs(pr[i].share));
  assert.ok(Math.abs(pr[pr.length - 1].cumulative - r.budget.reduce((a, b) => a + b.share, 0)) < 1e-9);
  assert.equal(frag(S.budgetPareto(r)).querySelectorAll('.pareto-row').length, pr.length);
});

/* ── P16b: MCM gistogrammasi tasmada (dvigatel opsiyasi `histogram`; Ref: JCGM 101:2008 §7.5.2; parametrlar — E.HISTOGRAM) ── */
const crypto = require('node:crypto');
const { ribbonHistogram } = require('../../src/report/ribbon.js');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const presetOf = id => require(`../cases/excel/${id}.json`).modelSpec;

test('P16b: gistogrammasiz natijada tasma SVG si bayt darajasida avvalgidek (asos: 1df0d26 — P16b dan oldingi ribbon.js)', () => {
  // Barmoq izlari P16b o'zgarishidan OLDINGI ribbon.js dan olingan (o'sha kirishlar) — "o'tsin" deb yangilanmaydi
  const BASE = [
    [{ y: 1, uc: 0.05, U: 0.0999 }, 'f11f9928596b44871f0ead9a24633f228f6e4b6f27bd493deff420be53d3290e'],
    [{ y: -0.125, uc: 0.2, U: 0.4, nf: s => s.replace('.', ',') }, 'b753116762bf5f586f36156130dfde9b897395720182baaf42093067af17267f'],
    [{ y: 10, uc: 0.5, U: 1, mc: { low: 9.02, high: 10.97, symLow: 9.01, symHigh: 10.99, mean: 10.003, interval: 'shortest' } }, '3c00c2e6d45bdfb76761a6245ebc46960fc68480b028489d34e98ebfcb60d456'],
    [{ y: 0.018, uc: 0.0083, U: 0.021, mc: { low: -0.0111, high: 0.0469, symLow: -0.0105, symHigh: 0.0475, mean: 0.0181 } }, 'b972beff01bd9375f00cf7d7334cd3e4f8763d8733e41f4442383bccc8d74d8a'],
    [{ y: 5, uc: 1, U: 2, mc: { low: -4, high: 30, symLow: -2, symHigh: 33, mean: 7 } }, '4b883aad95eaafb520d2832f33c2a59ad7db532a7bfdf2b5cccd961d1a5b8d5a'],
  ];
  for (const [o, hash] of BASE) assert.equal(sha(ribbonSvg({ ...o, esc: escHtml, labels: LABELS })), hash, JSON.stringify(o));
  // haqiqiy dvigatel natijasi: histogram: false va true — gistogramma bo'lmasa chizma bir xil; yaroqsiz gistogramma e'tiborsiz
  const s = presetOf('excel-gas-p2'), r = E.evaluate(s);
  const plain = E.monteCarlo(s, { mode: 'fixed', M: 50000 }), withH = E.monteCarlo(s, { mode: 'fixed', M: 50000, histogram: true });
  const svg = mc => ribbonSvg({ y: r.y, uc: r.uc, U: r.U, roundUp: r.roundUp, mc, esc: escHtml, labels: { ...LABELS, hist: 'gistogramma' } });
  const { histogram, ...stripped } = withH;
  assert.equal(svg(stripped), svg(plain));
  assert.notEqual(svg(withH), svg(plain));
  for (const bad of [null, {}, { ...histogram, counts: [1, 2] }, { ...histogram, width: 0 }, { ...histogram, M: 0 }, { ...histogram, lo: NaN }]) {
    assert.equal(svg({ ...plain, histogram: bad }), svg(plain));
    assert.equal(ribbonHistogram({ y: r.y, uc: r.uc, U: r.U, mc: { ...plain, histogram: bad } }), null);
  }
});

test('P16b: gistogramma bilan — ≤ 100 ta <rect>, zichlik egri chiziq bilan bitta o\'qda, aria-label / <title>, uslub atributisiz; koordinatalar nuqta bilan', () => {
  const s = presetOf('excel-gas-p2'), r = E.evaluate(s);
  const mc = E.monteCarlo(s, { mode: 'fixed', M: 200000, histogram: true });
  const h = mc.histogram, hgt = RIBBON.BASE - RIBBON.TOP;
  const lay = ribbonHistogram({ y: r.y, uc: r.uc, U: r.U, mc });
  const title = 'MCM gistogrammasi, M = 200 000, 100 katak';
  const html = ribbonSvg({ y: r.y, uc: r.uc, U: r.U, roundUp: r.roundUp, mc, esc: escHtml, nf: x => x.replace(/(\d)\.(?=\d)/g, '$1,'), labels: { ...LABELS, hist: title } });
  assert.ok(!/\sstyle=|<style|<script/.test(html));
  const doc = frag(html);
  const g = doc.querySelector('g.ribbon-mc-hist');
  const rects = [...g.querySelectorAll('rect')];
  assert.ok(rects.length > 20 && rects.length <= E.HISTOGRAM.bins, String(rects.length));
  assert.equal(rects.length, lay.bars.length);
  assert.equal(Number(g.getAttribute('data-ribbon-hist')), rects.length);
  assert.equal(g.querySelector('title').textContent, title);
  assert.equal(doc.querySelector('svg').getAttribute('aria-label'), LABELS.title + '. ' + title);
  // sanoq: chizilgan + tashqarida = M; tashqarida ≥ under + over
  assert.equal(lay.M, h.M);
  assert.ok(lay.outside >= h.under + h.over);
  assert.equal(Number(g.getAttribute('data-ribbon-hist-outside')), lay.outside);
  // koordinatalar: nuqta bilan (nf dan o'tmaydi), chizma ichida; ustun balandligi = hgt · zichlik / o'q maksimumi
  const peakN = 1 / (r.uc * Math.sqrt(2 * Math.PI)), dAxis = Math.max(peakN, lay.dMax);
  rects.forEach((el, i) => {
    for (const a of ['x', 'y', 'width', 'height']) assert.match(el.getAttribute(a), /^\d+(\.\d+)?$/);
    const x = Number(el.getAttribute('x')), w = Number(el.getAttribute('width')), hh = Number(el.getAttribute('height'));
    assert.ok(x >= 8 - 0.01 && x + w <= RIBBON.W - 8 + 0.01 && w > 0);
    assert.ok(Math.abs(hh - hgt * lay.bars[i].d / dAxis) < 0.006);
    assert.ok(Math.abs(Number(el.getAttribute('y')) + hh - RIBBON.BASE) < 0.011);
    assert.ok(hh <= hgt + 0.006);
  });
  // eng baland element (egri chiziq cho'qqisi yoki ustun) ajratilgan balandlikka teng
  const curveTop = Math.min(...doc.querySelector('.ribbon-curve').getAttribute('d').split(/[ML]/).filter(Boolean).map(p => Number(p.trim().split(' ')[1])));
  const barTop = Math.min(...rects.map(el => Number(el.getAttribute('y'))));
  assert.ok(Math.abs(Math.min(curveTop, barTop) - RIBBON.TOP) < 0.011);
  assert.ok(Math.abs((RIBBON.BASE - curveTop) - hgt * peakN / dAxis) < 0.011);
  // zichlik: Σ (d · katak kengligi) = chizilgan ulush
  const drawn = h.counts.reduce((a, c) => a + c, 0) - (lay.outside - h.under - h.over);
  assert.ok(Math.abs(lay.bars.reduce((a, b) => a + b.d * h.width, 0) - drawn / h.M) < 1e-9);
  assert.ok(doc.querySelector('.ribbon-mc-hist-line').getAttribute('d').startsWith('M'));
});

test('P16b: og\'ir dumli misol (zichlik etaloni — MCM chegaraga yetadigan holat) — chizma kesilmaydi, tashqaridagilar sanaladi', () => {
  // excel-density — R-29 dagi mc_not_converged holati; excel-gas-p2 — A tur ν kichik: 0,05–99,95 % oralig'i ≈ ±9·U (chizmadan keng)
  for (const id of ['excel-density', 'excel-gas-p2']) {
    const s = presetOf(id), r = E.evaluate(s);
    const mc = E.monteCarlo(s, { mode: 'fixed', M: 200000, histogram: true });
    assert.equal(mc.error, undefined, id);
    const lay = ribbonHistogram({ y: r.y, uc: r.uc, U: r.U, mc });
    const doc = frag(ribbonSvg({ y: r.y, uc: r.uc, U: r.U, roundUp: r.roundUp, mc, esc: escHtml, labels: { ...LABELS, hist: 'h' } }));
    const rects = [...doc.querySelectorAll('.ribbon-mc-hist rect')];
    assert.ok(rects.length > 5 && rects.length <= 100, id);
    for (const el of rects) {
      const x = Number(el.getAttribute('x')), w = Number(el.getAttribute('width')), y = Number(el.getAttribute('y')), hh = Number(el.getAttribute('height'));
      assert.ok(x >= 7.99 && x + w <= RIBBON.W - 7.99, `${id}: x = ${x}, w = ${w}`);
      assert.ok(y >= RIBBON.TOP - 0.011 && y + hh <= RIBBON.BASE + 0.011, id);
    }
    const h = mc.histogram;
    assert.ok(h.under > 0 && h.over > 0, id);
    assert.ok(lay.outside >= h.under + h.over && lay.outside < h.M, id);
    if (id === 'excel-gas-p2') assert.ok(lay.outside > h.under + h.over && rects.length < 100, 'chizmadan tashqaridagi kataklar sanaladi');
  }
  // sun'iy holat: gistogramma oralig'i chizmadan ancha keng — chetdagi kataklar chizilmaydi va `outside` ga qo'shiladi
  const wide = { bins: 4, lo: -100, hi: 100, width: 50, counts: [10, 40, 40, 10], under: 1, over: 2, M: 103, pLow: 0.0005, pHigh: 0.9995 };
  const o = { y: 0, uc: 1, U: 2, mc: { low: -2, high: 2, symLow: -2, symHigh: 2, mean: 0, histogram: wide } };
  const lw = ribbonHistogram(o);
  assert.deepEqual([lw.bars.length, lw.outside], [2, 1 + 2 + 10 + 10]);
  for (const b of lw.bars) assert.ok(b.x >= 8 && b.x + b.w <= RIBBON.W - 8);
});

test('P16b: heroCard — legenda: M (vergul rejimida U+202F), katak soni, kvantillar va "Oraliqdan tashqarida: N (… %)" — o\'nlik ajratgich bilan; gistogrammasiz MCM — izoh', () => {
  const s = presetOf('excel-gas-p2'), r = E.evaluate(s);
  const mc = E.monteCarlo(s, { mode: 'fixed', M: 200000, histogram: true });
  const lay = ribbonHistogram({ y: r.y, uc: r.uc, U: r.U, mc });
  const pctText = (lay.outside / lay.M * 100).toFixed(2);
  for (const [sep, M, p, pl, ph] of [[',', '200 000', pctText.replace('.', ','), '0,05', '99,95'], ['.', (200000).toLocaleString(), pctText, '0.05', '99.95']]) {
    const S = createSections({ ...env, decimalSep: sep, acceptances: () => ({}), canAccept: () => false, lab: () => null });
    const html = S.heroCard(r, { mc });
    assert.ok(!/\sstyle=/.test(html));
    const hero = frag(html);
    const lg = hero.querySelector('[data-ribbon-hist-legend]').textContent;
    assert.ok(lg.includes(`M = ${M}`) && lg.includes('100 ta teng katak') && lg.includes(`${pl} % va ${ph} %`), lg);
    const out = hero.querySelector('span[data-ribbon-hist-outside]');
    assert.equal(out.textContent, `Oraliqdan tashqarida: ${sep === ',' ? String(lay.outside).replace(/\B(?=(\d{3})+$)/g, ' ') : lay.outside.toLocaleString()} (${p} %).`);
    assert.equal(out.getAttribute('data-ribbon-hist-outside'), String(lay.outside));              // data-* — nuqta bilan, mahalliylashtirilmagan
    assert.equal(hero.querySelector('svg.ribbon').getAttribute('aria-label').endsWith(`MCM gistogrammasi, M = ${M}, 100 katak`), true);
    assert.ok(hero.querySelectorAll('.ribbon-mc-hist rect').length > 20);
    assert.equal(hero.querySelector('[data-ribbon-nohist]'), null);
    // eski saqlangan MCM (gistogrammasiz): chizilmaydi, xato yo'q, izoh bor
    const { histogram, ...old } = mc;
    const oldHero = frag(S.heroCard(r, { mc: old }));
    assert.equal(oldHero.querySelector('.ribbon-mc-hist'), null);
    assert.equal(oldHero.querySelector('[data-ribbon-hist-legend]'), null);
    assert.equal(oldHero.querySelector('[data-ribbon-nohist]').textContent, DICT.uz.rb_legend_nohist);
    assert.ok(oldHero.querySelector('[data-ribbon-interval="mc-shortest"]'));
    // MCM siz: gistogramma ham, izoh ham yo'q
    const none = frag(S.heroCard(r, {}));
    assert.equal(none.querySelector('.ribbon-mc-hist, [data-ribbon-nohist], [data-ribbon-hist-legend]'), null);
  }
});

test('P16b: uslub — ustunlar va chiziq faqat sinflar / tokenlar bilan (results.css); chiziq rangi --c-green (kontrast tests/ui/contrast.test.js da ≥ 4,5:1)', () => {
  const css = read('src/css/results.css');
  assert.match(css, /\.ribbon-mc-hist rect\s*\{[^}]*fill: var\(--c-green-soft\)/);
  assert.match(css, /\.ribbon-mc-hist-line\s*\{[^}]*stroke: var\(--c-green\)/);
  const src = read('src/report/ribbon.js');
  assert.ok(!/style=|cssText|#[0-9a-fA-F]{6}\b|rgba?\(/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
});
