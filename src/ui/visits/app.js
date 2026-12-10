/* ═══════════════════════════════════════════════════════════════
   VISITS/APP.JS — tashrif hisoblagichi: Firestore `stats/site` ga +1 va Bosh sahifalarda ko'rsatish.
   Sof qoidalar — ./model.js. Faqat ochiq test rejimida (src/js/access-mode.js `testNotice`) va faqat jonli saytda.
   Xato bo'lsa (tarmoq yo'q, qoida joylanmagan, kvota) — jim: hisob-kitobga hech qanday ta'sir yo'q, son ko'rinmaydi.
   Son DOM ga faqat textContent orqali.
═══════════════════════════════════════════════════════════════ */
import { STATS_COLLECTION, STATS_DOC_ID, SEEN_KEY, SESSION_KEY, countPlan, sanitize, shouldShow, formatCount } from './model.js';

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
  const db = window.firebaseDb;
  const fb = window.firebase;
  const access = window.UCAccess && window.UCAccess.policy();
  if (!db || !fb || !access) return;
  const plan = countPlan({
    testMode: !!access.testNotice,
    host: window.location.hostname,
    webdriver: !!(window.navigator && window.navigator.webdriver),
    seen: flag('local', SEEN_KEY),
    session: flag('session', SESSION_KEY),
  });
  if (!plan && !access.testNotice) return;
  const ref = db.collection(STATS_COLLECTION).doc(STATS_DOC_ID);
  try {
    if (plan) {
      const inc = fb.firestore.FieldValue.increment(1);
      const zero = fb.firestore.FieldValue.increment(0);
      await ref.set({ visitors: plan.visitor ? inc : zero, views: inc }, { merge: true });
      setFlag('session', SESSION_KEY);
      if (plan.visitor) setFlag('local', SEEN_KEY);
    }
    const snap = await ref.get();
    stats = snap.exists ? sanitize(snap.data()) : null;
  } catch (_) {
    stats = null;
  }
  render();
}

document.addEventListener('langchange', render);
run();
