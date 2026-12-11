/* 5-dars — saqlash va hisobot (metodichka §6.5, §7). Rekvizitlar — namunaviy matn, shaxs ismi yo'q. */
import { uncover, prepTypeB, resume, SAVE_TITLE, REQ } from './common.mjs';

const title = {
  uz: { kicker: '5-dars', title: 'Saqlash va hisobot', sub: "«Saqlash…», hisobot shakllari, rekvizitlar, chop etish" },
  ru: { kicker: 'Урок 5', title: 'Сохранение и отчёт', sub: '«Сохранить…», формы отчёта, реквизиты, печать' },
};

export default {
  id: '05-hisobot',
  title,
  prep: prepTypeB,
  steps: [
    {
      card: 'title',
      do: h => resume(h, 'results'),
      say: {
        uz: "Beshinchi dars. Natija tayyor. Endi hisobni saqlaymiz, hisobot shaklini tanlaymiz, rekvizitlarni to'ldiramiz va hisobotni chop etamiz.",
        ru: 'Урок пятый. Результат готов. Теперь сохраним расчёт, выберем форму отчёта, заполним реквизиты и выведем отчёт на печать.',
      },
    },
    {
      do: async h => { await uncover(h);
        await h.click('#btn-results-more'); await h.wait(300); await h.click('[data-saved-act="save"]');
        await h.page.waitForSelector('#saved-dialog:not([hidden]) #saved-dialog-input');
        await h.type('#saved-dialog-input', SAVE_TITLE[h.lang]);
      },
      say: {
        uz: "«Ko'proq» menyusidan «Saqlash» ni tanlaymiz va hisobga tushunarli nom beramiz. Nomga shaxsiy ma'lumot — familiya, telefon — yozmang.",
        ru: 'В меню «Ещё» выбираем «Сохранить» и даём расчёту понятное название. Не пишите в названии личные данные — фамилию, телефон.',
      },
    },
    {
      do: async h => { await h.click('#saved-dialog-ok'); await h.wait(600); },
      say: {
        uz: "«Saqlash» ni bosamiz. «Hisoblash» tugmasining o'zi hech narsani saqlamaydi — saqlash doim siz bosganda bo'ladi. Hisobni o'zgartirib yana saqlasangiz, yangi versiya yaratiladi, avvalgisi o'zgarmaydi.",
        ru: 'Нажимаем «Сохранить». Кнопка «Рассчитать» сама ничего не сохраняет — сохранение происходит только по вашему нажатию. Если изменить расчёт и сохранить снова, создаётся новая версия, а прежняя не меняется.',
      },
    },
    {
      do: async h => { await h.click('[data-flow-next="report"]'); await h.page.waitForSelector('#tab-report.active'); await h.wait(900); await h.hover('#report-preview'); },
      say: {
        uz: "«Hisobot» qadamiga o'tamiz. Hisobot A4 qog'ozdagi ko'rinishda ochiladi — chop etiladigan hujjat aynan shunday chiqadi.",
        ru: 'Переходим к шагу «Отчёт». Отчёт открывается в виде листа A4 — именно так выглядит печатный документ.',
      },
    },
    {
      do: async h => { await h.hover('.report-form-seg'); },
      say: {
        uz: "Yuqorida hisobot shakli: kalibrlash sertifikati ilovasi, sinov protokoli bo'limi, noaniqlik byudjeti asosnomasi va muvofiqlik bayonoti. Muvofiqlik bayonoti faqat qaror qoidasi va chegaralar berilganda chiqadi.",
        ru: 'Вверху — форма отчёта: приложение к сертификату калибровки, раздел протокола испытаний, обоснование бюджета неопределённости и заключение о соответствии. Заключение о соответствии выдаётся только при заданном правиле принятия решения и границах.',
      },
    },
    {
      do: async h => {
        await h.click('[data-report-requisites-open]'); await h.wait(500);
        const r = REQ[h.lang];
        await h.type('[data-req-field="labName"]', r.labName);
        for (const [k, v] of Object.entries(r)) { if (k === 'labName') continue; const f = h.page.locator(`[data-req-field="${k}"]`); if (await f.count()) await f.fill(v); }
        await h.hover('[data-req-field="authorizedBy"]');
      },
      say: {
        uz: "Hisobot tepasidagi yozuv nechta majburiy rekvizit to'ldirilmaganini ko'rsatadi — Iso Iek o'n yetti nol yigirma beshning 7.8.2.1-bandi. «Rekvizitlarni to'ldirish» ni bosamiz: laboratoriya nomi va manzili, hujjat raqami, sanalar, buyurtmachi, obyekt, usul, sharoit, kuzatuvchanlik va tasdiqlovchining lavozimi.",
        ru: 'Строка над отчётом показывает, сколько обязательных реквизитов не заполнено, — пункт 7.8.2.1 ISO/IEC 17025. Нажимаем «Заполнить реквизиты»: название и адрес лаборатории, номер документа, даты, заказчик, объект, методика, условия, прослеживаемость и должность утверждающего.',
      },
      sub: {
        uz: "Hisobot tepasidagi yozuv nechta majburiy rekvizit to'ldirilmaganini ko'rsatadi (ISO/IEC 17025:2017 §7.8.2.1). «Rekvizitlarni to'ldirish»: laboratoriya nomi va manzili, hujjat raqami, sanalar, buyurtmachi, obyekt, usul, sharoit, kuzatuvchanlik, tasdiqlovchining lavozimi.",
        ru: 'Строка над отчётом показывает, сколько обязательных реквизитов не заполнено (ISO/IEC 17025:2017 §7.8.2.1). «Заполнить реквизиты»: название и адрес лаборатории, номер документа, даты, заказчик, объект, методика, условия, прослеживаемость, должность утверждающего.',
      },
    },
    {
      do: async h => { await h.click('[data-req-save]'); await h.wait(800); await h.page.evaluate(() => window.scrollTo(0, 0)); await h.hover('#report-preview'); },
      say: {
        uz: "«Saqlash» ni bosamiz — hisobot shapkasi va jadvali to'ladi. Laboratoriya nomi va manzili brauzerda eslab qolinadi, hujjat maydonlari esa faqat joriy seansda saqlanadi. Rekvizitlar serverga yuborilmaydi.",
        ru: 'Нажимаем «Сохранить» — шапка и таблица отчёта заполняются. Название и адрес лаборатории запоминаются в браузере, а поля документа хранятся только в текущем сеансе. Реквизиты на сервер не отправляются.',
      },
    },
    {
      do: async h => { await h.hover('#report-preview .report-draft-banner, #report-preview'); },
      say: {
        uz: "QORALAMA belgisi rekvizit to'liq bo'lmaganda yoki talab qilingan Monte-Karlo tekshiruvi bajarilmaganda chiqadi — misolimizda ikkinchi sabab. «RASMIY EMAS» belgisi qabul qilinmagan xato darajasidagi topilma bo'lsa chiqadi. Topilmalarni yashiradigan sozlama yo'q.",
        ru: 'Отметка «ЧЕРНОВИК» появляется, если реквизиты неполные или не выполнена требуемая проверка Монте-Карло, — в нашем примере вторая причина. Отметка «НЕОФИЦИАЛЬНО» — если есть непринятое замечание уровня «ошибка». Настройки, скрывающей замечания, нет.',
      },
    },
    {
      do: async h => { await h.page.locator('#report-preview').evaluate(e => e.scrollIntoView({ block: 'end' })).catch(() => {}); await h.wait(400); await h.hover('#report-preview tfoot, #report-preview'); },
      say: {
        uz: "Har bir hisobot pastida dastur va dvigatel versiyasi, hisob identifikatori va sanasi, hisob ma'lumotlarining SHA-256 xeshi va QR kod chiqadi. Xesh bo'yicha hisobot qaysi ma'lumotlardan olinganini keyin tekshirish mumkin.",
        ru: 'Внизу каждого отчёта — версия программы и движка, идентификатор и дата расчёта, хеш SHA-256 данных расчёта и QR-код. По хешу можно позже проверить, из каких данных получен отчёт.',
      },
    },
    {
      do: async h => { await h.page.evaluate(() => window.scrollTo(0, 0)); await h.hover('[data-report-print="print"]'); await h.wait(600); await h.hover('[data-report-print="pdf"]'); },
      say: {
        uz: "Chop etish uchun «Chop etish» tugmasi yoki Ctrl+P. PDF fayl kerak bo'lsa, «PDF» ni bosing va chop etish oynasida «PDF sifatida saqlash» ni tanlang.",
        ru: 'Для печати — кнопка «Печать» или Ctrl+P. Если нужен PDF-файл, нажмите «PDF» и в окне печати выберите «Сохранить как PDF».',
      },
    },
    {
      card: 'end',
      say: {
        uz: "Keyingi darsda saqlangan hisoblar va tayyor shablonlar bilan ishlashni ko'ramiz.",
        ru: 'В следующем уроке посмотрим, как работать с сохранёнными расчётами и готовыми шаблонами.',
      },
    },
  ],
  end: {
    uz: { kicker: 'Keyingi dars', title: '6-dars. Saqlangan hisoblar va shablonlar', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
    ru: { kicker: 'Следующий урок', title: 'Урок 6. Сохранённые расчёты и шаблоны', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
  },
};
