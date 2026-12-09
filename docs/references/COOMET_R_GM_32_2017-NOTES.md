# COOMET R/GM/32:2017 — manba qaydnomasi (M1a tekshiruvi)

**Manba:** COOMET R/GM/32:2017 "Calibration of measuring instruments. Algorithms of processing measurement results
and uncertainty evaluation" (rus tilidagi asl nashr va inglizcha tarjima). TC 1.1 da kelishilgan va COOMET
qo'mitasining 27-yig'ilishida tasdiqlangan (2017).

**PDF repoda yo'q.** Egasi 2026-12-09 da ruscha va inglizcha nusxani taqdim etdi. Qayta tarqatish shartlari
aniqlanmaguncha hujjat repoga, `tests/` ga, issue / PR matniga qo'yilmaydi — faqat shu qaydnoma (band raqami va
qayta aytilgan mazmun, iqtibos emas). Tekshiruvchi hujjatni COOMET saytidan yoki egasidan oladi. Band raqamlari
ruscha va inglizcha nusxada bir xil.

## 1. Kodda havola qilingan bandlar

| Kod / hujjat | Band | Mazmuni (qayta aytilgan) | Kod bilan solishtiruv |
|---|---|---|---|
| `src/engine/typeA.js::typeAx` usul 1 | §5.3.2, formula (3) | A tur: m ta mustaqil kuzatuv o'rtachasi; u = S/√m, S — (m − 1) maxrajli | Mos (JCGM 100 §4.2.3 bilan bir xil) |
| `typeA.js::typeAx` usul 3 ("COOMET kichik tanlama") | **§5.3.3, formula (4)** | m kichik (**10 dan kam**) bo'lsa (3) o'rniga **tavsiya etiladi**: u = √((m − 1)/(m − 3)) · S/√m | **Mos.** Formula aynan shu. m ≤ 3 da ifoda aniqlanmagan — kodda n ≥ 4 sharti (`coomet_small` → 1-usul) shundan kelib chiqadi; COOMET pastki chegarani alohida yozmaydi |
| `typeA.js::typeAx` usul 2 | §5.3.4 | m kichik va jarayon statistik nazoratda bo'lsa — oldindan ma'lum takrorlanuvchanlik o'rtacha kvadratik og'ishi σᵢ bilan u = σᵢ/√m | Mos (kod havolasi JCGM 100 §4.2.4) |
| usul 3 da ν = ∞ | §5.6.3–5.6.5 | COOMET erkinlik darajalari / Welch–Satterthwaite ishlatmaydi: normal deb faraz qilinsa yoki ma'lumot bo'lmasa k = 2 (P ≈ 0,95); §5.6.5 — ikki ustun manba (etalon va tarqoqlik) bo'lsa va A tur (4) bilan baholansa, **k = 2 yuqoridan baho** | **Loyiha talqini:** ν = ∞ → k = t(∞) — COOMET dagi "(4) + k = 2" bilan mos keladi; manbada ν yozilmagan |
| `conformity.js::multiPointCoverage`, `report/summary.js`, `js/points.js` | **§5.7.3** | O'lchash vositalari va ko'p qiymatli o'lchovlar uchun qamrov koeffitsiyenti k kalibrlanayotgan diapazonning barcha nuqtalari uchun **bir xil** qabul qilinadi | "Bir xil k" — mos. **"Eng katta k" ni tanlash — loyiha talqini** (manba qaysi k ekanini aytmaydi) |
| linter X1 `x1_mpe_in_budget` | §8.3.1 | Vositalarni kalibrlashdagi odatiy noaniqlik manbalari ro'yxati (etalon va kalibrlanayotgan vositaning tasodifiy xatolari, etalon kalibrlash tavsifining noaniqligi, nobarqarorlik, nochiziqlilik, yaxlitlash, interpolyatsiya, muhit bir jinsli emasligi, ta'sir kattaliklari farqi) | Ro'yxatda kalibrlanayotgan vositaning **ruxsat etilgan xatosi yo'q** — X1 qoidasi bilan mos (to'g'ridan-to'g'ri taqiq emas, manbalar ro'yxati) |

## 2. Manbada YO'Q narsalar (kodda boshqa manbaga tayanadi)

- **↑/↓ o'qishlar, yo'nalish ichidagi birlashtirilgan s (ν = n − 2) va histerezis h = |x̄↓ − x̄↑|** — COOMET R/GM/32 da
  bunday algoritm yo'q. Histerezis faqat §7.1 dagi harorat kalibratori misolida (S11, EA-4/02 dan) tuzatmalar
  ro'yxatida tilga olinadi. Kod havolasi — JCGM 100:2008 §4.2.8 (birlashtirilgan s_p); `excel-term-p1…p5` bilan
  verified (REQ-GUM-003). Loyiha yo'riqnomasidagi "M1a — COOMET … ↑/↓, histerezis" yozuvi manbaga mos emas.
- **Formula (4) uchun sonli ishlangan misol yo'q** (§7–§8 dagi misollar EA-4/02 dan olingan va (4) ni ishlatmaydi).
  Shuning uchun test — mustaqil qo'lda hisob (`tests/engine/coomet.test.js`).
- **"m ≥ 10 da (4) ishlatilmasin" qoidasi kodda yo'q** — manba (4) ni faqat m < 10 uchun tavsiya qiladi; dastur
  usul 3 ni m ≥ 10 da ham qo'llaydi (ogohlantirishsiz). Yangi ogohlantirish — egasi qarori bilan.

## 3. Boshqa bandlar (hozir kodda ishlatilmaydi)

- §9.2 — vosita ko'rsatishi takrorlanuvchanligini baholash: m ≥ 20, Grubbs mezoni (1 % ahamiyatlilik), S_r ning nisbiy noaniqligi
  (taxminiy formula) va χ²(m − 1) kvantillari bilan kengaytirilgan noaniqligi.
- §5.4.8 — korrelyatsiyani baholash; §5.6.2 — Monte-Karlo bilan k; Appendix A — eng kichik kvadratlar.
