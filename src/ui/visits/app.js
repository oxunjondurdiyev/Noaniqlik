/* ═══════════════════════════════════════════════════════════════
   VISITS/APP.JS — tashrif hisoblagichi: Firestore `stats/site` ga +1 va Bosh sahifalarda ko'rsatish.
   Firestore REST (v1, `fetch`) — SDK siz (WebChannel / cleardot.gif yo'q). Sof qoidalar — ./model.js. Faqat ochiq test rejimida (src/js/access-mode.js `testNotice`) va faqat jonli saytda.
   Xato bo'lsa (tarmoq yo'q, qoida joylanmagan, kvota) — jim: hisob-kitobga hech qanday ta'sir yo'q, son ko'rinmaydi.
   Son DOM ga faqat textContent orqali.
═══════════════════════════════════════════════════════════════ */
import { SEEN_KEY, SESSION_KEY, active, countPlan, shouldShow, formatCount, docUrl, commitUrl, commitBody, fromRest } from './model.js';

const t = k => window.i18n.t(k);
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
let stats = null;

function store(kind) {
  try { return kind === 'local' ? window.localStorage : window.sessionStorage; } catch (_) { return null; }
}
function flag(kind, key) {
  const s = store(kind);
  try { return !!(s && s.getItem(key)); } catch (_) { return false; }
}
function setFlag(kind, key) {
  const s = store(kind);
  try { if (s) s.setItem(key, '1'); } catch (_) { /* xotira yopiq — sanalmagan deb qoladi */ }
}

function render() {
  const show = shouldShow(stats);
  document.querySelectorAll('[data-visit-stat]').forEach(el => {
    el.hidden = !show;
    if (!show) return;
    const lang = window.i18n && window.i18n.lang;
    el.querySelector('[data-visit-text]').textContent = fill(t('vs_stat'), {
      visitors: formatCount(stats.visitors, lang),
      views: formatCount(stats.views, lang),
    });
  });
}

async function run() {
  const access = window.UCAccess && window.UCAccess.policy();
  const projectId = window.firebase && window.firebase.apps && window.firebase.apps[0] && window.firebase.apps[0].options.projectId;
  if (!access || !projectId || typeof fetch !== 'function') return;
  const ctx = {
    testMode: !!access.testNotice,
    host: window.location.hostname,
    webdriver: !!(window.navigator && window.navigator.webdriver),
    seen: flag('local', SEEN_KEY),
    session: flag('session', SESSION_KEY),
  };
  if (!active(ctx)) return;                          // lokal nusxa, testlar, obuna rejimi — tarmoq so'rovi yo'q
  const plan = countPlan(ctx);
  try {
    if (plan) {
      const w = await fetch(commitUrl(projectId), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(commitBody(projectId, plan)), credentials: 'omit', cache: 'no-store',
      });
      if (w.ok) {
        setFlag('session', SESSION_KEY);
        if (plan.visitor) setFlag('local', SEEN_KEY);
      }
    }
    const r = await fetch(docUrl(projectId), { credentials: 'omit', cache: 'no-store' });
    stats = r.ok ? fromRest(await r.json()) : null;
  } catch (_) {
    stats = null;
  }
  render();
}

document.addEventListener('langchange', render);
run();
