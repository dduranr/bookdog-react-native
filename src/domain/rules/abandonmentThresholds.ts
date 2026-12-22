/**
 * @file src/domain/rules/abandonmentThresholds.ts
 * @description Capa de Dominio - Constantes de las reglas de lecturas abiertas y abandonadas.
 * Llamado por: `getAbandonmentAlert`.
 * Fin: Un único lugar para los umbrales de la especificación (sección 2.4).
 */

/** Días sin cerrar a partir de los cuales se muestra el aviso (más de 2 meses). */
export const MAX_OPEN_DAYS_WARNING = 60;

/** Días sin cerrar a partir de los cuales se cuenta como abandonada en gráficas y métricas (más de 3 meses). */
export const ABANDONED_DAYS_THRESHOLD = 90;
