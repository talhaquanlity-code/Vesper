import React from 'react';
import { motion } from 'framer-motion';
import { spring, prefersReducedMotion } from '../../lib/motion/tokens.js';
import { haptics } from '../../utils/haptics.js';

export function SegmentedControl({
  options = [],
  value,
  onChange,
  layoutId = 'segmented-control-chip',
  size = 'md',
  className = ''
}) {
  const isReduced = prefersReducedMotion();

  const handleSelect = (val) => {
    if (val !== value) {
      haptics.impactLight();
      onChange(val);
    }
  };

  return (
    <div
      role="tablist"
      className={`segmented-control-wrapper size-${size} ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: 'var(--surface-2)',
        border: '1px solid var(--card-border)',
        borderRadius: 'var(--radius-pill)',
        padding: 3,
        position: 'relative',
        userSelect: 'none',
        boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.03)'
      }}
    >
      {options.map((opt) => {
        const isSelected = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => handleSelect(opt.id)}
            style={{
              position: 'relative',
              zIndex: 1,
              border: 'none',
              background: 'transparent',
              padding: size === 'sm' ? '4px 12px' : '6px 16px',
              fontSize: size === 'sm' ? '12px' : '13px',
              fontWeight: isSelected ? 600 : 500,
              color: isSelected ? 'var(--ink)' : 'var(--ink-2)',
              borderRadius: 'var(--radius-pill)',
              cursor: 'pointer',
              transition: 'color 140ms ease',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap'
            }}
          >
            {isSelected && (
              <motion.div
                layoutId={isReduced ? undefined : layoutId}
                transition={spring.snappy}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 'var(--radius-pill)',
                  background: 'var(--surface-1)',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04)',
                  border: '1px solid var(--card-border)',
                  zIndex: -1
                }}
              />
            )}
            {opt.icon && (
              <opt.icon
                size={size === 'sm' ? 13 : 15}
                strokeWidth={isSelected ? 2.2 : 1.8}
                style={{ position: 'relative', zIndex: 2, flexShrink: 0 }}
              />
            )}
            <span style={{ position: 'relative', zIndex: 2 }}>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                style={{
                  position: 'relative',
                  zIndex: 2,
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: isSelected ? 'var(--surface-2)' : 'var(--surface-3)',
                  color: isSelected ? 'var(--ink)' : 'var(--ink-3)',
                  lineHeight: 1.2
                }}
                className="tabular"
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
