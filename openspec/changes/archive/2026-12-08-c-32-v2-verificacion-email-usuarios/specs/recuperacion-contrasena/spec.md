# Spec Delta

## ADDED Requirements

### Requirement: El restablecimiento verifica el email
Un restablecimiento de contraseña correcto SHALL dejar el email del usuario verificado e invalidar el token de verificación que tuviera pendiente, porque usar el enlace de recuperación prueba que la casilla es suya. Un restablecimiento rechazado MUST no cambiar el estado de verificación.

#### Scenario: Restablecimiento de un usuario pendiente de verificación
- **WHEN** un usuario con el email pendiente restablece su contraseña con un token de recuperación vigente
- **THEN** recibe 200, su email queda verificado, el enlace de verificación que tenía deja de servir y puede ingresar con la contraseña nueva

#### Scenario: Restablecimiento rechazado
- **WHEN** un usuario pendiente usa un token de recuperación vencido
- **THEN** el sistema responde 400 y el usuario sigue pendiente de verificación
