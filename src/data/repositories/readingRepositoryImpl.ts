/**
 * @file src/data/repositories/ReadingRepositoryImpl.ts
 * @description Capa de Datos - Implementación concreta del repositorio de lecturas.
 * Llamado por: Casos de uso de la aplicación.
 * Fin: Delegar las operaciones de datos hacia el Datasource remoto FastAPI (PostgreSQL).
 */

import { ReadingRecord } from '../../domain/entities/ReadingRecord';
import { ReadingRepository } from '../../domain/repositories/ReadingRepository';
import { ApiReadingDataSource } from '../data-sources/ApiReadingDataSource';

export class ReadingRepositoryImpl implements ReadingRepository {
  private dataSource: ApiReadingDataSource;

  constructor(dataSource: ApiReadingDataSource = new ApiReadingDataSource()) {
    this.dataSource = dataSource;
  }

  async getReadings(): Promise<ReadingRecord[]> {
    return await this.dataSource.fetchReadings();
  }

  async getReadingById(id: string): Promise<ReadingRecord | null> {
    return await this.dataSource.fetchReadingById(id);
  }

  async createReading(reading: Omit<ReadingRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ReadingRecord> {
    return await this.dataSource.createReading(reading);
  }

  async updateReading(id: string, reading: Partial<ReadingRecord>): Promise<ReadingRecord> {
    return await this.dataSource.updateReading(id, reading);
  }

  async deleteReading(id: string): Promise<boolean> {
    return await this.dataSource.deleteReading(id);
  }
}
