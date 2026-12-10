// Metodichkani DOCX va PDF ga yig'ish (uz, ru).
// Ishga tushirish (repo ildizidan):  node docs/metodika/tools/build.mjs [--lang=uz,ru]
// Talab: pandoc (≥ 3), Playwright (repo devDependency), Chromium.
// Natija: docs/metodika/UncertaintyCalc_metodika_<til>.{docx,pdf}
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DOC = path.resolve(HERE, '..');
const REPO = path.resolve(DOC, '..', '..');
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright');

const arg = process.argv.find((a) => a.startsWith('--lang='));
const LANGS = arg ? arg.slice(7).split(',') : ['uz', 'ru'];
const TOC_TITLE = { uz: 'Mundarija', ru: 'Содержание' };
const FOOT = { uz: 'UncertaintyCalc — uslubiy qo‘llanma', ru: 'UncertaintyCalc — методическое пособие' };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'metodika-'));
const browser = await chromium.launch();
try {
  for (const lang of LANGS) {
    const src = path.join(DOC, `${lang}.md`);
    const base = path.join(DOC, `UncertaintyCalc_metodika_${lang}`);
    const common = [src, '--from=markdown', `--resource-path=${DOC}`, '--toc', '--toc-depth=2',
      `--metadata=toc-title:${TOC_TITLE[lang]}`, `--lua-filter=${path.join(HERE, 'metodika.lua')}`];

    execFileSync('pandoc', [...common, '-o', `${base}.docx`], { stdio: 'inherit' });

    const html = path.join(tmp, `${lang}.html`);
    execFileSync('pandoc', [...common, '--standalone', '--embed-resources',
      `--css=${path.join(HERE, 'metodika.css')}`, '-o', html], { stdio: 'inherit' });

    const page = await browser.newPage();
    await page.goto(pathToFileURL(html).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: `${base}.pdf`, format: 'A4', printBackground: true, preferCSSPageSize: true,
      displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="font-size:7.5pt;color:#6b7280;width:100%;padding:0 16mm;display:flex;justify-content:space-between;font-family:Inter,sans-serif"><span>${FOOT[lang]}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    });
    await page.close();
    console.log(`${lang}: ${path.relative(REPO, base)}.docx, .pdf`);
  }
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
