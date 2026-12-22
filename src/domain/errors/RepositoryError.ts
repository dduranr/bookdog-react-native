/**
 * @file src/domain/errors/RepositoryError.ts
 * @description Capa de Dominio - Error tipado para fallos de acceso a datos (red, almacenamiento, API).
 * Llamado por: Capa de datos (que lo lanza) y hooks de funcionalidades (que lo traducen a mensajes).
 * Fin: Que la interfaz distinga el tipo de fallo sin conocer URLs, códigos HTTP ni detalles de infraestructura.
 */

export type RepositoryErrorKind =
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'not_found'
  | 'unauthorized'
  | 'server'
  | 'invalid_data'
  | 'storage';

export interface RepositoryErrorOptions {
  message?: string;
  status?: number; // código HTTP, si aplica
  cause?: unknown; // error original, para depuración
}

export class RepositoryError extends Error {
  readonly kind: RepositoryErrorKind;
  readonly status?: number;

  /**
   * @param kind - Tipo de fallo.
   * @param options - Mensaje técnico, código HTTP y error original (opcionales).
   */
  constructor(kind: RepositoryErrorKind, options: RepositoryErrorOptions = {}) {
    super(options.message ?? kind);
    // Mantiene `instanceof` aunque el código se transpile a un destino sin clases nativas.
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'RepositoryError';
    this.kind = kind;
    this.status = options.status;
    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

/**
 * Indica si un error es una cancelación pedida por quien llama. Los hooks la ignoran
 * sin mostrar nada: cancelar una carga nunca es un error de interfaz.
 *
 * @param error - Valor capturado en un `catch`.
 * @returns `true` si es un `RepositoryError` de tipo `cancelled`.
 */
export const isCancelledError = (error: unknown): boolean =>
  error instanceof RepositoryError && error.kind === 'cancelled';
