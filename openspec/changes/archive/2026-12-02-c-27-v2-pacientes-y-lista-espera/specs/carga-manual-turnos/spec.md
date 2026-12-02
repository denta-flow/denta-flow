## ADDED Requirements

### Requirement: Paciente precargado en la carga de turno
`/panel/agenda/nuevo-turno?paciente=<id>` SHALL completar los datos del paciente (DNI, nombre, apellido, teléfono y email) con los del paciente de ese id, igual que "Buscar paciente". Si el id no existe, la pantalla MUST avisarlo y dejar el formulario vacío. La URL MUST NOT llevar el DNI.

#### Scenario: Llega desde Pacientes
- **WHEN** recepción abre `/panel/agenda/nuevo-turno?paciente=42`
- **THEN** el formulario muestra los datos de contacto del paciente 42 y el aviso de paciente encontrado

#### Scenario: Id inexistente
- **WHEN** recepción abre la pantalla con un id que no existe
- **THEN** ve un aviso de que no se encontró al paciente y el formulario vacío
