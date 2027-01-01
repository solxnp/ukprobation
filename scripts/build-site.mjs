#!/usr/bin/env node
/**
 * Static SEO Site Builder for UKProbationCheck (https://ukprobation.solxkit.com).
 * Generates 11 static HTML pages + sitemap.xml from data/config.js and assets/js/probation-engine.js.
 * Works identically under HTTP(S) and offline file:// with zero external runtime dependencies.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Config = require('../data/config.js');
const Engine = require('../assets/js/probation-engine.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = Config.site.siteUrl.replace(/\/+$/, '');
const LAST_VERIFIED = Config.site.lastVerified;

const CSP_META =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

const GUIDE_PAGES = [
  {
    slug: 'uk-6-month-probation-cliff-2027-guide',
    eyebrow: '1 January 2027 Law',
    title: 'UK 6-Month Unfair Dismissal Cliff (1 January 2027): Complete Employer & HR Guide',
    desc: 'From 1 January 2027, ordinary unfair dismissal protection drops from 2 years to 6 months, compensation becomes uncapped, and written reasons apply at 6 months. Here is what UK SMEs must change.',
    sections: [
      {
        heading: 'What Changed on 1 January 2027 Under the Employment Rights Act',
        body: 'From 1 January 2027, three interlocking changes transform how every UK employer manages new hires: (1) the qualifying period for ordinary unfair dismissal drops from 2 years down to 6 months of continuous employment; (2) the statutory cap on compensatory awards for ordinary unfair dismissal is removed; and (3) the qualifying period to request a statutory written statement of reasons for dismissal (ERA s.92) also drops from 2 years to 6 months.',
      },
      {
        heading: 'Why Traditional 6-Month Probation Periods Are Now a Legal Trap',
        body: 'For decades, UK SMEs put new staff on a 6-month probation and booked a casual review during week 25 or 26. Under the 1 January 2027 rules, holding a probation review at 6 months is already too late: an employee completes 6 months of continuous service on the day before their 6-month anniversary, and statutory notice under ERA s.97(2) extends their Effective Date of Termination (EDT) by at least 1 week even if you pay in lieu of notice.',
      },
      {
        heading: 'Restructuring Probation Reviews to Month 3 & Month 4.5',
        body: 'Best-practice UK employers now run a formal midpoint check-in at month 3 and a decisive probation review at month 4.5 (leaving at least 14 days of review and appeal buffer before the latest safe notice cutoff). Always audit Day-One statutory protections—discrimination, pregnancy/maternity, whistleblowing, and health & safety—before taking any dismissal decision.',
      },
    ],
  },
  {
    slug: 'pilon-statutory-notice-trap-era-s97',
    eyebrow: 'ERA s.97(2) PILON Trap',
    title: 'The PILON & Statutory Notice Trap (ERA 1996 s.97(2)): Why Instant Firing at Month 5.8 Fails',
    desc: 'Paying in lieu of notice (PILON) or dismissing without notice does NOT stop the statutory 1-week notice clock from pushing an employee over the 6-month unfair dismissal threshold.',
    sections: [
      {
        heading: 'How ERA 1996 Section 97(2) Extends the Effective Date of Termination',
        body: 'Under section 86(1) of the Employment Rights Act 1996, any employee with at least 1 month of continuous service is entitled to a minimum of 1 week (7 calendar days) of statutory notice. Under section 97(2), if an employer dismisses with immediate effect—whether with Payment in Lieu of Notice (PILON) or no notice at all—the law artificially adds that statutory 1-week notice period onto the termination date when calculating whether the employee meets the 6-month unfair dismissal qualifying period.',
      },
      {
        heading: 'Worked Example: The 1 September Starter Dismissed on 22 February',
        body: 'Suppose an employee starts on 1 September 2026. Their 6-month anniversary is 1 March 2027, meaning they complete 6 months of continuous service on 28 February 2027. If a manager terminates them with immediate PILON on 22 February 2027 thinking they are 6 days safe, ERA s.97(2) adds 7 days of statutory notice—moving their statutory EDT to 1 March 2027 and qualifying them for uncapped ordinary unfair dismissal.',
      },
      {
        heading: 'Contractual Notice Longer Than 1 Week (Worked vs Express PILON Clause)',
        body: 'If an employee has a 4-week (28-day) contractual probation notice period and works out their notice, you must serve notice at least 28 days before the last safe EDT. Section 97(2) only adds statutory minimum notice (7 days), not extra contractual notice—but you can only lawfully terminate immediately with PILON if the written employment contract contains an express PILON clause. Otherwise, dismissing without working contractual notice risks a wrongful dismissal breach of contract claim.',
      },
    ],
  },
  {
    slug: '2026-h2-hires-transition-checklist',
    eyebrow: '2026 H2 Transition',
    title: '2026 H2 Hires Transition Checklist: Who Gained Immediate Protection on 1 January 2027?',
    desc: 'Exact breakdown of UK staff hired before 1 July 2026 versus 1 July–31 December 2026, plus how to audit your full team CSV locally in 60 seconds.',
    sections: [
      {
        heading: 'Pre-1 July 2026 Hires: Protected Immediately on 1 January 2027',
        body: 'The 1 January 2027 reform applies to every dismissal whose Effective Date of Termination (including statutory notice extension) falls on or after 1 January 2027. Any employee who started before 1 July 2026 already exceeded 6 months of continuous service on 1 January 2027 and stepped straight into full uncapped ordinary unfair dismissal protection overnight.',
      },
      {
        heading: '1 July 2026 to 31 December 2026 Hires: Rolling Monthly Cliff Wave',
        body: 'Staff hired in the second half of 2026 hit their 6-month cliff sequentially across January to June 2027. Watch month-end starters closely: an employee starting on 31 August 2026 reaches their clamped 6-month anniversary on 28 February 2027 (non-leap year) and completes 6 months on 27 February 2027—not March 2.',
      },
      {
        heading: '60-Second Zero-Upload Roster Audit Workflow',
        body: 'Export Name, Start Date, Notice Weeks, and Department from your payroll or HR spreadsheet as CSV, drop it into UKProbationCheck’s local browser scanner, filter every employee inside the 14/30/60/90-day windows, and download a single RFC 5545 .ics calendar file for Outlook or Google Calendar.',
      },
    ],
  },
  {
    slug: 'probation-extension-vs-statutory-6-month-limit',
    eyebrow: 'Probation Extensions',
    title: 'Extending Probation Past 6 Months in 2027: Why Contractual Extensions Do Not Pause Statutory Rights',
    desc: 'Many UK managers assume extending a probation clause from 6 to 9 months delays unfair dismissal rights. It does not. Learn how contractual probation differs from ERA continuous service.',
    sections: [
      {
        heading: 'Contractual Probation vs Statutory Qualifying Period',
        body: 'A probationary period is purely a contractual term agreed between employer and employee (governing shorter notice, review checkpoints, or post-probation perks). Ordinary unfair dismissal protection is a statutory right governed solely by continuous employment length under the Employment Rights Act 1996. Extending a contractual probation from 6 months to 9 months NEVER pauses or extends the 6-month statutory clock.',
      },
      {
        heading: 'When Extending Probation Still Makes Practical Sense',
        body: 'Extending probation can still be useful if your initial probation period is 3 months and you extend by 6–8 weeks—leaving the extended end date safely inside month 5 before the notice cutoff. If you extend past 6 months, treat any subsequent termination as a full statutory dismissal requiring a potentially fair reason (capability or conduct) and a fair, documented ACAS procedure.',
      },
      {
        heading: 'Update Offer Letters & Employment Contracts Now',
        body: 'Review standard UK contract templates for 2027 hires: shorten default probations from 6 months to 3 or 4 months, confirm probation notice is aligned with statutory minimums, and verify whether an express PILON clause is drafted accurately.',
      },
    ],
  },
  {
    slug: 'day-one-rights-acas-fair-probation-process',
    eyebrow: 'Day-One Rights & ACAS',
    title: 'Day-One Dismissal Rights & ACAS-Aligned Probation Reviews (2027 UK Checklist)',
    desc: 'Being under 6 months’ service never gives a free pass to dismiss unfairly. Review Day-One statutory protections and fair ACAS probation steps before issuing any outcome letter.',
    sections: [
      {
        heading: 'Statutory Claims That Apply From Day One (Zero Qualifying Period)',
        body: 'Even if an employee has only worked for 2 weeks and falls well inside the 6-month window, UK employment tribunals can award uncapped compensation for automatically unfair or discriminatory dismissals from Day One. High-risk areas include protected characteristics under the Equality Act 2010 (age, disability, sex, race, religion, pregnancy/maternity, sexual orientation, gender reassignment, marriage/civil partnership), whistleblowing (protected disclosures), health & safety complaints, asserting statutory rights (such as National Minimum Wage or holiday pay), and family/parental leave.',
      },
      {
        heading: '4-Step ACAS-Aligned Fair Probation Process',
        body: '1) Set clear written role expectations and hold documented check-ins at 30 and 90 days. 2) Invite the employee in writing to a formal probation review with reasonable advance notice (48–72+ hours). 3) Listen openly to mitigating factors, health issues, or reasonable adjustment requests before making any final decision. 4) Confirm the outcome in writing with objective factual reasons and offer a prompt right of appeal.',
      },
      {
        heading: 'Document Everything Because Written Reasons Trigger at 6 Months',
        body: 'Because the qualifying period for requesting written reasons for dismissal (ERA s.92) also drops to 6 months on 1 January 2027—and because contemporaneous probation notes are your primary defence against Day-One discrimination allegations—always maintain concise, factual written records.',
      },
    ],
  },
];

const COMPARE_PAGES = [
  {
    slug: 'brighthr-vs-breathehr-vs-employment-hero',
    ids: ['breathehr', 'employment-hero', 'brighthr'],
    title: 'BrightHR vs BreatheHR vs Employment Hero (2027): Best UK HR Software for 6-Month Probation Tracking',
    desc: 'Side-by-side GBP pricing & probation workflow comparison of BreatheHR, Employment Hero UK, and BrightHR for 10, 25, and 50-person UK SMEs.',
    verdict: 'BreatheHR wins on predictable flat-tier GBP cost for 10–50 staff SMEs that already have clear HR processes. Employment Hero fits teams wanting HR onboarding, probation triggers, and HMRC payroll together. BrightHR costs more via custom quote, but stands out if you have no internal HR manager and want an optional 24/7 UK employment law advice line before dismissing anyone near the 6-month cliff.',
  },
  {
    slug: 'charliehr-vs-factorial-vs-breathehr',
    ids: ['charliehr', 'factorial', 'breathehr'],
    title: 'CharlieHR vs Factorial vs BreatheHR (2027): UK SME Probation & Onboarding Software Comparison',
    desc: 'Compare CharlieHR, Factorial UK, and BreatheHR on automated probation review reminders, review scorecards, and real GBP costs for UK startups and SMEs.',
    verdict: 'CharlieHR offers the cleanest lightweight UK startup experience with built-in probation check-ins from £5/employee/mo. Factorial shines for structured 30/60/120-day review scorecards and e-sign outcome letters. BreatheHR often beats per-seat tools on price as you approach the top of its 20- or 50-employee flat tiers.',
  },
  {
    slug: 'deel-vs-employment-hero-uk-remote-teams',
    ids: ['deel', 'employment-hero', 'charliehr'],
    title: 'Deel vs Employment Hero (2027): Managing UK 6-Month Probation Risks for Remote & Hybrid Teams',
    desc: 'Compare Deel HR (free up to 200 direct employees) against Employment Hero UK and CharlieHR for managing UK 2027 probation dates across distributed teams.',
    verdict: 'If you hire remotely across the UK and overseas—or mix direct UK employees with international contractors—Deel HR provides core employee tracking and probation date workflows at £0/mo up to 200 direct staff (with paid UK Payroll / EOR add-ons). Purely UK-based teams focused on local HMRC payroll and UK contract packs often prefer Employment Hero or CharlieHR.',
  },
];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtGbp(n) {
  return `£${Number(n || 0).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function findProvider(id) {
  return Config.hrSoftware.find((p) => p.id === id);
}

function renderProviderCta(providerId, extraCls = 'btn-green') {
  const p = findProvider(providerId);
  if (!p) return '';
  return `<a class="btn btn-sm ${extraCls}" href="${esc(p.url)}" target="_blank" rel="sponsored noopener noreferrer">${esc(p.ctaLabel)}</a>`;
}

function renderLayout({ title, description, canonicalPath, depth = 0, bodyHtml, includeAppScripts = false }) {
  const prefix = depth === 0 ? './' : '../';
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  const scriptsHtml = includeAppScripts
    ? `
  <script defer src="${prefix}data/config.js"></script>
  <script defer src="${prefix}assets/js/probation-engine.js"></script>
  <script defer src="${prefix}assets/js/roster-tools.js"></script>
  <script defer src="${prefix}assets/js/app.js"></script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta http-equiv="Content-Security-Policy" content="${CSP_META}">
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">
  <link rel="stylesheet" href="${prefix}assets/css/styles.css">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(canonicalUrl)}">
</head>
<body>
  <div class="deadline-strip">
    UK Employment Rights Act (Effective 1 January 2027): Unfair Dismissal Threshold Cut to 6 Months · Compensation Cap Removed · Written Reasons at 6 Months
  </div>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${prefix}index.html">
        <img src="${prefix}assets/favicon.svg" alt="" width="24" height="24">
        <span>${esc(Config.site.brand)}</span>
      </a>
      <nav class="nav-links" aria-label="Main navigation">
        <a href="${prefix}index.html#single-checker-root">6-Month Cliff Checker</a>
        <a href="${prefix}index.html#bulk-roster-root">Local CSV Scanner</a>
        <a href="${prefix}index.html#letters-root">ACAS Templates</a>
        <a href="${prefix}index.html#hr-software-root">6 UK HR Tools</a>
        <a href="${prefix}methodology.html">Methodology</a>
        <a href="${prefix}disclosure.html">Privacy &amp; Disclosure</a>
      </nav>
    </div>
  </header>

  <main>
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <h4>${esc(Config.site.brand)}</h4>
          <p>100% browser-local UK 2027 6-month unfair dismissal cliff calculator, bulk CSV probation roster scanner, RFC 5545 .ics reminder generator &amp; ACAS-aligned operational templates. Zero staff data uploaded. Verified ${esc(LAST_VERIFIED)}.</p>
        </div>
        <div>
          <h4>UK 2027 Probation Guides</h4>
          <ul>
            ${GUIDE_PAGES.map((g) => `<li><a href="${prefix}guides/${g.slug}.html">${esc(g.eyebrow)}</a></li>`).join('\n            ')}
          </ul>
        </div>
        <div>
          <h4>UK HR Software Comparisons</h4>
          <ul>
            ${COMPARE_PAGES.map((c) => `<li><a href="${prefix}compare/${c.slug}.html">${esc(c.title.split(':')[0])}</a></li>`).join('\n            ')}
          </ul>
        </div>
        <div>
          <h4>Sister UK Compliance Tools &amp; Legal</h4>
          <ul>
            ${Config.site.sisterSites.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a></li>`).join('\n            ')}
            <li><a href="${prefix}methodology.html">ERA 1996 Methodology &amp; Sources</a></li>
            <li><a href="${prefix}disclosure.html">Zero-Upload Privacy &amp; Affiliate Disclosure</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        ${esc(Config.disclosure.legalDisclaimer)} ${esc(Config.disclosure.affiliateShort)}
      </div>
    </div>
  </footer>${scriptsHtml}
</body>
</html>
`;
}

function buildIndexPage() {
  const prod = Config.toolkitProduct;
  const bodyHtml = `
    <section class="hero">
      <div class="container">
        <span class="eyebrow">100% Browser-Local · Works Offline (HTTP &amp; file://) · UK Employment Rights Act 1 Jan 2027</span>
        <h1>UK 6-Month Unfair Dismissal Cliff Calculator &amp; Local Probation Roster Scanner (2027)</h1>
        <p class="hero-sub">
          From <strong>1 January 2027</strong>, UK ordinary unfair dismissal protection drops from 2 years to <strong>6 months</strong> with <strong>uncapped compensation</strong>—and statutory written reasons (ERA s.92) drop to 6 months too. Calculate exact protection dates, avoid the <strong>ERA s.97(2) PILON 1-week statutory notice trap</strong>, scan your entire staff CSV locally with zero uploads, export Outlook/Google <code>.ics</code> alerts, and generate ACAS-aligned operational letters.
        </p>
        <div class="disclosure-bar">
          <strong>Zero-Upload Privacy &amp; Legal Notice:</strong> 100% of employee names, dates, CSV scans, and letters stay strictly inside your browser tab (zero servers, zero uploads, works offline). ${esc(Config.disclosure.legalDisclaimer)}
        </div>
        <div class="day-one-banner" role="note">
          <strong>${esc(Config.disclosure.dayOneWarning)}</strong>
        </div>
        <div class="stat-grid">
          <div class="stat-pill">
            <div class="label">New Qualifying Period</div>
            <div class="value danger">6 Months (Day Before)</div>
            <div class="sub">Down from 2 years on 1 Jan 2027</div>
          </div>
          <div class="stat-pill">
            <div class="label">Compensatory Award Cap</div>
            <div class="value danger">Uncapped</div>
            <div class="sub">Cap removed from 1 Jan 2027</div>
          </div>
          <div class="stat-pill">
            <div class="label">ERA s.97(2) Notice Floor</div>
            <div class="value amber">+7 Days Statutory</div>
            <div class="sub">Added to EDT even with PILON</div>
          </div>
          <div class="stat-pill">
            <div class="label">Pre-1 Jul 2026 Hires</div>
            <div class="value brand">Protected 1 Jan 2027</div>
            <div class="sub">Immediate transition cohort</div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="single-checker-root">
      <div class="container">
        <div class="section-head">
          <div>
            <h2>Step 1: Single-Employee 6-Month Cliff &amp; ERA s.97(2) Notice Calculator</h2>
            <p class="section-desc">
              Handles month-end &amp; leap-year clamping (e.g. 31 Aug &rarr; 28/29 Feb), pre-1 July 2026 direct transitions, statutory 1-week PILON add-on, contractual notice, and review/appeal buffers.
            </p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm" data-single-preset="standard-urgent">Preset: Urgent Month-5 Hire</button>
            <button type="button" class="btn btn-sm" data-single-preset="pre-july-2026">Preset: Pre-1 Jul 2026 Hire</button>
            <button type="button" class="btn btn-sm" data-single-preset="aug-31-boundary">Preset: 31 Aug Boundary</button>
            <button type="button" class="btn btn-sm" data-single-preset="pilon-trap">Preset: 4w Notice PILON Trap</button>
          </div>
        </div>

        <div class="card">
          <div class="controls-grid">
            <div class="control-field">
              <label for="emp-name">Employee Name (Local Only)</label>
              <input id="emp-name" type="text" value="Alex Taylor" autocomplete="off">
              <span class="hint">Used only to auto-fill .ics &amp; letters below.</span>
            </div>
            <div class="control-field">
              <label for="emp-dept">Department / Team</label>
              <input id="emp-dept" type="text" value="Operations" autocomplete="off">
              <span class="hint">Optional label for calendar &amp; letters.</span>
            </div>
            <div class="control-field">
              <label for="emp-start-date">Continuous Employment Start Date</label>
              <input id="emp-start-date" type="date" value="">
              <span class="hint">Protection triggers day before 6m anniversary.</span>
            </div>
            <div class="control-field">
              <label for="emp-as-of-date">Assessment Date (Default: Today)</label>
              <input id="emp-as-of-date" type="date" value="">
              <span class="hint">Change to simulate any future review date.</span>
            </div>
            <div class="control-field">
              <label for="emp-notice-val">Contractual Probation Notice</label>
              <div class="inline-pair">
                <input id="emp-notice-val" type="number" min="0" max="365" step="1" value="1" aria-label="Contractual notice value">
                <select id="emp-notice-unit" aria-label="Contractual notice unit">
                  <option value="weeks" selected>Weeks</option>
                  <option value="days">Days</option>
                </select>
              </div>
              <span class="hint">UK statutory minimum is 1 week (7d) once &ge;1 month employed.</span>
            </div>
            <div class="control-field">
              <label for="emp-dismissal-mode">Dismissal / Notice Mode (ERA s.97(2))</label>
              <select id="emp-dismissal-mode">
                <option value="worked" selected>Worked Notice (Max of Statutory 7d or Contractual)</option>
                <option value="pilon">PILON / Immediate Dismissal (ERA s.97(2) 7d Statutory Floor)</option>
              </select>
              <span class="hint">PILON still adds 7 statutory days to EDT; requires express clause.</span>
            </div>
            <div class="control-field">
              <label for="emp-review-buffer">Review &amp; Appeal Buffer (Days)</label>
              <input id="emp-review-buffer" type="number" min="0" max="90" step="1" value="14">
              <span class="hint">Recommended advance margin before latest safe notice date.</span>
            </div>
          </div>

          <div id="single-status-banner" class="alert-box alert-brand" role="status"></div>
          <div id="single-transition-banner" class="alert-box alert-danger hidden" role="status"></div>
          <div class="stat-grid" id="single-stats-grid"></div>
          <div id="single-timeline-wrap"></div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-single-ics">Download Employee 60/30/14d Reminders (.ics)</button>
            <button type="button" class="btn" id="btn-single-to-letters">Populate 4 ACAS Operational Letters Below &darr;</button>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="bulk-roster-root">
      <div class="container">
        <div class="section-head">
          <div>
            <h2>Step 2: 100% Browser-Local Bulk Staff CSV Probation Scanner</h2>
            <p class="section-desc">
              Upload, drag-and-drop, or paste your staff roster CSV. Auto-detects <code>Name</code>, <code>Start Date</code> (ISO or UK <code>DD/MM/YYYY</code>), <code>Notice Weeks/Days</code>, and <code>Department</code>. Zero bytes leave your computer.
            </p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" id="btn-load-sample-csv">Load Sample UK SME Roster (10 Staff)</button>
            <button type="button" class="btn btn-sm" id="btn-clear-csv">Clear Roster</button>
          </div>
        </div>

        <div class="card">
          <div id="csv-dropzone" class="dropzone">
            <strong>Drop a Staff CSV Here — Processed 100% Locally in Browser Memory</strong>
            <p>Supports exports from Xero, BrightHR, BreatheHR, CharlieHR, Excel, or Google Sheets (never uploaded to any server).</p>
            <input id="csv-file-input" class="file-input-hidden" type="file" accept=".csv,text/csv">
            <button type="button" class="btn btn-sm" id="btn-browse-csv">Choose Local CSV File</button>
          </div>

          <div class="controls-grid" id="roster-settings-row">
            <div class="control-field">
              <label for="roster-dismissal-mode">Default Bulk Notice Mode</label>
              <select id="roster-dismissal-mode">
                <option value="worked" selected>Worked Notice (Max of Statutory 7d or Contractual)</option>
                <option value="pilon">PILON / Immediate (ERA s.97(2) 7d Statutory Floor)</option>
              </select>
            </div>
            <div class="control-field">
              <label for="roster-review-buffer">Default Review Buffer (Days)</label>
              <input id="roster-review-buffer" type="number" min="0" max="90" step="1" value="14">
            </div>
          </div>

          <div class="control-field">
            <label for="csv-paste-input">Or Paste CSV Directly Below</label>
            <textarea id="csv-paste-input" placeholder="Employee Name,Start Date,Notice Weeks,Department&#10;Oliver Bennett,2026-05-11,1,Operations&#10;Noah Evans,2026-08-31,1,Commercial"></textarea>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-scan-csv">Scan Roster Locally</button>
          </div>

          <div id="roster-error-box" class="alert-box alert-danger hidden" role="alert"></div>

          <div id="roster-results-wrap" class="hidden">
            <div class="stat-grid" id="roster-summary-grid"></div>

            <div class="btn-row">
              <button type="button" class="btn btn-green" id="btn-export-roster-csv">Export Safe Risk Alert CSV (Formula-Protected)</button>
              <button type="button" class="btn btn-primary" id="btn-export-roster-ics">Download Team 60/30/14d Alerts (.ics Calendar)</button>
            </div>

            <div class="filter-bar" id="roster-filter-bar" aria-label="Filter employees by risk window"></div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Employee &amp; Dept</th>
                    <th>Start Date</th>
                    <th>Risk Status</th>
                    <th>6m Protection Date</th>
                    <th>Latest Safe Notice</th>
                    <th>Safe Days / Review</th>
                    <th>Letters</th>
                  </tr>
                </thead>
                <tbody id="roster-table-body"></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="letters-root">
      <div class="container">
        <div class="section-head">
          <div>
            <h2>Step 3: 4 ACAS-Aligned UK Probation Operational Letter Templates</h2>
            <p class="section-desc">
              Auto-populated with the currently selected employee’s name, department, 6-month protection cliff, and notice cutoff. One-click copy or clean PDF print.
            </p>
          </div>
        </div>

        <div class="card">
          <div class="alert-box alert-amber no-print">
            <strong>Operational Drafts Only — Not Legal Advice:</strong> Always tailor these drafts to your employment contract, check for Day-One statutory protections (discrimination, pregnancy, whistleblowing, health &amp; safety), and seek qualified UK employment advice for high-risk dismissals.
          </div>

          <div class="controls-grid no-print">
            <div class="control-field">
              <label for="letter-company">Your UK Company Name</label>
              <input id="letter-company" type="text" value="Northbridge Precision Ltd" autocomplete="off">
            </div>
            <div class="control-field">
              <label for="letter-manager">Signing Manager / HR Lead</label>
              <input id="letter-manager" type="text" value="Claire Whitfield (Operations Director)" autocomplete="off">
            </div>
          </div>

          <p class="sub-meta-note no-print" id="letter-target-note"></p>
          <div class="tab-row no-print" id="letter-tabs" role="tablist"></div>

          <div class="letter-preview">
            <div class="letter-preview-head no-print">
              <div class="letter-subject" id="letter-subject"></div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm btn-primary" id="btn-copy-letter">Copy Letter</button>
                <button type="button" class="btn btn-sm" id="btn-print-letter">Print / Save PDF</button>
              </div>
            </div>
            <pre class="letter-body" id="letter-body"></pre>
          </div>
          <p class="sub-meta-note hidden no-print" id="letter-copy-feedback" role="status"></p>
        </div>
      </div>
    </section>

    <section class="section" id="toolkit-pack-root">
      <div class="container">
        <div class="pack-card">
          <div class="pack-grid">
            <div>
              <span class="badge badge-brand">${esc(prod.badge)}</span>
              <h2>${esc(prod.name)}</h2>
              <p class="section-desc">
                Want ready-to-share offline Word/PDF manager packs for your line managers without subscribing to recurring HR software?
              </p>
              <ul class="pack-list">
                ${prod.includes.map((item) => `<li>${esc(item)}</li>`).join('\n                ')}
              </ul>
            </div>
            <div class="pack-cta-box">
              <div class="label sub-meta">One-Time Downloadable Bundle</div>
              <div class="pack-price">${esc(prod.priceDisplay)}</div>
              <p class="sub-meta-note">No recurring subscription. Core web calculator, CSV scanner, .ics export &amp; letter previews remain 100% free.</p>
              <div class="btn-row" id="pack-cta-slot"></div>
              <div id="pack-fallback-box" class="alert-box alert-brand hidden" role="status">
                <strong>${esc(prod.fallbackTitle)}</strong>
                <div class="sub-meta-note">${esc(prod.fallbackNote)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="hr-software-root">
      <div class="container">
        <div class="section-head">
          <div>
            <h2>Step 4: 6 UK HR Software Platforms for Automated Probation Tracking (GBP)</h2>
            <p class="section-desc">
              Compare BrightHR, BreatheHR, Employment Hero, CharlieHR, Factorial, and Deel for managing UK 6-month probation milestones automatically.
            </p>
          </div>
        </div>

        <div class="card">
          <div class="controls-grid">
            <div class="control-field">
              <label for="hr-headcount">UK Team Headcount</label>
              <input id="hr-headcount" type="number" min="1" max="500" step="1" value="15">
              <span class="hint">Updates estimated monthly &amp; 12-month GBP spend live.</span>
            </div>
            <div class="control-field">
              <label for="hr-include-vat">UK VAT Display</label>
              <label class="toggle-item">
                <input id="hr-include-vat" type="checkbox" checked>
                Include 20% UK VAT in GBP Estimates
              </label>
              <span class="hint">Uncheck if VAT-registered and reclaiming input VAT.</span>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>UK HR Software Provider</th>
                  <th>Probation &amp; Compliance Features</th>
                  <th>Est. Monthly (GBP)</th>
                  <th>Est. 12-Month Total</th>
                  <th>Partner Link</th>
                </tr>
              </thead>
              <tbody id="hr-software-body"></tbody>
            </table>
          </div>

          <div class="disclosure-bar">
            <strong>Transparent Affiliate Disclosure:</strong> ${esc(Config.disclosure.affiliateShort)} Pricing figures are published list or typical SME quote estimates verified ${esc(LAST_VERIFIED)}; always confirm current UK pricing directly with the vendor.
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="seo-library-root">
      <div class="container">
        <h2>UK 2027 6-Month Probation Guides &amp; HR Software Comparisons</h2>
        <div class="grid-3">
          ${GUIDE_PAGES.map((g) => `
            <a class="guide-card" href="./guides/${g.slug}.html">
              <span class="badge badge-brand">${esc(g.eyebrow)}</span>
              <h3>${esc(g.title)}</h3>
              <p>${esc(g.desc)}</p>
            </a>
          `).join('')}
          ${COMPARE_PAGES.map((c) => `
            <a class="guide-card" href="./compare/${c.slug}.html">
              <span class="badge badge-green">HR Software Comparison</span>
              <h3>${esc(c.title)}</h3>
              <p>${esc(c.desc)}</p>
            </a>
          `).join('')}
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: 'UKProbationCheck — UK 2027 6-Month Unfair Dismissal Cliff Calculator & Local CSV Probation Scanner',
    description:
      'Free 100% browser-local UK 1 January 2027 6-month unfair dismissal cliff calculator, ERA s.97(2) PILON statutory notice checker, bulk staff CSV scanner, .ics alerts & ACAS-aligned templates.',
    canonicalPath: '/',
    depth: 0,
    bodyHtml,
    includeAppScripts: true,
  });
}

function buildGuidePage(guide) {
  const sectionsHtml = guide.sections
    .map(
      (s) => `
    <h2>${esc(s.heading)}</h2>
    <p>${esc(s.body)}</p>
  `
    )
    .join('');

  const bodyHtml = `
    <section class="hero">
      <div class="container">
        <span class="eyebrow">${esc(guide.eyebrow)} · Verified ${esc(LAST_VERIFIED)}</span>
        <h1>${esc(guide.title)}</h1>
        <p class="hero-sub">${esc(guide.desc)}</p>
        <div class="btn-row">
          <a class="btn btn-primary" href="../index.html#single-checker-root">Open 6-Month Cliff Calculator</a>
          <a class="btn" href="../index.html#bulk-roster-root">Scan Staff CSV Locally</a>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <article class="card prose">
          <div class="day-one-banner">${esc(Config.disclosure.dayOneWarning)}</div>
          ${sectionsHtml}
          <div class="alert-box alert-green">
            <strong>Automate Probation Tracking Across Your UK Team:</strong> Compare 6 UK HR software platforms in our <a href="../index.html#hr-software-root">live GBP estimator</a>, or check ${renderProviderCta('breathehr')} and ${renderProviderCta('brighthr')}.
          </div>
        </article>
      </div>
    </section>
  `;

  return renderLayout({
    title: `${guide.title} | ${Config.site.brand}`,
    description: guide.desc,
    canonicalPath: `/guides/${guide.slug}.html`,
    depth: 1,
    bodyHtml,
  });
}

function buildComparePage(comp) {
  const headcounts = [10, 25, 50];
  const providers = comp.ids.map(findProvider).filter(Boolean);

  const rowsHtml = headcounts
    .map((staff) => {
      const quotes = Engine.estimateHrSoftwareCosts(providers, staff, true);
      return `
        <tr>
          <td><strong>${staff} UK Employees (incl. 20% VAT)</strong></td>
          ${quotes
            .map(
              (q) =>
                `<td><strong>${q.annualGbp === 0 ? '£0.00/yr' : `${fmtGbp(q.annualGbp)}/yr`}</strong><div class="sub-meta">${esc(q.tierUsed)}${q.isEstimate ? ' (est.)' : ''}</div></td>`
            )
            .join('')}
        </tr>
      `;
    })
    .join('');

  const cardsHtml = providers
    .map(
      (p) => `
      <div class="card">
        <h3>${esc(p.name)}</h3>
        <p class="section-desc">${esc(p.tagline)}</p>
        <p><strong>Probation features:</strong> ${esc(p.probationFeatures)}</p>
        <p><strong>Best for:</strong> ${esc(p.bestFor)}</p>
        <div class="btn-row">
          ${renderProviderCta(p.id, 'btn-green')}
          <a class="btn btn-sm" href="${esc(p.officialPricingUrl)}" target="_blank" rel="sponsored noopener noreferrer">Pricing Page</a>
        </div>
      </div>
    `
    )
    .join('');

  const bodyHtml = `
    <section class="hero">
      <div class="container">
        <span class="eyebrow">2027 UK HR Software Comparison · Verified ${esc(LAST_VERIFIED)}</span>
        <h1>${esc(comp.title)}</h1>
        <p class="hero-sub">${esc(comp.desc)}</p>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div class="alert-box alert-green">
          <strong>Bottom Line:</strong> ${esc(comp.verdict)}
        </div>
        <div class="card">
          <h2>Estimated 12-Month GBP Spend by UK SME Team Size (Incl. 20% VAT)</h2>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Team Size Scenario</th>
                  ${providers.map((p) => `<th>${esc(p.name)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>
          <div class="btn-row">
            <a class="btn btn-primary" href="../index.html#hr-software-root">Model Your Exact Headcount in Live Table</a>
            <a class="btn" href="../index.html#bulk-roster-root">Scan Your Probation CSV Locally</a>
          </div>
        </div>
        <div class="grid-3">
          ${cardsHtml}
        </div>
      </div>
    </section>
  `;

  return renderLayout({
    title: `${comp.title} | ${Config.site.brand}`,
    description: comp.desc,
    canonicalPath: `/compare/${comp.slug}.html`,
    depth: 1,
    bodyHtml,
  });
}

function buildMethodologyPage() {
  const bodyHtml = `
    <section class="hero">
      <div class="container">
        <span class="eyebrow">Transparent UK Statutory Date Math · Verified ${esc(LAST_VERIFIED)}</span>
        <h1>Calculation Methodology &amp; UK Employment Rights Act Sources</h1>
        <p class="hero-sub">Exact calendar arithmetic, leap-year clamping, 1 January 2027 transition rules, and ERA 1996 s.97(2) statutory notice logic used by UKProbationCheck.</p>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <article class="card prose">
          <h2>1. Exact 6-Month Qualifying Date Rule (Day Before Anniversary)</h2>
          <ul>
            <li><strong>Calendar Month Computation:</strong> All calculations run in pure UTC calendar dates (<code>YYYY-MM-DD</code>) to eliminate local browser timezone drift.</li>
            <li><strong>Day-Before Rule:</strong> Under UK continuous employment computation, an employee completes 6 months of continuous service on the calendar day immediately preceding their 6-month anniversary (e.g. start <code>1 Sep 2026</code> &rarr; 6m anniversary <code>1 Mar 2027</code> &rarr; protection triggers <code>28 Feb 2027</code>).</li>
            <li><strong>Month-End &amp; Leap-Year Clamping:</strong> When the start day exceeds the target month’s length (e.g. <code>31 Aug 2026</code> + 6 months), the anniversary clamps cleanly to the last day of February (<code>28 Feb 2027</code> in non-leap years, <code>29 Feb 2028</code> in leap years) rather than overflowing into March. The day-before completion date is then <code>27 Feb 2027</code> (non-leap) or <code>28 Feb 2028</code> (leap).</li>
          </ul>
          <h2>2. 1 January 2027 Transition Cohort</h2>
          <ul>
            <li><strong>Effective Date:</strong> <code>1 January 2027</code>. Ordinary unfair dismissal qualifying period drops from 2 years to 6 months, the statutory compensatory award cap is removed, and written reasons for dismissal (ERA s.92) drop to 6 months.</li>
            <li><strong>Pre-1 July 2026 Hires:</strong> Employees hired before 1 July 2026 (who did not already have 2 years’ service) acquire statutory ordinary unfair dismissal protection immediately on <code>1 January 2027</code>.</li>
          </ul>
          <h2>3. ERA 1996 s.86 &amp; s.97(2) Statutory Notice / PILON Trap</h2>
          <ul>
            <li><strong>1-Week Statutory Minimum:</strong> Once continuously employed for at least 1 month (and under 2 years), statutory minimum notice is 1 week (7 calendar days).</li>
            <li><strong>PILON / No-Notice Add-On:</strong> Under ERA s.97(2), even if employment ends immediately with Payment in Lieu of Notice (PILON) or without notice, the 7-day statutory minimum notice is still added to compute statutory Effective Date of Termination (EDT) for qualifying service.</li>
            <li><strong>Worked Notice Mode:</strong> Effective notice deducted from the last safe EDT is <code>max(7 statutory days, contractual notice days)</code>.</li>
            <li><strong>Review Buffer:</strong> Recommended probation review meeting date subtracts your chosen buffer (default 14 days) from the latest safe notice date to allow fair invitation, meeting, decision, and appeal time.</li>
          </ul>
          <h2>4. Official UK References</h2>
          <ul>
            <li><strong>GOV.UK — Dismissing Staff &amp; Notice Periods:</strong> <a href="https://www.gov.uk/dismiss-staff" target="_blank" rel="noopener noreferrer">https://www.gov.uk/dismiss-staff</a></li>
            <li><strong>ACAS — Managing Probation &amp; Dismissals:</strong> <a href="https://www.acas.org.uk/dismissals" target="_blank" rel="noopener noreferrer">https://www.acas.org.uk/dismissals</a></li>
            <li><strong>UK Legislation — Employment Rights Act 1996 (s.86, s.92, s.97, s.108):</strong> <a href="https://www.legislation.gov.uk/ukpga/1996/18/contents" target="_blank" rel="noopener noreferrer">https://www.legislation.gov.uk/ukpga/1996/18/contents</a></li>
          </ul>
        </article>
      </div>
    </section>
  `;

  return renderLayout({
    title: `Methodology & ERA 1996 Sources | ${Config.site.brand}`,
    description:
      'Exact UK 2027 6-month unfair dismissal calculation rules, month-end leap-year handling, ERA s.97(2) statutory notice add-on, and official GOV.UK / ACAS references.',
    canonicalPath: '/methodology.html',
    depth: 0,
    bodyHtml,
  });
}

function buildDisclosurePage() {
  const bodyHtml = `
    <section class="hero">
      <div class="container">
        <span class="eyebrow">Zero-Upload Privacy &amp; Affiliate Transparency</span>
        <h1>Zero-Upload Privacy Policy, Legal Disclaimer &amp; Affiliate Disclosure</h1>
        <p class="hero-sub">How UKProbationCheck protects employee personal data under UK GDPR principles, important legal disclaimers, and how partner links work.</p>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <article class="card prose">
          <h2>1. 100% Browser-Local Processing (Zero Staff Data Uploaded)</h2>
          <p>UKProbationCheck is a static client-side application with zero backend server, zero database, zero cookies, and zero third-party analytics or tracking scripts. When you enter an employee name, upload or paste a staff CSV, download an <code>.ics</code> file, or generate operational letters, 100% of processing occurs locally inside your browser tab’s RAM. Even when opened offline via <code>file://</code>, all tools function identically.</p>
          <h2>2. Not Regulated UK Legal or HR Advice</h2>
          <p>${esc(Config.disclosure.legalDisclaimer)}</p>
          <div class="day-one-banner">${esc(Config.disclosure.dayOneWarning)}</div>
          <h2>3. Affiliate &amp; Partner Disclosure</h2>
          <p>${esc(Config.disclosure.affiliateShort)}</p>
          <p>All external HR software partner links carry <code>rel="sponsored noopener noreferrer"</code>. Editorial guides, probation cliff calculations, and risk bands are strictly deterministic and never influenced by commercial relationships.</p>
        </article>
      </div>
    </section>
  `;

  return renderLayout({
    title: `Privacy Policy, Legal Disclaimer & Affiliate Disclosure | ${Config.site.brand}`,
    description:
      'UKProbationCheck runs 100% locally in your browser with zero employee data uploads. Read our UK legal non-advice disclaimer and HR software affiliate disclosure.',
    canonicalPath: '/disclosure.html',
    depth: 0,
    bodyHtml,
  });
}

function writeOut(relPath, content) {
  const fullPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function buildAll() {
  const urls = [];

  writeOut('index.html', buildIndexPage());
  urls.push('/');

  for (const g of GUIDE_PAGES) {
    const rel = `guides/${g.slug}.html`;
    writeOut(rel, buildGuidePage(g));
    urls.push(`/${rel}`);
  }

  for (const c of COMPARE_PAGES) {
    const rel = `compare/${c.slug}.html`;
    writeOut(rel, buildComparePage(c));
    urls.push(`/${rel}`);
  }

  writeOut('methodology.html', buildMethodologyPage());
  urls.push('/methodology.html');

  writeOut('disclosure.html', buildDisclosurePage());
  urls.push('/disclosure.html');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${SITE_URL}${u}</loc>
    <lastmod>${LAST_VERIFIED}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  writeOut('sitemap.xml', sitemap);

  console.log(`Built ${urls.length} static HTML pages + sitemap.xml for ${SITE_URL}`);
}

buildAll();
