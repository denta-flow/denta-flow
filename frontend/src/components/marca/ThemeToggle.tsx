import { useSyncExternalStore } from 'react'
import { aplicarTema, suscribirseAlTema, temaActual } from '../../lib/tema'

interface ThemeToggleProps {
  /** Variante para fondos siempre oscuros (columna de marca de /ingresar). */
  sobreOscuro?: boolean
}

/**
 * Selector de modo claro / oscuro (spec identidad-visual "Selector de modo claro y oscuro"). El nombre accesible dice
 * qué hace el botón; el ícono (sol o luna) es decorativo.
 */
export function ThemeToggle({ sobreOscuro = false }: ThemeToggleProps) {
  const tema = useSyncExternalStore(suscribirseAlTema, temaActual, () => 'claro' as const)
  const oscuro = tema === 'oscuro'
  const nombre = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  const colores = sobreOscuro
    ? 'border-white/20 text-hielo hover:bg-white/10'
    : 'border-borde bg-tarjeta text-texto-suave hover:bg-tarjeta-suave hover:text-texto'

  return (
    <button
      type="button"
      aria-label={nombre}
      title={nombre}
      onClick={() => aplicarTema(oscuro ? 'claro' : 'oscuro')}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 ${colores}`}
    >
      {oscuro ? (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      )}
    </button>
  )
}
