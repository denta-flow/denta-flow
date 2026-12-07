# DentaFlow

<img src="frontend/public/logo-dentaflow.png" alt="Logo de DentaFlow" width="120">

Sistema de turnos online para consultorios odontológicos chicos de Argentina, con una sola sede. El paciente reserva desde el celular y el consultorio organiza su agenda sin superponer profesionales ni sillones. Trabajo final de Desarrollo de Software (UTN).

**Demo pública:** [dentaflow-sonrisa.vercel.app](https://dentaflow-sonrisa.vercel.app) (desplegada en Vercel, Render y Aiven; para levantar tu propia instancia seguí la [guía de despliegue](docs/despliegue-nube-paso-a-paso.md)).

## Qué incluye

- **Reserva online** sin cuenta, con confirmación, reprogramación y cancelación desde el correo.
- **Agenda del consultorio** con sobreturnos, asistencia, lista de espera, ausentismo y auditoría.
- **Historia clínica odontológica** con acceso por rol y versiones anteriores de cada corrección.
- **Correos por SMTP** en cada paso del turno y recordatorios automáticos.
- **WhatsApp** con mensajes prearmados, que la persona revisa y envía.
- **Aura**, una asistente virtual por reglas, sin modelo de lenguaje. No guarda ni envía lo que se escribe.
- **Guía interactiva** para cada rol en `/manual`.
- **Identidad visual propia**, con modo claro y oscuro.

| Rol | Qué hace |
|---|---|
| Paciente | Reserva y gestiona su turno, sin cuenta |
| Recepción | Gestiona turnos, pacientes y lista de espera, sin acceso a la historia clínica |
| Profesional | Ve su agenda y registra la historia clínica de los pacientes que atendió |
| Administrador | Configura el consultorio y los usuarios, y consulta la auditoría |

## Arquitectura

```mermaid
flowchart LR
    N[Navegador] --> F[Frontend<br/>React + Vite]
    F -->|REST + JWT| A[API<br/>Spring Boot 3]
    A --> M[(MySQL 8)]
    A --> S[Correo SMTP]
    C[Cron externo] --> A
```

```
backend/          API Java 21 + Spring Boot 3 (Maven Wrapper), MySQL 8 + Flyway
frontend/         SPA React + Vite + TypeScript, Tailwind, TanStack Query
docs/             guías de despliegue, correo, demo y trabajo en equipo
knowledge-base/   dominio, reglas de negocio y decisiones
openspec/         especificaciones y changes
```

## Documentación

| Tema | Documento |
|---|---|
| Desplegar en la nube | [docs/despliegue-nube-paso-a-paso.md](docs/despliegue-nube-paso-a-paso.md) |
| Correo y WhatsApp | [docs/correo-y-whatsapp.md](docs/correo-y-whatsapp.md) |
| Arquitectura y decisiones | [08 — Arquitectura](knowledge-base/08_arquitectura_propuesta.md) y [09 — Decisiones](knowledge-base/09_decisiones_y_supuestos.md) |
| Roadmap y equipo | [CHANGES.md](CHANGES.md) y [docs/plan-trabajo-equipo.md](docs/plan-trabajo-equipo.md) |
| Reglas del proyecto | [CLAUDE.md](CLAUDE.md) |

## Requisitos

| Herramienta | Versión | Notas |
|---|---|---|
| Java (JDK) | 21 | Por ejemplo Temurin 21. **No hace falta instalar Maven**: se usa `./mvnw`. |
| Node.js | 22 o superior | Incluye npm. |
| MySQL | 8.0, nativo | Instalado como servicio (en Windows, `MySQL80`). **Sin Docker** (DD-09). |

## 1. Base de datos local (una sola vez)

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

## 2. Variables de entorno

```bash
cp .env.example .env                    # raíz: backend
cp frontend/.env.example frontend/.env  # frontend: VITE_API_BASE_URL
```

Completá en `.env` al menos `SPRING_DATASOURCE_PASSWORD` con la contraseña del paso 1. Los archivos `.env` están ignorados por Git: **nunca commitees secretos ni datos personales reales** (Ley 25.326). Los perfiles `dev` e `it-mysql` leen el `.env` de la raíz; una variable de entorno definida en la consola tiene prioridad sobre el archivo.

## 3. Levantar el backend (perfil `dev`)

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

En Windows (PowerShell o cmd) usá `.\mvnw.cmd` en lugar de `./mvnw`.

- Estado de salud: <http://localhost:8080/actuator/health> → `{"status":"UP"}`
- Documentación de la API: <http://localhost:8080/swagger-ui.html>

**Recordatorios (C-18).** En el perfil `dev` se envían solos cada 15 minutos (con el email simulado salvo `APP_MAIL_MODO=smtp`): reciben el recordatorio los turnos `pendiente` que empiezan dentro de `recordatorio-horas-antes` (24 h por defecto, se cambia en Parámetros). Para dispararlos a mano, definí `APP_TAREAS_TOKEN` (32 caracteres o más) en el `.env` y:

```powershell
curl.exe -X POST -H "X-Tarea-Token: <APP_TAREAS_TOKEN>" http://localhost:8080/api/tareas/recordatorios
```

Responde `{"seleccionados":N,"enviados":N,"fallidos":N,"omitidos":N}`. Sin el header, con otro valor o sin la variable, `401`. Se puede llamar las veces que quieras: un turno recibe un solo recordatorio. En despliegue lo llama un cron externo ([guía de despliegue](docs/despliegue-nube-paso-a-paso.md), paso 4).

## 4. Levantar el frontend

```bash
cd frontend
npm install
npm run dev
```

Abrí <http://localhost:5173>: muestra la página inicial de DentaFlow.

## 5. Pruebas

| Comando | Qué corre | Necesita |
|---|---|---|
| `cd backend && ./mvnw verify` | Todas las pruebas del backend sobre H2 en memoria (`MODE=MySQL`, perfil `test`), sin las marcadas `@Tag("mysql")` | Nada externo |
| `cd backend && ./mvnw verify -Pit-mysql` | Solo las pruebas `@Tag("mysql")` (conexión, UTC y, desde C-09, concurrencia) contra MySQL 8 real | La base del paso 1 y el `.env` |
| `cd frontend && npm run lint` | oxlint (prohibido `any`) | — |
| `cd frontend && npm test` | Vitest + Testing Library | — |
| `cd frontend && npm run build` | Chequeo de tipos (`strict`) y build de producción | — |

Un test de concurrencia solo cuenta como verificado con `-Pit-mysql` (DD-09). CI (`.github/workflows/ci.yml`) corre los tres jobs —`backend`, `it-mysql` y `frontend`— en cada PR a `main`.

E2E con Playwright: `cd frontend && npm run e2e`, con backend y frontend levantados en local (C-19).

## 6. Demo local

Desde la raíz del repo:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\demo-local.ps1
```

El guion, el checklist y la solución de problemas están en [docs/demo.md](docs/demo.md).

## Flujo de trabajo

Una rama por change de `CHANGES.md` (`feat/C-XX-nombre-corto`), TDD estricto, Conventional Commits en castellano y PR a `main`. El detalle está en [CLAUDE.md](CLAUDE.md) y en [docs/plan-trabajo-equipo.md](docs/plan-trabajo-equipo.md).
