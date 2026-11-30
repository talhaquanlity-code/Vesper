/**
 * Pure CSV Parser, Validator, and Generator for Renewal Radar
 * Implements RFC-4180 compliant CSV parsing without third-party dependencies.
 */

import { validateContract } from './validation.js';
import { parseUTCDate, formatUTCDate } from './dateUtils.js';

export const CSV_FIELDS = [
  { key: 'vendor_name', label: 'Vendor Name', required: true },
  { key: 'contract_name', label: 'Contract Name', required: false },
  { key: 'category', label: 'Category', required: false },
  { key: 'start_date', label: 'Start Date', required: false },
  { key: 'end_date', label: 'End Date', required: true },
  { key: 'auto_renews', label: 'Auto Renews', required: false },
  { key: 'notice_period_days', label: 'Notice Period (Days)', required: true },
  { key: 'billing_cycle', label: 'Billing Cycle', required: false },
  { key: 'cost_amount', label: 'Cost Amount', required: true },
  { key: 'owner_name', label: 'Owner Name', required: true },
  { key: 'owner_email', label: 'Owner Email', required: true },
  { key: 'cancellation_instructions', label: 'Cancellation Instructions', required: false },
  { key: 'document_reference', label: 'Document Reference', required: false },
  { key: 'notes', label: 'Notes', required: false }
];

const ALIASES = {
  vendor_name: ['vendor', 'vendor_name', 'provider', 'supplier', 'company', 'organization'],
  contract_name: ['contract', 'contract_name', 'plan', 'agreement', 'title', 'service'],
  category: ['category', 'type', 'service_type'],
  start_date: ['start_date', 'start', 'effective_date', 'commencement'],
  end_date: ['end_date', 'end', 'expiry', 'renewal_date', 'expiration_date'],
  auto_renews: ['auto_renew', 'auto_renews', 'autorenew', 'renewal_type'],
  notice_period_days: ['notice_period', 'notice_days', 'notice_period_days', 'notice', 'notice_required'],
  billing_cycle: ['billing_cycle', 'cycle', 'frequency', 'billing_period'],
  cost_amount: ['cost', 'cost_amount', 'amount', 'price', 'fee', 'rate'],
  owner_name: ['owner', 'owner_name', 'contact', 'assignee', 'lead'],
  owner_email: ['owner_email', 'email', 'contact_email'],
  cancellation_instructions: ['cancellation_instructions', 'cancellation', 'cancel_instructions', 'how_to_cancel'],
  document_reference: ['document_reference', 'document', 'doc_link', 'url', 'contract_link'],
  notes: ['notes', 'comments', 'description', 'remarks']
};

/**
 * RFC-4180 CSV Parser
 * Handles escaped quotes (""), newlines within quotes, and varied line breaks.
 */
export function parseCSV(text) {
  if (!text || typeof text !== 'string') return [];
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (insideQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++; // Skip escaped quote
        } else {
          insideQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        insideQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r') {
        if (nextChar === '\n') i++;
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else if (char === '\n') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  // Final field and row if any
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  // Remove completely empty rows
  return rows.filter(row => row.some(col => col.length > 0));
}

/**
 * Guesses field mappings from raw CSV header names.
 */
export function guessColumnMapping(headers) {
  const mapping = {};
  const normalizedHeaders = headers.map(h => h.toLowerCase().replace(/[^a-z0-9_]/g, '_').trim());

  CSV_FIELDS.forEach(field => {
    const aliases = ALIASES[field.key] || [field.key];
    
    // Pass 1: exact match
    let foundIndex = normalizedHeaders.findIndex(h => aliases.some(alias => h === alias));

    // Pass 2: token match (separated by underscores)
    if (foundIndex === -1) {
      foundIndex = normalizedHeaders.findIndex(h => {
        const tokens = h.split('_');
        return aliases.some(alias => tokens.includes(alias));
      });
    }

    // Pass 3: substring if alias is at least 4 characters
    if (foundIndex === -1) {
      foundIndex = normalizedHeaders.findIndex(h => {
        return aliases.some(alias => alias.length >= 4 && (h.includes(alias) || alias.includes(h)));
      });
    }

    if (foundIndex !== -1) {
      mapping[field.key] = foundIndex;
    }
  });

  return mapping;
}

/**
 * Cleans monetary string into raw float
 * e.g. "$1,250.00" -> 1250
 */
export function sanitizeCurrency(val) {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Normalizes date to YYYY-MM-DD.
 * Supports: YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY.
 * If raw string is non-empty but cannot be formatted, returns raw string so validation catches it.
 */
export function normalizeDate(rawStr, preferredFormat = 'DMY') {
  if (!rawStr) return '';
  const trimmed = String(rawStr).trim();

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // Slashes or hyphens: e.g. 14/03/2026 or 03/14/2026
  const partsMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (partsMatch) {
    const part1 = parseInt(partsMatch[1], 10);
    const part2 = parseInt(partsMatch[2], 10);
    const year = parseInt(partsMatch[3], 10);

    let day, month;
    if (part1 > 12 && part2 <= 12) {
      day = part1;
      month = part2;
    } else if (part2 > 12 && part1 <= 12) {
      day = part2;
      month = part1;
    } else {
      if (preferredFormat === 'MDY') {
        month = part1;
        day = part2;
      } else {
        day = part1;
        month = part2;
      }
    }

    const mStr = String(month).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    return `${year}-${mStr}-${dStr}`;
  }

  // Preserve non-empty invalid string so validation throws specific calendar format error
  return trimmed;
}

/**
 * Normalizes boolean strings
 */
export function normalizeBoolean(val) {
  if (typeof val === 'boolean') return val;
  if (!val) return true; // Default auto-renew to true
  const lower = String(val).toLowerCase().trim();
  if (['false', 'no', '0', 'n', 'off'].includes(lower)) return false;
  return true;
}

/**
 * Normalizes billing cycle string
 */
export function normalizeBillingCycle(val) {
  if (!val) return 'Annual';
  const lower = String(val).toLowerCase().trim();
  if (lower.startsWith('m')) return 'Monthly';
  if (lower.startsWith('q')) return 'Quarterly';
  return 'Annual';
}

/**
 * Validates parsed CSV rows against contract specifications.
 * Returns { validRows: Contract[], failedRows: Array<{ rowNumber, rowData, errors, reason }> }
 */
export function validateCSVRows(rawRows, columnMapping, preferredFormat = 'DMY', todayStr = '') {
  const validRows = [];
  const failedRows = [];

  // rawRows includes data rows (excluding headers)
  rawRows.forEach((row, index) => {
    const rowNumber = index + 2; // 1-indexed, accounting for header row

    // Extract values based on column mapping
    const getValue = (key) => {
      const colIdx = columnMapping[key];
      return colIdx !== undefined && colIdx < row.length ? row[colIdx] : '';
    };

    const vendor_name = getValue('vendor_name');
    const contract_name = getValue('contract_name') || vendor_name;
    const category = getValue('category') || 'SaaS';
    const rawStartDate = getValue('start_date');
    const rawEndDate = getValue('end_date');
    const start_date = normalizeDate(rawStartDate, preferredFormat);
    const end_date = normalizeDate(rawEndDate, preferredFormat);
    const auto_renews = normalizeBoolean(getValue('auto_renews'));
    const notice_period_days = parseInt(getValue('notice_period_days'), 10);
    const billing_cycle = normalizeBillingCycle(getValue('billing_cycle'));
    const cost_amount = sanitizeCurrency(getValue('cost_amount'));
    const owner_name = getValue('owner_name');
    const owner_email = getValue('owner_email');
    const cancellation_instructions = getValue('cancellation_instructions');
    const document_reference = getValue('document_reference');
    const notes = getValue('notes');

    const candidate = {
      vendor_name,
      contract_name,
      category,
      start_date,
      end_date,
      auto_renews,
      notice_period_days: isNaN(notice_period_days) ? null : notice_period_days,
      billing_cycle,
      cost_amount,
      owner_name,
      owner_email,
      cancellation_instructions,
      document_reference,
      notes,
      status: 'Active'
    };

    const result = validateContract(candidate, todayStr);

    if (result.isValid) {
      validRows.push(candidate);
    } else {
      const reasonList = Object.entries(result.errors).map(([field, msg]) => `${field}: ${msg}`);
      failedRows.push({
        rowNumber,
        rowData: row,
        errors: result.errors,
        reason: reasonList.join('; ')
      });
    }
  });

  return { validRows, failedRows };
}

/**
 * Exports failed rows into an RFC-4180 CSV with an appended "validation_error" column.
 */
export function generateFailedRowsCSV(headers, failedRows) {
  const outputHeaders = [...headers, 'validation_error'];
  const lines = [outputHeaders.map(escapeCSVField).join(',')];

  failedRows.forEach(item => {
    const row = [...item.rowData];
    // Pad row if shorter than headers
    while (row.length < headers.length) {
      row.push('');
    }
    row.push(item.reason);
    lines.push(row.map(escapeCSVField).join(','));
  });

  return lines.join('\r\n');
}

/**
 * Generates sample CSV template for users to download.
 */
export function generateSampleCSV() {
  const headers = CSV_FIELDS.map(f => f.key);
  const sample1 = [
    'Datadog',
    'Infrastructure Monitoring Pro',
    'SaaS',
    '2026-03-01',
    '2027-03-01',
    'true',
    '60',
    'Annual',
    '18500',
    'Elena Rostova',
    'elena@acme-corp.internal',
    'Requires certified email to cancellations@datadoghq.com 60 days prior',
    'https://contracts.internal/datadog-2026.pdf',
    'High spend monitoring retainer'
  ];
  const sample2 = [
    'WeWork Global',
    'Berlin HQ Flex Floor 4',
    'Lease',
    '2026-01-01',
    '2026-12-31',
    'true',
    '90',
    'Monthly',
    '4200',
    'Marcus Vance',
    'marcus@acme-corp.internal',
    'Submit termination notice via account portal and notify building director',
    'https://contracts.internal/wework-lease.pdf',
    'Team size may scale down in Q4'
  ];

  return [
    headers.map(escapeCSVField).join(','),
    sample1.map(escapeCSVField).join(','),
    sample2.map(escapeCSVField).join(',')
  ].join('\r\n');
}

/**
 * Generates Spend At Risk CSV export for contracts within the active risk window
 * Columns: Vendor, Drop-dead Date, Days Left, Urgency Tier, Annual Cost, Owner
 */
export function generateSpendAtRiskCSV(contracts = [], riskWindowDays = 60) {
  const headers = ['Vendor', 'Contract Name', 'Category', 'Drop-dead Date', 'Days Left', 'Urgency Tier', 'Annual Cost', 'Owner', 'Owner Email'];

  const filtered = contracts.filter(c => {
    if (c.status !== 'Active') return false;
    const days = c.days_until_notice !== undefined ? c.days_until_notice : 999;
    return days <= riskWindowDays;
  }).sort((a, b) => a.days_until_notice - b.days_until_notice);

  const lines = [headers.map(escapeCSVField).join(',')];

  filtered.forEach(c => {
    const row = [
      c.vendor_name || '',
      c.contract_name || '',
      c.category || '',
      c.drop_dead_date || '',
      c.days_until_notice !== undefined ? c.days_until_notice : '',
      c.urgency_tier || '',
      Math.round(c.annualized_value || c.cost_amount || 0),
      c.owner_name || '',
      c.owner_email || ''
    ];
    lines.push(row.map(escapeCSVField).join(','));
  });

  return lines.join('\r\n');
}

function escapeCSVField(field) {
  if (field === null || field === undefined) return '""';
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
