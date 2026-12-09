/* TESTS/CROSSBROWSER/P27B-CASES.JS — P27b haqiqiy brauzerda (hisob bu yerda tekshirilmaydi: dvigatel —
   tests/engine/implicit-mcm.test.js, ekran mantiqi — tests/ui/outputs-settings.test.js, tests/ui/bounds.test.js):
     oshkor bo'lmagan model, IKKI noma'lum (Y1 − X1 − X3 = 0; Y2 − X2 − X3 = 0 — JCGM 102:2011 §9.2.2 qo'shish modelining
     oshkormas yozuvi; kirishlar results-cases.js::VECTOR_CASE dagidek):
       1) B tur qadami → sozlamalar → CHIQISH TANLOVI noma'lumlar bilan (yorliqli <select>, ≥ 44 px); 2-noma'lumga MPE va model
          turi → `implicit.unknowns[1].settings`; umumiy sozlamada chiqishga xos qiymat qolmaydi, `outputs` yaratilmaydi;
       2) natija: qaror qoidasi tanlovi faqat 2-noma'lum uchun → tasdiqlash → o'sha noma'lumning muvofiqlik bloki; MV3 yo'q;
       3) 1-noma'lumga fizik chegara → (c) → MCM AVTOMATIK (Web Worker; har sinovda tenglama yechiladi) → bajarilgach nishon
          "bajarilmoqda" emas, xato yo'q, yaqinlashmagan sinov 0, "mcm_unsupported" topilmasi yo'q.
     1440×900 va 390×844; qorong'i — uz (o'nlik vergul), yorug' — en (nuqta). CSP — csp.js kuzatuvchisi ostida.
     MCM — avtomatik ishga tushirishning o'z sozlamalari bilan (adaptiv, n_dig = 2, δ/5 — src/js/report.js::startMc).
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=p27b`; CI da Firefox va WebKit ham). */
import path from 'node:path';
import { watchCsp } from './csp.js';
import { showResults } from './results-cases.js';

const SIZES = [[1440, 900], [390, 844]];
const VARIANTS = [{ theme: 'dark', lang: 'uz', dec: ',' }, { theme: 'light', lang: 'en', dec: '.' }];
const BLANK = /\bnull\b|\bundefined\b|NaN|\{[a-zA-Z0-9_]+\}/;
const MCM_TIMEOUT = 180000;      // ko'p o'lchovli adaptiv MCM (n_dig = 2, δ/5) — sekin CI mashinasi uchun zaxira (bounds-cases.js dagidek)

const loadImplicit = async page => {
  await page.evaluate(() => {
    if (window.UCTemplates && window.UCTemplates.detach) window.UCTemplates.detach();
    window.appState.set({ template: null, points: [], currentPoint: null, combined: null, outputs: undefined, n: 1, params: ['X1', 'X2', 'X3'],
      measurements: { X1: ['0'], X2: ['0'], X3: ['0'] }, directions: [], covB: {}, typeA: {},
      model: { formula: '', unit: '' },
      implicit: { unknowns: [{ name: 'Y1', start: 0.5, unit: 'g' }, { name: 'Y2', start: 0.5, unit: 'mL' }], equations: ['Y1 - X1 - X3', 'Y2 - X2 - X3'] },
      settings: { paired: false, P: 0.95 },
      typeB: [['X1', 'X1 ~ N(0, 1)'], ['X2', 'X2 ~ N(0, 1)'], ['X3', 'X3 ~ N(0, 1)']].map(([param, name], i) => ({ id: 'tb_i' + i, name, param, halfWidth: '1', distribution: 'normal', k: '1' })) });
    window.UCShell.goStep('typeb');
    document.getElementById('typeb-settings-wrap').open = true;
  });
};
const setField = async (page, key, value, select) => {
  const el = page.locator(`#typeb-settings [data-set="${key}"]`);
  await el.scrollIntoViewIfNeeded();
  if (select) await el.selectOption(value); else { await el.fill(value); await el.blur(); }   // blur — brauzerning o'z `change` hodisasi (bir marta)
};

export async function runP27b({ browser, server, name, out, problems, rows, auditInPage, limits }) {
  for (const { theme, lang, dec } of VARIANTS) for (const [w, h] of SIZES) {
    const tag = `implicit-${theme}-${lang}-${w}x${h}`;
    const bad = msg => problems.push(`${name} p27b ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(([t, l]) => {
      try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', l); localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_seen_dash', '1'); } catch (_) { /* */ }
    }, [theme, lang]);
    const csp = await watchCsp(ctx, { name, problems, where: `p27b ${tag}` });
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    csp.onConsole(page, errors);
    try {
      await page.goto(server.url + '/index.html#app', { waitUntil: 'load' });
      await page.evaluate(() => window.App.newCalculation());
      await page.waitForSelector('#tab-model.active');
      await loadImplicit(page);

      /* ── 1) sozlamalar formasi: chiqish tanlovi — noma'lumlar ── */
      await page.waitForSelector('#typeb-settings #sel-settings-output');
      const pick = await page.evaluate(() => {
        const sel = document.getElementById('sel-settings-output'), lab = document.querySelector('label[for="sel-settings-output"]');
        const box = sel.closest('[data-out-pick]');
        return { options: [...sel.options].map(o => o.textContent), value: sel.value, label: lab ? lab.textContent : '', want: window.i18n.t('os_pick_label'), h: sel.getBoundingClientRect().height,
          first: !!box && box.compareDocumentPosition(document.querySelector('#typeb-settings [data-set="mpe"]')) === Node.DOCUMENT_POSITION_FOLLOWING,
          inline: document.querySelectorAll('#typeb-settings [style]').length, primary: document.querySelectorAll('#typeb-settings .btn-primary').length,
          footer: document.querySelectorAll('#tab-typeb .panel-footer [data-primary]').length, nav: document.querySelectorAll('#side-nav .nav-item').length };
      });
      if (pick.options.join('|') !== 'Y1, g|Y2, mL' || pick.value !== '0') bad(`chiqish tanlovi: ${JSON.stringify(pick.options)} / ${pick.value}`);
      if (!pick.label || pick.label !== pick.want) bad(`tanlov yorlig'i: "${pick.label}"`);
      if (pick.h < limits.minTap - 0.5) bad(`tanlov balandligi ${pick.h}px < ${limits.minTap}px`);
      if (!pick.first) bad('tanlov chiqishga xos maydonlardan oldin emas');
      if (pick.inline) bad(`inline uslub: ${pick.inline}`);
      if (pick.primary) bad('sozlamalar formasida asosiy tugma bor');
      if (pick.footer !== 1) bad(`panelda [data-primary] ${pick.footer} ta (1 bo'lishi kerak)`);
      if (pick.nav !== 9) bad(`chap menyu bandlari ${pick.nav} ta (9 bo'lishi kerak)`);

      await page.selectOption('#sel-settings-output', '1');
      await setField(page, 'modelKind', 'error', true);
      await setField(page, 'mpe', `1${dec}5`);
      const st = await page.evaluate(() => { const s = window.appState.get();
        return { own: JSON.stringify(((s.implicit || {}).unknowns || []).map(u => u.settings || null)), outputs: Array.isArray(s.outputs) ? s.outputs.length : 0,
          global: ['mpe', 'modelKind', 'cmc', 'decisionRule'].filter(k => (s.settings || {})[k] !== undefined && (s.settings || {})[k] !== 'unknown'),
          picked: document.getElementById('sel-settings-output').value }; });
      if (!/^\[null,\{/.test(st.own) || !st.own.includes('"modelKind":"error"') || !/"mpe":"1[.,]5"/.test(st.own)) bad(`holat: ${st.own}`);
      if (st.global.length) bad(`umumiy sozlamada chiqishga xos qiymat qoldi: ${st.global.join(', ')}`);
      if (st.outputs) bad('`outputs` yaratilgan (oshkormas modelda bo\'lmasligi kerak)');
      if (st.picked !== '1') bad('qayta chizilgach tanlov 2-noma\'lumda qolmadi');
      await page.locator('#typeb-settings [data-out-pick]').scrollIntoViewIfNeeded();
      const au = await page.evaluate(auditInPage, { ...limits, scope: '#typeb-settings [data-out-pick]' });
      if (au.tap.length) bad(`< ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
      if (au.contrast.length) bad(`kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
      await page.screenshot({ path: path.join(out, `${name}-p27b-${tag}-settings.png`) });
      await csp.check('sozlamalar', page);

      /* ── 2) natija: qaror qoidasi tanlovi faqat 2-noma'lum uchun → tasdiqlash → muvofiqlik bloki ── */
      await page.evaluate(() => window.TypeB.calculate());
      await page.waitForFunction(() => { const r = window.appState.get('combined'); return !!r && r.mode === 'MULTIVARIATE' && !!r.implicit && !!r.results[1].decision; }, null, { timeout: 15000 });
      await showResults(page);
      await page.waitForSelector('#results-content [data-vector-chooser="1"] [data-decision-apply]', { state: 'attached' });
      const ch = await page.evaluate(() => ({ boxes: [...document.querySelectorAll('#results-content [data-vector-chooser]')].map(b => b.dataset.vectorChooser),
        mv3: !!document.querySelector('#results-content [data-finding="output_settings_ignored"]'), chip: !!document.querySelector('#results-content [data-status-chip="mcm"]') }));
      if (ch.boxes.join() !== '1') bad(`qaror qoidasi tanlovi: [${ch.boxes.join(', ')}] (faqat 2-noma'lum bo'lishi kerak)`);
      if (ch.mv3) bad('MV3 (output_settings_ignored) chiqdi');
      if (ch.chip) bad('MCM talab qilinmagan holatda MCM nishoni bor');
      const apply = page.locator('#results-content [data-vector-chooser="1"] [data-decision-apply]');
      await apply.scrollIntoViewIfNeeded();
      await apply.click();
      await page.waitForSelector('#results-content [data-mv-conformity="Y2"]', { state: 'attached', timeout: 15000 });
      const done = await page.evaluate(() => { const s = window.appState.get(); const r = s.combined; const un = s.implicit.unknowns;
        return { rule0: (un[0].settings || {}).decisionRule || null, rule1: (un[1].settings || {}).decisionRule || null, global: (s.settings || {}).decisionRule || null,
          blocks: [...document.querySelectorAll('#results-content [data-mv-conformity]')].map(b => b.dataset.mvConformity), choosers: document.querySelectorAll('#results-content [data-vector-chooser]').length,
          verdict: r.results[1].decision && !r.results[1].decision.pending, text: document.querySelector('#results-content [data-mv-conformity="Y2"]').innerText,
          pageScroll: document.documentElement.scrollWidth - innerWidth }; });
      if (done.rule0 || !done.rule1 || done.global) bad(`qaror qoidasi yozilgan joy: ${JSON.stringify([done.rule0, done.rule1, done.global])}`);
      if (done.blocks.join() !== 'Y2' || done.choosers !== 0 || !done.verdict) bad(`muvofiqlik bloki: ${JSON.stringify(done)}`);
      if (BLANK.test(done.text)) bad(`to'ldirilmagan matn: ${done.text.slice(0, 160)}`);
      if (!done.text.includes(`1${dec}5`)) bad(`MPE til ajratgichi bilan emas (${lang}): ${done.text.slice(0, 160)}`);
      if (done.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${done.pageScroll} px)`);
      await page.locator('#results-content [data-mv-conformity="Y2"]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `${name}-p27b-${tag}-results.png`) });
      await csp.check('natija', page);

      /* ── 3) fizik chegara (1-noma'lum) → (c) → MCM avtomatik; oshkormas modelda ham bajariladi ── */
      const rowsPb = await page.evaluate(() => [...document.querySelectorAll('#results-content [data-pb-row]')].map(r => r.dataset.pbKind));
      if (rowsPb.join() !== 'implicit,implicit') bad(`chegara maydonlari: ${rowsPb.join()}`);
      const inp = page.locator('[data-pb-row="0"] [data-pb-side="lower"]');
      await inp.scrollIntoViewIfNeeded();
      await inp.fill(`-1${dec}5`);
      await inp.blur();
      await page.waitForSelector('#results-content [data-status-chip="mcm"]', { timeout: 15000 });
      const run = await page.evaluate(() => { const s = window.appState.get(); const chip = document.querySelector('#results-content [data-status-chip="mcm"]');
        return { own: JSON.stringify(s.implicit.unknowns.map(u => (u.settings || {}).physicalBounds || null)), tag: chip.tagName, h: chip.getBoundingClientRect().height,
          unsupported: !!document.querySelector('#results-content [data-finding="mcm_unsupported"]'),
          reason: (document.querySelector('#results-content [data-status-panel="mcm"] .mcm-reasons li') || {}).textContent || '' }; });
      if (run.own !== '[{"lower":-1.5},null]') bad(`chegara holati: ${run.own}`);
      if (run.tag !== 'BUTTON') bad('MCM nishoni <button> emas');
      if (run.h < limits.minTap - 0.5) bad(`MCM nishoni balandligi ${run.h}px`);
      if (run.unsupported) bad('eskirgan "mcm_unsupported" topilmasi chiqdi');
      if (!/^Y1: \(c\)/.test(run.reason)) bad(`sabab: "${run.reason}"`);
      const t0 = Date.now();
      await page.waitForFunction(() => { const mc = window.Results && window.Results.currentMC ? window.Results.currentMC() : null; return !!mc; }, null, { timeout: MCM_TIMEOUT });
      const mcm = await page.evaluate(() => { const mc = window.Results.currentMC(); const chip = document.querySelector('#results-content [data-status-chip="mcm"]'); const r = window.appState.get('combined');
        return { error: mc.error || '', M: mc.M, multivariate: !!mc.multivariate, failed: mc.implicit ? mc.implicit.failed : null, unknowns: mc.implicit ? mc.implicit.unknowns.join() : '',
          start: mc.implicit ? mc.implicit.start : '', iter: mc.implicit ? mc.implicit.iterationsMax : null, missing: window.Calc.mcmMissing(r, mc),
          chip: chip ? chip.textContent : '', cls: chip ? chip.className : '', bounds: (document.querySelector('#results-content [data-mcm-bounds]') || {}).textContent || '',
          required: !!document.querySelector('#results-content [data-finding="mcm_required"]'), unsupported: !!document.querySelector('#results-content [data-finding="mcm_unsupported"]'),
          pageScroll: document.documentElement.scrollWidth - innerWidth, text: document.querySelector('#results-content').innerText }; });
      if (mcm.error) bad(`MCM xato bilan tugadi: ${mcm.error}`);
      if (!mcm.multivariate || !(mcm.M >= 10000)) bad(`MCM: multivariate = ${mcm.multivariate}, M = ${mcm.M}`);
      if (mcm.failed !== 0 || mcm.unknowns !== 'Y1,Y2' || mcm.start !== 'lpu-estimate') bad(`oshkormas MCM ma'lumoti: ${JSON.stringify([mcm.failed, mcm.unknowns, mcm.start, mcm.iter])}`);
      if (mcm.missing) bad('MCM bajarilgan, lekin "bajarilmagan" deb hisoblanmoqda');
      if (!mcm.chip || /status-run/.test(mcm.cls)) bad(`MCM tugagach nishon: "${mcm.chip}" (${mcm.cls})`);
      if (mcm.required || mcm.unsupported) bad(`MCM tugagach topilma qoldi: required = ${mcm.required}, unsupported = ${mcm.unsupported}`);
      if (!mcm.bounds.includes(`[-1${dec}5; +∞]`)) bad(`chegara satri (${lang}): "${mcm.bounds}"`);
      if (mcm.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${mcm.pageScroll} px)`);
      if (BLANK.test(mcm.text)) bad(`to'ldirilmagan matn: ${mcm.text.slice(0, 160)}`);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(out, `${name}-p27b-${tag}-mcm.png`) });
      await csp.check('MCM', page);
      rows.push({ screen: 'p27b-implicit', size: `${w}x${h}`, theme, lang, tap: au.tap.length, contrast: au.contrast.length, overflow: false, mcmM: mcm.M, mcmMs: Date.now() - t0 });
    } catch (e) {
      bad(String(e && e.message || e).split('\n')[0]);
    }
    await csp.check('oxiri', page);
    if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    await ctx.close();
  }
}
