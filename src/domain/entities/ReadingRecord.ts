/**
 * @file src/domain/entities/ReadingRecord.ts
 * @description Capa de Dominio - Entidad de negocio pura para un registro de lectura.
 * Llamado por: Casos de uso, repositorios, mappers de la capa de datos y funcionalidades de interfaz.
 * Fin: Tipado estricto y universal de la lectura de libros en BookDog. Solo contiene campos
 * de negocio: los campos de sincronización y persistencia (`sync_status`, `is_deleted`,
 * `owner_id`) viven en la capa de datos.
 */

import type { ReadingFormat } from '@/domain/constants/readingFormats';
import type { ReadingLanguage } from '@/domain/constants/readingLanguages';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';

export interface ReadingRecord {
  id: string; // UUID
  title: string;
  author: string;
  format: ReadingFormat;
  language: ReadingLanguage;
  startedOn: string; // YYYY-MM-DD (fecha calendario, sin zona horaria)
  finishedOn: string | null; // YYYY-MM-DD o null si la lectura sigue abierta
  reviewedOn: string | null; // YYYY-MM-DD o null: última decisión de "mantener en curso"
  readingStatus: ReadingStatus; // estado guardado, decidido por el usuario
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
}

/** Datos necesarios para crear una lectura; el id y las marcas de tiempo los asigna quien persiste. */
export type NewReading = Omit<ReadingRecord, 'id' | 'createdAt' | 'updatedAt'>;

/** Cambios permitidos al editar una lectura (nunca `id` ni marcas de tiempo). */
export type ReadingUpdate = Partial<NewReading>;
