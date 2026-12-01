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
- Capturas a 390×844 y 1440×900 (`portada-*`, `reserva-paso1-*`, `ingresar-*`, `panel-*`, `agenda-*`), tomadas con Playwright contra `npm run dev`. La portada y la reserva usan la API local (los nombres de prestación que se ven son restos de tests en la base local, no el seed); el panel y la agenda usan una sesión y turnos ficticios simulados en el navegador, porque las credenciales del administrador viven en `.env`. Sin errores en la consola.
- Hallazgo: con un `frontend/.env` que define `VITE_API_BASE_URL`, 6 tests de `reservaApi` y `accionesTurnoApi` fallaban también en `main`. `src/test/setup.ts` ahora fija las variables públicas por test.
