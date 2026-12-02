import { useId } from 'react'
import { agruparPorBloque } from './bloquesDeHorario'
import { CLASES_TARJETA_HORA } from './estilosReserva'
import { horaDe } from './fechasDelConsultorio'
import type { HuecoPublico } from './reservaApi'

interface GrillaDeHorariosProps {
  huecos: HuecoPublico[]
  /** Inicio del horario elegido, si hay; sin él los botones no exponen `aria-pressed`. */
  elegido?: string | null
  alElegir: (hueco: HuecoPublico) => void
}

/**
 * Horarios libres del día agrupados en Mañana, Tarde y Noche (C-25), solo los bloques que tienen horarios. Todo queda
 * dentro del grupo "Horarios"; cada bloque es un subgrupo con su título.
 */
export function GrillaDeHorarios({ huecos, elegido, alElegir }: GrillaDeHorariosProps) {
  const id = useId()
  return (
    <div role="group" aria-label="Horarios" className="flex flex-col gap-4">
      {agruparPorBloque(huecos).map((bloque) => (
        <div key={bloque.nombre} role="group" aria-labelledby={`${id}-${bloque.nombre}`} className="flex flex-col gap-2">
          <h3
            id={`${id}-${bloque.nombre}`}
            className="flex items-center gap-2 text-xs font-semibold tracking-wider text-texto-suave uppercase"
          >
            {bloque.nombre}
            <span aria-hidden="true" className="h-px flex-1 bg-borde" />
          </h3>
          <div className="grid grid-cols-3 gap-2 min-[400px]:grid-cols-4 sm:grid-cols-6">
            {bloque.huecos.map((opcion) => (
              <button
                key={opcion.inicio}
                type="button"
                className={CLASES_TARJETA_HORA}
                aria-pressed={elegido === undefined ? undefined : opcion.inicio === elegido}
                onClick={() => alElegir(opcion)}
              >
                {horaDe(opcion.inicio)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
