import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { PasoConfirmacion } from './PasoConfirmacion'
import { ProgresoDeReserva } from './ProgresoDeReserva'

function pasos() {
  const barra = screen.getByRole('list', { name: 'Progreso de la reserva' })
  return within(barra).getAllByRole('listitem')
}

describe('reserva en tres pasos visuales (C-25, spec identidad-visual "Reserva en tres pasos visuales")', () => {
  it('muestra los tres pasos y marca la prestación como actual al empezar', () => {
    render(<ProgresoDeReserva paso="prestacion" />)

    expect(pasos().map((paso) => paso.textContent)).toEqual([
      expect.stringContaining('Prestación'),
      expect.stringContaining('Profesional y horario'),
      expect.stringContaining('Tus datos'),
    ])
    expect(pasos()[0]).toHaveAttribute('aria-current', 'step')
    expect(pasos()[1]).not.toHaveAttribute('aria-current')
  })

  it.each(['profesional', 'horario'] as const)('en el sub-paso %s el paso actual es "Profesional y horario"', (paso) => {
    render(<ProgresoDeReserva paso={paso} />)

    expect(pasos()[1]).toHaveAttribute('aria-current', 'step')
    expect(pasos()[0]).toHaveTextContent('completado')
  })

  it('en los datos el paso actual es "Tus datos" y los dos anteriores están completados', () => {
    render(<ProgresoDeReserva paso="datos" />)

    expect(pasos()[2]).toHaveAttribute('aria-current', 'step')
    expect(pasos()[0]).toHaveTextContent('completado')
    expect(pasos()[1]).toHaveTextContent('completado')
  })

  it('con la reserva confirmada no hay paso actual y los tres están completados', () => {
    render(<ProgresoDeReserva paso="confirmacion" />)

    pasos().forEach((paso) => {
      expect(paso).not.toHaveAttribute('aria-current')
      expect(paso).toHaveTextContent('completado')
    })
  })
})

describe('comprobante compartible (C-25, spec identidad-visual "Comprobante de reserva compartible")', () => {
  const RESERVA = {
    inicio: '2026-12-02T10:00:00-03:00',
    fin: '2026-12-02T10:30:00-03:00',
    prestacion: 'Limpieza',
    profesional: 'Laura Ejemplo',
    estado: 'pendiente',
  }

  function renderizarConfirmacion(alReservarOtro = vi.fn()) {
    render(
      <MemoryRouter>
        <PasoConfirmacion reserva={RESERVA} alReservarOtro={alReservarOtro} />
      </MemoryRouter>,
    )
    return alReservarOtro
  }

  it('ofrece guardarlo en WhatsApp con fecha, hora, prestación y profesional', () => {
    renderizarConfirmacion()

    const enlace = screen.getByRole('link', { name: 'Guardar en WhatsApp' })
    const href = enlace.getAttribute('href') ?? ''
    expect(href).toMatch(/^https:\/\/wa\.me\/\?text=/)
    const texto = decodeURIComponent(href.split('text=')[1])
    expect(texto).toContain('02/12/2026 10:00')
    expect(texto).toContain('Limpieza')
    expect(texto).toContain('Laura Ejemplo')
    expect(enlace).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('C-30: el texto del comprobante no lleva enlaces, tokens ni datos de contacto', () => {
    renderizarConfirmacion()

    const href = screen.getByRole('link', { name: 'Guardar en WhatsApp' }).getAttribute('href') ?? ''
    const texto = decodeURIComponent(href.split('text=')[1])
    expect(texto).not.toMatch(/https?:|token|turno\/|@|DNI/i)
  })

  it('ofrece imprimir el comprobante', () => {
    renderizarConfirmacion()

    expect(screen.getByRole('button', { name: 'Imprimir comprobante' })).toBeInTheDocument()
  })

  it('ofrece volver al inicio y reservar otro turno (C-25)', async () => {
    const alReservarOtro = renderizarConfirmacion()

    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reservar otro turno' }))
    expect(alReservarOtro).toHaveBeenCalledOnce()
  })
})
