/**
 * @file src/domain/errors/ReadingValidationError.ts
 * @description Capa de Dominio - Error que indica que los datos de una lectura no son válidos.
 * Llamado por: `CreateReadingUseCase`, `UpdateReadingUseCase` y `RenameAuthorUseCase` (que lo lanzan)
 * y los hooks de formularios (que traducen cada código a un mensaje).
 * Fin: Informar qué campos fallaron mediante códigos estables, sin textos fijos ni detalles técnicos.
 */

import { ReadingValidationCode } from '@/domain/rules/validateReading';

export class ReadingValidationError extends Error {
  readonly issues: ReadingValidationCode[];

  /**
   * @param issues - Códigos de los problemas encontrados (al menos uno).
   */
  constructor(issues: ReadingValidationCode[]) {
    super(`Lectura inválida: ${issues.join(', ')}`);
    // Mantiene `instanceof` aunque el código se transpile a un destino sin clases nativas.
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'ReadingValidationError';
    this.issues = issues;
  }
}
