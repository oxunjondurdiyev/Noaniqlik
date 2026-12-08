# Shablonni APPROVED holatiga o'tkazish tartibi

> Qo'llanadi: `templates/builtin/*.json` va laboratoriya yaratgan har qanday shablon (format `uc-template/1`, [TEMPLATE_GUIDE](../TEMPLATE_GUIDE.md)).
> Asos: CLAUDE.md (yangi metrologik funksiya kamida bitta manbadan olingan test misolisiz birlashtirilmaydi; kutilgan qiymatlar faqat asl manbadan), egasi qarori Q-28d (APPROVED sharti — pastda), ISO/IEC 17025:2017 §7.2.2 (usul validatsiyasi), §7.11.2 (dasturiy ta'minot validatsiyasi).
> Holat oqimi: **DRAFT → REVIEWED → APPROVED**. Lokal rejimda rollar faqat ogohlantirish darajasida; to'liq nazorat — server bilan (P15).

> **Band identifikatorlari (P28):** har bir band barqaror ID ga ega (`C<bo'lim>.<tartib>`); ID qayta ishlatilmaydi, yangi band bo'lim oxiriga qo'shiladi. Tasdiqlash yozuvidagi `checklist` va paketlar shu ID lardan foydalanadi — ro'yxat shu fayldan o'qiladi (kodda nusxa yo'q). Qadamlar: **REVIEWED — C1.\***; **APPROVED — C2.\*, C3.\*, C4.\***.
> **Ichki shablonning APPROVED holati nimani anglatadi (egasi qarori Q-28b, 2026-12-08):** "platforma egasi tomonidan manba bilan tekshirilgan". Har bir laboratoriya o'z usulini baribir o'zi verifikatsiya qiladi (ISO/IEC 17025:2017 §7.2.1.5 — (unverified): standart repoda yo'q).
> **Verified misol asosi (egasi qarori Q-28d, 2026-12-08):** APPROVED uchun misol platformadan mustaqil, manbasi kuzatiladigan hisob bilan solishtirilgan bo'lishi kerak — laboratoriya Excel'i, standartning ishlangan misoli yoki qo'lda qilingan hisob; kirish ma'lumotlari namunaviy bo'lishi mumkin. Yozuvning APPROVED qadami izohida (`steps[].note`) asos turi va ma'lumot turi yoziladi: `asos: standard-worked-example | lab-excel | manual; ma'lumot: real | namunaviy` (bittadan tanlanadi; yo'q — `basis_missing`). Paket shu qiymatlarni ko'rsatadi (yozuv yo'q — "egasi kiritadi").
> **Nashr yili (egasi qarori Q-28c, 2026-12-08):** nashr yili noma'lum yoki standart ko'rsatilmagan shablon REVIEWED ga ham o'tkazilmaydi. Nashr yillarini faqat egasi kiritadi.

## 1. Laboratoriya standartning amaldagi nashrini tekshiradi

- [ ] **C1.1** Standart shifri, nashri (yili) va bandi `standards[]` ga yozildi (`edition`, `clause`).
- [ ] **C1.2** Model formulasi standartdagi formulaga mos (belgilar, ko'paytuvchilar, birliklar).
- [ ] **C1.3** Standart jadvallaridan olinadigan o'zgarmaslar (`constants[]`: α, f, k …) kiritildi va `ref` da jadval raqami ko'rsatildi.
- [ ] **C1.4** Shablonning har bir `openQuestions[]` savoliga javob yozildi; `blocking: true` savollar yopildi (savol olib tashlanadi yoki javob `sourceNote` ga yoziladi).
- [ ] **C1.5** Natijani yaxlitlash qoidasi (masalan "0,1 MPa gacha") hisobot qatlamida — noaniqlik byudjetiga kiritilmagan.
- [ ] **C1.6** Namunaning o'zgaruvchanligi `includeByDefault: false` bilan qolgan (mahsulot xossasi).
- [ ] **C1.7** **Bitta asbob korrelyatsiyasi (P04b):** asbob sertifikati umumiy (ofset/sezgirlik) va nuqtaga xos (nochiziqlilik, ekssentriklik, interpolyatsiya) qismlarga to'g'ri bo'lingan va u²(umumiy) + u²(nuqta) ≤ u²(sertifikat) (dastur ogohlantirishi yo'q), **yoki** `split: "unknown"` tanlangan va hisobotda konservativ chegara (r = 0 / r = 1) yozilgan ([TEMPLATE_GUIDE §8](../TEMPLATE_GUIDE.md#8-bitta-asbob-korrelyatsiyasi-p04b)).
- [ ] **C1.8** Kalibrlanayotgan asbobning MPE si / aniqlik klassi / toleransi noaniqlik manbai sifatida kiritilmagan (CLAUDE.md, metrologik qoidalar): paketdagi "MPE tekshiruvi" belgilagan manbalar ko'rib chiqildi; soha CALIBRATION bo'lsa "qaysi kirish — kalibrlanayotgan asbob?" savoliga javob yozuvda (`uutInput`).

## 2. Mustaqil hisob bilan solishtirish

- [ ] **C2.1** Platformadan mustaqil, manbasi kuzatiladigan hisob bilan solishtirilgan `verified` misol tanlandi (laboratoriya Excel'i, standartning ishlangan misoli yoki qo'lda qilingan hisob); kirish ma'lumotlari namunaviy bo'lishi mumkin. Asos turi va ma'lumot turi yozuvning APPROVED qadami izohida: `asos: standard-worked-example | lab-excel | manual; ma'lumot: real | namunaviy` (egasi qarori Q-28d, 2026-12-08).
- [ ] **C2.2** Shu misolning kirishlari (kirish qiymatlari, sertifikat U va k) bilan shablon bo'yicha hisob qilindi (hisob sahifasi → "Yig'indi noaniqlikni hisoblash").
- [ ] **C2.3** Farq (y, u_c, ν_eff, k, U): y, u_c, U — 1e-9 nisbiy (Excel bilan bir xil formulalar bo'lsa) yoki farq sababi yozildi (masalan Excel ν_B = 10⁹, `tests/cases/DISCREPANCIES.md` D-03).
- [ ] **C2.4** Korrelyatsiya savollariga (bitta asbob) javob misoldagi tartibga mos.

## 3. `tests/cases/*.json` ga `verified` misol qo'shish

- [ ] **C3.1** Excel fayl `tests/fixtures/` ga qo'yildi (yoki qo'lda hisob PDF/rasm sifatida — shaxsiy ma'lumotlarsiz).
- [ ] **C3.2** `tests/cases/<soha>/<id>.json` yaratildi: `status: "verified"`, `source.file`, `source.inputRefs` va har bir `expected.*.ref` — **katak havolasi** (`Varaq!C12`).
- [ ] **C3.3** `npm test` yashil; `docs/validation/rtm.map.json` dagi shablon talabi (REQ-TPW-NN; so'ng `node scripts/rtm.js --write`) `pending` → `verified`, test nomi bilan.

## 4. Imzolar

| Rol | Login yoki lavozim (F.I.Sh. emas) | Sana | Izoh |
|---|---|---|---|
| Bajaruvchi (shablon muallifi) | | | |
| Tekshiruvchi (REVIEWED) | | | |
| Tasdiqlovchi (APPROVED) | | | |

- [ ] **C4.1** Tekshiruvchi va tasdiqlovchi turli shaxslar (lokal rejimda dastur faqat ogohlantiradi; ichki shablonda `approve-template.js` bir xil `role` ni RAD ETADI — egasi qarori Q-28a, 2026-12-08).
- [ ] **C4.2** Holat o'tishlari "Kim" va "Sabab" bilan qilindi (laboratoriya shabloni — muharrirda; ichki shablon — `scripts/approve-template.js`, shablonning `history[]` ida) — laboratoriya shablonida audit jurnalida (`Ma'lumotlar: eksport / import / audit`) yozuvlar bor va xesh zanjiri butun.
- [ ] **C4.3** APPROVED dan keyin o'zgartirish faqat **yangi versiya** orqali (qulflangan bo'limlar: model, variants, constants, inputs, typeBSources, correlations, measurand).

## 5. Ichki (builtin) shablonlar: paket → yozuv → `approve-template.js` (P28)

Ichki shablonning holatini **faqat egasi** o'zgartiradi (egasi qarori 2026-12-08); oqim:

1. **Paket** — `docs/templates/approval/<id>.md` (avtomatik: `node scripts/approval-packet.js --write`; qo'lda tahrirlanmaydi, eskirgani `npm test` xatosi). Unda: xulosa (o'lchanuvchi, formula, kirishlar, B tur manbalari, korrelyatsiyalar, o'zgarmaslar), standartlar, avtomatik tekshiruvlar, shu ro'yxat bandlari, ochiq savollar, yozuv qoralamasi (`templateHash` bilan) va "REVIEWED / APPROVED ga tayyor" satrlari. Umumiy jadval — [`approval/README.md`](approval/README.md).
2. **Yozuv** — egasi `templates/approvals/<id>.json` ni to'ldiradi (format `uc-approval/1`, sxema `schemas/approval.schema.json`, namuna `templates/approvals/_example.json`): tasdiqlangan `standards[]` (shifr, nashr, band), `openQuestions[]` javoblari (uch tilda), `uutInput` (kalibrlashda), `verifiedCase` (APPROVED uchun), `steps[]` (`to`, `role`, `date`, `note`, `checklist`; APPROVED qadami `note` ida — verified misol asosi, Q-28d). Paket darajasidagi savollar (`P<n>` — `scripts/lib/approval-questions.js`; hozir SP-04 da P1: G1 fixture'ini standart matni bilan egasi solishtiradi) ham `openQuestions[]` da javoblanadi. **Repodagi yozuv = qo'llangan yozuv:** testlar har shablonning kutilgan holatini `templates/approvals/*.json` dan oladi (yozuv yo'q — DRAFT; bor — oxirgi qadamning `to` si), shuning uchun yozuv va `approve-template.js` natijasi bitta commit'da bo'ladi. **`role` — login yoki lavozim, F.I.Sh. emas**; izoh va javoblarda shaxsiy ma'lumot bo'lmaydi.
3. **Qo'llash** — `node scripts/approve-template.js <id> --dry-run` (faqat hisobot), so'ng `node scripts/approve-template.js <id>`. Skript yozuvda bor qadam(lar)ni mavjud `transition()` orqali qo'llaydi, nashr / bandni `standards[]` ga yozadi, javoblarni `sourceNote` ga ko'chiradi (javob berilgan savol `openQuestions` dan olinadi), so'ng `templates/validation/builtin.json` va paketlarni qayta yaratadi. Shablonga boshqa maydon qo'shilmaydi.

**Rad etish sabablari** (hech narsa yozilmaydi; hammasi birga ko'rsatiladi):

| Kod | Sabab |
|---|---|
| `schema` | yozuv sxemaga mos emas |
| `template_not_found`, `id_mismatch`, `version_mismatch` | shablon topilmadi / ID yoki versiya mos emas |
| `hash_mismatch` | `templateHash` shablon faylining joriy xeshiga mos emas |
| `template_invalid`, `result_invalid` | shablon (qo'llashdan oldin / keyin) `checkTemplate` dan o'tmaydi |
| `no_pending_step`, `bad_transition` | qo'llanadigan qadam yo'q / holat o'tishi tartibga zid (DRAFT → REVIEWED → APPROVED) |
| `checklist_unknown`, `checklist_incomplete`, `checklist_false` | noma'lum band / qadam bandlari to'liq emas / `false` band |
| `same_role` | tekshiruvchi va tasdiqlovchi `role` bir xil (Q-28a) |
| `question_unknown`, `blocking_open` | javob shablonda (va paket savollarida) yo'q savolga / `blocking` savol yopilmagan (paket savoli `P<n>` ham) |
| `no_standards`, `edition_missing` | standart ko'rsatilmagan / nashr yili bo'sh (Q-28c) |
| `uut_required`, `uut_unknown`, `mpe_source_uut` | kalibrlashda `uutInput` yo'q / noma'lum kirish / kalibrlanayotgan asbobga MPE belgili manba bog'langan |
| `beta_mode` | BETA rejim (mikrobiologiya — P19 gacha APPROVED mumkin emas) |
| `basis_missing` | APPROVED qadami izohida verified misol asosi yo'q: `asos: …; ma'lumot: …` (Q-28d) |
| `verified_case_missing`, `verified_case_not_linked`, `verified_case_not_verified`, `validation_not_verified` | APPROVED: `verifiedCase` yo'q / shu shablonga bog'lanmagan / `verified` emas / `templates/validation/builtin.json` da shablon "manba bilan mos" emas |

Laboratoriyaning o'z (brauzerdagi) shablonlari uchun mavjud muharrir oqimi o'zgarmagan.
