/**
 * @file src/domain/use-cases/DeleteReadingUseCase.ts
 * @description Capa de Dominio - Caso de uso que elimina una lectura (borrado lógico).
 * Llamado por: los hooks de `features/readings` (a través de `di/container.ts`).
 * Fin: Delegar la eliminación al repositorio; la confirmación previa es responsabilidad de la interfaz.
 */

import { ReadingRepository } from '@/domain/repositories/ReadingRepository';

export class DeleteReadingUseCase {
  private readonly readingRepository: ReadingRepository;

  /**
   * @param readingRepository - Repositorio de lecturas.
   */
  constructor(readingRepository: ReadingRepository) {
    this.readingRepository = readingRepository;
  }

  /**
   * Elimina una lectura.
   *
   * @param id - Identificador de la lectura.
   */
  execute(id: string): Promise<void> {
    return this.readingRepository.deleteReading(id);
  }
}
