# O'z serverga joylash — noaniqlik.ilmstandart.com

Server: Ubuntu 24.04, Docker + Compose, 80/443 da mavjud Caddy (avtomatik HTTPS). UncertaintyCalc — alohida nginx konteyneri,
Caddy unga `reverse_proxy` qiladi. Laboratoriya ma'lumotlari serverga kelmaydi (faqat brauzerda — CLAUDE.md "Shaxsiy ma'lumotlar").
nginx jurnaliga mijoz IP manzili yozilmaydi.

**O'z API (2026-12-21, Firebase → o'z server, 1-qadam):** `api` konteyneri (`server/`, Node.js, tashqi bog'liqliksiz, SQLite) —
tashrif hisoblagichi (`/api/v1/stats/site`: ikkita son, IP / shaxsiy ma'lumot yo'q). **2-bosqich (2026-12-22):** shu domenda kirish,
ro'yxatdan o'tish, tashkilot / xodimlar, admin va super-admin panellari, narxlar ham o'z API orqali (`src/js/backend.js::API_HOSTS`);
GitHub Pages nusxasi Firebase'da qoladi (Pages yopilgach Firebase o'chiriladi). Tafsilot — §4b.

> **Egasi qarori (2026-12-23) — ushbu hujjatdagi usul hozir ISHLATILMAYDI.** `noaniqlik.ilmstandart.com` ServerPlus serverida
> `ilmstandart` reposining `deploy/` papkasi (Docker Compose + Caddy) orqali ishlaydi; API konteyneri — o'sha repoda (PR 54).
> Deploy, `.env` va Firebase'dan import — DevOps loyihasi boshqaradi. Bu yerdagi GitHub Actions + rsync + nginx yo'li yoqilmaydi:
> `SERVER_DEPLOY` o'zgaruvchisi yoqilmaydi, deploy kaliti yaratilmaydi. Firebase o'chirilmaydi. Quyidagi bo'limlar — API ning
> qanday ishlashi va panel API tavsifi sifatida (ma'lumot) qoladi.

```
GitHub Actions (deploy.yml)                  Server
 test → build (_site, ?v=<commit>) ──rsync/SSH──▶ /srv/noaniqlik/releases/<commit>/
                                   └─ ssh: current → releases/<commit> (atomar), oxirgi 5 reliz qoladi
                                                  noaniqlik-web (nginx, read-only) ◀── Caddy :443 ◀── brauzer
 server-smoke: tests/crossbrowser/live.js https://noaniqlik.ilmstandart.com/ (3 brauzer, commit tekshiruvi)
```

Saytga chiqadigan narsa — `scripts/build-site.js` oq ro'yxati (GitHub Pages bilan aynan bir xil): ilova sahifalari, `src/`, `vendor/`,
shablonlar, validatsiya hisoboti, qo'llanma, video darslar (`qollanma/video/{uz,ru}`, 14 ta mp4 + vtt + muqova) va metodika PDF lari.
Hajm ≈ 126 MB, 459 fayl.

## 1. Server — bir marta (administrator)

```bash
# 1) Faqat deploy uchun foydalanuvchi: docker guruhiga KIRMAYDI, sudo yo'q, faqat /srv/noaniqlik ga yozadi
sudo adduser --disabled-password --gecos '' noaniqlik-deploy
sudo install -d -o noaniqlik-deploy -g noaniqlik-deploy -m 755 /srv/noaniqlik /srv/noaniqlik/releases
sudo install -d -o noaniqlik-deploy -g noaniqlik-deploy -m 700 /home/noaniqlik-deploy/.ssh
# "restrict" — port yo'naltirish, agent, pty taqiqlanadi (rsync va oddiy buyruq ishlaydi)
echo 'restrict ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPCFsvVcmd5RSwq4rh8Hp6WHCmswbv2mEmak+YGh+GDj noaniqlik-deploy@github-actions' \
  | sudo tee /home/noaniqlik-deploy/.ssh/authorized_keys >/dev/null
sudo chown noaniqlik-deploy: /home/noaniqlik-deploy/.ssh/authorized_keys && sudo chmod 600 /home/noaniqlik-deploy/.ssh/authorized_keys
command -v rsync || sudo apt-get install -y rsync

# 1b) API bazasi uchun papka (konteyner `node` foydalanuvchisi, uid 1000); deploy foydalanuvchisi unga kira olmaydi
sudo install -d -o 1000 -g 1000 -m 700 /srv/noaniqlik-data

# 2) Konteyner (repo'dagi deploy/server/ dan docker-compose.yml va nginx.conf).
#    `api` birinchi deploy'dan keyin (/srv/noaniqlik/api-current paydo bo'lgach) ishlaydi — ungacha qayta urinib turadi, `web` ga ta'sir qilmaydi.
sudo mkdir -p /opt/noaniqlik && cd /opt/noaniqlik
sudo curl -fsSLO https://raw.githubusercontent.com/oxunjondurdiyev/Noaniqlik/claude/create-uncertainty-platform-y5EVM/deploy/server/docker-compose.yml
sudo curl -fsSLO https://raw.githubusercontent.com/oxunjondurdiyev/Noaniqlik/claude/create-uncertainty-platform-y5EVM/deploy/server/nginx.conf
sudo docker compose up -d && curl -s http://127.0.0.1:8081/healthz   # → ok

# 3) Caddy: Caddyfile.snippet dagi blokni mavjud Caddyfile'ga qo'shing, so'ng
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
#    (Caddy Docker'da bo'lsa: docker-compose.yml dagi "networks: caddy" izohini oching, snippet b) varianti, caddy reload)

# 4) Server kaliti — GitHub sirining (SERVER_KNOWN_HOSTS) qiymati:
ssh-keyscan -t ed25519 185.196.219.85 2>/dev/null
cat /etc/ssh/ssh_host_ed25519_key.pub      # ← shu ikkisidagi kalit bir xil ekanini ko'z bilan solishtiring
```

DNS: `noaniqlik.ilmstandart.com` → A `185.196.219.85` (Caddy sertifikatni birinchi so'rovda oladi).

## 2. GitHub — bir marta (repo egasi)

Settings → Secrets and variables → Actions:

| Turi | Nomi | Qiymati |
|---|---|---|
| Secret | `SERVER_SSH_KEY` | deploy kalitining yopiq qismi (yuqoridagi ochiq kalitning jufti) |
| Secret | `SERVER_KNOWN_HOSTS` | 1-bo'lim 4-qadamdagi `ssh-keyscan` qatori |
| Variable | `SERVER_HOST` | `185.196.219.85` |
| Variable | `SERVER_USER` | `noaniqlik-deploy` |
| Variable | `SITE_URL` | `https://noaniqlik.ilmstandart.com/` |
| Variable | `SERVER_DEPLOY` | `on` (yoqish tugmasi; boshqa qiymat — server deploy'i o'chiq) |

Keyin: Actions → deploy → Run workflow (yoki asosiy branch'ga istalgan push). `server` job — yuklash, `server-smoke` — jonli tekshiruv.

## 3. Firebase — bir marta (tashrif hisoblagichi va admin kirishi uchun)

- Authentication → Settings → **Authorized domains**: `noaniqlik.ilmstandart.com` qo'shiladi.
- Google Cloud → Credentials → Browser key → **Websites**: `https://noaniqlik.ilmstandart.com/*` qo'shiladi (docs/SECURITY_SETUP.md).
- Tashrif hisoblagichi yangi xostni allaqachon taniydi (`src/ui/visits/model.js::COUNT_HOSTS`). Firestore qoidalari o'zgarmaydi.

## 4. Firestore'dan ko'chirish (tashrif hisoblagichi) — bir marta

```bash
# Egasining kompyuterida (service account kaliti — docs/SECURITY_SETUP.md, 4-qadam):
npm ci && node scripts/firestore-export.mjs --key ./serviceAccount.json     # → firestore-export-YYYY-MM-DD.json (faqat 2 son)
scp firestore-export-*.json <admin>@185.196.219.85:/tmp/
# Serverda (birinchi deploy va `docker compose up -d` dan keyin):
sudo docker exec -i noaniqlik-api node /srv/noaniqlik/api-current/import-firestore.js < /tmp/firestore-export-*.json
curl -s https://noaniqlik.ilmstandart.com/api/v1/stats/site            # → {"visitors":…,"views":…}
```

Import Firestore sonlarini serverdagi songa **qo'shadi** (server o'zi sanaganlari yo'qolmaydi); bitta fayl ikkinchi marta qo'shilmaydi
(xeshi `imports` jadvalida). GitHub Pages nusxasi Firestore'ga yozishda davom etadi — o'tish davrida ikki son alohida o'sadi;
Pages yopilgach yakuniy eksportni yana bir marta qo'shing.

Zaxira: `sudo docker exec noaniqlik-api node -e "new (require('node:sqlite').DatabaseSync)('/data/noaniqlik.db').exec(\"VACUUM INTO '/data/backup.db'\")"`
→ `/srv/noaniqlik-data/backup.db` ni boshqa joyga nusxalang (cron bilan kuniga bir marta).

## 4b. Hisoblarni Firebase'dan ko'chirish (2-bosqich) — o'tish kuni bir marta

Nima ko'chadi: tashkilotlar va xodimlar (Firestore'dagi maydonlar — yangi maydon qo'shilmaydi), loginlar, **parol xeshlari**
(Firebase scrypt — foydalanuvchilar eski paroli bilan kiradi, birinchi kirishda server o'z xeshiga o'tkazadi), `config/plans`.
Ko'chmaydi: email (sun'iy `login@users.…` — kerak emas), super-admin (pastda yangidan yaratiladi), `authCleanup` (serverda
xodimning hisobi darhol o'chiriladi).

```bash
# Egasining kompyuterida:
# 1) Firebase konsoli → Authentication → Users → ⋮ → "Password hash parameters" — matnni hash-config.txt ga saqlang (repoga QO'SHILMAYDI)
node scripts/firestore-export.mjs --key ./serviceAccount.json --accounts --hash-config ./hash-config.txt
#    → firestore-accounts-YYYY-MM-DD.json (0600; shaxsiy ma'lumot + parol xeshlari — faqat shifrlangan kanal orqali)
scp firestore-accounts-*.json <admin>@185.196.219.85:/tmp/

# Serverda (baza BO'SH bo'lishi kerak — import ikkinchi marta ishlamaydi):
sudo docker exec -i noaniqlik-api node /srv/noaniqlik/api-current/import-accounts.js < /tmp/firestore-accounts-*.json
shred -u /tmp/firestore-accounts-*.json            # ikkala kompyuterda ham o'chiring (hash-config.txt ham)

# Super-admin (parol stdin dan, kamida 12 belgi; buyruqlar tarixiga tushmaydi):
read -rs P && printf '%s' "$P" | sudo docker exec -i noaniqlik-api node /srv/noaniqlik/api-current/admin-cli.js create-superadmin <login>; unset P
#   parolni almashtirish: ... admin-cli.js set-password <login>
```

**Tashqi boshqaruv paneli (Click to'lovi)** endi Firestore'ga emas, panel API ga murojaat qiladi. Token (kamida 32 belgi) — ikki yo'ldan biri:

- `PANEL_TOKEN` muhit o'zgaruvchisi (`.env` dan; ustun). `ilmstandart` deploy'ida `.env` dagi nomi — `NOANIQLIK_PANEL_TOKEN`, konteynerga `PANEL_TOKEN` bo'lib uzatiladi. Berilgan, lekin qisqa bo'lsa — panel API o'chiq;
- `PANEL_TOKEN_FILE` — token fayli (`PANEL_TOKEN` bo'sh bo'lsa):

```bash
sudo sh -c 'openssl rand -hex 32 > /srv/noaniqlik-data/panel-token && chown 1000:1000 /srv/noaniqlik-data/panel-token && chmod 600 /srv/noaniqlik-data/panel-token'
cd /opt/noaniqlik && sudo docker compose restart api
```

| So'rov | Vazifa |
|---|---|
| `GET /api/v1/panel/orgs` | barcha tashkilotlar: nomi (`name`, kiritilmagan — `null`), ism, familiya, STIR, telefon, login, tarif, holat (`status`: `active` / `inactive` / `pending`), sanalar; parol / xesh yo'q |
| `GET /api/v1/panel/orgs/<id>` | bitta tashkilot — shu maydonlarning o'zi |
| `GET /api/v1/panel/orgs/<id>/employees` | tashkilot xodimlari (ism, lavozim, login, holat, sana; telefon, parol / xesh yo'q) |
| `PATCH /api/v1/panel/orgs/<id>` | faqat `active`, `paymentStatus`, `plan`, `requestedPlan` (`null` — o'chirish), `planExpiry`, `paidAt`, `activatedAt`, `name` (tashkilot nomi, 1–200 belgi; `null` — o'chirish) |
| `POST /api/v1/panel/orgs/<id>/action` | `{ action, plan? }` — super-admin sahifasidagi amallar: `confirm-payment`, `activate`, `deactivate`, `apply-plan` (`plan` bilan), `extend` (+30 kun); sanalarni server hisoblaydi |
| `POST /api/v1/panel/orgs/<id>/reset-password` | tashkilot adminiga yangi parol (tana `{}`): server yaratadi, faqat shu javobda qaytadi — `{ login, password }`. Adminning ochiq sessiyalari yopiladi, xodimlarga tegilmaydi; tashkilot yo'q — 404 `org_not_found` |
| `GET /api/v1/panel/accounts?state=&q=&page=&size=` | tashkilot va xodimlar bitta ro'yxatda. `state`: `active` / `blocked` / `deleted` (berilmasa — active + blocked); `q` — ism, login, tashkilot (≤ 100 belgi); `size` 1–100 (25). Javob `{ version: 1, found, counts: { active, blocked, deleted }, accounts: [{ id, name, hint, role, org, state, createdAt, blockedAt, deleteAt, deletedAt, affects, protected }] }` |
| `POST /api/v1/panel/accounts/<id>/block` | tana `{}` → `{ account }`. Sessiyalar darhol yopiladi (tashkilotda — xodimlarniki ham), kirish — 403, parol tiklash — 409; 30 kundan keyin (`deleteAt`) butunlay o'chadi. Takror so'rov muddatni yangilamaydi |
| `POST /api/v1/panel/accounts/<id>/restore` | tana `{}` → `{ account }`. Avvalgi holat, tarif, muddat va parol qaytadi; eski sessiyalar — yo'q |
| `POST /api/v1/panel/accounts/<id>/delete` | tana `{ confirm: "<id>" }` → `{ deleted: true, id }`. **Darhol, qaytarib bo'lmaydi**; `confirm` mos kelmasa 400. Takror so'rov — xato emas |
| `PUT /api/v1/panel/plans` | `{ basic: { priceMonthly, maxUsers }, standard: { … }, pro: { … } }` — `config/plans` o'rnida |

Sarlavha `Authorization: Bearer <panel-token>`, `Content-Type: application/json`. Token sozlanmagan bo'lsa panel API o'chiq (404); foydalanuvchi sessiyasi (cookie) bu yo'llarni ochmaydi (401).

`/panel/accounts` qoidalari (egasi qarori, 2026-12-24):

- Blok `active` dan alohida belgi: `PATCH { active: true }` (to'lov) uni ochmaydi va `deleteAt` ni o'zgartirmaydi — qiymat saqlanadi, qaytarilgach
  amal qiladi; `action: activate` — 409 `account_blocked`. `state: active` — "bloklanmagan" degani (to'lov qilmagan tashkilot ham shu yerda).
- Bloklangan tashkilot xodimlari ham `blocked`, `protected` to'ldirilgan; ularga alohida amal — 409 `{ error: "refused", message }`.
- 30 kunlik o'chirishni API o'zi bajaradi (ishga tushganda va har soatda) — faqat hali bloklangan va muddati o'tgan hisoblar.
- `deleted` qatorida faqat `id`, `role`, `deletedAt`; iz va jurnal (`account_log`: amal, ID, vaqt, `X-Panel-Actor` UUID) 90 kun saqlanadi.
- Xatolar: 401 `panel_auth`, 404 `account_not_found`, 400 `bad_field` / `confirm`, 429 `too_many`.
- "Faqat egasi" sharti va tasdiq — panel tomonida. To'lov tranzaksiyalari bu bazada yo'q (faqat `paidAt` va tarif, tashkilot bilan o'chadi).
- Zaxira nusxalar va Firebase'dagi eski nusxaga tegilmaydi. `q` jurnalga yozilmaydi; oldidagi proksi ham so'rov satrini yozmasligi kerak.

Xavfsizlik: sessiya — `uc_sid` cookie (HttpOnly, Secure, SameSite=Strict, `/api/`, 8 soat; bazada faqat SHA-256); kirish urinishlari
login bo'yicha 15 daqiqada 10 ta, IP bo'yicha daqiqasiga 10 ta (faqat xotirada — IP saqlanmaydi, jurnalga yozilmaydi);
yozuvchi so'rovlar faqat shu saytdan (`Origin` tekshiruvi) va faqat JSON.

## 5. Qaytarish (rollback)

- Tez (serverda, soniyalar): `cd /srv/noaniqlik && ls -1t releases/` → `ln -sfn releases/<oldingi> current.new && mv -Tf current.new current`.
- Odatiy: Actions → deploy → Run workflow → `ref` = teg yoki commit (docs/DEPLOY.md §7) — shu ref tekshiriladi, yig'iladi va serverga ham chiqadi.
- Butunlay to'xtatish: `SERVER_DEPLOY` ni o'chiring; `cd /opt/noaniqlik && sudo docker compose down` — asosiy saytga ta'sir qilmaydi.
- API kodini qaytarish: `ln -sfn api/releases/<oldingi> api-current.new && mv -Tf api-current.new api-current` (15 s ichida API o'zi qayta ishga tushadi; baza o'zgarmaydi).

## 6. Lokal tekshiruv (2026-12-16)

`docker compose` (shu fayllar) + `node tests/crossbrowser/live.js --url=http://127.0.0.1:8081/ --expect-sha=<commit> --browsers=chromium` — barcha
sahifalar 200, CSP buzilishi yo'q, `?v=` versiyalash, etalon hisob, yozuvchi so'rov yo'q. Sarlavhalar: HTML — `no-cache`,
`?v=` fayllar — 1 yil immutable, `build.json` — `no-store`, video/PDF — 1 kun, mp4 da Range (206) ishlaydi, `.vtt` — `text/vtt`.
