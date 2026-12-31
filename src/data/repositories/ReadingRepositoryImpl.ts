/**
 * @file src/data/repositories/ReadingRepositoryImpl.ts
 * @description Capa de Datos - Implementación concreta del repositorio de lecturas.
 * Llamado por: `di/container.ts`.
 * Fin: Obtener DTOs del datasource, descartar los registros eliminados y convertirlos en
 * entidades de dominio mediante `readingMapper`.
 */

import { ReadingDataSource } from '@/data/data-sources/ReadingDataSource';
import { toCreatePayload, toReading, toUpdatePayload } from '@/data/mappers/readingMapper';
import { NewReading, ReadingRecord, ReadingUpdate } from '@/domain/entities/ReadingRecord';
import {
  ReadingRepository,
  RenameAuthorResult,
  RequestOptions,
} from '@/domain/repositories/ReadingRepository';

export class ReadingRepositoryImpl implements ReadingRepository {
  private readonly dataSource: ReadingDataSource;

  /**
   * @param dataSource - Origen de datos (API remota hoy, SQLite local en la fase 7).
   */
  constructor(dataSource: ReadingDataSource) {
    this.dataSource = dataSource;
  }

  /**
   * Obtiene las lecturas activas.
   *
   * @param options - Opciones de la petición (señal de cancelación).
   * @returns Las lecturas, sin los registros eliminados.
   */
  async getReadings(options?: RequestOptions): Promise<ReadingRecord[]> {
    const dtos = await this.dataSource.fetchReadings(options?.signal);
    return dtos.filter((dto) => !dto.is_deleted).map(toReading);
  }

  /**
   * Obtiene una lectura por su id.
   *
   * @param id - Identificador de la lectura.
   * @param options - Opciones de la petición (señal de cancelación).
   * @returns La lectura, o `null` si no existe o está eliminada.
   */
  async getReadingById(id: string, options?: RequestOptions): Promise<ReadingRecord | null> {
    const dto = await this.dataSource.fetchReadingById(id, options?.signal);
    return dto === null || dto.is_deleted ? null : toReading(dto);
  }

  /**
   * Crea una lectura.
   *
   * @param reading - Datos de la nueva lectura.
   * @returns La lectura creada, con id y marcas de tiempo.
   */
  async createReading(reading: NewReading): Promise<ReadingRecord> {
    return toReading(await this.dataSource.createReading(toCreatePayload(reading)));
  }

  /**
   * Edita una lectura.
   *
   * @param id - Identificador de la lectura.
   * @param changes - Campos a cambiar.
   * @returns La lectura actualizada.
   */
  async updateReading(id: string, changes: ReadingUpdate): Promise<ReadingRecord> {
    return toReading(await this.dataSource.updateReading(id, toUpdatePayload(changes)));
  }

  /**
   * Elimina una lectura (borrado lógico).
   *
   * @param id - Identificador de la lectura.
   */
  async deleteReading(id: string): Promise<void> {
    await this.dataSource.deleteReading(id);
  }

  /**
   * Renombra o fusiona un autor actualizando, una por una, las lecturas que tienen exactamente
   * el nombre anterior. Un fallo en una lectura no detiene el lote ni se revierte; repetir la
   * operación solo toca las lecturas que todavía tienen el nombre anterior.
   *
   * @param oldName - Texto exacto del autor actual.
   * @param newName - Nuevo texto del autor.
   * @returns Cuántas lecturas se actualizaron y cuántas fallaron.
   */
  async renameAuthor(oldName: string, newName: string): Promise<RenameAuthorResult> {
    const dtos = await this.dataSource.fetchReadings();
    const affected = dtos.filter((dto) => !dto.is_deleted && dto.author === oldName);

    let updated = 0;
    let failed = 0;
    for (const dto of affected) {
      try {
        await this.dataSource.updateReading(dto.id, { author: newName });
        updated += 1;
      } catch {
        failed += 1;
      }
    }
    return { updated, failed };
  }
}
