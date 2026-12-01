# Proposal — C-25 `v2-identidad-ui-profesional`

## Why

El MVP de DentaFlow (C-01 a C-24) quedó funcionalmente completo, pero la interfaz se armó con la paleta por defecto de Tailwind (`sky`), sin logo ni identidad propia (`design-system/README.md`, política `off` por el plazo del 2026-11-26, DD-10). Para la presentación y para la evolución v2 (`CHANGES.md` §FASE 6, [C-25]) el equipo pidió una identidad visual propia y un rediseño de las pantallas más vistas:

- el **portal público** (portada `/` y reserva `/reservar`, US-010, C-16), tomando como referencia el estilo de los portales de reserva por pasos (tipo ReservaSimple);
- el **panel interno** (`/ingresar` y `/panel/*`, US-020, US-023, C-04, C-11), tomando como referencia los paneles con barra lateral y tarjetas de resumen de los software de gestión (tipo Dentalsoft o facturAR).

Las referencias son solo de estructura y jerarquía visual: no se copia marca, logo, texto ni imagen de ningún producto.

## What Changes

- **Identidad**: isotipo SVG propio de DentaFlow (diente estilizado con una línea de flujo, en verde petróleo `#0F766E` y turquesa `#0D9488`), usado en el header público, el sidebar del panel, `/ingresar` y el `favicon`. Reemplaza el favicon por defecto de Vite.
- **Tokens visuales** en `frontend/src/index.css` (Tailwind v4 `@theme`): primario Teal Clínico `#0F766E`, hover `#115E59`, superficies `#F8FAFC` y `#F0FDFA`, bordes `#E2E8F0`, texto `#0F172A`, foco, y badges semánticos por estado de turno (RN-TU-05: `pendiente`, `confirmado`, `asistio`, `ausente`, `ausente_con_aviso`, `cancelado`). Toda la UI deja de usar `sky-*` y usa la escala `marca-*`.
- **Portada pública (`/`)**: header con logo, propuesta de valor, tarjetas de prestaciones activas leídas de `GET /api/publico/prestaciones` (sin endpoint nuevo), horarios de atención y contacto (`GET /api/publico/contacto`), accesos a reservar y al manual y botón flotante de WhatsApp (enlace `wa.me`, RN-NO-04) si el consultorio configuró su número.
- **Reserva (`/reservar`)**: barra de progreso de **3 pasos visuales** (1 Prestación · 2 Profesional y horario · 3 Tus datos) sobre los sub-pasos existentes, sin cambiar el flujo ni el contrato de C-16; comprobante final con "Guardar en WhatsApp" (`wa.me/?text=`) e "Imprimir comprobante".
- **Panel interno**: layout con sidebar fija en escritorio y menú colapsable en móvil (`BarraDelPanel`), cabecera con email y rol; `/panel` pasa a ser un tablero con tarjetas KPI del día (lectura de `GET /api/agenda/turnos`, mismo filtro por rol del backend); `/ingresar` con panel de marca.
- **Agenda (`/panel/agenda`)**: tarjetas de turno con borde lateral coloreado por estado, mejor jerarquía (hora, paciente, prestación) y acciones agrupadas.
- Se conservan todos los `data-testid`, roles ARIA, nombres accesibles, textos y contratos de API.

Fuera de alcance (otros changes de la fase 6): pantallas de horarios, bloqueos y parámetros y el asistente virtual (C-26), email real y mejoras de WhatsApp (C-27), portada de la organización y despliegue (C-28).

## Capabilities

### New Capabilities

- `identidad-visual`: identidad de marca, tokens y layouts del portal público y del panel interno.

### Modified Capabilities

— (ningún requisito existente cambia de comportamiento; los specs de `reserva-online`, `agenda-interna` y `autorizacion-por-rol` siguen vigentes tal cual).

## Impact

- Solo `frontend/` (React + Tailwind) y documentación. Sin cambios en backend, base de datos, migraciones Flyway ni endpoints.
- Variables nuevas opcionales del frontend (públicas, quedan en el bundle): `VITE_WHATSAPP_CONSULTORIO` y `VITE_HORARIO_ATENCION`.
- Privacidad (Ley 25.326): la portada y el tablero no muestran datos personales nuevos; el comprobante compartible solo lleva fecha, prestación y profesional, nunca DNI, teléfono ni email.
- Accesibilidad: se mantiene WCAG 2.1 AA (contraste de los tokens verificado en `design.md`).

## Revisión 2 (2026-12-01): acabado tipo dashboard SaaS y modo oscuro

Tras revisar la primera versión, el equipo la encontró demasiado plana y pidió:

- **Isotipo oficial**: vectorizar en SVG el molar de cintas de `frontend/public/logo-dentaflow.png` (degradé `#0D9488` → `#2DD4BF` / `#34D399` sobre `#0B132B`) y usarlo en la cabecera pública, el sidebar, `/ingresar` y el `favicon`. Reemplaza el isotipo de la versión 1.
- **Modo claro y modo oscuro** con selector accesible (`ThemeToggle`) en el panel, `/ingresar`, `/`, `/reservar` y `/manual`, persistido en `localStorage` (`dentaflow-tema`) y aplicado sin parpadeo desde `index.html`.
- **Acabado tipo facturAR**: sidebar azul medianoche con indicador turquesa, KPIs con ícono en contenedor translúcido, tablas, filtros, diálogos y tarjetas refinados en todo el panel, login en pantalla dividida y hero con degradado en el portal.

Sigue siendo solo frontend: sin cambios de API, base ni migraciones, y con los mismos `data-testid`, roles ARIA, textos accesibles y contratos.

## Revisión 3 (2026-12-01): ergonomía y acabado inspirados en facturAR

- **App shell del panel**: en escritorio, alto de pantalla con la barra lateral y la cabecera fijas y scroll solo en el contenido. Los encabezados de acción (título y botones; fechas y filtros en la agenda) quedan sticky con fondo translúcido. Las cabeceras públicas quedan fijas, la barra de progreso de `/reservar` pasa a la cabecera y se agrega un botón flotante "Volver arriba" a partir de 300 px.
- **Acabado de marca**: tarjetas principales con línea superior de 3 px en degradé (`#0F766E` → `#14B8A6` → `#38BDF8`) y elevación al pasar el cursor; botones primarios con degradé turquesa y sombra.
- **Filtro rápido en la agenda** (texto y estado) sobre los turnos ya cargados.
- **Buscador de pacientes** con efecto cristal en "Nuevo turno".

Límites respetados:

- La búsqueda de la agenda no incluye el DNI porque la agenda no lo recibe (Ley 25.326).
- El buscador de pacientes usa la búsqueda por DNI de C-12: no hay endpoint que liste pacientes, y crearlo cambiaría un contrato de API con datos personales (gobernanza CRÍTICA), fuera de este change.
- El degradé de los botones no llega a `#14B8A6`, porque el texto blanco quedaría en 2.5:1 (por debajo de WCAG AA).
