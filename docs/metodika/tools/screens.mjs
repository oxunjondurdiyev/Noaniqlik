#!/usr/bin/env node
/* DOCS/METODIKA/TOOLS/SCREENS.MJS — metodichka (uslubiy qo'llanma) uchun skrinshotlar.
   Saytning joriy nusxasi lokal serverda ochiladi (tarmoqqa chiqilmaydi) va foydalanuvchi oqimi Playwright bilan
   qadam-baqadam bajariladi: Model → Ma'lumotlar → B tur → Natija → Hisobot, so'ng saqlash, shablonlar, fikr bildirish.
   Misol — laboratoriya Excel'idagi etalon misol `excel-density` (tests/cases/excel/excel-density.json; ρ = m / V):
   kirishlar o'sha fayldan, natija shu fayldagi kutilgan qiymat bilan solishtiriladi (farq bo'lsa — skript to'xtaydi).
   Rasm faqat ko'rinish: hisob va natija dvigatelda, bu skript hech narsani o'zgartirmaydi.
     node docs/metodika/tools/screens.mjs [--lang=uz,ru] [--out=docs/metodika/img]                                  */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright');
const { startServer } = await import(path.join(REPO, 'tests/crossbrowser/server.js'));

const a = Object.fromEntries(process.argv.slice(2).filter(s => s.startsWith('--')).map(s => { const [k, ...v] = s.slice(2).split('='); return [k, v.join('=') || '1']; }));
const LANGS = (a.lang || 'uz,ru').split(',');
const OUT = path.resolve(REPO, a.out || 'docs/metodika/img');
const CASE = JSON.parse(fs.readFileSync(path.join(REPO, 'tests/cases/excel/excel-density.json'), 'utf8'));
const ST = CASE.modelSpec.state;

// Manba nomlari — faqat ekranda ko'rinadigan matn (qiymatlar CASE dan)
const NAMES = {
  uz: ['Tarozi kalibrlovi (U, k = 2)', 'Tarozi diskretligi d', 'Nochiziqlilik / ekssentriklik', 'Idish toleransi', "Shkaladan o'qish d", "Harorat ta'siri V̄·γ·ΔT"],
  ru: ['Калибровка весов (U, k = 2)', 'Дискретность весов d', 'Нелинейность / эксцентриситет', 'Допуск мерной посуды', 'Отсчёт по шкале d', 'Влияние температуры V̄·γ·ΔT'],
};
// Rekvizitlar — namunaviy matn (shaxs ismi yo'q: "Tasdiqladi" — lavozim)
const REQ = {
  uz: { labName: 'Namunaviy kalibrlash laboratoriyasi', labAddress: 'Toshkent sh., namunaviy manzil', reportNo: 'N-001/2026', issueDate: '2026-12-10',
    customer: 'Namunaviy buyurtmachi', item: 'Suyuqlik namunasi (zichlik)', method: 'Laboratoriya metodikasi (namuna)', activityDate: '2026-12-10',
    authorizedBy: 'Laboratoriya rahbari', itemId: 'NM-01', place: 'Laboratoriya xonasi', conditions: '(20 ± 2) °C', traceability: 'Tarozi va o\'lchov idishi sertifikatlari' },
  ru: { labName: 'Образцовая калибровочная лаборатория', labAddress: 'г. Ташкент, образцовый адрес', reportNo: 'N-001/2026', issueDate: '2026-12-10',
    customer: 'Образцовый заказчик', item: 'Проба жидкости (плотность)', method: 'Методика лаборатории (образец)', activityDate: '2026-12-10',
    authorizedBy: 'Руководитель лаборатории', itemId: 'NM-01', place: 'Помещение лаборатории', conditions: '(20 ± 2) °C', traceability: 'Сертификаты весов и мерной посуды' },
};
const SAVE_TITLE = { uz: 'Zichlik — namuna', ru: 'Плотность — пример' };
const FB = { uz: ['Natija ekranida tugma ko\'rinmayapti', '1. Natija qadamini oching. 2. ... Kutilgan: ... Haqiqatda: ...'],
  ru: ['На экране результата не видна кнопка', '1. Откройте шаг «Результат». 2. ... Ожидалось: ... Фактически: ...'] };

const W = 1440, H = 900;
const server = await startServer(REPO);
const browser = await chromium.launch();
const pause = (p, ms = 350) => p.waitForTimeout(ms);

async function run(lang) {
  const dir = path.join(OUT, lang);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: lang === 'ru' ? 'ru-RU' : 'uz-UZ' });
  await ctx.addInitScript(l => { try { if (!sessionStorage.getItem('mt_init')) { localStorage.clear(); sessionStorage.setItem('mt_init', '1'); } localStorage.setItem('uc_theme', 'light'); localStorage.setItem('uc_lang', l); } catch (_) { /* */ } }, lang);
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const shot = async (name, opt = {}) => { await pause(page, opt.wait || 400); await page.screenshot({ path: path.join(dir, name + '.png'), ...opt.clip ? { clip: opt.clip } : {} }); };
  const toastGone = () => page.waitForFunction(() => !document.querySelector('.toast.show, .toast.is-visible, [data-toast].show'), null, { timeout: 6000 }).catch(() => {}).then(() => pause(page, 3300));

  // 1. Kirish sahifasi va Bosh sahifa (birinchi kirishdagi qisqa yo'riqnoma bilan)
  await page.goto(server.url + '/index.html#home', { waitUntil: 'load' });
  await shot('01-landing', { wait: 1200 });
  await page.click('#btn-home-start');
  await page.waitForSelector('#tour[open]', { timeout: 5000 }).catch(() => {});
  await shot('02-tour', { wait: 800 });
  await page.click('#tour-skip').catch(() => {});
  await shot('03-dash', { wait: 600 });

  // 2. Model
  await page.click('[data-home-new]');
  await page.waitForSelector('#model-formula');
  await shot('04-model-empty', { wait: 600 });
  await page.fill('#model-formula', ST.model.formula); await page.press('#model-formula', 'Tab');
  await page.fill('#model-unit', ST.model.unit); await page.press('#model-unit', 'Tab');
  for (const [p, u] of [['m', 'g'], ['V', 'cm³']]) { const f = page.locator(`[data-unit-param="${p}"]`); await f.fill(u); await f.press('Tab'); }
  await page.locator('#tab-model .panel-footer [data-primary]').focus().catch(() => {});
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await shot('05-model');

  // 3. Ma'lumotlar (kuzatuvlar — CASE dan)
  await page.click('[data-flow-next="model"]');
  await page.waitForSelector('#tab-data.active');
  for (let i = 0; i < ST.measurements.m.length; i++) {
    for (const [j, p] of ST.params.entries()) {
      const f = page.locator(`#table-body tr:nth-child(${i + 1}) input`).nth(j);
      await f.fill(String(ST.measurements[p][i]).replace(/^100$/, '100.00')); await f.press('Tab');
    }
  }
  if (ST.settings.paired && !(await page.isChecked('#model-paired'))) await page.check('#model-paired');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('06-data');
  await page.locator('#typea-options').scrollIntoViewIfNeeded();
  await shot('07-data-typea');

  // 4. B tur — har bir manba varaq orqali
  await page.click('[data-flow-next="data"]');
  await page.waitForSelector('#tab-typeb.active');
  for (const [i, b] of ST.typeB.entries()) {
    await page.click('#btn-add-typeb'); await pause(page, 500);
    const nm = page.locator('input[data-field="name"]').last(); await nm.fill(NAMES[lang][i]); await nm.press('Tab');
    await page.locator(`[data-tb-dist="${b.distribution}"]`).last().click(); await pause(page, 200);
    await page.locator('select[data-field="param"]').last().selectOption(b.param); await pause(page, 200);
    const hw = page.locator('input[data-field="halfWidth"]').last(); await hw.fill(String(b.halfWidth)); await hw.press('Tab');
    const un = page.locator('input[data-field="unit"]').last(); await un.fill(b.unit); await un.press('Tab');
    if (b.k != null) { const kk = page.locator('input[data-field="k"]').last(); await kk.fill(String(b.k)); await kk.press('Tab'); }
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    if (i === 0) await shot('08-typeb-normal');
    if (i === 3) await shot('09-typeb-rect');
    if (i === ST.typeB.length - 1) await shot('10-typeb-formula');
    await page.locator('[data-tb-close]').last().click(); await pause(page, 300);
  }
  await shot('11-typeb-table');
  await page.evaluate(() => { const d = document.querySelector('#typeb-settings-wrap'); if (d) d.open = true; });
  await page.locator('#typeb-settings').scrollIntoViewIfNeeded();
  await shot('12-typeb-settings');

  // 5. Natija
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#btn-calc-combined');
  await page.waitForSelector('#results-content [data-hero]');
  const r = await page.evaluate(() => { const c = window.appState.get('combined'); return { y: c.y, uc: c.uc, U: c.U, k: c.k }; });
  for (const k of ['y', 'uc', 'U', 'k']) {
    const exp = CASE.expected[k].value, rel = Math.abs(r[k] - exp) / Math.abs(exp);
    if (!(rel <= 1e-9)) throw new Error(`${lang}: ${k} = ${r[k]} ≠ ${exp} (excel-density)`);
  }
  await toastGone();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('13-results');
  await page.evaluate(() => { const d = document.querySelector('#results-content [data-status-panel]'); if (d) d.scrollIntoView(); });
  const fnd = page.locator('#results-content .findings, #results-content [data-findings]').first();
  if (await fnd.count()) { await fnd.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -120)); }
  await shot('14-results-findings');
  const bud = page.locator('[data-budget-view="table"]').first();
  await bud.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -80));
  await shot('15-results-budget');
  await page.click('[data-budget-view="pareto"]'); await shot('16-results-pareto');
  await page.click('[data-budget-view="table"]');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#btn-results-more'); await shot('17-results-more');
  await page.keyboard.press('Escape');

  // 6. Saqlash
  await page.click('#btn-results-more'); await page.click('[data-saved-act="save"]');
  await page.waitForSelector('#saved-dialog:not([hidden]) #saved-dialog-input');
  await page.fill('#saved-dialog-input', SAVE_TITLE[lang]);
  await shot('18-save-dialog');
  await page.click('#saved-dialog-ok'); await toastGone();

  // 7. Hisobot
  await page.click('[data-flow-next="report"]');
  await page.waitForSelector('#tab-report.active');
  await shot('19-report-draft', { wait: 1200 });
  await page.click('[data-report-requisites-open]');
  for (const [k, v] of Object.entries(REQ[lang])) { const f = page.locator(`[data-req-field="${k}"]`); if (await f.count()) await f.fill(v); }
  await shot('20-requisites');
  await page.click('[data-req-save]'); await toastGone();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('21-report', { wait: 600 });
  // Hisobotning birinchi A4 sahifasi (eni bo'yicha, 1 : 1,414): vaqtincha baland oyna, pastki tugmalar paneli yashiriladi
  await page.setViewportSize({ width: W, height: 2400 });
  await page.evaluate(() => { document.querySelectorAll('#tab-report .panel-footer').forEach(e => { e.style.visibility = 'hidden'; }); const d = document.querySelector('#tab-report .report-doc'); d.scrollIntoView({ block: 'start' }); });
  await pause(page, 600);
  const box = await page.locator('#tab-report .report-doc').first().boundingBox();
  await page.screenshot({ path: path.join(dir, '22-report-page.png'), clip: { x: box.x, y: Math.max(0, box.y), width: box.width, height: Math.round(box.width * 1.414) } });
  await page.evaluate(() => { document.querySelectorAll('#tab-report .panel-footer').forEach(e => { e.style.visibility = ''; }); });
  await page.setViewportSize({ width: W, height: H });

  // 8. Saqlangan hisoblar, Shablonlar, Namunalar
  await page.evaluate(() => window.UCShell.go('saved')); await pause(page, 800);
  await shot('23-saved');
  await page.evaluate(() => window.UCTemplates.openCatalog()); await page.waitForSelector('[data-tpl-use]');
  await shot('24-templates', { wait: 800 });
  await page.evaluate(() => window.UCShell.go('lab-settings')).catch(() => {});

  // 9. Fikr bildirish oynasi
  await page.click('#btn-feedback'); await page.waitForSelector('#feedback[open]');
  await page.fill('#fb-title', FB[lang][0]); await page.fill('#fb-text', FB[lang][1]);
  await shot('25-feedback', { wait: 600 });
  await page.click('#fb-close');

  if (errors.length) throw new Error(lang + ': ' + errors.join('; '));
  await ctx.close();
  console.log(`${lang}: ${fs.readdirSync(dir).length} ta rasm — ${path.relative(REPO, dir)}`);
}

try { for (const l of LANGS) await run(l); } finally { await browser.close(); await server.close(); }
