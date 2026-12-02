import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EtiquetaDeListaEspera } from './EtiquetaDeListaEspera'

describe('badge de estado de la lista de espera (C-25)', () => {
  it.each([
    ['activa', 'Activa', 'amber'],
    ['ofrecida', 'Ofrecida', 'cyan'],
    ['atendida', 'Atendida', 'emerald'],
    ['vencida', 'Vencida', 'rose'],
  ] as const)('%s se lee "%s" y usa su color semántico en claro y en oscuro', (estado, texto, color) => {
    render(<EtiquetaDeListaEspera estado={estado} />)

    const badge = screen.getByText(texto)
    expect(badge).toHaveAttribute('data-estado-lista', estado)
    expect(badge.className).toContain(`bg-${color}-50`)
    expect(badge.className).toContain(`dark:bg-${color}-400/15`)
  })
})
