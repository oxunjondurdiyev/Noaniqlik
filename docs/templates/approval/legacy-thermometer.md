# Tasdiqlash paketi: legacy-thermometer — Manometrik/bimetall termometr (5 nuqta)

> **AVTOMATIK YARATILGAN — qo'lda tahrirlanmaydi.** Yaratish: `node scripts/approval-packet.js --write`. Eskirgan yoki qo'lda o'zgartirilgan fayl `npm test` da xato beradi.
> **APPROVED ma'nosi (egasi qarori Q-28b, 2026-12-08):** ichki shablonning APPROVED holati — "platforma egasi tomonidan manba bilan tekshirilgan". Har bir laboratoriya o'z usulini baribir o'zi verifikatsiya qiladi (ISO/IEC 17025:2017 §7.2.1.5 — (unverified): standart repoda yo'q).

| Maydon | Qiymat |
|---|---|
| Shablon | `templates/builtin/legacy-thermometer.json` |
| Versiya | `1.0.0` |
| Holat | **DRAFT** |
| Soha | CALIBRATION / calibration |
| Rejim | `GUM_BOTTOM_UP` |
| Kelib chiqishi | namuna (`origin: example`) |
| `templateHash` (RFC 8785 → SHA-256) | `2c76e489c93c6c5e50d5ec68fe8dec19f2e484d683df74d0c13268ef5e48b5ee` |

## 1. Xulosa

- **O'lchanuvchi:** `Cv` — Termometrga tuzatma; birlik: `°C`
- **Manba izohi (`sourceNote`):** P03 dagi src/data/presets.js shablonidan o'zgarishsiz ko'chirilgan (P04). Ma'lumot manbasi: tests/fixtures/Noaniqlik_hisobi_termometr_MS-MK-3.xlsx (o'quv namunasi, real laboratoriya ma'lumoti emas).
- **Havola (`ref`):** `src/data/presets.js (P03) — thermometer`

### Formula

O'qiladigan ko'rinish — katalogdagi bilan bir xil funksiya (`formulaHTML`, dvigatelning `tokenize` orqali); manba matni o'zgarmagan.

| Qayerda | O'qiladigan ko'rinish | Matn ekvivalenti | Manba matni (shablonda) |
|---|---|---|---|
| model | Cv = Te + Ce − Tv | `Cv = Te + Ce − Tv` | `Cv = Te + Ce - Tv` |

### Kirishlar va birliklar

| Belgi | Nomi | Birlik | Turi | A tur usuli |
|---|---|---|---|---|
| `Te` | Etalon termometr ko'rsatishi | — | observation | — |
| `Tv` | Kalibrlanayotgan termometr ko'rsatishi | — | observation | 1 |
| `Ce` | Etalon qiymati / tuzatma | — | reference | — |

### B tur manbalari

| ID | Kirish | Nomi | Taqsimot | Turi (`kind`) | `includeByDefault` | Asbob / ulush |
|---|---|---|---|---|---|---|
| `Te_1` | `Te` | Etalon ko'rsatkichi ajratish qobiliyati | `resol` | resolution | true | — |
| `Te_2` | `Te` | O'lchash qurilmasi (ko'prik) xatosi | `rect` | specification | true | — |
| `Te_3` | `Te` | Etalon dreyfi | `rect` | drift | true | — |
| `Te_4` | `Te` | Vanna barqarorligi | `rect` | drift | true | — |
| `Te_5` | `Te` | Vanna bir jinsliligi | `rect` | environment | true | — |
| `Te_6` | `Te` | Botirish / issiqlik o'tkazish | `rect` | environment | true | — |
| `Ce_7` | `Ce` | Etalon sertifikati (Ue, k = 2) | `normal` | certificate | true | — |
| `Tv_8` | `Tv` | Termometr shkalasini interpolyatsiya dv/(2·nI) | `rect` | other | true | — |

### Korrelyatsiyalar

Shablonda korrelyatsiya ko'rsatilmagan.

## 2. Standartlar

**Standart ko'rsatilmagan — egasi kiritadi** (yozuvning `standards[]` ida; Q-28c: standartsiz shablon REVIEWED ga ham o'tkazilmaydi).

## 3. Avtomatik tekshiruvlar

| Tekshiruv | Natija | Tafsilot |
|---|---|---|
| `checkTemplate` — xatolar | avtomatik — o'tdi | xato yo'q |
| `checkTemplate` — ogohlantirishlar | avtomatik — o'tdi | ogohlantirish yo'q |
| MPE tekshiruvi (`src/templates/mpe.js`) — kalibrlanayotgan asbob MPE si manba emas | avtomatik — **o'tmadi** | soha — kalibrlash; belgili manbalar: `Te_2` (kirish `Te`, specification). Javob kerak: "qaysi kirish — kalibrlanayotgan asbob?" (yozuvda `uutInput`); o'sha kirishga bog'langan belgili manba bo'lsa — yozuv rad etiladi |
| Birlik izchilligi | avtomatik — **o'tmadi** | kirish birligi ko'rsatilmagan: Te, Tv, Ce |
| "Manba bilan mos" holati (`templates/validation/builtin.json`) | avtomatik — o'tdi | verified — Noaniqlik_hisobi_termometr_MS-MK-3.xlsx; Nuqta_1, Nuqta_2, Nuqta_3, Nuqta_4, Nuqta_5; Δ = 0.00087; ma'lum farq: D-03 |
| Bog'langan verified misollar (`scripts/lib/template-cases.js`) | avtomatik — o'tdi | `excel-term-p1` — verified (`tests/cases/excel/excel-term-p1.json`); `excel-term-p2` — verified (`tests/cases/excel/excel-term-p2.json`); `excel-term-p3` — verified (`tests/cases/excel/excel-term-p3.json`); `excel-term-p4` — verified (`tests/cases/excel/excel-term-p4.json`); `excel-term-p5` — verified (`tests/cases/excel/excel-term-p5.json`) |
| Verified misol asosi (Q-28d; yozuvning APPROVED qadami izohidan) | egasi kiritadi | asos turi: **egasi kiritadi**; ma'lumot: **egasi kiritadi** — ruxsat etilgan: asos — `standard-worked-example` / `lab-excel` / `manual`; ma'lumot — `real` / `namunaviy` |
| BETA rejim | avtomatik — o'tdi | BETA emas |

## 4. Egasi to'ldiradigan bandlar

Bandlar — [APPROVAL_CHECKLIST](../APPROVAL_CHECKLIST.md) dan (ID bilan). Har biri yozuvning `steps[].checklist` ida: `true` / `false` / `"n/a"`.

### §1 — standartning amaldagi nashri (REVIEWED)

| ID | Band | Holat |
|---|---|---|
| C1.1 | Standart shifri, nashri (yili) va bandi `standards[]` ga yozildi (`edition`, `clause`). | egasi tasdiqlaydi |
| C1.2 | Model formulasi standartdagi formulaga mos (belgilar, ko'paytuvchilar, birliklar). | egasi tasdiqlaydi |
| C1.3 | Standart jadvallaridan olinadigan o'zgarmaslar (`constants[]`: α, f, k …) kiritildi va `ref` da jadval raqami ko'rsatildi. | egasi tasdiqlaydi |
| C1.4 | Shablonning har bir `openQuestions[]` savoliga javob yozildi; `blocking: true` savollar yopildi (savol olib tashlanadi yoki javob `sourceNote` ga yoziladi). | egasi tasdiqlaydi |
| C1.5 | Natijani yaxlitlash qoidasi (masalan "0,1 MPa gacha") hisobot qatlamida — noaniqlik byudjetiga kiritilmagan. | egasi tasdiqlaydi |
| C1.6 | Namunaning o'zgaruvchanligi `includeByDefault: false` bilan qolgan (mahsulot xossasi). | egasi tasdiqlaydi |
| C1.7 | **Bitta asbob korrelyatsiyasi (P04b):** asbob sertifikati umumiy (ofset/sezgirlik) va nuqtaga xos (nochiziqlilik, ekssentriklik, interpolyatsiya) qismlarga to'g'ri bo'lingan va u²(umumiy) + u²(nuqta) ≤ u²(sertifikat) (dastur ogohlantirishi yo'q), **yoki** `split: "unknown"` tanlangan va hisobotda konservativ chegara (r = 0 / r = 1) yozilgan ([TEMPLATE_GUIDE §8](../TEMPLATE_GUIDE.md#8-bitta-asbob-korrelyatsiyasi-p04b)). | egasi tasdiqlaydi |
| C1.8 | Kalibrlanayotgan asbobning MPE si / aniqlik klassi / toleransi noaniqlik manbai sifatida kiritilmagan (CLAUDE.md, metrologik qoidalar): paketdagi "MPE tekshiruvi" belgilagan manbalar ko'rib chiqildi; soha CALIBRATION bo'lsa "qaysi kirish — kalibrlanayotgan asbob?" savoliga javob yozuvda (`uutInput`). | egasi tasdiqlaydi |

### §2 — real hisob bilan solishtirish (APPROVED)

| ID | Band | Holat |
|---|---|---|
| C2.1 | Platformadan mustaqil, manbasi kuzatiladigan hisob bilan solishtirilgan `verified` misol tanlandi (laboratoriya Excel'i, standartning ishlangan misoli yoki qo'lda qilingan hisob); kirish ma'lumotlari namunaviy bo'lishi mumkin. Asos turi va ma'lumot turi yozuvning APPROVED qadami izohida: `asos: standard-worked-example \| lab-excel \| manual; ma'lumot: real \| namunaviy` (egasi qarori Q-28d, 2026-12-08). | egasi tasdiqlaydi |
| C2.2 | Shu misolning kirishlari (kirish qiymatlari, sertifikat U va k) bilan shablon bo'yicha hisob qilindi (hisob sahifasi → "Yig'indi noaniqlikni hisoblash"). | egasi tasdiqlaydi |
| C2.3 | Farq (y, u_c, ν_eff, k, U): y, u_c, U — 1e-9 nisbiy (Excel bilan bir xil formulalar bo'lsa) yoki farq sababi yozildi (masalan Excel ν_B = 10⁹, `tests/cases/DISCREPANCIES.md` D-03). | egasi tasdiqlaydi |
| C2.4 | Korrelyatsiya savollariga (bitta asbob) javob misoldagi tartibga mos. | egasi tasdiqlaydi |

### §3 — `verified` misol (APPROVED)

| ID | Band | Holat |
|---|---|---|
| C3.1 | Excel fayl `tests/fixtures/` ga qo'yildi (yoki qo'lda hisob PDF/rasm sifatida — shaxsiy ma'lumotlarsiz). | egasi tasdiqlaydi |
| C3.2 | `tests/cases/<soha>/<id>.json` yaratildi: `status: "verified"`, `source.file`, `source.inputRefs` va har bir `expected.*.ref` — **katak havolasi** (`Varaq!C12`). | egasi tasdiqlaydi |
| C3.3 | `npm test` yashil; `docs/validation/rtm.map.json` dagi shablon talabi (REQ-TPW-NN; so'ng `node scripts/rtm.js --write`) `pending` → `verified`, test nomi bilan. | egasi tasdiqlaydi |

### §4 — imzolar (APPROVED)

| ID | Band | Holat |
|---|---|---|
| C4.1 | Tekshiruvchi va tasdiqlovchi turli shaxslar (lokal rejimda dastur faqat ogohlantiradi; ichki shablonda `approve-template.js` bir xil `role` ni RAD ETADI — egasi qarori Q-28a, 2026-12-08). | egasi tasdiqlaydi |
| C4.2 | Holat o'tishlari "Kim" va "Sabab" bilan qilindi (laboratoriya shabloni — muharrirda; ichki shablon — `scripts/approve-template.js`, shablonning `history[]` ida) — laboratoriya shablonida audit jurnalida (`Ma'lumotlar: eksport / import / audit`) yozuvlar bor va xesh zanjiri butun. | egasi tasdiqlaydi |
| C4.3 | APPROVED dan keyin o'zgartirish faqat **yangi versiya** orqali (qulflangan bo'limlar: model, variants, constants, inputs, typeBSources, correlations, measurand). | egasi tasdiqlaydi |

### Ochiq savollar

Ochiq savol yo'q.

### Yozuv qoralamasi

Egasi `templates/approvals/legacy-thermometer.json` ga ko'chirib to'ldiradi (bo'sh satr va `null` — sxemadan o'tmaydi: to'ldirilmaguncha yozuv rad etiladi). `role` — **login yoki lavozim, F.I.Sh. emas**. APPROVED uchun `verifiedCase` va ikkinchi qadam (`to: "APPROVED"`, bandlar C2.1, C2.2, C2.3, C2.4, C3.1, C3.2, C3.3, C4.1, C4.2, C4.3) qo'shiladi; APPROVED qadamining `note` ida verified misol asosi yoziladi (Q-28d): `asos: standard-worked-example | lab-excel | manual; ma'lumot: real | namunaviy`; REVIEWED qo'llangach `templateHash` yangilangan paketdan olinadi.

```json
{
  "schemaVersion": "uc-approval/1",
  "templateId": "legacy-thermometer",
  "templateVersion": "1.0.0",
  "templateHash": "2c76e489c93c6c5e50d5ec68fe8dec19f2e484d683df74d0c13268ef5e48b5ee",
  "uutInput": "",
  "standards": [],
  "openQuestions": [],
  "steps": [
    {
      "to": "REVIEWED",
      "role": "",
      "date": "",
      "note": "",
      "checklist": {
        "C1.1": null,
        "C1.2": null,
        "C1.3": null,
        "C1.4": null,
        "C1.5": null,
        "C1.6": null,
        "C1.7": null,
        "C1.8": null
      }
    }
  ]
}
```

## 5. Yakun

- **REVIEWED ga tayyor:** yo'q — standart ko'rsatilmagan (Q-28c) — egasi yozuvda kiritadi; kalibrlash: "qaysi kirish — kalibrlanayotgan asbob?" javobi kerak (yozuvda `uutInput`)
- **APPROVED ga tayyor:** yo'q — standart ko'rsatilmagan (Q-28c) — egasi yozuvda kiritadi; kalibrlash: "qaysi kirish — kalibrlanayotgan asbob?" javobi kerak (yozuvda `uutInput`)

Qo'llash: `node scripts/approve-template.js legacy-thermometer --dry-run`, so'ng `--dry-run` siz. Holatni faqat egasi o'zgartiradi.
