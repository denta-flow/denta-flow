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

## Revisión 2 (2026-12-01)

### D8. Isotipo oficial vectorizado a mano

El molar de `logo-dentaflow.png` se calcó como 7 cintas (`path` con trazo de 46 unidades, extremos redondeados) en el sistema de coordenadas del PNG (`viewBox="465 465 1000 1000"`), con un `linearGradient` de `#0D9488` a `#2DD4BF` y `#34D399` y un contenedor `#0B132B` con radio 230. Las cintas y los colores viven en `components/marca/isotipo.ts` y los usan `LogoDentaFlow.tsx` y un test que verifica que `public/favicon.svg` tiene exactamente las mismas. Cada instancia genera su id de degradé con `useId`, así dos isotipos en pantalla no chocan. El PNG queda solo como referencia: pesa 4,6 MB y lleva la marca de agua del generador, así que no se publica.

### D9. Modo oscuro por tokens y reasignación de escalas

Tailwind v4 con `@custom-variant dark (&:where(.dark, .dark *))`. En lugar de agregar `dark:` en cada una de las ~40 pantallas, el modo oscuro redefine en `.dark` las variables CSS que ya usan las utilidades:

- tokens semánticos nuevos (`tarjeta`, `tarjeta-suave`, `texto-suave`, `acento`, `acento-fuerte`, `foco`) que reemplazan `bg-white`, `text-marca-700/800`, `ring-marca-700` y `border-marca-700`;
- la escala `slate` invertida hacia el azul pizarra, `marca-50…200` como tintes oscuros y los tonos 50 (fondos) y 800/900 (textos) de los colores de estado.

Los tonos 600 y 700 de rojo, verde, ámbar y esmeralda no se tocan porque son fondos de botones con texto blanco. El botón de WhatsApp usa `bg-whatsapp` (fijo). La barra lateral usa colores fijos (`medianoche`, `turquesa`, `hielo`, `niebla`) y es oscura en los dos modos. Un test impide volver a usar `bg-white` fijo.

### D10. Tema sin parpadeo

`index.html` aplica `.dark` antes de cargar React con la misma regla que `resolverTemaInicial` (`src/lib/tema.ts`): el valor guardado y, si no hay, la preferencia del sistema. `ThemeToggle` lee el tema con `useSyncExternalStore`, así todos los selectores de la pantalla quedan sincronizados.

### UI Mockups (revisión 2)

- Decision: no (project policy), sin cambios.
- Preview: rendered (2026-12-01): `evidencia/<pantalla>-<claro|oscuro>-<ancho>x<alto>.png` para portada, reserva, ingresar, manual, panel, agenda, recursos, lista de espera, ausentismo y usuarios a 1440×900, y portada, reserva, panel y agenda a 390×844.
- Visual verify: passed (2026-12-01): capturas revisadas en los dos modos, sin errores de página.

## Revisión 3 (2026-12-01)

### D11. App shell y encabezados sticky

`PanelLayout` (nuevo) envuelve `BarraDelPanel` y el `<main>` de cada pantalla.

- **Escritorio:** `lg:flex lg:h-screen lg:flex-col lg:overflow-hidden`, con la cabecera como ítem fijo y `data-contenedor-scroll` como único contenedor que se desplaza.
- **Celular:** la barra (logo, "Menú" y cabecera) es `sticky top-0`. Su alto se publica en `--alto-barra-panel` con un `ResizeObserver` para que los encabezados sticky (`CLASES_ENCABEZADO_FIJO`) se apoyen debajo. En escritorio usan `top-0` del contenedor.
- **Agenda:** el bloque sticky con fechas y filtros es solo desde `lg`, porque en el celular ocuparía media pantalla.
- **Tests:** `PanelLayout` vive en su propio módulo, así el `vi.mock` de `BarraDelPanel` en los tests de lista de espera sigue funcionando.
- **"Volver arriba":** escucha `scroll` en fase de captura en `document`, así detecta tanto la ventana como el contenedor del panel. Respeta `prefers-reduced-motion` y deja el foco en el `h1`.

### D12. Tarjeta y botón de marca

`.tarjeta-marca` (en `@layer components`) dibuja la línea de 3 px con un `::before`. Desde la revisión 4 la tarjeta usa `overflow: hidden` (ver D15). `.tarjeta-marca-elevable` agrega la elevación. No se usa en `<dialog>`, porque su `position: relative` pisaría el `position: fixed` del diálogo modal.

`.boton-marca` aplica el degradé `#0F766E` → `#0E8278`. Ese segundo color es el más claro con el que el texto blanco todavía pasa AA (4.68:1). El turquesa `#14B8A6` queda en la sombra y en el hover.

### D13. Filtro rápido local

`filtrarTurnos` (función pura) normaliza tildes y mayúsculas y exige que cada palabra aparezca en paciente, prestación, profesional o sillón. El estado del filtro vive en la pantalla: no cambia la URL ni la consulta (la vista, la fecha y los filtros de servidor siguen en la URL, C-11 D5). Los botones de estado usan rótulos en plural ("Confirmados") para no chocar con el texto de los badges ("Confirmado").

### D14. Buscador de pacientes con la búsqueda por DNI existente

`BuscadorDePacientesDialogo` reutiliza `useBuscarPacientePorDni` (POST con el DNI en el cuerpo). Junta los encontrados mientras el diálogo está abierto, los filtra por nombre o DNI y, al elegir uno, completa el formulario como "Buscar paciente". Si el DNI no existe, ofrece "Cargar como paciente nuevo". Nada se persiste.

Un listado o una búsqueda por nombre en el servidor necesitaría un endpoint nuevo con datos personales; queda como propuesta para otro change.

### UI Mockups (revisión 3)

- Decision: no (project policy), sin cambios.
- Preview: rendered (2026-12-01). Se rehicieron las capturas de los dos modos y se sumaron `agenda-desplazada-*`, `agenda-filtro-rapido-*`, `buscador-pacientes-*` y `reserva-desplazada-*`.
- Visual verify: passed (2026-12-01), sin errores de página.

## Revisión 4 (2026-12-02)

### D15. Línea de marca recortada por la tarjeta

Con el `::before` heredando el radio, una línea de 3 px de alto no puede dibujar una curva de 16 px: se veía como una recta cortada por fuera de las esquinas. Ahora `.tarjeta-marca` tiene `overflow: hidden` e `isolation: isolate`, y la línea va pegada al borde interno (`inset: 0 0 auto`), así la recorta la propia curva de la tarjeta. Los anillos de foco internos quedan dentro del padding. El isotipo que sobresalía de la tarjeta del paso a paso de la portada pasó adentro (arriba a la derecha).

### D16. Nombre de marca y acciones pill

`NombreDentaFlow` usa `font-marca` (Plus Jakarta Sans 700/800 desde Google Fonts en `index.html`, con respaldo del sistema). Para no partir el nombre accesible, el texto "DentaFlow" va en un `sr-only` y la versión bicolor ("Denta" + "Flow" con `.marca-flow`) es `aria-hidden`. `sobreOscuro` fuerza el blanco hielo y el degradé luminoso en el sidebar y la columna de `/ingresar`. En modo claro "Flow" usa `#0D9488` → `#0284C7` (el degradé `#2DD4BF` → `#38BDF8` casi no se lee sobre blanco).

`CLASES_ACCION_PILL` + `IconoDeAccion` reemplazan a los enlaces subrayados de acción. Los enlaces dentro de párrafos (manual, aviso de privacidad) siguen subrayados: ahí el subrayado es lo que los distingue del texto sin depender del color (WCAG 1.4.1).

### D17. Días y horarios de la reserva

`proximosDias` suma `diaSemana` ("mié") y `diaYMes` ("02/12"); `BotonDeDia` los muestra en dos renglones con `whitespace-nowrap` y lo comparten `/reservar` y la reprogramación. El nombre accesible del botón pasa a ser "mié 02/12".

### D18. Badges de la lista de espera y `color-scheme`

Los estados reales de la API son `activa`, `ofrecida`, `atendida` y `vencida` (no hay "cancelada": la baja no deja una entrada visible); sus rótulos no cambian. `EtiquetaDeListaEspera` les da ámbar, cian, esmeralda y rosa coral con variantes `dark:` explícitas, porque `index.css` reasigna algunos tonos (p. ej. `rose-300`) en modo oscuro.

`:root { color-scheme: light }` estaba declarado después de `.dark` con la misma especificidad y lo pisaba: los íconos nativos de fecha y hora quedaban negros sobre fondo oscuro. Ahora es `:root:not(.dark)`.

### D19. Confirmación de la carga y próximos turnos

`TarjetaDeTurnoCargado` arma el resumen con los datos del formulario y los nombres ya cargados en los selectores (sin pedidos nuevos) y el estado y la hora de fin de la respuesta. El `role="status"` con "Turno cargado" sigue (ahora visualmente oculto) y el foco pasa al título de la tarjeta.

`ProximosTurnos` pide dos rangos de 7 días (el máximo de `GET /api/agenda/turnos`) desde el día siguiente al mostrado, con la misma clave de caché que la agenda, así la invalidación al cargar un turno también los refresca. Solo en la vista diaria: la semanal ya muestra la semana. En los tests, `consultasDeAgenda` separa estas consultas (rangos de 7 días que no empiezan un lunes) con `consultasDeProximos`.

### UI Mockups (revisión 4)

- Decision: no (project policy), sin cambios.
- Preview: rendered (2026-12-02): portada a 1440×900 en claro, reserva (paso día y horario) a 390×844 en oscuro y `/ingresar` a 1440×900 en claro, revisadas en el navegador. No se guardaron capturas nuevas en `evidencia/`.
- Visual verify: manual (2026-12-02) para el panel (agenda con próximos turnos, tarjeta de confirmación y lista de espera): sin sesión en el navegador de verificación; quedan cubiertos por los tests de componentes.

## Revisión 5 (2026-12-02)

### D20. Capas del modo claro y campos editables

Con el modo claro anterior todo se veía plano: el fondo `#F1F5F9` y los bordes `#E2E8F0` casi no se distinguían de las tarjetas blancas. Ahora:

- **Fondo, bordes y sombra:** el fondo es `#E8EEF5`, los bordes `#CBD5E1` y la sombra `shadow-sm` (token `--shadow-sm`) es `0 4px 14px -2px rgba(15, 23, 42, 0.08)`.
- **Línea de las tarjetas:** usa el degradé clínico `#0F766E` → `#0D9488` → `#0284C7`.
- **Modo oscuro:** los bordes suben a `#2A3B5C`.
- **Botones secundarios y selector de tema:** borde `borde` y hover con el token nuevo `tarjeta-hover` (`#E2E8F0` / `#1E2E52`).

Los campos (inputs de texto, fecha y hora, selects y textareas) toman fondo, borde, placeholder y foco de los tokens `campo`, `borde-campo`, `placeholder` y `anillo-campo`:

- **Dónde está la regla:** en `@layer utilities`, con un selector de elemento `:is(input:not(...), select, textarea)` de especificidad (0,1,1).
- **A qué le gana:** a los `bg-tarjeta` y `border-slate-*` sueltos de cada pantalla, sin editar campo por campo.
- **Contra qué pierde:** contra los estados más específicos, como `aria-[invalid=true]:border-red-700` (0,2,0). Casillas y radios no cambian.

El borde pedido, `#94A3B8`, da 2.4:1 sobre `#F8FAFC` y no llega al 3:1 de WCAG 1.4.11. Por eso se usa `#8291A7`, el tono más cercano que sí llega. Un test de `paleta.test.ts` mide estos contrastes en los dos modos.

### D21. Volver al portal

- **`/ingresar`:** el logo ya enlazaba a `/` y ahora se suma la pill "Volver al inicio" junto al selector de tema.
- **`/manual`:** "Volver al inicio" y "Volver al panel" usan la misma pill.
- **Isotipo:** `frontend/public/logo-dentaflow.png`, el original del que se vectorizó el isotipo, queda versionado como recurso de marca.

### UI Mockups (revisión 5)

- Decision: no (project policy), sin cambios.
- Preview: rendered (2026-12-02): `/ingresar` en claro (con el campo enfocado), `/reservar` en el paso "Tus datos" en claro y `/manual` en oscuro, revisados en el navegador. No se guardaron capturas en `evidencia/`.
- Visual verify: manual (2026-12-02) para el panel: no hubo sesión en el navegador de verificación; queda cubierto por los tests.

## Revisión 6 (2026-12-02)

### D22. Cabecera pública compartida y navegación del portal

`CabeceraPublica` (logo enlazado a `/`, pill "Volver al inicio" y selector de tema) se usa en `/reservar` (con el progreso debajo y `data-no-imprimir`), `/manual` (con sesión suma "Volver al panel"), `/turno/:token/*` (en `PantallaDelTurno`) y `/lista-espera/aceptar`. Como el logo pasó a ser el primer enlace, el test de orden de foco del manual lo incluye primero.

En la portada, la navegación "Accesos rápidos" usa anclas a las secciones (`#prestaciones`, `#horarios`, con `scroll-mt` por la cabecera fija) y enlaces de ruta para "Manual" e "Ingresar" / "Panel". En el celular pasa a una segunda fila con desplazamiento horizontal.

La confirmación de la reserva suma "Volver al inicio" y "Reservar otro turno" (vuelve al primer paso con el formulario limpio). Confirmar, cancelar y reprogramar terminan con `AccionesFinales`, que siempre incluye "Volver al inicio".

### D23. Resumen del paso 1 y horarios por bloque

`ResumenElegido` muestra "prestación · N min" en los sub-pasos profesional y horario, y el resumen del paso 3 usa la misma pill. `agruparPorBloque` (función pura) separa Mañana `< 13:00`, Tarde `< 20:00` y Noche, y `GrillaDeHorarios` dibuja un subgrupo con título por bloque dentro del grupo "Horarios". Así los tests y lectores de pantalla siguen encontrando cada horario por su hora. Reprogramar usa la misma grilla.

### D24. `EstadoBadge` y banners

`components/badge/EstadoBadge` + `tonos.ts` unifican los badges: usuarios (estado y rol), recursos (`Estado`), cabecera del panel (rol), agenda (estado, sobreturno, alerta de sin confirmar), lista de espera y el porcentaje de ausentismo (tono según el nivel). Cada tono usa variantes `dark:` explícitas. Los estados del turno siguen tomando sus colores de `CLASES_DE_ESTADO` (los comparte la tarjeta de la agenda).

`AvisoDeExito` mantiene la región `role="status"` siempre montada y dibuja el banner solo con mensaje. `MensajeDeErrorBanner` lleva `role="alert"`. `CLASES_ACCION_DESACTIVAR` y `CLASES_ACCION_REACTIVAR` parten de una base sin hover, para que no compitan dos `hover:bg-*`.

### UI Mockups (revisión 6)

- Decision: no (project policy), sin cambios.
- Preview: rendered (2026-12-02): portada a 1440×900 y paso 2 de `/reservar` a 390×844, en claro, revisados en el navegador.
- Visual verify: manual (2026-12-02) para usuarios, recursos y agenda: no hubo sesión en el navegador de verificación; quedan cubiertos por los tests.

