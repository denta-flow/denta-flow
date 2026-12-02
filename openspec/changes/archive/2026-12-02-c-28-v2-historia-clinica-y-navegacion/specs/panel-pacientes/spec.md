## ADDED Requirements

### Requirement: Apertura directa de la historia clínica
`/panel/pacientes?paciente=<id>&vista=historia-clinica` SHALL abrir el panel lateral de ese paciente en la pestaña "Historia clínica" para profesional y administrador, leyendo la ficha por id (nunca el DNI en la URL). Para recepción, o si el paciente no es visible, MUST abrir la sección sin el panel y avisar que no se encontró al paciente.

#### Scenario: Desde la agenda
- **WHEN** un profesional abre `/panel/pacientes?paciente=42&vista=historia-clinica`
- **THEN** ve el panel lateral del paciente 42 con la pestaña "Historia clínica" seleccionada

#### Scenario: Paciente no visible
- **WHEN** el id no existe o el paciente no es del profesional
- **THEN** la sección se muestra sin el panel, con el aviso "No encontramos al paciente elegido."
