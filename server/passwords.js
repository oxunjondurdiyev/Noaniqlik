/* ═══════════════════════════════════════════════════════════════
   SERVER/PASSWORDS.JS — parol xeshi (Firebase → o'z server, 2-bosqich).
   ─────────────────────────────────────────────────────────────
   • O'z format: `scrypt$<logN>$<r>$<p>$<salt b64>$<xesh b64>` — node:crypto scrypt (RFC 7914), 64 bayt, tuz 16 bayt.
   • Firebase'dan ko'chirilgan: `fbscrypt$<tuz b64>$<xesh b64>` — Firebase Auth'ning o'zgartirilgan scrypt'i
     (scrypt(parol, tuz ‖ salt_separator) → AES-256-CTR(signer_key), IV = 0). Loyiha sozlamalari (signer key,
     separator, rounds, mem_cost) — `fb_hash_config` jadvalida (egasi Firebase konsolidan import paytida beradi).
     Ref: github.com/firebase/scrypt (README — namunaviy vektor tests/server/auth.test.js da).
   • Firebase xeshi bilan muvaffaqiyatli kirishda parol o'z formatga qayta xeshlanadi (`needsRehash`).
   Ochiq parol hech qayerga yozilmaydi va jurnalga chiqmaydi.
═══════════════════════════════════════════════════════════════ */
import { scrypt as scryptCb, randomBytes, timingSafeEqual, createCipheriv } from 'node:crypto';

export const SCRYPT = Object.freeze({ logN: 15, r: 8, p: 1, keylen: 64, saltLen: 16 });
export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 256;
const MAXMEM = 256 * 1024 * 1024;

function scrypt(pwd, salt, keylen, { N, r, p }) {
  return new Promise((resolve, reject) =>
    scryptCb(pwd, salt, keylen, { N, r, p, maxmem: MAXMEM }, (e, k) => (e ? reject(e) : resolve(k))));
}

const b64 = s => Buffer.from(String(s), 'base64');

export async function hashPassword(pwd) {
  if (typeof pwd !== 'string' || pwd.length < MIN_PASSWORD || pwd.length > MAX_PASSWORD) throw new Error('bad_password');
  const { logN, r, p, keylen, saltLen } = SCRYPT;
  const salt = randomBytes(saltLen);
  const key = await scrypt(pwd, salt, keylen, { N: 2 ** logN, r, p });
  return ['scrypt', logN, r, p, salt.toString('base64'), key.toString('base64')].join('$');
}

/** Firebase'ning o'zgartirilgan scrypt'i. cfg: { signerKey, saltSeparator, rounds, memCost } (kalitlar base64). */
export async function firebaseScrypt(pwd, saltB64, cfg) {
  const key = await scrypt(pwd, Buffer.concat([b64(saltB64), b64(cfg.saltSeparator)]), 64,
    { N: 2 ** cfg.memCost, r: cfg.rounds, p: 1 });
  const c = createCipheriv('aes-256-ctr', key.subarray(0, 32), Buffer.alloc(16, 0));
  return Buffer.concat([c.update(b64(cfg.signerKey)), c.final()]);
}

function same(a, b) {
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

/**
 * @param {string} pwd
 * @param {string} stored — `scrypt$…` yoki `fbscrypt$…`
 * @param {object|null} fbCfg — Firebase xesh sozlamalari (fbscrypt uchun)
 */
export async function verifyPassword(pwd, stored, fbCfg) {
  if (typeof pwd !== 'string' || !pwd || pwd.length > MAX_PASSWORD || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  try {
    if (parts[0] === 'scrypt' && parts.length === 6) {
      const [, logN, r, p, salt, hash] = parts;
      const want = b64(hash);
      const got = await scrypt(pwd, b64(salt), want.length, { N: 2 ** Number(logN), r: Number(r), p: Number(p) });
      return same(got, want);
    }
    if (parts[0] === 'fbscrypt' && parts.length === 3 && fbCfg) {
      return same(await firebaseScrypt(pwd, parts[1], fbCfg), b64(parts[2]));
    }
  } catch (_) { /* buzilgan yozuv — rad */ }
  return false;
}

export function needsRehash(stored) {
  const p = String(stored || '').split('$');
  return !(p[0] === 'scrypt' && Number(p[1]) === SCRYPT.logN && Number(p[2]) === SCRYPT.r && Number(p[3]) === SCRYPT.p);
}

/** Tasodifiy parol — AuthCore.genPassword bilan bir xil alifbo (o'xshash belgilarsiz), 12 belgi. */
const PWD_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
export function genPassword(len = 12) {
  const limit = 256 - (256 % PWD_CHARS.length);
  let out = '';
  while (out.length < len) {
    for (const b of randomBytes(len * 2)) if (b < limit && out.length < len) out += PWD_CHARS[b % PWD_CHARS.length];
  }
  return out;
}
