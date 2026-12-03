## ADDED Requirements

### Requirement: Aviso de plazo vencido con el plazo configurado
Cuando el turno ya no se puede cancelar ni reprogramar online por la anticipación mínima, las pantallas `/turno/:token/cancelar` y `/turno/:token/reprogramar` SHALL explicar hasta cuántas horas antes del turno está habilitada la gestión online, según `anticipacion-minima-horas`, y mostrar el contacto del consultorio. Si el backend rechaza la acción porque el plazo venció con la pantalla abierta, la pantalla SHALL pasar a ese aviso.

#### Scenario: Plazo vencido
- **GIVEN** la anticipación mínima en 24 horas y un turno que empieza en 6 horas
- **WHEN** el paciente abre `/turno/:token/cancelar`
- **THEN** lee "La gestión online está habilitada hasta 24 horas antes del horario del turno." y ve el contacto del consultorio

#### Scenario: El plazo vence con la pantalla abierta
- **GIVEN** el paciente abrió la pantalla dentro del plazo
- **WHEN** confirma la acción después del límite y el backend responde 409
- **THEN** la pantalla muestra el aviso de plazo vencido

### Requirement: Contacto por WhatsApp fuera de plazo
Si `VITE_WHATSAPP_CONSULTORIO` tiene un número válido, el aviso de plazo vencido SHALL mostrar el botón "Contactar al consultorio por WhatsApp" con un mensaje prearmado que lleva la acción y la fecha y hora del turno. El mensaje MUST NOT incluir el token, enlaces ni la prestación.

#### Scenario: WhatsApp configurado
- **WHEN** el paciente abre `/turno/:token/cancelar` fuera de plazo
- **THEN** el botón abre `https://wa.me/<número>` con el mensaje prearmado, sin token ni prestación

#### Scenario: Sin WhatsApp configurado
- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vacío
- **WHEN** el paciente abre `/turno/:token/reprogramar` fuera de plazo
- **THEN** ve el aviso y el contacto del consultorio, sin botón de WhatsApp
