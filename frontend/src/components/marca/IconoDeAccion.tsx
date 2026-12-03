const TRAZOS = {
  /** Flecha hacia adelante: navegar a otra pantalla. */
  ir: 'M5 12h14M13 6l6 6-6 6',
  /** Flecha hacia atrás: volver. */
  volver: 'M19 12H5M11 6l-6 6 6 6',
  /** Libro abierto: manual de uso. */
  manual: 'M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2Zm0 0v13',
  /** Calendario: agenda u horarios. */
  calendario: 'M7 3v3M17 3v3M4 9h16M5 5.5h14a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1Z',
  /** C-29: ojo abierto (mostrar contraseña). */
  ojo: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  /** C-29: ojo tachado (ocultar contraseña). */
  ojoTachado:
    'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  /** C-29: teléfono del contacto. */
  telefono:
    'M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  /** C-29: sobre de email. */
  email: 'M4 6h16v12H4zM4 7l8 6 8-6',
  /** C-29: historia clínica (portapapeles con cruz). */
  historia: 'M9 4h6v3H9zM7 5.5H5.5v15h13v-15H17M12 10v6M9 13h6',
  /** C-29: ficha e historial (documento con líneas). */
  ficha: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  /** C-29: agendar (calendario con más). */
  agendar: 'M7 3v3M17 3v3M4 9h16M5 5.5h14v15H5zM12 12v6M9 15h6',
  /** C-29: lista de espera (reloj). */
  espera: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
  /** C-29: agregar. */
  mas: 'M12 5v14M5 12h14',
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
