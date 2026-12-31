/**
 * @file src/data/data-sources/httpClient.test.ts
 * @description Capa de Datos - Pruebas unitarias del cliente HTTP.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar la traducción de códigos HTTP y fallos de red a `RepositoryError`,
 * el funcionamiento del tiempo límite, la cancelación y la inyección de `Authorization: Bearer`.
 */

import { RepositoryError, RepositoryErrorKind } from '@/domain/errors/RepositoryError';
import { httpRequest } from './httpClient';

const URL = 'http://api.test/readings';

const jsonResponse = (status: number, body: string): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(body),
  }) as unknown as Response;

const mockFetch = jest.fn();

beforeEach(() => {
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
});

afterEach(() => {
  jest.useRealTimers();
});

/** Ejecuta la petición y devuelve el tipo de error lanzado (o `null` si no falló). */
const failureKind = async (promise: Promise<unknown>): Promise<RepositoryErrorKind | null> => {
  try {
    await promise;
    return null;
  } catch (error) {
    expect(error).toBeInstanceOf(RepositoryError);
    return (error as RepositoryError).kind;
  }
};

describe('httpRequest - respuestas', () => {
  it('devuelve el JSON de una respuesta exitosa', async () => {
    mockFetch.mockResolvedValue(jsonResponse(200, '[{"a":1}]'));
    await expect(httpRequest(URL, { tokenProvider: async () => null })).resolves.toEqual([{ a: 1 }]);
  });

  it('devuelve undefined con 204 o con cuerpo vacío', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse(204, ''));
    await expect(httpRequest(URL, { method: 'DELETE', tokenProvider: async () => null })).resolves.toBeUndefined();
    mockFetch.mockResolvedValueOnce(jsonResponse(200, '   '));
    await expect(httpRequest(URL, { tokenProvider: async () => null })).resolves.toBeUndefined();
  });

  it('serializa el cuerpo como JSON y fija Content-Type', async () => {
    mockFetch.mockResolvedValue(jsonResponse(200, '{}'));
    await httpRequest(URL, {
      method: 'POST',
      body: { title: 'Ubik' },
      headers: { 'X-API-Key': 'k' },
      tokenProvider: async () => null,
    });
    const [, init] = mockFetch.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"title":"Ubik"}');
    expect(init.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-API-Key': 'k',
    });
  });

  it('no fija Content-Type cuando no hay cuerpo', async () => {
    mockFetch.mockResolvedValue(jsonResponse(200, '{}'));
    await httpRequest(URL, { tokenProvider: async () => null });
    expect(mockFetch.mock.calls[0][1].headers).not.toHaveProperty('Content-Type');
  });
});

describe('httpRequest - autenticación Bearer', () => {
  it('inyecta Authorization: Bearer cuando existe token', async () => {
    mockFetch.mockResolvedValue(jsonResponse(200, '{}'));
    await httpRequest(URL, { tokenProvider: async () => 'secret-token-123' });
    expect(mockFetch.mock.calls[0][1].headers).toMatchObject({
      Authorization: 'Bearer secret-token-123',
    });
  });

  it('no sobrescribe una cabecera Authorization explícita', async () => {
    mockFetch.mockResolvedValue(jsonResponse(200, '{}'));
    await httpRequest(URL, {
      headers: { Authorization: 'Bearer override-token' },
      tokenProvider: async () => 'secret-token-123',
    });
    expect(mockFetch.mock.calls[0][1].headers).toMatchObject({
      Authorization: 'Bearer override-token',
    });
  });

  it('omite Authorization cuando skipAuth es true', async () => {
    mockFetch.mockResolvedValue(jsonResponse(200, '{}'));
    await httpRequest(URL, {
      skipAuth: true,
      tokenProvider: async () => 'secret-token-123',
    });
    expect(mockFetch.mock.calls[0][1].headers).not.toHaveProperty('Authorization');
  });
});

describe('httpRequest - errores HTTP', () => {
  it.each([
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [404, 'not_found'],
    [400, 'invalid_data'],
    [422, 'invalid_data'],
    [500, 'server'],
    [503, 'server'],
    [409, 'server'],
  ] as const)('traduce el código %i a %s', async (status, kind) => {
    mockFetch.mockResolvedValue(jsonResponse(status, '{"detail":"x"}'));
    const promise = httpRequest(URL, { tokenProvider: async () => null });
    await expect(failureKind(promise)).resolves.toBe(kind);
  });

  it('conserva el código HTTP en status', async () => {
    mockFetch.mockResolvedValue(jsonResponse(404, ''));
    await expect(httpRequest(URL, { tokenProvider: async () => null })).rejects.toMatchObject({
      kind: 'not_found',
      status: 404,
    });
  });

  it('marca como invalid_data un cuerpo que no es JSON', async () => {
    mockFetch.mockResolvedValue(jsonResponse(200, '<html>'));
    await expect(failureKind(httpRequest(URL, { tokenProvider: async () => null }))).resolves.toBe('invalid_data');
  });
});

describe('httpRequest - red, tiempo límite y cancelación', () => {
  it('traduce un fallo de fetch a network y conserva la causa', async () => {
    const original = new TypeError('Network request failed');
    mockFetch.mockRejectedValue(original);
    await expect(httpRequest(URL, { tokenProvider: async () => null })).rejects.toMatchObject({
      kind: 'network',
      cause: original,
    });
  });

  it('lanza timeout cuando se agota el tiempo límite', async () => {
    jest.useFakeTimers();
    let fetchStarted = false;
    mockFetch.mockImplementation(
      (_url: string, init: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          fetchStarted = true;
          init.signal.addEventListener('abort', () => reject(new Error('abortado')));
        }),
    );

    const outcome = failureKind(httpRequest(URL, { timeoutMs: 50, tokenProvider: async () => null }));

    // Esperar a que termine `await tokenProvider()` y se invoque `fetch`
    for (let i = 0; i < 5 && !fetchStarted; i += 1) {
      await Promise.resolve();
    }

    await jest.advanceTimersByTimeAsync(50);
    await expect(outcome).resolves.toBe('timeout');
  });

  it('lanza cancelled cuando quien llama aborta la petición', async () => {
    let abortAttached: (() => void) | undefined;
    const ready = new Promise<void>((resolve) => {
      abortAttached = resolve;
    });
    mockFetch.mockImplementation(
      (_url: string, init: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new Error('abortado')));
          abortAttached?.();
        }),
    );

    const controller = new AbortController();
    const outcome = failureKind(httpRequest(URL, { signal: controller.signal, tokenProvider: async () => null }));
    await ready;
    controller.abort();
    await expect(outcome).resolves.toBe('cancelled');
  });

  it('no envía la petición si la señal ya estaba abortada', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      failureKind(httpRequest(URL, { signal: controller.signal, tokenProvider: async () => null })),
    ).resolves.toBe('cancelled');
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
