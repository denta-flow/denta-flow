## ADDED Requirements

### Requirement: Arranque con las variables de la nube
Con el perfil `prod`, el backend SHALL arrancar tomando de variables de entorno la base, la clave de firma, el administrador inicial, los orígenes del frontend, el correo SMTP y la credencial de tareas.

#### Scenario: Configuración completa
- **WHEN** el backend arranca en `prod` con todas las variables de la guía de despliegue
- **THEN** crea el administrador inicial, usa el canal SMTP y `GET /actuator/health` responde 200 con solo `{"status":"UP"}`, sin autenticación

### Requirement: Blueprint de la API sin secretos
El repositorio SHALL incluir un `render.yaml` que describa el servicio de la API y nombre sus variables de entorno. MUST NOT contener valores secretos ni usar un puerto SMTP bloqueado por el plan gratuito de Render (25, 465 o 587).

#### Scenario: Variables secretas
- **WHEN** se revisa `render.yaml`
- **THEN** las contraseñas, las claves y la URL de la base no tienen valor: se cargan en el panel o las genera Render

### Requirement: Pruebas sin correos reales
Las pruebas automatizadas, incluidas las de `it-mysql`, MUST NOT enviar correos por un servidor SMTP externo, aunque el `.env` local tenga `APP_MAIL_MODO=smtp`.

#### Scenario: Entorno local con SMTP activo
- **GIVEN** un `.env` con `APP_MAIL_MODO=smtp`
- **WHEN** se corre `./mvnw verify -Pit-mysql`
- **THEN** los correos quedan en el canal simulado
