## ADDED Requirements

### Requirement: Indicadores y filtro rápido de pacientes
La búsqueda de pacientes SHALL aceptar en el cuerpo un `filtro` opcional (`todos`, `con_turnos` o `con_ausencias`; por defecto `todos`) y SHALL devolver además `indicadores` con el total de pacientes, los que tienen turnos y los que tienen ausencias, calculados con el alcance del rol y sin el texto ni el filtro. Los campos existentes de la respuesta no cambian.

#### Scenario: Filtro con ausencias
- **WHEN** recepción busca con el filtro `con_ausencias`
- **THEN** recibe solo pacientes con al menos una ausencia y el total de ese filtro

#### Scenario: Indicadores del profesional
- **WHEN** un profesional consulta la búsqueda
- **THEN** los indicadores cuentan solo a sus propios pacientes

#### Scenario: Filtro inválido
- **WHEN** se envía el filtro `todos_los_dni`
- **THEN** el sistema responde 400

### Requirement: Alta de paciente desde la sección
Administrador y recepción SHALL poder dar de alta un paciente con `POST /api/pacientes` (DNI, nombre, apellido, teléfono y email opcional), con las validaciones y la normalización del alta de recepción. Si ya existe un paciente con ese DNI MUST responder 409 sin modificarlo. El profesional MUST recibir 403. La pantalla SHALL ofrecer "+ Nuevo paciente" con un diálogo accesible.

#### Scenario: Alta correcta
- **WHEN** recepción da de alta un paciente con un DNI nuevo
- **THEN** recibe 201 con el paciente y lo ve en la tabla de la sección

#### Scenario: DNI ya registrado
- **WHEN** recepción intenta dar de alta un DNI que ya existe
- **THEN** recibe 409 "Ya hay un paciente con ese DNI" y el paciente existente no cambia

#### Scenario: Profesional
- **WHEN** un profesional abre la sección o pide el alta
- **THEN** no ve "+ Nuevo paciente" y la API le responde 403

### Requirement: Presentación de filas y acciones de la sección
Cada fila SHALL mostrar un avatar decorativo con iniciales, el contacto con íconos y el email en una línea, sin cortar palabras, y acciones compactas en una sola fila en escritorio: Historia clínica (profesional y administrador), Ficha, Turno y Lista de espera (administrador y recepción). Cada acción MUST tener color e ícono propios en claro y oscuro y conservar su nombre accesible completo. La cabecera SHALL mostrar los indicadores y los chips Todos, Con turnos y Con ausencias.

#### Scenario: Acciones de recepción
- **WHEN** recepción mira una fila
- **THEN** ve "Ficha", "Turno" y "Lista de espera" con colores distintos y nombres accesibles completos, y no ve "Historia clínica"

#### Scenario: Nombres accesibles completos
- **WHEN** un lector de pantalla recorre las acciones compactas de la fila de Ana Gómez
- **THEN** anuncia "Ver ficha e historial de Ana Gómez", "Agendar turno para Ana Gómez" y "A lista de espera — Ana Gómez"

#### Scenario: Chip de filtro
- **WHEN** el usuario elige el chip "Con ausencias"
- **THEN** la tabla vuelve a la primera página con ese filtro y el chip queda marcado como seleccionado
