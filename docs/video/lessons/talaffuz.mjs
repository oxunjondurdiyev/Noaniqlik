/* DOCS/VIDEO/LESSONS/TALAFFUZ.MJS — ovoz (TTS) uchun matnni o'qilishiga moslash.
   Faqat ovozga beriladi; subtitr asl yozuvda qoladi (make.mjs: sub = asl say).
   Qoidalar egasi bilan kelishilgan (2026-12-10): GUM — "Gam"; ISO/IEC 17025 — "Iso Iek o'n yetti nol yigirma besh".
   Tartib muhim: uzunroq ibora oldin.                                                                     */
const UZ = [
  [/ISO\/IEC 17025(:2017)?/g, 'Iso Iek oʻn yetti nol yigirma besh'],
  [/\bGUM\b/g, 'Gam'],
  [/UncertaintyCalc/g, 'Anserteynti Kalk'],
  // oʻ, gʻ — o'zbek lotin yozuvidagi to'g'ri belgi (U+02BB); qolgan apostrof — tutuq belgisi (U+02BC).
  [/([OoGg])['’‘`]/g, '$1ʻ'],
  [/['’]/g, 'ʼ'],
];
const RU = [
  [/\bGUM\b/g, 'ГУМ'],
];
const RULES = { uz: UZ, ru: RU };

export function talaffuz(text, lang) {
  return (RULES[lang] || []).reduce((s, [re, to]) => s.replace(re, to), text);
}
