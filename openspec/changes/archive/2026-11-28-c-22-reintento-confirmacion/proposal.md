# Proposal — C-22 `reintento-confirmacion`

## Why

Con C-18 el paciente recibe **un** recordatorio por email antes de su turno, pero si no lo abre o no responde, el turno sigue `pendiente` sin que nadie se entere hasta el día de la cita. US-033 y RN-NO-03 (diferenciador, `CHANGES.md` C-22) piden reenviar el aviso cuando el paciente no confirma en X horas y avisar a recepción en la agenda para que actúe a tiempo (por ejemplo, con el enlace `wa.me` de C-21). Cierra el paso 4 del Flujo 2.

## What Changes

- Nuevo parámetro `reintento-confirmacion-horas` (entero, 1 a 72 h, **6 h** por defecto, provisorio): X horas contadas desde que se **envió** el recordatorio de C-18. PA-08 queda resuelta como "parametrizable, 6 h hasta que el consultorio lo confirme".
- Segundo aviso por email (`reintento`): una sola vez por turno, solo para turnos `pendiente` que todavía no empezaron, de pacientes no anonimizados, cuyo recordatorio se envió hace X horas o más. Usa el mismo reclamo idempotente, los mismos 3 intentos y las mismas reglas de falla permanente que el recordatorio de C-18.
- El disparo existente `POST /api/tareas/recordatorios` (cron externo y programador local) ejecuta también la pasada de reintentos; la respuesta suma el resumen `reintentos` (cambio aditivo, el cron de C-19 no cambia).
- La agenda (`GET /api/agenda/turnos`) agrega `sinConfirmar` por turno: verdadero mientras el turno siga `pendiente` y ya se haya disparado su segundo aviso (enviado o fallido). La tarjeta del turno lo muestra con texto ("Sin confirmar: se reenvió el aviso"), no solo con color.
- Migración `V022_1`: amplía el `CHECK` de `notificacion.tipo` con `reintento` e inserta el parámetro.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `recordatorios-turnos`: se agregan el segundo aviso de confirmación (selección, unicidad, fallos) y el resumen de reintentos en el disparo `POST /api/tareas/recordatorios`.
- `parametros-consultorio`: el catálogo suma `reintento-confirmacion-horas` (ocho parámetros), con su rango, su valor por defecto y su lectura tipada.
- `agenda-interna`: cada turno trae `sinConfirmar` y la pantalla lo muestra en texto.

## Impact

- **Backend**: `dominio/notificaciones` (`TipoNotificacion.REINTENTO`, `PoliticaDeReintentoDeConfirmacion`), `dominio/configuracion/ClaveParametro`, `aplicacion/notificaciones` (nuevo caso de uso `EnviarReintentosDeConfirmacion`, plantilla del segundo aviso), `presentacion/tareas` (resumen ampliado), `aplicacion/agenda` + `presentacion/agenda` (campo `sinConfirmar`), `infraestructura/scheduler` (el programador llama a las dos pasadas), migración `V022_1__reintento_confirmacion.sql`.
- **Frontend**: `frontend/src/features/agenda/` (`api.ts`, `TarjetaDeTurno.tsx` y sus tests).
- **Contratos**: respuesta de `/api/tareas/recordatorios` y de `/api/agenda/turnos` con campos nuevos (aditivos, no rompen a nadie). El test "Catálogo y base coinciden" pasa a esperar ocho filas.
- **Sin dependencias nuevas**, sin Docker ni Testcontainers. Governance MEDIO: implementar con checkpoints.
