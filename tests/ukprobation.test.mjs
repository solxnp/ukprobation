import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Config = require('../data/config.js');
const Engine = require('../assets/js/probation-engine.js');
const Roster = require('../assets/js/roster-tools.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Month-end and leap-year boundaries compute exact day-before-6-month-anniversary dates without JS overflow', () => {
  // 2026-08-31 + 6m => clamped 2027-02-28 (non-leap) => day before = 2027-02-27
  const aug31NonLeap = Engine.evaluateProbationRisk({
    startDate: '2026-08-31',
    asOfDate: '2027-01-15',
    noticeValue: 1,
    noticeUnit: 'weeks',
    reviewBufferDays: 14,
  });
  assert.equal(aug31NonLeap.valid, true);
  assert.equal(aug31NonLeap.dates.sixMonthAnniversaryDate, '2027-02-28');
  assert.equal(aug31NonLeap.dates.protectionDate, '2027-02-27');
  assert.equal(aug31NonLeap.dates.lastSafeEdtDate, '2027-02-26');
  assert.equal(aug31NonLeap.dates.latestSafeNoticeDate, '2027-02-19');
  assert.equal(aug31NonLeap.dates.recommendedReviewDate, '2027-02-05');
  assert.equal(aug31NonLeap.flags.monthEndClamped, true);

  // 2027-08-31 + 6m => clamped 2028-02-29 (leap year!) => day before = 2028-02-28
  const aug31Leap = Engine.evaluateProbationRisk({
    startDate: '2027-08-31',
    asOfDate: '2027-11-01',
    noticeValue: 1,
    noticeUnit: 'weeks',
  });
  assert.equal(aug31Leap.dates.sixMonthAnniversaryDate, '2028-02-29');
  assert.equal(aug31Leap.dates.protectionDate, '2028-02-28');
  assert.equal(aug31Leap.dates.lastSafeEdtDate, '2028-02-27');
  assert.equal(aug31Leap.dates.latestSafeNoticeDate, '2028-02-20');

  // 2026-09-01 + 6m => 2027-03-01 => day before = 2027-02-28 (non-leap)
  const sep1NonLeap = Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2027-01-01' });
  assert.equal(sep1NonLeap.dates.protectionDate, '2027-02-28');
  assert.equal(sep1NonLeap.dates.lastSafeEdtDate, '2027-02-27');
  assert.equal(sep1NonLeap.dates.latestSafeNoticeDate, '2027-02-20');

  // 2027-09-01 + 6m => 2028-03-01 => day before = 2028-02-29 (leap year!)
  const sep1Leap = Engine.evaluateProbationRisk({ startDate: '2027-09-01', asOfDate: '2027-10-01' });
  assert.equal(sep1Leap.dates.protectionDate, '2028-02-29');

  // 2027-03-31 + 6m => clamped 2027-09-30 => day before = 2027-09-29
  const mar31 = Engine.evaluateProbationRisk({ startDate: '2027-03-31', asOfDate: '2027-05-01' });
  assert.equal(mar31.dates.sixMonthAnniversaryDate, '2027-09-30');
  assert.equal(mar31.dates.protectionDate, '2027-09-29');

  // Reject impossible calendar dates
  assert.equal(Engine.parseFlexibleDate('2027-02-29'), null);
  assert.equal(Engine.parseFlexibleDate('2028-02-29'), '2028-02-29');
  assert.equal(Engine.parseFlexibleDate('31/08/2026'), '2026-08-31');
  assert.equal(Engine.evaluateProbationRisk({ startDate: '2027-02-29' }).valid, false);
});

test('2026-07-01 transition cohort flags pre-July 2026 hires as immediately protected on 2027-01-01', () => {
  // Pre-1 July 2026 hire
  const preJul = Engine.evaluateProbationRisk({
    startDate: '2026-05-15',
    asOfDate: '2027-01-01',
    noticeValue: 1,
    noticeUnit: 'weeks',
  });
  assert.equal(preJul.flags.isPreJuly2026Transition, true);
  assert.equal(preJul.flags.transitionCohort, 'PRE_JULY_2026_DIRECT_2027');
  assert.equal(preJul.dates.protectionDate, '2027-01-01');
  assert.equal(preJul.status.code, 'PROTECTED');

  // Exact 1 July 2026 hire -> raw 6m completion 2026-12-31, protected on 2027-01-01
  const jul1 = Engine.evaluateProbationRisk({ startDate: '2026-07-01', asOfDate: '2027-01-01' });
  assert.equal(jul1.dates.rawSixMonthCompletionDate, '2026-12-31');
  assert.equal(jul1.dates.protectionDate, '2027-01-01');
  assert.equal(jul1.status.code, 'PROTECTED');

  // Exact 2 July 2026 hire -> 6m completion lands directly on 2027-01-01
  const jul2 = Engine.evaluateProbationRisk({ startDate: '2026-07-02', asOfDate: '2026-12-20' });
  assert.equal(jul2.dates.protectionDate, '2027-01-01');
  assert.equal(jul2.dates.lastSafeEdtDate, '2026-12-31');
  assert.equal(jul2.dates.latestSafeNoticeDate, '2026-12-24');
  assert.equal(jul2.status.code, 'CRITICAL');

  // 3 July 2026 hire -> standard 6m date 2027-01-02
  const jul3 = Engine.evaluateProbationRisk({ startDate: '2026-07-03', asOfDate: '2027-01-01' });
  assert.equal(jul3.dates.protectionDate, '2027-01-02');
  assert.equal(jul3.status.code, 'OVERDUE_NOTICE');

  // Legacy 2+ year employee already protected prior to 2027
  const legacy = Engine.evaluateProbationRisk({ startDate: '2024-06-01', asOfDate: '2027-01-01' });
  assert.equal(legacy.flags.transitionCohort, 'LEGACY_2YR_ALREADY_PROTECTED');
  assert.equal(legacy.dates.protectionDate, '2026-05-31');
  assert.equal(legacy.status.code, 'PROTECTED');
});

test('ERA s.97(2) PILON trap always enforces 7-day statutory notice floor, while worked notice respects longer contractual periods', () => {
  // 0-day contractual notice in worked mode still floored at 7 days statutory minimum
  const zeroContract = Engine.evaluateProbationRisk({
    startDate: '2026-09-01',
    asOfDate: '2027-01-10',
    noticeValue: 0,
    noticeUnit: 'days',
    dismissalMode: 'worked',
  });
  assert.equal(zeroContract.metrics.statutoryNoticeDays, 7);
  assert.equal(zeroContract.metrics.effectiveNoticeDays, 7);
  assert.equal(zeroContract.flags.statutoryFloorApplied, true);
  assert.equal(zeroContract.dates.latestSafeNoticeDate, '2027-02-20');

  // PILON mode with 0-day notice STILL adds 7 statutory days (ERA s.97(2))
  const pilonZero = Engine.evaluateProbationRisk({
    startDate: '2026-09-01',
    asOfDate: '2027-02-22',
    noticeValue: 0,
    noticeUnit: 'days',
    dismissalMode: 'pilon',
  });
  assert.equal(pilonZero.metrics.effectiveNoticeDays, 7);
  assert.equal(pilonZero.dates.latestSafeNoticeDate, '2027-02-20');
  // Firing on 22 Feb + 7d = 1 Mar >= 28 Feb cliff -> OVERDUE_NOTICE!
  assert.equal(pilonZero.status.code, 'OVERDUE_NOTICE');
  assert.equal(pilonZero.metrics.daysUntilNoticeCutoff, -2);

  // 4-week (28-day) contractual notice in worked mode vs PILON mode
  const worked4w = Engine.evaluateProbationRisk({
    startDate: '2026-09-01',
    asOfDate: '2027-01-10',
    noticeValue: 4,
    noticeUnit: 'weeks',
    dismissalMode: 'worked',
    reviewBufferDays: 14,
  });
  assert.equal(worked4w.metrics.effectiveNoticeDays, 28);
  assert.equal(worked4w.dates.latestSafeNoticeDate, '2027-01-30');
  assert.equal(worked4w.dates.recommendedReviewDate, '2027-01-16');
  assert.equal(worked4w.dates.latestSafePilonDate, '2027-02-20');

  const pilon4w = Engine.evaluateProbationRisk({
    startDate: '2026-09-01',
    asOfDate: '2027-01-10',
    noticeValue: 4,
    noticeUnit: 'weeks',
    dismissalMode: 'pilon',
  });
  assert.equal(pilon4w.metrics.effectiveNoticeDays, 7);
  assert.equal(pilon4w.dates.latestSafeNoticeDate, '2027-02-20');
  assert.equal(pilon4w.dates.latestSafeWorkedNoticeDate, '2027-01-30');
});

test('Traffic-light status bands classify Critical <=14d, Warning <=30d, Watch <=60d, Safe >60d accurately', () => {
  // Start 2026-09-01 -> latestSafeNoticeDate = 2027-02-20 (1w notice)
  assert.equal(
    Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2027-02-06' }).status.code,
    'CRITICAL'
  ); // 14d
  assert.equal(
    Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2027-02-05' }).status.code,
    'WARNING'
  ); // 15d
  assert.equal(
    Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2027-01-21' }).status.code,
    'WARNING'
  ); // 30d
  assert.equal(
    Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2027-01-20' }).status.code,
    'WATCH'
  ); // 31d
  assert.equal(
    Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2026-12-22' }).status.code,
    'WATCH'
  ); // 60d
  assert.equal(
    Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2026-12-21' }).status.code,
    'SAFE'
  ); // 61d
});

test('CSV formula injection neutralization escapes = + - @ \\t \\r directly and with leading whitespace', () => {
  assert.equal(Roster.safeCsvCell('=SUM(A1:A5)'), "'=SUM(A1:A5)");
  assert.equal(Roster.safeCsvCell('+1+1'), "'+1+1");
  assert.equal(Roster.safeCsvCell('-2+3'), "'-2+3");
  assert.equal(Roster.safeCsvCell('@SUM(1,2)'), `"'@SUM(1,2)"`);
  assert.equal(Roster.safeCsvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(Roster.safeCsvCell('\t=cmd'), "'\t=cmd");
  assert.equal(Roster.safeCsvCell('\tAlice'), "'\tAlice");
  assert.equal(Roster.safeCsvCell('\r=1+1'), `"'` + `\r=1+1"`);
  assert.equal(Roster.safeCsvCell('   =HYPERLINK("http://evil")'), `"'   =HYPERLINK(""http://evil"")"`);
  assert.equal(Roster.safeCsvCell('  +cmd|calc'), "'  +cmd|calc");
  assert.equal(Roster.safeCsvCell(' -10'), "' -10");
  assert.equal(Roster.safeCsvCell('Normal UK Employee'), 'Normal UK Employee');
  assert.equal(Roster.safeCsvCell('Smith, Jane'), '"Smith, Jane"');
});

test('Bulk CSV scanner auto-detects columns, parses UK DD/MM/YYYY dates, handles invalid rows, and exports safe CSV', () => {
  const rawCsv = [
    'Staff Name,Hire Date,Probation Notice,Team',
    '"=EVIL(1,2)",11/05/2026,1 week,"Ops, UK"',
    '  +Bob Jones,2026-08-31,14 days,Sales',
    'Bad Date Person,2027-02-29,1,Finance',
  ].join('\n');

  const scan = Roster.scanRosterCsv(rawCsv, { asOfDate: '2027-01-15' });
  assert.equal(scan.ok, true);
  assert.equal(scan.employees.length, 2);
  assert.equal(scan.invalidRows.length, 1);
  assert.equal(scan.invalidRows[0].name, 'Bad Date Person');

  const exportedCsv = Roster.buildRosterAlertCsv(scan.employees);
  assert.ok(exportedCsv.startsWith('\uFEFF'));
  assert.ok(exportedCsv.includes(`"'=EVIL(1,2)"`), 'Formula payload in name must be neutralized');
  assert.ok(exportedCsv.includes("'+Bob Jones"), 'Plus-prefixed payload must be neutralized');
  assert.equal(exportedCsv.includes('\n+Bob Jones'), false, 'Raw unescaped + payload must never appear');

  // Sample UK SME roster covers all 10 staff cleanly
  const sampleCsv = Roster.generateSampleUkRosterCsv('2027-01-15');
  const sampleScan = Roster.scanRosterCsv(sampleCsv, { asOfDate: '2027-01-15' });
  assert.equal(sampleScan.ok, true);
  assert.equal(sampleScan.employees.length, 10);
  assert.ok(sampleScan.summary.protectedOrMissed >= 2);
  assert.ok(sampleScan.summary.critical14 >= 1);
  assert.ok(sampleScan.summary.warning30 >= 1);
  assert.ok(sampleScan.summary.safeOver90 >= 1);
});

test('P0 regression: safeExternalUrl preserves empty fallback and resolveToolkitCta switches cleanly between placeholder and live Creem checkout', () => {
  assert.equal(Roster.safeExternalUrl('', ''), '');
  assert.equal(Roster.safeExternalUrl('javascript:alert(1)', ''), '');
  assert.equal(Roster.safeExternalUrl('https://creem.io/checkout/pack', ''), 'https://creem.io/checkout/pack');
  assert.equal(Roster.safeExternalUrl('', undefined), '#');

  // Current default config uses empty checkoutUrl -> placeholder mode
  assert.deepEqual(Roster.resolveToolkitCta(Config.toolkitProduct), { mode: 'placeholder', url: '' });
  assert.deepEqual(Roster.resolveToolkitCta({ checkoutUrl: 'javascript:void(0)' }), { mode: 'placeholder', url: '' });
  assert.deepEqual(Roster.resolveToolkitCta({ checkoutUrl: 'https://www.creem.io/checkout/ukprobation-pack' }), {
    mode: 'live',
    url: 'https://www.creem.io/checkout/ukprobation-pack',
  });
});

test('P1 regression: compact notice suffixes (14d, 2w, 1mo) parse accurately even when column header uses opposite default unit', () => {
  assert.deepEqual(Roster.parseNoticeField('14d', 'weeks'), { value: 14, unit: 'days' });
  assert.deepEqual(Roster.parseNoticeField('2w', 'days'), { value: 2, unit: 'weeks' });
  assert.deepEqual(Roster.parseNoticeField('1mo', 'weeks'), { value: 30, unit: 'days' });
  assert.deepEqual(Roster.parseNoticeField('3wks', 'days'), { value: 3, unit: 'weeks' });
  assert.deepEqual(Roster.parseNoticeField('10', 'days'), { value: 10, unit: 'days' });

  const csvWeeksHeader = 'Employee Name,Start Date,Notice Weeks\nAlice,2026-09-01,14d';
  const scan1 = Roster.scanRosterCsv(csvWeeksHeader, { asOfDate: '2027-01-15' });
  assert.equal(scan1.employees[0].evaluation.metrics.effectiveNoticeDays, 14);

  const csvDaysHeader = 'Employee Name,Start Date,Notice Days\nBob,2026-09-01,2w';
  const scan2 = Roster.scanRosterCsv(csvDaysHeader, { asOfDate: '2027-01-15' });
  assert.equal(scan2.employees[0].evaluation.metrics.effectiveNoticeDays, 14);
});

test('P1 regression: CSV column auto-detection prioritises exact name columns over Employee ID or Department Name', () => {
  const cols1 = Roster.detectColumns(['Employee ID', 'Employee Name', 'Start Date', 'Department']);
  assert.equal(cols1.nameIdx, 1);
  assert.equal(cols1.startDateIdx, 2);
  assert.equal(cols1.departmentIdx, 3);

  const cols2 = Roster.detectColumns(['Department Name', 'Employee Name', 'Hire Date']);
  assert.equal(cols2.nameIdx, 1);
  assert.equal(cols2.departmentIdx, 0);
  assert.equal(cols2.startDateIdx, 2);

  const csv = [
    'Employee ID,Department Name,Employee Name,Start Date',
    'EMP-001,Engineering,Priya Sharma,2026-09-01',
  ].join('\n');
  const scan = Roster.scanRosterCsv(csv, { asOfDate: '2027-01-15' });
  assert.equal(scan.employees[0].name, 'Priya Sharma');
  assert.equal(scan.employees[0].department, 'Engineering');
});

test('P1 regression: app.js clears stale state on invalid date and guards FileReader with error handler and sequence token', () => {
  const appSrc = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
  assert.ok(appSrc.includes('state.activeEmployee.evaluation = null'), 'Invalid date branch must clear evaluation');
  assert.ok(appSrc.includes('btnSingleIcs.disabled = true'), 'Invalid date branch must disable ICS button');
  assert.ok(appSrc.includes('reader.onerror ='), 'FileReader must handle read errors');
  assert.ok(appSrc.includes('if (token !== csvReadSeq) return;'), 'FileReader must guard stale async writes');
});

test('RFC 5545 .ics calendar generator emits 60/30/14-day + cutoff + cliff events with <=75 octet lines', () => {
  const ev = Engine.evaluateProbationRisk({
    startDate: '2026-10-01',
    asOfDate: '2027-01-01',
    noticeValue: 1,
    noticeUnit: 'weeks',
  });
  const ics = Roster.buildProbationIcsCalendar([
    {
      name: 'François O’Connor-MacPherson, Senior Operations Lead (UK & Ireland)',
      department: 'Engineering; Quality & Compliance',
      evaluation: ev,
    },
  ]);

  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nEND:VCALENDAR\r\n$/);
  // 5 events: 60d, 30d, 14d, cutoff, 6m cliff
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 5);
  assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 5);
  // Verify exact protection cliff DTSTART/DTEND (2026-10-01 + 6m = 2027-04-01 -> day before = 2027-03-31)
  assert.match(ics, /DTSTART;VALUE=DATE:20270331\r\nDTEND;VALUE=DATE:20270401/);
  // Verify CRLF only (no lone LF)
  assert.equal(/(?<!\r)\n/.test(ics), false, 'ICS must use CRLF line endings exclusively');

  const encoder = new TextEncoder();
  for (const line of ics.split('\r\n')) {
    assert.ok(encoder.encode(line).length <= 75, `ICS line exceeds 75 UTF-8 octets: ${line}`);
  }
});

test('All 4 ACAS operational letter templates render dynamically with non-legal disclaimers', () => {
  const ev = Engine.evaluateProbationRisk({ startDate: '2026-09-01', asOfDate: '2027-01-15' });
  assert.equal(Config.letterTemplates.length, 4);

  for (const tpl of Config.letterTemplates) {
    const out = Roster.renderOperationalLetter(tpl, {
      employeeName: 'Hannah Brooks',
      department: 'Customer Ops',
      companyName: 'Thames Widget Ltd',
      managerName: 'David Patel',
      evaluation: ev,
    });
    assert.ok(out.subject.includes('Hannah Brooks'));
    assert.ok(out.body.includes('Hannah Brooks'));
    assert.ok(out.body.includes('Thames Widget Ltd'));
    assert.ok(out.body.includes('NOT LEGAL ADVICE'));
    assert.equal(/\{\{\w+\}\}/.test(out.body), false, `Unreplaced token in ${tpl.id}`);
  }

  const extTpl = Config.letterTemplates.find((t) => t.id === 'extension');
  const extOut = Roster.renderOperationalLetter(extTpl, { employeeName: 'Hannah Brooks', evaluation: ev });
  assert.match(extOut.body, /does NOT extend or pause the statutory 6-month/i);
});

test('Centralized config models all 6 UK HR software providers with GBP pricing & sponsored links', () => {
  assert.equal(Config.hrSoftware.length, 6);
  const expectedIds = ['breathehr', 'charliehr', 'factorial', 'employment-hero', 'brighthr', 'deel'];
  assert.deepEqual(Config.hrSoftware.map((p) => p.id), expectedIds);

  const quotesIncVat = Engine.estimateHrSoftwareCosts(Config.hrSoftware, 15, true);
  const quotesExVat = Engine.estimateHrSoftwareCosts(Config.hrSoftware, 15, false);

  const breatheInc = quotesIncVat.find((q) => q.id === 'breathehr');
  const breatheEx = quotesExVat.find((q) => q.id === 'breathehr');
  assert.equal(breatheEx.monthlyGbp, 42);
  assert.equal(breatheInc.monthlyGbp, 50.4);

  const deel15 = quotesIncVat.find((q) => q.id === 'deel');
  assert.equal(deel15.monthlyGbp, 0);

  for (const p of Config.hrSoftware) {
    assert.equal(p.isSponsored, true);
    assert.match(p.url, /^https:\/\//);
  }
});

test('All 11 generated HTML pages have zero broken internal links, zero external runtime dependencies, strict CSP, sister links, and valid sitemap/robots/CNAME', () => {
  assert.equal(fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim(), 'ukprobation.solxkit.com');
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  assert.ok(robots.includes('https://ukprobation.solxkit.com/sitemap.xml'));

  const headers = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8');
  assert.ok(headers.includes('Content-Security-Policy:'));
  assert.ok(headers.includes('X-Frame-Options: DENY'));
  assert.ok(headers.includes('X-Content-Type-Options: nosniff'));

  const expectedPages = [
    'index.html',
    'methodology.html',
    'disclosure.html',
    'guides/uk-6-month-probation-cliff-2027-guide.html',
    'guides/pilon-statutory-notice-trap-era-s97.html',
    'guides/2026-h2-hires-transition-checklist.html',
    'guides/probation-extension-vs-statutory-6-month-limit.html',
    'guides/day-one-rights-acas-fair-probation-process.html',
    'compare/brighthr-vs-breathehr-vs-employment-hero.html',
    'compare/charliehr-vs-factorial-vs-breathehr.html',
    'compare/deel-vs-employment-hero-uk-remote-teams.html',
  ];

  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const locs = sitemap.match(/<loc>https:\/\/ukprobation\.solxkit\.com\/[^<]*<\/loc>/g) || [];
  assert.equal(locs.length, expectedPages.length);

  for (const rel of expectedPages) {
    const absPath = path.join(ROOT, rel);
    assert.ok(fs.existsSync(absPath), `Missing page: ${rel}`);
    const html = fs.readFileSync(absPath, 'utf8');
    const pageDir = path.dirname(absPath);

    // CSP & no inline handlers/styles/scripts
    assert.ok(html.includes('http-equiv="Content-Security-Policy"'), `${rel} missing CSP meta`);
    assert.equal(/\sonclick=|\sonchange=|\soninput=|\sstyle="/i.test(html), false, `${rel} contains inline style/handler`);
    assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), false, `${rel} contains inline script`);
    assert.equal(/type="module"/i.test(html), false, `${rel} must use classic defer scripts for file:// compatibility`);

    // Zero external runtime assets (script/stylesheet/img)
    assert.equal(/<script[^>]+src="https?:\/\//i.test(html), false, `${rel} loads external script`);
    assert.equal(/<link[^>]+rel="stylesheet"[^>]+href="https?:\/\//i.test(html), false, `${rel} loads external CSS`);

    // Sister UK compliance links in footer
    assert.ok(html.includes('https://ukmtd.solxkit.com/'), `${rel} missing UKMTDCalc sister link`);
    assert.ok(html.includes('https://ukbik.solxkit.com/'), `${rel} missing UKBIKCalc sister link`);

    // Verify every relative href and src resolves to a real local file
    const assetMatches = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)];
    for (const m of assetMatches) {
      const target = m[1];
      if (/^(https?:|mailto:|#)/i.test(target)) continue;
      const cleanTarget = target.split('#')[0].split('?')[0];
      if (!cleanTarget) continue;
      const resolved = path.resolve(pageDir, cleanTarget);
      assert.ok(fs.existsSync(resolved), `Broken relative link "${target}" in ${rel} -> ${resolved}`);
    }

    // Verify every HR software affiliate anchor tag carries rel="sponsored noopener noreferrer"
    const anchorMatches = [...html.matchAll(/<a\s+[^>]*href="(https?:\/\/[^"]+)"[^>]*>/gi)];
    for (const a of anchorMatches) {
      const fullTag = a[0];
      const href = a[1];
      if (/breathehr\.com|charliehr\.com|factorialhr\.co\.uk|employmenthero\.com|brighthr\.com|deel\.com/i.test(href)) {
        assert.ok(
          /rel="[^"]*sponsored[^"]*"/i.test(fullTag) &&
            /rel="[^"]*noopener[^"]*"/i.test(fullTag) &&
            /rel="[^"]*noreferrer[^"]*"/i.test(fullTag),
          `Affiliate link missing sponsored/noopener/noreferrer in ${rel}: ${fullTag}`
        );
      }
    }
  }
});
