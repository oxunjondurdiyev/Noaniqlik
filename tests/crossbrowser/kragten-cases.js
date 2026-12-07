/* TESTS/CROSSBROWSER/KRAGTEN-CASES.JS — P21: "Kragten" byudjet ko'rinishi haqiqiy brauzerda
   (LPU bilan SOLISHTIRISH ko'rinishi — egasi qarori R-29; hisob bu yerda tekshirilmaydi: sonlar —
   tests/engine/kragten.test.js va tests/fixtures/quam2012/ da).
     • 1440×900 va 390×844; uz (o'nlik vergul) va en (o'nlik nuqta); yorug' mavzu;
     • Natija → Byudjet: "Jadval / Pareto / Kragten" — uchinchi segment; bosilganda Kragten jadvali ko'rinadi
       (haqiqiy <table>, yashirin <caption>, 6 ta <th scope="col">; qator = kirish kattaligi);
     • natija kartasi, KPI va muvofiqlik bloki bosishdan keyin AYNAN o'zgarmagan; yangi asosiy tugma yo'q;
     • telefonda jadval o'z o'ramida gorizontal suriladi — sahifa emas;
     • o'nlik ajratgich: uz — vergul (nuqtali son yo'q), en — nuqta (vergulli son yo'q);
     • bosiladigan maydon ≥ 44 px, kontrast ≥ 4,5:1 (byudjet bloki);
     • qo'llanmaydigan holat (x + u(x) da model aniqlanmagan): tugma disabled, sababi title da VA ko'rinadigan matnda;
     • CSP buzilishi (XAV-01) — tests/crossbrowser/csp.js kuzatuvchisi ostida, har skrinshotdan keyin.
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=kragten`; CI da Firefox va WebKit ham). */
import path from 'node:path';
import { watchCsp } from './csp.js';
import { RESULT_CASES, showResults } from './results-cases.js';

const SIZES = [[1440, 900], [390, 844]];
const LANGS = ['uz', 'en'];
const LABEL = { uz: 'Kragten', en: 'Kragten' };

/** Qo'llanmaydigan holat: y = a / x, x = −0,5, u(x) = 0,5 → x + u(x) = 0 (nolga bo'lish). Faqat ekran sinovi uchun. */
async function loadUndefined(page) {
  await page.evaluate(() => {
    if (window.UCTemplates && window.UCTemplates.detach) window.UCTemplates.detach();
    window.appState.set({ template: null, points: [], currentPoint: null, combined: null, implicit: null, outputs: undefined, n: 1, params: ['a', 'x'],
      measurements: { a: ['1'], x: ['-0.5'] }, directions: [], covB: {}, typeA: {}, model: { formula: 'y = a / x', unit: '' },
      settings: { paired: false, P: 0.95, kMethod: 'k2', modelKind: 'value', autoMcm: false },
      typeB: [['a', 'u(a)', '0.01'], ['x', 'u(x)', '0.5']].map(([param, name, halfWidth], i) => ({ id: 'tb_k' + i, name, param, halfWidth, distribution: 'normal', k: '1' })) });
    window.UCShell.goStep('typeb');
    window.TypeB.calculate();
  });
  await page.waitForFunction(() => { const r = window.appState.get('combined'); return !!r && !r.error && r.y === -2; }, null, { timeout: 15000 });
}

export async function runKragten({ browser, server, name, out, problems, rows, auditInPage, limits }) {
  const theme = 'light';
  const single = RESULT_CASES.find(c => c.key === 'single');
  for (const lang of LANGS) for (const [w, h] of SIZES) {
    const tag = `${lang}-${w}x${h}`;
    const bad = msg => problems.push(`${name} kragten ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(([t, l]) => {
      try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', l); localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_seen_dash', '1'); } catch (_) { /* */ }
    }, [theme, lang]);
    const csp = await watchCsp(ctx, { name, problems, where: `kragten ${tag}` });      // XAV-01: har skrinshotdan keyin tekshiriladi
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    csp.onConsole(page, errors);      // ma'lum istisnolar — csp.js (yagona joy)
    try {
      await page.goto(server.url + '/index.html#app', { waitUntil: 'load' });
      await single.load(page);
      await showResults(page);

      // 1) segment va bosishdan oldingi holat
      const before = await page.evaluate(() => {
        const root = document.getElementById('results-content');
        const html = sel => (root.querySelector(sel) || {}).innerHTML || '';
        const seg = [...root.querySelectorAll('[data-budget-seg] [data-budget-view]')];
        return { views: seg.map(b => b.dataset.budgetView), tags: seg.map(b => b.tagName), label: (seg[2] || {}).textContent || '', disabled: !!(seg[2] || {}).disabled,
          hero: html('[data-results-block="hero"]'), kpi: html('[data-results-block="kpi"]'), conf: html('[data-results-block="conformity"]'),
          primary: document.querySelectorAll('#tab-results .btn-primary, #tab-results [data-primary]').length,
          panelHidden: (root.querySelector('[data-budget-panel="kragten"]') || { hidden: null }).hidden };
      });
      if (before.views.join(',') !== 'table,pareto,kragten') bad(`segmentlar: ${before.views.join(',')}`);
      if (before.tags.some(t => t !== 'BUTTON')) bad('segment tugmalari <button> emas');
      if (before.label.trim() !== LABEL[lang]) bad(`uchinchi segment yozuvi "${before.label}"`);
      if (before.disabled) bad('GUM hisobida Kragten tugmasi disabled');
      if (before.panelHidden !== true) bad('Kragten paneli standart holatda yopiq emas');

      await page.locator('[data-budget-view="kragten"]').scrollIntoViewIfNeeded();
      await page.click('[data-budget-view="kragten"]');
      await page.waitForSelector('[data-budget-panel="kragten"]:not([hidden]) table[data-kragten-table]');

      // 2) jadval va o'zgarmagan bloklar
      const st = await page.evaluate(() => {
        const root = document.getElementById('results-content'), p = root.querySelector('[data-budget-panel="kragten"]'), t = p.querySelector('table[data-kragten-table]');
        const html = sel => (root.querySelector(sel) || {}).innerHTML || '';
        const wrap = t.closest('.budget-table-wrap'), cap = t.querySelector('caption');
        const capBox = cap ? cap.getBoundingClientRect() : null;
        const text = sel => ((p.querySelector(sel) || {}).textContent || '').trim();
        return { rows: t.querySelectorAll('[data-kragten-row]').length, params: (window.appState.get('params') || []).length, th: t.querySelectorAll('thead th[scope="col"]').length,
          caption: !!cap && cap.textContent.trim().length > 0, capHidden: !!capBox && capBox.width <= 2 && capBox.height <= 2,
          nums: [...t.querySelectorAll('td.num')].map(td => td.textContent.trim()), u: text('[data-kragten-u]'), lpu: text('[data-kragten-lpu]'), rel: text('[data-kragten-rel]'), note: text('[data-kragten-note]'),
          tableHidden: (root.querySelector('[data-budget-panel="table"]') || {}).hidden, selected: root.querySelector('[data-budget-view="kragten"]').getAttribute('aria-selected'),
          hero: html('[data-results-block="hero"]'), kpi: html('[data-results-block="kpi"]'), conf: html('[data-results-block="conformity"]'),
          primary: document.querySelectorAll('#tab-results .btn-primary, #tab-results [data-primary]').length,
          pageScroll: document.documentElement.scrollWidth - window.innerWidth, wrapOverflow: wrap ? getComputedStyle(wrap).overflowX : '', wrapScroll: wrap ? wrap.scrollWidth - wrap.clientWidth : 0,
          inline: p.querySelectorAll('[style]').length, text: p.innerText };
      });
      if (st.rows !== st.params || !st.rows) bad(`qatorlar ${st.rows}, kirish kattaliklari ${st.params}`);
      if (st.th !== 6) bad(`<th scope="col"> soni ${st.th} (6 bo'lishi kerak)`);
      if (!st.caption || !st.capHidden) bad('jadvalda yashirin <caption> yo\'q yoki u ko\'rinadi');
      if (st.tableHidden !== true || st.selected !== 'true') bad('Kragten tanlanganda "Jadval" paneli yopilmadi yoki aria-selected yo\'q');
      if (st.hero !== before.hero) bad('natija kartasi o\'zgardi');
      if (st.kpi !== before.kpi) bad('KPI o\'zgardi');
      if (st.conf !== before.conf) bad('muvofiqlik bloki o\'zgardi');
      if (st.primary !== before.primary) bad(`asosiy tugmalar soni o'zgardi: ${before.primary} → ${st.primary}`);
      if (st.inline) bad(`inline uslub: ${st.inline}`);
      if (!st.u || !st.lpu || !/%/.test(st.rel) || !st.note) bad(`xulosa qatorlari to'liq emas: ${JSON.stringify([st.u, st.lpu, st.rel, st.note.slice(0, 40)])}`);
      if (/\bnull\b|\bundefined\b|NaN|\{[a-z0-9_]+\}/.test(st.text)) bad(`to'ldirilmagan matn: ${st.text.slice(0, 160)}`);
      // o'nlik ajratgich: uz — vergul, en — nuqta (jadval va xulosa qatorlari)
      const all = [...st.nums, st.u, st.lpu, st.rel];
      const wrong = lang === 'uz' ? all.filter(s => /\d\.\d/.test(s)) : all.filter(s => /\d,\d/.test(s));
      const right = lang === 'uz' ? all.some(s => /\d,\d/.test(s)) : all.some(s => /\d\.\d/.test(s));
      if (wrong.length) bad(`o'nlik ajratgich noto'g'ri (${lang}): ${wrong.slice(0, 5).join(' | ')}`);
      if (!right) bad(`kutilgan o'nlik ajratgichli son topilmadi (${lang})`);
      // sahifa gorizontal surilmaydi; tor ekranda jadval o'z o'ramida suriladi
      if (st.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${st.pageScroll} px)`);
      if (!/auto|scroll/.test(st.wrapOverflow)) bad(`jadval o'rami overflow-x: ${st.wrapOverflow}`);
      if (w < 720 && !(st.wrapScroll > 0)) bad('telefonda jadval o\'z o\'ramida surilmaydi (kesilgan bo\'lishi mumkin)');

      const au = await page.evaluate(auditInPage, { ...limits, scope: '[data-results-block="budget"]' });
      if (au.tap.length) bad(`< ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
      if (au.contrast.length) bad(`kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
      await page.locator('[data-budget-panel="kragten"]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `${name}-kragten-${tag}.png`) });
      await csp.check('jadval', page);
      rows.push({ screen: 'kragten', size: `${w}x${h}`, theme, lang, tap: au.tap.length, contrast: au.contrast.length, overflow: st.pageScroll > 1 });

      // 3) qo'llanmaydigan holat — bitta o'lchamda yetarli (har til)
      if (w === 1440) {
        await loadUndefined(page);
        await showResults(page);
        const na = await page.evaluate(() => {
          const root = document.getElementById('results-content'), b = root.querySelector('[data-budget-view="kragten"]'), p = root.querySelector('[data-kragten-na]');
          const vis = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
          return { has: !!b, disabled: !!b && b.disabled, title: b ? b.title : '', text: p ? p.textContent.trim() : '', visible: vis(p), code: p ? p.dataset.kragtenNa : '',
            described: !!b && !!p && b.getAttribute('aria-describedby') === p.id, panel: !!root.querySelector('[data-budget-panel="kragten"]'),
            tableShown: (root.querySelector('[data-budget-panel="table"]') || {}).hidden === false, hero: !!root.querySelector('[data-hero]') };
        });
        if (!na.has || !na.disabled) bad('qo\'llanmaydigan holatda Kragten tugmasi disabled emas');
        if (!na.title || !na.text || !na.visible) bad(`sabab title da yoki ko'rinadigan matnda yo'q (title "${na.title}", matn "${na.text}")`);
        if (na.code !== 'kragten_undefined_at_shift') bad(`sabab kodi "${na.code}"`);
        if (!na.described) bad('aria-describedby sabab matniga bog\'lanmagan');
        if (na.panel || !na.tableShown) bad('qo\'llanmaydigan holatda Kragten paneli bor yoki "Jadval" ko\'rsatilmagan');
        if (!na.hero) bad('qo\'llanmaydigan holatda natija kartasi yo\'q (LPU natijasi Kragtenga bog\'liq bo\'lmasligi kerak)');
        const au2 = await page.evaluate(auditInPage, { ...limits, scope: '[data-results-block="budget"]' });
        if (au2.contrast.length) bad(`o'chiq holat — kontrast: ${au2.contrast.slice(0, 6).join('; ')}`);
        await page.locator('[data-kragten-na]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `${name}-kragten-na-${tag}.png`) });
        rows.push({ screen: 'kragten-na', size: `${w}x${h}`, theme, lang, tap: au2.tap.length, contrast: au2.contrast.length, overflow: false });
      }
    } catch (e) {
      bad(String(e && e.message || e).split('\n')[0]);
    }
    await csp.check('oxiri', page);
    if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    await ctx.close();
  }
}
