## MODIFIED Requirements

### Requirement: Menú del panel según el rol
La barra del panel SHALL mostrar las secciones permitidas por rol y marcar la actual para lectores de pantalla. "Usuarios", "Horarios y bloqueos" y "Configuración" MUST mostrarse solo al `administrador`; "Lista de espera", al `administrador` y a `recepcion`. "Agenda", "Pacientes", "Ausentismo", "Recursos" y "Manual" (hacia `/manual`) MUST mostrarse a los tres roles internos. "Recursos" MUST marcarse como actual en cualquiera de sus pestañas.

#### Scenario: Administrador en la pantalla de usuarios
- **WHEN** un administrador está en la pantalla de usuarios
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Lista de espera", "Ausentismo", "Recursos", "Horarios y bloqueos", "Configuración", "Usuarios" y "Manual", con "Usuarios" marcado como página actual

#### Scenario: Recepción en el panel
- **WHEN** un usuario con rol `recepcion` está en el panel
- **THEN** el menú muestra solo "Panel", "Agenda", "Pacientes", "Lista de espera", "Ausentismo", "Recursos" y "Manual", con "Panel" marcado como página actual

#### Scenario: Profesional en una pestaña de recursos
- **WHEN** un usuario con rol `profesional` está en la pestaña Sillones de la sección Recursos
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Ausentismo", "Recursos" y "Manual", con "Recursos" marcado como página actual

#### Scenario: Profesional en la agenda
- **WHEN** un usuario con rol `profesional` está en la agenda con filtros en la URL
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Ausentismo", "Recursos" y "Manual", con "Agenda" marcado como página actual

#### Scenario: Profesional en el panel de ausentismo
- **WHEN** un usuario con rol `profesional` está en `/panel/ausentismo`
- **THEN** el menú muestra "Panel", "Agenda", "Pacientes", "Ausentismo", "Recursos" y "Manual", con "Ausentismo" marcado como página actual
