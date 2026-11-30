import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ManualPaciente } from './ManualPaciente'

/** Spec manual-publico, "Sección del paciente". */
describe('ManualPaciente (#paciente)', () => {
  function seccion() {
    render(<ManualPaciente />)
    return screen.getByRole('region', { name: 'Paciente' })
  }

  function funcion(titulo: string) {
    return screen.getByRole('article', { name: titulo })
  }

  it('es la sección #paciente con sus funciones como h3', () => {
    const elemento = seccion()

    expect(elemento).toHaveAttribute('id', 'paciente')
    expect(within(elemento).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Reservar un turno online',
      'Confirmar tu turno desde el recordatorio',
      'Cancelar o reprogramar tu turno',
      'Lista de espera',
      'Tus datos personales (Ley 25.326)',
    ])
  })

  it('explica la reserva sin registro: prestación, profesional, horario, datos y consentimiento', () => {
    seccion()
    const reserva = funcion('Reservar un turno online')
    const pasos = within(reserva).getAllByRole('listitem').map((paso) => paso.textContent ?? '')

    expect(reserva).toHaveTextContent(/sin crear una cuenta/i)
    expect(pasos.some((paso) => /Reservar un turno/.test(paso))).toBe(true)
    expect(pasos.some((paso) => /prestación/i.test(paso))).toBe(true)
    expect(pasos.some((paso) => /Cualquier profesional/.test(paso))).toBe(true)
    expect(pasos.some((paso) => /día y (el )?horario/i.test(paso))).toBe(true)
    expect(pasos.some((paso) => /DNI/.test(paso) && /teléfono/i.test(paso) && /email/i.test(paso))).toBe(true)
    expect(pasos.some((paso) => /Leí y acepto el aviso de privacidad/.test(paso))).toBe(true)
  })

  it('explica la confirmación con un toque desde el recordatorio y el reenvío del aviso (C-18, C-22)', () => {
    seccion()
    const confirmar = funcion('Confirmar tu turno desde el recordatorio')

    expect(confirmar).toHaveTextContent(/24 horas antes/)
    expect(confirmar).toHaveTextContent(/Confirmar mi turno/)
    expect(confirmar).toHaveTextContent(/un solo toque/i)
    expect(confirmar).toHaveTextContent(/6 horas/)
    expect(confirmar).toHaveTextContent(/WhatsApp/)
  })

  it('explica cancelar y reprogramar con el enlace del email dentro de la anticipación mínima (C-17)', () => {
    seccion()
    const gestionar = funcion('Cancelar o reprogramar tu turno')

    expect(gestionar).toHaveTextContent(/enlace/i)
    expect(gestionar).toHaveTextContent(/Confirmar cancelación/)
    expect(gestionar).toHaveTextContent(/Confirmar nuevo horario/)
    expect(gestionar).toHaveTextContent(/anticipación mínima/i)
    expect(gestionar).toHaveTextContent(/24 horas/)
  })

  it('explica la oferta de la lista de espera (C-20)', () => {
    seccion()
    expect(funcion('Lista de espera')).toHaveTextContent(/Aceptar turno/)
  })

  it('informa el aviso de privacidad y los derechos de la Ley 25.326', () => {
    seccion()
    const privacidad = funcion('Tus datos personales (Ley 25.326)')

    expect(privacidad).toHaveTextContent(/aviso de privacidad/i)
    expect(privacidad).toHaveTextContent(/acceso, rectificación y supresión/i)
  })
})
