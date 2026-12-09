# UncertaintyCalc — foydalanuvchi qo'llanmasi

Bu qo'llanma UncertaintyCalc platformasida o'lchash noaniqligini hisoblash tartibini tushuntiradi. Har bir rejim uchun misol raqamlari faqat tekshirilgan (`verified`) test misollaridan olingan; har bir misolda manba hujjati va test identifikatori (`tests/cases/` dagi `id`) ko'rsatilgan. Qo'llanmadagi tugma va yorliq nomlari interfeysning o'zbek tilidagi matniga mos.

Qo'llanma dvigatelning 2.10.0 versiyasi holatiga ko'ra yozilgan. Joriy versiya har bir hisobot pastida ko'rsatiladi.

## 1. Kirish

### 1.1. Platforma nima qiladi

UncertaintyCalc — brauzerda ishlaydigan dastur. U o'lchash natijasi `y`, yig'ma standart noaniqlik `u_c`, samarali erkinlik darajalari soni `ν_eff`, qamrov koeffitsiyenti `k` va kengaytirilgan noaniqlik `U` ni hisoblaydi, noaniqlik byudjetini tuzadi va bosma hisobot tayyorlaydi. Interfeys uch tilda: o'zbek, rus, ingliz.

Ish oynasida yettita yorliq bor: **Ma'lumot kiritish**, **B-tip** va **Natijalar** (GUM rejimi, Monte-Karlo, vektor modellar), **Regressiya**, **Top-down**, **Maxsus rejimlar** va **Laboratoriya**.

### 1.2. Me'yoriy asos

| Hujjat | Platformada nima uchun |
|---|---|
| JCGM 100:2008 (GUM) | A va B tur baholash, tarqalish qonuni, ν_eff, k |
| JCGM 101:2008 | Monte-Karlo usuli |
| JCGM 102:2011 | bir nechta chiqish kattaligi, qamrov sohasi, oshkor bo'lmagan model |
| JCGM 106:2012 | muvofiqlikni baholash, qaror qoidasi |
| EA-4/02 M:2022 | kalibrlashda noaniqlik, k = 2 |
| ILAC P14:09/2020 | U ni yaxlitlash, CMC |
| ILAC G8:09/2019 | qaror qoidalari va muvofiqlik bayonoti |

ISO/IEC 17025:2017 matni repozitoriyda yo'q (pullik standart). Dasturdagi unga havolalar (masalan, hisobot rekvizitlari ro'yxati) standart matni bilan solishtirilmagan va **tekshirilmagan** deb hisoblanadi.

### 1.3. Brauzer talablari

ES modullarini qo'llaydigan brauzer kerak (2018-yildan keyingi versiyalar). Eski brauzerda faqat ogohlantirish chiqadi. Brauzerlar bo'yicha tekshiruv holati — [ma'lum cheklovlar](../validation/KNOWN_LIMITATIONS.md) da.

### 1.4. Ma'lumot qayerda saqlanadi

- Joriy hisob, til va interfeys sozlamalari — brauzerning `localStorage` xotirasida.
- Shablonlar, etalonlar reestri, CMC jadvali, QC kartalari, malaka sinovlari va validatsiya to'plamlari, audit izi — brauzerning IndexedDB xotirasida.
- Laboratoriya rekvizitlari (nom, manzil, akkreditatsiya raqami, logotip) — `localStorage` da. Buyurtmachi va tasdiqlovchi ma'lumotlari — faqat joriy sessiyada (`sessionStorage`), oyna yopilganda o'chadi.
- Firebase faqat ro'yxatdan o'tish, tashkilotlar va to'lov uchun ishlatiladi. Hisoblar, kuzatuvlar, reestr va hisobotlar serverga yuborilmaydi.

Bundan kelib chiqadi: brauzer ma'lumotlari tozalansa yoki boshqa kompyuterga o'tilsa, hisoblar yo'qoladi. Muhim hisobni **JSON eksport** tugmasi bilan faylga saqlang (11-bo'lim), omborni esa **Ma'lumotlar: eksport / import / audit** orqali eksport qiling.

## 2. Tezkor boshlash

1. **Tilni tanlang.** Bosh sahifaning yuqori qismida **UZ / RU / EN** tugmalari bor. Birinchi ochilishda til brauzer tilidan aniqlanadi; tanlovingiz brauzerda saqlanadi.
2. **Kalkulyatorni oching.** **Kalkulyatorni ochish** tugmasini bosing — **Bosh sahifa** ochiladi. Hozir platforma sinov rejimida ishlaydi: hisob uchun ro'yxatdan o'tish yoki kirish talab qilinmaydi.
3. **Yangi hisobni boshlang.** Bosh sahifada **Yangi hisob** ni bosing — to'g'ridan-to'g'ri 1-qadam (**Model**) ochiladi; kuzatuvlar va parametrlar sonini oldindan kiritish kerak emas. Tayyor namunadan boshlash uchun **Namunalar** ni, metodika shabloni uchun **Shablondan boshlash** ni bosing.
4. **Model formulasini yozing.** **Formula y = f(x₁…xₙ)** maydoniga, masalan, `ρ = m / V` deb yozing — parametrlar (`m`, `V`) formuladan avtomatik olinadi. **Natija birligi** ni ko'rsating. To'g'ridan-to'g'ri o'lchashda formulani bo'sh qoldiring (y = x). Formuladan olib tashlangan, lekin ma'lumoti bor parametr o'chirilmaydi: dastur uni ko'rsatadi va ma'lumotni yangi nomga ko'chirish yoki olib tashlashni so'raydi. Keyin **Keyingi: Ma'lumotlar →**.
5. **Kuzatuvlarni kiriting.** Jadvalga o'lchash qiymatlarini yozing: jadval doim bitta bo'sh qator bilan tugaydi, qiymat kiritilsa yangi qator o'zi qo'shiladi. Excel dan nusxalab qo'yish (Ctrl+V) yoki **Fayldan import (.xlsx, .csv)** ham mumkin. A tur noaniqligi alohida tugmasiz, ma'lumot o'zgarganda avtomatik hisoblanadi (jadval ostida). Keyin **Keyingi: B tur →**.
6. **B tur manbalarini kiriting.** **Komponent qo'shish** (yoki **Reestrdan tanlash**) bilan har bir manbani qo'shing: parametr, taqsimot, yarim kenglik yoki sertifikatdagi U va k. **O'xshash shablonlardan manba taklifi** tugmasi o'xshash shablonlardagi manba nomi va turini taklif qiladi (AI ishlatilmaydi; manba qiymatsiz qo'shiladi — yarim kenglikni o'zingiz kiritasiz). Shu qadamda hisob sozlamalari ham bor: **Ishonch ehtimoli P**, **Qamrov koeffitsiyenti k**, **Model turi**, **Ruxsat etilgan xato MPE (±)**, CMC, **Qaror qoidasi**.
7. **Natijani oling.** **Hisoblash: Natija →**. **Natija** qadamida eng yuqorida natija kartasi (y ± U, k, P, ν_eff) turadi; uning ostida holat nishonlari (Monte-Karlo tekshiruvi holati, shablon belgisi, izohlar, joriy nuqta raqami — bosilganda to'liq matn ochiladi), keyin muvofiqlik bayonoti (bo'lsa), **Tekshiruv natijalari** (linter topilmalari; har birida **Nima uchun · Qanday tuzatish** ochiladi), **Tushuntirish** bloki (dastur natijadan tuzgan izoh: eng katta hissa, A va B tur ulushi, k ning sababi, Monte-Karlo holati; AI ishlatilmaydi; bosma hisobotga faqat ixtiyoriy ilova sifatida kiradi — 11.1-bo'lim), ko'rsatkichlar va noaniqlik byudjeti. Sarlavhadagi **Ko'proq** menyusida: eksport (JSON, Excel, CSV), **Hisob faylini ochish (JSON)**, **Kalibrlash nuqtalari**, **Hisobot shakli va rekvizitlar**, **Hisob sozlamalari**.
8. **Hisobot.** **Keyingi: Hisobot →**. **Hisobot shakli** ni tanlang, **Rekvizitlar** ni to'ldiring va **Chop etish** ni bosing.

Yangi hisobni boshlash uchun — **Yangi sessiya**.

### 2.1. Shablonlar

**Shablonlar katalogi** da metodika shablonlari turadi. Kartochkadagi **Hisoblash** tugmasi shablonni hisobga yuklaydi, **Muharrir** shablonni tahrirlash uchun ochadi, **Yangi shablon** va **Shablonni import (JSON)** o'z shabloningizni qo'shadi.

Katalog ilova ichida ochiladi — chap menyu va qidiruv (Ctrl+K) o'z joyida qoladi. Qidiruv maydoni ostidagi **filtrlar** ro'yxatni toraytiradi: **Soha**, **Laboratoriya turi**, **Holat** va **Usul**; har bir qiymat yonida mos shablonlar soni turadi, tanlovni **Filtrlarni tozalash** bekor qiladi (telefonda filtrlar **Filtrlar** bo'limida). Kartochkada model formulasi o'qiladigan ko'rinishda chiqadi, masalan `σ = F / (π · d₀² / 4)` — bu faqat ko'rinish, shablondagi formula o'zgarmaydi. Kirish kattaliklari, B tur manbalari soni va validatsiya holatining to'liq matni **Batafsil** ichida.

Shablon holati: `DRAFT` → `REVIEWED` → `APPROVED`. Dastur bilan birga keladigan barcha shablonlar hozir `DRAFT` holatida va ularda raqamli qiymatlar (yarim kenglik, U, k) yo'q — bu qiymatlarni laboratoriya o'z sertifikatlari va metodikasidan kiritadi. Shablon tuzish tartibi — [shablon yo'riqnomasi](../TEMPLATE_GUIDE.md) da.

**Laboratoriya sozlamalari** oynasida laboratoriya uchun standart qiymatlar belgilanadi (P, k usuli, ν_eff qoidasi, yaxlitlash, standart qaror qoidasi, Monte-Karlo sozlamalari va boshqalar). Ustunlik tartibi: dastur standarti, keyin laboratoriya, keyin shablon, keyin hisob sahifasida foydalanuvchi kiritgan qiymat.

## 3. GUM rejimi (noaniqlikning tarqalish qonuni)

### 3.1. A tur baholash

Har bir kirish kattaligi uchun kuzatuvlar qatoridan o'rtacha, standart og'ish `s` va o'rtachaning standart noaniqligi `u_A = s / √n` hisoblanadi, erkinlik darajalari soni `ν = n − 1` (JCGM 100:2008 §4.2). Jadval ostida o'rtacha, dispersiya, `s` va `u_A` ko'rsatiladi.

Agar kuzatuv bitta bo'lsa yoki takrorlanuvchanlik oldindan ma'lum bo'lsa (yig'ma standart og'ish `s_p`), uni B tur manbasi sifatida kiriting — quyidagi misolda shunday qilingan.

### 3.2. B tur taqsimotlari

| Interfeysdagi nom | Standart noaniqlik |
|---|---|
| To'rtburchak (bir xil) | a / √3 |
| Normal (Gauss) | U / k |
| Uchburchak | a / √6 |
| U-shaklli (arksinusli) | a / √2 |
| Diskretlik / bo'linma qiymati d | d / (2√3) |
| Trapetsiya | a·√((1 + β²) / 6) |
| Egri trapetsiya — chegaralari noaniq | √(a² / 3 + d² / 9) |
| Eksponensial — manfiy bo'lmagan kattalik | u = x |
| Log-normal | U / k |

Birinchi beshtasi JCGM 100:2008 §4.3 va JCGM 101:2008 §6.4 bo'yicha; trapetsiya, egri trapetsiya va eksponensial — JCGM 101:2008 §6.4. Log-normal taqsimot manba misoli bilan tasdiqlanmagan (**unverified**).

Yarim kenglik maydoniga son yoki ifoda yozish mumkin (masalan, `25 / sqrt(3)`). **Ko'paytuvchi** maydoni manbani parametr birligiga o'tkazadi; modelning sezgirlik koeffitsiyenti ∂y/∂x avtomatik hisoblanadi.

**B tur jadvali.** "B tur" qadamida manbalar ixcham jadvalda ko'rsatiladi: manba, parametr, taqsimot, kiritilgan qiymat, k yoki bo'luvchi, u(xᵢ) va birlik. Qatorni bosing (yoki Enter) — manba varag'i ochiladi; Esc yopadi. Telefonda jadval o'rniga ixcham ro'yxat chiqadi. Birlik manbaning o'z birlik maydonidan, u bo'sh bo'lsa — Ma'lumotlar qadamidagi parametr birligidan olinadi; ikkalasi ham bo'lmasa "birlik?" belgisi ko'rinadi (bosilganda birlik maydoni ochiladi). Ikki birlik farq qilsa, qatorda ogohlantirish belgisi chiqadi — dastur birlikni o'zgartirmaydi. Reestrdan tanlash va korrelyatsiya / qamrov sozlamalari — sarlavhadagi "Ko'proq" menyusida.

**Muhim qoida.** Kalibrlanayotgan asbobning ruxsat etilgan xatosi (MPE) hech qachon avtomatik ravishda noaniqlik manbai bo'lmaydi. MPE faqat muvofiqlikni baholash uchun kiritiladi (10-bo'lim). Etalon reestridagi MPE / tolerans ham manba sifatida taklif qilinmaydi.

### 3.3. Korrelyatsiya

- **O'lchashlar juftlangan** belgisi qo'yilsa, korrelyatsiya koeffitsiyenti kuzatuvlardan hisoblanadi (A tur).
- **B turi kovariatsiyasi u_B(xᵢ,xⱼ)** faqat ikkala kattalik umumiy etalon, asbob yoki tuzatmaga bog'liq bo'lganda kiritiladi (JCGM 100:2008 §5.2.4, F.1.2.3). Aks holda 0 qoldiring.

Natijalarda korrelyatsiyaning u_c ga ta'siri alohida ko'rsatiladi.

### 3.4. ν_eff va qamrov koeffitsiyenti k

`ν_eff` Welch–Satterthwaite formulasi bilan hisoblanadi (JCGM 100:2008 G.4.1). **Qamrov koeffitsiyenti k** sozlamasi:

- **Styudent bo'yicha, ν_eff dan** — k = t_P(ν_eff);
- **k = 2 (qat'iy)** — EA-4/02 M:2022 bo'yicha.

ν_eff kasr bo'lganda standart qoida — **Pastga butunlash (⌊ν⌋)**: k = t_P(⌊ν_eff⌋) (JCGM 100:2008 G.4.1, 1-izoh). **Interpolyatsiya** — ixtiyoriy laboratoriya sozlamasi. Qo'llanilgan qoida hisobotda yoziladi.

### 3.5. Yaxlitlash

Oraliq hisoblar yaxlitlanmaydi. Yaxlitlash faqat hisobotda bajariladi:

- U — ko'pi bilan 2 ta qiymatli raqam (ILAC P14:09/2020 §5). Yuqoriga yaxlitlashdan keyin ham 2 ta raqam qoladi: 0,0999 → 0,10.
- y — U ning oxirgi xonasigacha, "yarimni noldan uzoqqa" qoidasi bilan (Excel ROUND bilan mos): −0,125 → −0,13.

Eksport fayllarida sonlar yaxlitlanmagan holda beriladi, yaxlitlangan ko'rinish alohida qatorda turadi.

### 3.6. Model turi va MPE

**Model turi** sozlamasi model natijasi nima ekanini bildiradi: **ko'rsatish xatosi E = X − X_ref**, **kattalik qiymati Y (nominal bilan)** (bunda **Nominal qiymat** ham kiritiladi) yoki **ko'rsatilmagan**.

Dastur natijani o'zicha "xato" deb faraz qilmaydi. Model turi ko'rsatilmagan bo'lsa, muvofiqlik bayonoti berilmaydi. Eski saqlangan hisoblarda model turi — "ko'rsatilmagan".

### 3.7. Tekshiruv natijalari (linter) va asoslangan qabul

Har bir hisobdan keyin dastur natijani qoidalar bo'yicha tekshiradi va **Tekshiruv natijalari** bo'limida topilmalarni ko'rsatadi. Daraja uch xil: **Xato**, **Ogohlantirish**, **Ma'lumot**. Har bir topilmada "Nima uchun" va "Qanday tuzatish" izohi hamda manba bandi bor. Qoidalar ro'yxati — [linter qoidalari](../LINTER_RULES.md) da.

Xato yoki ogohlantirishni tuzatib bo'lmasa, uni **Asoslangan holda qabul qilish** mumkin: **Asos** maydoniga kamida 10 belgili izoh yoziladi va **Tasdiqlash** bosiladi. Izoh audit iziga (rol va vaqt bilan) yoziladi va hisobotda chiqadi.

- Qabul qilinmagan "xato" darajasidagi topilma bo'lsa, hisobot **RASMIY EMAS** suv belgisi bilan chiqadi.
- Barcha topilmalar bosma hisobotda ko'rinadi; ularni yashiradigan sozlama yo'q.
- U = 0 yoki U < CMC bo'lgan natija ogohlantirishsiz hisobotga chiqmaydi. Laboratoriya sozlamasi: **Hisobotda aniq belgilash** (standart) yoki **Hisobotni bloklash**.

### 3.8. Misol: 10 kg tosh kalibrlash

Manba: EA-4/02 M:2022, Supplement 1, S2.2–S2.11 (S2.9 byudjet jadvali), 29–30-betlar. Test misoli: `ea4-02-s2` (verified).

Model: `mX = mS + mD + dm + mC + B`, natija birligi mg. Sozlamalar: P = 0,9545, **k = 2 (qat'iy)**.

Kirish qiymatlari: mS = 10 000 005 mg, dm = 20 mg, qolganlari 0.

| Manba | Parametr | Taqsimot | Qiymat |
|---|---|---|---|
| m_S: sertifikat U = 45 mg, k = 2 (S2.3) | mS | Normal | U = 45, k = 2 |
| m_D: ±15 mg (S2.4) | mD | To'rtburchak | a = 15 |
| δm: s_p = 25 mg, n = 3 (S2.8) | dm | Normal | `25 / sqrt(3)`, k = 1 |
| δm_C: ±10 mg (S2.5) | mC | To'rtburchak | a = 10 |
| δB: ±10 mg (S2.6) | B | To'rtburchak | a = 10 |

Manbadagi natija:

| Kattalik | Manba qiymati | Manba bandi |
|---|---|---|
| m_X | 10 000,025 g | S2.9 |
| u(m_X) | 29,2 mg | S2.9 |
| k | 2 | S2.10 |
| U | 58 mg | S2.10 |

Izoh: manba U ni yaxlitlangan u = 29,2 mg dan hisoblagan (2 × 29,2 ≈ 58). Dastur oraliq qiymatlarni yaxlitlamaydi: u_c = 29,26 mg, U = 58,52 mg, hisobotda 2 ta qiymatli raqamgacha — 59 mg. Farq manbaning oraliq yaxlitlashidan; test toleransida shu sabab yozilgan.

ν_eff qoidasiga misol: `jcgm100-h1` (JCGM 100:2008, H.1, 79–84-betlar) — ν_eff = 16,7, P = 99 % da k = t₉₉(16) = 2,92, u_c = 32 nm, U₉₉ = 93 nm. Bu yerda ν_eff 16 ga pastga butunlanadi.

### 3.9. Kragten jadvali (LPU bilan solishtirish)

Kragten usuli (EURACHEM/CITAC QUAM:2012, Appendix E.2) — hosilalarni sonli yaqinlashtirish: har bir kirish kattaligi navbat bilan o'z standart noaniqligiga oshiriladi, `u(y, xᵢ) = f(… xᵢ + u(xᵢ) …) − f(x)`, so'ng `u(y)² = Σ u(y, xᵢ)²` (korrelyatsiya bo'lsa — E.2.7 hadi `2·r·u(y, xᵢ)·u(y, xⱼ)` qo'shiladi).

Dasturda bu **solishtirish ko'rinishi**: Natija → Byudjet → **Kragten**. Natija (y, u_c, U, k) har doim LPU bo'yicha qoladi; Kragten jadvali uni almashtirmaydi. Ekranda Kragten bo'yicha u(y), LPU bo'yicha u_c va ularning nisbiy farqi ko'rsatiladi; dastur farq bo'yicha xulosa chiqarmaydi (chegara yo'q). Farqning sababi — model nochiziqligi (QUAM:2012 E.3.3). "Byudjet asosnomasi" hisobotida to'liq jadval, sertifikat ilovasida bitta qator chiqadi.

Cheklovlar: bitta chiqishli oshkor model (ko'p chiqishli va oshkor bo'lmagan modelda ko'rinish o'chiq, sababi yozib qo'yiladi); faqat musbat tomonga oshirish; `xᵢ + u(xᵢ)` da model aniqlanmagan bo'lsa (masalan, nolga bo'lish) — jadval berilmaydi. LPU u_c ga 2-tartibli hadlar kirgan bo'lsa, jadval ostida izoh chiqadi — Kragten ularni alohida hisobga olmaydi.

Misol. Manba: EURACHEM/CITAC QUAM:2012, Example A1, Table A1.3 (40-bet). Etalon qiymatlar: `tests/fixtures/quam2012/A1.3.json` (verified, katak havolalari bilan). Model: `c = 1000 * m * P / V`, mg/l.

| Kirish | xᵢ | u(xᵢ) | u(y, xᵢ) — manba | u(y, xᵢ)² — manba |
|---|---|---|---|---|
| P | 0,9999 | 0,000058 | 0,05816 (C10) | 0,00338 (C11) |
| m | 100,28 | 0,05 | 0,49995 (D10) | 0,24995 (D11) |
| V | 100,00 | 0,07 | −0,70140 (E10) | 0,49196 (E11) |

| Kattalik | Qiymat | Manba |
|---|---|---|
| c | 1002,69972 mg/l | B9 |
| u(c)² — Kragten | 0,74529 | B11 |
| u(c) — Kragten | 0,9 mg/l (dasturda 0,8633) | B13 |
| u_c — LPU (dastur) | 0,8637 mg/l | — |
| Nisbiy farq | −0,046 % | — |

## 4. Monte-Karlo usuli (JCGM 101:2008)

**Natijalar** yorlig'idagi **Monte-Karlo tekshiruvi (JCGM 101:2008)** bo'limida **Simulyatsiyani boshlash** bosiladi. Hisob fon oqimida bajariladi, jarayon ko'rsatiladi, **Bekor qilish** bilan to'xtatish mumkin.

### 4.1. Sozlamalar

| Sozlama | Tanlov | Izoh |
|---|---|---|
| Hisob maqsadi | **GUM tekshiruvi (δ/5)** yoki **Oddiy MCM (δ)** | standart — GUM tekshiruvi |
| Sinovlar soni M | **Adaptiv M** yoki **Qat'iy M** | standart — adaptiv (JCGM 101:2008 §7.9.4); M chegarasi 10⁷ |
| n_dig | u(y) dagi ishonchli qiymatli raqamlar soni | standart 2; sonli tolerans δ shundan olinadi (§7.9.2) |
| Interval turi | **Eng qisqa interval** yoki **Simmetrik interval** | standart — eng qisqa |
| **Urug' (seed)** | butun son | standart 20261110 |

Generator — kengaytirilgan Wichmann–Hill (JCGM 101:2008 C.3.3). A tur kirishlari siljitilgan Styudent t taqsimotidan (§6.4.9), B tur kirishlari o'z taqsimotidan olinadi.

### 4.2. GUM natijasini tekshirish

GUM tekshiruvida Monte-Karlo intervali GUM intervali bilan solishtiriladi (JCGM 101:2008 §8). Bunda Monte-Karlo sonli toleransi δ/5 bo'lishi kerak (§8.2). Natija: **GUM natijasi tasdiqlandi** yoki **GUM natijasi tasdiqlanmadi**. Tasdiqlanmasa, hisobotda natija sifatida Monte-Karlo intervali ko'rsatiladi.

- M chegarasiga yetilsa yoki qat'iy M yetarli bo'lmasa — "barqarorlashmadi" topilmasi chiqadi va hisobotda "erishilgan 2s" yoziladi. n_dig = 2 va δ/5 bilan bu ko'p hisobda kutilgan holat.
- Toleransni δ ga tushirish — faqat laboratoriya sozlamasi; hisobotda belgi bilan chiqadi.
- **Oddiy MCM** da δ va §8 xulosasi berilmaydi.
- Erkinlik darajasi ν ≤ 2 bo'lgan t-kirishda u(y) aniqlanmagan — faqat qamrov intervali beriladi.
- Korrelyatsiyalangan kirishlar orasida normal bo'lmagan taqsimot bo'lsa, Monte-Karlo natijasi berilmaydi (GUM natijasi amal qiladi). Istisno — juftlangan A tur kuzatuvlari.

### 4.3. Takrorlanuvchanlik

Bir xil urug' va bir xil sozlamalar bir xil natija beradi. Urug', generator nomi, M va n_dig hisobotda yoziladi.

Turli brauzer dvigatellarida xom (yaxlitlanmagan) qiymat oxirgi xonada farq qilishi mumkin — nisbiy farq 1·10⁻¹⁴ dan oshmaydi; yaxlitlangan natija bir xil. Sababi: tasodifiy sonlar ketma-ketligi hamma joyda bir xil, lekin `log`, `sin`, `cos` funksiyalari dvigatellarda oxirgi xonada farq qiladi. Bit darajasidagi takrorlanuvchanlik faqat bir xil JS dvigateli versiyasi ichida kafolatlanadi. Hisobotda hisob bajarilgan brauzer qayd etiladi. Chegara (1·10⁻¹⁴) avtomatik tekshiriladi (Chromium, Firefox, WebKit); shartlanganligi yomon ayrim hosila kattaliklar (masalan, deyarli singular kovariatsiya matritsasining eng kichik xos qiymati) bundan mustasno — ularning ro'yxati va o'lchangan farqlar validatsiya hisobotida. Brauzerning faqat qisqa nomi va versiyasi yoziladi (hisob fayli va bosma hisobot pastida).

Dvigatelning 2.6.0 versiyasidan oldin saqlangan Monte-Karlo natijalari eski generator bilan aynan takrorlanadi; yangi hisoblar faqat Wichmann–Hill generatorida bajariladi.

### 4.4. Misol: to'rtta normal kirishli additiv model

Manba: JCGM 101:2008, §9.2.2, Table 2, 35–37-betlar. Test misoli: `jcgm101-9-2-2-mcm-adaptive` (verified).

Model: `Y = X1 + X2 + X3 + X4`. Har bir kirish: baho 0, normal taqsimot, standart noaniqlik 1. P = 0,95. Sozlamalar: adaptiv M, n_dig = 2, GUM tekshiruvi (δ/5), simmetrik interval.

| Kattalik | Manba qiymati (Table 2, Adaptive MCM) |
|---|---|
| y | 0,00 |
| u(y) | 2,00 |
| 95 % qamrov intervali | [−3,92; 3,92] |
| M | 1,23·10⁶ va 1,02·10⁶ (manbaning ikki qo'llanishi) |
| GUM tekshiruvi | tasdiqlangan |

M tasodifiy kattalik, shuning uchun faqat tartibi solishtiriladi. Xuddi shu model qat'iy M = 10⁶ bilan — `jcgm101-9-2-2-mcm`.

### 4.5. Noaniqlik tasmasidagi gistogramma

Monte-Karlo bajarilgach, natija kartasidagi noaniqlik tasmasida yashil ustunlar paydo bo'ladi — bu chiqish kattaligi qiymatlarining gistogrammasi (JCGM 101:2008 §7.5.2). Uni shunday o'qing:

- Ustun balandligi — zichlik (katakdagi qiymatlar ulushi katak kengligiga bo'lingan). Ustunlar va GUM ning normal egri chizig'i bitta zichlik o'qida chizilgan, shuning uchun ularni to'g'ridan-to'g'ri solishtirish mumkin: ustunlar egri chiziqqa yopishsa — taqsimot normalga yaqin; qiyshiq yoki yassi bo'lsa — GUM intervali va Monte-Karlo intervali farq qilishi kutiladi.
- Kataklar soni — 100 ta teng katak; soha — tartiblangan qiymatlarning 0,05 % va 99,95 % kvantillari orasi. Bu faqat ko'rsatish parametri (loyiha qarori), y, u(y) va qamrov intervaliga ta'sir qilmaydi — ular barcha M qiymatdan hisoblanadi.
- **Oraliqdan tashqarida: N (… %)** — shu sohadan yoki tasmaning ko'rinadigan qismidan tashqarida qolgan qiymatlar soni. Ular yo'qolmagan: natijada hisobga olingan, faqat chizilmagan.
- "Bu Monte-Karlo natijasi gistogrammasiz saqlangan" yozuvi — hisob gistogramma qo'shilishidan oldin bajarilgan; Monte-Karlo qayta ishga tushirilsa, gistogramma chiziladi.

Gistogramma hisob fayliga (JSON) eksport qilinmaydi va bosma hisobotda chiqmaydi (tasma faqat ekranda). Ko'p chiqishli modellarda gistogramma yo'q.

**O'quv laboratoriyasi** dagi Monte-Karlo ko'rgazmasida animatsiya tugagach **Dvigatel gistogrammasi bilan solishtirish** tugmasi o'quv gistogrammasi ustiga dvigatel hisoblagan gistogrammani ikkinchi rangda chizadi.

### 4.6. Fizik chegara va MCM qarori

Ba'zi kattaliklar fizik chegaraga ega: tozalik 100 % dan oshmaydi, konsentratsiya manfiy bo'lmaydi. Natija shunday chegaraga yaqin bo'lsa, normal yoki t-taqsimotga asoslangan y ± U oralig'i chegaradan tashqariga chiqishi mumkin — bunda GUM natijasini Monte-Karlo bilan tekshirish kerak (JCGM 101:2008 §5.7, §5.8).

- **Natija** ekranida, **Hisob sozlamalari** kartasida **Fizik chegara** maydonlari bor: quyi va yuqori chegara. Bu — **o'lchanuvchi Y ning** chegarasi, **Y birligida** (kirish kattaliklariniki emas). Ikkalasi ham ixtiyoriy; ikkalasi berilsa quyi chegara yuqorisidan kichik bo'lishi kerak.
- Chegara berilgan va |y − chegara| < U bo'lsa, dastur Monte-Karlo tekshiruvini talab qiladi va uni avtomatik boshlaydi. Tekshiruv bajarilmagan bo'lsa, hisobot "QORALAMA" belgisi bilan chiqadi.
- Chegara **faqat shu qarorga** ta'sir qiladi: y, u_c, U va k o'zgarmaydi; natija ham, Monte-Karlo namunalari ham chegarada kesilmaydi.
- y chegaradan tashqarida bo'lsa, ogohlantirish chiqadi — kiritilgan chegarani va ma'lumotni tekshiring.
- Hisobotda bitta satr chiqadi: "Fizik chegara: [quyi; yuqori] — JCGM 101:2008 §5.7". Chegara hisob fayliga (JSON) yoziladi.
- Shablon chegaraning standart qiymatini berishi mumkin; siz kiritgan qiymat ustun. Tasdiqlangan shablon sozlamalarni qulflagan bo'lsa, maydon o'zgartirilmaydi.
- Regressiya, top-down va maxsus rejimlarga qo'llanilmaydi.

## 5. Ko'p chiqishli va oshkor bo'lmagan modellar (JCGM 102:2011)

### 5.1. Bir nechta chiqish kattaligi

**O'lchash modeli** bo'limida **Chiqish formulasi qo'shish** bilan ikkinchi va keyingi formulalar qo'shiladi. Natija — vektor: har bir chiqish uchun y, u, U, chiqishlar orasidagi kovariatsiya va **Chiqishlarning korrelyatsiya matritsasi r(y_i, y_j)** avtomatik hisoblanadi (U_y = C_x·U_x·C_xᵀ, JCGM 102:2011 §6.2).

- Har bir chiqishning U qiymati — alohida, o'z bir o'lchovli qoidasi bilan.
- Birgalikdagi qamrov faqat **Qamrov sohasi** orqali beriladi: ellips yoki ellipsoid (k_p) va to'g'ri burchakli soha (k_q) — JCGM 102:2011 §6.5. Ikki chiqishda ellips chizmasi ko'rsatiladi.
- Bitta chiqishli hisobning natijasi va hisob yo'li o'zgarmagan.
- MCM qarori (4.6-band) har bir chiqish uchun alohida chiqariladi; **Fizik chegara** ham har chiqish uchun alohida kiritiladi (bitta chiqishli hisobga ikkinchi chiqish qo'shilganda kiritilgan chegara, MPE, CMC va qaror qoidasi birinchi chiqishga ko'chadi, bitta chiqishga qaytilganda — qaytadi; bu haqda bildirishnoma chiqadi). Biror chiqishda Monte-Karlo talab qilinsa, ko'p o'lchovli Monte-Karlo avtomatik boshlanadi va holati natija ustidagi nishonda ko'rsatiladi; bajarilmagan bo'lsa, hisobot "QORALAMA" belgisi bilan chiqadi.
- **Chiqishga xos sozlamalar.** Ko'p chiqishli hisobda **B tur** qadamidagi sozlamalarda **Chiqish kattaligi** tanlovi paydo bo'ladi: model turi, MPE, diapazon, CMC (jumladan reestrdagi CMC jadvali), qaror qoidasi va chegaralar tanlangan chiqish uchun kiritiladi — har bir chiqish uchun alohida. Natija va hisobotda har chiqish o'z **Muvofiqlikni baholash** bloki bilan chiqadi; qaror qoidasi har chiqish uchun alohida tasdiqlanadi. Umumiy sozlamada chiqishga xos qiymat qolgan bo'lsa (fayldan ochilgan eski hisob), tekshiruv natijalarida ogohlantirish chiqadi; CMC qolgan bo'lsa — xato.
- Ko'p o'lchovli Monte-Karlo ham bor (JCGM 102:2011 §7). Ikki chiqishda Monte-Karlo natijasidan **Eng kichik qamrov sohasi (yaqinlashuv)** ham ko'rsatiladi.

### 5.2. Oshkor bo'lmagan model

h(Y, X) = 0 ko'rinishidagi model (JCGM 102:2011 §6.3) qo'llab-quvvatlanadi, lekin hozircha faqat hisob fayli (JSON) yoki shablon orqali kiritiladi — asosiy ekranda kiritish shakli yo'q. Har bir noma'lum uchun boshlang'ich qiymat majburiy: dastur uni o'ylab topmaydi. Yechim yaqinlashmasa yoki tenglamalar sistemasi singular bo'lsa, natija o'rniga xato topilmasi chiqadi.

### 5.3. Cheklovlar

- **Oshkor bo'lmagan modelda Monte-Karlo.** Monte-Karlo bunday modelda ham bajariladi: har bir sinovda kirish kattaliklari tanlab olinadi va tenglama LPU dagi usul (Nyuton) bilan yechiladi, boshlang'ich nuqta — LPU bahosi; dastur modelni jimgina chiziqlashtirmaydi. MCM qarori (4.6-band) Monte-Karlo ni talab qilsa, u oshkor modeldagidek avtomatik ishga tushadi; hisobotda usul satri chiqadi (iteratsiyalar soni, yaqinlashmagan sinovlar soni). Birorta sinovda tenglama yechilmasa, natija **berilmaydi** (sinovlar tashlab yuborilmaydi) — xabarda yechilmagan va bajarilgan sinovlar soni ko'rsatiladi, hisobot "QORALAMA" belgisi bilan chiqadi (bloklanmaydi). Nochiziqlilik sharti (4.6-band, (a)) bu modelda baholanmaydi — hisobotda shunday yoziladi. Har sinovda tenglama yechilgani uchun hisob oshkor modeldagidan sekinroq (noma'lumlar ko'p bo'lsa — o'nlab soniya); jarayonni bekor qilish mumkin. Manbada (JCGM 102:2011 §9.5) bunday model uchun Monte-Karlo son qiymatlari yo'q — dastur natijasi oshkor yozuv bilan tenglik orqali tekshirilgan.
- **Bir nechta noma'lum — sozlamalar.** Bir nechta noma'lumli oshkor bo'lmagan hisobda **B tur** qadamidagi sozlamalarda **Chiqish kattaligi** tanlovi noma'lumlarni ko'rsatadi: model turi, MPE, diapazon, CMC, qaror qoidasi va chegaralar tanlangan noma'lum uchun kiritiladi; natija va hisobotda har biri o'z muvofiqlik bloki bilan chiqadi.
- Eng kichik qamrov sohasi — faqat ikki chiqish uchun.
- Ko'p chiqish va ko'p kalibrlash nuqtasi birga bo'lsa, yagona k yo'q; birgalikdagi qamrov har bir nuqta uchun alohida.
- Chiqishlar korrelyatsiyasi bo'yicha linter chegarasi (|r| > 0,5) egasi tasdig'ini kutmoqda.

### 5.4. Misol: ikki chiqishli additiv model

Manba: JCGM 102:2011, §9.2.2, Table 3, 36-bet. Test misoli: `jcgm102-9-2-2-guf` (verified).

Model: `Y1 = X1 + X3`, `Y2 = X2 + X3`. Har bir kirish: baho 0, normal taqsimot, standart noaniqlik 1. P = 0,95.

| Kattalik | Manba qiymati (Table 3, GUF) |
|---|---|
| y1, y2 | 0,000; 0,000 |
| u(y1), u(y2) | 1,414; 1,414 |
| r(y1, y2) | 0,500 |
| k_p (ellips) | 2,45 |
| k_q (to'rtburchak) | 2,24 |

Chiqishlar umumiy X3 kirishi tufayli korrelyatsiyalangan.

## 6. Regressiya (kalibrlash egri chizig'i)

**Regressiya** yorlig'ida **Kalibrlash nuqtalari** jadvaliga x va y qiymatlari kiritiladi (Excel dan nusxalab qo'yish mumkin: 2 ustun — x, y; 3 ustun — x, y, u(y); 4 ustun — x, u(x), y, u(y)). **Usul** va **Model** tanlanadi, kerak bo'lsa **To'g'ri bashorat: x → Y(x)** va **Teskari bashorat: y₀ → x̂₀** maydonlari to'ldiriladi, keyin **Hisoblash**.

| Usul | Holat |
|---|---|
| OLS va bashoratlar | verified (JCGM 100:2008 H.3; QUAM:2012 A5, E.4) |
| WLS, GLS, WTLS | WLS — verified (ISO 28037:2026 E.2.2); WTLS «GUM ga mos» (yangi hisoblarda standart) — verified (ISO 28037:2026 E.3.2); WTLS avvalgi yaqinlashuvi (eski hisoblar) va GLS — unverified. Natija kartasi **x₀ ± U** (teskari baholash) yoki **y₀ ± U** (to'g'ri baholash) — ISO 28037:2026 §10.2, §10.3; OLS da ν = N − 2 |
| 2- va 3-darajali polinom | unverified |

Tasdiqlanmagan usul ishlatilsa, hisobotda belgi chiqadi.

**Regressiya natijasini GUM hisobida ishlatish.** Teskari baholash natijasini (x₀ va u(x₀)) kirish kattaligi sifatida olish uchun regressiya hisobini **Saqlash…** orqali saqlang, so'ng GUM hisobining **B tur** qadamida **Ko'proq → Regressiyadan olish…** ni tanlang: saqlangan hisob va kirish kattaligi tanlanadi, kerak bo'lsa shu egri chiziq uchun boshqa y₀ kiritiladi. Kirish kattaligining qiymati x₀ ga, uning manbasi u(x₀) ga (normal taqsimot, k = 1, ν — regressiyadan) teng bo'ladi; u(x₀) u(y₀) ni o'z ichiga oladi — takrorlanuvchanlikni alohida kiritmang (kiritilsa, ogohlantirish chiqadi). Bu **nusxa**: saqlangan regressiya keyin o'zgarsa, GUM hisobi o'zgarmaydi; qiymat yoki manba qo'lda o'zgartirilsa, bog'lanish uziladi. Bitta egri chiziqdan ikki kirish olinsa, ular orasidagi kovariatsiya taklif qilinadi va faqat **Kovariatsiyani qo'llash** bosilganda qo'shiladi; uning formulasi — loyiha hosilasi, hisobotda "(unverified)" belgisi bilan chiqadi. Faqat to'g'ri chiziq va teskari baholash uchun.

### 6.1. Misol: termometr kalibrlash

Manba: JCGM 100:2008, Annex H.3 (H.3.3, Table H.6, H.3.4), 89–92-betlar. Test misoli: `jcgm100-h3` (verified).

Usul — OLS, 1-darajali model, tayanch nuqta t₀ = 20 °C, 30 °C da to'g'ri bashorat. Kalibrlash nuqtalari (Table H.6, 2- va 3-ustunlar):

| t_k, °C | b_k, °C |
|---|---|
| 21,521 | −0,171 |
| 22,012 | −0,169 |
| 22,512 | −0,166 |
| 23,003 | −0,159 |
| 23,507 | −0,164 |
| 23,999 | −0,165 |
| 24,513 | −0,156 |
| 25,002 | −0,157 |
| 25,503 | −0,159 |
| 26,010 | −0,161 |
| 26,511 | −0,160 |

| Kattalik | Manba qiymati | Manba bandi |
|---|---|---|
| y₁ (kesishma) | −0,1712 °C | H.3.3 |
| s(y₁) | 0,0029 °C | H.3.3 |
| y₂ (qiyalik) | 0,00218 | H.3.3 |
| s(y₂) | 0,00067 | H.3.3 |
| r(y₁, y₂) | −0,930 | H.3.3 |
| s | 0,0035 °C | H.3.3 |
| ν | 9 | H.3.4 |
| b(30 °C) | −0,1494 °C | H.3.4 |
| u_c[b(30 °C)] | 0,0041 °C | H.3.4 |

30 °C kalibrlash diapazonidan tashqarida, shuning uchun dastur ekstrapolyatsiya haqida ogohlantiradi.

## 7. Top-down

**Top-down** yorlig'i uch qadamli usta: **Ma'lumot turi**, **Ma'lumot kiritish**, **Byudjet va natija**. Noaniqlik validatsiya va sifat nazorati ma'lumotlaridan baholanadi: Nordtest TR 537 bo'yicha u(R_w) (laboratoriya ichidagi takrorlanuvchanlik) va u(bias); QUAM:2012 bo'yicha recovery R_m va t-test, darajaga bog'liq noaniqlik, empirik (usul bilan belgilanadigan) kattalik. u(R_w) manbalari: nazorat namunasi qatori, dublikatlar farqi, nazorat kartasi chegaralari, tayyor s yoki CV %. Bias manbalari: sertifikatlangan namuna (CRM), malaka sinovi raundlari (PT), recovery.

Qoidalar:

- Har bir kattalik yo birlikda, yo nisbiy shkalada beriladi; nisbiy va mutlaq qiymatlarni aralashtirish — xato.
- k = 2 (P ≈ 95 %). ν_eff hisoblanadi va ko'rsatiladi; ν_eff < 30 bo'lsa ogohlantirish va t_P(⌊ν_eff⌋) taklifi chiqadi, lekin k avtomatik o'zgarmaydi.
- Bir omil ikki marta hisoblangan bo'lsa, ogohlantirish chiqadi va bosma hisobotda ham ko'rinadi.
- Empirik kattalikda bias kiritilsa, tayanch qiymat qaysi usul bilan olingani so'raladi.

Yangi hisobda standart tanlanadi: **ISO 11352:2025** (standart qiymat; PT bo'yicha u(C_ref,i) = 1,25·s_R/√n, minimal ma'lumot ogohlantirishlari) yoki **Nordtest TR 537 ed. 4**; s_R asosida — **ISO 21748:2017** (n_r ta takror o'rtachasi, u(δ̂)). Qo'llangan standart va formula raqamlari hisobotda yoziladi; avval saqlangan hisoblar o'zgarmaydi. Unverified qismlar: u(δ̂) va n_r > 1 (manbada raqamli misol yo'q), avvalgi usuldagi laboratoriya s_r tekshiruvi va s_R ni moslash.

### 7.1. Misol: suvda ammoniy azoti (NH₄-N)

Manba: Nordtest TR 537 ed. 4 (2017), §3.2 (1–6-qadamlar), §3.3, Appendix 4; 10, 11, 40-betlar. Test misoli: `nordtest-tr537-nh4n` (verified).

Nisbiy shkala (%). u(R_w) — nazorat kartasi chegaralaridan: ±3,34 % (2s). Bias — 6 ta PT raundidan:

| Raund | Bias, % | s_R, % | Laboratoriyalar soni |
|---|---|---|---|
| 1999-1 | 2,5 | 10 | 31 |
| 1999-2 | 2,7 | 7 | 36 |
| 2000-1 | 1,9 | 8 | 32 |
| 2000-2 | 1,4 | 10 | 35 |
| 2001-1 | 1,8 | 7 | 36 |
| 2001-2 | 2,9 | 11 | 34 |

| Kattalik | Manba qiymati | Manba bandi |
|---|---|---|
| u(R_w) | 1,67 % | §3.2, 4-qadam |
| RMS_bias | 2,26 % | Appendix 4 |
| u(C_ref) | 1,52 % | Appendix 4 |
| u(bias) | 2,73 % | §3.2, 4-qadam |
| u_c | 3,20 % | §3.2, 5-qadam |
| k | 2 | §3.2, 6-qadam |
| U | 6,40 % | §3.2, 6-qadam |

Manba yakuniy qiymatni 7 % gacha yuqoriga yaxlitlagan.

## 8. Maxsus rejimlar

**Maxsus rejimlar** yorlig'ida to'rtta rejim bor. Hisobotda har doim yondashuv nomi va cheklovlar yoziladi.

### 8.1. Namuna olish (UfS:2019) — verified

Dublikat usuli: har bir ob'ektdan ikki namuna, har bir namunada ikki tahlil. Klassik va robust ichma-ich ANOVA namuna olish va tahlil tarkibiy qismlarini ajratadi. Klassik ANOVA manba bilan to'liq aniqlikda mos; robust ANOVA — 4 ta qiymatli raqamgacha (algoritm manba tavsifidan qayta tiklangan).

Misol. Manba: EURACHEM/CITAC UfS:2019, Example A1 (Table A1.1, Figure A1.2), 40–41-betlar. Test misoli: `ufs-a1-nitrate-classical` (verified). Issiqxona salatida nitrat, mg/kg; 8 ob'ekt × 2 namuna × 2 tahlil:

| Ob'ekt | S1A1 | S1A2 | S2A1 | S2A2 |
|---|---|---|---|---|
| A | 3898 | 4139 | 4466 | 4693 |
| B | 3910 | 3993 | 4201 | 4126 |
| C | 5708 | 5903 | 4061 | 3782 |
| D | 5028 | 4754 | 5450 | 5416 |
| E | 4640 | 4401 | 4248 | 4191 |
| F | 5182 | 5023 | 4662 | 4839 |
| G | 3028 | 3224 | 3023 | 2901 |
| H | 3966 | 4283 | 4131 | 3788 |

| Kattalik | Manba qiymati (Figure A1.2, klassik ANOVA) |
|---|---|
| O'rtacha | 4345,5625 |
| s (jami) | 774,5296 |
| s (ob'ektlar orasida) | 556,2804 |
| s (namuna olish) | 518,16089 |
| s (tahlil) | 148,18063 |

### 8.2. Sifatli testlar (AQA:2021) — verified

2×2 jadvaldan sezgirlik, o'ziga xoslik, ehtimollik nisbati (LR) va posterior ehtimol hisoblanadi. Ishonch intervali: standart bo'yicha hisobotda faqat Wilson intervali; Clopper–Pearson — laboratoriya sozlamasi, tanlansa hisobotda faqat u chiqadi. Usul nomi va P hisobotda yoziladi.

Misol. Manba: EURACHEM/CITAC AQA:2021, Example E3 (Table E3.1, Eq. E3.1), §4.3 Eq. (6); 17 va 28-betlar. Test misoli: `aqa-e3-emit-cocaine` (verified). Kirish: noto'g'ri musbat ulushi FP = 0,009, noto'g'ri manfiy ulushi FN = 0,056, tarqalganlik P(+) = 0,2. Manbadagi natija: musbat natijaning posterior ehtimoli PP = 0,963.

### 8.3. Mikrobiologiya (ISO 19036:2019)

Yangi hisob ISO 19036:2019 bo'yicha bajariladi: texnik noaniqlik, matritsa hissasi, Puasson va tasdiqlash hissalari yig'iladi, k = 2. Natija aniqlash chegarasidan (LOQ) past bo'lsa, son emas, interval beriladi. U 2 ta qiymatli raqamgacha oddiy yaxlitlanadi (§9.1); ILAC P14 bo'yicha yuqoriga yaxlitlash — sozlama, qo'llangan usul hisobotda yoziladi. Hisob standartning ishlangan misollari bilan solishtirilgan. Standart ko'rsatilmagan eski saqlangan hisob avvalgi (tekshirilmagan) usulda ochiladi va ogohlantirish bilan chiqadi.

### 8.4. Tibbiy laboratoriya (ISO/TS 20914:2019)

Hisob ISO/TS 20914:2019 ning ishlangan misollari (Annex A va C) bilan tekshirilgan; standart matni repozitoriyda yo'q (pullik). Har bir IQC darajasi uchun o'rtacha, CV yoki SD va natijalar sonini kiriting; 4–5-ustunlarda darajaning qo'llanish oralig'ini ko'rsating — natijaga oraliq bo'yicha daraja tanlanadi (oraliq berilmasa eng yaqin o'rtacha bo'yicha, ogohlantirish bilan). Qo'shimcha: aniqlik turi (uzoq muddatli yoki takrorlanuvchanlik), lotlar / bir xil tizimlar / davrlar bo'yicha birlashtirish, CRM bo'yicha u_bias va "Tuzatish qo'llanadi" belgisi, log₁₀ shkala, ruxsat etilgan noaniqlik bilan solishtirish (yaroqlilik bahosi — muvofiqlik bayonoti emas). U oddiy yaxlitlash bilan 2 ta qiymatli raqamgacha yaxlitlanadi (§5.4, Option B); usul hisobotda yoziladi. Hisoblangan o'lchanuvchilar (anion gap, eGFR va b.) GUM rejimida hisoblanadi. Misol raqamlari berilmaydi.

## 9. Laboratoriya

**Laboratoriya** yorlig'ida beshta bo'lim bor: **Etalonlar**, **CMC**, **QC kartalari**, **Malaka sinovlari**, **Validatsiya**. Barcha yozuvlar faqat shu brauzerda (IndexedDB) saqlanadi; har bir yaratish, tahrirlash va o'chirish audit iziga rol va vaqt bilan tushadi.

Rollar: etalonlar va CMC jadvalini laboratoriya administratori tahrirlaydi; xodim QC kartasiga natija qo'shadi va PT / validatsiya ma'lumotini kiritadi. Lokal (mehmon) rejimda rol bo'yicha cheklov ogohlantirish darajasida; mehmon kiritgan reestr yozuvi yoki CMC jadvali hisobotda "ma'lumot" darajasidagi topilma bilan belgilanadi.

### 9.1. Etalonlar reestri

Har bir etalon kartochkasida kalibrlash sertifikatlari saqlanadi (**Kalibrlash qo'shish**): nuqtalar, U, k, amal qilish muddati, kuzatuvchanlik. Kalibrlovchi sifatida faqat tashkilot nomi saqlanadi. **Fayldan import**, **Eksport JSON**, **Eksport CSV** mavjud.

**B-tip** yorlig'idagi **Reestrdan tanlash** hisobga sertifikatning nusxasini yozadi (reestr identifikatori va versiyasi bilan). Reestr keyin o'zgarsa, eski hisob o'zgarmaydi. U, k, ν yoki taqsimot qo'lda o'zgartirilsa, reestr bilan bog'lanish uziladi.

- Muddat o'lchash sanasiga nisbatan tekshiriladi (bugungi sanaga emas). Muddati o'tgan etalon — "xato" darajasidagi topilma, hisobot **RASMIY EMAS** bo'ladi; 30 kun qolganda — ma'lumot.
- Drift va interpolyatsiya manbalari faqat taklif qilinadi: driftni foydalanuvchi belgilab tasdiqlaydi, interpolyatsiya manbasiga raqamni foydalanuvchi kiritadi.
- Kalibrlash intervali tavsiyasi — loyihaning o'z formulasi (ILAC G24 formula bermaydi).

### 9.2. CMC

CMC jadvali — akkreditatsiya sohasi qatorlari. Hisobda CMC kattaligi va X qiymati tanlansa, dastur U ni CMC(X) bilan solishtiradi (ILAC P14:09/2020 §5.5). U < CMC bo'lsa topilma chiqadi; U avtomatik almashtirilmaydi. Soha tashqarisida CMC bilan solishtirilmaydi, alohida topilma chiqadi.

### 9.3. QC kartalari va Westgard qoidalari

Ikki xil Shewhart kartasi bor: **Individual qiymatlar (I–MR)** va **Kichik guruhlar (X̄–R)**. Karta koeffitsiyentlari NIST/SEMATECH e-Handbook §6.3.2.1–6.3.2.2 bilan tekshirilgan. Westgard qoidalari Westgard 1981 bo'yicha; 1₂s darvozasi standart bo'yicha yoqilgan (laboratoriya sozlamasi). R₄s qoidasi seriya belgisisiz ketma-ket juftlikka qo'llansa, bu "loyiha yaqinlashuvi" deb belgilanadi. Bir nechta nazorat materialini guruhlash interfeysda hali yo'q.

### 9.4. Malaka sinovlari (PT)

PT seriyasiga raundlar qo'shiladi (**Raund qo'shish** yoki **Fayldan import**): natija x, tayinlangan qiymat x_pt, σ_pt, noaniqliklar. Dastur z, z′, ζ va E_n ballarini hisoblaydi. Hisoblab bo'lmaydigan ball bo'sh qoladi va sababi ko'rsatiladi; ball avtomatik boshqasiga almashtirilmaydi. PT raundlarini top-down ustasiga bias manbasi sifatida uzatish mumkin.

Ball formulalari ISO 13528:2022 (§9.4–§9.7) bo'yicha, Annex E.4 misoli bilan tekshirilgan; z, z′ va ζ ni baholash chegaralari (|z| ≤ 2 — qoniqarli, |z| ≥ 3 — qoniqarsiz) §9.4.2, §9.6.2 bilan mos. |E_n| ≤ 1 — qoniqarli: bu loyiha qoidasi (Eurachem PT Guide 2021); ISO 13528 §9.7.2 aynan |E_n| = 1 ni harakat signali deb hisoblaydi — farq egasi qarorini kutmoqda. Misol sonlari litsenziyalangan standartdan olingani uchun bu yerda keltirilmaydi.

### 9.5. Usul validatsiyasi

Validatsiya to'plamiga testlar qo'shiladi (**Test qo'shish**):

| Test | Holat |
|---|---|
| Grubbs testi (bitta chetga chiquvchi) | verified — NIST e-Handbook §1.3.5.17.1 |
| Bir omilli ANOVA (s_r, s_b, s_I) | verified — NIST §7.4.3, §2.4.4 |
| Ikki tanlanma t-testi | verified — NIST §1.3.5.3 |
| F-test (ikki dispersiya) | verified — NIST §1.3.5.9 |
| Tiklanish (recovery) t-testi | verified — QUAM:2012 A4 |
| Chiziqlilik (regressiya) | OLS — verified (6-bo'lim) |
| Cochran C testi | unverified — ISO 5725-2:2025 Table 5 bilan solishtiruv kutilmoqda |
| LOD / LOQ | unverified |

**Dastur qiymatni o'zi o'chirmaydi.** Grubbs testi shubhali qiymatni faqat ko'rsatadi. Uni hisobdan **Chiqarish** — foydalanuvchi qarori: kamida 10 belgili izoh kerak, faqat laboratoriya administratori bajaradi, amal audit iziga yoziladi. Takroriy Grubbs testi avtomatik bajarilmaydi.

**Top-down shablon qoralamasi** bo'limida ANOVA va tiklanish natijalaridan foydalanuvchining shaxsiy top-down shabloni (`DRAFT`) yaratiladi (**Qoralama yaratish**).

Misol. Manba: NIST/SEMATECH e-Handbook of Statistical Methods, §1.3.5.17.1 (Grubbs testi). Tekshiruv: `tests/engine/validation.test.js` (verified). Sakkizta qiymat: 199,31; 199,53; 200,19; 200,82; 201,92; 201,95; 202,18; 245,57. Yuqori bir tomonlama test, α = 0,05. Manbadagi natija: G = 2,4687, kritik qiymat 2,032 — eng katta qiymat (245,57) chetga chiquvchi deb belgilanadi. Izoh: manba G ni to'rt xonagacha kesib bergan (dastur qiymati 2,46876…).

## 10. Qaror qoidasi va muvofiqlik bayonoti

Muvofiqlik JCGM 106:2012 §7–8 va ILAC G8:09/2019 bo'yicha baholanadi. **B-tip** yorlig'idagi sozlamalar:

- **Ruxsat etilgan xato MPE (±)** yoki aniq chegaralar — **Pastki chegara**, **Yuqori chegara** (bir yoki ikki tomonlama);
- **Qaror qoidasi**: **tanlanmagan**, **Oddiy qabul (w = 0)**, **Himoya zonasi w = r·U** (**Ko'paytuvchi r** bilan);
- **Bayonot turi**: **Binar (muvofiq / nomuvofiq)** yoki **Binar bo'lmagan (shartli natijalar bilan)**;
- **Mijoz bilan kelishuv (raqami)**.

Dastur qabul oralig'ini, TUR = T / (2U) ni va muvofiqlik ehtimoli p_c ni (normal taqsimot farazida) hisoblaydi.

**Asosiy qoida: qaror qoidasi, chegara yoki model turi ko'rsatilmagan bo'lsa, muvofiqlik bayonoti berilmaydi.** Laboratoriya sozlamasidagi yoki shablondagi standart qoida tanlov maydoniga oldindan qo'yiladi, lekin hisobga faqat foydalanuvchi tasdiqlagandan keyin yoziladi.

TUR bo'yicha topilmalar: TUR < 1 — ogohlantirish; 1 ≤ TUR < 4 — ma'lumot (4:1 nisbati — amaliyot, manba bilan tasdiqlanmagan).

## 11. Hisobot, import va eksport

### 11.1. Hisobot shakllari

**Hisobot shakli** ro'yxatida to'rtta shakl bor: **Kalibrlash sertifikati ilovasi**, **Sinov protokoli bo'limi**, **Noaniqlik byudjeti asosnomasi (CMC)**, **Muvofiqlik bayonoti**.

**Rekvizitlar** oynasida laboratoriya va hujjat rekvizitlari to'ldiriladi. To'ldirilmagan rekvizitlar hisobotda ko'rsatiladi. Rekvizitlar ro'yxati ISO/IEC 17025 §7.8.2.1 ga tayanadi — tekshirilmagan (1.2-bo'lim). Rekvizitlar serverga yuborilmaydi (1.4-bo'lim).

**Tushuntirish ilovasi.** **Ko'proq** menyusidagi **Hisobot shakli va rekvizitlar** oynasida, shakl tanlovidan keyin **Tushuntirishni ilova sifatida qo'shish** belgisi bor (izohi: "Avtomatik izoh, natijaga ta'sir qilmaydi"). Standart holatda u o'chiq. Yoqilsa, hisobot oxirida, yangi sahifada **Ilova. Natijaning avtomatik tushuntirishi** chiqadi: ekrandagi **Tushuntirish** bloki bilan bir xil mazmun (eng katta hissa, A va B tur ulushi, k ning sababi, tekshiruv natijalari) va belgi "Avtomatik izoh — natijaga ta'sir qilmaydi, rasmiy xulosa emas. Hisob hujjati va uning xeshiga kirmaydi." Ko'p nuqtali hisobda ilova faqat joriy nuqta uchun ("Nuqta N / M uchun"). Ilova natijani, hisobot holatini (QORALAMA / Yakuniy, "RASMIY EMAS"), JSON eksportini, xeshni va QR kodni o'zgartirmaydi; AI ishlatilmaydi. Belgi faqat joriy brauzer seansida eslab qolinadi va hisobot shakli tanloviga ta'sir qilmaydi. Tushuntirish bo'lmagan hisobda (masalan, ko'p nuqtali ko'p chiqishli natijada nuqta tanlanmagan bo'lsa) belgi faol emas.

**Laboratoriya turi va o'nlik ajratgich.** **Sozlamalar va ma'lumotlar** oynasining yuqori qismida ikkita sozlama bor. *Laboratoriya turi* (sinov yoki kalibrlash) standart hisobot shaklini belgilaydi: sinov laboratoriyasi uchun — **Sinov protokoli bo'limi**, kalibrlash laboratoriyasi uchun — **Kalibrlash sertifikati ilovasi**; shaklni o'zingiz tanlagan bo'lsangiz, tanlovingiz saqlanadi. Shu tur shablonlar katalogidagi "Laboratoriya turi" filtriga ham qo'yiladi (filtrni tozalash mumkin). *O'nlik ajratgich* ekrandagi va hisobotdagi sonlar ko'rinishini belgilaydi: standart holatda til bo'yicha (o'zbek va rus tilida — vergul, ingliz tilida — nuqta), xohlasangiz — har doim vergul yoki har doim nuqta. Vergul tanlanganda sonlar ro'yxati nuqtali vergul bilan ajratiladi. Bu sozlama hisobga ta'sir qilmaydi; kiritish maydonlari vergulni ham, nuqtani ham qabul qiladi; eksport fayllari unga bog'liq emas: JSON va Excel (.xlsx) da doim nuqta; CSV — interfeys tili bo'yicha (o'zbek va rus tilida nuqtali vergul ajratuvchi va o'nlik vergul), bu sozlamadan mustaqil (11.3-bo'lim).

### 11.2. Hisobot pasti

Har bir hisobot pastida quyidagilar chiqadi: dastur va dvigatel versiyasi (`ENGINE_VERSION`), **Build (dvigatel xeshi)**, shablon (yoki "shablonsiz"), **Hisob ID va sanasi**, **SHA-256 (kanonik JSON, RFC 8785)** va QR kod (hisob ID va shu xesh bilan). Xesh hisobning to'liq JSON eksportidan olinadi: kirishlar yoki natija o'zgarsa, xesh ham o'zgaradi.

### 11.3. Eksport

**Natija** qadamida (**Ko'proq** menyusi), **Regressiya**, **Top-down** va **Maxsus rejimlar** yorliqlarida:

- **JSON eksport** — hisob hujjati `uc-calc/1` formatida: kirishlar, sozlamalar, natija va xesh;
- **Excel eksport (.xlsx)** va **CSV eksport** — natija, kirishlar, byudjet, topilmalar. Sonlar yaxlitlanmagan; hisobotdagi yaxlitlangan ko'rinish alohida beriladi.

### 11.4. Import

- **Fayldan import (.xlsx, .csv)** — jadvalga kuzatuvlarni yuklaydi. Varaq, ajratuvchi va ustunlar moslashtiriladi, oldindan ko'rish bor. Chegaralar: 5 MB, 10 000 qator, 200 ustun. Fayl faqat brauzerda o'qiladi; formulalar bajarilmaydi — faqat faylda saqlangan qiymatlar olinadi.
- **Hisob faylini ochish (JSON)** — `uc-calc/1` faylini tekshiradi: xesh solishtiriladi va hisob qayta bajariladi.

### 11.5. Eksport → import → qayta hisob

JSON faylni ochganda dastur hisobni kirishlardan qayta bajaradi va saqlangan natija bilan solishtiradi:

- "Xesh tekshirildi — fayl o'zgartirilmagan" va "Qayta hisoblandi: natija aynan bir xil hosil bo'ldi" — fayl butun va natija takrorlanadi;
- "Xesh mos kelmadi" — fayl o'zgartirilgan yoki buzilgan;
- "natija saqlangan natijadan FARQ QILADI" yoki "Fayl boshqa dvigatel versiyasida yaratilgan" — fayldagi va joriy dvigatel versiyalarini solishtiring.

Keyin hisobni **Muharrirda ochish** mumkin. Bu tekshiruv laboratoriyaning o'z validatsiyasi uchun ham qulay (12-bo'lim).

### 11.6. Saqlangan hisoblar

Chap menyudagi **Saqlangan hisoblar** bandi saqlangan ishlar ro'yxatini ochadi. Bu yerda barcha rejimlar hisoblari bor: GUM (bitta va ko'p chiqishli), regressiya, top-down va maxsus rejimlar. Ro'yxatda natija raqamlari ko'rsatilmaydi — faqat nom yoki formula, rejim, shablon, o'zgartirilgan sana va versiyalar soni.

- **Saqlash.** Natija hisoblangach **Saqlash…** ni bosing: GUM da — **Natija** qadamidagi **Ko'proq** menyusida; **Regressiya**, **Top-down** va **Maxsus rejimlar** yorliqlarida — eksport tugmalari qatorida. Nom ixtiyoriy; nomda shaxsiy ma'lumot (F.I.Sh., telefon) yozmang. **Hisoblash** tugmasining o'zi hech narsa saqlamaydi.
- **Versiyalar.** Saqlangan ishni o'zgartirib, yana **Saqlash…** ni bossangiz, shu ishning navbatdagi versiyasi yaratiladi; avvalgi versiyalar o'zgarmaydi va yo'qolmaydi. Xohlasangiz, dialogda **Yangi hisob sifatida** ni tanlang. Hech narsa o'zgarmagan bo'lsa, yangi versiya yaratilmaydi. Har bir versiya qatordagi **Versiyalar (N)** ro'yxatida turadi va alohida ochiladi, eksport qilinadi yoki o'chiriladi. Versiyalarni yonma-yon solishtirish ko'rinishi yo'q.
- **Ochish.** **Ochish** hisobni o'z rejimining ekraniga yuklaydi va joriy dvigatelda qayta hisoblaydi. Versiya boshqa dvigatel versiyasida saqlangan bo'lsa, natija yonida izoh chiqadi: "Dvigatel versiyasi boshqacha — natija qayta hisoblandi." Muharrirda saqlanmagan o'zgarish bo'lsa, dastur avval tasdiq so'raydi.
- **Nusxa va nom.** Qatordagi **Ko'proq** menyusida: **Nusxa olish** — mustaqil yangi ish yaratadi; **Nomini o'zgartirish** — yangi versiya yaratmaydi.
- **Eksport va import.** **Eksport (JSON)** — aynan saqlangan `uc-calc/1` hujjatini beradi (11.3-bo'lim). **Hisob faylini ochish** — faylni tekshiradi (xesh, qayta hisob — 11.5-bo'lim) va yangi ish sifatida saqlaydi; qatorda "Qayta hisob: bit darajasida mos" kabi belgi chiqadi.
- **O'chirish.** **O'chirish** — butun ishni barcha versiyalari bilan, **Shu versiyani o'chirish** — bitta versiyani o'chiradi; ikkalasida ham tasdiq so'raladi. O'chirilgan hisob tiklanmaydi. Audit izida yozuv qoladi: nima, kim (rol) va qachon — mazmunsiz.

Qidiruv nom, formula va shablon ID bo'yicha ishlaydi; filtrlar — rejim, shablonli / shablonsiz va sanalar oralig'i. Bosh sahifadagi so'nggi hisoblar ro'yxatidan **Hammasi** havolasi shu ekranga olib keladi.

Saqlangan hisoblar faqat shu brauzerda saqlanadi (1.4-bo'lim); muharrirdagi hisobning qaysi saqlangan ishga tegishli ekani ham faqat shu brauzerda eslab qolinadi. Boshqa kompyuterga ko'chirish uchun **Eksport (JSON)** va **Hisob faylini ochish** dan foydalaning.

Sinab ko'rish uchun: "Zichlik" namunasini oching (etalon misol `excel-density`), hisoblang, **Saqlash…** ni bosing, bitta kuzatuvni o'zgartirib yana saqlang — ro'yxatda bitta ish va **Versiyalar (2)** paydo bo'ladi.

## 12. Validatsiya va versiya

### 12.1. "Validatsiya" sahifasi

Saytdagi "Validatsiya" sahifasi (`validation.html`) joriy dvigatel versiyasini, build identifikatorini va validatsiya hisobotiga havolani ko'rsatadi. Sahifada: joriy versiya (dvigatel versiyasi, build, yig'ilgan vaqt, dvigatel xeshi, sizning brauzeringiz), hujjatlar (validatsiya hisoboti, validatsiya rejasi, talablar va izlanuvchanlik matritsasi, o'zgarishlarni boshqarish, ma'lum cheklovlar, ekspert uchun savol-javoblar, PQ va URS shablonlari, shu qo'llanma), ma'lum cheklovlar (qisqacha) va versiyalar tarixi. Hujjatlar va versiyalar tarixi faqat GitHub Actions orqali yig'ilgan saytda ko'rinadi; build qadamisiz nusxada sahifa buni eslatadi.

Dasturning o'z tekshiruvi quyidagilardan iborat: me'yoriy hujjatlardagi misollar (har bir kutilgan qiymat manba bandi bilan), laboratoriya Excel fayllaridan olingan 9 ta etalon nuqta va dvigatel fayllarining xeshi. Qamrov jadvali — [validatsiya matritsasi](../validation/RTM.md) da.

### 12.2. Yangi versiya banneri

Saytda yangi versiya chiqqanda sahifada banner ko'rsatiladi. Sahifani o'zingiz yangilaysiz: kiritilgan ma'lumot yo'qolmasligi uchun sahifa avtomatik yangilanmaydi. Yangilashdan oldin joriy hisobni **JSON eksport** bilan saqlang. Banner matni: "Yangi versiya chiqdi — sahifani yangilang…"; uni **Yopish** tugmasi bilan yopish mumkin (shu versiya uchun qayta chiqmaydi).

Hisoblash natijasiga ta'sir qiladigan har qanday o'zgarishda dvigatel versiyasi oshiriladi va [o'zgarishlar jurnali](../../CHANGELOG.md) da qayd etiladi.

### 12.3. Laboratoriyaning o'z tekshiruvi (PQ)

Dasturni ish jarayoniga kiritishdan oldin va har bir yangi dvigatel versiyasidan keyin laboratoriya o'z misollarida tekshiruv o'tkazishi kerak. Buning uchun [PQ bayonnomasi andozasi](../validation/PQ_PROTOCOL_TEMPLATE.md) dan foydalaning. Tavsiya etilgan tartib:

1. O'z metodikangiz bo'yicha mustaqil hisoblangan (masalan, Excel da) kamida bitta misolni tanlang.
2. Uni dasturda hisoblang va y, u_c, ν_eff, k, U ni solishtiring.
3. Hisobni **JSON eksport** bilan saqlang; bayonnomaga dvigatel versiyasi, build va SHA-256 xeshini yozing.
4. Yangi versiyadan keyin shu faylni **Hisob faylini ochish (JSON)** bilan oching va natija aynan takrorlanishini tekshiring.

## 13. Cheklovlar

Eng muhim cheklovlar (to'liq ro'yxat — [ma'lum cheklovlar](../validation/KNOWN_LIMITATIONS.md)):

- **ISO/IEC 17025:2017** matni repozitoriyda yo'q — unga havolalar va hisobot rekvizitlari ro'yxati tekshirilmagan.
- **BETA rejim:** mikrobiologiya (ISO 19036) — manba misoli bilan tasdiqlanmagan. Tibbiy laboratoriyada manba misoli yo'q qismlar (proporsional bias tuzatishi, vaznli birlashtirish, sanoq) natijada belgilanadi.
- **Unverified usullar:** regressiyada GLS, WTLS ning avvalgi yaqinlashuvi va polinom (x va y ning to'liq kovariatsiyasi — ISO 28037:2026 9-band — faqat JSON hisob hujjatida, ekranda kiritish yo'q); top-down da ISO 21748:2017 ning misolsiz qismlari (u(δ̂), n_r > 1) va laboratoriya s_r tekshiruvi; log-normal taqsimot; PT da |E_n| = 1 chegarasi (ISO 13528 bilan farq); Cochran testi; LOD / LOQ; kalibrlash intervali formulasi.
- **Oshkor bo'lmagan model:** asosiy ekranda kiritish shakli yo'q; Monte-Karlo sekinroq (har sinovda tenglama yechiladi) va manbada solishtirish uchun son qiymat yo'q.
- **Eng kichik qamrov sohasi** — faqat ikki chiqish uchun.
- **Monte-Karlo:** bit darajasidagi takrorlanuvchanlik faqat bir xil JS dvigateli versiyasi ichida; n_dig = 2 va δ/5 bilan hisob ko'pincha M chegarasiga yetadi (ogohlantirish bilan).
- **Kirish birliklari** uchun interfeysda alohida maydon yo'q.
- **Shablonlar:** dastur bilan keladigan barcha shablonlar `DRAFT` holatida va raqamsiz.
- **Laboratoriya bo'limi:** CMC ning matritsa / grafik ko'rinishi, reestrning `.xlsx` eksporti, PT trend qoidalari va raundni joyida tahrirlash yo'q.
- **Rollar:** lokal rejimda rol bo'yicha cheklov ogohlantirish darajasida.
- **Brauzerda qo'lda ko'rilmagan:** bosma hisobotning ayrim shakllari, maxsus rejimlar oynasi, malaka sinovlari va validatsiya bo'limlari (faqat avtomatik testlar bilan tekshirilgan).
- **Ma'lumot faqat brauzerda:** brauzer xotirasi tozalansa, eksport qilinmagan hisoblar va reestr yo'qoladi.
- **Mas'uliyat:** dastur metrologning qarorini almashtirmaydi — manbalar ro'yxati, taqsimotlar va qaror qoidasi uchun laboratoriya javob beradi.

## 14. Interfeys (2.0)

Interfeys telefon, planshet va kompyuterga moslashadi. Hisoblash usullari va natijalar avvalgidek — faqat ko'rinish o'zgargan.

### 14.1. Qobiq va navigatsiya

- **Yuqori panel:** joylashuv yo'li (bo'lim / hisob ID), buyruq qidiruvi, til (UZ / RU / EN), mavzu (qorong'i / yorug'), profil menyusi, "Hisobot" ("Natija" qadamida ko'rsatilmaydi — u yerda pastdagi asosiy tugma "Keyingi: Hisobot").
- **Buyruq qidiruvi:** Ctrl+K — bo'lim, shablon yoki amalni nomi bo'yicha topadi; strelkalar bilan tanlanadi, Enter — ochadi, Esc — yopadi.
- **Chap menyu** (keng ekran) — 9 band, 3 guruh: "Hisob" (Bosh sahifa, Yangi hisob, Shablonlar, Saqlangan hisoblar), "Laboratoriya" (QC va etalonlar; Malaka sinovlari va validatsiya; Sozlamalar va ma'lumotlar), "Yordam" (Qo'llanma, O'quv laboratoriyasi). Usullar (GUM, Monte-Karlo, ko'p chiqishli model, regressiya, top-down, laboratoriyalararo ma'lumot, namuna olish, sifatli tahlil, mikrobiologiya, tibbiy laboratoriya) — "Model" qadamidagi "Usul" qatorida: standart holatda "Avtomatik" (dastur faqat tavsiya beradi, o'zi boshqa oynaga o'tmaydi), "O'zgartirish" tugmasi ro'yxatni ochadi. Eski nomlar buyruq qidiruvida (Ctrl+K) topiladi. Planshetda — ikonkali tor ustun; telefonda — pastki navigatsiya va asosiy amal tugmasi.
- **Qadamlar:** Model → Ma'lumotlar → B tur → Natija → Hisobot. Bajarilgan qadam yashil belgi bilan, joriysi ajratib ko'rsatiladi. Har qadamda pastda bitta asosiy tugma bor (telefonda — suzuvchi tugma).
- **Parametrlar va qatorlar soni** alohida kiritilmaydi: parametrlar formuladan, qatorlar jadvaldan olinadi. O'quv namunalari — shablonlar katalogida "Namuna" belgisi bilan.

Yuqori paneldagi **ⓘ (Hisob haqida)** tugmasi texnik tafsilotlarni ko'rsatadi: hisob identifikatori, yaratilgan vaqti, hisoblash dvigateli versiyasi va build, ma'lumot qayerda saqlanishi, shablon va uning validatsiya holati. Oyna Esc tugmasi bilan yopiladi.

### 14.2. Natijalar ekrani

- **Asosiy natija kartasi:** y ± U (yaxlitlangan), k, P, ν_eff va uning qoidasi.
- **Noaniqlik tasmasi:** gorizontal o'q — y dan og'ish (U birligida); egri chiziq — N(y, u_c) zichligi; sariq ramka — y ± U. Monte-Karlo bajarilgan bo'lsa, pastda uning qamrov intervallari (eng qisqa va ehtimoliy simmetrik) chiziladi. Gistogramma chizilmaydi.
- **Ko'rsatkich plitkalari:** u_c, ν_eff, k, U va ustun manba ulushi (50 % dan katta bo'lsa belgilanadi).
- **Byudjet:** "Jadval" yoki "Pareto" (manbalar ulushi bo'yicha kamayish tartibida). Jadvalda νᵢ ustuni bor; kichik ν (10 dan kam) sariq bilan ko'rsatiladi.
- **O'ng panel** (tor ekranda — pastda): tekshiruv natijalari, hisob sozlamalari, Monte-Karlo bilan solishtirish.

### 14.3. B tur manbasini kiritish

Manba kartasidagi "Tahrirlash" varaqni ochadi: telefonda pastdan, keng ekranda o'ng tomondan. Taqsimot tugmalar qatoridan tanlanadi, qiymat kiritilayotganda standart noaniqlik darhol ko'rsatiladi. Kasr ajratuvchisi sifatida vergul ham qabul qilinadi. "Reestrdan tanlash" tugmasi varaq ichida ham bor. Esc yoki "Tayyor" varaqni yopadi.

### 14.4. Hisobot ko'rinishi va chop etish

"Hisobot" qadami hujjatni oq A4 qog'ozda ko'rsatadi. Shakl (to'rttadan biri) yuqoridagi tugmalar bilan almashtiriladi. "Chop etish" — brauzerning chop etish oynasi; "PDF" — shu oynada «PDF sifatida saqlash» tanlanadi. Bosmada jadval sarlavhasi har sahifada takrorlanadi, pastki qism (dvigatel versiyasi, build, xesh, QR) har sahifada chiqadi.

### 14.5. Vizual laboratoriya

To'g'ridan-to'g'ri havola: sahifa manzili oxiriga `#lab` qo'shiladi. O'quv vositasi: Monte-Karlo jonli ko'rinishi, muvofiqlik simulyatori, ekstremal holatlar, QC siljishi, korrelyatsiya va byudjet sezgirligi. Sonlar hisoblash dvigatelidan olinadi. Har bir rejimda "o'quv namunasi" yorlig'i turadi; bu yerdagi natijalar saqlanmaydi va hisobotga chiqmaydi.

### 14.6. Kirish imkoniyati

Barcha amallar klaviatura bilan bajariladi, fokus ko'rinib turadi. Bosiladigan elementlar balandligi kamida 44 px. Tizimda "harakatni kamaytirish" yoqilgan bo'lsa, animatsiyalar o'chadi. Mavzu tanlovi brauzerda saqlanadi.

### 14.7. Qisqa yo'riqnoma

Bosh sahifaga birinchi marta kirganda to'rt qadamli qisqa yo'riqnoma ochiladi: Bosh sahifa, Model, Ma'lumotlar va B tur, Natija va Hisobot. **Keyingi** va **Orqaga** bilan qadamlar almashadi; **O'tkazib yuborish**, **Tugatish** yoki Esc oynani yopadi va u qayta o'zi ochilmaydi (belgi faqat shu brauzerda saqlanadi). Qayta ko'rish uchun — Bosh sahifadagi "Tezkor havolalar" bo'limida **Qisqa yo'riqnoma**.
