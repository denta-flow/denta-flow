# Correo real (Brevo SMTP) y WhatsApp del consultorio

Guía operativa de C-30. Explica cómo activar el envío real de los correos transaccionales con Brevo, cómo probarlo en desarrollo y en producción, y cómo configurar el WhatsApp del consultorio.

> **Seguridad (Ley 25.326):**
> - Las credenciales SMTP van solo en variables de entorno: el `.env` local, que no se commitea, o el panel de Render. Nunca van en el repositorio, en issues ni en capturas.
> - El backend nunca registra la contraseña SMTP ni el usuario completo.

## Cómo sale un correo

```mermaid
flowchart LR
    A[Reserva, recordatorio, oferta,<br/>recuperación o verificación] --> B[Plantilla con diseño común<br/>DisenoDeEmail]
    B --> C{APP_MAIL_MODO}
    C -- simulado / consola<br/>por defecto --> D[Canal en memoria<br/>sin conexión]
    C -- smtp --> E[Validación al arrancar<br/>SPRING_MAIL_* y APP_MAIL_FROM]
    E --> F[Brevo SMTP<br/>smtp-relay.brevo.com:587]
    F --> G[Bandeja del paciente<br/>DentaFlow &lt;APP_MAIL_FROM&gt;]
```

| `APP_MAIL_MODO` | Qué hace | Cuándo usarlo |
|---|---|---|
| `simulado` (por defecto) | Guarda los correos en memoria, sin conectarse a nada ni escribirlos en el log. Un usuario creado desde el panel queda pendiente de verificar su email (C-32): ver "Probar la verificación en local" en el README | Desarrollo diario, tests y E2E |
| `consola` | Igual que `simulado` (sinónimo) | Si preferís ese nombre en `dev` |
| `smtp` | Envía de verdad por `SPRING_MAIL_*` | Prueba real en desarrollo y producción |

Con `smtp`, la API **no arranca** si falta o es inválida alguna de estas variables. El error nombra todas las variables con problemas, sin mostrar sus valores:

| Variable | Valor para Brevo | Notas |
|---|---|---|
| `SPRING_MAIL_HOST` | `smtp-relay.brevo.com` | Se rechazan los dominios de ejemplo (`smtp.proveedor.example`, `*.example.com`, `*.test`, `*.local`). `localhost` se admite para un SMTP de prueba local. |
| `SPRING_MAIL_PORT` | `587` | STARTTLS, ya activado en `application.yml`. Si la red bloquea el 587, Brevo también atiende en `2525`. |
| `SPRING_MAIL_USERNAME` | El "Login" SMTP de Brevo (algo como `xxxxxx@smtp-brevo.com`) | En el log aparece enmascarado: `***@smtp-brevo.com`. |
| `SPRING_MAIL_PASSWORD` | La "SMTP key" de Brevo (no la contraseña de la cuenta) | Nunca aparece en logs ni en errores. |
| `APP_MAIL_FROM` | El remitente verificado en Brevo, p. ej. `turnos@tu-consultorio.com.ar` | El valor por defecto `turnos@dentaflow.local` no sirve en modo `smtp`. El correo sale como `DentaFlow <APP_MAIL_FROM>`. |
| `APP_BASE_URL` | La URL pública del frontend | Con ella se arman los enlaces de confirmar, cancelar y reprogramar (`/turno/<token>/…`), `/restablecer-contrasena?token=…` y `/lista-espera/aceptar?token=…`. |

### Bloque de referencia para `.env.example`

Valores de ejemplo, sin secretos. Las credenciales reales van solo en el `.env` local o en el panel del proveedor:

```dotenv
# Correo transaccional (C-14, C-30). simulado (por defecto) | consola | smtp. Guía: docs/correo-y-whatsapp.md
APP_MAIL_MODO=simulado
# Brevo SMTP: smtp-relay.brevo.com, puerto 587 con STARTTLS. Usuario = "Login" SMTP; contraseña = "SMTP key".
SPRING_MAIL_HOST=smtp-relay.brevo.com
SPRING_MAIL_PORT=587
SPRING_MAIL_USERNAME=
SPRING_MAIL_PASSWORD=
# Remitente verificado en Brevo; sale como "DentaFlow <APP_MAIL_FROM>". Con APP_MAIL_MODO=smtp no puede ser de ejemplo.
APP_MAIL_FROM=turnos@consultorio.example
# WhatsApp del consultorio para la portada (público, queda en el bundle). Vacío = sin botón flotante.
VITE_WHATSAPP_CONSULTORIO=
```

## 1. Configurar Brevo (una sola vez, el equipo)

1. Crear una cuenta gratuita en Brevo. El plan gratuito permite hasta 300 correos por día, alcanza para la demo.
2. **Verificar el remitente.** En *Senders, Domains & Dedicated IPs* → *Senders*, agregar la dirección que va a usar `APP_MAIL_FROM` y confirmar el correo que manda Brevo.
   - Si el consultorio tiene dominio propio, conviene además autenticar el dominio (*Domains* → DKIM y DMARC). Así los correos no caen en spam en Gmail.
   - Un remitente `@gmail.com` puede funcionar para la demo, pero Gmail lo marca más fácil como sospechoso.
3. **Generar la clave SMTP.** En *SMTP & API* → pestaña *SMTP*:
   - anotar el *SMTP server* (`smtp-relay.brevo.com`), el *Port* (`587`) y el *Login*;
   - crear una *SMTP key* nueva. Se ve una sola vez: copiarla directo al gestor de secretos del equipo.
4. Si la clave se filtra, revocarla en la misma pantalla y generar otra.

## 2. Probar el envío real en desarrollo

1. En el `.env` de la raíz (local, ignorado por git), definir las seis variables. Las credenciales salen del gestor de secretos, nunca del repo:

   ```dotenv
   APP_MAIL_MODO=smtp
   SPRING_MAIL_HOST=smtp-relay.brevo.com
   SPRING_MAIL_PORT=587
   SPRING_MAIL_USERNAME=<login SMTP de Brevo>
   SPRING_MAIL_PASSWORD=<SMTP key de Brevo>
   APP_MAIL_FROM=<remitente verificado>
   APP_BASE_URL=http://localhost:5173
   ```

2. Levantar la API con el perfil `dev`. En PowerShell: `cd backend; ./mvnw spring-boot:run "-Dspring-boot.run.profiles=dev"`.
3. Confirmar en el log una línea como esta:

   ```text
   Email por SMTP: servidor=smtp-relay.brevo.com:587, usuario=***@smtp-brevo.com, remitente=DentaFlow <turnos@tu-consultorio.com.ar>
   ```

   Si en cambio el arranque falla con `Con APP_MAIL_MODO=smtp la configuración del correo está incompleta: …`, corregir las variables que nombra el mensaje.
4. Levantar el frontend (`cd frontend; npm run dev`) y probar cada correo con **una casilla propia de prueba**, nunca con datos de pacientes reales:
   - **Confirmación:** reservar en `/reservar` con tu email. Llega "Reservaste tu turno · DentaFlow", con los botones "Confirmar turno", "Reprogramar turno" y "Cancelar turno".
   - **Comprobante de asistencia:** confirmar ese turno desde el enlace. Llega "Confirmación de asistencia · DentaFlow", con "Reprogramar turno", "Cancelar turno" y el plazo para usarlos. Confirmar otra vez no manda otro correo.
   - **Reprogramación:** cambiar el horario desde el enlace, más de una vez. Cada cambio manda "Turno reprogramado · DentaFlow", con el horario nuevo y el anterior.
   - **Cancelación:** cancelar desde el enlace. Llega "Turno cancelado · DentaFlow", con "Reservar un nuevo turno".
   - **Límite:** desde una misma conexión se admiten 5 acciones (reservar, confirmar, reprogramar o cancelar) cada 10 minutos. La sexta responde que hay que esperar.
   - **Recuperación de contraseña:** en `/recuperar-contrasena`, pedir el enlace para un usuario del panel cuyo email sea tuyo. El botón "Elegir una contraseña nueva" abre `/restablecer-contrasena?token=…` y vale 60 minutos.
   - **Verificación del email (C-32):** crear en `/panel/usuarios` un usuario con una casilla propia. Llega "Verificá tu email en DentaFlow", con el botón "Verificar mi email", que abre `/verificar-email?token=…` y vale 24 horas. Antes de abrirlo, `/ingresar` responde "Tenés que confirmar tu email antes de ingresar"; después, el ingreso funciona. "Reenviar verificación" manda un enlace nuevo y el anterior deja de servir.
   - **Oferta de lista de espera:** anotar un paciente con tu email en `/panel/lista-espera` y cancelar un turno compatible. Llega "Se liberó un turno de …", con el botón "Confirmar y tomar este turno".
   - **Recordatorio:** lo dispara el programador local cada 15 minutos en `dev` (C-18) para los turnos pendientes dentro de la ventana configurada.
5. Revisar en Gmail que:
   - el remitente diga "DentaFlow";
   - los botones abran `APP_BASE_URL`;
   - el pie de privacidad esté presente;
   - el correo se lea bien en el celular.
6. Volver a `APP_MAIL_MODO=simulado` (o borrar la línea) al terminar.

### Si algo falla

El estado de los avisos de turno queda registrado con un motivo, sin datos del destinatario. El comprobante de asistencia y los avisos de reprogramación y cancelación se reintentan hasta tres veces, pero no se registran: si fallan, el log dice, por ejemplo, `turno=<id>: no se pudo enviar el aviso de cancelación`, y el cambio queda guardado.

| Motivo | Causa probable | Qué hacer |
|---|---|---|
| `AUTENTICACION` | Login o SMTP key incorrectos, o clave revocada | Regenerar la SMTP key y actualizar `SPRING_MAIL_PASSWORD` |
| `CONEXION` | Puerto bloqueado o sin salida a internet | Probar `SPRING_MAIL_PORT=2525` o otra red |
| `DESTINATARIO` | Dirección inexistente o rechazada | Revisar el email del paciente |
| Llega a spam | Remitente sin dominio autenticado | Autenticar el dominio en Brevo (DKIM y DMARC) |

## 3. Producción (Render y Vercel, C-31)

1. En Render, en *Environment* del servicio de la API, cargar `APP_MAIL_MODO=smtp`, las cuatro `SPRING_MAIL_*` (con `SPRING_MAIL_PORT=2525`, porque el plan gratuito de Render bloquea el 587), `APP_MAIL_FROM` y `APP_BASE_URL` con la URL de Vercel. Guardar y redesplegar.
2. En los *Logs* de Render, buscar la línea `Email por SMTP: servidor=…`. Si el servicio no arranca, el mensaje nombra las variables que faltan.
3. Hacer una reserva de humo con una casilla del equipo y verificar que llegue la confirmación.
4. Para apagar el envío real sin tocar código, volver a `APP_MAIL_MODO=simulado`.

## 4. WhatsApp del consultorio

DentaFlow no usa la API de WhatsApp Business (RN-NO-04): arma enlaces `https://wa.me/<dígitos>?text=<mensaje>` que la persona abre y envía desde su propio WhatsApp.

| Dónde | Qué abre | Texto |
|---|---|---|
| Portada `/` (botón flotante) y asistente Aura | El chat con el consultorio | "Hola, quiero hacer una consulta sobre un turno." |
| Pie de los correos del turno | El chat con el consultorio | "Hola, quiero hacer una consulta sobre un turno." |
| Comprobante de `/reservar` ("Guardar en WhatsApp") | Elegir un contacto, sin número | Fecha, hora, prestación y profesional del turno |
| `/turno/:token/cancelar` y `/reprogramar` con el plazo vencido | El chat con el consultorio | La acción pedida y la fecha y hora del turno, sin token ni prestación |
| `/panel/agenda` (botón "WhatsApp" de un turno) | El chat con el paciente | La plantilla de *Configuración*, con nombre, fecha, hora, prestación, profesional y el enlace personal de confirmación del turno |
| `/panel/lista-espera` (oferta en curso) | El chat con el paciente | Prestación, horario y vencimiento; avisa que el enlace para aceptar llegó por email |

- **Número del consultorio:** `VITE_WHATSAPP_CONSULTORIO`, en el `.env` del frontend o en las variables de Vercel. Es público: queda en el bundle. Se acepta con `+`, `00`, espacios, guiones, puntos o paréntesis. También en formato nacional argentino: `011 15 5555-0000` se convierte en `5491155550000`. Si está vacío o no es un número válido, la portada oculta el botón sin errores.
- **Número en los correos:** `APP_WHATSAPP_CONSULTORIO`, en las variables de la API (en Render, en *Environment*). Solo números argentinos.
- **Vercel:** las variables `VITE_*` se leen al construir. Después de cambiarla, hay que redesplegar.
- **Teléfono del paciente:** el backend lo normaliza al formato `549` + área + número. Si no es un celular argentino utilizable, el panel muestra el mensaje para copiarlo y avisa que no hay teléfono válido. El panel solo abre enlaces que empiezan con `https://wa.me/`.
- **Privacidad:**
  - Ningún texto de WhatsApp lleva DNI, email, datos de la historia clínica, credenciales ni los tokens de recuperación o de oferta.
  - El único enlace personal es el de confirmación del turno en el mensaje de la agenda, que va solo al teléfono del paciente.
  - Los logs no registran teléfonos, mensajes ni enlaces.

**Prueba rápida:**
1. Con `VITE_WHATSAPP_CONSULTORIO` definido, abrir `/` y tocar "Escribinos por WhatsApp": se abre el chat con el número normalizado.
2. En `/panel/agenda`, abrir "WhatsApp" en un turno de un paciente de prueba con tu celular y verificar el texto antes de enviarlo.
