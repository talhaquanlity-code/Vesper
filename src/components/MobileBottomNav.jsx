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
  const { currentUser, currentOrg, switchRole, logout, ROLES } = useAuth();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  const isAdmin = currentUser?.role === ROLES.ADMIN;

  const handleNavClick = (viewId) => {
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
              className="relative w-full bg-white rounded-t-[32px] p-6 shadow-drawer border-t border-zinc-200/80 z-10 flex flex-col gap-5 max-h-[85vh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom)+24px)]"
            >
              {/* Drag Handle */}
              <div className="flex justify-center -mt-2">
                <div className="w-10 h-1 rounded-full bg-zinc-300" />
              </div>

              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <h3 className="text-base font-bold text-zinc-900 m-0">{currentOrg?.name}</h3>
                  <span className="text-xs text-zinc-500">{currentUser?.email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMoreMenuOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-800 bg-zinc-100 border-0 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Navigation Links in More */}
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => handleNavClick('savings')}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-50 text-left text-sm font-semibold text-zinc-900 border-0 bg-transparent cursor-pointer"
                >
                  <PiggyBank size={18} className="text-emerald-600" />
                  <span>Savings Trajectory</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNavClick('import')}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-50 text-left text-sm font-semibold text-zinc-900 border-0 bg-transparent cursor-pointer"
                >
                  <Upload size={18} className="text-zinc-600" />
                  <span>Import Contracts (CSV)</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNavClick('team')}
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-zinc-50 text-left text-sm font-semibold text-zinc-900 border-0 bg-transparent cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Users size={18} className="text-indigo-600" />
                      <span>Team Members</span>
                    </div>
                    <Badge role="Admin" size="xs" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleNavClick('settings')}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-50 text-left text-sm font-semibold text-zinc-900 border-0 bg-transparent cursor-pointer"
                >
                  <Settings size={18} className="text-zinc-600" />
                  <span>Settings & Roles</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMoreMenuOpen(false);
                    onOpenDateModal();
                  }}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-50 text-left text-sm font-semibold text-zinc-900 border-0 bg-transparent cursor-pointer"
                >
                  <Calendar size={18} className="text-amber-600" />
                  <span>Date Simulator</span>
                </button>
              </div>

              {/* Sign out */}
              <div className="pt-3 border-t border-zinc-100">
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
