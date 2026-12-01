# Accesibilidad WCAG 2.1 AA y mobile-first — C-24 `manual-publico`

Fecha: 2026-11-30. Rama `feat/C-24-manual-publico`.

## Cómo se verificó

`frontend/scripts/verificar-manual.mjs` abre `/manual` en Chrome (Playwright) sin sesión, a **390×844** y a
**1440×900**, y registra todo en [`accesibilidad.json`](accesibilidad.json):

```bash
# con la SPA levantada (npm run dev)
AXE_PATH=<ruta a axe-core/axe.min.js> MANUAL_BASE_URL=http://localhost:5173 \
  node scripts/verificar-manual.mjs ../openspec/changes/c-24-manual-publico/evidencia
```

axe-core 4.10.2 se cargó desde una carpeta temporal (no es dependencia del repo), con las reglas `wcag2a`,
`wcag2aa`, `wcag21a` y `wcag21aa`.

## Resultados

| Verificación | 390×844 | 1440×900 |
|---|---|---|
| axe-core WCAG 2.0/2.1 A+AA (incluye `color-contrast`, `image-alt`, `link-name`, `bypass`, `list`, `html-has-lang`) | 0 violaciones, 0 incompletas, 19 reglas aprobadas | 0 violaciones, 0 incompletas, 19 reglas aprobadas |
| Scroll horizontal (`scrollWidth` ≤ ancho de ventana) | No (390/390) | No (1440/1440) |
| Imágenes cargadas y con `alt` descriptivo | 14/14 | 14/14 |
| Paradas de Tab con foco visible (anillo `focus-visible:ring-2`) | 9/9 | 9/9 |
| Enter en cada ancla del índice lleva a su sección | 4/4 (`#paciente`, `#recepcion`, `#profesional`, `#administrador`) | 4/4 |
| Shift+Tab retrocede al elemento anterior | Sí | Sí |

Portada (`/`, 390×844) con el nuevo enlace "Manual de uso": 0 violaciones de axe y sin scroll horizontal.

### Tarea 5.1 — Texto alternativo

Las 14 capturas tienen un `alt` que describe la pantalla y lo que muestra (no solo su nombre), declarado en
`frontend/src/features/manual/capturas.ts`. Además tienen `width`/`height` (sin saltos de diseño), `loading="lazy"`
y el texto de cada función se entiende sin la imagen (design D4). Lo cubren `ManualPage.test.tsx` ("todas las
capturas tienen un texto alternativo descriptivo…") y `capturas.test.ts` (cada archivo existe como WebP con las
dimensiones declaradas).

### Tarea 5.2 — Teclado y foco visible

Orden de Tab: "Volver al inicio" → "Paciente" → "Recepción" → "Profesional" → "Administrador" → los cuatro
"Volver al índice" (uno por sección). Todos los enlaces del manual usan `CLASES_ENLACE` con
`focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2`. Evidencia:
[`manual-foco-visible-390x844.png`](manual-foco-visible-390x844.png) y
[`manual-foco-visible-1440x900.png`](manual-foco-visible-1440x900.png). Lo cubren también
`ManualPage.test.tsx` (Tab y Shift+Tab, foco visible en todos los enlaces) e `InicioPage.test.tsx` (Tab + Enter
desde la portada abre el manual).

### Tarea 5.3 — Mobile-first (390 px)

Sin scroll horizontal a 390 px. Las capturas de celular se muestran a 320 px y las de escritorio se adaptan al
ancho (`max-w-full h-auto`); el índice pasa de una a dos columnas desde `sm`. Evidencia:
[`manual-390x844.png`](manual-390x844.png), [`manual-390x844-completo.png`](manual-390x844-completo.png),
[`manual-1440x900.png`](manual-1440x900.png), [`manual-1440x900-completo.png`](manual-1440x900-completo.png) y
[`portada-390x844.png`](portada-390x844.png).

### Estructura semántica

Un solo `<h1>`, un `<h2>` por actor (cada sección es un `<section>` con nombre, rol `region`) y un `<h3>` por función
(cada una un `<article>` con nombre). `ManualPage.test.tsx` comprueba que la jerarquía no saltea niveles. Los pasos son
listas ordenadas (`<ol>`) y los avisos tienen el rótulo "Importante:" en texto, no solo color.
