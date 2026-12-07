/* ═══════════════════════════════════════════════════════════════
   TEMPLATES.JS — admin / super-admin / ro'yxatdan o'tish sahifalari
   uchun HTML shablonlar (P02, RISKS R-S5)
   ─────────────────────────────────────────────────────────────
   • Bazadan kelgan HAR BIR qiymat escHtml() dan o'tadi.
   • Inline onclick yo'q: tugmalarda data-action / data-id atributlari,
     hodisalar sahifa skriptida addEventListener (delegatsiya) bilan.
   • Sof funksiyalar: (ma'lumot) → HTML satr. Node'da test qilinadi
     (tests/security/xss.test.js).
   • Matnlar i18n orqali (src/js/i18n-admin.js); tarjima ham escHtml() dan o'tadi.
     i18n yuklanmagan muhitda (Node testlari) kalitning o'zi chiqadi.
═══════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const esc  = (typeof module !== 'undefined' && module.exports) ? require('./escape.js').escHtml : root.escHtml;
  const Core = (typeof module !== 'undefined' && module.exports) ? require('../js/auth-core.js') : root.AuthCore;

  const COPY_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

  // i18n: brauzerda window.i18n; Node testlarida yo'q — kalit qaytadi. Natija har doim escape qilinadi.
  function tr(key, vars) {
    const i = root && root.i18n;
    if (!i) return vars ? key + ' ' + Object.values(vars).join(' ') : key;
    return vars ? i.tf(key, vars) : i.t(key);
  }
  const t = (key, vars) => esc(tr(key, vars));
  const priceK = plan => (plan.priceMonthly / 1000).toFixed(0);

  function planOf(org, plans) {
    plans = plans || Core.PLANS;
    return plans[org && org.plan] || plans.basic;
  }

  /* ─── RO'YXATDAN O'TGANDAN KEYINGI MA'LUMOT ─────────── */
  function pendingOrgInfoHTML(org, plans) {
    const plan = planOf(org, plans);
    return `
      <div class="org-kv">
        <div class="org-kv-row">
          <span class="org-kv-label">${t('c_name')}</span>
          <span class="org-kv-strong">${esc(Core.orgDisplayName(org))}</span>
        </div>
        <div class="org-kv-row">
          <span class="org-kv-label">${t('c_login')}</span>
          <span class="mono">${esc(org.login)}</span>
        </div>
        <div class="org-kv-row">
          <span class="org-kv-label">${t('c_plan')}</span>
          <span>${esc(plan.name)} — ${t('c_price_month', { n: priceK(plan) })}</span>
        </div>
        <div class="org-kv-row">
          <span class="org-kv-label">${t('auth_pay_status')}</span>
          <span class="c-warning">${t('auth_pay_pending')}</span>
        </div>
      </div>`;
  }

  /* ─── HISOB-FAKTURA ─────────────────────────────────── */
  function invoiceHTML(org, emps, plans, now) {
    const plan        = planOf(org, plans);
    const activeCount = (emps || []).filter(e => e.active).length;
    const price       = plan.priceMonthly;
    now               = now || new Date();
    const yyyymm      = now.toISOString().slice(0, 7).replace('-', '');
    const invoiceNo   = `INV-${String(org.inn || '').replace(/[^0-9]/g, '')}-${yyyymm}`;
    const today       = now.toISOString().slice(0, 10);
    const maxLbl      = plan.maxUsers === -1 ? tr('inv_unlimited') : tr('inv_count', { n: plan.maxUsers });
    const priceStr    = price.toLocaleString('uz-UZ');   // raqam formati (minglik ajratgich) — til emas

    // XAV-01: uslublar — src/css/auth.css (.inv-*); hujjat yorug' "qog'oz"da (data-theme="light"); inline uslub yo'q (CSP style-src 'self').
    return `
  <div class="inv-doc" data-theme="light" id="inv-print-area">
    <div class="inv-header">
      <div>
        <div class="inv-brand-name">UncertaintyCalc</div>
        <div class="inv-brand-sub">${t('c_brand_tagline')}</div>
      </div>
      <div class="inv-title-block">
        <div class="inv-title">${t('inv_title')}</div>
        <div class="inv-no">${t('inv_no', { no: invoiceNo })}</div>
        <div class="inv-date">${t('inv_date', { date: today })}</div>
      </div>
    </div>

    <div class="inv-parties">
      <div class="inv-party">
        <div class="inv-party-title">${t('inv_seller')}</div>
        <div class="inv-party-name">${t('inv_seller_name')}</div>
        <div class="inv-party-row">${t('inv_bank')}</div>
        <div class="inv-party-row">${t('inv_account', { n: '20208000000000000000' })}</div>
        <div class="inv-party-row">${t('inv_mfo', { n: '00912' })}</div>
        <div class="inv-party-row">${t('inv_stir', { n: '000000000' })}</div>
      </div>
      <div class="inv-party">
        <div class="inv-party-title">${t('inv_buyer')}</div>
        <div class="inv-party-name">${esc(Core.orgDisplayName(org))}</div>
        <div class="inv-party-row">${t('inv_inn', { v: org.inn ?? '' })}</div>
        <div class="inv-party-row">${t('inv_tel', { v: org.phone ?? '' })}</div>
      </div>
    </div>

    <table class="inv-table">
      <thead><tr>
        <th>#</th>
        <th>${t('inv_col_service')}</th>
        <th>${t('inv_col_unit')}</th>
        <th class="inv-num">${t('inv_col_qty')}</th>
        <th class="inv-num">${t('inv_col_price')}</th>
        <th class="inv-num">${t('inv_col_total')}</th>
      </tr></thead>
      <tbody>
        <tr>
          <td>1</td>
          <td>
            <strong>${t('inv_item', { plan: plan.name })}</strong><br>
            <span class="inv-item-sub">
              ${t('inv_active_emps', { n: activeCount })} &nbsp;·&nbsp; ${t('inv_plan_limit', { max: maxLbl })}
            </span>
          </td>
          <td>${t('inv_month')}</td>
          <td class="inv-num">1</td>
          <td class="inv-num inv-price">${esc(priceStr)}</td>
          <td class="inv-num inv-sum">${esc(priceStr)}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td colspan="5" class="inv-total-label">${t('inv_total_due')}</td>
          <td class="inv-total-value">${t('inv_amount', { n: priceStr })}</td>
        </tr>
      </tfoot>
    </table>

    <div class="inv-note">
      ${t('inv_note')}
    </div>

    <div class="inv-payment-ref">
      <span class="inv-payment-ref-label">${t('inv_purpose_lbl')}</span>
      ${t('inv_purpose', { no: invoiceNo })}
    </div>

    <div class="inv-footer">
      <span>UncertaintyCalc — ${t('c_brand_tagline')}</span>
      <span>${t('inv_created', { date: today })}</span>
    </div>
  </div>`;
  }

  /* ─── ADMIN: TASHKILOT MA'LUMOTI ────────────────────── */
  function orgInfoHTML(org) {
    return `
    <div class="org-info-item"><label>${t('adm_full_name')}</label><span>${esc(Core.orgDisplayName(org))}</span></div>
    <div class="org-info-item"><label>${t('c_login')}</label><span class="mono">${esc(org.login)}</span></div>
    <div class="org-info-item"><label>${t('c_inn')}</label><span>${esc(org.inn)}</span></div>
    <div class="org-info-item"><label>${t('c_phone')}</label><span>${esc(org.phone)}</span></div>`;
  }

  /* ─── ADMIN: XODIMLAR JADVALI ───────────────────────── */
  // Parol ustuni yo'q: parol hech qayerda saqlanmaydi va ko'rsatilmaydi.
  function employeesTableHTML(emps) {
    if (!emps || emps.length === 0) {
      return `<div class="admin-empty">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
      <p>${t('adm_emp_empty')}</p></div>`;
    }
    return `
    <table class="emp-table">
      <thead><tr>
        <th>#</th><th>${t('c_name')}</th><th>${t('c_phone')}</th><th>${t('adm_emp_role')}</th>
        <th>${t('c_login')}</th><th>${t('c_date')}</th><th>${t('c_status')}</th><th></th>
      </tr></thead>
      <tbody>
      ${emps.map((e, i) => `
        <tr>
          <td class="text-muted text-sm">${i + 1}</td>
          <td><strong>${esc(e.name)}</strong></td>
          <td class="text-muted text-sm">${esc(e.phone || '—')}</td>
          <td class="text-muted text-sm">${esc(e.role || '—')}</td>
          <td>
            <div class="cred-box">
              <span>${esc(e.login)}</span>
              <button class="copy-btn" data-action="copy" data-value="${esc(e.login)}" title="${t('c_copy')}">${COPY_ICON}</button>
            </div>
          </td>
          <td class="text-muted text-sm">${esc(e.createdAt || '—')}</td>
          <td>
            <span class="status-dot ${e.active ? 'active' : 'inactive'}"></span>
            ${e.active ? t('c_active') : t('c_inactive')}
          </td>
          <td>
            <div class="emp-actions">
              <button class="btn btn-sm btn-ghost" data-action="reset-password" data-id="${esc(e.id)}" title="${t('adm_reset_pwd_title')}">${t('adm_reset_pwd')}</button>
              <button class="btn btn-sm btn-danger" data-action="delete" data-id="${esc(e.id)}">${t('adm_delete')}</button>
            </div>
          </td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  }

  /* ─── SUPER-ADMIN: TASHKILOTLAR JADVALI ─────────────── */
  function superadminRowsHTML(list, plans) {
    plans = plans || Core.PLANS;
    if (!list || list.length === 0) {
      return `<tr><td colspan="9">
        <div class="sa-empty">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
          ${t('sa_org_none')}
        </div></td></tr>`;
    }
    const planName = k => (plans[k] && plans[k].name) || k || '—';
    return list.map((org, i) => {
      const isActive    = org.active === true;
      const isPaid      = org.paymentStatus === 'paid';
      const statusClass = isActive ? 'active' : (isPaid ? 'inactive' : 'pending');
      const statusLabel = isActive ? t('c_active') : (isPaid ? t('c_inactive') : t('c_pending'));
      const req = org.requestedPlan && org.requestedPlan !== org.plan && plans[org.requestedPlan] ? org.requestedPlan : null;
      return `
        <tr data-row-id="${esc(org.id)}">
          <td class="org-meta">${i + 1}</td>
          <td>
            <div class="org-name">${esc(Core.orgDisplayName(org))}</div>
            <div class="org-meta mono">${esc(org.login)}</div>
          </td>
          <td class="org-meta mono">${esc(org.inn)}</td>
          <td class="org-meta">${esc(org.phone)}</td>
          <td class="org-meta">
            ${esc(planName(org.plan))}
            ${org.planExpiry ? `<div class="org-meta">→ ${esc(org.planExpiry)}</div>` : ''}
            ${req ? `<div class="org-meta c-warning">${t('sa_request', { plan: planName(req) })}</div>` : ''}
          </td>
          <td>
            <span class="pay-badge ${isPaid ? 'paid' : 'pending'}">
              ${isPaid ? t('sa_paid') : t('auth_pay_pending')}
            </span>
          </td>
          <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
          <td class="org-meta">${esc(org.registeredAt || '—')}</td>
          <td>
            <div class="action-row">
              ${!isPaid ? `<button class="btn btn-xs btn-pay-confirm" data-action="confirm-payment" data-id="${esc(org.id)}">${t('sa_btn_confirm_payment')}</button>` : ''}
              ${!isActive
                ? `<button class="btn btn-xs btn-activate" data-action="activate" data-id="${esc(org.id)}">${t('sa_btn_activate')}</button>`
                : `<button class="btn btn-xs btn-deactivate" data-action="deactivate" data-id="${esc(org.id)}">${t('sa_btn_block')}</button>`}
              ${req ? `<button class="btn btn-xs btn-pay-confirm" data-action="apply-plan" data-id="${esc(org.id)}" data-plan="${esc(req)}">${t('sa_btn_apply_plan')}</button>` : ''}
              <button class="btn btn-xs btn-ghost" data-action="extend" data-id="${esc(org.id)}" title="${t('sa_btn_extend_title')}">${t('sa_btn_extend')}</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  /* ─── SUPER-ADMIN: AUTH'DAN O'CHIRILISHI KERAK HISOBLAR ── */
  function cleanupRowsHTML(list) {
    if (!list || list.length === 0) {
      return `<tr><td colspan="5" class="sa-empty">${t('sa_queue_empty')}</td></tr>`;
    }
    return list.map(c => `
      <tr>
        <td class="org-meta mono">${esc(c.id)}</td>
        <td class="org-meta mono">${esc(c.login)}</td>
        <td class="org-meta">${c.reason === 'password-reset' ? t('sa_reason_reset') : t('sa_reason_deleted')}</td>
        <td class="org-meta">${esc(c.at)}</td>
        <td><button class="btn btn-xs btn-ghost" data-action="cleanup-done" data-id="${esc(c.id)}" title="${t('sa_btn_done_title')}">${t('sa_btn_done')}</button></td>
      </tr>`).join('');
  }

  const api = {
    pendingOrgInfoHTML, invoiceHTML, orgInfoHTML, employeesTableHTML,
    superadminRowsHTML, cleanupRowsHTML,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document) root.UiTemplates = api;
})(typeof window !== 'undefined' ? window : globalThis);
