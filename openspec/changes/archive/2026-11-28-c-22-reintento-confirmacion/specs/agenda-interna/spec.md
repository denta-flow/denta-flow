## ADDED Requirements

### Requirement: Alerta de turno sin confirmar visible en la agenda
Un turno con `sinConfirmar` verdadero SHALL mostrar en su tarjeta, en las vistas diaria y semanal, el texto "Sin confirmar: se reenvió el aviso", con un ícono que no dependa solo del color y contraste AA. El texto MUST quedar disponible para lectores de pantalla. La alerta MUST desaparecer en la siguiente actualización de la agenda cuando el turno deja de estar `pendiente`.

#### Scenario: Alerta visible
- **WHEN** recepción abre la vista diaria y un turno trae `sinConfirmar` verdadero
- **THEN** la tarjeta muestra "Sin confirmar: se reenvió el aviso" junto al estado "Pendiente"

#### Scenario: Turno sin alerta
- **WHEN** un turno trae `sinConfirmar` falso
- **THEN** la tarjeta no muestra la alerta

#### Scenario: El paciente confirma después de la alerta
- **WHEN** el paciente confirma con el segundo aviso y la agenda se vuelve a consultar
- **THEN** la tarjeta muestra "Confirmado" y ya no muestra la alerta

## MODIFIED Requirements

### Requirement: Datos de cada turno en la agenda
Cada turno SHALL incluir su identificador, inicio, fin, estado, origen, marca de sobreturno, la marca `sinConfirmar`, el nombre y apellido del paciente, el identificador y nombre de la prestación, del profesional y del sillón. `sinConfirmar` SHALL ser verdadero solo si el turno está `pendiente` y ya tiene registrado su segundo aviso de confirmación (C-22) en estado distinto de `omitida`, haya salido o no el email. La respuesta MUST NOT incluir el DNI, el teléfono, el email del paciente ni el token de acceso del turno.

#### Scenario: Turno con todos sus datos
- **WHEN** se consulta un día con un turno confirmado de "Ana Pérez" para "Limpieza" con el profesional "Juan Gómez" en "Sillón 1"
- **THEN** el turno trae esos nombres, el estado `confirmado`, el origen, `esSobreturno` en falso y `sinConfirmar` en falso

#### Scenario: Turno pendiente con segundo aviso
- **WHEN** se consulta un día con un turno `pendiente` cuyo segundo aviso quedó `enviada` o `fallida`
- **THEN** el turno trae `sinConfirmar` verdadero

#### Scenario: Turno pendiente sin segundo aviso
- **WHEN** se consulta un día con un turno `pendiente` que no tiene segundo aviso, o cuyo segundo aviso quedó `omitida`
- **THEN** el turno trae `sinConfirmar` falso

#### Scenario: Segundo aviso pero el turno ya no está pendiente
- **WHEN** el turno tuvo segundo aviso y después pasó a `confirmado` o `cancelado`
- **THEN** el turno trae `sinConfirmar` falso

#### Scenario: Profesional ve la alerta de sus turnos
- **WHEN** un profesional consulta la agenda y uno de sus turnos está `pendiente` con segundo aviso
- **THEN** ese turno trae `sinConfirmar` verdadero y la respuesta sigue sin incluir turnos de otros profesionales

#### Scenario: Sin datos sensibles del paciente
- **WHEN** se consulta cualquier rango con turnos
- **THEN** ningún turno de la respuesta contiene DNI, teléfono, email ni token

#### Scenario: Paciente anonimizado
- **WHEN** el paciente de un turno fue dado de baja por anonimización (C-15)
- **THEN** el turno sigue en la agenda con el nombre "Paciente" y el apellido "Anonimizado", sin ningún dato sustituto de contacto
