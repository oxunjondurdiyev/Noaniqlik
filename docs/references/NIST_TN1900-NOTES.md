# NIST Technical Note 1900 — manba qaydnomasi (P30)

**Manba:** A. Possolo, "Simple Guide for Evaluating and Expressing the Uncertainty of NIST Measurement Results",
NIST Technical Note 1900, 2015 (DOI 10.6028/NIST.TN.1900). AQSh davlat ishi. <https://doi.org/10.6028/NIST.TN.1900>.

Egasi 2026-12-09 da matn ko'rinishidagi nusxani taqdim etdi (PDF emas); shuning uchun repoda faqat shu qaydnoma.
**Bu NIST Uncertainty Machine (NUM) qo'llanmasi EMAS** — NUM qo'llanmasi hamon yo'q (`nist-um-ratio`, REQ-SRC-014,
REQ-VAL-008 — o'zgarmagan). TN 1900 NUM ni misollarda ishlatadi (masalan E15), lekin `nist-um-ratio` misolini bermaydi.

## Example E2 Surface Temperature (p. 29–31) → `tests/cases/nist/nist-tn1900-e2.json`

Kuzatuvlar (Exhibit 2, may 2012, 22 kun, °C):
18.75, 28.25, 25.75, 28.00, 28.50, 20.75, 21.00, 22.75, 18.50, 27.25, 20.75,
26.50, 28.00, 23.25, 28.00, 21.75, 26.00, 26.50, 28.00, 33.25, 32.00, 29.50.

| Kattalik | Manba qiymati | Joy |
|---|---|---|
| ȳ | 25.59 °C | p. 29 |
| s | 4.1 °C | p. 31 |
| u = s/√m | 0.872 °C | p. 31 |
| ν | 21 (m − 1) | p. 31 |
| k (P = 95 %) | 2.08 (t₂₁ ning 97,5-persentili) | p. 31 |
| 95 % interval | (23.8 °C; 27.4 °C) | p. 31 |

Manba kalibrlash noaniqligini e'tiborsiz deb oladi (B tur manbasi yo'q). Model: t_i = τ + E_i (kuzatuv tenglamasi).
