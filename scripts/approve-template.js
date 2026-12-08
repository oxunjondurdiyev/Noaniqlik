#!/usr/bin/env node
/* SCRIPTS/APPROVE-TEMPLATE.JS — tasdiqlash yozuvini ichki shablonga qo'llash (P28; egasi qarori 2026-12-08).
   TASDIQNI EGASI QO'YADI: skript faqat egasi yozgan templates/approvals/<id>.json dagi qadam(lar)ni bajaradi.
     node scripts/approve-template.js <id> [--dry-run]
   • Yozuv schemas/approval.schema.json (uc-approval/1) bilan tekshiriladi.
   • Holat FAQAT src/templates/interpreter.js::transition() orqali o'zgaradi (`by` = role, `at` = date, `note`).
   • Yozuvdagi nashr / band shablonning standards[] iga, ochiq savollar javobi sourceNote ga yoziladi
     (javob berilgan savol openQuestions dan olinadi). Shablonga boshqa maydon qo'shilmaydi.
   • Rad etish sabablari (hech narsa yozilmaydi) — docs/templates/APPROVAL_CHECKLIST.md §5; mantiq — scripts/lib/approval.js::evaluateRecord.
   • Muvaffaqiyatdan keyin: templates/validation/builtin.json (npm run validate:templates bilan bir xil skript) va paketlar qayta yaratiladi.
   `--dry-run` — faqat hisobot. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const A = require('./lib/approval.js');

/**
 * @param {{id:string, dryRun?:boolean, tplDir?:string, approvalsDir?:string, after?:Function}} o
 *        `after(file)` — yozilgandan keyin chaqiriladi (CLI: validatsiya fayli va paketlarni qayta yaratish)
 * @returns {{ok:boolean, written:boolean, file:string|null, reasons:object[], applied:string[], from:string|null, to:string|null}}
 */
function approve(o) {
  const ctx = A.context(o);
  const id = String(o.id || '');
  const out = (r, extra) => ({ ok: r.ok, written: false, file: null, reasons: r.reasons, applied: r.applied || [], from: null, to: null, ...extra });
  const recFile = path.join(ctx.approvalsDir, id + '.json');
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id)) return out({ ok: false, reasons: [{ code: 'template_not_found', text: `noto'g'ri ID: "${id}"` }] });
  if (!fs.existsSync(recFile)) return out({ ok: false, reasons: [{ code: 'record_not_found', text: `yozuv topilmadi: ${path.relative(A.ROOT, recFile)}` }] });
  let record;
  try { record = A.readJSON(recFile); } catch (e) { return out({ ok: false, reasons: [{ code: 'schema', text: 'yozuv JSON emas: ' + e.message }] }); }
  const entry = A.loadTemplates(ctx.tplDir).find(x => x.tpl.id === id) || null;
  const r = A.evaluateRecord(entry && entry.tpl, record, ctx, { id });
  if (!r.ok) return out(r, { from: entry ? entry.tpl.status : null });
  const res = out(r, { file: entry.path, from: entry.tpl.status, to: r.template.status });
  if (o.dryRun) return res;
  fs.writeFileSync(entry.path, JSON.stringify(r.template, null, 2) + '\n');
  res.written = true;
  if (typeof o.after === 'function') o.after(entry.path);
  return res;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const id = args.find(a => !a.startsWith('--'));
  const dryRun = args.includes('--dry-run');
  if (!id) { console.error('Foydalanish: node scripts/approve-template.js <id> [--dry-run]'); process.exit(2); }
  const node = f => execFileSync(process.execPath, [path.join(__dirname, f), '--write'], { cwd: A.ROOT, stdio: 'inherit' });
  const res = approve({ id, dryRun, after: () => { node('template-validation.js'); node('approval-packet.js'); } });
  if (!res.ok) {
    console.error(`RAD ETILDI: ${id} — hech narsa yozilmadi`);
    for (const x of res.reasons) console.error(`  [${x.code}] ${x.text}`);
    process.exit(1);
  }
  console.log(`${id}: ${res.from} → ${res.to} (${res.applied.join(' → ')})${dryRun ? ' — DRY RUN: hech narsa yozilmadi' : ' — yozildi: ' + path.relative(A.ROOT, res.file)}`);
  if (!dryRun) console.log('Keyingi qadam: `npm test`, so\'ng commit (shablon, templates/validation/builtin.json, docs/templates/approval/).');
}
module.exports = { approve };
