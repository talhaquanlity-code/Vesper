import { describe, it, expect } from 'vitest';
import { generateICS } from '../calendar.js';

describe('iCalendar Generator', () => {
  it('generates valid RFC-5545 calendar data', () => {
    const contracts = [
      {
        id: 'c123',
        vendor_name: 'Figma Enterprise',
        contract_name: 'Organization Plan',
        category: 'SaaS',
        end_date: '2027-04-15',
        notice_period_days: 45,
        billing_cycle: 'Annual',
        cost_amount: 14400,
        owner_name: 'Alex Wright',
        owner_email: 'alex@company.com',
        cancellation_instructions: 'Notify account manager via email'
      }
    ];

    const ics = generateICS(contracts);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('Drop-Dead Notice Deadline: Figma Enterprise');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270301'); // 2027-04-15 minus 45 days = 2027-03-01
    expect(ics).toContain('END:VCALENDAR');
  });
});

