import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRadar } from '../store/radarContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function UndoToast() {
  const { undoState, undoLastAction } = useRadar();
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(1);
  const startTimeRef = useRef(null);
  const totalDuration = 10000; // 10 seconds

  const isReduced = prefersReducedMotion();

  useEffect(() => {
    if (!undoState) {
      setProgress(1);
      return;
    }

    startTimeRef.current = Date.now();
    let animFrame;

    const tick = () => {
      if (!isPaused) {
        const elapsed = Date.now() - (startTimeRef.current || Date.now());
        const remainingRatio = Math.max(0, 1 - elapsed / totalDuration);
        setProgress(remainingRatio);
        if (remainingRatio <= 0) {
          return;
        }
      } else {
        // Shift start time while paused so it doesn't drain
        startTimeRef.current = Date.now() - (1 - progress) * totalDuration;
      }
      animFrame = requestAnimationFrame(tick);
    };

    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, [undoState, isPaused]);

  if (!undoState) return null;

  const handleUndo = () => {
    haptics.impactMedium();
    undoLastAction();
  };

  return (
    <AnimatePresence>
      <motion.div
        role="status"
        aria-live="polite"
        initial={isReduced ? false : { opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={spring.gentle}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="vesper-undo-toast"
      >
        <div className="undo-toast-inner">
          <span className="undo-toast-text">
            {undoState.description || 'Resolved contract.'}
          </span>
          <button
            type="button"
            onClick={handleUndo}
            className="undo-toast-btn"
          >
            Undo
          </button>
        </div>

        {/* Thin Lime Progress Bar (draining linearly over 10s) */}
        <div className="undo-progress-track">
          <div
            className="undo-progress-fill"
            style={{
              width: `${(progress * 100).toFixed(1)}%`,
              transition: isPaused ? 'none' : 'width 80ms linear'
            }}
          />
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
