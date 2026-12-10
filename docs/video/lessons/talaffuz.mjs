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
// ru: lotin qisqartma va o'zgaruvchilar ruscha o'qilishida (2026-12-10; uz qoidasi bilan bir xil yondashuv).
const RU = [
  [/ISO\/IEC 17025(:2017)?/g, 'ИСО МЭК семнадцать ноль двадцать пять'],
  [/\bGUM\b/g, 'ГУМ'],
  [/UncertaintyCalc/g, 'Ансёртенти Калк'],
  [/SHA-256/g, 'ша двести пятьдесят шесть'],
  [/Ctrl\+P/g, 'контрол пэ'], [/Ctrl\+V/g, 'контрол вэ'],
  [/\bA4\b/g, 'А четыре'], [/\bu_A\b/g, 'у А'],
  [/\bLPU\b/g, 'эл пэ у'], [/\bQUAM\b/g, 'КВАМ'], [/\bMPE\b/g, 'эм пэ е'], [/\bQR\b/g, 'кью ар'],
  [/\bPDF\b/g, 'пэ дэ эф'], [/\bJSON\b/g, 'джейсон'], [/\b(CSV|csv)\b/g, 'си эс ви'], [/\bxlsx\b/g, 'икс эл эс икс'],
  [/\bExcel\b/g, 'Эксель'], [/\bGitHub\b/g, 'Гитхаб'], [/\bTelegram\b/g, 'Телеграм'], [/\bTEST\b/g, 'тест'],
  [/\bU\b/g, 'У'], [/\bu\b/g, 'у'], [/\bk\b/g, 'ка'], [/\by\b/g, 'игрек'], [/\bd\b/g, 'дэ'], [/\ba\b/g, 'а'],
  [/\bs\b/g, 'эс'], [/\bn\b/g, 'эн'], [/\bm\b/g, 'эм'], [/\bV\b/g, 'вэ'], [/\bA\b/g, 'А'], [/\bB\b/g, 'Б'],
];
const RULES = { uz: UZ, ru: RU };

export function talaffuz(text, lang) {
  return (RULES[lang] || []).reduce((s, [re, to]) => s.replace(re, to), text);
}
