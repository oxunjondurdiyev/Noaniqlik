/* 6-dars — saqlangan hisoblar va shablonlar (metodichka §8). */
import { uncover, prepSaved, resume } from './common.mjs';

const title = {
  uz: { kicker: '6-dars', title: 'Saqlangan hisoblar va shablonlar', sub: 'Versiyalar, eksport, shablonlar katalogi' },
  ru: { kicker: 'Урок 6', title: 'Сохранённые расчёты и шаблоны', sub: 'Версии, экспорт, каталог шаблонов' },
};

export default {
  id: '06-saqlangan',
  title,
  prep: prepSaved,
  steps: [
    {
      card: 'title',
      do: h => resume(h, 'saved'),
      say: {
        uz: "Oltinchi dars. Oldingi darsda zichlik hisobini saqlagan edik. Endi saqlangan hisoblar ro'yxati va tayyor metodika shablonlarini ko'rib chiqamiz.",
        ru: 'Урок шестой. В прошлый раз мы сохранили расчёт плотности. Теперь разберём список сохранённых расчётов и готовые шаблоны методик.',
      },
    },
    {
      do: async h => { await uncover(h); await h.hover('[data-nav="saved"], #side-nav [data-tab="saved"], #tab-saved'); await h.wait(300); await h.hover('#sv-list [data-sv-row]'); },
      say: {
        uz: "Chap menyudagi «Saqlangan hisoblar» barcha rejimlardagi saqlangan ishlarni ko'rsatadi. Ro'yxatda natija raqamlari yo'q — faqat nom yoki formula, rejim, shablon, sana va versiyalar soni.",
        ru: '«Сохранённые расчёты» в левом меню показывают сохранённые работы всех режимов. В списке нет числовых результатов — только название или формула, режим, шаблон, дата и число версий.',
      },
    },
    {
      do: async h => { await h.hover('#sv-list [data-sv-act="open"]'); await h.wait(700); await h.hover('#sv-list [data-sv-versions]'); },
      say: {
        uz: "«Ochish» hisobni o'z ekraniga yuklaydi va joriy dvigatelda qayta hisoblaydi. «Versiyalar» tugmasi har bir saqlangan versiyani alohida ochish, eksport qilish yoki o'chirish imkonini beradi.",
        ru: '«Открыть» загружает расчёт на его экран и пересчитывает текущим движком. Кнопка «Версии» позволяет открыть, экспортировать или удалить каждую сохранённую версию отдельно.',
      },
    },
    {
      do: async h => { await h.click('#sv-list [data-more-menu="saved"] .more-btn'); await h.wait(500); },
      say: {
        uz: "«Ko'proq» menyusida nusxa olish, nomini o'zgartirish, JSON ga eksport va o'chirish bor. O'chirish tasdiq bilan bajariladi va o'chirilgan hisob tiklanmaydi.",
        ru: 'В меню «Ещё» — копирование, переименование, экспорт в JSON и удаление. Удаление выполняется с подтверждением, удалённый расчёт не восстанавливается.',
      },
    },
    {
      do: async h => { await h.page.keyboard.press('Escape'); await h.hover('#sv-search'); },
      say: {
        uz: "Muhim: sinov rejimida hisoblar faqat shu brauzerda saqlanadi. Muhim hisobni JSON faylga eksport qiling va kerak bo'lganda «Hisob faylini ochish» bilan qayta yuklang — dastur xeshni tekshiradi va natija bir xil chiqishini tasdiqlaydi.",
        ru: 'Важно: в тестовом режиме расчёты хранятся только в этом браузере. Важный расчёт экспортируйте в файл JSON и при необходимости загрузите обратно через «Открыть файл расчёта» — программа проверит хеш и подтвердит, что результат совпадает.',
      },
    },
    {
      do: async h => { await h.page.evaluate(() => window.UCTemplates.openCatalog()); await h.page.waitForSelector('[data-tpl-use]'); await h.wait(600); await h.hover('#tpl-catalog [data-tpl-card]'); },
      say: {
        uz: "Chap menyudagi «Shablonlar» — metodika shablonlari katalogi. Shablonda model, kirish kattaliklari va B tur manbalari ro'yxati tayyor turadi; laboratoriya faqat o'z kuzatuvlari va sertifikat qiymatlarini kiritadi.",
        ru: '«Шаблоны» в левом меню — каталог шаблонов методик. В шаблоне уже есть модель, входные величины и перечень источников типа B; лаборатория вводит только свои наблюдения и значения из сертификатов.',
      },
    },
    {
      do: async h => { await h.type('#tpl-search', h.lang === 'ru' ? 'плотн' : 'zichlik'); await h.wait(700); await h.hover('#tpl-filters'); },
      say: {
        uz: "Qidiruv maydoniga standart shifri, shablon identifikatori yoki nomini yozing, yoki filtrlardan foydalaning: soha, laboratoriya turi, holat va usul.",
        ru: 'В поле поиска введите шифр стандарта, идентификатор или название шаблона либо используйте фильтры: область, тип лаборатории, статус и метод.',
      },
    },
    {
      do: async h => { await h.hover('#tpl-catalog [data-tpl-card]'); await h.wait(500); await h.hover('#tpl-catalog [data-tpl-vchip], #tpl-catalog [data-tpl-card]'); },
      say: {
        uz: "Kartochkada formula, standartlar va holat ko'rinadi: qoralama, tekshirilgan yoki tasdiqlangan. Ko'pchilik shablon hozir qoralama holatida va ularda raqamli qiymatlar yo'q — ularni laboratoriya o'z sertifikatlari va metodikasidan kiritadi.",
        ru: 'В карточке видны формула, стандарты и статус: черновик, проверен или утверждён. Большинство шаблонов сейчас в статусе черновика и без числовых значений — их лаборатория вводит из своих сертификатов и методики.',
      },
    },
    {
      do: async h => { await h.hover('#tpl-catalog [data-tpl-use]'); },
      say: {
        uz: "«Hisoblash» shablonni hisobga yuklaydi — keyingi qadamlar biz ko'rgan tartibda davom etadi. Shablonni ishlatishdan oldin u sizning metodikangizga mos ekanini tekshiring.",
        ru: '«Рассчитать» загружает шаблон в расчёт — дальше шаги идут в уже знакомом порядке. Перед использованием шаблона проверьте, что он соответствует вашей методике.',
      },
    },
    {
      card: 'end',
      say: {
        uz: "Oxirgi darsda fikr bildirish oynasini va tez-tez uchraydigan xatolarni ko'rib chiqamiz.",
        ru: 'В последнем уроке разберём окно обратной связи и частые ошибки.',
      },
    },
  ],
  end: {
    uz: { kicker: 'Keyingi dars', title: '7-dars. Fikr bildirish va maslahatlar', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
    ru: { kicker: 'Следующий урок', title: 'Урок 7. Обратная связь и советы', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
  },
};
