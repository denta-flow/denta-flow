import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TurnoDeAgenda } from '../agenda/api'
import { pedidos, renderizarEn, sesionDe, simularApi } from '../../test/apiSimulada'

/** Spec asistente-virtual (C-26): asistente del paciente en el portal y operativo en el panel. */

const CATALOGO = {
  'GET /api/publico/prestaciones': {
    status: 200,
    cuerpo: [
      { id: 1, nombre: 'Consulta y Diagnóstico', duracionMinutos: 30 },
      { id: 4, nombre: 'Endodoncia / Conducto', duracionMinutos: 60 },
    ],
  },
  'GET /api/publico/reglas-reserva': { status: 200, cuerpo: { anticipacionMinimaHoras: 36, diasMaximosConsulta: 14 } },
  'GET /api/publico/contacto': { status: 200, cuerpo: { contacto: 'Llamanos al 011 15 5555-0000' } },
}

function turno(id: number, estado: TurnoDeAgenda['estado']): TurnoDeAgenda {
  return {
    id,
    inicio: '2026-12-02T12:00:00Z',
    fin: '2026-12-02T12:30:00Z',
    estado,
    origen: 'recepcion',
    esSobreturno: false,
    sinConfirmar: false,
    paciente: { nombre: 'Lucía', apellido: 'Fernández' },
    prestacion: { id: 1, nombre: 'Consulta y Diagnóstico' },
    profesional: { id: 10, nombre: 'Laura', apellido: 'Méndez' },
    sillon: { id: 1, nombre: 'Sillón 1' },
  }
}

const TURNOS_HOY = [turno(1, 'confirmado'), turno(2, 'confirmado'), turno(3, 'pendiente'), turno(4, 'asistio')]

function boton() {
  return screen.getByRole('button', { name: 'Asistente DentaFlow' })
}

async function abrir() {
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: 'Asistente DentaFlow' }))
  return { usuario, panel: screen.getByRole('dialog', { name: /Asistente/ }) }
}

describe('AsistenteDentaFlow — portal del paciente', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it.each(['/', '/reservar', '/manual'])('aparece en %s, cerrado y sin pedir sus datos a la API hasta abrirse', async (ruta) => {
    const fetchSimulado = simularApi(CATALOGO)
    renderizarEn(ruta)

    expect(await screen.findByRole('button', { name: 'Asistente DentaFlow' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(pedidos(fetchSimulado).filter((pedido) => /reglas-reserva/.test(pedido))).toEqual([])
  })

  it.each(['/turno/tok-1/confirmar', '/lista-espera/aceptar?token=x', '/ingresar'])('no aparece en %s', async (ruta) => {
    simularApi({})
    renderizarEn(ruta)

    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('button', { name: 'Asistente DentaFlow' })).not.toBeInTheDocument()
  })

  it('el chip de prestaciones lista el catálogo público con la duración', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await usuario.click(within(panel).getByRole('button', { name: 'Prestaciones y duraciones' }))

    const conversacion = within(panel).getByRole('log')
    expect(await within(conversacion).findByText('Consulta y Diagnóstico — 30 min')).toBeInTheDocument()
    expect(within(conversacion).getByText('Endodoncia / Conducto — 60 min')).toBeInTheDocument()
    expect(within(conversacion).getByRole('link', { name: 'Reservar un turno' })).toHaveAttribute('href', '/reservar')
  })

  it('la anticipación mínima sale de las reglas vigentes', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await usuario.click(within(panel).getByRole('button', { name: 'Anticipación para reservar o cancelar' }))

    expect(await within(panel).findByText(/36 horas/)).toBeInTheDocument()
  })

  it('el horario de atención usa la configuración del consultorio', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await usuario.click(within(panel).getByRole('button', { name: 'Horario de atención' }))

    expect(within(panel).getByRole('log')).toHaveTextContent('Lunes a viernes, de 9 a 13 y de 14 a 18 h')
  })

  it('reconoce una pregunta escrita y explica cómo cancelar, sin mandar ese texto a la API', async () => {
    const fetchSimulado = simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()
    const antes = fetchSimulado.mock.calls.length

    await usuario.type(within(panel).getByLabelText('Escribí tu pregunta'), 'Quiero cancelar mi turno, DNI 30000101')
    await usuario.click(within(panel).getByRole('button', { name: 'Enviar' }))

    const conversacion = within(panel).getByRole('log')
    expect(conversacion).toHaveTextContent('Quiero cancelar mi turno, DNI 30000101')
    expect(conversacion).toHaveTextContent(/enlace "Cancelar el turno" del email/)
    await waitFor(() => expect(conversacion).toHaveTextContent('36 horas'))
    fetchSimulado.mock.calls.slice(antes).forEach(([url, init]) => {
      expect(String(url)).not.toContain('30000101')
      expect(String(init?.body ?? '')).not.toContain('30000101')
    })
  })

  it('si no entiende la pregunta lo dice y ofrece el contacto del consultorio', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const { usuario, panel } = await abrir()

    await usuario.type(within(panel).getByLabelText('Escribí tu pregunta'), 'me gusta el fútbol{Enter}')

    const conversacion = within(panel).getByRole('log')
    expect(conversacion).toHaveTextContent(/No entendí tu pregunta/)
    expect(await within(conversacion).findByText(/011 15 5555-0000/)).toBeInTheDocument()
  })

  it('se abre con Enter, se cierra con Escape, devuelve el foco y olvida la conversación', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')
    const usuario = userEvent.setup()
    const disparador = await screen.findByRole('button', { name: 'Asistente DentaFlow' })

    disparador.focus()
    await usuario.keyboard('{Enter}')
    const panel = screen.getByRole('dialog', { name: /Asistente/ })
    expect(disparador).toHaveAttribute('aria-expanded', 'true')
    expect(within(panel).getByLabelText('Escribí tu pregunta')).toHaveFocus()
    await usuario.type(within(panel).getByLabelText('Escribí tu pregunta'), 'mi email es ana@example.com{Enter}')

    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(boton()).toHaveFocus()

    await usuario.keyboard('{Enter}')
    expect(screen.getByRole('dialog')).not.toHaveTextContent('ana@example.com')
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain('ana@example.com')
  })

  it('en la portada con WhatsApp queda encima del botón de WhatsApp', async () => {
    vi.stubEnv('VITE_WHATSAPP_CONSULTORIO', '5491155550000')
    simularApi(CATALOGO)
    renderizarEn('/')

    expect(await screen.findByRole('link', { name: /WhatsApp/ })).toHaveClass('bottom-4')
    expect(boton().closest('[data-asistente]')).toHaveClass('bottom-20')
  })

  it('sin WhatsApp ocupa la esquina', async () => {
    simularApi(CATALOGO)
    renderizarEn('/manual')

    expect((await screen.findByRole('button', { name: 'Asistente DentaFlow' })).closest('[data-asistente]')).toHaveClass('bottom-4')
  })
})

describe('AsistenteDentaFlow — panel del consultorio', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  function apiDelPanel(rol: 'administrador' | 'recepcion' | 'profesional') {
    return simularApi({
      'GET /api/auth/yo': { status: 200, cuerpo: sesionDe(rol).usuario },
      'GET /api/agenda/turnos': { status: 200, cuerpo: TURNOS_HOY },
    })
  }

  it('recepción ve el resumen de hoy por estado y sus accesos, sin horarios y bloqueos', async () => {
    apiDelPanel('recepcion')
    renderizarEn('/panel', sesionDe('recepcion'))
    const { panel } = await abrir()

    expect(within(panel).getByRole('heading', { name: 'Asistente del consultorio' })).toBeInTheDocument()
    expect(within(panel).getByText(/¡Hola! Soy el asistente de DentaFlow/)).toBeInTheDocument()
    expect(within(panel).getByText(/Área de Recepción/)).toBeInTheDocument()
    const resumen = within(panel).getByRole('region', { name: 'Turnos de hoy' })
    expect(await within(resumen).findByText('4 turnos')).toBeInTheDocument()
    expect(within(resumen).getByText('Confirmado').parentElement).toHaveTextContent('2')
    expect(within(resumen).getByText('Pendiente').parentElement).toHaveTextContent('1')

    const accesos = within(panel).getByRole('navigation', { name: 'Accesos directos' })
    expect(within(accesos).getByRole('link', { name: /Cargar turno o sobreturno/ })).toHaveAttribute('href', '/panel/agenda/nuevo-turno')
    expect(within(accesos).getByRole('link', { name: /Lista de espera/ })).toHaveAttribute('href', '/panel/lista-espera')
    expect(within(accesos).getByRole('link', { name: /Guía interactiva/ })).toHaveAttribute('href', '/manual?rol=recepcion&paso=1')
    expect(within(accesos).queryByRole('link', { name: /Horarios y bloqueos/ })).not.toBeInTheDocument()
  })

  it('el administrador además accede a horarios y bloqueos', async () => {
    apiDelPanel('administrador')
    renderizarEn('/panel/agenda', sesionDe('administrador'))
    const { panel } = await abrir()

    const accesos = within(panel).getByRole('navigation', { name: 'Accesos directos' })
    expect(within(accesos).getByRole('link', { name: /Horarios y bloqueos/ })).toHaveAttribute('href', '/panel/horarios')
  })

  it('el profesional solo ve la agenda y la guía', async () => {
    apiDelPanel('profesional')
    renderizarEn('/panel', sesionDe('profesional'))
    const { panel } = await abrir()

    const accesos = within(panel).getByRole('navigation', { name: 'Accesos directos' })
    expect(within(accesos).getAllByRole('link').map((enlace) => enlace.textContent)).toEqual([
      expect.stringMatching(/Mi agenda/),
      expect.stringMatching(/Guía interactiva/),
    ])
  })

  it('un acceso directo navega y cierra el asistente', async () => {
    apiDelPanel('recepcion')
    const { router } = renderizarEn('/panel', sesionDe('recepcion'))
    const { usuario, panel } = await abrir()

    await usuario.click(within(panel).getByRole('link', { name: /Lista de espera/ }))

    expect(router.state.location.pathname).toBe('/panel/lista-espera')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('una pregunta escrita sobre algo que el rol no puede hacer lo explica', async () => {
    apiDelPanel('profesional')
    renderizarEn('/panel', sesionDe('profesional'))
    const { usuario, panel } = await abrir()

    await usuario.type(within(panel).getByLabelText('Escribí tu pregunta'), 'quiero cargar un sobreturno{Enter}')

    expect(within(panel).getByRole('log')).toHaveTextContent(/no está disponible para tu rol/)
  })
})
