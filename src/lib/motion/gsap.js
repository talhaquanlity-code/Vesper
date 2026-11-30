import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './tokens.js';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };

/**
 * Animate numbers counting up on a proxy object with tabular precision
 */
export function animateCountUp(targetEl, targetValue, { duration = 0.9, prefix = '', suffix = '', decimals = 0 } = {}) {
  if (!targetEl) return null;
  if (prefersReducedMotion()) {
    const formatted = `${prefix}${Number(targetValue).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
    targetEl.textContent = formatted;
    return null;
  }

  const proxy = { value: 0 };
  return gsap.to(proxy, {
    value: targetValue,
    duration,
    ease: 'power2.out',
    onUpdate: () => {
      const numStr = proxy.value.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
      targetEl.textContent = `${prefix}${numStr}${suffix}`;
    }
  });
}

/**
 * ScrollTrigger chart draw-in animation helper
 */
export function animateChartDrawIn(containerEl, selector = '.chart-bar', { stagger = 0.04, duration = 0.6 } = {}) {
  if (!containerEl || prefersReducedMotion()) return null;

  const items = containerEl.querySelectorAll(selector);
  if (!items.length) return null;

  return gsap.fromTo(
    items,
    { scaleY: 0, transformOrigin: 'bottom center', opacity: 0.3 },
    {
      scaleY: 1,
      opacity: 1,
      duration,
      stagger,
      ease: 'back.out(1.15)',
      scrollTrigger: {
        trigger: containerEl,
        start: 'top 85%',
        toggleActions: 'play none none none'
      }
    }
  );
}

