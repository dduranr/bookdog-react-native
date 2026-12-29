/**
 * @file src/di/container.ts
 * @description Capa de Composición - Único lugar donde se instancian las implementaciones concretas.
 * Llamado por: los hooks de `features/` y las rutas de `app/` (nadie más puede importarlo).
 * Fin: Ensamblar datasource, repositorio y casos de uso, y exponer SOLO los casos de uso ya
 * construidos. En la fase 7 el cambio a SQLite consiste en sustituir el datasource de esta línea.
 */

import { ApiReadingDataSource } from '@/data/data-sources/ApiReadingDataSource';
import { ReadingRepositoryImpl } from '@/data/repositories/ReadingRepositoryImpl';
import { ComputeReadingMetricsUseCase } from '@/domain/use-cases/ComputeReadingMetricsUseCase';
import { CreateReadingUseCase } from '@/domain/use-cases/CreateReadingUseCase';
import { DeleteReadingUseCase } from '@/domain/use-cases/DeleteReadingUseCase';
import { ListReadingsUseCase } from '@/domain/use-cases/ListReadingsUseCase';
import { RenameAuthorUseCase } from '@/domain/use-cases/RenameAuthorUseCase';
import { UpdateReadingUseCase } from '@/domain/use-cases/UpdateReadingUseCase';

const readingRepository = new ReadingRepositoryImpl(new ApiReadingDataSource());

export const listReadingsUseCase = new ListReadingsUseCase(readingRepository);
export const createReadingUseCase = new CreateReadingUseCase(readingRepository);
export const updateReadingUseCase = new UpdateReadingUseCase(readingRepository);
export const deleteReadingUseCase = new DeleteReadingUseCase(readingRepository);
export const renameAuthorUseCase = new RenameAuthorUseCase(readingRepository);
export const computeReadingMetricsUseCase = new ComputeReadingMetricsUseCase();
