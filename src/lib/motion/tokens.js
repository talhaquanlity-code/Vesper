import { isLiteMode } from '../perf.js';

/**
 * Motion Tokens & Presets for Renewal Radar
 * Quiet Precision design system: restrained, tactile, 60fps.
 */

export const ease = {
  // Entrances: snappy deceleration
  entrance: [0.22, 1, 0.36, 1],
  // Smooth state changes
  stateChange: [0.4, 0, 0.2, 1],
  // Standard CSS-friendly ease curves
  out: [0.16, 1, 0.3, 1],
  inOut: [0.65, 0, 0.35, 1],
  circ: [0, 0.55, 0.45, 1],
  expo: [0.16, 1, 0.3, 1]
};

export const spring = {
  // Micro-interactions: buttons, pills, toggles (120-200ms feel)
  snappy: {
    type: 'spring',
    stiffness: 450,
    damping: 32,
    mass: 0.8
  },
  // Cards, route transitions, drawers (300-400ms feel)
  smooth: {
    type: 'spring',
    stiffness: 300,
    damping: 28,
    mass: 1
  },
  // Floating modals, bottom sheets, large surfaces
  gentle: {
    type: 'spring',
    stiffness: 220,
    damping: 26,
    mass: 1.2
  },
  // Soft hover state transitions
  soft: {
    type: 'spring',
    stiffness: 350,
    damping: 30,
    mass: 0.9
  },
  // Success, add button, dot
  bounce: {
    type: 'spring',
    stiffness: 360,
    damping: 18,
    mass: 0.85
  },
  // Icon nudges, tiny shifts
  micro: {
    type: 'spring',
    stiffness: 520,
    damping: 34,
    mass: 0.7
  }
};

export const gsapEase = {
  reveals: 'power3.out',
  counts:  'power3.out',
  bars:    'expo.out'
};

export const dur = {
  micro:     0.10,
  fast:      0.18,
  base:      0.30,
  slow:      0.55,
  cinematic: 0.90
};

export const duration = {
  instant: 0.08,
  micro: 0.14,
  panel: 0.28,
  choreography: 0.65,
  hero: 0.95
};

export const stagger = {
  cards: 0.055,
  rows:  0.025,   // max 14 rows staggered; rest snap in together
  bars:  0.03
};

/**
 * Reusable Blur-Fade-Pop variants (respects reduced motion when passed conditionally)
 */
export const variants = {
  blurFade: {
    initial: { opacity: 0, y: 8, filter: 'blur(6px)' },
    animate: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
    },
    exit: {
      opacity: 0,
      y: -4,
      filter: 'blur(4px)',
      transition: { duration: 0.14, ease: 'easeIn' }
    }
  },
  popIn: {
    initial: { opacity: 0, scale: 0.94, filter: 'blur(6px)' },
    animate: {
      opacity: 1,
      scale: 1,
      filter: 'blur(0px)',
      transition: { type: 'spring', stiffness: 420, damping: 30, mass: 0.85 }
    },
    exit: {
      opacity: 0,
      scale: 0.96,
      filter: 'blur(4px)',
      transition: { duration: 0.14, ease: 'easeIn' }
    }
  },
  cardReveal: (delay = 0) => ({
    initial: { opacity: 0, y: 12, scale: 0.98, filter: 'blur(5px)' },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: 'blur(0px)',
      transition: { type: 'spring', stiffness: 360, damping: 28, delay }
    }
  })
};

/**
 * Checks if user prefers reduced motion or adaptive lite mode is active
 */
export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  if (isLiteMode()) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
