# Tasks — C-25 `v2-identidad-ui-profesional`

## 1. Roadmap

- [x] 1.1 Agregar la FASE 6 — Evolución v2 (C-25 a C-28) a la tabla, al árbol, a las oleadas, al reparto, a las fichas y al resumen de `CHANGES.md`

## 2. Identidad y tokens

- [x] 2.1 Test que falla: `Logo` muestra "DentaFlow" con el isotipo decorativo (`aria-hidden`)
- [x] 2.2 `Isotipo` y `Logo` en `src/components/marca/` y `public/favicon.svg` con el mismo dibujo
- [x] 2.3 Tokens `marca-*` y semánticos en `src/index.css` (`@theme`) y regla del layout del panel
- [x] 2.4 Reemplazar todas las clases `sky-*` por `marca-*`; test que verifica que no quedan `sky-` en `src/`

## 3. Portal público

- [x] 3.1 Tests que fallan: portada con tarjetas de prestaciones de la API, horario, sin botón de WhatsApp si no está configurado y con el botón si lo está
- [x] 3.2 Rediseñar `InicioPage` (header, hero, prestaciones, horarios y contacto, WhatsApp flotante) manteniendo los nombres accesibles
- [x] 3.3 Tests que fallan: barra "Progreso de la reserva" con el paso actual en cada sub-paso y comprobante con "Guardar en WhatsApp" sin datos personales
- [x] 3.4 `ProgresoDeReserva`, layout de `/reservar` y comprobante con WhatsApp e impresión

## 4. Panel interno

- [x] 4.1 Tests que fallan: botón "Menú" con `aria-expanded` y KPIs del día en `/panel`
- [x] 4.2 `BarraDelPanel` como sidebar + cabecera; `PanelPage` como tablero con KPIs y accesos rápidos
- [x] 4.3 `/ingresar` con el logo y panel de marca
- [x] 4.4 Colores por estado centralizados; `TarjetaDeTurno` con borde por estado y nueva jerarquía; test de badges diferenciados

## 5. Verificación y cierre

- [x] 5.1 `npm run lint`, `npm test` y `npm run build` en `frontend/` en verde
- [x] 5.2 Revisión visual manual de `/`, `/reservar`, `/ingresar`, `/panel` y `/panel/agenda` a 390×844 y 1440×900
- [x] 5.3 Documentar las variables `VITE_WHATSAPP_CONSULTORIO` y `VITE_HORARIO_ATENCION` y actualizar `design-system/README.md`
- [x] 5.4 Marcar C-25 `[x]` en `CHANGES.md` y archivar el change

## Evidencia

- `evidencia/tdd-red.txt`: los tests nuevos fallando antes de implementar.
- `evidencia/verificacion-final.txt`: lint, 431/431 tests (59 archivos) y build en verde.
- Capturas (reemplazadas en la revisión 2, ver sección 6), tomadas con Playwright contra `npm run dev` con una sesión y datos ficticios simulados en el navegador, porque las credenciales del administrador viven en `.env`.
- Hallazgo: con un `frontend/.env` que define `VITE_API_BASE_URL`, 6 tests de `reservaApi` y `accionesTurnoApi` fallaban también en `main`. `src/test/setup.ts` ahora fija las variables públicas por test.

## 6. Revisión 2 (2026-12-01): isotipo oficial, modo oscuro y acabado tipo dashboard

- [x] 6.1 Vectorizar el molar de `logo-dentaflow.png` en `LogoDentaFlow.tsx` (constantes en `isotipo.ts`) y `favicon.svg`; test de colores, cintas e ids de degradé únicos
- [x] 6.2 Tokens de modo claro y oscuro en `index.css` (`@custom-variant dark`), escalas reasignadas en `.dark` y reemplazo de `bg-white` y de los `marca-*` de texto, foco y borde por tokens
- [x] 6.3 `lib/tema.ts`, `ThemeToggle` y script sin parpadeo en `index.html`; tests de alternancia de `.dark`, persistencia en `localStorage`, sincronía y regla inicial
- [x] 6.4 Selector en el panel, `/ingresar`, `/`, `/reservar` y `/manual` (el test de Tab del manual incluye el selector)
- [x] 6.5 Sidebar azul medianoche con indicador turquesa, KPIs con contenedor de ícono, tablas, diálogos, botones y controles compartidos refinados
- [x] 6.6 `/ingresar` en pantalla dividida; portada con hero con degradado y tarjetas interactivas; barra de progreso estilizada
- [x] 6.7 Spec `identidad-visual` actualizada (isotipo, paleta de dos modos, selector de tema)
- [x] 6.8 Lint, 444/444 tests, build, `openspec validate --all --strict` y capturas en los dos modos

- Evidencia de la revisión 2: `evidencia/verificacion-final.txt` (actualizado) y las capturas `*-claro-*` y `*-oscuro-*`. Las capturas de la versión 1 se reemplazaron. Todas usan API simulada con datos ficticios (Ley 25.326).

## 7. Revisión 3 (2026-12-01): ergonomía y acabado inspirados en facturAR

- [x] 7.1 `PanelLayout` con app shell en escritorio y barra fija en el celular; las 7 pantallas del panel lo usan
- [x] 7.2 Encabezados de acción sticky (`CLASES_ENCABEZADO_FIJO`) en panel, agenda, nuevo turno, recursos, usuarios, lista de espera y ausentismo
- [x] 7.3 Cabeceras públicas fijas con `backdrop-blur-md` y progreso de la reserva dentro de la cabecera
- [x] 7.4 `BotonVolverArriba` (umbral de 300 px, ventana o contenedor del panel, foco en el título) con tests
- [x] 7.5 `.tarjeta-marca`, `.tarjeta-marca-elevable` y `.boton-marca` (degradé con contraste AA) aplicados a KPIs, prestaciones, paso a paso, ingreso, reserva, ausentismo y botones primarios
- [x] 7.6 Filtro rápido de la agenda (`filtroRapido.ts` y `FiltroRapidoDeTurnos`) con tests de lógica y de pantalla
- [x] 7.7 `BuscadorDePacientesDialogo` con efecto cristal en "Nuevo turno" (búsqueda por DNI de C-12) con tests
- [x] 7.8 Spec `identidad-visual` actualizada; lint, 458/458 tests, build, `openspec validate --all --strict` y capturas
