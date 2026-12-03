# correo-transaccional Specification

## Purpose

Definir por dónde salen los correos transaccionales de DentaFlow (simulado, consola o SMTP real), cómo se valida la configuración SMTP al arrancar sin exponer credenciales, con qué remitente y diseño se envían y cómo se arman sus enlaces con `APP_BASE_URL` (RN-NO, Ley 25.326).

## Requirements

### Requirement: Modo de envío configurable
El backend SHALL elegir el canal de los correos con `APP_MAIL_MODO`: `simulado` (por defecto, en memoria y sin conexión), `consola` (sinónimo de `simulado`) o `smtp` (envío real con `SPRING_MAIL_*`). Un valor desconocido MUST impedir el arranque. El canal simulado MUST NOT escribir el contenido de los correos en los logs.

#### Scenario: Sin modo definido
- **WHEN** el backend arranca sin `APP_MAIL_MODO`
- **THEN** usa el canal simulado y no abre conexiones SMTP

#### Scenario: Modo consola
- **WHEN** el backend arranca con `APP_MAIL_MODO=consola`
- **THEN** usa el canal simulado

#### Scenario: Modo desconocido
- **WHEN** el backend arranca con `APP_MAIL_MODO=smpt`
- **THEN** el arranque falla

### Requirement: Configuración SMTP validada al arrancar
Con `APP_MAIL_MODO=smtp` el backend MUST fallar al arrancar si falta o es inválida alguna de `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT` (1 a 65535), `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` o `APP_MAIL_FROM`. También MUST fallar si el servidor o el remitente usan un dominio de ejemplo (`.example`, `.invalid`, `.test`, `.local`, `example.com`). El error MUST nombrar todas las variables con problemas y MUST NOT incluir sus valores.

#### Scenario: Configuración completa
- **WHEN** el backend arranca en modo `smtp` con servidor `smtp-relay.brevo.com`, puerto `587`, usuario, contraseña y un remitente real
- **THEN** arranca con el canal SMTP

#### Scenario: Faltan credenciales
- **WHEN** el backend arranca en modo `smtp` sin `SPRING_MAIL_USERNAME` ni `SPRING_MAIL_PASSWORD`
- **THEN** el arranque falla con un mensaje que nombra ambas variables

#### Scenario: Servidor de ejemplo
- **WHEN** el backend arranca en modo `smtp` con `SPRING_MAIL_HOST=smtp.proveedor.example`
- **THEN** el arranque falla nombrando `SPRING_MAIL_HOST`

#### Scenario: Remitente por defecto
- **WHEN** el backend arranca en modo `smtp` sin `APP_MAIL_FROM`, con el remitente por defecto `turnos@dentaflow.local`
- **THEN** el arranque falla nombrando `APP_MAIL_FROM`

#### Scenario: Error sin secretos
- **WHEN** el arranque falla en modo `smtp` con la contraseña `claveSecreta123`
- **THEN** el mensaje no contiene `claveSecreta123`

### Requirement: Arranque SMTP informado sin credenciales
Al arrancar en modo `smtp` el backend SHALL registrar una línea con el servidor, el puerto y el remitente, y el usuario SMTP enmascarado (solo el dominio, si es un email). MUST NOT registrar la contraseña ni el usuario completo.

#### Scenario: Log de arranque
- **WHEN** el backend arranca en modo `smtp` con el usuario `cuenta123@smtp-brevo.com`
- **THEN** el log muestra `***@smtp-brevo.com`, y no `cuenta123` ni la contraseña

### Requirement: Remitente con el nombre de la marca
Cada correo SHALL salir con el remitente `DentaFlow <APP_MAIL_FROM>`, dirigido solo al destinatario del aviso, en UTF-8, con versión de texto plano y versión HTML.

#### Scenario: Envío por un servidor SMTP de prueba
- **WHEN** se envía un correo en modo `smtp` a un servidor SMTP en memoria
- **THEN** el servidor recibe un mensaje de `DentaFlow <turnos@…>` para el destinatario, con el asunto y las dos versiones del cuerpo

### Requirement: Diseño común legible en clientes web
Todas las plantillas de correo SHALL usar un diseño HTML común compatible con Gmail. Ese diseño tiene documento completo en español, tabla centrada de hasta 600 px, estilos en línea, enlaces como botones, el nombre de la marca, una etiqueta de estado y un pie de privacidad. MUST NOT usar scripts, imágenes ni hojas de estilo externas. Todo dato variable MUST ir escapado.

#### Scenario: Recuperación de contraseña
- **WHEN** se arma el correo de recuperación
- **THEN** el HTML es un documento completo con `lang="es"`, un botón "Elegir una contraseña nueva" con el enlace y ningún `<script>` ni recurso externo

#### Scenario: Oferta de lista de espera
- **WHEN** se arma el correo de oferta para "<b>Ana</b>"
- **THEN** el HTML muestra el nombre escapado dentro del diseño común

### Requirement: Enlaces armados con APP_BASE_URL
Los enlaces de los correos SHALL armarse sobre `APP_BASE_URL` sin barras finales. Son `/turno/<token>/confirmar|cancelar|reprogramar`, `/restablecer-contrasena?token=<token>` y `/lista-espera/aceptar?token=<token>`. Cada token MUST ir codificado como componente de URL.

#### Scenario: Base con barra final
- **GIVEN** `APP_BASE_URL=https://turnos.consultorio.com.ar/`
- **WHEN** se arma el enlace de recuperación con el token `abc_123-XYZ`
- **THEN** el enlace es `https://turnos.consultorio.com.ar/restablecer-contrasena?token=abc_123-XYZ`

#### Scenario: Token con caracteres reservados
- **WHEN** se arma el enlace de aceptación de una oferta con el token `a+b/c=`
- **THEN** el enlace termina en `/lista-espera/aceptar?token=a%2Bb%2Fc%3D`

### Requirement: Comprobante al confirmar la asistencia
Cuando el paciente confirma su asistencia desde el enlace y el turno pasa de `pendiente` a `confirmado`, el sistema SHALL enviarle un correo con el asunto `Confirmación de asistencia · DentaFlow` y el diseño común. El correo informa la fecha y la hora de Argentina, la prestación, el profesional, los enlaces para reprogramar y cancelar, y el plazo para usarlos.

#### Scenario: Confirmación desde el enlace
- **GIVEN** un turno `pendiente` y la anticipación mínima en 24 horas
- **WHEN** el paciente confirma su asistencia
- **THEN** recibe un correo con los datos del turno, los enlaces `/turno/<token>/reprogramar` y `/turno/<token>/cancelar`, y el aviso "hasta 24 horas antes del horario del turno"

### Requirement: Comprobante único que no afecta la confirmación
Repetir la confirmación MUST NOT enviar otro comprobante. Una falla del envío MUST NOT revertir la confirmación, y el log MUST llevar solo el id del turno. El comprobante MUST NOT enviarse a pacientes anonimizados ni cuando confirma el personal.

#### Scenario: Confirmación repetida
- **GIVEN** un turno que el paciente ya confirmó
- **WHEN** vuelve a confirmarlo
- **THEN** recibe 200 y no sale otro correo

#### Scenario: Falla del proveedor
- **GIVEN** un servidor SMTP que no responde
- **WHEN** el paciente confirma su asistencia
- **THEN** el turno queda `confirmado` y el log informa la falla con el id del turno, sin email, nombre ni token

### Requirement: Un correo por cada acción sobre el turno
El sistema SHALL enviar al paciente un correo por cada reserva online, aceptación de una oferta de lista de espera, reprogramación o cancelación de su turno. La reserva y la aceptación usan el asunto `Reservaste tu turno · DentaFlow`; la reprogramación, `Turno reprogramado · DentaFlow`; la cancelación, `Turno cancelado · DentaFlow`. Los avisos de reprogramación y cancelación SHALL salir sin importar quién hizo el cambio. Los enlaces MUST seguir funcionando después de varias reprogramaciones.

#### Scenario: Ciclo completo de un turno
- **WHEN** el paciente reserva, confirma, reprograma dos veces y cancela, siempre desde los enlaces del último correo
- **THEN** recibe cinco correos, y cada reprogramación muestra el horario nuevo y el anterior

#### Scenario: Reprogramación de un turno pendiente
- **WHEN** el paciente reprograma un turno `pendiente`
- **THEN** el correo ofrece "Confirmar turno", "Reprogramar nuevamente" y "Cancelar turno"

#### Scenario: Reprogramación de un turno confirmado
- **WHEN** el paciente reprograma un turno `confirmado`
- **THEN** el turno sigue `confirmado` y el correo no pide confirmarlo de nuevo

#### Scenario: Cancelación
- **WHEN** se cancela un turno
- **THEN** el correo muestra sus datos y el botón "Reservar un nuevo turno" hacia `<APP_BASE_URL>/reservar`, sin el token del turno

### Requirement: Avisos del turno sin duplicados y sin efecto sobre el cambio
Los correos de reprogramación y cancelación MUST salir después del commit, solo si cambió el horario, el profesional o el estado. Repetir el mismo pedido MUST NOT enviar otro correo. Una falla transitoria SHALL reintentarse hasta tres intentos. Si el envío falla, el cambio MUST quedar guardado y el log MUST llevar solo el id del turno. MUST NOT enviarse a pacientes anonimizados.

#### Scenario: Pedido repetido
- **WHEN** el paciente envía dos veces la misma reprogramación
- **THEN** recibe un solo correo

#### Scenario: Solo cambia el sillón
- **WHEN** el turno pasa a otro sillón en el mismo horario y con el mismo profesional
- **THEN** no sale ningún correo

#### Scenario: Proveedor caído
- **GIVEN** un servidor SMTP que no responde
- **WHEN** el paciente reprograma y después cancela
- **THEN** el turno queda `cancelado` y el log informa las fallas con el id del turno, sin email, nombre ni token

### Requirement: Contenido completo de los correos del turno
Cada correo de un turno SHALL traer, en texto plano y en HTML, una etiqueta de estado y una ficha con el nombre de pila del paciente, la prestación, la duración en minutos, el profesional, la fecha y hora de Argentina y el estado. MUST NOT incluir DNI, apellido ni teléfono del paciente.

#### Scenario: Ficha del turno
- **WHEN** Carla reserva "Limpieza" con Ana Pérez para el 2 de diciembre de 2026 a las 10:00
- **THEN** el correo dice "Pendiente de confirmación", "30 minutos" y "miércoles 02/12/2026 10:00 (hora de Argentina)"

### Requirement: Colores legibles en modo claro y oscuro
Cada bloque con texto del HTML MUST definir su fondo y su color, para mantener el contraste si el cliente de correo está en modo oscuro.

#### Scenario: Cliente en modo oscuro
- **WHEN** se abre el correo de cancelación con el modo oscuro activo
- **THEN** los textos y los botones se leen sobre el fondo de su bloque

### Requirement: Información útil y contacto en los correos del turno
Cada correo de un turno SHALL traer el horario de atención del consultorio, si hay horarios cargados, el contacto y el aviso de la Ley 25.326. Salvo en la cancelación, SHALL recomendar llegar 10 minutos antes y explicar hasta cuándo se gestiona online según `anticipacion-minima-horas`. El enlace de WhatsApp SHALL aparecer solo si hay un número argentino válido configurado.

#### Scenario: WhatsApp configurado
- **GIVEN** `APP_WHATSAPP_CONSULTORIO=5491155550000`
- **WHEN** se envía un correo del turno
- **THEN** el pie enlaza a `https://wa.me/5491155550000`

#### Scenario: Sin WhatsApp
- **GIVEN** `APP_WHATSAPP_CONSULTORIO` y `VITE_WHATSAPP_CONSULTORIO` vacías
- **WHEN** se envía un correo del turno
- **THEN** el pie muestra el contacto del consultorio, sin enlace de WhatsApp
