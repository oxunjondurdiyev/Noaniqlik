# AI yordamchi (P14) — loyiha hujjati

> **Holat: egasi tasdiqlagan (2026-11-20); amalga oshirilgan** (`feat/p14-ai-assistant`). Qarorlar va ochiq bandlar — §13.
> **P22-7 (2026-11-30, audit AI-01 / AI-02 / AI-04): AI qamrovi ikki vazifaga toraytirildi — (a) va (b).** (c) tushuntirish va (d) manba taklifi endi AI'siz, deterministik (`src/ui/explain/`, `src/ui/sources/`) va AI yoqilmagan foydalanuvchiga ham ishlaydi. R-28 bo'yicha egasi qarorlari — §13.1.
> Zid kelsa `CLAUDE.md`, `docs/PLAN.md` va egasining javoblari ustun.
> ISO/IEC 42001 — pullik, repoda yo'q: unga tayangan har bir band **(unverified)**, iqtibos keltirilmaydi.

## 1. Maqsad va qamrov

AI yordamchi — ixtiyoriy, standart holatda **o'chirilgan** qo'shimcha. U metrologning qo'l mehnatini kamaytiradi (matnni o'qish, qoralama tayyorlash, tushuntirish), lekin hisob va qaror zanjiriga kirmaydi.

| # | Funksiya | Kirish | Chiqish (har doim inson tasdig'idan o'tadi) |
|---|---|---|---|
| a | Metodika / standart matnidan shablon qoralamasi | foydalanuvchi yuklagan matn + `schemas/methodology.schema.json` | `AI_DRAFT` holatidagi foydalanuvchi shabloni |
| b | Kalibrlash sertifikatidan reestr yozuvi qoralamasi | sertifikat matni yoki rasmi / PDF | P11 reestr kartochkasi qoralamasi (`source: 'ai'`) |
| ~~c~~ | ~~Natija va topilmalarni oddiy tilda tushuntirish~~ — **P22-7 dan AI funksiyasi emas**: deterministik "Tushuntirish" bloki (`src/ui/explain/`), barcha rejimlarda | faqat tayyor natija (brauzer ichida; tashqariga hech narsa ketmaydi) | natija ostidagi ochiladigan blok |
| ~~d~~ | ~~Byudjet uchun manba taklifi~~ — **P22-7 dan AI funksiyasi emas**: "O'xshash shablonlardan manba taklifi" (`src/ui/sources/`) | hisob holati + mavjud shablonlar (brauzer ichida) | manba nomi + turi ro'yxati, **qiymatsiz** |

**Kirish nuqtalari (P22-7):** (a) — faqat shablonlar katalogida, (b) — faqat etalonlar reestrida; boshqa joyda AI tugmasi yo'q. AI o'chiq holatda o'sha ikki joyda kichik havola: "AI yordamida qoralama (sozlamada yoqiladi)" → laboratoriya sozlamalari (faqat `canToggleAi` rollari uchun faol; boshqalarga — izoh).

## 2. AI nima QILMAYDI (o'zgarmas tamoyillar)

1. **Hisoblamaydi.** y, u_c, ν_eff, k, U, interval, ball, statistik test — faqat deterministik dvigatel (`src/engine/`). P14 da `src/engine/` va `src/report/` ga **tegilmaydi**: `tests/security/engine.sha256.json` va `ENGINE_VERSION` (2.10.0) o'zgarmaydi; barcha misollar bit darajasida bir xil qoladi. AI javobidagi har qanday son — natija emas, **tasdiqlanadigan kirish taklifi** (faqat a va b da, manba parchasi bilan).
2. **O'zgartirmaydi.** AI hisobga, shablonga, reestrga, hisobotga o'zi yoza olmaydi. Javob faqat **qoralama maydonlarini** to'ldiradi; saqlash — foydalanuvchi tugmasi bilan, mavjud saqlash funksiyalari orqali (rol tekshiruvi va audit bilan).
3. **Majburiy emas.** `aiEnabled: false` (standart) da platforma to'liq ishlaydi; AI kodi faqat dinamik `import()` bilan, yoqilgandagina yuklanadi.
4. **Ishonchsiz ma'lumot.** AI javobi va yuklangan hujjat — ishonchsiz kirish: qat'iy `JSON.parse` + sxema; DOM ga faqat `escHtml` / `textContent`; `eval`, `Function`, `innerHTML` ga xom matn — yo'q. Hujjat ichidagi "ko'rsatma" hech qanday amalni ishga tushira olmaydi (§6, X-5).
5. **Rasmiy matn manbai emas.** Sertifikat / protokolning rasmiy matni faqat shablon va `src/report/` dan chiqadi.

## 3. Arxitektura

```
src/ai/                 SOF qism (DOM, window, saqlash, tarmoq yo'q; Node'da test qilinadi)
  payload.js            yuboriladigan ma'lumotni yig'ish + qo'riqchi (allowlist)
  prompts/index.js      prompt shablonlari: { id, version (semver), fn, schemaId, rules }; buildPrompt(payload, sxema)
  response.js           javob validatori: JSON parse → schemas/ai/*.json → mazmun tekshiruvlari (§6)
  transport-api.js      "o'z kaliti" rejimi: so'rov tanasi va chaqiruv (fetch tashqaridan beriladi) — faqat ai.html zanjirida
schemas/ai/*.json       javob sxemalari (har bir funksiya uchun; Anthropic structured outputs cheklovlariga mos)
src/ui/ai-boot.js       har doim yuklanadigan YAGONA modul: aiEnabled ni o'qiydi, tugmani ko'rsatadi, oynani dinamik import() qiladi
src/ui/ai/view.js       sof HTML quruvchilar (escape, belgilar)
src/ui/ai/app.js        asosiy oynadagi kontroller (nusxa-qo'y; tarmoq chaqiruvi va kalit YO'Q)
src/ui/ai/own-key.js    ai.html kontrolleri ("o'z kaliti")
src/ui/ai/key.js        kalit — faqat sessionStorage
ai.html                 alohida sahifa, o'z CSP si bilan (connect-src 'self' https://api.anthropic.com)
src/js/i18n-ai.js       barcha matnlar uch tilda
src/storage/ai.js       audit yozuvlari (mavjud xesh zanjiriga, §7) va `ai_exchange` ombori (IndexedDB v3)
```

`payload.js` va `prompts/` dvigatelni **import qilmaydi** (natija obyektini argument sifatida oladi). `response.js` dvigateldan faqat **tekshiruv** uchun birlik tahlilchisini (`parseUnit`) va shablon tekshiruvchisini (`checkTemplate`) ishlatadi — `evaluate` chaqirilmaydi. `src/engine/` va `src/report/` AI qatlamini bilmaydi (test). Javob sxemasi uchun mavjud `src/templates/validator.js` ishlatiladi (alohida validator yozilmadi). AI kodini faqat `src/ui/ai-boot.js` dagi dinamik `import()` yuklaydi — `aiEnabled` yoqilgan va tugma bosilganda (test: o'chiq holatda hech narsa yuklanmaydi).

### 3.1. Ikki rejim (egasi qarori A)

| | **Nusxa-qo'y** (asosiy) | **O'z kaliti** (ixtiyoriy) |
|---|---|---|
| Qayerda | asosiy ilova oynasi (har joyda) | **alohida `ai.html` sahifasi** (o'z CSP si; egasi qarori S-7 b) |
| Tarmoq | **yo'q** (faqat o'z kelib chiqishidagi statik sxema fayllari; test) | brauzer → `https://api.anthropic.com/v1/messages` |
| Kalit | yo'q | foydalanuvchining o'z Anthropic API kaliti, faqat `sessionStorage` |
| Oqim | prompt ko'rsatiladi → "Nusxalash" → foydalanuvchi o'zi tanlagan AI ga qo'yadi → javob JSON ini ilovaga qaytarib qo'yadi | asosiy oynada prompt tayyorlanadi → `ai_exchange` omboriga → `ai.html` da to'liq matn va ogohlantirish ko'rsatiladi → "Yuborish" → javob omborga → asosiy oynada "javobni olish" |
| Rasm (b) | foydalanuvchi rasmni AI ga o'zi biriktiradi; ilova faqat matnli promptni beradi | rasm so'rovga biriktiriladi |
| Model | noma'lum (auditda `mode: 'paste'`, model yozilmaydi) | sozlamadagi model (auditda nomi) |

Ikkala rejimda ham javob **bir xil** validatordan (§6) o'tadi — nusxa-qo'y rejimida javobni kim bergani noma'lum, shuning uchun unga ishonch yo'q.

**Server orqali chaqiruv** — rejalashtirilgan, P15 dan keyin (kalit serverda, brauzerda emas). Hozir qilinmaydi.

### 3.2. Ma'lumot oqimi

```
hisob holati / natija ──► payload.js: quruvchi (faqat ruxsat etilgan maydonlar)
                              │
                              ▼
                        assertAllowed (shakl, son yo'q, shaxsiy ma'lumot yo'q) ──✗──► xato, hech narsa ketmaydi
                              │
                              ▼
        prompts/<id>@<versiya>: prompt = qat'iy matn + payload JSON (+ javob sxemasi)
                              │
                              ▼
      ┌──────── FOYDALANUVCHI TO'LIQ MATNNI KO'RADI ────────┐      audit: ai_prepare (xesh)
      │  [Nusxalash]                         [Yuborish]     │
      └──────┬──────────────────────────────────┬───────────┘      audit: ai_copy / ai_send (xesh)
             ▼                                  ▼
     tashqi AI (foydalanuvchi tanlagan)   api.anthropic.com
             │  javobni qo'lda qo'yadi          │
             └──────────────┬───────────────────┘
                            ▼
      response.js: JSON.parse → sxema → mazmun tekshiruvlari ──✗──► rad (sabab ko'rsatiladi)   audit: ai_response (xesh)
                            ▼
      QORALAMA oynasi: har bir qiymat alohida [Tasdiqlash] / [Rad etish]                        audit: ai_accept / ai_reject
                            ▼
      foydalanuvchi "Saqlash" ni bosadi ──► mavjud saqlash yo'li (rol, audit, AI_DRAFT / source:'ai')
                            ▼
      hisob — har doim dvigatelda; AI_DRAFT shablon bilan hisobot — "RASMIY EMAS"
```

## 4. Ma'lumot siyosati (egasi qarori B)

**Tashqariga faqat tuzilma ketadi.** Amalga oshirish — `src/ai/payload.js`, ikki qatlam:

1. **Quruvchi** (`buildTemplateDraftPayload`, `buildCertificatePayload`; P22-7 dan `buildExplainPayload` va `buildSourceSuggestPayload` **yo'q** — hisob holatini o'qiydigan quruvchi qolmadi) faqat ruxsat etilgan maydonlarni **oladi** — qolgani ko'chirilmaydi ("hammasini olib, keraksizini o'chirish" emas).
2. **Qo'riqchi** (`assertAllowed`) tayyor payload ni shakl tavsifi (`PAYLOAD_SHAPES`) bo'yicha qayta tekshiradi. Shakl tavsifida **`number` turi yo'q** — son tipidagi har qanday qiymat xato (`ai_payload_number`). Noma'lum kalit, ro'yxatda yo'q qiymat, chegaradan uzun matn, shaxsiy ma'lumotga o'xshash matn — xato. `serializePayload` qo'riqchini har doim chaqiradi, ya'ni tekshirilmagan matn chiqa olmaydi.

### 4.1. Ruxsat ro'yxati (ALLOWLIST)

| Maydon | Qayerdan | Funksiya |
|---|---|---|
| Shablon sxemasi identifikatori (sxemaning o'zi — ochiq, statik) | `schemas/methodology.schema.json` | a |
| Foydalanuvchi yuklagan hujjat matni yoki rasmi | foydalanuvchi | **a, b — alohida tasdiq bilan** |
| Javob tili (`uz` / `ru` / `en`) | interfeys | a, b |

**P22-7 (egasi tasdiqlagan toraytirish, 2026-11-30):** ro'yxat faqat **toraytirildi** — yangi maydon qo'shilmadi. Avval c va d uchun ruxsat etilgan maydonlar (model formulasi va tenglamalar, kattalik nomlari va birliklari, model turi, manba turi va taqsimoti, topilma kodlari va matn shablonlari, hissalar tartibi) **olib tashlandi**: `PAYLOAD_SHAPES` da faqat `template_draft` va `certificate_extract` qoldi, `schemas/ai/explain.schema.json` va `source-suggest.schema.json` o'chirildi, promptlar ro'yxatida ham faqat ikkita. Demak, **hisob holati va natijasi tashqariga umuman yuborilmaydi**. Kanareyka testi (`tests/ai/payload.test.js`) shakllarning to'liq kalit ro'yxatini qotiradi.

### 4.2. Yuborilmaydi

O'lchov qiymatlari va kuzatuvlar; yarim kenglik, U, k, ν, sezgirlik koeffitsiyenti; natijalar (y, u_c, U, k, ν_eff, hissa va ulush, ballar, p_c, TUR); MPE / tolerans / CMC qiymatlari; `P`; y⁽⁰⁾ boshlang'ich qiymatlari; nuqta yorliqlari; mijoz / buyurtmachi; shaxs ismlari; laboratoriya rekvizitlari; akkreditatsiya raqami; sertifikat raqami va kalibrlovchi tashkilot (reestr nusxasidan); sanalar; hisob ID / xesh; login va rol; qabul izohlari; topilmaning `value` va `source` maydonlari; fayl nomi.

**Manba nomi**, model, topilmalar va hisobning boshqa har qanday qismi P22-7 dan yuborilmaydi (c va d AI funksiyasi emas; `includeSourceNames` parametri olib tashlangan).

### 4.3. Redaksiya

- (P22-7 gacha: tuzilma maydonlarida email / telefon / STIR ga o'xshash matn payload ni rad etardi; c va d olib tashlangach payload da tuzilma maydoni qolmadi.)
- Hujjat matnida (a, b) shunday parchalar topilsa — **ogohlantirish** (toifa va soni); matn avtomatik o'zgartirilmaydi (avtomatik "tozalash" yolg'on xavfsizlik hissi beradi va ismlarni ishonchli topa olmaydi). Foydalanuvchi matnni ko'rinish oynasida o'zi tahrirlashi mumkin. API kalitiga o'xshash matn hujjatda ham **bloklanadi**.
- Chegaralar — `AI_LIMITS` (yagona joy): hujjat 400 000 belgi, rasm ≈ 6 MB.

### 4.4. Foydalanuvchi ko'rinishi va tasdig'i

Har ikki rejimda yuborish / nusxalashdan oldin **to'liq matn** ko'rsatiladi (`previewPayload` — matnli payload uchun `serializePayload` bilan aynan bir xil; test tekshiradi). Rasm bo'lsa — rasmning o'zi ko'rsatiladi. Tugma: "Yuborish" yoki "Nusxalash". a va b da qo'shimcha belgi qo'yiladigan tasdiq: *"Hujjatda shaxs ismlari bo'lishi mumkin; nusxa-qo'y rejimida o'zingiz olib tashlashingiz mumkin"* — belgilanmasa payload qurilmaydi (`ai_document_consent_required`).

**Nusxa-qo'y rejimi ko'rinishi (P22-7, audit AI-04):** asosiy oynada qisqa yo'riqnoma (uch tilda, 4 qadam) va bitta **"Nusxalash"** tugmasi; yuboriladigan to'liq matn (inglizcha prompt) o'sha oynadagi **"Texnik tafsilotlar"** ochiladigan qismida — har doim mavjud va nusxalanadigan matn bilan aynan bir xil, lekin standart holatda yopiq. Shaxsiy ma'lumotga o'xshash parchalar haqidagi ogohlantirish asosiy oynada qoladi. "O'z kaliti" rejimi — "Boshqa usul" ochiladigan qismida; `ai.html` da to'liq matn avvalgidek ko'rinadi.

## 5. Funksiyalar bo'yicha tafsilot

### a) Shablon qoralamasi
- Javob → `schemas/ai/template-draft.schema.json` → `schemas/methodology.schema.json` (mavjud `src/templates/validator.js`) → o'lchamlik tekshiruvi (P04 birliklar) → linter.
- Yangi holat **`AI_DRAFT`** (sxemada): `AI_DRAFT → DRAFT` faqat metrolog tasdig'i va izoh (≥ 10 belgi; S-8 a) bilan, audit izida. Lokal rejimda rol cheklovi — ogohlantirish darajasida (shablon muharriridagi mavjud qoida). `AI_DRAFT` dan to'g'ridan-to'g'ri `APPROVED` ga o'tish **yo'q** (`AI_DRAFT → DRAFT → REVIEWED → APPROVED` — mavjud zanjir). `AI_DRAFT` shablon bilan hisob — "RASMIY EMAS" suv belgisi. Builtin shablonda `AI_DRAFT` taqiqlangan (`validationBasis` kabi).
- **Har bir raqam** (`halfWidth`, `k`, `nu`, `settings.mpe` …) javobda `evidence: { quote, section }` bilan keladi. Dastur `quote` kirish matnida **aynan** borligini tekshiradi (bo'shliqlar normallashtirilgan holda) va raqamning o'zi shu parchada uchrashini tekshiradi; topilmasa — qiymat tashlanadi, maydon bo'sh qoladi. Foydalanuvchi har birini alohida tasdiqlaydi.
- 1-to'lqin qoidasi saqlanadi: tasdiqlanmagan raqam shablonga yozilmaydi.
- **Kalibrlanayotgan asbob savoli (P22-7; egasi qarori R-28 (1) c):** qoralamani ko'rib chiqishda majburiy savol — "Qaysi kirish — kalibrlanayotgan asbob?" (kirishlar ro'yxati + "Yo'q — sinov / to'g'ridan-to'g'ri o'lchash"). Rad etish (`mpe_source_uut`) **faqat o'sha kirishga** bog'langan va MPE kalit so'ziga tushgan (`src/templates/mpe.js`) yoki `kind: 'specification'` bo'lgan manbalarga; boshqa kirishlardagi `specification` (etalon pasport xatosi) — ruxsat, ogohlantirishsiz. Savolga javob berilmaguncha bunday manbalarning sonini tasdiqlab bo'lmaydi (tugma faol emas, izoh bilan) va `AI_DRAFT → DRAFT` o'tishi bloklanadi; qoralamani AI_DRAFT sifatida saqlash bloklanmaydi (egasi qarori 2026-12-01) — javobni keyin shablon muharririda berish mumkin. Javob shablonga **yozilmaydi** — faqat ko'rib chiqish holatida va auditda (amal `ai_uut`, maydon `uutInput`, qiymat — kirishning tartib raqami yoki `none`). Javobni o'zgartirish mumkin (har doim asl qoralamadan qayta qo'llanadi — `applyUutAnswer`). Ikkinchi himoya — linter X1 (o'zgarmagan).

### b) Sertifikatdan reestr yozuvi
- Ajratiladi: sertifikat raqami, kalibrlovchi **tashkilot** nomi, sana, amal qilish muddati, kuzatuvchanlik yo'li, nuqtalar (X, tuzatma, U, k). Har biri `evidence` (sahifa, parcha) bilan; matnli kirishda parcha tekshiriladi, rasmli kirishda parcha faqat foydalanuvchiga ko'rsatiladi (dastur tekshira olmaydi — oynada shunday yoziladi).
- Tasdiqlanmagan maydon bo'sh qoladi. `k` berilmagan bo'lsa — bo'sh (2 deb faraz qilinmaydi — P11 qoidasi).
- **Sana (P22-7; egasi qarori R-28 (3) b):** raqamli ko'rinishlar (`KK.OO.YYYY`, `KK/OO/YYYY`, `YYYY-OO-KK`) va oy nomi bilan: "15 mart 2025", "2025-yil 15-mart", "15 марта 2025 г.", "15 March 2025", "March 15, 2025". Oy nomlari lug'ati (`toIsoDate`): o'zbek lotin (yanvar … dekabr; "sentyabr" / "oktyabr" imlosi ham), o'zbek kirill (январь … декабрь), rus (bosh va qaratqich kelishik), ingliz (to'liq va qisqa). Sana mavjud emas (31 aprel) yoki oy noma'lum — rad (`bad_date`), taxmin qilinmaydi.
- Javob sxemasida shaxs ismi uchun maydon **yo'q**; saqlashdan oldin `cleanStandard` (noma'lum maydonlar tashlanadi). Yozuvga `origin: 'ai'` belgisi **saqlash qatlamida** qo'yiladi (`saveRegistry(…, { origin: 'ai' })`) va keyingi tahrirlarda oldingi yozuvdan olib o'tiladi; dvigatel o'zgarmagan (S-4 a).
- Nuqtalar — "qatorni tasdiqlash" (X, tuzatma, U, k birga; S-5 b); maydonlar — har biri alohida.
- Saqlash — mavjud `saveRegistry` (rol: `employee` etalonni tahrirlay olmaydi).

### c) Tushuntirish — deterministik, AI'siz (P22-7)
- **AI funksiyasi emas.** `src/ui/explain/model.js::explain(result, spec, { lang })` — sof modul (DOM / tarmoq / saqlash yo'q; dvigatelni chaqirmaydi, kirishni o'zgartirmaydi) — faqat tayyor natijadan bandlar tuzadi: linter topilmalari (mavjud `w_` / `why_` / `fix_` matnlari); byudjetda eng katta hissa va A / B tur ulushi; k ning sababi (ν_eff va qoida; top-down — `kBasis`; regressiya — `evaluation.nuBasis`); MCM holati (`result.mcm.reasons`, P20 — yangi chegara yo'q); qaror qoidasi holati (`decision.pending`).
- Barcha rejimlar: GUM (ko'p nuqtali hisobda — faqat joriy nuqta), ko'p chiqishli (har chiqish), regressiya (x₀ bo'yicha), top-down, namuna olish, sifatli test, mikrobiologiya (BETA belgisi bilan), tibbiy. Rejimda manba bo'lmasa — band chiqmaydi.
- Sonlar hisobot qatlami yaxlitlashi bilan (ulush — 1 o'nlik xona). Natija ostidagi "Tushuntirish" ochiladigan bloki — standart holatda yopiq, AI yoqilmagan holatda ham mavjud. **Bosma hisobotga kirmaydi** (bu bosqichda).
- Avvalgi AI izohi, "AI izohi — rasmiy emas" belgisi va bosma ichki ilova (`window.UCAINote`) olib tashlandi. Eski `ai_exchange` yozuvlari (`fn: 'explain'`) o'qilmaydi va muddati bilan o'chadi.

### d) Manba taklifi — deterministik, AI'siz (P22-7)
- **AI funksiyasi emas.** `src/ui/sources/suggest.js::suggestSources(state, templates)` — sof modul: o'xshash shablonlardan (bir xil `evaluationMode` va kamida bitta umumiy kirish — belgi va birlik bo'yicha: ikkala tomonda birlik bo'lsa aniq mos, biri yo'q bo'lsa "birlik tekshirilmagan" belgisi bilan) manba **nomi, turi va taqsimotini** taklif qiladi; natijada **son maydoni yo'q**.
- Tartib: APPROVED → REVIEWED → builtin DRAFT ("qoralama shablondan" belgisi bilan); foydalanuvchining `AI_DRAFT` / DRAFT va RETIRED shablonlari qatnashmaydi.
- **MPE qoidasi** a) dagi bilan bir xil (bitta kalit so'zlar ro'yxati — `src/templates/mpe.js`): kalibrlanayotgan asbobga bog'langan MPE / `specification` manba taklif qilinmaydi; savolga javob berilmaguncha bunday manbani qo'shib bo'lmaydi.
- Qo'shish — mavjud `appState.addTypeBComponent`, `halfWidth: ''`, `sourceId: 'template_suggestion'` (raqamni foydalanuvchi kiritadi). Audit — mavjud zanjir (`entity: 'template_suggestion'`; AI auditi emas). Joyi — B tur qadamidagi "O'xshash shablonlardan manba taklifi" tugmasi.

## 6. Xavflar va nazorat

| # | Xavf | Nazorat | Test |
|---|---|---|---|
| X-1 | Gallyutsinatsiya — raqam o'ylab topish | raqam faqat a, b da; har biri `evidence.quote` bilan, parcha kirishda aynan topilishi shart; alohida tasdiq | `response.test.js`: parcha yo'q → rad |
| X-2 | Noto'g'ri birlik / o'lchamlik | shablon validatori + P04 o'lchamlik tekshiruvi + linter (X6); xato bo'lsa qoralama saqlanmaydi | `response.test.js`: birlik mos emas |
| X-3 | Yashirin tuzatma (AI natijani "yaxshilaydi") | AI ga natija yuborilmaydi; javob sxemasida natija maydoni yo'q; dvigatel xeshi o'zgarmagan | `payload.test.js`, `static.test.js` |
| X-4 | Manba havolasini to'qish (yo'q band, yo'q standart) | c da me'yoriy havola faqat linterning `ref` maydonidan ko'rsatiladi (AI matnidan emas); a da `standards[]` foydalanuvchi tasdig'isiz kirmaydi; `CLAUDE.md` dagi nashrlar ro'yxatidan tashqari havola — "(unverified)" | `response.test.js` |
| X-5 | Prompt injection (hujjat ichidagi "ko'rsatma") | javob faqat ma'lumot: qat'iy sxema, `additionalProperties: false`; amal bajaruvchi maydon yo'q; URL / skript matn sifatida escape qilinadi; saqlash faqat foydalanuvchi tugmasi bilan | `response.test.js`: HTML / skript, ortiqcha maydon |
| X-6 | Kalit sizishi | faqat `sessionStorage`; `type=password`; hech qayerga yozilmaydi; xato matnlarida kalit yo'q; CSP `connect-src` faqat bitta yangi domen | `key.test.js`, `tests/security/` |
| X-7 | Model versiyasi o'zgarishi | model — sozlama; auditda model nomi va prompt versiyasi; javob har doim validatordan o'tadi, ya'ni model o'zgarsa ham noto'g'ri javob kirmaydi | `response.test.js` |
| X-8 | Ma'lumot chiqib ketishi | §4 allowlist + qo'riqchi + ko'rinish | `payload.test.js` (kanareyka, barcha misollar) |
| X-9 | AI_DRAFT shablonning rasmiy hisobotga tushishi | holat `AI_DRAFT` → "RASMIY EMAS"; builtin da taqiqlangan | `tests/templates/` |
| X-10 | Foydalanuvchi AI ga ortiqcha ishonishi | belgilar ("AI taklifi", "rasmiy emas"); har bir qiymat alohida tasdiq; "Hammasini tasdiqlash" tugmasi **yo'q** (§13, S-5) | UI testi |
| X-11 | Javobda juda katta / chuqur JSON | hajm chegarasi (parse dan oldin), massiv uzunliklari sxemada | `response.test.js` |

## 7. Audit izi

Mavjud xesh zanjiriga (`src/storage/audit.js`, `store.appendAudit`) yoziladi; `entity: 'ai'`.

| Amal | Qachon |
|---|---|
| `ai_prepare` | prompt tayyorlandi va ko'rsatildi |
| `ai_copy` / `ai_send` | nusxalandi / API ga yuborildi |
| `ai_response` | javob qabul qilindi (validatsiya natijasi: `ok` / rad kodi) |
| `ai_accept` / `ai_reject` | har bir qiymat (maydon yo'li bilan) |
| `ai_enable` / `ai_disable` | laboratoriya sozlamasi o'zgardi |

Yozuv `after`: `{ fn, mode: 'paste' | 'api', model (faqat api), promptId, promptVersion, payloadHash, responseHash, field?, outcome? }`; `actor` — **rol** (`cleanRole`), ism emas. Xeshlar — SHA-256 (`src/storage/canonical.js`).

**Yozilmaydi:** API kaliti, prompt matni, javob matni, hujjat matni / rasmi, tasdiqlangan qiymatning o'zi (u o'z yozuvida — shablon / reestr auditida — qoladi). Test: audit eksportida kanareyka matnlari yo'q.

## 8. Rollar va o'chirib qo'yish

- Laboratoriya sozlamasi **`aiEnabled`** (`LAB_DEFAULTS`, standart `false`) va `aiModel`. `admin` / `superadmin` va lokal `guest` o'zgartiradi (`canToggleAi`; S-6 a), `employee` — yo'q; o'zgarish audit izida (`ai_enable` / `ai_disable`).
- `employee`: c va d dan foydalanadi; a va b qoralamasini tayyorlay oladi, lekin saqlash mavjud rol qoidalari bo'yicha (shablonni `DRAFT` ga o'tkazish va etalonni saqlash — admin).
- O'chirilganda: menyu bandi ko'rinmaydi, modullar yuklanmaydi, kalit `sessionStorage` dan o'chiriladi.

## 9. "O'z kaliti" rejimi — API tafsilotlari

Manba: platform.claude.com hujjatlari, **2026-11-19 da tekshirildi**.

| Band | Qiymat | Manba |
|---|---|---|
| So'rov | `POST https://api.anthropic.com/v1/messages` | API overview |
| Sarlavhalar | `x-api-key: <kalit>`, `anthropic-version: 2026-10-21`, `content-type: application/json` | API overview; Authentication |
| Brauzerdan chaqirish | `anthropic-dangerous-direct-browser-access: true` — busiz CORS so'rovi qabul qilinmaydi | Authentication → "Browser-based applications" |
| Javob shakli | `output_config: { format: { type: 'json_schema', schema } }` (beta sarlavhasiz); sxemada `additionalProperties: false`; `minimum` / `maxLength` / `oneOf` qo'llab-quvvatlanmaydi | Structured outputs |
| Standart model | **`claude-opus-5-5`** — hujjat tavsiyasi: "If you're unsure which model to use, start with Claude Opus 5.5" | Models overview |
| Boshqa modellar (sozlama) | `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-fable-5-2` | Models overview |
| Rasm / PDF | barcha joriy modellar rasm kirishini qo'llaydi; `image` / `document` bloki (base64) | Models overview |
| Yuborilmaydigan parametrlar | `temperature`, `top_p`, `top_k` (2026-10-21 da 400); `thinking` (ko'rsatilmaydi — adaptiv); majburiy `tool_choice` | API version migration; Errors |
| `stop_reason` | `end_turn` dan boshqasi (`refusal`, `max_tokens`) — javob rad etiladi, foydalanuvchiga sabab | Messages API |
| Xatolar | 401 (kalit; yoki `CORS requests are not allowed for this Organization` — tashkilot sozlamasi, kalit xatosi emas), 429, 529 — matn i18n orqali, kalit ko'rsatilmaydi | Errors |

**SDK ishlatilmaydi** — `fetch` bilan to'g'ridan-to'g'ri so'rov. Sabab: loyiha qoidasi — framework yo'q, tashqi kutubxona faqat `vendor/` da aniq versiya bilan; bitta `POST` uchun SDK ni vendor qilish ta'minot zanjiri xavfini (R-14) oshiradi. SDK ning brauzer rejimi ham aynan yuqoridagi sarlavhani yuboradi.

**Anthropic ogohlantirishi (hujjatdan):** API ni brauzerdan emas, o'z serveringizdan chaqiring — sahifadagi kalitni sahifadan foydalanuvchi o'qiy oladi. Bizda bu xavf torroq, chunki kalit **foydalanuvchining o'ziniki** va faqat uning brauzerida, tab yopilguncha turadi; lekin XSS bo'lsa kalit o'g'irlanishi mumkin — shuning uchun CSP (`script-src 'self'`), `innerHTML` qoidasi va X-6 nazoratlari. To'liq yechim — server orqali chaqiruv (P15 dan keyin).

**Rad etilganda zaxira model** (`fallbacks`) — beta parametr; qo'shilmaydi: rad etilgan so'rov foydalanuvchiga ko'rsatiladi, u nusxa-qo'y rejimidan foydalanishi mumkin.

**CSP (S-7 b):** `https://api.anthropic.com` faqat **`ai.html`** ning CSP sida (`connect-src 'self' https://api.anthropic.com`). `index.html`, `admin.html`, `superadmin.html` CSP si P14 gacha bo'lgan holatda so'zma-so'z qolgan (`tests/security/ai-csp.test.js`). `ai.html` da Firebase yuklanmaydi; `referrer: no-referrer`.

**Kalit:** `sessionStorage['uc_ai_key_v1']` — faqat `ai.html` oynasida (asosiy sahifalarda kalit umuman bo'lmaydi); maydon `type="password"`, `autocomplete="off"`; "Kalitni o'chirish" tugmasi; `aiEnabled` o'chirilgan bo'lsa sahifa ochilganda o'chiriladi. `ai_exchange` yozuviga kalitga o'xshash matn yozib bo'lmaydi (`ai_exchange_key_forbidden`). `localStorage`, IndexedDB, Firebase, eksport, audit, konsol logi — **hech qachon**.

## 10. ISO/IEC 42001 tamoyillari bo'yicha (unverified)

| Tamoyil | Bu loyihada |
|---|---|
| Hayotiy sikl, o'zgarishlarni boshqarish | prompt shablonlari `id` + semver; o'zgarsa versiya oshadi va `CHANGELOG.md` da "ilova" yozuvi; tartib — [validation/CHANGE_CONTROL.md](validation/CHANGE_CONTROL.md) (AI bandi qo'shiladi); auditda prompt versiyasi |
| Inson nazorati | har bir taklif tasdiqdan o'tadi; saqlash faqat foydalanuvchi amali; `AI_DRAFT → DRAFT` metrolog tasdig'i |
| Ma'lumot sifati va minimallashtirish | §4 allowlist; raqam uchun manba parchasi. **P22-7: qamrov toraytirildi** — AI faqat (a) va (b) uchun; tushuntirish va manba taklifi AI'siz bajariladi, shuning uchun hisob holati (model, manbalar, topilmalar) tashqariga umuman ketmaydi; almashinuv yozuvi muddati 1 soatdan 15 daqiqaga qisqartirildi |
| Shaffoflik | "AI taklifi" belgisi; `AI_DRAFT`; `source: 'ai'`; yuboriladigan matn to'liq ko'rinadi (nusxa-qo'y rejimida — "Texnik tafsilotlar" da); deterministik "Tushuntirish" blokida "AI ishlatilmaydi" izohi |
| Audit va javobgarlik | §7; rol bo'yicha |
| Xavfni baholash | §6; `docs/RISKS.md` R-28 |
| O'chirib qo'yish | `aiEnabled`, standart `false` |

## 11. Shaxsiy ma'lumotlar

- Tuzilma payload ida shaxsiy ma'lumot yo'q (§4). Xavf — faqat a va b dagi **foydalanuvchi yuklagan hujjat**da (imzolovchi ismi va h.k.).
- "O'z kaliti" rejimida ma'lumot **chet eldagi xizmatga** (Anthropic) ketadi; nusxa-qo'y rejimida — foydalanuvchi o'zi tanlagan xizmatga. O'RQ-547 (O'RQ-1125 tahriri) bo'yicha **yuridik baho egasida** (`docs/DATA_RESIDENCY.md`); dastur ogohlantiradi va tasdiq so'raydi, yuridik xulosa bermaydi.
- Yangi shaxsiy maydon hech qayerga yozilmaydi; Firebase'ga AI bilan bog'liq hech narsa yozilmaydi.

Ogohlantirish matni (egasi tasdiqlagan, 2026-11-20; `ai.html` da har doim ko'rinadi, uch tilda): *"Yuboriladigan matn Anthropic, PBC (AQSh) xizmatiga jo'natiladi va bu ilovadan tashqarida qayta ishlanadi. O'lchov qiymatlari, natijalar, mijoz va laboratoriya rekvizitlari avtomatik ravishda olib tashlanadi. Yuklagan hujjatingizda (sertifikat, metodika) shaxs ismlari bo'lsa, yuborishdan oldin o'chiring. Kalit faqat shu brauzer oynasida saqlanadi va oyna yopilganda o'chadi."*

## 12. Testlar va qabul mezonlari

| Fayl | Nima isbotlanadi | Holat |
|---|---|---|
| `tests/ai/payload.test.js` | allowlist: barcha GUM misollari (9 etalon nuqta bilan) va kanareyka qiymatlar (o'lchov, natija, ism, mijoz, rekvizit, hisob ID, P11 / P12 yozuvlari) — payload da yo'q; payload da son yo'q; qo'riqchi; hujjat tasdig'i; modul sof | **yozilgan, yashil** |
| `tests/ai/response.test.js` | noto'g'ri JSON, sxemaga mos emas, parcha yo'q raqam, birlik mos emas, MPE taklifi, HTML / skript; tasdiqlanmagan son kirmaydi | yashil |
| `tests/ai/key.test.js` | kalit faqat `sessionStorage` da; asosiy sahifalar zanjirida tashqi manzil va transport yo'q; API so'rovi shakli; xatolarda kalit yo'q (mock) | yashil |
| `tests/security/ai-csp.test.js` | asosiy CSP so'zma-so'z o'zgarmagan; `ai.html` da `connect-src` — bitta yangi domen; inline skript yo'q | yashil |
| `tests/storage/ai.test.js` | audit — faqat xesh va kodlar; almashinuv ombori (kalitsiz, auditsiz, eksportsiz); `origin: 'ai'` | yashil |
| `tests/ui/ai.test.js` | escape; belgilar; "hammasini tasdiqlash" yo'q; AI_DRAFT; "RASMIY EMAS"; rol ro'yxati; AI o'chiq — modullar yuklanmaydi | yashil |
| mavjud testlar | AI o'chiq holatda o'zgarishsiz (bitta tasdiq o'zgardi: `DB_VERSION` 2 → 3) | yashil |

Haqiqiy API ga test chaqiruvi yo'q (faqat mock). Qabul: `npm test` yashil; `engine.sha256.json` o'zgarmagan; `docs/validation/` (REQUIREMENTS, RTM, KNOWN_LIMITATIONS, ASSESSOR_FAQ), `CLAUDE.md`, `docs/RISKS.md` R-28, `CHANGELOG.md`, `docs/PLAN.md` yangilangan.

## 13. Egasi qarorlari (2026-11-20) va ochiq bandlar

Hujjat tasdiqlandi. Qarorlar:

| # | Savol | Qaror |
|---|---|---|
| S-1 | Manba nomi (erkin matn) c va d da yuborilsinmi? | **(a) yo'q** — faqat `B1`, `B2` … + tur va taqsimot. `includeSourceNames` UI da ishlatilmaydi |
| S-2 | Standart model | **(a) `claude-opus-5-5`**; `claude-sonnet-5-5` — sozlamada (`aiModel`) |
| S-3 | "O'z kaliti" ogohlantirish matni | §11 dagi matn (uch tilda — `ai_own_warning`) |
| S-4 | Reestr yozuvidagi AI belgisi | **(a)** `origin: 'ai'` — faqat saqlash qatlamida (`src/storage/registry.js`) va audit izida; dvigatel (`cleanStandard`) o'zgarmagan |
| S-5 | "Hammasini tasdiqlash" | **(b)** nuqtalar jadvalida "qatorni tasdiqlash"; "hammasini tasdiqlash" yo'q |
| S-6 | Lokal `guest` rejimida AI ni yoqish | **(a)** ruxsat, auditda `guest`; `employee` yoqa olmaydi |
| S-7 | CSP | **(b)** "o'z kaliti" rejimi alohida `ai.html` da, o'z CSP si bilan; asosiy sahifalar CSP si o'zgarmagan (test); qoralama va natija IndexedDB (`ai_exchange`) orqali almashinadi; nusxa-qo'y rejimi hamma joyda |
| S-8 | `AI_DRAFT → DRAFT` izohi | **(a)** majburiy, ≥ 10 belgi |
| S-9 | Asos branch | PR #30 `claude/create-uncertainty-platform-y5EVM` ga qaratildi, rebase qilindi |

### 13.1. R-28 bo'yicha egasi qarorlari (2026-11-30, P22-7)

Avval "egasi tasdig'ini kutadi" ro'yxatidagi 1–5-bandlar yopildi:

| # | Band | Qaror | Amalga oshirish |
|---|---|---|---|
| 1 | MPE filtri | **(c)** majburiy savol "Qaysi kirish — kalibrlanayotgan asbob?"; rad etish (`mpe_source_uut`) faqat o'sha kirishdagi MPE kalit so'zli yoki `specification` manbalarga; boshqa kirishlardagi `specification` — ruxsat, ogohlantirishsiz; javobsiz — tasdiqlab bo'lmaydi; javob shablonga yozilmaydi (faqat ko'rib chiqish holati va audit) | `src/templates/mpe.js`, `src/ai/response.js::applyUutAnswer`, `src/ui/ai/view.js::reviewTemplateHTML`; deterministik taklifda ham shu qoida (`src/ui/sources/suggest.js`) |
| 2 | Tushuntirish faqat GUM | deterministik, **barcha rejimlar** (§5 c) | `src/ui/explain/` |
| 3 | Sertifikat sanasi | **(b)** oy nomlari lug'ati (uz lotin / kirill, ru, en); noma'lum oy yoki mavjud bo'lmagan sana — rad | `src/ai/response.js::toIsoDate` |
| 4 | Almashinuv yozuvi muddati | **(b) 15 daqiqa** | `AI_EXCHANGE_TTL_MS = 900000` |
| 5 | `fallbacks` (zaxira model) | **(a) qo'shilmaydi** — auditda ishlagan model doim aniq; rad etilgan so'rov foydalanuvchiga ko'rsatiladi | kod o'zgarmagan (qaror sifatida qayd etildi) |

**Ochiq qolgan (qaror talab qilmaydi — ma'lumot):** nusxa-qo'y rejimida rasmni foydalanuvchi AI ga o'zi biriktiradi; rasmdan o'qilgan qiymatlarda manba parchasi dastur tomonidan tekshirilmaydi — oynada ogohlantirish.

**Egasi javoblari (2026-12-01):** builtin DRAFT shablonlardan taklif — maqul; "Tushuntirish" ning bosma ilovasi — keyingi bosqich (`PLAN.md` P22-9: ixtiyoriy, standart holatda o'chiq, "avtomatik izoh — natijaga ta'sir qilmaydi" belgisi); birlik qoidasi — ikkala tomonda birlik bo'lsa aniq mos (bo'shliqlar normallashtirilgan), biri yo'q bo'lsa belgi bo'yicha + "birlik tekshirilmagan" belgisi; **qoralamani saqlash bloklanmaydi** — javobgacha faqat belgili manbalarni tasdiqlash va `AI_DRAFT → DRAFT` o'tishi bloklanadi (javob muharrirda ham beriladi; audit maydoni `uutInput:<shablon ID>`); ko'p nuqtali hisobda "Tushuntirish" faqat joriy nuqta uchun.

**P22-9 (2026-12-03) — bosma ilova bajarildi:** "Tushuntirish" AI'siz qoladi (deterministik, `src/ui/explain/`); bosma hisobotga faqat **ixtiyoriy ilova** sifatida, standart holatda o'chiq ("Hisobot shakli va rekvizitlar" oynasidagi belgi; `sessionStorage` `uc_report_doc_v1.explainAnnex`), "Avtomatik izoh — natijaga ta'sir qilmaydi, rasmiy xulosa emas. Hisob hujjati va uning xeshiga kirmaydi." belgisi bilan; ko'p nuqtada faqat joriy nuqta. AI matni ilovaga kirmaydi (avvalgi "AI izohi" bosma ilovasi — `window.UCAINote` — P22-7 da olib tashlangan va qayta qo'shilmaydi). `src/report/` AI qatlamini ham, `src/ui` ni ham bilmaydi (test).

**P22-7 da paydo bo'lgan savollar (tarix — yuqoridagi javoblar bilan yopilgan):** (1) deterministik manba taklifida builtin DRAFT shablonlar qatnashsinmi (hozir — ha, "qoralama shablondan" belgisi bilan; APPROVED shablon hozircha yo'q); (2) "Tushuntirish" bloki keyingi bosqichda bosma hisobotga ixtiyoriy ilova sifatida qo'shilsinmi; (3) umumiy kirishni aniqlashda hisobda kirish birligi ko'rsatilmagan bo'lsa belgi bo'yicha moslash (kirish birliklari uchun UI maydoni hali yo'q) — loyiha talqini; (4) "kalibrlanayotgan asbob" savoliga javobsiz qoralamani saqlash bloklangan — shundaymi.

**Qilinmagan:** server orqali chaqiruv (P15 dan keyin); PDF matnini ilova ichida ajratish (foydalanuvchi matnni o'zi qo'yadi yoki rasm / PDF ni "o'z kaliti" rejimida yuboradi); real API bilan sinov (CI da kalit yo'q — faqat mock); Firefox / Safari da qo'lda ko'rish.

### 13.2. Arxiv: P14 dagi "tasdiq kutadi" ro'yxati (2026-11-20) — 2026-11-30 qarorlari bilan yopilgan

**Amalga oshirishda paydo bo'lgan loyiha qarorlari — egasi tasdig'ini kutadi (`docs/RISKS.md` R-28):**

1. **MPE filtri (d va a).** Kalit so'zlar bo'yicha (uz / ru / en: MPE, "ruxsat etilgan xato", "допускаемая погрешность", "accuracy class" …) — taklif rad etiladi. `kind: 'specification'` ning o'zi rad etilmaydi (etalonning pasport xatosi — to'g'ri manba, etalon misollarda ham bor), lekin ogohlantirish bilan ko'rsatiladi: "bu kalibrlanayotgan asbobning o'z MPE si bo'lmasligi kerak". Filtr til bilimiga tayanadi — to'liq kafolat emas; ikkinchi himoya — linter X1.
2. **c) tushuntirish faqat GUM hisobi uchun** (joriy holat va uning natijasi). Regressiya, top-down, maxsus rejimlar, PT — keyingi bosqich (payload quruvchisi ularni holatsiz qo'llaydi, UI ulanmagan).
3. **Bosma ilova faqat GUM hisobotida**; hisob o'zgarsa tanlov bekor bo'ladi (eski izoh boshqa hisobga yopishmasin).
4. **Sana tekshiruvi:** sertifikat sanasi faqat `KK.OO.YYYY`, `KK/OO/YYYY`, `YYYY-OO-KK` ko'rinishida qabul qilinadi; oy nomi bilan yozilgan sana rad etiladi (taxmin qilinmaydi) — foydalanuvchi qo'lda kiritadi.
5. **Almashinuv yozuvi** (`ai_exchange`) 1 soat yashaydi; prompt matni (hujjat bilan) shu muddat davomida brauzer IndexedDB sida turadi (eksportga va auditga kirmaydi; olingach o'chiriladi).
6. **Nusxa-qo'y rejimida rasm:** ilova faqat matnli promptni beradi; rasmni foydalanuvchi AI ga o'zi biriktiradi. Rasmdan o'qilgan qiymatlarda manba parchasi dastur tomonidan tekshirilmaydi — oynada ogohlantirish.
7. **`fallbacks` (rad etilganda zaxira model) qo'shilmagan** — beta parametr; rad etilgan so'rov foydalanuvchiga ko'rsatiladi.

**Qilinmagan:** server orqali chaqiruv (P15 dan keyin); GUM dan boshqa rejimlar uchun tushuntirish; PDF matnini ilova ichida ajratish (foydalanuvchi matnni o'zi qo'yadi yoki rasm / PDF ni "o'z kaliti" rejimida yuboradi); real API bilan sinov (CI da kalit yo'q — faqat mock; Chromium da mock bilan tutun-testi o'tkazilgan); Firefox / Safari da qo'lda ko'rish.
