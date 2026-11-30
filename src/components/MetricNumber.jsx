import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { dur, prefersReducedMotion } from '../lib/motion/tokens.js';

/**
 * MetricNumber: Animates numbers smoothly via GSAP.
 * - Initial load: counts up from 0 to value over 900ms (power3.out).
 * - Subsequent updates: tweens from previous value to new value over 500ms.
 * - Modern Geometric Sans with Tabular Numerals (Equal width digits, no layout shift).
 */
export function MetricNumber({
  value = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatter,
  highlightCounting = false,
  className = '',
  style = {}
}) {
  const spanRef = useRef(null);
  const prevValRef = useRef(0);
  const isFirstRender = useRef(true);

  const formatNumber = (val) => {
    if (formatter) return formatter(val);
    const rounded = decimals > 0 ? val.toFixed(decimals) : Math.round(val);
    return `${prefix}${rounded.toLocaleString()}${suffix}`;
  };

  useEffect(() => {
    if (!spanRef.current) return;

    if (prefersReducedMotion()) {
      spanRef.current.textContent = formatNumber(value);
      if (highlightCounting) {
        spanRef.current.style.color = '';
      }
      prevValRef.current = value;
      return;
    }

    const isInitial = isFirstRender.current;
    const startVal = isInitial ? 0 : prevValRef.current;
    const duration = isInitial ? dur.cinematic : 0.50;
    isFirstRender.current = false;

    if (highlightCounting) {
      spanRef.current.style.color = 'var(--lime)';
    }

    const proxy = { val: startVal };

    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        val: value,
        duration: duration,
        ease: 'power3.out',
        onUpdate: () => {
          if (spanRef.current) {
            spanRef.current.textContent = formatNumber(proxy.val);
          }
        },
        onComplete: () => {
          if (spanRef.current) {
            spanRef.current.textContent = formatNumber(value);
            if (highlightCounting) {
              spanRef.current.style.color = '';
            }
          }
          prevValRef.current = value;
        }
      });
    });

    return () => ctx.revert();
  }, [value, prefix, suffix, decimals, highlightCounting]);

  return (
    <span
      ref={spanRef}
      className={`tabular tabular-nums ${className}`}
      style={{
        fontFamily: 'var(--font-sans)',
        fontVariantNumeric: 'tabular-nums',
        fontFeatureSettings: '"tnum"',
        display: 'inline-block',
        ...style
      }}
    >
      {formatNumber(isFirstRender.current ? value : prevValRef.current)}
    </span>
  );
}
