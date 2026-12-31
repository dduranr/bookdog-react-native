/**
 * @file src/domain/use-cases/UpdateReadingUseCase.ts
 * @description Capa de Dominio - Caso de uso que edita una lectura.
 * Llamado por: los hooks del formulario y de las acciones de aviso (`features/readings`), a través de `di/container.ts`.
 * Fin: Limpiar los textos, validar el resultado de aplicar los cambios (consistencia de `completed`
 * y fechas) y delegar el guardado al repositorio.
 */

import { NewReading, ReadingRecord, ReadingUpdate } from '@/domain/entities/ReadingRecord';
import { ReadingValidationError } from '@/domain/errors/ReadingValidationError';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import { ReadingRepository } from '@/domain/repositories/ReadingRepository';
import { cleanText } from '@/domain/rules/cleanText';
import { validateReading } from '@/domain/rules/validateReading';

/** Devuelve el cambio si se indicó (incluso `null`), o el valor actual si es `undefined`. */
const valueOr = <T>(change: T | undefined, current: T): T => (change === undefined ? current : change);

export class UpdateReadingUseCase {
  private readonly readingRepository: ReadingRepository;

  /**
   * @param readingRepository - Repositorio de lecturas.
   */
  constructor(readingRepository: ReadingRepository) {
    this.readingRepository = readingRepository;
  }

  /**
   * Edita una lectura.
   *
   * @param id - Identificador de la lectura.
   * @param changes - Campos a cambiar (`undefined` significa "no tocar"; `null` borra una fecha).
   * @returns La lectura actualizada.
   * @throws RepositoryError de tipo `not_found` si la lectura no existe.
   * @throws ReadingValidationError si el resultado no es válido.
   */
  async execute(id: string, changes: ReadingUpdate): Promise<ReadingRecord> {
    const current = await this.readingRepository.getReadingById(id);
    if (current === null) {
      throw new RepositoryError('not_found', { message: `No existe la lectura ${id}` });
    }

    const cleaned: ReadingUpdate = { ...changes };
    if (changes.title !== undefined) cleaned.title = cleanText(changes.title);
    if (changes.author !== undefined) cleaned.author = cleanText(changes.author);

    const result: NewReading = {
      title: valueOr(cleaned.title, current.title),
      author: valueOr(cleaned.author, current.author),
      format: valueOr(cleaned.format, current.format),
      language: valueOr(cleaned.language, current.language),
      startedOn: valueOr(cleaned.startedOn, current.startedOn),
      finishedOn: valueOr(cleaned.finishedOn, current.finishedOn),
      reviewedOn: valueOr(cleaned.reviewedOn, current.reviewedOn),
      readingStatus: valueOr(cleaned.readingStatus, current.readingStatus),
    };

    const issues = validateReading(result);
    if (issues.length > 0) throw new ReadingValidationError(issues);

    return this.readingRepository.updateReading(id, cleaned);
  }
}
