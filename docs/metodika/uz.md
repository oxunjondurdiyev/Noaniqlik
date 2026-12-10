---
title: "UncertaintyCalc — o'lchash noaniqligini baholash"
subtitle: "Uslubiy qo'llanma (metodichka) laboratoriya xodimlari uchun"
lang: uz
---

# Qo'llanma haqida

**Kimga.** Sinov va kalibrlash laboratoriyalarining o'lchash noaniqligini baholaydigan xodimlariga. Dasturlash yoki chuqur statistika bilimi talab qilinmaydi.

**Nima o'rganasiz.** UncertaintyCalc platformasida bitta hisobni boshidan oxirigacha bajarishni: o'lchash modelini yozish, A tur va B tur ma'lumotlarini kiritish, noaniqlik byudjetini o'qish, natijani y ± U ko'rinishida olish, hisobotni chop etish, hisobni saqlash va shablondan foydalanish.

**Qanday o'qish kerak.** 1-bo'limda metrologik asos oddiy so'zlar bilan berilgan. 2–9-bo'limlar — ekran rasmlari bilan qadam-baqadam ko'rsatma. Rasmlarda ko'rgan narsani o'z kompyuteringizda takrorlang.

**Misol.** Butun qo'llanma bitta misol ustida quriladi: suyuqlik zichligi ρ = m / V. Kirish ma'lumotlari laboratoriya Excel hisobidan olingan va platforma natijasi shu Excel natijasi bilan raqamma-raqam mos keladi: **ρ = 0,9982 g/cm³, U = 0,0013 g/cm³ (k = 2,00; P ≈ 95,45 %)**.

**Sayt manzili:** <https://oxunjondurdiyev.github.io/Noaniqlik/>

> **Diqqat — sinov versiyasi.** Platforma hozir ochiq sinov rejimida ishlaydi: ro'yxatdan o'tish talab qilinmaydi, hisoblar faqat siz ishlayotgan brauzerda saqlanadi. Sinov davrida olingan natijalarni rasmiy sertifikat va protokollarda ishlatmang. Topilgan xato va takliflarni **Fikr bildirish** oynasi orqali yuboring (9-bo'lim).

Qo'llanmadagi rasmlar 2026-yil dekabr holatidagi sayt (dvigatel versiyasi 2.24.1) dan olingan. Keyingi versiyalarda tugma joylari biroz o'zgarishi mumkin.

# 1. Qisqacha metrologik asos

Bu bo'lim standart matnini almashtirmaydi — u faqat dastur ekranidagi atamalarni tushunish uchun. Har bir qoidaning yonida tegishli hujjat va band ko'rsatilgan; to'liq matnni rasmiy nusxadan o'qing.

## 1.1. O'lchash noaniqligi nima

Har qanday o'lchash natijasi aniq bitta son emas: bir xil namunani qayta o'lchasak, natija biroz farq qiladi, asboblarning o'zi ham chegaralangan aniqlikka ega. **O'lchash noaniqligi** (measurement uncertainty / неопределённость измерений) — haqiqiy qiymat qaysi oraliqda yotishi mumkinligini bildiruvchi ko'rsatkich. Natija doim shunday yoziladi:

**y ± U (birlik), k = …, P ≈ … %**

ISO/IEC 17025:2017 §7.6 laboratoriyadan o'lchash noaniqligiga hissa qo'shadigan barcha manbalarni aniqlash va baholashni talab qiladi. Hisoblash usuli — JCGM 100:2008 (GUM) bo'yicha.

## 1.2. O'lchash modeli

**O'lchash modeli** (measurement model / модель измерения) — natija y qanday hisoblanishini ko'rsatuvchi formula: y = f(x₁, x₂, …, xₙ). Formuladagi har bir x — **kirish kattaligi** (input quantity / входная величина). Misolimizda: ρ = m / V, kirish kattaliklari — massa m va hajm V (JCGM 100:2008 §4.1).

To'g'ridan-to'g'ri o'lchashda (masalan, termometr ko'rsatkichi) formula y = x bo'ladi — dasturda formula maydonini bo'sh qoldirish kifoya.

## 1.3. Standart noaniqlik: A tur va B tur

Har bir manbaning noaniqligi bitta umumiy shaklga — **standart noaniqlik** u (standard uncertainty / стандартная неопределённость) ga keltiriladi. Buning ikki yo'li bor:

- **A tur bo'yicha baholash** (Type A / тип A) — takroriy kuzatuvlarni statistik qayta ishlash (JCGM 100:2008 §4.2). n ta kuzatuvdan o'rtacha x̄ va standart og'ish s hisoblanadi; o'rtachaning standart noaniqligi u_A = s / √n, erkinlik darajasi ν = n − 1. Dastur buni kuzatuvlar jadvali ostida avtomatik hisoblaydi.
- **B tur bo'yicha baholash** (Type B / тип B) — boshqa ma'lumotlar asosida: kalibrlash sertifikati, asbob pasporti, shkala bo'linmasi, ma'lumotnoma, tajriba (JCGM 100:2008 §4.3). Bunda chegara (yarim kenglik a yoki sertifikatdagi U) va taqsimot shakli tanlanadi.

B tur uchun eng ko'p ishlatiladigan taqsimotlar (JCGM 100:2008 §4.3):

| Ma'lumot qanday berilgan | Dasturdagi taqsimot | Standart noaniqlik |
|---|---|---|
| Sertifikatda U va k berilgan | Normal | u = U / k |
| Faqat ±a chegara ma'lum, qiymat oraliqning istalgan joyida bo'lishi mumkin | To'rtburchak | u = a / √3 |
| ±a chegara, markazga yaqin qiymatlar ehtimolliroq | Uchburchak | u = a / √6 |
| Qiymat ko'proq chegaralar yaqinida (masalan, sinusoidal tebranish) | U-shaklli | u = a / √2 |
| Raqamli displeyning oxirgi xonasi yoki shkala bo'linmasi d | Diskretlik / bo'linma qiymati d | u = d / (2√3) |

**Odatiy farazlar** (boshqa ma'lumot bo'lmasa): sertifikatda U bor, lekin k yo'q — normal taqsimot, k = 2; faqat ±a berilgan — to'rtburchak taqsimot.

> **Muhim qoida.** Kalibrlanayotgan asbobning ruxsat etilgan xatosi (MPE) noaniqlik manbai sifatida byudjetga kiritilmaydi — u faqat muvofiqlikni baholash uchun ishlatiladi (1.7-band). Dastur ham MPE ni hech qachon avtomatik manba qilmaydi.

## 1.4. Sezgirlik koeffitsiyenti va noaniqlik byudjeti

Har bir manba natijaga turlicha ta'sir qiladi. **Sezgirlik koeffitsiyenti** cᵢ = ∂f/∂xᵢ (sensitivity coefficient / коэффициент чувствительности) kirish kattaligi bir birlikka o'zgarganda natija qancha o'zgarishini ko'rsatadi (JCGM 100:2008 §5.1.3). Dastur uni formuladan o'zi hisoblaydi.

Har bir manbaning natijadagi hissasi uᵢ(y) = |cᵢ|·u(xᵢ). Barcha manbalar, ularning u(xᵢ), cᵢ, hissasi va ulushi (%) jamlangan jadval — **noaniqlik byudjeti** (uncertainty budget / бюджет неопределённости). Byudjet qaysi manba eng katta ta'sir qilayotganini ko'rsatadi: o'lchashni yaxshilash uchun avvalo shu manbaga e'tibor qaratiladi.

## 1.5. Yig'indi va kengaytirilgan noaniqlik

**Yig'indi standart noaniqlik** u_c(y) (combined standard uncertainty / суммарная стандартная неопределённость) — barcha hissalarning kvadratlari yig'indisidan olingan ildiz (noaniqlikning tarqalish qonuni, LPU — JCGM 100:2008 §5.1). Kirish kattaliklari bog'liq bo'lsa (masalan, ikkalasi bir vaqtda, bitta qatorda o'lchangan), korrelyatsiya hadi ham qo'shiladi (JCGM 100:2008 §5.2).

**Kengaytirilgan noaniqlik** U = k · u_c (expanded uncertainty / расширенная неопределённость) — hisobotda yoziladigan son (JCGM 100:2008 §6). k — **qamrov koeffitsiyenti** (coverage factor / коэффициент охвата), P — **qamrov ehtimoli** (coverage probability / вероятность охвата). Dasturda standart P = 95,45 %.

k qanday tanlanadi: dastur **effektiv erkinlik darajasi** ν_eff ni Welch–Satterthwaite formulasi bilan hisoblaydi (JCGM 100:2008 G.4.1) va k = t_P(ν_eff) oladi (Styudent taqsimoti). ν_eff kasr bo'lsa, u pastga butunlanadi (JCGM 100:2008 G.4.1, 1-izoh) — qo'llangan qoida hisobotda yoziladi. ν_eff katta bo'lsa (misolimizda 996), k ≈ 2 bo'ladi.

## 1.6. Natijani yaxlitlash

Dastur oraliq hisoblarni yaxlitlamaydi. Faqat hisobotda (ILAC P14:09/2020 §5):

- U — ko'pi bilan **2 ta qiymatli raqam**, yuqoriga (0,0999 → 0,10);
- y — U ning oxirgi xonasigacha (−0,125 → −0,13).

Misolimizda u_c = 0,0006287, U = 0,001259 → hisobotda **U = 0,0013**, y = 0,99821 → **0,9982 g/cm³**.

## 1.7. Monte-Karlo tekshiruvi va muvofiqlik

**Monte-Karlo usuli (MCM)** (JCGM 101:2008) — LPU natijasini tasodifiy sinovlar bilan tekshirish. Model kuchli nochiziqli bo'lsa, bitta normal bo'lmagan manba ustun bo'lsa (ulushi > 50 %), natija fizik chegaraga yaqin bo'lsa yoki ν_eff < 6 bo'lsa, dastur MCM ni talab qiladi va o'zi ishga tushiradi (JCGM 101:2008 §5.7, §8). Chegaralar — loyiha qarori, me'yoriy talab emas.

**Muvofiqlik bayonoti** (statement of conformity / заключение о соответствии) — natija talabga (MPE, tolerans) mos yoki mos emasligi haqidagi xulosa. Uni faqat chegara va **qaror qoidasi** (decision rule / правило принятия решения) berilganda chiqarish mumkin (ISO/IEC 17025:2017 §7.1.3, §7.8.6; JCGM 106:2012; ILAC G8:09/2019). Qoida tanlanmasa, dastur bayonot bermaydi.

# 2. Ishni boshlash

## 2.1. Saytni ochish

1. Brauzerda (Chrome, Edge, Firefox yoki Safari ning yangi versiyasi) <https://oxunjondurdiyev.github.io/Noaniqlik/> manzilini oching.
2. Yuqori o'ng burchakda tilni tanlang: **UZ / RU / EN**. Tanlov brauzerda eslab qolinadi.
3. Ko'k ramkadagi yozuvga e'tibor bering: bu sinov versiyasi ekanini bildiradi. Shu yerdagi **Xato yoki taklif haqida yozish** havolasi fikr bildirish oynasini ochadi.
4. **Kalkulyatorni ochish** tugmasini bosing.

![Kirish sahifasi: til tanlovi, sinov versiyasi belgisi va «Kalkulyatorni ochish» tugmasi](img/uz/01-landing.png)

## 2.2. Qisqa yo'riqnoma va Bosh sahifa

Birinchi kirishda 4 qadamli qisqa yo'riqnoma chiqadi. **Keyingi** bilan o'qib chiqing yoki **O'tkazib yuborish** ni bosing. Keyinroq uni Bosh sahifadagi **Qisqa yo'riqnoma** havolasidan qayta ochish mumkin.

![Birinchi kirishdagi qisqa yo'riqnoma](img/uz/02-tour.png)

**Bosh sahifa** — ishning boshlang'ich nuqtasi:

- **Yangi hisob** — formulani o'zingiz yozib, hisobni noldan boshlash (3-bo'lim);
- **Shablondan boshlash** — tayyor metodika shablonini tanlash (8-bo'lim);
- **So'nggi sessiyalar** — saqlangan hisoblaringiz;
- **Tezkor havolalar** — laboratoriya sozlamalari, etalonlar reestri, QC kartalari, validatsiya hisoboti.

![Bosh sahifa](img/uz/03-dash.png)

## 2.3. Ish oynasi tuzilishi

Hisob boshlanganda ish oynasi ochiladi:

- **chap menyu** — Bosh sahifa, Yangi hisob, Shablonlar, Saqlangan hisoblar va laboratoriya bo'limlari;
- **yuqori panel** — qidiruv (Ctrl+K), **TEST** belgisi (bosilsa — fikr bildirish oynasi), til, mavzu (yorug' / qorong'i), **Hisobot** tugmasi;
- **qadamlar qatori** — 1 Model → 2 Ma'lumotlar → 3 B tur → 4 Natija → 5 Hisobot. Istalgan qadamga uning nomini bosib qaytish mumkin;
- **pastki ko'k tugma** — har qadamda bitta: keyingi qadamga o'tkazadi.

# 3. 1-qadam: o'lchash modeli

1. Bosh sahifada **Yangi hisob** ni bosing — **O'lchash modeli** qadami ochiladi.
2. Yuqoridagi **Usul** qatorida dastur tavsiya qilgan usul turadi (odatda **Avtomatik → GUM (LPU)**). Formula bo'yicha hisob uchun uni o'zgartirmang.

![Bo'sh model qadami](img/uz/04-model-empty.png)

3. **Formula y = f(x₁…xₙ)** maydoniga modelni yozing: `ρ = m / V`. Chap tomonda — natija belgisi, o'ngda — ifoda. Ko'paytirish `*`, bo'lish `/`, daraja `^`, ildiz `sqrt( )`.
4. **Natija birligi** maydoniga `g/cm³` yozing.
5. Formula ostida parametr tugmalari (`m`, `V`) paydo bo'ladi — dastur ularni formuladan o'zi oldi. **Kirish birliklari** maydonlariga `g` va `cm³` yozing.
6. Yashil belgilar formulaning to'g'ri o'qilganini va **o'lchamlik mos** ekanini (g / cm³ = g/cm³) tasdiqlaydi. Qizil xabar chiqsa — formula yoki birliklarni tekshiring.
7. **Keyingi: Ma'lumotlar →** ni bosing.

![To'ldirilgan model: formula, natija birligi va kirish birliklari](img/uz/05-model.png)

> **Maslahat.** To'g'ridan-to'g'ri o'lchashda (natija = asbob ko'rsatkichi) formulani bo'sh qoldiring. Bir nechta natija bitta o'lchashdan hisoblanadigan bo'lsa — **Qo'shimcha imkoniyatlar** bo'limidagi **Chiqish formulasi qo'shish** (ko'p chiqishli model, JCGM 102:2011).

# 4. 2-qadam: o'lchash ma'lumotlari (A tur)

1. Jadvalga kuzatuvlarni kiriting. Har bir qator — bitta o'lchash; ustunlar — parametrlar (`m`, `V`).

   | № | m, g | V, cm³ |
   |---|---|---|
   | 1 | 99,8312 | 100,02 |
   | 2 | 99,8741 | 100,06 |
   | 3 | 99,8103 | 99,98 |
   | 4 | 99,8655 | 100,04 |
   | 5 | 99,8236 | 100,00 |

2. Yangi qator o'zi qo'shiladi — jadval doim bitta bo'sh qator bilan tugaydi. O'nlik ajratgich sifatida nuqta ham, vergul ham qabul qilinadi.
3. Ma'lumotni Excel dan nusxalab qo'yish (Ctrl+V) yoki **Fayldan import (.xlsx, .csv)** tugmasi bilan yuklash ham mumkin.

![Kuzatuvlar jadvali; pastda o'rtacha, standart og'ish va u_A](img/uz/06-data.png)

4. Jadval ostida dastur har bir parametr uchun o'rtacha x̄, standart og'ish s va **u_A = s / √n** ni hisoblaydi. Misolimizda: u_A(m) = 0,012323 g, u_A(V) = 0,014142 cm³ (ν = 4). Alohida "hisoblash" tugmasi yo'q — qiymatlar kiritilishi bilan yangilanadi.
5. **O'lchashlar juftlangan** belgisi: m va V har qatorda bir vaqtda o'lchangan bo'lsa, belgini qoldiring — dastur ular orasidagi korrelyatsiyani kuzatuvlardan hisoblaydi va u_c ga qo'shadi (JCGM 100:2008 §5.2). Kuzatuvlar bir-biriga bog'liq bo'lmasa, belgini olib tashlang.
6. **A tur baholash usuli** bo'limida maxsus holatlar uchun boshqa usul tanlash mumkin (kichik tanlama, yuqoriga / pastga yo'nalishli o'qishlar). Oddiy hisobda o'zgartirmang.
7. **Keyingi: B tur →** ni bosing.

![Jadval ostidagi A tur natijalari va «O'lchashlar juftlangan» belgisi](img/uz/07-data-typea.png)

> **Ikki marta hisoblamang.** Agar takrorlanuvchanlik A tur sifatida jadvaldan olingan bo'lsa, uni B tur manbasi sifatida (masalan, metodikadagi s_r) qayta kiritmang.

# 5. 3-qadam: B tur manbalari

Har bir B tur manbasi alohida qo'shiladi. Misolimizda 6 ta manba bor:

| Manba | Parametr | Taqsimot | Kiritiladigan qiymat | Birlik |
|---|---|---|---|---|
| Tarozi kalibrlovi (sertifikat) | m | Normal | U = 0,0006; k = 2 | g |
| Tarozi diskretligi d | m | Diskretlik / bo'linma qiymati d | d = 0,0001 | g |
| Nochiziqlilik / ekssentriklik | m | To'rtburchak | a = 0,0002 | g |
| Idish toleransi | V | To'rtburchak | a = 0,1 | cm³ |
| Shkaladan o'qish d | V | Diskretlik / bo'linma qiymati d | d = 0,02 | cm³ |
| Harorat ta'siri V̄·γ·ΔT | V | To'rtburchak | a = 0.00021 * 2 * V | cm³ |

## 5.1. Sertifikatdan olingan manba (normal taqsimot)

1. **Manba qo'shish** tugmasini bosing — o'ng tomonda manba varag'i ochiladi.
2. Yuqoridagi maydonga manba nomini yozing: *Tarozi kalibrlovi (U, k = 2)*.
3. **Taqsimot**: **Normal**.
4. **Parametr**: `m` — bu manba qaysi kirish kattaligiga tegishli.
5. **Kengaytirilgan noaniqlik U (sertifikat)**: `0.0006`; **Qamrov koeffitsiyenti k (sertifikat)**: `2`; **O'lchov birligi**: `g`.
6. Pastda dastur natijani darhol ko'rsatadi: u = U / 2 = 0,0003000 g.
7. **Tayyor** ni bosing.

![Sertifikatdagi U va k bilan normal taqsimotli manba](img/uz/08-typeb-normal.png)

## 5.2. Chegarasi ma'lum manba (to'rtburchak taqsimot)

Idishning toleransi ±0,1 cm³ — faqat chegara ma'lum. **To'rtburchak** taqsimotni tanlang, **Yarim kenglik (a)** maydoniga `0.1` yozing. Dastur u = a / √3 = 0,05774 cm³ ni hisoblaydi.

![To'rtburchak taqsimotli manba: u = a / √3](img/uz/09-typeb-rect.png)

Diskretlik manbalari uchun **Diskretlik / bo'linma qiymati d** ni tanlang va bo'linma qiymatini (d) to'liq kiriting — dastur o'zi 2√3 ga bo'ladi.

## 5.3. Formula bilan berilgan yarim kenglik

Yarim kenglik maydoniga son o'rniga ifoda ham yozish mumkin. Harorat ta'siri: idish hajmi V, kengayish koeffitsiyenti γ = 0,00021 1/°C va harorat chegarasi ΔT = ±2 °C bo'yicha a = γ · ΔT · V. Maydonga `0.00021 * 2 * V` yozing — dastur V o'rniga o'rtacha qiymatni qo'yib, a = 0,04201 cm³ va u = 0,02425 cm³ ni hisoblaydi.

![Yarim kenglik formula bilan: a = 0.00021 · 2 · V](img/uz/10-typeb-formula.png)

**Ko'paytuvchi** maydoni manbani parametr birligiga o'tkazish uchun (masalan, manba °C da, parametr esa cm³ da bo'lsa). **Erkinlik darajasi ν** — bo'sh qoldirilsa ∞ (B tur uchun odatiy holat).

## 5.4. Manbalar jadvali

Barcha manbalar kiritilgach, ular ixcham jadvalda turadi: manba, parametr, taqsimot, kiritilgan qiymat, bo'luvchi (k, √3, 2√3), u(xᵢ) va birlik. Qatorni o'zgartirish uchun **Tahrirlash** ni, o'chirish uchun **×** ni bosing.

![B tur manbalari jadvali](img/uz/11-typeb-table.png)

**Ko'proq** menyusida qo'shimcha imkoniyatlar bor: **Reestrdan tanlash** (laboratoriya etalonlari reestridagi sertifikatdan), regressiyadan olish va o'xshash shablonlardan manba taklifi.

## 5.5. Korrelyatsiya va qamrov sozlamalari

Jadval ostidagi **Korrelyatsiya va qamrov sozlamalari** bo'limini ochsangiz:

- **Juftlik r** — juftlangan kuzatuvlardan hisoblangan korrelyatsiya (misolda 0,9726); **B tur kovariatsiyasi** — faqat ikki kattalik umumiy etalon yoki asbobga bog'liq bo'lsa kiritiladi, aks holda 0 (JCGM 100:2008 §5.2.4);
- **Qamrov ehtimoli P** (standart 95,45 %), **Qamrov koeffitsiyenti k** usuli (Styudent bo'yicha ν_eff dan yoki qat'iy k = 2), ν_eff qoidasi (pastga butunlash), U ni yaxlitlash;
- **Muvofiqlikni baholash**: model turi, MPE, CMC, o'lchash sanasi, **Qaror qoidasi** va tolerans chegaralari. Muvofiqlik bayonoti kerak bo'lmasa, bu maydonlarni bo'sh qoldiring.

![Korrelyatsiya, qamrov va muvofiqlik sozlamalari](img/uz/12-typeb-settings.png)

Sozlamalarni tekshirgach, **Hisoblash: Natija →** ni bosing.

# 6. 4-qadam: natija

## 6.1. Natija kartasi

Natija ekranining yuqorisida o'lchash natijasi turadi:

**ρ = 0,9982 ± 0,0013 g/cm³; k = 2,00; P ≈ 95,45 %; ν_eff = 996**

Kartadagi grafik (noaniqlik tasmasi) y ± U oralig'ini ko'rsatadi; ostidagi jumla — hisobotga ham chiqadigan bayonot (ILAC P14:09/2020 §5.2).

![Natija kartasi](img/uz/13-results.png)

O'ng panelda: **Hisob sozlamalari** (qaysi qoidalar qo'llangani), **Fizik chegara** (masalan, konsentratsiya manfiy bo'lmasa) va **Monte-Karlo bilan solishtirish** sozlamalari.

## 6.2. Holat belgilari va tekshiruv natijalari

Karta ostida holat belgilari va **Tekshiruv natijalari** turadi. Dastur har bir hisobni qoidalar bo'yicha tekshiradi; topilmalar uch darajada: **Xato**, **Ogohlantirish**, **Ma'lumot**. Har birida **Nima uchun · Qanday tuzatish** izohi va manba bandi bor.

![MCM holati va tekshiruv natijalari](img/uz/14-results-findings.png)

Misolimizda ikkita topilma bor — ikkalasi ham bu ma'lumotlar uchun kutilgan holat:

- **MCM: bajarib bo'lmadi.** "Idish toleransi" (to'rtburchak, normal bo'lmagan manba) hissasi 92 % (|c|·u / u_c = 0,92 > 0,50) — shuning uchun dastur Monte-Karlo tekshiruvini talab qiladi. Lekin kuzatuvlar juftlangan (m va V korrelyatsiyalangan) va normal bo'lmagan manba bor; JCGM 101:2008 bu holat uchun tayyor usul bermaydi, dastur esa o'zidan usul o'ylab topmaydi. Shuning uchun MCM natija bermaydi, LPU natijasi amal qiladi, hisobot esa **QORALAMA** belgisi bilan chiqadi (7-bo'lim). Juftlanmagan kuzatuvlarda MCM odatdagidek avtomatik bajariladi.
- **A5 (ma'lumot).** Kirishlar korrelyatsiyalangan, ν_eff esa Welch–Satterthwaite formulasi bilan hisoblangan; bu formula korrelyatsiyasiz kirishlar uchun berilgan (JCGM 100:2008 G.4.1). Bu yerda ν_eff = 996 juda katta, shuning uchun k ga amalda ta'siri yo'q.

Xato yoki ogohlantirishni tuzatib bo'lmasa, **Asoslangan holda qabul qilish** tugmasi bilan kamida 10 belgili asos yozib qabul qilish mumkin. Asos rol va vaqt bilan audit iziga yoziladi va hisobotda chiqadi. Qabul qilinmagan **xato** darajasidagi topilma bo'lsa, hisobot **RASMIY EMAS** belgisi bilan chiqadi.

## 6.3. Ko'rsatkichlar va noaniqlik byudjeti

Pastroqda **Tushuntirish** bloki (dastur natijadan tuzgan qisqa izoh — AI ishlatilmaydi) va asosiy ko'rsatkichlar: u_c = 0,0006287 (0,0630 %), ν_eff = 996, k = 2,003, U = 0,001259 (0,1261 %), **ustun manba ulushi** — 84,0 % (Idish toleransi).

**Noaniqlik byudjeti** jadvalida har bir manba uchun: tur (A / B), taqsimot, u(xᵢ), cᵢ, |cᵢ|·u(xᵢ), uᵢ², νᵢ va ulush %. Korrelyatsiya hadi alohida qator bo'lib chiqadi (misolda −8,56 % — juftlangan kuzatuvlarda m va V ning birga o'zgarishi u_c ni biroz kamaytiradi).

![Ko'rsatkichlar va noaniqlik byudjeti jadvali](img/uz/15-results-budget.png)

**Pareto** ko'rinishi manbalarni hissasi bo'yicha saralaydi: misolda Idish toleransi (84 %) va harorat ta'siri (15 %) natijani deyarli to'liq belgilaydi. O'lchashni yaxshilash kerak bo'lsa — avvalo aniqroq o'lchov idishi kerak; tarozining hissasi amalda nolga teng. **Kragten** — EURACHEM/CITAC QUAM:2012 E.2 usuli bilan solishtirish jadvali (faqat tekshirish uchun, natijani o'zgartirmaydi).

![Pareto: manbalar hissasi bo'yicha](img/uz/16-results-pareto.png)

## 6.4. «Ko'proq» menyusi

Natija sarlavhasidagi **Ko'proq** menyusida: **Saqlash…**, **JSON eksport**, **Excel eksport (.xlsx)**, **CSV eksport**, **Hisob faylini ochish (JSON)**, **Kalibrlash nuqtalari** (bir nechta nuqtali kalibrlash), **Hisobot shakli va rekvizitlar**, **Hisob sozlamalari**.

![Natija sarlavhasidagi «Ko'proq» menyusi](img/uz/17-results-more.png)

## 6.5. Hisobni saqlash

1. **Ko'proq → Saqlash…** ni bosing.
2. Hisobga tushunarli nom bering (masalan, *Zichlik — namuna*). Nomda shaxsiy ma'lumot (F.I.Sh., telefon) yozmang.
3. **Saqlash** ni bosing.

![Hisobni saqlash oynasi](img/uz/18-save-dialog.png)

Faqat **Hisoblash** tugmasining o'zi hech narsa saqlamaydi — saqlash doim siz bosganda bo'ladi. Saqlangan hisobni o'zgartirib yana saqlasangiz, yangi versiya yaratiladi, avvalgisi o'zgarmaydi (8-bo'lim).

# 7. 5-qadam: hisobot

1. Natija ekranida **Keyingi: Hisobot →** ni bosing. Hisobot A4 qog'ozdagi ko'rinishda ochiladi — chop etiladigan hujjat aynan shunday chiqadi.
2. Hisobot shaklini tanlang:
   - **Kalibrlash sertifikati ilovasi**;
   - **Sinov protokoli bo'limi**;
   - **Noaniqlik byudjeti asosnomasi (CMC)**;
   - **Muvofiqlik bayonoti** (faqat qaror qoidasi va chegaralar berilgan bo'lsa).

![Hisobot qadami: shakl tanlovi va QORALAMA belgisi](img/uz/19-report-draft.png)

3. Hisobot tepasidagi yozuv qancha majburiy rekvizit to'ldirilmaganini ko'rsatadi (ISO/IEC 17025:2017 §7.8.2.1). **Rekvizitlarni to'ldirish** ni bosing va maydonlarni to'ldiring: laboratoriya nomi va manzili, hujjat raqami, sanalar, buyurtmachi, obyekt va uning identifikatori, usul, joy, atrof-muhit sharoiti, metrologik kuzatuvchanlik, tasdiqlovchi. **Saqlash** ni bosing.

![Hisobot rekvizitlari oynasi](img/uz/20-requisites.png)

4. Rekvizitlar to'ldirilgach, hisobot shapkasi va jadvali to'ladi.

![To'ldirilgan rekvizitlar bilan hisobot](img/uz/21-report.png)

5. Chop etish: **Chop etish** tugmasi (yoki Ctrl+P). PDF fayl kerak bo'lsa — **PDF** tugmasini bosing va chop etish oynasida printer o'rniga **PDF sifatida saqlash** ni tanlang.

![Hisobotning birinchi sahifasi](img/uz/22-report-page.png)

**QORALAMA va RASMIY EMAS belgilari.** Hisobot quyidagi hollarda **QORALAMA** belgisi bilan chiqadi: majburiy rekvizit to'ldirilmagan yoki talab qilingan MCM tekshiruvi bajarilmagan. Misolimizda rekvizitlar to'liq, lekin MCM bajarilmagan (6.2-band) — shuning uchun belgi qoladi. **RASMIY EMAS** — qabul qilinmagan "xato" darajasidagi topilma bo'lsa. Barcha topilmalar hisobotda ko'rinadi, ularni yashiradigan sozlama yo'q.

Har bir hisobot pastida dastur va dvigatel versiyasi, hisob ID va sanasi, hisob ma'lumotlarining SHA-256 xeshi va QR kod chiqadi. Xesh bo'yicha hisobot qaysi kirish ma'lumotlaridan olinganini keyinroq tekshirish mumkin.

Laboratoriya nomi va manzili brauzerda eslab qolinadi; hujjat maydonlari faqat joriy seans davomida saqlanadi. Rekvizitlar serverga yuborilmaydi.

# 8. Saqlangan hisoblar va shablonlar

## 8.1. Saqlangan hisoblar

Chap menyudagi **Saqlangan hisoblar** saqlangan ishlar ro'yxatini ochadi (barcha rejimlar). Ro'yxatda natija raqamlari yo'q — faqat nom yoki formula, rejim, shablon, sana va versiyalar soni.

- **Ochish** — hisobni o'z ekraniga yuklaydi va joriy dvigatelda qayta hisoblaydi;
- **Versiyalar (N)** — har bir saqlangan versiya alohida ochiladi, eksport qilinadi yoki o'chiriladi;
- **Ko'proq** — nusxa olish, nomini o'zgartirish, eksport (JSON), o'chirish (tasdiq bilan; o'chirilgan hisob tiklanmaydi);
- qidiruv va filtrlar — nom, formula, rejim, shablon va sana bo'yicha.

![Saqlangan hisoblar ro'yxati](img/uz/23-saved.png)

> **Muhim.** Sinov rejimida hisoblar faqat shu brauzerda saqlanadi. Brauzer ma'lumotlari tozalansa yoki boshqa kompyuterga o'tilsa, ular ko'rinmaydi. Muhim hisobni **Eksport (JSON)** bilan faylga saqlang va kerak bo'lganda **Hisob faylini ochish** bilan qayta yuklang — dastur faylning xeshini tekshiradi va hisobni qayta bajarib, natija bir xil chiqishini tasdiqlaydi.

## 8.2. Shablonlar katalogi

Chap menyudagi **Shablonlar** — metodika shablonlari katalogi (hozir 45 ta). Shablonda model, kirish kattaliklari va B tur manbalari ro'yxati tayyor turadi; laboratoriya faqat o'z kuzatuvlari va sertifikat qiymatlarini kiritadi.

1. Qidiruv maydoniga standart shifri, shablon ID yoki nomini yozing, yoki filtrlardan foydalaning: **Soha**, **Laboratoriya turi**, **Holat**, **Usul**.
2. Kartochkada formula, standartlar va holat ko'rinadi; **Batafsil** — kirishlar va manbalar ro'yxati.
3. **Hisoblash** — shablonni hisobga yuklaydi (3–7-bo'limlardagi qadamlar shu tartibda davom etadi); **Muharrir** — shablonni ko'rish va tahrirlash.

![Shablonlar katalogi](img/uz/24-templates.png)

Shablon holati: **DRAFT** (qoralama) → **REVIEWED** (tekshirilgan) → **APPROVED** (tasdiqlangan). Dastur bilan kelgan shablonlarning ko'pchiligi hozir DRAFT holatida va ularda raqamli qiymatlar (yarim kenglik, U, k) yo'q — bu qiymatlarni laboratoriya o'z sertifikatlari va metodikasidan kiritadi. Shablonni ishlatishdan oldin u sizning metodikangizga mos ekanini tekshiring (ISO/IEC 17025:2017 §7.2).

**Namunalar.** Model qadamidagi **Namunalar** tugmasi o'quv misollarini ochadi. Ulardan biri — shu qo'llanmadagi **Zichlik ρ = m/V** misoli: uni ochib, natijani o'z kompyuteringizda tekshirib ko'rishingiz mumkin.

# 9. Fikr bildirish

Sinov davrida sizning fikringiz platformani yaxshilash uchun juda muhim. Fikr bildirish oynasini ochishning uch yo'li bor: yuqori paneldagi **TEST** belgisi, sinov versiyasi yozuvidagi **Xato yoki taklif haqida yozish** havolasi yoki profil menyusi.

1. **Turi**: **Xato** yoki **Taklif**.
2. **Qisqa sarlavha** — bir jumlada nima bo'ldi.
3. **Nima bo'ldi yoki nimani taklif qilasiz?** — xatoni takrorlash qadamlari, nima kutilgani va aslida nima bo'lgani.
4. **Texnik ma'lumotni qo'shish** — dastur versiyasi, brauzer, til, ekran o'lchami (pastda aynan nima yuborilishi ko'rinadi). Belgini qoldiring — bu xatoni topishga yordam beradi.
5. Yuborish usulini tanlang: **GitHub'da ochish** (GitHub akkaunti kerak), **E-pochta orqali** yoki **Matnni nusxalash** va Telegram orqali yuborish.

![Fikr bildirish oynasi](img/uz/25-feedback.png)

> **Maxfiylik.** Fikrga o'lchash ma'lumotlari, mijoz ma'lumotlari, F.I.Sh., telefon yoki STIR yozmang — GitHub'dagi xabar hammaga ko'rinadi. Shaxsiy ma'lumotga o'xshash matn yozilsa, dastur yuborish tugmalarini o'chiradi. Dastur o'zi hech narsani serverga yubormaydi — xabarni siz tanlagan usul bilan o'zingiz yuborasiz.

# 10. Tez-tez uchraydigan xatolar va maslahatlar

| Holat | Sabab va yechim |
|---|---|
| Formula ostida qizil xabar | Belgi xato yozilgan (masalan, `,` o'rniga `.` kerak bo'lgan joy) yoki qavslar yopilmagan. Ko'paytirishni doim `*` bilan yozing. |
| "O'lchamlik mos emas" | Natija birligi va kirish birliklari formulaga mos emas. Birliklarni tekshiring; dastur birliklarni o'zi almashtirmaydi. |
| B tur jadvalida "birlik?" | Manba birligi kiritilmagan. Belgini bosing va birlikni yozing. |
| Natija juda katta / kichik | Manba boshqa birlikda (masalan, mg o'rniga g). **Ko'paytuvchi** maydonidan foydalaning yoki qiymatni parametr birligida kiriting. |
| Sertifikatda faqat U bor | Normal taqsimot, k = 2 (sertifikatda boshqa k yozilmagan bo'lsa). |
| Takrorlanuvchanlik ikki marta | A tur jadvalda kuzatuvlar bo'lsa, xuddi shu takrorlanuvchanlikni B tur manbasi sifatida qo'shmang. |
| MPE ni manba qildim | Kalibrlanayotgan asbobning MPE si byudjetga kirmaydi — uni faqat muvofiqlik uchun sozlamalarga yozing. |
| Muvofiqlik bayonoti chiqmayapti | Model turi, chegara (MPE yoki tolerans) va qaror qoidasi tanlanmagan. Uchalasini 5.5-banddagi sozlamalarda bering. |
| Hisobot QORALAMA | Rekvizitlar to'liq emas yoki talab qilingan MCM bajarilmagan. Hisobot tepasidagi sababni o'qing. |
| Hisoblar yo'qoldi | Brauzer ma'lumotlari tozalangan yoki boshqa brauzer ochilgan. Muhim hisoblarni JSON faylga eksport qilib boring. |

**Hisobni topshirishdan oldin tekshiring:**

- [ ] Model va birliklar to'g'ri, o'lchamlik mos.
- [ ] Barcha muhim manbalar kiritilgan, hech biri ikki marta hisobga olinmagan.
- [ ] Sertifikat qiymatlari va k amaldagi sertifikatdan olingan.
- [ ] Kalibrlanayotgan asbobning MPE si byudjetda yo'q.
- [ ] Byudjetdagi ustun manba mantiqan tushunarli.
- [ ] Tekshiruv natijalari o'qilgan, kerak bo'lsa asoslangan holda qabul qilingan.
- [ ] Hisobot rekvizitlari to'liq; hisob saqlangan va JSON faylga eksport qilingan.

# 11. Atamalar

| O'zbekcha | Ruscha | Inglizcha |
|---|---|---|
| o'lchanuvchi kattalik | измеряемая величина | measurand |
| kirish kattaligi | входная величина | input quantity |
| o'lchash modeli | модель измерения | measurement model |
| A tur bo'yicha baholash | оценивание по типу A | Type A evaluation |
| B tur bo'yicha baholash | оценивание по типу B | Type B evaluation |
| standart noaniqlik | стандартная неопределённость | standard uncertainty |
| yig'indi standart noaniqlik | суммарная стандартная неопределённость | combined standard uncertainty |
| kengaytirilgan noaniqlik | расширенная неопределённость | expanded uncertainty |
| qamrov koeffitsiyenti | коэффициент охвата | coverage factor |
| qamrov ehtimoli | вероятность охвата | coverage probability |
| effektiv erkinlik darajasi | эффективное число степеней свободы | effective degrees of freedom |
| sezgirlik koeffitsiyenti | коэффициент чувствительности | sensitivity coefficient |
| noaniqlik byudjeti | бюджет неопределённости | uncertainty budget |
| takrorlanuvchanlik | повторяемость | repeatability |
| Monte-Karlo usuli (MCM) | метод Монте-Карло (MCM) | Monte Carlo method (MCM) |
| qaror qoidasi | правило принятия решения | decision rule |
| muvofiqlik bayonoti | заключение о соответствии | statement of conformity |
| kalibrlash sertifikati | сертификат калибровки | calibration certificate |
| shablon | шаблон | template |
| qoralama | черновик | draft |

# 12. Me'yoriy hujjatlar

Qo'llanmada hujjatlarga faqat shifr va band raqami bilan havola qilingan. Matnni rasmiy nusxadan o'qing.

- ISO/IEC 17025:2017 (O'z DSt ISO/IEC 17025:2019) — Sinov va kalibrlash laboratoriyalarining kompetentligiga umumiy talablar: §7.1.3, §7.2, §7.6, §7.8.
- JCGM 100:2008 (GUM; ГОСТ 34100.3-2017) — O'lchash noaniqligini ifodalash bo'yicha qo'llanma: §4.1–§4.3, §5.1–§5.2, §6, G.4.1.
- JCGM 101:2008 (ГОСТ 34100.3.1-2017) — Monte-Karlo usuli: §5.7, §8.
- JCGM 102:2011 — Ko'p chiqishli modellar.
- JCGM 106:2012 va ILAC G8:09/2019 — Muvofiqlikni baholashda o'lchash noaniqligining roli; qaror qoidalari.
- ILAC P14:09/2020 — Kalibrlashda o'lchash noaniqligi bo'yicha ILAC siyosati: §5.
- EA-4/02 M:2022 — Kalibrlashda o'lchash noaniqligini ifodalash.
- EURACHEM/CITAC QUAM:2012 — Analitik o'lchashda noaniqlikni miqdoriy baholash (Kragten usuli — Appendix E.2).
