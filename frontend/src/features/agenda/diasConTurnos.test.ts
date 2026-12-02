import { describe, expect, it } from 'vitest'
import type { TurnoDeAgenda } from './api'
import { diasConTurnos, etiquetaDeDia, rangosDeProximos } from './diasConTurnos'

function turnoEn(inicio: string): TurnoDeAgenda {
  return { inicio } as TurnoDeAgenda
}

describe('próximos días con turnos (C-25)', () => {
  it('pide dos rangos de 7 días desde el día siguiente', () => {
    expect(rangosDeProximos('2026-12-02')).toEqual([
      { desde: '2026-12-03', hasta: '2026-12-09' },
      { desde: '2026-12-10', hasta: '2026-12-16' },
    ])
  })

  it('agrupa por día del consultorio, en orden, y corta en el máximo', () => {
    const turnos = [
      turnoEn('2026-12-04T13:00:00Z'),
      turnoEn('2026-12-03T12:00:00Z'),
      turnoEn('2026-12-04T12:00:00Z'),
      // 23:30 del 4/12 en Argentina, aunque en UTC ya sea el 5.
      turnoEn('2026-12-05T02:30:00Z'),
      turnoEn('2026-12-08T12:00:00Z'),
    ]

    expect(diasConTurnos(turnos)).toEqual([
      { fecha: '2026-12-03', cantidad: 1 },
      { fecha: '2026-12-04', cantidad: 3 },
      { fecha: '2026-12-08', cantidad: 1 },
    ])
    expect(diasConTurnos(turnos, 1)).toEqual([{ fecha: '2026-12-03', cantidad: 1 }])
  })

  it('etiqueta el día como "Viernes 4 dic"', () => {
    expect(etiquetaDeDia('2026-12-04')).toBe('Viernes 4 dic')
    expect(etiquetaDeDia('2026-12-02')).toBe('Miércoles 2 dic')
  })
})
