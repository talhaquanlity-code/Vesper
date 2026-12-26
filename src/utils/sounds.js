import { isLiteMode } from '../lib/perf.js';

/**
 * Synthesized Micro-Sound Engine (Web Audio API)
 * Zero external audio assets. Ultra-subtle, tactile, non-fatiguing UI feedback.
 * Lazily creates AudioContext on first user interaction.
 */

const SOUND_STORAGE_KEY = 'rr_sound_enabled';
const MIN_TONE_INTERVAL_MS = 40;
let audioCtx = null;
let lastToneTimestamp = 0;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      try {
        audioCtx = new Ctx({ latencyHint: 'interactive' });
      } catch {
        audioCtx = new Ctx();
      }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    const val = localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? !isLiteMode() : val === 'true';
  } catch {
    return !isLiteMode();
  }
}

export function setSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(Boolean(enabled)));
  } catch {
    // ignore storage access errors
  }
}

function playTone({ startFreq, endFreq, duration = 0.025, gain = 0.03, type = 'sine', delay = 0 }) {
  if (!isSoundEnabled()) return;
  const scheduledAt = performance.now() + delay * 1000;
  if (scheduledAt - lastToneTimestamp < MIN_TONE_INTERVAL_MS) return;
  lastToneTimestamp = scheduledAt;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.onended = () => {
      try {
        osc.disconnect();
        amp.disconnect();
      } catch {
        // ignore already disconnected nodes
      }
    };

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // ignore Web Audio playback errors
  }
}

export const sounds = {
  /** Subtle glass/switch tap for nav, pills, toggles */
  tap: () => playTone({ startFreq: 740, endFreq: 380, duration: 0.022, gain: 0.028, type: 'sine' }),

  /** Crisp micro-tick for selection changes */
  tick: () => playTone({ startFreq: 920, endFreq: 620, duration: 0.014, gain: 0.022, type: 'triangle' }),

  /** Warm soft pop for drawers, modals, and primary actions */
  pop: () => playTone({ startFreq: 460, endFreq: 210, duration: 0.035, gain: 0.04, type: 'sine' }),

  /** Clean ascending two-note harmonic chime for saved/resolved states */
  success: () => {
    playTone({ startFreq: 523.25, endFreq: 523.25, duration: 0.075, gain: 0.032, type: 'sine', delay: 0 });
    playTone({ startFreq: 659.25, endFreq: 659.25, duration: 0.11, gain: 0.036, type: 'sine', delay: 0.055 });
  },

  /** Muted low double-pulse for validation warnings */
  warning: () => {
    playTone({ startFreq: 240, endFreq: 180, duration: 0.045, gain: 0.032, type: 'triangle', delay: 0 });
    playTone({ startFreq: 210, endFreq: 160, duration: 0.05, gain: 0.028, type: 'triangle', delay: 0.065 });
  }
};
