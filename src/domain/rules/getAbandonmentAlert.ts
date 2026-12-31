/**
 * @file src/domain/rules/getAbandonmentAlert.ts
 * @description Capa de Dominio - Regla pura que evalúa la antigüedad de una lectura abierta.
 * Llamado por: `getEffectiveStatus` y la interfaz (`AbandonmentAlertBadge`).
 * Fin: Decidir si una lectura abierta merece un aviso (más de 60 días) o cuenta como abandonada (más de 90).
 */

import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { ABANDONED_DAYS_THRESHOLD, MAX_OPEN_DAYS_WARNING } from './abandonmentThresholds';
import { daysBetween } from './daysBetween';

export type AbandonmentAlert = 'none' | 'warn' | 'auto_abandoned';

/**
 * Evalúa una lectura. Solo aplica a lecturas `in_progress` sin fecha de término; el resto de estados
 * (`paused`, `abandoned`, `completed`) se respetan siempre. La antigüedad se mide desde `reviewedOn`
 * si existe y, si no, desde `startedOn`.
 *
 * @param reading - Lectura a evaluar.
 * @param today - Fecha de hoy `YYYY-MM-DD` (fecha local del dispositivo).
 * @returns `warn` pasados los 60 días, `auto_abandoned` pasados los 90 y `none` en el resto de casos.
 */
export const getAbandonmentAlert = (reading: ReadingRecord, today: string): AbandonmentAlert => {
  if (reading.readingStatus !== 'in_progress' || reading.finishedOn !== null) return 'none';

  const days = daysBetween(reading.reviewedOn ?? reading.startedOn, today);
  if (days > ABANDONED_DAYS_THRESHOLD) return 'auto_abandoned';
  if (days > MAX_OPEN_DAYS_WARNING) return 'warn';
  return 'none';
};
