# Spec Delta

## MODIFIED Requirements

### Requirement: Usuario profesional de demostración
En `dev`, el seed SHALL crear `profesional@dentaflow.local`, vinculado a Laura Méndez y con el email verificado, solo si existe `APP_SEED_PROFESIONAL_PASSWORD`. Si falta la variable, el usuario ya existe o Laura ya tiene usuario, MUST omitirlo y avisarlo en el log sin la contraseña. La contraseña MUST NOT estar en el repositorio.

#### Scenario: Sin la variable
- **WHEN** arranca `dev` sin `APP_SEED_PROFESIONAL_PASSWORD`
- **THEN** no se crea el usuario y el log lo avisa

#### Scenario: Con la variable
- **WHEN** arranca `dev` con la variable definida
- **THEN** existe `profesional@dentaflow.local` con rol `profesional`, vinculado a Laura Méndez y verificado, que puede ingresar sin pasar por el correo de verificación
