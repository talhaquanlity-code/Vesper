/**
 * Storage Adapter for Renewal Radar (Vesper)
 * Client-only UI state (simulatedDate, activeWorkspaceId, savingsGoals).
 * All business records (contracts, decision_logs, reminders, workspaces) live in Supabase.
 */

const STORAGE_KEYS = {
  SIMULATED_DATE: 'renewal_radar_simulated_today_v1',
  SAVINGS_GOALS: 'vesper_savings_goals_v1',
  ACTIVE_WORKSPACE_ID: 'vesper_active_workspace_id_v1'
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
        console.warn(`[Vesper] Failed to read ${key} from storage:`, err);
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
        console.warn(`[Vesper] Failed to write ${key} to storage:`, err);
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
        console.warn(`[Vesper] Failed to remove ${key}:`, err);
      }
    }
    delete this.memoryStore[key];
  }

  getActiveWorkspaceId() {
    return this.getItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID, null);
  }

  setActiveWorkspaceId(workspaceId) {
    if (workspaceId) {
      this.setItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID, workspaceId);
    } else {
      this.removeItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID);
    }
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

  getSavingsGoals(defaultGoals = null) {
    return this.getItem(STORAGE_KEYS.SAVINGS_GOALS, defaultGoals);
  }

  setSavingsGoals(goals) {
    this.setItem(STORAGE_KEYS.SAVINGS_GOALS, goals);
  }

  clearAll() {
    this.removeItem(STORAGE_KEYS.SIMULATED_DATE);
    this.removeItem(STORAGE_KEYS.SAVINGS_GOALS);
    this.removeItem(STORAGE_KEYS.ACTIVE_WORKSPACE_ID);
    this.memoryStore = {};
  }
}

export const storage = new StorageAdapter();
