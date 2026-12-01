/* P14 / P22-7: src/ai/payload.js — AI ga yuboriladigan ma'lumotning RUXSAT RO'YXATI (egasi qarori B, 2026-11-19;
   docs/AI_DESIGN.md §4). P22-7 (egasi tasdiqlagan TORAYTIRISH, 2026-11-30): faqat a) shablon qoralamasi va b) sertifikat —
   `explain` va `source_suggest` shakllari va quruvchilari OLIB TASHLANGAN. Isbotlanadi: hisob holati (model, manbalar,
   topilmalar, natija) endi hech qaysi yo'l bilan payload ga kirmaydi — barcha tests/cases misollari (jumladan 9 etalon
   nuqta) va "kanareyka" qiymatlar bilan. Tarmoq chaqiruvi yo'q; haqiqiy API chaqirilmaydi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const AI = require('../../src/ai/payload.js');
const E = require('../../src/engine/index.js');
const { loadCases } = require('../cases/lib.js');

const SRC = fs.readFileSync(path.join(__dirname, '../../src/ai/payload.js'), 'utf8');

/** payload dagi barcha barg qiymatlar */
function leaves(v, out = []) {
  if (Array.isArray(v)) v.forEach(x => leaves(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => leaves(x, out));
  else out.push(v);
  return out;
}
/** obyekt ichidagi barcha chekli sonlar (rekursiv) */
function numbers(v, out = []) {
  if (typeof v === 'number') { if (Number.isFinite(v)) out.push(v); } else if (Array.isArray(v)) v.forEach(x => numbers(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => numbers(x, out));
  else if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v.replace(',', '.')))) out.push(Number(v.replace(',', '.')));
  return out;
}

const gumCases = loadCases().filter(c => c.modelSpec && c.modelSpec.format === 'calc-state/v2' && Array.isArray(c.modelSpec.state.params));

test('modul sof: import yo\'q, tarmoq / DOM / saqlash chaqiruvi yo\'q', () => {
  assert.doesNotMatch(SRC, /^\s*import\s/m);
  for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /\blocalStorage\b/, /\bsessionStorage\b/, /\bindexedDB\b/, /(?<![.\w$])document\./, /(?<![.\w$])window\./, /\beval\s*\(/, /new Function/]) {
    assert.doesNotMatch(SRC.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), re);
  }
});

test('P22-7 kanareyka: ruxsat ro\'yxati — FAQAT template_draft va certificate_extract; kalitlar ro\'yxati aynan shu (yangi maydon yo\'q)', () => {
  assert.deepEqual([...AI.AI_FUNCTIONS], ['template_draft', 'certificate_extract']);
  assert.deepEqual([...AI.DOCUMENT_FUNCTIONS], ['template_draft', 'certificate_extract']);
  assert.deepEqual(Object.keys(AI.PAYLOAD_SHAPES), ['template_draft', 'certificate_extract']);
  // Kanareyka: shakllarning TO'LIQ kalit ro'yxati. Bu ro'yxat faqat egasi tasdig'i bilan o'zgaradi (CLAUDE.md).
  const keysOf = (spec, pre = '') => (spec.t === 'object' ? Object.entries(spec.keys).flatMap(([k, v]) => [pre + k, ...keysOf(v, pre + k + '.')]) : spec.t === 'array' ? keysOf(spec.of, pre + '[].') : []);
  const DOC = ['document', 'document.kind', 'document.text', 'document.mediaType', 'document.data', 'consent', 'consent.document'];
  assert.deepEqual(keysOf(AI.PAYLOAD_SHAPES.template_draft), ['format', 'fn', 'lang', 'schemaId', ...DOC]);
  assert.deepEqual(keysOf(AI.PAYLOAD_SHAPES.certificate_extract), ['format', 'fn', 'lang', ...DOC]);
  // shakl tavsifida "number" turi umuman yo'q
  const types = (spec, out = new Set()) => { out.add(spec.t); if (spec.keys) Object.values(spec.keys).forEach(v => types(v, out)); if (spec.of) types(spec.of, out); return out; };
  for (const fn of AI.AI_FUNCTIONS) assert.deepEqual([...types(AI.PAYLOAD_SHAPES[fn])].sort(), ['object', 'string']);
  // olib tashlangan quruvchilar va hisob holatini o'qiydigan kod — yo'q
  for (const name of ['buildExplainPayload', 'buildSourceSuggestPayload']) assert.equal(AI[name], undefined, name);
  const code = SRC.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  for (const re of [/explain/, /source_suggest/, /measurements/, /typeB/, /findings/, /budget/, /\.params\b/, /settings/]) assert.doesNotMatch(code, re);
  // sxema fayllari ham olib tashlangan; qolgan promptlar — faqat ikkita
  const dir = path.join(__dirname, '../../schemas/ai');
  assert.deepEqual(fs.readdirSync(dir).sort(), ['certificate.schema.json', 'template-draft.schema.json']);
  const P = require('../../src/ai/prompts/index.js');
  assert.deepEqual(Object.keys(P.PROMPTS), ['template_draft', 'certificate_extract']);
  assert.deepEqual(Object.values(P.PROMPTS).map(p => [p.id, p.version, p.schemaId]), [['uc-ai/template_draft', '1.0.0', 'template-draft'], ['uc-ai/certificate_extract', '1.0.0', 'certificate']]);
  assert.throws(() => P.buildPrompt({ fn: 'explain' }, {}), e => e.code === 'ai_payload_bad_function');
});

test('barcha GUM misollari (9 etalon nuqta bilan): hisob holati / natijasi hech qaysi shakl orqali payload ga o\'tmaydi', () => {
  assert.ok(gumCases.length >= 60, 'misollar soni: ' + gumCases.length);
  assert.equal(gumCases.filter(c => /^excel-(density|gas-p[123]|term-p[1-5])$/.test(c.id)).length, 9, '9 ta etalon nuqta');
  const base = () => AI.buildTemplateDraftPayload({ text: 'Metodika matni' }, { documentConsent: true, lang: 'uz' });
  for (const c of gumCases) {
    const state = c.modelSpec.state;
    let result = null;
    try { result = E.evaluate(state); } catch (_) { result = null; }
    // 1) olib tashlangan funksiyalar nomi bilan — rad
    for (const fn of ['explain', 'source_suggest']) assert.throws(() => AI.serializePayload({ format: AI.AI_PAYLOAD_FORMAT, fn, lang: 'uz', model: { inputs: state.params.map(p => ({ symbol: p })), outputs: [] }, findings: (result && result.findings) || [] }), e => e.code === 'ai_payload_bad_function', c.id);
    // 2) qolgan shakllarga hisob ma'lumotini "qo'shib" bo'lmaydi
    for (const [k, v] of [['model', state.model], ['state', state], ['measurements', state.measurements], ['sources', state.typeB], ['typeB', state.typeB], ['findings', result && result.findings], ['result', result], ['budgetOrder', result && result.budget]]) {
      assert.throws(() => AI.serializePayload({ ...base(), [k]: v || {} }), e => e.code === 'ai_payload_unknown_key', `${c.id}: ${k}`);
    }
    // 3) quruvchi hujjat obyektidagi begona maydonlarni (jumladan hisob holatini) ko'chirmaydi
    const p = AI.buildTemplateDraftPayload({ text: 'Metodika matni', state, result, measurements: state.measurements }, { documentConsent: true, state, result });
    assert.deepEqual(p, { ...base(), lang: 'en' }, c.id);
    assert.equal(leaves(p).filter(v => typeof v === 'number').length, 0);
  }
});

/* "Kanareyka" qiymatlar: quruvchiga har qanday qo'shimcha kontekst berilsa ham — hech biri payload ga o'tmaydi. */
test('kanareyka: quruvchilar faqat hujjat matnini / rasmini oladi; boshqa hech narsa (holat, reestr, PT, rekvizit) ko\'chirilmaydi', () => {
  const CANARY = { meas: 918273.645, srcName: 'Ivanov I.I. sertifikati 424242', cert: 'CERT-889911', calibrator: 'Kanareyka Metrologiya MChJ', calcId: 'calc-7f3a9c11', login: 'kanareyka_user', person: 'Karimov Bobur', lab: 'Kanareyka sinov laboratoriyasi', y: 12.3456789, U: 0.0456789 };
  const extra = { state: { params: ['x'], measurements: { x: [CANARY.meas] }, typeB: [{ name: CANARY.srcName, halfWidth: CANARY.U }] }, result: { y: CANARY.y, U: CANARY.U, findings: [{ code: 'mpe_in_budget', source: CANARY.srcName }] },
    registry: [{ certificate: CANARY.cert, calibrator: CANARY.calibrator }], user: { login: CANARY.login, name: CANARY.person }, lab: { name: CANARY.lab }, calcId: CANARY.calcId, fileName: CANARY.cert + '.pdf' };
  const payloads = [
    AI.buildTemplateDraftPayload({ text: 'Usul matni', ...extra }, { documentConsent: true, lang: 'ru', ...extra }),
    AI.buildCertificatePayload({ text: 'Sertifikat matni', ...extra }, { documentConsent: true, lang: 'uz', ...extra }),
    AI.buildCertificatePayload({ data: 'iVBORw0KGgo=', mediaType: 'image/png', ...extra }, { documentConsent: true, ...extra }),
  ];
  for (const p of payloads) {
    const text = AI.serializePayload(p);
    assert.equal(leaves(p).filter(v => typeof v === 'number').length, 0);
    for (const [k, v] of Object.entries(CANARY)) for (const s of typeof v === 'number' ? [String(v)] : [v]) assert.ok(!text.includes(s), `kanareyka "${k}" payload ga chiqib ketdi`);
    assert.deepEqual(Object.keys(p).sort(), p.fn === 'template_draft' ? ['consent', 'document', 'fn', 'format', 'lang', 'schemaId'] : ['consent', 'document', 'fn', 'format', 'lang']);
  }
});

test('qo\'riqchi: noma\'lum kalit, son, noto\'g\'ri qiymat, juda uzun matn — rad etiladi', () => {
  const ok = () => AI.buildCertificatePayload({ text: 'Sertifikat № 1' }, { documentConsent: true });
  const bad = (mut, code) => { const p = JSON.parse(JSON.stringify(ok())); mut(p); assert.throws(() => AI.serializePayload(p), e => e.code === code, code); };
  AI.serializePayload(ok());
  bad(p => { p.result = { y: '1' }; }, 'ai_payload_unknown_key');
  bad(p => { p.document.fileName = 'mijoz.pdf'; }, 'ai_payload_unknown_key');
  bad(p => { p.schemaId = 'methodology.schema.json'; }, 'ai_payload_unknown_key');                  // b) da sxema identifikatori yo'q
  bad(p => { p.document.text = 5; }, 'ai_payload_number');
  bad(p => { p.consent.document = 'maybe'; }, 'ai_payload_bad_value');
  bad(p => { p.fn = 'evaluate'; }, 'ai_payload_bad_function');
  bad(p => { p.fn = 'explain'; }, 'ai_payload_bad_function');
  bad(p => { p.fn = 'source_suggest'; }, 'ai_payload_bad_function');
  bad(p => { p.lang = 'de'; }, 'ai_payload_bad_value');
  bad(p => { delete p.document; }, 'ai_payload_missing_key');
  assert.throws(() => AI.assertAllowed(null), e => e.code === 'ai_payload_bad_type');
  assert.deepEqual(AI.findSensitive('oddiy matn 12345'), []);
  assert.deepEqual(AI.findSensitive('STIR: 123456789').map(x => x.category), ['tax_id']);
});

test('hujjat (a, b funksiyalar): faqat alohida tasdiq bilan; fayl nomi va boshqa maydon yo\'q; API kaliti ketmaydi', () => {
  const text = '5.2. Asbob xatoligi chegarasi ± 0,5 °C.\nMas\'ul: Karimov B., tel. +998 90 123 45 67, b.karimov@example.uz';
  assert.throws(() => AI.buildTemplateDraftPayload({ text }, {}), e => e.code === 'ai_document_consent_required');
  assert.throws(() => AI.buildTemplateDraftPayload({ text }, { documentConsent: 'yes' }), e => e.code === 'ai_document_consent_required');
  assert.throws(() => AI.buildCertificatePayload({ text }, { documentConsent: false }), e => e.code === 'ai_document_consent_required');
  const p = AI.buildTemplateDraftPayload({ text, name: 'Mijoz-OOO-metodika.pdf', customer: 'OOO' }, { documentConsent: true, lang: 'uz' });
  assert.deepEqual(p, { format: 'uc-ai-payload/1', fn: 'template_draft', lang: 'uz', schemaId: 'methodology.schema.json', document: { kind: 'text', text }, consent: { document: 'confirmed' } });
  // ko'rinish: matn to'liq + ogohlantirish (toifa va son; parchaning o'zi emas)
  const pv = AI.previewPayload(p);
  assert.equal(pv.text, AI.serializePayload(p));
  assert.deepEqual(pv.warnings, [{ category: 'email', count: 1 }, { category: 'phone', count: 1 }]);
  // sertifikat: matn yoki rasm
  const c = AI.buildCertificatePayload({ data: 'iVBORw0KGgo=', mediaType: 'image/png' }, { documentConsent: true });
  assert.deepEqual(c.document, { kind: 'image', mediaType: 'image/png', data: 'iVBORw0KGgo=' });
  const cv = AI.previewPayload(c);
  assert.equal(cv.hasImage, true);
  assert.ok(!cv.text.includes('iVBORw0KGgo=') && cv.text.includes('<base64, 12>'));
  assert.throws(() => AI.buildCertificatePayload({ data: 'not base64 !!', mediaType: 'image/png' }, { documentConsent: true }), e => e.code === 'ai_payload_bad_value');
  assert.throws(() => AI.buildCertificatePayload({ data: 'AAAA', mediaType: 'image/svg+xml' }, { documentConsent: true }), e => e.code === 'ai_payload_bad_value');
  assert.throws(() => AI.buildCertificatePayload({}, { documentConsent: true }), e => e.code === 'ai_payload_bad_document');
  assert.throws(() => AI.buildTemplateDraftPayload({ text: '   ' }, { documentConsent: true }), e => e.code === 'ai_payload_bad_document');
  assert.throws(() => AI.buildTemplateDraftPayload({ text: 'x'.repeat(AI.AI_LIMITS.documentChars + 1) }, { documentConsent: true }), e => e.code === 'ai_payload_too_long');
  assert.throws(() => AI.buildTemplateDraftPayload({ text: 'kalit: sk-ant-api03-AbCdEfGh1234567890' }, { documentConsent: true }), e => e.code === 'ai_payload_sensitive');
  // tasdiq belgisini qo'lda olib tashlab bo'lmaydi
  const q = JSON.parse(JSON.stringify(p)); delete q.consent;
  assert.throws(() => AI.serializePayload(q), e => e.code === 'ai_payload_missing_key');
});
