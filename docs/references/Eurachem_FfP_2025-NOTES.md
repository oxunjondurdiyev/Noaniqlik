# Eurachem "The Fitness for Purpose of Analytical Methods" (3rd ed., 2025) — manba qaydnomasi (P30)

**Manba:** Eurachem Guide "The Fitness for Purpose of Analytical Methods — A Laboratory Guide to Method Validation and
Related Topics", 3rd edition, 2025 (sahifa kolontituli "MV 2025"). Bepul: <https://www.eurachem.org>.
Avvalgi havola — 2-nashr (2014) §6.2; 2025 nashrida LOD / LOQ — §5.3.

**PDF repoda yo'q.** Mualliflik huquqi hujjat mualliflariga tegishli; har qanday ko'rinishda qayta nashr qilish
bo'yicha murojaat Eurachem kotibiyatiga yuboriladi — ruxsat olinmagan, shuning uchun faqat shu qaydnoma. Egasi 2026-12-09 da
PDF ni taqdim etdi; qaydlar shu nusxa bilan solishtirib yozilgan (qayta aytilgan, iqtibos emas).

## 1. LOD / LOQ (`src/engine/validation/lod.js::lodFromBlank`)

| Band | Mazmuni (qayta aytilgan) | Kod |
|---|---|---|
| §5.3.2, Figure 4 (p. 32–33) | s₀ — nolga yaqin namunaning m ta takroriy natijasi standart og'ishi (takrorlanuvchanlik sharoitida). Rutinada n ta takror o'rtachasi berilsa — s₀/√n. Blank tuzatmasi qo'llansa — s₀·√(1/n + 1/n_b) (n_b — blank kuzatuvlari soni). Oraliq aniqlik sharoitidagi s uchun blank tuzatmasi kerak emas. | `s0Prime` |
| §5.3.2 (p. 32) | m odatda 6–15, ko'pincha 10 takror. | — |
| §5.3.3, Quick Reference 3 (p. 34) | LOD = 3·s′₀ (taxminiy "3s" yondashuvi). Signal sohasida — blank signali + 3·s. | `LOD_FACTOR = 3` |
| Annex B (p. 64) | 3 ko'paytuvchisi: 1,65 + 1,65 = 3,30 (α = β = 0,05, bir tomonlama) → "3s" ga yaxlitlangan. | — |
| §5.3.4, Quick Reference 4 (p. 34–35) | LOQ = k_Q·s′₀; IUPAC standarti k_Q = 10 (≈ 10 % RSD); 5 yoki 6 ham ishlatiladi (≈ 20 % / 17 % RSD). | `LOQ_FACTOR_DEFAULT = 10`, `kQ` |
| §5.3.5.1 (p. 35–36) | Muqobil usullar: oraliq aniqlik, ISO 11843-2 (asbob LOD — kalibrlash egri chizig'idan). | — |

**Kalibrlash grafigi usuli** (LOD = 3,3·s_y/x / b; LOQ = 10·s_y/x / b — `lodFromCalibration`) bu Guide da **berilmagan**
(faqat ISO 11843-2 ga havola) — manbasi ICH Q2, repoda yo'q → `unverified` qoladi.

## 2. Sonli misol — Example 4 (§5.3.2, p. 32) → `tests/engine/validation.test.js`

Blank namuna, m = 10 mustaqil o'lchash (takrorlanuvchanlik): o'rtacha 2 mg/kg, **s₀ = 1 mg/kg**.

| Holat | n | n_b | s′₀ (manba) |
|---|---|---|---|
| Case 1 | 1 | 1 | 1·√2 = **1.4 mg/kg** |
| Case 2 | 2 | 2 | **1 mg/kg** |

Misol LOD / LOQ sonini bermaydi — ular Quick Reference 3, 4 formulasi orqali tekshiriladi.
