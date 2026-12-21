# Especificación Normalizada del Proyecto

> Versión actualizada. Los cambios respecto a la versión anterior están resumidos en el apéndice al final del documento. Las decisiones tomadas durante la revisión y su estado están en la sección 7.

## 1. Rol y Objetivo General

* **Rol:** Arquitecto de Soluciones experto en software moderno de desarrollo móvil.
* **Propósito de la aplicación:** Aplicación móvil personal (BookDog) para el registro, seguimiento, gestión y análisis estadístico de hábitos de lectura.
* **Distribución y dispositivos objetivo:** Uso estrictamente personal (sin publicación en App Store ni Google Play). Instalación directa en dos dispositivos Android:
1. **Motorola G8 Power Lite** con Android 10 (API 29) — entorno de pruebas.
2. **Samsung Galaxy A17** con Android 16 (API 36) — dispositivo principal/final.


* **Alcance de la fase actual:** Desarrollo incremental siguiendo el plan de fases de `plan.md`. La arquitectura y la documentación se mantienen actualizadas a medida que se toman decisiones.

---

## 2. Reglas de Negocio y Modelo de Datos

### 2.1 Estructura de un Registro de Lectura

Cada lectura es un registro independiente (incluyendo relecturas, que se almacenan como registros distintos con su propio identificador y fechas).

* **Origen histórico:** el JSON histórico (campos `nombre`, `autor`, `formato`, `idioma`, `comenzado`, `terminado`, `creado`, `modificado` y `owner`) ya fue normalizado por el script ETL del backend y sus registros están cargados en PostgreSQL (Neon). **La app no importa ese formato:** los datos históricos llegan al dispositivo con la primera sincronización (ver 4.2).
* **Campos del registro** (`snake_case` en inglés):
    * `title`: título del libro. `author`: nombre del autor.
    * `format`: `1` = Físico (libros, revistas), `2` = Digital (Kindle, Google Play Books).
    * `language`: `"es"` = Español, `"en"` = Inglés.
    * `started_on`: fecha de inicio de lectura. `finished_on`: fecha de finalización; `null` cuando la lectura sigue abierta/no terminada.
    * `reading_status`: `in_progress`, `completed`, `abandoned` o `paused`.
    * `reviewed_on`: fecha calendario (`YYYY-MM-DD`) o `null`. Registra la última vez que el usuario decidió explícitamente continuar una lectura abierta (ver 2.4).
    * `created_at` y `updated_at`: marcas de tiempo de creación y de última modificación.


* **Identificadores:** UUID. En las fases con API remota los genera FastAPI; en la operación local-first los genera la app en el dispositivo, de modo que una lectura creada sin conexión tenga identificador desde el primer momento y no haya colisiones entre dispositivos.
* **Campos que NO forman parte de la entidad de dominio:** `sync_status`, `is_deleted` y `owner_id` son detalles de persistencia y sincronización; viven únicamente en la capa de datos (DTO / fila SQLite / PostgreSQL). `owner_id` es siempre `'1'`.

### 2.2 Reglas de Fechas y Zona Horaria (UTC-6)

* **Fechas de lectura (`comenzado`/`started_on`, `terminado`/`finished_on` y `reviewed_on`):** Se tratan como **fechas calendario puras (`YYYY-MM-DD`)** sin desplazamiento por zona horaria. Esto evita que un libro iniciado o terminado cerca del fin de mes o año cambie de día, mes o año en estadísticas al convertirse a UTC.
* **Marcas de control y sincronización (`created_at` y `updated_at`):** formato **ISO/UTC (`Z`)**. Las de los registros históricos las convirtió el ETL del backend asumiendo **UTC-6** (Ciudad de México) cuando el origen no traía zona horaria (por ejemplo, `"2024-05-13 19:37:27"` en `UTC-6` → `"2024-05-14T01:37:27.000Z"`). Los registros nuevos reciben su marca directamente en UTC (del servidor en las fases con API, del dispositivo en local-first).
* **Simplicidad en la conversión:** El ETL aceptó el desplazamiento natural de `UTC-6` sin ajustes especiales históricos por cambios de horario (como diferencias antes y después de 2022), manteniendo la normalización simple y determinista para la sincronización *Last-Write-Wins*.
* **Reloj del dispositivo:** al operar local-first, `created_at` y `updated_at` los asigna el dispositivo. La resolución *Last-Write-Wins* depende, por tanto, de que los relojes de los dos teléfonos sean razonables; para un único usuario se acepta este riesgo.

### 2.3 Autores, Títulos y Prevención de Duplicados

El texto se usa de dos maneras que **no deben mezclarse**:

* **Texto para mostrar (`title`, `author`):** se guarda *limpio* pero legible, conservando acentos y mayúsculas (por ejemplo, "García Márquez").
* **Claves de coincidencia:** se calculan en memoria con funciones puras sobre las lecturas ya cargadas y **no se guardan**. Sirven solo para buscar y sugerir; nunca deciden por sí solas que dos textos son lo mismo.

**Autores**

* **La identidad de un autor es su texto exacto.** Todas las lecturas de un mismo autor comparten exactamente ese texto, y las estadísticas (por ejemplo, autor favorito) agrupan por él.
* **El campo autor no es de texto libre:** es un **selector con búsqueda** de los autores que ya existen. La lista se deriva de las lecturas registradas (no hay tabla de autores aparte). Al escribir, filtra por coincidencia insensible a acentos, mayúsculas, puntuación, **orden de las palabras** e iniciales: "Dick, Philip", "Philip Dick" y "Philip K. Dick" encuentran al mismo autor.
* Si no hay coincidencia, aparece la opción **"Crear autor nuevo «…»"**. Antes de crearlo, si existen autores parecidos (por ejemplo, que comparten un apellido), la app los muestra ("¿Quisiste decir …?") y el usuario decide; si confirma que es otro autor, se crea. **La app nunca fusiona autores por su cuenta.**
* **Corregir errores:** una función "Renombrar o fusionar autor" cambia el texto del autor en todas sus lecturas; si el nombre nuevo ya existe, ambos autores quedan unificados.
* Si algún día se quisieran datos propios de cada autor (nacionalidad, foto, notas), la lista de autores distintos serviría para migrar a una tabla de autores.

**Títulos**

1. Al elegir el autor y escribir el título, se consulta en memoria (con *debounce* corto, ~250 ms) las lecturas ya registradas de ese autor, comparando títulos sin acentos, mayúsculas, puntuación ni espacios.
2. Se muestra una lista compacta de coincidencias con la acción **"Usar este título / Registrar nueva lectura de este libro"** para reutilizar el título canónico y registrar la relectura sin crear variantes inconsistentes.
3. Las relecturas del mismo libro con otra fecha de inicio **no** son duplicados; un registro del mismo libro con la misma fecha de inicio se avisa como posible duplicado.

### 2.4 Ciclo de Vida de Lecturas Abiertas y Abandonadas

Una lectura abierta es aquella con `finished_on` nulo. Su antigüedad se mide en días desde una **fecha de referencia**: `reviewed_on` si existe; si no, `started_on` (ambas como fechas calendario `YYYY-MM-DD`).

* **Más de 2 meses (> 60 días) sin cerrar:** Se activa un *badge* o aviso en la interfaz invitando a:
1. Cerrar la lectura con fecha de término.
2. Marcarla explícitamente como abandonada (`reading_status = 'abandoned'`).
3. Pausarla (`reading_status = 'paused'`).
4. Mantenerla en curso: guarda `reviewed_on = hoy` y el conteo de días vuelve a empezar.


* **Más de 3 meses (> 90 días) sin cerrar:** Si el estado es `in_progress`, se clasifica automáticamente como lectura abandonada **en las gráficas y métricas**. El estado "efectivo" se **calcula** con una función pura de dominio (`getEffectiveStatus`) y **no se almacena**: la base de datos solo contiene lo que el usuario decidió.
* **Estados explícitos:** `paused`, `abandoned` y `completed` siempre se respetan; nunca se reclasifican automáticamente.
* **Regla de consistencia:** una lectura es `completed` si y solo si tiene fecha de término (`finished_on`). Las lecturas `abandoned`, `paused` e `in_progress` no tienen fecha de término.
* **Presentación:** la interfaz muestra y filtra siempre el estado efectivo. Si difiere del guardado (abandono automático a los 90 días), se muestra el aviso para que el usuario decida; el estado efectivo no se guarda por sí solo. La fecha de referencia ("hoy") es la fecha local del dispositivo y se recalcula cuando la app vuelve al primer plano.

---

## 3. Funcionalidades Requeridas

1. **CRUD Completo de Lecturas:** Crear, consultar, editar y eliminar registros de lectura. La eliminación es lógica (*soft delete*) para poder propagarla en la sincronización; los registros eliminados no se muestran ni se cuentan.
2. **Exportación de Respaldo JSON:**
* Exportar toda la base de datos local (sin registros eliminados) a un archivo `.json` con formato de respaldo v1 (`schema_version`, `exported_at`, `readings`), como copia legible de seguridad.
* El archivo se entrega mediante la **hoja de compartir del sistema** (`expo-sharing`), desde la cual el usuario lo guarda donde prefiera (Descargas, Drive, etc.). La API vigente se verifica contra la documentación de Expo SDK 58.
* **No hay importación de JSON** (ni del histórico ni de respaldos): los datos históricos ya están en Neon y la nube es la copia de restauración. Restaurar en un dispositivo nuevo o limpio consiste en sincronizar.


3. **Dashboard Analítico y Gráficas:**
* Total de libros leídos por mes, por año e histórico acumulado.
* Distribución de lecturas por idioma (`es` vs `en`).
* Porcentaje de lecturas por formato (físico vs digital).
* Ranking de libros más releídos.
* Autor favorito (calculado por mayor cantidad de libros leídos del autor).
* Año más productivo y año menos productivo.
* Gráficas dedicadas de lecturas abandonadas y tasa de finalización. La tasa de finalización es completadas / (completadas + abandonadas); solo cuenta como completada una lectura que tiene fecha de inicio y de término, y las lecturas en curso o pausadas no entran en el cálculo.
* Todas las métricas usan el **estado efectivo** (2.4). El cálculo vive en un caso de uso de dominio, no en la pantalla.


4. **Sincronización Manual con la Nube:**
* Operación **100% Local-First** en SQLite para todas las operaciones cotidianas.
* Botón explícito de sincronización manual contra el backend remoto cuando el usuario decida sincronizar.
* La sincronización es **bidireccional**: envía los cambios locales y recibe los del servidor. En una instalación nueva (base local vacía, sin sincronización previa) la primera sincronización descarga todos los registros de la nube; así llegan al dispositivo los datos históricos que cargó el ETL en Neon. Con el volumen actual (cientos de registros) la descarga no se pagina. No existe un botón aparte de "solo descargar". La descarga inicial no incluye registros eliminados.


5. **Portadas Placeholder Aleatorias:**
* Sin subida ni almacenamiento de portadas personalizadas en base de datos.
* Conjunto fijo de 5 imágenes *placeholder* genéricas predefinidas incluidas en `assets/placeholders/`; en cada renderizado se asigna una de ellas de forma aleatoria sin persistir dicha asociación.


6. **Internacionalización y Apariencia:**
* Soporte multi-idioma: **Inglés (por defecto)** y **Español**. Todo texto visible al usuario pasa por el sistema de traducciones (sin textos fijos en los componentes).
* Soporte de **Modo Claro** y **Modo Oscuro**, incluyendo los colores de estado (los colores no se escriben fijos en los componentes). Las preferencias de tema e idioma se guardan en el dispositivo (AsyncStorage) y se restauran al iniciar la app.



---

## 4. Arquitectura Técnica y Stack Tecnológico

### 4.1 Frontend Móvil

* **Framework:** React Native + Expo SDK usando **TypeScript**.
* **Política de versiones:** Utilizar la última versión estable oficial de Expo SDK y su versión de React Native totalmente compatible (verificando la compatibilidad real sin forzar versiones experimentales o inestables). Versiones actuales del proyecto: Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6.
* **Gestor de paquetes:** `npm` (el proyecto mantiene `package-lock.json`).
* **Arquitectura de software:** Arquitectura Limpia (*Clean Architecture*) con **regla de dependencia estricta**: las dependencias apuntan siempre hacia el dominio. Capas: enrutamiento (`app/`), composición (`di/`), dominio (`domain/`), datos (`data/`), funcionalidades de interfaz (`features/`) y transversales de UI (`shared/`). El detalle de carpetas, imports permitidos y reglas de lint está en `plan.md`.
* **Composición de dependencias:** un único módulo, `src/di/container.ts`, es el único lugar donde se instancian implementaciones concretas. Expone casos de uso ya construidos (nunca repositorios ni datasources). Solo `features/` y `app/` pueden importarlo.
* **Dominio sin detalles de infraestructura:** las entidades contienen únicamente campos de negocio; los repositorios usan tipos específicos de entrada (`NewReading`, `ReadingUpdate`); la conversión entre el formato de API/SQLite (`snake_case`) y las entidades ocurre exclusivamente en `data/mappers/`.
* **Convenciones de nombres:**
    * Carpetas en `kebab-case` (`use-cases/`, `data-sources/`).
    * Los archivos se llaman igual que lo que exportan: `PascalCase` para clases, interfaces, tipos y componentes (`ReadingRecord.ts`, `ReadingCard.tsx`); `camelCase` para funciones y hooks (`normalizeText.ts`, `useReadings.ts`).
    * Excepciones: archivos de `src/app/` (requeridos por Expo Router) y archivos de configuración.
* **Base de datos local:** SQLite en el dispositivo (`expo-sqlite`).

### 4.2 Backend y Sincronización Remota

* **Backend API:** Python + FastAPI exponiendo endpoints REST para CRUD (fases de desarrollo inicial) y para sincronización. Su código vive en un **repositorio separado**, ajeno a este proyecto; esta especificación y `plan.md` solo definen el contrato HTTP que la app consume.
* **Datos históricos:** el script ETL del backend normalizó el JSON histórico y sus registros ya están en Neon. Deben cumplir el contrato de la app: UUID como `id`, `reviewed_on` nulo, `is_deleted` falso, `owner_id = '1'`, fechas `YYYY-MM-DD` y `created_at`/`updated_at` válidos en ISO/UTC.
* **Base de datos en la nube:** PostgreSQL alojado en **Neon** (plan gratuito) en producción; PostgreSQL local para desarrollo.
* **Seguridad (sin sistema de cuentas):** Al ser un único usuario (`owner = "1"`), no hay login de usuarios; la comunicación con FastAPI se protege mediante HTTPS y un secreto de API (`X-API-Key` o `Bearer Token`) almacenado en el dispositivo con `expo-secure-store`.
* **Resolución de conflictos (Last-Write-Wins):** Al ejecutar la sincronización manual, se compara el campo `updated_at` normalizado en ISO/UTC; prevalece el registro con la marca de tiempo más reciente. **En caso de empate exacto, gana la versión del servidor**, y el resultado se registra en el resumen de sincronización. Las eliminaciones se propagan como registros con `is_deleted = true` (*tombstones*) y siguen la misma regla.
* **Red en dispositivos físicos:** `127.0.0.1` desde el teléfono apunta al propio teléfono. Durante el desarrollo se usa `adb reverse tcp:8000 tcp:8000` o la IP local de la computadora (con `uvicorn --host 0.0.0.0`), y la URL base se configura mediante variable de entorno (`EXPO_PUBLIC_API_BASE_URL`), no escrita en el código. Android bloquea HTTP sin cifrar en compilaciones propias salvo que se habilite explícitamente; se habilita únicamente en las compilaciones de desarrollo (variante `development`) y en producción la comunicación es siempre HTTPS.
* **Hosting del backend:** Render (servicio web con HTTPS). Vercel queda documentado como alternativa si hiciera falta cambiar de proveedor; el detalle está en `plan.md` (7.3). En el plan gratuito de Render el servicio se suspende por inactividad y la primera sincronización puede tardar cerca de un minuto; la app lo tolera con un tiempo límite de sincronización mayor y un estado "conectando".

### 4.3 Robustez y Pruebas

* Toda petición HTTP tiene tiempo límite y es cancelable. Los errores de la capa de datos son tipados (`RepositoryError`: red, tiempo agotado, no encontrado, no autorizado, servidor, datos inválidos y almacenamiento) y la interfaz los traduce a mensajes del sistema de traducciones, sin mostrar URLs ni detalles de infraestructura.
* Los contratos HTTP/JSON usan `snake_case` de extremo a extremo (incluidos los campos de envoltura de la sincronización); la conversión a `camelCase` ocurre solo en `data/`.
* Se prueban de forma unitaria las piezas puras y sin interfaz: reglas de dominio, mappers, casos de uso (con repositorios falsos) y resolución de conflictos de sincronización. Herramienta: `jest-expo` (preset oficial de Expo sobre Jest, el estándar de pruebas en React Native).
* `package.json` incluye los scripts `typecheck`, `lint` y `test`.
* La interfaz carga los datos una vez y filtra en memoria; cada carga es cancelable y las respuestas obsoletas se descartan, de modo que ninguna búsqueda produce condiciones de carrera.

---

## 5. Diseño UX/UI

* Sin diseño previo en Figma.
* Estilo visual sobrio y minimalista, predominantemente de líneas rectas; se admiten algunas esquinas redondeadas.
* Uso consistente de iconografía en botones, acciones y secciones para facilitar la navegación y usabilidad. Toda la iconografía proviene de `Ionicons` (`@expo/vector-icons`, incluida con Expo y ya usada en las pestañas); los emojis de los botones se reemplazan por íconos.
* Prioridad absoluta a la simplicidad funcional y estabilidad sobre adornos complejos.

---

## 6. Documentación y Diagramación del Proyecto

* Incorporar una carpeta dedicada a documentación (`docs/`) en la raíz del propio repositorio de React Native + Expo.
* Todos los flujos de datos y arquitectura se documentarán en formato **Mermaid Chart** (texto plano compatible con `mermaid.live`), sirviendo como fuente única de verdad para el desarrollo.
* Cada diagrama y especificación de módulo debe detallar con precisión:
* Entradas y salidas.
* Estados de interfaz y datos (`cargando`, `vacío`, `error`, `éxito`).
* Contratos de datos por módulo.
* Los documentos de apoyo para el asistente de código (`AGENTS.md`, `.clinerules/`, `.ia/`) deben mantenerse alineados con este documento y con `plan.md` (rutas de carpetas, convención de nombres, `npm`, reglas de arquitectura).

---

## 7. Decisiones Abiertas y Resueltas

| # | Tema | Estado |
| --- | --- | --- |
| 1 | Estilo visual | **Resuelto:** se admiten algunas esquinas redondeadas |
| 2 | Iconografía | **Resuelto:** `Ionicons` (ya usada en las pestañas); los emojis de los botones se reemplazan por íconos |
| 3 | Persistencia de preferencias de tema e idioma | **Resuelto:** `@react-native-async-storage/async-storage`, desde la fase 1 |
| 4 | Exportación del respaldo | **Resuelto:** compartir el archivo con `expo-sharing` |
| 5 | Definición de "tasa de finalización" | **Resuelto:** completadas / (completadas + abandonadas efectivas); una lectura es completada solo si tiene fecha de inicio y de término |
| 6 | HTTP sin cifrar en compilaciones propias durante el desarrollo | **Resuelto:** se habilita solo en compilaciones de desarrollo (`APP_VARIANT`); producción exige HTTPS |
| 7 | Ubicación del backend | **Resuelto:** repositorio separado |
| 8 | Herramienta de pruebas | **Resuelto:** `jest-expo` |
| 9 | Dónde se despliega FastAPI con HTTPS para uso fuera de casa | **Resuelto:** Render. Alternativa documentada: Vercel (ver 7.3 de `plan.md`) |
| 10 | Autores duplicados (\"Dick, Philip\" vs \"Philip K. Dick\") | **Resuelto:** selector de autores existentes derivado de las lecturas (sin tabla aparte), aviso de parecidos y función de renombrar o fusionar |
| 11 | Importación del JSON histórico | **Resuelto:** se elimina; el ETL del backend ya cargó los datos en Neon. Solo se conserva la exportación del respaldo |
| 12 | Sincronización de la nube al dispositivo | **Resuelto:** una sola sincronización bidireccional; la primera descarga todo, sin paginar |

Las verificaciones técnicas pendientes antes de implementar (APIs de SDK 58, opciones de configuración, versiones de paquetes) no son decisiones y están listadas en `plan.md` (7.4).

---

## Apéndice: Registro de cambios respecto a la versión anterior

Las revisiones se numeran por documento: no todas modifican ambos archivos. Este apéndice es un registro histórico: si una entrada contradice el cuerpo normativo del documento (por ejemplo, menciona `ImportReport`, `title_search` o `author_search`, ya eliminados), **manda el cuerpo**.

* Dispositivo principal: **Samsung Galaxy A17** (Android 16, API 36); se elimina la ambigüedad "A17 / S17".
* Gestor de paquetes: **npm** (se corrige la mención a `bun` en los documentos de apoyo).
* Entidad sin campos de sincronización (`sync_status`, `is_deleted`, `owner_id` pasan a la capa de datos).
* IDs: UUID (generados en el cliente en la operación local-first); se elimina la alternativa de enteros autoincrementales.
* Nuevo campo `reviewed_on` y nueva regla de abandono con estado efectivo calculado (2.4); se resuelve la contradicción entre "activa explícita" y el estado por defecto `in_progress`.
* Normalización: texto limpio para mostrar y claves de búsqueda derivadas; tabla de alias de autores e informe de importación.
* Importación de dos formatos (legado y respaldo v1) y definición del formato de exportación.
* Empate en *Last-Write-Wins*: gana el servidor; propagación de eliminaciones mediante *tombstones*.
* Arquitectura: regla de dependencia estricta, composición en `src/di/`, `features/` + `shared/` en lugar de `presentation/`, convención de nombres de carpetas y archivos.
* Red en dispositivos físicos y URL base configurable.
* Idioma por defecto reafirmado como inglés; todo texto visible debe pasar por traducciones.
* Se agrega la sección 7 (decisiones abiertas).

### Segunda revisión (tras contrastar con una revisión externa)

* Nueva sección 4.3: errores tipados, tiempos límite y cancelación de peticiones, contratos HTTP en `snake_case` de extremo a extremo y estrategia de pruebas unitarias.
* Nueva decisión abierta 8 (herramienta de pruebas).

### Tercera revisión (decisiones del usuario)

* Resueltas: estilo visual, iconografía, exportación por hoja de compartir, backend en repositorio separado y `jest-expo`.
* Nueva decisión abierta 9 (hosting del backend con HTTPS).

### Cuarta revisión (decisiones del usuario)

* Preferencias de tema e idioma persistentes (AsyncStorage).
* Definición de la tasa de finalización y regla de consistencia de `completed`.
* HTTP sin cifrar permitido solo en compilaciones de desarrollo.
* Hosting del backend (decisión 9) sigue abierto con Render y Vercel como candidatos.

### Quinta revisión (decisión del usuario)

* Hosting del backend: Render, con Vercel como alternativa documentada. Ya no quedan decisiones abiertas en la sección 7.

### Sexta revisión (tras contrastar con otra revisión externa)

* Regla de validación al importar (2.2): fechas inválidas, zonas horarias explícitas, formato e idioma fuera de rango; los registros inválidos se omiten y se informan sin abortar la importación.
* La interfaz carga una vez y filtra en memoria, con cancelación y descarte de respuestas obsoletas (4.3).

### Séptima revisión (tras contrastar con otra revisión externa)

* El archivo de respaldo v1 usa `snake_case` completo (`schema_version`, `exported_at`).
* Se precisa qué fecha se usa como "hoy" y qué estado se muestra en la interfaz (2.4).

### Octava revisión (autores, importación y sincronización)

* **Sustituye** las entradas anteriores de este apéndice sobre alias de autores, informe de importación e importación de dos formatos.
* Autores: selector de autores existentes con búsqueda insensible al orden de las palabras, "Crear autor nuevo" con aviso de parecidos y función de renombrar o fusionar; sin tabla de autores (2.3). Las claves de coincidencia ya no se guardan.
* Se elimina la importación de JSON (histórico y respaldos); se conserva solo la exportación (3.2).
* Una única sincronización bidireccional; la primera sincronización de una instalación nueva descarga todo (3.4 y 4.2). Los registros históricos ya están en Neon.

### Novena revisión (tras contrastar con otra revisión externa)

* Una lectura abierta se define solo por `finished_on` nulo (2.4): el ETL ya normalizó el valor histórico `"0000-00-00"`.
* La descarga inicial no incluye registros eliminados (3, sincronización).
* Los apuntes sobre renombrar autores, la primera sincronización y las sugerencias de título en memoria están en `plan.md` (5.2, 5.6, 5.10 y 5.11).
