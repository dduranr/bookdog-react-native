/**
 * @file src/data/data-sources/secureTokenStore.ts
 * @description Capa de Datos - Almacenamiento seguro del token Bearer de la API mediante `expo-secure-store`.
 * Llamado por: `httpClient.ts` y casos de uso/repositorios de sincronización ensamblados en `src/di/container.ts`.
 * Fin: Aislar el acceso a `expo-secure-store` en la capa de datos para cumplir con las fronteras de ESLint.
 */

import { RepositoryError } from '@/domain/errors/RepositoryError';
import * as SecureStore from 'expo-secure-store';

// API_SECRET_KEY_STORAGE_KEY es el nombre de la llave (etiqueta) bajo la cual expo-secure-store guardará y buscará el valor (el secret key real) en el almacenamiento cifrado del dispositivo
const API_SECRET_KEY_STORAGE_KEY = 'bookdog_api_secret_key';

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export interface TokenStore {
  getToken(): Promise<string | null>;
  saveToken(token: string): Promise<void>;
  clearToken(): Promise<void>;
}

/**
 * Lee el token Bearer almacenado de forma segura en el dispositivo.
 * Devuelve `null` si no existe o si el entorno actual no soporta SecureStore (p. ej. web).
 */
export const getApiSecretToken = async (): Promise<string | null> => {
  try {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (!isAvailable) return null;
    const value = await SecureStore.getItemAsync(API_SECRET_KEY_STORAGE_KEY, SECURE_STORE_OPTIONS);
    if (!value) return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch (cause) {
    throw new RepositoryError('server', {
      message: 'No se pudo leer el token de autenticación seguro',
      cause,
    });
  }
};

/**
 * Guarda el token Bearer en el almacenamiento cifrado del dispositivo.
 */
export const saveApiSecretToken = async (token: string): Promise<void> => {
  const normalized = token.trim();
  if (!normalized) {
    throw new RepositoryError('invalid_data', {
      message: 'El token de autenticación no puede estar vacío',
    });
  }
  try {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (!isAvailable) {
      throw new RepositoryError('server', {
        message: 'El almacenamiento seguro no está disponible en este dispositivo',
      });
    }
    await SecureStore.setItemAsync(API_SECRET_KEY_STORAGE_KEY, normalized, SECURE_STORE_OPTIONS);
  } catch (cause) {
    if (cause instanceof RepositoryError) throw cause;
    throw new RepositoryError('server', {
      message: 'No se pudo guardar el token de autenticación seguro',
      cause,
    });
  }
};

/**
 * Elimina el token Bearer del almacenamiento seguro del dispositivo.
 */
export const clearApiSecretToken = async (): Promise<void> => {
  try {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (!isAvailable) return;
    await SecureStore.deleteItemAsync(API_SECRET_KEY_STORAGE_KEY, SECURE_STORE_OPTIONS);
  } catch (cause) {
    throw new RepositoryError('server', {
      message: 'No se pudo eliminar el token de autenticación seguro',
      cause,
    });
  }
};

export const secureTokenStore: TokenStore = {
  getToken: getApiSecretToken,
  saveToken: saveApiSecretToken,
  clearToken: clearApiSecretToken,
};
