/* SCRIPTS/LIB/APPROVAL-QUESTIONS.JS — paket darajasidagi ochiq savollar (P28, egasi qarori Q-28d, 2026-12-08).
   Shablon MAZMUNIGA tegmasdan paketga qo'shiladigan savollar: shablonning `openQuestions[]` i bilan bir xil ishlaydi
   (`blocking: true` — javobsiz REVIEWED ga ham o'tkazilmaydi; javob yozuvning `openQuestions[]` ida, ID bilan; qo'llanganda
   shablonning `sourceNote` iga "[P1] savol — javob" ko'rinishida ko'chadi — savol shundan keyin "yopilgan" hisoblanadi).
   ID lar `P<n>` (shablon savollari `Q<n>` bilan to'qnashmaydi); ID qayta ishlatilmaydi. Yangi savol — faqat egasi qarori bilan.
   Standart matni, band mazmuni bu yerga YOZILMAYDI — faqat fixture manzili (CLAUDE.md: pullik standart repoga kirmaydi). */
'use strict';

module.exports = Object.freeze({
  'SP-04': Object.freeze([
    Object.freeze({
      id: 'P1',
      blocking: true,
      owner: 'egasi',
      text: Object.freeze({
        uz: 'Verified misol asosi — `tests/fixtures/iso20914/G1.json`: undagi kirish va kutilgan qiymatlar standart matni bilan (fixture\'dagi `source` va `clause` bo\'yicha) egasi tomonidan solishtirildimi? Standart repoda yo\'q — solishtiruvni faqat egasi bajaradi (Q-28d).',
        ru: 'Основание verified-примера — `tests/fixtures/iso20914/G1.json`: сверены ли владельцем его входные и ожидаемые значения с текстом стандарта (по полям `source` и `clause` файла)? Стандарта в репозитории нет — сверку выполняет только владелец (Q-28d).',
        en: 'Basis of the verified case — `tests/fixtures/iso20914/G1.json`: have its input and expected values been compared by the owner with the text of the standard (per the fixture\'s `source` and `clause`)? The standard is not in the repository — only the owner can do this comparison (Q-28d).',
      }),
    }),
  ]),
});
