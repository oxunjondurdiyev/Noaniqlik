/* ═══════════════════════════════════════════════════════════════
   SERVER/HTTP.JS — API (versiya v1), faqat oq ro'yxatdagi yo'llar. nginx `/api/` ni shu yerga yo'naltiradi.
   ─────────────────────────────────────────────────────────────
   Ochiq:
     GET  /api/v1/health                     → { ok, schema }
     GET  /api/v1/stats/site                 → { visitors, views }
     POST /api/v1/stats/site/hit             ← { visitor }
     GET  /api/v1/config/plans               → { plans: {…} | null }
   Kirish (2-bosqich; sessiya — `uc_sid` cookie: HttpOnly, Secure, SameSite=Strict, Path=/api/, 8 soat):
     POST /api/v1/auth/login                 ← { login, password, page?: 'superadmin' }
     POST /api/v1/auth/logout · GET /api/v1/auth/me · POST /api/v1/auth/register · POST /api/v1/auth/password
   Tashkilot (admin; GET — xodim ham):
     GET  /api/v1/orgs/:id · POST /api/v1/orgs/:id/requested-plan
     GET|POST /api/v1/orgs/:id/employees
     POST /api/v1/orgs/:id/employees/:eid/reset-password · POST …/:eid/active · DELETE …/:eid
   Super-admin:  GET /api/v1/admin/orgs · POST /api/v1/admin/orgs/:id/action  ← { action, plan? }
   Boshqaruv paneli (Click; `Authorization: Bearer <PANEL_TOKEN>`; token sozlanmagan bo'lsa — 404):
     GET /api/v1/panel/orgs · GET /api/v1/panel/orgs/:id (rekvizitlar bilan) · PATCH …/:id (to'lov / tarif, tashkilot nomi)
     POST /api/v1/panel/orgs/:id/action  ← { action, plan? } · POST /api/v1/panel/orgs/:id/reset-password
     GET /api/v1/panel/orgs/:id/employees · PUT /api/v1/panel/plans
     GET /api/v1/panel/accounts?state=&q=&page=&size= · POST /api/v1/panel/accounts/:id/{block,restore} ← {}
     POST /api/v1/panel/accounts/:id/delete ← { confirm: id }  (darhol, qaytarib bo'lmaydi; server/panel-accounts.js)
   Himoya: o'zgartiruvchi so'rov — faqat application/json (boshqa sayt preflight'siz yubora olmaydi), Origin bo'lsa —
   shu xost; tanada faqat ma'lum kalitlar; tezlik chegarasi xotirada (IP saqlanmaydi, jurnalga yozilmaydi).
═══════════════════════════════════════════════════════════════ */
import { createHash, timingSafeEqual } from 'node:crypto';
import { getStats, hit, SCHEMA_VERSION } from './db.js';
import * as A from './accounts.js';
import * as P from './panel-accounts.js';

export const MAX_BODY = 256;          // tashrif hisoblagichi
export const MAX_BODY_AUTH = 2048;    // kirish / tashkilot / panel
export const RATE = Object.freeze({ windowMs: 60_000, max: 20 });            // hisoblagich: daqiqasiga 20
export const RATE_AUTH = Object.freeze({ windowMs: 60_000, max: 10 });       // login / ro'yxatdan o'tish: daqiqasiga 10
export const RATE_LOGIN_FAIL = Object.freeze({ windowMs: 15 * 60_000, max: 10 });   // bitta login: 15 daqiqada 10 xato
export const RATE_WRITE = Object.freeze({ windowMs: 60_000, max: 60 });      // boshqa o'zgartirishlar
export const COOKIE = 'uc_sid';
export const CONSENT_VERSION = '2026-12-22';   // src/js/auth-core.js::CONSENT_VERSION bilan bir xil (test)

function send(res, status, obj, headers = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size <= max) chunks.push(c);           // ortig'i o'qib tashlanadi (ulanish uzilmaydi — mijoz 413 ni oladi)
    });
    req.on('end', () => (size > max
      ? reject(Object.assign(new Error('too_large'), { status: 413, code: 'too_large' }))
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

/** JSON obyekt, faqat `allowed` kalitlar bilan; aks holda 400. */
export function parseJson(text, allowed) {
  let v;
  try { v = text ? JSON.parse(text) : {}; } catch (_) { throw new A.ApiError(400, 'body'); }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new A.ApiError(400, 'body');
  if (Object.keys(v).some(k => !allowed.includes(k))) throw new A.ApiError(400, 'body');
  return v;
}

export function createLimiter({ windowMs, max } = RATE, now = () => Date.now()) {
  const m = new Map();
  const fn = key => {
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
  fn.peek = key => { const e = m.get(key); return !e || now() - e.start >= windowMs || e.n < max; };
  fn.reset = key => m.delete(key);
  return fn;
}

export function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

const sessionCookie = (token, maxAgeS) =>
  `${COOKIE}=${token}; Path=/api/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeS}`;

const sha = s => createHash('sha256').update(String(s)).digest();

/**
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {{ limiter?, authLimiter?, loginFailLimiter?, writeLimiter?, now?: () => number, panelToken?: string|null }} opts
 */
export function createHandler(db, opts = {}) {
  const allow = opts.limiter || createLimiter();
  const allowAuth = opts.authLimiter || createLimiter(RATE_AUTH);
  const loginFail = opts.loginFailLimiter || createLimiter(RATE_LOGIN_FAIL);
  const allowWrite = opts.writeLimiter || createLimiter(RATE_WRITE);
  const now = opts.now || (() => Date.now());
  const panelHash = opts.panelToken ? sha(opts.panelToken) : null;

  return async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const p = url.pathname;
      const m = req.method;
      const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '');
      const seg = p.split('/').slice(3);           // ['', 'api', 'v1', ...]
      if (p.split('/').slice(0, 3).join('/') !== '/api/v1') return send(res, 404, { error: 'not_found' });

      const only = (...ms) => { if (!ms.includes(m)) throw new A.ApiError(405, 'method'); };
      const writing = !['GET', 'HEAD'].includes(m);
      if (writing) {
        // DELETE — tanasiz (boshqa saytdan preflight'siz yuborib bo'lmaydigan usul); qolganlari — faqat JSON.
        if (m !== 'DELETE' && !/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) return send(res, 415, { error: 'type' });
        const origin = req.headers.origin;
        if (origin) {
          let host = '';
          try { host = new URL(origin).host; } catch (_) { /* yaroqsiz */ }
          if (host !== String(req.headers.host || '')) return send(res, 403, { error: 'origin' });
        }
      }
      const body = async allowed => parseJson(await readBody(req, MAX_BODY_AUTH), allowed);
      const cookies = parseCookies(req.headers.cookie);
      const current = () => A.userForToken(db, cookies[COOKIE], now());
      const needUser = () => { const c = current(); if (!c) throw new A.ApiError(401, 'no_session'); return c; };
      const writeGate = () => { if (writing && !allowWrite(ip)) throw new A.ApiError(429, 'too_many'); };

      /* ─── 1-qadam: holat va hisoblagich ─── */
      if (p === '/api/v1/health') { only('GET'); return send(res, 200, { ok: true, schema: SCHEMA_VERSION }); }
      if (p === '/api/v1/stats/site') { only('GET'); return send(res, 200, getStats(db)); }
      if (p === '/api/v1/stats/site/hit') {
        only('POST');
        if (!allow(ip)) return send(res, 429, { error: 'rate' });
        const b = parseHit(await readBody(req, MAX_BODY));
        if (!b) return send(res, 400, { error: 'body' });
        return send(res, 200, hit(db, b.visitor));
      }
      if (p === '/api/v1/config/plans') { only('GET'); return send(res, 200, { plans: A.getPlansDoc(db) }); }

      /* ─── Kirish ─── */
      if (seg[0] === 'auth' && seg.length === 2) {
        const what = seg[1];
        if (what === 'me') {
          only('GET');
          const c = current();
          return send(res, 200, { session: c ? c.info : null });
        }
        if (what === 'logout') {
          only('POST');
          A.destroySession(db, cookies[COOKIE]);
          return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
        }
        if (what === 'login') {
          only('POST');
          if (!allowAuth(ip)) return send(res, 429, { error: 'too_many' });
          const b = await body(['login', 'password', 'page']);
          const key = 'L:' + A.normalizeLogin(b.login);
          if (!loginFail.peek(key)) return send(res, 429, { error: 'too_many' });
          try {
            const r = await A.login(db, b, b.page === 'superadmin' ? 'superadmin' : 'user', now());
            loginFail.reset(key);
            return send(res, 200, { session: r.session },
              { 'Set-Cookie': sessionCookie(r.token, A.SESSION_MAX_AGE_MS / 1000) });
          } catch (e) {
            if (e.code === 'bad_credentials') loginFail(key);
            throw e;
          }
        }
        if (what === 'register') {
          only('POST');
          if (!allowAuth(ip)) return send(res, 429, { error: 'too_many' });
          const b = await body(['inn', 'phone', 'firstName', 'lastName', 'login', 'password', 'employeeCount', 'consentVersion']);
          return send(res, 200, { org: await A.register(db, b, CONSENT_VERSION, now()) });
        }
        if (what === 'password') {
          only('POST');
          if (!allowAuth(ip)) return send(res, 429, { error: 'too_many' });
          const c = needUser();
          const r = await A.changePassword(db, c.user, await body(['oldPassword', 'newPassword']));
          return send(res, 200, r, { 'Set-Cookie': sessionCookie('', 0) });
        }
        return send(res, 404, { error: 'not_found' });
      }

      /* ─── Tashkilot ─── */
      if (seg[0] === 'orgs' && seg[1]) {
        const orgId = decodeURIComponent(seg[1]);
        const c = needUser();
        writeGate();
        if (seg.length === 2) { only('GET'); return send(res, 200, { org: A.getOrg(db, c.info, orgId) }); }
        if (seg.length === 3 && seg[2] === 'requested-plan') {
          only('POST');
          const b = await body(['plan']);
          return send(res, 200, { org: A.requestPlan(db, c.info, orgId, b.plan) });
        }
        if (seg[2] === 'employees') {
          if (seg.length === 3) {
            only('GET', 'POST');
            if (m === 'GET') return send(res, 200, { employees: A.listEmployees(db, c.info, orgId) });
            const b = await body(['name', 'role', 'phone']);
            return send(res, 200, { employee: await A.addEmployee(db, c.info, orgId, b, now()) });
          }
          const empId = decodeURIComponent(seg[3] || '');
          if (seg.length === 4) { only('DELETE'); return send(res, 200, A.deleteEmployee(db, c.info, orgId, empId)); }
          if (seg.length === 5 && seg[4] === 'reset-password') {
            only('POST');
            await body([]);
            return send(res, 200, { employee: await A.resetEmployeePassword(db, c.info, orgId, empId) });
          }
          if (seg.length === 5 && seg[4] === 'active') {
            only('POST');
            const b = await body(['active']);
            if (typeof b.active !== 'boolean') throw new A.ApiError(400, 'body');
            return send(res, 200, { employee: A.setEmployeeActive(db, c.info, orgId, empId, b.active) });
          }
        }
        return send(res, 404, { error: 'not_found' });
      }

      /* ─── Super-admin ─── */
      if (seg[0] === 'admin' && seg[1] === 'orgs') {
        const c = needUser();
        writeGate();
        if (seg.length === 2) { only('GET'); return send(res, 200, { orgs: A.listOrgs(db, c.info) }); }
        if (seg.length === 4 && seg[3] === 'action') {
          only('POST');
          const b = await body(['action', 'plan']);
          return send(res, 200, { org: A.orgAction(db, c.info, decodeURIComponent(seg[2]), b.action, b.plan, now()) });
        }
        return send(res, 404, { error: 'not_found' });
      }

      /* ─── Boshqaruv paneli (service account o'rniga) ─── */
      if (seg[0] === 'panel') {
        if (!panelHash) return send(res, 404, { error: 'not_found' });
        const auth = String(req.headers.authorization || '');
        const tok = auth.startsWith('Bearer ') ? auth.slice(7) : '';
        if (!tok || !timingSafeEqual(sha(tok), panelHash)) {
          if (!allowAuth(ip)) return send(res, 429, { error: 'too_many' });
          return send(res, 401, { error: 'panel_auth' });
        }
        if (seg[1] === 'plans' && seg.length === 2) {
          only('PUT');
          const b = await body(['basic', 'standard', 'pro']);
          return send(res, 200, { plans: A.putPlans(db, b) });
        }
        if (seg[1] === 'accounts' && seg.length === 2) {
          only('GET');
          return send(res, 200, P.listAccounts(db, url.searchParams, now()));
        }
        if (seg[1] === 'accounts' && seg.length === 4 && ['block', 'restore', 'delete'].includes(seg[3])) {
          only('POST');
          const actor = req.headers['x-panel-actor'];
          if (seg[3] === 'delete') {
            const b = await body(['confirm']);
            return send(res, 200, P.deleteAccount(db, seg[2], b.confirm, actor, now()));
          }
          await body([]);
          return send(res, 200, (seg[3] === 'block' ? P.blockAccount : P.restoreAccount)(db, seg[2], actor, now()));
        }
        if (seg[1] === 'orgs' && seg.length === 2) {
          only('GET');
          return send(res, 200, { orgs: A.panelOrgs(db) });
        }
        if (seg[1] === 'orgs' && seg.length === 4 && seg[3] === 'employees') {
          only('GET');
          return send(res, 200, { employees: A.panelEmployees(db, decodeURIComponent(seg[2])) });
        }
        if (seg[1] === 'orgs' && seg.length === 4 && seg[3] === 'action') {
          only('POST');
          const b = await body(['action', 'plan']);
          return send(res, 200, { org: A.panelOrgAction(db, decodeURIComponent(seg[2]), b.action, b.plan, now()) });
        }
        if (seg[1] === 'orgs' && seg.length === 4 && seg[3] === 'reset-password') {
          only('POST');
          await body([]);
          const account = await A.panelResetPassword(db, decodeURIComponent(seg[2]));
          loginFail.reset('L:' + A.normalizeLogin(account.login));          // eski parol bilan ko'p xato qilgan admin yangi parol bilan darhol kira olsin
          return send(res, 200, account);
        }
        if (seg[1] === 'orgs' && seg.length === 3) {
          only('GET', 'PATCH');
          const orgId = decodeURIComponent(seg[2]);
          if (m === 'GET') return send(res, 200, { org: A.panelOrg(db, orgId) });
          const b = await body(['active', 'paymentStatus', 'plan', 'requestedPlan', 'planExpiry', 'paidAt', 'activatedAt', 'name']);
          A.patchOrg(db, orgId, b);
          return send(res, 200, { org: A.panelOrg(db, orgId) });
        }
        return send(res, 404, { error: 'not_found' });
      }

      return send(res, 404, { error: 'not_found' });
    } catch (e) {
      if (e instanceof A.ApiError || (e && e.status === 413)) {
        return send(res, e.status, { error: e.code || 'body', ...(e.extra && e.extra.message ? e.extra : e.extra ? { detail: e.extra } : {}) });
      }
      console.error('[api]', e && e.message);
      return send(res, 500, { error: 'internal' });
    }
  };
}
