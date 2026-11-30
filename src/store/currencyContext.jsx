import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1.0, flag: '🇺🇸', locale: 'en-US' },
  { code: 'PKR', symbol: '₨ ', name: 'Pakistani Rupee', rate: 278.50, flag: '🇵🇰', locale: 'en-PK' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 86.50, flag: '🇮🇳', locale: 'en-IN' },
  { code: 'DOP', symbol: 'RD$ ', name: 'Dominican Peso (RD$)', rate: 60.20, flag: '🇩🇴', locale: 'es-DO' },
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 0.92, flag: '🇪🇺', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', rate: 0.79, flag: '🇬🇧', locale: 'en-GB' },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', rate: 3.67, flag: '🇦🇪', locale: 'ar-AE' },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', rate: 3.75, flag: '🇸🇦', locale: 'ar-SA' },
  { code: 'CAD', symbol: 'CA$ ', name: 'Canadian Dollar', rate: 1.38, flag: '🇨🇦', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$ ', name: 'Australian Dollar', rate: 1.52, flag: '🇦🇺', locale: 'en-AU' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rate: 154.00, flag: '🇯🇵', locale: 'ja-JP' },
  { code: 'BRL', symbol: 'R$ ', name: 'Brazilian Real', rate: 5.75, flag: '🇧🇷', locale: 'pt-BR' },
  { code: 'CNY', symbol: 'CN¥ ', name: 'Chinese Yuan', rate: 7.24, flag: '🇨🇳', locale: 'zh-CN' }
];

const CURRENCY_STORAGE_KEY = 'rr_active_currency';

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const [currencyCode, setCurrencyCode] = useState(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && CURRENCIES.some(c => c.code === saved)) {
        return saved;
      }
    } catch {}
    return 'USD';
  });

  const currencyInfo = useMemo(() => {
    return CURRENCIES.find(c => c.code === currencyCode) || CURRENCIES[0];
  }, [currencyCode]);

  const setCurrency = useCallback((code) => {
    if (!CURRENCIES.some(c => c.code === code)) return;
    setCurrencyCode(code);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    } catch {}
  }, []);

  // Convert USD value to selected currency
  const convert = useCallback((amountInUSD) => {
    if (amountInUSD === null || amountInUSD === undefined || isNaN(amountInUSD)) return 0;
    return Number(amountInUSD) * currencyInfo.rate;
  }, [currencyInfo.rate]);

  // Format currency with symbol and localized thousand separators
  const format = useCallback((amountInUSD, options = {}) => {
    if (amountInUSD === null || amountInUSD === undefined || isNaN(amountInUSD)) {
      return `${currencyInfo.symbol}0`;
    }

    const { compact = false, showDecimals = false, sign = false } = options;
    const converted = Number(amountInUSD) * currencyInfo.rate;
    const absVal = Math.abs(converted);

    let prefix = currencyInfo.symbol;
    let signPrefix = '';
    if (sign && converted > 0) signPrefix = '+';
    if (converted < 0) signPrefix = '-';

    if (compact) {
      if (absVal >= 1_000_000_000) {
        return `${signPrefix}${prefix}${(absVal / 1_000_000_000).toFixed(1)}B`;
      }
      if (absVal >= 1_000_000) {
        return `${signPrefix}${prefix}${(absVal / 1_000_000).toFixed(1)}M`;
      }
      if (absVal >= 1_000) {
        return `${signPrefix}${prefix}${(absVal / 1_000).toFixed(0)}k`;
      }
      return `${signPrefix}${prefix}${Math.round(absVal)}`;
    }

    const rounded = showDecimals ? absVal.toFixed(2) : Math.round(absVal).toLocaleString();
    return `${signPrefix}${prefix}${rounded}`;
  }, [currencyInfo]);

  const value = useMemo(() => ({
    currency: currencyCode,
    setCurrency,
    currencyInfo,
    symbol: currencyInfo.symbol,
    rate: currencyInfo.rate,
    availableCurrencies: CURRENCIES,
    convert,
    format
  }), [currencyCode, currencyInfo, setCurrency, convert, format]);

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
