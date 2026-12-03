/* P22-9 — "Tushuntirish" bosma hisobotga IXTIYORIY ilova (egasi qarori 2026-12-01; src/report/forms.js::annexHTML).
   Tekshiriladi:
   • o.annex siz buildReport — avvalgisi bilan BAYT darajasida bir xil (nuqta rejimi barmoq izlari — tests/report/point-mode.sha256.json;
     noto'g'ri / bo'sh annex ham hech narsa qo'shmaydi; annex bilan HTML = annex siz HTML + faqat ilova bo'limi);
   • annex bilan: sarlavha, "avtomatik izoh" belgisi, "Nuqta N / M uchun", ramka ichida asosiy mazmundan keyin, yangi sahifadan
     (print.css: break-before: page), pastki qism (<tfoot>) va undagi xesh / QR ilovaga bog'liq emas;
   • vergul rejimida (uz, ru) ilovada o'nlik nuqta yo'q va sonlar ro'yxati vergul bilan ajratilmagan (';' bilan);
   • draftReasons (QORALAMA / Yakuniy) ilovaga bog'liq emas;
   • src/report/*.js src/ui ni import qilmaydi.
   Hisob yo'q — natija qiymatlari tests/run-cases.test.js da. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const L = require('../cases/lib.js');
const E = L.engine;
const FM = require('../../src/report/forms.js');
const FT = require('../../src/report/footer.js');
const { createSections } = require('../../src/report/sections.js');
const { summaryRows } = require('../../src/report/summary.js');
const { explain } = require('../../src/ui/explain/model.js');
const { explainHTML } = require('../../src/ui/explain/view.js');
const { escHtml } = require('../../src/ui/escape.js');
const SNAP = require('../tools/report-snapshot.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const INDEX = read('index.html');
const I18N_FILES = [...INDEX.matchAll(/<script src="(src\/js\/i18n[^"]*\.js)"><\/script>/g)].map(m => m[1]);
const TR = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' }).window.eval(I18N_FILES.map(read).join('\n;\n') + '\n;TRANSLATIONS');
const T = lang => k => (TR[lang][k] !== undefined ? TR[lang][k] : k);
const envOf = (lang, sep) => ({ t: T(lang), esc: escHtml, decimalSep: sep });
const frag = html => new JSDOM('<!doctype html><body>' + html + '</body>').window.document.body;
const cases = L.loadCases();
const run = id => L.run(cases.find(c => c.id === id)).r;

/* UI qatlami (src/ui/explain/app.js::annexHTML) bilan bir xil yo'l — brauzersiz */
const annexBody = (r, spec, lang, sep) => explainHTML(explain(r, spec, { lang, t: T(lang), decimalSep: sep }), { t: T(lang), esc: escHtml }, { print: true });

const REQ = SNAP.REQ;
const GAS = ['excel-gas-p1', 'excel-gas-p2', 'excel-gas-p3'];
const points = ids => ids.map((id, i) => { const spec = cases.find(c => c.id === id).modelSpec; return { id: 'p' + (i + 1), label: `${i + 1}`, snapshot: spec.state, result: E.evaluate(spec), acceptances: {} }; });
const FOOTER = { model: FT.footerModel({ engineVersion: '2.15.0', build: null, template: null, meta: { id: 'calc-test', createdAt: '2026-12-03T10:00:00Z' }, hash: 'a'.repeat(64), env: '' }), qr: '<svg data-qr="1"></svg>' };

function single(lang = 'uz', sep = '.', extra = {}) {
  const env = envOf(lang, sep), S = createSections(env);
  const spec = cases.find(c => c.id === 'excel-gas-p2').modelSpec;          // topilmali etalon nuqta (decision_rule_missing, n_small …)
  const r = E.evaluate(spec);
  return { o: { form: 'calibration_certificate', lang, env, sections: S, requisites: REQ, mode: 'GUM', result: r, snapshot: spec.state, footer: FOOTER, ...extra }, r, spec };
}

test('annex siz: nuqta rejimi barmoq izlari (point-mode.sha256.json) o\'zgarmagan — ko\'p nuqtali hisobot × 4 shakl ham', () => {
  const want = JSON.parse(read('tests/report/point-mode.sha256.json')).hashes;
  const got = SNAP.hashes();
  const bad = [...new Set([...Object.keys(want), ...Object.keys(got)])].filter(k => want[k] !== got[k]);
  assert.deepEqual(bad, []);
  assert.ok(Object.keys(want).some(k => /multi-gas\/calibration_certificate$/.test(k)));
});

test('annex siz / noto\'g\'ri annex — HTML bayt darajasida bir xil; annex bilan — farq faqat ilova bo\'limi (asosiy mazmundan keyin)', () => {
  for (const form of FM.REPORT_FORMS) {
    const { o, r, spec } = single('uz', '.', { form });
    const base = FM.buildReport(o);
    for (const bad of [undefined, null, {}, { kind: 'ai', html: '<p>x</p>' }, { kind: 'explain', html: '' }, { kind: 'explain' }, { kind: 'explain', html: 5 }]) {
      assert.equal(FM.buildReport({ ...o, annex: bad }), base, `${form}: ${JSON.stringify(bad)}`);
    }
    const annex = { kind: 'explain', html: annexBody(r, spec.state, 'uz', '.') };
    const withA = FM.buildReport({ ...o, annex });
    const sec = FM.annexHTML({ annex, env: o.env });
    assert.ok(sec && withA.includes(sec), form);
    assert.equal(withA.replace(sec, ''), base, `${form}: ilova bo'limidan boshqa farq yo'q`);
    // ilova — ramka tanasining oxirida (imzo / me'yoriy havolalardan keyin)
    assert.ok(withA.indexOf(sec) > withA.indexOf('data-report-refs'), form);
  }
});

test('annex bilan: sarlavha, belgi, yangi sahifa (print.css), ramka ichida; pastki qism (<tfoot>), xesh va QR ilovaga bog\'liq emas', () => {
  for (const lang of ['uz', 'ru', 'en']) {
    const { o, r, spec } = single(lang, '.');
    const html = annexBody(r, spec.state, lang, '.');
    const withA = frag(FM.buildReport({ ...o, annex: { kind: 'explain', html } }));
    const base = frag(FM.buildReport(o));
    const sec = withA.querySelector('table.report-frame > tbody.report-frame-body section.report-annex[data-report-annex="explain"]');
    assert.ok(sec, lang + ': ilova ramka tanasi ichida');
    assert.equal(sec.querySelector('[data-report-annex-title]').textContent, TR[lang].rf_annex_explain_title);
    assert.equal(sec.querySelector('[data-report-annex-mark]').textContent, TR[lang].rf_annex_explain_mark);
    assert.equal(sec.querySelector('[data-report-annex-point]'), null, 'bitta nuqtali hisobda nuqta yozuvi yo\'q');
    // mazmun: ustun manba, A / B ulushi, k sababi, topilmalar — ekrandagi model bilan bir xil bandlar
    const codes = [...sec.querySelectorAll('[data-explain-code]')].map(x => x.dataset.explainCode);
    assert.deepEqual(codes, explain(r, spec.state, { t: T(lang) }).items.map(i => i.code));
    for (const c of ['budget_dominant', 'budget_ab', 'k_reason']) assert.ok(codes.includes(c), `${lang}: ${c}`);
    assert.ok(r.findings.length && r.findings.every(f => codes.includes(f.code)), lang + ': topilmalar');
    assert.ok(sec.querySelector('.report-annex-why') && sec.querySelector('.report-annex-fix'), lang + ': why_ / fix_ matnlari');
    assert.equal(sec.querySelector('details, summary'), null, 'bosmada <details> yo\'q');
    // asosiy mazmundan keyin
    const sign = withA.querySelector('[data-report-sign]');
    assert.ok(sign.compareDocumentPosition(sec) & 4, lang + ': imzodan keyin');
    // pastki qism bir xil (xesh, QR, holat) — har sahifada takrorlanadigan <tfoot>
    assert.equal(withA.querySelector('tfoot.report-frame-foot').innerHTML, base.querySelector('tfoot.report-frame-foot').innerHTML);
    assert.ok(withA.querySelector('tfoot.report-frame-foot [data-qr]'));
    assert.equal(withA.querySelector('table.report-frame').dataset.reportStatus, base.querySelector('table.report-frame').dataset.reportStatus);
  }
  const css = read('src/css/print.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.report-doc \.report-annex\s*\{\s*break-before:\s*page;/);
  assert.match(css, /\.report-doc \.report-frame-foot\s*\{\s*display:\s*table-footer-group;/);
  // shrift: ilova matni ≥ 11 pt (print.test.js umumiy qoidasi ham tekshiradi)
  for (const m of css.matchAll(/(\.report-annex[^{]*)\{([^}]*)\}/g)) {
    const pt = /font-size:\s*([\d.]+)pt/.exec(m[2]);
    if (pt) assert.ok(Number(pt[1]) >= 11, m[1]);
  }
});

test('ko\'p nuqtali hisob: "Nuqta N / M uchun" — faqat joriy nuqta; saqlanmagan nuqta — alohida yozuv', () => {
  const env = envOf('uz', '.'), S = createSections(env);
  const pts = points(GAS);
  const rows = summaryRows(pts, false);
  const cur = pts[1];
  const html = annexBody(cur.result, { acceptances: {} }, 'uz', '.');
  const o = { form: 'test_report', lang: 'uz', env, sections: S, requisites: REQ, mode: 'GUM', rows, uniformK: false, footer: FOOTER };
  const doc = frag(FM.buildReport({ ...o, annex: { kind: 'explain', html, point: { i: 2, n: 3 } } }));
  assert.equal(doc.querySelectorAll('section.report-annex').length, 1, 'bitta ilova — barcha nuqtalar uchun emas');
  assert.equal(doc.querySelector('[data-report-annex-point]').textContent, 'Nuqta 2 / 3 uchun');
  const nw = frag(FM.buildReport({ ...o, annex: { kind: 'explain', html, point: { isNew: true, n: 3 } } }));
  assert.equal(nw.querySelector('[data-report-annex-point]').textContent, TR.uz.rf_annex_point_new.replace('{n}', '3'));
  for (const bad of [{ i: 0, n: 3 }, { i: 2 }, { isNew: true }, { i: 'x', n: 3 }]) {
    assert.equal(frag(FM.buildReport({ ...o, annex: { kind: 'explain', html, point: bad } })).querySelector('[data-report-annex-point]'), null, JSON.stringify(bad));
  }
});

test('vergul rejimi (uz, ru): ilovada o\'nlik nuqta yo\'q; sonlar ro\'yxati vergul bilan emas — \';\' bilan ("A tur 62,4 %; B tur …")', () => {
  const QUAM = cases.find(c => c.id === 'quam-a5-calibration');
  const R = {
    gum: run('excel-density'), gas: run('excel-gas-p2'), term: run('excel-term-p1'),
    multivariate: run('jcgm102-9-2-2-guf'), implicit: run('jcgm102-9-5-2-single'),
    regression: E.evaluate({ ...QUAM.modelSpec, evaluation: { mode: 'inverse', y0: 0.0714, p: 2 } }),
    topdown: run('nordtest-tr537-nh4n'), sampling: run('ufs-a1-nitrate-classical'), qualitative: run('aqa-e3-emit-cocaine'),
  };
  const DEC = /\d\.\d/;
  const LIST = /\d\s?%?,\s+(?:[^\s,;()]{1,14}\s*=\s*)?[-−+±]?\d|\d\s?%,\s[^.;]*?\d/;   // "1,23, u = 0,4", "62,4 %, B tur … 37,6 %" (gap — son bilan)
  // me'yoriy havolalar (band raqamlari) son emas — ular localizeNumber dan o'tmaydi (number-format.js)
  // foydalanuvchi matni (manba nomlari «…» ichida, masalan «X1 ~ N(0, 1)») ham tekshiruvga kirmaydi
  const clean = s => s.replace(/«[^»]*»/g, '§').replace(/\[[^\]]*\]/g, '§').replace(/\([^()]*\d{4}[^()]*\)/g, '§').replace(/\b[A-Z]\.\d+(\.\d+)*/g, '§').replace(/§\s?\d+(\.\d+)*/g, '§')
    .replace(/(\d{4}|\b[A-Z]{2,}|[a-z])[,;]? \d+(\.\d+)+(, \d+(\.\d+)*)*/g, '$1 §')       // "JCGM 101:2008 5.7, 5.8, 8.1" (number-format.test.js dagidek)
    .replace(/\(\d+(\.\d+)+\)/g, '§').replace(/\([^()]*\b[A-Z]{2,}[^()]*\)/g, '§');   // "(7.8.6)", "(EA-4/02 5.3)" — band raqami
  let checked = 0;
  for (const lang of ['uz', 'ru']) {
    for (const [name, r] of Object.entries(R)) {
      assert.ok(r && !r.error, name);
      const html = annexBody(r, null, lang, ',');
      const sec = frag(FM.annexHTML({ annex: { kind: 'explain', html, point: { i: 1, n: 5 } }, env: envOf(lang, ',') }));
      const text = clean(sec.textContent.replace(/\s+/g, ' '));
      assert.doesNotMatch(text, DEC, `${lang}/${name}: ${(DEC.exec(text) || [''])[0]} — ${text.slice(Math.max(0, (DEC.exec(text) || {}).index - 40), (DEC.exec(text) || {}).index + 40)}`);
      const m = LIST.exec(text);
      assert.equal(m, null, `${lang}/${name}: …${m ? text.slice(Math.max(0, m.index - 40), m.index + 40) : ''}…`);
      checked++;
    }
  }
  assert.equal(checked, 18);
  // ijobiy nazorat: nuqta rejimida xuddi shu joyda vergul bor (test haqiqatan nimanidir tekshiradi), vergul rejimida — ';'
  const ab = lang => [...frag(annexBody(R.gum, null, lang, lang === 'en' ? '.' : ',')).querySelectorAll('[data-explain-code="budget_ab"]')][0].textContent;
  assert.match(frag(annexBody(R.gum, null, 'uz', '.')).querySelector('[data-explain-code="budget_ab"]').textContent, /\d\.\d %, B tur/);
  assert.match(ab('uz'), /\d,\d %; B tur/);
  assert.match(ab('ru'), /\d,\d %; доля типа B/);
  assert.match(ab('en'), /\d\.\d %, Type B/);           // en — nuqta rejimi, o'zgarmagan
});

test('draftReasons va hisobot holati ilovaga bog\'liq emas (QORALAMA / Yakuniy, RASMIY EMAS)', () => {
  const { o, r, spec } = single('uz', '.');
  const annex = { kind: 'explain', html: annexBody(r, spec.state, 'uz', '.') };
  for (const requisites of [REQ, {}]) {
    const a = { ...o, requisites }, b = { ...a, annex };
    assert.deepEqual(FM.draftReasons(b), FM.draftReasons(a));
    const fa = frag(FM.buildReport(a)), fb = frag(FM.buildReport(b));
    assert.equal(fb.querySelector('table.report-frame').dataset.reportStatus, fa.querySelector('table.report-frame').dataset.reportStatus);
    assert.equal(!!fb.querySelector('[data-report-draft]'), !!fa.querySelector('[data-report-draft]'));
  }
  const pts = points(GAS);
  const env = envOf('uz', '.');
  const m = { form: 'calibration_certificate', lang: 'uz', env, sections: createSections(env), requisites: REQ, mode: 'GUM', rows: summaryRows(pts, false) };
  assert.deepEqual(FM.draftReasons({ ...m, annex: { kind: 'explain', html: '<ul></ul>', point: { i: 1, n: 3 } } }), FM.draftReasons(m));
  // forms.js: draftReasons matnida annex yo'q
  const src = read('src/report/forms.js');
  const fn = src.slice(src.indexOf('export function draftReasons'), src.indexOf('export function draftHTML'));
  assert.doesNotMatch(fn, /annex/);
});

test('src/report/*.js src/ui ni import qilmaydi (ilova mazmunini UI qatlami tayyorlaydi); src/ui/explain — src/report ga bog\'liq, teskarisi emas', () => {
  const files = walk('src/report').filter(f => f.endsWith('.js'));
  assert.ok(files.length >= 10);
  for (const f of files) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const specs = [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)].map(m => m[1]);
    for (const s of specs) assert.doesNotMatch(s, /(^|\/)ui\//, `${f}: ${s}`);
    assert.doesNotMatch(code, /\bUCExplain\b|\bwindow\./, f);
  }
  // UI ko'prigi: annexHTML — ekrandagi bilan bir xil model (explain → explainHTML { print: true })
  const app = read('src/ui/explain/app.js');
  assert.match(app, /annexHTML\(result, spec, opts = \{\}\)/);
  assert.match(app, /explainHTML\(model\(result, spec, opts, ctx\), ctx, \{ print: true \}\)/);
});
