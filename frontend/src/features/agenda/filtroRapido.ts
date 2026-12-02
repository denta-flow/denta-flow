import { ESTADOS_TURNO, type EstadoTurno, type TurnoDeAgenda } from './api'

/**
 * Filtro rápido de la agenda (C-25, D13): trabaja sobre los turnos que la pantalla ya cargó, sin volver a pedir nada a
 * la API. No busca por DNI porque la agenda no lo recibe (Ley 25.326, spec agenda-interna); busca por paciente,
 * prestación, profesional y sillón.
 */
export type EstadoDelFiltroRapido = EstadoTurno | 'todos'

/** Rótulos de los botones de estado, en plural para no confundirse con el badge de cada turno. */
export const ROTULOS_DEL_FILTRO_RAPIDO: Record<EstadoDelFiltroRapido, string> = {
  todos: 'Todos',
  pendiente: 'Pendientes',
  confirmado: 'Confirmados',
  asistio: 'Asistieron',
  ausente: 'Ausentes',
  ausente_con_aviso: 'Avisaron ausencia',
  cancelado: 'Cancelados',
}

/** Minúsculas y sin tildes: "martín" encuentra "Martín" y "limpieza" encuentra "LIMPIEZA". */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

function textoBuscable(turno: TurnoDeAgenda): string {
  return normalizarTexto(
    [
      turno.paciente.nombre,
      turno.paciente.apellido,
      turno.prestacion.nombre,
      turno.profesional.nombre,
      turno.profesional.apellido,
      turno.sillon.nombre,
    ].join(' '),
  )
}

/** Cada palabra buscada tiene que aparecer en algún dato del turno (en cualquier orden). */
export function filtrarTurnos(turnos: TurnoDeAgenda[], texto: string, estado: EstadoDelFiltroRapido): TurnoDeAgenda[] {
  const palabras = normalizarTexto(texto).split(/\s+/).filter((palabra) => palabra !== '')
  return turnos.filter((turno) => {
    if (estado !== 'todos' && turno.estado !== estado) {
      return false
    }
    const buscable = textoBuscable(turno)
    return palabras.every((palabra) => buscable.includes(palabra))
  })
}

/** Cantidad de turnos por estado, para los botones del filtro (solo se muestran los que tienen turnos). */
export function contarPorEstado(turnos: TurnoDeAgenda[]): Record<EstadoTurno, number> {
  const conteo = Object.fromEntries(ESTADOS_TURNO.map((estado) => [estado, 0])) as Record<EstadoTurno, number>
  turnos.forEach((turno) => {
    conteo[turno.estado] += 1
  })
  return conteo
}
