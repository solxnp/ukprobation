/**
 * UKProbationCheck Interactive Browser Controller.
 * Zero network fetches, zero inline handlers, 100% compatible with both file:// and https://.
 */
(function () {
  'use strict';

  const Config = window.UKProbationConfig;
  const Engine = window.UKProbationEngine;
  const Roster = window.UKProbationRoster;

  if (!Config || !Engine || !Roster) return;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeExternalUrl(url, fallback) {
    const fb = fallback !== undefined ? fallback : '#';
    const s = String(url ?? '').trim();
    return /^https?:\/\//i.test(s) ? s : fb;
  }

  function fmtGbp(n) {
    return `£${(Number(n) || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function downloadBlobFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function severityToAlertClass(severity) {
    if (severity === 'danger') return 'alert-danger';
    if (severity === 'amber') return 'alert-amber';
    if (severity === 'brand') return 'alert-brand';
    return 'alert-green';
  }

  function severityToBadgeClass(severity) {
    if (severity === 'danger') return 'badge-danger';
    if (severity === 'amber') return 'badge-amber';
    if (severity === 'brand') return 'badge-brand';
    return 'badge-green';
  }

  function severityToRowClass(severity) {
    if (severity === 'danger') return 'row-danger';
    if (severity === 'amber') return 'row-amber';
    if (severity === 'brand') return 'row-brand';
    return 'row-green';
  }

  function init() {
    const singleRoot = document.getElementById('single-checker-root');
    if (!singleRoot) return;

    const todayIso = Engine.todayLocalIso();

    // Shared active employee state (drives Step 3 ACAS Letter Templates)
    const state = {
      activeEmployee: {
        name: 'Alex Taylor',
        department: 'Operations',
        evaluation: null,
      },
      activeLetterId: Config.letterTemplates[0]?.id || 'review_invite',
      rosterScan: null,
      rosterFilter: 'all',
    };

    // --- Step 1: Single-Employee Cliff Calculator ---
    const nameInput = document.getElementById('emp-name');
    const deptInput = document.getElementById('emp-dept');
    const startInput = document.getElementById('emp-start-date');
    const asOfInput = document.getElementById('emp-as-of-date');
    const noticeValInput = document.getElementById('emp-notice-val');
    const noticeUnitSelect = document.getElementById('emp-notice-unit');
    const modeSelect = document.getElementById('emp-dismissal-mode');
    const bufferInput = document.getElementById('emp-review-buffer');

    const statusBanner = document.getElementById('single-status-banner');
    const transitionBanner = document.getElementById('single-transition-banner');
    const statsGrid = document.getElementById('single-stats-grid');
    const timelineWrap = document.getElementById('single-timeline-wrap');
    const btnSingleIcs = document.getElementById('btn-single-ics');
    const btnUseInLetters = document.getElementById('btn-single-to-letters');
    const presetButtons = document.querySelectorAll('[data-single-preset]');

    // Default dates: asOf = today, startDate = ~150 days ago so user sees live urgent countdown
    if (asOfInput && !asOfInput.value) asOfInput.value = todayIso;
    if (startInput && !startInput.value) startInput.value = Engine.addDays(todayIso, -148);

    // --- Step 3: Operational Letters DOM ---
    const letterCompanyInput = document.getElementById('letter-company');
    const letterManagerInput = document.getElementById('letter-manager');
    const letterTargetNote = document.getElementById('letter-target-note');
    const letterTabsWrap = document.getElementById('letter-tabs');
    const letterSubjectEl = document.getElementById('letter-subject');
    const letterBodyEl = document.getElementById('letter-body');
    const btnCopyLetter = document.getElementById('btn-copy-letter');
    const btnPrintLetter = document.getElementById('btn-print-letter');
    const copyFeedbackEl = document.getElementById('letter-copy-feedback');

    function renderLetters() {
      if (!letterTabsWrap || !letterBodyEl) return;
      const ev = state.activeEmployee.evaluation;

      letterTabsWrap.innerHTML = Config.letterTemplates
        .map((tpl) => {
          const activeCls = tpl.id === state.activeLetterId ? 'btn-active' : '';
          return `<button type="button" class="btn btn-sm ${activeCls}" data-letter-tab="${esc(tpl.id)}">${esc(tpl.title)}</button>`;
        })
        .join('');

      letterTabsWrap.querySelectorAll('[data-letter-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeLetterId = btn.dataset.letterTab;
          renderLetters();
        });
      });

      const tpl =
        Config.letterTemplates.find((t) => t.id === state.activeLetterId) || Config.letterTemplates[0];
      if (!ev || !ev.valid) {
        if (letterTargetNote) {
          letterTargetNote.textContent = 'No valid employee date selected — enter a valid start date in Step 1 or select an employee from Step 2.';
        }
        if (letterSubjectEl) letterSubjectEl.textContent = tpl.subject;
        letterBodyEl.textContent = 'Enter a valid start date in Step 1 (or click an employee in Step 2) to populate this letter.';
        return;
      }

      if (letterTargetNote) {
        letterTargetNote.innerHTML = `Auto-filled for <strong>${esc(state.activeEmployee.name)}</strong> (${esc(state.activeEmployee.department)}) · Start: ${esc(Engine.formatUkDate(ev.dates.startDate))} · 6m Cliff: <strong>${esc(Engine.formatUkDate(ev.dates.protectionDate))}</strong> · Notice Cutoff: <strong>${esc(Engine.formatUkDate(ev.dates.latestSafeNoticeDate))}</strong>`;
      }

      const rendered = Roster.renderOperationalLetter(tpl, {
        employeeName: state.activeEmployee.name,
        department: state.activeEmployee.department,
        companyName: letterCompanyInput ? letterCompanyInput.value : '',
        managerName: letterManagerInput ? letterManagerInput.value : '',
        evaluation: ev,
      });

      if (letterSubjectEl) letterSubjectEl.textContent = `Subject: ${rendered.subject}`;
      letterBodyEl.textContent = rendered.body;
    }

    function renderSingleCalculation() {
      const ev = Engine.evaluateProbationRisk({
        startDate: startInput ? startInput.value : '',
        asOfDate: asOfInput ? asOfInput.value : todayIso,
        noticeValue: noticeValInput ? noticeValInput.value : 1,
        noticeUnit: noticeUnitSelect ? noticeUnitSelect.value : 'weeks',
        dismissalMode: modeSelect ? modeSelect.value : 'worked',
        reviewBufferDays: bufferInput ? bufferInput.value : 14,
      });

      if (!ev.valid) {
        state.activeEmployee.evaluation = null;
        if (btnSingleIcs) btnSingleIcs.disabled = true;
        if (btnUseInLetters) btnUseInLetters.disabled = true;
        if (statusBanner) {
          statusBanner.className = 'alert-box alert-danger';
          statusBanner.textContent = ev.error;
        }
        if (transitionBanner) transitionBanner.classList.add('hidden');
        if (statsGrid) statsGrid.innerHTML = '';
        if (timelineWrap) timelineWrap.innerHTML = '';
        renderLetters();
        return;
      }

      if (btnSingleIcs) btnSingleIcs.disabled = false;
      if (btnUseInLetters) btnUseInLetters.disabled = false;

      state.activeEmployee = {
        name: (nameInput && nameInput.value.trim()) || 'Alex Taylor',
        department: (deptInput && deptInput.value.trim()) || 'Operations',
        evaluation: ev,
      };

      const d = ev.dates;
      const m = ev.metrics;
      const st = ev.status;

      if (statusBanner) {
        statusBanner.className = `alert-box ${severityToAlertClass(st.severity)}`;
        statusBanner.innerHTML = `
          <div><span class="badge ${severityToBadgeClass(st.severity)}">${esc(st.label)}</span> <strong>${esc(st.actionHeadline)}</strong></div>
          <div class="sub-meta-note">${esc(st.noticeExplanation)}</div>
        `;
      }

      if (transitionBanner) {
        if (ev.flags.isPreJuly2026Transition || ev.flags.transitionCohort === 'JULY_2026_CLIFF_BATCH') {
          transitionBanner.className = 'alert-box alert-danger';
          transitionBanner.innerHTML = `<strong>1 January 2027 Transition Alert:</strong> ${esc(st.transitionNote)}`;
          transitionBanner.classList.remove('hidden');
        } else if (ev.flags.monthEndClamped) {
          transitionBanner.className = 'alert-box alert-brand';
          transitionBanner.innerHTML = `<strong>Month-End / Leap-Year Clamping Applied:</strong> 6 calendar months from ${esc(Engine.formatUkDate(d.startDate))} clamps to ${esc(Engine.formatUkDate(d.sixMonthAnniversaryDate))} (not overflowing into next month), so the day-before qualifying date is <strong>${esc(Engine.formatUkDate(d.protectionDate))}</strong>.`;
          transitionBanner.classList.remove('hidden');
        } else {
          transitionBanner.classList.add('hidden');
        }
      }

      const safeDaysDisplay =
        m.daysUntilNoticeCutoff < 0
          ? `${Math.abs(m.daysUntilNoticeCutoff)}d past cutoff`
          : `${m.daysUntilNoticeCutoff} day${m.daysUntilNoticeCutoff === 1 ? '' : 's'}`;

      if (statsGrid) {
        statsGrid.innerHTML = `
          <div class="stat-pill">
            <div class="label">6-Month Protection Triggers</div>
            <div class="value danger">${esc(Engine.formatUkDate(d.protectionDate))}</div>
            <div class="sub">Uncapped unfair dismissal + ERA s.92 written reasons</div>
          </div>
          <div class="stat-pill">
            <div class="label">Latest Safe Notice Cutoff</div>
            <div class="value ${st.severity === 'danger' ? 'danger' : st.severity === 'amber' ? 'amber' : 'brand'}">${esc(Engine.formatUkDate(d.latestSafeNoticeDate))}</div>
            <div class="sub">Includes ${m.effectiveNoticeDays}d notice (${ev.inputs.dismissalMode === 'pilon' ? 'ERA s.97(2) floor' : 'worked'})</div>
          </div>
          <div class="stat-pill">
            <div class="label">Recommended Review Meeting</div>
            <div class="value brand">${esc(Engine.formatUkDate(d.recommendedReviewDate))}</div>
            <div class="sub">${ev.inputs.reviewBufferDays}-day review &amp; appeal buffer</div>
          </div>
          <div class="stat-pill">
            <div class="label">Remaining Safe Days</div>
            <div class="value ${st.severity}">${esc(safeDaysDisplay)}</div>
            <div class="sub">Status: ${esc(st.label)} (as of ${esc(Engine.formatUkDate(d.asOfDate))})</div>
          </div>
        `;
      }

      if (timelineWrap) {
        const pilonCompareNote =
          ev.dates.latestSafeWorkedNoticeDate !== ev.dates.latestSafePilonDate
            ? `Worked notice (${m.workedNoticeDays}d) cutoff: <strong>${esc(Engine.formatUkDate(d.latestSafeWorkedNoticeDate))}</strong> · Contractual PILON (s.97(2) 7d floor) cutoff: <strong>${esc(Engine.formatUkDate(d.latestSafePilonDate))}</strong>.`
            : `Both worked notice and PILON share the same ${m.effectiveNoticeDays}-day ERA s.97(2) statutory floor cutoff (${esc(Engine.formatUkDate(d.latestSafeNoticeDate))}).`;

        timelineWrap.innerHTML = `
          <div class="timeline-card">
            <strong>Statutory Probation Timeline (UTC Calendar-Exact)</strong>
            <div class="sub-meta-note">${pilonCompareNote}</div>
            <div class="timeline-steps">
              <div class="timeline-step step-review">
                <div class="step-kicker">1. Hold Review By</div>
                <div class="step-date">${esc(Engine.formatUkDate(d.recommendedReviewDate))}</div>
                <div class="step-note">${ev.inputs.reviewBufferDays}d before notice cutoff</div>
              </div>
              <div class="timeline-step step-cutoff">
                <div class="step-kicker">2. Serve Notice By</div>
                <div class="step-date">${esc(Engine.formatUkDate(d.latestSafeNoticeDate))}</div>
                <div class="step-note">${m.effectiveNoticeDays}d notice deducted</div>
              </div>
              <div class="timeline-step step-edt">
                <div class="step-kicker">3. Last Safe EDT</div>
                <div class="step-date">${esc(Engine.formatUkDate(d.lastSafeEdtDate))}</div>
                <div class="step-note">1 day before 6m cliff</div>
              </div>
              <div class="timeline-step step-cliff">
                <div class="step-kicker">4. 6m Protection Cliff</div>
                <div class="step-date">${esc(Engine.formatUkDate(d.protectionDate))}</div>
                <div class="step-note">Uncapped claim rights begin</div>
              </div>
            </div>
          </div>
        `;
      }

      renderLetters();
    }

    for (const el of [nameInput, deptInput, startInput, asOfInput, noticeValInput, noticeUnitSelect, modeSelect, bufferInput]) {
      if (el) {
        el.addEventListener('input', renderSingleCalculation);
        el.addEventListener('change', renderSingleCalculation);
      }
    }

    presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.singlePreset;
        const refDate = (asOfInput && asOfInput.value) || todayIso;
        if (p === 'standard-urgent') {
          if (nameInput) nameInput.value = 'Sophia Osei';
          if (deptInput) deptInput.value = 'Finance';
          if (startInput) startInput.value = Engine.addDays(refDate, -158);
          if (noticeValInput) noticeValInput.value = '1';
          if (noticeUnitSelect) noticeUnitSelect.value = 'weeks';
          if (modeSelect) modeSelect.value = 'worked';
          if (bufferInput) bufferInput.value = '14';
        } else if (p === 'pre-july-2026') {
          if (nameInput) nameInput.value = 'Oliver Bennett';
          if (deptInput) deptInput.value = 'Operations';
          if (startInput) startInput.value = '2026-05-15';
          if (noticeValInput) noticeValInput.value = '1';
          if (noticeUnitSelect) noticeUnitSelect.value = 'weeks';
          if (modeSelect) modeSelect.value = 'worked';
          if (bufferInput) bufferInput.value = '14';
        } else if (p === 'aug-31-boundary') {
          if (nameInput) nameInput.value = 'Noah Evans';
          if (deptInput) deptInput.value = 'Commercial';
          if (startInput) startInput.value = '2026-08-31';
          if (noticeValInput) noticeValInput.value = '1';
          if (noticeUnitSelect) noticeUnitSelect.value = 'weeks';
          if (modeSelect) modeSelect.value = 'worked';
          if (bufferInput) bufferInput.value = '14';
        } else if (p === 'pilon-trap') {
          if (nameInput) nameInput.value = 'Jack McAllister';
          if (deptInput) deptInput.value = 'Product';
          if (startInput) startInput.value = Engine.addDays(refDate, -162);
          if (noticeValInput) noticeValInput.value = '4';
          if (noticeUnitSelect) noticeUnitSelect.value = 'weeks';
          if (modeSelect) modeSelect.value = 'pilon';
          if (bufferInput) bufferInput.value = '14';
        }
        renderSingleCalculation();
      });
    });

    if (btnSingleIcs) {
      btnSingleIcs.addEventListener('click', () => {
        if (!state.activeEmployee.evaluation || !state.activeEmployee.evaluation.valid) return;
        const ics = Roster.buildProbationIcsCalendar([state.activeEmployee]);
        const safeFileSlug = state.activeEmployee.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'employee';
        downloadBlobFile(`uk-probation-alerts-${safeFileSlug}.ics`, ics, 'text/calendar;charset=utf-8');
      });
    }

    if (btnUseInLetters) {
      btnUseInLetters.addEventListener('click', () => {
        const lettersRoot = document.getElementById('letters-root');
        if (lettersRoot) lettersRoot.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // --- Step 2: Bulk Local CSV Roster Scanner ---
    const dropzone = document.getElementById('csv-dropzone');
    const fileInput = document.getElementById('csv-file-input');
    const btnBrowseCsv = document.getElementById('btn-browse-csv');
    const csvTextarea = document.getElementById('csv-paste-input');
    const btnScanCsv = document.getElementById('btn-scan-csv');
    const btnLoadSample = document.getElementById('btn-load-sample-csv');
    const btnClearCsv = document.getElementById('btn-clear-csv');
    const rosterModeSelect = document.getElementById('roster-dismissal-mode');
    const rosterBufferInput = document.getElementById('roster-review-buffer');
    const rosterAlertBox = document.getElementById('roster-error-box');
    const rosterResultsWrap = document.getElementById('roster-results-wrap');
    const rosterSummaryGrid = document.getElementById('roster-summary-grid');
    const rosterFilterBar = document.getElementById('roster-filter-bar');
    const rosterTableBody = document.getElementById('roster-table-body');
    const btnExportRosterCsv = document.getElementById('btn-export-roster-csv');
    const btnExportRosterIcs = document.getElementById('btn-export-roster-ics');

    function getFilteredRosterEmployees() {
      if (!state.rosterScan || !state.rosterScan.ok) return [];
      const all = state.rosterScan.employees;
      const f = state.rosterFilter;
      if (f === 'all') return all;
      if (f === 'overdue') {
        return all.filter((e) => e.evaluation.status.code === 'PROTECTED' || e.evaluation.status.code === 'OVERDUE_NOTICE');
      }
      if (f === '14') return all.filter((e) => e.evaluation.metrics.daysUntilNoticeCutoff >= 0 && e.evaluation.metrics.daysUntilNoticeCutoff <= 14);
      if (f === '30') return all.filter((e) => e.evaluation.metrics.daysUntilNoticeCutoff >= 0 && e.evaluation.metrics.daysUntilNoticeCutoff <= 30);
      if (f === '60') return all.filter((e) => e.evaluation.metrics.daysUntilNoticeCutoff >= 0 && e.evaluation.metrics.daysUntilNoticeCutoff <= 60);
      if (f === '90') return all.filter((e) => e.evaluation.metrics.daysUntilNoticeCutoff >= 0 && e.evaluation.metrics.daysUntilNoticeCutoff <= 90);
      return all;
    }

    function renderRosterResults() {
      if (!rosterResultsWrap || !rosterTableBody || !rosterSummaryGrid) return;
      const scan = state.rosterScan;
      if (!scan || !scan.ok) {
        rosterResultsWrap.classList.add('hidden');
        return;
      }

      rosterResultsWrap.classList.remove('hidden');
      const s = scan.summary;

      rosterSummaryGrid.innerHTML = `
        <div class="stat-pill">
          <div class="label">Staff Scanned (Local)</div>
          <div class="value">${s.total}</div>
          <div class="sub">${s.preJulyTransitionCount} pre-1 Jul 2026 transition</div>
        </div>
        <div class="stat-pill">
          <div class="label">Protected / Cutoff Missed</div>
          <div class="value danger">${s.protectedOrMissed}</div>
          <div class="sub">Full fair procedure required</div>
        </div>
        <div class="stat-pill">
          <div class="label">Critical (≤14 Days)</div>
          <div class="value danger">${s.critical14}</div>
          <div class="sub">Immediate review required</div>
        </div>
        <div class="stat-pill">
          <div class="label">Warning (15–30 Days)</div>
          <div class="value amber">${s.warning30}</div>
          <div class="sub">Book formal review now</div>
        </div>
        <div class="stat-pill">
          <div class="label">Watch (31–60d) / 61–90d</div>
          <div class="value brand">${s.watch60} / ${s.upcoming90}</div>
          <div class="sub">${s.safeOver90} safe (&gt;90d)</div>
        </div>
      `;

      const filters = [
        { id: 'all', label: `All (${s.total})` },
        { id: 'overdue', label: `Protected / Missed (${s.protectedOrMissed})` },
        { id: '14', label: `≤14d Critical (${s.critical14})` },
        { id: '30', label: `≤30d Urgent (${s.critical14 + s.warning30})` },
        { id: '60', label: `≤60d Watch (${s.critical14 + s.warning30 + s.watch60})` },
        { id: '90', label: `≤90d Horizon (${s.critical14 + s.warning30 + s.watch60 + s.upcoming90})` },
      ];

      if (rosterFilterBar) {
        rosterFilterBar.innerHTML = filters
          .map((fl) => `<button type="button" class="btn btn-sm ${state.rosterFilter === fl.id ? 'btn-active' : ''}" data-roster-filter="${fl.id}">${esc(fl.label)}</button>`)
          .join('');
        rosterFilterBar.querySelectorAll('[data-roster-filter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.rosterFilter = btn.dataset.rosterFilter;
            renderRosterResults();
          });
        });
      }

      const filtered = getFilteredRosterEmployees();
      if (!filtered.length) {
        rosterTableBody.innerHTML = '<tr><td colspan="7" class="reason-cell">No employees match this filter bucket.</td></tr>';
        return;
      }

      rosterTableBody.innerHTML = filtered
        .map((emp) => {
          const ev = emp.evaluation;
          const d = ev.dates;
          const m = ev.metrics;
          const st = ev.status;
          const remText =
            m.daysUntilNoticeCutoff < 0
              ? `Missed (${Math.abs(m.daysUntilNoticeCutoff)}d ago)`
              : `${m.daysUntilNoticeCutoff}d left`;

          return `
            <tr class="${severityToRowClass(st.severity)}">
              <td>
                <strong>${esc(emp.name)}</strong>
                <div class="sub-meta">${esc(emp.department)}${ev.flags.isPreJuly2026Transition ? ' · Pre-Jul 2026' : ''}</div>
              </td>
              <td>${esc(Engine.formatUkDate(d.startDate))}</td>
              <td><span class="badge ${severityToBadgeClass(st.severity)}">${esc(st.label)}</span></td>
              <td><strong>${esc(Engine.formatUkDate(d.protectionDate))}</strong></td>
              <td>
                <strong>${esc(Engine.formatUkDate(d.latestSafeNoticeDate))}</strong>
                <div class="sub-meta">${m.effectiveNoticeDays}d (${ev.inputs.dismissalMode})</div>
              </td>
              <td>
                <strong>${esc(remText)}</strong>
                <div class="sub-meta">Review: ${esc(Engine.formatUkDate(d.recommendedReviewDate))}</div>
              </td>
              <td>
                <button type="button" class="btn btn-sm" data-select-emp="${esc(emp.id)}">Use in Letters</button>
              </td>
            </tr>
          `;
        })
        .join('');

      rosterTableBody.querySelectorAll('[data-select-emp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = state.rosterScan.employees.find((e) => e.id === btn.dataset.selectEmp);
          if (!found) return;
          state.activeEmployee = {
            name: found.name,
            department: found.department,
            evaluation: found.evaluation,
          };
          renderLetters();
          const lettersRoot = document.getElementById('letters-root');
          if (lettersRoot) lettersRoot.scrollIntoView({ behavior: 'smooth' });
        });
      });
    }

    function runRosterScan() {
      const text = csvTextarea ? csvTextarea.value : '';
      const scan = Roster.scanRosterCsv(text, {
        asOfDate: (asOfInput && asOfInput.value) || todayIso,
        dismissalMode: rosterModeSelect ? rosterModeSelect.value : 'worked',
        reviewBufferDays: rosterBufferInput ? rosterBufferInput.value : 14,
      });

      state.rosterScan = scan;
      state.rosterFilter = 'all';

      if (rosterAlertBox) {
        if (!scan.ok) {
          rosterAlertBox.className = 'alert-box alert-danger';
          rosterAlertBox.textContent = scan.error;
          rosterAlertBox.classList.remove('hidden');
        } else if (scan.invalidRows.length > 0) {
          rosterAlertBox.className = 'alert-box alert-amber';
          rosterAlertBox.textContent = `Scanned ${scan.employees.length} valid staff rows. Skipped ${scan.invalidRows.length} row(s) with invalid dates: ${scan.invalidRows.map((x) => `Row ${x.rowNumber} (${x.name}: ${x.rawDate})`).join('; ')}.`;
          rosterAlertBox.classList.remove('hidden');
        } else {
          rosterAlertBox.classList.add('hidden');
        }
      }

      renderRosterResults();
    }

    let csvReadSeq = 0;

    function handleCsvFile(file) {
      if (!file) return;
      const token = ++csvReadSeq;
      const reader = new FileReader();
      reader.onload = () => {
        if (token !== csvReadSeq) return;
        if (csvTextarea) csvTextarea.value = String(reader.result || '');
        runRosterScan();
      };
      reader.onerror = () => {
        if (token !== csvReadSeq) return;
        if (rosterAlertBox) {
          rosterAlertBox.className = 'alert-box alert-danger';
          rosterAlertBox.textContent = 'Unable to read the selected local CSV file. Check file permissions or paste your CSV text directly below.';
          rosterAlertBox.classList.remove('hidden');
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    if (btnBrowseCsv && fileInput) {
      btnBrowseCsv.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files[0]) {
          handleCsvFile(fileInput.files[0]);
          fileInput.value = '';
        }
      });
    }

    if (dropzone) {
      ['dragenter', 'dragover'].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropzone.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropzone.classList.remove('is-dragover');
        });
      });
      dropzone.addEventListener('drop', (e) => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) handleCsvFile(file);
      });
    }

    if (btnScanCsv) {
      btnScanCsv.addEventListener('click', () => {
        csvReadSeq += 1;
        runRosterScan();
      });
    }

    if (btnLoadSample) {
      btnLoadSample.addEventListener('click', () => {
        csvReadSeq += 1;
        const refDate = (asOfInput && asOfInput.value) || todayIso;
        if (csvTextarea) csvTextarea.value = Roster.generateSampleUkRosterCsv(refDate);
        runRosterScan();
      });
    }

    if (btnClearCsv) {
      btnClearCsv.addEventListener('click', () => {
        csvReadSeq += 1;
        if (csvTextarea) csvTextarea.value = '';
        state.rosterScan = null;
        if (rosterResultsWrap) rosterResultsWrap.classList.add('hidden');
        if (rosterAlertBox) rosterAlertBox.classList.add('hidden');
      });
    }

    if (rosterModeSelect) rosterModeSelect.addEventListener('change', () => { if (state.rosterScan?.ok) runRosterScan(); });
    if (rosterBufferInput) rosterBufferInput.addEventListener('change', () => { if (state.rosterScan?.ok) runRosterScan(); });
    if (asOfInput) asOfInput.addEventListener('change', () => { if (state.rosterScan?.ok) runRosterScan(); });

    if (btnExportRosterCsv) {
      btnExportRosterCsv.addEventListener('click', () => {
        if (!state.rosterScan || !state.rosterScan.ok) return;
        const csvOut = Roster.buildRosterAlertCsv(state.rosterScan.employees);
        downloadBlobFile('ukprobation-roster-risk-report.csv', csvOut, 'text/csv;charset=utf-8');
      });
    }

    if (btnExportRosterIcs) {
      btnExportRosterIcs.addEventListener('click', () => {
        if (!state.rosterScan || !state.rosterScan.ok) return;
        const icsOut = Roster.buildProbationIcsCalendar(state.rosterScan.employees);
        downloadBlobFile('ukprobation-team-alerts-2027.ics', icsOut, 'text/calendar;charset=utf-8');
      });
    }

    // Letter company / manager live inputs & copy/print buttons
    for (const el of [letterCompanyInput, letterManagerInput]) {
      if (el) el.addEventListener('input', renderLetters);
    }

    if (btnCopyLetter) {
      btnCopyLetter.addEventListener('click', async () => {
        const textToCopy = `${letterSubjectEl ? `${letterSubjectEl.textContent}\n\n` : ''}${letterBodyEl ? letterBodyEl.textContent : ''}`;
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(textToCopy);
            copied = true;
          } catch {
            copied = false;
          }
        }
        if (!copied) {
          const ta = document.createElement('textarea');
          ta.value = textToCopy;
          ta.setAttribute('readonly', '');
          document.body.appendChild(ta);
          ta.select();
          try {
            copied = document.execCommand('copy');
          } catch {
            copied = false;
          }
          ta.remove();
        }
        if (copyFeedbackEl) {
          copyFeedbackEl.textContent = copied ? 'Copied letter to clipboard.' : 'Select and copy the letter text manually.';
          copyFeedbackEl.classList.remove('hidden');
          setTimeout(() => copyFeedbackEl.classList.add('hidden'), 3500);
        }
      });
    }

    if (btnPrintLetter) {
      btnPrintLetter.addEventListener('click', () => window.print());
    }

    // --- Step 4: Centralized £15 / $19 Pack CTA (Creem placeholder with graceful degradation) ---
    const packCtaSlot = document.getElementById('pack-cta-slot');
    const packFallbackBox = document.getElementById('pack-fallback-box');
    if (packCtaSlot && Config.toolkitProduct) {
      const prod = Config.toolkitProduct;
      const cta = Roster.resolveToolkitCta(prod);
      if (cta.mode === 'live') {
        packCtaSlot.innerHTML = `<a class="btn btn-primary" href="${esc(cta.url)}" target="_blank" rel="noopener noreferrer">Buy Manager Pack (${esc(prod.priceDisplay)}) &rarr;</a>`;
      } else {
        packCtaSlot.innerHTML = `<button type="button" class="btn btn-primary" id="btn-pack-placeholder">Get Manager Pack (${esc(prod.priceDisplay)})</button>`;
        const btnPh = document.getElementById('btn-pack-placeholder');
        if (btnPh && packFallbackBox) {
          btnPh.addEventListener('click', () => {
            packFallbackBox.classList.toggle('hidden');
          });
        }
      }
    }

    // --- Step 5: 6-Provider UK HR Software Comparison ---
    const hrHeadcountInput = document.getElementById('hr-headcount');
    const hrVatToggle = document.getElementById('hr-include-vat');
    const hrTableBody = document.getElementById('hr-software-body');

    function renderHrSoftwareTable() {
      if (!hrTableBody) return;
      const staff = hrHeadcountInput ? hrHeadcountInput.value : 15;
      const includeVat = hrVatToggle ? hrVatToggle.checked : true;
      const quotes = Engine.estimateHrSoftwareCosts(Config.hrSoftware, staff, includeVat);
      const vatNote = includeVat ? 'incl. 20% VAT' : 'excl. VAT';

      hrTableBody.innerHTML = quotes
        .map((q) => {
          const href = safeExternalUrl(q.url || q.officialPricingUrl, '#');
          const relAttr = q.isSponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer';
          return `
            <tr>
              <td>
                <strong>${esc(q.name)}</strong>
                ${q.ukAdviceIncluded ? ' <span class="badge badge-brand">Optional 24/7 UK Advice</span>' : ''}
                ${q.pricingModel === 'freemium_hr' ? ' <span class="badge badge-green">Free Core HR ≤200</span>' : ''}
                <div class="sub-meta">${esc(q.tagline)}</div>
                <div class="sub-meta-note"><strong>Best for:</strong> ${esc(q.bestFor)}</div>
              </td>
              <td class="reason-cell">${esc(q.probationFeatures)}</td>
              <td>
                <strong>${q.monthlyGbp === 0 ? '£0.00/mo' : `${esc(fmtGbp(q.monthlyGbp))}/mo`}</strong>
                <div class="sub-meta">${esc(q.tierUsed)}${q.isEstimate ? ' (est.)' : ''}</div>
              </td>
              <td>
                <strong>${q.annualGbp === 0 ? '£0.00/yr' : `${esc(fmtGbp(q.annualGbp))}/yr`}</strong>
                <div class="sub-meta">${esc(vatNote)}</div>
              </td>
              <td>
                <a class="btn btn-sm btn-green" href="${esc(href)}" target="_blank" rel="${relAttr}">${esc(q.ctaLabel)}</a>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    if (hrHeadcountInput) hrHeadcountInput.addEventListener('input', renderHrSoftwareTable);
    if (hrVatToggle) hrVatToggle.addEventListener('change', renderHrSoftwareTable);

    // Initial renders
    renderSingleCalculation();
    renderHrSoftwareTable();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
