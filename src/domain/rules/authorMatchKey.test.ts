/**
 * @file src/domain/rules/authorMatchKey.test.ts
 * @description Capa de Dominio - Pruebas unitarias de las reglas de coincidencia de autores.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar que las variantes de un mismo autor se reconocen y que la búsqueda en vivo funciona.
 */

import { authorMatchKey } from './authorMatchKey';
import { authorWords } from './authorWords';
import { findSimilarAuthors } from './findSimilarAuthors';
import { searchAuthors } from './searchAuthors';

describe('authorWords', () => {
  it('descarta iniciales y sufijos', () => {
    expect(authorWords('Philip K. Dick')).toEqual(['philip', 'dick']);
    expect(authorWords('Kurt Vonnegut Jr.')).toEqual(['kurt', 'vonnegut']);
  });

  it('conserva las palabras originales si no queda ninguna', () => {
    expect(authorWords('J. K.')).toEqual(['j', 'k']);
  });

  it('devuelve una lista vacía para un texto sin letras', () => {
    expect(authorWords('...')).toEqual([]);
  });
});

describe('authorMatchKey', () => {
  it('reconoce las variantes de "Philip K. Dick"', () => {
    const key = authorMatchKey('Philip K. Dick');
    expect(key).toBe('dick philip');
    expect(authorMatchKey('Dick, Philip')).toBe(key);
    expect(authorMatchKey('Philip Dick')).toBe(key);
    expect(authorMatchKey('DICK PHILIP K')).toBe(key);
  });

  it('ignora acentos y sufijos', () => {
    expect(authorMatchKey('Gabriel García Márquez')).toBe(authorMatchKey('García Marquez, Gabriel'));
    expect(authorMatchKey('Kurt Vonnegut Jr.')).toBe(authorMatchKey('Vonnegut, Kurt'));
  });

  it('distingue a autores distintos', () => {
    expect(authorMatchKey('Philip K. Dick')).not.toBe(authorMatchKey('Richard Dick'));
  });
});

describe('searchAuthors', () => {
  const authors = ['Philip K. Dick', 'Kurt Vonnegut Jr.', 'Gabriel García Márquez'];

  it('filtra mientras se escribe, sin importar el orden ni las iniciales', () => {
    expect(searchAuthors('phil', authors)).toEqual(['Philip K. Dick']);
    expect(searchAuthors('dick, ph', authors)).toEqual(['Philip K. Dick']);
    expect(searchAuthors('marquez gab', authors)).toEqual(['Gabriel García Márquez']);
  });

  it('una consulta vacía devuelve todos los autores', () => {
    expect(searchAuthors('  ', authors)).toEqual(authors);
  });

  it('no devuelve nada si ningún autor coincide', () => {
    expect(searchAuthors('tolkien', authors)).toEqual([]);
  });
});

describe('findSimilarAuthors', () => {
  const authors = ['Philip K. Dick', 'Richard Dick', 'Kurt Vonnegut Jr.', 'Ursula K. Le Guin'];

  it('pone primero la coincidencia exacta de clave y luego las que comparten una palabra', () => {
    expect(findSimilarAuthors('Dick, Philip', authors)).toEqual(['Philip K. Dick', 'Richard Dick']);
  });

  it('no sugiere autores que solo comparten palabras cortas', () => {
    expect(findSimilarAuthors('Le Guin', authors)).toEqual(['Ursula K. Le Guin']);
    expect(findSimilarAuthors('Li Bo', authors)).toEqual([]);
  });

  it('no repite autores y devuelve vacío para un texto vacío', () => {
    expect(findSimilarAuthors('Philip Dick', ['Philip K. Dick', 'Philip K. Dick'])).toEqual(['Philip K. Dick']);
    expect(findSimilarAuthors('  ', authors)).toEqual([]);
  });
});
