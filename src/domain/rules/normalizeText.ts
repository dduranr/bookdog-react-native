/**
 * @file src/domain/rules/normalizeText.ts
 * @description Capa de Dominio - Regla pura que genera la clave de coincidencia de un texto (títulos y búsqueda).
 * Llamado por: `filterReadings` y `findSimilarReadings`.
 * Fin: Comparar textos sin importar acentos, mayúsculas, puntuación ni espacios. La clave se calcula
 * en memoria y nunca se guarda.
 */

/**
 * Convierte un texto en una clave comparable: minúsculas, sin diacríticos y sin nada que no sea
 * letra o número (incluidos espacios y puntuación). `"2 B R 0 2 B"` y `"2br02b"` dan la misma clave.
 *
 * @param value - Texto original.
 * @returns La clave de coincidencia (puede ser una cadena vacía).
 */
export const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
