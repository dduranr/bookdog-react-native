/**
 * @file src/data/dtos/ReadingDto.ts
 * @description Capa de Datos - Formas `snake_case` de una lectura tal como la entregan o reciben
 * la API FastAPI y (más adelante) SQLite.
 * Llamado por: Datasources, `readingMapper` y `ReadingRepositoryImpl`.
 * Fin: Aislar los nombres y campos de persistencia (`owner_id`, `is_deleted`, `sync_status`)
 * para que no lleguen a las entidades de dominio ni a la interfaz.
 */

import type { ReadingFormat } from '@/domain/constants/readingFormats';
import type { ReadingLanguage } from '@/domain/constants/readingLanguages';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';

export interface ReadingDto {
  id: string;
  title: string;
  author: string;
  format: ReadingFormat;
  language: ReadingLanguage;
  started_on: string;
  finished_on: string | null;
  reviewed_on: string | null;
  reading_status: ReadingStatus;
  created_at: string;
  updated_at: string;
  owner_id: string;
  is_deleted: boolean;
  sync_status?: 'synced' | 'pending'; // solo en SQLite local
}

/** Cuerpo de una petición de creación: el servidor asigna id, marcas de tiempo y campos de persistencia. */
export type ReadingCreatePayload = Pick<
  ReadingDto,
  | 'title'
  | 'author'
  | 'format'
  | 'language'
  | 'started_on'
  | 'finished_on'
  | 'reviewed_on'
  | 'reading_status'
>;

/** Cuerpo de una petición de edición: solo los campos que cambian. */
export type ReadingUpdatePayload = Partial<ReadingCreatePayload>;
