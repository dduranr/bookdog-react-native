/**
 * @file src/presentation/theme/ThemeContext.tsx
 * @description Capa de Presentación - Contexto de temas (Claro / Oscuro) para la app BookDog.
 * Llamado por: Expo Router Layout y componentes visuales.
 * Fin: Proveer el estado y alternancia de temas claros y oscuros en toda la aplicación.
 */

import React, { createContext, useContext, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark';

interface ThemeColors {
  background: string;
  cardBackground: string;
  text: string;
  subText: string;
  primary: string;
  border: string;
  tint: string;
}

const lightColors: ThemeColors = {
  background: '#F9FAFB',
  cardBackground: '#FFFFFF',
  text: '#1F2937',
  subText: '#6B7280',
  primary: '#2563EB',
  border: '#E5E7EB',
  tint: '#2563EB',
};

const darkColors: ThemeColors = {
  background: '#111827',
  cardBackground: '#1F2937',
  text: '#F9FAFB',
  subText: '#9CA3AF',
  primary: '#3B82F6',
  border: '#374151',
  tint: '#3B82F6',
};

interface ThemeContextType {
  themeMode: ThemeMode;
  colors: ThemeColors;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'light',
  colors: lightColors,
  toggleTheme: () => {},
  setThemeMode: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const deviceColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(deviceColorScheme === 'dark' ? 'dark' : 'light');

  const toggleTheme = () => {
    setThemeModeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
  };

  const colors = themeMode === 'light' ? lightColors : darkColors;

  return (
    <ThemeContext.Provider value={{ themeMode, colors, toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
