import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'sm_theme';

function readTheme(): Theme {
  // public/theme-init.js has already put the right class on <html> before the first render.
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/**
 * Light / dark theme. The choice is stored in localStorage; until the user picks one,
 * the theme follows the operating system setting (see public/theme-init.js).
 * Tailwind's `darkMode: 'class'` and the CSS variables in index.css do the actual recolouring.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(readTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B0F19' : '#F4F6FB');
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked: the theme still changes for this visit
    }
  }, []);

  const toggleTheme = useCallback(() => setTheme(readTheme() === 'dark' ? 'light' : 'dark'), [setTheme]);

  return { theme, setTheme, toggleTheme };
}
