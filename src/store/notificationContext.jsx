/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useAuth } from './authContext.jsx';

const NotificationContext = createContext(null);

const NOTIF_STORAGE_KEY = 'vesper_notifications_v1';
const READ_REMINDERS_KEY = 'vesper_read_reminders_v1';

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function NotificationProvider({ children }) {
  const { isAdmin, currentUser } = useAuth();

  const [items, setItems] = useState(() => {
    const saved = loadStored(NOTIF_STORAGE_KEY, null);
    if (Array.isArray(saved)) return saved;
    const now = Date.now();
    return [
      {
        id: 'notif_seed_1',
        category: 'activity',
        title: 'Contract renegotiated',
        body: 'CrowdStrike Falcon rate reduced — saved $7,200/yr.',
        adminOnly: true,
        targetView: 'savings',
        createdAt: now - 1000 * 60 * 42,
        read: false
      },
      {
        id: 'notif_seed_2',
        category: 'security',
        title: 'Access policy active',
        body: 'Role-based page & number privacy rules are enforced.',
        adminOnly: true,
        targetView: 'settings',
        createdAt: now - 1000 * 60 * 180,
        read: true
      }
    ];
  });

  const [readReminderKeys, setReadReminderKeys] = useState(() => loadStored(READ_REMINDERS_KEY, []));
  const [toastQueue, setToastQueue] = useState([]);
  const toastTimersRef = useRef({});

  const persistItems = useCallback((next) => {
    try {
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(next.slice(0, 40)));
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistReadReminders = useCallback((nextKeys) => {
    try {
      localStorage.setItem(READ_REMINDERS_KEY, JSON.stringify(nextKeys.slice(-100)));
    } catch {
      // ignore storage errors
    }
  }, []);

  const dismissToast = useCallback((toastId) => {
    if (!toastId) {
      Object.values(toastTimersRef.current).forEach(clearTimeout);
      toastTimersRef.current = {};
      setToastQueue([]);
      return;
    }
    if (toastTimersRef.current[toastId]) {
      clearTimeout(toastTimersRef.current[toastId]);
      delete toastTimersRef.current[toastId];
    }
    setToastQueue(prev => prev.filter(t => t.id !== toastId));
  }, []);

  const showToastCard = useCallback((toastPayload, durationMs = 7000) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextToast = { id, durationMs, ...toastPayload };

    setToastQueue(prev => [...prev, nextToast].slice(-4));

    if (durationMs > 0) {
      toastTimersRef.current[id] = setTimeout(() => {
        delete toastTimersRef.current[id];
        setToastQueue(prev => prev.filter(t => t.id !== id));
      }, durationMs);
    }
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const pushNotification = useCallback(({
    category = 'activity',
    title,
    body,
    adminOnly = false,
    contractId = null,
    targetView = null,
    showToast = true,
    actionLabel = 'View'
  }) => {
    const entry = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category,
      title,
      body,
      adminOnly,
      contractId,
      targetView,
      createdAt: Date.now(),
      read: false
    };

    setItems(prev => {
      const next = [entry, ...prev].slice(0, 40);
      persistItems(next);
      return next;
    });

    if (showToast && (!adminOnly || isAdmin)) {
      showToastCard({
        category,
        title,
        body,
        contractId,
        targetView,
        actionLabel,
        notifId: entry.id
      });
    }

    return entry;
  }, [isAdmin, persistItems, showToastCard]);

  const markRead = useCallback((id) => {
    if (!id) return;
    setItems(prev => {
      const next = prev.map(n => (n.id === id ? { ...n, read: true } : n));
      persistItems(next);
      return next;
    });
  }, [persistItems]);

  const markReminderRead = useCallback((key) => {
    if (!key) return;
    setReadReminderKeys(prev => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      persistReadReminders(next);
      return next;
    });
  }, [persistReadReminders]);

  const markAllRead = useCallback((reminderKeys = []) => {
    setItems(prev => {
      const next = prev.map(n => ({ ...n, read: true }));
      persistItems(next);
      return next;
    });
    if (reminderKeys.length > 0) {
      setReadReminderKeys(prev => {
        const merged = Array.from(new Set([...prev, ...reminderKeys]));
        persistReadReminders(merged);
        return merged;
      });
    }
  }, [persistItems, persistReadReminders]);

  const visibleNotifications = useMemo(() => {
    return items.filter(n => !n.adminOnly || isAdmin);
  }, [items, isAdmin]);

  const unreadNotificationsCount = useMemo(() => {
    return visibleNotifications.filter(n => !n.read).length;
  }, [visibleNotifications]);

  const triggerStartupBriefing = useCallback((enrichedContracts = [], force = false) => {
    const sessionKey = `vesper_briefing_shown_${currentUser?.id || 'default'}`;
    if (!force) {
      try {
        if (sessionStorage.getItem(sessionKey) === '1') return;
        sessionStorage.setItem(sessionKey, '1');
      } catch {
        // ignore sessionStorage errors
      }
    }

    const active = enrichedContracts.filter(c => c.status === 'Active' || c.status === 'In Review');
    const critical = active
      .filter(c => (c.days_until_notice ?? 999) >= 0 && (c.days_until_notice ?? 999) <= 14)
      .sort((a, b) => (a.days_until_notice ?? 999) - (b.days_until_notice ?? 999));
    const missed = active.filter(c => (c.days_until_notice ?? 0) < 0);

    if (critical.length > 0) {
      const top = critical[0];
      showToastCard({
        category: 'deadline',
        title: `${critical.length} critical ${critical.length === 1 ? 'deadline' : 'deadlines'} ahead`,
        body: `Next: ${top.vendor_name} (${top.days_until_notice}d left)${missed.length > 0 ? ` · ${missed.length} past notice` : ''}`,
        contractId: top.id,
        actionLabel: 'Review'
      }, 8500);
    } else if (missed.length > 0) {
      showToastCard({
        category: 'deadline',
        title: `${missed.length} ${missed.length === 1 ? 'contract' : 'contracts'} past notice`,
        body: 'Review locked-in renewals in your Reminders queue.',
        targetView: 'reminders',
        actionLabel: 'Open'
      }, 7500);
    } else if (force) {
      showToastCard({
        category: 'deadline',
        title: 'All notice windows clear',
        body: 'No critical renewals due in the next 14 days.',
        targetView: 'radar',
        actionLabel: 'View'
      }, 6000);
    }
  }, [currentUser?.id, showToastCard]);

  const simulateEvent = useCallback((scenario, enrichedContracts = []) => {
    const firstContract = enrichedContracts[0];
    switch (scenario) {
      case 'briefing':
        triggerStartupBriefing(enrichedContracts, true);
        break;
      case 'deadline':
        pushNotification({
          category: 'deadline',
          title: 'Urgent notice deadline',
          body: `${firstContract?.vendor_name || 'Okta Workforce Identity'} auto-renews in ${firstContract?.days_until_notice ?? 2} days.`,
          adminOnly: false,
          contractId: firstContract?.id || null,
          targetView: 'reminders',
          actionLabel: 'Review',
          showToast: true
        });
        break;
      case 'contract_activity':
        pushNotification({
          category: 'activity',
          title: 'Contract updated by team',
          body: 'Marcus Vance renegotiated Studio Pentagram scope (-20% annual rate).',
          adminOnly: true,
          targetView: 'savings',
          actionLabel: 'Inspect',
          showToast: true
        });
        break;
      case 'member_activity':
        pushNotification({
          category: 'activity',
          title: 'Team member accepted invite',
          body: 'Alex Chen joined the workspace with Viewer permissions.',
          adminOnly: true,
          targetView: 'team',
          actionLabel: 'Team',
          showToast: true
        });
        break;
      case 'security_change':
        pushNotification({
          category: 'security',
          title: 'Privacy policy updated',
          body: 'Admin toggled financial number masking for non-admin accounts.',
          adminOnly: true,
          targetView: 'settings',
          actionLabel: 'Settings',
          showToast: true
        });
        break;
      default:
        break;
    }
  }, [pushNotification, triggerStartupBriefing]);

  const value = {
    notifications: visibleNotifications,
    unreadNotificationsCount,
    readReminderKeys,
    toastQueue,
    dismissToast,
    pushNotification,
    markRead,
    markReminderRead,
    markAllRead,
    triggerStartupBriefing,
    simulateEvent
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
}
