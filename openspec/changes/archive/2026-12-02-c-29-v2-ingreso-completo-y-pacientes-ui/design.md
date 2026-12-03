# Design — C-29 `v2-ingreso-completo-y-pacientes-ui`

## Context

- **Usuarios (C-04):**
  - La tabla se llama `usuario`. Tiene `CHECK (rol = 'profesional') = (profesional_id IS NOT NULL)` y no tiene columna de nombre.
  - El JWT (HS256, 8 horas) lleva `sub`, `iss`, `iat` y `exp`. `ConversorDeJwtAUsuario` relee al usuario en cada request y rechaza a los inactivos.
  - `ServicioDeUsuarios.validarContrasena` es la política vigente: de 8 caracteres a 72 bytes.
- **Correo:** el envío pasa por el puerto `EnviadorDeEmail`, en modo simulado o SMTP. `ServicioDeNotificacionesListaEspera` ya muestra el patrón: el mensaje se arma con una plantilla que escapa el HTML y se envía después del commit, en el `EjecutorDeEmails`, sin loguear el contenido.
- **Límites y tokens:** `LimitadorDeReservasPorOrigen` limita por IP en memoria, y `GeneradorDeTokens` produce tokens de 256 bits en Base64 URL.
- **Pacientes:** `ServicioDePacientes.registrarDesdeRecepcion` es la única alta por DNI del personal (C-12). La consulta del panel (C-27) usa JPQL con contadores por fila.
- **Política visual:** `visual_design.mode = off`.

## Goals / Non-Goals

**Goals:**
- recuperar y restablecer la contraseña sin intervención del administrador, sin revelar qué emails existen;
- que el personal nuevo pida acceso y el administrador lo apruebe con las reglas de C-04;
- una pantalla de ingreso más usable y accesible;
- una sección Pacientes más legible, con alta directa, indicadores y filtros.

**Non-Goals:**
- el envío real por Brevo (C-30);
- verificar el email de quien pide acceso: la aprobación del administrador es el control;
- un límite distribuido: queda en memoria por instancia, como C-04 y C-16;
- cambiar la duración del JWT o pasar a sesiones con estado.

## Decisions

### D1. Token de recuperación
- **Generación:** 256 bits con `GeneradorDeTokens`. En la base se guarda solo el SHA-256 en hexadecimal (64 caracteres, `UNIQUE`). Al tener tanta entropía, un hash rápido alcanza y permite buscarlo por índice.
- **Vigencia:** 60 minutos y un solo uso (`usado_en`). Al pedir uno nuevo, los vigentes del usuario se marcan como usados, así solo vale el último enlace.
- **Enlace:** `${app.enlaces.base-url}/restablecer-contrasena?token=...` (frontend). El token viaja en el cuerpo del `POST` de restablecimiento, nunca en la URL de la API.
- **Logs:** nunca registran el token, el email ni la contraseña. Solo el id del usuario.

### D2. Respuesta genérica y tiempos
- **Recuperación:** responde siempre 200 con "Si el email corresponde a una cuenta activa, te enviamos un enlace para restablecer la contraseña."
- **Solicitud de acceso:** responde siempre 202 con "Recibimos tu solicitud. Queda pendiente de aprobación por el administrador del consultorio."
- **Tiempos:** el correo se envía en el ejecutor después del commit, así el tiempo de respuesta no depende del envío. Ante un email ya usado, la solicitud se descarta igual, pero solo después de codificar la contraseña, para que el tiempo no la delate.

### D3. Sesiones previas invalidadas
- **Marca de cambio:** `usuario.credencial_cambiada_en DATETIME(6) NULL`. `Usuario.cambiarCredencial(hash, ahora)` la fija truncada a segundos; la usan el restablecimiento y el blanqueo del administrador.
- **Validación:** `ConversorDeJwtAUsuario` rechaza con 401 un token cuyo `iat` sea anterior a esa marca.
- **Precisión:** como `iat` está en segundos, un token emitido en el mismo segundo del cambio sigue valiendo. Es un riesgo aceptado y documentado, y evita rechazar el ingreso inmediatamente posterior.
- **Tokens viejos:** un usuario con la columna en `NULL` no cambia de comportamiento.

### D4. Solicitudes en tabla propia
- **Tabla:** `solicitudes_de_acceso` guarda `id`, `nombre`, `email`, `credencial_hash`, `rol_solicitado` (`recepcion` | `profesional`, con CHECK), `estado` (`pendiente` | `aprobada` | `rechazada`, con CHECK), `creada_en`, `resuelta_en` y `resuelta_por` (FK a `usuario`).
- **Duplicados:** no se aceptan dos pendientes con el mismo email. Se verifica en la aplicación, porque una unicidad parcial no es portable entre MySQL y H2. Si ya hay un pendiente o un usuario con ese email, la solicitud se descarta en silencio (D2).
- **Aprobación:** `POST /api/usuarios/solicitudes/{id}/aprobar` recibe `{ rol, profesionalId }` y crea el usuario con `ServicioDeUsuarios` (las mismas validaciones del alta), con el hash ya guardado. El administrador puede cambiar el rol pedido.
- **Rechazo y listado:** `POST .../rechazar` rechaza la solicitud y `GET /api/usuarios/solicitudes` lista las pendientes. Las tres operaciones son solo del administrador.
- **Por qué esta opción:** la tabla `usuario` y su CHECK siguen intactos (decisión del usuario).

### D5. Límite por origen
- **Regla:** un `LimitadorDePedidosDeCuenta` por endpoint (recuperar y solicitar), con 5 pedidos por IP en una ventana fija de 10 minutos, en memoria, como C-16.
- **Al superarlo:** responde 429 con `Retry-After`. Nunca registra la IP.

### D6. Pantallas públicas
- **Ingreso:**
  - mostrar u ocultar la contraseña con un botón dentro del campo (`aria-label` "Mostrar contraseña" / "Ocultar contraseña", `aria-pressed`);
  - "Recordar mi email" guarda el email en `localStorage` (`dentaflow.email-recordado`), solo si está tildada, y lo borra al destildarla;
  - aviso de Bloq Mayús con `getModifierState('CapsLock')`, en `role="status"`.
- **Recuperación, restablecimiento y solicitud:** comparten el layout de ingreso, con la columna de marca y el modo claro u oscuro, y React Hook Form + Zod.
- **Restablecer sin token:** si se abre sin token, la pantalla avisa y ofrece pedir otro enlace.
- **Diseño:** sin mockups, por la política del proyecto.

### D7. Indicadores y filtro de pacientes
- **Cambio de contrato:** `POST /api/pacientes/consulta` acepta `filtro` (`todos` | `con_turnos` | `con_ausencias`, opcional, por defecto `todos`) y responde además con `indicadores { total, conTurnos, conAusencias }`. El cambio es aditivo.
- **Alcance de los indicadores:** los calcula el rol con su alcance (el profesional, solo sus pacientes), sin el texto ni el filtro, para describir al consultorio. El filtro se aplica con `exists` sobre los turnos.

### D8. Alta de paciente
- **Endpoint:** `POST /api/pacientes`, solo para administrador y recepción.
- **Comportamiento:**
  - normaliza el DNI;
  - si ya existe un paciente con ese DNI, responde 409 "Ya hay un paciente con ese DNI" y no lo modifica;
  - si no, crea al paciente con `Paciente.nuevo`, las mismas validaciones de la reserva y la recepción, en un método nuevo `ServicioDePacientes.darDeAlta`;
  - no reutiliza `registrarDesdeRecepcion` (corrección durante el apply): ese método reemplaza el contacto si el DNI existe y abre una transacción propia, y el alta tiene que responder 409 sin tocar al paciente existente;
  - una carrera por el índice único del DNI también responde 409;
  - responde 201 con la fila del panel.
- **Privacidad:** sin datos personales en logs.

### D9. Acciones por fila
- **Colores de marca por acción:** Historia clínica en índigo, Ficha en pizarra, Turno en turquesa y Lista de espera en ámbar. En oscuro, Ficha usa los tokens del tema (`texto`, `tarjeta-suave`, `borde`), porque el tema remapea los grises `slate` y el texto quedaba ilegible.
- **Distribución:** botones compactos (`text-xs`, `px-2.5 py-1.5`, `whitespace-nowrap`, separación `gap-1.5`) en una sola fila en escritorio (`md:flex-nowrap`): las cuatro acciones del administrador entran a 1440 px con el menú lateral. En celular se acomodan con `flex-wrap`.
- **Textos visibles cortos:** "Historia clínica", "Ficha", "Turno" y "Lista de espera".
- **Datos de la fila:**
  - el avatar con iniciales es decorativo (`aria-hidden`);
  - el contacto lleva íconos y cada dato va en una línea, sin cortar palabras (sin `break-all`);
  - en escritorio, el nombre (hasta 9rem) y el email (hasta 12rem) se recortan con `truncate` solo si son excepcionalmente largos, con el valor completo en `title`;
  - en celular la tabla es `block` para que cada tarjeta respete el ancho de la pantalla, y el nombre puede ocupar dos líneas.
- **Accesibilidad:** se conservan los nombres accesibles completos en `aria-label` ("Historia clínica de …", "Ver ficha e historial de …", "Agendar turno para …", "A lista de espera — …").

### D10. Numeración
- C-29 es nuevo; `v2-email-real-y-whatsapp` pasa a C-30 y `v2-org-y-despliegue-nube` a C-31.
- Los changes fuera del roadmap empiezan en C-32.

## Risks / Trade-offs

- **Límite en memoria por instancia:** se pierde al reiniciar. Es aceptable en el plan gratuito, que tiene una sola instancia.
- **Correo simulado:** sin SMTP real (C-30), en local el enlace queda en el canal simulado y no llega al usuario. Los tests lo leen de ahí.
- **Solicitudes falsas:** un tercero puede crear solicitudes pendientes. Las limita el control por origen, y el administrador las rechaza.
- **Ventana de un segundo:** un token emitido en el mismo segundo del cambio de contraseña sigue valiendo (D3).

## UI Mockups

- Design system revision: — (sin sistema de diseño; política `off`)
- Decision: no (project policy) — 2026-12-02
- Mockups: —
- Approval: —
- Preview: rendered (2026-12-02, `evidencia/capturas/pacientes-{1440,390}-{claro,oscuro}.png`)
- Visual verify: passed (2026-12-02; sin mockup por política: revisión en el navegador de las 6 pantallas tocadas, a 1440 y 390 px, en claro y oscuro)
