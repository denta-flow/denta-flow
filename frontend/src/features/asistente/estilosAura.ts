/**
 * Estilo de las opciones y sugerencias de Aura (C-26): botones de la reserva guiada, chips de sugerencias y accesos
 * directos. Los colores están verificados con WCAG 2.1 AA en `estilosAura.test.ts`; si cambia uno, cambiar la clase.
 */
export const COLORES_OPCION_DE_AURA = {
  claro: { fondo: '#F0FDFA', borde: '#0D9488', texto: '#115E59', fondoHover: '#0F766E', textoHover: '#FFFFFF' },
  oscuro: { fondo: '#0B132B', borde: '#2DD4BF', texto: '#99F6E4', fondoHover: '#2DD4BF', textoHover: '#0B132B' },
} as const

/** Superficies del chat sobre las que aparecen las opciones (`tarjeta` y `tarjeta-suave` de `index.css`). */
export const FONDOS_DEL_CHAT = {
  claro: ['#FFFFFF', '#F8FAFC'],
  oscuro: ['#111C35', '#16223E'],
} as const

/** Clases completas y literales, para que Tailwind las encuentre al compilar. */
export const CLASES_OPCION_DE_AURA =
  'rounded-full border-[1.5px] border-[#0D9488] bg-[#F0FDFA] font-semibold text-[#115E59] shadow-sm transition-colors hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-[#FFFFFF] dark:border-[#2DD4BF] dark:bg-[#0B132B] dark:text-[#99F6E4] dark:shadow-none dark:hover:bg-[#2DD4BF] dark:hover:text-[#0B132B] focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'
