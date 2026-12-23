import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, resolveTheme, type Colors, type ThemeName, type ThemePreference } from '@budmat/theme';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

const STORAGE_KEY = 'bm-theme';

type ThemeContextValue = {
  /** Wybór użytkownika: jasny, ciemny albo systemowy. */
  preference: ThemePreference;
  /** Motyw, który faktycznie widać. */
  name: ThemeName;
  c: Colors;
  setPreference: (p: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPref] = useState<ThemePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark' || v === 'system') setPref(v);
      })
      .catch(() => {});
  }, []);

  // Natywne elementy (klawiatura, alerty, pasek zakładek) też dostają wybrany motyw.
  useEffect(() => {
    // Na webie (react-native-web) tej funkcji nie ma; tam motyw wynika z naszego kontekstu.
    if (Platform.OS !== 'web' && typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
    }
  }, [preference]);

  const setPreference = useCallback((p: ThemePreference) => {
    setPref(p);
    AsyncStorage.setItem(STORAGE_KEY, p).catch(() => {});
  }, []);

  const name = resolveTheme(preference, system ?? null);
  const value = useMemo(() => ({ preference, name, c: colors[name], setPreference }), [preference, name, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme musi być użyty wewnątrz ThemeProvider');
  return ctx;
}
