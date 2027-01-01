/**
 * Centralized monetization, UK HR software comparison, sister-site links,
 * and ACAS-aligned operational letter templates for UKProbationCheck.
 * Works identically in browser (file:// & http://) via window.UKProbationConfig
 * and in Node.js via module.exports.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') {
    root.UKProbationConfig = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const config = {
    site: {
      brand: 'UKProbationCheck',
      domain: 'ukprobation.solxkit.com',
      siteUrl: 'https://ukprobation.solxkit.com',
      lastVerified: '2027-01-01',
      lawEffectiveDate: '2027-01-01',
      preJulyTransitionCutoff: '2026-07-01',
      sisterSites: [
        {
          name: 'UKMTDCalc (April 2027 £30k MTD)',
          url: 'https://ukmtd.solxkit.com/',
          desc: 'UK Making Tax Digital £30,000 threshold eligibility & software calculator',
        },
        {
          name: 'UKBiKCalc (April 2027 Mandatory BiK & July Class 1A)',
          url: 'https://ukbik.solxkit.com/',
          desc: 'UK April 2027 Mandatory Payrolling of Benefits-in-Kind, July Class 1A NIC & 50% limit calculator',
        },
      ],
    },

    disclosure: {
      affiliateShort:
        'Partner links on this page carry rel="sponsored" and may earn us a referral commission at no extra cost to you. Calculator results, deadline math, and risk rankings are 100% independent.',
      legalDisclaimer:
        'Informational & operational workflow tool only — NOT regulated UK legal advice. Always verify contractual clauses, ACAS Code of Practice steps, and Day-One statutory protections with a qualified UK employment solicitor or ACAS before taking dismissal action.',
      dayOneWarning:
        'Day-One Rights Warning: Protection against unlawful discrimination (Equality Act 2010), pregnancy/maternity dismissal, whistleblowing, health & safety detriment, trade union activities, and asserting statutory rights applies from DAY ONE of employment — regardless of the 6-month unfair dismissal threshold.',
    },

    // Centralized £15 / $19 One-Off Toolkit CTA slot (Creem checkout placeholder + graceful degradation)
    toolkitProduct: {
      id: 'uk-probation-2027-pack',
      name: 'UK 2027 Probation Compliance Pack (Manager Edition)',
      priceGbp: 15,
      priceUsd: 19,
      priceDisplay: '£15 / $19 one-off',
      badge: 'Optional Add-On · Core Web Tools Stay Free',
      // Live Creem checkout link (Product ID: prod_S56aFhHbQv70XYrOGZ7zF):
      checkoutUrl: 'https://www.creem.io/product/prod_S56aFhHbQv70XYrOGZ7zF',
      checkoutProvider: 'Creem',
      fallbackTitle: 'Direct Creem Checkout Pending Activation — Free Web Tools Are 100% Live',
      fallbackNote:
        'Every core tool on this site (single-employee cliff calculator, bulk local CSV roster scan, RFC 5545 .ics calendar export, and all 4 copy/print ACAS-aligned operational letters) is completely free and usable right now without paying. The optional £15 / $19 downloadable Manager Pack (editable .docx letters, structured probation scorecard, and manager interview script) is awaiting Creem checkout activation.',
      includes: [
        'Editable Word (.docx) & PDF versions of all 4 UK probation workflow letters',
        '30 / 60 / 120-Day structured probation scorecard & evidence log',
        'Line-manager probation review meeting script & appeal checklist',
        'Board-ready 1-page briefing on the 1 Jan 2027 6-month uncapped cliff',
      ],
    },

    // 6 real UK HR software platforms with transparent GBP estimates & sponsored affiliate links
    hrSoftware: [
      {
        id: 'breathehr',
        name: 'BreatheHR',
        tagline: 'UK-built SME HRIS with flat company-tier pricing & probation alerts',
        pricingModel: 'tiered',
        // Flat monthly GBP estimates (excl. VAT) by employee headcount bracket
        tiers: [
          { maxStaff: 10, monthlyGbp: 22, label: 'Micro (up to 10 staff)' },
          { maxStaff: 20, monthlyGbp: 42, label: 'Starter (up to 20 staff)' },
          { maxStaff: 50, monthlyGbp: 89, label: 'Regular (up to 50 staff)' },
          { maxStaff: 100, monthlyGbp: 159, label: 'Pro (up to 100 staff)' },
          { maxStaff: 250, monthlyGbp: 279, label: 'Scale (up to 250 staff)' },
        ],
        pepmOverMax: 1.5,
        probationFeatures: 'Automated probation end reminders, UK HR document vault, absence & performance logs',
        ukAdviceIncluded: false,
        bestFor: 'UK SMEs (10–100 staff) wanting predictable flat-tier GBP pricing without per-seat surprises',
        url: 'https://www.breathehr.com/en-gb/?utm_source=ukprobationcheck&utm_medium=affiliate',
        officialPricingUrl: 'https://www.breathehr.com/en-gb/pricing',
        ctaLabel: 'Visit BreatheHR UK',
        isSponsored: true,
      },
      {
        id: 'charliehr',
        name: 'CharlieHR',
        tagline: 'London-built HR platform for growing UK startups, agencies & studios',
        pricingModel: 'pepm',
        pepmGbp: 5.0,
        minMonthlyGbp: 20,
        planLabel: 'Core HRIS (from £5/employee/mo)',
        probationFeatures: 'Built-in probation review templates, automated manager check-ins, UK onboarding checklists',
        ukAdviceIncluded: false,
        bestFor: 'Fast-growing UK startups & agencies (5–80 staff) wanting lightweight probation workflows',
        url: 'https://www.charliehr.com/?utm_source=ukprobationcheck&utm_medium=affiliate',
        officialPricingUrl: 'https://www.charliehr.com/pricing',
        ctaLabel: 'Visit CharlieHR',
        isSponsored: true,
      },
      {
        id: 'factorial',
        name: 'Factorial',
        tagline: 'Modular HR & performance platform with custom 30/60/120-day review cycles',
        pricingModel: 'pepm',
        pepmGbp: 5.4,
        minMonthlyGbp: 35,
        planLabel: 'Core + Performance (est. £5.40/employee/mo)',
        probationFeatures: 'Custom probation milestone workflows, e-signature outcome letters, review scorecards',
        ukAdviceIncluded: false,
        bestFor: 'Multi-department SMEs needing structured probation reviews alongside time tracking',
        url: 'https://factorialhr.co.uk/?utm_source=ukprobationcheck&utm_medium=affiliate',
        officialPricingUrl: 'https://factorialhr.co.uk/pricing',
        ctaLabel: 'Visit Factorial UK',
        isSponsored: true,
      },
      {
        id: 'employment-hero',
        name: 'Employment Hero',
        tagline: 'All-in-one UK HR, onboarding, e-sign contracts & HMRC payroll',
        pricingModel: 'pepm',
        pepmGbp: 6.0,
        minMonthlyGbp: 30,
        planLabel: 'HR Standard UK (from £6/employee/mo)',
        probationFeatures: 'Automated 3- and 5-month probation alerts, UK contract templates, integrated payroll',
        ukAdviceIncluded: false,
        bestFor: 'UK employers wanting onboarding, probation tracking, and payroll under one roof',
        url: 'https://employmenthero.com/uk/?utm_source=ukprobationcheck&utm_medium=affiliate',
        officialPricingUrl: 'https://employmenthero.com/uk/pricing/',
        ctaLabel: 'Visit Employment Hero UK',
        isSponsored: true,
      },
      {
        id: 'brighthr',
        name: 'BrightHR',
        tagline: 'UK HR software backed by optional 24/7 UK employment law advice line',
        pricingModel: 'quote_est',
        pepmGbp: 8.5,
        minMonthlyGbp: 65,
        planLabel: 'Custom UK Quote (est. ~£8.50/employee/mo incl. advice add-on)',
        probationFeatures: 'Probation tracker, document storage, plus optional 24/7 UK HR/legal helpline (Peninsula)',
        ukAdviceIncluded: true,
        bestFor: 'Small UK owners without in-house HR who want live telephone advice before any dismissal',
        url: 'https://www.brighthr.com/?utm_source=ukprobationcheck&utm_medium=affiliate',
        officialPricingUrl: 'https://www.brighthr.com/hr-software/',
        ctaLabel: 'Visit BrightHR UK',
        isSponsored: true,
      },
      {
        id: 'deel',
        name: 'Deel',
        tagline: 'Global & UK HRIS (free core HR up to 200 direct staff) + UK payroll/EOR',
        pricingModel: 'freemium_hr',
        freeDirectLimit: 200,
        pepmOverLimit: 5.0,
        planLabel: 'Deel HR (£0 up to 200 direct staff; UK Payroll/EOR paid separately)',
        probationFeatures: 'Automated onboarding & probation date workflows for UK and international remote teams',
        ukAdviceIncluded: false,
        bestFor: 'Remote-first or international companies hiring UK staff alongside global contractors/EOR',
        url: 'https://www.deel.com/hr/?utm_source=ukprobationcheck&utm_medium=affiliate',
        officialPricingUrl: 'https://www.deel.com/pricing/',
        ctaLabel: 'Visit Deel HR',
        isSponsored: true,
      },
    ],

    // 4 ACAS-aligned operational templates (strictly non-legal operational drafts)
    letterTemplates: [
      {
        id: 'review_invite',
        title: '1. Probation Review Meeting Invitation',
        badge: 'Pre-Cutoff Review',
        summary: 'Formal written invite giving reasonable notice ahead of the recommended review checkpoint.',
        subject: 'Invitation to Formal Probation Review Meeting — {{employeeName}}',
        body: `[OPERATIONAL TEMPLATE ONLY — NOT LEGAL ADVICE. Verify against your contract, ACAS guidance & Day-One statutory protections before sending.]

Date: {{asOfDateFormatted}}
Private & Confidential

Dear {{employeeName}},

RE: INVITATION TO PROBATION REVIEW MEETING ({{department}})

As part of our standard onboarding process, I am writing to invite you to a formal probation review meeting to discuss your progress since joining {{companyName}} on {{startDateFormatted}}.

Meeting Details:
• Proposed Date: {{recommendedReviewDateFormatted}}
• Time / Location: [Insert time & room or video link]
• Chair: {{managerName}}, [Job Title]
• Note-taker: [Optional HR / Manager name]

What We Will Discuss:
1. Key achievements and strengths demonstrated to date
2. Performance, attendance, and conduct against the expectations set for your role
3. Any training, support, or reasonable adjustments that would help you succeed
4. Potential outcomes of the review (which may include confirming your appointment, extending your probationary period with clear targets, or—where required standards have not been met—termination of employment with notice)

Preparation & Support:
Please feel free to bring any notes or examples of your work. Although there is no general statutory right to be accompanied at a standard probation review unless dismissal is being considered under a disciplinary procedure, we operate in line with ACAS good practice: [state whether you permit a work colleague or trade union representative to attend]. Please let me know in advance if you require any reasonable adjustments for this meeting.

Please confirm your attendance by replying to this letter/email by [Insert deadline, e.g., 48 hours prior].

Yours sincerely,

{{managerName}}
{{companyName}}

---
Internal HR Reference (Remove before sending):
• 6-Month Statutory Unfair Dismissal Protection Triggers: {{protectionDateFormatted}}
• Latest Safe Notice Cutoff ({{noticeSummary}}): {{latestSafeNoticeDateFormatted}}
• Day-One Rights Check: Confirm no discrimination, pregnancy/maternity, whistleblowing, or H&S risk factors exist.`,
      },
      {
        id: 'extension',
        title: '2. Probation Extension Letter',
        badge: 'Statutory Cliff Warning',
        summary: 'Confirms a contractual extension while flagging that statutory 6-month rights still trigger on schedule.',
        subject: 'Outcome of Probation Review: Extension of Probationary Period — {{employeeName}}',
        body: `[OPERATIONAL TEMPLATE ONLY — NOT LEGAL ADVICE. CRITICAL UK 2027 NOTE: Extending a contractual probation period does NOT extend or pause the statutory 6-month unfair dismissal qualifying period. Protection still triggers on {{protectionDateFormatted}}.]

Date: {{asOfDateFormatted}}
Private & Confidential

Dear {{employeeName}},

RE: EXTENSION OF PROBATIONARY PERIOD ({{department}})

Thank you for attending your probation review meeting on [Insert meeting date]. Following our discussion, I am writing to confirm our decision to extend your contractual probationary period by [Insert duration, e.g., 4 weeks / 2 months] to [Insert new contractual review date].

Areas Requiring Improvement & Support Agreed:
1. [Insert clear, measurable objective 1 + target metric]
2. [Insert clear, measurable objective 2 + target metric]
3. Support / Training Provided: [Insert coaching, mentoring, or adjustments]

Review Checkpoints:
We will hold interim check-ins on [Insert interim date(s)] and a formal final review on [Insert final review date]. During the extended probationary period, the contractual probation notice period of {{contractualNoticeLabel}} continues to apply in accordance with your Statement of Main Terms, subject always to statutory minimum notice rights.

Please note that if the required standards are not consistently achieved by the end of the extended period, a possible outcome of the final review may be the termination of your employment.

We remain committed to supporting you to succeed in this role. Please sign and return a copy of this letter to confirm receipt.

Yours sincerely,

{{managerName}}
{{companyName}}

---
Internal HR Reference (Remove before sending):
• WARNING: Contractual probation extension does NOT delay the ERA 6-month statutory unfair dismissal threshold.
• Statutory Unfair Dismissal & Written Reasons Protection STILL Triggers On: {{protectionDateFormatted}}
• Latest Safe Notice Cutoff Before 6-Month Cliff ({{noticeSummary}}): {{latestSafeNoticeDateFormatted}}`,
      },
      {
        id: 'confirmation',
        title: '3. Probation Pass / Confirmation Letter',
        badge: 'Successful Completion',
        summary: 'Confirms successful completion of probation and transition to standard post-probation terms.',
        subject: 'Confirmation of Successful Completion of Probation — {{employeeName}}',
        body: `[OPERATIONAL TEMPLATE ONLY — NOT LEGAL ADVICE. Review against your contract of employment before issuing.]

Date: {{asOfDateFormatted}}
Private & Confidential

Dear {{employeeName}},

RE: SUCCESSFUL COMPLETION OF PROBATIONARY PERIOD ({{department}})

Following your probation review meeting on [Insert meeting date], I am delighted to confirm that you have successfully completed your probationary period with {{companyName}}, having joined us on {{startDateFormatted}}.

Confirmed Employment Terms:
• Your permanent appointment as [Insert Job Title] is formally confirmed with effect from [Insert effective date].
• In accordance with your Statement of Main Terms, your post-probation contractual notice period is now [Insert post-probation notice, e.g., 1 month / 4 weeks] (subject to statutory minimums).
• Any post-probation benefits ([e.g., private healthcare / bonus eligibility / enhanced leave — or delete if not applicable]) now apply in line with company policy.

Thank you for your hard work and contribution since joining the team. We look forward to continuing to work with you and supporting your ongoing development.

Yours sincerely,

{{managerName}}
{{companyName}}

---
Internal HR Reference (Remove before sending):
• 6-Month Statutory Protection Date (ERA 2027): {{protectionDateFormatted}}`,
      },
      {
        id: 'dismissal_outcome',
        title: '4. Probation Non-Confirmation / Dismissal Outcome',
        badge: 'High-Risk · Check Notice & EDT',
        summary: 'Operational non-confirmation draft incorporating statutory notice / PILON EDT verification and appeal right.',
        subject: 'Outcome of Probation Review Meeting — Termination of Employment — {{employeeName}}',
        body: `[OPERATIONAL TEMPLATE ONLY — NOT LEGAL ADVICE. HIGH-RISK ACTION: Before issuing, verify (1) zero Day-One statutory risks (discrimination, pregnancy, whistleblowing, H&S), (2) express PILON clause if paying in lieu, and (3) statutory EDT under ERA s.97(2) falls strictly before {{protectionDateFormatted}}.]

Date: {{asOfDateFormatted}}
Private & Confidential

Dear {{employeeName}},

RE: OUTCOME OF PROBATION REVIEW — NON-CONFIRMATION OF APPOINTMENT ({{department}})

Following our probation review meeting held on [Insert meeting date], I am writing to confirm the difficult decision that we are unable to confirm your appointment following your probationary period, and that your employment with {{companyName}} will therefore be terminated.

Reasons Discussed at Your Review:
As discussed during our meeting, the decision has been reached because the required standards for the role have not been consistently met in the following areas:
• [Insert objective, factual summary point 1]
• [Insert objective, factual summary point 2]

Notice Period & Effective Date of Termination (EDT):
• Employment Start Date: {{startDateFormatted}}
• Notice Arrangement: {{noticeArrangementText}}
• Last Day of Employment (EDT): [Confirm final EDT — must be on or before {{lastSafeEdtDateFormatted}} to remain under 6 months' statutory service]

Final Pay & Company Property:
Your final salary payment, including any accrued but untaken statutory holiday pay up to your termination date (and any payment in lieu of notice if applicable), will be paid via normal payroll on [Insert payroll date] subject to standard PAYE tax and National Insurance deductions. Please arrange to return all company equipment, keys, and passes by [Insert date].

Right of Appeal:
In line with ACAS good practice, you have the right to appeal this decision. If you wish to appeal, please set out your grounds in writing to [Insert Appeal Manager name/email] within 5 working days of receiving this letter.

We thank you for your efforts during your time with us and wish you well for the future.

Yours sincerely,

{{managerName}}
{{companyName}}

---
Internal HR Checklist (Remove before sending):
• Statutory 6-Month Unfair Dismissal Protection Date: {{protectionDateFormatted}}
• Last Safe Statutory EDT (incl. ERA s.97(2) 1-week floor): {{lastSafeEdtDateFormatted}}
• Latest Safe Notice Issue Date ({{noticeSummary}}): {{latestSafeNoticeDateFormatted}}
• Statutory Written Reasons (ERA s.92): Mandatory on request once employee reaches 6 months' service (from 1 Jan 2027).`,
      },
    ],
  };

  return config;
});
