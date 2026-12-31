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

**Ejemplo concreto de violación vs. cumplimiento**
1. Mal (apunta hacia afuera): una entidad o regla de dominio importa un cliente SQLite o un hook de React para leer/guardar datos.
2. Bien (apunta hacia adentro, el dominio): el dominio define una interfaz de repositorio (por ejemplo, `ReadingRepository`) y la capa de datos implementa esa interfaz usando SQLite o un endpoint REST.

En **BookDog**, el código dentro de `src/` se organiza así:

```text
src/
├── app/                  # Capa de Enrutamiento (Expo Router): solo rutas
├── di/                   # Punto de composición (container.ts)
├── domain/               # Capa de Dominio (Núcleo de Negocio)
│   ├── entities/         # Entidades puras de negocio
│   ├── errors/           # Errores tipados (RepositoryError)
│   ├── repositories/     # Interfaces (contratos) de repositorios
│   ├── rules/            # Reglas de negocio e invariantes puras
│   └── use-cases/        # Casos de uso / acciones concretas que el usuario puede realizar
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
    ├── components/       # Componentes genéricos reutilizables (opcional según crezca la app)
    ├── theme/            # Tema claro / oscuro
    ├── i18n/             # Inglés / Español
    └── hooks/            # Hooks transversales (por ejemplo, useToday)
```

Fuera de `src/` están `assets/` (recursos estáticos y portadas *placeholder*, referenciados por `app.json` y Metro) y `docs/` (contratos de datos y diagramas Mermaid).

### Detalle de Carpetas y Subcarpetas

1. **`src/app/` (Capa de Enrutamiento - Rutas de la Aplicación)**
   * **¿Qué son las rutas?** En el desarrollo móvil y web moderno con **Expo Router**, una "ruta" es la correspondencia entre una pantalla de la aplicación y una dirección navegable (similar a una URL como `/`, `/stats` o `/settings`). Expo Router utiliza *File-based Routing* (enrutamiento basado en archivos): cada archivo `.tsx` que se guarde dentro de `src/app/` se convierte de forma automática en una pantalla accesible para el usuario.
   * **¿Qué debe colocarse en esta carpeta?**
     * **Únicamente archivos de pantalla y de layout (navegadores):** Por ejemplo, `_layout.tsx` (que define cabeceras, pestañas inferiores o menús de navegación compartidos) y archivos de pantalla como `index.tsx` (pantalla principal), `stats.tsx` (pantalla de estadísticas), `settings.tsx`, etc.
     * **Regla estricta:** Aquí **nunca** deben colocarse componentes auxiliares (botones, tarjetas), hooks, estilos sueltos, utilerías ni archivos de prueba. Todo archivo en `src/app/` debe limitarse a importar la pantalla correspondiente de la capa de interfaz (`src/features/`) y renderizarla. No debe contener lógica de negocio ni llamadas directas a APIs o bases de datos.
   * **¿Dónde van entonces los botones, tarjetas, hooks y estilos?**
     * **Si son específicos de una funcionalidad** (por ejemplo, `ReadingCard.tsx`, un selector de autores o el hook `useReadings.ts`): van dentro de `src/features/<funcionalidad>/` (por ejemplo, `src/features/readings/components/`, `hooks/` y `screens/`).
     * **Si son genéricos y reutilizables en toda la app** (por ejemplo, un botón base sin lógica de lectura, un contenedor genérico o el hook `useToday.ts`): van dentro de `src/shared/` (`components/`, `hooks/`, `theme/`, `i18n/`).

2. **`src/di/` (Inyección y Composición de Dependencias - *Dependency Injection*)**
   * **¿Qué significa `di`?** Es la abreviatura en inglés de *Dependency Injection* (Inyección de Dependencias).
   * **¿Qué es una dependencia?** Si una clase o función `A` necesita de un servicio o módulo `B` para realizar su trabajo (por ejemplo, el caso de uso `ListReadingsUseCase` necesita un `ReadingRepository` para consultar los libros), decimos que `B` es una *dependencia* de `A`. En lugar de que `A` cree internamente a `B` haciendo `new B()`, `B` se le entrega ("se le inyecta") desde afuera mediante su constructor o parámetros. Esto permite desacoplar los módulos y sustituir `B` (por ejemplo, usar un repositorio falso en pruebas o cambiar de API a SQLite) sin modificar el código de `A`.
   * **¿Qué es una instancia de implementación?**
     * En el dominio se definen **contratos o interfaces** (por ejemplo, la interfaz `ReadingRepository`, que sólo especifica qué métodos existen: `getAll()`, `save()`, etc., pero no sabe cómo se guardan físicamente los datos).
     * En la capa de datos se escribe la **implementación concreta** (por ejemplo, la clase `ReadingRepositoryImpl`, que contiene el código real que hace las llamadas HTTP con `fetch` o ejecuta sentencias SQL en SQLite).
     * Una **instancia de implementación** es el objeto real creado en memoria a partir de esa clase usando la palabra clave `new` (por ejemplo: `const repo = new ReadingRepositoryImpl(apiDataSource);`).
   * **¿Qué debe colocarse en esta carpeta?**
     * Aquí vive el punto de ensamblaje o composición de la aplicación. En este proyecto existe el archivo central `container.ts` (el contenedor de dependencias).
     * En esta carpeta se concentran los módulos encargados de instanciar las fuentes de datos concretas (`ApiReadingDataSource`), los repositorios concretos (`ReadingRepositoryImpl`) y los casos de uso (`ListReadingsUseCase`, etc.).
     * **Regla estricta:** `container.ts` exporta **únicamente casos de uso ya construidos y listos para usar**. Las pantallas jamás deben instanciar clases con `new` ni importar repositorios ni fuentes de datos directamente; sólo consumen los casos de uso provistos por el contenedor.

3. **`src/domain/` (Capa de Dominio - Núcleo Puro de Negocio)**
   * **¿Qué es el dominio?** Es el corazón de la aplicación y la capa más interna de Clean Architecture. Contiene las reglas, cálculos y modelos conceptuales de negocio que existirían aunque no tuviéramos pantalla móvil, ni React Native, ni base de datos (por ejemplo: qué datos conforman una lectura, cómo se calcula si una lectura está abandonada tras 90 días, cómo comparar similitudes entre nombres de autores).
   * **Regla fundamental:** Es código TypeScript estrictamente puro. Está prohibido importar React, React Native, módulos de Expo (`expo-*`) o cualquier archivo de `data/`, `features/`, `shared/` o `di/`.
   * **Subcarpetas:**
     * **`entities/` (Entidades):** Define los tipos y modelos de datos de negocio (`ReadingRecord`, `NewReading`, `ReadingUpdate`). Solo contienen campos con significado real para el usuario; **no** contienen campos técnicos de base de datos o sincronización (como `isDeleted`, `syncStatus` o `ownerId`).
     * **`errors/` (Errores de Dominio):** Clases de error tipadas (`RepositoryError`, `ReadingValidationError`). Permiten que el resto de la app entienda y clasifique fallos de manera estándar (problemas de red, datos inválidos, registro no encontrado) sin atarse a errores crudos de librerías externas.
     * **`repositories/` (Contratos / Interfaces):** Define interfaces de TypeScript (`ReadingRepository`, `BackupRepository`, etc.). Son contratos que dictan *qué* operaciones de datos necesita el negocio (ej. `getAll()`, `save()`), pero **no** cómo se implementan técnicamente.
     * **`rules/` (Reglas de Negocio e Invariantes Puras):** Funciones puras (sin efectos secundarios ni llamadas asíncronas) que expresan tanto **reglas de negocio** como **validaciones/invariantes propias del dominio**.
       * *Ejemplos de reglas de negocio:* determinar si una lectura abierta debe marcarse con aviso (60 días) o como abandonada en métricas (90 días) mediante `getEffectiveStatus`, o exigir que `finished_on` exista si y solo si el estado es `completed`.
       * *Ejemplos de invariantes y funciones puras de dominio:* validar que las fechas de lectura sean calendario puro `YYYY-MM-DD` (sin desplazamiento por zona horaria) y comparar/detectar nombres de autores parecidos para avisar de posibles duplicados sin fusionarlos automáticamente.
     * **`use-cases/` (Casos de Uso):** Representa cada acción concreta que el usuario o el sistema puede realizar en la app (ej. `ListReadingsUseCase`, `CreateReadingUseCase`, `RenameAuthorUseCase`). Cada caso de uso coordina entidades y reglas de negocio, y le pide datos al repositorio mediante su contrato abstracto.

4. **`src/data/` (Capa de Datos e Infraestructura)**
   * **¿Qué es la capa de datos?** Es la capa que conecta el dominio con el mundo exterior: servidores HTTP, bases de datos (SQLite), almacenamiento del dispositivo o sistema de archivos. Su labor es cumplir los contratos (interfaces) que el dominio definió.
   * **Subcarpetas:**
     * **`data-sources/` (Fuentes u Orígenes de Datos):** Clases o funciones que dialogan directamente con las tecnologías externas. Por ejemplo, `httpClient.ts` (cliente de peticiones de red con timeout y cancelación) y `ApiReadingDataSource.ts` (hace llamadas HTTP a la API FastAPI). Más adelante, aquí vivirá el acceso directo a SQLite.
     * **`dtos/` (*Data Transfer Objects*):** Define mediante `interface` o `type` la forma exacta en la que viajan los datos por la red o cómo se guardan en la base de datos (habitualmente en formato crudo `snake_case`, como `is_deleted`, `created_at`, `reading_status`). **Nota importante:** aunque `ReadingDto` use la palabra clave `interface`, **no** es un contrato del dominio sino la descripción de un formato externo de transporte/persistencia; por eso vive en `data/dtos/` y **no** en `domain/repositories/`. Solo la capa `data/` conoce los DTOs.
     * **`mappers/` (Mapeadores / Transformadores):** Funciones encargadas de validar los datos externos y convertirlos: transforman un DTO crudo (`ReadingDto`) a una entidad limpia (`ReadingRecord`) y viceversa, aislando al dominio de cambios en la API o base de datos.
     * **`repositories/` (Implementaciones Concretas):** Clases como `ReadingRepositoryImpl.ts` que implementan los contratos del dominio (`implements ReadingRepository`). Orquestan los data-sources y los mappers, y capturan cualquier error técnico para convertirlo en un `RepositoryError`. **¿Por qué se llama `repositories/` y no `repository-implementations/`?** Por convención estándar de Arquitectura Limpia: el nombre de la subcarpeta nombra el concepto (*repositorios*) y la capa padre define su rol (`domain/repositories/` contiene las *interfaces/contratos* y `data/repositories/` contiene sus *implementaciones concretas*).

5. **`src/features/` (Capa de Interfaz de Usuario / Presentación)**
   * **¿Qué es esta capa?** Es la cara visible de la aplicación construida con React Native. Contiene los componentes visuales, formularios, pantallas, animaciones y manejo táctil con los que interactúa el usuario.
   * **Organización:** Se estructura por funcionalidades (*features*) independientes: `readings/`, `stats/`, `settings/`, `import-export/` y `sync/`. *(Nota: `src/presentation/` solo existe de manera transitoria en la fase inicial y su código se migra a `src/features/`; ESLint hace cumplir las fronteras sobre `src/features/`).*
   * **Contenido típico dentro de cada feature:**
     * **`screens/`:** Pantallas completas que definen la estructura visual de cada vista.
     * **`components/`:** Piezas visuales específicas de esa funcionalidad (por ejemplo, tarjetas de libros, modales, selectores de autor).
     * **`hooks/`:** Hooks de React para gestionar el estado local (`loading`, `error`, `ready`) y ejecutar los casos de uso cuando se monta o refresca la pantalla.
   * **Reglas estrictas:** Accede a los datos exclusivamente llamando a los casos de uso exportados desde `@/di`. No debe importar la capa `data/` ni librerías de infraestructura directamente. Las funcionalidades no se importan entre sí (se navega entre ellas mediante rutas).

6. **`src/shared/` (Elementos Transversales Compartidos)**
   * **¿Qué se coloca aquí?** Código utilitario y de interfaz **genérico** que no contiene lógica de negocio particular de BookDog, pero que es necesario en múltiples funcionalidades.
   * **Subcarpetas:**
     * **`components/`:** Componentes visuales genéricos reutilizables entre distintas features (por ejemplo, botones base o contenedores de estado vacío) cuando haga falta compartirlos.
     * **`theme/`:** Definición de paletas de colores, tokens de diseño y el contexto de React para alternar entre modo claro y modo oscuro.
     * **`i18n/` (*Internationalization*):** Textos traducidos y contexto de idioma (inglés por defecto y español) para evitar textos fijos (*hardcoded*) en los componentes.
     * **`hooks/`:** Hooks transversales que no pertenecen a una funcionalidad específica (por ejemplo, `useToday.ts`, que obtiene la fecha de hoy del dispositivo de forma segura).


### Ejemplo de Flujo End-to-End: Listar Lecturas en Pantalla

Para entender cómo encajan las capas de **Clean Architecture** en **BookDog**, este recorrido sigue paso a paso qué ocurre desde que abres la app hasta que ves las lecturas en pantalla (fases 1–6 sobre FastAPI + PostgreSQL; a partir de la fase 7 el origen de datos cambia a SQLite local sin alterar las capas superiores)[cite: 5, 8].

1. **Shell de navegación (`src/app/_layout.tsx`):** Expo Router monta primero el *layout* raíz con el marco visual compartido (navegación, barras/pestañas, proveedores de tema e idioma en `src/shared/`). No consulta la base de datos ni conoce entidades de negocio.
2. **Ruta inicial (`src/app/index.tsx`):** al entrar a `/`, Expo Router renderiza este archivo encima de `_layout.tsx`[cite: 7, 8]. Su única responsabilidad es importar la pantalla de lecturas y devolverla (en la transición actual apunta a `src/presentation/screens/ReadingsListScreen.tsx`, y su destino objetivo es `src/features/readings/screens/ReadingsListScreen.tsx`)[cite: 2, 7, 8].
3. **Pantalla y montaje (`ReadingsListScreen.tsx`):** el componente inicializa el estado local (`readings`, `loading`, `refreshing`, `hasError`, `searchQuery`, `selectedStatus`) y un `AbortController` para cancelar peticiones si el usuario refresca o sale de la pantalla[cite: 2]. En su `useEffect` de montaje dispara una carga asíncrona única (y `handleRefresh` / `handleRetry` repiten el ciclo bajo acción explícita del usuario)[cite: 2].
4. **Inyección de dependencias (`src/di/container.ts`):** la pantalla no hace `new` ni importa `data/`. Importa `listReadingsUseCase` ya ensamblado desde `@/di/container`, donde se conectan `ApiReadingDataSource` -> `ReadingRepositoryImpl` -> `ListReadingsUseCase`[cite: 2, 5].
5. **Caso de uso (`src/domain/use-cases/ListReadingsUseCase.ts`):** recibe `{ signal }` y coordina la operación llamando al método del contrato abstracto (`ReadingRepository`), sin saber si los datos vienen de HTTP o SQLite[cite: 2, 5, 8].
6. **Contrato del dominio (`src/domain/repositories/ReadingRepository.ts`):** define la interfaz que el negocio exige (por ejemplo, obtener lecturas activas con soporte de cancelación)[cite: 8].
7. **Implementación del repositorio (`src/data/repositories/ReadingRepositoryImpl.ts`):** implementa `ReadingRepository`, invoca al *data source* correspondiente, pasa los datos por el *mapper* y traduce fallos técnicos a `RepositoryError` (distinguiendo cancelaciones con `isCancelledError`)[cite: 6, 8].
8. **Origen de datos y transporte (`src/data/data-sources/ApiReadingDataSource.ts` + `httpClient.ts`):** ejecuta la petición `GET` con `timeout` y `AbortController` hacia FastAPI (en fases 1–6)[cite: 2, 8]. En el backend, la consulta filtra por `owner_id = '1'` y excluye registros con `is_deleted = true`.
9. **DTO y mapeo (`src/data/dtos/ReadingDto.ts` + `src/data/mappers/`):** la respuesta cruda llega en `snake_case` (`id`, `reading_status`, `started_on`, `finished_on`, `created_at`, `updated_at`, `is_deleted`, `owner_id`). El *mapper* valida cada DTO y **construye** las instancias/objetos conformes a `ReadingRecord`, descartando o aislando campos de transporte y persistencia.
10. **Entidad de dominio (`src/domain/entities/ReadingRecord.ts`):** no se ejecuta al inicio para ir a buscar datos, sino que actúa como el **contrato de datos compartido** del flujo: define la forma `ReadingRecord[]` que `ReadingRepository` y `ListReadingsUseCase` prometen devolver desde el paso 4, y es el objeto limpio (fechas `YYYY-MM-DD` sin desplazamiento horario, sin `syncStatus`, `isDeleted` ni `ownerId`) que el *mapper* produce en el paso 9 y que consumen la pantalla, las reglas y las tarjetas.
11. **Regreso, filtrado en memoria y renderizado:** el arreglo `ReadingRecord[]` atraviesa `ReadingRepositoryImpl` y `ListReadingsUseCase` de vuelta a `ReadingsListScreen.tsx`, que lo guarda en `readings` y calcula `visibleReadings` con `useMemo` + `filterReadings` (y `getEffectiveStatus` / `useToday` sin persistir estados efectivos). Escribir en el buscador o cambiar de chip **no** dispara nuevas peticiones HTTP.


### Reglas de dependencia y convenciones

* `domain/` es puro; `data/` no conoce la interfaz; `features/` y `app/` no importan `data/` ni librerías de infraestructura (`expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-document-picker` —vedada aunque hoy no se use—, `expo-sharing`, `expo-crypto`, AsyncStorage). `di/` puede usar `expo-crypto` para generar identificadores. Estas reglas las hace cumplir `eslint.config.js` (al crear una funcionalidad nueva se agrega al arreglo `FEATURES`).
* **Nombres:** carpetas en `kebab-case`; cada archivo se llama igual que lo que exporta (`PascalCase` para clases, tipos y componentes; `camelCase` para funciones y hooks); pruebas junto al código con sufijo `.test`. Las rutas de `src/app/` siguen las convenciones de Expo Router.
* Entre carpetas de primer nivel se importa con el alias `@/`.

---

## 2. Cómo Inicializar el Proyecto en Local

### Prerrequisitos
* **Node.js** y **npm** (el proyecto usa `package-lock.json`).
* **Expo Go** o un *development build* (`expo-dev-client`) en un dispositivo Android o un emulador.
* **Backend Python + FastAPI** levantado, mientras la app consuma la API (fases 1 a 6) o para probar la sincronización (fase 8).

### Pasos de Arranque

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar la URL de la API:** crear `.env.development` en la raíz del proyecto con, por ejemplo:
   ```text
   EXPO_PUBLIC_API_BASE_URL="http://192.168.1.71:8000/api/v1"
   ```
   *Nota:* La IP `192.168.1.71` es **sólo de referencia** para el entorno de desarrollo original; cada desarrollador debe reemplazarla por la **IP LAN** de su propia computadora en la red local. La URL no se escribe en el código. Si el archivo contiene datos privados, no se versiona.

3. **Iniciar el backend FastAPI** (proyecto separado; ver [README-backend.md](README-backend.md)):
   * Configura el entorno en el proyecto backend Python (ej. `/Users/duran/Projects/www/python/BookDog-backend/`).
   * Levanta el servidor con el CLI de FastAPI:
     ```bash
     fastapi dev app/main.py --host 0.0.0.0 --port 8000
     ```
     *(Ejemplo orientativo: el módulo y las opciones exactas dependen del proyecto backend y están en su README.)*

4. **Iniciar la aplicación móvil con Expo:**
   ```bash
   npx expo start
   ```
   * Escanea el código QR con **Expo Go** / tu *development build* o ejecuta en un emulador Android.

### Configuración del `API_SECRET_KEY` en el Dispositivo

El `API_SECRET_KEY` **no** se incluye en el código fuente ni en el binario compilado (APK/AAB). Se proporciona al smartphone **en tiempo de ejecución, una sola vez** tras instalar o abrir la app en el dispositivo (por ejemplo, desde una sección/campo de token en `Settings` o en una pantalla de sincronización habilitada solo para el propietario).

Ese valor se guarda de forma segura en `expo-secure-store` bajo la etiqueta `'bookdog_api_secret_key'` (encapsulada en `src/data/data-sources/secureTokenStore.ts`) y **sobrevive a cierres y actualizaciones normales de la app**, a menos que borres los datos de la aplicación o la reinstales en un equipo nuevo. `httpClient.ts` lo lee automáticamente para enviarlo en la cabecera `Authorization: Bearer <token>`.

### En un teléfono físico

`127.0.0.1` apunta al propio teléfono, no a tu computadora. Para permitir el acceso a la API desde dispositivos externos en la red local:
1. **Exponer FastAPI a toda la red:** Levanta el servidor con `fastapi dev app/main.py --host 0.0.0.0 --port 8000`.
2. **Configurar la IP LAN en React Native:** Configura `EXPO_PUBLIC_API_BASE_URL` en `.env.development` usando la IP LAN de tu computadora (por ejemplo, `http://192.168.1.71:8000/api/v1`). Tras modificar `.env.development`, reinicia Metro limpiando caché (`npx expo start --clear`).
   *Recuerda que `192.168.1.71` es **sólo de referencia**; debes usar la IP LAN correspondiente a tu entorno actual.*
3. **Alternativa USB:** Conectar por USB y ejecutar `adb reverse tcp:8000 tcp:8000` manteniendo `127.0.0.1`.

HTTP sin cifrar solo se permite en compilaciones de desarrollo; las compilaciones de producción exigen HTTPS.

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
