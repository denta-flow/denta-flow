# Spec Delta

## MODIFIED Requirements

### Requirement: Alta de usuario por el administrador
El administrador SHALL poder crear un usuario con email, contraseña y un rol (`administrador`, `recepcion` o `profesional`). El usuario MUST quedar activo y pendiente de verificación del email, y el email MUST guardarse normalizado (sin espacios al inicio o al final y en minúsculas). La respuesta MUST incluir los datos del usuario sin la credencial.

#### Scenario: Alta de un usuario de recepción
- **WHEN** el administrador crea el usuario `recepcion@example.com` con una contraseña válida y rol `recepcion`
- **THEN** recibe 201 con el id, el email, el rol, el estado activo y `emailVerificado` en falso, sin la contraseña ni su hash, y a ese email se envía el correo de verificación

#### Scenario: Rol inexistente
- **WHEN** el administrador intenta crear un usuario con el rol `superusuario`
- **THEN** el sistema responde 400 indicando los roles válidos y no crea nada

#### Scenario: Email mal formado
- **WHEN** el administrador intenta crear un usuario con el email `recepcion-sin-arroba`
- **THEN** el sistema responde 400 indicando que el email no es válido

### Requirement: Listado de usuarios
El administrador SHALL poder listar todos los usuarios, activos e inactivos, con id, email, rol, profesional vinculado, estado y estado de verificación del email, ordenados por id y sin datos de la credencial ni del token de verificación.

#### Scenario: Listado completo
- **WHEN** el administrador consulta `GET /api/usuarios` con un usuario activo y uno desactivado
- **THEN** recibe ambos, cada uno con su estado y su `emailVerificado`, y ninguno incluye la contraseña, el hash ni el token

### Requirement: Pantalla de gestión de usuarios
El frontend SHALL ofrecer al administrador una pantalla de usuarios con el listado (email, rol con su nombre visible, profesional vinculado, estado y verificación del email), legible en el celular y en escritorio y accesible (WCAG 2.1 AA). El acceso desde el panel MUST mostrarse solo a administradores.

#### Scenario: Listado en la pantalla
- **WHEN** el administrador abre la pantalla de usuarios
- **THEN** ve todos los usuarios, activos e inactivos, con su email, rol, profesional vinculado, estado y la marca "Verificado" o "Pendiente de verificación"

#### Scenario: Acceso solo para administradores
- **WHEN** un usuario con rol `recepcion` entra al panel
- **THEN** no ve el acceso a la pantalla de usuarios

### Requirement: Modificación y baja desde la pantalla
Desde el listado, el administrador SHALL poder cambiar el rol (y el profesional vinculado), cambiar el email, desactivar o reactivar, blanquear la contraseña y, si el email está pendiente, reenviar la verificación de cada usuario. La desactivación MUST pedir confirmación. Sobre su propio usuario estas acciones MUST no estar disponibles.

#### Scenario: Cambio de rol desde la pantalla
- **WHEN** el administrador cambia el rol de un usuario de `recepcion` a `profesional` y elige un profesional disponible
- **THEN** el listado muestra el rol y el profesional nuevos

#### Scenario: Desactivar con confirmación
- **WHEN** el administrador elige desactivar a un usuario y confirma
- **THEN** el listado lo muestra inactivo y ofrece reactivarlo

#### Scenario: Blanqueo desde la pantalla
- **WHEN** el administrador ingresa una contraseña nueva válida para otro usuario y confirma
- **THEN** la pantalla informa que la contraseña se cambió, sin mostrarla

#### Scenario: Cambio de email desde la pantalla
- **WHEN** el administrador cambia el email de otro usuario por uno válido y libre y confirma
- **THEN** el listado muestra el email nuevo como "Pendiente de verificación" y la pantalla informa que se envió el correo de verificación

#### Scenario: Reenvío desde la pantalla
- **WHEN** el administrador elige "Reenviar verificación" en un usuario pendiente
- **THEN** la pantalla informa que se envió un correo nuevo; en un usuario verificado la acción no aparece

#### Scenario: Acciones sobre el propio usuario
- **WHEN** el administrador ve su propia fila en el listado
- **THEN** las acciones de cambiar rol, cambiar email, desactivar, blanquear contraseña y reenviar verificación no están disponibles

## ADDED Requirements

### Requirement: Cambio de email por el administrador
El administrador SHALL poder cambiar el email de otro usuario con `PUT /api/usuarios/{id}/email`. El email nuevo MUST validarse y normalizarse como en el alta y ser único. Si cambia, el usuario MUST quedar pendiente, recibir en el email nuevo el correo de verificación y perder sus sesiones abiertas. Sobre su propio usuario MUST responder 409.

#### Scenario: Cambio de email correcto
- **WHEN** el administrador cambia el email de un usuario de recepción a `nueva@example.com`
- **THEN** recibe 200 con el email nuevo y `emailVerificado` en falso, el correo de verificación llega a `nueva@example.com` y el token de acceso que el usuario tenía deja de valer

#### Scenario: Email ya en uso
- **WHEN** el administrador cambia el email de un usuario por uno que ya tiene otro usuario
- **THEN** el sistema responde 409 "El email ya está en uso" y el usuario conserva su email y su estado

#### Scenario: Mismo email
- **WHEN** el administrador envía el mismo email que el usuario ya tiene, con otras mayúsculas
- **THEN** el sistema responde 200 sin cambiar el estado de verificación ni enviar ningún correo

#### Scenario: Cambio del propio email
- **WHEN** el administrador intenta cambiar su propio email
- **THEN** el sistema responde 409 y no cambia nada

#### Scenario: Otros roles no cambian emails
- **WHEN** recepción o un profesional intentan cambiar un email
- **THEN** reciben 403
