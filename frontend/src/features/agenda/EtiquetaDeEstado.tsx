import { NOMBRES_DE_ESTADO, type EstadoTurno } from './api'
import { CLASES_DE_ESTADO } from './coloresDeEstado'

const BASE = 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold'

/** Estado del turno en texto (spec "Estado y sobreturno visibles sin depender del color"). */
export function EtiquetaDeEstado({ estado }: { estado: EstadoTurno }) {
  return <span className={`${BASE} ${CLASES_DE_ESTADO[estado]}`}>{NOMBRES_DE_ESTADO[estado]}</span>
}

/**
 * C-22 (US-033): alerta de turno que sigue sin confirmar después del segundo aviso. El texto se lee (no depende del
 * color ni del ícono, que es decorativo); ámbar 900 sobre ámbar 50 supera el contraste AA.
 */
export function AlertaSinConfirmar() {
  return (
    <span
      data-alerta="sin-confirmar"
      className="inline-flex items-center gap-1 rounded-full border border-amber-600 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
    >
      <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="currentColor">
        <path d="M10 1.5 19 18H1L10 1.5Zm-.9 6v5h1.8v-5H9.1Zm0 6.5v1.8h1.8V14H9.1Z" />
      </svg>
      Sin confirmar: se reenvió el aviso
    </span>
  )
}

export function EtiquetaDeSobreturno() {
  return <span className={`${BASE} border-violet-600 bg-violet-50 text-violet-900`}>Sobreturno</span>
}
