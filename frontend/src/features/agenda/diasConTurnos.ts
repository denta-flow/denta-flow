import type { TurnoDeAgenda } from './api'
import { fechaDeInstante, sumarDias, ZONA_CONSULTORIO, type RangoAgenda } from './fechas'

/** Días hacia adelante que se revisan: dos rangos de 7 (el máximo que acepta la agenda), como la reserva online. */
export const DIAS_DE_PROXIMOS = 14
/** Cuántos días con turnos se ofrecen como acceso rápido. */
const MAXIMO_DE_DIAS = 5

/** Rangos que se piden: del día siguiente al mostrado en adelante, de a 7 días. */
export function rangosDeProximos(fecha: string): RangoAgenda[] {
  return [
    { desde: sumarDias(fecha, 1), hasta: sumarDias(fecha, 7) },
    { desde: sumarDias(fecha, 8), hasta: sumarDias(fecha, DIAS_DE_PROXIMOS) },
  ]
}

export interface DiaConTurnos {
  fecha: string
  cantidad: number
}

/** Agrupa los turnos por día del consultorio, en orden, y deja los primeros `maximo` días. */
export function diasConTurnos(turnos: TurnoDeAgenda[], maximo = MAXIMO_DE_DIAS): DiaConTurnos[] {
  const porDia = new Map<string, number>()
  for (const turno of turnos) {
    const dia = fechaDeInstante(turno.inicio)
    porDia.set(dia, (porDia.get(dia) ?? 0) + 1)
  }
  return [...porDia.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, maximo)
    .map(([fecha, cantidad]) => ({ fecha, cantidad }))
}

const DIA_SEMANA = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA_CONSULTORIO, weekday: 'long' })
const MES_CORTO = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA_CONSULTORIO, month: 'short' })

/** "Viernes 4 dic" para "2026-12-04". */
export function etiquetaDeDia(fecha: string): string {
  // Mediodía del consultorio (15:00 UTC): cae en el mismo día civil en cualquier zona del navegador.
  const instante = new Date(`${fecha}T15:00:00Z`)
  const dia = DIA_SEMANA.format(instante)
  const mes = MES_CORTO.format(instante).replace('.', '')
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${Number(fecha.slice(8, 10))} ${mes}`
}
