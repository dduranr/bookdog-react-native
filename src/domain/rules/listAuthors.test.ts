/**
 * @file src/domain/rules/listAuthors.test.ts
 * @description Capa de Dominio - Pruebas unitarias de `listAuthors` y `findSimilarReadings`.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar la lista de autores por texto exacto y las sugerencias de título.
 */

import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { findSimilarReadings } from './findSimilarReadings';
import { listAuthors } from './listAuthors';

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

describe('listAuthors', () => {
  it('agrupa por texto exacto, cuenta lecturas y ordena por nombre', () => {
    const readings = [
      makeReading({ id: '1', author: 'Philip K. Dick' }),
      makeReading({ id: '2', author: 'Philip K. Dick' }),
      makeReading({ id: '3', author: 'Dick, Philip' }),
      makeReading({ id: '4', author: 'Alan Moore' }),
    ];
    expect(listAuthors(readings)).toEqual([
      { name: 'Alan Moore', readings: 1 },
      { name: 'Dick, Philip', readings: 1 },
      { name: 'Philip K. Dick', readings: 2 },
    ]);
  });

  it('devuelve una lista vacía sin lecturas', () => {
    expect(listAuthors([])).toEqual([]);
  });
});

describe('findSimilarReadings', () => {
  const readings = [
    makeReading({ id: '1', title: 'Ubik', startedOn: '2020-01-01' }),
    makeReading({ id: '2', title: 'Ubik', startedOn: '2023-05-01' }),
    makeReading({ id: '3', title: 'Ubik: edición anotada', startedOn: '2021-01-01' }),
    makeReading({ id: '4', title: 'Ubik', author: 'Otro Autor' }),
    makeReading({ id: '5', title: 'Valis' }),
  ];

  it('sugiere solo lecturas del autor exacto con título coincidente', () => {
    const ids = findSimilarReadings(readings, 'Philip K. Dick', 'UBIK').map((reading) => reading.id);
    expect(ids).toEqual(['2', '1', '3']);
  });

  it('pone primero los títulos idénticos y entre ellos el inicio más reciente', () => {
    const [first, second] = findSimilarReadings(readings, 'Philip K. Dick', 'ubik');
    expect([first.id, second.id]).toEqual(['2', '1']);
  });

  it('no sugiere nada con una consulta vacía', () => {
    expect(findSimilarReadings(readings, 'Philip K. Dick', '  ')).toEqual([]);
  });
});
