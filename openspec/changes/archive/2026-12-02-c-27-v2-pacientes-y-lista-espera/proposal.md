# Proposal — C-27 `v2-pacientes-y-lista-espera`

## Why

El panel no tiene un lugar para consultar a los pacientes registrados. Para saber cuántas veces vino alguien, si faltó o qué turnos tiene, recepción recorre la agenda semana por semana. Para agendarle un turno o sumarlo a la lista de espera, tiene que recordar y volver a escribir su DNI. Hoy la API solo busca por DNI exacto (`POST /api/pacientes/busqueda`, C-12) y no lista pacientes.

La pantalla de lista de espera (C-20, US-030) también tiene problemas de uso:
- el selector de profesional ofrece a todos los profesionales, aunque no realicen la prestación elegida (el backend rechaza el alta recién al guardar);
- las horas son campos libres de 24 h, que permiten franjas sin sentido como `17:30` a `00:00`;
- no explica que la oferta al paciente sale sola por email cuando se libera un turno compatible;
- no permite avisarle por WhatsApp (RN-NO-04) a un paciente con una oferta en curso.

Este change entra a `CHANGES.md` como **C-27**. Los changes de la fase 6 que estaban pendientes se corren un número: Brevo SMTP y WhatsApp pasan a **C-28** (`v2-email-real-y-whatsapp`), y la organización de GitHub con el despliegue en la nube pasa a **C-29** (`v2-org-y-despliegue-nube`).

## What Changes

- **Sección Pacientes (`/panel/pacientes`)** para administrador, recepción y profesional:
  - una tabla con buscador por nombre, apellido, DNI o email, contador de resultados y paginación;
  - por fila, la acción "Ver ficha e historial": un panel lateral con los datos de contacto, el resumen de asistencia (asistidos, pendientes, cancelados y ausencias) y la cronología de sus turnos;
  - por fila, "Agendar turno" y "A lista de espera" (solo administrador y recepción), que abren esas pantallas con el paciente ya cargado;
  - la edición del contacto (nombre, apellido, teléfono y email) para administrador y recepción.
  - No es una ficha clínica: no incluye diagnósticos ni tratamientos (RN-PR-02, Ley 26.529 fuera de alcance).
- **API de pacientes para el panel**. Son endpoints nuevos y aditivos; ningún contrato existente cambia.
  - `POST /api/pacientes/consulta`: búsqueda paginada. El texto viaja en el cuerpo y nunca en la URL, como el DNI en C-12 (Ley 25.326, RN-PR-03).
  - `GET /api/pacientes/{id}`: ficha con contacto y resumen de asistencia.
  - `GET /api/pacientes/{id}/turnos`: historial de turnos.
  - `PUT /api/pacientes/{id}`: edición del contacto, solo administrador y recepción.
  - El rol profesional solo ve a los pacientes con turnos suyos, y solo esos turnos (la misma regla de "propios" que la agenda, C-11).
- **Precarga por `?paciente=<id>`** en `/panel/agenda/nuevo-turno` y `/panel/lista-espera`. Es el id interno, no el DNI, para no dejar un dato personal en la URL, el historial ni los logs. Se acordó así con el equipo en lugar de `?dni=`.
- **Lista de espera**:
  - el selector de profesional muestra "Cualquier profesional" y solo los profesionales activos que realizan la prestación elegida; si cambia la prestación, se resetea;
  - la franja se elige con selectores cada 30 minutos entre `08:00` y `20:00` y con los atajos "Todo el día", "Mañana (09:00–13:00)" y "Tarde (14:00–18:00)";
  - el frontend y el backend exigen que `horaHasta` sea mayor que `horaDesde` (el dominio ya lo validaba);
  - un aviso plegable explica la oferta automática por email;
  - las entradas `Ofrecida` tienen un botón de WhatsApp (`GET /api/lista-espera/{id}/whatsapp`, nuevo) con un mensaje prellenado sin token ni enlace de aceptación.
- **Formulario de lista de espera** con React Hook Form + Zod, como pide `CLAUDE.md`.

## Capabilities

### New Capabilities

- `panel-pacientes`: listado, ficha con historial de turnos y edición de contacto de pacientes en el panel interno, con alcance por rol.

### Modified Capabilities

- `lista-de-espera`: profesionales filtrados por prestación, franja horaria clínica, aviso del flujo automático, WhatsApp de la oferta y precarga del paciente. Solo se agregan requisitos.
- `carga-manual-turnos`: precarga del paciente por id desde la sección Pacientes. Solo se agrega un requisito.
- `autorizacion-por-rol`: el menú del panel suma "Pacientes" para los tres roles (y lista las secciones que agregaron C-20 y C-26).

## Impact

- **Backend**:
  - `presentacion/pacientes/` (controlador del panel y DTOs);
  - `aplicacion/pacientes/` (consulta, ficha y edición);
  - `infraestructura/persistencia/pacientes/` (lectura JPQL);
  - `presentacion/listaespera/` y `aplicacion/notificaciones/` (WhatsApp de la oferta).
  - Sin migraciones Flyway ni cambios de esquema. Los turnos no se escriben: las consultas son de solo lectura (RN-GL-02).
- **Frontend**:
  - `features/pacientes/` (nuevo);
  - `features/lista-espera/` (formulario y WhatsApp);
  - `features/agenda/CargaDeTurnoPage.tsx` (precarga);
  - `BarraDelPanel` y `rutas.tsx`.
- **Docs**: `CHANGES.md` (C-27 nuevo; C-27 y C-28 anteriores corridos a C-28 y C-29) y `CLAUDE.md` (contador de changes).
