# Arquitectura del Entorno (architecture.md)

## Objetivo
Este documento define la topología y arquitectura de la aplicación móvil **BookDog** desarrollada con React Native, Expo SDK, Expo Router y Clean Architecture.

## Runtime y Entorno Móvil
* **Entorno:** macOS 27 / Dispositivos Android de prueba (Motorola G8 Power Lite / API 29 y Samsung Galaxy 17 / API 36).
* **Runtime:** React Native 0.88+ / Expo SDK 58+.
* **Bundler / Router:** Metro bundler / **Expo Router** (enrutamiento basado en archivos).
* **Persistencia y Sincronización (Arquitectura Local-First + Backend FastAPI & PostgreSQL):** 
  * **SQLite (`expo-sqlite`):** Motor de base de datos local principal en el dispositivo para garantizar disponibilidad offline por defecto.
  * **PostgreSQL (vía Backend FastAPI):** Destino remoto y permanente en la nube (ej. Neon.com) empleado para la sincronización de datos y respaldos. *(Nota: El uso de la API FastAPI y PostgreSQL de forma directa en la app durante el desarrollo actual es temporal; en producción la app operará contra SQLite local y sincronizará contra PostgreSQL)*.
* **Almacenamiento Seguro:** `expo-secure-store` para credenciales de sincronización y configuración.

## Distribución de Capas (Clean Architecture en `src/`)
1. **`src/app/`**: Pantallas y layout de Expo Router (rutas de la aplicación).
2. **`src/domain/`**: Capa de dominio organizada en subcarpetas para mantener orden y frontera arquitectónica estricta:
   * **`src/domain/entities/`**: Entidades de negocio puras (ej. `ReadingRecord`).
   * **`src/domain/repositories/`**: Interfaces de repositorios que definen los contratos de persistencia y datos.
   * **`src/domain/useCases/`**: Casos de uso de la aplicación que encapsulan la lógica de negocio.
3. **`src/data/`**: Datasources (SQLite, almacenamiento local, cliente HTTP para FastAPI remoto), mappers y repositorios concretos.
4. **`src/presentation/`**: Componentes visuales reutilizables, temas claro/oscuro y soporte de internacionalización (inglés/español).
5. **`assets/`**: Recursos estáticos, incluyendo portadas *placeholder* (`cover-1.png` a `cover-5.png`).

## Integración con el MCP Oficial de Expo
* El proyecto cuenta con acceso al MCP oficial de Expo (registrado globalmente con el nombre `"expo"`), el cual es empleado por la IA para consultar documentación oficial actualizada de Expo SDK, guías de enrutamiento y APIs nativas.

## Visibilidad del Sistema de Archivos y Reglas de Comandos
* La IA tiene acceso directo al sistema de archivos del host en la ruta del proyecto: `/Users/duran/Projects/www/react-native/BookDog/`.
* **Autonomía en Comandos No Destructivos:** La IA puede ejecutar libremente comandos como `git status`, `git diff`, `ls`, `find`, consultas `SELECT` en bases de datos o validaciones de tipo sin pedir confirmación.
* **Restricción Absoluta en Git (Commits / Pushes):** La IA y/o Cline **no deben gestionar commits ni pushes en Git**. El usuario se encarga manualmente de ejecutar `git add`, `git commit` y `git push`.
* **Permiso para Comandos Destructivos:** La IA **siempre** solicitará permiso explícito antes de ejecutar acciones destructivas en el sistema de archivos o base de datos (`rm`, `DELETE`, etc.).
