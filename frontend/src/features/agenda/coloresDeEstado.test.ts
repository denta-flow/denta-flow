import { describe, expect, it } from 'vitest'
import { ESTADOS_TURNO } from './api'
import { BORDE_DE_ESTADO, CLASES_DE_ESTADO } from './coloresDeEstado'

describe('badges por estado (C-25, spec identidad-visual "Paleta y tokens visuales")', () => {
  it('cada uno de los seis estados tiene un badge con colores propios', () => {
    const clases = ESTADOS_TURNO.map((estado) => CLASES_DE_ESTADO[estado])

    expect(new Set(clases).size).toBe(ESTADOS_TURNO.length)
  })

  it('cada estado tiene un borde lateral propio para la tarjeta de la agenda', () => {
    const bordes = ESTADOS_TURNO.map((estado) => BORDE_DE_ESTADO[estado])

    expect(new Set(bordes).size).toBe(ESTADOS_TURNO.length)
    bordes.forEach((borde) => expect(borde).toMatch(/^border-l-/))
  })
})
