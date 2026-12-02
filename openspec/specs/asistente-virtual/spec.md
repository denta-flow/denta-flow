# asistente-virtual Specification

## Purpose

Ofrecer a Aura, una asistente virtual conversacional por reglas, sin modelo de lenguaje, que responda las dudas del paciente en el portal público con los datos vigentes del consultorio y acompañe al personal en el panel con el resumen del día y accesos directos por rol, sin guardar ni enviar lo que se escribe (Ley 25.326) y sin tapar los otros botones flotantes (CHANGES.md §C-26).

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
En `/`, `/reservar` y `/manual` el sistema SHALL ofrecer a Aura, la asistente virtual, en un botón flotante abajo a la derecha. Las respuestas sobre prestaciones y duraciones, el horario de atención, la anticipación mínima y el contacto MUST armarse con los datos vigentes de DentaFlow. Las respuestas sobre cómo reservar, confirmar, cancelar y reprogramar MUST describir los pasos reales del sistema.

#### Scenario: Prestaciones y duraciones
- **WHEN** el paciente escribe "¿qué tratamientos hacen?"
- **THEN** Aura lista las prestaciones activas con su duración en minutos, tal como las devuelve el catálogo público

#### Scenario: Anticipación mínima
- **WHEN** el paciente pregunta con cuánta anticipación puede reservar, cancelar o reprogramar
- **THEN** el asistente responde con la anticipación mínima vigente en horas

#### Scenario: Pregunta escrita
- **WHEN** el paciente escribe "quiero cancelar mi turno"
- **THEN** el asistente reconoce la intención y explica cómo cancelar con el enlace del email

#### Scenario: Pregunta no reconocida
- **WHEN** el paciente escribe algo que no coincide con ninguna intención
- **THEN** Aura se disculpa con calidez, cuenta con qué puede ayudar y ofrece sugerencias; si vuelve a pasar, suma el contacto del consultorio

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
- **THEN** lo primero que ve es "¡Hola! Soy Aura, tu asistente virtual" con su rol, "Área de Recepción"

### Requirement: Espacio para los botones flotantes
Las pantallas del panel y la guía MUST dejar espacio al final para que los botones flotantes (asistente, WhatsApp y "Volver arriba") no tapen sus últimas acciones. El mensaje de un punto de la guía MUST quedar dentro de la tarjeta del recorrido.

#### Scenario: Última acción visible
- **WHEN** el usuario baja hasta el final de una pantalla del panel o de la guía
- **THEN** los botones de la última fila quedan por encima de los botones flotantes y se pueden tocar

### Requirement: Identidad de Aura
El asistente SHALL presentarse como "Aura · Asistente Virtual de DentaFlow", con un retrato ilustrado propio: asistente cercana con sonrisa cálida, cabello azul medianoche `#0B132B` y turquesa `#14B8A6`, auricular y chaqueta clínica con el emblema de DentaFlow en `#2DD4BF`, y el estado "En línea" con un indicador verde. MUST saludar con calidez según el contexto: al paciente en el portal y al equipo en el panel, nombrando su rol. La identidad MUST verse igual en modo claro y oscuro.

#### Scenario: Presentación en el portal
- **WHEN** el paciente abre a Aura en `/manual`
- **THEN** ve "Aura", "Asistente Virtual de DentaFlow", "En línea" y el saludo "¡Hola! Soy Aura, la asistente virtual de DentaFlow."

#### Scenario: Retrato en el botón, la cabecera y las respuestas
- **WHEN** el paciente ve el botón flotante y abre a Aura
- **THEN** el botón muestra el retrato con la etiqueta "¿Dudas? Hablá con Aura", la cabecera lo muestra a 44×44 px con un anillo luminoso y el punto "En línea", y cada respuesta lo lleva a 28×28 px

#### Scenario: Modo oscuro
- **WHEN** el usuario abre a Aura con el modo oscuro activo
- **THEN** el encabezado y el botón conservan el fondo azul medianoche y la conversación funciona igual

### Requirement: Conversación por texto libre con memoria
Aura SHALL tener un campo de texto (placeholder "Escribí tu consulta...") con el botón "Enviar" y envío con Enter. Un motor de reglas en TypeScript MUST normalizar el texto (sin tildes, minúsculas, letras estiradas y abreviaturas de chat), reconocer la intención y recordar el tema y la prestación de la charla. Las sugerencias SHALL cambiar según el tema, y "Limpiar chat" MUST reiniciar la conversación y su memoria.

#### Scenario: Memoria de la prestación
- **WHEN** el paciente pregunta "¿cuánto dura un tratamiento de conducto?" y después "¿y quién lo hace?"
- **THEN** Aura responde la duración de Endodoncia y luego los profesionales activos de esa prestación

#### Scenario: Sugerencias según el tema
- **WHEN** el paciente pregunta cómo cancelar su turno
- **THEN** las sugerencias pasan a reprogramar, confirmar y lista de espera, sin repetir la de cancelar

#### Scenario: Limpiar chat
- **WHEN** el paciente toca "Limpiar chat"
- **THEN** la conversación queda vacía, las sugerencias vuelven a las iniciales y el foco queda en el campo de texto

### Requirement: Reserva guiada por Aura
Cuando el paciente pide un turno sin decir cuál ("quiero sacar un turno", "necesito atenderme", "¿hay turnos libres?"), Aura SHALL preguntar qué prestación necesita y ofrecer como botones las prestaciones reales. Con la prestación elegida MUST entregar un acceso a `/reservar?prestacion=<id>`, y la reserva pública MUST arrancar con esa prestación elegida. Un id inexistente deja la reserva en el primer paso.

#### Scenario: Turno para una prestación
- **WHEN** el paciente escribe "necesito atenderme" y toca "Endodoncia / Conducto · 60 min"
- **THEN** Aura ofrece "Reservar Endodoncia / Conducto" hacia `/reservar?prestacion=4`, y la reserva abre en el paso del profesional

#### Scenario: Sin prestación decidida
- **WHEN** el paciente toca "Todavía no sé"
- **THEN** Aura ofrece "Ir a reservar" hacia `/reservar`

### Requirement: Profesionales y horarios en la conversación
Cuando el paciente pregunta quién atiende, qué especialistas hay o en qué horarios trabajan, Aura SHALL responder con los profesionales activos que devuelve `GET /api/publico/profesionales` (de una prestación o de todas), el horario de atención y la anticipación vigente.

#### Scenario: Quién atiende
- **WHEN** el paciente escribe "¿qué especialistas hay?"
- **THEN** Aura lista los profesionales activos sin repetir, el horario de atención y la anticipación mínima y los días que abarca la reserva

### Requirement: Modo operativo conversacional en el panel
En `/panel/*` Aura SHALL responder en lenguaje natural preguntas operativas: los turnos de hoy con los datos reales del día, y los pasos para cargar un turno o un sobreturno, bloquear un feriado o vacaciones, cambiar franjas, agregar a la lista de espera y marcar la asistencia, con un botón a la pantalla de cada tarea. Si el rol no puede hacerla, MUST explicar quién la hace. Las sugerencias MUST depender del rol.

#### Scenario: Turnos de hoy
- **WHEN** recepción escribe "¿Cuántos turnos hay hoy?"
- **THEN** Aura muestra la cantidad de turnos de hoy por estado y el botón "Ir a Agenda"

#### Scenario: Bloquear un feriado
- **WHEN** el administrador escribe "¿Cómo bloqueo un feriado?"
- **THEN** Aura explica los pasos de "Registrar un bloqueo" y ofrece "Ir a Horarios y bloqueos"

#### Scenario: Tarea de otro rol
- **WHEN** un profesional escribe "quiero cargar un sobreturno"
- **THEN** Aura le indica que no está disponible para su rol y que lo hace Administrador del Sistema o Área de Recepción

### Requirement: Opciones legibles en los dos modos
Las opciones dentro del chat y las sugerencias de Aura MUST cumplir WCAG 2.1 AA en modo claro y oscuro: texto 4.5:1 sobre su fondo y borde 3:1 contra el chat, en reposo y al pasar el cursor. En modo claro SHALL usar fondo menta `#F0FDFA`, borde de 1.5px `#0D9488`, texto `#115E59` en negrita y, al pasar el cursor, fondo `#0F766E` con texto blanco.

#### Scenario: Opción en modo claro
- **WHEN** el paciente ve la opción "Blanqueamiento Dental · 60 min" con el modo claro activo
- **THEN** la lee en verde petróleo oscuro sobre menta con borde definido, y al pasar el cursor se invierte a texto blanco sobre petróleo

#### Scenario: Contraste verificado
- **WHEN** se corre el test de contraste de las opciones
- **THEN** texto y borde cumplen WCAG AA en los dos modos, en reposo y al pasar el cursor
