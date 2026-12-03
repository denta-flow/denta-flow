# Tasks — C-29 `v2-ingreso-completo-y-pacientes-ui`

TDD estricto: primero el test que falla (su salida va a `evidencia/tdd-red-*.txt`), después la implementación mínima y al final el refactor.

## 1. Backend — esquema y dominio de cuenta

- [x] 1.1 Rojo: tests de dominio en Java puro.
  - `TokenDeRecuperacion`: vencimiento a 60 minutos, un solo uso e invalidación.
  - `SolicitudDeAcceso`: nombre, rol permitido y transiciones pendiente → aprobada | rechazada.
  - `Usuario.cambiarCredencial` con la marca de cambio truncada a segundos.
- [x] 1.2 Verde: dominio, migración `V029_1__recuperacion_y_solicitudes_de_acceso.sql` (H2 y MySQL 8) y mapeo ORM.

## 2. Backend — recuperación y sesiones

- [x] 2.1 Rojo: `RecuperacionDeContrasenaControllerTest` (MockMvc, H2).
  - Respuesta genérica 200 con y sin usuario, y con usuario desactivado.
  - En la base solo queda el hash; el email llega al enviador simulado.
  - Restablecimiento correcto: ingreso con la contraseña nueva y no con la anterior.
  - Token vencido, usado o reemplazado: 400.
  - Política de contraseñas.
  - 429 por origen.
  - Logs sin email, token ni contraseña.
- [x] 2.2 Rojo: el token anterior al cambio de credencial recibe 401, tanto por restablecimiento como por blanqueo; el token nuevo funciona.
- [x] 2.3 Verde: `ServicioDeRecuperacionDeContrasena`, plantilla del email, limitador por origen, endpoints públicos y validación del `iat` en `ConversorDeJwtAUsuario`.

## 3. Backend — solicitudes de acceso

- [x] 3.1 Rojo: `SolicitudDeAccesoControllerTest`.
  - 202 genérico, también con un email existente o pendiente.
  - 400 por rol `administrador` o por datos inválidos.
  - 429 por origen.
  - Aprobación como recepción y como profesional vinculado; el usuario ingresa con su contraseña.
  - 400 al aprobar un profesional sin vínculo.
  - Rechazo; 409 si ya estaba resuelta.
  - 403 para los otros roles.
- [x] 3.2 Verde: `ServicioDeSolicitudesDeAcceso`, endpoints y OpenAPI.

## 4. Backend — pacientes

- [x] 4.1 Rojo: `PacientePanelControllerTest`.
  - Filtro `con_turnos` y `con_ausencias`; filtro inválido 400.
  - `indicadores` con el alcance del rol.
  - `POST /api/pacientes`: 201, 409 por DNI existente y 403 para el profesional.
- [x] 4.2 Verde: criterio con filtro, indicadores JPQL y alta con `ServicioDePacientes.darDeAlta` (mismas validaciones que la recepción; no reutiliza `registrarDesdeRecepcion` porque reemplaza el contacto de un DNI existente, ver design D8).

## 5. Frontend

- [x] 5.1 Rojo: `features/auth/CuentaDelPersonal.test.tsx`, bloque de `/ingresar`.
  - Mostrar y ocultar la contraseña.
  - Recordar el email (sin la contraseña en `localStorage`).
  - Bloq Mayús.
  - Enlaces a recuperación y solicitud de acceso.
- [x] 5.2 Rojo: `features/auth/CuentaDelPersonal.test.tsx`, bloques de recuperación, restablecimiento y solicitud de acceso.
- [x] 5.3 Rojo: `features/usuarios/SolicitudesDeAcceso.test.tsx` (solicitudes pendientes: aprobar y rechazar) y `PacientesPage.test.tsx` (acciones por rol, indicadores, chips y "+ Nuevo paciente").
- [x] 5.4 Verde: pantallas, rutas públicas, API y componentes.
- [x] 5.5 Tabla compacta de `/panel/pacientes`: contacto sin `break-all`, nombre y email con `truncate` y `title` solo si son muy largos, acciones compactas en una sola fila a 1440 px y "Ficha" legible en oscuro (rojo en `evidencia/tdd-red-frontend.txt`).

## 6. Documentación y cierre

- [x] 6.1 `CHANGES.md` (C-29 nuevo; C-30 y C-31 renumerados), `CLAUDE.md`, KB (actores y RBAC, modelo de datos) y `docs/demo.md`.
- [x] 6.2 Verificación.
  - `./mvnw verify`, `./mvnw verify -Pit-mysql`, `npm run lint`, `npm test`, `npm run build` y `openspec validate --all --strict`.
  - Revisión en el navegador en claro y oscuro, a 390 y 1440 px.
  - Evidencia en `evidencia/verificacion-final.txt`.
- [x] 6.3 Sincronizar las specs y archivar C-29.
