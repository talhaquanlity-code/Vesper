import React, { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  {
    label,
    error,
    helperText,
    icon: Icon,
    iconRight: IconRight,
    type = 'text',
    className = '',
    containerClassName = '',
    required = false,
    id,
    ...props
  },
  ref
) {
  const inputId = id || (label ? `input_${label.toLowerCase().replace(/[^a-z0-9]/g, '_')}` : undefined);

  return (
    <div className={`form-field-group ${containerClassName}`} style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
      {label && (
        <label
          htmlFor={inputId}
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
          padding: '0 14px',
          backgroundColor: 'var(--surface-1)',
          borderRadius: 10,
          border: error ? '1px solid var(--critical, #DC2626)' : '1px solid var(--card-border)',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
          transition: 'border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease'
        }}
      >
        {Icon && (
          <div style={{ marginRight: 10, display: 'flex', alignItems: 'center', color: 'var(--ink-3)', flexShrink: 0 }}>
            <Icon size={16} strokeWidth={1.8} />
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          type={type}
          required={required}
          className={`form-input-control ${className}`}
          style={{
            width: '100%',
            height: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--ink)'
          }}
          {...props}
        />

        {IconRight && (
          <div style={{ marginLeft: 10, display: 'flex', alignItems: 'center', color: 'var(--ink-3)', flexShrink: 0 }}>
            <IconRight size={16} strokeWidth={1.8} />
          </div>
        )}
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
