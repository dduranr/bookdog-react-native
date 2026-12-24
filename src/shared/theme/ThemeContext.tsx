/**
 * @file src/shared/theme/ThemeContext.tsx
 * @description Capa Transversal - Contexto de temas (Claro / Oscuro) con tokens de estado.
 * Llamado por: `src/app/_layout.tsx` y componentes/pantallas de `src/features/`.
 * Fin: Proveer paleta de colores y estados sin valores fijos en los componentes.
 */

import React, { createContext, useContext, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface StatusColors {
  background: string;
  text: string;
}

export interface ThemeColors {
  background: string;
  cardBackground: string;
  text: string;
  subText: string;
  primary: string;
  onPrimary: string;
  border: string;
  tint: string;
  status: {
    completed: StatusColors;
    in_progress: StatusColors;
    abandoned: StatusColors;
    paused: StatusColors;
  };
}

const lightColors: ThemeColors = {
  background: '#F9FAFB',
  cardBackground: '#FFFFFF',
  text: '#1F2937',
  subText: '#6B7280',
  primary: '#2563EB',
  onPrimary: '#FFFFFF',
  border: '#E5E7EB',
  tint: '#2563EB',
  status: {
    completed: { background: '#DEF7EC', text: '#03543F' },
    in_progress: { background: '#E1EFFE', text: '#1E429F' },
    abandoned: { background: '#FDE8E8', text: '#9B1C1C' },
    paused: { background: '#FEF08A', text: '#713F12' },
  },
};

const darkColors: ThemeColors = {
  background: '#111827',
  cardBackground: '#1F2937',
  text: '#F9FAFB',
  subText: '#9CA3AF',
  primary: '#3B82F6',
  onPrimary: '#FFFFFF',
  border: '#374151',
  tint: '#3B82F6',
  status: {
    completed: { background: '#064E3B', text: '#A7F3D0' },
    in_progress: { background: '#1E3A8A', text: '#BFDBFE' },
    abandoned: { background: '#7F1D1D', text: '#FECACA' },
    paused: { background: '#78350F', text: '#FDE68A' },
  },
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

/**
 * Proveedor global de tema claro/oscuro.
 *
 * @param props - Elementos hijos envueltos por el proveedor.
 * @returns Contexto de tema montado.
 */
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

/**
 * Obtiene el tema activo de la aplicación.
 *
 * @returns Modo, colores y controles de cambio de tema.
 */
export const useTheme = (): ThemeContextType => useContext(ThemeContext);
