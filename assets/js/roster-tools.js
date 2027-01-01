/**
 * UKProbationCheck Local Roster Tools:
 * - RFC 4180 CSV parser with auto-column mapping (Name / Start Date / Notice / Department)
 * - Formula-injection-safe CSV export (neutralizes = + - @ \t \r including leading whitespace)
 * - Strict RFC 5545 .ics calendar exporter (60/30/14-day reminders + cutoff + protection date, <=75 octets)
 * - ACAS-aligned operational letter placeholder renderer
 * - Realistic UK SME sample roster generator
 */
(function (root, factory) {
  const engine =
    typeof module === 'object' && module.exports
      ? require('./probation-engine.js')
      : root.UKProbationEngine;
  const api = factory(engine);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') {
    root.UKProbationRoster = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Engine) {
  'use strict';

  /**
   * Neutralize spreadsheet formula injection (OWASP / Excel / LibreOffice / Google Sheets).
   * Escapes cells starting with =, +, -, @, \t, or \r — including when preceded by spaces/tabs.
   */
  function safeCsvCell(value) {
    let s = String(value ?? '');
    // Replace embedded bare CR/LF inside single-line CSV fields safely while keeping leading \t/\r check
    const needsFormulaNeutralization = /^(?:[\t\r]|[\s\u00A0]*[=+\-@])/.test(s);
    if (needsFormulaNeutralization) {
      s = `'${s}`;
    }
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  /**
   * RFC 4180 compliant CSV parser (handles quoted fields, commas inside quotes, "" escapes, BOM, CRLF/LF).
   */
  function parseCsvText(rawText) {
    const text = String(rawText ?? '').replace(/^\uFEFF/, '');
    if (!text.trim()) return [];

    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i += 1;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows.filter((r) => r.some((cell) => String(cell).trim() !== ''));
  }

  function normalizeHeader(h) {
    return String(h ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function safeExternalUrl(url, fallback) {
    const fb = fallback !== undefined ? fallback : '#';
    const s = String(url ?? '').trim();
    return /^https?:\/\//i.test(s) ? s : fb;
  }

  /**
   * Resolve centralized toolkit CTA state: returns mode 'live' only when checkoutUrl
   * is an explicit https:// URL; otherwise returns 'placeholder' for graceful degradation.
   */
  function resolveToolkitCta(product) {
    const url = safeExternalUrl(product?.checkoutUrl, '');
    if (url) {
      return {
        mode: 'live',
        url,
      };
    }
    return {
      mode: 'placeholder',
      url: '',
    };
  }

  function detectColumns(headerRow) {
    const normalized = headerRow.map(normalizeHeader);
    // Pattern-priority-first: exact column names ALWAYS win over loose regex fallbacks
    const findIdx = (patterns, excludeRegex) => {
      for (const p of patterns) {
        const idx = normalized.findIndex((h) => {
          if (excludeRegex && excludeRegex.test(h)) return false;
          return p instanceof RegExp ? p.test(h) : h === p;
        });
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const nameIdx = findIdx(
      [
        'employee name',
        'full name',
        'staff name',
        'worker name',
        'name',
        'employee',
        'staff',
        'worker',
        /\b(employee|staff|worker|person)\b/,
        /\bname\b/,
      ],
      /\b(id|code|number|no|dept|department|team|company|manager|line manager|role|title)\b/
    );

    const startDateIdx = findIdx([
      'start date',
      'startdate',
      'hire date',
      'date joined',
      'commencement date',
      'continuous service start',
      'joined',
      /start.*date/,
      /hire.*date/,
      /\bjoin/,
    ]);

    const noticeWeeksIdx = findIdx([
      'notice weeks',
      'probation notice weeks',
      'contract notice weeks',
      /notice.*week/,
    ]);

    const noticeDaysIdx = findIdx([
      'notice days',
      'probation notice days',
      'contract notice days',
      /notice.*day/,
    ]);

    const noticeGenericIdx =
      noticeWeeksIdx === -1 && noticeDaysIdx === -1
        ? findIdx(['notice period', 'probation notice', 'notice', /\bnotice\b/])
        : -1;

    const departmentIdx = findIdx([
      'department',
      'department name',
      'dept',
      'team',
      'division',
      'role',
      'job title',
      'location',
      /\bdept\b/,
      /\bdepartment\b/,
      /\bteam\b/,
    ]);

    const modeIdx = findIdx(['dismissal mode', 'notice mode', 'pilon', /\bpilon\b/]);

    return {
      nameIdx,
      startDateIdx,
      noticeWeeksIdx,
      noticeDaysIdx,
      noticeGenericIdx,
      departmentIdx,
      modeIdx,
    };
  }

  function parseNoticeField(raw, defaultUnit) {
    const s = String(raw ?? '').trim().toLowerCase();
    if (!s) return null;

    const numMatch = s.match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) return null;
    const val = Number(numMatch[1]);
    if (!Number.isFinite(val) || val < 0) return null;

    // Support both spaced ("14 days", "2 weeks", "1 mo") and compact ("14d", "2w", "1mo") suffixes
    if (/(?:^|[\s\d])(month|months|mo|mth|mths)(?:\b|$)/.test(s)) {
      return { value: Math.round(val * 30), unit: 'days' };
    }
    if (/(?:^|[\s\d])(day|days|d)(?:\b|$)/.test(s)) {
      return { value: Math.round(val), unit: 'days' };
    }
    if (/(?:^|[\s\d])(week|weeks|wk|wks|w)(?:\b|$)/.test(s)) {
      return { value: val, unit: 'weeks' };
    }
    return { value: val, unit: defaultUnit || 'weeks' };
  }

  /**
   * Scan raw CSV text into evaluated employee risk rows + summary counts.
   */
  function scanRosterCsv(csvText, options) {
    const opts = options || {};
    const asOfDate = Engine.parseFlexibleDate(opts.asOfDate) || Engine.todayLocalIso();
    const defaultNoticeValue = opts.defaultNoticeValue ?? 1;
    const defaultNoticeUnit = opts.defaultNoticeUnit === 'days' ? 'days' : 'weeks';
    const defaultDismissalMode = opts.dismissalMode === 'pilon' ? 'pilon' : 'worked';
    const reviewBufferDays = opts.reviewBufferDays ?? 14;

    const rows = parseCsvText(csvText);
    if (rows.length < 2) {
      return {
        ok: false,
        error: 'CSV needs a header row and at least one employee row (e.g. Name,Start Date,Notice Weeks,Department).',
        employees: [],
        invalidRows: [],
        summary: emptySummary(),
      };
    }

    const cols = detectColumns(rows[0]);
    if (cols.startDateIdx === -1) {
      return {
        ok: false,
        error: 'Could not find a "Start Date" column in your CSV header. Include a column named Start Date (or Hire Date).',
        employees: [],
        invalidRows: [],
        summary: emptySummary(),
      };
    }

    const employees = [];
    const invalidRows = [];

    for (let r = 1; r < rows.length; r += 1) {
      const cells = rows[r];
      const name =
        cols.nameIdx !== -1 && String(cells[cols.nameIdx] ?? '').trim()
          ? String(cells[cols.nameIdx]).trim()
          : `Employee #${r}`;
      const rawDate = String(cells[cols.startDateIdx] ?? '').trim();
      const department =
        cols.departmentIdx !== -1 && String(cells[cols.departmentIdx] ?? '').trim()
          ? String(cells[cols.departmentIdx]).trim()
          : 'General';

      let noticeValue = defaultNoticeValue;
      let noticeUnit = defaultNoticeUnit;

      if (cols.noticeWeeksIdx !== -1 && String(cells[cols.noticeWeeksIdx] ?? '').trim() !== '') {
        const parsed = parseNoticeField(cells[cols.noticeWeeksIdx], 'weeks');
        if (parsed) {
          noticeValue = parsed.value;
          noticeUnit = parsed.unit;
        }
      } else if (cols.noticeDaysIdx !== -1 && String(cells[cols.noticeDaysIdx] ?? '').trim() !== '') {
        const parsed = parseNoticeField(cells[cols.noticeDaysIdx], 'days');
        if (parsed) {
          noticeValue = parsed.value;
          noticeUnit = parsed.unit;
        }
      } else if (cols.noticeGenericIdx !== -1 && String(cells[cols.noticeGenericIdx] ?? '').trim() !== '') {
        const parsed = parseNoticeField(cells[cols.noticeGenericIdx], defaultNoticeUnit);
        if (parsed) {
          noticeValue = parsed.value;
          noticeUnit = parsed.unit;
        }
      }

      let dismissalMode = defaultDismissalMode;
      if (cols.modeIdx !== -1) {
        const m = String(cells[cols.modeIdx] ?? '').trim().toLowerCase();
        if (m === 'pilon' || m === 'yes' || m === 'true' || m === '1') dismissalMode = 'pilon';
        else if (m === 'worked' || m === 'no' || m === 'false' || m === '0') dismissalMode = 'worked';
      }

      const evaluation = Engine.evaluateProbationRisk({
        startDate: rawDate,
        asOfDate,
        noticeValue,
        noticeUnit,
        reviewBufferDays,
        dismissalMode,
      });

      if (!evaluation.valid) {
        invalidRows.push({
          rowNumber: r + 1,
          name,
          rawDate,
          reason: `Unrecognised or invalid calendar date "${rawDate}"`,
        });
        continue;
      }

      employees.push({
        id: `emp-${r}`,
        rowNumber: r + 1,
        name,
        department,
        evaluation,
      });
    }

    // Sort most urgent first (lowest daysUntilNoticeCutoff first, then name)
    employees.sort((a, b) => {
      const diff = a.evaluation.metrics.daysUntilNoticeCutoff - b.evaluation.metrics.daysUntilNoticeCutoff;
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });

    const summary = computeSummary(employees);

    return {
      ok: true,
      asOfDate,
      detectedColumns: cols,
      employees,
      invalidRows,
      summary,
    };
  }

  function emptySummary() {
    return {
      total: 0,
      protectedOrMissed: 0,
      critical14: 0,
      warning30: 0,
      watch60: 0,
      upcoming90: 0,
      safeOver90: 0,
      preJulyTransitionCount: 0,
    };
  }

  function computeSummary(employees) {
    const s = emptySummary();
    s.total = employees.length;
    for (const emp of employees) {
      const { status, metrics, flags } = emp.evaluation;
      if (flags.isPreJuly2026Transition) s.preJulyTransitionCount += 1;
      if (status.code === 'PROTECTED' || status.code === 'OVERDUE_NOTICE') {
        s.protectedOrMissed += 1;
      } else if (metrics.daysUntilNoticeCutoff <= 14) {
        s.critical14 += 1;
      } else if (metrics.daysUntilNoticeCutoff <= 30) {
        s.warning30 += 1;
      } else if (metrics.daysUntilNoticeCutoff <= 60) {
        s.watch60 += 1;
      } else if (metrics.daysUntilNoticeCutoff <= 90) {
        s.upcoming90 += 1;
      } else {
        s.safeOver90 += 1;
      }
    }
    return s;
  }

  /**
   * Build formula-injection-safe CSV alert report for scanned roster.
   */
  function buildRosterAlertCsv(employees) {
    const headers = [
      'Employee Name',
      'Department',
      'Start Date',
      'Status',
      '6m Protection Date',
      'Last Safe EDT',
      'Latest Safe Notice Date',
      'Recommended Review Date',
      'Remaining Safe Days',
      'Effective Notice (Days)',
      'Notice Mode',
      'Transition Cohort',
    ];

    const lines = [headers.map(safeCsvCell).join(',')];

    for (const emp of employees || []) {
      const ev = emp.evaluation;
      const d = ev.dates;
      const m = ev.metrics;
      const st = ev.status;
      const remainingLabel =
        m.daysUntilNoticeCutoff < 0
          ? `Past cutoff (${Math.abs(m.daysUntilNoticeCutoff)}d ago)`
          : String(m.daysUntilNoticeCutoff);

      const row = [
        emp.name,
        emp.department,
        d.startDate,
        st.label,
        d.protectionDate,
        d.lastSafeEdtDate,
        d.latestSafeNoticeDate,
        d.recommendedReviewDate,
        remainingLabel,
        String(m.effectiveNoticeDays),
        ev.inputs.dismissalMode === 'pilon' ? 'PILON (ERA s.97(2) 7d floor)' : 'Worked Notice',
        ev.flags.isPreJuly2026Transition ? 'Pre-1 Jul 2026 Direct 2027' : ev.flags.transitionCohort,
      ];
      lines.push(row.map(safeCsvCell).join(','));
    }

    return `\uFEFF${lines.join('\r\n')}\r\n`;
  }

  /**
   * Escape text per RFC 5545 Section 3.3.11.
   */
  function escapeIcsText(text) {
    return String(text ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/\r\n|\r|\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  /**
   * Fold a single RFC 5545 content line so no line exceeds 75 UTF-8 octets.
   * Respects Unicode code points (never slices mid-character).
   */
  function foldIcsLine(line) {
    const encoder = new TextEncoder();
    if (encoder.encode(line).length <= 75) return line;

    const chars = Array.from(line);
    const out = [];
    let current = '';
    let maxBytes = 75;

    for (const ch of chars) {
      const candidate = current + ch;
      if (encoder.encode(candidate).length > maxBytes) {
        out.push(current);
        current = ` ${ch}`;
        maxBytes = 75;
      } else {
        current = candidate;
      }
    }
    if (current) out.push(current);
    return out.join('\r\n');
  }

  function compactDate(iso) {
    return String(iso).replace(/-/g, '');
  }

  function formatUtcStamp(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return (
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
      `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
    );
  }

  function simpleHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  /**
   * Generate a strict RFC 5545 .ics calendar containing 60-day, 30-day, 14-day reminders,
   * latest safe notice cutoff, and 6-month protection date for one or many employees.
   */
  function buildProbationIcsCalendar(employees, options) {
    const opts = options || {};
    const dtstamp = formatUtcStamp(opts.nowDate || new Date('2027-01-01T09:00:00Z'));
    const includePast = opts.includePast !== false;

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//UKProbationCheck//UK 2027 Probation Alerts//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:UK 2027 Probation Cliff Alerts',
    ];

    const list = Array.isArray(employees) ? employees : [];

    list.forEach((emp, idx) => {
      const ev = emp.evaluation;
      if (!ev || !ev.valid) return;
      const d = ev.dates;
      const name = String(emp.name || `Employee ${idx + 1}`).trim();
      const dept = String(emp.department || 'General').trim();

      const milestones = [
        {
          key: '60d',
          date: Engine.addDays(d.latestSafeNoticeDate, -60),
          summary: `[60d Watch] Probation Check — ${name} (${dept})`,
          desc: `60 days until latest safe notice cutoff (${Engine.formatUkDate(d.latestSafeNoticeDate)}). 6-month statutory unfair dismissal protection triggers ${Engine.formatUkDate(d.protectionDate)}. Verify onboarding progress and Day-One rights compliance.`,
        },
        {
          key: '30d',
          date: Engine.addDays(d.latestSafeNoticeDate, -30),
          summary: `[30d Alert] Book Probation Review — ${name} (${dept})`,
          desc: `30 days until latest safe notice cutoff (${Engine.formatUkDate(d.latestSafeNoticeDate)}). Schedule formal probation review before ${Engine.formatUkDate(d.recommendedReviewDate)}. Protection triggers ${Engine.formatUkDate(d.protectionDate)}.`,
        },
        {
          key: '14d',
          date: Engine.addDays(d.latestSafeNoticeDate, -14),
          summary: `[14d CRITICAL] Final Probation Review Window — ${name} (${dept})`,
          desc: `14 days until latest safe notice cutoff (${Engine.formatUkDate(d.latestSafeNoticeDate)}). Under ERA s.97(2), statutory 1-week notice is added to EDT even with PILON. Complete review and outcome decision urgently.`,
        },
        {
          key: 'cutoff',
          date: d.latestSafeNoticeDate,
          summary: `[DEADLINE] Latest Safe Notice Date — ${name} (${dept})`,
          desc: `Final day to serve ${ev.metrics.effectiveNoticeDays}-day notice (${ev.inputs.dismissalMode}) so EDT stays on or before ${Engine.formatUkDate(d.lastSafeEdtDate)}, strictly before 6-month protection on ${Engine.formatUkDate(d.protectionDate)}.`,
        },
        {
          key: 'cliff',
          date: d.protectionDate,
          summary: `[6m CLIFF] Unfair Dismissal Protection Starts — ${name} (${dept})`,
          desc: `${name} acquires ordinary unfair dismissal protection (uncapped from 1 Jan 2027) and right to written reasons for dismissal (ERA s.92).`,
        },
      ];

      for (const m of milestones) {
        if (!m.date) continue;
        // Never emit reminders dated before the employee even started work
        if (m.date < d.startDate) continue;
        if (!includePast && m.date < d.asOfDate) continue;

        const dtStart = compactDate(m.date);
        const dtEnd = compactDate(Engine.addDays(m.date, 1));
        const uidHash = simpleHash(`${idx}-${name}-${d.startDate}-${m.key}-${dtStart}`);

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:ukpc-${uidHash}@ukprobation.solxkit.com`);
        lines.push(`DTSTAMP:${dtstamp}`);
        lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
        lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
        lines.push(`SUMMARY:${escapeIcsText(m.summary)}`);
        lines.push(`DESCRIPTION:${escapeIcsText(m.desc)}`);
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push('TRIGGER:-P0D');
        lines.push(`DESCRIPTION:${escapeIcsText(m.summary)}`);
        lines.push('END:VALARM');
        lines.push('END:VEVENT');
      }
    });

    lines.push('END:VCALENDAR');
    return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
  }

  /**
   * Generate a realistic UK SME 10-person sample CSV anchored dynamically to asOfDate
   * so every risk tier (Protected pre-Jul 2026, Missed Cutoff, <=14d, <=30d, <=60d, <=90d, Safe)
   * is immediately demonstrable on any date.
   */
  function generateSampleUkRosterCsv(asOfDateInput) {
    const asOf = Engine.parseFlexibleDate(asOfDateInput) || Engine.todayLocalIso();

    // Helper: pick a start date roughly `monthsBack` months and `extraDaysBack` days before asOf
    const shiftFromAsOf = (daysBeforeAsOf) => Engine.addDays(asOf, -daysBeforeAsOf);

    const sampleRows = [
      ['Employee Name', 'Start Date', 'Notice Weeks', 'Department'],
      ['Oliver Bennett', '2026-05-11', '1', 'Operations'],
      ['Amelia Patel', '2026-07-01', '1', 'Customer Success'],
      ['Harry Gallagher', shiftFromAsOf(179), '1', 'Field Engineering'],
      ['Sophia Osei', shiftFromAsOf(166), '1', 'Finance'],
      ['Jack McAllister', shiftFromAsOf(148), '2', 'Product'],
      ['Isla MacLeod', shiftFromAsOf(155), '1', 'Marketing'],
      ['George Kowalski', shiftFromAsOf(128), '1', 'Sales'],
      ['Freya Hussain', shiftFromAsOf(102), '2', 'Engineering'],
      ['Noah Evans', '2026-08-31', '1', 'Commercial'],
      ['Chloe Hughes', shiftFromAsOf(45), '1', 'People & Ops'],
    ];

    return sampleRows.map((r) => r.join(',')).join('\n');
  }

  /**
   * Render one of the 4 ACAS-aligned operational letter templates with live employee details.
   */
  function renderOperationalLetter(template, context) {
    const ev = context?.evaluation;
    if (!template || !ev || !ev.valid) {
      return { subject: '', body: '' };
    }

    const d = ev.dates;
    const m = ev.metrics;
    const employeeName = String(context.employeeName || 'Alex Taylor').trim() || 'Alex Taylor';
    const department = String(context.department || 'Operations').trim() || 'Operations';
    const companyName = String(context.companyName || '[Your UK Company Ltd]').trim() || '[Your UK Company Ltd]';
    const managerName = String(context.managerName || '[Line Manager Name]').trim() || '[Line Manager Name]';

    const noticeSummary =
      ev.inputs.dismissalMode === 'pilon'
        ? `PILON — ERA s.97(2) ${m.effectiveNoticeDays}-day statutory floor`
        : `${m.effectiveNoticeDays}-day worked notice`;

    const noticeArrangementText =
      ev.inputs.dismissalMode === 'pilon'
        ? `Payment in Lieu of Notice (PILON) under your contractual PILON clause (subject to ERA 1996 s.97(2), which adds ${m.statutoryNoticeDays} days' statutory minimum notice when calculating continuous service for unfair dismissal)`
        : `${m.effectiveNoticeDays} calendar days' worked notice (${ev.status.contractualLabel}, meeting or exceeding the UK statutory minimum of ${m.statutoryNoticeDays} days)`;

    const tokens = {
      employeeName,
      department,
      companyName,
      managerName,
      startDateFormatted: Engine.formatUkDate(d.startDate),
      asOfDateFormatted: Engine.formatUkDate(d.asOfDate),
      protectionDateFormatted: Engine.formatUkDate(d.protectionDate),
      lastSafeEdtDateFormatted: Engine.formatUkDate(d.lastSafeEdtDate),
      latestSafeNoticeDateFormatted: Engine.formatUkDate(d.latestSafeNoticeDate),
      recommendedReviewDateFormatted: Engine.formatUkDate(d.recommendedReviewDate),
      contractualNoticeLabel: ev.status.contractualLabel,
      noticeSummary,
      noticeArrangementText,
    };

    const interpolate = (str) =>
      String(str || '').replace(/\{\{(\w+)\}\}/g, (_, key) =>
        Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : ''
      );

    return {
      subject: interpolate(template.subject),
      body: interpolate(template.body),
    };
  }

  return {
    safeCsvCell,
    safeExternalUrl,
    resolveToolkitCta,
    parseCsvText,
    detectColumns,
    parseNoticeField,
    scanRosterCsv,
    buildRosterAlertCsv,
    escapeIcsText,
    foldIcsLine,
    buildProbationIcsCalendar,
    generateSampleUkRosterCsv,
    renderOperationalLetter,
  };
});
