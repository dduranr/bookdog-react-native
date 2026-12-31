/**
 * @file src/data/data-sources/httpClient.ts
 * @description Capa de Datos - Cliente HTTP mínimo sobre `fetch` con tiempo límite, cancelación,
 * inyección automática de `Authorization: Bearer` y errores tipados.
 * Llamado por: Datasources remotos (`ApiReadingDataSource`, y más adelante `RemoteSyncDataSource`).
 * Fin: Que ninguna petición quede colgada, que pueda cancelarse, que incluya el token Bearer
 * cuando exista (sin sobrescribir cabeceras explícitas) y que todo fallo llegue como `RepositoryError`.
 */

import { RepositoryError, RepositoryErrorKind } from '@/domain/errors/RepositoryError';
import { getApiSecretToken } from './secureTokenStore';

/** Tiempo límite por defecto de las peticiones de CRUD. La sincronización usa uno mayor. */
export const API_TIMEOUT_MS = 10_000;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface HttpRequestOptions {
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown; // se serializa como JSON
  signal?: AbortSignal; // cancelación pedida por quien llama
  timeoutMs?: number;
  /** Permite desactivar la inyección automática de Bearer en pruebas o endpoints públicos. */
  skipAuth?: boolean;
  /** Inyector opcional para pruebas unitarias; por defecto lee `expo-secure-store`. */
  tokenProvider?: () => Promise<string | null>;
}

const kindForStatus = (status: number): RepositoryErrorKind => {
  if (status === 401 || status === 403) return 'unauthorized';
  if (status === 404) return 'not_found';
  if (status === 400 || status === 422) return 'invalid_data';
  return 'server'; // 5xx y cualquier otro código no exitoso
};

const hasAuthorizationHeader = (headers: Record<string, string>): boolean =>
  Object.keys(headers).some((key) => key.toLowerCase() === 'authorization');

/**
 * Lee el cuerpo de la respuesta: vacío o 204 → `undefined`; JSON válido → su valor.
 *
 * @param response - Respuesta exitosa.
 * @returns El valor JSON o `undefined`.
 * @throws RepositoryError de tipo `invalid_data` si el cuerpo no es JSON.
 */
const readBody = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (response.status === 204 || text.trim() === '') return undefined;
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new RepositoryError('invalid_data', {
      status: response.status,
      message: 'La respuesta no es JSON válido',
      cause,
    });
  }
};

/**
 * Ejecuta una petición HTTP y devuelve el JSON de la respuesta.
 *
 * @param url - URL completa.
 * @param options - Método, cabeceras, cuerpo, señal de cancelación, tiempo límite y auth.
 * @returns El valor JSON de la respuesta, o `undefined` si no hay cuerpo.
 * @throws RepositoryError: `network`, `timeout`, `cancelled`, `unauthorized`, `not_found`,
 * `invalid_data` o `server`; el error original queda en `cause` y el código HTTP en `status`.
 */
export const httpRequest = async (url: string, options: HttpRequestOptions = {}): Promise<unknown> => {
  const {
    method = 'GET',
    headers = {},
    body,
    signal,
    timeoutMs = API_TIMEOUT_MS,
    skipAuth = false,
    tokenProvider = getApiSecretToken,
  } = options;

  if (signal?.aborted) {
    throw new RepositoryError('cancelled', { message: 'Petición cancelada antes de enviarse' });
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromCaller = (): void => controller.abort();
  signal?.addEventListener('abort', abortFromCaller);

  /** Traduce un fallo de `fetch` o de lectura del cuerpo al error tipado que corresponde. */
  const translateFailure = (error: unknown): RepositoryError => {
    if (error instanceof RepositoryError) return error;
    if (timedOut) return new RepositoryError('timeout', { message: 'Tiempo de espera agotado', cause: error });
    if (signal?.aborted) return new RepositoryError('cancelled', { message: 'Petición cancelada', cause: error });
    return new RepositoryError('network', { message: 'Fallo de red', cause: error });
  };

  try {
    const authHeaders: Record<string, string> = {};
    if (!skipAuth && !hasAuthorizationHeader(headers)) {
      const token = await tokenProvider();
      if (token) {
        authHeaders.Authorization = `Bearer ${token}`;
      }
    }

    const hasBody = body !== undefined;

    if (signal?.aborted) {
      throw new RepositoryError('cancelled', { message: 'Petición cancelada antes de enviarse' });
    }

    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        ...authHeaders,
        ...headers,
      },
      body: hasBody ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new RepositoryError(kindForStatus(response.status), {
        status: response.status,
        message: `Respuesta HTTP ${response.status}`,
      });
    }

    return await readBody(response);
  } catch (error) {
    throw translateFailure(error);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abortFromCaller);
  }
};
