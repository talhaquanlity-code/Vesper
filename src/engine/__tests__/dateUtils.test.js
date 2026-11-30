import { describe, it, expect } from 'vitest';
import {
  parseUTCDate,
  formatUTCDate,
  formatEditorialDate,
  diffCalendarDays,
  addCalendarDays,
  addMonthsClamped,
  computeTermMonths,
  isLeapYear
} from '../dateUtils.js';
import { dropDeadDate } from '../calculations.js';

describe('Date Utilities', () => {
  it('identifies leap years accurately', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2020)).toBe(true);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(2026)).toBe(false);
  });

  it('parses and formats UTC dates without time-zone or DST drift', () => {
    const d = parseUTCDate('2027-03-14');
    expect(d.getUTCFullYear()).toBe(2027);
    expect(d.getUTCMonth()).toBe(2); // March
    expect(d.getUTCDate()).toBe(14);
    expect(formatUTCDate(d)).toBe('2027-03-14');
  });

  it('formats dates in calm editorial prose', () => {
    expect(formatEditorialDate('2027-03-14')).toBe('14 March 2027');
    expect(formatEditorialDate('2026-01-01')).toBe('1 January 2026');
  });

  it('computes exact calendar day differences', () => {
    expect(diffCalendarDays('2026-03-01', '2026-02-01')).toBe(28); // 2026 is non-leap
    expect(diffCalendarDays('2024-03-01', '2024-02-01')).toBe(29); // 2024 is leap
  });

  it('adds calendar days', () => {
    expect(addCalendarDays('2026-02-27', 3)).toBe('2026-03-02');
    expect(addCalendarDays('2024-02-27', 3)).toBe('2024-03-01');
  });

  it('adds months with month-end clamping', () => {
    expect(addMonthsClamped('2025-01-31', 1)).toBe('2025-02-28');
    expect(addMonthsClamped('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonthsClamped('2026-08-31', 1)).toBe('2026-09-30');
    expect(addMonthsClamped('2026-01-15', 12)).toBe('2027-01-15');
  });

  it('computes term months between dates', () => {
    expect(computeTermMonths('2026-01-01', '2027-01-01')).toBe(12);
    expect(computeTermMonths('2026-01-01', '2026-04-01')).toBe(3);
    expect(computeTermMonths('2026-01-01', '2026-02-01')).toBe(1);
  });

  describe('DST and Month-End / Leap-Year Edge Cases for Drop-Dead Date', () => {
    it('handles US spring-forward DST transition without 23-hour day drift', () => {
      // In US, March 8, 2026 is DST start (23h day)
      // Contract ending on 2026-03-15 with 14 days notice crosses DST
      expect(dropDeadDate('2026-03-15', 14)).toBe('2026-03-01');
      expect(diffCalendarDays('2026-03-15', '2026-03-01')).toBe(14);
    });

    it('handles US fall-back DST transition without 25-hour day drift', () => {
      // In US, Nov 1, 2026 is DST end (25h day)
      // Contract ending on 2026-11-15 with 30 days notice crosses DST
      expect(dropDeadDate('2026-11-15', 30)).toBe('2026-10-16');
      expect(diffCalendarDays('2026-11-15', '2026-10-16')).toBe(30);
    });

    it('handles leap day (Feb 29) exact arithmetic', () => {
      // 2028 is a leap year (Feb 29 exists)
      expect(dropDeadDate('2028-03-01', 1)).toBe('2028-02-29');
      expect(dropDeadDate('2028-03-01', 2)).toBe('2028-02-28');
      expect(dropDeadDate('2028-02-29', 30)).toBe('2028-01-30');
    });

    it('handles year-end rollover across Dec 31 to Jan 1', () => {
      expect(dropDeadDate('2027-01-15', 30)).toBe('2026-12-16');
      expect(dropDeadDate('2027-01-01', 60)).toBe('2026-11-02');
    });
  });
});
