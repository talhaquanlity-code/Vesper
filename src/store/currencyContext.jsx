import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from './authContext.jsx';

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 1.0, flag: '🇺🇸', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 1.0, flag: '🇪🇺', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', rate: 1.0, flag: '🇬🇧', locale: 'en-GB' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rate: 1.0, flag: '🇨🇦', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rate: 1.0, flag: '🇦🇺', locale: 'en-AU' },
  { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee', rate: 1.0, flag: '🇵🇰', locale: 'en-PK' },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', rate: 1.0, flag: '🇦🇪', locale: 'en-AE' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rate: 1.0, flag: '🇮🇳', locale: 'en-IN' },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', rate: 1.0, flag: '🇸🇦', locale: 'en-SA' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rate: 1.0, flag: '🇯🇵', locale: 'ja-JP' }
];

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const { currentOrg } = useAuth();
  const [currencyCode, setCurrencyCode] = useState('USD');

  useEffect(() => {
    const wsCurrency = currentOrg?.currency;
    if (wsCurrency && CURRENCIES.some(c => c.code === wsCurrency)) {
      setCurrencyCode(wsCurrency);
    } else if (wsCurrency) {
      setCurrencyCode(wsCurrency);
    } else {
      setCurrencyCode('USD');
    }
  }, [currentOrg?.currency]);

  const currencyInfo = useMemo(() => {
    return (
      CURRENCIES.find(c => c.code === currencyCode) || {
        code: currencyCode || 'USD',
        symbol: `${currencyCode || 'USD'} `,
        name: currencyCode || 'USD',
        rate: 1.0,
        flag: '🌐',
        locale: 'en-US'
      }
    );
  }, [currencyCode]);

  const setCurrency = useCallback((code) => {
    if (!code) return;
    setCurrencyCode(code);
  }, []);

  const convert = useCallback((amount) => {
    if (amount === null || amount === undefined || isNaN(amount)) return 0;
    return Number(amount);
  }, []);

  const format = useCallback((amount, options = {}) => {
    const num = Number(amount);
    if (amount === null || amount === undefined || isNaN(num)) {
      return new Intl.NumberFormat(currencyInfo.locale, {
        style: 'currency',
        currency: currencyInfo.code,
        maximumFractionDigits: 0
      }).format(0);
    }

    const { compact = false, showDecimals = false, sign = false } = options;
    const absVal = Math.abs(num);
    let signPrefix = '';
    if (sign && num > 0) signPrefix = '+';
    if (num < 0) signPrefix = '-';

    if (compact) {
      const compactFormatted = new Intl.NumberFormat(currencyInfo.locale, {
        style: 'currency',
        currency: currencyInfo.code,
        notation: 'compact',
        maximumFractionDigits: 1
      }).format(absVal);
      return `${signPrefix}${compactFormatted}`;
    }

    const formatted = new Intl.NumberFormat(currencyInfo.locale, {
      style: 'currency',
      currency: currencyInfo.code,
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0
    }).format(absVal);

    return `${signPrefix}${formatted}`;
  }, [currencyInfo]);

  const value = useMemo(() => ({
    currency: currencyCode,
    setCurrency,
    currencyInfo,
    symbol: currencyInfo.symbol,
    rate: 1.0,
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
