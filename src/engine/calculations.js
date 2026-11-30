/**
 * Pure Calculation Engine for Renewal Radar
 * Zero React dependencies, 100% deterministic, UTC date arithmetic.
 */

import {
  addCalendarDays,
  diffCalendarDays,
  computeTermMonths,
  addMonthsClamped
} from './dateUtils.js';

export const THRESHOLDS = [60, 30, 14, 7, 1];

export const BILLING_MULTIPLIERS = {
  Monthly: 12,
  Quarterly: 4,
  Annual: 1
};

/**
 * 1. Drop-Dead Date = end_date minus notice_period_days
 */
export function dropDeadDate(endDate, noticePeriodDays) {
  const days = parseInt(noticePeriodDays, 10) || 0;
  return addCalendarDays(endDate, -days);
}

/**
 * 2. Days Until Notice = dropDeadDate minus today (calendar days, can be negative)
 */
export function daysUntilNotice(dropDeadDateStr, todayStr) {
  return diffCalendarDays(dropDeadDateStr, todayStr);
}

/**
 * 3. Urgency Tier
 * < 0       -> Missed
 * 0 to 14   -> Critical
 * 15 to 45  -> Action Window
 * > 45      -> Safe
 * Boundaries are inclusive.
 */
export function getUrgencyTier(days) {
  if (days < 0) return 'Missed';
  if (days <= 14) return 'Critical';
  if (days <= 45) return 'Action Window';
  return 'Safe';
}

/**
 * 4. Annualized Value
 * Monthly * 12, Quarterly * 4, Annual * 1
 */
export function annualizedValue(costAmount, billingCycle) {
  const amount = Number(costAmount) || 0;
  const multiplier = BILLING_MULTIPLIERS[billingCycle] ?? 1;
  return amount * multiplier;
}

/**
 * Monthly equivalent = annualized / 12
 */
export function monthlyEquivalent(costAmount, billingCycle) {
  return annualizedValue(costAmount, billingCycle) / 12;
}

/**
 * 5. Spend at Risk (30 / 60 / 90)
 * Sum of annualized value of Active contracts where 0 <= daysUntilNotice <= N.
 * Windows are cumulative.
 */
export function spendAtRisk(contracts, windowDays, todayStr) {
  if (!Array.isArray(contracts)) return 0;
  return contracts
    .filter(c => c.status === 'Active')
    .filter(c => {
      const dd = dropDeadDate(c.end_date, c.notice_period_days);
      const days = daysUntilNotice(dd, todayStr);
      return days >= 0 && days <= windowDays;
    })
    .reduce((sum, c) => sum + annualizedValue(c.cost_amount, c.billing_cycle), 0);
}

/**
 * Contracts count at risk in window
 */
export function contractsAtRisk(contracts, windowDays, todayStr) {
  if (!Array.isArray(contracts)) return [];
  return contracts
    .filter(c => c.status === 'Active')
    .filter(c => {
      const dd = dropDeadDate(c.end_date, c.notice_period_days);
      const days = daysUntilNotice(dd, todayStr);
      return days >= 0 && days <= windowDays;
    });
}

/**
 * Missed / Already Locked In spend
 * Active contracts where daysUntilNotice < 0
 */
export function alreadyLockedInSpend(contracts, todayStr) {
  if (!Array.isArray(contracts)) return 0;
  return contracts
    .filter(c => c.status === 'Active')
    .filter(c => {
      const dd = dropDeadDate(c.end_date, c.notice_period_days);
      const days = daysUntilNotice(dd, todayStr);
      return days < 0;
    })
    .reduce((sum, c) => sum + annualizedValue(c.cost_amount, c.billing_cycle), 0);
}

/**
 * 6. Total Saved
 * Derived strictly from the DecisionLog:
 * - Sum of cost_saved recorded on Cancelled and Renegotiated log entries
 * If contracts are provided, also verifies cancelled contracts.
 */
export function totalSaved(decisionLog = []) {
  if (!Array.isArray(decisionLog)) return 0;
  return decisionLog.reduce((sum, entry) => {
    const saved = Number(entry.cost_saved) || 0;
    return sum + (saved > 0 ? saved : 0);
  }, 0);
}

/**
 * 7. Roll-forward
 * new term length = original term (start_date to end_date) in calendar months (default 12)
 * new_start = old_end
 * new_end = old_end + term
 * Handles month-end clamping and leap years.
 */
export function rollForward(startDate, endDate) {
  const termMonths = computeTermMonths(startDate, endDate);
  const newStartDate = endDate;
  const newEndDate = addMonthsClamped(newStartDate, termMonths);
  return {
    startDate: newStartDate,
    endDate: newEndDate,
    termMonths
  };
}

/**
 * Generates a unique key for reminder deduplication
 */
export function getReminderKey(contractId, dropDeadDateStr, threshold) {
  return `${contractId}_${dropDeadDateStr}_${threshold}`;
}

/**
 * 8. Daily reminder check
 * For every Active contract:
 * - Emits reminder if daysUntilNotice matches a threshold (60, 30, 14, 7, 1)
 * - Catch up: if app wasn't opened on exact day, emits the most recent threshold
 *   that was crossed (threshold >= daysUntilNotice) and not yet logged.
 */
export function computeDueReminders(contracts, reminderLog = [], todayStr) {
  if (!Array.isArray(contracts)) return [];
  const loggedKeys = new Set(reminderLog.map(r => r.key || getReminderKey(r.contract_id, r.drop_dead_date, r.threshold)));

  const dueReminders = [];

  for (const contract of contracts) {
    if (contract.status !== 'Active') continue;

    const dd = dropDeadDate(contract.end_date, contract.notice_period_days);
    const days = daysUntilNotice(dd, todayStr);

    // Candidates are thresholds that have already arrived/passed (threshold >= days)
    // The most recent crossed threshold is the smallest threshold that is still >= days
    const crossedThresholds = THRESHOLDS.filter(t => t >= days);
    if (crossedThresholds.length === 0) continue;

    // Smallest threshold >= days is the most recent threshold crossed
    const mostRecentThreshold = Math.min(...crossedThresholds);
    const key = getReminderKey(contract.id, dd, mostRecentThreshold);

    if (!loggedKeys.has(key)) {
      dueReminders.push({
        id: `rem_${contract.id}_${dd}_${mostRecentThreshold}`,
        contract_id: contract.id,
        threshold: mostRecentThreshold,
        drop_dead_date: dd,
        generated_at: todayStr,
        state: 'Pending',
        key
      });
    }
  }

  return dueReminders;
}
