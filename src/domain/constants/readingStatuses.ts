/**
 * @file src/domain/constants/readingStatuses.ts
 * @description Capa de Dominio - Catálogo único de estados de lectura.
 */

export const READING_STATUSES = [
  'in_progress',
  'completed',
  'paused',
  'abandoned',
] as const;

export type ReadingStatus = (typeof READING_STATUSES)[number];

export const READING_STATUS_LABELS: Record<ReadingStatus, { en: string; es: string }> = {
  in_progress: { en: 'In Progress', es: 'Leyendo' },
  completed: { en: 'Completed', es: 'Completado' },
  paused: { en: 'Paused', es: 'Pausado' },
  abandoned: { en: 'Abandoned', es: 'Abandonado' },
};