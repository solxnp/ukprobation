# UKProbationCheck (`ukprobation.solxkit.com`)

100% browser-local UK 1 January 2027 6-month uncapped unfair dismissal cliff calculator, bulk staff CSV probation scanner, RFC 5545 `.ics` alert generator, and ACAS-aligned operational templates.

## Features
- **Zero-Upload Privacy & Dual-Mode Offline Support**: Runs identically via `https://ukprobation.solxkit.com/` and local `file://` with zero external runtime scripts, fonts, or API calls.
- **Exact UK ERA 1996 + 2027-01-01 Date Engine** (`assets/js/probation-engine.js`):
  - Day-before-6-month-anniversary protection trigger with month-end & leap-year clamping (e.g. 31 Aug → 28/29 Feb).
  - Pre-1 July 2026 direct 1 January 2027 transition detection.
  - ERA 1996 s.97(2) statutory 1-week (7-day) notice floor even under PILON / summary dismissal, plus contractual notice and review/appeal buffer.
- **Local Bulk CSV Scanner & Safe Exports** (`assets/js/roster-tools.js`):
  - Drag/drop or paste CSV with smart column auto-detection and realistic UK SME 10-staff sample roster.
  - Formula-injection-neutralized CSV alert export (`=`, `+`, `-`, `@`, `\t`, `\r` including leading whitespace).
  - Strict RFC 5545 `.ics` export (60/30/14-day reminders, notice cutoff, and 6-month protection cliff; ≤75-octet UTF-8 folded lines).
- **4 ACAS-Aligned Operational Letter Templates**: Invitation, Extension (with statutory cliff warning), Confirmation, and Non-Confirmation/Dismissal Outcome — auto-filled per selected employee with copy & print support.
- **Centralized Monetization & 6-Provider UK HR Software Table** (`data/config.js`):
  - Single-location `£15 / $19` Manager Pack Creem checkout slot with graceful degradation.
  - Live GBP comparison across BreatheHR, CharlieHR, Factorial, Employment Hero, BrightHR, and Deel with `rel="sponsored noopener noreferrer"`.

## Commands
```bash
npm run build   # Regenerates all 11 static HTML pages + sitemap.xml
npm test        # Runs full Node.js unit, security, link & offline verification suite
npm run preview # Serves locally on http://localhost:4181
```
