/**
 * @file src/domain/rules/isCalendarDate.ts
 * @description Capa de Dominio - Regla pura que valida fechas calendario `YYYY-MM-DD`.
 * Llamado por: `validateReading`.
 * Fin: Rechazar fechas inexistentes (por ejemplo, `2024-02-31`) sin depender de zonas horarias.
 */

/**
 * Indica si un texto es una fecha calendario real en formato `YYYY-MM-DD`.
 *
 * @param value - Texto a validar.
 * @returns `true` si es una fecha real.
 */
export const isCalendarDate = (value: string): boolean => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};
