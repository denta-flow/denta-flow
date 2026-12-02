# asistente-virtual Specification

## Purpose

Ofrecer un asistente flotante por reglas, sin modelo de lenguaje, que responda las dudas del paciente en el portal público con los datos vigentes del consultorio y acompañe al personal en el panel con el resumen del día y accesos directos por rol, sin guardar ni enviar lo que se escribe (Ley 25.326) y sin tapar los otros botones flotantes (CHANGES.md §C-26).

## Requirements

### Requirement: Reglas públicas de la reserva
El sistema SHALL exponer un endpoint público `GET /api/publico/reglas-reserva`, sin autenticación, que devuelva la anticipación mínima en horas para reservar, reprogramar o cancelar y la cantidad máxima de días que abarca una consulta de horarios. La respuesta MUST NOT contener datos personales y MUST enviarse sin caché.

#### Scenario: Consulta anónima
- **WHEN** un visitante sin sesión consulta las reglas de la reserva
- **THEN** recibe 200 con `anticipacionMinimaHoras` y `diasMaximosConsulta` y la cabecera `Cache-Control: no-store`

#### Scenario: Cambio de la anticipación
- **WHEN** el administrador cambió la anticipación mínima a 48 horas
- **THEN** la consulta siguiente devuelve `anticipacionMinimaHoras` igual a 48

### Requirement: Asistente del paciente en el portal público
En `/`, `/reservar` y `/manual` el sistema SHALL ofrecer un asistente flotante abajo a la derecha con chips de preguntas rápidas. Las respuestas sobre prestaciones y duraciones, el horario de atención, la anticipación mínima y el contacto MUST armarse con los datos vigentes de DentaFlow. Las respuestas sobre cómo reservar, confirmar, cancelar y reprogramar MUST describir los pasos reales del sistema.

#### Scenario: Prestaciones y duraciones
- **WHEN** el paciente elige el chip de prestaciones
- **THEN** el asistente lista las prestaciones activas con su duración en minutos, tal como las devuelve el catálogo público

#### Scenario: Anticipación mínima
- **WHEN** el paciente pregunta con cuánta anticipación puede reservar, cancelar o reprogramar
- **THEN** el asistente responde con la anticipación mínima vigente en horas

#### Scenario: Pregunta escrita
- **WHEN** el paciente escribe "quiero cancelar mi turno"
- **THEN** el asistente reconoce la intención y explica cómo cancelar con el enlace del email

#### Scenario: Pregunta no reconocida
- **WHEN** el paciente escribe algo que no coincide con ninguna intención
- **THEN** el asistente lo indica, ofrece las preguntas disponibles y el contacto del consultorio

### Requirement: Asistente operativo en el panel
En `/panel/*` el asistente SHALL actuar como asistente del consultorio para el personal con sesión. MUST mostrar un resumen de los turnos del día y accesos directos según el rol: cargar turno o sobreturno y lista de espera para administrador y recepción, horarios y bloqueos solo para el administrador, y la agenda y la guía interactiva para todos. El resumen MUST respetar el mismo filtro por rol del backend (el profesional cuenta solo sus turnos).

#### Scenario: Resumen del día para recepción
- **WHEN** recepción abre el asistente en el panel
- **THEN** ve la cantidad de turnos de hoy por estado y accesos a cargar un turno y a la lista de espera, pero no a horarios y bloqueos

#### Scenario: Administrador
- **WHEN** el administrador abre el asistente en el panel
- **THEN** además ve el acceso a "Horarios y bloqueos"

### Requirement: Privacidad y convivencia del asistente
El asistente MUST NOT guardar ni enviar a ningún servicio el texto que escribe el usuario. En las rutas públicas MUST NOT mostrar datos personales de pacientes. MUST poder abrirse y cerrarse con teclado, cerrarse con Escape y devolver el foco al botón. MUST NOT superponerse con el botón flotante de WhatsApp ni con "Volver arriba", y no debe mostrarse en las pantallas de una sola acción (`/turno/*`, `/lista-espera/aceptar`, `/ingresar`).

#### Scenario: Texto libre sin pedidos
- **WHEN** el paciente escribe una pregunta con su DNI o su email
- **THEN** el asistente no hace ningún pedido HTTP con ese texto y no lo guarda al cerrarse

#### Scenario: Convivencia con WhatsApp
- **WHEN** la portada muestra el botón de WhatsApp
- **THEN** el botón del asistente queda encima de él, sin taparlo

#### Scenario: Teclado
- **WHEN** el usuario abre el asistente con Enter y luego pulsa Escape
- **THEN** el panel se cierra y el foco vuelve al botón del asistente

### Requirement: Saludo del asistente en el panel
Al abrirse en el panel, el asistente SHALL empezar con un saludo que indique el rol con el que acompaña al usuario, antes del resumen del día y los accesos.

#### Scenario: Saludo inicial
- **WHEN** recepción abre el asistente en el panel
- **THEN** lo primero que ve es "¡Hola! Soy el asistente de DentaFlow" con su rol, "Área de Recepción"

### Requirement: Espacio para los botones flotantes
Las pantallas del panel y la guía MUST dejar espacio al final para que los botones flotantes (asistente, WhatsApp y "Volver arriba") no tapen sus últimas acciones. El mensaje de un punto de la guía MUST quedar dentro de la tarjeta del recorrido.

#### Scenario: Última acción visible
- **WHEN** el usuario baja hasta el final de una pantalla del panel o de la guía
- **THEN** los botones de la última fila quedan por encima de los botones flotantes y se pueden tocar
