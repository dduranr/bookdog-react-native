# Plan de Arquitectura, Esquema de Datos y Diagramas de Flujo

## 1. Stack, Librerías y Convenciones de Código

### 1.1 Prioridad de Librerías (Estándar / Nativas / Oficiales de Expo)

* **Core y navegación:** `expo`, `react-native`, `typescript`, `expo-router` (navegación basada en archivos del ecosistema Expo).
* **Persistencia y seguridad:** `expo-sqlite` (SQLite nativo local), `expo-secure-store` (almacenamiento seguro para API key / token), `expo-document-picker` y `expo-file-system` (selección/lectura/escritura de `.json` vía *Storage Access Framework* en Android 10 y Android 16).
* **Utilidades del sistema / estándar:** `Intl` y APIs nativas de JavaScript/TypeScript para manejo de cadenas (`normalize("NFD")`), fechas (`YYYY-MM-DD` y conversión ISO/UTC con `UTC-6`) y estado local (`useState`, `useEffect`, `useMemo`, `useCallback`, `Context`).
* **Terceros mínimos estrictos (solo si el ecosistema estándar no cubre el caso):**
* Gráficas: una librería ligera compatible con React Native/Expo (por ejemplo, `react-native-gifted-charts` o equivalente ligero) para las métricas y gráficas requeridas.
* Backend remoto (fase de sincronización): `fastapi`, `uvicorn`, `pydantic`, `psycopg` (o `asyncpg`).



### 1.2 Convenciones de Nomenclatura (TypeScript)

* **Variables, parámetros, propiedades y funciones/métodos:** `camelCase` en inglés (`readingId`, `bookTitle`, `authorName`, `normalizeText`, `syncReadings`).
* **Interfaces, tipos, clases y componentes React:** `PascalCase` en inglés (`ReadingRecord`, `ReadingRepository`, `SyncService`, `ReadingsDashboardScreen`).
* **Constantes globales / estáticas:** `UPPER_SNAKE_CASE` en inglés (`MAX_OPEN_DAYS_WARNING`, `ABANDONED_DAYS_THRESHOLD`, `DEFAULT_LOCALE`, `PLACEHOLDER_COVERS_COUNT`).
* **Columnas de base de datos (SQLite local y PostgreSQL en Neon):** `snake_case` en inglés, sin conservar los `id` originales del JSON histórico.

---

## 2. Esquema de Base de Datos (`snake_case` en inglés)

Los `id` del JSON histórico (`"1"`, `"2"`, etc.) se descartan al importar; cada lectura recibe su propio identificador primario en la base de datos.

### 2.1 Tabla Principal: `readings`

| Columna | Tipo (SQLite / PostgreSQL) | Restricciones / Reglas | Descripción |
| --- | --- | --- | --- |
| `id` | `TEXT` / `UUID` (o `INTEGER PRIMARY KEY` / `SERIAL`) | `PRIMARY KEY` | Identificador propio del registro en BD (no preserva el `id` del JSON). |
| `title` | `TEXT` | `NOT NULL` | Título normalizado del libro. |
| `author` | `TEXT` | `NOT NULL` | Nombre normalizado del autor. |
| `format` | `SMALLINT` / `INTEGER` | `NOT NULL CHECK (format IN (1, 2))` | `1` = físico, `2` = digital. |
| `language` | `TEXT` | `NOT NULL CHECK (language IN ('en', 'es'))` | `'en'` = inglés, `'es'` = español. |
| `started_on` | `TEXT` / `DATE` | `NOT NULL` | Fecha calendario pura (`YYYY-MM-DD`), sin desplazamiento de zona horaria. |
| `finished_on` | `TEXT` / `DATE` | `NULL` | Fecha calendario pura (`YYYY-MM-DD`) o `NULL` si está abierta (`"0000-00-00"` o vacío en JSON). |
| `reading_status` | `TEXT` | `NOT NULL DEFAULT 'in_progress'` | `'in_progress'`, `'completed'`, `'abandoned'`, `'paused'`. |
| `created_at` | `TEXT` / `TIMESTAMPTZ` | `NOT NULL` | Marca de tiempo ISO/UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`), normalizada desde `UTC-6` cuando aplique. |
| `updated_at` | `TEXT` / `TIMESTAMPTZ` | `NOT NULL` | Marca de tiempo ISO/UTC usada para *Last-Write-Wins* al sincronizar. |
| `owner_id` | `TEXT` | `NOT NULL DEFAULT '1'` | Identificador de usuario único (`'1'`). |
| `sync_status` | `TEXT` | `NOT NULL DEFAULT 'pending'` | `'synced'` o `'pending'` (solo en SQLite local para control de sincronización manual). |
| `is_deleted` | `INTEGER` / `BOOLEAN` | `NOT NULL DEFAULT 0` / `FALSE` | Borrado lógico (`soft delete`) para propagar eliminaciones en sincronización. |

### 2.2 Tabla de Control de Sincronización: `sync_metadata` (SQLite local)

| Columna | Tipo | Descripción |
| --- | --- | --- |
| `id` | `INTEGER PRIMARY KEY` | Fila única (`1`). |
| `last_synced_at` | `TEXT` | Última marca ISO/UTC de sincronización exitosa con FastAPI/Neon. |
| `last_sync_summary` | `TEXT` | Resumen del último resultado (creados, actualizados, conflictos resueltos). |

---

## 3. Estructura de Carpetas Estándar (React Native + Expo + Clean Architecture)

```text
reading-tracker/
├── docs/
│   ├── architecture.md
│   ├── data-contracts.md
│   └── flows.mermaid.md
├── assets/
│   └── placeholders/
│       ├── cover-1.png
│       ├── cover-2.png
│       ├── cover-3.png
│       ├── cover-4.png
│       └── cover-5.png
├── src/
│   ├── domain/
│   │   ├── entities/
│   │   │   └── readingRecord.ts
│   │   ├── repositories/
│   │   │   └── readingRepository.ts
│   │   └── useCases/
│   │       ├── createReadingUseCase.ts
│   │       ├── updateReadingUseCase.ts
│   │       ├── deleteReadingUseCase.ts
│   │       ├── listReadingsUseCase.ts
│   │       ├── findSimilarReadingsUseCase.ts
│   │       ├── importReadingsJsonUseCase.ts
│   │       ├── exportReadingsJsonUseCase.ts
│   │       ├── computeReadingMetricsUseCase.ts
│   │       └── syncReadingsUseCase.ts
│   ├── data/
│   │   ├── datasources/
│   │   │   ├── sqliteDatabase.ts
│   │   │   ├── localReadingDataSource.ts
│   │   │   ├── remoteSyncDataSource.ts
│   │   │   └── jsonFileDataSource.ts
│   │   ├── mappers/
│   │   │   └── readingMapper.ts
│   │   └── repositories/
│   │       └── readingRepositoryImpl.ts
│   ├── presentation/
│   │   ├── screens/
│   │   │   ├── ReadingsListScreen.tsx
│   │   │   ├── ReadingFormScreen.tsx
│   │   │   ├── DashboardScreen.tsx
│   │   │   └── BackupAndSyncScreen.tsx
│   │   ├── components/
│   │   │   ├── ReadingCard.tsx
│   │   │   ├── AuthorTitleSuggestions.tsx
│   │   │   ├── AbandonmentAlertBadge.tsx
│   │   │   └── PlaceholderCover.tsx
│   │   ├── i18n/
│   │   │   ├── translations.ts
│   │   │   └── LocaleContext.tsx
│   │   └── theme/
│   │       ├── themes.ts
│   │       └── ThemeContext.tsx
│   └── app/
│       ├── _layout.tsx
│       ├── index.tsx
│       ├── form.tsx
│       ├── stats.tsx
│       └── sync.tsx
├── backend/
│   └── fastapi_sync/
│       ├── main.py
│       ├── schemas.py
│       └── db.py
├── package.json
└── tsconfig.json

```

---

## 4. Plan de Implementación por Fases (Granularizado y Secuencial)

1. **Fase 1 — Configuración Inicial, Documentación y Conexión Base a FastAPI (PostgreSQL):** Inicializar Expo + TypeScript, verificar `README.md` y steering docs, y conectar temporalmente la app React Native directamente a la API FastAPI en `http://127.0.0.1:8000` (validando `/health` y endpoints CRUD).
2. **Fase 2 — Módulo de Lectura y Visualización con Filtros (Paso 1 del CRUD):** Implementar el caso de uso y repositorio para listar registros desde la API, construir la pantalla `ReadingsListScreen` y el componente `ReadingCard`, e incorporar filtros de estado (`in_progress`, `completed`, etc.), búsqueda por título/autor y ordenamiento.
3. **Fase 3 — Creación de Nuevos Registros (Paso 2 del CRUD):** Implementar el formulario de creación (`ReadingFormScreen`), autocompletado/sugerencias de autores y títulos con *debounce*, e integrar la petición POST hacia la API FastAPI.
4. **Fase 4 — Actualización y Edición de Registros (Paso 3 del CRUD):** Habilitar la edición de registros existentes (título, autor, formato, idioma, fechas, estado) mediante peticiones PUT/PATCH hacia la API FastAPI con actualización optimista/reactiva en UI.
5. **Fase 5 — Eliminación de Registros (Paso 4 del CRUD):** Implementar la eliminación de registros mediante la API FastAPI con confirmaciones visuales (*Alert*) previas.
6. **Fase 6 — Persistencia Local (SQLite) y Sincronización Local-First (PostgreSQL):** Configurar `expo-sqlite` en la app para operar en modo *Local-First* offline y construir el mecanismo de sincronización manual con resolución *Last-Write-Wins* por `updated_at` contra FastAPI/Neon.
7. **Fase 7 — Pruebas en Dispositivos Reales (Android 10 y Android 16):** Validar flujos completos en Motorola G8 Power Lite (Android 10 / API 29) y Samsung Galaxy 17 (Android 16 / API 36).

## 4. Plan de Implementación por Fases

1. **Fase 1 — Base del proyecto, documentación y SQLite local:** Inicializar Expo + TypeScript, crear `docs/` con contratos y diagramas Mermaid, configurar `expo-sqlite` con el esquema `snake_case`, tema claro/oscuro, idioma (`en` por defecto / `es`) y 5 portadas *placeholder* aleatorias por render.
2. **Fase 2 — Importación histórica JSON, normalización y CRUD:** Implementar el importador del JSON histórico (descartando `id` antiguos, normalizando `title`/`author`, manteniendo `started_on`/`finished_on` como `YYYY-MM-DD` sin corrimiento de zona horaria y convirtiendo `created_at`/`updated_at` desde `UTC-6` a ISO/UTC), el CRUD completo y la búsqueda con *debounce* para evitar duplicados al escribir autor y título.
3. **Fase 3 — Reglas de abandono, métricas y exportación JSON:** Implementar avisos a los `> 60` días desde `started_on`, clasificación automática en gráficas a los `> 90` días desde `started_on` (salvo estado explícito), cálculo de métricas (mensual, anual, acumulado, idioma, formato físico/digital, más releídos, autor favorito, año más/menos productivo, abandono y finalización) y exportación `.json` vía selector nativo.
4. **Fase 4 — Sincronización manual con FastAPI + PostgreSQL (Neon):** Construir el API en FastAPI protegido por HTTPS y clave/token guardado en `expo-secure-store`, y el botón de sincronización manual con resolución *Last-Write-Wins* por `updated_at`.
5. **Fase 5 — Pruebas en Android 10 y Android 16:** Instalar y probar flujos de archivos (`.json`), rendimiento y render en Motorola G8 Power Lite (Android 10 / API 29) y Samsung Galaxy 17 (Android 16 / API 36).

---

## 5. Contratos de Datos por Módulo

### 5.1 Entidad de Dominio (`ReadingRecord`)

```ts
export type ReadingFormat = 1 | 2; // 1 = physical, 2 = digital
export type ReadingLanguage = "en" | "es";
export type ReadingStatus = "in_progress" | "completed" | "abandoned" | "paused";

export interface ReadingRecord {
  id: string;
  title: string;
  author: string;
  format: ReadingFormat;
  language: ReadingLanguage;
  startedOn: string; // YYYY-MM-DD (calendar date, no timezone shift)
  finishedOn: string | null; // YYYY-MM-DD or null
  readingStatus: ReadingStatus;
  createdAt: string; // ISO-8601 UTC timestamp
  updatedAt: string; // ISO-8601 UTC timestamp
  ownerId: "1";
  syncStatus: "synced" | "pending";
  isDeleted: boolean;
}

```

### 5.2 Registro Crudo del JSON Histórico (`LegacyReadingJson`)

```ts
export interface LegacyReadingJson {
  id?: string; // Ignored during import
  nombre: string;
  autor: string;
  formato: "1" | "2" | 1 | 2;
  idioma: "es" | "en";
  comenzado: string; // YYYY-MM-DD
  terminado: string; // YYYY-MM-DD or "0000-00-00"
  creado: string; // Date or datetime in UTC-6
  modificado: string; // Date or datetime in UTC-6
  owner: string; // "1"
}

```

### 5.3 Contrato de Sincronización (`SyncPayload` / `SyncResponse`)

```ts
export interface SyncPayload {
  lastSyncedAt: string | null;
  changes: Array<{
    id: string;
    title: string;
    author: string;
    format: ReadingFormat;
    language: ReadingLanguage;
    started_on: string;
    finished_on: string | null;
    reading_status: ReadingStatus;
    created_at: string;
    updated_at: string;
    owner_id: string;
    is_deleted: boolean;
  }>;
}

export interface SyncResponse {
  syncedAt: string;
  serverChanges: SyncPayload["changes"];
  resolvedCount: number;
}

```

---

## 6. Diagramas de Flujo (Mermaid Chart)

### 6.1 Flujo de Importación JSON Histórico y Normalización Local

```mermaid
flowchart TD
    A[Usuario pulsa Importar JSON] --> B[Estado: loading - Abrir Document Picker]
    B --> C{Archivo .json seleccionado?}
    C -- No --> D[Estado: idle - Cancelado]
    C -- Sí --> E[Leer archivo y parsear JSON]
    E --> F{JSON válido y array no vacío?}
    F -- No --> G[Estado: error - Mostrar mensaje de formato inválido]
    F -- Sí --> H[Por cada ítem: descartar id legacy, normalizar title y author]
    H --> I[Mantener started_on y finished_on como YYYY-MM-DD; '0000-00-00' -> null]
    I --> J[Convertir creado y modificado desde UTC-6 a ISO-8601 UTC]
    J --> K[Evaluar reading_status si finished_on es null y días desde started_on > 90]
    K --> L[Insertar en SQLite local con sync_status = 'pending']
    L --> M{Escritura OK?}
    M -- No --> G
    M -- Sí --> N[Estado: success - Refrescar lista y métricas]

```

### 6.2 Flujo CRUD, Sugerencias con Debounce y Reglas de Abandono

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Loading: Cargar lecturas desde SQLite
    Loading --> Empty: 0 registros activos
    Loading --> Ready: >= 1 registro activo
    Ready --> Debouncing: Escribir autor o título (debounce ~250ms)
    Debouncing --> ShowingSuggestions: Consultar SQLite normalizado por autor
    ShowingSuggestions --> Ready: Seleccionar "Usar este título" o seguir editando
    Ready --> Saving: Crear / Editar / Eliminar en SQLite (sync_status = 'pending')
    Saving --> Ready: Éxito -> recalcular alertas (>60d) y gráficas (>90d)
    Saving --> Error: Fallo en SQLite -> mostrar aviso
    Error --> Ready: Reintentar o cerrar aviso

```

### 6.3 Flujo de Sincronización Manual (Local-First -> FastAPI -> Neon)

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuario
    participant UI as SyncScreen (RN/Expo)
    participant Local as SQLite Local
    participant Secure as expo-secure-store
    participant API as FastAPI (HTTPS)
    participant PG as PostgreSQL (Neon)

    User->>UI: Pulsa botón "Sincronizar ahora"
    UI->>UI: Estado = loading
    UI->>Secure: Leer API Key / Bearer Token
    alt Token ausente
        UI-->>User: Estado = error (configurar clave API)
    else Token disponible
        UI->>Local: Consultar registros con sync_status = 'pending'
        UI->>API: POST /sync (Header Auth + lastSyncedAt + changes)
        alt Sin red o error HTTP
            API-->>UI: Error de red / servidor
            UI-->>User: Estado = error (datos seguros en SQLite)
        else Respuesta 200 OK
            API->>PG: Aplicar Last-Write-Wins comparando updated_at (ISO/UTC)
            PG-->>API: Devolver serverChanges vigentes y syncedAt
            API-->>UI: { syncedAt, serverChanges, resolvedCount }
            UI->>Local: Aplicar serverChanges por updated_at (LWW) y marcar sync_status = 'synced'
            UI-->>User: Estado = success (resumen de sincronización)
        end
    end

```