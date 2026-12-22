/**
 * @file src/domain/rules/authorMatchKey.ts
 * @description Capa de Dominio - Regla pura que genera la clave de coincidencia de un autor.
 * Llamado por: `findSimilarAuthors`.
 * Fin: Detectar variantes de un mismo autor. Solo sirve para COINCIDIR: la identidad de un autor
 * es su texto exacto, y la app nunca fusiona autores por su cuenta.
 */

import { authorWords } from './authorWords';

/**
 * Genera una clave que ignora el orden de las palabras, las iniciales, los sufijos, los acentos
 * y la puntuación: sus palabras significativas, ordenadas alfabéticamente y unidas con un espacio.
 * `"Dick, Philip"`, `"Philip Dick"` y `"Philip K. Dick"` producen `"dick philip"`.
 *
 * @param author - Nombre del autor.
 * @returns La clave de coincidencia (puede ser una cadena vacía).
 */
export const authorMatchKey = (author: string): string => [...authorWords(author)].sort().join(' ');
