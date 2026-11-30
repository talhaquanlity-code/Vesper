import React from 'react';
import { useCurrency } from '../store/currencyContext.jsx';
import { MetricNumber } from './MetricNumber.jsx';

/**
 * AnimatedCurrency:
 * Automatically converts USD value to selected workspace currency
 * and animates figure changes smoothly with tabular numerals.
 */
export function AnimatedCurrency({
  value = 0,
  compact = false,
  sign = false,
  className = '',
  style = {}
}) {
  const { convert, symbol } = useCurrency();
  const convertedValue = convert(value);

  return (
    <span className={`inline-flex items-baseline ${className}`} style={style}>
      <span className="currency-symbol mr-0.5" style={{ opacity: 0.9 }}>
        {sign && convertedValue > 0 ? `+${symbol}` : symbol}
      </span>
      <MetricNumber
        value={convertedValue}
        formatter={(v) => {
          const abs = Math.abs(v);
          if (compact) {
            if (abs >= 1_000_000_000) return `${(abs / 1_000_000_000).toFixed(1)}B`;
            if (abs >= 1_000_000) return `${(abs / 1_000_000).toFixed(1)}M`;
            if (abs >= 1_000) return `${(abs / 1_000).toFixed(0)}k`;
            return Math.round(abs).toString();
          }
          return Math.round(abs).toLocaleString();
        }}
        className="tabular"
      />
    </span>
  );
}
