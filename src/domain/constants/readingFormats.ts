/**
 * @file src/domain/constants/readingFormats.ts
 * @description Capa de Dominio - Catálogo único de formatos de lectura.
 */

export const READING_FORMATS = [1, 2] as const;

export type ReadingFormat = (typeof READING_FORMATS)[number];

export const READING_FORMAT_LABELS: Record<ReadingFormat, { en: string; es: string }> = {
  1: { en: 'Physical', es: 'Físico' },
  2: { en: 'Digital', es: 'Digital' },
};