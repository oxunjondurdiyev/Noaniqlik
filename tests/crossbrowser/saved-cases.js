/* TESTS/CROSSBROWSER/SAVED-CASES.JS — P26: "Saqlangan hisoblar" haqiqiy brauzerda (hisob bu yerda tekshirilmaydi:
   model va audit — tests/storage/calculations.test.js, ekran mantiqi — tests/ui/saved.test.js).
     • U-01: TOZA profil (hech qanday saqlangan holat yo'q) → "Kalkulyatorni ochish" → qayta yuklash: "eski versiya ko'chirildi"
       bildirishnomasi YO'Q, saqlangan hisob YO'Q, zaxira kaliti yo'q; "Hisoblash" ham yozuv yaratmaydi (egasi qarori Q-26a);
     • besh rejimdan bittadan yozuv (GUM, ko'p chiqishli, regressiya, top-down, maxsus rejim — sifatli test) — har biri o'z
       ekranidagi "Saqlash…" orqali (ilova ichidagi dialog: fokus nom maydonida, Esc yopadi); qayta saqlash — yangi versiya;
     • ekran 1440×900, 1024×768, 390×844 da: gorizontal surilmaydi, bosiladigan o'lcham va kontrast, natija raqamlari yo'q,
       `<script>` li nom matn sifatida; qidiruv va rejim filtri;
     • ochish oqimi: har yozuv o'z rejimining ekranida ochiladi, tasdiq so'ralmaydi (o'zgarish yo'q); boshqa dvigatel
       versiyasida saqlangan yozuv — "natija qayta hisoblandi" izohi; Bosh sahifadagi ro'yxat va "Hammasi";
     • CSP buzilishi (XAV-01) — tests/crossbrowser/csp.js kuzatuvchisi ostida, har skrinshotdan keyin.
   screens.js chaqiradi (`npm run test:screens`; faqat shu qism: `--only=saved`). */
import path from 'node:path';
import { watchCsp } from './csp.js';
import { RESULT_CASES, VECTOR_CASE, showResults } from './results-cases.js';

const SIZES = [[1440, 900], [1024, 768], [390, 844]];
const VARIANTS = [{ theme: 'dark', lang: 'uz' }, { theme: 'light', lang: 'en' }];
const XSS = 'Zichlik <script>window.__svXss=1</script>';
const OPEN = [['Regressiya', 'tab-regression'], ['Top-down', 'tab-topdown'], ['Sifatli', 'tab-special'], ['Vektor', 'tab-results'], ['Zichlik', 'tab-results']];

async function dialogSave(page, scope, name, choice) {
  await page.waitForSelector('#saved-dialog:not([hidden])');
  if (name !== null) await page.fill('#saved-dialog-input', name);
  if (choice) await page.check(`#saved-dialog input[value="${choice}"]`);
  const before = await page.evaluate(sc => (window.UCSaved.link(sc) || {}).id || '', scope);
  await page.click('#saved-dialog-ok');
  await page.waitForSelector('#saved-dialog', { state: 'hidden' });
  // saqlash asinxron: muharrir yangi versiyaga bog'languncha kutiladi (aks holda test ilovadan o'zib ketadi)
  await page.waitForFunction(([sc, id]) => { const l = window.UCSaved.link(sc); return !!l && l.id !== id; }, [scope, before], { timeout: 15000 });
}
const count = page => page.evaluate(async () => (await window.UCTemplates.listCalculations()).length);
const waitCount = (page, n) => page.waitForFunction(async k => (await window.UCTemplates.listCalculations()).length === k, n, { timeout: 15000 });

export async function runSaved({ browser, server, name, out, problems, rows, auditInPage, limits }) {
  for (const { theme, lang } of VARIANTS) {
    const tag = `${theme}-${lang}`;
    const bad = msg => problems.push(`${name} saved ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    // toza profil: faqat mavzu, til va yo'riqnoma belgisi — hisob holati (uc_state_v2) ham, uc_seen_dash ham YO'Q
    await ctx.addInitScript(([t, l]) => {
      try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', l); localStorage.setItem('uc_tour_v1', 'done'); } catch (_) { /* */ }
    }, [theme, lang]);
    const csp = await watchCsp(ctx, { name, problems, where: `saved ${tag}` });
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    csp.onConsole(page, errors);
    let step = 'boshlanish';
    const shot = async (file, what) => { await page.screenshot({ path: path.join(out, `${name}-saved-${tag}-${file}.png`) }); await csp.check(what, page); };
    try {
      /* ── U-01: toza profil ── */
      step = 'U-01: toza profil';
      await page.goto(server.url + '/index.html', { waitUntil: 'load' });
      await page.click('#btn-home-start');
      await page.reload({ waitUntil: 'load' });
      await page.evaluate(() => window.UCTemplates.ready);
      await page.waitForTimeout(400);
      const clean = await page.evaluate(async () => ({
        recs: (await window.UCTemplates.listCalculations()).length, backup: localStorage.getItem('uc_state_v2_backup'),
        toasts: [...document.querySelectorAll('.toast')].map(t => t.textContent), migrated: window.i18n.t('st_migrated'),
        sessions: document.querySelectorAll('#dash-screen [data-home-session]').length, resume: !!document.querySelector('#home-resume:not([hidden]) [data-home-resume]'),
      }));
      if (clean.recs !== 0) bad(`U-01: toza profilda ${clean.recs} ta saqlangan hisob paydo bo'ldi`);
      if (clean.backup !== null) bad('U-01: toza profilda zaxira kaliti yaratildi');
      if (clean.toasts.some(t => t.includes(clean.migrated))) bad(`U-01: "ko'chirildi" bildirishnomasi: ${clean.toasts.join(' | ')}`);
      if (clean.sessions !== 0) bad(`U-01: Bosh sahifada ${clean.sessions} ta sessiya`);
      await page.evaluate(() => { window.App.showScreen('app'); window.UCShell.go('saved'); });
      await page.waitForSelector('#tab-saved.active #sv-list [data-sv-empty]');
      const empty = await page.evaluate(() => ({ text: document.querySelector('#sv-list [data-sv-empty]').textContent, want: window.i18n.t('sv_empty'), link: !!document.querySelector('#sv-list [data-sv-new]'),
        nav: document.querySelector('#side-nav [data-nav="saved"]').classList.contains('active'), items: document.querySelectorAll('#side-nav .nav-item').length }));
      if (!empty.text.includes(empty.want) || !empty.link) bad(`bo'sh holat: ${JSON.stringify(empty)}`);
      if (!empty.nav) bad('menyudagi "Saqlangan hisoblar" bandi faol emas');
      if (empty.items !== 9) bad(`menyu bandlari ${empty.items} ta (9 bo'lishi kerak)`);
      await shot('empty', 'bo\'sh holat');

      /* ── Besh rejimdan yozuv ── */
      step = 'Besh rejimdan yozuv';
      await RESULT_CASES[0].load(page);
      await showResults(page);
      if (await count(page) !== 0) bad('Q-26a: "Hisoblash" o\'zi yozuv yaratdi');
      await page.click('#btn-results-more');
      await page.click('[data-saved-act="save"][data-saved-scope="gum"]');
      await page.waitForSelector('#saved-dialog:not([hidden])');
      const dlg = await page.evaluate(() => { const b = document.querySelector('#saved-dialog [role="dialog"]') || document.getElementById('saved-dialog'); const r = b.getBoundingClientRect();
        return { focus: document.activeElement.id, hint: document.getElementById('saved-dialog-hint').textContent, want: window.i18n.t('sv_dlg_name_hint'), inView: r.top >= 0 && r.bottom <= innerHeight && r.width > 200, primary: document.querySelectorAll('#saved-dialog .btn-primary').length }; });
      if (dlg.focus !== 'saved-dialog-input') bad(`dialog fokusi: ${dlg.focus}`);
      if (dlg.hint !== dlg.want || !dlg.inView || dlg.primary) bad(`dialog: ${JSON.stringify(dlg)}`);
      await shot('dialog', 'saqlash dialogi');
      await page.keyboard.press('Escape');
      await page.waitForSelector('#saved-dialog', { state: 'hidden' });
      if (await count(page) !== 0) bad('Esc dan keyin yozuv saqlandi');
      await page.evaluate(() => { window.UCSaved.save('gum'); });
      await dialogSave(page, 'gum', XSS);
      await waitCount(page, 1);
      step = 'ikkinchi versiya';
      // o'zgarish → qayta saqlash = shu ishning 2-versiyasi
      await page.evaluate(() => { const st = window.appState.get(); const p = st.params[0]; const m = { ...st.measurements }; m[p] = [...m[p]]; m[p][0] = String(Number(m[p][0]) + 0.001); window.appState.set({ measurements: m }); window.UCShell.goStep('typeb'); window.TypeB.calculate(); });
      await page.waitForFunction(() => window.UCSaved.dirty('gum') && !!window.appState.get('combined'));
      await page.evaluate(() => { window.UCSaved.save('gum'); });
      await dialogSave(page, 'gum', null);
      await waitCount(page, 2);

      step = 'vektor';
      await page.evaluate(() => window.App.newCalculation());
      await page.waitForSelector('#tab-model.active');
      await VECTOR_CASE.load(page);
      await showResults(page);
      await page.evaluate(() => { window.UCSaved.save('gum'); });
      await dialogSave(page, 'gum', 'Vektor');
      await waitCount(page, 3);

      await page.evaluate(() => { window.UCShell.go('regression');
        const pts = [[0.101, 0.0950, 0.0022], [0.201, 0.1966, 0.0021], [0.305, 0.3016, 0.0017], [0.501, 0.4983, 0.0017], [1.001, 1.0083, 0.0040]];
        window.UCRegression.setState({ method: 'WLS', unitX: 'N·m', unitY: 'N·m', rows: pts.map(([x, y, uy]) => ({ x: String(x), ux: '', y: String(y), uy: String(uy) })), y0: '0.4', uy0: '0.005', uncertaintyMethod: 'gum-consistent', evaluation: { mode: 'inverse', x0: '', ux0: '' } });
        window.UCRegression.calculate(); });
      await page.click('#btn-regression-more');   // P25 U-09: saqlash — "Ko'proq" menyusida
      await page.click('[data-saved-act="save"][data-saved-scope="regression"]');
      await dialogSave(page, 'regression', 'Regressiya');
      await waitCount(page, 4);

      await page.evaluate(() => { window.UCShell.go('topdown');
        window.UCTopDown.setState({ step: 1, basis: 'sR', rwSources: [], bias: 'none', scale: 'absolute', unit: '% m/m', empirical: true, covers: [], sR: '0,29', sr: '', additional: [{ name: 'T', category: 'temperature', u: '0,05' }] });
        window.UCTopDown.calculate(); });
      await page.click('#btn-topdown-more');   // P25 U-09: saqlash — "Ko'proq" menyusida
      await page.click('[data-saved-act="save"][data-saved-scope="topdown"]');
      await dialogSave(page, 'topdown', 'Top-down');
      await waitCount(page, 5);

      await page.evaluate(() => { window.UCShell.go('special'); const s = window.UCSpecial.getState();
        window.UCSpecial.setState({ ...s, mode: 'qualitative', qlTp: '90', qlFn: '10', qlFp: '5', qlTn: '95' }); window.UCSpecial.calculate(); });
      await page.click('#btn-special-more');   // P25 U-09: saqlash — "Ko'proq" menyusida
      await page.click('[data-saved-act="save"][data-saved-scope="special"]');
      await dialogSave(page, 'special', 'Sifatli');
      await waitCount(page, 6);

      /* ── Ekran: uch o'lcham ── */
      step = 'Ekran: uch o\'lcham';
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        await page.evaluate(() => { window.UCShell.go('saved'); window.scrollTo(0, 0); });
        await page.waitForSelector('#tab-saved.active #sv-list [data-sv-row]');
        await page.waitForFunction(() => document.querySelectorAll('#sv-list [data-sv-row]').length === 5);
        const st = await page.evaluate(() => {
          const rs = [...document.querySelectorAll('#sv-list [data-sv-row]')];
          const vis = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
          return { modes: rs.map(r => r.querySelector('[data-sv-mode]').dataset.svMode).sort().join(','), versions: rs.map(r => r.querySelector('[data-sv-versions] summary').textContent.replace(/\D/g, '')).sort().join(','),
            scripts: document.querySelectorAll('#tab-saved script').length, xss: window.__svXss, title: rs.some(r => r.querySelector('.sv-title').textContent.includes('<script>')),
            pageScroll: document.documentElement.scrollWidth - innerWidth, text: document.getElementById('tab-saved').innerText,
            primary: document.querySelectorAll('#tab-saved .btn-primary').length, inline: [...document.querySelectorAll('#tab-saved [style], #tab-saved style')].filter(e => e.tagName === 'STYLE' || (e.getAttribute('style') || '').trim() !== '').map(e => (e.id || e.tagName) + ' style="' + (e.getAttribute('style') || '') + '"'),
            search: vis(document.getElementById('sv-search')), open: rs.every(r => vis(r.querySelector('.sv-actions > [data-sv-act="open"]'))), dated: rs.every(r => /\d{4}/.test(r.querySelector('.sv-meta').textContent)) };
        });
        const where = `${w}x${h}`;
        if (st.modes !== 'GUM,MULTIVARIATE,QUALITATIVE,REGRESSION,TOP_DOWN') bad(`${where}: rejimlar ${st.modes}`);
        if (st.versions !== '1,1,1,1,2') bad(`${where}: versiyalar soni ${st.versions}`);
        if (st.scripts || st.xss !== undefined || !st.title) bad(`${where}: nom escape qilinmagan (${JSON.stringify([st.scripts, st.xss, st.title])})`);
        if (st.pageScroll > 1) bad(`${where}: sahifa gorizontal suriladi (+${st.pageScroll} px)`);
        if (/\bnull\b|\bundefined\b|NaN|\{[a-zA-Z0-9_]+\}|\bsv_[a-z_]+\b/.test(st.text)) bad(`${where}: to'ldirilmagan matn: ${st.text.slice(0, 160)}`);
        if (/0[.,]998|±/.test(st.text)) bad(`${where}: ro'yxatda natija raqami`);
        if (/IndexedDB|localStorage|ENGINE_VERSION/.test(st.text)) bad(`${where}: texnik so'z`);
        if (st.primary) bad(`${where}: panelda asosiy tugma (${st.primary})`);
        if (st.inline.length) bad(`${where}: inline uslub: ${st.inline.join(' | ')}`);
        if (!st.search || !st.open || !st.dated) bad(`${where}: ${JSON.stringify({ search: st.search, open: st.open, dated: st.dated })}`);
        const au = await page.evaluate(auditInPage, { ...limits, scope: '#tab-saved' });
        if (au.tap.length) bad(`${where}: < ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
        if (au.contrast.length) bad(`${where}: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
        await shot(`list-${where}`, `ro'yxat ${where}`);
        rows.push({ screen: 'saved', size: where, theme, lang, tap: au.tap.length, contrast: au.contrast.length, overflow: st.pageScroll > 1 });
      }
      await page.setViewportSize({ width: 1440, height: 900 });

      /* ── Qidiruv, filtr, versiyalar ── */
      step = 'Qidiruv, filtr, versiyalar';
      await page.fill('#sv-search', 'regressiya');
      await page.waitForFunction(() => document.querySelectorAll('#sv-list [data-sv-row]').length === 1);
      await page.fill('#sv-search', '');
      await page.selectOption('[data-sv-filter="mode"]', 'GUM');
      await page.waitForFunction(() => document.querySelectorAll('#sv-list [data-sv-row]').length === 1);
      await page.click('#sv-list [data-sv-versions] summary');
      const vers = await page.evaluate(() => document.querySelectorAll('#sv-list [data-sv-versions][open] [data-sv-version]').length);
      if (vers !== 2) bad(`"Versiyalar" ro'yxati: ${vers} (2 bo'lishi kerak)`);
      await shot('versions', 'versiyalar');
      await page.click('#sv-filters [data-sv-clear]');
      await page.waitForFunction(() => document.querySelectorAll('#sv-list [data-sv-row]').length === 5);

      /* ── Ochish: har rejim o'z ekranida; o'zgarish yo'q — tasdiq so'ralmaydi ── */
      step = 'Ochish: har rejim o\'z ekranida; o\'zgar';
      for (const [title, tab] of OPEN) {
        await page.evaluate(() => window.UCShell.go('saved'));
        await page.waitForSelector('#tab-saved.active #sv-list [data-sv-row]');
        await page.locator('#sv-list [data-sv-row]', { hasText: title }).first().locator('.sv-actions > [data-sv-act="open"]').click();
        try { await page.waitForSelector(`#${tab}.active`, { timeout: 15000 }); } catch (_) {
          const dlgOpen = await page.evaluate(() => !document.getElementById('saved-dialog').hidden);
          bad(`"${title}" ${tab} da ochilmadi${dlgOpen ? ' (kutilmagan tasdiq dialogi)' : ''}`);
          if (dlgOpen) await page.keyboard.press('Escape');
          continue;
        }
        await page.waitForTimeout(250);
        const o = await page.evaluate(() => ({ dlg: !document.getElementById('saved-dialog').hidden, dirty: ['gum', 'regression', 'topdown', 'special'].filter(s => window.UCSaved.dirty(s)) }));
        if (o.dlg) bad(`"${title}": o'zgarishsiz holatda tasdiq dialogi`);
        if (o.dirty.length) bad(`"${title}" ochilgach "saqlanmagan o'zgarish": ${o.dirty.join(', ')}`);
      }
      const gum = await page.evaluate(() => { const r = window.appState.get('combined'); return { ok: !!r && !r.error && r.mode !== 'MULTIVARIATE', hero: !!document.querySelector('#results-content [data-hero]'), note: window.UCSaved.note('gum') }; });
      if (!gum.ok || !gum.hero) bad(`GUM yozuvi natija bilan ochilmadi: ${JSON.stringify(gum)}`);
      if (gum.note) bad('bir xil dvigatel versiyasida "qayta hisoblandi" izohi chiqdi');
      await shot('opened', 'ochilgan hisob');

      /* ── Boshqa dvigatel versiyasida saqlangan yozuv: natija qayta hisoblanadi va bu ko'rsatiladi ── */
      step = 'Boshqa dvigatel versiyasida saqlangan yo';
      await page.evaluate(async () => {
        const db = await window.UCTemplates.store();
        const r = (await db.list('calculations')).find(x => x.title === 'Regressiya');
        const S = await import('/src/storage/index.js');
        const { buildCalcDoc } = await import('/src/io/calc-json.js');
        const d = r.doc;
        const doc = await buildCalcDoc({ id: d.id, createdAt: d.createdAt, input: d.input, result: { ...d.result, engineVersion: '2.0.0' }, ui: d.ui });
        await S.saveCalcRevision(db, { doc, title: 'Eski dvigatel', id: 'calc-old-engine' });
      });
      await page.evaluate(() => window.UCSaved.open('calc-old-engine'));
      await page.waitForSelector('#tab-regression.active [data-saved-note="regression"]:not([hidden])', { timeout: 15000 });
      const note = await page.evaluate(() => ({ text: document.querySelector('[data-saved-note="regression"]').textContent, want: window.i18n.t('sv_engine_note'), cur: window.Calc.ENGINE_VERSION }));
      if (!note.text.includes(note.want) || !note.text.includes('2.0.0') || !note.text.includes(note.cur)) bad(`dvigatel izohi: "${note.text}"`);
      await page.locator('[data-saved-note="regression"]').scrollIntoViewIfNeeded();
      await shot('engine-note', 'dvigatel izohi');

      /* ── Bosh sahifa: barcha rejimlar, ish bo'yicha bitta qator, "Hammasi" ── */
      step = 'Bosh sahifa: barcha rejimlar, ish bo\'yi';
      await page.evaluate(() => window.App.showScreen('dash'));
      await page.waitForSelector('#dash-screen [data-home-session]');
      const home = await page.evaluate(() => ({ n: document.querySelectorAll('#dash-screen [data-home-session]').length, all: !!document.querySelector('#dash-screen [data-home-all]'), text: document.getElementById('dash-screen').innerText }));
      if (home.n < 1 || home.n > 6 || !home.all) bad(`Bosh sahifa ro'yxati: ${JSON.stringify({ n: home.n, all: home.all })}`);
      if (/\bnull\b|\bundefined\b|NaN/.test(home.text)) bad('Bosh sahifada to\'ldirilmagan matn');
      await shot('home', 'Bosh sahifa');
      await page.click('#dash-screen [data-home-all]');
      await page.waitForSelector('#tab-saved.active #sv-list [data-sv-row]');
      rows.push({ screen: 'saved-open', size: '1440x900', theme, lang, tap: 0, contrast: 0, overflow: false });
    } catch (e) {
      bad(`[${step}] ` + String(e && e.message || e).split('\n')[0]);
    }
    await csp.check('oxiri', page);
    if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    await ctx.close();
  }
}
