/**
 * Pure RFC-5545 iCalendar (.ics) Generator
 * Creates calendar events for notice deadlines and reminder thresholds.
 */

import { dropDeadDate, annualizedValue } from './calculations.js';
import { parseUTCDate, addCalendarDays } from './dateUtils.js';

function formatICSDate(dateStr) {
  // YYYY-MM-DD -> YYYYMMDD
  return dateStr.replace(/-/g, '');
}

function escapeICSText(str) {
  if (!str) return '';
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Generates an RFC-5545 ICS string for one or multiple contracts.
 * Can generate events for the Drop-Dead Date and warning thresholds (60, 30, 14, 7, 1).
 */
export function generateICS(contracts = [], options = { includeThresholds: true }) {
  const contractList = Array.isArray(contracts) ? contracts : [contracts];
  const nowStr = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Renewal Radar//B2B Notice Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  contractList.forEach(contract => {
    if (!contract || !contract.end_date) return;
    const dd = dropDeadDate(contract.end_date, contract.notice_period_days);
    const annualCost = annualizedValue(contract.cost_amount, contract.billing_cycle);
    const costFormatted = `$${annualCost.toLocaleString()}`;

    // Base drop-dead date event
    const summary = `Drop-Dead Notice Deadline: ${contract.vendor_name}`;
    const description = [
      `Contract: ${contract.contract_name || contract.vendor_name}`,
      `Category: ${contract.category || 'SaaS'}`,
      `Annual Value: ${costFormatted}`,
      `Notice Deadline: ${dd}`,
      `Contract End Date: ${contract.end_date}`,
      `Owner: ${contract.owner_name} (${contract.owner_email})`,
      `Cancellation Instructions: ${contract.cancellation_instructions || 'None recorded'}`,
      `Document: ${contract.document_reference || 'None'}`
    ].join('\n');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:renewal-radar-${contract.id}-deadline@local`);
    lines.push(`DTSTAMP:${nowStr}`);
    lines.push(`DTSTART;VALUE=DATE:${formatICSDate(dd)}`);
    lines.push(`DTEND;VALUE=DATE:${formatICSDate(addCalendarDays(dd, 1))}`);
    lines.push(`SUMMARY:${escapeICSText(summary)}`);
    lines.push(`DESCRIPTION:${escapeICSText(description)}`);
    lines.push('STATUS:CONFIRMED');
    lines.push('TRANSP:TRANSPARENT');
    lines.push('END:VEVENT');

    // Optional threshold reminder events
    if (options.includeThresholds) {
      [60, 30, 14, 7].forEach(daysPrior => {
        const reminderDate = addCalendarDays(dd, -daysPrior);
        const remSummary = `[${daysPrior}d Notice Warning] ${contract.vendor_name}`;
        const remDescription = `Reminder: Notice deadline for ${contract.vendor_name} is in ${daysPrior} days on ${dd}.\nAnnual cost: ${costFormatted}.\nInstructions: ${contract.cancellation_instructions || 'None'}`;

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:renewal-radar-${contract.id}-rem-${daysPrior}@local`);
        lines.push(`DTSTAMP:${nowStr}`);
        lines.push(`DTSTART;VALUE=DATE:${formatICSDate(reminderDate)}`);
        lines.push(`DTEND;VALUE=DATE:${formatICSDate(addCalendarDays(reminderDate, 1))}`);
        lines.push(`SUMMARY:${escapeICSText(remSummary)}`);
        lines.push(`DESCRIPTION:${escapeICSText(remDescription)}`);
        lines.push('STATUS:CONFIRMED');
        lines.push('TRANSP:TRANSPARENT');
        lines.push('END:VEVENT');
      });
    }
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

