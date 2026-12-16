# Deploy — versiyalangan yig'ish, GitHub Pages, jonli sayt tutun-testi, qaytarish va reliz (P13, P29a)

> Egasi qarori A (2026-11-19, `docs/RISKS.md` R-22 (b)): deploy GitHub Actions orqali; yig'ishda har bir mahalliy modul havolasiga `?v=<commit SHA, 12 belgi>` qo'shiladi; `build.json` yoziladi. **Repodagi manba kodi build qadamisiz ishlashda davom etadi** (lokal ishlab chiqish).

## 1. Nima uchun

Avval sayt branch'dan to'g'ridan-to'g'ri (build qadamisiz) chiqar edi. Deploy'dan keyin ~10 daqiqa brauzer keshida eski va yangi ES modullar aralashib, konsolda `export` xatosi chiqardi. Endi bitta build ning barcha fayllari bitta versiya (`?v=…`) bilan yuklanadi; sahifa `build.json` orqali yangi versiya chiqqanini biladi va banner ko'rsatadi (avtomatik qayta yuklash yo'q — kiritilgan ma'lumot yo'qolmasin).

## 2. Zanjir (`.github/workflows/deploy.yml`)

Asosiy branch'ga (`claude/create-uncertainty-platform-y5EVM` yoki `main`) push →

1. **test** (`test.yml`, `workflow_call`): `npm test`; Firestore qoidalari (Emulator); **validation** — Playwright (Chromium, Firefox, WebKit) da brauzerlararo tekshiruv, validatsiya hisoboti (`_validation/`, artifact `validation-report`, 90 kun), yig'ilgan sayt tutun-testi.
2. **build**: `node scripts/build-site.js --out=_site --validation=_validation` — oq ro'yxat bo'yicha nusxa, `?v=<sha12>`, `build.json`, qo'llanma va validatsiya hujjatlari (markdown → skriptsiz HTML), validatsiya hisoboti; yakuniy tekshiruv (uzilgan / versiyasiz havola, taqiqlangan fayl bo'lsa — build to'xtaydi). Natija — Pages artifact.
3. **deploy**: `actions/deploy-pages` — **faqat** repozitoriy o'zgaruvchisi `PAGES_DEPLOY = actions` bo'lsa (quyida).
4. **smoke** (P29a; faqat `deploy` bajarilgan bo'lsa): `tests/crossbrowser/live.js` — **haqiqiy saytda**, Chromium / Firefox / WebKit da, faqat o'qish:
   - `build.json` dagi commit yig'ilgan commit bilan mos (`--expect-sha`); Pages kechikishi uchun `build.json` 15 s oralatib ko'pi bilan 48 marta (12 daqiqa) qayta so'raladi — GitHub Pages javoblari `max-age=600` bilan beriladi (§8); chegara — `tests/crossbrowser/live-lib.js::WAIT`;
   - `index.html`, `validation.html`, `privacy.html`, `terms.html`: sahifa xatosi yo'q, CSP buzilishi yo'q (`tests/crossbrowser/csp.js` — mavjud kuzatuvchi va ikki ma'lum istisno), har bir mahalliy `.js` / `.css` so'rovida `?v=<shortSha>`;
   - bitta etalon hisob brauzerda: `legacy-density` namunasi UI orqali ochiladi, ekrandagi yaxlitlangan y, U, k — `tests/cases/excel/excel-density.json` dagi Excel kataklari (`3_Hisob!D74`, `D73`, `D66`) bilan;
   - Monte-Karlo Web Worker'i versiyalangan manzildan ishga tushadi va natija qaytaradi;
   - yozuvchi so'rov (POST / PUT / PATCH / DELETE — jumladan Firebase'ga) yuborilmagan: bunday so'rovlar brauzerdan chiqmasdan to'xtatiladi va soni 0 bo'lishi tekshiriladi.

   Natija: artifact `live-smoke` (`live-smoke.json`, 90 kun) va ish sahifasidagi xulosa (Summary). **Muvaffaqiyatsiz bo'lsa job qizil; avtomatik qaytarish YO'Q** — qaror egasiniki (§7).

Ruxsatlar minimal: `contents: read`; deploy job'da qo'shimcha `pages: write`, `id-token: write`. Barcha `uses:` — to'liq commit SHA bilan (izohda versiya); yangilanishni Dependabot haftada bir marta PR qilib taklif etadi (`.github/dependabot.yml`). Asosiy branch'ga push'da `test.yml` alohida ishga tushmaydi (testlar `deploy.yml` ichida bir marta yuradi); boshqa branch va PR larda — avvalgidek.

## 3. Saytga nima chiqadi (oq ro'yxat — `scripts/build-site.js::WHITELIST`)

| Chiqadi | Chiqmaydi |
|---|---|
| `index.html`, `admin.html`, `superadmin.html`, `validation.html`, `.nojekyll`, `LICENSE` | `tests/`, `docs/` (jumladan `docs/references/` dagi PDF lar), `scripts/`, `node_modules/`, `.github/` |
| `src/`, `vendor/` (bayt darajasida o'zgarmagan), `schemas/`, `templates/builtin/` | `package.json`, `package-lock.json`, `firestore.rules`, `firebase.json`, `CLAUDE.md`, `README.md`, `CHANGELOG.md` |
| yaratiladi: `build.json`, `manual/{uz,ru,en}.html`, `validation/docs/*.html`, `validation/validation-report.{html,json}` | `.xlsx`, `.docx`, `.pdf` fayllar |

**Diqqat:** hozir (branch'dan deploy) butun repozitoriy saytda ochiq — jumladan `docs/`, `tests/`. "GitHub Actions" ga o'tgach ular saytda bo'lmaydi (GitHub'dagi repozitoriyda qoladi). Oq ro'yxat va validatsiya hisobotini ommaviy qilish — egasi tasdig'ini kutadi (`docs/RISKS.md` R-27 (2)).

`build.json`:

```json
{ "format": "uc-build/1", "commit": "<40 hex>", "shortSha": "<12 hex>", "engineVersion": "2.10.0",
  "engineHash": "<64 hex — src/engine + src/report, MANBADAN>", "builtAt": "<UTC>", "node": "v22…",
  "versions": [{ "version": "2.10.0", "date": "2026-11-19", "title": "…" }] }
```

`engineHash` yig'ilgan fayllardan emas, manbadan hisoblanadi va `tests/security/engine.sha256.json` bilan mos bo'lishi tekshiriladi. `versions` — `CHANGELOG.md` sarlavhalaridan.

## 4. Egasi bajaradigan amallar (bir marta)

1. GitHub → repozitoriy → **Settings → Pages → Build and deployment → Source: "GitHub Actions"**.
2. GitHub → **Settings → Secrets and variables → Actions → Variables → New repository variable**: nom `PAGES_DEPLOY`, qiymat `actions`.
3. (Agar so'ralsa) **Settings → Environments → github-pages → Deployment branches**: asosiy branch ruxsat etilganini tekshiring.
4. Asosiy branch'ga keyingi push'da (yoki **Actions → deploy → Run workflow**) sayt yig'ilgan holda chiqadi.

**O'tkazilguncha:** 2-qadam bajarilmaguncha `deploy` job o'tkazib yuboriladi (qizil emas), sayt avvalgidek **branch'dan, build qadamisiz** chiqadi va ishlayveradi: `build.json` yo'q → banner chiqmaydi, hisobot pastida build "dev" (dvigatel xeshi) deb ko'rsatiladi, "Validatsiya" sahifasi "build qadamisiz" eslatmasini beradi, kesh muammosi (Ctrl+F5) saqlanadi. `test` va `build` job'lari baribir ishlaydi — yig'ish har push'da tekshiriladi, validatsiya hisoboti artifact sifatida saqlanadi.

Tartib muhim: avval 1-qadam, keyin 2-qadam (aksincha bo'lsa `deploy` job "Pages manbasi GitHub Actions emas" xatosi bilan yiqiladi).

5. Birinchi deploy'dan keyin: **Actions → deploy → oxirgi ishga tushirish → `smoke` job** — yashil bo'lishi va Summary da "Kutilgan commit … — mos" yozuvi; so'ng §5 dagi qo'lda tekshiruvlar.

### 4.1. Firestore qoidalari — repodagi fayl konsoldagisi bilan bir xilmi

CI (`npm run test:rules`, Emulator) faqat **repodagi** `firestore.rules` ni tekshiradi; konsolda nashr qilingan qoidalarni CI ko'rmaydi va o'zgartirmaydi (kalit / token repoda va Actions sirlarida YO'Q — qo'shilmaydi). Har deploy'dan keyin (yoki `firestore.rules` o'zgargan PR birlashtirilgach) egasi tekshiradi:

1. **Firebase Console → Firestore Database → Rules**: yuqoridagi nashr sanasi (va "Rules history" dagi oxirgi yozuv) `firestore.rules` ning oxirgi o'zgarishidan **keyin** bo'lishi kerak. Repodagi sana — GitHub'da faylni ochib, "History" dan.
2. Matnni solishtirish: konsoldagi matnni nusxalab, repodagi fayl bilan taqqoslang (bir xil bo'lishi shart; bo'shliq / izoh farqi ham bo'lmasligi kerak — konsolga fayl o'zgarishsiz qo'yiladi).
3. Farq bo'lsa — qoidalarni qayta joylang: konsolda qo'lda (fayl matnini to'liq qo'yib, "Publish") **yoki** o'z kompyuteringizda `firebase deploy --only firestore:rules` (avval `firebase login`; loyiha — konsoldagi loyiha ID). Batafsil — `docs/SECURITY_SETUP.md` §5.

Qoidalar bajarilmaguncha Firestore eng yomon holatda (ochiq) deb hisoblanadi (`CLAUDE.md`).

## 5. Deploy'dan keyingi tekshiruv ro'yxati (IQ / OQ)

### 5.1. Avtomatik — `smoke` job (har deploy'da; `live-smoke.json`)

Qo'lda takrorlash shart emas — job yashil ekanini va Summary ni ko'ring:

- [ ] `build.json` ochiladi; `commit` — joylangan commit (`--expect-sha`).
- [ ] `index.html`, `validation.html`, `privacy.html`, `terms.html` — sahifa xatosiz, CSP buzilishisiz (uch brauzerda).
- [ ] Barcha mahalliy `.js` / `.css` so'rovlarida `?v=<shortSha>`.
- [ ] Etalon hisob (zichlik namunasi): ekranda y = 0,9982; U = 0,0013; k = 2,00 — Excel kataklari bilan mos (qiymatlar testga `tests/cases/excel/excel-density.json` dan o'qiladi).
- [ ] Monte-Karlo Web Worker'i versiyalangan manzildan ishlaydi.
- [ ] Saytga / Firebase'ga yozuvchi so'rov yuborilmagan.

Qo'lda ishga tushirish (istalgan paytda, saytni o'zgartirmaydi):

```bash
npm run test:live -- --url=https://<sayt>/ --expect-sha=<commit>
```

`--expect-sha` siz va `build.json` yo'q bo'lsa (sayt hali branch'dan, yig'ish qadamisiz chiqayotgan bo'lsa) test buni xato deb emas, **"build.json yo'q — build'siz sayt"** deb yozadi va `?v=` tekshiruvlarini o'tkazib yuboradi.

### 5.2. Qo'lda — birinchi deploy'dan keyin va har relizdan oldin

- [ ] `build.json` da `engineVersion` — `src/engine/version.js` dagi; `engineHash` — `tests/security/engine.sha256.json` dagi.
- [ ] "Validatsiya" sahifasi (`validation.html`): build, yig'ilgan vaqt, dvigatel xeshi ko'rinadi; "Validatsiya hisoboti" havolasi ochiladi; hisobot boshida "Barcha avtomatik tekshiruvlar o'tdi".
- [ ] Qo'llanma havolalari (uz / ru / en) ochiladi.
- [ ] Hisob bajarib, bosma hisobot pastida **Build = `<shortSha>`** ("dev" belgisisiz) va **Hisoblangan muhit** (brauzer nomi va versiyasi) chiqishini tekshiring; JSON eksportda `env` va `build` maydonlari bor.
- [ ] Banner: saytni ochiq qoldiring → asosiy branch'ga yangi commit → deploy tugagach yorliqqa qayting (yoki ≈ 10 daqiqadan keyin) → "Yangi versiya chiqdi — sahifani yangilang" banneri chiqadi; sahifa o'zi yangilanmaydi; yangilagach banner yo'qoladi.
- [ ] Eski manzillar: `…/docs/…`, `…/tests/…` endi 404 (kutilgan).
- [ ] Firebase kirish (login) ishlaydi — CSP o'zgarmagan (avtomatik test kirishni sinamaydi: yozuvchi so'rovlar to'xtatiladi).
- [ ] Firestore qoidalari konsolda repodagi bilan bir xil (§4.1).
- [ ] **Safari (macOS va iOS)** — sayt ochiladi, etalon hisob (zichlik namunasi) bir xil natija beradi, bosma hisobot ko'rinadi. Linux dagi Playwright WebKit — Safari emas (`docs/RISKS.md` R-29).
- [ ] **Haqiqiy telefon** (Android Chrome va iOS Safari): "Yangi hisob" oqimi, suzuvchi asosiy tugma, natija kartasi bir ekranda (R-29).

Natijani `docs/validation/PQ_PROTOCOL_TEMPLATE.md` dagi "muhit" bo'limiga yozib qo'ying (talab — `REQ-DEP-010`).

## 6. Lokal ishlatish

```bash
npm ci
npm test                                   # RTM, build testlari ham shu yerda
npx playwright install chromium firefox webkit   # bir marta (brauzerlararo tekshiruv uchun)
npm run test:browsers                      # crossbrowser-results.json
node scripts/validation-report.js --crossbrowser=crossbrowser-results.json   # _validation/
node scripts/build-site.js                 # _site/  (hisobotsiz sinov: --no-report)
npm run test:site                          # yig'ilgan sayt tutun-testi (Playwright)
node tests/crossbrowser/live.js --local    # jonli sayt tutun-testining o'zini lokal yig'ilgan saytda sinash (uch brauzer)
npm run test:live -- --url=http://127.0.0.1:<port>/ [--expect-sha=<commit>] [--browsers=chromium,firefox,webkit]
```

`test:live` natijasi — `live-smoke.json` (`uc-live-smoke/1`: brauzer, versiya, sha, har tekshiruv o'tdi / xato / o'tkazib yuborildi, vaqt) va qisqa matn xulosasi; `npm test` tarkibida emas. Proksi ortidagi muhitda — `UC_PROXY=<proksi manzili>` (TLS tekshiruvi o'chirilmaydi).

`_site/`, `_validation/`, `crossbrowser-results.json` — `.gitignore` da. Build manba fayllarini o'zgartirmaydi (skript `git status` bilan tekshiradi).

## 7. Qaytarish (rollback) — qadam-baqadam

`smoke` qizil bo'lsa yoki deploy'dan keyin xato topilsa. **Avtomatik qaytarish yo'q** — qarorni egasi qabul qiladi.

**A. Oldingi holatni qayta joylash (tez; kod o'zgarmaydi)**

1. Qaysi holatga qaytishni tanlang: oxirgi yaxshi **reliz tegi** (`v1.0.0` — GitHub → Releases) yoki oxirgi yashil deploy'ning commit'i (Actions → deploy → yashil ishga tushirish → `build` job → "build.json" qadamidagi `commit`).
2. GitHub → **Actions → deploy → Run workflow**: "Use workflow from" — asosiy branch; **`ref`** maydoniga teg yoki 40 belgili commit'ni yozing → **Run workflow**.
3. Zanjir aynan shu ref ustida yuradi: testlar → yig'ish (`build.json` dagi `commit` — shu ref niki) → deploy → `smoke` (`--expect-sha` = o'sha commit).
4. Tekshirish: `smoke` yashil va Summary da "Kutilgan commit `<sha>` — mos"; `https://<sayt>/build.json` da o'sha `commit`.
5. Brauzerlar: ochiq turgan sahifalarda `build.json` o'zgargani uchun "Yangi versiya chiqdi — sahifani yangilang" banneri chiqadi (eski versiyaga qaytishda ham); HTML ≈ 10 daqiqa keshda qolishi mumkin — shoshilinch bo'lsa Ctrl+F5.

Eslatma: test qadamlari ro'yxati (`test.yml`) joriy branch'dan olinadi, kod esa — ref dan. Shuning uchun `ref` sifatida P29a dan keyingi teg / commit ishlatiladi; undan eski holatda yangi test qadamlari topilmay `test` yiqilishi mumkin — unda B yo'li.

**B. Xato commit'ni qaytarish (kod ham tuzatiladi)**

Asosiy branch'da `git revert <xato commit>` → push → odatdagi deploy va `smoke`. A yo'lidan keyin ham bajariladi (aks holda keyingi push xatoni qayta joylaydi).

**C. Favqulodda**

4-bo'limdagi 2-qadamni bekor qilish (`PAGES_DEPLOY` ni o'chirish) va Pages manbasini yana branch'ga qaytarish — sayt build qadamisiz ishlaydi (`build.json` yo'q, banner chiqmaydi).

## 8. Cheklovlar

- `templates/builtin/*.json` va `schemas/*.json` runtime'da `cache: 'no-cache'` bilan o'qiladi (har safar qayta tekshiriladi) — ularga `?v=` qo'shilmaydi.
- HTML sahifaning o'zi (`index.html`) GitHub Pages keshida ≈ 10 daqiqa qolishi mumkin: bu vaqtda eski sahifa **eski versiyali** modullarni so'raydi — aralashuv bo'lmaydi; `build.json` yangi bo'lgani uchun banner chiqadi.
- Linux dagi Playwright WebKit — Safari emas; Safari (macOS / iOS) qo'lda tekshiriladi (PQ).
- `smoke` kirishni (Firebase Auth) va saqlashni sinamaydi — yozuvchi so'rovlar ataylab to'xtatiladi; ular §5.2 da qo'lda.
- Qaytarishda (§7 A) test qadamlari ro'yxati joriy branch'dan olinadi — juda eski ref uchun mos kelmasligi mumkin.

## 9. Reliz (`.github/workflows/release.yml`) — faqat qo'lda

Reliz — testlar o'tgan commit'ga qo'yilgan `v<version>` tegi va GitHub Release. Sayt bu yerda joylanmaydi (deploy — yuqoridagi zanjir). **Teg va relizni faqat egasi shu workflow orqali yaratadi** (Claude Code yaratmaydi).

1. Reliz qilinadigan commit asosiy branch'da va uning deploy'i (`smoke` bilan) yashil ekaniga ishonch hosil qiling; §5.2 bajarilgan.
2. GitHub → **Actions → release → Run workflow**: `version` — semver, "v" siz (masalan `1.0.0`); `ref` — commit SHA yoki branch nomi → **Run workflow**.
3. Zanjir: **check** (versiya ko'rinishi; `v<version>` tegi hali yo'q; ref → commit; oldingi reliz tegi) → **test** (`test.yml` aynan shu commit'da) → **release** (reliz matni, teg, GitHub Release; validatsiya hisoboti `validation-report-v<version>.zip` sifatida biriktiriladi).
4. Reliz matni — `scripts/release-notes.js`: `ENGINE_VERSION`, commit, build SHA (saytdagi `build.json` → `shortSha`), validatsiya hisoboti artifact'i havolasi, `CHANGELOG.md` ning oldingi reliz tegidan keyin qo'shilgan bo'limlari (birinchi relizda — bo'limlar ro'yxati). Lokal ko'rish:

   ```bash
   node scripts/release-notes.js --version=1.0.0 --commit=$(git rev-parse HEAD)
   ```

5. Yozish ruxsati (`contents: write`) faqat shu workflow'ning `release` job'ida; boshqa workflow'larda — `contents: read`.

Teg nomi sayt versiyasi (reliz), `ENGINE_VERSION` esa hisoblash dvigateli versiyasi — ular mustaqil; ikkalasi ham reliz matnida yoziladi. Agar `release` qadami "Resource not accessible" xatosi bilan to'xtasa (repozitoriy sozlamasida Actions ga yozish taqiqlangan bo'lishi mumkin: Settings → Actions → General → Workflow permissions) — hech narsa yaratilmagan bo'ladi; sozlamani tekshirib, workflow'ni qayta ishga tushiring.

## 10. O'z server — noaniqlik.ilmstandart.com (2026-12-16)

Docker (nginx) + mavjud Caddy; `deploy.yml` dagi `server` va `server-smoke` job'lari (`vars.SERVER_DEPLOY == 'on'` bo'lgandagina).
To'liq ko'rsatma, egasi bajaradigan qadamlar va qaytarish — [`deploy/server/README.md`](../deploy/server/README.md).
