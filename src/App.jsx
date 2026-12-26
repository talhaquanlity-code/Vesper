import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRadar } from './store/radarContext.jsx';
import { useAuth } from './store/authContext.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { TopHeader } from './components/TopHeader.jsx';
import { MobileBottomNav } from './components/MobileBottomNav.jsx';
import { CommandPalette } from './components/CommandPalette.jsx';
import { ContractDrawer } from './components/ContractDrawer.jsx';
import { AddContractDrawer } from './components/AddContractDrawer.jsx';
import { DateSimulatorModal } from './components/DateSimulatorModal.jsx';
import { UndoToast } from './components/UndoToast.jsx';
import { NotificationToast } from './components/NotificationToast.jsx';
import { GuidedTour } from './components/GuidedTour.jsx';
import { ToursHubContent } from './components/ToursHubContent.jsx';
import { TooltipProvider } from './components/ui/Tooltip.jsx';
import { useNotifications } from './store/notificationContext.jsx';
import { supabase } from './lib/supabase.js';
import { getBilling } from './lib/billing.js';

import { Radar } from './views/Radar.jsx';

const LoginView = lazy(() => import('./views/auth/LoginView.jsx').then(m => ({ default: m.LoginView })));

const Contracts = lazy(() => import('./views/Contracts.jsx').then(m => ({ default: m.Contracts })));
const Reminders = lazy(() => import('./views/Reminders.jsx').then(m => ({ default: m.Reminders })));
const Savings = lazy(() => import('./views/Savings.jsx').then(m => ({ default: m.Savings })));
const AddImport = lazy(() => import('./views/AddImport.jsx').then(m => ({ default: m.AddImport })));
const Team = lazy(() => import('./views/Team.jsx').then(m => ({ default: m.Team })));
const Settings = lazy(() => import('./views/Settings.jsx').then(m => ({ default: m.Settings })));
const Profile = lazy(() => import('./views/Profile.jsx').then(m => ({ default: m.Profile })));

import { spring, ease, variants, prefersReducedMotion } from './lib/motion/tokens.js';
import { initSmoothScroll, destroySmoothScroll } from './lib/motion/lenis.js';
import { isLiteMode } from './lib/perf.js';

export function AppContent() {
  const { activeView, setView, enrichedContracts } = useRadar();
  const { triggerStartupBriefing } = useNotifications();
  const {
    isLoggedIn,
    isLoading: isAuthLoading,
    isPasswordRecovery,
    currentUser,
    activeWorkspaceId,
    workspaces = [],
    pendingInvites = [],
    urlInvite,
    acceptInvite,
    declineInvite,
    createWorkspace,
    canAccessPage,
    previewBackupUser,
    exitMemberPreview,
    ALL_PAGE_IDS
  } = useAuth();

  const [newWsName, setNewWsName] = useState('');
  const [newWsCurrency, setNewWsCurrency] = useState('USD');
  const [newWsTitle, setNewWsTitle] = useState('Founder');
  const [isCreatingFirstWs, setIsCreatingFirstWs] = useState(false);
  const [inviteError, setInviteError] = useState(null);
  const [isAcceptingInvite, setIsAcceptingInvite] = useState(false);
  const [billingStatus, setBillingStatus] = useState(null);
  const [wsBillingStatus, setWsBillingStatus] = useState(null);

  useEffect(() => {
    if (!isLoggedIn) {
      setBillingStatus(null);
      setWsBillingStatus(null);
      return;
    }
    let active = true;
    Promise.all([
      getBilling(supabase).catch(() => null),
      activeWorkspaceId
        ? supabase.rpc('workspace_billing', { p_workspace: activeWorkspaceId }).then(r => r.data).catch(() => null)
        : Promise.resolve(null),
    ]).then(([b, wb]) => {
      if (!active) return;
      setBillingStatus(b);
      setWsBillingStatus(wb);
    });
    return () => { active = false; };
  }, [isLoggedIn, activeWorkspaceId]);

  const goToBilling = () => {
    try {
      sessionStorage.setItem('vesper_settings_tab', 'billing');
      window.dispatchEvent(new CustomEvent('vesper:open-settings-tab', { detail: 'billing' }));
    } catch {
      // ignore
    }
    setView('settings');
  };

  const handleAcceptInvite = async (token) => {
    if (!token || isAcceptingInvite) return;
    setInviteError(null);
    setIsAcceptingInvite(true);
    try {
      await acceptInvite(token);
    } catch (err) {
      const combined = `${err?.message || ''} ${err?.details || ''} ${err?.hint || ''}`;
      if (combined.includes('SEAT_LIMIT')) {
        setInviteError('This workspace has reached its seat limit on the current plan. Ask the workspace admin to upgrade, or create your own workspace below.');
      } else if (combined.includes('INVITE_EMAIL_MISMATCH')) {
        setInviteError('This invite was sent to a different email address. Sign in with the invited email, or create your own workspace below.');
      } else {
        setInviteError(err?.message || 'Could not accept invitation. Please try again or create your own workspace.');
      }
    } finally {
      setIsAcceptingInvite(false);
    }
  };

  const handleQuickCreateOwnWorkspace = async () => {
    if (isCreatingFirstWs) return;
    setIsCreatingFirstWs(true);
    setInviteError(null);
    try {
      await createWorkspace({
        name: newWsName.trim() || 'My Workspace',
        currency: newWsCurrency || 'USD',
        creatorTitle: newWsTitle.trim() || 'Founder'
      });
    } catch (err) {
      setInviteError(err?.message || 'Could not create workspace. Please try again.');
    } finally {
      setIsCreatingFirstWs(false);
    }
  };

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [isContentScrolled, setIsContentScrolled] = useState(false);
  const mainScrollRef = useRef(null);

  const isReduced = prefersReducedMotion();

  // Wire Lenis smooth scrolling once on root main-wrapper
  useEffect(() => {
    if (mainScrollRef.current) {
      initSmoothScroll(mainScrollRef.current);
    }
    return () => {
      destroySmoothScroll();
    };
  }, []);

  // Reset scroll on view change & track scroll state for top fade
  useEffect(() => {
    const el = mainScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: 0, behavior: 'instant' });
    setIsContentScrolled(false);
  }, [activeView]);

  useEffect(() => {
    const el = mainScrollRef.current;
    if (!el) return;
    const onScroll = () => setIsContentScrolled(el.scrollTop > 4);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Calm startup briefing once per session when Radar loads
  useEffect(() => {
    if (!isLoggedIn || !enrichedContracts || enrichedContracts.length === 0) return;
    const timer = setTimeout(() => {
      triggerStartupBriefing(enrichedContracts, false);
    }, 700);
    return () => clearTimeout(timer);
  }, [isLoggedIn, enrichedContracts, triggerStartupBriefing]);

  // Enforce page-level access control: redirect if current view is restricted
  useEffect(() => {
    if (!isLoggedIn) return;
    if (!canAccessPage(activeView)) {
      const firstAllowed = (ALL_PAGE_IDS || []).find(id => canAccessPage(id)) || 'profile';
      if (firstAllowed !== activeView) {
        setView(firstAllowed);
      }
    }
  }, [isLoggedIn, activeView, canAccessPage, ALL_PAGE_IDS, setView]);
  useEffect(() => {
    if (!isLoggedIn || isLiteMode()) return;
    if (typeof navigator !== 'undefined' && navigator.connection?.saveData) return;

    const prefetch = () => {
      import('./views/Contracts.jsx').catch(() => {});
      import('./views/Reminders.jsx').catch(() => {});
    };

    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(prefetch, 1200);
    return () => clearTimeout(timer);
  }, [isLoggedIn]);

  // Global Ctrl/Cmd + K shortcut and Linear-style G-chord navigation (G then R/C/M/S/T/,)
  useEffect(() => {
    let gPressedAt = 0;
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
        return;
      }

      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }

      try {
        const prefs = JSON.parse(localStorage.getItem('vesper_workspace_prefs') || '{}');
        if (prefs.shortcutsEnabled === false) return;
      } catch {
        // ignore storage errors
      }

      const key = e.key.toLowerCase();
      const now = Date.now();
      if (key === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        gPressedAt = now;
        return;
      }

      if (now - gPressedAt < 800) {
        const navMap = { r: 'radar', c: 'contracts', m: 'reminders', s: 'savings', t: 'team', ',': 'settings', p: 'profile' };
        if (navMap[key]) {
          if (!canAccessPage(navMap[key])) {
            gPressedAt = 0;
            return;
          }
          e.preventDefault();
          setView(navMap[key]);
          gPressedAt = 0;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setView, canAccessPage]);

  // 1. Auth & Password Recovery Gate
  if (isAuthLoading) {
    return <div style={{ height: '100dvh', backgroundColor: '#EEF1F5' }} />;
  }

  if (isPasswordRecovery) {
    return (
      <Suspense fallback={<div style={{ height: '100dvh', backgroundColor: '#EEF1F5' }} />}>
        <LoginView isRecoveryMode />
      </Suspense>
    );
  }

  if (!isLoggedIn) {
    return (
      <Suspense fallback={<div style={{ height: '100dvh', backgroundColor: '#EEF1F5' }} />}>
        <LoginView />
      </Suspense>
    );
  }

  const activeBannerInvite = urlInvite || pendingInvites[0] || null;

  if (workspaces.length === 0) {
    return (
      <div style={{ minHeight: '100dvh', backgroundColor: '#EEF1F5', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 460, backgroundColor: '#FFFFFF', borderRadius: 28, padding: 28, border: '1px solid #E5E7EB', boxShadow: '0 16px 40px -12px rgba(17,17,17,0.08)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: '#111111' }}>Welcome to Vesper</h2>
            <p style={{ fontSize: 13, color: '#6B7280', margin: '6px 0 0 0' }}>
              Accept your pending workspace invitation or create a new company to get started.
            </p>
          </div>

          {activeBannerInvite && (
            <div style={{ padding: 14, borderRadius: 16, backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111111' }}>
                You&apos;ve been invited to join {activeBannerInvite.workspace_name} as {activeBannerInvite.job_title}
              </div>
              {inviteError && (
                <div style={{ padding: '10px 12px', borderRadius: 12, backgroundColor: 'rgba(220, 38, 38, 0.08)', border: '1px solid rgba(220, 38, 38, 0.2)', color: '#B91C1C', fontSize: 12.5, lineHeight: 1.45, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span>{inviteError}</span>
                  <button
                    type="button"
                    onClick={handleQuickCreateOwnWorkspace}
                    disabled={isCreatingFirstWs}
                    style={{ alignSelf: 'flex-start', height: 30, padding: '0 12px', borderRadius: 999, backgroundColor: '#111111', color: '#D4F83C', fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none' }}
                  >
                    {isCreatingFirstWs ? 'Creating...' : 'Create my own workspace'}
                  </button>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={isAcceptingInvite} onClick={() => handleAcceptInvite(activeBannerInvite.token)} className="btn-primary-lime" style={{ height: 34, padding: '0 14px', borderRadius: 999, fontSize: 12.5, fontWeight: 700 }}>
                  {isAcceptingInvite ? 'Joining...' : 'Accept Invite'}
                </button>
                <button type="button" onClick={() => { setInviteError(null); declineInvite(activeBannerInvite.token); }} className="btn-secondary" style={{ height: 34, padding: '0 14px', borderRadius: 999, fontSize: 12.5 }}>
                  Decline
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newWsName.trim() || isCreatingFirstWs) return;
              setIsCreatingFirstWs(true);
              try {
                await createWorkspace({ name: newWsName.trim(), currency: newWsCurrency, creatorTitle: newWsTitle.trim() || 'Founder' });
              } finally {
                setIsCreatingFirstWs(false);
              }
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <input type="text" required value={newWsName} onChange={(e) => setNewWsName(e.target.value)} placeholder="Company Name (e.g. Acme Labs)" style={{ height: 40, padding: '0 12px', borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 13 }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select value={newWsCurrency} onChange={(e) => setNewWsCurrency(e.target.value)} style={{ height: 40, padding: '0 10px', borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 13 }}>
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'PKR', 'AED', 'INR'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="text" value={newWsTitle} onChange={(e) => setNewWsTitle(e.target.value)} placeholder="Your Title (Founder)" style={{ height: 40, padding: '0 12px', borderRadius: 12, border: '1px solid #E5E7EB', fontSize: 13 }} />
            </div>
            <button type="submit" disabled={isCreatingFirstWs} className="btn-primary-lime" style={{ height: 42, borderRadius: 999, fontSize: 13.5, fontWeight: 800 }}>
              {isCreatingFirstWs ? 'Creating...' : 'Create Company Workspace'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. View transition motion variants (Blur + Fade + Subtle Lift)
  const viewVariants = isReduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : variants.blurFade;

  return (
    <div className="vesper-shell-outer select-none font-sans">
      <div className="vesper-shell-frame">
        {/* 1. Desktop Light Sidebar Panel */}
        <Sidebar onOpenDateModal={() => setIsDateModalOpen(true)} />

        {/* 2. Main Column (Top Bar Panel + Content Panel) */}
        <div className="vesper-main-col relative">
          {previewBackupUser && (
            <div
              style={{
                backgroundColor: '#111111',
                color: '#FFFFFF',
                borderRadius: 14,
                padding: '8px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                fontSize: 12.5,
                fontWeight: 600
              }}
            >
              <span>
                Previewing as <strong style={{ color: '#C8F031' }}>{currentUser?.name}</strong> ({currentUser?.role}) — seeing only their permitted pages &amp; data
              </span>
              <button
                type="button"
                onClick={exitMemberPreview}
                style={{
                  height: 28,
                  padding: '0 12px',
                  borderRadius: 999,
                  backgroundColor: '#C8F031',
                  color: '#111111',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                Return to Admin
              </button>
            </div>
          )}
          {activeBannerInvite && (
            <div
              style={{
                backgroundColor: '#111111',
                color: '#FFFFFF',
                borderRadius: 14,
                padding: '9px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 12.5,
                fontWeight: 600,
                marginBottom: 8
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <span>
                  You&apos;ve been invited to join <strong style={{ color: '#D4F83C' }}>{activeBannerInvite.workspace_name}</strong> as {activeBannerInvite.job_title}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    disabled={isAcceptingInvite}
                    onClick={() => handleAcceptInvite(activeBannerInvite.token)}
                    style={{ height: 28, padding: '0 12px', borderRadius: 999, backgroundColor: '#D4F83C', color: '#111111', fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none' }}
                  >
                    {isAcceptingInvite ? 'Joining...' : 'Accept'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setInviteError(null); declineInvite(activeBannerInvite.token); }}
                    style={{ height: 28, padding: '0 12px', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)', color: '#FFFFFF', fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none' }}
                  >
                    Decline
                  </button>
                </div>
              </div>
              {inviteError && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', padding: '8px 10px', borderRadius: 10, backgroundColor: 'rgba(239, 68, 68, 0.18)', border: '1px solid rgba(248, 113, 113, 0.4)', color: '#FEE2E2', fontSize: 12, fontWeight: 500 }}>
                  <span>{inviteError}</span>
                  <button
                    type="button"
                    onClick={handleQuickCreateOwnWorkspace}
                    disabled={isCreatingFirstWs}
                    style={{ height: 26, padding: '0 10px', borderRadius: 999, backgroundColor: '#D4F83C', color: '#111111', fontSize: 11.5, fontWeight: 700, cursor: 'pointer', border: 'none', whiteSpace: 'nowrap' }}
                  >
                    {isCreatingFirstWs ? 'Creating...' : 'Create my own workspace'}
                  </button>
                </div>
              )}
            </div>
          )}
          {(billingStatus?.plan === 'expired' || wsBillingStatus?.can_write === false) && (
            <div
              style={{
                backgroundColor: '#FEF2F2',
                color: '#991B1B',
                border: '1px solid #FECACA',
                borderRadius: 14,
                padding: '9px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                fontSize: 12.5,
                fontWeight: 600,
                marginBottom: 8
              }}
            >
              <span>Your trial or plan has ended — this workspace is read-only and automated reminders are paused.</span>
              <button
                type="button"
                onClick={goToBilling}
                style={{ height: 28, padding: '0 12px', borderRadius: 999, backgroundColor: '#111111', color: '#D4F83C', fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none', whiteSpace: 'nowrap' }}
              >
                Go to Billing
              </button>
            </div>
          )}
          <TopHeader
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onOpenAddDrawer={() => setIsAddDrawerOpen(true)}
          />

          {/* Scrollable Content Panel with top/bottom scroll fade */}
          <div className={`vesper-content-panel-wrap ${isContentScrolled ? 'is-scrolled' : ''}`}>
            <div
              ref={mainScrollRef}
              className="vesper-content-panel"
            >
              <main style={{ width: '100%', maxWidth: 1360, margin: '0 auto' }}>
            <Suspense fallback={<div style={{ minHeight: 240 }} />}>
              <AnimatePresence mode="wait">
                {activeView === 'radar' && (
                  <motion.div key="radar" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Radar
                      onOpenDateModal={() => setIsDateModalOpen(true)}
                      onOpenAddDrawer={() => setIsAddDrawerOpen(true)}
                    />
                  </motion.div>
                )}
                {activeView === 'contracts' && (
                  <motion.div key="contracts" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Contracts />
                  </motion.div>
                )}
                {activeView === 'reminders' && (
                  <motion.div key="reminders" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Reminders />
                  </motion.div>
                )}
                {activeView === 'savings' && (
                  <motion.div key="savings" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Savings />
                  </motion.div>
                )}
                {(activeView === 'import' || activeView === 'add-import') && (
                  <motion.div key="import" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <AddImport />
                  </motion.div>
                )}
                {activeView === 'team' && (
                  <motion.div key="team" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Team />
                  </motion.div>
                )}
                {activeView === 'settings' && (
                  <motion.div key="settings" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Settings onOpenDateModal={() => setIsDateModalOpen(true)} />
                  </motion.div>
                )}
                {activeView === 'profile' && (
                  <motion.div key="profile" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Profile />
                  </motion.div>
                )}
                {activeView === 'tours' && (
                  <motion.div key="tours" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <ToursHubContent />
                  </motion.div>
                )}
              </AnimatePresence>
            </Suspense>
          </main>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Mobile Bottom Navigation (< 768px) */}
      <MobileBottomNav
        onOpenAddDrawer={() => setIsAddDrawerOpen(true)}
        onOpenDateModal={() => setIsDateModalOpen(true)}
      />

      {/* 4. Drawers & Modals */}
      <ContractDrawer />

      <AddContractDrawer
        isOpen={isAddDrawerOpen}
        onClose={() => setIsAddDrawerOpen(false)}
      />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenAddDrawer={() => setIsAddDrawerOpen(true)}
      />

      {isDateModalOpen && (
        <DateSimulatorModal onClose={() => setIsDateModalOpen(false)} />
      )}

      <UndoToast />
      <NotificationToast />
      <GuidedTour />
    </div>
  );
}

export default function App() {
  return (
    <TooltipProvider>
      <AppContent />
    </TooltipProvider>
  );
}
