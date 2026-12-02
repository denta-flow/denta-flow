import { useQueries } from '@tanstack/react-query'
import { obtenerTurnosDeAgenda, type FiltrosAgenda } from './api'
import { DIAS_DE_PROXIMOS, diasConTurnos, etiquetaDeDia, rangosDeProximos } from './diasConTurnos'

interface ProximosTurnosProps {
  /** Día que muestra la agenda (AAAA-MM-DD). */
  fecha: string
  filtros: FiltrosAgenda
  /** El día mostrado no tiene turnos: la barra se destaca. */
  diaVacio: boolean
  alElegir: (fecha: string) => void
}

/**
 * Acceso rápido a los próximos días con turnos (C-25), en la vista diaria: así un día vacío nunca hace parecer que los
 * turnos guardados desaparecieron. Respeta los mismos filtros que la agenda (el backend sigue aplicando el rol).
 */
export function ProximosTurnos({ fecha, filtros, diaVacio, alElegir }: ProximosTurnosProps) {
  const consultas = useQueries({
    queries: rangosDeProximos(fecha).map((rango) => ({
      queryKey: ['agenda', rango, filtros],
      queryFn: () => obtenerTurnosDeAgenda(rango, filtros),
    })),
  })
  if (consultas.some((consulta) => consulta.data === undefined)) {
    return null
  }
  const dias = diasConTurnos(consultas.flatMap((consulta) => consulta.data ?? []))
  if (dias.length === 0) {
    return diaVacio ? (
      <p className="text-sm text-texto-suave">{`No hay turnos agendados en los próximos ${DIAS_DE_PROXIMOS} días.`}</p>
    ) : null
  }

  return (
    <nav
      aria-label="Próximos turnos"
      data-testid="proximos-turnos"
      className={`flex flex-wrap items-center gap-2 rounded-2xl border px-4 py-3 ${
        diaVacio
          ? 'border-acento/40 bg-marca-50 shadow-[0_8px_24px_-14px_rgba(20,184,166,0.6)] dark:border-turquesa/40 dark:bg-turquesa/10'
          : 'border-borde bg-tarjeta'
      }`}
    >
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-texto">
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          className="h-4 w-4 text-acento"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M7 3v3M17 3v3M4 9h16M5 5.5h14a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1Z" />
        </svg>
        {diaVacio ? 'Este día no tiene turnos. Próximos turnos:' : 'Próximos turnos:'}
      </span>
      <ul className="flex flex-wrap gap-2">
        {dias.map((dia) => (
          <li key={dia.fecha}>
            <button
              type="button"
              onClick={() => alElegir(dia.fecha)}
              className="accion-pill inline-flex min-h-11 items-center gap-1.5 rounded-full border border-marca-200 bg-tarjeta px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap text-acento-fuerte hover:border-acento hover:bg-marca-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-foco focus-visible:ring-offset-2 dark:border-turquesa/30 dark:text-turquesa dark:hover:bg-turquesa/20"
            >
              {etiquetaDeDia(dia.fecha)}
              <span className="rounded-full bg-marca-700 px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                <span aria-hidden="true">{dia.cantidad}</span>
                <span className="sr-only">{dia.cantidad === 1 ? ', 1 turno' : `, ${dia.cantidad} turnos`}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
