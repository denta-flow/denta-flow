# Desplegar DentaFlow en la nube, paso a paso

Al terminar vas a tener DentaFlow en una URL pública, con correos reales. Necesitás una cuenta en GitHub, [Aiven](https://aiven.io), [Render](https://render.com), [Vercel](https://vercel.com) y [Brevo](https://www.brevo.com).

```mermaid
flowchart LR
    N[Navegador] --> V[Vercel<br/>frontend]
    N --> R[Render<br/>API]
    R --> A[(Aiven<br/>MySQL 8)]
    R --> B[Brevo<br/>correo]
    C[cron-job.org] -->|cada 15 min| R
```

> **Costo (revisado el 2026-12-03).** Vercel, Render y Brevo tienen plan gratuito. Aiven [ya no ofrece MySQL gratuito](https://aiven.io/docs/products/mysql/concepts/mysql-free-tier): no se pueden crear servicios desde el 6/11/2026 y los existentes se borran el 21/12/2026. Para la demo alcanza la prueba de 30 días, que no pide tarjeta. Después, el plan Developer cuesta 5 USD por mes.

**Secretos:** las contraseñas y claves se cargan solo en el panel de cada plataforma. Nunca en el repositorio, un PR o un chat.

## 1. Base de datos en Aiven

1. Creá un servicio **MySQL** con los créditos de la prueba, en una región del este de Estados Unidos si podés elegir.
2. Cuando esté en *Running*, copiá de *Connection information* el **Host**, el **Port**, el **User** y el **Password**.
3. Armá la URL JDBC. No uses la *Service URI* de Aiven, que tiene otro formato e incluye la contraseña:

   ```text
   jdbc:mysql://<host>:<puerto>/defaultdb?sslMode=REQUIRED&serverTimezone=America/Argentina/Buenos_Aires
   ```

Las tablas las crea la API al arrancar.

## 2. API en Render

1. En Brevo, verificá el remitente y generá la clave SMTP ([guía de correo](correo-y-whatsapp.md), paso 1).
2. En Render, elegí **New → Web Service** y el repositorio `denta-flow/denta-flow`:

   | Campo | Valor |
   |---|---|
   | Branch | `main` |
   | Region | Virginia (US East) |
   | Root Directory | `backend` |
   | Runtime / Language | Docker |
   | Instance Type | Free |
   | Health Check Path | `/actuator/health` |

3. Cargá las variables de entorno:

   | Variable | Valor |
   |---|---|
   | `SPRING_DATASOURCE_URL` | La URL JDBC del paso 1 |
   | `SPRING_DATASOURCE_USERNAME` | El usuario de Aiven |
   | `SPRING_DATASOURCE_PASSWORD` | La contraseña de Aiven |
   | `AUTH_SECRET` | Una clave nueva de 32 caracteres o más (botón *Generate*) |
   | `APP_ADMIN_EMAIL` | El email del primer administrador |
   | `APP_ADMIN_PASSWORD` | Su contraseña, de 8 a 72 caracteres |
   | `APP_BASE_URL` | `https://<proyecto>.vercel.app`. Poné el nombre que vas a usar en Vercel; se corrige en el paso 3 |
   | `APP_CORS_ORIGINS` | Opcional: otros orígenes del frontend, separados por comas |
   | `APP_SEED_DEMO` | `true` solo para el primer arranque de una demo; si no, `false` |
   | `APP_MAIL_MODO` | `smtp` |
   | `SPRING_MAIL_HOST` | `smtp-relay.brevo.com` |
   | `SPRING_MAIL_PORT` | `2525` |
   | `SPRING_MAIL_USERNAME` | El *Login* SMTP de Brevo |
   | `SPRING_MAIL_PASSWORD` | La *SMTP key* de Brevo |
   | `APP_MAIL_FROM` | El remitente verificado en Brevo |
   | `APP_WHATSAPP_CONSULTORIO` | Opcional: número para el pie de los correos |
   | `APP_TAREAS_TOKEN` | Otra clave de 32 caracteres o más (*Generate*) |

   - **Puerto 2525:** el plan gratuito de Render [bloquea el 25, el 465 y el 587](https://render.com/docs/free). Si el firewall bloquea las conexiones salientes al `587`, configurá `SPRING_MAIL_PORT=2525`: es el puerto alternativo oficial de Brevo y usa STARTTLS igual que el `587`.
   - **Datos de demostración:** después del primer arranque, pasá `APP_SEED_DEMO` a `false`. Con `true`, cada reinicio desactiva los profesionales, sillones y prestaciones que no son de la demo.
4. Elegí **Deploy** y abrí `https://<api>.onrender.com/actuator/health`. Tiene que responder `{"status":"UP"}`.

**Alternativa:** **New → Blueprint** lee [`render.yaml`](../render.yaml), completa los campos y te pide solo los valores que faltan.

## 3. Frontend en Vercel

1. Elegí **Add New → Project** y el mismo repositorio, con **Root Directory** `frontend`. Vercel detecta Vite.
2. Cargá las variables. Son públicas, porque quedan en el código del sitio:

   | Variable | Valor |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<api>.onrender.com`, sin barra final |
   | `VITE_WHATSAPP_CONSULTORIO` | El número del consultorio, p. ej. `5491155550000`. Vacío oculta el botón |

3. Elegí **Deploy** y copiá la URL pública.
4. Si no coincide con `APP_BASE_URL`, corregila en Render y volvé a desplegar la API. De esa variable dependen el ingreso desde el navegador y los enlaces de los correos.

Si después cambiás una variable `VITE_*`, volvé a desplegar el frontend para que se aplique.

## 4. Recordatorios automáticos

La API no envía recordatorios sola en `prod`: los dispara un cron externo con `POST /api/tareas/recordatorios`. Cada llamada envía los recordatorios y los segundos avisos pendientes. Es idempotente: un turno recibe un solo recordatorio y un solo segundo aviso, aunque el cron llame varias veces o reintente.

1. En Render, confirmá que `APP_TAREAS_TOKEN` tenga 32 caracteres o más. Sin ese valor, la API arranca igual pero el endpoint responde `401` a todo.
2. En [cron-job.org](https://cron-job.org), elegí **Create cronjob**:

   | Campo | Valor |
   |---|---|
   | URL | `https://<api>.onrender.com/api/tareas/recordatorios` |
   | Execution schedule | Cada 15 minutos |
   | Advanced → Request method | `POST` |
   | Advanced → Headers | Clave `X-Tarea-Token`, con el valor de `APP_TAREAS_TOKEN` |

3. Guardá y elegí **Test run**. Tiene que responder `200` con un resumen sin datos personales, por ejemplo `{"seleccionados":0,"enviados":0,"fallidos":0,"omitidos":0,"reintentos":{…}}`. Un `401` indica que el header falta o no coincide con `APP_TAREAS_TOKEN`.

- **API dormida:** el plan gratuito de Render duerme la API sin uso y despertarla tarda más que el tiempo de espera de cron-job.org. La primera llamada puede fallar por tiempo; la siguiente procesa lo pendiente sin duplicar correos.
- **Correos que fallan:** si el SMTP falla, el aviso queda como fallido y, si el error es transitorio, se reintenta en las llamadas siguientes hasta un máximo de intentos. Revisá el puerto (`2525`) y la clave de Brevo en el [paso 2](#2-api-en-render).

## 5. Portada de la organización en GitHub

1. En la organización `denta-flow`, creá un repositorio **público** llamado `.github`.
2. Creá el archivo `profile/README.md` y pegá el contenido de [`github-org-profile-README.md`](github-org-profile-README.md).
3. La plantilla ya enlaza la demo pública (`https://dentaflow-sonrisa.vercel.app`); si desplegás tu propia instancia, cambiá ese enlace por tu URL de Vercel. La portada aparece en `github.com/denta-flow`.

Si `denta-flow/denta-flow` es privado, sus enlaces solo funcionan para los miembros.

## 6. Verificar

- [ ] `/actuator/health` de la API responde `{"status":"UP"}`.
- [ ] El administrador ingresa en `/ingresar` con `APP_ADMIN_EMAIL`.
- [ ] Recargar `/reservar`, `/manual` y `/panel/agenda` no da 404.
- [ ] Una reserva en `/reservar`, con una casilla del equipo, termina en el comprobante.
- [ ] Llega el correo "Reservaste tu turno · DentaFlow" y sus botones abren el sitio público.
- [ ] El turno aparece en la agenda del panel.
- [ ] La tarea de cron-job.org responde `200`.

**Antes de una presentación**, abrí `/actuator/health` unos minutos antes. Sin tráfico durante 15 minutos, la API se duerme y tarda cerca de un minuto en despertar.

## Si algo falla

| Síntoma | Causa probable | Solución |
|---|---|---|
| La API no arranca | Falta una variable o es inválida | El log de Render la nombra, sin mostrar valores |
| `Communications link failure` | Host o puerto mal copiados, o servicio de Aiven apagado | Revisá `SPRING_DATASOURCE_URL` y el estado en Aiven |
| El sitio carga pero no trae datos | `APP_BASE_URL` no coincide con la URL de Vercel | Corregila en Render y redesplegá |
| No llegan los correos | Puerto bloqueado o credenciales de Brevo | Usá `2525` y revisá [los errores de correo](correo-y-whatsapp.md) |
| Render informa *Out of memory* | La API superó los 512 MB | Bajá `MaxRAMPercentage` en `backend/Dockerfile` o usá un plan mayor |

**Volver atrás:** Render y Vercel permiten restaurar un despliegue anterior desde su panel. Las migraciones de la base no se deshacen.
