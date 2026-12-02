import { NOMBRES_DE_ESTADO, type EstadoTurno } from './api'
import { EstadoBadge } from '../../components/badge/EstadoBadge'
import { CLASES_DE_ESTADO } from './coloresDeEstado'

/** Estado del turno en texto (spec "Estado y sobreturno visibles sin depender del color"), como pill con punto (C-25). */
export function EtiquetaDeEstado({ estado }: { estado: EstadoTurno }) {
  return (
    <EstadoBadge clases={CLASES_DE_ESTADO[estado]} punto className="font-semibold">
      {NOMBRES_DE_ESTADO[estado]}
    </EstadoBadge>
  )
}

/**
 * C-22 (US-033): alerta de turno que sigue sin confirmar después del segundo aviso. El texto se lee (no depende del
 * color ni del ícono, que es decorativo); ámbar 900 sobre ámbar 50 supera el contraste AA.
 */
export function AlertaSinConfirmar() {
  return (
    <EstadoBadge data-alerta="sin-confirmar" tono="ambar" className="font-semibold">
      <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="currentColor">
        <path d="M10 1.5 19 18H1L10 1.5Zm-.9 6v5h1.8v-5H9.1Zm0 6.5v1.8h1.8V14H9.1Z" />
      </svg>
      Sin confirmar: se reenvió el aviso
    </EstadoBadge>
  )
}

export function EtiquetaDeSobreturno() {
  return (
    <EstadoBadge tono="violeta" className="font-semibold">
      Sobreturno
    </EstadoBadge>
  )
}
