# Modelo de Datos

> Modelo **conceptual propuesto** derivado de las reglas de negocio de discovery. No hay modelo previo en las fuentes; nombres orientativos (supuesto SU-04). Motor y tipos según DD-09 (MySQL 8, compatible con H2 `MODE=MySQL`).

## Dominios

- **Configuración del consultorio**: profesionales, sillones/boxes, prestaciones, horarios, bloqueos, parámetros.
- **Agenda**: turnos, estados, sobreturnos, lista de espera.
- **Pacientes**: datos mínimos de contacto (sin ficha clínica en el MVP).
- **Historia clínica (v2, C-28)**: antecedentes y evoluciones odontológicas por paciente, versionadas (Ley 26.529).
- **Seguridad y auditoría**: usuarios, roles, registro de cambios, consentimiento de privacidad.
- **Notificaciones**: recordatorios y confirmaciones.

## ERD (descripción textual)

```
Profesional 1---N HorarioAtencion
Profesional 1---N Bloqueo            (Bloqueo puede ser de profesional, de sillón o general)
Sillon      1---N Bloqueo
Profesional N---M Prestacion         (qué prestaciones realiza cada profesional)
Prestacion  1---N Turno
Profesional 1---N Turno
Sillon      1---N Turno
Paciente    1---N Turno
Turno       1---N TurnoHistorial     (auditoría: quién, cuándo, qué cambió)
Turno       1---N Notificacion
Paciente    1---N ListaEspera N---1 Prestacion (y opcionalmente Profesional)
Usuario     N---1 Rol ; Usuario 0..1---1 Profesional
```

## Entidades

### Profesional
- id, nombre, apellido, matrícula (opcional), email, activo.
- Relaciones: N:M con Prestacion; 1:N con HorarioAtencion, Bloqueo, Turno; 0..1 con Usuario.

### Sillon (box)
- id, nombre/identificador (p. ej. "Sillón 1"), activo.
- Relaciones: 1:N con Turno y Bloqueo.

### Prestacion
- id, nombre, **duracion_minutos**, activa.
- La duración del turno la define la prestación (RN-TU-03).

### HorarioAtencion
- id, profesional_id, día de la semana, hora_inicio, hora_fin.
- Constraint: sin rangos superpuestos para un mismo profesional y día.

### Bloqueo
- id, ámbito (profesional | sillón | consultorio), profesional_id/sillon_id (según ámbito), inicio, fin, motivo (vacaciones, feriado, ausencia).

### Paciente
- id, nombre, apellido, **dni**, **telefono**, email (necesario para recordatorios por email), fecha de consentimiento del aviso de privacidad.
- Identificación sin cuenta: DNI + teléfono. Unicidad por DNI es un supuesto (SU-03).

### Turno
- id, paciente_id, profesional_id, sillon_id, prestacion_id, inicio, fin (= inicio + duración de la prestación), estado, origen (online | recepción), es_sobreturno (bool), creado_por, creado_en, token de acceso/confirmación del paciente.
- Estados: `pendiente`, `confirmado`, `cancelado`, `asistio`, `ausente`, `ausente_con_aviso` (RN-TU-05).
- Constraints:
  - Sin solapamiento de rangos [inicio, fin) por `profesional_id` entre turnos activos (no cancelados), salvo `es_sobreturno = true`.
  - Idem por `sillon_id`.
  - La garantía es **a nivel de transacción**, no solo en la UI (DD-09): la creación o el cambio de un turno bloquea con `SELECT ... FOR UPDATE` la fila del profesional y después la del sillón (siempre en ese orden), verifica el solapamiento leyendo el último estado confirmado y recién entonces escribe. Toda escritura de turnos pasa por ese servicio (C-09).
- Estado inicial: el turno online nace `pendiente` y pasa a `confirmado` con el enlace del email (PA-10); el de recepción, según el flujo de carga manual.
- Asignación en la reserva online: el paciente elige un profesional o "cualquiera / primero disponible" (PA-05); el sistema asigna después el primer sillón libre en ese rango (PA-06). El paciente nunca elige sillón.
- Índices relevantes: (profesional_id, estado, inicio, fin), (sillon_id, estado, inicio, fin), (paciente_id), (estado, inicio).
- Tipos (DD-09): PK `BIGINT AUTO_INCREMENT`; inicio y fin `DATETIME(6)` en UTC; estado `VARCHAR` + `CHECK`.

### TurnoHistorial (auditoría)
- id, turno_id, usuario_id o actor (paciente/sistema), fecha-hora, acción, valores anterior/nuevo.
- Cumple RN-AU-01 (todo cambio registra quién y cuándo).

### Notificacion
- id, turno_id, tipo (recordatorio | confirmación | reintento), canal (email), enviada_en, estado de envío.

### ListaEspera (diferenciador)
- id, paciente_id, prestacion_id, profesional_id (opcional), rango deseado, estado (activa | ofrecida | atendida | vencida).

### FichaClinica (v2, C-28)
- paciente_id (PK y FK), alergias, medicacion_actual, antecedentes_medicos, observaciones_generales (todos opcionales), actualizado_por (profesional), actualizado_en. Cada cambio guarda la versión anterior en `fichas_clinicas_versiones`.

### EvolucionClinica (v2, C-28)
- id, paciente_id, profesional_id (autor), turno_id (opcional, un turno `asistio` del mismo paciente y profesional), fecha_atencion, pieza_dental (FDI 11–48 o `general`), diagnostico, tratamiento_realizado, indicaciones_postoperatorias, observaciones, creado_en, actualizado_en. No se borra: cada edición guarda la versión anterior en `evoluciones_clinicas_versiones`.

### Usuario / Rol
- Usuario: id, email, credencial (hash), rol, profesional_id (opcional), activo, credencial_cambiada_en (v2, C-29: los tokens de sesión emitidos antes dejan de valer), email_verificado (v2, C-32: sin verificar no ingresa), token_verificacion_email (SHA-256 del token del enlace de verificación pendiente, único; el token nunca se guarda) y token_verificacion_expira_en (24 horas). Un cambio de email lo deja pendiente y también actualiza credencial_cambiada_en.
- Rol: `administrador`, `recepcion`, `profesional`.

### TokenRecuperacionContrasena (v2, C-29)
- id, usuario_id, token_hash (SHA-256 del token del enlace, único; el token nunca se guarda), expira_en (60 minutos), usado_en (un solo uso; un pedido nuevo invalida los anteriores), creado_en.

### SolicitudDeAcceso (v2, C-29)
- id, nombre, email, credencial_hash (hash de la contraseña elegida), rol_solicitado (`recepcion` o `profesional`), estado (`pendiente`, `aprobada`, `rechazada`), creada_en, resuelta_en, resuelta_por (administrador). No es un usuario: al aprobarla se crea el usuario con las reglas del alta.

## Seed data inicial

- Un usuario administrador inicial, con el email ya verificado (C-32).
- Roles: administrador, recepción, profesional.
- Parámetros de configuración: anticipación mínima de cancelación/reprogramación (24 h por defecto, ajustable a 0 h para la demo; PA-04, DD-12), textos del aviso de privacidad.
- Datos de ejemplo para desarrollo/demo: 2-3 profesionales, 2-3 sillones, 4-5 prestaciones con duraciones distintas, horarios de atención.
