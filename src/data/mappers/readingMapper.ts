/**
 * @file src/data/mappers/readingMapper.ts
 * @description Capa de Datos - Funciones puras que validan respuestas de la API y traducen entre
 * DTOs `snake_case` y entidades de dominio `camelCase`.
 * Llamado por: `ApiReadingDataSource` (validación) y `ReadingRepositoryImpl` (conversión).
 * Fin: Concentrar en un solo lugar toda conversión de nombres y toda validación de forma,
 * sin `any`, para que el resto de la aplicación solo vea entidades de dominio.
 */

import { ReadingCreatePayload, ReadingDto, ReadingUpdatePayload } from '@/data/dtos/ReadingDto';
import type { ReadingFormat } from '@/domain/constants/readingFormats';
import { READING_LANGUAGES } from '@/domain/constants/readingLanguages';
import type { ReadingStatus } from '@/domain/constants/readingStatuses';
import {
  NewReading,
  ReadingRecord,
  ReadingUpdate,
} from '@/domain/entities/ReadingRecord';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import { isCalendarDate } from '@/domain/rules/isCalendarDate';

/** Usuario único de la aplicación; es un detalle de persistencia, no de dominio. */
export const OWNER_ID = '1';

const FORMATS: readonly ReadingFormat[] = [1, 2];
const STATUSES: readonly ReadingStatus[] = ['in_progress', 'completed', 'abandoned', 'paused'];

type RawRecord = Record<string, unknown>;

const invalidField = (field: string): RepositoryError =>
  new RepositoryError('invalid_data', { message: `Campo inválido en la respuesta de la API: ${field}` });

const isRawRecord = (value: unknown): value is RawRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readId = (source: RawRecord): string => {
  const value = source.id;
  if (typeof value === 'string' && value !== '') return value;
  if (typeof value === 'number' && Number.isInteger(value)) return String(value);
  throw invalidField('id');
};

const readString = (source: RawRecord, field: string): string => {
  const value = source[field];
  if (typeof value !== 'string' || value === '') throw invalidField(field);
  return value;
};

const readDate = (source: RawRecord, field: string): string => {
  const value = source[field];
  if (typeof value !== 'string' || !isCalendarDate(value)) throw invalidField(field);
  return value;
};

/** Fecha opcional: ausente o `null` significan "sin fecha"; cualquier otro valor debe ser una fecha calendario real `YYYY-MM-DD`. */
const readNullableDate = (source: RawRecord, field: string): string | null => {
  const value = source[field];
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || !isCalendarDate(value)) throw invalidField(field);
  return value;
};

const readOneOf = <T extends string | number>(source: RawRecord, field: string, allowed: readonly T[]): T => {
  const value = source[field];
  const match = allowed.find((candidate) => candidate === value);
  if (match === undefined) throw invalidField(field);
  return match;
};

/**
 * Valida y tipa un registro de lectura recibido de la API.
 *
 * @param raw - Valor sin tipar (resultado de `JSON.parse`).
 * @returns El DTO validado.
 * @throws RepositoryError de tipo `invalid_data` si falta un campo o tiene un valor inesperado.
 */
export const parseReadingDto = (raw: unknown): ReadingDto => {
  if (!isRawRecord(raw)) throw invalidField('(registro)');

  const ownerId = raw.owner_id;
  const syncStatus = raw.sync_status;

  return {
    id: readId(raw),
    title: readString(raw, 'title'),
    author: readString(raw, 'author'),
    format: readOneOf(raw, 'format', FORMATS),
    language: readOneOf(raw, 'language', READING_LANGUAGES),
    started_on: readDate(raw, 'started_on'),
    finished_on: readNullableDate(raw, 'finished_on'),
    reviewed_on: readNullableDate(raw, 'reviewed_on'),
    reading_status: readOneOf(raw, 'reading_status', STATUSES),
    created_at: readString(raw, 'created_at'),
    updated_at: readString(raw, 'updated_at'),
    owner_id: typeof ownerId === 'string' || typeof ownerId === 'number' ? String(ownerId) : OWNER_ID,
    is_deleted: raw.is_deleted === true || raw.is_deleted === 1,
    sync_status: syncStatus === 'synced' || syncStatus === 'pending' ? syncStatus : undefined,
  };
};

/**
 * Valida y tipa una lista de lecturas recibida de la API.
 *
 * @param raw - Valor sin tipar (resultado de `JSON.parse`).
 * @returns Los DTOs validados.
 * @throws RepositoryError de tipo `invalid_data` si no es un arreglo o algún elemento es inválido.
 */
export const parseReadingDtoList = (raw: unknown): ReadingDto[] => {
  if (!Array.isArray(raw)) throw invalidField('(lista)');
  return raw.map(parseReadingDto);
};

/**
 * Convierte un DTO en entidad de dominio, descartando los campos de persistencia.
 *
 * @param dto - DTO validado.
 * @returns La entidad de dominio.
 */
export const toReading = (dto: ReadingDto): ReadingRecord => ({
  id: dto.id,
  title: dto.title,
  author: dto.author,
  format: dto.format,
  language: dto.language,
  startedOn: dto.started_on,
  finishedOn: dto.finished_on,
  reviewedOn: dto.reviewed_on,
  readingStatus: dto.reading_status,
  createdAt: dto.created_at,
  updatedAt: dto.updated_at,
});

/**
 * Construye el cuerpo de una petición de creación.
 *
 * @param reading - Datos de la nueva lectura.
 * @returns El cuerpo `snake_case`, sin campos que decide el servidor.
 */
export const toCreatePayload = (reading: NewReading): ReadingCreatePayload => ({
  title: reading.title,
  author: reading.author,
  format: reading.format,
  language: reading.language,
  started_on: reading.startedOn,
  finished_on: reading.finishedOn,
  reviewed_on: reading.reviewedOn,
  reading_status: reading.readingStatus,
});

/**
 * Construye el cuerpo de una petición de edición con solo los campos recibidos.
 * Un valor `null` se envía (sirve para borrar una fecha); `undefined` se omite.
 *
 * @param changes - Cambios solicitados.
 * @returns El cuerpo `snake_case` parcial.
 */
export const toUpdatePayload = (changes: ReadingUpdate): ReadingUpdatePayload => {
  const payload: ReadingUpdatePayload = {};
  if (changes.title !== undefined) payload.title = changes.title;
  if (changes.author !== undefined) payload.author = changes.author;
  if (changes.format !== undefined) payload.format = changes.format;
  if (changes.language !== undefined) payload.language = changes.language;
  if (changes.startedOn !== undefined) payload.started_on = changes.startedOn;
  if (changes.finishedOn !== undefined) payload.finished_on = changes.finishedOn;
  if (changes.reviewedOn !== undefined) payload.reviewed_on = changes.reviewedOn;
  if (changes.readingStatus !== undefined) payload.reading_status = changes.readingStatus;
  return payload;
};
