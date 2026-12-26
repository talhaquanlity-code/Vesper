/**
 * Believable Seed Data Generator for Renewal Radar
 * Calculates dates dynamically relative to `today` so tiers and deadlines
 * are always fresh and fully populated upon load.
 */

import { addCalendarDays, formatUTCDate } from '../engine/dateUtils.js';
import { annualizedValue } from '../engine/calculations.js';

export function generateSeedData(todayStr) {
  const baseToday = todayStr || formatUTCDate(new Date());

  // Helper to place drop-dead date relative to today
  // dropDead = today + targetDaysUntilNotice
  // end_date = dropDead + noticePeriod
  // start_date = end_date - termDays
  const makeDates = (daysUntilNoticeTarget, noticeDays, termDays = 365) => {
    const dropDead = addCalendarDays(baseToday, daysUntilNoticeTarget);
    const endDate = addCalendarDays(dropDead, noticeDays);
    const startDate = addCalendarDays(endDate, -termDays);
    return { startDate, endDate, dropDead };
  };

  const rawContracts = [
    // --- 1 & 2: CRITICAL (0 to 14 days) ---
    {
      vendor_name: 'Snowflake Data Cloud',
      contract_name: 'Enterprise Capacity Reservation',
      category: 'SaaS',
      daysTarget: 4, // 4 days until notice deadline (CRITICAL)
      noticeDays: 60,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 54000,
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Submit certified written notice to account-executive@snowflake.com and cc legal@acme.internal 60 days before anniversary.',
      document_reference: 'https://vault.internal/contracts/snowflake-master-2026.pdf',
      notes: 'Storage spend running 18% under budget. Need executive decision on whether to downsize tier or renew.'
    },
    {
      vendor_name: 'Studio Pentagram',
      contract_name: 'Global Design & Brand Retainer',
      category: 'Vendor Retainer',
      daysTarget: 11, // 11 days until notice deadline (CRITICAL)
      noticeDays: 30,
      termDays: 180,
      billing_cycle: 'Monthly',
      cost_amount: 7500, // $90,000 / yr
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Email managing partner directly with 30 days written notice. Retainer ends at final day of the active monthly billing cycle.',
      document_reference: 'https://vault.internal/agreements/pentagram-retainer-h1.pdf',
      notes: 'Brand relaunch completed. Design team suggests shifting to project-based scope rather than monthly recurring retainer.'
    },

    // --- 3, 4, 5: ACTION WINDOW (15 to 45 days) ---
    {
      vendor_name: 'Figma Enterprise',
      contract_name: 'Organization Workspace 75-Seat Tier',
      category: 'SaaS',
      daysTarget: 21, // 21 days (ACTION WINDOW)
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 32400,
      auto_renews: true,
      owner_name: 'Priya Patel',
      owner_email: 'priya.patel@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Organization admin must toggle off auto-renew in Admin Console Billing settings and confirm with assigned customer success manager.',
      document_reference: 'https://vault.internal/contracts/figma-org-2025.pdf',
      notes: 'Currently 14 inactive designer licenses. Can likely renegotiate seat minimum from 75 down to 60.'
    },
    {
      vendor_name: 'WeWork Global',
      contract_name: '12-Desk Private Suite & Hotdesk Add-on',
      category: 'Lease',
      daysTarget: 34, // 34 days (ACTION WINDOW)
      noticeDays: 90,
      termDays: 365,
      billing_cycle: 'Monthly',
      cost_amount: 5200, // $62,400 / yr
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Standard 90-day move-out notification submitted via Account Manager portal. Security deposit returned 30 days post vacating.',
      document_reference: 'https://vault.internal/leases/wework-suite-4b.pdf',
      notes: 'Hybrid attendance is steady at 60%. Consider reviewing 6-month flexible term renewal.'
    },
    {
      vendor_name: 'Datadog Observability',
      contract_name: 'APM & Infrastructure Monitoring Pro',
      category: 'SaaS',
      daysTarget: 42, // 42 days (ACTION WINDOW)
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Quarterly',
      cost_amount: 8250, // $33,000 / yr
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Notice must be submitted through Datadog customer portal support ticket or via email to renewals@datadoghq.com.',
      document_reference: 'https://vault.internal/contracts/datadog-pro.pdf',
      notes: 'Log ingestion exceeded anticipated volume in Q2. Engineering wants to review log indexing retention rules before signing next term.'
    },

    // --- 6, 7, 8, 9, 10, 11, 12, 13, 14: SAFE (> 45 days) & ADDITIONAL WEEKS ---
    {
      vendor_name: 'MongoDB Atlas',
      contract_name: 'Multi-Region Production Dedicated Cluster',
      category: 'SaaS',
      daysTarget: 27, // Week 4 (ACTION WINDOW)
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Monthly',
      cost_amount: 1400, // $16,800 / yr
      auto_renews: true,
      owner_name: 'Priya Patel',
      owner_email: 'priya.patel@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Terminate cluster via Atlas admin console and delete project workspace before billing cycle cutoff.',
      document_reference: 'https://vault.internal/contracts/mongodb-atlas-2025.pdf',
      notes: 'Primary transactional database. Autoscaling limits reviewed quarterly.'
    },
    {
      vendor_name: 'KPMG Advisory',
      contract_name: 'Annual Corporate Tax & Transfer Pricing Retainer',
      category: 'Vendor Retainer',
      daysTarget: 54, // Week 8 (SAFE)
      noticeDays: 45,
      termDays: 365,
      billing_cycle: 'Quarterly',
      cost_amount: 11250, // $45,000 / yr
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Send written notice to audit engagement partner 45 days prior to fiscal year close.',
      document_reference: 'https://vault.internal/agreements/kpmg-tax-retainer.pdf',
      notes: 'Transfer pricing documentation for UK entity finalized.'
    },
    {
      vendor_name: 'Equinix Data Hub',
      contract_name: 'Secured Co-location Cage 48U High-Density',
      category: 'Telecom',
      daysTarget: 62, // Week 9 (SAFE)
      noticeDays: 60,
      termDays: 730,
      billing_cycle: 'Monthly',
      cost_amount: 3200, // $38,400 / yr
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Notice submitted via Equinix Customer Portal with de-installation ticket reference.',
      document_reference: 'https://vault.internal/contracts/equinix-dc11.pdf',
      notes: 'Physical infrastructure backup. Power utilization running at 68% capacity.'
    },
    {
      vendor_name: 'Travelers Casualty',
      contract_name: 'Commercial Property & Business Interruption',
      category: 'Insurance',
      daysTarget: 69, // Week 10 (SAFE)
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 14200,
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Broker notification to Aon risk team 30 days before anniversary.',
      document_reference: 'https://vault.internal/insurance/travelers-policy.pdf',
      notes: 'Annual policy review pending building valuation update.'
    },
    {
      vendor_name: 'Lumen Technologies',
      contract_name: 'Primary 10Gbps Dedicated Fiber Circuit',
      category: 'Telecom',
      daysTarget: 78, // Week 11 (SAFE)
      noticeDays: 60,
      termDays: 730, // 2 year
      billing_cycle: 'Monthly',
      cost_amount: 2100, // $25,200 / yr
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Certified mail to Lumen Enterprise Terminations department in Broomfield, CO. Minimum 60 calendar days required.',
      document_reference: 'https://vault.internal/contracts/lumen-fiber-circuit.pdf',
      notes: 'SLA uptime has been 99.99%. Benchmark competing quotes from Cogent in month 20.'
    },
    {
      vendor_name: 'Linear App',
      contract_name: 'Plus Plan Organization License',
      category: 'SaaS',
      daysTarget: 92, // Week 13 (SAFE)
      noticeDays: 14,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 9600,
      auto_renews: true,
      owner_name: 'Priya Patel',
      owner_email: 'priya.patel@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Workspace admin settings -> Billing -> Downgrade to Free tier. Takes effect at term expiration.',
      document_reference: 'https://vault.internal/contracts/linear-2025.pdf',
      notes: 'Primary engineering backlog and project planning tool. Highly loved by product team.'
    },
    {
      vendor_name: 'Stripe Payments',
      contract_name: 'Custom Enterprise Processing & Treasury Retainer',
      category: 'Other',
      daysTarget: 103, // Week 15 (SAFE)
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 12000,
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Notify dedicated strategic account manager via Stripe portal.',
      document_reference: 'https://vault.internal/contracts/stripe-treasury-2025.pdf',
      notes: 'Custom interchange rate agreement for international volumes.'
    },
    {
      vendor_name: 'Chubb Commercial',
      contract_name: 'Corporate Cyber Risk & Tech E&O Policy',
      category: 'Insurance',
      daysTarget: 110, // Week 16 (SAFE)
      noticeDays: 45,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 19500,
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Notice sent to commercial insurance broker Marsh McLennan. Requires updated security risk questionnaire 30 days prior.',
      document_reference: 'https://vault.internal/insurance/chubb-cyber-policy.pdf',
      notes: 'Completed SOC2 Type II audit reduces baseline premium liability by 10% for next term.'
    },
    {
      vendor_name: 'Salesforce Enterprise',
      contract_name: 'Sales Cloud Unlimited Edition (40 Seats)',
      category: 'SaaS',
      daysTarget: 140, // Week 20 (SAFE)
      noticeDays: 60,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 72000,
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Written non-renewal notice must be received by Salesforce renewals team 60 days before annual renewal date.',
      document_reference: 'https://vault.internal/contracts/salesforce-unlimited.pdf',
      notes: 'Revenue operations team assessing migration to HubSpot vs renewing multi-year enterprise agreement.'
    },

    // --- 10 & 11: MISSED (< 0 days) ---
    {
      vendor_name: 'Zoom Video Communications',
      contract_name: 'Enterprise Zoom Rooms & Large Meetings',
      category: 'Telecom',
      daysTarget: -18, // 18 days passed deadline (MISSED)
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 14800,
      auto_renews: true,
      owner_name: 'Priya Patel',
      owner_email: 'priya.patel@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Requires 30 days notice to zoom-renewals@zoom.us. Window for this term has closed; next exit window opens in 11 months.',
      document_reference: 'https://vault.internal/contracts/zoom-enterprise.pdf',
      notes: 'Notice window passed on 18 days ago. Contract is locked in for the upcoming term. Placed on calendar watch for next cycle.'
    },
    {
      vendor_name: 'Cisco Meraki Cloud',
      contract_name: 'Network Hardware License & Advanced Security',
      category: 'Other',
      daysTarget: -5, // 5 days passed deadline (MISSED)
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 8900,
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Channel partner renewal agreement. Cancellation must be processed through CDW account manager.',
      document_reference: 'https://vault.internal/contracts/meraki-licensing.pdf',
      notes: 'Notice window missed by 5 days. Hardwired switches rely on this license; auto-renew allowed to proceed.'
    },

    // --- 12: IN REVIEW ---
    {
      vendor_name: 'Notion Labs',
      contract_name: 'Notion Enterprise Workspace with AI',
      category: 'SaaS',
      daysTarget: 19, // 19 days
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 21600,
      auto_renews: true,
      owner_name: 'Priya Patel',
      owner_email: 'priya.patel@acme.internal',
      status: 'In Review',
      cancellation_instructions: 'Send written notice to team@makenotion.com or toggle billing tier via billing page.',
      document_reference: 'https://vault.internal/contracts/notion-enterprise.pdf',
      notes: 'Procurement team reviewing active license utilization and AI add-on adoption.'
    },

    // --- 13: CANCELLED ---
    {
      vendor_name: 'HubSpot Marketing Hub',
      contract_name: 'Legacy Marketing Hub Enterprise',
      category: 'SaaS',
      daysTarget: -40,
      noticeDays: 45,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 28800,
      auto_renews: false,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Cancelled',
      cancel_notice_sent_on: addCalendarDays(baseToday, -45),
      cancellation_instructions: 'Formal notice served via portal and accepted by HubSpot account team.',
      document_reference: 'https://vault.internal/contracts/hubspot-termination.pdf',
      notes: 'Cancelled in favor of streamlined inbound toolset. Full annual savings achieved.'
    },

    // --- 14: RENEWED ---
    {
      vendor_name: 'GitHub Enterprise',
      contract_name: 'Enterprise Cloud & Copilot Business (50 Seats)',
      category: 'SaaS',
      daysTarget: 320, // Clean rolled forward term
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 24000,
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Renewed',
      cancellation_instructions: 'Notify Microsoft/GitHub enterprise rep or adjust seat count prior to 30-day notice cutoff.',
      document_reference: 'https://vault.internal/contracts/github-enterprise-2026.pdf',
      notes: 'Renewed for another full year with Copilot enterprise enablement.'
    },
    // --- 15..22: AGGRESSIVE COVERAGE ACROSS WEEKS 0..14 ---
    {
      vendor_name: 'Okta Workforce Identity',
      contract_name: 'SSO & Universal Directory (250 Users)',
      category: 'SaaS',
      daysTarget: 2,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 38400,
      auto_renews: true,
      owner_name: 'Elena Rostova',
      owner_email: 'elena.rostova@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Submit non-renewal notice via Okta Support Portal 30 days prior.',
      document_reference: 'https://vault.internal/contracts/okta-sso.pdf',
      notes: 'Critical identity provider; confirm seat true-up.'
    },
    {
      vendor_name: 'AWS Enterprise Support',
      contract_name: 'Cloud Infrastructure & TAM Retainer',
      category: 'SaaS',
      daysTarget: 16,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Monthly',
      cost_amount: 6500,
      auto_renews: true,
      owner_name: 'David Kim',
      owner_email: 'david.kim@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Notify AWS enterprise account manager in writing.',
      document_reference: 'https://vault.internal/contracts/aws-edp.pdf',
      notes: 'Evaluating 3-year Savings Plan commitment.'
    },
    {
      vendor_name: 'CrowdStrike Falcon',
      contract_name: 'Endpoint Detection & MDR Coverage',
      category: 'SaaS',
      daysTarget: 29,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 42000,
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Email renewals@crowdstrike.com 30 days prior.',
      document_reference: 'https://vault.internal/contracts/crowdstrike.pdf',
      notes: 'Security audit complete; license count matches headcount.'
    },
    {
      vendor_name: 'Atlassian Enterprise',
      contract_name: 'Jira Software & Confluence Cloud',
      category: 'SaaS',
      daysTarget: 49,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 29500,
      auto_renews: true,
      owner_name: 'Priya Patel',
      owner_email: 'priya.patel@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Disable auto-renew in Atlassian Admin billing console.',
      document_reference: 'https://vault.internal/contracts/atlassian.pdf',
      notes: 'Consolidating sandbox instances before renewal.'
    },
    {
      vendor_name: 'Cloudflare Enterprise',
      contract_name: 'WAF, Zero Trust & Global CDN',
      category: 'Telecom',
      daysTarget: 74,
      noticeDays: 45,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 31200,
      auto_renews: true,
      owner_name: 'David Kim',
      owner_email: 'david.kim@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Written notice to Cloudflare enterprise CSM.',
      document_reference: 'https://vault.internal/contracts/cloudflare.pdf',
      notes: 'Bandwidth utilization steady.'
    },
    {
      vendor_name: 'Gong Revenue AI',
      contract_name: 'Revenue Intelligence (40 Seats)',
      category: 'SaaS',
      daysTarget: 84,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 46000,
      auto_renews: true,
      owner_name: 'Marcus Vance',
      owner_email: 'marcus.vance@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Submit written notice to renewals@gong.io.',
      document_reference: 'https://vault.internal/contracts/gong.pdf',
      notes: 'Sales team reviewing seat adoption.'
    },
    {
      vendor_name: 'Slack Enterprise Grid',
      contract_name: 'Company-Wide Messaging & Compliance',
      category: 'SaaS',
      daysTarget: 92,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 27600,
      auto_renews: true,
      owner_name: 'Sarah Jenkins',
      owner_email: 'sarah.jenkins@acme.internal',
      status: 'Active',
      cancellation_instructions: 'Salesforce/Slack enterprise order form non-renewal.',
      document_reference: 'https://vault.internal/contracts/slack-grid.pdf',
      notes: 'Active daily usage at 96%.'
    },
    {
      vendor_name: 'Workday HCM',
      contract_name: 'Core HRIS & Payroll Suite',
      category: 'SaaS',
      daysTarget: 102,
      noticeDays: 60,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 72000,
      auto_renews: true,
      owner_name: 'Sarah Jenkins',
      owner_email: 'sarah.jenkins@acme.internal',
      status: 'Renewed',
      cancellation_instructions: '90-day written notice to Workday account executive.',
      document_reference: 'https://vault.internal/contracts/workday.pdf',
      notes: 'Multi-year rate lock confirmed.'
    },
    // --- 23 & 24: HISTORICAL CANCELLED AGREEMENTS FOR MULTI-MONTH SAVINGS LEDGER ---
    {
      vendor_name: 'SendGrid Pro',
      contract_name: 'Dedicated IP & Transactional Email Relay',
      category: 'SaaS',
      daysTarget: -112,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Annual',
      cost_amount: 14400,
      auto_renews: false,
      owner_name: 'David Kim',
      owner_email: 'david.kim@acme.internal',
      status: 'Cancelled',
      cancel_notice_sent_on: addCalendarDays(baseToday, -118),
      cancellation_instructions: 'Terminated via Twilio SendGrid billing console prior to renewal anniversary.',
      document_reference: 'https://vault.internal/contracts/sendgrid-termination.pdf',
      notes: 'Consolidated outbound transactional email pipelines into AWS SES.'
    },
    {
      vendor_name: 'Deloitte Digital Studio',
      contract_name: 'Quarterly BI Analytics & Executive Reporting',
      category: 'Vendor Retainer',
      daysTarget: -18,
      noticeDays: 30,
      termDays: 365,
      billing_cycle: 'Quarterly',
      cost_amount: 4500, // $18,000 / yr
      auto_renews: false,
      owner_name: 'Sarah Jenkins',
      owner_email: 'sarah.jenkins@acme.internal',
      status: 'Cancelled',
      cancel_notice_sent_on: addCalendarDays(baseToday, -24),
      cancellation_instructions: 'Written termination served to engagement director 30 days ahead of quarter close.',
      document_reference: 'https://vault.internal/agreements/deloitte-bi-exit.pdf',
      notes: 'Transitioned executive dashboarding in-house; eliminated external retainer.'
    }
  ];

  // Historical renegotiations keyed by vendor_name so contract.history & decisionLog stay in sync
  const pastRenegotiationsByVendor = {
    'KPMG Advisory': {
      daysAgo: 148,
      saved: 9500,
      note: 'Capped partner advisory hours and blended tax filing rate down by 17%.'
    },
    'Equinix Data Hub': {
      daysAgo: 112,
      saved: 4800,
      note: 'Eliminated unused cross-connect ports and locked multi-cabinet power tariff.'
    },
    'WeWork Global': {
      daysAgo: 84,
      saved: 11400,
      note: 'Removed 6 unused hotdesk overflow passes while preserving private 12-desk suite.'
    },
    'Snowflake Data Cloud': {
      daysAgo: 60,
      saved: 6000,
      note: 'Successfully negotiated a 10% capacity reservation rebate with vendor representative.'
    },
    'Chubb Commercial': {
      daysAgo: 21,
      saved: 3900,
      note: 'Applied SOC2 Type II continuous compliance credit to cyber risk endorsement.'
    },
    'Lumen Technologies': {
      daysAgo: 12,
      saved: 4200,
      note: 'Benchmarked competing fiber quotes from Cogent to secure a 14% circuit rate cut.'
    },
    'CrowdStrike Falcon': {
      daysAgo: 7,
      saved: 7200,
      note: 'Bundled MDR endpoint modules and removed 25 decommissioned contractor seats.'
    }
  };

  const contracts = [];
  const decisionLog = [];

  rawContracts.forEach((item, idx) => {
    const id = `contract_${idx + 1}`;
    const { startDate, endDate } = makeDates(item.daysTarget, item.noticeDays, item.termDays);

    const contractHistory = [
      {
        id: `hist_${id}_init`,
        date: addCalendarDays(startDate, 5),
        action: 'Created',
        note: 'Initial contract commitment entered into Vesper.',
        savingsDelta: 0
      }
    ];

    if (item.status === 'Cancelled') {
      const annualSaved = annualizedValue(item.cost_amount, item.billing_cycle);
      contractHistory.unshift({
        id: `hist_${id}_cancelled`,
        date: item.cancel_notice_sent_on || baseToday,
        action: 'Cancelled',
        note: 'Formal non-renewal notice served to vendor. Saved full annual term.',
        savingsDelta: annualSaved
      });
    } else if (item.status === 'Renewed') {
      contractHistory.unshift({
        id: `hist_${id}_renewed`,
        date: addCalendarDays(baseToday, -10),
        action: 'Renewed',
        note: 'Terms confirmed with vendor and approved for roll forward.',
        savingsDelta: 0
      });
    } else if (item.status === 'In Review') {
      contractHistory.unshift({
        id: `hist_${id}_reviewed`,
        date: addCalendarDays(baseToday, -3),
        action: 'Reviewed',
        note: 'Contract marked for procurement review.',
        savingsDelta: 0
      });
    }

    const renego = pastRenegotiationsByVendor[item.vendor_name];
    if (renego) {
      contractHistory.unshift({
        id: `hist_${id}_renegotiated`,
        date: addCalendarDays(baseToday, -renego.daysAgo),
        action: 'Renegotiated',
        note: renego.note,
        savingsDelta: renego.saved
      });
    }

    const contract = {
      id,
      vendor_name: item.vendor_name,
      contract_name: item.contract_name,
      category: item.category,
      start_date: startDate,
      end_date: endDate,
      auto_renews: item.auto_renews,
      notice_period_days: item.noticeDays,
      billing_cycle: item.billing_cycle,
      cost_amount: item.cost_amount,
      owner_name: item.owner_name,
      owner_email: item.owner_email,
      status: item.status,
      cancellation_instructions: item.cancellation_instructions,
      document_reference: item.document_reference,
      notes: item.notes,
      cancel_notice_sent_on: item.cancel_notice_sent_on || null,
      history: contractHistory,
      document_attachment: id === 'contract_1' ? {
        name: 'Snowflake_Enterprise_Master_Agreement_2026.pdf',
        type: 'application/pdf',
        size: 524288,
        dataUrl: 'data:application/pdf;base64,JVBERi0xLjQKJcfsj6...SamplePDF'
      } : id === 'contract_2' ? {
        name: 'Studio_Pentagram_Brand_Retainer_SOW.pdf',
        type: 'application/pdf',
        size: 348160,
        dataUrl: 'data:application/pdf;base64,JVBERi0xLjQKJcfsj6...SamplePDF'
      } : null
    };

    contracts.push(contract);

    // Initial Created log entry
    decisionLog.push({
      id: `log_${id}_created`,
      contract_id: id,
      action_taken: 'Created',
      timestamp: addCalendarDays(startDate, 5),
      cost_saved: 0,
      notes: 'Initial contract agreement entered into Vesper.'
    });

    // Special log entries for Cancelled, Renewed, In Review
    if (item.status === 'Cancelled') {
      const annualSaved = annualizedValue(item.cost_amount, item.billing_cycle);
      decisionLog.push({
        id: `log_${id}_cancelled`,
        contract_id: id,
        action_taken: 'Cancelled',
        timestamp: item.cancel_notice_sent_on || baseToday,
        cost_saved: annualSaved,
        notes: 'Formal non-renewal notice served to vendor. Saved full annual term.'
      });
    } else if (item.status === 'Renewed') {
      decisionLog.push({
        id: `log_${id}_renewed`,
        contract_id: id,
        action_taken: 'Renewed',
        timestamp: addCalendarDays(baseToday, -10),
        cost_saved: 0,
        notes: 'Terms confirmed with vendor and approved for roll forward.'
      });
    } else if (item.status === 'In Review') {
      decisionLog.push({
        id: `log_${id}_reviewed`,
        contract_id: id,
        action_taken: 'Reviewed',
        timestamp: addCalendarDays(baseToday, -3),
        cost_saved: 0,
        notes: 'Contract marked for procurement review.'
      });
    }
    if (renego) {
      decisionLog.push({
        id: `log_${id}_renegotiated`,
        contract_id: id,
        vendor_name: item.vendor_name,
        action_taken: 'Renegotiated',
        timestamp: addCalendarDays(baseToday, -renego.daysAgo),
        cost_saved: renego.saved,
        notes: renego.note
      });
    }
  });

  return { contracts, decisionLog, reminders: [] };
}

