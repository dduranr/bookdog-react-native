/**
 * @file src/shared/i18n/LocaleContext.tsx
 * @description Capa Transversal - Contexto de internacionalización (Inglés por defecto / Español).
 * Llamado por: `src/app/_layout.tsx` y componentes/pantallas de `src/features/`.
 * Fin: Proveer traducciones y cambio de idioma sin textos fijos ni referencias de infraestructura.
 */

import React, { createContext, useContext, useState } from 'react';

export type Language = 'en' | 'es';

const translations = {
  en: {
    appName: 'BookDog',
    readings: 'Readings',
    stats: 'Statistics',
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
    exportJson: 'Share backup (JSON)',
    shareJson: 'Share backup (JSON)',
    exporting: 'Exporting...',
    exportSuccess: 'Exported successfully',
    exportError: 'Export failed',
    refresh: 'Refresh',
    loading: 'Loading...',
    errorLoading: 'Could not load readings. Check your connection and try again.',
    noReadings: 'No reading records found.',
    title: 'Title',
    titlePlaceholder: 'Enter book title...',
    authorPlaceholder: 'Search or type author...',
    status: 'Status',
    createNewAuthor: 'Create new author',
    similarAuthorsPrompt: 'Did you mean any of these authors?',
    confirmNewAuthor: 'Confirm new author',
    newAuthorConfirmed: 'New author confirmed',
    similarTitlesHeading: 'Previous readings by this author',
    useTitleAction: 'Use title',
    possibleDuplicateWarning: 'Possible duplicate reading for this start date',
    save: 'Save',
    saving: 'Saving...',
    errorSaving: 'Could not save reading',
    createNewReading: 'New reading',
    readingCreated: 'Reading created',
    readingUpdated: 'Reading updated',
    editReading: 'Edit reading',
    readingDeleted: 'Reading deleted',
    deleteReadingTitle: 'Delete reading',
    deleteReadingConfirm: 'This action cannot be undone. Do you want to delete this reading?',
    deleting: 'Deleting...',
    delete: 'Delete',
    cancel: 'Cancel',
    abandonmentWarning: '60+ days open',
    autoAbandonedAlert: '90+ days open',
  },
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
    exportJson: 'Compartir respaldo (JSON)',
    shareJson: 'Compartir respaldo (JSON)',
    exporting: 'Exportando...',
    exportSuccess: 'Exportado con éxito',
    exportError: 'Error al exportar',
    refresh: 'Actualizar',
    loading: 'Cargando...',
    errorLoading: 'No se pudieron cargar las lecturas. Revisa tu conexión e inténtalo de nuevo.',
    noReadings: 'No se encontraron registros de lectura.',
    title: 'Título',
    titlePlaceholder: 'Escribe el título del libro...',
    authorPlaceholder: 'Busca o escribe un autor...',
    status: 'Estado',
    createNewAuthor: 'Crear autor nuevo',
    similarAuthorsPrompt: '¿Quisiste decir alguno de estos autores?',
    confirmNewAuthor: 'Confirmar autor nuevo',
    newAuthorConfirmed: 'Autor nuevo confirmado',
    similarTitlesHeading: 'Lecturas anteriores de este autor',
    useTitleAction: 'Usar título',
    possibleDuplicateWarning: 'Posible duplicado para esta fecha de inicio',
    save: 'Guardar',
    saving: 'Guardando...',
    errorSaving: 'No se pudo guardar la lectura',
    createNewReading: 'Nueva lectura',
    readingCreated: 'Lectura creada',
    readingUpdated: 'Lectura actualizada',
    editReading: 'Editar lectura',
    readingDeleted: 'Lectura eliminada',
    deleteReadingTitle: 'Eliminar lectura',
    deleteReadingConfirm: 'Esta acción no se puede deshacer. ¿Deseas eliminar esta lectura?',
    deleting: 'Eliminando...',
    delete: 'Eliminar',
    cancel: 'Cancelar',
    abandonmentWarning: '60+ días abierta',
    autoAbandonedAlert: '90+ días abierta'
  },
} as const;

export type TranslationKey = keyof typeof translations['en'];

interface LocaleContextType {
  locale: Language;
  setLocale: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LocaleContext = createContext<LocaleContextType>({
  locale: 'en',
  setLocale: () => {},
  t: (key) => translations.en[key] ?? key,
});

/**
 * Proveedor global de idioma con inglés como valor predeterminado.
 *
 * @param props - Elementos hijos envueltos por el proveedor.
 * @returns Contexto de idioma montado.
 */
export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocale] = useState<Language>('en');

  const t = (key: TranslationKey): string => translations[locale][key] ?? translations.en[key] ?? key;

  return <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>;
};

/**
 * Obtiene el contexto de idioma activo.
 *
 * @returns Estado y funciones de traducción.
 */
export const useLocale = (): LocaleContextType => useContext(LocaleContext);
