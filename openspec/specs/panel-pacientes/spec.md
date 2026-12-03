# panel-pacientes Specification

## Purpose

Dar al personal del consultorio una sección de pacientes en el panel interno. Permite buscar pacientes, ver su contacto, su resumen de asistencia y la cronología de sus turnos, corregir el contacto y agendarles un turno o sumarlos a la lista de espera sin volver a escribir el DNI. Respeta la Ley 25.326 (minimización y datos personales fuera de rutas públicas, URLs y logs) y no es una ficha clínica (CHANGES.md §C-27).

## Requirements

### Requirement: Búsqueda paginada de pacientes
El sistema SHALL ofrecer al personal autenticado una búsqueda de pacientes por nombre, apellido, nombre completo, DNI (con o sin puntos) o email, sin distinguir mayúsculas. El texto MUST viajar en el cuerpo de un `POST` y nunca en la URL. Cada fila SHALL traer id, DNI, nombre, apellido, teléfono, email, cantidad de turnos y ausencias. Devuelve también el total y la página, ordenada por apellido, nombre e id.

#### Scenario: Búsqueda por apellido
- **WHEN** recepción busca `gómez` y hay dos pacientes de apellido Gómez y uno Pérez
- **THEN** recibe los dos Gómez con sus contadores de turnos y ausencias, y el total 2

#### Scenario: Búsqueda por DNI con puntos
- **WHEN** el administrador busca `30.123.456`
- **THEN** recibe al paciente con DNI `30123456`

#### Scenario: Sin texto y paginado
- **WHEN** recepción consulta sin texto la página 2 de a 10 y hay 25 pacientes
- **THEN** recibe 10 pacientes, el total 25 y la página 2

#### Scenario: Sin sesión
- **WHEN** alguien sin sesión pide la búsqueda
- **THEN** recibe 401 y ningún dato

### Requirement: El profesional ve solo a sus pacientes
Para el rol profesional, la búsqueda, la ficha y el historial MUST limitarse a los pacientes con al menos un turno con su profesional, y los contadores y el historial MUST incluir solo esos turnos. La ficha de un paciente ajeno MUST responder 404, sin revelar si existe. El profesional MUST NOT editar contactos.

#### Scenario: Paciente propio y ajeno
- **WHEN** un profesional busca sin texto y hay un paciente con turnos suyos y otro solo con turnos de otro profesional
- **THEN** ve solo al primero, y la ficha del segundo responde 404

#### Scenario: Historial recortado
- **WHEN** un profesional abre el historial de un paciente con un turno suyo y otro con otro profesional
- **THEN** ve solo su turno

#### Scenario: Profesional intenta editar
- **WHEN** un profesional envía `PUT /api/pacientes/{id}`
- **THEN** recibe 403 y el paciente no cambia

### Requirement: Ficha con resumen de asistencia
`GET /api/pacientes/{id}` SHALL devolver el contacto del paciente y un resumen de sus turnos: asistidos (`asistio`), pendientes (`pendiente` o `confirmado`), cancelados (`cancelado`) y ausencias (`ausente` o `ausente_con_aviso`). La respuesta MUST NOT cachearse.

#### Scenario: Resumen por estado
- **WHEN** recepción abre la ficha de un paciente con un turno asistido, uno confirmado, uno cancelado y dos ausencias (una con aviso)
- **THEN** el resumen es 1 asistido, 1 pendiente, 1 cancelado y 2 ausencias

#### Scenario: Paciente inexistente
- **WHEN** se pide la ficha de un id que no existe
- **THEN** responde 404

### Requirement: Historial de turnos del paciente
`GET /api/pacientes/{id}/turnos` SHALL devolver los turnos del paciente del más reciente al más antiguo, con id, inicio y fin en UTC, estado, prestación, profesional, sillón y si es sobreturno. MUST NOT incluir el token de acceso ni la auditoría completa. Es solo lectura: nunca escribe turnos (RN-GL-02).

#### Scenario: Orden cronológico inverso
- **WHEN** recepción pide el historial de un paciente con turnos el 2026-11-10 y el 2026-12-05
- **THEN** el turno del 2026-12-05 viene primero, sin token de acceso

### Requirement: Edición del contacto por administrador y recepción
`PUT /api/pacientes/{id}` SHALL permitir a administrador y recepción reemplazar nombre, apellido, teléfono y email con las mismas validaciones del alta. El DNI MUST NOT cambiar. Un paciente anonimizado MUST responder 409 sin cambios. Los errores MUST NOT repetir los datos recibidos.

#### Scenario: Recepción corrige el teléfono
- **WHEN** recepción envía un teléfono válido nuevo para un paciente
- **THEN** responde 200 con el contacto actualizado y el DNI sin cambios

#### Scenario: Email inválido
- **WHEN** recepción envía el email `ana@`
- **THEN** responde 400 y el mensaje no incluye `ana@`

#### Scenario: Paciente dado de baja
- **WHEN** el administrador edita a un paciente anonimizado
- **THEN** responde 409 y el paciente sigue anonimizado

### Requirement: Pacientes anonimizados fuera de la sección
Los pacientes dados de baja por anonimización (C-15) MUST NOT aparecer en la búsqueda y su ficha y su historial MUST responder 404.

#### Scenario: Paciente anonimizado
- **WHEN** recepción busca sin texto y un paciente fue anonimizado
- **THEN** ese paciente no aparece y su ficha responde 404

### Requirement: Datos personales fuera de URLs y logs
Los endpoints de la sección MUST estar bajo `/api/pacientes` con sesión, nunca en `/api/publico`. Las URLs del panel MUST identificar al paciente solo por su id interno. El sistema MUST NOT escribir en los logs el texto buscado, el DNI, el teléfono ni el email.

#### Scenario: Búsqueda por DNI sin rastro en logs
- **WHEN** recepción busca un DNI y edita un email
- **THEN** ni el DNI ni el email aparecen en los logs de la aplicación

### Requirement: Sección Pacientes en el panel
El menú del panel SHALL mostrar "Pacientes" a administrador, recepción y profesional, con la ruta protegida `/panel/pacientes`. La pantalla SHALL tener un buscador que filtra mientras se escribe (con espera breve), un contador de resultados, paginación y, por fila, "Ver ficha e historial". Funciona en celular y escritorio, en modo claro y oscuro.

#### Scenario: Buscar mientras se escribe
- **WHEN** recepción escribe `ana` en el buscador
- **THEN** la tabla muestra los pacientes que coinciden y el contador "N pacientes"

#### Scenario: Ver ficha e historial
- **WHEN** recepción elige "Ver ficha e historial" en una fila
- **THEN** se abre un panel lateral con el contacto, el resumen de asistencia y la cronología de turnos, que se cierra con Escape

#### Scenario: Sin sesión
- **WHEN** alguien sin sesión abre `/panel/pacientes`
- **THEN** va al ingreso

### Requirement: Accesos rápidos con el paciente precargado
Para administrador y recepción, cada fila SHALL ofrecer "Agendar turno", que lleva a `/panel/agenda/nuevo-turno?paciente=<id>`, y "A lista de espera", que lleva a `/panel/lista-espera?paciente=<id>`. El profesional MUST NOT ver esas acciones ni el botón de editar contacto.

#### Scenario: Agendar desde la fila
- **WHEN** recepción elige "Agendar turno" en la fila del paciente 42
- **THEN** navega a `/panel/agenda/nuevo-turno?paciente=42`, sin el DNI en la URL

#### Scenario: Profesional sin acciones de carga
- **WHEN** un profesional abre la sección
- **THEN** ve "Ver ficha e historial" pero no "Agendar turno", "A lista de espera" ni "Editar contacto"

### Requirement: Apertura directa de la historia clínica
`/panel/pacientes?paciente=<id>&vista=historia-clinica` SHALL abrir el panel lateral de ese paciente en la pestaña "Historia clínica" para profesional y administrador, leyendo la ficha por id (nunca el DNI en la URL). Para recepción, o si el paciente no es visible, MUST abrir la sección sin el panel y avisar que no se encontró al paciente.

#### Scenario: Desde la agenda
- **WHEN** un profesional abre `/panel/pacientes?paciente=42&vista=historia-clinica`
- **THEN** ve el panel lateral del paciente 42 con la pestaña "Historia clínica" seleccionada

#### Scenario: Paciente no visible
- **WHEN** el id no existe o el paciente no es del profesional
- **THEN** la sección se muestra sin el panel, con el aviso "No encontramos al paciente elegido."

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
