import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ManualProfesional } from './ManualProfesional'

/** Spec manual-publico, "Sección del profesional". */
describe('ManualProfesional (#profesional)', () => {
  function seccion() {
    render(<ManualProfesional />)
    return screen.getByRole('region', { name: 'Profesional' })
  }

  it('es la sección #profesional con sus funciones como h3', () => {
    const elemento = seccion()

    expect(elemento).toHaveAttribute('id', 'profesional')
    expect(within(elemento).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Consultar Mi agenda del día',
      'Registrar la asistencia de tus pacientes',
      'Consultar Mi ausentismo',
    ])
  })

  it('explica que "Mi agenda" muestra solo los turnos del profesional autenticado', () => {
    seccion()
    const agenda = screen.getByRole('article', { name: 'Consultar Mi agenda del día' })

    expect(agenda).toHaveTextContent(/Mi agenda/)
    expect(agenda).toHaveTextContent(/solo tus turnos/i)
  })

  it('explica el registro de asistencia de sus pacientes', () => {
    seccion()
    const asistencia = screen.getByRole('article', { name: 'Registrar la asistencia de tus pacientes' })

    expect(asistencia).toHaveTextContent(/Asistió/)
    expect(asistencia).toHaveTextContent(/Ausente con aviso/)
  })
})
