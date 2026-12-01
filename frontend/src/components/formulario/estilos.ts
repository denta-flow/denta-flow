/** Clases y atributos compartidos por los formularios y tablas del panel (usuarios, recursos). */

export const CLASES_CONTROL =
  'rounded-lg border border-slate-500 bg-tarjeta px-3 py-2 text-base text-texto shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco aria-[invalid=true]:border-red-700'

export const CLASES_BOTON_PRIMARIO =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-marca-700 px-4 py-2 font-semibold text-white shadow-sm shadow-marca-700/30 transition-colors hover:bg-marca-800 dark:shadow-[0_0_18px_-4px_rgba(45,212,191,0.55)] focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-500'

/** Botón chico de acción dentro de una fila de tabla. */
export const CLASES_ACCION =
  'rounded-lg border border-slate-400 bg-tarjeta px-2.5 py-1 text-sm font-medium text-texto transition-colors hover:border-acento hover:bg-tarjeta-suave focus:outline-none focus-visible:ring-2 focus-visible:ring-foco'

export const CLASES_BOTON_SECUNDARIO =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-400 bg-tarjeta px-4 py-2 font-medium text-texto shadow-sm transition-colors hover:border-acento hover:bg-tarjeta-suave focus:outline-none focus-visible:ring-2 focus-visible:ring-foco'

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

/** Atributos ARIA de un control según tenga o no error. */
export function ariaDeError(id: string, error: string | undefined) {
  return {
    'aria-invalid': error !== undefined ? ('true' as const) : ('false' as const),
    'aria-describedby': error !== undefined ? `${id}-error` : undefined,
  }
}
