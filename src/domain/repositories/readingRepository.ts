/**
 * @file src/domain/repositories/ReadingRepository.ts
 * @description Capa de Dominio - Contrato (interfaz) del repositorio de lecturas.
 * Llamado por: Casos de uso de la aplicación.
 * Fin: Definir las operaciones agnósticas de persistencia y red para el dominio.
 */

import { ReadingRecord } from '../entities/ReadingRecord';

export interface ReadingRepository {
  getReadings(): Promise<ReadingRecord[]>;
  getReadingById(id: string): Promise<ReadingRecord | null>;
  createReading(reading: Omit<ReadingRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ReadingRecord>;
  updateReading(id: string, reading: Partial<ReadingRecord>): Promise<ReadingRecord>;
  deleteReading(id: string): Promise<boolean>;
}
