/* ═══════════════════════════════════════════════════════════════
   TPL/FORMULA.JS — P22-5 (audit UX-12): model formulasining O'QILADIGAN ko'rinishi (faqat ko'rinish).
   Sof funksiya (DOM yo'q — Node'da test qilinadi: tests/templates/formula.test.js). Shablon obyekti o'zgarmaydi.
   Ajratish FAQAT dvigatel tokenizatori orqali (src/engine/parser.js::splitFormula, tokenize): tokenlar turi va tartibi
   dvigateldan olinadi, bu yerda faqat har bir tokenga mos manba matni chiziladi. Tokenizator formulani qabul qilmasa
   yoki tokenlar manba matniga mos kelmasa — xom matn `ctx.esc` orqali qaytariladi (hech narsa o'ylab topilmaydi).
   Manbadagi bo'sh joylar aynan saqlanadi (faqat belgi almashadi); yagona istisno — <sup> ga aylangan daraja oldidagi bo'sh joy.
   Teglar faqat shu funksiya qo'yadigan <sub> va <sup>; har bir matn bo'lagi `ctx.esc` dan o'tadi.
═══════════════════════════════════════════════════════════════ */
import { splitFormula, tokenize, FUNCS, FUNCS2 } from '../../engine/parser.js';

const GREEK = Object.freeze({ alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', phi: 'φ', theta: 'θ', sigma: 'σ', rho: 'ρ', mu: 'μ', nu: 'ν', epsilon: 'ε' });
const DOT = '·', MINUS = '−', ROOT = '√', PI = 'π';

/* Identifikator bo'lagi (tokenizatordagi "so'z" bilan bir xil belgilar to'plami) */
const WORD = /[^\s+\-*/^()=.,;√0-9][^\s+\-*/^()=,;√]*/g;
const WORD_ONLY = /^[^\s+\-*/^()=.,;√0-9][^\s+\-*/^()=,;√]*$/;
const NUMBER = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i;

const greek = (s, esc) => esc(Object.prototype.hasOwnProperty.call(GREEK, s) ? GREEK[s] : s);

/** Identifikator → asos + <sub>indeks</sub>: "_" dan keyingi qism yoki oxiridagi raqamlar; yunoncha nomlar — harf. */
export function identHTML(name, esc) {
  const s = String(name);
  const u = s.indexOf('_');
  if (u > 0 && u < s.length - 1) return greek(s.slice(0, u), esc) + '<sub>' + greek(s.slice(u + 1), esc) + '</sub>';
  const m = s.match(/^(.*?\D)(\d+)$/);
  if (m) return greek(m[1], esc) + '<sub>' + esc(m[2]) + '</sub>';
  return greek(s, esc);
}

/* Tokenizatordagi bilan bir xil, UZUNLIKNI SAQLAYDIGAN me'yorlashtirish ("²" / "³" alohida — bitta belgi ikki token beradi) */
const norm = s => s.replace(/[×·∙⋅]/g, '*').replace(/[÷:]/g, '/').replace(/[−–—]/g, '-').replace(/(\d),(\d)/g, '$1.$2');

/** Manbadagi so'zlar (funksiya va o'zgarmas nomlaridan tashqari) — tokenizatorga o'zgaruvchilar ro'yxati sifatida beriladi:
    shunda har bir identifikator butun holda `var` tokeni bo'ladi (parametr prefiksi bo'yicha bo'linmaydi). */
function wordsOf(src, declared) {
  const out = new Set(declared);
  for (const w of norm(src).replace(/[²³]/g, '^').match(WORD) || []) {
    const lw = w.toLowerCase();
    if (FUNCS[lw] || FUNCS2[lw] || lw === 'pi' || lw === 'e') continue;
    out.add(w);
  }
  return [...out];
}

/** Ifoda (tenglikning o'ng tomoni) → HTML; mos kelmasa — null. */
function exprHTML(expr, params, esc) {
  const tokens = tokenize(expr, params);
  const src = norm(expr);
  const out = [];          // { ws: true, s } | { s }
  const trimWs = () => { while (out.length && out[out.length - 1].ws) out.pop(); };
  let i = 0;
  const space = () => {
    const m = src.slice(i).match(/^\s+/);
    if (!m) return;
    out.push({ ws: true, s: esc(expr.slice(i, i + m[0].length)) });
    i += m[0].length;
  };
  for (let k = 0; k < tokens.length; k++) {
    space();
    const tk = tokens[k], ch = src[i];
    if (ch === undefined) return null;
    if (tk.t === 'op') {
      if (tk.v === '^' && (ch === '²' || ch === '³')) {
        const nx = tokens[k + 1];
        if (!nx || nx.t !== 'num') return null;
        trimWs(); out.push({ s: '<sup>' + (ch === '²' ? '2' : '3') + '</sup>' }); i += 1; k += 1;
        continue;
      }
      if (ch !== tk.v) return null;
      if (tk.v === '^') {
        // ^n: butun son yoki bitta identifikator (undan keyin yana daraja bo'lmasa) → <sup>; murakkab daraja o'zgarmaydi
        const nx = tokens[k + 1], after = tokens[k + 2];
        const rest = src.slice(i + 1), lead = rest.match(/^\s*/)[0].length, body = rest.slice(lead);
        const chained = after && after.t === 'op' && after.v === '^';
        let sup = null, len = 0;
        if (nx && !chained && nx.t === 'var' && body.startsWith(nx.v)) { sup = identHTML(nx.v, esc); len = nx.v.length; }
        else if (nx && !chained && nx.t === 'num') { const m = body.match(/^\d+/), full = body.match(NUMBER); if (m && full && full[0] === m[0]) { sup = esc(m[0]); len = m[0].length; } }
        if (sup !== null) { trimWs(); out.push({ s: '<sup>' + sup + '</sup>' }); i += 1 + lead + len; k += 1; continue; }
        out.push({ s: '^' }); i += 1;
        continue;
      }
      // Egasi qarori (2026-12-01): manbadagi bo'sh joylar AYNAN saqlanadi — faqat belgi almashadi; zich yoki bo'sh joyni
      // dastur o'zi qo'ymaydi (ko'rinish amallar tartibini noto'g'ri ko'rsatmasligi kerak: "V / I·cos(φ)" emas).
      if (tk.v === '*') { out.push({ s: DOT }); i += 1; continue; }
      if (tk.v === '-') { out.push({ s: MINUS }); i += 1; continue; }
      out.push({ s: esc(expr[i]) }); i += 1;          // '+', '/', qavslar — manbadagi belgi
      continue;
    }
    if (tk.t === 'sep') { if (ch !== ';' && ch !== ',') return null; out.push({ s: esc(ch) }); i += 1; continue; }
    if (tk.t === 'func' || tk.t === 'func2') {
      if (ch === ROOT && tk.v === 'sqrt') { out.push({ s: ROOT }); i += 1; continue; }
      const w = expr.slice(i, i + tk.v.length);
      if (w.toLowerCase() !== tk.v) return null;
      out.push({ s: tk.v === 'sqrt' ? ROOT : esc(w) }); i += w.length;
      continue;
    }
    if (tk.t === 'var') {
      if (!src.startsWith(tk.v, i)) return null;
      out.push({ s: identHTML(tk.v, esc) }); i += tk.v.length;
      continue;
    }
    if (tk.t === 'num') {
      const rest = src.slice(i), m = rest.match(NUMBER);
      if (m) { out.push({ s: esc(expr.slice(i, i + m[0].length)) }); i += m[0].length; continue; }
      if (rest.slice(0, 2).toLowerCase() === 'pi') { out.push({ s: PI }); i += 2; continue; }
      if (ch === PI) { out.push({ s: PI }); i += 1; continue; }
      if (ch.toLowerCase() === 'e') { out.push({ s: esc(expr[i]) }); i += 1; continue; }
      return null;
    }
    return null;
  }
  space();
  if (i !== src.length) return null;
  while (out.length && out[out.length - 1].ws) out.pop();
  return out.map(x => x.s).join('');
}

/**
 * "y = ifoda" → o'qiladigan, xavfsiz HTML satr. Faqat ko'rinish: kirish matni va shablon o'zgarmaydi.
 * @param {string} text xom formula (masalan, "σ = F / (pi * d0^2 / 4)")
 * @param {{ esc: (v: any) => string, params?: string[] }} ctx `params` — e'lon qilingan kirish belgilari (ixtiyoriy)
 */
export function formulaHTML(text, ctx) {
  const esc = ctx.esc;
  const raw = String(text === null || text === undefined ? '' : text).trim();
  if (!raw) return '';
  try {
    const { symbol, expr } = splitFormula(raw);
    if (!expr) return esc(raw);
    const body = exprHTML(expr, wordsOf(expr, Array.isArray(ctx.params) ? ctx.params : []), esc);
    if (body === null) return esc(raw);
    if (!symbol) return raw.includes('=') ? esc(raw) : body;
    // "=" atrofidagi bo'sh joylar ham manbadagidek
    const eq = raw.indexOf('='), left = raw.slice(0, eq), right = raw.slice(eq + 1);
    return (WORD_ONLY.test(symbol) ? identHTML(symbol, esc) : esc(symbol)) + esc(left.slice(left.trimEnd().length)) + '=' + esc(right.slice(0, right.length - right.trimStart().length)) + body;
  } catch (_) {
    return esc(raw);
  }
}
