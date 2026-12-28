/**
 * @file src/features/readings/hooks/useSimilarReadings.ts
 * @description Capa de Presentación (`features/readings`) - Hook de sugerencias de título.
 * Llamado por: `useReadingForm`.
 * Fin: Buscar lecturas similares en memoria con debounce (~250 ms) y detectar posibles duplicados.
 */

import { useEffect, useMemo, useState } from 'react';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { findSimilarReadings } from '@/domain/rules/findSimilarReadings';

const DEBOUNCE_MS = 250;

export interface UseSimilarReadingsResult {
  suggestions: ReadingRecord[];
  duplicateWarning: ReadingRecord | null;
}

/**
 * Deriva sugerencias de títulos previos del mismo autor con debounce en memoria.
 *
 * @param readings - Lecturas ya cargadas.
 * @param author - Nombre exacto del autor seleccionado.
 * @param titleQuery - Título escrito por el usuario.
 * @param startedOn - Fecha de inicio (`YYYY-MM-DD`) para detectar posible duplicado.
 * @returns Sugerencias y posible registro duplicado.
 */
export const useSimilarReadings = (
  readings: ReadingRecord[],
  author: string,
  titleQuery: string,
  startedOn: string,
): UseSimilarReadingsResult => {
  const [debouncedTitle, setDebouncedTitle] = useState<string>(titleQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTitle(titleQuery);
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [titleQuery]);

  const suggestions = useMemo(() => {
    const trimmedAuthor = author.trim();
    const trimmedTitle = debouncedTitle.trim();
    if (!trimmedAuthor || !trimmedTitle) return [];
    return findSimilarReadings(readings, trimmedAuthor, trimmedTitle);
  }, [readings, author, debouncedTitle]);

  const duplicateWarning = useMemo(() => {
    const normalizedAuthor = author.trim().toLowerCase();
    const normalizedTitle = debouncedTitle.trim().toLowerCase();
    if (!normalizedAuthor || !normalizedTitle || !startedOn.trim()) return null;

    return (
      readings.find(
        (item) =>
          item.author.trim().toLowerCase() === normalizedAuthor &&
          item.title.trim().toLowerCase() === normalizedTitle &&
          item.startedOn === startedOn.trim(),
      ) ?? null
    );
  }, [readings, author, debouncedTitle, startedOn]);

  return {
    suggestions,
    duplicateWarning,
  };
};
