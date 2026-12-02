import { z } from 'zod'

/**
 * Alta en la lista de espera (C-27, design D7; spec lista-de-espera "Franja horaria clínica"). Las horas salen de la
 * jornada clínica (08:00 a 20:00 cada 30 minutos); la franja lleva las dos horas o ninguna ("Todo el día") y la hora
 * hasta tiene que ser posterior. El backend repite la validación (C-20).
 */

export const INICIO_DE_JORNADA = '08:00'
export const FIN_DE_JORNADA = '20:00'
const PASO_EN_MINUTOS = 30

export const FRANJAS = {
  manana: { desde: '09:00', hasta: '13:00' },
  tarde: { desde: '14:00', hasta: '18:00' },
} as const

function minutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

function hora(totalMinutos: number): string {
  return `${String(Math.floor(totalMinutos / 60)).padStart(2, '0')}:${String(totalMinutos % 60).padStart(2, '0')}`
}

export function horariosClinicos(): string[] {
  const horarios: string[] = []
  for (let actual = minutos(INICIO_DE_JORNADA); actual <= minutos(FIN_DE_JORNADA); actual += PASO_EN_MINUTOS) {
    horarios.push(hora(actual))
  }
  return horarios
}

const HORARIOS = new Set(horariosClinicos())
const UNA_SOLA_HORA = 'Elegí las dos horas o tocá «Todo el día»'

export const esquemaListaEspera = z
  .object({
    prestacionId: z.string().min(1, 'Elegí una prestación'),
    profesionalId: z.string(),
    fechaDesde: z.string().min(1, 'Elegí la fecha desde'),
    fechaHasta: z.string().min(1, 'Elegí la fecha hasta'),
    horaDesde: z.string(),
    horaHasta: z.string(),
  })
  .superRefine((datos, ctx) => {
    if (datos.fechaDesde !== '' && datos.fechaHasta !== '' && datos.fechaHasta < datos.fechaDesde) {
      ctx.addIssue({
        code: 'custom',
        path: ['fechaHasta'],
        message: 'La fecha hasta no puede ser anterior a la fecha desde',
      })
    }
    const { horaDesde, horaHasta } = datos
    if (horaDesde === '' && horaHasta === '') {
      return
    }
    if (horaDesde === '' || horaHasta === '') {
      ctx.addIssue({ code: 'custom', path: [horaDesde === '' ? 'horaDesde' : 'horaHasta'], message: UNA_SOLA_HORA })
      return
    }
    if (!HORARIOS.has(horaDesde)) {
      ctx.addIssue({ code: 'custom', path: ['horaDesde'], message: 'Elegí un horario de la jornada (08:00 a 20:00)' })
    }
    if (!HORARIOS.has(horaHasta)) {
      ctx.addIssue({ code: 'custom', path: ['horaHasta'], message: 'Elegí un horario de la jornada (08:00 a 20:00)' })
    } else if (minutos(horaHasta) <= minutos(horaDesde)) {
      ctx.addIssue({ code: 'custom', path: ['horaHasta'], message: 'La hora hasta debe ser posterior a la hora desde' })
    }
  })

export type DatosListaEspera = z.infer<typeof esquemaListaEspera>

export const VALORES_INICIALES: DatosListaEspera = {
  prestacionId: '',
  profesionalId: '',
  fechaDesde: '',
  fechaHasta: '',
  horaDesde: '',
  horaHasta: '',
}
