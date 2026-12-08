#!/usr/bin/env node
/* SCRIPTS/RELEASE-NOTES.JS — reliz matni (P29a; .github/workflows/release.yml ishlatadi).
   Manba: CHANGELOG.md ning OXIRGI RELIZ TEGIDAN KEYIN qo'shilgan bo'limlari (`## …` sarlavhalari bo'yicha: joriy fayldagi,
   lekin oldingi teg holatidagi faylda bo'lmagan bo'limlar), ENGINE_VERSION, build SHA (saytdagi build.json dagi `shortSha` —
   commit ning 12 belgisi), validatsiya hisoboti artifact'i havolasi.
   Sof funksiyalar (fayl / git / tarmoq yo'q) + ingichka CLI. Test — tests/build/release-notes.test.js.
   Skript teg ham, reliz ham YARATMAYDI — faqat matn chiqaradi.

     node scripts/release-notes.js --check --version=1.0.0
     node scripts/release-notes.js --version=1.0.0 --commit=<40 hex> [--changelog=CHANGELOG.md] [--version-js=src/engine/version.js]
          [--prev-tag=v0.9.0 --prev-changelog=<oldingi tegdagi CHANGELOG.md nusxasi>] [--run-url=<Actions ishga tushirish manzili>]
          [--repo-url=https://github.com/<egasi>/<repo>] [--out=release-notes.md] */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const SHORT = 12;                       // scripts/build-site.js dagi qisqa SHA uzunligi bilan bir xil
const MAX_BODY = 100000;                // GitHub reliz matni chegarasi 125 000 belgi — zaxira bilan
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z]+(\.[0-9A-Za-z]+)*)?$/;

/** Versiya (tegsiz, `v` siz) semver ko'rinishidami. */
const isVersion = v => typeof v === 'string' && SEMVER.test(v);

/** CHANGELOG.md → bo'limlar: `## ` sarlavhasi va keyingi sarlavhagacha bo'lgan matn. Kirish qismi (birinchi `## ` gacha) tashlanadi. */
function parseSections(text) {
  const out = [];
  let cur = null;
  for (const line of String(text || '').replace(/\r\n/g, '\n').split('\n')) {
    if (/^## (?!#)/.test(line)) { cur = { heading: line.slice(3).trim(), lines: [] }; out.push(cur); continue; }
    if (cur) cur.lines.push(line);
  }
  return out.map(s => ({ heading: s.heading, body: s.lines.join('\n').trim() }));
}

/** Oldingi reliz tegidan keyin qo'shilgan bo'limlar (sarlavha bo'yicha; tartib — joriy fayldagidek, yangisi yuqorida).
    `previous` yo'q (birinchi reliz) — barcha bo'limlar. */
function newSections(current, previous) {
  const cur = parseSections(current);
  if (previous == null) return cur;
  const old = new Set(parseSections(previous).map(s => s.heading));
  return cur.filter(s => !old.has(s.heading));
}

/** src/engine/version.js matnidan ENGINE_VERSION (topilmasa — xato: reliz matni versiyasiz chiqmasin). */
function engineVersionOf(text) {
  const m = /ENGINE_VERSION\s*=\s*['"]([^'"]+)['"]/.exec(String(text || ''));
  if (!m || !SEMVER.test(m[1])) throw new Error('ENGINE_VERSION topilmadi (src/engine/version.js)');
  return m[1];
}

/**
 * Reliz matni (markdown).
 * @param {object} o
 * @param {string} o.version          reliz versiyasi (`v` siz, semver)
 * @param {string} o.commit           40 belgili commit SHA
 * @param {string} o.engineVersion
 * @param {string} o.changelog        joriy CHANGELOG.md matni
 * @param {string|null} [o.prevChangelog]  oldingi reliz tegidagi CHANGELOG.md matni (birinchi relizda — null)
 * @param {string|null} [o.prevTag]
 * @param {string|null} [o.runUrl]    validatsiya hisoboti artifact'i saqlangan Actions ishga tushirishi
 * @param {string|null} [o.repoUrl]
 * @param {number} [o.maxBody]
 */
function releaseNotes(o) {
  if (!isVersion(o.version)) throw new Error(`versiya semver emas: ${o.version}`);
  if (!/^[0-9a-f]{40}$/.test(o.commit || '')) throw new Error('commit SHA (40 ta hex belgi) kerak');
  if (!SEMVER.test(o.engineVersion || '')) throw new Error('engineVersion kerak');
  if (!!o.prevTag !== (o.prevChangelog != null)) throw new Error('prevTag va prevChangelog birga beriladi (yoki ikkalasi ham yo\'q)');
  const sections = newSections(o.changelog, o.prevTag ? o.prevChangelog : null);
  const max = o.maxBody || MAX_BODY;
  const L = [];
  L.push(`# UncertaintyCalc v${o.version}`, '');
  L.push(`- Dvigatel versiyasi (\`ENGINE_VERSION\`): **${o.engineVersion}**`);
  L.push(`- Commit: \`${o.commit}\``);
  L.push(`- Build (saytdagi \`build.json\` → \`shortSha\`; hisobot pastidagi "Build"): \`${o.commit.slice(0, SHORT)}\``);
  if (o.runUrl) L.push(`- Validatsiya hisoboti: relizga biriktirilgan fayl; artifact \`validation-report\` — ${o.runUrl}`);
  L.push(o.prevTag
    ? `- Oldingi reliz: \`${o.prevTag}\`${o.repoUrl ? ` — [farqlar](${o.repoUrl}/compare/${o.prevTag}...v${o.version})` : ''}`
    : '- Oldingi reliz: yo\'q (birinchi reliz)');
  L.push('');
  const heads = sections.map(s => `- ${s.heading}`);
  const full = sections.map(s => `### ${s.heading}\n\n${s.body}`).join('\n\n');
  if (!sections.length) {
    L.push('## O\'zgarishlar', '', `CHANGELOG.md da \`${o.prevTag}\` dan keyin yangi bo'lim yo'q.`);
  } else if (!o.prevTag) {
    // birinchi reliz: butun tarix juda uzun — faqat bo'limlar ro'yxati; to'liq matn CHANGELOG.md da
    L.push(`## Tarkibi (CHANGELOG.md — ${sections.length} bo'lim)`, '', ...heads, '', 'To\'liq matn — repozitoriydagi `CHANGELOG.md` (shu teg holatida).');
  } else if (full.length > max) {
    L.push(`## \`${o.prevTag}\` dan keyingi o'zgarishlar (${sections.length} bo'lim)`, '', ...heads, '', 'Matn reliz sahifasi chegarasidan uzun — to\'liq matn `CHANGELOG.md` da (shu teg holatida).');
  } else {
    L.push(`## \`${o.prevTag}\` dan keyingi o'zgarishlar (${sections.length} bo'lim)`, '', full);
  }
  return L.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}

module.exports = { isVersion, parseSections, newSections, engineVersionOf, releaseNotes, MAX_BODY, SHORT };

if (require.main === module) {
  const a = Object.fromEntries(process.argv.slice(2).filter(s => s.startsWith('--')).map(s => { const [k, ...v] = s.slice(2).split('='); return [k, v.length ? v.join('=') : true]; }));
  const root = path.join(__dirname, '..');
  const str = k => (typeof a[k] === 'string' && a[k] !== '' ? a[k] : null);
  try {
    if (!isVersion(str('version') || '')) throw new Error(`--version=<semver> kerak (masalan 1.0.0; "v" siz) — berilgani: ${a.version}`);
    if (a.check) { console.log(`versiya ${a.version} — yaroqli`); process.exit(0); }
    const read = f => fs.readFileSync(path.resolve(f), 'utf8');
    const prevTag = str('prev-tag');
    const text = releaseNotes({
      version: a.version, commit: str('commit'),
      engineVersion: engineVersionOf(read(str('version-js') || path.join(root, 'src/engine/version.js'))),
      changelog: read(str('changelog') || path.join(root, 'CHANGELOG.md')),
      prevTag, prevChangelog: prevTag ? read(str('prev-changelog') || '') : null,
      runUrl: str('run-url'), repoUrl: str('repo-url'),
    });
    if (str('out')) fs.writeFileSync(path.resolve(a.out), text); else process.stdout.write(text);
  } catch (e) { console.error('release-notes: ' + (e && e.message || e)); process.exit(1); }
}
