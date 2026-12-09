/* P22-7 (audit AI-01): "Tushuntirish" bloki — DETERMINISTIK, AI'siz (src/ui/explain/). Har rejim uchun kamida bitta manba misoli:
   GUM (zichlik — Excel etaloni), ko'p nuqta (termometr MS-MK-3, 5 nuqta — faqat joriy nuqta), ko'p chiqishli (JCGM 102:2011 §9.2.2), regressiya (QUAM:2012 A5),
   top-down (Nordtest TR 537 NH₄-N), namuna olish (UfS:2019 A1), sifatli test (AQA:2021 E3), tibbiy (ISO/TS 20914 G1).
   Tekshiriladi: bandlar faqat mavjud ma'lumotdan; matnda "null" / "undefined" yo'q; funksiya kirishni o'zgartirmaydi; AI o'chiq
   holatda ishlaydi (AI moduliga bog'liq emas); natija ekranida — topilmalardan keyin, standart holatda yopiq; bosmaga faqat ixtiyoriy
   ilova sifatida kiradi (P22-9, standart holatda o'chiq — tests/report/annex.test.js, tests/ui/report-annex.test.js).
   Bu yerda hisob yo'q — natija qiymatlari tests/run-cases.test.js da. */
'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const L = require('../cases/lib.js');
const E = L.engine;
const F = require('../../src/report/findings.js');
const M = require('../../src/io/calc-meta.js');
const { roundResult, roundHalfAway, roundUpAway } = require('../../src/report/rounding.js');
const { fmt, fmtSci } = require('../../src/report/format.js');
const { reportBridge } = require('./lib.js');
const { explain } = require('../../src/ui/explain/model.js');
const { explainHTML } = require('../../src/ui/explain/view.js');
const { escHtml } = require('../../src/ui/escape.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const TR = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' }).window.eval(I18N_FILES.map(read).join('\n;\n') + '\n;TRANSLATIONS');
const LANGS = ['uz', 'ru', 'en'];
const T = lang => k => TR[lang][k] ?? k;
const cases = L.loadCases();
const caseOf = id => cases.find(c => c.id === id);
const run = id => L.run(caseOf(id)).r;
const J = v => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x) ? String(x) : x)));
const codes = m => m.items.map(i => i.code);
const one = (m, code, scope) => m.items.find(i => i.code === code && (scope === undefined || i.scope === scope));

/** Har rejim uchun manba misoli (hammasi verified; kutilgan qiymatlar — o'z testlarida). */
const QUAM = caseOf('quam-a5-calibration');
const G1 = JSON.parse(read('tests/fixtures/iso20914/G1.json'));
const RESULTS = {
  gum: () => run('excel-density'),
  points: () => run('excel-term-p1'),
  multivariate: () => run('jcgm102-9-2-2-guf'),
  regression: () => E.evaluate({ ...QUAM.modelSpec, evaluation: { mode: 'inverse', y0: 0.0714, p: 2 } }),
  topdown: () => run('nordtest-tr537-nh4n'),
  sampling: () => run('ufs-a1-nitrate-classical'),
  qualitative: () => run('aqa-e3-emit-cocaine'),
  medical: () => E.evaluate(G1.input),
};

test('har rejim: xatosiz; kamida bitta band; matnda "null" / "undefined" / "NaN" / to\'ldirilmagan {…} yo\'q; uch tilda; kirish o\'zgarmaydi', () => {
  for (const [name, make] of Object.entries(RESULTS)) {
    const r = make();
    assert.ok(r && !r.error, name + ': ' + (r && r.error));
    const before = JSON.stringify(J(r));
    const spec = { acceptances: {} }, specBefore = JSON.stringify(spec);
    for (const lang of LANGS) {
      const m = explain(r, spec, { lang, t: T(lang) });
      assert.ok(m.items.length >= 1, `${name}/${lang}: band yo'q`);
      for (const it of m.items) {
        assert.ok(['error', 'warning', 'info'].includes(it.level), `${name}: ${it.code} level`);
        assert.ok(typeof it.code === 'string' && it.code && typeof it.text === 'string' && it.text.trim(), `${name}: ${it.code}`);
        for (const s of [it.text, it.why, it.fix, it.scope].filter(x => x !== undefined)) {
          assert.doesNotMatch(s, /\b(null|undefined|NaN)\b/, `${name}/${lang}/${it.code}: ${s}`);
          assert.doesNotMatch(s, /\{[a-z]{1,4}\}/, `${name}/${lang}/${it.code}: to'ldirilmagan — ${s}`);
          assert.ok(!/^(ex_|mcm_|rg_|td_|sp_|w_|why_|fix_|nu_rule_)/.test(s), `${name}/${lang}/${it.code}: tarjimasiz kalit — ${s}`);
        }
      }
    }
    assert.equal(JSON.stringify(J(r)), before, name + ': natija obyekti o\'zgartirildi');
    assert.equal(JSON.stringify(spec), specBefore);
  }
});

test('GUM (zichlik, Excel etaloni): ustun manba va ulushi, A / B ulushi, k sababi, MCM sabablari — faqat natijadan', () => {
  const r = RESULTS.gum();
  const m = explain(r, null, { lang: 'uz', t: T('uz'), mcmState: 'pending' });
  assert.deepEqual(codes(m), ['budget_dominant', 'budget_ab', 'k_reason', 'mcm_required', 'welch_correlated_inputs']   /* P27b: A5 (info) — zichlik misolida korrelyatsiyali kirishlar va chekli ν_eff */);
  // ustun manba — byudjetdagi |ulush| eng katta qator; ulush 1 o'nlik xonada (hisobot qatlamidagi yaxlitlash)
  const top = r.budget.reduce((a, b) => (Math.abs(b.share) > Math.abs(a.share) ? b : a));
  assert.equal(top.name, 'Idish toleransi');
  assert.ok(one(m, 'budget_dominant').text.includes(`V — «Idish toleransi»`) && one(m, 'budget_dominant').text.includes(roundHalfAway(top.share, 1).toFixed(1) + ' %'));
  const sum = k => r.budget.filter(b => b.kind === k).reduce((s, b) => s + b.share, 0);
  const ab = one(m, 'budget_ab').text;
  assert.ok(ab.includes(roundHalfAway(sum('A'), 1).toFixed(1) + ' %') && ab.includes(roundHalfAway(sum('B'), 1).toFixed(1) + ' %') && ab.includes(roundHalfAway(sum('corr'), 1).toFixed(1) + ' %'));
  // k: Student, ν_eff va qoida — hisobotdagidek (k 2 o'nlik xona, ⌊ν⌋)
  const k = one(m, 'k_reason').text;
  assert.ok(k.startsWith(`k = ${r.k.toFixed(2)}:`) && k.includes(`ν_eff = ${Math.floor(r.nuEff)}`) && k.includes('95.45 %') && k.includes(TR.uz.nu_rule_floor));
  // MCM: P20 sabablari AYNAN natijadan (kod, manba, qiymat, chegara) — yangi chegara yo'q
  const mc = one(m, 'mcm_required');
  const x = r.mcm.reasons[0];
  assert.deepEqual([r.mcm.required, r.mcm.reasons.length, x.code], [true, 1, 'b']);
  assert.ok(mc.text.includes('(b)') && mc.text.includes(x.source) && mc.text.includes(x.value.toFixed(2)) && mc.text.includes(Number(x.threshold).toFixed(2)) && mc.text.endsWith(TR.uz.mcm_state_pending));
  assert.equal(mc.why, TR.uz.mcm_note);
  assert.equal(mc.level, 'warning');
  // holat berilmasa — holatsiz; modelda son chegara yo'q
  assert.ok(!one(explain(r, null, { t: T('uz') }), 'mcm_required').text.includes(TR.uz.mcm_state_pending));
  const src = read('src/ui/explain/model.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.doesNotMatch(src, /[<>]=?\s*(0\.\d+|[1-9]\d*)\b(?!\s*\))/, 'modelda taqqoslash chegarasi yo\'q');
});

test('GUM: MCM talab qilinmasa — "talab qilinmaydi"; qaror qoidasi kutilayotgan bo\'lsa — sababi; topilma matni hisobotdagi bilan bir xil', () => {
  const r = RESULTS.points();                                                                 // termometr 1-nuqta: MPE bor, qaror qoidasi yo'q
  const m = explain(r, null, { t: T('uz') });
  assert.deepEqual(r.findings.map(f => f.code), ['decision_rule_missing', 'zero_s']);
  for (const f of r.findings) {
    const it = one(m, f.code), tx = F.findingText(f, T('uz'));
    assert.deepEqual([it.level, it.text, it.fix], [f.severity, tx.what, tx.fix]);            // mavjud w_ / fix_ matnlari
    assert.ok(it.why.includes(f.ref));
  }
  assert.equal(one(m, 'decision_pending'), undefined);                                        // sababi D1 topilmasida — takrorlanmaydi
  // topilmasiz, lekin qaror kutilayotgan natija — alohida band
  const pend = explain({ ...r, findings: [] }, null, { t: T('uz') });
  assert.equal(one(pend, 'decision_pending').text, TR.uz.ex_dec_rule);
  for (const p of ['limit', 'model_kind', 'nominal', 'rule']) assert.ok(explain({ decision: { pending: p } }, null, { t: T('en') }).items[0].text.startsWith('No statement of conformity'))   // P22-6a: docs/GLOSSARY.md — "statement of conformity";
  assert.equal(explain({ ...r, mcm: { required: false, reasons: [] } }, null, { t: T('uz') }).items.find(i => i.code === 'mcm_not_required').text, TR.uz.ex_mcm_no);
  // qabul qilingan topilma belgisi (spec.acceptances — faqat o'qiladi)
  const acc = explain(r, { acceptances: { [r.findings[0].id]: { comment: 'Mijoz bilan kelishilgan qoida keyin kiritiladi', role: 'admin' } } }, { t: T('uz') });
  assert.equal(one(acc, 'decision_rule_missing').accepted, true);
  assert.equal(one(acc, 'zero_s').accepted, undefined);
});

test('ko\'p chiqishli (JCGM 102 §9.2.2): har chiqish alohida; model faqat berilgan (joriy) natijani tushuntiradi', () => {
  const p1 = run('excel-term-p1'), p2 = run('excel-term-p2');
  // `points` kabi qo'shimcha parametr e'tiborga olinmaydi — ko'p nuqtada chaqiruvchi faqat joriy nuqta natijasini beradi
  const m = explain(p1, null, { t: T('uz'), points: [{ label: '20 °C', result: p2 }] });
  assert.ok(m.items.every(i => i.scope === undefined));
  assert.deepEqual(m, explain(p1, null, { t: T('uz') }));
  const mv = RESULTS.multivariate();
  assert.equal(mv.mode, 'MULTIVARIATE');
  const v = explain(mv, null, { t: T('uz') });
  assert.deepEqual([...new Set(v.items.filter(i => i.code !== 'outputs_correlation_scope').map(i => i.scope))], [...mv.symbols]);   // + butun natija uchun bitta korrelyatsiya bandi (pastdagi test)
  for (const s of mv.symbols) {
    assert.ok(one(v, 'k_reason', s).text.includes('∞'));
    assert.ok(one(v, 'budget_dominant', s));
  }
});

test('ko\'p chiqishli: chiqishlar korrelyatsiyasi haqida bitta info band (egasi qarori 2026-12-03, P22-9) — uch tilda; bitta chiqishda yo\'q', () => {
  const mv = RESULTS.multivariate();
  for (const lang of ['uz', 'ru', 'en']) {
    const m = explain(mv, null, { t: T(lang) });
    const hit = m.items.filter(i => i.code === 'outputs_correlation_scope');
    assert.equal(hit.length, 1, lang);
    assert.equal(hit[0].level, 'info');
    assert.equal(hit[0].scope, undefined, 'band butun natijaga tegishli — chiqishga emas');
    assert.equal(hit[0].text, TR[lang].ex_mv_corr);
    assert.match(hit[0].text, /JCGM 102:2011/);
  }
  assert.match(TR.uz.ex_mv_corr, /^Chiqishlar orasidagi korrelyatsiya bu tushuntirishda yoritilmaydi — hisobotdagi kovariatsiya \/ korrelyatsiya matritsasiga qarang \(JCGM 102:2011\)\.$/);
  // oshkormas model, bir nechta noma'lum (JCGM 102 §9.5.3) — ham ko'p chiqishli; bitta noma'lum (§9.5.2) va GUM — band yo'q
  assert.equal(explain(run('jcgm102-9-5-3-several'), null, { t: T('uz') }).items.filter(i => i.code === 'outputs_correlation_scope').length, 1);
  for (const id of ['jcgm102-9-5-2-single', 'excel-term-p1']) assert.ok(!codes(explain(run(id), null, { t: T('uz') })).includes('outputs_correlation_scope'), id);
});

test('regressiya (QUAM A5, x₀): u²(x₀) tarkibi va k sababi (nuBasis) — result.evaluation dan; baholashsiz — faqat topilmalar', () => {
  const r = RESULTS.regression();
  const q = r.evaluation;
  const m = explain(r, null, { t: T('uz') });
  assert.deepEqual(codes(m), ['eval_budget', 'k_reason', 'regression_chi2_na']);
  const cal = q.budget.filter(x => ['a', 'b', 'cov'].includes(x.id)).reduce((s, x) => s + x.share, 0), y0 = q.budget.find(x => x.id === 'y0').share;
  assert.ok(one(m, 'eval_budget').text.includes(roundHalfAway(cal, 1).toFixed(1) + ' %') && one(m, 'eval_budget').text.includes(roundHalfAway(y0, 1).toFixed(1) + ' %'));
  assert.equal(one(m, 'k_reason').text, `k = ${q.k.toFixed(2)}: ${TR.uz['rg_eval_nu_' + q.nuBasis]}`);
  assert.deepEqual(codes(explain(run('quam-a5-calibration'), null, { t: T('uz') })), ['regression_chi2_na']);   // spec.evaluation yo'q — band chiqmaydi
});

test('top-down (Nordtest NH₄-N), namuna olish (UfS A1), sifatli (AQA E3), tibbiy (G1), mikrobiologiya (BETA belgisi)', () => {
  const td = RESULTS.topdown();
  const m = explain(td, null, { t: T('uz') });
  assert.deepEqual(codes(m), ['budget_dominant', 'k_reason', 'topdown_nu_low']);
  assert.ok(one(m, 'budget_dominant').text.includes(TR.uz.td_row_bias) && one(m, 'budget_dominant').text.includes('72.7 %'));
  const k = one(m, 'k_reason').text;
  assert.ok(k.startsWith('k = 2.00:') && k.includes(`ν_eff = ${Math.floor(td.nuEff)}`) && k.includes(td.kSuggested.toFixed(2)) && /avtomatik o'zgarmaydi/.test(k));
  assert.ok(explain({ ...td, kBasis: 'given', kSuggested: null }, null, { t: T('uz') }).items[1].text.includes(TR.uz.ex_td_k_given.replace('{k}', '2.00')));

  const sp = RESULTS.sampling();
  const s = explain(sp, null, { t: T('uz') });
  assert.deepEqual(codes(s), ['variance_split', 'k_reason', 'sampling_fitness', 'sampling_bias_not_included']);
  for (const key of ['between', 'sampling', 'analysis']) assert.ok(one(s, 'variance_split').text.includes(roundHalfAway(sp.variancePct[key], 1).toFixed(1) + ' %'));
  assert.ok(one(s, 'k_reason').text.includes(sp.approachRef));

  const q = explain(RESULTS.qualitative(), null, { t: T('uz') });
  assert.deepEqual(codes(q), ['qualitative_scope']);
  assert.ok(q.items[0].text.includes(TR.uz.sp_ci_wilson) && q.items[0].text.includes('95 %'));

  const me = RESULTS.medical();
  const d = explain(me, null, { t: T('uz') });
  assert.deepEqual(d.items.filter(i => i.code === 'budget_dominant').map(i => i.scope), me.levels.map(l => l.id));
  assert.ok(one(d, 'budget_dominant', 'L1').text.includes('u(Rw)') && one(d, 'budget_dominant', 'L1').text.includes('58.9 %'));
  assert.ok(one(d, 'k_reason').text.includes('ISO/TS 20914:2019'));

  // mikrobiologiya — BETA: manbali misol yo'q (P19), shuning uchun faqat tuzilma: BETA belgisi birinchi band
  const mi = explain({ mode: 'MICROBIOLOGY', k: 2, approachRef: 'ISO 19036 (unverified)', findings: [] }, null, { t: T('uz') });
  assert.deepEqual([mi.items[0].code, mi.items[0].level, mi.items[0].text], ['beta', 'warning', TR.uz.mt_beta_note]);
});

test('manba bo\'lmasa band chiqmaydi (xato emas): bo\'sh / xato natija, byudjetsiz, coverage siz, noma\'lum rejim', () => {
  for (const r of [null, undefined, {}, { error: 'no_data' }, 'x', 5]) assert.deepEqual(explain(r, null, { t: T('uz') }), { items: [] });
  assert.deepEqual(explain({ y: 1, U: 0.1, k: 2 }, null, {}).items, []);                       // coverage / budget / mcm / decision yo'q
  assert.deepEqual(codes(explain({ budget: [{ kind: 'A', name: 'x', param: 'x', share: 100 }] }, null, { t: T('uz') })), ['budget_dominant', 'budget_ab']);
  assert.deepEqual(explain({ mode: 'REGRESSION', evaluation: { mode: 'inverse', error: 'b_zero' }, findings: [] }, null, { t: T('uz') }).items, []);
  assert.deepEqual(explain({ mode: 'QUALITATIVE' }, null, { t: T('uz') }).items, []);
  assert.deepEqual(explain({ mode: 'MEDICAL', levels: [{ id: 'L1' }] }, null, { t: T('uz') }).items, []);
  // t berilmasa ham xato yo'q (kalitlar o'zi qaytadi)
  assert.ok(explain(RESULTS.gum(), null).items.length > 0);
});

test('modul sof va AI ga bog\'liq emas: DOM / tarmoq / saqlash / dvigatel chaqiruvi yo\'q; src/ai va src/ui/ai import qilinmaydi', () => {
  for (const f of ['src/ui/explain/model.js', 'src/ui/explain/view.js']) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /\blocalStorage\b/, /\bsessionStorage\b/, /\bindexedDB\b/, /(?<![.\w$])document\./, /(?<![.\w$])window\./, /\bevaluate\s*\(/, /\/ai\//, /engine\//]) assert.doesNotMatch(code, re, f + ' ' + re);
  }
  const imports = [...read('src/ui/explain/model.js').matchAll(/^import .* from '([^']+)';$/gm)].map(m => m[1]);
  assert.deepEqual(imports, ['../../report/findings.js', '../../report/rounding.js', '../../report/number-format.js']);        // sonlar — faqat hisobot qatlami yaxlitlashi va o'nlik ajratgichi (P22-6a) orqali
  assert.doesNotMatch(read('src/ui/explain/app.js'), /\/ai\/|aiEnabled|UCAI\b/);
  // dvigatel va hisobot qatlami bu modulni bilmaydi. P22-9: src/report/forms.js ilova TURINI ('explain') qabul qiladi — mazmunni
  // UI qatlami tayyorlaydi; src/report hech qachon src/ui ni import qilmaydi va UCExplain ga murojaat qilmaydi (tests/report/annex.test.js)
  const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  const code = f => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.deepEqual(walk('src/engine').filter(f => f.endsWith('.js') && /explain|UCExplain|ui\/sources/.test(read(f))), []);
  assert.deepEqual(walk('src/report').filter(f => f.endsWith('.js') && /ui\/explain|UCExplain|ui\/sources/.test(code(f))), []);
  assert.deepEqual(walk('src/report').filter(f => f.endsWith('.js') && /explain/.test(code(f))), ['src/report/forms.js']);
});

test('ko\'rinish: <details>, standart holatda yopiq; har bir qiymat escape qilinadi; bo\'sh ro\'yxatda ham blok bor; inline uslub yo\'q', () => {
  const XSS = '<img src=x onerror=alert(1)>';
  const ctx = { t: T('uz'), esc: escHtml };
  const html = explainHTML({ items: [{ code: XSS, level: 'warning', text: XSS, why: XSS, fix: XSS, scope: XSS, accepted: true }] }, ctx, { key: XSS });
  const f = JSDOM.fragment(html);
  assert.equal(f.querySelector('img, script'), null);
  assert.doesNotMatch(html, /\sstyle\s*=|\son[a-z]+\s*=\s*"/);
  const d = f.querySelector('details[data-explain]');
  assert.equal(d.open, false);
  assert.equal(d.querySelector('summary').textContent, 'Tushuntirish');
  assert.ok(d.querySelector('[data-explain-note]').textContent.includes('AI ishlatilmaydi'));
  assert.equal(d.querySelectorAll('.explain-item').length, 1);
  assert.ok(d.querySelector('.explain-why') && d.querySelector('.explain-fix') && d.querySelector('.explain-scope'));
  assert.equal(JSDOM.fragment(explainHTML({ items: [] }, ctx, { open: true })).querySelector('details').open, true);
  assert.equal(JSDOM.fragment(explainHTML({ items: [] }, ctx)).querySelector('[data-explain-empty]').textContent, TR.uz.ex_none);
  for (const lang of LANGS) for (const k of Object.keys(TR.uz).filter(k => /^(ex_|ss_)/.test(k))) assert.ok(typeof TR[lang][k] === 'string' && TR[lang][k].trim(), `${lang}: ${k}`);
});

/* ─── Natija ekrani (jsdom; haqiqiy index.html va src/js/report.js): AI yoqilmagan holat ─── */
let w, doc;
before(async () => {
  const dom = new JSDOM(INDEX, { url: 'https://example.test/', runScripts: 'outside-only' });
  w = dom.window; doc = w.document;
  w.eval(read('src/ui/escape.js'));
  w.eval(I18N_FILES.map(read).join('\n;\n'));
  w.i18n.lang = 'uz';
  w.eval(read('src/js/state.js'));
  w.Calc = { ...E, roundResult, roundHalfAway, roundUpAway, fmt, fmtSci, findingText: F.findingText, newMeta: M.newMeta, metaFor: M.metaFor, ...reportBridge };
  w.showToast = () => {};
  w.switchTab = () => {};
  w.eval(read('src/js/points.js'));
  w.eval(read('src/js/report.js'));
  w.Results.init();
  global.window = w; global.document = doc;
  await import(pathToFileURL(path.join(ROOT, 'src/ui/explain/app.js')).href);
});

test('natija ekrani: "Tushuntirish" — topilmalardan keyin, KPI dan oldin, asosiy ustunda; standart holatda yopiq; AI o\'chiq holatda ham bor', () => {
  assert.equal(w.UCAINote, undefined);
  assert.equal(doc.querySelector('[data-ai-open]').hidden, true);                              // AI o'chiq (standart)
  const state = caseOf('excel-density').modelSpec.state;
  const r = E.evaluate(state);
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {}, ...state, settings: { ...state.settings, autoMcm: false }, combined: r });
  const el = doc.getElementById('results-content');
  const after = (a, b) => !!(a.compareDocumentPosition(b) & w.Node.DOCUMENT_POSITION_FOLLOWING);
  const fnd = el.querySelector('[data-results-block="findings"]'), ex = el.querySelector('[data-results-block="explain"]'), kpi = el.querySelector('[data-results-block="kpi"]'), hero = el.querySelector('[data-hero]');
  assert.ok(fnd && ex && kpi && hero);
  assert.ok(after(hero, ex) && after(fnd, ex) && after(ex, kpi));                              // karta ustiga hech narsa qo'yilmaydi; topilmalardan keyin
  assert.ok(ex.closest('.results-main'));
  assert.equal(el.querySelector('.results-side [data-explain]'), null);
  const d = ex.querySelector('details[data-explain="gum"]');
  assert.equal(d.open, false);
  assert.deepEqual([...d.querySelectorAll('[data-explain-code]')].map(x => x.dataset.explainCode), ['budget_dominant', 'budget_ab', 'k_reason', 'mcm_required', 'welch_correlated_inputs']   /* P27b: A5 (info) — zichlik misolida korrelyatsiyali kirishlar va chekli ν_eff */);
  assert.ok(d.textContent.includes('Idish toleransi') && d.textContent.includes(TR.uz.mcm_state_pending));
  assert.doesNotMatch(d.textContent, /\b(null|undefined|NaN)\b/);
  assert.equal(ex.querySelector('button, .btn-primary'), null);                                // yangi tugma qo'shilmagan ("Hisobot" bitta joyda)
  // ochiq holat qayta chizishda saqlanadi
  d.open = true; d.dispatchEvent(new w.Event('toggle'));
  w.Results.render();
  assert.equal(doc.querySelector('#results-content details[data-explain="gum"]').open, true);
  doc.querySelector('#results-content details[data-explain="gum"]').open = false;
  doc.querySelector('#results-content details[data-explain="gum"]').dispatchEvent(new w.Event('toggle'));
});

test('ko\'p nuqtali hisob (termometr MS-MK-3, 5 nuqta): "Tushuntirish" FAQAT joriy nuqta uchun; nuqta almashsa yangilanadi', () => {
  const ids = [1, 2, 3, 4, 5].map(n => 'excel-term-p' + n);
  const states = ids.map(id => caseOf(id).modelSpec.state);
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {} });
  states.forEach((st, n) => {
    w.appState.set({ template: null, acceptances: {}, ...st, settings: { ...st.settings, autoMcm: false }, combined: E.evaluate(st), currentPoint: null });
    const res = w.Points.save('P' + (n + 1));
    assert.ok(!res || !res.error);
  });
  const pts = w.appState.get('points');
  assert.equal(pts.length, 5);
  const block = () => doc.querySelector('#results-content [data-results-block="explain"] details[data-explain="gum"]');
  const texts = () => [...block().querySelectorAll('.explain-item .explain-text')].map(x => x.textContent.replace(/\s+/g, ' ').trim());
  const expected = n => explain(pts[n].result, null, { t: T('uz'), mcmState: E.mcmState(pts[n].result, null) }).items;
  const seen = [];
  for (const n of [0, 3, 1, 4, 2]) {                                                            // nuqta almashtirish — istalgan tartibda
    w.Points.load(pts[n].id);
    assert.equal(w.appState.get('currentPoint'), pts[n].id);
    assert.equal(doc.querySelector('#results-content [data-status-chip="point"]').textContent, `Nuqta ${n + 1} / 5`);
    const exp = expected(n);
    assert.equal(block().querySelectorAll('.explain-item').length, exp.length, 'faqat joriy nuqta bandlari');
    assert.equal(block().querySelector('.explain-scope'), null, 'boshqa nuqtalar bandlari yo\'q');
    exp.forEach((it, k) => assert.ok(texts()[k].includes(it.text), `P${n + 1}: ${it.code}`));
    seen.push(texts().join('|'));
  }
  assert.ok(new Set(seen).size >= 2, 'nuqta almashganda blok mazmuni o\'zgaradi');
  // bitta nuqtaning bandlari soni — 5 nuqta yig'indisi emas
  assert.ok(block().querySelectorAll('.explain-item').length <= 8);
  // ko'p chiqishli natija ekranida ham blok bor
  const mvState = caseOf('jcgm102-9-2-2-guf').modelSpec.state;
  const mv = E.evaluate(mvState);
  w.appState.set({ points: [], currentPoint: null, template: null, acceptances: {}, ...mvState, settings: { ...(mvState.settings || {}), autoMcm: false }, combined: mv });
  const blk = doc.querySelector('#results-content [data-results-block="explain"] details[data-explain]');
  assert.ok(blk, 'ko\'p chiqishli natija ekranida blok');
  assert.deepEqual([...new Set([...blk.querySelectorAll('.explain-scope')].map(x => x.textContent))], [...mv.symbols]);
});

test('boshqa yorliqlar (regressiya, top-down, maxsus) natija ostida shu blokni chiqaradi; bosmaga — faqat ixtiyoriy ilova sifatida (P22-9)', () => {
  for (const [f, key] of [['src/ui/regression/app.js', "'regression'"], ['src/ui/topdown/app.js', "'topdown'"], ['src/ui/special/app.js', "'special-' + state.mode"]]) {
    const src = read(f);
    assert.match(src, /function explainBlock\(r, key\) \{ return window\.UCExplain && r && !r\.error \? window\.UCExplain\.html\(r, null, \{ key \}\) : ''; \}/, f);
    assert.ok(src.includes(`explainBlock(r, ${key})`), f);
  }
  const html = w.UCExplain.html(RESULTS.topdown(), null, { key: 'topdown' });
  assert.ok(JSDOM.fragment(html).querySelector('details[data-explain="topdown"] [data-explain-code="k_reason"]'));
  // bosma: ekrandagi blok (explainBlock, <details>) chop etish yo'liga kirmaydi; P22-9 — tushuntirish faqat ixtiyoriy ilova
  // (gumAnnex / modeAnnex → UCExplain.annexHTML, belgi yoqilganda — reportOptions().explainAnnex; tests/ui/report-annex.test.js)
  const rep = read('src/js/report.js');
  const printPart = rep.slice(rep.indexOf('function printReport'));
  assert.doesNotMatch(printPart, /UCExplain\.html|explainBlock/);
  assert.match(rep, /function annexWanted\(\) \{ return explainReady\(\) && reportOptions\(\)\.explainAnnex === true; \}/);
  assert.match(INDEX, /<script type="module" src="src\/ui\/explain\/app\.js"><\/script>/);
  assert.match(read('src/css/print.css') + read('src/css/results.css'), /\.explain-list/);
});
