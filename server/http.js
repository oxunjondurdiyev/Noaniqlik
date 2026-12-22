/* ═══════════════════════════════════════════════════════════════
   SERVER/HTTP.JS — API (versiya v1), faqat oq ro'yxatdagi yo'llar. nginx `/api/` ni shu yerga yo'naltiradi.
     GET  /api/v1/health            → { ok: true, schema }
     GET  /api/v1/stats/site        → { visitors, views }
     POST /api/v1/stats/site/hit    ← { visitor: boolean }  → { visitors, views }
   Qolgan hammasi — 404 / 405. Tana ≤ 256 bayt, faqat application/json. Javobda faqat ikkita son.
   Tezlik chegarasi — faqat xotirada (IP saqlanmaydi, jurnalga yozilmaydi).
═══════════════════════════════════════════════════════════════ */
import { getStats, hit, SCHEMA_VERSION } from './db.js';

export const MAX_BODY = 256;
export const RATE = Object.freeze({ windowMs: 60_000, max: 20 });   // bir manzildan daqiqasiga 20 ta yozish

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size <= MAX_BODY) chunks.push(c);           // ortig'i o'qib tashlanadi (ulanish uzilmaydi — mijoz 413 ni oladi)
    });
    req.on('end', () => (size > MAX_BODY
      ? reject(Object.assign(new Error('too_large'), { status: 413 }))
      : resolve(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}

/** Sof tekshiruv: { visitor: boolean } dan boshqa kalit yoki tur — null. */
export function parseHit(text) {
  let v;
  try { v = JSON.parse(text); } catch (_) { return null; }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const keys = Object.keys(v);
  if (keys.length !== 1 || keys[0] !== 'visitor' || typeof v.visitor !== 'boolean') return null;
  return { visitor: v.visitor };
}

export function createLimiter({ windowMs, max } = RATE, now = () => Date.now()) {
  const m = new Map();
  return key => {
    const t = now();
    const e = m.get(key);
    if (!e || t - e.start >= windowMs) {
      if (m.size > 10_000) m.clear();                  // xotira cheklangan
      m.set(key, { start: t, n: 1 });
      return true;
    }
    e.n += 1;
    return e.n <= max;
  };
}

export function createHandler(db, opts = {}) {
  const allow = opts.limiter || createLimiter();
  return async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const p = url.pathname;
      if (p === '/api/v1/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'method' });
        return send(res, 200, { ok: true, schema: SCHEMA_VERSION });
      }
      if (p === '/api/v1/stats/site') {
        if (req.method !== 'GET') return send(res, 405, { error: 'method' });
        return send(res, 200, getStats(db));
      }
      if (p === '/api/v1/stats/site/hit') {
        if (req.method !== 'POST') return send(res, 405, { error: 'method' });
        if (!/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) return send(res, 415, { error: 'type' });
        const key = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '');
        if (!allow(key)) return send(res, 429, { error: 'rate' });
        const body = parseHit(await readBody(req));
        if (!body) return send(res, 400, { error: 'body' });
        return send(res, 200, hit(db, body.visitor));
      }
      return send(res, 404, { error: 'not_found' });
    } catch (e) {
      return send(res, e && e.status ? e.status : 500, { error: e && e.status ? 'body' : 'internal' });
    }
  };
}
