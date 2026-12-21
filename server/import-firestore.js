/* ═══════════════════════════════════════════════════════════════
   SERVER/IMPORT-FIRESTORE.JS — scripts/firestore-export.mjs chiqargan faylni bazaga qo'shish (bir marta).
     docker exec -i noaniqlik-api node /srv/noaniqlik/api-current/import-firestore.js < firestore-export-YYYY-MM-DD.json
   Fayl xeshi `imports` jadvalida — o'sha fayl ikkinchi marta qo'shilmaydi.
═══════════════════════════════════════════════════════════════ */
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb, importStats } from './db.js';

export const EXPORT_FORMAT = 'uc-firestore-export/1';

/** Sof: eksport matnidan import yozuvi (xato — tushunarli xabar bilan). */
export function parseExport(text) {
  let doc;
  try { doc = JSON.parse(text); } catch (_) { throw new Error('export_not_json'); }
  if (!doc || doc.format !== EXPORT_FORMAT) throw new Error('export_bad_format');
  const s = doc.stats && doc.stats.site;
  if (!s) throw new Error('export_no_stats');
  return {
    sha256: createHash('sha256').update(text).digest('hex'),
    source: `firestore:${doc.projectId || '?'}@${doc.exportedAt || '?'}`,
    visitors: s.visitors,
    views: s.views,
    at: new Date().toISOString(),
  };
}

async function main() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const rec = parseExport(Buffer.concat(chunks).toString('utf8'));
  const db = openDb(process.env.DB_PATH || '/data/noaniqlik.db');
  const r = importStats(db, rec);
  db.close();
  console.log(r.imported ? `✓ qo'shildi: ${JSON.stringify(r.stats)}` : `• bu fayl avval qo'shilgan: ${JSON.stringify(r.stats)}`);
}

/* To'g'ridan-to'g'ri ishga tushirilganda (simvolik havola orqali ham — api-current/…); test import qilganda emas. */
const isMain = () => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch (_) { return false; } };
if (isMain()) {
  main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
}
