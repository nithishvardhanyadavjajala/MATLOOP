import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

const VALID_MODES = ['light', 'dark', 'system'];

function resolveIsDark(mode) {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const stored = localStorage.getItem('matloop_theme');
      return VALID_MODES.includes(stored) ? stored : 'system';
    } catch {
      return 'system';
    }
  });

  const [resolvedTheme, setResolvedTheme] = useState(() => (resolveIsDark(theme) ? 'dark' : 'light'));

  useEffect(() => {
    const apply = () => {
      const dark = resolveIsDark(theme);
      setResolvedTheme(dark ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.dataset.themeMode = theme;
    };

    apply();

    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq || theme !== 'system') return undefined;
    const onChange = () => apply();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = (next) => {
    if (!VALID_MODES.includes(next)) return;
    setThemeState(next);
    try {
      localStorage.setItem('matloop_theme', next);
    } catch {
      // Ignore storage error in restricted environments
    }
  };

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, isDark: resolvedTheme === 'dark', setTheme, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
