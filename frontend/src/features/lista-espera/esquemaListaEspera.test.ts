import { describe, expect, it } from 'vitest'
import { esquemaListaEspera, FRANJAS, horariosClinicos } from './esquemaListaEspera'

/** Spec lista-de-espera "Franja horaria clínica" (C-27, design D7). */

const VALIDO = {
  prestacionId: '2',
  profesionalId: '',
  fechaDesde: '2026-12-07',
  fechaHasta: '2026-12-11',
  horaDesde: '',
  horaHasta: '',
}

function errores(datos: Partial<typeof VALIDO>) {
  const resultado = esquemaListaEspera.safeParse({ ...VALIDO, ...datos })
  return resultado.success ? {} : Object.fromEntries(resultado.error.issues.map((i) => [i.path.join('.'), i.message]))
}

describe('horarios clínicos', () => {
  it('van de 08:00 a 20:00 cada 30 minutos', () => {
    const horarios = horariosClinicos()
    expect(horarios[0]).toBe('08:00')
    expect(horarios[1]).toBe('08:30')
    expect(horarios.at(-1)).toBe('20:00')
    expect(horarios).toHaveLength(25)
    expect(horarios).not.toContain('00:00')
  })

  it('los atajos de mañana y tarde son franjas clínicas válidas', () => {
    expect(FRANJAS.manana).toEqual({ desde: '09:00', hasta: '13:00' })
    expect(FRANJAS.tarde).toEqual({ desde: '14:00', hasta: '18:00' })
    expect(errores({ horaDesde: FRANJAS.tarde.desde, horaHasta: FRANJAS.tarde.hasta })).toEqual({})
  })
})

describe('esquema de alta en la lista de espera', () => {
  it('acepta todo el día (sin franja) y una franja válida', () => {
    expect(errores({})).toEqual({})
    expect(errores({ horaDesde: '09:00', horaHasta: '09:30' })).toEqual({})
  })

  it('rechaza una franja que termina antes o a la misma hora que empieza', () => {
    expect(errores({ horaDesde: '17:30', horaHasta: '08:00' })).toEqual({
      horaHasta: 'La hora hasta debe ser posterior a la hora desde',
    })
    expect(errores({ horaDesde: '10:00', horaHasta: '10:00' }).horaHasta).toBeDefined()
  })

  it('rechaza una franja con una sola hora', () => {
    expect(errores({ horaDesde: '09:00' }).horaHasta).toBe('Elegí las dos horas o tocá «Todo el día»')
    expect(errores({ horaHasta: '13:00' }).horaDesde).toBe('Elegí las dos horas o tocá «Todo el día»')
  })

  it('rechaza horas fuera de la jornada clínica', () => {
    expect(errores({ horaDesde: '17:30', horaHasta: '00:00' }).horaHasta).toBeDefined()
    expect(errores({ horaDesde: '07:00', horaHasta: '09:00' }).horaDesde).toBeDefined()
  })

  it('exige prestación y fechas, con la fecha hasta igual o posterior', () => {
    expect(errores({ prestacionId: '' }).prestacionId).toBe('Elegí una prestación')
    expect(errores({ fechaDesde: '' }).fechaDesde).toBe('Elegí la fecha desde')
    expect(errores({ fechaHasta: '2026-12-01' }).fechaHasta).toBe('La fecha hasta no puede ser anterior a la fecha desde')
  })
})
