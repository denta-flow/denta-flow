## ADDED Requirements

### Requirement: Historia clínica de demostración
En `dev`, el seed SHALL cargar antecedentes y evoluciones ficticias (con pieza FDI, diagnóstico, tratamiento e indicaciones) en los pacientes de demostración con turnos `asistio`, atribuidas al profesional que los atendió. MUST ser idempotente: un paciente que ya tiene antecedentes no recibe más datos.

#### Scenario: Primer arranque
- **WHEN** arranca el perfil `dev` con la base vacía
- **THEN** los pacientes atendidos de demostración tienen antecedentes y al menos una evolución

#### Scenario: Segundo arranque
- **WHEN** el perfil `dev` arranca otra vez
- **THEN** no se duplican antecedentes ni evoluciones

### Requirement: Usuario profesional de demostración
En `dev`, el seed SHALL crear `profesional@dentaflow.local`, vinculado a Laura Méndez, solo si existe `APP_SEED_PROFESIONAL_PASSWORD`. Si falta la variable, el usuario ya existe o Laura ya tiene usuario, MUST omitirlo y avisarlo en el log sin la contraseña. La contraseña MUST NOT estar en el repositorio.

#### Scenario: Sin la variable
- **WHEN** arranca `dev` sin `APP_SEED_PROFESIONAL_PASSWORD`
- **THEN** no se crea el usuario y el log lo avisa

#### Scenario: Con la variable
- **WHEN** arranca `dev` con la variable definida
- **THEN** existe `profesional@dentaflow.local` con rol `profesional`, vinculado a Laura Méndez
