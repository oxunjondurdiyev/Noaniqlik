/* P04: shablonlar UI HTML quruvchilari (src/ui/tpl/view.js) — escape, bo'limlar, qidiruv,
   DRAFT va "Namunaviy ma'lumot — real emas" ogohlantirishlari (katalog, panel, hisobot). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const V = require('../../src/ui/tpl/view.js');
const T = require('../../src/templates/interpreter.js');
const { escHtml } = require('../../src/ui/escape.js');
const { templates, byId, ROOT } = require('./lib.js');
const { expectedStatus } = require('../tools/expected-status.js');

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://example.test/', runScripts: 'outside-only' });
const TR = dom.window.eval(['src/js/i18n.js', 'src/js/i18n-ext.js', 'src/js/i18n-engine.js', 'src/js/i18n-templates.js', 'src/js/i18n-shell.js', 'src/js/i18n-flow.js', 'src/js/i18n-advisor.js']
  .map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n') + '\n;TRANSLATIONS');
const ctx = lang => ({ t: k => { if (!(k in TR[lang])) throw new Error('i18n kaliti yo\'q: ' + lang + '.' + k); return TR[lang][k]; }, esc: escHtml, lang });
const entries = templates.map(x => ({ tpl: x.tpl, local: false }));
const frag = html => JSDOM.fragment(html);

test('katalog: 5 bo\'lim (qurilish, oziq-ovqat/kimyo, elektr, kalibrlash, umumiy — P10 dan), 44 karta (35 + P08 R-01 + P09 TD-01…TD-04 + P10 SP-01…SP-04)', () => {
  const f = frag(V.catalogHTML(entries, '', ctx('uz')));
  assert.deepEqual([...f.querySelectorAll('[data-section]')].map(s => s.dataset.section), ['construction', 'food_chem', 'electrical', 'calibration', 'general']);
  assert.equal(f.querySelectorAll('.tpl-card').length, 45);   // + P07 MV-01 (vektor model)
  assert.match(f.textContent, /Qurilish materiallari va metallar/);
  assert.match(frag(V.catalogHTML(entries, '', ctx('ru'))).textContent, /Электробезопасность/);
});

test('katalog qidiruvi: "10180" → faqat T-03; karta: holat, standartlar, laboratoriyalar soni', () => {
  const f = frag(V.catalogHTML(entries, '10180', ctx('uz')));
  const cards = f.querySelectorAll('.tpl-card');
  assert.equal(cards.length, 1);
  const c = cards[0];
  assert.match(c.textContent, /T-03/);
  assert.match(c.querySelector('.tpl-badge').textContent, /DRAFT/);
  assert.match(c.textContent, /ГОСТ 10180/);
  assert.match(c.querySelector('.tpl-meta').textContent, /39/);
});

test('"demo": true belgili har bir shablon kartasida ogohlantirish bor; qolganlarida yo\'q', () => {
  for (const { tpl } of templates) {
    const raw = JSON.stringify(tpl);
    const f = frag(V.cardHTML({ tpl }, ctx('uz')));
    const has = !!f.querySelector('[data-demo-warning]');
    assert.equal(has, raw.includes('"demo":true'), tpl.id);
    if (has) assert.match(f.textContent, /Namunaviy ma'lumot — real emas/);
  }
});

test('XSS: shablon matnlari escape qilinadi (katalog, panel, hisobot)', () => {
  const evil = JSON.parse(JSON.stringify(byId['T-11']));
  evil.title.uz = '<img src=x onerror=alert(1)>';
  evil.id = 'X"><script>';
  evil.standards = [{ code: '<b>ГОСТ</b>', edition: null, labCount: null }];
  const html = V.cardHTML({ tpl: evil }, ctx('uz'));
  assert.ok(!/<img|<script|<b>/.test(html), html);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  const b = T.buildState(evil, {}, { allowMissing: true, ui: true, lang: 'uz' }).state;
  const banner = V.bannerHTML(b, T.missingInState(b), ctx('uz'));
  const notice = V.reportNoticeHTML(b.template, ctx('uz'));
  for (const h of [banner, notice]) {
    assert.ok(!/<img|<script|<b>ГОСТ/.test(h), h);
    assert.match(h, /&lt;b&gt;ГОСТ&lt;\/b&gt;/);
  }
});

test('panel: DRAFT ogohlantirishi, o\'zgarmaslar, korrelyatsiya savoli, kiritilmagan manba, bo\'sh maydonlar', () => {
  const b = T.buildState(byId['T-03'], {}, { allowMissing: true, ui: true, lang: 'uz' }).state;
  const f = frag(V.bannerHTML(b, T.missingInState(b), ctx('uz')));
  assert.match(f.querySelector('[data-draft-warning]').textContent, /Shablon tasdiqlanmagan \(DRAFT\)/);
  assert.ok(f.querySelector('[data-tpl-const="alpha"]'));
  assert.ok(f.querySelector('[data-tpl-include="0"]'), 'namunaning o\'zgaruvchanligi');
  assert.match(f.querySelector('.tpl-missing').textContent, /kuzatuvlar/);
  const b11 = T.buildState(byId['T-11'], {}, { allowMissing: true, ui: true, lang: 'ru' }).state;
  const f11 = frag(V.bannerHTML(b11, [], ctx('ru')));
  assert.equal(f11.querySelector('[data-tpl-corr="0"]').checked, true);
  assert.match(f11.textContent, /одним и тем же прибором/);
  const b14 = T.buildState(byId['T-14'], {}, { allowMissing: true, ui: true, lang: 'en' }).state;
  const f14 = frag(V.bannerHTML(b14, [], ctx('en')));
  assert.ok(f14.querySelector('[data-tpl-const="alpha_t"][data-kind="aux"]'));
});

test('hisobot belgisi: DRAFT va demo uch tilda; APPROVED da DRAFT belgisi yo\'q', () => {
  const meta = T.buildState(byId['legacy-mass'], { useSample: true }, { ui: true }).meta;
  for (const [l, draft, demo] of [['uz', 'Shablon tasdiqlanmagan (DRAFT)', "Namunaviy ma'lumot — real emas"],
    ['ru', 'Шаблон не утверждён (DRAFT)', 'Пример данных — не реальные'], ['en', 'Template not approved (DRAFT)', 'Sample data — not real']]) {
    const f = frag(V.reportNoticeHTML(meta, ctx(l)));
    assert.equal(f.querySelector('[data-draft-warning]').textContent.replace('⚠ ', ''), draft);
    assert.equal(f.querySelector('[data-demo-warning]').textContent.replace('⚠ ', ''), demo);
  }
  const f = frag(V.reportNoticeHTML({ ...meta, status: 'APPROVED', demo: false }, ctx('uz')));
  assert.equal(f.querySelector('[data-draft-warning]'), null);
  assert.equal(f.querySelector('[data-demo-warning]'), null);
});

test('missingInState: bo\'sh yarim kenglik, k, o\'zgarmas va kuzatuv; to\'ldirilgach bo\'sh', () => {
  const tpl = byId['T-14'];
  const s = T.buildState(tpl, {}, { allowMissing: true, ui: true }).state;
  const types = T.missingInState(s).map(m => m.type + ':' + (m.id || m.symbol));
  for (const x of ['observation:x', 'observation:x_loyiha', 'halfWidth:x_cert', 'k:x_cert', 'constant:alpha_t', 'constant:dt']) assert.ok(types.includes(x), x);
  s.measurements = { x: [1, 2, 3], x_loyiha: [2] };
  s.typeB = s.typeB.map(c => ({ ...c, halfWidth: c.sourceId === 'x_temp' ? c.halfWidth : 0.1, k: 2 }));
  s.template.aux = { alpha_t: 1e-5, dt: 2 };
  assert.deepEqual(T.missingInState(s), []);
  assert.deepEqual(T.missingInState({ params: ['x'] }), [], 'shablonsiz holat');
});

test('index.html: katalog ekrani, panel joyi, modul skripti va i18n fayli ulangan', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const s of ['id="tab-templates"', 'id="tpl-filters"', 'id="tpl-catalog"', 'id="template-box"', 'id="tpl-modal"', 'src="src/ui/tpl/app.js"', 'src="src/js/i18n-templates.js"', 'data-open-templates']) {
    assert.ok(html.includes(s), s);
  }
  assert.ok(!html.includes('id="templates-screen"'), 'P22-5: alohida katalog ekrani yo\'q — qobiq ichidagi yorliq');
});

/* ─── P22-5 (audit UX-12): ixcham karta, ixcham validatsiya belgisi, "Batafsil", filtrlar paneli ─── */
const crypto = require('node:crypto');
const { canonicalizeJcs } = require('../../src/storage/canonical.js');
const { templateValidation } = require('../../src/templates/validation-status.js');
const { ENGINE_VERSION } = require('../../src/engine/version.js');
const F = require('../../src/ui/tpl/filter.js');
const FM = require('../../src/ui/tpl/formula.js');
const VFILE = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/validation/builtin.json'), 'utf8'));
const nodeHash = tpl => crypto.createHash('sha256').update(canonicalizeJcs(tpl), 'utf8').digest('hex');
const vctx = lang => ({ ...ctx(lang), exampleWords: ['Namuna', 'Пример', 'Example'],
  validationOf: (tpl, local) => templateValidation(VFILE, { templateId: tpl.id, templateHash: local ? null : nodeHash(tpl), engineVersion: ENGINE_VERSION, builtin: !local }) });

test('P22-5 karta: ko\'rinadigan qism — ID, holat, nom, formula, standartlar, laboratoriyalar soni, usul belgisi, ikki tugma; qolgani "Batafsil" ichida', () => {
  for (const lang of ['uz', 'ru', 'en']) for (const { tpl } of templates) {
    const c = frag(V.cardHTML({ tpl, local: false }, vctx(lang))).querySelector('.tpl-card');
    const more = c.querySelector('details.tpl-more');
    assert.ok(more && !more.open, tpl.id + ': "Batafsil" standart holatda yopiq');
    assert.equal(more.querySelector('summary').textContent, TR[lang].tpl_more);
    const outside = sel => [...c.querySelectorAll(sel)].filter(el => !more.contains(el));
    assert.equal(outside('.tpl-id').length, 1); assert.equal(outside('.tpl-badge').length, 1); assert.equal(outside('.tpl-card-title').length, 1);
    assert.equal(outside('.tpl-card-formula').length, 1); assert.equal(outside('.tpl-meta').length, 1);
    assert.deepEqual(outside('.tpl-meta dt').map(d => d.textContent), [TR[lang].tpl_standards, TR[lang].tpl_labs]);
    // usul belgisi — filtrdagi nom bilan
    const mode = outside('[data-tpl-mode]');
    assert.equal(mode.length, 1);
    assert.equal(mode[0].dataset.tplMode, F.modeOf(tpl));
    assert.ok(mode[0].textContent.startsWith(TR[lang]['tpl_mode_' + F.modeOf(tpl)]), tpl.id);
    assert.equal(!!mode[0].querySelector('[data-tpl-beta]'), tpl.evaluationMode === 'MICROBIOLOGY');
    if (tpl.evaluationMode === 'MICROBIOLOGY') assert.equal(mode[0].title, TR[lang].mt_beta_note);
    // tugmalar: "Hisoblash" — yagona asosiy; "Muharrir" (avvalgidek)
    assert.deepEqual(outside('.tpl-card-actions button').map(b => [b.textContent, b.classList.contains('btn-primary')]), [[TR[lang].tpl_btn_use, true], [TR[lang].tpl_btn_edit, false]]);
    assert.equal(c.querySelectorAll('.btn-primary').length, 1);
    assert.equal(outside('[data-demo-warning], [data-tpl-local], .tpl-validation').length, 0, tpl.id + ': uzun matnlar faqat "Batafsil" da');
    // "Batafsil": to'liq validatsiya matni, kirishlar (belgi + birlik), B tur manbalari soni, ochiq savollar soni
    assert.equal(more.querySelectorAll('.tpl-validation').length, 1);
    assert.deepEqual([...more.querySelectorAll('.tpl-inputs li')].map(li => li.textContent), tpl.inputs.map(i => frag(FM.identHTML(i.symbol, escHtml)).textContent + (i.unit ? ', ' + i.unit : '')));
    assert.equal(more.querySelector('[data-tpl-typeb-count]').dataset.tplTypebCount, String((tpl.typeBSources || []).length));
    assert.equal(more.querySelector('[data-tpl-open-q]').dataset.tplOpenQ, String((tpl.openQuestions || []).length));
    assert.equal(!!more.querySelector('[data-demo-warning]'), V.hasDemo(tpl));
    assert.ok(!/\bnull\b|undefined|NaN/.test(c.textContent), tpl.id + ': matnda null / undefined yo\'q');
    assert.ok(!/\sstyle="/.test(c.outerHTML), 'inline uslub yo\'q');
  }
  // lokal nusxa izohi — "Batafsil" ichida (matn P22-6a da almashtiriladi — hozir o'zgarmagan)
  const loc = frag(V.cardHTML({ tpl: byId['T-01'], local: true }, vctx('uz')));
  assert.equal(loc.querySelector('details.tpl-more [data-tpl-local]').textContent, 'brauzerdagi nusxa');
});

test('P22-5 karta: validatsiya belgisi ixcham — uzun sabab kartada ko\'rinmaydi (title / aria-describedby); to\'liq matn <details> ichida', () => {
  for (const lang of ['uz', 'ru', 'en']) {
    const c = vctx(lang);
    // unverified, sababli (nusxa): kichik belgi; sabab — title da va "Batafsil" dagi to'liq matnda
    const un = frag(V.cardHTML({ tpl: byId['legacy-density'], local: true }, c)).querySelector('.tpl-card');
    const chip = un.querySelector('.tpl-card-tags [data-tpl-vchip]');
    assert.deepEqual([chip.dataset.tplVchip, chip.dataset.tplVchipReason, chip.textContent], ['unverified', 'not_builtin', TR[lang].tpl_v_unverified]);
    assert.ok(!chip.classList.contains('badge-orange'), 'to\'q sariq belgi emas');
    assert.ok(chip.title.includes(TR[lang].tplv_unverified) && chip.title.includes(TR[lang].tplv_why_not_builtin));
    const full = un.querySelector(`[id="${chip.getAttribute('aria-describedby')}"]`);
    assert.ok(full && full.closest('details.tpl-more'), 'aria-describedby → "Batafsil" ichidagi to\'liq matn');
    assert.ok(full.textContent.includes(TR[lang].tplv_unverified) && full.textContent.includes(TR[lang].tplv_why_not_builtin));
    assert.equal(full.querySelector('[data-tpl-validation]').dataset.tplValidationReason, 'not_builtin');
    const visible = [...un.querySelectorAll('*')].filter(el => !el.closest('details.tpl-more')).flatMap(el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue)).join(' ');
    assert.ok(!visible.includes(TR[lang].tplv_why_not_builtin) && !visible.includes(TR[lang].tplv_unverified), 'uzun matn kartaning ko\'rinadigan qismida yo\'q');
    // unverified, yozuv yo'q (T-01)
    const t1 = frag(V.cardHTML({ tpl: byId['T-01'], local: false }, c)).querySelector('[data-tpl-vchip]');
    assert.deepEqual([t1.dataset.tplVchip, t1.dataset.tplVchipReason, t1.title], ['unverified', 'no_record', TR[lang].tplv_unverified]);
    // verified: "Manba bilan mos"; manba va Δ — tooltip'da va "Batafsil" da
    const ok = frag(V.cardHTML({ tpl: byId['legacy-thermometer'], local: false }, c)).querySelector('.tpl-card');
    const okChip = ok.querySelector('.tpl-card-tags [data-tpl-vchip]');
    assert.deepEqual([okChip.dataset.tplVchip, okChip.textContent], ['verified', TR[lang].tpl_v_verified]);
    assert.ok(okChip.title.includes('Noaniqlik_hisobi_termometr_MS-MK-3.xlsx') && /Δ = 0\.087 %/.test(okChip.title) && okChip.title.includes('D-03'), okChip.title);
    assert.ok(!/\{\w+\}/.test(okChip.title));
    assert.match(ok.querySelector('details.tpl-more [data-tpl-validation="verified"]').textContent, /Δ = 0\.087 %/);
  }
  // DOM identifikatorlari takrorlanmaydi (butun katalog)
  const all = frag(V.catalogHTML(entries, '', vctx('uz')));
  const ids = [...all.querySelectorAll('[id]')].map(el => el.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 45);
  for (const ch of all.querySelectorAll('[data-tpl-vchip]')) assert.ok(all.getElementById(ch.getAttribute('aria-describedby')));
});

test('P22-5 karta: formula o\'qiladigan ko\'rinishda; xom matn title / aria-label / data-formula-raw da; bo\'sh formula — o\'lchanuvchi belgisi', () => {
  const f = id => frag(V.cardHTML({ tpl: byId[id], local: false }, vctx('uz'))).querySelector('.tpl-card-formula');
  const t1 = f('T-01');
  assert.equal(t1.innerHTML, 'σ = F / (π · d<sub>0</sub><sup>2</sup> / 4)');
  for (const a of ['title', 'aria-label', 'data-formula-raw']) assert.equal(t1.getAttribute(a), 'σ = F / (pi * d0^2 / 4)', a);
  assert.equal(t1.getAttribute('role'), 'math');
  const len = f('legacy-length');
  assert.equal(len.textContent, 'L');
  assert.equal(len.hasAttribute('data-formula-raw'), false);
  // har bir builtin shablonda: xom formula atributda aynan saqlangan
  for (const { tpl } of templates) if (tpl.model.formula) assert.equal(f(tpl.id).dataset.formulaRaw, tpl.model.formula, tpl.id);
});

test('P22-5 filtrlar paneli: <fieldset> + <legend>, aria-pressed, har qiymat yonida soni; 0 — ko\'rinadi, lekin disabled; BETA; tozalash', () => {
  for (const lang of ['uz', 'ru', 'en']) {
    const c = vctx(lang);
    const p = frag(V.filtersHTML(entries, F.emptyFilters(), '', c));
    const sets = [...p.querySelectorAll('fieldset[data-tpl-facet]')];
    assert.deepEqual(sets.map(s => s.dataset.tplFacet), ['section', 'domain', 'status', 'mode']);
    assert.deepEqual(sets.map(s => s.querySelector('legend').textContent), ['tpl_f_section', 'tpl_f_domain', 'tpl_f_status', 'tpl_f_mode'].map(k => TR[lang][k]));
    const counts = F.facetCounts(entries, F.emptyFilters(), '', c);
    for (const s of sets) {
      const key = s.dataset.tplFacet, btns = [...s.querySelectorAll('button[data-tpl-filter]')];
      assert.deepEqual(btns.map(b => b.dataset.value), ['', ...F.FACETS[key]]);
      assert.equal(btns[0].querySelector('.tpl-chip-label').textContent, TR[lang].tpl_f_all);
      for (const b of btns) {
        assert.equal(b.type, 'button'); assert.equal(b.dataset.tplFilter, key);
        assert.equal(b.getAttribute('aria-pressed'), String(b.dataset.value === ''));
        assert.equal(b.querySelector('.tpl-chip-n').textContent, String(counts[key][b.dataset.value]));
        assert.equal(b.disabled, counts[key][b.dataset.value] === 0, key + ':' + b.dataset.value);
      }
    }
    // kutilgan holatlar — templates/approvals/*.json dan (Q-28d): shu holatda shablon yo'q bo'lsa tugma ko'rinadi, lekin disabled
    const has = v => templates.some(x => x.tpl.origin !== 'example' && expectedStatus(x.tpl.id) === v);
    const st = v => p.querySelector(`[data-tpl-filter="status"][data-value="${v}"]`);
    assert.deepEqual([st('APPROVED').disabled, st('REVIEWED').disabled, st('DRAFT').disabled, st('EXAMPLE').disabled], [!has('APPROVED'), !has('REVIEWED'), !has('DRAFT'), false]);
    assert.equal(st('EXAMPLE').querySelector('.tpl-chip-label').textContent, TR[lang].tpl_fst_EXAMPLE);
    // mikrobiologiya — BETA belgisi; tooltip — mavjud mt_beta_note
    const micro = p.querySelector('[data-tpl-filter="mode"][data-value="MICROBIOLOGY"]');
    assert.equal(micro.querySelector('[data-tpl-beta]').textContent, TR[lang].mt_beta);
    assert.equal(micro.title, TR[lang].mt_beta_note);
    assert.equal(p.querySelectorAll('[data-tpl-beta]').length, 1);
    // "Filtrlarni tozalash" faqat biror filtr tanlanganda
    assert.equal(p.querySelector('[data-tpl-filter-clear]'), null);
    const on = frag(V.filtersHTML(entries, { ...F.emptyFilters(), mode: 'TOP_DOWN', domain: 'TESTING' }, '', c));
    assert.equal(on.querySelector('[data-tpl-filter-clear]').textContent, TR[lang].tpl_f_clear);
    assert.equal(on.querySelector('[data-tpl-filters]').dataset.tplFilterCount, '2');
    assert.equal(on.querySelector('[data-tpl-filter="mode"][data-value="TOP_DOWN"]').getAttribute('aria-pressed'), 'true');
    assert.equal(on.querySelector('[data-tpl-filter="mode"][data-value=""]').getAttribute('aria-pressed'), 'false');
    assert.equal(on.querySelectorAll('[aria-pressed="true"]').length, 4, 'har guruhda bitta tanlangan');
    assert.equal(p.querySelector('.btn-primary'), null, 'yangi btn-primary yo\'q');
    // telefon (< 720 px): <details> ichida — "Filtrlar (tanlanganlar soni)"
    const ph = frag(V.filtersHTML(entries, { ...F.emptyFilters(), mode: 'TOP_DOWN', domain: 'TESTING' }, '', { ...c, compact: true }));
    const d = ph.querySelector('details[data-tpl-filters="compact"]');
    assert.ok(d && !d.open);
    assert.equal(d.querySelector('summary').textContent, TR[lang].tpl_f_title + ' (2)');
    assert.equal(d.querySelectorAll('fieldset').length, 4);
    assert.ok(frag(V.filtersHTML(entries, F.emptyFilters(), '', { ...c, compact: true, filtersOpen: true })).querySelector('details').open, 'ochiqligi qayta chizishda saqlanadi');
    assert.equal(p.querySelector('details'), null, 'keng ekranda <details> yo\'q');
  }
});

test('P22-5 katalog: filtr + qidiruv; bo\'sh bo\'lim chiqmaydi; bo\'sh natija — "Mos shablon topilmadi" + "Filtrlarni tozalash"; bo\'lim ichida saralash', () => {
  const c = vctx('uz');
  const secs = f => [...f.querySelectorAll('[data-section]')].map(s => s.dataset.section);
  const ids = f => [...f.querySelectorAll('.tpl-card')].map(x => x.dataset.tplCard.split('@')[0]);
  const top = frag(V.catalogHTML(entries, '', c, { ...F.emptyFilters(), mode: 'TOP_DOWN' }));
  assert.deepEqual(ids(top).sort(), ['TD-01', 'TD-02', 'TD-03', 'TD-04']);
  for (const s of top.querySelectorAll('[data-section]')) assert.ok(s.querySelector('.tpl-card'), 'bo\'sh bo\'lim chiqmaydi');
  assert.ok(secs(top).length < 5);
  const cal = frag(V.catalogHTML(entries, '', c, { ...F.emptyFilters(), domain: 'CALIBRATION' }));
  assert.equal(ids(cal).length, templates.filter(x => x.tpl.domain === 'CALIBRATION').length);
  // qidiruv VA filtr
  assert.deepEqual(ids(frag(V.catalogHTML(entries, '10180', c, { ...F.emptyFilters(), section: 'construction' }))), ['T-03']);
  const none = frag(V.catalogHTML(entries, '10180', c, { ...F.emptyFilters(), section: 'electrical' }));
  assert.equal(none.querySelector('.tpl-card'), null);
  assert.equal(none.querySelector('[data-tpl-empty] p').textContent, 'Mos shablon topilmadi');
  // egasi qarori (2026-12-01): qidiruv matni bo'sh bo'lmasa — "Qidiruv va filtrlarni tozalash", aks holda "Filtrlarni tozalash"
  assert.equal(none.querySelector('[data-tpl-empty] [data-tpl-filter-clear="all"]').textContent, 'Qidiruv va filtrlarni tozalash');
  for (const q of ['', '   ']) assert.equal(frag(V.catalogHTML(entries, q, c, { ...F.emptyFilters(), status: 'APPROVED' })).querySelector('[data-tpl-filter-clear="all"]').textContent, 'Filtrlarni tozalash');
  for (const l of ['ru', 'en']) assert.equal(frag(V.catalogHTML(entries, '10180', vctx(l), { ...F.emptyFilters(), section: 'electrical' })).querySelector('[data-tpl-filter-clear="all"]').textContent, TR[l].tpl_f_clear_all);
  assert.equal(frag(V.catalogHTML(entries, '', vctx('ru'), { ...F.emptyFilters(), status: 'APPROVED' })).querySelector('[data-tpl-empty] p').textContent, TR.ru.tpl_f_none);
  // har bo'lim ichida: sortEntries tartibi (DRAFT — labCount kamayishida, keyin Namuna)
  const all = frag(V.catalogHTML(entries, '', c));
  for (const s of all.querySelectorAll('[data-section]')) {
    const got = [...s.querySelectorAll('.tpl-card')].map(x => x.dataset.tplCard.split('@')[0]);
    assert.deepEqual(got, F.sortEntries(entries.filter(e => F.sectionOf(e.tpl) === s.dataset.section)).map(e => e.tpl.id), s.dataset.section);
  }
  assert.deepEqual(ids(all.querySelector('[data-section="construction"]')).slice(0, 3), ['T-01', 'T-02', 'T-03'], 'labCount = 39 uchtasi, id bo\'yicha');
  // filtrsiz chaqiruv (eski imzo) — hammasi
  assert.equal(ids(all).length, 45);
});
