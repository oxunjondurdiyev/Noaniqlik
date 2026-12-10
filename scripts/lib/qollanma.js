/* SCRIPTS/LIB/QOLLANMA.JS — "Video darslar va metodichka" sahifasi (qollanma/<til>.html) — build-site.js uchun.
   Egasi qarori (2026-12-10): video darslar va metodichka saytning o'zida (repo + GitHub Pages) joylanadi.
   • Manba: docs/qollanma/lessons.json (ro'yxat va sarlavhalar), docs/qollanma/video/<til>/<id>.{mp4,vtt},
     docs/metodika/UncertaintyCalc_metodika_<til>.pdf (PR #79).
   • Saytdagi yo'l: qollanma/<til>.html, qollanma/video/<til>/<id>.{mp4,vtt}, qollanma/UncertaintyCalc_metodika_<til>.pdf.
   • Sahifa skriptsiz; ko'rinish — platforma uslubi: src/css/tokens.css (mavzu, shriftlar) + src/css/qollanma.css;
     o'z CSP si: style-src / font-src / img-src / media-src 'self' — inline uslub YO'Q (egasi 2026-12-10: avvalgi ko'rinish yoqmadi).
   • Til tanlovi (video guruhlari) — CSS radio-yorliqlar (:checked), JavaScript siz. Muqova (<id>.jpg) va davomiylik
     (lessons.json → dur) — docs/qollanma/tools/posters.mjs bilan yaratiladi.
   • Fayl yo'q bo'lsa — o'sha band sahifaga chiqmaydi (sahifa build'ni to'xtatmaydi); ro'yxat bo'sh bo'lsa sahifa yaratilmaydi. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { esc } = require('./markdown.js');

const LANGS = ['uz', 'ru', 'en'];
const SRC_DIR = 'docs/qollanma';
const OUT_DIR = 'qollanma';
const PDF_LANGS = ['uz', 'ru'];
const pdfSrc = l => `docs/metodika/UncertaintyCalc_metodika_${l}.pdf`;
const pdfOut = l => `${OUT_DIR}/UncertaintyCalc_metodika_${l}.pdf`;
/* Saytda FORBIDDEN (.pdf) dan istisno — faqat shu aniq yo'llar (build-site.js::isAllowedMedia). */
const ALLOWED = [/^qollanma\/UncertaintyCalc_metodika_(uz|ru)\.pdf$/, /^qollanma\/video\/(uz|ru)\/[0-9a-z-]+\.(mp4|vtt|jpg)$/];
/* Skriptsiz sahifa CSP si: faqat o'z manzilimizdan uslub, shrift, rasm (muqova), video / subtitr; inline uslub va skript yo'q. */
const QOLLANMA_CSP = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; media-src 'self'; base-uri 'none'; form-action 'none'";
/* Sahifa ulaydigan uslub fayllari (sayt ildiziga nisbatan; build ?v=<sha> qo'shadi) */
const STYLESHEETS = ['src/css/tokens.css', 'src/css/qollanma.css'];

const T = {
  uz: {
    title: 'Video darslar va metodichka', eyebrow: "O'quv materiallari",
    lead: "UncertaintyCalc bilan ishlashni qadam-baqadam o'rganing: qisqa video darslar va skrinshotli metodichka. Barcha darslarda bitta misol — zichlik ρ = m / V (laboratoriya Excel etaloni).",
    stat: { lessons: 'ta dars', min: 'daqiqa', langs: "o'zbek va rus tillarida", subs: 'subtitrlar bilan' },
    h_pdf: 'Metodichka', pdf_kind: 'PDF', pdf_note: "Uslubiy qo'llanma skrinshotlar bilan: o'lchash modeli, A va B tur, natija, byudjet, saqlash va hisobot.",
    pdf: { uz: "O'zbekcha", ru: 'Ruscha' }, open: 'Ochish', h_video: 'Video darslar', video_note: 'Tartib bilan ko\'rish tavsiya etiladi; har bir dars 2–4 daqiqa.',
    vlang: { uz: "O'zbekcha", ru: 'Ruscha' }, tabs: 'Video tili', size: 'MB', dl: 'Yuklab olish', min_s: 'daq',
    no_video: "Brauzeringiz videoni ko'rsata olmadi — faylni yuklab oling.", manual: "Qo'llanma", app: 'Ilovani ochish', langs_aria: 'Sahifa tili',
    foot: "Taklif yoki xato bo'lsa — ilovadagi \"Fikr bildirish\" orqali yozing.",
  },
  ru: {
    title: 'Видеоуроки и методическое пособие', eyebrow: 'Учебные материалы',
    lead: 'Освойте UncertaintyCalc шаг за шагом: короткие видеоуроки и методическое пособие со снимками экрана. Во всех уроках один пример — плотность ρ = m / V (эталон лабораторного Excel).',
    stat: { lessons: 'уроков', min: 'минут', langs: 'на узбекском и русском', subs: 'с субтитрами' },
    h_pdf: 'Методическое пособие', pdf_kind: 'PDF', pdf_note: 'Пособие со снимками экрана: модель измерения, тип A и B, результат, бюджет, сохранение и отчёт.',
    pdf: { uz: 'На узбекском', ru: 'На русском' }, open: 'Открыть', h_video: 'Видеоуроки', video_note: 'Рекомендуется смотреть по порядку; каждый урок — 2–4 минуты.',
    vlang: { uz: 'Узбекский', ru: 'Русский' }, tabs: 'Язык видео', size: 'МБ', dl: 'Скачать', min_s: 'мин',
    no_video: 'Браузер не смог показать видео — скачайте файл.', manual: 'Руководство', app: 'Открыть приложение', langs_aria: 'Язык страницы',
    foot: 'Предложения и ошибки — через «Обратная связь» в приложении.',
  },
  en: {
    title: 'Video lessons and methodological guide', eyebrow: 'Learning materials',
    lead: 'Learn UncertaintyCalc step by step: short video lessons and an illustrated guide. Every lesson uses one worked example — density ρ = m / V (laboratory Excel reference). Lessons are in Uzbek and Russian.',
    stat: { lessons: 'lessons', min: 'minutes', langs: 'in Uzbek and Russian', subs: 'with subtitles' },
    h_pdf: 'Methodological guide', pdf_kind: 'PDF', pdf_note: 'Illustrated guide: measurement model, Type A and B, result, budget, saving and the report.',
    pdf: { uz: 'Uzbek', ru: 'Russian' }, open: 'Open', h_video: 'Video lessons', video_note: 'Best watched in order; each lesson is 2–4 minutes.',
    vlang: { uz: 'Uzbek', ru: 'Russian' }, tabs: 'Video language', size: 'MB', dl: 'Download', min_s: 'min',
    no_video: 'Your browser could not play the video — download the file.', manual: 'User manual', app: 'Open the app', langs_aria: 'Page language',
    foot: 'Suggestions or bugs — use "Feedback" in the app.',
  },
};
const LANG_NAME = { uz: "O'zbekcha", ru: 'Русский', en: 'English' };

const mb = bytes => (bytes / 1048576).toFixed(1);
const num = (x, lang) => (lang === 'en' ? x : String(x).replace('.', ','));
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/* "1-dars. …" / "Урок 1. …" / "Lesson 1. …" — raqam kartadagi belgida, sarlavhada takrorlanmaydi */
const bareTitle = t => String(t || '').replace(/^(\d+-dars|Урок \d+|Lesson \d+)\.\s*/, '');

/** Mavjud fayllar bo'yicha sahifa modeli: { pdfs, groups: [{ lang, items: [{ id, n, mp4, vtt, jpg, size, dur, title, sub }] }] }. */
function collect(root, lang) {
  const list = JSON.parse(fs.readFileSync(path.join(root, SRC_DIR, 'lessons.json'), 'utf8'));
  const has = p => fs.existsSync(path.join(root, p));
  const pdfs = PDF_LANGS.filter(l => has(pdfSrc(l))).map(l => ({ lang: l, href: pdfOut(l), size: fs.statSync(path.join(root, pdfSrc(l))).size }));
  const groups = [];
  for (const vl of list.videoLangs) {
    const items = [];
    list.lessons.forEach((ls, i) => {
      const mp4 = `${SRC_DIR}/video/${vl}/${ls.id}.mp4`;
      if (!has(mp4)) return;
      const vtt = mp4.replace(/\.mp4$/, '.vtt');
      const jpg = mp4.replace(/\.mp4$/, '.jpg');
      const [title, sub] = ls[vl] || ls[lang] || [];
      items.push({ id: ls.id, n: i + 1, mp4, vtt: has(vtt) ? vtt : null, jpg: has(jpg) ? jpg : null, size: fs.statSync(path.join(root, mp4)).size,
        dur: (ls.dur || {})[vl] || 0, title, sub });
    });
    if (items.length) groups.push({ lang: vl, items });
  }
  return { pdfs, groups };
}

/** Saytga ko'chiriladigan fayllar: [{ src, dst }]. */
function mediaFiles(root) {
  const m = collect(root, 'uz');
  const out = m.pdfs.map(p => ({ src: pdfSrc(p.lang), dst: p.href }));
  for (const g of m.groups) for (const it of g.items) for (const f of [it.mp4, it.vtt, it.jpg]) if (f) out.push({ src: f, dst: f.replace(SRC_DIR + '/', OUT_DIR + '/') });
  return out;
}

const ICON = {
  logo: '<svg class="q-logo" width="28" height="28" viewBox="0 0 56 56" fill="none" aria-hidden="true"><rect width="56" height="56" rx="14" fill="var(--c-blue)"/><path d="M14 28h8l4-12 8 24 4-12h4" stroke="var(--c-on-accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  doc: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
  dl: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  ext: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};

/** Sahifa tanasi (<body> ichidagi HTML). Havolalar qollanma/<til>.html ga nisbatan. */
function bodyHtml(root, lang) {
  const t = T[lang];
  const m = collect(root, lang);
  const rel = p => p.replace(SRC_DIR + '/', '').replace(OUT_DIR + '/', '');
  const parts = [];
  const total = m.groups.length ? Math.round(m.groups[0].items.reduce((a, it) => a + it.dur, 0) / 60) : 0;
  const stats = [];
  if (m.groups.length) stats.push(`<li><b>${m.groups[0].items.length}</b> ${esc(t.stat.lessons)}</li>`);
  if (total) stats.push(`<li><b>≈ ${total}</b> ${esc(t.stat.min)}</li>`);
  if (m.groups.length > 1) stats.push(`<li>${esc(t.stat.langs)}</li>`);
  if (m.groups.some(g => g.items.some(it => it.vtt))) stats.push(`<li>${esc(t.stat.subs)}</li>`);
  parts.push(`<section class="q-hero"><p class="q-eyebrow">${esc(t.eyebrow)}</p><h1>${esc(t.title)}</h1><p class="q-lead">${esc(t.lead)}</p>` +
    (stats.length ? `<ul class="q-stats">${stats.join('')}</ul>` : '') + '</section>');
  if (m.pdfs.length) {
    const btns = m.pdfs.map(p => `<div class="q-pdf-row"><a class="q-btn" href="${esc(rel(p.href))}" target="_blank" rel="noopener">${ICON.ext}<span>${esc(t.pdf[p.lang])}</span></a>` +
      `<a class="q-link" href="${esc(rel(p.href))}" download>${ICON.dl}<span>${esc(t.dl)} · ${esc(t.pdf_kind)}, ${num(mb(p.size), lang)} ${esc(t.size)}</span></a></div>`).join('');
    parts.push(`<section class="q-section" aria-labelledby="q-h-pdf"><div class="q-pdf"><div class="q-pdf-icon">${ICON.doc}</div>` +
      `<div class="q-pdf-body"><h2 id="q-h-pdf">${esc(t.h_pdf)}</h2><p>${esc(t.pdf_note)}</p></div><div class="q-pdf-actions">${btns}</div></div></section>`);
  }
  if (m.groups.length) {
    // Sahifa tilidagi videolar standart tanlangan (en — birinchi guruh)
    const groups = [...m.groups].sort((a, b) => (b.lang === lang) - (a.lang === lang));
    const inputs = groups.map((g, i) => `<input class="q-tab-input" type="radio" name="q-vlang" id="q-vl-${esc(g.lang)}"${i === 0 ? ' checked' : ''}>`).join('');
    const tabs = groups.length > 1
      ? `<div class="q-tabs" role="group" aria-label="${esc(t.tabs)}">${groups.map(g => `<label class="q-tab" for="q-vl-${esc(g.lang)}">${esc(t.vlang[g.lang])}</label>`).join('')}</div>` : '';
    const panels = groups.map(g => `<div class="q-panel q-panel-${esc(g.lang)}" lang="${esc(g.lang)}"><ol class="q-grid">` + g.items.map(it => {
      const src = rel(it.mp4);
      const track = it.vtt ? `<track kind="subtitles" srclang="${esc(g.lang)}" label="${esc(t.vlang[g.lang])}" src="${esc(rel(it.vtt))}">` : '';
      const poster = it.jpg ? ` poster="${esc(rel(it.jpg))}"` : '';
      const dur = it.dur ? `<span class="q-dur">${ICON.play}${clock(it.dur)}</span>` : '';
      return `<li class="q-card"><div class="q-media"><video controls preload="none" playsinline${poster} src="${esc(src)}">${track}${esc(t.no_video)}</video></div>` +
        `<div class="q-card-body"><div class="q-meta"><span class="q-num">${String(it.n).padStart(2, '0')}</span>${dur}</div>` +
        `<h3>${esc(bareTitle(it.title))}</h3><p>${esc(it.sub)}</p>` +
        `<a class="q-link" href="${esc(src)}" download>${ICON.dl}<span>${esc(t.dl)} · MP4, ${num(mb(it.size), lang)} ${esc(t.size)}</span></a></div></li>`;
    }).join('') + '</ol></div>').join('');
    parts.push(`<section class="q-section" aria-labelledby="q-h-video"><div class="q-section-head"><div><h2 id="q-h-video">${esc(t.h_video)}</h2>` +
      `<p>${esc(t.video_note)}</p></div></div>${inputs}${tabs}${panels}</section>`);
  }
  return { html: parts.join('\n'), empty: !m.pdfs.length && !m.groups.length };
}

/** To'liq hujjat. o = { sha, version } — uslub havolalariga ?v=<sha>, pastki qismda versiya. */
function pageHtml(root, lang, o = {}) {
  const t = T[lang];
  const b = bodyHtml(root, lang);
  if (b.empty) return null;
  const v = o.sha ? `?v=${o.sha}` : '';
  const langs = LANGS.map(l => (l === lang
    ? `<a class="q-lang is-on" aria-current="page" href="${l}.html" lang="${l}">${l.toUpperCase()}</a>`
    : `<a class="q-lang" href="${l}.html" lang="${l}" hreflang="${l}" title="${esc(LANG_NAME[l])}">${l.toUpperCase()}</a>`)).join('');
  return `<!DOCTYPE html>
<html lang="${esc(lang)}" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${QOLLANMA_CSP}">
<meta name="referrer" content="no-referrer">
<title>${esc(t.title)} — UncertaintyCalc</title>
${STYLESHEETS.map(s => `<link rel="stylesheet" href="../${s}${v}">`).join('\n')}
</head>
<body class="q-body">
<header class="q-top"><div class="q-top-in">
<a class="q-brand" href="../index.html" translate="no" aria-label="UncertaintyCalc">${ICON.logo}<span>UncertaintyCalc</span></a>
<nav class="q-nav" aria-label="UncertaintyCalc"><a class="q-nav-link" href="../manual/${esc(lang)}.html">${esc(t.manual)}</a><a class="q-nav-cta" href="../index.html">${esc(t.app)}</a></nav>
<nav class="q-langs" aria-label="${esc(t.langs_aria)}">${langs}</nav>
</div></header>
<main class="q-wrap">
${b.html}
</main>
<footer class="q-foot"><div class="q-wrap"><p>${esc(t.foot)}</p><p class="q-ver">UncertaintyCalc ${esc(o.version || '')}${o.sha ? ` · build ${esc(o.sha)}` : ''}</p></div></footer>
</body>
</html>
`;
}

module.exports = { LANGS, OUT_DIR, ALLOWED, QOLLANMA_CSP, STYLESHEETS, T, collect, mediaFiles, bodyHtml, pageHtml };
