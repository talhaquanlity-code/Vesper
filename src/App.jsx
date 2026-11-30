import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRadar } from './store/radarContext.jsx';
import { AuthProvider, useAuth } from './store/authContext.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { TopHeader } from './components/TopHeader.jsx';
import { MobileBottomNav } from './components/MobileBottomNav.jsx';
import { CommandPalette } from './components/CommandPalette.jsx';
import { ContractDrawer } from './components/ContractDrawer.jsx';
import { AddContractDrawer } from './components/AddContractDrawer.jsx';
import { DateSimulatorModal } from './components/DateSimulatorModal.jsx';
import { UndoToast } from './components/UndoToast.jsx';

import { Radar } from './views/Radar.jsx';

const LoginView = lazy(() => import('./views/auth/LoginView.jsx').then(m => ({ default: m.LoginView })));
const CreateOrgView = lazy(() => import('./views/auth/CreateOrgView.jsx').then(m => ({ default: m.CreateOrgView })));
const InviteTeamView = lazy(() => import('./views/auth/InviteTeamView.jsx').then(m => ({ default: m.InviteTeamView })));

const Contracts = lazy(() => import('./views/Contracts.jsx').then(m => ({ default: m.Contracts })));
const Reminders = lazy(() => import('./views/Reminders.jsx').then(m => ({ default: m.Reminders })));
const Savings = lazy(() => import('./views/Savings.jsx').then(m => ({ default: m.Savings })));
const AddImport = lazy(() => import('./views/AddImport.jsx').then(m => ({ default: m.AddImport })));
const Team = lazy(() => import('./views/Team.jsx').then(m => ({ default: m.Team })));
const Settings = lazy(() => import('./views/Settings.jsx').then(m => ({ default: m.Settings })));

import { spring, ease, variants, prefersReducedMotion } from './lib/motion/tokens.js';
import { initSmoothScroll, destroySmoothScroll } from './lib/motion/lenis.js';

export function AppContent() {
  const { activeView, setView } = useRadar();
  const { isLoggedIn, onboardingStep } = useAuth();

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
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

  // Reset scroll on view change
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activeView]);

  // Global Ctrl/Cmd + K shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 1. Auth & Onboarding Gates
  if (!isLoggedIn) {
    return (
      <Suspense fallback={<div style={{ height: '100dvh', backgroundColor: 'var(--canvas, #F8F9FA)' }} />}>
        {onboardingStep === 'create_org' ? (
          <CreateOrgView />
        ) : onboardingStep === 'invite_team' ? (
          <InviteTeamView />
        ) : (
          <LoginView />
        )}
      </Suspense>
    );
  }

  // 2. View transition motion variants (Blur + Fade + Subtle Lift)
  const viewVariants = isReduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : variants.blurFade;

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F8F9FA] text-[#0A0A0B] select-none font-sans">
      {/* 1. Desktop & Tablet Near-Black Sidebar (#0A0A0B) */}
      <Sidebar onOpenDateModal={() => setIsDateModalOpen(true)} />

      {/* 2. Main Content Canvas */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden relative">
        {/* Top Header */}
        <TopHeader
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenAddDrawer={() => setIsAddDrawerOpen(true)}
        />

        {/* Scrollable Canvas Viewport */}
        <div
          ref={mainScrollRef}
          className="flex-1 min-w-0 h-full overflow-y-auto px-4 md:px-8 py-5 pb-24 md:pb-8"
        >
          <main className="max-w-7xl mx-auto w-full">
            <Suspense fallback={<div style={{ minHeight: 240 }} />}>
              <AnimatePresence mode="wait">
                {activeView === 'radar' && (
                  <motion.div key="radar" variants={viewVariants} initial="initial" animate="animate" exit="exit">
                    <Radar onOpenDateModal={() => setIsDateModalOpen(true)} />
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
              </AnimatePresence>
            </Suspense>
          </main>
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
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
