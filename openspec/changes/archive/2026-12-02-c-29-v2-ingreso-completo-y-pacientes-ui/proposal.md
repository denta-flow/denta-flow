# Proposal — C-29 `v2-ingreso-completo-y-pacientes-ui`

## Why

`CHANGES.md` [C-29]. El ingreso del personal (C-04, US-003) tiene cuatro faltantes:

- quien olvida la contraseña depende de que el administrador se la blanquee;
- una persona nueva del equipo no tiene cómo pedir acceso;
- la pantalla no ayuda con errores comunes, como Bloq Mayús o no ver lo que se escribe.

La sección Pacientes (C-27) también tiene faltantes:

- sus acciones por fila se ven iguales y se apilan;
- no hay alta directa de un paciente;
- falta una vista rápida de cuántos pacientes tienen turnos o ausencias.

Se hace ahora, después de C-28, porque el panel ya tiene la estructura final de navegación. El email real (Brevo) sigue en C-30: mientras tanto, los enlaces viajan por el canal de email configurado (simulado en local).

## What Changes

- **Recuperación de contraseña (governance CRÍTICO):**
  - **Migración y endpoints:**
    - la migración nueva `V029_1` crea `tokens_recuperacion_contrasena` y agrega `credencial_cambiada_en` a `usuario`;
    - `POST /api/auth/recuperar-contrasena` responde siempre 200 con un mensaje genérico y, si el usuario existe y está activo, envía un enlace de un solo uso que vence en 60 minutos;
    - `POST /api/auth/restablecer-contrasena` valida el token, aplica la política de contraseñas vigente (C-04) y marca el token como usado.
  - **Seguridad del token:** solo se guarda el hash SHA-256 del token.
  - **Sesiones previas:** los JWT emitidos antes de un cambio de credencial dejan de valer. Vale para el restablecimiento y para el blanqueo del administrador.
- **Solicitud de acceso del personal:**
  - **Pedido público:** `POST /api/auth/solicitar-acceso` registra en una tabla propia, `solicitudes_de_acceso`, el nombre, el email, el hash de la contraseña y el rol pedido (recepción o profesional). Tiene límite por origen y responde siempre 202 genérico, para no revelar qué emails existen.
  - **Aprobación:** el administrador ve las solicitudes pendientes en `/panel/usuarios` y las aprueba o las rechaza.
    - Al aprobar, se crea el usuario activo con las reglas de C-04. Si pidió el rol profesional, el administrador elige a qué profesional vincularlo.
    - La tabla `usuario` y su CHECK rol–profesional quedan intactos.
- **Pantallas públicas:**
  - `/ingresar`: mostrar u ocultar la contraseña, "Recordar mi email" (solo el email, en `localStorage`), aviso de Bloq Mayús y enlaces a recuperación y solicitud de acceso;
  - nuevas `/recuperar-contrasena`, `/restablecer-contrasena` y `/solicitar-acceso`, esta última con un acceso destacado a `/reservar` para pacientes.
- **Sección Pacientes:**
  - acciones compactas con color e ícono propios, en una sola fila en escritorio: Historia clínica, Ficha, Turno y Lista de espera (con los nombres accesibles completos);
  - avatar con iniciales y contacto con íconos, sin cortes feos en emails largos;
  - indicadores (total, con turnos, con ausencias) y chips de filtro rápido;
  - "+ Nuevo paciente" para recepción y administrador, que usa la misma alta por DNI de recepción (C-12) a través de `POST /api/pacientes`.
- **Cambios aditivos de contrato:** `POST /api/pacientes/consulta` acepta `filtro` y devuelve `indicadores`. Los campos existentes no cambian.
- **Roadmap:** C-29 nuevo; los pendientes `v2-email-real-y-whatsapp` y `v2-org-y-despliegue-nube` pasan a C-30 y C-31.

## Capabilities

### New Capabilities
- `recuperacion-contrasena`: pedido y uso del enlace de restablecimiento, con sus pantallas.
- `solicitud-acceso-personal`: solicitud pública de acceso del personal y su aprobación por el administrador.

### Modified Capabilities
- `autenticacion-personal`:
  - la pantalla de ingreso suma mostrar u ocultar la contraseña, recordar el email, el aviso de Bloq Mayús y los enlaces;
  - se invalidan los tokens anteriores a un cambio de credencial.
- `panel-pacientes`: indicadores y filtro rápido, alta de paciente desde la sección, y presentación de filas y acciones.

## Impact

- **Backend:**
  - auth: `aplicacion/usuarios/`, `presentacion/auth/`, `infraestructura/seguridad/` (matchers públicos y validación del `iat`);
  - usuarios: `presentacion/usuarios/` (solicitudes);
  - pacientes: `aplicacion/pacientes/` y `presentacion/pacientes/`;
  - migración `V029_1__recuperacion_y_solicitudes_de_acceso.sql`.
- **Frontend:** `features/auth/`, `features/usuarios/`, `features/pacientes/` y `routes/rutas.tsx`.
- **Reglas:** RN-PR-01 y Ley 25.326 (sin emails, tokens ni contraseñas en logs ni URLs de API), US-003 y RBAC de `knowledge-base/03_actores_y_roles.md`.
- **Restricciones:** sin dependencias nuevas, sin Docker ni Testcontainers, y SQL válido en MySQL 8 y en H2 `MODE=MySQL`.
