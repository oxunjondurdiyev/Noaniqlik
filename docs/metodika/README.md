# Metodichka (uslubiy qo'llanma) — uz, ru

Laboratoriya xodimlari uchun sodda, skrinshotli qo'llanma: bitta misol (zichlik ρ = m / V, laboratoriya Excel etaloni `tests/cases/excel/excel-density.json`) bo'yicha hisobni boshidan hisobotgacha bajarish.

| Fayl | Mazmuni |
|---|---|
| `uz.md`, `ru.md` | Matn (manba). Tuzilma bir xil. |
| `img/uz/`, `img/ru/` | Ekran rasmlari (25 tadan). |
| `UncertaintyCalc_metodika_{uz,ru}.{docx,pdf}` | Tayyor fayllar (yig'ilgan). |
| `tools/screens.mjs` | Rasmlarni qayta olish (Playwright, lokal sayt). Natija Excel etalonidan farq qilsa — to'xtaydi. |
| `tools/build.mjs` | DOCX va PDF yig'ish (pandoc + Playwright). |

Yangilash (repo ildizidan):

```
node docs/metodika/tools/screens.mjs [--lang=uz,ru]
node docs/metodika/tools/build.mjs [--lang=uz,ru]
```

Qoidalar: standartlarga faqat shifr va band raqami bilan havola qilinadi (matn ko'chirilmaydi); rasmlarda shaxs ismi yo'q (rekvizitlarda rol); atamalar — `docs/GLOSSARY.md`. Interfeys o'zgarsa — rasmlarni va matndagi tugma nomlarini yangilang.
