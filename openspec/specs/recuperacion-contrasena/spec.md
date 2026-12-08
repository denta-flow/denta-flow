# recuperacion-contrasena Specification

## Purpose

Permitir que el personal del consultorio recupere el acceso por su cuenta, con un enlace de un solo uso enviado a su email, sin revelar qué emails tienen cuenta y sin dejar tokens, emails ni contraseñas en URLs de la API ni en los logs (Ley 25.326, US-003).

## Requirements

### Requirement: Pedido de recuperación con respuesta genérica
`POST /api/auth/recuperar-contrasena` SHALL ser público y recibir el email en el cuerpo. MUST responder siempre 200 con el mismo mensaje genérico, exista o no el email. Solo si corresponde a un usuario activo SHALL generar un token y enviar por email el enlace `/restablecer-contrasena?token=...` del frontend, después de confirmar la transacción.

#### Scenario: Email de un usuario activo
- **WHEN** alguien pide recuperar la contraseña de `recepcion@example.com`, que está activo
- **THEN** recibe 200 con el mensaje genérico y ese email recibe un enlace de restablecimiento

#### Scenario: Email inexistente o usuario desactivado
- **WHEN** alguien pide recuperar la contraseña de un email sin cuenta o de un usuario desactivado
- **THEN** recibe el mismo 200 con el mismo mensaje y no se envía ningún email ni se crea ningún token

#### Scenario: Email mal formado
- **WHEN** se envía el pedido sin email o con un email sin formato válido
- **THEN** el sistema responde 400 sin repetir el valor enviado

### Requirement: Token de un solo uso con vencimiento
El token SHALL tener 256 bits aleatorios y vencer a los 60 minutos. La base MUST guardar solo su hash SHA-256, nunca el token. Un token SHALL servir una sola vez, y al pedir uno nuevo los anteriores vigentes del mismo usuario MUST dejar de valer.

#### Scenario: Solo se guarda el hash
- **WHEN** se genera un token de recuperación
- **THEN** la tabla `tokens_recuperacion_contrasena` guarda su hash, el vencimiento a 60 minutos y ningún valor igual al token enviado

#### Scenario: Un pedido nuevo invalida el anterior
- **WHEN** un usuario pide dos veces la recuperación y usa el primer enlace
- **THEN** el restablecimiento se rechaza porque solo vale el último enlace

### Requirement: Restablecimiento de la contraseña
`POST /api/auth/restablecer-contrasena` SHALL ser público, recibir en el cuerpo el token y la contraseña nueva, y aplicar la política de contraseñas del alta de usuarios. Con un token vigente y sin usar de un usuario activo MUST reemplazar el hash de la credencial, marcar el token como usado y responder 200. Con un token inexistente, vencido, usado o de un usuario desactivado MUST responder 400 con un mensaje que no distinga el motivo.

#### Scenario: Restablecimiento correcto
- **WHEN** el usuario envía un token vigente y una contraseña de 12 caracteres
- **THEN** recibe 200, puede ingresar con la contraseña nueva y no con la anterior

#### Scenario: Token vencido o ya usado
- **WHEN** se usa un token 61 minutos después de pedirlo, o por segunda vez
- **THEN** el sistema responde 400 "El enlace no es válido o venció. Pedí uno nuevo." y la contraseña no cambia

#### Scenario: Contraseña fuera de la política
- **WHEN** se envía un token vigente con una contraseña de 5 caracteres
- **THEN** el sistema responde 400 con el motivo de la política y el token sigue sin usar

### Requirement: Límite de pedidos por origen en las acciones de cuenta
Los pedidos públicos de recuperación SHALL limitarse a 5 por dirección IP en una ventana de 10 minutos. Al superarlo MUST responder 429 con `Retry-After` y no enviar emails. La IP no SHALL quedar en los logs.

#### Scenario: Sexto pedido en diez minutos
- **WHEN** el mismo origen pide la recuperación por sexta vez en 10 minutos
- **THEN** recibe 429 con `Retry-After` y no se envía ningún email

### Requirement: Datos de la recuperación fuera de los logs
Ni el email, ni el token, ni la contraseña SHALL aparecer en los logs ni en los mensajes de error de la recuperación y el restablecimiento. Los registros MUST identificar al usuario solo por su id.

#### Scenario: Log de un restablecimiento
- **WHEN** un usuario restablece su contraseña
- **THEN** los logs registran el id del usuario y no contienen su email, el token ni la contraseña

### Requirement: Pantallas de recuperación y restablecimiento
El frontend SHALL ofrecer `/recuperar-contrasena` (email) y `/restablecer-contrasena` (contraseña nueva y su confirmación, con el token de la URL), públicas, mobile-first, accesibles (WCAG 2.1 AA), en modo claro y oscuro y con un enlace para volver a `/ingresar`. MUST mostrar el mensaje genérico tras el pedido y, tras restablecer, invitar a ingresar.

#### Scenario: Pedido desde la pantalla
- **WHEN** el usuario escribe su email en `/recuperar-contrasena` y envía
- **THEN** ve el mensaje genérico anunciado a lectores de pantalla y el enlace "Volver a ingresar"

#### Scenario: Restablecer con confirmación distinta
- **WHEN** en `/restablecer-contrasena` la confirmación no coincide con la contraseña nueva
- **THEN** la pantalla muestra "Las contraseñas no coinciden" junto al campo y no llama a la API

#### Scenario: Restablecer sin token en la URL
- **WHEN** alguien abre `/restablecer-contrasena` sin `token`
- **THEN** la pantalla avisa que el enlace no es válido y ofrece pedir uno nuevo

### Requirement: El restablecimiento verifica el email
Un restablecimiento de contraseña correcto SHALL dejar el email del usuario verificado e invalidar el token de verificación que tuviera pendiente, porque usar el enlace de recuperación prueba que la casilla es suya. Un restablecimiento rechazado MUST no cambiar el estado de verificación.

#### Scenario: Restablecimiento de un usuario pendiente de verificación
- **WHEN** un usuario con el email pendiente restablece su contraseña con un token de recuperación vigente
- **THEN** recibe 200, su email queda verificado, el enlace de verificación que tenía deja de servir y puede ingresar con la contraseña nueva

#### Scenario: Restablecimiento rechazado
- **WHEN** un usuario pendiente usa un token de recuperación vencido
- **THEN** el sistema responde 400 y el usuario sigue pendiente de verificación
