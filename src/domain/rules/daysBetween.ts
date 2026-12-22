/**
 * @file src/domain/rules/daysBetween.ts
 * @description Capa de Dominio - Regla pura que cuenta días calendario entre dos fechas `YYYY-MM-DD`.
 * Llamado por: `getAbandonmentAlert`.
 * Fin: Medir la antigüedad de una lectura abierta sin desplazamientos de zona horaria.
 */

const MS_PER_DAY = 86_400_000;

/**
 * Convierte una fecha `YYYY-MM-DD` en milisegundos UTC a medianoche.
 *
 * @param date - Fecha calendario.
 * @returns Milisegundos UTC, o `NaN` si el formato no es válido.
 */
const toUtcMs = (date: string): number => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return Number.NaN;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

/**
 * Cuenta los días calendario que hay de `from` a `to` (negativo si `to` es anterior).
 *
 * @param from - Fecha inicial `YYYY-MM-DD`.
 * @param to - Fecha final `YYYY-MM-DD`.
 * @returns La diferencia en días, o `NaN` si alguna fecha no tiene formato válido.
 */
export const daysBetween = (from: string, to: string): number =>
  Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
