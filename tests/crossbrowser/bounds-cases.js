/* TESTS/CROSSBROWSER/BOUNDS-CASES.JS — P24: "Fizik chegara" maydonlari va ko'p chiqishli hisobdagi MCM holati nishoni
   haqiqiy brauzerda (hisob bu yerda tekshirilmaydi: qoida — tests/engine/mcm-decision.test.js, ekran mantiqi — tests/ui/bounds.test.js).
     • 1440×900 va 390×844; qorong'i — uz (o'nlik vergul), yorug' — en (o'nlik nuqta);
     • bitta chiqish (`T-01` shabloni, o'quv qiymatlari — results-cases.js dagi holat): maydonlar o'ng paneldagi sozlamalar
       kartasida ko'rinadi, yorlig'i bor (<label>), bosiladigan o'lcham ≥ 44 px, inline uslub yo'q; noto'g'ri qiymat — ko'rinadigan
       xato (role="alert"), holatga yozilmaydi; to'g'ri qiymat (matn, tilning o'nlik belgisi bilan) — holatga SON bo'lib yoziladi,
       hisobot satrida til ajratgichi bilan ("Fizik chegara: [quyi; yuqori] … — JCGM 101:2008 §5.7"); natija kartasi ekranga sig'adi;
     • ko'p chiqishli (JCGM 102:2011 §9.2.2 holati): har chiqish uchun qator; ikkinchi chiqishga quyi chegara −1,5 → (c) →
       MCM AVTOMATIK (Web Worker) → holat chizig'ida MCM nishoni (nuqta nishonlaridan keyin; `.fab` bilan kesishmaydi) →
       natija kelgach nishon "bajarilmoqda" emas; sahifa gorizontal surilmaydi;
     • CSP buzilishi (XAV-01) — tests/crossbrowser/csp.js kuzatuvchisi ostida, har skrinshotdan keyin.
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=bounds`; CI da Firefox va WebKit ham). */
import path from 'node:path';
import { watchCsp } from './csp.js';
import { RESULT_CASES, VECTOR_CASE, showResults } from './results-cases.js';

const SIZES = [[1440, 900], [390, 844]];
const VARIANTS = [{ theme: 'dark', lang: 'uz', dec: ',' }, { theme: 'light', lang: 'en', dec: '.' }];
const MCM_TIMEOUT = 180000;      // ko'p o'lchovli adaptiv MCM (n_dig = 2, δ/5) — sekin CI mashinasi uchun zaxira

const setBound = async (page, row, side, value) => {
  const inp = page.locator(`[data-pb-row="${row}"] [data-pb-side="${side}"]`);
  await inp.scrollIntoViewIfNeeded();
  await inp.fill(value);
  await inp.dispatchEvent('change');
};
const fabOverlap = page => page.evaluate(() => {
  const fab = document.querySelector('.fab'), line = document.querySelector('#results-content [data-hero-status]');
  const vis = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
  if (!vis(fab) || !vis(line)) return false;
  const a = fab.getBoundingClientRect(), b = line.getBoundingClientRect();
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
});

export async function runBounds({ browser, server, name, out, problems, rows, auditInPage, limits }) {
  const single = RESULT_CASES.find(c => c.key === 'template');
  for (const { theme, lang, dec } of VARIANTS) for (const [w, h] of SIZES) for (const kind of ['single', 'vector']) {
    const tag = `${kind}-${theme}-${lang}-${w}x${h}`;
    const bad = msg => problems.push(`${name} bounds ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(([t, l]) => {
      try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', l); localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_seen_dash', '1'); } catch (_) { /* */ }
    }, [theme, lang]);
    const csp = await watchCsp(ctx, { name, problems, where: `bounds ${tag}` });
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    csp.onConsole(page, errors);
    try {
      await page.goto(server.url + '/index.html#app', { waitUntil: 'load' });
      if (kind === 'single') await single.load(page);
      else {      // VECTOR_CASE holatni to'g'ridan-to'g'ri qo'yadi — avval ish maydoni ochiladi ("Yangi hisob" oqimi)
        await page.evaluate(() => window.App.newCalculation());
        await page.waitForSelector('#tab-model.active');
        await VECTOR_CASE.load(page);
      }
      await showResults(page);
      await page.waitForSelector('#results-content [data-pb]', { state: 'attached' });
      const box = await page.evaluate(() => {
        const pb = document.querySelector('#results-content [data-pb]');
        const vis = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
        const inputs = [...pb.querySelectorAll('input[data-pb-side]')];
        return { count: document.querySelectorAll('#results-content [data-pb]').length, rows: pb.querySelectorAll('[data-pb-row]').length, inputs: inputs.length,
          labelled: inputs.every(i => !!i.closest('label') && i.closest('label').textContent.trim().length > 0), visible: inputs.every(vis),
          minH: Math.min(...inputs.map(i => i.getBoundingClientRect().height)), inSide: !!pb.closest('[data-side="settings"]'),
          primary: pb.querySelectorAll('.btn-primary, [data-primary]').length, inline: pb.querySelectorAll('[style]').length + pb.querySelectorAll('style').length,
          errHidden: pb.querySelector('[data-pb-error]').hidden, title: (pb.querySelector('.pb-title') || {}).textContent || '' };
      });
      if (box.count !== 1) bad(`maydonlar bloki ${box.count} ta (1 bo'lishi kerak)`);
      if (!box.inSide) bad('maydonlar sozlamalar kartasida emas');
      if (box.rows !== (kind === 'single' ? 1 : 2) || box.inputs !== box.rows * 2) bad(`qatorlar ${box.rows}, maydonlar ${box.inputs}`);
      if (!box.labelled) bad('maydon <label> ichida emas yoki yorliqsiz');
      if (!box.visible) bad('maydon ko\'rinmaydi');
      if (box.minH < limits.minTap - 0.5) bad(`maydon balandligi ${box.minH}px < ${limits.minTap}px`);
      if (box.primary) bad('maydonlar blokida asosiy tugma bor');
      if (box.inline) bad(`inline uslub: ${box.inline}`);
      if (!box.errHidden) bad('xato matni boshidan ko\'rinib turibdi');
      if (!box.title || /^pb_/.test(box.title)) bad(`sarlavha tarjimasiz: "${box.title}"`);

      // noto'g'ri qiymat: ko'rinadigan xato, holatga yozilmaydi
      await setBound(page, 0, 'lower', 'abc');
      const inv = await page.evaluate(() => { const e = document.querySelector('#results-content [data-pb-error]'); const st = window.appState.get();
        return { hidden: e.hidden, text: e.textContent, role: e.getAttribute('role'), aria: document.querySelector('[data-pb-row="0"] [data-pb-side="lower"]').getAttribute('aria-invalid'),
          stored: JSON.stringify([st.settings && st.settings.physicalBounds, (st.outputs || []).map(o => o.settings)]).includes('physicalBounds') }; });
      if (inv.hidden || !inv.text || /^pb_/.test(inv.text) || inv.role !== 'alert' || inv.aria !== 'true') bad(`noto'g'ri qiymat xatosi: ${JSON.stringify(inv)}`);
      if (inv.stored) bad('noto\'g\'ri qiymat holatga yozilgan');

      if (kind === 'single') {
        // to'g'ri qiymat — tilning o'nlik belgisi bilan kiritiladi; holatda SON; hisobot satrida til ajratgichi
        await setBound(page, 0, 'lower', '');
        await setBound(page, 0, 'lower', `0${dec}5`);
        await page.waitForFunction(() => { const st = window.appState.get(); return !!st.combined && !!st.combined.physicalBounds; }, null, { timeout: 15000 });
        await page.waitForSelector('#results-content [data-mcm-bounds]', { state: 'attached' });
        const ok = await page.evaluate(() => { const st = window.appState.get(); const hero = document.querySelector('#results-content [data-hero]');
          return { pb: st.settings.physicalBounds, line: document.querySelector('#results-content [data-mcm-bounds]').textContent, value: document.querySelector('[data-pb-side="lower"]').value,
            heroBottom: hero ? hero.getBoundingClientRect().bottom : 0, innerHeight, pageScroll: document.documentElement.scrollWidth - innerWidth, text: document.querySelector('#results-content').innerText }; });
        if (!ok.pb || ok.pb.lower !== 0.5 || typeof ok.pb.lower !== 'number' || 'upper' in ok.pb) bad(`holat: ${JSON.stringify(ok.pb)}`);
        if (!ok.line.includes(`[0${dec}5; +∞]`) || !ok.line.includes('JCGM 101:2008 §5.7')) bad(`chegara satri (${lang}): "${ok.line}"`);
        if (ok.heroBottom > ok.innerHeight + 0.5) bad(`natija kartasi ekranga sig'maydi: bottom ${Math.round(ok.heroBottom)} > ${ok.innerHeight}`);
        if (ok.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${ok.pageScroll} px)`);
        if (/\bnull\b|\bundefined\b|NaN|\{[a-zA-Z0-9_]+\}/.test(ok.text)) bad(`to'ldirilmagan matn: ${ok.text.slice(0, 160)}`);
      } else {
        await setBound(page, 0, 'lower', '');
        await setBound(page, 1, 'lower', `-1${dec}5`);
        await page.waitForSelector('#results-content [data-status-chip="mcm"]', { timeout: 15000 });
        const run = await page.evaluate(() => { const st = window.appState.get(); const chip = document.querySelector('#results-content [data-status-chip="mcm"]');
          const line = chip.closest('[data-hero-status]'); const chips = [...line.querySelectorAll('[data-status-chip]')].map(c => c.dataset.statusChip);
          return { outs: JSON.stringify((st.outputs || []).map(o => o.settings || null)), chip: chip.textContent, tag: chip.tagName, h: chip.getBoundingClientRect().height, chips,
            reason: (document.querySelector('#results-content [data-status-panel="mcm"] .mcm-reasons li') || {}).textContent || '' }; });
        if (run.outs !== '[null,{"physicalBounds":{"lower":-1.5}}]') bad(`holat: ${run.outs}`);
        if (run.tag !== 'BUTTON') bad('MCM nishoni <button> emas');
        if (run.h < limits.minTap - 0.5) bad(`MCM nishoni balandligi ${run.h}px`);
        if (run.chips.indexOf('mcm') !== run.chips.length - 1 && run.chips.includes('point') && run.chips.indexOf('mcm') < run.chips.indexOf('point')) bad(`nishonlar tartibi: ${run.chips.join(', ')}`);
        if (!/^Y2: \(c\)/.test(run.reason)) bad(`sabab: "${run.reason}"`);
        if (await fabOverlap(page)) bad('holat chizig\'i va .fab kesishadi');
        // MCM tugaguncha: nishon "bajarilmoqda" emas, MCM natijasi nuqta / natija bilan bog'langan
        await page.waitForFunction(() => { const mc = window.Results && window.Results.currentMC ? window.Results.currentMC() : null; return !!mc; }, null, { timeout: MCM_TIMEOUT });
        const done = await page.evaluate(() => { const mc = window.Results.currentMC(); const chip = document.querySelector('#results-content [data-status-chip="mcm"]');
          return { error: mc.error || '', chip: chip ? chip.textContent : '', cls: chip ? chip.className : '', bounds: (document.querySelector('#results-content [data-mcm-bounds]') || {}).textContent || '',
            pageScroll: document.documentElement.scrollWidth - innerWidth, text: document.querySelector('#results-content').innerText }; });
        if (done.error) bad(`MCM xato bilan tugadi: ${done.error}`);
        if (!done.chip || /status-run/.test(done.cls)) bad(`MCM tugagach nishon: "${done.chip}" (${done.cls})`);
        if (!done.bounds.includes(`[-1${dec}5; +∞]`)) bad(`chegara satri (${lang}): "${done.bounds}"`);
        if (done.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${done.pageScroll} px)`);
        if (/\bnull\b|\bundefined\b|NaN|\{[a-zA-Z0-9_]+\}/.test(done.text)) bad(`to'ldirilmagan matn: ${done.text.slice(0, 160)}`);
        if (await fabOverlap(page)) bad('MCM dan keyin holat chizig\'i va .fab kesishadi');
      }
      await page.locator('#results-content [data-pb]').scrollIntoViewIfNeeded();
      const au = await page.evaluate(auditInPage, { ...limits, scope: '#results-content [data-pb]' });
      if (au.tap.length) bad(`< ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
      if (au.contrast.length) bad(`kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
      await page.screenshot({ path: path.join(out, `${name}-bounds-${tag}.png`) });
      await csp.check('chegara', page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(out, `${name}-bounds-${tag}-top.png`) });
      await csp.check('holat chizig\'i', page);
      rows.push({ screen: 'bounds-' + kind, size: `${w}x${h}`, theme, lang, tap: au.tap.length, contrast: au.contrast.length, overflow: false });
    } catch (e) {
      bad(String(e && e.message || e).split('\n')[0]);
    }
    await csp.check('oxiri', page);
    if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    await ctx.close();
  }
  /* Egasi qarori 2026-12-08: Model qadamida ikkinchi chiqish qo'shilganda chiqishga xos sozlamalar (MPE, CMC, fizik chegara …)
     birinchi chiqishga ko'chadi (bitta bildirishnoma, ro'yxat bilan), chiqish o'chirilganda — umumiy sozlamaga qaytadi. Haqiqiy brauzerda, CSP kuzatuvchisi ostida. */
  for (const { theme, lang } of VARIANTS) {
    const [w, h] = SIZES[0];
    const tag = `migrate-${theme}-${lang}-${w}x${h}`;
    const bad = msg => problems.push(`${name} bounds ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(([t, l]) => {
      try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', l); localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_seen_dash', '1'); } catch (_) { /* */ }
    }, [theme, lang]);
    const csp = await watchCsp(ctx, { name, problems, where: `bounds ${tag}` });
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    csp.onConsole(page, errors);
    try {
      await page.goto(server.url + '/index.html#app', { waitUntil: 'load' });
      await page.evaluate(() => window.App.newCalculation());
      await page.waitForSelector('#tab-model.active');
      await page.fill('#model-formula', 'Y = a + b');
      await page.dispatchEvent('#model-formula', 'change');
      await page.evaluate(() => window.appState.set({ settings: { ...window.appState.get('settings'), modelKind: 'error', mpe: 5, cmc: 0.5, physicalBounds: { lower: 0, upper: 100 } } }));
      await page.evaluate(() => { document.querySelector('[data-model-more]').open = true; });   // P25 Q-U2
      await page.click('[data-out-add]');
      const moved = await page.evaluate(() => { const st = window.appState.get(); const toast = document.querySelector('.toast');
        return { global: ['mpe', 'cmc', 'physicalBounds'].some(k => (st.settings || {})[k] !== undefined) || (st.settings || {}).modelKind !== 'unknown', first: ((st.outputs || [])[0] || {}).settings || null, n: (st.outputs || []).length, toast: toast ? toast.textContent : '', want: window.i18n.t('os_moved_to_output').replace('{o}', ['mpe', 'modelKind', 'cmc', 'physicalBounds'].map(k => window.i18n.t('os_' + k)).join(', ')), toasts: document.querySelectorAll('.toast').length }; });
      if (moved.global || moved.n !== 2 || JSON.stringify(moved.first) !== JSON.stringify({ mpe: 5, modelKind: 'error', cmc: 0.5, physicalBounds: { lower: 0, upper: 100 } })) bad(`sozlamalar birinchi chiqishga ko'chmadi: ${JSON.stringify(moved)}`);
      if (moved.toasts !== 1 || !moved.toast.includes(moved.want)) bad(`bildirishnoma: ${JSON.stringify([moved.toasts, moved.toast])}`);
      await page.screenshot({ path: path.join(out, `${name}-bounds-${tag}.png`) });
      await csp.check('ko\'chirish', page);
      await page.click('[data-out-remove="0"]');
      const back = await page.evaluate(() => { const st = window.appState.get(); const g = st.settings || {}; return { global: { mpe: g.mpe, modelKind: g.modelKind, cmc: g.cmc, physicalBounds: g.physicalBounds }, outputs: st.outputs === undefined, toast: (document.querySelector('.toast') || {}).textContent || '', want: window.i18n.t('os_moved_to_settings').split('{o}')[0] }; });
      if (!back.outputs || JSON.stringify(back.global) !== JSON.stringify({ mpe: 5, modelKind: 'error', cmc: 0.5, physicalBounds: { lower: 0, upper: 100 } })) bad(`sozlamalar umumiy sozlamaga qaytmadi: ${JSON.stringify(back)}`);
      if (!back.toast.includes(back.want)) bad(`qaytish bildirishnomasi yo'q: ${back.toast}`);
      rows.push({ screen: 'bounds-migrate', size: `${w}x${h}`, theme, lang, tap: 0, contrast: 0, overflow: false });
    } catch (e) {
      bad(String(e && e.message || e).split('\n')[0]);
    }
    await csp.check('oxiri', page);
    if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    await ctx.close();
  }
}
