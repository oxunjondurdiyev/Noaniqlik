/* ═══════════════════════════════════════════════════════════════
   REPORT/RIBBON.JS — "noaniqlik tasmasi" (P16): natijaning SVG ko'rinishi. Sof modul, DOM siz; skriptsiz SVG satri.
   Gorizontal o'q — y dan og'ish, U birligida. Hammasi HAQIQIY natijadan (dvigatel maydonlari): y, u_c, U, k;
   Monte-Karlo natijasi bo'lsa — uning intervallari (eng qisqa va simmetrik) va o'rtachasi.
   Bu yerda HISOB YO'Q — faqat chizish; yaxlitlash faqat yorliqlarda (./rounding.js, egasi qoidalari).

   Ref: JCGM 100:2008 §6.2.1 — U = k·u_c(y), Y = y ± U; G.1.3 — (Y − y)/u_c(y) ning taqsimoti normal deb olinadi
        (egri chiziq: N(y, u_c²) zichligi, formasi uchun; k dvigateldan olinadi, shu chizmadan EMAS).
        JCGM 101:2008 §7.7 — MCM qamrov intervali [y_low; y_high] (ehtimoliy simmetrik va eng qisqa).
   P16b: MCM natijasida `histogram` bo'lsa (dvigatel opsiyasi, opt-in; JCGM 101:2008 §7.5.2 — gistogramma G_Y ning PDF ga
   yaqinlashuvi) — ±U ramkasi ustida ustunlar: balandlik zichlikka mutanosib (count / (M·width)), N(y, u_c²) egri chizig'i
   bilan BITTA zichlik o'qida (ikkalasidan eng balandi ajratilgan balandlikka teng). Gistogrammasiz natijada (eski
   saqlangan MCM, eski generator) SVG bayt darajasida avvalgidek — faqat intervallar.
   CSP: uslub atributi yo'q — rang va chiziqlar CSS sinflari (src/css/results.css); matn esc() orqali.
═══════════════════════════════════════════════════════════════ */
import { roundResult, roundHalfAway } from './rounding.js';

const f2 = v => (Math.round(v * 100) / 100).toString();

/** Chizma geometriyasi (test uchun ochiq): W × H, ±U ramkasi [X0; X0 + SPAN] */
export const RIBBON = Object.freeze({ W: 720, H: 190, X0: 210, SPAN: 300, TOP: 18, BASE: 118 });

const SQRT_2PI = Math.sqrt(2 * Math.PI);
const validHist = h => !!h && Array.isArray(h.counts) && h.counts.length === h.bins && h.bins > 0 && h.M > 0
  && [h.lo, h.hi, h.width, h.under, h.over].every(Number.isFinite) && h.width > 0;

/** O'q: og'ish U birligida; ±U har doim [X0; X0 + SPAN] da. MCM intervali sig'masa — o'q siqiladi (clip yo'q). */
function axisOf(o, mc) {
  const { y, U } = o;
  const { X0, SPAN } = RIBBON;
  const need = mc ? Math.max(Math.abs(mc.low - y), Math.abs(mc.high - y), Math.abs(mc.symLow - y), Math.abs(mc.symHigh - y)) / U : 0;
  const reach = Math.max(1, need);                     // ±U ramkasidan tashqariga chiqadigan eng katta nuqta
  const half = SPAN / 2, cx = X0 + half;
  const scale = reach > (cx - 12) / half ? (cx - 12) / (half * reach) : 1;   // sig'dirish
  const X = d => cx + (d / U) * half * scale;          // d — y dan og'ish (o'lchov birligida)
  return { half, cx, scale, X };
}
const mcOf = o => (o.mc && [o.mc.low, o.mc.high, o.mc.symLow, o.mc.symHigh].every(Number.isFinite) ? o.mc : null);

/**
 * P16b: gistogramma ustunlarining joylashuvi (faqat chizish; sanoqlar dvigateldan — o.mc.histogram).
 * Tasmaning ko'rinadigan oralig'idan ([8; W − 8]) tashqaridagi kataklar chizilmaydi (chetdagisi kesiladi);
 * `outside` = under + over + ko'rinmay qolgan kataklardagi qiymatlar soni — legenda yorlig'i uchun.
 * @returns {null | {bars:{x:number,w:number,d:number}[], dMax:number, outside:number, M:number, bins:number}}
 */
export function ribbonHistogram(o) {
  const { y, uc, U } = o;
  if (!(U > 0) || !(uc > 0) || !isFinite(y) || !isFinite(U) || !isFinite(uc)) return null;
  const mc = mcOf(o), h = mc && mc.histogram;
  if (!validHist(h)) return null;
  const { X } = axisOf(o, mc);
  const L = 8, R = RIBBON.W - 8;
  const bars = [];
  let outside = h.under + h.over, dMax = 0;
  for (let i = 0; i < h.bins; i++) {
    const c = h.counts[i];
    const x1 = Math.max(L, X(h.lo + i * h.width - y)), x2 = Math.min(R, X(h.lo + (i + 1) * h.width - y));
    if (!(x2 > x1)) { outside += c; continue; }
    if (!(c > 0)) continue;
    const d = c / (h.M * h.width);                     // zichlik: ulush / katak kengligi
    if (d > dMax) dMax = d;
    bars.push({ x: x1, w: x2 - x1, d });
  }
  return { bars, dMax, outside, M: h.M, bins: h.bins };
}

/**
 * @param {object} o
 * @param {number} o.y            baho
 * @param {number} o.uc           yig'indi standart noaniqlik u_c(y)
 * @param {number} o.U            kengaytirilgan noaniqlik
 * @param {boolean|string} [o.roundUp]  yaxlitlash rejimi (natijadagi r.roundUp)
 * @param {{low:number, high:number, symLow:number, symHigh:number, mean:number, interval?:string, histogram?:object}} [o.mc] MCM natijasi
 * @param {(s:string)=>string} o.esc
 * @param {{title:string, lpu:string, mcShortest?:string, mcSymmetric?:string, mcMean?:string, hist?:string}} o.labels  tarjima qilingan
 *        yorliqlar; hist — gistogramma nomi (<title> va aria-label; M chaqiruvchida mahalliylashtirilgan)
 * @returns {string} SVG (U > 0 va u_c > 0 bo'lmasa — bo'sh satr)
 */
export function ribbonSvg(o) {
  const { y, uc, U, esc } = o;
  if (!(U > 0) || !(uc > 0) || !isFinite(y) || !isFinite(U) || !isFinite(uc)) return '';
  const { W, H, X0, SPAN, TOP, BASE } = RIBBON;
  const mc = mcOf(o);
  const { half, cx, scale, X } = axisOf(o, mc);
  const k = U / uc;
  // N(y, u_c²) zichligi (forma): balandlik eng yuqori nuqtaga me'yorlangan
  const top = TOP, base = BASE, hgt = base - top;
  // P16b: gistogramma bo'lsa — egri chiziq va ustunlar bitta zichlik o'qida: o'q maksimumi = max(N cho'qqisi, eng baland ustun)
  const hist = ribbonHistogram(o);
  const peakN = 1 / (uc * SQRT_2PI);
  const dAxis = hist && hist.bars.length ? Math.max(peakN, hist.dMax) : 0;
  const curveScale = dAxis ? peakN / dAxis : 1;        // gistogrammasiz: 1 (avvalgi chizma)
  const edge = Math.max(3.2, (cx - 12) / (half * scale) * k);   // chizma chetigacha, u_c birligida
  const N = 96;
  let d = '';
  for (let i = 0; i <= N; i++) {
    const z = -edge + (2 * edge * i) / N;
    const px = X(z * uc);
    if (px < 0 || px > W) continue;
    d += `${d ? 'L' : 'M'}${f2(px)} ${f2(base - hgt * curveScale * Math.exp(-0.5 * z * z))}`;
  }
  const rr = roundResult(y, U, o.roundUp);
  const nf = o.nf || (s => s);   // P22-6a: yozuvlardagi o'nlik ajratgich (koordinatalar — har doim nuqta)
  const show = v => nf((Object.is(roundHalfAway(v, rr.decimals), -0) ? 0 : roundHalfAway(v, rr.decimals)).toFixed(rr.digits));
  const xl = X(-U), xr = X(U);
  const tick = (x, label, value, anchor) =>
    `<line class="ribbon-tick" x1="${f2(x)}" x2="${f2(x)}" y1="${base}" y2="${base + 6}"/>` +
    `<text class="ribbon-label" x="${f2(x)}" y="${base + 20}" text-anchor="${anchor}">${esc(label)}</text>` +
    `<text class="ribbon-value" x="${f2(x)}" y="${base + 36}" text-anchor="${anchor}">${esc(value)}</text>`;
  const bracket = (lo, hi, yy, cls, label) => {
    const a = X(lo - y), b = X(hi - y);
    return `<g class="${cls}" data-ribbon-interval="${cls.replace('ribbon-', '')}"><path d="M${f2(a)} ${yy - 5}V${yy + 5}M${f2(a)} ${yy}H${f2(b)}M${f2(b)} ${yy - 5}V${yy + 5}"/>` +
      `<text class="ribbon-note" x="${f2(Math.max(a, b) + 8)}" y="${yy + 4}">${esc(label)}</text></g>`;
  };
  const mcPart = mc
    ? bracket(mc.low, mc.high, base + 52, 'ribbon-mc-shortest', `${o.labels.mcShortest || ''} [${show(mc.low)}; ${show(mc.high)}]`) +
      bracket(mc.symLow, mc.symHigh, base + 66, 'ribbon-mc-symmetric', `${o.labels.mcSymmetric || ''} [${show(mc.symLow)}; ${show(mc.symHigh)}]`) +
      (Number.isFinite(mc.mean) ? `<path class="ribbon-mc-mean" data-ribbon-mc-mean="1" d="M${f2(X(mc.mean - y))} ${top}V${base}"/>` : '')
    : '';
  // P16b: ustunlar (≤ bins ta <rect>) va ularning ustki chegarasi (bitta <path> — kontrastli chiziq); uslub — faqat sinflar
  let histPart = '';
  if (dAxis) {
    let rects = '', line = '', prevEnd = null;
    for (const b of hist.bars) {
      const bh = hgt * b.d / dAxis, by = base - bh;
      rects += `<rect x="${f2(b.x)}" y="${f2(by)}" width="${f2(b.w)}" height="${f2(bh)}"/>`;
      line += (prevEnd !== null && Math.abs(prevEnd - b.x) < 0.02 ? `V${f2(by)}` : `${prevEnd !== null ? `V${base}` : ''}M${f2(b.x)} ${base}V${f2(by)}`) + `H${f2(b.x + b.w)}`;
      prevEnd = b.x + b.w;
    }
    line += `V${base}`;
    histPart = `<g class="ribbon-mc-hist" data-ribbon-hist="${hist.bars.length}" data-ribbon-hist-outside="${hist.outside}"><title>${esc(o.labels.hist || '')}</title>${rects}<path class="ribbon-mc-hist-line" d="${line}"/></g>`;
  }
  const aria = dAxis && o.labels.hist ? `${o.labels.title}. ${o.labels.hist}` : o.labels.title;
  const height = mc ? H : base + 44;
  return `<svg class="ribbon" viewBox="0 0 ${W} ${height}" role="img" aria-label="${esc(aria)}" data-ribbon="1" data-ribbon-k="${esc(String(k))}">
    <rect class="ribbon-band" x="${f2(xl)}" y="${top - 6}" width="${f2(xr - xl)}" height="${base - top + 6}" rx="6"/>${histPart}
    <path class="ribbon-curve" d="${d}"/>
    <g class="ribbon-scan-box" transform="translate(${f2(xl)} 0) scale(${f2((xr - xl) / 100)} 1)"><path class="ribbon-scan" d="M0 ${top - 6}V${base}"/></g>
    <line class="ribbon-axis" x1="8" x2="${W - 8}" y1="${base}" y2="${base}"/>
    <line class="ribbon-center" x1="${f2(cx)}" x2="${f2(cx)}" y1="${top - 6}" y2="${base}"/>
    ${tick(xl, 'y − U', show(y - U), 'middle')}${tick(cx, 'y', show(y), 'middle')}${tick(xr, 'y + U', show(y + U), 'middle')}
    <text class="ribbon-note ribbon-lpu" x="${f2(xr + 8)}" y="${top + 8}">${esc(o.labels.lpu)}</text>
    ${mcPart}
  </svg>`;
}
