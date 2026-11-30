import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './tokens.js';

let lenisInstance = null;

/**
 * Initializes single Lenis instance wired to GSAP ticker
 */
export function initSmoothScroll(wrapperEl) {
  if (typeof window === 'undefined') return null;
  if (prefersReducedMotion()) return null;
  if (lenisInstance) return lenisInstance;

  try {
    gsap.registerPlugin(ScrollTrigger);

    lenisInstance = new Lenis({
      wrapper: wrapperEl || undefined,
      content: wrapperEl ? wrapperEl.firstElementChild : undefined,
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      syncTouch: false, // native touch scroll for mobile/Capacitor
      autoRaf: false // driven by GSAP ticker
    });

    // Sync Lenis scroll events with ScrollTrigger
    lenisInstance.on('scroll', ScrollTrigger.update);

    // Drive Lenis from GSAP ticker
    const tickerCallback = (time) => {
      lenisInstance?.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    return lenisInstance;
  } catch (err) {
    console.warn('Failed to initialize Lenis smooth scroll:', err);
    return null;
  }
}

export function pauseSmoothScroll() {
  lenisInstance?.stop();
}

export function resumeSmoothScroll() {
  lenisInstance?.start();
}

export function destroySmoothScroll() {
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

export function getSmoothScroll() {
  return lenisInstance;
}

