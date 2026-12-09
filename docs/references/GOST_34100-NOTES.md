# ГОСТ 34100 seriyasi — manba qaydnomasi (identifikatsiya)

**Egasi bergan nusxalar (2026-12-09):** ГОСТ 34100.3-2017, ГОСТ 34100.3.1-2017 va ГОСТ 34100.1-2017 (ruscha, PDF). GOST matni pullik — **PDF, skan va matn parchasi repoga QO'YILMAYDI** (`README.md`). Bu faylda faqat titul / "Предисловие" dagi identifikatsiya ma'lumotlari: shifr, IDT belgisi, qabul qilish rekvizitlari.

| GOST | Ekvivalent xalqaro hujjat | Daraja | Qabul / kuchga kirish | Repodagi ishlatilishi |
|---|---|---|---|---|
| ГОСТ 34100.3-2017 | ISO/IEC Guide 98-3:2008 (≡ JCGM 100:2008, GUM) | **IDT** (Предисловие, 5-band); qo'shimcha "Приложение ДА" (справочное) — milliy sharh, GUM qoidalarini o'zgartirmaydi | МГС bayonnomasi 101-П (14.07.2017); RF — № 1065-ст (12.09.2017), kuchga kirishi 2018-09-01; "введён впервые" | `src/report/normative.js::EQUIVALENTS.ru.jcgm100` — rus tilidagi hisobotda "JCGM 100:2008 (GUM; ГОСТ 34100.3-2017)" |
| ГОСТ 34100.3.1-2017 | ISO/IEC Guide 98-3/Suppl 1:2008 (≡ JCGM 101:2008, Monte-Karlo) | **IDT** (Предисловие, 5-band) | МГС bayonnomasi 101-П (14.07.2017); RF — Rosstandart buyrug'i № 1066-ст, kuchga kirishi 2018-09-01; "введён впервые" | `src/report/normative.js::EQUIVALENTS.ru.jcgm101` — rus tilidagi hisobotda MCM bo'lsa "JCGM 101:2008 (ГОСТ 34100.3.1-2017)" |
| ГОСТ 34100.1-2017 | ISO/IEC Guide 98-1:2009 (≡ JCGM 104:2009, GUM ga kirish) | **IDT** (Предисловие, 5-band); alohida "Поправка" varag'i bor | МГС bayonnomasi 101-П (14.07.2017); RF — № 1064-ст, kuchga kirishi 2018-09-01; "введён впервые" | Ishlatilmaydi — hisobotda JCGM 104 / Guide 98-1 havolasi yo'q (`DOCS` da kalit yo'q) |

## Kuzatuvlar

1. **O'zbekiston qabul qilgan davlatlar ro'yxatida YO'Q.** Ikkala GOST ning "Предисловие" sidagi ovoz bergan davlatlar: BY, KZ, KG, RU. O'zbekistonda qabul qilinganligi bu hujjatlardan ko'rinmaydi — **egasi tasdiqladi (2026-12-09): O'zbekistonda qabul qilingan** (qabul hujjati rekvizitlari repoda yo'q). Shu asosda rus tilidagi hisobotda ekvivalent ko'rsatiladi (`docs/RISKS.md` R-22).
2. **ГОСТ 34100.3-2017 (2026-12-09 — tekshirildi, KL-008 yopildi).** Band raqamlari GUM bilan bir xil (4.2.8, 5.1.2, 5.2.2, 6.2.1, G.4.1, G.6.4 tanlab solishtirildi); ilovalar A–J saqlangan, qo'shimcha — "Приложение ДА" (справочное). **Table G.2:** 26 ta sonli qator (ν = 1…20, 25, 30, 35, 40, 45, 50) `tests/engine/fixtures/gum-table-g2.json` (JCGM 100 dan) bilan aynan mos — ν = 100 va ∞ qatorlari ham bir xil; repodagi test qiymatlari o'zgarmagan. GOST da ilovalar maqomi ("обязательное" / "рекомендуемое" / "справочное") ko'rsatilgan — hisobga ta'sir qilmaydi.
3. ГОСТ 34100.3.1 matnida GUM ga havolalar "ISO/IEC Guide 98-3:2008 (band)" ko'rinishida — bu Guide 98-3 = JCGM 100:2008 ekvivalentligini bilvosita ko'rsatadi, lekin ГОСТ 34100.3-2017 ning IDT ekanini tasdiqlamaydi.
4. ГОСТ 34100.3.2-2017 (≡ JCGM 102:2011) — ko'p chiqishli (MULTIVARIATE) hisobotlar uchun; nusxa yo'q.
