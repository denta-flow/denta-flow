/** Clases y atributos compartidos por los formularios y tablas del panel (usuarios, recursos). */

export const CLASES_CONTROL =
  'rounded-lg border border-slate-500 bg-tarjeta px-3 py-2 text-base text-texto shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco aria-[invalid=true]:border-red-700'

export const CLASES_BOTON_PRIMARIO =
  'boton-marca inline-flex items-center justify-center gap-2 rounded-lg bg-marca-700 px-4 py-2 font-semibold text-white hover:bg-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-500'

/** Botón chico de acción dentro de una fila de tabla. */
const BASE_ACCION =
  'rounded-lg border border-borde bg-tarjeta px-2.5 py-1 text-sm font-medium text-texto transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco'

export const CLASES_ACCION = `${BASE_ACCION} hover:border-acento hover:bg-tarjeta-hover`

export const CLASES_BOTON_SECUNDARIO =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-borde bg-tarjeta px-4 py-2 font-medium text-texto shadow-sm transition-colors hover:border-acento hover:bg-tarjeta-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-foco'

/**
 * Encabezado de acción de las pantallas del panel (C-25, D11): título y botones principales, o la barra de filtros de
 * la agenda, quedan pegados arriba al desplazarse. En el celular se apoyan debajo de la barra fija
 * (`--alto-barra-panel`); en escritorio, arriba del contenedor que scrollea. Los márgenes negativos compensan el padding
 * de `<main>` para que el fondo translúcido ocupe todo el ancho.
 */
export const CLASES_ENCABEZADO_FIJO =
  'sticky top-[var(--alto-barra-panel,0px)] z-20 -mx-4 -mt-4 border-b border-borde bg-superficie/80 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:-mt-6 sm:px-6 lg:top-0'

/** Tarjeta principal con la línea luminosa superior (`.tarjeta-marca` en index.css). */
export const CLASES_TARJETA_MARCA = 'tarjeta-marca rounded-2xl border border-borde bg-tarjeta shadow-sm'

/**
 * Tablas del panel (C-25): en escritorio, tarjeta con encabezado suave y filas con hover; en el celular cada fila es una
 * tarjeta propia (las tablas se apilan por CSS).
 */
export const CLASES_CONTENEDOR_DE_TABLA =
  'md:overflow-hidden md:rounded-2xl md:border md:border-borde md:bg-tarjeta md:shadow-sm'

export const CLASES_ENCABEZADO_DE_TABLA = 'hidden border-b border-borde bg-tarjeta-suave md:table-header-group'

export const CLASES_CELDA_DE_ENCABEZADO =
  'px-3 py-3 text-xs font-semibold tracking-wide text-texto-suave uppercase'

export const CLASES_FILA_DE_TABLA =
  'flex flex-col rounded-xl border border-borde bg-tarjeta p-3 shadow-sm transition-colors md:table-row md:rounded-none md:border-0 md:border-b md:bg-transparent md:p-0 md:shadow-none md:last:border-b-0 md:hover:bg-tarjeta-suave'

/** Enlace que abre WhatsApp, con forma de botón (comprobante de la reserva, aviso de plazo vencido). */
export const CLASES_BOTON_WHATSAPP =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-whatsapp px-4 py-2 font-semibold text-white hover:bg-whatsapp-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2'

/** Atributos ARIA de un control según tenga o no error. */
export function ariaDeError(id: string, error: string | undefined) {
  return {
    'aria-invalid': error !== undefined ? ('true' as const) : ('false' as const),
    'aria-describedby': error !== undefined ? `${id}-error` : undefined,
  }
}

/**
 * Acción secundaria tipo "pill" (C-25): enlaces de acción sin subrayado ("Manual de uso", "Ver horarios disponibles",
 * "Ir a la agenda"...). Fondo translúcido de marca, borde suave e ícono sutil (`IconoDeAccion`); al menos 44 px de alto.
 */
export const CLASES_ACCION_PILL =
  'accion-pill inline-flex min-h-11 items-center gap-1.5 rounded-full border border-marca-200 bg-marca-50/70 px-4 py-2 text-sm font-semibold text-acento-fuerte no-underline hover:border-acento hover:bg-marca-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 dark:border-turquesa/30 dark:bg-turquesa/10 dark:text-turquesa dark:hover:border-turquesa/60 dark:hover:bg-turquesa/20'

/** Acción que da de baja (Desactivar): mismo botón chico con hover en coral suave (C-25). */
export const CLASES_ACCION_DESACTIVAR = `${BASE_ACCION} hover:border-rose-400 hover:bg-rose-500/10 hover:text-rose-800 dark:hover:border-rose-400/60 dark:hover:bg-rose-400/15 dark:hover:text-rose-200`

/** Acción que reactiva: hover en esmeralda suave (C-25). */
export const CLASES_ACCION_REACTIVAR = `${BASE_ACCION} hover:border-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-800 dark:hover:border-emerald-400/60 dark:hover:bg-emerald-400/15 dark:hover:text-emerald-200`

/** C-29: tarjeta del formulario de las pantallas públicas de cuenta (ingreso, recuperación, solicitud). */
export const CLASES_TARJETA_DE_CUENTA =
  'tarjeta-marca flex flex-col gap-4 rounded-2xl border border-borde bg-tarjeta p-6 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_12px_32px_-16px_rgba(15,23,42,0.25)] dark:shadow-[0_12px_40px_-16px_rgba(0,0,0,0.7)]'
