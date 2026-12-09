/* ═══════════════════════════════════════════════════════════════
   MCM-DECISION.JS — LPU (noaniqlikning tarqalish qonuni) natijasini Monte-Karlo usuli (MCM) bilan tekshirish
   MAJBURIYLIGI haqidagi avtomatik qaror qoidasi (P20, audit 21.11.2026 — MET-01).
   Sof modul (DOM / global obyekt / brauzer xotirasi yo'q); HISOBNI O'ZGARTIRMAYDI — faqat result.mcm ni beradi.

   Egasi qarori (2026-11-21, loyiha yo'riqnomasi §3.3 (a)–(d)). Chegaralar (0,50; 6) — LOYIHA QARORI, me'yoriy talab
   emas: JCGM 100 / 101 da bunday aniq sonlar yo'q, faqat LPU shartlari buzilganda MCM ni qo'llash tavsiyasi bor
   (JCGM 101:2008 §5.7, §5.8, §8.1.1). Linter A1 (dispersiya ulushi > 90 %) bu qoidadan mustaqil va o'zgarmagan.
═══════════════════════════════════════════════════════════════ */
import { toNum, isBlank } from './util.js';

/** Chegaralar — yagona joy (loyiha qarori, egasi 2026-11-21). */
export const MCM_THRESHOLDS = Object.freeze({
  ratio: 0.50,     // (b): |c_i|·u(x_i) / u_c  (DISPERSIYA ULUSHI EMAS: 0,50 nisbat = 25 % ulush)
  nuEff: 6,        // (d): ν_eff < 6
});

/** (b) uchun normal bo'lmagan simmetrik taqsimotlar: to'g'ri burchakli, U-simon, trapetsiya (ikkala turi), uchburchak, diskretlik. */
export const MCM_NON_NORMAL = Object.freeze(['rect', 'ushape', 'trap', 'ctrap', 'triang', 'resol']);
/** (c) uchun asimmetrik taqsimotlar. Ref: JCGM 101:2008 §6.4.10 (eksponensial); log-normal — loyiha qo'shimchasi. */
export const MCM_ASYMMETRIC = Object.freeze(['exp', 'lognorm']);

export const MCM_REFS = Object.freeze({
  a: 'JCGM 100:2008 §5.1.2 NOTE; JCGM 101:2008 §5.7, §5.8',
  b: 'JCGM 101:2008 §5.7.2; loyiha qarori (2026-11-21) — chegara 0,50',
  c: 'JCGM 101:2008 §5.7, §5.8; loyiha qarori (2026-11-21)',
  d: 'JCGM 100:2008 G.6.6; loyiha qarori (2026-11-21) — chegara 6',
});

const DEFAULT_NONLIN_THRESHOLD = 0.01;

/**
 * O'lchanuvchi Y ning fizik chegarasi (P24): `settings.physicalBounds: { lower?, upper? }`, Y birligida. Kirish
 * kattaliklarining chegarasi EMAS. Bo'sh / yo'q maydon ≡ chegara yo'q. Matn ham qabul qilinadi ('100,0' — UI dan).
 * Hisobga ta'siri — FAQAT (c) sharti: LPU natijasi va Monte-Karlo namunalari chegaraga QIRQILMAYDI.
 * Ref: JCGM 101:2008 §5.7, §5.8 (asimmetrik natija taqsimoti); tekshiruv (son; lower < upper) — loyiha qoidasi
 * @returns {null | {lower?:number, upper?:number} | {error:'bad_physical_bounds', detail:'lower'|'upper'|'order'}}
 */
export function physicalBoundsOf(settings) {
  const pb = settings && settings.physicalBounds;
  if (pb === undefined || pb === null || pb === '') return null;
  if (typeof pb !== 'object' || Array.isArray(pb)) return { error: 'bad_physical_bounds', detail: 'lower' };
  const out = {};
  for (const side of ['lower', 'upper']) {
    if (isBlank(pb[side])) continue;
    const v = typeof pb[side] === 'number' ? pb[side] : toNum(String(pb[side]).trim());
    if (!isFinite(v)) return { error: 'bad_physical_bounds', detail: side };
    out[side] = v;
  }
  if (out.lower !== undefined && out.upper !== undefined && !(out.lower < out.upper)) return { error: 'bad_physical_bounds', detail: 'order' };
  return out.lower === undefined && out.upper === undefined ? null : out;
}

/**
 * MCM talab qilinadimi? Bitta chiqishli GUM (LPU) natijasi uchun.
 * @param {object} result    evaluate() natijasi (y, uc, U, nuEff, budget, inputs, secondOrder)
 * @param {object} [settings] hisob sozlamalari: nonlinThreshold, physicalBounds: { lower?, upper? }
 * @param {{unevaluated?:string[]}} [opts]  P24: baholab bo'lmaydigan shartlar (hozir faqat 'a' — oshkormas model: natija lokal
 *        chiziqli ekvivalentdan olinadi, 2-tartibli hadlar indeksi yo'q, c = 0 esa tuzilmaviy nol). Bunday shart
 *        TEKSHIRILMAYDI va o'zi "talab qilinadi" degani EMAS (egasi qarori 2026-12-07) — natijada `unevaluated: ['a']`.
 * @returns {{ required: boolean, reasons: Array<{code:'a'|'b'|'c'|'d', value:number|string, threshold:number|string, ref:string, source?:string, param?:string}>, unevaluated?: string[] }}
 */
export function mcmDecision(result, settings, opts) {
  const r = result || {};
  const s = settings || {};
  const skip = (opts && Array.isArray(opts.unevaluated) ? opts.unevaluated : []).filter(c => c === 'a');
  const done = reasons => ({ required: reasons.length > 0, reasons, ...(skip.length ? { unevaluated: skip.slice() } : {}) });
  const reasons = [];
  if (r.error || !isFinite(r.uc)) return done(reasons);

  // (a) Nochiziqlilik: 2-tartibli hadlar indeksi chegaradan katta, yoki biror c_i = 0 (1-tartibli had yo'qoladi).
  // Ref: JCGM 100:2008 §5.1.2 NOTE (yuqori tartibli hadlar); JCGM 101:2008 §5.7 (LPU shartlari), §5.8
  const so = r.secondOrder;
  const nonlinThreshold = so && isFinite(so.threshold) ? so.threshold
    : (isFinite(toNum(s.nonlinThreshold)) ? toNum(s.nonlinThreshold) : DEFAULT_NONLIN_THRESHOLD);
  if (!skip.includes('a') && so && Math.abs(so.index) > nonlinThreshold) {
    reasons.push({ code: 'a', value: so.index, threshold: nonlinThreshold, ref: MCM_REFS.a });
  }
  for (const inp of skip.includes('a') ? [] : r.inputs || []) {
    if (inp.c === 0 && inp.cMethod !== 'none') {
      reasons.push({ code: 'a', value: 'c = 0', threshold: 'c ≠ 0', ref: MCM_REFS.a, param: String(inp.name) });
    }
  }

  // (b) Bitta normal bo'lmagan manba ustun: |c_i|·u(x_i) / u_c > 0,50 (nisbat, dispersiya ulushi emas).
  // Ref: JCGM 101:2008 §5.7 (natija taqsimoti normal / t ga yaqin bo'lishi sharti); chegara — loyiha qarori
  // (c) Asimmetrik kirish taqsimoti. Ref: JCGM 101:2008 §5.7, §5.8; loyiha qarori
  for (const row of r.budget || []) {
    if (row.kind !== 'B' || row.included === false) continue;
    if (MCM_ASYMMETRIC.includes(row.dist)) {
      reasons.push({ code: 'c', value: row.dist, threshold: 'symmetric', ref: MCM_REFS.c, source: String(row.name || ''), param: String(row.param || '') });
      continue;
    }
    if (!MCM_NON_NORMAL.includes(row.dist) || !(r.uc > 0)) continue;
    const ratio = Math.abs(row.c) * row.u / r.uc;
    if (ratio > MCM_THRESHOLDS.ratio) {
      reasons.push({ code: 'b', value: ratio, threshold: MCM_THRESHOLDS.ratio, ref: MCM_REFS.b, source: String(row.name || ''), param: String(row.param || '') });
    }
  }

  // (c) Fizik chegara yaqin: |y − chegara| < U (qamrov intervali chegaradan chiqadi — simmetrik interval ma'nosiz).
  // Ref: JCGM 101:2008 §5.7, §5.8 (asimmetrik natija taqsimoti); loyiha qarori
  // Chegara qiymati physicalBoundsOf() orqali (matn → son; noto'g'ri chegara evaluate() da xato — bu yerda e'tiborsiz).
  const pbRaw = physicalBoundsOf(s);
  const pb = pbRaw && !pbRaw.error ? pbRaw : null;
  if (pb && isFinite(r.y) && isFinite(r.U)) {
    for (const side of ['lower', 'upper']) {
      const bound = pb[side];
      if (!isFinite(bound)) continue;
      const dist = Math.abs(r.y - bound);
      if (dist < r.U) reasons.push({ code: 'c', value: dist, threshold: r.U, ref: MCM_REFS.c, source: side, bound });
    }
  }

  // (d) Erkinlik darajalari kam: ν_eff < 6 (t-taqsimot yaqinlashuvi ishonchsiz). Chegara — loyiha qarori.
  // Ref: JCGM 100:2008 G.6.6 (ν_eff kichik bo'lganda Welch–Satterthwaite yaqinlashuvining cheklovi)
  if (isFinite(r.nuEff) && r.nuEff < MCM_THRESHOLDS.nuEff) {
    reasons.push({ code: 'd', value: r.nuEff, threshold: MCM_THRESHOLDS.nuEff, ref: MCM_REFS.d });
  }

  return done(reasons);
}

/**
 * Vektor natijada (P24) j-chiqish formulasida UMUMAN QATNASHMAGAN kirish uchun '(a) c = 0' sababi olib tashlanadi:
 * bu tuzilmaviy nol (kirish formulada yo'q), 1-tartibli hadning yo'qolishi emas — linterdagi `c_zero` filtri bilan bir xil
 * qoida (multivariate/lpu.js; egasi qarori 2026-12-07). Boshqa sabablar va sonlar o'zgarmaydi.
 * @param {{required:boolean, reasons:object[]}} mcm
 * @param {string[]} used  formulada qatnashgan kirishlar
 */
export function mcmForUsedInputs(mcm, used) {
  if (!mcm || !Array.isArray(mcm.reasons)) return mcm;
  const reasons = mcm.reasons.filter(x => !(x.code === 'a' && x.param && !used.includes(x.param)));
  return reasons.length === mcm.reasons.length ? mcm : { ...mcm, required: reasons.length > 0, reasons };
}

/** Hisoblangan qarordan baholab bo'lmaydigan shartlarni olib tashlash va `unevaluated` bilan belgilash (oshkormas model — 'a'). */
export function mcmUnevaluated(mcm, codes) {
  const reasons = (mcm.reasons || []).filter(x => !codes.includes(x.code));
  return { required: reasons.length > 0, reasons, unevaluated: codes.slice() };
}

/** Natijaning (bitta chiqish yoki vektor) MCM qarorlari ro'yxati: [{ symbol, mcm }] — vektorda har chiqish uchun (results[j].mcm). */
export function mcmList(result) {
  const r = result || {};
  if (r.mode === 'MULTIVARIATE') return (r.results || []).map((x, j) => ({ symbol: (r.symbols || [])[j] || '', mcm: x.mcm || null }));
  return r.mcm ? [{ symbol: r.symbol || '', mcm: r.mcm }] : [];
}
/** MCM talab qilinadimi — vektor natijada BIROR chiqishda talab qilinsa (ko'p o'lchovli MCM barcha chiqishlar uchun bitta). */
export function mcmRequired(result) { return mcmList(result).some(x => x.mcm && x.mcm.required); }
/**
 * ESKIRGAN (P27b, 2.20.0): 2.18.0–2.19.0 da oshkormas model (JCGM 102:2011 §6.3) uchun MCM yo'q edi — bu funksiya `true`,
 * mcmState() esa 'unsupported' qaytarar edi (hisobot "QORALAMA", sabab `mcm_unsupported`). Endi oshkormas modelda ham
 * MCM bajariladi (har sinovda tenglama yechiladi — multivariate/implicit.js::implicitTrial), shuning uchun dasturda
 * "qo'llab-quvvatlanmaydigan" model YO'Q: har doim `false`. Funksiya va 'unsupported' holati nomi moslik uchun qoldirilgan.
 */
export function mcmUnsupported(result) { void result; return false; }

/** MCM tekshiruvi holatlari (hisobot va UI uchun). 'running' — faqat UI holati (bu yerda qaytarilmaydi). */
export const MCM_STATES = Object.freeze(['not_required', 'pending', 'failed', 'not_converged', 'validated', 'rejected', 'performed', 'unsupported']);

/**
 * Talab qilingan MCM tekshiruvining holati.
 *   not_required  — qaror qoidasi MCM ni talab qilmaydi;
 *   pending       — talab qilinadi, lekin MCM natijasi yo'q (bajarilmagan yoki bekor qilingan);
 *   failed        — MCM xato bilan tugadi (masalan mc_nonnormal_correlation) — natija yo'q;
 *   not_converged — bajarildi, lekin talab qilingan sonli toleransga erishilmadi (JCGM 101:2008 §7.9.4, §8.2);
 *   validated / rejected — JCGM 101:2008 §8.1.3 xulosasi (LPU tasdiqlandi / tasdiqlanmadi);
 *   performed     — MCM bajarildi, §8 tekshiruvi so'ralmagan (validation: false);
 *   unsupported   — ESKIRGAN (2.18.0–2.19.0: oshkormas modelda MCM yo'q edi); 2.20.0 dan qaytarilmaydi.
 * Vektor natijada (mode: 'MULTIVARIATE') — biror chiqishda talab qilinsa; mc — ko'p o'lchovli MCM natijasi (JCGM 102:2011 §7–8).
 * @param {object} result  evaluate() natijasi (result.mcm yoki results[j].mcm bilan)
 * @param {object|null} mc monteCarlo() natijasi yoki null
 */
export function mcmState(result, mc) {
  if (!mcmRequired(result)) return 'not_required';
  if (!mc) return 'pending';
  if (mc.error) return 'failed';
  const a = mc.adaptive || {}, v = mc.validation || {};
  // Ref: JCGM 101:2008 §7.9.4 k), §8.2 — linter M4 (mc_not_converged) bilan bir xil shart
  if ((a.enabled && a.reachedMax && !a.converged) || (!a.enabled && v.requested && v.met === false)) return 'not_converged';
  if (mc.validated === true) return 'validated';
  if (mc.validated === false) return 'rejected';
  return 'performed';
}

/** Talab qilingan MCM bajarilmaganmi (hisobot "QORALAMA" bo'ladi, sabab `mcm`)? Oshkormas modelda ham (P27b): MCM xatosi —
 *  jumladan `implicit_mc_nonconvergence` (biror sinovda tenglama yechilmadi) — 'failed', ya'ni bajarilmagan. */
export function mcmMissing(result, mc) {
  const s = mcmState(result, mc);
  return s === 'pending' || s === 'failed';
}
