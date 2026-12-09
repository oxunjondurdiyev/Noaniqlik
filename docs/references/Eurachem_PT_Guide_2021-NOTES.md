# Eurachem "Selection, Use and Interpretation of PT Schemes" (3rd ed., 2021) — manba qaydnomasi (P30)

**Manba:** B. Brookman, I. Mann (eds.), Eurachem Guide "Selection, Use and Interpretation of Proficiency Testing (PT)
Schemes", 3rd edition, 2021 (EEE-PT Working Group). Bepul: <https://www.eurachem.org>.

**PDF repoda yo'q.** Mualliflik huquqi mualliflarga tegishli; qayta nashr bo'yicha murojaat — Eurachem kotibiyatiga.
Egasi 2026-12-09 da PDF ni taqdim etdi; qaydlar shu nusxa bilan solishtirib yozilgan (qayta aytilgan, iqtibos emas).

## 1. Ballar va chegaralar (`src/engine/pt/index.js`)

| Band | Mazmuni (qayta aytilgan) | Kod |
|---|---|---|
| §7.2.4 a) (p. 16) | z = (x_i − x_pt)/σ_pt; noaniqliklar hisobga olinmaydi. | `ptScores` — `z` |
| §7.2.4 b) (p. 16–17) | z′ = (x_i − x_pt)/√(σ_pt² + u²(x_pt)) — tayinlangan qiymat noaniqligi haqida xavotir bo'lsa. | `zPrime` |
| §7.2.4 c) (p. 17) | ζ = (x_i − x_pt)/√(u²(x_i) + u²(x_pt)). | `zeta` |
| §7.2.4 d) (p. 17) | E_n = (x_i − x_pt)/√(U²(x_i) + U²(x_pt)); izoh: ISO 13528 ga ko'ra kengaytirilgan noaniqliklar bir xil k va ν bo'lmasa talqin izchil emas. | `En` |
| §7.2.4 (p. 17) | z, z′, ζ: \|ball\| ≤ 2,0 — qoniqarli; 2,0 < \|ball\| < 3,0 — shubhali (ogohlantirish); \|ball\| ≥ 3,0 — qoniqarsiz (harakat signali). | `PT_LIMITS = { warn: 2, action: 3 }`, `verdictOf` |
| §7.2.4 (p. 18) | E_n: \|E_n\| ≤ 1,0 — qoniqarli bo'lishi mumkin; \|E_n\| > 1,0 — qoniqarsiz bo'lishi mumkin. | `PT_LIMITS.en = 1` |
| §7.2.6 (p. 18) | u(x_pt) < 0,3·σ_pt bo'lsa tayinlangan qiymat noaniqligi e'tiborsiz (ISO 13528 ga havola); aks holda provayder z′, ζ yoki E_n dan foydalanishi mumkin. | `PT_UXPT_RATIO = 0.3`, `pt_uxpt_large` |

Chegaradagi qiymat (\|z\| = 2,0; \|E_n\| = 1,0) — qoniqarli: Guide bilan mos (R-26 #1 qarori ham shunday).

**Sonli misol yo'q** — Guide formulalar va talqinni beradi, ishlangan raqamli misol yo'q. Shuning uchun
`tests/engine/pt.test.js` mustaqil qo'lda hisob bo'lib qoladi. ISO 13528:2022 (pullik) — Annex E.4 bilan solishtirilgan (`tests/engine/pt-iso13528.test.js`); |E_n| = 1 chegarasida ISO bilan farq — D-28.
