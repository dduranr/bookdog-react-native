/**
 * @file src/data/mappers/readingMapper.test.ts
 * @description Capa de Datos - Pruebas unitarias del mapper de lecturas.
 * Llamado por: Jest (`npm test`).
 * Fin: Garantizar que la validación de la API y la conversión DTO ↔ entidad no se rompan.
 */

import { RepositoryError } from '@/domain/errors/RepositoryError';
import {
  parseReadingDto,
  parseReadingDtoList,
  toCreatePayload,
  toReading,
  toUpdatePayload,
} from './readingMapper';

const validRaw = {
  id: '0b9d9c2e-5f3a-4c43-8c64-6a5b2c1a9d10',
  title: 'Ubik',
  author: 'Philip K. Dick',
  format: 1,
  language: 'en',
  started_on: '2024-05-13',
  finished_on: null,
  reviewed_on: null,
  reading_status: 'in_progress',
  created_at: '2024-05-14T01:37:27.000Z',
  updated_at: '2024-05-14T01:37:27.000Z',
  owner_id: '1',
  is_deleted: false,
};

describe('parseReadingDto', () => {
  it('acepta un registro válido', () => {
    expect(parseReadingDto(validRaw)).toMatchObject({ id: validRaw.id, title: 'Ubik', format: 1 });
  });

  it('usa valores por defecto cuando faltan campos opcionales', () => {
    const { reviewed_on: _reviewedOn, owner_id: _ownerId, is_deleted: _isDeleted, ...partial } = validRaw;
    const dto = parseReadingDto(partial);
    expect(dto.reviewed_on).toBeNull();
    expect(dto.owner_id).toBe('1');
    expect(dto.is_deleted).toBe(false);
    expect(dto.sync_status).toBeUndefined();
  });

  it('trata una fecha de término ausente o nula como lectura abierta', () => {
    const { finished_on: _finishedOn, ...withoutFinishedOn } = validRaw;
    expect(parseReadingDto(withoutFinishedOn).finished_on).toBeNull();
    expect(parseReadingDto({ ...validRaw, finished_on: null }).finished_on).toBeNull();
  });

  it('convierte un id numérico en texto', () => {
    expect(parseReadingDto({ ...validRaw, id: 7 }).id).toBe('7');
  });

  it('interpreta is_deleted numérico', () => {
    expect(parseReadingDto({ ...validRaw, is_deleted: 1 }).is_deleted).toBe(true);
  });

  it.each([
    ['falta el título', { ...validRaw, title: undefined }],
    ['formato fuera de rango', { ...validRaw, format: 3 }],
    ['idioma desconocido', { ...validRaw, language: 'fr' }],
    ['estado desconocido', { ...validRaw, reading_status: 'reading' }],
    ['started_on mal formada', { ...validRaw, started_on: '13/05/2024' }],
    ['finished_on mal formada', { ...validRaw, finished_on: 'mayo' }],
    ['finished_on con el valor histórico "0000-00-00"', { ...validRaw, finished_on: '0000-00-00' }],
    ['finished_on vacía', { ...validRaw, finished_on: '' }],
    ['started_on inexistente', { ...validRaw, started_on: '2024-02-31' }],
    ['no es un objeto', 'texto'],
  ])('rechaza el registro cuando %s', (_caso, raw) => {
    expect(() => parseReadingDto(raw)).toThrow(RepositoryError);
    try {
      parseReadingDto(raw);
    } catch (error) {
      expect((error as RepositoryError).kind).toBe('invalid_data');
    }
  });
});

describe('parseReadingDtoList', () => {
  it('valida cada elemento', () => {
    expect(parseReadingDtoList([validRaw, validRaw])).toHaveLength(2);
    expect(() => parseReadingDtoList([validRaw, { ...validRaw, format: 9 }])).toThrow(RepositoryError);
  });

  it('rechaza lo que no es una lista', () => {
    expect(() => parseReadingDtoList({})).toThrow(RepositoryError);
  });
});

describe('toReading', () => {
  it('convierte a camelCase y descarta los campos de persistencia', () => {
    const entity = toReading(parseReadingDto({ ...validRaw, sync_status: 'pending' }));
    expect(entity).toEqual({
      id: validRaw.id,
      title: 'Ubik',
      author: 'Philip K. Dick',
      format: 1,
      language: 'en',
      startedOn: '2024-05-13',
      finishedOn: null,
      reviewedOn: null,
      readingStatus: 'in_progress',
      createdAt: validRaw.created_at,
      updatedAt: validRaw.updated_at,
    });
    expect(entity).not.toHaveProperty('ownerId');
    expect(entity).not.toHaveProperty('isDeleted');
    expect(entity).not.toHaveProperty('syncStatus');
  });
});

describe('toCreatePayload', () => {
  it('no envía campos que decide el servidor', () => {
    const payload = toCreatePayload({
      title: 'Ubik',
      author: 'Philip K. Dick',
      format: 2,
      language: 'en',
      startedOn: '2024-05-13',
      finishedOn: null,
      reviewedOn: null,
      readingStatus: 'in_progress',
    });
    expect(payload).toEqual({
      title: 'Ubik',
      author: 'Philip K. Dick',
      format: 2,
      language: 'en',
      started_on: '2024-05-13',
      finished_on: null,
      reviewed_on: null,
      reading_status: 'in_progress',
    });
    expect(payload).not.toHaveProperty('owner_id');
    expect(payload).not.toHaveProperty('sync_status');
    expect(payload).not.toHaveProperty('is_deleted');
  });
});

describe('toUpdatePayload', () => {
  it('incluye solo los campos recibidos', () => {
    expect(toUpdatePayload({ title: 'Nuevo' })).toEqual({ title: 'Nuevo' });
    expect(toUpdatePayload({})).toEqual({});
  });

  it('envía null para borrar una fecha y omite lo que es undefined', () => {
    const payload = toUpdatePayload({ finishedOn: null, reviewedOn: undefined, readingStatus: 'in_progress' });
    expect(payload).toEqual({ finished_on: null, reading_status: 'in_progress' });
    expect(payload).not.toHaveProperty('reviewed_on');
  });
});
