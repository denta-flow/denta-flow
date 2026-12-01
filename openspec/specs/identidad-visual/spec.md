# identidad-visual Specification

## Purpose

Identidad visual propia de DentaFlow (isotipo, paleta y tokens) y los layouts del portal público y del panel interno, sin cambiar el comportamiento, los textos accesibles ni los contratos de la API de las pantallas existentes.

## Requirements

### Requirement: Isotipo propio de DentaFlow

El frontend SHALL usar un isotipo SVG propio de DentaFlow, en verde petróleo `#0F766E` y turquesa `#0D9488`, en el header público, el sidebar del panel, la pantalla `/ingresar` y como `favicon`. El isotipo MUST ser decorativo (`aria-hidden`) cuando va acompañado del nombre "DentaFlow" en texto, para no duplicar el nombre accesible.

#### Scenario: El nombre accesible de la portada no cambia

- **WHEN** un visitante abre `/`
- **THEN** ve el isotipo junto al encabezado de nivel 1 cuyo nombre accesible es exactamente "DentaFlow"

#### Scenario: Favicon propio

- **WHEN** el navegador carga cualquier ruta de la SPA
- **THEN** el ícono de la pestaña es el isotipo de DentaFlow y no el logo por defecto de Vite

### Requirement: Paleta y tokens visuales

El frontend SHALL definir sus colores como tokens de tema: primario `#0F766E`, hover `#115E59`, superficies `#F8FAFC` y `#F0FDFA`, bordes `#E2E8F0` y texto `#0F172A`. Cada estado de turno (`pendiente`, `confirmado`, `asistio`, `ausente`, `ausente_con_aviso`, `cancelado`) MUST tener un badge con color propio y distinto de los demás, y su texto MUST seguir leyéndose sin depender del color. Todo par de texto y fondo MUST superar el contraste 4.5:1 (WCAG 2.1 AA).

#### Scenario: Badges diferenciados por estado

- **WHEN** la agenda muestra turnos en los seis estados
- **THEN** cada badge muestra el nombre del estado en texto y usa una combinación de colores distinta a la de los otros cinco estados

#### Scenario: Sin paleta por defecto

- **WHEN** se revisa el código del frontend
- **THEN** no quedan clases `sky-*`: los colores de marca salen de los tokens

### Requirement: Portada pública con prestaciones y contacto

La portada `/` SHALL mostrar la propuesta de valor del consultorio, las prestaciones activas leídas de `GET /api/publico/prestaciones` (nombre y duración), los horarios de atención, el contacto del consultorio y los accesos "Reservar un turno", "Ingreso del personal" (o "Ir al panel" con sesión) y "Manual de uso". Si las prestaciones no cargan, la portada MUST seguir mostrando los accesos a reservar y al manual.

#### Scenario: Tarjetas de prestaciones activas

- **GIVEN** la API pública devuelve "Limpieza" de 40 minutos
- **WHEN** un visitante abre `/`
- **THEN** ve una tarjeta "Limpieza" con "40 min" y un acceso para reservar

### Requirement: Botón flotante de WhatsApp en la portada

Cuando el consultorio configuró su número de WhatsApp, la portada SHALL mostrar un botón flotante con un enlace `wa.me` a ese número (sin API, RN-NO-04) y nombre accesible "Escribinos por WhatsApp".

#### Scenario: Número configurado

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `5491100000000`
- **WHEN** un visitante abre `/`
- **THEN** ve el enlace "Escribinos por WhatsApp" hacia `https://wa.me/5491100000000`

#### Scenario: Sin número de WhatsApp configurado

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` está vacío
- **WHEN** un visitante abre `/`
- **THEN** no aparece el botón flotante de WhatsApp

### Requirement: Reserva en tres pasos visuales

La reserva `/reservar` SHALL mostrar una barra de progreso accesible ("Progreso de la reserva") con tres pasos: 1 Prestación, 2 Profesional y horario, 3 Tus datos. El paso actual MUST marcarse con `aria-current="step"`. La elección de profesional y la de día y horario MUST quedar dentro del paso 2. El flujo, los encabezados de cada sub-paso, el foco y el contrato con la API de C-16 MUST no cambiar.

#### Scenario: Progreso en el paso 2

- **WHEN** el paciente eligió la prestación y está eligiendo el profesional o el día y horario
- **THEN** la barra marca "Profesional y horario" como paso actual y "Prestación" como completado

### Requirement: Comprobante de reserva compartible

El comprobante final de la reserva SHALL ofrecer guardarlo en WhatsApp (`wa.me/?text=`) e imprimirlo, sin incluir DNI, teléfono ni email del paciente (Ley 25.326).

#### Scenario: Comprobante sin datos personales

- **WHEN** la reserva se confirmó
- **THEN** el enlace "Guardar en WhatsApp" lleva fecha, hora, prestación y profesional, y no lleva DNI, teléfono ni email

### Requirement: Layout del panel con sidebar

Las pantallas del panel SHALL compartir un layout con barra lateral fija en escritorio (desde 1024 px) y un menú colapsable en móvil, con un botón "Menú" que indica su estado con `aria-expanded`. La cabecera MUST mostrar el email y el rol del usuario y el botón "Cerrar sesión". La navegación MUST seguir siendo `navigation` con nombre "Secciones del panel", con las mismas secciones por rol y el mismo `aria-current`.

#### Scenario: Menú móvil colapsable

- **GIVEN** una pantalla angosta
- **WHEN** el usuario toca "Menú"
- **THEN** se despliegan las secciones y el botón pasa a `aria-expanded="true"`

### Requirement: Tablero del panel con KPIs del día

La vista `/panel` SHALL mostrar tarjetas de resumen de los turnos de hoy en hora del consultorio: total de turnos vigentes, pendientes, confirmados y asistencias registradas, leídas de `GET /api/agenda/turnos` con el mismo filtro por rol que la agenda (el profesional solo ve los suyos, forzado por el backend). Si la consulta falla, las tarjetas MUST mostrar "—" sin romper el resto del panel.

#### Scenario: KPIs de recepción

- **GIVEN** hoy hay 2 turnos pendientes, 1 confirmado y 1 con asistencia
- **WHEN** recepción abre `/panel`
- **THEN** ve "Turnos de hoy" 4, "Pendientes" 2, "Confirmados" 1 y "Asistencias" 1

### Requirement: Agenda codificada por color

Cada turno de `/panel/agenda` SHALL mostrar un borde lateral con el color de su estado, la hora como dato principal y el paciente y la prestación con jerarquía tipográfica clara. Las acciones de asistencia, WhatsApp e historial MUST mantener sus nombres accesibles y permisos por rol.

#### Scenario: Turno confirmado

- **WHEN** la agenda muestra un turno `confirmado`
- **THEN** la tarjeta tiene el borde del color de "Confirmado" y el badge con el texto "Confirmado"
