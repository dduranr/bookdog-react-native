/**
 * @file src/domain/rules/getAbandonmentAlert.test.ts
 * @description Capa de Dominio - Pruebas unitarias de las reglas de abandono y de las fechas.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar los umbrales de 60 y 90 días, la fecha de referencia y que los estados explícitos se respetan.
 */

import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { daysBetween } from './daysBetween';
import { getAbandonmentAlert } from './getAbandonmentAlert';
import { getEffectiveStatus } from './getEffectiveStatus';
import { isCalendarDate } from './isCalendarDate';

const makeReading = (overrides: Partial<ReadingRecord> = {}): ReadingRecord => ({
  id: 'id-1',
  title: 'Ubik',
  author: 'Philip K. Dick',
  format: 1,
  language: 'en',
  startedOn: '2024-01-01',
  finishedOn: null,
  reviewedOn: null,
  readingStatus: 'in_progress',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  ...overrides,
});

describe('daysBetween', () => {
  it('cuenta días calendario, incluso entre años y años bisiestos', () => {
    expect(daysBetween('2024-01-01', '2024-01-02')).toBe(1);
    expect(daysBetween('2023-12-31', '2024-03-01')).toBe(61);
    expect(daysBetween('2024-01-02', '2024-01-01')).toBe(-1);
  });

  it('devuelve NaN con un formato inválido', () => {
    expect(daysBetween('ayer', '2024-01-01')).toBeNaN();
  });
});

describe('isCalendarDate', () => {
  it('acepta fechas reales y rechaza inexistentes o mal formadas', () => {
    expect(isCalendarDate('2024-02-29')).toBe(true);
    expect(isCalendarDate('2023-02-29')).toBe(false);
    expect(isCalendarDate('2024-13-01')).toBe(false);
    expect(isCalendarDate('01/02/2024')).toBe(false);
    expect(isCalendarDate('0000-00-00')).toBe(false);
  });
});

describe('getAbandonmentAlert', () => {
  it('no avisa hasta pasados los 60 días, y avisa entre 61 y 90', () => {
    expect(getAbandonmentAlert(makeReading(), '2024-03-01')).toBe('none'); // 60 días
    expect(getAbandonmentAlert(makeReading(), '2024-03-02')).toBe('warn'); // 61 días
    expect(getAbandonmentAlert(makeReading(), '2024-03-31')).toBe('warn'); // 90 días
  });

  it('cuenta como abandonada automáticamente pasados los 90 días', () => {
    expect(getAbandonmentAlert(makeReading(), '2024-04-01')).toBe('auto_abandoned'); // 91 días
  });

  it('mide desde reviewedOn cuando existe ("mantener en curso")', () => {
    const reading = makeReading({ reviewedOn: '2024-03-15' });
    expect(getAbandonmentAlert(reading, '2024-04-01')).toBe('none');
    expect(getAbandonmentAlert(reading, '2024-05-15')).toBe('warn');
  });

  it('respeta los estados explícitos y las lecturas cerradas', () => {
    expect(getAbandonmentAlert(makeReading({ readingStatus: 'paused' }), '2025-01-01')).toBe('none');
    expect(getAbandonmentAlert(makeReading({ readingStatus: 'abandoned' }), '2025-01-01')).toBe('none');
    expect(
      getAbandonmentAlert(makeReading({ readingStatus: 'completed', finishedOn: '2024-02-01' }), '2025-01-01'),
    ).toBe('none');
  });

  it('no avisa con fechas inválidas ni futuras', () => {
    expect(getAbandonmentAlert(makeReading({ startedOn: 'sin fecha' }), '2025-01-01')).toBe('none');
    expect(getAbandonmentAlert(makeReading({ startedOn: '2030-01-01' }), '2025-01-01')).toBe('none');
  });
});

describe('getEffectiveStatus', () => {
  it('devuelve abandoned solo para lecturas abiertas de más de 90 días', () => {
    expect(getEffectiveStatus(makeReading(), '2024-04-01')).toBe('abandoned');
    expect(getEffectiveStatus(makeReading(), '2024-03-31')).toBe('in_progress');
  });

  it('no reclasifica estados explícitos', () => {
    expect(getEffectiveStatus(makeReading({ readingStatus: 'paused' }), '2025-01-01')).toBe('paused');
  });
});
