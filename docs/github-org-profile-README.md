<div align="center">

<img src="https://raw.githubusercontent.com/denta-flow/denta-flow/main/frontend/public/logo-dentaflow.png" alt="Logo de DentaFlow" width="110">

# DentaFlow

**Turnos online para consultorios odontológicos de Argentina.**<br>
El paciente reserva desde el celular y el consultorio organiza su agenda sin superponer profesionales ni sillones.

[![Demo en vivo](https://img.shields.io/badge/demo-dentaflow--sonrisa.vercel.app-0F766E?style=for-the-badge&logo=vercel&logoColor=white)](https://dentaflow-sonrisa.vercel.app)
[![Guía interactiva](https://img.shields.io/badge/gu%C3%ADa-interactiva-334155?style=for-the-badge&logo=bookstack&logoColor=white)](https://dentaflow-sonrisa.vercel.app/manual)

[![CI](https://github.com/denta-flow/denta-flow/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/denta-flow/denta-flow/actions/workflows/ci.yml)
[![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot 3](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MySQL 8](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)](https://dev.mysql.com/)

[Código](https://github.com/denta-flow/denta-flow) · [Arquitectura](https://github.com/denta-flow/denta-flow/blob/main/knowledge-base/08_arquitectura_propuesta.md) · [Guía de despliegue](https://github.com/denta-flow/denta-flow/blob/main/docs/despliegue-nube-paso-a-paso.md)

</div>

---

## 👥 Qué puede hacer cada persona

| Rol | Capacidades |
|---|---|
| 🦷 **Paciente** | Reserva sin crear una cuenta. Confirma, reprograma o cancela desde el correo y recibe un recordatorio antes del turno. |
| 🗂️ **Recepción** | Carga turnos y sobreturnos, registra la asistencia y gestiona pacientes y lista de espera. |
| 🩺 **Profesional** | Consulta su agenda y registra la historia clínica de los pacientes que atendió. |
| ⚙️ **Administrador** | Configura horarios, recursos y usuarios, y consulta el ausentismo y la auditoría. |

## ✨ Lo destacado

- **Sin turnos superpuestos:** bloqueo transaccional del profesional y del sillón, probado contra MySQL 8 real.
- **Correos en cada paso:** confirmación, recordatorio automático y segundo aviso, con enlaces para gestionar el turno.
- **WhatsApp prearmado** y **Aura**, una asistente virtual por reglas que no guarda lo que se escribe.
- **Guía interactiva por rol**, modo claro y oscuro, diseño mobile-first y WCAG 2.1 AA.

## 🏗️ Arquitectura

```mermaid
flowchart LR
    W[Sitio web<br/>React + TypeScript<br/>Vercel] -->|API REST + JWT| A[API<br/>Java 21 + Spring Boot 3<br/>Render]
    A --> M[(MySQL 8<br/>Aiven)]
    A --> E[Correo SMTP<br/>Brevo]
    C[Cron externo] -->|recordatorios| A
```

| Capa | Tecnología |
|---|---|
| **Frontend** | React, Vite, TypeScript, Tailwind CSS y TanStack Query |
| **Backend** | Java 21, Spring Boot 3, Spring Security y Flyway |
| **Datos** | MySQL 8, con bloqueo transaccional contra turnos superpuestos |
| **Calidad** | JUnit 5, Vitest, Playwright y GitHub Actions |
| **Nube** | Vercel, Render, Aiven y Brevo |

## 🔐 Privacidad y datos de salud

- **Ley 25.326 (datos personales):** aviso y consentimiento al reservar, datos mínimos, anonimización y registros sin datos personales.
- **Ley 26.529 (derechos del paciente):** historia clínica con acceso por rol, autoría y versiones anteriores de cada corrección.

El diseño toma estas leyes como referencia; no tiene una certificación legal.

## 🤝 Equipo

**Florencia, Bruno, Jessica y Renzo** · Trabajo final de Desarrollo de Software, UTN.

<sub>Los datos de la demo son ficticios.</sub>
