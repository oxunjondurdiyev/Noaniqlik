/* TESTS/CROSSBROWSER/RESULTS-CASES.JS — P22-3: "Natija" ekranining uch holati (haqiqiy brauzer, Playwright sahifasi).
   screens.js (qabul mezonlari) va "oldin / keyin" skrinshotlari bitta yuklovchidan foydalanadi.
     single   — bitta nuqtali GUM: `legacy-density` namunasi;
     multi    — ko'p nuqtali: termometr MS-MK-3 (`legacy-thermometer`, 5 nuqta);
     template — `T-01` shabloni (1-to'lqin shablonida raqam yo'q — quyidagi qiymatlar FAQAT ekran sinovi uchun
                o'quv namunasi: metrologik test emas, kutilgan natija tekshirilmaydi). */
async function useTemplate(page, id) {
  await page.evaluate(() => window.UCTemplates.openCatalog());
  await page.waitForSelector(`[data-tpl-use^="${id}@"]`);
  await page.click(`[data-tpl-use^="${id}@"]`);
  await page.waitForSelector('#tab-data.active');
}
/** Joriy qadamning yagona asosiy tugmasi (telefonda — suzuvchi tugma). */
async function primary(page) {
  const btn = page.locator('.tab-panel.active .panel-footer [data-primary]');
  if (await btn.isVisible()) await btn.click(); else await page.click('#fab-primary');
}
async function toResults(page) {
  await primary(page);
  await page.waitForSelector('#tab-typeb.active');
  await primary(page);
  await page.waitForSelector('#tab-results.active');
  await page.waitForSelector('#results-content [data-hero]');
}

export const RESULT_CASES = [
  { key: 'single', label: 'bitta nuqtali GUM (zichlik namunasi)', load: async page => { await useTemplate(page, 'legacy-density'); await toResults(page); } },
  { key: 'multi', label: "ko'p nuqtali (termometr MS-MK-3, 5 nuqta)", points: 5, load: async page => { await useTemplate(page, 'legacy-thermometer'); await toResults(page); } },
  { key: 'template', label: 'shablondan (T-01, o\'quv qiymatlari)', load: async page => {
    await useTemplate(page, 'T-01');
    await page.evaluate(() => {
      const st = window.appState.get();
      const half = { F_cert: '150', F_res: '10', d0_cert: '0.004', d0_res: '0.001' };
      window.appState.set({
        n: 3, measurements: { F: ['52010', '52080', '51950'], d0: ['10.002', '10.004', '9.998'] },
        typeB: st.typeB.map(b => ({ ...b, halfWidth: half[b.sourceId] || '', ...(b.kRequired ? { k: '2' } : {}) })),
      });
      window.UCShell.goStep('model'); window.UCShell.goStep('data');
    });
    await toResults(page);
  } },
];

/** Natija yorlig'ini scroll = 0 holatiga keltirish (o'lchashdan oldin). */
export async function showResults(page) {
  await page.evaluate(() => { window.UCShell.goStep('results'); window.scrollTo(0, 0); });
  await page.waitForTimeout(350);
}
