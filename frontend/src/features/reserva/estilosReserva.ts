/** Clases de la reserva pública: mobile-first, objetivos táctiles de al menos 44 px (WCAG 2.5.5). */

export const CLASES_OPCION =
  'min-h-11 w-full rounded-md border border-slate-500 bg-tarjeta px-4 py-2 text-left text-base font-medium text-slate-900 hover:bg-marca-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco aria-pressed:border-acento aria-pressed:bg-marca-100'

/**
 * Tarjeta de día del paso "día y horario" (C-25): grilla uniforme, sin cortes de línea, con el día de la semana arriba y
 * la fecha compacta abajo; el día elegido se destaca con el fondo de marca y un anillo.
 */
export const CLASES_TARJETA_DIA =
  'flex min-h-16 w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-slate-400 bg-tarjeta px-1 py-2 whitespace-nowrap text-slate-900 shadow-sm transition-colors hover:border-acento hover:bg-marca-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 aria-pressed:border-marca-700 aria-pressed:bg-marca-700 aria-pressed:text-white aria-pressed:shadow-[0_6px_18px_-6px_rgba(20,184,166,0.7)] aria-pressed:ring-2 aria-pressed:ring-turquesa/50'

/** Horario libre: misma altura y ancho en toda la grilla, sin cortes y con cifras tabulares. */
export const CLASES_TARJETA_HORA =
  'min-h-11 w-full rounded-xl border border-slate-400 bg-tarjeta px-2 py-2 text-base font-semibold whitespace-nowrap text-slate-900 tabular-nums shadow-sm transition-colors hover:border-acento hover:bg-marca-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 aria-pressed:border-marca-700 aria-pressed:bg-marca-700 aria-pressed:text-white aria-pressed:ring-2 aria-pressed:ring-turquesa/50'

export const CLASES_ALERTA = 'rounded-md border border-red-700 bg-red-50 p-3 text-base text-red-800'
