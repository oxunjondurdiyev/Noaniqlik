/* ═══════════════════════════════════════════════════════════════
   SOURCES/APP.JS — B tur qadamidagi "O'xshash shablonlardan manba taklifi" tugmasi (P22-7, audit AI-02).
   AI ga bog'liq EMAS (AI yoqilmagan holatda ham ishlaydi); tarmoq chaqiruvi yo'q. Taklif — sof model
   (./suggest.js) dan; qo'shish — mavjud appState.addTypeBComponent orqali, QIYMATSIZ (`halfWidth: ''`,
   `sourceId: 'template_suggestion'`). Audit — mavjud zanjir (entity: 'template_suggestion'; faqat kodlar:
   shablon ID / holati, manba turi, taqsimot, kirish tartib raqami — erkin matn va qiymat yozilmaydi).
═══════════════════════════════════════════════════════════════ */
import { LocalAdapter, cleanRole } from '../../storage/index.js';
import { suggestSources, stateInputs, toTypeB, UUT_NONE, SUGGEST_SOURCE_ID } from './suggest.js';
import { suggestHTML } from './view.js';

const $ = id => document.getElementById(id);
const ctx = () => ({ t: k => window.i18n.t(k), esc: window.escHtml });
const role = () => { const s = window.AuthManager && window.AuthManager.getSession ? window.AuthManager.getSession() : null; return cleanRole(s && s.role); };

let S = null;      // { templates, uut, added, baseTypeB } — faqat oyna ochiq paytda (javob shablonga / hisobga yozilmaydi)

function model() {
  const st = window.appState.get();
  const inputs = stateInputs(st);
  // Takliflar oyna OCHILGAN paytdagi manbalar ro'yxatiga nisbatan — shu oynada qo'shilgan qator yo'qolmaydi ("qo'shildi" bo'lib qoladi)
  const items = suggestSources({ ...st, typeB: S.baseTypeB }, S.templates, { lang: window.i18n.lang, uutInput: S.uut || undefined });
  return { items, inputs, uut: S.uut, added: S.added };
}
function render() {
  const m = $('tpl-modal');
  S.model = model();
  m.querySelector('.tpl-modal-body').innerHTML = suggestHTML(S.model, ctx());
  m.style.display = 'flex';
}
function close() { $('tpl-modal').style.display = 'none'; S = null; }

async function audit(item) {
  try {
    const db = await new LocalAdapter().open();
    const inputs = S.model.inputs.map(i => i.symbol);
    const uut = S.uut === UUT_NONE ? 'none' : (S.uut ? `inputs[${inputs.indexOf(S.uut)}]` : '');
    await db.appendAudit({ action: 'source_suggest_add', entity: SUGGEST_SOURCE_ID, entityId: item.fromTemplate.id, actor: role(), reason: '', before: null,
      after: { templateId: item.fromTemplate.id, templateStatus: item.fromTemplate.status, input: `inputs[${inputs.indexOf(item.input)}]`, kind: item.kind, distribution: item.distribution, uutInput: uut } });
    await db.close();
  } catch (e) { /* audit yozilmasa ham foydalanuvchi ishi to'xtamaydi */ }
}

async function add(n) {
  const item = S.model.items[n];
  if (!item || item.needsUut || S.added.includes(item.input + '|' + item.name)) return;
  window.appState.addTypeBComponent(toTypeB(item));
  S.added.push(item.input + '|' + item.name);
  await audit(item);
  if (window.showToast) window.showToast(window.i18n.t('ss_added_toast'), 'success', 5000);
  if (S) render();
}

async function open() {
  const list = window.UCTemplates && window.UCTemplates.listTemplates ? await window.UCTemplates.listTemplates() : [];
  S = { templates: list, uut: '', added: [], baseTypeB: [...(window.appState.get('typeB') || [])] };
  render();
}

function bind() {
  const btn = $('btn-typeb-suggest');
  if (btn) btn.addEventListener('click', open);
  const m = $('tpl-modal');
  if (!m) return;
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-ss]');
    if (!b || !S) return;
    if (b.dataset.ss === 'close') close(); else if (b.dataset.ss === 'add') add(Number(b.dataset.n));
  });
  m.addEventListener('change', e => {
    const sel = e.target.closest('[data-ss-uut]');
    if (!sel || !S) return;
    S.uut = sel.value;
    render();
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();

window.UCSourceSuggest = Object.freeze({ open });
