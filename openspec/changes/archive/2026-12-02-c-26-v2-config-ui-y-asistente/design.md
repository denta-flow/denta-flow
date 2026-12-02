# Design — C-26 `v2-config-ui-y-asistente`

## Contexto

- APIs existentes que se usan sin cambios: horarios (`HorariosController`, C-06), bloqueos (`BloqueosController`, C-06), parámetros (`ParametrosController`, C-07), catálogo y contacto públicos (C-16) y agenda (`GET /api/agenda/turnos`, C-11).
- La edición ya está restringida a `@SoloAdministrador` en el backend. La UI solo la ofrece a ese rol.
- La política de diseño es `Mode: off` (`design-system/README.md`): no hay gate de mockups. Se respeta la identidad de C-25 (tokens `marca-*`, superficies `tarjeta`, pills, modo claro y oscuro).

## UI Mockups

- Design system revision: — (política del proyecto `off`)
- Decision: no (project policy), 2026-12-02

## Decisiones

### D1. Motor del asistente: reglas, sin modelo de lenguaje

El asistente reconoce una **intención** de un catálogo cerrado, ya sea con un chip o por palabras clave del texto libre (normalizado sin tildes ni mayúsculas), y arma la respuesta con plantillas y datos de la API.

- Alternativa descartada: un LLM. Tiene costo por uso, necesita una clave en el entorno, envía el texto del paciente a un tercero (Ley 25.326) y no anda sin conexión.
- Lo que escribe el usuario no se guarda (ni `localStorage` ni API) y no se manda a ningún endpoint. Solo vive en el estado del componente mientras el panel está abierto.
- Si no reconoce la pregunta, responde con las sugerencias disponibles y, si se repite, el contacto del consultorio (D7c).

### D2. Contexto según la ruta

`useLocation()` decide el modo:

- `/panel/*` → asistente operativo, solo con sesión.
- `/`, `/reservar` y `/manual` → asistente del paciente.
- En el resto de las rutas no se muestra: `/turno/:token/*`, `/lista-espera/aceptar` e `/ingresar` ya son pantallas de una sola acción.

Se monta una sola vez en una **ruta raíz sin path** que envuelve a todas (`<Outlet/>` + asistente). Así ninguna pantalla tiene que acordarse de incluirlo.

### D3. Endpoint público `GET /api/publico/reglas-reserva`

La anticipación mínima vive en un parámetro de C-07, que solo lee el administrador. El horizonte de consulta de huecos (`app.disponibilidad.dias-maximos`) está en la configuración del entorno. Se agrega un endpoint público que devuelve `{ anticipacionMinimaHoras, diasMaximosConsulta }` con `Cache-Control: no-store`, igual que el contacto público.

- Es aditivo: ningún endpoint existente cambia.
- No expone datos personales ni internos: son dos números que el paciente ya sufre al reservar.

### D4. Pila de botones flotantes abajo a la derecha

Hay tres botones posibles: WhatsApp (solo en `/` y si está configurado), el asistente y "Volver arriba".

- Orden de abajo hacia arriba: WhatsApp (`bottom-4`), asistente (`bottom-20` si hay WhatsApp, si no `bottom-4`) y "Volver arriba" (un escalón más arriba).
- El escalón de "Volver arriba" pasa a ser `bottom-20`, o `bottom-36` con WhatsApp, porque las cuatro pantallas que lo usan (`/`, `/reservar`, `/manual` y el panel) muestran el asistente.
- El panel del asistente se abre hacia arriba y ocupa `min(24rem, 100vw - 2rem)`, así que en un celular de 390 px no desborda.

### D5. Pantallas de configuración

- `/panel/horarios`:
  - Selector de profesional con los profesionales activos (`GET /api/profesionales`).
  - Grilla de lunes a domingo: cada día muestra sus franjas ordenadas por inicio, o "Sin atención".
  - Alta y edición de franjas en un diálogo (React Hook Form + Zod: `HH:mm`, inicio anterior al fin).
  - Bloqueos en una tarjeta aparte: ámbito (profesional, sillón o consultorio), recurso según el ámbito, desde y hasta (`datetime-local` interpretado en `America/Argentina/Buenos_Aires` y enviado con desplazamiento `-03:00`), motivo y detalle opcional (máximo 200).
  - La respuesta de un bloqueo muestra una tarjeta de alerta con los `turnosAfectados` (fecha y hora local, profesional y sillón; nunca datos del paciente porque la API no los manda). Si la lista está vacía, aparece un aviso de éxito.
  - Errores 409 y 400: se muestra el `detail` del backend.
- `/panel/configuracion`:
  - Una tarjeta por parámetro con su descripción del backend y una explicación más simple escrita en el front (por clave conocida).
  - Campo numérico con su unidad y rango (`minimo`–`maximo`) o área de texto con contador (`longitudMaxima`).
  - La pill "Provisorio" aparece hasta que el administrador guarda.
  - Tarjeta de solo lectura con el horizonte de días (`diasMaximosConsulta`), aclarando que se cambia en el entorno del servidor.
- Ambas rutas van dentro de `RutaProtegida roles={['administrador']}`. Recepción y profesional no las ven en el menú y la ruta los redirige como en `/panel/usuarios`.

### D6. Guía interactiva (simulador)

- El estado de la guía va en la URL: `/manual?rol=recepcion&paso=2`. Así se puede compartir el enlace, el botón atrás funciona y se puede volver a un paso.
- Sin `rol` se ve el selector de cuatro tarjetas (botones con `aria-pressed`).
- Contenido: los pasos de cada rol son datos tipados (`guias.ts`). Cada paso tiene título, explicación, acción a realizar, la captura de C-24 (`/manual/*.webp`) y los puntos de atención, con posición en porcentaje y texto.
- Vista previa: la captura dentro de un marco de navegador o celular, con los puntos numerados superpuestos. Cada punto es un botón que muestra su texto y tiene una lista equivalente debajo (no depende solo de la imagen).
- La barra de progreso es un `role="progressbar"` con `aria-valuenow` y el texto "Paso N de M". "Anterior" está deshabilitado en el primer paso.
- Ajuste previo al PR: un aviso visible ("💡 Tocá los números pulsantes…") sobre la captura, marcadores ámbar de alto contraste con halo `animate-ping` (solo con `motion-safe`) y un mensaje flotante (`role="dialog"`, "Punto N de M") junto al marcador. El mensaje trae "Siguiente punto →" o "Cerrar" en el último. Se ubica midiendo con `useLayoutEffect` y se limita al ancho de la vista previa: debajo del marcador si entra, si no arriba. Escape lo cierra y devuelve el foco al número, y la lista de texto marca el mismo punto (`aria-current`) y también lo abre.
- En el último paso "Siguiente" se reemplaza por el botón primario "✓ Finalizar recorrido", que muestra un cierre de éxito con "Ir a probar esta sección" (destino por rol en `guias.ts`), "Repetir recorrido" y "Elegir otro rol" (limpia la URL y lleva el foco a la primera tarjeta).
- Se borran los cuatro componentes `Manual*.tsx` de texto: su contenido pasa a `guias.ts`. Se conservan `capturas.ts` y las imágenes.

### D7. Seed `dev`: limpieza y escenario

`SeedRecursosDemo` pasa a ser un orquestador idempotente en tres etapas. Sigue condicionado a `app.seed.demo=true`, así que nunca corre en `test` ni en `it-mysql`.

1. **Limpieza** (JDBC, una transacción). Se borran solo filas que siguen patrones exclusivos de las pruebas:
   - prestaciones `Limpieza MySQL %` y `Prestacion-%`;
   - sillones `Sillon MySQL %` y `Sillon-%`;
   - profesionales `maria-my-%@example.com` y `prof-%@example.com`;
   - usuarios `mysql-le-%@example.com` y `agenda-%@example.com`, más los vinculados a un profesional de prueba aunque su email no siga el patrón (la primera corrida contra MySQL real los encontró).
   
   El borrado sigue el orden de dependencias: historial, notificaciones y lista de espera de esos turnos → turnos → horarios, bloqueos y relaciones → pacientes huérfanos de prueba (`%-my-%@example.com`, `pac-%@example.com`) → usuarios → recursos. Es seguro porque ningún dato real puede tener esos nombres; se borra en vez de desactivar para que no ensucien listas ni catálogos.
   - Los turnos de prueba (y su historial, notificaciones y lista de espera) los borra `PurgaDeTurnosDeResiduos`, en `infraestructura/persistencia/turnos/`: es el único lugar, fuera de `ServicioDeTurnos`, que la guarda `UnicaViaDeEscrituraDeTurnosTest` deja escribir la tabla `turno`. La purga no crea ni mueve turnos, así que no participa de la prevención de solapamientos.
   - Usuarios y recursos se retiran fila por fila: si uno sigue referenciado (por ejemplo, un usuario que firmó un parámetro), se **desactiva**, que es como el esquema da de baja usuarios y recursos (V003, V004).
   - Si la limpieza falla, la transacción se deshace, queda un aviso en el log y la aplicación arranca igual.
2. **Recursos** (upsert por nombre o email):
   - las 6 prestaciones con sus duraciones, que se crean si faltan y se reactivan si estaban inactivas;
   - las prestaciones de demo anteriores (`Limpieza (profilaxis)`, `Obturación (arreglo)`, `Extracción simple`, `Blanqueamiento`) se **desactivan** y no se borran, porque pueden tener turnos;
   - los tres profesionales de demo (mismos emails `example.com`) se renombran a Laura Méndez, Martín Pereyra y Sofía Quiroga y reciben sus prestaciones;
   - 2 sillones activos;
   - horarios de lunes a viernes de 09:00 a 13:00 y de 14:00 a 18:00 si el profesional no tiene ninguno.
3. **Escenario**: si no existe el paciente de demo con DNI `30000101`:
   - se registran 8 pacientes ficticios con la política de recepción;
   - se crean sus turnos con `ServicioDeTurnos.crear` (la única vía de escritura, con bloqueo pesimista y auditoría). La instancia del seed recibe un reloj fijado a las 00:00 del primer día del escenario (el día hábil anterior a hoy), así se pueden sembrar turnos que ya pasaron. Sigue pasando por la misma verificación de solapamiento, horario y bloqueos, dentro de un `TransactionTemplate` con `READ_COMMITTED`;
   - los turnos ya pasados se marcan `asistio` con `cambiarEstado`. Los futuros quedan `confirmado` o `pendiente`;
   - si hay un administrador activo, se registran 2 entradas en la lista de espera con `ServicioDeListaDeEspera`, a nombre de ese administrador.
   
   Si hoy es sábado o domingo, el "hoy" del escenario es el lunes siguiente.

Los turnos de un escenario que falle (por ejemplo, si la base ya tenía otros turnos en ese horario) se omiten con un `WARN` sin datos personales. El arranque no se cae.

### D7b. Ajustes previos al PR en el panel y la configuración

- `/panel/configuracion` usa solo lenguaje del consultorio. La tarjeta "Ventana de reserva online" muestra el valor real de `diasMaximosConsulta` (hoy 14) como "los próximos N días corridos", y dice que para cambiarlo hay que pedírselo al soporte del sistema. Un parámetro que la pantalla no conoce se titula con su descripción, nunca con su clave.
- `/panel/horarios` suma un resumen semanal compacto de lunes a sábado (`ResumenSemanal.tsx`): barras sobre una regla horaria, horas totales y días con atención, con `aria-label` en texto por día.
- `/panel` suma tarjetas de acceso rápido: "Horarios y bloqueos" y "Configuración clínica" solo para el administrador, y "Guía interactiva" para todos.
- El asistente saluda en el panel con el rol del usuario. `PanelLayout` y `/manual` dejan espacio al final (`pb-24`/`pb-28`), así los botones flotantes no tapan las últimas acciones.
- La limpieza reconoce además a la profesional "Maria Lopez" sin firma y a los pacientes de las pruebas de concurrencia (`paciente…@`, `ana-…@`, `simultaneo@`, `…-simultaneo-…@example.com`) cuando ya no tienen turnos, por si la limpieza propia de esas pruebas se cortó.
- El seed, después de sembrar, desactiva todo profesional, sillón o prestación activo que no sea del catálogo de demostración. La limpieza reconoce además las firmas `prof-…`, `agenda-…`, `…-simultaneo-…`, `Sillon-…`, `pac-…` y la matrícula `MMY-…`.

### D7c. Aura, asistente virtual conversacional

El asistente pasa a llamarse **Aura · Asistente Virtual de DentaFlow**. Sigue funcionando con reglas y sin LLM (D1): no se suma ningún servicio ni clave.

- Identidad:
  - `AuraAvatar.tsx` es un retrato ilustrado propio (SVG, sin imágenes externas): una asistente con sonrisa cálida, cabello azul medianoche `#0B132B` con un mechón turquesa `#14B8A6`, vincha con auricular y micrófono, y chaqueta clínica con el emblema del molar en `#2DD4BF`. Es un diseño original de DentaFlow, no copia a ningún otro asistente;
  - el retrato va en el botón flotante con la etiqueta "¿Dudas? Hablá con Aura", en la cabecera a 44×44 px con anillo luminoso y punto "En línea", y en cada respuesta a 28×28 px;
  - las opciones del chat y las sugerencias comparten `CLASES_OPCION_DE_AURA` (`estilosAura.ts`). En claro: menta `#F0FDFA`, borde de 1.5px `#0D9488` y texto `#115E59`, con hover `#0F766E` y texto blanco. En oscuro: medianoche, borde `#2DD4BF` y texto `#99F6E4`, con hover turquesa. `estilosAura.test.ts` verifica WCAG AA en los dos modos;
  - el encabezado es medianoche en los dos modos y muestra "En línea" con un punto verde;
  - el saludo cambia entre el portal y el panel (con el rol, y con el nombre del profesional si lo tiene).
- Motor (`motorConversacional.ts`), una función pura `conversar(texto, contexto, entorno)` que devuelve la respuesta, el contexto nuevo y las sugerencias:
  - normaliza el texto: sin tildes, minúsculas, letras estiradas ("holaaa") y abreviaturas ("q", "xq", "k");
  - reconoce la intención con reglas ordenadas;
  - reconoce las prestaciones reales por su nombre o por cómo se las llama ("conducto", "brackets", "arreglo");
  - guarda en el contexto el tema, la última prestación, si está esperando una prestación y cuántas veces seguidas no entendió.
  - Reemplaza a `intenciones.ts`.
- La UI (`RespuestasDeAura.tsx`) dibuja cada respuesta con los datos vigentes:
  - prestaciones y duraciones;
  - profesionales: el endpoint público exige la prestación, así que sin una prestación se consultan todas con `useQueries` y se juntan sin repetir;
  - horario, anticipación y contacto;
  - en el panel, el resumen de hoy, con pasos y un botón a cada pantalla según el rol.
- Reserva guiada:
  - "quiero sacar un turno" lleva a la pregunta "¿Qué prestación necesitás?" con botones de las prestaciones reales;
  - con la prestación elegida, Aura ofrece un acceso a `/reservar?prestacion=<id>`.
  - `ReservaPage` acepta ese parámetro opcional: lo aplica una sola vez, cuando llega el catálogo, y si el id no existe arranca en el primer paso.
  - `/reservar` sin parámetro sigue igual.
- Sugerencias:
  - dependen del tema y, en el panel, del rol;
  - un chip manda su texto por el mismo motor, así siempre se entiende.
- "Limpiar chat" reinicia los mensajes, la memoria y las sugerencias.
- El fallback se disculpa con calidez; desde el segundo intento seguido suma el contacto del consultorio.

### D8. Tests

- Frontend (Vitest + Testing Library con la API simulada en `fetch`), con tests que fallan antes de implementar:
  - permisos por rol: menú y rutas solo para el administrador;
  - validaciones de horarios y bloqueos;
  - alerta de turnos afectados;
  - parámetros: rango y envío;
  - guía: selector, progreso, puntos de atención y cambio de rol;
  - asistente: modo por ruta, respuestas con datos de la API, texto libre sin pedidos a la API, sin datos personales en rutas públicas y convivencia con WhatsApp.
- Backend:
  - `@WebMvcTest` del endpoint público nuevo;
  - test de la lógica pura del seed (días hábiles del escenario);
  - test `@SpringBootTest` en H2 con `app.seed.demo=true` que verifica la limpieza, el escenario y que correrlo dos veces no duplica nada.

## Riesgos

- **El perfil `it-mysql` comparte la base con `dev`**: correr la suite vuelve a dejar residuos. Se limpian en el siguiente arranque `dev`. Separar las bases queda como mejora sugerida, porque tocar `application-it-mysql.yml` cambia la configuración del equipo.
- **Reloj del seed**: solo esa instancia usa el reloj fijado. El bean de la aplicación sigue con el reloj real.
