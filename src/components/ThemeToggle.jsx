import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../utils/theme.jsx';
import { spring } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function ThemeToggle({ className = '', showLabel = false }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  const handleClick = () => {
    toggleTheme();
    haptics.impactLight();
  };

  return (
    <motion.button
      type="button"
      className={`theme-toggle-btn ${className}`}
      onClick={handleClick}
      whileTap={{ scale: 0.92 }}
      transition={spring.snappy}
      aria-label={`Switch to ${isLight ? 'dark' : 'light'} theme`}
      title={
        isLight
          ? 'Switch to Dark Mode (65% Dark, 20% Light, 15% Lime)'
          : 'Switch to Light Mode (65% Light, 20% Dark, 15% Lime)'
      }
    >
      <div className="theme-toggle-icon-wrap">
        <AnimatePresence mode="wait" initial={false}>
          {isLight ? (
            <motion.div
              key="moon"
              initial={{ rotate: -45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Moon size={16} strokeWidth={1.5} color="var(--ink-2)" />
            </motion.div>
          ) : (
            <motion.div
              key="sun"
              initial={{ rotate: 45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Sun size={16} strokeWidth={1.5} color="var(--ink-2)" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showLabel && (
        <span className="theme-toggle-label font-mono">
          {isLight ? '65% Light / 20% Dark' : '65% Dark / 20% Light'}
        </span>
      )}
    </motion.button>
  );
}

