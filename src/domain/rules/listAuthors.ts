/**
 * @file src/domain/rules/listAuthors.ts
 * @description Capa de Dominio - Regla pura que deriva la lista de autores a partir de las lecturas.
 * Llamado por: el selector de autores del formulario (`useAuthors`) y la pantalla de autores.
 * Fin: Obtener los autores distintos sin una tabla aparte. La identidad de un autor es su texto exacto.
 */

import { ReadingRecord } from '@/domain/entities/ReadingRecord';

export interface AuthorSummary {
  name: string; // texto exacto del autor
  readings: number; // cantidad de lecturas
}

/**
 * Agrupa las lecturas por el texto exacto de su autor.
 *
 * @param readings - Lecturas ya cargadas.
 * @returns Los autores distintos con su cantidad de lecturas, ordenados por nombre.
 */
export const listAuthors = (readings: ReadingRecord[]): AuthorSummary[] => {
  const counts = new Map<string, number>();
  for (const reading of readings) {
    counts.set(reading.author, (counts.get(reading.author) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, readings: count }))
    .sort((a, b) => a.name.localeCompare(b.name));
};
