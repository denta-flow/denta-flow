# identidad-visual Specification

## Purpose

Identidad visual propia de DentaFlow (isotipo, paleta, tokens y modos claro y oscuro) y los layouts del portal público y del panel interno, sin cambiar el comportamiento, los textos accesibles ni los contratos de la API de las pantallas existentes.

## Requirements

### Requirement: Isotipo propio de DentaFlow

El frontend SHALL usar el isotipo oficial de DentaFlow, vectorizado en SVG de `frontend/public/logo-dentaflow.png`: un molar de cintas fluidas entrelazadas con degradé de `#0D9488` a `#2DD4BF` y `#34D399`, sobre un contenedor azul medianoche `#0B132B`. Se usa en la cabecera pública, el sidebar del panel, `/ingresar` y como `favicon`, con el mismo dibujo en todos. El isotipo MUST ser decorativo (`aria-hidden`) cuando va acompañado del nombre "DentaFlow" en texto.

#### Scenario: El nombre accesible de la portada no cambia

- **WHEN** un visitante abre `/`
- **THEN** ve el isotipo junto al encabezado de nivel 1 cuyo nombre accesible es exactamente "DentaFlow"

#### Scenario: Favicon propio

- **WHEN** el navegador carga cualquier ruta de la SPA
- **THEN** el ícono de la pestaña es el molar de cintas sobre azul medianoche y no el logo por defecto de Vite

### Requirement: Paleta y tokens visuales

El frontend SHALL definir sus colores como tokens de tema con un valor para el modo claro y otro para el modo oscuro, tomados del logo (azul medianoche y turquesa). Cada estado de turno MUST tener un badge con color propio y distinto, y su texto MUST leerse sin depender del color. Todo par de texto y fondo MUST superar el contraste 4.5:1 (WCAG 2.1 AA) en los dos modos.

#### Scenario: Modo claro estilo dashboard

- **WHEN** la SPA está en modo claro
- **THEN** usa fondo `#F1F5F9`, tarjetas `#FFFFFF` con sombra sutil, bordes `#E2E8F0`, texto `#0F172A`, primario `#0F766E` (hover `#115E59`) y la barra lateral del panel en azul medianoche `#0B132B` con acentos turquesa

#### Scenario: Modo oscuro del logo

- **WHEN** la SPA está en modo oscuro
- **THEN** usa fondo `#0B132B`, superficies `#111C35` y `#16223E`, bordes `#1E2E52`, acentos `#2DD4BF` y `#14B8A6`, texto `#F8FAFC` y texto secundario `#94A3B8`

#### Scenario: Badges diferenciados por estado

- **WHEN** la agenda muestra turnos en los seis estados
- **THEN** cada badge muestra el nombre del estado en texto y usa una combinación de colores distinta a la de los otros cinco estados

#### Scenario: Sin paleta por defecto ni superficies fijas

- **WHEN** se revisa el código del frontend
- **THEN** no quedan clases `sky-*` ni fondos `bg-white` fijos: los colores salen de tokens que cambian con el tema

### Requirement: Selector de modo claro y oscuro

El frontend SHALL ofrecer un selector de tema (`ThemeToggle`) en la cabecera del panel, en `/ingresar` y en la cabecera de `/`, `/reservar` y `/manual`, con un nombre accesible que diga qué hace y un ícono decorativo de sol o luna. El modo MUST aplicarse con la clase `.dark` en `<html>` y guardarse en `localStorage` (`dentaflow-tema`); un script de `index.html` MUST aplicarlo antes de pintar, sin parpadeo.

#### Scenario: Cambiar a modo oscuro

- **GIVEN** la pantalla está en modo claro
- **WHEN** el usuario activa "Cambiar a modo oscuro"
- **THEN** `<html>` tiene la clase `dark`, `localStorage` guarda `oscuro` y el botón pasa a llamarse "Cambiar a modo claro"

#### Scenario: Sin elección guardada

- **GIVEN** no hay `dentaflow-tema` en `localStorage`
- **WHEN** se abre la SPA
- **THEN** se usa el modo que prefiere el sistema operativo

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
