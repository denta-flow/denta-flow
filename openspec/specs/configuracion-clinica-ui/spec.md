# configuracion-clinica-ui Specification

## Purpose

Dar al administrador pantallas en el panel para cargar los horarios semanales de cada profesional, registrar bloqueos con el aviso de los turnos afectados y ajustar los parámetros del consultorio con una explicación de cada uno, sobre las API existentes de C-06 y C-07 y con el rol verificado en el backend (CHANGES.md §C-26).

## Requirements

### Requirement: Acceso del administrador a la configuración clínica
El panel SHALL ofrecer las secciones "Horarios y bloqueos" (`/panel/horarios`) y "Configuración" (`/panel/configuracion`) solo al rol `administrador`. El menú MUST ocultarlas a `recepcion` y `profesional`, y la ruta MUST impedir su uso a esos roles. El backend sigue verificando el rol en cada endpoint.

#### Scenario: Menú del administrador
- **WHEN** un usuario con rol `administrador` abre el panel
- **THEN** el menú muestra "Horarios y bloqueos" y "Configuración" con enlaces a `/panel/horarios` y `/panel/configuracion`

#### Scenario: Recepción o profesional
- **WHEN** un usuario con rol `recepcion` o `profesional` abre el panel o navega directo a `/panel/horarios` o `/panel/configuracion`
- **THEN** el menú no muestra esas secciones y la ruta no presenta la pantalla

### Requirement: Horario semanal por profesional
La pantalla de horarios SHALL permitir elegir un profesional activo y MUST mostrar su horario agrupado por día de la semana, de lunes a domingo, con las franjas de cada día ordenadas por hora de inicio en hora del consultorio (`America/Argentina/Buenos_Aires`). Un día sin franjas MUST indicar "Sin atención". El administrador SHALL poder agregar una franja (día, inicio y fin `HH:mm`) y editar una existente.

#### Scenario: Consulta del horario
- **WHEN** el administrador elige un profesional
- **THEN** se consulta su horario y se ve cada día con sus franjas ordenadas, por ejemplo "Lunes 09:00–13:00 y 14:00–18:00"

#### Scenario: Validación antes de enviar
- **WHEN** el administrador intenta guardar una franja con el inicio igual o posterior al fin, o con una hora que no sigue el formato `HH:mm`
- **THEN** el formulario muestra el error junto al campo y no envía nada a la API

#### Scenario: Superposición rechazada por el backend
- **WHEN** el backend responde 409 porque la franja se superpone con otra del mismo día
- **THEN** la pantalla muestra el mensaje del backend y conserva lo cargado en el formulario

#### Scenario: Edición de una franja
- **WHEN** el administrador edita una franja y guarda
- **THEN** se envía la franja modificada al backend y el horario se vuelve a mostrar ordenado

### Requirement: Registro de bloqueos con aviso de turnos afectados
La pantalla SHALL permitir registrar un bloqueo con ámbito profesional, sillón o todo el consultorio, una franja desde–hasta en hora del consultorio, un motivo (vacaciones, feriado, ausencia u otro) y un detalle opcional de hasta 200 caracteres. Cuando el backend informa turnos activos dentro de la franja, la pantalla MUST mostrarlos en una tarjeta de alerta con fecha y hora local, profesional y sillón, sin datos del paciente, y aclarar que esos turnos no se modificaron.

#### Scenario: Bloqueo sin turnos afectados
- **WHEN** el administrador registra un feriado para todo el consultorio y el backend responde sin turnos afectados
- **THEN** se muestra un aviso de éxito y no aparece la alerta

#### Scenario: Bloqueo con turnos afectados
- **WHEN** el backend responde con uno o más turnos afectados
- **THEN** se muestra una alerta con la cantidad de turnos y, por cada uno, su fecha y su hora en `America/Argentina/Buenos_Aires`, el profesional y el sillón, y se indica que hay que reprogramarlos o avisar a los pacientes desde la agenda

#### Scenario: Recurso obligatorio según el ámbito
- **WHEN** el ámbito es profesional o sillón y no se eligió el recurso, o el fin no es posterior al inicio
- **THEN** el formulario muestra el error y no envía el bloqueo

### Requirement: Parámetros del consultorio
La pantalla de configuración SHALL listar los parámetros del catálogo con su descripción, una explicación en lenguaje simple, su valor actual y la marca "Provisorio" cuando corresponda. El administrador SHALL poder guardar un valor nuevo. Los enteros MUST validarse contra su rango y su unidad, y los textos contra su largo máximo, antes de enviar. La pantalla MUST mostrar en solo lectura la ventana de reserva online.

#### Scenario: Anticipación mínima fuera de rango
- **WHEN** el administrador escribe 200 en "anticipación mínima" (rango 0–168 horas)
- **THEN** el formulario indica el rango permitido y no envía nada

#### Scenario: Guardado correcto
- **WHEN** el administrador guarda 48 en la anticipación mínima
- **THEN** se envía el valor nuevo, se muestra un aviso de éxito y el parámetro deja de mostrarse como provisorio

#### Scenario: Horizonte de reserva
- **WHEN** se abre la pantalla de configuración
- **THEN** se ve la cantidad máxima de días que abarca una consulta de horarios, con la aclaración de que se configura en el entorno del servidor

### Requirement: Resumen semanal de atención
Arriba del horario de cada profesional SHALL mostrarse un resumen compacto de lunes a sábado con los bloques de atención, las horas totales y los días con atención. Cada día MUST tener una lectura en texto equivalente, así no depende de ver las barras.

#### Scenario: Resumen semanal
- **WHEN** el profesional elegido atiende los lunes de 09:00 a 13:00 y de 14:00 a 18:00 y los miércoles de 09:00 a 13:00
- **THEN** el resumen indica "12 h por semana" y "2 días con atención", y el martes se lee "sin atención"

### Requirement: Lenguaje funcional en la configuración
La configuración clínica MUST usar lenguaje del consultorio. La ventana de reserva online SHALL explicarse como "los próximos N días corridos" con el valor vigente, aclarando que para cambiarla hay que pedírselo al soporte del sistema. MUST NOT mostrarse claves internas de parámetros, propiedades de configuración, nombres de archivos ni referencias al servidor.

#### Scenario: Ventana de reserva online
- **WHEN** el administrador abre la configuración y la reserva online abarca 14 días
- **THEN** ve "14 días corridos", la explicación de que el paciente reserva dentro de los próximos 14 días corridos y que para ampliarlo se lo pide al soporte del sistema, sin ninguna clave ni propiedad técnica

#### Scenario: Parámetro sin explicación propia
- **WHEN** el backend devuelve un parámetro que la pantalla no conoce
- **THEN** se titula con su descripción y no con su clave interna

### Requirement: Accesos rápidos en el inicio del panel
El inicio del panel (`/panel`) SHALL mostrar tarjetas de acceso rápido según el rol: "Horarios y bloqueos" y "Configuración clínica" solo para el administrador, y "Guía interactiva" (a `/manual?rol=<rol>&paso=1`) para todos. El permiso MUST seguir verificándose en la ruta y en el backend.

#### Scenario: Administrador
- **WHEN** el administrador entra a `/panel`
- **THEN** ve las tarjetas de horarios y bloqueos, configuración clínica y la guía de su rol

#### Scenario: Recepción o profesional
- **WHEN** recepción o un profesional entra a `/panel`
- **THEN** solo ve la tarjeta de la guía interactiva de su rol
