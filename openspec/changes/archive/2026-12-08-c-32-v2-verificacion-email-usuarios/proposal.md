# Proposal — C-32 `v2-verificacion-email-usuarios`

## Why

`CHANGES.md` [C-32]. Hoy el administrador da de alta a un usuario del personal (US-003, RN-AU-02) con cualquier email, y nadie comprueba que la casilla exista ni que sea de esa persona. Por esa casilla llegan la recuperación de contraseña (C-29) y los avisos, así que un email mal escrito o ajeno deja al usuario sin forma de recuperar su cuenta y manda enlaces sensibles a un tercero. Además, el administrador no tiene forma de corregir un email cargado mal: el sistema no permite cambiarlo.

Se hace ahora, después de C-30, porque el envío real por Brevo ya funciona en producción. La reserva sin cuenta de los pacientes (US-010) no cambia.

## What Changes

- **Estado de verificación del usuario (governance CRÍTICO):**
  - la migración `V032_1` agrega a `usuario` las columnas `email_verificado`, `token_verificacion_email` (hash SHA-256, único) y `token_verificacion_expira_en`, en UTC;
  - los usuarios existentes quedan verificados, para no bloquear al administrador que ya está en producción;
  - el dominio modela la emisión, la validación de un solo uso y el vencimiento a las 24 horas del token.
- **Cuándo queda pendiente:**
  - el alta por el administrador, la aprobación de una solicitud de acceso y el cambio de email dejan al usuario **pendiente de verificación**;
  - en cada caso se envía al email (nuevo) un correo HTML y de texto con el enlace `<APP_BASE_URL>/verificar-email?token=…`;
  - el administrador inicial (`APP_ADMIN_EMAIL`) y el profesional de demostración nacen verificados: si no, un despliegue nuevo quedaría sin nadie que pueda ingresar.
- **Endpoints:**
  - `POST /api/auth/verificar-email`, público: recibe `{ "token": "…" }`, marca el email como verificado e invalida el token. Un token inexistente, vencido o ya usado responde 400 con el mismo mensaje claro, sin distinguir el motivo;
  - `PUT /api/usuarios/{id}/email`, solo administrador y nunca sobre su propio usuario: cambia el email y deja al usuario pendiente;
  - `POST /api/usuarios/{id}/reenviar-verificacion`, solo administrador: emite un token nuevo, invalida el anterior y reenvía el correo. Sobre un usuario ya verificado responde 409.
- **Ingreso:**
  - `POST /api/auth/login` con la contraseña correcta de un usuario activo pero sin verificar responde **403** con un mensaje que indica confirmar el email desde el correo recibido. Las credenciales incorrectas siguen respondiendo 401 con el mensaje genérico, así el 403 no revela qué emails existen;
  - completar la recuperación de contraseña (C-29) también verifica el email, porque prueba que la casilla es de esa persona.
- **Frontend:**
  - la vista pública `/verificar-email` lee `?token=`, llama a la API al cargar y muestra el resultado, con acceso a `/ingresar` si salió bien;
  - `/panel/usuarios` muestra el estado **Verificado** o **Pendiente de verificación**, y permite reenviar la verificación y cambiar el email;
  - `/ingresar` muestra el mensaje del 403.

## Capabilities

### New Capabilities

- `verificacion-email-personal`: token de verificación del email del personal, su envío, la verificación pública, el reenvío por el administrador y el bloqueo del ingreso mientras esté pendiente.

### Modified Capabilities

- `autenticacion-personal`: el administrador inicial nace verificado y la pantalla de ingreso informa el 403 de email sin verificar.
- `gestion-usuarios`: el alta deja al usuario pendiente; nuevo cambio de email; el listado y la pantalla muestran el estado de verificación y ofrecen reenviar y cambiar el email.
- `recuperacion-contrasena`: el restablecimiento correcto también verifica el email.
- `solicitud-acceso-personal`: el usuario de una solicitud aprobada queda pendiente de verificación.
- `seed-demo`: el profesional de demostración nace verificado.

## Impact

- **Base de datos:** `backend/src/main/resources/db/migration/V032_1__verificacion_email_usuarios.sql` y el mapeo XML de `usuarios.xml`.
- **Backend:** `dominio/usuarios` (`Usuario`, token de verificación), `aplicacion/usuarios` (nuevo servicio de verificación, `ServicioDeUsuarios`, `ServicioDeIngreso`, `ServicioDeRecuperacionDeContrasena`, `ServicioDeSolicitudesDeAcceso`), `infraestructura/email` (plantilla y enlace), `infraestructura/seed`, `presentacion/auth`, `presentacion/usuarios`, `presentacion/errores` y la lista de rutas públicas de `ConfiguracionSeguridad`.
- **API:** dos endpoints nuevos para el administrador y uno público. `UsuarioRespuesta` suma el campo `emailVerificado`, que también reciben `POST /api/auth/login` y `GET /api/auth/yo`. **BREAKING** de comportamiento: un usuario pendiente ya no puede ingresar.
- **Frontend:** `frontend/src/features/auth/` (nueva página y mensaje de ingreso), `frontend/src/features/usuarios/` y `frontend/src/routes/rutas.tsx`.
- **Sin dependencias nuevas:** GreenMail ya está en el `pom.xml` como dependencia de test, y no se usa Docker ni Testcontainers.
- **Operación:** el envío depende del SMTP configurado (`APP_MAIL_MODO=smtp` en producción). Con el modo simulado, el correo queda en la memoria del canal simulado (no en el log), así que en local un usuario nuevo solo se verifica con `APP_MAIL_MODO=smtp` o desde las pruebas.
