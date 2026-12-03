## MODIFIED Requirements

### Requirement: Pantalla de ingreso
El frontend SHALL ofrecer una pantalla de ingreso con email y contraseña, usable desde el celular y accesible (WCAG 2.1 AA): campos con etiqueta, errores anunciados a lectores de pantalla y foco en el primer campo inválido. Tras un ingreso correcto MUST llevar al usuario a la página protegida que pidió o, si no pidió ninguna, al panel interno. SHALL permitir mostrar u ocultar la contraseña, recordar solo el email, avisar Bloq Mayús y enlazar a recuperación y solicitud de acceso.

#### Scenario: Ingreso desde la pantalla
- **WHEN** el usuario completa email y contraseña correctos y envía el formulario
- **THEN** entra al panel interno y ve su email y su rol

#### Scenario: Credenciales incorrectas en la pantalla
- **WHEN** el usuario envía una contraseña incorrecta
- **THEN** la pantalla muestra "Email o contraseña incorrectos", lo anuncia a lectores de pantalla y conserva el email cargado

#### Scenario: Validación antes de enviar
- **WHEN** el usuario envía el formulario con el email vacío o mal formado
- **THEN** la pantalla muestra el error junto al campo, mueve el foco a ese campo y no llama a la API

#### Scenario: Demasiados intentos en la pantalla
- **WHEN** la API responde 429 al ingreso
- **THEN** la pantalla informa que hubo demasiados intentos y que se puede reintentar más tarde

#### Scenario: Mostrar y ocultar la contraseña
- **WHEN** el usuario elige el botón "Mostrar contraseña" dentro del campo
- **THEN** la contraseña se ve en texto, el botón pasa a llamarse "Ocultar contraseña" y el foco sigue en la pantalla

#### Scenario: Recordar solo el email
- **WHEN** el usuario ingresa con "Recordar mi email" tildado y después vuelve a `/ingresar`
- **THEN** el email aparece cargado, la contraseña no, y `localStorage` no guarda la contraseña; al destildar la casilla el email se borra

#### Scenario: Bloq Mayús activado
- **WHEN** el usuario escribe en la contraseña con Bloq Mayús activado
- **THEN** la pantalla muestra un aviso discreto "Bloq Mayús está activado" anunciado a lectores de pantalla

#### Scenario: Enlaces de ayuda
- **WHEN** el usuario mira debajo del botón Ingresar
- **THEN** ve "¿Olvidaste tu contraseña?" hacia `/recuperar-contrasena` y "¿No tenés cuenta? Registrate o solicitá acceso" hacia `/solicitar-acceso`

## ADDED Requirements

### Requirement: Tokens anteriores a un cambio de credencial
Cuando la contraseña de un usuario cambia, por restablecimiento o por blanqueo del administrador, el sistema SHALL guardar el instante del cambio y MUST rechazar con 401 todo token cuyo `iat` sea anterior a ese instante, aunque no haya vencido. Los tokens emitidos después del cambio SHALL seguir valiendo.

#### Scenario: Sesión abierta antes del restablecimiento
- **WHEN** un usuario restablece su contraseña y luego se usa un token que había obtenido antes
- **THEN** el request responde 401

#### Scenario: Ingreso después del cambio
- **WHEN** el usuario ingresa con su contraseña nueva después del cambio
- **THEN** el token nuevo funciona normalmente
