# Proposal — C-26 `v2-config-ui-y-asistente`

## Why

Los horarios semanales, los bloqueos (C-06) y los parámetros del consultorio (C-07) solo se pueden configurar por API (Swagger): el administrador no tiene pantallas para hacerlo. El manual público de C-24 es un texto largo por actor que cuesta recorrer. Ni el paciente ni el personal tienen ayuda contextual mientras usan el sistema. Además, la base local de desarrollo junta registros residuales de las pruebas `it-mysql` (`Limpieza MySQL …`, `Prestacion-…`, `Sillon MySQL …`, `mysql-le-…`), porque ese perfil usa la misma base, y el seed `dev` tiene nombres genéricos (`Laura Ejemplo`) que no sirven para una demo creíble (`CHANGES.md` §[C-26]).

**Motor del asistente** (lo que bloqueaba a C-26): se decide un asistente **por reglas**, sin modelo de lenguaje. Tiene preguntas frecuentes fijas y datos en vivo de endpoints de DentaFlow. No tiene costo, funciona sin servicios externos y no envía el texto del usuario a ningún lado (Ley 25.326).

## What Changes

- **Horarios y bloqueos (`/panel/horarios`)**, para el administrador: selector de profesional, franjas semanales por día ordenadas (lunes primero), alta y edición de franjas (`GET/POST /api/profesionales/{id}/horarios`, `PUT /api/horarios/{id}`), alta de bloqueos por profesional, sillón o consultorio (`POST /api/bloqueos`) y una tarjeta de alerta con los `turnosAfectados` que devuelve el backend.
- **Configuración clínica (`/panel/configuracion`)**, para el administrador: los parámetros del catálogo (`GET /api/parametros`, `PUT /api/parametros/{clave}`) con una explicación de cada uno, validación de rango o largo antes de enviar y el horizonte de días de la reserva en solo lectura.
- **Menú del panel**: dos entradas nuevas, visibles solo para el rol `administrador`.
- **Guía interactiva en `/manual`**: reemplaza el manual de texto plano por un simulador por rol. Tiene cuatro tarjetas (Paciente, Área de Recepción, Profesional y Administrador del Sistema) y, por rol, pasos con barra de progreso, la captura real de la pantalla con puntos de atención numerados y la explicación de qué hacer. Se puede cambiar de rol en cualquier momento. Las capturas de C-24 se reutilizan.
- **Asistente virtual (`AsistenteDentaFlow`)**: un botón flotante abajo a la derecha que se apila sobre el botón de WhatsApp sin taparlo, en modo claro y oscuro.
  - En `/`, `/reservar` y `/manual` es el **asistente del paciente**: chips de preguntas y respuestas con datos reales (prestaciones y duraciones, horario de atención, anticipación mínima, contacto) y pasos para reservar, confirmar, cancelar y reprogramar.
  - En `/panel/*` es el **asistente operativo**: resumen de los turnos del día (la misma consulta que el tablero) y accesos directos a cargar un turno o sobreturno, la lista de espera, los horarios y la guía.
- **Endpoint público nuevo `GET /api/publico/reglas-reserva`** (aditivo): devuelve `anticipacionMinimaHoras` y `diasMaximosConsulta`, sin datos personales. El asistente del paciente y la pantalla de configuración lo usan. Ningún contrato existente cambia.
- **Seed `dev` realista e idempotente**:
  - Limpia los residuos de las pruebas `it-mysql` en la base local.
  - Deja 6 prestaciones odontológicas reales, Dra. Laura Méndez, Dr. Martín Pereyra y Dra. Sofía Quiroga con lunes a viernes de 09:00 a 13:00 y de 14:00 a 18:00, y 2 sillones.
  - Carga 8 pacientes ficticios con turnos entre hoy y los próximos días hábiles (`confirmado`, `pendiente` y `asistio`), creados por el servicio transaccional de C-09, y 2 entradas activas en la lista de espera.
  - Nunca corre en `test` ni en `it-mysql`.

## Capabilities

### New Capabilities

- `configuracion-clinica-ui`: pantallas de administración de horarios, bloqueos y parámetros en el panel.
- `asistente-virtual`: asistente contextual por reglas para pacientes y personal, y reglas públicas de reserva.
- `seed-demo`: datos de demostración del perfil `dev` y limpieza de residuos de pruebas.

### Modified Capabilities

- `manual-publico`: el manual pasa a ser una guía interactiva por rol (simulador). Siguen siendo público, con datos ficticios y accesible.

## Impact

- **Frontend**: `features/configuracion/`, `features/asistente/`, `features/manual/`, `rutas.tsx`, `BarraDelPanel` y `BotonVolverArriba` (se apila sobre el asistente).
- **Backend**: un controlador público nuevo (`presentacion/publico/`) y el seed de demostración (`infraestructura/seed/`). Sin migraciones Flyway ni cambios de esquema.
- **Seguridad**: las pantallas nuevas son solo del administrador en la UI y en el backend (`@SoloAdministrador`, sin cambios). El endpoint nuevo es público y solo expone dos números de configuración.
- **Privacidad (Ley 25.326)**: el asistente no guarda ni envía lo que escribe el usuario y no muestra datos de pacientes en las rutas públicas. Los datos del seed son ficticios (`example.com`, DNI 30.000.xxx, teléfonos 5555).
- **Governance**: MEDIO.
