# verificacion-email-personal Specification

## Purpose

Comprueba que el email de cada usuario del personal (administrador, recepción o profesional) sea una casilla real de esa persona antes de dejarla ingresar, sin cambiar la reserva sin cuenta de los pacientes.

## Requirements

### Requirement: Estado de verificación del email
Cada usuario del personal SHALL tener un estado de verificación del email: verificado o pendiente. Las respuestas de la API con datos de un usuario (`GET /api/usuarios`, alta, cambios, `POST /api/auth/login` y `GET /api/auth/yo`) MUST incluir ese estado como `emailVerificado`, sin exponer nunca el token ni su hash.

#### Scenario: Estado en el listado
- **WHEN** el administrador consulta `GET /api/usuarios` con un usuario verificado y otro pendiente
- **THEN** cada uno trae `emailVerificado` con su valor y ninguno incluye un token ni su hash

#### Scenario: Usuarios anteriores a la verificación
- **WHEN** se aplica la migración sobre una base con usuarios ya creados
- **THEN** todos quedan con `emailVerificado` verdadero y pueden seguir ingresando

### Requirement: Token de verificación de un solo uso que vence a las 24 horas
Al dejar a un usuario pendiente, el sistema SHALL emitir un token aleatorio de al menos 256 bits y guardar solo su hash. El token MUST vencer 24 horas después de emitido, servir una sola vez y quedar sin efecto cuando se emite uno nuevo para el mismo usuario.

#### Scenario: Solo vale el último token
- **WHEN** el administrador reenvía la verificación y la persona usa el enlace del correo anterior
- **THEN** el sistema responde 400 con el mensaje de enlace inválido y el usuario sigue pendiente

#### Scenario: Token vencido
- **WHEN** la persona usa el enlace 24 horas y 1 minuto después de emitido
- **THEN** el sistema responde 400 con el mensaje de enlace inválido y el usuario sigue pendiente

### Requirement: Correo de verificación
Al dejar a un usuario pendiente, el sistema SHALL enviar a su email un correo con versión HTML y de texto plano que incluya el enlace `<APP_BASE_URL>/verificar-email?token=<token>` y diga que vence en 24 horas. El envío MUST hacerse después de confirmar la operación, sin demorar la respuesta, y una falla de envío MUST no deshacer el alta ni el cambio.

#### Scenario: Envío al dar de alta
- **WHEN** el administrador crea un usuario de recepción
- **THEN** a ese email llega un correo con asunto de verificación, cuerpo HTML y de texto, y el enlace a `/verificar-email` con el token

#### Scenario: Falla el servidor de correo
- **WHEN** el servidor SMTP rechaza el envío del correo de verificación
- **THEN** el usuario igual queda creado y pendiente, y el administrador puede reenviar la verificación

### Requirement: Verificación pública del email
`POST /api/auth/verificar-email` SHALL ser público y recibir `{ "token": "…" }`. Con un token vigente MUST marcar el email como verificado, invalidar el token y responder 200 con un mensaje de confirmación. Con un token inexistente, vencido o ya usado MUST responder 400 con el mensaje "El enlace de verificación no es válido o venció. Pedile al administrador que te lo reenvíe.", sin distinguir el motivo.

#### Scenario: Verificación correcta
- **WHEN** la persona envía el token vigente que recibió por correo
- **THEN** recibe 200, su usuario queda verificado y puede ingresar

#### Scenario: Token reutilizado
- **WHEN** se envía por segunda vez un token que ya verificó el email
- **THEN** el sistema responde 400 con el mensaje de enlace inválido

#### Scenario: Token vacío
- **WHEN** se envía el cuerpo sin token o con el token vacío
- **THEN** el sistema responde 400 indicando que falta el token

### Requirement: Reenvío de la verificación por el administrador
Solo el administrador SHALL poder reenviar el correo de verificación con `POST /api/usuarios/{id}/reenviar-verificacion`. MUST emitir un token nuevo, dejar sin efecto el anterior, enviar el correo y responder 202. Sobre un usuario ya verificado MUST responder 409 sin enviar nada; sobre un usuario inexistente, 404.

#### Scenario: Reenvío de un enlace vencido
- **WHEN** el administrador reenvía la verificación de un usuario pendiente cuyo enlace venció
- **THEN** recibe 202 y al usuario le llega un correo con un enlace nuevo que funciona

#### Scenario: Usuario ya verificado
- **WHEN** el administrador pide reenviar la verificación de un usuario verificado
- **THEN** el sistema responde 409 y no envía ningún correo

#### Scenario: Otros roles no reenvían
- **WHEN** recepción o un profesional piden reenviar una verificación
- **THEN** reciben 403

### Requirement: Ingreso bloqueado hasta verificar
Ante el email y la contraseña correctos de un usuario activo con el email pendiente, `POST /api/auth/login` SHALL responder 403 con el mensaje "Tenés que confirmar tu email antes de ingresar. Buscá el correo de verificación que te enviamos." y no emitir ningún token. Ante credenciales incorrectas MUST seguir respondiendo 401 genérico, aunque el usuario esté pendiente.

#### Scenario: Ingreso antes de verificar
- **WHEN** un usuario pendiente ingresa con su contraseña correcta
- **THEN** recibe 403 con el mensaje de confirmar el email y ningún token

#### Scenario: Contraseña incorrecta de un usuario pendiente
- **WHEN** un usuario pendiente ingresa con una contraseña incorrecta
- **THEN** recibe 401 "Email o contraseña incorrectos", igual que cualquier otro usuario

#### Scenario: Ingreso después de verificar
- **WHEN** el usuario verifica su email y vuelve a ingresar con su contraseña correcta
- **THEN** recibe 200 con su token

### Requirement: Datos de la verificación fuera de los logs
Los logs de la emisión, el envío, el reenvío y la verificación MUST llevar solo el id del usuario: nunca el email, el token ni su hash.

#### Scenario: Log de una verificación
- **WHEN** un usuario verifica su email
- **THEN** el log registra el id del usuario y no contiene su email ni el token

### Requirement: Pantalla de verificación del email
El frontend SHALL ofrecer la ruta pública `/verificar-email`, que lee `token` de la URL y llama a la API al cargar, una sola vez. MUST mostrar un estado de carga, la confirmación con un acceso a `/ingresar` o el mensaje de enlace inválido, y anunciar el resultado a lectores de pantalla (WCAG 2.1 AA), usable desde el celular.

#### Scenario: Enlace válido
- **WHEN** la persona abre `/verificar-email?token=<vigente>`
- **THEN** ve que su email quedó confirmado y un botón "Ingresar" hacia `/ingresar`

#### Scenario: Enlace vencido o inválido
- **WHEN** la API responde 400
- **THEN** la pantalla muestra el mensaje de la API y no ofrece ingresar como si estuviera confirmado

#### Scenario: Enlace sin token
- **WHEN** la persona abre `/verificar-email` sin el parámetro `token`
- **THEN** la pantalla muestra que el enlace está incompleto y no llama a la API
