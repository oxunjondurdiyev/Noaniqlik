/* "Fikr bildirish" — sinovchilardan xato / taklif yig'ish (egasi qarori 2026-12-10: sayt test rejimida tarqatiladi).
   Sof model (src/ui/feedback/model.js) — Node'da; oyna markup'i, issue shablonlari va maxfiylik qoidalari — statik.
   Yangi server yo'q: hech narsa avtomatik yuborilmaydi (tarmoq chaqiruvi yo'q — test). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const YAML = require('yaml');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LANGS = ['uz', 'ru', 'en'];
const model = () => import(path.join(ROOT, 'src/ui/feedback/model.js'));
const doc = new JSDOM(read('index.html')).window.document;
const DICT = (() => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  return dom.window.eval(['i18n.js', 'i18n-access.js'].map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
})();
const strip = src => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const INFO = { app: 'abc123def456', engine: '2.24.1', browser: 'Chrome 157.0 (V8)', section: 'app/results', lang: 'uz', viewport: '1440x900' };

test('issueUrl: shablon va oldindan to\'ldirilgan maydonlar; repo va maydon ID lari issue shablonlari bilan bir xil', async () => {
  const M = await model();
  assert.equal(M.FEEDBACK_REPO, 'oxunjondurdiyev/Noaniqlik');
  for (const [kind, k] of Object.entries(M.FEEDBACK_KINDS)) {
    const tpl = YAML.parse(read('.github/ISSUE_TEMPLATE/' + k.template));
    const ids = tpl.body.filter(b => b.id).map(b => b.id);
    assert.ok(ids.includes(k.textField) && ids.includes(k.infoField), kind);
    assert.equal(tpl.body.find(b => b.id === k.textField).validations.required, true);
    // maxfiylik belgisi majburiy
    assert.ok(tpl.body.some(b => b.type === 'checkboxes' && b.attributes.options.every(o => o.required === true)), kind);
    const u = new URL(M.issueUrl({ kind, title: ' Birlik  ko\'rinmaydi ', text: 'B tur jadvali\nbirlik yo\'q', info: INFO }));
    assert.equal(u.origin + u.pathname, 'https://github.com/oxunjondurdiyev/Noaniqlik/issues/new');
    assert.equal(u.searchParams.get('template'), k.template);
    assert.equal(u.searchParams.get('title'), 'Birlik ko\'rinmaydi');
    assert.equal(u.searchParams.get(k.textField), 'B tur jadvali\nbirlik yo\'q');
    assert.equal(u.searchParams.get(k.infoField), 'app: abc123def456\nengine: 2.24.1\nbrowser: Chrome 157.0 (V8)\nsection: app/results\nlang: uz\nviewport: 1440x900');
  }
  // noma'lum tur — xato emas, "bug"
  assert.equal(new URL(M.issueUrl({ kind: 'x', text: 'a' })).searchParams.get('template'), 'bug.yml');
});

test('texnik ma\'lumot: faqat ruxsat ro\'yxati, xavfsiz belgilar; o\'chirilsa — yuborilmaydi', async () => {
  const M = await model();
  assert.deepEqual([...M.INFO_KEYS], ['app', 'engine', 'browser', 'section', 'lang', 'viewport']);
  const dirty = { ...INFO, userAgent: 'Mozilla/5.0 (Windows NT 10.0)', calc: { y: 1 }, browser: 'Chrome<script>', section: 'x'.repeat(80), result: '0.123' };
  assert.deepEqual(M.cleanInfo(dirty), { app: 'abc123def456', engine: '2.24.1', lang: 'uz', viewport: '1440x900' });
  for (const bad of [null, undefined, 'x', [1], 5]) assert.deepEqual(M.cleanInfo(bad), {});
  const off = new URL(M.issueUrl({ kind: 'bug', text: 'matn', info: INFO, includeInfo: false }));
  assert.equal(off.searchParams.get('environment'), null);
  assert.doesNotMatch(M.plainText({ kind: 'bug', text: 'matn', info: INFO, includeInfo: false }, k => k), /engine|fb_info_label/);
});

test('maxfiylik: e-pochta, telefon, STIR / JShShIR ga o\'xshash qator — yuborish to\'xtaydi; o\'lchash sonlari to\'xtatmaydi', async () => {
  const M = await model();
  const cases = [
    ['menga ali@example.uz ga yozing', ['email']],
    ['tel: +998 90 123 45 67', ['phone']],
    ['998901234567 ga qo\'ng\'iroq', ['phone']],
    ['(71) 234-56-78', ['phone']],
    ['STIR 301234567', ['taxid']],
    ['JShShIR 31234567890123', ['taxid']],
  ];
  for (const [s, want] of cases) assert.deepEqual(M.privacyFlags(s), want, s);
  for (const s of ['U = 0,0123456789 mg/kg', 'y = 1.234567890; k = 2', 'n = 10, 20, 30 nuqta', 'ν_eff = 123', 'x = 12345678']) assert.deepEqual(M.privacyFlags(s), [], s);
  assert.deepEqual(M.readiness({ text: '' }), { ok: false, empty: true, flags: [] });
  assert.equal(M.readiness({ text: 'ok', title: 'a@b.uz' }).ok, false, 'sarlavha ham tekshiriladi');
  assert.equal(M.readiness({ text: 'Natija ekrani ochilmadi' }).ok, true);
});

test('uzunlik: sarlavha va matn qirqiladi; URL chegaradan oshmaydi (kirill matnda ham)', async () => {
  const M = await model();
  const n = M.normalize({ title: 'a'.repeat(500), text: 'b'.repeat(9000) });
  assert.equal(n.title.length, M.TITLE_MAX);
  assert.equal(n.text.length, M.TEXT_MAX);
  const url = M.issueUrl({ kind: 'bug', title: 'Я'.repeat(500), text: 'Ж'.repeat(9000), info: INFO });
  assert.ok(url.length <= M.URL_MAX, String(url.length));
  assert.ok(new URL(url).searchParams.get('description').length > 100);
});

test('plainText: nusxa uchun matn — tur, sarlavha, matn, texnik ma\'lumot (yorliqlar tarjimadan)', async () => {
  const M = await model();
  const t = k => DICT.uz[k];
  const s = M.plainText({ kind: 'suggestion', title: 'Grafik', text: 'Eksport PNG', info: INFO }, t);
  assert.equal(s, '[Taklif] Grafik\n\nEksport PNG\n\nTexnik ma\'lumot:\napp: abc123def456\nengine: 2.24.1\nbrowser: Chrome 157.0 (V8)\nsection: app/results\nlang: uz\nviewport: 1440x900');
});

test('mailtoUrl: egasi manzili, mavzu va matn oldindan to\'ldirilgan; uzun matn qisqartiriladi; Telegram kanali', async () => {
  const M = await model();
  assert.equal(M.FEEDBACK_EMAIL, 'oxunjon.durdiyev@mail.ru');
  assert.equal(M.FEEDBACK_TELEGRAM, 'https://t.me/kiberintellekt');
  const t = k => DICT.uz[k];
  const inp = { kind: 'bug', title: 'Grafik', text: 'Eksport PNG', info: INFO };
  const u = M.mailtoUrl(inp, t);
  assert.ok(u.startsWith('mailto:oxunjon.durdiyev@mail.ru?subject='));
  const q = new URLSearchParams(u.split('?')[1]);
  assert.equal(q.get('subject'), '[UncertaintyCalc] [' + DICT.uz.fb_kind_bug + '] Grafik');
  assert.equal(q.get('body'), M.plainText(inp, t));
  const long = M.mailtoUrl({ kind: 'bug', text: 'Ж'.repeat(1999), info: INFO }, t);
  assert.ok(long.length <= M.MAILTO_MAX, String(long.length));
  assert.match(decodeURIComponent(long.split('body=')[1]), /Ж+…/);
  const yml = read('.github/ISSUE_TEMPLATE/config.yml');
  assert.ok(yml.includes('https://t.me/kiberintellekt') && yml.includes('mailto:oxunjon.durdiyev@mail.ru'));
});

test('model va ko\'prik: tarmoq chaqiruvi, brauzer xotirasi, Firebase, innerHTML yo\'q (hech narsa avtomatik yuborilmaydi va saqlanmaydi)', () => {
  const m = strip(read('src/ui/feedback/model.js'));
  assert.ok(!/document|window|navigator|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|firebase/i.test(m));
  const a = strip(read('src/ui/feedback/app.js'));
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|firebase|firestore|innerHTML|insertAdjacentHTML|eval\(|userAgent/i.test(a));
  // texnik ma'lumot faqat qisqa brauzer tavsifidan (to'liq userAgent emas) — src/io/env.js
  assert.match(a, /window\.UCBuild\.environment\(\)/);
});

test('index.html: bitta <dialog id="feedback">, btn-primary yo\'q, inline uslub va onclick yo\'q; ochuvchilar — test belgilari, yuqori panel, profil menyusi', () => {
  const html = read('index.html');
  const d = doc.getElementById('feedback');
  assert.ok(d && d.tagName.toLowerCase() === 'dialog');
  assert.equal(doc.querySelectorAll('#feedback').length, 1);
  assert.equal(d.querySelector('.btn-primary, [data-primary]'), null, 'yangi btn-primary qo\'shilmaydi');
  for (const el of [d, ...d.querySelectorAll('*')]) {
    assert.equal(el.getAttribute('style'), null);
    assert.ok(![...el.attributes].some(at => /^on/i.test(at.name)), el.tagName);
  }
  // Telegram havolasi — model konstantasidan (ko'prik qo'yadi); GitHub havolasi standart holatda o'chiq
  assert.equal(d.querySelector('#fb-telegram').getAttribute('rel'), 'noopener noreferrer');
  assert.equal(d.querySelector('#fb-github').getAttribute('aria-disabled'), 'true');
  assert.equal(d.querySelector('#fb-github').getAttribute('href'), null);
  assert.equal(d.querySelector('#fb-email').getAttribute('aria-disabled'), 'true');
  assert.equal(d.querySelector('#fb-email').getAttribute('href'), null);
  assert.ok(d.querySelector('#fb-include-info').checked);
  assert.deepEqual([...d.querySelectorAll('input[name="fb-kind"]')].map(i => i.value), ['bug', 'suggestion']);
  // ochuvchilar
  const openers = [...doc.querySelectorAll('[data-feedback-open]')];
  assert.ok(openers.length >= 4);
  for (const o of openers) { assert.equal(o.tagName.toLowerCase(), 'button'); assert.equal(o.getAttribute('aria-controls'), 'feedback'); }
  const chip = doc.getElementById('btn-feedback');
  assert.ok(chip.closest('.topbar-right') && chip.hidden && chip.hasAttribute('data-access-note-chip'));
  assert.ok(doc.getElementById('btn-feedback-menu').closest('#profile-menu'));
  assert.ok(doc.getElementById('ic-feedback'));
  // menyu: 9 band o'zgarmagan (yangi band chap menyuga qo'shilmaydi)
  assert.equal(doc.querySelector('#side-nav [data-feedback-open]'), null);
  // skript va uslub ulangan; uslub fayli — faqat tokenlar
  assert.ok(html.includes('<script type="module" src="src/ui/feedback/app.js"></script>'));
  assert.ok(html.includes('<link rel="stylesheet" href="src/css/feedback.css" />'));
  assert.ok(html.indexOf('feedback.css') < html.indexOf('motion.css'), 'motion.css — eng oxirgi uslub fayli');
  assert.doesNotMatch(read('src/css/feedback.css').replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,8}\b|rgba?\(/i);
});

test('i18n: barcha fb_* va test belgisi kalitlari uch tilda; "bepul" / "free" yozilmaydi; test belgisida "rasmiy" ogohlantirish', () => {
  const keys = new Set();
  const html = read('index.html') + read('src/ui/feedback/app.js');
  for (const m of html.matchAll(/(?:data-i18n(?:-ph|-title|-aria)?="|t\(')(fb_[a-z_]*[a-z]|acc_test_[a-z_]*[a-z])['"]/g)) keys.add(m[1]);
  for (const c of ['email', 'phone', 'taxid']) keys.add('fb_flag_' + c);
  for (const k of ['fb_kind_bug', 'fb_kind_suggestion', 'fb_info_label', 'fb_copied', 'fb_copy_manual', 'fb_opened', 'fb_info_off', 'fb_privacy_flag']) keys.add(k);
  assert.ok(keys.size >= 25, String(keys.size));
  for (const l of LANGS) for (const k of keys) {
    assert.ok(typeof DICT[l][k] === 'string' && DICT[l][k].length > 0, `${l}.${k}`);
    assert.doesNotMatch(DICT[l][k], /bepul|tekin|\bfree\b|бесплат|open source|ochiq kod/i, `${l}.${k}`);
  }
  for (const l of LANGS) assert.ok(DICT[l].fb_privacy_flag.includes('{what}'), l);
  assert.match(DICT.uz.acc_test_note, /rasmiy/);
  assert.match(DICT.ru.acc_test_note, /официальн/);
  assert.match(DICT.en.acc_test_note, /official/);
});
