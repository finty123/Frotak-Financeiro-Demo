import { useEffect, useState, type ReactNode } from 'react';
import { ThemeContext } from './ThemeContext';
import { applyTheme, parseTheme, readTheme, resolveTheme, THEME_STORAGE_KEY, type ThemePreference } from '@/lib/theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setValue] = useState(readTheme);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const resolved = resolveTheme(preference, systemDark);

  useEffect(() => { applyTheme(resolved); }, [resolved]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(media.matches);
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) setValue(parseTheme(event.newValue));
    };
    media.addEventListener('change', onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  function setPreference(value: ThemePreference) {
    setValue(value);
    applyTheme(resolveTheme(value, systemDark));
    try { localStorage.setItem(THEME_STORAGE_KEY, value); } catch { /* Session theme still works without storage access. */ }
  }

  return <ThemeContext.Provider value={{ preference, resolved, setPreference }}>{children}</ThemeContext.Provider>;
}
