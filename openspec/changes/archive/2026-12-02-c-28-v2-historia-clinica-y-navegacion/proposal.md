# Proposal — C-28 `v2-historia-clinica-y-navegacion`

## Why

El consultorio no tiene dónde registrar la atención odontológica. Hoy el profesional anota alergias, medicación, diagnósticos y tratamientos en papel o en otra herramienta, aunque DentaFlow ya sabe a quién atendió (turnos en `asistio`, C-10) y tiene la sección Pacientes (C-27). La KB dejó la ficha clínica fuera del MVP (DD-01, RN-PR-02) porque exige cumplir la Ley 26.529 de derechos del paciente; en la fase 6 (v2) se incorpora.

Además, la barra lateral del panel creció a diez ítems en una lista plana (C-20, C-26 y C-27) y cuesta encontrar cada sección.

Este change entra a `CHANGES.md` como **C-28**. Los pendientes de la fase 6 se corren un número: Brevo SMTP y WhatsApp pasan a **C-29** (`v2-email-real-y-whatsapp`) y la organización de GitHub con el despliegue en la nube pasa a **C-30** (`v2-org-y-despliegue-nube`). Ninguno de los dos se había empezado.

## What Changes

- **Esquema** (`V028_1__historia_clinica_odontologica.sql`, MySQL 8 y H2 `MODE=MySQL`):
  - `fichas_clinicas`: antecedentes del paciente (una fila por paciente);
  - `evoluciones_clinicas`: una fila por atención, con pieza dental FDI y turno atendido opcional;
  - `evoluciones_clinicas_versiones` y `fichas_clinicas_versiones`: copia solo-inserción del contenido anterior a cada edición. Así la historia clínica queda íntegra e inalterable (Ley 26.529, art. 18): editar no borra lo que estaba escrito. Lo eligió el equipo el 2026-12-02.
- **API nueva y aditiva** bajo `/api/pacientes/{id}/historia-clinica`:
  - `GET`: antecedentes, evoluciones del más reciente al más antiguo (con profesional, si fue editada y si el usuario puede editarla) y los turnos atendidos por el profesional para vincular;
  - `PUT .../antecedentes`: crea o actualiza los antecedentes;
  - `POST .../evoluciones`: registra una evolución;
  - `PUT .../evoluciones/{evolucionId}`: edita una evolución propia y guarda la versión anterior;
  - `GET .../evoluciones/{evolucionId}/versiones`: versiones anteriores de una evolución.
- **Autorización clínica** (Ley 25.326 y Ley 26.529):
  - recepción: 403 en todos los endpoints;
  - administrador: solo lectura (auditoría); 403 al escribir;
  - profesional: lee la historia de sus pacientes (con al menos un turno suyo); escribe solo si atendió al paciente (un turno suyo en `asistio`); edita solo sus propias evoluciones.
  - Un paciente dado de baja (anonimizado, C-15) conserva su historia clínica por la obligación legal de guardarla, pero queda bloqueada: el panel responde 404. Lo eligió el equipo el 2026-12-02.
  - Los textos clínicos nunca van a los logs; solo se registran ids de accesos y escrituras.
- **Frontend**:
  - en `/panel/pacientes`, el botón "Historia clínica" por fila y una pestaña "Historia clínica" en el panel lateral, para profesional y administrador (oculta para recepción);
  - antecedentes con alerta visual de alergias y "Editar antecedentes";
  - evoluciones con "+ Nueva evolución", pieza dental FDI (11 a 48 o "General / Arcada completa"), turno atendido opcional, diagnóstico, tratamiento, indicaciones y comentarios; listado con badges, "Editar" en las propias y el historial de versiones;
  - en la agenda, el acceso "Historia clínica" en los turnos `Asistió` para el profesional (`/panel/pacientes?paciente=<id>&vista=historia-clinica`). La agenda suma `paciente.id` a cada turno (campo aditivo).
- **Barra lateral agrupada**: "Gestión diaria", "Clínica y equipo" y "Ayuda", con subtítulos y separadores. Se ocultan los grupos sin ítems para el rol. "Pacientes" cambia de ícono y "Manual" pasa a llamarse "Guía interactiva" (el mismo nombre del acceso del panel, C-26), con ícono de libro abierto.
- **Seed `dev`**: antecedentes y evoluciones ficticias en los pacientes atendidos de demostración. Además, el usuario `profesional@dentaflow.local`, vinculado a la Dra. Laura Méndez, solo si existe `APP_SEED_PROFESIONAL_PASSWORD` en el entorno (nunca una contraseña en el repo). Lo eligió el equipo el 2026-12-02.

## Capabilities

### New Capabilities

- `historia-clinica`: antecedentes y evoluciones odontológicas por paciente, con versiones, autorización clínica por rol y pantalla en la sección Pacientes.

### Modified Capabilities

- `autorizacion-por-rol`: el menú del panel se agrupa en tres secciones y "Manual" pasa a "Guía interactiva".
- `panel-pacientes`: la sección suma el acceso a la historia clínica y la apertura directa por `?paciente=<id>&vista=historia-clinica`.
- `agenda-interna`: los turnos incluyen el id del paciente y el acceso a la historia clínica para el profesional.
- `seed-demo`: historia clínica de demostración y usuario profesional opcional.

## Impact

- **Backend**:
  - `dominio/historiaclinica/` (nuevo, Java puro);
  - `aplicacion/historiaclinica/` (servicio y lecturas);
  - `infraestructura/persistencia/historiaclinica/` y `META-INF/orm/historiaclinica.xml`;
  - `presentacion/historiaclinica/` (controlador y DTOs);
  - guardas nuevas `@ProfesionalOAdministrador` y `@SoloProfesional`;
  - `FilaDeAgenda` y `TurnoDeAgendaRespuesta` (campo `paciente.id`);
  - `SeedEscenarioDemo` y un seed nuevo del usuario profesional.
  - Una migración nueva (`V028_1`). Ninguna migración mergeada se edita. Los turnos no se escriben (RN-GL-02).
- **Frontend**: `features/historia-clinica/` (nuevo), `features/pacientes/`, `features/agenda/TarjetaDeTurno.tsx` y `features/auth/BarraDelPanel.tsx`.
- **Docs**: `CHANGES.md` (C-28 nuevo; C-28 y C-29 anteriores corridos a C-29 y C-30), `CLAUDE.md` y la KB (alcance, modelo de datos, RN-PR-02 y RBAC).
