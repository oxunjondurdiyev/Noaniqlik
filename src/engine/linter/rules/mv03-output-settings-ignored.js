/* MV3 — ko'p chiqishli hisobda UMUMIY sozlamada qolgan chiqishga xos sozlamalar e'tiborga olinmaydi (P24; egasi qarori 2026-12-08).
   Vektor hisobda MPE, model turi, nominal, diapazon, CMC, qaror qoidasi va chegaralari, fizik chegara har chiqish uchun
   alohida beriladi (outputs[j].settings — OUTPUT_SETTINGS); umumiy `settings` dagi shu kalitlar hisobga KIRMAYDI
   (multivariate/lpu.js::singleState). Fayl, import yoki shablon orqali kelgan holatda ular umumiy sozlamada qolishi mumkin —
   bu hech qachon jimgina o'tmasligi kerak:
   • output_settings_ignored (warning) — qaysi sozlamalar e'tiborga olinmagani `value` / `settings` da;
   • ular orasida `cmc` yoki reestr CMC jadvali (`cmcRows`, `cmcX`, `cmcRow` — P27a, Q-27a) bo'lsa — ERROR: U < CMC tekshiruvi bajarilmay qoladi ("U < CMC bo'lgan natija ogohlantirishsiz
     hisobotga chiqmaydi" — loyiha qoidasi; ILAC P14:09/2020 §5.5), hisobot "RASMIY EMAS" bo'ladi.
   Yangi son chegara yo'q. "Qiymat bor" ta'rifi — yagona joyda: lpu.js::outputSettingsIn.
   Ref: project-rule — me'yoriy band emas (CMC dan kichik noaniqlik berilmasligi: ILAC P14:09/2020 §5.5). */
import { finding, gumState } from '../util.js';
import { outputSettingsIn, OUTPUT_CMC_SETTINGS } from '../../multivariate/lpu.js';

const rule = {
  id: 'MV3',
  severity: 'warning',
  ref: 'project-rule — me\'yoriy band emas: ko\'p chiqishli hisobda umumiy sozlama e\'tiborga olinmaydi (U < CMC: ILAC P14:09/2020 §5.5)',
  modes: ['MULTIVARIATE'],
  codes: { output_settings_ignored: {} },
  check(spec, result) {
    if (!result || !(result.m > 1)) return [];
    const st = gumState(spec);
    const keys = outputSettingsIn(st && st.settings);
    if (!keys.length) return [];
    const f = finding(rule, 'output_settings_ignored', { value: keys.join(', '), severity: keys.some(k => OUTPUT_CMC_SETTINGS.includes(k)) ? 'error' : 'warning' });
    f.settings = keys;
    return [f];
  },
};
export default rule;
