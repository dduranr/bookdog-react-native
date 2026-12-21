# Gestión de Base de Datos (database.md)

> **Fuentes de verdad:** `plan.md` (sección 2, esquema) y `project-specs.md` (reglas de negocio). El código del backend vive en un **repositorio separado**; este documento describe solo el contrato de datos que la app espera y las reglas para consultar PostgreSQL desde aquí.

## Objetivo
Configuración y reglas para la interacción opcional con la base de datos PostgreSQL vía MCP, destinada a tareas de auditoría, pruebas o depuración del ecosistema durante el desarrollo.

## Entornos
* **Desarrollo local:** PostgreSQL 18, accesible con el MCP `postgresql-18-shared`.
* **Producción:** **Neon** (PostgreSQL en la nube). No se opera desde aquí sin permiso explícito del usuario. Los registros históricos ya fueron cargados en Neon por el script ETL del backend.
* **Dispositivo:** SQLite local (`expo-sqlite`, fase 7 en adelante). No es accesible por MCP; su esquema está en `plan.md` (2.1 y 2.2).

## Credenciales
* **db_user:** postgres18
* **db_name:** bookdog
* No guardar contraseñas, cadenas de conexión ni claves de API en el repositorio ni en este documento.

## Esquema Esperado: tabla `readings` (PostgreSQL)
| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `UUID` | Clave primaria. |
| `title`, `author` | `TEXT` | Texto limpio para mostrar (conserva acentos y mayúsculas). |
| `format` | `SMALLINT` | `1` = físico, `2` = digital. |
| `language` | `TEXT` | `'en'` o `'es'`. |
| `started_on` | `DATE` | Fecha calendario, sin zona horaria. |
| `finished_on` | `DATE` | `NULL` si la lectura está abierta. |
| `reviewed_on` | `DATE` | `NULL` o fecha de la última decisión de "mantener en curso". |
| `reading_status` | `TEXT` | `in_progress`, `completed`, `abandoned`, `paused`. Solo lo decidido por el usuario. |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | ISO/UTC; `updated_at` decide el *Last-Write-Wins*. |
| `owner_id` | `TEXT` | Siempre `'1'`. |
| `is_deleted` | `BOOLEAN` | Borrado lógico (*tombstone*). |

* PostgreSQL **no** tiene `sync_status` (solo existe en SQLite) ni columnas de búsqueda (`title_search`, `author_search`): las claves de coincidencia se calculan en memoria y no se guardan.

## Reglas de Datos
* **Borrado lógico:** `DELETE` en la API marca `is_deleted = true` y actualiza `updated_at`. Los `GET` del CRUD excluyen los eliminados. **No borrar filas físicamente** sin permiso explícito.
* **Sincronización (`/sync`):** en las sincronizaciones incrementales se envían los *tombstones* para propagar los borrados; en la **primera** (`last_synced_at` nulo) no se incluye ningún registro con `is_deleted = true`.
* **Consistencia:** una lectura es `completed` si y solo si tiene `finished_on`. Las lecturas `abandoned`, `paused` e `in_progress` tienen `finished_on` nulo. El estado efectivo por antigüedad (60 y 90 días) **no** se guarda en la base de datos.
* **Autores:** la identidad de un autor es su texto exacto en `author`. Renombrar o fusionar un autor es un `UPDATE` sobre varias filas: seguir la regla de seguridad (primero un `SELECT` de validación) y actualizar `updated_at` de cada fila afectada.
* **Datos históricos:** ya normalizados y cargados por el ETL; deben cumplir el contrato (UUID como `id`, `reviewed_on` nulo, `is_deleted` falso, `owner_id = '1'`, fechas `YYYY-MM-DD` y marcas de tiempo ISO/UTC). No se vuelven a importar desde la app.

## Consultas de Auditoría Útiles (solo `SELECT`)
```sql
-- Completadas sin fecha de término, o con fecha de término y otro estado
SELECT id, title, reading_status, finished_on
FROM readings
WHERE is_deleted = FALSE
  AND ((reading_status = 'completed' AND finished_on IS NULL)
    OR (reading_status <> 'completed' AND finished_on IS NOT NULL));

-- Autores distintos con su número de lecturas (para revisar variantes de un mismo autor)
SELECT author, COUNT(*) AS lecturas
FROM readings
WHERE is_deleted = FALSE
GROUP BY author
ORDER BY author;
```

## Reglas de Interacción
* **Seguridad:** No ejecutar cambios masivos (`UPDATE`, `DELETE`) sin antes haber realizado una consulta de validación (`SELECT` sobre los registros afectados), y siempre con permiso explícito.
* **MCP:** Se utiliza el MCP `postgresql-18-shared` para ejecutar consultas SQL necesarias para auditoría o depuración. Opera sobre la base de desarrollo local, no sobre Neon.
* **Esquema:** los cambios de esquema (columnas nuevas, migraciones) se hacen en el repositorio del backend, no desde este proyecto; aquí solo se actualiza este documento y `plan.md` cuando el contrato cambie.
