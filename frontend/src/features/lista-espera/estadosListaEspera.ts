import type { TonoDeBadge } from '../../components/badge/tonos'
import type { EstadoListaEspera } from './api'

export const NOMBRES_DE_ESTADO_LISTA: Record<EstadoListaEspera, string> = {
  activa: 'Activa',
  ofrecida: 'Ofrecida',
  atendida: 'Atendida',
  vencida: 'Vencida',
}

/**
 * Colores semánticos de la lista de espera (C-25): activa = pendiente de oferta (ámbar), ofrecida (cian), atendida
 * (esmeralda) y vencida (coral). El color solo refuerza: el estado siempre se lee en texto.
 */
export const TONO_DE_ESTADO_LISTA: Record<EstadoListaEspera, TonoDeBadge> = {
  activa: 'ambar',
  ofrecida: 'cian',
  atendida: 'esmeralda',
  vencida: 'coral',
}
