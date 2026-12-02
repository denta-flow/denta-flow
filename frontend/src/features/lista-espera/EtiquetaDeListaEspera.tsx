import type { EstadoListaEspera } from './api'
import { CLASES_DE_ESTADO_LISTA, NOMBRES_DE_ESTADO_LISTA } from './estadosListaEspera'

/** Estado desconocido (p. ej. uno nuevo del backend): gris pizarra neutro. */
const CLASES_NEUTRAS = 'border-slate-400 bg-slate-100 text-slate-800'

export function EtiquetaDeListaEspera({ estado }: { estado: EstadoListaEspera }) {
  return (
    <span
      data-estado-lista={estado}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CLASES_DE_ESTADO_LISTA[estado] ?? CLASES_NEUTRAS}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {NOMBRES_DE_ESTADO_LISTA[estado] ?? estado}
    </span>
  )
}
