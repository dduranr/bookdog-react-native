/**
 * @file src/presentation/i18n/LocaleContext.tsx
 * @description Capa de Presentación - Contexto de internacionalización (Español / Inglés).
 * Llamado por: Expo Router Layout y componentes visuales.
 * Fin: Proveer traducciones y cambio de idioma en toda la aplicación BookDog.
 */

import React, { createContext, useContext, useState } from 'react';

export type Language = 'es' | 'en';

const translations = {
  es: {
    appName: 'BookDog',
    readings: 'Lecturas',
    stats: 'Métricas',
    settings: 'Configuración',
    searchPlaceholder: 'Buscar por título o autor...',
    all: 'Todas',
    inProgress: 'Leyendo',
    completed: 'Completado',
    abandoned: 'Abandonado',
    paused: 'Pausado',
    author: 'Autor',
    started: 'Comenzado',
    finished: 'Terminado',
    format: 'Formato',
    physical: 'Físico',
    digital: 'Digital',
    language: 'Idioma',
    spanish: 'Español',
    english: 'Inglés',
    theme: 'Tema',
    lightTheme: 'Claro',
    darkTheme: 'Oscuro',
    exportJson: 'Exportar BD a Descargas (JSON)',
    shareJson: 'Compartir BD (JSON)',
    exporting: 'Exportando...',
    exportSuccess: 'Exportado con éxito',
    exportError: 'Error al exportar',
    refresh: 'Actualizar',
    loading: 'Cargando...',
    errorLoading: 'No se pudo conectar con la API FastAPI (PostgreSQL). Asegúrate de que el servidor esté encendido.',
    noReadings: 'No se encontraron registros de lectura.',
  },
  en: {
    appName: 'BookDog',
    readings: 'Readings',
    stats: 'Metrics',
    settings: 'Settings',
    searchPlaceholder: 'Search by title or author...',
    all: 'All',
    inProgress: 'In Progress',
    completed: 'Completed',
    abandoned: 'Abandoned',
    paused: 'Paused',
    author: 'Author',
    started: 'Started',
    finished: 'Finished',
    format: 'Format',
    physical: 'Physical',
    digital: 'Digital',
    language: 'Language',
    spanish: 'Spanish',
    english: 'English',
    theme: 'Theme',
    lightTheme: 'Light',
    darkTheme: 'Dark',
    exportJson: 'Export DB to Downloads (JSON)',
    shareJson: 'Share BD (JSON)',
    exporting: 'Exporting...',
    exportSuccess: 'Successfully exported',
    exportError: 'Export failed',
    refresh: 'Refresh',
    loading: 'Loading...',
    errorLoading: 'Could not connect to FastAPI API (PostgreSQL). Make sure the server is running.',
    noReadings: 'No reading records found.',
  },
};

interface LocaleContextType {
  locale: Language;
  setLocale: (lang: Language) => void;
  t: (key: keyof typeof translations['es']) => string;
}

const LocaleContext = createContext<LocaleContextType>({
  locale: 'es',
  setLocale: () => {},
  t: (key) => translations['es'][key] || key,
});

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocale] = useState<Language>('es');

  const t = (key: keyof typeof translations['es']): string => {
    return translations[locale][key] || translations['es'][key] || key;
  };

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
};

export const useLocale = () => useContext(LocaleContext);
