import { useCallback, useEffect, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_STORAGE_KEY = 'beary_theme';
const DARK_MQ = '(prefers-color-scheme: dark)';
const THEME_CYCLE: ThemePreference[] = ['system', 'light', 'dark'];

function getInitialTheme(): ThemePreference {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted modes
  }
  return 'system';
}

function resolveIsDark(preference: ThemePreference): boolean {
  if (preference === 'dark') return true;
  if (preference === 'light') return false;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(DARK_MQ).matches;
}

function applyThemeToDocument(isDark: boolean): void {
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isDark ? '#09090B' : '#FAFAFA');
  }
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(() =>
    getInitialTheme(),
  );
  const [isDark, setIsDark] = useState<boolean>(() =>
    resolveIsDark(getInitialTheme()),
  );

  useEffect(() => {
    const apply = () => {
      const nextIsDark = resolveIsDark(preference);
      setIsDark(nextIsDark);
      applyThemeToDocument(nextIsDark);
    };

    apply();

    if (preference !== 'system' || !window.matchMedia) return;

    const mediaQuery = window.matchMedia(DARK_MQ);
    const handleChange = () => apply();
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [preference]);

  const cycleTheme = useCallback(() => {
    setPreference((current) => {
      const nextIndex = (THEME_CYCLE.indexOf(current) + 1) % THEME_CYCLE.length;
      const next = THEME_CYCLE[nextIndex];
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return { preference, isDark, cycleTheme };
}
