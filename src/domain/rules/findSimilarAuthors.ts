/**
 * @file src/domain/rules/findSimilarAuthors.ts
 * @description Capa de Dominio - Regla pura que busca autores parecidos a uno que se va a crear.
 * Llamado por: el selector de autores del formulario (`useAuthors`), antes de crear un autor nuevo.
 * Fin: Avisar de posibles duplicados ("¿Quisiste decir ...?"). Nunca decide: el usuario elige.
 */

import { authorMatchKey } from './authorMatchKey';
import { authorWords } from './authorWords';

const MIN_SHARED_WORD_LENGTH = 3;

/**
 * Devuelve los autores existentes cuya clave coincide con la del texto, o que comparten con él al
 * menos una palabra de tres o más letras (por ejemplo, el apellido). Las coincidencias exactas van primero.
 *
 * @param query - Nombre del autor que se quiere crear.
 * @param authors - Autores existentes (texto exacto).
 * @returns Los autores parecidos, sin repetidos.
 */
export const findSimilarAuthors = (query: string, authors: string[]): string[] => {
  const queryKey = authorMatchKey(query);
  if (queryKey === '') return [];

  const queryWords = authorWords(query).filter((word) => word.length >= MIN_SHARED_WORD_LENGTH);
  const exactMatches: string[] = [];
  const sharedWordMatches: string[] = [];

  for (const author of new Set(authors)) {
    if (authorMatchKey(author) === queryKey) {
      exactMatches.push(author);
    } else if (queryWords.some((word) => authorWords(author).includes(word))) {
      sharedWordMatches.push(author);
    }
  }

  return [...exactMatches, ...sharedWordMatches];
};
