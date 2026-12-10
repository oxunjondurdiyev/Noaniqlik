/* 7-dars — fikr bildirish va tez-tez uchraydigan xatolar (metodichka §9–10). Fikr matni — namunaviy. */
import { uncover, prepModel, resume } from './common.mjs';

const title = {
  uz: { kicker: '7-dars', title: 'Fikr bildirish va maslahatlar', sub: "Xato yoki taklif yuborish, tez-tez uchraydigan xatolar" },
  ru: { kicker: 'Урок 7', title: 'Обратная связь и советы', sub: 'Отправка ошибки или предложения, частые ошибки' },
};
const FB = {
  uz: ["Natija ekranida tugma ko'rinmayapti", "1. Natija qadamini oching. 2. ... Kutilgan: ... Haqiqatda: ..."],
  ru: ['На экране результата не видна кнопка', '1. Откройте шаг «Результат». 2. ... Ожидалось: ... Фактически: ...'],
};
const tip = (lang, n, t) => ({ kicker: (lang === 'ru' ? 'Совет ' : 'Maslahat ') + n, title: t[lang][0], sub: t[lang][1] });
const TIPS = [
  { uz: ['Formula ostida qizil xabar', "Ko'paytirishni * bilan yozing, qavslarni yoping. O'lchamlik mos bo'lishi shart."], ru: ['Красное сообщение под формулой', 'Пишите умножение через *, закрывайте скобки. Размерности должны совпадать.'] },
  { uz: ['Natija juda katta yoki kichik', "Manba boshqa birlikda (mg yoki g). «Ko'paytuvchi» maydonidan foydalaning."], ru: ['Результат слишком велик или мал', 'Источник в другой единице (mg или g). Используйте поле «Множитель».'] },
  { uz: ['Ikki marta hisoblamang', "A tur takrorlanuvchanlikni B tur manbasi qilib qo'shmang. MPE byudjetga kirmaydi."], ru: ['Не учитывайте дважды', 'Не добавляйте повторяемость типа A как источник типа B. MPE не входит в бюджет.'] },
  { uz: ['Muvofiqlik bayonoti chiqmayapti', "Model turi, chegara va qaror qoidasini sozlamalarda bering."], ru: ['Нет заключения о соответствии', 'Задайте в настройках тип модели, границу и правило принятия решения.'] },
];

export default {
  id: '07-fikr',
  title,
  prep: prepModel,
  steps: [
    {
      card: 'title',
      do: h => resume(h, 'model'),
      say: {
        uz: "Yettinchi, yakuniy dars. Sinov davrida sizning fikringiz platformani yaxshilash uchun juda muhim. Fikr bildirish oynasini va tez-tez uchraydigan xatolarni ko'rib chiqamiz.",
        ru: 'Урок седьмой, заключительный. В тестовый период ваше мнение очень важно для улучшения платформы. Разберём окно обратной связи и частые ошибки.',
      },
    },
    {
      do: async h => { await uncover(h); await h.click('#btn-feedback'); await h.page.waitForSelector('#feedback[open]'); await h.wait(400); },
      say: {
        uz: "Oynani uch yo'l bilan ochish mumkin: yuqori paneldagi TEST belgisi, sinov versiyasi yozuvidagi havola yoki profil menyusi.",
        ru: 'Окно можно открыть тремя способами: отметкой TEST на верхней панели, ссылкой в надписи о тестовой версии или через меню профиля.',
      },
    },
    {
      do: async h => { await h.hover('#feedback .fb-kinds'); await h.type('#fb-title', FB[h.lang][0]); },
      say: {
        uz: "Turini tanlang — xato yoki taklif — va bir jumlali qisqa sarlavha yozing.",
        ru: 'Выберите тип — ошибка или предложение — и напишите краткий заголовок в одно предложение.',
      },
    },
    {
      do: async h => { await h.type('#fb-text', FB[h.lang][1]); },
      say: {
        uz: "Matnda xatoni takrorlash qadamlarini, nima kutilganini va aslida nima bo'lganini yozing.",
        ru: 'В тексте опишите шаги для воспроизведения ошибки, что ожидалось и что получилось на самом деле.',
      },
    },
    {
      do: async h => { await h.hover('#fb-include-info'); await h.wait(500); await h.hover('#fb-info-preview'); },
      say: {
        uz: "«Texnik ma'lumotni qo'shish» belgisini qoldiring: dastur versiyasi, brauzer, til va ekran o'lchami. Pastda aynan nima yuborilishi ko'rinadi.",
        ru: 'Оставьте отметку «Добавить техническую информацию»: версия программы, браузер, язык и размер экрана. Ниже видно, что именно будет отправлено.',
      },
    },
    {
      do: async h => { await h.hover('#fb-github'); await h.wait(500); await h.hover('#fb-email'); await h.wait(500); await h.hover('#fb-copy'); },
      say: {
        uz: "Yuborish usulini tanlang: GitHub, elektron pochta yoki matnni nusxalab Telegram orqali. Maxfiylik: o'lchash yoki mijoz ma'lumotlari, familiya, telefon, STIR yozmang — dastur shaxsiy ma'lumotga o'xshash matnda yuborish tugmalarini o'chiradi.",
        ru: 'Выберите способ отправки: GitHub, электронная почта или копирование текста для Telegram. Конфиденциальность: не пишите данные измерений и заказчиков, фамилии, телефон, ИНН — при тексте, похожем на личные данные, кнопки отправки отключаются.',
      },
    },
    {
      do: async h => { await h.click('#fb-close'); await h.card(tip(h.lang, 1, TIPS[0])); },
      say: {
        uz: "Endi bir nechta maslahat. Formula ostida qizil xabar chiqsa — belgi xato yozilgan yoki qavs yopilmagan. Ko'paytirishni doim yulduzcha bilan yozing. O'lchamlik mos bo'lishi shart: dastur birliklarni o'zi almashtirmaydi.",
        ru: 'Теперь несколько советов. Если под формулой красное сообщение — символ записан неверно или не закрыта скобка. Умножение всегда пишите звёздочкой. Размерности должны совпадать: программа не переводит единицы сама.',
      },
    },
    {
      do: async h => { await h.card(tip(h.lang, 2, TIPS[1])); },
      say: {
        uz: "Natija juda katta yoki juda kichik chiqsa, ko'pincha manba boshqa birlikda kiritilgan — masalan, gramm o'rniga milligramm. «Ko'paytuvchi» maydonidan foydalaning yoki qiymatni parametr birligida kiriting.",
        ru: 'Если результат слишком велик или мал, чаще всего источник введён в другой единице — например, миллиграммы вместо граммов. Используйте поле «Множитель» или вводите значение в единице параметра.',
      },
    },
    {
      do: async h => { await h.card(tip(h.lang, 3, TIPS[2])); },
      say: {
        uz: "Takrorlanuvchanlikni ikki marta hisoblamang: jadvalda kuzatuvlar bo'lsa, uni yana B tur manbasi qilib qo'shmang. Kalibrlanayotgan asbobning MPE si ham byudjetga kirmaydi.",
        ru: 'Не учитывайте повторяемость дважды: если в таблице есть наблюдения, не добавляйте её ещё раз как источник типа B. MPE калибруемого прибора тоже не входит в бюджет.',
      },
    },
    {
      do: async h => { await h.card(tip(h.lang, 4, TIPS[3])); },
      say: {
        uz: "Muvofiqlik bayonoti chiqmasa — model turi, chegara va qaror qoidasi tanlanmagan. Hisobotni topshirishdan oldin tekshiring: rekvizitlar to'liq, topilmalar o'qilgan, hisob saqlangan va JSON faylga eksport qilingan.",
        ru: 'Если нет заключения о соответствии — не выбраны тип модели, граница и правило принятия решения. Перед выдачей отчёта проверьте: реквизиты полны, замечания прочитаны, расчёт сохранён и экспортирован в файл JSON.',
      },
    },
    {
      card: 'end',
      say: {
        uz: "Seriya shu bilan tugadi. Batafsil ma'lumot — metodik qo'llanmada. Savol va takliflaringizni fikr bildirish oynasi orqali yuboring. E'tiboringiz uchun rahmat!",
        ru: 'На этом серия завершена. Подробности — в методическом пособии. Вопросы и предложения присылайте через окно обратной связи. Спасибо за внимание!',
      },
    },
  ],
  end: {
    uz: { kicker: 'Seriya yakuni', title: "Rahmat! Savol va takliflar — «Fikr bildirish» orqali", sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
    ru: { kicker: 'Конец серии', title: 'Спасибо! Вопросы и предложения — через «Обратную связь»', sub: 'oxunjondurdiyev.github.io/Noaniqlik' },
  },
};
