/**
 * Pure UTC Date Arithmetic
 * Ensures zero timezone or DST drift across leap years and month boundaries.
 */

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Checks if a given year is a leap year.
 */
export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

/**
 * Returns the number of days in a given year and month (1-12).
 */
export function getDaysInMonth(year, month) {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if ([4, 6, 9, 11].includes(month)) {
    return 30;
  }
  return 31;
}

/**
 * Parses YYYY-MM-DD string into a UTC Date object at 00:00:00.
 */
export function parseUTCDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (month < 1 || month > 12) return null;
  const maxDays = getDaysInMonth(year, month);
  if (day < 1 || day > maxDays) return null;
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
}

/**
 * Formats a Date object as YYYY-MM-DD in UTC.
 */
export function formatUTCDate(date) {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) return '';
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a date string (YYYY-MM-DD) into editorial prose: "14 March 2027"
 */
export function formatEditorialDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  const day = d.getUTCDate();
  const monthName = MONTH_NAMES[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  return `${day} ${monthName} ${year}`;
}

/**
 * Calculates calendar day difference (d1 - d2).
 * Result is an integer (positive if d1 > d2, negative if d1 < d2).
 */
export function diffCalendarDays(d1Str, d2Str) {
  const d1 = parseUTCDate(d1Str);
  const d2 = parseUTCDate(d2Str);
  if (!d1 || !d2) return 0;
  const msDiff = d1.getTime() - d2.getTime();
  return Math.round(msDiff / 86400000);
}

/**
 * Adds (or subtracts) a specific number of calendar days to a YYYY-MM-DD string.
 */
export function addCalendarDays(dateStr, days) {
  const d = parseUTCDate(dateStr);
  if (!d) return '';
  d.setUTCDate(d.getUTCDate() + days);
  return formatUTCDate(d);
}

/**
 * Adds months to a YYYY-MM-DD string with calendar-aware month-end clamping.
 * Example: Jan 31 + 1 month = Feb 28 (or Feb 29 in leap year).
 */
export function addMonthsClamped(dateStr, monthsToAdd) {
  const d = parseUTCDate(dateStr);
  if (!d) return '';
  const startYear = d.getUTCFullYear();
  const startMonth = d.getUTCMonth() + 1; // 1-12
  const startDay = d.getUTCDate();

  const totalMonths = startMonth + monthsToAdd;
  let targetYear = startYear + Math.floor((totalMonths - 1) / 12);
  let targetMonth = ((totalMonths - 1) % 12 + 12) % 12 + 1;

  const maxDays = getDaysInMonth(targetYear, targetMonth);
  const targetDay = Math.min(startDay, maxDays);

  const targetDate = new Date(Date.UTC(targetYear, targetMonth - 1, targetDay, 0, 0, 0, 0));
  return formatUTCDate(targetDate);
}

/**
 * Calculates the duration between two dates in calendar months.
 * If clean months cannot be determined, approximates or falls back to 12.
 */
export function computeTermMonths(startDateStr, endDateStr) {
  const start = parseUTCDate(startDateStr);
  const end = parseUTCDate(endDateStr);
  if (!start || !end || end <= start) return 12;

  const yearDiff = end.getUTCFullYear() - start.getUTCFullYear();
  const monthDiff = end.getUTCMonth() - start.getUTCMonth();
  const dayDiff = end.getUTCDate() - start.getUTCDate();

  let months = yearDiff * 12 + monthDiff;
  // If the day-of-month is within 3 days of exact anniversary, consider it exact months
  if (Math.abs(dayDiff) <= 3 && months > 0) {
    return months;
  }

  // Fallback to total calendar days divided by average month length
  const totalDays = diffCalendarDays(endDateStr, startDateStr);
  const approxMonths = Math.round(totalDays / 30.4375);
  return approxMonths > 0 ? approxMonths : 12;
}

