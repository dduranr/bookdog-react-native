/**
 * @file src/data/repositories/BackupRepositoryImpl.ts
 * @description Capa de Datos - Implementación de `BackupRepository` usando Expo FileSystem, Sharing y DocumentPicker.
 * Llamado por: `src/di/container.ts`.
 * Fin: Generar respaldos JSON versionados (`schemaVersion`, `exportedAt`, `readings`) y validar archivos importados en `camelCase` o `snake_case`.
 */

import { READING_FORMATS } from '@/domain/constants/readingFormats';
import { READING_LANGUAGES } from '@/domain/constants/readingLanguages';
import { READING_STATUSES } from '@/domain/constants/readingStatuses';
import { ReadingRecord } from '@/domain/entities/ReadingRecord';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import {
  BACKUP_SCHEMA_VERSION,
  BackupEnvelope,
  BackupRepository,
} from '@/domain/repositories/BackupRepository';
import { isCalendarDate } from '@/domain/rules/isCalendarDate';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

export interface BackupFileAdapter {
  isSharingAvailable(): Promise<boolean>;
  getCacheDirectory(): string | null;
  writeUtf8File(uri: string, content: string): Promise<void>;
  readUtf8File(uri: string): Promise<string>;
  shareFile(uri: string): Promise<void>;
  pickJsonFileUri(): Promise<string | null>;
}

const defaultFileAdapter: BackupFileAdapter = {
  isSharingAvailable: () => Sharing.isAvailableAsync(),
  getCacheDirectory: () => FileSystem.cacheDirectory ?? FileSystem.documentDirectory,
  writeUtf8File: (uri, content) =>
    FileSystem.writeAsStringAsync(uri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    }),

  async readUtf8File(uri: string) {
    let lastError: unknown;

    try {
      return await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
    } catch (err) {
      lastError = err;
    }

    const cacheDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
    if (cacheDir && uri.startsWith('content://')) {
      const normalizedDir = cacheDir.endsWith('/') ? cacheDir : `${cacheDir}/`;
      const tempUri = `${normalizedDir}bookdog-import-${Date.now()}.json`;
      try {
        await FileSystem.copyAsync({ from: uri, to: tempUri });
        return await FileSystem.readAsStringAsync(tempUri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      } catch (err) {
        lastError = err;
      } finally {
        await FileSystem.deleteAsync(tempUri, { idempotent: true }).catch(() => undefined);
      }
    }

    throw lastError ?? new Error(`No se pudo leer ${uri}`);
  },

  shareFile: (uri) =>
    Sharing.shareAsync(uri, {
      mimeType: 'application/json',
      dialogTitle: 'BookDog Backup',
      UTI: 'public.json',
    }),



  /**
   * Sobre copyToCacheDirectory: false
   * 
   * En teoría, true suele ser más cómodo usar TRUE porque evita lidiar con content:// en lecturas posteriores. En la práctica, en tu setup actual conviene mantener false respaldado por tu readUtf8File, por tres razones:
   *    1. Ya comprobaste que con true falla la importación en tu dispositivo de pruebas (Motorola Android 10), mientras que con false + fallback copyAsync a archivo temporal (borrado en finally) sí funciona.
   *    2. Evitas duplicar el trabajo de copia cuando el picker de Android 10 ya te da un URI legible.
   *    3. Si en el futuro migras a otro dispositivo o versión de Android y ves que false falla con algún proveedor (por ejemplo, Drive), puedes hacer un pequeño intento con copyToCacheDirectory: true o dejar false como predeterminado en Android 10.
  */
  async pickJsonFileUri() {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: false,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return null;
    }
    return result.assets[0].uri;
  },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const pickField = (raw: Record<string, unknown>, camelKey: string, snakeKey: string): unknown =>
  raw[camelKey] !== undefined ? raw[camelKey] : raw[snakeKey];

const normalizeUtcTimestamp = (value: unknown, fallbackIso: string): string => {
  if (typeof value !== 'string') return fallbackIso;
  const trimmed = value.trim();
  if (!trimmed) return fallbackIso;

  // Normaliza formatos de PostgreSQL como "2019-06-02 00:00:00+00" -> "2019-06-02T00:00:00Z"
  const pgNormalized =
    /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2}(?:\.\d+)?)\s*([+-]\d{2}(?::?\d{2})?|Z)$/i.test(
      trimmed,
    )
      ? trimmed.replace(/\s+/, 'T').replace(/\+00$/i, 'Z')
      : trimmed;

  const parsedMs = Date.parse(pgNormalized);
  if (Number.isNaN(parsedMs)) {
    return fallbackIso;
  }
  return new Date(parsedMs).toISOString();
};

const parseReadingRecord = (raw: unknown, fallbackIso: string): ReadingRecord | null => {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null;
  if (typeof raw.author !== 'string' || !raw.author.trim()) return null;

  const format = raw.format;
  const language = raw.language;
  const startedOn = pickField(raw, 'startedOn', 'started_on');
  const finishedOnRaw = pickField(raw, 'finishedOn', 'finished_on');
  const reviewedOnRaw = pickField(raw, 'reviewedOn', 'reviewed_on');
  const readingStatus = pickField(raw, 'readingStatus', 'reading_status');
  const createdAtRaw = pickField(raw, 'createdAt', 'created_at');
  const updatedAtRaw = pickField(raw, 'updatedAt', 'updated_at');

  if (!READING_FORMATS.includes(format as ReadingRecord['format'])) return null;
  if (!READING_LANGUAGES.includes(language as ReadingRecord['language'])) return null;
  if (typeof startedOn !== 'string' || !isCalendarDate(startedOn)) return null;

  const finishedOn = finishedOnRaw === undefined ? null : finishedOnRaw;
  if (finishedOn !== null && (typeof finishedOn !== 'string' || !isCalendarDate(finishedOn))) {
    return null;
  }

  const reviewedOn = reviewedOnRaw === undefined ? null : reviewedOnRaw;
  if (reviewedOn !== null && (typeof reviewedOn !== 'string' || !isCalendarDate(reviewedOn))) {
    return null;
  }

  if (!READING_STATUSES.includes(readingStatus as ReadingRecord['readingStatus'])) return null;

  return {
    id: raw.id,
    title: raw.title,
    author: raw.author,
    format: format as ReadingRecord['format'],
    language: language as ReadingRecord['language'],
    startedOn,
    finishedOn: finishedOn as string | null,
    reviewedOn: reviewedOn as string | null,
    readingStatus: readingStatus as ReadingRecord['readingStatus'],
    createdAt: normalizeUtcTimestamp(createdAtRaw, fallbackIso),
    updatedAt: normalizeUtcTimestamp(updatedAtRaw, fallbackIso),
  };
};

export class BackupRepositoryImpl implements BackupRepository {
  constructor(
    private readonly fileAdapter: BackupFileAdapter = defaultFileAdapter,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async shareBackup(readings: readonly ReadingRecord[]): Promise<void> {
    try {
      const canShare = await this.fileAdapter.isSharingAvailable();
      if (!canShare) {
        throw new RepositoryError('storage', {
          message: 'La función de compartir no está disponible en este dispositivo.',
        });
      }

      const exportedAt = this.now();
      const envelope: BackupEnvelope = {
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt,
        readings: [...readings],
      };

      const baseDir = this.fileAdapter.getCacheDirectory();
      if (!baseDir) {
        throw new RepositoryError('storage', {
          message: 'No hay directorio local disponible para escribir el respaldo.',
        });
      }

      const normalizedDir = baseDir.endsWith('/') ? baseDir : `${baseDir}/`;
      const fileName = `bookdog-backup-${exportedAt.slice(0, 10)}.json`;
      const uri = `${normalizedDir}${fileName}`;

      await this.fileAdapter.writeUtf8File(uri, JSON.stringify(envelope, null, 2));
      await this.fileAdapter.shareFile(uri);
    } catch (cause) {
      if (cause instanceof RepositoryError) throw cause;
      throw new RepositoryError('storage', { message: 'Error al exportar respaldo JSON', cause });
    }
  }

  async pickAndReadBackup(): Promise<{ readings: ReadingRecord[]; invalid: number } | null> {
    const uri = await this.fileAdapter.pickJsonFileUri();
    if (!uri) {
      return null;
    }

    let content: string;
    try {
      content = await this.fileAdapter.readUtf8File(uri);
    } catch (cause) {
      throw new RepositoryError('storage', {
        message: 'No se pudo leer el archivo JSON de respaldo',
        cause,
      });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch (cause) {
      throw new RepositoryError('invalid_data', {
        message: 'El archivo de respaldo no contiene JSON válido.',
        cause,
      });
    }

    if (
      !isRecord(parsed) ||
      parsed.schemaVersion !== BACKUP_SCHEMA_VERSION ||
      !Array.isArray(parsed.readings)
    ) {
      throw new RepositoryError('invalid_data', {
        message: 'Formato de respaldo JSON inválido o versión incompatible.',
      });
    }

    const fallbackIso = this.now();
    const validReadings: ReadingRecord[] = [];
    let invalid = 0;

    for (const item of parsed.readings) {
      const record = parseReadingRecord(item, fallbackIso);
      if (record) {
        validReadings.push(record);
      } else {
        invalid += 1;
      }
    }

    return { readings: validReadings, invalid };
  }
}