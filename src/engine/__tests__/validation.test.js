import { describe, it, expect } from 'vitest';
import { validateContract, isValidEmail, findDuplicateVendor } from '../validation.js';

describe('Contract Validation', () => {
  const validContract = {
    vendor_name: 'Slack Technologies',
    contract_name: 'Business+ Plan',
    category: 'SaaS',
    start_date: '2026-01-01',
    end_date: '2027-01-01',
    auto_renews: true,
    notice_period_days: 30,
    billing_cycle: 'Annual',
    cost_amount: 15000,
    owner_name: 'Sarah Chen',
    owner_email: 'sarah@company.internal'
  };

  it('validates a correct contract record', () => {
    const res = validateContract(validContract, '2026-06-01');
    expect(res.isValid).toBe(true);
    expect(Object.keys(res.errors)).toHaveLength(0);
  });

  it('enforces email syntax format', () => {
    expect(isValidEmail('valid.name@company.com')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('missing@domain')).toBe(false);
  });

  it('blocks when end_date is before start_date', () => {
    const invalid = { ...validContract, end_date: '2025-12-31' };
    const res = validateContract(invalid, '2026-06-01');
    expect(res.isValid).toBe(false);
    expect(res.errors.end_date).toContain('End date must fall after the start date');
  });

  it('blocks non-positive cost amounts', () => {
    const invalidZero = { ...validContract, cost_amount: 0 };
    const invalidNeg = { ...validContract, cost_amount: -50 };
    expect(validateContract(invalidZero).isValid).toBe(false);
    expect(validateContract(invalidNeg).isValid).toBe(false);
  });

  it('warns (does not block) when notice period exceeds term length', () => {
    // 30 days term, but 60 days notice
    const withWarning = {
      ...validContract,
      start_date: '2026-01-01',
      end_date: '2026-01-31',
      notice_period_days: 60
    };
    const res = validateContract(withWarning, '2026-01-10');
    expect(res.isValid).toBe(true);
    expect(res.warnings.notice_period_days).toContain('exceeds the total agreement term');
  });

  it('warns when an Active contract has end_date in the past', () => {
    const pastContract = {
      ...validContract,
      start_date: '2025-01-01',
      end_date: '2025-12-31',
      status: 'Active'
    };
    const res = validateContract(pastContract, '2026-06-01');
    expect(res.warnings.end_date).toContain('already in the past');
  });

  it('detects duplicate vendors via exact, substring, or fuzzy matching', () => {
    const existing = [
      { id: 'c1', vendor_name: 'Snowflake Data Cloud' },
      { id: 'c2', vendor_name: 'Datadog Observability' }
    ];

    expect(findDuplicateVendor('snowflake data cloud', existing)).toBeTruthy();
    expect(findDuplicateVendor('Snowflake', existing)).toBeTruthy();
    expect(findDuplicateVendor('Datadog', existing)).toBeTruthy();
    expect(findDuplicateVendor('DataDog Observability', existing)).toBeTruthy();
    expect(findDuplicateVendor('HubSpot Marketing', existing)).toBeNull();
  });
});

