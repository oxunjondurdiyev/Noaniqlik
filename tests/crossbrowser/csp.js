/* TESTS/CROSSBROWSER/CSP.JS — XAV-01: haqiqiy brauzerda CSP buzilishlarini yig'ish (test:screens, test:site uchun YAGONA joy).
   Sahifa yuklanishidan OLDIN ulanadigan skript (`addInitScript`) `securitypolicyviolation` hodisasini tinglaydi va har bir
   buzilishni Node tomoniga uzatadi (`exposeFunction` — sahifa almashganda ham yo'qolmaydi). Playwright init-skriptlari sahifa
   CSP siga bo'ysunmaydi, shuning uchun tinglovchi `script-src 'self'` da ham ishlaydi.
   Qoida: HAR QANDAY direktiva bo'yicha buzilish — test xatosi; `style-src` (jumladan `style-src-attr` / `style-src-elem`)
   bo'yicha ro'yxat har bir ekran ko'rinishidan keyin bo'sh bo'lishi shart (sahifalar CSP si — `style-src 'self'`).
   YAGONA ma'lum istisno (ro'yxat KENGAYTIRILMAYDI — yangi istisno egasiga yoziladi): WebKit da Firebase Auth (vendor)
   `https://apis.google.com/js/api.js` ni yuklamoqchi bo'ladi, sahifa CSP si (`script-src 'self'`) buni ATAYLAB rad etadi
   (docs/RISKS.md R-32, P22-6b). CSP o'zgarmaydi; xabar yashirilmaydi — test oxirida "ma'lum" deb chiqariladi. */
import path from 'node:path';

/** Konsoldagi ma'lum xabar (WebKit + Firebase Auth) — onboarding-cases.js va boshqa barcha joylar shu yerdan oladi. */
export const KNOWN_CONSOLE = /Refused to load https:\/\/apis\.google\.com\/js\/api\.js\S* because it does not appear in the script-src directive/;
/** O'sha holatning `securitypolicyviolation` ko'rinishi. */
const isKnownViolation = v => /^script-src/.test(v.directive) && /^https:\/\/apis\.google\.com(\/|$)/.test(v.blocked);

const known = new Set();
/** Ma'lum istisno qaysi brauzerlarda uchragani (hisobot oxirida chiqarish uchun). */
export const knownCspBrowsers = () => [...known];
export const noteKnown = name => known.add(name);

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
    Qaytaradi: { all, check(label, page?), watch(page) } —
      check(label)  — oxirgi tekshiruvdan beri yig'ilgan buzilishlarni `problems` ga yozadi (ma'lum istisno bundan mustasno);
      watch(page)   — `page.screenshot()` ni o'raydi: HAR BIR ekran ko'rinishidan (skrinshotdan) keyin check() o'zi chaqiriladi. */
export async function watchCsp(target, { name, problems, where = '' }) {
  const all = [];
  let seen = 0;
  await target.exposeFunction('__ucCspReport', v => { all.push(v); });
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
    for (const v of fresh) { if (isKnownViolation(v)) known.add(name); else bad.push(v); }
    if (!bad.length) return 0;
    const style = bad.filter(v => /^style-src/.test(v.directive));
    const other = bad.filter(v => !/^style-src/.test(v.directive));
    const head = `${name}${where ? ' ' + where : ''} ${label}`;
    if (style.length) problems.push(`${head}: CSP style-src buzilishi × ${style.length}: ${[...new Set(style.map(fmt))].slice(0, 4).join(' | ')}`);
    if (other.length) problems.push(`${head}: CSP buzilishi × ${other.length}: ${[...new Set(other.map(fmt))].slice(0, 4).join(' | ')}`);
    return bad.length;
  };
  const watch = page => {
    const shot = page.screenshot.bind(page);
    page.screenshot = async opts => { const r = await shot(opts); await check(opts && opts.path ? path.basename(opts.path, '.png') : 'skrinshot', page); return r; };
    return page;
  };
  return { all, check, watch };
}
