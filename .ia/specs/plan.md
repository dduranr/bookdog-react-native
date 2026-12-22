# Plan de Arquitectura, Esquema de Datos y Diagramas de Flujo

> Versión actualizada. Complementa a `project-specs.md`, que define las reglas de negocio. Los cambios respecto a la versión anterior están en el apéndice final; las decisiones tomadas y su estado, en la sección 7.

## 1. Stack, Librerías y Convenciones de Código

### 1.1 Prioridad de Librerías (Estándar / Nativas / Oficiales de Expo)

* **Core y navegación:** `expo`, `react-native`, `typescript`, `expo-router` (navegación basada en archivos del ecosistema Expo).
* **Persistencia y seguridad:** `expo-sqlite` (SQLite nativo local), `expo-secure-store` (almacenamiento seguro para API key / token), `@react-native-async-storage/async-storage` (preferencias de tema e idioma), `expo-file-system` (escritura del `.json` de respaldo en la caché), `expo-sharing` (entrega del respaldo mediante la hoja de compartir del sistema), `expo-crypto` (generación de UUID en el dispositivo). Todas deben declararse explícitamente en `package.json` (la fase de cada una está en la tabla de más abajo).
* **Utilidades del sistema / estándar:** `Intl` y APIs nativas de JavaScript/TypeScript para manejo de cadenas (`normalize("NFD")`), fechas (`YYYY-MM-DD` y conversión ISO/UTC con `UTC-6`) y estado local (`useState`, `useEffect`, `useMemo`, `useCallback`, `Context`).
* **Terceros mínimos estrictos (solo si el ecosistema estándar no cubre el caso):**
* Gráficas: una librería ligera compatible con React Native/Expo (por ejemplo, `react-native-gifted-charts` o equivalente ligero) para las métricas y gráficas requeridas.
* Backend remoto (fase de sincronización): `fastapi`, `uvicorn`, `pydantic`, `psycopg` (o `asyncpg`).


* **Limpieza de dependencias:** retirar de `package.json` las dependencias y scripts de la plantilla de Expo que no se usen (por ejemplo `reset-project`) cuando se confirme que no hacen falta.
* **Pruebas unitarias:** `jest-expo` (preset oficial de Expo sobre Jest, el estándar de pruebas en React Native) y `@types/jest`, instalados con `npx expo install` para respetar la compatibilidad con SDK 58. Se prueban solo piezas puras y sin interfaz: `domain/rules/`, `readingMapper.ts`, los casos de uso (con repositorios falsos) y la resolución de conflictos de sincronización. Por ahora no se prueban pantallas.
* **Instalación:** todo paquete de Expo se instala con `npx expo install <paquete>`, que elige la versión compatible con SDK 58. Las APIs concretas se confirman en la documentación de SDK 58 antes de implementarlas (ver 7.4).

**Cuándo se declara cada dependencia:**

| Fase | Dependencias |
| --- | --- |
| 1 | `expo-file-system` (ya se importa, falta declararla; a partir de la fase 7 solo la usa `data/`), `@react-native-async-storage/async-storage`, `expo-build-properties`, `jest-expo` y `@types/jest` (desarrollo) |
| 6 | Librería de gráficas |
| 7 | `expo-sqlite`, `expo-crypto`, `expo-sharing` |
| 8 | `expo-secure-store` |


### 1.2 Convenciones de Nomenclatura (TypeScript)

* **Variables, parámetros, propiedades y funciones/métodos:** `camelCase` en inglés (`readingId`, `bookTitle`, `authorName`, `normalizeText`, `syncReadings`).
* **Interfaces, tipos, clases y componentes React:** `PascalCase` en inglés (`ReadingRecord`, `ReadingRepository`, `SyncService`, `ReadingsListScreen`).
* **Constantes globales / estáticas:** `UPPER_SNAKE_CASE` en inglés (`MAX_OPEN_DAYS_WARNING`, `ABANDONED_DAYS_THRESHOLD`, `DEFAULT_LOCALE`, `PLACEHOLDER_COVERS_COUNT`, `OWNER_ID`).
* **Columnas de base de datos (SQLite local y PostgreSQL en Neon):** `snake_case` en inglés, sin conservar los `id` originales del JSON histórico.
* **Carpetas:** `kebab-case` (`use-cases/`, `data-sources/`).
* **Archivos:** el archivo se llama igual que lo que exporta.
    * `PascalCase` para clases, interfaces, tipos y componentes React: `ReadingRecord.ts`, `ListReadingsUseCase.ts`, `ReadingRepositoryImpl.ts`, `ReadingCard.tsx`, `ThemeContext.tsx`.
    * `camelCase` para funciones y hooks: `normalizeText.ts`, `getEffectiveStatus.ts`, `readingMapper.ts`, `useReadings.ts`, `container.ts` (exporta instancias).
    * Excepciones: los archivos de `src/app/` (`_layout.tsx`, `index.tsx`, `stats.tsx`…), porque Expo Router los convierte en rutas, y los archivos de configuración.
    * Pruebas: archivo en la **misma carpeta** que el código que prueba, con sufijo `.test` (`domain/rules/normalizeText.test.ts`, `domain/use-cases/readingUseCases.test.ts`, `data/mappers/readingMapper.test.ts`, `data/repositories/ReadingRepositoryImpl.test.ts`, `data/data-sources/httpClient.test.ts`). Un archivo de pruebas puede cubrir varias funciones pequeñas y relacionadas; en ese caso lleva el nombre de la principal. Nunca dentro de `src/app/`.

### 1.3 Entorno y Gestor de Paquetes

* **Gestor de paquetes:** `npm` (`npm install`; se mantiene `package-lock.json`; no mezclar con `bun`).
* **Comandos de verificación:** `npx tsc --noEmit` (tipado), `npx expo lint` (linter y reglas de frontera entre capas), `npx expo-doctor` (integridad de dependencias).
* **Scripts de `package.json`:** `typecheck` (`tsc --noEmit`), `lint` (`expo lint`) y `test` (`jest`).
* **Configuración de red de la API:** la URL base se lee de la variable `EXPO_PUBLIC_API_BASE_URL` (nunca escrita en el código ni en los textos de la interfaz).

---

## 2. Esquema de Base de Datos (`snake_case` en inglés)

El JSON histórico ya fue normalizado por el ETL del backend y sus registros (con UUID propio) están en Neon; la app no lo importa. Cada lectura nueva recibe su UUID.

### 2.1 Tabla Principal: `readings`

| Columna | Tipo (SQLite / PostgreSQL) | Restricciones / Reglas | Descripción |
| --- | --- | --- | --- |
| `id` | `TEXT` / `UUID` | `PRIMARY KEY` | UUID. En las fases con API lo genera FastAPI; en local-first lo genera el dispositivo (`expo-crypto`). |
| `title` | `TEXT` | `NOT NULL` | Título limpio, legible (conserva acentos y mayúsculas). |
| `author` | `TEXT` | `NOT NULL` | Nombre del autor limpio, legible. |
| `format` | `SMALLINT` / `INTEGER` | `NOT NULL CHECK (format IN (1, 2))` | `1` = físico, `2` = digital. |
| `language` | `TEXT` | `NOT NULL CHECK (language IN ('en', 'es'))` | `'en'` = inglés, `'es'` = español. |
| `started_on` | `TEXT` / `DATE` | `NOT NULL` | Fecha calendario pura (`YYYY-MM-DD`), sin desplazamiento de zona horaria. |
| `finished_on` | `TEXT` / `DATE` | `NULL` | Fecha calendario pura (`YYYY-MM-DD`) o `NULL` si la lectura está abierta. |
| `reviewed_on` | `TEXT` / `DATE` | `NULL` | Fecha calendario (`YYYY-MM-DD`) de la última decisión explícita de "mantener en curso". Es la fecha de referencia del abandono si existe. |
| `reading_status` | `TEXT` | `NOT NULL DEFAULT 'in_progress'` | `'in_progress'`, `'completed'`, `'abandoned'`, `'paused'`. Solo guarda lo decidido por el usuario; el estado efectivo se calcula. |
| `created_at` | `TEXT` / `TIMESTAMPTZ` | `NOT NULL` | Marca de tiempo ISO/UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`), normalizada desde `UTC-6` cuando aplique. |
| `updated_at` | `TEXT` / `TIMESTAMPTZ` | `NOT NULL` | Marca de tiempo ISO/UTC usada para *Last-Write-Wins* al sincronizar. |
| `owner_id` | `TEXT` | `NOT NULL DEFAULT '1'` | Usuario único (`'1'`). Detalle de persistencia, fuera de la entidad de dominio. |
| `sync_status` | `TEXT` | `NOT NULL DEFAULT 'pending'` | `'synced'` o `'pending'` (solo en SQLite local para control de sincronización manual). |
| `is_deleted` | `INTEGER` / `BOOLEAN` | `NOT NULL DEFAULT 0` / `FALSE` | Borrado lógico (*tombstone*) para propagar eliminaciones. Los repositorios nunca devuelven registros eliminados. |

### 2.2 Tabla de Control de Sincronización: `sync_metadata` (SQLite local)

| Columna | Tipo | Descripción |
| --- | --- | --- |
| `id` | `INTEGER PRIMARY KEY` | Fila única (`1`). |
| `last_synced_at` | `TEXT` | Última marca ISO/UTC de sincronización exitosa con FastAPI/Neon. |
| `last_sync_summary` | `TEXT` | Resumen del último resultado (creados, actualizados, empates resueltos a favor del servidor, conflictos resueltos). |

### 2.3 Claves de Coincidencia y Versionado del Esquema

* `normalizeText` (función pura de dominio, para títulos y búsqueda): convierte a minúsculas, aplica `normalize("NFD")` para quitar diacríticos y elimina todo lo que no sea letra o número (incluidos espacios y puntuación). Así `"2 B R 0 2 B"` y `"2br02b"` generan la misma clave.
* `authorMatchKey` (función pura de dominio, para autores): ver 5.7. Ignora el orden de las palabras, las iniciales y los sufijos.
* **Las claves no se guardan:** se calculan en memoria sobre las lecturas ya cargadas (5.10), por lo que no hay columnas de búsqueda en ninguna base de datos. La identidad de un autor es su texto exacto en `author`.
* El esquema de SQLite se versiona con `PRAGMA user_version`; cada cambio de esquema es una migración numerada ejecutada al abrir la base.
* La tabla PostgreSQL no tiene `sync_status`.

---

## 3. Estructura de Carpetas y Reglas de Dependencia

### 3.1 Estructura Objetivo (React Native + Expo + Clean Architecture)

```text
BookDog/
├── docs/
│   ├── architecture.md
│   ├── data-contracts.md
│   └── flows.mermaid.md
├── assets/                          # recursos estáticos (raíz: los referencia app.json y Metro)
│   ├── expo.icon/ ...               # recursos por defecto de Expo
│   ├── images/ ...                  # recursos por defecto de Expo
│   └── placeholders/
│       └── cover-1.png ... cover-5.png
├── src/
│   ├── app/                         # SOLO rutas de Expo Router
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── form.tsx
│   │   ├── stats.tsx
│   │   ├── settings.tsx
│   │   ├── authors.tsx
│   │   ├── backup.tsx
│   │   └── sync.tsx
│   ├── di/
│   │   └── container.ts             # único lugar con `new ...Impl()`
│   ├── domain/
│   │   ├── entities/
│   │   │   └── ReadingRecord.ts     # incluye NewReading y ReadingUpdate
│   │   ├── errors/
│   │   │   ├── RepositoryError.ts   # errores tipados: red, tiempo agotado, no encontrado...
│   │   │   └── ReadingValidationError.ts   # datos de lectura inválidos (códigos que la interfaz traduce)
│   │   ├── repositories/
│   │   │   ├── ReadingRepository.ts
│   │   │   ├── BackupRepository.ts
│   │   │   └── SyncRepository.ts
│   │   ├── rules/                   # funciones puras de negocio
│   │   │   ├── normalizeText.ts
│   │   │   ├── getEffectiveStatus.ts
│   │   │   ├── getAbandonmentAlert.ts
│   │   │   ├── filterReadings.ts
│   │   │   ├── findSimilarReadings.ts
│   │   │   ├── authorMatchKey.ts
│   │   │   ├── listAuthors.ts
│   │   │   ├── findSimilarAuthors.ts
│   │   │   ├── authorWords.ts
│   │   │   ├── searchAuthors.ts
│   │   │   ├── validateReading.ts
│   │   │   ├── cleanText.ts
│   │   │   ├── isCalendarDate.ts
│   │   │   ├── daysBetween.ts
│   │   │   └── abandonmentThresholds.ts
│   │   └── use-cases/
│   │       ├── ListReadingsUseCase.ts
│   │       ├── CreateReadingUseCase.ts
│   │       ├── UpdateReadingUseCase.ts
│   │       ├── DeleteReadingUseCase.ts
│   │       ├── RenameAuthorUseCase.ts
│   │       ├── ExportReadingsJsonUseCase.ts
│   │       ├── ComputeReadingMetricsUseCase.ts
│   │       └── SyncReadingsUseCase.ts
│   ├── data/
│   │   ├── data-sources/
│   │   │   ├── ReadingDataSource.ts          # interfaz común (remoto y local)
│   │   │   ├── ApiReadingDataSource.ts       # FastAPI (fases 1-6)
│   │   │   ├── SqliteReadingDataSource.ts    # local-first (fase 7)
│   │   │   ├── RemoteSyncDataSource.ts       # POST /sync (fase 8)
│   │   │   ├── JsonFileDataSource.ts         # escribe el .json de respaldo en la caché y abre la hoja de compartir
│   │   │   ├── sqliteDatabase.ts             # apertura y migraciones
│   │   │   └── httpClient.ts                 # fetch con tiempo límite y cancelación
│   │   ├── dtos/                        # formas snake_case: solo las conoce data/
│   │   │   ├── ReadingDto.ts
│   │   │   ├── SyncDto.ts
│   │   │   └── BackupFileDto.ts
│   │   ├── mappers/
│   │   │   └── readingMapper.ts
│   │   └── repositories/
│   │       ├── ReadingRepositoryImpl.ts
│   │       ├── BackupRepositoryImpl.ts
│   │       └── SyncRepositoryImpl.ts
│   ├── features/
│   │   ├── readings/
│   │   │   ├── components/          # ReadingCard, AuthorPicker, TitleSuggestions, AbandonmentAlertBadge, PlaceholderCover
│   │   │   ├── hooks/               # useReadings, useReadingForm, useAuthors, useSimilarReadings
│   │   │   └── screens/             # ReadingsListScreen, ReadingFormScreen, AuthorsScreen (renombrar o fusionar autor)
│   │   ├── stats/
│   │   │   ├── hooks/               # useReadingMetrics
│   │   │   └── screens/             # StatsScreen
│   │   ├── settings/
│   │   │   └── screens/             # SettingsScreen (idioma, tema, enlaces a respaldo y sync)
│   │   ├── import-export/           # fase 7
│   │   │   ├── hooks/
│   │   │   └── screens/             # BackupScreen
│   │   └── sync/                    # fase 8
│   │       ├── hooks/
│   │       └── screens/             # SyncScreen
│   └── shared/
│       ├── theme/                   # ThemeContext, themes (incluye colores de estado)
│       ├── hooks/                   # useToday (fecha local, se recalcula al volver al primer plano)
│       └── i18n/                    # LocaleContext, translations
├── package.json
└── tsconfig.json
```

El backend FastAPI vive en un **repositorio separado**, ajeno a este proyecto. La app solo depende de su contrato HTTP (secciones 5.3, 5.6 y 5.9).

### 3.2 Regla de Dependencia: Qué Puede Importar a Quién

| Carpeta | Puede importar | NO puede importar |
| --- | --- | --- |
| `domain/` | solo `domain/` (y TypeScript puro) | `react`, `react-native`, `expo-*`, `data/`, `features/`, `shared/`, `di/` |
| `data/` | `domain/`, librerías de infraestructura (lista abajo) y `fetch` | `features/`, `shared/`, `di/`, hooks de contexto (`useTheme`, `useLocale`) |
| `di/` | `domain/`, `data/` y `expo-crypto` (para `generateId`) | `features/`, `shared/`, `app/` |
| `features/` | `domain/` (tipos y reglas puras), `di/` (casos de uso ya construidos), `shared/` | `data/`, librerías de infraestructura (lista abajo), otras `features/` |
| `shared/` | librerías de UI y React, y `@react-native-async-storage/async-storage` (preferencias de tema e idioma) | `domain/`, `data/`, `di/`, `features/` |
| `app/` | `features/`, `shared/`, `di/` | `data/`, librerías de infraestructura (lista abajo) y acceso directo a repositorios o datasources |

**Librerías de infraestructura** (la misma lista que `INFRASTRUCTURE` en `eslint.config.js`): `expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-document-picker`, `expo-sharing`, `expo-crypto` y `@react-native-async-storage/*`. `domain/` no puede usar ninguna (tampoco `expo-*`); `data/` las usa; `features/` y `app/` no. `expo-document-picker` no se usa hoy (ya no hay importación), pero sigue vedada a la interfaz por si se incorporara en el futuro.

* Solo `features/` y `app/` pueden importar `@/di`; `domain/`, `data/` y `shared/` no.
* `di/container.ts` exporta únicamente **casos de uso ya construidos**, nunca repositorios ni datasources, para que la interfaz no pueda saltarse los casos de uso.
* Las pantallas de distintas funcionalidades se enlazan por ruta (`router.push('/backup')`), no importándose entre sí.
* Entre carpetas de primer nivel (`@/domain`, `@/data`, `@/shared`, `@/di`, `@/features`) se importa siempre con el alias `@/` (configurado en `tsconfig.json`). Las rutas relativas (`./` y `../`) se usan solo dentro de una misma carpeta de funcionalidad o de capa.
* No va ningún archivo auxiliar dentro de `src/app/`: Expo Router convierte cada archivo en una ruta.

### 3.3 Reglas de Lint (`eslint.config.js`, formato *flat config*, sin plugins adicionales)

El archivo final integra estas reglas con la configuración de Expo que ya existía (`expoConfig` e `ignores: ['dist/*']`). Si hay alguna diferencia entre este bloque y el archivo del repositorio, manda el archivo del repositorio.

```js
// https://docs.expo.dev/guides/using-eslint/
//
// Además de la configuración de Expo, este archivo hace cumplir las fronteras de
// Clean Architecture descritas en plan.md (secciones 3.2 y 3.3).
// Cada archivo de src/ pertenece a un solo bloque: ESLint no combina varias
// entradas de `no-restricted-imports` sobre los mismos archivos (la última pisa
// a las anteriores), por eso las reglas se reparten por carpeta sin solaparse.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/** Funcionalidades de src/features/. Al crear una nueva, agregarla aquí. */
const FEATURES = ['readings', 'stats', 'settings', 'import-export', 'sync'];

/**
 * Patrones de una carpeta de primer nivel. Cubren el alias (`@/data/x`) y las
 * rutas relativas (`../../data/x`), tanto con subruta como sin ella.
 */
const layer = (name) => [`**/${name}`, `**/${name}/**`];

/** Librerías de infraestructura: la interfaz no las usa directamente (van en data/ o di/). */
const INFRASTRUCTURE = [
  'expo-sqlite',
  'expo-file-system',
  'expo-secure-store',
  'expo-document-picker',
  'expo-sharing',
  'expo-crypto',
  '@react-native-async-storage/*',
];

/** Acceso directo a datos e infraestructura, prohibido para la interfaz. */
const DATA_ACCESS = [...layer('data'), ...INFRASTRUCTURE];

/** Construye un bloque con la regla `no-restricted-imports` para unos archivos. */
const restrict = (files, options) => ({
  files,
  rules: { 'no-restricted-imports': ['error', options] },
});

/** Una regla por funcionalidad: sin datos y sin importar otras funcionalidades. */
const featureRules = FEATURES.map((name) => {
  const otherNames = FEATURES.filter((other) => other !== name);
  const otherFeatures = otherNames.flatMap((other) => [`**/features/${other}`, `**/features/${other}/**`]);

  return restrict([`src/features/${name}/**/*.{ts,tsx}`], {
    patterns: [
      {
        group: DATA_ACCESS,
        message: 'La interfaz accede a datos e infraestructura solo mediante casos de uso (@/di).',
      },
      {
        group: otherFeatures,
        message: 'Las funcionalidades no se importan entre sí: se enlazan por ruta.',
      },
      // Importaciones relativas hacia otra funcionalidad (`../../stats/...`), que el patrón anterior no ve.
      ...otherNames.map((other) => ({
        regex: `^(\\.\\./)+${other}(/|$)`,
        message: 'Las funcionalidades no se importan entre sí: se enlazan por ruta.',
      })),
    ],
  });
});

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },

  // domain/: núcleo puro. Sin React, Expo, librerías nativas ni otras capas.
  restrict(['src/domain/**/*.{ts,tsx}'], {
    paths: [
      { name: 'react', message: 'El dominio debe ser puro (sin React).' },
      { name: 'react-native', message: 'El dominio debe ser puro (sin React Native).' },
    ],
    patterns: [
      {
        group: [
          'expo',
          'expo-*',
          '@expo/*',
          '@react-native*/*',
          ...layer('data'),
          ...layer('features'),
          ...layer('shared'),
          ...layer('di'),
        ],
        message: 'El dominio no importa Expo, librerías nativas, datos, interfaz ni el contenedor.',
      },
    ],
  }),

  // data/: implementa los contratos del dominio. No conoce la interfaz ni el contenedor.
  restrict(['src/data/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: [...layer('features'), ...layer('shared'), ...layer('di')],
        message: 'La capa de datos no conoce la interfaz ni el contenedor.',
      },
    ],
  }),

  // shared/: transversal (tema e idioma). No conoce negocio ni datos.
  restrict(['src/shared/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: [...layer('domain'), ...layer('data'), ...layer('features'), ...layer('di')],
        message: 'shared/ es transversal y no conoce el negocio, los datos ni el contenedor.',
      },
    ],
  }),

  // di/: único lugar que ensambla data/ y domain/. Nada de interfaz.
  restrict(['src/di/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: [...layer('features'), ...layer('shared'), ...layer('app')],
        message: 'El contenedor solo conoce domain/ y data/.',
      },
    ],
  }),

  // app/: solo rutas. Sin acceso a datos.
  restrict(['src/app/**/*.{ts,tsx}'], {
    patterns: [
      {
        group: DATA_ACCESS,
        message: 'Las rutas renderizan pantallas; datos e infraestructura llegan por casos de uso (@/di).',
      },
    ],
  }),

  // features/<nombre>/: una regla por funcionalidad.
  ...featureRules,
]);
```

Notas:

* **Un bloque por carpeta, sin solaparse:** ESLint no combina varias entradas de `no-restricted-imports` sobre los mismos archivos (la última pisa a las anteriores). Si se agregan restricciones nuevas, se fusionan en el bloque de esa carpeta.
* **Nueva funcionalidad:** se agrega su nombre al arreglo `FEATURES`; sin ese paso, la funcionalidad nueva no tendría reglas.
* **Estado actual:** `FEATURES` debe coincidir con las carpetas de `src/features/` (hoy: `readings`, `stats`, `settings`, `import-export` y `sync`). La pantalla de autores vive en `features/readings/` y su ruta `src/app/authors.tsx` queda cubierta por el bloque de `app/`.
* **Infraestructura vedada a la interfaz:** `features/` y `app/` no pueden importar `expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-document-picker`, `expo-sharing`, `expo-crypto` ni `@react-native-async-storage/*`. Esas librerías viven en `data/` (o en `di/` para `generateId`); la interfaz llega a ellas mediante los contratos de 5.2. `shared/` sí puede usar AsyncStorage para las preferencias de tema e idioma.
* **Archivos `*.test.ts`:** están sujetos a las mismas fronteras que el código que prueban (un test de `domain/` no puede importar `data/`). Los globals de Jest se verifican en 7.4.
* **Cobertura de rutas:** los patrones cubren el alias (`@/data/x`) y las rutas relativas (`../../data/x`), con y sin subruta. No nombrar `data`, `di`, `shared`, `features`, `domain` ni `app` a carpetas internas con otro propósito, porque el patrón las confundiría. Las importaciones relativas hacia otra funcionalidad (`../../stats/...`) se detectan con una expresión regular; por eso tampoco conviene que una funcionalidad tenga una subcarpeta con el nombre de otra (por ejemplo, `readings/stats/`).
* **Qué importa a `@/di`:** solo `features/` y `app/`; `domain/`, `data/` y `shared/` lo tienen prohibido, y `di/` no puede importar la interfaz.
* **Comprobación en la Fase 1:** crear temporalmente un archivo con cada una de estas importaciones prohibidas y verificar que `npm run lint` falla en todas, con alias `@/` y con ruta relativa; después borrar los archivos de prueba.
    * En `src/domain/`: `import { View } from 'react-native';` y `import { x } from '@/data/mappers/readingMapper';`
    * En `src/data/`: `import { x } from '@/features/readings/hooks/useReadings';` y `import { x } from '@/di/container';`
    * En `src/shared/`: `import { x } from '@/domain/entities/ReadingRecord';`
    * En `src/features/readings/`: `import { x } from '@/features/stats/hooks/useReadingMetrics';` y `import * as SQLite from 'expo-sqlite';`
    * En `src/app/`: `import { x } from '@/data/repositories/ReadingRepositoryImpl';`

### 3.4 Contenedor de Composición (`src/di/container.ts`)

Ejemplo para las fases con API (fases 1 a 6):

```ts
const readingRepository = new ReadingRepositoryImpl(new ApiReadingDataSource());
export const listReadingsUseCase = new ListReadingsUseCase(readingRepository);
```

En la fase 7 el cambio a SQLite consiste en sustituir el datasource por `new SqliteReadingDataSource(generateId, now)`; ninguna pantalla ni caso de uso se modifica.

---

## 4. Plan de Implementación por Fases (Granularizado y Secuencial)

Se mantiene el plan secuencial original (primero la app contra la API FastAPI y después local-first con SQLite) y se completa con las funcionalidades de la especificación que no estaban asignadas a ninguna fase (autores, abandono, métricas, exportación, seguridad, tema e idioma, portadas).

1. **Fase 1 — Base del proyecto, documentación, arquitectura y conexión a FastAPI (PostgreSQL):**
    * Inicializar Expo + TypeScript; verificar `README.md` y los documentos de apoyo (`AGENTS.md`, `.clinerules/`, `.ia/`) según la sección 7; crear `docs/` con contratos y diagramas Mermaid.
    * Aplicar la arquitectura objetivo a lo existente, en este orden (validando cada paso con `npm run typecheck` y `npm run lint`): (1) `ReadingDto` + `readingMapper` y datasource que devuelve DTOs, sin `any` y contemplando `reviewed_on`; (2) entidad reducida con `NewReading`/`ReadingUpdate` y `reviewedOn`, y `deleteReading(): Promise<void>`; (3) `di/container.ts` y retirada de los `new ...Impl()` de las pantallas; (4) paso de `presentation/` a `features/` + `shared/` (el renombrado de carpetas y archivos según 1.2 **ya está hecho**), actualización de los imports de `src/app/` al alias `@/features/...`, y extracción de `useReadings` con cancelación de la petición al desmontar o al cambiar los filtros; (5) activación de las reglas de lint, integradas en el `eslint.config.js` real del proyecto; cada regla se comprueba escribiendo temporalmente una importación prohibida (con alias `@/` y con ruta relativa) y verificando que `npm run lint` falla.
    * Capa de datos robusta: `httpClient.ts` con tiempo límite (`API_TIMEOUT_MS`) y `AbortController`, errores tipados `RepositoryError` (ver 5.9) y datasource que lee la URL desde `EXPO_PUBLIC_API_BASE_URL` en lugar de tenerla escrita en el código.
    * Calidad: scripts `typecheck`, `lint` y `test` en `package.json`, configuración de `jest-expo` (con `moduleNameMapper` para que el alias `@/` funcione en las pruebas) y primeras pruebas de `readingMapper` y `httpClient`.
    * En el repositorio del backend (separado de este proyecto), alinear: columna `reviewed_on`, borrado lógico en `DELETE` (marca `is_deleted` y actualiza `updated_at`) y `GET` que excluye registros eliminados. Confirmar además que los registros históricos que el ETL cargó en Neon cumplen el contrato de la app (ver 7.4).
    * Conectar la app a la API mediante `EXPO_PUBLIC_API_BASE_URL` (validando `/health` y los endpoints CRUD). En teléfono físico usar `adb reverse tcp:8000 tcp:8000` o la IP local.
    * Tráfico HTTP solo en desarrollo: convertir `app.json` en `app.config.ts` y usar el plugin `expo-build-properties` para activar `android.usesCleartextTraffic` únicamente cuando la variable `APP_VARIANT` sea `development` (patrón estándar de variantes en Expo). Las compilaciones de producción lo dejan desactivado y exigen HTTPS. Verificar el nombre exacto de la opción en la documentación vigente de Expo SDK 58. Expo Go no necesita esta configuración.
    * Tema claro/oscuro con colores de estado en los temas e idioma con `en` por defecto y sin textos fijos en componentes. Ambas preferencias se guardan con AsyncStorage (claves `bookdog.theme_mode` y `bookdog.locale`) y se leen al iniciar, manteniendo visible la pantalla de inicio hasta terminar la lectura.
2. **Fase 2 — Módulo de Lectura y Visualización con Filtros (Paso 1 del CRUD):** `ListReadingsUseCase` (devuelve las lecturas activas) y la regla pura `filterReadings` (estado y búsqueda por título/autor con claves normalizadas mediante `normalizeText`), `ReadingsListScreen`, `ReadingCard` y el hook `useReadings` según el contrato 5.10: la lista se carga una vez y se filtra en memoria, sin una petición por tecla. Incluye ordenamiento y filtros de estado (`in_progress`, `completed`, `abandoned`, `paused`). Incluir las 5 portadas *placeholder* aleatorias por render (`PlaceholderCover`). Pruebas unitarias de `normalizeText` y `filterReadings`.
3. **Fase 3 — Creación de Nuevos Registros (Paso 2 del CRUD):** `ReadingFormScreen` con `AuthorPicker` (selector de los autores que ya existen, con búsqueda insensible a acentos, puntuación, orden de las palabras e iniciales, y la opción "Crear autor nuevo" con aviso de autores parecidos; ver 2.3 de `project-specs.md`) y `TitleSuggestions` (regla pura `findSimilarReadings`) con *debounce* y la acción "Usar este título / Registrar nueva lectura de este libro", e integración de la petición POST hacia la API FastAPI. Pruebas unitarias de `authorMatchKey`, `listAuthors` y `findSimilarAuthors`.
4. **Fase 4 — Actualización y Edición de Registros (Paso 3 del CRUD):** edición de título, autor, formato, idioma, fechas y estado mediante PUT/PATCH hacia la API FastAPI, con actualización optimista/reactiva en la interfaz. Pantalla `AuthorsScreen` con `RenameAuthorUseCase` (renombrar o fusionar autor): actualiza el texto del autor en todas sus lecturas; cada lectura afectada cambia su `updated_at`. Comportamiento ante fallos parciales: ver 5.11.
5. **Fase 5 — Eliminación de Registros (Paso 4 del CRUD):** eliminación lógica mediante la API FastAPI, con confirmación visual previa (*Alert*).
6. **Fase 6 — Reglas de Abandono y Métricas:** `getEffectiveStatus` y `getAbandonmentAlert` en `domain/rules/` (umbrales `MAX_OPEN_DAYS_WARNING = 60` y `ABANDONED_DAYS_THRESHOLD = 90`), `AbandonmentAlertBadge` con las acciones de la regla 2.4 (cerrar, abandonar, pausar, mantener en curso con `reviewed_on = hoy`), `ComputeReadingMetricsUseCase` y `StatsScreen` con las gráficas requeridas (retirando el cálculo que hoy está dentro de la pantalla). Pruebas unitarias de `getEffectiveStatus`, `getAbandonmentAlert` y `ComputeReadingMetricsUseCase`.
7. **Fase 7 — Persistencia Local (SQLite) y Exportación:**
    * Configurar `expo-sqlite` con migraciones (`PRAGMA user_version`), `SqliteReadingDataSource` con `generateId` (`expo-crypto`) y `now` inyectados, y cambiar el contenedor a modo local-first.
    * `ExportReadingsJsonUseCase`: exportación en formato de respaldo v1 (solo exportación: no hay importación de JSON). El archivo se escribe en la carpeta de caché y se entrega con la hoja de compartir del sistema (`expo-sharing`), desde la cual se guarda donde se prefiera; pantalla `BackupScreen` (el botón dice "Compartir respaldo", no "Exportar a Descargas").
    * Pruebas unitarias del formato de respaldo (`BackupFileV1`: versión, fecha de exportación y exclusión de registros eliminados).
8. **Fase 8 — Sincronización Manual Local-First con FastAPI + PostgreSQL (Neon):** API FastAPI protegida por HTTPS y clave/token guardado en `expo-secure-store`, `SyncReadingsUseCase` y `SyncScreen` con botón de sincronización manual, resolución *Last-Write-Wins* por `updated_at` (empate: gana el servidor), propagación de eliminaciones con *tombstones* y resumen persistido en `sync_metadata`. Pruebas unitarias de la resolución *Last-Write-Wins*, incluido el empate. Prerrequisito: el backend debe estar desplegado en Render con HTTPS (ver 7.3); la URL de producción se configura mediante `EXPO_PUBLIC_API_BASE_URL` y la API key se guarda con `expo-secure-store`. La primera sincronización de una instalación nueva (base local vacía y `last_synced_at` nulo) descarga todos los registros de Neon: así llegan los datos históricos que cargó el ETL, sin botón ni importación aparte. Con cientos de registros la descarga no se pagina.
9. **Fase 9 — Pruebas en Dispositivos Reales (Android 10 y Android 16):** validar flujos completos, primera sincronización en una instalación limpia (debe descargar todos los registros históricos), rendimiento y renderizado en Motorola G8 Power Lite (Android 10 / API 29) y Samsung Galaxy A17 (Android 16 / API 36), incluyendo márgenes y áreas seguras en pantalla completa. Comprobar también que la compilación de producción rechaza HTTP sin cifrar y que el respaldo se comparte correctamente desde ambos dispositivos.

---

## 5. Contratos de Datos por Módulo

Los contratos con forma `snake_case` (5.3, 5.5 y 5.6) son **DTOs que viven en `data/dtos/`**: solo la capa de datos los conoce y los convierte con `data/mappers/`. Los tipos de dominio (5.1, 5.2 y 5.7) usan `camelCase` y son los únicos que ven `features/` y los casos de uso.

### 5.1 Entidad de Dominio (`ReadingRecord`)

```ts
export type ReadingFormat = 1 | 2; // 1 = physical, 2 = digital
export type ReadingLanguage = "en" | "es";
export type ReadingStatus = "in_progress" | "completed" | "abandoned" | "paused";

export interface ReadingRecord {
  id: string; // UUID
  title: string;
  author: string;
  format: ReadingFormat;
  language: ReadingLanguage;
  startedOn: string; // YYYY-MM-DD (calendar date, no timezone shift)
  finishedOn: string | null; // YYYY-MM-DD or null
  reviewedOn: string | null; // YYYY-MM-DD or null
  readingStatus: ReadingStatus; // stored status, decided by the user
  createdAt: string; // ISO-8601 UTC timestamp
  updatedAt: string; // ISO-8601 UTC timestamp
}

export type NewReading = Omit<ReadingRecord, "id" | "createdAt" | "updatedAt">;
export type ReadingUpdate = Partial<NewReading>;
```

La entidad **no** contiene `syncStatus`, `isDeleted` ni `ownerId`.

### 5.2 Contrato del Repositorio (`ReadingRepository`)

```ts
// RequestOptions y RenameAuthorResult se definen en este mismo archivo (domain/repositories/ReadingRepository.ts)
export interface ReadingRepository {
  getReadings(options?: RequestOptions): Promise<ReadingRecord[]>; // nunca incluye registros eliminados
  getReadingById(id: string, options?: RequestOptions): Promise<ReadingRecord | null>;
  createReading(reading: NewReading): Promise<ReadingRecord>;
  updateReading(id: string, changes: ReadingUpdate): Promise<ReadingRecord>;
  deleteReading(id: string): Promise<void>; // borrado lógico; lanza RepositoryError ante cualquier fallo
  renameAuthor(oldName: string, newName: string): Promise<RenameAuthorResult>; // ver 5.11
}
```

El identificador y las marcas de tiempo los asigna la capa que persiste: el servidor en las fases 1 a 6 y `SqliteReadingDataSource` (con `generateId` y `now` inyectados) a partir de la fase 7. Así el contrato no cambia entre fases.

**Contratos que encapsulan infraestructura.** La interfaz y el dominio no pueden usar `expo-sharing` ni `expo-secure-store` (ver 3.3), así que esas operaciones se exponen mediante contratos de dominio:

```ts
export interface BackupRepository {
  /** Escribe el respaldo v1 en la caché y abre la hoja de compartir del sistema. */
  shareBackup(readings: ReadingRecord[]): Promise<void>;
}

export interface SyncRepository {
  hasApiKey(): Promise<boolean>;
  saveApiKey(apiKey: string): Promise<void>;
  sync(): Promise<SyncSummary>;
}

export interface SyncSummary {
  syncedAt: string; // ISO-8601 UTC
  uploaded: number;
  downloaded: number;
  resolvedConflicts: number;
}
```

* `ExportReadingsJsonUseCase` obtiene las lecturas y llama a `BackupRepository.shareBackup`.
* `SyncRepositoryImpl` aplica `server_changes`, incluidos los *tombstones*, directamente sobre el datasource local con DTOs, conservando `is_deleted`, `owner_id` y `sync_status`. En una instalación nueva (base local vacía y `last_synced_at` nulo) la respuesta trae todos los registros de la nube: esa primera descarga es la que entrega al dispositivo los datos históricos.

### 5.3 DTO de Datos (`ReadingDto`, solo en `data/`)

```ts
export interface ReadingDto {
  id: string;
  title: string;
  author: string;
  format: ReadingFormat;
  language: ReadingLanguage;
  started_on: string;
  finished_on: string | null;
  reviewed_on: string | null;
  reading_status: ReadingStatus;
  created_at: string;
  updated_at: string;
  owner_id: string;
  is_deleted: boolean;
  sync_status?: "synced" | "pending"; // solo en SQLite local
}
```

La conversión DTO ↔ entidad vive únicamente en `data/mappers/readingMapper.ts` (sin `any`). `parseReadingDto` valida la forma de lo que devuelve la API y lanza `RepositoryError` de tipo `invalid_data` si no coincide. Los datasources (interfaz `ReadingDataSource`) devuelven DTOs; `ReadingRepositoryImpl` descarta los eliminados y los convierte en entidades. Las lecturas del repositorio reciben `RequestOptions` (`{ signal?: AbortSignal }`) para poder cancelarse.

### 5.4 JSON Histórico (sin contrato en la app)

El JSON histórico ya fue normalizado por el script ETL del backend y cargado en Neon. La app no lo importa y no define ningún tipo para él: los registros históricos llegan al dispositivo con la primera sincronización (5.6). En Neon esos registros deben cumplir el contrato de la app: UUID como `id`, `reviewed_on` nulo, `is_deleted` falso, `owner_id = '1'`, fechas `YYYY-MM-DD` y `created_at`/`updated_at` en ISO/UTC.

### 5.5 Archivo de Respaldo v1 (`BackupFileV1`, solo exportación)

```ts
export interface BackupFileV1 {
  schema_version: 1;
  exported_at: string; // ISO-8601 UTC
  readings: Array<{
    id: string; // UUID
    title: string;
    author: string;
    format: ReadingFormat;
    language: ReadingLanguage;
    started_on: string;
    finished_on: string | null;
    reviewed_on: string | null;
    reading_status: ReadingStatus;
    created_at: string;
    updated_at: string;
  }>; // sin registros eliminados
}
```

`BackupFileV1` es un DTO de `data/dtos/` y un formato de archivo propio (versión 1), **no** un DTO HTTP de FastAPI: todos sus nombres usan `snake_case` y cualquier cambio de forma exige subir `schema_version`. La app solo lo **escribe** (exportación); no existe importación, porque la nube es la copia de restauración.

### 5.6 Contrato de Sincronización (`SyncPayload` / `SyncResponse`)

```ts
export interface SyncPayload {
  last_synced_at: string | null;
  changes: Array<{
    id: string;
    title: string;
    author: string;
    format: ReadingFormat;
    language: ReadingLanguage;
    started_on: string;
    finished_on: string | null;
    reviewed_on: string | null;
    reading_status: ReadingStatus;
    created_at: string;
    updated_at: string; // el cliente envía su marca; el servidor no la reescribe
    owner_id: string;
    is_deleted: boolean; // true = tombstone
  }>;
}

export interface SyncResponse {
  synced_at: string;
  server_changes: SyncPayload["changes"];
  resolved_count: number;
}
```

Resolución por registro: gana el de `updated_at` más reciente (incluye *tombstones*); si son iguales, gana la versión del servidor.

**Primera sincronización y *tombstones*:** cuando `last_synced_at` es nulo, el servidor **no** incluye registros con `is_deleted = true` en `server_changes` (el dispositivo no tiene nada que borrar). Como defensa adicional, el cliente ignora, sin guardarlo, cualquier *tombstone* de un `id` que no existe localmente. En las sincronizaciones posteriores los *tombstones* sí se envían y se aplican.

Todo el contrato HTTP/JSON usa `snake_case` de extremo a extremo (incluidos los campos de envoltura), que es la convención natural de FastAPI/Pydantic. La conversión a `camelCase` de TypeScript ocurre únicamente en `data/`, de modo que la interfaz nunca ve `snake_case`.

### 5.7 Reglas de Dominio (`domain/rules/`)

```ts
normalizeText(value: string): string;
authorMatchKey(author: string): string;
listAuthors(readings: ReadingRecord[]): Array<{ name: string; readings: number }>;
findSimilarAuthors(query: string, authors: string[]): string[];
findSimilarReadings(readings: ReadingRecord[], author: string, titleQuery: string): ReadingRecord[];
searchAuthors(query: string, authors: string[]): string[];
validateReading(reading: NewReading): ReadingValidationCode[];
cleanText(value: string): string;
getEffectiveStatus(reading: ReadingRecord, today: string): ReadingStatus;
getAbandonmentAlert(reading: ReadingRecord, today: string): "none" | "warn" | "auto_abandoned";
filterReadings(
  readings: ReadingRecord[],
  filters: { status: ReadingStatus | "all"; query: string },
  today: string,
): ReadingRecord[]; // el estado se evalúa con getEffectiveStatus; la búsqueda usa normalizeText
```

* `authorMatchKey`: minúsculas, sin acentos (`normalize("NFD")`) y sin puntuación; separa en palabras, descarta sufijos (`jr`, `sr`, `ii`, `iii`) e iniciales de una sola letra (si no queda ninguna palabra, conserva las originales), ordena alfabéticamente y une con un espacio. `"Dick, Philip"`, `"Philip Dick"` y `"Philip K. Dick"` producen `dick philip`. **Solo sirve para coincidir**: la identidad del autor es su texto exacto.
* `listAuthors`: autores distintos por texto exacto, con su cantidad de lecturas, ordenados por nombre.
* `findSimilarAuthors`: devuelve los autores existentes cuya clave coincide con la de `query` o que comparten con ella al menos una palabra de tres o más letras (por ejemplo, el apellido), con las coincidencias exactas primero. Nunca decide: la interfaz muestra el resultado y el usuario elige.
* `authorWords`: palabras significativas de un nombre de autor (minúsculas, sin acentos ni puntuación, sin sufijos ni iniciales; si no queda ninguna, conserva las originales). `authorMatchKey` y las búsquedas de autores se construyen sobre ella.
* `searchAuthors` (y `matchesAuthorQuery`, que usa también `filterReadings`): filtrado en vivo del selector de autores. Cada palabra escrita debe ser **prefijo** de alguna palabra del autor, sin importar el orden: `"phil dick"` y `"dick, ph"` encuentran a `"Philip K. Dick"`. Una consulta vacía devuelve todos.
* `validateReading`: devuelve los códigos de los problemas de una lectura (`title_required`, `author_required`, `invalid_started_on`, `invalid_finished_on`, `invalid_reviewed_on`, `finished_before_started`, `completed_requires_finished_on`, `finished_on_requires_completed`). Las fechas deben ser fechas calendario reales (`isCalendarDate`). `CreateReadingUseCase` y `UpdateReadingUseCase` limpian los textos con `cleanText` (recortan y colapsan espacios), la ejecutan y, si hay problemas, lanzan `ReadingValidationError` con esos códigos; la interfaz los traduce.
* `daysBetween` (días calendario entre dos `YYYY-MM-DD`) y `abandonmentThresholds` (`MAX_OPEN_DAYS_WARNING = 60`, `ABANDONED_DAYS_THRESHOLD = 90`) sostienen las reglas de abandono.
* `findSimilarReadings`: de las lecturas del autor (texto exacto) devuelve las cuyo título coincide, comparado con `normalizeText`, con lo que se está escribiendo. Alimenta la acción "Usar este título / Registrar nueva lectura de este libro" y el aviso de posible duplicado (mismo libro y misma fecha de inicio). Es una regla pura sobre la lista ya cargada, no un caso de uso.
* Fecha de referencia = `reviewedOn ?? startedOn`.
* Solo aplica a lecturas con `readingStatus = 'in_progress'` y `finishedOn = null`; `paused`, `abandoned` y `completed` se respetan.
* `> MAX_OPEN_DAYS_WARNING` (60) → `warn`; `> ABANDONED_DAYS_THRESHOLD` (90) → estado efectivo `abandoned` (`auto_abandoned`).
* **Regla de consistencia:** una lectura es `completed` si y solo si tiene `finishedOn` (es decir, inició y terminó). `abandoned`, `paused` e `in_progress` siempre tienen `finishedOn = null`. `CreateReadingUseCase` y `UpdateReadingUseCase` validan esta regla.

### 5.8 Reglas de Métricas (`ComputeReadingMetricsUseCase`)

* "Libros leídos" = lecturas con estado efectivo `completed`; se agrupan por mes y año de `finished_on`.
* Año más/menos productivo = años con mayor/menor cantidad de lecturas completadas.
* Autor favorito = mayor cantidad de lecturas completadas por texto exacto de `author`.
* Más releídos = libros (`normalizeText(title)` + autor exacto) con más de un registro, ordenados por cantidad de registros.
* Tasa de finalización = completadas / (completadas + abandonadas efectivas). Una lectura solo cuenta como completada si cumple la regla de consistencia de 5.7; las abandonadas nunca cuentan como completadas. Las lecturas en curso o pausadas no entran en el cálculo. Si el denominador es 0, la gráfica muestra "sin datos".
* Idioma y formato: porcentajes sobre el total de lecturas no eliminadas.

### 5.9 Errores y Tiempos Límite

```ts
export type RepositoryErrorKind =
  | "network" | "timeout" | "cancelled" | "not_found" | "unauthorized"
  | "server" | "invalid_data" | "storage";

export class RepositoryError extends Error {
  readonly kind: RepositoryErrorKind;
  readonly status?: number; // código HTTP, si aplica
  constructor(
    kind: RepositoryErrorKind,
    options: { message?: string; status?: number; cause?: unknown } = {},
  ); // asigna `cause` a mano y fija el prototipo para que `instanceof` funcione tras transpilar
}

// Los hooks ignoran las cancelaciones sin mostrar nada
export const isCancelledError = (error: unknown): boolean =>
  error instanceof RepositoryError && error.kind === "cancelled";
```

* La capa de datos lanza **únicamente** `RepositoryError`; nunca un `Error` genérico ni mensajes con URLs.
* `httpClient.ts` aplica un tiempo límite (`API_TIMEOUT_MS`, propuesta: 10 000 ms) mediante `AbortController` y acepta una señal externa para cancelar la petición cuando la pantalla se desmonta o cambian los filtros.
* La sincronización usa un tiempo límite mayor (`SYNC_TIMEOUT_MS`, propuesta: 90 000 ms) para tolerar el arranque en frío del servidor, que en los planes gratuitos de hosting puede tardar cerca de un minuto. Mientras tanto, la pantalla muestra un estado "conectando".
* Un `404` en `getReadingById` devuelve `null`; en el resto de operaciones es `not_found`. Un `401`/`403` es `unauthorized` (en la sincronización indica que hay que configurar la clave).
* Los hooks traducen `kind` a una clave del sistema de traducciones. Los textos de la interfaz no mencionan URLs, puertos ni nombres de infraestructura.
* Comportamiento de `httpClient.ts`: un `fetch` que falla → `network`; cancelación por tiempo límite → `timeout`; cancelación pedida por quien llama (o señal ya abortada antes de enviar) → `cancelled`, que los hooks ignoran con `isCancelledError` sin mostrar error; `400`/`422` → `invalid_data`; cualquier otro código no exitoso (`5xx` incluido) → `server`; respuesta `204` o cuerpo vacío → resultado vacío (caso de `DELETE`, que devuelve `void`); cuerpo que debía ser JSON y no lo es → `invalid_data`. Siempre se conserva el error original en `cause` y el código HTTP en `status`.

### 5.10 Contrato de los Hooks de Carga (`useReadings`, `useSimilarReadings`)

* `useReadings` carga la lista **una sola vez** al montar y al refrescar (*pull-to-refresh*), con un `AbortController`. Una carga nueva aborta la anterior, y al desmontar se aborta la pendiente.
* Los cambios de búsqueda o de filtro **no generan peticiones**: se aplican en memoria con `filterReadings` (dentro de `useMemo`). Así no existen respuestas viejas que lleguen después de las nuevas.
* Las respuestas de una carga cancelada se descartan sin mostrar error; una cancelación nunca es un error de interfaz.
* No hay reintentos automáticos: el usuario reintenta con el botón o con el gesto de refrescar.
* Tras crear, editar o eliminar, la lista se recarga o se actualiza en memoria con el resultado devuelto.
* **Formulario:** `useReadingForm` carga la lista de lecturas **una sola vez** al abrir el formulario (con `ListReadingsUseCase`, cancelable) y de ella derivan `useAuthors` y `useSimilarReadings`. Ambos consultan **en memoria**, sin peticiones por tecla. `useSimilarReadings` aplica *debounce* de ~250 ms a lo que se escribe en el título y usa `findSimilarReadings`; como trabaja sobre datos ya cargados, no hay consultas que lleguen tarde.
* Autores: `useAuthors` deriva la lista con `listAuthors` a partir de las lecturas que cargó `useReadingForm`; el selector filtra en memoria (sin peticiones) y, al crear un autor nuevo, `findSimilarAuthors` muestra los parecidos antes de guardar.
* Los hooks exponen siempre uno de los estados `loading`, `empty`, `error` o `ready`.
* **Fecha actual:** los hooks obtienen `today` (fecha local `YYYY-MM-DD`) de `useToday` (`shared/hooks/useToday.ts`), que se recalcula cuando la app vuelve al primer plano (`AppState`) y al enfocar la pantalla; no usa temporizadores. Las reglas de dominio reciben `today` como parámetro y siguen siendo puras.
* **Estado mostrado:** la lista y las gráficas muestran y filtran por el estado efectivo (`getEffectiveStatus`). Si difiere del guardado (abandono automático a los 90 días), `ReadingCard` muestra el estado efectivo junto con `AbandonmentAlertBadge` para que el usuario decida. El estado efectivo nunca se escribe en la base de datos por sí solo.

### 5.11 Renombrar o Fusionar un Autor (`RenameAuthorUseCase`)

```ts
export interface RenameAuthorResult {
  updated: number; // lecturas actualizadas
  failed: number; // lecturas que no se pudieron actualizar
}
```

* `RenameAuthorResult` y `RequestOptions` se definen en `domain/repositories/ReadingRepository.ts`, junto al contrato que los usa.
* El caso de uso limpia los espacios sobrantes de `newName`, rechaza un nombre vacío, no hace nada si es idéntico a `oldName` y delega en `ReadingRepository.renameAuthor`. Cambia el `author` de todas las lecturas cuyo autor sea exactamente `oldName`; si `newName` ya existe, el resultado es una fusión y no hay un paso adicional.
* **Fases con API (3 a 6):** el repositorio actualiza lectura por lectura, porque no hay transacción entre varias peticiones. Un fallo a mitad **no se revierte**: se termina el lote y se devuelve cuántas lecturas se actualizaron y cuántas fallaron. La interfaz informa "Se actualizaron X de Y" y ofrece reintentar. **Reintentar es seguro (idempotente):** solo toca las lecturas que todavía tienen el nombre anterior. Mientras el lote no termina, el autor puede aparecer con los dos nombres. Para encontrar las lecturas afectadas, `ReadingRepositoryImpl` usa la lista que ya obtiene con `getReadings` y filtra en memoria por el texto exacto de `oldName`, sin pedirle al backend un filtro por autor (innecesario con cientos de registros). En cada reintento vuelve a leer la lista, de modo que las lecturas ya actualizadas no se repiten. Si el volumen creciera, se agregaría un filtro por autor en la API.
* **Local-first (fase 7 en adelante):** el repositorio hace el cambio en **una sola transacción** de SQLite (todo o nada). Cada lectura afectada cambia su `updated_at` y se sincroniza como cualquier edición.
* La interfaz bloquea otras acciones sobre autores mientras el lote está en curso y refresca la lista al terminar.

---

## 6. Diagramas de Flujo (Mermaid Chart)

### 6.1 Reglas de Dependencia entre Capas

```mermaid
flowchart LR
    APP["app - rutas"] --> FEAT["features"]
    APP --> SHARED["shared"]
    APP --> DI["di - container"]
    FEAT --> DI
    FEAT --> SHARED
    FEAT --> DOM["domain"]
    DI --> DOM
    DI --> DATA["data"]
    DATA --> DOM
```

### 6.2 Flujo de Selección de Autor en el Formulario

```mermaid
flowchart TD
    A["Usuario abre el campo Autor"] --> B["Mostrar autores existentes con listAuthors"]
    B --> C["Usuario escribe: filtrar con authorMatchKey"]
    C --> D{"Hay coincidencias"}
    D -- Si --> E["Mostrar autores coincidentes"]
    E --> F{"Usuario elige uno"}
    F -- Si --> G["Usar el texto exacto del autor elegido"]
    F -- "Ninguno es" --> H["Mostrar Crear autor nuevo"]
    D -- No --> H
    H --> I["findSimilarAuthors: mostrar autores parecidos"]
    I --> J{"Usuario confirma que es otro autor"}
    J -- No --> E
    J -- Si --> K["Crear autor nuevo con el texto escrito"]
    G --> L["Continuar con las sugerencias de titulo"]
    K --> L
```

### 6.3 Flujo CRUD, Sugerencias con Debounce

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Loading: cargar lecturas
    Loading --> Empty: 0 registros activos
    Loading --> Ready: 1 o mas registros activos
    Loading --> Error: fallo de lectura
    Ready --> Debouncing: escribir autor o titulo
    Debouncing --> ShowingSuggestions: consultar en memoria las lecturas ya cargadas
    ShowingSuggestions --> Ready: usar este titulo o seguir editando
    Empty --> Saving: crear lectura
    Ready --> Saving: crear, editar o eliminar
    Saving --> Ready: exito y recalcular alertas y graficas
    Saving --> Error: fallo de escritura
    Error --> Ready: reintentar o cerrar aviso
```

### 6.4 Regla de Abandono de Lecturas Abiertas

```mermaid
flowchart TD
    A["Lectura con finished_on vacio"] --> B{"reading_status"}
    B -- "completed, abandoned o paused" --> Z["Se respeta el estado explicito"]
    B -- "in_progress" --> C["Fecha de referencia: reviewed_on, o started_on si no existe"]
    C --> D{"Dias desde la fecha de referencia"}
    D -- "60 o menos" --> E["Sin aviso"]
    D -- "mas de 60 y hasta 90" --> F["Mostrar AbandonmentAlertBadge"]
    D -- "mas de 90" --> G["Estado efectivo abandoned en graficas y metricas"]
    F --> H{"Accion del usuario"}
    G --> H
    H -- "Cerrar" --> I["finished_on = fecha de termino y status completed"]
    H -- "Abandonar" --> J["status abandoned"]
    H -- "Pausar" --> K["status paused"]
    H -- "Mantener en curso" --> L["reviewed_on = hoy, el conteo reinicia"]
```

### 6.5 Flujo de Sincronización Manual (Local-First a FastAPI a Neon)

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuario
    participant UI as SyncScreen
    participant UC as SyncReadingsUseCase
    participant Local as SQLite local
    participant Secure as expo-secure-store
    participant API as FastAPI por HTTPS
    participant PG as PostgreSQL Neon

    User->>UI: Pulsa Sincronizar ahora
    UI->>UI: Estado loading
    UI->>UC: execute
    UC->>Secure: Leer API key
    alt Clave ausente
        UC-->>UI: Error de configuracion
        UI-->>User: Estado error, configurar clave API
    else Clave disponible
        UC->>Local: Leer registros con sync_status pending, incluidos tombstones
        UC->>API: POST /sync con clave, last_synced_at y changes
        alt Sin red o error HTTP
            API-->>UC: Error de red o servidor
            UC-->>UI: Error, los datos siguen seguros en SQLite
            UI-->>User: Estado error
        else Respuesta 200
            API->>PG: Last-Write-Wins por updated_at, empate gana el servidor
            PG-->>API: server_changes vigentes y synced_at
            API-->>UC: synced_at, server_changes y resolved_count
            UC->>Local: Aplicar server_changes por Last-Write-Wins y marcar synced
            UC->>Local: Guardar last_synced_at y resumen
            UC-->>UI: Resumen de sincronizacion
            UI-->>User: Estado success con resumen
        end
    end
```

En una instalación nueva (base local vacía y `last_synced_at` nulo) la respuesta `server_changes` contiene todos los registros de Neon: esa primera sincronización entrega al dispositivo los datos históricos. Con cientos de registros no se pagina.

---

## 7. Documentos de Apoyo a Actualizar y Decisiones Abiertas

### 7.1 Cambios Necesarios en `AGENTS.md`, `.clinerules/` y `.ia/`

* `workflows.md`: sustituir `bun install` por `npm install`; documentar los scripts `typecheck`, `lint` y `test` de `package.json` en la sección de verificación.
* `translations.ts` (en `shared/i18n/`): la etiqueta de exportación pasa de "Exportar BD a Descargas (JSON)" a "Compartir respaldo (JSON)" en ambos idiomas, porque el archivo se entrega por la hoja de compartir.
* `architecture.md` y `react-native-standards.md`: reemplazar `presentation/` por `features/` y `shared/`; agregar `src/di/`, `domain/rules/`, `data/dtos/` y `data/mappers/`; renombrar `useCases/` → `use-cases/` y `datasources/` → `data-sources/`; actualizar los dispositivos (Samsung Galaxy A17).
* `react-native-standards.md`: agregar la regla de nombres de archivo (1.2), la tabla de imports permitidos (3.2) y la obligación de que todo texto visible use traducciones y todo color salga del tema.
* Todos los archivos: revisar que los encabezados `@file` y las referencias a rutas reflejen los nombres nuevos.

### 7.2 Decisiones Abiertas y Resueltas

| # | Tema | Estado |
| --- | --- | --- |
| 1 | Estilo visual | **Resuelto:** se admiten algunas esquinas redondeadas |
| 2 | Iconografía | **Resuelto:** `Ionicons` (ya usada en las pestañas); los emojis de los botones se reemplazan por íconos |
| 3 | Persistencia de preferencias de tema e idioma | **Resuelto:** `@react-native-async-storage/async-storage`, desde la fase 1 |
| 4 | Exportación del respaldo | **Resuelto:** compartir el archivo con `expo-sharing` |
| 5 | Definición de "tasa de finalización" | **Resuelto:** completadas / (completadas + abandonadas efectivas); una lectura es completada solo si tiene fecha de inicio y de término |
| 6 | HTTP sin cifrar en compilaciones propias durante el desarrollo | **Resuelto:** se habilita solo en compilaciones de desarrollo (`APP_VARIANT`); producción exige HTTPS |
| 7 | Ubicación del backend | **Resuelto:** repositorio separado |
| 8 | Herramienta de pruebas | **Resuelto:** `jest-expo` |
| 9 | Dónde se despliega FastAPI con HTTPS para uso fuera de casa | **Resuelto:** Render. Alternativa documentada: Vercel (ver 7.3 de `plan.md`) |
| 10 | Autores duplicados (\"Dick, Philip\" vs \"Philip K. Dick\") | **Resuelto:** selector de autores existentes derivado de las lecturas (sin tabla aparte), aviso de parecidos y renombrar o fusionar (2.3 de `project-specs.md`) |
| 11 | Importación del JSON histórico | **Resuelto:** se elimina; el ETL del backend ya cargó los datos en Neon. Solo se conserva la exportación del respaldo |
| 12 | Sincronización de la nube al dispositivo | **Resuelto:** una sola sincronización bidireccional; la primera descarga todo, sin paginar |

### 7.3 Hosting del Backend

El backend vive en un repositorio separado; esta sección solo documenta lo que la app necesita de él y qué cambiaría si se cambia de proveedor. Las condiciones de los planes gratuitos varían con el tiempo: verificarlas antes de desplegar.

**Elegido: Render** (servicio web convencional).

* Se despliega el FastAPI sin adaptarlo, con un comando de arranque del tipo `uvicorn main:app --host 0.0.0.0 --port $PORT`, y recibe HTTPS del proveedor.
* La API key y la cadena de conexión a Neon se configuran como variables de entorno del servicio, nunca en el código.
* En el plan gratuito el servicio se suspende tras 15 minutos sin tráfico y la siguiente petición tarda cerca de un minuto en despertarlo. La app lo tolera con `SYNC_TIMEOUT_MS` (5.9) y un estado "conectando". Si resulta molesto, la alternativa es un plan de pago, que no se suspende.
* Documentación: https://render.com/docs/free

**Alternativa documentada: Vercel** (funciones sin servidor).

* Ejecuta FastAPI como función en su runtime de Python: se exporta la instancia `app` desde un punto de entrada compatible y no hay comando de arranque ni `PORT`.
* Arranque en frío más corto, pero cada invocación puede abrir una conexión nueva a Postgres: usar la cadena de conexión *pooled* de Neon y mantener `/sync` sin estado.
* Versiones de Python admitidas por Vercel: 3.12, 3.13 y 3.14; verificar la del backend antes de migrar.
* Qué cambiaría en esta app: solo el valor de `EXPO_PUBLIC_API_BASE_URL` y, si se desea, `SYNC_TIMEOUT_MS`. El contrato HTTP (5.3, 5.6 y 5.9) no varía.
* Documentación: https://vercel.com/docs/frameworks/backend/fastapi y la guía de migración desde Render, https://vercel.com/kb/guide/migrate-a-python-api-from-render-to-vercel

### 7.4 Verificaciones Técnicas Pendientes antes de Implementar

No son decisiones, sino comprobaciones contra la documentación vigente o contra el proyecto real:

* API de `expo-sharing` en SDK 58 (entrega del respaldo desde un archivo en caché) y escritura del archivo con la API `File`/`Paths` de `expo-file-system`.
* Nombre y comportamiento exactos de la opción de `expo-build-properties` para permitir HTTP solo en desarrollo (`usesCleartextTraffic`), y lectura de `APP_VARIANT` en `app.config.ts`.
* Versiones que instala `npx expo install` para `@react-native-async-storage/async-storage`, `expo-sqlite`, `expo-crypto`, `expo-sharing`, `expo-secure-store`, `jest-expo` y la librería de gráficas.
* Que las reglas de lint de 3.3 funcionan con el `eslint.config.js` real del proyecto, tanto con el alias `@/` como con rutas relativas.
* Que `tsc` acepta la propiedad `cause` de `Error` con el `lib` del proyecto (se asigna a mano, sin pasar opciones al constructor).
* Que `jest-expo` resuelve el alias `@/` con `moduleNameMapper` y que ejecuta con éxito `readingMapper.test.ts` y `httpClient.test.ts`.
* Que el archivo `.env.development` define `EXPO_PUBLIC_API_BASE_URL` (por ejemplo, `http://127.0.0.1:8000/api/v1`) y que `.env*` está en `.gitignore` si contiene datos privados.
* Que `npm run lint` no marca como error los globals de Jest (`describe`, `it`, `expect`) en los archivos `*.test.ts`; si lo hace, se agrega un bloque para esos archivos con los globals de Jest, manteniendo las mismas fronteras entre capas.
* Condiciones vigentes del plan gratuito de Render antes de desplegar.
* Cadena de conexión *pooled* de Neon si algún día se migra a Vercel.

* Que los registros históricos cargados en Neon por el ETL cumplen el contrato de la app: UUID como `id`, `reviewed_on` nulo, `is_deleted` falso, `owner_id = '1'`, fechas `YYYY-MM-DD` y `created_at`/`updated_at` en ISO/UTC.

* Que el backend omite los registros con `is_deleted = true` en la respuesta de `/sync` cuando `last_synced_at` es nulo (5.6).
* Que `String.prototype.normalize` y las propiedades Unicode de las expresiones regulares (`\p{L}`, `\p{M}`) funcionan en Hermes en ambos dispositivos (Android 10 y Android 16); `normalizeText` y `authorWords` dependen de ellas.

---

## Apéndice: Registro de Cambios respecto a la Versión Anterior

Las revisiones se numeran por documento: no todas modifican ambos archivos. Este apéndice es un registro histórico: si una entrada contradice el cuerpo normativo del documento (por ejemplo, menciona `ImportReport`, `title_search` o `author_search`, ya eliminados), **manda el cuerpo**.

* Se conserva el plan de fases "Granularizado y Secuencial" (API primero, local-first después) y se descarta el segundo plan duplicado; se agregan las fases 6 (abandono y métricas) y 7 (SQLite, importación y exportación), y la sincronización pasa a la fase 8 y las pruebas a la fase 9.
* Estructura de carpetas: `presentation/` se sustituye por `features/` y `shared/`; se agregan `src/di/`, `domain/rules/`, `data/dtos/` y `data/mappers/`; carpetas en `kebab-case`; archivos nombrados como su export principal.
* Se define la tabla de imports permitidos por capa y las reglas de lint que la refuerzan.
* Entidad `ReadingRecord` sin `syncStatus`, `isDeleted` ni `ownerId`; nuevo `reviewedOn`; tipos `NewReading` y `ReadingUpdate`; `deleteReading` devuelve `void`.
* `id` es UUID (se elimina la alternativa `INTEGER/SERIAL`); el contrato del repositorio no cambia al pasar a local-first.
* Esquema: nuevas columnas `reviewed_on`, `title_search` y `author_search` (estas dos últimas solo en SQLite local); `title` y `author` conservan acentos y mayúsculas.
* Contratos nuevos: `ReadingDto`, `BackupFileV1`, `ImportReport`, reglas de dominio y métricas; `SyncPayload` incluye `reviewed_on`.
* Resolución de conflictos: empate gana el servidor; *tombstones* para eliminaciones.
* Diagramas actualizados (importación con dos formatos, CRUD) y nuevos (dependencias entre capas, regla de abandono, sincronización).
* Entorno: `npm`, URL de API configurable, `adb reverse` para teléfonos físicos y dispositivo principal Samsung Galaxy A17.

### Segunda revisión (tras contrastar con una revisión externa)

* Contrato HTTP/JSON de sincronización completamente en `snake_case` (`last_synced_at`, `synced_at`, `server_changes`, `resolved_count`); se elimina la mezcla con `camelCase` de la versión anterior.
* Nueva sección 5.9: errores tipados (`RepositoryError`), tiempo límite y cancelación de peticiones; nuevos `domain/errors/` y `data/data-sources/httpClient.ts`.
* Estrategia de pruebas unitarias para reglas de dominio, mappers, casos de uso y resolución de conflictos, con la propuesta `jest-expo`; scripts `typecheck`, `lint` y `test`.
* Tabla de fases en las que se declara cada dependencia en `package.json`.
* Fase 1 refleja que el renombrado de carpetas y archivos ya está hecho, e incluye actualizar los imports de `src/app/` al alias `@/`, la cancelación de peticiones en los hooks y la integración de las reglas de lint en el `eslint.config.js` real.

### Tercera revisión (decisiones del usuario)

* Resueltas: estilo visual (se admiten esquinas redondeadas), iconografía (`Ionicons`), exportación por hoja de compartir (`expo-sharing`), backend en repositorio separado y `jest-expo` como herramienta de pruebas.
* Se elimina `backend/` del árbol de carpetas y se agrega `expo-sharing` a las dependencias de la fase 7.
* Nueva decisión abierta 9 (hosting del backend con HTTPS).

### Cuarta revisión (decisiones del usuario)

* Resueltas: persistencia de tema e idioma con AsyncStorage (fase 1, ya no depende de SQLite), definición de la tasa de finalización, y HTTP sin cifrar solo en compilaciones de desarrollo (`app.config.ts` + `expo-build-properties` + `APP_VARIANT`).
* Nueva regla de consistencia: `completed` si y solo si hay `finishedOn`.
* Tiempo límite de sincronización mayor (`SYNC_TIMEOUT_MS`) para tolerar arranques en frío del servidor.
* Decisión 9 (hosting) sigue abierta con Render y Vercel como candidatos.

### Quinta revisión (decisión del usuario)

* Hosting del backend: **Render**, con Vercel documentado como alternativa (nueva sección 7.3). Ya no quedan decisiones abiertas en la sección 7.
* La fase 8 indica como prerrequisito el despliegue del backend en Render con HTTPS.

### Sexta revisión (tras contrastar con otra revisión externa)

* Regla de lint por funcionalidad que prohíbe importaciones cruzadas entre `features/*`; el estilo de importación se precisa (alias `@/` entre carpetas de primer nivel, rutas relativas solo dentro de la misma carpeta).
* Aclaración de que los contratos `snake_case` y del JSON legado son DTOs de `data/dtos/` (nuevos `SyncDto`, `BackupFileDto`, `LegacyReadingDto`).
* `RepositoryError` con `status` y `cause`; comportamiento de `httpClient.ts` ante cuerpos vacíos, no JSON, cancelaciones y códigos HTTP.
* Nueva sección 5.10: los hooks cargan una vez y filtran en memoria (`filterReadings`), con cancelación y descarte de respuestas obsoletas; esto evita las condiciones de carrera entre búsquedas y respuestas.
* `ImportReport` incluye `invalidRecords`; regla de validación de fechas e ISO al importar (2.2 de `project-specs.md`).
* Nueva sección 7.4: verificaciones técnicas pendientes, que no son decisiones.

### Séptima revisión (tras contrastar con otra revisión externa)

* La regla de lint veda a `features/` y `app/` toda la infraestructura (`expo-secure-store`, `expo-document-picker`, `expo-sharing`, `expo-crypto`, AsyncStorage, además de SQLite y archivos). Para que eso sea coherente se agregan los contratos `BackupRepository` y `SyncRepository` (5.2) y el método `ReadingRepository.upsertReadings`, que la importación y la sincronización necesitaban para conservar `id` y marcas de tiempo.
* `BackupFileV1` pasa a `snake_case` completo (`schema_version`, `exported_at`) y se aclara que es un formato de archivo propio, no un DTO HTTP.
* La fecha `today` se obtiene con `useToday` y se recalcula al volver al primer plano; la interfaz muestra y filtra por estado efectivo (5.10).
* Los archivos de prueba siguen las mismas fronteras de lint; los globals de Jest quedan como verificación pendiente (7.4).

### Octava revisión (tras contrastar con otra revisión externa)

* La tabla de dependencias (3.2) se alinea con `eslint.config.js`: define una sola lista de librerías de infraestructura y la aplica a cada capa (incluido `expo-crypto` en `di/` y AsyncStorage en `shared/`).
* Se explicita cómo `upsertReadings` completa `is_deleted`, `owner_id` y `sync_status`, qué pasa con registros que existen como *tombstone* y que la sincronización aplica los cambios del servidor por su propio camino (DTOs sobre el datasource local), sin pasar por `upsertReadings`.

### Novena revisión (código base de la fase 1)

* Se escribió el primer código de la fase 1 (`ReadingRecord`, `RepositoryError`, `ReadingRepository`, `ReadingDto`, `ReadingDataSource`, `readingMapper`, `httpClient`, `ApiReadingDataSource`, `ReadingRepositoryImpl` y dos archivos de pruebas) y se alinearon con él los contratos del plan: nuevo tipo de error `cancelled` con `isCancelledError`, `RequestOptions` con `signal` en las lecturas del repositorio, flujo datasource → DTO → mapper → entidad, y cualquier código no exitoso distinto de los listados mapeado a `server`.
* Nuevas verificaciones pendientes en 7.4: alias `@/` en Jest y variable de entorno de la API.

### Décima revisión (autores, importación y sincronización)

* **Sustituye** las entradas anteriores de este apéndice sobre importación de dos formatos, alias de autores, `ImportReport`, `upsertReadings` y claves de búsqueda guardadas.
* Autores: selector de autores existentes (opción C, sin tabla), con `authorMatchKey`, `listAuthors` y `findSimilarAuthors` en `domain/rules/`, `RenameAuthorUseCase`, `AuthorPicker`, `AuthorsScreen` y el flujo 6.2.
* Las claves de coincidencia dejan de guardarse (se eliminan las columnas `title_search` y `author_search`): se calculan en memoria, coherente con el filtrado en memoria de 5.10.
* Se elimina la importación de JSON: fuera `ImportReadingsJsonUseCase`, `LegacyReadingDto`, `ImportReport`, `BackupInput`, `pickBackup`, `upsertReadings`, `AUTHOR_ALIASES`, la validación al importar y `expo-document-picker`. Se conserva solo la exportación.
* La fase 7 pasa a "Persistencia Local (SQLite) y Exportación". La primera sincronización descarga todo y reemplaza al antiguo flujo de importación; no hay botón de solo descarga.
* Nuevas verificaciones: contrato de los registros que el ETL cargó en Neon (7.4).

### Undécima revisión (tras contrastar con otra revisión externa)

* Nueva sección 5.11: renombrar o fusionar un autor con comportamiento definido ante fallos parciales (fases con API: sin reversión y reintento idempotente; local-first: una sola transacción) y método `ReadingRepository.renameAuthor`.
* Primera sincronización: el servidor omite *tombstones* cuando `last_synced_at` es nulo y el cliente ignora los de ids que no conoce (5.6); nueva verificación en 7.4.
* `findSimilarReadings` pasa de caso de uso a regla pura sobre la lista en memoria; `useReadingForm` carga la lista una vez y de ella derivan `useAuthors` y `useSimilarReadings` (5.10). Se corrige el diagrama 6.3, que aún hablaba de claves de búsqueda.
* Se elimina `"0000-00-00"` de la descripción de `finished_on` (el ETL ya normalizó el histórico) y se aclara que `FEATURES` coincide con las carpetas de `src/features/`.

### Duodécima revisión (código del dominio)

* Al escribir el código de las reglas y los casos de uso aparecieron piezas que el plan implicaba sin nombrar: `authorWords`, `searchAuthors` (filtrado en vivo del selector de autores por prefijo de palabras), `validateReading` con `ReadingValidationError` (los casos de uso de crear y editar validan la consistencia de `completed`), `cleanText`, `isCalendarDate`, `daysBetween` y `abandonmentThresholds` (5.7).
* Nueva verificación pendiente en 7.4: `normalize` y las propiedades Unicode de expresiones regulares en Hermes.

