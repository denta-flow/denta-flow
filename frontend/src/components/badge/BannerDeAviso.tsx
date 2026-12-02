import type { ReactNode } from 'react'

const ESTILOS = {
  exito: {
    clases:
      'border-emerald-600/30 bg-emerald-500/10 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200',
    icono: 'M5 12.5 9.5 17 19 7.5',
  },
  error: {
    clases: 'border-red-600/40 bg-red-500/10 text-red-900 dark:border-red-400/40 dark:bg-red-400/10 dark:text-red-200',
    icono: 'M12 8v5m0 3.5v.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z',
  },
} as const

/** Banner con ícono, borde y fondo translúcido (C-25). El ícono es decorativo: el texto dice qué pasó. */
export function Banner({ tipo, children }: { tipo: keyof typeof ESTILOS; children: ReactNode }) {
  const estilo = ESTILOS[tipo]
  return (
    <span className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${estilo.clases}`}>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        className="mt-px h-4 w-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={estilo.icono} />
      </svg>
      <span>{children}</span>
    </span>
  )
}

/**
 * Aviso de una acción que salió bien ("Usuario creado", "Prestación desactivada"...). La región `role="status"` existe
 * siempre (así el lector de pantalla anuncia el cambio) y solo se dibuja el banner cuando hay mensaje.
 */
export function AvisoDeExito({ mensaje }: { mensaje: string }) {
  return (
    <p role="status" aria-live="polite">
      {mensaje !== '' && <Banner tipo="exito">{mensaje}</Banner>}
    </p>
  )
}

/** Error de una acción o de una carga, con `role="alert"`. */
export function MensajeDeErrorBanner({ children }: { children: ReactNode }) {
  return (
    <p role="alert">
      <Banner tipo="error">{children}</Banner>
    </p>
  )
}
