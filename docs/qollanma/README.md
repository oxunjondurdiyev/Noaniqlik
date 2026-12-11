# Video darslar va metodichka — saytdagi sahifa

Egasi qarori (2026-12-10): video darslar va metodichka saytning o'zida (repo + GitHub Pages) joylanadi.

| Manba | Saytda |
|---|---|
| `lessons.json` (ro'yxat, sarlavhalar uz / ru / en) | `qollanma/{uz,ru,en}.html` (build paytida, `scripts/lib/qollanma.js`) |
| `video/{uz,ru}/<id>.mp4`, `<id>.vtt`, `<id>.jpg` (muqova) | `qollanma/video/{uz,ru}/…` |
| `../metodika/UncertaintyCalc_metodika_{uz,ru}.pdf` | `qollanma/UncertaintyCalc_metodika_{uz,ru}.pdf` |

Videolarni yangilash (konveyer — `docs/video/`, PR #80): yangi `<dars>.mp4` va `.srt` dan

```
ffmpeg -i <dars>.mp4 -c:v copy -c:a aac -b:a 64k -ac 1 -movflags +faststart docs/qollanma/video/<til>/<dars>.mp4
ffmpeg -i <dars>.srt docs/qollanma/video/<til>/<dars>.vtt
```

Video almashtirilgach muqova (`<id>.jpg`) va davomiylik (`lessons.json` → `dur`) qayta yaratiladi:

```
node docs/qollanma/tools/posters.mjs
```

Sahifa ko'rinishi — `src/css/qollanma.css` (faqat `tokens.css` o'zgaruvchilari; skriptsiz, inline uslubsiz; video tili — CSS radio-yorliqlar).

Har qayta yozuv git tarixini oshiradi — videolarni faqat mazmun o'zgarganda almashtiring. Umumiy (birlashtirilgan) video saytga qo'yilmaydi.
