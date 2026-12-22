/**
 * @file src/domain/rules/authorWords.ts
 * @description Capa de Dominio - Regla pura que extrae las palabras significativas de un nombre de autor.
 * Llamado por: `authorMatchKey`, `searchAuthors` y `findSimilarAuthors`.
 * Fin: Que "Dick, Philip", "Philip Dick" y "Philip K. Dick" se reconozcan como el mismo autor sin
 * depender del orden de las palabras, de las iniciales ni de sufijos como "Jr.".
 */

const AUTHOR_SUFFIXES: readonly string[] = ['jr', 'sr', 'ii', 'iii'];

/**
 * Separa un texto en palabras en minúsculas, sin acentos ni puntuación.
 *
 * @param value - Texto original.
 * @returns Las palabras, en el orden en que aparecen.
 */
const splitWords = (value: string): string[] =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter((word) => word !== '');

/**
 * Devuelve las palabras significativas de un autor: descarta sufijos (`jr`, `sr`, `ii`, `iii`) e
 * iniciales de una sola letra. Si no queda ninguna palabra, conserva las originales.
 *
 * @param author - Nombre del autor (o texto que se está escribiendo).
 * @returns Las palabras significativas, en el orden en que aparecen.
 */
export const authorWords = (author: string): string[] => {
  const allWords = splitWords(author);
  const significant = allWords.filter((word) => word.length > 1 && !AUTHOR_SUFFIXES.includes(word));
  return significant.length > 0 ? significant : allWords;
};
