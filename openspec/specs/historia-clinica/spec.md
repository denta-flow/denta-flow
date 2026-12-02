# historia-clinica Specification

## Purpose

Registrar la historia clínica odontológica de cada paciente: antecedentes con alertas médicas y evoluciones por atención con pieza dental FDI. La historia es íntegra e inalterable (cada edición conserva la versión anterior), la escribe solo el profesional que atendió al paciente, el administrador la consulta en modo auditoría y recepción no accede (Ley 26.529 y Ley 25.326, dato sensible; CHANGES.md §C-28).

## Requirements

### Requirement: Consulta de la historia clínica
`GET /api/pacientes/{id}/historia-clinica` SHALL devolver los antecedentes (o `null` si no hay), las evoluciones de la más reciente a la más antigua con su profesional, si fueron editadas y si el usuario puede editarlas, si el usuario puede escribir, y los turnos `asistio` del profesional con ese paciente. La respuesta MUST llevar `Cache-Control: no-store`.

#### Scenario: Profesional que atendió al paciente
- **WHEN** un profesional con un turno `asistio` con el paciente consulta su historia clínica
- **THEN** recibe 200 con los antecedentes, las evoluciones en orden descendente, `puedeEscribir: true` y sus turnos atendidos

#### Scenario: Paciente sin historia
- **WHEN** se consulta la historia de un paciente visible sin antecedentes ni evoluciones
- **THEN** recibe 200 con `antecedentes: null` y una lista vacía de evoluciones

### Requirement: Acceso clínico por rol
Recepción MUST recibir 403 en todos los endpoints de historia clínica. El administrador SHALL poder consultarla en modo auditoría y MUST recibir 403 al crear o editar. El profesional SHALL consultar solo la historia de los pacientes con al menos un turno suyo; otro paciente MUST responder 404, igual que uno inexistente.

#### Scenario: Recepción
- **WHEN** recepción pide la historia clínica de un paciente
- **THEN** recibe 403

#### Scenario: Administrador en auditoría
- **WHEN** el administrador consulta la historia clínica y después intenta registrar una evolución
- **THEN** la consulta responde 200 con `puedeEscribir: false` y el registro responde 403

#### Scenario: Paciente ajeno
- **WHEN** un profesional pide la historia clínica de un paciente sin turnos suyos
- **THEN** recibe 404

### Requirement: Escritura solo de quien atendió
Crear o actualizar antecedentes y registrar evoluciones SHALL estar permitido solo al profesional con al menos un turno suyo en `asistio` con el paciente. Un profesional que solo tiene turnos pendientes o confirmados con el paciente MUST recibir 403.

#### Scenario: Turno todavía no atendido
- **WHEN** un profesional con un turno `confirmado` con el paciente intenta registrar una evolución
- **THEN** recibe 403 y no se guarda nada

### Requirement: Antecedentes clínicos
`PUT /api/pacientes/{id}/historia-clinica/antecedentes` SHALL crear o actualizar alergias, medicación actual, antecedentes médicos y observaciones generales, con el profesional que los actualizó y el instante. Cada campo es opcional, con hasta 1000 caracteres en alergias y medicación y 2000 en los demás.

#### Scenario: Primera carga
- **WHEN** el profesional que atendió al paciente guarda sus alergias por primera vez
- **THEN** recibe 200 con los antecedentes y su nombre como último en actualizarlos

#### Scenario: Texto demasiado largo
- **WHEN** las alergias superan 1000 caracteres
- **THEN** recibe 400 y el mensaje no repite el texto enviado

### Requirement: Registro de evoluciones
`POST /api/pacientes/{id}/historia-clinica/evoluciones` SHALL registrar una evolución con fecha de atención (no futura), pieza dental FDI (11 a 18, 21 a 28, 31 a 38, 41 a 48 o `general`), diagnóstico y tratamiento obligatorios, e indicaciones y observaciones opcionales. El `turnoId` opcional MUST ser un turno `asistio` del mismo paciente y profesional, en la misma fecha.

#### Scenario: Evolución con turno atendido
- **WHEN** el profesional registra una evolución de la pieza 36 vinculada a su turno atendido
- **THEN** recibe 201 con la evolución, su nombre y `puedeEditar: true`

#### Scenario: Pieza inválida
- **WHEN** la pieza dental es `19`
- **THEN** recibe 400

#### Scenario: Turno de otro paciente
- **WHEN** el `turnoId` es de otro paciente o no está en `asistio`
- **THEN** recibe 400 y no se guarda nada

### Requirement: Historia íntegra e inalterable
Editar una evolución o los antecedentes SHALL guardar antes una versión con el contenido anterior, en tablas solo-inserción. Ninguna evolución se borra. Cada evolución SHALL informar si fue editada y cuántas versiones anteriores tiene, y `GET .../evoluciones/{evolucionId}/versiones` SHALL devolverlas de la más reciente a la más antigua.

#### Scenario: Corrección de un diagnóstico
- **WHEN** el autor cambia el diagnóstico de su evolución
- **THEN** la evolución muestra el diagnóstico nuevo, `editada: true`, y las versiones incluyen el diagnóstico anterior con su fecha

### Requirement: Solo el autor edita su evolución
`PUT /api/pacientes/{id}/historia-clinica/evoluciones/{evolucionId}` SHALL estar permitido solo al profesional que la registró. Otro profesional MUST recibir 403 aunque también haya atendido al paciente. Una evolución que no es del paciente indicado MUST responder 404.

#### Scenario: Evolución de un colega
- **WHEN** un profesional que atendió al paciente intenta editar la evolución de otro profesional
- **THEN** recibe 403 y la evolución no cambia

### Requirement: Paciente dado de baja
La historia clínica de un paciente anonimizado SHALL conservarse en la base por la obligación legal de guardarla, y los endpoints del panel MUST responder 404 para ese paciente.

#### Scenario: Historia de un paciente anonimizado
- **WHEN** un profesional que lo atendió pide la historia clínica de un paciente anonimizado
- **THEN** recibe 404 y las filas de la historia siguen en la base

### Requirement: Contenido clínico fuera de los logs
Los logs MUST registrar solo ids (paciente, usuario y evolución) de cada consulta y escritura, y MUST NOT incluir textos clínicos, nombres ni DNI. Los mensajes de error MUST NOT repetir el texto clínico recibido.

#### Scenario: Registro de una evolución
- **WHEN** el profesional registra una evolución con un diagnóstico
- **THEN** ningún log contiene el diagnóstico ni el nombre del paciente

### Requirement: Pestaña Historia clínica
Para profesional y administrador, cada fila de `/panel/pacientes` SHALL ofrecer "Historia clínica", y el panel lateral del paciente SHALL tener la pestaña "Historia clínica". Recepción MUST NOT ver el botón ni la pestaña. La pestaña muestra los antecedentes en tarjetas, con una alerta destacada si hay alergias, y las evoluciones con pieza, profesional y fecha.

#### Scenario: Alerta de alergias
- **WHEN** el profesional abre la pestaña de un paciente con alergias registradas
- **THEN** ve una alerta destacada con las alergias antes del resto de la historia

#### Scenario: Recepción
- **WHEN** recepción abre la sección Pacientes
- **THEN** no ve "Historia clínica" en las filas ni en el panel lateral

### Requirement: Carga y edición desde la pantalla
Si el profesional atendió al paciente, la pestaña SHALL habilitar "Editar antecedentes" y "+ Nueva evolución", con selector de pieza FDI (o "General / Arcada completa"), selector opcional de turno atendido, diagnóstico, tratamiento, indicaciones y comentarios, validados con Zod. "Editar" SHALL aparecer solo en las evoluciones propias. El administrador ve la historia en solo lectura.

#### Scenario: Nueva evolución
- **WHEN** el profesional completa la pieza 36, el diagnóstico y el tratamiento y guarda
- **THEN** la evolución aparece primera en la lista con el badge "Pieza 36"

#### Scenario: Administrador
- **WHEN** el administrador abre la pestaña
- **THEN** ve el aviso de solo lectura y ningún botón para editar o registrar
