/**
 * @file src/domain/entities/readingRecord.ts
 * @description Capa de Dominio - Entidad de negocio pura para un registro de lectura.
 * Llamado por: Casos de uso, repositorios y presentación.
 * Fin: Tipado estricto y universal de la lectura de libros en la aplicación BookDog.
 */

export type ReadingFormat = 1 | 2; // 1 = Físico, 2 = Digital
export type ReadingLanguage = 'en' | 'es';
export type ReadingStatus = 'in_progress' | 'completed' | 'abandoned' | 'paused';

export interface ReadingRecord {
  id: string;
  title: string;
  author: string;
  format: ReadingFormat;
  language: ReadingLanguage;
  startedOn: string; // YYYY-MM-DD
  finishedOn: string | null; // YYYY-MM-DD o null
  readingStatus: ReadingStatus;
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
  ownerId: string;
  syncStatus: 'synced' | 'pending';
  isDeleted: boolean;
}
