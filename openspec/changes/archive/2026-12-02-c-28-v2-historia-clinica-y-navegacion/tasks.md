# Tasks — C-28 `v2-historia-clinica-y-navegacion`

TDD estricto: primero el test que falla (su salida va a `evidencia/tdd-red-*.txt`), después la implementación mínima y al final el refactor.

## 1. Backend — dominio y esquema

- [x] 1.1 Rojo: `HistoriaClinicaDominioTest` (Java puro; reúne los casos previstos para pieza, evolución y ficha):
  - piezas FDI válidas e inválidas;
  - campos obligatorios y largos máximos;
  - edición que devuelve la versión anterior.
- [x] 1.2 Verde: `dominio/historiaclinica/` y migración `V028_1__historia_clinica_odontologica.sql` (cuatro tablas, compatible con H2 y MySQL 8), con el mapeo en `META-INF/orm/historiaclinica.xml`.

## 2. Backend — API y autorización

- [x] 2.1 Rojo: `HistoriaClinicaControllerTest` (MockMvc con H2):
  - recepción 403 en todo;
  - administrador 200 al leer y 403 al escribir;
  - profesional: 404 con un paciente ajeno, 403 al escribir sin turno atendido, 201 y 200 si lo atendió;
  - 403 al editar la evolución de un colega;
  - versiones después de editar;
  - turno inválido 400;
  - paciente anonimizado 404;
  - textos clínicos fuera de los logs;
  - `no-store` y OpenAPI.
- [x] 2.2 Verde: guardas `@ProfesionalOAdministrador` y `@SoloProfesional`, `ServicioDeHistoriaClinica`, lectura JPQL, controlador y DTOs.
- [x] 2.3 Rojo y verde: la agenda devuelve `paciente.id` (`AgendaControllerTest`).

## 3. Backend — seed `dev`

- [x] 3.1 `SeedProfesionalDemoTest` (sin la variable lo omite; con ella crea el usuario vinculado; idempotente) y la historia clínica de demostración en un componente propio, `SeedHistoriaClinicaDemo` (`@Order(4)`, idempotente), cubierta en `SeedEscenarioDemoTest`. El test y la implementación del seed se escribieron juntos: no hay salida en rojo registrada para esta tarea.

## 4. Frontend

- [x] 4.1 Rojo: `piezasDentales.test.ts`, `esquemasHistoriaClinica.test.ts` y `HistoriaClinica.test.tsx`:
  - alerta de alergias;
  - solo lectura del administrador;
  - nueva evolución con pieza y turno;
  - "Editar" solo en las propias;
  - versiones.
- [x] 4.2 Rojo: `HistoriaClinica.test.tsx` también cubre el botón y la pestaña por rol y la apertura por `?paciente=<id>&vista=historia-clinica` (en lugar de `PacientesPage.test.tsx`), `TarjetaDeTurno.test.tsx` (enlace en `asistio` para el profesional) y `BarraDelPanel.test.tsx` (grupos y "Guía interactiva").
- [x] 4.3 Verde: `features/historia-clinica/`, pestañas en `FichaDePacienteDialogo`, `PacientesPage`, `TarjetaDeTurno` y `BarraDelPanel` agrupada.

## 5. Documentación y cierre

- [x] 5.1 `CHANGES.md` (C-28 nuevo; C-29 y C-30 renumerados), `CLAUDE.md`, KB (alcance, modelo de datos, RN-PR-02 y RBAC) y `docs/demo.md` (`APP_SEED_PROFESIONAL_PASSWORD`). No existe `backend/.env.example` y el `.env.example` de la raíz no se tocó: la variable queda documentada en `docs/demo.md` y `application-dev.yml`.
- [x] 5.2 Verificación:
  - `./mvnw verify`, `./mvnw verify -Pit-mysql`, `npm run lint`, `npm test`, `npm run build` y `openspec validate --all --strict`;
  - revisión en el navegador en claro y oscuro, a 390 y 1440 px;
  - evidencia en `evidencia/verificacion-final.txt`.
- [x] 5.3 Sincronizar las specs y archivar C-28.
