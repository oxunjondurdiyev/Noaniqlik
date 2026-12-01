/* ═══════════════════════════════════════════════════════════════
   MPE.JS — "kalibrlanayotgan asbobning MPE si" belgisini matndan aniqlash. SOF modul (DOM, tarmoq, saqlash yo'q).
   Qoida (CLAUDE.md, metrologik qoidalar): kalibrlanayotgan asbobning MPE si / aniqlik klassi / toleransi hech qachon
   avtomatik ravishda noaniqlik manbai bo'lmaydi. Bu yerda faqat kalit so'zlar bo'yicha belgi (uz / ru / en) — qaror
   chaqiruvchida: AI shablon qoralamasi (src/ai/response.js) va deterministik manba taklifi (src/ui/sources/suggest.js)
   bitta ro'yxatdan foydalanadi (P22-7; egasi qarori R-28 (1) c, 2026-11-30). Ikkinchi himoya — linter X1.
═══════════════════════════════════════════════════════════════ */
export const MPE_RE = /\bMPE\b|maximum\s+permissible|permissible\s+error|accuracy\s+class|ruxsat\s+etilgan\s+(xato|chetlan)|yo['ʻ’`]?l\s+qo['ʻ’`]?yil(adi|gan)\w*\s+xato|aniqlik\s+(klassi|sinfi)|допускаем[а-яё]*\s+погрешн|предел[а-яё]*\s+(допускаем[а-яё]*\s+)?погрешн|класс[а-яё]*\s+точности/i;

export const looksLikeMpe = s => typeof s === 'string' && MPE_RE.test(s);

/** Manba "MPE / pasport xatosi" belgili: nomi (uch tilning istalganida) kalit so'zga tushadi yoki turi `specification`. */
export function isMpeFlagged(source) {
  if (!source) return false;
  const n = source.name;
  const names = typeof n === 'string' ? [n] : (n && typeof n === 'object' ? Object.values(n) : []);
  return source.kind === 'specification' || names.some(looksLikeMpe);
}

/** "Kalibrlanayotgan asbob yo'q" javobi (sinov / to'g'ridan-to'g'ri o'lchash). */
export const UUT_NONE = '@none';   // belgi (symbol) bo'la olmaydigan qiymat — kirish nomi bilan to'qnashmaydi

/**
 * "Kalibrlanayotgan asbob" javobini shablonga qo'llash (yangi obyekt): O'SHA kirishga bog'langan belgili manbalar
 * (MPE kalit so'zi yoki `specification`) chiqariladi. UUT_NONE / bo'sh / noma'lum belgi — hech narsa chiqarilmaydi.
 * Javob shablonga YOZILMAYDI.
 * @returns {{template:object, dropped:string[]}}  dropped — chiqarilgan manbalar `id` lari
 */
export function dropUutSources(tpl, uutInput) {
  const t = JSON.parse(JSON.stringify(tpl));
  const list = Array.isArray(t.typeBSources) ? t.typeBSources : [];
  const known = (t.inputs || []).some(i => i.symbol === uutInput);
  const dropped = known ? list.filter(s => s.input === uutInput && isMpeFlagged(s)).map(s => s.id) : [];
  t.typeBSources = list.filter(s => !dropped.includes(s.id));
  return { template: t, dropped };
}

/** Javob yaroqlimi: kirish belgilaridan biri yoki UUT_NONE. */
export const isUutAnswer = (tpl, v) => v === UUT_NONE || ((tpl && tpl.inputs) || []).some(i => i.symbol === v);
