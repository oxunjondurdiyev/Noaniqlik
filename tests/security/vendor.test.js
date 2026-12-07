/* P05b: vendor/ — tashqi kutubxonalar aniq versiya, LICENSE va SHA-256 bilan (CLAUDE.md; vendor/README.md).
   npm'dagi zaif `xlsx` paketi ishlatilmaydi; kutubxonalar sahifa ochilganda emas, kerak bo'lganda yuklanadi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');

test('vendor/SHA256SUMS.txt: har bir fayl xeshi mos; vendor/ dagi har bir .js / .mjs / LICENSE ro\'yxatda', () => {
  const sums = read('vendor/SHA256SUMS.txt').trim().split('\n').map(l => l.trim().split(/\s+/));
  assert.ok(sums.length >= 7);
  for (const [hash, file] of sums) assert.equal(sha256('vendor/' + file), hash, file);
  const listed = new Set(sums.map(s => s[1]));
  const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(dir + '/' + d.name) : [dir + '/' + d.name]));
  for (const f of walk('vendor').map(f => f.replace(/^vendor\//, '')).filter(f => /\.(m?js|woff2)$/.test(f))) assert.ok(listed.has(f), 'ro\'yxatda yo\'q: ' + f);
});

test('SheetJS: rasmiy tarqatma, versiya ≥ 0.20.2 (CVE-2023-30533, CVE-2024-22363 tuzatilgan); npm `xlsx` bog\'liqligi yo\'q', () => {
  const src = read('vendor/sheetjs/0.20.3/xlsx.js');
  const m = src.match(/XLSX\.version = '(\d+)\.(\d+)\.(\d+)'/);
  assert.ok(m, 'versiya topilmadi');
  const v = m.slice(1).map(Number);
  assert.ok(v[0] > 0 || v[1] > 20 || (v[1] === 20 && v[2] >= 2), m[0]);
  assert.equal(m.slice(1).join('.'), '0.20.3');
  assert.match(read('vendor/sheetjs/0.20.3/LICENSE'), /Apache License\s+Version 2\.0/);
  const pkg = JSON.parse(read('package.json'));
  for (const deps of [pkg.dependencies || {}, pkg.devDependencies || {}]) assert.equal(deps.xlsx, undefined, 'npm xlsx ishlatilmasin');
  assert.ok(!/"node_modules\/xlsx"/.test(read('package-lock.json')));
});

test('qrcode-generator 2.0.4: MIT litsenziyasi, bog\'liqliksiz', () => {
  assert.match(read('vendor/qrcode-generator/2.0.4/LICENSE'), /The MIT License \(MIT\)[\s\S]*Copyright \(c\) 2009 Kazuhiko Arase/);
  const src = read('vendor/qrcode-generator/2.0.4/qrcode.js');
  assert.ok(!/^import\s/m.test(src) && !/require\(/.test(src));
  assert.match(src, /export default qrcode;/);
});

test('CSP mos: vendor kutubxonalarida eval / new Function yo\'q; sahifalarda ular <script> bilan yuklanmaydi (faqat dynamic import)', () => {
  for (const f of ['vendor/sheetjs/0.20.3/xlsx.js', 'vendor/qrcode-generator/2.0.4/qrcode.js']) {
    assert.ok(!/\beval\s*\(|new Function\s*\(/.test(read(f)), f);
  }
  for (const page of ['index.html', 'admin.html', 'superadmin.html']) {
    const html = read(page);
    assert.ok(!/<script[^>]+(sheetjs|xlsx|qrcode)/i.test(html), page + ': kutubxona sahifa bilan birga yuklanmasin');
    assert.match(html, /script-src 'self'/);
    assert.ok(!/script-src[^;"]*(unsafe-inline|unsafe-eval|https:)/.test(html), page);
  }
  // yuklash yagona joyda — src/io/vendor.js, dynamic import bilan
  const loader = read('src/io/vendor.js');
  assert.match(loader, /import\(['"`][^'"`]*vendor\/sheetjs\/0\.20\.3\/xlsx\.js['"`]\)/);
  assert.match(loader, /import\(['"`][^'"`]*vendor\/qrcode-generator\/2\.0\.4\/qrcode\.js['"`]\)/);
  const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(dir + '/' + d.name) : [dir + '/' + d.name]));
  for (const f of walk('src').filter(f => f.endsWith('.js') && f !== 'src/io/vendor.js')) {
    assert.ok(!/vendor\/(sheetjs|qrcode-generator)/.test(read(f)), f + ': kutubxona faqat src/io/vendor.js orqali');
  }
});

test('vendor/README.md: har bir kutubxona versiyasi, litsenziyasi va SHA-256 bilan yozilgan', () => {
  const md = read('vendor/README.md');
  for (const s of ['0.20.3', 'Apache-2.0', 'cdn.sheetjs.com', 'CVE-2023-30533', 'CVE-2024-22363', '2.0.4', 'MIT', '9.23.0']) assert.ok(md.includes(s), s);
  assert.ok(md.includes(sha256('vendor/sheetjs/0.20.3/xlsx.js')));
  assert.ok(md.includes(sha256('vendor/qrcode-generator/2.0.4/qrcode.js')));
});

/* P16: shriftlar o'z-o'zidan joylangan (SIL OFL), Google Fonts yo'q — foydalanuvchi IP si uchinchi tomonga ketmaydi */
test('vendor/fonts: SIL OFL litsenziyasi, lotin + kirill (Inter — + yunon) woff2; har biri tokens.css da ishlatilgan va README da xeshi bor', () => {
  const md = read('vendor/README.md'), css = read('src/css/tokens.css');
  const fonts = { inter: ['latin', 'cyrillic', 'greek'], 'jetbrains-mono': ['latin', 'cyrillic'], 'space-grotesk': ['latin'] };
  for (const [name, subsets] of Object.entries(fonts)) {
    const dir = `vendor/fonts/${name}/5.3.0`;
    assert.match(read(dir + '/LICENSE'), /SIL Open Font License, Version 1\.1/, name);
    assert.deepEqual(fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.woff2')).sort(), subsets.map(s => `${name}-${s}-wght-normal.woff2`).sort(), name);
    for (const s of subsets) {
      const f = `${dir}/${name}-${s}-wght-normal.woff2`;
      assert.equal(fs.readFileSync(path.join(ROOT, f)).subarray(0, 4).toString('latin1'), 'wOF2', f);
      assert.ok(css.includes(`../../${f}`), 'tokens.css da yo\'q: ' + f);
      assert.ok(md.includes(sha256(f)), 'README da xesh yo\'q: ' + f);
    }
  }
  // yunon harflari (ν, σ, ρ) Inter dan: unicode-range U+0370… va mono / sarlavha zanjirida Inter bor (tizim shriftiga tushmaydi)
  assert.match(css, /inter-greek-wght-normal\.woff2'\) format\('woff2'\);\s*unicode-range: U\+0370/);
  assert.match(css, /--font-mono:\s*'JetBrains Mono', 'Inter',/);
  assert.match(css, /--font-display:\s*'Space Grotesk', 'Inter',/);
  // tokens.css dagi har bir url() mavjud faylga ishora qiladi
  for (const m of css.matchAll(/url\('([^')]+)'\)/g)) assert.ok(fs.existsSync(path.join(ROOT, 'src/css', m[1])), m[1]);
});

test('Google Fonts yo\'q: sahifalar, CSP va CSS da fonts.googleapis.com / fonts.gstatic.com uchramaydi', () => {
  const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(dir + '/' + d.name) : [dir + '/' + d.name]));
  const files = [...fs.readdirSync(ROOT).filter(f => f.endsWith('.html')), ...walk('src').filter(f => /\.(css|js|html)$/.test(f))];
  for (const f of files) assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(read(f)), f);
  for (const page of fs.readdirSync(ROOT).filter(f => f.endsWith('.html'))) {
    const csp = read(page).match(/Content-Security-Policy" content="([^"]+)"/)[1];
    assert.match(csp, /font-src 'self'(;|$)/, page);
    assert.ok(!/style-src[^;]*https?:/.test(csp), page + ': style-src da tashqi manba bo\'lmasin');
  }
});

/* XAV-01: sahifalar CSP si `style-src 'self'`. qrcode-generator ning createTableTag / createImgTag / createSvgTag (va
   createASCII / renderTo2dContext dan boshqa HTML qaytaruvchi) funksiyalari inline uslubli HTML qaytaradi — ular chaqirilmaydi:
   QR kodni src/report/footer.js::qrSvg o'zimiz chizadi (isDark / getModuleCount orqali). Vendor fayli o'zgartirilmaydi. */
test('qrcode-generator: inline uslubli HTML qaytaruvchi funksiyalar src/ da chaqirilmaydi', () => {
  const walk = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(dir + '/' + d.name) : [dir + '/' + d.name]));
  const lib = read('vendor/qrcode-generator/2.0.4/qrcode.js');
  for (const fn of ['createTableTag', 'createImgTag', 'createSvgTag']) assert.ok(lib.includes(fn), fn + ': vendor faylida bor (test ma\'noli)');
  for (const f of walk('src').filter(x => /\.(m?js|html)$/.test(x)))
    assert.equal(read(f).match(/\b(createTableTag|createImgTag|createSvgTag|createDataURL)\b/g), null, f);
  assert.match(read('src/report/footer.js'), /isDark|getModuleCount/);
});

test('Firebase Auth (vendor): <style> elementi yaratmaydi, setAttribute(\'style\') va cssText ishlatmaydi — faqat CSSOM xossalari', () => {
  const src = read('vendor/firebase/9.23.0/firebase-auth-compat.js');
  assert.equal(src.match(/createElement\(\s*["']style["']\s*\)/g), null, '<style> yaratish');
  assert.equal(src.match(/setAttribute\(\s*["']style["']/g), null, 'setAttribute("style")');
  assert.equal(src.match(/\.cssText\b/g), null, 'cssText');
});
