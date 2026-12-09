/* ═══════════════════════════════════════════════════════════════
   I18N.JS — Internationalization: Uzbek, Russian, English
═══════════════════════════════════════════════════════════════ */

const TRANSLATIONS = {

  /* ═══════════════  ENGLISH  ═══════════════════════════════ */
  en: {
    /* Generic GUM model */
    model_title: "Measurement model",
    model_formula: "Formula  y = f(x₁…xₙ)",
    model_ph: "e.g.  ρ = m / V",
    model_unit: "Result unit",
    model_paired: "Measurements are paired (each row taken together) — correlation is computed from the data",
    model_single: "Direct measurement: leave empty (y = x) or enter a formula.",
    err_need_formula: "Enter the model formula: with several parameters the result must be defined as y = f(…).",
    err_bad_formula: "Formula error",
    err_need_data: "No measurement data for parameter",
    err_formula_eval: "The formula cannot be evaluated with the entered values.",
    derived_apply: "Click to use as the model formula",
    dist_resol: "Resolution / scale division d  (d / 2√3)",
    label_param: "Parameter",
    label_k_cert: "Coverage factor k (certificate)",
    label_a_normal: "Expanded uncertainty U (certificate)",
    label_a_resol: "Resolution d",
    label_mult: "Multiplier",
    label_mult_hint: "Converts the component into the units of its parameter (default 1). The model sensitivity coefficient ∂y/∂x is applied automatically.",
    corr_title: "Correlation and coverage probability",
    corr_pair: "Pair",
    corr_ra: "r (paired data, Type A)",
    corr_covb: "Type B covariance u_B(xᵢ,xⱼ)",
    corr_off: "not paired",
    corr_hint: "Enter a Type B covariance only when both quantities depend on a common standard, instrument or correction (GUM 5.2.4, F.1.2.3). Otherwise leave 0.",
    label_P: "Coverage probability P",
    res_statement: "Measurement result",
    res_y: "Estimate",
    res_k: "Coverage factor k",
    res_U: "Expanded uncertainty U",
    sec_inputs: "Input quantities and sensitivity coefficients",
    col_quantity: "Quantity",
    col_share: "Share, %",
    budget_repeat: "repeatability",
    budget_corr: "Correlation",
    budget_total: "TOTAL: combined standard uncertainty u_c",
    sec_corr: "Correlation between input quantities",
    corr_effect: "Effect of correlation",
    sec_verify: "Verification — GUM H.2, approach 2 (yᵢ per row)",
    ver_direct: "Direct",
    ver_formula: "From propagation formula",
    /* App shell */
    app_name:          'UncertaintyCalc',

    /* Home page — hero */
    home_hero_title:   'Professional Measurement Uncertainty Calculator',
    home_hero_sub:     'Developed on the basis of the requirements of ISO/IEC\u00a017025:2017 and JCGM\u00a0100:2008 (GUM).',
    home_hero_cta:     'Open Calculator',
    home_hero_github:  '',
    home_formula_label:'Core formula (GUM\u00a05.1):',

    /* Home page — how it works */
    home_how_heading:  'Three Steps to Your Result',
    home_s1_title:     'Model or template',
    home_s1_desc:      'Write the measurement model as a formula or open a ready template from the catalogue. The program suggests a suitable method.',
    home_s2_title:     'Data and Type B',
    home_s2_desc:      'Enter the observations in the table: the Type A evaluation runs automatically. Add the Type B sources with their distribution and unit.',
    home_s3_title:     'Result and report',
    home_s3_desc:      'Review the result, the uncertainty budget and the findings, then choose a report form and print it.',

    /* Home page — standards */
    home_std_heading:  'Built on Authoritative Standards',
    home_std_gum:      'Guide to the Expression of Uncertainty in Measurement',
    home_std_iso:      'General Requirements for Testing and Calibration Laboratories',
    home_std_eu:       'Quantifying Uncertainty in Analytical Measurement',

    /* Home page — about */
    home_about_heading:'About the Developer',
    home_about_name:   'Oxunjon Durdiyev',
    home_about_role:   'Metrologist & Software Developer · Uzbekistan',
    home_about_desc:   'This tool was created to make rigorous measurement uncertainty analysis accessible to every laboratory — from research institutes to small calibration workshops. Built with a deep respect for the GUM methodology and the practitioners who use it every day.',
    home_about_open:   'Proprietary licence · All rights reserved',

    /* Home page — collaboration */
    home_collab_heading:'Contact Us',
    home_collab_desc:  'Do you have questions, suggestions or need support? Feel free to reach out to us directly.',
    home_collab_btn:   'Tel: +998 94 125 15 01',
    home_collab_contact:'Telegram: @oxunjon_durdiyev',

    /* Home page — stats strip */
    home_stat_formulas:'GUM Formulas',
    home_stat_presets: 'Lab Presets',
    home_stat_langs:   'Languages',
    home_stat_dist:    'Distributions',

    /* Home page — footer */
    home_footer_by:    'Developed by Oxunjon Durdiyev',
    home_footer_std:   'ISO/IEC\u00a017025:2017 · GUM:2008',
    home_footer_open:  'All rights reserved',

    /* Welcome screen */
    welcome_title:     'Set Up Your Calculation',
    welcome_subtitle:  'Based on the requirements of ISO/IEC\u00a017025:2017 · JCGM\u00a0100:2008 (GUM)',
    label_n:           'Number of measurements (n)',
    label_p:           'Number of parameters (p)',
    label_preset:      'Load a preset',
    opt_none:          '— None —',
    btn_start:         'Start Calculation \u2192',
    btn_back_home:     '\u2190 Back',

    /* Main app */
    btn_new:           'New Session',
    btn_report:        'Report',
    btn_apply:         'Apply',
    btn_add_param:     'Add Parameter',
    btn_sample:        'Fill Sample Data',
    btn_clear:         'Clear All',
    btn_calc_a:        'Calculate Type A Uncertainty \u2192',
    btn_calc_combined: 'Calculate Combined Uncertainty \u2192',
    btn_add_component: 'Add Component',

    sidebar_session:   'Session',
    sidebar_params:    'Parameters',
    sidebar_derived:   'Derived Quantities',
    sidebar_presets:   'Presets',
    derived_hint:      'Auto-detected from parameters',

    tab_data:          'Data Entry',
    tab_typeb:         'Type B',
    tab_results:       'Results',

    data_title:        'Measurement Data',
    data_sub:          'Enter observed values for each measurement',
    typeb_title:       'Type B Uncertainty',
    typeb_sub:         'Add components from certificates, specifications or experience',
    results_title:     'Uncertainty Budget',
    results_sub:       'Combined and expanded uncertainty per ISO/IEC\u00a017025:2017',
    results_empty:     'Complete Type A and Type B calculations first',

    col_i:             '#',
    col_value:         'Value',
    col_dev:           'Deviation (x\u1d62 \u2212 x\u0305)',
    col_dev2:          'Deviation\u00b2',
    foot_mean:         'Mean (x\u0305)',
    foot_variance:     'Variance (s\u00b2)',
    foot_std:          'Std Dev (s)',
    foot_ua:           'u\u2090 (std of mean)',

    label_component:   'Component name',
    label_half_width:  'Half-width (a)',
    label_distribution:'Distribution',
    label_divisor:     'Divisor',
    label_std_unc:     'Standard uncertainty u_B',
    label_sensitivity: 'Sensitivity coefficient (c\u1d62)',
    label_contribution:'Contribution (c\u1d62\u00b7u_B\u1d62)',
    label_unit:        'Unit',

    dist_rect:         'Rectangular (uniform)',
    dist_normal:       'Normal (Gaussian)',
    dist_triang:       'Triangular',
    dist_ushape:       'U-shape (arcsine)',

    kpi_mean:          'Mean Value',
    kpi_ua:            'Type A  u\u2090',
    kpi_ub:            'Type B  u_B',
    kpi_uc:            'Combined  u\u1d04',
    kpi_u95:           'Expanded U (k=2)',
    kpi_u99:           'Expanded U (k=3)',

    budget_source:     'Source',
    budget_type:       'Type',
    budget_dist:       'Distribution',
    budget_ui:         'u\u1d62',
    budget_ci:         'c\u1d62',
    budget_ciui:       'c\u1d62\u00b7u\u1d62',
    budget_ciui2:      '(c\u1d62\u00b7u\u1d62)\u00b2',

    report_title:      'Measurement Uncertainty Report',
    report_standard:   'ISO/IEC\u00a017025:2017 | GUM:2008',
    report_date:       'Date',
    report_operator:   'Operator',
    report_lab:        'Laboratory',
    section_typeA:     'Type A Uncertainty Analysis',
    section_typeB:     'Type B Uncertainty Budget',
    section_combined:  'Combined Uncertainty',
    section_expanded:  'Expanded Uncertainty',

    toast_calc_done:   'Calculation complete!',
    toast_typea_done:  "Type A evaluated — now add Type B sources.",
    toast_sample_done: "Sample data filled in.",
    toast_need_data:   'Please enter measurement data first.',
    toast_need_typeb:  'Add at least one Type B component.',

    /* Preset select options */
    opt_load_preset:        '\u2014 Load Preset \u2014',
    preset_group_mass_vol:  'Mass & Volume',
    preset_group_elec:      'Electrical',
    preset_group_dim:       'Dimensional',
    preset_mass:            'Mass measurement',
    preset_volume:          'Volume measurement',
    preset_density:         'Density  \u03c1 = m/V',
    preset_voltage:         'DC Voltage',
    preset_resistance:      'Resistance',
    preset_power:           'Electrical Power  P = U\u00b7I',
    preset_length:          'Length',
    preset_area:            'Area  A = L\u00d7W',
    preset_temperature:     'Temperature',
    p25_ph_eg: "e.g. {v}",
  },

  /* ═══════════════  RUSSIAN  ═══════════════════════════════ */
  ru: {
    /* Generic GUM model */
    model_title: "Модель измерения",
    model_formula: "Формула  y = f(x₁…xₙ)",
    model_ph: "напр.  ρ = m / V",
    model_unit: "Единица результата",
    model_paired: "Измерения парные (каждая строка получена совместно) — корреляция вычисляется по данным",
    model_single: "Прямое измерение: оставьте пустым (y = x) или введите формулу.",
    err_need_formula: "Введите формулу модели: при нескольких параметрах результат задаётся как y = f(…).",
    err_bad_formula: "Ошибка в формуле",
    err_need_data: "Нет данных измерений для параметра",
    err_formula_eval: "Формулу невозможно вычислить при введённых значениях.",
    derived_apply: "Нажмите, чтобы использовать как формулу модели",
    dist_resol: "Дискретность / цена деления d  (d / 2√3)",
    label_param: "Параметр",
    label_k_cert: "Коэффициент охвата k (сертификат)",
    label_a_normal: "Расширенная неопределённость U (сертификат)",
    label_a_resol: "Дискретность d",
    label_mult: "Множитель",
    label_mult_hint: "Переводит компонент в единицы своего параметра (по умолчанию 1). Коэффициент чувствительности модели ∂y/∂x применяется автоматически.",
    corr_title: "Корреляция и вероятность охвата",
    corr_pair: "Пара",
    corr_ra: "r (парные данные, тип A)",
    corr_covb: "Ковариация типа B u_B(xᵢ,xⱼ)",
    corr_off: "не парные",
    corr_hint: "Ковариацию типа B вводите только если обе величины зависят от общего эталона, прибора или поправки (GUM 5.2.4, F.1.2.3). Иначе оставьте 0.",
    label_P: "Вероятность охвата P",
    res_statement: "Результат измерения",
    res_y: "Оценка",
    res_k: "Коэффициент охвата k",
    res_U: "Расширенная неопределённость U",
    sec_inputs: "Входные величины и коэффициенты чувствительности",
    col_quantity: "Величина",
    col_share: "Доля, %",
    budget_repeat: "повторяемость",
    budget_corr: "Корреляция",
    budget_total: "ИТОГО: суммарная стандартная неопределённость u_c",
    sec_corr: "Корреляция входных величин",
    corr_effect: "Влияние корреляции",
    sec_verify: "Проверка — GUM H.2, подход 2 (yᵢ по строкам)",
    ver_direct: "Напрямую",
    ver_formula: "По формуле распространения",
    app_name:          'UncertaintyCalc',

    home_hero_title:   'Профессиональный калькулятор неопределённости измерений',
    home_hero_sub:     'Разработано на основе требований ISO/IEC\u00a017025:2017 и JCGM\u00a0100:2008 (GUM).',
    home_hero_cta:     'Открыть калькулятор',
    home_hero_github:  '',
    home_formula_label:'Основная формула (GUM\u00a05.1):',


    home_how_heading:  'Три шага к результату',
    home_s1_title:     'Модель или шаблон',
    home_s1_desc:      'Запишите модель измерения формулой или откройте готовый шаблон из каталога. Подходящий метод программа порекомендует сама.',
    home_s2_title:     'Данные и тип B',
    home_s2_desc:      'Введите наблюдения в таблицу: оценивание по типу A выполняется автоматически. Добавьте источники типа B с распределением и единицей.',
    home_s3_title:     'Результат и отчёт',
    home_s3_desc:      'Посмотрите результат, бюджет неопределённости и замечания, затем выберите форму отчёта и распечатайте его.',

    home_std_heading:  'Основан на авторитетных стандартах',
    home_std_gum:      'Руководство по выражению неопределённости измерений',
    home_std_iso:      'Общие требования к компетентности испытательных и калибровочных лабораторий',
    home_std_eu:       'Количественная оценка неопределённости в аналитических измерениях',

    home_about_heading:'О разработчике',
    home_about_name:   'Охунжон Дурдиев',
    home_about_role:   'Метролог и разработчик ПО · Узбекистан',
    home_about_desc:   'Этот инструмент создан для того, чтобы сделать строгий анализ неопределённости измерений доступным каждой лаборатории — от научно-исследовательских институтов до небольших калибровочных мастерских.',
    home_about_open:   'Закрытая лицензия · Все права защищены',

    home_collab_heading:'Связаться с нами',
    home_collab_desc:  'Есть вопросы, предложения или нужна поддержка? Свяжитесь с нами напрямую.',
    home_collab_btn:   'Тел: +998 94 125 15 01',
    home_collab_contact:'Telegram: @oxunjon_durdiyev',

    home_stat_formulas:'Формулы GUM',
    home_stat_presets: 'Пресетов',
    home_stat_langs:   'Языка',
    home_stat_dist:    'Распределения',

    home_footer_by:    'Разработано Охунжоном Дурдиевым',
    home_footer_std:   'ISO/IEC\u00a017025:2017 · GUM:2008',
    home_footer_open:  'Все права защищены',

    welcome_title:     'Настройка расчёта',
    welcome_subtitle:  'На основе требований ISO/IEC\u00a017025:2017 · JCGM\u00a0100:2008 (GUM)',
    label_n:           'Число измерений (n)',
    label_p:           'Число параметров (p)',
    label_preset:      'Загрузить пресет',
    opt_none:          '\u2014 Нет \u2014',
    btn_start:         'Начать расчёт \u2192',
    btn_back_home:     '\u2190 Назад',

    btn_new:           'Новая сессия',
    btn_report:        'Отчёт',
    btn_apply:         'Применить',
    btn_add_param:     'Добавить параметр',
    btn_sample:        'Заполнить образец',
    btn_clear:         'Очистить всё',
    btn_calc_a:        'Рассчитать неопред. типа A \u2192',
    btn_calc_combined: 'Рассчитать суммарную неопред. \u2192',
    btn_add_component: 'Добавить компонент',

    sidebar_session:   'Сессия',
    sidebar_params:    'Параметры',
    sidebar_derived:   'Производные величины',
    sidebar_presets:   'Пресеты',
    derived_hint:      'Определяется автоматически',

    tab_data:          'Ввод данных',
    tab_typeb:         'Тип B',
    tab_results:       'Результаты',

    data_title:        'Данные измерений',
    data_sub:          'Введите наблюдённые значения для каждого измерения',
    typeb_title:       'Неопределённость типа B',
    typeb_sub:         'Добавьте компоненты из сертификатов, спецификаций или опыта',
    results_title:     'Бюджет неопределённости',
    results_sub:       'Суммарная и расширенная неопред. по ISO/IEC\u00a017025:2017',
    results_empty:     'Сначала выполните расчёты типа A и типа B',

    col_i:             '№',
    col_value:         'Значение',
    col_dev:           'Отклонение (x\u1d62 \u2212 x\u0305)',
    col_dev2:          'Откл.\u00b2',
    foot_mean:         'Среднее (x\u0305)',
    foot_variance:     'Дисперсия (s\u00b2)',
    foot_std:          'СКО (s)',
    foot_ua:           'u\u2090 (СКО среднего)',

    label_component:   'Название компонента',
    label_half_width:  'Полуширина (a)',
    label_distribution:'Распределение',
    label_divisor:     'Делитель',
    label_std_unc:     'Станд. неопред. u_B',
    label_sensitivity: 'Коэф. чувствительности (c\u1d62)',
    label_contribution:'Вклад (c\u1d62\u00b7u_B\u1d62)',
    label_unit:        'Единица',

    dist_rect:         'Прямоугольное (равномерное)',
    dist_normal:       'Нормальное (Гауссово)',
    dist_triang:       'Треугольное',
    dist_ushape:       'U-образное (арксинусное)',

    kpi_mean:          'Среднее значение',
    kpi_ua:            'Тип A  u\u2090',
    kpi_ub:            'Тип B  u_B',
    kpi_uc:            'Суммарная  u\u1d04',
    kpi_u95:           'Расширенная U (k=2)',
    kpi_u99:           'Расширенная U (k=3)',

    budget_source:     'Источник',
    budget_type:       'Тип',
    budget_dist:       'Распределение',
    budget_ui:         'u\u1d62',
    budget_ci:         'c\u1d62',
    budget_ciui:       'c\u1d62\u00b7u\u1d62',
    budget_ciui2:      '(c\u1d62\u00b7u\u1d62)\u00b2',

    report_title:      'Отчёт о неопределённости измерений',
    report_standard:   'ISO/IEC\u00a017025:2017 | GUM:2008',
    report_date:       'Дата',
    report_operator:   'Оператор',
    report_lab:        'Лаборатория',
    section_typeA:     'Анализ неопределённости типа A',
    section_typeB:     'Бюджет неопределённости типа B',
    section_combined:  'Суммарная неопределённость',
    section_expanded:  'Расширенная неопределённость',

    toast_calc_done:   'Расчёт завершён!',
    toast_typea_done:  "Тип A рассчитан — теперь источники типа B.",
    toast_sample_done: "Примерные данные заполнены.",
    toast_need_data:   'Сначала введите данные измерений.',
    toast_need_typeb:  'Добавьте хотя бы один компонент типа B.',

    opt_load_preset:        '\u2014 Загрузить пресет \u2014',
    preset_group_mass_vol:  'Масса и объём',
    preset_group_elec:      'Электрические',
    preset_group_dim:       'Геометрические',
    preset_mass:            'Измерение массы',
    preset_volume:          'Измерение объёма',
    preset_density:         'Плотность  \u03c1 = m/V',
    preset_voltage:         'Напряжение постоянного тока',
    preset_resistance:      'Сопротивление',
    preset_power:           'Электрическая мощность  P = U\u00b7I',
    preset_length:          'Длина',
    preset_area:            'Площадь  A = L\u00d7W',
    preset_temperature:     'Температура',
    p25_ph_eg: "например: {v}",
  },

  /* ═══════════════  UZBEK  ══════════════════════════════════ */
  uz: {
    /* Generic GUM model */
    model_title: "O'lchash modeli",
    model_formula: "Formula  y = f(x₁…xₙ)",
    model_ph: "masalan:  ρ = m / V",
    model_unit: "Natija birligi",
    model_paired: "O'lchashlar juftlangan (har bir qator birga olingan) — korrelyatsiya ma'lumotlardan hisoblanadi",
    model_single: "To'g'ridan-to'g'ri o'lchash: bo'sh qoldiring (y = x) yoki formula kiriting.",
    err_need_formula: "Model formulasini kiriting: bir nechta parametr bo'lsa natija y = f(…) ko'rinishida berilishi kerak.",
    err_bad_formula: "Formulada xato",
    err_need_data: "Parametr uchun o'lchash ma'lumoti yo'q:",
    err_formula_eval: "Kiritilgan qiymatlar bilan formulani hisoblab bo'lmadi.",
    derived_apply: "Model formulasi sifatida ishlatish uchun bosing",
    dist_resol: "Diskretlik / bo'linma qiymati d  (d / 2√3)",
    label_param: "Parametr",
    label_k_cert: "Qamrov koeffitsiyenti k (sertifikat)",
    label_a_normal: "Kengaytirilgan noaniqlik U (sertifikat)",
    label_a_resol: "Diskretlik d",
    label_mult: "Ko'paytuvchi",
    label_mult_hint: "Tashkil etuvchini o'z parametri birligiga o'tkazadi (odatda 1). Modelning sezgirlik koeffitsiyenti ∂y/∂x avtomatik qo'llanadi.",
    corr_title: "Korrelyatsiya va qamrov ehtimoli",
    corr_pair: "Juftlik",
    corr_ra: "r (juftlangan ma'lumot, A tur)",
    corr_covb: "B tur kovariatsiyasi u_B(xᵢ,xⱼ)",
    corr_off: "juftlanmagan",
    corr_hint: "B tur kovariatsiyasini faqat ikkala kattalik umumiy etalon, asbob yoki tuzatmaga bog'liq bo'lsa kiriting (GUM 5.2.4, F.1.2.3). Aks holda 0 qoldiring.",
    label_P: "Qamrov ehtimoli P",
    res_statement: "O'lchash natijasi",
    res_y: "Baho",
    res_k: "Qamrov koeffitsiyenti k",
    res_U: "Kengaytirilgan noaniqlik U",
    sec_inputs: "Kirish kattaliklari va sezgirlik koeffitsiyentlari",
    col_quantity: "Kattalik",
    col_share: "Ulush, %",
    budget_repeat: "takrorlanuvchanlik",
    budget_corr: "Korrelyatsiya",
    budget_total: "JAMI: yig'indi standart noaniqlik u_c",
    sec_corr: "Kirish kattaliklari korrelyatsiyasi",
    corr_effect: "Korrelyatsiyaning ta'siri",
    sec_verify: "Tekshiruv — GUM H.2, 2-yondashuv (har bir qator uchun yᵢ)",
    ver_direct: "To'g'ridan-to'g'ri",
    ver_formula: "Tarqalish formulasi orqali",
    app_name:          'UncertaintyCalc',

    home_hero_title:   'Professional o\'lchov noaniqligini hisoblash',
    home_hero_sub:     'ISO/IEC\u00a017025:2017 va JCGM\u00a0100:2008 (GUM) talablari asosida ishlab chiqilgan.',
    home_hero_cta:     'Kalkulyatorni ochish',
    home_hero_github:  '',
    home_formula_label:'Asosiy formula (GUM\u00a05.1):',


    home_how_heading:  'Natijaga uch qadam',
    home_s1_title:     'Model yoki shablon',
    home_s1_desc:      'O\'lchash modelini formula bilan yozing yoki katalogdan tayyor shablonni oching. Mos usulni dastur tavsiya qiladi.',
    home_s2_title:     'Ma\'lumotlar va B tur',
    home_s2_desc:      'Kuzatuvlarni jadvalga kiriting: A tur bo\'yicha baholash avtomatik bajariladi. B tur manbalarini taqsimoti va birligi bilan qo\'shing.',
    home_s3_title:     'Natija va hisobot',
    home_s3_desc:      'Natija, noaniqlik byudjeti va topilmalarni ko\'ring, so\'ng hisobot shaklini tanlab chop eting.',

    home_std_heading:  'Vakolatli standartlar asosida qurilgan',
    home_std_gum:      'O\'lchov noaniqligini ifodalash bo\'yicha qo\'llanma',
    home_std_iso:      'Sinov va kalibrlash laboratoriyalari kompetentligiga umumiy talablar',
    home_std_eu:       'Analitik o\'lchovlarda noaniqlikni miqdoriy baholash',

    home_about_heading:'Dasturchi haqida',
    home_about_name:   'Oxunjon Durdiyev',
    home_about_role:   'Metrologiya mutaxassisi va dasturchi · O\'zbekiston',
    home_about_desc:   'Bu vosita har bir laboratoriyada — ilmiy-tadqiqot institutlaridan tortib kichik kalibrlash ustaxonalarigacha — o\'lchov noaniqligini professional darajada tahlil qilishni ta\'minlash maqsadida yaratilgan.',
    home_about_open:   'Yopiq litsenziya · Barcha huquqlar himoyalangan',

    home_collab_heading:'Aloqa uchun',
    home_collab_desc:  'Savollaringiz, takliflaringiz yoki yordam kerakmi? Biz bilan to\'g\'ridan-to\'g\'ri bog\'laning.',
    home_collab_btn:   'Tel: +998 94 125 15 01',
    home_collab_contact:'Telegram: @oxunjon_durdiyev',

    home_stat_formulas:'GUM Formulalar',
    home_stat_presets: 'Sozlama',
    home_stat_langs:   'Til',
    home_stat_dist:    'Taqsimot',

    home_footer_by:    'Oxunjon Durdiyev tomonidan ishlab chiqilgan',
    home_footer_std:   'ISO/IEC\u00a017025:2017 · GUM:2008',
    home_footer_open:  'Barcha huquqlar himoyalangan',

    welcome_title:     'Hisoblashni sozlash',
    welcome_subtitle:  'ISO/IEC\u00a017025:2017 · JCGM\u00a0100:2008 (GUM) talablari asosida',
    label_n:           'O\'lchashlar soni (n)',
    label_p:           'Parametrlar soni (p)',
    label_preset:      'Sozlamani yuklash',
    opt_none:          '\u2014 Yo\'q \u2014',
    btn_start:         'Hisoblashni boshlash \u2192',
    btn_back_home:     '\u2190 Orqaga',

    btn_new:           'Yangi sessiya',
    btn_report:        'Hisobot',
    btn_apply:         'Qo\'llash',
    btn_add_param:     'Parametr qo\'shish',
    btn_sample:        'Namuna ma\'lumotlarni to\'ldirish',
    btn_clear:         'Hammasini tozalash',
    btn_calc_a:        'A tur noaniqligini hisoblash \u2192',
    btn_calc_combined: 'Umumiy noaniqlikni hisoblash \u2192',
    btn_add_component: 'Komponent qo\'shish',

    sidebar_session:   'Sessiya',
    sidebar_params:    'Parametrlar',
    sidebar_derived:   'Hosil bo\'lgan miqdorlar',
    sidebar_presets:   'Sozlamalar',
    derived_hint:      'Parametrlardan avtomatik aniqlanadi',

    tab_data:          'Ma\'lumot kiritish',
    tab_typeb:         'B tur',
    tab_results:       'Natijalar',

    data_title:        'O\'lchash ma\'lumotlari',
    data_sub:          'Har bir o\'lchash uchun kuzatilgan qiymatlarni kiriting',
    typeb_title:       'B tur noaniqligi',
    typeb_sub:         'Sertifikatlar, spetsifikatsiyalar yoki tajribadan komponentlar qo\'shing',
    results_title:     'Noaniqlik byudjeti',
    results_sub:       'ISO/IEC\u00a017025:2017 bo\'yicha umumiy va kengaytirilgan noaniqlik',
    results_empty:     'Avval A tur va B tur hisob-kitoblarini bajaring',

    col_i:             '\u2116',
    col_value:         'Qiymat',
    col_dev:           'Og\'ish (x\u1d62 \u2212 x\u0305)',
    col_dev2:          'Og\'ish\u00b2',
    foot_mean:         'O\'rtacha (x\u0305)',
    foot_variance:     'Dispersiya (s\u00b2)',
    foot_std:          'Standart og\'ish (s)',
    foot_ua:           'u\u2090 (o\'rtachaning standart og\'ishi)',

    label_component:   'Komponent nomi',
    label_half_width:  'Yarim kenglik (a)',
    label_distribution:'Taqsimot',
    label_divisor:     'Bo\'luvchi',
    label_std_unc:     'Standart noaniqlik u_B',
    label_sensitivity: 'Sezgirlik koeff. (c\u1d62)',
    label_contribution:'Hissa (c\u1d62\u00b7u_B\u1d62)',
    label_unit:        'O\'lchov birligi',

    dist_rect:         'To\'rtburchak (bir xil)',
    dist_normal:       'Normal (Gauss)',
    dist_triang:       'Uchburchak',
    dist_ushape:       'U-shaklli (arksinusli)',

    kpi_mean:          'O\'rtacha qiymat',
    kpi_ua:            'A tur  u\u2090',
    kpi_ub:            'B tur  u_B',
    kpi_uc:            'Yig\'indi  u\u1d04',
    kpi_u95:           'Kengaytirilgan U (k=2)',
    kpi_u99:           'Kengaytirilgan U (k=3)',

    budget_source:     'Manba',
    budget_type:       'Tur',
    budget_dist:       'Taqsimot',
    budget_ui:         'u\u1d62',
    budget_ci:         'c\u1d62',
    budget_ciui:       'c\u1d62\u00b7u\u1d62',
    budget_ciui2:      '(c\u1d62\u00b7u\u1d62)\u00b2',

    report_title:      'O\'lchov noaniqlik hisoboti',
    report_standard:   'ISO/IEC\u00a017025:2017 | GUM:2008',
    report_date:       'Sana',
    report_operator:   'Operator',
    report_lab:        'Laboratoriya',
    section_typeA:     'A tur noaniqligi tahlili',
    section_typeB:     'B tur noaniqligi byudjeti',
    section_combined:  'Umumiy noaniqlik',
    section_expanded:  'Kengaytirilgan noaniqlik',

    toast_calc_done:   'Hisoblash yakunlandi!',
    toast_typea_done:  "A tur hisoblandi — endi B tur manbalari.",
    toast_sample_done: "Namuna ma'lumotlar to'ldirildi.",
    toast_need_data:   'Avval o\'lchash ma\'lumotlarini kiriting.',
    toast_need_typeb:  'Kamida bitta B tur komponenti qo\'shing.',

    opt_load_preset:        '\u2014 Sozlamani yuklash \u2014',
    preset_group_mass_vol:  'Massa va hajm',
    preset_group_elec:      'Elektr',
    preset_group_dim:       'Geometrik',
    preset_mass:            'Massani o\'lchash',
    preset_volume:          'Hajmni o\'lchash',
    preset_density:         'Zichlik  \u03c1 = m/V',
    preset_voltage:         'O\'zgarmas kuchlanish',
    preset_resistance:      'Qarshilik',
    preset_power:           'Elektr quvvat  P = U\u00b7I',
    preset_length:          'Uzunlik',
    preset_area:            'Yuza  A = L\u00d7W',
    preset_temperature:     'Harorat',
    p25_ph_eg: "masalan: {v}",
  }
};

/* ─── I18n class ────────────────────────────────────── */
class I18n {
  constructor() {
    let stored = null;
    try { stored = localStorage.getItem('uc_lang'); } catch (e) { stored = null; }
    let langs = [];
    try { langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language]; } catch (e) { langs = []; }
    /* P25 U-02: saqlangan tanlov ustun; bo'lmasa — brauzer tilidan. Avtomatik aniqlash uc_lang ga YOZMAYDI. */
    this.lang = I18n.detect(stored, langs);
  }

  /* P25 U-02 (sof): saqlangan til (TRANSLATIONS da bo'lsa) → brauzer tillaridan birinchi mos (uz* / ru* / en*) →
     DEFAULT_LANG. Noma'lum til uchun standart — egasi qarori Q-U1 (tavsiya bo'yicha 'uz'; tasdiq kutilmoqda). */
  static detect(stored, langs) {
    if (stored && TRANSLATIONS[stored]) return stored;
    for (const l of (langs || [])) {
      const base = String(l || '').toLowerCase().split(/[-_]/)[0];
      if (TRANSLATIONS[base]) return base;
    }
    return I18n.DEFAULT_LANG;
  }

  t(key) {
    const lang = TRANSLATIONS[this.lang];
    if (lang && lang[key] !== undefined) return lang[key];
    const en = TRANSLATIONS['en'];
    if (en && en[key] !== undefined) return en[key];
    return key;
  }

  /* t() + o'rinbosarlar: tf('adm_days_left', { n: 5 }) → "5 kun qoldi" ({nom} → qiymat) */
  tf(key, vars) {
    return this.t(key).replace(/\{(\w+)\}/g, (m, name) =>
      (vars && vars[name] !== undefined && vars[name] !== null) ? String(vars[name]) : m);
  }

  /* Kalitning uch tildagi matni: { uz, ru, en } — uch tilli ma'lumot (masalan, yangi shablon skeleti) uchun */
  all(key) {
    const out = {};
    ['uz', 'ru', 'en'].forEach(l => { out[l] = (TRANSLATIONS[l] && TRANSLATIONS[l][key] !== undefined) ? TRANSLATIONS[l][key] : key; });
    return out;
  }

  setLang(lang) {
    if (!TRANSLATIONS[lang]) return;
    this.lang = lang;
    localStorage.setItem('uc_lang', lang);
    this.apply();
  }

  apply() {
    /* text content */
    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = this.t(el.getAttribute('data-i18n'));
    });
    /* optgroup label="..." attribute */
    document.querySelectorAll('[data-i18n-label]').forEach(el => {
      el.label = this.t(el.getAttribute('data-i18n-label'));
    });
    /* input placeholder */
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      el.placeholder = this.t(el.getAttribute('data-i18n-ph'));
    });
    /* title / aria-label / alt atributlari (P05, R-13) */
    [['data-i18n-title', 'title'], ['data-i18n-aria', 'aria-label'], ['data-i18n-alt', 'alt']].forEach(([data, attr]) => {
      document.querySelectorAll('[' + data + ']').forEach(el => {
        el.setAttribute(attr, this.t(el.getAttribute(data)));
      });
    });
    /* <html lang> tanlangan tilga ergashadi */
    document.documentElement.lang = this.lang;
    /* active lang button */
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === this.lang);
    });
    document.dispatchEvent(new CustomEvent('langchange', { detail: this.lang }));
  }
}
I18n.DEFAULT_LANG = 'uz';   /* Q-U1 (tavsiya; egasi tasdiqlaydi) */

window.i18n = new I18n();
