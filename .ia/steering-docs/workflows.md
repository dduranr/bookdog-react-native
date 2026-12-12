# Flujos de Trabajo (workflows.md)

## Objetivo
Instrucciones operativas para el desarrollo, compilación, pruebas y validación de cambios en la aplicación móvil **BookDog** (React Native + Expo).

## Arranque del Entorno
Ejecutar desde la raíz del proyecto (`/Users/duran/Projects/www/react-native/BookDog`):
1. `bun install` (o `npm install` si corresponde) para instalar dependencias.
2. `npx expo start` para iniciar el servidor de desarrollo de Expo.

## Verificación de Código y Calidad (QA)
* **Linter:** Ejecutar `npx expo lint` para verificar reglas de estilo y evitar errores.
* **Typecheck:** Ejecutar `npx tsc --noEmit` para validar el tipado estricto en TypeScript.
* **Diagnóstico Expo:** Ejecutar `npx expo-doctor` para comprobar la integridad de las dependencias y configuración.

## Regla Operativa de Ejecución Autónoma y Permisos de Comandos
* **Comandos No Destructivos (Autónomos):** La IA y/o Cline **NUNCA** deben pedir confirmación para ejecutar comandos no destructivos (`git status`, `git diff`, `ls`, `find`, `npx tsc --noEmit`, `npx expo lint`, consultas `SELECT` en base de datos, etc.). Pueden ejecutarse autónomamente a su conveniencia.
* **Gestión de Git (Exclusiva del Usuario):** La IA y/o Cline **no deben gestionar commits ni pushes en Git**. El usuario se encarga manualmente de ejecutar `git add`, `git commit` y `git push`.
* **Comandos Destructivos (Requieren Permiso):** La IA y/o Cline **SIEMPRE** deben pedir permiso explícito al usuario antes de ejecutar comandos destructivos del sistema o base de datos (`rm`, `mkdir` destructivo, `DELETE` o `UPDATE` en base de datos, etc.).

## Integración del MCP Oficial de Expo
* Se utiliza el MCP oficial de Expo (registrado globalmente como `"expo"`) para consultar de forma instantánea la documentación oficial de Expo SDK.

