import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { parseUTCDate } from '../engine/dateUtils.js';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { stopSmoothScroll, startSmoothScroll } from '../utils/smoothScroll.js';

export function DateSimulatorModal({ onClose }) {
  const { today, actualTodayStr, setSimulatedDate } = useRadar();
  const [selectedDate, setSelectedDate] = useState(today);
  const isReduced = prefersReducedMotion();

  useEffect(() => {
    stopSmoothScroll();
    return () => startSmoothScroll();
  }, []);

  const handleApply = (e) => {
    e.preventDefault();
    setSimulatedDate(selectedDate === actualTodayStr ? null : selectedDate);
    onClose();
  };

  const handleReset = () => {
    setSimulatedDate(null);
    onClose();
  };

  return (
    <div
      className="palette-backdrop"
      onClick={onClose}
    >
      <motion.div
        data-lenis-prevent="true"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Working Date Simulator"
        initial={isReduced ? false : { opacity: 0, scale: 0.95, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -10 }}
        transition={spring.snappy}
        className="vesper-date-modal"
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: 'var(--surface-2)',
          borderRadius: 'var(--radius-card)',
          boxShadow: 'var(--shadow-float)',
          padding: '24px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--ink)' }}>
            Working Date Simulator
          </h2>
          <button
            type="button"
            className="icon-btn-soft"
            onClick={onClose}
            aria-label="Close modal"
            style={{ width: 32, height: 32, minWidth: 32, minHeight: 32 }}
          >
            <X size={15} strokeWidth={1.5} />
          </button>
        </div>

        <p style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5, margin: 0 }}>
          Adjust the reference "today" date to time-travel forward or backward. All drop-dead dates, exposure windows, and tiers recompute instantly.
        </p>

        <form onSubmit={handleApply} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="label-caps" style={{ display: 'block', marginBottom: 6 }}>
              REFERENCE WORKING DATE
            </label>
            <div className="input-well">
              <input
                type="date"
                required
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary"
            >
              Reset to real date
            </button>

            <motion.button
              type="submit"
              className="btn-primary-lime"
              whileTap={{ scale: 0.96 }}
              transition={spring.snappy}
            >
              Apply date
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
