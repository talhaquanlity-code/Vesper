import React, { createContext, useContext, useReducer, useEffect, useMemo, useCallback } from 'react';
import { storage } from './storageAdapter.js';
import { generateSeedData } from '../seed/seedData.js';
import {
  formatUTCDate,
  parseUTCDate
} from '../engine/dateUtils.js';
import {
  dropDeadDate,
  daysUntilNotice,
  getUrgencyTier,
  annualizedValue,
  monthlyEquivalent,
  spendAtRisk,
  contractsAtRisk,
  alreadyLockedInSpend,
  totalSaved,
  rollForward,
  computeDueReminders,
  getReminderKey
} from '../engine/calculations.js';

const RadarContext = createContext(null);

const ACTIONS = {
  INITIALIZE: 'INITIALIZE',
  SET_VIEW: 'SET_VIEW',
  SELECT_CONTRACT: 'SELECT_CONTRACT',
  SET_RISK_WINDOW: 'SET_RISK_WINDOW',
  SET_FILTERS: 'SET_FILTERS',
  SET_SIMULATED_DATE: 'SET_SIMULATED_DATE',
  ADD_CONTRACT: 'ADD_CONTRACT',
  BULK_ADD_CONTRACTS: 'BULK_ADD_CONTRACTS',
  UPDATE_CONTRACT: 'UPDATE_CONTRACT',
  APPLY_RESOLUTION: 'APPLY_RESOLUTION',
  TRIGGER_UNDO: 'TRIGGER_UNDO',
  CLEAR_UNDO: 'CLEAR_UNDO',
  DISMISS_REMINDER: 'DISMISS_REMINDER',
  MARK_REMINDER_SENT: 'MARK_REMINDER_SENT',
  LOAD_SEED_DATA: 'LOAD_SEED_DATA',
  RESET_ALL: 'RESET_ALL'
};

function radarReducer(state, action) {
  switch (action.type) {
    case ACTIONS.INITIALIZE: {
      return {
        ...state,
        contracts: action.payload.contracts,
        decisionLog: action.payload.decisionLog,
        reminders: action.payload.reminders,
        simulatedDate: action.payload.simulatedDate,
        isLoaded: true
      };
    }

    case ACTIONS.SET_VIEW:
      return { ...state, activeView: action.payload };

    case ACTIONS.SELECT_CONTRACT:
      return { ...state, activeContractId: action.payload };

    case ACTIONS.SET_RISK_WINDOW:
      return { ...state, riskWindow: action.payload };

    case ACTIONS.SET_FILTERS:
      return { ...state, filters: { ...state.filters, ...action.payload } };

    case ACTIONS.SET_SIMULATED_DATE:
      return { ...state, simulatedDate: action.payload };

    case ACTIONS.ADD_CONTRACT: {
      const { contract, logEntry } = action.payload;
      const updatedContracts = [contract, ...state.contracts];
      const updatedLog = [logEntry, ...state.decisionLog];
      storage.setContracts(updatedContracts);
      storage.setDecisionLog(updatedLog);
      return {
        ...state,
        contracts: updatedContracts,
        decisionLog: updatedLog,
        activeContractId: contract.id
      };
    }

    case ACTIONS.BULK_ADD_CONTRACTS: {
      const { newContracts, newLogs } = action.payload;
      const updatedContracts = [...newContracts, ...state.contracts];
      const updatedLog = [...newLogs, ...state.decisionLog];
      storage.setContracts(updatedContracts);
      storage.setDecisionLog(updatedLog);
      return {
        ...state,
        contracts: updatedContracts,
        decisionLog: updatedLog
      };
    }

    case ACTIONS.UPDATE_CONTRACT: {
      const { id, updates } = action.payload;
      const updatedContracts = state.contracts.map(c => (c.id === id ? { ...c, ...updates } : c));
      storage.setContracts(updatedContracts);
      return { ...state, contracts: updatedContracts };
    }

    case ACTIONS.APPLY_RESOLUTION: {
      const { updatedContract, logEntry, previousContract, description } = action.payload;
      const updatedContracts = state.contracts.map(c => (c.id === updatedContract.id ? updatedContract : c));
      const updatedLog = [logEntry, ...state.decisionLog];
      storage.setContracts(updatedContracts);
      storage.setDecisionLog(updatedLog);

      return {
        ...state,
        contracts: updatedContracts,
        decisionLog: updatedLog,
        undoState: {
          previousContract,
          logId: logEntry.id,
          description,
          expiresAt: Date.now() + 10000
        }
      };
    }

    case ACTIONS.TRIGGER_UNDO: {
      if (!state.undoState) return state;
      const { previousContract, logId } = state.undoState;
      const updatedContracts = state.contracts.map(c => (c.id === previousContract.id ? previousContract : c));
      const updatedLog = state.decisionLog.filter(l => l.id !== logId);
      storage.setContracts(updatedContracts);
      storage.setDecisionLog(updatedLog);

      return {
        ...state,
        contracts: updatedContracts,
        decisionLog: updatedLog,
        undoState: null
      };
    }

    case ACTIONS.CLEAR_UNDO:
      return { ...state, undoState: null };

    case ACTIONS.DISMISS_REMINDER: {
      const { reminder } = action.payload;
      const updatedReminders = [
        ...state.reminders.filter(r => r.key !== reminder.key),
        { ...reminder, state: 'Dismissed' }
      ];
      storage.setReminders(updatedReminders);
      return { ...state, reminders: updatedReminders };
    }

    case ACTIONS.MARK_REMINDER_SENT: {
      const { reminder } = action.payload;
      const updatedReminders = [
        ...state.reminders.filter(r => r.key !== reminder.key),
        { ...reminder, state: 'Sent' }
      ];
      storage.setReminders(updatedReminders);
      return { ...state, reminders: updatedReminders };
    }

    case ACTIONS.LOAD_SEED_DATA: {
      const { contracts, decisionLog, reminders } = action.payload;
      storage.setContracts(contracts);
      storage.setDecisionLog(decisionLog);
      storage.setReminders(reminders);
      return {
        ...state,
        contracts,
        decisionLog,
        reminders,
        undoState: null,
        activeContractId: null
      };
    }

    case ACTIONS.RESET_ALL: {
      storage.clearAll();
      return {
        ...state,
        contracts: [],
        decisionLog: [],
        reminders: [],
        undoState: null,
        activeContractId: null
      };
    }

    default:
      return state;
  }
}

export function RadarProvider({ children }) {
  // Read initial hash for deep linking (#view or #view/contract=id)
  const getInitialFromHash = (fallbackView = 'radar') => {
    try {
      const raw = window.location.hash.replace(/^#\/?/, '');
      if (!raw) return { view: fallbackView, contractId: null };

      const [viewPart, contractPart] = raw.split('/');
      if (viewPart.startsWith('contract=')) {
        return { view: fallbackView, contractId: viewPart.replace('contract=', '') };
      }

      const normalizedView = viewPart === 'add-import' ? 'import' : viewPart;
      const validViews = ['radar', 'contracts', 'import', 'reminders', 'savings', 'team', 'settings'];
      const resolvedView = validViews.includes(normalizedView) ? normalizedView : 'radar';
      const contractId = contractPart && contractPart.startsWith('contract=')
        ? contractPart.replace('contract=', '')
        : null;

      return { view: resolvedView, contractId };
    } catch {}
    return { view: fallbackView, contractId: null };
  };

  const getInitialState = () => {
    const route = getInitialFromHash();
    let savedContracts = storage.getContracts();
    let savedLog = storage.getDecisionLog();
    let savedReminders = storage.getReminders();
    let savedSimulatedDate = storage.getSimulatedDate();

    const actualToday = formatUTCDate(new Date());
    const initToday = savedSimulatedDate || actualToday;

    if (!savedContracts || savedContracts.length === 0) {
      const seed = generateSeedData(initToday);
      savedContracts = seed.contracts;
      savedLog = seed.decisionLog;
      savedReminders = seed.reminders;
      storage.setContracts(savedContracts);
      storage.setDecisionLog(savedLog);
      storage.setReminders(savedReminders);
    }

    return {
      contracts: savedContracts,
      decisionLog: savedLog,
      reminders: savedReminders,
      simulatedDate: savedSimulatedDate,
      activeView: route.view,
      activeContractId: route.contractId,
      riskWindow: 60,
      filters: {
        owner: 'all',
        category: 'all',
        tier: 'all',
        search: ''
      },
      undoState: null,
      isLoaded: true
    };
  };

  const [state, dispatch] = useReducer(radarReducer, undefined, getInitialState);

  // Listen to hash changes for browser history back/forward navigation
  useEffect(() => {
    const handleHashChange = () => {
      const route = getInitialFromHash();
      dispatch({ type: ACTIONS.SET_VIEW, payload: route.view });
      dispatch({ type: ACTIONS.SELECT_CONTRACT, payload: route.contractId });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Today reference: either simulated override or actual UTC today
  const actualTodayStr = useMemo(() => formatUTCDate(new Date()), []);
  const today = state.simulatedDate || actualTodayStr;

  // Initialize on mount
  useEffect(() => {
    let savedContracts = storage.getContracts();
    let savedLog = storage.getDecisionLog();
    let savedReminders = storage.getReminders();
    let savedSimulatedDate = storage.getSimulatedDate();

    // If no contracts exist in storage, load seed data automatically
    if (!savedContracts || savedContracts.length === 0) {
      const seed = generateSeedData(today);
      savedContracts = seed.contracts;
      savedLog = seed.decisionLog;
      savedReminders = seed.reminders;
      storage.setContracts(savedContracts);
      storage.setDecisionLog(savedLog);
      storage.setReminders(savedReminders);
    }

    dispatch({
      type: ACTIONS.INITIALIZE,
      payload: {
        contracts: savedContracts,
        decisionLog: savedLog,
        reminders: savedReminders,
        simulatedDate: savedSimulatedDate
      }
    });
  }, [today]);

  // Undo countdown timer management
  useEffect(() => {
    if (!state.undoState) return;
    const remainingTime = state.undoState.expiresAt - Date.now();
    if (remainingTime <= 0) {
      dispatch({ type: ACTIONS.CLEAR_UNDO });
      return;
    }
    const timer = setTimeout(() => {
      dispatch({ type: ACTIONS.CLEAR_UNDO });
    }, remainingTime);
    return () => clearTimeout(timer);
  }, [state.undoState]);

  // Periodic reminder calculation (app load and hourly)
  useEffect(() => {
    if (!state.isLoaded || state.contracts.length === 0) return;
    const interval = setInterval(() => {
      // Re-trigger due reminder calculation
    }, 3600000);
    return () => clearInterval(interval);
  }, [state.isLoaded, state.contracts.length]);

  // Enriched contracts: derived drop_dead_date, days_until_notice, tier, annualized_value
  const enrichedContracts = useMemo(() => {
    return state.contracts.map(c => {
      const dd = dropDeadDate(c.end_date, c.notice_period_days);
      const days = daysUntilNotice(dd, today);
      const tier = getUrgencyTier(days);
      const annual = annualizedValue(c.cost_amount, c.billing_cycle);
      const monthly = monthlyEquivalent(c.cost_amount, c.billing_cycle);

      return {
        ...c,
        drop_dead_date: dd,
        days_until_notice: days,
        urgency_tier: tier,
        annualized_value: annual,
        monthly_equivalent: monthly
      };
    });
  }, [state.contracts, today]);

  // Filtered contracts
  const filteredContracts = useMemo(() => {
    return enrichedContracts.filter(c => {
      // Search by vendor name
      if (state.filters.search) {
        const query = state.filters.search.toLowerCase().trim();
        const matchesVendor = c.vendor_name.toLowerCase().includes(query);
        const matchesContract = (c.contract_name || '').toLowerCase().includes(query);
        if (!matchesVendor && !matchesContract) return false;
      }
      // Owner filter
      if (state.filters.owner !== 'all' && c.owner_name !== state.filters.owner) {
        return false;
      }
      // Category filter
      if (state.filters.category !== 'all' && c.category !== state.filters.category) {
        return false;
      }
      // Tier filter
      if (state.filters.tier !== 'all' && c.urgency_tier !== state.filters.tier) {
        return false;
      }
      return true;
    });
  }, [enrichedContracts, state.filters]);

  // Sorted contracts: default daysUntilNotice ascending, Missed at bottom
  const sortedContracts = useMemo(() => {
    return [...filteredContracts].sort((a, b) => {
      const aIsMissed = a.urgency_tier === 'Missed';
      const bIsMissed = b.urgency_tier === 'Missed';
      if (aIsMissed && !bIsMissed) return 1;
      if (!aIsMissed && bIsMissed) return -1;
      return a.days_until_notice - b.days_until_notice;
    });
  }, [filteredContracts]);

  // Grouped contracts for the Ledger view
  const groupedContracts = useMemo(() => {
    const critical = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Critical');
    const actionWindow = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Action Window');
    const safe = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Safe');
    const missed = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Missed');
    const otherStatus = sortedContracts.filter(c => c.status !== 'Active');

    return {
      critical,
      actionWindow,
      safe,
      missed,
      otherStatus
    };
  }, [sortedContracts]);

  // Headline metrics (recomputed from filtered contracts)
  const headlineMetrics = useMemo(() => {
    const riskSum = spendAtRisk(filteredContracts, state.riskWindow, today);
    const atRiskList = contractsAtRisk(filteredContracts, state.riskWindow, today);
    const lockedIn = alreadyLockedInSpend(filteredContracts, today);
    const saved = totalSaved(state.decisionLog);

    return {
      atRiskSum: riskSum,
      atRiskCount: atRiskList.length,
      lockedInSpend: lockedIn,
      totalSaved: saved
    };
  }, [filteredContracts, state.riskWindow, today, state.decisionLog]);

  // Unique options for filter menus
  const filterOptions = useMemo(() => {
    const owners = Array.from(new Set(state.contracts.map(c => c.owner_name).filter(Boolean))).sort();
    const categories = Array.from(new Set(state.contracts.map(c => c.category).filter(Boolean))).sort();
    return { owners, categories };
  }, [state.contracts]);

  // Active contract for the side sheet
  const activeContract = useMemo(() => {
    if (!state.activeContractId) return null;
    return enrichedContracts.find(c => c.id === state.activeContractId) || null;
  }, [enrichedContracts, state.activeContractId]);

  // Active contract history
  const activeContractHistory = useMemo(() => {
    if (!state.activeContractId) return [];
    const active = state.contracts.find(c => c.id === state.activeContractId);
    if (active && active.history && active.history.length > 0) {
      return [...active.history].sort((a, b) => (b.date > a.date ? 1 : -1));
    }
    return state.decisionLog
      .filter(l => l.contract_id === state.activeContractId)
      .map(l => ({
        id: l.id,
        date: l.timestamp || l.decision_date,
        action: l.action_taken || l.decision_type || 'Update',
        note: l.notes,
        savingsDelta: l.cost_saved || 0
      }))
      .sort((a, b) => (b.date > a.date ? 1 : -1));
  }, [state.contracts, state.decisionLog, state.activeContractId]);

  // Reminders queue
  const dueReminders = useMemo(() => {
    return computeDueReminders(state.contracts, state.reminders, today);
  }, [state.contracts, state.reminders, today]);

  // Action dispatches
  const setView = useCallback((view) => {
    try {
      const targetHash = `#${view}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = view;
      }
    } catch {}
    dispatch({ type: ACTIONS.SET_VIEW, payload: view });
  }, []);

  const selectContract = useCallback((contractId) => {
    try {
      const nextHash = contractId ? `#${state.activeView}/contract=${contractId}` : `#${state.activeView}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch {}
    dispatch({ type: ACTIONS.SELECT_CONTRACT, payload: contractId });
  }, [state.activeView]);

  const closeSideSheet = useCallback(() => {
    try {
      const nextHash = `#${state.activeView}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch {}
    dispatch({ type: ACTIONS.SELECT_CONTRACT, payload: null });
  }, [state.activeView]);

  const setRiskWindow = useCallback((window) => {
    dispatch({ type: ACTIONS.SET_RISK_WINDOW, payload: window });
  }, []);

  const setFilters = useCallback((filters) => {
    dispatch({ type: ACTIONS.SET_FILTERS, payload: filters });
  }, []);

  const setSimulatedDate = useCallback((dateStr) => {
    storage.setSimulatedDate(dateStr);
    dispatch({ type: ACTIONS.SET_SIMULATED_DATE, payload: dateStr });
  }, []);

  const addContract = useCallback((contractData) => {
    const id = `contract_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const initialHistory = contractData.history || [
      {
        id: `hist_${id}_init`,
        date: contractData.start_date || today,
        action: 'Created',
        note: contractData.notes || 'Contract added to Vesper.',
        savingsDelta: 0
      }
    ];
    const contract = {
      ...contractData,
      id,
      status: contractData.status || 'Active',
      history: initialHistory
    };
    const logEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      contract_id: id,
      action_taken: 'Created',
      timestamp: today,
      cost_saved: 0,
      notes: contractData.importNote || 'Contract added to Vesper.'
    };
    dispatch({ type: ACTIONS.ADD_CONTRACT, payload: { contract, logEntry } });
    return id;
  }, [today]);

  const bulkAddContracts = useCallback((contractList) => {
    const newContracts = [];
    const newLogs = [];

    contractList.forEach(data => {
      const id = `contract_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      const initialHistory = data.history || [
        {
          id: `hist_${id}_init`,
          date: data.start_date || today,
          action: 'Created',
          note: 'Imported via CSV bulk upload.',
          savingsDelta: 0
        }
      ];
      const contract = {
        ...data,
        id,
        status: data.status || 'Active',
        history: initialHistory
      };
      newContracts.push(contract);
      newLogs.push({
        id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        contract_id: id,
        action_taken: 'Created',
        timestamp: today,
        cost_saved: 0,
        notes: 'Imported via CSV bulk upload.'
      });
    });

    dispatch({ type: ACTIONS.BULK_ADD_CONTRACTS, payload: { newContracts, newLogs } });
  }, [today]);

  const updateContract = useCallback((id, updates) => {
    dispatch({ type: ACTIONS.UPDATE_CONTRACT, payload: { id, updates } });
  }, []);

  // Workflows: Renew, Renegotiate, Cancel, In Review with 10-second Undo
  const resolveRenew = useCallback((contractId) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract) return;

    const rolled = rollForward(previousContract.start_date, previousContract.end_date);
    const historyItem = {
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      date: today,
      action: 'Renewed',
      note: `Rolled forward term for ${rolled.termMonths} months (new end date: ${rolled.endDate}).`,
      savingsDelta: 0
    };

    const updatedContract = {
      ...previousContract,
      start_date: rolled.startDate,
      end_date: rolled.endDate,
      status: 'Active',
      history: [historyItem, ...(previousContract.history || [])]
    };

    const logEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      contract_id: contractId,
      action_taken: 'Renewed',
      timestamp: today,
      cost_saved: 0,
      notes: `Rolled forward term for ${rolled.termMonths} months (new end date: ${rolled.endDate}).`
    };

    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry,
        previousContract,
        description: `Renewed ${previousContract.vendor_name}. Term rolled forward to ${rolled.endDate}.`
      }
    });
  }, [state.contracts, today]);

  const resolveRenegotiate = useCallback((contractId, { newCostAmount, reasonNote }) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract) return;

    const rolled = rollForward(previousContract.start_date, previousContract.end_date);
    const oldAnnual = annualizedValue(previousContract.cost_amount, previousContract.billing_cycle);
    const newAnnual = annualizedValue(newCostAmount, previousContract.billing_cycle);
    const costSaved = Math.max(0, oldAnnual - newAnnual);

    const historyItem = {
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      date: today,
      action: 'Renegotiated',
      note: reasonNote || `Renegotiated from $${oldAnnual.toLocaleString()}/yr to $${newAnnual.toLocaleString()}/yr.`,
      savingsDelta: costSaved
    };

    const updatedContract = {
      ...previousContract,
      cost_amount: Number(newCostAmount),
      start_date: rolled.startDate,
      end_date: rolled.endDate,
      status: 'Active',
      history: [historyItem, ...(previousContract.history || [])]
    };

    const logEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      contract_id: contractId,
      action_taken: 'Renegotiated',
      timestamp: today,
      cost_saved: costSaved,
      notes: reasonNote || `Renegotiated from $${oldAnnual.toLocaleString()}/yr to $${newAnnual.toLocaleString()}/yr.`
    };

    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry,
        previousContract,
        description: `Renegotiated ${previousContract.vendor_name}. Annual savings: $${costSaved.toLocaleString()}.`
      }
    });
  }, [state.contracts, today]);

  const resolveCancel = useCallback((contractId, { noticeSentDate, note }) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract) return;

    const annualSaved = annualizedValue(previousContract.cost_amount, previousContract.billing_cycle);
    const historyItem = {
      id: `hist_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      date: today,
      action: 'Cancelled',
      note: note || `Notice served on ${noticeSentDate || today}. Saved $${annualSaved.toLocaleString()}/yr.`,
      savingsDelta: annualSaved
    };

    const updatedContract = {
      ...previousContract,
      status: 'Cancelled',
      cancel_notice_sent_on: noticeSentDate || today,
      history: [historyItem, ...(previousContract.history || [])]
    };

    const logEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      contract_id: contractId,
      action_taken: 'Cancelled',
      timestamp: today,
      cost_saved: annualSaved,
      notes: note || `Notice served on ${noticeSentDate || today}. Saved $${annualSaved.toLocaleString()}/yr.`
    };

    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry,
        previousContract,
        description: `Cancelled ${previousContract.vendor_name}. Added $${annualSaved.toLocaleString()} to Total Saved.`
      }
    });
  }, [state.contracts, today]);

  const resolveInReview = useCallback((contractId) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract) return;

    const updatedContract = {
      ...previousContract,
      status: 'In Review'
    };

    const logEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      contract_id: contractId,
      action_taken: 'Reviewed',
      timestamp: today,
      cost_saved: 0,
      notes: 'Status changed to In Review.'
    };

    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry,
        previousContract,
        description: `Marked ${previousContract.vendor_name} In Review.`
      }
    });
  }, [state.contracts, today]);

  const undoLastAction = useCallback(() => {
    dispatch({ type: ACTIONS.TRIGGER_UNDO });
  }, []);

  const dismissReminder = useCallback((reminder) => {
    dispatch({ type: ACTIONS.DISMISS_REMINDER, payload: { reminder } });
  }, []);

  const markReminderSent = useCallback((reminder) => {
    dispatch({ type: ACTIONS.MARK_REMINDER_SENT, payload: { reminder } });
  }, []);

  const loadSampleData = useCallback(() => {
    const seed = generateSeedData(today);
    dispatch({ type: ACTIONS.LOAD_SEED_DATA, payload: seed });
  }, [today]);

  const resetAllData = useCallback(() => {
    dispatch({ type: ACTIONS.RESET_ALL });
  }, []);

  const value = {
    today,
    actualTodayStr,
    simulatedDate: state.simulatedDate,
    activeView: state.activeView,
    activeContractId: state.activeContractId,
    activeContract,
    activeContractHistory,
    riskWindow: state.riskWindow,
    filters: state.filters,
    filterOptions,
    enrichedContracts,
    filteredContracts,
    groupedContracts,
    headlineMetrics,
    dueReminders,
    allDecisionLog: state.decisionLog,
    undoState: state.undoState,
    setView,
    selectContract,
    closeSideSheet,
    setRiskWindow,
    setFilters,
    setSimulatedDate,
    addContract,
    bulkAddContracts,
    updateContract,
    resolveRenew,
    resolveRenegotiate,
    resolveCancel,
    resolveInReview,
    undoLastAction,
    dismissReminder,
    markReminderSent,
    loadSampleData,
    resetAllData
  };

  return <RadarContext.Provider value={value}>{children}</RadarContext.Provider>;
}

export function useRadar() {
  const context = useContext(RadarContext);
  if (!context) {
    throw new Error('useRadar must be used within a RadarProvider');
  }
  return context;
}
