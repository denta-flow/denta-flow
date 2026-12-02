## ADDED Requirements

### Requirement: Id del paciente en cada turno de la agenda
Cada turno de la agenda SHALL incluir `paciente.id` además del nombre y el apellido. Es un campo aditivo: los demás campos no cambian.

#### Scenario: Turno de la agenda
- **WHEN** el personal consulta la agenda
- **THEN** cada turno trae `paciente.id`, `paciente.nombre` y `paciente.apellido`

### Requirement: Acceso a la historia clínica desde la agenda
En los turnos `asistio`, la tarjeta de la agenda SHALL ofrecer al profesional el enlace "Historia clínica", que lleva a `/panel/pacientes?paciente=<id>&vista=historia-clinica`. Administrador y recepción MUST NOT verlo en la agenda.

#### Scenario: Profesional con un turno atendido
- **WHEN** un profesional ve un turno `asistio` en la agenda
- **THEN** la tarjeta muestra "Historia clínica" con destino a la historia de ese paciente

#### Scenario: Turno confirmado
- **WHEN** un profesional ve un turno `confirmado`
- **THEN** la tarjeta no muestra el enlace
