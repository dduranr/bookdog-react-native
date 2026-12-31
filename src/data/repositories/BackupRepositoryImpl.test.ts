/**
 * @file src/data/repositories/BackupRepositoryImpl.test.ts
 * @description Capa de Datos - Pruebas unitarias de `BackupRepositoryImpl`.
 * Llamado por: Jest (`npm test`).
 * Fin: Verificar exportación con sobre versionado, errores de almacenamiento e importación/validación JSON en camelCase y snake_case.
 */

import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import { BACKUP_SCHEMA_VERSION, BackupEnvelope } from '@/domain/repositories/BackupRepository';
import { BackupFileAdapter, BackupRepositoryImpl } from './BackupRepositoryImpl';

const sampleReading: ReadingRecord = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Ubik',
  author: 'Philip K. Dick',
  format: 1,
  language: 'en',
  startedOn: '2026-01-10',
  finishedOn: '2026-01-25',
  reviewedOn: null,
  readingStatus: 'completed',
  createdAt: '2026-01-10T00:00:00.000Z',
  updatedAt: '2026-01-25T00:00:00.000Z',
};

const createAdapter = (overrides: Partial<BackupFileAdapter> = {}): BackupFileAdapter => ({
  isSharingAvailable: jest.fn().mockResolvedValue(true),
  getCacheDirectory: jest.fn().mockReturnValue('/cache/'),
  writeUtf8File: jest.fn().mockResolvedValue(undefined),
  readUtf8File: jest.fn().mockResolvedValue('{}'),
  shareFile: jest.fn().mockResolvedValue(undefined),
  pickJsonFileUri: jest.fn().mockResolvedValue(null),
  ...overrides,
});

describe('BackupRepositoryImpl - shareBackup', () => {
  it('escribe el sobre JSON versionado y abre la hoja de compartir', async () => {
    const adapter = createAdapter();
    const repo = new BackupRepositoryImpl(adapter, () => '2026-12-31T16:00:00.000Z');

    await repo.shareBackup([sampleReading]);

    expect(adapter.writeUtf8File).toHaveBeenCalledTimes(1);
    const [uri, rawJson] = (adapter.writeUtf8File as jest.Mock).mock.calls[0] as [string, string];
    expect(uri).toBe('/cache/bookdog-backup-2026-12-31.json');

    const envelope = JSON.parse(rawJson) as BackupEnvelope;
    expect(envelope.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(envelope.exportedAt).toBe('2026-12-31T16:00:00.000Z');
    expect(envelope.readings).toEqual([sampleReading]);
    expect(adapter.shareFile).toHaveBeenCalledWith(uri);
  });

  it('lanza RepositoryError(storage) cuando compartir no está disponible', async () => {
    const adapter = createAdapter({
      isSharingAvailable: jest.fn().mockResolvedValue(false),
    });
    const repo = new BackupRepositoryImpl(adapter);

    await expect(repo.shareBackup([sampleReading])).rejects.toMatchObject({
      kind: 'storage',
    });
    expect(adapter.writeUtf8File).not.toHaveBeenCalled();
  });

  it('lanza RepositoryError(storage) cuando no hay directorio de caché', async () => {
    const adapter = createAdapter({
      getCacheDirectory: jest.fn().mockReturnValue(null),
    });
    const repo = new BackupRepositoryImpl(adapter);

    await expect(repo.shareBackup([sampleReading])).rejects.toMatchObject({
      kind: 'storage',
    });
  });
});

describe('BackupRepositoryImpl - pickAndReadBackup', () => {
  it('devuelve null si el usuario cancela el selector', async () => {
    const adapter = createAdapter({
      pickJsonFileUri: jest.fn().mockResolvedValue(null),
    });
    const repo = new BackupRepositoryImpl(adapter);

    await expect(repo.pickAndReadBackup()).resolves.toBeNull();
  });

  it('acepta registros en snake_case con timestamps de PostgreSQL y reviewed_on omitido', async () => {
    const legacyPayload = JSON.stringify({
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: '2026-12-31T12:00:20.332Z',
      readings: [
        {
          id: '1',
          title: 'El Corán',
          author: 'Mahoma',
          format: 1,
          language: 'es',
          started_on: '2019-06-02',
          finished_on: '2020-08-04',
          reading_status: 'completed',
          created_at: '2019-06-02 00:00:00+00',
          updated_at: '2024-05-14 01:37:27+00',
        },
      ],
    });
    const adapter = createAdapter({
      pickJsonFileUri: jest.fn().mockResolvedValue('/cache/legacy.json'),
      readUtf8File: jest.fn().mockResolvedValue(legacyPayload),
    });
    const repo = new BackupRepositoryImpl(adapter, () => '2026-12-31T16:00:00.000Z');

    const result = await repo.pickAndReadBackup();
    expect(result).toEqual({
      invalid: 0,
      readings: [
        {
          id: '1',
          title: 'El Corán',
          author: 'Mahoma',
          format: 1,
          language: 'es',
          startedOn: '2019-06-02',
          finishedOn: '2020-08-04',
          reviewedOn: null,
          readingStatus: 'completed',
          createdAt: '2019-06-02T00:00:00.000Z',
          updatedAt: '2024-05-14T01:37:27.000Z',
        },
      ],
    });
  });

  it('separa lecturas válidas e inválidas conservando el id', async () => {
    const invalidRecord = {
      ...sampleReading,
      id: '22222222-2222-4222-8222-222222222222',
      language: 'xx',
    };
    const rawPayload = JSON.stringify({
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: '2026-12-31T16:00:00.000Z',
      readings: [sampleReading, invalidRecord],
    });
    const adapter = createAdapter({
      pickJsonFileUri: jest.fn().mockResolvedValue('/cache/backup.json'),
      readUtf8File: jest.fn().mockResolvedValue(rawPayload),
    });
    const repo = new BackupRepositoryImpl(adapter, () => '2026-12-31T16:00:00.000Z');

    const result = await repo.pickAndReadBackup();
    expect(result).toEqual({
      readings: [sampleReading],
      invalid: 1,
    });
  });

  it('lanza RepositoryError(invalid_data) si schemaVersion no coincide', async () => {
    const adapter = createAdapter({
      pickJsonFileUri: jest.fn().mockResolvedValue('/cache/backup.json'),
      readUtf8File: jest.fn().mockResolvedValue(
        JSON.stringify({ schemaVersion: 999, exportedAt: '2026-12-31T16:00:00.000Z', readings: [] }),
      ),
    });
    const repo = new BackupRepositoryImpl(adapter);

    await expect(repo.pickAndReadBackup()).rejects.toBeInstanceOf(RepositoryError);
    await expect(repo.pickAndReadBackup()).rejects.toMatchObject({ kind: 'invalid_data' });
  });

  it('lanza RepositoryError(invalid_data) ante JSON malformado', async () => {
    const adapter = createAdapter({
      pickJsonFileUri: jest.fn().mockResolvedValue('/cache/backup.json'),
      readUtf8File: jest.fn().mockResolvedValue('{not-json'),
    });
    const repo = new BackupRepositoryImpl(adapter);

    await expect(repo.pickAndReadBackup()).rejects.toMatchObject({ kind: 'invalid_data' });
  });

  it('lanza RepositoryError(storage) si falla la lectura del archivo', async () => {
    const adapter = createAdapter({
      pickJsonFileUri: jest.fn().mockResolvedValue('/cache/backup.json'),
      readUtf8File: jest.fn().mockRejectedValue(new Error('EACCES')),
    });
    const repo = new BackupRepositoryImpl(adapter);

    await expect(repo.pickAndReadBackup()).rejects.toMatchObject({ kind: 'storage' });
  });
});