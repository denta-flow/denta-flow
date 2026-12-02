import { EstadoBadge } from '../../components/badge/EstadoBadge'
import type { EstadoListaEspera } from './api'
import { NOMBRES_DE_ESTADO_LISTA, TONO_DE_ESTADO_LISTA } from './estadosListaEspera'

export function EtiquetaDeListaEspera({ estado }: { estado: EstadoListaEspera }) {
  return (
    <EstadoBadge data-estado-lista={estado} tono={TONO_DE_ESTADO_LISTA[estado] ?? 'gris'} punto className="font-semibold">
      {NOMBRES_DE_ESTADO_LISTA[estado] ?? estado}
    </EstadoBadge>
  )
}
