# Estándares de Código React Native, Expo y TypeScript (react-native-standards.md)

## Objetivo
Definir las normas de desarrollo para asegurar la consistencia, rendimiento, tipado y mantenibilidad de la aplicación móvil **BookDog**.

## Documentación y Referencias
* Documentación oficial de Expo: https://docs.expo.dev/
* Guía de Expo Router: https://docs.expo.dev/router/introduction/
* React Native Docs: https://reactnative.dev/

## Arquitectura de Módulos y Carpetas (`src/`)
* `src/app/`: Pantallas de Expo Router (rutas basadas en archivos).
* `src/domain/`: Entidades de negocio, interfaces de repositorios y casos de uso organizados en subcarpetas:
    * `src/domain/entities/`: Entidades del dominio de negocio.
    * `src/domain/repositories/`: Interfaces de repositorios de datos.
    * `src/domain/useCases/`: Casos de uso puros de la aplicación.
* `src/data/`: Fuentes de datos (SQLite, ficheros JSON, API remota) y repositorios concretos.
* `src/presentation/`: Componentes de interfaz, temas y contextos de idioma.

## Estándares de Codificación y JSDoc Obligatorio
* **Estilo de Código:** TypeScript estricto, ECMAScript moderno, funciones flecha y desestructuración.
* **Convenciones de Nombres:**
    * **PascalCase:** Componentes React, pantallas, interfaces, tipos y clases (ej. `ReadingsListScreen`, `ReadingRecord`).
    * **camelCase:** Funciones, métodos, variables, hooks y propiedades en **inglés** (ej. `fetchReadings`, `normalizeText`).
    * **UPPER_SNAKE_CASE:** Constantes globales (ej. `ABANDONED_DAYS_THRESHOLD`).
    * **snake_case:** Tablas y columnas de base de datos (SQLite / PostgreSQL).
* **Idioma:**
    * **Código, variables y funciones:** Estrictamente en **inglés**.
    * **Comentarios y JSDoc:** Deben redactarse siempre en **español**.
* **JSDoc y Tipo de Archivo (Obligatorio):**
    * **Todos** los archivos del proyecto deben contener obligatoriamente su JSDoc al inicio del archivo.
    * En el JSDoc (o inmediatamente en las primeras líneas de comentarios) se debe detallar explícitamente **qué tipo de archivo es**, indicando:
        1. La capa de arquitectura limpia a la que pertenece (ej. capa de dominio, capa de datos, capa de presentación, capa de enrutamiento).
        2. Qué se encarga de hacer el archivo.
        3. Por quién es llamado.
        4. Con qué fin.
    * Incluir descripción del propósito, parámetros (`@param`) y retorno (`@returns`) en funciones y clases.

## Autonomía en la Ejecución de Comandos y Gestión de Git
* **Comandos No Destructivos:** La IA y/o Cline **NUNCA** deben pedir confirmación al usuario para ejecutar comandos **no destructivos** (ej. `git status`, `git diff`, `git log`, `ls`, `find`, consultas `SELECT` en bases de datos, `npx tsc --noEmit`, `npx expo lint`, etc.). La IA puede ejecutarlos con total autonomía a su conveniencia.
* **Comandos Destructivos y Gestión de Git (EXCLUSIVO DEL USUARIO):** 
    * La IA y/o Cline **NUNCA** deben realizar operaciones de commit (`git commit`), push (`git push`), ni automatizar la gestión de ramas o historial de Git del usuario. 
    * El usuario (**únicamente**) es responsable de gestionar manualmente los comandos `git add`, `git commit`, `git push` y cualquier otra operación de versión en Git.
    * Para cualquier otro comando destructivo del sistema (ej. `rm`, `mkdir` crítico, `DELETE` o `UPDATE` en base de datos), la IA **siempre** deberá pedir permiso explícito al usuario antes de proceder.

## Integración con el MCP Oficial de Expo
* Se utiliza el MCP oficial de Expo (disponible globalmente con el nombre `"expo"` en la configuración de VSC) para consultar documentación oficial actualizada de Expo SDK, APIs y guías de desarrollo nativo.

## Seguridad y Buenas Prácticas
* **Inmutabilidad:** Tratar el estado como inmutable.
* **Manejo de Errores:** Capturar errores en operaciones asíncronas (SQLite, red) y mostrar fallbacks limpios en UI.
* **Módulos Nativos:** Utilizar preferentemente módulos oficiales de Expo (`expo-sqlite`, `expo-document-picker`, `expo-secure-store`) en lugar de librerías externas no compatibles.

