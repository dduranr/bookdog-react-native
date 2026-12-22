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
* El backend FastAPI vive en un **repositorio separado**; se levanta desde allí (por ejemplo con `uvicorn`) y se comprueba con `/health`.
* **Exponer la API para acceso desde dispositivos en la red LAN:**
  * Levantar el servidor FastAPI exponiéndolo a todas las interfaces de red con el comando:
    ```bash
    fastapi dev app/main.py --host 0.0.0.0 --port 8000
    # o bien con uvicorn:
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    ```
  * En un teléfono físico, `127.0.0.1` apunta al propio teléfono, impidiendo que alcance la API de la computadora. Para solucionarlo, configura la variable `EXPO_PUBLIC_API_BASE_URL` en `.env.development` apuntando a la **IP LAN de tu computadora en desarrollo** (por ejemplo, `http://192.168.1.71:8000/api/v1`).
  * *Nota importante:* La IP `192.168.1.71` es **sólo de referencia** para el entorno de desarrollo original; cada desarrollador debe obtener y configurar su propia IP LAN (ej. ejecutando `ipconfig` en Windows o `ifconfig` / `ip route` en macOS/Linux). Como alternativa por USB, también se puede usar `adb reverse tcp:8000 tcp:8000` manteniendo `127.0.0.1`.
* HTTP sin cifrar solo se permite en compilaciones de desarrollo (variante `APP_VARIANT=development`, con `app.config.ts` y el plugin `expo-build-properties`). Las compilaciones de producción exigen HTTPS. Expo Go no necesita esta configuración.

## Verificación de Código y Calidad (QA)
* **Linter:** `npm run lint` (equivale a `npx expo lint`). Incluye las reglas de frontera entre capas de `eslint.config.js`.
* **Typecheck:** `npm run typecheck` (equivale a `npx tsc --noEmit`) para validar el tipado estricto en TypeScript.
* **Pruebas unitarias:** `npm test` (`jest-expo`).
* **Diagnóstico Expo:** `npx expo-doctor` para comprobar la integridad de las dependencias y configuración.
* **Pruebas negativas de lint (al activar las reglas, fase 1):** escribir temporalmente importaciones prohibidas (con alias `@/` y con ruta relativa) y comprobar que `npm run lint` falla; después borrar los archivos de prueba. La lista de casos está en `plan.md`, sección 3.3.
* **Antes de dar por terminada una tarea:** `npm run typecheck`, `npm run lint` y `npm test` sin errores.

## Flujo de Trabajo con los Documentos
* `project-specs.md` y `plan.md` son las fuentes de verdad. Si una decisión de arquitectura o de negocio cambia, **primero** se actualizan esos dos archivos y después el código y estos documentos de apoyo.
* Las verificaciones técnicas pendientes (APIs de SDK 58, opciones de configuración, versiones de paquetes) están en `plan.md`, sección 7.4; se comprueban antes de implementar lo que dependa de ellas.
* Las dependencias se agregan en la fase indicada por la tabla de `plan.md` (sección 1.1) y se instalan con `npx expo install`.

## Regla Operativa de Ejecución Autónoma y Permisos de Comandos
* **Comandos No Destructivos (Autónomos):** La IA y/o Cline **NUNCA** deben pedir confirmación para ejecutar comandos no destructivos (`git status`, `git diff`, `ls`, `find`, `npm run typecheck`, `npm run lint`, `npm test`, consultas `SELECT` en base de datos, etc.). Pueden ejecutarse autónomamente a su conveniencia.
* **Gestión de Git (Exclusiva del Usuario):** La IA y/o Cline **no deben gestionar commits ni pushes en Git**. El usuario se encarga manualmente de ejecutar `git add`, `git commit` y `git push`.
* **Comandos Destructivos (Requieren Permiso):** La IA y/o Cline **SIEMPRE** deben pedir permiso explícito al usuario antes de ejecutar comandos destructivos del sistema o base de datos (`rm`, `mkdir` destructivo, `DELETE` o `UPDATE` en base de datos, etc.).

## Integración del MCP Oficial de Expo
* Se utiliza el MCP oficial de Expo (registrado globalmente como `"expo"`) para consultar de forma instantánea la documentación oficial de Expo SDK.
