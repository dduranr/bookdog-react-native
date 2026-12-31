/**
 * @file src/data/repositories/ReadingRepositoryImpl.test.ts
 * @description Capa de Datos - Pruebas unitarias de `ReadingRepositoryImpl`, con un datasource falso.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar el descarte de eliminados, la conversión a entidades y el renombrado de autores
 * con fallos parciales y reintentos seguros.
 */

import { ReadingDataSource } from '@/data/data-sources/ReadingDataSource';
import { ReadingDto } from '@/data/dtos/ReadingDto';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import { ReadingRepositoryImpl } from './ReadingRepositoryImpl';

const makeDto = (overrides: Partial<ReadingDto> = {}): ReadingDto => ({
  id: 'id-1',
  title: 'Ubik',
  author: 'Dick, Philip',
  format: 1,
  language: 'en',
  started_on: '2024-01-10',
  finished_on: null,
  reviewed_on: null,
  reading_status: 'in_progress',
  created_at: '2024-01-10T00:00:00.000Z',
  updated_at: '2024-01-10T00:00:00.000Z',
  owner_id: '1',
  is_deleted: false,
  ...overrides,
});

const makeDataSource = (dtos: ReadingDto[]) => {
  const dataSource: jest.Mocked<ReadingDataSource> = {
    fetchReadings: jest.fn().mockResolvedValue(dtos),
    fetchReadingById: jest.fn(async (id: string) => dtos.find((dto) => dto.id === id) ?? null),
    createReading: jest.fn(),
    updateReading: jest.fn(async (id, payload) => ({ ...makeDto({ id }), ...payload })),
    deleteReading: jest.fn().mockResolvedValue(undefined),
  };
  return dataSource;
};

describe('lecturas', () => {
  it('descarta los registros eliminados y convierte a entidades de dominio', async () => {
    const repository = new ReadingRepositoryImpl(
      makeDataSource([makeDto({ id: 'a' }), makeDto({ id: 'b', is_deleted: true })]),
    );
    const readings = await repository.getReadings();
    expect(readings.map((reading) => reading.id)).toEqual(['a']);
    expect(readings[0]).not.toHaveProperty('is_deleted');
    expect(readings[0]).toHaveProperty('startedOn', '2024-01-10');
  });

  it('reenvía la señal de cancelación al datasource', async () => {
    const dataSource = makeDataSource([]);
    const controller = new AbortController();
    await new ReadingRepositoryImpl(dataSource).getReadings({ signal: controller.signal });
    expect(dataSource.fetchReadings).toHaveBeenCalledWith(controller.signal);
  });

  it('getReadingById devuelve null si no existe o está eliminada', async () => {
    const repository = new ReadingRepositoryImpl(makeDataSource([makeDto({ id: 'b', is_deleted: true })]));
    await expect(repository.getReadingById('x')).resolves.toBeNull();
    await expect(repository.getReadingById('b')).resolves.toBeNull();
  });
});

describe('renameAuthor', () => {
  const dtos = [
    makeDto({ id: '1', author: 'Dick, Philip' }),
    makeDto({ id: '2', author: 'Dick, Philip' }),
    makeDto({ id: '3', author: 'Dick, Philip', is_deleted: true }),
    makeDto({ id: '4', author: 'Philip K. Dick' }),
  ];

  it('actualiza solo las lecturas activas con el texto exacto del nombre anterior', async () => {
    const dataSource = makeDataSource(dtos);
    const result = await new ReadingRepositoryImpl(dataSource).renameAuthor('Dick, Philip', 'Philip K. Dick');
    expect(result).toEqual({ updated: 2, failed: 0 });
    expect(dataSource.updateReading.mock.calls).toEqual([
      ['1', { author: 'Philip K. Dick' }],
      ['2', { author: 'Philip K. Dick' }],
    ]);
  });

  it('ante un fallo parcial termina el lote, cuenta los fallos y no revierte', async () => {
    const dataSource = makeDataSource(dtos);
    dataSource.updateReading
      .mockResolvedValueOnce(makeDto({ id: '1', author: 'Philip K. Dick' }))
      .mockRejectedValueOnce(new RepositoryError('network'));
    const result = await new ReadingRepositoryImpl(dataSource).renameAuthor('Dick, Philip', 'Philip K. Dick');
    expect(result).toEqual({ updated: 1, failed: 1 });
    expect(dataSource.updateReading).toHaveBeenCalledTimes(2);
  });

  it('reintentar es seguro: solo toca lo que todavía tiene el nombre anterior', async () => {
    const afterFirstAttempt = [
      makeDto({ id: '1', author: 'Philip K. Dick' }),
      makeDto({ id: '2', author: 'Dick, Philip' }),
    ];
    const dataSource = makeDataSource(afterFirstAttempt);
    const result = await new ReadingRepositoryImpl(dataSource).renameAuthor('Dick, Philip', 'Philip K. Dick');
    expect(result).toEqual({ updated: 1, failed: 0 });
    expect(dataSource.updateReading).toHaveBeenCalledTimes(1);
    expect(dataSource.updateReading).toHaveBeenCalledWith('2', { author: 'Philip K. Dick' });
  });

  it('si no se puede leer la lista, propaga el error sin modificar nada', async () => {
    const dataSource = makeDataSource([]);
    dataSource.fetchReadings.mockRejectedValue(new RepositoryError('timeout'));
    await expect(new ReadingRepositoryImpl(dataSource).renameAuthor('a', 'b')).rejects.toMatchObject({ kind: 'timeout' });
    expect(dataSource.updateReading).not.toHaveBeenCalled();
  });
});
