/* TESTS/CROSSBROWSER/CSP-SELFTEST.JS — XAV-01: CSP kuzatuvchisining (csp.js) SALBIY NAZORATI (egasi qarori 2026-12-07).
   csp.js da ikkinchi ma'lum istisno bor: WebKit da Playwright skrinshotdan oldin <style> qo'shadi (skrinshot oynasi).
   Bu holat istisno JUDA KENG emasligini tekshiradi — har uch brauzerda (Chromium, Firefox, WebKit):
     1) oddiy skrinshot (oyna ichida) — xato yo'q;
     2) skrinshot oynasidan TASHQARIDA `page.evaluate` bilan qo'shilgan <style> — `style-src` buzilishi sifatida USHLANISHI
        shart (WebKit da uning konsol xabari ham xato bo'lishi shart — oyna yopiq);
     3) sof tekshiruv: istisno sharti (`allowedInShot`) faqat WebKit + oyna + `style-src-elem` + bo'sh manba da rost.
   Bu holat yiqilsa — istisno juda keng; csp.js ni toraytiring, bu faylni emas.
   Ishga tushirish: node tests/crossbrowser/screens.js --only=csp-selftest --browsers=chromium,firefox,webkit */
import path from 'node:path';
import { watchCsp, allowedInShot, SHOT_CONSOLE } from './csp.js';

export async function runCspSelftest({ browser, server, name, out, problems, rows }) {
  const bad = msg => problems.push(`${name} csp-selftest: ${msg}`);

  // 3) sof tekshiruv — brauzerga bog'liq emas
  const ok = { directive: 'style-src-elem', blocked: '', source: '', inShot: true };
  const cases = [
    [ok, 'webkit', true], [{ ...ok, blocked: 'inline' }, 'webkit', true],
    [ok, 'chromium', false], [ok, 'firefox', false],
    [{ ...ok, inShot: false }, 'webkit', false],
    [{ ...ok, directive: 'style-src-attr' }, 'webkit', false], [{ ...ok, directive: 'style-src' }, 'webkit', false],
    [{ ...ok, directive: 'script-src-elem' }, 'webkit', false],
    [{ ...ok, source: 'http://127.0.0.1/src/js/app.js' }, 'webkit', false],
    [{ ...ok, blocked: 'https://example.org/a.css' }, 'webkit', false],
  ];
  for (const [v, n, want] of cases) if (allowedInShot(v, n) !== want) bad(`allowedInShot(${JSON.stringify(v)}, ${n}) ≠ ${want}`);

  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  try {
    const own = [];               // kuzatuvchining o'z ro'yxati — kutilgan xato umumiy `problems` ga tushmaydi
    const errors = [];
    const csp = await watchCsp(ctx, { name, problems: own, where: 'csp-selftest' });
    const page = csp.watch(await ctx.newPage());
    await page.route('**/*', route => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
    csp.onConsole(page, errors);
    await page.goto(server.url + '/privacy.html', { waitUntil: 'load' });

    // 1) oyna ichida — xato yo'q
    await page.screenshot({ path: path.join(out, `${name}-csp-selftest.png`) });
    if (csp.inShot()) bad('skrinshot oynasi yopilmadi');
    if (own.length) bad(`oddiy skrinshotda CSP xatosi: ${own.join(' | ')}`);
    if (errors.length) bad(`oddiy skrinshotda konsol xatosi: ${errors.join(' | ')}`);

    // 2) oynadan tashqarida — Playwright qo'shadigan elementning AYNAN o'zi; ushlanishi shart
    own.length = 0; errors.length = 0;
    await page.evaluate(() => { const s = document.createElement('style'); s.textContent = 'body {}'; document.head.appendChild(s); document.documentElement.getBoundingClientRect(); s.remove(); });
    await page.waitForTimeout(200);
    const n = await csp.check('oynadan tashqarida', page);
    if (!n || !own.some(p => /style-src/.test(p))) bad('skrinshot oynasidan TASHQARIDA qo\'shilgan <style> ushlanmadi — istisno juda keng');
    if (name === 'webkit' && !errors.some(e => SHOT_CONSOLE.test(e))) bad('oynadan tashqaridagi "Refused to apply a stylesheet" konsol xabari xato deb olinmadi — istisno juda keng');
    rows.push({ screen: 'csp-selftest', size: '800x600', theme: '-', caught: n, console: errors.length });
  } finally { await ctx.close(); }
}
