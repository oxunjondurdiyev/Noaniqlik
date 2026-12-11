#!/usr/bin/env node
/* DOCS/VIDEO/TOOLS/MAKE.MJS — video darslarni qayta yig'ish (ekran yozuvi + ovoz + subtitr).
   1) Ovoz: har qadam matni TTS bilan audio faylga (kesh: docs/video/.cache — bir xil matn qayta pullik yaratilmaydi).
   2) Yozuv: saytning joriy nusxasi lokal serverda (tarmoqqa chiqilmaydi), Playwright qadamlarni bajaradi va ekranni yozadi;
      har qadam kamida o'z ovozi davomida ekranda turadi.
   3) Yig'ish: ffmpeg — video + qadamlar boshiga joylangan ovoz + subtitr (.srt alohida va videoga yozilgan).
   Misol — tests/cases/excel/excel-density.json; laboratoriya mijozi ma'lumoti ishlatilmaydi.
   Hisob va natija dvigatelda: bu skript hech narsani o'zgartirmaydi, faqat ko'rsatadi.

     node docs/video/tools/make.mjs --lesson=01-kirish [--lang=uz,ru] [--tts=none|edge|elevenlabs] [--voice=…] [--audio=<papka>] [--no-burn]

   TTS:
     none        — ovozsiz (subtitr bilan); qadam davomiyligi matn uzunligidan taxmin qilinadi.
     edge        — `edge-tts` CLI (pip install edge-tts; Microsoft neyron ovozlari, bepul; internet kerak).
     elevenlabs  — ElevenLabs API (ELEVENLABS_API_KEY muhit o'zgaruvchisi; pullik — kredit sarflaydi).
     --audio     — tayyor ovoz fayllari papkasi (s01.mp3 … — qadamlar tartibida, bitta til uchun); keshga ko'chiriladi.
   Natija: docs/video/out/<til>/<dars>.mp4 va .srt (repoga qo'shilmaydi).                                     */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VIDEO = path.resolve(HERE, '..');
const REPO = path.resolve(VIDEO, '..', '..');
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright');
const { startServer } = await import(pathToFileURL(path.join(REPO, 'tests/crossbrowser/server.js')).href);

const a = Object.fromEntries(process.argv.slice(2).filter(s => s.startsWith('--')).map(s => { const [k, ...v] = s.slice(2).split('='); return [k, v.join('=') || '1']; }));
const LANGS = (a.lang || 'uz,ru').split(',');
const TTS = a.tts || 'none';
const BURN = !a['no-burn'];
const W = 1600, H = 900;            // 16 : 9; chiqish 1920 × 1080 ga kattalashtiriladi
const GAP = 0.6;                    // qadamlar orasidagi sukut, s
const CASE = JSON.parse(fs.readFileSync(path.join(REPO, 'tests/cases/excel/excel-density.json'), 'utf8'));
const VOICES = {
  edge: { uz: 'uz-UZ-SardorNeural', ru: 'ru-RU-DmitryNeural' },
  elevenlabs: { uz: 'agoC45V78njTIxYzwmSb', ru: '9TwIsobDB8LwfbmaVTlt' }, // uz — "Davronbek" (egasi tanlovi 2026-12-10), ru — "Farruh"
};
const EL_MODEL = a.model || 'eleven_v3';

if (!a.lesson) { console.error('--lesson=<id> kerak (docs/video/lessons/ dagi fayl nomi)'); process.exit(2); }
const { talaffuz } = await import(pathToFileURL(path.join(VIDEO, 'lessons', 'talaffuz.mjs')).href);
const lesson = (await import(pathToFileURL(path.join(VIDEO, 'lessons', a.lesson + '.mjs')).href)).default;
const CACHE = path.join(VIDEO, '.cache');
fs.mkdirSync(CACHE, { recursive: true });

const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr || r.error}`); return r.stdout; };
const duration = f => parseFloat(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));

/* ---------- 1. Ovoz ---------- */
async function tts(text, lang, i) {
  if (TTS === 'none') return { file: null, dur: Math.max(2.5, text.length / 15) };
  const voice = a.voice || VOICES[TTS][lang];
  const key = crypto.createHash('sha1').update([TTS, voice, TTS === 'elevenlabs' ? EL_MODEL : '', text].join('\n')).digest('hex').slice(0, 16);
  const file = path.join(CACHE, `${TTS}-${key}.mp3`);
  // --audio=<papka>: boshqa joyda (masalan ElevenLabs konnektori orqali) yaratilgan s01.mp3, s02.mp3 … keshga olinadi.
  const ext = a.audio && path.join(a.audio, `s${String(i + 1).padStart(2, '0')}.mp3`);
  if (!fs.existsSync(file) && ext && fs.existsSync(ext)) fs.copyFileSync(ext, file);
  if (!fs.existsSync(file)) {
    if (TTS === 'edge') run('edge-tts', ['--voice', voice, '--text', text, '--write-media', file]);
    else if (TTS === 'elevenlabs') {
      const k = process.env.ELEVENLABS_API_KEY;
      if (!k) throw new Error('ELEVENLABS_API_KEY berilmagan');
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
        method: 'POST', headers: { 'xi-api-key': k, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: EL_MODEL, language_code: lang }),
      });
      if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${await r.text()}`);
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    } else throw new Error('noma\'lum --tts: ' + TTS);
  }
  return { file, dur: duration(file) };
}

/* ---------- 2. Ekran yozuvi ---------- */
// Ko'rinadigan kursor va bosish halqasi (faqat video uchun; sahifa CSP si yozuv kontekstida chetlab o'tiladi — bypassCSP).
const CURSOR = () => {
  const add = () => {
    if (document.getElementById('__vc')) return;
    const c = document.createElement('div'); c.id = '__vc';
    Object.assign(c.style, { position: 'fixed', left: '-40px', top: '-40px', width: '22px', height: '22px', margin: '-11px 0 0 -11px', borderRadius: '50%',
      background: 'rgba(255, 196, 0, .45)', border: '2px solid rgba(230, 120, 0, .9)', zIndex: 2147483647, pointerEvents: 'none', transition: 'transform .12s' });
    document.documentElement.appendChild(c);
    addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => { c.style.transform = 'scale(1.8)'; }, true);
    addEventListener('mouseup', () => { c.style.transform = 'scale(1)'; }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
};

async function record(lang, plan, dir) {
  const server = await startServer(REPO);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, bypassCSP: true,
    locale: lang === 'ru' ? 'ru-RU' : 'uz-UZ', recordVideo: { dir, size: { width: W, height: H } } });
  await ctx.addInitScript(l => { try { if (!sessionStorage.getItem('vd_init') && !localStorage.getItem('vd_keep')) { localStorage.clear(); sessionStorage.setItem('vd_init', '1'); } localStorage.setItem('uc_theme', 'light'); localStorage.setItem('uc_lang', l); } catch (_) { /* */ } }, lang);
  await ctx.addInitScript(CURSOR);
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const errors = [];
  // Tayyorlash (oldingi darslar qadamlari) — alohida sahifada, yozuvga kirmaydi; holat brauzer xotirasida qoladi
  if (lesson.prep) {
    const pp = await ctx.newPage();
    pp.on('pageerror', e => errors.push('prep: ' + e.message));
    await lesson.prep(makeH(pp));
    await pp.evaluate(() => localStorage.setItem('vd_keep', '1'));
    await pp.close();
  }
  const t0 = Date.now();
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  const h = makeH(page);
  function makeH(page) {
  let mouse = { x: W / 2, y: H / 2 };
  const moveTo = async loc => {
    const el = page.locator(loc).filter({ visible: true }).first();
    if (!(await el.count())) return null;
    await el.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
    const b = await el.boundingBox();
    if (!b) return null;
    const to = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await page.mouse.move(to.x, to.y, { steps: 12 }); mouse = to;
    return el;
  };
  const h = {
    page, lang, state: CASE.modelSpec.state,
    wait: ms => page.waitForTimeout(ms),
    open: async hash => { await page.goto(server.url + '/index.html' + hash, { waitUntil: 'load' }); await page.waitForTimeout(900); await page.mouse.move(mouse.x, mouse.y); },
    hover: async sel => { await moveTo(sel); await page.waitForTimeout(300); },
    click: async sel => { const el = await moveTo(sel); await page.waitForTimeout(250); if (el) await page.mouse.down(), await page.mouse.up(); else await page.click(sel); await page.waitForTimeout(400); },
    type: async (sel, text) => { await h.click(sel); await page.locator(sel).first().fill(''); await page.keyboard.type(text, { delay: 70 }); },
    blur: () => page.evaluate(() => document.activeElement && document.activeElement.blur()),
    card: async (data) => {
      const q = new URLSearchParams({ ...data, lang });
      await page.goto(server.url + '/docs/video/tools/card.html?' + q, { waitUntil: 'load' });
      if (!h.firstCard) h.firstCard = Date.now();
      await page.waitForTimeout(300);
    },
  };
  return h;
  }
  const marks = [];
  let tEnd = 0;
  try {
    for (const s of plan) {
      const start = (Date.now() - t0) / 1000;
      if (s.card) await h.card(s.card === 'end' ? lesson.end[lang] : lesson.title[lang]);
      const actStart = Date.now();
      // Ovoz harakat bilan birga boshlanadi; harakatdan keyin ham ovoz tugaguncha kutiladi
      if (s.do) await s.do(h);
      const spent = (Date.now() - actStart) / 1000;
      const rest = s.dur + GAP - spent - (s.card ? 0.3 : 0);
      if (rest > 0) await page.waitForTimeout(rest * 1000);
      marks.push({ start: start + (s.card ? 0.4 : 0), dur: s.dur });
    }
    await page.waitForTimeout(800);
    tEnd = Date.now();
  } finally {
    await ctx.close(); // video shu yerda yoziladi
    await browser.close(); await server.close();
  }
  if (errors.length) throw new Error(lang + ': ' + errors.join('; '));
  const webm = await page.video().path();
  // Siljish: videodagi birinchi qorong'i kadr (sarlavha kartasi) vaqti − o'lchangan karta vaqti.
  // (webm sarlavhasidagi uzunlik ishonchsiz — Playwright kadrlarni faqat ekran o'zgarganda yozadi.)
  const shift = Math.max(0, darkAt(webm) - (h.firstCard - t0) / 1000);
  return { webm, marks: marks.map(m => ({ ...m, start: m.start + shift })), shift };
}

function darkAt(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-t', '30', '-i', file, '-vf', 'fps=50,crop=40:40:40:40,scale=1:1,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 });
  const i = [...r.stdout].findIndex(v => v < 60);
  if (i < 0) throw new Error('sarlavha kartasi videoda topilmadi');
  return i / 50;
}

/* ---------- 3. Subtitr va yig'ish ---------- */
const ts = t => { const ms = Math.round(t * 1000); const p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
// Uzun gapni subtitr uchun 2 bo'lakka bo'lish (≤ ~90 belgi bir ekranda)
function chunks(text, dur) {
  const parts = text.length <= 95 ? [text] : text.split(/(?<=[.!?;:])\s+/).reduce((acc, s) => {
    if (acc.length && (acc[acc.length - 1] + ' ' + s).length <= 95) acc[acc.length - 1] += ' ' + s; else acc.push(s); return acc; }, []);
  const total = parts.reduce((n, p) => n + p.length, 0);
  let t = 0;
  return parts.map(p => { const d = dur * p.length / total; const c = { off: t, dur: d, text: p }; t += d; return c; });
}

function mux(lang, plan, rec, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.join(outDir, lesson.id);
  let n = 0, srt = '';
  plan.forEach((s, i) => {
    for (const c of chunks(s.sub, rec.marks[i].dur)) {
      const st = rec.marks[i].start + c.off;
      srt += `${++n}\n${ts(st)} --> ${ts(st + c.dur)}\n${c.text}\n\n`;
    }
  });
  fs.writeFileSync(base + '.srt', srt);
  const args = ['-y', '-v', 'error', '-i', rec.webm];
  const audio = plan.map((s, i) => ({ file: s.file, start: rec.marks[i].start })).filter(x => x.file);
  audio.forEach(x => args.push('-i', x.file));
  const fontsDir = path.join(REPO, 'vendor', 'fonts', 'inter', '5.3.0');
  // Ekran 1728 × 972 (yuqorida), pastda 108 px subtitr tasmasi — subtitr sayt tugmalarini yopmaydi
  let vf = `scale=1728:972:flags=lanczos,pad=1920:1080:96:0:color=0x1e2235`;
  if (BURN) vf += `,subtitles=${base.replace(/([:\\'])/g, '\\$1')}.srt:fontsdir=${fontsDir}:force_style='FontName=Inter,FontSize=10,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=0,Shadow=0,MarginV=10'`;
  const fc = [`[0:v]${vf}[v]`];
  if (audio.length) {
    audio.forEach((x, i) => fc.push(`[${i + 1}:a]adelay=${Math.round(x.start * 1000)}:all=1[a${i}]`));
    fc.push(audio.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${audio.length}:normalize=0,loudnorm=I=-16:TP=-1.5[a]`);
  }
  args.push('-filter_complex', fc.join(';'), '-map', '[v]');
  if (audio.length) args.push('-map', '[a]', '-c:a', 'aac', '-b:a', '160k');
  args.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', base + '.mp4');
  run('ffmpeg', args);
  return base + '.mp4';
}

for (const lang of LANGS) {
  const plan = [];
  for (const [i, s] of lesson.steps.entries()) {
    const say = s.say[lang];
    const { file, dur } = await tts(talaffuz(say, lang), lang, i);
    plan.push({ ...s, say, sub: (s.sub && s.sub[lang]) || say, file, dur });
  }
  const tmp = fs.mkdtempSync(path.join(CACHE, 'rec-'));
  const rec = await record(lang, plan, tmp);
  const out = mux(lang, plan, rec, path.join(VIDEO, 'out', lang));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`${lang}: shift ${rec.shift.toFixed(2)} s; ${path.relative(REPO, out)} — ${duration(out).toFixed(1)} s (TTS: ${TTS})`);
}
