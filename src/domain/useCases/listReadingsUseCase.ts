/**
 * @file src/domain/useCases/listReadingsUseCase.ts
 * @description Capa de Dominio - Caso de uso para obtener y filtrar la lista de lecturas.
 * Llamado por: Pantallas de presentación (ej. ReadingsListScreen).
 * Fin: Ejecutar la lógica de negocio para recuperar y filtrar lecturas por estado, autor o título.
 */

import { ReadingRecord, ReadingStatus } from '../entities/readingRecord';
import { ReadingRepository } from '../repositories/readingRepository';

export class ListReadingsUseCase {
  private readingRepository: ReadingRepository;

  constructor(readingRepository: ReadingRepository) {
    this.readingRepository = readingRepository;
  }

  async execute(filters?: { status?: ReadingStatus | 'all'; query?: string }): Promise<ReadingRecord[]> {
    const readings = await this.readingRepository.getReadings();
    
    if (!filters) {
      return readings;
    }

    return readings.filter((reading) => {
      // Filtrar por estado si se especifica y no es 'all'
      if (filters.status && filters.status !== 'all' && reading.readingStatus !== filters.status) {
        return false;
      }

      // Filtrar por consulta de texto (búsqueda en título o autor)
      if (filters.query && filters.query.trim() !== '') {
        const q = filters.query.toLowerCase().trim();
        const titleMatch = reading.title.toLowerCase().includes(q);
        const authorMatch = reading.author.toLowerCase().includes(q);
        if (!titleMatch && !authorMatch) {
          return false;
        }
      }

      return true;
    });
  }
}
