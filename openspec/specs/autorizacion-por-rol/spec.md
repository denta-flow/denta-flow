# autorizacion-por-rol Specification

## Purpose
Define qué partes de la API y del panel son públicas, que todo lo demás exige un usuario autenticado con el rol adecuado verificado en el backend, y cómo responde el sistema cuando falta la autenticación o el permiso (RN-AU-02).

## Requirements

### Requirement: Denegar por defecto
Todo endpoint de la API SHALL exigir un usuario autenticado, salvo la lista explícita de rutas públicas. Un endpoint nuevo MUST nacer protegido sin necesidad de configurarlo.

#### Scenario: Endpoint protegido sin token
- **WHEN** se llama a un endpoint no público sin header `Authorization`
- **THEN** el sistema responde 401 y no ejecuta la operación

#### Scenario: Ruta inexistente sin token
- **WHEN** se llama sin token a una ruta de la API que no existe
- **THEN** el sistema responde 401, sin revelar qué rutas existen

### Requirement: Rutas públicas
Las únicas rutas SHALL accesibles sin autenticación de usuario son: `GET /actuator/health`, `POST /api/auth/login`, la documentación OpenAPI (`/v3/api-docs/**`, `/swagger-ui/**`) y el prefijo `/api/publico/**`, reservado para la reserva online del paciente (C-10, C-16). El prefijo `/api/tareas/**` tampoco usa el token del personal: MUST autenticarse con la credencial de tarea (`X-Tarea-Token`, C-18) y rechazar con 401 cualquier llamada sin ella.

#### Scenario: Estado de salud sin token
- **WHEN** se consulta `GET /actuator/health` sin token
- **THEN** responde 200, sin datos personales

#### Scenario: Login sin token
- **WHEN** se llama a `POST /api/auth/login` sin token
- **THEN** el sistema procesa el ingreso

#### Scenario: Tarea sin credencial de tarea
- **WHEN** se llama a `POST /api/tareas/recordatorios` sin `X-Tarea-Token`, aunque se envíe un JWT válido del personal
- **THEN** el sistema responde 401 y no ejecuta la tarea

### Requirement: Rol verificado en el backend
Cada endpoint protegido SHALL declarar qué roles lo pueden usar según la matriz de permisos de `03_actores_y_roles.md`, y el backend MUST rechazar con 403 a un usuario autenticado cuyo rol no esté permitido, aunque la UI no le muestre la opción.

#### Scenario: Recepción intenta gestionar usuarios
- **WHEN** un usuario con rol `recepcion` llama a `GET /api/usuarios`
- **THEN** el sistema responde 403 y no devuelve datos

#### Scenario: Profesional intenta gestionar usuarios
- **WHEN** un usuario con rol `profesional` llama a `POST /api/usuarios`
- **THEN** el sistema responde 403 y no crea ningún usuario

#### Scenario: Administrador gestiona usuarios
- **WHEN** un usuario con rol `administrador` llama a `GET /api/usuarios`
- **THEN** el sistema responde 200 con la lista de usuarios

### Requirement: Errores de acceso en JSON
Las respuestas 401 y 403 SHALL tener cuerpo JSON en formato de problema (RFC 9457) con un título y un detalle en español, sin trazas ni datos internos. La 401 MUST incluir el header `WWW-Authenticate: Bearer`.

#### Scenario: Cuerpo de una 401
- **WHEN** se llama a un endpoint protegido sin token
- **THEN** la respuesta es 401 con `Content-Type: application/problem+json`, el header `WWW-Authenticate: Bearer` y un detalle que indica que hace falta ingresar

#### Scenario: Cuerpo de una 403
- **WHEN** un usuario autenticado llama a un endpoint que su rol no permite
- **THEN** la respuesta es 403 con `Content-Type: application/problem+json` y un detalle que indica que no tiene permiso

### Requirement: Origen del frontend permitido
La API SHALL aceptar requests de navegador con el header `Authorization` solo desde los orígenes configurados del frontend: `APP_BASE_URL` y, si está definida, la lista separada por comas de `APP_CORS_ORIGINS`. MUST no habilitar cookies ni credenciales de navegador entre sitios.

#### Scenario: Origen del frontend
- **WHEN** el navegador hace una consulta previa (preflight) desde el origen configurado del frontend pidiendo el header `Authorization`
- **THEN** la API la autoriza

#### Scenario: Origen adicional
- **GIVEN** `APP_BASE_URL=https://turnos.example` y `APP_CORS_ORIGINS=https://vista-previa.example`
- **WHEN** el navegador hace una consulta previa desde cualquiera de los dos
- **THEN** la API la autoriza

#### Scenario: Origen desconocido
- **WHEN** el navegador hace una consulta previa desde un origen que no está configurado
- **THEN** la API no la autoriza

### Requirement: Rutas del panel protegidas por rol en el frontend
El frontend SHALL redirigir a la pantalla de ingreso a quien entre sin sesión a una ruta del panel interno, recordando la ruta pedida, y MUST mostrar un aviso de acceso denegado a quien tenga sesión pero no el rol que la ruta requiere. Esta protección es de usabilidad: la autorización real es la del backend.

#### Scenario: Ruta del panel sin sesión
- **WHEN** alguien sin sesión abre una ruta del panel interno
- **THEN** ve la pantalla de ingreso y, tras ingresar, vuelve a la ruta que había pedido

#### Scenario: Ruta de otro rol
- **WHEN** un usuario con rol `recepcion` abre la dirección de la pantalla de usuarios, reservada al rol `administrador`
- **THEN** ve un aviso de que no tiene permiso para esa sección, sin el contenido de la ruta ni ningún dato de usuarios

### Requirement: Menú del panel según el rol
La barra del panel SHALL agrupar las secciones permitidas por rol en "Gestión diaria" (Panel, Agenda, Pacientes, Lista de espera, Ausentismo), "Clínica y equipo" (Recursos, Horarios y bloqueos, Usuarios, Configuración) y "Ayuda" (Guía interactiva, hacia `/manual`), ocultando los grupos vacíos, y marcar la actual. "Usuarios", "Horarios y bloqueos" y "Configuración" MUST verse solo para el `administrador`; "Lista de espera", para `administrador` y `recepcion`; el resto, para los tres roles.

#### Scenario: Administrador en la pantalla de usuarios
- **WHEN** un administrador está en la pantalla de usuarios
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Lista de espera", "Ausentismo", "Recursos", "Horarios y bloqueos", "Usuarios", "Configuración" y "Guía interactiva" en los tres grupos, con "Usuarios" marcado como página actual

#### Scenario: Recepción en el panel
- **WHEN** un usuario con rol `recepcion` está en el panel
- **THEN** el menú muestra solo "Panel", "Agenda", "Pacientes", "Lista de espera", "Ausentismo", "Recursos" y "Guía interactiva", con "Panel" marcado como página actual

#### Scenario: Profesional en una pestaña de recursos
- **WHEN** un usuario con rol `profesional` está en la pestaña Sillones de la sección Recursos
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Ausentismo", "Recursos" y "Guía interactiva", con "Recursos" marcado como página actual

#### Scenario: Profesional en la agenda
- **WHEN** un usuario con rol `profesional` está en la agenda con filtros en la URL
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Ausentismo", "Recursos" y "Guía interactiva", con "Agenda" marcado como página actual

#### Scenario: Profesional en el panel de ausentismo
- **WHEN** un usuario con rol `profesional` está en `/panel/ausentismo`
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Ausentismo", "Recursos" y "Guía interactiva", con "Ausentismo" marcado como página actual

#### Scenario: Grupos con subtítulo
- **WHEN** un usuario con rol `recepcion` abre el menú en el celular o en escritorio
- **THEN** ve los subtítulos "Gestión diaria", "Clínica y equipo" y "Ayuda", cada grupo con su nombre accesible
