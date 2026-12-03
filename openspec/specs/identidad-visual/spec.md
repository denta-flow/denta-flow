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

### Requirement: Tipografía del nombre de marca

El nombre "DentaFlow" SHALL mostrarse en la cabecera pública, el hero de la portada, el sidebar del panel y `/ingresar` con la tipografía geométrica de marca (Plus Jakarta Sans, con respaldo del sistema) y en dos tonos: "Denta" sólido y "Flow" con un degradé turquesa-cian. El nombre accesible MUST seguir siendo exactamente "DentaFlow", leído una sola vez.

#### Scenario: Nombre bicolor sin cambiar el nombre accesible

- **WHEN** un visitante abre `/` con un lector de pantalla
- **THEN** ve "Denta" sólido y "Flow" en degradé, y el encabezado de nivel 1 se anuncia como "DentaFlow"

#### Scenario: Colores del nombre según el fondo

- **WHEN** el nombre se muestra en modo oscuro, en el sidebar o en la columna medianoche de `/ingresar`
- **THEN** "Denta" es blanco hielo y "Flow" va de `#2DD4BF` a `#38BDF8`; en modo claro "Denta" es pizarra oscuro y "Flow" usa una versión más profunda del mismo degradé (`#0D9488` → `#0284C7`) para leerse sobre blanco

### Requirement: Paleta y tokens visuales

El frontend SHALL definir sus colores como tokens de tema con un valor para el modo claro y otro para el modo oscuro, tomados del logo (azul medianoche y turquesa). Cada estado de turno MUST tener un badge con color propio y distinto, y su texto MUST leerse sin depender del color. Todo par de texto y fondo MUST superar el contraste 4.5:1 (WCAG 2.1 AA) en los dos modos.

#### Scenario: Modo claro estilo dashboard

- **WHEN** la SPA está en modo claro
- **THEN** usa fondo gris azulado `#E8EEF5`, tarjetas `#FFFFFF` con borde `#CBD5E1` y sombra `0 4px 14px -2px rgba(15, 23, 42, 0.08)`, botones secundarios blancos con borde `#CBD5E1` y hover `#E2E8F0`, texto `#0F172A`, primario `#0F766E` (hover `#115E59`) y la barra lateral del panel en azul medianoche `#0B132B` con acentos turquesa

#### Scenario: Modo oscuro del logo

- **WHEN** la SPA está en modo oscuro
- **THEN** usa fondo `#0B132B`, superficies `#111C35` y `#16223E`, bordes `#2A3B5C`, acentos `#2DD4BF` y `#14B8A6`, texto `#F8FAFC` y texto secundario `#94A3B8`

#### Scenario: Badges diferenciados por estado

- **WHEN** la agenda muestra turnos en los seis estados
- **THEN** cada badge muestra el nombre del estado en texto y usa una combinación de colores distinta a la de los otros cinco estados

#### Scenario: Campos editables bien visibles

- **WHEN** un formulario muestra campos de texto, fechas, horas o selects
- **THEN** en modo claro tienen fondo `#F8FAFC`, borde `#8291A7` (lo más cercano a `#94A3B8` que llega a 3:1), texto `#0F172A` y placeholder `#64748B`; en oscuro, fondo `#0D1730` y borde `#5B6F96`; y al enfocarlos pasan a fondo de tarjeta, borde del acento y un anillo suave turquesa

#### Scenario: Badges de la lista de espera

- **WHEN** `/panel/lista-espera` muestra entradas activas, ofrecidas, atendidas y vencidas
- **THEN** cada badge muestra el estado en texto y usa su color semántico (activa = pendiente de oferta en ámbar, ofrecida en cian, atendida en esmeralda y vencida en rosa coral), en modo claro y oscuro

#### Scenario: Controles nativos legibles en modo oscuro

- **WHEN** la SPA está en modo oscuro
- **THEN** el documento declara `color-scheme: dark` (y `light` en modo claro), así los íconos nativos de calendario y reloj de los campos de fecha y hora se ven claros sobre el fondo oscuro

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

Cuando el consultorio configuró su número de WhatsApp, la portada SHALL mostrar un botón flotante con un enlace `wa.me` a ese número (sin API, RN-NO-04) y nombre accesible "Escribinos por WhatsApp". El número MUST normalizarse con las reglas del teléfono del paciente: quitar `+`, `00`, espacios, guiones, puntos y paréntesis, y pasar el formato nacional argentino a `549…`. Un número vacío o inválido MUST ocultar el botón sin errores.

#### Scenario: Número configurado

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `5491100000000`
- **WHEN** un visitante abre `/`
- **THEN** ve el enlace "Escribinos por WhatsApp" hacia `https://wa.me/5491100000000`

#### Scenario: Número con signos y espacios

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `+54 9 (11) 5555-0000`
- **WHEN** un visitante abre `/`
- **THEN** el enlace apunta a `https://wa.me/5491155550000`

#### Scenario: Número en formato nacional

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `011 15 5555-0000`
- **WHEN** un visitante abre `/`
- **THEN** el enlace apunta a `https://wa.me/5491155550000`

#### Scenario: Sin número de WhatsApp configurado

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` está vacío
- **WHEN** un visitante abre `/`
- **THEN** no aparece el botón flotante de WhatsApp

#### Scenario: Número inválido

- **GIVEN** `VITE_WHATSAPP_CONSULTORIO` vale `consultar`
- **WHEN** un visitante abre `/`
- **THEN** no aparece el botón flotante de WhatsApp y la página no muestra errores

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

### Requirement: Estructura fija del panel y encabezados a la vista

En escritorio, el panel interno SHALL ocupar el alto de la pantalla con la barra lateral fija, la cabecera (usuario, rol, selector de tema y cierre de sesión) fija arriba con fondo translúcido desenfocado y el desplazamiento solo en el contenido. El encabezado de acción de cada pantalla (título y botones principales, o la barra de fechas y filtros de la agenda) MUST quedar pegado arriba al desplazarse.

#### Scenario: Agenda larga en escritorio

- **GIVEN** la agenda del día tiene más turnos de los que entran en pantalla
- **WHEN** el usuario se desplaza hacia abajo
- **THEN** siguen a la vista la barra lateral, la cabecera, el título "Agenda" con "Nuevo turno" y los filtros

#### Scenario: Panel en el celular

- **WHEN** el usuario se desplaza en una pantalla del panel en el celular
- **THEN** la barra con el logo, el botón "Menú" y la cabecera queda fija arriba

### Requirement: Cabecera pública fija y progreso de la reserva a la vista

Las cabeceras de `/`, `/reservar` y `/manual` SHALL quedar fijas arriba con fondo translúcido desenfocado. En `/reservar`, la barra de progreso de los tres pasos MUST ir dentro de la cabecera fija, así queda siempre a la vista.

#### Scenario: Paso actual siempre visible

- **WHEN** el paciente se desplaza en `/reservar`
- **THEN** sigue viendo en qué paso está

### Requirement: Botón para volver arriba

Las pantallas del panel, `/`, `/reservar` y `/manual` SHALL mostrar un botón flotante "Volver arriba" cuando el desplazamiento supera los 300 px, sea el de la página o el del contenido del panel. Al usarlo, MUST volver al principio (sin animación si el usuario pidió reducir el movimiento) y dejar el foco en el título de la pantalla.

#### Scenario: Aparece y vuelve arriba

- **GIVEN** el usuario se desplazó 800 px
- **WHEN** activa "Volver arriba"
- **THEN** la pantalla vuelve al principio y el foco queda en el encabezado de nivel 1

### Requirement: Tarjetas y botones primarios de marca

Las tarjetas principales SHALL tener una línea superior de 3 px con el degradé de marca (`#0F766E`, `#14B8A6`, `#38BDF8`) que sigue exactamente el borde redondeado de la tarjeta (la tarjeta recorta su contenido) y, las de KPIs y prestaciones, elevación sutil al pasar el cursor. Los botones primarios SHALL usar un degradé de marca con sombra turquesa cuyo texto blanco MUST superar 4.5:1 en todo el ancho.

#### Scenario: Tarjetas con línea de marca

- **WHEN** se ven los KPIs del panel, las prestaciones y el paso a paso de la portada, el formulario de ingreso, la reserva o las secciones de ausentismo
- **THEN** cada tarjeta muestra la línea de 3 px con el degradé, en modo claro y oscuro, curvada con las esquinas de la tarjeta y sin sobresalir de ellas

#### Scenario: Contraste del botón con degradé

- **WHEN** se mide el contraste del texto blanco sobre cualquier punto del degradé del botón primario
- **THEN** es de al menos 4.5:1, porque el degradé va de `#0F766E` a `#0E8278` y no llega a `#14B8A6` (2.5:1)

### Requirement: Filtro rápido de la agenda

La agenda SHALL ofrecer una barra de filtro rápido sobre los turnos ya cargados: búsqueda por texto en paciente, prestación, profesional y sillón (sin distinguir mayúsculas ni tildes) y botones de estado con su cantidad e `aria-pressed`. El filtro MUST NOT cambiar la URL ni volver a consultar la API, y MUST NOT buscar por DNI, porque la agenda no recibe el DNI (Ley 25.326).

#### Scenario: Buscar un paciente en el día

- **GIVEN** la agenda del día muestra 6 turnos
- **WHEN** recepción escribe "carla"
- **THEN** ve solo el turno de Carla y el texto "Mostrando 1 de 6 turnos", sin un pedido nuevo a la API

#### Scenario: Sin coincidencias

- **WHEN** la búsqueda no coincide con ningún turno
- **THEN** la pantalla dice "Ningún turno coincide con la búsqueda" y ofrece "Limpiar la búsqueda"

### Requirement: Buscador de pacientes en la carga manual

La pantalla "Nuevo turno" SHALL ofrecer "Buscar paciente existente", que abre un diálogo con efecto cristal para buscar pacientes por DNI con el mismo endpoint de C-12 (`POST /api/pacientes/busqueda`, el DNI en el cuerpo). Los encontrados mientras el diálogo está abierto MUST poder filtrarse por nombre o DNI y elegirse para completar el formulario. Un DNI no registrado MUST ofrecer cargarlo como paciente nuevo. La API MUST NOT listar pacientes.

#### Scenario: Elegir un paciente encontrado

- **WHEN** recepción busca un DNI registrado y elige "Usar a Ana Ejemplo"
- **THEN** el diálogo se cierra y el formulario queda con el DNI, nombre, apellido, teléfono y email de Ana

#### Scenario: Paciente nuevo

- **WHEN** el DNI buscado no está registrado y recepción elige "Cargar como paciente nuevo"
- **THEN** el formulario queda con ese DNI, el resto vacío y el foco en "Nombre"

### Requirement: Acciones secundarias tipo pill

Los enlaces de acción ("Manual de uso", "Ver horarios disponibles", "Ir a la agenda", "Volver al inicio", "Volver al panel") SHALL mostrarse como botones tipo pill, sin subrayado: fondo translúcido de marca, borde suave, ícono decorativo y transición al pasar el cursor, con al menos 44 px de alto. Los enlaces dentro de un párrafo de texto (por ejemplo, en el manual) siguen subrayados. El texto del enlace MUST seguir siendo su nombre accesible.

#### Scenario: Volver al portal desde las pantallas públicas

- **WHEN** alguien abre `/reservar`, `/manual`, `/turno/:token/*` o `/lista-espera/aceptar`
- **THEN** la cabecera muestra el logo "DentaFlow" como enlace a `/` y la pill "Volver al inicio" junto al selector de tema

#### Scenario: Volver al portal desde el ingreso

- **WHEN** alguien abre `/ingresar` (por ejemplo, después de cerrar sesión)
- **THEN** el logo "DentaFlow" y la pill "Volver al inicio", junto al selector de tema, llevan a `/`

#### Scenario: Retornos del manual

- **WHEN** alguien abre `/manual`
- **THEN** "Volver al inicio" (sin sesión) o "Volver al panel" (con sesión) es una pill con ícono, sin subrayado

#### Scenario: Manual de uso desde la portada

- **WHEN** un visitante abre `/`
- **THEN** "Manual de uso" es un enlace pill hacia `/manual`, sin subrayado, cuyo nombre accesible es "Manual de uso"

### Requirement: Selector de día y horario uniforme

El paso "día y horario" de `/reservar` (y la reprogramación del paciente) SHALL mostrar los días en una grilla de tarjetas de igual tamaño, sin saltos de línea: el día de la semana abreviado en mayúsculas suaves arriba (p. ej. "MIÉ") y la fecha compacta en negrita abajo ("02/12"). Los horarios SHALL tener el mismo ancho y alto. El día y el horario elegidos MUST destacarse y exponerse con `aria-pressed`.

#### Scenario: Día elegido en el celular

- **WHEN** el paciente elige el miércoles 2/12 en una pantalla de 390 px
- **THEN** cada tarjeta ocupa dos renglones ("MIÉ" y "02/12"), ninguna se parte en más, y la elegida queda con fondo de marca y `aria-pressed="true"`

### Requirement: Confirmación de la carga manual

Después de cargar un turno o un sobreturno en `/panel/agenda/nuevo-turno`, la pantalla SHALL mostrar una tarjeta de confirmación con ícono de éxito, el resumen del turno (paciente, prestación, profesional, sillón, fecha, horario y badge de estado) y las acciones "Ver en la agenda" (a la fecha del turno) y "Cargar otro turno". El anuncio para lectores de pantalla MUST seguir siendo "Turno cargado" o "Sobreturno cargado". La tarjeta MUST NOT mostrar DNI, teléfono ni email.

#### Scenario: Turno cargado para el martes

- **WHEN** recepción carga un turno para el martes 1/12 de 09:00 a 09:40
- **THEN** se anuncia "Turno cargado", la tarjeta muestra "martes 1 de diciembre de 2026", "09:00 a 09:40" y el badge "Pendiente", y "Ver en la agenda" lleva a `/panel/agenda?fecha=2026-12-01`

#### Scenario: Cargar otro turno

- **WHEN** recepción elige "Cargar otro turno" en la tarjeta
- **THEN** la tarjeta se cierra y el foco queda en el campo DNI del formulario vacío

### Requirement: Próximos turnos en la agenda

En la vista diaria, `/panel/agenda` SHALL ofrecer un acceso rápido a los próximos días con turnos (hasta 5, dentro de los 14 días siguientes al día mostrado y con los mismos filtros), como botones con el día y la cantidad (p. ej. "Viernes 4 dic (4)") que llevan a esa fecha. Cuando el día mostrado no tiene turnos, el acceso MUST destacarse.

#### Scenario: Hoy sin turnos y turnos el martes

- **GIVEN** hoy no hay turnos y el martes 1/12 hay 5
- **WHEN** recepción abre `/panel/agenda`
- **THEN** ve destacado "Este día no tiene turnos. Próximos turnos:" con el botón "Martes 1 dic" y la cantidad 5, y al elegirlo la agenda pasa a `?fecha=2026-12-01`

#### Scenario: Sin turnos en las próximas dos semanas

- **WHEN** ni el día mostrado ni los 14 días siguientes tienen turnos
- **THEN** la pantalla dice "No hay turnos agendados en los próximos 14 días." y consulta `GET /api/agenda/turnos` en dos rangos de 7 días

### Requirement: Navegación del portal público

La cabecera de la portada SHALL ofrecer accesos rápidos a "Prestaciones" y "Horarios" (anclas de la misma página), "Manual" e "Ingresar" (o "Panel" con sesión). Al terminar una reserva, la confirmación SHALL ofrecer "Volver al inicio" y "Reservar otro turno"; al terminar de confirmar, cancelar o reprogramar desde el email, la pantalla SHALL ofrecer "Volver al inicio".

#### Scenario: Accesos rápidos de la portada

- **WHEN** un visitante abre `/`
- **THEN** la navegación "Accesos rápidos" lleva a `#prestaciones`, `#horarios`, `/manual` e `/ingresar`

#### Scenario: Reservar otro turno

- **WHEN** el paciente terminó una reserva y elige "Reservar otro turno"
- **THEN** la reserva vuelve al primer paso con la prestación, el horario y los datos vacíos

### Requirement: Horarios agrupados y resumen del paso 1

En el paso 2 de `/reservar` la pantalla SHALL mostrar una pill con la prestación elegida y su duración, como el resumen del paso 3. Los horarios libres del día SHALL agruparse en Mañana (antes de las 13:00), Tarde (de 13:00 a 19:59) y Noche (desde las 20:00), mostrando solo los bloques con horarios y dentro del grupo "Horarios".

#### Scenario: Día con horarios de mañana y tarde

- **GIVEN** el paciente eligió "Limpieza" (30 min) y un día con horarios a las 09:00 y a las 14:00
- **WHEN** ve el paso 2
- **THEN** ve la pill "Limpieza · 30 min" y los bloques "Mañana" y "Tarde", sin "Noche"

### Requirement: Badges y avisos unificados del panel

Los estados y roles del panel SHALL mostrarse con el mismo badge tipo pill (`EstadoBadge`), con el texto siempre visible y colores claros y oscuros: Activo en esmeralda con punto, Inactivo en gris, y los roles Administrador en turquesa, Recepción en cian y Profesional en índigo. Los avisos de éxito y error de usuarios y recursos SHALL ser banners con ícono, borde y fondo translúcido, manteniendo `role="status"` y `role="alert"`.

#### Scenario: Tabla de usuarios

- **WHEN** el administrador abre `/panel/usuarios`
- **THEN** cada fila muestra el estado y el rol como pills de color, "(vos)" como badge separado del email, y "Desactivar" y "Reactivar" con hover coral y esmeralda

#### Scenario: Usuario desactivado

- **WHEN** el administrador desactiva un usuario
- **THEN** aparece un banner de éxito "Usuario desactivado" con ícono, anunciado por la región `role="status"`
