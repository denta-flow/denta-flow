# Tasks — C-22 `reintento-confirmacion`

> **Governance MEDIO:** implementar con checkpoints (al cerrar los grupos 2, 4 y 6) y mostrar las decisiones en el PR (revisa Florencia).
>
> TDD estricto en cada tarea: **RED**, **GREEN**, **REFACTOR**. Nada requiere Docker ni Testcontainers. Desde `backend/`: `./mvnw verify` (H2) y `./mvnw verify -Pit-mysql` (MySQL 8 local). Desde `frontend/`: `npm test` y `npm run build`. Evidencia en `openspec/changes/c-22-reintento-confirmacion/evidencia/`.

## 1. Línea base

- [x] 1.1 Correr `./mvnw verify`, `./mvnw verify -Pit-mysql` y, en `frontend/`, `npm test` antes de tocar código y anotar los resultados en `evidencia/linea-base.txt`

## 2. Refactor sin cambio de comportamiento (design D3)

- [x] 2.1 Extraer de `EnviarRecordatorios` el bucle "reclamar → enviar → registrar" a `ProcesadorDeAvisosProgramados`, parametrizado por `TipoNotificacion` y por la plantilla. Verificación: todos los tests de C-18 en verde con `./mvnw verify` y `./mvnw verify -Pit-mysql`, sin tocar ningún test. **Checkpoint**: mostrar el diff del refactor antes de seguir

## 3. Parámetro y migración (spec `parametros-consultorio` modificada, design D1 y D2)

- [x] 3.1 RED: `ClaveParametroTest` reconoce `reintento-confirmacion-horas` con rango 1..72; `GET /api/parametros` devuelve 8; `PUT` con `12` → 200 y `provisorio` falso; con `0`, `73` y `2.5` → 400 sin cambiar el valor; la lectura tipada devuelve `Duration.ofHours(12)`. GREEN: constante en `ClaveParametro` y `plazoReintentoConfirmacion()` en `ParametrosDelConsultorio`
- [x] 3.2 RED: "Base recién migrada" y "Catálogo y base coinciden" esperan 8 filas provisorias, la nueva en 6; en `RestriccionesNotificacionBase` (H2 y `@Tag("mysql")`) se acepta `tipo = 'reintento'` y se rechaza un tipo desconocido. GREEN: `V022_1__reintento_confirmacion.sql` (`DROP CONSTRAINT` + `ADD CONSTRAINT` + `INSERT`) y `db/migration/README.md`
- [x] 3.3 RED: `TipoNotificacionTest` resuelve `reintento` ↔ `REINTENTO`. GREEN: constante nueva

## 4. Dominio y selección (spec "Segundo aviso si el paciente no confirma", design D4)

- [x] 4.1 RED: `PoliticaDeReintentoDeConfirmacionTest` (Java puro): `limite(ahora, 6 h)` = `ahora − 6 h`; un recordatorio enviado justo en el límite califica y uno enviado 1 s después no. GREEN: clase en `dominio.notificaciones`
- [x] 4.2 RED: `SeleccionDeReintentosRepositorioTest` (`@DataJpaTest`, H2): cubre X cumplido, X sin cumplir, turno confirmado, cancelado, con asistencia, ya empezado, recordatorio `fallida`/`omitida`/inexistente, paciente anonimizado, reintento ya enviado, fallido reintentable y con 3 intentos. GREEN: `NotificacionRepositorio.candidatosAReintento(ahora, limite)` con la consulta de design D4. **Checkpoint**: mostrar la consulta y los escenarios cubiertos

## 5. Envío del segundo aviso (specs "Un solo segundo aviso por turno" y "Contenido del segundo aviso", design D3 y D5)

- [x] 5.1 RED: `PlantillaReintentoConfirmacionTest`: asunto y cuerpo dicen que el turno sigue sin confirmar, hora `2026-12-02T13:00:00Z` → 2 de diciembre de 2026, 10:00, enlaces de confirmar y cancelar, sin DNI. GREEN: plantilla
- [x] 5.2 RED: `EnviarReintentosDeConfirmacionTest` (`@SpringBootTest`, H2, `EnviadorDeEmail` simulado y `Clock` fijo): envía y registra `reintento` `enviada` con instante; dos ejecuciones seguidas → un solo email; el turno confirmado entre la selección y el reclamo → `omitida`; falla transitoria → `fallida` con 1 intento y la siguiente ejecución la envía con 2; 3 intentos o falla permanente → no se reintenta; un fallo de un turno no corta los demás; los logs no contienen email ni nombre. GREEN: `EnviarReintentosDeConfirmacion` sobre el procesador compartido
- [x] 5.3 RED: `ReintentosConcurrentesMysqlTest` (`@Tag("mysql")`, perfil `it-mysql`): dos ejecuciones simultáneas → un solo segundo aviso por turno. GREEN: ajustar si falla. Verificación: `./mvnw verify -Pit-mysql`

## 6. Disparo (spec "Disparo externo protegido por credencial de tarea" y "Disparo local programado", design D6)

- [x] 6.1 RED: `TareasSeguridadTest`/`TareasControllerTest`: con el token correcto → 200 con los cuatro campos de C-18 en el primer nivel y `reintentos`; las dos pasadas se invocan en orden; si la de reintentos lanza una excepción → 200 con `reintentos` vacío y los recordatorios no se deshacen; los casos 401 siguen igual. GREEN: `ResumenDeTareaDeAvisos` y controller; OpenAPI actualizado
- [x] 6.2 RED: `ProgramadorDeRecordatoriosTest`: con el programador habilitado llama a las dos pasadas y una falla de la segunda no impide la siguiente ejecución. GREEN: ajustar el programador. **Checkpoint**: backend completo con `./mvnw verify` y `./mvnw verify -Pit-mysql` en verde

## 7. Agenda backend (spec `agenda-interna` "Datos de cada turno en la agenda", design D7)

- [x] 7.1 RED: `FilaDeAgendaTest`: `sinConfirmar` verdadero solo con estado `pendiente` y reintento en `enviada`, `fallida` o `en_curso`; falso con `omitida`, sin reintento o con el turno en otro estado. GREEN: campo `estadoReintento` y método
- [x] 7.2 RED: test de `LecturaDeAgendaJpa` (H2): un turno con reintento aparece una sola vez con su estado de reintento; `AgendaController` (`@WebMvcTest` o `@SpringBootTest`) devuelve `sinConfirmar` y el profesional solo ve sus turnos; la respuesta sigue sin DNI, teléfono, email ni token. GREEN: `LEFT JOIN` y `TurnoDeAgendaRespuesta.sinConfirmar`

## 8. Agenda frontend (spec "Alerta de turno sin confirmar visible en la agenda", design D8)

- [x] 8.1 RED: `api.test.tsx` acepta `sinConfirmar` en `TurnoDeAgenda`. GREEN: tipo actualizado (sin `any`)
- [x] 8.2 RED: `TarjetaDeTurno.test.tsx`: con `sinConfirmar` muestra el texto "Sin confirmar: se reenvió el aviso" (consultable por texto, ícono `aria-hidden`) junto a "Pendiente"; sin `sinConfirmar` no lo muestra; `VistaDiaria` y `VistaSemanal` lo muestran. GREEN: indicador con colores de advertencia AA. Verificación: `npm test` y `npm run build`

## 9. Verificación y documentación

- [x] 9.1 Recorrido de punta a punta automatizado: `presentacion/agenda/SegundoAvisoEnLaAgendaTest` (H2, reloj real): con un turno pendiente y el recordatorio enviado hace 7 h, la pasada envía el segundo aviso, la agenda devuelve `sinConfirmar` verdadero, al confirmar con el enlace vuelve a falso y una segunda pasada no reenvía. (Se reemplazó la prueba manual en `dev` porque cargar los datos en el MySQL local necesita la contraseña de `.env`; la revisión visual quedó en 9.4)
- [x] 9.2 Actualizar la KB: PA-08 resuelta en `knowledge-base/10_preguntas_abiertas.md` (X = 6 h, configurable), `07_flujos_principales.md` Flujo 2 paso 4 y el parámetro en `08_arquitectura_propuesta.md` si corresponde
- [x] 9.3 Correr `./mvnw verify`, `./mvnw verify -Pit-mysql`, `npm test` y `npm run build`, y guardar la salida en `evidencia/verificacion-final.txt` junto con una tabla de trazabilidad escenario → test en `evidencia/trazabilidad.md`

- [ ] 9.4 Revisión visual manual (Bruno): con el backend y el frontend en `dev`, un turno pendiente con recordatorio `enviada` de hace más de X (o X = 1) y `POST /api/tareas/recordatorios`, abrir la agenda en 390 px y en escritorio y comprobar que la tarjeta muestra "Sin confirmar: se reenvió el aviso" junto a "Pendiente" y que desaparece al confirmar — **PENDIENTE (2026-11-30)**: sin revisión visual manual; la alerta la cubren los tests de frontend de la agenda

## Workflow follow-up

- Proponer el commit (Conventional Commits en castellano, sin `Co-Authored-By`) y esperar el pedido explícito antes de commitear o pushear.
- PR de `feat/C-22-reintento-confirmacion` a `main`, revisa Florencia.
- `/opsx:archive` y marcar C-22 como completo en `CHANGES.md`.
