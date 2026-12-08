/* TESTS/CROSSBROWSER/LIVE-LIB.JS — jonli sayt tutun-testining (live.js, P29a) SOF qismi: brauzer va tarmoq yo'q.
   Bu yerda: buyruq satri, so'rovlarni tasniflash (faqat o'qish), versiyalangan havolalar, etalon misol bilan solishtirish,
   natija hujjati (`uc-live-smoke/1`) va matn xulosasi. Test — tests/build/live-smoke.test.js.
   Kutilgan qiymatlar bu faylda YO'Q: ular tests/cases/** dagi verified misoldan (Excel katagi havolasi bilan) o'qiladi. */

export const FORMAT = 'uc-live-smoke/1';
/** Tekshiriladigan sahifalar (P29a §1.1). */
export const PAGES = ['index.html', 'validation.html', 'privacy.html', 'terms.html'];
/** Etalon hisob: mavjud verified misol + uning kirishlari bilan bir xil namunaviy shablon (UI orqali ochiladi). */
export const REFERENCE = { caseFile: 'tests/cases/excel/excel-density.json', template: 'legacy-density' };
/** Deploy'dan keyin build.json ni qayta so'rash chegarasi (faqat --expect-sha bilan).
    Sabab: GitHub Pages javoblari `max-age=600` bilan beriladi (docs/DEPLOY.md §8) — yangi deploy CDN da ≈ 10 daqiqagacha
    kechikishi mumkin; 48 × 15 s = 12 daqiqa shu oynani zaxira bilan qoplaydi. Undan keyin ham eski commit — XATO. */
export const WAIT = { tries: 48, intervalMs: 15000 };
/** Sahifa ichidagi Monte-Karlo sinovi: kichik qat'iy M — faqat Worker ishlashini tekshirish (natija baholanmaydi). */
export const MC_M = 20000;

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const FIREBASE_HOST = /(^|\.)(firestore|identitytoolkit|securetoken|firebaseinstallations|firebase)\.googleapis\.com$|(^|\.)firebaseio\.com$/;

export function parseArgs(argv) {
  const a = Object.fromEntries(argv.filter(s => s.startsWith('--')).map(s => { const [k, ...v] = s.slice(2).split('='); return [k, v.join('=') || '1']; }));
  const local = a.local === '1';
  if (local && a.url) throw new Error('--local va --url birga berilmaydi');
  if (local) a.url = 'http://127.0.0.1/';      // haqiqiy manzilni (port bilan) live.js server ishga tushgach qo'yadi
  if (!a.url || a.url === '1') throw new Error('--url=<sayt manzili> kerak (masalan --url=https://example.github.io/Noaniqlik/) yoki --local');
  let url;
  try { url = new URL(a.url); } catch (_) { throw new Error(`--url noto'g'ri: ${a.url}`); }
  if (!/^https?:$/.test(url.protocol)) throw new Error('--url faqat http(s)');
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  url.search = ''; url.hash = '';
  const expectSha = a['expect-sha'] && a['expect-sha'] !== '1' ? String(a['expect-sha']).toLowerCase() : null;
  if (expectSha && !/^[0-9a-f]{7,40}$/.test(expectSha)) throw new Error('--expect-sha: 7–40 ta hex belgi (commit SHA)');
  const browsers = String(a.browsers || 'chromium,firefox,webkit').split(',').map(s => s.trim()).filter(Boolean);
  for (const b of browsers) if (!['chromium', 'firefox', 'webkit'].includes(b)) throw new Error(`--browsers: noma'lum brauzer "${b}"`);
  const num = (k, d) => { if (a[k] === undefined) return d; const n = Number(a[k]); if (!Number.isInteger(n) || n < 0) throw new Error(`--${k}: manfiy bo'lmagan butun son`); return n; };
  return {
    url: url.href, local, expectSha, browsers,
    out: a.out && a.out !== '1' ? a.out : 'live-smoke.json',
    summary: a.summary && a.summary !== '1' ? a.summary : null,
    tries: expectSha ? num('wait-tries', WAIT.tries) : 1,
    intervalMs: num('wait-interval-ms', WAIT.intervalMs),
  };
}

/** build.json dagi commit kutilgan SHA (to'liq yoki qisqa) bilan mosmi. */
export const shaMatches = (build, expect) => !!(build && typeof build.commit === 'string' && expect && build.commit.toLowerCase().startsWith(expect.toLowerCase()));

/** build.json javobini tozalash: yaroqli `uc-build/1` yoki null (yo'q / boshqa narsa — build'siz sayt). */
export function cleanBuild(j) {
  if (!j || typeof j !== 'object' || j.format !== 'uc-build/1') return null;
  if (!/^[0-9a-f]{40}$/.test(j.commit || '') || typeof j.shortSha !== 'string' || !j.commit.startsWith(j.shortSha) || j.shortSha.length < 7) return null;
  return { commit: j.commit, shortSha: j.shortSha, engineVersion: String(j.engineVersion || ''), engineHash: String(j.engineHash || ''), builtAt: String(j.builtAt || '') };
}

/** So'rov turi: 'local' (sayt o'zi, o'qish) | 'external' (boshqa xost, o'qish) | 'write' | 'firebase-write'.
    Yozuvchi usul (POST / PUT / PATCH / DELETE …) HAR QANDAY xostga to'xtatiladi; Firebase'ga bo'lsa — alohida belgi. */
export function classifyRequest(method, requestUrl, siteUrl) {
  const u = new URL(requestUrl), site = new URL(siteUrl);
  if (u.protocol === 'data:' || u.protocol === 'blob:') return 'local';
  if (!READ_METHODS.has(String(method).toUpperCase())) return FIREBASE_HOST.test(u.hostname) ? 'firebase-write' : 'write';
  return u.origin === site.origin ? 'local' : 'external';
}

/** Versiyasiz mahalliy .js / .css so'rovlari (yo'l + so'rov satri ro'yxatidan). */
export const unversioned = (paths, shortSha) => paths.filter(p => /\.(js|mjs|css)(\?|$)/.test(p) && !new RegExp(`[?&]v=${shortSha}(&|$)`).test(p));

/** Ekrandagi son matni → son: o'nlik vergul, U+2212 minus, bo'shliqlar (til sozlamasidan qat'i nazar). */
export function parseShown(text) {
  const s = String(text == null ? '' : text).replace(/[\s  ]/g, '').replace(/−/g, '-').replace(/^±/, '').replace(',', '.');
  return /^[-+]?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(s) ? Number(s) : NaN;
}

const num = v => (typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : NaN));
const same = (a, b) => { const x = num(a), y = num(b); return Number.isFinite(x) && Number.isFinite(y) ? x === y : String(a == null ? '' : a).replace(/\s+/g, '') === String(b == null ? '' : b).replace(/\s+/g, ''); };

/** Sahifadagi holat (namuna ochilgach) etalon misolning kirishlari bilan mosmi: formula, parametrlar, kuzatuvlar, P, juftlash —
    AYNAN; B tur manbalari — soni, kirishi va taqsimoti. B tur qiymatlarining YOZILISHI solishtirilmaydi: `legacy-density`
    namunasida harorat manbasi "yarim kenglik × sezgirlik" (yaxlitlangan sezgirlik bilan), misolda esa ifoda ko'rinishida —
    shu sababli xom U ≈ 10⁻⁶ nisbiy farq qiladi va bu testda faqat YAXLITLANGAN natija hukm qilinadi (xom qiymatlar —
    ma'lumot uchun; 10⁻⁹ aniqlikdagi solishtiruv — tests/run-cases.test.js va test:browsers da).
    @returns {string[]} farqlar (bo'sh — mos) */
export function inputDiffs(caseState, pageState) {
  const out = [];
  if (!pageState) return ['sahifa holati o\'qilmadi'];
  if (String(pageState.model && pageState.model.formula).replace(/\s+/g, '') !== caseState.model.formula.replace(/\s+/g, '')) out.push('formula');
  if (JSON.stringify(pageState.params) !== JSON.stringify(caseState.params)) out.push('parametrlar');
  for (const p of caseState.params) {
    const got = ((pageState.measurements || {})[p] || []).filter(v => String(v == null ? '' : v).trim() !== '');
    const want = caseState.measurements[p];
    if (got.length !== want.length || got.some((v, i) => !same(v, want[i]))) out.push(`kuzatuvlar ${p}`);
  }
  const tb = pageState.typeB || [];
  if (tb.length !== caseState.typeB.length) out.push('B tur manbalari soni');
  else caseState.typeB.forEach((w, i) => { if (tb[i].param !== w.param || tb[i].distribution !== w.distribution) out.push(`B tur manbasi ${i + 1}`); });
  const gs = pageState.settings || {}, ws = caseState.settings || {};
  if (!same(gs.P, ws.P)) out.push('P');
  if (!!gs.paired !== !!ws.paired) out.push('juftlangan');
  return out;
}

/** Brauzerdagi YAXLITLANGAN natija ↔ etalon misol (tests/cases/**): ekrandagi y, U — `expectedDisplay` (Excel katagi) bilan
    AYNAN; ekrandagi k — kutilgan k (Excel katagi) ning 2 o'nlik xonagacha yozuvi bilan (natija kartasi k ni shunday ko'rsatadi).
    @param {object} c     misol hujjati
    @param {{shownY:string, shownU:string, shownK:string}} got
    @returns {{name:string, ok:boolean, got:*, expected:*, ref:string}[]} */
export function compareReference(c, got) {
  const rows = [];
  for (const [q, shown] of [['y', got.shownY], ['U', got.shownU]]) {
    const e = c.expectedDisplay[q];
    rows.push({ name: q, ok: parseShown(shown) === e.value, got: shown, expected: e.value, ref: e.ref });
  }
  const k2 = Number(c.expected.k.value.toFixed(2));
  rows.push({ name: 'k', ok: parseShown(String(got.shownK).replace(/^k\s*=\s*/, '')) === k2, got: got.shownK, expected: k2, ref: c.expected.k.ref });
  return rows;
}

/** Bitta tekshiruv qatori. status: 'pass' | 'fail' | 'skip'. */
export const check = (id, status, detail = '') => ({ id, status, detail: String(detail) });

/** Brauzer qatori va umumiy natijani yopish (ok — hech bir 'fail' yo'q). */
export function finish(result) {
  for (const b of result.browsers) b.ok = !!b.checks.length && b.checks.every(c => c.status !== 'fail');
  result.ok = !result.fatal && result.browsers.length > 0 && result.browsers.every(b => b.ok);
  return result;
}

const MARK = { pass: '✓', fail: '✗', skip: '–' };

/** Qisqa matn xulosasi (konsol va $GITHUB_STEP_SUMMARY uchun markdown). */
export function summarize(r) {
  const L = [];
  L.push(`### Jonli sayt tutun-testi — ${r.ok ? 'O\'TDI' : 'XATO'}`, '');
  L.push(`- Sayt: ${r.url}`);
  L.push(r.build
    ? `- Build: \`${r.build.shortSha}\` (commit \`${r.build.commit}\`), dvigatel ${r.build.engineVersion}, yig'ilgan ${r.build.builtAt}`
    : '- build.json yo\'q — build\'siz sayt (branch\'dan, yig\'ish qadamisiz chiqqan): `?v=` va commit tekshiruvlari o\'tkazib yuborildi');
  if (r.expectSha) L.push(`- Kutilgan commit: \`${r.expectSha}\` — ${shaMatches(r.build, r.expectSha) ? 'mos' : 'MOS EMAS'}${r.buildTries > 1 ? ` (build.json ${r.buildTries} marta so'raldi)` : ''}`);
  if (r.fatal) L.push(`- **To'xtadi:** ${r.fatal}`);
  L.push(`- Boshlandi ${r.startedAt}, davomiyligi ${Math.round((r.durationMs || 0) / 1000)} s`, '');
  for (const b of r.browsers) {
    L.push(`**${b.ok ? MARK.pass : MARK.fail} ${b.browser} ${b.version || ''}** — ${Math.round((b.durationMs || 0) / 1000)} s`, '');
    L.push('| | Tekshiruv | Izoh |', '|---|---|---|');
    for (const c of b.checks) L.push(`| ${MARK[c.status]} | ${c.id} | ${c.detail.replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`);
    L.push('');
  }
  if (r.known && r.known.length) L.push(...r.known.map(s => s.trim()), '');
  L.push('Faqat o\'qildi: yozuvchi so\'rovlar (POST / PUT / PATCH / DELETE) to\'xtatiladi va ularning yuborilmagani tekshiriladi.');
  return L.join('\n') + '\n';
}
