import { describe, it, expect } from 'vitest';
import {
  dropDeadDate,
  daysUntilNotice,
  getUrgencyTier,
  annualizedValue,
  monthlyEquivalent,
  spendAtRisk,
  alreadyLockedInSpend,
  totalSaved,
  rollForward,
  computeDueReminders,
  getReminderKey
} from '../calculations.js';

describe('Calculations Engine', () => {
  describe('dropDeadDate', () => {
    it('subtracts notice period days accurately', () => {
      // 2027-03-14 minus 60 days
      expect(dropDeadDate('2027-03-14', 60)).toBe('2027-01-13');
      // Zero notice period
      expect(dropDeadDate('2027-03-14', 0)).toBe('2027-03-14');
      // Leap year notice period across February 2028
      expect(dropDeadDate('2028-03-05', 10)).toBe('2028-02-24');
    });
  });

  describe('daysUntilNotice', () => {
    it('calculates calendar days difference to today', () => {
      expect(daysUntilNotice('2026-11-15', '2026-10-31')).toBe(15);
      expect(daysUntilNotice('2026-10-31', '2026-10-31')).toBe(0);
      expect(daysUntilNotice('2026-10-25', '2026-10-31')).toBe(-6);
    });
  });

  describe('Urgency Tiers (Exact Boundary Verification)', () => {
    it('classifies -1 as Missed', () => {
      expect(getUrgencyTier(-1)).toBe('Missed');
    });

    it('classifies -100 as Missed', () => {
      expect(getUrgencyTier(-100)).toBe('Missed');
    });

    it('classifies 0 as Critical (inclusive lower boundary)', () => {
      expect(getUrgencyTier(0)).toBe('Critical');
    });

    it('classifies 14 as Critical (inclusive upper boundary)', () => {
      expect(getUrgencyTier(14)).toBe('Critical');
    });

    it('classifies 15 as Action Window (inclusive lower boundary)', () => {
      expect(getUrgencyTier(15)).toBe('Action Window');
    });

    it('classifies 45 as Action Window (inclusive upper boundary)', () => {
      expect(getUrgencyTier(45)).toBe('Action Window');
    });

    it('classifies 46 as Safe (boundary check)', () => {
      expect(getUrgencyTier(46)).toBe('Safe');
    });

    it('classifies 120 as Safe', () => {
      expect(getUrgencyTier(120)).toBe('Safe');
    });
  });

  describe('Financial Calculations', () => {
    it('computes annualized value and monthly equivalent without rounding storage', () => {
      expect(annualizedValue(1000, 'Monthly')).toBe(12000);
      expect(annualizedValue(2500, 'Quarterly')).toBe(10000);
      expect(annualizedValue(48000, 'Annual')).toBe(48000);

      expect(monthlyEquivalent(12000, 'Annual')).toBe(1000);
      expect(monthlyEquivalent(3000, 'Quarterly')).toBe(1000);
      expect(monthlyEquivalent(150, 'Monthly')).toBe(150);
    });

    it('computes cumulative Spend at Risk (30 / 60 / 90)', () => {
      const today = '2026-10-01';
      const contracts = [
        // C1: end 2026-11-10, notice 30d -> drop dead 2026-10-11 -> 10 days away ($12,000/yr)
        { id: 'c1', status: 'Active', end_date: '2026-11-10', notice_period_days: 30, cost_amount: 1000, billing_cycle: 'Monthly' },
        // C2: end 2026-12-15, notice 30d -> drop dead 2026-11-15 -> 45 days away ($24,000/yr)
        { id: 'c2', status: 'Active', end_date: '2026-12-15', notice_period_days: 30, cost_amount: 2000, billing_cycle: 'Monthly' },
        // C3: end 2027-01-19, notice 30d -> drop dead 2026-12-20 -> 80 days away ($10,000/yr)
        { id: 'c3', status: 'Active', end_date: '2027-01-19', notice_period_days: 30, cost_amount: 10000, billing_cycle: 'Annual' },
        // C4: Missed (drop dead 2026-09-20 -> -11 days away) ($5,000/yr)
        { id: 'c4', status: 'Active', end_date: '2026-10-20', notice_period_days: 30, cost_amount: 5000, billing_cycle: 'Annual' },
        // C5: Inactive/Cancelled (should be ignored in spend at risk)
        { id: 'c5', status: 'Cancelled', end_date: '2026-11-10', notice_period_days: 30, cost_amount: 5000, billing_cycle: 'Annual' }
      ];

      // Window 30: includes c1 (10 days) = 12000
      expect(spendAtRisk(contracts, 30, today)).toBe(12000);

      // Window 60: includes c1 (10 days) + c2 (45 days) = 12000 + 24000 = 36000 (cumulative)
      expect(spendAtRisk(contracts, 60, today)).toBe(36000);

      // Window 90: includes c1 (10 days) + c2 (45 days) + c3 (80 days) = 12000 + 24000 + 10000 = 46000 (cumulative)
      expect(spendAtRisk(contracts, 90, today)).toBe(46000);

      // Already locked in (c4: -11 days)
      expect(alreadyLockedInSpend(contracts, today)).toBe(5000);
    });

    it('computes Total Saved strictly derived from DecisionLog', () => {
      const decisionLog = [
        { id: 'l1', contract_id: 'c1', action_taken: 'Created', timestamp: '2026-01-01', cost_saved: 0 },
        { id: 'l2', contract_id: 'c2', action_taken: 'Cancelled', timestamp: '2026-02-01', cost_saved: 18000 },
        { id: 'l3', contract_id: 'c3', action_taken: 'Renegotiated', timestamp: '2026-03-01', cost_saved: 4200 },
        { id: 'l4', contract_id: 'c4', action_taken: 'Renewed', timestamp: '2026-04-01', cost_saved: 0 }
      ];

      expect(totalSaved(decisionLog)).toBe(22200);
    });
  });

  describe('Roll-Forward Arithmetic', () => {
    it('rolls forward annual contract accurately', () => {
      const rolled = rollForward('2026-01-15', '2027-01-15');
      expect(rolled.startDate).toBe('2027-01-15');
      expect(rolled.endDate).toBe('2028-01-15');
      expect(rolled.termMonths).toBe(12);
    });

    it('handles month-end clamping (Jan 31 + 1 month = Feb 28 in non-leap year)', () => {
      // 2025 is not a leap year
      const rolled = rollForward('2024-12-31', '2025-01-31');
      expect(rolled.startDate).toBe('2025-01-31');
      expect(rolled.endDate).toBe('2025-02-28');
    });

    it('handles leap year month-end clamping (Jan 31 + 1 month = Feb 29 in 2024)', () => {
      // 2024 is a leap year
      const rolled = rollForward('2023-12-31', '2024-01-31');
      expect(rolled.startDate).toBe('2024-01-31');
      expect(rolled.endDate).toBe('2024-02-29');
    });
  });

  describe('computeDueReminders & Catch-up', () => {
    it('emits reminder on exact threshold day', () => {
      const today = '2026-10-01';
      // Drop dead is 2026-10-31 (30 days from today)
      const contracts = [
        { id: 'c1', status: 'Active', end_date: '2026-11-30', notice_period_days: 30 }
      ];
      const reminders = computeDueReminders(contracts, [], today);
      expect(reminders).toHaveLength(1);
      expect(reminders[0].threshold).toBe(30);
      expect(reminders[0].contract_id).toBe('c1');
    });

    it('catches up on missed threshold when app was not opened on exact day', () => {
      const today = '2026-10-01';
      // Drop dead is 2026-10-25 -> 24 days away from today
      // 60 and 30 thresholds have already crossed! Most recent is 30.
      const contracts = [
        { id: 'c1', status: 'Active', end_date: '2026-11-24', notice_period_days: 30 }
      ];
      const reminders = computeDueReminders(contracts, [], today);
      expect(reminders).toHaveLength(1);
      expect(reminders[0].threshold).toBe(30);
    });

    it('does not re-emit reminders already logged', () => {
      const today = '2026-10-01';
      const contract = { id: 'c1', status: 'Active', end_date: '2026-11-24', notice_period_days: 30 };
      const dd = dropDeadDate(contract.end_date, contract.notice_period_days);
      const existingLog = [
        {
          contract_id: 'c1',
          drop_dead_date: dd,
          threshold: 30,
          key: getReminderKey('c1', dd, 30)
        }
      ];

      // Since 30 was already logged, and current days = 24 (hasn't hit 14 yet), no new reminder
      const reminders = computeDueReminders([contract], existingLog, today);
      expect(reminders).toHaveLength(0);
    });
  });
});
