/**
 * @file src/domain/rules/normalizeText.test.ts
 * @description Capa de Dominio - Pruebas unitarias de `normalizeText` y `cleanText`.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar la comparación de textos sin acentos, mayúsculas, puntuación ni espacios.
 */

import { cleanText } from './cleanText';
import { normalizeText } from './normalizeText';

describe('normalizeText', () => {
  it('ignora acentos, mayúsculas, puntuación y espacios', () => {
    expect(normalizeText('García Márquez')).toBe('garciamarquez');
    expect(normalizeText('  Ubik! ')).toBe('ubik');
  });

  it('unifica "2 B R 0 2 B" y "2br02b"', () => {
    expect(normalizeText('2 B R 0 2 B')).toBe(normalizeText('2br02b'));
  });

  it('conserva letras de otros alfabetos', () => {
    expect(normalizeText('Анна Каренина')).toBe('аннакаренина');
  });

  it('ignora las marcas diacríticas también en otros alfabetos (й cuenta como и)', () => {
    expect(normalizeText('Война')).toBe(normalizeText('Воина'));
  });

  it('devuelve una cadena vacía si no hay letras ni números', () => {
    expect(normalizeText('¡¿ ... ?!')).toBe('');
  });
});

describe('cleanText', () => {
  it('recorta y colapsa espacios sin tocar acentos ni mayúsculas', () => {
    expect(cleanText('  García   Márquez \n')).toBe('García Márquez');
  });
});
