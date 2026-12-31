/**
 * @file src/domain/repositories/ReadingRepository.ts
 * @description Capa de Dominio - Contrato (interfaz) del repositorio de lecturas.
 * Llamado por: Casos de uso de la aplicación.
 * Fin: Definir las operaciones agnósticas de persistencia y red para el dominio.
 */

import { NewReading, ReadingRecord, ReadingUpdate } from '@/domain/entities/ReadingRecord';

/** Opciones de las lecturas de datos: permiten cancelar la petición en curso. */
export interface RequestOptions {
  signal?: AbortSignal;
}

/** Resultado de renombrar o fusionar un autor. */
export interface RenameAuthorResult {
  updated: number; // lecturas actualizadas
  failed: number; // lecturas que no se pudieron actualizar
}

export interface ReadingRepository {
  /** Devuelve las lecturas activas; nunca incluye registros eliminados. */
  getReadings(options?: RequestOptions): Promise<ReadingRecord[]>;
  getReadingById(id: string, options?: RequestOptions): Promise<ReadingRecord | null>;
  createReading(reading: NewReading): Promise<ReadingRecord>;
  updateReading(id: string, changes: ReadingUpdate): Promise<ReadingRecord>;
  /** Borrado lógico. Lanza `RepositoryError` ante cualquier fallo. */
  deleteReading(id: string): Promise<void>;
  /**
   * Cambia el autor de todas las lecturas cuyo autor sea exactamente `oldName`. Si `newName` ya
   * existe, el resultado es una fusión. Con la API no hay transacción: un fallo parcial no se
   * revierte y repetir la operación es seguro. Con SQLite local es todo o nada.
   */
  renameAuthor(oldName: string, newName: string): Promise<RenameAuthorResult>;
}
