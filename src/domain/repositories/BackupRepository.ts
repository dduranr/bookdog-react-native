/**
 * @file src/domain/repositories/BackupRepository.ts
 * @description Capa de Dominio - Contrato para exportar e importar respaldos JSON.
 */

import { ReadingRecord } from '../entities/ReadingRecord';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupEnvelope {
  schemaVersion: number;
  exportedAt: string; // ISO-8601 UTC
  readings: ReadingRecord[];
}

/** Alias de compatibilidad por si algún caso de uso ya referencia el nombre anterior. */
export type ReadingBackupEnvelope = BackupEnvelope;

export interface ImportReadingsResult {
  imported: number;
  skipped: number;
  invalid: number;
}

export interface BackupRepository {
  shareBackup(readings: readonly ReadingRecord[]): Promise<void>;
  pickAndReadBackup(): Promise<{ readings: ReadingRecord[]; invalid: number } | null>;
}