/**
 * @file src/data/data-sources/SqliteReadingDataSource.ts
 * @description Capa de Datos - Datasource local sobre `expo-sqlite` (fuente de verdad en Fase 7+).
 * Llamado por: `ReadingRepositoryImpl` (ensamblado en `src/di/container.ts`).
 * Fin: Persistir lecturas en SQLite con migraciones versionadas vía `PRAGMA user_version` y borrado lógico.
 */

import { ReadingCreatePayload, ReadingDto, ReadingUpdatePayload } from '@/data/dtos/ReadingDto';
import { OWNER_ID } from '@/data/mappers/readingMapper';
import { READING_FORMATS } from '@/domain/constants/readingFormats';
import { READING_LANGUAGES } from '@/domain/constants/readingLanguages';
import { READING_STATUSES } from '@/domain/constants/readingStatuses';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import * as SQLite from 'expo-sqlite';
import { ReadingDataSource } from './ReadingDataSource';

const DB_NAME = 'bookdog.db';
const DB_VERSION = 1;

interface ReadingRow {
  id: string;
  title: string;
  author: string;
  format: number;
  language: string;
  started_on: string;
  finished_on: string | null;
  reviewed_on: string | null;
  reading_status: string;
  created_at: string;
  updated_at: string;
  owner_id: string;
  is_deleted: number;
  sync_status: string;
}

const isFormat = (value: number): value is ReadingDto['format'] =>
  READING_FORMATS.some((item) => item === value);

const isLanguage = (value: string): value is ReadingDto['language'] =>
  READING_LANGUAGES.some((item) => item === value);

const isStatus = (value: string): value is ReadingDto['reading_status'] =>
  READING_STATUSES.some((item) => item === value);

const rowToDto = (row: ReadingRow): ReadingDto => {
  if (!isFormat(row.format)) {
    throw new RepositoryError('invalid_data', {
      message: `Formato inválido en SQLite: ${row.format}`,
    });
  }
  if (!isLanguage(row.language)) {
    throw new RepositoryError('invalid_data', {
      message: `Idioma inválido en SQLite: ${row.language}`,
    });
  }
  if (!isStatus(row.reading_status)) {
    throw new RepositoryError('invalid_data', {
      message: `Estado inválido en SQLite: ${row.reading_status}`,
    });
  }

  return {
    id: row.id,
    title: row.title,
    author: row.author,
    format: row.format,
    language: row.language,
    started_on: row.started_on,
    finished_on: row.finished_on,
    reviewed_on: row.reviewed_on,
    reading_status: row.reading_status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    owner_id: row.owner_id,
    is_deleted: row.is_deleted === 1,
    sync_status: row.sync_status === 'synced' ? 'synced' : 'pending',
  };
};

export class SqliteReadingDataSource implements ReadingDataSource {
  private dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

  constructor(
    private readonly generateId: () => string,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  private async getDb(): Promise<SQLite.SQLiteDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = this.openAndMigrate();
    }
    return this.dbPromise;
  }

  private async openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
    try {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      const currentVersion = row?.user_version ?? 0;

      if (currentVersion < 1) {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS readings (
            id TEXT PRIMARY KEY NOT NULL,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            format INTEGER NOT NULL CHECK (format IN (1, 2)),
            language TEXT NOT NULL,
            started_on TEXT NOT NULL,
            finished_on TEXT,
            reviewed_on TEXT,
            reading_status TEXT NOT NULL DEFAULT 'in_progress' CHECK (reading_status IN ('in_progress', 'completed', 'abandoned', 'paused')),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            owner_id TEXT NOT NULL DEFAULT '1',
            sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('synced', 'pending')),
            is_deleted INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1))
          );

          CREATE TABLE IF NOT EXISTS sync_metadata (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            last_synced_at TEXT,
            last_sync_summary TEXT
          );

          PRAGMA user_version = ${DB_VERSION};
        `);
      }

      return db;
    } catch (cause) {
      this.dbPromise = null;
      throw new RepositoryError('storage', {
        message: 'No se pudo abrir o migrar la base de datos SQLite local',
        cause,
      });
    }
  }

  async fetchReadings(_signal?: AbortSignal): Promise<ReadingDto[]> {
    try {
      const db = await this.getDb();
      const rows = await db.getAllAsync<ReadingRow>(
        'SELECT * FROM readings WHERE is_deleted = 0 ORDER BY started_on DESC, created_at DESC',
      );
      return rows.map(rowToDto);
    } catch (cause) {
      if (cause instanceof RepositoryError) throw cause;
      throw new RepositoryError('storage', { message: 'Error leyendo lecturas en SQLite', cause });
    }
  }

  async fetchReadingById(id: string, _signal?: AbortSignal): Promise<ReadingDto | null> {
    try {
      const db = await this.getDb();
      const row = await db.getFirstAsync<ReadingRow>(
        'SELECT * FROM readings WHERE id = ? AND is_deleted = 0',
        [id],
      );
      return row ? rowToDto(row) : null;
    } catch (cause) {
      if (cause instanceof RepositoryError) throw cause;
      throw new RepositoryError('storage', { message: 'Error consultando lectura en SQLite', cause });
    }
  }

  async createReading(payload: ReadingCreatePayload): Promise<ReadingDto> {
    try {
      const db = await this.getDb();
      const id = this.generateId();
      const timestamp = this.now();

      await db.runAsync(
        `INSERT INTO readings (
          id, title, author, format, language, started_on, finished_on, reviewed_on,
          reading_status, created_at, updated_at, owner_id, sync_status, is_deleted
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0)`,
        [
          id,
          payload.title,
          payload.author,
          payload.format,
          payload.language,
          payload.started_on,
          payload.finished_on,
          payload.reviewed_on,
          payload.reading_status,
          timestamp,
          timestamp,
          OWNER_ID,
        ],
      );

      return {
        id,
        ...payload,
        created_at: timestamp,
        updated_at: timestamp,
        owner_id: OWNER_ID,
        is_deleted: false,
        sync_status: 'pending',
      };
    } catch (cause) {
      if (cause instanceof RepositoryError) throw cause;
      throw new RepositoryError('storage', { message: 'Error creando lectura en SQLite', cause });
    }
  }

  async updateReading(id: string, payload: ReadingUpdatePayload): Promise<ReadingDto> {
    try {
      const current = await this.fetchReadingById(id);
      if (!current) {
        throw new RepositoryError('not_found', { message: `Lectura no encontrada: ${id}` });
      }

      const db = await this.getDb();
      const updatedAt = this.now();
      const next: ReadingDto = {
        ...current,
        ...payload,
        updated_at: updatedAt,
        sync_status: 'pending',
      };

      await db.runAsync(
        `UPDATE readings SET
          title = ?, author = ?, format = ?, language = ?, started_on = ?, finished_on = ?,
          reviewed_on = ?, reading_status = ?, updated_at = ?, sync_status = 'pending'
        WHERE id = ? AND is_deleted = 0`,
        [
          next.title,
          next.author,
          next.format,
          next.language,
          next.started_on,
          next.finished_on,
          next.reviewed_on,
          next.reading_status,
          next.updated_at,
          id,
        ],
      );

      return next;
    } catch (cause) {
      if (cause instanceof RepositoryError) throw cause;
      throw new RepositoryError('storage', { message: 'Error actualizando lectura en SQLite', cause });
    }
  }

  async deleteReading(id: string): Promise<void> {
    try {
      const db = await this.getDb();
      const updatedAt = this.now();
      const result = await db.runAsync(
        `UPDATE readings SET is_deleted = 1, updated_at = ?, sync_status = 'pending' WHERE id = ? AND is_deleted = 0`,
        [updatedAt, id],
      );
      if (result.changes === 0) {
        throw new RepositoryError('not_found', { message: `Lectura no encontrada: ${id}` });
      }
    } catch (cause) {
      if (cause instanceof RepositoryError) throw cause;
      throw new RepositoryError('storage', { message: 'Error eliminando lectura en SQLite', cause });
    }
  }
}