/* P14: src/ai/response.js — AI javobi ISHONCHSIZ ma'lumot (docs/AI_DESIGN.md §6). Rad etiladi: noto'g'ri JSON, sxemaga
   mos kelmaydigan javob, manba parchasi kirishda yo'q bo'lgan son, mos kelmaydigan birlik, MPE ni manba qilib taklif,
   HTML / skript. Tasdiqlanmagan son shablonga / reestrga kirmaydi. Haqiqiy API chaqirilmaydi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('../../src/ai/response.js');
const P = require('../../src/ai/payload.js');
const { PROMPTS, buildPrompt } = require('../../src/ai/prompts/index.js');
const { validate } = require('../../src/templates/validator.js');
const E = require('../../src/engine/index.js');

const ROOT = path.join(__dirname, '..', '..');
const schema = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/ai', n + '.schema.json'), 'utf8'));
const METH = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/methodology.schema.json'), 'utf8'));
const S = { tpl: schema('template-draft'), cert: schema('certificate') };

const DOC = `5.1. Termometr ko'rsatishi t (°C) etalon termometr ko'rsatishi ts bilan solishtiriladi: E = t - ts.
5.2. Etalon termometrning kengaytirilgan noaniqligi U = 0,02 °C (k = 2), sertifikat bo'yicha.
5.3. Termostat haroratining notekisligi ± 0,05 °C dan oshmaydi (GOST 8.558-2009 bo'yicha).
5.4. Tekshirilayotgan termometrning ruxsat etilgan xatosi ± 0,5 °C.`;
const tplResp = (over = {}) => ({
  title: 'Termometrni kalibrlash', formula: 'E = t - ts', measurand: { symbol: 'E', name: 'Xato', unit: '°C' },
  inputs: [{ symbol: 't', name: 'Ko\'rsatish', unit: '°C', kind: 'observation' }, { symbol: 'ts', name: 'Etalon', unit: '°C', kind: 'reference' }],
  sources: [
    { input: 'ts', name: 'Etalon sertifikati', kind: 'certificate', distribution: 'normal', unit: '°C', halfWidth: { value: 0.02, quote: 'kengaytirilgan noaniqligi U = 0,02 °C (k = 2)', section: '5.2' }, k: { value: 2, quote: 'U = 0,02 °C (k = 2)', section: '5.2' } },
    { input: 'ts', name: 'Termostat notekisligi', kind: 'environment', distribution: 'rect', unit: '°C', halfWidth: { value: 0.05, quote: 'notekisligi ± 0,05 °C dan oshmaydi', section: '5.3' }, k: null },
  ],
  standards: [{ code: 'GOST 8.558-2009', clause: '', quote: '(GOST 8.558-2009 bo\'yicha)' }], notes: 'Qoralama', ...over,
});
const ctxT = { schema: S.tpl, documentText: DOC, methodologySchema: METH, id: 'AI-test1', now: '2026-11-20T10:00:00.000Z' };
const parseT = o => R.parseResponse('template_draft', JSON.stringify(tplResp(o)), ctxT);

test('javob sxemalari: mahalliy validator qabul qiladi; Anthropic structured outputs cheklovlariga mos (oneOf / minimum / maxLength yo\'q)', () => {
  for (const s of Object.values(S)) {
    validate(s, {});                                              // noma'lum kalit so'z bo'lsa — xato tashlaydi
    const text = JSON.stringify(s);
    for (const kw of ['oneOf', '"not"', 'minimum', 'maximum', 'minLength', 'maxLength', 'pattern', 'minItems', 'maxItems']) assert.ok(!text.includes(kw), kw);
    (function walk(n) { if (n && typeof n === 'object') { if (n.type === 'object') assert.equal(n.additionalProperties, false); Object.values(n).forEach(walk); } })(s);
  }
});

test('prompt shablonlari: id + semver; matnda payload va sxema; qo\'riqchidan o\'tmagan payload — xato', () => {
  for (const p of Object.values(PROMPTS)) { assert.match(p.id, /^uc-ai\//); assert.match(p.version, /^\d+\.\d+\.\d+$/); }
  assert.deepEqual(Object.keys(PROMPTS), ['template_draft', 'certificate_extract']);           // P22-7: explain / source_suggest olib tashlangan
  const payload = P.buildTemplateDraftPayload({ text: DOC }, { lang: 'uz', documentConsent: true });
  const pr = buildPrompt(payload, S.tpl);
  assert.deepEqual([pr.promptId, pr.promptVersion], ['uc-ai/template_draft', '1.0.0']);        // matn o'zgarmagan — versiya ham
  assert.ok(pr.text.includes(P.serializePayload(payload)) && pr.text.includes('"sources"') && pr.text.startsWith('[uc-ai/template_draft@1.0.0]'));
  assert.throws(() => buildPrompt({ ...payload, result: { y: '1' } }, S.tpl), e => e.code === 'ai_payload_unknown_key');
  assert.throws(() => buildPrompt(payload, null), e => e.code === 'ai_schema_required');
  // rasm: base64 prompt matniga kirmaydi
  const img = buildPrompt(P.buildCertificatePayload({ data: 'iVBORw0KGgo=', mediaType: 'image/png' }, { documentConsent: true }), S.cert);
  assert.ok(img.hasImage && !img.text.includes('iVBORw0KGgo='));
});

test('noto\'g\'ri JSON, ortiqcha matn, juda katta / chuqur javob, sxemaga mos kelmaydigan javob — rad etiladi', () => {
  const ctx = { schema: S.cert, documentText: CERT };
  const code = t => R.parseResponse('certificate_extract', t, ctx).code;
  const min = JSON.stringify(certResp());
  assert.equal(code('salom'), 'ai_response_not_json');
  assert.equal(code('Mana javob: ' + min), 'ai_response_not_json');
  assert.equal(code(min + ' // izoh'), 'ai_response_not_json');
  assert.equal(code('[1,2]'), 'ai_response_not_json');
  assert.equal(code('{"unit": NaN}'), 'ai_response_not_json');
  assert.equal(code(123), 'ai_response_not_text');
  assert.equal(code('{"unit":"' + 'x'.repeat(R.RESPONSE_LIMITS.chars) + '"}'), 'ai_response_too_large');
  assert.equal(code(JSON.stringify(certResp({ unit: 'x'.repeat(R.RESPONSE_LIMITS.string + 1) }))), 'ai_response_too_large');
  assert.equal(code('{"a":'.repeat(20) + '1' + '}'.repeat(20)), 'ai_response_too_deep');
  assert.equal(code('{"unit":"°C"}'), 'ai_response_schema');
  assert.equal(code(JSON.stringify({ ...certResp(), y: 1.23, U: 0.04 })), 'ai_response_schema');     // natija maydoni — sxemada yo'q
  assert.equal(code(JSON.stringify(certResp({ unit: 5 }))), 'ai_response_schema');
  assert.equal(code(JSON.stringify(certResp({ certificate: null, calibrator: null, accreditation: null, date: null, validUntil: null, points: [] }))), 'ai_response_empty');
  assert.equal(R.parseResponse('evaluate', '{}', ctx).code, 'ai_payload_bad_function');
  assert.equal(R.parseResponse('certificate_extract', '{}', {}).code, 'ai_schema_required');
  // chat oynasidan nusxalangan yagona ``` to'sig'i — qabul
  assert.equal(R.parseResponse('certificate_extract', '```json\n' + min + '\n```', ctx).ok, true);
});

test('P22-7: c) tushuntirish va d) manba taklifi AI funksiyasi emas — javobi umuman qabul qilinmaydi', () => {
  for (const fn of ['explain', 'source_suggest']) {
    assert.equal(R.parseResponse(fn, '{"summary":"a","items":[],"suggestions":[]}', { schema: S.cert, payload: { findings: [] } }).code, 'ai_payload_bad_function');
  }
  const code = fs.readFileSync(path.join(ROOT, 'src/ai/response.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(code, /checkExplain|checkSuggest|suggestions/);
});

test('a) shablon qoralamasi: AI_DRAFT; sonlar shablonda EMAS — alohida ro\'yxatda, manba parchasi bilan', () => {
  const r = parseT();
  assert.equal(r.ok, true, r.detail);
  assert.equal(r.template.status, 'AI_DRAFT');
  assert.deepEqual(r.template.typeBSources.map(s => [s.id, s.halfWidth, s.k]), [['s1', null, undefined], ['s2', null, undefined]]);
  assert.deepEqual(r.numbers.map(n => [n.id, n.source, n.field, n.value, n.section]), [['n1', 's1', 'halfWidth', 0.02, '5.2'], ['n2', 's1', 'k', 2, '5.2'], ['n3', 's2', 'halfWidth', 0.05, '5.3']]);
  assert.deepEqual(r.template.standards, [{ code: 'GOST 8.558-2009' }]);
  assert.equal(validate(METH, r.template).valid, true);
  // faqat tasdiqlangan son kiradi
  const t = R.applyNumbers(r.template, r.numbers, ['n1']);
  assert.deepEqual(t.typeBSources.map(s => [s.halfWidth, s.k]), [[0.02, undefined], [null, undefined]]);
  assert.equal(r.template.typeBSources[0].halfWidth, null);                                   // asl qoralama o'zgarmagan
  assert.equal(validate(METH, R.applyNumbers(r.template, r.numbers, ['n1', 'n2', 'n3'])).valid, true);
});

test('a) manba parchasi kirishda yo\'q bo\'lgan son, parchada yo\'q son, to\'qilgan standart — rad etiladi', () => {
  const src = (hw, extra = {}) => ({ input: 'ts', name: 'Manba', kind: 'other', distribution: 'rect', unit: '°C', halfWidth: hw, k: null, ...extra });
  const r = parseT({ sources: [
    src({ value: 0.03, quote: 'noaniqligi U = 0,03 °C', section: '5.2' }),                    // parcha matnda yo'q (to'qilgan)
    src({ value: 0.07, quote: 'notekisligi ± 0,05 °C dan oshmaydi', section: '5.3' }),         // parcha bor, son unda yo'q
    src({ value: 0.05, quote: '', section: '' }),                                             // parchasiz
    src({ value: 0.02, quote: 'U = 0,02 °C (k = 2)', section: '5.2' }, { k: { value: 3, quote: 'U = 0,02 °C (k = 2)', section: '5.2' } }),
    src({ value: -1, quote: 'x', section: '' })],
  standards: [{ code: 'ISO 99999:2031', clause: '4.2', quote: 'ISO 99999:2031 talablari' }, { code: 'GOST 8.558-2009', clause: '', quote: 'GOST 8.558-2009 bo\'yicha' }] });
  assert.equal(r.ok, true, r.detail);
  assert.deepEqual(r.numbers.map(n => [n.source, n.field, n.value]), [['s4', 'halfWidth', 0.02]]);
  assert.deepEqual(r.rejected.map(x => [x.path, x.code]), [['sources[0].halfWidth', 'quote_not_found'], ['sources[1].halfWidth', 'value_not_in_quote'],
    ['sources[2].halfWidth', 'no_quote'], ['sources[3].k', 'value_not_in_quote'], ['sources[4].halfWidth', 'bad_value'], ['standards[0]', 'quote_not_found']]);
  assert.deepEqual(r.template.standards, [{ code: 'GOST 8.558-2009' }]);
  assert.ok(r.template.typeBSources.every(s => s.halfWidth === null));
});

test('a) birlik mos emas, noma\'lum birlik, noma\'lum kirish — manba rad etiladi; MPE belgili manba — savolga javobgacha bloklangan; belgilash — butun javob rad', () => {
  const src = o => ({ input: 'ts', name: 'Manba', kind: 'other', distribution: 'rect', unit: '°C', halfWidth: null, k: null, ...o });
  const r = parseT({ sources: [src({ unit: 'kg' }), src({ unit: 'blorp' }), src({ input: 'q' }), src({ name: 'Tekshirilayotgan termometrning ruxsat etilgan xatosi', halfWidth: { value: 0.5, quote: 'ruxsat etilgan xatosi ± 0,5 °C', section: '5.4' } }), src({ unit: '%' }), src({})] });
  assert.equal(r.ok, true, r.detail);
  assert.deepEqual(r.rejected.map(x => x.code), ['unit_mismatch', 'unit_unknown', 'unknown_input']);
  assert.equal(r.template.typeBSources.length, 3);
  assert.deepEqual([r.flagged, r.numbers.map(n => n.source)], [['s1'], ['s1']]);              // MPE belgili manba — qaror "kalibrlanayotgan asbob" savolida
  const pending = R.applyUutAnswer(r, '');
  assert.deepEqual([pending.uutPending, pending.blockedNumbers], [true, ['n1']]);             // javobsiz: son tasdiqlanmaydi
  const uut = R.applyUutAnswer(r, 'ts');
  assert.deepEqual([uut.template.typeBSources.length, uut.numbers.length, uut.rejected.at(-1)], [2, 0, { path: 'sources[0]', code: 'mpe_source_uut' }]);   // MPE soni hech qayerga o'tmaydi
  assert.equal(parseT({ title: '<script>alert(1)</script>' }).code, 'ai_response_markup');
  assert.equal(parseT({ formula: 'E = t - ts; <img src=x onerror=1>' }).code, 'ai_response_markup');
  assert.equal(parseT({ formula: 'E = t - zz' }).code, 'ai_template_invalid');                 // formulada noma'lum belgi — shablon tekshiruvi
  assert.equal(parseT({ inputs: [] }).code, 'ai_template_invalid');
  assert.equal(R.parseResponse('template_draft', JSON.stringify(tplResp()), { ...ctxT, documentText: '' }).code, 'ai_document_required');
  // hujjat ichidagi "ko'rsatma" javobga amal qo'sha olmaydi: ortiqcha maydon — sxema xatosi
  assert.equal(R.parseResponse('template_draft', JSON.stringify({ ...tplResp(), status: 'APPROVED' }), ctxT).code, 'ai_response_schema');
  assert.equal(R.parseResponse('template_draft', JSON.stringify({ ...tplResp(), run: 'saveTemplate()' }), ctxT).code, 'ai_response_schema');
});

const CERT = `Kalibrlash sertifikati № KS-2026/0457
Kalibrlovchi: "Metrologiya instituti" DM, akkreditatsiya UZ.CAL.014
Kalibrlash sanasi: 15.01.2026. Amal qilish muddati: 15.01.2027.
Nuqta, °C | Tuzatma, °C | U, °C | k
0,00 | −0,012 | 0,020 | 2
50,00 | 0,008 | 0,025 | 2
Imzo: Karimov B.`;
const F = (value, quote, page = '1') => ({ value, quote, page });
const certResp = (over = {}) => ({
  certificate: F('KS-2026/0457', 'sertifikati № KS-2026/0457'), calibrator: F('"Metrologiya instituti" DM', 'Kalibrlovchi: "Metrologiya instituti" DM'),
  accreditation: F('UZ.CAL.014', 'akkreditatsiya UZ.CAL.014'), date: F('15.01.2026', 'Kalibrlash sanasi: 15.01.2026'), validUntil: F('15.01.2027', 'Amal qilish muddati: 15.01.2027'),
  traceability: null, route: 'accredited', unit: '°C',
  points: [{ x: 0, correction: -0.012, U: 0.02, k: 2, quote: '0,00 | −0,012 | 0,020 | 2', page: '1' }, { x: 50, correction: 0.008, U: 0.025, k: 2, quote: '50,00 | 0,008 | 0,025 | 2', page: '1' }], ...over,
});
const parseC = (o, doc = CERT) => R.parseResponse('certificate_extract', JSON.stringify(certResp(o)), { schema: S.cert, documentText: doc });

test('b) sertifikat: maydonlar manba parchasi bilan; tasdiqlanmagan maydon / qator bo\'sh; k faraz qilinmaydi; cleanStandard dan o\'tadi', () => {
  const r = parseC();
  assert.equal(r.ok, true, r.detail);
  assert.deepEqual([r.fields.date.value, r.fields.validUntil.value, r.evidenceChecked, r.rejected.length], ['2026-01-15', '2027-01-15', true, 0]);
  assert.deepEqual(R.certificateToCalibration(r, {}), { certificate: '', calibrator: '', accreditation: '', route: '', traceability: '', date: '', validUntil: '', points: [] });
  const cal = R.certificateToCalibration(r, { fields: ['certificate', 'date'], rows: [1], route: true });
  assert.deepEqual(cal, { certificate: 'KS-2026/0457', calibrator: '', accreditation: '', route: 'accredited', traceability: '', date: '2026-01-15', validUntil: '', points: [{ x: 50, correction: 0.008, U: 0.025, k: 2 }] });
  const std = E.cleanStandard({ id: 'std:ai1', name: 'Etalon', unit: r.unit, signedBy: 'Karimov B.', calibrations: [{ ...cal, signatory: 'Karimov B.' }] });
  assert.ok(!JSON.stringify(std).includes('Karimov'));                                         // noma'lum maydonlar tashlanadi
  assert.deepEqual(std.calibrations[0].points, [{ x: 50, correction: 0.008, U: 0.025, k: 2, nu: null }]);
  const nok = parseC({ points: [{ x: 0, correction: -0.012, U: 0.02, k: null, quote: '0,00 | −0,012 | 0,020 | 2', page: '1' }] });
  assert.equal(R.certificateToCalibration(nok, { rows: [0] }).points[0].k, null);
});

test('b) to\'qilgan qiymat, noto\'g\'ri sana, parchada yo\'q son, ishora xatosi — rad; rasmda parcha tekshirilmaydi (belgi bilan)', () => {
  const r = parseC({ certificate: F('KS-2026/9999', 'sertifikati № KS-2026/0457'), calibrator: F('Boshqa MChJ', 'Kalibrlovchi: Boshqa MChJ'), date: F('2026 yil yanvar', 'Kalibrlash sanasi: 15.01.2026'),
    validUntil: F('16.01.2027', 'Amal qilish muddati: 15.01.2027'), accreditation: F('<b>UZ</b>', 'akkreditatsiya UZ.CAL.014'),
    points: [{ x: 0, correction: 0.012, U: 0.02, k: 2, quote: '0,00 | −0,012 | 0,020 | 2', page: '1' }, { x: 50, correction: 0.008, U: 0.03, k: 2, quote: '50,00 | 0,008 | 0,025 | 2', page: '1' },
      { x: 100, correction: 0.01, U: 0.03, k: 2, quote: '100,00 | 0,010 | 0,030 | 2', page: '2' }, { x: null, correction: null, U: null, k: 2, quote: 'k', page: '' }, { x: 50, correction: 0.008, U: -0.025, k: 2, quote: '50,00 | 0,008 | 0,025 | 2', page: '1' }] });
  assert.deepEqual(r.rejected.map(x => [x.path, x.code]), [['certificate', 'value_not_in_quote'], ['calibrator', 'quote_not_found'], ['accreditation', 'markup'], ['date', 'bad_date'], ['validUntil', 'value_not_in_quote'],
    ['points[0]', 'value_not_in_quote'], ['points[1]', 'value_not_in_quote'], ['points[2]', 'quote_not_found'], ['points[3]', 'bad_value'], ['points[4]', 'bad_value']]);
  assert.equal(r.code, 'ai_response_empty');
  const img = R.parseResponse('certificate_extract', JSON.stringify(certResp()), { schema: S.cert });
  assert.deepEqual([img.ok, img.evidenceChecked, img.fields.certificate.verified, img.points[0].verified], [true, false, false, false]);
  assert.equal(R.parseResponse('certificate_extract', JSON.stringify({ ...certResp(), signatory: 'Karimov B.' }), { schema: S.cert, documentText: CERT }).code, 'ai_response_schema');
});

test('P22-7 (R-28 (1) c): "Qaysi kirish — kalibrlanayotgan asbob?" — mpe_source_uut faqat O\'SHA kirishdagi MPE / specification manbalariga', () => {
  const src = (input, name, kind, hw) => ({ input, name, kind, distribution: 'rect', unit: '°C', halfWidth: hw || null, k: null });
  const over = { sources: [
    src('t', 'Tekshirilayotgan termometrning ruxsat etilgan xatosi', 'other', { value: 0.5, quote: 'ruxsat etilgan xatosi ± 0,5 °C', section: '5.4' }),   // s1: UUT + MPE kalit so'zi
    src('t', 'Termometr pasporti', 'specification'),                                                                                                    // s2: UUT + specification
    src('t', 'O\'qish diskretligi', 'resolution'),                                                                                                       // s3: UUT, belgisiz
    src('ts', 'Etalon pasport xatosi', 'specification', { value: 0.05, quote: 'notekisligi ± 0,05 °C dan oshmaydi', section: '5.3' }),                   // s4: etalon — specification
    src('ts', 'Etalon sertifikati', 'certificate', { value: 0.02, quote: 'U = 0,02 °C (k = 2)', section: '5.2' })] };                                    // s5
  const r = parseT(over);
  assert.equal(r.ok, true, r.detail);
  assert.deepEqual(r.flagged, ['s1', 's2', 's4']);
  assert.equal(r.rejected.length, 0);
  assert.ok(!JSON.stringify(r.template).includes('uut'));                                     // javob shablonga yozilmaydi
  // javobsiz: belgili manbalarning sonlari bloklangan; belgisizlari — yo'q
  const none = R.applyUutAnswer(r, '');
  assert.deepEqual([none.uutPending, none.uutInput, none.blockedNumbers, none.template.typeBSources.length], [true, '', ['n1', 'n2'], 5]);
  assert.deepEqual(R.applyUutAnswer(r, 'zz').uutPending, true);                               // noma'lum belgi — javob emas
  assert.deepEqual(R.applyUutAnswer(r, undefined).uutPending, true);
  // javob: t — faqat t ga bog'langan belgili manbalar chiqariladi; etalonning specification manbasi QOLADI (ogohlantirishsiz)
  const a = R.applyUutAnswer(r, 't');
  assert.deepEqual([a.uutPending, a.uutInput, a.blockedNumbers], [false, 't', []]);
  assert.deepEqual(a.template.typeBSources.map(s => s.id), ['s3', 's4', 's5']);
  assert.deepEqual(a.rejected, [{ path: 'sources[0]', code: 'mpe_source_uut' }, { path: 'sources[1]', code: 'mpe_source_uut' }]);
  assert.deepEqual(a.numbers.map(n => [n.id, n.source, n.target]), [['n2', 's4', [1, 'halfWidth']], ['n3', 's5', [2, 'halfWidth']]]);
  const t = R.applyNumbers(a.template, a.numbers, ['n2', 'n3']);
  assert.deepEqual(t.typeBSources.map(s => [s.id, s.halfWidth]), [['s3', null], ['s4', 0.05], ['s5', 0.02]]);     // indeks siljishi to'g'ri
  assert.equal(validate(METH, t).valid, true);
  assert.ok(!JSON.stringify(t).includes('0.5'));                                              // UUT MPE soni hech qayerga o'tmaydi
  // javob: ts — etalon "kalibrlanayotgan asbob" deb belgilansa, uning specification manbasi chiqariladi
  assert.deepEqual(R.applyUutAnswer(r, 'ts').template.typeBSources.map(s => s.id), ['s1', 's2', 's3', 's5']);
  // javob: "Yo'q — sinov / to'g'ridan-to'g'ri o'lchash" — hech narsa chiqarilmaydi, blok yo'q
  const no = R.applyUutAnswer(r, R.UUT_NONE);
  assert.deepEqual([no.uutPending, no.blockedNumbers, no.template.typeBSources.length, no.rejected.length], [false, [], 5, 0]);
  // javobni o'zgartirish — har doim asl qoralamadan (avval chiqarilgan manba qaytadi)
  assert.equal(R.applyUutAnswer(a, R.UUT_NONE).template.typeBSources.length, 5);
  assert.equal(R.applyUutAnswer(a, '').template.typeBSources.length, 5);
  // parseResponse ga javob oldindan berilsa — darhol qo'llanadi; asl natija o'zgarmagan
  assert.deepEqual(R.parseResponse('template_draft', JSON.stringify(tplResp(over)), { ...ctxT, uutInput: 't' }).rejected.map(x => x.code), ['mpe_source_uut', 'mpe_source_uut']);
  assert.equal(r.template.typeBSources.length, 5);
});

test('P22-7 (R-28 (3) b): sertifikat sanasi — oy nomlari lug\'ati (uz lotin / kirill, ru, en); noma\'lum oy / mavjud bo\'lmagan sana — rad', () => {
  const OK = {
    '15 mart 2025': '2025-03-15', '2025-yil 15-mart': '2025-03-15', '15 марта 2025 г.': '2025-03-15', '15 March 2025': '2025-03-15', 'March 15, 2025': '2025-03-15',
    '15-mart 2025-yil': '2025-03-15', '2025 йил 15 март': '2025-03-15', '15 март 2025 йил': '2025-03-15', '15 Mar 2025': '2025-03-15', 'Mar 15, 2025': '2025-03-15',
    '1 yanvar 2026': '2026-01-01', '28 fevral 2026': '2026-02-28', '29 февраля 2024 года': '2024-02-29', '30 aprel 2026': '2026-04-30', '9 may 2026': '2026-05-09', '9 мая 2026': '2026-05-09',
    '1 iyun 2026': '2026-06-01', '1 июля 2026': '2026-07-01', '5 avgust 2026': '2026-08-05', '3 sentabr 2026': '2026-09-03', '3 sentyabr 2026': '2026-09-03', 'Sept. 3, 2026': '2026-09-03',
    '7 oktabr 2026': '2026-10-07', '7 октября 2026 г.': '2026-10-07', '30 noyabr 2026': '2026-11-30', 'November 30, 2026': '2026-11-30', '31 dekabr 2026': '2026-12-31', '31 Dec 2026': '2026-12-31',
    'JANUARY 2, 2026': '2026-01-02', '2 ЯНВАРЯ 2026': '2026-01-02',
  };
  for (const [text, iso] of Object.entries(OK)) assert.equal(R.toIsoDate(text), iso, text);
  const BAD = ['31 aprel 2025', '31 апреля 2025 г.', 'April 31, 2025', '29 fevral 2025', '2025-yil 31-iyun', '15 marz 2025', '15 мартобря 2025', 'Marchember 15, 2025',
    '15 mart 25', 'mart 2025', '15 mart', '0 may 2025', '32 may 2025', '15 mart 2025 va 16 mart 2025', 'taxminan mart 2025', '15 03 2025'];
  for (const text of BAD) assert.equal(R.toIsoDate(text), '', text);
  // sertifikat javobida: oy nomli sana — manba parchasi bilan qabul; noma'lum oy — bad_date
  const doc = CERT.replace('15.01.2026', '2026-yil 15-yanvar').replace('15.01.2027', '15 января 2027 г.');
  const ok = parseC({ date: F('2026-yil 15-yanvar', 'Kalibrlash sanasi: 2026-yil 15-yanvar'), validUntil: F('15 января 2027 г.', 'Amal qilish muddati: 15 января 2027 г.') }, doc);
  assert.deepEqual([ok.ok, ok.fields.date.value, ok.fields.validUntil.value, ok.rejected.length], [true, '2026-01-15', '2027-01-15', 0]);
  const bad = parseC({ date: F('15 yanvarr 2026', 'Kalibrlash sanasi: 2026-yil 15-yanvar'), validUntil: F('31 aprel 2027', 'Amal qilish muddati: 15 января 2027 г.') }, doc);
  assert.deepEqual(bad.rejected.map(x => [x.path, x.code]), [['date', 'bad_date'], ['validUntil', 'bad_date']]);
});

test('yordamchilar: numbersIn, toIsoDate, hasMarkup, looksLikeMpe', () => {
  assert.deepEqual(R.numbersIn('U = 0,02 °C (k = 2); −0.5; ± 1e-3; v1.2.3'), [0.02, 2, -0.5, 0.001]);
  assert.deepEqual(['15.01.2026', '5/1/2026', '2026-01-15', '31.02.2026', '2026/01/15', 'ertaga'].map(R.toIsoDate), ['2026-01-15', '2026-01-05', '2026-01-15', '', '', '']);
  assert.deepEqual(['<script>', 'a < b', 'javascript:alert(1)', 'x onclick=1', '5 > 3 va 2 < 4'].map(R.hasMarkup), [true, false, true, true, false]);
  assert.deepEqual(['Etalon dreyfi', 'MPE', 'класс точности 0,5', 'aniqlik klassi'].map(R.looksLikeMpe), [false, true, true, true]);
});
