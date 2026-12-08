/* P28 (egasi qarori 2026-12-08): tasdiqlash paketlari — docs/templates/approval/<id>.md + README.md.
   Avtomatik fayllar (RTM.md kabi): eskirgan yoki qo'lda o'zgartirilgan paket — xato. Formula qayta tahlil qilinmaydi:
   o'qiladigan ko'rinish — formulaHTML; matn ekvivalenti dvigatelning tokenize natijasi bilan mos. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { build, diff, formulasOf, OUT_DIR } = require('../../scripts/approval-packet.js');
const A = require('../../scripts/lib/approval.js');
const LINKS = require('../../scripts/lib/template-cases.js');
const { tokenize, splitFormula, FUNCS, FUNCS2 } = require('../../src/engine/parser.js');
const { formulaHTML, identHTML } = require('../../src/ui/tpl/formula.js');
const { escHtml } = require('../../src/ui/escape.js');
const { templates, byId, ROOT } = require('../templates/lib.js');
const { approvalRecords, expectedStatus } = require('../tools/expected-status.js');

const records = approvalRecords();
const ctx = A.context();

const files = build();
const checklist = A.loadChecklist(path.join(ROOT, 'docs/templates/APPROVAL_CHECKLIST.md'));

test('paketlar yangi (--check): har shablon uchun fayl + README; ortiqcha fayl yo\'q; chiqish deterministik', () => {
  assert.deepEqual(diff(files), [], 'eskirgan — `node scripts/approval-packet.js --write`');
  assert.deepEqual(Object.keys(files).sort(), [...templates.map(x => x.tpl.id + '.md'), 'README.md'].sort());
  assert.equal(templates.length, 45);
  assert.deepEqual(fs.readdirSync(OUT_DIR).sort(), Object.keys(files).sort());
  assert.deepEqual(build(), files);
  for (const t of Object.values(files)) { assert.match(t, /AVTOMATIK YARATILGAN — qo'lda tahrirlanmaydi/); assert.doesNotMatch(t, /\b20\d\d-\d\d-\d\dT/, 'yaratilgan vaqt yozilmaydi'); }
  // qo'lda tahrir aniqlanadi
  const edited = { ...files, 'T-01.md': files['T-01.md'].replace('DRAFT', 'APPROVED') };
  assert.notDeepEqual(edited, files);
});

test('har paketda: xesh, standartlar, avtomatik tekshiruvlar, checklist ID lari, ochiq savollar, yakuniy satrlar, Q-28b ma\'nosi', () => {
  for (const { tpl } of templates) {
    const t = files[tpl.id + '.md'];
    assert.ok(t.includes('`' + A.hashOf(tpl) + '`'), tpl.id + ': templateHash');
    for (const h of ['## 1. Xulosa', '## 2. Standartlar', '## 3. Avtomatik tekshiruvlar', '## 4. Egasi to\'ldiradigan bandlar', '### Ochiq savollar', '## 5. Yakun']) assert.ok(t.includes(h), tpl.id + ': ' + h);
    for (const i of checklist) assert.ok(t.includes(`| ${i.id} | `), tpl.id + ': ' + i.id);
    assert.match(t, /- \*\*REVIEWED ga tayyor:\*\* (ha|yo'q — .+|bajarilgan \(holat \w+\))/); assert.match(t, /- \*\*APPROVED ga tayyor:\*\* (ha|yo'q — .+|bajarilgan \(holat \w+\))/);
    assert.match(t, /platforma egasi tomonidan manba bilan tekshirilgan/); assert.match(t, /§7\.2\.1\.5 — \(unverified\)/);
    assert.equal((t.match(/avtomatik — (o'tdi|\*\*o'tmadi\*\*)/g) || []).length, 7, tpl.id + ': 7 ta avtomatik tekshiruv');
    assert.match(t, /\| Verified misol asosi \(Q-28d[^\n]*\| (egasi kiritadi|yozuvdan) \|/, tpl.id + ': asos turi satri');
    assert.match(t, /asos: standard-worked-example \| lab-excel \| manual; ma'lumot: real \| namunaviy/, tpl.id + ': yozuv qoralamasi yo\'riqnomasida asos turi');
    for (const q of A.openQuestionsOf(tpl, ctx)) assert.ok(t.includes(`| ${q.id} | ${q.blocking === true ? '**ha**' : 'yo\'q'} |`), tpl.id + ': ' + q.id);
    for (const s of A.allStandards(tpl)) assert.ok(t.includes(s.code), tpl.id + ': ' + s.code);
    for (const s of tpl.typeBSources || []) assert.ok(t.includes('| `' + s.id + '` | `' + s.input + '` |'), tpl.id + ': manba ' + s.id);
    for (const i of tpl.inputs || []) assert.ok(t.includes('| `' + i.symbol + '` | '), tpl.id + ': kirish ' + i.symbol);
  }
});

test('nashr yili: egasi bermagan joyda "egasi kiritadi" — paket nashr yilini o\'ylab topmaydi (Q-28c)', () => {
  for (const { tpl } of templates) {
    const t = files[tpl.id + '.md'];
    const st = A.standardsState(tpl);
    if (st.none) { assert.match(t, /Standart ko'rsatilmagan — egasi kiritadi/, tpl.id); assert.match(t, /REVIEWED ga tayyor:\*\* yo'q — .*standart ko'rsatilmagan/, tpl.id); }
    else if (st.missing.length) { assert.match(t, /\*\*egasi kiritadi\*\*/, tpl.id); assert.match(t, /REVIEWED ga tayyor:\*\* yo'q — .*nashr yili yo'q/, tpl.id); }
    const sec = t.slice(t.indexOf('## 2. Standartlar'), t.indexOf('## 3. Avtomatik'));
    const years = (sec.match(/\| (\d{4}) \|/g) || []).length;
    assert.equal(years, A.allStandards(tpl).filter(s => /^\d{4}$/.test(String(s.edition || ''))).length, tpl.id + ': jadvaldagi yillar faqat shablondan');
  }
  if (!records['T-19']) assert.match(files['T-19.md'], /Standart ko'rsatilmagan/);
  if (!records['MV-01']) assert.match(files['MV-01.md'], /REVIEWED ga tayyor:\*\* ha/);
});

test('BETA (mikrobiologiya) — "APPROVED mumkin emas (P19)"; MPE: kalibrlashda uutInput so\'raladi, sinovda — C1.8', () => {
  assert.match(files['SP-03.md'], /BETA: \*\*APPROVED mumkin emas \(P19\)\*\*/);
  assert.match(files['SP-03.md'], /APPROVED ga tayyor:\*\* yo'q — .*BETA rejim — APPROVED mumkin emas \(P19\)/);
  assert.equal(templates.filter(x => /BETA: \*\*APPROVED mumkin emas/.test(files[x.tpl.id + '.md'])).length, 1);
  assert.match(files['legacy-density.md'], /MPE tekshiruvi[^\n]*\*\*o'tmadi\*\*[^\n]*uutInput/);
  assert.match(files['legacy-density.md'], /"uutInput": ""/);
  assert.match(files['T-02.md'], /MPE tekshiruvi[^\n]*avtomatik — o'tdi[^\n]*C1\.8/);
  assert.doesNotMatch(files['T-02.md'], /"uutInput"/);
});

test('formula: o\'qiladigan ko\'rinish = formulaHTML; matn ekvivalenti dvigatelning tokenize natijasi bilan mos', () => {
  const strip = v => identHTML(v, s => s).replace(/<\/?sub>/g, '');
  const words = src => (String(src).replace(/[×·∙⋅]/g, '*').replace(/[÷:]/g, '/').replace(/[−–—]/g, '-').replace(/[²³]/g, '^').match(/[^\s+\-*/^()=.,;√0-9][^\s+\-*/^()=,;√]*/g) || [])
    .filter(w => { const l = w.toLowerCase(); return !FUNCS[l] && !FUNCS2[l] && l !== 'pi' && l !== 'e' && w !== 'π'; });
  const toks = src => { const e = splitFormula(src).expr; return tokenize(e.replace(/π/g, 'pi'), words(e)).map(k => (k.t === 'var' ? 'var:' + strip(k.v) : k.t + ':' + (k.v === undefined ? '' : k.v))); };
  let n = 0;
  for (const { tpl } of templates) {
    const t = files[tpl.id + '.md'];
    for (const f of formulasOf(tpl)) {
      const html = formulaHTML(f.raw, { esc: escHtml, params: f.params });
      assert.equal(A.formulaReadable(f.raw, f.params), html);
      assert.ok(t.includes(html.replace(/\|/g, '\\|')), `${tpl.id}: o'qiladigan ko'rinish — ${f.raw}`);
      assert.ok(t.includes('`' + f.raw.replace(/\|/g, '\\|') + '`'), `${tpl.id}: manba matni aynan — ${f.raw}`);
      const text = A.formulaText(f.raw, f.params);
      assert.doesNotMatch(text, /<|&\w+;/, 'matn ekvivalentida teg yo\'q');
      assert.deepEqual(toks(text), toks(f.raw), `${tpl.id}: tokenlar mos — ${f.raw} ↔ ${text}`);
      n++;
    }
  }
  assert.ok(n >= 40, 'formulalar soni: ' + n);
  assert.equal(A.formulaText('σ = F / (pi * d0^2 / 4)', ['F', 'd0']), 'σ = F / (π · d0^2 / 4)');
});

test('README: birinchi nomzodlar — template-cases.js dan (taxminsiz); umumiy jadvalda har shablon; holatlar soni', () => {
  const r = files['README.md'];
  const linked = [...new Set(Object.values(LINKS).flatMap(list => list.map(([id]) => id)))];
  assert.deepEqual(linked.sort(), ['SP-04', 'legacy-density', 'legacy-gas_analyzer', 'legacy-thermometer']);
  const first = r.slice(r.indexOf('## Birinchi nomzodlar'), r.indexOf('## Barcha shablonlar'));
  assert.deepEqual((first.match(/^\| \[([^\]]+)\]/gm) || []).map(x => x.slice(3, -1)).sort(), linked);
  const all = r.slice(r.indexOf('## Barcha shablonlar'));
  assert.deepEqual((all.match(/^\| \[([^\]]+)\]/gm) || []).map(x => x.slice(3, -1)), templates.map(x => x.tpl.id));
  for (const { tpl } of templates) assert.ok(all.includes(`| [${tpl.id}](${tpl.id}.md) | `), tpl.id);
  // holatlar — templates/approvals/*.json dan (Q-28d): yozuv yo'q — DRAFT; bor — oxirgi qadam
  const n = st => templates.filter(x => expectedStatus(x.tpl.id, records) === st).length;
  assert.ok(r.includes(`Jami: 45 shablon; holatlar — DRAFT: ${n('DRAFT')}, REVIEWED: ${n('REVIEWED')}, APPROVED: ${n('APPROVED')}, RETIRED: 0.`));
  for (const { tpl } of templates) {
    assert.equal(tpl.status, expectedStatus(tpl.id, records), tpl.id);
    assert.ok(new RegExp(`\\| \\[${tpl.id}\\]\\(${tpl.id}\\.md\\) \\|[^\\n]*\\| ${tpl.status} \\|`).test(all), tpl.id + ': jadvalda holat');
    assert.ok(files[tpl.id + '.md'].includes(`| Holat | **${tpl.status}** |`), tpl.id + ': paketda holat');
  }
  if (!records['SP-04']) { assert.match(all, /\| \[SP-04\]\(SP-04\.md\) \|[^\n]*\| 3 \(1\) \| bor \|/); assert.match(first, /\[SP-04\][^\n]*yopilmagan `blocking` savol: P1/); }
  if (!records['T-01']) assert.match(all, /\| \[T-01\]\(T-01\.md\) \|[^\n]*\| yo'q \(0 \/ 3\) \| 2 \(0\) \| yo'q \|/);
  if (!records['MV-01']) assert.match(all, /\| \[MV-01\]\(MV-01\.md\) \|[^\n]*\| ha \| 0 \(0\) \| yo'q \|/);
  assert.match(r, /C2\.1, Q-28d/);
});

test('Q-28d: SP-04 paketida blocking savol P1 (G1 fixture — egasi tekshiradi); C2.1 matni; yozuvdan faqat asos turi o\'qiladi; hujjatlar oqimni tasvirlaydi', () => {
  if (!records['SP-04']) {
    const sp = files['SP-04.md'];
    assert.match(sp, /\| P1 \| \*\*ha\*\* \| egasi \| [^\n]*tests\/fixtures\/iso20914\/G1\.json[^\n]*\| egasi yozadi \|/);
    assert.match(sp, /"id": "P1"/);
    assert.match(sp, /REVIEWED ga tayyor:\*\* yo'q — [^\n]*yopilmagan `blocking` savol: P1/);
  }
  assert.equal(templates.filter(x => /\| P1 \| /.test(files[x.tpl.id + '.md'])).length, records['SP-04'] ? 0 : 1, 'P1 faqat SP-04 paketida');
  const c21 = checklist.find(i => i.id === 'C2.1').text;
  for (const w of ['Platformadan mustaqil, manbasi kuzatiladigan hisob bilan solishtirilgan', 'laboratoriya Excel\'i', 'standartning ishlangan misoli', 'qo\'lda qilingan hisob', 'kirish ma\'lumotlari namunaviy bo\'lishi mumkin', 'standard-worked-example | lab-excel | manual', 'real | namunaviy', 'Q-28d']) assert.ok(c21.includes(w), 'C2.1: ' + w);
  // paket generatori yozuvni o'zi o'qimaydi — faqat kutubxonaning basisFor() orqali (asos turi uchun)
  const src = fs.readFileSync(path.join(ROOT, 'scripts/approval-packet.js'), 'utf8');
  assert.doesNotMatch(src, /approvalsDir|recordOf/);
  assert.match(src, /A\.basisFor\(tpl, ctx\)/);
  const doc = fs.readFileSync(path.join(ROOT, 'docs/templates/APPROVAL_CHECKLIST.md'), 'utf8');
  for (const s of ['approval-packet.js', 'approve-template.js', 'templates/approvals/', 'uc-approval/1', 'F.I.Sh. emas', 'Q-28a', 'Q-28b', 'Q-28c', 'Q-28d', 'basis_missing', 'approval-questions.js']) assert.ok(doc.includes(s), 'APPROVAL_CHECKLIST: ' + s);
  assert.match(fs.readFileSync(path.join(ROOT, 'docs/TEMPLATE_GUIDE.md'), 'utf8'), /templates\/approval\/README\.md/);
  // har rad etish kodi hujjatda
  const lib = fs.readFileSync(path.join(ROOT, 'scripts/lib/approval.js'), 'utf8');
  for (const c of new Set([...lib.matchAll(/bad\('([a-z_]+)'/g)].map(m => m[1]))) assert.ok(doc.includes('`' + c + '`'), 'hujjatda rad kodi: ' + c);
});
