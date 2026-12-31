/**
 * @file src/data/data-sources/ReadingDataSource.ts
 * @description Capa de Datos - Interfaz común de los orígenes de datos de lecturas (API remota hoy, SQLite local en la fase 7).
 * Llamado por: `ReadingRepositoryImpl`.
 * Fin: Permitir cambiar de origen de datos sin tocar el repositorio, los casos de uso ni la interfaz.
 */

import { ReadingCreatePayload, ReadingDto, ReadingUpdatePayload } from '@/data/dtos/ReadingDto';

export interface ReadingDataSource {
  fetchReadings(signal?: AbortSignal): Promise<ReadingDto[]>;
  /** Devuelve `null` si la lectura no existe. */
  fetchReadingById(id: string, signal?: AbortSignal): Promise<ReadingDto | null>;
  createReading(payload: ReadingCreatePayload): Promise<ReadingDto>;
  updateReading(id: string, payload: ReadingUpdatePayload): Promise<ReadingDto>;
  deleteReading(id: string): Promise<void>;
}
