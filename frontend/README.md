# DentaFlow — frontend

SPA React + Vite + TypeScript (`strict`) para la reserva pública y el panel interno. La puesta en marcha completa está en el [README de la raíz](../README.md).

```bash
cp .env.example .env   # VITE_API_BASE_URL
npm install
npm run dev            # http://localhost:5173
npm run lint           # oxlint (prohibido `any`)
npm test               # Vitest + Testing Library
npm run build
```

- Llamadas HTTP solo con `src/lib/apiClient.ts` y TanStack Query (nada de `fetch` en componentes).
- Formularios con React Hook Form + Zod. Estilos con Tailwind CSS.
- Código por funcionalidad en `src/features/{reserva,agenda,auth}`; rutas en `src/routes/`.

## Identidad visual (C-25)

- Colores como tokens de Tailwind en `src/index.css` (`@theme`). Usar los tokens semánticos (`superficie`, `tarjeta`, `tarjeta-suave`, `borde`, `texto`, `texto-suave`, `acento`, `acento-fuerte`, `foco`), que cambian solos con el tema. Botones primarios: `bg-marca-700` con `hover:bg-marca-800`. No usar `sky-*` ni `bg-white` fijo (lo verifica `src/components/marca/paleta.test.ts`).
- **Modo claro y oscuro**: la clase `.dark` en `<html>` la pone el script de `index.html` antes de pintar y después `ThemeToggle` (`src/components/marca/ThemeToggle.tsx`, lógica en `src/lib/tema.ts`, clave `dentaflow-tema` en `localStorage`). En `.dark` se redefinen los tokens y las escalas `slate`, `marca-50…200` y los tonos 50/800/900 de los colores de estado, así cada pantalla cambia sin clases `dark:` propias. Los tonos 600/700 no cambian porque son fondos de botones con texto blanco.
- Isotipo oficial (molar de cintas, vectorizado de `public/logo-dentaflow.png`) en `src/components/marca/LogoDentaFlow.tsx`, con las cintas y los colores en `isotipo.ts`, y en `public/favicon.svg`. Un test verifica que los dos tengan el mismo dibujo.
- Colores por estado de turno en `src/features/agenda/coloresDeEstado.ts`.

### Variables opcionales de la portada

Son públicas (quedan en el bundle): nunca poner secretos.

| Variable | Para qué | Si está vacía |
|---|---|---|
| `VITE_WHATSAPP_CONSULTORIO` | Número del consultorio en formato internacional, solo dígitos (ej. `549XXXXXXXXXX`). Muestra el botón flotante de WhatsApp (`wa.me`) | No se muestra el botón |
| `VITE_HORARIO_ATENCION` | Texto del horario de atención de la portada | "Lunes a viernes, de 9 a 13 y de 14 a 18 h" (el del seed de demo) |

Los tests fijan estas variables y `VITE_API_BASE_URL` vacías en `src/test/setup.ts`, así no dependen del `.env` de cada máquina.
