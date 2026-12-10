/* 2-dars — o'lchash ma'lumotlari, A tur (metodichka §4). Misol — tests/cases/excel/excel-density.json. */
import { uncover, prepModel, resume, fillRow, obs } from './common.mjs';

const title = {
  uz: { kicker: '2-dars', title: "O'lchash ma'lumotlari (A tur)", sub: "Kuzatuvlar jadvali, o'rtacha, standart og'ish va u_A" },
  ru: { kicker: 'Урок 2', title: 'Данные измерений (тип A)', sub: 'Таблица наблюдений, среднее, стандартное отклонение и u_A' },
};

export default {
  id: '02-a-tur',
  title,
  prep: prepModel,
  steps: [
    {
      card: 'title',
      do: h => resume(h, 'model'),
      say: {
        uz: "Ikkinchi dars. Oldingi darsda zichlik modelini — ro teng m bo'lingan V — yozgan edik. Endi kuzatuv natijalarini kiritamiz va A tur standart noaniqlikni ko'ramiz.",
        ru: 'Урок второй. В прошлый раз мы записали модель плотности — ро равно m, делённое на V. Теперь введём результаты наблюдений и посмотрим стандартную неопределённость по типу A.',
      },
      sub: {
        uz: "Ikkinchi dars. Oldingi darsda zichlik modelini — ρ = m / V — yozgan edik. Endi kuzatuv natijalarini kiritamiz va A tur standart noaniqlikni ko'ramiz.",
        ru: 'Урок второй. В прошлый раз мы записали модель плотности — ρ = m / V. Теперь введём результаты наблюдений и посмотрим стандартную неопределённость по типу A.',
      },
    },
    {
      do: async h => { await uncover(h); await h.click('#tab-model .panel-footer [data-primary]'); await h.page.waitForSelector('#tab-data.active'); await h.hover('#measurement-table'); },
      say: {
        uz: "Pastdagi ko'k tugma bilan «Ma'lumotlar» qadamiga o'tamiz. Bu jadvalda har bir qator — bitta o'lchash, ustunlar esa formuladagi parametrlar: m va V.",
        ru: 'Синей кнопкой внизу переходим к шагу «Данные». В этой таблице каждая строка — одно измерение, а столбцы — параметры формулы: m и V.',
      },
    },
    {
      do: async h => {
        const st = h.state;
        for (const [j, k] of st.params.entries()) {
          const sel = `#table-body tr:nth-child(1) input >> nth=${j}`;
          await h.click(sel); await h.page.keyboard.type(obs(st, k, 0), { delay: 90 }); await h.page.keyboard.press('Tab');
        }
      },
      say: {
        uz: "Birinchi o'lchashni kiritamiz: massa 99,8312 gramm, hajm 100,02 kub santimetr. O'nlik ajratgich sifatida nuqta ham, vergul ham qabul qilinadi.",
        ru: 'Вводим первое измерение: масса 99,8312 грамма, объём 100,02 кубического сантиметра. Десятичным разделителем может быть и точка, и запятая.',
      },
      sub: {
        uz: "Birinchi o'lchashni kiritamiz: m = 99,8312 g, V = 100,02 cm³. O'nlik ajratgich sifatida nuqta ham, vergul ham qabul qilinadi.",
        ru: 'Вводим первое измерение: m = 99,8312 g, V = 100,02 cm³. Десятичным разделителем может быть и точка, и запятая.',
      },
    },
    {
      do: async h => { for (let i = 1; i < h.state.measurements.m.length; i++) { await fillRow(h, i); await h.wait(500); } await h.blur(); await h.hover('#table-body tr:last-child'); },
      say: {
        uz: "Qolgan to'rtta o'lchashni ham kiritamiz. Yangi qator o'zi qo'shiladi — jadval doim bitta bo'sh qator bilan tugaydi.",
        ru: 'Вводим остальные четыре измерения. Новая строка добавляется сама — таблица всегда заканчивается одной пустой строкой.',
      },
    },
    {
      do: async h => { await h.hover('#btn-import-table'); },
      say: {
        uz: "Ma'lumot ko'p bo'lsa, uni Excel dan nusxalab, Ctrl+V bilan qo'yish yoki «Fayldan import» tugmasi bilan xlsx yoki csv fayldan yuklash mumkin.",
        ru: 'Если данных много, их можно скопировать из Excel и вставить сочетанием Ctrl+V или загрузить кнопкой «Импорт из файла» из файла xlsx или csv.',
      },
    },
    {
      do: async h => { await h.page.locator('#type-a-summary').scrollIntoViewIfNeeded().catch(() => {}); await h.hover('#type-a-summary'); },
      say: {
        uz: "Jadval ostida dastur har bir parametr uchun o'rtacha qiymat, standart og'ish va A tur standart noaniqlikni hisoblaydi: u_A teng s bo'lingan n ning ildizi. Alohida «hisoblash» tugmasi yo'q — qiymatlar kiritilishi bilan yangilanadi.",
        ru: 'Под таблицей программа рассчитывает для каждого параметра среднее, стандартное отклонение и стандартную неопределённость по типу A: u_A равно s, делённому на корень из n. Отдельной кнопки «рассчитать» нет — значения обновляются сразу при вводе.',
      },
      sub: {
        uz: "Jadval ostida dastur har bir parametr uchun x̄, s va u_A = s / √n ni hisoblaydi. Alohida «hisoblash» tugmasi yo'q — qiymatlar kiritilishi bilan yangilanadi.",
        ru: 'Под таблицей программа рассчитывает для каждого параметра x̄, s и u_A = s / √n. Отдельной кнопки «рассчитать» нет — значения обновляются сразу при вводе.',
      },
    },
    {
      do: async h => { await h.hover('#type-a-summary'); },
      say: {
        uz: "Misolimizda massa uchun u_A 0,012323 gramm, hajm uchun 0,014142 kub santimetr. Beshta o'lchashda erkinlik darajasi to'rtga teng.",
        ru: 'В нашем примере u_A для массы равна 0,012323 грамма, для объёма — 0,014142 кубического сантиметра. При пяти измерениях число степеней свободы равно четырём.',
      },
      sub: {
        uz: "Misolimizda u_A(m) = 0,012323 g, u_A(V) = 0,014142 cm³. Beshta o'lchashda erkinlik darajasi ν = 4.",
        ru: 'В нашем примере u_A(m) = 0,012323 g, u_A(V) = 0,014142 cm³. При пяти измерениях число степеней свободы ν = 4.',
      },
    },
    {
      do: async h => { await h.hover('#model-paired'); },
      say: {
        uz: "«O'lchashlar juftlangan» belgisi: massa va hajm har qatorda bir vaqtda o'lchangan bo'lsa, belgini qoldiring. Dastur ular orasidagi korrelyatsiyani kuzatuvlardan hisoblaydi va yig'indi noaniqlikka qo'shadi. Kuzatuvlar bog'liq bo'lmasa, belgini olib tashlang.",
        ru: 'Отметка «Измерения парные»: если масса и объём в каждой строке измерены одновременно, оставьте её. Программа рассчитает корреляцию между ними по наблюдениям и учтёт её в суммарной неопределённости. Если наблюдения не связаны, снимите отметку.',
      },
    },
    {
      do: async h => { await h.hover('#typea-options'); },
      say: {
        uz: "«A tur baholash usuli» bo'limida maxsus holatlar uchun boshqa usul tanlash mumkin: kichik tanlama yoki yuqoriga va pastga yo'nalishli o'qishlar. Oddiy hisobda uni o'zgartirmang.",
        ru: 'В разделе «Способ оценивания по типу A» для особых случаев можно выбрать другой способ: малая выборка или отсчёты при прямом и обратном ходе. В обычном расчёте его не меняйте.',
      },
    },
    {
      do: async h => { await h.hover('#tab-data .panel-footer [data-primary]'); },
      say: {
        uz: "Muhim qoida: takrorlanuvchanlik A tur sifatida jadvaldan olingan bo'lsa, uni B tur manbasi sifatida qayta kiritmang — aks holda u ikki marta hisobga olinadi.",
        ru: 'Важное правило: если повторяемость уже взята по типу A из таблицы, не вводите её повторно как источник типа B — иначе она будет учтена дважды.',
      },
    },
    {
      card: 'end',
      say: {
        uz: "Keyingi darsda B tur manbalarini — sertifikat, tolerans va formula bilan berilgan chegarani kiritamiz.",
        ru: 'В следующем уроке введём источники типа B — сертификат, допуск и границу, заданную формулой.',
      },
    },
  ],
  end: {
    uz: { kicker: 'Keyingi dars', title: '3-dars. B tur manbalari', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
    ru: { kicker: 'Следующий урок', title: 'Урок 3. Источники типа B', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
  },
};
