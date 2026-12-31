/**
 * @file src/domain/rules/validateReading.ts
 * @description Capa de Dominio - Regla pura que valida los datos de una lectura.
 * Llamado por: `CreateReadingUseCase` y `UpdateReadingUseCase`.
 * Fin: Garantizar la consistencia de negocio: fechas reales y una lectura es `completed` si y solo
 * si tiene fecha de término.
 */

import { NewReading } from '@/domain/entities/ReadingRecord';
import { isCalendarDate } from './isCalendarDate';

export type ReadingValidationCode =
  | 'title_required'
  | 'author_required'
  | 'invalid_started_on'
  | 'invalid_finished_on'
  | 'invalid_reviewed_on'
  | 'finished_before_started'
  | 'completed_requires_finished_on'
  | 'finished_on_requires_completed';

/**
 * Valida una lectura.
 *
 * @param reading - Datos de la lectura (ya con los textos limpios).
 * @returns Los códigos de los problemas encontrados; una lista vacía significa que es válida.
 */
export const validateReading = (reading: NewReading): ReadingValidationCode[] => {
  const issues: ReadingValidationCode[] = [];

  if (reading.title === '') issues.push('title_required');
  if (reading.author === '') issues.push('author_required');

  const startedOnValid = isCalendarDate(reading.startedOn);
  if (!startedOnValid) issues.push('invalid_started_on');

  if (reading.finishedOn !== null) {
    if (!isCalendarDate(reading.finishedOn)) {
      issues.push('invalid_finished_on');
    } else if (startedOnValid && reading.finishedOn < reading.startedOn) {
      issues.push('finished_before_started');
    }
  }

  if (reading.reviewedOn !== null && !isCalendarDate(reading.reviewedOn)) {
    issues.push('invalid_reviewed_on');
  }

  if (reading.readingStatus === 'completed' && reading.finishedOn === null) {
    issues.push('completed_requires_finished_on');
  }
  if (reading.readingStatus !== 'completed' && reading.finishedOn !== null) {
    issues.push('finished_on_requires_completed');
  }

  return issues;
};
