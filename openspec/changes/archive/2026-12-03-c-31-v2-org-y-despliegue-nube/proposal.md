# Proposal — C-31 `v2-org-y-despliegue-nube`

## Why

DentaFlow tiene el perfil `prod`, el Dockerfile de Render y la configuración de Vercel desde C-19, pero nadie puede desplegarlo hoy siguiendo la guía: el plan gratuito de Render bloquea el puerto SMTP 587 que usa la guía, y Aiven dejó de ofrecer MySQL gratuito el 2026-11-06. Además, el README no refleja la v2 y la organización de GitHub no tiene portada. C-31 (`CHANGES.md`, oleada 15, governance MEDIO) deja el despliegue listo para que el equipo solo cree las cuentas y cargue los valores.

## What Changes

- **Blueprint de Render:** `render.yaml` con el servicio de la API, sin secretos.
- **CORS:** `APP_CORS_ORIGINS` (opcional) suma orígenes al de `APP_BASE_URL`.
- **Pruebas de configuración:** el perfil `prod` arranca con todas las variables de la nube, `/actuator/health` responde sin detalles y las rutas de la SPA no dan 404 en Vercel.
- **Pruebas `it-mysql` sin correos reales:** ese perfil fuerza el canal simulado. Antes tomaba `APP_MAIL_MODO=smtp` del `.env` local.
- **Documentación:** guía `docs/despliegue-nube-paso-a-paso.md`, portada de la organización y `README.md` de la v2.

No cambian los endpoints, el esquema ni las respuestas de la API.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities
- `configuracion-entorno`: variables de la nube en `prod`, blueprint sin secretos y pruebas sin correos reales.
- `autorizacion-por-rol`: orígenes adicionales del frontend.

## Impact

- Backend: `application.yml`, `application-it-mysql.yml`, `Dockerfile` y tests.
- Raíz: `render.yaml`. Frontend: solo el test de `vercel.json`.
- Crear las cuentas, cargar los secretos y verificar la URL pública queda a cargo del equipo. Esas tareas siguen abiertas en C-19 (3.2, 3.3, 3.5, 6.6 y 7.1).
