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
