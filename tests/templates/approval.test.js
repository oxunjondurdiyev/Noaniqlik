/* P28 (egasi qarori 2026-12-08): ichki shablonlarni tasdiqlash yozuvi (uc-approval/1) va scripts/approve-template.js.
   Tasdiqni egasi qo'yadi — testlar FAQAT VAQTINCHALIK NUSXADA ishlaydi: repodagi templates/builtin/ o'zgarmasligi oxirida tekshiriladi.
   Holat faqat interpreter.js::transition() orqali o'zgaradi; har bir rad etish sababi alohida tekshiriladi (hech narsa yozilmaydi).
   Q-28d (2026-12-08): testlar MUZLATILGAN DRAFT nusxalardan boshlanadi (tests/templates/fixtures/approval/builtin/) — repodagi shablon
   egasi tomonidan tasdiqlangach ham o'zgarmaydi; repodagi shablonlarning KUTILGAN holati templates/approvals/*.json dan olinadi. */
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const A = require('../../scripts/lib/approval.js');
const { approve } = require('../../scripts/approve-template.js');
const { validate } = require('../../src/templates/validator.js');
const T = require('../../src/templates/interpreter.js');
const { ROOT, TPL_DIR, byId: repoById } = require('./lib.js');
const { approvalRecords, expectedStatus } = require('../tools/expected-status.js');

const FIX_DIR = path.join(__dirname, 'fixtures/approval/builtin');
const byId = Object.fromEntries(A.loadTemplates(FIX_DIR).map(x => [x.tpl.id, x.tpl]));

const schema = A.readJSON(path.join(ROOT, 'schemas/approval.schema.json'));
const checklist = A.loadChecklist(path.join(ROOT, 'docs/templates/APPROVAL_CHECKLIST.md'));
const ids = to => A.stepItems(checklist, to).map(i => i.id);
const allTrue = to => Object.fromEntries(ids(to).map(k => [k, true]));
const snapshot = dir => Object.fromEntries(fs.readdirSync(dir).sort().map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
const REPO_SNAPSHOT = snapshot(TPL_DIR);
const REPO_BEFORE = snapshot(FIX_DIR);   // vaqtinchalik nusxa shundan olinadi
const tmpDirs = [];
after(() => { for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true }); });

/** "Manba bilan mos" fayli nusxasi: muzlatilgan nusxalar xeshi bilan (repodagi shablon tasdiqlangach xeshi o'zgaradi) */
const VALIDATION = (() => {
  const vf = A.readJSON(path.join(ROOT, 'templates/validation/builtin.json'));
  for (const r of vf.records) if (byId[r.templateId]) r.templateHash = A.hashOf(byId[r.templateId]);
  return vf;
})();

/** Vaqtinchalik nusxa: muzlatilgan DRAFT nusxalar → tmp/builtin, yozuvlar → tmp/approvals */
function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-approval-'));
  tmpDirs.push(dir);
  const tplDir = path.join(dir, 'builtin'), approvalsDir = path.join(dir, 'approvals');
  fs.cpSync(FIX_DIR, tplDir, { recursive: true });
  fs.mkdirSync(approvalsDir);
  const validationFile = path.join(dir, 'validation.json');
  fs.writeFileSync(validationFile, JSON.stringify(VALIDATION));
  const put = rec => fs.writeFileSync(path.join(approvalsDir, rec.templateId + '.json'), JSON.stringify(rec, null, 2));
  const run = (id, o = {}) => approve({ id, tplDir, approvalsDir, validationFile, ...o });
  const read = id => A.loadTemplates(tplDir).find(x => x.tpl.id === id).tpl;
  return { tplDir, approvalsDir, validationFile, put, run, read };
}
const step = (to, role, extra = {}) => ({ to, role, date: to === 'REVIEWED' ? '2026-12-10' : '2026-12-11', note: 'Sinov yozuvi: ' + to + ' qadami' + (to === 'APPROVED' ? '. asos: lab-excel; ma\'lumot: namunaviy' : ''), checklist: allTrue(to), ...extra });
/** To'g'ri yozuv qoralamasi (shablonning joriy xeshi bilan) */
const record = (id, extra = {}) => ({
  schemaVersion: 'uc-approval/1', templateId: id, templateVersion: byId[id].version, templateHash: A.hashOf(byId[id]),
  standards: [], openQuestions: [], steps: [step('REVIEWED', 'sifat-menejeri')], ...extra,
});
const std = id => [...new Set(A.allStandards(byId[id]).map(s => s.code))].map(code => ({ code, edition: '2099', clause: '5.1' }));
const answers = id => (byId[id].openQuestions || []).map(q => ({ id: q.id, answer: { uz: 'Sinov javobi', ru: 'Тестовый ответ', en: 'Test answer' } }));
const DENSITY = () => record('legacy-density', {
  uutInput: '@none', standards: [{ code: 'TEST-STD', edition: '2099' }], verifiedCase: 'excel-density',
  steps: [step('REVIEWED', 'sifat-menejeri'), step('APPROVED', 'laboratoriya-rahbari')],
});
const codes = r => r.reasons.map(x => x.code);

test('checklist bandlari barqaror ID ga ega (C1.* … C4.*), takrorlanmaydi; qadamlar: REVIEWED — C1, APPROVED — C2–C4', () => {
  assert.ok(checklist.length >= 18);
  assert.deepEqual([...new Set(checklist.map(i => i.section))], [1, 2, 3, 4]);
  for (const sec of [1, 2, 3, 4]) assert.deepEqual(checklist.filter(i => i.section === sec).map(i => i.id), checklist.filter(i => i.section === sec).map((_, n) => `C${sec}.${n + 1}`), 'ID lar ketma-ket');
  assert.deepEqual(A.STEP_SECTIONS, { REVIEWED: [1], APPROVED: [2, 3, 4] });
  assert.ok(ids('REVIEWED').includes('C1.8') && ids('APPROVED').includes('C4.1'));
});

test('sxema uc-approval/1: namuna (_example.json) va to\'g\'ri yozuv o\'tadi; namuna haqiqiy shablonga bog\'lanmagan', () => {
  const ex = A.readJSON(path.join(ROOT, 'templates/approvals/_example.json'));
  assert.deepEqual(validate(schema, ex).errors, []);
  assert.equal(byId[ex.templateId], undefined, 'namuna haqiqiy shablon ID sini ishlatmaydi');
  assert.deepEqual(Object.keys(ex.steps[0].checklist), ids('REVIEWED'), 'namunada REVIEWED bandlari to\'liq');
  assert.deepEqual(Object.keys(ex.steps[1].checklist), ids('APPROVED'), 'namunada APPROVED bandlari to\'liq');
  assert.equal(validate(schema, DENSITY()).valid, true);
  assert.ok(fs.readdirSync(path.join(ROOT, 'templates/approvals')).includes('_example.json'));
  assert.deepEqual(A.basisOf(ex.steps[1].note), { basis: 'lab-excel', data: 'namunaviy' }, 'namunada asos turi yozilgan (Q-28d)');
});

test('sxema: noto\'g\'ri yozuvlar rad etiladi (F.I.Sh. / email o\'rniga rol; nashr bo\'sh; noma\'lum maydon; checklist qiymati)', () => {
  const bad = (mut, why) => { const r = DENSITY(); mut(r); assert.equal(validate(schema, r).valid, false, why); };
  bad(r => { r.schemaVersion = 'uc-approval/2'; }, 'format');
  bad(r => { delete r.templateHash; }, 'templateHash majburiy');
  bad(r => { r.templateHash = 'abc'; }, 'xesh — 64 hex');
  bad(r => { r.steps[0].role = 'someone@example.test'; }, 'role — email emas');
  bad(r => { r.steps[0].role = ''; }, 'role bo\'sh');
  bad(r => { r.steps[0].date = '10.12.2026'; }, 'sana YYYY-MM-DD');
  bad(r => { r.steps[0].note = 'qisqa'; }, 'izoh ≥ 10 belgi');
  bad(r => { r.steps[0].to = 'RETIRED'; }, 'faqat REVIEWED / APPROVED');
  bad(r => { r.steps[0].checklist['C1.1'] = 'yes'; }, 'checklist: true | false | "n/a"');
  bad(r => { r.steps[0].checklist.foo = true; }, 'checklist kaliti C<n>.<n>');
  bad(r => { r.standards[0].edition = ''; }, 'nashr bo\'sh bo\'lmaydi');
  bad(r => { r.standards[0].labCount = 3; }, 'standartda noma\'lum maydon');
  bad(r => { r.fullName = 'x'; }, 'noma\'lum maydon (shaxsiy ma\'lumot qo\'shilmaydi)');
  bad(r => { r.openQuestions = [{ id: 'Q1', answer: { uz: 'a' } }]; }, 'javob uch tilda');
  bad(r => { r.steps = []; }, 'kamida bitta qadam');
  assert.match(schema.properties.steps.items.properties.role.description, /LOGIN YOKI LAVOZIM.*F\.I\.Sh\./, 'taqiq maydon tavsifida yozilgan');
});

test('muvaffaqiyatli REVIEWED (vaqtinchalik nusxada): holat transition() yozgandek; nashr / band standards[] ga', () => {
  const s = sandbox();
  s.put(record('T-01', { standards: std('T-01'), openQuestions: answers('T-01') }));
  const before = s.read('T-01');
  const r = s.run('T-01');
  assert.deepEqual([r.ok, r.written, r.from, r.to, r.applied], [true, true, 'DRAFT', 'REVIEWED', ['REVIEWED']], JSON.stringify(r.reasons));
  const t = s.read('T-01');
  // transition() ning o'zi bilan aynan bir xil natija (standartlar va javoblar qo'llangan nusxadan)
  const exp = A.readJSON(path.join(FIX_DIR, 'T-01.json'));
  A.applyStandards(exp, std('T-01')); A.applyAnswers(exp, answers('T-01'));
  assert.deepEqual(t, T.transition(exp, 'REVIEWED', { by: 'sifat-menejeri', at: '2026-12-10', note: 'Sinov yozuvi: REVIEWED qadami' }).template);
  assert.deepEqual(t.history.at(-1), { at: '2026-12-10', status: 'REVIEWED', version: before.version, by: 'sifat-menejeri', note: 'Sinov yozuvi: REVIEWED qadami' });
  assert.equal(t.locked, undefined, 'REVIEWED da qulf yo\'q');
  assert.ok(A.allStandards(t).every(x => x.edition === '2099' && x.clause === '5.1'));
  assert.equal(t.openQuestions, undefined, 'javob berilgan savollar olinadi');
  for (const l of ['uz', 'ru', 'en']) assert.match(t.sourceNote[l], /\[Q1\] .+ — /, 'javob sourceNote ga ko\'chirilgan (' + l + ')');
  assert.ok(t.sourceNote.uz.startsWith(before.sourceNote.uz), 'avvalgi izoh saqlangan');
  // transition() yozadigan maydonlar + standards / sourceNote / openQuestions dan boshqa hech narsa o'zgarmagan
  const changed = [...new Set([...Object.keys(before), ...Object.keys(t)])].filter(k => JSON.stringify(before[k]) !== JSON.stringify(t[k])).sort();
  assert.deepEqual(changed, ['history', 'openQuestions', 'sourceNote', 'standards', 'status', 'updatedAt']);
  assert.equal(T.checkTemplate(t, A.readJSON(path.join(ROOT, 'schemas/methodology.schema.json')), { builtin: true }).valid, true);
  // faqat shu shablon fayli o'zgargan
  const now = snapshot(s.tplDir);
  assert.deepEqual(Object.keys(now).filter(f => now[f] !== REPO_BEFORE[f]), ['T-01.json']);
});

test('muvaffaqiyatli APPROVED: ikki qadam bitta yozuvda (DRAFT → REVIEWED → APPROVED); qulf; `after` chaqiriladi', () => {
  const s = sandbox();
  s.put(DENSITY());
  let called = null;
  const r = s.run('legacy-density', { after: f => { called = f; } });
  assert.deepEqual([r.ok, r.written, r.to, r.applied], [true, true, 'APPROVED', ['REVIEWED', 'APPROVED']], JSON.stringify(r.reasons));
  assert.equal(called, path.join(s.tplDir, 'legacy-density.json'));
  const t = s.read('legacy-density');
  assert.equal(t.status, 'APPROVED');
  assert.deepEqual(t.locked, T.DEFAULT_LOCKED);
  assert.deepEqual(t.history.slice(-2).map(h => [h.status, h.by, h.at]), [['REVIEWED', 'sifat-menejeri', '2026-12-10'], ['APPROVED', 'laboratoriya-rahbari', '2026-12-11']]);
  assert.deepEqual(t.standards, [{ code: 'TEST-STD', edition: '2099' }], 'shablonda yo\'q standart qo\'shiladi');
  assert.equal(t.uutInput, undefined, 'uutInput shablonga yozilmaydi');
  assert.equal(t.verifiedCase, undefined, 'verifiedCase shablonga yozilmaydi');
  // qo'llangan yozuv ikkinchi marta qo'llanmaydi
  const again = s.run('legacy-density');
  assert.equal(again.ok, false); assert.ok(codes(again).includes('hash_mismatch'));
});

test('ikki bosqichda: avval REVIEWED, keyin yangi xesh bilan APPROVED; tekshiruvchi roli tarixdan olinadi (Q-28a)', () => {
  const s = sandbox();
  const r1 = DENSITY(); r1.steps = [r1.steps[0]]; delete r1.verifiedCase;
  s.put(r1);
  assert.equal(s.run('legacy-density').to, 'REVIEWED');
  const rev = s.read('legacy-density');
  const r2 = { ...DENSITY(), templateHash: A.hashOf(rev), steps: [step('APPROVED', 'Sifat-Menejeri ')] };
  s.put(r2);
  // CLI birinchi qadamdan keyin templates/validation/builtin.json ni qayta yaratadi; nusxada — yangi xeshli nusxa bilan almashtiriladi
  assert.deepEqual(codes(s.run('legacy-density')), ['same_role', 'validation_not_verified'], 'validatsiya fayli eskirgan bo\'lsa — rad');
  const vf = JSON.parse(JSON.stringify(VALIDATION));
  vf.records.filter(x => x.templateId === 'legacy-density').forEach(x => { x.templateHash = A.hashOf(rev); });
  const validationFile = path.join(s.approvalsDir, '_validation.json');
  fs.writeFileSync(validationFile, JSON.stringify(vf));
  assert.deepEqual(codes(s.run('legacy-density', { validationFile })), ['same_role'], 'bir xil rol (katta-kichik harf, bo\'shliq farqi hisobga olinmaydi)');
  s.put({ ...r2, steps: [step('APPROVED', 'laboratoriya-rahbari')] });
  const r = s.run('legacy-density', { validationFile });
  assert.deepEqual([r.ok, r.from, r.to], [true, 'REVIEWED', 'APPROVED'], JSON.stringify(r.reasons));
});

test('--dry-run hech narsa yozmaydi (muvaffaqiyatli yozuvda ham)', () => {
  const s = sandbox();
  s.put(DENSITY());
  let called = false;
  const r = s.run('legacy-density', { dryRun: true, after: () => { called = true; } });
  assert.deepEqual([r.ok, r.written, r.to, called], [true, false, 'APPROVED', false]);
  assert.deepEqual(snapshot(s.tplDir), REPO_BEFORE);
});

/* Har bir rad etish sababi: aniq kod, hech narsa yozilmaydi */
const REJECTS = [
  ['record_not_found — yozuv yo\'q', 'T-01', null, ['record_not_found']],
  ['template_not_found — yozuv bor, shablon yo\'q (namuna yozuvi)', 'EXAMPLE-00', () => A.readJSON(path.join(ROOT, 'templates/approvals/_example.json')), ['template_not_found']],
  ['schema — sxemaga mos emas', 'T-01', () => { const r = record('T-01', { standards: std('T-01') }); r.steps[0].role = 'x@y.test'; return r; }, ['schema']],
  ['hash_mismatch — templateHash mos emas', 'MV-01', () => record('MV-01', { templateHash: 'f'.repeat(64) }), ['hash_mismatch']],
  ['version_mismatch', 'MV-01', () => record('MV-01', { templateVersion: '9.9.9' }), ['version_mismatch']],
  ['blocking_open — blocking savol yopilmagan', 'T-03', () => record('T-03', { standards: std('T-03'), openQuestions: answers('T-03').filter(a => a.id !== byId['T-03'].openQuestions.find(q => q.blocking).id) }), ['blocking_open']],
  ['question_unknown — shablonda yo\'q savolga javob', 'MV-01', () => record('MV-01', { openQuestions: [{ id: 'Q9', answer: { uz: 'a', ru: 'b', en: 'c' } }] }), ['question_unknown']],
  ['edition_missing — REVIEWED da birorta nashr bo\'sh (Q-28c)', 'T-01', () => record('T-01', { standards: std('T-01').slice(1) }), ['edition_missing']],
  ['no_standards — standart ko\'rsatilmagan (T-19, Q-28c)', 'T-19', () => record('T-19'), ['no_standards']],
  ['checklist_false — false band', 'MV-01', () => { const r = record('MV-01'); r.steps[0].checklist['C1.2'] = false; return r; }, ['checklist_false']],
  ['checklist_incomplete — band to\'ldirilmagan', 'MV-01', () => { const r = record('MV-01'); delete r.steps[0].checklist['C1.8']; return r; }, ['checklist_incomplete']],
  ['checklist_unknown — hujjatda yo\'q band', 'MV-01', () => { const r = record('MV-01'); r.steps[0].checklist['C9.9'] = true; return r; }, ['checklist_unknown']],
  ['bad_transition — DRAFT → APPROVED (NEXT ga zid)', 'legacy-density', () => { const r = DENSITY(); r.steps = [r.steps[1]]; return r; }, ['bad_transition']],
  ['bad_transition — qadamlar teskari tartibda', 'legacy-density', () => { const r = DENSITY(); r.steps.reverse(); return r; }, ['bad_transition']],
  ['same_role — tekshiruvchi va tasdiqlovchi bir xil (Q-28a)', 'legacy-density', () => { const r = DENSITY(); r.steps[1].role = r.steps[0].role; return r; }, ['same_role']],
  ['uut_required — kalibrlashda uutInput yo\'q', 'legacy-density', () => { const r = DENSITY(); delete r.uutInput; return r; }, ['uut_required']],
  ['uut_unknown — noma\'lum kirish', 'legacy-density', () => ({ ...DENSITY(), uutInput: 'zzz' }), ['uut_unknown']],
  ['mpe_source_uut — kalibrlanayotgan asbobga MPE belgili manba bog\'langan', 'legacy-density', () => ({ ...DENSITY(), uutInput: 'm' }), ['mpe_source_uut']],
  ['verified_case_missing — APPROVED da verifiedCase yo\'q', 'legacy-density', () => { const r = DENSITY(); delete r.verifiedCase; return r; }, ['verified_case_missing']],
  ['verified_case_not_linked — misol shu shablonga bog\'lanmagan', 'legacy-density', () => ({ ...DENSITY(), verifiedCase: 'excel-gas-p1' }), ['verified_case_not_linked']],
  ['verified_case_not_verified — misol verified emas', 'legacy-density', DENSITY, ['verified_case_not_verified'], { caseStatus: (kind, id) => ({ file: id, status: 'unverified' }) }],
  ['validation_not_verified — builtin.json da "manba bilan mos" emas', 'legacy-density', DENSITY, ['validation_not_verified'], { validationFile: path.join(os.tmpdir(), 'uc-no-such-validation.json') }],
  ['verified_case_missing — misolsiz shablon APPROVED bo\'la olmaydi', 'MV-01', () => record('MV-01', { steps: [step('REVIEWED', 'a-rol'), step('APPROVED', 'b-rol')] }), ['verified_case_missing']],
  ['basis_missing — APPROVED izohida asos turi yo\'q (Q-28d)', 'legacy-density', () => { const r = DENSITY(); r.steps[1].note = 'Sinov yozuvi: asos ko\'rsatilmagan'; return r; }, ['basis_missing']],
  ['basis_missing — asos bor, ma\'lumot turi yo\'q', 'legacy-density', () => { const r = DENSITY(); r.steps[1].note = 'Sinov yozuvi. asos: manual'; return r; }, ['basis_missing']],
  ['basis_missing — ruxsat etilmagan asos turi', 'legacy-density', () => { const r = DENSITY(); r.steps[1].note = 'asos: gemini-audit; ma\'lumot: real'; return r; }, ['basis_missing']],
  ['blocking_open — SP-04: paket savoli P1 (G1 fixture — egasi tekshiradi) javobsiz', 'SP-04', () => record('SP-04', { standards: [{ code: 'TEST-STD', edition: '2099' }], openQuestions: answers('SP-04') }), ['blocking_open']],
  ['question_unknown — paket savoli boshqa shablonda yo\'q (P1 faqat SP-04 da)', 'MV-01', () => record('MV-01', { openQuestions: [{ id: 'P1', answer: { uz: 'a', ru: 'b', en: 'c' } }] }), ['question_unknown']],
  // P19 dan mikrobiologiya BETA emas (ISO 19036:2019) — SP-03 da beta_mode chiqmaydi; bog'langan misol hali yo'q
  ['P19: SP-03 — beta_mode yo\'q, faqat verified_case_not_linked', 'SP-03', () => record('SP-03', { standards: [{ code: 'TEST-STD', edition: '2099' }], openQuestions: answers('SP-03'), verifiedCase: 'x', steps: [step('REVIEWED', 'a-rol'), step('APPROVED', 'b-rol')] }), ['verified_case_not_linked']],
];
for (const [name, id, make, expected, opts] of REJECTS) {
  test('rad: ' + name, () => {
    const s = sandbox();
    if (make) fs.writeFileSync(path.join(s.approvalsDir, id + '.json'), JSON.stringify(make(), null, 2));
    let called = false;
    const r = s.run(id, { ...(opts || {}), after: () => { called = true; } });
    assert.equal(r.ok, false);
    assert.deepEqual([...new Set(codes(r))].sort(), [...expected].sort(), JSON.stringify(r.reasons));
    assert.ok(r.reasons.every(x => typeof x.text === 'string' && x.text.length > 3), 'har sabab matn bilan');
    assert.deepEqual([r.written, called], [false, false]);
    assert.deepEqual(snapshot(s.tplDir), REPO_BEFORE, 'hech narsa yozilmagan');
  });
}

test('rad: no_pending_step — qadam allaqachon qo\'llangan; bir nechta sabab birga ko\'rsatiladi', () => {
  const s = sandbox();
  s.put(record('MV-01'));
  assert.equal(s.run('MV-01').to, 'REVIEWED');
  s.put({ ...record('MV-01'), templateHash: A.hashOf(s.read('MV-01')) });
  assert.deepEqual(codes(s.run('MV-01')), ['no_pending_step']);
  const s2 = sandbox();
  const r = record('T-03'); r.steps[0].checklist['C1.1'] = false; r.templateHash = '0'.repeat(64);
  s2.put(r);
  assert.deepEqual([...new Set(codes(s2.run('T-03')))].sort(), ['blocking_open', 'checklist_false', 'edition_missing', 'hash_mismatch']);
});

test('MV-01 (nashrlari bor, savolsiz) REVIEWED ga o\'tadi; SP-03 (BETA) REVIEWED ga o\'tadi, APPROVED ga — yo\'q', () => {
  const s = sandbox();
  s.put(record('MV-01'));
  assert.equal(s.run('MV-01').to, 'REVIEWED');
  s.put(record('SP-03', { standards: [{ code: 'TEST-STD', edition: '2099' }], openQuestions: answers('SP-03') }));
  const r = s.run('SP-03');
  assert.deepEqual([r.ok, r.to], [true, 'REVIEWED'], JSON.stringify(r.reasons));
});

test('sxema: transition() qo\'yadigan qulf (DEFAULT_LOCKED) methodology sxemasidagi `locked` ro\'yxatida bor (P07b dan qolgan nomuvofiqlik tuzatildi)', () => {
  const ms = A.readJSON(path.join(ROOT, 'schemas/methodology.schema.json'));
  for (const k of T.DEFAULT_LOCKED) assert.ok(ms.properties.locked.items.enum.includes(k), k);
});

test('holat faqat transition() orqali: skript va kutubxonada `status` ga to\'g\'ridan-to\'g\'ri yozuv yo\'q; src/ ga tegilmaydi', () => {
  for (const f of ['scripts/approve-template.js', 'scripts/lib/approval.js', 'scripts/approval-packet.js']) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.doesNotMatch(src, /\.status\s*=[^=]/, f + ': status ga yozuv');
    assert.doesNotMatch(src, /status\s*:\s*['"](REVIEWED|APPROVED)['"]/, f + ': holat literal sifatida qo\'yilmaydi');
  }
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts/lib/approval.js'), 'utf8'), /T\.transition\(cur, s\.to, \{ by: s\.role, at: s\.date, note: s\.note \}\)/);
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts/approval-packet.js'), 'utf8'), /^(?![\s\S]*writeFileSync\([^)]*tplDir)/, 'paket generatori shablonga yozmaydi');
});

test('Q-28d: asos turi va ma\'lumot turi izohdan o\'qiladi (ruxsat etilgan qiymatlar; apostrof ko\'rinishlari)', () => {
  assert.deepEqual(A.BASIS_TYPES, ['standard-worked-example', 'lab-excel', 'manual']);
  assert.deepEqual(A.DATA_KINDS, ['real', 'namunaviy']);
  assert.deepEqual(A.basisOf('Solishtirildi. asos: standard-worked-example; ma\'lumot: real'), { basis: 'standard-worked-example', data: 'real' });
  assert.deepEqual(A.basisOf('asos: Manual, maʻlumot: Namunaviy.'), { basis: 'manual', data: 'namunaviy' });
  assert.deepEqual(A.basisOf('asos: lab-excel-2; ma\'lumot: realistik'), { basis: null, data: null });
  assert.deepEqual(A.basisOf(undefined), { basis: null, data: null });
});

test('Q-28d: SP-04 — paket savoli P1 (blocking) javob bilan yopiladi: javob sourceNote ga; shablonning boshqa maydoni o\'zgarmaydi', () => {
  const Q = require('../../scripts/lib/approval-questions.js');
  assert.deepEqual(Object.keys(Q), ['SP-04']);
  assert.deepEqual(Q['SP-04'].map(q => [q.id, q.blocking]), [['P1', true]]);
  for (const l of A.LANGS) { assert.match(Q['SP-04'][0].text[l], /tests\/fixtures\/iso20914\/G1\.json/); assert.doesNotMatch(Q['SP-04'][0].text[l], /ISO\/TS 20914|Table A/, 'standart mazmuni savolda yo\'q — faqat fixture manzili'); }
  const ctx = A.context();
  assert.deepEqual(A.blockingOpen(byId['SP-04'], ctx), ['P1']);
  assert.ok(A.blockers(byId['SP-04'], ctx).reviewed.some(x => x.code === 'blocking_open' && /P1/.test(x.text)));
  assert.deepEqual(A.blockingOpen(byId['T-01'], ctx), []);
  const s = sandbox();
  const p1 = { id: 'P1', answer: { uz: 'Sinov: solishtirildi', ru: 'Тест: сверено', en: 'Test: compared' } };
  s.put(record('SP-04', { standards: [{ code: 'TEST-STD', edition: '2099' }], openQuestions: [...answers('SP-04'), p1] }));
  const r = s.run('SP-04');
  assert.deepEqual([r.ok, r.to], [true, 'REVIEWED'], JSON.stringify(r.reasons));
  const t = s.read('SP-04');
  for (const l of A.LANGS) assert.match(t.sourceNote[l], /\[P1\] .*G1\.json.* — /);
  assert.deepEqual(A.blockingOpen(t, ctx), [], 'javobdan keyin savol yopilgan');
  const changed = [...new Set([...Object.keys(byId['SP-04']), ...Object.keys(t)])].filter(k => JSON.stringify(byId['SP-04'][k]) !== JSON.stringify(t[k])).sort();
  assert.deepEqual(changed, ['history', 'openQuestions', 'sourceNote', 'standards', 'status', 'updatedAt']);
});

test('Q-28d: paket verified misol asosini yozuvdan ko\'rsatadi; yozuv yo\'q — "egasi kiritadi"', () => {
  const { build } = require('../../scripts/approval-packet.js');
  const s = sandbox();
  const row = t => t.split('\n').find(l => l.startsWith('| Verified misol asosi'));
  const none = build({ tplDir: s.tplDir, approvalsDir: s.approvalsDir, validationFile: s.validationFile });
  assert.match(row(none['legacy-density.md']), /\| egasi kiritadi \| asos turi: \*\*egasi kiritadi\*\*; ma'lumot: \*\*egasi kiritadi\*\*/);
  assert.match(row(none['T-01.md']), /bog'langan misol yo'q/);
  s.put(DENSITY());
  const withRec = build({ tplDir: s.tplDir, approvalsDir: s.approvalsDir, validationFile: s.validationFile });
  assert.match(row(withRec['legacy-density.md']), /\| yozuvdan \| asos turi: `lab-excel`; ma'lumot: `namunaviy`/);
  assert.equal(withRec['T-01.md'], none['T-01.md'], 'boshqa paketlar o\'zgarmaydi');
  // qo'llangach — shablon tarixidagi izohdan ham o'qiladi (yozuv o'chirilsa ham)
  assert.equal(s.run('legacy-density').to, 'APPROVED');
  fs.rmSync(path.join(s.approvalsDir, 'legacy-density.json'));
  assert.match(row(build({ tplDir: s.tplDir, approvalsDir: s.approvalsDir, validationFile: s.validationFile })['legacy-density.md']), /asos turi: `lab-excel`; ma'lumot: `namunaviy`/);
});

test('repodagi shablonlar test davomida o\'zgarmagan; holatlar — tasdiqlash yozuvlaridan (templates/approvals/*.json; yozuv yo\'q — DRAFT)', () => {
  assert.deepEqual(snapshot(TPL_DIR), REPO_SNAPSHOT);
  const records = approvalRecords();
  for (const [id, rec] of Object.entries(records)) {
    assert.deepEqual(validate(schema, rec).errors, [], id + ': yozuv sxemaga mos');
    assert.equal(rec.templateId, id, 'fayl nomi = templateId');
    const t = repoById[id];
    assert.ok(t, id + ': yozuv mavjud shablonga tegishli');
    // repodagi yozuv = qo'llangan yozuv: har qadam shablon tarixida (rol, sana, izoh bilan)
    for (const st of rec.steps) assert.ok((t.history || []).some(h => h.status === st.to && h.by === st.role && h.at === st.date && h.note === st.note), `${id}: ${st.to} qadami shablon tarixida yo'q — node scripts/approve-template.js ${id}`);
  }
  for (const t of Object.values(repoById)) assert.equal(t.status, expectedStatus(t.id, records), t.id + ': holat yozuvga mos (holatni faqat egasi, yozuv orqali o\'zgartiradi)');
  // muzlatilgan nusxalar: hammasi DRAFT; shablon hali DRAFT bo'lsa — repodagi fayl bilan bayt darajasida bir xil
  for (const [id, t] of Object.entries(byId)) {
    assert.equal(t.status, 'DRAFT', id);
    if (expectedStatus(id, records) === 'DRAFT') assert.equal(REPO_BEFORE[id + '.json'], REPO_SNAPSHOT[id + '.json'], id + ': muzlatilgan nusxa eskirgan — repodagi DRAFT fayldan qayta nusxalang');
  }
});
