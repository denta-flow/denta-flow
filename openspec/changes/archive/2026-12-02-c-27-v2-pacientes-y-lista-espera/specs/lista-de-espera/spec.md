## ADDED Requirements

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
