/* TESTS/CROSSBROWSER/ANNEX-CASES.JS — P22-9: "Tushuntirish" bosma hisobotga ixtiyoriy ilova (egasi qarori 2026-12-01),
   haqiqiy brauzerda (uz, 1440×900, yorug' mavzu):
     • "Hisobot shakli va rekvizitlar" oynasida belgi shakl tanlovidan keyin, standart holatda o'chiq, izohi bilan;
       bosiladigan maydon ≥ 44 px va kontrast ≥ 4,5:1; belgi faqat sessionStorage `uc_report_doc_v1` ga yoziladi
       (`uc_report_lab_v1` ga emas);
     • A4 ko'rinish ("Hisobot" qadami) — ilova ramka jadvali ichida, asosiy mazmundan keyin; sarlavha va belgi matni;
       `break-before: page`; to'ldirilmagan o'rinbosar / "null" / "undefined" yo'q; skrinshot;
     • bosma emulyatsiyasi (`page.emulateMedia({ media: 'print' })`) — `#print-report` va ilova ko'rinadi, pastki qism
       (`<tfoot>`) ko'rinadi va matnli; skrinshot. Chromium da qo'shimcha: PDF — ilovali hujjat ilovasizdan kamida
       bitta sahifa uzun (ilova yangi sahifadan boshlanadi);
     • ko'p nuqtali hisob (termometr MS-MK-3, 5 nuqta) — faqat joriy nuqta: "Nuqta N / 5 uchun", ilova bitta.
   Hisob tekshirilmaydi (sonlar — tests/report/annex.test.js va etalon testlarda). screens.js chaqiradi
   (`npm run test:screens`; faqat shu qism: `--only=annex`; CI da Firefox va WebKit ham). */
import path from 'node:path';
import { KNOWN_CONSOLE, noteKnown, watchCsp } from './csp.js';
import { RESULT_CASES } from './results-cases.js';

const TITLE = 'Ilova. Natijaning avtomatik tushuntirishi';
const MARK = /^Avtomatik izoh — natijaga ta'sir qilmaydi, rasmiy xulosa emas\. Hisob hujjati va uning xeshiga kirmaydi\.$/;
const pdfPages = buf => (buf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;

export async function runAnnex({ browser, server, name, out, problems, rows, auditInPage, limits }) {
  const [w, h] = [1440, 900], theme = 'light';
  for (const c of RESULT_CASES.filter(x => x.key === 'single' || x.key === 'multi')) {
    const tag = `${c.key}-${w}x${h}`;
    const bad = msg => problems.push(`${name} annex ${tag}: ${msg}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await ctx.addInitScript(t => {
      try { localStorage.setItem('uc_theme', t); localStorage.setItem('uc_lang', 'uz'); localStorage.setItem('uc_tour_v1', 'done'); localStorage.setItem('uc_seen_dash', '1'); } catch (_) { /* */ }
      window.__printCalls = 0;
      window.print = () => { window.__printCalls++; };    // chop etish oynasi ochilmaydi — bosma ko'rinish emulateMedia bilan
    }, theme);
    const csp = await watchCsp(ctx, { name, problems, where: `annex ${tag}` });      // XAV-01: har skrinshotdan keyin tekshiriladi
    const page = csp.watch(await ctx.newPage());
    const errors = [];
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    page.on('pageerror', e => errors.push('pageerror: ' + (e && e.message || e)));
    page.on('console', m => {
      if (m.type() !== 'error' || /build\.json/.test(m.text() + ' ' + (m.location().url || ''))) return;
      if (KNOWN_CONSOLE.test(m.text())) { noteKnown(name); return; }   // yagona ma'lum istisno — csp.js (WebKit, CSP rad etadi)
      errors.push('console: ' + m.text());
    });
    try {
      await page.goto(server.url + '/index.html#app', { waitUntil: 'load' });
      await c.load(page);

      // 1) oyna: belgi shakl tanlovidan keyin, standart o'chiq
      await page.click('#btn-results-more');
      await page.click('[data-rs-more="report-form"]');
      await page.waitForSelector('#rs-report-dialog:not([hidden]) [data-report-annex-toggle]');
      const dlg = await page.evaluate(() => {
        const d = document.getElementById('rs-report-dialog'), cb = d.querySelector('[data-report-annex-toggle]');
        const sel = d.querySelector('select'), row = cb.closest('[data-report-annex-row]');
        const after = !!sel && !!row && !!(sel.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { count: d.querySelectorAll('[data-report-annex-toggle]').length, checked: cb.checked, disabled: cb.disabled, after,
          label: cb.closest('label').textContent.trim(), hint: (d.querySelector('[data-report-annex-hint]') || {}).textContent || '' };
      });
      if (dlg.count !== 1) bad(`belgilar soni ${dlg.count} (1 bo'lishi kerak)`);
      if (dlg.checked) bad('belgi standart holatda yoqilgan');
      if (dlg.disabled) bad('GUM hisobida belgi disabled');
      if (!dlg.after) bad('belgi shakl tanlovidan keyin emas');
      if (dlg.label !== "Tushuntirishni ilova sifatida qo'shish") bad(`belgi yozuvi: "${dlg.label}"`);
      if (!/Avtomatik izoh, natijaga ta'sir qilmaydi/.test(dlg.hint)) bad(`izoh: "${dlg.hint}"`);
      const au = await page.evaluate(auditInPage, { ...limits, scope: '#rs-report-dialog' });
      if (au.tap.length) bad(`oyna: < ${limits.minTap}px: ${au.tap.slice(0, 6).join('; ')}`);
      if (au.contrast.length) bad(`oyna: kontrast: ${au.contrast.slice(0, 6).join('; ')}`);
      const box = await page.evaluate(() => { const r = document.querySelector('[data-report-annex-row] label').getBoundingClientRect(); return Math.round(r.height); });
      if (box < limits.minTap) bad(`belgi yozuvi (label) ${box} px < ${limits.minTap}`);
      await page.screenshot({ path: path.join(out, `${name}-annex-dialog-${tag}.png`) });
      await page.click('[data-report-annex-row] label');
      const st = await page.evaluate(() => ({
        on: window.UCReport.options().explainAnnex,
        doc: (() => { try { return JSON.parse(sessionStorage.getItem('uc_report_doc_v1') || '{}').explainAnnex; } catch (_) { return 'xato'; } })(),
        lab: (() => { try { return localStorage.getItem('uc_report_lab_v1') || ''; } catch (_) { return ''; } })(),
      }));
      if (st.on !== true || st.doc !== true) bad(`belgi yoqilmadi yoki sessionStorage ga yozilmadi (${JSON.stringify(st.doc)})`);
      if (/explainAnnex/.test(st.lab)) bad('belgi uc_report_lab_v1 (localStorage) ga yozilgan');
      await page.click('#rs-report-dialog-close');

      // 2) A4 ko'rinish
      await page.evaluate(() => window.UCShell.goStep('report'));
      await page.waitForSelector('#report-preview [data-report-annex="explain"]', { timeout: 15000 });
      await page.waitForSelector('#report-preview table.report-frame > tfoot', { timeout: 15000 }).catch(() => {});   // pastki qism xesh hisoblangach qo'yiladi
      const a4 = await page.evaluate(() => {
        const doc = document.getElementById('report-preview'), sec = doc.querySelector('[data-report-annex="explain"]');
        const body = sec.closest('table.report-frame > tbody'), cs = getComputedStyle(sec);
        const last = body ? [...body.querySelectorAll('section, div, table, p')].filter(e => !sec.contains(e) && e !== sec && !e.contains(sec)).pop() : null;
        return {
          count: doc.querySelectorAll('[data-report-annex]').length, inFrame: !!body,
          afterMain: !!last && !!(last.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING),
          brk: cs.breakBefore + ' / ' + cs.pageBreakBefore,
          title: (sec.querySelector('[data-report-annex-title]') || {}).textContent || '',
          mark: (sec.querySelector('[data-report-annex-mark]') || {}).textContent || '',
          point: (sec.querySelector('[data-report-annex-point]') || {}).textContent || '',
          items: sec.querySelectorAll('[data-explain-code]').length + sec.querySelectorAll('[data-explain-empty]').length,
          text: sec.innerText, foot: !!doc.querySelector('table.report-frame > tfoot'),
        };
      });
      if (a4.count !== 1) bad(`A4: ilovalar soni ${a4.count}`);
      if (!a4.inFrame) bad('A4: ilova hisobot ramkasi (table.report-frame > tbody) ichida emas');
      if (!a4.afterMain) bad('A4: ilova asosiy mazmundan keyin emas');
      if (!/page/.test(a4.brk) && !/always/.test(a4.brk)) bad(`A4: break-before: page yo'q (${a4.brk})`);
      if (a4.title !== TITLE) bad(`A4: sarlavha "${a4.title}"`);
      if (!MARK.test(a4.mark.trim())) bad(`A4: belgi matni "${a4.mark}"`);
      if (!a4.items) bad('A4: ilova bo\'sh');
      if (/\bnull\b|\bundefined\b|NaN|\{[a-z_]+\}/.test(a4.text)) bad(`A4: to'ldirilmagan matn: ${a4.text.slice(0, 120)}`);
      if (!a4.foot) bad('A4: pastki qism (tfoot) yo\'q');
      if (c.points) { if (!new RegExp(`^Nuqta [1-${c.points}] / ${c.points} uchun$`).test(a4.point)) bad(`A4: nuqta yozuvi "${a4.point}"`); }
      else if (a4.point) bad(`A4: bitta nuqtali hisobda nuqta yozuvi bor ("${a4.point}")`);
      await page.locator('#report-preview [data-report-annex="explain"]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `${name}-annex-a4-${tag}.png`) });
      await page.locator('#report-preview').screenshot({ path: path.join(out, `${name}-annex-a4-full-${tag}.png`) });

      // 3) bosma emulyatsiyasi
      const printed = async () => {
        await page.emulateMedia({ media: 'screen' });
        await page.evaluate(() => window.Results.printReport());
        await page.waitForFunction(() => document.body.classList.contains('print-report-mode'));
        await page.emulateMedia({ media: 'print' });
      };
      await printed();
      const pr = await page.evaluate(() => {
        const vis = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
        const root = document.getElementById('print-report'), sec = root.querySelector('[data-report-annex="explain"]');
        const foot = root.querySelector('table.report-frame > tfoot');
        const fcs = foot ? getComputedStyle(foot) : null;
        return { calls: window.__printCalls, root: vis(root), annex: vis(sec), count: root.querySelectorAll('[data-report-annex]').length,
          foot: vis(foot), footDisplay: fcs ? fcs.display : '', footText: foot ? foot.innerText.trim().length : 0,
          footPt: foot ? parseFloat(getComputedStyle(foot.querySelector('td, th') || foot).fontSize) * 0.75 : 0,
          bodyPt: sec ? parseFloat(getComputedStyle(sec.querySelector('.report-annex-item, .report-line') || sec).fontSize) * 0.75 : 0,
          brk: sec ? getComputedStyle(sec).breakBefore + ' / ' + getComputedStyle(sec).pageBreakBefore : '' };
      });
      if (pr.calls < 1) bad('bosma: window.print chaqirilmadi');
      if (!pr.root || !pr.annex || pr.count !== 1) bad(`bosma: #print-report / ilova ko'rinmaydi (${JSON.stringify(pr)})`);
      if (!/page|always/.test(pr.brk)) bad(`bosma: break-before: page yo'q (${pr.brk})`);
      if (!pr.foot || pr.footDisplay !== 'table-footer-group' || !pr.footText) bad(`bosma: pastki qism ko'rinmaydi (${pr.footDisplay}, ${pr.footText} belgi)`);
      if (pr.bodyPt && pr.bodyPt < 10.99) bad(`bosma: ilova matni ${pr.bodyPt.toFixed(1)} pt < 11 pt`);
      if (pr.footPt && pr.footPt < 8.99) bad(`bosma: pastki qism ${pr.footPt.toFixed(1)} pt < 9 pt`);
      await page.screenshot({ path: path.join(out, `${name}-annex-print-${tag}.png`), fullPage: true });
      let pages = null;
      if (name === 'chromium') {
        const withAnnex = pdfPages(await page.pdf({ format: 'A4', printBackground: true }));
        await page.evaluate(() => window.UCReport.setExplainAnnex(false));
        await printed();
        const noneLeft = await page.evaluate(() => document.querySelectorAll('#print-report [data-report-annex]').length);
        if (noneLeft) bad('bosma: belgi o\'chirilgach ilova qoldi');
        const without = pdfPages(await page.pdf({ format: 'A4', printBackground: true }));
        pages = { withAnnex, without };
        if (!(withAnnex >= without + 1)) bad(`PDF: ilovali ${withAnnex} sahifa, ilovasiz ${without} — ilova yangi sahifadan boshlanmagan`);
      }
      rows.push({ screen: 'annex-' + c.key, size: `${w}x${h}`, theme, tap: au.tap.length, contrast: au.contrast.length, overflow: au.overflow, ...(pages ? { pdfPages: pages } : {}) });
    } catch (e) {
      bad(String(e && e.message || e).split('\n')[0]);
    }
    await csp.check('oxiri', page);
    if (errors.length) bad([...new Set(errors)].slice(0, 4).join(' | '));
    await ctx.close();
  }
}
