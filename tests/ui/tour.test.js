/* P22-6b (audit 21.11.2026 — UX-16): birinchi kirish yo'riqnomasi.
   Sof model (src/ui/tour/model.js) — Node'da; dialog markup'i va ko'prik — statik (jsdom <dialog>.showModal ni
   qo'llamaydi; haqiqiy brauzerdagi xatti-harakat — `npm run test:screens`, tests/crossbrowser/onboarding-cases.js).
   Hisob yo'q — faqat interfeys. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LANGS = ['uz', 'ru', 'en'];
const doc = new JSDOM(read('index.html')).window.document;
const DICT = (() => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  return dom.window.eval(['i18n.js', 'i18n-shell.js'].map(f => read('src/js/' + f)).join('\n;\n') + '\n;TRANSLATIONS');
})();
const model = () => import(path.join(ROOT, 'src/ui/tour/model.js'));

test('shouldShowTour: faqat Bosh sahifada (dash), belgi yo\'q bo\'lganda; tanishtiruv sahifasi, #lab va takroriy ko\'rsatish — yo\'q', async () => {
  const M = await model();
  assert.equal(M.TOUR_KEY, 'uc_tour_v1');
  assert.equal(M.TOUR_DONE, 'done');
  // birinchi marta Bosh sahifada, belgi yo'q (yoki xotirani o'qib bo'lmadi — null) → ko'rsatiladi
  assert.equal(M.shouldShowTour({ screen: 'dash', stored: null, hash: '' }), true);
  assert.equal(M.shouldShowTour({ screen: 'dash' }), true);
  assert.equal(M.shouldShowTour({ screen: 'dash', stored: '', hash: '#app' }), true);
  assert.equal(M.shouldShowTour({ screen: 'dash', stored: 'boshqa', hash: '#nimadir' }), true, 'faqat aniq "done" qiymati belgi hisoblanadi');
  // belgi bor → yo'q
  assert.equal(M.shouldShowTour({ screen: 'dash', stored: 'done' }), false);
  // tanishtiruv sahifasi (home), ish maydoni (app) va noma'lum ekran → yo'q
  for (const screen of ['home', 'app', 'templates', '', undefined, null]) assert.equal(M.shouldShowTour({ screen, stored: null }), false, String(screen));
  // #lab havolasi → yo'q (hash belgisi bilan ham, belgisiz ham)
  assert.equal(M.shouldShowTour({ screen: 'dash', stored: null, hash: '#lab' }), false);
  assert.equal(M.shouldShowTour({ screen: 'dash', stored: null, hash: 'lab' }), false);
  // xotira ishlamasa (stored doim null): shu seansda bir marta ko'rsatilgach qayta chiqmaydi (holat xotirada — `seen`)
  assert.equal(M.shouldShowTour({ screen: 'dash', stored: null, seen: true }), false);
  // bo'sh / buzuq kirish — xato bermaydi
  for (const bad of [undefined, null, {}, 'x', 0]) assert.equal(M.shouldShowTour(bad), false, String(bad));
});

test('qadamlar: aynan 4 ta (Bosh sahifa → Model → Ma\'lumotlar va B tur → Natija va hisobot); nextStep / prevStep chegaradan chiqmaydi', async () => {
  const M = await model();
  assert.deepEqual(M.TOUR_STEPS.map(s => s.key), ['home', 'model', 'data', 'results']);
  assert.ok(Object.isFrozen(M.TOUR_STEPS) && M.TOUR_STEPS.every(Object.isFrozen));
  assert.deepEqual([0, 1, 2, 3].map(i => M.nextStep(i)), [1, 2, 3, 3]);
  assert.deepEqual([0, 1, 2, 3].map(i => M.prevStep(i)), [0, 0, 1, 2]);
  for (const bad of [-5, 99, NaN, undefined, null, '2', 1.5]) { const n = M.nextStep(bad), p = M.prevStep(bad); assert.ok(n >= 0 && n <= 3 && p >= 0 && p <= 3, String(bad)); }
  assert.deepEqual([0, 1, 2, 3].map(i => [M.isFirstStep(i), M.isLastStep(i)]), [[true, false], [false, false], [false, false], [false, true]]);
  assert.deepEqual([0, 1, 2, 3].map(i => M.stepCounter(i)), ['1 / 4', '2 / 4', '3 / 4', '4 / 4']);
  // ikonkalar — index.html dagi SVG belgilar (rasm yo'q)
  for (const s of M.TOUR_STEPS) assert.ok(doc.getElementById(s.icon) && doc.getElementById(s.icon).tagName.toLowerCase() === 'symbol', s.icon);
  // model sof: DOM / brauzer xotirasi / tarmoq yo'q
  const src = read('src/ui/tour/model.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/document|window|localStorage|sessionStorage|fetch\(|firebase/i.test(src));
});

test('matnlar: uch tilda, har qadam ≤ 2 jumla, qisqa; atamalar docs/GLOSSARY.md shaklida', async () => {
  const M = await model();
  const sentences = s => s.split(/[.!?…](?=\s|$)/).map(x => x.trim()).filter(Boolean).length;
  for (const l of LANGS) {
    for (const s of M.TOUR_STEPS) {
      assert.ok(DICT[l][s.titleKey] && DICT[l][s.textKey], `${l}: ${s.key}`);
      assert.ok(sentences(DICT[l][s.textKey]) <= 2, `${l}.${s.textKey}: ${sentences(DICT[l][s.textKey])} jumla`);
      assert.ok(DICT[l][s.textKey].length <= 240, `${l}.${s.textKey}: ${DICT[l][s.textKey].length} belgi`);
    }
    for (const k of ['tour_back', 'tour_next', 'tour_done', 'tour_skip', 'hm_tour']) assert.ok(DICT[l][k], `${l}.${k}`);
  }
  assert.deepEqual(LANGS.map(l => DICT[l].tour_skip), ["O'tkazib yuborish", 'Пропустить', 'Skip']);
  assert.deepEqual(LANGS.map(l => DICT[l].tour_done), ['Tugatish', 'Завершить', 'Finish']);
  assert.deepEqual(LANGS.map(l => DICT[l].hm_tour), ["Qisqa yo'riqnoma", 'Краткое руководство', 'Quick guide']);
  // mazmun: 1 — "Yangi hisob" yoki "Shablonlar"; 2 — formula va Avtomatik usul; 3 — kuzatuvlar, B tur, birlik; 4 — natija, topilmalar, "Hisobot"
  assert.match(DICT.uz.tour_s1_text, /"Yangi hisob".*"Shablonlar"/);
  assert.match(DICT.uz.tour_s2_text, /formula.*"Avtomatik" usul.*tavsiya qiladi/);
  assert.match(DICT.uz.tour_s3_text, /Kuzatuvlarni jadvalga.*A tur bo'yicha baholash.*B tur manbalarini.*birlik/);
  assert.match(DICT.uz.tour_s4_text, /Natija kartasi.*topilmalar.*noaniqlik byudjeti.*bitta joyda: "Hisobot"/);
  // atamalar (lug'at): uz "A tur" / "B tur", ru «тип A» / «типа B» (lotin harfi), en "Type A" / "Type B"
  assert.match(DICT.ru.tour_s3_text, /по типу A .*типа B /);
  assert.match(DICT.en.tour_s3_text, /Type A evaluation.*Type B sources/);
  assert.match(DICT.ru.tour_s4_text, /бюджет неопределённости/);
  assert.match(DICT.en.tour_s4_text, /uncertainty budget/);
});

test('dialog: bitta <dialog id="tour"> — qadam raqami, sarlavha, matn, "Orqaga", "Keyingi", "O\'tkazib yuborish"; "Keyingi" data-primary emas', () => {
  const d = doc.getElementById('tour');
  assert.equal(d.tagName, 'DIALOG');
  // sahifadagi <dialog> lar: yo'riqnoma va "Fikr bildirish" (src/ui/feedback/, 2026-12-10) — boshqasi qo'shilmagan
  assert.deepEqual([...doc.querySelectorAll('dialog')].map(d => d.id), ['tour', 'feedback']);
  assert.ok(!d.hasAttribute('open'), 'standart holatda yopiq');
  assert.ok(!d.closest('#dash-screen') && !d.closest('#app') && !d.closest('#home-screen'), 'ekranlardan tashqarida (yashirin ekran ichida qolmaydi)');
  assert.equal(d.getAttribute('aria-labelledby'), 'tour-title');
  assert.equal(d.getAttribute('aria-describedby'), 'tour-text');
  const title = doc.getElementById('tour-title');
  assert.equal(title.tagName, 'H2');
  assert.equal(title.getAttribute('tabindex'), '-1', 'ochilganda fokus sarlavhaga qo\'yiladi');
  assert.ok(doc.getElementById('tour-text') && doc.getElementById('tour-count'));
  assert.equal(doc.getElementById('tour-count').getAttribute('translate'), 'no');
  const btns = [...d.querySelectorAll('button')];
  assert.deepEqual(btns.map(b => b.id), ['tour-skip', 'tour-back', 'tour-next']);
  assert.ok(btns.every(b => b.type === 'button'));
  // asosiy tugma qoidasi: dialogda data-primary YO'Q (qadam panellaridagi "bitta [data-primary]" testi buzilmaydi)
  assert.equal(d.querySelectorAll('[data-primary]').length, 0);
  // rasm yo'q — faqat SVG ikonka; inline uslub va inline hodisa yo'q
  assert.equal(d.querySelectorAll('img, video, canvas, [style], [onclick]').length, 0);
  assert.equal(d.querySelector('svg use').id, 'tour-icon');
  // element ustiga qo'yiladigan popover / yorituvchi qatlam yo'q
  assert.ok(!/popover|spotlight|highlight/i.test(d.outerHTML));
  // qayta ko'rsatish: Bosh sahifadagi "Tezkor havolalar" da; chap menyuga band qo'shilmagan (9 band)
  const link = doc.querySelector('#dash-screen .home-links [data-tour-open]');
  assert.equal(link.tagName, 'BUTTON');
  assert.equal(link.querySelector('[data-i18n]').dataset.i18n, 'hm_tour');
  assert.equal(doc.querySelectorAll('#side-nav [data-tour-open]').length, 0);
  assert.equal(doc.querySelectorAll('[data-tour-open]').length, 1);
});

test('ko\'prik: localStorage try/catch ichida; faqat "done" yoziladi (sana yo\'q); Esc = "O\'tkazib yuborish"; fokus sarlavhaga, yopilganda "Yangi hisob" kartasiga', () => {
  const src = read('src/ui/tour/app.js');
  // xotira: o'qish ham, yozish ham try/catch ichida — ishlamasa xato bermaydi
  assert.match(src, /function readStored\(\) \{ try \{ return window\.localStorage\.getItem\(TOUR_KEY\); \} catch \(_\) \{ return null; \} \}/);
  assert.match(src, /function writeDone\(\) \{ try \{ window\.localStorage\.setItem\(TOUR_KEY, TOUR_DONE\); \} catch \(_\) \{/);
  assert.equal((src.match(/localStorage/g) || []).length, 2, 'xotiraga boshqa murojaat yo\'q');
  assert.ok(!/Date|toISOString|firebase|fetch\(|sessionStorage|innerHTML/.test(src), 'sana, tarmoq, Firebase va innerHTML yo\'q');
  // bir seansda bir martadan ko'p chiqmaydi: `seen` xotirada, ochilganda o'rnatiladi va shouldShowTour ga beriladi
  assert.match(src, /let seen = false;/);
  assert.match(src, /function open\(\) \{[\s\S]*?seen = true;[\s\S]*?showModal\(\)[\s\S]*?\$\('tour-title'\)\.focus\(\);/);
  assert.match(src, /shouldShowTour\(\{ screen, stored: readStored\(\), hash: window\.location\.hash, seen \}\)/);
  // Esc (dialogning `cancel` hodisasi), "O'tkazib yuborish" va "Tugatish" — bitta funksiya
  assert.match(src, /d\.addEventListener\('cancel', e => \{ e\.preventDefault\(\); finish\(\); \}\);/);
  assert.match(src, /if \(e\.target\.closest\('#tour-skip'\)\) \{ finish\(\); return; \}/);
  assert.match(src, /if \(isLastStep\(step\)\) finish\(\); else \{ step = nextStep\(step\); render\(\); \}/);
  assert.match(src, /function finish\(\) \{[\s\S]*?writeDone\(\);[\s\S]*?querySelector\('#dash-screen:not\(\.hidden\) \[data-home-new\]'\);\s*if \(card\) card\.focus\(\);/);
  // avtomatik — faqat ekran almashganda (Bosh sahifa); qayta ko'rsatish — havola orqali; til almashsa matn yangilanadi
  assert.match(src, /document\.addEventListener\('screenchange', e => maybeOpen\(e\.detail && e\.detail\.screen\)\);/);
  assert.match(src, /if \(e\.target\.closest\('\[data-tour-open\]'\)\) open\(\);/);
  assert.match(src, /document\.addEventListener\('langchange', \(\) => \{ if \(d\.open\) render\(\); \}\);/);
  // matn — textContent orqali
  assert.match(src, /\$\('tour-title'\)\.textContent = t\(s\.titleKey\);/);
  // ai.html da yo'riqnoma yo'q; index.html da modul ulangan
  assert.ok(!/tour/i.test(read('ai.html')));
  assert.match(read('index.html'), /<script type="module" src="src\/ui\/tour\/app\.js"><\/script>/);
});

test('uslub: tour.css faqat tokenlardan; animatsiya, soya va gradient yo\'q; tugmalar ≥ 44 px (--tap); motion.css oxirgi uslub fayli', () => {
  const css = read('src/css/tour.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css) && !/rgba?\(|hsla?\(/.test(css), 'qattiq yozilgan rang');
  assert.ok(!/animation|transition|@keyframes|box-shadow|gradient/.test(css), 'harakat / soya / gradient yo\'q (prefers-reduced-motion da ham bir xil)');
  assert.match(css, /\.tour-actions \.btn \{ min-height: var\(--tap\); \}/);
  assert.match(css, /\.tour::backdrop \{ background: var\(--c-overlay\); \}/);
  const tokens = read('src/css/tokens.css');
  for (const v of new Set(css.match(/var\((--[a-z0-9-]+)/g).map(x => x.slice(4)))) assert.ok(tokens.includes(v + ':'), `${v} tokeni tokens.css da yo'q`);
  assert.match(tokens, /--tap:\s*44px/);
  const html = read('index.html');
  const pos = f => html.indexOf(`src/css/${f}`);
  assert.ok(pos('tour.css') > pos('home.css') && pos('tour.css') < pos('motion.css'));
});
