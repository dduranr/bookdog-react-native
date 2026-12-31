/**
 * @file src/domain/use-cases/readingUseCases.test.ts
 * @description Capa de Dominio - Pruebas unitarias de los casos de uso de lecturas, con un repositorio falso.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar la limpieza de textos, la validación de consistencia y el reparto de responsabilidades
 * entre casos de uso y repositorio.
 */

import { NewReading, ReadingRecord } from '@/domain/entities/ReadingRecord';
import { ReadingValidationError } from '@/domain/errors/ReadingValidationError';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import { ReadingRepository } from '@/domain/repositories/ReadingRepository';
import { CreateReadingUseCase } from './CreateReadingUseCase';
import { DeleteReadingUseCase } from './DeleteReadingUseCase';
import { ListReadingsUseCase } from './ListReadingsUseCase';
import { RenameAuthorUseCase } from './RenameAuthorUseCase';
import { UpdateReadingUseCase } from './UpdateReadingUseCase';

const makeReading = (overrides: Partial<ReadingRecord> = {}): ReadingRecord => ({
  id: 'id-1',
  title: 'Ubik',
  author: 'Philip K. Dick',
  format: 1,
  language: 'en',
  startedOn: '2024-01-10',
  finishedOn: null,
  reviewedOn: null,
  readingStatus: 'in_progress',
  createdAt: '2024-01-10T00:00:00.000Z',
  updatedAt: '2024-01-10T00:00:00.000Z',
  ...overrides,
});

const makeRepository = (existing: ReadingRecord | null = makeReading()) => {
  const repository: jest.Mocked<ReadingRepository> = {
    getReadings: jest.fn().mockResolvedValue(existing ? [existing] : []),
    getReadingById: jest.fn().mockResolvedValue(existing),
    createReading: jest.fn(async (reading: NewReading) => makeReading({ ...reading })),
    updateReading: jest.fn(async (_id, changes) => makeReading({ ...existing, ...changes })),
    deleteReading: jest.fn().mockResolvedValue(undefined),
    renameAuthor: jest.fn().mockResolvedValue({ updated: 2, failed: 0 }),
  };
  return repository;
};

const newReading: NewReading = {
  title: '  Ubik  ',
  author: ' Philip   K. Dick ',
  format: 1,
  language: 'en',
  startedOn: '2024-01-10',
  finishedOn: null,
  reviewedOn: null,
  readingStatus: 'in_progress',
};

const failureOf = async (promise: Promise<unknown>): Promise<unknown> => {
  try {
    await promise;
    return null;
  } catch (error) {
    return error;
  }
};

describe('ListReadingsUseCase', () => {
  it('entrega las lecturas del repositorio y reenvía la señal de cancelación', async () => {
    const repository = makeRepository();
    const controller = new AbortController();
    const result = await new ListReadingsUseCase(repository).execute({ signal: controller.signal });
    expect(result).toHaveLength(1);
    expect(repository.getReadings).toHaveBeenCalledWith({ signal: controller.signal });
  });
});

describe('CreateReadingUseCase', () => {
  it('limpia título y autor antes de guardar', async () => {
    const repository = makeRepository();
    await new CreateReadingUseCase(repository).execute(newReading);
    expect(repository.createReading).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Ubik', author: 'Philip K. Dick' }),
    );
  });

  it('rechaza una lectura inválida sin llamar al repositorio', async () => {
    const repository = makeRepository();
    const error = await failureOf(
      new CreateReadingUseCase(repository).execute({ ...newReading, readingStatus: 'completed' }),
    );
    expect(error).toBeInstanceOf(ReadingValidationError);
    expect((error as ReadingValidationError).issues).toEqual(['completed_requires_finished_on']);
    expect(repository.createReading).not.toHaveBeenCalled();
  });

  it('rechaza un título que queda vacío tras limpiar', async () => {
    const error = await failureOf(new CreateReadingUseCase(makeRepository()).execute({ ...newReading, title: '   ' }));
    expect((error as ReadingValidationError).issues).toEqual(['title_required']);
  });
});

describe('UpdateReadingUseCase', () => {
  it('cerrar una lectura exige estado completed junto con la fecha de término', async () => {
    const repository = makeRepository();
    const useCase = new UpdateReadingUseCase(repository);

    const error = await failureOf(useCase.execute('id-1', { finishedOn: '2024-02-01' }));
    expect((error as ReadingValidationError).issues).toEqual(['finished_on_requires_completed']);
    expect(repository.updateReading).not.toHaveBeenCalled();

    await useCase.execute('id-1', { finishedOn: '2024-02-01', readingStatus: 'completed' });
    expect(repository.updateReading).toHaveBeenCalledWith('id-1', {
      finishedOn: '2024-02-01',
      readingStatus: 'completed',
    });
  });

  it('"mantener en curso" guarda reviewedOn sin tocar lo demás', async () => {
    const repository = makeRepository();
    await new UpdateReadingUseCase(repository).execute('id-1', { reviewedOn: '2024-04-01' });
    expect(repository.updateReading).toHaveBeenCalledWith('id-1', { reviewedOn: '2024-04-01' });
  });

  it('permite borrar la fecha de término con null al volver a abrir una lectura', async () => {
    const repository = makeRepository(makeReading({ readingStatus: 'completed', finishedOn: '2024-02-01' }));
    await new UpdateReadingUseCase(repository).execute('id-1', { finishedOn: null, readingStatus: 'in_progress' });
    expect(repository.updateReading).toHaveBeenCalledWith('id-1', { finishedOn: null, readingStatus: 'in_progress' });
  });

  it('limpia el título editado', async () => {
    const repository = makeRepository();
    await new UpdateReadingUseCase(repository).execute('id-1', { title: '  Valis  ' });
    expect(repository.updateReading).toHaveBeenCalledWith('id-1', { title: 'Valis' });
  });

  it('lanza not_found si la lectura no existe', async () => {
    const error = await failureOf(new UpdateReadingUseCase(makeRepository(null)).execute('x', { title: 'Valis' }));
    expect(error).toBeInstanceOf(RepositoryError);
    expect((error as RepositoryError).kind).toBe('not_found');
  });
});

describe('DeleteReadingUseCase', () => {
  it('delega la eliminación en el repositorio', async () => {
    const repository = makeRepository();
    await new DeleteReadingUseCase(repository).execute('id-1');
    expect(repository.deleteReading).toHaveBeenCalledWith('id-1');
  });
});

describe('RenameAuthorUseCase', () => {
  it('limpia el nombre nuevo y delega en el repositorio', async () => {
    const repository = makeRepository();
    const result = await new RenameAuthorUseCase(repository).execute('Dick, Philip', '  Philip K.   Dick ');
    expect(repository.renameAuthor).toHaveBeenCalledWith('Dick, Philip', 'Philip K. Dick');
    expect(result).toEqual({ updated: 2, failed: 0 });
  });

  it('no hace nada si el nombre no cambia', async () => {
    const repository = makeRepository();
    const result = await new RenameAuthorUseCase(repository).execute('Philip K. Dick', ' Philip K. Dick ');
    expect(result).toEqual({ updated: 0, failed: 0 });
    expect(repository.renameAuthor).not.toHaveBeenCalled();
  });

  it('rechaza un nombre vacío', async () => {
    const error = await failureOf(new RenameAuthorUseCase(makeRepository()).execute('Philip K. Dick', '   '));
    expect(error).toBeInstanceOf(ReadingValidationError);
    expect((error as ReadingValidationError).issues).toEqual(['author_required']);
  });
});
