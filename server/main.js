/* ═══════════════════════════════════════════════════════════════
   SERVER/MAIN.JS — API jarayoni (Docker konteyner `noaniqlik-api`, deploy/server/docker-compose.yml).
   Muhit: PORT (8080), DB_PATH (/data/noaniqlik.db), APP_LINK (/srv/noaniqlik/api-current), PANEL_TOKEN (.env dan) yoki
   PANEL_TOKEN_FILE (/data/panel-token) — boshqaruv paneli tokeni, server/panel-token.js.
   Bloklangan hisoblar: muddati (30 kun) o'tganlari ishga tushganda va har soatda butunlay o'chiriladi (panel-accounts.js).
   Yangilanish: deploy APP_LINK simvolik havolasini yangi relizga almashtiradi; jarayon buni sezadi va to'xtaydi,
   Docker (`restart: unless-stopped`) yangi kod bilan qayta ishga tushiradi — deploy foydalanuvchisiga docker huquqi kerak emas.
═══════════════════════════════════════════════════════════════ */
import { createServer } from 'node:http';
import { realpathSync } from 'node:fs';
import { openDb } from './db.js';
import { createHandler } from './http.js';
import { readPanelToken } from './panel-token.js';
import { purgeExpired } from './panel-accounts.js';

const PORT = Number(process.env.PORT || 8080);
const DB_PATH = process.env.DB_PATH || '/data/noaniqlik.db';
const APP_LINK = process.env.APP_LINK || '';
const db = openDb(DB_PATH);
const server = createServer(createHandler(db, { panelToken: readPanelToken(process.env, m => console.error(m)) }));
server.requestTimeout = 10_000;
server.headersTimeout = 10_000;
server.listen(PORT, () => console.log(`[api] :${PORT}`));

function purge() {
  try {
    const n = purgeExpired(db, Date.now());
    if (n) console.log(`[api] muddati o'tgan bloklangan hisoblar o'chirildi: ${n}`);
  } catch (e) { console.error('[api] purge', e && e.message); }
}
purge();
setInterval(purge, 60 * 60_000).unref();

function stop() {
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);

if (APP_LINK) {
  const real = () => { try { return realpathSync(APP_LINK); } catch (_) { return null; } };
  const start = real();
  setInterval(() => {
    const now = real();
    if (now && now !== start) { console.log(`[api] yangi reliz: ${now}`); stop(); }
  }, 15_000).unref();
}
