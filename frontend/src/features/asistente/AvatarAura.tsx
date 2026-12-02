import { useId } from 'react'
import { CINTAS_DEL_ISOTIPO } from '../../components/marca/isotipo'

/** Colores de Aura (C-26): turquesa y azul medianoche de la identidad de DentaFlow, iguales en claro y oscuro. */
const COLORES_DE_AURA = { turquesa: '#14B8A6', brillo: '#2DD4BF', medianoche: '#0B132B' } as const

/**
 * Avatar de Aura: el molar del isotipo de DentaFlow dentro de una burbuja de asistente digital, con un aro turquesa,
 * una chispa y dos ojos amables. Siempre decorativo: el nombre se lee en el texto de al lado.
 */
export function AvatarAura({ className = 'h-10 w-10' }: { className?: string }) {
  const idDegradado = `degradado-aura-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`} data-avatar-aura>
      <defs>
        <linearGradient id={idDegradado} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={COLORES_DE_AURA.turquesa} />
          <stop offset="1" stopColor={COLORES_DE_AURA.brillo} />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="23" fill={COLORES_DE_AURA.medianoche} />
      <circle cx="24" cy="24" r="21.5" fill="none" stroke={COLORES_DE_AURA.turquesa} strokeWidth="1.5" opacity="0.9" />
      <svg x="10" y="9" width="28" height="28" viewBox="465 465 1000 1000">
        <g fill="none" stroke={`url(#${idDegradado})`} strokeWidth="60" strokeLinecap="round" strokeLinejoin="round">
          {CINTAS_DEL_ISOTIPO.slice(0, 3).map((cinta) => (
            <path key={cinta} d={cinta} />
          ))}
        </g>
      </svg>
      <circle cx="20" cy="22.5" r="1.6" fill="#F8FAFC" />
      <circle cx="28" cy="22.5" r="1.6" fill="#F8FAFC" />
      <path d="M39 6.5l1.1 2.6 2.6 1.1-2.6 1.1L39 13.9l-1.1-2.6-2.6-1.1 2.6-1.1z" fill={COLORES_DE_AURA.brillo} />
    </svg>
  )
}
