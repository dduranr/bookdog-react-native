# Estándares de Código React Native, Expo y TypeScript (react-native-standards.md)

> **Fuentes de verdad:** `project-specs.md` y `plan.md`. Las reglas de capas y de dependencias completas están en `architecture.md` y en `plan.md` (secciones 3.2 y 3.3).

## Objetivo
Definir las normas de desarrollo para asegurar la consistencia, rendimiento, tipado y mantenibilidad de la aplicación móvil **BookDog**.

## Documentación y Referencias
* Documentación oficial de Expo: https://docs.expo.dev/
* Guía de Expo Router: https://docs.expo.dev/router/introduction/
* React Native Docs: https://reactnative.dev/
* Definición de la app: `project-specs.md` y `plan.md` (raíz del repositorio).

## Arquitectura de Módulos y Carpetas (`src/`)
* `src/app/`: **solo** rutas de Expo Router (cada archivo es una ruta; sin archivos auxiliares).
* `src/di/`: `container.ts`, único lugar donde se instancian implementaciones concretas; exporta solo casos de uso ya construidos.
* `src/domain/`: `entities/`, `errors/`, `repositories/` (contratos), `rules/` (funciones puras) y `use-cases/`. Sin React, Expo ni otras capas.
* `src/data/`: `data-sources/`, `dtos/`, `mappers/` y `repositories/` (implementaciones). Aquí viven SQLite, el cliente HTTP, los archivos y el mapeo `snake_case` ↔ entidades.
* `src/features/`: `readings/`, `stats/`, `settings/`, `import-export/`, `sync/`, cada una con `components/`, `hooks/` y `screens/` según haga falta.
* `src/shared/`: `theme/`, `i18n/` y `hooks/` (transversal, sin conocimiento de negocio).
* **Reglas de importación:**
    * `domain/` es puro; `data/` no conoce `features/`, `shared/` ni `di/`; `features/` y `app/` acceden a los datos **solo** mediante casos de uso importados de `@/di`.
    * Las funcionalidades (`features/*`) **no se importan entre sí**: se enlazan por ruta.
    * La interfaz no puede importar librerías de infraestructura (`expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-document-picker` —vedada aunque hoy no se use—, `expo-sharing`, `expo-crypto`, `@react-native-async-storage/*`). `di/` puede usar `expo-crypto` para `generateId`, y `shared/` puede usar AsyncStorage para las preferencias.
    * Estas reglas las hace cumplir `eslint.config.js`; **al crear una funcionalidad nueva se agrega su nombre al arreglo `FEATURES`**.
    * Entre carpetas de primer nivel se importa con el alias `@/`; las rutas relativas (`./`, `../`) solo dentro de la misma carpeta de funcionalidad o de capa.

## Estándares de Codificación y JSDoc Obligatorio
* **Estilo de Código:** TypeScript estricto, ECMAScript moderno, funciones flecha y desestructuración. **Sin `any`:** los datos externos (respuestas de la API, archivos) se validan y tipan en `data/mappers/`.
* **Convenciones de Nombres:**
    * **PascalCase:** Componentes React, pantallas, interfaces, tipos y clases (ej. `ReadingsListScreen`, `ReadingRecord`).
    * **camelCase:** Funciones, métodos, variables, hooks y propiedades en **inglés** (ej. `fetchReadings`, `normalizeText`, `useReadings`).
    * **UPPER_SNAKE_CASE:** Constantes globales (ej. `ABANDONED_DAYS_THRESHOLD`, `MAX_OPEN_DAYS_WARNING`, `API_TIMEOUT_MS`).
    * **snake_case:** Tablas, columnas y campos de DTOs de base de datos o API (SQLite / PostgreSQL), solo dentro de `data/`.
    * **Carpetas:** `kebab-case` (`use-cases/`, `data-sources/`).
    * **Archivos:** el archivo se llama igual que lo que exporta. `PascalCase` para clases, interfaces, tipos y componentes (`ReadingRecord.ts`, `ListReadingsUseCase.ts`, `ReadingCard.tsx`, `ThemeContext.tsx`); `camelCase` para funciones, hooks e instancias (`normalizeText.ts`, `useReadings.ts`, `readingMapper.ts`, `container.ts`). Excepciones: los archivos de `src/app/` (rutas de Expo Router) y los de configuración.
    * **Pruebas:** en la misma carpeta que el código que prueban, con sufijo `.test` (`domain/rules/normalizeText.test.ts`, `data/mappers/readingMapper.test.ts`); un archivo puede cubrir varias funciones pequeñas relacionadas y lleva el nombre de la principal; nunca dentro de `src/app/`.
* **Idioma:**
    * **Código, variables y funciones:** Estrictamente en **inglés**.
    * **Comentarios y JSDoc:** Deben redactarse siempre en **español**.
    * **Textos visibles al usuario:** siempre mediante el sistema de traducciones (`shared/i18n`, inglés por defecto y español); nunca fijos en los componentes.
* **JSDoc y Tipo de Archivo (Obligatorio):**
    * **Todos** los archivos del proyecto deben contener obligatoriamente su JSDoc al inicio del archivo.
    * En el JSDoc (o inmediatamente en las primeras líneas de comentarios) se debe detallar explícitamente **qué tipo de archivo es**, indicando:
        1. La capa de arquitectura limpia a la que pertenece (ej. capa de dominio, capa de datos, capa de presentación, capa de enrutamiento).
        2. Qué se encarga de hacer el archivo.
        3. Por quién es llamado.
        4. Con qué fin.
    * Incluir descripción del propósito, parámetros (`@param`) y retorno (`@returns`) en funciones y clases.

## Interfaz, Tema e Idioma
* **Colores:** todos salen del tema (`shared/theme`), incluidos los colores de estado; no se escriben colores fijos en los componentes. Debe funcionar en modo claro y oscuro.
* **Iconografía:** `Ionicons` (`@expo/vector-icons`); sin emojis en botones ni acciones.
* **Estilo:** sobrio y minimalista, predominantemente de líneas rectas; se admiten algunas esquinas redondeadas. Prioridad a la simplicidad funcional y la estabilidad.
* **Preferencias:** tema e idioma se guardan con AsyncStorage y se restauran al iniciar la app.
* **Mensajes de error:** se derivan del tipo de `RepositoryError` mediante claves de traducción; nunca muestran URLs, puertos ni nombres de infraestructura.

## Datos, Fechas y Errores
* **Entidad de dominio:** `ReadingRecord` solo con campos de negocio (sin `syncStatus`, `isDeleted` ni `ownerId`; esos viven en DTOs de `data/`). El repositorio nunca devuelve registros eliminados.
* **Identificadores:** UUID. Los asigna quien persiste: el servidor en las fases con API y el datasource local (con `generateId` y `now` inyectados) en local-first.
* **Fechas:** `started_on`, `finished_on` y `reviewed_on` son fechas calendario puras `YYYY-MM-DD`, sin conversión de zona horaria. `created_at` y `updated_at` son ISO/UTC. Las reglas de dominio reciben `today` como parámetro (se obtiene con `useToday`).
* **Estado efectivo:** se calcula con `getEffectiveStatus`; la interfaz muestra y filtra por él y nunca lo escribe en la base de datos por su cuenta.
* **Red:** toda petición pasa por `httpClient` (tiempo límite `API_TIMEOUT_MS`, `SYNC_TIMEOUT_MS` para la sincronización, y cancelación con `AbortController`). La URL base se lee de `EXPO_PUBLIC_API_BASE_URL`; nunca se escribe en el código.
* **Errores:** la capa de datos lanza **únicamente** `RepositoryError` (con `kind`, `status` y `cause`). Las cancelaciones (`cancelled`) se ignoran con `isCancelledError` sin mostrar nada. No hay reintentos automáticos.

## Estado y Carga de Datos en la Interfaz
* Los hooks cargan la lista **una sola vez** (al montar y al refrescar) con `AbortController`; una carga nueva aborta la anterior y al desmontar se aborta la pendiente.
* Búsqueda y filtros se aplican **en memoria** (`filterReadings` dentro de `useMemo`); no generan peticiones.
* Los hooks exponen siempre un estado `loading`, `empty`, `error` o `ready`.
* **Autores:** el campo autor es un selector de los autores existentes (`listAuthors`) con la opción "Crear autor nuevo" y aviso de parecidos (`findSimilarAuthors`). La identidad de un autor es su texto exacto; la app **nunca** fusiona autores sola.
* Las sugerencias de título (`findSimilarReadings`) trabajan sobre la lista ya cargada, con *debounce* de ~250 ms.

## Pruebas
* Herramienta: `jest-expo` (preset oficial de Expo sobre Jest), con `moduleNameMapper` para el alias `@/`.
* Se prueban solo piezas puras y sin interfaz: `domain/rules/`, mappers, casos de uso (con repositorios falsos), `httpClient` y la resolución de conflictos de sincronización. Por ahora no se prueban pantallas.
* Los archivos de prueba respetan las mismas fronteras de imports que el código.

## Autonomía en la Ejecución de Comandos y Gestión de Git
* **Comandos No Destructivos:** La IA y/o Cline **NUNCA** deben pedir confirmación al usuario para ejecutar comandos **no destructivos** (ej. `git status`, `git diff`, `git log`, `ls`, `find`, consultas `SELECT` en bases de datos, `npm run typecheck`, `npm run lint`, `npm test`, etc.). La IA puede ejecutarlos con total autonomía a su conveniencia.
* **Comandos Destructivos y Gestión de Git (EXCLUSIVO DEL USUARIO):** 
    * La IA y/o Cline **NUNCA** deben realizar operaciones de commit (`git commit`), push (`git push`), ni automatizar la gestión de ramas o historial de Git del usuario. 
    * El usuario (**únicamente**) es responsable de gestionar manualmente los comandos `git add`, `git commit`, `git push` y cualquier otra operación de versión en Git.
    * Para cualquier otro comando destructivo del sistema (ej. `rm`, `mkdir` crítico, `DELETE` o `UPDATE` en base de datos), la IA **siempre** deberá pedir permiso explícito al usuario antes de proceder.

## Integración con el MCP Oficial de Expo
* Se utiliza el MCP oficial de Expo (disponible globalmente con el nombre `"expo"` en la configuración de VSC) para consultar documentación oficial actualizada de Expo SDK, APIs y guías de desarrollo nativo. Los paquetes de Expo se instalan con `npx expo install <paquete>` para obtener la versión compatible con el SDK.

## Seguridad y Buenas Prácticas
* **Inmutabilidad:** Tratar el estado como inmutable.
* **Manejo de Errores:** Capturar errores en operaciones asíncronas (SQLite, red) y mostrar fallbacks limpios en UI (ver "Datos, Fechas y Errores").
* **Módulos Nativos:** Utilizar preferentemente módulos oficiales de Expo (`expo-sqlite`, `expo-secure-store`, `expo-file-system`, `expo-sharing`, `expo-crypto`) en lugar de librerías externas no compatibles. Para preferencias se usa `@react-native-async-storage/async-storage`.
* **Secretos:** la API key de sincronización vive únicamente en `expo-secure-store`. No se escriben claves, contraseñas ni cadenas de conexión en el código, en los documentos ni en el control de versiones; los archivos `.env*` con datos privados no se versionan.
