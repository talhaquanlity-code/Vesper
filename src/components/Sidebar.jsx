import { useState, useRef, useEffect } from 'react';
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
  PanelLeftOpen
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { Tooltip } from './ui/Tooltip.jsx';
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

  const {
    currentUser,
    currentOrg,
    workspaces = [],
    switchWorkspace,
    createWorkspace,
    shouldBlurName,
    canAccessPage
  } = useAuth();

  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const [isCreateWsOpen, setIsCreateWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newWsCurrency, setNewWsCurrency] = useState('USD');
  const [newWsTitle, setNewWsTitle] = useState('Founder');
  const [isCreatingWs, setIsCreatingWs] = useState(false);

  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('vesper-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    haptics.impactLight();
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('vesper-sidebar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const [hoveredNavId, setHoveredNavId] = useState(null);
  const [isHoldingLogo, setIsHoldingLogo] = useState(false);
  const logoHoldTimerRef = useRef(null);
  const isReduced = prefersReducedMotion();

  useEffect(() => {
    return () => {
      if (logoHoldTimerRef.current) clearTimeout(logoHoldTimerRef.current);
    };
  }, []);

  const startLogoHold = () => {
    let enabled = true;
    try {
      const prefs = JSON.parse(localStorage.getItem('vesper_tour_prefs_v1') || '{}');
      if (prefs.logoHoldEnabled === false) enabled = false;
    } catch {
      // ignore storage errors
    }
    if (!enabled) return;
    setIsHoldingLogo(true);
    logoHoldTimerRef.current = setTimeout(() => {
      setIsHoldingLogo(false);
      haptics.notificationSuccess();
      setView('tours');
    }, 1500);
  };

  const cancelLogoHold = () => {
    setIsHoldingLogo(false);
    if (logoHoldTimerRef.current) {
      clearTimeout(logoHoldTimerRef.current);
      logoHoldTimerRef.current = null;
    }
  };

  const iconHoverMotion = (id) => {
    if (isReduced || hoveredNavId !== id) return {};
    switch (id) {
      case 'radar':
        return { rotate: 90, scale: 1.08 };
      case 'reminders':
        return { rotate: [0, -14, 14, -8, 8, 0] };
      case 'settings':
        return { rotate: 60 };
      case 'import':
        return { y: -2, scale: 1.06 };
      case 'savings':
      case 'contracts':
      case 'team':
      default:
        return { scale: 1.1, y: -1 };
    }
  };

  const navItems = [
    { id: 'radar', label: 'Radar', icon: RadarIcon },
    { id: 'contracts', label: 'Contracts', icon: FileText },
    { id: 'reminders', label: 'Reminders', icon: Bell, badge: dueReminders?.length || 0 },
    { id: 'savings', label: 'Savings', icon: PiggyBank },
    { id: 'import', label: 'Import', icon: Upload },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'settings', label: 'Settings', icon: SettingsIcon }
  ].filter(item => canAccessPage(item.id));

  const ownerCounts = enrichedContracts.reduce((acc, c) => {
    if (c.status === 'Active' && c.owner_name) {
      acc[c.owner_name] = (acc[c.owner_name] || 0) + 1;
    }
    return acc;
  }, {});

  const owners = Object.entries(ownerCounts).slice(0, 3);
  const orgName = currentOrg?.name || 'Acme Technologies';
  const orgInitial = orgName[0].toUpperCase();

  const handleNavClick = (viewId) => {
    setView(viewId);
    haptics.impactLight();
  };

  const handleOwnerClick = (ownerName) => {
    const isSelected = filters?.owner === ownerName;
    setFilters({ ...filters, owner: isSelected ? 'all' : ownerName });
    haptics.impactLight();
  };

  return (
    <motion.aside
      className={`vesper-sidebar-light ${isCollapsed ? 'collapsed' : ''}`}
      aria-label="Main Navigation"
      animate={{ width: isCollapsed ? 76 : 236, minWidth: isCollapsed ? 76 : 236 }}
      transition={spring.smooth}
    >
      {/* Top: Logo + Collapse */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: isCollapsed ? 'center' : 'space-between', marginBottom: 4 }}>
        {!isCollapsed && (
          <Tooltip content="Detailed tour? Hold 1.5s to open" side="right">
            <div
              data-tour="vesper-logo"
              onPointerDown={startLogoHold}
              onPointerUp={cancelLogoHold}
              onPointerLeave={cancelLogoHold}
              onPointerCancel={cancelLogoHold}
              style={{
                display: 'inline-flex',
                flexDirection: 'column',
                gap: 3,
                cursor: 'pointer',
                userSelect: 'none'
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.025em', color: '#111111' }}>
                  Vesper
                </span>
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#C8F031', display: 'inline-block' }} />
              </div>
              <div style={{ height: 2, width: '100%', borderRadius: 999, backgroundColor: 'transparent', overflow: 'hidden' }}>
                {isHoldingLogo && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 1.5, ease: 'linear' }}
                    style={{
                      height: '100%',
                      width: '100%',
                      backgroundColor: '#C8F031',
                      transformOrigin: 'left'
                    }}
                  />
                )}
              </div>
            </div>
          </Tooltip>
        )}
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            border: 'none',
            backgroundColor: 'transparent',
            color: '#8A8A8A',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          {isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      {/* Scrollable Middle: MENU + OWNERS */}
      <div className="vesper-sidebar-scroll" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', minHeight: 0, paddingRight: isCollapsed ? 0 : 6 }}>
        {!isCollapsed && (
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.06em', color: '#A3A3A0', textTransform: 'uppercase', marginTop: 16, marginBottom: 6, paddingLeft: 12 }}>
            MENU
          </div>
        )}

        <nav data-tour="sidebar-nav" style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: isCollapsed ? 16 : 0 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const hasBadge = item.badge > 0;

            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                onMouseEnter={() => setHoveredNavId(item.id)}
                onMouseLeave={() => setHoveredNavId(null)}
                whileTap={isReduced ? undefined : { scale: 0.97 }}
                title={isCollapsed ? item.label : undefined}
                style={{
                  position: 'relative',
                  height: 44,
                  borderRadius: 12,
                  padding: isCollapsed ? 0 : '0 12px',
                  border: 'none',
                  backgroundColor: isActive ? '#F2F2F0' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: isCollapsed ? 'center' : 'space-between',
                  cursor: 'pointer',
                  width: '100%',
                  transition: 'background-color 140ms ease'
                }}
              >
                {/* Far-left 3x20px ink indicator bar */}
                {isActive && !isCollapsed && (
                  <span
                    style={{
                      position: 'absolute',
                      left: -16,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 3,
                      height: 20,
                      borderRadius: 999,
                      backgroundColor: '#111111'
                    }}
                  />
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  {isActive ? (
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: '#C8F031',
                        color: '#111111',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        position: 'relative'
                      }}
                    >
                      <motion.span
                        animate={iconHoverMotion(item.id)}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Icon size={17} strokeWidth={2} />
                      </motion.span>
                    </span>
                  ) : (
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: hoveredNavId === item.id ? '#111111' : '#8A8A8A',
                        flexShrink: 0,
                        position: 'relative',
                        transition: 'color 140ms ease'
                      }}
                    >
                      <motion.span
                        animate={iconHoverMotion(item.id)}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Icon size={20} strokeWidth={1.75} />
                      </motion.span>
                      {isCollapsed && hasBadge && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 2,
                            right: 2,
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: '#111111',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <span style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: '#C8F031' }} />
                        </span>
                      )}
                    </span>
                  )}

                  {!isCollapsed && (
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: isActive ? 600 : 500,
                        color: isActive ? '#111111' : '#6B6B68',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {item.label}
                    </span>
                  )}
                </div>

                {!isCollapsed && hasBadge && (
                  <span
                    style={{
                      height: 20,
                      minWidth: 24,
                      padding: '0 7px',
                      borderRadius: 999,
                      backgroundColor: '#F0F0EC',
                      color: '#111111',
                      fontSize: 11,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </motion.button>
            );
          })}
        </nav>

        {/* OWNERS Section */}
        {!isCollapsed && owners.length > 0 && (
          <div style={{ borderTop: '1px solid #EFEFED', marginTop: 18, paddingTop: 2 }}>
            <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.06em', color: '#A3A3A0', textTransform: 'uppercase', marginTop: 14, marginBottom: 6, paddingLeft: 12 }}>
              OWNERS
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {owners.map(([ownerName, count]) => {
                const isSelected = filters?.owner === ownerName;
                const isCurrent = ownerName === currentUser?.name;
                return (
                  <button
                    key={ownerName}
                    type="button"
                    onClick={() => handleOwnerClick(ownerName)}
                    style={{
                      height: 36,
                      padding: '0 10px',
                      borderRadius: 10,
                      border: 'none',
                      backgroundColor: isSelected ? '#F2F2F0' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      cursor: 'pointer',
                      width: '100%'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          backgroundColor: '#F0F0EE',
                          color: '#111111',
                          fontSize: 11,
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          border: isCurrent ? '1.5px solid #C8F031' : '1.5px solid transparent'
                        }}
                      >
                        {ownerName[0].toUpperCase()}
                      </span>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: '#6B6B68',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          ...(shouldBlurName(ownerName) ? { filter: 'blur(5px)', userSelect: 'none' } : {})
                        }}
                      >
                        {ownerName}
                      </span>
                    </div>

                    <span style={{ fontSize: 12, color: '#A3A3A0', fontVariantNumeric: 'tabular-nums' }}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Dark Company Card / Multi-Company Switcher */}
      <div style={{ position: 'relative', marginTop: 12, flexShrink: 0 }}>
        {isWorkspaceMenuOpen && !isCollapsed && (
          <div
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 8px)',
              left: 0,
              right: 0,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E7EB',
              borderRadius: 16,
              padding: 8,
              boxShadow: '0 16px 36px rgba(17,17,17,0.16)',
              zIndex: 60,
              display: 'flex',
              flexDirection: 'column',
              gap: 4
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#9CA3AF', padding: '4px 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Workspaces
            </div>
            {workspaces.map((ws) => {
              const active = ws.id === currentOrg?.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    switchWorkspace(ws.id);
                    setIsWorkspaceMenuOpen(false);
                    haptics.impactLight();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: 'none',
                    backgroundColor: active ? '#F3F4F6' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#111111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ws.name}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#6B7280' }}>
                      {ws.job_title} · {ws.role === 'admin' ? 'Admin' : 'Member'}
                    </div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 6, backgroundColor: active ? '#D4F83C' : '#F3F4F6', color: '#111111' }}>
                    {ws.currency || 'USD'}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setIsWorkspaceMenuOpen(false);
                setIsCreateWsOpen(true);
              }}
              style={{
                marginTop: 4,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px dashed #D1D5DB',
                backgroundColor: 'transparent',
                fontSize: 12,
                fontWeight: 700,
                color: '#111111',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              + Create New Company
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsWorkspaceMenuOpen(prev => !prev)}
          style={{
            marginLeft: isCollapsed ? 'auto' : 0,
            marginRight: isCollapsed ? 'auto' : 0,
            width: isCollapsed ? 44 : '100%',
            height: isCollapsed ? 44 : 'auto',
            borderRadius: isCollapsed ? '50%' : 18,
            padding: isCollapsed ? 0 : 12,
            backgroundColor: '#111111',
            color: '#FFFFFF',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: isCollapsed ? 'center' : 'flex-start',
            gap: 10,
            border: 'none',
            cursor: 'pointer',
            textAlign: 'left'
          }}
        >
          {!isCollapsed && (
            <svg
              width="110"
              height="110"
              viewBox="0 0 110 110"
              style={{ position: 'absolute', right: -26, top: -26, pointerEvents: 'none' }}
            >
              <circle cx="55" cy="55" r="24" fill="none" stroke="#1E1E1E" strokeWidth="1.2" />
              <circle cx="55" cy="55" r="40" fill="none" stroke="#1E1E1E" strokeWidth="1.2" />
            </svg>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, position: 'relative' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                backgroundColor: '#C8F031',
                color: '#111111',
                fontSize: 13,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                overflow: 'hidden'
              }}
            >
              {currentOrg?.logo ? (
                <img src={currentOrg.logo} alt={orgName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                orgInitial
              )}
            </div>

            {!isCollapsed && (
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {orgName}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {currentOrg?.job_title || 'Founder'} · {currentOrg?.currency || 'USD'}
                </div>
              </div>
            )}
          </div>
        </button>
      </div>

      {isCreateWsOpen && (
        <div
          className="vesper-drawer-backdrop"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 140 }}
          onClick={() => setIsCreateWsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 420,
              maxWidth: '92vw',
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 24,
              boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}
          >
            <h3 style={{ fontSize: 17, fontWeight: 800, color: '#111111', margin: 0 }}>Create New Company</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newWsName.trim() || isCreatingWs) return;
                setIsCreatingWs(true);
                try {
                  await createWorkspace({
                    name: newWsName.trim(),
                    currency: newWsCurrency,
                    creatorTitle: newWsTitle.trim() || 'Founder'
                  });
                  setNewWsName('');
                  setIsCreateWsOpen(false);
                  haptics.notificationSuccess();
                } finally {
                  setIsCreatingWs(false);
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>
                Company Name
                <input
                  type="text"
                  required
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="e.g. Acme Labs"
                  style={{ width: '100%', height: 38, marginTop: 4, padding: '0 12px', borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 13 }}
                />
              </label>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>
                Currency
                <select
                  value={newWsCurrency}
                  onChange={(e) => setNewWsCurrency(e.target.value)}
                  style={{ width: '100%', height: 38, marginTop: 4, padding: '0 10px', borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 13 }}
                >
                  {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'PKR', 'AED', 'INR', 'SAR', 'JPY'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>
                Your Title
                <input
                  type="text"
                  value={newWsTitle}
                  onChange={(e) => setNewWsTitle(e.target.value)}
                  placeholder="e.g. Founder, Finance Lead"
                  style={{ width: '100%', height: 38, marginTop: 4, padding: '0 12px', borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 13 }}
                />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" onClick={() => setIsCreateWsOpen(false)} className="btn-secondary" style={{ height: 36, padding: '0 14px', borderRadius: 999 }}>
                  Cancel
                </button>
                <button type="submit" disabled={isCreatingWs} className="btn-primary-lime" style={{ height: 36, padding: '0 16px', borderRadius: 999, fontWeight: 700 }}>
                  {isCreatingWs ? 'Creating...' : 'Create Company'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </motion.aside>
  );
}
