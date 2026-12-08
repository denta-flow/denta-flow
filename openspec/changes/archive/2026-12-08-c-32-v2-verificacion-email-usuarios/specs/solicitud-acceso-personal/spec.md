# Spec Delta

## MODIFIED Requirements

### Requirement: Aprobación y rechazo por el administrador
Solo el administrador SHALL listar las solicitudes pendientes (`GET /api/usuarios/solicitudes`), aprobarlas (`POST /api/usuarios/solicitudes/{id}/aprobar` con rol y, si es profesional, el profesional a vincular) y rechazarlas (`POST .../rechazar`). Aprobar MUST crear un usuario activo y pendiente de verificación del email, con las validaciones del alta y la contraseña elegida por quien pidió acceso, y enviarle el correo de verificación; resolver una solicitud ya resuelta MUST responder 409.

#### Scenario: Aprobar como profesional
- **WHEN** el administrador aprueba una solicitud de rol `profesional` vinculándola a un profesional sin usuario
- **THEN** se crea el usuario activo vinculado y pendiente de verificación, la solicitud queda aprobada, le llega el correo de verificación y, después de verificar, la persona ingresa con la contraseña que eligió

#### Scenario: Aprobar profesional sin vínculo
- **WHEN** el administrador aprueba como `profesional` sin indicar el profesional
- **THEN** el sistema responde 400 y la solicitud sigue pendiente

#### Scenario: Otros roles no gestionan solicitudes
- **WHEN** recepción o un profesional piden el listado o intentan aprobar
- **THEN** reciben 403

#### Scenario: Rechazo
- **WHEN** el administrador rechaza una solicitud pendiente
- **THEN** la solicitud queda rechazada, no se crea ningún usuario y sale del listado de pendientes
