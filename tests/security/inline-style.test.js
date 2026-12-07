/* XAV-01 (2026-12-07): `style-src 'unsafe-inline'` sayt sahifalaridan TO'LIQ olib tashlangan (egasi qarori 2026-11-20, docs/RISKS.md R-29).
   Barcha sahifalarda CSP `style-src 'self'` — brauzer inline uslub atributini (`style="…"`, jumladan innerHTML orqali),
   `<style>` elementini va setAttribute('style', …) ni BLOKLAYDI. Shuning uchun bu test:
     • HTML sahifalarda `style="…"` va `<style>` UMUMAN YO'QLIGINI,
     • src/ dagi JS fayllarda HTML satrlari ichida `style=` YO'QLIGINI,
     • setAttribute('style', …) va `cssText` ishlatilmasligini (yagona istisno — legacy-warning.js, pastda),
     • har bir sahifada `style-src` aynan `'self'` ekanini tekshiradi.
   Sonlar — 0; qayta oshirilmaydi. O'lcham / rang kerak bo'lsa: CSS sinfi (src/css/, tokenlar) yoki SVG atributi.
   Alohida CSSOM xossasi (`el.style.display = …`) CSP bilan bloklanmaydi, lekin rang / o'lcham uchun sinf ishlatiladi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(dir + '/' + d.name) : [dir + '/' + d.name]));
const count = (s, re) => (s.match(re) || []).length;
const cspOf = page => Object.fromEntries(read(page).match(/Content-Security-Policy" content="([^"]+)"/)[1].split(';').map(x => x.trim()).filter(Boolean).map(x => { const [k, ...v] = x.split(/\s+/); return [k, v]; }));
const noComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

/* Sayt sahifalari (scripts/build-site.js WHITELIST.files dagi .html). Yangi sahifa qo'shilsa — shu ro'yxatga; chegarasi doim 0. */
const PAGES = ['index.html', 'admin.html', 'superadmin.html', 'validation.html', 'ai.html', 'privacy.html', 'terms.html'];
const SRC_JS = walk('src').filter(x => x.endsWith('.js'));

/* cssText / setAttribute('style') istisnolari: fayl → sabab. Hozir BO'SH.
   legacy-warning.js (ES modullarisiz eski brauzer; CSS yuklanmagan bo'lishi mumkin) ham ularni ishlatmaydi —
   uning istisnosi pastdagi alohida testda: faqat alohida CSSOM xossalari va tizim ranglari. */
const CSSTEXT_ALLOWED = {};

test('HTML: inline uslub atributi va <style> tegi hech bir sahifada yo\'q (0 — qayta oshirilmaydi)', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.equal(count(html, /\sstyle\s*=/gi), 0, `${page}: style= atributi`);
    assert.equal(count(html, /<style\b/gi), 0, `${page}: <style>`);
  }
  for (const page of fs.readdirSync(ROOT).filter(f => f.endsWith('.html'))) assert.ok(PAGES.includes(page), page + ': yangi sahifa — PAGES ga qo\'shing (inline uslub chegarasi 0)');
  assert.deepEqual(require('../../scripts/build-site.js').WHITELIST.files.filter(f => f.endsWith('.html')).sort(), [...PAGES].sort(), 'saytga chiqadigan sahifalar ro\'yxati');
});

test('JS: HTML satrlarida style="…" hech bir faylda yo\'q (istisnolar ro\'yxati bo\'sh)', () => {
  for (const f of SRC_JS) assert.equal(count(read(f), /\bstyle\s*=\s*\\?["'`$]/g), 0, `${f}: HTML satrida style=`);
});

test('JS: setAttribute(\'style\', …) va cssText ishlatilmaydi', () => {
  for (const f of SRC_JS) {
    if (CSSTEXT_ALLOWED[f]) continue;
    const src = noComments(read(f));
    assert.equal(count(src, /setAttribute\(\s*['"`]style['"`]/g), 0, `${f}: setAttribute('style')`);
    assert.equal(count(src, /\.cssText\b/g), 0, `${f}: cssText`);
    assert.equal(count(src, /createElement(?:NS)?\([^)]*['"`]style['"`]\s*\)/g), 0, `${f}: <style> elementi yaratish`);
  }
  for (const f of Object.keys(CSSTEXT_ALLOWED)) assert.ok(SRC_JS.includes(f), f + ': istisno ro\'yxatidagi fayl yo\'q');
});

test('legacy-warning.js (istisno, izoh bilan): faqat alohida CSSOM xossalari; qattiq rang yo\'q — tizim ranglari', () => {
  const raw = read('src/ui/legacy-warning.js');
  assert.match(raw, /XAV-01 istisnosi/);
  const src = noComments(raw);
  assert.ok(!/cssText|setAttribute\(\s*['"]style/.test(src));
  assert.deepEqual(src.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g) || [], [], 'qattiq yozilgan rang');
  assert.match(src, /'Canvas'/);
  assert.match(src, /'CanvasText'/);
  assert.ok(!/\bimport\b|=>|\bconst\b|\blet\b/.test(src), 'eski brauzer sintaksisi (ES5)');
  assert.match(read('index.html'), /<script nomodule src="src\/ui\/legacy-warning\.js"><\/script>/);
});

test('CSSOM orqali qattiq rang berilmaydi (el.style.<xossa> = "#…" / "rgb(…)")', () => {
  for (const f of SRC_JS) {
    const src = noComments(read(f));
    assert.equal(count(src, /\.style\.[a-zA-Z]+\s*=\s*['"`][^'"`\n]*(#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\()/g), 0, f);
  }
});

test('CSP: har bir sahifada style-src aynan \'self\' — \'unsafe-inline\', nonce, hash va tashqi manba yo\'q', () => {
  for (const page of PAGES) {
    const csp = cspOf(page);
    assert.deepEqual(csp['style-src'], ["'self'"], page);
    assert.equal(csp['style-src-attr'], undefined, page + ': style-src-attr');
    assert.equal(csp['style-src-elem'], undefined, page + ': style-src-elem');
    assert.ok(!/unsafe-inline/.test(read(page).match(/Content-Security-Policy" content="([^"]+)"/)[1]), page + ': unsafe-inline (har qanday direktivada)');
  }
});

test('admin.css: admin va superadmin sahifalariga ulangan; qattiq yozilgan rang yo\'q (faqat tokenlar)', () => {
  for (const page of ['admin.html', 'superadmin.html']) assert.match(read(page), /<link rel="stylesheet" href="src\/css\/admin\.css" \/>/, page);
  const css = read('src/css/admin.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g) || [], []);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('hisob-faktura va ro\'yxatdan o\'tish shablonlari (templates.js): sinflar auth.css da aniqlangan', () => {
  const T = require('../../src/ui/templates.js');
  const org = { id: 'o1', login: 'lab1', inn: '123456789', phone: '+998', plan: 'basic', orgName: 'Lab' };
  const html = T.invoiceHTML(org, [], undefined, new Date('2026-12-07T00:00:00Z')) + T.pendingOrgInfoHTML(org) + T.orgInfoHTML(org) + T.employeesTableHTML([{ id: 'e1', name: 'A', login: 'a', active: true }]) + T.superadminRowsHTML([org]) + T.cleanupRowsHTML([{ id: 'u', login: 'l', at: 'x' }]);
  assert.ok(!/\sstyle\s*=/.test(html), 'yaratilgan HTML da style atributi');
  assert.match(html, /class="inv-doc" data-theme="light"/);
  const css = ['auth.css', 'admin.css', 'theme.css', 'components.css'].map(f => read('src/css/' + f)).join('\n');
  const PRE_EXISTING = new Set(['btn-xs']);   // XAV-01 dan oldin ham CSS da aniqlanmagan (tugma .btn o'lchamida) — bu PR dizaynni o'zgartirmaydi
  for (const cls of new Set((html.match(/class="([^"]+)"/g) || []).flatMap(m => m.slice(7, -1).split(/\s+/)).filter(c => c && !PRE_EXISTING.has(c))))
    assert.ok(new RegExp('\\.' + cls.replace(/[-]/g, '\\-') + '(?![\\w-])').test(css), `.${cls} — CSS da aniqlanmagan`);
});
