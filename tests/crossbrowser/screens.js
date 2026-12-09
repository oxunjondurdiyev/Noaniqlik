#!/usr/bin/env node
/* TESTS/CROSSBROWSER/SCREENS.JS — P16 (Interfeys 2.0): skrinshot va kirish imkoniyati testi (haqiqiy brauzer, Playwright).
   Ekranlar: Model, Ma'lumotlar (P22-1), Natijalar, Kiritish (B tur varag'i), QC, Hisobot, Vizual laboratoriya, AI sahifasi (ai.html) — 390×844, 834×1194, 1440×900;
   qorong'i va yorug' mavzu. Skrinshotlar `--out` papkasiga (CI artifact — egasi kontsept bilan solishtiradi).
   Har bir ekranda AVTOMATIK tekshiruv (birortasi buzilsa — chiqish kodi 1):
     • konsolda xato / sahifa xatosi / CSP buzilishi yo'q (build.json 404 — lokal ishlashda kutilgan holat);
     • gorizontal sahifa surilishi yo'q (ichki scroll qutilari bundan mustasno);
     • bosiladigan elementlar (button, a.btn, select, matn maydoni) ≥ 44 px balandlikda;
     • ko'rinadigan matn kontrasti ≥ 4,5:1 (yirik matn ≥ 3:1) — hisoblangan uslublardan, shaffof fonlar ustma-ust qo'yiladi
       (WCAG 2.1 §1.4.3; o'z tekshiruvchimiz — tashqi kutubxonasiz);
     • klaviatura: Ctrl+K qidiruvni ochadi, Esc yopadi; fokus ko'rinadi (outline).
     • prefers-reduced-motion: reduce da ishlayotgan animatsiya yo'q.
     • P22-3 (audit UX-06, UX-07): "Natija" ekrani uch holatda (tests/crossbrowser/results-cases.js — bitta nuqtali, ko'p nuqtali,
       shablondan), scroll = 0: natija kartasi birinchi ekranda to'liq; telefonda karta va suzuvchi tugma kesishmaydi; topilmalar
       kartadan keyin va byudjetdan oldin (o'ng panelda takrorlanmaydi); "Hisobot" so'zli ko'rinadigan tugma — bitta (qadam
       ko'rsatkichi — stepper — hisobga kirmaydi); "Ko'proq" menyusi klaviatura bilan ishlaydi.
     • P22-4 (audit UX-13): "B tur" qadami uch holatda (tests/crossbrowser/typeb-cases.js — zichlik, termometr, T-01),
       scroll = 0: keng ekranda (≥ 720 px) 5-qator birinchi ekranda; har qatorda u(xᵢ) va birlik (yoki "birlik?");
       telefonda ro'yxat (jadval yo'q); sarlavhada panel-sub yo'q; bitta asosiy tugma; "Ko'proq" menyusi ochiladi / Esc yopadi.
     • Jadval qatori hover holati (--c-row-hover): "B tur" jadvalining HAR BIR qatoriga page.hover(), hisoblangan matn / ikonka
       va fon rangi — kontrast ≥ 4,5:1, rang bo'yicha alohida (asosiy matn, "ν = …" belgisi, ikonkalar) + xira va urg'u
       tokenlari (--c-text-3, --c-green, --c-red …) o'sha haqiqiy hover foni ustida; ikkala mavzuda (≥ 720 px; uch holat).
     • P22-5 (audit UX-12): shablonlar katalogi qobiq ichida (`#tab-templates`) — 1440×900, 1024×768 va 390×844, ikkala mavzu:
       chap menyu ko'rinadi (≥ 980 px) va "Shablonlar" bandi faol; stepper yo'q; gorizontal surish yo'q; filtrlar ishlaydi
       (telefonda <details> ichida); formula o'qiladigan ko'rinishda; `App.showScreen('templates')` mosligi.
     • P22-6b (audit UX-14, UX-16): kirish sahifasi (auditoriya bo'yicha 3 blok) va birinchi kirish yo'riqnomasi (4 qadam) —
       tests/crossbrowser/onboarding-cases.js; alohida toza kontekstlarda. Asosiy ekran testlari `uc_tour_v1 = 'done'` bilan
       boshlanadi (aks holda dialog ularni to'sadi). Faqat shu qism: `--only=onboarding` (uch brauzerda arzon ishlaydi).
     • P22-9: "Tushuntirish" bosma hisobotga ixtiyoriy ilova — tests/crossbrowser/annex-cases.js (uz, 1440×900): oynadagi
       belgi, A4 ko'rinish va bosma emulyatsiyasi (ilova alohida sahifada, pastki qism ko'rinadi). Faqat shu qism: `--only=annex`.
     • P21: "Kragten" byudjet ko'rinishi — tests/crossbrowser/kragten-cases.js (uz — vergul, en — nuqta; 1440×900 va 390×844;
       o'chiq holat). Faqat shu qism: `--only=kragten`.
     • P16b: noaniqlik tasmasidagi MCM gistogrammasi va Vizual laboratoriyadagi solishtirish — tests/crossbrowser/histogram-cases.js
       (1440×900 va 390×844; ikkala mavzu). Faqat shu qism: `--only=histogram`.
     • P24: "Fizik chegara" maydonlari va ko'p chiqishli hisobdagi MCM holati nishoni — tests/crossbrowser/bounds-cases.js
       (1440×900 va 390×844; uz — vergul, en — nuqta). Faqat shu qism: `--only=bounds`.
     • P26: "Saqlangan hisoblar" — toza profil (U-01), besh rejimdan yozuv, ekran (1440×900, 1024×768, 390×844), ochish oqimi —
       tests/crossbrowser/saved-cases.js. Faqat shu qism: `--only=saved`.
     • P27a: chiqishga xos sozlamalar (chiqish tanlovi, har chiqish uchun qaror qoidasi) va "Regressiyadan olish…" oqimi —
       tests/crossbrowser/p27a-cases.js (1440×900 va 390×844; uz — vergul, en — nuqta). Faqat shu qism: `--only=p27a`.
     P27b: oshkormas model (ikki noma'lum) — chiqish tanlovi, noma'lumga xos sozlamalar, avtomatik MCM —
       tests/crossbrowser/p27b-cases.js. Faqat shu qism: `--only=p27b`.
     • XAV-01: CSP buzilishi (`securitypolicyviolation`) — tests/crossbrowser/csp.js: sahifa yuklanishidan oldin ulanadi; HAR BIR
       skrinshotdan keyin ro'yxat bo'sh bo'lishi shart (style-src — alohida xabar; boshqa direktiva ham xato; yagona ma'lum
       istisno — WebKit + Firebase Auth `apis.google.com`). Admin / superadmin (mock sessiya), ro'yxatdan o'tish hisob-fakturasi,
       to'lov oynasi, validation / privacy / terms — tests/crossbrowser/admin-cases.js. Faqat shu qism: `--only=admin`.
   Tashqi so'rovlar bekor qilinadi (tarmoqqa chiqilmaydi).
     node tests/crossbrowser/screens.js [--out=_screens] [--browsers=chromium] [--sizes=390x844,834x1194,1440x900] [--only=main|onboarding|annex|kragten|histogram|bounds|saved|p27a|p27b|admin|csp-selftest] [--root=<boshqa nusxa>] */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.js';
import { RESULT_CASES, VECTOR_CASE, showResults } from './results-cases.js';
import { TYPEB_CASES, showTypeB } from './typeb-cases.js';
import { runOnboarding } from './onboarding-cases.js';
import { runAnnex } from './annex-cases.js';
import { runKragten } from './kragten-cases.js';
import { runHistogram } from './histogram-cases.js';
import { runBounds } from './bounds-cases.js';
import { runSaved } from './saved-cases.js';
import { runP27a } from './p27a-cases.js';
import { runP27b } from './p27b-cases.js';
import { runAdmin } from './admin-cases.js';
import { watchCsp, knownLines } from './csp.js';
import { runCspSelftest } from './csp-selftest.js';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const a = Object.fromEntries(process.argv.slice(2).filter(s => s.startsWith('--')).map(s => { const [k, ...v] = s.slice(2).split('='); return [k, v.join('=') || '1']; }));
// --root: boshqa nusxa (masalan, `git worktree` dagi avvalgi commit) — ko'rinishni oldin / keyin solishtirish uchun (XAV-01)
const ROOT = a.root ? path.resolve(a.root) : REPO;
const OUT = path.resolve(a.out || '_screens');
const browsers = (a.browsers || 'chromium').split(',').map(s => s.trim()).filter(Boolean);
const SIZES = (a.sizes || '390x844,834x1194,1440x900').split(',').map(s => s.split('x').map(Number));
const THEMES = ['dark', 'light'];
const ONLY = a.only || '';                 // '' — hammasi; 'main' — avvalgi ekranlar; 'onboarding' — P22-6b qismi; 'annex' — P22-9 qismi; 'admin' — XAV-01 qismi
if (!['', 'main', 'onboarding', 'annex', 'kragten', 'histogram', 'bounds', 'saved', 'p27a', 'p27b', 'admin', 'csp-selftest'].includes(ONLY)) { console.error(`--only=${ONLY}: main, onboarding, annex, kragten, histogram, bounds, saved, admin yoki csp-selftest bo'lishi kerak`); process.exit(2); }
// Jadval qatori hover fonida o'lchanadigan matn / urg'u tokenlari (tests/ui/contrast.test.js dagi ro'yxat bilan bir xil)
const HOVER_TOKENS = ['--c-text', '--c-text-2', '--c-text-3', '--c-blue', '--c-amber', '--c-green', '--c-green-text', '--c-red', '--c-red-text', '--c-violet'];
const MIN_TAP = 44, MIN_CONTRAST = 4.5, MIN_CONTRAST_LARGE = 3;

/* Brauzer ichida bajariladigan tekshiruvlar */
function auditInPage({ minTap, minContrast, minLarge, scope: scopeSel }) {
  const out = { tap: [], contrast: [], overflow: 0, animations: 0 };
  const visible = el => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false;
    for (let p = el; p; p = p.parentElement) if (p.hidden || getComputedStyle(p).display === 'none') return false;
    return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const scope = (scopeSel && document.querySelector(scopeSel)) || document.querySelector('#auth-screen:not([hidden])') || document.querySelector('#dash-screen:not(.hidden)') || document.querySelector('.cmdk:not([hidden])') || document.querySelector('.typeb-card.is-open') || document.getElementById('app');
  const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' "' + (el.textContent || el.value || '').trim().slice(0, 24) + '"';
  // 1) bosiladigan maydon
  for (const el of scope.querySelectorAll('button, a.btn, a.nav-item, a.menu-item, select, a.home-link, a.auth2-link, input[type="text"], input[type="password"], input[type="tel"], input[type="number"], input[type="search"], input[type="date"], textarea')) {
    if (!visible(el) || el.closest('.report-doc') || el.closest('.data-table')) continue;      // jadval kataklari: nozik ko'rsatkichda 36 px (shell.css)
    const r = el.getBoundingClientRect();
    if (r.height < minTap - 0.5) out.tap.push(name(el) + ' ' + Math.round(r.height) + 'px');
  }
  // 2) kontrast
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; };
  const srgb = c => { const m = c.match(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)/); return m ? [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : Number(m[4])] : null; };
  const col = c => parse(c) || srgb(c);
  const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const lum = c => { const f = v => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (x, y) => { const l1 = lum(x), l2 = lum(y); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const bgOf = el => {
    const layers = [];
    for (let p = el; p; p = p.parentElement) { const c = col(getComputedStyle(p).backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } }
    let base = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    return base;
  };
  const seen = new Set();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || seen.has(el) || !visible(el) || el.closest('svg') || el.closest('[disabled]') || el.closest('.report-doc')) continue;
    seen.add(el);
    const cs = getComputedStyle(el), fg0 = col(cs.color);
    if (!fg0) continue;
    const bg = bgOf(el), fg = over(fg0, bg), r = ratio(fg, bg);
    const size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
    if (r < (large ? minLarge : minContrast) - 0.01) out.contrast.push(name(el) + ' ' + r.toFixed(2));
  }
  // 3) P20 (UX-09): chap menyu bandlari — to'liq ko'rinadi YOKI suriladigan (scrollbar'i ko'rinadigan) quti ichida
  out.nav = [];
  const side = document.querySelector('.side-nav');
  if (side && getComputedStyle(side).display !== 'none' && document.getElementById('app') && !document.getElementById('app').classList.contains('hidden')) {
    for (const el of side.querySelectorAll('.nav-item')) {
      const r = el.getBoundingClientRect();
      if (r.height < 1) continue;
      if (r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && !el.closest('.nav-scroll')) continue;       // qutidan tashqarida va to'liq ko'rinadi
      const box = el.closest('.nav-scroll');
      if (!box) { out.nav.push(name(el) + ' qirqilgan (scroll qutisida emas)'); continue; }
      const b = box.getBoundingClientRect(), cs = getComputedStyle(box);
      const inside = r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5;
      const scrollable = box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(cs.overflowY) && cs.scrollbarWidth !== 'none';
      if (!inside && !scrollable) out.nav.push(name(el) + ' qirqilgan');
    }
    const sb = side.getBoundingClientRect();
    if (sb.bottom > innerHeight + 0.5) out.nav.push('menyu ekrandan chiqib ketgan: ' + Math.round(sb.bottom - innerHeight) + 'px');
  }
  // 4) P20 (UX-05): hech bir atributda "null" / "undefined" matni yo'q
  out.nullAttr = [];
  for (const el of scope.querySelectorAll('[placeholder], [title], [aria-label], [value], [alt]')) {
    for (const a of ['placeholder', 'title', 'aria-label', 'alt']) { const v = el.getAttribute(a); if (v === 'null' || v === 'undefined') out.nullAttr.push(name(el) + ' ' + a + '="' + v + '"'); }
  }
  // P22: ko'rinadigan matnda ham "null" / "undefined" so'zi yo'q (hisobot hujjati ichidagi foydalanuvchi matni bundan mustasno)
  const tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement;
    if (!el || !visible(el) || el.closest('.report-doc') || el.closest('script, style')) continue;
    if (/(^|[\s:=(])(null|undefined|NaN)([\s,.;)]|$)/.test(n.nodeValue)) out.nullAttr.push(name(el) + ' matnda "' + n.nodeValue.trim().slice(0, 30) + '"');
  }
  out.overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
  out.animations = document.getAnimations ? document.getAnimations().filter(x => x.playState === 'running').length : 0;
  return out;
}

const SCREENS = [
  { key: 'model', label: 'Model (1-qadam)', go: async p => { await p.evaluate(() => window.UCShell.goStep('model')); } },
  { key: 'data', label: "Ma'lumotlar (2-qadam)", go: async p => { await p.evaluate(() => window.UCShell.goStep('data')); } },
  { key: 'results', label: 'Natijalar', go: async p => { await p.evaluate(() => window.UCShell.goStep('results')); } },
  { key: 'input', label: 'Kiritish (B tur varag\'i)', go: async p => { await p.evaluate(() => { window.UCShell.goStep('typeb'); document.querySelector('[data-tb-edit]').click(); }); },
    after: async p => { await p.keyboard.press('Escape'); } },
  { key: 'qc', label: 'QC kartasi', go: async p => { await p.evaluate(async () => {
    window.UCShell.go('lab-qc');
    const sel = document.querySelector('[data-lb-qc="select"]');
    if (sel && [...sel.options].some(o => o.value === 'qc:screens')) { sel.value = 'qc:screens'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  }); } },
  { key: 'report', label: 'Hisobot', go: async p => { await p.evaluate(() => window.UCShell.goStep('report')); await p.waitForSelector('#report-preview [data-report-footer]', { timeout: 15000 }); } },
  { key: 'vizlab', label: 'Vizual laboratoriya', go: async p => { await p.evaluate(() => window.UCShell.go('vizlab')); await p.waitForFunction(() => document.getElementById('vizlab-root').children.length > 0, null, { timeout: 15000 }); } },
  // P23b: regressiya ekrani — x₀ ± U natija kartasi (ISO 28037:2026 E.2.2 ma'lumoti; teskari baholash)
  { key: 'regression', label: 'Regressiya (x₀ ± U)', go: async p => { await p.evaluate(() => {
    window.UCShell.go('regression');
    const pts = [[0.101, 0.0950, 0.0022], [0.201, 0.1966, 0.0021], [0.305, 0.3016, 0.0017], [0.501, 0.4983, 0.0017], [1.001, 1.0083, 0.0040], [3.000, 3.0266, 0.0033], [4.001, 4.0466, 0.0049], [5.007, 5.0666, 0.0219]];
    window.UCRegression.setState({ method: 'WLS', unitX: 'N·m', unitY: 'N·m', rows: pts.map(([x, y, uy]) => ({ x: String(x), ux: '', y: String(y), uy: String(uy) })),
      y0: '3.5', uy0: '0.005', uncertaintyMethod: 'gum-consistent', evaluation: { mode: 'inverse', x0: '', ux0: '' } });
    window.UCRegression.calculate();
  }); await p.waitForSelector('#rg-result [data-rg-eval-result]', { timeout: 15000 });
  const txt = await p.evaluate(() => document.getElementById('regression-root').textContent);
  if (/\bnull\b|undefined|NaN/.test(txt)) throw new Error('regressiya ekranida "null" / "undefined" / "NaN" matni'); } },
  // P22-5: shablonlar katalogi — qobiq ichidagi yorliq (menyu, yuqori panel va Ctrl+K saqlanadi)
  { key: 'templates', label: 'Shablonlar katalogi', go: async p => { await p.evaluate(() => window.UCShell.go('templates')); await p.waitForSelector('#tab-templates.active #tpl-catalog [data-tpl-card]', { timeout: 15000 }); } },
  // P16 davomi: Bosh sahifa (so'nggi sessiyalar ro'yxati bilan) va kirish / ro'yxatdan o'tish ekrani
  { key: 'home', label: 'Bosh sahifa', go: async p => { // P26 (Q-26a): "Hisoblash" yozuv yaratmaydi — ro'yxat uchun joriy hisob "Saqlash…" orqali saqlanadi
    await p.evaluate(() => { window.UCSaved.save('gum'); }); await p.waitForSelector('#saved-dialog:not([hidden])'); await p.click('#saved-dialog-ok'); await p.waitForSelector('#saved-dialog', { state: 'hidden' });
    await p.evaluate(() => window.App.showScreen('dash')); await p.waitForSelector('#dash-screen [data-home-session]', { timeout: 15000 }); await p.waitForSelector('#home-foot [data-home-validation]'); },
    after: async p => { await p.evaluate(() => window.App.showScreen('app')); } },
  { key: 'auth', label: 'Kirish', go: async p => { await p.evaluate(() => window.UCAuthScreen.show('login')); await p.waitForSelector('#auth-screen:not([hidden]) #login-user'); },
    after: async p => { await p.evaluate(() => window.UCAuthScreen.hide()); } },
  // Kirish rejimi (src/js/access-mode.js): ochiq test rejimida ro'yxatdan o'tish ko'rsatilmaydi — ekran o'tkazib yuboriladi
  { key: 'auth-register', label: "Ro'yxatdan o'tish", skip: p => p.evaluate(() => !window.UCAccess.policy().registration), go: async p => { await p.evaluate(() => window.UCAuthScreen.show('register')); await p.waitForSelector('#auth-screen:not([hidden]) #reg-inn'); },
    after: async p => { await p.evaluate(() => window.UCAuthScreen.hide()); } },
];

/** Joriy qadamning yagona asosiy tugmasi: pastki paneldagi `[data-primary]`; telefonda u yashirin — suzuvchi tugma (.fab) bosiladi. */
async function primary(page) {
  const btn = page.locator('.tab-panel.active .panel-footer [data-primary]');
  if (await btn.isVisible()) await btn.click(); else await page.click('#fab-primary');
}

/* P22-1 (audit 21.11.2026: UX-01, UX-02, UX-04) — "Maqsad" jadvalidagi 1-bosqich ko'rsatkichlari (avtomatik):
     • Bosh sahifa → "Yangi hisob" → to'g'ridan-to'g'ri Model qadami (sozlash oynasi yo'q); 5 qadam; jadvalda bitta bo'sh qator;
     • shablondan natijagacha bosishlar (ma'lumot kiritishdan tashqari) ≤ 3: "Hisoblash" → "Keyingi: B tur" → "Hisoblash: Natija";
     • har qadamda bitta asosiy tugma (telefonda — suzuvchi tugma), u ko'rinadi. */
const MAX_TEMPLATE_CLICKS = 3;
async function seed(page, bad) {
  await page.click('#btn-home-start');                       // Bosh sahifa
  await page.click('#dash-screen [data-home-new]');          // "Yangi hisob" → Model qadami
  await page.waitForFunction(() => !!(window.UCShell && window.UCLab && window.Calc && window.UCFlow));
  const st = await page.evaluate(() => ({
    app: !document.getElementById('app').classList.contains('hidden'), tab: (document.querySelector('.tab-panel.active') || {}).id,
    setup: !!document.getElementById('welcome-screen') || !!document.getElementById('inp-preset'),
    steps: [...document.querySelectorAll('#stepper [data-step]')].map(b => b.dataset.step).join(' → '),
    params: window.appState.get('params').join(','), rows: document.querySelectorAll('#table-body tr').length,
    focus: document.activeElement && document.activeElement.id,
  }));
  if (!st.app || st.tab !== 'tab-model' || st.setup) bad.push(`"Yangi hisob" Model qadamini ochmadi (${JSON.stringify(st)})`);
  if (st.steps !== 'model → data → typeb → results → report') bad.push('qadamlar: ' + st.steps);
  if (st.params !== 'x' || st.rows !== 1) bad.push(`yangi hisob: parametrlar "${st.params}", qatorlar ${st.rows} (kutilgan: x, 1)`);
  if (st.focus !== 'model-formula') bad.push('yangi hisob: fokus formula maydonida emas (' + st.focus + ')');
  // P22-2: yangi (shablonsiz) hisobda "Usul" qatori — standart Avtomatik, "Ma'lumot turi" savoli; Avtomatik rejim o'zi yorliq
  // almashtirmaydi; "O'zgartirish" → ro'yxat → "Regressiya" mavjud yorliqni ochadi
  for (const msg of await page.evaluate(async () => {
    const out = [];
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const tabNow = () => (document.querySelector('.tab-panel.active') || {}).id;
    const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const row = document.getElementById('method-row');
    if (!shown(row)) return ['usul qatori ko\'rinmaydi'];
    const name = row.querySelector('[data-method-name]');
    if (!name || name.dataset.methodName !== 'AUTO') out.push('usul qatori standart holatda Avtomatik emas');
    if (document.getElementById('model-box').getBoundingClientRect().top < row.getBoundingClientRect().bottom - 0.5) out.push('usul qatori model kartasining tepasida emas');
    if (row.querySelectorAll('[data-method-kind]').length !== 8) out.push('"Ma\'lumot turi" tugmalari 8 ta emas');
    row.querySelector('[data-method-kind="calibration_curve"]').click();
    await wait(60);
    if (tabNow() !== 'tab-model') out.push('Avtomatik rejim o\'zi yorliq almashtirdi: ' + tabNow());
    const sug = document.querySelector('[data-method-suggested]');
    if (!sug || sug.dataset.methodSuggested !== 'REGRESSION' || !shown(document.querySelector('[data-method-go]'))) out.push('tavsiya (Regressiya) yoki "O\'tish" tugmasi ko\'rinmadi');
    document.querySelector('[data-method-kind="calibration_curve"]').click();
    document.querySelector('[data-method-change]').click();
    await wait(60);
    const sel = document.getElementById('method-select');
    if (!shown(sel)) out.push('"O\'zgartirish" ro\'yxatni ochmadi');
    else { sel.value = 'REGRESSION'; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(80); if (tabNow() !== 'tab-regression') out.push('"Regressiya" tanlovi yorliqni ochmadi: ' + tabNow()); }
    window.UCShell.goStep('model');
    window.UCMethod.choose('AUTO');
    await wait(60);
    if (window.appState.get('settings').method !== undefined || window.appState.get('settings').dataKind !== undefined) out.push('Avtomatikka qaytganda interfeys maydonlari tozalanmadi');
    document.getElementById('model-formula').focus();
    return out;
  })) bad.push('P22-2: ' + msg);
  // P — formuladan, N — jadvaldan (haqiqiy klaviatura bilan)
  await page.fill('#model-formula', 'y = a * b');
  await page.keyboard.press('Enter');
  await primary(page);                                         // "Keyingi: Ma'lumotlar"
  await page.click('.meas-input[data-param="a"][data-idx="0"]');
  await page.keyboard.type('1,5');
  await page.keyboard.press('Enter');
  await page.keyboard.type('1,7');
  await page.keyboard.press('Enter');
  const auto = await page.evaluate(() => ({ params: window.appState.get('params').join(','), n: window.appState.get('n'), a: window.appState.get('measurements').a.join('|'),
    rows: document.querySelectorAll('#table-body tr').length, focus: document.activeElement.dataset ? document.activeElement.dataset.idx : '', tab: document.querySelector('.tab-panel.active').id,
    ta: !!window.appState.get('typeA').a }));
  if (auto.tab !== 'tab-data' || auto.params !== 'a,b' || auto.a !== '1.5|1.7|' || auto.n !== 3 || auto.rows !== 3 || auto.focus !== '2' || !auto.ta) bad.push('P / N avtomatik emas: ' + JSON.stringify(auto));
  // shablondan natijagacha: katalog → "Hisoblash" (1) → "Keyingi: B tur" (2) → "Hisoblash: Natija" (3)
  // P22-5: Bosh sahifadagi "Shablonlar" kartasi → katalog qobiq ichida (`#tab-templates`); bosishlar "Hisoblash" dan sanaladi (P22-1)
  await page.evaluate(() => window.App.showScreen('dash'));
  await page.click('#dash-screen [data-home-templates]');
  await page.waitForSelector('#app:not(.hidden) #tab-templates.active [data-tpl-use^="legacy-density@"]');
  if (!(await page.locator('[data-tpl-card^="legacy-density@"] [data-tpl-example]').count())) bad.push('katalog: namuna shablonida "Namuna" belgisi yo\'q');
  let clicks = 0;
  await page.click('[data-tpl-use^="legacy-density@"]'); clicks++;
  await page.waitForSelector('#tab-data.active');
  await primary(page); clicks++;
  await page.waitForSelector('#tab-typeb.active');
  await primary(page); clicks++;
  await page.waitForSelector('#tab-results.active');
  const done = await page.evaluate(() => { const r = window.appState.get('combined'); return !!r && Number.isFinite(r.y) && r.U > 0; });
  if (!done) bad.push('shablondan natijaga yetilmadi');
  if (clicks > MAX_TEMPLATE_CLICKS) bad.push(`shablondan natijagacha ${clicks} bosish (≤ ${MAX_TEMPLATE_CLICKS} bo'lishi kerak)`);
  // o'quv QC qatori (faqat skrinshot uchun; brauzer konteksti test tugagach yo'q qilinadi)
  await page.evaluate(async () => {
    await window.UCLab.ready;
    const S = await import('/src/storage/index.js');
    const db = await new S.LocalAdapter().open();
    const mk = v => ({ date: '2026-11-01', run: '', values: [v] });
    await S.saveRegistry(db, { id: 'qc:screens', kind: 'qc', name: 'QC (skrinshot namunasi)', unit: 'µg/L', type: 'imr', target: { mean: 100, s: 2 },
      points: [100.4, 99.1, 101.2, 98.7, 100.9, 102.3, 102.6, 102.8, 103.1, 99.5, 104.6, 95.2, 100.3, 101.1, 104.4, 104.9, 107.1].map(mk) }, { role: 'guest', reason: 'screens' });
    await window.UCLab.reload();
  });
}

async function run(name, playwright, server) {
  const problems = [], rows = [];
  const launch = {};
  if (name === 'chromium' && process.env.UC_CHROMIUM_PATH) launch.executablePath = process.env.UC_CHROMIUM_PATH;
  const browser = await playwright[name].launch(launch);
  try {
    // P22-6b: kirish sahifasi va yo'riqnoma — alohida toza kontekstlarda (yo'riqnoma belgisi yo'q)
    // P22-9: "Tushuntirish" ilovasi — A4 ko'rinish va bosma emulyatsiyasi (uz, 1440×900)
    // XAV-01: CSP kuzatuvchisining salbiy nazorati — har doim birinchi (istisno juda keng bo'lsa, qolgan natijalarga ishonib bo'lmaydi)
    if (ONLY === '' || ONLY === 'csp-selftest') await runCspSelftest({ browser, server, name, out: OUT, problems, rows });
    if (ONLY === '' || ONLY === 'admin') await runAdmin({ browser, server, name, out: OUT, problems, rows });
    if (ONLY === '' || ONLY === 'annex') await runAnnex({ browser, server, name, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    if (ONLY === '' || ONLY === 'kragten') await runKragten({ browser, server, name, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    if (ONLY === '' || ONLY === 'histogram') await runHistogram({ browser, server, name, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    if (ONLY === '' || ONLY === 'bounds') await runBounds({ browser, server, name, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    if (ONLY === '' || ONLY === 'saved') await runSaved({ browser, server, name, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    if (ONLY === '' || ONLY === 'p27a') await runP27a({ browser, server, name, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    if (ONLY === '' || ONLY === 'p27b') await runP27b({ browser, server, name, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    if (ONLY === '' || ONLY === 'onboarding') await runOnboarding({ browser, server, name, sizes: SIZES, themes: THEMES, out: OUT, problems, rows, auditInPage, limits: { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE } });
    for (const [w, h] of (ONLY === '' || ONLY === 'main' ? SIZES : [])) for (const theme of THEMES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      // P22-6b: asosiy ekran testlari yo'riqnoma ko'rsatilgan holatdan boshlanadi (uc_tour_v1 = 'done') — dialog ularni to'smaydi
      await ctx.addInitScript(t => { try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', 'uz'); localStorage.setItem('uc_tour_v1', 'done'); } catch (_) { /* */ } }, theme);
      const csp = await watchCsp(ctx, { name, problems, where: `${w}x${h}-${theme}` });      // XAV-01: har skrinshotdan keyin tekshiriladi
      const page = csp.watch(await ctx.newPage());
      const errors = [];
      await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
      page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
      csp.onConsole(page, errors);      // ma'lum istisnolar — csp.js (yagona joy)
      await page.goto(server.url + '/index.html', { waitUntil: 'load' });
      // Ochilish qoidasi (egasi qarori 2026-11-23): toza brauzer → tanishtiruv sahifasi; "Kalkulyatorni ochish" dan keyin
      // qayta yuklash → Bosh sahifa (uc_seen_dash); keyin yana tanishtiruv sahifasiga #home orqali
      const shown = () => page.evaluate(() => ['home-screen', 'dash-screen', 'app'].filter(id => !document.getElementById(id).classList.contains('hidden')).join(','));
      if (await shown() !== 'home-screen') problems.push(`${name} ${w}x${h}-${theme}: toza brauzer tanishtiruv sahifasidan ochilmadi (${await shown()})`);
      await page.click('#btn-home-start');
      await page.reload({ waitUntil: 'load' });
      if (await shown() !== 'dash-screen') problems.push(`${name} ${w}x${h}-${theme}: "Kalkulyatorni ochish" dan keyin qayta yuklashda Bosh sahifa ochilmadi (${await shown()})`);
      await page.goto(server.url + '/index.html', { waitUntil: 'load' });
      await page.evaluate(() => window.App.showScreen('home'));
      const flow = [];
      await seed(page, flow);
      const tag = `${w}x${h}-${theme}`;
      for (const msg of flow) problems.push(`${name} ${tag}: ${msg}`);
      // P20 (UX-07, UX-08): bildirishnoma — bir vaqtda bitta, aria-live; pastki amal paneli jadvalning oxirgi qatorini yopmaydi
      for (const msg of await page.evaluate(async () => {
        const bad = [];
        window.showToast('birinchi', 'info'); window.showToast('ikkinchi', 'success');
        const box = document.getElementById('toast-container'), list = box.querySelectorAll('.toast');
        if (list.length !== 1 || !/ikkinchi/.test(list[0].textContent)) bad.push('bildirishnoma: ' + list.length + ' ta (bitta bo\'lishi kerak)');
        if (box.getAttribute('aria-live') !== 'polite') bad.push('bildirishnoma: aria-live="polite" yo\'q');
        const tr = list[0].getBoundingClientRect(), nav = document.querySelector('.bottom-nav');
        if (nav && getComputedStyle(nav).display !== 'none' && tr.bottom > nav.getBoundingClientRect().top) bad.push('bildirishnoma pastki navigatsiyani yopadi');
        if (tr.right > innerWidth || tr.left < 0) bad.push('bildirishnoma ekrandan chiqadi');
        list[0].remove();
        // P22-1: har qadamda BITTA ko'rinadigan asosiy tugma (desktop — pastki panel, telefon — suzuvchi tugma), matni bo'sh emas
        const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
        for (const key of ['model', 'data', 'typeb', 'results', 'report']) {
          window.UCShell.goStep(key);
          await new Promise(r => setTimeout(r, 60));
          const inPanel = [...document.querySelectorAll('#tab-' + key + ' .panel-footer [data-primary]')].filter(shown), fab = document.getElementById('fab-primary');
          const all = inPanel.concat(shown(fab) ? [fab] : []);
          if (all.length !== 1) bad.push(key + ': asosiy tugmalar soni ' + all.length + ' (bitta bo\'lishi kerak)');
          else if (!all[0].textContent.trim()) bad.push(key + ': asosiy tugma matni bo\'sh');
          else { const r = all[0].getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight + 0.5) bad.push(key + ': asosiy tugma ekranda ko\'rinmaydi'); }
        }
        window.UCShell.goStep('data');
        await new Promise(r => setTimeout(r, 50));
        const foot = document.querySelector('#tab-data .panel-footer'), cells = document.querySelectorAll('#table-body .meas-input');
        const last = cells[cells.length - 1];
        last.focus();                                             // klaviatura bilan oxirgi katakka o'tish
        await new Promise(r => setTimeout(r, 50));
        const sticky = getComputedStyle(foot).display !== 'none' && getComputedStyle(foot).position === 'sticky';
        const fr = foot.getBoundingClientRect(), lr = last.getBoundingClientRect();
        if (sticky && lr.bottom > fr.top + 0.5 && lr.top < fr.bottom) bad.push('amal paneli fokuslangan oxirgi katakni yopadi');
        window.scrollTo(0, document.documentElement.scrollHeight);
        await new Promise(r => setTimeout(r, 50));
        const rows = document.querySelectorAll('#table-body tr, #table-foot tr'), row = rows[rows.length - 1].getBoundingClientRect(), f2 = foot.getBoundingClientRect();
        if (sticky && row.bottom > f2.top + 0.5) bad.push('amal paneli jadvalning oxirgi qatorini yopadi (' + Math.round(row.bottom - f2.top) + 'px)');
        // telefonda: sahifa oxirigacha surilganda suzuvchi tugma mazmunning oxirgi elementini yopmaydi
        const fab = document.getElementById('fab-primary');
        if (!sticky && fab && !fab.hidden && getComputedStyle(fab).display !== 'none') {
          const panel = document.getElementById('tab-data'), kids = [...panel.children].filter(el => el.getBoundingClientRect().height > 0);
          const end = kids[kids.length - 1].getBoundingClientRect(), fb = fab.getBoundingClientRect();
          if (end.bottom > fb.top + 0.5) bad.push('suzuvchi tugma mazmunning oxirini yopadi (' + Math.round(end.bottom - fb.top) + 'px)');
        }
        window.scrollTo(0, 0);
        return bad;
      })) problems.push(`${name} ${tag}: ${msg}`);
      // P22-2 (audit UX-03): menyu — ko'pi bilan 9 band, 3 guruh; keng ekranda AYLANTIRISHSIZ to'liq sig'adi; Model qadamida
      // "Usul" qatori (standart — Avtomatik; Avtomatik rejim o'zi yorliq almashtirmaydi; tanlov mavjud yorliqni ochadi)
      for (const msg of await page.evaluate(async () => {
        const bad = [];
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const tabNow = () => (document.querySelector('.tab-panel.active') || {}).id;
        const side = document.querySelector('.side-nav'), box = side && side.querySelector('.nav-scroll');
        const all = side ? [...side.querySelectorAll('.nav-item')] : [];
        if (all.length !== 9) bad.push('menyu bandlari soni ' + all.length + ' (9 bo\'lishi kerak)');
        if (side && side.querySelectorAll('.nav-group').length !== 3) bad.push('menyu guruhlari soni 3 emas');
        if (side && getComputedStyle(side).display !== 'none') {
          const vis = all.filter(el => el.getBoundingClientRect().height > 0);
          if (vis.length > 9 || vis.length < 8) bad.push('ko\'rinadigan menyu bandlari: ' + vis.length);
          if (innerWidth >= 980 && innerHeight >= 900) {
            if (box.scrollHeight > box.clientHeight) bad.push('menyu aylantirishsiz sig\'madi: scrollHeight ' + box.scrollHeight + ' > clientHeight ' + box.clientHeight);
            for (const el of vis) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight + 0.5) bad.push('menyu bandi ekrandan tashqarida: ' + el.textContent.trim().slice(0, 24)); }
          }
          if (side.querySelector('a[href*="validation-report"]')) bad.push('"Validatsiya hisoboti" menyuda qolgan');
        }
        window.UCShell.goStep('model');
        await wait(60);
        const row = document.getElementById('method-row');
        const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        if (!shown(row)) { bad.push('usul qatori ko\'rinmaydi'); return bad; }
        // bu yerda hisob shablondan (legacy-density): usul shablondan olingan va QULFLANGAN
        if (row.dataset.methodMode !== 'template' || row.querySelector('[data-method-change]') || document.getElementById('method-select')) bad.push('shablonda usul qulflanmagan');
        if (window.UCMethod.choose('REGRESSION') !== false || tabNow() !== 'tab-model') bad.push('shablonda usul o\'zgartirildi');
        if (document.getElementById('model-box').getBoundingClientRect().top < row.getBoundingClientRect().bottom - 0.5) bad.push('usul qatori model kartasining tepasida emas');
        // eski kalit va menyu bandlari ishlaydi
        window.UCShell.go('topdown'); await wait(60);
        if (tabNow() !== 'tab-topdown') bad.push('UCShell.go(\'topdown\') ishlamadi');
        window.UCShell.go('lab-quality'); await wait(80);
        const lb = [...document.querySelectorAll('#tab-lab [data-lb-tab]')].map(b => b.dataset.lbTab).join(',');
        if (tabNow() !== 'tab-lab' || lb !== 'pt,validation') bad.push('"Malaka sinovlari va validatsiya" ichki yorliqlari: ' + lb);
        window.UCShell.go('lab-control'); await wait(80);
        const lc = [...document.querySelectorAll('#tab-lab [data-lb-tab]')].map(b => b.dataset.lbTab).join(',');
        if (lc !== 'qc,standards,cmc') bad.push('"QC va etalonlar" ichki yorliqlari: ' + lc);
        const act = document.querySelector('.side-nav .nav-item.active');
        if (getComputedStyle(side).display !== 'none' && (!act || act.dataset.nav !== 'lab-control')) bad.push('laboratoriya bandi faol emas');
        window.UCShell.goStep('model'); await wait(60);
        if (document.querySelector('.side-nav .nav-item.active')) bad.push('GUM ish oqimida menyu bandi faol (faqat stepper bo\'lishi kerak)');
        // "Yangi hisob" tasdig'i — ilova ichidagi dialog: fokus "Bekor qilish" da, Esc yopadi, hisob saqlanadi
        const before = JSON.stringify(window.appState.get('measurements'));
        window.UCShell.runAction('new'); await wait(80);
        const dlg = document.getElementById('confirm-new'), cancel = document.getElementById('confirm-new-cancel');
        if (dlg.hidden) bad.push('"Yangi hisob" tasdiq dialogi ochilmadi');
        else {
          if (document.activeElement !== cancel) bad.push('tasdiq dialogida fokus "Bekor qilish" da emas');
          const r = dlg.querySelector('.confirm-panel').getBoundingClientRect();
          if (r.left < 0 || r.right > innerWidth + 0.5 || r.top < 0 || r.bottom > innerHeight + 0.5) bad.push('tasdiq dialogi ekranga sig\'madi');
          for (const b of dlg.querySelectorAll('button')) if (b.getBoundingClientRect().height < 44) bad.push('tasdiq dialogi tugmasi < 44 px');
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(60);
          if (!dlg.hidden) bad.push('Esc tasdiq dialogini yopmadi');
          if (JSON.stringify(window.appState.get('measurements')) !== before) bad.push('bekor qilinganda hisob o\'zgardi');
        }
        return bad;
      })) problems.push(`${name} ${tag}: P22-2: ${msg}`);
      for (const s of SCREENS) {
        const id = `${name} ${s.key} ${tag}`;
        if (s.skip && await s.skip(page)) continue;
        try {
          await page.mouse.move(0, 0);     // P22-4: oldingi bosishdan qolgan hover holati o'lchovga ta'sir qilmaydi
          await s.go(page);
          await page.waitForTimeout(350);
          await page.screenshot({ path: path.join(OUT, `${name}-${s.key}-${tag}.png`) });
          const au = await page.evaluate(auditInPage, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
          if (au.tap.length) problems.push(`${id}: < ${MIN_TAP}px: ${au.tap.slice(0, 6).join('; ')}${au.tap.length > 6 ? ` (+${au.tap.length - 6})` : ''}`);
          if (au.contrast.length) problems.push(`${id}: kontrast: ${au.contrast.slice(0, 6).join('; ')}${au.contrast.length > 6 ? ` (+${au.contrast.length - 6})` : ''}`);
          if (au.overflow > 1) problems.push(`${id}: gorizontal surilish ${au.overflow}px`);
          if (au.nav && au.nav.length) problems.push(`${id}: chap menyu: ${au.nav.slice(0, 4).join('; ')}`);
          if (au.nullAttr && au.nullAttr.length) problems.push(`${id}: ${au.nullAttr.slice(0, 4).join('; ')}`);
          if (au.animations) problems.push(`${id}: prefers-reduced-motion da ${au.animations} ta animatsiya ishlayapti`);
          rows.push({ screen: s.key, size: `${w}x${h}`, theme, tap: au.tap.length, contrast: au.contrast.length, overflow: au.overflow });
          if (s.after) await s.after(page);
        } catch (e) { problems.push(`${id}: ${String(e && e.message || e).split('\n')[0]}`); }
      }
      // P22-5: shablonlar katalogi — qobiq ichida; filtrlar; o'qiladigan formula; moslik (showScreen('templates'))
      {
        const id = `${name} templates ${tag}`;
        const catalogCheck = () => page.evaluate(async () => {
          const bad = [];
          const wait = ms => new Promise(r => setTimeout(r, ms));
          const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
          const cards = () => [...document.querySelectorAll('#tpl-catalog [data-tpl-card]')];
          const panel = document.getElementById('tab-templates');
          if (!panel.classList.contains('active') || document.getElementById('app').classList.contains('hidden')) return { bad: ['katalog yorlig\'i ochilmadi'] };
          if (document.getElementById('templates-screen')) bad.push('#templates-screen qolgan');
          const side = document.querySelector('.side-nav'), sideOn = side && getComputedStyle(side).display !== 'none';
          if (innerWidth >= 980 && !(sideOn && shown(side))) bad.push('chap menyu ko\'rinmaydi');
          const act = [...document.querySelectorAll('.side-nav .nav-item.active')];
          if (act.length !== 1 || act[0].dataset.nav !== 'templates' || act[0].getAttribute('aria-current') !== 'page') bad.push('menyuda "Shablonlar" bandi faol emas');
          if (document.querySelectorAll('.side-nav .nav-item').length !== 9) bad.push('menyu 9 band emas');
          if (shown(document.getElementById('stepper'))) bad.push('GUM stepper\'i katalogda ko\'rinadi');
          if (shown(document.getElementById('fab-primary'))) bad.push('suzuvchi asosiy tugma katalogda ko\'rinadi');
          if (document.getElementById('tpl-btn-back') || panel.querySelector('.lang-switcher')) bad.push('"Orqaga" yoki ichki til tanlovi qolgan');
          if (panel.querySelector('.tpl-toolbar [data-open-data]') || [...panel.querySelectorAll('.tpl-toolbar [data-open-lab]')].some(b => !b.hasAttribute('data-ai-setup'))) bad.push('asboblar qatorida "Sozlamalar" / "Ma\'lumotlar" tugmasi qolgan');
          if (!shown(document.querySelector('.topbar')) || !shown(document.getElementById('btn-cmdk'))) bad.push('yuqori panel / qidiruv ko\'rinmaydi');
          const total = cards().length;
          if (total !== 45) bad.push('kartalar soni ' + total + ' (45 kutilgan)');
          // o'qiladigan formula; xom matn atributda
          const f = document.querySelector('[data-tpl-card^="T-01@"] .tpl-card-formula');
          if (!f || f.innerHTML !== 'σ = F / (π · d<sub>0</sub><sup>2</sup> / 4)' || f.dataset.formulaRaw !== 'σ = F / (pi * d0^2 / 4)') bad.push('T-01 formulasi: ' + (f ? f.innerHTML : 'yo\'q'));
          // karta: uzun validatsiya matni ko'rinmaydi ("Batafsil" yopiq); ixcham belgi bor
          const c1 = document.querySelector('[data-tpl-card^="T-01@"]');
          if ([...document.querySelectorAll('#tpl-catalog details.tpl-more')].some(d => d.open) || [...c1.querySelectorAll('.tpl-validation')].some(v => !v.closest('details.tpl-more'))) bad.push('"Batafsil" standart holatda ochiq');
          if (!shown(c1.querySelector('[data-tpl-vchip]')) || !shown(c1.querySelector('[data-tpl-mode]'))) bad.push('ixcham validatsiya / usul belgisi ko\'rinmaydi');
          const dens = document.querySelector('[data-tpl-card^="legacy-density@"] [data-tpl-vchip]');
          if (!dens || dens.dataset.tplVchip !== 'verified') bad.push('legacy-density: "Manba bilan mos" belgisi yo\'q');
          for (const c of cards().slice(0, 6)) { const r = c.getBoundingClientRect(); if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push('karta ekrandan chiqadi: ' + c.dataset.tplCard); }
          // filtrlar: keng ekranda ochiq panel; telefonda <details> ("Filtrlar (n)"), standart holatda yopiq
          const box = document.getElementById('tpl-filters');
          const compact = innerWidth < 720;
          let det = box.querySelector('details[data-tpl-filters]');
          if (compact !== !!det) bad.push(compact ? 'telefonda filtrlar <details> ichida emas' : 'keng ekranda filtrlar <details> ichida');
          if (det) { if (det.open) bad.push('telefonda filtrlar standart holatda ochiq'); if (!/\(0\)/.test(det.querySelector('summary').textContent)) bad.push('filtrlar sarlavhasi: ' + det.querySelector('summary').textContent); det.open = true; await wait(40); }
          if (box.querySelectorAll('fieldset[data-tpl-facet] > legend').length !== 4) bad.push('filtr guruhlari 4 ta emas');
          if (box.querySelector('[data-tpl-filter-clear]')) bad.push('"Filtrlarni tozalash" filtr tanlanmagan holda ko\'rinadi');
          const chip = (k, v) => box.querySelector(`[data-tpl-filter="${k}"][data-value="${v}"]`);
          for (const b of box.querySelectorAll('[data-tpl-filter]')) { if (shown(b) && b.getBoundingClientRect().height < 43.5) bad.push('filtr tugmasi < 44 px: ' + b.textContent.trim()); }
          if (!chip('status', 'APPROVED').disabled || !shown(chip('status', 'APPROVED'))) bad.push('soni 0 qiymat: ko\'rinadi va disabled bo\'lishi kerak');
          // P19 (ISO 19036:2019): mikrobiologiya BETA emas — filtrda BETA belgisi bo'lmasligi kerak
          if (chip('mode', 'MICROBIOLOGY').querySelector('[data-tpl-beta]')) bad.push('mikrobiologiya: P19 dan keyin BETA belgisi qolgan');
          const n = Number(chip('mode', 'TOP_DOWN').querySelector('.tpl-chip-n').textContent);
          chip('mode', 'TOP_DOWN').click(); await wait(60);
          if (cards().length !== n || n !== 4) bad.push(`Top-down filtri: ${cards().length} karta (soni ${n})`);
          if (chip('mode', 'TOP_DOWN').getAttribute('aria-pressed') !== 'true' || document.activeElement !== chip('mode', 'TOP_DOWN')) bad.push('filtr tugmasi: aria-pressed / fokus saqlanmadi');
          if ([...document.querySelectorAll('#tpl-catalog [data-section]')].some(s => !s.querySelector('[data-tpl-card]'))) bad.push('bo\'sh bo\'lim chiqdi');
          det = box.querySelector('details[data-tpl-filters]');
          if (det && (!det.open || !/\(1\)/.test(det.querySelector('summary').textContent))) bad.push('telefonda filtr tanlangach panel yopildi yoki soni yangilanmadi');
          // qidiruv + filtr (VA) → bo'sh natija: xabar + "Filtrlarni tozalash" (hammasini tiklaydi)
          const search = document.getElementById('tpl-search');
          search.value = '10180'; search.dispatchEvent(new Event('input', { bubbles: true })); await wait(60);
          const empty = document.querySelector('#tpl-catalog [data-tpl-empty]');
          if (!empty || cards().length) bad.push('bo\'sh natija holati chizilmadi');
          else if (empty.querySelector('[data-tpl-filter-clear]').textContent !== 'Qidiruv va filtrlarni tozalash') bad.push('bo\'sh natija tugmasi yozuvi: ' + empty.querySelector('[data-tpl-filter-clear]').textContent);
          if (document.querySelector('#tab-templates .panel-sub')) bad.push('sarlavhada panel-sub qolgan');
          else { empty.querySelector('[data-tpl-filter-clear]').click(); await wait(60); if (cards().length !== total || search.value) bad.push('"Filtrlarni tozalash" katalogni tiklamadi'); }
          if (document.getElementById('tpl-filters').querySelector('[data-tpl-filter-clear]')) bad.push('tozalangach "Filtrlarni tozalash" qolgan');
          // filtr holati saqlanmaydi
          if (location.hash || location.search || Object.keys(localStorage).some(k => /filter|tpl_f/i.test(k))) bad.push('filtr holati URL / localStorage ga yozilgan');
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          window.scrollTo(0, 0);
          return { bad, cards: total };
        });
        try {
          // moslik: eski chaqiruv App.showScreen('templates') Bosh sahifadan ham katalog yorlig'ini ochadi
          await page.evaluate(() => { window.UCShell.goStep('model'); window.App.showScreen('dash'); window.App.showScreen('templates'); });
          await page.waitForSelector('#app:not(.hidden) #tab-templates.active #tpl-catalog [data-tpl-card]', { timeout: 15000 });
          const m = await catalogCheck();
          for (const msg of m.bad) problems.push(`${id}: ${msg}`);
          // telefon: filtrlar ochiq holatda skrinshot (PR uchun) va tekshiruv
          if (w < 720) {
            await page.evaluate(() => { document.querySelector('#tpl-filters details').open = true; window.scrollTo(0, 0); });
            await page.waitForTimeout(150);
            await page.screenshot({ path: path.join(OUT, `${name}-templates-filters-${tag}.png`) });
            const au = await page.evaluate(auditInPage, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
            if (au.tap.length) problems.push(`${id} (filtrlar ochiq): < ${MIN_TAP}px: ${au.tap.slice(0, 6).join('; ')}`);
            if (au.contrast.length) problems.push(`${id} (filtrlar ochiq): kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
            if (au.overflow > 1) problems.push(`${id} (filtrlar ochiq): gorizontal surilish ${au.overflow}px`);
            await page.evaluate(() => { document.querySelector('#tpl-filters details').open = false; });
          }
          // 1024×768 (keng ekran oqimida bir marta): menyu ko'rinadi, gorizontal surish yo'q
          if (w >= 1440) {
            await page.setViewportSize({ width: 1024, height: 768 });
            await page.waitForTimeout(250);
            await page.screenshot({ path: path.join(OUT, `${name}-templates-1024x768-${theme}.png`) });
            const m2 = await catalogCheck();
            for (const msg of m2.bad) problems.push(`${name} templates 1024x768-${theme}: ${msg}`);
            const au = await page.evaluate(auditInPage, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
            if (au.tap.length) problems.push(`${name} templates 1024x768-${theme}: < ${MIN_TAP}px: ${au.tap.slice(0, 6).join('; ')}`);
            if (au.contrast.length) problems.push(`${name} templates 1024x768-${theme}: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
            if (au.overflow > 1) problems.push(`${name} templates 1024x768-${theme}: gorizontal surilish ${au.overflow}px`);
            if (au.nav && au.nav.length) problems.push(`${name} templates 1024x768-${theme}: chap menyu: ${au.nav.slice(0, 4).join('; ')}`);
            if (au.nullAttr && au.nullAttr.length) problems.push(`${name} templates 1024x768-${theme}: ${au.nullAttr.slice(0, 4).join('; ')}`);
            rows.push({ screen: 'templates', size: '1024x768', theme, tap: au.tap.length, contrast: au.contrast.length, overflow: au.overflow, cards: m2.cards });
            await page.setViewportSize({ width: w, height: h });
            await page.waitForTimeout(150);
          }
          await page.evaluate(() => window.UCShell.goStep('model'));
        } catch (e) { problems.push(`${id}: ${String(e && e.message || e).split('\n')[0]}`); }
      }
      // P22-3: "Natija" ekrani — qabul mezonlari (uch holat; har biri scroll = 0 da o'lchanadi)
      for (const c of RESULT_CASES) {
        const id = `${name} results-${c.key} ${tag}`;
        try {
          await c.load(page);
          await showResults(page);
          await page.screenshot({ path: path.join(OUT, `${name}-results-${c.key}-${tag}.png`) });
          const m = await page.evaluate(async points => {
            const bad = [];
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const root = document.getElementById('results-content');
            const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
            const hero = root.querySelector('[data-hero]');
            const hr = hero.getBoundingClientRect();
            if (hr.top < 0 || hr.bottom > innerHeight + 0.5) bad.push(`natija kartasi birinchi ekranga sig'madi (pastki chet ${Math.round(hr.bottom)} > ${innerHeight})`);
            const fab = document.getElementById('fab-primary');
            const fabOn = shown(fab) && !fab.hidden;
            if (fabOn) { const f = fab.getBoundingClientRect(); if (!(f.top >= hr.bottom || f.bottom <= hr.top || f.left >= hr.right || f.right <= hr.left)) bad.push('natija kartasi va suzuvchi tugma kesishadi'); }
            // holat chizig'i (nuqta raqami, MCM holati — natijaning bir qismi) ham suzuvchi tugma ostida qolmaydi; birinchi ekranda
            const status = root.querySelector('[data-hero-status]');
            const statusBottom = status ? Math.round(status.getBoundingClientRect().bottom) : null;
            if (status) {
              const sr = status.getBoundingClientRect();
              if (sr.bottom > innerHeight + 0.5) bad.push('holat chizig\'i birinchi ekranga sig\'madi');
              if (fabOn) { const f = fab.getBoundingClientRect(); if (!(f.top >= sr.bottom || f.bottom <= sr.top || f.left >= sr.right || f.right <= sr.left)) bad.push(`holat chizig'i va suzuvchi tugma kesishadi (chiziq ${Math.round(sr.top)}–${Math.round(sr.bottom)}, tugma ${Math.round(f.top)} dan)`); }
              for (const k of ['point', 'mcm']) { const c = status.querySelector(`[data-status-chip="${k}"]`); if (c) { const cr = c.getBoundingClientRect(); if (cr.left < -0.5 || cr.right > innerWidth + 0.5) bad.push('holat nishoni ekrandan tashqarida: ' + k); } }
            }
            // bloklar tartibi: karta → topilmalar → byudjet; topilmalar o'ng panelda takrorlanmaydi
            const fnd = root.querySelectorAll('[data-findings-scope="gum"]');
            const budget = root.querySelector('[data-results-block="budget"]');
            const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
            if (fnd.length !== 1) bad.push('topilmalar bloki soni ' + fnd.length + ' (bitta bo\'lishi kerak)');
            else {
              if (!after(hero, fnd[0]) || !after(fnd[0], budget)) bad.push('topilmalar bloki kartadan keyin va byudjetdan oldin emas');
              if (fnd[0].closest('.results-side')) bad.push('topilmalar o\'ng panelda');
            }
            // "Hisobot" so'zi bilan ko'rinadigan tugma / havola — bitta (til: uz; qadam ko'rsatkichi hisobga kirmaydi)
            const text = el => { let t = ''; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (shown(n.parentElement)) t += n.nodeValue; return t; };
            const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
            const rep = [...document.querySelectorAll('#app button, #app a')].filter(el => shown(el) && inView(el) && !el.closest('#stepper') && !el.closest('[hidden]') && /(^|[^\p{L}])Hisobot([^\p{L}]|$)/u.test(text(el)));
            if (rep.length !== 1) bad.push('"Hisobot" so\'zli ko\'rinadigan tugmalar: ' + rep.length + ' (bitta bo\'lishi kerak): ' + rep.map(el => el.id || el.className).join(', '));
            // sarlavha: bir qator, panel-sub yo'q, eksport tugmalari to'g'ridan-to'g'ri ko'rinmaydi
            if (document.querySelector('#tab-results .panel-sub')) bad.push('sarlavhada panel-sub qolgan');
            if ([...document.querySelectorAll('#tab-results [data-io-act]')].some(shown)) bad.push('eksport tugmalari menyu yopiq holatda ko\'rinadi');
            // "Ko'proq" menyusi: ochiladi, bandlar ≥ 44 px va ekranda, Esc yopadi, fokus tugmaga qaytadi
            const btn = document.getElementById('btn-results-more'), menu = document.getElementById('results-more-menu');
            btn.click(); await wait(40);
            if (menu.hidden || btn.getAttribute('aria-expanded') !== 'true') bad.push('"Ko\'proq" menyusi ochilmadi');
            for (const it of menu.querySelectorAll('[role="menuitem"]')) { const r = it.getBoundingClientRect(); if (r.height < 43.5) bad.push('menyu bandi < 44 px: ' + it.textContent.trim()); if (r.left < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) bad.push('menyu bandi ekrandan tashqarida: ' + it.textContent.trim()); }
            if (document.activeElement !== menu.querySelector('[role="menuitem"]')) bad.push('menyu ochilganda fokus birinchi bandda emas');
            document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await wait(40);
            if (!menu.hidden || btn.getAttribute('aria-expanded') !== 'false' || document.activeElement !== btn) bad.push('Esc menyuni yopmadi yoki fokus tugmaga qaytmadi');
            // ko'p nuqtali: bo'lim standart holatda yopiq; holat chizig'ida "Nuqta i / n"; menyu bandi ochadi; nuqta almashtirish ishlaydi
            const sect = root.querySelector('[data-points-section]');
            if (!sect) bad.push('"Kalibrlash nuqtalari" bo\'limi yo\'q');
            else if (hero.compareDocumentPosition(sect) & Node.DOCUMENT_POSITION_PRECEDING) bad.push('"Kalibrlash nuqtalari" bo\'limi kartadan oldin');
            if (points && sect) {
              if (sect.open) bad.push('nuqtalar bo\'limi standart holatda ochiq');
              const chip = () => (document.querySelector('#results-content [data-status-chip="point"]') || {}).textContent || '';
              if (!new RegExp('1\\s*/\\s*' + points).test(chip())) bad.push('holat chizig\'ida joriy nuqta raqami yo\'q: "' + chip() + '"');
              btn.click(); await wait(40);
              menu.querySelector('[data-rs-more="points"]').click(); await wait(80);
              const s2 = document.querySelector('#results-content [data-points-section]');
              if (!s2.open) bad.push('"Kalibrlash nuqtalari" menyu bandi bo\'limni ochmadi');
              const loads = s2.querySelectorAll('[data-pt-load]');
              if (loads.length !== points) bad.push('nuqtalar soni ' + loads.length + ' (kutilgan ' + points + ')');
              else { loads[1].click(); await wait(150); if (!new RegExp('2\\s*/\\s*' + points).test(chip())) bad.push('nuqta almashtirilmadi: "' + chip() + '"'); }
              const s3 = document.querySelector('#results-content [data-points-section]');
              if (!s3.open) bad.push('nuqta almashtirilgach bo\'lim yopilib qoldi');
              else { s3.open = false; s3.dispatchEvent(new Event('toggle')); }
              document.querySelector('#results-content [data-pt-load]').click(); await wait(150);
            }
            // P25 U-12: bildirishnoma o'ng panel tugmalarini, .fab ni va natija kartasini to'smaydi
            if (window.showToast) {
              const tst = window.showToast('P25 U-12 — sinov bildirishnomasi', 'info', 5000); await wait(400);
              const tr = tst.getBoundingClientRect();
              const hit = el => { const r = el.getBoundingClientRect(); return !(r.top >= tr.bottom || r.bottom <= tr.top || r.left >= tr.right || r.right <= tr.left); };
              const btns = [...document.querySelectorAll('.results-side button, .results-side a, #fab-primary')].filter(el => shown(el) && !el.hidden && !el.closest('[hidden]'));
              for (const b of btns) if (hit(b)) bad.push('bildirishnoma tugmani to\'sadi: ' + (b.id || b.textContent.trim().slice(0, 30)));
              if (hit(hero)) bad.push('bildirishnoma natija kartasini to\'sadi');
              tst.remove();
            }
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            window.scrollTo(0, 0);
            return { bad, heroBottom: Math.round(hr.bottom), statusBottom, fabTop: fabOn ? Math.round(fab.getBoundingClientRect().top) : null, fab: fabOn, reports: rep.length };
          }, c.points || 0);
          for (const msg of m.bad) problems.push(`${id}: ${msg}`);
          const au = await page.evaluate(auditInPage, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
          if (au.tap.length) problems.push(`${id}: < ${MIN_TAP}px: ${au.tap.slice(0, 6).join('; ')}`);
          if (au.contrast.length) problems.push(`${id}: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
          if (au.overflow > 1) problems.push(`${id}: gorizontal surilish ${au.overflow}px`);
          if (au.nullAttr && au.nullAttr.length) problems.push(`${id}: ${au.nullAttr.slice(0, 4).join('; ')}`);
          rows.push({ screen: 'results-' + c.key, size: `${w}x${h}`, theme, tap: au.tap.length, contrast: au.contrast.length, overflow: au.overflow, heroBottom: m.heroBottom, statusBottom: m.statusBottom, fabTop: m.fabTop, innerHeight: h, fab: m.fab, reportButtons: m.reports });
          // P22-6a (egasi qarori 2026-12-01): o'nlik ajratgich — uz: vergul, en: nuqta (natija kartasi va A4 hisobot); kiritish
          // maydonlari va data-* o'zgarmaydi. Bitta holatda (zichlik namunasi) — til almashtirib o'lchanadi.
          if (c.key === 'single') {
            const setLang = async l => { await page.evaluate(x => document.querySelector(`.lang-btn[data-lang="${x}"]`).click(), l); await page.waitForFunction(x => document.documentElement.lang === x, l); };
            const heroText = () => page.evaluate(() => document.querySelector('#results-content [data-hero-value]').textContent.replace(/\s+/g, ' '));
            const reportText = async () => { await page.evaluate(() => window.UCShell.goStep('report')); await page.waitForSelector('#report-preview [data-report-frame]'); return page.evaluate(() => [...document.querySelectorAll('#report-preview td.num, #report-preview .print-lead')].map(e => e.textContent).join(' | ')); };
            const uzHero = await heroText();
            if (!/\d,\d/.test(uzHero) || /\d\.\d/.test(uzHero)) problems.push(`${id}: uz — natija kartasida o'nlik vergul kutilgan: ${uzHero.slice(0, 80)}`);
            const uzRep = await reportText();
            await page.screenshot({ path: path.join(OUT, `${name}-report-uz-comma-${tag}.png`) });
            if (!/\d,\d/.test(uzRep) || /\d\.\d/.test(uzRep)) problems.push(`${id}: uz — hisobot son kataklarida o'nlik nuqta qolgan`);
            await setLang('en');
            const enRep = await reportText();
            await page.screenshot({ path: path.join(OUT, `${name}-report-en-point-${tag}.png`) });
            if (!/\d\.\d/.test(enRep) || /\d,\d/.test(enRep)) problems.push(`${id}: en — hisobot son kataklarida o'nlik vergul`);
            if (enRep.replace(/,/g, '.').replace(/[^\d.|-]/g, '') !== uzRep.replace(/,/g, '.').replace(/[^\d.|-]/g, '')) problems.push(`${id}: uz va en hisobotidagi sonlar ajratgichdan boshqa narsa bilan farq qiladi`);
            await page.evaluate(() => window.UCShell.goStep('results'));
            await page.waitForSelector('#results-content [data-hero]');
            const enHero = await heroText();
            await page.screenshot({ path: path.join(OUT, `${name}-results-single-en-point-${tag}.png`) });
            if (!/\d\.\d/.test(enHero) || /\d,\d/.test(enHero)) problems.push(`${id}: en — natija kartasida o'nlik nuqta kutilgan: ${enHero.slice(0, 80)}`);
            // kiritish maydonlari ajratgichga bog'liq emas (qiymat o'zgarmaydi)
            await setLang('uz');
            await page.waitForSelector('#results-content [data-hero]');
            if (await heroText() !== uzHero) problems.push(`${id}: tilni qaytargach natija kartasi avvalgi ko'rinishga qaytmadi`);
          }
        } catch (e) { problems.push(`${id}: ${String(e && e.message || e).split('\n')[0]}`); }
      }
      // P22-4: "B tur" qadami — ixcham jadval / ro'yxat (uch holat; scroll = 0 da o'lchanadi)
      for (const c of TYPEB_CASES) {
        const id = `${name} typeb-${c.key} ${tag}`;
        try {
          await c.load(page);
          await showTypeB(page);
          await page.screenshot({ path: path.join(OUT, `${name}-typeb-${c.key}-${tag}.png`) });
          const m = await page.evaluate(async () => {
            const bad = [];
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
            const root = document.getElementById('typeb-components');
            const wide = innerWidth >= 720;
            const rows = [...root.querySelectorAll(wide ? 'tr[data-tb-row]' : 'ul[data-tb-list] > li')];
            const n = window.appState.get('typeB').length;
            if (rows.length !== n) bad.push(`qatorlar soni ${rows.length} (manbalar ${n})`);
            if (wide && root.querySelector('ul[data-tb-list]')) bad.push('keng ekranda ro\'yxat');
            if (!wide && root.querySelector('table[data-tb-table]')) bad.push('telefonda jadval');
            let lastBottom = null;
            if (wide && rows.length) {
              const r5 = rows[Math.min(5, rows.length) - 1].getBoundingClientRect();
              lastBottom = Math.round(r5.bottom);
              if (r5.bottom > innerHeight + 0.5) bad.push(`${Math.min(5, rows.length)}-qator birinchi ekranga sig'madi (${lastBottom} > ${innerHeight})`);
            }
            rows.forEach((r, i) => {
              const u = r.querySelector('[data-tb-u]');
              if (!u || !/\d/.test(u.textContent)) bad.push(`${i + 1}-qatorda u(xᵢ) yo'q`);
              if (!r.querySelector('.tb-unit, .tb-unit-missing')) bad.push(`${i + 1}-qatorda birlik yo'q`);
            });
            if (document.querySelector('#tab-typeb .panel-sub')) bad.push('sarlavhada panel-sub qolgan');
            const inPanel = [...document.querySelectorAll('#tab-typeb .panel-footer [data-primary]')].filter(shown), fab = document.getElementById('fab-primary');
            const prim = inPanel.concat(shown(fab) && !fab.hidden ? [fab] : []);
            if (prim.length !== 1) bad.push('asosiy tugmalar soni ' + prim.length);
            const btn = document.getElementById('btn-typeb-more'), menu = document.getElementById('typeb-more-menu');
            btn.click(); await wait(40);
            if (menu.hidden || btn.getAttribute('aria-expanded') !== 'true') bad.push('"Ko\'proq" menyusi ochilmadi');
            for (const it of [...menu.querySelectorAll('[role="menuitem"]')].filter(shown)) { const r = it.getBoundingClientRect(); if (r.height < 43.5) bad.push('menyu bandi < 44 px'); if (r.left < 0 || r.right > innerWidth + 0.5) bad.push('menyu bandi ekrandan tashqarida: ' + it.textContent.trim()); }
            document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await wait(40);
            if (!menu.hidden || document.activeElement !== btn) bad.push('Esc menyuni yopmadi yoki fokus tugmaga qaytmadi');
            btn.blur();
            window.scrollTo(0, 0);
            return { bad, rows: rows.length, lastBottom };
          });
          for (const msg of m.bad) problems.push(`${id}: ${msg}`);
          // Jadval qatori hover holati (--c-row-hover): HAR BIR qatorga haqiqiy page.hover(); qatordagi har bir matn va belgi
          // (ikonka) ning hisoblangan rangi va (ajdodlar bo'yicha ustma-ust qo'yilgan) foni — kontrast ≥ MIN_CONTRAST. Natija
          // rang bo'yicha alohida yoziladi (`colors` — qatorda haqiqatan bor ranglar: asosiy matn, "ν = …" belgisi, ikonkalar …).
          // Jadvalda hozir uchramaydigan xira / urg'u tokenlari (--c-text-3, --c-green, --c-red …) ham o'sha HAQIQIY hover
          // foni ustida o'lchanadi (`tokens` — brauzer hisoblagan token rangi; muammo aynan shu ranglarda edi). Faqat ≥ 720 px.
          let hoverInfo = null;
          if (w >= 720) {
            const sel = '#typeb-components tr[data-tb-row]';
            const nRows = await page.locator(sel).count();
            const colors = {}, tokens = {};
            let nu = false, bad = false, nuRatio = null;
            for (let i = 0; i < nRows && !bad; i++) {
              const row = page.locator(sel).nth(i);
              await row.scrollIntoViewIfNeeded();
              await row.hover({ position: { x: 6, y: 6 } });
              await page.waitForTimeout(250);
              const hv = await page.evaluate(hoverContrastInPage, { sel, index: i, tokenNames: HOVER_TOKENS });
              if (!hv.hovered) { problems.push(`${id}: ${i + 1}-qator hover holatiga o'tmadi`); bad = true; }
              else if (!hv.changed) { problems.push(`${id}: ${i + 1}-qatorda hover foni qo'llanmadi (${hv.bg})`); bad = true; }
              else if (hv.theme !== theme) { problems.push(`${id}: hover tekshiruvida mavzu ${hv.theme}`); bad = true; }
              nu = nu || hv.nu;
              if (hv.nuRatio !== null && (nuRatio === null || hv.nuRatio < nuRatio)) nuRatio = hv.nuRatio;
              for (const [k, v] of Object.entries(hv.colors)) if (!colors[k] || v.ratio < colors[k].ratio) colors[k] = { ratio: v.ratio, who: `${i + 1}-qator ${v.who}` };
              for (const [k, v] of Object.entries(hv.tokens)) if (tokens[k] === undefined || v < tokens[k]) tokens[k] = v;
            }
            await page.mouse.move(0, 0);
            await page.evaluate(() => window.scrollTo(0, 0));
            const r2 = x => Math.round(x * 100) / 100;
            if (!bad && c.key === 'template' && !nu) problems.push(`${id}: "ν = …" belgisi topilmadi (T-01 holatida chekli ν bor — hover tekshiruvi uni o'lchashi kerak)`);
            if (!bad && !Object.keys(colors).length) problems.push(`${id}: hover qatorlarida matn topilmadi`);
            for (const [k, v] of Object.entries(colors)) if (v.ratio < MIN_CONTRAST) problems.push(`${id}: jadval qatori hover kontrasti ${v.ratio.toFixed(2)} < ${MIN_CONTRAST} — ${k} (${v.who})`);
            for (const [k, v] of Object.entries(tokens)) if (v < MIN_CONTRAST) problems.push(`${id}: jadval qatori hover fonida ${k} = ${v.toFixed(2)} < ${MIN_CONTRAST}`);
            const all = [...Object.values(colors).map(v => v.ratio), ...Object.values(tokens)];
            hoverInfo = { rows: nRows, nuBadge: nuRatio === null ? null : r2(nuRatio), min: all.length ? r2(Math.min(...all)) : null,
              colors: Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, { ratio: r2(v.ratio), who: v.who }])),
              tokens: Object.fromEntries(Object.entries(tokens).map(([k, v]) => [k, r2(v)])) };
          }
          const au = await page.evaluate(auditInPage, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
          if (au.tap.length) problems.push(`${id}: < ${MIN_TAP}px: ${au.tap.slice(0, 6).join('; ')}`);
          if (au.contrast.length) problems.push(`${id}: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
          if (au.overflow > 1) problems.push(`${id}: gorizontal surilish ${au.overflow}px`);
          if (au.nullAttr && au.nullAttr.length) problems.push(`${id}: ${au.nullAttr.slice(0, 4).join('; ')}`);
          rows.push({ screen: 'typeb-' + c.key, size: `${w}x${h}`, theme, tap: au.tap.length, contrast: au.contrast.length, overflow: au.overflow, rows: m.rows, row5Bottom: m.lastBottom, innerHeight: h, hoverContrast: hoverInfo });
        } catch (e) { problems.push(`${id}: ${String(e && e.message || e).split('\n')[0]}`); }
      }
      // P22-3: ko'p chiqishli natija (MULTIVARIATE; JCGM 102:2011 §9.2.2) — "Hisobot" so'zli ko'rinadigan tugma bu yerda ham bitta
      {
        const id = `${name} results-${VECTOR_CASE.key} ${tag}`;
        try {
          await VECTOR_CASE.load(page);
          await showResults(page);
          await page.screenshot({ path: path.join(OUT, `${name}-results-${VECTOR_CASE.key}-${tag}.png`) });
          const m = await page.evaluate(() => {
            const bad = [];
            const shown = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
            const text = el => { let t = ''; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (shown(n.parentElement)) t += n.nodeValue; return t; };
            const root = document.getElementById('results-content');
            if (!root.querySelector('[data-vector-points]') || root.querySelector('[data-hero]')) bad.push('vektor natija ekrani chizilmadi');
            if (document.getElementById('btn-print-mv')) bad.push('#btn-print-mv (takror "Hisobot") qolgan');
            // butun sahifa bo'yicha (faqat birinchi ekran emas): stepper dan tashqari "Hisobot" so'zli ko'rinadigan tugma — bitta
            const rep = [...document.querySelectorAll('#app button, #app a')].filter(el => shown(el) && !el.closest('#stepper') && !el.closest('[hidden]') && /(^|[^\p{L}])Hisobot([^\p{L}]|$)/u.test(text(el)));
            if (rep.length !== 1) bad.push('"Hisobot" so\'zli ko\'rinadigan tugmalar: ' + rep.length + ' (bitta bo\'lishi kerak): ' + rep.map(el => el.id || el.className).join(', '));
            if ([...document.querySelectorAll('#tab-results [data-io-act]')].some(shown)) bad.push('eksport tugmalari menyu yopiq holatda ko\'rinadi');
            return { bad, reports: rep.length };
          });
          for (const msg of m.bad) problems.push(`${id}: ${msg}`);
          const au = await page.evaluate(auditInPage, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
          if (au.tap.length) problems.push(`${id}: < ${MIN_TAP}px: ${au.tap.slice(0, 6).join('; ')}`);
          if (au.contrast.length) problems.push(`${id}: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
          if (au.overflow > 1) problems.push(`${id}: gorizontal surilish ${au.overflow}px`);
          if (au.nullAttr && au.nullAttr.length) problems.push(`${id}: ${au.nullAttr.slice(0, 4).join('; ')}`);
          rows.push({ screen: 'results-' + VECTOR_CASE.key, size: `${w}x${h}`, theme, tap: au.tap.length, contrast: au.contrast.length, overflow: au.overflow, reportButtons: m.reports });
        } catch (e) { problems.push(`${id}: ${String(e && e.message || e).split('\n')[0]}`); }
      }
      // AI sahifasi (ai.html, P14 — alohida CSP): yangi tokenlar / qobiq bilan; tarmoqqa chiqilmaydi (so'rov yo'q — "so'rov topilmadi" holati)
      try {
        const ai = csp.watch(await ctx.newPage());
        const aiErrors = [];
        await ai.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
        ai.on('pageerror', e => aiErrors.push('pageerror: ' + (e && e.message || e)));
        csp.onConsole(ai, aiErrors, { skipBuildJson: false });
        await ai.goto(server.url + '/ai.html', { waitUntil: 'load' });
        await ai.waitForFunction(() => document.getElementById('ai-own-model').options.length > 0, null, { timeout: 15000 });
        await ai.waitForTimeout(300);
        await ai.screenshot({ path: path.join(OUT, `${name}-ai-${tag}.png`) });
        const au = await ai.evaluate(({ minTap, minContrast, minLarge }) => {
          const out = { tap: [], contrast: [], overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth), theme: document.documentElement.getAttribute('data-theme'), font: getComputedStyle(document.body).fontFamily };
          const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; };
          const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
          const lum = c => { const f = v => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
          const bgOf = el => { const layers = []; for (let p = el; p; p = p.parentElement) { const c = parse(getComputedStyle(p).backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } } let base = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base); return base; };
          for (const el of document.querySelectorAll('button, select, input, textarea')) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.height < minTap - 0.5) out.tap.push((el.id || el.tagName) + ' ' + Math.round(r.height) + 'px'); }
          for (const el of document.querySelectorAll('h1, span, div.warn-box, button, #ai-own-msg, a')) {
            if (!el.textContent.trim() || !el.getBoundingClientRect().width || el.disabled) continue;
            const cs = getComputedStyle(el), fg0 = parse(cs.color); if (!fg0) continue;
            const bg = bgOf(el), fg = over(fg0, bg), l1 = lum(fg), l2 = lum(bg), r = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
            const size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
            if (r < (large ? minLarge : minContrast) - 0.01) out.contrast.push((el.id || el.tagName) + ' ' + r.toFixed(2));
          }
          return out;
        }, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
        const id = `${name} ai ${tag}`;
        if (au.theme !== theme) problems.push(`${id}: mavzu qo'llanmadi (${au.theme})`);
        if (!/Inter/.test(au.font)) problems.push(`${id}: shrift tokenlardan emas (${au.font})`);
        if (au.tap.length) problems.push(`${id}: < ${MIN_TAP}px: ${au.tap.join('; ')}`);
        if (au.contrast.length) problems.push(`${id}: kontrast: ${au.contrast.join('; ')}`);
        if (au.overflow > 1) problems.push(`${id}: gorizontal surilish ${au.overflow}px`);
        if (aiErrors.length) problems.push(`${id}: ${[...new Set(aiErrors)].slice(0, 3).join(' | ')}`);
        rows.push({ screen: 'ai', size: `${w}x${h}`, theme, tap: au.tap.length, contrast: au.contrast.length, overflow: au.overflow });
        await ai.close();
      } catch (e) { problems.push(`${name} ai ${tag}: ${String(e && e.message || e).split('\n')[0]}`); }
      // klaviatura: Ctrl+K → qidiruv, yozish, Esc; fokus ko'rinadi
      await page.evaluate(() => window.UCShell.goStep('results'));
      await page.keyboard.press('Control+k');
      const opened = await page.evaluate(() => !document.getElementById('cmdk').hidden && document.activeElement.id === 'cmdk-input');
      if (!opened) problems.push(`${name} ${tag}: Ctrl+K qidiruvni ochmadi`);
      await page.keyboard.type('monte');
      const found = await page.evaluate(() => document.querySelectorAll('#cmdk-list .cmdk-item').length);
      if (!found) problems.push(`${name} ${tag}: qidiruv natija bermadi`);
      await page.keyboard.press('Escape');
      if (await page.evaluate(() => !document.getElementById('cmdk').hidden)) problems.push(`${name} ${tag}: Esc qidiruvni yopmadi`);
      const backTo = await page.evaluate(() => document.activeElement && document.activeElement.id);
      if (w >= 720 && backTo !== 'btn-cmdk') problems.push(`${name} ${tag}: qidiruv yopilgach fokus qaytmadi (${backTo})`);
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => { const el = document.activeElement; if (!el || el === document.body) return 'none'; const cs = getComputedStyle(el); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1 ? 'ok' : 'no-outline ' + el.tagName + '#' + el.id; });
      if (ring !== 'ok') problems.push(`${name} ${tag}: fokus ko'rinmaydi (${ring})`);
      // P22-6a: yuqori panelda hisob ID yo'q; "Hisob haqida" (ⓘ) — klaviatura bilan ochiladi va yopiladi
      {
        await page.evaluate(() => window.UCShell.goStep('results'));
        if (await page.evaluate(() => !!document.getElementById('crumb-calc') || !!document.querySelector('.topbar .crumb-id'))) problems.push(`${name} ${tag}: yuqori panelda hisob ID (#crumb-calc) qolgan`);
        const topText = await page.evaluate(() => document.querySelector('.topbar').innerText);
        if (/calc-[a-z0-9]{4,}|IndexedDB|ENGINE_VERSION/.test(topText)) problems.push(`${name} ${tag}: yuqori panelda texnik matn: ${topText.replace(/\s+/g, ' ').slice(0, 80)}`);
        await page.focus('#btn-calc-info');
        await page.keyboard.press('Enter');
        const st = await page.evaluate(() => ({ open: !document.getElementById('calc-info').hidden, focus: document.activeElement && document.activeElement.id,
          rows: document.querySelectorAll('#calc-info-list dt').length, text: document.getElementById('calc-info-list').innerText }));
        if (!st.open || st.focus !== 'calc-info-close') problems.push(`${name} ${tag}: "Hisob haqida" Enter bilan ochilmadi yoki fokus "Yopish" da emas (${st.focus})`);
        if (st.rows !== 7 || !/IndexedDB/.test(st.text) || /null|undefined/.test(st.text)) problems.push(`${name} ${tag}: "Hisob haqida" mazmuni to'liq emas (${st.rows} qator)`);
        await page.screenshot({ path: path.join(OUT, `${name}-calcinfo-${tag}.png`) });
        const au = await page.evaluate(auditInPage, { minTap: MIN_TAP, minContrast: MIN_CONTRAST, minLarge: MIN_CONTRAST_LARGE });
        if (au.contrast.length) problems.push(`${name} calcinfo ${tag}: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
        if (au.overflow > 1) problems.push(`${name} calcinfo ${tag}: gorizontal surilish ${au.overflow}px`);
        const tap = await page.evaluate(() => { const r = document.getElementById('btn-calc-info').getBoundingClientRect(); return Math.min(r.width, r.height); });
        if (tap > 0 && tap < MIN_TAP) problems.push(`${name} ${tag}: ⓘ tugmasi ${Math.round(tap)} px < ${MIN_TAP}`);
        await page.keyboard.press('Tab');
        if (await page.evaluate(() => document.activeElement.id) !== 'calc-info-close') problems.push(`${name} ${tag}: "Hisob haqida" — Tab oynadan chiqdi`);
        await page.keyboard.press('Escape');
        const back = await page.evaluate(() => ({ hidden: document.getElementById('calc-info').hidden, focus: document.activeElement && document.activeElement.id }));
        if (!back.hidden) problems.push(`${name} ${tag}: Esc "Hisob haqida" oynasini yopmadi`);
        if (back.focus !== 'btn-calc-info') problems.push(`${name} ${tag}: "Hisob haqida" yopilgach fokus qaytmadi (${back.focus})`);
      }
      await csp.check('oxiri', page);
      if (errors.length) problems.push(`${name} ${tag}: ${[...new Set(errors)].slice(0, 4).join(' | ')}`);
      await ctx.close();
    }
  } finally { await browser.close(); }
  return { browser: name, rows, problems };
}

const playwright = require('playwright');
fs.mkdirSync(OUT, { recursive: true });
const server = await startServer(ROOT);
const results = [];
try { for (const b of browsers) results.push(await run(b, playwright, server)); } finally { await server.close(); }
const problems = results.flatMap(r => r.problems);
/** Sahifa ichida: `sel` ning `index`-qatori (hover holatida). Qatordagi har bir ko'rinadigan matn tugunli element va ikonka
    (`svg.ic` — currentColor) ning kontrasti RANG BO'YICHA alohida (`colors`: token nomi yoki rgb → eng past nisbat);
    `tokens` — berilgan tokenlarning brauzer hisoblagan rangi shu qatorning HAQIQIY hover foni ustida.
    Fon — ildizdan boshlab ajdodlarning hisoblangan `background-color` lari ustma-ust qo'yiladi (shaffof sirtlar hisobga olinadi).
    Ref: WCAG 2.1 — relative luminance, contrast ratio (tests/tools/css-tokens.js bilan bir xil formula). */
function hoverContrastInPage({ sel, index, tokenNames }) {
  const parse = s => { const m = s.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] === undefined ? 1 : m[3]]; };
  const over = (f, k) => [0, 1, 2].map(i => f[i] * f[3] + k[i] * (1 - f[3])).concat(1);
  const lum = c => { const f = v => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const con = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const bgOf = el => { const chain = []; for (let e = el; e; e = e.parentElement) chain.push(parse(getComputedStyle(e).backgroundColor)); let c = [255, 255, 255, 1]; for (const x of chain.reverse()) if (x[3] > 0) c = over(x, c); return c; };
  const row = document.querySelectorAll(sel)[index];
  const cell = row.querySelector('td, th');
  const rowBg = getComputedStyle(row).backgroundColor, cellBg = cell ? getComputedStyle(cell).backgroundColor : '';
  // token → brauzer hisoblagan rang (vaqtinchalik tugun; o'lchovdan keyin olib tashlanadi)
  const probe = document.createElement('span');
  cell.appendChild(probe);
  const tokenRgb = {};
  for (const name of tokenNames) { probe.style.color = `var(${name})`; tokenRgb[name] = getComputedStyle(probe).color; }
  probe.remove();
  const nameOf = rgb => { const hit = tokenNames.filter(n => tokenRgb[n] === rgb); return hit.length ? hit.join(' / ') : rgb; };
  const colors = {};
  for (const el of row.querySelectorAll('*')) {
    const icon = el.matches('svg.ic');
    if (!icon && ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || !el.getClientRects().length) continue;
    const back = bgOf(el), ratio = con(over(parse(cs.color), back), back), key = nameOf(cs.color);
    const who = (icon ? 'ikonka ' : '') + el.tagName.toLowerCase() + (el.getAttribute('class') ? '.' + el.getAttribute('class').trim().split(/\s+/).join('.') : '') + (icon ? '' : ' "' + el.textContent.trim().slice(0, 24) + '"');
    if (!colors[key] || ratio < colors[key].ratio) colors[key] = { ratio, who };
  }
  const nuEl = row.querySelector('[data-tb-nu]');
  let nuRatio = null;
  if (nuEl) { const nb = bgOf(nuEl); nuRatio = con(over(parse(getComputedStyle(nuEl).color), nb), nb); }
  const back = bgOf(cell), tokens = {};
  for (const name of tokenNames) tokens[name] = con(over(parse(tokenRgb[name]), back), back);
  return { hovered: row.matches(':hover'), changed: parse(rowBg)[3] > 0 || (!!cellBg && parse(cellBg)[3] > 0), bg: rowBg + ' / ' + cellBg, theme: document.documentElement.getAttribute('data-theme'), colors, tokens, nu: !!nuEl, nuRatio };
}

fs.writeFileSync(path.join(OUT, 'screens.json'), JSON.stringify({ sizes: SIZES.map(s => s.join('x')), themes: THEMES, screens: [...SCREENS.map(s => s.key), ...RESULT_CASES.map(c => 'results-' + c.key), 'results-' + VECTOR_CASE.key, ...TYPEB_CASES.map(c => 'typeb-' + c.key), 'ai', 'landing', 'tour', 'annex-single', 'annex-multi', 'kragten', 'kragten-na', 'histogram', 'histogram-vizlab', 'bounds-single', 'bounds-vector', 'saved', 'saved-open', 'admin', 'admin-invoice', 'admin-cred', 'superadmin-login', 'superadmin', 'auth-pending', 'auth-invoice', 'paywall', 'validation', 'privacy', 'terms'], results, ok: problems.length === 0 }, null, 2));
console.log(`skrinshotlar: ${results.reduce((n, r) => n + r.rows.length, 0)} ta → ${path.relative(ROOT, OUT)}/`);
for (const p of problems) console.log('  ✗ ' + p);
for (const l of knownLines()) console.log(l);
if (problems.length) { console.log(`XATO: ${problems.length} ta muammo`); process.exit(1); }
console.log('OK: konsol xatosi yo\'q; CSP buzilishi yo\'q (style-src \'self\'); bosiladigan maydon ≥ 44 px; kontrast ≥ 4,5:1; gorizontal surilish yo\'q; klaviatura ishlaydi');
