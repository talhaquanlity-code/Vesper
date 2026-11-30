/**
 * Contract Validation Logic
 * Returns plain-language errors (blocking) and warnings (non-blocking).
 */

import { parseUTCDate, diffCalendarDays } from './dateUtils.js';

export const VALID_CATEGORIES = [
  'SaaS',
  'Vendor Retainer',
  'Lease',
  'Insurance',
  'Telecom',
  'Other'
];

export const VALID_BILLING_CYCLES = ['Monthly', 'Quarterly', 'Annual'];
export const VALID_STATUSES = ['Active', 'In Review', 'Renewed', 'Cancelled', 'Archived'];

export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  // Standard RFC-compliant practical regex
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Validates a contract record.
 * Returns { isValid: boolean, errors: Record<string, string>, warnings: Record<string, string> }
 */
export function validateContract(contract, todayStr) {
  const errors = {};
  const warnings = {};

  // Required vendor_name
  if (!contract.vendor_name || !contract.vendor_name.trim()) {
    errors.vendor_name = 'Vendor name is required.';
  }

  // start_date & end_date
  if (!contract.end_date || !contract.end_date.trim()) {
    errors.end_date = 'End date is required.';
  } else {
    const end = parseUTCDate(contract.end_date);
    if (!end) {
      errors.end_date = 'End date must be a valid calendar date in YYYY-MM-DD format.';
    }
  }

  let termDays = null;
  if (contract.start_date && contract.start_date.trim()) {
    const start = parseUTCDate(contract.start_date);
    if (!start) {
      errors.start_date = 'Start date must be a valid calendar date in YYYY-MM-DD format.';
    } else if (contract.end_date && !errors.end_date) {
      termDays = diffCalendarDays(contract.end_date, contract.start_date);
      if (termDays <= 0) {
        errors.end_date = 'End date must fall after the start date.';
      }
    }
  }

  // notice_period_days
  if (contract.notice_period_days === undefined || contract.notice_period_days === null || contract.notice_period_days === '') {
    errors.notice_period_days = 'Notice period days is required.';
  } else {
    const noticeDays = Number(contract.notice_period_days);
    if (isNaN(noticeDays) || !Number.isInteger(noticeDays) || noticeDays < 0 || noticeDays > 365) {
      errors.notice_period_days = 'Notice period must be a whole number between 0 and 365 days.';
    } else if (termDays !== null && termDays > 0 && noticeDays > termDays) {
      warnings.notice_period_days = `Notice period of ${noticeDays} days exceeds the total agreement term of ${termDays} days.`;
    }
  }

  // cost_amount
  if (contract.cost_amount === undefined || contract.cost_amount === null || contract.cost_amount === '') {
    errors.cost_amount = 'Cost amount is required.';
  } else {
    const cost = Number(contract.cost_amount);
    if (isNaN(cost) || cost <= 0) {
      errors.cost_amount = 'Cost amount must be greater than zero.';
    }
  }

  // owner_name
  if (!contract.owner_name || !contract.owner_name.trim()) {
    errors.owner_name = 'Owner name is required.';
  }

  // owner_email
  if (!contract.owner_email || !contract.owner_email.trim()) {
    errors.owner_email = 'Owner email is required.';
  } else if (!isValidEmail(contract.owner_email)) {
    errors.owner_email = 'Please provide a valid email address.';
  }

  // Check end_date in past warning if Active
  if (!errors.end_date && contract.end_date && todayStr) {
    const daysUntilEnd = diffCalendarDays(contract.end_date, todayStr);
    if (daysUntilEnd < 0 && (contract.status === 'Active' || !contract.status)) {
      warnings.end_date = 'This contract end date is already in the past, but is marked as Active.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warnings
  };
}

/**
 * Computes Levenshtein edit distance between two strings (case-insensitive)
 */
export function levenshteinDistance(s1 = '', s2 = '') {
  const a = (s1 || '').toLowerCase().trim();
  const b = (s2 || '').toLowerCase().trim();
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

/**
 * Fuzzy-matches vendorName against existing contracts.
 * Returns the matching contract or null.
 */
export function findDuplicateVendor(vendorName, existingContracts = []) {
  if (!vendorName || typeof vendorName !== 'string') return null;
  const target = vendorName.toLowerCase().trim();
  if (!target) return null;

  for (const c of existingContracts) {
    const existing = (c.vendor_name || '').toLowerCase().trim();
    if (!existing) continue;

    // 1. Exact match (case-insensitive)
    if (target === existing) {
      return c;
    }

    // 2. Substring match for substantial names
    if (target.length >= 4 && existing.length >= 4) {
      if (target.includes(existing) || existing.includes(target)) {
        return c;
      }
    }

    // 3. Typo tolerance (Levenshtein distance <= 2 for strings >= 6 chars)
    const maxLen = Math.max(target.length, existing.length);
    const dist = levenshteinDistance(target, existing);
    if (maxLen >= 6 && dist <= 2) {
      return c;
    }
  }
  return null;
}


