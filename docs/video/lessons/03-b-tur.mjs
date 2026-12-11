/* 3-dars — B tur manbalari (metodichka §5). Misol — tests/cases/excel/excel-density.json. */
import { uncover, prepData, resume, addSource, NAMES } from './common.mjs';

const title = {
  uz: { kicker: '3-dars', title: 'B tur manbalari', sub: "Sertifikat, tolerans, formula bilan yarim kenglik va sozlamalar" },
  ru: { kicker: 'Урок 3', title: 'Источники типа B', sub: 'Сертификат, допуск, полуширина по формуле и настройки' },
};
const field = f => `input[data-field="${f}"] >> nth=-1`;

export default {
  id: '03-b-tur',
  title,
  prep: prepData,
  steps: [
    {
      card: 'title',
      do: h => resume(h, 'typeb'),
      say: {
        uz: "Uchinchi dars. Model va kuzatuvlar tayyor. Endi sertifikat, tolerans va boshqa ma'lumotlardan olinadigan B tur noaniqlik manbalarini kiritamiz.",
        ru: 'Урок третий. Модель и наблюдения готовы. Теперь введём источники неопределённости типа B — из сертификатов, допусков и других сведений.',
      },
    },
    {
      do: async h => { await uncover(h); await h.hover('#btn-add-typeb'); },
      say: {
        uz: "Bu — «B tur» qadami. Misolimizda oltita manba bor: uchtasi tarozi bilan, uchtasi o'lchov idishi bilan bog'liq. Har bir manba alohida qo'shiladi.",
        ru: 'Это шаг «Тип B». В нашем примере шесть источников: три связаны с весами и три — с мерной посудой. Каждый источник добавляется отдельно.',
      },
    },
    {
      do: async h => {
        await h.click('#btn-add-typeb'); await h.wait(400);
        await h.type(field('name'), NAMES[h.lang][0]); await h.page.keyboard.press('Tab');
        await h.click('[data-tb-dist="normal"] >> nth=-1');
        await h.click('select[data-field="param"] >> nth=-1'); await h.page.locator('select[data-field="param"]').last().selectOption('m');
      },
      say: {
        uz: "«Manba qo'shish» ni bosamiz — o'ng tomonda manba varag'i ochiladi. Nomini yozamiz: tarozi kalibrlovi. Taqsimot — normal, parametr — m, ya'ni bu manba massaga tegishli.",
        ru: 'Нажимаем «Добавить источник» — справа открывается карточка источника. Пишем название: калибровка весов. Распределение — нормальное, параметр — m, то есть источник относится к массе.',
      },
    },
    {
      do: async h => {
        await h.type(field('halfWidth'), '0.0006'); await h.page.keyboard.press('Tab');
        await h.type(field('k'), '2'); await h.page.keyboard.press('Tab');
        await h.type(field('unit'), 'g'); await h.page.keyboard.press('Tab'); await h.blur();
        await h.hover('[data-tb-close] >> nth=-1');
      },
      say: {
        uz: "Sertifikatdan kengaytirilgan noaniqlik U teng 0,0006 gramm va qamrov koeffitsiyenti k teng ikki. Dastur darhol standart noaniqlikni ko'rsatadi: u teng U bo'lingan ikki, ya'ni 0,0003 gramm.",
        ru: 'Из сертификата берём расширенную неопределённость U, равную 0,0006 грамма, и коэффициент охвата k, равный двум. Программа сразу показывает стандартную неопределённость: u равно U, делённому на два, то есть 0,0003 грамма.',
      },
      sub: {
        uz: "Sertifikatdan: U = 0,0006 g, k = 2. Dastur darhol standart noaniqlikni ko'rsatadi: u = U / 2 = 0,0003 g.",
        ru: 'Из сертификата: U = 0,0006 g, k = 2. Программа сразу показывает стандартную неопределённость: u = U / 2 = 0,0003 g.',
      },
    },
    {
      do: async h => { await h.click('[data-tb-close] >> nth=-1'); await addSource(h, 1); await addSource(h, 2); await h.hover('#typeb-components'); },
      say: {
        uz: "«Tayyor» ni bosamiz. Tarozining diskretligi va nochiziqliligini ham qo'shamiz. Diskretlik uchun «bo'linma qiymati d» taqsimotini tanlab, d ni to'liq kiritasiz — dastur o'zi ikki ildiz uchga bo'ladi.",
        ru: 'Нажимаем «Готово». Добавляем также дискретность и нелинейность весов. Для дискретности выберите распределение «цена деления d» и введите d целиком — программа сама разделит на два корня из трёх.',
      },
      sub: {
        uz: "«Tayyor» ni bosamiz. Tarozining diskretligi va nochiziqliligini ham qo'shamiz. Diskretlik uchun «bo'linma qiymati d» ni tanlab, d ni to'liq kiritasiz — dastur o'zi 2√3 ga bo'ladi.",
        ru: 'Нажимаем «Готово». Добавляем также дискретность и нелинейность весов. Для дискретности выберите «цена деления d» и введите d целиком — программа сама разделит на 2√3.',
      },
    },
    {
      do: async h => {
        await h.click('#btn-add-typeb'); await h.wait(400);
        await h.type(field('name'), NAMES[h.lang][3]); await h.page.keyboard.press('Tab');
        await h.click('[data-tb-dist="rect"] >> nth=-1');
        await h.page.locator('select[data-field="param"]').last().selectOption('V');
        await h.type(field('halfWidth'), '0.1'); await h.page.keyboard.press('Tab');
        await h.type(field('unit'), 'cm³'); await h.page.keyboard.press('Tab'); await h.blur();
      },
      say: {
        uz: "O'lchov idishining toleransi plyus-minus 0,1 kub santimetr — bu yerda faqat chegara ma'lum. To'rtburchak taqsimotni tanlaymiz, yarim kenglik a ga 0,1 yozamiz. Dastur u teng a bo'lingan uch ildizi, ya'ni 0,05774 kub santimetrni hisoblaydi.",
        ru: 'Допуск мерной посуды — плюс-минус 0,1 кубического сантиметра: здесь известна только граница. Выбираем прямоугольное распределение, в полуширину a пишем 0,1. Программа рассчитывает u, равную a, делённому на корень из трёх, то есть 0,05774 кубического сантиметра.',
      },
      sub: {
        uz: "O'lchov idishining toleransi ±0,1 cm³ — faqat chegara ma'lum. To'rtburchak taqsimot, a = 0,1. Dastur u = a / √3 = 0,05774 cm³ ni hisoblaydi.",
        ru: 'Допуск мерной посуды ±0,1 cm³ — известна только граница. Прямоугольное распределение, a = 0,1. Программа рассчитывает u = a / √3 = 0,05774 cm³.',
      },
    },
    {
      do: async h => {
        await h.click('[data-tb-close] >> nth=-1'); await addSource(h, 4);
        await h.click('#btn-add-typeb'); await h.wait(400);
        await h.type(field('name'), NAMES[h.lang][5]); await h.page.keyboard.press('Tab');
        await h.click('[data-tb-dist="rect"] >> nth=-1');
        await h.page.locator('select[data-field="param"]').last().selectOption('V');
        await h.type(field('halfWidth'), '0.00021 * 2 * V'); await h.page.keyboard.press('Tab');
        await h.type(field('unit'), 'cm³'); await h.page.keyboard.press('Tab'); await h.blur();
      },
      say: {
        uz: "Yarim kenglik o'rniga ifoda ham yozish mumkin. Harorat ta'siri: kengayish koeffitsiyenti 0,00021, harorat chegarasi ikki gradus, hajm V. Dastur V o'rniga o'rtacha qiymatni qo'yib, a ni 0,04201 va u ni 0,02425 kub santimetr deb hisoblaydi.",
        ru: 'Вместо числа в полуширину можно записать выражение. Влияние температуры: коэффициент расширения 0,00021, граница температуры два градуса, объём V. Программа подставляет среднее значение V и рассчитывает a, равную 0,04201, и u — 0,02425 кубического сантиметра.',
      },
      sub: {
        uz: "Yarim kenglik o'rniga ifoda ham yozish mumkin: a = 0.00021 * 2 * V (γ · ΔT · V). Dastur V o'rniga o'rtacha qiymatni qo'yib, a = 0,04201 va u = 0,02425 cm³ ni hisoblaydi.",
        ru: 'Вместо числа можно записать выражение: a = 0.00021 * 2 * V (γ · ΔT · V). Программа подставляет среднее V и рассчитывает a = 0,04201 и u = 0,02425 cm³.',
      },
    },
    {
      do: async h => { await h.click('[data-tb-close] >> nth=-1'); await h.page.evaluate(() => window.scrollTo(0, 0)); await h.hover('#typeb-components table, #typeb-components'); },
      say: {
        uz: "Barcha manbalar ixcham jadvalda turadi: manba, parametr, taqsimot, kiritilgan qiymat, bo'luvchi, u va birlik. Qatorni o'zgartirish uchun «Tahrirlash» ni, o'chirish uchun xochni bosing.",
        ru: 'Все источники собраны в компактной таблице: источник, параметр, распределение, введённое значение, делитель, u и единица. Чтобы изменить строку, нажмите «Изменить», чтобы удалить — крестик.',
      },
    },
    {
      do: async h => { await h.hover('#btn-typeb-more'); },
      say: {
        uz: "«Ko'proq» menyusida qo'shimcha imkoniyatlar bor: laboratoriya etalonlari reestridan sertifikat tanlash, regressiyadan olish va o'xshash shablonlardan manba taklifi.",
        ru: 'В меню «Ещё» есть дополнительные возможности: выбор сертификата из реестра эталонов лаборатории, перенос из регрессии и подсказка источников из похожих шаблонов.',
      },
    },
    {
      do: async h => {
        await h.page.evaluate(() => { const d = document.querySelector('#typeb-settings-wrap'); if (d) d.open = true; });
        await h.page.locator('#typeb-settings').scrollIntoViewIfNeeded(); await h.hover('#typeb-settings');
      },
      say: {
        uz: "Jadval ostidagi sozlamalarda: juftlangan kuzatuvlardan hisoblangan korrelyatsiya — misolda 0,9726; qamrov ehtimoli 95,45 foiz; k ni tanlash usuli va yaxlitlash. Muvofiqlik bayonoti kerak bo'lmasa, muvofiqlik maydonlarini bo'sh qoldiring.",
        ru: 'В настройках под таблицей: корреляция, рассчитанная по парным наблюдениям, — в примере 0,9726; вероятность охвата 95,45 процента; способ выбора k и округление. Если заключение о соответствии не нужно, поля соответствия оставьте пустыми.',
      },
      sub: {
        uz: "Sozlamalarda: juftlangan kuzatuvlardan r = 0,9726; qamrov ehtimoli P = 95,45 %; k ni tanlash usuli va yaxlitlash. Muvofiqlik bayonoti kerak bo'lmasa, muvofiqlik maydonlarini bo'sh qoldiring.",
        ru: 'В настройках: r = 0,9726 по парным наблюдениям; вероятность охвата P = 95,45 %; способ выбора k и округление. Если заключение о соответствии не нужно, поля соответствия оставьте пустыми.',
      },
    },
    {
      do: async h => { await h.hover('#btn-calc-combined'); },
      say: {
        uz: "Eslatma: kalibrlanayotgan asbobning ruxsat etilgan xatosi, MPE, noaniqlik manbai sifatida kiritilmaydi — u faqat muvofiqlikni baholash uchun. Hammasi tayyor bo'lsa, «Hisoblash» tugmasini bosing.",
        ru: 'Напоминание: допускаемая погрешность калибруемого прибора, MPE, не вводится как источник неопределённости — она нужна только для оценки соответствия. Когда всё готово, нажмите «Рассчитать».',
      },
    },
    {
      card: 'end',
      say: {
        uz: "Keyingi darsda natijani, tekshiruv natijalarini va noaniqlik byudjetini ko'rib chiqamiz.",
        ru: 'В следующем уроке разберём результат, результаты проверки и бюджет неопределённости.',
      },
    },
  ],
  end: {
    uz: { kicker: 'Keyingi dars', title: '4-dars. Natija va noaniqlik byudjeti', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
    ru: { kicker: 'Следующий урок', title: 'Урок 4. Результат и бюджет неопределённости', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
  },
};
