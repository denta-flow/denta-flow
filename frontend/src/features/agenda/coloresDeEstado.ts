import type { EstadoTurno } from './api'

/**
 * Colores por estado del turno (C-25, design D7), en un solo lugar para el badge y la tarjeta de la agenda. El color
 * solo refuerza: el nombre del estado siempre se lee en texto. Cada par texto 900 sobre fondo 50 supera 4.5:1 (AA).
 */
export const CLASES_DE_ESTADO: Record<EstadoTurno, string> = {
  pendiente: 'border-amber-600 bg-amber-50 text-amber-900',
  confirmado: 'border-blue-600 bg-blue-50 text-blue-900',
  asistio: 'border-green-600 bg-green-50 text-green-900',
  ausente: 'border-red-600 bg-red-50 text-red-900',
  ausente_con_aviso: 'border-orange-600 bg-orange-50 text-orange-900',
  cancelado: 'border-slate-400 bg-slate-100 text-slate-800 line-through',
}

/** Borde lateral de la tarjeta del turno: identifica el estado de un vistazo en la agenda. */
export const BORDE_DE_ESTADO: Record<EstadoTurno, string> = {
  pendiente: 'border-l-amber-500',
  confirmado: 'border-l-blue-600',
  asistio: 'border-l-green-600',
  ausente: 'border-l-red-600',
  ausente_con_aviso: 'border-l-orange-500',
  cancelado: 'border-l-slate-400',
}
