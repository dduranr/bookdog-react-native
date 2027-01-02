# Plan de Arquitectura, Esquema de Datos y Diagramas de Flujo

> Versión actualizada. Complementa a `project-specs.md`, que define las reglas de negocio. Las decisiones tomadas y su estado están en la sección 7.

## 1. Stack, Librerías y Convenciones de Código

### 1.1 Prioridad de Librerías (Estándar / Nativas / Oficiales de Expo)

* **Core y navegación:** `expo`, `react-native`, `typescript`, `expo-router` (navegación basada en archivos del ecosistema Expo).
* **Persistencia y seguridad:** `expo-sqlite` (SQLite nativo local), `expo-secure-store` (almacenamiento seguro para `API_SECRET_KEY` / Bearer token), `@react-native-async-storage/async-storage` (preferencias de tema e idioma y caché ligera), `expo-file-system` (escritura/lectura del `.json` de respaldo), `expo-document-picker` (selección del `.json` a importar), `expo-sharing` (entrega del respaldo mediante la hoja de compartir del sistema), `expo-crypto` (generación de UUID en el dispositivo). Todas deben declararse explícitamente en `package.json` en la fase en que se incorporen.
* **Utilidades del sistema / estándar:** `Intl` y APIs nativas de JavaScript/TypeScript para manejo de cadenas (`normalize("NFD")`), fechas (`YYYY-MM-DD` y conversión ISO/UTC con `UTC-6`) y estado local (`useState`, `useEffect`, `useMemo`, `useCallback`, `Context`).
* **Terceros mínimos estrictos (solo si el ecosistema estándar no cubre el caso):**
  * Gráficas: barras nativas ligeras (`SimpleBarRow`) implementadas en React Native sin dependencias pesadas.
  * Backend remoto (fases 8 y 9): `fastapi`, `pydantic`, `psycopg` (o `asyncpg`), y cliente SDK del proveedor de IA elegido (por ejemplo `google-genai` o `openai`).
* **Limpieza de dependencias:** retirar de `package.json` las dependencias y scripts de la plantilla de Expo que no se usen (por ejemplo `reset-project`) cuando se confirme que no hacen falta.
* **Pruebas unitarias:** `jest-expo` (preset oficial de Expo sobre Jest, el estándar de pruebas en React Native) y `@types/jest`, instalados con `npx expo install` para respetar la compatibilidad con SDK 58. Se prueban solo piezas puras y sin interfaz: `domain/rules/`, `readingMapper.ts`, los casos de uso (con repositorios falsos), el serializador/importador `.json` y `httpClient.ts`.
* **Instalación:** todo paquete de Expo se instala con `npx expo install <paquete>`, que elige la versión compatible con SDK 58. Las APIs concretas se confirman en la documentación de SDK 58 antes de implementarlas (ver 7.3).

**Cuándo se declara cada dependencia:**

| Fase | Dependencias |
| --- | --- |
| 1 | `@react-native-async-storage/async-storage`, `jest-expo` y `@types/jest` (desarrollo) |
| 6 | Sin librería externa (barras nativas `SimpleBarRow`) |
| 7 | `expo-sqlite`, `expo-file-system`, `expo-document-picker`, `expo-crypto`, `expo-sharing` |
| 8 | `expo-secure-store` (reutilizada para autenticar al propietario ante FastAPI en la llamada de IA) |
| 9 | Reutiliza `expo-secure-store` para la sincronización `local -> cloud` |

> Nota: `expo-build-properties` y `app.config.ts` se incorporarán cuando se configuren compilaciones nativas de desarrollo/producción (no forman parte del código base actual).

### 1.2 Convenciones de Nomenclatura (TypeScript)

* **Variables, parámetros, propiedades y funciones/métodos:** `camelCase` en inglés (`readingId`, `bookTitle`, `authorName`, `normalizeText`, `syncReadings`).
* **Interfaces, tipos, clases y componentes React:** `PascalCase` en inglés (`ReadingRecord`, `ReadingRepository`, `SyncService`, `ReadingsListScreen`).
* **Constantes globales / estáticas:** `UPPER_SNAKE_CASE` en inglés (`MAX_OPEN_DAYS_WARNING`, `ABANDONED_DAYS_THRESHOLD`, `READING_LANGUAGES`, `OWNER_ID`).
* **Columnas de base de datos (SQLite local y PostgreSQL en Neon):** `snake_case` en inglés, conservando `id` (UUID) en exportaciones/importaciones `.json` para idempotencia.
* **Carpetas:** `kebab-case` (`use-cases/`, `data-sources/`, `constants/`).
* **Archivos:** el archivo se llama igual que lo que exporta.
  * `PascalCase` para clases, interfaces, tipos y componentes React: `ReadingRecord.ts`, `ListReadingsUseCase.ts`, `ReadingRepositoryImpl.ts`, `ReadingCard.tsx`, `ThemeContext.tsx`.
  * `camelCase` para funciones, constantes y hooks: `readingLanguages.ts`, `normalizeText.ts`, `getEffectiveStatus.ts`, `readingMapper.ts`, `useReadings.ts`, `container.ts`.
  * Excepciones: los archivos de `src/app/` (`_layout.tsx`, `index.tsx`, `stats.tsx`, `settings.tsx`, `readings/index.tsx`, `readings/new.tsx`, `readings/[id]/edit.tsx`), porque Expo Router los convierte en rutas, y los archivos de configuración.
  * Pruebas: archivo en la **misma carpeta** que el código que prueba, con sufijo `.test` (`domain/rules/normalizeText.test.ts`, `domain/use-cases/readingUseCases.test.ts`, `data/mappers/readingMapper.test.ts`, `data/repositories/ReadingRepositoryImpl.test.ts`, `data/data-sources/httpClient.test.ts`). Nunca dentro de `src/app/`.

### 1.3 Entorno, Gestor de Paquetes y Flags de Build

* **Gestor de paquetes:** `npm` (`npm install`; se mantiene `package-lock.json`; no mezclar con `bun`).
* **Comandos de verificación:** `npm run typecheck` (`tsc --noEmit && tsc -p tsconfig.test.json --noEmit`), `npm run lint` (`expo lint`), `npm test` (`jest`).
* **Variables de entorno públicas (solo UX/enrutamiento, nunca secretos):**
  * `EXPO_PUBLIC_API_BASE_URL`: URL base del backend FastAPI.
  * `EXPO_PUBLIC_ENABLE_CLOUD_SYNC`: `true` solo en builds personales/desarrollo del propietario para mostrar los controles privados (comparativa de IA en `StatsScreen` y sincronización en `SettingsScreen`); `false` (o ausente) en el build público de Google Play Store.
* **Secretos:** el `API_SECRET_KEY` (Bearer token) **nunca** va en variables `EXPO_PUBLIC_*` ni en el código fuente; se guarda en el dispositivo mediante `expo-secure-store`. La `GEMINI_API_KEY` (o clave del proveedor de IA) vive **exclusivamente** en el `.env` del servidor FastAPI.

---

## 2. Esquema de Base de Datos (`snake_case` en inglés)

El JSON histórico ya fue normalizado por el ETL del backend y sus registros (con UUID propio) están en PostgreSQL/Neon. Cada lectura nueva recibe su UUID.

### 2.1 Tabla Principal: `readings`

| Columna | Tipo (SQLite / PostgreSQL) | Restricciones / Reglas | Descripción |
| --- | --- | --- | --- |
| `id` | `TEXT` / `UUID` | `PRIMARY KEY` | UUID. En local-first lo genera el dispositivo (`expo-crypto`); se conserva en exportaciones e importaciones `.json` para idempotencia. |
| `title` | `TEXT` | `NOT NULL` | Título limpio, legible (conserva acentos y mayúsculas). |
| `author` | `TEXT` | `NOT NULL` | Nombre del autor limpio, legible. |
| `format` | `SMALLINT` / `INTEGER` | `NOT NULL CHECK (format IN (1, 2))` | `1` = físico, `2` = digital. |
| `language` | `TEXT` | `NOT NULL CHECK (language IN ('en','zh','hi','es','ar','fr','bn','pt','id','ur','de','ru','ja','it'))` | Catálogo centralizado en `src/domain/constants/readingLanguages.ts` (14 códigos ISO 639-1). El idioma de la UI se mantiene en `en` / `es`. |
| `started_on` | `TEXT` / `DATE` | `NOT NULL` | Fecha calendario pura (`YYYY-MM-DD`), sin desplazamiento de zona horaria. |
| `finished_on` | `TEXT` / `DATE` | `NULL` | Fecha calendario pura (`YYYY-MM-DD`) o `NULL` si la lectura está abierta. |
| `reviewed_on` | `TEXT` / `DATE` | `NULL` | Fecha calendario (`YYYY-MM-DD`) de la última decisión explícita de "mantener en curso". Es la fecha de referencia del abandono si existe. |
| `reading_status` | `TEXT` | `NOT NULL DEFAULT 'in_progress'` | `'in_progress'`, `'completed'`, `'abandoned'`, `'paused'`. Solo guarda lo decidido por el usuario; el estado efectivo se calcula. |
| `created_at` | `TEXT` / `TIMESTAMPTZ` | `NOT NULL` | Marca de tiempo ISO/UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`). |
| `updated_at` | `TEXT` / `TIMESTAMPTZ` | `NOT NULL` | Marca de tiempo ISO/UTC de última actualización. |
| `owner_id` | `TEXT` | `NOT NULL DEFAULT '1'` | Usuario único (`'1'`). Detalle de persistencia, fuera de la entidad de dominio. |
| `sync_status` | `TEXT` | `NOT NULL DEFAULT 'pending'` | `'synced'` o `'pending'` (solo en SQLite local para control de subida unidireccional). |
| `is_deleted` | `INTEGER` / `BOOLEAN` | `NOT NULL DEFAULT 0` / `FALSE` | Borrado lógico (*tombstone*) para propagar eliminaciones. Los repositorios nunca devuelven registros eliminados. |

### 2.2 Tabla de Control de Sincronización: `sync_metadata` (SQLite local)

| Columna | Tipo | Descripción |
| --- | --- | --- |
| `id` | `INTEGER PRIMARY KEY` | Fila única (`1`). |
| `last_synced_at` | `TEXT` | Última marca ISO/UTC de subida exitosa (`local -> cloud`) hacia FastAPI/Neon. |
| `last_sync_summary` | `TEXT` | Resumen del último envío (registros subidos, errores, etc.). |

### 2.3 Claves de Coincidencia y Versionado del Esquema

* `normalizeText` (función pura de dominio, para títulos y búsqueda): convierte a minúsculas, aplica `normalize("NFD")` para quitar diacríticos y elimina todo lo que no sea letra o número.
* `authorMatchKey` (función pura de dominio, para autores): ignora el orden de las palabras, las iniciales y los sufijos.
* Las claves no se guardan: se calculan en memoria sobre las lecturas ya cargadas.
* El esquema de SQLite se versiona con `PRAGMA user_version`; cada cambio de esquema es una migración numerada ejecutada al abrir la base.
* La tabla PostgreSQL no tiene `sync_status`, ni `schemaVersion` ni `exportedAt` (estos dos últimos viven solo en el sobre del archivo `.json` de respaldo).

---

## 3. Estructura de Carpetas y Reglas de Dependencia

### 3.1 Estructura Actual y Prevista del Repositorio

```text
BookDog/
├── src/
│   ├── app/                         # SOLO rutas de Expo Router
│   │   ├── _layout.tsx
│   │   ├── index.tsx                # Pestaña Home
│   │   ├── stats.tsx                # Pestaña Metrics / Stats
│   │   ├── settings.tsx             # Pestaña Settings
│   │   └── readings/
│   │       ├── index.tsx            # Pestaña Readings (lista)
│   │       ├── new.tsx
│   │       └── [id]/
│   │           └── edit.tsx
│   ├── di/
│   │   └── container.ts             # único lugar con `new ...Impl()`
│   ├── domain/
│   │   ├── constants/
│   │   │   └── readingLanguages.ts  # READING_LANGUAGES (14 ISO 639-1), ReadingLanguage y etiquetas
│   │   ├── entities/
│   │   │   └── ReadingRecord.ts     # incluye NewReading y ReadingUpdate
│   │   ├── errors/
│   │   │   ├── RepositoryError.ts
│   │   │   └── ReadingValidationError.ts
│   │   ├── repositories/
│   │   │   ├── ReadingRepository.ts
│   │   │   ├── BackupRepository.ts     # Fase 7 (export/import .json)
│   │   │   ├── AiInsightRepository.ts  # Fase 8 (roast/comparativa IA + caché local)
│   │   │   └── SyncRepository.ts       # Fase 9 (local -> cloud + secure token)
│   │   ├── rules/                      # funciones puras + pruebas *.test.ts
│   │   └── use-cases/
│   │       ├── ComputeReadingMetricsUseCase.ts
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
│   │   ├── home/
│   │   │   └── screens/
│   │   │       └── HomeScreen.tsx
│   │   ├── readings/
│   │   ├── settings/
│   │   │   └── screens/
│   │   │       └── SettingsScreen.tsx
│   │   └── stats/
│   └── shared/
│       ├── components/
│       ├── hooks/
│       ├── i18n/
│       │   └── LocaleContext.tsx    # Idioma de la UI ('en' | 'es')
│       ├── theme/
│       └── ui/
├── package.json
└── tsconfig.json
```

### 3.2 Regla de Dependencia: Qué Puede Importar a Quién

| Carpeta | Puede importar | NO puede importar |
| --- | --- | --- |
| `domain/` | solo `domain/` (y TypeScript puro) | `react`, `react-native`, `expo-*`, `data/`, `features/`, `shared/`, `di/` |
| `data/` | `domain/`, librerías de infraestructura y `fetch` | `features/`, `shared/`, `di/`, hooks de contexto (`useTheme`, `useLocale`) |
| `di/` | `domain/`, `data/` y `expo-crypto` (para `generateId`) | `features/`, `shared/`, `app/` |
| `features/` | `domain/` (tipos, constantes y reglas puras), `di/` (casos de uso ya construidos), `shared/` | `data/`, librerías de infraestructura (`expo-file-system`, `expo-sharing`, `expo-document-picker`, `expo-secure-store`, `expo-sqlite`), otras `features/` |
| `shared/` | librerías de UI y React, y `@react-native-async-storage/async-storage` | `domain/`, `data/`, `di/`, `features/` |
| `app/` | `features/`, `shared/`, `di/` | `data/`, librerías de infraestructura y acceso directo a repositorios o datasources |

### 3.3 Reglas de Lint (`eslint.config.js`)

El archivo `eslint.config.js` hace cumplir estas fronteras con `no-restricted-imports`, usando un bloque por carpeta y uno por cada entrada del arreglo `FEATURES` (`home`, `readings`, `stats`, `settings`, `import-export`, `sync`).

---

## 4. Plan de Implementación por Fases

1. **Fase 1 — Base del proyecto, documentación, arquitectura y conexión a FastAPI:** *(Completada)*
2. **Fase 2 — Módulo de Lectura y Visualización con Filtros:** *(Completada)*
3. **Fase 3 — Creación de Nuevos Registros:** *(Completada)*
4. **Fase 4 — Actualización y Edición de Registros:** *(Completada)*
5. **Fase 5 — Eliminación de Registros:** *(Completada)*
6. **Fase 6 — Reglas de Abandono, Métricas y Estandarización de Idiomas:** *(Completada)*
   * `AbandonmentAlertBadge` (60+ días aviso / 90+ días auto-abandonado), `ComputeReadingMetricsUseCase`, `StatsScreen` con barras nativas `SimpleBarRow`.
   * Catálogo de 14 idiomas ISO 639-1 centralizado en `src/domain/constants/readingLanguages.ts`.
7. **Fase 7 — Persistencia Local (SQLite) y Respaldo JSON (`Export` + `Import` en `Settings`):** *(Completada)*
   * `expo-sqlite` con migraciones (`PRAGMA user_version`) y `SqliteReadingDataSource` como fuente de verdad local.
   * **Exportación `.json`:** `ExportReadingsJsonUseCase` + `expo-file-system` + `expo-sharing` generando el sobre `{ schemaVersion: 1, exportedAt, readings }` conservando `id`.
   * **Importación `.json`:** `ImportReadingsJsonUseCase` + `expo-document-picker` con soporte dual (`camelCase` / `snake_case`), normalización UTC de timestamps de PostgreSQL y compatibilidad Android/SAF (`copyToCacheDirectory: false` + fallback temporal).
   * Navegación actualizada a 4 pestañas (`Home`, `Readings`, `Metrics`, `Settings`).
8. **Fase 8 — Comparativa de Hábitos de Lectura con IA (en `StatsScreen`):** *(Siguiente)*
   * **Acceso exclusivo del propietario:** función protegida detrás de `EXPO_PUBLIC_ENABLE_CLOUD_SYNC=true` (oculta en builds públicos) y autenticada mediante `API_SECRET_KEY` en `expo-secure-store` (`Authorization: Bearer <API_SECRET_KEY>`).
   * **Backend en FastAPI:** nuevo endpoint `POST /api/v1/ai/reading-roast` que resguarda la clave del proveedor de IA (`GEMINI_API_KEY` u otra) en `.env`, nunca en la app móvil.
   * **Países con `tier` (sin APIs externas):** catálogo curado/hardcodeado de países con `{ code, name, tier: 'low' | 'medium' | 'high' }` elegido aleatoriamente (evitando repetir el último país si hay más de uno).
   * **Prompt y tono:** solicita al modelo una estimación orientativa (sin inventar cifras oficiales ni citas falsas) comparando las lecturas del año en curso con el promedio esperado del país/tier, incluyendo el caso de `0` libros leídos, con tono burlón/malicioso y respetando el `locale` activo (`en` / `es`).
   * **Salida estructurada y económica:** usar un modelo económico y rápido con `maxOutputTokens` limitado (aprox. 150–250 tokens) y JSON Schema estricto `{ country, tier, roast, gapEstimate }`.
   * **Presentación y caché en `StatsScreen.tsx`:**
     * Las métricas locales de SQLite **siempre** se renderizan de inmediato (enfoque local-first).
     * La tarjeta de IA se muestra en la parte superior si está habilitada.
     * Si no hay respuesta cacheada y existe el `API_SECRET_KEY` configurado, dispara la petición automáticamente (mostrando spinner). Si falla la red, muestra un error discreto con botón de reintentar sin bloquear las métricas.
     * Si ya existe una respuesta cacheada (`{ generatedAt, readingCount, country, tier, roast, gapEstimate }`), se muestra al instante junto con un botón de **reload** para solicitar una nueva comparativa aleatoria.
9. **Fase 9 — Sincronización Manual Unidireccional (`local -> cloud`) y Seguridad:**
   * **Sin** API key de Google Gemini ni API key/DDL de Neon en `Settings`.
   * Backend FastAPI protegido mediante `Authorization: Bearer <API_SECRET_KEY>` (comparado en servidor con `secrets.compare_digest`).
   * Cliente reutiliza `API_SECRET_KEY` almacenado en `expo-secure-store` (encapsulado en `data/`/`di/`) y lo inyecta en `httpClient.ts` vía cabecera `Authorization: Bearer ...`.
   * Controles de sincronización en `SettingsScreen.tsx` visibles únicamente cuando `EXPO_PUBLIC_ENABLE_CLOUD_SYNC=true` (build personal del propietario).
   * Envío estrictamente unidireccional (`local -> cloud`) mediante `POST /api/v1/readings/sync` con payload `{ items: [...] }`.
10. **Fase 10 — Pruebas en Dispositivos Reales (Android 10 y Android 16) y Publicación en Google Play:**
    * Motorola G8 Power Lite (API 29) y Samsung Galaxy A17 (API 36).
    * Verificación de build público con `EXPO_PUBLIC_ENABLE_CLOUD_SYNC=false`, rotación de `API_SECRET_KEY` de producción y pruebas de import/export `.json`.

---

## 5. Contratos de Datos por Módulo

### 5.1 Entidad de Dominio (`ReadingRecord`)

```ts
export type ReadingFormat = 1 | 2; // 1 = physical, 2 = digital
export type ReadingLanguage =
  | "en" | "zh" | "hi" | "es" | "ar" | "fr" | "bn"
  | "pt" | "id" | "ur" | "de" | "ru" | "ja" | "it";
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
* `BackupRepository`:
  * `exportBackup(readings: ReadingRecord[]): Promise<void>` (genera y comparte el archivo `.json`).
  * `importBackup(): Promise<ImportBackupResult>` (selecciona, valida e importa un `.json`).
* `AiInsightRepository` (Fase 8):
  * `getCachedRoast(): Promise<ReadingRoastInsight | null>`
  * `generateReadingRoast(payload: ReadingRoastRequest): Promise<ReadingRoastInsight>`
* `SyncRepository` (Fase 9):
  * `hasApiSecret(): Promise<boolean>`
  * `saveApiSecret(secret: string): Promise<void>`
  * `pushToCloud(readings: ReadingRecord[]): Promise<SyncPushResult>` (`local -> cloud`).

### 5.3 Formato del Archivo de Respaldo `.json`

El archivo exportado envuelve los registros en un sobre versionado. `schemaVersion` y `exportedAt` **no** son columnas de la tabla `readings`:

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-12-30T17:00:00.000Z",
  "readings": [
    {
      "id": "uuid",
      "title": "...",
      "author": "...",
      "format": 1,
      "language": "en",
      "startedOn": "2026-01-10",
      "finishedOn": null,
      "reviewedOn": null,
      "readingStatus": "in_progress",
      "createdAt": "2026-01-10T12:00:00.000Z",
      "updatedAt": "2026-01-10T12:00:00.000Z"
    }
  ]
}
```

### 5.4 Comparativa de Hábitos con IA (`POST /api/v1/ai/reading-roast`)

* Cabecera obligatoria: `Authorization: Bearer <API_SECRET_KEY>`.
* Payload enviado desde el dispositivo:
  ```json
  {
    "country": "Finlandia",
    "tier": "high",
    "locale": "es",
    "year": 2027,
    "completedCount": 10,
    "inProgressCount": 2,
    "abandonedCount": 1,
    "readings": []
  }
  ```
* Respuesta estructurada (JSON Schema):
  ```json
  {
    "country": "Finlandia",
    "tier": "high",
    "roast": "Buen trabajo, llevas 10 libros en 6 meses...",
    "gapEstimate": "A este ritmo te quedarás corto por unos pocos libros..."
  }
  ```

### 5.5 Sincronización Unidireccional (`POST /api/v1/readings/sync`)

* Cabecera obligatoria: `Authorization: Bearer <API_SECRET_KEY>`.
* Payload enviado desde el dispositivo: `{ "items": [ ...ReadingCreateOrSyncDto ] }`.
* Flujo estrictamente `local -> cloud` (sin sobrescritura `cloud -> local`).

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

* Estilo visual minimalista (esquinas redondeadas) e iconografía `Ionicons`.
* Tema e idioma de la UI (`en` / `es`) persistidos en `@react-native-async-storage/async-storage` (inglés por defecto).
* Catálogo de idiomas de lectura ampliado a 14 códigos ISO 639-1 en `src/domain/constants/readingLanguages.ts`.
* Exportación **e importación** de respaldo `.json` con sobre `{ schemaVersion, exportedAt, readings }`, conservando `id`.
* Comparativa de IA en `StatsScreen` (Fase 8) resuelta en el backend FastAPI con la clave del proveedor de IA en `.env`, sin exponer API keys de IA ni consumir 15 APIs externas de estadísticas.
* Sin API key de Google Gemini ni API key/DDL de Neon en la pantalla de `Settings`.
* Sincronización estrictamente unidireccional (`local -> cloud`) protegida con Bearer token en `expo-secure-store` y oculta en builds públicos mediante `EXPO_PUBLIC_ENABLE_CLOUD_SYNC`.
* Backend FastAPI en repositorio separado; hosting previsto: **Render** (alternativa: **Vercel**).
* Pruebas unitarias con `jest-expo`.

### 7.2 Hosting del Backend (Render)

* Se despliega el servicio web FastAPI con HTTPS provisto por la plataforma (`fastapi run app/main.py --host 0.0.0.0 --port $PORT`).
* `API_SECRET_KEY`, `GEMINI_API_KEY` (o clave del proveedor de IA) y la cadena de conexión a Neon viven solo en variables de entorno del servidor.

### 7.3 Verificaciones Técnicas Pendientes

* APIs vigentes de `expo-sharing`, `expo-file-system`, `expo-document-picker` y `expo-secure-store` en SDK 58.
* Rotar `API_SECRET_KEY` antes de compilar builds de producción.
* Confirmar que `normalize` y las propiedades Unicode `\p{L}`, `\p{M}` funcionan en Hermes tanto en Android 10 como en Android 16.