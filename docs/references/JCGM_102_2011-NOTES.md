# JCGM 102:2011 (GUM-S2, ko'p chiqishli modellar) — manba qaydnomasi

**Manba:** JCGM 102:2011 *Evaluation of measurement data — Supplement 2 to the "Guide to the expression of
uncertainty in measurement" — Extension to any number of output quantities*, 1st ed., 2011.
Ekvivalent: ISO/IEC Guide 98-3/Suppl.2:2011.

**PDF repoda yo'q (egasi qarori 2026-12-09, P30).** © JCGM 2008–2012; JCGM hujjatlarining mualliflik shartlari
(BIPM sayti): hujjatni bepul yuklab olish va shaxsiy foydalanish mumkin, lekin uni boshqa joyda ommaga onlayn
tarqatish yozma ruxsatsiz taqiqlangan. Shu sababli PDF avval `docs/references/` da turgan bo'lsa ham olib tashlandi;
tekshiruvchi rasmiy nusxani BIPM saytidan (https://www.bipm.org/en/committees/jc/jcgm/publications) yuklab oladi. Bu qaydnoma — loyihada
ishlatilgan bandlar ro'yxati (qayta aytilgan, iqtibos emas). **Kutilgan sonlar shu yerda takrorlanmaydi** — ular
`tests/cases/<papka>/*.json` fayllarida, har birida `source.section` va `source.page` bilan.

## 1. Kodda tayanilgan bandlar

| Band | Loyihada nima uchun |
|---|---|
| §5.3.2 | ko'p o'lchovli t-taqsimot (juftlangan A tur kuzatuvlari) |
| §6.2 (6.2.1.3) | vektor LPU: U_y = C·U_x·Cᵀ |
| §6.3 (6.3.1.2, 6.3.1.3, 6.3.1.5) | oshkormas (implicit) model, C_y·C = C_x |
| §6.5 (6.5.2.3) | qamrov sohasi: ellipsoid (k_p² = χ²) va to'g'ri burchakli soha |
| §7 (7.4, 7.7.2, 7.7.4, 7.8.3) | ko'p o'lchovli MCM, soha, eng kichik soha (m = 2), adaptiv usul |
| §8.3 | LPU ni MCM bilan validatsiya qilish |
| Annex B | U_y ni oshkormas modelda hisoblash (B.1 a–j) |

## 2. Testlardagi ishlangan misollar (`tests/cases/jcgm102/`)

| Misol | Band / jadval | Bet |
|---|---|---|
| `jcgm102-9-2-2-*` | 9.2.2, Table 3 (additiv model); validatsiya — 9.2.2.8 | 36 |
| `jcgm102-9-2-3-*` | 9.2.3, Table 4; validatsiya — 9.2.3.4 | 39 |
| `jcgm102-9-2-4-*` | 9.2.4, Table 5; validatsiya — 9.2.4.4 | 41 |
| `jcgm102-9-3-*` | 9.3.2, Table 6 (r = 0); 9.3.3.2, Table 7 (r = 0,9) — dekart koordinatalardan qutb koordinatalariga o'tkazish | 44–45 |
| `jcgm102-9-4-*` | 9.4 (9.4.2.4), Table 8, Table 11 — qarshilik va reaktivlikni bir vaqtda o'lchash (juftlangan kuzatuvlar) | 52–54 |
| `jcgm102-9-5-2-single`, `-9-5-3-several` | 9.5.2–9.5.3, Table 12–16, Eq. (31)–(32) — qarshilik termometri bilan Selsiy harorati (oshkormas model) | 55–57 |

Manbadagi bosma xato: §9.5.2.6 — `tests/cases/DISCREPANCIES.md` D-21.
