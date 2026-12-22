/**
 * @file src/domain/rules/cleanText.ts
 * @description Capa de Dominio - Regla pura que limpia un texto escrito por el usuario.
 * Llamado por: `CreateReadingUseCase`, `UpdateReadingUseCase` y `RenameAuthorUseCase`.
 * Fin: Guardar títulos y autores legibles, sin espacios sobrantes, conservando acentos y mayúsculas.
 */

/**
 * Recorta el texto y colapsa los espacios repetidos en uno solo.
 *
 * @param value - Texto original.
 * @returns El texto limpio.
 */
export const cleanText = (value: string): string => value.replace(/\s+/g, ' ').trim();
