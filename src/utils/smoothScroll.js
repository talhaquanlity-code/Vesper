import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/motion/tokens.js';

gsap.registerPlugin(ScrollTrigger);

let lenisInstance = null;
let rafCallback = null;

export function initSmoothScroll() {
  if (typeof window === 'undefined') return null;

  // Check: only desktop pointer devices, not touch, not reduced motion
  const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!isDesktopPointer || prefersReducedMotion()) {
    return null;
  }

  if (lenisInstance) return lenisInstance;

  lenisInstance = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.0
  });

  // Connect Lenis to GSAP's ticker
  rafCallback = (time) => {
    lenisInstance?.raf(time * 1000);
  };
  gsap.ticker.add(rafCallback);
  gsap.ticker.lagSmoothing(0);

  // Sync with ScrollTrigger
  lenisInstance.on('scroll', ScrollTrigger.update);

  return lenisInstance;
}

export function stopSmoothScroll() {
  lenisInstance?.stop();
}

export function startSmoothScroll() {
  lenisInstance?.start();
}

export function destroySmoothScroll() {
  if (lenisInstance) {
    if (rafCallback) {
      gsap.ticker.remove(rafCallback);
      rafCallback = null;
    }
    lenisInstance.destroy();
    lenisInstance = null;
  }
}

