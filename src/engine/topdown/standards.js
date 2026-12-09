/* ═══════════════════════════════════════════════════════════════
   TOPDOWN/STANDARDS.JS — top-down hisobida qo'llaniladigan standart tanlovi (P23).
   `spec.standard` YO'Q bo'lsa (eski saqlangan hisoblar, mavjud test misollari) — avvalgi xatti-harakat
   bit darajasida saqlanadi. Standart matnlari repoda yo'q (litsenziyalangan nusxa egasida) — bu yerda faqat
   shifr, band / formula raqami va son chegaralar.
═══════════════════════════════════════════════════════════════ */
export const STD_ISO_11352 = 'ISO 11352:2025';
export const STD_NORDTEST = 'NT TR 537 ed.4';
export const STD_ISO_21748 = 'ISO 21748:2017';

/** Yondashuv → ruxsat etilgan `standard` qiymatlari. Ro'yxatda yo'q yondashuvda `standard` berilsa — xato. */
export const TOPDOWN_STANDARDS = Object.freeze({
  NORDTEST: Object.freeze([STD_ISO_11352, STD_NORDTEST]),
  REPRODUCIBILITY: Object.freeze([STD_ISO_21748]),
});
/** YANGI hisoblar uchun standart qiymat (faqat UI qo'yadi; dvigatel maydon yo'q bo'lsa hech narsani faraz qilmaydi).
    Egasi tasdiqladi (2026-11-29); 'NT TR 537 ed.4' — tanlov sifatida qoladi. */
export const DEFAULT_TOPDOWN_STANDARD = STD_ISO_11352;

/** Ref: ISO 11352:2025 §8.3.3, Formula (8): u(C_ref,i) = 1,25·s_R,i/√n_p,i (provayder noaniqlik bermagan, konsensus qiymat). */
export const ISO11352_PT_FACTOR = 1.25;
/** Ref: ISO 11352:2025 §8.2 (va Foreword): u(R_w) uchun kamida 20 ta o'lchash (dastlabki bahodan tashqari). */
export const ISO11352_MIN_RW_N = 20;
/** Ref: ISO 11352:2025 §8.3.2: CRM — kamida 6 ta seriya. */
export const ISO11352_MIN_CRM_RUNS = 6;
/** Ref: ISO 11352:2025 §8.3.3: PT — kamida 6 ta namuna. */
export const ISO11352_MIN_PT_SAMPLES = 6;
/** P27c. Ref: ISO 11352:2025 §8.3.4: recovery — kamida 6 ta tajriba (egasi qarori 2026-12-09). */
export const ISO11352_MIN_RECOVERY = 6;

/** P27c. Ref: ISO 11352:2025 §8.2.1: maqsadli (target) nazorat kartasidan s — harakat chegarasi / 3 (o'rtacha karta),
    harakat chegarasi / 3,69 (oraliq karta; Nordtest TR 569); qabul (acceptance) kartasi (ISO 7870-3, faqat harakat
    chegarasi) — to'g'ri burchakli taqsimot, chegara / √3. Bo'luvchilar manbadan — o'zgartirilmaydi. */
export const ISO11352_CHART_DIVISORS = Object.freeze({ mean: 3, range: 3.69, acceptance: Math.sqrt(3) });
export const ISO11352_CHART_TYPES = Object.freeze(Object.keys(ISO11352_CHART_DIVISORS));
