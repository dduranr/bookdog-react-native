/**
 * @file src/domain/constants/readingLanguages.ts
 * @description Capa de Dominio - Catálogo único de idiomas permitidos para lecturas.
 * Llamado por: `ReadingRecord`, `readingMapper`, `ComputeReadingMetricsUseCase`, `ReadingFormScreen` y `StatsScreen`.
 * Fin: Centralizar los códigos ISO 639-1 de idiomas de lectura para evitar listas duplicadas entre capas.
 */

export const READING_LANGUAGES = [
  'en',
  'zh',
  'hi',
  'es',
  'ar',
  'fr',
  'bn',
  'pt',
  'id',
  'ur',
  'de',
  'ru',
  'ja',
  'it',
] as const;

// Indexa la tupla READING_LANGUAGES con "number" para extraer la unión de todos los tipos de sus elementos ("en" | "zh" | "hi"...)
export type ReadingLanguage = (typeof READING_LANGUAGES)[number];

export const READING_LANGUAGE_LABELS: Record<ReadingLanguage, { en: string; es: string }> = {
  en: { en: 'English', es: 'Inglés' },
  zh: { en: 'Mandarin Chinese', es: 'Chino mandarín' },
  hi: { en: 'Hindi', es: 'Hindi' },
  es: { en: 'Spanish', es: 'Español' },
  ar: { en: 'Arabic', es: 'Árabe' },
  fr: { en: 'French', es: 'Francés' },
  bn: { en: 'Bengali', es: 'Bengalí' },
  pt: { en: 'Portuguese', es: 'Portugués' },
  id: { en: 'Indonesian', es: 'Indonesio' },
  ur: { en: 'Urdu', es: 'Urdu' },
  de: { en: 'German', es: 'Alemán' },
  ru: { en: 'Russian', es: 'Ruso' },
  ja: { en: 'Japanese', es: 'Japonés' },
  it: { en: 'Italian', es: 'Italiano' },
};
