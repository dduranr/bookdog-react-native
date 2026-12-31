/**
 * @file src/di/container.ts
 * @description Capa de Composición - Único lugar donde se instancian las implementaciones concretas.
 * Llamado por: los hooks de `features/` y las rutas de `app/` (nadie más puede importarlo).
 * Fin: Ensamblar SQLite local, respaldo JSON y casos de uso listos para consumir.
 */

import { SqliteReadingDataSource } from '@/data/data-sources/SqliteReadingDataSource';
import { BackupRepositoryImpl } from '@/data/repositories/BackupRepositoryImpl';
import { ReadingRepositoryImpl } from '@/data/repositories/ReadingRepositoryImpl';
import { ComputeReadingMetricsUseCase } from '@/domain/use-cases/ComputeReadingMetricsUseCase';
import { CreateReadingUseCase } from '@/domain/use-cases/CreateReadingUseCase';
import { DeleteReadingUseCase } from '@/domain/use-cases/DeleteReadingUseCase';
import { ExportReadingsJsonUseCase } from '@/domain/use-cases/ExportReadingsJsonUseCase';
import { ImportReadingsJsonUseCase } from '@/domain/use-cases/ImportReadingsJsonUseCase';
import { ListReadingsUseCase } from '@/domain/use-cases/ListReadingsUseCase';
import { RenameAuthorUseCase } from '@/domain/use-cases/RenameAuthorUseCase';
import { UpdateReadingUseCase } from '@/domain/use-cases/UpdateReadingUseCase';
import * as Crypto from 'expo-crypto';

const sqliteDataSource = new SqliteReadingDataSource(() => Crypto.randomUUID());
const readingRepository = new ReadingRepositoryImpl(sqliteDataSource);
const backupRepository = new BackupRepositoryImpl();

export const listReadingsUseCase = new ListReadingsUseCase(readingRepository);
export const createReadingUseCase = new CreateReadingUseCase(readingRepository);
export const updateReadingUseCase = new UpdateReadingUseCase(readingRepository);
export const deleteReadingUseCase = new DeleteReadingUseCase(readingRepository);
export const renameAuthorUseCase = new RenameAuthorUseCase(readingRepository);
export const computeReadingMetricsUseCase = new ComputeReadingMetricsUseCase();
export const exportReadingsJsonUseCase = new ExportReadingsJsonUseCase(readingRepository, backupRepository);
export const importReadingsJsonUseCase = new ImportReadingsJsonUseCase(readingRepository, backupRepository);