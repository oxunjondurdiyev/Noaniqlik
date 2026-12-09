# JCGM 101:2008 (GUM-S1, Monte-Karlo) — manba qaydnomasi

**Manba:** JCGM 101:2008 *Evaluation of measurement data — Supplement 1 to the "Guide to the expression of
uncertainty in measurement" — Propagation of distributions using a Monte Carlo method*, 1st ed., 2008.
Ekvivalent: ISO/IEC Guide 98-3/Suppl.1:2008.

**PDF repoda yo'q (egasi qarori 2026-12-09, P30).** © JCGM 2008–2012; JCGM hujjatlarining mualliflik shartlari
(BIPM sayti): hujjatni bepul yuklab olish va shaxsiy foydalanish mumkin, lekin uni boshqa joyda ommaga onlayn
tarqatish yozma ruxsatsiz taqiqlangan. Shu sababli PDF avval `docs/references/` da turgan bo'lsa ham olib tashlandi;
tekshiruvchi rasmiy nusxani BIPM saytidan (https://www.bipm.org/en/committees/jc/jcgm/publications) yuklab oladi. Bu qaydnoma — loyihada
ishlatilgan bandlar ro'yxati (qayta aytilgan, iqtibos emas). **Kutilgan sonlar shu yerda takrorlanmaydi** — ular
`tests/cases/<papka>/*.json` fayllarida, har birida `source.section` va `source.page` bilan.

## 1. Kodda tayanilgan bandlar

| Band | Loyihada nima uchun |
|---|---|
| §5.1, §5.7 | MCM ning qo'llanish sharti; LPU → MCM qaror qoidasi (P20, P24 — sifat mezonlari; son chegaralar — loyiha qarori) |
| §6.4 (6.4.3, 6.4.4.3, 6.4.8.1, 6.4.9.4, 6.4.9.7, 6.4.10) | kirish taqsimotlari: to'g'ri burchakli, trapetsiya, egri trapetsiya, t, eksponensial, ko'p o'lchovli Gauss |
| §7.5 (7.5.1, 7.5.2), §7.6, §7.7.2 | baho, standart noaniqlik, qamrov intervali (eng qisqa / simmetrik) |
| §7.9 (7.9.4) | adaptiv Monte-Karlo, n_dig |
| §8 (8.1.1, 8.1.3, 8.2) | LPU ni MCM bilan validatsiya qilish, δ va δ/5 |
| Annex C.3.3, C.4–C.6 | kengaytirilgan Wichmann–Hill generatori, normal / t / ko'p o'lchovli Gauss namunalari |

## 2. Testlardagi ishlangan misollar (`tests/cases/jcgm101/`)

| Misol | Band / jadval | Bet |
|---|---|---|
| `jcgm101-9-2-2-*` | 9.2.2, Table 2 (additiv model, normal kirishlar) | 35–37 |
| `jcgm101-9-2-3-*` | 9.2.3, Table 3 (bir xil kenglikdagi to'g'ri burchakli kirishlar) | 37–38 |
| `jcgm101-9-2-4-*` | 9.2.4, Table 4 (turli kenglikdagi to'g'ri burchakli kirishlar) | 38 |
| `jcgm101-9-3-*` | 9.3 (9.3.2.2, 9.3.2.6), Table 5–6 — massa kalibrlash | 39–41 |
| `jcgm101-9-4-*` | 9.4 (9.4.2.1.4, 9.4.3.1.3), Table 8–9 — mikroto'lqin quvvat o'lchagichida taqqoslash yo'qotishi (nochiziqli model, r = 0 / 0,9) | 43–48 |
| `jcgm101-9-5-*` | 9.5.2–9.5.4, Table 10–11 — kalibrlangan uzunlik o'lchovi | 51–55 |
