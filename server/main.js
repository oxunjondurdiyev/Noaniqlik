/* ═══════════════════════════════════════════════════════════════
   SERVER/MAIN.JS — API jarayoni (Docker konteyner `noaniqlik-api`, deploy/server/docker-compose.yml).
   Muhit: PORT (8080), DB_PATH (/data/noaniqlik.db), APP_LINK (/srv/noaniqlik/api-current), PANEL_TOKEN_FILE (/data/panel-token).
   Yangilanish: deploy APP_LINK simvolik havolasini yangi relizga almashtiradi; jarayon buni sezadi va to'xtaydi,
   Docker (`restart: unless-stopped`) yangi kod bilan qayta ishga tushiradi — deploy foydalanuvchisiga docker huquqi kerak emas.
═══════════════════════════════════════════════════════════════ */
import { createServer } from 'node:http';
import { realpathSync, readFileSync } from 'node:fs';
import { openDb } from './db.js';
import { createHandler } from './http.js';

const PORT = Number(process.env.PORT || 8080);
const DB_PATH = process.env.DB_PATH || '/data/noaniqlik.db';
const APP_LINK = process.env.APP_LINK || '';
// Boshqaruv paneli tokeni (2-bosqich): fayldan (Docker'da /data/panel-token, faqat egasi yaratadi). Yo'q — panel API o'chiq.
const PANEL_TOKEN_FILE = process.env.PANEL_TOKEN_FILE || '';

function readPanelToken() {
  if (!PANEL_TOKEN_FILE) return null;
  try {
    const t = readFileSync(PANEL_TOKEN_FILE, 'utf8').trim();
    if (t.length >= 32) return t;
    console.error('[api] panel tokeni 32 belgidan qisqa — panel API o\'chiq');
  } catch (_) { /* fayl yo'q — panel API o'chiq */ }
  return null;
}

const db = openDb(DB_PATH);
const server = createServer(createHandler(db, { panelToken: readPanelToken() }));
server.requestTimeout = 10_000;
server.headersTimeout = 10_000;
server.listen(PORT, () => console.log(`[api] :${PORT}`));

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
