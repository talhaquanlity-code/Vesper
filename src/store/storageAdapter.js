/**
 * Storage Adapter for Renewal Radar
 * Encapsulates localStorage access with safe fallback and JSON serialization.
 * Allows easy swapping for a backend API in the future.
 */

const STORAGE_KEYS = {
  CONTRACTS: 'renewal_radar_contracts_v1',
  DECISION_LOG: 'renewal_radar_decision_log_v1',
  REMINDERS: 'renewal_radar_reminders_v1',
  SIMULATED_DATE: 'renewal_radar_simulated_today_v1'
};

class StorageAdapter {
  constructor() {
    this.memoryStore = {};
  }

  isAvailable() {
    try {
      const testKey = '__radar_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  getItem(key, defaultValue = null) {
    if (this.isAvailable()) {
      try {
        const item = window.localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
      } catch (err) {
        console.warn(`[Renewal Radar] Failed to read ${key} from storage:`, err);
        return defaultValue;
      }
    }
    return this.memoryStore[key] ?? defaultValue;
  }

  setItem(key, value) {
    if (this.isAvailable()) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return;
      } catch (err) {
        console.warn(`[Renewal Radar] Failed to write ${key} to storage:`, err);
      }
    }
    this.memoryStore[key] = value;
  }

  removeItem(key) {
    if (this.isAvailable()) {
      try {
        window.localStorage.removeItem(key);
        return;
      } catch (err) {
        console.warn(`[Renewal Radar] Failed to remove ${key}:`, err);
      }
    }
    delete this.memoryStore[key];
  }

  // Domain accessors
  getContracts() {
    return this.getItem(STORAGE_KEYS.CONTRACTS, null);
  }

  setContracts(contracts) {
    this.setItem(STORAGE_KEYS.CONTRACTS, contracts);
  }

  getDecisionLog() {
    return this.getItem(STORAGE_KEYS.DECISION_LOG, []);
  }

  setDecisionLog(log) {
    this.setItem(STORAGE_KEYS.DECISION_LOG, log);
  }

  getReminders() {
    return this.getItem(STORAGE_KEYS.REMINDERS, []);
  }

  setReminders(reminders) {
    this.setItem(STORAGE_KEYS.REMINDERS, reminders);
  }

  getSimulatedDate() {
    return this.getItem(STORAGE_KEYS.SIMULATED_DATE, null);
  }

  setSimulatedDate(dateStr) {
    if (dateStr) {
      this.setItem(STORAGE_KEYS.SIMULATED_DATE, dateStr);
    } else {
      this.removeItem(STORAGE_KEYS.SIMULATED_DATE);
    }
  }

  clearAll() {
    this.removeItem(STORAGE_KEYS.CONTRACTS);
    this.removeItem(STORAGE_KEYS.DECISION_LOG);
    this.removeItem(STORAGE_KEYS.REMINDERS);
    this.removeItem(STORAGE_KEYS.SIMULATED_DATE);
    this.memoryStore = {};
  }
}

export const storage = new StorageAdapter();

