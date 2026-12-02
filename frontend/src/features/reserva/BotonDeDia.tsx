import type { DiaDeReserva } from './fechasDelConsultorio'
import { CLASES_TARJETA_DIA } from './estilosReserva'

interface BotonDeDiaProps {
  dia: DiaDeReserva
  elegido: boolean
  alElegir: (fecha: string) => void
}

/**
 * Tarjeta de un día (C-25): "MIÉ" arriba y "02/12" en negrita abajo, sin saltos de línea. El nombre accesible es el
 * mismo texto ("mié 02/12"); `aria-pressed` indica el día elegido.
 */
export function BotonDeDia({ dia, elegido, alElegir }: BotonDeDiaProps) {
  return (
    <button type="button" className={CLASES_TARJETA_DIA} aria-pressed={elegido} onClick={() => alElegir(dia.fecha)}>
      <span className="text-xs font-semibold tracking-wider uppercase opacity-80">{dia.diaSemana}</span>{' '}
      <span className="text-base font-bold tabular-nums">{dia.diaYMes}</span>
    </button>
  )
}
