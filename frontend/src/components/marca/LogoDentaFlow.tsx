import { useId } from 'react'
import { CINTAS_DEL_ISOTIPO, COLORES_DEL_ISOTIPO } from './isotipo'

interface IsotipoProps {
  className?: string
  /** Sin el contenedor azul medianoche: el molar solo, para fondos ya oscuros. */
  sinFondo?: boolean
}

/** Siempre decorativo: el nombre "DentaFlow" se lee en el texto de al lado o en el `aria-label` del enlace. */
export function IsotipoDentaFlow({ className = 'h-9 w-9', sinFondo = false }: IsotipoProps) {
  const idDegradado = `degradado-dentaflow-${useId().replace(/:/g, '')}`
  const [inicio, medio, fin] = COLORES_DEL_ISOTIPO.degradado
  return (
    <svg viewBox="465 465 1000 1000" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <linearGradient id={idDegradado} x1="640" y1="1360" x2="1340" y2="600" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={inicio} />
          <stop offset="0.6" stopColor={medio} />
          <stop offset="1" stopColor={fin} />
        </linearGradient>
      </defs>
      {!sinFondo && <rect x="465" y="465" width="1000" height="1000" rx="230" fill={COLORES_DEL_ISOTIPO.fondo} />}
      <g
        fill="none"
        stroke={`url(#${idDegradado})`}
        strokeWidth="46"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {CINTAS_DEL_ISOTIPO.map((cinta) => (
          <path key={cinta} d={cinta} />
        ))}
      </g>
    </svg>
  )
}

interface NombreProps {
  /** Tamaño, peso y color de "Denta" (por defecto pizarra oscuro / blanco hielo según el tema). */
  className?: string
  /** Para fondos siempre oscuros (barra lateral, columna de marca de `/ingresar`): "Denta" en blanco hielo. */
  sobreOscuro?: boolean
}

/**
 * Nombre "DentaFlow" con la tipografía de marca (C-25): "Denta" sólido y "Flow" con el degradé turquesa-cian. El nombre
 * accesible sigue siendo un único texto "DentaFlow" (oculto a la vista); la versión bicolor es decorativa.
 */
export function NombreDentaFlow({ className = 'text-lg font-extrabold', sobreOscuro = false }: NombreProps) {
  return (
    <span className={`font-marca tracking-tight ${sobreOscuro ? 'marca-sobre-oscuro text-hielo' : 'text-texto'} ${className}`}>
      <span className="sr-only">DentaFlow</span>
      <span aria-hidden="true">
        Denta<span className="marca-flow">Flow</span>
      </span>
    </span>
  )
}

interface LogoProps {
  /** Clases del nombre "DentaFlow" (tamaño y peso). */
  claseTexto?: string
  claseIsotipo?: string
  sobreOscuro?: boolean
}

/** Isotipo + nombre. El texto "DentaFlow" es el único nombre accesible. */
export function LogoDentaFlow({ claseTexto = 'text-lg font-extrabold', claseIsotipo = 'h-9 w-9', sobreOscuro = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <IsotipoDentaFlow className={`${claseIsotipo} shrink-0 drop-shadow-[0_0_10px_rgba(45,212,191,0.25)]`} />
      <NombreDentaFlow className={claseTexto} sobreOscuro={sobreOscuro} />
    </span>
  )
}
