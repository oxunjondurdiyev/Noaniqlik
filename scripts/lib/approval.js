/* SCRIPTS/LIB/APPROVAL.JS — ichki (builtin) shablonlarni tasdiqlash paketi uchun umumiy qism (P28; egasi qarori 2026-12-08).
   Ikki skript shundan foydalanadi: scripts/approval-packet.js (paket — faqat o'qiydi) va scripts/approve-template.js (yozuvni qo'llaydi).
   QOIDALAR:
     • Holat FAQAT src/templates/interpreter.js::transition() orqali o'zgaradi — bu yerda `status` ga to'g'ridan-to'g'ri yozilmaydi.
     • Nashr yillari, bandlar, javoblar — faqat egasi yozgan yozuvdan (templates/approvals/<id>.json); hech narsa o'ylab topilmaydi.
     • Checklist bandlari ID lari docs/templates/APPROVAL_CHECKLIST.md dan o'qiladi (kodda nusxa yo'q).
     • Verified misol bog'lanishi — scripts/lib/template-cases.js (yagona joy); MPE belgisi — src/templates/mpe.js (yagona joy).
     • Formula qayta tahlil qilinmaydi: o'qiladigan ko'rinish — src/ui/tpl/formula.js::formulaHTML (dvigatelning tokenize orqali).
     • Paket darajasidagi savollar (shablon mazmuniga tegmaydi) — scripts/lib/approval-questions.js (yagona joy).
   Egasi qarorlari: Q-28a (tekshiruvchi ≠ tasdiqlovchi `role`), Q-28b (APPROVED ma'nosi), Q-28c (nashr yili yo'q — REVIEWED ham yo'q),
   Q-28d (C2.1: mustaqil, manbasi kuzatiladigan hisob; APPROVED qadami izohida asos turi va ma'lumot turi). */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const LINKS = require('./template-cases.js');
const PACKET_QUESTIONS = require('./approval-questions.js');

const ROOT = path.join(__dirname, '..', '..');
const T = require('../../src/templates/interpreter.js');
const { validate } = require('../../src/templates/validator.js');
const { canonicalizeJcs } = require('../../src/storage/canonical.js');
const { templateValidation } = require('../../src/templates/validation-status.js');
const { isMpeFlagged, isUutAnswer, dropUutSources, UUT_NONE } = require('../../src/templates/mpe.js');
const { formulaHTML } = require('../../src/ui/tpl/formula.js');
const { escHtml } = require('../../src/ui/escape.js');
const { ENGINE_VERSION } = require('../../src/engine/version.js');

const APPROVAL_FORMAT = 'uc-approval/1';
/** Qadam → APPROVAL_CHECKLIST bo'limlari (hujjatda ham yozilgan) */
const STEP_SECTIONS = Object.freeze({ REVIEWED: [1], APPROVED: [2, 3, 4] });
const LANGS = ['uz', 'ru', 'en'];

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const clone = o => JSON.parse(JSON.stringify(o));
const blank = v => v === null || v === undefined || String(v).trim() === '';

/** Standart joylashuv; testlar vaqtinchalik nusxa uchun `tplDir` / `approvalsDir` ni almashtiradi */
function context(o = {}) {
  return {
    tplDir: o.tplDir || path.join(ROOT, 'templates/builtin'),
    approvalsDir: o.approvalsDir || path.join(ROOT, 'templates/approvals'),
    checklistFile: o.checklistFile || path.join(ROOT, 'docs/templates/APPROVAL_CHECKLIST.md'),
    validationFile: o.validationFile || path.join(ROOT, 'templates/validation/builtin.json'),
    links: o.links || LINKS,
    packetQuestions: o.packetQuestions || PACKET_QUESTIONS,
    caseStatus: o.caseStatus || defaultCaseStatus,
  };
}

/** RFC 8785 (JCS) → SHA-256 — scripts/template-validation.js va brauzerdagi jcsHash bilan AYNAN bir xil kanonik matn */
const hashOf = tpl => crypto.createHash('sha256').update(canonicalizeJcs(tpl), 'utf8').digest('hex');

/** Checklist bandlari: "- [ ] **C1.1** matn" satrlari (yagona manba — hujjat) */
function loadChecklist(file) {
  const items = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^- \[ \] \*\*C(\d+)\.(\d+)\*\* (.+)$/);
    if (m) items.push({ id: `C${m[1]}.${m[2]}`, section: Number(m[1]), text: m[3].trim() });
  }
  const ids = items.map(i => i.id);
  if (!items.length || new Set(ids).size !== ids.length) throw new Error('APPROVAL_CHECKLIST.md: band ID lari topilmadi yoki takrorlangan');
  return items;
}
const stepItems = (checklist, to) => checklist.filter(i => (STEP_SECTIONS[to] || []).includes(i.section));

/** index.json tartibida: [{ file, path, tpl }] */
function loadTemplates(tplDir) {
  const index = readJSON(path.join(tplDir, 'index.json'));
  return index.templates.map(f => ({ file: f, path: path.join(tplDir, f), tpl: readJSON(path.join(tplDir, f)) }));
}

/** Shablondagi barcha standart yozuvlari (asosiy ro'yxat + variantlar) — havolalar (o'zgartirish uchun) */
const allStandards = tpl => [...(tpl.standards || []), ...((tpl.variants || []).flatMap(v => v.standards || []))];

/** Q-28c: standart ko'rsatilmagan yoki nashr yili bo'sh */
function standardsState(tpl) {
  const all = allStandards(tpl);
  return { none: all.length === 0, missing: [...new Set(all.filter(s => blank(s.edition)).map(s => s.code))] };
}

/** Paket darajasidagi savollardan hali javob berilmaganlari (javob — `sourceNote` dagi "[P1] " belgisi, uch tilda) */
function packetQuestionsOpen(tpl, ctx) {
  const list = ((ctx && ctx.packetQuestions) || {})[tpl.id] || [];
  const note = tpl.sourceNote && typeof tpl.sourceNote === 'object' ? tpl.sourceNote : {};
  return list.filter(q => !LANGS.every(l => String(note[l] || '').includes(`[${q.id}] `)));
}
/** Barcha ochiq savollar: shablonniki + paket darajasidagi (javobsiz) */
const openQuestionsOf = (tpl, ctx) => [...(tpl.openQuestions || []), ...packetQuestionsOpen(tpl, ctx)];
const blockingOpen = (tpl, ctx) => openQuestionsOf(tpl, ctx).filter(q => q.blocking === true).map(q => q.id);

/** Q-28d: APPROVED qadami izohidagi asos turi va ma'lumot turi — "asos: lab-excel; ma'lumot: namunaviy" */
const BASIS_TYPES = Object.freeze(['standard-worked-example', 'lab-excel', 'manual']);
const DATA_KINDS = Object.freeze(['real', 'namunaviy']);
function basisOf(note) {
  const s = String(note || '');
  const b = s.match(new RegExp('asos:\\s*(' + BASIS_TYPES.join('|') + ')(?![\\w-])', 'i'));
  const d = s.match(new RegExp('ma[\'’ʻʼ`]lumot:\\s*(' + DATA_KINDS.join('|') + ')(?![\\w-])', 'i'));
  return { basis: b ? b[1].toLowerCase() : null, data: d ? d[1].toLowerCase() : null };
}

/** Egasi yozgan yozuv (templates/approvals/<id>.json); yo'q — null. `_` bilan boshlanadigan fayllar (namuna) yozuv emas */
function recordOf(id, ctx) {
  if (String(id).startsWith('_')) return null;
  const f = path.join(ctx.approvalsDir, id + '.json');
  return fs.existsSync(f) ? readJSON(f) : null;
}
/** Verified misol asosi: yozuvning APPROVED qadami izohidan, bo'lmasa shablon tarixidagi APPROVED izohidan; yo'q — null lar */
function basisFor(tpl, ctx) {
  const rec = recordOf(tpl.id, ctx);
  const step = rec && Array.isArray(rec.steps) ? rec.steps.find(s => s && s.to === 'APPROVED') : null;
  const hist = [...(tpl.history || [])].reverse().find(h => h.status === 'APPROVED');
  for (const note of [step && step.note, hist && hist.note]) { const r = basisOf(note); if (r.basis || r.data) return r; }
  return { basis: null, data: null };
}

/** BETA rejim (hozir — mikrobiologiya, P19 gacha): yagona manba — checkTemplate xabarlari */
const isBeta = check => [...check.errors, ...check.warnings].some(m => /is BETA/.test(m));

function checkOf(tpl) {
  const schema = readJSON(path.join(ROOT, 'schemas/methodology.schema.json'));
  return T.checkTemplate(tpl, schema, { builtin: true });
}

/** MPE: belgili manbalar (kalit so'z yoki `specification`); kalibrlashda — "qaysi kirish kalibrlanayotgan asbob?" javobi kerak */
function mpeInfo(tpl) {
  const flagged = (tpl.typeBSources || []).filter(isMpeFlagged).map(s => ({ id: s.id, input: s.input, kind: s.kind || '' }));
  return { flagged, needsUut: tpl.domain === 'CALIBRATION' && flagged.length > 0 };
}

/** Birlik izchilligi: checkTemplate ning o'lchamlik / birlik xabarlari + birligi yo'q kirishlar + manba birligi ≠ kirish birligi */
function unitInfo(tpl, check) {
  const problems = [];
  const re = /unit|dimension|\[.*\] ≠ \[/i;
  for (const m of [...check.errors, ...check.warnings]) if (re.test(m)) problems.push(m);
  if (!T.isRegression(tpl) && !T.isTopDown(tpl) && !T.isSpecial(tpl)) {
    const norm = u => String(u || '').replace(/\s+/g, ' ').trim();
    const inputs = tpl.inputs || [];
    const noUnit = inputs.filter(i => blank(i.unit)).map(i => i.symbol);
    if (noUnit.length) problems.push('kirish birligi ko\'rsatilmagan: ' + noUnit.join(', '));
    if (!tpl.implicit && blank(tpl.measurand && tpl.measurand.unit)) problems.push('o\'lchanuvchi birligi ko\'rsatilmagan');
    for (const s of tpl.typeBSources || []) {
      const inp = inputs.find(i => i.symbol === s.input);
      if (!blank(s.unit) && inp && !blank(inp.unit) && norm(s.unit) !== norm(inp.unit)) problems.push(`manba ${s.id}: birlik "${s.unit}" ≠ kirish ${s.input} birligi "${inp.unit}" (konvertatsiya yo'q — sezgirlik koeffitsiyenti tekshirilsin)`);
    }
  }
  return { ok: problems.length === 0, problems };
}

/** Shablonga bog'langan misollar: [{ id, file, status }] (bog'lanish — template-cases.js) */
function defaultCaseStatus(kind, id) {
  const file = kind === 'ISO20914' ? `tests/fixtures/iso20914/${id}.json` : `tests/cases/excel/${id}.json`;
  try { return { file, status: readJSON(path.join(ROOT, file)).status || null }; } catch (e) { return { file, status: null }; }
}
function linkedCases(tplId, ctx) {
  const out = [];
  for (const kind of Object.keys(ctx.links)) {
    for (const [tid, ids] of ctx.links[kind]) if (tid === tplId) for (const id of ids) out.push({ id, kind, ...ctx.caseStatus(kind, id) });
  }
  return out;
}

/** "Manba bilan mos" holati (templates/validation/builtin.json; runtime bilan bir xil funksiya) */
function validationOf(tpl, ctx) {
  let file = null;
  try { file = readJSON(ctx.validationFile); } catch (e) { file = null; }
  return templateValidation(file, { templateId: tpl.id, templateHash: hashOf(tpl), engineVersion: ENGINE_VERSION, builtin: true });
}

/** Formulaning o'qiladigan ko'rinishi (HTML: faqat <sub> / <sup>; katalogdagi bilan AYNAN bir xil funksiya) */
const formulaReadable = (raw, params) => formulaHTML(raw, { esc: escHtml, params: params || [] });
/** Matn ekvivalenti: <sub> — olib tashlanadi, <sup>n</sup> → ^n, HTML belgilari qaytariladi (test: dvigatel tokenize bilan mos) */
function formulaText(raw, params) {
  return formulaReadable(raw, params)
    .replace(/<sub>(.*?)<\/sub>/g, '$1').replace(/<sup>(.*?)<\/sup>/g, '^$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, '\'').replace(/&amp;/g, '&');
}

/**
 * Yozuvsiz (hozirgi shablon bo'yicha) nima yetishmaydi — paketdagi "tayyor: ha / yo'q" satrlari va README jadvali.
 * approve-template.js ham AYNAN shu tekshiruvlarni (yozuv qo'llangan nusxada) bajaradi.
 * @returns {{reviewed: {code,text}[], approved: {code,text}[]}}
 */
function blockers(tpl, ctx, pre) {
  const check = (pre && pre.check) || checkOf(tpl);
  const reviewed = [], approved = [];
  if (!check.valid) reviewed.push({ code: 'template_invalid', text: 'shablon tekshiruvdan o\'tmaydi (checkTemplate): ' + check.errors.join('; ') });
  const st = standardsState(tpl);
  if (st.none) reviewed.push({ code: 'no_standards', text: 'standart ko\'rsatilmagan (Q-28c) — egasi yozuvda kiritadi' });
  else if (st.missing.length) reviewed.push({ code: 'edition_missing', text: 'nashr yili yo\'q (Q-28c): ' + st.missing.join(', ') + ' — egasi kiritadi' });
  const bo = blockingOpen(tpl, ctx);
  if (bo.length) reviewed.push({ code: 'blocking_open', text: 'yopilmagan `blocking` savol: ' + bo.join(', ') });
  if (mpeInfo(tpl).needsUut) reviewed.push({ code: 'uut_required', text: 'kalibrlash: "qaysi kirish — kalibrlanayotgan asbob?" javobi kerak (yozuvda `uutInput`)' });
  if (isBeta(check)) approved.push({ code: 'beta_mode', text: 'BETA rejim — APPROVED mumkin emas (P19)' });
  const cases = linkedCases(tpl.id, ctx);
  const val = validationOf(tpl, ctx);
  if (!cases.length) approved.push({ code: 'verified_case_missing', text: 'verified misol bog\'lanmagan (mustaqil, manbasi kuzatiladigan hisob kerak — APPROVAL_CHECKLIST §2–3, Q-28d)' });
  else if (cases.some(c => c.status !== 'verified')) approved.push({ code: 'verified_case_not_verified', text: 'bog\'langan misol `verified` emas: ' + cases.filter(c => c.status !== 'verified').map(c => c.id).join(', ') });
  else if (val.status !== 'verified') approved.push({ code: 'validation_not_verified', text: '"manba bilan mos" holati tasdiqlanmagan (' + val.reason + ')' });
  return { reviewed, approved: [...reviewed, ...approved] };
}

/** Yozuvdagi standartlarni nusxaga qo'llash: shifr mos — nashr / band qo'yiladi (variantlardagi nusxalariga ham); mos emas — qo'shiladi */
function applyStandards(t, list) {
  for (const s of list || []) {
    const hits = allStandards(t).filter(x => x.code === s.code);
    if (hits.length) for (const x of hits) { x.edition = s.edition; if (s.clause !== undefined) x.clause = s.clause; }
    else { if (!Array.isArray(t.standards)) t.standards = []; t.standards.push({ code: s.code, edition: s.edition, ...(s.clause !== undefined ? { clause: s.clause } : {}) }); }
  }
}

/** Javoblarni `sourceNote` ga ko'chirish; javob berilgan savol `openQuestions` dan olinadi (paket darajasidagi savol — `sourceNote`
    dagi belgi bilan yopiladi). Qaytaradi: noma'lum savol ID lari */
function applyAnswers(t, answers, ctx) {
  const unknown = [];
  for (const a of answers || []) {
    const q = (t.openQuestions || []).find(x => x.id === a.id) || packetQuestionsOpen(t, ctx).find(x => x.id === a.id);
    if (!q) { unknown.push(a.id); continue; }
    const note = t.sourceNote && typeof t.sourceNote === 'object' ? t.sourceNote : {};
    const next = {};
    for (const l of LANGS) next[l] = (blank(note[l]) ? '' : String(note[l]).trimEnd() + '\n') + `[${a.id}] ${T.tr(q.text, l)} — ${a.answer[l]}`;
    t.sourceNote = next;
    if (Array.isArray(t.openQuestions)) t.openQuestions = t.openQuestions.filter(x => x.id !== a.id);
  }
  if (Array.isArray(t.openQuestions) && !t.openQuestions.length) delete t.openQuestions;
  return unknown;
}

const sameRole = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/**
 * Yozuvni shablonga qo'llash (XOTIRADA — hech narsa yozilmaydi).
 * @returns {{ok:boolean, reasons:{code:string,text:string}[], applied:string[], template:object|null, before:object}}
 */
function evaluateRecord(tpl, record, ctx, o = {}) {
  const reasons = [];
  const bad = (code, text) => reasons.push({ code, text });
  const done = () => ({ ok: reasons.length === 0, reasons, applied: [], template: null, before: tpl });

  const schema = readJSON(path.join(ROOT, 'schemas/approval.schema.json'));
  const sv = validate(schema, record);
  if (!sv.valid) { sv.errors.forEach(e => bad('schema', `${e.path}: ${e.message}`)); return done(); }
  if (!tpl) { bad('template_not_found', `shablon topilmadi: ${o.id || record.templateId}`); return done(); }
  if (record.templateId !== tpl.id || (o.id && o.id !== tpl.id)) { bad('id_mismatch', `yozuv ${record.templateId} — shablon ${tpl.id}`); return done(); }
  if (record.templateVersion !== tpl.version) bad('version_mismatch', `yozuv ${record.templateVersion} — shablon ${tpl.version}`);
  const hash = hashOf(tpl);
  if (record.templateHash !== hash) bad('hash_mismatch', `yozuvdagi templateHash shablonning joriy xeshiga mos emas (joriy: ${hash})`);
  const check = checkOf(tpl);
  if (!check.valid) bad('template_invalid', check.errors.join('; '));

  // Qo'llanadigan qadamlar: shablon holatidan keyingilari; tartib — yozuvdagidek (noto'g'ri tartibni transition() rad etadi)
  const order = ['REVIEWED', 'APPROVED'];
  const reached = tpl.status === 'REVIEWED' ? 1 : tpl.status === 'APPROVED' || tpl.status === 'RETIRED' ? 2 : 0;
  const pending = tpl.status === 'DRAFT' || tpl.status === 'REVIEWED' ? record.steps.filter(s => order.indexOf(s.to) >= reached) : [];
  if (!pending.length) bad('no_pending_step', `shablon holati ${tpl.status} — yozuvda qo'llanadigan qadam yo'q`);

  // Checklist (ID lar — APPROVAL_CHECKLIST.md dan)
  const checklist = loadChecklist(ctx.checklistFile);
  const known = new Set(checklist.map(i => i.id));
  for (const s of pending) {
    const need = stepItems(checklist, s.to).map(i => i.id);
    const unknown = Object.keys(s.checklist).filter(k => !known.has(k));
    const missing = need.filter(k => !(k in s.checklist));
    const no = Object.keys(s.checklist).filter(k => s.checklist[k] === false);
    if (unknown.length) bad('checklist_unknown', `${s.to}: noma'lum band — ${unknown.join(', ')}`);
    if (missing.length) bad('checklist_incomplete', `${s.to}: band to'ldirilmagan — ${missing.join(', ')}`);
    if (no.length) bad('checklist_false', `${s.to}: bajarilmagan (false) band — ${no.join(', ')}`);
  }

  // Q-28a: tekshiruvchi va tasdiqlovchi roli turli bo'lishi shart
  const appr = pending.find(s => s.to === 'APPROVED');
  if (appr) {
    const revStep = record.steps.find(s => s.to === 'REVIEWED');
    const revHist = [...(tpl.history || [])].reverse().find(h => h.status === 'REVIEWED');
    const reviewers = [revStep && revStep.role, tpl.status === 'REVIEWED' && revHist && revHist.by].filter(Boolean);
    if (reviewers.some(r => sameRole(r, appr.role))) bad('same_role', `tekshiruvchi va tasdiqlovchi roli bir xil: "${appr.role}" (Q-28a)`);
  }

  // Yozuv mazmunini nusxaga qo'llash
  const t = clone(tpl);
  applyStandards(t, record.standards);
  const unknownQ = applyAnswers(t, record.openQuestions, ctx);
  if (unknownQ.length) bad('question_unknown', `shablonda bunday savol yo'q: ${unknownQ.join(', ')}`);
  const bo = blockingOpen(t, ctx);
  if (bo.length) bad('blocking_open', `yopilmagan \`blocking\` savol: ${bo.join(', ')}`);
  const st = standardsState(t);
  if (st.none) bad('no_standards', 'standart ko\'rsatilmagan (Q-28c)');
  if (st.missing.length) bad('edition_missing', `nashr yili bo'sh (Q-28c): ${st.missing.join(', ')}`);

  // MPE: kalibrlanayotgan asbobning MPE si manba bo'la olmaydi (src/templates/mpe.js)
  const mpe = mpeInfo(t);
  if (record.uutInput !== undefined && !isUutAnswer(t, record.uutInput)) bad('uut_unknown', `uutInput "${record.uutInput}" — kirish belgisi ham, "${UUT_NONE}" ham emas`);
  else if (mpe.needsUut && record.uutInput === undefined) bad('uut_required', 'kalibrlash shablonida MPE / specification belgili manba bor — yozuvda `uutInput` kerak');
  else if (record.uutInput !== undefined) {
    const dropped = dropUutSources(t, record.uutInput).dropped;
    if (dropped.length) bad('mpe_source_uut', `kalibrlanayotgan asbob (${record.uutInput}) ga MPE belgili manba bog'langan: ${dropped.join(', ')}`);
  }

  // APPROVED shartlari
  if (appr) {
    if (isBeta(check)) bad('beta_mode', `${tpl.evaluationMode} — BETA rejim, APPROVED mumkin emas (P19)`);
    const bs = basisOf(appr.note);
    if (!bs.basis || !bs.data) bad('basis_missing', `APPROVED qadami izohida (note) verified misol asosi yo'q (Q-28d): "asos: ${BASIS_TYPES.join(' | ')}; ma'lumot: ${DATA_KINDS.join(' | ')}"`);
    const cases = linkedCases(tpl.id, ctx);
    const vc = record.verifiedCase;
    if (blank(vc)) bad('verified_case_missing', 'APPROVED uchun `verifiedCase` kerak');
    else {
      const c = cases.find(x => x.id === vc);
      if (!c) bad('verified_case_not_linked', `misol "${vc}" shu shablonga bog'lanmagan (scripts/lib/template-cases.js)`);
      else if (c.status !== 'verified') bad('verified_case_not_verified', `misol "${vc}" holati: ${c.status || 'topilmadi'}`);
      else { const val = validationOf(tpl, ctx); if (val.status !== 'verified') bad('validation_not_verified', `templates/validation/builtin.json: ${val.reason}`); }
    }
  }

  // Holat o'tishlari — FAQAT transition()
  let cur = t;
  const applied = [];
  for (const s of pending) {
    const r = T.transition(cur, s.to, { by: s.role, at: s.date, note: s.note });
    if (r.error) { bad(r.error, `${cur.status} → ${s.to}: ${r.detail || r.error}`); break; }
    cur = r.template; applied.push(s.to);
  }
  if (!reasons.length) {
    const after = checkOf(cur);
    if (!after.valid) bad(isBeta(after) ? 'beta_mode' : 'result_invalid', after.errors.join('; '));
  }
  return { ok: reasons.length === 0, reasons, applied: reasons.length ? [] : applied, template: reasons.length ? null : cur, before: tpl };
}

module.exports = {
  ROOT, APPROVAL_FORMAT, STEP_SECTIONS, LANGS, context, hashOf, loadChecklist, stepItems, loadTemplates, allStandards, standardsState,
  blockingOpen, isBeta, checkOf, mpeInfo, unitInfo, linkedCases, validationOf, formulaReadable, formulaText, blockers, evaluateRecord,
  applyStandards, applyAnswers, readJSON, openQuestionsOf, packetQuestionsOpen, BASIS_TYPES, DATA_KINDS, basisOf, basisFor, recordOf,
};
