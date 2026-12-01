# Design — C-25 `v2-identidad-ui-profesional`

## Context

El frontend (React + Vite + Tailwind v4) usa la paleta `sky` de Tailwind en ~30 archivos, no tiene logo (el `favicon.svg` es el de Vite) y cada pantalla del panel renderiza `<BarraDelPanel />` como header horizontal seguido de su propio `<main>`. La suite (408 tests de Vitest + Testing Library) consulta por rol, nombre accesible y texto; por eso el rediseño no puede cambiar nombres accesibles, encabezados, `aria-current`, `data-testid` ni la cantidad de enlaces con un mismo nombre.

Referencias de estilo: portales de reserva por pasos (tipo ReservaSimple) para `/` y `/reservar`, y paneles de gestión con barra lateral y KPIs (tipo Dentalsoft o facturAR) para `/panel`. Solo se toma la estructura; nada de marca, texto ni imágenes de terceros.

## Goals / Non-Goals

**Goals:** identidad propia (isotipo + tokens), portal público más claro, panel con sidebar y KPIs, agenda codificada por color, sin romper tests ni contratos.

**Non-Goals:** nuevas pantallas de configuración (C-26), endpoints nuevos, tema oscuro, cambiar el flujo de la reserva de C-16.

## Decisions

### D1. Tokens en `@theme` de Tailwind v4 con escala `marca-*`

Se define en `src/index.css` una escala `--color-marca-50…950` basada en el teal (`600 = #0D9488`, `700 = #0F766E`, `800 = #115E59`) y tokens semánticos (`--color-superficie`, `--color-superficie-marca`, `--color-borde`, `--color-texto`). Todas las clases `sky-*` se reemplazan por `marca-*` con el mismo número de tono, así el contraste ya verificado (AA) se mantiene: `marca-700` sobre blanco ≈ 5.5:1, `marca-800` sobre blanco ≈ 7.6:1, blanco sobre `marca-700` ≈ 5.5:1. `#0D9488` (≈ 3.7:1) se usa solo en el isotipo y en elementos decorativos, nunca en texto.

Alternativa descartada: redefinir `--color-sky-*` con valores teal. Evita el reemplazo pero deja nombres engañosos en el código.

### D2. Isotipo como componente React y como `favicon.svg`

`src/components/marca/Isotipo.tsx` dibuja el diente estilizado con la línea de flujo en un `viewBox` de 48×48, con `aria-hidden` y `focusable="false"`; `Logo` lo acompaña con el texto "DentaFlow". El mismo dibujo se guarda en `public/favicon.svg`. Sin dependencias ni fuentes remotas.

### D3. Layout del panel sin tocar el árbol de rutas

`BarraDelPanel` sigue siendo el componente que cada pantalla renderiza antes de su `<main>`. Ahora dibuja:

- una barra lateral `aside` fija desde `lg` (logo + `nav` "Secciones del panel" con íconos decorativos) y
- una cabecera `header` con el botón "Menú" (solo móvil, `aria-expanded`, `aria-controls`), email, rol y "Cerrar sesión".

El contenido se corre a la derecha con una regla global `body:has([data-layout-panel])` que aplica `padding-left: 16rem` desde 1024 px. Así no hace falta mover `BarraDelPanel` a un layout de rutas ni cambiar las 8 pantallas que lo usan, y el `vi.mock` de `ListaEsperaPage.test` sigue valiendo. En móvil el menú se oculta con `hidden lg:flex` (CSS), no se desmonta: los tests en jsdom siguen viendo los enlaces.

### D4. Tablero `/panel` con KPIs desde la agenda

`PanelPage` usa `useTurnosDeAgenda(rangoDeVista('dia', hoy), {})`, el mismo hook y la misma clave de caché que la agenda; el backend ya filtra por rol (C-11 D2) y excluye cancelados sin filtro de estado. KPIs: total, `pendiente`, `confirmado`, `asistio`. Se agregan accesos rápidos a Agenda y Nuevo turno (este último solo para administrador y recepción). No se agrega un acceso a Usuarios para no duplicar el enlace del menú (test existente).

### D5. Reserva: progreso de 3 pasos sobre 4 sub-pasos

`ReservaPage` mantiene sus pasos internos (`prestacion`, `profesional`, `horario`, `datos`, `confirmacion`) y agrega `ProgresoDeReserva`, un `ol` con `aria-label="Progreso de la reserva"` que mapea `prestacion → 1`, `profesional|horario → 2`, `datos → 3` y `confirmacion → completo`. Unir físicamente profesional y horario en una pantalla rompería el foco por paso y 249 líneas de tests de C-16 sin beneficio para el paciente.

### D6. Portada y WhatsApp configurables por entorno

No hay endpoint público de horarios del consultorio ni de número de WhatsApp. Se agregan dos variables públicas opcionales de Vite:

- `VITE_HORARIO_ATENCION` (por defecto "Lunes a viernes, de 9 a 13 y de 14 a 18 h", el horario del seed de demo),
- `VITE_WHATSAPP_CONSULTORIO` (número en formato internacional sin `+`; vacío = sin botón flotante).

El contacto textual sigue saliendo del parámetro `contacto-consultorio` (`GET /api/publico/contacto`). Un endpoint público de horarios queda para C-26 si se necesita.

### D7. Agenda: color por estado centralizado

`features/agenda/coloresDeEstado.ts` concentra badge y borde por estado (pendiente ámbar, confirmado azul, asistió verde, ausente rojo, ausente con aviso naranja, cancelado pizarra). `EtiquetaDeEstado` y `TarjetaDeTurno` lo usan. El texto del estado sigue presente (spec "Estado y sobreturno visibles sin depender del color").

## Risks / Trade-offs

- `:has()` no existe en navegadores muy viejos → el contenido queda bajo la barra lateral solo en escritorio y sin `:has()`; todos los navegadores soportados por Vite 8 lo tienen.
- Tests de teclado de la portada recorren con Tab hasta "Manual de uso" (máx. 10) → el header público no agrega enlaces antes de ese acceso.
- Más pedidos a la API en `/panel` → la consulta comparte caché con la agenda; si falla, solo las tarjetas muestran "—".

## UI Mockups

- Design system revision: — (sin design system formal)
- Decision: no (project policy) — 2026-12-01, `design-system/README.md` `Mode: off`
- Approval: — (sin gate de mockups)
- Preview: rendered (2026-12-01, `evidencia/*-390x844.png` y `evidencia/*-1440x900.png`)
- Visual verify: passed (2026-12-01, revisión de las capturas; sin errores de consola)
