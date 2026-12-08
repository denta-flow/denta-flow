# Design — C-32 `v2-verificacion-email-usuarios`

## Context

Ver `proposal.md` (Why). Estado actual que condiciona el diseño:

- **Usuarios:** `Usuario` (dominio puro, mapeado en `META-INF/orm/usuarios.xml`) tiene email, hash de credencial, rol, profesional, `activo` y `credencialCambiadaEn` (C-29: los JWT con `iat` anterior dejan de valer). `ServicioDeUsuarios` crea usuarios desde tres lugares: el alta del administrador, la aprobación de solicitudes (`crearConCredencial`) y los seeds (`SeedAdministradorInicial`, `SeedProfesionalDemo`). No existe un endpoint para cambiar el email.
- **Patrón de C-29 para reutilizar:**
  - tokens de 256 bits de `GeneradorDeTokens`, guardados como hash SHA-256 (`TokenDeRecuperacion.hashDe`);
  - envío después del commit con `EjecutorDeEmails`;
  - enlaces armados en `PropiedadesEnlaces`;
  - plantillas en `aplicacion/notificaciones` con el diseño común de C-30.
- **Ingreso:** `ServicioDeIngreso` compara siempre contra un hash (real o ficticio) para igualar tiempos y responde 401 genérico. El limitador cuenta fallos por email.
- **Errores:** `ManejadorDeErrores` responde con `ProblemDetail` y el frontend lee `detail` (`erroresApi.ts`). El cliente solo cierra la sesión ante un 401 de un pedido autenticado, así que un 403 del login no lo afecta.
- **Diseño visual:** `Mode: off` en `design-system/README.md`, así que no hay mockups. Decision: no (project policy).

## Goals / Non-Goals

**Goals:**

- Seguir el patrón de C-29 y no introducir un mecanismo nuevo de tokens.
- Cerrar el ingreso de usuarios sin verificar sin abrir un oráculo de emails.
- Mantener las reglas de dominio en Java puro, testeables sin Spring.

**Non-Goals:**

- Verificar el email de los pacientes: la reserva sigue sin cuenta.
- Que el propio usuario cambie su email o pida el reenvío: solo el administrador.
- Recordatorios automáticos de verificaciones pendientes, o vencer y borrar usuarios que nunca verifican.

## Decisions

### D1. Columnas en `usuario`, no una tabla aparte

La migración `V032_1__verificacion_email_usuarios.sql` agrega tres columnas:

- `email_verificado BOOLEAN NOT NULL DEFAULT FALSE`;
- `token_verificacion_email VARCHAR(64) NULL` con `CONSTRAINT uk_usuario_token_verificacion UNIQUE`;
- `token_verificacion_expira_en DATETIME(6) NULL`.

Después ejecuta `UPDATE usuario SET email_verificado = TRUE`, para los usuarios existentes. Es SQL válido en MySQL 8 y en H2 `MODE=MySQL`, y los dos motores permiten varios `NULL` en un índice único.

- **Por qué:** hay a lo sumo un token vigente por usuario (D3), así que una tabla de historial como `tokens_recuperacion_contrasena` no aporta nada. Además, el pedido fijó estas columnas.
- **Alternativa descartada:** tabla `tokens_verificacion_email`, que suma un join y un repositorio sin beneficio.

### D2. Solo el hash del token

La columna `token_verificacion_email` guarda el SHA-256 en hexadecimal del token del enlace (`TokenDeRecuperacion.hashDe`, que se extrae a un helper común `HuellaDeToken` del dominio). La búsqueda es por igualdad sobre el índice único.

- **Por qué:** decisión del equipo. Quien lea la base no puede usar los tokens vigentes. Como el token tiene 256 bits aleatorios, un hash rápido alcanza.
- **Alternativa descartada:** el token en texto plano.

### D3. Reglas en el dominio (`Usuario`)

`Usuario` incorpora `emailVerificado`, `tokenVerificacionHash` y `tokenVerificacionExpiraEn`, con estas operaciones:

- `nuevo(...)` crea el usuario pendiente. `nuevoVerificado(...)` lo crea verificado, solo para los seeds;
- `pedirVerificacion(String hash, Instant ahora)` deja al usuario pendiente con ese hash y vencimiento `ahora + 24 h` (`VIGENCIA_VERIFICACION`) y reemplaza el token anterior, así solo vale el último;
- `verificarEmail(Instant ahora)` exige un token vigente (`ahora` antes del vencimiento). Marca el email como verificado y borra el hash y el vencimiento. Si el token no está vigente, lanza `ValidacionDeDominioException(ENLACE_DE_VERIFICACION_INVALIDO)`;
- `marcarEmailVerificado(Instant ahora)`, para la recuperación de contraseña (D8), verifica sin token y borra el pendiente;
- `cambiarEmail(String nuevo, String hash, Instant ahora)` normaliza el email. Si no cambió, no hace nada y devuelve `false`. Si cambió, aplica `pedirVerificacion` y fija `credencialCambiadaEn = ahora`, así los JWT abiertos dejan de valer (mecanismo de C-29);
- `puedeIngresar()` devuelve `activo && emailVerificado`.

El token reutilizado no necesita estado extra: al verificar, el hash se borra y el mismo token deja de encontrarse.

### D4. `ServicioDeVerificacionDeEmail` en `aplicacion/usuarios`

- **`emitir(Usuario)`:** se llama dentro de la transacción del alta, la aprobación o el cambio de email. Genera el token, aplica `pedirVerificacion`, arma el enlace con `PropiedadesEnlaces.verificarEmail(token)` (`<APP_BASE_URL>/verificar-email?token=<token>`) y programa el envío con `PlantillaVerificacionDeEmail` (HTML + texto, diseño común de C-30) después del commit, igual que `ServicioDeRecuperacionDeContrasena`. Si el envío falla, solo queda un log con el id: el alta no se deshace.
- **`verificar(String token)`:** `@Transactional`. Busca por el hash con `UsuarioRepositorio.buscarPorTokenDeVerificacion` y aplica `verificarEmail(ahora)`. Si el token no existe o venció, lanza el mismo `ValidacionDeDominioException`, que responde 400 con el mensaje de la spec.
- **`reenviar(Long id)`:** solo administrador. 404 si no existe y `ConflictoException` (409) si ya está verificado. Si no, vuelve a llamar a `emitir`.
- **Logs:** llevan solo el id del usuario.

`ServicioDeUsuarios.crear`, `crearConCredencial` y el nuevo `cambiarEmail(actorId, id, email)` llaman a `emitir`. El cambio de email rechaza el propio usuario con `OperacionNoPermitidaException` (409), igual que el cambio de rol y el blanqueo. Los seeds usan un método nuevo, `crearVerificado`, que no emite nada.

### D5. Ingreso: 403 solo después de una contraseña correcta

En `ServicioDeIngreso.ingresar`, el orden queda así:

1. el limitador;
2. la comparación de la contraseña con tiempo constante (sin cambios);
3. si el email no existe, la contraseña no coincide o el usuario está inactivo: 401 genérico y fallo contado;
4. si no está verificado: `EmailNoVerificadoException`, que `ManejadorDeErrores` traduce a **403** "Email sin verificar" con el `detail` de la spec. No cuenta como fallo ni reinicia el contador;
5. si no, el token.

- **Por qué:** el 403 solo lo ve quien ya sabe la contraseña, así que no revela qué emails existen. Un 401 para todo sería más hermético, pero dejaría al usuario sin saber qué hacer, que es justo lo que el pedido quiere evitar.

### D6. Endpoints

- **`POST /api/auth/verificar-email`:** en `CuentaPublicaController`, recibe `VerificacionDeEmailSolicitud(@NotBlank @Size(max = 128) String token)` y responde 200 con `MensajeRespuesta`. Se agrega a las rutas públicas de `ConfiguracionSeguridad` y pasa por el limitador de pedidos de cuenta por origen (C-29 D5), con una acción nueva, `VERIFICAR_EMAIL`, para frenar la fuerza bruta.
- **`PUT /api/usuarios/{id}/email`:** recibe `CambiarEmailSolicitud(@NotBlank @Email String email)` y responde 200 con `UsuarioRespuesta`.
- **`POST /api/usuarios/{id}/reenviar-verificacion`:** responde 202 sin cuerpo.
- **Permisos:** los dos últimos llevan la guarda de administrador de `UsuariosController`.
- **Respuestas:** `UsuarioRespuesta` suma `boolean emailVerificado`. Es un campo nuevo y aditivo para los clientes existentes.

### D7. Seeds verificados

`SeedAdministradorInicial` y `SeedProfesionalDemo` pasan a `crearVerificado`. Sin eso, un despliegue nuevo con la base vacía no tendría ningún usuario que pueda ingresar.

### D8. La recuperación verifica

`ServicioDeRecuperacionDeContrasena.restablecer` llama a `usuario.marcarEmailVerificado(ahora)` en la misma transacción. Si un usuario pendiente perdió el correo, puede usar "¿Olvidaste tu contraseña?" sin depender del administrador.

### D9. Frontend

- **`VerificarEmailPage`:** está en `features/auth/`, con la ruta pública `/verificar-email` dentro de `LayoutDeCuenta`. Usa `useMutation` de TanStack Query, disparado una vez en un `useEffect` protegido con un `useRef` contra el doble montaje de StrictMode. Muestra tres estados en una región `aria-live`: verificando, confirmado (con un enlace "Ingresar" a `/ingresar`) o error con el `detail` de la API. Sin `token` en la URL, muestra el error sin llamar a la API.
- **`api.ts` de `auth`:** suma `verificarEmail(token)`.
- **`IngresarPage`:** `mensajeDeError` trata el 403 y muestra el `detail` de la API (con un texto de respaldo), en la misma región de error general.
- **`features/usuarios`:**
  - `UsuarioGestionado` (y `UsuarioSesion`) suman `emailVerificado`;
  - `UsuariosPage` muestra una etiqueta "Verificado" o "Pendiente de verificación", con texto y no solo color;
  - `AccionesUsuario` suma "Cambiar email" (un formulario con React Hook Form + Zod, igual que el blanqueo) y "Reenviar verificación", este último solo si el usuario está pendiente y no es el propio. Los dos usan hooks nuevos en `usuarios/api.ts` (`useCambiarEmail`, `useReenviarVerificacion`) que invalidan el listado.

## Risks / Trade-offs

- **[Un usuario existente queda afuera]:** la migración marca a todos como verificados y los seeds crean verificado. El administrador de producción no se ve afectado.
- **[Modo simulado en local]:** el correo no sale, así que un usuario creado desde el panel queda pendiente. Se documenta en el README: usar `APP_MAIL_MODO=smtp` para probarlo, o crear usuarios con los seeds. Las pruebas leen el token del canal simulado o de GreenMail.
- **[Dos verificaciones simultáneas con el mismo token]:** las dos podrían responder 200. Es inocuo, porque el resultado es el mismo (verificado) y no hay efectos externos. Por eso no se bloquea la fila.
- **[Enumeración con el endpoint público]:** responde lo mismo ante un token inexistente, vencido o usado, y tiene límite por origen. Con 256 bits, adivinar un token no es viable.
- **[Comportamiento BREAKING]:** un usuario recién creado ya no puede ingresar enseguida. El administrador ve "Pendiente de verificación" y puede reenviar el correo, y el usuario puede usar la recuperación de contraseña.
- **[Fallas del SMTP]:** el alta no se revierte y el reenvío cubre el caso. No hay cola persistente de reintentos: queda fuera de alcance.

## Migration Plan

1. Al arrancar la API nueva, Flyway aplica `V032_1`. Es aditiva: los usuarios existentes quedan verificados.
2. Se despliega el frontend con `/verificar-email`. Como el enlace apunta a `APP_BASE_URL`, en Render ya está bien configurado.
3. **Rollback:** se vuelve a la versión anterior de la API y del frontend. Las columnas nuevas no molestan a la versión anterior (Hibernate `validate` solo verifica las columnas mapeadas). No hace falta una migración de reversa, y nunca se edita una migración ya mergeada.
