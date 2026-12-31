/**
 * @file src/domain/use-cases/ImportReadingsJsonUseCase.ts
 * @description Capa de Dominio - Valida e importa lecturas desde un respaldo JSON sin duplicar IDs.
 */

import { READING_FORMATS } from '@/domain/constants/readingFormats';
import { READING_LANGUAGES } from '@/domain/constants/readingLanguages';
import { READING_STATUSES } from '@/domain/constants/readingStatuses';
import {
  BackupRepository,
  ImportReadingsResult
} from '@/domain/repositories/BackupRepository';
import { ReadingRepository } from '@/domain/repositories/ReadingRepository';
import { cleanText } from '@/domain/rules/cleanText';
import { validateReading } from '@/domain/rules/validateReading';

export class ImportReadingsJsonUseCase {
  constructor(
    private readonly readingRepository: ReadingRepository,
    private readonly backupRepository: BackupRepository,
  ) {}

  async execute(): Promise<ImportReadingsResult | null> {
    const picked = await this.backupRepository.pickAndReadBackup();
    if (!picked) return null; // usuario canceló el selector

    const existing = await this.readingRepository.getReadings();
    const existingIds = new Set(existing.map((r) => r.id));

    let imported = 0;
    let skipped = 0;
    let invalid = picked.invalid;

    for (const raw of picked.readings) {
      if (existingIds.has(raw.id)) {
        skipped += 1;
        continue;
      }

      const validFormat = READING_FORMATS.includes(raw.format);
      const validLanguage = READING_LANGUAGES.includes(raw.language);
      const validStatus = READING_STATUSES.includes(raw.readingStatus);

      if (!validFormat || !validLanguage || !validStatus) {
        invalid += 1;
        continue;
      }

      const candidate = {
        title: cleanText(raw.title),
        author: cleanText(raw.author),
        format: raw.format,
        language: raw.language,
        startedOn: raw.startedOn,
        finishedOn: raw.finishedOn,
        reviewedOn: raw.reviewedOn,
        readingStatus: raw.readingStatus,
      };

      const issues = validateReading(candidate);
      if (issues.length > 0) {
        invalid += 1;
        continue;
      }

      await this.readingRepository.createReading(candidate);
      existingIds.add(raw.id);
      imported += 1;
    }

    return { imported, skipped, invalid };
  }
}