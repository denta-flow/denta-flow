# Tasks — C-32 `v2-verificacion-email-usuarios`

TDD estricto: primero el test que falla (su salida va a `evidencia/tdd-red-*.txt`), después la implementación mínima y al final el refactor. Sin Docker ni Testcontainers: H2 `MODE=MySQL` y GreenMail en memoria.

## 1. Backend — esquema y dominio

- [x] 1.1 Rojo: tests de dominio en Java puro (`UsuarioVerificacionDeEmailTest`). Se verifica con `./mvnw test -Dtest=UsuarioVerificacionDeEmailTest`, que falla.
  - `nuevo` nace pendiente y `nuevoVerificado` nace verificado.
  - `pedirVerificacion` vence a las 24 h y reemplaza el token anterior.
  - `verificarEmail` dentro del plazo verifica y borra el token; a las 24 h y 1 minuto, o sin token, falla con el mensaje de enlace inválido.
  - `marcarEmailVerificado` borra el token pendiente.
  - `cambiarEmail`: con el mismo email normalizado no cambia nada; con otro, queda pendiente y actualiza `credencialCambiadaEn`.
  - `puedeIngresar` exige estar activo y verificado.
- [x] 1.2 Verde: dominio en `Usuario`, helper `HuellaDeToken` (extraído de `TokenDeRecuperacion.hashDe` sin cambiar su comportamiento), migración `V032_1__verificacion_email_usuarios.sql` (marca verificados a los existentes) y mapeo en `usuarios.xml`. Se verifica con el test de 1.1 en verde, con un `@SpringBootTest` que arranca el contexto en H2 (Flyway aplica `V032_1` y Hibernate `validate` acepta el mapeo) y con una prueba de la migración que comprueba que un usuario cargado antes de `V032_1` queda verificado.

## 2. Backend — emisión, verificación y reenvío

- [x] 2.1 Rojo: `VerificacionDeEmailControllerTest` (MockMvc, H2, enviador simulado). Se verifica con su ejecución en rojo.
  - El alta deja al usuario pendiente, con `emailVerificado=false` en la respuesta, y envía un correo con HTML, texto y el enlace `/verificar-email?token=`.
  - En la base queda solo el hash.
  - `POST /api/auth/verificar-email` responde 200 con un token vigente y 400 con el mismo mensaje ante un token reutilizado, vencido (con reloj fijo) o inexistente; con el token vacío, 400.
  - Si falla el SMTP, el alta igual se completa.
  - El reenvío responde 202 y el enlace anterior deja de servir; 409 si el usuario ya está verificado; 404 si no existe; 403 para recepción y profesional.
  - Límite por origen en el endpoint público (429).
  - Logs sin email ni token.
- [x] 2.2 Rojo: `CorreoDeVerificacionSmtpTest` con GreenMail: el correo llega por SMTP como multipart, con la parte HTML y la de texto, el remitente configurado y el enlace con `APP_BASE_URL`. Se verifica con su ejecución en rojo.
- [x] 2.3 Verde: `ServicioDeVerificacionDeEmail`, `PlantillaVerificacionDeEmail`, `PropiedadesEnlaces.verificarEmail`, la acción `VERIFICAR_EMAIL` del limitador, el endpoint público (con la ruta pública en `ConfiguracionSeguridad`), el endpoint de reenvío, el campo `emailVerificado` en `UsuarioRespuesta` y la documentación OpenAPI. Se verifica con 2.1 y 2.2 en verde.

## 3. Backend — ingreso, cambio de email, solicitudes, recuperación y seeds

- [x] 3.1 Rojo: en `AuthControllerTest`, un usuario pendiente con la contraseña correcta recibe 403 con el mensaje de la spec y sin token; con una contraseña incorrecta, 401 genérico; el 403 no suma un intento fallido; después de verificar, 200. Se verifica con su ejecución en rojo.
- [x] 3.2 Rojo: `CambioDeEmailControllerTest`. Se verifica con su ejecución en rojo.
  - 200 con el email nuevo pendiente y el correo enviado al email nuevo.
  - El JWT anterior del usuario responde 401.
  - Con el mismo email, 200 sin correo y sin cambiar el estado.
  - 409 si el email está en uso o si es el propio usuario.
  - 400 si el email está mal formado.
  - 403 para los otros roles.
- [x] 3.3 Rojo: la aprobación de una solicitud crea al usuario pendiente y le envía el correo; el restablecimiento de contraseña de un usuario pendiente lo verifica e invalida su enlace, y uno rechazado no cambia el estado; el seed del administrador inicial y el del profesional de demostración crean usuarios verificados. Se verifica con los tests existentes de C-29 y de los seeds, ampliados y en rojo.
- [x] 3.4 Verde: `EmailNoVerificadoException` y su 403 en `ManejadorDeErrores`, el orden de `ServicioDeIngreso` (design D5), `ServicioDeUsuarios.cambiarEmail` y `crearVerificado`, el endpoint `PUT /api/usuarios/{id}/email`, `ServicioDeSolicitudesDeAcceso`, `ServicioDeRecuperacionDeContrasena` y los seeds. Se verifica con 3.1 a 3.3 en verde y con `./mvnw verify` completo en verde.

## 4. Frontend — verificación e ingreso

- [x] 4.1 Rojo: `VerificarEmailPage.test.tsx` (Vitest y Testing Library, API simulada). Se verifica con `npm test` en rojo.
  - Con un token válido, llama a la API una sola vez, aunque StrictMode monte el componente dos veces, y muestra la confirmación con "Ingresar" hacia `/ingresar`.
  - Ante un 400, muestra el `detail` de la API.
  - Sin token, no llama a la API y muestra que el enlace está incompleto.
  - El resultado se anuncia en una región `aria-live`.
- [x] 4.2 Rojo: en `IngresarPage.test.tsx`, ante un 403 muestra el mensaje de la API, lo anuncia, conserva el email y no navega. Se verifica con su ejecución en rojo.
- [x] 4.3 Verde: `VerificarEmailPage`, la ruta pública `/verificar-email` en `rutas.tsx`, `verificarEmail` en `auth/api.ts`, `emailVerificado` en `UsuarioSesion` y el manejo del 403 en `IngresarPage`. Se verifica con 4.1 y 4.2 en verde y `npm run lint` sin advertencias.

## 5. Frontend — gestión de usuarios

- [ ] 5.1 Rojo: en `UsuariosPage.test.tsx` y `AccionesUsuario.test.tsx`. Se verifica con `npm test` en rojo.
  - El listado muestra "Verificado" o "Pendiente de verificación" como texto.
  - "Reenviar verificación" aparece solo en usuarios pendientes ajenos, llama al endpoint e informa el envío.
  - "Cambiar email" valida el formato con Zod, muestra el 409 junto al campo sin perder lo cargado y actualiza el listado.
  - En la propia fila no aparece ninguna de las dos acciones.
- [ ] 5.2 Verde: etiqueta de estado, `FormularioCambioEmail`, `useCambiarEmail` y `useReenviarVerificacion` en `usuarios/api.ts`, con invalidación del listado. Se verifica con 5.1 en verde y con `npm run lint && npm test && npm run build` en verde.

## 6. Documentación y verificación integral

- [ ] 6.1 Documentar en `README.md` y `docs/correo-y-whatsapp.md` el correo de verificación, el 403 del ingreso y cómo probarlo en local (`APP_MAIL_MODO=smtp`); actualizar `knowledge-base/03_actores_y_roles.md` y `04_modelo_de_datos.md` con el estado de verificación. Se verifica con los enlaces internos revisados y el texto coherente con las specs.
- [ ] 6.2 Verificación final: `cd backend && ./mvnw verify` y `cd frontend && npm run lint && npm test && npm run build`, con la salida resumida en `evidencia/verificacion-final.txt`. Se verifica con los cuatro comandos en verde. Además, `./mvnw verify -Pit-mysql` si hay MySQL local, o se deja anotado que no se corrió.

## Workflow follow-up

- Actualizar el estado de C-32 en `CHANGES.md`, archivar el change con `/opsx:archive` y sincronizar las specs principales.
- Proponer los commits (Conventional Commits en castellano, sin `Co-Authored-By`) en `feat/C-32-verificacion-email-usuarios` y abrir el PR a `main` para que lo revise Bruno, según `docs/plan-trabajo-equipo.md`.
