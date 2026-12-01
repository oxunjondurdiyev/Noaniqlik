/* ═══════════════════════════════════════════════════════════════
   AI-BOOT.JS — AI yordamchi (P14) yuklagichi. Har doim yuklanadigan YAGONA AI bilan bog'liq modul.
   Standart holatda (laboratoriya sozlamasi `aiEnabled: false`) AI kodi (src/ui/ai/, src/ai/) YUKLANMAYDI.
   P22-7 (audit AI-04): AI faqat ikki joyda —
     • shablonlar katalogida: `data-ai-open="template_draft"` ("Metodikadan shablon qoralamasi");
     • etalonlar reestrida:   `data-ai-open="certificate_extract"` ("Sertifikatdan reestr yozuvi").
   Yoqilganda shu tugmalar ko'rinadi va bosilganda oyna dinamik import() bilan yuklanadi (tests/ui/ai.test.js: o'chiq
   holatda import chaqirilmaydi). O'chiq holatda ularning o'rnida kichik havola `data-ai-setup` — "AI yordamida qoralama
   (sozlamada yoqiladi)" → laboratoriya sozlamalari (faqat canToggleAi rollari uchun faol; boshqalarga — izoh).
   Reestr oynasi dinamik chiziladi: u `window.UCAI.enabled()` / `canToggle()` dan o'qiydi (src/ui/lab/view.js).
   Bu faylda tarmoq chaqiruvi, kalit va AI mantiqi yo'q.
═══════════════════════════════════════════════════════════════ */
import { LocalAdapter, getLabSettings, canToggleAi } from '../storage/index.js';

let enabled = false;

function canToggle() {
  const s = window.AuthManager && window.AuthManager.getSession ? window.AuthManager.getSession() : null;
  return canToggleAi(s && s.role);
}
function apply(on) {
  enabled = on === true;
  document.querySelectorAll('[data-ai-open]').forEach(b => { b.hidden = !enabled; });
  const can = canToggle();
  document.querySelectorAll('[data-ai-setup]').forEach(b => {
    b.hidden = enabled;
    if (b.tagName === 'BUTTON') { b.disabled = !can; b.title = can ? '' : window.i18n.t('ai_setup_admin'); }   // boshqa rollarga — izoh
  });
}

async function refresh() {
  let on = false;
  try {
    const db = await new LocalAdapter().open();
    on = (await getLabSettings(db)).aiEnabled === true;
    await db.close();
  } catch (e) { on = false; }
  apply(on);
}

function bind() {
  apply(false);
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ai-open]');
    if (!b || !enabled) return;
    const m = await import('./ai/app.js');
    m.open(b.dataset.aiOpen);
  });
  document.addEventListener('uc:lab-settings', e => apply(!!(e.detail && e.detail.aiEnabled)));
  document.addEventListener('screenchange', () => apply(enabled));      // sessiya (rol) keyinroq yuklangan bo'lishi mumkin
  refresh();
}
window.UCAI = Object.freeze({ enabled: () => enabled, canToggle });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
