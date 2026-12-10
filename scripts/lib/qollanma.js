/* SCRIPTS/LIB/QOLLANMA.JS — "Video darslar va metodichka" sahifasi (qollanma/<til>.html) — build-site.js uchun.
   Egasi qarori (2026-12-10): video darslar va metodichka saytning o'zida (repo + GitHub Pages) joylanadi.
   • Manba: docs/qollanma/lessons.json (ro'yxat va sarlavhalar), docs/qollanma/video/<til>/<id>.{mp4,vtt},
     docs/metodika/UncertaintyCalc_metodika_<til>.pdf (PR #79).
   • Saytdagi yo'l: qollanma/<til>.html, qollanma/video/<til>/<id>.{mp4,vtt}, qollanma/UncertaintyCalc_metodika_<til>.pdf.
   • Sahifa skriptsiz (manual/*.html kabi); o'z CSP si: media-src 'self' — video / subtitr faqat o'z manzilimizdan.
   • Fayl yo'q bo'lsa — o'sha band sahifaga chiqmaydi (sahifa build'ni to'xtatmaydi); ro'yxat bo'sh bo'lsa sahifa yaratilmaydi. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { esc, PAGE_CSP } = require('./markdown.js');

const LANGS = ['uz', 'ru', 'en'];
const SRC_DIR = 'docs/qollanma';
const OUT_DIR = 'qollanma';
const PDF_LANGS = ['uz', 'ru'];
const pdfSrc = l => `docs/metodika/UncertaintyCalc_metodika_${l}.pdf`;
const pdfOut = l => `${OUT_DIR}/UncertaintyCalc_metodika_${l}.pdf`;
/* Saytda FORBIDDEN (.pdf) dan istisno — faqat shu aniq yo'llar (build-site.js::isAllowedMedia). */
const ALLOWED = [/^qollanma\/UncertaintyCalc_metodika_(uz|ru)\.pdf$/, /^qollanma\/video\/(uz|ru)\/[0-9a-z-]+\.(mp4|vtt)$/];
/* Skriptsiz sahifa CSP si: umumiy PAGE_CSP + o'z manzilimizdan video / subtitr. */
const QOLLANMA_CSP = PAGE_CSP.replace("default-src 'none';", "default-src 'none'; media-src 'self';");

const T = {
  uz: {
    title: "Video darslar va metodichka", lead: "UncertaintyCalc bilan ishlashni o'rganish uchun qadam-baqadam materiallar. Misol — zichlik ρ = m / V (laboratoriya Excel etaloni).",
    h_pdf: 'Metodichka (PDF)', pdf: { uz: "O'zbekcha", ru: 'Ruscha' }, pdf_note: 'Skrinshotli uslubiy qo\'llanma: model, A va B tur, natija, byudjet, saqlash, hisobot.',
    h_video: 'Video darslar', vlang: { uz: "O'zbek tilida", ru: 'Rus tilida' }, size: 'MB', dl: 'Yuklab olish',
    no_video: "Brauzeringiz videoni ko'rsata olmadi — faylni yuklab oling.", manual: "Foydalanuvchi qo'llanmasi", app: 'UncertaintyCalc',
  },
  ru: {
    title: 'Видеоуроки и методическое пособие', lead: 'Пошаговые материалы для освоения UncertaintyCalc. Пример — плотность ρ = m / V (эталон лабораторного Excel).',
    h_pdf: 'Методическое пособие (PDF)', pdf: { uz: 'На узбекском', ru: 'На русском' }, pdf_note: 'Пособие со снимками экрана: модель, тип A и B, результат, бюджет, сохранение, отчёт.',
    h_video: 'Видеоуроки', vlang: { uz: 'На узбекском языке', ru: 'На русском языке' }, size: 'МБ', dl: 'Скачать',
    no_video: 'Браузер не смог показать видео — скачайте файл.', manual: 'Руководство пользователя', app: 'UncertaintyCalc',
  },
  en: {
    title: 'Video lessons and methodological guide', lead: 'Step-by-step materials for learning UncertaintyCalc. Worked example — density ρ = m / V (laboratory Excel reference). Lessons are available in Uzbek and Russian.',
    h_pdf: 'Methodological guide (PDF)', pdf: { uz: 'Uzbek', ru: 'Russian' }, pdf_note: 'Illustrated guide: model, Type A and B, result, budget, saving, report.',
    h_video: 'Video lessons', vlang: { uz: 'In Uzbek', ru: 'In Russian' }, size: 'MB', dl: 'Download',
    no_video: 'Your browser could not play the video — download the file.', manual: 'User manual', app: 'UncertaintyCalc',
  },
};
const STYLE = `
  .q-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; margin: 12px 0 8px; }
  .q-card { border: 1px solid #d8dce8; border-radius: 8px; padding: 10px; background: #fafbfe; }
  .q-card video { width: 100%; height: auto; display: block; border-radius: 4px; background: #1e2235; }
  .q-card h3 { margin: 10px 0 2px; font-size: 15px; } .q-card p { margin: 0 0 6px; font-size: 13px; color: #4a5370; }
  .q-dl { font-size: 13px; } .q-pdf { display: flex; flex-wrap: wrap; gap: 12px; margin: 8px 0; }
  .q-pdf a { display: inline-block; padding: 10px 14px; border: 1px solid #c9cfdd; border-radius: 6px; text-decoration: none; min-height: 24px; }
  .q-lang { font-size: 13px; margin: 4px 0 0; }`;

const mb = bytes => (bytes / 1048576).toFixed(1).replace('.', ',');

/** Mavjud fayllar bo'yicha sahifa modeli: { pdfs, groups: [{ lang, items: [{ id, mp4, vtt, size, title, sub }] }] }. */
function collect(root, lang) {
  const list = JSON.parse(fs.readFileSync(path.join(root, SRC_DIR, 'lessons.json'), 'utf8'));
  const has = p => fs.existsSync(path.join(root, p));
  const pdfs = PDF_LANGS.filter(l => has(pdfSrc(l))).map(l => ({ lang: l, href: pdfOut(l), size: fs.statSync(path.join(root, pdfSrc(l))).size }));
  const groups = [];
  for (const vl of list.videoLangs) {
    const items = [];
    for (const ls of list.lessons) {
      const mp4 = `${SRC_DIR}/video/${vl}/${ls.id}.mp4`;
      if (!has(mp4)) continue;
      const vtt = `${SRC_DIR}/video/${vl}/${ls.id}.vtt`;
      const [title, sub] = ls[vl] || ls[lang] || [];
      items.push({ id: ls.id, mp4, vtt: has(vtt) ? vtt : null, size: fs.statSync(path.join(root, mp4)).size, title, sub });
    }
    if (items.length) groups.push({ lang: vl, items });
  }
  return { pdfs, groups };
}

/** Saytga ko'chiriladigan fayllar: [{ src, dst }]. */
function mediaFiles(root) {
  const m = collect(root, 'uz');
  const out = m.pdfs.map(p => ({ src: pdfSrc(p.lang), dst: p.href }));
  for (const g of m.groups) for (const it of g.items) {
    out.push({ src: it.mp4, dst: it.mp4.replace(SRC_DIR + '/', OUT_DIR + '/') });
    if (it.vtt) out.push({ src: it.vtt, dst: it.vtt.replace(SRC_DIR + '/', OUT_DIR + '/') });
  }
  return out;
}

/** Sahifa tanasi (HTML). Havolalar qollanma/<til>.html ga nisbatan. */
function bodyHtml(root, lang) {
  const t = T[lang];
  const m = collect(root, lang);
  const rel = p => p.replace(OUT_DIR + '/', '');
  const parts = [`<h1>${esc(t.title)}</h1>`, `<p>${esc(t.lead)}</p>`];
  if (m.pdfs.length) {
    parts.push(`<h2>${esc(t.h_pdf)}</h2>`, `<p>${esc(t.pdf_note)}</p>`,
      `<div class="q-pdf">${m.pdfs.map(p => `<a href="${esc(rel(p.href))}" download>${esc(t.pdf[p.lang])} — PDF, ${mb(p.size)} ${esc(t.size)}</a>`).join('')}</div>`);
  }
  if (m.groups.length) {
    parts.push(`<h2>${esc(t.h_video)}</h2>`);
    // Sahifa tilidagi videolar birinchi (en — uz, ru tartibida)
    const groups = [...m.groups].sort((a, b) => (b.lang === lang) - (a.lang === lang));
    for (const g of groups) {
      parts.push(`<h3 class="q-lang" lang="${esc(g.lang)}">${esc(t.vlang[g.lang])}</h3><div class="q-grid">`);
      for (const it of g.items) {
        const src = rel(it.mp4.replace(SRC_DIR + '/', OUT_DIR + '/'));
        const track = it.vtt ? `<track kind="subtitles" srclang="${esc(g.lang)}" label="${esc(t.vlang[g.lang])}" src="${esc(rel(it.vtt.replace(SRC_DIR + '/', OUT_DIR + '/')))}">` : '';
        parts.push(`<div class="q-card" lang="${esc(g.lang)}"><video controls preload="metadata" playsinline src="${esc(src)}">${track}${esc(t.no_video)}</video>` +
          `<h3>${esc(it.title)}</h3><p>${esc(it.sub)}</p><a class="q-dl" href="${esc(src)}" download>${esc(t.dl)} — MP4, ${mb(it.size)} ${esc(t.size)}</a></div>`);
      }
      parts.push('</div>');
    }
  }
  return { html: parts.join('\n'), empty: !m.pdfs.length && !m.groups.length };
}

module.exports = { LANGS, OUT_DIR, ALLOWED, QOLLANMA_CSP, STYLE, T, collect, mediaFiles, bodyHtml };
