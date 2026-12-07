/* TESTS/CROSSBROWSER/HISTOGRAM-CASES.JS — P16b: noaniqlik tasmasidagi MCM gistogrammasi haqiqiy brauzerda
   (hisob bu yerda tekshirilmaydi: sanoqlar — tests/engine/montecarlo.test.js, brauzerlararo tenglik — test:browsers).
     • 1440×900 va 390×844; ikkala mavzu (qorong'i — uz, o'nlik vergul; yorug' — en, o'nlik nuqta);
     • termometr MS-MK-3 namunasi (`legacy-thermometer`, joriy nuqta; zichlik namunasi yaramaydi — unda korrelyatsiyalangan
       normal bo'lmagan kirishlar bor, MCM natija bermaydi: M2): LPU → MCM qaror qoidasi (P20) MCM ni talab qiladi →
       MCM AVTOMATIK boshlanadi (Web Worker, `histogram: true`) → tasmada ≤ 100 ta ustun (<rect>), ustki chiziq, legenda "Oraliqdan tashqarida: N (… %)";
     • ustunlar chizma ichida (kesilmaydi), inline uslub yo'q, SVG `aria-label` da gistogramma nomi va M;
     • sonlar: M — vergul rejimida U+202F bilan; ulush — o'nlik ajratgich bilan; `data-*` — nuqta bilan;
     • natija kartasi ekranga sig'adi (P22-3 mezoni: bottom ≤ innerHeight), kontrast ≥ 4,5:1 (karta matni);
     • Vizual laboratoriya (1440×900): "Dvigatel gistogrammasi bilan solishtirish" — animatsiyadan keyin faol, bosilganda
       ikkinchi rangdagi ustunlar va legenda; hech narsa saqlanmaydi;
     • CSP buzilishi (XAV-01) — tests/crossbrowser/csp.js kuzatuvchisi ostida, har skrinshotdan keyin.
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=histogram`; CI da Firefox va WebKit ham). */
import path from 'node:path';
import { watchCsp } from './csp.js';
import { RESULT_CASES, showResults } from './results-cases.js';

const SIZES = [[1440, 900], [390, 844]];
const VARIANTS = [{ theme: 'dark', lang: 'uz' }, { theme: 'light', lang: 'en' }];
const MCM_TIMEOUT = 120000;      // adaptiv MCM (n_dig = 2, δ/5): Chromium da ≈ 8 s; sekin CI mashinasi uchun zaxira

export async function runHistogram({ browser, server, name, out, problems, rows, auditInPage, limits }) {
  const sample = RESULT_CASES.find(c => c.key === 'multi');
  for (const { theme, lang } of VARIANTS) for (const [w, h] of SIZES) {
    const tag = `${theme}-${lang}-${w}x${h}`;
    const bad = msg => problems.push(`${name} histogram ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(([t, l]) => {
      try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', l); localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_seen_dash', '1'); } catch (_) { /* */ }
    }, [theme, lang]);
    const csp = await watchCsp(ctx, { name, problems, where: `histogram ${tag}` });      // XAV-01: har skrinshotdan keyin tekshiriladi
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    csp.onConsole(page, errors);      // ma'lum istisnolar — csp.js (yagona joy)
    try {
      await page.goto(server.url + '/index.html#app', { waitUntil: 'load' });
      await sample.load(page);
      await showResults(page);
      // MCM avtomatik (P20) — natija kelguncha kutiladi; gistogramma natija bilan birga chiziladi
      await page.waitForSelector('#results-content [data-hero] .ribbon-mc-hist rect', { timeout: MCM_TIMEOUT, state: 'attached' });
      await page.evaluate(() => window.scrollTo(0, 0));

      const st = await page.evaluate(() => {
        const hero = document.querySelector('#results-content [data-hero]'), svg = hero.querySelector('svg.ribbon'), g = svg.querySelector('.ribbon-mc-hist');
        const sb = svg.getBoundingClientRect(), hb = hero.getBoundingClientRect();
        const rects = [...g.querySelectorAll('rect')].map(r => r.getBoundingClientRect());
        const lg = hero.querySelector('[data-ribbon-hist-legend]'), outEl = hero.querySelector('span[data-ribbon-hist-outside]');
        const vis = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
        const line = g.querySelector('.ribbon-mc-hist-line');
        const mc = window.Results && window.Results.currentMC ? window.Results.currentMC() : null;
        return {
          rects: rects.length, declared: Number(g.dataset.ribbonHist),
          inside: rects.every(r => r.left >= sb.left - 0.5 && r.right <= sb.right + 0.5 && r.top >= sb.top - 0.5 && r.bottom <= sb.bottom + 0.5 && r.width > 0 && r.height >= 0),
          tallest: Math.max(...rects.map(r => r.height)), svgH: sb.height,
          fill: getComputedStyle(g.querySelector('rect')).fill, stroke: getComputedStyle(line).stroke, lineD: (line.getAttribute('d') || '').length,
          aria: svg.getAttribute('aria-label') || '', title: (g.querySelector('title') || {}).textContent || '',
          legend: lg ? lg.textContent : '', legendVisible: vis(lg), outside: outEl ? outEl.textContent : '', outsideData: outEl ? outEl.dataset.ribbonHistOutside : '',
          inline: hero.querySelectorAll('[style]').length + hero.querySelectorAll('style').length,
          heroBottom: hb.bottom, innerHeight, pageScroll: document.documentElement.scrollWidth - innerWidth,
          hist: mc && mc.histogram ? { bins: mc.histogram.bins, M: mc.histogram.M, sum: mc.histogram.counts.reduce((a, b) => a + b, 0) + mc.histogram.under + mc.histogram.over, plain: Array.isArray(mc.histogram.counts) } : null,
          nohist: !!hero.querySelector('[data-ribbon-nohist]'), text: hero.innerText,
        };
      });
      if (!(st.rects >= 1 && st.rects <= 100)) bad(`ustunlar soni ${st.rects} (1 … 100 bo'lishi kerak)`);
      if (st.rects !== st.declared) bad(`data-ribbon-hist = ${st.declared}, <rect> = ${st.rects}`);
      if (!st.inside) bad('ustun chizmadan tashqariga chiqqan (kesilgan)');
      if (!(st.tallest > 4)) bad(`eng baland ustun ${st.tallest}px — ko'rinmaydi`);
      if (!st.lineD || !st.stroke || st.stroke === 'none') bad('ustki chegara chizig\'i yo\'q yoki rangsiz');
      if (!st.fill || st.fill === 'none' || /rgba?\(0, 0, 0(, 0)?\)/.test(st.fill)) bad(`ustun rangi token orqali berilmagan: ${st.fill}`);
      if (st.inline) bad(`inline uslub: ${st.inline}`);
      if (!st.hist || st.hist.bins !== 100 || st.hist.sum !== st.hist.M || !st.hist.plain) bad(`natijadagi gistogramma: ${JSON.stringify(st.hist)}`);
      if (!st.title || !st.aria.endsWith(st.title)) bad(`aria-label gistogramma nomi bilan tugamaydi: "${st.aria.slice(-80)}"`);
      if (!/M = \d/.test(st.title) || !/100/.test(st.title)) bad(`gistogramma nomi: "${st.title}"`);
      if (!st.legendVisible) bad('legenda ko\'rinmaydi');
      if (st.nohist) bad('gistogramma bor, lekin "gistogrammasiz" izohi chiqqan');
      // sonlar: uz — M tor bo'sh joy bilan, ulush vergul bilan; en — ulush nuqta bilan; data-* — butun son (mahalliylashtirilmagan)
      if (lang === 'uz') {
        if (!/M = \d{1,3}( \d{3})+/.test(st.title)) bad(`M tor bo'sh joy (U+202F) bilan emas: "${st.title}"`);
        if (!/^Oraliqdan tashqarida: [\d ]+ \(\d+,\d\d %\)\.$/.test(st.outside)) bad(`chetlar yorlig'i: "${st.outside}"`);
        if (/\d\.\d/.test(st.legend)) bad(`legendada nuqtali son (uz): "${st.legend}"`);
      } else {
        if (!/^Outside the range: [\d,.\s]+ \(\d+\.\d\d %\)\.$/.test(st.outside)) bad(`chetlar yorlig'i: "${st.outside}"`);
        if (!/0\.05 % and 99\.95 %/.test(st.legend)) bad(`kvantillar: "${st.legend}"`);
      }
      if (!/^\d+$/.test(st.outsideData)) bad(`data-ribbon-hist-outside = "${st.outsideData}"`);
      if (/\bnull\b|\bundefined\b|NaN|\{[a-zA-Z0-9_]+\}/.test(st.text)) bad(`to'ldirilmagan matn: ${st.text.slice(0, 160)}`);
      if (st.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${st.pageScroll} px)`);
      if (st.heroBottom > st.innerHeight + 0.5) bad(`natija kartasi ekranga sig'maydi: bottom ${Math.round(st.heroBottom)} > ${st.innerHeight}`);

      const au = await page.evaluate(auditInPage, { ...limits, scope: '#results-content [data-hero]' });
      if (au.contrast.length) bad(`kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
      await page.screenshot({ path: path.join(out, `${name}-histogram-${tag}.png`) });
      await csp.check('tasma', page);
      rows.push({ screen: 'histogram', size: `${w}x${h}`, theme, lang, tap: au.tap.length, contrast: au.contrast.length, overflow: st.pageScroll > 1 });

      // Vizual laboratoriya — bitta o'lchamda yetarli (har mavzu)
      if (w === 1440) {
        await page.evaluate(() => window.UCShell.go('vizlab'));
        await page.waitForSelector('[data-vz-key="mc-run"]');
        const pre = await page.evaluate(() => ({ disabled: document.querySelector('[data-vz-key="mc-compare"]').disabled, tag: document.querySelector('[data-vz-key="mc-compare"]').tagName,
          keys: Object.keys(localStorage).sort().join(','), session: Object.keys(sessionStorage).sort().join(',') }));
        if (pre.tag !== 'BUTTON' || !pre.disabled) bad('solishtirish tugmasi animatsiyadan oldin faol (yoki <button> emas)');
        await page.click('[data-vz-key="mc-run"]');
        await page.waitForFunction(() => !document.querySelector('[data-vz-key="mc-compare"]').disabled, null, { timeout: MCM_TIMEOUT });
        await page.click('[data-vz-key="mc-compare"]');
        await page.waitForSelector('[data-mc-engine-hist] .vz-bar-engine', { timeout: MCM_TIMEOUT, state: 'attached' });
        const vz = await page.evaluate(() => {
          const root = document.querySelector('[data-mc-engine-hist]').closest('svg'), sb = root.getBoundingClientRect();
          const bars = [...root.querySelectorAll('.vz-bar-engine')], lg = document.querySelector('[data-mc-engine-legend]');
          const box = bars.map(b => b.getBoundingClientRect());
          return { bars: bars.length, inside: box.every(r => r.left >= sb.left - 0.5 && r.right <= sb.right + 0.5 && r.top >= sb.top - 0.5 && r.bottom <= sb.bottom + 0.5),
            fill: getComputedStyle(bars[0]).fill, teachFill: (document.querySelector('.vz-bar') ? getComputedStyle(document.querySelector('.vz-bar')).fill : ''),
            legend: lg.textContent, legendHidden: lg.hidden, inline: document.querySelectorAll('#tab-vizlab [style], .vz-root [style]').length,
            keys: Object.keys(localStorage).sort().join(','), session: Object.keys(sessionStorage).sort().join(',') };
        });
        if (!(vz.bars >= 1 && vz.bars <= 100)) bad(`Vizual laboratoriya: dvigatel ustunlari ${vz.bars}`);
        if (!vz.inside) bad('Vizual laboratoriya: dvigatel ustuni chizmadan chiqqan');
        if (vz.legendHidden || !/M = \d/.test(vz.legend) || !/100/.test(vz.legend)) bad(`Vizual laboratoriya: legenda "${vz.legend}"`);
        if (vz.teachFill && vz.fill === vz.teachFill) bad('Vizual laboratoriya: dvigatel gistogrammasi ikkinchi rangda emas');
        if (vz.inline) bad(`Vizual laboratoriya: inline uslub ${vz.inline}`);
        if (vz.keys !== pre.keys || vz.session !== pre.session) bad(`Vizual laboratoriya nimadir saqladi: ${pre.keys} → ${vz.keys}; ${pre.session} → ${vz.session}`);
        const au2 = await page.evaluate(auditInPage, { ...limits, scope: '.vz-grid-mc' });
        if (au2.tap.length) bad(`Vizual laboratoriya — < ${limits.minTap}px: ${au2.tap.slice(0, 6).join('; ')}`);
        if (au2.contrast.length) bad(`Vizual laboratoriya — kontrast: ${au2.contrast.slice(0, 6).join('; ')}`);
        await page.locator('[data-mc-engine-hist]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `${name}-histogram-vizlab-${tag}.png`) });
        await csp.check('vizlab', page);
        rows.push({ screen: 'histogram-vizlab', size: `${w}x${h}`, theme, lang, tap: au2.tap.length, contrast: au2.contrast.length, overflow: false });
      }
    } catch (e) {
      bad(String(e && e.message || e).split('\n')[0]);
    }
    await csp.check('oxiri', page);
    if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    await ctx.close();
  }
}
