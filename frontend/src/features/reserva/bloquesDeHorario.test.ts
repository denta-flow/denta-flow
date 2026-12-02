import { describe, expect, it } from 'vitest'
import { agruparPorBloque, bloqueDe } from './bloquesDeHorario'

function hueco(hora: string) {
  return { inicio: `2026-12-02T${hora}:00-03:00`, fin: `2026-12-02T${hora}:30-03:00`, profesionalId: 1 }
}

describe('bloques de horario de la reserva (C-25)', () => {
  it('mañana antes de las 13:00, tarde de 13:00 a 19:59 y noche desde las 20:00', () => {
    expect(bloqueDe('08:00')).toBe('Mañana')
    expect(bloqueDe('12:59')).toBe('Mañana')
    expect(bloqueDe('13:00')).toBe('Tarde')
    expect(bloqueDe('19:59')).toBe('Tarde')
    expect(bloqueDe('20:00')).toBe('Noche')
  })

  it('agrupa en orden y deja solo los bloques con horarios', () => {
    const bloques = agruparPorBloque([hueco('14:00'), hueco('09:00'), hueco('09:30')])

    expect(bloques.map((bloque) => bloque.nombre)).toEqual(['Mañana', 'Tarde'])
    expect(bloques[0].huecos.map((h) => h.inicio.slice(11, 16))).toEqual(['09:00', '09:30'])
  })
})
