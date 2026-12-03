## 1. Correo: modo y validación SMTP (backend)

- [x] 1.1 Rojo: `ValidadorDeConfiguracionSmtpTest`. Casos: configuración completa, faltan usuario y contraseña, puerto inválido, servidor y remitente de ejemplo, y mensaje sin secretos. En `PropiedadesEmailTest`: modo `consola`, modo desconocido y log de arranque enmascarado.
- [x] 1.2 Verde: `ModoEnvio.CONSOLA`, `ValidadorDeConfiguracionSmtp` y `ConfiguracionEmail`, con el bean simulado para todo modo distinto de `smtp` y el log de arranque sin credenciales.
- [x] 1.3 Rojo y verde: envío real a un SMTP en memoria con GreenMail (`EnvioSmtpRealTest`): remitente `DentaFlow <…>`, destinatario, asunto y partes de texto y HTML.

## 2. Correo: diseño común y enlaces (backend)

- [x] 2.1 Rojo: `DisenoDeEmailTest` y casos nuevos en los tests de las cinco plantillas (documento completo, `lang="es"`, botones con el enlace, sin `<script>` ni recursos externos, escapado). Además, tests de `PropiedadesEnlaces` para los enlaces de recuperación y de oferta (barra final y token codificado).
- [x] 2.2 Verde: `DisenoDeEmail`, las cinco plantillas migradas sin cambiar textos ni asuntos, y `PropiedadesEnlaces.restablecerContrasena` y `aceptarOferta`, usados por `ServicioDeRecuperacionDeContrasena` y `ServicioDeNotificacionesListaEspera`.

## 3. WhatsApp (backend y frontend)

- [x] 3.1 Rojo: `consultorio.test.ts` (normalización con `+`, `00`, espacios, guiones y paréntesis, formato nacional, inválidos y vacío, y codificación del texto), portada con número nacional e inválido, diálogo con un enlace que no es `wa.me` y comprobante sin token. En el backend, el texto de la oferta sin token ni enlace de aceptación.
- [x] 3.2 Verde: `normalizarNumeroWhatsapp`, usada por `whatsappDelConsultorio` y `enlaceWhatsapp`, y `DialogoDeWhatsapp` aceptando solo `https://wa.me/`.

## 4. Documentación

- [x] 4.1 `docs/correo-y-whatsapp.md`: Brevo SMTP paso a paso, pruebas en desarrollo y en producción, y WhatsApp del consultorio.
- [x] 4.2 Variables de Brevo (`smtp-relay.brevo.com`, `587`, `APP_MAIL_MODO`, `APP_MAIL_FROM`) y `VITE_WHATSAPP_CONSULTORIO` en `knowledge-base/08_arquitectura_propuesta.md` §Variables de entorno, `docs/despliegue.md` y un bloque de referencia para `.env.example` en `docs/correo-y-whatsapp.md`. El `.env.example` de la raíz se actualiza a mano, porque la configuración de permisos impide al agente leerlo o editarlo (decisión de quien pidió el change, 2026-12-03).

## 5. Verificación y cierre

- [x] 5.1 `./mvnw verify` (H2) y `./mvnw verify -Pit-mysql` (MySQL 8), de a uno.
- [x] 5.2 `npm run lint`, `npm test` y `npm run build`.
- [x] 5.3 `openspec validate --all --strict`.
- [x] 5.4 Evidencia en `evidencia/` (rojo de TDD y verificación final), `CHANGES.md` con C-30 en `[x]` y `CLAUDE.md` actualizado.

## 6. Ampliación antes del PR (2026-12-03)

- [x] 6.1 Rojo y verde: comprobante por correo al confirmar la asistencia (`PlantillaConfirmacionDeAsistenciaTest` y `ComprobanteDeAsistenciaPorEmailTest` con GreenMail: un solo correo, falla del proveedor y confirmación del personal).
- [x] 6.2 Rojo y verde: aviso de plazo vencido con las horas configuradas y botón de WhatsApp en `/turno/:token/cancelar` y `/turno/:token/reprogramar`.
- [x] 6.3 Specs (`correo-transaccional`, `gestion-turnos-paciente`), guía, evidencia y verificación completa.

## 7. Un correo por cada acción sobre el turno (2026-12-03)

- [x] 7.1 Rojo y verde: `CorreosDelCicloDelTurnoTest` con GreenMail (reservar, confirmar, reprogramar dos veces y cancelar; pedidos repetidos, cambios del personal y proveedor caído).
- [x] 7.2 Plantillas con ficha completa, información útil y contacto (`CorreosDelTurnoTest`, `ResumenDeHorariosTest`, `PropiedadesConsultorioTest`).
- [x] 7.3 Specs, guía, evidencia y verificación completa.
