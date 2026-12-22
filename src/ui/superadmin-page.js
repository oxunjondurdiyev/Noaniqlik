/* ═══════════════════════════════════════════════════════════════
   SUPERADMIN-PAGE.JS — superadmin.html kontrolleri (P02)
   ─────────────────────────────────────────────────────────────
   • Mijoz kodida login/parol YO'Q. Kirish — Firebase Auth,
     huquq — token'dagi custom claim `superadmin: true`
     (scripts/set-superadmin-claim.mjs). localStorage'dagi
     "uc_sa_session" bayrog'i olib tashlandi (R-S2, R-S4).
   • Panelni ochib olish yetarli emas: Firestore qoidalari
     claim'siz so'rovlarni rad etadi.
═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const T = window.UiTemplates;
  const Core = window.AuthCore;
  const PLANS = AuthManager.PLANS;
  const t = (key, vars) => (vars ? i18n.tf(key, vars) : i18n.t(key));
  const TIME_LOCALE = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' };

  /* ─── Mavzu ──────────────────────────────────────────── */
  try {
    document.documentElement.setAttribute('data-theme', localStorage.getItem('uc_theme') || 'dark');
  } catch { /* */ }
  $('sa-btn-theme').addEventListener('click', () => {
    const cur  = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('uc_theme', next); } catch { /* */ }
  });

  /* ─── Login ──────────────────────────────────────────── */
  let unsubscribers = [];

  function stopRealtime() {
    unsubscribers.forEach(fn => { try { fn(); } catch { /* */ } });
    unsubscribers = [];
  }

  function showDashboard() {
    $('sa-login-screen').style.display = 'none';
    $('sa-dashboard').style.display = 'block';
    startRealtime();
  }

  function showLogin() {
    stopRealtime();
    $('sa-login-screen').style.display = 'flex';
    $('sa-dashboard').style.display = 'none';
  }

  function showLoginErr(msg) {
    const el = $('sa-login-error');
    el.textContent = msg;
    el.classList.toggle('visible', !!msg);
  }

  async function doLogin() {
    showLoginErr('');
    const login = $('sa-login-inp').value.trim();
    const pwd   = $('sa-pwd-inp').value;
    if (!login || !pwd) { showLoginErr(t('auth_err_enter_both')); return; }
    const btn = $('sa-btn-login');
    btn.disabled = true;
    try {
      await AuthManager.loginSuperadmin(login, pwd);
      $('sa-pwd-inp').value = '';
      showDashboard();
    } catch (e) {
      showLoginErr(e.message);
    } finally {
      btn.disabled = false;
    }
  }

  $('sa-btn-login').addEventListener('click', doLogin);
  [$('sa-login-inp'), $('sa-pwd-inp')].forEach(inp =>
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); })
  );

  $('sa-btn-logout').addEventListener('click', async () => {
    stopRealtime();
    await AuthManager.logout();
    showLogin();
  });

  /* ─── Boshlang'ich holat: Auth token'idan ────────────── */
  AuthManager.ready().then(s => {
    if (s && s.role === 'superadmin') showDashboard();
    else showLogin();
  });
  AuthManager.onChange(s => {
    if (!s || s.role !== 'superadmin') showLogin();
  });

  /* ──────────────────────────────────────────────────────
     REAL-TIME DASHBOARD
  ────────────────────────────────────────────────────── */
  let allOrgs      = [];
  let activeFilter = 'all';
  let searchQuery  = '';
  let cleanupList  = null;
  let lastUpdate   = null;   // { at: Date } | { error: string }

  function renderUpdateLabel() {
    if (!lastUpdate) return;
    const el = $('update-label');
    el.removeAttribute('data-i18n');   // endi matnni shu funksiya boshqaradi (i18n.apply() bosib ketmasin)
    el.textContent = lastUpdate.error
      ? t('c_error', { msg: lastUpdate.error })
      : t('sa_updated', { time: lastUpdate.at.toLocaleTimeString(TIME_LOCALE[i18n.lang] || 'en-GB') });
  }

  function renderCleanup() {
    if (!cleanupList) return;
    $('sa-cleanup-count').textContent = String(cleanupList.length);
    $('sa-cleanup-tbody').innerHTML = T.cleanupRowsHTML(cleanupList);
  }

  // Til almashganda: jadvallar keshdagi ma'lumotdan qayta chiziladi
  document.addEventListener('langchange', () => {
    if ($('sa-dashboard').style.display !== 'block') return;
    if (lastUpdate) renderTable();
    renderCleanup();
    renderUpdateLabel();
  });

  function startRealtime() {
    stopRealtime();
    unsubscribers.push(AuthManager.watchOrgs(orgs => {
      allOrgs = orgs;
      updateStats(orgs);
      renderTable();
      lastUpdate = { at: new Date() };
      renderUpdateLabel();
    }, err => {
      lastUpdate = { error: err.code || err.message };
      renderUpdateLabel();
    }));
    $('sa-cleanup-card').hidden = !AuthManager.hasCleanup;
    unsubscribers.push(AuthManager.watchCleanup(list => {
      cleanupList = list;
      renderCleanup();
    }));
  }

  /* ─── Statistika ─────────────────────────────────────── */
  function updateStats(orgs) {
    const today = new Date().toISOString().slice(0, 10);
    $('stat-total').textContent   = orgs.length;
    $('stat-active').textContent  = orgs.filter(o => o.active === true).length;
    $('stat-pending').textContent = orgs.filter(o => o.active !== true && o.paymentStatus !== 'paid').length;
    $('stat-today').textContent   = orgs.filter(o => o.registeredAt === today).length;
  }

  /* ─── Jadval render ──────────────────────────────────── */
  function renderTable() {
    let list = allOrgs;
    if (activeFilter === 'active')   list = list.filter(o => o.active === true);
    if (activeFilter === 'inactive') list = list.filter(o => o.active === false && o.paymentStatus === 'paid');
    if (activeFilter === 'pending')  list = list.filter(o => o.active !== true  && o.paymentStatus !== 'paid');
    if (activeFilter === 'requests') list = list.filter(o => o.requestedPlan && o.requestedPlan !== o.plan);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(o =>
        Core.orgDisplayName(o).toLowerCase().includes(q) ||
        String(o.inn || '').includes(q) ||
        String(o.login || '').toLowerCase().includes(q) ||
        String(o.phone || '').includes(q)
      );
    }
    $('sa-org-tbody').innerHTML = T.superadminRowsHTML(list, PLANS);
  }

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderTable();
    });
  });

  $('sa-search').addEventListener('input', e => {
    searchQuery = e.target.value.trim();
    renderTable();
  });

  /* ──────────────────────────────────────────────────────
     AMALLAR (delegatsiya; inline onclick yo'q)
  ────────────────────────────────────────────────────── */
  // O'zgaradigan maydonlar — AuthCore.orgActionFields (o'z serverda ham aynan shu qoida: server/accounts.js).
  const ACTIONS = {
    'confirm-payment': 'sa_ask_confirm_payment',
    activate: 'sa_ask_activate',
    deactivate: 'sa_ask_deactivate',
    'apply-plan': 'sa_ask_apply_plan',
    extend: 'sa_ask_extend',
  };

  $('sa-org-tbody').addEventListener('click', async ev => {
    const btn = ev.target.closest('button[data-action]');
    if (!btn) return;
    const ask = ACTIONS[btn.dataset.action];
    const org = allOrgs.find(o => o.id === btn.dataset.id);
    if (!ask || !org) return;
    if (btn.dataset.action === 'apply-plan' && !PLANS[btn.dataset.plan]) return;
    if (!confirm(t(ask))) return;
    btn.disabled = true;
    try {
      const updated = await AuthManager.orgAction(org, btn.dataset.action, btn.dataset.plan);
      if (updated) {   // o'z server: javobdagi yozuv (Firestore'da — real vaqt obunasi o'zi yangilaydi)
        allOrgs = allOrgs.map(o => (o.id === updated.id ? updated : o));
        updateStats(allOrgs);
        renderTable();
      }
      flashRow(org.id);
    } catch (e) {
      showToast(t('c_error', { msg: e.code || e.message }), 'error');
    } finally {
      btn.disabled = false;
    }
  });

  $('sa-cleanup-tbody').addEventListener('click', async ev => {
    const btn = ev.target.closest('button[data-action="cleanup-done"]');
    if (!btn) return;
    if (!confirm(t('sa_ask_cleanup'))) return;
    try {
      await AuthManager.removeCleanup(btn.dataset.id);
    } catch (e) {
      showToast(t('c_error', { msg: e.code || e.message }), 'error');
    }
  });

  function flashRow(orgId) {
    const row = [...document.querySelectorAll('#sa-org-tbody tr[data-row-id]')].find(r => r.dataset.rowId === orgId);
    if (row) { row.classList.add('row-new'); setTimeout(() => row.classList.remove('row-new'), 2200); }
  }

})();
