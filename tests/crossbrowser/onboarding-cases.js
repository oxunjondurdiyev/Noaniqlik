/* TESTS/CROSSBROWSER/ONBOARDING-CASES.JS — P22-6b (audit UX-14, UX-16): haqiqiy brauzerda
     • kirish (tanishtiruv) sahifasi — auditoriya bo'yicha 3 blok: 3 o'lcham × 2 mavzu; ustunlar soni (≥ 1180 px — 3,
       720–1179 px — 2, telefon — 1), shablonlar soni katalogdan, BETA va "(tekshirilmagan)" belgilari, to'ldirilmagan
       o'rinbosar / "null" yo'q, gorizontal surilish yo'q, kontrast ≥ 4,5:1; til almashganda bloklar qayta chiziladi;
     • birinchi kirish yo'riqnomasi — 4 qadam skrinshoti; Bosh sahifaga birinchi kelganda ochiladi, tanishtiruv sahifasida
       va `#lab` havolasida ochilmaydi; fokus sarlavhada va dialog ichida qoladi; Esc = "O'tkazib yuborish"; yopilgach fokus
       "Yangi hisob" kartasida; "O'tkazib yuborish" va qayta yuklashdan keyin chiqmaydi; "Qisqa yo'riqnoma" havolasi qayta
       ochadi; tugmalar ≥ 44 px; `localStorage` ishlamasa — xato yo'q va bir seansda bir martadan ko'p chiqmaydi.
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=onboarding`). */
import path from 'node:path';
import { watchCsp } from './csp.js';

export const TOUR_STEP_KEYS = ['home', 'model', 'data', 'results'];

/** Kutilgan ustunlar soni (src/css/home.css: 1179 px va 719 px chegaralari). */
export const audienceColumns = w => (w >= 1180 ? 3 : w >= 720 ? 2 : 1);

/* Ma'lum konsol xabari (WebKit + Firebase Auth `apis.google.com`, CSP ataylab rad etadi) — XAV-01 dan boshlab YAGONA joyda:
   tests/crossbrowser/csp.js (KNOWN_CONSOLE; ro'yxat kengaytirilmaydi — docs/RISKS.md R-32, P22-6b). */

export async function runOnboarding({ browser, server, name, sizes, themes, out, problems, rows, auditInPage, limits }) {
  for (const [w, h] of sizes) for (const theme of themes) {
    const tag = `${w}x${h}-${theme}`;
    const bad = msg => problems.push(`${name} onboarding ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(t => { try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', 'uz'); } catch (_) { /* */ } }, theme);
    const csp = await watchCsp(ctx, { name, problems, where: `onboarding ${tag}` });      // XAV-01: har skrinshotdan keyin tekshiriladi
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    csp.onConsole(page, errors);      // ma'lum istisnolar — csp.js (yagona joy)
    const audit = async (scope, id) => {
      const au = await page.evaluate(auditInPage, { ...limits, scope });
      if (au.tap.length) bad(`${id}: < ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
      if (au.contrast.length) bad(`${id}: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
      if (au.overflow > 1) bad(`${id}: gorizontal surilish ${au.overflow}px`);
      if (au.animations) bad(`${id}: prefers-reduced-motion da ${au.animations} ta animatsiya`);
      if (au.nullAttr.length) bad(`${id}: ${au.nullAttr.slice(0, 4).join('; ')}`);
    };
    const tourState = () => page.evaluate(() => {
      const d = document.getElementById('tour'), a = document.activeElement;
      let modal = null;
      try { modal = d.matches(':modal'); } catch (_) { /* eski brauzer */ }
      const r = d.getBoundingClientRect();
      return {
        open: d.open, modal, step: d.dataset.tourStep || '', count: document.getElementById('tour-count').textContent,
        title: document.getElementById('tour-title').textContent, text: document.getElementById('tour-text').textContent,
        next: document.getElementById('tour-next').textContent, backHidden: document.getElementById('tour-back').hidden,
        focus: a ? (a.id || (a.hasAttribute('data-home-new') ? 'home-new' : a.hasAttribute('data-tour-open') ? 'tour-open' : a.tagName)) : '',
        inside: !!a && (d.contains(a) || a === document.body),
        fits: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5,
        stored: (() => { try { return localStorage.getItem('uc_tour_v1'); } catch (_) { return 'xato'; } })(),
      };
    });

    try {
      /* ── 1. Kirish sahifasi: auditoriya bloklari ── */
      await page.goto(server.url + '/index.html', { waitUntil: 'load' });
      await page.waitForFunction(() => /^\d+$/.test((document.querySelector('[data-landing-stat="templates"]') || {}).textContent || ''), null, { timeout: 20000 });
      await page.waitForSelector('#landing-audience-grid [data-aud-item="templates"]');
      const land = await page.evaluate(() => {
        const grid = document.getElementById('landing-audience-grid');
        const cards = [...grid.querySelectorAll('[data-aud-block]')];
        const txt = k => { const el = grid.querySelector(`[data-aud-item="${k}"]`); return el ? el.textContent : null; };
        return {
          screen: ['home-screen', 'dash-screen', 'app'].filter(id => !document.getElementById(id).classList.contains('hidden')).join(','),
          tourOpen: document.getElementById('tour').open,
          blocks: cards.map(c => c.dataset.audBlock),
          cols: new Set(cards.map(c => Math.round(c.getBoundingClientRect().left))).size,
          items: cards.map(c => c.querySelectorAll('[data-aud-item]').length),
          stat: document.querySelector('[data-landing-stat="templates"]').textContent,
          templates: txt('templates'), micro: txt('micro'), pt: txt('pt'), regression: txt('regression'),
          microBeta: !!grid.querySelector('[data-aud-item="micro"] [data-aud-beta]'),
          betas: grid.querySelectorAll('[data-aud-beta]').length,
          unverified: [...grid.querySelectorAll('[data-aud-unverified]')].map(e => e.closest('[data-aud-item]').dataset.audItem),
          all: grid.textContent, how: document.getElementById('landing-how').textContent,
          old: document.querySelectorAll('.features-grid, .feat-card').length,
          byBlock: Object.fromEntries(cards.map(c => [c.dataset.audBlock, [...c.querySelectorAll('[data-aud-item]')].map(e => e.dataset.audItem)])),
          brand: (() => { const b = document.querySelector('.landing-brand'); const s = b.querySelector('span');
            return { label: b.getAttribute('aria-label') || '', spanShown: !!s && getComputedStyle(s).display !== 'none' && s.textContent.trim() !== '' }; })(),
        };
      });
      if (land.screen !== 'home-screen') bad(`toza brauzer tanishtiruv sahifasidan ochilmadi (${land.screen})`);
      if (land.tourOpen) bad('yo\'riqnoma tanishtiruv sahifasida ochildi');
      if (land.blocks.join(',') !== 'calibration,testing,medical') bad(`bloklar: ${land.blocks.join(',')}`);
      if (land.cols !== audienceColumns(w)) bad(`ustunlar soni ${land.cols} (kutilgan ${audienceColumns(w)})`);
      if (land.items.some(n => n < 4)) bad(`blokdagi bandlar soni: ${land.items.join(', ')}`);
      if (!land.templates || !land.templates.includes(land.stat)) bad(`shablonlar soni blokda (${land.templates}) statistikadagi (${land.stat}) bilan mos emas`);
      // P19 (ISO 19036:2019): mikrobiologiya BETA emas — blokda BETA belgisi yo'q, standart shifri bor
      if (land.microBeta || land.betas !== 0 || !/ISO 19036:2019/.test(land.micro || '')) bad(`mikrobiologiya: P19 dan keyin BETA qolgan yoki shifr yo'q (${land.micro})`);
      // D-28 (egasi qarori 2026-12-09): yangi PT seriyalari qoidasi ISO 13528 §9.7.2 bilan tekshirilgan — belgi YO'Q
      if (land.unverified.includes('pt') || /\(tekshirilmagan\)/.test(land.pt || '')) bad(`malaka sinovlari: D-28 dan keyin "(tekshirilmagan)" qolgan (${land.pt})`);
      if (!/ISO 28037:2026/.test(land.regression || '')) bad(`standart shifri qo'yilmagan (${land.regression})`);
      if (/[{}]|\bnull\b|undefined|NaN/.test(land.all)) bad('bloklarda to\'ldirilmagan o\'rinbosar yoki "null" / "undefined"');
      if (/sonini belgilang|Sozlamani yuklang|preset/i.test(land.how)) bad('"Qanday ishlaydi" da eskirgan qadam matni');
      if (land.old) bad('eski "features" bo\'limi qolgan');
      // egasi qarori 2026-12-03: namuna olish — sinov blokida; QC — sinov va tibbiy bloklarda
      if (!land.byBlock.testing.includes('sampling') || land.byBlock.medical.includes('sampling')) bad(`namuna olish bandi sinov blokida emas (${JSON.stringify(land.byBlock)})`);
      if (!land.byBlock.testing.includes('qc') || !land.byBlock.medical.includes('qc')) bad(`QC bandi sinov va tibbiy bloklarda emas (${JSON.stringify(land.byBlock)})`);
      // brend havolasining nomi: yozuv yashirilgan bo'lsa ham (telefon) aria-label bor
      if (!land.brand.spanShown && !/UncertaintyCalc/.test(land.brand.label)) bad('brend havolasining nomi yo\'q (yozuv yashirin, aria-label yo\'q)');
      for (const sel of ['#landing-audience', '#landing-how']) {
        await page.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'start' }), sel);
        await page.waitForTimeout(120);
        await audit(sel, `kirish sahifasi ${sel}`);
        if (sel === '#landing-audience') await page.screenshot({ path: path.join(out, `${name}-landing-audience-${tag}.png`) });
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(out, `${name}-landing-${tag}.png`), fullPage: true });
      rows.push({ screen: 'landing', tag, cols: land.cols, items: land.items, templates: land.stat });
      // til almashganda bloklar qayta chiziladi (shifr va son o'zgarmaydi)
      await page.evaluate(() => window.i18n.setLang('en'));
      await page.waitForFunction(() => /Calibration laboratory/.test(document.getElementById('landing-audience-grid').textContent), null, { timeout: 5000 }).catch(() => bad('til almashganda bloklar yangilanmadi'));
      const en = await page.evaluate(() => document.getElementById('landing-audience-grid').textContent);
      if (!/ISO 28037:2026/.test(en) || /\(not verified\)/.test(en) !== land.unverified.length > 0 || !en.includes(land.stat)) bad('inglizcha bloklarda shifr / belgi / son yo\'q');
      await page.evaluate(() => window.i18n.setLang('uz'));

      /* ── 2. Yo'riqnoma: Bosh sahifaga birinchi kelganda ochiladi ── */
      await page.click('#btn-home-start');
      await page.waitForSelector('dialog#tour[open]', { timeout: 5000 }).catch(() => bad('Bosh sahifaga birinchi kelganda yo\'riqnoma ochilmadi'));
      let st = await tourState();
      if (st.modal === false) bad('dialog modal emas (showModal)');
      if (st.focus !== 'tour-title') bad(`ochilganda fokus sarlavhada emas (${st.focus})`);
      if (st.count !== '1 / 4' || st.step !== 'home' || !st.backHidden) bad(`1-qadam holati: ${st.count}, ${st.step}, "Orqaga" ${st.backHidden ? 'yashirin' : 'ko\'rinadi'}`);
      if (!st.fits) bad('dialog ekranga sig\'madi');
      if (st.stored) bad(`belgi oldindan yozilgan (${st.stored})`);
      await page.screenshot({ path: path.join(out, `${name}-tour-1-${tag}.png`) });
      await audit('#tour', 'yo\'riqnoma 1-qadam');
      // "O'tkazib yuborish" → yopiladi, belgi 'done', fokus "Yangi hisob" kartasida; qayta yuklashdan keyin chiqmaydi
      await page.click('#tour-skip');
      st = await tourState();
      if (st.open) bad('"O\'tkazib yuborish" dialogni yopmadi');
      if (st.stored !== 'done') bad(`"O'tkazib yuborish" dan keyin belgi: ${st.stored}`);
      if (st.focus !== 'home-new') bad(`yopilgach fokus "Yangi hisob" kartasida emas (${st.focus})`);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(400);
      st = await tourState();
      if (st.open) bad('qayta yuklashdan keyin yo\'riqnoma yana chiqdi');
      if (await page.evaluate(() => document.getElementById('dash-screen').classList.contains('hidden'))) bad('qayta yuklashdan keyin Bosh sahifa ochilmadi');

      /* ── 3. Qayta ko'rsatish ("Qisqa yo'riqnoma") — 4 qadam, klaviatura ── */
      await page.click('#dash-screen [data-tour-open]');
      await page.waitForSelector('dialog#tour[open]', { timeout: 5000 }).catch(() => bad('"Qisqa yo\'riqnoma" havolasi dialogni ochmadi'));
      const seenText = [];
      for (let i = 0; i < TOUR_STEP_KEYS.length; i++) {
        st = await tourState();
        if (st.step !== TOUR_STEP_KEYS[i] || st.count !== `${i + 1} / 4`) bad(`${i + 1}-qadam: ${st.step} ${st.count}`);
        if (!st.title.trim() || !st.text.trim() || seenText.includes(st.text)) bad(`${i + 1}-qadam: matn bo'sh yoki takror`);
        if (/\bnull\b|undefined|[{}]/.test(st.title + st.text)) bad(`${i + 1}-qadam: "null" / o'rinbosar`);
        if (st.backHidden !== (i === 0)) bad(`${i + 1}-qadam: "Orqaga" holati noto'g'ri`);
        if (st.next !== (i === 3 ? 'Tugatish' : 'Keyingi')) bad(`${i + 1}-qadam: tugma yozuvi "${st.next}"`);
        if (!st.fits) bad(`${i + 1}-qadam: dialog ekranga sig'madi`);
        seenText.push(st.text);
        if (i > 0) { await page.screenshot({ path: path.join(out, `${name}-tour-${i + 1}-${tag}.png`) }); await audit('#tour', `yo'riqnoma ${i + 1}-qadam`); }
        if (i === 1) {
          // "Orqaga" → 1-qadam → yana "Keyingi"; Tab fokusni dialogdan chiqarmaydi
          await page.click('#tour-back');
          if ((await tourState()).step !== 'home') bad('"Orqaga" 1-qadamga qaytarmadi');
          await page.click('#tour-next');
          for (let k = 0; k < 7; k++) { await page.keyboard.press('Tab'); if (!(await tourState()).inside) { bad('Tab fokusni dialogdan chiqardi'); break; } }
        }
        if (i < 3) await page.click('#tour-next');
      }
      rows.push({ screen: 'tour', tag, steps: seenText.length });
      await page.click('#tour-next');                                  // "Tugatish"
      st = await tourState();
      if (st.open || st.focus !== 'home-new' || st.stored !== 'done') bad(`"Tugatish": ochiq=${st.open}, fokus=${st.focus}, belgi=${st.stored}`);
      // Esc = "O'tkazib yuborish"
      await page.click('#dash-screen [data-tour-open]');
      await page.waitForSelector('dialog#tour[open]');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(80);
      st = await tourState();
      if (st.open || st.focus !== 'home-new') bad(`Esc: ochiq=${st.open}, fokus=${st.focus}`);
      // qadam panellaridagi yagona asosiy tugma qoidasi buzilmagan: dialogda data-primary yo'q
      if (await page.evaluate(() => document.querySelectorAll('#tour [data-primary]').length)) bad('dialogda data-primary bor');
      if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    } catch (e) { bad('xato: ' + (e && e.message || e)); }
    await csp.check('oxiri', page);
    await ctx.close();

    /* ── 4. `#lab` havolasi: yo'riqnoma ko'rsatilmaydi (toza brauzer) ── */
    const ctx2 = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    try {
      const csp2 = await watchCsp(ctx2, { name, problems, where: `onboarding ${tag} #lab` });
      const p2 = await ctx2.newPage();
      await p2.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
      await p2.goto(server.url + '/index.html#lab', { waitUntil: 'load' });
      await p2.waitForTimeout(500);
      if (await p2.evaluate(() => document.getElementById('tour').open)) bad('#lab havolasida yo\'riqnoma ochildi');
      await csp2.check('Vizual laboratoriya (#lab)', p2);
    } catch (e) { bad('#lab: ' + (e && e.message || e)); }
    await ctx2.close();

    /* ── 5. localStorage ishlamaydi (uc_tour_v1 ni o'qish / yozish xato beradi): yo'riqnoma xato bermaydi,
          bir seansda bir martadan ko'p chiqmaydi (holat xotirada) ── */
    const ctx3 = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    try {
      await ctx3.addInitScript(() => {
        const get = Storage.prototype.getItem, set = Storage.prototype.setItem;
        Storage.prototype.getItem = function (k) { if (k === 'uc_tour_v1') throw new Error('storage off'); return get.call(this, k); };
        Storage.prototype.setItem = function (k, v) { if (k === 'uc_tour_v1') throw new Error('storage off'); return set.call(this, k, v); };
      });
      const p3 = await ctx3.newPage();
      const errs = [];
      p3.on('pageerror', e => errs.push(String(e && e.message || e)));
      await p3.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
      await p3.goto(server.url + '/index.html', { waitUntil: 'load' });
      await p3.click('#btn-home-start');
      await p3.waitForSelector('dialog#tour[open]', { timeout: 5000 }).catch(() => bad('xotirasiz: yo\'riqnoma ochilmadi'));
      await p3.click('#tour-skip');
      const again = await p3.evaluate(async () => {
        window.App.showScreen('home'); window.App.showScreen('dash');
        await new Promise(r => setTimeout(r, 150));
        return document.getElementById('tour').open;
      });
      if (again) bad('xotirasiz: yo\'riqnoma bir seansda ikkinchi marta chiqdi');
      if (errs.length) bad('xotirasiz: sahifa xatosi: ' + errs.slice(0, 2).join(' | '));
    } catch (e) { bad('xotirasiz: ' + (e && e.message || e)); }
    await ctx3.close();
  }
}
