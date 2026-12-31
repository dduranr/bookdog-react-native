/**
 * @file src/domain/use-cases/ListReadingsUseCase.ts
 * @description Capa de Dominio - Caso de uso que obtiene las lecturas activas.
 * Llamado por: los hooks de `features/` (a través de `di/container.ts`).
 * Fin: Entregar la lista completa; la búsqueda y los filtros se aplican después, en memoria,
 * con `filterReadings`.
 */

import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { ReadingRepository, RequestOptions } from '@/domain/repositories/ReadingRepository';

export class ListReadingsUseCase {
  private readonly readingRepository: ReadingRepository;

  /**
   * @param readingRepository - Repositorio de lecturas.
   */
  constructor(readingRepository: ReadingRepository) {
    this.readingRepository = readingRepository;
  }

  /**
   * Obtiene las lecturas activas.
   *
   * @param options - Opciones de la petición (señal de cancelación).
   * @returns Las lecturas, sin los registros eliminados.
   */
  execute(options?: RequestOptions): Promise<ReadingRecord[]> {
    return this.readingRepository.getReadings(options);
  }
}
