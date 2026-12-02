import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GrillaDeHorarios } from './GrillaDeHorarios'

const HUECOS = ['09:00', '12:30', '20:15'].map((hora) => ({
  inicio: `2026-12-02T${hora}:00-03:00`,
  fin: `2026-12-02T${hora}:00-03:00`,
  profesionalId: 1,
}))

describe('grilla de horarios por bloques (C-25)', () => {
  it('muestra Mañana y Noche dentro del grupo "Horarios" y omite Tarde sin horarios', async () => {
    const alElegir = vi.fn()
    render(<GrillaDeHorarios huecos={HUECOS} elegido={null} alElegir={alElegir} />)

    const horarios = screen.getByRole('group', { name: 'Horarios' })
    const manana = within(horarios).getByRole('group', { name: 'Mañana' })
    expect(within(manana).getAllByRole('button').map((boton) => boton.textContent)).toEqual(['09:00', '12:30'])
    expect(within(horarios).getByRole('group', { name: 'Noche' })).toBeInTheDocument()
    expect(within(horarios).queryByRole('group', { name: 'Tarde' })).not.toBeInTheDocument()
    expect(within(manana).getByRole('button', { name: '09:00' })).toHaveAttribute('aria-pressed', 'false')

    await userEvent.setup().click(within(horarios).getByRole('button', { name: '20:15' }))
    expect(alElegir).toHaveBeenCalledWith(HUECOS[2])
  })
})
