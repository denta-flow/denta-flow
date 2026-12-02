const TRAZOS = {
  /** Flecha hacia adelante: navegar a otra pantalla. */
  ir: 'M5 12h14M13 6l6 6-6 6',
  /** Flecha hacia atrás: volver. */
  volver: 'M19 12H5M11 6l-6 6 6 6',
  /** Libro abierto: manual de uso. */
  manual: 'M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2Zm0 0v13',
  /** Calendario: agenda u horarios. */
  calendario: 'M7 3v3M17 3v3M4 9h16M5 5.5h14a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1Z',
} as const

export type TipoDeIcono = keyof typeof TRAZOS

/**
 * Ícono sutil de las acciones tipo "pill" (C-25). Siempre decorativo: el nombre accesible es el texto del enlace. Usa
 * `currentColor`, así hereda el contraste del texto en los dos temas. `data-icono-accion` lo anima en `.accion-pill`.
 */
export function IconoDeAccion({ tipo, className = 'h-4 w-4' }: { tipo: TipoDeIcono; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-icono-accion={tipo === 'volver' ? 'volver' : tipo === 'ir' ? 'ir' : 'fijo'}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={TRAZOS[tipo]} />
    </svg>
  )
}
