import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Bell, ArrowUpRight } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { useNotifications } from '../store/notificationContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function TopHeader({ onOpenCommandPalette, onOpenAddDrawer }) {
  const {
    dueReminders = [],
    enrichedContracts = [],
    selectContract,
    activeView,
    setView
  } = useRadar();

  const { currentUser, ROLES } = useAuth();
  const {
    notifications,
    unreadNotificationsCount,
    readReminderKeys,
    markRead,
    markReminderRead,
    markAllRead
  } = useNotifications();
  const isReduced = prefersReducedMotion();
  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const isAdminOrManager = isAdmin || currentUser?.role === ROLES.MANAGER;
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState('all'); // 'all' | 'deadlines' | 'activity'
  const notifRef = useRef(null);

  const unreadDueReminders = dueReminders.filter(r => !readReminderKeys.includes(r.key || r.id));
  const totalUnread = unreadNotificationsCount + unreadDueReminders.length;

  const deadlineEntries = dueReminders.slice(0, 6).map(rem => {
    const c = enrichedContracts.find(x => x.id === rem.contract_id);
    if (!c) return null;
    const key = rem.key || rem.id;
    return {
      kind: 'deadline',
      id: key,
      contract: c,
      threshold: rem.threshold,
      unread: !readReminderKeys.includes(key)
    };
  }).filter(Boolean);

  const activityEntries = notifications
    .filter(n => n.category === 'activity' || n.category === 'security' || n.category === 'deadline')
    .map(n => ({
      kind: 'notif',
      ...n,
      unread: !n.read
    }));

  const displayedEntries =
    notifTab === 'deadlines'
      ? deadlineEntries
      : notifTab === 'activity'
      ? activityEntries.filter(n => n.category === 'activity' || n.category === 'security')
      : [...activityEntries.slice(0, 4), ...deadlineEntries.slice(0, 5)];

  useEffect(() => {
    if (!isNotifOpen) return;
    const onDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setIsNotifOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [isNotifOpen]);

  const viewTitles = {
    radar: 'Radar',
    contracts: 'Contracts',
    reminders: 'Reminders',
    savings: 'Savings',
    import: 'Import',
    team: 'Team Members',
    settings: 'Settings',
    profile: 'Personal Profile',
    tours: 'Tours & Guides'
  };

  const userInitials = currentUser?.initials || (currentUser?.name || 'E')[0].toUpperCase();

  return (
    <header className="vesper-top-bar" role="banner">
      {/* View Title */}
      <div className="top-bar-left">
        <h1 className="top-bar-title">
          {viewTitles[activeView] || 'Radar'}
        </h1>
      </div>

      {/* Center Search Trigger Well */}
      <div className="top-bar-centre">
        <div
          data-tour="top-search"
          className="top-bar-search-well"
          onClick={onOpenCommandPalette}
          role="search"
          tabIndex={0}
          aria-label="Search contracts (⌘K)"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenCommandPalette();
            }
          }}
        >
          <Search size={16} strokeWidth={1.8} color="var(--ink-3)" />
          <span className="search-placeholder">Search contracts, owners, vendors…</span>
          <span className="search-shortcut">⌘K</span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="top-bar-right">
        {/* Mobile-only Search Trigger */}
        <motion.button
          type="button"
          className="theme-toggle-btn mobile-search-btn"
          whileTap={isReduced ? {} : { scale: 0.92 }}
          transition={spring.snappy}
          onClick={() => {
            haptics.impactLight();
            onOpenCommandPalette();
          }}
          aria-label="Search contracts"
          title="Search"
        >
          <Search size={17} strokeWidth={1.9} />
        </motion.button>

        {/* Notification Bell + Due Reminders Popover */}
        <div ref={notifRef} data-tour="top-notifications" style={{ position: 'relative' }}>
          <motion.button
            type="button"
            className="theme-toggle-btn bell-btn"
            whileTap={isReduced ? {} : { scale: 0.92 }}
            transition={spring.snappy}
            onClick={() => {
              haptics.impactLight();
              setIsNotifOpen(prev => !prev);
            }}
            aria-label={`View notifications (${dueReminders.length} due)`}
            aria-expanded={isNotifOpen}
            title="Notifications"
          >
            <Bell size={18} strokeWidth={1.8} />
            {totalUnread > 0 && (
              <span className="bell-badge tabular">
                {totalUnread}
              </span>
            )}
          </motion.button>

          <AnimatePresence>
            {isNotifOpen && (
              <motion.div
                initial={isReduced ? false : { opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={isReduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 10px)',
                  right: 0,
                  width: 340,
                  maxWidth: 'calc(100vw - 32px)',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 20,
                  border: '1px solid #E8E8E4',
                  boxShadow: '0 18px 44px rgba(17, 17, 17, 0.14)',
                  padding: 14,
                  zIndex: 120,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111111' }}>
                      Notifications
                    </span>
                    {totalUnread > 0 && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '1px 7px',
                          borderRadius: 999,
                          backgroundColor: '#F4F4F2',
                          color: '#111111'
                        }}
                      >
                        {totalUnread}
                      </span>
                    )}
                  </div>

                  {totalUnread > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        markAllRead(dueReminders.map(r => r.key || r.id));
                        haptics.impactLight();
                      }}
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: '#6E6E6A',
                        cursor: 'pointer'
                      }}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 2,
                    backgroundColor: '#F4F4F2',
                    padding: 3,
                    borderRadius: 999,
                    width: 'fit-content'
                  }}
                >
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'deadlines', label: 'Deadlines' },
                    ...(isAdmin ? [{ id: 'activity', label: 'Activity' }] : [])
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setNotifTab(tab.id)}
                      style={{
                        height: 24,
                        padding: '0 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: notifTab === tab.id ? 600 : 500,
                        backgroundColor: notifTab === tab.id ? '#FFFFFF' : 'transparent',
                        color: notifTab === tab.id ? '#111111' : '#767672',
                        boxShadow: notifTab === tab.id ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {displayedEntries.length === 0 ? (
                  <div style={{ padding: '20px 8px', textAlign: 'center', fontSize: 12.5, color: '#8A8A8A' }}>
                    You&apos;re all caught up.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
                    {displayedEntries.map(entry => {
                      if (entry.kind === 'deadline') {
                        const c = entry.contract;
                        const days = c.days_until_notice ?? 0;
                        const isUrgent = days <= 14;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => {
                              markReminderRead(entry.id);
                              setIsNotifOpen(false);
                              selectContract(c.id);
                            }}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 12,
                              backgroundColor: entry.unread ? '#F6F6F4' : '#FAFAFA',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              textAlign: 'left',
                              cursor: 'pointer',
                              opacity: entry.unread ? 1 : 0.72
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                              {entry.unread && (
                                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: isUrgent ? '#E11D48' : '#111111', flexShrink: 0 }} />
                              )}
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 13, fontWeight: 600, color: '#111111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {c.vendor_name}
                                </div>
                                <div style={{ fontSize: 11.5, color: '#8A8A8A', marginTop: 1 }}>
                                  {entry.threshold}d notice alert
                                </div>
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '3px 8px',
                                borderRadius: 999,
                                backgroundColor: isUrgent ? '#FDECEF' : '#FFFFFF',
                                color: isUrgent ? '#E11D48' : '#111111',
                                flexShrink: 0
                              }}
                            >
                              {days < 0 ? `${Math.abs(days)}d ago` : `${days}d left`}
                            </span>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            markRead(entry.id);
                            setIsNotifOpen(false);
                            if (entry.contractId) selectContract(entry.contractId);
                            else if (entry.targetView) setView(entry.targetView);
                          }}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 12,
                            backgroundColor: entry.unread ? '#F6F6F4' : '#FAFAFA',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            textAlign: 'left',
                            cursor: 'pointer',
                            opacity: entry.unread ? 1 : 0.72
                          }}
                        >
                          {entry.unread && (
                            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#65A30D', marginTop: 5, flexShrink: 0 }} />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#111111' }}>
                              {entry.title}
                            </div>
                            <div style={{ fontSize: 11.5, color: '#6E6E6A', marginTop: 2, lineHeight: 1.35 }}>
                              {entry.body}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsNotifOpen(false);
                    setView('reminders');
                  }}
                  style={{
                    height: 34,
                    borderRadius: 999,
                    backgroundColor: '#111111',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    cursor: 'pointer'
                  }}
                >
                  <span>Open Reminders</span>
                  <ArrowUpRight size={13} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ER Profile Avatar Button */}
        <motion.button
          type="button"
          data-tour="top-profile"
          className="theme-toggle-btn"
          whileTap={isReduced ? {} : { scale: 0.92 }}
          transition={spring.snappy}
          onClick={() => {
            haptics.impactLight();
            setView('profile');
          }}
          aria-label="Open personal profile"
          title={currentUser?.name ? `${currentUser.name} — Personal Profile` : 'Personal Profile'}
          style={{
            padding: 0,
            overflow: 'hidden',
            border: activeView === 'profile' ? '2px solid var(--ink)' : '1px solid var(--card-border)',
            backgroundColor: currentUser?.avatar ? 'transparent' : 'var(--surface-2)',
            color: 'var(--ink)',
            fontSize: 12,
            fontWeight: 800
          }}
        >
          {currentUser?.avatar ? (
            <img src={currentUser.avatar} alt={currentUser.name || 'Profile'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span>{userInitials}</span>
          )}
        </motion.button>

        {/* Primary Action Button: Add Contract */}
        {isAdminOrManager && (
          <motion.button
            type="button"
            data-tour="top-add-contract"
            className="top-bar-add-btn"
            whileHover={isReduced ? {} : { scale: 1.02 }}
            whileTap={isReduced ? {} : { scale: 0.96 }}
            transition={spring.snappy}
            onClick={() => {
              haptics.impactMedium();
              onOpenAddDrawer();
            }}
            aria-label="Add contract"
          >
            <Plus size={16} strokeWidth={2.4} />
            <span>Add contract</span>
          </motion.button>
        )}
      </div>
    </header>
  );
}
