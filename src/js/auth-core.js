/* ═══════════════════════════════════════════════════════════════
   AUTH-CORE.JS — autentifikatsiyaning sof (DOM/Firebase'siz) qismi
   ─────────────────────────────────────────────────────────────
   Login → sun'iy email, login tavsiyasi, tasodifiy parol, tariflar.
   Brauzer: window.AuthCore.  Node (testlar): module.exports.

   Sun'iy email (egasining qarori, 2026-11-13, 1-band):
     <login>@users.<loyiha-domeni>
   Bu manzil faqat Firebase Authentication ichida ishlatiladi —
   haqiqiy pochta qutisi emas, Firestore'ga yozilmaydi, shaxsiy
   ma'lumot emas. Parolni email orqali tiklash ishlamaydi (ataylab).
═══════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  /* ─── OBUNA REJALARI ──────────────────────────────── */
  // Tarif nomi — i18n (plan_basic / plan_standard / plan_pro, src/js/i18n-admin.js); har o'qilganda joriy tilda.
  // i18n yuklanmagan muhitda (Node testlari) — tarif kaliti. Bazaga faqat kalit yoziladi (`plan: 'basic'`).
  function planName(key) {
    const i = root && root.i18n;
    return i ? i.t('plan_' + key) : key;
  }
  const PLANS = {
    basic:    { get name() { return planName('basic'); },    maxUsers: 5,  priceMonthly: 99000  },
    standard: { get name() { return planName('standard'); }, maxUsers: 20, priceMonthly: 299000 },
    pro:      { get name() { return planName('pro'); },      maxUsers: -1, priceMonthly: 599000 },
  };

  /* ─── LOGIN ───────────────────────────────────────── */
  // 3–32 belgi: a-z 0-9 . _ - ; boshi va oxiri harf/raqam; ".." yo'q.
  // firestore.rules dagi validLogin() bilan bir xil.
  const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/;

  function normalizeLogin(s) {
    return String(s ?? '').trim().toLowerCase();
  }

  function isValidLogin(login) {
    return typeof login === 'string' && LOGIN_RE.test(login) && !login.includes('..');
  }

  function loginToEmail(login, domain) {
    const l = normalizeLogin(login);
    if (!isValidLogin(l)) throw new Error('INVALID_LOGIN');
    if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) throw new Error('INVALID_DOMAIN');
    return `${l}@users.${domain.toLowerCase()}`;
  }

  /* ─── TRANSLITERATSIYA / LOGIN TAVSIYASI ─────────── */
  const TR = {
    'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z',
    'и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r',
    'с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'ts','ч':'ch','ш':'sh','щ':'sh',
    'ъ':'','ы':'i','ь':'','э':'e','ю':'yu','я':'ya','ў':'o','қ':'q','ғ':'g','ҳ':'h',
    'ğ':'g','ş':'sh','ç':'ch','ı':'i','ö':'o','ü':'u',
  };

  function translit(str) {
    return String(str ?? '').toLowerCase()
      .split('')
      .map(c => TR[c] ?? (/[a-z0-9]/.test(c) ? c : ''))
      .join('');
  }

  // "Ahmad" + "Karimov" → "a.karimov"
  function suggestLogin(firstName, lastName) {
    const f = translit(String(firstName ?? '').trim());
    const l = translit(String(lastName ?? '').trim());
    let base = (f && l) ? f[0] + '.' + l : (l || f || 'user');
    base = base.slice(0, 28);
    if (base.length < 3) base = (base + 'user').slice(0, 4);
    return base;
  }

  // "a.karimov" → "a.karimov", "a.karimov2", "a.karimov3", …
  function loginCandidate(base, n) {
    const b = normalizeLogin(base).replace(/[^a-z0-9._-]/g, '').replace(/\d+$/, '') || 'user';
    return n <= 1 ? b : b.slice(0, 28) + n;
  }

  /* ─── TASODIFIY PAROL ─────────────────────────────── */
  // 12 belgi, 31 belgili alifbo (o'xshash belgilar yo'q) ≈ 59 bit.
  // Rejection sampling — modulo og'ishi (bias) yo'q.
  const PWD_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

  function genPassword(len = 12, getRandomValues) {
    const rnd = getRandomValues || (a => root.crypto.getRandomValues(a));
    const limit = 256 - (256 % PWD_CHARS.length);
    let out = '';
    while (out.length < len) {
      const buf = rnd(new Uint8Array(len * 2));
      for (const b of buf) {
        if (b < limit && out.length < len) out += PWD_CHARS[b % PWD_CHARS.length];
      }
    }
    return out;
  }

  /* ─── KO'RSATILADIGAN ISM ─────────────────────────── */
  // fullName maydoni o'chirildi (P02: firstName + lastName dan takror edi).
  function orgDisplayName(org) {
    if (!org) return '';
    const n = [org.firstName, org.lastName].filter(Boolean).join(' ').trim();
    return n || org.fullName || org.login || '';
  }

  function isoDatePlusDays(days, now) {
    const t = (now === undefined ? Date.now() : now) + days * 86400000;
    return new Date(t).toISOString().slice(0, 10);
  }

  /* ─── ROZILIK (P20, SEC-02; egasi qarori 2026-11-21) ─── */
  // Maxfiylik siyosati (privacy.html) va Foydalanish shartlari (terms.html) versiyasi — hujjat matni o'zgarsa yangilanadi.
  // Ro'yxatdan o'tishda organizations/{uid} ga faqat shu versiya va server vaqti yoziladi (consentVersion, consentAt).
  // firestore.rules: consentVersion — 'YYYY-MM-DD' ko'rinishidagi satr, consentAt == request.time.
  const CONSENT_VERSION = '2026-12-22';   // 2026-12-21: hisoblagich o'z serverda (lg_pv_local_4); 2026-12-22: hisob ma'lumotlari o'z serverda (lg_pv_where_1)

  /* ─── NARXLAR VA CLICK TO'LOVI (egasi qarori 2026-12-20) ─── */
  // Narxlar egasining boshqaruv panelida o'rnatiladi va Firestore `config/plans` hujjatida turadi
  // ({ basic: { priceMonthly, maxUsers }, standard: …, pro: … }). Hujjat yo'q yoki noto'g'ri bo'lsa — yuqoridagi PLANS.
  // Chegaralar panel tekshiruvi bilan bir xil (apps/boshqaruv/src/connectors/noaniqlik-orgs.ts::checkPlans).
  const PRICE_MIN = 1000, PRICE_MAX = 100000000, USERS_MAX = 10000;
  function validPlanRow(r) {
    return !!r && Number.isInteger(r.priceMonthly) && r.priceMonthly >= PRICE_MIN && r.priceMonthly <= PRICE_MAX
      && Number.isInteger(r.maxUsers) && (r.maxUsers === -1 || (r.maxUsers >= 1 && r.maxUsers <= USERS_MAX));
  }
  // Hujjat to'liq to'g'ri bo'lsagina qo'llanadi (qisman emas). Qaytaradi: qo'llandimi.
  function applyRemotePlans(plans, doc) {
    if (!doc || typeof doc !== 'object') return false;
    const keys = Object.keys(plans);
    if (!keys.every(k => validPlanRow(doc[k]))) return false;
    for (const k of keys) {
      plans[k].priceMonthly = doc[k].priceMonthly;
      plans[k].maxUsers = doc[k].maxUsers;
    }
    return true;
  }

  // Click: bir to'lovda necha oy. Panel (/api/click/noaniqlik) shu ro'yxatni qabul qiladi.
  const PAY_MONTHS = [1, 3, 6, 12];
  // merchant_trans_id = "<tashkilot UID>.<tarif>.<oy>" — summani panel narxdan qayta hisoblaydi.
  function clickOrderId(orgId, plan, months) {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(String(orgId || '')) || !PLANS[plan] || !PAY_MONTHS.includes(months)) return null;
    return `${orgId}.${plan}.${months}`;
  }
  // /pay-config.json (sayt serveri beradi; faqat ochiq ID lar, maxfiy kalit YO'Q).
  function parsePayConfig(j) {
    const c = j && j.click;
    const ok = v => typeof v === 'string' && /^\d{1,12}$/.test(v);
    return c && ok(c.serviceId) && ok(c.merchantId) ? { serviceId: c.serviceId, merchantId: c.merchantId } : null;
  }
  function clickPayUrl(cfg, orgId, plan, months, returnUrl) {
    const tx = clickOrderId(orgId, plan, months);
    if (!cfg || !tx) return null;
    const q = new URLSearchParams({
      service_id: cfg.serviceId, merchant_id: cfg.merchantId,
      amount: String(PLANS[plan].priceMonthly * months), transaction_param: tx,
    });
    if (returnUrl) q.set('return_url', returnUrl);
    return 'https://my.click.uz/services/pay?' + q.toString();
  }

  /* ─── SUPER-ADMIN AMALLARI → O'ZGARADIGAN MAYDONLAR ─── */
  // Firestore (superadmin-page.js) va o'z server (server/accounts.js::orgActionFields — AYNAN shu qoida, test) uchun bitta ta'rif.
  // requestedPlan: null — maydonni o'chirish. Noma'lum amal / tarif — null.
  function orgActionFields(org, action, plan, now) {
    const t = now === undefined ? Date.now() : now;
    const day = new Date(t).toISOString().slice(0, 10);
    const extended = o => isoDatePlusDays(30, o && o.planExpiry && Date.parse(o.planExpiry) > t ? Date.parse(o.planExpiry) : t);
    switch (action) {
      case 'confirm-payment': return { paymentStatus: 'paid', paidAt: day };
      case 'activate': {
        const f = { active: true, activatedAt: day };
        if (!org.planExpiry || Date.parse(org.planExpiry) <= t) f.planExpiry = extended(org);
        return f;
      }
      case 'deactivate': return { active: false };
      case 'apply-plan': return PLANS[plan] ? { plan, requestedPlan: null, planExpiry: extended(null) } : null;
      case 'extend': return { planExpiry: extended(org) };
      default: return null;
    }
  }

  const api = {
    CONSENT_VERSION, orgActionFields,
    applyRemotePlans, PAY_MONTHS, clickOrderId, parsePayConfig, clickPayUrl,
    PLANS, LOGIN_RE, normalizeLogin, isValidLogin, loginToEmail,
    translit, suggestLogin, loginCandidate, genPassword, orgDisplayName, isoDatePlusDays,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document) root.AuthCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
