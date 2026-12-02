/* P16: kontrast ≥ 4,5:1 (WCAG 2.1 AA, oddiy matn) — ikkala mavzuda, dizayn tokenlaridan (src/css/tokens.css) avtomatik.
   Shaffof sirt va "yumshoq" urg'u fonlari fon ustiga qo'yib hisoblanadi (eng yomon holat). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readTokens, parseColor, over, contrast } = require('../tools/css-tokens.js');

const T = readTokens();
const MIN = 4.5;

for (const theme of ['dark', 'light']) {
  const tk = T[theme];
  const c = name => { assert.ok(tk[name], `${theme}: ${name} yo'q`); return parseColor(tk[name]); };
  const bg = c('--c-bg');
  const surfaces = {
    bg,
    surface: over(c('--c-surface'), bg),
    'raised-top': over(c('--c-raised-top'), bg),
    'raised-bottom': over(c('--c-raised-bottom'), bg),
    sunken: over(c('--c-sunken'), bg),
    solid: c('--c-surface-solid'),
  };

  test(`${theme}: matn ranglari har bir sirtda ≥ ${MIN}:1`, () => {
    for (const [sn, s] of Object.entries(surfaces)) {
      for (const name of ['--c-text', '--c-text-2', '--c-text-3']) {
        const r = contrast(c(name), s);
        assert.ok(r >= MIN, `${theme}: ${name} / ${sn} = ${r.toFixed(2)}`);
      }
    }
  });

  test(`${theme}: urg'u ranglari (matn / belgi sifatida) fon va sirtda ≥ ${MIN}:1`, () => {
    for (const name of ['--c-blue', '--c-amber', '--c-green', '--c-green-text', '--c-red', '--c-red-text', '--c-violet']) {
      for (const sn of ['bg', 'surface', 'solid']) {
        const r = contrast(c(name), surfaces[sn]);
        assert.ok(r >= MIN, `${theme}: ${name} / ${sn} = ${r.toFixed(2)}`);
      }
    }
  });

  test(`${theme}: yumshoq urg'u fonlarida matn ≥ ${MIN}:1 (nishonlar, topilmalar, faol menyu)`, () => {
    const pairs = [
      ['--c-blue-soft', ['--c-text', '--c-text-2', '--c-blue']],
      ['--c-amber-soft', ['--c-text', '--c-amber']],
      ['--c-green-soft', ['--c-text', '--c-green-text']],
      ['--c-red-soft', ['--c-text', '--c-red-text']],
      ['--c-violet-soft', ['--c-text', '--c-violet']],
    ];
    for (const [soft, texts] of pairs) {
      for (const sn of ['bg', 'surface']) {
        const back = over(c(soft), surfaces[sn]);
        for (const name of texts) {
          const r = contrast(c(name), back);
          assert.ok(r >= MIN, `${theme}: ${name} / ${soft} (${sn}) = ${r.toFixed(2)}`);
        }
      }
    }
  });

  // Jadval qatori hover holati (--c-row-hover): qatordagi HAR QANDAY matn / belgi rangi — asosiy, ikkinchi darajali, xira
  // (--c-text-3) va urg'u ranglari (xato, ogohlantirish, belgilar) — hover fonida ham ≥ 4,5:1. IKKALA mavzuda va jadval turishi
  // mumkin bo'lgan UCHALA fonda: sahifa (--c-bg), karta (--c-surface; + kiritish sirti --c-sunken) va oyna (--c-surface-solid).
  // Global matn tokenlari bu test uchun o'zgartirilmaydi — faqat --c-row-hover tanlanadi.
  const HOVER_TEXT = ['--c-text', '--c-text-2', '--c-text-3', '--c-blue', '--c-amber', '--c-green', '--c-green-text', '--c-red', '--c-red-text', '--c-violet'];
  const HOVER_BACKS = { 'sahifa (--c-bg)': 'bg', 'karta (--c-surface)': 'surface', 'kiritish sirti (--c-sunken)': 'sunken', 'oyna (--c-surface-solid)': 'solid' };
  for (const [label, sn] of Object.entries(HOVER_BACKS)) {
    test(`${theme}: jadval qatori hover — ${label} ustida matn va urg'u ranglari ≥ ${MIN}:1`, () => {
      const back = over(c('--c-row-hover'), surfaces[sn]);
      for (const name of HOVER_TEXT) {
        const r = contrast(c(name), back);
        assert.ok(r >= MIN, `${theme}: ${name} / hover (${sn}) = ${r.toFixed(2)}`);
      }
      // hover ko'rinadigan bo'lishi kerak: qator foni sirtdan farq qiladi
      assert.ok(contrast(back, surfaces[sn]) > 1.05, `${theme}: hover foni ${sn} dan farq qilmaydi`);
    });
  }

  test(`${theme}: asosiy tugma — urg'u fonidagi matn ≥ ${MIN}:1`, () => {
    const r = contrast(c('--c-on-accent'), c('--c-blue'));
    assert.ok(r >= MIN, `${theme}: on-accent / blue = ${r.toFixed(2)}`);
  });
}

test('loyiha qoidasi: qorong\'i fon #1e2235, sof qora (#000) fon tokenlarda yo\'q', () => {
  assert.equal(T.dark['--c-bg'].toLowerCase(), '#1e2235');
  for (const theme of ['dark', 'light']) for (const [k, v] of Object.entries(T[theme])) assert.ok(!/^#0{3,6}$/.test(v) && !/rgba?\(\s*0\s*,\s*0\s*,\s*0\s*[,)]/.test(v), `${theme} ${k}: ${v}`);
});

test('ikkala mavzuda bir xil tokenlar to\'plami', () => {
  assert.deepEqual(Object.keys(T.dark).sort(), Object.keys(T.light).sort());
});

test('jadval qatori hover qoidalari faqat --c-row-hover tokenidan foydalanadi (qattiq rang yoki boshqa fon tokeni yo\'q)', () => {
  const fs = require('node:fs'), path = require('node:path');
  const dir = path.join(__dirname, '..', '..', 'src', 'css');
  const rules = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]*\btr(?:\.[\w-]+)?:hover[^{}]*)\{([^}]*)\}/g)) rules.push([f, m[1].trim().replace(/\s+/g, ' '), m[2]]);
  }
  assert.ok(rules.length >= 4, 'hover qoidalari: ' + rules.length);
  for (const [f, sel, body] of rules) {
    const bg = /background(?:-color)?\s*:\s*([^;]+)/.exec(body);
    assert.ok(bg, `${f}: ${sel} — fon yo'q`);
    assert.equal(bg[1].trim(), 'var(--c-row-hover)', `${f}: ${sel}`);
  }
});
