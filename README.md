<div align="center">

<img src="frontend/public/logo-dentaflow.png" alt="Logo de DentaFlow" width="120">

# DentaFlow

**Turnos online para consultorios odontológicos chicos de Argentina, con una sola sede.**<br>
El paciente reserva desde el celular y el consultorio organiza su agenda sin superponer profesionales ni sillones.

[![Demo en vivo](https://img.shields.io/badge/demo-en%20vivo-0F766E?style=for-the-badge&logo=vercel&logoColor=white)](https://dentaflow-sonrisa.vercel.app)
[![CI](https://github.com/denta-flow/denta-flow/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/denta-flow/denta-flow/actions/workflows/ci.yml)

[![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot 3](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![MySQL 8](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)](https://dev.mysql.com/)
[![Flyway](https://img.shields.io/badge/Flyway-migraciones-CC0200?logo=flyway&logoColor=white)](https://flywaydb.org/)

[**Probar la demo**](https://dentaflow-sonrisa.vercel.app) · [Guía interactiva](https://dentaflow-sonrisa.vercel.app/manual) · [Desplegar tu instancia](docs/despliegue-nube-paso-a-paso.md) · [Arquitectura](knowledge-base/08_arquitectura_propuesta.md)

</div>

---

> [!NOTE]
> **Demo pública:** [dentaflow-sonrisa.vercel.app](https://dentaflow-sonrisa.vercel.app), desplegada en **Vercel** (frontend), **Render** (API) y **Aiven** (MySQL 8). Los datos son ficticios. La API del plan gratuito de Render se duerme sin uso: la primera carga puede tardar alrededor de un minuto. Para levantar tu propia instancia, seguí la [guía de despliegue](docs/despliegue-nube-paso-a-paso.md).

## ✨ Qué incluye

| | Funcionalidad | Detalle |
|---|---|---|
| 📅 | **Reserva online** | Sin cuenta. Confirmación, reprogramación y cancelación desde el correo. |
| 🗂️ | **Agenda del consultorio** | Vistas por día y semana, sobreturnos, asistencia, lista de espera, ausentismo y auditoría de cada cambio. |
| 🔒 | **Sin superposiciones** | Bloqueo transaccional del profesional y después del sillón, verificado contra MySQL 8 real. |
| 🩺 | **Historia clínica odontológica** | Acceso por rol, autoría y versiones anteriores de cada corrección (Ley 26.529). |
| ✉️ | **Correos por SMTP** | Un correo en cada paso del turno, recordatorios automáticos y segundo aviso si el turno sigue sin confirmar. |
| 💬 | **WhatsApp** | Mensajes prearmados que la persona revisa y envía. |
| 🤖 | **Aura** | Asistente virtual por reglas, sin modelo de lenguaje. No guarda ni envía lo que se escribe. |
| 📖 | **Guía interactiva** | Un recorrido por rol en [`/manual`](https://dentaflow-sonrisa.vercel.app/manual). |
| 🔑 | **Acceso del personal** | Ingreso con JWT, verificación del email, recuperación de contraseña y solicitud de acceso. |
| 🎨 | **Identidad visual propia** | Modo claro y oscuro, mobile-first y WCAG 2.1 AA. |

| Rol | Qué hace |
|---|---|
| **Paciente** | Reserva y gestiona su turno, sin cuenta |
| **Recepción** | Gestiona turnos, pacientes y lista de espera, sin acceso a la historia clínica |
| **Profesional** | Ve su agenda y registra la historia clínica de los pacientes que atendió |
| **Administrador** | Configura el consultorio, los horarios y los usuarios, y consulta el ausentismo y la auditoría |

## 🏗️ Arquitectura

```mermaid
flowchart LR
    N[Navegador] --> F[Frontend<br/>React + Vite<br/>Vercel]
    F -->|REST + JWT| A[API<br/>Spring Boot 3<br/>Render]
    A --> M[(MySQL 8<br/>Aiven)]
    A --> S[Correo SMTP<br/>Brevo]
    C[cron-job.org] -->|POST /api/tareas/recordatorios<br/>X-Tarea-Token| A
```

| Capa | Tecnología |
|---|---|
| **Frontend** | React 19, Vite, TypeScript `strict`, React Router, TanStack Query, React Hook Form + Zod, Tailwind CSS 4 |
| **Backend** | Java 21, Spring Boot 3.5 (Web, Security, Data JPA, Validation, Mail), Maven Wrapper, springdoc-openapi |
| **Datos** | MySQL 8 (InnoDB) con migraciones Flyway; H2 `MODE=MySQL` en las pruebas |
| **Calidad** | JUnit 5, Mockito, MockMvc, Vitest, Testing Library, Playwright y GitHub Actions |
| **Nube** | Vercel, Render (Docker), Aiven, Brevo y cron-job.org |

```text
backend/          API Java 21 + Spring Boot 3 (Maven Wrapper), MySQL 8 + Flyway
frontend/         SPA React + Vite + TypeScript, Tailwind, TanStack Query; E2E con Playwright
docs/             guías de despliegue, correo y WhatsApp, demo local, discovery y trabajo en equipo
knowledge-base/   dominio, reglas de negocio y decisiones
openspec/         especificaciones vigentes y changes archivados
scripts/          demo local de respaldo (PowerShell)
render.yaml       Blueprint de Render para la API
```

## 📚 Documentación

| Tema | Documento |
|---|---|
| Desplegar en la nube | [docs/despliegue-nube-paso-a-paso.md](docs/despliegue-nube-paso-a-paso.md) |
| Correo y WhatsApp | [docs/correo-y-whatsapp.md](docs/correo-y-whatsapp.md) |
| Demo local de respaldo | [docs/demo.md](docs/demo.md) |
| Arquitectura y decisiones | [08 — Arquitectura](knowledge-base/08_arquitectura_propuesta.md) y [09 — Decisiones](knowledge-base/09_decisiones_y_supuestos.md) |
| Reglas de negocio | [05 — Reglas de negocio](knowledge-base/05_reglas_de_negocio.md) |
| Roadmap y equipo | [CHANGES.md](CHANGES.md) y [docs/plan-trabajo-equipo.md](docs/plan-trabajo-equipo.md) |
| Reglas del proyecto | [CLAUDE.md](CLAUDE.md) |
| API (en local) | <http://localhost:8080/swagger-ui.html> |

## 🚀 Inicio rápido (local)

### Requisitos

| Herramienta | Versión | Notas |
|---|---|---|
| Java (JDK) | 21 | Por ejemplo Temurin 21. **No hace falta instalar Maven**: se usa `./mvnw`. |
| Node.js | 22 o superior | Incluye npm. |
| MySQL | 8.0, nativo | Instalado como servicio (en Windows, `MySQL80`). **Sin Docker** (DD-09). |

### 1. Base de datos (una sola vez)

Abrí una consola de MySQL como `root`. En Windows, si `mysql` no está en el `PATH`:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p
```

Creá la base y el usuario de la aplicación (elegí tu propia contraseña):

```sql
CREATE DATABASE dentaflow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'dentaflow'@'localhost' IDENTIFIED BY 'tu-contraseña';
GRANT ALL PRIVILEGES ON dentaflow.* TO 'dentaflow'@'localhost';
FLUSH PRIVILEGES;
```

Las tablas las crea Flyway al arrancar (`backend/src/main/resources/db/migration/`); nunca se crean a mano.

### 2. Variables de entorno

```bash
cp .env.example .env                    # raíz: backend
cp frontend/.env.example frontend/.env  # frontend: VITE_API_BASE_URL
```

Completá en `.env` al menos `SPRING_DATASOURCE_PASSWORD` con la contraseña del paso 1. Los perfiles `dev` e `it-mysql` leen el `.env` de la raíz; una variable de entorno definida en la consola tiene prioridad sobre el archivo.

> [!WARNING]
> Los archivos `.env` están ignorados por Git: **nunca commitees secretos ni datos personales reales** (Ley 25.326).

### 3. Backend (perfil `dev`)

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

En Windows (PowerShell o cmd) usá `.\mvnw.cmd` en lugar de `./mvnw`.

| Qué | URL |
|---|---|
| Estado de salud | <http://localhost:8080/actuator/health> → `{"status":"UP"}` |
| Documentación de la API | <http://localhost:8080/swagger-ui.html> |

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Abrí <http://localhost:5173>: muestra la página inicial de DentaFlow.

### 5. Demo local de respaldo

Desde la raíz del repo:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\demo-local.ps1
```

El guion, el checklist y la solución de problemas están en [docs/demo.md](docs/demo.md).

## ✉️ Verificación del email del personal

Los usuarios del panel (administrador, recepción y profesional) tienen que confirmar su email antes de ingresar. Los pacientes siguen reservando sin cuenta.

- **Cuándo se pide:** al crear un usuario desde `/panel/usuarios`, al aprobar una solicitud de acceso y al cambiar el email de un usuario. Llega un correo con el enlace `<APP_BASE_URL>/verificar-email?token=…`, que vence a las 24 horas y sirve una sola vez.
- **Ingreso:** con la contraseña correcta y el email sin confirmar, `/ingresar` muestra "Tenés que confirmar tu email antes de ingresar" (la API responde `403`). Con una contraseña incorrecta sigue el mensaje genérico (`401`).
- **Reenvío:** el administrador ve "Pendiente de verificación" en la gestión de usuarios y puede usar "Reenviar verificación". Restablecer la contraseña con "¿Olvidaste tu contraseña?" también confirma el email.
- **Ya verificados:** los usuarios que existían antes de la migración `V032_1`, el administrador inicial (`APP_ADMIN_EMAIL`) y el profesional de demostración del seed.

### Probar la verificación en local

Con el correo en modo simulado (`APP_MAIL_MODO=simulado`, el valor por defecto), el correo queda en memoria y no sale, así que un usuario creado desde el panel queda **pendiente** y no puede ingresar. Hay tres formas de probarlo:

1. **Con el correo real:** poné `APP_MAIL_MODO=smtp` y las variables `SPRING_MAIL_*` y `APP_MAIL_FROM` en el `.env` ([guía de correo](docs/correo-y-whatsapp.md#2-probar-el-envío-real-en-desarrollo)), creá el usuario con una casilla propia y abrí el enlace del correo.
2. **Sin correo:** ingresá con los usuarios del seed (administrador inicial y profesional de demostración), que nacen verificados.
3. **Solo en tu base local de desarrollo:** marcá el usuario como verificado a mano. Nunca lo hagas en producción.

   ```sql
   UPDATE usuario SET email_verificado = TRUE, token_verificacion_email = NULL, token_verificacion_expira_en = NULL
   WHERE email = 'recepcion-de-prueba@example.com';
   ```

## ⏰ Recordatorios automáticos

`POST /api/tareas/recordatorios` envía el recordatorio a los turnos `pendiente` que empiezan dentro de `recordatorio-horas-antes` (24 h por defecto, se cambia en Configuración) y después el segundo aviso a los que siguen sin confirmar. Solo acepta el header `X-Tarea-Token` igual a `APP_TAREAS_TOKEN` (32 caracteres o más); sin el header, con otro valor o sin la variable, responde `401`.

- **En `dev`:** se ejecuta sola cada 15 minutos (con el correo simulado, salvo `APP_MAIL_MODO=smtp`).
- **En producción:** la llama [cron-job.org](https://cron-job.org) cada 15 minutos ([guía de despliegue](docs/despliegue-nube-paso-a-paso.md#4-recordatorios-automáticos), paso 4).
- **Idempotente:** se puede llamar las veces que quieras, incluso a la vez; un turno recibe un solo recordatorio y un solo segundo aviso.

Para dispararla a mano en local, definí `APP_TAREAS_TOKEN` en el `.env` y:

```powershell
curl.exe -X POST -H "X-Tarea-Token: <APP_TAREAS_TOKEN>" http://localhost:8080/api/tareas/recordatorios
```

Responde un resumen sin datos personales:

```json
{"seleccionados":0,"enviados":0,"fallidos":0,"omitidos":0,"reintentos":{"seleccionados":0,"enviados":0,"fallidos":0,"omitidos":0}}
```

## 🧪 Pruebas

| Comando | Qué corre | Necesita |
|---|---|---|
| `cd backend && ./mvnw verify` | Todas las pruebas del backend sobre H2 en memoria (`MODE=MySQL`, perfil `test`), sin las marcadas `@Tag("mysql")` | Nada externo |
| `cd backend && ./mvnw verify -Pit-mysql` | Solo las pruebas `@Tag("mysql")` (conexión, UTC y concurrencia) contra MySQL 8 real | La base del paso 1 y el `.env` |
| `cd frontend && npm run lint` | oxlint (prohibido `any`) | — |
| `cd frontend && npm test` | Vitest + Testing Library | — |
| `cd frontend && npm run build` | Chequeo de tipos (`strict`) y build de producción | — |
| `cd frontend && npm run e2e` | Playwright sobre los flujos principales | Backend y frontend levantados |

Un test de concurrencia solo cuenta como verificado con `-Pit-mysql` (DD-09). [CI](.github/workflows/ci.yml) corre cuatro jobs (`backend`, `it-mysql`, `frontend` y `e2e`) en cada push y en cada PR a `main`, siempre sin contenedores.

## 🤝 Flujo de trabajo

Una rama por change de `CHANGES.md` (`feat/C-XX-nombre-corto`), TDD estricto, Conventional Commits en castellano y PR a `main`. El detalle está en [CLAUDE.md](CLAUDE.md) y en [docs/plan-trabajo-equipo.md](docs/plan-trabajo-equipo.md).

---

<div align="center">

**Equipo:** Florencia, Bruno, Jessica y Renzo · Trabajo final de Desarrollo de Software, UTN · 2026

</div>
