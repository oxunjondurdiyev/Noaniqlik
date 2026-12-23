/* ═══════════════════════════════════════════════════════════════
   SERVER/PANEL-TOKEN.JS — boshqaruv paneli tokeni (`/api/v1/panel/*`): muhitdan yoki fayldan.
   ─────────────────────────────────────────────────────────────
   1) PANEL_TOKEN — konteyner muhiti (.env dan, egasi qarori 2026-12-23). Bo'sh satr — berilmagan hisoblanadi
      (compose dagi `${…:-}`). Berilgan, lekin qisqa — panel API o'chiq (faylga jimgina o'tilmaydi).
   2) PANEL_TOKEN_FILE — token fayli (PANEL_TOKEN berilmagan bo'lsa).
   Token yo'q / qisqa — null: panel yo'llari 404 qaytaradi. Token qiymati jurnalga yozilmaydi.
═══════════════════════════════════════════════════════════════ */
import { readFileSync } from 'node:fs';

export const PANEL_TOKEN_MIN = 32;

/**
 * @param {Record<string, string|undefined>} env — odatda `process.env`; PANEL_TOKEN o'qilgach undan olib tashlanadi
 * @param {(msg: string) => void} [log]
 * @returns {string|null}
 */
export function readPanelToken(env, log = () => {}) {
  const direct = String(env.PANEL_TOKEN || '').trim();
  delete env.PANEL_TOKEN;
  let token = direct;
  if (!token && env.PANEL_TOKEN_FILE) {
    try { token = readFileSync(env.PANEL_TOKEN_FILE, 'utf8').trim(); } catch (_) { /* fayl yo'q — panel API o'chiq */ }
  }
  if (!token) return null;
  if (token.length < PANEL_TOKEN_MIN) {
    log(`[api] panel tokeni ${PANEL_TOKEN_MIN} belgidan qisqa — panel API o'chiq`);
    return null;
  }
  return token;
}
