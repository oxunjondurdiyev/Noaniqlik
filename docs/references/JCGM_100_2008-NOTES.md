# JCGM 100:2008 (GUM) — manba qaydnomasi

**Manba:** JCGM 100:2008 *Evaluation of measurement data — Guide to the expression of uncertainty in measurement*
(GUM 1995 with minor corrections), 1st ed., September 2008. Ekvivalent: ISO/IEC Guide 98-3:2008.

**PDF repoda yo'q (egasi qarori 2026-12-09, P30).** © JCGM 2008–2012; JCGM hujjatlarining mualliflik shartlari
(BIPM sayti): hujjatni bepul yuklab olish va shaxsiy foydalanish mumkin, lekin uni boshqa joyda ommaga onlayn
tarqatish yozma ruxsatsiz taqiqlangan. Shu sababli PDF avval `docs/references/` da turgan bo'lsa ham olib tashlandi;
tekshiruvchi rasmiy nusxani BIPM saytidan (https://www.bipm.org/en/committees/jc/jcgm/publications) yuklab oladi. Bu qaydnoma — loyihada
ishlatilgan bandlar ro'yxati (qayta aytilgan, iqtibos emas). **Kutilgan sonlar shu yerda takrorlanmaydi** — ular
`tests/cases/<papka>/*.json` fayllarida, har birida `source.section` va `source.page` bilan.

## 1. Kodda tayanilgan bandlar

| Band | Loyihada nima uchun |
|---|---|
| §4.1.1, §4.2, §4.3 (4.3.3, 4.3.7, 4.3.10) | model, A tur (s/√n), B tur bo'luvchilari (to'g'ri burchakli, uchburchak, trapetsiya) |
| §5.1.2 (+ Note — 2-tartibli hadlar), §5.1.3 | sezgirlik koeffitsiyentlari, LPU; o'lchamlik (birliklar) tekshiruvi |
| §5.2.2, §5.2.3 | korrelyatsiyalangan kirishlar (2cᵢcⱼu(xᵢ)u(xⱼ)r) |
| §6.2.1, §6.3 | kengaytirilgan noaniqlik U = k·u_c |
| §7.2.6 | natijani yozish va yaxlitlash (ko'pi bilan 2 qiymatli raqam — ILAC P14 §5 bilan birga) |
| Annex G.4 (G.4.1 Note 1), G.6 | Welch–Satterthwaite, ν_eff kasr bo'lganda qoida, k = t_P(ν_eff) |

## 2. Testlardagi ishlangan misollar (`tests/cases/jcgm100/`)

| Misol | Band / jadval | Bet |
|---|---|---|
| `jcgm100-h1` | Annex H.1 (H.1.2–H.1.6), Table H.1 — uzunlik o'lchovi kalibrlash | 79–84 |
| `jcgm100-h1-2nd` | H.1.7 — 2-tartibli hadlar; §5.1.2 Note | 84 |
| `jcgm100-h2-R`, `-X`, `-Z`, `-h2-vector` | Annex H.2, Table H.2 (kirish), Table H.3 (natija va r, 1-yondashuv) | 85–87 |
| `jcgm100-h3` | Annex H.3: H.3.3, Table H.6, H.3.4 — termometr kalibrlash (OLS) | 89–92 |
