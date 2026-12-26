import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Radar as RadarIcon,
  FileText,
  Bell,
  PiggyBank,
  Plus,
  MoreHorizontal,
  Upload,
  Users,
  Settings,
  Calendar,
  LogOut,
  X
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { Badge } from './ui/Badge.jsx';

export function MobileBottomNav({ onOpenAddDrawer, onOpenDateModal }) {
  const { activeView, setView, dueReminders = [] } = useRadar();
  const { currentUser, currentOrg, switchRole, logout, canAccessPage, ROLES } = useAuth();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  const isAdmin = currentUser?.role === ROLES.ADMIN;

  const handleNavClick = (viewId) => {
    if (!canAccessPage(viewId)) return;
    setView(viewId);
    setIsMoreMenuOpen(false);
  };

  const primaryTabs = [
    { id: 'radar', label: 'Radar', icon: RadarIcon },
    { id: 'contracts', label: 'Contracts', icon: FileText },
    { id: 'reminders', label: 'Reminders', icon: Bell, badge: dueReminders.length },
    { id: 'savings', label: 'Savings', icon: PiggyBank }
  ];

  return (
    <>
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-zinc-200/90 z-40 select-none pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-center justify-around h-16 px-2 relative">
          {/* Tab 1: Radar */}
          <button
            type="button"
            onClick={() => handleNavClick('radar')}
            className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] gap-1 border-0 bg-transparent cursor-pointer transition-colors ${
              activeView === 'radar' ? 'text-zinc-900 font-bold' : 'text-zinc-400 font-medium'
            }`}
          >
            <RadarIcon size={19} strokeWidth={activeView === 'radar' ? 2.4 : 1.8} className={activeView === 'radar' ? 'text-[#0A0A0B]' : ''} />
            <span className="text-[10px]">Radar</span>
          </button>

          {/* Tab 2: Contracts */}
          <button
            type="button"
            onClick={() => handleNavClick('contracts')}
            className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] gap-1 border-0 bg-transparent cursor-pointer transition-colors ${
              activeView === 'contracts' ? 'text-zinc-900 font-bold' : 'text-zinc-400 font-medium'
            }`}
          >
            <FileText size={19} strokeWidth={activeView === 'contracts' ? 2.4 : 1.8} className={activeView === 'contracts' ? 'text-[#0A0A0B]' : ''} />
            <span className="text-[10px]">Contracts</span>
          </button>

          {/* Center Raised Action Button: + Add Contract */}
          <button
            type="button"
            onClick={onOpenAddDrawer}
            aria-label="Add new contract"
            className="flex items-center justify-center w-12 h-12 rounded-full bg-[#C9F31D] text-[#0A0A0B] shadow-md -mt-5 active:scale-95 transition-transform border-2 border-white cursor-pointer shrink-0"
          >
            <Plus size={22} strokeWidth={2.6} />
          </button>

          {/* Tab 3: Reminders */}
          <button
            type="button"
            onClick={() => handleNavClick('reminders')}
            className={`relative flex flex-col items-center justify-center min-w-[48px] min-h-[44px] gap-1 border-0 bg-transparent cursor-pointer transition-colors ${
              activeView === 'reminders' ? 'text-zinc-900 font-bold' : 'text-zinc-400 font-medium'
            }`}
          >
            <Bell size={19} strokeWidth={activeView === 'reminders' ? 2.4 : 1.8} className={activeView === 'reminders' ? 'text-[#0A0A0B]' : ''} />
            <span className="text-[10px]">Reminders</span>
            {dueReminders.length > 0 && (
              <span className="absolute top-1 right-2 w-3.5 h-3.5 rounded-full bg-[#E11D48] text-white font-bold text-[8px] flex items-center justify-center tabular-nums">
                {dueReminders.length}
              </span>
            )}
          </button>

          {/* Tab 4: More / Overflow Sheet */}
          <button
            type="button"
            onClick={() => setIsMoreMenuOpen(true)}
            className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] gap-1 border-0 bg-transparent cursor-pointer transition-colors ${
              ['savings', 'import', 'team', 'settings'].includes(activeView)
                ? 'text-zinc-900 font-bold'
                : 'text-zinc-400 font-medium'
            }`}
          >
            <MoreHorizontal size={20} strokeWidth={2} />
            <span className="text-[10px]">More</span>
          </button>
        </div>
      </nav>

      {/* "More" Overflow Bottom Sheet (< 768px) */}
      <AnimatePresence>
        {isMoreMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMoreMenuOpen(false)}
              className="fixed inset-0 bg-[#0A0A0B]/40 backdrop-blur-xs"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
              style={{
                position: 'relative',
                width: '100%',
                backgroundColor: 'var(--surface-1, #FFFFFF)',
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                padding: '14px 20px calc(env(safe-area-inset-bottom, 16px) + 24px) 20px',
                boxShadow: '0 -12px 40px rgba(10, 10, 11, 0.16)',
                borderTop: '1px solid var(--card-border, #E5E7EB)',
                zIndex: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                maxHeight: '85vh',
                overflowY: 'auto'
              }}
            >
              {/* Drag Handle */}
              <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 2 }}>
                <div style={{ width: 40, height: 4, borderRadius: 999, backgroundColor: 'var(--surface-3, #E5E7EB)' }} />
              </div>

              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12, borderBottom: '1px solid var(--card-border, #E5E7EB)' }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
                    {currentOrg?.name || 'Acme Technologies'}
                  </h3>
                  <span style={{ fontSize: 12, color: 'var(--ink-3)', display: 'block', marginTop: 2 }}>
                    {currentUser?.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMoreMenuOpen(false)}
                  aria-label="Close menu"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--ink-2)',
                    backgroundColor: 'var(--surface-2, #F3F4F6)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Navigation Links in More */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => handleNavClick('savings')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 14,
                    backgroundColor: 'var(--surface-2, #F8F9FA)',
                    textAlign: 'left',
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <PiggyBank size={18} style={{ color: '#10B981', flexShrink: 0 }} />
                  <span>Savings Trajectory</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNavClick('import')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 14,
                    backgroundColor: 'var(--surface-2, #F8F9FA)',
                    textAlign: 'left',
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <Upload size={18} style={{ color: 'var(--ink-2)', flexShrink: 0 }} />
                  <span>Import Contracts (CSV)</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('team')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: 14,
                      backgroundColor: 'var(--surface-2, #F8F9FA)',
                      textAlign: 'left',
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--ink)',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Users size={18} style={{ color: '#4F46E5', flexShrink: 0 }} />
                      <span>Team Members</span>
                    </div>
                    <Badge role="Admin" size="xs" />
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('settings')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 14,
                      backgroundColor: 'var(--surface-2, #F8F9FA)',
                      textAlign: 'left',
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--ink)',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <Settings size={18} style={{ color: 'var(--ink-2)', flexShrink: 0 }} />
                    <span>Settings & Preferences</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    onOpenDateModal();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 14,
                    backgroundColor: 'var(--surface-2, #F8F9FA)',
                    textAlign: 'left',
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--ink)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <Calendar size={18} style={{ color: '#D97706', flexShrink: 0 }} />
                  <span>Date Simulator</span>
                </button>
              </div>

              {/* Sign out */}
              <div style={{ paddingTop: 10, borderTop: '1px solid var(--card-border, #E5E7EB)' }}>
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-3 w-full p-3 rounded-xl text-rose-600 hover:bg-rose-50 text-left text-sm font-semibold border-0 bg-transparent cursor-pointer"
                >
                  <LogOut size={18} />
                  <span>Sign out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
