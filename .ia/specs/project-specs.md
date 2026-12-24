# Especificación Normalizada del Proyecto

> Versión actualizada. Complementa a `plan.md`. Las decisiones tomadas y su estado están en la sección 7.

## 1. Rol y Objetivo General

* **Rol:** Arquitecto de Soluciones experto en software moderno de desarrollo móvil.
* **Propósito de la aplicación:** Aplicación móvil personal (BookDog) para el registro, seguimiento, gestión y análisis estadístico de hábitos de lectura.
* **Distribución y dispositivos objetivo:** Uso estrictamente personal (sin publicación en App Store ni Google Play). Instalación directa en dos dispositivos Android:
  1. **Motorola G8 Power Lite** con Android 10 (API 29) — entorno de pruebas.
  2. **Samsung Galaxy A17** con Android 16 (API 36) — dispositivo principal/final.
* **Alcance de la fase actual:** Desarrollo incremental siguiendo el plan de fases de `plan.md`.

---

## 2. Reglas de Negocio y Modelo de Datos

### 2.1 Estructura de un Registro de Lectura

Cada lectura es un registro independiente (incluyendo relecturas, que se almacenan como registros distintos con su propio identificador y fechas).

* **Origen histórico:** el JSON histórico ya fue normalizado por el script ETL del backend y sus registros están cargados en PostgreSQL (Neon). **La app no importa ese formato:** los datos históricos llegan al dispositivo con la primera sincronización.
* **Campos del registro** (`snake_case` en inglés en datos; `camelCase` en dominio):
  * `title`: título del libro. `author`: nombre del autor.
  * `format`: `1` = Físico, `2` = Digital.
  * `language`: `"es"` = Español, `"en"` = Inglés.
  * `started_on`: fecha de inicio de lectura. `finished_on`: fecha de finalización; `null` cuando la lectura sigue abierta.
  * `reading_status`: `in_progress`, `completed`, `abandoned` o `paused`.
  * `reviewed_on`: fecha calendario (`YYYY-MM-DD`) o `null`.
  * `created_at` y `updated_at`: marcas de tiempo ISO/UTC.
* **Identificadores:** UUID.
* **Campos fuera de la entidad de dominio:** `sync_status`, `is_deleted` y `owner_id` viven únicamente en la capa de datos. `owner_id` es siempre `'1'`.

### 2.2 Reglas de Fechas y Zona Horaria (UTC-6)

* `started_on`, `finished_on` y `reviewed_on` son **fechas calendario puras (`YYYY-MM-DD`)** sin desplazamiento por zona horaria.
* `created_at` y `updated_at` se almacenan en **ISO/UTC (`Z`)**.

### 2.3 Autores, Títulos y Prevención de Duplicados

* **Texto para mostrar (`title`, `author`):** se guarda limpio pero legible, conservando acentos y mayúsculas.
* **Claves de coincidencia:** se calculan en memoria y **no se guardan**.
* **Autores:** la identidad es su texto exacto. El campo autor será un selector de autores existentes con búsqueda y opción "Crear autor nuevo" con aviso de parecidos (la app nunca fusiona autores por su cuenta).
* **Títulos:** se comparan en memoria sin acentos, mayúsculas, puntuación ni espacios para sugerir reutilización de título en relecturas.

### 2.4 Ciclo de Vida de Lecturas Abiertas y Abandonadas

Una lectura abierta es aquella con `finished_on` nulo. Su antigüedad se mide en días desde `reviewed_on ?? started_on`.

* **Más de 60 días sin cerrar:** se activa aviso para cerrar, abandonar, pausar o mantener en curso (`reviewed_on = hoy`).
* **Más de 90 días sin cerrar:** si `reading_status = 'in_progress'`, su **estado efectivo** se calcula como `abandoned` (`getEffectiveStatus`) sin modificar el valor guardado en base de datos.
* **Consistencia:** una lectura es `completed` si y solo si tiene `finished_on`.

---

## 3. Funcionalidades Requeridas

1. **CRUD Completo de Lecturas:** crear, consultar, editar y eliminar (borrado lógico *soft delete*).
2. **Exportación de Respaldo JSON:** exportar registros activos a `.json` (formato v1) mediante `expo-sharing`. **No hay importación de JSON.**
3. **Dashboard Analítico y Gráficas:** libros por mes/año/acumulado, distribución por idioma y formato, más releídos, autor favorito, año más y menos productivo, abandono y tasa de finalización (`completadas / (completadas + abandonadas efectivas)`).
4. **Sincronización Manual con la Nube:** operación local-first en SQLite con botón único de sincronización bidireccional (*Last-Write-Wins*, empate gana servidor).
5. **Internacionalización y Apariencia:** **Inglés (por defecto)** y Español; Modo Claro y Modo Oscuro con tokens de color en el tema (`shared/theme/`). Ningún texto ni color fijo en los componentes.

---

## 4. Arquitectura Técnica y Stack Tecnológico

* **Frontend:** React Native + Expo SDK + Expo Router + TypeScript estricto con `npm`.
* **Clean Architecture (`src/`):** `app/`, `di/`, `domain/`, `data/`, `features/` y `shared/`.
* **Backend:** Python + FastAPI en repositorio separado; se inicia en desarrollo con `fastapi dev app/main.py --host 0.0.0.0 --port 8000`.
* **Base de datos remota:** PostgreSQL local (desarrollo) y **Neon** (producción).
* **Robustez:** `httpClient` con timeout y cancelación; errores tipados (`RepositoryError`); mensajes de UI sin URLs ni detalles de infraestructura; pruebas unitarias con `jest-expo`.

---

## 5. Diseño UX/UI

* Estilo visual sobrio y minimalista, predominantemente de líneas rectas con algunas esquinas redondeadas.
* Iconografía exclusivamente de `Ionicons` (`@expo/vector-icons`), sin emojis en botones ni acciones.

---

## 6. Documentación

* Los documentos de apoyo (`AGENTS.md`, `architecture.md`, `react-native-standards.md`, `workflows.md`, `database.md`) se mantienen alineados con este documento y con `plan.md`.

---

## 7. Decisiones Resueltas

| # | Tema | Estado |
| --- | --- | --- |
| 1 | Estilo visual | **Resuelto:** se admiten algunas esquinas redondeadas |
| 2 | Iconografía | **Resuelto:** `Ionicons` |
| 3 | Persistencia de preferencias | **Resuelto:** `@react-native-async-storage/async-storage` |
| 4 | Exportación del respaldo | **Resuelto:** `expo-sharing` |
| 5 | Tasa de finalización | **Resuelto:** `completadas / (completadas + abandonadas efectivas)` |
| 6 | HTTP en desarrollo | **Resuelto:** solo en compilaciones de desarrollo; producción exige HTTPS |
| 7 | Ubicación del backend | **Resuelto:** repositorio separado |
| 8 | Herramienta de pruebas | **Resuelto:** `jest-expo` |
| 9 | Hosting de FastAPI | **Resuelto:** Render (alternativa: Vercel) |
| 10 | Autores duplicados | **Resuelto:** selector de existentes + aviso de parecidos + renombrar/fusionar |
| 11 | Importación de JSON histórico | **Resuelto:** eliminada; solo exportación |
| 12 | Sincronización nube-dispositivo | **Resuelto:** bidireccional única |