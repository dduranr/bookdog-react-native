# Estándares de Código React Native, Expo y TypeScript (react-native-standards.md)

> **Fuentes de verdad:** `project-specs.md` y `plan.md`. Las reglas de capas y de dependencias completas están en `architecture.md` y en `plan.md` (secciones 3.2 y 3.3).

## Arquitectura de Módulos y Carpetas (`src/`)
* `src/app/`: **solo** rutas de Expo Router.
* `src/di/`: `container.ts`, único lugar donde se instancian implementaciones concretas; exporta solo casos de uso ya construidos.
* `src/domain/`: `entities/`, `errors/`, `repositories/`, `rules/` y `use-cases/`. Sin React, Expo ni otras capas.
* `src/data/`: `data-sources/`, `dtos/`, `mappers/` y `repositories/`.
* `src/features/`: `readings/`, `stats/`, `settings/`, `import-export/`, `sync/`.
* `src/shared/`: `theme/`, `i18n/` y `hooks/`.

## Estándares de Codificación y JSDoc Obligatorio
* TypeScript estricto, sin `any`.
* **Convenciones de nombres:** `PascalCase` para clases/tipos/componentes, `camelCase` para funciones/hooks/variables, `UPPER_SNAKE_CASE` para constantes, `snake_case` solo en DTOs de `data/` y SQL, carpetas en `kebab-case`.
* **Idioma:** código en inglés; comentarios y JSDoc en español; textos visibles mediante `shared/i18n` (**inglés por defecto** y español).
* **JSDoc obligatorio** al inicio de cada archivo indicando capa, propósito, quién lo llama y con qué fin.

## Interfaz, Tema e Idioma
* **Colores:** todos salen de `shared/theme/`, incluidos los colores de estado (`colors.status.*`).
* **Iconografía:** `Ionicons` (`@expo/vector-icons`); sin emojis.
* **Mensajes de error:** derivados de `RepositoryError` mediante traducciones, sin exponer URLs ni infraestructura.
* **Estado efectivo:** se muestra y filtra con `getEffectiveStatus`, nunca se guarda por sí solo.