import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function ConfirmExitModal({
  isOpen,
  title = 'Discard unsaved changes?',
  message = 'Are you sure you want to exit? Any details you entered will not be saved.',
  confirmLabel = 'Yes, discard & exit',
  cancelLabel = 'Keep editing',
  onConfirm,
  onCancel
}) {
  const isReduced = prefersReducedMotion();

  useEffect(() => {
    if (isOpen) {
      haptics.notificationWarning();
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={isReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onCancel}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            backgroundColor: 'rgba(10, 10, 11, 0.45)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-exit-title"
            aria-describedby="confirm-exit-desc"
            onClick={(e) => e.stopPropagation()}
            initial={isReduced ? false : { opacity: 0, scale: 0.93, y: 8, filter: 'blur(6px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.95, y: 4, filter: 'blur(4px)' }}
            transition={spring.snappy}
            style={{
              width: '100%',
              maxWidth: 380,
              backgroundColor: 'var(--surface-1, #FFFFFF)',
              borderRadius: 20,
              border: '1px solid var(--card-border, #E5E7EB)',
              boxShadow: '0 24px 56px -12px rgba(10, 10, 11, 0.25)',
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              gap: 14
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    backgroundColor: 'rgba(217, 119, 6, 0.12)',
                    color: '#D97706',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <AlertTriangle size={18} strokeWidth={2.2} />
                </div>
                <h3 id="confirm-exit-title" style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
                  {title}
                </h3>
              </div>

              <button
                type="button"
                onClick={onCancel}
                aria-label="Close confirmation"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  backgroundColor: 'var(--surface-2)',
                  border: 'none',
                  color: 'var(--ink-3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={14} />
              </button>
            </div>

            <p id="confirm-exit-desc" style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5, margin: 0 }}>
              {message}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => {
                  haptics.impactLight();
                  onCancel();
                }}
                className="btn-secondary"
                style={{
                  height: 38,
                  padding: '0 16px',
                  borderRadius: 999,
                  fontSize: 13,
                  fontWeight: 600
                }}
              >
                {cancelLabel}
              </button>

              <button
                type="button"
                onClick={() => {
                  haptics.impactMedium();
                  onConfirm();
                }}
                style={{
                  height: 38,
                  padding: '0 18px',
                  borderRadius: 999,
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
