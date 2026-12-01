# Trazabilidad escenario → test — C-24 `manual-publico`

Rutas relativas a `frontend/src/`. Suite final: 408/408 tests ([`verificacion-final.txt`](verificacion-final.txt));
línea base: 353/353 ([`linea-base.txt`](linea-base.txt)).

## TDD (RED → GREEN → REFACTOR)

| Tramo | RED | GREEN | REFACTOR |
|---|---|---|---|
| 2.1–2.3 navegación | 13 tests fallando (sin ruta `/manual`, sin enlace en la portada, sin "Manual" en el menú) | Ruta pública, enlace "Manual de uso", entrada `/manual` en `SECCIONES` → 54/54 | — |
| 3.1–3.5 contenido | 4 archivos sin módulo y 8 tests de `ManualPage` fallando ([`tdd-red-contenido.txt`](tdd-red-contenido.txt)) | Componentes por actor → 56/56 (un ajuste de redacción en "historial inmutable") | Piezas comunes en `piezas.tsx` (`SeccionDelManual`, `FuncionDelManual`, `Boton`, `Nota`, `CLASES_ENLACE`) y catálogo `capturas.ts` |
| 4.1–4.2 capturas | — | `capturas.test.ts`: cada captura existe como WebP con las dimensiones declaradas y no hay huérfanas (prueba de mutación: alterar una dimensión hace fallar el test) | — |

## Spec `manual-publico`

| Requisito / escenario | Test |
|---|---|
| Ruta pública — Acceso libre sin autenticación | `routes/rutas.test.tsx` › "/manual es pública: sin sesión ni token muestra el manual y no manda al ingreso" (sin ningún pedido a la API) y "/manual también se ve con sesión iniciada" |
| Ruta pública — Acceso desde dispositivo móvil (390 px) | `scripts/verificar-manual.mjs` → [`accesibilidad.md`](accesibilidad.md) (sin scroll horizontal a 390×844) |
| Estructura por actor — índice y secciones | `features/manual/ManualPage.test.tsx` › "presenta un único h1, la introducción y el índice…" y "cada ancla del índice apunta a una sección…" |
| Estructura — Sección del paciente | `features/manual/ManualPaciente.test.tsx` (reserva sin registro, confirmación C-18/C-22, cancelar/reprogramar C-17, lista de espera C-20, Ley 25.326) |
| Estructura — Sección de recepción | `features/manual/ManualRecepcion.test.tsx` (agenda Día/Semana y filtros, alerta C-22, carga sin solapamientos ni bloqueos, sobreturno auditado, asistencia, WhatsApp C-21, lista de espera, ausentismo C-23) |
| Estructura — Sección del profesional | `features/manual/ManualProfesional.test.tsx` |
| Estructura — Sección del administrador | `features/manual/ManualAdministrador.test.tsx` (recursos, horarios y bloqueos con DD-12, usuarios RBAC, historial inmutable, parámetros) |
| Enlaces — Desde la portada pública | `routes/InicioPage.test.tsx` (enlace accesible con y sin sesión; Tab + Enter abre el manual) |
| Enlaces — Desde el panel interno | `features/auth/BarraDelPanel.test.tsx` › "el rol %s ve el enlace Manual hacia la ruta pública /manual…" (los tres roles) |
| Privacidad — Ejemplos ficticios | `ManualPage.test.tsx` › "los ejemplos usan solo datos ficticios…" + [`privacidad-datos-ficticios.md`](privacidad-datos-ficticios.md) |
| Accesibilidad — Navegación completa por teclado | `ManualPage.test.tsx` › "con Tab se recorren, en orden…" y "todos los enlaces del manual muestran el foco visible"; `verificar-manual.mjs` (Tab, Shift+Tab, Enter en anclas) |
| Accesibilidad — Lectores de pantalla | `ManualPage.test.tsx` › "la jerarquía de encabezados no saltea niveles" y "todas las capturas tienen un texto alternativo descriptivo…"; axe-core 0 violaciones |

## Spec `autorizacion-por-rol` (MODIFIED "Menú del panel según el rol")

| Escenario | Test en `features/auth/BarraDelPanel.test.tsx` |
|---|---|
| Administrador en la pantalla de usuarios | "un administrador en usuarios ve Panel, Agenda, Ausentismo, Recursos, Usuarios y Manual…" |
| Recepción en el panel | "recepción en el panel ve solo Panel, Agenda, Ausentismo, Recursos y Manual…" |
| Profesional en una pestaña de recursos | "un profesional en la pestaña Sillones tiene Recursos como página actual (C-05)" |
| Profesional en la agenda | "un profesional en la agenda con filtros en la URL tiene Agenda como página actual (C-11)" |
| Profesional en el panel de ausentismo | "un profesional en el panel de ausentismo tiene Ausentismo como página actual y ve Manual (C-23, C-24)" |

Nota: el menú real también muestra "Lista de espera" a administrador y recepción (C-20). Los tests lo esperan, pero
el requisito vigente en `openspec/specs/autorizacion-por-rol` no lo nombra, y este delta tampoco lo agrega: está fuera
del alcance de C-24.
