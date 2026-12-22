# Arquitectura del Entorno (architecture.md)

> **Fuentes de verdad:** `project-specs.md` (reglas de negocio) y `plan.md` (arquitectura, esquema de datos, fases, contratos y diagramas). Este documento los resume para el asistente de código; si hay alguna diferencia, mandan esos dos archivos y este se corrige.
> No confundir la carpeta `docs/` del repositorio (contratos y diagramas Mermaid de la app) con estos documentos de apoyo para la IA.

## Objetivo
Este documento define la topología y arquitectura de la aplicación móvil **BookDog** (registro, seguimiento y análisis de hábitos de lectura) desarrollada con React Native, Expo SDK, Expo Router y Clean Architecture.

## Runtime y Entorno Móvil
* **Entorno:** macOS 27 / dispositivos Android: **Motorola G8 Power Lite** (Android 10, API 29; entorno de pruebas) y **Samsung Galaxy A17** (Android 16, API 36; dispositivo principal). Uso personal, instalación directa (sin tiendas de aplicaciones).
* **Runtime:** React Native 0.88+ / Expo SDK 58+ / React 19 / TypeScript estricto.
* **Gestor de paquetes:** `npm` (se mantiene `package-lock.json`; no mezclar con `bun`).
* **Bundler / Router:** Metro bundler / **Expo Router** (enrutamiento basado en archivos).

## Persistencia, Sincronización y Backend
* **Desarrollo por fases (ver `plan.md`, sección 4):**
  * **Fases 1 a 6:** la app consume directamente la API FastAPI (`EXPO_PUBLIC_API_BASE_URL`); el repositorio usa `ApiReadingDataSource`.
  * **Fase 7 en adelante (local-first):** **SQLite (`expo-sqlite`)** es la fuente de datos cotidiana en el dispositivo, con disponibilidad offline; el contenedor `di/` pasa a usar `SqliteReadingDataSource` sin tocar pantallas ni casos de uso.
* **Sincronización manual (fase 8):**
  * Un solo botón, **bidireccional**: envía los cambios locales y recibe los del servidor. No existe un botón aparte de "solo descargar".
  * Resolución **Last-Write-Wins** por `updated_at` (ISO/UTC); **en empate gana el servidor**. Las eliminaciones viajan como *tombstones* (`is_deleted`).
  * La **primera sincronización** de una instalación nueva (base local vacía y `last_synced_at` nulo) descarga todos los registros de Neon, sin los eliminados y sin paginar. Así llegan al dispositivo los datos históricos.
  * **No hay importación de JSON** en la app: el JSON histórico ya fue normalizado por el script ETL del backend y está cargado en Neon. Solo existe la **exportación de respaldo** (formato v1, entregada con la hoja de compartir del sistema, `expo-sharing`).
* **Identificadores y fechas:** UUID para `id` (asignado por el servidor en las fases con API y por el dispositivo en local-first); fechas de lectura como `YYYY-MM-DD` sin zona horaria; marcas de tiempo en ISO/UTC.
* **Backend:** Python + FastAPI en un **repositorio separado**, ajeno a este proyecto. La app depende únicamente del contrato HTTP descrito en `plan.md` (secciones 5.3, 5.6 y 5.9). Hosting previsto: **Render** (Vercel documentado como alternativa en `plan.md`, 7.3).
* **Bases de datos remotas:** PostgreSQL local (desarrollo) y **Neon** (producción). Ver `database.md`.
* **Preferencias de usuario (tema e idioma):** `@react-native-async-storage/async-storage`.
* **Almacenamiento seguro:** `expo-secure-store` para la API key de sincronización.
* **Red y seguridad:** HTTPS y API key (`X-API-Key` o `Bearer`) en producción. HTTP sin cifrar **solo** en compilaciones de desarrollo (variante `APP_VARIANT=development`). En teléfono físico, `127.0.0.1` apunta al propio teléfono. Para permitir que dispositivos externos accedan a la API, levanta FastAPI con `--host 0.0.0.0 --port 8000` y configura en `.env.development` la IP LAN de tu máquina de desarrollo (por ejemplo `EXPO_PUBLIC_API_BASE_URL="http://192.168.1.71:8000/api/v1"` — la IP `192.168.1.71` es sólo de referencia y cada usuario debe usar su propia IP LAN). Como alternativa por USB se puede usar `adb reverse tcp:8000 tcp:8000`.

## Distribución de Capas (Clean Architecture en `src/`)
1. **`src/app/`**: **solo** rutas y layouts de Expo Router. Cada archivo de esta carpeta se convierte en una ruta: no colocar archivos auxiliares.
2. **`src/di/`**: punto de composición. `container.ts` es el **único** lugar donde se instancian implementaciones concretas (`new ...Impl()`). Exporta únicamente **casos de uso ya construidos**, nunca repositorios ni datasources.
3. **`src/domain/`**: núcleo puro de negocio.
   * `entities/`: entidades puras (`ReadingRecord`, `NewReading`, `ReadingUpdate`), sin campos de persistencia ni sincronización.
   * `errors/`: `RepositoryError` tipado (`network`, `timeout`, `cancelled`, `not_found`, `unauthorized`, `server`, `invalid_data`, `storage`) y `ReadingValidationError` (datos de lectura inválidos, con códigos que la interfaz traduce).
   * `repositories/`: contratos (`ReadingRepository`, `BackupRepository`, `SyncRepository`).
   * `rules/`: funciones puras de negocio (`normalizeText`, `cleanText`, `authorWords`, `authorMatchKey`, `listAuthors`, `searchAuthors`, `findSimilarAuthors`, `findSimilarReadings`, `filterReadings`, `validateReading`, `isCalendarDate`, `daysBetween`, `getEffectiveStatus`, `getAbandonmentAlert`).
   * `use-cases/`: casos de uso que encapsulan la lógica de aplicación.
4. **`src/data/`**: implementaciones de infraestructura.
   * `data-sources/`: API remota (`ApiReadingDataSource`), SQLite, `httpClient`, archivo de respaldo y sincronización remota.
   * `dtos/`: formas `snake_case` de API, SQLite y archivo de respaldo; solo esta capa las conoce.
   * `mappers/`: validación de respuestas y conversión DTO ↔ entidad.
   * `repositories/`: implementaciones de los contratos del dominio.
5. **`src/features/`**: interfaz y su lógica de vista, por funcionalidad: `readings/`, `stats/`, `settings/`, `import-export/`, `sync/` (cada una con `components/`, `hooks/` y `screens/` según haga falta).
6. **`src/shared/`**: transversal sin conocimiento de negocio: `theme/`, `i18n/` y `hooks/` (por ejemplo `useToday`).
7. **`assets/`** (raíz del repositorio): recursos estáticos; incluye los de Expo por defecto y `placeholders/cover-1.png` a `cover-5.png`. Se mantiene en la raíz porque `app.json` y Metro los referencian.
8. **`docs/`** (raíz del repositorio): contratos de datos y diagramas Mermaid de la app.

### Regla de dependencia (qué puede importar a quién)
| Carpeta | Puede importar | NO puede importar |
| --- | --- | --- |
| `domain/` | solo `domain/` | `react`, `react-native`, `expo-*`, `data/`, `features/`, `shared/`, `di/` |
| `data/` | `domain/`, librerías de infraestructura y `fetch` | `features/`, `shared/`, `di/` |
| `di/` | `domain/`, `data/` y `expo-crypto` (para `generateId`) | `features/`, `shared/`, `app/` |
| `features/` | `domain/` (tipos y reglas puras), `di/`, `shared/` | `data/`, librerías de infraestructura, **otras `features/`** |
| `shared/` | librerías de UI/React y AsyncStorage | `domain/`, `data/`, `features/`, `di/` |
| `app/` | `features/`, `shared/`, `di/` | `data/` y librerías de infraestructura |

* **Librerías de infraestructura:** `expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-document-picker` (vedada aunque hoy no se use), `expo-sharing`, `expo-crypto` y `@react-native-async-storage/*`.
* Solo `features/` y `app/` pueden importar `@/di`. Las funcionalidades no se importan entre sí: se enlazan por ruta (`router.push('/backup')`).
* **Se hace cumplir con `eslint.config.js`** (reglas `no-restricted-imports`, un bloque por carpeta y uno por funcionalidad). Al crear una funcionalidad nueva hay que agregarla al arreglo `FEATURES`.

## Reglas de Negocio que el Código Debe Respetar
* **Estado efectivo:** una lectura `in_progress` sin `finished_on` y con más de 90 días desde `reviewed_on ?? started_on` se muestra y cuenta como abandonada; a los 60 días se muestra un aviso. El estado efectivo **se calcula** (`getEffectiveStatus`), nunca se guarda por sí solo. `paused`, `abandoned` y `completed` siempre se respetan.
* **Consistencia:** una lectura es `completed` si y solo si tiene `finished_on`.
* **Autores:** la identidad de un autor es su **texto exacto**. El campo autor del formulario es un selector de los autores existentes (derivados de las lecturas, sin tabla aparte) con la opción "Crear autor nuevo" y aviso de parecidos. La app **nunca** fusiona autores por su cuenta; renombrar o fusionar es una acción explícita del usuario.
* **Borrado:** siempre lógico (*soft delete*).
* **Fechas:** las de lectura son calendario puro (`YYYY-MM-DD`); `today` se obtiene del dispositivo con `useToday` y se pasa como parámetro a las reglas de dominio.

## Integración con el MCP Oficial de Expo
* El proyecto cuenta con acceso al MCP oficial de Expo (registrado globalmente con el nombre `"expo"`), el cual es empleado por la IA para consultar documentación oficial actualizada de Expo SDK, guías de enrutamiento y APIs nativas. Las APIs de SDK 58 listadas como pendientes en `plan.md` (7.4) se verifican por esta vía antes de implementarlas.

## Visibilidad del Sistema de Archivos y Reglas de Comandos
* La IA tiene acceso directo al sistema de archivos del host en la ruta del proyecto: `/Users/duran/Projects/www/react-native/BookDog/`.
* **Autonomía en Comandos No Destructivos:** La IA puede ejecutar libremente comandos como `git status`, `git diff`, `ls`, `find`, consultas `SELECT` en bases de datos o validaciones de tipo sin pedir confirmación.
* **Restricción Absoluta en Git (Commits / Pushes):** La IA y/o Cline **no deben gestionar commits ni pushes en Git**. El usuario se encarga manualmente de ejecutar `git add`, `git commit` y `git push`.
* **Permiso para Comandos Destructivos:** La IA **siempre** solicitará permiso explícito antes de ejecutar acciones destructivas en el sistema de archivos o base de datos (`rm`, `DELETE`, etc.).
