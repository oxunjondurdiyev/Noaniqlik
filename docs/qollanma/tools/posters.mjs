// docs/qollanma/tools/posters.mjs — video muqovasi (<id>.jpg) va davomiyligi (lessons.json → "dur") ni yaratadi.
// Ishga tushirish: node docs/qollanma/tools/posters.mjs   (ffmpeg / ffprobe kerak; saytni yig'ishda kerak emas)
// Kadr: davomiylikning ~40 % ga eng yaqin subtitr bandining o'rtasi (o'tish / qorayish kadri emas).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const listPath = path.join(dir, 'lessons.json');
const list = JSON.parse(fs.readFileSync(listPath, 'utf8'));
const sec = t => t.split(':').reduce((a, x) => a * 60 + Number(x), 0);
for (const ls of list.lessons) {
  ls.dur = ls.dur || {};
  for (const l of list.videoLangs) {
    const mp4 = path.join(dir, 'video', l, `${ls.id}.mp4`);
    if (!fs.existsSync(mp4)) continue;
    const d = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString());
    ls.dur[l] = Math.round(d);
    let at = d * 0.4;
    const vtt = mp4.replace(/\.mp4$/, '.vtt');
    if (fs.existsSync(vtt)) {
      const cues = [...fs.readFileSync(vtt, 'utf8').matchAll(/([\d:.]+) --> ([\d:.]+)/g)].map(m => (sec(m[1]) + sec(m[2])) / 2);
      if (cues.length) at = cues.reduce((b, c) => (Math.abs(c - d * 0.4) < Math.abs(b - d * 0.4) ? c : b));
    }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', at.toFixed(2), '-i', mp4, '-frames:v', '1', '-vf', 'scale=960:-2', '-q:v', '5', mp4.replace(/\.mp4$/, '.jpg')]);
  }
}
// Ixcham yozuv: har dars — bir blok, har til — bir qator
const j = JSON.stringify;
const body = list.lessons.map(ls => '    { ' + Object.entries(ls).map(([k, v]) => `${j(k)}: ${j(v)}`).join(',\n      ') + ' }').join(',\n');
fs.writeFileSync(listPath, `{\n  "_comment": ${j(list._comment)},\n  "videoLangs": ${j(list.videoLangs)},\n  "lessons": [\n${body}\n  ]\n}\n`);
console.log('ok');
