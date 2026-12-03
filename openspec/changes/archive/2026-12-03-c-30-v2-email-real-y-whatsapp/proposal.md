# Proposal — C-30 `v2-email-real-y-whatsapp`

## Why

DentaFlow ya arma sus correos (C-14, C-18, C-22, C-27 y C-29) y sus enlaces de WhatsApp (C-21, C-25 y C-27), pero el envío real por SMTP nunca se verificó de punta a punta. Hoy, con `APP_MAIL_MODO=smtp`, la API arranca aunque falten el usuario, la contraseña o el remitente, o aunque el servidor sea un valor de ejemplo. El error recién aparece en el primer envío. Además, cada plantilla tiene su propio HTML y el número de WhatsApp del consultorio se normaliza distinto en el frontend y en el backend. C-30 (`CHANGES.md`, oleada 14, governance ALTO) cierra esas brechas antes del despliegue en la nube de C-31.

## What Changes

- **Arranque en modo `smtp` (fail-fast):** la API valida al arrancar `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` y `APP_MAIL_FROM`.
  - Rechaza los servidores y remitentes de ejemplo (`smtp.proveedor.example`, `turnos@dentaflow.local`).
  - El mensaje de error nombra todas las variables con problemas, sin mostrar valores.
  - Al arrancar bien, el log informa el servidor y el remitente, con el usuario SMTP enmascarado y nunca la contraseña.
- **Modo `consola`:** `APP_MAIL_MODO=consola` se acepta como sinónimo del canal simulado. Sigue siendo el canal por defecto, sin conexión y sin contenido en logs. Los valores `simulado` y `smtp` no cambian.
- **Remitente y diseño:**
  - Todos los correos salen como `DentaFlow <APP_MAIL_FROM>`.
  - Las cinco plantillas (confirmación con cancelar y reprogramar, recordatorio, segundo aviso, oferta de lista de espera y recuperación de contraseña) usan un mismo diseño HTML. Es compatible con Gmail: tabla de 600 px, estilos en línea, botones con enlace y pie con el aviso de privacidad.
  - Los textos y el texto plano no cambian.
- **Enlaces con `APP_BASE_URL`:** los de recuperación de contraseña y de aceptación de oferta se arman en `PropiedadesEnlaces`, igual que los del turno, con el token codificado como componente de URL.
- **WhatsApp:**
  - El número del consultorio (`VITE_WHATSAPP_CONSULTORIO`) se normaliza con las mismas reglas que el teléfono del paciente en el backend: quita `+`, `00`, espacios, guiones, puntos y paréntesis, y convierte el formato nacional argentino a `549…`.
  - Un valor vacío o inválido oculta el botón flotante sin errores.
  - El panel solo abre enlaces `https://wa.me/`.
  - Ningún texto prearmado incluye tokens de recuperación ni de oferta, credenciales ni datos clínicos.
- **Prueba con un SMTP en memoria:** un test envía un correo de verdad con GreenMail (dependencia de test, sin Docker ni credenciales reales).
- **Documentación:**
  - `docs/correo-y-whatsapp.md` con la guía de Brevo SMTP y de pruebas reales.
  - `.env.example` de la raíz con Brevo y `VITE_WHATSAPP_CONSULTORIO`.

Sin cambios que rompan contratos: no cambian los endpoints, el esquema ni las respuestas de la API.
- **Ampliación (2026-12-03):**
  - Al confirmar la asistencia desde el enlace, el paciente recibe un comprobante por correo.
  - El paciente recibe un correo por cada reserva, reprogramación y cancelación, con una ficha completa del turno.
  - Fuera de plazo, las pantallas de cancelar y reprogramar explican hasta cuándo se gestiona online y ofrecen WhatsApp (spec `gestion-turnos-paciente`).

## Capabilities

### New Capabilities
- `correo-transaccional`: canal de salida de los correos (modos `simulado`, `consola` y `smtp`), validación de la configuración SMTP al arrancar, remitente, diseño común de las plantillas y armado de enlaces con `APP_BASE_URL`.

### Modified Capabilities
- `identidad-visual`: el botón flotante de WhatsApp de la portada normaliza el número configurado y se oculta si es inválido.
- `mensajes-whatsapp`: los textos prearmados de WhatsApp (agenda, lista de espera, portada y comprobante) excluyen secretos y datos clínicos, y el panel solo abre enlaces `wa.me`.

## Impact

- **Backend:**
  - `infraestructura/email/` (`ConfiguracionEmail`, `ModoEnvio`, nuevo `ValidadorDeConfiguracionSmtp`).
  - `aplicacion/notificaciones/` (plantillas, nuevo `DisenoDeEmail`, `PropiedadesEnlaces`, `ServicioDeNotificacionesListaEspera`).
  - `aplicacion/usuarios/ServicioDeRecuperacionDeContrasena`.
  - `pom.xml`: `greenmail-junit5`, solo en el scope de test.
- **Frontend:** `lib/consultorio.ts` y `features/agenda/WhatsappDialogo.tsx`.
- **Documentación y configuración:** `docs/correo-y-whatsapp.md`, `.env.example`, `knowledge-base/08_arquitectura_propuesta.md` §Variables de entorno, `CHANGES.md` y `CLAUDE.md`.
- **Reglas:** RN-NO-04 (WhatsApp sin API), Ley 25.326 (sin datos personales ni credenciales en logs) y Ley 26.529 (sin datos clínicos en los mensajes).
- **Fuera de alcance:**
  - WhatsApp Business API.
  - Nuevos tipos de correo.
  - Cuenta y dominio de Brevo: los configura el equipo, porque el envío real está bloqueado por esa cuenta según `CHANGES.md`.
