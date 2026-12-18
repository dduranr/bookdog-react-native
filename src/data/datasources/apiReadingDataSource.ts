/**
 * @file src/data/datasources/apiReadingDataSource.ts
 * @description Capa de Datos - Datasource remoto para consumir la API FastAPI de PostgreSQL.
 * Llamado por: ReadingRepositoryImpl.
 * Fin: Realizar peticiones HTTP contra el backend FastAPI (`http://127.0.0.1:8000/api/v1/readings`).
 */

import { ReadingRecord } from '../../domain/entities/readingRecord';

const API_BASE_URL = 'http://127.0.0.1:8000/api/v1';

export class ApiReadingDataSource {
  async fetchReadings(): Promise<ReadingRecord[]> {
    const response = await fetch(`${API_BASE_URL}/readings`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
    const data = await response.json();
    return data.map((item: any) => ({
      id: String(item.id),
      title: item.title,
      author: item.author,
      format: item.format,
      language: item.language,
      startedOn: item.started_on,
      finishedOn: item.finished_on || null,
      readingStatus: item.reading_status,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      ownerId: String(item.owner_id || '1'),
      syncStatus: item.sync_status || 'synced',
      isDeleted: Boolean(item.is_deleted),
    }));
  }

  async fetchReadingById(id: string): Promise<ReadingRecord | null> {
    const response = await fetch(`${API_BASE_URL}/readings/${id}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
    const item = await response.json();
    return {
      id: String(item.id),
      title: item.title,
      author: item.author,
      format: item.format,
      language: item.language,
      startedOn: item.started_on,
      finishedOn: item.finished_on || null,
      readingStatus: item.reading_status,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      ownerId: String(item.owner_id || '1'),
      syncStatus: item.sync_status || 'synced',
      isDeleted: Boolean(item.is_deleted),
    };
  }

  async createReading(reading: Omit<ReadingRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ReadingRecord> {
    const payload = {
      title: reading.title,
      author: reading.author,
      format: reading.format,
      language: reading.language,
      started_on: reading.startedOn,
      finished_on: reading.finishedOn || null,
      reading_status: reading.readingStatus,
      owner_id: reading.ownerId,
      sync_status: reading.syncStatus,
      is_deleted: reading.isDeleted,
    };
    const response = await fetch(`${API_BASE_URL}/readings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
    const item = await response.json();
    return {
      id: String(item.id),
      title: item.title,
      author: item.author,
      format: item.format,
      language: item.language,
      startedOn: item.started_on,
      finishedOn: item.finished_on || null,
      readingStatus: item.reading_status,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      ownerId: String(item.owner_id || '1'),
      syncStatus: item.sync_status || 'synced',
      isDeleted: Boolean(item.is_deleted),
    };
  }

  async updateReading(id: string, reading: Partial<ReadingRecord>): Promise<ReadingRecord> {
    const payload: any = {};
    if (reading.title !== undefined) payload.title = reading.title;
    if (reading.author !== undefined) payload.author = reading.author;
    if (reading.format !== undefined) payload.format = reading.format;
    if (reading.language !== undefined) payload.language = reading.language;
    if (reading.startedOn !== undefined) payload.started_on = reading.startedOn;
    if (reading.finishedOn !== undefined) payload.finished_on = reading.finishedOn;
    if (reading.readingStatus !== undefined) payload.reading_status = reading.readingStatus;
    if (reading.syncStatus !== undefined) payload.sync_status = reading.syncStatus;
    if (reading.isDeleted !== undefined) payload.is_deleted = reading.isDeleted;

    const response = await fetch(`${API_BASE_URL}/readings/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
    const item = await response.json();
    return {
      id: String(item.id),
      title: item.title,
      author: item.author,
      format: item.format,
      language: item.language,
      startedOn: item.started_on,
      finishedOn: item.finished_on || null,
      readingStatus: item.reading_status,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      ownerId: String(item.owner_id || '1'),
      syncStatus: item.sync_status || 'synced',
      isDeleted: Boolean(item.is_deleted),
    };
  }

  async deleteReading(id: string): Promise<boolean> {
    const response = await fetch(`${API_BASE_URL}/readings/${id}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' },
    });
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
    return true;
  }
}
