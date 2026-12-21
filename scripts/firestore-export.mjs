/* Firestore → o'z server: eksport (1-qadam — faqat tashrif hisoblagichi `stats/site`).
   ─────────────────────────────────────────────────────────────
   Egasining kompyuterida, service account kaliti bilan (docs/SECURITY_SETUP.md, 4-qadam):
     node scripts/firestore-export.mjs --key ./serviceAccount.json [--out firestore-export-YYYY-MM-DD.json]
   Faylda faqat ikkita butun son (visitors, views) — shaxsiy ma'lumot yo'q. Tashkilot / xodim / Auth bu qadamda
   eksport QILINMAYDI. Serverga qo'shish — deploy/server/README.md §5 (server/import-firestore.js).
   Emulator: FIRESTORE_EMULATOR_HOST o'rnatilsa — kalitsiz. */
import { writeFileSync, existsSync } from 'node:fs';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs, initAdmin, readWebConfig, die } from './lib/admin-init.mjs';

export const EXPORT_FORMAT = 'uc-firestore-export/1';

/** Sof: Firestore hujjat ma'lumotidan eksport obyekti. Noto'g'ri qiymat — xato (jimgina 0 qilinmaydi). */
export function buildExport({ projectId, exportedAt, site }) {
  if (!site) throw new Error('stats/site hujjati topilmadi');
  const out = {};
  for (const k of ['visitors', 'views']) {
    const v = site[k];
    if (!Number.isSafeInteger(v) || v < 0) throw new Error(`stats/site.${k} — manfiy bo'lmagan butun son emas: ${v}`);
    out[k] = v;
  }
  return { format: EXPORT_FORMAT, projectId, exportedAt, stats: { site: out } };
}

async function main() {
  const args = parseArgs();
  const app = initAdmin(args);
  const { getFirestore } = await import('firebase-admin/firestore');
  const snap = await getFirestore(app).doc('stats/site').get();
  const exportedAt = new Date().toISOString();
  const doc = buildExport({ projectId: args.project || readWebConfig().projectId, exportedAt, site: snap.exists ? snap.data() : null });
  const out = args.out || `firestore-export-${exportedAt.slice(0, 10)}.json`;
  if (existsSync(out) && !args.force) die(`${out} allaqachon bor (--force bilan ustidan yoziladi)`);
  writeFileSync(out, JSON.stringify(doc, null, 2) + '\n');
  console.log(`✓ ${out}: ${JSON.stringify(doc.stats.site)}`);
}

/* To'g'ridan-to'g'ri ishga tushirilganda (simvolik havola orqali ham — api-current/…); test import qilganda emas. */
const isMain = () => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch (_) { return false; } };
if (isMain()) {
  main().catch(e => die(e.message));
}
