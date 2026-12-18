# BookDog - Aplicación Móvil de Lecturas (React Native + Expo)

**BookDog** es una aplicación móvil personal de gestión y análisis de hábitos de lectura desarrollada con **React Native**, **Expo SDK**, **Expo Router** y **Clean Architecture**. Sigue una arquitectura **Local-First** con persistencia local en SQLite y sincronización remota con un backend en **Python (FastAPI + PostgreSQL)** que soporta entornos locales y en la nube (ej. **Neon.com**).

## Características Principales

* **Enrutamiento por Archivos:** Expo Router en `src/app/`.
* **Clean Architecture:** Separación estricta en capas (`src/domain/`, `src/data/`, `src/presentation/`, `src/app/`).
* **Backend FastAPI y ETL:** Incluye un backend completo en FastAPI para operar con PostgreSQL (local o en la nube) y un script ETL idempotente para poblar la base de datos desde el archivo JSON histórico (`readings-history.json`).
* **Sincronización Local-First:** Operación por defecto en SQLite local en el dispositivo con opción de sincronización manual hacia PostgreSQL en la nube.
* **Internacionalización, Temas y Configuración:** Soporte completo para inglés/español, tema claro/oscuro, exportación de respaldos y métricas de lectura.

---

## 1. Uso de Arquitectura Limpia (Clean Architecture)

La **Arquitectura Limpia** (*Clean Architecture*) es un patrón de diseño que separa las responsabilidades del sistema en capas modulares e independientes. Su objetivo principal es aislar la lógica de negocio pura de los frameworks, la interfaz de usuario y los orígenes de datos externos (como SQLite o APIs HTTP).

En **BookDog**, estructuramos el código dentro de `src/` respetando las siguientes fronteras:

```text
src/
├── app/                  # Capa de Enrutamiento (Expo Router)
├── domain/               # Capa de Dominio (Núcleo de Negocio)
│   ├── entities/         # Entidades puras de negocio
│   ├── repositories/     # Interfaces (contratos) de repositorios
│   └── useCases/         # Casos de uso / lógica de negocio de la app
├── data/                 # Capa de Datos (Persistencia y Origen de Datos)
│   ├── datasources/      # Orígenes de datos concretos (SQLite, API HTTP FastAPI)
│   └── repositories/     # Implementaciones concretas de los repositorios
└── presentation/         # Capa de Presentación (Interfaz de Usuario)
    ├── components/       # Componentes visuales reutilizables
    ├── screens/          # Pantallas visuales principales
    ├── theme/            # Contexto y estilos de temas (Claro / Oscuro)
    └── i18n/             # Contexto de internacionalización (Inglés / Español)
```

### Detalle de Carpetas y Subcarpetas

1. **`src/app/` (Capa de Enrutamiento / UI Routing)**
   * **Qué encontrarás:** Archivos de rutas basados en ficheros que gestionan la navegación de la aplicación mediante **Expo Router** (`_layout.tsx`, `index.tsx`, `stats.tsx`, `settings.tsx`).
   * **Propósito:** Actuar como punto de entrada de las pantallas y conectar las rutas con la capa de presentación.

2. **`src/domain/` (Capa de Dominio - Núcleo)**
   * Independiente de React Native, Expo o bases de datos. Contiene las reglas de negocio puras.
   * **`src/domain/entities/`**: Clases o tipos de datos que representan conceptos de negocio (ej. `ReadingRecord` con propiedades del libro/lectura).
   * **`src/domain/repositories/`**: Interfaces (contratos en TypeScript) que especifican las operaciones de datos (ej. `ReadingRepository`), abstrayendo el origen de los mismos.
   * **`src/domain/useCases/`**: Clases o funciones que ejecutan acciones concretas de negocio (ej. `ListReadingsUseCase`), orquestando la lógica y llamando a los repositorios.

3. **`src/data/` (Capa de Datos)**
   * Implementa los contratos definidos en el dominio y gestiona la persistencia y comunicación externa.
   * **`src/data/datasources/`**: Orígenes de datos de bajo nivel (`ApiReadingDataSource` para llamadas HTTP al backend FastAPI, y futuros datasources SQLite). Lee y escribe almacenamiento bruto o red.
   * **`src/data/repositories/`**: Implementaciones concretas de los repositorios del dominio (ej. `ReadingRepositoryImpl`), mapeando datos crudos en entidades de dominio.

4. **`src/presentation/` (Capa de Presentación)**
   * Gestiona la interfaz de usuario y los estados visuales.
   * **`src/presentation/screens/`**: Vistas principales (`ReadingsListScreen`, `StatsScreen`, `SettingsScreen`) invocadas por `src/app/`.
   * **`src/presentation/components/`**: Componentes visuales reutilizables (ej. `ReadingCard`).
   * **`src/presentation/theme/`**: Gestión de temas claro/oscuro (`ThemeContext`).
   * **`src/presentation/i18n/`**: Soporte multiidioma español/inglés (`LocaleContext`).

---

## 2. Cómo Inicializar el Proyecto en Local

Para ejecutar la aplicación móvil **BookDog** en tu entorno local, sigue estos pasos:

### Prerrequisitos
* Node.js y **Bun** (o npm).
* Expo CLI / Expo Go en tu dispositivo o emulador.
* **Backend Python + FastAPI:** Para sincronización remota y datos persistentes en PostgreSQL, es necesario tener levantado el backend antes de realizar peticiones de red.

### Pasos de Arranque:

1. **Instalar dependencias:**
   ```bash
   bun install
   ```
   *(O bien `npx expo install`)*

2. **Iniciar el Backend FastAPI (Opcional para desarrollo offline con SQLite):**
   * Configura tu entorno en el proyecto backend Python (ej. `/Users/duran/Projects/www/python/BookDog-backend/`).
   * Levanta el servidor FastAPI con uvicorn:
     ```bash
     uvicorn app.main:app --reload --port 8000
     ```

3. **Iniciar la aplicación móvil con Expo:**
   ```bash
   npx expo start
   ```
   * Escanea el código QR con **Expo Go** o ejecuta en emulador Android/iOS.

---

## Documentación y Guías Adicionales

* [Backend y Endpoints (README-backend.md)](README-backend.md)
* [Plan de Implementación y Arquitectura (.ia/specs/plan.md)](.ia/specs/plan.md)

# BookDog - Aplicación Móvil de Lecturas (React Native + Expo)

**BookDog** es una aplicación móvil personal de gestión y análisis de hábitos de lectura desarrollada con **React Native**, **Expo SDK**, **Expo Router** y **Clean Architecture**. Sigue una arquitectura **Local-First** con persistencia local en SQLite y sincronización remota con un backend en **Python (FastAPI + PostgreSQL)** que soporta entornos locales y en la nube (ej. **Neon.com**).

## Características Principales

* **Enrutamiento por Archivos:** Expo Router en `src/app/`.
* **Clean Architecture:** Separación estricta en capas (`src/domain/`, `src/data/`, `src/presentation/`, `src/app/`).
* **Backend FastAPI y ETL:** Incluye un backend completo en FastAPI para operar con PostgreSQL (local o en la nube) y un script ETL idempotente para poblar la base de datos desde el archivo JSON histórico (`readings-history.json`). *(Nota: El backend original de referencia se encuentra en el proyecto Python `/Users/duran/Projects/www/python/BookDog-backend/`, del cual se provee documentación en `README-backend.md`)*.
* **Sincronización Local-First:** Operación por defecto en SQLite local en el dispositivo con opción de sincronización manual hacia PostgreSQL en la nube.
* **Internacionalización, Temas y Configuración:** Soporte completo para inglés/español, tema claro/oscuro, exportación de respaldos a la carpeta Downloads y métricas de lectura.

## Documentación y Guías

* [Backend y Endpoints (README-backend.md)](README-backend.md) *(Copia de referencia del backend original ubicado en `/Users/duran/Projects/www/python/BookDog-backend/README.md`)*
* [Plan de Implementación y Arquitectura (.ia/specs/plan.md)](.ia/specs/plan.md)

## Requisitos y Arranque

1. **Instalar dependencias:**
   ```bash
   npx expo install
   ```

2. **Iniciar la aplicación móvil (Expo):**
   ```bash
   npx expo start
   ```

3. **Iniciar el backend FastAPI (opcional, para desarrollo directo con PostgreSQL):**
   Ver instrucciones detalladas en [README-backend.md](README-backend.md).
