/* Ichki shablonning KUTILGAN holati — templates/approvals/*.json dan (P28, egasi qarori Q-28d, 2026-12-08).
   Yozuv yo'q — DRAFT; yozuv bor — uning oxirgi qadami (`steps[].to`). `_` bilan boshlanadigan fayllar (namuna) yozuv emas.
   Holatni tekshiradigan testlar 'DRAFT' ni qattiq yozmaydi — shu yordamchidan oladi: egasi yozuvni qo'llaganda
   (scripts/approve-template.js) testlar qayta yozilmaydi. Repodagi yozuv = qo'llangan yozuv (bitta commit'da). */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const APPROVALS_DIR = path.join(__dirname, '..', '..', 'templates', 'approvals');

/** @returns {Record<string, object>} shablon ID → yozuv */
function approvalRecords(dir = APPROVALS_DIR) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).sort()) {
    if (!f.endsWith('.json') || f.startsWith('_')) continue;
    out[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  }
  return out;
}

function expectedStatus(id, records = approvalRecords()) {
  const r = records[id];
  return r && Array.isArray(r.steps) && r.steps.length ? r.steps[r.steps.length - 1].to : 'DRAFT';
}

module.exports = { APPROVALS_DIR, approvalRecords, expectedStatus };
