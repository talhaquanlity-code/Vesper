import React, { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = forwardRef(function Select(
  {
    label,
    options = [],
    value,
    onChange,
    error,
    helperText,
    className = '',
    containerClassName = '',
    required = false,
    id,
    ...props
  },
  ref
) {
  const selectId = id || (label ? `select_${label.toLowerCase().replace(/[^a-z0-9]/g, '_')}` : undefined);

  return (
    <div className={`form-field-group ${containerClassName}`} style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
      {label && (
        <label
          htmlFor={selectId}
          className="field-label"
          style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: 'var(--ink-2)',
            textTransform: 'uppercase',
            userSelect: 'none'
          }}
        >
          <span>{label}</span>
          {required && <span style={{ color: 'var(--critical, #DC2626)', marginLeft: 4 }}>*</span>}
        </label>
      )}

      <div
        className={`input-well-container ${error ? 'has-error' : ''}`}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          height: 42,
          padding: '0 12px 0 14px',
          backgroundColor: 'var(--surface-1)',
          borderRadius: 10,
          border: error ? '1px solid var(--critical, #DC2626)' : '1px solid var(--card-border)',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
          transition: 'border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease'
        }}
      >
        <select
          ref={ref}
          id={selectId}
          value={value}
          onChange={onChange}
          required={required}
          className={`form-select-control ${className}`}
          style={{
            width: '100%',
            height: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--ink)',
            appearance: 'none',
            WebkitAppearance: 'none',
            paddingRight: 24,
            cursor: 'pointer'
          }}
          {...props}
        >
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value || opt.id;
            const text = typeof opt === 'string' ? opt : opt.label || opt.name;
            return (
              <option key={val} value={val} style={{ backgroundColor: 'var(--surface-1)', color: 'var(--ink)' }}>
                {text}
              </option>
            );
          })}
        </select>

        <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--ink-3)', display: 'flex', alignItems: 'center' }}>
          <ChevronDown size={15} strokeWidth={2} />
        </div>
      </div>

      {error ? (
        <span className="field-error-text" style={{ fontSize: 11, fontWeight: 600, color: 'var(--critical, #DC2626)', marginTop: 2 }}>
          {error}
        </span>
      ) : helperText ? (
        <span style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }}>
          {helperText}
        </span>
      ) : null}
    </div>
  );
});
