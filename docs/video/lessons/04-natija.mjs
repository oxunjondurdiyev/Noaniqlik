/* 4-dars — natija va noaniqlik byudjeti (metodichka §6.1–6.4). Sonlar — excel-density natijasi (metodichka §6). */
import { uncover, prepTypeB, resume } from './common.mjs';

const title = {
  uz: { kicker: '4-dars', title: 'Natija va noaniqlik byudjeti', sub: "y ± U, tekshiruv natijalari, byudjet va Pareto" },
  ru: { kicker: 'Урок 4', title: 'Результат и бюджет неопределённости', sub: 'y ± U, результаты проверки, бюджет и Парето' },
};

export default {
  id: '04-natija',
  title,
  prep: prepTypeB,
  steps: [
    {
      card: 'title',
      do: h => resume(h, 'typeb'),
      say: {
        uz: "To'rtinchi dars. Model, kuzatuvlar va oltita B tur manbasi kiritilgan. Endi natijani hisoblaymiz va uni qanday o'qishni ko'rib chiqamiz.",
        ru: 'Урок четвёртый. Модель, наблюдения и шесть источников типа B введены. Теперь рассчитаем результат и разберём, как его читать.',
      },
    },
    {
      do: async h => { await uncover(h); await h.click('#btn-calc-combined'); await h.page.waitForSelector('#results-content [data-hero]'); await h.wait(600); await h.hover('#results-content [data-hero]'); },
      say: {
        uz: "«Hisoblash» ni bosamiz. Natija kartasida: zichlik 0,9982 plyus-minus 0,0013 gramm bo'lingan kub santimetr; qamrov koeffitsiyenti 2,00, qamrov ehtimoli 95,45 foiz, effektiv erkinlik darajasi 996.",
        ru: 'Нажимаем «Рассчитать». На карточке результата: плотность 0,9982 плюс-минус 0,0013 грамма на кубический сантиметр; коэффициент охвата 2,00, вероятность охвата 95,45 процента, эффективное число степеней свободы 996.',
      },
      sub: {
        uz: "«Hisoblash» ni bosamiz. Natija: ρ = 0,9982 ± 0,0013 g/cm³; k = 2,00; P ≈ 95,45 %; ν_eff = 996.",
        ru: 'Нажимаем «Рассчитать». Результат: ρ = 0,9982 ± 0,0013 g/cm³; k = 2,00; P ≈ 95,45 %; ν_eff = 996.',
      },
    },
    {
      do: async h => { await h.hover('#results-content [data-hero] svg, #results-content [data-hero]'); },
      say: {
        uz: "Kartadagi tasma y plyus-minus U oralig'ini ko'rsatadi. Dastur oraliq hisoblarni yaxlitlamaydi: U ko'pi bilan ikki qiymatli raqamgacha yuqoriga, natija esa U ning oxirgi xonasigacha yaxlitlanadi.",
        ru: 'Полоса на карточке показывает интервал y плюс-минус U. Промежуточные вычисления программа не округляет: U округляется вверх максимум до двух значащих цифр, а результат — до последнего разряда U.',
      },
      sub: {
        uz: "Kartadagi tasma y ± U oralig'ini ko'rsatadi. Oraliq hisoblar yaxlitlanmaydi: U — ko'pi bilan 2 qiymatli raqam (yuqoriga), y — U ning oxirgi xonasigacha.",
        ru: 'Полоса на карточке показывает интервал y ± U. Промежуточные вычисления не округляются: U — не более 2 значащих цифр (вверх), y — до последнего разряда U.',
      },
    },
    {
      do: async h => {
        const f = h.page.locator('#results-content .findings, #results-content [data-findings]').first();
        if (await f.count()) { await f.scrollIntoViewIfNeeded(); await h.page.evaluate(() => window.scrollBy(0, -140)); }
        await h.hover('#results-content .findings, #results-content [data-findings]');
      },
      say: {
        uz: "Karta ostida tekshiruv natijalari. Dastur har bir hisobni qoidalar bo'yicha tekshiradi; topilmalar uch darajada: xato, ogohlantirish va ma'lumot. Har birida «Nima uchun» va «Qanday tuzatish» izohi hamda manba bandi bor.",
        ru: 'Под карточкой — результаты проверки. Программа проверяет каждый расчёт по правилам; замечания трёх уровней: ошибка, предупреждение и информация. У каждого есть пояснение «Почему» и «Как исправить» и ссылка на пункт источника.',
      },
    },
    {
      do: async h => { await h.hover('#results-content .findings li, #results-content [data-findings] li, #results-content .findings'); },
      say: {
        uz: "Misolimizda idish toleransining hissasi 92 foiz — normal bo'lmagan manba ustun, shuning uchun dastur Monte-Karlo tekshiruvini talab qiladi. Lekin kuzatuvlar juftlangan va korrelyatsiyalangan; bu holat uchun Gam qo'shimchasida tayyor usul yo'q. Shuning uchun Monte-Karlo bajarilmaydi, LPU natijasi amal qiladi.",
        ru: 'В нашем примере вклад допуска посуды — 92 процента: преобладает источник с ненормальным распределением, поэтому программа требует проверку методом Монте-Карло. Но наблюдения парные и коррелированы; для этого случая в дополнении к ГУМ нет готового способа. Поэтому Монте-Карло не выполняется, действует результат LPU.',
      },
      sub: {
        uz: "Misolimizda idish toleransining hissasi 92 % — normal bo'lmagan manba ustun, shuning uchun MCM talab qilinadi. Kuzatuvlar juftlangan va korrelyatsiyalangan — JCGM 101:2008 da bu holat uchun tayyor usul yo'q. MCM bajarilmaydi, LPU natijasi amal qiladi.",
        ru: 'В нашем примере вклад допуска посуды — 92 %: преобладает источник с ненормальным распределением, поэтому требуется MCM. Наблюдения парные и коррелированы — в JCGM 101:2008 нет готового способа для этого случая. MCM не выполняется, действует результат LPU.',
      },
    },
    {
      do: async h => { await h.hover('#results-content [data-finding-accept], #results-content .findings'); },
      say: {
        uz: "Topilmani tuzatib bo'lmasa, «Asoslangan holda qabul qilish» tugmasi bilan kamida o'n belgili asos yozib qabul qilish mumkin. Asos rol va vaqt bilan audit iziga yoziladi va hisobotda ko'rinadi.",
        ru: 'Если замечание устранить нельзя, его можно принять кнопкой «Принять с обоснованием», написав обоснование не короче десяти символов. Обоснование записывается в журнал аудита с ролью и временем и видно в отчёте.',
      },
    },
    {
      do: async h => {
        const b = h.page.locator('[data-budget-view="table"]').first();
        await b.scrollIntoViewIfNeeded(); await h.page.evaluate(() => window.scrollBy(0, -80));
        await h.hover('#results-content table');
      },
      say: {
        uz: "Pastda asosiy ko'rsatkichlar va noaniqlik byudjeti. Har bir manba uchun: tur, taqsimot, standart noaniqlik, sezgirlik koeffitsiyenti, hissa, erkinlik darajasi va ulush foizda. Korrelyatsiya hadi alohida qatorda turadi.",
        ru: 'Ниже — основные показатели и бюджет неопределённости. Для каждого источника: тип, распределение, стандартная неопределённость, коэффициент чувствительности, вклад, число степеней свободы и доля в процентах. Член корреляции стоит отдельной строкой.',
      },
    },
    {
      do: async h => { await h.click('[data-budget-view="pareto"]'); await h.wait(500); },
      say: {
        uz: "Pareto ko'rinishi manbalarni hissasi bo'yicha saralaydi: idish toleransi 84 foiz va harorat ta'siri 15 foiz natijani deyarli to'liq belgilaydi. O'lchashni yaxshilash kerak bo'lsa — avvalo aniqroq o'lchov idishi kerak.",
        ru: 'Вид Парето сортирует источники по вкладу: допуск посуды — 84 процента и влияние температуры — 15 процентов почти полностью определяют результат. Чтобы улучшить измерение, прежде всего нужна более точная мерная посуда.',
      },
    },
    {
      do: async h => { await h.click('[data-budget-view="kragten"]'); await h.wait(500); },
      say: {
        uz: "Kragten — QUAM qo'llanmasidagi usul bilan solishtirish jadvali. U faqat tekshirish uchun, natijani o'zgartirmaydi.",
        ru: 'Крагтен — таблица сравнения по способу из руководства QUAM. Она служит только для проверки и результат не меняет.',
      },
    },
    {
      do: async h => {
        await h.page.click('[data-budget-view="table"]').catch(() => {});
        await h.page.evaluate(() => window.scrollTo(0, 0));
        await h.click('#btn-results-more'); await h.wait(400);
        await h.hover('#results-more-menu');
      },
      say: {
        uz: "Natija sarlavhasidagi «Ko'proq» menyusida: saqlash, JSON, Excel va CSV eksport, hisob faylini ochish, kalibrlash nuqtalari, hisobot shakli va hisob sozlamalari.",
        ru: 'В меню «Ещё» в заголовке результата: сохранение, экспорт в JSON, Excel и CSV, открытие файла расчёта, точки калибровки, форма отчёта и настройки расчёта.',
      },
    },
    {
      card: 'end',
      say: {
        uz: "Keyingi darsda hisobni saqlaymiz va hisobotni tayyorlab, chop etamiz.",
        ru: 'В следующем уроке сохраним расчёт, подготовим отчёт и выведем его на печать.',
      },
    },
  ],
  end: {
    uz: { kicker: 'Keyingi dars', title: '5-dars. Saqlash va hisobot', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
    ru: { kicker: 'Следующий урок', title: 'Урок 5. Сохранение и отчёт', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
  },
};
