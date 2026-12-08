# Spec Delta

## MODIFIED Requirements

### Requirement: Administrador inicial
Al arrancar, si no existe ningún administrador activo y están definidas las variables `APP_ADMIN_EMAIL` y `APP_ADMIN_PASSWORD`, el sistema SHALL crear un usuario administrador activo y con el email verificado con esos datos. Si ya existe un administrador activo MUST no hacer nada; si faltan las variables MUST avisar en el log sin mostrar su valor.

#### Scenario: Primer arranque con variables definidas
- **WHEN** el backend arranca con la tabla de usuarios vacía y las dos variables definidas
- **THEN** existe un usuario administrador activo y verificado con ese email, que puede ingresar con esa contraseña sin pasar por el correo de verificación

#### Scenario: Ya hay un administrador
- **WHEN** el backend arranca y ya existe un administrador activo
- **THEN** no se crea ni se modifica ningún usuario

#### Scenario: Faltan las variables
- **WHEN** el backend arranca sin administradores activos y sin `APP_ADMIN_EMAIL` o `APP_ADMIN_PASSWORD`
- **THEN** arranca igual, registra en el log una advertencia sin datos sensibles y no crea ningún usuario

### Requirement: Pantalla de ingreso
El frontend SHALL ofrecer una pantalla de ingreso con email y contraseña, usable desde el celular y accesible (WCAG 2.1 AA): campos con etiqueta, errores anunciados a lectores de pantalla y foco en el primer campo inválido. Tras un ingreso correcto MUST llevar al usuario a la página protegida que pidió o, si no pidió ninguna, al panel interno. SHALL permitir mostrar u ocultar la contraseña, recordar solo el email, avisar Bloq Mayús y enlazar a recuperación y solicitud de acceso.

#### Scenario: Ingreso desde la pantalla
- **WHEN** el usuario completa email y contraseña correctos y envía el formulario
- **THEN** entra al panel interno y ve su email y su rol

#### Scenario: Credenciales incorrectas en la pantalla
- **WHEN** el usuario envía una contraseña incorrecta
- **THEN** la pantalla muestra "Email o contraseña incorrectos", lo anuncia a lectores de pantalla y conserva el email cargado

#### Scenario: Email sin verificar en la pantalla
- **WHEN** la API responde 403 al ingreso porque el email está pendiente de verificación
- **THEN** la pantalla muestra el mensaje de confirmar el email desde el correo recibido, lo anuncia a lectores de pantalla, conserva el email cargado y no entra al panel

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
