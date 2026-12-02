# Tasks — C-27 `v2-pacientes-y-lista-espera`

TDD estricto: primero el test que falla (su salida va a `evidencia/tdd-red-*.txt`), después la implementación mínima y al final el refactor.

## 1. Backend — consulta de pacientes

- [x] 1.1 Rojo: `PacientePanelControllerTest` (MockMvc con H2) y `ConsultaDePacientesTest` (unitario: escape del texto y profesional sin vínculo):
  - búsqueda por apellido, DNI con puntos y email;
  - paginación y total;
  - anonimizados excluidos;
  - alcance del profesional (propios, contadores y 404 de un ajeno);
  - 401 sin sesión;
  - texto buscado fuera de los logs.
- [x] 1.2 Verde: puerto `LecturaDePacientes` con `LecturaDePacientesJpa`, servicio `ConsultaDePacientes`, `POST /api/pacientes/consulta` y DTOs.
- [x] 1.3 Rojo y verde: `GET /api/pacientes/{id}` (ficha con resumen por estado, sin caché) y `GET /api/pacientes/{id}/turnos` (cronología inversa, sin token, recortada para el profesional).
- [x] 1.4 Rojo y verde: `PUT /api/pacientes/{id}`:
  - 200 con el contacto nuevo y el DNI igual;
  - 400 sin repetir el valor recibido;
  - 409 si el paciente está anonimizado;
  - 403 para el profesional.
- [x] 1.5 OpenAPI: tag "Pacientes", respuestas documentadas y el texto de búsqueda solo en el cuerpo.

## 2. Backend — lista de espera

- [x] 2.1 Rojo: la API rechaza la franja `17:30` a `00:00` con 400; la validación del dominio ya existe y se cubre por HTTP.
- [x] 2.2 Rojo y verde: `GET /api/lista-espera/{id}/whatsapp`:
  - con estado `ofrecida`, mensaje sin token y enlace `wa.me`;
  - con estado `activa`, 409;
  - 403 para el profesional;
  - 404 si la entrada no existe.

## 3. Frontend — sección Pacientes

- [x] 3.1 Rojo: `PacientesPage.test.tsx`, con la API simulada en el borde HTTP (consulta por POST sin el texto en la URL, ficha, historial y edición):
  - buscador con espera, contador y paginación;
  - ficha en el panel lateral con el resumen y la cronología;
  - acciones por rol;
  - enlaces `?paciente=<id>`;
  - edición del contacto con errores de Zod.
  - El modo oscuro se revisa en el navegador (tarea 5.2).
- [x] 3.2 Verde: `features/pacientes/` (api, página, ficha y formulario de contacto), ruta `/panel/pacientes` y entrada "Pacientes" en `BarraDelPanel` para los tres roles.

## 4. Frontend — lista de espera y carga de turno

- [x] 4.1 Rojo: `esquemaListaEspera.test.ts` (franja válida o inválida, una sola hora, fechas) y `horariosClinicos` (de 08:00 a 20:00 cada 30 minutos).
- [x] 4.2 Rojo: `ListaEsperaPage.test.tsx`:
  - profesionales filtrados por prestación y reseteo al cambiarla;
  - atajos de franja;
  - error de la franja inválida sin enviar nada;
  - aviso plegable;
  - botón de WhatsApp solo en las entradas `ofrecida`;
  - precarga `?paciente=<id>`.
- [x] 4.3 Verde: formulario con React Hook Form + Zod, selectores clínicos, atajos, aviso, WhatsApp (el diálogo de C-21 generalizado) y precarga.
- [x] 4.4 Rojo y verde: `CargaDeTurnoPage` con `?paciente=<id>` (encontrado e inexistente).

## 5. Documentación y cierre

- [x] 5.1 `CHANGES.md`: C-27 nuevo, C-28 y C-29 renumerados, árbol, oleadas, reparto y estado; contador en `CLAUDE.md`.
- [x] 5.2 Verificación:
  - `./mvnw verify`, `./mvnw verify -Pit-mysql`, `npm run lint`, `npm test`, `npm run build` y `openspec validate --all --strict`;
  - revisión en el navegador en claro y oscuro, a 390 y 1440 px;
  - evidencia en `evidencia/verificacion-final.txt`.
- [x] 5.3 Sincronizar las specs y archivar C-27.
