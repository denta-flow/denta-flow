import type { ReactNode } from 'react'
import { CLASES_DE_TONO, type TonoDeBadge } from './tonos'

interface EstadoBadgeProps {
  /** Tono semántico (claro y oscuro ya resueltos). */
  tono?: TonoDeBadge
  /** Clases de color propias en lugar de un tono (p. ej. los estados del turno, que comparten colores con la agenda). */
  clases?: string
  /** Punto indicador a la izquierda del texto (decorativo). */
  punto?: boolean
  className?: string
  children: ReactNode
  'data-estado-lista'?: string
  'data-alerta'?: string
}

/**
 * Badge tipo pill de estados y roles (C-25). El texto siempre dice el estado: el color y el punto solo refuerzan
 * (WCAG 1.4.1). Mismo acabado en usuarios, recursos, agenda, lista de espera, ausentismo y la cabecera del panel.
 */
export function EstadoBadge({ tono = 'gris', clases, punto = false, className = '', children, ...datos }: EstadoBadgeProps) {
  return (
    <span
      {...datos}
      className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${clases ?? CLASES_DE_TONO[tono]} ${className}`}
    >
      {punto && <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  )
}
