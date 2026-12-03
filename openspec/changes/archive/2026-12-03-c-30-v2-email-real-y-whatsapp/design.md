# Design — C-30 `v2-email-real-y-whatsapp`

## Context

- **Correo (C-14):**
  - El puerto de dominio es `EnviadorDeEmail`, con dos adaptadores en `infraestructura/email/`: `EnviadorDeEmailSimulado` (en memoria) y `EnviadorDeEmailSmtp` (Spring Mail).
  - `ConfiguracionEmail` elige el adaptador según `app.mail.modo` (`APP_MAIL_MODO`, por defecto `simulado`). En modo `smtp` hoy solo exige `SPRING_MAIL_HOST`.
  - `application.yml` toma `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT` (587 por defecto), `SPRING_MAIL_USERNAME` y `SPRING_MAIL_PASSWORD`, con STARTTLS y timeouts de 5 s. `APP_MAIL_FROM` vale `turnos@dentaflow.local` por defecto.
  - `application-dev.yml` y `application-prod.yml` no tocan el correo.
  - El remitente visible es `PropiedadesEmail.nombreRemitente`, que vale "DentaFlow".
- **Plantillas:**
  - `PlantillaConfirmacionReserva`, `PlantillaRecordatorio` y `PlantillaReintentoConfirmacion` arman un HTML propio cada una.
  - `PlantillaOfertaListaEspera` y `PlantillaRecuperacionDeContrasena` arman fragmentos sin `<html>`.
  - Todas escapan con `PlantillaConfirmacionReserva.escapar`.
- **Enlaces:**
  - `EnlacesDeTurno` arma `/turno/<token>/<acción>` sobre `PropiedadesEnlaces.baseUrl()`, que valida `APP_BASE_URL` y le quita las barras finales.
  - Los enlaces de recuperación (C-29) y de oferta (C-27) se concatenan a mano en sus servicios.
  - Todos los tokens son Base64 URL de 256 bits.
- **WhatsApp:**
  - En el backend, `TelefonoWhatsapp` normaliza al formato argentino `549…` y `EnlaceWhatsapp` codifica el texto con `%20`.
  - En el frontend, `lib/consultorio.ts` quita todo lo que no es dígito del número del consultorio y acepta 8 dígitos o más. No convierte el formato nacional: `011 15 …` daría un enlace roto.
  - El comprobante (`PasoConfirmacion`) usa `wa.me/?text=` sin número.
  - El panel abre el `enlace` que devuelve la API.
- **Política visual:** `visual_design.mode = off`.

## Goals / Non-Goals

**Goals:**
- que un `APP_MAIL_MODO=smtp` mal configurado falle al arrancar, con un mensaje claro y sin secretos;
- correos de aspecto uniforme y legibles en Gmail, con el remitente `DentaFlow <APP_MAIL_FROM>`;
- un solo lugar para armar los enlaces con `APP_BASE_URL`;
- normalizar el número de WhatsApp igual en el portal y en el panel;
- una guía paso a paso para Brevo.

**Non-Goals:**
- WhatsApp Business API ni envío automático (RN-NO-04);
- nuevos tipos de correo (la ampliación del 2026-12-03 suma los de D8 y D10);
- probar contra Brevo en CI: no hay credenciales en el repo, y la prueba real queda documentada como paso manual;
- un motor de plantillas (Thymeleaf o similar).

## Decisions

### D1. Modo `consola` como sinónimo del simulado
- **Qué cambia:** `ModoEnvio` suma `CONSOLA`. El bean simulado se activa con cualquier modo distinto de `smtp` (`@ConditionalOnExpression`). Un valor desconocido falla igual al enlazar el enum.
- **Qué no cambia:** `simulado` sigue siendo el valor por defecto en todos los perfiles (contrato de C-14 y de los E2E de C-19).
- **Logs:** `consola` no imprime el cuerpo de los correos. Los enlaces llevan tokens de un solo uso o de acceso al turno y nunca van al log (Ley 25.326, spec `recuperacion-contrasena`).
- **Alternativa descartada:** imprimir el correo en la consola de `dev`. Rompe la regla de no dejar tokens en logs.

### D2. Validación SMTP al arrancar (`ValidadorDeConfiguracionSmtp`)
- **Dónde corre:** clase pura en `infraestructura/email/`, que `ConfiguracionEmail.enviadorDeEmailSmtp` llama antes de crear el adaptador. El bean es singleton y no perezoso, así que el arranque falla en el acto.
- **Qué revisa:**
  - `spring.mail.host`: no vacío y fuera de los dominios reservados (`.example`, `.invalid`, `.test`, `.local`, `example.com`, `example.net`, `example.org`). `localhost` se admite para un SMTP de prueba local.
  - `spring.mail.port`: entero entre 1 y 65535.
  - `spring.mail.username` y `spring.mail.password`: no vacíos.
  - `app.mail.from`: fuera de los mismos dominios reservados. Así el valor por defecto `turnos@dentaflow.local` obliga a definir `APP_MAIL_FROM`.
- **Mensaje de error:** junta todos los problemas en un solo `IllegalStateException`, nombrando las variables de entorno (`SPRING_MAIL_*`, `APP_MAIL_FROM`) y nunca sus valores.
- **Log al arrancar bien:** una línea INFO con `servidor=host:puerto`, `usuario=***@dominio` (o `***` si no es un email) y `remitente=DentaFlow <from>`. El remitente es la dirección institucional del consultorio, no un dato personal.

### D3. Diseño común (`DisenoDeEmail`)
- **Qué hace:** clase de `aplicacion/notificaciones/` con `documento(titulo, resumen, cuerpoHtml)`, `boton(href, texto)` y `datos(filas)`.
- **Estructura:** documento con `lang="es"`, `<meta charset="utf-8">` y viewport. El encabezado es una franja con "DentaFlow" en el turquesa de la marca (`#0f766e`, `marca-700`, contraste AA con blanco). Sigue una tabla de 600 px con estilos en línea y un pie: "Recibiste este correo por un turno o una cuenta en el consultorio. No respondas con datos de salud: este buzón no es un canal clínico."
- **Resumen oculto:** un `preheader` invisible es el que muestra la bandeja de Gmail.
- **Lo que no usa:** imágenes, scripts, `<style>` externos ni fuentes web. Gmail descarta algunos de ellos y el resto delata seguimiento.
- **Plantillas:** las cinco conservan sus textos, asuntos y texto plano. Solo cambia el envoltorio HTML. Los enlaces principales pasan a botones y los secundarios quedan como enlaces subrayados.

### D4. Enlaces en `PropiedadesEnlaces`
- **Métodos nuevos:** `restablecerContrasena(token)` y `aceptarOferta(token)`. Codifican el token con `URLEncoder` (un Base64 URL no cambia) y lo agregan a la base sin barras finales.
- **Uso:** `ServicioDeRecuperacionDeContrasena` y `ServicioDeNotificacionesListaEspera` los usan en lugar de concatenar a mano.
- **Rutas:** `EnlacesDeTurno` no cambia; el token va en la ruta, como pide C-14.

### D5. Número de WhatsApp en el frontend
- **Normalización:** `normalizarNumeroWhatsapp(valor)` en `lib/consultorio.ts` replica `TelefonoWhatsapp`.
  - Quita espacios, guiones, puntos y paréntesis, y detecta el formato internacional (`+` o `00`).
  - Con `54`, aplica las reglas argentinas (con o sin `9`).
  - Sin prefijo internacional, un número que empieza con `54` y tiene 12 o 13 dígitos se toma como internacional. Si no, como nacional, con `0` y `15` opcionales.
  - Otro país con 8 a 15 dígitos se deja tal cual, porque el consultorio puede tener una línea extranjera.
  - Todo lo demás da `null`.
- **Usos:** `whatsappDelConsultorio()` y `enlaceWhatsapp()` la usan. Con `null`, la portada y Aura ocultan el botón (comportamiento de C-25).
- **Panel:** `DialogoDeWhatsapp` muestra "Abrir WhatsApp" solo si `enlace` empieza con `https://wa.me/`.

### D6. Textos prearmados de WhatsApp
- **Revisión:** los textos de la portada, el comprobante, la oferta (C-27) y la plantilla de la agenda (C-21) ya son cordiales y en rioplatense, y no llevan DNI, email ni datos clínicos.
- **El enlace de la agenda:** el mensaje de la agenda lleva `{enlace}`, el de confirmación del turno. Es el canal previsto por C-21 para que el paciente confirme, va solo a su teléfono y no es un secreto del sistema. Se mantiene. Los tokens de recuperación y de oferta nunca van a WhatsApp.
- **Tests:** se agregan para fijar esto.

### D7. Prueba de envío real con GreenMail
- **Dependencia:** `com.icegreen:greenmail-junit5`, solo en el scope de test. Es un servidor SMTP en memoria dentro de la JVM, sin Docker ni red externa.
- **El test:** levanta `ConfiguracionEmail` y `MailSenderAutoConfiguration` en modo `smtp` contra GreenMail, con STARTTLS apagado solo en el test. Envía un `MensajeEmail` y verifica el remitente `DentaFlow <…>`, el destinatario, el asunto, el UTF-8 y las dos partes del cuerpo.

### D8. Comprobante al confirmar la asistencia (ampliación, 2026-12-03)
- **Disparador:** `ServicioDeTurnos` publica `TurnoConfirmadoPorPacienteEvent` solo cuando el estado cambia a `confirmado` y el actor es el paciente. El cambio se decide con la fila del turno bloqueada, así que dos confirmaciones simultáneas mandan un solo correo.
- **Envío:** `ServicioDeComprobanteDeAsistencia` escucha después del commit y envía en `EjecutorDeEmails`. Una falla no toca el turno y deja en el log solo su id.
- **Sin registro en `notificacion`:** no hay migración ni reintentos. Si el envío falla, el turno igual figura confirmado en la pantalla. Alternativa descartada: un tipo nuevo de notificación, que exige cambiar el `CHECK` de la tabla para un correo informativo.
- **Enlaces:** si el paciente confirma con el plazo ya vencido, los enlaces llevan al aviso de D9.
- **Reemplazado en D10:** el servicio pasó a llamarse `ServicioDeCorreosDelTurno` y reintenta las fallas transitorias.

### D9. Aviso de plazo vencido (ampliación, 2026-12-03)
- **Plazo:** sale de `GET /api/publico/reglas-reserva` (C-26). El contrato de `/api/publico/turnos` no cambia; solo el texto del 409 suma el plazo.
- **WhatsApp:** el mensaje lleva la acción y la fecha y hora del turno, para que el consultorio lo ubique. Sin token, prestación ni profesional.
- **Plazo que vence con la pantalla abierta:** ante un 409 el frontend vuelve a pedir el turno y, con `puedeModificar: false`, muestra el aviso.

### D10. Un correo por cada acción sobre el turno (ampliación, 2026-12-03)
- **Disparador:** `ServicioDeTurnos` publica `TurnoReprogramadoEvent` cuando cambia el horario o el profesional. La cancelación usa `TurnoCanceladoEvent`, que ya existía. Al salir de la única vía de escritura de turnos, cubren al paciente y a cualquier pantalla futura del panel, que hoy no tiene cancelar ni reprogramar.
- **Foto del cambio:** el evento lleva el horario nuevo y el anterior. Así, dos reprogramaciones seguidas informan cada una lo suyo aunque el correo se arme después.
- **Entrega:** `EntregaConReintentos` concentra los reintentos de C-14 y la usan la reserva y estos avisos. No hay registro en `notificacion`, porque su clave única admite un solo correo por turno y tipo, y acá hay varias reprogramaciones. Si la API se cae antes de enviar, ese correo se pierde.
- **Lista de espera:** aceptar una oferta crea un turno, así que ahora también manda el correo de la reserva.
- **Carga manual:** se mantiene la decisión P1 de C-12. Un turno cargado por recepción no manda el correo de reserva.
- **Seed de demo:** ya no publica eventos, para no escribirles a pacientes ficticios con SMTP activo.

### D11. Contenido común de los correos del turno (ampliación, 2026-12-03)
- **Estructura:** `CorreoDeTurno` arma la ficha, las acciones, la información útil y el contacto en texto y HTML. Cada plantilla aporta solo lo propio.
- **Horario del consultorio:** `ResumenDeHorarios` une los horarios de los profesionales activos. No hay otro dato que mantener.
- **WhatsApp:** `APP_WHATSAPP_CONSULTORIO`, o `VITE_WHATSAPP_CONSULTORIO` si el backend la recibe.
- **Modo oscuro:** colores explícitos por bloque, sin `<style>`, que Gmail puede descartar.

## UI Mockups

- Design system revision: — (política del proyecto)
- Decision: no (project policy), 2026-12-03
- Mockups: —
- Approval: —
- Preview: —
- Visual verify: —

## Risks / Trade-offs

- **[Riesgo] Una instalación con `APP_MAIL_MODO=smtp` y la configuración incompleta deja de arrancar.** → Es lo buscado (fail-fast). La guía y `.env.example` listan las cinco variables.
- **[Riesgo] Rechazar dominios `.local` puede trabar un SMTP de laboratorio.** → `localhost` se admite como servidor, y el remitente puede ser cualquier dominio no reservado.
- **[Trade-off] GreenMail suma una dependencia de test.** → No llega al artefacto productivo y reemplaza la necesidad de credenciales reales en CI.

## Migration Plan

Sin migraciones Flyway. En despliegue (C-31) hay que definir las cinco variables antes de poner `APP_MAIL_MODO=smtp`. Para volver atrás, alcanza con `APP_MAIL_MODO=simulado`.
