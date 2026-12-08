#!/usr/bin/env node
/* SCRIPTS/APPROVAL-PACKET.JS — ichki shablonlarni tasdiqlash paketlari (P28; egasi qarori 2026-12-08).
   Har bir templates/builtin shabloni uchun docs/templates/approval/<id>.md + umumiy docs/templates/approval/README.md.
   Paket FAQAT O'QIYDI: shablon holati va mazmuni o'zgarmaydi; tasdiqni egasi qo'yadi (templates/approvals/<id>.json →
   scripts/approve-template.js). Fayllar AVTOMATIK — qo'lda tahrirlanmaydi; eskirgan paket `npm test` xatosi
   (tests/build/approval-packet.test.js; RTM.md kabi). Chiqish deterministik (sana yo'q) — faqat shablonlar,
   templates/validation/builtin.json, APPROVAL_CHECKLIST.md, scripts/lib/template-cases.js, scripts/lib/approval-questions.js va
   (faqat verified misolning asos turi uchun — Q-28d) templates/approvals/<id>.json ga bog'liq; yozuv o'zgarsa paket qayta yaratiladi.
   Formula qayta tahlil qilinmaydi: o'qiladigan ko'rinish — src/ui/tpl/formula.js::formulaHTML (dvigatel tokenize orqali).
     node scripts/approval-packet.js [--write] [--check] */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const A = require('./lib/approval.js');
const T = require('../src/templates/interpreter.js');

const OUT_DIR = path.join(A.ROOT, 'docs/templates/approval');
const GENERATED = '> **AVTOMATIK YARATILGAN — qo\'lda tahrirlanmaydi.** Yaratish: `node scripts/approval-packet.js --write`. Eskirgan yoki qo\'lda o\'zgartirilgan fayl `npm test` da xato beradi.';
const MEANING = '> **APPROVED ma\'nosi (egasi qarori Q-28b, 2026-12-08):** ichki shablonning APPROVED holati — "platforma egasi tomonidan manba bilan tekshirilgan". Har bir laboratoriya o\'z usulini baribir o\'zi verifikatsiya qiladi (ISO/IEC 17025:2017 §7.2.1.5 — (unverified): standart repoda yo\'q).';

const uz = v => (v && typeof v === 'object' ? T.tr(v, 'uz') : (v === null || v === undefined ? '' : String(v)));
/** Jadval katagi: `|` va satr uzilishi zararsizlantiriladi */
const cell = v => { const s = uz(v).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim(); return s === '' ? '—' : s; };
const code = v => (v === null || v === undefined || v === '' ? '—' : '`' + String(v).replace(/`/g, 'ˋ').replace(/\|/g, '\\|') + '`');
const table = (head, rows) => ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...rows.map(r => '| ' + r.join(' | ') + ' |')].join('\n');
const yesNo = list => (list.length ? 'yo\'q — ' + list.map(x => x.text).join('; ') : 'ha (avtomatik shartlar bajarilgan; checklist bandlarini egasi tasdiqlaydi)');
const MODE_KEY = { REGRESSION: 'regression', TOP_DOWN: 'topDown' };

/** Shablondagi formulalar: [{ label, raw, params }] (variantlar, qo'shimcha chiqishlar, oshkormas tenglamalar) */
function formulasOf(tpl) {
  const symbols = [...(tpl.inputs || []).map(i => i.symbol), ...(tpl.constants || []).map(c => c.symbol)];
  const out = [];
  if (tpl.implicit) (tpl.implicit.equations || []).forEach((eq, n) => out.push({ label: `tenglama ${n + 1}`, raw: eq, params: [...symbols, ...(tpl.implicit.unknowns || []).map(u => u.symbol)] }));
  else if (tpl.variants && tpl.variants.length) for (const v of tpl.variants) out.push({ label: `variant \`${v.id}\`${tpl.defaultVariant === v.id ? ' (standart)' : ''} — ${cell(v.title)}`, raw: v.formula, params: symbols });
  else if (tpl.model && tpl.model.formula) out.push({ label: 'model', raw: tpl.model.formula, params: symbols });
  (tpl.outputs || []).forEach(o => out.push({ label: `chiqish \`${o.symbol}\``, raw: o.formula, params: symbols }));
  return out.filter(f => String(f.raw || '').trim() !== '');
}

function summary(tpl) {
  const L = ['## 1. Xulosa', ''];
  const m = tpl.measurand || {};
  L.push(`- **O'lchanuvchi:** ${code(m.symbol)} — ${cell(m.name)}; birlik: ${code(m.unit)}`);
  if (tpl.description) L.push(`- **Tavsif:** ${cell(tpl.description)}`);
  if (tpl.sourceNote) L.push(`- **Manba izohi (\`sourceNote\`):** ${cell(tpl.sourceNote)}`);
  if (tpl.ref) L.push(`- **Havola (\`ref\`):** ${code(tpl.ref)}`);
  const fs_ = formulasOf(tpl);
  if (fs_.length) {
    L.push('', '### Formula', '', 'O\'qiladigan ko\'rinish — katalogdagi bilan bir xil funksiya (`formulaHTML`, dvigatelning `tokenize` orqali); manba matni o\'zgarmagan.', '');
    L.push(table(['Qayerda', 'O\'qiladigan ko\'rinish', 'Matn ekvivalenti', 'Manba matni (shablonda)'],
      fs_.map(f => [f.label, A.formulaReadable(f.raw, f.params).replace(/\|/g, '\\|'), code(A.formulaText(f.raw, f.params)), code(f.raw)])));
  }
  if (tpl.implicit) L.push('', '### Oshkormas model noma\'lumlari', '', table(['Belgi', 'Birlik', 'Boshlang\'ich qiymat y⁽⁰⁾'], (tpl.implicit.unknowns || []).map(u => [code(u.symbol), code(u.unit), u.start === undefined || u.start === null ? '— (foydalanuvchi kiritadi)' : code(u.start)])));
  if ((tpl.inputs || []).length) {
    L.push('', '### Kirishlar va birliklar', '', table(['Belgi', 'Nomi', 'Birlik', 'Turi', 'A tur usuli'],
      tpl.inputs.map(i => [code(i.symbol), cell(i.name), code(i.unit), cell(i.kind), i.typeA && i.typeA.method !== undefined ? String(i.typeA.method) : '—'])));
  }
  if ((tpl.constants || []).length) {
    L.push('', '### O\'zgarmaslar (`constants`)', '', table(['Belgi', 'Nomi', 'Birlik', 'Qiymat', 'Manba (`ref`)'],
      tpl.constants.map(c => [code(c.symbol), cell(c.name), code(c.unit), c.value === null || c.value === undefined ? '— (laboratoriya kiritadi)' : code(c.value), cell(c.ref)])));
  }
  if ((tpl.typeBSources || []).length) {
    L.push('', '### B tur manbalari', '', table(['ID', 'Kirish', 'Nomi', 'Taqsimot', 'Turi (`kind`)', '`includeByDefault`', 'Asbob / ulush'],
      tpl.typeBSources.map(s => [code(s.id), code(s.input), cell(s.name), code(s.distribution), cell(s.kind), s.includeByDefault === false ? '**false**' : 'true',
        s.instrument ? `${cell(s.instrument)}${s.share ? ' / ' + s.share : ''}${s.correlated === false ? ' (r = 0)' : ''}` : '—'])));
  }
  if ((tpl.correlations || []).length) {
    L.push('', '### Korrelyatsiyalar', '', table(['ID', 'Kirishlar', 'Umumiy asbob', '`split`', 'r'],
      tpl.correlations.map(c => [code(c.id), (c.inputs || []).map(code).join(', '), cell(c.sharedInstrument), cell(c.split), c.r === undefined ? '—' : code(c.r)])));
  } else if (!T.isRegression(tpl) && !T.isTopDown(tpl) && !T.isSpecial(tpl)) L.push('', '### Korrelyatsiyalar', '', 'Shablonda korrelyatsiya ko\'rsatilmagan.');
  const key = MODE_KEY[tpl.evaluationMode] || (T.isSpecial(tpl) ? 'special' : null);
  if (key && tpl[key]) L.push('', `### Rejim sozlamalari (\`${key}\`)`, '', '```json', JSON.stringify(tpl[key], null, 1), '```');
  return L;
}

function standardsSection(tpl) {
  const L = ['## 2. Standartlar', ''];
  const rows = [];
  (tpl.standards || []).forEach(s => rows.push(['asosiy', s]));
  (tpl.variants || []).forEach(v => (v.standards || []).forEach(s => rows.push([`variant \`${v.id}\``, s])));
  if (!rows.length) L.push('**Standart ko\'rsatilmagan — egasi kiritadi** (yozuvning `standards[]` ida; Q-28c: standartsiz shablon REVIEWED ga ham o\'tkazilmaydi).');
  else L.push(table(['Qayerda', 'Shifr', 'Nashr (yil)', 'Band'], rows.map(([w, s]) => [w, cell(s.code), s.edition === null || s.edition === undefined || String(s.edition).trim() === '' ? '**egasi kiritadi**' : cell(s.edition), s.clause ? cell(s.clause) : '— (egasi kiritadi)'])));
  return L;
}

function autoSection(tpl, ctx, pre) {
  const { check, beta, mpe, units, val, cases } = pre;
  const rows = [];
  const res = ok => (ok ? 'avtomatik — o\'tdi' : 'avtomatik — **o\'tmadi**');
  rows.push(['`checkTemplate` — xatolar', res(check.errors.length === 0), check.errors.length ? check.errors.map(cell).join('; ') : 'xato yo\'q']);
  rows.push(['`checkTemplate` — ogohlantirishlar', res(check.warnings.length === 0), check.warnings.length ? check.warnings.map(cell).join('; ') : 'ogohlantirish yo\'q']);
  const fl = mpe.flagged.map(s => `${code(s.id)} (kirish ${code(s.input)}${s.kind ? ', ' + s.kind : ''})`).join(', ');
  rows.push(['MPE tekshiruvi (`src/templates/mpe.js`) — kalibrlanayotgan asbob MPE si manba emas',
    res(!mpe.needsUut),
    !mpe.flagged.length ? 'MPE kalit so\'zli / `specification` turidagi manba yo\'q'
      : mpe.needsUut ? `soha — kalibrlash; belgili manbalar: ${fl}. Javob kerak: "qaysi kirish — kalibrlanayotgan asbob?" (yozuvda \`uutInput\`); o\'sha kirishga bog\'langan belgili manba bo\'lsa — yozuv rad etiladi`
        : `soha — sinov (kalibrlanayotgan asbob yo\'q); belgili manbalar o\'lchash vositalariga tegishli: ${fl} — egasi C1.8 da tasdiqlaydi`]);
  rows.push(['Birlik izchilligi', res(units.ok), units.ok ? 'o\'lchamlik xatosi, tanilmagan yoki ko\'rsatilmagan birlik yo\'q' : units.problems.map(cell).join('; ')]);
  rows.push(['"Manba bilan mos" holati (`templates/validation/builtin.json`)', res(val.status === 'verified'),
    val.status === 'verified' ? `verified — ${cell(val.source)}; ${cell(val.clause)}; Δ = ${val.relDiff}${val.known.length ? '; ma\'lum farq: ' + val.known.join(', ') : ''}` : `unverified (${val.reason})`]);
  rows.push(['Bog\'langan verified misollar (`scripts/lib/template-cases.js`)', res(cases.length > 0 && cases.every(c => c.status === 'verified')),
    cases.length ? cases.map(c => `${code(c.id)} — ${c.status || 'topilmadi'} (\`${c.file}\`)`).join('; ') : 'bog\'langan misol yo\'q']);
  const bs = A.basisFor(tpl, ctx);
  rows.push(['Verified misol asosi (Q-28d; yozuvning APPROVED qadami izohidan)', bs.basis && bs.data ? 'yozuvdan' : 'egasi kiritadi',
    cases.length ? `asos turi: ${bs.basis ? code(bs.basis) : '**egasi kiritadi**'}; ma'lumot: ${bs.data ? code(bs.data) : '**egasi kiritadi**'} — ruxsat etilgan: asos — ${A.BASIS_TYPES.map(code).join(' / ')}; ma'lumot — ${A.DATA_KINDS.map(code).join(' / ')}` : 'bog\'langan misol yo\'q — asos turini misol bog\'langach **egasi kiritadi**']);
  rows.push(['BETA rejim', res(!beta), beta ? `${tpl.evaluationMode} — BETA: **APPROVED mumkin emas (P19)**` : 'BETA emas']);
  return ['## 3. Avtomatik tekshiruvlar', '', table(['Tekshiruv', 'Natija', 'Tafsilot'], rows)];
}

function ownerSection(tpl, checklist, hash, ctx) {
  const L = ['## 4. Egasi to\'ldiradigan bandlar', '', 'Bandlar — [APPROVAL_CHECKLIST](../APPROVAL_CHECKLIST.md) dan (ID bilan). Har biri yozuvning `steps[].checklist` ida: `true` / `false` / `"n/a"`.', ''];
  const titles = { 1: '§1 — standartning amaldagi nashri (REVIEWED)', 2: '§2 — real hisob bilan solishtirish (APPROVED)', 3: '§3 — `verified` misol (APPROVED)', 4: '§4 — imzolar (APPROVED)' };
  for (const sec of [1, 2, 3, 4]) {
    L.push(`### ${titles[sec]}`, '', table(['ID', 'Band', 'Holat'], checklist.filter(i => i.section === sec).map(i => [i.id, cell(i.text), 'egasi tasdiqlaydi'])), '');
  }
  L.push('### Ochiq savollar', '');
  const qs = A.openQuestionsOf(tpl, ctx);
  if (!qs.length) L.push('Ochiq savol yo\'q.');
  else L.push(table(['ID', '`blocking`', 'Kim javob beradi', 'Savol', 'Javob'], qs.map(q => [q.id, q.blocking === true ? '**ha**' : 'yo\'q', cell(q.owner), cell(q.text), 'egasi yozadi'])));
  const draft = {
    schemaVersion: A.APPROVAL_FORMAT, templateId: tpl.id, templateVersion: tpl.version, templateHash: hash,
    ...(A.mpeInfo(tpl).needsUut ? { uutInput: '' } : {}),
    standards: [...new Set(A.allStandards(tpl).map(s => s.code))].map(c => ({ code: c, edition: '', clause: '' })),
    openQuestions: qs.map(q => ({ id: q.id, answer: { uz: '', ru: '', en: '' } })),
    steps: [{ to: 'REVIEWED', role: '', date: '', note: '', checklist: Object.fromEntries(A.stepItems(checklist, 'REVIEWED').map(i => [i.id, null])) }],
  };
  L.push('', '### Yozuv qoralamasi', '',
    `Egasi \`templates/approvals/${tpl.id}.json\` ga ko'chirib to'ldiradi (bo'sh satr va \`null\` — sxemadan o'tmaydi: to'ldirilmaguncha yozuv rad etiladi). \`role\` — **login yoki lavozim, F.I.Sh. emas**. APPROVED uchun \`verifiedCase\` va ikkinchi qadam (\`to: "APPROVED"\`, bandlar ${A.stepItems(checklist, 'APPROVED').map(i => i.id).join(', ')}) qo'shiladi; APPROVED qadamining \`note\` ida verified misol asosi yoziladi (Q-28d): \`asos: ${A.BASIS_TYPES.join(' | ')}; ma'lumot: ${A.DATA_KINDS.join(' | ')}\`; REVIEWED qo'llangach \`templateHash\` yangilangan paketdan olinadi.`,
    '', '```json', JSON.stringify(draft, null, 2), '```');
  return L;
}

function packet(entry, ctx, checklist) {
  const tpl = entry.tpl;
  const check = A.checkOf(tpl);
  const pre = { check, beta: A.isBeta(check), mpe: A.mpeInfo(tpl), units: A.unitInfo(tpl, check), val: A.validationOf(tpl, ctx), cases: A.linkedCases(tpl.id, ctx) };
  const hash = A.hashOf(tpl);
  const b = A.blockers(tpl, ctx, pre);
  const st = A.standardsState(tpl);
  const L = [`# Tasdiqlash paketi: ${tpl.id} — ${cell(tpl.title)}`, '', GENERATED, MEANING, '',
    table(['Maydon', 'Qiymat'], [
      ['Shablon', `\`templates/builtin/${entry.file}\``], ['Versiya', code(tpl.version)], ['Holat', `**${tpl.status}**`],
      ['Soha', `${cell(tpl.domain)} / ${cell(tpl.section)}`], ['Rejim', code(tpl.evaluationMode)],
      ['Kelib chiqishi', tpl.origin === 'example' ? 'namuna (`origin: example`)' : 'metodika shabloni'],
      ['`templateHash` (RFC 8785 → SHA-256)', code(hash)],
    ]), ''];
  L.push(...summary(tpl), '', ...standardsSection(tpl), '', ...autoSection(tpl, ctx, pre), '', ...ownerSection(tpl, checklist, hash, ctx), '', '## 5. Yakun', '');
  const reached = { REVIEWED: 1, APPROVED: 2, RETIRED: 2 }[tpl.status] || 0;
  L.push(`- **REVIEWED ga tayyor:** ${reached >= 1 ? 'bajarilgan (holat ' + tpl.status + ')' : yesNo(b.reviewed)}`);
  L.push(`- **APPROVED ga tayyor:** ${reached >= 2 ? 'bajarilgan (holat ' + tpl.status + ')' : yesNo(b.approved)}`);
  L.push('', 'Qo\'llash: `node scripts/approve-template.js ' + tpl.id + ' --dry-run`, so\'ng `--dry-run` siz. Holatni faqat egasi o\'zgartiradi.');
  return { id: tpl.id, text: L.join('\n') + '\n', row: { tpl, st, b, pre, reached } };
}

function readme(rows, ctx) {
  const linked = new Set(Object.values(ctx.links).flatMap(list => list.map(([id]) => id)));
  const first = rows.filter(r => linked.has(r.tpl.id));
  const L = ['# Ichki shablonlarni tasdiqlash paketlari', '', GENERATED, MEANING, '',
    'Oqim: **paket** (shu papka) → **yozuv** (`templates/approvals/<id>.json`, egasi to\'ldiradi) → **`node scripts/approve-template.js <id>`**. Tartib va rad etish sabablari — [APPROVAL_CHECKLIST §5](../APPROVAL_CHECKLIST.md). Tasdiqni faqat egasi qo\'yadi; nashr yillarini faqat egasi kiritadi (Q-28c: nashr yili yo\'q yoki standart ko\'rsatilmagan shablon REVIEWED ga ham o\'tkazilmaydi).', '',
    '## Birinchi nomzodlar (verified misolga bog\'langan shablonlar)', '',
    'Ro\'yxat `scripts/lib/template-cases.js` dan o\'qiladi. Bular APPROVED ga eng yaqin — yetishmayotgani quyida.', '',
    table(['ID', 'Nomi', 'Bog\'langan misollar', '"Manba bilan mos"', 'REVIEWED ga yetishmaydi', 'APPROVED ga yetishmaydi (qo\'shimcha)'], first.map(r => [
      `[${r.tpl.id}](${r.tpl.id}.md)`, cell(r.tpl.title), r.pre.cases.map(c => `${code(c.id)} (${c.status || 'topilmadi'})`).join(', '), r.pre.val.status,
      r.b.reviewed.length ? r.b.reviewed.map(x => x.text).join('; ') : '— (checklist C1.\\*)',
      r.b.approved.filter(x => !r.b.reviewed.includes(x)).length ? r.b.approved.filter(x => !r.b.reviewed.includes(x)).map(x => x.text).join('; ') : '— (checklist C2.\\*–C4.\\*, `verifiedCase`, ikki xil `role`)'])), '',
    'Eslatma: bog\'langan misol "verified" bo\'lishi avtomatik shart; misol platformadan mustaqil, manbasi kuzatiladigan hisob ekanini (C2.1, Q-28d) egasi tasdiqlaydi va asos turini (`standard-worked-example` / `lab-excel` / `manual`) hamda ma\'lumot turini (`real` / `namunaviy`) APPROVED qadami izohida yozadi; kirish ma\'lumotlari namunaviy bo\'lishi mumkin — masalan, termometr kuzatuvlari o\'quv namunasi (`tests/fixtures/README`).', '',
    '## Barcha shablonlar', '',
    table(['ID', 'Nomi', 'Soha', 'Holat', 'Nashr yili berilganmi', 'Ochiq savollar (shundan `blocking`)', 'Verified misol', 'APPROVED ga nima yetishmaydi'], rows.map(r => {
      const qs = A.openQuestionsOf(r.tpl, ctx);
      const all = A.allStandards(r.tpl);
      return [`[${r.tpl.id}](${r.tpl.id}.md)`, cell(r.tpl.title), `${cell(r.tpl.domain)} / ${cell(r.tpl.section)}`, r.tpl.status,
        r.st.none ? 'standart ko\'rsatilmagan' : r.st.missing.length ? `yo'q (${all.length - all.filter(s => s.edition === null || s.edition === undefined || String(s.edition).trim() === '').length} / ${all.length})` : 'ha',
        `${qs.length} (${qs.filter(q => q.blocking === true).length})`,
        r.pre.cases.length ? (r.pre.cases.every(c => c.status === 'verified') && r.pre.val.status === 'verified' ? 'bor' : 'bor (tasdiqlanmagan)') : 'yo\'q',
        r.reached >= 2 ? '—' : r.b.approved.length ? r.b.approved.map(x => x.text).join('; ') : 'checklist bandlari va yozuv (egasi)'];
    })), '',
    `Jami: ${rows.length} shablon; holatlar — ${['DRAFT', 'REVIEWED', 'APPROVED', 'RETIRED'].map(s => `${s}: ${rows.filter(r => r.tpl.status === s).length}`).join(', ')}.`];
  return L.join('\n') + '\n';
}

/** @returns {Record<string,string>} fayl nomi → matn (deterministik) */
function build(o = {}) {
  const ctx = A.context(o);
  const checklist = A.loadChecklist(ctx.checklistFile);
  const packets = A.loadTemplates(ctx.tplDir).map(e => packet(e, ctx, checklist));
  const files = {};
  for (const p of packets) files[p.id + '.md'] = p.text;
  files['README.md'] = readme(packets.map(p => p.row), ctx);
  return files;
}

/** Papka va kutilgan fayllar farqi: [{ file, problem }] */
function diff(files, dir = OUT_DIR) {
  const out = [];
  const have = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')) : [];
  for (const [f, t] of Object.entries(files)) {
    if (!have.includes(f)) out.push({ file: f, problem: 'yo\'q' });
    else if (fs.readFileSync(path.join(dir, f), 'utf8') !== t) out.push({ file: f, problem: 'eskirgan yoki qo\'lda o\'zgartirilgan' });
  }
  for (const f of have) if (!(f in files)) out.push({ file: f, problem: 'ortiqcha (shablon yo\'q)' });
  return out;
}

if (require.main === module) {
  const files = build();
  if (process.argv.includes('--write')) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const f of fs.readdirSync(OUT_DIR).filter(x => x.endsWith('.md'))) if (!(f in files)) fs.unlinkSync(path.join(OUT_DIR, f));
    for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(OUT_DIR, f), t);
    console.log(`yozildi: docs/templates/approval/ — ${Object.keys(files).length} fayl`);
  }
  const d = diff(files);
  if (process.argv.includes('--check') && d.length) {
    console.error('XATO: docs/templates/approval/ eskirgan — node scripts/approval-packet.js --write');
    for (const x of d) console.error(`  ${x.file}: ${x.problem}`);
    process.exit(1);
  }
  if (!process.argv.includes('--write')) console.log(d.length ? `farq: ${d.length} fayl` : 'paketlar yangi');
}
module.exports = { build, diff, formulasOf, OUT_DIR };
