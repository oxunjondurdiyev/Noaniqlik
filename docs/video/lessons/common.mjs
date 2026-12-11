/* Darslar uchun umumiy tez tayyorlash: oldingi darslarda ko'rsatilgan qadamlar kursor animatsiyasisiz bajariladi,
   shunda har dars o'z mavzusidan boshlanadi. Kirishlar — tests/cases/excel/excel-density.json (h.state);
   manba nomlari — metodichka (docs/metodika/tools/screens.mjs) bilan bir xil. */

export const NAMES = {
  uz: ['Tarozi kalibrlovi (U, k = 2)', 'Tarozi diskretligi d', 'Nochiziqlilik / ekssentriklik', 'Idish toleransi', "Shkaladan o'qish d", "Harorat ta'siri V̄·γ·ΔT"],
  ru: ['Калибровка весов (U, k = 2)', 'Дискретность весов d', 'Нелинейность / эксцентриситет', 'Допуск мерной посуды', 'Отсчёт по шкале d', 'Влияние температуры V̄·γ·ΔT'],
};
export const SAVE_TITLE = { uz: 'Zichlik — namuna', ru: 'Плотность — пример' };
// Rekvizitlar — namunaviy matn, shaxs ismi yo'q ("Tasdiqladi" — lavozim)
export const REQ = {
  uz: { labName: 'Namunaviy kalibrlash laboratoriyasi', labAddress: 'Toshkent sh., namunaviy manzil', reportNo: 'N-001/2026', issueDate: '2026-12-10',
    customer: 'Namunaviy buyurtmachi', item: 'Suyuqlik namunasi (zichlik)', method: 'Laboratoriya metodikasi (namuna)', activityDate: '2026-12-10',
    authorizedBy: 'Laboratoriya rahbari', itemId: 'NM-01', place: 'Laboratoriya xonasi', conditions: '(20 ± 2) °C', traceability: "Tarozi va o'lchov idishi sertifikatlari" },
  ru: { labName: 'Образцовая калибровочная лаборатория', labAddress: 'г. Ташкент, образцовый адрес', reportNo: 'N-001/2026', issueDate: '2026-12-10',
    customer: 'Образцовый заказчик', item: 'Проба жидкости (плотность)', method: 'Методика лаборатории (образец)', activityDate: '2026-12-10',
    authorizedBy: 'Руководитель лаборатории', itemId: 'NM-01', place: 'Помещение лаборатории', conditions: '(20 ± 2) °C', traceability: 'Сертификаты весов и мерной посуды' },
};

const blur = p => p.evaluate(() => document.activeElement && document.activeElement.blur());
const cell = (p, i, j) => p.locator(`#table-body tr:nth-child(${i + 1}) input`).nth(j);
export const obs = (st, p, i) => String(st.measurements[p][i]).replace(/^100$/, '100.00');

/** Bosh sahifa (yo'riqnoma ko'rilgan deb belgilanadi). */
export async function toDash(h) {
  await h.open('#home');
  await h.page.evaluate(() => localStorage.setItem('uc_tour_v1', 'done'));
  await h.page.click('#btn-home-start');
  await h.page.waitForSelector('[data-home-new]');
  await h.wait(400);
}

/** 1-dars natijasi: model, natija va kirish birliklari. */
export async function prepModel(h) {
  const p = h.page, st = h.state;
  await toDash(h);
  await p.click('[data-home-new]');
  await p.waitForSelector('#model-formula');
  await p.fill('#model-formula', st.model.formula); await p.press('#model-formula', 'Tab');
  await p.fill('#model-unit', st.model.unit); await p.press('#model-unit', 'Tab');
  for (const [k, u] of [['m', 'g'], ['V', 'cm³']]) { const f = p.locator(`[data-unit-param="${k}"]`); await f.fill(u); await f.press('Tab'); }
  await blur(p);
}

/** Bitta kuzatuv qatori (i — 0 dan). */
export async function fillRow(h, i) {
  const p = h.page, st = h.state;
  for (const [j, k] of st.params.entries()) { const f = cell(p, i, j); await f.fill(obs(st, k, i)); await f.press('Tab'); }
}

/** 2-dars natijasi: kuzatuvlar jadvali. */
export async function prepData(h) {
  const p = h.page, st = h.state;
  await prepModel(h);
  await p.click('[data-flow-next="model"]');
  await p.waitForSelector('#tab-data.active');
  for (let i = 0; i < st.measurements[st.params[0]].length; i++) await fillRow(h, i);
  if (st.settings.paired && !(await p.isChecked('#model-paired'))) await p.check('#model-paired');
  await blur(p);
  await p.evaluate(() => window.scrollTo(0, 0));
}

/** Bitta B tur manbasi varaq orqali (varaq oxirida ochiq qoladi, close: true — yopiladi). */
export async function addSource(h, i, { close = true } = {}) {
  const p = h.page, b = h.state.typeB[i];
  await p.click('#btn-add-typeb'); await h.wait(350);
  const nm = p.locator('input[data-field="name"]').last(); await nm.fill(NAMES[h.lang][i]); await nm.press('Tab');
  await p.locator(`[data-tb-dist="${b.distribution}"]`).last().click(); await h.wait(150);
  await p.locator('select[data-field="param"]').last().selectOption(b.param); await h.wait(150);
  const hw = p.locator('input[data-field="halfWidth"]').last(); await hw.fill(String(b.halfWidth)); await hw.press('Tab');
  const un = p.locator('input[data-field="unit"]').last(); await un.fill(b.unit); await un.press('Tab');
  if (b.k != null) { const kk = p.locator('input[data-field="k"]').last(); await kk.fill(String(b.k)); await kk.press('Tab'); }
  await blur(p);
  if (close) { await p.locator('[data-tb-close]').last().click(); await h.wait(250); }
}

/** 3-dars natijasi: barcha B tur manbalari. */
export async function prepTypeB(h) {
  const p = h.page;
  await prepData(h);
  await p.click('[data-flow-next="data"]');
  await p.waitForSelector('#tab-typeb.active');
  for (let i = 0; i < h.state.typeB.length; i++) await addSource(h, i);
  await p.evaluate(() => window.scrollTo(0, 0));
}

/** 4-dars boshlanishi: natija hisoblangan. */
export async function prepResults(h) {
  const p = h.page;
  await prepTypeB(h);
  await p.click('#btn-calc-combined');
  await p.waitForSelector('#results-content [data-hero]');
  await h.wait(3500); // bildirishnoma yo'qoladi
  await p.evaluate(() => window.scrollTo(0, 0));
}

/** 5-dars natijasi: hisob saqlangan. */
export async function prepSaved(h) {
  const p = h.page;
  await prepResults(h);
  await p.click('#btn-results-more'); await p.click('[data-saved-act="save"]');
  await p.waitForSelector('#saved-dialog:not([hidden]) #saved-dialog-input');
  await p.fill('#saved-dialog-input', SAVE_TITLE[h.lang]);
  await p.click('#saved-dialog-ok');
  await h.wait(3500);
}

/** Yozuv sahifasida oldingi holatga qaytish (sarlavha kartasi qadamida chaqiriladi). Tayyorlash (lesson.prep)
    alohida sahifada bajarilgan, holat brauzer xotirasida. Sahifa ochilayotganda ekranda o'sha karta turadi
    (ustki iframe) — yuklanish va qadamga o'tish ko'rinmaydi; karta keyingi qadamda uncover() bilan olinadi.
    step — qadam kaliti; 'results' da natija qayta hisoblanadi (natija ekrani faqat hisobdan keyin chiziladi). */
const covered = new WeakSet();
export async function resume(h, step) {
  const p = h.page;
  if (!covered.has(p.context())) {
    covered.add(p.context());
    await p.context().addInitScript(() => {
      try {
        const q = sessionStorage.getItem('vd_cover');
        if (!q || !location.pathname.endsWith('/index.html')) return;
        const f = document.createElement('iframe');
        f.id = 'vd-cover'; f.src = '/docs/video/tools/card.html?' + q;
        f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:2147483646;background:#1e2235;pointer-events:none';
        const put = () => { if (document.documentElement && !f.isConnected) document.documentElement.appendChild(f); return f.isConnected; };
        if (!put()) { const mo = new MutationObserver(() => { if (put()) mo.disconnect(); }); mo.observe(document, { childList: true, subtree: true }); }
      } catch (_) { /* */ }
    });
  }
  await p.evaluate(() => sessionStorage.setItem('vd_cover', location.search.slice(1)));
  await p.goto(p.url().replace(/\/docs\/video\/tools\/card\.html.*$/, '/index.html#app'), { waitUntil: 'load' });
  await h.wait(1200);
  if (step === 'saved' || step === 'templates') await p.evaluate(s => window.UCShell.go(s), step);
  else {
    await p.evaluate(s => window.UCShell.goStep(s === 'results' ? 'typeb' : s), step);
    if (step === 'results') { await p.click('#btn-calc-combined', { force: true }); await p.waitForSelector('#results-content [data-hero]'); }
  }
  await p.evaluate(() => window.scrollTo(0, 0));
  await h.wait(600);
}
export async function uncover(h) {
  await h.page.evaluate(() => { sessionStorage.removeItem('vd_cover'); const f = document.getElementById('vd-cover'); if (f) f.remove(); });
  await h.wait(300);
}
