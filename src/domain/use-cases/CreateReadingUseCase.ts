/**
 * @file src/domain/use-cases/CreateReadingUseCase.ts
 * @description Capa de Dominio - Caso de uso que crea una lectura.
 * Llamado por: los hooks del formulario de `features/readings` (a través de `di/container.ts`).
 * Fin: Limpiar los textos, validar la consistencia de negocio y delegar el guardado al repositorio.
 */

import { NewReading, ReadingRecord } from '@/domain/entities/ReadingRecord';
import { ReadingValidationError } from '@/domain/errors/ReadingValidationError';
import { ReadingRepository } from '@/domain/repositories/ReadingRepository';
import { cleanText } from '@/domain/rules/cleanText';
import { validateReading } from '@/domain/rules/validateReading';

export class CreateReadingUseCase {
  private readonly readingRepository: ReadingRepository;

  /**
   * @param readingRepository - Repositorio de lecturas.
   */
  constructor(readingRepository: ReadingRepository) {
    this.readingRepository = readingRepository;
  }

  /**
   * Crea una lectura.
   *
   * @param reading - Datos de la nueva lectura.
   * @returns La lectura creada.
   * @throws ReadingValidationError si los datos no son válidos.
   */
  async execute(reading: NewReading): Promise<ReadingRecord> {
    const cleaned: NewReading = {
      ...reading,
      title: cleanText(reading.title),
      author: cleanText(reading.author),
    };

    const issues = validateReading(cleaned);
    if (issues.length > 0) throw new ReadingValidationError(issues);

    return this.readingRepository.createReading(cleaned);
  }
}
