# Design — C-31 `v2-org-y-despliegue-nube`

## Context

C-19 dejó `application-prod.yml`, `backend/Dockerfile` (DD-13) y `frontend/vercel.json`. La API no depende de un proveedor de MySQL en particular: solo necesita MySQL 8 y una URL JDBC.

## Goals / Non-Goals

**Goals:** que el despliegue se pueda hacer siguiendo una sola guía y que los errores de configuración aparezcan en las pruebas.

**Non-Goals:** crear cuentas, cargar secretos o publicar la URL; cambiar de motor de base; enviar correos por la API HTTP de Brevo.

## Decisions

### D1. Base de datos: MySQL 8 en Aiven, con la prueba de 30 días
Aiven no permite crear servicios MySQL gratuitos desde el 2026-11-06 y borra los existentes el 2026-12-21. La guía usa la prueba de 30 días, que no pide tarjeta, y después el plan Developer (5 USD por mes).
- **Alternativa:** TiDB Cloud Starter es gratuito y compatible con el protocolo de MySQL, pero no es InnoDB. El anti-solapamiento depende de sus bloqueos (DD-09), así que solo se puede usar si pasa `it-mysql`. No se probó.
- **Descartada:** PostgreSQL gratuito de Aiven, porque implica cambiar de motor.

### D2. SMTP por el puerto 2525
Render gratuito bloquea la salida por los puertos 25, 465 y 587. Brevo atiende en 2525 con STARTTLS. Se comprobó TLS 1.3 con certificado válido, sin credenciales.

### D3. `APP_CORS_ORIGINS` se suma a `APP_BASE_URL`
`app.cors.origenes-permitidos` une las dos variables y la configuración ya descarta los valores vacíos. Dejar `APP_CORS_ORIGINS` vacía en Render no deja afuera al frontend.

### D4. `serverTimezone` en la URL JDBC
La URL lleva `serverTimezone=America/Argentina/Buenos_Aires`. No cambia cómo se guardan los turnos: Hibernate escribe en UTC (`hibernate.jdbc.time_zone`). Se verificó con las pruebas de ida y vuelta en MySQL real y la JVM en UTC, como en Render.

### D5. Blueprint con `sync: false`
`render.yaml` nombra todas las variables. Los valores secretos se cargan en el panel (`sync: false`) y Render genera `AUTH_SECRET` y `APP_TAREAS_TOKEN`.

### D6. `it-mysql` con correo simulado y síncrono
El perfil importa el `.env` local. Con SMTP activo, las pruebas enviaban correos a direcciones ficticias. Además, el envío en otro hilo podía grabar una notificación durante la limpieza y romper el borrado por clave foránea.

## Risks / Trade-offs

- **Memoria de 512 MB:** el heap puede llegar al 75%, y la JVM usa memoria fuera del heap. Ver la medición en `evidencia/verificacion-final.txt`.
- **Arranque en frío:** la API gratuita se suspende después de 15 minutos sin tráfico. El cron de recordatorios la despierta.

## UI Mockups

Decision: no (no UI) (2026-12-03)
