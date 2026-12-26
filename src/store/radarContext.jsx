import React, { createContext, useContext, useReducer, useEffect, useMemo, useCallback } from 'react';
import { storage } from './storageAdapter.js';
import { api, dollarsToCents } from '../data/api.js';
import { useAuth } from './authContext.jsx';
import { useNotifications } from './notificationContext.jsx';
import { formatUTCDate } from '../engine/dateUtils.js';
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
  computeDueReminders
} from '../engine/calculations.js';

const RadarContext = createContext(null);

const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  INITIALIZE: 'INITIALIZE',
  SET_VIEW: 'SET_VIEW',
  SELECT_CONTRACT: 'SELECT_CONTRACT',
  SET_RISK_WINDOW: 'SET_RISK_WINDOW',
  SET_FILTERS: 'SET_FILTERS',
  SET_SIMULATED_DATE: 'SET_SIMULATED_DATE',
  ADD_CONTRACT: 'ADD_CONTRACT',
  BULK_ADD_CONTRACTS: 'BULK_ADD_CONTRACTS',
  UPDATE_CONTRACT: 'UPDATE_CONTRACT',
  DELETE_CONTRACT: 'DELETE_CONTRACT',
  APPLY_RESOLUTION: 'APPLY_RESOLUTION',
  TRIGGER_UNDO: 'TRIGGER_UNDO',
  CLEAR_UNDO: 'CLEAR_UNDO',
  UPDATE_REMINDER: 'UPDATE_REMINDER',
  RESET_ALL: 'RESET_ALL'
};

function radarReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return { ...state, isLoadingWorkspaceData: action.payload };

    case ACTIONS.INITIALIZE:
      return {
        ...state,
        contracts: action.payload.contracts,
        decisionLog: action.payload.decisionLog,
        reminders: action.payload.reminders,
        isLoaded: true,
        isLoadingWorkspaceData: false,
        undoState: null
      };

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
      return {
        ...state,
        contracts: [contract, ...state.contracts],
        decisionLog: logEntry ? [logEntry, ...state.decisionLog] : state.decisionLog,
        activeContractId: contract.id
      };
    }

    case ACTIONS.BULK_ADD_CONTRACTS: {
      const { newContracts } = action.payload;
      return {
        ...state,
        contracts: [...newContracts, ...state.contracts]
      };
    }

    case ACTIONS.UPDATE_CONTRACT: {
      const { id, updatedContract } = action.payload;
      return {
        ...state,
        contracts: state.contracts.map(c => (c.id === id ? updatedContract : c))
      };
    }

    case ACTIONS.DELETE_CONTRACT: {
      const id = action.payload;
      return {
        ...state,
        contracts: state.contracts.filter(c => c.id !== id),
        activeContractId: state.activeContractId === id ? null : state.activeContractId
      };
    }

    case ACTIONS.APPLY_RESOLUTION: {
      const { updatedContract, logEntry, previousContract, description } = action.payload;
      return {
        ...state,
        contracts: state.contracts.map(c => (c.id === updatedContract.id ? updatedContract : c)),
        decisionLog: logEntry ? [logEntry, ...state.decisionLog] : state.decisionLog,
        undoState: {
          previousContract,
          logId: logEntry?.id || null,
          description,
          expiresAt: Date.now() + 10000
        }
      };
    }

    case ACTIONS.TRIGGER_UNDO: {
      if (!state.undoState) return state;
      const { previousContract, logId } = state.undoState;
      return {
        ...state,
        contracts: state.contracts.map(c => (c.id === previousContract.id ? previousContract : c)),
        decisionLog: logId ? state.decisionLog.filter(l => l.id !== logId) : state.decisionLog,
        undoState: null
      };
    }

    case ACTIONS.CLEAR_UNDO:
      return { ...state, undoState: null };

    case ACTIONS.UPDATE_REMINDER: {
      const updated = action.payload;
      return {
        ...state,
        reminders: [...state.reminders.filter(r => r.key !== updated.key), updated]
      };
    }

    case ACTIONS.RESET_ALL:
      return {
        ...state,
        contracts: [],
        decisionLog: [],
        reminders: [],
        undoState: null,
        activeContractId: null,
        isLoadingWorkspaceData: false
      };

    default:
      return state;
  }
}

export function RadarProvider({ children }) {
  const { isLoggedIn, activeWorkspaceId, currentUser, isAdmin, canViewOthersData, preferences } = useAuth();
  const { pushNotification } = useNotifications();

  const getInitialFromHash = (fallbackView = 'radar') => {
    try {
      const raw = window.location.hash.replace(/^#\/?/, '');
      if (!raw) return { view: fallbackView, contractId: null };
      const [viewPart, contractPart] = raw.split('/');
      if (viewPart.startsWith('contract=')) {
        return { view: fallbackView, contractId: viewPart.replace('contract=', '') };
      }
      const normalizedView = viewPart === 'add-import' ? 'import' : viewPart;
      const validViews = ['radar', 'contracts', 'import', 'reminders', 'savings', 'team', 'settings', 'profile', 'tours'];
      const resolvedView = validViews.includes(normalizedView) ? normalizedView : 'radar';
      const contractId = contractPart && contractPart.startsWith('contract=')
        ? contractPart.replace('contract=', '')
        : null;
      return { view: resolvedView, contractId };
    } catch {
      return { view: fallbackView, contractId: null };
    }
  };

  const getInitialState = () => {
    const route = getInitialFromHash();
    return {
      contracts: [],
      decisionLog: [],
      reminders: [],
      simulatedDate: storage.getSimulatedDate(),
      activeView: route.view,
      activeContractId: route.contractId,
      riskWindow: preferences?.defaultWindowDays || 60,
      filters: {
        owner: 'all',
        category: 'all',
        tier: 'all',
        search: ''
      },
      undoState: null,
      isLoaded: false,
      isLoadingWorkspaceData: false
    };
  };

  const [state, dispatch] = useReducer(radarReducer, undefined, getInitialState);

  useEffect(() => {
    if (preferences?.defaultWindowDays && [30, 60, 90].includes(preferences.defaultWindowDays)) {
      dispatch({ type: ACTIONS.SET_RISK_WINDOW, payload: preferences.defaultWindowDays });
    }
  }, [preferences?.defaultWindowDays]);

  useEffect(() => {
    const handleHashChange = () => {
      const route = getInitialFromHash();
      dispatch({ type: ACTIONS.SET_VIEW, payload: route.view });
      dispatch({ type: ACTIONS.SELECT_CONTRACT, payload: route.contractId });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const actualTodayStr = useMemo(() => formatUTCDate(new Date()), []);
  const today = state.simulatedDate || actualTodayStr;

  const refreshWorkspaceData = useCallback(async () => {
    if (!isLoggedIn || !activeWorkspaceId) {
      dispatch({ type: ACTIONS.RESET_ALL });
      return;
    }
    dispatch({ type: ACTIONS.SET_LOADING, payload: true });
    try {
      const [contracts, decisionLog, reminders] = await Promise.all([
        api.getContracts(activeWorkspaceId),
        api.getDecisionLogs(activeWorkspaceId),
        api.getReminders(activeWorkspaceId)
      ]);
      dispatch({
        type: ACTIONS.INITIALIZE,
        payload: { contracts, decisionLog, reminders }
      });
    } catch (err) {
      console.error('Failed to load workspace data from Supabase:', err);
      dispatch({ type: ACTIONS.SET_LOADING, payload: false });
    }
  }, [isLoggedIn, activeWorkspaceId]);

  useEffect(() => {
    refreshWorkspaceData();
  }, [refreshWorkspaceData]);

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

  const visibleRawContracts = useMemo(() => {
    if (isAdmin || canViewOthersData) return state.contracts;
    const uName = (currentUser?.name || '').toLowerCase();
    const uEmail = (currentUser?.email || '').toLowerCase();
    return state.contracts.filter(c => {
      const cName = (c.owner_name || '').toLowerCase();
      const cEmail = (c.owner_email || '').toLowerCase();
      return (uName && cName === uName) || (uEmail && cEmail === uEmail);
    });
  }, [state.contracts, isAdmin, canViewOthersData, currentUser?.name, currentUser?.email]);

  const visibleContractIds = useMemo(() => new Set(visibleRawContracts.map(c => c.id)), [visibleRawContracts]);

  const visibleDecisionLog = useMemo(() => {
    if (isAdmin || canViewOthersData) return state.decisionLog;
    return state.decisionLog.filter(l => visibleContractIds.has(l.contract_id));
  }, [state.decisionLog, isAdmin, canViewOthersData, visibleContractIds]);

  const enrichedContracts = useMemo(() => {
    return visibleRawContracts.map(c => {
      const dd = c.drop_dead_date || dropDeadDate(c.end_date, c.notice_period_days);
      const days = daysUntilNotice(dd, today);
      const isActiveOrReview = c.status === 'Active' || c.status === 'In Review';
      const tier = isActiveOrReview ? getUrgencyTier(days) : c.status;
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
  }, [visibleRawContracts, today]);

  const filteredContracts = useMemo(() => {
    return enrichedContracts.filter(c => {
      if (state.filters.search) {
        const query = state.filters.search.toLowerCase().trim();
        const matchesVendor = c.vendor_name.toLowerCase().includes(query);
        const matchesContract = (c.contract_name || '').toLowerCase().includes(query);
        if (!matchesVendor && !matchesContract) return false;
      }
      if (state.filters.owner !== 'all' && c.owner_name !== state.filters.owner) {
        return false;
      }
      if (state.filters.category !== 'all' && c.category !== state.filters.category) {
        return false;
      }
      if (state.filters.tier !== 'all' && c.urgency_tier !== state.filters.tier) {
        return false;
      }
      return true;
    });
  }, [enrichedContracts, state.filters]);

  const sortedContracts = useMemo(() => {
    return [...filteredContracts].sort((a, b) => {
      const aIsMissed = a.urgency_tier === 'Missed';
      const bIsMissed = b.urgency_tier === 'Missed';
      if (aIsMissed && !bIsMissed) return 1;
      if (!aIsMissed && bIsMissed) return -1;
      return a.days_until_notice - b.days_until_notice;
    });
  }, [filteredContracts]);

  const groupedContracts = useMemo(() => {
    const critical = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Critical');
    const actionWindow = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Action Window');
    const safe = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Safe');
    const missed = sortedContracts.filter(c => c.status === 'Active' && c.urgency_tier === 'Missed');
    const otherStatus = sortedContracts.filter(c => c.status !== 'Active');
    return { critical, actionWindow, safe, missed, otherStatus };
  }, [sortedContracts]);

  const headlineMetrics = useMemo(() => {
    const riskSum = spendAtRisk(filteredContracts, state.riskWindow, today);
    const atRiskList = contractsAtRisk(filteredContracts, state.riskWindow, today);
    const lockedIn = alreadyLockedInSpend(filteredContracts, today);
    const saved = totalSaved(visibleDecisionLog);
    return {
      atRiskSum: riskSum,
      atRiskCount: atRiskList.length,
      lockedInSpend: lockedIn,
      totalSaved: saved
    };
  }, [filteredContracts, state.riskWindow, today, visibleDecisionLog]);

  const filterOptions = useMemo(() => {
    const owners = Array.from(new Set(visibleRawContracts.map(c => c.owner_name).filter(Boolean))).sort();
    const categories = Array.from(new Set(visibleRawContracts.map(c => c.category).filter(Boolean))).sort();
    return { owners, categories };
  }, [visibleRawContracts]);

  const activeContract = useMemo(() => {
    if (!state.activeContractId) return null;
    return enrichedContracts.find(c => c.id === state.activeContractId) || null;
  }, [enrichedContracts, state.activeContractId]);

  const activeContractHistory = useMemo(() => {
    if (!state.activeContractId) return [];
    return visibleDecisionLog
      .filter(l => l.contract_id === state.activeContractId)
      .map(l => ({
        id: l.id,
        date: l.timestamp,
        action: l.action_taken || 'Update',
        note: l.notes,
        savingsDelta: l.cost_saved || 0
      }))
      .sort((a, b) => (b.date > a.date ? 1 : -1));
  }, [visibleDecisionLog, state.activeContractId]);

  const dueReminders = useMemo(() => {
    return computeDueReminders(visibleRawContracts, state.reminders, today);
  }, [visibleRawContracts, state.reminders, today]);

  const hasDemoData = useMemo(() => {
    return state.contracts.some(c => c.is_demo) || state.decisionLog.some(l => l.is_demo);
  }, [state.contracts, state.decisionLog]);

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

  const setRiskWindow = useCallback((win) => {
    dispatch({ type: ACTIONS.SET_RISK_WINDOW, payload: win });
  }, []);

  const setFilters = useCallback((filters) => {
    dispatch({ type: ACTIONS.SET_FILTERS, payload: filters });
  }, []);

  const setSimulatedDate = useCallback((dateStr) => {
    storage.setSimulatedDate(dateStr);
    dispatch({ type: ACTIONS.SET_SIMULATED_DATE, payload: dateStr });
  }, []);

  const addContract = useCallback(async (contractData) => {
    if (!activeWorkspaceId || !currentUser?.id) return null;
    const created = await api.createContract(contractData, activeWorkspaceId, currentUser.id);
    dispatch({ type: ACTIONS.ADD_CONTRACT, payload: { contract: created, logEntry: null } });
    pushNotification({
      category: 'activity',
      title: 'New contract added',
      body: `${created.vendor_name} (${created.owner_name || 'Unassigned'})`,
      adminOnly: true,
      contractId: created.id,
      showToast: true
    });
    api.getReminders(activeWorkspaceId).then((reminders) => {
      dispatch({
        type: ACTIONS.INITIALIZE,
        payload: { contracts: [created, ...state.contracts], decisionLog: state.decisionLog, reminders }
      });
    }).catch(() => {});
    return created.id;
  }, [activeWorkspaceId, currentUser?.id, pushNotification, state.contracts, state.decisionLog]);

  const bulkAddContracts = useCallback(async (contractList) => {
    if (!activeWorkspaceId || !currentUser?.id) return { inserted: [], skippedCount: 0 };
    const result = await api.bulkCreateContracts(contractList, activeWorkspaceId, currentUser.id);
    if (result.inserted.length > 0) {
      dispatch({ type: ACTIONS.BULK_ADD_CONTRACTS, payload: { newContracts: result.inserted } });
    }
    return result;
  }, [activeWorkspaceId, currentUser?.id]);

  const updateContract = useCallback(async (id, updates) => {
    const updated = await api.updateContract(id, updates);
    dispatch({ type: ACTIONS.UPDATE_CONTRACT, payload: { id, updatedContract: updated } });
    return updated;
  }, []);

  const deleteContract = useCallback(async (id) => {
    await api.deleteContract(id);
    dispatch({ type: ACTIONS.DELETE_CONTRACT, payload: id });
  }, []);

  const resolveRenew = useCallback(async (contractId) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract || !activeWorkspaceId) return;
    const rolled = rollForward(previousContract.start_date, previousContract.end_date);
    const updatedContract = await api.updateContract(contractId, {
      start_date: rolled.startDate,
      end_date: rolled.endDate,
      status: 'Active'
    });
    const logEntry = await api.createDecisionLog({
      workspaceId: activeWorkspaceId,
      contractId,
      vendorName: previousContract.vendor_name,
      action: 'Renewed',
      previousAnnualCents: dollarsToCents(annualizedValue(previousContract.cost_amount, previousContract.billing_cycle)),
      newAnnualCents: dollarsToCents(annualizedValue(previousContract.cost_amount, previousContract.billing_cycle)),
      savedAnnualCents: 0,
      decidedBy: currentUser?.id,
      decidedByName: currentUser?.name,
      notes: `Rolled forward term for ${rolled.termMonths} months (new end date: ${rolled.endDate}).`
    });
    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry,
        previousContract,
        description: `Renewed ${previousContract.vendor_name}. Term rolled forward to ${rolled.endDate}.`
      }
    });
  }, [state.contracts, activeWorkspaceId, currentUser?.id, currentUser?.name]);

  const resolveRenegotiate = useCallback(async (contractId, { newCostAmount, reasonNote }) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract || !activeWorkspaceId) return;
    const rolled = rollForward(previousContract.start_date, previousContract.end_date);
    const oldAnnual = annualizedValue(previousContract.cost_amount, previousContract.billing_cycle);
    const newAnnual = annualizedValue(newCostAmount, previousContract.billing_cycle);
    const costSaved = Math.max(0, oldAnnual - newAnnual);

    const updatedContract = await api.updateContract(contractId, {
      cost_amount: Number(newCostAmount),
      start_date: rolled.startDate,
      end_date: rolled.endDate,
      status: 'Active'
    });
    const logEntry = await api.createDecisionLog({
      workspaceId: activeWorkspaceId,
      contractId,
      vendorName: previousContract.vendor_name,
      action: 'Renegotiated',
      previousAnnualCents: dollarsToCents(oldAnnual),
      newAnnualCents: dollarsToCents(newAnnual),
      savedAnnualCents: dollarsToCents(costSaved),
      decidedBy: currentUser?.id,
      decidedByName: currentUser?.name,
      notes: reasonNote || `Renegotiated from ${oldAnnual}/yr to ${newAnnual}/yr.`
    });

    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry,
        previousContract,
        description: `Renegotiated ${previousContract.vendor_name}. Annual savings: ${costSaved.toLocaleString()}.`
      }
    });
  }, [state.contracts, activeWorkspaceId, currentUser?.id, currentUser?.name]);

  const resolveCancel = useCallback(async (contractId, { noticeSentDate, note }) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract || !activeWorkspaceId) return;
    const annualSaved = annualizedValue(previousContract.cost_amount, previousContract.billing_cycle);

    const updatedContract = await api.updateContract(contractId, {
      status: 'Cancelled'
    });
    const logEntry = await api.createDecisionLog({
      workspaceId: activeWorkspaceId,
      contractId,
      vendorName: previousContract.vendor_name,
      action: 'Cancelled',
      previousAnnualCents: dollarsToCents(annualSaved),
      newAnnualCents: 0,
      savedAnnualCents: dollarsToCents(annualSaved),
      decidedBy: currentUser?.id,
      decidedByName: currentUser?.name,
      notes: note || `Notice served on ${noticeSentDate || today}.`
    });

    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry,
        previousContract,
        description: `Cancelled ${previousContract.vendor_name}. Added ${annualSaved.toLocaleString()} to Total Saved.`
      }
    });
  }, [state.contracts, activeWorkspaceId, currentUser?.id, currentUser?.name, today]);

  const resolveInReview = useCallback(async (contractId) => {
    const previousContract = state.contracts.find(c => c.id === contractId);
    if (!previousContract) return;
    const updatedContract = { ...previousContract, status: 'In Review' };
    dispatch({
      type: ACTIONS.APPLY_RESOLUTION,
      payload: {
        updatedContract,
        logEntry: null,
        previousContract,
        description: `Marked ${previousContract.vendor_name} In Review.`
      }
    });
  }, [state.contracts]);

  const undoLastAction = useCallback(async () => {
    if (!state.undoState) return;
    const { previousContract, logId } = state.undoState;
    dispatch({ type: ACTIONS.TRIGGER_UNDO });
    try {
      await api.updateContract(previousContract.id, {
        cost_amount: previousContract.cost_amount,
        start_date: previousContract.start_date,
        end_date: previousContract.end_date,
        status: previousContract.status
      });
      if (logId && isAdmin) {
        await api.deleteDecisionLog(logId).catch(() => {});
      }
    } catch (err) {
      console.error('Failed to undo in Supabase:', err);
    }
  }, [state.undoState, isAdmin]);

  const dismissReminder = useCallback(async (reminder) => {
    if (!reminder?.id) return;
    const updated = await api.updateReminderStatus(reminder.id, 'dismissed', currentUser?.id);
    dispatch({ type: ACTIONS.UPDATE_REMINDER, payload: updated });
  }, [currentUser?.id]);

  const markReminderSent = useCallback(async (reminder) => {
    if (!reminder?.id) return;
    const updated = await api.updateReminderStatus(reminder.id, 'handled', currentUser?.id);
    dispatch({ type: ACTIONS.UPDATE_REMINDER, payload: updated });
  }, [currentUser?.id]);

  const seedDemoData = useCallback(async () => {
    if (!activeWorkspaceId || !currentUser?.id) return;
    await api.seedWorkspaceDemoData(activeWorkspaceId, today, currentUser.id, currentUser.name);
    await refreshWorkspaceData();
  }, [activeWorkspaceId, currentUser?.id, currentUser?.name, today, refreshWorkspaceData]);

  const clearDemoData = useCallback(async () => {
    if (!activeWorkspaceId || !isAdmin) return;
    await api.clearWorkspaceDemoData(activeWorkspaceId);
    await refreshWorkspaceData();
  }, [activeWorkspaceId, isAdmin, refreshWorkspaceData]);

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
    sortedContracts,
    groupedContracts,
    headlineMetrics,
    dueReminders,
    allDecisionLog: visibleDecisionLog,
    undoState: state.undoState,
    isLoaded: state.isLoaded,
    isLoadingWorkspaceData: state.isLoadingWorkspaceData,
    hasDemoData,
    setView,
    selectContract,
    closeSideSheet,
    setRiskWindow,
    setFilters,
    setSimulatedDate,
    addContract,
    bulkAddContracts,
    updateContract,
    deleteContract,
    resolveRenew,
    resolveRenegotiate,
    resolveCancel,
    resolveInReview,
    undoLastAction,
    dismissReminder,
    markReminderSent,
    seedDemoData,
    clearDemoData,
    loadSampleData: seedDemoData,
    resetAllData: clearDemoData,
    refreshWorkspaceData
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
