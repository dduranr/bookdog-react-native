# Gestión de Base de Datos (database.md)

## Objetivo
Configuración y reglas para la interacción opcional con la base de datos PostgreSQL vía MCP, destinada a tareas de auditoría, pruebas o servicios de backend del ecosistema.

## Credenciales
* **db_user:** postgres18
* **db_name:** bookdog

## Reglas de Interacción
* **Seguridad:** No ejecutar cambios masivos (`UPDATE`, `DELETE`) sin antes haber realizado una consulta de validación (`SELECT` sobre los registros afectados).
* **MCP:** Se utiliza el MCP `postgresql-18-shared` para ejecutar consultas SQL necesarias para auditoría o debugging.

