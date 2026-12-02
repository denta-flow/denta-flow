# Design — C-27 `v2-pacientes-y-lista-espera`

## Context

- Hoy la API de pacientes tiene dos operaciones: la búsqueda exacta por DNI con `POST /api/pacientes/busqueda` (C-12), donde el DNI va en el cuerpo, y la anonimización (C-15).
- La agenda (C-11) aplica la regla de "propios": el rol profesional solo ve los turnos de su profesional.
- La lista de espera (C-20) ya valida en el dominio dos cosas: que `horaHasta` sea mayor que `horaDesde` y que el profesional realice la prestación.
- `ServicioDeMensajesWhatsapp` (C-21) arma enlaces `wa.me` para turnos, con `TelefonoWhatsapp` y `EnlaceWhatsapp`.

## Goals / Non-Goals

**Goals**
- Una sección de pacientes con búsqueda, ficha, historial y edición de contacto, con alcance por rol.
- Precarga del paciente por id en la carga de turnos y en la lista de espera.
- Usabilidad de la lista de espera: profesionales filtrados, franja clínica, aviso del flujo automático y WhatsApp de la oferta.

**Non-Goals**
- No se crea una ficha clínica (RN-PR-02).
- No se edita el DNI.
- No se mandan ofertas manuales por email: siguen siendo automáticas (C-20).
- No hay WhatsApp Business API (RN-NO-04).
- No cambia el esquema de la base.

## Decisions

### D1. Búsqueda por `POST /api/pacientes/consulta`
- **Decisión:** la búsqueda usa `POST` con el cuerpo `{texto, pagina, tamano}`, en lugar de `GET /api/pacientes?q=`. El pedido original proponía el `GET`; el equipo eligió esta alternativa el 2026-12-02.
- **Motivo:** el texto puede ser un DNI o un email. En la URL quedaría en los logs de acceso, el historial y los proxies, que es la misma razón de C-12 (Ley 25.326).
- **Respuesta:** `{pacientes, total, pagina, tamano}`.
- **Paginado:** `tamano` va de 1 a 50 (10 por defecto) y `pagina` empieza en 0.
- **Normalización del texto:**
  - se recortan los espacios y se pasa a minúsculas;
  - si al quitar puntos, espacios y guiones quedan solo dígitos, también se busca por DNI por prefijo.
- **Comparación:** `lower(nombre)`, `lower(apellido)`, `lower(concat(nombre, ' ', apellido))` y `lower(email)` con `like %texto%`.
- **Acentos:** en MySQL 8 la colación `utf8mb4_0900_ai_ci` los ignora; en H2 no, y las pruebas usan texto sin tildes.
- **Alternativa descartada:** filtrar en memoria. Carga a todos los pacientes y no escala.

### D2. Precarga con `?paciente=<id>`
- **Decisión:** las pantallas de carga de turno y de lista de espera reciben el **id interno**, no el DNI, en el parámetro `?paciente=<id>`. Lo acordó el equipo el 2026-12-02.
- **Motivo:** el id no es un dato personal.
- **Cómo funciona:** la pantalla lee la ficha con `GET /api/pacientes/{id}` y completa el formulario.
- **Si falla:** muestra un aviso y deja el buscador por DNI disponible.

### D3. Alcance del profesional
- La consulta recibe el rol y el `profesionalId` del usuario, igual que en `ConsultaDeAgenda`.
- Para el profesional:
  - la búsqueda agrega `exists (turno del paciente con su profesional)`;
  - los contadores y el historial filtran por `t.profesionalId`;
  - la ficha de un paciente sin turnos suyos responde 404 y no 403, para no confirmar que el paciente existe;
  - si el usuario no tiene un profesional vinculado, responde 403, como en la agenda.
- La edición queda restringida a `@AdministradorORecepcion`.

### D4. Lectura de solo lectura con JPQL
- **Puerto:** `LecturaDePacientes` en `aplicacion/pacientes`.
- **Implementación:** `LecturaDePacientesJpa` en `infraestructura/persistencia/pacientes`.
- **Proyecciones:** las consultas proyectan directo a records y nunca devuelven la entidad.
  - **Búsqueda:** id, DNI, nombre, apellido, teléfono y email, más dos subconsultas `count` (turnos y ausencias), en una sola consulta con un `count` aparte para el total.
  - **Resumen:** un `group by t.estado`.
  - **Historial:** joins por id a prestación, profesional y sillón, ordenado por `t.inicio desc, t.id desc`.
- **Escritura de turnos:** no se escribe ningún turno; se respetan `UnicaViaDeEscrituraDeTurnosTest` y RN-GL-02.
- **Pacientes anonimizados:** se excluyen con `p.anonimizadoEn is null`.

### D5. Edición del contacto
- `ServicioDePacientes.actualizarContacto(id, nombre, apellido, telefono, email)` usa `buscarPorIdParaActualizar` (bloqueo de fila, como C-15) y `Paciente.actualizarContacto`, con las mismas validaciones de dominio.
- Si el paciente está anonimizado, lanza `ConflictoException` (409).
- El DTO de entrada trae Bean Validation y un `toString` sin datos personales.

### D6. Mensaje de WhatsApp de la oferta
- **Endpoint:** `ServicioDeMensajesWhatsapp.prepararParaOferta(entradaId)` arma un texto fijo con el nombre del paciente, la prestación, el día y la hora ofrecidos, y el vencimiento, en `America/Argentina/Buenos_Aires`.
- **Texto fijo:** no usa la plantilla configurable de turnos, porque esa incluye el enlace para confirmar el turno, que acá no aplica.
- **Sin token:** el mensaje no lleva el token ni el enlace de aceptación, que solo viajan por email. Avisa que revise el correo y que puede responder por WhatsApp.
- **Respuesta:**
  - solo con estado `ofrecida`, si no responde 409;
  - devuelve el mismo `MensajeWhatsappRespuesta` de C-21;
  - el diálogo del frontend `WhatsappDialogo` se generaliza para recibir el hook.

### D7. Formulario de lista de espera con React Hook Form + Zod
- **Esquema:** `esquemaListaEspera` valida:
  - paciente elegido, prestación y fechas obligatorias;
  - `fechaHasta >= fechaDesde`;
  - franja con las dos horas o ninguna, y `horaHasta > horaDesde`.
- **Horarios:** salen de `horariosClinicos()`, de `08:00` a `20:00` cada 30 minutos. Los atajos asignan los dos valores con `setValue`.
- **Profesionales:** se filtran con `prestacionIds` de `GET /api/profesionales`, igual que en la carga de turnos. Un `useEffect` sobre la prestación resetea al profesional si no la realiza.

### D8. Sección Pacientes en el frontend
- **Archivos:** `features/pacientes/` contiene `api.ts` (TanStack Query), `PacientesPage`, `FichaDePacienteDialogo` (un panel lateral con `Dialogo`) y `EditarContactoFormulario` (React Hook Form + Zod).
- **Búsqueda:** el buscador espera 300 ms sin escribir antes de pedir.
- **Tabla:** en escritorio es una tabla; en el celular, tarjetas. Las acciones de carga solo aparecen para administrador y recepción.
- **Ruta:** `/panel/pacientes` dentro de `RutaProtegida`, para todos los roles internos.

### D9. Renumeración en `CHANGES.md`
- C-27 pasa a ser `v2-pacientes-y-lista-espera`.
- Los anteriores C-27 (`v2-email-real-y-whatsapp`) y C-28 (`v2-org-y-despliegue-nube`) pasan a C-28 y C-29.
- Se puede renumerar porque ninguno de los dos se empezó: no tienen ramas, cambios en OpenSpec ni referencias en el código.
- La fase 6 queda de C-25 a C-29, y los changes fuera del roadmap empiezan en C-30.

## Risks / Trade-offs

- **Contadores con subconsultas por fila:** con páginas de 50 como máximo y los índices de turno por paciente, el costo es acotado para un consultorio chico.
- **Búsqueda con `like %texto%`:** no aprovecha índices. Es aceptable con cientos o miles de pacientes. Si hiciera falta, se puede agregar un índice de texto en otro change.
- **404 para el paciente ajeno del profesional:** oculta la existencia del paciente a cambio de un mensaje menos explícito.

## UI Mockups

- Design system revision: — (sin sistema; `design-system/README.md` Mode: off)
- Decision: no (project policy), 2026-12-02
- Mockups: —
- Approval: —
- Preview: rendered (2026-12-02, `evidencia/capturas/c27-*.png`, 390 y 1440 px en claro y oscuro)
- Visual verify: passed (2026-12-02, API simulada por Playwright con datos ficticios; sin errores de consola)
