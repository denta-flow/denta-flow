# Tasks — C-26 `v2-config-ui-y-asistente`

## 1. Backend: reglas públicas de la reserva

- [x] 1.1 Test que falla (`@WebMvcTest`): `GET /api/publico/reglas-reserva` sin sesión devuelve 200 con `anticipacionMinimaHoras` y `diasMaximosConsulta` y `Cache-Control: no-store`
- [x] 1.2 `ReglasReservaPublicoController` y `ReglasReservaRespuesta`, y ruta pública en la seguridad si hace falta

## 2. Backend: seed `dev` realista

- [x] 2.1 Tests que fallan: días hábiles del escenario (fin de semana → lunes) y `@SpringBootTest` en H2 con `app.seed.demo=true` (limpieza de residuos, escenario completo, idempotencia)
- [x] 2.2 `LimpiezaDeResiduosDePrueba` (JDBC, orden de dependencias, solo patrones de prueba)
- [x] 2.3 `SeedRecursosDemo`: prestaciones, profesionales, sillones y horarios con upsert y desactivación de las prestaciones de demo viejas
- [x] 2.4 `SeedEscenarioDemo`: 8 pacientes, turnos por `ServicioDeTurnos` con reloj del escenario (`asistio`, `confirmado`, `pendiente`) y 2 entradas de la lista de espera

## 3. Frontend: configuración clínica

- [x] 3.1 Tests que fallan: menú y rutas solo para el administrador; horario agrupado y ordenado; validación de franjas; 409 visible; edición
- [x] 3.2 `features/configuracion/api.ts`, `HorariosPage` con franjas y diálogo de alta y edición
- [x] 3.3 Tests que fallan: bloqueo con y sin turnos afectados, validación de ámbito y franja, instantes con `-03:00`
- [x] 3.4 Formulario de bloqueos y `AlertaTurnosAfectados`
- [x] 3.5 Tests que fallan: parámetros con explicación, provisorio, rango, guardado y horizonte de solo lectura
- [x] 3.6 `ConfiguracionPage`, entradas del menú y rutas protegidas

## 4. Frontend: guía interactiva

- [x] 4.1 Tests que fallan: selector de 4 roles, progreso "Paso N de M", anterior y siguiente, puntos de atención, cambio de rol, URL, accesibilidad y datos ficticios
- [x] 4.2 `guias.ts` (contenido por rol con capturas y puntos), `SimuladorDeRol` y nueva `ManualPage`; borrar los `Manual*.tsx` de texto

## 5. Frontend: asistente virtual

- [x] 5.1 Tests que fallan: modo por ruta, chips con datos reales (prestaciones, anticipación, horario y contacto), intención por texto libre sin pedidos HTTP, Escape devuelve el foco, oculto en `/turno/*` e `/ingresar`, encima de WhatsApp
- [x] 5.2 `intenciones.ts` (motor por reglas), `AsistenteDentaFlow`, ruta raíz con `<Outlet/>` y pila de flotantes en `BotonVolverArriba`
- [x] 5.3 Tests que fallan: asistente operativo con resumen del día y accesos por rol
- [x] 5.4 Modo operativo del asistente

## 5b. Ajustes previos al PR

- [x] 5b.1 Guía: aviso visible sobre la captura, marcadores con halo pulsante, mensaje flotante por punto con "Siguiente punto →"/"Cerrar" dentro de la tarjeta y sincronizado con la lista
- [x] 5b.2 Guía: "✓ Finalizar recorrido" en el último paso y cierre con "Ir a probar esta sección", "Repetir recorrido" y "Elegir otro rol"
- [x] 5b.3 Seed: reconocer todas las firmas de las pruebas MySQL y dejar activo solo el catálogo de demostración
- [x] 5b.4 Configuración clínica sin claves ni detalles técnicos; ventana de reserva online en días corridos con el valor real
- [x] 5b.5 Resumen semanal lunes a sábado en `/panel/horarios`, accesos rápidos en `/panel`, saludo del asistente en el panel y espacio para los botones flotantes

## 5c. Aura, asistente virtual conversacional

- [x] 5c.1 Identidad de Aura: avatar propio, encabezado medianoche, "En línea" y saludo según portal o panel
- [x] 5c.2 Motor conversacional (`motorConversacional.ts`): normalización, intenciones, memoria del tema y la prestación, sugerencias dinámicas y fallback empático, con tests unitarios
- [x] 5c.3 Texto libre ("Escribí tu consulta...", "Enviar" y Enter), "Limpiar chat" y respuestas con datos reales (prestaciones, profesionales, horario, anticipación, contacto)
- [x] 5c.4 Reserva guiada con botones de prestaciones reales y acceso a `/reservar?prestacion=<id>`, que abre la reserva con la prestación elegida
- [x] 5c.5 Modo operativo del panel: turnos de hoy, sobreturno, bloqueos, franjas, lista de espera y asistencia según el rol; tests de componente en portal y panel, en claro y oscuro

## 5d. Retrato de Aura, contraste y limpieza final

- [x] 5d.1 Retrato ilustrado propio de Aura (`AuraAvatar.tsx`) en el botón flotante con "¿Dudas? Hablá con Aura", en la cabecera (44 px, anillo y punto en línea) y en cada respuesta (28 px)
- [x] 5d.2 Opciones y sugerencias con alto contraste en modo claro y oscuro, verificadas con WCAG AA en `estilosAura.test.ts`
- [x] 5d.3 Limpieza de `dev`: profesional "Maria Lopez" sin firma y pacientes de las pruebas de concurrencia; verificación en MySQL real después de `it-mysql`, sin procesos en el puerto 8080 al terminar

## 6. Verificación y cierre

- [x] 6.1 `./mvnw verify` (H2) y `./mvnw verify -Pit-mysql` (MySQL 8) en verde
- [x] 6.2 `npm run lint`, `npm test` y `npm run build` en verde
- [x] 6.3 Revisión visual de `/panel/horarios`, `/panel/configuracion`, `/manual` y el asistente a 390×844 y 1440×900, en modo claro y oscuro (detalle de las combinaciones revisadas en `evidencia/verificacion-final.txt`)
- [x] 6.4 `openspec validate --all --strict`, C-26 `[x]` en `CHANGES.md` y archivo del change
