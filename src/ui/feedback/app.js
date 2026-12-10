/* ═══════════════════════════════════════════════════════════════
   FEEDBACK/APP.JS — "Fikr bildirish" oynasi (ko'prik, DOM). Model — ./model.js (sof).
   Bitta <dialog id="feedback"> (showModal: fokus dialog ichida, Esc yopadi, yopilgach fokus ochgan elementga qaytadi).
   Ochish: har qanday [data-feedback-open] (kirish sahifasi va Bosh sahifadagi test belgisi, yuqori paneldagi "TEST"
   belgisi, profil menyusi). Hech narsa avtomatik yuborilmaydi va hech narsa saqlanmaydi: foydalanuvchi o'zi
   GitHub havolasini bosadi, pochta dasturida xat ochadi yoki matnni nusxalab Telegram'ga yuboradi. Matn DOM ga faqat textContent / value orqali.
═══════════════════════════════════════════════════════════════ */
import { FEEDBACK_TELEGRAM, TITLE_MAX, TEXT_MAX, issueUrl, mailtoUrl, plainText, readiness, infoText } from './model.js';

const $ = id => document.getElementById(id);
const t = k => (window.i18n ? window.i18n.t(k) : k);

let opener = null;
let build = '';

/* Joriy bo'lim: ekran (home / dash / app) va ilovada faol yorliq — URL / hash / hisob ma'lumoti EMAS */
function section() {
  const app = $('app');
  if (app && !app.classList.contains('hidden')) {
    const p = document.querySelector('.tab-panel.active');
    return 'app/' + (p && p.id ? p.id.replace(/^tab-/, '') : '');
  }
  const dash = $('dash-screen');
  if (dash && !dash.classList.contains('hidden')) return 'dash';
  return 'home';
}

function info() {
  const env = window.UCBuild ? window.UCBuild.environment() : null;
  return {
    app: build || (window.UCBuild && window.UCBuild.loaded) || '',
    engine: window.Calc ? window.Calc.ENGINE_VERSION : '',
    browser: env && window.UCBuild ? window.UCBuild.environmentText(env) : '',
    section: section(),
    lang: (window.i18n && window.i18n.lang) || document.documentElement.lang || '',
    viewport: `${window.innerWidth}x${window.innerHeight}`,
  };
}

function input() {
  const kind = (document.querySelector('input[name="fb-kind"]:checked') || {}).value;
  return { kind, title: $('fb-title').value, text: $('fb-text').value, info: info(), includeInfo: $('fb-include-info').checked };
}

function render() {
  const d = $('feedback');
  if (!d || !d.open) return;
  const inp = input();
  const r = readiness(inp);
  $('fb-info-preview').textContent = inp.includeInfo ? infoText(inp.info) : t('fb_info_off');
  const warn = $('fb-privacy-flag');
  warn.hidden = r.flags.length === 0;
  warn.textContent = r.flags.length ? t('fb_privacy_flag').replace('{what}', r.flags.map(c => t('fb_flag_' + c)).join(', ')) : '';
  const gh = $('fb-github');
  if (r.ok) { gh.setAttribute('href', issueUrl(inp)); gh.removeAttribute('aria-disabled'); }
  else { gh.removeAttribute('href'); gh.setAttribute('aria-disabled', 'true'); }
  const em = $('fb-email');
  if (r.ok) { em.setAttribute('href', mailtoUrl(inp, t)); em.removeAttribute('aria-disabled'); }
  else { em.removeAttribute('href'); em.setAttribute('aria-disabled', 'true'); }
  $('fb-copy').disabled = !r.ok;
  $('fb-count').textContent = `${$('fb-text').value.length} / ${TEXT_MAX}`;
}

function setStatus(key) {
  const s = $('fb-status');
  if (s) s.textContent = key ? t(key) : '';
}

function open() {
  const d = $('feedback');
  if (!d || d.open) return;
  opener = document.activeElement;
  setStatus('');
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  render();
  $('fb-text').focus();
  if (window.UCBuild && window.UCBuild.info) window.UCBuild.info().then(b => { if (b && b.shortSha) { build = b.shortSha; render(); } }).catch(() => {});
}

function close() {
  const d = $('feedback');
  if (!d || !d.open) return;
  if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
}

function restoreFocus() {
  const back = opener;
  opener = null;
  if (back && back !== document.body && back.focus && back.isConnected) back.focus();
}

async function copy() {
  const inp = input();
  if (!readiness(inp).ok) return;
  const text = plainText(inp, t);
  try {
    await navigator.clipboard.writeText(text);
    setStatus('fb_copied');
  } catch (_) {
    // Buferga yozib bo'lmadi (ruxsat yo'q / eski brauzer) — matn maydonini belgilaymiz, foydalanuvchi o'zi nusxalaydi
    const ta = $('fb-text');
    ta.focus();
    ta.select();
    setStatus('fb_copy_manual');
  }
}

function bind() {
  const d = $('feedback');
  if (!d) return;
  $('fb-title').maxLength = TITLE_MAX;
  $('fb-text').maxLength = TEXT_MAX;
  $('fb-telegram').setAttribute('href', FEEDBACK_TELEGRAM);
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-feedback-open]');
    if (o) { e.preventDefault(); open(); }
  });
  d.addEventListener('input', render);
  d.addEventListener('change', render);
  d.addEventListener('close', restoreFocus);
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-feedback-close]')) { close(); return; }
    if (e.target.closest('#fb-copy')) { copy(); return; }
    const gh = e.target.closest('#fb-github, #fb-email');
    if (gh && gh.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    if (gh) setStatus('fb_opened');
  });
  document.addEventListener('langchange', render);
}

window.UCFeedback = Object.freeze({ open, close });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
