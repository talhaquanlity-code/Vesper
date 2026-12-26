const PERF_STORAGE_KEY = 'vesper_perf_mode';
const VALID_MODES = new Set(['auto', 'lite', 'full']);

let cachedLiteMode = null;

/**
 * Detects whether the current device/network should use adaptive lite mode.
 */
export function detectLowEnd() {
  if (typeof window === 'undefined') return false;

  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      return true;
    }

    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav) {
      if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) {
        return true;
      }
      if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) {
        return true;
      }

      const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
      if (conn) {
        if (conn.saveData) return true;
        if (['slow-2g', '2g', '3g'].includes(conn.effectiveType)) {
          return true;
        }
      }
    }
  } catch {
    return false;
  }

  return false;
}

export function getPerfMode() {
  if (typeof window === 'undefined') return 'auto';
  try {
    const val = localStorage.getItem(PERF_STORAGE_KEY);
    return VALID_MODES.has(val) ? val : 'auto';
  } catch {
    return 'auto';
  }
}

export function isLiteMode() {
  if (cachedLiteMode !== null) return cachedLiteMode;

  const mode = getPerfMode();
  if (mode === 'lite') {
    cachedLiteMode = true;
  } else if (mode === 'full') {
    cachedLiteMode = false;
  } else {
    cachedLiteMode = detectLowEnd();
  }
  return cachedLiteMode;
}

export function setPerfMode(mode) {
  const normalized = VALID_MODES.has(mode) ? mode : 'auto';
  try {
    localStorage.setItem(PERF_STORAGE_KEY, normalized);
  } catch {
    // ignore storage access errors
  }
  cachedLiteMode = null;
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export function applyPerfClass() {
  if (typeof document === 'undefined') return false;
  const lite = isLiteMode();
  document.documentElement.classList.toggle('lite', lite);
  return lite;
}

/**
 * Monitors early frames in 'auto' mode and downgrades to lite mode if frame average exceeds 28ms.
 */
export function subscribeLongFrames() {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') return () => {};
  if (getPerfMode() !== 'auto' || isLiteMode()) return () => {};

  let rafId = null;
  let cancelled = false;
  let lastTs = null;
  let totalDelta = 0;
  let frames = 0;
  const startedAt = performance.now();

  const tick = (now) => {
    if (cancelled) return;
    if (lastTs !== null) {
      totalDelta += now - lastTs;
      frames += 1;
    }
    lastTs = now;

    if (now - startedAt >= 3000) {
      const avg = frames > 0 ? totalDelta / frames : 16.6;
      if (avg > 28) {
        cachedLiteMode = true;
        document.documentElement.classList.add('lite');
      }
      return;
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    cancelled = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
  };
}
