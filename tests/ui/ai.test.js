/* P14: AI yordamchi UI — sof HTML quruvchilar (escape, "AI taklifi" belgisi, "hammasini tasdiqlash" yo'q), AI_DRAFT
   holati (faqat DRAFT ga, izoh bilan; builtin da taqiqlangan; hisobotda "RASMIY EMAS"), AI o'chiq holatda modullar
   yuklanmaydi; R-27 (6): shablon muharriridagi "Kim" — rol ro'yxati.
   P22-7 (audit AI-04): AI menyusida faqat a) shablon qoralamasi va b) sertifikat; kirish nuqtalari — shablonlar katalogi va
   etalonlar reestri; nusxa-qo'y rejimida yo'riqnoma + bitta "Nusxalash", inglizcha prompt faqat "Texnik tafsilotlar" da;
   a) da majburiy savol "Qaysi kirish — kalibrlanayotgan asbob?" (egasi qarori R-28 (1) c). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const V = require('../../src/ui/ai/view.js');
const TV = require('../../src/ui/tpl/view.js');
const LV = require('../../src/ui/lab/view.js');
const { UUT_NONE } = require('../../src/templates/mpe.js');
const I = require('../../src/templates/interpreter.js');
const S = require('../../src/storage/index.js');
const { escHtml } = require('../../src/ui/escape.js');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
const TR = dom.window.eval(['src/js/i18n.js', 'src/js/i18n-ext.js', 'src/js/i18n-engine.js', 'src/js/i18n-templates.js', 'src/js/i18n-linter.js', 'src/js/i18n-lab.js', 'src/js/i18n-ai.js'].map(read).join('\n;\n') + '\n;TRANSLATIONS');
const ctx = (lang = 'uz') => ({ t: k => TR[lang][k] ?? k, esc: escHtml, lang });
const frag = html => JSDOM.fragment(html);
const XSS = '<img src=x onerror=alert(1)>';
const SCHEMA = JSON.parse(read('schemas/methodology.schema.json'));

test('AI oynasi: har bir matn escape qilinadi; inline handler yo\'q; "AI taklifi" belgisi bor', () => {
  const pieces = [
    V.menuHTML(ctx()), V.inputHTML('template_draft', ctx()), V.inputHTML('certificate_extract', ctx()),
    V.previewHTML({ fn: 'template_draft', text: XSS + '</textarea><script>alert(1)</script>', hasImage: true, warnings: [{ category: 'email', count: 2 }], promptId: 'uc-ai/template_draft', promptVersion: '1.0.0', exchangeId: 'aix:abc-1"><b>' }, ctx()),
    V.errorHTML('ai_response_schema', XSS, ctx()), V.errorHTML(XSS, '', ctx()), V.rejectedHTML([{ path: XSS, code: XSS }, { path: 'a', code: 'mpe_source_uut' }], ctx()),
    V.reviewTemplateHTML({ template: { id: XSS, model: { formula: XSS }, inputs: [{ symbol: XSS }] }, numbers: [{ id: 'n1', target: [0, 'halfWidth'], source: XSS, input: XSS, field: 'halfWidth', value: 0.02, quote: XSS, section: XSS }], notes: XSS, rejected: [] }, { numbers: {} }, ctx()),
    V.reviewCertificateHTML({ fields: { certificate: { value: XSS, quote: XSS, page: XSS } }, route: 'accredited', unit: XSS, points: [{ x: 0, correction: -0.012, U: 0.02, k: 2, quote: XSS, page: XSS }], evidenceChecked: false, rejected: [] }, { fields: {}, rows: {} }, [{ id: XSS, name: XSS }], ctx()),
  ];
  for (const html of pieces) {
    const f = frag(html);
    assert.equal(f.querySelector('img, script, b'), null, html.slice(0, 80));
    assert.doesNotMatch(html, /\son[a-z]+\s*=\s*["'][^"']*alert/i);
    assert.equal(/<[^>]+\son(click|error|load)\s*=/i.test(html.replace(/&lt;[^&]*&gt;/g, '')), false);
    assert.doesNotMatch(html, /\sstyle\s*=/);
  }
  for (const i of [7, 8]) assert.ok(frag(pieces[i]).querySelector('[data-ai-badge]'), 'AI taklifi belgisi');
  assert.ok(frag(pieces[8]).querySelector('[data-ai-not-verified]'));
  assert.ok(frag(pieces[3]).querySelector('[data-ai-sensitive]').textContent.includes('email — 2'));
  assert.equal(frag(pieces[3]).querySelector('#ai-prompt').value, XSS + '</textarea><script>alert(1)</script>');     // matn — to'liq va o'zgarmagan
  assert.match(frag(pieces[3]).querySelector('[data-ai-link]').getAttribute('href'), /^ai\.html#aix%3Aabc-1/);
  assert.equal(frag(pieces[1]).querySelector('#ai-consent').checked, false);                 // tasdiq belgisi standart holatda qo'yilmagan
  assert.ok(frag(pieces[6]).textContent.includes(TR.uz.ai_rej_mpe_source_uut));
});

test('P22-7: AI menyusida FAQAT a) shablon qoralamasi va b) sertifikat; tushuntirish / manba taklifi AI da yo\'q', () => {
  assert.deepEqual(V.FN_ORDER, ['template_draft', 'certificate_extract']);
  assert.deepEqual([...frag(V.menuHTML(ctx())).querySelectorAll('[data-ai="fn"]')].map(b => b.dataset.fn), ['template_draft', 'certificate_extract']);
  for (const name of ['reviewExplainHTML', 'explainBodyHTML', 'appendixHTML', 'reviewSuggestHTML']) assert.equal(V[name], undefined, name);
  const app = read('src/ui/ai/app.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const re of [/explain/i, /source_suggest/, /UCAINote/, /ai_suggestion/, /appState/, /Calc\.evaluate/, /addTypeBComponent/]) assert.doesNotMatch(app, re);   // joriy hisob o'qilmaydi va o'zgartirilmaydi
  assert.doesNotMatch(read('src/js/report.js'), /UCAINote|aiAppendix/);                        // bosma "AI izohi" ilovasi olib tashlangan
  for (const lang of ['uz', 'ru', 'en']) for (const k of ['ai_fn_explain', 'ai_fn_source_suggest', 'ai_appendix_title', 'ai_expl_include', 'ai_sug_add', 'ai_btn_open']) assert.equal(TR[lang][k], undefined, `${lang}: ${k}`);
});

test('P22-7 nusxa-qo\'y: qisqa yo\'riqnoma (4 qadam, uch tilda) + bitta "Nusxalash"; inglizcha prompt faqat "Texnik tafsilotlar" da', () => {
  const PROMPT = '[uc-ai/template_draft@1.0.0]\nYou assist a metrologist who uses a deterministic measurement-uncertainty calculator';
  for (const lang of ['uz', 'ru', 'en']) {
    const f = frag(V.previewHTML({ fn: 'template_draft', text: PROMPT, hasImage: false, warnings: [], promptId: 'uc-ai/template_draft', promptVersion: '1.0.0', exchangeId: '' }, ctx(lang)));
    const steps = [...f.querySelectorAll('[data-ai-steps] li')].map(li => li.textContent);
    assert.equal(steps.length, 4);
    assert.deepEqual(steps, [1, 2, 3, 4].map(n => TR[lang]['ai_step_' + n]));
    assert.equal(f.querySelectorAll('[data-ai="copy"]').length, 1);
    assert.equal(f.querySelectorAll('.btn-primary').length, 1);                               // yagona asosiy tugma — "Nusxalash"
    assert.equal(f.querySelector('.btn-primary').dataset.ai, 'copy');
    const tech = f.querySelector('details[data-ai-tech]');
    assert.equal(tech.querySelector('summary').textContent, TR[lang].ai_tech);
    assert.equal(tech.open, false);                                                           // standart holatda yopiq
    assert.equal(tech.querySelector('#ai-prompt').value, PROMPT);
    assert.equal(tech.querySelector('#ai-prompt').readOnly, true);
    tech.remove();
    assert.ok(!f.textContent.includes('You assist') && !f.textContent.includes('uc-ai/template_draft'), 'prompt asosiy oynada ko\'rinmaydi');
    // "o'z kaliti" — ikkinchi usul, alohida ochiladigan qismda
    assert.ok(f.querySelector('details[data-ai-own] [data-ai="own-key"]'));
    assert.equal(f.querySelector('details[data-ai-own]').open, false);
  }
  assert.equal(TR.uz.ai_tech, 'Texnik tafsilotlar');
  assert.equal(TR.uz.ai_copy, 'Nusxalash');
});

test('P22-7 (R-28 (1) c): a) da majburiy savol — javobsiz MPE / specification manba soni tasdiqlanmaydi; saqlash BLOKLANMAYDI, AI_DRAFT → DRAFT bloklanadi', () => {
  const res = { template: { id: 'AI-1', model: { formula: 'E = t - ts' }, inputs: [{ symbol: 't' }, { symbol: 'ts' }] }, notes: '', rejected: [],
    numbers: [{ id: 'n1', target: [0, 'halfWidth'], source: 's1', input: 't', field: 'halfWidth', value: 0.5, quote: 'q', section: '' }, { id: 'n2', target: [1, 'halfWidth'], source: 's2', input: 'ts', field: 'halfWidth', value: 0.02, quote: 'q', section: '' }] };
  const pending = frag(V.reviewTemplateHTML({ ...res, uutInput: '', uutPending: true, blockedNumbers: ['n1'] }, { numbers: {} }, ctx()));
  const sel = pending.querySelector('select#ai-uut[data-ai-change="uut"]');
  assert.deepEqual([...sel.options].map(o => o.value), ['', 't', 'ts', UUT_NONE]);
  assert.equal(sel.value, '');
  assert.equal(pending.querySelector('[data-ai-uut] label').firstChild.textContent.trim(), 'Qaysi kirish — kalibrlanayotgan asbob?');
  assert.ok(sel.options[3].textContent.includes('sinov'));
  const n1 = pending.querySelector('[data-ai-number="n1"]'), n2 = pending.querySelector('[data-ai-number="n2"]');
  assert.equal(n1.querySelector('[data-ai="num-ok"]').disabled, true);                        // tugma faol emas, izoh bilan
  assert.ok(n1.querySelector('[data-ai-uut-wait]').textContent.trim());
  assert.equal(n2.querySelector('[data-ai="num-ok"]').disabled, false);
  // egasi qarori (2026-12-01): saqlash bloklanmaydi — javobsiz qoralama ham AI_DRAFT bo'lib saqlanadi
  assert.equal(pending.querySelector('[data-ai="save-template"]').disabled, false);
  assert.equal(pending.querySelector('[data-ai-draft-wait]').textContent, TR.uz.ai_uut_draft_wait);
  const done = frag(V.reviewTemplateHTML({ ...res, uutInput: 'ts', uutPending: false, blockedNumbers: [] }, { numbers: {} }, ctx()));
  assert.equal(done.querySelector('#ai-uut').value, 'ts');
  assert.equal(done.querySelector('[data-ai-number="n1"] [data-ai="num-ok"]').disabled, false);
  assert.equal(done.querySelector('[data-ai="save-template"]').disabled, false);
  assert.equal(done.querySelector('[data-ai-draft-wait]'), null);
  // kontroller: javobsiz saqlanmaydi; javob auditga — faqat tartib raqami / none (belgi matni emas); shablonga yozilmaydi
  const app = read('src/ui/ai/app.js');
  assert.doesNotMatch(app, /uut_required/);                                                   // saqlash yo'lida blok yo'q
  assert.match(app, /if \(ok && kind === 'numbers' && \(S\.result\.blockedNumbers \|\| \[\]\)\.includes\(n\)\) return;/);   // (a) belgili manba sonini tasdiqlash — bloklangan
  assert.match(app, /audit\('ai_uut', \{ field: Store\.uutField\(S\.result\.template\.id\), outcome: a === UUT_NONE \? 'none' : `inputs\[\$\{/);
  for (const lang of ['uz', 'ru', 'en']) for (const k of ['ai_uut_q', 'ai_uut_pick', 'ai_uut_none', 'ai_uut_hint', 'ai_uut_wait', 'ai_uut_draft_wait', 'ed_uut_required', 'ed_uut_hint', 'ai_rej_mpe_source_uut']) assert.ok(TR[lang][k], `${lang}: ${k}`);
});

test('P22-7 (egasi qarori 2026-12-01): javobsiz qoralama saqlanadi; DRAFT ga o\'tish — javob auditda yoki muharrirda; manbalar chiqariladi', async () => {
  const { IDBFactory } = require('fake-indexeddb');
  const M = require('../../src/templates/mpe.js');
  const db = await new S.LocalAdapter({ indexedDB: new IDBFactory(), name: 'uc-ai-uut' }).open();
  const n3 = v => ({ uz: v, ru: v, en: v });
  const tpl = { schemaVersion: 'uc-template/1', id: 'AI-u1', version: '0.1.0', status: 'AI_DRAFT', domain: 'TESTING', section: 'general', evaluationMode: 'GUM_BOTTOM_UP',
    title: n3('a'), standards: [], labCount: null, ref: 'ai-draft', measurand: { symbol: 'E', name: n3('a'), unit: '°C' }, model: { formula: 'E = t - ts' },
    inputs: [{ symbol: 't', name: n3('t'), unit: '°C', kind: 'observation' }, { symbol: 'ts', name: n3('ts'), unit: '°C', kind: 'reference' }],
    typeBSources: [{ id: 's1', input: 't', name: n3('Termometrning ruxsat etilgan xatosi'), kind: 'other', distribution: 'rect', halfWidth: null },
      { id: 's2', input: 't', name: n3('Pasport'), kind: 'specification', distribution: 'rect', halfWidth: null },
      { id: 's3', input: 'ts', name: n3('Etalon pasporti'), kind: 'specification', distribution: 'rect', halfWidth: null }] };
  assert.equal(I.checkTemplate(tpl, SCHEMA).valid, true);
  // 1) javobsiz qoralama AI_DRAFT bo'lib SAQLANADI (bloklanmaydi)
  await db.save('templates', tpl, { actor: 'admin', reason: 'ai_draft', action: 'create' });
  assert.equal((await db.get('templates', 'AI-u1@0.1.0') || (await db.list('templates'))[0]).status, 'AI_DRAFT');
  // 2) javob yo'q — o'tish bloklangan
  assert.equal(await S.uutAnswerFor(db, 'AI-u1'), '');
  assert.equal(I.transition(tpl, 'DRAFT', { by: 'admin', note: 'Metodika bilan solishtirildi', uutAnswered: !!(await S.uutAnswerFor(db, 'AI-u1')) }).error, 'ai_draft_uut_required');
  // 3) javob auditda (ko'rib chiqishda yoki muharrirda berilgan) — o'tish ochiladi; boshqa shablonning javobi hisobga olinmaydi
  await S.aiAudit(db, { action: 'ai_uut', fn: 'template_draft', role: 'admin', field: S.uutField('AI-other'), outcome: 'none' });
  assert.equal(await S.uutAnswerFor(db, 'AI-u1'), '');
  await S.aiAudit(db, { action: 'ai_uut', fn: 'template_draft', role: 'admin', field: S.uutField('AI-u1'), outcome: 'inputs[0]' });
  assert.equal(await S.uutAnswerFor(db, 'AI-u1'), 'inputs[0]');
  const ok = I.transition(tpl, 'DRAFT', { by: 'admin', note: 'Metodika bilan solishtirildi', uutAnswered: !!(await S.uutAnswerFor(db, 'AI-u1')) });
  assert.equal(ok.template.status, 'DRAFT');
  // auditda belgi matni emas — faqat tartib raqami / none va shablon ID
  const trail = await S.aiAuditTrail(db);
  assert.deepEqual(trail.map(e => [e.action, e.after.field, e.after.outcome]), [['ai_uut', 'uutInput:AI-other', 'none'], ['ai_uut', 'uutInput:AI-u1', 'inputs[0]']]);
  // 4) muharrirda javob: tanlangan kirishdagi MPE / specification manbalar chiqariladi; boshqa kirishdagi specification qoladi
  const d = M.dropUutSources(ok.template, 't');
  assert.deepEqual([d.dropped, d.template.typeBSources.map(x => x.id)], [['s1', 's2'], ['s3']]);
  assert.equal(I.checkTemplate(d.template, SCHEMA).valid, true);
  assert.ok(!JSON.stringify(d.template).includes('uut'));                                      // javob shablonga yozilmaydi
  assert.deepEqual([M.dropUutSources(tpl, M.UUT_NONE).dropped, M.dropUutSources(tpl, 'zz').dropped, M.dropUutSources(tpl, '').dropped], [[], [], []]);
  assert.equal(tpl.typeBSources.length, 3);
  assert.deepEqual(['t', 'ts', M.UUT_NONE, '', 'zz', undefined].map(v => M.isUutAnswer(tpl, v)), [true, true, true, false, false, false]);
  // muharrir: savol AI_DRAFT da ko'rinadi; o'tish yo'li javobni tekshiradi
  const ed = read('src/ui/tpl/app.js');
  assert.match(ed, /\$\{tpl\.status === 'AI_DRAFT' \? `<div class="tpl-ed-row" data-ed-uut="1">/);
  assert.match(ed, /uutAnswered = isUutAnswer\(cur, uutPick\) \|\| !!\(db && await Store\.uutAnswerFor\(db, cur\.id\)\);/);
  assert.match(ed, /if \(r\.error === 'ai_draft_uut_required'\) \{ toast\(t\('ed_uut_required'\), 'error', 6000\); return; \}/);
  await db.close();
});

test('P22-7 kirish nuqtalari: faqat shablonlar katalogi (a) va etalonlar reestri (b); AI o\'chiq — havola → laboratoriya sozlamalari', () => {
  const doc = new JSDOM(read('index.html')).window.document;
  const open = [...doc.querySelectorAll('[data-ai-open]')];
  assert.deepEqual(open.map(b => [b.dataset.aiOpen, b.hidden, !!b.closest('.tpl-toolbar')]), [['template_draft', true, true]]);
  // yuqori panelda va boshqa yorliqlarda AI tugmasi yo'q (P22-5: katalog qobiq ichida — `#tab-templates`; kirish nuqtasi o'sha bitta)
  assert.equal(doc.querySelector('.topbar [data-ai-open], #side-nav [data-ai-open]'), null);
  assert.deepEqual([...doc.querySelectorAll('#app [data-ai-open]')].map(b => b.closest('.tab-panel').id), ['tab-templates']);
  const setup = [...doc.querySelectorAll('[data-ai-setup]')];
  assert.deepEqual(setup.map(b => [b.dataset.aiSetup, b.hasAttribute('data-open-lab'), b.dataset.i18n, !!b.closest('.tpl-toolbar')]), [['template_draft', true, 'ai_setup_link', true]]);
  assert.equal(TR.uz.ai_setup_link, 'AI yordamida qoralama (sozlamada yoqiladi)');
  // etalonlar reestri (dinamik chiziladi): yoqilgan — tugma; o'chiq — havola (rolga qarab faol yoki izoh)
  const list = ai => frag(LV.standardsListHTML({ standards: [], readOnly: false, ai }, ctx()));
  const on = list({ enabled: true, canToggle: true });
  assert.deepEqual([on.querySelector('[data-ai-open]').dataset.aiOpen, on.querySelector('[data-ai-open]').hidden, on.querySelector('[data-ai-setup]').hidden], ['certificate_extract', false, true]);
  const off = list({ enabled: false, canToggle: true });
  assert.deepEqual([off.querySelector('[data-ai-open]').hidden, off.querySelector('[data-ai-setup]').hidden, off.querySelector('[data-ai-setup]').tagName, off.querySelector('[data-ai-setup]').hasAttribute('data-open-lab')], [true, false, 'BUTTON', true]);
  const emp = list({ enabled: false, canToggle: false });
  assert.deepEqual([emp.querySelector('[data-ai-setup]').tagName, emp.querySelector('[data-ai-setup]').hasAttribute('data-open-lab')], ['SPAN', false]);   // xodimga — faqat izoh
  assert.ok(emp.querySelector('[data-ai-setup-note]').textContent.includes(TR.uz.ai_setup_admin));
  assert.equal(list(null).querySelector('[data-ai-open], [data-ai-setup]'), null);
  // boshqa hech bir manba faylida AI kirish nuqtasi yo'q
  const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  const withEntry = walk('src').filter(f => f.endsWith('.js') && /data-ai-open=/.test(read(f).replace(/\/\*[\s\S]*?\*\//g, '')));
  assert.deepEqual(withEntry, ['src/ui/lab/view.js']);
  for (const h of ['admin.html', 'superadmin.html', 'validation.html', 'ai.html', 'privacy.html', 'terms.html']) assert.doesNotMatch(read(h), /data-ai-open/);
});

test('tasdiqlash: har bir son / maydon alohida; nuqtalarda "qatorni tasdiqlash"; "hammasini tasdiqlash" tugmasi yo\'q (S-5 b)', () => {
  const res = { template: { id: 'AI-1', model: { formula: 'y = x' } }, numbers: [1, 2, 3].map(n => ({ id: 'n' + n, target: [n - 1, 'halfWidth'], source: 's' + n, input: 'x', field: 'halfWidth', value: n / 100, quote: 'q', section: '' })), notes: '', rejected: [] };
  const f = frag(V.reviewTemplateHTML(res, { numbers: { n2: 'confirmed', n3: 'rejected' } }, ctx()));
  assert.deepEqual([...f.querySelectorAll('[data-ai-number]')].map(r => [r.dataset.aiNumber, r.querySelector('[data-ai-state]').dataset.aiState, r.querySelectorAll('button').length]), [['n1', 'pending', 2], ['n2', 'confirmed', 0], ['n3', 'rejected', 0]]);
  const cert = { fields: { certificate: { value: 'KS-1', quote: 'q', page: '1' }, date: { value: '2026-01-15', quote: 'q', page: '1' } }, route: '', unit: '°C', evidenceChecked: true, rejected: [],
    points: [{ x: 0, correction: 0, U: 0.02, k: 2, quote: 'q', page: '' }, { x: 50, correction: 0.01, U: 0.03, k: null, quote: 'q', page: '' }] };
  const c = frag(V.reviewCertificateHTML(cert, { fields: {}, rows: { 1: 'confirmed' } }, [], ctx()));
  assert.equal(c.querySelectorAll('[data-ai="row-ok"]').length, 1);
  assert.equal(c.querySelectorAll('[data-ai="field-ok"]').length, 2);
  assert.equal(c.querySelector('[data-ai-row="1"]').textContent.includes('—'), true);        // k berilmagan — bo'sh (2 emas)
  for (const html of [V.reviewTemplateHTML(res, { numbers: {} }, ctx()), V.reviewCertificateHTML(cert, { fields: {}, rows: {} }, [], ctx())]) {
    assert.equal(frag(html).querySelector('[data-ai*="all"]'), null);
    assert.doesNotMatch(html, /hammasini/i);
  }
  assert.doesNotMatch(read('src/ui/ai/app.js'), /confirm-all|acceptAll|confirmAll/);
});

test('AI_DRAFT: sxemada bor; faqat DRAFT ga, izoh >= 10 belgi bilan; orqaga yo\'l yo\'q; builtin da taqiqlangan; APPROVED ga to\'g\'ridan-to\'g\'ri emas', () => {
  const tpl = { schemaVersion: 'uc-template/1', id: 'AI-t1', version: '0.1.0', status: 'AI_DRAFT', domain: 'TESTING', section: 'general', evaluationMode: 'GUM_BOTTOM_UP',
    title: { uz: 'a', ru: 'a', en: 'a' }, standards: [], labCount: null, ref: 'ai-draft', measurand: { symbol: 'y', name: { uz: 'a', ru: 'a', en: 'a' }, unit: '' },
    model: { formula: 'y = x' }, inputs: [{ symbol: 'x', name: { uz: 'a', ru: 'a', en: 'a' }, unit: '', kind: 'observation' }], typeBSources: [] };
  assert.equal(I.checkTemplate(tpl, SCHEMA).valid, true);
  assert.match(I.checkTemplate(tpl, SCHEMA, { builtin: true }).errors.join(), /AI_DRAFT: not allowed in builtin/);
  assert.deepEqual(['DRAFT', 'REVIEWED', 'APPROVED', 'RETIRED'].map(s => I.canTransition('AI_DRAFT', s)), [true, false, false, false]);
  assert.deepEqual(['DRAFT', 'REVIEWED', 'APPROVED', 'RETIRED'].map(s => I.canTransition(s, 'AI_DRAFT')), [false, false, false, false]);
  assert.equal(I.transition(tpl, 'DRAFT', { by: 'admin', note: 'qisqa' }).error, 'ai_draft_note_required');
  assert.equal(I.transition(tpl, 'DRAFT', { by: 'admin' }).error, 'ai_draft_note_required');
  assert.equal(I.transition(tpl, 'APPROVED', { by: 'admin', note: 'Hammasi tekshirildi' }).error, 'bad_transition');
  // (b) "kalibrlanayotgan asbob" savoliga javobsiz AI_DRAFT → DRAFT bloklanadi (egasi qarori 2026-12-01); izoh tekshiruvi undan oldin
  assert.equal(I.transition(tpl, 'DRAFT', { by: 'admin', note: 'Metodika bilan solishtirildi' }).error, 'ai_draft_uut_required');
  assert.equal(I.transition(tpl, 'DRAFT', { by: 'admin', note: 'Metodika bilan solishtirildi', uutAnswered: 'yes' }).error, 'ai_draft_uut_required');
  assert.equal(I.transition(tpl, 'DRAFT', { by: 'admin', note: 'qisqa', uutAnswered: true }).error, 'ai_draft_note_required');
  assert.equal(tpl.status, 'AI_DRAFT');                                                        // asl obyekt o'zgarmagan
  const r = I.transition(tpl, 'DRAFT', { by: 'admin', note: 'Metodika bilan solishtirildi', at: '2026-11-20T10:00:00.000Z', uutAnswered: true });
  assert.deepEqual([r.template.status, r.template.history.at(-1).by, r.template.history.at(-1).note], ['DRAFT', 'admin', 'Metodika bilan solishtirildi']);
  assert.equal(I.checkTemplate(r.template, SCHEMA).valid, true);
  // ichki shablonlarning birortasi ham AI_DRAFT emas
  for (const f of fs.readdirSync(path.join(ROOT, 'templates/builtin')).filter(f => f.endsWith('.json') && f !== 'index.json')) assert.notEqual(JSON.parse(read('templates/builtin/' + f)).status, 'AI_DRAFT', f);
});

test('AI_DRAFT shablon bilan hisobot: "RASMIY EMAS" suv belgisi va banner (uch tilda); boshqa holatlarda yo\'q', () => {
  for (const lang of ['uz', 'ru', 'en']) {
    const f = frag(TV.reportNoticeHTML({ id: 'AI-1', version: '0.1.0', status: 'AI_DRAFT' }, ctx(lang), null));
    assert.equal(f.querySelector('[data-report-watermark][data-ai-draft]').textContent, TR[lang].fnd_unofficial);
    assert.ok(f.querySelector('[data-report-unofficial][data-ai-draft]').textContent.includes('AI_DRAFT'));
    assert.ok(f.querySelector('[data-draft-warning]'));
  }
  for (const status of ['DRAFT', 'REVIEWED', 'APPROVED']) assert.equal(frag(TV.reportNoticeHTML({ id: 'T-1', version: '1.0.0', status }, ctx(), null)).querySelector('[data-report-watermark]'), null);
  assert.ok(frag(TV.statusBadge('AI_DRAFT', ctx())).textContent.includes('AI_DRAFT'));
  // hisobot qatlami (src/report/) dagi belgilash bilan bir xil sinflar
  assert.match(read('src/report/findings.js'), /class="report-watermark" data-report-watermark="1"/);
});

test('R-27 (6): shablon muharriridagi "Kim" — rol ro\'yxati (erkin matn yo\'q); auditga faqat rol yoziladi', () => {
  const f = frag(TV.roleSelectHTML('employee', ctx()));
  const sel = f.querySelector('select#ed-by');
  assert.deepEqual([...sel.options].map(o => o.value), ['admin', 'employee', 'superadmin', 'guest']);
  assert.equal(sel.value, 'employee');
  assert.equal(frag(TV.roleSelectHTML('Karimov Bobur', ctx())).querySelector('select').value, 'guest');
  assert.deepEqual(['admin', 'Karimov B.', '', undefined, '<b>'].map(TV.editorRole), ['admin', 'guest', 'guest', 'guest', 'guest']);
  assert.deepEqual([...TV.EDITOR_ROLES].sort(), [...require('../../src/engine/index.js').REGISTRY_ROLES].sort());   // P11 dagi rollar bilan bir xil
  const app = read('src/ui/tpl/app.js');
  assert.doesNotMatch(app, /<input[^>]*id="ed-by"/);
  assert.doesNotMatch(app, /\(\$\('ed-by'\) \|\| \{\}\)\.value/);
  assert.match(app, /await db\.save\('templates', tpl, \{ actor: edRole\(\), reason, action \}\)/);
  assert.match(app, /return Store\.cleanRole\(View\.editorRole\(/);
  for (const lang of ['uz', 'ru', 'en']) assert.doesNotMatch(TR[lang].ed_by, /login|логин/i);
  assert.equal(S.cleanRole(TV.editorRole('superadmin')), 'superadmin');
});

test('AI o\'chiq (standart): AI modullari statik yuklanmaydi; yagona kirish — ai-boot.js dagi dinamik import; tugmalar yashirin', () => {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(scripts.filter(s => /src\/ai\/|src\/ui\/ai\//.test(s)), []);
  assert.ok(scripts.includes('src/ui/ai-boot.js'));
  for (const b of [...html.matchAll(/<button[^>]*data-ai-open[^>]*>/g)]) assert.match(b[0], /\shidden[\s>]/);
  assert.equal([...html.matchAll(/<button[^>]*data-ai-open/g)].length, 1);                    // P22-7: faqat shablonlar katalogida (ikkinchisi — reestr oynasida, dinamik)
  const code = f => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  const importers = walk('src').filter(f => f.endsWith('.js') && !f.startsWith('src/ai/') && !f.startsWith('src/ui/ai/') && /from\s*['"][^'"]*\/ai\/|import\s*\(\s*['"][^'"]*\/ai\//.test(code(f)));
  assert.deepEqual(importers, ['src/ui/ai-boot.js']);
  const boot = code('src/ui/ai-boot.js');
  assert.doesNotMatch(boot, /^\s*import\s[^(]*['"][^'"]*\/ai\//m);                             // statik import yo'q
  assert.match(boot, /if \(!b \|\| !enabled\) return;\s*const m = await import\('\.\/ai\/app\.js'\);\s*m\.open\(b\.dataset\.aiOpen\);/);
  assert.equal(S.LAB_DEFAULTS.aiEnabled, false);
  // dvigatel AI qatlamini bilmaydi
  assert.deepEqual(walk('src/engine').concat(walk('src/report')).filter(f => f.endsWith('.js') && /\/ai\/|ai-boot|UCAINote/.test(code(f))), []);
});

test('AI o\'chiq / yoqilgan (jsdom): o\'chiq holatda bosish hech narsa yuklamaydi; sozlama hodisasi tugmani ko\'rsatadi', async () => {
  const d = new JSDOM('<!doctype html><body><button data-ai-open="template_draft" hidden>AI</button><button data-ai-setup="template_draft" data-open-lab="1">sozlamada yoqiladi</button></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
  let imports = 0;
  const src = read('src/ui/ai-boot.js').replace(/^import .*$/m, 'const LocalAdapter = function () { this.open = async () => { throw new Error("no idb"); }; }; const getLabSettings = async () => ({}); const canToggleAi = role => role !== "employee";')
    .replace("await import('./ai/app.js')", '(window.__imports++, { open(fn) { window.__opened = fn; } })');
  d.window.__imports = 0;
  d.window.i18n = { t: k => k };
  let sessionRole = 'admin';
  d.window.AuthManager = { getSession: () => ({ role: sessionRole }) };
  d.window.eval('(async () => {' + src + '})()');
  await new Promise(r => setTimeout(r, 20));
  const btn = d.window.document.querySelector('[data-ai-open]'), setup = d.window.document.querySelector('[data-ai-setup]');
  assert.deepEqual([btn.hidden, setup.hidden, setup.disabled], [true, false, false]);          // o'chiq: havola ko'rinadi (admin uchun faol)
  assert.deepEqual([d.window.UCAI.enabled(), d.window.UCAI.canToggle()], [false, true]);
  sessionRole = 'employee';
  d.window.document.dispatchEvent(new d.window.CustomEvent('screenchange', { detail: { screen: 'dash' } }));
  assert.deepEqual([setup.disabled, setup.title], [true, 'ai_setup_admin']);                    // xodimga — faol emas, izoh bilan
  sessionRole = 'admin';
  btn.click();
  await new Promise(r => setTimeout(r, 10));
  assert.equal(d.window.__imports, 0);                                                        // o'chiq — hech narsa yuklanmaydi
  d.window.document.dispatchEvent(new d.window.CustomEvent('uc:lab-settings', { detail: { aiEnabled: true } }));
  assert.deepEqual([btn.hidden, setup.hidden, d.window.UCAI.enabled()], [false, true, true]);
  btn.click();
  await new Promise(r => setTimeout(r, 10));
  assert.deepEqual([d.window.__imports, d.window.__opened], [1, 'template_draft']);             // kirish nuqtasidagi funksiya bilan ochiladi
  d.window.document.dispatchEvent(new d.window.CustomEvent('uc:lab-settings', { detail: { aiEnabled: false } }));
  assert.deepEqual([btn.hidden, setup.hidden], [true, false]);
  void imports;
});
