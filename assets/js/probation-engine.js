/**
 * UKProbationCheck Deterministic Calculation Engine (ERA 1996 + 2027-01-01 6-Month Reform).
 * 100% browser-local pure UTC calendar arithmetic — zero network requests, zero timezone drift.
 * Dual-mode export: window.UKProbationEngine (browser file:// & http://) + module.exports (Node).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') {
    root.UKProbationEngine = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LAW_EFFECTIVE_DATE = '2027-01-01';
  const PRE_JULY_TRANSITION_CUTOFF = '2026-07-01';
  const MS_PER_DAY = 86400000;
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInMonth(year, month) {
    if (month === 2) return isLeapYear(year) ? 29 : 28;
    if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
    return 31;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toIsoDate(year, month, day) {
    return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
  }

  /**
   * Parse strict calendar date from YYYY-MM-DD, YYYY/MM/DD, DD/MM/YYYY, or DD-MM-YYYY.
   * Rejects impossible calendar dates (e.g. 2027-02-29 or 2026-04-31).
   */
  function parseFlexibleDate(input) {
    if (input instanceof Date && !Number.isNaN(input.getTime())) {
      return toIsoDate(input.getUTCFullYear(), input.getUTCMonth() + 1, input.getUTCDate());
    }
    const raw = String(input ?? '').trim();
    if (!raw) return null;

    let year;
    let month;
    let day;

    const isoMatch = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (isoMatch) {
      year = Number(isoMatch[1]);
      month = Number(isoMatch[2]);
      day = Number(isoMatch[3]);
    } else {
      const ukMatch = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
      if (!ukMatch) return null;
      day = Number(ukMatch[1]);
      month = Number(ukMatch[2]);
      year = Number(ukMatch[3]);
    }

    if (!Number.isInteger(year) || year < 1950 || year > 2100) return null;
    if (!Number.isInteger(month) || month < 1 || month > 12) return null;
    const maxDay = daysInMonth(year, month);
    if (!Number.isInteger(day) || day < 1 || day > maxDay) return null;

    return toIsoDate(year, month, day);
  }

  function isoToParts(iso) {
    const valid = parseFlexibleDate(iso);
    if (!valid) return null;
    const [y, m, d] = valid.split('-').map(Number);
    return { year: y, month: m, day: d };
  }

  function isoToUtcMs(iso) {
    const p = isoToParts(iso);
    if (!p) return NaN;
    return Date.UTC(p.year, p.month - 1, p.day);
  }

  function addDays(iso, deltaDays) {
    const ms = isoToUtcMs(iso);
    if (Number.isNaN(ms)) return null;
    const d = new Date(ms + Math.trunc(deltaDays) * MS_PER_DAY);
    return toIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  function diffDays(fromIso, toIso) {
    const a = isoToUtcMs(fromIso);
    const b = isoToUtcMs(toIso);
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    return Math.round((b - a) / MS_PER_DAY);
  }

  /**
   * Add calendar months with proper month-end clamping (Dodds v Walker / ERA calendar rule).
   * Prevents JavaScript Date overflow bugs (e.g. 2026-08-31 + 6m => 2027-02-28, NOT 2027-03-03;
   * 2027-08-31 + 6m => 2028-02-29 in leap year 2028).
   */
  function addCalendarMonths(iso, months) {
    const p = isoToParts(iso);
    if (!p) return null;
    const totalMonths = p.year * 12 + (p.month - 1) + Math.trunc(months);
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = (totalMonths % 12) + 1;
    const clampedDay = Math.min(p.day, daysInMonth(targetYear, targetMonth));
    return toIsoDate(targetYear, targetMonth, clampedDay);
  }

  function formatUkDate(iso) {
    const p = isoToParts(iso);
    if (!p) return 'Invalid date';
    return `${p.day} ${MONTHS_SHORT[p.month - 1]} ${p.year}`;
  }

  function todayLocalIso(nowDate) {
    const d = nowDate instanceof Date ? nowDate : new Date();
    return toIsoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  function clampNumber(value, min, max, fallback) {
    if (value === '' || value === null || value === undefined) return fallback;
    const s = String(value).trim();
    if (!s) return fallback;
    const n = Number(s);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  /**
   * Convert contractual notice input (days or weeks) to integer calendar days.
   */
  function resolveContractualNoticeDays(value, unit) {
    const cleanVal = clampNumber(value, 0, 365, 1);
    const normalizedUnit = String(unit || 'weeks').toLowerCase().trim();
    if (normalizedUnit === 'days' || normalizedUnit === 'day' || normalizedUnit === 'd') {
      return Math.min(365, Math.round(cleanVal));
    }
    return Math.min(365, Math.round(cleanVal * 7));
  }

  /**
   * Core UK 2027 Probation & Unfair Dismissal Cliff Evaluator.
   *
   * Rules enforced:
   * 1. Employee completes 6 months' continuous service on the DAY BEFORE their 6-month calendar anniversary.
   *    Month-end dates clamp cleanly (e.g. 2026-08-31 -> anniversary 2027-02-28 -> completion 2027-02-27;
   *    2027-08-31 -> leap anniversary 2028-02-29 -> completion 2028-02-28; 2026-09-01 -> completion 2027-02-28).
   * 2. Effective 2027-01-01, unfair dismissal qualifying period drops from 2 years to 6 months (uncapped),
   *    and written reasons for dismissal (ERA s.92) drops to 6 months.
   *    Any employee starting before 2026-07-01 (who hadn't already hit 2 years) gains protection on 2027-01-01.
   * 3. ERA 1996 s.97(2) statutory minimum notice trap:
   *    Once employed >= 1 month, statutory minimum notice is 1 week (7 calendar days).
   *    Even when dismissing immediately with PILON or without notice, s.97(2) adds 7 days to compute EDT.
   *    When notice is worked, effective notice is max(statutory 7 days, contractual notice days).
   * 4. Recommended review & appeal buffer (default 14 days) is subtracted from latest safe notice date.
   */
  function evaluateProbationRisk(input) {
    const startDate = parseFlexibleDate(input?.startDate);
    if (!startDate) {
      return {
        valid: false,
        error: 'Please enter a valid employment start date (YYYY-MM-DD or DD/MM/YYYY).',
      };
    }

    const asOfDate = parseFlexibleDate(input?.asOfDate) || todayLocalIso();
    const contractualNoticeUnit = String(input?.noticeUnit || 'weeks').toLowerCase() === 'days' ? 'days' : 'weeks';
    const contractualNoticeValue = clampNumber(
      input?.noticeValue,
      0,
      contractualNoticeUnit === 'days' ? 365 : 52,
      contractualNoticeUnit === 'days' ? 7 : 1
    );
    const contractualNoticeDays = resolveContractualNoticeDays(contractualNoticeValue, contractualNoticeUnit);
    const reviewBufferDays = Math.round(clampNumber(input?.reviewBufferDays, 0, 90, 14));
    const dismissalMode = String(input?.dismissalMode || 'worked').toLowerCase() === 'pilon' ? 'pilon' : 'worked';

    // Exact 1-month, 6-month, and legacy 24-month dates (day-before-anniversary rule)
    const oneMonthAnniversaryDate = addCalendarMonths(startDate, 1);
    const oneMonthCompletionDate = addDays(oneMonthAnniversaryDate, -1);

    const sixMonthAnniversaryDate = addCalendarMonths(startDate, 6);
    const rawSixMonthCompletionDate = addDays(sixMonthAnniversaryDate, -1);

    const twoYearAnniversaryDate = addCalendarMonths(startDate, 24);
    const rawTwoYearCompletionDate = addDays(twoYearAnniversaryDate, -1);

    // Determine exact statutory protection trigger date across 2027-01-01 transition
    let protectionDate;
    let transitionCohort;
    let isPreJuly2026Transition = false;
    let transitionNote = '';

    if (rawTwoYearCompletionDate < LAW_EFFECTIVE_DATE) {
      protectionDate = rawTwoYearCompletionDate;
      transitionCohort = 'LEGACY_2YR_ALREADY_PROTECTED';
      isPreJuly2026Transition = true;
      transitionNote =
        'Started over 2 years before 1 January 2027: already qualified under the previous 2-year rule and covered by the uncapped regime from 1 January 2027.';
    } else if (startDate < PRE_JULY_TRANSITION_CUTOFF) {
      protectionDate = LAW_EFFECTIVE_DATE;
      transitionCohort = 'PRE_JULY_2026_DIRECT_2027';
      isPreJuly2026Transition = true;
      transitionNote =
        'Started before 1 July 2026: reached 6 months before 2027 and acquired immediate uncapped unfair dismissal & written-reasons protection on 1 January 2027.';
    } else if (rawSixMonthCompletionDate < LAW_EFFECTIVE_DATE) {
      // Exact 2026-07-01 starter: raw 6m completion is 2026-12-31, law starts 2027-01-01
      protectionDate = LAW_EFFECTIVE_DATE;
      transitionCohort = 'JULY_2026_CLIFF_BATCH';
      isPreJuly2026Transition = false;
      transitionNote =
        '1 July 2026 starter: completes 6 months on 31 December 2026 and gains statutory protection immediately when the new Act takes effect on 1 January 2027.';
    } else if (rawSixMonthCompletionDate === LAW_EFFECTIVE_DATE) {
      // Exact 2026-07-02 starter: 6m completion falls directly on 2027-01-01
      protectionDate = LAW_EFFECTIVE_DATE;
      transitionCohort = 'JULY_2026_CLIFF_BATCH';
      isPreJuly2026Transition = false;
      transitionNote =
        '2 July 2026 starter: 6-month qualifying date lands directly on 1 January 2027, the day the 6-month uncapped regime commences.';
    } else {
      protectionDate = rawSixMonthCompletionDate;
      transitionCohort = 'POST_2027_STANDARD_6M';
      isPreJuly2026Transition = false;
      transitionNote =
        'Subject to the 1 January 2027 6-month qualifying period (day before 6-month anniversary) with uncapped compensatory awards and 6-month written reasons rights.';
    }

    // Last EDT that remains strictly below 6-month protection
    const lastSafeEdtDate = addDays(protectionDate, -1);

    // ERA 1996 s.86(1) & s.97(2): statutory minimum notice is 7 days once employed >= 1 month
    const candidateSevenDayCutoff = addDays(lastSafeEdtDate, -7);
    const statutoryNoticeApplies = candidateSevenDayCutoff >= oneMonthCompletionDate;
    const statutoryNoticeDays = statutoryNoticeApplies ? 7 : 0;

    // Worked notice uses max(statutory, contractual); PILON still enforces statutory 7-day floor under s.97(2)
    const workedNoticeDays = Math.max(statutoryNoticeDays, contractualNoticeDays);
    const pilonStatutoryDays = statutoryNoticeDays;

    const effectiveNoticeDays = dismissalMode === 'pilon' ? pilonStatutoryDays : workedNoticeDays;
    const statutoryFloorApplied =
      (dismissalMode === 'pilon' && statutoryNoticeDays > 0) ||
      (dismissalMode === 'worked' && contractualNoticeDays < statutoryNoticeDays);

    const latestSafeWorkedNoticeDate = addDays(lastSafeEdtDate, -workedNoticeDays);
    const latestSafePilonDate = addDays(lastSafeEdtDate, -pilonStatutoryDays);
    const latestSafeNoticeDate =
      dismissalMode === 'pilon' ? latestSafePilonDate : latestSafeWorkedNoticeDate;

    const recommendedReviewDate = addDays(latestSafeNoticeDate, -reviewBufferDays);

    // Remaining days relative to asOfDate
    const daysUntilProtection = diffDays(asOfDate, protectionDate);
    const daysUntilNoticeCutoff = diffDays(asOfDate, latestSafeNoticeDate);
    const daysUntilReviewDate = diffDays(asOfDate, recommendedReviewDate);
    const daysEmployed = Math.max(0, diffDays(startDate, asOfDate));

    // Traffic-light status classification
    let statusCode;
    let statusLabel;
    let statusSeverity; // danger | amber | brand | green
    let actionHeadline;

    if (asOfDate >= protectionDate) {
      statusCode = 'PROTECTED';
      statusLabel = 'Protected (6m+ Reached)';
      statusSeverity = 'danger';
      actionHeadline =
        '6-month ordinary unfair dismissal cliff already crossed. Any dismissal now requires a fair statutory reason and full ACAS-compliant procedure.';
    } else if (daysUntilNoticeCutoff < 0) {
      statusCode = 'OVERDUE_NOTICE';
      statusLabel = 'Notice Cutoff Passed';
      statusSeverity = 'danger';
      actionHeadline =
        'Notice cutoff already missed: issuing notice today plus statutory/contractual notice pushes EDT onto or past the 6-month protection date.';
    } else if (daysUntilNoticeCutoff <= 14) {
      statusCode = 'CRITICAL';
      statusLabel = 'Critical (≤14 Days)';
      statusSeverity = 'danger';
      actionHeadline = `Urgent: only ${daysUntilNoticeCutoff} day${daysUntilNoticeCutoff === 1 ? '' : 's'} left before the latest safe notice cutoff (${formatUkDate(latestSafeNoticeDate)}). Hold probation review immediately.`;
    } else if (daysUntilNoticeCutoff <= 30) {
      statusCode = 'WARNING';
      statusLabel = 'Warning (≤30 Days)';
      statusSeverity = 'amber';
      actionHeadline = `Action required soon: ${daysUntilNoticeCutoff} days left to latest safe notice cutoff (${formatUkDate(latestSafeNoticeDate)}). Book formal probation review now.`;
    } else if (daysUntilNoticeCutoff <= 60) {
      statusCode = 'WATCH';
      statusLabel = 'Watch (≤60 Days)';
      statusSeverity = 'brand';
      actionHeadline = `Review approaching: ${daysUntilNoticeCutoff} days until notice cutoff. Schedule manager scorecard check before ${formatUkDate(recommendedReviewDate)}.`;
    } else {
      statusCode = 'SAFE';
      statusLabel = 'Safe (>60 Days)';
      statusSeverity = 'green';
      actionHeadline = `Comfortable runway: ${daysUntilNoticeCutoff} days until notice cutoff. Add 60/30/14-day reminders to your calendar.`;
    }

    // Build human-readable notice explanation
    const contractualLabel =
      contractualNoticeUnit === 'weeks'
        ? `${contractualNoticeValue} week${contractualNoticeValue === 1 ? '' : 's'} (${contractualNoticeDays}d)`
        : `${contractualNoticeDays} day${contractualNoticeDays === 1 ? '' : 's'}`;

    let noticeExplanation;
    if (dismissalMode === 'pilon') {
      noticeExplanation =
        contractualNoticeDays > statutoryNoticeDays
          ? `PILON mode: ERA s.97(2) still adds the ${statutoryNoticeDays}-day statutory minimum notice to EDT (even with immediate payment in lieu). Only rely on PILON if your contract contains an express PILON clause; otherwise worked notice (${workedNoticeDays}d) moves the cutoff earlier to ${formatUkDate(latestSafeWorkedNoticeDate)}.`
          : `PILON / Immediate Dismissal mode: under ERA s.97(2), the ${statutoryNoticeDays}-day statutory minimum notice is still added to continuous service when computing EDT.`;
    } else if (contractualNoticeDays < statutoryNoticeDays) {
      noticeExplanation = `Contractual notice (${contractualLabel}) is below UK statutory minimum (1 week / 7 days after 1 month's service), so the 7-day statutory floor under ERA s.86 & s.97(2) governs the cutoff.`;
    } else {
      noticeExplanation = `Worked notice mode: ${workedNoticeDays} days (${contractualLabel}) deducted from last safe EDT (${formatUkDate(lastSafeEdtDate)}).`;
    }

    // Month-end / leap year awareness flag
    const startParts = isoToParts(startDate);
    const annivParts = isoToParts(sixMonthAnniversaryDate);
    const monthEndClamped = startParts.day !== annivParts.day;

    return {
      valid: true,
      inputs: {
        startDate,
        asOfDate,
        noticeValue: contractualNoticeValue,
        noticeUnit: contractualNoticeUnit,
        contractualNoticeDays,
        reviewBufferDays,
        dismissalMode,
      },
      dates: {
        startDate,
        asOfDate,
        oneMonthCompletionDate,
        sixMonthAnniversaryDate,
        rawSixMonthCompletionDate,
        protectionDate,
        writtenReasonsDate: protectionDate,
        lastSafeEdtDate,
        latestSafeWorkedNoticeDate,
        latestSafePilonDate,
        latestSafeNoticeDate,
        recommendedReviewDate,
      },
      metrics: {
        daysEmployed,
        statutoryNoticeDays,
        workedNoticeDays,
        effectiveNoticeDays,
        daysUntilProtection,
        daysUntilNoticeCutoff,
        daysUntilReviewDate,
      },
      flags: {
        isPreJuly2026Transition,
        transitionCohort,
        statutoryFloorApplied,
        monthEndClamped,
        within14Days: daysUntilNoticeCutoff <= 14,
        within30Days: daysUntilNoticeCutoff <= 30,
        within60Days: daysUntilNoticeCutoff <= 60,
        within90Days: daysUntilNoticeCutoff <= 90,
      },
      status: {
        code: statusCode,
        label: statusLabel,
        severity: statusSeverity,
        actionHeadline,
        transitionNote,
        noticeExplanation,
        contractualLabel,
      },
    };
  }

  /**
   * Calculate estimated monthly & 12-month GBP spend for each UK HR software provider.
   */
  function estimateHrSoftwareCosts(providers, headcount, includeVat) {
    const staff = Math.round(clampNumber(headcount, 1, 500, 15));
    const vatMultiplier = includeVat ? 1.2 : 1.0;

    return (providers || []).map((p) => {
      let monthlyExVat = 0;
      let tierUsed = p.planLabel || '';
      let isEstimate = p.pricingModel === 'quote_est';

      if (p.pricingModel === 'tiered') {
        const tier = (p.tiers || []).find((t) => staff <= t.maxStaff);
        if (tier) {
          monthlyExVat = tier.monthlyGbp;
          tierUsed = tier.label;
        } else {
          const top = p.tiers[p.tiers.length - 1];
          monthlyExVat = top.monthlyGbp + (staff - top.maxStaff) * (p.pepmOverMax || 1.5);
          tierUsed = `250+ custom (${staff} staff)`;
          isEstimate = true;
        }
      } else if (p.pricingModel === 'freemium_hr') {
        if (staff <= (p.freeDirectLimit || 200)) {
          monthlyExVat = 0;
          tierUsed = `Deel HR Free (up to ${p.freeDirectLimit || 200} direct UK staff)`;
        } else {
          monthlyExVat = (staff - (p.freeDirectLimit || 200)) * (p.pepmOverLimit || 5);
          tierUsed = `Deel HR Paid (${staff} staff)`;
        }
      } else {
        const raw = staff * (p.pepmGbp || 5);
        monthlyExVat = Math.max(p.minMonthlyGbp || 0, raw);
      }

      const monthlyGbp = Math.round(monthlyExVat * vatMultiplier * 100) / 100;
      const annualGbp = Math.round(monthlyGbp * 12 * 100) / 100;

      return {
        ...p,
        staffCount: staff,
        tierUsed,
        isEstimate,
        includeVat: Boolean(includeVat),
        monthlyExVat: Math.round(monthlyExVat * 100) / 100,
        monthlyGbp,
        annualGbp,
      };
    });
  }

  return {
    LAW_EFFECTIVE_DATE,
    PRE_JULY_TRANSITION_CUTOFF,
    isLeapYear,
    daysInMonth,
    parseFlexibleDate,
    addDays,
    diffDays,
    addCalendarMonths,
    formatUkDate,
    todayLocalIso,
    resolveContractualNoticeDays,
    evaluateProbationRisk,
    estimateHrSoftwareCosts,
  };
});
