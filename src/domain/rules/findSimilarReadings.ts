/**
 * @file src/domain/rules/findSimilarReadings.ts
 * @description Capa de Dominio - Regla pura que busca lecturas ya registradas de un autor con un título parecido.
 * Llamado por: las sugerencias de título del formulario (`useSimilarReadings`).
 * Fin: Reutilizar el título canónico y registrar relecturas ("Usar este título / Registrar nueva
 * lectura de este libro") sin crear variantes inconsistentes.
 */

import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { normalizeText } from './normalizeText';

/**
 * Devuelve las lecturas del autor (texto exacto) cuyo título contiene lo que se está escribiendo,
 * comparado sin acentos, mayúsculas, puntuación ni espacios. Una consulta vacía no sugiere nada.
 *
 * @param readings - Lecturas ya cargadas.
 * @param author - Autor elegido (texto exacto).
 * @param titleQuery - Título que se está escribiendo.
 * @returns Las lecturas coincidentes: primero las de título idéntico, luego por título y por inicio más reciente.
 */
export const findSimilarReadings = (
  readings: ReadingRecord[],
  author: string,
  titleQuery: string,
): ReadingRecord[] => {
  const query = normalizeText(titleQuery);
  if (query === '') return [];

  const rank = (reading: ReadingRecord): number => (normalizeText(reading.title) === query ? 0 : 1);

  return readings
    .filter((reading) => reading.author === author && normalizeText(reading.title).includes(query))
    .sort(
      (a, b) =>
        rank(a) - rank(b) || a.title.localeCompare(b.title) || b.startedOn.localeCompare(a.startedOn),
    );
};
