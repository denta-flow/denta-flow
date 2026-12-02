import { ESTADOS_TURNO, type TurnoDeAgenda } from './api'
import { contarPorEstado, ROTULOS_DEL_FILTRO_RAPIDO, type EstadoDelFiltroRapido } from './filtroRapido'

interface FiltroRapidoDeTurnosProps {
  turnos: TurnoDeAgenda[]
  texto: string
  estado: EstadoDelFiltroRapido
  alCambiarTexto: (texto: string) => void
  alCambiarEstado: (estado: EstadoDelFiltroRapido) => void
}

const CLASES_OPCION =
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foco'

/**
 * Barra de filtro rápido de la agenda (spec identidad-visual "Filtro rápido de la agenda"): búsqueda por texto y botones
 * de estado con su cantidad, sobre los turnos ya cargados. No cambia la URL ni la consulta a la API.
 */
export function FiltroRapidoDeTurnos({ turnos, texto, estado, alCambiarTexto, alCambiarEstado }: FiltroRapidoDeTurnosProps) {
  const conteo = contarPorEstado(turnos)
  const opciones: EstadoDelFiltroRapido[] = ['todos', ...ESTADOS_TURNO.filter((posible) => conteo[posible] > 0)]

  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,20rem)_1fr] md:items-center">
      <div className="relative">
        <label htmlFor="filtro-rapido-turnos" className="sr-only">
          Buscar en los turnos cargados
        </label>
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-texto-suave"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id="filtro-rapido-turnos"
          type="search"
          value={texto}
          onChange={(evento) => alCambiarTexto(evento.target.value)}
          placeholder="Paciente, prestación, profesional o sillón"
          autoComplete="off"
          className="w-full rounded-lg border border-slate-400 bg-tarjeta py-2 pr-3 pl-9 text-sm text-texto shadow-sm placeholder:text-texto-suave focus:outline-none focus-visible:ring-2 focus-visible:ring-foco"
        />
      </div>
      <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        {opciones.map((opcion) => {
          const activo = opcion === estado
          const cantidad = opcion === 'todos' ? turnos.length : conteo[opcion]
          return (
            <button
              key={opcion}
              type="button"
              aria-pressed={activo}
              onClick={() => alCambiarEstado(opcion)}
              className={`${CLASES_OPCION} ${
                activo
                  ? 'border-acento bg-marca-50 text-acento-fuerte'
                  : 'border-borde bg-tarjeta text-texto-suave hover:border-acento hover:text-texto'
              }`}
            >
              {ROTULOS_DEL_FILTRO_RAPIDO[opcion]}{' '}
              <span className="rounded-full bg-tarjeta-suave px-1.5 text-xs tabular-nums">{cantidad}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
