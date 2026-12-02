import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderizarEn, sesionDe, simularApi, type Manejador } from '../../test/apiSimulada'

/**
 * Spec lista-de-espera (C-27): profesionales filtrados por prestación, franja clínica con atajos, aviso del flujo
 * automático, WhatsApp de una oferta en curso y precarga del paciente por id. Datos ficticios.
 */

const PRESTACIONES = [
  { id: 2, nombre: 'Limpieza Dental y Profilaxis', duracionMinutos: 30, activa: true },
  { id: 4, nombre: 'Endodoncia / Conducto', duracionMinutos: 60, activa: true },
]
const PROFESIONALES = [
  { id: 10, nombre: 'Laura', apellido: 'Méndez', email: 'l@example.com', activo: true, prestacionIds: [2, 4] },
  { id: 11, nombre: 'Martín', apellido: 'Pereyra', email: 'm@example.com', activo: true, prestacionIds: [2] },
  { id: 12, nombre: 'Sofía', apellido: 'Quiroga', email: 's@example.com', activo: false, prestacionIds: [4] },
]

function entrada(id: number, estado: string) {
  return {
    id,
    pacienteId: 42,
    pacienteNombre: 'Ana Gómez',
    pacienteDni: '30111222',
    prestacionId: 2,
    prestacionNombre: 'Limpieza Dental y Profilaxis',
    profesionalId: null,
    profesionalNombre: estado === 'ofrecida' ? 'Laura Méndez' : null,
    fechaDesde: '2026-12-07',
    fechaHasta: '2026-12-11',
    horaDesde: null,
    horaHasta: null,
    estado,
    inicioOfrecido: estado === 'ofrecida' ? '2026-12-10T13:30:00Z' : null,
    ofrecidaHasta: estado === 'ofrecida' ? '2026-12-09T21:00:00Z' : null,
    creadoEn: '2026-12-02T12:00:00Z',
  }
}

function api(extra: Record<string, Manejador> = {}) {
  return simularApi({
    'GET /api/lista-espera': { status: 200, cuerpo: [entrada(1, 'activa'), entrada(2, 'ofrecida')] },
    'GET /api/prestaciones': { status: 200, cuerpo: PRESTACIONES },
    'GET /api/profesionales': { status: 200, cuerpo: PROFESIONALES },
    ...extra,
  })
}

function opcionesDe(select: HTMLElement): string[] {
  return within(select)
    .getAllByRole('option')
    .map((opcion) => opcion.textContent ?? '')
}

describe('ListaEsperaPage — mejoras de C-27', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('el profesional muestra "Cualquier profesional" y solo los activos que realizan la prestación', async () => {
    api()
    const usuario = userEvent.setup()
    renderizarEn('/panel/lista-espera', sesionDe('recepcion'))

    const prestacion = await screen.findByRole('combobox', { name: 'Prestación' })
    await waitFor(() => expect(opcionesDe(prestacion)).toContain('Endodoncia / Conducto'))
    await usuario.selectOptions(prestacion, '4')

    expect(opcionesDe(screen.getByRole('combobox', { name: 'Profesional' }))).toEqual([
      'Cualquier profesional',
      'Laura Méndez',
    ])
  })

  it('si cambia la prestación y el profesional elegido no la realiza, vuelve a "Cualquier profesional"', async () => {
    api()
    const usuario = userEvent.setup()
    renderizarEn('/panel/lista-espera', sesionDe('recepcion'))

    const prestacion = await screen.findByRole('combobox', { name: 'Prestación' })
    await waitFor(() => expect(opcionesDe(prestacion)).toContain('Limpieza Dental y Profilaxis'))
    await usuario.selectOptions(prestacion, '2')
    const profesional = screen.getByRole('combobox', { name: 'Profesional' })
    await usuario.selectOptions(profesional, '11')
    expect(profesional).toHaveValue('11')

    await usuario.selectOptions(prestacion, '4')
    expect(screen.getByRole('combobox', { name: 'Profesional' })).toHaveValue('')
  })

  it('las horas son selectores clínicos con atajos de franja', async () => {
    api()
    const usuario = userEvent.setup()
    renderizarEn('/panel/lista-espera', sesionDe('recepcion'))

    const desde = await screen.findByRole('combobox', { name: 'Hora desde' })
    const hasta = screen.getByRole('combobox', { name: 'Hora hasta' })
    expect(opcionesDe(desde)).toContain('08:00')
    expect(opcionesDe(desde)).toContain('20:00')
    expect(opcionesDe(hasta)).not.toContain('00:00')

    await usuario.click(screen.getByRole('button', { name: 'Tarde (14:00–18:00)' }))
    expect(desde).toHaveValue('14:00')
    expect(hasta).toHaveValue('18:00')
    expect(screen.getByRole('button', { name: 'Tarde (14:00–18:00)' })).toHaveAttribute('aria-pressed', 'true')

    await usuario.click(screen.getByRole('button', { name: 'Mañana (09:00–13:00)' }))
    expect(desde).toHaveValue('09:00')
    expect(hasta).toHaveValue('13:00')

    await usuario.click(screen.getByRole('button', { name: 'Todo el día' }))
    expect(desde).toHaveValue('')
    expect(hasta).toHaveValue('')
  })

  it('una franja inválida muestra el error y no envía nada', async () => {
    const llamadas: unknown[] = []
    api({
      'GET /api/pacientes/42': {
        status: 200,
        cuerpo: { id: 42, dni: '30111222', nombre: 'Ana', apellido: 'Gómez', telefono: '1155550000', email: 'a@example.com', resumen: { asistidos: 0, pendientes: 0, cancelados: 0, ausencias: 0, total: 0 } },
      },
      'POST /api/lista-espera': (cuerpo) => {
        llamadas.push(cuerpo)
        return { status: 201, cuerpo: entrada(3, 'activa') }
      },
    })
    const usuario = userEvent.setup()
    renderizarEn('/panel/lista-espera?paciente=42', sesionDe('recepcion'))

    await screen.findByText(/Paciente: Ana Gómez/)
    const prestacion = screen.getByRole('combobox', { name: 'Prestación' })
    await waitFor(() => expect(opcionesDe(prestacion)).toContain('Limpieza Dental y Profilaxis'))
    await usuario.selectOptions(prestacion, '2')
    await usuario.type(screen.getByLabelText('Fecha desde'), '2026-12-07')
    await usuario.type(screen.getByLabelText('Fecha hasta'), '2026-12-11')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Hora desde' }), '17:30')
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Hora hasta' }), '08:00')
    await usuario.click(screen.getByRole('button', { name: 'Agregar a lista de espera' }))

    expect(await screen.findByText('La hora hasta debe ser posterior a la hora desde')).toBeInTheDocument()
    expect(llamadas).toHaveLength(0)

    await usuario.click(screen.getByRole('button', { name: 'Mañana (09:00–13:00)' }))
    await usuario.click(screen.getByRole('button', { name: 'Agregar a lista de espera' }))
    await waitFor(() =>
      expect(llamadas).toEqual([
        {
          pacienteId: 42,
          prestacionId: 2,
          profesionalId: null,
          fechaDesde: '2026-12-07',
          fechaHasta: '2026-12-11',
          horaDesde: '09:00',
          horaHasta: '13:00',
        },
      ]),
    )
  })

  it('explica el flujo automático en un aviso plegable', async () => {
    api()
    const usuario = userEvent.setup()
    renderizarEn('/panel/lista-espera', sesionDe('recepcion'))

    const resumen = await screen.findByText('¿Cómo funciona la oferta automática?')
    await usuario.click(resumen)
    const aviso = resumen.closest('details')
    expect(aviso).toHaveAttribute('open')
    expect(aviso).toHaveTextContent(/se cancela o se reprograma un turno compatible/)
    expect(aviso).toHaveTextContent(/email con el enlace para aceptarlo/)
  })

  it('las entradas ofrecidas tienen WhatsApp con el mensaje de la oferta; las activas no', async () => {
    api({
      'GET /api/lista-espera/2/whatsapp': {
        status: 200,
        cuerpo: { mensaje: 'Hola Ana, se liberó un turno…', enlace: 'https://wa.me/5491155550000?text=Hola' },
      },
    })
    const usuario = userEvent.setup()
    renderizarEn('/panel/lista-espera', sesionDe('recepcion'))

    const botones = await screen.findAllByRole('button', { name: /^WhatsApp/ })
    expect(botones).toHaveLength(1)
    expect(botones[0]).toHaveAccessibleName('WhatsApp a Ana Gómez por la oferta')
    await usuario.click(botones[0])

    const dialogo = await screen.findByRole('dialog', { name: /WhatsApp — Ana Gómez/ })
    expect(await within(dialogo).findByText('Hola Ana, se liberó un turno…')).toBeInTheDocument()
    expect(within(dialogo).getByRole('link', { name: 'Abrir WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/5491155550000?text=Hola',
    )
  })

  it('con ?paciente=<id> precarga al paciente sin buscar por DNI', async () => {
    const simulado = api({
      'GET /api/pacientes/42': {
        status: 200,
        cuerpo: { id: 42, dni: '30111222', nombre: 'Ana', apellido: 'Gómez', telefono: '1155550000', email: 'a@example.com', resumen: { asistidos: 0, pendientes: 0, cancelados: 0, ausencias: 0, total: 0 } },
      },
    })
    renderizarEn('/panel/lista-espera?paciente=42', sesionDe('recepcion'))

    expect(await screen.findByText('Paciente: Ana Gómez (DNI 30111222)')).toBeInTheDocument()
    expect(simulado.mock.calls.map(([url]) => String(url))).not.toContainEqual(expect.stringContaining('busqueda'))
  })

  it('con un id inexistente avisa y deja el buscador por DNI', async () => {
    api({ 'GET /api/pacientes/99': { status: 404, cuerpo: { detail: 'No hay un paciente con ese id' } } })
    renderizarEn('/panel/lista-espera?paciente=99', sesionDe('recepcion'))

    expect(await screen.findByText('No encontramos al paciente elegido. Buscalo por DNI.')).toBeInTheDocument()
    expect(screen.getByLabelText('DNI del paciente')).toBeInTheDocument()
  })
})
