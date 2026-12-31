import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { ComputeReadingMetricsUseCase } from './ComputeReadingMetricsUseCase';

const makeReading = (overrides: Partial<ReadingRecord> = {}): ReadingRecord => ({
  id: 'id-1',
  title: 'Ubik',
  author: 'Philip K. Dick',
  format: 1,
  language: 'en',
  startedOn: '2026-01-01',
  finishedOn: null,
  reviewedOn: null,
  readingStatus: 'in_progress',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('ComputeReadingMetricsUseCase', () => {
  const useCase = new ComputeReadingMetricsUseCase();

  it('maneja arreglo vacío sin divisiones por cero', () => {
    const metrics = useCase.execute([], '2026-12-29');
    expect(metrics.total).toBe(0);
    expect(metrics.byEffectiveStatus.every((s) => s.percentage === 0)).toBe(true);
    expect(metrics.abandonmentAlerts).toEqual({ warnCount: 0, autoAbandonedCount: 0 });
    expect(metrics.byYear).toEqual([]);
    expect(metrics.topAuthors).toEqual([]);
  });

  it('calcula alertas de abandono y estado efectivo en 60+ y 90+ días', () => {
    const readings = [
      makeReading({ id: '1', startedOn: '2026-09-01' }), // > 90 días a 2026-12-29 -> auto_abandoned
      makeReading({ id: '2', startedOn: '2026-10-15' }), // entre 61 y 90 días -> warn
      makeReading({ id: '3', readingStatus: 'completed', finishedOn: '2026-02-10' }),
    ];

    const metrics = useCase.execute(readings, '2026-12-29');
    expect(metrics.abandonmentAlerts).toEqual({ warnCount: 1, autoAbandonedCount: 1 });
    expect(metrics.byEffectiveStatus.find((s) => s.status === 'abandoned')?.count).toBe(1);
    expect(metrics.byEffectiveStatus.find((s) => s.status === 'completed')?.count).toBe(1);
  });
});