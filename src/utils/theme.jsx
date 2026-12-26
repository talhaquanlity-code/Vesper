import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { StatusBar, Style } from '@capacitor/status-bar';

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {}
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('vesper-theme');
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch {}
    // Default: Light-first Quiet Precision
    return 'light';
  });

  const syncNativeStatusBar = useCallback(async (currentTheme) => {
    try {
      if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) {
        await StatusBar.setStyle({
          style: currentTheme === 'dark' ? Style.Dark : Style.Light
        });
        await StatusBar.setBackgroundColor({
          color: currentTheme === 'dark' ? '#0B0C0E' : '#F4F6F9'
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('vesper-theme', theme);
    } catch {}
    syncNativeStatusBar(theme);
  }, [theme, syncNativeStatusBar]);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';

    // View Transitions API smooth circular/fade reveal if available
    if (typeof document !== 'undefined' && document.startViewTransition) {
      document.startViewTransition(() => {
        setThemeState(next);
      });
    } else {
      setThemeState(next);
    }
  }, [theme]);

  const setTheme = useCallback((t) => {
    if (t === 'light' || t === 'dark') {
      if (typeof document !== 'undefined' && document.startViewTransition) {
        document.startViewTransition(() => {
          setThemeState(t);
        });
      } else {
        setThemeState(t);
      }
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
