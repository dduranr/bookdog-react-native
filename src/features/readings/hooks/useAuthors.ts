/**
 * @file src/features/readings/hooks/useAuthors.ts
 * @description Capa de Presentación (`features/readings`) - Hook derivado para autores.
 * Llamado por: `useReadingForm` y `AuthorPicker`.
 * Fin: Listar autores existentes, filtrar en memoria y detectar autores similares.
 */

import { useMemo } from 'react';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { listAuthors, AuthorSummary } from '@/domain/rules/listAuthors';
import { searchAuthors } from '@/domain/rules/searchAuthors';
import { findSimilarAuthors } from '@/domain/rules/findSimilarAuthors';

export interface UseAuthorsResult {
  authors: AuthorSummary[];
  filteredAuthorNames: string[];
  similarAuthors: string[];
}

/**
 * Calcula en memoria el catálogo de autores, coincidencias de búsqueda y sugerencias similares.
 *
 * @param readings - Lecturas ya cargadas en memoria.
 * @param query - Texto actual del selector o creador de autor.
 * @returns Listas derivadas sin realizar peticiones de red.
 */
export const useAuthors = (readings: ReadingRecord[], query: string): UseAuthorsResult => {
  const authors = useMemo(() => listAuthors(readings), [readings]);

  const allAuthorNames = useMemo(() => authors.map((item) => item.name), [authors]);

  const filteredAuthorNames = useMemo(
    () => searchAuthors(query, allAuthorNames),
    [query, allAuthorNames],
  );

  const similarAuthors = useMemo(
    () => findSimilarAuthors(query, allAuthorNames),
    [query, allAuthorNames],
  );

  return {
    authors,
    filteredAuthorNames,
    similarAuthors,
  };
};
