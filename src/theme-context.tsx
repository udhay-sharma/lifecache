import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { buildTheme, type AppTheme, type ColorScheme } from '@/theme';

export type ThemeMode = 'system' | ColorScheme;
type ThemeContextValue = AppTheme & {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('system');
  const systemScheme = useColorScheme();
  const scheme = mode === 'system' ? systemScheme ?? 'light' : mode;
  const theme = useMemo(() => buildTheme(scheme), [scheme]);
  const value = useMemo(() => ({
    ...theme, mode, setMode, isDark: scheme === 'dark',
  }), [theme, mode, scheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('ThemeProvider is missing.');
  return theme;
}
