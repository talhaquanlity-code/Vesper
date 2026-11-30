import { describe, it, expect } from 'vitest';
import {
  parseCSV,
  guessColumnMapping,
  sanitizeCurrency,
  normalizeDate,
  validateCSVRows,
  generateSampleCSV,
  generateSpendAtRiskCSV
} from '../csv.js';

describe('CSV Parser and Validator', () => {
  it('parses standard RFC-4180 CSV with quotes and commas', () => {
    const csvData = `vendor,cost,notes\n"Acme, Inc.",$1200,"Multi-line\nContract Note"`;
    const rows = parseCSV(csvData);
    expect(rows).toHaveLength(2);
    expect(rows[1][0]).toBe('Acme, Inc.');
    expect(rows[1][1]).toBe('$1200');
    expect(rows[1][2]).toBe('Multi-line\nContract Note');
  });

  it('guesses column mapping from common header aliases', () => {
    const headers = ['Vendor Name', 'Notice Period', 'Annual Cost', 'Owner Email', 'End'];
    const mapping = guessColumnMapping(headers);
    expect(mapping.vendor_name).toBe(0);
    expect(mapping.notice_period_days).toBe(1);
    expect(mapping.cost_amount).toBe(2);
    expect(mapping.owner_email).toBe(3);
    expect(mapping.end_date).toBe(4);
  });

  it('sanitizes currency strings with symbols and commas', () => {
    expect(sanitizeCurrency('$48,200.50')).toBe(48200.5);
    expect(sanitizeCurrency('€ 1.200,00')).toBe(1.2);
    expect(sanitizeCurrency('3500')).toBe(3500);
  });

  it('normalizes multiple date formats (ISO, DMY, MDY)', () => {
    expect(normalizeDate('2026-11-30')).toBe('2026-11-30');
    // Unambiguous day 25
    expect(normalizeDate('25/12/2026')).toBe('2026-12-25');
    // Ambiguous: DMY preferred vs MDY
    expect(normalizeDate('05/11/2026', 'DMY')).toBe('2026-11-05');
    expect(normalizeDate('05/11/2026', 'MDY')).toBe('2026-05-11');
  });

  it('reports plain-language errors for invalid rows', () => {
    const headers = ['vendor_name', 'end_date', 'notice_period_days', 'cost_amount', 'owner_name', 'owner_email'];
    const mapping = {
      vendor_name: 0,
      end_date: 1,
      notice_period_days: 2,
      cost_amount: 3,
      owner_name: 4,
      owner_email: 5
    };
    const rawRows = [
      ['Good Vendor', '2027-01-01', '30', '1200', 'Jane', 'jane@good.com'],
      ['', '2027-01-01', '30', '1200', 'Jane', 'jane@good.com'], // missing vendor
      ['Bad Date', 'invalid-date', '30', '1200', 'Jane', 'jane@good.com'], // bad date
      ['Bad Email', '2027-01-01', '30', '1200', 'Jane', 'not-an-email'] // bad email
    ];

    const result = validateCSVRows(rawRows, mapping, 'DMY', '2026-01-01');
    expect(result.validRows).toHaveLength(1);
    expect(result.failedRows).toHaveLength(3);
    expect(result.failedRows[0].reason).toContain('Vendor name is required');
    expect(result.failedRows[1].reason).toContain('End date must be a valid calendar date');
    expect(result.failedRows[2].reason).toContain('valid email address');
  });

  it('generates a clean sample CSV template', () => {
    const sample = generateSampleCSV();
    expect(sample).toContain('vendor_name');
    expect(sample).toContain('Datadog');
  });

  it('generates spend-at-risk CSV report for contracts within window', () => {
    const contracts = [
      { vendor_name: 'Vendor A', status: 'Active', days_until_notice: 20, annualized_value: 12000, urgency_tier: 'Action Window', owner_name: 'Elena' },
      { vendor_name: 'Vendor B', status: 'Active', days_until_notice: 80, annualized_value: 30000, urgency_tier: 'Safe', owner_name: 'Marcus' }
    ];
    const csv = generateSpendAtRiskCSV(contracts, 30);
    expect(csv).toContain('Vendor,Contract Name,Category');
    expect(csv).toContain('Vendor A');
    expect(csv).not.toContain('Vendor B');
  });
});

