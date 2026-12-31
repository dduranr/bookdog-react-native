/**
 * @file src/domain/use-cases/ComputeReadingMetricsUseCase.ts
 * @description Capa de Dominio - Caso de uso puro para calcular métricas de lectura.
 * Llamado por: `src/di/container.ts` y pruebas unitarias.
 * Fin: Consolidar totales, estados efectivos, alertas de abandono y desgloses sin lógica de UI.
 */

import type { ReadingFormat } from '@/domain/constants/readingFormats';
import type { ReadingLanguage } from '@/domain/constants/readingLanguages';
import { READING_LANGUAGES } from '@/domain/constants/readingLanguages';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { getAbandonmentAlert } from '@/domain/rules/getAbandonmentAlert';
import { getEffectiveStatus } from '@/domain/rules/getEffectiveStatus';

export interface StatusCount {
  status: ReadingStatus;
  count: number;
  percentage: number;
}

export interface FormatCount {
  format: ReadingFormat;
  count: number;
  percentage: number;
}

export interface LanguageCount {
  language: ReadingLanguage;
  count: number;
  percentage: number;
}

export interface YearlyReadingMetric {
  year: string;
  started: number;
  completed: number;
}

export interface AuthorReadingMetric {
  author: string;
  total: number;
  completed: number;
}

export interface ReadingMetrics {
  total: number;
  byEffectiveStatus: StatusCount[];
  byFormat: FormatCount[];
  byLanguage: LanguageCount[];
  abandonmentAlerts: {
    warnCount: number;
    autoAbandonedCount: number;
  };
  byYear: YearlyReadingMetric[];
  topAuthors: AuthorReadingMetric[];
}

const ALL_STATUSES: ReadingStatus[] = ['in_progress', 'completed', 'paused', 'abandoned'];
const ALL_FORMATS: ReadingFormat[] = [1, 2];

const createEmptyLanguageCounts = (): Record<ReadingLanguage, number> =>
  Object.fromEntries(READING_LANGUAGES.map((lang) => [lang, 0])) as Record<ReadingLanguage, number>;

const toPct = (count: number, total: number): number =>
  total === 0 ? 0 : Math.round((count / total) * 100);

export class ComputeReadingMetricsUseCase {
  /**
   * Calcula métricas agregadas a partir de lecturas de dominio y una fecha calendario `YYYY-MM-DD`.
   */
  execute(readings: readonly ReadingRecord[], today: string): ReadingMetrics {
    const total = readings.length;

    const statusCounts: Record<ReadingStatus, number> = {
      in_progress: 0,
      completed: 0,
      paused: 0,
      abandoned: 0,
    };
    const formatCounts: Record<ReadingFormat, number> = { 1: 0, 2: 0 };
    const languageCounts = createEmptyLanguageCounts();

    let warnCount = 0;
    let autoAbandonedCount = 0;

    const yearMap = new Map<string, { started: number; completed: number }>();
    const authorMap = new Map<string, { author: string; total: number; completed: number }>();

    for (const reading of readings) {
      const effectiveStatus = getEffectiveStatus(reading, today);
      statusCounts[effectiveStatus] += 1;

      formatCounts[reading.format] += 1;
      languageCounts[reading.language] += 1;

      const alert = getAbandonmentAlert(reading, today);
      if (alert === 'warn') warnCount += 1;
      if (alert === 'auto_abandoned') autoAbandonedCount += 1;

      const startYear = reading.startedOn.slice(0, 4);
      if (/^\d{4}$/.test(startYear)) {
        const entry = yearMap.get(startYear) ?? { started: 0, completed: 0 };
        entry.started += 1;
        yearMap.set(startYear, entry);
      }

      if (reading.finishedOn) {
        const finishYear = reading.finishedOn.slice(0, 4);
        if (/^\d{4}$/.test(finishYear)) {
          const entry = yearMap.get(finishYear) ?? { started: 0, completed: 0 };
          entry.completed += 1;
          yearMap.set(finishYear, entry);
        }
      }

      const authorKey = reading.author.trim() || 'Unknown';
      const authorEntry = authorMap.get(authorKey) ?? {
        author: authorKey,
        total: 0,
        completed: 0,
      };
      authorEntry.total += 1;
      if (effectiveStatus === 'completed') authorEntry.completed += 1;
      authorMap.set(authorKey, authorEntry);
    }

    const byYear = Array.from(yearMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([year, counts]) => ({ year, ...counts }));

    const topAuthors = Array.from(authorMap.values())
      .sort((a, b) => b.total - a.total || a.author.localeCompare(b.author))
      .slice(0, 10);

    return {
      total,
      byEffectiveStatus: ALL_STATUSES.map((status) => ({
        status,
        count: statusCounts[status],
        percentage: toPct(statusCounts[status], total),
      })),
      byFormat: ALL_FORMATS.map((format) => ({
        format,
        count: formatCounts[format],
        percentage: toPct(formatCounts[format], total),
      })),
      byLanguage: READING_LANGUAGES.map((language) => ({
        language,
        count: languageCounts[language],
        percentage: toPct(languageCounts[language], total),
      })),
      abandonmentAlerts: { warnCount, autoAbandonedCount },
      byYear,
      topAuthors,
    };
  }
}
