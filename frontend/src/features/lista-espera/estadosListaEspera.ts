import type { EstadoListaEspera } from './api'

export const NOMBRES_DE_ESTADO_LISTA: Record<EstadoListaEspera, string> = {
  activa: 'Activa',
  ofrecida: 'Ofrecida',
  atendida: 'Atendida',
  vencida: 'Vencida',
}

/**
 * Colores semánticos de la lista de espera (C-25): activa = pendiente de oferta (ámbar), ofrecida (cian), atendida
 * (esmeralda) y vencida (rosa coral). El color solo refuerza: el estado siempre se lee en texto. Los pares texto/fondo
 * superan 4.5:1 en claro (900 sobre 50) y en oscuro (300/200 sobre el tono 400 al 15 %). En oscuro se usan variantes
 * `dark:` explícitas porque index.css reasigna algunos tonos (p. ej. rose-300) para otras pantallas.
 */
export const CLASES_DE_ESTADO_LISTA: Record<EstadoListaEspera, string> = {
  activa:
    'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-300',
  ofrecida: 'border-cyan-600 bg-cyan-50 text-cyan-900 dark:border-cyan-400/50 dark:bg-cyan-400/15 dark:text-cyan-300',
  atendida:
    'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-400/15 dark:text-emerald-300',
  vencida: 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400/50 dark:bg-rose-400/15 dark:text-rose-200',
}
