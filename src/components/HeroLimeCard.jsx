import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Activity } from 'lucide-react';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { SegmentedControl } from './ui/SegmentedControl.jsx';
import { MetricNumber } from './MetricNumber.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { haptics } from '../utils/haptics.js';

export function HeroLimeCard({
  spendAtRisk = 0,
  daysWindow = 60,
  onWindowChange,
  contractsCount = 0,
  criticalCount = 0,
  weeklyData = [],
  onArrowClick
}) {
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef(null);
  const [magneticOffset, setMagneticOffset] = useState({ x: 0, y: 0 });
  const isReduced = prefersReducedMotion();
  const { convert, symbol } = useCurrency();
  const convertedSpend = convert(spendAtRisk);

  // Desktop magnetic hover for hero arrow button
  const handleMouseMove = (e) => {
    if (isReduced || !cardRef.current) return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) return;

    const rect = cardRef.current.getBoundingClientRect();
    const btnCenterX = rect.right - 44;
    const btnCenterY = rect.top + 44;
    const dx = e.clientX - btnCenterX;
    const dy = e.clientY - btnCenterY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 70) {
      setMagneticOffset({
        x: Math.max(-5, Math.min(5, dx * 0.12)),
        y: Math.max(-5, Math.min(5, dy * 0.12))
      });
    } else {
      setMagneticOffset({ x: 0, y: 0 });
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setMagneticOffset({ x: 0, y: 0 });
  };

  // Sparkline coordinates & area path for glowing exposure arc
  const { linePath, areaPath } = (() => {
    const width = 380;
    const height = 40;
    if (!weeklyData || weeklyData.length === 0) {
      return {
        linePath: 'M 0 28 Q 100 16, 200 22 T 380 12',
        areaPath: 'M 0 28 Q 100 16, 200 22 T 380 12 L 380 48 L 0 48 Z'
      };
    }
    const maxVal = Math.max(...weeklyData.map(d => d.amount || 0), 1000);
    const step = width / Math.max(weeklyData.length - 1, 1);
    const pts = weeklyData.map((d, i) => {
      const x = i * step;
      const y = height - ((d.amount || 0) / maxVal) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const line = `M ${pts.join(' L ')}`;
    const area = `${line} L ${width} 48 L 0 48 Z`;
    return { linePath: line, areaPath: area };
  })();

  const windowOptions = [
    { id: '30', label: '30d' },
    { id: '60', label: '60d' },
    { id: '90', label: '90d' }
  ];

  return (
    <motion.div
      ref={cardRef}
      className="vesper-hero-card relative overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        backgroundColor: '#0F1117',
        boxShadow: '0 16px 40px -8px rgba(0, 0, 0, 0.45)',
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}
    >
      {/* Subtle Background Radar Sweep Graphic */}
      {!isReduced && (
        <div
          aria-hidden="true"
          className="absolute -top-12 -right-12 w-64 h-64 pointer-events-none opacity-20"
        >
          <svg viewBox="0 0 200 200" className="w-full h-full animate-[spin_8s_linear_infinite]">
            <defs>
              <radialGradient id="radarSweep" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#CBF537" stopOpacity="0.4" />
                <stop offset="60%" stopColor="#CBF537" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#CBF537" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="sweepLine" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#CBF537" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#CBF537" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle cx="100" cy="100" r="85" fill="none" stroke="#CBF537" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.4" />
            <circle cx="100" cy="100" r="55" fill="none" stroke="#CBF537" strokeWidth="0.75" opacity="0.5" />
            <circle cx="100" cy="100" r="25" fill="none" stroke="#CBF537" strokeWidth="0.75" opacity="0.6" />
            <line x1="100" y1="100" x2="185" y2="100" stroke="url(#sweepLine)" strokeWidth="1.5" />
          </svg>
        </div>
      )}

      {/* Top Header Row: Label, 30/60/90 Segmented Toggle & Arrow Button */}
      <div className="hero-top-row flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2">
          <span className="hero-label text-white/70 text-xs font-semibold tracking-wider uppercase">
            SPEND AT RISK
          </span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#CBF537] animate-pulse" />
        </div>

        <div className="flex items-center gap-3">
          {onWindowChange && (
            <SegmentedControl
              size="sm"
              options={windowOptions}
              value={String(daysWindow)}
              onChange={(val) => {
                haptics.impactLight();
                onWindowChange(Number(val));
              }}
              layoutId="hero-window-chip"
              className="bg-white/10 text-white"
            />
          )}

          <motion.button
            type="button"
            onClick={onArrowClick}
            aria-label="View spend at risk details"
            className="hero-arrow-btn"
            animate={{
              x: magneticOffset.x,
              y: magneticOffset.y
            }}
            transition={{
              x: spring.snappy,
              y: spring.snappy
            }}
            whileTap={isReduced ? {} : { scale: 0.94 }}
          >
            <motion.div
              animate={{ rotate: isHovered ? 45 : 0 }}
              transition={spring.snappy}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <ArrowUpRight size={17} strokeWidth={2} color="#FFFFFF" />
            </motion.div>
          </motion.button>
        </div>
      </div>

      {/* Giant Hero Exposure Numeral: Tabular geometric sans */}
      <div className="hero-figure-wrap my-4 relative z-10 flex items-baseline gap-1">
        <span className="hero-currency text-white/80 font-bold text-3xl sm:text-4xl">{symbol}</span>
        <MetricNumber
          value={convertedSpend}
          formatter={(v) => Math.round(v).toLocaleString()}
          highlightCounting={false}
          className="hero-metric-digits text-white font-extrabold text-4xl sm:text-5xl tracking-tight tabular-nums"
          style={{ color: '#FFFFFF' }}
        />
      </div>

      {/* Subtitles: Critical count with pulsing radar-ping dot */}
      <div className="hero-subtitles relative z-10 flex flex-col gap-1.5">
        <div className="hero-sub-primary text-white/90 text-sm font-semibold flex items-center gap-2">
          <span>{contractsCount} {contractsCount === 1 ? 'contract needs' : 'contracts need'} a decision</span>
          <span className="text-white/40">&middot;</span>
          <span className="text-[#CBF537] font-bold">Next {daysWindow} days</span>
        </div>

        <div className="hero-sub-secondary flex items-center gap-2 text-xs font-medium">
          {criticalCount > 0 ? (
            <div className="flex items-center gap-2 text-rose-400">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </span>
              <span><strong>{criticalCount}</strong> {criticalCount === 1 ? 'is critical' : 'are critical'} (action needed within 14d)</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>All active renewals outside immediate critical zone</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sparkline: Electric Lime with Vertical Gradient Glow */}
      <div className="hero-sparkline-wrap mt-4 relative z-10">
        <svg
          className="hero-sparkline-svg w-full h-11"
          viewBox="0 0 380 48"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="heroSparkGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CBF537" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#CBF537" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#heroSparkGlow)" />
          <motion.path
            d={linePath}
            stroke="#CBF537"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={isReduced ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      </div>
    </motion.div>
  );
}
