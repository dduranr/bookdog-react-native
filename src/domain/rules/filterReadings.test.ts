/**
 * @file src/domain/rules/filterReadings.test.ts
 * @description Capa de Dominio - Pruebas unitarias de `filterReadings` y `validateReading`.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar el filtrado en memoria por estado efectivo y búsqueda, y la validación de consistencia.
 */

import type { NewReading } from '@/domain/entities/ReadingRecord';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { filterReadings } from './filterReadings';
import { validateReading } from './validateReading';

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

describe('filterReadings', () => {
  const today = '2024-06-01';
  const readings = [
    makeReading({ id: '1', title: 'Ubik', startedOn: '2024-05-20' }),
    makeReading({ id: '2', title: 'Fahrenheit 451', author: 'Ray Bradbury', startedOn: '2024-05-25' }),
    makeReading({ id: '3', title: 'Dune', author: 'Frank Herbert', readingStatus: 'completed', finishedOn: '2024-02-01', startedOn: '2024-01-10' }),
    makeReading({ id: '4', title: 'Valis', startedOn: '2024-01-01' }), // abierta hace 152 días
  ];

  it('con estado "all" y sin búsqueda devuelve todas, en su orden', () => {
    expect(filterReadings(readings, { status: 'all', query: '' }, today)).toHaveLength(4);
  });

  it('filtra por estado efectivo: una lectura abierta de más de 90 días cuenta como abandonada', () => {
    const abandoned = filterReadings(readings, { status: 'abandoned', query: '' }, today).map((r) => r.id);
    const inProgress = filterReadings(readings, { status: 'in_progress', query: '' }, today).map((r) => r.id);
    expect(abandoned).toEqual(['4']);
    expect(inProgress).toEqual(['1', '2']);
  });

  it('busca en el título sin importar acentos, mayúsculas ni puntuación', () => {
    expect(filterReadings(readings, { status: 'all', query: 'FAHRENHEIT-451' }, today).map((r) => r.id)).toEqual(['2']);
  });

  it('busca por autor sin importar el orden de las palabras', () => {
    expect(filterReadings(readings, { status: 'all', query: 'dick, philip' }, today).map((r) => r.id)).toEqual(['1', '4']);
    expect(filterReadings(readings, { status: 'all', query: 'herb fra' }, today).map((r) => r.id)).toEqual(['3']);
  });

  it('combina estado y búsqueda', () => {
    expect(filterReadings(readings, { status: 'abandoned', query: 'dick' }, today).map((r) => r.id)).toEqual(['4']);
  });

  it('una búsqueda solo con símbolos no filtra', () => {
    expect(filterReadings(readings, { status: 'all', query: '...' }, today)).toHaveLength(4);
  });
});

describe('validateReading', () => {
  const valid: NewReading = {
    title: 'Ubik',
    author: 'Philip K. Dick',
    format: 1,
    language: 'en',
    startedOn: '2024-01-10',
    finishedOn: null,
    reviewedOn: null,
    readingStatus: 'in_progress',
  };

  it('acepta una lectura abierta y una completada con fecha de término', () => {
    expect(validateReading(valid)).toEqual([]);
    expect(validateReading({ ...valid, readingStatus: 'completed', finishedOn: '2024-02-01' })).toEqual([]);
  });

  it('exige que completed tenga fecha de término y viceversa', () => {
    expect(validateReading({ ...valid, readingStatus: 'completed' })).toEqual(['completed_requires_finished_on']);
    expect(validateReading({ ...valid, readingStatus: 'abandoned', finishedOn: '2024-02-01' })).toEqual([
      'finished_on_requires_completed',
    ]);
  });

  it('detecta textos vacíos y fechas inválidas', () => {
    expect(validateReading({ ...valid, title: '', author: '' })).toEqual(['title_required', 'author_required']);
    expect(validateReading({ ...valid, startedOn: '2024-02-31' })).toEqual(['invalid_started_on']);
    expect(validateReading({ ...valid, reviewedOn: 'hoy' })).toEqual(['invalid_reviewed_on']);
  });

  it('detecta una fecha de término anterior al inicio', () => {
    expect(validateReading({ ...valid, readingStatus: 'completed', finishedOn: '2024-01-09' })).toEqual([
      'finished_before_started',
    ]);
    expect(validateReading({ ...valid, readingStatus: 'completed', finishedOn: '2024-02-30' })).toEqual([
      'invalid_finished_on',
    ]);
  });
});
