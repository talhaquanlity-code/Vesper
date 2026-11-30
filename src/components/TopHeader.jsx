import React from 'react';
import { motion } from 'framer-motion';
import { Search, Plus, Bell } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { ThemeToggle } from './ThemeToggle.jsx';
import { haptics } from '../utils/haptics.js';

export function TopHeader({ onOpenCommandPalette, onOpenAddDrawer }) {
  const {
    riskWindow,
    setRiskWindow,
    dueReminders = [],
    activeView
  } = useRadar();

  const { currentUser, ROLES } = useAuth();
  const isReduced = prefersReducedMotion();
  const isAdminOrManager = currentUser?.role === ROLES.ADMIN || currentUser?.role === ROLES.MANAGER;

  const viewTitles = {
    radar: 'Radar',
    contracts: 'Contracts',
    reminders: 'Reminders',
    savings: 'Savings',
    import: 'Import',
    team: 'Team Members',
    settings: 'Settings'
  };

  return (
    <header className="vesper-top-bar" role="banner">
      {/* View Title */}
      <div className="top-bar-left">
        <h1 className="top-bar-title">
          {viewTitles[activeView] || 'Radar'}
        </h1>
      </div>

      {/* Center Search Trigger Well (Collapses below 1024px & 768px via layout.css) */}
      <div className="top-bar-centre">
        <div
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
        {/* 30d/60d/90d Segmented Window Toggle (Collapses below 1024px per layout.css) */}
        <div className="window-segmented-control" role="group" aria-label="Risk window">
          {[30, 60, 90].map((days) => {
            const isSelected = riskWindow === days;
            return (
              <button
                key={days}
                type="button"
                className={`window-segment-btn ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  setRiskWindow(days);
                  haptics.selectionChanged();
                }}
                aria-pressed={isSelected}
              >
                {isSelected && (
                  <motion.div
                    layoutId={isReduced ? undefined : 'topbar-window-chip'}
                    className="window-chip-active"
                    transition={spring.snappy}
                  />
                )}
                <span>{days}d</span>
              </button>
            );
          })}
        </div>

        {/* Notification Bell (Direct parent of .bell-badge for relative positioning) */}
        <motion.button
          type="button"
          className="theme-toggle-btn bell-btn"
          whileTap={isReduced ? {} : { scale: 0.92 }}
          transition={spring.snappy}
          onClick={() => {
            haptics.impactLight();
            onOpenCommandPalette();
          }}
          aria-label={`View notifications (${dueReminders.length} due)`}
          title="Notifications"
        >
          <Bell size={18} strokeWidth={1.8} />
          {dueReminders.length > 0 && (
            <span className="bell-badge tabular">
              {dueReminders.length}
            </span>
          )}
        </motion.button>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Primary Action Button: Add Contract */}
        {isAdminOrManager && (
          <motion.button
            type="button"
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
