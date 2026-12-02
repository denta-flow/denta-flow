import { z } from 'zod'
import { AMBITOS_BLOQUEO, DIAS_SEMANA, MOTIVOS_BLOQUEO, type Horario, type Parametro } from './api'

/**
 * Validación de los formularios de configuración (C-26, design D5): las mismas reglas que el backend, solo por
 * usabilidad; la API vuelve a validar todo.
 */

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/
const FECHA_Y_HORA = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/

export const esquemaFranja = z
  .object({
    dia: z.enum(DIAS_SEMANA),
    inicio: z.string().trim().regex(HORA, 'Usá el formato HH:mm, por ejemplo 09:00'),
    fin: z.string().trim().regex(HORA, 'Usá el formato HH:mm, por ejemplo 13:00'),
  })
  .superRefine((franja, ctx) => {
    if (HORA.test(franja.inicio) && HORA.test(franja.fin) && franja.fin <= franja.inicio) {
      ctx.addIssue({ code: 'custom', path: ['fin'], message: 'La hora de fin tiene que ser posterior al inicio' })
    }
  })

export type EntradaFranja = z.input<typeof esquemaFranja>

export const esquemaBloqueo = z
  .object({
    ambito: z.enum(AMBITOS_BLOQUEO),
    profesionalId: z.string(),
    sillonId: z.string(),
    desde: z.string().regex(FECHA_Y_HORA, 'Indicá la fecha y la hora de inicio'),
    hasta: z.string().regex(FECHA_Y_HORA, 'Indicá la fecha y la hora de fin'),
    motivo: z.enum(MOTIVOS_BLOQUEO),
    detalle: z.string().trim().max(200, 'El detalle no puede superar los 200 caracteres'),
  })
  .superRefine((bloqueo, ctx) => {
    if (bloqueo.ambito === 'PROFESIONAL' && bloqueo.profesionalId === '') {
      ctx.addIssue({ code: 'custom', path: ['profesionalId'], message: 'Elegí el profesional' })
    }
    if (bloqueo.ambito === 'SILLON' && bloqueo.sillonId === '') {
      ctx.addIssue({ code: 'custom', path: ['sillonId'], message: 'Elegí el sillón' })
    }
    if (FECHA_Y_HORA.test(bloqueo.desde) && FECHA_Y_HORA.test(bloqueo.hasta) && bloqueo.hasta <= bloqueo.desde) {
      ctx.addIssue({ code: 'custom', path: ['hasta'], message: 'El fin tiene que ser posterior al inicio' })
    }
  })

export type EntradaBloqueo = z.input<typeof esquemaBloqueo>

/**
 * Instante para la API desde un `datetime-local` del consultorio. Argentina no tiene horario de verano: el
 * desplazamiento es siempre -03:00 (mismo criterio que `inicioEnConsultorio` de la agenda).
 */
export function instanteDelConsultorio(fechaYHora: string): string {
  return `${fechaYHora}:00-03:00`
}

/** Mensaje de error de un valor de parámetro, o `null` si es válido (mismas reglas que `ClaveParametro`). */
export function errorDeParametro(parametro: Parametro, valor: string): string | null {
  if (parametro.tipo === 'entero') {
    const texto = valor.trim()
    const minimo = parametro.minimo ?? 0
    const maximo = parametro.maximo ?? Number.MAX_SAFE_INTEGER
    if (!/^-?\d{1,9}$/.test(texto) || Number(texto) < minimo || Number(texto) > maximo) {
      return `Ingresá un número entero entre ${minimo} y ${maximo}`
    }
    return null
  }
  if (valor.trim() === '') {
    return 'El texto no puede quedar vacío'
  }
  const maximo = parametro.longitudMaxima ?? Number.MAX_SAFE_INTEGER
  return valor.trim().length > maximo ? `El texto no puede superar los ${maximo} caracteres` : null
}

/** Franjas agrupadas por día (lunes primero) y ordenadas por hora de inicio. */
export function horarioPorDia(horarios: Horario[]): Record<(typeof DIAS_SEMANA)[number], Horario[]> {
  const agrupado = Object.fromEntries(DIAS_SEMANA.map((dia) => [dia, [] as Horario[]])) as Record<
    (typeof DIAS_SEMANA)[number],
    Horario[]
  >
  for (const horario of horarios) {
    agrupado[horario.dia].push(horario)
  }
  for (const dia of DIAS_SEMANA) {
    agrupado[dia].sort((a, b) => a.inicio.localeCompare(b.inicio))
  }
  return agrupado
}
