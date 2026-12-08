# solicitud-acceso-personal Specification

## Purpose

Permitir que una persona nueva del equipo pida acceso al panel desde una pantalla pública y que el administrador la apruebe o la rechace, creando el usuario con las mismas reglas del alta (C-04) y sin revelar qué emails ya tienen cuenta (Ley 25.326).

## Requirements

### Requirement: Solicitud pública de acceso
`POST /api/auth/solicitar-acceso` SHALL ser público y recibir nombre, email, contraseña y rol pedido (`recepcion` o `profesional`). Con datos válidos MUST guardar una solicitud pendiente con el hash de la contraseña, nunca la contraseña, y responder 202 con un mensaje genérico. No SHALL crear usuarios ni permitir ingresar hasta la aprobación.

#### Scenario: Solicitud válida
- **WHEN** alguien pide acceso como `recepcion` con nombre, un email nuevo y una contraseña de 10 caracteres
- **THEN** recibe 202 con el mensaje genérico, queda una solicitud pendiente y ese email todavía no puede ingresar

#### Scenario: Rol no permitido o datos inválidos
- **WHEN** se pide el rol `administrador`, falta el nombre o la contraseña no cumple la política
- **THEN** el sistema responde 400 indicando el dato inválido sin repetir valores y no guarda nada

### Requirement: Solicitud con email ya usado sin revelarlo
Si el email ya pertenece a un usuario o a una solicitud pendiente, el sistema SHALL responder el mismo 202 genérico sin guardar otra solicitud, de modo que la respuesta no permita saber qué emails existen.

#### Scenario: Email de un usuario existente
- **WHEN** alguien pide acceso con el email de un usuario ya registrado
- **THEN** recibe el mismo 202 y no se crea ninguna solicitud

### Requirement: Límite de solicitudes por origen
Las solicitudes de acceso SHALL limitarse a 5 por dirección IP en una ventana de 10 minutos. Al superarlo MUST responder 429 con `Retry-After`. La IP no SHALL quedar en los logs.

#### Scenario: Sexta solicitud en diez minutos
- **WHEN** el mismo origen envía su sexta solicitud en 10 minutos
- **THEN** recibe 429 con `Retry-After` y no se guarda la solicitud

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

### Requirement: Pantalla de solicitud de acceso
El frontend SHALL ofrecer `/solicitar-acceso`, pública, mobile-first, accesible y en modo claro y oscuro, con un bloque destacado para pacientes que lleva a `/reservar` y el formulario de registro del personal (nombre, email, contraseña, confirmación y rol). Tras enviar MUST informar que la cuenta quedó pendiente de activación por el administrador.

#### Scenario: Paciente que llega a la pantalla
- **WHEN** un paciente abre `/solicitar-acceso`
- **THEN** ve primero "Si sos paciente no necesitás crear cuenta" con el acceso a reservar un turno online

#### Scenario: Solicitud enviada desde la pantalla
- **WHEN** una persona completa el formulario con datos válidos y envía
- **THEN** ve el aviso de que su cuenta quedó pendiente de activación por el administrador

### Requirement: Solicitudes pendientes en la gestión de usuarios
La pantalla `/panel/usuarios` SHALL mostrar al administrador las solicitudes pendientes con nombre, email, rol pedido y fecha, y permitir aprobarlas (eligiendo rol y, si es profesional, el profesional disponible) o rechazarlas. Si no hay pendientes, la sección no SHALL mostrarse.

#### Scenario: Aprobar desde la pantalla
- **WHEN** el administrador aprueba una solicitud pendiente desde `/panel/usuarios`
- **THEN** la solicitud desaparece de pendientes y el usuario nuevo aparece en el listado activo
