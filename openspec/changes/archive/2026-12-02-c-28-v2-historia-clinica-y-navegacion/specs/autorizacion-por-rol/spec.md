## MODIFIED Requirements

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
