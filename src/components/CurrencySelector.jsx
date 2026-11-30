import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Coins } from 'lucide-react';
import { useCurrency } from '../store/currencyContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function CurrencySelector({ className = '' }) {
  const { currency, setCurrency, currencyInfo, availableCurrencies } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const isReduced = prefersReducedMotion();

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSelect = (code) => {
    setCurrency(code);
    haptics.impactLight();
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className={`currency-selector-root relative inline-block ${className}`}>
      {/* Trigger Button */}
      <motion.button
        type="button"
        onClick={() => {
          setIsOpen(prev => !prev);
          haptics.impactLight();
        }}
        whileTap={isReduced ? {} : { scale: 0.95 }}
        transition={spring.snappy}
        className="currency-trigger-btn"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          height: 38,
          padding: '0 12px',
          borderRadius: 'var(--radius-pill)',
          backgroundColor: 'var(--surface-1)',
          border: '1px solid var(--card-border)',
          boxShadow: '0 1px 3px rgba(18, 24, 38, 0.05)',
          color: 'var(--ink)',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          userSelect: 'none',
          transition: 'all 140ms ease'
        }}
        aria-label="Select currency"
        title={`Current Currency: ${currencyInfo.name} (${currencyInfo.code})`}
      >
        <span style={{ fontSize: 16, lineHeight: 1 }}>{currencyInfo.flag}</span>
        <span style={{ fontWeight: 700, letterSpacing: '-0.02em' }}>{currencyInfo.code}</span>
        <span style={{ color: 'var(--ink-3)', fontSize: 12, fontWeight: 500 }}>({currencyInfo.symbol.trim()})</span>
        <ChevronDown
          size={14}
          style={{
            color: 'var(--ink-3)',
            transition: 'transform 180ms ease',
            transform: isOpen ? 'rotate(180deg)' : 'none'
          }}
        />
      </motion.button>

      {/* Floating Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={isReduced ? false : { opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={isReduced ? false : { opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              width: 270,
              maxHeight: 380,
              overflowY: 'auto',
              backgroundColor: 'var(--surface-1)',
              borderRadius: 16,
              border: '1px solid var(--card-border)',
              boxShadow: '0 12px 32px -4px rgba(10, 10, 11, 0.16), 0 4px 12px -2px rgba(10, 10, 11, 0.08)',
              padding: 6,
              zIndex: 100
            }}
          >
            <div style={{ padding: '6px 10px 8px 10px', borderBottom: '1px solid var(--surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Coins size={14} style={{ color: 'var(--lime-text)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-3)' }}>
                  Display Currency
                </span>
              </div>
              <span style={{ fontSize: 10, color: 'var(--ink-3)' }}>Live conversion</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
              {availableCurrencies.map((c) => {
                const isSelected = c.code === currency;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleSelect(c.code)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 10,
                      backgroundColor: isSelected ? 'var(--surface-2)' : 'transparent',
                      border: isSelected ? '1px solid var(--card-border)' : '1px solid transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'background-color 100ms ease',
                      width: '100%'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--surface-2)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 18, lineHeight: 1 }}>{c.flag}</span>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{c.code}</span>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-3)' }}>({c.symbol.trim()})</span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--ink-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>
                          {c.name}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {c.rate !== 1.0 && (
                        <span style={{ fontSize: 10, color: 'var(--ink-3)', fontFamily: 'monospace' }}>
                          ×{c.rate}
                        </span>
                      )}
                      {isSelected ? (
                        <div
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            backgroundColor: 'var(--lime)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#0A0A0B'
                          }}
                        >
                          <Check size={12} strokeWidth={3} />
                        </div>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
