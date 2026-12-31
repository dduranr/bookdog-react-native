/**
 * @file src/data/data-sources/ApiReadingDataSource.ts
 * @description Capa de Datos - Datasource remoto que consume la API FastAPI de lecturas.
 * Llamado por: `ReadingRepositoryImpl` (a través de la interfaz `ReadingDataSource`).
 * Fin: Realizar las peticiones HTTP y devolver DTOs validados. La URL base se lee de la
 * variable `EXPO_PUBLIC_API_BASE_URL` (por ejemplo, `http://127.0.0.1:8000/api/v1` en `.env.development`).
 */

import { ReadingCreatePayload, ReadingDto, ReadingUpdatePayload } from '@/data/dtos/ReadingDto';
import { parseReadingDto, parseReadingDtoList } from '@/data/mappers/readingMapper';
import { RepositoryError } from '@/domain/errors/RepositoryError';
import { httpRequest } from './httpClient';
import { ReadingDataSource } from './ReadingDataSource';

export class ApiReadingDataSource implements ReadingDataSource {
  private readonly baseUrl: string;

  /**
   * @param baseUrl - URL base de la API; por defecto, la variable `EXPO_PUBLIC_API_BASE_URL`.
   * @throws Error si no hay URL configurada (error de configuración del desarrollador).
   */
  constructor(baseUrl: string | undefined = process.env.EXPO_PUBLIC_API_BASE_URL) {
    if (!baseUrl) {
      throw new Error('Falta la variable de entorno EXPO_PUBLIC_API_BASE_URL.');
    }
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  /**
   * Pide la lista de lecturas a la API.
   *
   * @param signal - Señal para cancelar la petición.
   * @returns Los DTOs validados.
   */
  async fetchReadings(signal?: AbortSignal): Promise<ReadingDto[]> {
    const data = await httpRequest(`${this.baseUrl}/readings`, { signal });
    return parseReadingDtoList(data);
  }

  /**
   * Pide una lectura a la API.
   *
   * @param id - Identificador de la lectura.
   * @param signal - Señal para cancelar la petición.
   * @returns El DTO validado, o `null` si la API responde que no existe.
   */
  async fetchReadingById(id: string, signal?: AbortSignal): Promise<ReadingDto | null> {
    try {
      const data = await httpRequest(`${this.baseUrl}/readings/${encodeURIComponent(id)}`, { signal });
      return parseReadingDto(data);
    } catch (error) {
      if (error instanceof RepositoryError && error.kind === 'not_found') return null;
      throw error;
    }
  }

  /**
   * Crea una lectura en la API.
   *
   * @param payload - Cuerpo de la petición.
   * @returns El DTO de la lectura creada.
   */
  async createReading(payload: ReadingCreatePayload): Promise<ReadingDto> {
    const data = await httpRequest(`${this.baseUrl}/readings`, { method: 'POST', body: payload });
    return parseReadingDto(data);
  }

  /**
   * Edita una lectura en la API.
   *
   * @param id - Identificador de la lectura.
   * @param payload - Solo los campos que cambian.
   * @returns El DTO de la lectura actualizada.
   */
  async updateReading(id: string, payload: ReadingUpdatePayload): Promise<ReadingDto> {
    const data = await httpRequest(`${this.baseUrl}/readings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
    return parseReadingDto(data);
  }

  /**
   * Elimina una lectura en la API (borrado lógico).
   *
   * @param id - Identificador de la lectura.
   */
  async deleteReading(id: string): Promise<void> {
    await httpRequest(`${this.baseUrl}/readings/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
}
