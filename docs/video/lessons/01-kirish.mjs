/* 1-dars — platforma bilan tanishuv va o'lchash modeli (metodichka §2, §3).
   Har qadam: say — ovoz matni (TTS), sub — subtitr (berilmasa say), do — ekrandagi harakat.
   Misol — tests/cases/excel/excel-density.json (ρ = m / V); qiymatlar o'sha fayldan. */

export default {
  id: '01-kirish',
  title: {
    uz: { kicker: '1-dars', title: "Platforma bilan tanishuv va o'lchash modeli", sub: 'Saytni ochish, Bosh sahifa, formula va birliklar' },
    ru: { kicker: 'Урок 1', title: 'Знакомство с платформой и модель измерения', sub: 'Открытие сайта, главная страница, формула и единицы' },
  },
  steps: [
    {
      card: 'title',
      say: {
        uz: "Assalomu alaykum! Bu — UncertaintyCalc platformasi bo'yicha birinchi dars. Unda saytni ochish, Bosh sahifa va o'lchash modelini yozishni ko'rib chiqamiz.",
        ru: 'Здравствуйте! Это первый урок по платформе UncertaintyCalc. В нём мы откроем сайт, познакомимся с главной страницей и запишем модель измерения.',
      },
    },
    {
      do: async h => { await h.open('#home'); await h.hover('.landing-h1'); },
      say: {
        uz: "UncertaintyCalc — o'lchash noaniqligini GUM va ISO/IEC 17025 talablari asosida baholaydigan brauzer platformasi. Hisoblar sizning brauzeringizda bajariladi.",
        ru: 'UncertaintyCalc — браузерная платформа для оценивания неопределённости измерений на основе требований GUM и ISO/IEC 17025. Расчёты выполняются в вашем браузере.',
      },
    },
    {
      do: async h => { await h.hover('.landing-nav .lang-switcher'); },
      say: {
        uz: "Yuqori o'ng burchakda interfeys tilini tanlash mumkin: o'zbek, rus yoki ingliz. Tanlov brauzerda eslab qolinadi.",
        ru: 'В правом верхнем углу можно выбрать язык интерфейса: узбекский, русский или английский. Выбор запоминается в браузере.',
      },
    },
    {
      do: async h => { await h.hover('.landing-hero [data-access-note]'); },
      say: {
        uz: "Bu belgi platforma hozir sinov rejimida ekanini bildiradi. Sinov davridagi natijalarni rasmiy sertifikat va protokollarda ishlatmang.",
        ru: 'Эта отметка означает, что платформа сейчас работает в тестовом режиме. Результаты тестового периода не используйте в официальных сертификатах и протоколах.',
      },
    },
    {
      do: async h => { await h.click('#btn-home-start'); await h.page.waitForSelector('#tour[open]', { timeout: 5000 }).catch(() => {}); },
      say: {
        uz: "«Kalkulyatorni ochish» tugmasini bosamiz. Birinchi kirishda to'rt qadamli qisqa yo'riqnoma chiqadi — uni o'qib chiqish yoki o'tkazib yuborish mumkin.",
        ru: 'Нажимаем «Открыть калькулятор». При первом входе появляется краткая инструкция из четырёх шагов — её можно прочитать или пропустить.',
      },
    },
    {
      do: async h => { await h.click('#tour-skip'); await h.wait(500); await h.hover('[data-home-new]'); },
      say: {
        uz: "Bosh sahifa — ishning boshlang'ich nuqtasi. Bu yerdan yangi hisob boshlanadi, tayyor shablon tanlanadi yoki saqlangan hisob ochiladi.",
        ru: 'Главная страница — отправная точка работы. Отсюда начинается новый расчёт, выбирается готовый шаблон или открывается сохранённый расчёт.',
      },
    },
    {
      do: async h => { await h.click('[data-home-new]'); await h.page.waitForSelector('#model-formula'); await h.hover('.stepper, [data-stepper], #model-formula'); },
      say: {
        uz: "«Yangi hisob» ni bosamiz. Yuqorida besh qadam ko'rinadi: model, ma'lumotlar, B tur, natija va hisobot. Birinchi qadam — o'lchash modeli.",
        ru: 'Нажимаем «Новый расчёт». Вверху видны пять шагов: модель, данные, тип B, результат и отчёт. Первый шаг — модель измерения.',
      },
    },
    {
      do: async h => { await h.type('#model-formula', h.state.model.formula); await h.page.press('#model-formula', 'Tab'); },
      say: {
        uz: "Misolimiz — suyuqlik zichligi: ro teng m bo'lingan V. Formulani shu ko'rinishda yozamiz: chapda natija belgisi, o'ngda ifoda.",
        ru: 'Наш пример — плотность жидкости: ро равно m, делённое на V. Записываем формулу: слева обозначение результата, справа выражение.',
      },
      sub: {
        uz: "Misolimiz — suyuqlik zichligi: ρ = m / V. Formulani shu ko'rinishda yozamiz: chapda natija belgisi, o'ngda ifoda.",
        ru: 'Наш пример — плотность жидкости: ρ = m / V. Записываем формулу: слева обозначение результата, справа выражение.',
      },
    },
    {
      do: async h => {
        await h.type('#model-unit', h.state.model.unit); await h.page.press('#model-unit', 'Tab');
        for (const [p, u] of [['m', 'g'], ['V', 'cm³']]) { await h.type(`[data-unit-param="${p}"]`, u); await h.page.press(`[data-unit-param="${p}"]`, 'Tab'); }
        await h.blur();
      },
      say: {
        uz: "Natija birligi — gramm bo'lingan kub santimetr. Dastur m va V parametrlarini formuladan o'zi ajratdi; ularning birliklarini kiritamiz: gramm va kub santimetr.",
        ru: 'Единица результата — грамм на кубический сантиметр. Параметры m и V программа выделила из формулы сама; вводим их единицы: грамм и кубический сантиметр.',
      },
      sub: {
        uz: "Natija birligi — g/cm³. Dastur m va V parametrlarini formuladan o'zi ajratdi; ularning birliklarini kiritamiz: g va cm³.",
        ru: 'Единица результата — g/cm³. Параметры m и V программа выделила из формулы сама; вводим их единицы: g и cm³.',
      },
    },
    {
      do: async h => { await h.hover('#tab-model .panel-footer [data-primary]'); },
      say: {
        uz: "Yashil belgilar formula to'g'ri o'qilganini va o'lchamlik mos ekanini tasdiqlaydi. Pastdagi ko'k tugma keyingi qadamga — ma'lumotlarga o'tkazadi.",
        ru: 'Зелёные отметки подтверждают, что формула прочитана верно и размерности согласованы. Синяя кнопка внизу переводит к следующему шагу — данным.',
      },
    },
    {
      card: 'end',
      say: {
        uz: "Keyingi darsda kuzatuv natijalarini kiritamiz va A tur standart noaniqlikni ko'ramiz.",
        ru: 'В следующем уроке введём результаты наблюдений и посмотрим стандартную неопределённость по типу A.',
      },
    },
  ],
  end: {
    uz: { kicker: 'Keyingi dars', title: "2-dars. O'lchash ma'lumotlari (A tur)", sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
    ru: { kicker: 'Следующий урок', title: 'Урок 2. Данные измерений (тип A)', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
  },
};
