# BookDog - Aplicación Móvil de Lecturas (React Native + Expo)

**BookDog** es una aplicación móvil personal de registro, gestión y análisis de hábitos de lectura, desarrollada con **React Native**, **Expo SDK**, **Expo Router** y **Clean Architecture**. Su destino es una arquitectura **Local-First**: operar sobre SQLite en el dispositivo y sincronizar de forma manual con un backend en **Python (FastAPI + PostgreSQL)** que funciona con una base local en desarrollo y con **Neon** en producción. **El proyecto está en transición por fases:** hasta la fase 6 la app consume directamente la API FastAPI y a partir de la fase 7 opera sobre SQLite (ver «Estado del Proyecto»).

Es de uso estrictamente personal (sin publicación en tiendas de aplicaciones) y se instala directamente en dos dispositivos Android: un **Motorola G8 Power Lite** (Android 10, entorno de pruebas) y un **Samsung Galaxy A17** (Android 16, dispositivo principal).

> La definición de la app está en [`project-specs.md`](.ia/specs/project-specs.md) (reglas de negocio) y [`plan.md`](.ia/specs/plan.md) (arquitectura, esquema de datos, fases, contratos y diagramas). Si este README difiere de ellos, mandan esos dos archivos.

## Características Principales

* **Registro de lecturas:** crear, consultar, editar y eliminar (borrado lógico), con formato físico/digital, idioma y fechas de inicio y término. Las relecturas son registros independientes.
* **Autores sin duplicados:** el campo autor es un selector de los autores que ya existen, con la opción de crear uno nuevo (con aviso de autores parecidos, por ejemplo "Dick, Philip" y "Philip K. Dick") y una función para renombrar o fusionar autores. La app nunca fusiona autores por su cuenta.
* **Lecturas abiertas y abandonadas:** aviso a los 60 días sin cerrar y clasificación automática como abandonada en las gráficas a los 90 días, con la opción de "mantener en curso" para reiniciar el conteo.
* **Métricas:** libros leídos por mes, año y acumulado; distribución por idioma y formato; más releídos; autor favorito; año más y menos productivo; abandono y tasa de finalización.
* **Local-First y sincronización manual:** operación cotidiana en SQLite. La sincronización es bidireccional (*Last-Write-Wins* por `updated_at`; en caso de empate gana el servidor) y la primera sincronización de una instalación nueva descarga todos los registros de la nube.
* **Respaldo:** exportación a JSON mediante la hoja de compartir del sistema. **No hay importación de JSON**: el histórico ya fue normalizado por el script ETL del backend y está cargado en Neon.
* **Internacionalización y apariencia:** inglés (por defecto) y español, modo claro y oscuro, con preferencias que se conservan entre sesiones. Portadas *placeholder* aleatorias (sin subir portadas propias).
* **Enrutamiento por archivos:** Expo Router en `src/app/`.
* **Clean Architecture con fronteras verificadas:** las dependencias entre capas se hacen cumplir con reglas de ESLint.
* **Backend FastAPI y ETL (repositorio separado):** API REST de lecturas y sincronización, y un script ETL idempotente que pobló la base desde el JSON histórico (`readings-history.json`). El backend vive en un proyecto Python independiente; en este repositorio solo se conserva su documentación (`README-backend.md`).

## Estado del Proyecto

El desarrollo avanza por fases (detalle en [`plan.md`](.ia/specs/plan.md), sección 4):

1. Base del proyecto, documentación, arquitectura y conexión a FastAPI.
2. Lectura y visualización con filtros.
3. Creación de registros (selector de autores y sugerencias de título).
4. Edición de registros y pantalla de autores (renombrar o fusionar).
5. Eliminación de registros.
6. Reglas de abandono y métricas.
7. Persistencia local (SQLite) y exportación.
8. Sincronización manual con FastAPI + Neon.
9. Pruebas en dispositivos reales (Android 10 y Android 16).

Durante las **fases 1 a 6** la app consume directamente la API FastAPI; a partir de la **fase 7** opera sobre SQLite local y sincroniza contra PostgreSQL.

---

## 1. Uso de Arquitectura Limpia (Clean Architecture)

La **Arquitectura Limpia** (*Clean Architecture*) es un patrón de diseño que separa las responsabilidades del sistema en capas modulares e independientes. Su objetivo principal es aislar la lógica de negocio pura de los frameworks, la interfaz de usuario y los orígenes de datos externos (como SQLite o APIs HTTP). La regla central: **las dependencias apuntan siempre hacia el dominio**.

En **BookDog**, el código dentro de `src/` se organiza así (estructura objetivo; el proyecto se migra a ella durante la fase 1):

```text
src/
├── app/                  # Capa de Enrutamiento (Expo Router): solo rutas
├── di/                   # Punto de composición (container.ts)
├── domain/               # Capa de Dominio (Núcleo de Negocio)
│   ├── entities/         # Entidades puras de negocio
│   ├── errors/           # Errores tipados (RepositoryError)
│   ├── repositories/     # Interfaces (contratos) de repositorios
│   ├── rules/            # Funciones puras de negocio
│   └── use-cases/        # Casos de uso / lógica de negocio de la app
├── data/                 # Capa de Datos (Persistencia y Origen de Datos)
│   ├── data-sources/     # Orígenes de datos (API HTTP FastAPI, SQLite, archivos)
│   ├── dtos/             # Formas snake_case de API, SQLite y respaldo
│   ├── mappers/          # Validación y conversión DTO <-> entidad
│   └── repositories/     # Implementaciones concretas de los repositorios
├── features/             # Interfaz por funcionalidad
│   ├── readings/         # Lista, formulario, autores
│   ├── stats/            # Métricas
│   ├── settings/         # Idioma, tema y enlaces a respaldo y sincronización
│   ├── import-export/    # Exportación del respaldo
│   └── sync/             # Sincronización manual
└── shared/               # Transversal, sin conocimiento de negocio
    ├── theme/            # Tema claro / oscuro
    ├── i18n/             # Inglés / Español
    └── hooks/            # Hooks transversales (por ejemplo, useToday)
```

Fuera de `src/` están `assets/` (recursos estáticos y portadas *placeholder*, referenciados por `app.json` y Metro) y `docs/` (contratos de datos y diagramas Mermaid).

### Detalle de Carpetas y Subcarpetas

1. **`src/app/` (Capa de Enrutamiento)**
   * Archivos de ruta de **Expo Router** (`_layout.tsx`, `index.tsx`, `stats.tsx`, `settings.tsx` y las rutas secundarias). Cada archivo de esta carpeta es una ruta, por lo que no contiene archivos auxiliares.
   * Renderiza pantallas de `features/`; no accede a datos.

2. **`src/di/` (Composición de dependencias)**
   * `container.ts` es el único lugar donde se instancian implementaciones concretas. Exporta casos de uso ya construidos, nunca repositorios ni datasources.

3. **`src/domain/` (Capa de Dominio - Núcleo)**
   * Independiente de React Native, Expo o bases de datos.
   * **`entities/`**: tipos de negocio (`ReadingRecord`, `NewReading`, `ReadingUpdate`), solo con campos de negocio.
   * **`errors/`**: `RepositoryError` tipado (red, tiempo agotado, cancelado, no encontrado, no autorizado, servidor, datos inválidos y almacenamiento).
   * **`repositories/`**: contratos en TypeScript (`ReadingRepository`, `BackupRepository`, `SyncRepository`).
   * **`rules/`**: funciones puras (normalización de texto, claves y sugerencias de autores, filtros, estado efectivo de abandono).
   * **`use-cases/`**: acciones de negocio (`ListReadingsUseCase`, `CreateReadingUseCase`, `RenameAuthorUseCase`, `ComputeReadingMetricsUseCase`, `SyncReadingsUseCase`, entre otros).

4. **`src/data/` (Capa de Datos)**
   * Implementa los contratos del dominio y gestiona la persistencia y la comunicación externa.
   * **`data-sources/`**: `ApiReadingDataSource` (HTTP hacia FastAPI), `httpClient` (tiempo límite y cancelación) y, más adelante, SQLite, archivo de respaldo y sincronización remota.
   * **`dtos/`** y **`mappers/`**: aquí, y solo aquí, existe el `snake_case`; los mappers validan lo que llega de fuera y lo convierten en entidades.
   * **`repositories/`**: implementaciones concretas (`ReadingRepositoryImpl`).

5. **`src/features/` (Interfaz)**
   * Cada funcionalidad tiene `components/`, `hooks/` y `screens/` según haga falta. Accede a los datos solo mediante los casos de uso de `@/di`. **Las funcionalidades no se importan entre sí.**

6. **`src/shared/` (Transversal)**
   * Tema claro/oscuro, internacionalización y hooks sin conocimiento de negocio.

### Reglas de dependencia y convenciones

* `domain/` es puro; `data/` no conoce la interfaz; `features/` y `app/` no importan `data/` ni librerías de infraestructura (`expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-document-picker` —vedada aunque hoy no se use—, `expo-sharing`, `expo-crypto`, AsyncStorage). `di/` puede usar `expo-crypto` para generar identificadores. Estas reglas las hace cumplir `eslint.config.js` (al crear una funcionalidad nueva se agrega al arreglo `FEATURES`).
* **Nombres:** carpetas en `kebab-case`; cada archivo se llama igual que lo que exporta (`PascalCase` para clases, tipos y componentes; `camelCase` para funciones y hooks); pruebas junto al código con sufijo `.test`. Las rutas de `src/app/` siguen las convenciones de Expo Router.
* Entre carpetas de primer nivel se importa con el alias `@/`.

---

## 2. Cómo Inicializar el Proyecto en Local

### Prerrequisitos
* **Node.js** y **npm** (el proyecto usa `package-lock.json`).
* **Expo Go** en un dispositivo Android o un emulador.
* **Backend Python + FastAPI** levantado, mientras la app consuma la API (fases 1 a 6) o para probar la sincronización (fase 8).

### Pasos de Arranque

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar la URL de la API:** crear `.env.development` en la raíz del proyecto con, por ejemplo:
   ```text
   EXPO_PUBLIC_API_BASE_URL=http://192.168.1.71:8000/api/v1
   ```
   *Nota:* La IP `192.168.1.71` es **sólo de referencia** para el entorno de desarrollo original; cada desarrollador debe reemplazarla por la **IP LAN** de su propia computadora en la red local. La URL no se escribe en el código. Si el archivo contiene datos privados, no se versiona.

3. **Iniciar el backend FastAPI** (proyecto separado; ver [README-backend.md](README-backend.md)):
   * Configura el entorno en el proyecto backend Python (ej. `/Users/duran/Projects/www/python/BookDog-backend/`).
   * Levanta el servidor con uvicorn:
     ```bash
     uvicorn app.main:app --reload --port 8000
     ```
     *(Ejemplo orientativo: el módulo y las opciones exactas dependen del proyecto backend y están en su README.)*

4. **Iniciar la aplicación móvil con Expo:**
   ```bash
   npx expo start
   ```
   * Escanea el código QR con **Expo Go** o ejecuta en un emulador Android.

### En un teléfono físico

`127.0.0.1` apunta al propio teléfono, no a tu computadora. Para permitir el acceso a la API desde dispositivos externos en la red local:
1. **Exponer FastAPI a toda la red:** Levanta el servidor con `fastapi dev app/main.py --host 0.0.0.0 --port 8000` (o `uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`).
2. **Configurar la IP LAN en React Native:** Configura `EXPO_PUBLIC_API_BASE_URL` en `.env.development` usando la IP LAN de tu computadora (por ejemplo, `http://192.168.1.71:8000/api/v1`). 
   *Recuerda que `192.168.1.71` es **sólo de referencia**; debes usar la IP LAN correspondiente a tu entorno actual.*
3. **Alternativa USB:** Conectar por USB y ejecutar `adb reverse tcp:8000 tcp:8000` manteniendo `127.0.0.1`.

HTTP sin cifrar solo se permite en compilaciones de desarrollo (Expo Go no requiere configuración adicional); las compilaciones de producción exigen HTTPS.

### Verificación de código

```bash
npm run typecheck   # tipado estricto (tsc --noEmit)
npm run lint        # ESLint, incluidas las fronteras entre capas
npm test            # pruebas unitarias (jest-expo)
npx expo-doctor     # integridad de dependencias y configuración
```

---

## Documentación y Guías Adicionales

* [Especificación del proyecto (.ia/specs/project-specs.md)](.ia/specs/project-specs.md): reglas de negocio y requisitos.
* [Plan de Implementación y Arquitectura (.ia/specs/plan.md)](.ia/specs/plan.md): esquema de datos, fases, contratos y diagramas.
* [Backend y Endpoints (README-backend.md)](README-backend.md): copia de referencia de la documentación del backend original, ubicado en `/Users/duran/Projects/www/python/BookDog-backend/README.md`.
* `docs/`: contratos de datos y diagramas Mermaid de la aplicación.
