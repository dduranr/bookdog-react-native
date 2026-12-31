/**
 * @file src/domain/rules/filterReadings.ts
 * @description Capa de Dominio - Regla pura que filtra la lista de lecturas por estado y búsqueda.
 * Llamado por: `useReadings` (dentro de `useMemo`).
 * Fin: Que buscar o filtrar no genere peticiones: se aplica en memoria sobre la lista ya cargada.
 */

import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { getEffectiveStatus } from './getEffectiveStatus';
import { normalizeText } from './normalizeText';
import { matchesAuthorQuery } from './searchAuthors';

export interface ReadingFilters {
  status: ReadingStatus | 'all';
  query: string;
}

/**
 * Filtra las lecturas. El estado se compara con el estado efectivo (una lectura abierta de más de
 * 90 días aparece como abandonada). La búsqueda encuentra el texto dentro del título (sin acentos,
 * mayúsculas ni puntuación) o las palabras escritas como prefijos de las del autor, en cualquier orden.
 *
 * @param readings - Lecturas ya cargadas.
 * @param filters - Estado y texto de búsqueda.
 * @param today - Fecha de hoy `YYYY-MM-DD` (fecha local del dispositivo).
 * @returns Las lecturas que cumplen ambos filtros, en su orden original.
 */
export const filterReadings = (
  readings: ReadingRecord[],
  filters: ReadingFilters,
  today: string,
): ReadingRecord[] => {
  const titleQuery = normalizeText(filters.query);

  return readings.filter((reading) => {
    if (filters.status !== 'all' && getEffectiveStatus(reading, today) !== filters.status) return false;
    if (titleQuery === '') return true;
    return normalizeText(reading.title).includes(titleQuery) || matchesAuthorQuery(filters.query, reading.author);
  });
};
