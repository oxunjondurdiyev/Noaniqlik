/* TESTS/CROSSBROWSER/TYPEB-CASES.JS — P22-4 (audit UX-13): "B tur" qadamining uch holati (haqiqiy brauzer, Playwright sahifasi).
   screens.js (qabul mezonlari) va "oldin / keyin" skrinshotlari bitta yuklovchidan foydalanadi.
     density  — `legacy-density` namunasi (6 manba, birliklar g / cm³);
     multi    — termometr MS-MK-3 (`legacy-thermometer`, 8 manba, ko'p nuqta);
     template — `T-01` shabloni (normal taqsimotli sertifikat manbalari, kRequired; quyidagi qiymatlar FAQAT ekran sinovi
                uchun o'quv namunasi — metrologik test emas, kutilgan natija tekshirilmaydi; results-cases.js bilan bir xil;
                + bitta manbada chekli ν = 12 — u(xᵢ) katagidagi "ν = …" belgisi hover kontrasti tekshiruvida o'lchanishi uchun). */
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
async function toTypeB(page) {
  await primary(page);
  await page.waitForSelector('#tab-typeb.active');
}

export const TYPEB_CASES = [
  { key: 'density', label: 'zichlik namunasi (6 manba)', load: async page => { await useTemplate(page, 'legacy-density'); await toTypeB(page); } },
  { key: 'multi', label: "termometr MS-MK-3 (ko'p nuqta, 8 manba)", load: async page => { await useTemplate(page, 'legacy-thermometer'); await toTypeB(page); } },
  { key: 'template', label: "T-01 shabloni (normal taqsimotli manbalar, o'quv qiymatlari)", load: async page => {
    await useTemplate(page, 'T-01');
    await page.evaluate(() => {
      const st = window.appState.get();
      const half = { F_cert: '150', F_res: '10', d0_cert: '0.004', d0_res: '0.001' };
      window.appState.set({
        n: 3, measurements: { F: ['52010', '52080', '51950'], d0: ['10.002', '10.004', '9.998'] },
        typeB: st.typeB.map(b => ({ ...b, halfWidth: half[b.sourceId] || '', ...(b.kRequired ? { k: '2' } : {}), ...(b.sourceId === 'F_res' ? { nu: '12' } : {}) })),
      });
      window.UCShell.goStep('model'); window.UCShell.goStep('data');
    });
    await toTypeB(page);
  } },
];

/** B tur yorlig'ini scroll = 0 holatiga keltirish (o'lchashdan oldin). */
export async function showTypeB(page) {
  await page.evaluate(() => { window.UCShell.goStep('typeb'); window.scrollTo(0, 0); });
  await page.waitForTimeout(350);
}
