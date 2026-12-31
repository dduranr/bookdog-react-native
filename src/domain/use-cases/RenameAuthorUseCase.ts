/**
 * @file src/domain/use-cases/RenameAuthorUseCase.ts
 * @description Capa de Dominio - Caso de uso que renombra o fusiona un autor.
 * Llamado por: la pantalla de autores (`features/readings`), a través de `di/container.ts`.
 * Fin: Corregir variantes de un mismo autor cambiando su texto en todas sus lecturas. Si el nombre
 * nuevo ya existe, ambos autores quedan unificados. Es siempre una acción explícita del usuario.
 */

import { ReadingValidationError } from '@/domain/errors/ReadingValidationError';
import { ReadingRepository, RenameAuthorResult } from '@/domain/repositories/ReadingRepository';
import { cleanText } from '@/domain/rules/cleanText';

export class RenameAuthorUseCase {
  private readonly readingRepository: ReadingRepository;

  /**
   * @param readingRepository - Repositorio de lecturas.
   */
  constructor(readingRepository: ReadingRepository) {
    this.readingRepository = readingRepository;
  }

  /**
   * Renombra o fusiona un autor.
   *
   * @param oldName - Texto exacto del autor actual (tal como lo entrega `listAuthors`).
   * @param newName - Nuevo texto del autor.
   * @returns Cuántas lecturas se actualizaron y cuántas fallaron.
   * @throws ReadingValidationError si el nombre nuevo queda vacío.
   */
  async execute(oldName: string, newName: string): Promise<RenameAuthorResult> {
    const cleanedName = cleanText(newName);
    if (cleanedName === '') throw new ReadingValidationError(['author_required']);
    if (cleanedName === oldName) return { updated: 0, failed: 0 };

    return this.readingRepository.renameAuthor(oldName, cleanedName);
  }
}
