import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Types ─────────────────────────────────────────────────────────────────

export type ThemeMode = 'dark' | 'light' | 'system';
export type Units = 'metric' | 'imperial';

interface ThemeContextType {
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  units: Units;
  setUnits: (u: Units) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

// ── Provider ──────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');
  const [units, setUnitsState] = useState<Units>('metric');

  useEffect(() => {
    (async () => {
      try {
        const [t, u] = await Promise.all([
          AsyncStorage.getItem('theme-mode'),
          AsyncStorage.getItem('units'),
        ]);
        if (t === 'dark' || t === 'light' || t === 'system') {
          setThemeModeState(t as ThemeMode);
        }
        if (u === 'metric' || u === 'imperial') {
          setUnitsState(u as Units);
        }
      } catch (_) { /* ignore */ }
    })();
  }, []);

  function setThemeMode(mode: ThemeMode) {
    setThemeModeState(mode);
    AsyncStorage.setItem('theme-mode', mode).catch(() => {});
  }

  function setUnits(u: Units) {
    setUnitsState(u);
    AsyncStorage.setItem('units', u).catch(() => {});
  }

  const isDark: boolean =
    themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';

  return (
    <ThemeContext.Provider value={{ themeMode, isDark, setThemeMode, units, setUnits }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
