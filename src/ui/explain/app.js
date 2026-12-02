/* ═══════════════════════════════════════════════════════════════
   EXPLAIN/APP.JS — "Tushuntirish" blokining brauzer ko'prigi (P22-7): window.UCExplain.html(result, spec, opts).
   AI ga bog'liq EMAS — AI yoqilmagan holatda ham, barcha rejimlarda ishlaydi; hech narsa saqlamaydi va yubormaydi.
   Ochiq / yopiq holat qayta chizishlar orasida eslab qolinadi (blok kaliti bo'yicha; sahifa yangilansa — yopiq).
═══════════════════════════════════════════════════════════════ */
import { explain } from './model.js';
import { explainHTML } from './view.js';

const open = new Set();
document.addEventListener('toggle', e => {
  const d = e.target;
  if (!d || !d.dataset || d.dataset.explain === undefined) return;
  if (d.open) open.add(d.dataset.explain); else open.delete(d.dataset.explain);
}, true);

window.UCExplain = Object.freeze({
  /** @param {{key?:string, mcmState?:string}} [opts] */
  html(result, spec, opts = {}) {
    const ctx = { t: k => window.i18n.t(k), esc: window.escHtml };
    const key = opts.key || 'gum';
    return explainHTML(explain(result, spec, { lang: window.i18n.lang, t: ctx.t, mcmState: opts.mcmState, decimalSep: window.UCDecimal ? window.UCDecimal.sep() : '.' }), ctx, { key, open: open.has(key) });
  },
});

/* Natija ekrani bu modul yuklanishidan OLDIN chizilgan bo'lsa (klassik skript) — blok bilan qayta chiziladi */
if (window.Results && typeof window.Results.render === 'function' && document.querySelector('#results-content .results-layout') && !document.querySelector('[data-explain]')) window.Results.render();
