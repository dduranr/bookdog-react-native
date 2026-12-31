/**
 * @file src/domain/use-cases/ExportReadingsJsonUseCase.ts
 * @description Capa de Dominio - Exporta las lecturas actuales mediante el adaptador de respaldo.
 */

import { BackupRepository } from '@/domain/repositories/BackupRepository';
import { ReadingRepository } from '@/domain/repositories/ReadingRepository';

export class ExportReadingsJsonUseCase {
  constructor(
    private readonly readingRepository: ReadingRepository,
    private readonly backupRepository: BackupRepository,
  ) {}

  async execute(): Promise<number> {
    const readings = await this.readingRepository.getReadings();
    await this.backupRepository.shareBackup(readings);
    return readings.length;
  }
}