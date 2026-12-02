import { horaDe } from './fechasDelConsultorio'
import type { HuecoPublico } from './reservaApi'

export type NombreDeBloque = 'Mañana' | 'Tarde' | 'Noche'

export interface BloqueDeHorario {
  nombre: NombreDeBloque
  huecos: HuecoPublico[]
}

/** Bloque de una hora del consultorio: mañana antes de las 13:00, tarde de 13:00 a 19:59 y noche desde las 20:00. */
export function bloqueDe(hora: string): NombreDeBloque {
  if (hora < '13:00') return 'Mañana'
  if (hora < '20:00') return 'Tarde'
  return 'Noche'
}

/** Agrupa los horarios libres por bloque, en orden, y deja solo los bloques con horarios (C-25). */
export function agruparPorBloque(huecos: HuecoPublico[]): BloqueDeHorario[] {
  const orden: NombreDeBloque[] = ['Mañana', 'Tarde', 'Noche']
  return orden
    .map((nombre) => ({ nombre, huecos: huecos.filter((hueco) => bloqueDe(horaDe(hueco.inicio)) === nombre) }))
    .filter((bloque) => bloque.huecos.length > 0)
}
