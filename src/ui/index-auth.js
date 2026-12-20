/* ═══════════════════════════════════════════════════════════════
   INDEX-AUTH.JS — index.html dagi kirish / ro'yxatdan o'tish UI
   (P02: inline skriptdan ko'chirildi; CSP `script-src 'self'`)
═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const T = window.UiTemplates;
  const PLANS = AuthManager.PLANS;
  const t = key => i18n.t(key);
  // Kirish rejimi (src/js/access-mode.js; egasi qarori 2026-11-24): ochiq test rejimida ro'yxatdan o'tish va to'lov
  // tugmalari ko'rsatilmaydi, test belgisi chiqadi. Mavjud hisob egalari "Kirish" orqali avvalgidek kiradi.
  const ACCESS = window.UCAccess.policy();
  if (!ACCESS.registration) document.querySelectorAll('[data-reg-only]').forEach(el => { el.hidden = true; });
  if (ACCESS.testNotice) document.querySelectorAll('[data-access-note], [data-access-note-chip]').forEach(el => { el.hidden = false; });   // + yuqori paneldagi "TEST" belgisi (fikr bildirish)

  function showErr(id, msg) {
    const el = $(id);
    el.textContent = msg;               // matn sifatida (HTML talqin qilinmaydi — escHtml ga teng)
    el.classList.toggle('visible', !!msg);
  }

  let _opener = null;
  function showAuthScreen() {
    _opener = document.activeElement;
    $('auth-screen').hidden = false;
    const first = document.querySelector('#auth-screen .auth-panel.active input');
    if (first) first.focus();
  }
  function hideAuthScreen() {
    $('auth-screen').hidden = true;
    if (_opener && _opener.focus) _opener.focus();
  }
  window.UCAuthScreen = Object.freeze({ show: tab => { showAuthScreen(); const b = document.querySelector('[data-auth-tab="' + (tab === 'register' && ACCESS.registration ? 'register' : 'login') + '"]'); if (b) b.click(); }, hide: hideAuthScreen });
  $('auth-btn-back').addEventListener('click', hideAuthScreen);
  $('auth-screen').addEventListener('keydown', e => { if (e.key === 'Escape') hideAuthScreen(); });

  /* ─── Sessiya → UI (Firebase Auth holatidan) ─────── */
  const navBtn = $('btn-nav-login');

  let _session = null;

  function applySession(session) {
    _session = session;
    if (session && (session.role === 'admin' || session.role === 'employee')) {
      $('topbar-user-name').textContent = session.name || session.login || '';
      $('topbar-user-role').textContent = session.role === 'admin' ? t('role_admin') : t('role_employee');
      $('topbar-user-badge').hidden = false;
      $('btn-topbar-logout').hidden = false;
      $('btn-admin-link').hidden = session.role !== 'admin';
      if (navBtn) {
        navBtn.textContent = session.role === 'admin' ? t('c_admin_panel') : t('c_calc');
        navBtn.dataset.mode = session.role;
      }
    } else {
      $('topbar-user-badge').hidden = true;
      $('btn-topbar-logout').hidden = true;
      $('btn-admin-link').hidden = true;
      if (navBtn) {
        navBtn.textContent = t('auth_tab_login');
        navBtn.dataset.mode = 'login';
        navBtn.style.display = '';
      }
    }
  }

  AuthManager.ready().then(applySession);
  AuthManager.onChange(applySession);

  // Til almashganda: dinamik matnlar (rol, tugma, to'lov paneli, hisob-faktura, login tekshiruvi) qayta chiziladi
  document.addEventListener('langchange', () => {
    applySession(_session);
    if (_pendingOrg && $('auth-panel-pending').classList.contains('active')) {
      $('pending-org-info').innerHTML = T.pendingOrgInfoHTML(_pendingOrg, PLANS);
      if ($('reg-invoice-modal').style.display === 'flex') $('reg-invoice-content').innerHTML = T.invoiceHTML(_pendingOrg, [], PLANS);
    }
    checkLoginFormat();
  });

  if (navBtn) {
    navBtn.addEventListener('click', e => {
      e.preventDefault();
      const mode = navBtn.dataset.mode;
      if (mode === 'admin') { location.href = 'admin.html'; return; }
      if (mode === 'employee') { const s = $('btn-home-start'); if (s) s.click(); return; }
      showAuthScreen();
      document.querySelector('[data-auth-tab="login"]').click();
    });
  }

  /* ─── Tab almashtirish ────────────────────────────── */
  document.querySelectorAll('.auth-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.auth-tab-btn').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
      $('auth-panel-' + btn.dataset.authTab).classList.add('active');
      $('auth-tabs-row').hidden = false;
      showErr('login-error', ''); showErr('reg-error', '');
    });
  });

  /* ─── To'lov kutilmoqda paneli ───────────────────── */
  let _pendingOrg = null;

  function showPendingPanel(org) {
    _pendingOrg = org;
    document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
    $('auth-tabs-row').hidden = true;
    $('auth-panel-pending').classList.add('active');
    $('pending-org-info').innerHTML = T.pendingOrgInfoHTML(org, PLANS);
    $('pending-btn-click').disabled = true;
    Promise.all([AuthManager.loadPlans(), AuthManager.loadPayConfig()]).then(([, cfg]) => {
      if (_pendingOrg !== org) return;
      $('pending-org-info').innerHTML = T.pendingOrgInfoHTML(org, PLANS);
      $('pending-btn-click').disabled = !cfg;
      $('pending-btn-click').title = cfg ? '' : t('adm_pay_click_off');
    });
  }

  // Click: ro'yxatdan o'tishda tanlangan tarif, 1 oy. Tasdiqlangach tashkilot avtomatik faollashadi (boshqaruv paneli).
  $('pending-btn-click').addEventListener('click', () => {
    if (!_pendingOrg) return;
    const url = AuthManager.getClickUrl(_pendingOrg.id, PLANS[_pendingOrg.plan] ? _pendingOrg.plan : 'basic', 1);
    if (url) window.open(url, '_blank', 'noopener');
  });
  $('pending-btn-bank').addEventListener('click', () => {
    if (!_pendingOrg) return;
    $('reg-invoice-content').innerHTML = T.invoiceHTML(_pendingOrg, [], PLANS);
    $('reg-invoice-modal').style.display = 'flex';
  });

  /* ─── Hisob-faktura oynasi (inline onclick o'rniga) ── */
  const invModal = $('reg-invoice-modal');
  invModal.addEventListener('click', e => { if (e.target === invModal) invModal.style.display = 'none'; });
  $('reg-invoice-print').addEventListener('click', () => window.print());
  $('reg-invoice-close').addEventListener('click', () => { invModal.style.display = 'none'; });

  $('pending-to-login').addEventListener('click', () => {
    document.querySelector('[data-auth-tab="login"]').click();
  });
  $('link-to-register').addEventListener('click', e => {
    e.preventDefault(); if (ACCESS.registration) document.querySelector('[data-auth-tab="register"]').click();
  });
  $('link-to-login').addEventListener('click', e => {
    e.preventDefault(); document.querySelector('[data-auth-tab="login"]').click();
  });

  /* ─── Login tavsiyasi (lokal; bazaga anonim so'rov yo'q) ── */
  // Login bandligi ro'yxatdan o'tish paytida Firebase Auth tomonidan
  // tekshiriladi ("Bu login band").
  function updateLoginSuggestion() {
    const firstName = $('reg-firstname').value.trim();
    const lastName  = $('reg-lastname').value.trim();
    if (!firstName && !lastName) return;
    $('reg-login').value = AuthManager.suggestLogin(firstName, lastName);
    checkLoginFormat();
  }

  function checkLoginFormat() {
    const login = window.AuthCore.normalizeLogin($('reg-login').value);
    const msg   = $('login-check-msg');
    if (!login) { msg.textContent = ''; return; }
    const ok = window.AuthCore.isValidLogin(login);
    msg.textContent = ok ? t('auth_login_ok') : t('auth_login_bad');
    msg.dataset.state = ok ? 'ok' : 'bad';
  }

  $('reg-firstname').addEventListener('input', updateLoginSuggestion);
  $('reg-lastname').addEventListener('input', updateLoginSuggestion);
  $('reg-login').addEventListener('input', checkLoginFormat);
  $('btn-suggest-login').addEventListener('click', e => {
    e.preventDefault(); updateLoginSuggestion();
  });

  /* ─── KIRISH ──────────────────────────────────────── */
  async function doLogin() {
    showErr('login-error', '');
    const user = $('login-user').value.trim();
    const pwd  = $('login-pwd').value;
    if (!user || !pwd) { showErr('login-error', t('auth_err_enter_both')); return; }
    const btn = $('btn-do-login');
    btn.disabled = true; btn.textContent = t('auth_signing_in');
    try {
      await AuthManager.login(user, pwd);
      $('login-pwd').value = '';
      hideAuthScreen();
      if (window.App) window.App.showScreen('dash');      // kirgandan keyin — Bosh sahifa
    } catch (e) {
      showErr('login-error', e.message);
      $('login-user').focus();
    } finally {
      btn.disabled = false; btn.textContent = t('auth_signin_btn');
    }
  }

  // <form> — Enter bilan yuborish brauzerning o'zida; sahifa qayta yuklanmaydi
  $('auth-panel-login').addEventListener('submit', e => { e.preventDefault(); doLogin(); });

  /* ─── RO'YXATDAN O'TISH ───────────────────────────── */
  $('auth-panel-register').addEventListener('submit', async e => {
    e.preventDefault();
    if (!ACCESS.registration) return;          // test rejimi: ro'yxatdan o'tish o'chiq
    showErr('reg-error', '');
    const inn        = $('reg-inn').value.trim();
    const phone      = $('reg-phone').value.trim();
    const firstName  = $('reg-firstname').value.trim();
    const lastName   = $('reg-lastname').value.trim();
    const login      = $('reg-login').value.trim().toLowerCase();
    const pwd        = $('reg-pwd').value;
    const pwd2       = $('reg-pwd2').value;
    const empCount   = $('reg-empcount').value;
    // P20 (SEC-02): rozilik majburiy — belgisiz yuborilmaydi (tugma ham faol emas)
    if (!$('reg-consent').checked) { showErr('reg-error', t('auth_err_consent')); return; }

    if (!inn || !phone || !firstName || !lastName || !login || !pwd) {
      showErr('reg-error', t('auth_err_fill_all')); return;
    }
    if (pwd !== pwd2) {
      showErr('reg-error', t('auth_err_pwd_mismatch')); return;
    }

    const btn = $('btn-do-register');
    btn.disabled = true; btn.textContent = t('auth_saving');
    try {
      const registeredOrg = await AuthManager.register({
        inn, phone, firstName, lastName,
        login, password: pwd, employeeCount: empCount,
        consentVersion: window.AuthCore.CONSENT_VERSION,
      });
      $('reg-consent').checked = false;
      ['reg-inn', 'reg-phone', 'reg-firstname', 'reg-lastname', 'reg-login', 'reg-pwd', 'reg-pwd2', 'reg-empcount'].forEach(fid => {
        const el = $(fid);
        if (el) el.value = '';
      });
      showPendingPanel(registeredOrg);
    } catch (e) {
      showErr('reg-error', e.message);
    } finally {
      btn.textContent = t('auth_register_btn');
      syncConsent();
    }
  });
  /* P20 (SEC-02): "Ro'yxatdan o'tish" tugmasi faqat rozilik belgilanganda faol */
  function syncConsent() { $('btn-do-register').disabled = !$('reg-consent').checked; }
  $('reg-consent').addEventListener('change', syncConsent);
  syncConsent();

  /* ─── CHIQISH ─────────────────────────────────────── */
  $('btn-topbar-logout').addEventListener('click', async () => {
    await AuthManager.logout();
    hideAuthScreen();
  });

  /* ─── PAROL KO'RISH TUGMASI (foydalanuvchi o'zi yozgan parol) ── */
  const EYE_ON  = '<svg class="eye-on"  width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg class="eye-off" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  document.querySelectorAll('.pwd-eye').forEach(btn => {
    btn.innerHTML = EYE_ON + EYE_OFF;   // statik ikonka, foydalanuvchi ma'lumoti emas
    btn.addEventListener('click', () => {
      const inp = $(btn.dataset.target);
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.classList.toggle('visible', show);
      btn.setAttribute('aria-pressed', String(show));
      const lab = t(show ? 'auth_hide_pwd' : 'auth_show_pwd');
      btn.setAttribute('aria-label', lab); btn.title = lab;
      inp.focus();
    });
  });

})();
