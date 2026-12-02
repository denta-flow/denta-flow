import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BotonDeDia } from './BotonDeDia'
import { proximosDias } from './fechasDelConsultorio'

describe('tarjeta de día de la reserva (C-25)', () => {
  it('arma el día de la semana y la fecha compacta en la zona del consultorio', () => {
    // 01:00 UTC del 3/12 todavía es el 2/12 en Argentina.
    const [primero, segundo] = proximosDias(new Date('2026-12-03T01:00:00Z'), 2)

    expect(primero).toMatchObject({ fecha: '2026-12-02', diaSemana: 'mié', diaYMes: '02/12' })
    expect(segundo).toMatchObject({ fecha: '2026-12-03', diaSemana: 'jue', diaYMes: '03/12' })
  })

  it('muestra dos líneas sin cortes, indica el elegido y avisa la fecha al elegir', async () => {
    const alElegir = vi.fn()
    const [dia] = proximosDias(new Date('2026-12-02T15:00:00Z'), 1)
    render(<BotonDeDia dia={dia} elegido alElegir={alElegir} />)

    const boton = screen.getByRole('button', { name: 'mié 02/12' })
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    expect(boton.className).toContain('whitespace-nowrap')

    await userEvent.setup().click(boton)
    expect(alElegir).toHaveBeenCalledWith('2026-12-02')
  })
})
