import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Radar as RadarIcon,
  FileText,
  Bell,
  PiggyBank,
  Upload,
  Users,
  Settings as SettingsIcon,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function Sidebar() {
  const {
    activeView,
    setView,
    dueReminders = [],
    filters,
    setFilters,
    enrichedContracts = []
  } = useRadar();

  const { currentUser, currentOrg, logout } = useAuth();

  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('vesper-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const isReduced = prefersReducedMotion();

  const toggleCollapse = () => {
    haptics.impactLight();
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('vesper-sidebar-collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const navItems = [
    { id: 'radar', label: 'Radar', icon: RadarIcon },
    { id: 'contracts', label: 'Contracts', icon: FileText },
    { id: 'reminders', label: 'Reminders', icon: Bell, badge: dueReminders?.length || 0 },
    { id: 'savings', label: 'Savings', icon: PiggyBank },
    { id: 'import', label: 'Import', icon: Upload },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'settings', label: 'Settings', icon: SettingsIcon }
  ];

  // Derive unique owners with contract counts
  const ownerCounts = enrichedContracts.reduce((acc, c) => {
    if (c.status === 'Active' && c.owner_name) {
      acc[c.owner_name] = (acc[c.owner_name] || 0) + 1;
    }
    return acc;
  }, {});

  const owners = Object.entries(ownerCounts).slice(0, 3);

  const handleNavClick = (viewId) => {
    setView(viewId);
    haptics.impactLight();
  };

  const handleOwnerClick = (ownerName) => {
    const isSelected = filters?.owner === ownerName;
    setFilters({ ...filters, owner: isSelected ? 'all' : ownerName });
    haptics.impactLight();
  };

  const userInitials = currentUser?.initials || (currentUser?.name || 'E')[0].toUpperCase();

  return (
    <motion.aside
      className={`vesper-sidebar ${isCollapsed ? 'collapsed' : ''}`}
      aria-label="Main Navigation"
      animate={{ width: isCollapsed ? 72 : 236, minWidth: isCollapsed ? 72 : 236 }}
      transition={spring.smooth}
      style={{
        overflow: 'hidden',
        transition: 'background-color 200ms ease, box-shadow 200ms ease'
      }}
    >
      <div className="sidebar-top">
        {/* Minimal Wordmark Header */}
        <div className="wordmark-container">
          {isCollapsed ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: 'var(--sidebar-surface-2)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  position: 'relative'
                }}
                onClick={toggleCollapse}
                title="Expand sidebar"
              >
                <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--sidebar-ink)' }}>R</span>
                <motion.span
                  className="wordmark-lime-dot"
                  style={{ position: 'absolute', top: -2, right: -2 }}
                  animate={isReduced ? {} : { scale: [1, 1.3, 1] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                />
              </div>

              <button
                type="button"
                onClick={toggleCollapse}
                style={{
                  padding: 6,
                  borderRadius: 8,
                  background: 'none',
                  border: 'none',
                  color: 'var(--sidebar-ink-3)',
                  cursor: 'pointer'
                }}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="wordmark-row" style={{ alignItems: 'center' }}>
                <span className="vesper-wordmark">Vesper</span>
                <motion.span
                  className="wordmark-lime-dot"
                  animate={isReduced ? {} : { scale: [1, 1.25, 1] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                />
              </div>

              <button
                type="button"
                onClick={toggleCollapse}
                style={{
                  padding: 6,
                  borderRadius: 8,
                  background: 'none',
                  border: 'none',
                  color: 'var(--sidebar-ink-3)',
                  cursor: 'pointer'
                }}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Navigation List */}
        <nav className="sidebar-nav" role="navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                className={`vesper-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNavClick(item.id)}
                title={isCollapsed ? item.label : undefined}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }
                }}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-chip"
                    className="nav-active-chip"
                    transition={spring.soft}
                  />
                )}

                <div className="nav-item-icon-wrap">
                  <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                </div>

                {isCollapsed && item.badge > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      minWidth: 16,
                      height: 16,
                      padding: '0 4px',
                      borderRadius: 8,
                      backgroundColor: 'var(--lime)',
                      color: '#0A0A0B',
                      fontSize: 10,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1,
                      zIndex: 2,
                      boxShadow: '0 2px 5px rgba(0,0,0,0.4)'
                    }}
                    className="tabular"
                  >
                    {item.badge}
                  </span>
                )}

                {!isCollapsed && (
                  <>
                    <span className="nav-item-label">{item.label}</span>
                    {item.badge > 0 && (
                      <span className="nav-count-badge tabular">{item.badge}</span>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </nav>

        {/* Divider Band */}
        {!isCollapsed && <div className="sidebar-divider-band" />}

        {/* Contract Owners Quick Filter Section */}
        {!isCollapsed && owners.length > 0 && (
          <div className="sidebar-owners-section">
            <span className="sidebar-section-title">
              Contract Owners
            </span>
            <div className="owners-list">
              {owners.map(([ownerName, count], idx) => {
                const isSelected = filters?.owner === ownerName;
                const isFirst = idx === 0;

                return (
                  <div
                    key={ownerName}
                    role="button"
                    tabIndex={0}
                    className={`owner-item-row ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleOwnerClick(ownerName)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOwnerClick(ownerName);
                      }
                    }}
                  >
                    <div className="owner-avatar-wrap">
                      <div className={`owner-avatar-circle ${isFirst ? 'first-ring' : ''}`}>
                        <span>{ownerName[0].toUpperCase()}</span>
                      </div>
                      <span className="owner-name-text">{ownerName}</span>
                    </div>
                    <span className="owner-count-text tabular">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Minimal Sidebar Bottom: Company + Profile + Login/Logout */}
      <div className="sidebar-bottom">
        {!isCollapsed ? (
          <div
            className="sidebar-profile-card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '8px 10px',
              borderRadius: 14,
              backgroundColor: 'var(--sidebar-surface-2)',
              border: '1px solid rgba(255, 255, 255, 0.06)'
            }}
          >
            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              title="Open profile & workspace settings"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                minWidth: 0,
                flex: 1,
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: 'var(--lime)',
                  color: '#0A0A0B',
                  fontWeight: 800,
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {userInitials}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: 'var(--sidebar-ink)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: 1.2
                  }}
                >
                  {currentUser?.name || 'Elena Rostova'}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--sidebar-ink-3)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: 1.25,
                    marginTop: 1
                  }}
                >
                  {currentOrg?.name || 'Acme Technologies'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.impactLight();
                logout();
              }}
              title="Sign out / Login"
              aria-label="Sign out"
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: 'var(--sidebar-ink-2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'all 140ms ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--sidebar-surface-3)';
                e.currentTarget.style.color = '#FFFFFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
                e.currentTarget.style.color = 'var(--sidebar-ink-2)';
              }}
            >
              <LogOut size={14} strokeWidth={2} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              title={`${currentUser?.name || 'Elena Rostova'} · ${currentOrg?.name || 'Acme Technologies'}`}
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                backgroundColor: 'var(--lime)',
                color: '#0A0A0B',
                fontWeight: 800,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              {userInitials}
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.impactLight();
                logout();
              }}
              title="Sign out / Login"
              aria-label="Sign out"
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                backgroundColor: 'var(--sidebar-surface-2)',
                color: 'var(--sidebar-ink-2)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </motion.aside>
  );
}
