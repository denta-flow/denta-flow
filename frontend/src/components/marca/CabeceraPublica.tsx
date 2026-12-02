import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CLASES_ACCION_PILL } from '../formulario/estilos'
import { IconoDeAccion } from './IconoDeAccion'
import { LogoDentaFlow } from './LogoDentaFlow'
import { ThemeToggle } from './ThemeToggle'

interface CabeceraPublicaProps {
  /** Ancho del contenido, alineado con el `<main>` de la pantalla. */
  ancho?: 'max-w-xl' | 'max-w-4xl' | 'max-w-6xl'
  /** Acciones antes del selector de tema. Por defecto, la pill "Volver al inicio". */
  acciones?: ReactNode
  /** Contenido debajo de la fila principal (p. ej. el progreso de la reserva). */
  children?: ReactNode
  /** `data-no-imprimir` para que el comprobante se imprima sin la cabecera. */
  noImprimir?: boolean
}

export function PillVolverAlInicio() {
  return (
    <Link to="/" className={CLASES_ACCION_PILL}>
      <IconoDeAccion tipo="volver" />
      Volver al inicio
    </Link>
  )
}

/**
 * Cabecera fija de las pantallas públicas (C-25): el logo "DentaFlow" lleva a `/`, y al lado del selector de tema va
 * la pill "Volver al inicio" (o las acciones que pase la pantalla). En el celular el texto de la pill sigue visible.
 */
export function CabeceraPublica({ ancho = 'max-w-xl', acciones, children, noImprimir = false }: CabeceraPublicaProps) {
  return (
    <header
      data-no-imprimir={noImprimir ? '' : undefined}
      className="sticky top-0 z-30 border-b border-borde bg-tarjeta/85 backdrop-blur-md"
    >
      <div className={`mx-auto flex ${ancho} flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6`}>
        <Link
          to="/"
          className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2"
        >
          <LogoDentaFlow claseTexto="text-xl font-extrabold" />
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {acciones ?? <PillVolverAlInicio />}
          <ThemeToggle />
        </div>
      </div>
      {children}
    </header>
  )
}
