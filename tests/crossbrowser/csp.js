/* TESTS/CROSSBROWSER/CSP.JS — XAV-01: haqiqiy brauzerda CSP buzilishlarini yig'ish (test:screens, test:site uchun YAGONA joy).
   Sahifa yuklanishidan OLDIN ulanadigan skript (`addInitScript`) `securitypolicyviolation` hodisasini tinglaydi va har bir
   buzilishni Node tomoniga uzatadi (`exposeFunction` — sahifa almashganda ham yo'qolmaydi). Playwright init-skriptlari sahifa
   CSP siga bo'ysunmaydi, shuning uchun tinglovchi `script-src 'self'` da ham ishlaydi.
   Qoida: HAR QANDAY direktiva bo'yicha buzilish — test xatosi; `style-src` (jumladan `style-src-attr` / `style-src-elem`)
   bo'yicha ro'yxat har bir ekran ko'rinishidan keyin bo'sh bo'lishi shart (sahifalar CSP si — `style-src 'self'`).
   IKKI ma'lum istisno (ro'yxat KENGAYTIRILMAYDI — yangi istisno egasiga yoziladi):
   1) WebKit + Firebase Auth (P22-6b, 2026-12-03; docs/RISKS.md R-32): vendor kodi `https://apis.google.com/js/api.js` ni
      yuklamoqchi bo'ladi, sahifa CSP si (`script-src 'self'`) buni ATAYLAB rad etadi.
   2) WebKit + Playwright skrinshoti (egasi qarori 2026-12-07; docs/RISKS.md R-29 #3): Playwright 1.63.0
      (`screenshotter.ts::inPagePrepareForScreenshots`) `syncAnimations` bo'lsa `document.head` ga `<style>body {}</style>`
      qo'shib, darhol olib tashlaydi; `shouldToggleStyleSheetToSyncAnimations()` faqat WebKit sahifasida (`wkPage`) true,
      Chromium / Firefox da false. Sayt kodi emas — test asbobining o'zi. Istisno ATAYLAB tor:
        • faqat WebKit; • faqat `page.screenshot()` / `locator.screenshot()` chaqiruvi DAVOMIDA ("skrinshot oynasi" —
        oynadan OLDIN check() chaqiriladi, ilovaning o'z buzilishlari odatdagidek xato); • faqat `style-src-elem`,
        blocked bo'sh / 'inline', sourceFile bo'sh. Shu oynadagi boshqa har qanday buzilish — xato. Konsol xabari
        ("Refused to apply a stylesheet …") ham faqat shu oyna ichida va faqat WebKit da ma'lum (`onConsole`).
      Salbiy nazorat — tests/crossbrowser/csp-selftest.js (`--only=csp-selftest`, CI da uch brauzerda): oynadan
      TASHQARIDA qo'shilgan <style> xato sifatida ushlanishi shart; ushlanmasa — istisno juda keng.
   CSP o'zgarmaydi; xabarlar yashirilmaydi — test oxirida "ma'lum" deb chiqariladi. */
import path from 'node:path';

/** Konsoldagi ma'lum xabar (WebKit + Firebase Auth) — onboarding-cases.js va boshqa barcha joylar shu yerdan oladi. */
export const KNOWN_CONSOLE = /Refused to load https:\/\/apis\.google\.com\/js\/api\.js\S* because it does not appear in the script-src directive/;
/** O'sha holatning `securitypolicyviolation` ko'rinishi. */
const isKnownViolation = v => /^script-src/.test(v.directive) && /^https:\/\/apis\.google\.com(\/|$)/.test(v.blocked);

/** 2-istisno: Playwright (WebKit) skrinshotdan oldin qo'shadigan <style> ning konsol xabari — faqat skrinshot oynasida ma'lum. */
export const SHOT_CONSOLE = /Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline'/;
const isShotStyle = v => v.directive === 'style-src-elem' && (v.blocked === '' || v.blocked === 'inline') && !v.source;
/** 2-istisno sharti (sof — o'z-o'zini tekshirish ham shundan foydalanadi): WebKit + skrinshot oynasi + aynan shu ko'rinish. */
export const allowedInShot = (v, name) => name === 'webkit' && v.inShot === true && isShotStyle(v);

const known = new Set();
const knownShot = new Set();
/** Ma'lum istisno qaysi brauzerlarda uchragani (hisobot oxirida chiqarish uchun). */
export const knownCspBrowsers = () => [...known];
export const knownShotBrowsers = () => [...knownShot];
export const noteKnown = name => known.add(name);
/** Test oxiridagi "ma'lum (muammo emas)" qatorlari — screens.js va site.js uchun yagona joy. */
export function knownLines() {
  const out = [];
  if (known.size) out.push(`  ma'lum (muammo emas): ${[...known].join(', ')} — Firebase Auth apis.google.com skriptini so'radi, CSP rad etdi (docs/RISKS.md R-32, P22-6b)`);
  if (knownShot.size) out.push(`  ma'lum (muammo emas): ${[...knownShot].join(', ')} — Playwright skrinshotdan oldin <style> qo'shadi (inPagePrepareForScreenshots; docs/RISKS.md R-29 #3)`);
  return out;
}

/* Sahifa ichida (init-skript): har bir hujjatda bir marta ulanadi */
function listenInPage() {
  if (window.__ucCspOn) return;
  window.__ucCspOn = true;
  document.addEventListener('securitypolicyviolation', e => {
    const v = { directive: e.effectiveDirective || e.violatedDirective || '', blocked: e.blockedURI || '', sample: (e.sample || '').slice(0, 120), source: e.sourceFile || '', line: e.lineNumber || 0, page: location.pathname + location.hash };
    try { window.__ucCspReport(v); } catch (_) { (window.__ucCspQueue = window.__ucCspQueue || []).push(v); }
  });
}

const fmt = v => `${v.directive} ← ${v.blocked || 'inline'}${v.sample ? ` «${v.sample}»` : ''} (${v.page}${v.source ? `; ${v.source.replace(/^https?:\/\/[^/]+/, '')}:${v.line}` : ''})`;

/** CSP kuzatuvchisini kontekstga (yoki bitta sahifaga) ulash. `target` — BrowserContext yoki Page; sahifa ochilishidan OLDIN chaqiriladi.
    Qaytaradi: { all, check(label, page?), watch(page), inShot(), onConsole(page, errors, opts?) } —
      check(label)  — oxirgi tekshiruvdan beri yig'ilgan buzilishlarni `problems` ga yozadi (ma'lum istisnolar bundan mustasno);
      watch(page)   — `page.screenshot()` va `page.locator(…).screenshot()` ni o'raydi: skrinshotdan OLDIN check() (ilovaning
                      o'z buzilishlari), keyin "skrinshot oynasi" ochiladi, skrinshot, oyna yopiladi va yana check();
      inShot()      — skrinshot oynasi hozir ochiqmi;
      onConsole     — konsol xatolari tinglovchisi (barcha *-cases.js va screens.js uchun YAGONA joy): `build.json` xabari
                      (opts.skipBuildJson, standart true) va ikki ma'lum istisno `errors` ga yozilmaydi. */
export async function watchCsp(target, { name, problems, where = '' }) {
  const all = [];
  let seen = 0;
  let shotOpen = false;
  await target.exposeFunction('__ucCspReport', v => { v.inShot = shotOpen; all.push(v); });
  await target.addInitScript(listenInPage);
  const drain = async page => {
    if (!page || page.isClosed()) return;
    // navbatdagi xabarlar (exposeFunction chaqiruvlari) yetib kelishi uchun bitta bo'sh aylanish
    try { await page.evaluate(() => new Promise(r => setTimeout(r, 0))); } catch (_) { /* sahifa yopilgan / almashayotgan */ }
  };
  const check = async (label, page) => {
    await drain(page);
    const fresh = all.slice(seen);
    seen = all.length;
    const bad = [];
    for (const v of fresh) { if (isKnownViolation(v)) known.add(name); else if (allowedInShot(v, name)) knownShot.add(name); else bad.push(v); }
    if (!bad.length) return 0;
    const style = bad.filter(v => /^style-src/.test(v.directive));
    const other = bad.filter(v => !/^style-src/.test(v.directive));
    const head = `${name}${where ? ' ' + where : ''} ${label}`;
    if (style.length) problems.push(`${head}: CSP style-src buzilishi × ${style.length}: ${[...new Set(style.map(fmt))].slice(0, 4).join(' | ')}`);
    if (other.length) problems.push(`${head}: CSP buzilishi × ${other.length}: ${[...new Set(other.map(fmt))].slice(0, 4).join(' | ')}`);
    return bad.length;
  };
  const windowed = async (page, label, fn) => {
    await check(label + ' (skrinshotdan oldin)', page);       // ilovaning o'z buzilishlari — oynaga kirmaydi
    shotOpen = true;
    try { return await fn(); }
    finally { await drain(page); shotOpen = false; await check(label, page); }
  };
  const labelOf = opts => (opts && opts.path ? path.basename(opts.path, '.png') : 'skrinshot');
  const watch = page => {
    const shot = page.screenshot.bind(page);
    page.screenshot = opts => windowed(page, labelOf(opts), () => shot(opts));
    const locator = page.locator.bind(page);
    page.locator = (...args) => {
      const l = locator(...args);
      const lshot = l.screenshot.bind(l);
      l.screenshot = opts => windowed(page, labelOf(opts), () => lshot(opts));
      return l;
    };
    return page;
  };
  const onConsole = (page, errors, { skipBuildJson = true } = {}) => {
    page.on('console', m => {
      if (m.type() !== 'error') return;
      const text = m.text();
      if (skipBuildJson && /build\.json/.test(text + ' ' + (m.location().url || ''))) return;
      if (KNOWN_CONSOLE.test(text)) { known.add(name); return; }
      if (name === 'webkit' && shotOpen && SHOT_CONSOLE.test(text)) { knownShot.add(name); return; }
      errors.push('console: ' + text);
    });
  };
  return { all, check, watch, inShot: () => shotOpen, onConsole };
}
