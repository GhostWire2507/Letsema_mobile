import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { getThemeColors } from '../constants/theme';

const THEME_KEY = 'letsema.mobile.theme.v1';
const ThemeContext = createContext(undefined);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState('system');

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((saved) => {
        if (['light', 'dark', 'system'].includes(saved)) setPreference(saved);
      })
      .catch((error) => console.warn('Could not load theme preference:', error));
  }, []);

  const setTheme = useCallback(async (nextTheme) => {
    const next = ['light', 'dark', 'system'].includes(nextTheme) ? nextTheme : 'system';
    setPreference(next);
    await AsyncStorage.setItem(THEME_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = preference === 'dark' ? 'light' : 'dark';
    setTheme(next).catch((error) => console.warn('Could not save theme preference:', error));
  }, [preference, setTheme]);

  const theme = useMemo(() => {
    if (preference !== 'system') return preference;
    return systemScheme === 'dark' ? 'dark' : 'light';
  }, [preference, systemScheme]);

  const palette = useMemo(() => getThemeColors(theme), [theme]);
  const value = useMemo(() => ({ theme, preference, colors: palette, setTheme, toggleTheme }), [palette, preference, setTheme, theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

export function useThemeColors() {
  return useTheme().colors;
}
