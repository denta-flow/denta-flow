# Design — C-22 `reintento-confirmacion`

## Context

- Governance **MEDIO**: se implementa con checkpoints y las decisiones se muestran al equipo en el PR (revisa Florencia).
- C-18 ya está en `main`. `EnviarRecordatorios` hace una pasada idempotente: lee los candidatos, por cada turno **reclama** la notificación en una transacción corta (la clave única `(turno_id, tipo)` frena a otra ejecución, o bloquea la fila existente y verifica que siga como se leyó), envía fuera de la transacción y registra el resultado en otra transacción corta. Un intento por ejecución, hasta 3; una falla permanente no se reintenta; una `en_curso` de más de 15 min se trata como fallida.
- `notificacion` (V014_1) tiene `CHECK (tipo IN ('confirmacion', 'recordatorio'))`, `tipo VARCHAR(20)` y guarda `enviada_en`.
- La agenda (`LecturaDeAgendaJpa`) proyecta `FilaDeAgenda` con una sola consulta JPQL con joins por id.
- `visual_design.mode = off` (design-system/README.md: `Mode: off`): no hay gate de mockups.

## Goals / Non-Goals

**Goals**: segundo aviso único por turno con las mismas garantías que el recordatorio de C-18; alerta derivada del estado ya guardado, sin tabla nueva; contratos aditivos; reutilizar el mecanismo de C-18 en lugar de copiarlo.

**Non-Goals**: más de un segundo aviso; alerta por otros canales (email a recepción, push); WhatsApp automático (RN-NO-04: recepción usa el enlace `wa.me` de C-21); marcar la alerta como "vista"; segundo aviso del email de confirmación de reserva de C-16 (solo se cuenta desde el recordatorio).

## Decisions

### D1. Qué es X y desde cuándo se cuenta (resuelve PA-08)
X = `reintento-confirmacion-horas`, contado desde `notificacion.enviada_en` del **recordatorio** (tipo `recordatorio`, estado `enviada`). Con los valores por defecto (recordatorio 24 h antes, X = 6 h) el segundo aviso sale ~18 h antes del turno.
- Por defecto 6 h, rango 1..72, provisorio. Si `antelación del recordatorio ≤ X`, el turno empieza antes de cumplirse X y nunca recibe el segundo aviso: comportamiento correcto y documentado, no se valida la combinación entre parámetros.
- Alternativa descartada: contar desde la reserva (`creado_en`). Un turno reservado con una semana de anticipación recibiría un segundo aviso antes que el primer recordatorio.

### D2. Tipo de notificación `reintento` y migración `V022_1`
- `TipoNotificacion.REINTENTO("reintento")` (el nombre largo `reintento_confirmacion` no entra en `VARCHAR(20)`). Una fila por turno gracias a la clave única existente `(turno_id, tipo)`.
- `V022_1__reintento_confirmacion.sql`:
  ```sql
  ALTER TABLE notificacion DROP CONSTRAINT ck_notificacion_tipo;
  ALTER TABLE notificacion ADD CONSTRAINT ck_notificacion_tipo
      CHECK (tipo IN ('confirmacion', 'recordatorio', 'reintento'));
  INSERT INTO parametro (clave, valor, provisorio) VALUES ('reintento-confirmacion-horas', '6', TRUE);
  ```
  `DROP CONSTRAINT` es válido en MySQL 8.0.19+ y en H2 `MODE=MySQL` (se verifica en los dos perfiles).
- `ClaveParametro.REINTENTO_CONFIRMACION_HORAS` (entero, "horas", 1..72) y `ParametrosDelConsultorio.plazoReintentoConfirmacion(): Duration`.

### D3. Un procesador de avisos compartido, no una copia
Se extrae de `EnviarRecordatorios` el bucle "reclamar → enviar → registrar" a un componente de aplicación `ProcesadorDeAvisosProgramados`, parametrizado por el `TipoNotificacion` y por cómo se arma el `MensajeEmail` (plantilla). `EnviarRecordatorios` y el nuevo `EnviarReintentosDeConfirmacion` solo difieren en la consulta de candidatos y en la plantilla.
- Primero se mueve el código sin cambiar comportamiento con los tests de C-18 en verde (refactor), y recién después se agrega el reintento.
- Alternativa descartada: duplicar `EnviarRecordatorios`. Son ~150 líneas de manejo de concurrencia que tendrían que mantenerse igual en dos lugares.
- En el reclamo del segundo aviso se vuelve a comprobar, dentro de la transacción, que el turno siga `pendiente`, que no haya empezado y que el paciente pueda recibir emails; si no, se registra `omitida` (igual que C-18).

### D4. Candidatos al segundo aviso (lectura, sin bloqueos)
```
FROM Turno t
JOIN Paciente p ON p.id = t.pacienteId
JOIN Notificacion r ON r.turnoId = t.id AND r.tipo = RECORDATORIO AND r.estado = ENVIADA
LEFT JOIN Notificacion n ON n.turnoId = t.id AND n.tipo = REINTENTO
WHERE t.estado = PENDIENTE AND t.inicio > :ahora
  AND r.enviadaEn <= :limite                 -- limite = ahora - X, calculado en Java
  AND p.anonimizadoEn IS NULL
  AND (n.id IS NULL OR (n.estado IN (FALLIDA, EN_CURSO) AND n.intentos < 3))
ORDER BY t.inicio, t.id
```
Devuelve el mismo `CandidatoARecordatorio` de C-18 (se mantiene el nombre del record para no tocar C-18). El filtro fino de reintento (`PoliticaDeRecordatorio.puedeReintentar`) se reutiliza tal cual. La regla "pasaron X horas" vive en Java puro en `dominio.notificaciones.PoliticaDeReintentoDeConfirmacion.limite(ahora, plazo)` para testearla sin Spring.

### D5. Plantilla del segundo aviso
`PlantillaReintentoConfirmacion` en `aplicacion.notificaciones`, mismos datos que `PlantillaRecordatorio` (`DatosDelEmail`): asunto "Tu turno sigue sin confirmar", cuerpo con fecha y hora en `America/Argentina/Buenos_Aires`, prestación, profesional y los enlaces de C-14. Sin DNI.

### D6. Disparo: misma tarea, resumen ampliado
- Un servicio de aplicación `EjecutarAvisosProgramados` (lo usan el controller y el programador) llama primero a `EnviarRecordatorios` y después a `EnviarReintentosDeConfirmacion`, en ese orden; `POST /api/tareas/recordatorios` lo invoca. Responde `ResumenDeTareaDeAvisos(seleccionados, enviados, fallidos, omitidos, reintentos: ResumenDeEjecucion)`: los cuatro campos de C-18 siguen en el primer nivel, así nadie que ya lo lea se rompe.
- Si la pasada de reintentos lanza una excepción inesperada, se loguea (solo el tipo) y se responde con `reintentos` vacío: los recordatorios ya enviados no se deshacen porque cada uno se registró en su propia transacción.
- `ProgramadorDeRecordatorios` llama a las dos pasadas con el mismo manejo de errores.
- Alternativa descartada: un endpoint nuevo `/api/tareas/reintentos`. Obliga a C-19 a configurar un segundo cron.

### D7. Alerta en la agenda: derivada, sin estado nuevo
- `LecturaDeAgendaJpa` suma `LEFT JOIN Notificacion nr ON nr.turnoId = t.id AND nr.tipo = REINTENTO` y proyecta `nr.estado` (nullable) en `FilaDeAgenda`. Una fila por turno como máximo gracias a la clave única: no duplica resultados.
- `FilaDeAgenda.sinConfirmar()` = `estado == PENDIENTE && estadoReintento != null && estadoReintento != OMITIDA`. `en_curso` cuenta como alerta (el aviso ya se disparó).
- `TurnoDeAgendaRespuesta` suma `boolean sinConfirmar`. La autorización por rol no cambia: el profesional sigue viendo solo sus turnos.
- Alternativa descartada: calcular la alerta con `recordatorio.enviada_en + X <= ahora`. Haría que la agenda lea parámetros y mostraría alertas aunque el segundo aviso nunca se haya procesado (cron caído), contradiciendo el texto "se reenvió el aviso".

### D8. Frontend
- `TurnoDeAgenda.sinConfirmar: boolean` en `features/agenda/api.ts`.
- `TarjetaDeTurno` muestra, si `sinConfirmar`, un indicador con ícono `aria-hidden` y el texto "Sin confirmar: se reenvió el aviso" (visible, no solo `aria-label`), con colores de advertencia del Tailwind existente que cumplan AA. Aplica en vista diaria y semanal porque ambas usan la tarjeta.
- No se agrega polling nuevo: la alerta aparece o desaparece con la próxima consulta de TanStack Query (foco/invalidación existentes).

### D9. Tests
- Dominio: `PoliticaDeReintentoDeConfirmacion` (borde exacto de X).
- Aplicación con H2: los escenarios de la spec (X cumplido o no, confirmado, cancelado, empezado, recordatorio fallido u omitido, anonimizado, dos ejecuciones seguidas, falla y reintento, tope).
- `@Tag("mysql")` en `it-mysql`: dos ejecuciones simultáneas → un solo segundo aviso (copia del test de concurrencia de C-18).
- `@WebMvcTest` de `TareasController` (resumen ampliado, 401) y de la agenda (`sinConfirmar`, RBAC del profesional).
- Migración: catálogo y base con ocho filas; inserción de `tipo = 'reintento'` aceptada y de un tipo desconocido rechazada.
- Vitest: `TarjetaDeTurno` con y sin alerta, y que la alerta se lea como texto.

## Risks / Trade-offs

- [El refactor de D3 rompe C-18] → se hace en un paso aparte, sin cambiar comportamiento, y solo se avanza con todos los tests de C-18 en verde (incluido el `@Tag("mysql")`).
- [Caída entre el SMTP y la marca `enviada`] → mismo riesgo aceptado en C-18: puede salir un segundo aviso duplicado tras 15 min.
- [`antelación del recordatorio ≤ X` deja sin segundo aviso] → documentado en la descripción del parámetro; se puede validar la combinación más adelante sin cambiar el modelo.
- [Un turno pendiente cuyo recordatorio falló no genera alerta] → fuera de alcance; recepción ya ve el estado `Pendiente`. Se anota para una versión siguiente.
- [`DROP CONSTRAINT` en MySQL < 8.0.19] → el proyecto exige MySQL 8 y el test `it-mysql` lo cubre; el proveedor de C-19 debe ser 8.0.19 o superior.

## Migration Plan

1. Refactor del procesador (D3) con C-18 en verde.
2. `V022_1`, parámetro y lectura tipada.
3. Pasada de reintentos, plantilla, resumen ampliado y programador.
4. Agenda backend (`sinConfirmar`) y frontend.
5. Despliegue: no hace falta configurar nada en Render ni en el cron. Rollback: revertir el PR; la fila del parámetro y las notificaciones `reintento` quedan inofensivas, o se borran con una migración nueva (nunca editando `V022_1`).

## UI Mockups

- Design system revision: no aplica
- Decision: no (project policy) — 2026-11-28. `visual_design.mode = off`.
