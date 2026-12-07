# DentaFlow

**Turnos online para consultorios odontológicos de Argentina.** El paciente reserva desde el celular y el consultorio organiza su agenda sin superponer profesionales ni sillones.

### 🌐 Demo pública: [dentaflow-sonrisa.vercel.app](https://dentaflow-sonrisa.vercel.app)

[Código](https://github.com/denta-flow/denta-flow) · [Arquitectura](https://github.com/denta-flow/denta-flow/blob/main/knowledge-base/08_arquitectura_propuesta.md) · [Guía de despliegue](https://github.com/denta-flow/denta-flow/blob/main/docs/despliegue-nube-paso-a-paso.md)

## Qué puede hacer cada persona

| Rol | Capacidades |
|---|---|
| **Paciente** | Reserva sin crear una cuenta. Confirma, reprograma o cancela desde el correo. |
| **Recepción** | Carga turnos y sobreturnos, registra la asistencia y gestiona pacientes y lista de espera. |
| **Profesional** | Consulta su agenda y registra la historia clínica de los pacientes que atendió. |
| **Administrador** | Configura horarios, recursos y usuarios, y consulta el ausentismo y la auditoría. |

## Arquitectura

```mermaid
flowchart LR
    W[Sitio web<br/>React + TypeScript] -->|API REST| A[API<br/>Java 21 + Spring Boot 3]
    A --> M[(MySQL 8)]
    A --> E[Correo SMTP]
```

| Capa | Tecnología |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS y TanStack Query |
| Backend | Java 21, Spring Boot 3, Spring Security y Flyway |
| Datos | MySQL 8, con bloqueo transaccional contra turnos superpuestos |
| Calidad | JUnit 5, Vitest, Playwright y GitHub Actions |

## Privacidad y datos de salud

- **Ley 25.326 (datos personales):** aviso y consentimiento al reservar, datos mínimos, anonimización y registros sin datos personales.
- **Ley 26.529 (derechos del paciente):** historia clínica con acceso por rol, autoría y versiones anteriores de cada corrección.

El diseño toma estas leyes como referencia; no tiene una certificación legal.

## Equipo

Florencia, Bruno, Jessica y Renzo. Trabajo final de Desarrollo de Software, UTN. Los datos de la demo son ficticios.