# Design — C-28 `v2-historia-clinica-y-navegacion`

## Context

- La sección Pacientes (C-27) ya resuelve la visibilidad: `LecturaDePacientes.esVisible(pacienteId, profesionalId)` excluye a los anonimizados y, para el profesional, exige un turno suyo.
- La asistencia (`asistio`, C-10) es la evidencia de que un profesional atendió a un paciente.
- El dominio no importa Spring ni JPA (`DominioSinFrameworksTest`); el mapeo va en `META-INF/orm/*.xml`.
- Las guardas de rol son anotaciones `@PreAuthorize` en `infraestructura/seguridad/guardas/`.
- La agenda (C-11) devuelve el paciente solo con nombre y apellido.

## Goals / Non-Goals

**Goals**
- Historia clínica odontológica por paciente: antecedentes y evoluciones, íntegra e inalterable.
- Autorización clínica por rol verificada en el backend.
- Pantalla para el profesional en la sección Pacientes y acceso desde la agenda.
- Barra lateral agrupada.
- Datos de demostración clínicos en `dev`.

**Non-Goals**
- Odontograma gráfico, imágenes, adjuntos o firma digital.
- Borrar evoluciones (la historia clínica no se borra).
- Exportar la historia clínica al paciente (derecho de acceso de la Ley 26.529, art. 14): queda para un change posterior.
- Cambiar la anonimización de C-15.

## Decisions

### D1. Esquema en cuatro tablas
- `fichas_clinicas (paciente_id PK/FK, alergias, medicacion_actual, antecedentes_medicos, observaciones_generales, actualizado_por_profesional_id FK, actualizado_en)`.
- `evoluciones_clinicas (id, paciente_id FK, profesional_id FK, turno_id FK NULL, fecha_atencion DATE, pieza_dental, diagnostico, tratamiento_realizado, indicaciones_postoperatorias, observaciones, creado_en, actualizado_en)`, con índice `(paciente_id, fecha_atencion)`.
- `evoluciones_clinicas_versiones` y `fichas_clinicas_versiones`: copia del contenido **anterior** a cada edición, con quién lo había escrito y cuándo se reemplazó.
- Nombres en plural, como los pidió el equipo (las tablas anteriores están en singular).
- `pieza_dental` es `VARCHAR(10)` con un `CHECK` de los 32 códigos FDI permanentes y `general`.
- Textos: alergias y medicación hasta 1000 caracteres; los demás, hasta 2000.
- Instantes en `DATETIME(6)` UTC; `fecha_atencion` es la fecha local del consultorio.

### D2. Editar con versiones (Ley 26.529, art. 18)
- **Decisión:** `PUT` de una evolución o de los antecedentes guarda primero una fila en la tabla de versiones con el contenido anterior y después actualiza. Las tablas de versiones son solo-inserción. Lo eligió el equipo el 2026-12-02.
- **Motivo:** la historia clínica debe ser íntegra e inalterable; una corrección no puede borrar lo escrito.
- **En la API:** cada evolución informa `editada` y `versiones`; `GET .../versiones` devuelve las anteriores del más reciente al más antiguo.
- **Alternativas descartadas:** sobrescribir (no deja rastro) y enmiendas sin `PUT` (cambia el contrato pedido).

### D3. Autorización
- **Guardas:** `@ProfesionalOAdministrador` en los `GET` y `@SoloProfesional` en `POST` y `PUT`. Recepción recibe 403 en todo y el administrador, 403 al escribir.
- **Visibilidad:** la de C-27. Un paciente inexistente, anonimizado o sin turnos del profesional responde 404 (no confirma que existe).
- **Escritura:** el profesional debe haber atendido al paciente (un turno suyo en `asistio`); si no, 403 "Solo puede escribir en la historia clínica quien atendió al paciente".
- **Edición de una evolución:** solo su autor; otro colega recibe 403.
- **Usuario profesional sin profesional vinculado:** 403 (el dominio no lo permite, pero se cubre).

### D4. Paciente dado de baja
- **Decisión:** la anonimización de C-15 no cambia. La historia clínica se conserva por la obligación legal de guardarla (Ley 26.529, art. 18: diez años como mínimo) y el panel deja de mostrarla: 404 como cualquier paciente no visible. Lo eligió el equipo el 2026-12-02.
- **Alternativa descartada:** impedir la baja si hay historia clínica (cambia C-15).

### D5. Turno vinculado
- **Validación:** si llega `turnoId`, el turno debe ser del paciente, del profesional que escribe y estar en `asistio`; si no, 400.
- **Fecha de atención:** obligatoria y no futura. Si hay turno, debe coincidir con su fecha local; si no, 400.
- **Turnos atendidos:** el `GET` devuelve los turnos `asistio` del profesional con ese paciente (vacío para el administrador), para el selector.
- Solo se leen turnos; nunca se escriben (RN-GL-02).

### D6. Datos fuera de los logs
- Se registran solo ids: "Historia clínica del paciente {} consultada por el usuario {}", y lo mismo para las escrituras.
- Los mensajes de validación nunca repiten el texto clínico recibido.
- Las respuestas llevan `Cache-Control: no-store`.

### D7. Pantalla
- **Componentes:** `features/historia-clinica/` (API, pestaña, formularios con React Hook Form + Zod y catálogo FDI).
- **Panel lateral de C-27:** suma pestañas ("Ficha e historial" e "Historia clínica") con `role="tablist"`. La pestaña clínica solo existe para profesional y administrador.
- **Acceso directo:** el botón "Historia clínica" de cada fila abre el panel en esa pestaña. `/panel/pacientes?paciente=<id>&vista=historia-clinica` abre lo mismo leyendo la ficha por id.
- **Alergias:** si están registradas, una alerta (`role="alert"`) en rojo accesible en claro y oscuro, arriba de todo.
- **Administrador:** ve un aviso de "solo lectura (auditoría)" y ningún botón de escritura.

### D8. Agenda
- `FilaDeAgenda` suma `pacienteId` al final, con un constructor secundario que conserva la firma anterior, y la respuesta suma `paciente.id`. El campo es aditivo.
- `TarjetaDeTurno` muestra "Historia clínica" en los turnos `asistio` solo para el profesional.

### D9. Barra lateral
- **Grupos:** cada sección declara su grupo; se dibuja un `<div role="group" aria-labelledby>` por grupo con un subtítulo en mayúsculas y un separador sutil entre grupos. Un grupo sin secciones para el rol no se dibuja.
- **Lo que se conserva:** el `nav aria-label="Secciones del panel"`, el id del menú móvil, los enlaces y su estado actual.
- **"Manual" pasa a "Guía interactiva":** coincide con el acceso del panel (C-26) y con el pedido del equipo.

### D10. Seed
- **Escenario de demostración:** un componente propio, `SeedHistoriaClinicaDemo` (`@Order(4)`, después de `SeedEscenarioDemo` y `SeedProfesionalDemo`), siembra la historia clínica de forma idempotente (solo si el paciente no tiene ficha). Usa los turnos `asistio` de los pacientes de demostración, vincula cada evolución a su turno y la atribuye al profesional que lo atendió. Separarlo mantiene `SeedEscenarioDemo` acotado a la agenda.
- **Usuario profesional:** `SeedProfesionalDemo` crea `profesional@dentaflow.local`, vinculado a Laura Méndez, con `APP_SEED_PROFESIONAL_PASSWORD`. No lo crea si falta la variable, si el usuario ya existe o si Laura ya tiene un usuario. Nunca escribe la contraseña en el log.
- **Turnos para la demo:** Laura atiende a Lucía Fernández el día anterior en el escenario actual. Se suma un turno `asistio` de Laura con Valentina Romero, para que el profesional de demostración vea dos historias.

### D11. Numeración
- C-28 nuevo; los pendientes C-28 y C-29 pasan a C-29 y C-30.
- Los changes fuera del roadmap empiezan en C-31.

## Risks / Trade-offs

- **Datos de salud (dato sensible, Ley 25.326, art. 2):** el riesgo es alto. Lo mitigan la autorización en el backend, la ausencia de logs con contenido, el `no-store`, los tests de cada rol y la versión solo-inserción.
- **Versiones solo-inserción:** las tablas crecen, aunque el volumen esperado es bajo para un consultorio chico.
- **Renombrar "Manual":** los tests y la spec del menú cambian. El acceso público `/manual` no cambia.

## UI Mockups

- Design system revision: 1 (C-25).
- Decision: no (project policy), 2026-12-02.
- Mockups: —
- Approval: —
- Preview: rendered (2026-12-02, evidencia/capturas/)
- Visual verify: passed (2026-12-02; 2 diferencias menores encontradas y corregidas, ver evidencia/verificacion-final.txt)
