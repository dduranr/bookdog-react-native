/**
 * @file src/domain/rules/getEffectiveStatus.ts
 * @description Capa de Dominio - Regla pura que calcula el estado efectivo de una lectura.
 * Llamado por: `filterReadings`, las métricas y la interfaz (lista y tarjetas).
 * Fin: Mostrar y contar como abandonadas las lecturas abiertas de más de 90 días SIN guardar ese
 * estado: la base de datos solo contiene lo que el usuario decidió.
 */

import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { getAbandonmentAlert } from './getAbandonmentAlert';

/**
 * Calcula el estado efectivo de una lectura.
 *
 * @param reading - Lectura a evaluar.
 * @param today - Fecha de hoy `YYYY-MM-DD` (fecha local del dispositivo).
 * @returns `abandoned` si la lectura abierta superó el umbral automático; si no, su estado guardado.
 */
export const getEffectiveStatus = (reading: ReadingRecord, today: string): ReadingStatus =>
  getAbandonmentAlert(reading, today) === 'auto_abandoned' ? 'abandoned' : reading.readingStatus;
