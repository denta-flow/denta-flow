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

- Colores como tokens de Tailwind en `src/index.css` (`@theme`): escala `marca-*` (primario `marca-700` = `#0F766E`, hover `marca-800` = `#115E59`) y tokens `superficie`, `superficie-marca`, `borde` y `texto`. No usar la paleta `sky-*` (lo verifica `src/components/marca/paleta.test.ts`).
- Isotipo en `src/components/marca/Isotipo.tsx` y `public/favicon.svg` (mismo dibujo: si cambia uno, cambiar el otro).
- Colores por estado de turno en `src/features/agenda/coloresDeEstado.ts`.

### Variables opcionales de la portada

Son públicas (quedan en el bundle): nunca poner secretos.

| Variable | Para qué | Si está vacía |
|---|---|---|
| `VITE_WHATSAPP_CONSULTORIO` | Número del consultorio en formato internacional, solo dígitos (ej. `549XXXXXXXXXX`). Muestra el botón flotante de WhatsApp (`wa.me`) | No se muestra el botón |
| `VITE_HORARIO_ATENCION` | Texto del horario de atención de la portada | "Lunes a viernes, de 9 a 13 y de 14 a 18 h" (el del seed de demo) |

Los tests fijan estas variables y `VITE_API_BASE_URL` vacías en `src/test/setup.ts`, así no dependen del `.env` de cada máquina.
