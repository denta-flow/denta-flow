# lista-de-espera Specification

## Purpose

Gestionar la lista de espera de pacientes para prestaciones odontológicas, ofrecer automáticamente por email los huecos liberados por cancelación a pacientes compatibles, permitir la aceptación por enlace con garantía transaccional anti-solapamiento y vencer las ofertas no aceptadas en el plazo configurado (`US-030`, `RN-CA-04`, Flujo 6).

## Requirements

### Requirement: Alta y gestión de entradas en lista de espera por personal autorizado
El sistema SHALL permitir únicamente a `administrador` y `recepcion` (`RN-AU-02`) registrar, listar por estado y dar de baja (pasar de `activa` a `vencida`) entradas de lista de espera con `paciente_id`, `prestacion_id`, `profesional_id` opcional, rango de fechas en `America/Argentina/Buenos_Aires` y rango horario opcional. El rol `profesional` MUST recibir `403` y las llamadas sin sesión `401`.

#### Scenario: Alta válida con profesional opcional
- **WHEN** recepción da de alta una entrada para un paciente activo, prestación activa, `profesionalId = null` y rango `2026-12-01` a `2026-12-05`
- **THEN** el sistema responde `201` con la entrada en estado `activa`

#### Scenario: Alta rechazada por rol profesional o sin sesión
- **WHEN** un usuario con rol `profesional` intenta crear o listar entradas en `/api/lista-espera`
- **THEN** el backend responde `403` sin modificar la lista de espera

#### Scenario: Baja de entrada activa por recepción
- **WHEN** recepción cancela una entrada que está en estado `activa`
- **THEN** el sistema la marca como `vencida` y ya no recibe futuras ofertas

### Requirement: Oferta automática por email al cancelarse un turno
Al pasar un turno a `cancelado` (`RN-CA-04`, Flujo 6), el sistema SHALL buscar entradas `activa` compatibles (misma prestación, profesional coincidente o sin preferencia, horario dentro del rango en `America/Argentina/Buenos_Aires`, paciente no anonimizado) si el hueco sigue disponible en `MotorDeDisponibilidad`. Cada entrada compatible SHALL pasar a `ofrecida` con token único y vencimiento `lista-espera-plazo-oferta-horas`, enviando el email tras el commit.

#### Scenario: Cancelación dispara oferta a compatibles
- **WHEN** se cancela un turno de Limpieza el `2026-12-02 10:00` (Buenos Aires) con Dra. Gómez, y existen dos entradas `activa` para Limpieza en ese rango (una con Dra. Gómez y otra sin preferencia) y una tercera con Dr. Pérez
- **THEN** las dos primeras pasan a `ofrecida` con enlace único de aceptación y reciben el email de oferta, y la tercera permanece `activa`

#### Scenario: Hueco bloqueado no se ofrece
- **WHEN** se cancela un turno cuyo horario ahora cae dentro de un bloqueo vigente
- **THEN** el sistema no pasa ninguna entrada a `ofrecida` ni envía emails de oferta

### Requirement: Aceptación pública por enlace con garantía anti-solapamiento
El sistema SHALL exponer la consulta y aceptación pública por `token_aceptacion`. Al aceptar una oferta vigente, MUST crear el turno vía `ServicioDeTurnos.crear` (bloqueo pesimista profesional luego sillón), pasar la entrada aceptada a `atendida` y marcar como `vencida` las demás ofertas del mismo hueco. Si el hueco ya fue tomado, MUST responder `409 Conflict` sin crear turnos solapados.

#### Scenario: Dos pacientes aceptan el mismo hueco simultáneamente
- **WHEN** dos pacientes en estado `ofrecida` para el mismo hueco envían `POST /api/publico/lista-espera/{token}/aceptar` al mismo tiempo
- **THEN** solo uno crea el turno y pasa a `atendida`, el otro recibe `409 Conflict` sin solapamiento en la base de datos y las ofertas restantes del hueco quedan en `vencida`

#### Scenario: Hueco ya tomado por reserva online
- **WHEN** un paciente intenta aceptar una oferta vigente cuyo hueco ya fue reservado por otro paciente en `/reservar`
- **THEN** el sistema rechaza la aceptación con `409 Conflict` y marca la oferta como `vencida`

### Requirement: Vencimiento de ofertas y liberación del hueco
Las ofertas en estado `ofrecida` no bloquean la disponibilidad en `MotorDeDisponibilidad` (`Flujo 6`). Si `ahora >= ofrecida_hasta`, la oferta SHALL pasar a `vencida` al consultarse, intentar aceptarse o ejecutarse la expiración, rechazando la aceptación con `409 Conflict` mientras el hueco permanece libre en la reserva online.

#### Scenario: Intento de aceptar oferta vencida
- **WHEN** un paciente abre o intenta aceptar un enlace cuya fecha `ofrecida_hasta` ya pasó
- **THEN** la entrada pasa a estado `vencida`, no se crea ningún turno y el sistema informa que el plazo de la oferta expiró

#### Scenario: Hueco sigue libre si nadie acepta
- **WHEN** se ofrece un hueco a lista de espera y nadie lo acepta antes de `ofrecida_hasta`
- **THEN** el hueco sigue apareciendo disponible en la reserva online pública (`C-10`/`C-16`) sin intervención manual

### Requirement: Profesionales filtrados por la prestación elegida
En la pantalla de lista de espera, el selector de profesional SHALL ofrecer "Cualquier profesional" y solo los profesionales activos que realizan la prestación elegida. Si cambia la prestación y el profesional elegido no la realiza, la selección MUST volver a "Cualquier profesional". El backend MUST seguir rechazando con 400 un profesional que no realiza la prestación.

#### Scenario: Prestación con dos profesionales
- **WHEN** recepción elige "Endodoncia" y solo dos profesionales activos la realizan
- **THEN** el selector muestra "Cualquier profesional" y esos dos

#### Scenario: Cambio de prestación
- **WHEN** recepción eligió a un profesional y cambia a una prestación que ese profesional no realiza
- **THEN** el selector vuelve a "Cualquier profesional"

### Requirement: Franja horaria clínica
La franja SHALL elegirse con selectores de horario cada 30 minutos entre `08:00` y `20:00` y con los atajos "Todo el día" (sin franja), "Mañana (09:00–13:00)" y "Tarde (14:00–18:00)". El frontend y el backend MUST rechazar una franja con una sola hora o con `horaHasta` igual o anterior a `horaDesde`, sin crear la entrada.

#### Scenario: Atajo de la tarde
- **WHEN** recepción toca "Tarde (14:00–18:00)"
- **THEN** los selectores quedan en `14:00` y `18:00`

#### Scenario: Franja inválida en el formulario
- **WHEN** recepción elige `17:30` a `08:00` y guarda
- **THEN** el formulario muestra que la hora hasta debe ser posterior y no envía nada

#### Scenario: Franja inválida en la API
- **WHEN** se envía a la API `horaDesde` `17:30` y `horaHasta` `00:00`
- **THEN** responde 400 y no se crea la entrada

### Requirement: Aviso del flujo automático
La pantalla SHALL mostrar sobre la lista un aviso plegable que explica que, cuando se cancela o reprograma un turno compatible, el sistema envía solo un email con el enlace de aceptación a las entradas activas que coinciden, y que la oferta vence si no se acepta a tiempo.

#### Scenario: Aviso plegable
- **WHEN** recepción abre la lista de espera y despliega "¿Cómo funciona la oferta automática?"
- **THEN** lee la explicación del email automático y del vencimiento

### Requirement: Aviso por WhatsApp de una oferta en curso
Para una entrada en estado `ofrecida`, `GET /api/lista-espera/{id}/whatsapp` SHALL devolver, solo a administrador y recepción, un mensaje con el nombre del paciente, la prestación, el horario ofrecido y el vencimiento, y un enlace `wa.me` con el teléfono normalizado o `null` si no es utilizable. El mensaje MUST NOT incluir el token ni el enlace de aceptación. Otro estado responde 409, y la respuesta no se cachea.

#### Scenario: Oferta en curso
- **WHEN** recepción toca "WhatsApp" en una entrada ofrecida de un paciente con celular válido
- **THEN** ve el mensaje sin token y un enlace `https://wa.me/549…` que abre en otra pestaña

#### Scenario: Entrada activa
- **WHEN** se pide el mensaje de una entrada `activa`
- **THEN** responde 409

#### Scenario: Profesional
- **WHEN** un profesional pide el mensaje
- **THEN** responde 403

### Requirement: Paciente precargado en la lista de espera
`/panel/lista-espera?paciente=<id>` SHALL cargar al paciente con ese id en el formulario de alta sin buscar por DNI. Si el id no existe o es de un paciente anonimizado, la pantalla MUST avisarlo y dejar el buscador por DNI disponible.

#### Scenario: Llega desde Pacientes
- **WHEN** recepción abre `/panel/lista-espera?paciente=42`
- **THEN** el formulario muestra al paciente 42 como elegido
