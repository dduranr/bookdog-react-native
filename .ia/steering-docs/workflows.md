# Flujos de Trabajo (workflows.md)

> **Fuentes de verdad:** `project-specs.md` y `plan.md`. El orden de implementación está en `plan.md`, sección 4 (fases 1 a 9).

## Objetivo
Instrucciones operativas para el desarrollo, compilación, pruebas y validación de cambios en la aplicación móvil **BookDog** (React Native + Expo).

## Arranque del Entorno
Ejecutar desde la raíz del proyecto (`/Users/duran/Projects/www/react-native/BookDog`):
1. `npm install` para instalar dependencias (el gestor del proyecto es **npm**; no usar `bun`).
2. Crear `.env.development` con la URL de la API, por ejemplo `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1`. Si el archivo contiene datos privados, no se versiona.
3. `npx expo start` para iniciar el servidor de desarrollo de Expo.

## Backend y Red durante el Desarrollo
* El backend FastAPI vive en un **repositorio separado**; se levanta con el CLI de FastAPI y se comprueba con `/health`.
* **Exponer la API para acceso desde dispositivos en la red LAN:**
  ```bash
  fastapi dev app/main.py --host 0.0.0.0 --port 8000
  ```
* En un teléfono físico, `127.0.0.1` apunta al propio teléfono. Configura `EXPO_PUBLIC_API_BASE_URL` en `.env.development` apuntando a la **IP LAN de tu computadora en desarrollo** (por ejemplo, `http://192.168.1.71:8000/api/v1`, solo como referencia). Como alternativa por USB, puedes usar `adb reverse tcp:8000 tcp:8000` manteniendo `127.0.0.1`.
* HTTP sin cifrar solo se permite en compilaciones de desarrollo; producción exige HTTPS.

## Verificación de Código y Calidad (QA)
* **Linter:** `npm run lint` (`npx expo lint`), incluye las reglas de frontera entre capas de `eslint.config.js`.
* **Typecheck:** `npm run typecheck` (`npx tsc --noEmit`).
* **Pruebas unitarias:** `npm test` (`jest-expo`).
* **Diagnóstico Expo:** `npx expo-doctor`.
* **Antes de dar por terminada una tarea:** `npm run typecheck`, `npm run lint` y `npm test` sin errores.

## Regla Operativa de Ejecución Autónoma y Permisos de Comandos
* **Comandos No Destructivos (Autónomos):** `git status`, `git diff`, `ls`, `find`, `npm run typecheck`, `npm run lint`, `npm test`, consultas `SELECT`, etc.
* **Gestión de Git (Exclusiva del Usuario):** la IA nunca ejecuta `git add`, `git commit` ni `git push`.
* **Comandos Destructivos:** requieren permiso explícito antes de ejecutarse (`rm`, `DELETE`/`UPDATE`, etc.).