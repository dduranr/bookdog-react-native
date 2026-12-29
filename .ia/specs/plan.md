# Plan de Arquitectura, Esquema de Datos y Diagramas de Flujo

> Versión actualizada. Complementa a `project-specs.md`, que define las reglas de negocio. Las decisiones tomadas y su estado están en la sección 7.

## 1. Stack, Librerías y Convenciones de Código

### 1.1 Prioridad de Librerías (Estándar / Nativas / Oficiales de Expo)

* **Core y navegación:** `expo`, `react-native`, `typescript`, `expo-router` (navegación basada en archivos del ecosistema Expo).
* **Persistencia y seguridad:** `expo-sqlite` (SQLite nativo local), `expo-secure-store` (almacenamiento seguro para API key / token), `@react-native-async-storage/async-storage` (preferencias de tema e idioma), `expo-file-system` (escritura del `.json` de respaldo en la caché), `expo-sharing` (entrega del respaldo mediante la hoja de compartir del sistema), `expo-crypto` (generación de UUID en el dispositivo). Todas deben declararse explícitamente en `package.json` en la fase en que se incorporen.
* **Utilidades del sistema / estándar:** `Intl` y APIs nativas de JavaScript/TypeScript para manejo de cadenas (`normalize("NFD")`), fechas (`YYYY-MM-DD` y conversión ISO/UTC con `UTC-6`) y estado local (`useState`, `useEffect`, `useMemo`, `useCallback`, `Context`).
* **Terceros mínimos estrictos (solo si el ecosistema estándar no cubre el caso):**
  * Gráficas: una librería ligera compatible con React Native/Expo (por ejemplo, `react-native-gifted-charts` o equivalente ligero) para las métricas y gráficas requeridas.
  * Backend remoto (fase de sincronización): `fastapi`, `pydantic`, `psycopg` (o `asyncpg`).
* **Limpieza de dependencias:** retirar de `package.json` las dependencias y scripts de la plantilla de Expo que no se usen (por ejemplo `reset-project`) cuando se confirme que no hacen falta.
* **Pruebas unitarias:** `jest-expo` (preset oficial de Expo sobre Jest, el estándar de pruebas en React Native) y `@types/jest`, instalados con `npx expo install` para respetar la compatibilidad con SDK 58. Se prueban solo piezas puras y sin interfaz: `domain/rules/`, `readingMapper.ts`, los casos de uso (con repositorios falsos) y la resolución de conflictos de sincronización. Por ahora no se prueban pantallas.
* **Instalación:** todo paquete de Expo se instala con `npx expo install <paquete>`, que elige la versión compatible con SDK 58. Las APIs concretas se confirman en la documentación de SDK 58 antes de implementarlas (ver 7.4).

**Cuándo se declara cada dependencia:**

| Fase | Dependencias |
| --- | --- |
| 1 | `@react-native-async-storage/async-storage`, `jest-expo` y `@types/jest` (desarrollo) |
| 6 | Librería de gráficas |
| 7 | `expo-sqlite`, `expo-file-system`, `expo-crypto`, `expo-sharing` |
| 8 | `expo-secure-store` |

> Nota: `expo-build-properties` y `app.config.ts` se incorporarán cuando se configuren compilaciones nativas de desarrollo/producción (no forman parte del código base actual).

### 1.2 Convenciones de Nomenclatura (TypeScript)

* **Variables, parámetros, propiedades y funciones/métodos:** `camelCase` en inglés (`readingId`, `bookTitle`, `authorName`, `normalizeText`, `syncReadings`).
* **Interfaces, tipos, clases y componentes React:** `PascalCase` en inglés (`ReadingRecord`, `ReadingRepository`, `SyncService`, `ReadingsListScreen`).
* **Constantes globales / estáticas:** `UPPER_SNAKE_CASE` en inglés (`MAX_OPEN_DAYS_WARNING`, `ABANDONED_DAYS_THRESHOLD`, `DEFAULT_LOCALE`, `OWNER_ID`).
* **Columnas de base de datos (SQLite local y PostgreSQL en Neon):** `snake_case` en inglés, sin conservar los `id` originales del JSON histórico.
* **Carpetas:** `kebab-case` (`use-cases/`, `data-sources/`).
* **Archivos:** el archivo se llama igual que lo que exporta.
  * `PascalCase` para clases, interfaces, tipos y componentes React: `ReadingRecord.ts`, `ListReadingsUseCase.ts`, `ReadingRepositoryImpl.ts`, `ReadingCard.tsx`, `ThemeContext.tsx`.
  * `camelCase` para funciones y hooks: `normalizeText.ts`, `getEffectiveStatus.ts`, `readingMapper.ts`, `useReadings.ts`, `container.ts` (exporta instancias).
  * Excepciones: los archivos de `src/app/` (`_layout.tsx`, `index.tsx`, `stats.tsx`, `settings.tsx`, `readings/new.tsx`, `readings/[id]/edit.tsx`), porque Expo Router los convierte en rutas, y los archivos de configuración.
  * Pruebas: archivo en la **misma carpeta** que el código que prueba, con sufijo `.test` (`domain/rules/normalizeText.test.ts`, `domain/use-cases/readingUseCases.test.ts`, `data/mappers/readingMapper.test.ts`, `data/repositories/ReadingRepositoryImpl.test.ts`, `data/data-sources/httpClient.test.ts`). Nunca dentro de `src/app/`.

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

* `normalizeText` (función pura de dominio, para títulos y búsqueda): convierte a minúsculas, aplica `normalize("NFD")` para quitar diacríticos y elimina todo lo que no sea letra o número (incluidos espacios y puntuación).
* `authorMatchKey` (función pura de dominio, para autores): ver 5.7. Ignora el orden de las palabras, las iniciales y los sufijos.
* **Las claves no se guardan:** se calculan en memoria sobre las lecturas ya cargadas (5.10), por lo que no hay columnas de búsqueda en ninguna base de datos. La identidad de un autor es su texto exacto en `author`.
* El esquema de SQLite se versiona con `PRAGMA user_version`; cada cambio de esquema es una migración numerada ejecutada al abrir la base.
* La tabla PostgreSQL no tiene `sync_status`.

---

## 3. Estructura de Carpetas y Reglas de Dependencia

### 3.1 Estructura Actual del Repositorio (React Native + Expo + Clean Architecture)

```text
BookDog/
├── assets/
│   ├── images/
│   ├── placeholders/
│   └── expo.icon/
├── docs/
├── src/
│   ├── app/                         # SOLO rutas de Expo Router
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── stats.tsx
│   │   ├── settings.tsx
│   │   └── readings/
│   │       ├── new.tsx
│   │       └── [id]/
│   │           └── edit.tsx
│   ├── di/
│   │   └── container.ts             # único lugar con `new ...Impl()`
│   ├── domain/
│   │   ├── entities/
│   │   │   └── ReadingRecord.ts     # incluye NewReading y ReadingUpdate
│   │   ├── errors/
│   │   │   ├── RepositoryError.ts
│   │   │   └── ReadingValidationError.ts
│   │   ├── repositories/
│   │   │   └── ReadingRepository.ts
│   │   ├── rules/                   # funciones puras + pruebas *.test.ts
│   │   │   ├── abandonmentThresholds.ts
│   │   │   ├── authorMatchKey.ts
│   │   │   ├── authorMatchKey.test.ts
│   │   │   ├── authorWords.ts
│   │   │   ├── cleanText.ts
│   │   │   ├── daysBetween.ts
│   │   │   ├── filterReadings.ts
│   │   │   ├── filterReadings.test.ts
│   │   │   ├── findSimilarAuthors.ts
│   │   │   ├── findSimilarReadings.ts
│   │   │   ├── getAbandonmentAlert.ts
│   │   │   ├── getAbandonmentAlert.test.ts
│   │   │   ├── getEffectiveStatus.ts
│   │   │   ├── isCalendarDate.ts
│   │   │   ├── listAuthors.ts
│   │   │   ├── listAuthors.test.ts
│   │   │   ├── normalizeText.ts
│   │   │   ├── normalizeText.test.ts
│   │   │   ├── searchAuthors.ts
│   │   │   └── validateReading.ts
│   │   └── use-cases/
│   │       ├── CreateReadingUseCase.ts
│   │       ├── DeleteReadingUseCase.ts
│   │       ├── ListReadingsUseCase.ts
│   │       ├── RenameAuthorUseCase.ts
│   │       ├── UpdateReadingUseCase.ts
│   │       └── readingUseCases.test.ts
│   ├── data/
│   │   ├── data-sources/
│   │   │   ├── ApiReadingDataSource.ts
│   │   │   ├── ReadingDataSource.ts
│   │   │   ├── httpClient.ts
│   │   │   └── httpClient.test.ts
│   │   ├── dtos/
│   │   │   └── ReadingDto.ts
│   │   ├── mappers/
│   │   │   ├── readingMapper.ts
│   │   │   └── readingMapper.test.ts
│   │   └── repositories/
│   │       ├── ReadingRepositoryImpl.ts
│   │       └── ReadingRepositoryImpl.test.ts
│   ├── features/
│   │   ├── readings/
│   │   │   ├── components/
│   │   │   │   ├── AuthorPicker.tsx
│   │   │   │   ├── ReadingCard.tsx
│   │   │   │   └── TitleSuggestions.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useAuthors.ts
│   │   │   │   ├── useReadingForm.ts
│   │   │   │   └── useSimilarReadings.ts
│   │   │   └── screens/
│   │   │       ├── ReadingFormScreen.tsx
│   │   │       └── ReadingsListScreen.tsx
│   │   ├── settings/
│   │   │   └── screens/
│   │   │       └── SettingsScreen.tsx
│   │   └── stats/
│   │       └── screens/
│   │           └── StatsScreen.tsx
│   └── shared/
│       ├── components/
│       │   └── ToastBanner.tsx
│       ├── hooks/
│       │   └── useToday.ts
│       ├── i18n/
│       │   └── LocaleContext.tsx
│       ├── theme/
│       │   └── ThemeContext.tsx
│       └── ui/
│           └── toastBus.ts
├── package.json
└── tsconfig.json
```

Los módulos de fases posteriores (`authors.tsx`, `backup.tsx`, `sync.tsx`, `BackupRepository`, `SyncRepository`, `SqliteReadingDataSource`, `ExportReadingsJsonUseCase`, `ComputeReadingMetricsUseCase`, `SyncReadingsUseCase`, `AuthorsScreen`, `BackupScreen`, `SyncScreen`) se incorporarán en sus respectivas fases.

El backend FastAPI vive en un **repositorio separado**, ajeno a este proyecto. La app solo depende de su contrato HTTP (secciones 5.3, 5.6 y 5.9).

### 3.2 Regla de Dependencia: Qué Puede Importar a Quién

| Carpeta | Puede importar | NO puede importar |
| --- | --- | --- |
| `domain/` | solo `domain/` (y TypeScript puro) | `react`, `react-native`, `expo-*`, `data/`, `features/`, `shared/`, `di/` |
| `data/` | `domain/`, librerías de infraestructura y `fetch` | `features/`, `shared/`, `di/`, hooks de contexto (`useTheme`, `useLocale`) |
| `di/` | `domain/`, `data/` y `expo-crypto` (para `generateId`) | `features/`, `shared/`, `app/` |
| `features/` | `domain/` (tipos y reglas puras), `di/` (casos de uso ya construidos), `shared/` | `data/`, librerías de infraestructura, otras `features/` |
| `shared/` | librerías de UI y React, y `@react-native-async-storage/async-storage` | `domain/`, `data/`, `di/`, `features/` |
| `app/` | `features/`, `shared/`, `di/` | `data/`, librerías de infraestructura y acceso directo a repositorios o datasources |

### 3.3 Reglas de Lint (`eslint.config.js`)

El archivo `eslint.config.js` del repositorio hace cumplir estas fronteras con `no-restricted-imports`, usando un bloque por carpeta y uno por cada entrada del arreglo `FEATURES` (`readings`, `stats`, `settings`, `import-export`, `sync`). Al crear una nueva funcionalidad, se agrega su nombre a `FEATURES`.

### 3.4 Contenedor de Composición (`src/di/container.ts`)

En las fases con API (1 a 6):

```ts
const readingRepository = new ReadingRepositoryImpl(new ApiReadingDataSource());
export const listReadingsUseCase = new ListReadingsUseCase(readingRepository);
```

En la fase 7 el cambio a SQLite consiste en sustituir el datasource por `new SqliteReadingDataSource(generateId, now)`; ninguna pantalla ni caso de uso se modifica.

---

## 4. Plan de Implementación por Fases (Granularizado y Secuencial)

1. **Fase 1 — Base del proyecto, documentación, arquitectura y conexión a FastAPI (PostgreSQL):**
   * Estructura Clean Architecture (`app/`, `di/`, `domain/`, `data/`, `features/`, `shared/`), reglas de lint en `eslint.config.js`, `httpClient.ts` con timeout y cancelación, `RepositoryError`, `ReadingDto` + `readingMapper`, `container.ts`, scripts `typecheck`, `lint` y `test`.
   * Tema claro/oscuro con colores de estado en el tema e idioma con `en` por defecto sin textos fijos ni menciones de infraestructura en UI.
   * Conexión a FastAPI mediante `EXPO_PUBLIC_API_BASE_URL` (levantado con `fastapi dev app/main.py --host 0.0.0.0 --port 8000` o `adb reverse tcp:8000 tcp:8000`).
2. **Fase 2 — Módulo de Lectura y Visualización con Filtros:**
   * `ListReadingsUseCase`, regla pura `filterReadings`, `ReadingsListScreen` y `ReadingCard` (estado efectivo y colores del tema).
   * Búsqueda por título/autor y filtros por estado (`all`, `in_progress`, `completed`, `paused`, `abandoned`) ejecutados en memoria sin peticiones por tecla.
3. **Fase 3 — Creación de Nuevos Registros:** Ruta `src/app/readings/new.tsx` con `ReadingFormScreen` (`mode: 'create'`), `useReadingForm`, `AuthorPicker`, `TitleSuggestions` con *debounce*, notificaciones con `toastBus.ts` / `ToastBanner.tsx` e integración `POST` hacia FastAPI.
4. **Fase 4 — Actualización y Edición de Registros:** Ruta dinámica `src/app/readings/[id]/edit.tsx` reutilizando `ReadingFormScreen` y `useReadingForm` (`mode: 'edit'`) mediante `PATCH` hacia FastAPI (`/api/v1/readings/{reading_id}` y `/api/v1/readings/{reading_id}/status`; el backend no expone `PUT`). La gestión de autores (`AuthorsScreen` / `RenameAuthorUseCase`) queda pendiente de pantalla y ruta propia.
5. **Fase 5 — Eliminación de Registros:** Eliminación mediante FastAPI (`DeleteReadingUseCase`) con confirmación previa, ejecutada exclusivamente dentro de la vista completa/detalle de lectura (sin acción de borrado directo en `ReadingsListScreen.tsx`).
6. **Fase 6 — Reglas de Abandono y Métricas:** `AbandonmentAlertBadge` con acciones de la regla 2.4, `ComputeReadingMetricsUseCase` y `StatsScreen` con gráficas.
7. **Fase 7 — Persistencia Local (SQLite) y Exportación:** `expo-sqlite` con migraciones (`PRAGMA user_version`), `SqliteReadingDataSource`, `ExportReadingsJsonUseCase` y `BackupScreen` con `expo-sharing`.
8. **Fase 8 — Sincronización Manual Local-First con FastAPI + PostgreSQL (Neon):** API protegida por HTTPS y `expo-secure-store`, `SyncReadingsUseCase` y `SyncScreen` con *Last-Write-Wins* (empate: gana el servidor).
9. **Fase 9 — Pruebas en Dispositivos Reales (Android 10 y Android 16):** Motorola G8 Power Lite (API 29) y Samsung Galaxy A17 (API 36).

---

## 5. Contratos de Datos por Módulo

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

### 5.2 Contratos de Repositorio (`domain/repositories/`)

* `ReadingRepository`: `getReadings`, `getReadingById`, `createReading`, `updateReading`, `deleteReading`, `renameAuthor`.
* `BackupRepository`: `shareBackup(readings: ReadingRecord[]): Promise<void>`.
* `SyncRepository`: `hasApiKey()`, `saveApiKey(apiKey)`, `sync()`.

### 5.3 DTO de Datos (`ReadingDto`, solo en `data/`)

Mantiene los campos `snake_case` (`id`, `title`, `author`, `format`, `language`, `started_on`, `finished_on`, `reviewed_on`, `reading_status`, `created_at`, `updated_at`, `owner_id`, `is_deleted`, `sync_status?`). La validación y conversión viven exclusivamente en `data/mappers/readingMapper.ts`.

### 5.4 Sincronización (`SyncPayload` / `SyncResponse`)

Contrato HTTP/JSON en `snake_case`: el cliente envía `last_synced_at` y `changes`; el servidor responde `synced_at`, `server_changes` y `resolved_count`. En empate de `updated_at` gana el servidor.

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

---

## 7. Decisiones, Hosting y Verificaciones Pendientes

### 7.1 Decisiones Resueltas

* Estilo visual minimalista (se admiten esquinas redondeadas) e iconografía `Ionicons`.
* Tema e idioma persistidos en `@react-native-async-storage/async-storage` (inglés por defecto).
* Exportación mediante `expo-sharing` ("Compartir respaldo (JSON)"). Sin importación de JSON.
* Backend en repositorio separado; hosting previsto: **Render** (alternativa documentada: **Vercel**).
* Pruebas unitarias con `jest-expo`.

### 7.2 Hosting del Backend (Render)

* Se despliega el servicio web FastAPI usando `fastapi` con HTTPS provisto por la plataforma (`fastapi run app/main.py --host 0.0.0.0 --port $PORT`).
* Las credenciales (API key y cadena de conexión a Neon) viven solo en variables de entorno del servicio.

### 7.3 Verificaciones Técnicas Pendientes

* APIs vigentes de `expo-sharing` y `expo-file-system` en SDK 58.
* Configuración de `app.config.ts` y `expo-build-properties` (`usesCleartextTraffic` solo en `APP_VARIANT=development`) cuando se generen compilaciones nativas.
* Confirmar que `normalize` y las propiedades Unicode `\p{L}`, `\p{M}` funcionan en Hermes tanto en Android 10 como en Android 16.