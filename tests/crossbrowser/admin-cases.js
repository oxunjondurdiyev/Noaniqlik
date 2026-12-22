/* TESTS/CROSSBROWSER/ADMIN-CASES.JS — XAV-01: `style-src 'self'` da ilgari inline uslubli bo'lgan joylar haqiqiy brauzerda.
   Ekranlar (1440×900 va 390×844, ikkala mavzu):
     • admin.html — boshqaruv paneli, hisob-faktura oynasi, bir martalik login / parol oynasi, xato qatori;
     • superadmin.html — kirish ekrani va boshqaruv paneli (tashkilotlar, tozalash navbati);
     • index.html — ro'yxatdan o'tgandan keyingi ma'lumot (templates.js::pendingOrgInfoHTML), ro'yxatdan o'tish hisob-fakturasi
       (#reg-invoice-modal), to'lov oynasi (#trial-paywall — open-test rejimida ilova uni ochmaydi; bu yerda faqat ko'rinishi);
     • validation.html, privacy.html, terms.html.
   SESSIYA — MOCK: `src/js/auth.js` va `src/js/db.js` o'rniga shu fayldagi soxta `AuthManager` / `DB` beriladi (route.fulfill);
   haqiqiy Firebase'ga ULANILMAYDI, tashqi so'rovlar bekor qilinadi. Ma'lumotlar — o'ylab topilgan (real tashkilot / shaxs emas).
   Tekshiruv: sahifa xatosi va konsol xatosi yo'q; CSP buzilishi yo'q (csp.js — har skrinshotdan keyin); ilgari inline uslubda
   berilgan xossalar HISOBLANGAN uslubda bor (sinf haqiqatan qo'llangan — CSS fayli ulanmay qolsa test yiqiladi).
   Bosiladigan maydon / kontrast auditi bu sahifalarda O'TKAZILMAYDI (admin sahifalari P16 dizayniga o'tkazilmagan — XAV-01 qamrovidan tashqari).
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=admin`). */
import path from 'node:path';
import { watchCsp } from './csp.js';

const ORG = { id: 'org-demo', login: 'demo-lab', inn: '000000001', phone: '+998 00 000 00 00', orgName: 'Namuna laboratoriyasi (test)', plan: 'standard', requestedPlan: 'pro', planExpiry: '2099-12-31', registeredAt: '2026-01-15', active: true, paymentStatus: 'paid' };
const ORGS = [ORG,
  { id: 'org-2', login: 'demo-two', inn: '000000002', phone: '+998 00 000 00 01', orgName: 'Ikkinchi namuna (test)', plan: 'basic', registeredAt: '2026-02-01', active: false, paymentStatus: 'pending' },
  { id: 'org-3', login: 'demo-three', inn: '000000003', phone: '+998 00 000 00 02', orgName: 'Uchinchi namuna (test)', plan: 'pro', planExpiry: '2099-06-30', registeredAt: '2026-03-01', active: false, paymentStatus: 'paid' }];
const EMPS = [{ id: 'e1', name: 'Xodim Bir (test)', phone: '+998 00 000 00 10', role: 'Muhandis', login: 'demo-lab.x1', createdAt: '2026-01-20', active: true },
  { id: 'e2', name: 'Xodim Ikki (test)', phone: '+998 00 000 00 11', role: 'Laborant', login: 'demo-lab.x2', createdAt: '2026-02-11', active: false }];
const CLEANUP = [{ id: 'uid-000', login: 'demo-old', reason: 'password-reset', at: '2026-11-30' }];

/* Soxta AuthManager / DB (sahifa skriptlari ishlatadigan interfeysning o'zi; tarmoq yo'q) */
const mockAuth = session => `(function () {
  var S = ${JSON.stringify(session)}, EMPS = ${JSON.stringify(EMPS)}, ORGS = ${JSON.stringify(ORGS)}, CLEANUP = ${JSON.stringify(CLEANUP)};
  var ok = function (v) { return Promise.resolve(v); };
  window.AuthManager = {
    PLANS: window.AuthCore.PLANS,
    ready: function () { return ok(S); }, onChange: function () {}, logout: function () { return ok(); },
    loginSuperadmin: function () { return Promise.reject(new Error('mock')); },
    getOrgEmployees: function () { return ok(EMPS); }, requestPlan: function () { return ok(); },
    getClickUrl: function () { return 'about:blank'; }, PAY_MONTHS: window.AuthCore.PAY_MONTHS,
    loadPlans: function () { return ok(false); }, loadPayConfig: function () { return ok(null); },
    deleteEmployee: function () { return ok(); },
    resetEmployeePassword: function () { return ok({ login: 'demo-lab.x1', password: 'Namuna-parol-000' }); },
    addEmployee: function () { return Promise.reject(new Error('mock: qo\\'shilmadi')); },
    backend: 'firebase', hasCleanup: true,
    getOrg: function (id) { return ok(ORGS.filter(function (o) { return o.id === id; })[0] || null); },
    watchOrgs: function (cb) { setTimeout(function () { cb(ORGS); }, 0); return function () {}; },
    watchCleanup: function (cb) { setTimeout(function () { cb(CLEANUP); }, 0); return function () {}; },
    removeCleanup: function () { return ok(); }, orgAction: function () { return ok(null); },
  };
})();`;
const mockDb = `(function () {
  var ORGS = ${JSON.stringify(ORGS)}, CLEANUP = ${JSON.stringify(CLEANUP)};
  window.DB = {
    get: function (c, id) { return Promise.resolve(ORGS.filter(function (o) { return o.id === id; })[0] || null); },
    onOrgsSnapshot: function (cb) { setTimeout(function () { cb(ORGS); }, 0); return function () {}; },
    onCollectionSnapshot: function (c, cb) { setTimeout(function () { cb(CLEANUP); }, 0); return function () {}; },
    update: function () { return Promise.resolve(); }, remove: function () { return Promise.resolve(); }, deleteField: function () { return null; },
  };
})();`;

/** Hisoblangan uslub tekshiruvi: [selektor, xossa, kutilgan qiymat (satr yoki RegExp)] */
async function expectStyles(page, list, bad) {
  const got = await page.evaluate(items => items.map(([sel, prop]) => { const el = document.querySelector(sel); return el ? getComputedStyle(el)[prop] : null; }), list.map(([s, p]) => [s, p]));
  list.forEach(([sel, prop, want], i) => {
    const v = got[i];
    if (v === null) return bad(`${sel}: element topilmadi`);
    if (want instanceof RegExp ? !want.test(v) : v !== want) bad(`${sel} { ${prop} } = ${v}, kutilgan ${want}`);
  });
}

export async function runAdmin({ browser, server, name, out, problems, rows }) {
  const SIZES = [[1440, 900], [390, 844]], THEMES = ['dark', 'light'];
  for (const [w, h] of SIZES) for (const theme of THEMES) {
    const tag = `${w}x${h}-${theme}`;
    const bad = msg => problems.push(`${name} admin ${tag}: ${msg}`);
    const open = async (file, session, label) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      await ctx.addInitScript(t => { try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', 'uz'); localStorage.setItem('uc_tour_v1', 'done'); } catch (_) { /* */ } }, theme);
      const csp = await watchCsp(ctx, { name, problems, where: `admin ${tag}` });
      const page = csp.watch(await ctx.newPage());
      const errors = [];
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        if (u.hostname !== '127.0.0.1') return route.abort();
        if (session !== undefined && u.pathname === '/src/js/auth.js') return route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: mockAuth(session) });
        if (session !== undefined && u.pathname === '/src/js/db.js') return route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: mockDb });
        return route.continue();
      });
      page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
      csp.onConsole(page, errors);      // ma'lum istisnolar — csp.js (yagona joy)
      page.on('dialog', d => d.accept().catch(() => {}));
      await page.goto(`${server.url}/${file}`, { waitUntil: 'load' });
      const done = async () => {
        await csp.check(label + ' (oxiri)', page);
        if (errors.length) bad(`${label}: ${[...new Set(errors)].slice(0, 4).join(' | ')}`);
        rows.push({ screen: label, size: `${w}x${h}`, theme, csp: csp.all.length, errors: errors.length });
        await ctx.close();
      };
      return { page, done };
    };
    // Sahifa data-theme="dark" bilan ochiladi, mavzuni skript almashtiradi — rang o'tishi (transition) tugashini kutamiz,
    // aks holda yorug' mavzu skrinshoti o'tish o'rtasida olinadi (solishtirib bo'lmaydi).
    const shot = async (page, id) => { await page.waitForTimeout(450); return page.screenshot({ path: path.join(out, `${name}-${id}-${tag}.png`) }); };
    const step = async (label, fn) => { try { await fn(); } catch (e) { bad(`${label}: ${String(e && e.message || e).split('\n')[0]}`); } };

    // ── admin.html (mock admin sessiyasi)
    await step('admin.html', async () => {
      const { page, done } = await open('admin.html', { role: 'admin', orgId: ORG.id, name: 'Admin (test)', login: ORG.login }, 'admin.html');
      try {
        await page.waitForSelector('#emp-table-wrap .emp-table', { timeout: 15000 });
        await shot(page, 'admin');
        await expectStyles(page, [
          ['.admin-topbar .adm-row', 'display', 'flex'], ['.adm-pay', 'borderTopStyle', 'solid'], ['.req-mark', 'color', /^rgb/],
          ['#emp-add-error', 'display', 'none'], ['#invoice-modal', 'display', 'none'], ['#cred-modal', 'display', 'none'],
          ['.emp-actions', 'display', 'flex'], ['.plan-upgrade-card .plan-tag', 'fontSize', /px$/], ['#org-info-grid .mono', 'fontFamily', /JetBrains Mono/],
        ], m => bad('admin.html: ' + m));
        if (await page.locator('.plan-upgrade-card .plan-tag').count() !== 2) bad('admin.html: joriy / so\'ralgan tarif belgisi (.plan-tag) 2 ta emas');
        // xato qatori (mock: qo'shish rad etiladi)
        await page.fill('#inp-emp-name', 'Yangi Xodim'); await page.fill('#inp-emp-phone', '+998901234567'); await page.fill('#inp-emp-role', 'Sinovchi');
        await page.click('#btn-add-emp');
        await page.waitForFunction(() => getComputedStyle(document.getElementById('emp-add-error')).display === 'block', null, { timeout: 5000 });
        await expectStyles(page, [['#emp-add-error', 'paddingLeft', '24px']], m => bad('admin.html xato qatori: ' + m));
        // hisob-faktura
        await page.click('#btn-pay-bank');
        await page.waitForSelector('#invoice-content #inv-print-area', { timeout: 5000 });
        await shot(page, 'admin-invoice');
        await expectStyles(page, [
          ['#invoice-modal', 'display', 'flex'], ['#invoice-content .inv-doc', 'backgroundColor', 'rgb(255, 255, 255)'], ['#invoice-content .inv-header', 'display', 'flex'],
          ['#invoice-content .inv-parties', 'display', 'grid'], ['#invoice-content .inv-table th', 'color', 'rgb(255, 255, 255)'], ['#invoice-content .inv-table td.inv-sum', 'textAlign', 'right'],
          ['#invoice-content .inv-table td.inv-sum', 'fontWeight', '700'], ['#invoice-content .inv-payment-ref', 'borderLeftWidth', '4px'], ['#invoice-content .inv-footer', 'display', 'flex'],
        ], m => bad('hisob-faktura: ' + m));
        // til almashganda hisob-faktura qayta chiziladi (ochiq oynada)
        await page.evaluate(() => document.querySelector('.lang-btn[data-lang="ru"]').click());      // tugma oyna ostida — DOM orqali
        await page.waitForFunction(() => document.documentElement.lang === 'ru', null, { timeout: 5000 });
        if (!await page.locator('#invoice-content .inv-doc').count()) bad('hisob-faktura: til almashgandan keyin yo\'qoldi');
        await page.evaluate(() => document.querySelector('.lang-btn[data-lang="uz"]').click());
        await page.click('#btn-invoice-close');
        if (await page.evaluate(() => getComputedStyle(document.getElementById('invoice-modal')).display) !== 'none') bad('hisob-faktura oynasi yopilmadi');
        // bir martalik login / parol oynasi
        await page.click('button[data-action="reset-password"]');
        await page.waitForFunction(() => getComputedStyle(document.getElementById('cred-modal')).display === 'flex', null, { timeout: 5000 });
        await shot(page, 'admin-cred');
        await expectStyles(page, [['#cred-modal .invoice-modal', 'maxWidth', '440px'], ['.cred-body', 'flexDirection', 'column'], ['.cred-label', 'minWidth', '72px']], m => bad('login / parol oynasi: ' + m));
      } finally { await done(); }
    });

    // ── superadmin.html: kirish ekrani (sessiya yo'q) va boshqaruv paneli (mock superadmin)
    await step('superadmin.html (kirish)', async () => {
      const { page, done } = await open('superadmin.html', null, 'superadmin.html kirish');
      try {
        await page.waitForFunction(() => getComputedStyle(document.getElementById('sa-login-screen')).display === 'flex', null, { timeout: 15000 });
        await shot(page, 'superadmin-login');
        await expectStyles(page, [['.sa-login-head', 'display', 'flex'], ['.sa-login-card', 'maxWidth', '380px'], ['#sa-dashboard', 'display', 'none'], ['.sa-login-submit', 'marginTop', '8px']], m => bad('superadmin kirish: ' + m));
      } finally { await done(); }
    });
    await step('superadmin.html (panel)', async () => {
      const { page, done } = await open('superadmin.html', { role: 'superadmin', login: 'root' }, 'superadmin.html panel');
      try {
        await page.waitForSelector('#sa-org-tbody tr[data-row-id]', { timeout: 15000 });
        await page.waitForSelector('#sa-cleanup-tbody button[data-action="cleanup-done"]', { timeout: 5000 });
        await shot(page, 'superadmin');
        await expectStyles(page, [
          ['#sa-dashboard', 'display', 'block'], ['.sa-topbar', 'position', 'sticky'], ['.sa-stats', 'display', 'grid'], ['.org-table', 'borderCollapse', 'collapse'],
          ['.status-badge.active', 'display', 'inline-flex'], ['.pay-badge.pending', 'display', 'inline-block'], ['#sa-org-tbody .org-meta.mono', 'fontFamily', /JetBrains Mono/],
          ['#sa-org-tbody .c-warning', 'color', /^rgb/], ['.adm-scroll-x', 'overflowX', 'auto'], ['.filter-btn.active', 'cursor', 'pointer'],
        ], m => bad('superadmin panel: ' + m));
        const badge = await page.evaluate(() => { const a = getComputedStyle(document.querySelector('.status-badge.active')), p = getComputedStyle(document.querySelector('.pay-badge.pending')); return a.color !== p.color && a.backgroundColor !== 'rgba(0, 0, 0, 0)'; });
        if (!badge) bad('superadmin panel: holat belgilari rangsiz (admin.css qo\'llanmagan)');
      } finally { await done(); }
    });

    // ── index.html: ro'yxatdan o'tgandan keyingi ma'lumot, ro'yxatdan o'tish hisob-fakturasi, to'lov oynasi
    await step('index.html (auth qismlari)', async () => {
      const { page, done } = await open('index.html', undefined, 'index.html auth');
      try {
        await page.waitForFunction(() => !!(window.UiTemplates && window.UCAuthScreen && window.AuthCore), null, { timeout: 30000 });
        await page.evaluate(org => {
          window.UCAuthScreen.show();
          document.querySelectorAll('.auth-panel').forEach(p => p.classList.toggle('active', p.id === 'auth-panel-pending'));
          document.getElementById('pending-org-info').innerHTML = window.UiTemplates.pendingOrgInfoHTML(org, window.AuthCore.PLANS);
        }, ORG);
        await shot(page, 'auth-pending');
        await expectStyles(page, [['#pending-org-info .org-kv', 'flexDirection', 'column'], ['#pending-org-info .org-kv-row', 'justifyContent', 'space-between'], ['#pending-org-info .mono', 'fontFamily', /JetBrains Mono/], ['#pending-org-info .c-warning', 'color', /^rgb/]], m => bad('ro\'yxatdan o\'tgandan keyingi ma\'lumot: ' + m));
        await page.evaluate(org => {
          document.getElementById('reg-invoice-content').innerHTML = window.UiTemplates.invoiceHTML(org, [], window.AuthCore.PLANS, new Date('2026-12-07T00:00:00Z'));
          document.getElementById('reg-invoice-modal').style.display = 'flex';      // index-auth.js dagi ochish yo'li bilan bir xil (CSSOM)
        }, ORG);
        await shot(page, 'auth-invoice');
        await expectStyles(page, [
          ['#reg-invoice-modal', 'zIndex', '5000'], ['#reg-invoice-modal .invoice-modal', 'maxWidth', '720px'], ['#reg-invoice-content', 'overflowY', 'auto'],
          ['#reg-invoice-content .inv-doc', 'backgroundColor', 'rgb(255, 255, 255)'], ['#reg-invoice-content .inv-table th', 'color', 'rgb(255, 255, 255)'], ['#reg-invoice-content .inv-brand-name', 'fontWeight', '800'],
        ], m => bad('ro\'yxatdan o\'tish hisob-fakturasi: ' + m));
        await page.click('#reg-invoice-close');
        if (await page.evaluate(() => getComputedStyle(document.getElementById('reg-invoice-modal')).display) !== 'none') bad('ro\'yxatdan o\'tish hisob-fakturasi yopilmadi');
        await page.evaluate(() => {
          window.UCAuthScreen.hide();
          const m = document.getElementById('trial-paywall');
          m.querySelector('.paywall-dots').innerHTML = Array.from({ length: 7 }, (_, i) => `<span class="pdot ${i < 5 ? 'filled' : ''}"></span>`).join('');   // src/js/app.js dagi qolip
          m.style.display = 'flex';
        });
        await shot(page, 'paywall');
        await expectStyles(page, [
          ['#trial-paywall', 'position', 'fixed'], ['#trial-paywall', 'zIndex', '9999'], ['.paywall-backdrop', 'position', 'absolute'], ['.paywall-panel', 'maxWidth', '420px'],
          ['.paywall-panel', 'textAlign', 'center'], ['.paywall-title', 'fontWeight', '700'], ['.paywall-benefits', 'textAlign', 'left'], ['.pdot.filled', 'width', '11px'], ['.pdot', 'borderRadius', '50%'],
        ], m => bad('to\'lov oynasi: ' + m));
        await page.evaluate(() => { document.getElementById('trial-paywall').style.display = 'none'; });
        if (await page.evaluate(() => getComputedStyle(document.getElementById('tpl-modal')).display) !== 'none') bad('#tpl-modal standart holatda yopiq emas');
        if (await page.evaluate(() => getComputedStyle(document.querySelector('.landing-cta-section .landing-container')).textAlign) !== 'center') bad('tanishtiruv sahifasi CTA markazda emas');
      } finally { await done(); }
    });

    // ── skriptli, lekin sodda sahifalar
    for (const file of ['validation.html', 'privacy.html', 'terms.html']) await step(file, async () => {
      const { page, done } = await open(file, undefined, file);
      try {
        await page.waitForTimeout(600);
        await shot(page, file.replace('.html', ''));
        if (!(await page.locator('h1').first().textContent() || '').trim()) bad(`${file}: sarlavha yo'q`);
      } finally { await done(); }
    });
  }
}
