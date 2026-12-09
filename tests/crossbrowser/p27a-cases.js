/* TESTS/CROSSBROWSER/P27A-CASES.JS — P27a haqiqiy brauzerda (hisob bu yerda tekshirilmaydi: dvigatel —
   tests/engine/p27a.test.js, ekran mantiqi — tests/ui/outputs-settings.test.js, tests/ui/reglink.test.js):
     A) chiqishga xos sozlamalar (ko'p chiqishli holat — JCGM 102:2011 §9.2.2, results-cases.js::VECTOR_CASE):
        B tur qadami → sozlamalar → CHIQISH TANLOVI (yorliqli <select>, ≥ 44 px); 2-chiqishga MPE va model turi →
        `outputs[1].settings`; umumiy sozlamada chiqishga xos qiymat qolmaydi; natija ekranida qaror qoidasi tanlovi faqat
        2-chiqish uchun → tasdiqlash → o'sha chiqishning muvofiqlik bloki; panelda bitta [data-primary];
     B) regressiyadan x₀ ± u(x₀): regressiya (QUAM:2012 A5 egri chizig'i nuqtalari) "Saqlash…" orqali saqlanadi (P26) →
        Yangi hisob → B tur → "Ko'proq" → "Regressiyadan olish…" → oyna (btn-primary yo'q; fokus; Esc) → qo'shish →
        kirish qiymati = x₀, manba = u(x₀) (dvigatelning shu sahifadagi mustaqil chaqiruvi bilan AYNAN), jadvalda belgi;
        ikkinchi kirish o'sha egri chiziqdan → korrelyatsiya TAKLIFI ("unverified") → tasdiqlash → covB.
     1440×900 va 390×844; qorong'i — uz (o'nlik vergul), yorug' — en (nuqta). CSP — csp.js kuzatuvchisi ostida.
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=p27a`; CI da Firefox va WebKit ham). */
import path from 'node:path';
import { watchCsp } from './csp.js';
import { VECTOR_CASE, showResults } from './results-cases.js';

const SIZES = [[1440, 900], [390, 844]];
const VARIANTS = [{ theme: 'dark', lang: 'uz', dec: ',' }, { theme: 'light', lang: 'en', dec: '.' }];
/* QUAM:2012 Example A5, Table A5.2 (kalibrlash nuqtalari; tests/cases/quam/quam-a5-calibration.json bilan bir xil) */
const A5 = [[0.1, 0.028], [0.1, 0.029], [0.1, 0.029], [0.3, 0.084], [0.3, 0.083], [0.3, 0.081], [0.5, 0.135], [0.5, 0.131], [0.5, 0.133],
  [0.7, 0.18], [0.7, 0.181], [0.7, 0.183], [0.9, 0.215], [0.9, 0.23], [0.9, 0.216]];
const BLANK = /\bnull\b|\bundefined\b|NaN|\{[a-zA-Z0-9_]+\}/;

async function open(browser, server, name, problems, where, theme, lang, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.addInitScript(([t, l]) => {
    try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', l); localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_seen_dash', '1'); } catch (_) { /* */ }
  }, [theme, lang]);
  const csp = await watchCsp(ctx, { name, problems, where });
  const page = csp.watch(await ctx.newPage());
  const errors = [];
  await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
  page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
  csp.onConsole(page, errors);
  await page.goto(server.url + '/index.html#app', { waitUntil: 'load' });
  return { ctx, csp, page, errors };
}
const setField = async (page, key, value, select) => {
  const el = page.locator(`#typeb-settings [data-set="${key}"]`);
  await el.scrollIntoViewIfNeeded();
  if (select) await el.selectOption(value); else { await el.fill(value); await el.blur(); }   // blur — brauzerning o'z `change` hodisasi (bir marta)
};

export async function runP27a({ browser, server, name, out, problems, rows, auditInPage, limits }) {
  for (const { theme, lang, dec } of VARIANTS) for (const [w, h] of SIZES) {
    /* ───────────── A) chiqishga xos sozlamalar ───────────── */
    {
      const tag = `outputs-${theme}-${lang}-${w}x${h}`;
      const bad = msg => problems.push(`${name} p27a ${tag}: ${msg}`);
      const { ctx, csp, page, errors } = await open(browser, server, name, problems, `p27a ${tag}`, theme, lang, w, h);
      try {
        await page.evaluate(() => window.App.newCalculation());
        await page.waitForSelector('#tab-model.active');
        await VECTOR_CASE.load(page);
        await page.evaluate(() => { window.UCShell.goStep('typeb'); document.getElementById('typeb-settings-wrap').open = true; });
        await page.waitForSelector('#typeb-settings #sel-settings-output');
        const pick = await page.evaluate(() => {
          const sel = document.getElementById('sel-settings-output'), lab = document.querySelector('label[for="sel-settings-output"]');
          const box = sel.closest('[data-out-pick]');
          return { options: [...sel.options].map(o => o.textContent), value: sel.value, label: lab ? lab.textContent : '', want: window.i18n.t('os_pick_label'), h: sel.getBoundingClientRect().height,
            first: !!box && box.compareDocumentPosition(document.querySelector('#typeb-settings [data-set="mpe"]')) === Node.DOCUMENT_POSITION_FOLLOWING,
            inline: document.querySelectorAll('#typeb-settings [style]').length, primary: document.querySelectorAll('#typeb-settings .btn-primary').length,
            footer: document.querySelectorAll('#tab-typeb .panel-footer [data-primary]').length };
        });
        if (pick.options.length !== 2 || pick.value !== '0') bad(`chiqish tanlovi: ${JSON.stringify(pick.options)} / ${pick.value}`);
        if (!pick.label || pick.label !== pick.want) bad(`tanlov yorlig'i: "${pick.label}"`);
        if (pick.h < limits.minTap - 0.5) bad(`tanlov balandligi ${pick.h}px < ${limits.minTap}px`);
        if (!pick.first) bad('tanlov chiqishga xos maydonlardan oldin emas');
        if (pick.inline) bad(`inline uslub: ${pick.inline}`);
        if (pick.primary) bad('sozlamalar formasida asosiy tugma bor');
        if (pick.footer !== 1) bad(`panelda [data-primary] ${pick.footer} ta (1 bo'lishi kerak)`);

        await page.selectOption('#sel-settings-output', '1');
        await setField(page, 'modelKind', 'error', true);
        await setField(page, 'mpe', `1${dec}5`);
        const st = await page.evaluate(() => { const s = window.appState.get();
          return { outs: JSON.stringify((s.outputs || []).map(o => o.settings || null)), global: ['mpe', 'modelKind', 'cmc', 'decisionRule'].filter(k => (s.settings || {})[k] !== undefined && (s.settings || {})[k] !== 'unknown'),
            shown: document.querySelector('#typeb-settings [data-set="mpe"]').value, picked: document.getElementById('sel-settings-output').value }; });
        if (!/^\[null,\{/.test(st.outs) || !st.outs.includes('"modelKind":"error"') || !/"mpe":"1[.,]5"/.test(st.outs)) bad(`holat: ${st.outs}`);
        if (st.global.length) bad(`umumiy sozlamada chiqishga xos qiymat qoldi: ${st.global.join(', ')}`);
        if (st.picked !== '1') bad('qayta chizilgach tanlov 2-chiqishda qolmadi');
        await page.locator('#typeb-settings [data-out-pick]').scrollIntoViewIfNeeded();
        const au = await page.evaluate(auditInPage, { ...limits, scope: '#typeb-settings [data-out-pick]' });
        if (au.tap.length) bad(`< ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
        if (au.contrast.length) bad(`kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
        await page.screenshot({ path: path.join(out, `${name}-p27a-${tag}-settings.png`) });
        await csp.check('sozlamalar', page);

        // natija: qaror qoidasi tanlovi FAQAT 2-chiqish uchun → tasdiqlash → o'sha chiqishning muvofiqlik bloki
        await page.evaluate(() => window.TypeB.calculate());
        await page.waitForFunction(() => { const r = window.appState.get('combined'); return !!r && r.mode === 'MULTIVARIATE' && !!r.results[1].decision; }, null, { timeout: 15000 });
        await showResults(page);
        await page.waitForSelector('#results-content [data-vector-chooser="1"] [data-decision-apply]', { state: 'attached' });
        const ch = await page.evaluate(() => ({ boxes: [...document.querySelectorAll('#results-content [data-vector-chooser]')].map(b => b.dataset.vectorChooser),
          mv3: !!document.querySelector('#results-content [data-finding="output_settings_ignored"]') }));
        if (ch.boxes.join() !== '1') bad(`qaror qoidasi tanlovi: [${ch.boxes.join(', ')}] (faqat 2-chiqish bo'lishi kerak)`);
        if (ch.mv3) bad('MV3 (output_settings_ignored) chiqdi');
        const apply = page.locator('#results-content [data-vector-chooser="1"] [data-decision-apply]');
        await apply.scrollIntoViewIfNeeded();
        await apply.click();
        await page.waitForSelector('#results-content [data-mv-conformity="Y2"]', { state: 'attached', timeout: 15000 });
        const done = await page.evaluate(() => { const s = window.appState.get(); const r = s.combined;
          return { rule0: ((s.outputs[0] || {}).settings || {}).decisionRule || null, rule1: ((s.outputs[1] || {}).settings || {}).decisionRule || null, global: (s.settings || {}).decisionRule || null,
            blocks: [...document.querySelectorAll('#results-content [data-mv-conformity]')].map(b => b.dataset.mvConformity), choosers: document.querySelectorAll('#results-content [data-vector-chooser]').length,
            verdict: r.results[1].decision && !r.results[1].decision.pending, text: document.querySelector('#results-content [data-mv-conformity="Y2"]').innerText,
            pageScroll: document.documentElement.scrollWidth - innerWidth }; });
        if (done.rule0 || !done.rule1 || done.global) bad(`qaror qoidasi yozilgan joy: ${JSON.stringify([done.rule0, done.rule1, done.global])}`);
        if (done.blocks.join() !== 'Y2' || done.choosers !== 0 || !done.verdict) bad(`muvofiqlik bloki: ${JSON.stringify(done)}`);
        if (BLANK.test(done.text)) bad(`to'ldirilmagan matn: ${done.text.slice(0, 160)}`);
        if (!done.text.includes(`1${dec}5`)) bad(`MPE til ajratgichi bilan emas (${lang}): ${done.text.slice(0, 160)}`);
        if (done.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${done.pageScroll} px)`);
        await page.locator('#results-content [data-mv-conformity="Y2"]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `${name}-p27a-${tag}-results.png`) });
        await csp.check('natija', page);
        rows.push({ screen: 'p27a-outputs', size: `${w}x${h}`, theme, lang, tap: au.tap.length, contrast: au.contrast.length, overflow: false });
      } catch (e) {
        bad(String(e && e.message || e).split('\n')[0]);
      }
      await csp.check('oxiri', page);
      if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
      await ctx.close();
    }

    /* ───────────── B) regressiyadan olish ───────────── */
    {
      const tag = `reglink-${theme}-${lang}-${w}x${h}`;
      const bad = msg => problems.push(`${name} p27a ${tag}: ${msg}`);
      const { ctx, csp, page, errors } = await open(browser, server, name, problems, `p27a ${tag}`, theme, lang, w, h);
      try {
        // 1) regressiya hisobi — interfeys orqali hisoblanadi va "Saqlash…" bilan saqlanadi (P26)
        await page.evaluate(pts => { window.App.showScreen('app'); window.UCShell.go('regression');
          window.UCRegression.setState({ method: 'OLS', unitX: 'mg/L', unitY: '', rows: pts.map(([x, y]) => ({ x: String(x), ux: '', y: String(y), uy: '' })), y0: '0.0712', uy0: '', uncertaintyMethod: 'gum-consistent', evaluation: { mode: 'inverse', x0: '', ux0: '' } });
          window.UCRegression.calculate(); }, A5);
        await page.click('#btn-regression-more');   // P25 U-09: saqlash — "Ko'proq" menyusida
        await page.click('[data-saved-act="save"][data-saved-scope="regression"]');
        await page.waitForSelector('#saved-dialog:not([hidden])');
        await page.fill('#saved-dialog-input', 'Cd kalibrlash');
        await page.click('#saved-dialog-ok');
        await page.waitForSelector('#saved-dialog', { state: 'hidden' });
        await page.waitForFunction(async () => (await window.UCTemplates.listCalculations()).length === 1, null, { timeout: 15000 });

        // 2) yangi GUM hisobi: d = c2 − c1
        await page.evaluate(() => window.App.newCalculation());
        await page.waitForSelector('#tab-model.active');
        await page.fill('#model-formula', 'd = c2 - c1');
        await page.dispatchEvent('#model-formula', 'change');
        await page.evaluate(() => window.UCShell.goStep('typeb'));
        await page.waitForSelector('#tab-typeb.active');
        await page.click('#btn-typeb-more');
        const item = await page.evaluate(() => { const b = document.getElementById('btn-typeb-regression'); const r = b.getBoundingClientRect();
          return { text: b.textContent.trim(), want: window.i18n.t('rl_btn'), inMenu: !!b.closest('[data-more-menu="typeb"]'), primary: b.classList.contains('btn-primary'), h: r.height, visible: r.width > 0 && r.height > 0,
            nav: document.querySelectorAll('#side-nav .nav-item').length }; });
        if (!item.visible || !item.inMenu || item.primary || item.text !== item.want) bad(`menyu bandi: ${JSON.stringify(item)}`);
        if (item.h < limits.minTap - 0.5) bad(`menyu bandi balandligi ${item.h}px`);
        if (item.nav !== 9) bad(`chap menyu bandlari ${item.nav} ta (9 bo'lishi kerak)`);
        await page.click('#btn-typeb-regression');
        await page.waitForSelector('#tpl-modal #rl-pick');
        const dlg = await page.evaluate(() => { const m = document.getElementById('tpl-modal'); const p = m.querySelector('.tpl-modal-panel').getBoundingClientRect();
          return { focus: document.activeElement.id, options: [...document.getElementById('rl-pick').options].map(o => o.textContent), params: [...document.getElementById('rl-param').options].map(o => o.value),
            y0: document.getElementById('rl-y0').value, preview: (m.querySelector('[data-rl-preview]') || {}).textContent || '', primary: m.querySelectorAll('.btn-primary, [data-primary]').length,
            labelled: ['rl-pick', 'rl-param', 'rl-y0'].every(id => !!m.querySelector(`label[for="${id}"]`)), inView: p.left >= 0 && p.right <= innerWidth + 0.5 && p.width > 200,
            inline: m.querySelectorAll('.tpl-modal-body [style]').length, text: m.querySelector('.tpl-modal-body').innerText }; });
        if (dlg.focus !== 'rl-pick') bad(`oyna fokusi: ${dlg.focus}`);
        if (dlg.options.length !== 1 || !dlg.options[0].includes('Cd kalibrlash')) bad(`ro'yxat: ${JSON.stringify(dlg.options)}`);
        if (dlg.params.join() !== 'c2,c1' && dlg.params.join() !== 'c1,c2') bad(`parametrlar: ${dlg.params.join()}`);
        if (!dlg.preview || !dlg.preview.includes(`0${dec}259`)) bad(`ko'rinish (${lang}): "${dlg.preview}"`);
        if (dlg.primary) bad('oynada asosiy tugma bor');
        if (!dlg.labelled) bad('maydon yorliqsiz');
        if (!dlg.inView) bad('oyna ekranga sig\'maydi');
        if (dlg.inline) bad(`inline uslub: ${dlg.inline}`);
        if (BLANK.test(dlg.text)) bad(`to'ldirilmagan matn: ${dlg.text.slice(0, 160)}`);
        const au = await page.evaluate(auditInPage, { ...limits, scope: '#tpl-modal .tpl-modal-body' });
        if (au.tap.length) bad(`< ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
        if (au.contrast.length) bad(`kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
        await page.screenshot({ path: path.join(out, `${name}-p27a-${tag}-dialog.png`) });
        await csp.check('oyna', page);

        // 3) c1 ← y₀ = 0,0712 (saqlangan); c2 ← y₀ = 0,15 (o'sha egri chiziq)
        await page.selectOption('#rl-param', 'c1');
        await page.click('#tpl-modal [data-rl="add"]');
        await page.selectOption('#rl-param', 'c2');
        await page.fill('#rl-y0', `0${dec}15`);
        await page.dispatchEvent('#rl-y0', 'change');
        await page.click('#tpl-modal [data-rl="add"]');
        await page.waitForSelector('#tpl-modal [data-rl-shared] [data-rl="cov"]');
        const got = await page.evaluate(pts => {
          const st = window.appState.get();
          const spec = y0 => ({ format: 'uc-regression/1', method: 'OLS', model: { degree: 1 }, units: { x: 'mg/L', y: '' }, points: pts.map(([x, y]) => ({ x, y })), evaluation: { mode: 'inverse', y0 } });
          const ev = [0.0712, 0.15].map(y0 => window.Calc.evaluate(spec(y0)).evaluation);
          const src = p => st.typeB.find(c => c.param === p && c.regression);
          const li = document.querySelector('#tpl-modal [data-rl-shared] [data-rl-pair]');
          return { x: ['c1', 'c2'].map(p => Number(st.measurements[p][0])), u: ['c1', 'c2'].map(p => (src(p) || {}).halfWidth), wantX: ev.map(e => e.x0), wantU: ev.map(e => e.u),
            dist: ['c1', 'c2'].map(p => [(src(p) || {}).distribution, (src(p) || {}).k].join()), covB: Object.keys(st.covB || {}).length,
            badge: (li.querySelector('[data-rl-unverified]') || {}).textContent || '', want: window.i18n.t('rl_unverified'), pair: li.textContent };
        }, A5);
        if (got.x[0] !== got.wantX[0] || got.x[1] !== got.wantX[1]) bad(`kirish qiymati x₀ ga AYNAN teng emas: ${JSON.stringify([got.x, got.wantX])}`);
        if (got.u[0] !== got.wantU[0] || got.u[1] !== got.wantU[1]) bad(`manba u(x₀) ga AYNAN teng emas: ${JSON.stringify([got.u, got.wantU])}`);
        if (got.dist.some(d => d !== 'normal,1')) bad(`taqsimot / k: ${got.dist.join(' | ')}`);
        if (got.covB) bad('kovariatsiya tasdiqsiz qo\'shilgan');
        if (!got.badge || got.badge !== got.want || !/unverified/.test(got.badge)) bad(`"unverified" belgisi: "${got.badge}"`);
        if (BLANK.test(got.pair)) bad(`juftlik matni: ${got.pair}`);
        await page.locator('#tpl-modal [data-rl-shared]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(out, `${name}-p27a-${tag}-shared.png`) });
        await csp.check('taklif', page);
        await page.click('#tpl-modal [data-rl-shared] [data-rl="cov"]');
        await page.waitForSelector('#tpl-modal [data-rl-state="applied"]');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => getComputedStyle(document.getElementById('tpl-modal')).display === 'none');

        // 4) B tur jadvali / ro'yxati: belgi; hisob — topilma "unverified" (info), ogohlantirish yo'q
        await page.evaluate(() => window.TypeB.calculate());
        await page.waitForFunction(() => !!window.appState.get('combined'), null, { timeout: 15000 });
        const fin = await page.evaluate(() => { const st = window.appState.get(); const r = st.combined;
          return { tags: document.querySelectorAll('#typeb-components [data-tb-reglink]').length, codes: (r.findings || []).map(f => f.code), cov: Object.values(st.covB || {}).filter(v => Number(v) !== 0).length,
            pageScroll: document.documentElement.scrollWidth - innerWidth, error: r.error || '' }; });
        if (fin.error) bad(`hisob xatosi: ${fin.error}`);
        if (fin.tags !== 2) bad(`"regressiyadan" belgisi ${fin.tags} ta (2 bo'lishi kerak)`);
        if (fin.cov !== 1) bad(`covB: ${fin.cov}`);
        if (!fin.codes.includes('regression_corr_unverified') || fin.codes.includes('regression_shared_curve') || fin.codes.includes('regression_double_count')) bad(`topilmalar: ${fin.codes.join(', ')}`);
        if (fin.pageScroll > 1) bad(`sahifa gorizontal suriladi (+${fin.pageScroll} px)`);
        await page.evaluate(() => { window.UCShell.goStep('typeb'); window.scrollTo(0, 0); });
        await page.waitForSelector('#typeb-components [data-tb-reglink]');
        await page.screenshot({ path: path.join(out, `${name}-p27a-${tag}-typeb.png`) });
        await csp.check('B tur', page);
        rows.push({ screen: 'p27a-reglink', size: `${w}x${h}`, theme, lang, tap: au.tap.length, contrast: au.contrast.length, overflow: false });
      } catch (e) {
        bad(String(e && e.message || e).split('\n')[0]);
      }
      await csp.check('oxiri', page);
      if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
      await ctx.close();
    }
  }
}
