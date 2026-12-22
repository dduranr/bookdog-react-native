/**
 * @file src/domain/rules/searchAuthors.ts
 * @description Capa de Dominio - Reglas puras de búsqueda en vivo de autores.
 * Llamado por: el selector de autores del formulario (`useAuthors`) y `filterReadings`.
 * Fin: Filtrar mientras el usuario escribe, sin importar el orden de las palabras, los acentos,
 * la puntuación ni las iniciales.
 */

import { authorWords } from './authorWords';

/**
 * Indica si un autor coincide con lo que se está escribiendo: cada palabra escrita debe ser prefijo
 * de alguna palabra del autor. Una consulta sin palabras coincide con todos.
 *
 * @param query - Texto escrito por el usuario.
 * @param author - Nombre del autor.
 * @returns `true` si el autor coincide con la consulta.
 */
export const matchesAuthorQuery = (query: string, author: string): boolean => {
  const queryWords = authorWords(query);
  if (queryWords.length === 0) return true;
  const words = authorWords(author);
  return queryWords.every((queryWord) => words.some((word) => word.startsWith(queryWord)));
};

/**
 * Filtra una lista de autores con lo que se está escribiendo.
 *
 * @param query - Texto escrito por el usuario.
 * @param authors - Autores existentes (texto exacto).
 * @returns Los autores que coinciden, en su orden original.
 */
export const searchAuthors = (query: string, authors: string[]): string[] =>
  authors.filter((author) => matchesAuthorQuery(query, author));
