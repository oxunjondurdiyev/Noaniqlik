/* ═══════════════════════════════════════════════════════════════
   REPORT.JS — natijalar sahifasi va chop etish kontrolleri (DOM qatlami).
   P05b: hisobot bo'limlari (HTML quruvchilar) src/report/sections.js ga, hisobot shakllari src/report/forms.js ga
   ko'chirildi (sof modullar, Node'da test qilinadi). Bu faylda faqat DOM bilan ishlash qoldi: ekranga chizish,
   tugmalar, Monte-Karlo, ko'p nuqtali panel, chop etish oynasi. `window.Calc` (src/js/calc.js) orqali ulanadi.
═══════════════════════════════════════════════════════════════ */

const Results = (() => {

  /* Bo'limlar (src/report/sections.js) — birinchi murojaatda yaratiladi (Calc modul skripti keyinroq yuklanadi) */
  let _sections = null, _sectionsSep = null;
  // P22-6a: o'nlik ajratgich (window.UCDecimal — src/js/calc.js); o'zgarsa bo'lim quruvchilari qayta yaratiladi
  const decSep = () => (window.UCDecimal ? window.UCDecimal.sep() : '.');
  const nf = s => (window.UCDecimal ? window.UCDecimal.number(s) : s);
  function sec() {
    if (!_sections || _sectionsSep !== decSep()) {
      _sectionsSep = decSep();
      _sections = Calc.createSections({
        t: k => i18n.t(k), esc: escHtml, decimalSep: _sectionsSep,
        acceptances: scope => acceptancesOf(scope),
        canAccept: () => !!window.UCFindings,
        lab: () => (window.UCTemplates ? window.UCTemplates.labSettings() : null),
        mc: r => mcFor(r),
      });
    }
    return _sections;
  }
  function nuText(...a) { return sec().nuText(...a); }
  function statement(...a) { return sec().statement(...a); }
  function ilacNote(...a) { return sec().ilacNote(...a); }
  function confLabel(...a) { return sec().confLabel(...a); }
  function notesHtml(...a) { return sec().notesHtml(...a); }
  function findingsOf(...a) { return sec().findingsOf(...a); }
  function findingsHtml(...a) { return sec().findingsHtml(...a); }
  function statusOf(...a) { return sec().statusOf(...a); }
  function marksHtml(...a) { return sec().marksHtml(...a); }
  function officialMarksHtml(...a) { return sec().officialMarksHtml(...a); }
  function blockedBy(...a) { return sec().blockedBy(...a); }
  function confPending(...a) { return sec().confPending(...a); }
  function confLines(...a) { return sec().confLines(...a); }
  function mcLines(...a) { return sec().mcLines(...a); }
  function renderKPIs(...a) { return sec().renderKPIs(...a); }
  function renderInputs(...a) { return sec().renderInputs(...a); }
  function renderBudget(...a) { return sec().renderBudget(...a); }
  function renderCorrelation(...a) { return sec().renderCorrelation(...a); }
  function renderSteps(...a) { return sec().renderSteps(...a); }
  function renderVerify(...a) { return sec().renderVerify(...a); }
  function pointDetail(...a) { return sec().pointDetail(...a); }
  function summaryTable(...a) { return sec().summaryTable(...a); }
  function regressionSection(...a) { return sec().regressionSection(...a); }
  function topdownSection(...a) { return sec().topdownSection(...a); }
  function specialSection(...a) { return sec().specialSection(...a); }

  function init() {
    // P16: yuqori paneldagi "Hisobot" — avval A4 ko'rinishi ("Hisobot" qadami); chop etish o'sha yerdan. Qobiq yo'q bo'lsa — to'g'ridan-to'g'ri.
    document.getElementById('btn-print').addEventListener('click', () => {
      if (document.getElementById('report-root') && typeof window.switchTab === 'function') window.switchTab('report'); else printReport();
    });
    document.addEventListener('tabchange', e => { if (e.detail && e.detail.tab === 'report') renderReportTab(); });
    document.addEventListener('langchange', () => { if (reportTabActive()) renderReportTab(); });
    document.addEventListener('decimalsepchange', () => { if (reportTabActive()) renderReportTab(); });
    document.addEventListener('uc:report-options', () => { if (reportTabActive()) renderReportTab(); });   // P22-9: ilova belgisi
    // P16 (egasi qarori 2026-11-20): asosiy sahifada Ctrl+P ham shu A4 hisobot va bosma CSS dan foydalanadi (GUM ish oqimi
    // yorliqlarida, natija bo'lsa). Brauzer menyusidagi "Chop etish" — beforeprint: oxirgi qurilgan hujjat qo'yiladi.
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key !== 'p' && e.key !== 'P')) return;
      if (!printable()) return;
      e.preventDefault();
      printReport();
    });
    window.addEventListener('beforeprint', () => {
      if (document.body.classList.contains('print-report-mode') || !printable()) return;
      const pv = document.getElementById('report-preview');
      const html = (reportTabActive() && pv && pv.innerHTML) || lastReportHTML;
      if (!html) return;
      const el = document.getElementById('print-report');
      el.setAttribute('data-theme', 'light');
      el.classList.add('report-doc');
      el.innerHTML = html;
      document.body.classList.add('print-report-mode');
      window.addEventListener('afterprint', () => document.body.classList.remove('print-report-mode'), { once: true });
    });
    // rekvizitlar saqlanganda yoki shakl boshqa joydan o'zgarganda ko'rinish yangilanadi
    document.addEventListener('click', e => { if (reportTabActive() && e.target.closest && e.target.closest('[data-req-save]')) setTimeout(renderReportTab, 0); });
    document.addEventListener('findingschange', e => { if (!e.detail || e.detail.scope === 'gum') render(); });
    if (window.UCFindings) window.UCFindings.register('gum', () => { const r = current(); return r ? findingsOf(r, appState.get()) : []; });
    appState.subscribe((changes) => {
      if (!changes || changes.combined !== undefined || changes.points !== undefined ||
          changes.summary !== undefined || changes.currentPoint !== undefined) {
        const r = current() || currentMulti();   // P24: vektor natija ham (ko'p o'lchovli MCM)
        // P20: natija o'zgargan bo'lsa eski hisobga tegishli Monte-Karlo ishi to'xtatiladi (natijasi qabul qilinmaydi)
        if (mcJob && mcJob.key !== resultKey(r)) { const j = mcJob; mcJob = null; j.cancel(); }
        // Monte-Karlo natijasi faqat AYNAN shu natijaga tegishli bo'lsa saqlanadi (nuqta saqlash — natija o'zgarmaydi)
        if (!lastMC || lastMCKey !== resultKey(r)) lastMC = savedPointMc(r);
        if (lastMC) lastMCKey = resultKey(r);
        lastReportHTML = '';
        render();
        // faqat YANGI hisobdan keyin (combined o'zgarganda) — sahifa ochilganda yoki til almashganda emas
        if (!changes || changes.combined !== undefined) maybeAutoMcm();
      }
    });
  }

  let lastMC = null;   // Monte Carlo result for the displayed calculation
  let lastMCKey = '';  // lastMC qaysi natijaga tegishli (resultKey)

  /* ─── P20 (MET-01): LPU → MCM qaror qoidasi — avtomatik ishga tushirish ───────────
     result.mcm.required bo'lsa hisobdan keyin Monte-Karlo o'zi boshlanadi (Web Worker, adaptiv, n_dig = 2 — standart
     sozlamalar). Bir natija uchun faqat BIR MARTA (bekor qilinsa qayta boshlanmaydi — "MCM tekshiruvini ishga tushirish"
     tugmasi bilan). O'chirish: laboratoriya sozlamasi autoMcm = false yoki hisob sozlamasi settings.autoMcm = false —
     ogohlantirish (M5) va "QORALAMA" belgisi qoladi. Worker moduli yuklanmagan (juda eski brauzer) — avtomatik boshlanmaydi. */
  let autoMcmKey = '';
  function resultKey(r) {
    if (!r) return '';
    // P24: vektor natija — y va kovariatsiya matritsasi (chiqishlarning u_c, U, k lari results[j] da)
    if (r.mode === 'MULTIVARIATE') return [r.engineVersion, 'mv', (r.y || []).join(','), (r.covariance || []).map(row => row.join(',')).join(';'), (r.results || []).map(x => [x.U, x.k].join(',')).join(';'), r.P].join('|');
    return [r.engineVersion, r.y, r.uc, r.U, r.nuEff, r.k, r.P].join('|');
  }
  function savedPointMc(r) {
    if (!r) return null;
    const st = appState.get();
    const p = (st.points || []).find(x => x.id === st.currentPoint);
    return p && p.mc && p.result && resultKey(p.result) === resultKey(r) ? p.mc : null;
  }
  /** Shu natijaga tegishli Monte-Karlo natijasi (joriy hisob yoki saqlangan nuqta) — sections env.mc */
  function mcFor(r) {
    if (!r) return null;
    const cur = current() || currentMulti();
    if (r === cur || resultKey(r) === resultKey(cur)) return lastMC && lastMCKey === resultKey(r) ? lastMC : null;
    const p = (appState.get('points') || []).find(x => x.result === r);
    return p && p.mc ? p.mc : null;
  }
  function currentMC() { const r = current() || currentMulti(); return r && lastMC && !lastMC.error && lastMCKey === resultKey(r) ? lastMC : null; }
  function autoMcmEnabled() {
    const lab = window.UCTemplates && window.UCTemplates.labSettings ? (window.UCTemplates.labSettings() || {}) : {};
    return lab.autoMcm !== false && (appState.get('settings') || {}).autoMcm !== false;
  }
  function maybeAutoMcm() {
    // P24: bitta mexanizm — bitta chiqishli va vektor (ko'p o'lchovli MCM, JCGM 102:2011 §7–8) natija uchun.
    // P27b: oshkormas modelda ham (har sinovda tenglama yechiladi) — shu mexanizm, alohida yo'l yo'q.
    const r = current() || currentMulti();
    if (!r || !Calc.mcmRequired(r) || mcJob || lastMC) return;
    const key = resultKey(r);
    if (key === autoMcmKey || !autoMcmEnabled() || !window.UCMonteCarlo) return;
    autoMcmKey = key;
    startMc({ auto: true });
  }

  /* Result of an older app version has no budget — treat as not calculated */
  function current() {
    const comb = appState.get('combined');
    return comb && Array.isArray(comb.budget) && Array.isArray(comb.inputs) ? comb : null;
  }

  /* P07: vektor natija (bir nechta chiqish) */
  function currentMulti() {
    const comb = appState.get('combined');
    return comb && comb.mode === 'MULTIVARIATE' && Array.isArray(comb.results) ? comb : null;
  }

  function acceptancesOf(scope) { return window.UCFindings ? window.UCFindings.acceptances(scope) : {}; }
  /** @param {{scope?:string, print?:boolean, acceptances?:object, spec?:object, legacy?:string, legacyOn?:string, showEmpty?:boolean}} o */
  /* P05b: qaror qoidasi tanlanmagan bo'lsa — natijalar sahifasidan tanlash (sozlamaga yoziladi va qayta hisoblanadi) */
  /* Egasi qarori (2026-11-18): shablon / laboratoriya sozlamasidagi qoida oldindan QO'YILADI, lekin sozlamaga faqat
     foydalanuvchi "tasdiqlash" ni bosgach yoziladi — tasdiqlanmasa bayonot chiqmaydi. */
  function decisionPresetNow() {
    const tpl = appState.get('template');
    const lab = window.UCTemplates && window.UCTemplates.labSettings ? window.UCTemplates.labSettings() : null;
    return Calc.decisionPreset ? Calc.decisionPreset({ template: tpl && tpl.decisionRule, lab: lab && lab.decisionRule }) : null;
  }
  /* P27a: ko'p chiqishli hisobda tanlov HAR CHIQISH uchun alohida (j — chiqish tartib raqami; yozish — UCFlow.settingsPatch):
     bir chiqishda tasdiqlangan qoida boshqasiga o'tmaydi. Bitta chiqishli hisobda j yo'q — umumiy sozlama (avvalgidek). */
  const outAttr = j => (j === undefined ? '' : ` data-out="${j}"`);
  const outOf = box => (box.dataset.out === undefined ? undefined : Number(box.dataset.out));
  function settingsFor(j) {
    const st = appState.get();
    return j === undefined || !window.UCFlow || !window.UCFlow.settingsView ? (st.settings || {}) : window.UCFlow.settingsView(st, j);
  }
  function writeSettings(j, changes) {
    const st = appState.get();
    const patch = window.UCFlow && window.UCFlow.settingsPatch ? window.UCFlow.settingsPatch(st, j === undefined ? 0 : j, changes) : { settings: { ...(st.settings || {}), ...changes } };
    appState.set({ ...patch, combined: null });
    if (window.TypeB && window.TypeB.calculate) window.TypeB.calculate();
  }
  function decisionChooser(j) {
    const st = settingsFor(j);
    const pre = decisionPresetNow();
    const rule = pre ? pre.rule : 'guard_band';
    const r = st.guardR !== undefined && st.guardR !== null && st.guardR !== '' ? st.guardR : (pre && pre.rule === 'guard_band' ? pre.r : '1');
    return `<div class="model-kind-chooser" data-decision-chooser="1"${outAttr(j)}${pre ? ` data-decision-preset="${escHtml(pre.source)}"` : ''}>
      ${pre ? `<div class="text-sm" data-decision-preset-note="1">⚖ ${escHtml(i18n.t(pre.source === 'template' ? 'dr_preset_template' : 'dr_preset_lab'))}</div>` : ''}
      <label>${escHtml(i18n.t('dr_choose'))}
        <select data-decision-rule-select="1">
          <option value="simple" ${rule === 'simple' ? 'selected' : ''}>${escHtml(i18n.t('set_decision_simple'))}</option>
          <option value="guard_band" ${rule === 'guard_band' ? 'selected' : ''}>${escHtml(i18n.t('set_decision_guard'))}</option>
        </select></label>
      <label>${escHtml(i18n.t('set_guard_r'))}
        <input type="text" inputmode="decimal" class="mono" data-decision-r="1" value="${escHtml(String(r))}" autocomplete="off" /></label>
      <label>${escHtml(i18n.t('set_agreement'))}
        <input type="text" maxlength="200" data-decision-agreement="1" value="${escHtml(String(st.agreement ?? ''))}" autocomplete="off" /></label>
      <button type="button" class="btn btn-primary btn-sm" data-decision-apply="1">${escHtml(i18n.t(pre ? 'dr_confirm' : 'dr_apply'))}</button>
    </div>`;
  }
  function bindDecision(el) {
    el.querySelectorAll('[data-decision-chooser]').forEach(box => {
      box.querySelector('[data-decision-apply]').addEventListener('click', () => {
        const j = outOf(box), cur = settingsFor(j);
        const changes = { decisionRule: box.querySelector('[data-decision-rule-select]').value,
          guardR: box.querySelector('[data-decision-r]').value.trim().replace(',', '.'), agreement: box.querySelector('[data-decision-agreement]').value.trim() };
        const pre = decisionPresetNow();   // shablondagi bir tomonlama chegara (son bo'lsa) — faqat chegara hali kiritilmagan bo'lsa
        for (const k of ['tolLower', 'tolUpper']) if (pre && pre[k] !== undefined && (cur[k] === undefined || cur[k] === null || cur[k] === '')) changes[k] = pre[k];
        writeSettings(j, changes);
      });
    });
  }

  function modelKindChooser(j) {
    const cur = settingsFor(j).modelKind || 'unknown';
    const nominal = settingsFor(j).nominal;
    return `<div class="model-kind-chooser" data-model-kind-chooser="1"${outAttr(j)}>
      <label>${escHtml(i18n.t('mk_choose'))}
        <select data-model-kind="1">
          ${['unknown', 'error', 'value'].map(k => `<option value="${k}" ${cur === k ? 'selected' : ''}>${escHtml(i18n.t('mk_' + k))}</option>`).join('')}
        </select></label>
      <label ${cur === 'value' ? '' : 'hidden'} data-model-nominal-box="1">${escHtml(i18n.t('mk_nominal'))}
        <input type="text" inputmode="decimal" class="mono" data-model-nominal="1" value="${escHtml(String(nominal ?? ''))}" autocomplete="off" /></label>
      <button type="button" class="btn btn-primary btn-sm" data-model-kind-apply="1">${escHtml(i18n.t('mk_apply'))}</button>
    </div>`;
  }

  /* k qaysi ν bilan va qaysi qoida bo'yicha olingani (GUM G.4.1 Note 1; CLAUDE.md: qoida hisobotda yoziladi) */
  /* ─── Points panel (multi-point calibration) ───── */
  /* P22-3: jadval natija kartasidan KEYIN, "Kalibrlash nuqtalari" ochiladigan bo'limida (standart holatda yopiq; ochiq / yopiq
     holati qayta chizishda saqlanadi). Nuqta tanlash, saqlash va o'chirish mantiqi o'zgarmagan. */
  let pointsOpen = false;
  function pointsSection(forceOpen) {
    const n = (appState.get('points') || []).length;
    return `<details class="results-details points-section" data-points-section="${forceOpen ? 'forced' : '1'}"${pointsOpen || forceOpen ? ' open' : ''}>
        <summary><span>${escHtml(i18n.t('rs_points_section'))}</span>${n ? ` <span class="badge" data-points-count="${n}">${n}</span>` : ''}</summary>
        ${renderPoints()}
      </details>`;
  }
  /** "Ko'proq" menyusi va holat chizig'idagi nuqta nishoni: bo'limni ochadi va unga o'tadi */
  function openPoints() {
    pointsOpen = true;
    const d = document.querySelector('#results-content [data-points-section]');
    if (!d) return;
    d.open = true;
    if (d.scrollIntoView) d.scrollIntoView({ block: 'start' });
    const s = d.querySelector('summary');
    if (s) s.focus();
  }
  function renderPoints() {
    const st = appState.get();
    const pts = st.points || [];
    const cur = pts.find(p => p.id === st.currentPoint);
    const uniformK = !!(st.summary && st.summary.uniformK);
    const rows = Points.summary(pts, uniformK);
    const anyConf = rows.some(x => x.conf && x.conf.mpe > 0);
    const anyGamma = rows.some(x => x.r.gamma !== null && x.r.gamma !== undefined);

    return `
      <div class="model-card points-card">
        <div class="points-hint text-muted text-xs">${cur ? i18n.t('pt_editing') + ': ' + escHtml(cur.label) : i18n.t('pt_new_hint')}</div>
        <div class="points-actions">
          <input type="text" id="pt-label" value="${escHtml(cur ? cur.label : '')}" placeholder="${escHtml(i18n.t('pt_label_ph'))}" autocomplete="off" />
          <button class="btn btn-primary btn-sm" id="btn-pt-save" ${current() ? '' : 'disabled'}>${i18n.t(cur ? 'pt_update' : 'pt_save')}</button>
          <button class="btn btn-outline btn-sm" id="btn-pt-new">${i18n.t('pt_new')}</button>
        </div>
        ${rows.length ? `
        <div class="table-scroll u-mt">
          <table class="data-table math-head">
            <thead><tr>
              <th>${i18n.t('pt_col')}</th>
              <th class="cell-num">${escHtml(rows[0].r.symbol)}</th>
              <th class="cell-num">U</th>
              <th class="cell-num">k</th>
              <th class="cell-num">ν_eff</th>
              ${anyGamma ? '<th class="cell-num">γ, %</th>' : ''}
              ${anyConf ? `<th class="cell-num">MPE</th><th>${i18n.t('dr_col')}</th>` : ''}
              <th></th>
            </tr></thead>
            <tbody>
              ${rows.map(x => `<tr class="${x.id === st.currentPoint ? 'row-active' : ''}">
                <td><strong>${escHtml(x.label)}</strong></td>
                <td class="cell-num mono">${nf(x.rr.yround.toFixed(x.rr.digits))}</td>
                <td class="cell-num mono">${nf(x.rr.Uround.toFixed(x.rr.digits))}</td>
                <td class="cell-num mono">${nf(x.k.toFixed(2))}</td>
                <td class="cell-num mono">${nuText(x.r.nuEff)}</td>
                ${anyGamma ? `<td class="cell-num mono">${x.r.gamma !== null && x.r.gamma !== undefined ? nf(x.r.gamma.toFixed(3)) : '—'}</td>` : ''}
                ${anyConf ? `<td class="cell-num mono">${x.conf && x.conf.mpe > 0 ? Calc.fmtSci(x.conf.mpe, 3) : '—'}</td>
                  <td>${x.conf && x.conf.pending ? `<span class="badge badge-orange" data-conf-pending="1">${escHtml(i18n.t('mk_pending_short'))}</span>` : sec().decisionCell(x.r, x.decision)}</td>` : ''}
                <td class="u-nowrap">
                  <button class="btn btn-ghost btn-sm" data-pt-load="${x.id}">${i18n.t('pt_open')}</button>
                  <button class="btn btn-ghost btn-sm" data-pt-del="${x.id}" title="${escHtml(i18n.t('pt_delete'))}">✕</button>
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <label class="model-check">
          <input type="checkbox" id="pt-uniform-k" ${uniformK ? 'checked' : ''} />
          <span>${i18n.t('pt_uniform_k')}</span>
        </label>` : ''}
      </div>`;
  }

  /* P07b: ko'p chiqish + ko'p nuqta. Egasi qarori (2026-11-19): yagona k yo'q (belgilash katagi ko'rsatilmaydi); har bir
     chiqishning U si o'z k si bilan; birgalikdagi qamrov — faqat nuqtaning qamrov sohasi (k_p); har bir nuqta alohida. */
  function vectorPoints() { return (appState.get('points') || []).filter(p => Calc.isVectorResult(p.result)); }
  function renderVectorPoints() {
    const st = appState.get();
    const cur = (st.points || []).find(p => p.id === st.currentPoint);
    const rows = Calc.vectorSummaryRows(st.points || []);
    return `
      <div class="model-card points-card" data-vector-points="1">
        <div class="model-card-title">${i18n.t('pt_title')}
          <span class="text-muted text-xs">${cur ? i18n.t('pt_editing') + ': ' + escHtml(cur.label) : i18n.t('pt_new_hint')}</span>
        </div>
        <div class="points-actions">
          <input type="text" id="pt-label" value="${escHtml(cur ? cur.label : '')}" placeholder="${escHtml(i18n.t('pt_label_ph'))}" autocomplete="off" />
          <button class="btn btn-primary btn-sm" id="btn-pt-save" ${currentMulti() ? '' : 'disabled'}>${i18n.t(cur ? 'pt_update' : 'pt_save')}</button>
          <button class="btn btn-outline btn-sm" id="btn-pt-new">${i18n.t('pt_new')}</button>
        </div>
        ${rows.length ? `
        <div class="table-scroll u-mt">${sec().vectorSummaryTable(rows, 'data-table math-head')}</div>
        <div class="points-actions u-mt">${rows.map(x => `<span class="u-nowrap">
          <button class="btn btn-ghost btn-sm" data-pt-load="${escHtml(x.id)}">${i18n.t('pt_open')}: ${escHtml(x.label)}</button><button class="btn btn-ghost btn-sm" data-pt-del="${escHtml(x.id)}" title="${escHtml(i18n.t('pt_delete'))}">✕</button></span>`).join('')}</div>
        <p class="text-xs text-muted" data-vector-note="1">${escHtml(i18n.t('pt_vector_note'))}</p>` : ''}
      </div>`;
  }

  function bindPoints(el) {
    const btnSave = el.querySelector('#btn-pt-save');
    if (btnSave) btnSave.addEventListener('click', () => {
      const res = Points.save(el.querySelector('#pt-label').value);
      if (res && res.error) showToast(i18n.t('toast_need_data'), 'error');
      else showToast(i18n.t('pt_saved'), 'success');
    });
    const sect = el.querySelector('[data-points-section]');
    if (sect && sect.dataset.pointsSection !== 'forced') sect.addEventListener('toggle', () => { pointsOpen = sect.open; });   // natijasiz holatda majburan ochiq — tanlov sifatida eslab qolinmaydi
    el.querySelectorAll('[data-open-points]').forEach(b => b.addEventListener('click', openPoints));
    const btnNew = el.querySelector('#btn-pt-new');
    if (btnNew) btnNew.addEventListener('click', () => { Points.startNew(); switchTab('data'); });
    el.querySelectorAll('[data-pt-load]').forEach(b => b.addEventListener('click', () => Points.load(b.dataset.ptLoad)));
    el.querySelectorAll('[data-pt-del]').forEach(b => b.addEventListener('click', () => {
      if (confirm(i18n.t('pt_confirm_delete'))) Points.remove(b.dataset.ptDel);
    }));
    const uk = el.querySelector('#pt-uniform-k');
    if (uk) uk.addEventListener('change', () => appState.set({ summary: { ...(appState.get('summary') || {}), uniformK: uk.checked } }));
  }

  function render() {
    const el = document.getElementById('results-content');
    if (!el) return;
    const mv = currentMulti();
    if (mv) {
      // P22-3: bu yerda alohida "Hisobot" tugmasi yo'q (avvalgi #btn-print-mv) — "Hisobot" ga o'tish qadamning yagona asosiy
      // tugmasi orqali (REQ-UXF-011); chop etish — "Hisobot" qadamida va Ctrl+P bilan (o'zgarmagan). Vektor natija mantiqi o'zgarmagan.
      // P24: MCM holati nishoni (holat chizig'i — P22-3 qoidasi) va har chiqish uchun fizik chegara maydonlari.
      el.innerHTML = `
        ${renderVectorPoints()}
        ${vectorStatusLine(mv)}
        ${sec().multivariateSection(mv, { mc: lastMC && !lastMC.error ? lastMC : null, noMcm: true })}
        ${vectorChoosers(mv)}
        ${explainBlock(mv)}
        <div class="side-card vector-settings" data-side="settings">${boundsFields(mv)}</div>
        ${renderMC(mv)}`;
      bindStatus(el);
      bindPoints(el);
      bindMC(el);
      bindBounds(el);
      bindMcmRun(el);
      bindModelKind(el);
      bindDecision(el);
      return;
    }
    const r = current();
    const pts = appState.get('points') || [];

    if (!r) {
      const vector = vectorPoints().length > 0;            // P07b: vektor nuqtalar saqlangan — yangi nuqta kiritilmoqda
      el.innerHTML = (vector ? renderVectorPoints()
        : (pts.length ? pointsSection(true) : '')) + `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v4M12 16h.01"/>
          </svg>
          <p>${i18n.t('results_empty')}</p>
        </div>`;
      bindPoints(el);
      return;
    }

    const mc = lastMC && !lastMC.error ? lastMC : null;
    // P21: "Kragten" — uchinchi byudjet ko'rinishi (LPU bilan solishtirish; natija kartasi, KPI, MCM qarori o'zgarmaydi).
    // Qo'llanmasa (xato) — tugma disabled, sababi title da va ko'rinadigan matnda; tanlangan bo'lsa "Jadval" ko'rsatiladi.
    const kr = kragtenOf(r);
    const krOff = !kr || !!kr.error;
    const krWhy = krOff ? sec().kragtenReason(kr) || i18n.t('kr_reason_other') : '';
    const view = budgetView === 'kragten' && krOff ? 'table' : budgetView;
    const seg = (v, key, off, why) => `<button type="button" role="tab" class="seg-btn${view === v ? ' active' : ''}" data-budget-view="${v}" aria-selected="${view === v}"${off ? ` disabled aria-describedby="kragten-na" title="${escHtml(why)}"` : ''}>${escHtml(i18n.t(key))}</button>`;
    const fnd = findingsHtml(r, { scope: 'gum', spec: appState.get(), showEmpty: true });   // topilma yo'q — bir qatorli "Topilma yo'q" (blok saqlanadi)
    // P22-3 tartibi (yuqoridan pastga): 1) natija kartasi + holat chizig'i (MCM, shablon, izohlar, nuqta raqami) va "Kalibrlash
    // nuqtalari" bo'limi; 2) muvofiqlik bayonoti; 3) topilmalar; 4) KPI; 5) byudjet; 6) kirish kattaliklari va batafsil hisob.
    // O'ng panel (≥ 1180 px; torroq ekranda pastda): sozlamalar va MCM. Topilmalar faqat asosiy ustunda.
    el.innerHTML = `
      <div class="results-layout">
        <div class="results-main">
          <div class="hero-block" data-results-block="hero">
            ${sec().heroCard(r, { mc })}
            ${statusLine(r)}
            ${unitNote(r)}
          </div>
          ${pointsSection()}
          <div class="results-block" data-results-block="conformity">${renderConformity(r)}</div>
          <div class="results-block results-card" data-results-block="findings">${fnd}</div>
          ${explainBlock(r)}
          <div class="results-block" data-results-block="kpi">${sec().kpiTiles(r)}</div>
          <div class="results-block results-budget" data-results-block="budget">
            <div class="seg" role="tablist" aria-label="${escHtml(i18n.t('rs_views'))}" data-budget-seg="1">${seg('table', 'rs_view_table')}${seg('pareto', 'rs_view_pareto')}${seg('kragten', 'kr_view', krOff, krWhy)}</div>
            ${krOff ? `<p class="kragten-na text-xs text-muted" id="kragten-na" data-kragten-na="${escHtml(kr ? kr.error : 'none')}">${escHtml(i18n.t('kr_na'))}: ${escHtml(krWhy)}</p>` : ''}
            <div data-budget-panel="table"${view === 'table' ? '' : ' hidden'}>${renderBudget(r)}</div>
            <div data-budget-panel="pareto"${view === 'pareto' ? '' : ' hidden'}>
              <div class="section-title">${i18n.t('results_title')}</div>
              <div class="budget-table-wrap">${sec().budgetPareto(r)}</div>
            </div>
            ${krOff ? '' : `<div data-budget-panel="kragten"${view === 'kragten' ? '' : ' hidden'}>${sec().kragtenView(r, kr)}</div>`}
          </div>
          <div class="results-block" data-results-block="inputs">
            ${renderInputs(r)}
            <details class="results-details">
              <summary>${escHtml(i18n.t('rs_details'))}</summary>
              ${renderCorrelation(r)}
              ${renderSteps(r)}
              ${renderVerify(r)}
            </details>
          </div>
        </div>
        <aside class="results-side" aria-label="${escHtml(i18n.t('rs_side2'))}">
          <div class="side-card" data-side="settings">
            <div class="section-title">${escHtml(i18n.t('rs_side_settings'))}</div>
            ${marksHtml(r, { mc })}
            <button type="button" class="btn btn-outline btn-sm" data-goto-settings="1">${escHtml(i18n.t('rs_edit_settings'))}</button>
            ${boundsFields(r)}
          </div>
          <div class="side-card" data-side="mc">${renderMC(r)}</div>
        </aside>
      </div>
    `;
    compactFindings(el);
    bindStatus(el);
    bindPoints(el);
    bindModelKind(el);
    bindDecision(el);
    bindMC(el);
    bindBudgetView(el);
    bindBounds(el);
    bindMcmRun(el);
    bindUnitNote(el);
    // P25 Q-U4 (egasi tasdiqladi, 2026-12-09): ν_eff = ∞ — "ν qoidasi" belgisi faqat EKRANDA yashiriladi (k ga ta'sir qilmaydi);
    // hisobot quruvchisi (src/report/) va bosma hisobotdagi bayonot o'zgarmagan
    if (!Number.isFinite(r.nuEff)) el.querySelectorAll('[data-hero] .hero-rule').forEach(n => { n.hidden = true; });
  }
  /* P25 U-05: natija birligi bo'sh — kartadan keyin kichik izoh va Model qadamidagi maydonga o'tish (fokus bilan).
     Birlik TAXMIN QILINMAYDI (manbalar birligidan ham); natija, xesh, eksport o'zgarmaydi. Shablonda birlik qulflangan
     bo'lsa ham izoh chiqadi, lekin maydonga o'tish o'sha qulflangan maydonni ko'rsatadi. */
  function unitNote(r) {
    if (!r || r.error || String(r.unit || '').trim()) return '';
    return `<p class="unit-missing text-xs text-muted" data-unit-missing="1">${escHtml(i18n.t('p25_unit_missing'))}
      <button type="button" class="btn btn-ghost btn-sm" data-unit-goto="1">${escHtml(i18n.t('p25_unit_goto'))}</button></p>`;
  }
  function bindUnitNote(el) {
    const b = el.querySelector('[data-unit-goto]');
    if (!b) return;
    b.addEventListener('click', () => {
      if (window.UCShell && window.UCShell.goStep) window.UCShell.goStep('model'); else if (typeof window.switchTab === 'function') window.switchTab('model');
      setTimeout(() => { const f = document.getElementById('model-unit'); if (f) f.focus(); }, 0);
    });
  }
  function bindMcmRun(el) {
    const mr = el.querySelector('[data-mcm-run]');
    if (mr) mr.addEventListener('click', () => startMc({ auto: true }));
  }

  /* ─── P24: fizik chegara (settings.physicalBounds) — kiritish maydonlari ───────────
     O'lchanuvchi Y ning fizik chegarasi (Y birligida; kirish kattaliklariniki EMAS). Ikkalasi ixtiyoriy. Hisobga ta'siri FAQAT
     LPU → MCM qaror qoidasining (c) sharti (dvigatel: mcm-decision.js) — natija va MCM namunalari qirqilmaydi.
     Saqlash joyi: bitta chiqish — state.settings.physicalBounds; ko'p chiqish — state.outputs[j].settings.physicalBounds;
     oshkormas model (m > 1) — state.implicit.unknowns[j].settings.physicalBounds (P07 qoidasi: chiqishga xos sozlama).
     Holatda SON saqlanadi (matn → son; vergul ham qabul qilinadi); bo'sh maydon — chegara yo'q (kalit olib tashlanadi).
     Shablon `locked` ro'yxatida `settings` bo'lsa (state.template.boundsLocked) — maydonlar qulflangan. */
  function boundsTargets(st) {
    const unitOfOut = o => String((o && o.unit) || '');
    if (st.implicit && Array.isArray(st.implicit.unknowns) && st.implicit.unknowns.length > 1) {
      return st.implicit.unknowns.map((u, j) => ({ kind: 'implicit', j, label: String(u.name || ''), unit: unitOfOut(u), pb: (u.settings || {}).physicalBounds }));
    }
    if (!st.implicit && Array.isArray(st.outputs) && st.outputs.length > 1) {
      const mv = currentMulti();
      return st.outputs.map((o, j) => ({ kind: 'output', j, label: String(o.name || (mv && mv.symbols && mv.symbols[j]) || 'Y' + (j + 1)), unit: unitOfOut(o), pb: (o.settings || {}).physicalBounds }));
    }
    const u0 = st.implicit && st.implicit.unknowns && st.implicit.unknowns[0];
    return [{ kind: 'settings', j: 0, label: '', unit: u0 ? unitOfOut(u0) : String((st.model || {}).unit || ''), pb: (st.settings || {}).physicalBounds }];
  }
  function boundsFields() {
    const st = appState.get();
    const targets = boundsTargets(st);
    const locked = !!(st.template && st.template.boundsLocked);
    const val = v => (v === undefined || v === null || v === '' ? '' : String(v));
    const field = (t, side) => `<label class="pb-field"><span class="pb-label">${escHtml(i18n.t(side === 'lower' ? 'pb_lower' : 'pb_upper'))}${t.unit ? ', ' + escHtml(t.unit) : ''}</span>
        <input type="text" inputmode="decimal" autocomplete="off" class="mono" data-pb-side="${side}" value="${escHtml(val((t.pb || {})[side]))}"${locked ? ' disabled' : ''} /></label>`;
    return `<div class="pb-fields" data-pb="1">
        <div class="pb-title">${escHtml(i18n.t('pb_title'))}</div>
        <p class="pb-hint text-xs text-muted">${escHtml(i18n.t('pb_hint'))}</p>
        ${targets.map(t => `<div class="pb-row" data-pb-row="${t.j}" data-pb-kind="${t.kind}">
          ${t.label ? `<span class="pb-out mono">${escHtml(i18n.t('pb_output'))} ${escHtml(t.label)}</span>` : ''}
          ${field(t, 'lower')}${field(t, 'upper')}
        </div>`).join('')}
        ${locked ? `<p class="text-xs text-muted" data-pb-locked="1">${escHtml(i18n.t('pb_locked'))}</p>` : ''}
        <p class="pb-error text-xs" data-pb-error="1" role="alert" hidden></p>
      </div>`;
  }
  function bindBounds(el) {
    const box = el.querySelector('[data-pb]');
    if (!box) return;
    const err = box.querySelector('[data-pb-error]');
    box.querySelectorAll('[data-pb-row]').forEach(row => row.querySelectorAll('[data-pb-side]').forEach(inp => inp.addEventListener('change', () => {
      const raw = {};
      row.querySelectorAll('[data-pb-side]').forEach(x => { raw[x.dataset.pbSide] = x.value.trim(); });
      // tekshiruv — dvigatel funksiyasi (yagona joy): son; ikkalasi berilsa quyi < yuqori
      const pb = Calc.physicalBoundsOf({ physicalBounds: raw });
      row.querySelectorAll('[data-pb-side]').forEach(x => x.removeAttribute('aria-invalid'));
      if (pb && pb.error) {
        err.textContent = i18n.t(pb.detail === 'order' ? 'pb_err_order' : 'pb_err_number');
        err.hidden = false;
        row.querySelectorAll('[data-pb-side]').forEach(x => { if (pb.detail === 'order' || x.dataset.pbSide === pb.detail) x.setAttribute('aria-invalid', 'true'); });
        return;                                                            // noto'g'ri qiymat holatga yozilmaydi
      }
      err.hidden = true;
      const st = appState.get();
      const j = Number(row.dataset.pbRow), kind = row.dataset.pbKind;
      // P27a / P27b: yagona yozish yo'li (UCFlow.settingsPatch): chiqish — outputs[j].settings, noma'lum — implicit.unknowns[j].settings,
      // bitta chiqish — umumiy settings; bo'sh settings obyekti qoldirilmaydi (eksport o'zgarmasligi uchun)
      const upd = window.UCFlow.settingsPatch(st, kind === 'output' || kind === 'implicit' ? j : 0, { physicalBounds: pb || undefined });
      appState.set({ ...upd, combined: null });
      if (window.TypeB && window.TypeB.calculate) window.TypeB.calculate();
    })));
  }

  /* P24: vektor natija ekranidagi holat chizig'i — MCM holati nishoni (bitta chiqishli ekrandagi statusLine bilan bir xil
     belgi va panel; P22-3: nuqta nishonidan keyin). To'liq matn — renderMcmStatus (sabablar chiqish belgisi bilan). */
  /* P26: saqlangan hisob ochilganda dvigatel versiyasi boshqa bo'lsa — izoh (window.UCSaved.note); bo'lmasa null */
  function savedNote() { return window.UCSaved && window.UCSaved.note ? window.UCSaved.note('gum') : null; }
  const savedNotePanel = () => { const sv = savedNote(); return sv ? `<div class="status-panel" data-status-panel="saved"><p class="text-sm" data-saved-engine-note="1">${escHtml(sv.text)} ${escHtml(sv.long)}</p></div>` : ''; };
  function vectorStatusLine(mv) {
    if (!Calc.mcmRequired(mv)) { const info = sec().mcmSection(mv, { mc: null }); return (info ? `<div class="status-panel" data-status-panel="mcm-info">${info}</div>` : '') + savedNotePanel(); }
    const state = mcJob ? 'running' : Calc.mcmState(mv, mcFor(mv));
    const missing = !mcJob && Calc.mcmMissing(mv, mcFor(mv));
    const open = statusOpen.mcm !== undefined ? statusOpen.mcm : (missing || state === 'unsupported');
    const label = `MCM: ${escHtml(i18n.t('mcm_state_' + state))}`;
    return `<div class="hero-status" data-hero-status="1"><button type="button" class="status-chip ${state === 'validated' ? 'status-ok' : state === 'running' ? 'status-run' : 'status-warn'}" data-status-chip="mcm" aria-expanded="${open}" aria-controls="status-panel-mcm">${label}</button></div>
      <div class="status-panel" id="status-panel-mcm" data-status-panel="mcm"${open ? '' : ' hidden'}>${renderMcmStatus(mv)}</div>${savedNotePanel()}`;
  }

  /* ─── P22-7: "Tushuntirish" bloki — deterministik (src/ui/explain/), AI'siz; topilmalardan keyin, standart holatda yopiq.
     Faqat ekranda (bosma hisobotga kirmaydi). Ko'p nuqtali hisobda — FAQAT joriy (holat chizig'ida tanlangan) nuqta uchun;
     nuqta almashsa natija ekrani qayta chiziladi va blok yangilanadi (egasi qarori 2026-12-01). */
  function explainBlock(r) {
    if (!window.UCExplain) return '';
    const st = appState.get();
    const mcmState = r.mcm && r.mcm.required ? (mcJob ? 'running' : Calc.mcmState(r, mcFor(r))) : '';
    return `<div class="results-block" data-results-block="explain">${window.UCExplain.html(r, st, { key: 'gum', mcmState })}</div>`;
  }

  /* ─── P22-9: "Tushuntirish" — bosma hisobotga IXTIYORIY ilova (egasi qarori 2026-12-01) ───
     Standart holatda o'chiq (window.UCReport.options().explainAnnex — sessionStorage, hujjat darajasida). Mazmun — ekrandagi
     blok bilan AYNAN bir xil model (UCExplain.annexHTML; ko'p chiqishli va oshkormas modelda ham — har chiqish uchun, ekrandagidek).
     Ko'p nuqtali hisobda — FAQAT joriy nuqta (holat chizig'idagidek). Hisob hujjatiga (uc-calc/1), uning xeshiga va QR ga KIRMAYDI:
     pastki qism (footerFor) ilovadan mustaqil quriladi. Ekranda tushuntirish yo'q holat (ko'p chiqishli vektor nuqtalar, joriy
     natijasiz; UCExplain yuklanmagan) — belgi disabled, ilova qo'shilmaydi. */
  const explainReady = () => !!(window.UCExplain && typeof window.UCExplain.annexHTML === 'function');
  function explainAnnexSupported() { return explainReady() && !(vectorPoints().length && !currentMulti()); }
  function annexWanted() { return explainReady() && reportOptions().explainAnnex === true; }
  /** GUM ish oqimi (bitta / ko'p chiqishli; ko'p nuqtali — joriy nuqta). mv — ko'p chiqishli joriy natija (bo'lsa). */
  function gumAnnex(state, mv) {
    if (!annexWanted() || !explainAnnexSupported()) return null;
    const pts = state.points || [];
    const idx = pts.findIndex(p => p.id === state.currentPoint);
    let r = mv || current(), spec = state;
    if (!r && idx >= 0 && pts[idx].result && !pts[idx].result.error) { r = pts[idx].result; spec = { acceptances: pts[idx].acceptances || {} }; }
    if (!r || r.error) return null;
    const mcmState = r.mcm && r.mcm.required ? (mcJob ? 'running' : Calc.mcmState(r, mcFor(r))) : '';
    const html = window.UCExplain.annexHTML(r, spec, { mcmState });
    const point = pts.length ? (idx >= 0 ? { i: idx + 1, n: pts.length } : { isNew: true, n: pts.length }) : undefined;
    return html ? { kind: 'explain', html, ...(point ? { point } : {}) } : null;
  }
  /** Boshqa rejimlar — faqat ekranda tushuntirish bor yorliqlar (regressiya, top-down, maxsus); malaka sinovi / validatsiya — yo'q */
  const ANNEX_SCOPES = ['regression', 'topdown', 'special'];
  function modeAnnex(r, scope) {
    if (!ANNEX_SCOPES.includes(scope) || !annexWanted() || !r || r.error) return null;
    const html = window.UCExplain.annexHTML(r, null, {});
    return html ? { kind: 'explain', html } : null;
  }

  /* ─── P22-3: natija kartasi ostidagi bir qatorli holat chizig'i ───────────
     Qisqa nishonlar: joriy nuqta ("Nuqta 2 / 5"), MCM holati (P20), shablon belgisi, izohlar. Nishon — tugma
     (aria-expanded): bosilganda to'liq matn (avvalgi bloklar — o'zgarmagan HTML) ochiladi. Hech narsa olib tashlanmagan:
     MCM "ishga tushirish" kerak bo'lsa va AI_DRAFT shablonda ("RASMIY EMAS") to'liq matn standart holatda OCHIQ. */
  const statusOpen = {};          // { mcm|template|notes: true|false } — foydalanuvchi tanlovi (yo'q bo'lsa — standart)
  function statusLine(r) {
    const st = appState.get();
    const pts = st.points || [];
    const chips = [], panels = [];
    const idx = pts.findIndex(p => p.id === st.currentPoint);
    if (pts.length) {
      const txt = idx >= 0 ? i18n.t('rs_point_of').replace('{i}', String(idx + 1)).replace('{n}', String(pts.length))
        : i18n.t('rs_point_new').replace('{n}', String(pts.length));
      chips.push(`<button type="button" class="status-chip" data-status-chip="point" data-open-points="1">${escHtml(txt)}</button>`);
    }
    const add = (key, label, cls, html, openByDefault) => {
      if (!html) return;
      const open = statusOpen[key] !== undefined ? statusOpen[key] : !!openByDefault;
      chips.push(`<button type="button" class="status-chip${cls ? ' ' + cls : ''}" data-status-chip="${key}" aria-expanded="${open}" aria-controls="status-panel-${key}">${label}</button>`);
      panels.push(`<div class="status-panel" id="status-panel-${key}" data-status-panel="${key}"${open ? '' : ' hidden'}>${html}</div>`);
    };
    if (r.mcm && r.mcm.required) {
      const state = mcJob ? 'running' : Calc.mcmState(r, mcFor(r));
      const missing = !mcJob && Calc.mcmMissing(r, mcFor(r));
      add('mcm', `MCM: ${escHtml(i18n.t('mcm_state_' + state))}`, state === 'validated' ? 'status-ok' : state === 'running' ? 'status-run' : 'status-warn', renderMcmStatus(r), missing || state === 'unsupported');
    } else if (r.mcm) {
      // P24: MCM talab qilinmaydi, lekin fizik chegara berilgan yoki (a) baholanmagan (oshkormas model) — qisqa ma'lumot nishoni
      const info = sec().mcmSection(r, { mc: null });
      if (info) add('mcm', `MCM: ${escHtml(i18n.t('mcm_state_not_required'))}`, '', info, false);
    }
    const meta = st.template;
    const tpl = templateNotice();
    if (meta && tpl) {
      add('template', `${escHtml(i18n.t('rs_chip_template'))}: ${escHtml(String(meta.id || ''))}${meta.status ? ' (' + escHtml(String(meta.status)) + ')' : ''}`,
        meta.status !== 'APPROVED' || meta.demo ? 'status-warn' : '', tpl, meta.status === 'AI_DRAFT');
    }
    // P26: saqlangan hisob boshqa dvigatel versiyasida hisoblangan — natija qayta hisoblandi (src/ui/saved/app.js); nuqta va MCM nishonlaridan keyin
    const sv = savedNote();
    if (sv) add('saved', escHtml(sv.chip), 'status-warn', `<p class="text-sm" data-saved-engine-note="1">${escHtml(sv.text)} ${escHtml(sv.long)}</p>`, true);
    const notes = notesHtml(r);
    if (notes) add('notes', `ⓘ ${escHtml(i18n.t('rs_chip_notes'))}: ${(r.notes || []).length + (r.implicit ? 1 : 0)}`, '', notes, false);
    if (!chips.length) return '';
    return `<div class="hero-status" data-hero-status="1">${chips.join('')}</div>${panels.join('')}`;
  }
  function bindStatus(el) {
    el.querySelectorAll('[data-status-chip][aria-controls]').forEach(b => b.addEventListener('click', () => {
      const key = b.dataset.statusChip, panel = el.querySelector(`[data-status-panel="${key}"]`);
      if (!panel) return;
      const open = panel.hidden;
      panel.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
      statusOpen[key] = open;
    }));
  }

  /* ─── P22-3: topilmalar — qisqa ro'yxat ───────────
     Blok mazmuni o'zgarmagan (src/report/findings.js — ekran va bosma uchun bitta quruvchi; hech bir topilma yashirilmaydi).
     Ekranda har bir topilmaning "Nima uchun", "Qanday tuzatish" va "asoslab qabul qilish" qismi ochiladigan <details> ga
     ko'chiriladi (tugunlar ko'chiriladi — matn qayta yozilmaydi). Qabul qilinmagan `error` va ochilgan topilma — ochiq holda. */
  const findingsOpen = new Set();
  function compactFindings(el) {
    el.querySelectorAll('[data-results-block="findings"] .finding').forEach(f => {
      const parts = [...f.children].filter(c => c.classList.contains('finding-why') || c.classList.contains('finding-fix') || c.classList.contains('finding-accept'));
      if (!parts.length) return;
      const id = f.dataset.findingId || '';
      const labels = [];
      if (parts.some(c => c.classList.contains('finding-why'))) labels.push(i18n.t('fnd_why'));
      if (parts.some(c => c.classList.contains('finding-fix'))) labels.push(i18n.t('fnd_fix'));
      if (!labels.length) labels.push(i18n.t('fnd_accept'));
      const d = document.createElement('details');
      d.className = 'finding-more';
      d.dataset.findingMore = id;
      const s = document.createElement('summary');
      s.textContent = labels.join(' · ');
      d.appendChild(s);
      f.insertBefore(d, parts[0]);
      parts.forEach(c => d.appendChild(c));
      d.open = findingsOpen.has(id) || (f.dataset.findingSeverity === 'error' && !f.classList.contains('finding-is-accepted'));
      d.addEventListener('toggle', () => { if (d.open) findingsOpen.add(id); else findingsOpen.delete(id); });
    });
  }

  /* P16: byudjet ko'rinishi (Jadval / Pareto; P21: + Kragten) — faqat ko'rinish almashadi, qayta hisob yo'q */
  let budgetView = 'table';
  /* P21: Kragten jadvali uchun dvigatel kirishi — shablonli hisobda interpreter tayyorlagan holat (dvigatelga aynan shu
     berilgan), aks holda holatning o'zi. Natija hisob hujjatiga (uc-calc/1), xeshga va QR ga KIRMAYDI — har safar
     evaluate natijasidan qayta olinadi. */
  function kragtenSpecOf(st) {
    try { return st && st.template && window.UCTemplates ? window.UCTemplates.evaluateState(st).state : st; } catch (_) { return st; }
  }
  function kragtenOf(r) { return window.Calc && Calc.kragten ? Calc.kragten(kragtenSpecOf(appState.get()), r) : null; }
  function bindBudgetView(el) {
    el.querySelectorAll('[data-budget-view]').forEach(b => b.addEventListener('click', () => {
      budgetView = b.dataset.budgetView;
      el.querySelectorAll('[data-budget-view]').forEach(x => { const on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-selected', String(on)); });
      el.querySelectorAll('[data-budget-panel]').forEach(p => { p.hidden = p.dataset.budgetPanel !== budgetView; });
    }));
    const go = el.querySelector('[data-goto-settings]');
    if (go) go.addEventListener('click', gotoSettings);
  }
  /** Hisob sozlamalari (B tur qadamidagi sozlamalar bo'limi) — o'ng paneldagi tugma va "Ko'proq" menyusi */
  // P22-4: B tur sozlamalari — ochiladigan bo'lim (#typeb-settings-wrap) ichida
  function gotoSettings() { switchTab('typeb'); const d = document.getElementById('typeb-settings-wrap'); if (d) d.open = true; const s = document.getElementById('typeb-settings'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); }

  /* ── Monte-Karlo paneli (P06) ─────────────────────────────────────
     Hisob Web Worker'da (window.UCMonteCarlo — src/ui/mc/); worker bo'lmasa asosiy oqimda bo'laklab. Progress va
     bekor qilish. Sozlamalar: rejim (adaptiv — standart / qat'iy M), n_dig, interval turi, urug' (R-06). */
  let mcUi = null;      // paneldagi tanlovlar (hisob sozlamasi settings.mc dan boshlanadi)
  let mcJob = null;     // { cancel, info } — bajarilayotgan hisob
  function mcDefaults() {
    // ustuvorlik: hisob sozlamasi (settings.mc) → laboratoriya sozlamalari (mcMode, mcNDig, mcTolerance) → dvigatel standarti
    const L = window.UCTemplates && window.UCTemplates.labSettings ? (window.UCTemplates.labSettings() || {}) : {};
    const lab = { mode: L.mcMode, nDig: L.mcNDig, ...((appState.get('settings') || {}).mc || {}) };
    const d = (window.Calc && Calc.MC_DEFAULTS) || {};
    return {
      validation: lab.validation !== false, lowered: L.mcTolerance === 'delta',
      mode: lab.mode || d.mode || 'adaptive', M: Number(lab.M) || 1000000, nDig: Number(lab.nDig) || d.nDig || 2,
      interval: lab.interval || d.interval || 'shortest', seed: lab.seed !== undefined ? lab.seed : (d.seed !== undefined ? d.seed : Calc.MC_SEED),
      gaussian: lab.nonNormalCorrelation === 'gaussian',
    };
  }
  function mcOpts() {
    const u = mcUi || mcDefaults();
    const seed = /^\d+$/.test(String(u.seed).trim()) ? Number(String(u.seed).trim()) : u.seed;
    const o = { mode: u.mode, M: u.M, nDig: u.nDig, interval: u.interval, seed, nonNormalCorrelation: u.gaussian ? 'gaussian' : 'refuse', validation: u.validation !== false };
    // §8 tekshiruvi: standart δ/5 (JCGM 101 §8.2); δ ga tushirish — faqat laboratoriya sozlamasi (hisobotda belgilanadi)
    if (o.validation && u.lowered) o.tolDivisor = 1;
    return o;
  }
  function mcProgressText(info) {
    const cnt = n => (window.UCDecimal ? window.UCDecimal.count(Number(n)) : Number(n).toLocaleString());
    return info ? `M = ${cnt(info.M)}` + (info.expected ? ` / ≈ ${cnt(info.expected)}` : '') : '';
  }
  function bindMC(el) {
    const box = el.querySelector('[data-mc-panel]');
    if (!box) return;
    if (!mcUi) mcUi = mcDefaults();
    box.querySelectorAll('[data-mc-opt]').forEach(inp => inp.addEventListener('change', () => {
      const k = inp.dataset.mcOpt;
      mcUi[k] = inp.type === 'checkbox' ? inp.checked : (k === 'M' || k === 'nDig' ? Number(inp.value) : k === 'validation' ? inp.value !== 'mcm' : inp.value.trim());
      if (k === 'mode') box.querySelector('[data-mc-opt="M"]').disabled = mcUi.mode !== 'fixed';
    }));
    const runBtn = box.querySelector('#btn-mc'), cancelBtn = box.querySelector('[data-mc-cancel]');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { if (mcJob) mcJob.cancel(); });
    if (runBtn) runBtn.addEventListener('click', () => startMc({ button: runBtn }));
  }
  /** Monte-Karloni ishga tushirish. auto: true — P20 qaror qoidasi bo'yicha (standart sozlamalar: adaptiv, n_dig = 2, §8 tekshiruvi bilan). */
  function startMc(o) {
    const opt = o || {};
    if (mcJob) return;
    const st = appState.get();
    const key = resultKey(current() || currentMulti());
    // P04b: MC tanlangan chegara (r = 0 yoki r = 1) holatida
    const spec = st.template && window.UCTemplates ? window.UCTemplates.evaluateState(st).state : st;
    // P16b: natija ekranidagi MCM (qo'lda va avtomatik) gistogramma bilan — faqat tasma uchun; sonli natija o'zgarmaydi,
    // eksport (uc-calc/1) va xeshga kirmaydi (Ref: JCGM 101:2008 §7.5.2; parametrlar — dvigatel HISTOGRAM)
    const opts = { ...(opt.auto ? { ...mcOpts(), mode: 'adaptive', nDig: 2, validation: true } : mcOpts()), histogram: true };
    const done = res => {
      if (key !== resultKey(current() || currentMulti())) return;      // natija o'zgargan — eski ish natijasi tashlanadi
      mcJob = null;
      lastMC = res && res.error === 'mc_cancelled' ? null : res;
      lastMCKey = lastMC ? key : '';
      if (res && res.error === 'mc_cancelled') showToast(i18n.t('mc_cancelled'), 'warning');
      storePointMc(key);
      render();
      if (reportTabActive()) renderReportTab();
    };
    if (!window.UCMonteCarlo) {            // modul yuklanmagan (juda eski brauzer): bir chaqiruvda
      if (opt.button) { opt.button.disabled = true; opt.button.textContent = i18n.t('mc_running'); }
      mcJob = { cancel: () => {}, info: null, key };
      setTimeout(() => done(Calc.monteCarlo(spec, opts)), 30);
      return;
    }
    const onProgress = info => {
      if (!mcJob) return;
      mcJob.info = info;
      const bar = document.querySelector('[data-mc-progress]'), txt = document.querySelector('[data-mc-progress-text]');
      if (bar) bar.value = Math.round((info.progress || 0) * 100);
      if (txt) txt.textContent = mcProgressText(info);
      const st2 = document.querySelector('[data-mcm-progress]');
      if (st2) st2.textContent = mcProgressText(info);
    };
    const job = window.UCMonteCarlo.run(spec, opts, onProgress);
    mcJob = { cancel: job.cancel, info: null, key, auto: !!opt.auto };
    job.promise.then(done);
    render();
  }
  /** Joriy nuqta saqlangan bo'lsa — Monte-Karlo natijasi nuqta bilan birga saqlanadi (ko'p nuqtali hisobotda "QORALAMA" bo'lmasligi uchun) */
  function storePointMc(key) {
    const st = appState.get();
    const pts = st.points || [];
    const i = pts.findIndex(p => p.id === st.currentPoint);
    if (i < 0 || !lastMC || lastMC.error || !pts[i].result || resultKey(pts[i].result) !== key) return;
    const next = pts.slice();
    next[i] = { ...pts[i], mc: lastMC };
    appState.set({ points: next });
  }
  /** P20: MCM holati bloki (natija kartasi ostida) — sabablar, holat, kerak bo'lsa "ishga tushirish" tugmasi */
  function renderMcmStatus(r) {
    if (!Calc.mcmRequired(r)) return '';
    const running = !!mcJob;
    const html = sec().mcmSection(r, { mc: mcFor(r), running, progress: running ? mcProgressText(mcJob.info) : '' });
    const missing = !running && Calc.mcmMissing(r, mcFor(r));
    if (!missing) return html;
    return html.replace(/<\/div>\s*$/, `<div class="mcm-status-actions">
          <button type="button" class="btn btn-primary btn-sm" data-mcm-run="1">${escHtml(i18n.t('mcm_run_now'))}</button>
          ${autoMcmEnabled() ? '' : `<span class="text-xs text-muted" data-mcm-auto-off="1">${escHtml(i18n.t('mcm_auto_off'))}</span>`}
        </div></div>`);
  }

  /* Muvofiqlik (RISKS R-07, P05a): |y| xato deb FARAZ QILINMAYDI. Og'ish model turiga ko'ra:
     'error' — E (natijaning o'zi), 'value' — Y − Y_nom. Model turi ko'rsatilmagan (yoki eski saqlangan natija —
     modelKind maydoni yo'q) bo'lsa bayonot berilmaydi va foydalanuvchidan tanlov so'raladi. */
  function renderConformity(r) {
    const lines = confLines(r);
    if (!lines.length) return '';
    return `
      <div class="section-title">${i18n.t('conf_title')}</div>
      ${lines.map(l => `<div class="formula-box">${l}</div>`).join('')}
      ${confPending(r) ? modelKindChooser() : ''}
      ${!confPending(r) && r.decision && r.decision.pending === 'rule' ? decisionChooser() : ''}`;
  }
  /* P27a: ko'p chiqishli natija — muvofiqlik satrlari hisobot bo'limida (sections.js::mvConformity, har chiqish o'z `decision` i
     bilan); bu yerda faqat KUTILAYOTGAN tanlovlar: model turi va qaror qoidasi — har chiqish uchun alohida tasdiqlanadi. */
  function vectorChoosers(mv) {
    const parts = mv.results.map((x, j) => {
      if (!confLines(x).length) return '';
      const pendKind = confPending(x), pendRule = !pendKind && x.decision && x.decision.pending === 'rule';
      if (!pendKind && !pendRule) return '';
      return `<div class="results-block" data-vector-chooser="${j}"><div class="section-title">${escHtml(i18n.t('conf_title'))} — <span class="mono">${escHtml(mv.symbols[j])}</span></div>
        ${pendKind ? modelKindChooser(j) : decisionChooser(j)}</div>`;
    }).join('');
    return parts;
  }

  /* Model turini natijalar sahifasidan tanlash (eski saqlangan hisoblar uchun so'raladi) → sozlamaga yoziladi va qayta hisoblanadi */
  function bindModelKind(el) {
    el.querySelectorAll('[data-model-kind-chooser]').forEach(box => {
      const sel = box.querySelector('[data-model-kind]'), nomBox = box.querySelector('[data-model-nominal-box]');
      sel.addEventListener('change', () => { nomBox.hidden = sel.value !== 'value'; });
      box.querySelector('[data-model-kind-apply]').addEventListener('click', () => {
        const changes = { modelKind: sel.value };
        if (sel.value === 'value') changes.nominal = box.querySelector('[data-model-nominal]').value.trim().replace(',', '.');
        writeSettings(outOf(box), changes);
      });
    });
  }

  function mcErrorText(mc) {
    const key = 'mc_err_' + mc.error;
    const txt = i18n.t(key);
    return (txt === key ? i18n.t('mc_err_failed') + ' (' + mc.error + ')' : txt) + (mc.detail ? ': «' + mc.detail + '»' : '');
  }

  function renderMC(r) {
    const mc = lastMC && !lastMC.error ? lastMC : null;
    const err = lastMC && lastMC.error ? lastMC : null;
    const u = mcUi || mcDefaults();
    const sel = (v, cur) => (String(v) === String(cur) ? 'selected' : '');
    const running = !!mcJob;
    return `
      <div class="section-title">${i18n.t(currentMulti() ? 'mc_title' : 'rs_mc_compare')}</div>
      <div class="mc-row" data-mc-panel="1">
        <select data-mc-opt="validation" title="${escHtml(i18n.t('mc_purpose'))}" ${running ? 'disabled' : ''}>
          <option value="validation" ${u.validation !== false ? 'selected' : ''}>${i18n.t(u.lowered ? 'mc_purpose_validation_delta' : 'mc_purpose_validation')}</option>
          <option value="mcm" ${u.validation === false ? 'selected' : ''}>${i18n.t('mc_purpose_mcm')}</option>
        </select>
        <select data-mc-opt="mode" title="${escHtml(i18n.t('mc_mode'))}" ${running ? 'disabled' : ''}>
          <option value="adaptive" ${sel('adaptive', u.mode)}>${i18n.t('mc_mode_adaptive')}</option>
          <option value="fixed" ${sel('fixed', u.mode)}>${i18n.t('mc_mode_fixed')}</option>
        </select>
        <select id="mc-m" data-mc-opt="M" ${u.mode !== 'fixed' || running ? 'disabled' : ''}>
          <option value="100000" ${sel(100000, u.M)}>M = 10⁵</option>
          <option value="200000" ${sel(200000, u.M)}>M = 2·10⁵</option>
          <option value="1000000" ${sel(1000000, u.M)}>M = 10⁶</option>
          <option value="10000000" ${sel(10000000, u.M)}>M = 10⁷</option>
        </select>
        <select data-mc-opt="nDig" title="${escHtml(i18n.t('mc_ndig_hint'))}" ${running ? 'disabled' : ''}>
          <option value="1" ${sel(1, u.nDig)}>n_dig = 1</option>
          <option value="2" ${sel(2, u.nDig)}>n_dig = 2</option>
        </select>
        <select data-mc-opt="interval" title="${escHtml(i18n.t('mc_interval_type'))}" ${running ? 'disabled' : ''}>
          <option value="shortest" ${sel('shortest', u.interval)}>${i18n.t('mc_int_shortest')}</option>
          <option value="symmetric" ${sel('symmetric', u.interval)}>${i18n.t('mc_int_symmetric')}</option>
        </select>
        <label class="text-xs">${i18n.t('mc_seed')} <input type="text" inputmode="numeric" data-mc-opt="seed" value="${escHtml(String(u.seed))}" class="mono mc-seed" autocomplete="off" ${running ? 'disabled' : ''} /></label>
        <button class="btn btn-outline btn-sm" id="btn-mc" ${running ? 'disabled' : ''}>${i18n.t(running ? 'mc_running' : 'mc_run')}</button>
        ${running ? `<button class="btn btn-outline btn-sm" data-mc-cancel="1">${i18n.t('mc_cancel')}</button>
          <progress data-mc-progress="1" max="100" value="${Math.round(((mcJob.info || {}).progress || 0) * 100)}"></progress>
          <span class="text-xs mono" data-mc-progress-text="1">${escHtml(mcProgressText(mcJob.info))}</span>` : ''}
      </div>
      <div class="mc-row">
        <label class="text-xs"><input type="checkbox" data-mc-opt="gaussian" ${u.gaussian ? 'checked' : ''} ${running ? 'disabled' : ''} /> ${i18n.t('mc_gauss_approx')}</label>
        <span class="text-muted text-xs">${i18n.t('mc_hint')}</span>
      </div>
      ${err ? `<div class="formula-box box-danger" data-mc-error="${escHtml(err.error)}">${escHtml(mcErrorText(err))}</div>${sec().mcFindingsHtml(err)}` : ''}
      ${mc && mc.multivariate ? '' : mc ? mcLines(r, mc).map(l => `<div class="formula-box">${l}</div>`).join('') +
        (mc.correlated ? `<div class="text-xs text-muted">${i18n.t('mc_corr_note')}</div>` : '') +
        sec().mcFindingsHtml(mc) +
        (mc.validated === false ? `<div class="text-xs text-muted">${i18n.t('mc_advice')}</div>` : '') : ''}`;
  }

  function templateNotice() {
    const meta = appState.get('template');
    return meta && window.UCTemplates ? window.UCTemplates.reportNoticeHTML(meta, current()) : '';
  }

  /* P08: regressiya yorlig'ida hisob bajarilgan bo'lsa, u umumiy hisobotga alohida sahifa bo'lib qo'shiladi */
  function regressionAppendix() {
    const rg = window.UCRegression && window.UCRegression.current();
    if (!rg || !rg.result || rg.result.error) return '';
    return `<div class="print-page-break"></div>${regressionSection(rg.result, { print: true, plots: rg.plots, residualTable: true })}`;
  }

  /* ─── P05b: hisobot shakllari (src/report/forms.js) ────────────────
     Shakl turi va rekvizitlar — window.UCReport (src/ui/report/app.js; faqat brauzerda saqlanadi).
     Pastki qism: dastur, ENGINE_VERSION, build, shablon, hisob sanasi, kanonik JSON'dan SHA-256 va QR.
     Xesh JSON eksportdagi bilan BIR XIL bo'lishi uchun hujjatni window.UCIO.calcDoc(scope) quradi (bo'lsa). */
  function reportOptions() {
    return window.UCReport ? window.UCReport.options() : { form: Calc.DEFAULT_FORM, requisites: {} };
  }
  async function footerFor(scope, fallback) {
    try {
      let doc = window.UCIO && window.UCIO.calcDoc ? await window.UCIO.calcDoc(scope) : null;
      if (!doc) doc = await Calc.buildCalcDoc(fallback());
      const build = window.UCReport && window.UCReport.buildInfo ? await window.UCReport.buildInfo() : null;
      const env = window.UCBuild && doc.env ? window.UCBuild.environmentText(doc.env) : '';
      const model = Calc.footerModel({ engineVersion: doc.engineVersion, build, template: doc.template, meta: { id: doc.id, createdAt: doc.createdAt }, hash: doc.hash, env });
      let qr = '';
      try { qr = Calc.qrSvg(await Calc.loadQr(), model.qr); } catch (_) { qr = ''; }
      return { model, qr };
    } catch (_) { return null; }
  }
  /** HTML ni chop etish maydoniga qo'yish → pastki qismni (xesh, QR) to'ldirish → chop etish oynasi */
  let lastReportHTML = '';     // oxirgi qurilgan hujjat (pastki qismi bilan) — brauzer menyusidan chop etish uchun
  /** Joriy yorliq GUM ish oqimida va chop etiladigan natija bor (boshqa yorliqlarda Ctrl+P — brauzerning odatiy xatti-harakati) */
  function printable() {
    const app = document.getElementById('app'), p = document.querySelector('.tab-panel.active');
    if (!app || app.classList.contains('hidden') || !p || !['tab-data', 'tab-typeb', 'tab-results', 'tab-report'].includes(p.id)) return false;
    return !!(current() || currentMulti() || (appState.get('points') || []).some(x => x.result && !x.result.error));
  }
  let previewTarget = null;    // P16: "Hisobot" yorlig'idagi A4 ko'rinishi — o'sha HTML, chop etish oynasisiz
  async function show(build, scope, fallbackDoc) {
    const preview = previewTarget;
    const el = preview || document.getElementById('print-report');
    el.setAttribute('data-theme', 'light');           // qog'oz har doim yorug' (tokens.css; mavzuga bog'liq emas)
    el.classList.add('report-doc');
    el.innerHTML = build(null);                       // darhol (xesh hisoblanguncha pastki qismsiz)
    const footer = await footerFor(scope, fallbackDoc);
    if (footer) el.innerHTML = build(footer);
    lastReportHTML = el.innerHTML;
    if (preview) return true;
    document.body.classList.add('print-report-mode');
    window.addEventListener('afterprint', () => document.body.classList.remove('print-report-mode'), { once: true });
    window.print();
    return true;
  }
  function blocked(statuses) {
    const block = blockedBy(statuses);
    if (block) showToast(i18n.t(block === 'zero_u' ? 'fnd_blocked_zero_u' : 'cmc_blocked'), 'error', 6000);
    return !!block;
  }

  /* ─── P16: "Hisobot" yorlig'i — A4 qog'oz ko'rinishi, shakl almashtirgich (4 shakl), "PDF" va "Chop etish" ───
     Ko'rinish ham, bosma ham AYNAN bitta quruvchidan (printReport → Calc.buildReport) chiqadi. */
  async function preview(el) {
    previewTarget = el;
    try { return await printReport(); } finally { previewTarget = null; }
  }
  /* P25 U-07: majburiy rekvizit bo'sh (hisobot QORALAMA) — UI qatlamida eslatma va oynani ochuvchi tugma (birinchi bo'sh
     maydonga fokus). Hujjat (src/report/) o'zgarmaydi; yangi asosiy tugma emas. */
  function requisitesNote() {
    const R = window.UCReport;
    const miss = R && typeof R.missingRequisites === 'function' ? R.missingRequisites() : [];
    if (!miss.length) return '';
    return `<div class="report-req-note" data-report-req-note="${miss.length}" role="note">
      <span class="text-sm">${escHtml(i18n.tf('p25_req_missing', { n: miss.length }))}</span>
      <button type="button" class="btn btn-outline btn-sm" data-report-requisites-open="1" data-req-focus-first="1">${escHtml(i18n.t('p25_req_fill'))}</button></div>`;
  }
  function renderReportTab() {
    const root = document.getElementById('report-root');
    if (!root) return Promise.resolve(false);
    const cur = reportOptions().form;
    const forms = (window.Calc && Calc.REPORT_FORMS) || [];
    const has = !!(current() || currentMulti() || (appState.get('points') || []).some(p => p.result && !p.result.error));
    root.innerHTML = `
      <div class="panel-header"><div>
        <h2 class="panel-title">${escHtml(i18n.t('rp2_title'))}</h2>
        <p class="panel-sub text-muted">${escHtml(i18n.t('rp2_sub'))}</p>
      </div>
      <div class="panel-actions">
        <button type="button" class="btn btn-outline" data-report-print="pdf" ${has ? '' : 'disabled'}>${escHtml(i18n.t('rp2_pdf'))}</button>
        <button type="button" class="btn btn-outline" data-report-print="print" ${has ? '' : 'disabled'}>${escHtml(i18n.t('rp2_print'))}</button>
      </div></div>
      <div class="report-tools">
        <div class="seg report-form-seg" role="group" aria-label="${escHtml(i18n.t('rp_form_label'))}">
          ${forms.map(f => `<button type="button" class="seg-btn${f === cur ? ' active' : ''}" data-report-pick="${escHtml(f)}" aria-pressed="${f === cur}">${escHtml(i18n.t('rp_form_' + f))}</button>`).join('')}
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-report-requisites-open="1">${escHtml(i18n.t('rp_requisites_btn'))}</button>
      </div>
      ${has ? requisitesNote() : ''}
      <p class="text-xs text-muted">${escHtml(i18n.t('rp2_pdf_hint'))}</p>
      <div class="paper-stage">${has
        ? '<article class="paper report-doc" id="report-preview" data-theme="light" tabindex="0"></article>'
        : `<div class="empty-state"><p>${escHtml(i18n.t('results_empty'))}</p></div>`}</div>`;
    root.querySelectorAll('[data-report-pick]').forEach(b => b.addEventListener('click', () => {
      if (window.UCReport) window.UCReport.setForm(b.dataset.reportPick);
      renderReportTab();
    }));
    root.querySelectorAll('[data-report-print]').forEach(b => b.addEventListener('click', () => { printReport(); }));
    const paper = root.querySelector('#report-preview');
    if (!paper) return Promise.resolve(false);
    paper.setAttribute('aria-label', i18n.t('rp2_title'));
    return preview(paper);
  }
  function reportTabActive() { const p = document.getElementById('tab-report'); return !!p && p.classList.contains('active'); }

  function printReport() {
    const state = appState.get();
    const mv    = currentMulti();
    const vpts  = vectorPoints();
    if (vpts.length && (mv || !current())) return printVectorPoints(state, vpts);
    if (mv) {
      const mc = lastMC && !lastMC.error ? lastMC : null;
      return printMode(mv, { input: Points.snapshot(state), meta: state.template || null }, { scope: 'gum', emptyKey: 'results_empty', mode: () => 'MULTIVARIATE',
        body: x => sec().multivariateSection(x, { print: true, mc }), annex: x => gumAnnex(state, x), mcmItems: x => [{ r: x, mc: lastMC && lastMCKey === resultKey(x) ? lastMC : null }] });
    }
    const r     = current();
    const pts   = (state.points || []).filter(p => p.result && !p.result.error);

    if (!r && !pts.length) {
      showToast(i18n.t('results_empty'), 'error');
      return Promise.resolve(false);
    }
    // P05a (RISKS R-05): U = 0, u_c = 0, U < CMC — hisobot yo bloklanadi (laboratoriya sozlamasi criticalMode / cmcMode
    // = 'block'), yo aniq belgi bilan chiqadi (standart). Qabul qilinmagan `error` bo'lsa — "RASMIY EMAS" suv belgisi.
    const statuses = pts.length
      ? pts.map(p => statusOf(p.result, { spec: p.snapshot, acceptances: p.acceptances || {} }))
      : [statusOf(r, { spec: state })];
    if (blocked(statuses)) return Promise.resolve(false);

    const uniformK = !!(state.summary && state.summary.uniformK);
    const rows = Points.summary(pts, uniformK);
    const opt = reportOptions();
    const mc = lastMC && !lastMC.error ? lastMC : null;
    const snap = Points.snapshot(state);
    const annex = gumAnnex(state);
    const build = footer => Calc.buildReport({
      form: opt.form, lang: i18n.lang, env: fctx(), sections: sec(), requisites: opt.requisites, mode: 'GUM',
      ...(rows.length ? { rows, uniformK } : { result: r, snapshot: snap, mc }),
      marksHTML: officialMarksHtml(statuses), noticeHTML: templateNotice(), extraHTML: regressionAppendix(), footer,
      kragtenSpec: kragtenSpecOf,
      ...(annex ? { annex } : {}),
    });
    const tm = state.template || null;
    return show(build, 'gum', () => {
      const main = rows.length ? rows[rows.length - 1] : null;
      const meta = Calc.metaFor(main ? main.r : r, main ? main.point.meta : state.calcMeta);
      return { id: meta.id, createdAt: meta.createdAt, input: main ? main.point.snapshot : snap, result: main ? main.r : r, template: tm,
               points: rows.map(x => ({ id: x.id, label: x.label, input: x.point.snapshot, result: x.r, acceptances: x.point.acceptances || {} })),
               acceptances: state.acceptances || {} };
    });
  }
  const fctx = () => ({ t: k => i18n.t(k), esc: escHtml });

  /** P07b: ko'p chiqish + ko'p nuqta — umumiy jadval, so'ng har bir nuqtaning vektor bo'limi (yagona k qo'llanmaydi). */
  function printVectorPoints(state, vpts) {
    const statuses = vpts.map(p => statusOf(p.result, { spec: p.snapshot, acceptances: p.acceptances || {} }));
    if (blocked(statuses)) return Promise.resolve(false);
    const ro = reportOptions();
    const rows = Calc.vectorSummaryRows(vpts);
    const tm = state.template || null;
    const main = rows[rows.length - 1];
    const notice = tm && window.UCTemplates ? window.UCTemplates.reportNoticeHTML(tm, main.r) : '';
    const form = ro.form === 'calibration_certificate' ? 'test_report' : ro.form;
    const mv = currentMulti();
    const annex = mv ? gumAnnex(state, mv) : null;                  // P22-9: joriy nuqta (ekranda ko'rsatilgan natija) uchun
    const build = footer => Calc.buildReport({
      form, lang: i18n.lang, env: fctx(), sections: sec(), requisites: ro.requisites, mode: 'MULTIVARIATE',
      bodyHTML: sec().vectorPointsSection(rows, { print: true }), marksHTML: officialMarksHtml(statuses), noticeHTML: notice, footer,
      mcmItems: rows.map(x => ({ r: x.r, mc: x.point.mc || null })),   // P24: har nuqta alohida (nuqta bilan saqlangan ko'p o'lchovli MCM)
      ...(annex ? { annex } : {}),
    });
    return show(build, 'gum', () => {
      const meta = Calc.metaFor(main.r, main.point.meta);
      return { id: meta.id, createdAt: meta.createdAt, input: main.point.snapshot, result: main.r, template: tm,
               points: rows.map(x => ({ id: x.id, label: x.label, input: x.point.snapshot, result: x.r, acceptances: x.point.acceptances || {} })),
               acceptances: state.acceptances || {} };
    });
  }

  /** Boshqa rejimlar (regressiya, top-down, maxsus): tayyor bo'lim + umumiy shakl (sarlavha, rekvizitlar, pastki qism) */
  function printMode(r, o, cfg) {
    const opt = o || {};
    if (!r || r.error) { showToast(i18n.t(cfg.emptyKey), 'error'); return Promise.resolve(false); }
    const statuses = [statusOf(r, { scope: cfg.scope })];
    if (blocked(statuses)) return Promise.resolve(false);
    const ro = reportOptions();
    const notice = opt.meta && window.UCTemplates ? window.UCTemplates.reportNoticeHTML(opt.meta, r) : '';
    const form = ro.form === 'calibration_certificate' ? 'test_report' : ro.form;   // bu rejimlar — sinov / validatsiya ma'lumoti
    const annex = cfg.annex ? cfg.annex(r) : modeAnnex(r, cfg.scope);               // P22-9: ilova (tushuntirish bor rejimlar)
    const build = footer => Calc.buildReport({
      form, lang: i18n.lang, env: fctx(), sections: sec(), requisites: ro.requisites, mode: cfg.mode(r),
      bodyHTML: cfg.body(r, opt) + marksHtml(r), marksHTML: officialMarksHtml(statuses), noticeHTML: notice, footer,
      ...(cfg.mcmItems ? { mcmItems: cfg.mcmItems(r) } : {}),          // P24: vektor natija — QORALAMA sharti (MCM)
      ...(annex ? { annex } : {}),
    });
    return show(build, cfg.scope, () => { const m = Calc.metaFor(r); return { id: m.id, createdAt: m.createdAt, input: opt.input || { format: r.format }, result: r, template: opt.meta || null }; });
  }
  const linterMode = r => (r.mode === 'MICROBIOLOGY' ? 'MICRO' : r.mode);

  /** Faqat regressiya hisoboti (regressiya yorlig'idagi "Chop etish"). meta — shablon belgilari (DRAFT, demo). */
  function printRegression(r, o) {
    return printMode(r, o, { scope: 'regression', emptyKey: 'rg_empty', mode: () => 'REGRESSION',
      body: (res, opt) => regressionSection(res, { print: true, plots: opt.plots, residualTable: true }) });
  }
  /** Faqat top-down hisoboti ("Chop etish"). meta — shablon belgilari (DRAFT). */
  function printTopdown(r, o) {
    return printMode(r, o, { scope: 'topdown', emptyKey: 'td_empty', mode: () => 'TOP_DOWN', body: res => topdownSection(res, { print: true }) });
  }
  /** P12: malaka sinovlari va usul validatsiyasi hisoboti (Laboratoriya yorlig'i) */
  function printPT(r, o) {
    return printMode(r, o, { scope: 'pt', emptyKey: 'pt_empty', mode: () => 'PT', body: res => sec().ptSection(res, { print: true }) });
  }
  function printValidation(r, o) {
    return printMode(r, o, { scope: 'validation', emptyKey: 'vl_empty', mode: () => 'VALIDATION', body: res => sec().validationSection(res, { print: true }) });
  }
  function printSpecial(r, o) {
    return printMode(r, o, { scope: 'special', emptyKey: 'sp_empty', mode: linterMode, body: res => specialSection(res, { print: true }) });
  }

  const escHtml = window.escHtml;

  return { init, render, openPoints, gotoSettings, printReport, preview, renderReportTab, currentMC, explainAnnexSupported, regressionSection, printRegression, topdownSection, printTopdown, specialSection, printSpecial, printPT, printValidation, findingsOf, findingsHtml, statusOf };


})();

window.Results = Results;
