import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ManualRecepcion } from './ManualRecepcion'

/** Spec manual-publico, "Sección de recepción". */
describe('ManualRecepcion (#recepcion)', () => {
  function seccion() {
    render(<ManualRecepcion />)
    return screen.getByRole('region', { name: 'Recepción' })
  }

  function funcion(titulo: string) {
    return screen.getByRole('article', { name: titulo })
  }

  it('es la sección #recepcion con sus funciones como h3', () => {
    const elemento = seccion()

    expect(elemento).toHaveAttribute('id', 'recepcion')
    expect(within(elemento).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Ingresar al panel',
      'Consultar la agenda',
      'Cargar un turno',
      'Cargar un sobreturno',
      'Registrar la asistencia',
      'Recordar un turno por WhatsApp',
      'Gestionar la lista de espera',
      'Consultar el ausentismo',
    ])
  })

  it('explica las vistas diaria y semanal, los filtros por profesional y sillón y la alerta de C-22', () => {
    seccion()
    const agenda = funcion('Consultar la agenda')

    expect(agenda).toHaveTextContent(/Día/)
    expect(agenda).toHaveTextContent(/Semana/)
    expect(agenda).toHaveTextContent(/profesional/i)
    expect(agenda).toHaveTextContent(/sillón/i)
    expect(agenda).toHaveTextContent(/Sin confirmar: se reenvió el aviso/)
  })

  it('explica la carga manual sin solapamientos ni bloqueos', () => {
    seccion()
    const carga = funcion('Cargar un turno')

    expect(carga).toHaveTextContent(/Nuevo turno/)
    expect(carga).toHaveTextContent(/Buscar paciente/)
    expect(carga).toHaveTextContent(/superpon/i)
    expect(carga).toHaveTextContent(/bloqueo/i)
    expect(carga).toHaveTextContent(/Horarios libres cercanos/)
  })

  it('explica el sobreturno explícito, confirmado y auditado', () => {
    seccion()
    const sobreturno = funcion('Cargar un sobreturno')

    expect(sobreturno).toHaveTextContent(/Cargar sobreturno/)
    expect(sobreturno).toHaveTextContent(/Confirmar sobreturno/)
    expect(sobreturno).toHaveTextContent(/auditoría/i)
  })

  it('explica los tres estados de asistencia', () => {
    seccion()
    const asistencia = funcion('Registrar la asistencia')

    expect(asistencia).toHaveTextContent(/Asistió/)
    expect(asistencia).toHaveTextContent(/Ausente con aviso/)
    expect(asistencia).toHaveTextContent(/"Ausente"/)
    expect(asistencia).toHaveTextContent(/desde el inicio del turno/i)
  })

  it('explica el recordatorio prellenado por WhatsApp sin envío automático (C-21)', () => {
    seccion()
    const whatsapp = funcion('Recordar un turno por WhatsApp')

    expect(whatsapp).toHaveTextContent(/wa\.me/)
    expect(whatsapp).toHaveTextContent(/Abrir WhatsApp/)
    expect(whatsapp).toHaveTextContent(/no envía nada por su cuenta/i)
  })

  it('explica la lista de espera y el ausentismo (C-20, C-23)', () => {
    seccion()

    expect(funcion('Gestionar la lista de espera')).toHaveTextContent(/Agregar a lista de espera/)
    expect(funcion('Consultar el ausentismo')).toHaveTextContent(/franja horaria/i)
  })
})
