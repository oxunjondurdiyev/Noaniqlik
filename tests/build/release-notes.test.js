/* P29a: scripts/release-notes.js — reliz matni (sof funksiyalar). Teg / reliz bu yerda yaratilmaydi. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { isVersion, parseSections, newSections, engineVersionOf, releaseNotes } = require('../../scripts/release-notes.js');

const ROOT = path.join(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'release-notes.js');
const COMMIT = '0123456789abcdef0123456789abcdef01234567';
const OLD = '# CHANGELOG\n\nKirish matni.\n\n## [1.1.0] — B (2026-01-02)\n\nB matni.\n\n- band\n\n## [1.0.0] — A (2026-01-01)\n\nA matni.\n';
const NEW = '# CHANGELOG\n\nKirish matni.\n\n## [ilova] — D (2026-01-04)\n\nD matni.\n\n### ichki sarlavha\n\nyana\n\n## [1.2.0] — C (2026-01-03)\n\nC matni.\n\n## [1.1.0] — B (2026-01-02)\n\nB matni.\n\n- band\n\n## [1.0.0] — A (2026-01-01)\n\nA matni.\n';

test('isVersion: semver, "v" siz', () => {
  for (const v of ['1.0.0', '0.1.0', '10.20.30', '1.0.0-rc.1']) assert.equal(isVersion(v), true, v);
  for (const v of ['v1.0.0', '1.0', '1', '01.0.0', '1.0.0 ', '', null, '1.0.0; rm -rf', '1.0.0-']) assert.equal(isVersion(v), false, String(v));
});

test('parseSections: `## ` bo\'limlari; kirish qismi tashlanadi; `###` bo\'lim ichida qoladi', () => {
  const s = parseSections(NEW);
  assert.deepEqual(s.map(x => x.heading), ['[ilova] — D (2026-01-04)', '[1.2.0] — C (2026-01-03)', '[1.1.0] — B (2026-01-02)', '[1.0.0] — A (2026-01-01)']);
  assert.equal(s[0].body, 'D matni.\n\n### ichki sarlavha\n\nyana');
  assert.equal(s[2].body, 'B matni.\n\n- band');
  assert.deepEqual(parseSections(''), []);
});

test('newSections: oldingi tegdan keyin qo\'shilgan bo\'limlar; oldingisi yo\'q — hammasi', () => {
  assert.deepEqual(newSections(NEW, OLD).map(x => x.heading), ['[ilova] — D (2026-01-04)', '[1.2.0] — C (2026-01-03)']);
  assert.equal(newSections(NEW, null).length, 4);
  assert.deepEqual(newSections(OLD, OLD), []);
});

test('engineVersionOf: version.js matnidan; topilmasa — xato', () => {
  assert.equal(engineVersionOf("export const ENGINE_VERSION = '2.18.0';"), '2.18.0');
  assert.equal(engineVersionOf(fs.readFileSync(path.join(ROOT, 'src/engine/version.js'), 'utf8')), require('../../src/engine/version.js').ENGINE_VERSION);
  assert.throws(() => engineVersionOf('const X = 1;'), /ENGINE_VERSION/);
});

test('releaseNotes: oldingi teg bor — yangi bo\'limlarning to\'liq matni, ENGINE_VERSION, commit, build SHA (12), hisobot havolasi', () => {
  const t = releaseNotes({ version: '1.2.0', commit: COMMIT, engineVersion: '2.18.0', changelog: NEW, prevChangelog: OLD, prevTag: 'v1.1.0', runUrl: 'https://example.test/run/1', repoUrl: 'https://example.test/o/r' });
  assert.match(t, /^# UncertaintyCalc v1\.2\.0\n/);
  assert.match(t, /`ENGINE_VERSION`\): \*\*2\.18\.0\*\*/);
  assert.ok(t.includes('`' + COMMIT + '`'));
  assert.ok(t.includes('`shortSha`; hisobot pastidagi "Build"): `0123456789ab`'));
  assert.ok(t.includes('https://example.test/run/1'));
  assert.ok(t.includes('https://example.test/o/r/compare/v1.1.0...v1.2.0'));
  assert.ok(t.includes('### [ilova] — D (2026-01-04)\n\nD matni.'));
  assert.ok(t.includes('### [1.2.0] — C (2026-01-03)\n\nC matni.'));
  assert.ok(!t.includes('B matni') && !t.includes('A matni'), 'oldingi relizdagi bo\'limlar kirmaydi');
  assert.ok(!/\n{3,}/.test(t));
});

test('releaseNotes: birinchi reliz — faqat bo\'limlar ro\'yxati; juda uzun matn — ro\'yxat; yangi bo\'lim yo\'q — aniq yozuv', () => {
  const first = releaseNotes({ version: '1.0.0', commit: COMMIT, engineVersion: '2.18.0', changelog: NEW });
  assert.ok(first.includes('yo\'q (birinchi reliz)'));
  assert.ok(first.includes('- [1.0.0] — A (2026-01-01)') && !first.includes('A matni'));
  const long = releaseNotes({ version: '1.2.0', commit: COMMIT, engineVersion: '2.18.0', changelog: NEW, prevChangelog: OLD, prevTag: 'v1.1.0', maxBody: 20 });
  assert.ok(long.includes('- [1.2.0] — C (2026-01-03)') && !long.includes('C matni'));
  const none = releaseNotes({ version: '1.1.1', commit: COMMIT, engineVersion: '2.18.0', changelog: OLD, prevChangelog: OLD, prevTag: 'v1.1.0' });
  assert.ok(none.includes('yangi bo\'lim yo\'q'));
});

test('releaseNotes: noto\'g\'ri kirish — xato (versiya, commit, prevTag ↔ prevChangelog)', () => {
  const ok = { version: '1.0.0', commit: COMMIT, engineVersion: '2.18.0', changelog: NEW };
  assert.throws(() => releaseNotes({ ...ok, version: 'v1.0.0' }), /semver/);
  assert.throws(() => releaseNotes({ ...ok, commit: COMMIT.slice(0, 12) }), /commit/);
  assert.throws(() => releaseNotes({ ...ok, engineVersion: '' }), /engineVersion/);
  assert.throws(() => releaseNotes({ ...ok, prevTag: 'v0.9.0' }), /birga/);
  assert.throws(() => releaseNotes({ ...ok, prevChangelog: OLD }), /birga/);
});

test('repodagi haqiqiy CHANGELOG.md: bo\'limlar o\'qiladi, birinchi reliz matni chegaradan kichik va joriy ENGINE_VERSION bilan', () => {
  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const sections = parseSections(changelog);
  assert.ok(sections.length >= 40);
  assert.equal(sections.length, (changelog.match(/^## (?!#)/gm) || []).length);
  const { ENGINE_VERSION } = require('../../src/engine/version.js');
  const t = releaseNotes({ version: '1.0.0', commit: COMMIT, engineVersion: ENGINE_VERSION, changelog });
  assert.ok(t.length < 125000);
  assert.ok(t.includes(`**${ENGINE_VERSION}**`));
});

test('CLI: --check; noto\'g\'ri versiya — chiqish kodi 1; matn stdout ga; skript git / tarmoq / gh ni chaqirmaydi', () => {
  assert.match(execFileSync(process.execPath, [SCRIPT, '--check', '--version=1.0.0'], { encoding: 'utf8' }), /yaroqli/);
  assert.throws(() => execFileSync(process.execPath, [SCRIPT, '--check', '--version=v1'], { stdio: 'pipe' }));
  const out = execFileSync(process.execPath, [SCRIPT, '--version=1.0.0', `--commit=${COMMIT}`], { encoding: 'utf8' });
  assert.match(out, /^# UncertaintyCalc v1\.0\.0\n/);
  const src = fs.readFileSync(SCRIPT, 'utf8');
  assert.ok(!/child_process|fetch\(|https?\.request|gh release|git tag/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'skript faqat matn chiqaradi');
});
