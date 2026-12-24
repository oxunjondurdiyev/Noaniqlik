/* ═══════════════════════════════════════════════════════════════
   AUTH-API.JS — AuthManager'ning o'z server (server/http.js) varianti (Firebase → o'z server, 2-bosqich).
   ─────────────────────────────────────────────────────────────
   Faqat window.UCBackend === 'api' bo'lganda auth.js uni ishlatadi. Ochiq interfeys auth.js (Firebase) bilan AYNAN bir xil
   (test) — sahifalar (index-auth.js, admin-page.js, superadmin-page.js) qaysi orqa tomon ekanini bilmaydi.
   • Sessiya — `uc_sid` cookie (HttpOnly — JS uni o'qiy olmaydi); holat GET /api/v1/auth/me dan.
   • Parol faqat so'rov tanasida (HTTPS), hech qayerga saqlanmaydi.
   • Xatolar — server kodi → mavjud i18n kaliti (auth_err_*).
═══════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const BASE = '/api/v1';
  // Server xato kodi → i18n kaliti (src/js/i18n-admin.js). Ro'yxatda yo'q kod — auth_err_unknown.
  const ERR_KEYS = {
    enter_both: 'auth_err_enter_both', bad_credentials: 'auth_err_bad_credentials', use_sa_page: 'auth_err_use_sa_page',
    not_superadmin: 'auth_err_not_superadmin', account_gone: 'auth_err_account_gone', org_inactive: 'auth_err_org_inactive',
    emp_inactive: 'auth_err_emp_inactive', account_blocked: 'auth_err_account_blocked', fill_all: 'auth_err_fill_all', inn: 'auth_err_inn', login_format: 'auth_err_login_format',
    login_taken: 'auth_err_login_taken', pwd_short: 'auth_err_pwd_short', consent: 'auth_err_consent', bad_field: 'auth_err_bad_field',
    admin_only: 'auth_err_admin_only', org_not_found: 'auth_err_org_not_found', org_not_active: 'auth_err_org_not_active',
    plan_limit: 'auth_err_plan_limit', no_free_login: 'auth_err_no_free_login', emp_not_found: 'auth_err_emp_not_found',
    unknown_plan: 'auth_err_unknown_plan', too_many: 'auth_err_too_many', permission: 'auth_err_permission',
    no_session: 'auth_err_permission', network: 'auth_err_network',
  };

  function create({ Core, fetchFn, t, planName, location }) {
    const PLANS = Core.PLANS;
    let _session = null;
    let _readyResolve;
    const _ready = new Promise(r => { _readyResolve = r; });
    const _listeners = [];

    function errorFor(code, detail) {
      const key = ERR_KEYS[code] || 'auth_err_unknown';
      if (code === 'plan_limit' && detail) return new Error(t(key, { plan: planName(detail.plan), n: detail.n }));
      const e = new Error(t(key));
      e.code = code;
      return e;
    }

    async function call(method, path, body) {
      let r;
      try {
        r = await fetchFn(BASE + path, {
          method, credentials: 'same-origin', cache: 'no-store',
          headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch (_) {
        throw errorFor('network');
      }
      let j = null;
      try { j = await r.json(); } catch (_) { /* bo'sh / JSON emas */ }
      if (!r.ok) throw errorFor(j && j.error, j && j.detail);
      return j || {};
    }

    function publish(s) {
      _session = s;
      _listeners.forEach(cb => { try { cb(s); } catch (e) { console.error(e); } });
    }

    call('GET', '/auth/me').then(j => publish(j.session || null), () => publish(null)).finally(() => _readyResolve(_session));

    const getSession = () => _session;
    const ready = () => _ready;
    const onChange = cb => { _listeners.push(cb); return () => { const i = _listeners.indexOf(cb); if (i >= 0) _listeners.splice(i, 1); }; };

    async function logout() {
      try { await call('POST', '/auth/logout', {}); } catch (_) { /* sessiya baribir yopiladi */ } finally { publish(null); }
    }

    async function doLogin(loginStr, password, page) {
      if (!loginStr || !password) throw new Error(t('auth_err_enter_both'));
      const body = { login: String(loginStr).trim(), password };
      if (page) body.page = page;
      const j = await call('POST', '/auth/login', body);
      publish(j.session);
      return { role: j.session.role };
    }
    const login = (l, p) => doLogin(l, p);
    const loginSuperadmin = (l, p) => doLogin(l, p, 'superadmin');

    async function register(data) {
      const pick = ['inn', 'phone', 'firstName', 'lastName', 'login', 'password', 'employeeCount', 'consentVersion'];
      const body = {};
      for (const k of pick) if (data[k] !== undefined) body[k] = typeof data[k] === 'string' || k === 'employeeCount' ? data[k] : String(data[k]);
      if (body.employeeCount !== undefined) body.employeeCount = Math.max(1, parseInt(body.employeeCount, 10) || 1);
      if (body.consentVersion !== Core.CONSENT_VERSION) throw new Error(t('auth_err_consent'));
      const j = await call('POST', '/auth/register', body);
      publish(null);
      return j.org;
    }

    const enc = encodeURIComponent;
    const getOrg = async orgId => (await call('GET', `/orgs/${enc(orgId)}`)).org;
    const getOrgEmployees = async orgId => (await call('GET', `/orgs/${enc(orgId)}/employees`)).employees;
    const addEmployee = async (orgId, { name, role, phone }) =>
      (await call('POST', `/orgs/${enc(orgId)}/employees`, { name, role: role || '', phone: phone || '' })).employee;
    const resetEmployeePassword = async (orgId, empId) =>
      (await call('POST', `/orgs/${enc(orgId)}/employees/${enc(empId)}/reset-password`, {})).employee;
    const deactivateEmployee = async (orgId, empId) => { await call('POST', `/orgs/${enc(orgId)}/employees/${enc(empId)}/active`, { active: false }); };
    const deleteEmployee = async (orgId, empId) => { await call('DELETE', `/orgs/${enc(orgId)}/employees/${enc(empId)}`); };
    async function requestPlan(orgId, plan) {
      if (!PLANS[plan]) throw new Error(t('auth_err_unknown_plan'));
      await call('POST', `/orgs/${enc(orgId)}/requested-plan`, { plan });
    }

    /* ─── Super-admin: real vaqt o'rniga — davriy so'rov (30 s) ─── */
    const POLL_MS = 30000;
    function watchOrgs(cb, onError) {
      let stopped = false;
      const tick = () => call('GET', '/admin/orgs')
        .then(j => { if (!stopped) cb(j.orgs); }, e => { if (!stopped && onError) onError(e); });
      tick();
      const id = setInterval(tick, POLL_MS);
      return () => { stopped = true; clearInterval(id); };
    }
    // O'z serverda Auth'dan qo'lda o'chiriladigan hisob yo'q (xodim o'chirilsa — hisobi ham o'chadi).
    const watchCleanup = cb => { cb([]); return () => {}; };
    const removeCleanup = async () => {};
    async function orgAction(org, action, plan) {
      return (await call('POST', `/admin/orgs/${enc(org.id)}/action`, plan ? { action, plan } : { action })).org;
    }

    async function loadPlans() {
      try {
        const j = await call('GET', '/config/plans');
        return Core.applyRemotePlans(PLANS, j.plans);
      } catch (_) {
        return false;
      }
    }
    let _payCfg;
    async function loadPayConfig() {
      if (_payCfg !== undefined) return _payCfg;
      try {
        const r = await fetchFn('pay-config.json', { cache: 'no-store' });
        _payCfg = r.ok ? Core.parsePayConfig(await r.json()) : null;
      } catch (_) {
        _payCfg = null;
      }
      return _payCfg;
    }
    const getClickUrl = (orgId, plan, months) =>
      Core.clickPayUrl(_payCfg, orgId, plan, months, new URL('admin.html', location.href).href);

    return {
      backend: 'api', hasCleanup: false,
      PLANS,
      suggestLogin: Core.suggestLogin,
      genPassword: Core.genPassword,
      getSession, ready, onChange, logout,
      clearSession: logout,
      login, loginSuperadmin, register,
      getOrg, getOrgEmployees, addEmployee, resetEmployeePassword, deactivateEmployee, deleteEmployee,
      requestPlan,
      watchOrgs, watchCleanup, removeCleanup, orgAction,
      loadPlans, loadPayConfig, getClickUrl,
      PAY_MONTHS: Core.PAY_MONTHS,
    };
  }

  const api = { create, ERR_KEYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document) root.UCAuthApi = api;
})(typeof window !== 'undefined' ? window : globalThis);
